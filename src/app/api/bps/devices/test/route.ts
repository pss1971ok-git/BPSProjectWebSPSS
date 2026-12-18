import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess, isApiResponse, requireSession } from "@/lib/api";
import { sendWhatsAppTest } from "@/services/whatsappService";

export async function POST(request: NextRequest) {
  const session = await requireSession(["BPS"]);
  if (isApiResponse(session)) return session;
  const parsed = z.object({ deviceId: z.string().min(1), phone: z.string().trim().min(8).max(30) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Nomor tujuan atau perangkat tidak valid.");
  try {
    await sendWhatsAppTest({ deviceId: parsed.data.deviceId, phone: parsed.data.phone, message: "Test Send SIMON-EPSS (Sistem Informasi Monitoring & Evaluasi PSS-EPSS Kota Pangkal Pinang) berhasil." });
    return apiSuccess({ success: true, message: "Pesan uji berhasil dikirim." });
  } catch (error) {
    return apiError(error instanceof Error ? error.message : "Pesan uji gagal dikirim.", 502);
  }
}
