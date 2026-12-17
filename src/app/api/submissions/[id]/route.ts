import { EvidenceStatus } from "@prisma/client";
import { NextRequest } from "next/server";
import { apiError, apiSuccess, isApiResponse, requireSession } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { deleteFile } from "@/services/googleDriveService";

const removableStatuses = new Set<EvidenceStatus>([EvidenceStatus.SUBMITTED, EvidenceStatus.REJECTED]);

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession(["BPS", "DISKOMINFO", "BAPPERIDA", "LOKUS_PRIORITAS"]);
  if (isApiResponse(session)) return session;
  const { id } = await params;
  const submission = await prisma.evidenceSubmission.findUnique({ where: { id }, include: { schedule: true } });
  if (!submission) return apiError("Dokumen tidak ditemukan.", 404);
  const isBps = session.role === "BPS";
  const ownsSubmission = session.role === submission.schedule.targetRole;
  if (!isBps && (!ownsSubmission || !removableStatuses.has(submission.status))) return apiError("Dokumen ini tidak dapat dihapus pada status saat ini.", 403);
  try {
    if (submission.driveFileId) await deleteFile(submission.driveFileId);
    await prisma.evidenceSubmission.delete({ where: { id } });
    return apiSuccess({ success: true });
  } catch (error) {
    return apiError(error instanceof Error ? error.message : "Dokumen gagal dihapus.", 502);
  }
}
