"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";

type Hit = { slug: string; name: string; collection: string; price: string; image: string | null; alt: string };

export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 30); else { setQ(""); setHits([]); } }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setHits([]); return; }
    const ctrl = new AbortController();
    setLoading(true);
    const id = setTimeout(() => {
      fetch(`/api/recherche?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
        .then((r) => r.json()).then((d) => setHits(d.results ?? [])).catch(() => {}).finally(() => setLoading(false));
    }, 140);
    return () => { clearTimeout(id); ctrl.abort(); };
  }, [q]);

  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label="Recherche de produits" className="fixed inset-0 z-[70]">
      <div className="absolute inset-0 bg-chocolate/55 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div className="relative bg-paper shadow-2xl animate-fade-up">
        <form className="container-site flex items-center gap-3 py-5" role="search"
          onSubmit={(e) => { e.preventDefault(); if (q.trim()) { router.push(`/recherche?q=${encodeURIComponent(q.trim())}`); onClose(); } }}>
          <Search aria-hidden className="h-5 w-5 shrink-0 text-teal-ink" />
          <label htmlFor="recherche-globale" className="sr-only">Rechercher un produit</label>
          <input ref={input} id="recherche-globale" type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off"
            placeholder="Ballotin, coupe, giandujas, verre soufflé…" className="min-h-[52px] flex-1 bg-transparent font-display text-xl text-chocolate placeholder:text-muted/70 focus:outline-none sm:text-2xl" />
          <button type="button" onClick={onClose} className="inline-flex h-11 w-11 items-center justify-center" aria-label="Fermer la recherche"><X aria-hidden className="h-5 w-5" /></button>
        </form>
        {q.trim().length >= 2 && (
          <div className="border-t border-sand">
            <div className="container-site max-h-[65vh] overflow-y-auto py-4" aria-live="polite">
              {!loading && hits.length === 0 && <p className="py-6 text-muted">Aucun résultat pour « {q} ».</p>}
              <ul className="grid gap-2 sm:grid-cols-2">
                {hits.map((h) => (
                  <li key={h.slug}>
                    <Link href={`/produits/${h.slug}`} onClick={onClose} className="flex items-center gap-4 p-2 transition-colors hover:bg-cream focus-visible:bg-cream">
                      <span className="relative h-16 w-14 shrink-0 overflow-hidden bg-cream">
                        {h.image && <Image src={h.image} alt={h.alt} fill sizes="56px" className="object-cover" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-display text-lg text-chocolate">{h.name}</span>
                        <span className="block text-xs text-muted">{h.collection} · {h.price}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {hits.length > 0 && (
                <Link href={`/recherche?q=${encodeURIComponent(q.trim())}`} onClick={onClose} className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-teal-ink">
                  Voir tous les résultats <ArrowRight aria-hidden className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
