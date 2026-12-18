import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  CircleCheck,
  FileCheck2,
  Landmark,
  MessageSquare,
  ShieldCheck,
  UploadCloud,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { getSession, roleDashboard } from "@/lib/auth";
import ExecutiveViewCard from "@/components/executive-view-card";
import { getExecutiveViewData } from "@/lib/queries";
import Image from "next/image";

export const instant = false;

const pillars = [
  {
    title: "BPS Kota Pangkal Pinang",
    text: "Menyusun jadwal, mengelola perangkat pengingat, memantau bukti, dan melakukan verifikasi.",
    icon: Landmark,
    tone: "blue",
  },
  {
    title: "Diskominfo",
    text: "Menjalankan agenda monev dan mengunggah empat bukti wajib untuk setiap domain dan semester.",
    icon: Building2,
    tone: "indigo",
  },
  {
    title: "Bapperida",
    text: "Mengumpulkan dokumen Kajian dan Musrenbang sebagai bukti perencanaan pembangunan daerah.",
    icon: FileCheck2,
    tone: "emerald",
  },
  {
    title: "Lokus Prioritas",
    text: "Memenuhi bukti dukung indikator EPSS yang ditugaskan kepada perangkat daerah.",
    icon: UsersRound,
    tone: "amber",
  },
];
const workflow = [
  {
    title: "Penjadwalan",
    text: "BPS menetapkan domain, tenggat, requirement, dan PIC.",
    icon: CalendarClock,
  },
  {
    title: "Pengingat otomatis",
    text: "Perangkat Fonnte mengirim pesan sesuai interval H-7, H-3, dan H-1.",
    icon: MessageSquare,
  },
  {
    title: "Unggah bukti",
    text: "Organisasi mengunggah dokumen ke struktur Google Drive yang tertata.",
    icon: UploadCloud,
  },
  {
    title: "Verifikasi BPS",
    text: "BPS memeriksa file, menyetujui, atau mengembalikan dengan catatan revisi.",
    icon: ShieldCheck,
  },
];
export default async function Home() {
  const session = await getSession();
  const ctaHref = session ? roleDashboard[session.role] : "/login";
  const ctaLabel = session ? "Buka Dashboard" : "Masuk ke Sistem";
  const executiveMetrics = await getExecutiveViewData();
  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <nav className="sticky top-0 z-40 border-b border-white/10 bg-[#0B1120]/95 text-white backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-white shadow-lg shadow-blue-950/50 transition group-hover:scale-105">
              <Image
                src="/images/logo-bps.jpeg"
                alt="Logo SIMON-EPSS"
                width={40}
                height={40}
                className="h-full w-full object-contain p-1"
                priority
              />
            </span>
            <span>
              <strong className="block tracking-tight">SIMON-EPSS</strong>
              <small className="block text-xs text-slate-400">
                Kota Pangkal Pinang
              </small>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <a
              href="#alur-kerja"
              className="hidden text-sm text-slate-300 transition hover:text-white sm:inline"
            >
              Alur kerja
            </a>
            <Link
              href={ctaHref}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold transition hover:bg-blue-500"
            >
              {ctaLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </nav>
      <section className="relative overflow-hidden bg-[#0B1120] text-white">
        <div
          className="absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              "linear-gradient(#64748b 1px, transparent 1px), linear-gradient(90deg, #64748b 1px, transparent 1px)",
            backgroundSize: "42px 42px",
          }}
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:py-28">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-400/10 px-3 py-1.5 text-xs font-semibold text-blue-200">
              <CircleCheck className="h-3.5 w-3.5" />
              Kota Pangkal Pinang <span className="text-blue-400">•</span>{" "}
              PSS-EPSS 2027
            </div>
            <h1 className="mt-7 max-w-3xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
              Bukti terarah. Pengingat tepat waktu. Verifikasi yang dapat
              dipertanggungjawabkan.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
              Satu portal institusional untuk mengelola Pembinaan Statistik
              Sektoral, kesiapan EPSS, dokumen bukti, dan kolaborasi lintas
              perangkat daerah.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link
                href={ctaHref}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-[#0B1120] transition hover:bg-blue-50"
              >
                {session ? "Buka Dashboard" : "Masuk ke Portal"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#alur-kerja"
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-white/40 hover:bg-white/5"
              >
                Lihat Alur Kerja
                <ChevronDown className="h-4 w-4" />
              </a>
            </div>
          </div>
          <ExecutiveViewCard />
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
            Empat ruang kerja
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Satu standar kerja, peran yang jelas.
          </h2>
          <p className="mt-4 leading-7 text-slate-600">
            Setiap organisasi melihat tugas, dokumen, dan status yang relevan
            tanpa kehilangan jejak audit.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map(({ title, text, icon: Icon, tone }) => (
            <article
              key={title}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
            >
              <div
                className={`grid h-11 w-11 place-items-center rounded-xl ${tone === "blue" ? "bg-blue-50 text-blue-600" : tone === "indigo" ? "bg-indigo-50 text-indigo-600" : tone === "emerald" ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
            </article>
          ))}
        </div>
      </section>
      <section id="alur-kerja" className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">
                Alur end-to-end
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                Dari jadwal hingga bukti disetujui.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-slate-500">
              Sistem menghubungkan pekerjaan lapangan dengan kontrol
              administrasi BPS dalam satu jejak yang rapi.
            </p>
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-4">
            {workflow.map(({ title, text, icon: Icon }, index) => (
              <div key={title} className="relative">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-[#0B1120] text-sm font-bold text-white">
                    0{index + 1}
                  </span>
                  <Icon className="h-5 w-5 text-blue-600" />
                </div>
                <h3 className="mt-5 font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
                {index < workflow.length - 1 && (
                  <span className="absolute left-10 top-5 hidden h-px w-[calc(100%-2rem)] bg-slate-200 md:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="grid gap-6 rounded-2xl border border-slate-200 bg-[#0B1120] p-6 text-white shadow-xl sm:p-8 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-300">
              Kesiapan EPSS
            </p>
            <h2 className="mt-3 text-2xl font-semibold">
              Lima domain, satu pandangan eksekutif.
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-400">
              Pantau kelengkapan dan tindak lanjut setiap domain dari dashboard
              BPS.
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {executiveMetrics.domains.map((domain, index) => (
              <div
                key={domain.name}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.04] px-4 py-3 text-sm"
              >
                <span className="flex items-center gap-2 text-slate-300">
                  <span className="text-xs text-slate-500">0{index + 1}</span>
                  {domain.name}
                </span>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              </div>
            ))}
          </div>
        </div>
      </section>
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="font-semibold text-slate-800">
              SIMON-EPSS Kota Pangkal Pinang
            </p>
            <p className="mt-1 text-xs">
              Sistem Informasi Monitoring & Evaluasi PSS-EPSS.
            </p>
          </div>
          <Link
            href={ctaHref}
            className="inline-flex items-center gap-2 font-semibold text-blue-600"
          >
            {session ? "Buka Dashboard" : "Masuk ke Sistem"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </footer>
    </main>
  );
}
