import { ScheduleCategory, ScheduleStatus, UserRole } from "@prisma/client";
import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess, isApiResponse, requireSession } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { getSchedules } from "@/lib/queries";

const scheduleSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(5000).optional().or(z.literal("")),
  year: z.coerce.number().int().min(2020).max(2100),
  semester: z.coerce.number().int().min(1).max(2).optional().nullable(),
  category: z.nativeEnum(ScheduleCategory),
  status: z.nativeEnum(ScheduleStatus).default(ScheduleStatus.DRAFT),
  deadline: z.coerce.date(),
  reminderDays: z.array(z.coerce.number().int().min(0).max(365)).max(10),
  targetRole: z.nativeEnum(UserRole),
  targetOrganization: z.string().trim().max(191).optional().or(z.literal("")),
  assignedUserId: z.string().trim().optional().or(z.literal("")),
  domainId: z.string().trim().optional().or(z.literal("")),
  whatsappDeviceId: z.string().trim().optional().or(z.literal("")),
  documentTypes: z.array(z.object({ documentType: z.string().trim().min(1).max(100), description: z.string().trim().max(1000).optional().or(z.literal("")), required: z.boolean().default(true) })).min(1).max(30),
});

function scheduleData(input: z.infer<typeof scheduleSchema>) {
  return {
    title: input.title,
    description: input.description || null,
    year: input.year,
    semester: input.semester ?? null,
    category: input.category,
    status: input.status,
    deadline: input.deadline,
    reminderDays: input.reminderDays,
    targetRole: input.targetRole,
    targetOrganization: input.targetOrganization || null,
    assignedUserId: input.assignedUserId || null,
    domainId: input.domainId || null,
    whatsappDeviceId: input.whatsappDeviceId || null,
  };
}

async function replaceRequirements(scheduleId: string, requirements: z.infer<typeof scheduleSchema>["documentTypes"]) {
  await prisma.evidenceRequirement.deleteMany({ where: { scheduleId, NOT: { submissions: { some: {} } } } });
  for (const [index, requirement] of requirements.entries()) {
    await prisma.evidenceRequirement.upsert({
      where: { scheduleId_documentType: { scheduleId, documentType: requirement.documentType } },
      update: { description: requirement.description || null, required: requirement.required, sortOrder: index + 1 },
      create: { scheduleId, documentType: requirement.documentType, description: requirement.description || null, required: requirement.required, sortOrder: index + 1 },
    });
  }
}

export async function GET(request: NextRequest) {
  const session = await requireSession(["BPS"]);
  if (isApiResponse(session)) return session;
  const params = request.nextUrl.searchParams;
  const status = params.get("status");
  const schedules = await getSchedules({ search: params.get("search") ?? undefined, domainId: params.get("domainId") ?? undefined, status: status && Object.values(ScheduleStatus).includes(status as ScheduleStatus) ? status as ScheduleStatus : undefined, year: params.get("year") ? Number(params.get("year")) : undefined });
  return apiSuccess({ schedules });
}

export async function POST(request: NextRequest) {
  const session = await requireSession(["BPS"]);
  if (isApiResponse(session)) return session;
  const parsed = scheduleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Data jadwal tidak valid.");
  try {
    const schedule = await prisma.schedule.create({ data: scheduleData(parsed.data) });
    await replaceRequirements(schedule.id, parsed.data.documentTypes);
    return apiSuccess({ schedule }, 201);
  } catch {
    return apiError("Jadwal gagal disimpan.", 409);
  }
}

export async function PATCH(request: NextRequest) {
  const session = await requireSession(["BPS"]);
  if (isApiResponse(session)) return session;
  const parsed = z.object({ id: z.string().min(1), data: scheduleSchema.partial() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Data jadwal tidak valid.");
  try {
    const schedule = await prisma.schedule.update({ where: { id: parsed.data.id }, data: scheduleData({ ...(parsed.data.data as z.infer<typeof scheduleSchema>), documentTypes: parsed.data.data.documentTypes ?? [], reminderDays: parsed.data.data.reminderDays ?? [], status: parsed.data.data.status ?? ScheduleStatus.DRAFT } as z.infer<typeof scheduleSchema>) });
    if (parsed.data.data.documentTypes) await replaceRequirements(schedule.id, parsed.data.data.documentTypes);
    return apiSuccess({ schedule });
  } catch {
    return apiError("Jadwal tidak ditemukan atau gagal diperbarui.", 404);
  }
}

export async function DELETE(request: NextRequest) {
  const session = await requireSession(["BPS"]);
  if (isApiResponse(session)) return session;
  const parsed = z.object({ id: z.string().min(1) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("ID jadwal tidak valid.");
  try {
    await prisma.schedule.delete({ where: { id: parsed.data.id } });
    return apiSuccess({ success: true });
  } catch {
    return apiError("Jadwal tidak dapat dihapus karena masih memiliki bukti.", 409);
  }
}
