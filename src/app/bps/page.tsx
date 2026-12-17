"use client";

import { Activity, AlertCircle, CheckCircle2, Clock3, Upload } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppShell, MetricCard, ProgressRow, SectionTitle, SimpleTable, StatusBadge } from "@/components/app-shell";
import { LoadingSkeleton } from "@/components/ui";
import { requestJson } from "@/lib/client";

type Dashboard = { schedules: number; activeDevices: number; domainProgress: Array<{ id: string; name: string; completed: number; total: number; percent: number }>; statusCounts: Array<{ status: string; count: number }>; recentNotifications: Array<{ id: string; recipientPhone: string; status: string; sentAt: string; deviceUsed: string }> };
const statusLabels: Record<string, string> = { NOT_SUBMITTED: "Belum dikirim", SUBMITTED: "Menunggu review", VERIFIED: "Terverifikasi", REJECTED: "Perlu revisi" };
const statusColors = ["#94A3B8", "#0284C7", "#059669", "#E11D48"];

export default function BpsDashboard() {
  const [data, setData] = useState<Dashboard | null>(null);
  useEffect(() => { requestJson<Dashboard>("/api/dashboard").then(setData).catch(() => undefined); }, []);
  const verified = data?.statusCounts.find((item) => item.status === "VERIFIED")?.count ?? 0;
  const pending = data?.statusCounts.find((item) => item.status === "SUBMITTED")?.count ?? 0;
  const chartData = data?.domainProgress.map((domain) => ({ ...domain, shortName: domain.name.split(" ").slice(0, 2).join(" ") })) ?? [];
  const pieData = data?.statusCounts.filter((item) => item.count > 0).map((item) => ({ name: statusLabels[item.status] ?? item.status, value: item.count })) ?? [];
  return <AppShell role="BPS" title="Ringkasan eksekutif" description="Pantau kemajuan PSS dan EPSS lintas domain, kegiatan, dan bukti dukung.">
    {!data ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><LoadingSkeleton /><LoadingSkeleton /><LoadingSkeleton /><LoadingSkeleton /></div> : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><MetricCard label="Total jadwal" value={String(data.schedules)} detail="Jadwal aktif di sistem" icon={Activity} /><MetricCard label="Bukti terverifikasi" value={String(verified)} detail="Siap menjadi bukti dukung" icon={CheckCircle2} /><MetricCard label="Perangkat aktif" value={String(data.activeDevices)} detail="Gateway WhatsApp siap pakai" icon={Clock3} /><MetricCard label="Menunggu review" value={String(pending)} detail="Perlu tindak lanjut pembina" icon={AlertCircle} /></div>}
    <div className="mt-8 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]"><section><SectionTitle title="Kemajuan lima domain" /><div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 8 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" /><XAxis dataKey="shortName" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="completed" name="Selesai" fill="#2563EB" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div><div className="mt-6 space-y-5">{data?.domainProgress.map((domain) => <ProgressRow key={domain.id} label={domain.name} value={domain.completed} total={domain.total} />)}</div></div></section><section><SectionTitle title="Status verifikasi" /><div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={pieData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={92} paddingAngle={3}>{pieData.map((entry, index) => <Cell key={`${entry.name}-${index}`} fill={statusColors[index % statusColors.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div><div className="space-y-3">{data?.statusCounts.map((item, index) => <div key={item.status} className="flex items-center justify-between text-sm"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: statusColors[index % statusColors.length] }} />{statusLabels[item.status] ?? item.status}</span><strong>{item.count}</strong></div>)}</div></div></section></div>
    <section className="mt-8"><SectionTitle title="Audit notifikasi terbaru" action={<Link href="/bps/drive" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600"><Upload className="h-4 w-4" />Buka Drive Explorer</Link>} />{data?.recentNotifications.length ? <SimpleTable headers={["Penerima", "Perangkat", "Waktu", "Status"]} rows={data.recentNotifications.map((item) => [item.recipientPhone, item.deviceUsed, new Date(item.sentAt).toLocaleString("id-ID"), <StatusBadge key={item.id} tone={item.status === "SENT" ? "green" : "rose"}>{item.status === "SENT" ? "Terkirim" : "Gagal"}</StatusBadge>])} /> : <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">Belum ada log notifikasi.</p>}</section>
  </AppShell>;
}
