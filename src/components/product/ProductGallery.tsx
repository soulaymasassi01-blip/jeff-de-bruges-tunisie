"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ImageOff, X, ZoomIn } from "lucide-react";
import type { MediaRef } from "@/lib/types";

export function ProductGallery({ images, name }: { images: MediaRef[]; name: string }) {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const n = images.length;
  const go = useCallback((d: number) => setI((x) => (x + d + n) % n), [n]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    const t = trigger.current;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "Tab") { e.preventDefault(); closeBtn.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); t?.focus(); };
  }, [open, go]);

  if (!n) {
    return (
      <div className="flex aspect-square w-full flex-col items-center justify-center gap-3 bg-cream text-muted">
        <ImageOff aria-hidden className="h-8 w-8" />
        <p className="text-sm">Photo à venir</p>
      </div>
    );
  }
  const img = images[i];

  return (
    <div className="flex flex-col gap-4 lg:flex-row-reverse">
      <div className="relative flex-1">
        <button ref={trigger} type="button" onClick={() => setOpen(true)}
          className="group relative block aspect-square w-full cursor-zoom-in overflow-hidden bg-cream"
          onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }}
          onMouseLeave={() => setZoom(null)} aria-label={`Agrandir la photo : ${img.alt || name}`}>
          <Image src={img.url} alt={img.alt || name} fill priority sizes="(min-width:1024px) 46vw, 100vw"
            className="object-cover transition-transform duration-300 ease-out motion-reduce:transition-none"
            style={zoom ? { transform: "scale(1.8)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined} />
          <span aria-hidden className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-paper/90 px-3 py-1.5 text-[0.68rem] uppercase tracking-[0.16em] text-chocolate">
            <ZoomIn className="h-3.5 w-3.5" /> Agrandir
          </span>
        </button>
        {n > 1 && (
          <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-between px-2 lg:hidden">
            <button type="button" onClick={() => go(-1)} className="bg-paper/90 p-2" aria-label="Photo précédente"><ChevronLeft aria-hidden className="h-5 w-5" /></button>
            <button type="button" onClick={() => go(1)} className="bg-paper/90 p-2" aria-label="Photo suivante"><ChevronRight aria-hidden className="h-5 w-5" /></button>
          </div>
        )}
      </div>
      {n > 1 && (
        <ul className="flex gap-3 overflow-x-auto lg:w-20 lg:flex-col" aria-label="Photos du produit">
          {images.map((m, k) => (
            <li key={m.id} className="shrink-0">
              <button type="button" onClick={() => setI(k)} aria-current={k === i}
                className={`relative block h-20 w-20 overflow-hidden bg-cream ring-offset-2 ring-offset-paper ${k === i ? "ring-2 ring-chocolate" : "opacity-75 hover:opacity-100"}`}
                aria-label={`Afficher la photo ${k + 1} sur ${n}`}>
                <Image src={m.url} alt="" fill sizes="80px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <AnimatePresence>
        {open && (
          <motion.div role="dialog" aria-modal="true" aria-label={`Photos : ${name}`} className="fixed inset-0 z-[70] flex flex-col bg-espresso/95"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex items-center justify-between px-5 py-4 text-cream">
              <p className="text-sm">{i + 1} / {n} — {img.alt || name}</p>
              <button ref={closeBtn} type="button" onClick={() => setOpen(false)} className="p-2" aria-label="Fermer"><X aria-hidden className="h-6 w-6" /></button>
            </div>
            <div className="relative flex-1" onClick={() => setOpen(false)}>
              <motion.div key={img.id} className="absolute inset-4 sm:inset-10" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
                <Image src={img.url} alt={img.alt || name} fill sizes="100vw" className="object-contain" />
              </motion.div>
            </div>
            {n > 1 && (
              <div className="flex justify-center gap-4 pb-6">
                <button type="button" onClick={() => go(-1)} className="btn btn-light" aria-label="Photo précédente"><ChevronLeft aria-hidden className="h-4 w-4" /></button>
                <button type="button" onClick={() => go(1)} className="btn btn-light" aria-label="Photo suivante"><ChevronRight aria-hidden className="h-4 w-4" /></button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
