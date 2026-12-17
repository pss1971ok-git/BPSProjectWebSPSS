import { EvidenceStatus } from "@prisma/client";
import { Readable } from "node:stream";
import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess, isApiResponse, requireSession } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { uploadEvidenceStream } from "@/services/googleDriveService";

const allowedMimeTypes = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/jpeg",
  "image/png",
]);

function maxUploadSize() {
  const configured = Number(process.env.MAX_UPLOAD_SIZE_BYTES ?? 15 * 1024 * 1024);
  return Number.isFinite(configured) && configured > 0 ? configured : 15 * 1024 * 1024;
}

export async function POST(request: NextRequest) {
  const session = await requireSession(["DISKOMINFO", "BAPPERIDA", "LOKUS_PRIORITAS"]);
  if (isApiResponse(session)) return session;
  const formData = await request.formData().catch(() => null);
  if (!formData) return apiError("Form upload tidak valid.");
  const scheduleId = String(formData.get("scheduleId") ?? "");
  const requirementId = String(formData.get("requirementId") ?? "");
  const file = formData.get("file");
  const parsed = z.object({ scheduleId: z.string().min(1), requirementId: z.string().min(1) }).safeParse({ scheduleId, requirementId });
  if (!parsed.success || !(file instanceof File)) return apiError("Jadwal, requirement, dan file wajib diisi.");
  if (!file.name || file.size === 0) return apiError("File tidak boleh kosong.");
  if (file.size > maxUploadSize()) return apiError("Ukuran file melebihi batas 15 MB.");
  if (!allowedMimeTypes.has(file.type)) return apiError("Format file tidak didukung.");

  const schedule = await prisma.schedule.findFirst({
    where: { id: parsed.data.scheduleId, targetRole: session.role },
    include: { domain: true, requirements: { where: { id: parsed.data.requirementId } } },
  });
  const requirement = schedule?.requirements[0];
  if (!schedule || !requirement) return apiError("Jadwal atau requirement tidak ditemukan.", 404);

  try {
    const uploaded = await uploadEvidenceStream({
      stream: Readable.from(Buffer.from(await file.arrayBuffer())),
      mimeType: file.type,
      originalFilename: file.name,
      year: schedule.year,
      period: schedule.semester ? `Semester ${schedule.semester}` : schedule.category,
      domainOrCategory: schedule.domain?.name ?? schedule.category,
      roleOrOrganization: schedule.targetOrganization ?? session.role,
      documentType: requirement.documentType,
    });
    const submission = await prisma.evidenceSubmission.upsert({
      where: { scheduleId_requirementId_submittedById: { scheduleId: schedule.id, requirementId: requirement.id, submittedById: session.sub } },
      update: {
        status: EvidenceStatus.SUBMITTED,
        originalFilename: file.name,
        storedFilename: uploaded.storedFilename,
        mimeType: file.type,
        fileSize: uploaded.fileSize ?? file.size,
        driveFileId: uploaded.driveFileId,
        driveWebViewLink: uploaded.driveWebViewLink,
        reviewerNote: null,
        submittedAt: new Date(),
        reviewedAt: null,
      },
      create: {
        scheduleId: schedule.id,
        requirementId: requirement.id,
        submittedById: session.sub,
        status: EvidenceStatus.SUBMITTED,
        originalFilename: file.name,
        storedFilename: uploaded.storedFilename,
        mimeType: file.type,
        fileSize: uploaded.fileSize ?? file.size,
        driveFileId: uploaded.driveFileId,
        driveWebViewLink: uploaded.driveWebViewLink,
        submittedAt: new Date(),
      },
    });
    return apiSuccess({ submission }, 201);
  } catch (error) {
    return apiError(error instanceof Error ? error.message : "Upload gagal diproses.", 502);
  }
}
