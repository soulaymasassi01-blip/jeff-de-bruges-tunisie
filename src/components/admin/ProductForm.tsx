"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Plus, Trash2 } from "lucide-react";
import { ActionForm, F, MediaDialog, Submit, type PickerMedia, type UploadFn } from "./client";
import { input } from "./ui";
import type { ActionResult } from "@/lib/admin";

export type VariantDraft = {
  id?: string; label: string; price: string; weight_g: string; pieces_min: string; pieces_max: string; size_label: string; sku: string; availability: string;
};
export type ProductDraft = {
  name: string; slug: string; subtitle: string; description: string; details: string; status: string; availability: string; is_featured: boolean;
  sort_order: number; source_page: string; source_note: string; seo_title: string; seo_description: string;
  categories: string[]; collections: string[]; images: string[]; variants: VariantDraft[];
};
type Opt = { id: string; name: string; parent?: string | null };

const AVAIL: [string, string][] = [["non_renseignee", "Non renseignée (non affichée)"], ["disponible", "Disponible en boutique"], ["sur_commande", "Sur commande"], ["indisponible", "Momentanément indisponible"]];
const emptyVariant = (): VariantDraft => ({ label: "", price: "", weight_g: "", pieces_min: "", pieces_max: "", size_label: "", sku: "", availability: "non_renseignee" });

function move<T>(a: T[], i: number, d: number) { const b = [...a]; const j = i + d; if (j < 0 || j >= b.length) return b; [b[i], b[j]] = [b[j], b[i]]; return b; }

export function ProductForm({ action, initial, categories, collections, media, upload, isNew }: {
  action: (prev: ActionResult, fd: FormData) => Promise<ActionResult>; initial: ProductDraft; categories: Opt[]; collections: Opt[];
  media: PickerMedia[]; upload: UploadFn; isNew: boolean;
}) {
  const [variants, setVariants] = useState<VariantDraft[]>(initial.variants.length ? initial.variants : [emptyVariant()]);
  const [images, setImages] = useState<string[]>(initial.images);
  const [known, setKnown] = useState(media);
  const [pick, setPick] = useState(false);
  const [seoT, setSeoT] = useState(initial.seo_title);
  const [seoD, setSeoD] = useState(initial.seo_description);
  const setV = (i: number, k: keyof VariantDraft, v: string) => setVariants((vs) => vs.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  return (
    <ActionForm action={action} className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <input type="hidden" name="variants" value={JSON.stringify(variants)} />
      <input type="hidden" name="images" value={JSON.stringify(images)} />
      <div className="flex min-w-0 flex-col gap-6">
        <section className="flex flex-col gap-4 border border-sand bg-white p-5 lg:p-6">
          <h2 className="font-display text-lg text-chocolate">Informations</h2>
          <F label="Nom du produit" name="name" required><input className={input} defaultValue={initial.name} required /></F>
          <div className="grid gap-4 md:grid-cols-2">
            <F label="Sous-titre / mention" name="subtitle" hint="Affiché en étiquette sur la photo (ex. « Nouveauté »)."><input className={input} defaultValue={initial.subtitle} /></F>
            <F label="Adresse de la page (slug)" name="slug" hint="Laissez vide pour la générer depuis le nom. Modifier l’adresse casse les liens existants."><input className={input} defaultValue={initial.slug} pattern="[a-z0-9\-]*" /></F>
          </div>
          <F label="Description" name="description" hint="Uniquement des informations vérifiées (catalogue, fiche fournisseur)."><textarea rows={5} className={input} defaultValue={initial.description} /></F>
          <F label="Précisions (dimensions, contenu…)" name="details"><textarea rows={3} className={input} defaultValue={initial.details} /></F>
        </section>

        <section className="flex flex-col gap-4 border border-sand bg-white p-5 lg:p-6">
          <div className="flex items-center justify-between"><h2 className="font-display text-lg text-chocolate">Formats et prix</h2>
            <button type="button" onClick={() => setVariants((v) => [...v, emptyVariant()])} className="inline-flex items-center gap-1.5 text-sm text-teal-ink hover:underline"><Plus aria-hidden className="h-4 w-4" /> Ajouter un format</button></div>
          <p className="text-xs text-muted">Prix en dinars avec 3 décimales (ex. <strong>50,500</strong>). Laissez vide pour « prix sur demande ». Les prix sont repris tels quels, jamais arrondis.</p>
          <ol className="flex flex-col gap-3">
            {variants.map((v, i) => (
              <li key={i} className="border border-sand bg-paper p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-[0.12em] text-muted">Format {i + 1}</span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => setVariants((vs) => move(vs, i, -1))} disabled={i === 0} className="p-1.5 disabled:opacity-30" aria-label={`Monter le format ${i + 1}`}><ArrowUp aria-hidden className="h-4 w-4" /></button>
                    <button type="button" onClick={() => setVariants((vs) => move(vs, i, 1))} disabled={i === variants.length - 1} className="p-1.5 disabled:opacity-30" aria-label={`Descendre le format ${i + 1}`}><ArrowDown aria-hidden className="h-4 w-4" /></button>
                    <button type="button" onClick={() => setVariants((vs) => vs.filter((_, j) => j !== i))} className="p-1.5 text-[#9b2c1f]" aria-label={`Supprimer le format ${i + 1}`}><Trash2 aria-hidden className="h-4 w-4" /></button>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="flex flex-col gap-1 text-xs lg:col-span-2">Libellé *<input className={input} value={v.label} onChange={(e) => setV(i, "label", e.target.value)} placeholder="Ballotin n°1" required /></label>
                  <label className="flex flex-col gap-1 text-xs">Prix (DT)<input className={input} value={v.price} onChange={(e) => setV(i, "price", e.target.value)} placeholder="50,500" inputMode="decimal" /></label>
                  <label className="flex flex-col gap-1 text-xs">Grammage (g)<input className={input} value={v.weight_g} onChange={(e) => setV(i, "weight_g", e.target.value)} inputMode="numeric" /></label>
                  <label className="flex flex-col gap-1 text-xs">Chocolats (min)<input className={input} value={v.pieces_min} onChange={(e) => setV(i, "pieces_min", e.target.value)} inputMode="numeric" /></label>
                  <label className="flex flex-col gap-1 text-xs">Chocolats (max)<input className={input} value={v.pieces_max} onChange={(e) => setV(i, "pieces_max", e.target.value)} inputMode="numeric" /></label>
                  <label className="flex flex-col gap-1 text-xs">Taille / dimensions<input className={input} value={v.size_label} onChange={(e) => setV(i, "size_label", e.target.value)} placeholder="T2" /></label>
                  <label className="flex flex-col gap-1 text-xs">Référence (SKU)<input className={input} value={v.sku} onChange={(e) => setV(i, "sku", e.target.value)} /></label>
                  <label className="flex flex-col gap-1 text-xs lg:col-span-2">Disponibilité du format
                    <select className={input} value={v.availability} onChange={(e) => setV(i, "availability", e.target.value)}>{AVAIL.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
                </div>
              </li>
            ))}
          </ol>
          {!variants.length && <p className="text-sm text-[#9b2c1f]">Aucun format : le produit ne pourra pas être publié.</p>}
        </section>

        <section className="flex flex-col gap-4 border border-sand bg-white p-5 lg:p-6">
          <div className="flex items-center justify-between"><h2 className="font-display text-lg text-chocolate">Photos</h2>
            <button type="button" onClick={() => setPick(true)} className="inline-flex items-center gap-1.5 text-sm text-teal-ink hover:underline"><ImagePlus aria-hidden className="h-4 w-4" /> Ajouter des photos</button></div>
          <p className="text-xs text-muted">La première photo sert de vignette dans les listes. Utilisez les flèches pour changer l’ordre.</p>
          {images.length ? (
            <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {images.map((id, i) => {
                const m = known.find((x) => x.id === id);
                return (
                  <li key={id} className="flex flex-col gap-1.5">
                    <div className="relative aspect-square overflow-hidden border border-sand bg-cream">
                      {m && <Image src={m.url} alt={m.alt} fill sizes="200px" className="object-cover" />}
                      {i === 0 && <span className="absolute left-1.5 top-1.5 bg-chocolate px-1.5 py-0.5 text-[0.62rem] text-cream">Principale</span>}
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex">
                        <button type="button" onClick={() => setImages((a) => move(a, i, -1))} disabled={i === 0} className="p-1 disabled:opacity-30" aria-label="Déplacer avant"><ArrowUp aria-hidden className="h-4 w-4 -rotate-90" /></button>
                        <button type="button" onClick={() => setImages((a) => move(a, i, 1))} disabled={i === images.length - 1} className="p-1 disabled:opacity-30" aria-label="Déplacer après"><ArrowDown aria-hidden className="h-4 w-4 -rotate-90" /></button>
                      </div>
                      <button type="button" onClick={() => setImages((a) => a.filter((x) => x !== id))} className="p-1 text-[#9b2c1f]" aria-label="Retirer cette photo"><Trash2 aria-hidden className="h-4 w-4" /></button>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : <p className="border border-dashed border-sand-dark p-6 text-center text-sm text-muted">Aucune photo : le site affichera « Photo à venir ».</p>}
          <MediaDialog open={pick} onClose={() => setPick(false)} media={known} upload={upload} selected={images}
            onPick={(m) => { setKnown((k) => (k.some((x) => x.id === m.id) ? k : [m, ...k])); setImages((a) => (a.includes(m.id) ? a.filter((x) => x !== m.id) : [...a, m.id])); }} />
        </section>

        <section className="flex flex-col gap-4 border border-sand bg-white p-5 lg:p-6">
          <h2 className="font-display text-lg text-chocolate">Référencement (SEO)</h2>
          <F label={`Titre pour Google (${seoT.length}/70)`} name="seo_title" hint="Laissez vide pour utiliser le nom du produit."><input className={input} value={seoT} onChange={(e) => setSeoT(e.target.value)} maxLength={70} /></F>
          <F label={`Description pour Google (${seoD.length}/170)`} name="seo_description" hint="Laissez vide pour utiliser la description."><textarea rows={2} className={input} value={seoD} onChange={(e) => setSeoD(e.target.value)} maxLength={170} /></F>
        </section>
      </div>

      <aside className="flex flex-col gap-6">
        <section className="flex flex-col gap-4 border border-sand bg-white p-5">
          <F label="Statut" name="status">
            <select className={input} defaultValue={initial.status}><option value="draft">Brouillon (invisible)</option><option value="published">Publié</option><option value="archived">Archivé (masqué)</option></select>
          </F>
          <F label="Disponibilité affichée" name="availability"><select className={input} defaultValue={initial.availability}>{AVAIL.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></F>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_featured" defaultChecked={initial.is_featured} className="h-4 w-4" /> Mettre en avant</label>
          <F label="Ordre d’affichage" name="sort_order" hint="Plus petit = affiché en premier."><input type="number" className={input} defaultValue={initial.sort_order} /></F>
          <Submit className="w-full">{isNew ? "Créer le produit" : "Enregistrer"}</Submit>
        </section>
        <section className="flex flex-col gap-2 border border-sand bg-white p-5">
          <h2 className="mb-1 font-display text-lg text-chocolate">Catégories</h2>
          {categories.map((c) => (
            <label key={c.id} className={`flex items-center gap-2 text-sm ${c.parent ? "ml-5" : "font-medium"}`}>
              <input type="checkbox" name="categories" value={c.id} defaultChecked={initial.categories.includes(c.id)} className="h-4 w-4" /> {c.name}
            </label>
          ))}
        </section>
        <section className="flex flex-col gap-2 border border-sand bg-white p-5">
          <h2 className="mb-1 font-display text-lg text-chocolate">Collections</h2>
          {collections.map((c) => (
            <label key={c.id} className="flex items-center gap-2 text-sm"><input type="checkbox" name="collections" value={c.id} defaultChecked={initial.collections.includes(c.id)} className="h-4 w-4" /> {c.name}</label>
          ))}
        </section>
        <section className="flex flex-col gap-3 border border-sand bg-white p-5">
          <h2 className="font-display text-lg text-chocolate">Source</h2>
          <F label="Page du catalogue" name="source_page"><input type="number" min={1} className={input} defaultValue={initial.source_page} /></F>
          <F label="Note interne de provenance" name="source_note" hint="Non affichée sur le site."><textarea rows={3} className={input} defaultValue={initial.source_note} /></F>
        </section>
      </aside>
    </ActionForm>
  );
}
