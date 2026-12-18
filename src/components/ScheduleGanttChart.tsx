"use client";

import { CalendarDays, Search } from "lucide-react";
import { useState } from "react";

export type GanttSchedule = {
  id: string;
  title: string;
  year: number;
  category: string;
  deadline: string;
  reminderDays: unknown;
  targetRole: string;
  status: string;
  domain?: { name: string } | null;
  requirements: Array<{ id: string; documentType: string; required: boolean }>;
};

type ScheduleGanttChartProps = {
  schedules: GanttSchedule[];
  onEdit: (schedule: GanttSchedule) => void;
};

const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const roles = ["DISKOMINFO", "BAPPERIDA", "LOKUS_PRIORITAS"];
const roleLabels: Record<string, string> = { DISKOMINFO: "DISKOMINFO", BAPPERIDA: "BAPPERIDA", LOKUS_PRIORITAS: "LOKUS PRIORITAS" };
const roleColors: Record<string, { bar: string; dot: string; text: string }> = {
  DISKOMINFO: { bar: "bg-blue-500", dot: "bg-blue-600", text: "text-blue-700" },
  BAPPERIDA: { bar: "bg-emerald-500", dot: "bg-emerald-600", text: "text-emerald-700" },
  LOKUS_PRIORITAS: { bar: "bg-amber-500", dot: "bg-amber-600", text: "text-amber-700" },
};

function dateAtYearStart(year: number) {
  return Date.UTC(year, 0, 1);
}

function dateAtYearEnd(year: number) {
  return Date.UTC(year + 1, 0, 1);
}

function toDateValue(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.getTime();
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" });
}

function reminderValues(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is number => typeof item === "number" && item >= 0) : [];
}

function scheduleWindow(schedule: GanttSchedule, year: number) {
  const deadline = toDateValue(schedule.deadline) ?? dateAtYearStart(year);
  const reminders = reminderValues(schedule.reminderDays);
  const leadDays = Math.max(14, ...reminders);
  const start = deadline - leadDays * 86_400_000;
  const yearStart = dateAtYearStart(year);
  const yearEnd = dateAtYearEnd(year);
  const visibleStart = Math.max(start, yearStart);
  const visibleEnd = Math.min(deadline, yearEnd);
  const startPercent = ((visibleStart - yearStart) / (yearEnd - yearStart)) * 100;
  const endPercent = ((visibleEnd - yearStart) / (yearEnd - yearStart)) * 100;
  const width = Math.max(endPercent - startPercent, 2.2);
  return { deadline, startPercent: Math.max(0, startPercent), width: Math.min(width, 100 - Math.max(0, startPercent)), yearStart, yearEnd, reminders };
}

function isMuted(status: string) {
  return status === "COMPLETED" || status === "ARCHIVED" || status === "INACTIVE";
}

export default function ScheduleGanttChart({ schedules, onEdit }: ScheduleGanttChartProps) {
  const availableYears = Array.from(new Set(schedules.map((schedule) => schedule.year))).sort((a, b) => a - b);
  const [selectedYear, setSelectedYear] = useState(availableYears[0] ?? new Date().getFullYear());
  const [roleFilter, setRoleFilter] = useState("SEMUA");
  const [statusFilter, setStatusFilter] = useState("SEMUA");
  const [search, setSearch] = useState("");
  const year = availableYears.includes(selectedYear) ? selectedYear : availableYears[0] ?? new Date().getFullYear();
  const filtered = schedules.filter((schedule) => schedule.year === year && (roleFilter === "SEMUA" || schedule.targetRole === roleFilter) && (statusFilter === "SEMUA" || schedule.status === statusFilter) && schedule.title.toLowerCase().includes(search.toLowerCase().trim()));
  const statuses = Array.from(new Set(schedules.map((schedule) => schedule.status))).sort();
  const today = new Date();
  const todayStart = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const todayPosition = today.getFullYear() === year ? ((todayStart - dateAtYearStart(year)) / (dateAtYearEnd(year) - dateAtYearStart(year))) * 100 : null;

  return <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><h2 className="text-base font-semibold text-slate-900">Gantt Chart</h2><p className="mt-1 text-sm text-slate-500">Visualisasi tenggat dan jadwal pengingat kegiatan.</p></div>
      <label className="text-sm font-medium text-slate-700">Tahun<select value={year} onChange={(event) => setSelectedYear(Number(event.target.value))} className="ml-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">{(availableYears.length ? availableYears : [year]).map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
    </div>
    <div className="mt-5 flex flex-wrap gap-3">
      <label className="relative min-w-[210px] flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari kegiatan" aria-label="Cari kegiatan di Gantt Chart" className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm" /></label>
      <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} aria-label="Filter PIC" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="SEMUA">Semua PIC</option>{roles.map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}</select>
      <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter status" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="SEMUA">Semua status</option>{statuses.map((status) => <option key={status} value={status}>{status}</option>)}</select>
    </div>
    <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600"><span className="font-semibold text-slate-700">Legenda:</span>{roles.map((role) => <span key={role} className="inline-flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-full ${roleColors[role].dot}`} />{roleLabels[role]}</span>)}<span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-slate-400" />Selesai / arsip</span></div>
    {!filtered.length ? <div className="mt-5 rounded-xl border border-dashed border-slate-300 px-6 py-12 text-center"><CalendarDays className="mx-auto h-8 w-8 text-slate-300" /><p className="mt-3 font-semibold text-slate-800">Tidak ada jadwal yang cocok</p><p className="mt-1 text-sm text-slate-500">Ubah filter, tahun, atau kata kunci pencarian.</p></div> : <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200"><div className="min-w-[980px]">
      <div className="grid grid-cols-[280px_minmax(700px,1fr)] border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500"><div className="sticky left-0 z-20 border-r border-slate-200 bg-slate-50 px-4 py-3">Kegiatan / PIC</div><div className="grid grid-cols-12">{months.map((month) => <div key={month} className="border-r border-slate-200 px-2 py-3 text-center last:border-r-0">{month}</div>)}</div></div>
      <div className="relative"><div className="pointer-events-none absolute bottom-0 left-[280px] right-0 top-0 grid grid-cols-12">{months.map((month) => <div key={month} className="border-r border-slate-100 last:border-r-0" />)}</div>{todayPosition !== null && <div className="pointer-events-none absolute bottom-0 top-0 z-10 border-l-2 border-dashed border-rose-400" style={{ left: `calc(280px + (100% - 280px) * ${todayPosition / 100})` }}><span className="absolute -left-4 -top-6 whitespace-nowrap rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600">Hari Ini</span></div>}{filtered.map((schedule) => { const window = scheduleWindow(schedule, year); const colors = roleColors[schedule.targetRole] ?? { bar: "bg-slate-500", dot: "bg-slate-600", text: "text-slate-700" }; const muted = isMuted(schedule.status); return <div key={schedule.id} className="relative grid min-h-[76px] grid-cols-[280px_minmax(700px,1fr)] border-b border-slate-100 last:border-b-0"><div className="sticky left-0 z-20 flex min-w-0 flex-col justify-center border-r border-slate-200 bg-white px-4"><p className="truncate text-sm font-semibold text-slate-800" title={schedule.title}>{schedule.title}</p><span className={`mt-1 w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold ${muted ? "bg-slate-100 text-slate-500" : `bg-slate-100 ${colors.text}`}`}>{roleLabels[schedule.targetRole] ?? schedule.targetRole}</span></div><div className="relative"><button type="button" onClick={() => onEdit(schedule)} className="group absolute top-1/2 z-20 h-8 -translate-y-1/2 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-blue-500" style={{ left: `${window.startPercent}%`, width: `${window.width}%` }} title={`Edit ${schedule.title}`}><span className={`absolute inset-y-1 left-0 right-0 rounded-md shadow-sm transition group-hover:brightness-95 ${muted ? "bg-slate-400" : colors.bar}`} /><span className="pointer-events-none absolute -top-2 left-1/2 z-30 hidden w-64 -translate-x-1/2 -translate-y-full rounded-lg bg-slate-900 p-3 text-left text-xs font-normal text-white shadow-xl group-hover:block group-focus:block"><strong className="block text-sm">{schedule.title}</strong><span className="mt-1 block text-slate-300">Domain: {schedule.domain?.name ?? "-"}</span><span className="block text-slate-300">PIC: {roleLabels[schedule.targetRole] ?? schedule.targetRole}</span><span className="block text-slate-300">Tenggat: {formatDate(schedule.deadline)}</span><span className="block text-slate-300">Pengingat: {window.reminders.length ? window.reminders.map((day) => `H-${day}`).join(", ") : "-"}</span><span className="block text-slate-300">Status: {schedule.status}</span></span></button>{window.reminders.map((day) => { const point = window.deadline - day * 86_400_000; const position = ((point - window.yearStart) / (window.yearEnd - window.yearStart)) * 100; return position >= window.startPercent && position <= window.startPercent + window.width ? <span key={day} className={`pointer-events-none absolute top-1/2 z-20 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white ${muted ? "bg-slate-600" : colors.dot}`} style={{ left: `${position}%` }} aria-label={`Pengingat H-${day}`} /> : null; })}{<span className={`pointer-events-none absolute top-1/2 z-20 h-3 w-3 -translate-y-1/2 rotate-45 border-2 border-white shadow-sm ${muted ? "bg-slate-600" : colors.dot}`} style={{ left: `${Math.min(((window.deadline - window.yearStart) / (window.yearEnd - window.yearStart)) * 100, 99.3)}%` }} aria-label={`Tenggat ${formatDate(schedule.deadline)}`} />}</div></div>; })}</div>
    </div></div>}
  </section>;
}
