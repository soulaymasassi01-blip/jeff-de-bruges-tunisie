"use server";

import { z } from "zod";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { refreshSite } from "@/lib/admin";
import { applyPlan, planImport, type ImportIssue } from "@/lib/catalogue-io";
import { sql } from "@/lib/db";
import { formatPrice } from "@/lib/money";

export type ImportState = {
  ok: boolean; applied: boolean; message: string;
  errors: ImportIssue[]; warnings: ImportIssue[];
  newProducts: string[]; updatedProducts: number; newVariants: number; updatedVariants: number;
  priceChanges: { product: string; variant: string; from: string; to: string }[];
};
const empty: ImportState = { ok: false, applied: false, message: "", errors: [], warnings: [], newProducts: [], updatedProducts: 0, newVariants: 0, updatedVariants: 0, priceChanges: [] };

export async function importCatalogue(_: ImportState, fd: FormData): Promise<ImportState> {
  const user = await requireUser();
  const text = String(fd.get("text") ?? "");
  if (!text.trim()) return { ...empty, message: "Choisissez d’abord un fichier CSV." };
  if (text.length > 3_000_000) return { ...empty, message: "Fichier trop volumineux (3 Mo maximum)." };
  const plan = await planImport(text);
  const state: ImportState = {
    ok: !plan.errors.length, applied: false, message: "", errors: plan.errors.slice(0, 200), warnings: plan.warnings.slice(0, 200),
    newProducts: plan.newProducts, updatedProducts: plan.updatedProducts.length, newVariants: plan.newVariants, updatedVariants: plan.updatedVariants,
    priceChanges: plan.priceChanges.map((c) => ({ ...c, from: formatPrice(c.from), to: formatPrice(c.to) })),
  };
  if (plan.errors.length) return { ...state, message: `${plan.errors.length} erreur(s) à corriger dans le fichier : rien n’a été importé.` };
  if (fd.get("mode") !== "apply") return { ...state, message: "Analyse terminée : vérifiez les changements ci-dessous, puis confirmez l’import." };
  try { await applyPlan(plan); } catch (e) { return { ...state, ok: false, message: `L’import a échoué, aucune modification n’a été enregistrée (${(e as Error).message}).` }; }
  await audit(user, "import", "product", null, `Import CSV : ${plan.newProducts.length} produit(s) créé(s), ${plan.updatedProducts.length} mis à jour, ${plan.priceChanges.length} prix modifié(s)`, { priceChanges: plan.priceChanges, newProducts: plan.newProducts });
  refreshSite();
  return { ...state, applied: true, message: "Import terminé. Les nouveaux produits sont créés en brouillon (sauf statut indiqué) : complétez leurs images et descriptions avant publication." };
}

/* ------------------------------------------------------- Mise à jour des prix */
export type PriceState = { ok: boolean; applied: boolean; message: string; changes: { product: string; variant: string; from: string; to: string }[] };
const priceSchema = z.object({
  scope: z.enum(["all", "collection", "category"]), target: z.string(),
  percent: z.coerce.number().min(-50, "Baisse de 50 % maximum.").max(100, "Hausse de 100 % maximum.").refine((v) => v !== 0, "Indiquez un pourcentage non nul."),
  rounding: z.enum(["1", "100", "500", "1000"]),
});

export async function bulkPrices(_: PriceState, fd: FormData): Promise<PriceState> {
  const user = await requireUser("admin");
  const p = priceSchema.safeParse({ scope: fd.get("scope"), target: String(fd.get("target") ?? ""), percent: String(fd.get("percent") ?? "").replace(",", "."), rounding: fd.get("rounding") });
  if (!p.success) return { ok: false, applied: false, message: p.error.issues[0].message, changes: [] };
  const { scope, target, percent, rounding } = p.data;
  if (scope !== "all" && !target) return { ok: false, applied: false, message: "Choisissez la collection ou la catégorie.", changes: [] };
  const rows = await sql<{ id: string; product: string; label: string; price_millimes: number }[]>`
    select v.id, p.name as product, v.label, v.price_millimes from product_variants v join products p on p.id = v.product_id
    where v.price_millimes is not null and p.status <> 'archived'
      and (${scope} = 'all'
        or (${scope} = 'collection' and exists (select 1 from product_collections pc where pc.product_id = p.id and pc.collection_id::text = ${target}))
        or (${scope} = 'category' and exists (select 1 from product_categories pc join categories c on c.id = pc.category_id where pc.product_id = p.id and (c.id::text = ${target} or c.parent_id::text = ${target}))))
    order by p.sort_order, p.name, v.sort_order`;
  const step = Number(rounding);
  const changes = rows.map((r) => ({ ...r, to: Math.max(0, Math.round((r.price_millimes * (1 + percent / 100)) / step) * step) })).filter((r) => r.to !== r.price_millimes);
  const view = changes.map((c) => ({ product: c.product, variant: c.label, from: formatPrice(c.price_millimes), to: formatPrice(c.to) }));
  if (!changes.length) return { ok: false, applied: false, message: "Aucun prix ne change avec ces paramètres.", changes: [] };
  if (fd.get("mode") !== "apply") return { ok: true, applied: false, message: `${changes.length} prix seront modifiés (${percent > 0 ? "+" : ""}${percent} %). Vérifiez puis confirmez.`, changes: view };
  await sql.begin(async (tx) => { for (const c of changes) await tx`update product_variants set price_millimes = ${c.to}, updated_at = now() where id = ${c.id}`; });
  await audit(user, "update", "product_variant", null, `Mise à jour groupée des prix : ${percent > 0 ? "+" : ""}${percent} % sur ${changes.length} variante(s)`, { percent, rounding: step, changes: view });
  refreshSite();
  return { ok: true, applied: true, message: `${changes.length} prix mis à jour. Le détail est consigné dans le journal.`, changes: view };
}
