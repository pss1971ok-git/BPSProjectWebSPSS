"use client";
/* eslint-disable react-hooks/exhaustive-deps */

import { CalendarPlus, Edit3, Plus, Search, Trash2 } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import ScheduleGanttChart from "@/components/ScheduleGanttChart";
import { AppShell, SimpleTable, StatusBadge } from "@/components/app-shell";
import { ConfirmDialog, EmptyState, FormActions, Modal } from "@/components/ui";
import { requestJson } from "@/lib/client";

type Schedule = { id: string; title: string; year: number; category: string; deadline: string; reminderDays: unknown; targetRole: string; status: string; domain?: { name: string } | null; requirements: Array<{ id: string; documentType: string; required: boolean }> };
type FormState = { title: string; description: string; year: string; semester: string; category: string; status: string; deadline: string; targetRole: string; reminderDays: string; documentTypes: string };
const initialForm: FormState = { title: "", description: "", year: "2027", semester: "1", category: "MONEV_SEMESTER", status: "DRAFT", deadline: "", targetRole: "DISKOMINFO", reminderDays: "7,3,1", documentTypes: "Undangan, Dokumentasi, Notulen, Daftar Hadir" };

export default function BpsSchedulesPage() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<FormState>(initialForm);
  const [editing, setEditing] = useState<Schedule | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Schedule | null>(null);
  const [pending, setPending] = useState(false);
  const [view, setView] = useState<"gantt" | "table">("gantt");

  async function load() {
    const data = await requestJson<{ schedules: Schedule[] }>(`/api/bps/schedules?search=${encodeURIComponent(search)}`);
    setSchedules(data.schedules);
  }

  useEffect(() => {
    const timer = setTimeout(() => { load().catch(() => undefined); }, 200);
    return () => clearTimeout(timer);
  }, [search]);

  function openCreate() { setEditing(null); setCreating(true); setForm(initialForm); }

  function openEdit(schedule: Schedule) {
    setEditing(schedule);
    setForm({ ...initialForm, title: schedule.title, category: schedule.category, status: schedule.status, targetRole: schedule.targetRole, deadline: schedule.deadline.slice(0, 10), year: String(schedule.year), semester: "", reminderDays: Array.isArray(schedule.reminderDays) ? schedule.reminderDays.join(",") : "7,3,1", documentTypes: schedule.requirements.map((item) => item.documentType).join(", ") });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    const payload = { ...form, year: Number(form.year), semester: form.semester ? Number(form.semester) : null, reminderDays: form.reminderDays.split(",").map(Number).filter(Number.isFinite), deadline: new Date(form.deadline).toISOString(), documentTypes: form.documentTypes.split(",").map((documentType) => ({ documentType: documentType.trim(), required: true })).filter((item) => item.documentType) };
    try {
      await requestJson("/api/bps/schedules", { method: editing ? "PATCH" : "POST", body: JSON.stringify(editing ? { id: editing.id, data: payload } : payload) });
      toast.success(editing ? "Jadwal diperbarui." : "Jadwal dibuat.");
      setEditing(null);
      setCreating(false);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Jadwal gagal disimpan.");
    } finally { setPending(false); }
  }

  async function remove() {
    if (!deleting) return;
    setPending(true);
    try {
      await requestJson("/api/bps/schedules", { method: "DELETE", body: JSON.stringify({ id: deleting.id }) });
      toast.success("Jadwal dihapus.");
      setDeleting(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Jadwal gagal dihapus.");
    } finally { setPending(false); }
  }

  const field = (key: keyof FormState, label: string, type = "text") => <label className="block text-sm font-medium text-slate-700">{label}<input required={key !== "description" && key !== "semester"} type={type} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" /></label>;
  const table = <SimpleTable headers={["Kegiatan", "Domain", "Tenggat", "Pengingat", "PIC", "Status", "Aksi"]} rows={schedules.map((schedule) => [schedule.title, schedule.domain?.name ?? schedule.category, new Date(schedule.deadline).toLocaleDateString("id-ID"), Array.isArray(schedule.reminderDays) ? schedule.reminderDays.map((day) => `H-${day}`).join(", ") : "-", schedule.targetRole, <StatusBadge key={`${schedule.id}-status`} tone={schedule.status === "ACTIVE" ? "green" : schedule.status === "COMPLETED" ? "blue" : "amber"}>{schedule.status}</StatusBadge>, <div key={`${schedule.id}-actions`} className="flex gap-3"><button onClick={() => openEdit(schedule)} aria-label={`Edit ${schedule.title}`} className="text-blue-600"><Edit3 className="h-4 w-4" /></button><button onClick={() => setDeleting(schedule)} aria-label={`Hapus ${schedule.title}`} className="text-rose-600"><Trash2 className="h-4 w-4" /></button></div>])} />;

  return <AppShell role="BPS" title="Jadwal kegiatan" description="Kelola aktivitas tahunan, tenggat, interval pengingat, dan penanggung jawab.">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Cari jadwal" placeholder="Cari kegiatan" className="rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm shadow-sm" /></div><button onClick={openCreate} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"><Plus className="h-4 w-4" />Tambah kegiatan</button></div>
    {!schedules.length ? <EmptyState title="Belum ada jadwal" description="Buat jadwal baru atau ubah kata kunci pencarian." /> : <>
      <div className="mb-4 flex items-center justify-between gap-3"><p className="text-sm text-slate-500">{schedules.length} jadwal ditemukan</p><div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-sm"><button onClick={() => setView("gantt")} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${view === "gantt" ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>Gantt Chart</button><button onClick={() => setView("table")} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${view === "table" ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>Tabel</button></div></div>
      {view === "gantt" ? <ScheduleGanttChart schedules={schedules} onEdit={openEdit} /> : table}
    </>}
    <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800"><CalendarPlus className="mr-2 inline h-4 w-4" />Setiap jadwal aktif menjadi sumber pengingat otomatis dan checklist bukti dukung.</div>
    {(editing !== null || creating) && <Modal title={editing ? "Edit jadwal" : "Tambah jadwal"} onClose={() => { setEditing(null); setCreating(false); }}><form onSubmit={submit} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2">{field("title", "Nama kegiatan")}{field("deadline", "Tenggat", "date")}{field("year", "Tahun", "number")}{field("semester", "Semester", "number")}</div><div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium text-slate-700">Kategori<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"><option value="MONEV_SEMESTER">Monev semester</option><option value="KAJIAN">Kajian</option><option value="MUSRENBANG">Musrenbang</option><option value="EPSS_INDICATOR">Indikator EPSS</option><option value="OTHER">Lainnya</option></select></label><label className="block text-sm font-medium text-slate-700">Target role<select value={form.targetRole} onChange={(event) => setForm({ ...form, targetRole: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"><option value="DISKOMINFO">Diskominfo</option><option value="BAPPERIDA">Bapperida</option><option value="LOKUS_PRIORITAS">Lokus Prioritas</option></select></label></div>{field("reminderDays", "Pengingat (contoh: 7,3,1)")} {field("documentTypes", "Requirement dokumen (pisahkan koma)")} {field("description", "Deskripsi")}<FormActions pending={pending} onCancel={() => { setEditing(null); setCreating(false); }} /></form></Modal>}
    {deleting && <ConfirmDialog title="Hapus jadwal" message={`Jadwal “${deleting.title}” akan dihapus. Tindakan ini tidak dapat dibatalkan.`} onCancel={() => setDeleting(null)} onConfirm={remove} pending={pending} />}
  </AppShell>;
}
