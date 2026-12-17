"use client";

import { CalendarClock, FileText, Landmark } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell, MetricCard, SectionTitle, StatusBadge } from "@/components/app-shell";
import { EmptyState, LoadingSkeleton, UploadDropzone } from "@/components/ui";
import { requestForm, requestJson } from "@/lib/client";

type Requirement = { id: string; documentType: string; submissions: Array<{ status: string; reviewerNote?: string | null }> };
type Schedule = { id: string; title: string; deadline: string; requirements: Requirement[] };

export default function BapperidaPage() {
  const [schedules, setSchedules] = useState<Schedule[] | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => { void requestJson<{ schedules: Schedule[] }>("/api/workspace?year=2027").then((data) => setSchedules(data.schedules)).catch(() => setSchedules([])); }, []);
  async function upload(scheduleId: string, requirementId: string, file: File) {
    setPending(requirementId);
    const form = new FormData(); form.append("scheduleId", scheduleId); form.append("requirementId", requirementId); form.append("file", file);
    try { await requestForm("/api/submissions/upload", form); toast.success("Dokumen berhasil diunggah."); const data = await requestJson<{ schedules: Schedule[] }>("/api/workspace?year=2027"); setSchedules(data.schedules); } catch (error) { toast.error(error instanceof Error ? error.message : "Upload gagal."); } finally { setPending(null); }
  }
  const total = schedules?.reduce((sum, item) => sum + item.requirements.length, 0) ?? 0;
  const done = schedules?.reduce((sum, item) => sum + item.requirements.filter((requirement) => requirement.submissions.some((submission) => submission.status === "SUBMITTED" || submission.status === "VERIFIED")).length, 0) ?? 0;
  return <AppShell role="BAPPERIDA" title="Dokumentasi perencanaan daerah" description="Pantau pengingat Kajian dan Musrenbang Kota Pangkal Pinang."><div className="grid gap-4 sm:grid-cols-3"><MetricCard label="Requirement dokumen" value={String(total)} detail="Dari jadwal aktif" icon={FileText} /><MetricCard label="Batas terdekat" value={schedules?.[0] ? new Date(schedules[0].deadline).toLocaleDateString("id-ID") : "-"} detail={schedules?.[0]?.title ?? "Belum ada jadwal"} icon={CalendarClock} /><MetricCard label="Status" value={`${done}/${total}`} detail="Dokumen terkumpul" icon={Landmark} /></div><section className="mt-8"><SectionTitle title="Jadwal dokumen akhir tahun" />{!schedules ? <LoadingSkeleton className="h-64" /> : schedules.length ? <div className="grid gap-6 lg:grid-cols-2">{schedules.map((schedule) => <article key={schedule.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-start justify-between gap-4"><div className="grid h-10 w-10 place-items-center rounded-lg bg-blue-50"><FileText className="h-5 w-5 text-blue-600" /></div><StatusBadge tone={schedule.requirements.every((item) => item.submissions.some((submission) => submission.status === "SUBMITTED" || submission.status === "VERIFIED")) ? "green" : "amber"}>{schedule.requirements.every((item) => item.submissions.some((submission) => submission.status === "SUBMITTED" || submission.status === "VERIFIED")) ? "Lengkap" : "Terjadwal"}</StatusBadge></div><h2 className="mt-5 text-lg font-semibold">{schedule.title}</h2><p className="mt-2 text-sm text-slate-500">Batas waktu {new Date(schedule.deadline).toLocaleDateString("id-ID")}</p><div className="mt-5 space-y-4">{schedule.requirements.map((requirement) => { const submission = requirement.submissions[0]; return <div key={requirement.id} className="border-t border-slate-100 pt-4"><div className="mb-3 flex items-center justify-between gap-3"><p className="text-sm font-medium">{requirement.documentType}</p><StatusBadge tone={submission?.status === "VERIFIED" ? "green" : submission?.status === "SUBMITTED" ? "amber" : submission?.status === "REJECTED" ? "rose" : "slate"}>{submission?.status === "VERIFIED" ? "Disetujui" : submission?.status === "SUBMITTED" ? "Menunggu" : submission?.status === "REJECTED" ? "Perlu revisi" : "Belum"}</StatusBadge></div>{submission?.reviewerNote && <p className="mb-3 text-xs text-rose-600">{submission.reviewerNote}</p>}<UploadDropzone pending={pending === requirement.id} onFile={(file) => upload(schedule.id, requirement.id, file)} accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png" /></div>; })}</div></article>)}</div> : <EmptyState title="Belum ada jadwal" description="Jadwal Kajian dan Musrenbang belum tersedia." />}</section></AppShell>;
}
