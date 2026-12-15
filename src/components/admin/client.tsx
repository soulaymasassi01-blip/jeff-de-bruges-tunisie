"use client";

import Image from "next/image";
import { cloneElement, createContext, startTransition, useActionState, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertTriangle, Check, ImagePlus, Loader2, Search, Upload, X } from "lucide-react";
import type { ActionResult } from "@/lib/admin";

/* ------------------------------------------------------------------ Formulaire d'action */
const ErrorsCtx = createContext<Record<string, string>>({});
export const useFieldError = (name: string) => useContext(ErrorsCtx)[name];

const initial: ActionResult = { ok: false, message: "" };

export function ActionForm({ action, children, className = "", id, resetOnSuccess = false }: {
  action: (prev: ActionResult, fd: FormData) => Promise<ActionResult>; children: React.ReactNode; className?: string; id?: string; resetOnSuccess?: boolean;
}) {
  const [state, run, pending] = useActionState(action, initial);
  const ref = useRef<HTMLFormElement>(null);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (state.ok) { setDirty(false); if (resetOnSuccess) ref.current?.reset(); }
    if (state.errors) ref.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
  }, [state, resetOnSuccess]);
  // Avertit avant de quitter une page modifiée sans enregistrer
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);
  return (
    <ErrorsCtx.Provider value={state.errors ?? {}}>
      <form id={id} ref={ref} className={className} onChange={() => setDirty(true)}
        onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => run(fd)); }}>
        {state.message && (
          <div role={state.ok ? "status" : "alert"} className={`mb-5 flex items-start gap-2 border-l-4 px-4 py-3 text-sm ${state.ok ? "border-teal bg-[#e7f4f4] text-ink" : "border-[#b4432f] bg-[#fbeeea] text-ink"}`}>
            {state.ok ? <Check aria-hidden className="mt-0.5 h-4 w-4 text-teal" /> : <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 text-[#b4432f]" />}
            <span>{state.message}</span>
          </div>
        )}
        <fieldset disabled={pending} className="contents">{children}</fieldset>
      </form>
    </ErrorsCtx.Provider>
  );
}

export function Submit({ children, variant = "primary", className = "", name, value, form }: {
  children: React.ReactNode; variant?: "primary" | "ghost" | "danger"; className?: string; name?: string; value?: string; form?: string;
}) {
  const { pending } = useFormStatus();
  const styles = { primary: "bg-chocolate text-cream hover:bg-ink", ghost: "border border-sand-dark text-chocolate hover:border-chocolate bg-paper", danger: "bg-[#9b2c1f] text-white hover:bg-[#7d2318]" };
  return (
    <button type="submit" name={name} value={value} form={form} disabled={pending}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-60 ${styles[variant]} ${className}`}>
      {pending && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />}{children}
    </button>
  );
}

/** Champ avec libellé visible et message d'erreur relié. */
export function F({ label, name, hint, required, children, className = "" }: {
  label: string; name: string; hint?: string; required?: boolean; children: React.ReactElement<Record<string, unknown>>; className?: string;
}) {
  const err = useFieldError(name);
  const uid = useId();
  const id = `a-${name.replace(/[^\w-]/g, "_")}-${uid.replace(/[^\w-]/g, "")}`;
  const child = cloneElement(children, { id, name: (children.props.name as string | undefined) ?? name, "aria-invalid": err ? true : undefined, "aria-describedby": err ? `${id}-e` : hint ? `${id}-h` : undefined });
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-[0.8rem] font-medium text-ink">{label}{required && <span className="text-copper"> *</span>}</label>
      {child}
      {hint && !err && <p id={`${id}-h`} className="text-xs text-muted">{hint}</p>}
      {err && <p id={`${id}-e`} className="text-xs text-[#9b2c1f]">{err}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ Confirmation nommée */
export function ConfirmAction({ action, label, title, body, confirmLabel, fields, variant = "danger" }: {
  action: (fd: FormData) => Promise<void>; label: React.ReactNode; title: string; body: string; confirmLabel: string;
  fields?: Record<string, string>; variant?: "danger" | "ghost";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open) ref.current?.showModal(); else ref.current?.close(); }, [open]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className={variant === "danger" ? "inline-flex items-center gap-1.5 text-sm text-[#9b2c1f] hover:underline" : "inline-flex items-center gap-1.5 text-sm text-chocolate hover:underline"}>
        {label}
      </button>
      <dialog ref={ref} onClose={() => setOpen(false)} className="m-auto w-[min(92vw,460px)] bg-paper p-0 text-ink backdrop:bg-ink/50">
        <form action={action} className="flex flex-col gap-4 p-6">
          {Object.entries(fields ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <h2 className="font-display text-xl text-chocolate">{title}</h2>
          <p className="text-sm text-muted">{body}</p>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="border border-sand-dark px-4 py-2 text-sm">Annuler</button>
            <Submit variant={variant === "danger" ? "danger" : "primary"}>{confirmLabel}</Submit>
          </div>
        </form>
      </dialog>
    </>
  );
}

/* ------------------------------------------------------------------ Sélecteur de média */
export type PickerMedia = { id: string; url: string; alt: string; folder: string; filename: string };
export type UploadFn = (fd: FormData) => Promise<PickerMedia | { error: string }>;

/** Fenêtre de choix dans la médiathèque, avec téléversement direct. */
export function MediaDialog({ open, onClose, media, onPick, upload, selected = [] }: {
  open: boolean; onClose: () => void; media: PickerMedia[]; onPick: (m: PickerMedia) => void; upload?: UploadFn; selected?: string[];
}) {
  const [list, setList] = useState(media);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open) ref.current?.showModal(); else ref.current?.close(); }, [open]);
  const filtered = useMemo(() => {
    const n = q.toLowerCase();
    return list.filter((m) => !n || m.alt.toLowerCase().includes(n) || m.filename.toLowerCase().includes(n) || m.folder.includes(n)).slice(0, 150);
  }, [list, q]);
  const onUpload = async (files: FileList | null) => {
    if (!files?.length || !upload) return;
    setBusy(true); setErr("");
    for (const f of Array.from(files)) {
      const fd = new FormData(); fd.append("file", f);
      const r = await upload(fd);
      if ("error" in r) { setErr(`${f.name} : ${r.error}`); continue; }
      setList((l) => [r, ...l]); onPick(r);
    }
    setBusy(false);
  };
  return (
    <dialog ref={ref} onClose={onClose} className="m-auto h-[min(86vh,760px)] w-[min(94vw,980px)] bg-paper p-0 backdrop:bg-ink/50">
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-3 border-b border-sand p-4">
          <label className="relative flex-1"><span className="sr-only">Rechercher un média</span>
            <Search aria-hidden className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher (texte alternatif, nom de fichier, dossier)…" className="w-full border border-sand-dark bg-white py-2 pl-9 pr-3 text-sm" />
          </label>
          {upload && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 bg-chocolate px-3 py-2 text-sm text-cream focus-within:ring-2 focus-within:ring-teal">
              {busy ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <Upload aria-hidden className="h-4 w-4" />} Téléverser
              <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => onUpload(e.target.files)} />
            </label>
          )}
          <button type="button" onClick={onClose} className="p-2" aria-label="Fermer"><X aria-hidden className="h-5 w-5" /></button>
        </div>
        {err && <p role="alert" className="bg-[#fbeeea] px-4 py-2 text-sm">{err}</p>}
        <ul className="grid flex-1 grid-cols-3 content-start gap-3 overflow-y-auto p-4 sm:grid-cols-5 lg:grid-cols-6">
          {filtered.map((m) => (
            <li key={m.id}>
              <button type="button" onClick={() => onPick(m)} aria-pressed={selected.includes(m.id)}
                className={`flex w-full flex-col gap-1 text-left ${selected.includes(m.id) ? "ring-2 ring-chocolate ring-offset-2" : ""}`}>
                <span className="relative block aspect-square w-full overflow-hidden bg-cream"><Image src={m.url} alt="" fill sizes="160px" className="object-cover" /></span>
                <span className="line-clamp-2 text-[0.7rem] text-muted">{m.alt || m.filename}</span>
              </button>
            </li>
          ))}
          {!filtered.length && <li className="col-span-full py-10 text-center text-sm text-muted">Aucun média trouvé.</li>}
        </ul>
      </div>
    </dialog>
  );
}

export function MediaPicker({ name, media, value, label = "Image", upload, allowEmpty = true }: {
  name: string; media: PickerMedia[]; value?: string | null; label?: string; upload?: UploadFn; allowEmpty?: boolean;
}) {
  const [known, setKnown] = useState(media);
  const [sel, setSel] = useState<string | null>(value ?? null);
  const [open, setOpen] = useState(false);
  const current = known.find((m) => m.id === sel);
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[0.8rem] font-medium text-ink">{label}</span>
      <input type="hidden" name={name} value={sel ?? ""} />
      <div className="flex items-center gap-3">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden border border-sand bg-cream">
          {current ? <Image src={current.url} alt="" fill sizes="80px" className="object-cover" /> : <span className="grid h-full place-items-center text-[0.65rem] text-muted">Aucune</span>}
        </div>
        <div className="flex flex-col items-start gap-1.5">
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 border border-sand-dark bg-paper px-3 py-1.5 text-sm hover:border-chocolate">
            <ImagePlus aria-hidden className="h-4 w-4" /> {current ? "Changer" : "Choisir"}
          </button>
          {current && allowEmpty && <button type="button" onClick={() => setSel(null)} className="text-xs text-[#9b2c1f] hover:underline">Retirer l’image</button>}
          {current && <span className="max-w-[16rem] truncate text-xs text-muted">{current.alt || current.filename}</span>}
        </div>
      </div>
      <MediaDialog open={open} onClose={() => setOpen(false)} media={known} upload={upload} selected={sel ? [sel] : []}
        onPick={(m) => { setKnown((k) => (k.some((x) => x.id === m.id) ? k : [m, ...k])); setSel(m.id); setOpen(false); }} />
    </div>
  );
}
