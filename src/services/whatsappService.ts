import { ContactGroup, NotificationStatus, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type Recipient = { id?: string; phone: string; name: string };

const WAIT_MIN_MS = 3000;
const WAIT_MAX_MS = 6000;

function randomDelaySeconds() {
  return Math.floor(Math.random() * 4) + 3;
}

function randomDelayMs() {
  return randomDelaySeconds() * 1000;
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizePhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  throw new Error("Nomor tujuan WhatsApp tidak valid.");
}

function maskPhone(phone: string) {
  return phone.length > 4 ? `${phone.slice(0, 4)}${"*".repeat(Math.max(0, phone.length - 7))}${phone.slice(-3)}` : "***";
}

type FonnteResponse = { status?: boolean; reason?: string; id?: string; [key: string]: unknown };

function roleToContactGroup(role: UserRole): ContactGroup {
  return role;
}

async function getDevices(scheduleId: string) {
  const schedule = await prisma.schedule.findUnique({
    where: { id: scheduleId },
    include: { domain: { include: { whatsappDevice: true } }, whatsappDevice: true },
  });
  if (!schedule) throw new Error("Schedule tidak ditemukan.");
  const primary = schedule.whatsappDevice ?? schedule.domain?.whatsappDevice ?? null;
  const fallback = await prisma.whatsappDevice.findFirst({ where: { isFallback: true, isActive: true } });
  return { schedule, primary: primary?.isActive ? primary : null, fallback };
}

export async function getReminderReadiness(scheduleId: string, role: UserRole) {
  const { schedule, primary, fallback } = await getDevices(scheduleId);
  const recipients = await getReminderRecipients(role);
  const devices = [primary, fallback].filter((device, index, all): device is NonNullable<typeof device> => Boolean(device) && all.findIndex((candidate) => candidate?.id === device?.id) === index);
  const hasConnectedToken = devices.some((device) => Boolean(device.apiToken?.trim() || process.env.WHATSAPP_API_TOKEN?.trim()));
  return { schedule, recipients, devices, hasConnectedToken };
}

async function sendWithDevice(device: { id: string; namaSeksi: string; nomorWa: string; apiToken: string }, recipient: Recipient, message: string) {
  const apiUrl = process.env.WHATSAPP_API_URL || "https://api.fonnte.com/send";
  const token = device.apiToken?.trim() || process.env.WHATSAPP_API_TOKEN?.trim();
  if (!token) throw new Error("Token Fonnte belum dikonfigurasi pada perangkat atau environment.");
  const target = normalizePhone(recipient.phone);
  const delay = randomDelaySeconds();
  const body = new URLSearchParams({ target, message, delay: String(delay) });
  console.info("[WhatsApp/Fonnte] sending", { target: maskPhone(target), device: device.namaSeksi, apiUrl });
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: { Authorization: token, "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  const rawResponse = await response.text();
  let data: FonnteResponse;
  try {
    data = JSON.parse(rawResponse) as FonnteResponse;
  } catch {
    console.error("[WhatsApp/Fonnte] invalid JSON response", { target: maskPhone(target), httpStatus: response.status, rawResponse: rawResponse.slice(0, 500) });
    throw new Error(`Respons Fonnte tidak valid (HTTP ${response.status}).`);
  }
  console.info("[WhatsApp/Fonnte] response", { target: maskPhone(target), httpStatus: response.status, response: data });
  if (!response.ok || data.status !== true) throw new Error(data.reason || `Fonnte gagal mengirim pesan (HTTP ${response.status}).`);
  return { rawResponse: JSON.stringify(data), delay, target };
}

export async function sendWhatsAppTest(input: { deviceId: string; phone: string; message: string }) {
  const device = await prisma.whatsappDevice.findUnique({ where: { id: input.deviceId } });
  if (!device) throw new Error("Perangkat WhatsApp tidak ditemukan.");
  if (!device.isActive) throw new Error("Perangkat WhatsApp sedang nonaktif.");

  try {
    const sent = await sendWithDevice(device, { phone: input.phone, name: "Test Send" }, input.message);
    const log = await prisma.notificationLog.create({
      data: {
        deviceId: device.id,
        status: NotificationStatus.SENT,
        deviceUsed: `${device.namaSeksi} (${device.nomorWa})`,
        recipientPhone: sent.target,
        message: input.message,
        provider: process.env.WHATSAPP_GATEWAY ?? "fonnte",
        rawResponse: sent.rawResponse,
      },
    });
    return { log, rawResponse: sent.rawResponse };
  } catch (error) {
    await prisma.notificationLog.create({
      data: {
        deviceId: device.id,
        status: NotificationStatus.FAILED,
        deviceUsed: `${device.namaSeksi} (${device.nomorWa})`,
        recipientPhone: normalizePhone(input.phone),
        message: input.message,
        provider: process.env.WHATSAPP_GATEWAY ?? "fonnte",
        error: error instanceof Error ? error.message : "Unknown gateway error",
      },
    });
    throw error;
  }
}

export async function sendWhatsAppBroadcast(input: { scheduleId: string; recipients: Recipient[]; message: string }) {
  const { schedule, primary, fallback } = await getDevices(input.scheduleId);
  const results: Array<{ phone: string; status: NotificationStatus; deviceUsed: string }> = [];

  for (const [index, recipient] of input.recipients.entries()) {
    if (index > 0) await wait(Math.min(WAIT_MAX_MS, Math.max(WAIT_MIN_MS, randomDelayMs())));
    const devices = [primary, fallback].filter((device, deviceIndex, all): device is NonNullable<typeof device> => Boolean(device) && all.findIndex((candidate) => candidate?.id === device?.id) === deviceIndex);
    let delivered = false;

    for (const device of devices) {
      try {
        const sent = await sendWithDevice(device, recipient, input.message);
        await prisma.notificationLog.create({
          data: {
            scheduleId: schedule.id,
            contactId: recipient.id,
            deviceId: device.id,
            status: NotificationStatus.SENT,
            deviceUsed: `${device.namaSeksi} (${device.nomorWa})`,
            recipientPhone: sent.target,
            message: input.message,
            provider: process.env.WHATSAPP_GATEWAY ?? "fonnte",
            rawResponse: sent.rawResponse,
          },
        });
        results.push({ phone: recipient.phone, status: NotificationStatus.SENT, deviceUsed: device.namaSeksi });
        delivered = true;
        break;
      } catch (error) {
        await prisma.notificationLog.create({
          data: {
            scheduleId: schedule.id,
            contactId: recipient.id,
            deviceId: device.id,
            status: NotificationStatus.FAILED,
            deviceUsed: `${device.namaSeksi} (${device.nomorWa})`,
            recipientPhone: normalizePhone(recipient.phone),
            message: input.message,
            provider: process.env.WHATSAPP_GATEWAY ?? "fonnte",
            error: error instanceof Error ? error.message : "Unknown gateway error",
          },
        });
      }
    }

    if (!delivered) results.push({ phone: recipient.phone, status: NotificationStatus.FAILED, deviceUsed: primary?.namaSeksi ?? fallback?.namaSeksi ?? "Tidak tersedia" });
  }
  return results;
}

function getReminderBaseUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configuredUrl) return configuredUrl.replace(/\/$/, "");
  if (process.env.NODE_ENV === "development") return "http://localhost:3000";
  throw new Error("NEXT_PUBLIC_APP_URL belum dikonfigurasi.");
}

function getReminderDashboardUrl(targetRole: string) {
  const path = targetRole === "DISKOMINFO" ? "/diskominfo" : targetRole === "BAPPERIDA" ? "/bapperida" : targetRole === "LOKUS_PRIORITAS" ? "/lokus" : "/login";
  return `${getReminderBaseUrl()}${path}`;
}

export function buildReminderMessage(input: { recipientName: string; scheduleTitle: string; deadline: Date; incompleteDocuments: string[]; targetRole: string }) {
  const deadline = input.deadline.toLocaleDateString("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" });
  const directUrl = getReminderDashboardUrl(input.targetRole);
  return [
    `Yth. ${input.recipientName},`,
    "",
    "Ini adalah pengingat resmi dari SIMON-EPSS (Sistem Informasi Monitoring & Evaluasi PSS-EPSS Kota Pangkal Pinang).",
    `Kegiatan: ${input.scheduleTitle}`,
    `Batas waktu: ${deadline}`,
    `Dokumen yang belum lengkap: ${input.incompleteDocuments.join(", ")}.`,
    "Mohon melengkapi dokumen melalui tautan berikut sebelum batas waktu tersebut:",
    directUrl,
    "Terima kasih.",
  ].join("\n");
}

export async function getReminderRecipients(role: UserRole) {
  return prisma.broadcastContact.findMany({ where: { group: roleToContactGroup(role), active: true }, select: { id: true, name: true, phone: true } });
}
