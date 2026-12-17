"use client";

import { LoaderCircle, UploadCloud, X } from "lucide-react";
import { useRef, useState } from "react";

export function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label={title}>
    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4"><h2 className="text-lg font-semibold text-slate-950">{title}</h2><button onClick={onClose} aria-label="Tutup" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button></div>
      <div className="p-5">{children}</div>
    </div>
  </div>;
}

export function ConfirmDialog({ title, message, confirmLabel = "Hapus", onCancel, onConfirm, pending = false }: { title: string; message: string; confirmLabel?: string; onCancel: () => void; onConfirm: () => void; pending?: boolean }) {
  return <Modal title={title} onClose={onCancel}><p className="text-sm leading-6 text-slate-600">{message}</p><div className="mt-6 flex justify-end gap-3"><button onClick={onCancel} disabled={pending} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">Batal</button><button onClick={onConfirm} disabled={pending} className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{pending && <LoaderCircle className="h-4 w-4 animate-spin" />}{confirmLabel}</button></div></Modal>;
}

export function LoadingSkeleton({ className = "h-24" }: { className?: string }) { return <div className={`animate-pulse rounded-xl bg-slate-200 ${className}`} aria-label="Memuat" />; }

export function EmptyState({ title, description }: { title: string; description: string }) { return <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center"><p className="font-semibold text-slate-800">{title}</p><p className="mt-2 text-sm text-slate-500">{description}</p></div>; }

export function UploadDropzone({ accept, pending, onFile }: { accept?: string; pending?: boolean; onFile: (file: File) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  function receive(file: File | undefined) { if (file) onFile(file); }
  return <div onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); receive(event.dataTransfer.files[0]); }} className={`rounded-xl border-2 border-dashed p-6 text-center transition ${dragging ? "border-blue-500 bg-blue-50" : "border-slate-300 hover:border-blue-400 hover:bg-slate-50"}`}>
    <input ref={inputRef} type="file" accept={accept} className="sr-only" onChange={(event) => receive(event.target.files?.[0])} />
    <UploadCloud className="mx-auto h-7 w-7 text-blue-600" />
    <p className="mt-3 text-sm font-semibold text-slate-800">Tarik file ke sini atau pilih dari perangkat</p>
    <p className="mt-1 text-xs text-slate-500">PDF, DOCX, XLSX, JPG, PNG. Maksimal 15 MB.</p>
    <button type="button" onClick={() => inputRef.current?.click()} disabled={pending} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{pending && <LoaderCircle className="h-4 w-4 animate-spin" />}Pilih file</button>
  </div>;
}

export function FormActions({ pending, onCancel }: { pending?: boolean; onCancel: () => void }) { return <div className="mt-6 flex justify-end gap-3"><button type="button" onClick={onCancel} disabled={pending} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">Batal</button><button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{pending && <LoaderCircle className="h-4 w-4 animate-spin" />}Simpan</button></div>; }
