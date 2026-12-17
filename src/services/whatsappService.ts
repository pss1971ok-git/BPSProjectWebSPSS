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

async function sendWithDevice(device: { id: string; namaSeksi: string; nomorWa: string; apiToken: string }, recipient: Recipient, message: string) {
  const apiUrl = process.env.WHATSAPP_API_URL;
  if (!apiUrl) throw new Error("WHATSAPP_API_URL belum dikonfigurasi.");
  const delay = randomDelaySeconds();
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: { Authorization: device.apiToken, "Content-Type": "application/json" },
    body: JSON.stringify({ target: recipient.phone, message, delay }),
    cache: "no-store",
  });
  const rawResponse = await response.text();
  if (!response.ok) throw new Error(`WhatsApp gateway ${response.status}: ${rawResponse.slice(0, 300)}`);
  return { rawResponse, delay };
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
        recipientPhone: input.phone,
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
        recipientPhone: input.phone,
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
            recipientPhone: recipient.phone,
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
            recipientPhone: recipient.phone,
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

export function buildReminderMessage(input: { recipientName: string; scheduleTitle: string; deadline: Date; incompleteDocuments: string[] }) {
  const deadline = input.deadline.toLocaleDateString("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" });
  return [
    `Yth. ${input.recipientName},`,
    "",
    "Ini adalah pengingat resmi dari Sistem Informasi Monitoring, Evaluasi dan Reminder PSS-EPSS Kota Pangkal Pinang.",
    `Kegiatan: ${input.scheduleTitle}`,
    `Batas waktu: ${deadline}`,
    `Dokumen yang belum lengkap: ${input.incompleteDocuments.join(", ")}.`,
    "Mohon melengkapi dokumen melalui sistem sebelum batas waktu tersebut.",
    "Terima kasih.",
  ].join("\n");
}

export async function getReminderRecipients(role: UserRole) {
  return prisma.broadcastContact.findMany({ where: { group: roleToContactGroup(role), active: true }, select: { id: true, name: true, phone: true } });
}
