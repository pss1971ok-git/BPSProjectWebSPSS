import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess, isApiResponse, requireSession } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { getDevices } from "@/lib/queries";

const deviceSchema = z.object({
  namaSeksi: z.string().trim().min(2).max(150),
  nomorWa: z.string().trim().min(8).max(30),
  apiToken: z.string().trim().max(255).optional().or(z.literal("")),
  isActive: z.boolean().default(true),
  isFallback: z.boolean().default(false),
});

function maskToken(token: string) {
  return token.length > 4 ? `fnt_${"•".repeat(8)}${token.slice(-4)}` : "fnt_••••";
}

function serializeDevice(device: Awaited<ReturnType<typeof getDevices>>[number]) {
  return { ...device, apiToken: undefined, tokenMasked: maskToken(device.apiToken) };
}

export async function GET(request: NextRequest) {
  const session = await requireSession(["BPS"]);
  if (isApiResponse(session)) return session;
  const reveal = request.nextUrl.searchParams.get("reveal");
  if (reveal) {
    const device = await prisma.whatsappDevice.findUnique({ where: { id: reveal }, select: { id: true, apiToken: true } });
    if (!device) return apiError("Perangkat tidak ditemukan.", 404);
    return apiSuccess({ id: device.id, apiToken: device.apiToken });
  }
  const devices = await getDevices();
  return apiSuccess({ devices: devices.map(serializeDevice) });
}

export async function POST(request: NextRequest) {
  const session = await requireSession(["BPS"]);
  if (isApiResponse(session)) return session;
  const parsed = deviceSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Data perangkat tidak valid.");
  const data = { ...parsed.data, apiToken: parsed.data.apiToken ?? "" };
  if (!data.apiToken) return apiError("Token Fonnte wajib diisi.");
  try {
    const device = await prisma.whatsappDevice.create({ data });
    return apiSuccess({ device: serializeDevice(device) }, 201);
  } catch (error) {
    return apiError(error instanceof Error && error.message.includes("Unique") ? "Nama seksi atau nomor WhatsApp sudah digunakan." : "Perangkat gagal disimpan.", 409);
  }
}

export async function PATCH(request: NextRequest) {
  const session = await requireSession(["BPS"]);
  if (isApiResponse(session)) return session;
  const parsed = z.object({ id: z.string().min(1), data: deviceSchema.partial() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Data perangkat tidak valid.");
  try {
    const device = await prisma.whatsappDevice.update({ where: { id: parsed.data.id }, data: parsed.data.data });
    return apiSuccess({ device: serializeDevice(device) });
  } catch {
    return apiError("Perangkat tidak ditemukan atau gagal diperbarui.", 404);
  }
}

export async function DELETE(request: NextRequest) {
  const session = await requireSession(["BPS"]);
  if (isApiResponse(session)) return session;
  const parsed = z.object({ id: z.string().min(1) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("ID perangkat tidak valid.");
  try {
    await prisma.whatsappDevice.delete({ where: { id: parsed.data.id } });
    return apiSuccess({ success: true });
  } catch {
    return apiError("Perangkat tidak ditemukan atau masih digunakan.", 409);
  }
}

export async function PUT(request: NextRequest) {
  return PATCH(request);
}
