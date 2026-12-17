import { EvidenceStatus } from "@prisma/client";
import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess, isApiResponse, requireSession } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession(["BPS"]);
  if (isApiResponse(session)) return session;
  const { id } = await params;
  const parsed = z.object({ status: z.enum([EvidenceStatus.VERIFIED, EvidenceStatus.REJECTED]), reviewerNote: z.string().trim().max(5000).optional().or(z.literal("")) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Data review tidak valid.");
  if (parsed.data.status === EvidenceStatus.REJECTED && !parsed.data.reviewerNote) return apiError("Catatan revisi wajib diisi.");
  try {
    const submission = await prisma.evidenceSubmission.update({ where: { id }, data: { status: parsed.data.status, reviewerNote: parsed.data.reviewerNote || null, reviewedAt: new Date() } });
    return apiSuccess({ submission });
  } catch {
    return apiError("Bukti tidak ditemukan.", 404);
  }
}
