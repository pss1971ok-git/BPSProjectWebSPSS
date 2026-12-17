"use client";

import { ArrowRight, LockKeyhole } from "lucide-react";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

const roleDashboard: Record<string, string> = { BPS: "/bps", DISKOMINFO: "/diskominfo", BAPPERIDA: "/bapperida", LOKUS_PRIORITAS: "/lokus" };

export default function LoginForm() {
  const router = useRouter(); const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [error, setError] = useState(""); const [pending, setPending] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setPending(true); setError(""); try { const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }), cache: "no-store" }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.message ?? "Login gagal."); toast.success("Login berhasil."); const next = new URLSearchParams(window.location.search).get("next"); router.push(next && next.startsWith("/") ? next : roleDashboard[data.role] ?? "/"); router.refresh(); } catch (loginError) { setError(loginError instanceof Error ? loginError.message : "Login gagal."); setPending(false); } }
  return <form onSubmit={submit} className="mt-8 space-y-5"><div><label htmlFor="email" className="mb-2 block text-sm font-medium">Email organisasi</label><input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm shadow-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-100" /></div><div><label htmlFor="password" className="mb-2 block text-sm font-medium">Kata sandi</label><div className="relative"><LockKeyhole className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm shadow-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-100" /></div></div>{error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}<button disabled={pending} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60">{pending ? "Memeriksa..." : "Masuk ke dashboard"}<ArrowRight className="h-4 w-4" /></button></form>;
}
