import { ContactGroup } from "@prisma/client";
import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess, isApiResponse, requireSession } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { getContacts } from "@/lib/queries";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(150),
  phone: z.string().trim().min(8).max(30),
  group: z.nativeEnum(ContactGroup),
  organization: z.string().trim().max(191).optional().or(z.literal("")),
  active: z.boolean().default(true),
});

export async function GET(request: NextRequest) {
  const session = await requireSession(["BPS"]);
  if (isApiResponse(session)) return session;
  const params = request.nextUrl.searchParams;
  const contacts = await getContacts({ search: params.get("search") ?? undefined, group: params.get("group") ?? undefined, active: params.has("active") ? params.get("active") === "true" : undefined });
  return apiSuccess({ contacts });
}

export async function POST(request: NextRequest) {
  const session = await requireSession(["BPS"]);
  if (isApiResponse(session)) return session;
  const parsed = contactSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Data kontak tidak valid.");
  try {
    const contact = await prisma.broadcastContact.create({ data: parsed.data });
    return apiSuccess({ contact }, 201);
  } catch {
    return apiError("Nomor WhatsApp sudah terdaftar atau kontak gagal disimpan.", 409);
  }
}

export async function PATCH(request: NextRequest) {
  const session = await requireSession(["BPS"]);
  if (isApiResponse(session)) return session;
  const parsed = z.object({ id: z.string().min(1), data: contactSchema.partial() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Data kontak tidak valid.");
  try {
    const contact = await prisma.broadcastContact.update({ where: { id: parsed.data.id }, data: parsed.data.data });
    return apiSuccess({ contact });
  } catch {
    return apiError("Kontak tidak ditemukan atau gagal diperbarui.", 404);
  }
}

export async function DELETE(request: NextRequest) {
  const session = await requireSession(["BPS"]);
  if (isApiResponse(session)) return session;
  const parsed = z.object({ id: z.string().min(1) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("ID kontak tidak valid.");
  try {
    await prisma.broadcastContact.delete({ where: { id: parsed.data.id } });
    return apiSuccess({ success: true });
  } catch {
    return apiError("Kontak tidak dapat dihapus.", 409);
  }
}
