import { Building2 } from "lucide-react";
import { redirect } from "next/navigation";
import LoginForm from "@/components/login-form";
import { getSession, roleDashboard } from "@/lib/auth";

export const instant = false;

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect(roleDashboard[session.role]);
  return <main className="grid min-h-screen bg-slate-100 lg:grid-cols-[0.9fr_1.1fr]"><section className="hidden bg-[#0B1120] p-12 text-white lg:flex lg:flex-col lg:justify-between"><div className="flex items-center gap-3"><Building2 className="h-6 w-6 text-blue-300" /><span className="font-semibold">SIPSS-EPSS</span></div><div><p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-blue-300">Akses terkontrol</p><h1 className="max-w-lg text-4xl font-semibold leading-tight">Satu pintu untuk memastikan setiap bukti siap diverifikasi.</h1><p className="mt-5 max-w-md leading-7 text-slate-400">Gunakan akun sesuai peran organisasi untuk mengakses jadwal, dokumen, dan pengingat kegiatan.</p></div><p className="text-sm text-slate-500">Sistem Informasi PSS-EPSS Kota Pangkal Pinang</p></section><section className="flex items-center justify-center p-6 sm:p-10"><div className="w-full max-w-md"><div className="mb-8 lg:hidden"><div className="mb-4 grid h-10 w-10 place-items-center rounded-lg bg-[#0B1120] text-white">S</div><p className="text-sm font-semibold text-blue-600">SIPSS-EPSS Kota Pangkal Pinang</p></div><h2 className="text-3xl font-semibold tracking-tight">Masuk ke sistem</h2><p className="mt-2 text-sm text-slate-500">Masukkan akun organisasi Anda untuk melanjutkan.</p><LoginForm /></div></section></main>;
}
