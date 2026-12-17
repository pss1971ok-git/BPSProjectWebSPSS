"use client";
/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-hooks/exhaustive-deps */

import { ArrowLeft, ExternalLink, Info } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell, SectionTitle, StatusBadge } from "@/components/app-shell";
import { EmptyState, LoadingSkeleton, UploadDropzone } from "@/components/ui";
import { requestForm, requestJson } from "@/lib/client";

type Submission = { id: string; status: string; originalFilename?: string | null; driveWebViewLink?: string | null; reviewerNote?: string | null };
type Requirement = { id: string; documentType: string; submissions: Submission[] };
type Schedule = { id: string; title: string; deadline: string; requirements: Requirement[] };

export function ActivityWorkspace({ id }: { id: string }) {
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<string | null>(null);
  async function load() { const data = await requestJson<{ schedule: Schedule }>(`/api/workspace?id=${id}`); setSchedule(data.schedule); }
  useEffect(() => { void load().catch(() => setSchedule(null)).finally(() => setLoading(false)); }, [id]);
  async function upload(requirementId: string, file: File) { setPending(requirementId); const form = new FormData(); form.append("scheduleId", id); form.append("requirementId", requirementId); form.append("file", file); try { await requestForm("/api/submissions/upload", form); toast.success("Dokumen berhasil diunggah dan menunggu verifikasi."); await load(); } catch (error) { toast.error(error instanceof Error ? error.message : "Upload gagal."); } finally { setPending(null); } }
  if (loading) return <AppShell role="DISKOMINFO" title="Workspace kegiatan" description="Memuat data kegiatan."><LoadingSkeleton className="h-96" /></AppShell>;
  if (!schedule) return <AppShell role="DISKOMINFO" title="Workspace kegiatan" description="Jadwal tidak ditemukan."><EmptyState title="Jadwal tidak ditemukan" description="Kembali ke agenda untuk memilih jadwal yang tersedia." /></AppShell>;
  const complete = schedule.requirements.filter((item) => item.submissions.some((submission) => submission.status === "SUBMITTED" || submission.status === "VERIFIED")).length;
  return <AppShell role="DISKOMINFO" title="Workspace kegiatan" description={`${schedule.title} · Tenggat ${new Date(schedule.deadline).toLocaleDateString("id-ID")}`}>
    <Link href="/diskominfo" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-600"><ArrowLeft className="h-4 w-4" />Kembali ke agenda</Link>
    <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]"><section className="space-y-6"><div className="rounded-2xl border border-blue-100 bg-blue-50 p-5"><Info className="h-5 w-5 text-blue-700" /><h2 className="mt-3 font-semibold text-blue-950">Petunjuk pengumpulan</h2><p className="mt-2 text-sm leading-6 text-blue-900">Unggah dokumen resmi kegiatan. Pastikan nama, tanggal, dan unit penyelenggara terlihat jelas pada setiap berkas.</p></div><div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">Progress bukti</p><p className="mt-2 text-3xl font-semibold">{complete}/{schedule.requirements.length}</p><div className="mt-3 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${schedule.requirements.length ? (complete / schedule.requirements.length) * 100 : 0}%` }} /></div></div></section>
      <section><SectionTitle title="Checklist bukti wajib" action={<StatusBadge tone={complete === schedule.requirements.length ? "green" : "amber"}>{complete}/{schedule.requirements.length} lengkap</StatusBadge>} /><div className="space-y-3">{schedule.requirements.map((requirement, index) => { const submission = requirement.submissions[0]; const status = submission?.status ?? "NOT_SUBMITTED"; return <div key={requirement.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start gap-3"><div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-sm font-semibold text-blue-700">{index + 1}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{requirement.documentType}</h3><StatusBadge tone={status === "VERIFIED" ? "green" : status === "REJECTED" ? "rose" : status === "SUBMITTED" ? "amber" : "slate"}>{status === "VERIFIED" ? "Disetujui" : status === "REJECTED" ? "Perlu revisi" : status === "SUBMITTED" ? "Menunggu Verifikasi" : "Belum diunggah"}</StatusBadge></div>{submission?.originalFilename && <p className="mt-2 text-sm text-slate-500">{submission.originalFilename}</p>}{submission?.reviewerNote && <p className="mt-2 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">Catatan: {submission.reviewerNote}</p>}{submission?.driveWebViewLink && <a href={submission.driveWebViewLink} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600"><ExternalLink className="h-3.5 w-3.5" />Buka file</a>}<div className="mt-4"><UploadDropzone pending={pending === requirement.id} submission={submission ? { id: submission.id, status: submission.status } : undefined} onDeleted={load} onFile={(file) => upload(requirement.id, file)} accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png" /></div></div></div></div>; })}</div></section>
    </div>
  </AppShell>;
}
