"use client";

import { useActionState, useRef, useState } from "react";
import { importCatalogue, bulkPrices, type ImportState, type PriceState } from "@/app/admin/actions/io";
import { btnGhost, btnPrimary, input } from "./ui";

const initImport: ImportState = { ok: false, applied: false, message: "", errors: [], warnings: [], newProducts: [], updatedProducts: 0, newVariants: 0, updatedVariants: 0, priceChanges: [] };

function Issues({ title, items, tone }: { title: string; items: { line: number; message: string }[]; tone: "red" | "amber" }) {
  if (!items.length) return null;
  return (
    <details open={tone === "red"} className={`border p-3 text-sm ${tone === "red" ? "border-[#e3b1a6] bg-[#fbefec]" : "border-[#ecd8a8] bg-[#fdf6e6]"}`}>
      <summary className="cursor-pointer font-medium">{title} ({items.length})</summary>
      <ul className="mt-2 max-h-64 list-disc overflow-y-auto pl-5">{items.map((e, i) => <li key={i}>Ligne {e.line} : {e.message}</li>)}</ul>
    </details>
  );
}

function Changes({ rows }: { rows: { product: string; variant: string; from: string; to: string }[] }) {
  if (!rows.length) return null;
  return (
    <div className="max-h-80 overflow-auto border border-sand">
      <table className="w-full text-sm"><caption className="sr-only">Prix modifiés</caption>
        <thead className="sticky top-0 bg-paper text-left text-xs text-muted"><tr><th className="p-2">Produit</th><th className="p-2">Variante</th><th className="p-2 text-right">Avant</th><th className="p-2 text-right">Après</th></tr></thead>
        <tbody>{rows.map((c, i) => <tr key={i} className="border-t border-sand"><td className="p-2">{c.product}</td><td className="p-2">{c.variant}</td><td className="p-2 text-right tabular-nums text-muted">{c.from}</td><td className="p-2 text-right font-medium tabular-nums">{c.to}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

export function ImportForm() {
  const [state, action, pending] = useActionState(importCatalogue, initImport);
  const [text, setText] = useState(""), [name, setName] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="text" value={text} />
      <label className="flex flex-col gap-1 text-sm">Fichier CSV (séparateur « ; » ou « , », encodage UTF-8)
        <input ref={fileRef} type="file" accept=".csv,text/csv" className="text-sm" onChange={async (e) => { const f = e.target.files?.[0]; setName(f?.name ?? ""); setText(f ? await f.text() : ""); }} />
      </label>
      <div className="flex flex-wrap gap-3">
        <button name="mode" value="preview" disabled={!text || pending} className={btnGhost}>{pending ? "Analyse…" : "Analyser le fichier"}</button>
        {state.ok && !state.applied && <button name="mode" value="apply" disabled={pending} className={btnPrimary}>Confirmer l’import de « {name} »</button>}
      </div>
      {state.message && <p role="status" className={`text-sm ${state.ok ? "text-[#2f6b3f]" : "text-[#9b2c1f]"}`}>{state.message}</p>}
      {(state.ok || state.errors.length > 0) && (
        <>
          {state.ok && <ul className="grid gap-2 text-sm sm:grid-cols-4">
            {[["Produits créés", state.newProducts.length], ["Produits mis à jour", state.updatedProducts], ["Variantes créées", state.newVariants], ["Prix modifiés", state.priceChanges.length]].map(([l, n]) => <li key={l as string} className="border border-sand bg-paper p-3"><span className="block font-serif text-2xl text-chocolate">{n}</span>{l}</li>)}
          </ul>}
          <Issues title="Erreurs bloquantes" items={state.errors} tone="red" />
          <Issues title="Avertissements" items={state.warnings} tone="amber" />
          {state.newProducts.length > 0 && <p className="text-sm">Nouveaux produits : {state.newProducts.join(", ")}</p>}
          <Changes rows={state.priceChanges} />
        </>
      )}
    </form>
  );
}

const initPrice: PriceState = { ok: false, applied: false, message: "", changes: [] };
export function BulkPriceForm({ collections, categories }: { collections: { id: string; name: string }[]; categories: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(bulkPrices, initPrice);
  const [scope, setScope] = useState("all"), [target, setTarget] = useState(""), [percent, setPercent] = useState(""), [rounding, setRounding] = useState("100");
  const key = [scope, target, percent, rounding].join("|"), [previewed, setPreviewed] = useState("");
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="flex flex-col gap-1 text-xs">Produits concernés
          <select name="scope" className={input} value={scope} onChange={(e) => { setScope(e.target.value); setTarget(""); }}><option value="all">Tout le catalogue</option><option value="collection">Une collection</option><option value="category">Une catégorie</option></select></label>
        <label className="flex flex-col gap-1 text-xs">{scope === "category" ? "Catégorie" : "Collection"}
          <select name="target" className={input} disabled={scope === "all"} value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="">—</option>{(scope === "category" ? categories : collections).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="flex flex-col gap-1 text-xs">Variation (%)<input name="percent" inputMode="decimal" className={input} placeholder="ex. 5 ou -10" required value={percent} onChange={(e) => setPercent(e.target.value)} /></label>
        <label className="flex flex-col gap-1 text-xs">Arrondi
          <select name="rounding" className={input} value={rounding} onChange={(e) => setRounding(e.target.value)}><option value="1">Au millime</option><option value="100">À 0,100 DT</option><option value="500">À 0,500 DT</option><option value="1000">Au dinar</option></select></label>
      </div>
      <div className="flex flex-wrap gap-3">
        <button name="mode" value="preview" disabled={pending} className={btnGhost} onClick={() => setPreviewed(key)}>Prévisualiser</button>
        {state.ok && !state.applied && previewed === key && <button name="mode" value="apply" disabled={pending} className={btnPrimary}>Appliquer ces {state.changes.length} prix</button>}
      </div>
      {state.message && <p role="status" className={`text-sm ${state.ok ? "text-[#2f6b3f]" : "text-[#9b2c1f]"}`}>{state.message}</p>}
      <Changes rows={state.changes} />
    </form>
  );
}
