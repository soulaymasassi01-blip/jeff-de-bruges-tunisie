"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "@/components/site/ProductCard";
import type { ProductCard as P } from "@/lib/types";
import { t } from "@/i18n/fr";
import { activeCount, applyFilters, AVAILABILITY_LABELS, BUDGETS, EMPTY, fromParams, toParams, WEIGHTS, type Filters } from "./filters";

type Cat = { slug: string; name: string; parent_slug: string | null };
type Col = { slug: string; name: string };
const PAGE = 12;

export function CatalogueBrowser({ products, categories, collections, lockedCollection }: {
  products: P[]; categories: Cat[]; collections: Col[]; lockedCollection?: string;
}) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [f, setF] = useState<Filters>(() => fromParams(new URLSearchParams(params.toString())));
  const [q, setQ] = useState(f.q);
  const [shown, setShown] = useState(PAGE);
  const [panel, setPanel] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  // Recherche différée (frappe fluide)
  useEffect(() => {
    const id = setTimeout(() => setF((x) => (x.q === q ? x : { ...x, q })), 180);
    return () => clearTimeout(id);
  }, [q]);

  // Synchronisation de l'URL (partageable, retour arrière conservé)
  useEffect(() => {
    const qs = toParams(f);
    const next = qs ? `${pathname}?${qs}` : pathname;
    if (next !== `${pathname}${params.toString() ? `?${params}` : ""}`) router.replace(next, { scroll: false });
    setShown(PAGE);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f]);

  // Panneau mobile : Échap, verrouillage du défilement, focus
  useEffect(() => {
    if (!panel) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("button, input")?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setPanel(false); };
    window.addEventListener("keydown", onKey);
    const btn = opener.current;
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); btn?.focus(); };
  }, [panel]);

  const results = useMemo(() => applyFilters(products, f), [products, f]);
  const availabilities = useMemo(() => [...new Set(products.map((p) => p.availability))].filter((a) => a in AVAILABILITY_LABELS), [products]);
  const count = activeCount(f);

  const toggle = (key: "categories" | "collections" | "budgets" | "weights" | "availability", v: string) =>
    setF((x) => ({ ...x, [key]: x[key].includes(v) ? x[key].filter((y) => y !== v) : [...x[key], v] }));
  const reset = () => { setQ(""); setF(EMPTY); };

  const roots = categories.filter((c) => !c.parent_slug);
  const facetCount = (pred: (p: P) => boolean) => products.filter(pred).length;

  const groups = (
    <div className="flex flex-col divide-y divide-sand">
      <FilterGroup title={t.catalogue.category}>
        {roots.map((r) => (
          <div key={r.slug} className="flex flex-col gap-1">
            <Check label={r.name} checked={f.categories.includes(r.slug)} onChange={() => toggle("categories", r.slug)} strong
              n={facetCount((p) => p.categories.some((c) => c.slug === r.slug || c.parent_slug === r.slug))} />
            <div className="ml-6 flex flex-col gap-1">
              {categories.filter((c) => c.parent_slug === r.slug).map((c) => (
                <Check key={c.slug} label={c.name} checked={f.categories.includes(c.slug)} onChange={() => toggle("categories", c.slug)}
                  n={facetCount((p) => p.categories.some((x) => x.slug === c.slug))} />
              ))}
            </div>
          </div>
        ))}
      </FilterGroup>
      {!lockedCollection && (
        <FilterGroup title={t.catalogue.collection}>
          {collections.map((c) => (
            <Check key={c.slug} label={c.name} checked={f.collections.includes(c.slug)} onChange={() => toggle("collections", c.slug)}
              n={facetCount((p) => p.collections.some((x) => x.slug === c.slug))} />
          ))}
        </FilterGroup>
      )}
      <FilterGroup title={t.catalogue.budget}>
        {BUDGETS.map((b) => (
          <Check key={b.key} label={b.label} checked={f.budgets.includes(b.key)} onChange={() => toggle("budgets", b.key)}
            n={facetCount((p) => p.variants.some((v) => v.price_millimes !== null && v.price_millimes >= b.min && v.price_millimes <= b.max))} />
        ))}
      </FilterGroup>
      <FilterGroup title={t.catalogue.weight}>
        {WEIGHTS.map((b) => (
          <Check key={b.key} label={b.label} checked={f.weights.includes(b.key)} onChange={() => toggle("weights", b.key)}
            n={facetCount((p) => p.variants.some((v) => v.weight_g !== null && v.weight_g >= b.min && v.weight_g <= b.max))} />
        ))}
      </FilterGroup>
      {availabilities.length > 0 && (
        <FilterGroup title={t.catalogue.availability}>
          {availabilities.map((a) => (
            <Check key={a} label={AVAILABILITY_LABELS[a]} checked={f.availability.includes(a)} onChange={() => toggle("availability", a)}
              n={facetCount((p) => p.availability === a)} />
          ))}
        </FilterGroup>
      )}
    </div>
  );

  return (
    <section className="container-site grid gap-10 pb-12 pt-8 lg:grid-cols-[260px_1fr] lg:gap-14" aria-label="Produits">
      {/* Barre d’outils */}
      <div className="flex flex-col gap-4 lg:col-span-2 lg:flex-row lg:items-center lg:justify-between">
        <label className="relative flex w-full max-w-xl items-center">
          <span className="sr-only">{t.catalogue.search}</span>
          <Search aria-hidden className="pointer-events-none absolute left-4 h-4 w-4 text-muted" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ballotin, gianduja, céramique…"
            className="field !pl-11" autoComplete="off" enterKeyHint="search" />
        </label>
        <div className="flex items-center gap-3">
          <button ref={opener} type="button" onClick={() => setPanel(true)} className="btn btn-outline text-chocolate lg:hidden" aria-haspopup="dialog">
            <SlidersHorizontal aria-hidden className="h-4 w-4" /> {t.catalogue.filters}{count > 0 && ` (${count})`}
          </button>
          <label className="flex items-center gap-2 text-sm text-muted">
            <span className="hidden sm:inline">{t.catalogue.sort}</span>
            <select value={f.sort} onChange={(e) => setF((x) => ({ ...x, sort: e.target.value as Filters["sort"] }))}
              className="field !w-auto !py-2.5 pr-8 text-ink">
              {Object.entries(t.catalogue.sortOptions).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        </div>
      </div>

      {/* Filtres bureau */}
      <aside className="hidden lg:block" aria-label={t.catalogue.filters}>
        <div className="sticky top-40 flex max-h-[calc(100vh-11rem)] flex-col overflow-y-auto pr-2">
          <div className="flex items-center justify-between pb-3">
            <p className="eyebrow text-chocolate">{t.catalogue.filters}</p>
            {count > 0 && <button type="button" onClick={reset} className="link-underline text-xs text-teal-ink">{t.catalogue.reset}</button>}
          </div>
          {groups}
        </div>
      </aside>

      {/* Résultats */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-4">
          <p className="text-sm text-muted" role="status" aria-live="polite">{t.catalogue.results(results.length)}</p>
          {count > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Filtres actifs">
              {f.q && <Chip label={`« ${f.q} »`} onRemove={() => setQ("")} />}
              {f.categories.map((s) => <Chip key={s} label={categories.find((c) => c.slug === s)?.name ?? s} onRemove={() => toggle("categories", s)} />)}
              {f.collections.map((s) => <Chip key={s} label={collections.find((c) => c.slug === s)?.name ?? s} onRemove={() => toggle("collections", s)} />)}
              {f.budgets.map((s) => <Chip key={s} label={BUDGETS.find((b) => b.key === s)?.label ?? s} onRemove={() => toggle("budgets", s)} />)}
              {f.weights.map((s) => <Chip key={s} label={WEIGHTS.find((b) => b.key === s)?.label ?? s} onRemove={() => toggle("weights", s)} />)}
              {f.availability.map((s) => <Chip key={s} label={AVAILABILITY_LABELS[s] ?? s} onRemove={() => toggle("availability", s)} />)}
            </ul>
          )}
        </div>
        {results.length === 0 ? (
          <div className="flex flex-col items-start gap-4 py-16">
            <p className="font-display text-2xl text-chocolate">{t.catalogue.empty}</p>
            <p className="text-muted">Essayez un autre mot-clé ou retirez un filtre.</p>
            <button type="button" onClick={reset} className="btn btn-primary">{t.catalogue.reset}</button>
          </div>
        ) : (
          <>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-10 pt-8 md:grid-cols-3 md:gap-x-6">
              {results.slice(0, shown).map((p, i) => (
                <li key={p.id}><ProductCard product={p} priority={i < 3} sizes="(min-width:1280px) 26vw, (min-width:768px) 30vw, 46vw" /></li>
              ))}
            </ul>
            {shown < results.length && (
              <div className="flex flex-col items-center gap-3 pt-14">
                <p className="text-xs text-muted">{Math.min(shown, results.length)} sur {results.length}</p>
                <button type="button" onClick={() => setShown((s) => s + PAGE)} className="btn btn-outline text-chocolate">{t.catalogue.more}</button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Panneau mobile */}
      <AnimatePresence>
        {panel && (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <motion.div className="absolute inset-0 bg-ink/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setPanel(false)} />
            <motion.div ref={panelRef} role="dialog" aria-modal="true" aria-label={t.catalogue.filters}
              className="absolute inset-y-0 right-0 flex w-[min(92vw,420px)] flex-col bg-paper"
              initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "tween", duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
              <div className="flex items-center justify-between border-b border-sand px-5 py-4">
                <p className="eyebrow text-chocolate">{t.catalogue.filters}</p>
                <button type="button" onClick={() => setPanel(false)} className="-mr-2 p-2" aria-label={t.nav.close}><X aria-hidden className="h-5 w-5" /></button>
              </div>
              <div className="flex-1 overflow-y-auto px-5">{groups}</div>
              <div className="grid grid-cols-2 gap-3 border-t border-sand p-4">
                <button type="button" onClick={reset} className="btn btn-outline text-chocolate">Effacer</button>
                <button type="button" onClick={() => setPanel(false)} className="btn btn-primary">{t.catalogue.apply} ({results.length})</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-1.5 py-5">
      <legend className="float-left mb-2 w-full text-[0.7rem] font-medium uppercase tracking-[0.18em] text-chocolate">{title}</legend>
      {children}
    </fieldset>
  );
}

function Check({ label, checked, onChange, n, strong }: { label: string; checked: boolean; onChange: () => void; n: number; strong?: boolean }) {
  return (
    <label className={`group flex cursor-pointer items-center gap-3 py-1 text-sm ${n === 0 && !checked ? "opacity-45" : ""}`}>
      <input type="checkbox" checked={checked} onChange={onChange} className="h-4 w-4 shrink-0 accent-[var(--color-chocolate)]" />
      <span className={`flex-1 ${strong ? "font-medium text-ink" : "text-ink/85"} group-hover:text-chocolate`}>{label}</span>
      <span className="text-xs tabular-nums text-muted">{n}</span>
    </label>
  );
}

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <li>
      <button type="button" onClick={onRemove} className="inline-flex items-center gap-1.5 border border-sand-dark/60 bg-cream px-3 py-1 text-xs text-ink hover:border-chocolate">
        {label} <X aria-hidden className="h-3 w-3" /><span className="sr-only">(retirer ce filtre)</span>
      </button>
    </li>
  );
}
