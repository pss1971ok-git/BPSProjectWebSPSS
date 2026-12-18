import { ArrowLeft, Building2 } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import LoginForm from "@/components/login-form";
import { getSession, roleDashboard } from "@/lib/auth";
import Image from "next/image";

export const instant = false;

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect(roleDashboard[session.role]);
  return (
    <main className="grid min-h-screen bg-[#F8FAFC] lg:grid-cols-12">
      <section className="relative overflow-hidden bg-[#0B1120] text-white lg:col-span-6">
        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage: "radial-gradient(#94a3b8 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="relative flex min-h-[560px] flex-col px-6 py-7 sm:px-10 lg:min-h-screen lg:px-14 lg:py-10">
          <Link
            href="/"
            className="group flex w-fit items-center gap-3 rounded-xl outline-none transition hover:opacity-80 focus-visible:ring-2 focus-visible:ring-blue-300"
          >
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
          <div className="my-auto max-w-xl py-16 lg:py-24">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-400/10 px-3 py-1.5 text-xs font-semibold text-blue-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Kota Pangkal Pinang <span className="text-blue-400">•</span>{" "}
              PSS-EPSS 2027
            </div>
            <h1 className="mt-7 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
              Satu ruang kerja untuk bukti yang siap dipertanggungjawabkan.
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-slate-300">
              Kelola jadwal, pengingat, pemenuhan bukti, dan verifikasi EPSS
              secara terukur bersama lintas perangkat daerah.
            </p>
          </div>
          <p className="text-xs text-slate-500">
            BPS Kota Pangkal Pinang{" "}
            <span className="mx-2 text-slate-700">•</span> Diskominfo{" "}
            <span className="mx-2 text-slate-700">•</span> Bapperida
          </p>
        </div>
      </section>
      <section className="flex flex-col lg:col-span-6">
        <div className="flex items-center justify-between px-6 py-6 sm:px-10 lg:px-14">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-[#0B1120] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Beranda
          </Link>
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-semibold text-[#0B1120] lg:hidden"
          >
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#0B1120] text-xs font-bold text-white">
              S
            </span>
            SIMON-EPSS
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-6 pb-12 sm:px-10 lg:px-14 lg:pb-20">
          <div className="w-full max-w-md">
            <div className="mb-8">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                Portal akses organisasi
              </div>
              <h2 className="text-3xl font-semibold tracking-tight text-[#0B1120] sm:text-4xl">
                Masuk ke Portal
              </h2>
              <p className="mt-3 max-w-sm text-sm leading-6 text-slate-500">
                Gunakan akun instansi Anda untuk mengakses dashboard SIMON-EPSS.
              </p>
            </div>
            <LoginForm />
          </div>
        </div>
      </section>
    </main>
  );
}
