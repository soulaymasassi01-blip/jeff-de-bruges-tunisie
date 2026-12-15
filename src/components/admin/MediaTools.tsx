"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { UploadCloud } from "lucide-react";
import { ActionForm, Submit } from "./client";
import { input } from "./ui";
import type { ActionResult } from "@/lib/admin";

/** Zone de dépôt multi-fichiers (glisser-déposer ou parcourir). */
export function DropUpload({ action }: { action: (p: ActionResult, fd: FormData) => Promise<ActionResult> }) {
  const [files, setFiles] = useState<File[]>([]);
  const [over, setOver] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const sync = (list: File[]) => {
    setFiles(list);
    const dt = new DataTransfer(); list.forEach((f) => dt.items.add(f));
    if (ref.current) ref.current.files = dt.files;
  };
  return (
    <ActionForm action={action} resetOnSuccess className="flex flex-col gap-4">
      <label onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); sync([...files, ...Array.from(e.dataTransfer.files)].slice(0, 30)); }}
        className={`flex cursor-pointer flex-col items-center gap-2 border-2 border-dashed px-6 py-10 text-center text-sm transition-colors focus-within:ring-2 focus-within:ring-teal ${over ? "border-teal bg-[#e7f4f4]" : "border-sand-dark bg-paper"}`}>
        <UploadCloud aria-hidden className="h-8 w-8 text-teal-ink" />
        <span><strong className="text-chocolate">Glissez vos images ici</strong> ou cliquez pour parcourir</span>
        <span className="text-xs text-muted">JPEG, PNG, WebP, AVIF (12 Mo max) ou PDF (40 Mo max) · 30 fichiers par envoi · converties automatiquement en WebP optimisé</span>
        <input ref={ref} type="file" name="files" multiple accept="image/jpeg,image/png,image/webp,image/avif,image/gif,image/tiff,application/pdf" className="sr-only"
          onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
      </label>
      {files.length > 0 && <p className="text-sm text-muted">{files.length} fichier(s) : {files.map((f) => f.name).join(", ")}</p>}
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-end">
        <label className="flex flex-col gap-1 text-xs">Dossier
          <select name="folder" className={input} defaultValue="general">
            {["general", "produits", "collections", "accueil", "boutiques", "instagram", "chocolats"].map((f) => <option key={f}>{f}</option>)}
          </select></label>
        <label className="flex flex-col gap-1 text-xs">Droits d’utilisation
          <select name="rights" className={input} defaultValue="a_verifier"><option value="a_verifier">À vérifier</option><option value="valide">Validés</option></select></label>
        <label className="flex flex-col gap-1 text-xs">Provenance (photographe, fournisseur…)<input name="source" className={input} /></label>
        <Submit>Téléverser</Submit>
      </div>
    </ActionForm>
  );
}

/** Recadrage : tracez un rectangle sur l'image (ou saisissez les valeurs en %). */
export function Cropper({ url, width, height, action }: { url: string; width: number; height: number; action: (p: ActionResult, fd: FormData) => Promise<ActionResult> }) {
  const [box, setBox] = useState({ x: 0, y: 0, w: 1, h: 1 });
  const start = useRef<{ x: number; y: number } | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const pos = (e: React.PointerEvent) => {
    const r = area.current!.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  };
  const pct = (v: number) => Math.round(v * 1000) / 10;
  const setPct = (k: keyof typeof box, v: string) => setBox((b) => ({ ...b, [k]: Math.min(1, Math.max(0, Number(v) / 100 || 0)) }));
  return (
    <ActionForm action={action} className="flex flex-col gap-4">
      {(["x", "y", "w", "h"] as const).map((k) => <input key={k} type="hidden" name={k} value={box[k]} />)}
      <div ref={area} className="relative w-full touch-none select-none overflow-hidden bg-cream" style={{ aspectRatio: `${width} / ${height}` }}
        onPointerDown={(e) => { (e.target as Element).setPointerCapture(e.pointerId); start.current = pos(e); setBox({ ...start.current, w: 0, h: 0 }); }}
        onPointerMove={(e) => { if (!start.current) return; const p = pos(e), s = start.current; setBox({ x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) }); }}
        onPointerUp={() => { start.current = null; }}>
        <Image src={url} alt="" fill sizes="700px" className="pointer-events-none object-contain" />
        <div aria-hidden className="pointer-events-none absolute border-2 border-turquoise shadow-[0_0_0_9999px_rgba(41,23,21,0.55)]"
          style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%` }} />
      </div>
      <p className="text-xs text-muted">Tracez la zone à conserver avec la souris ou le doigt, ou ajustez les valeurs (en % de l’image). L’image n’est jamais déformée.</p>
      <div className="grid grid-cols-4 gap-2">
        {([["x", "Gauche"], ["y", "Haut"], ["w", "Largeur"], ["h", "Hauteur"]] as const).map(([k, l]) => (
          <label key={k} className="flex flex-col gap-1 text-xs">{l} (%)<input type="number" min={0} max={100} step={0.1} className={input} value={pct(box[k])} onChange={(e) => setPct(k, e.target.value)} /></label>
        ))}
      </div>
      <div className="flex gap-3"><Submit>Recadrer l’image</Submit><button type="button" className="text-sm text-muted hover:underline" onClick={() => setBox({ x: 0, y: 0, w: 1, h: 1 })}>Réinitialiser</button></div>
    </ActionForm>
  );
}
