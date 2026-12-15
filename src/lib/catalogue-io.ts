import "server-only";
import { formatPrice, parsePrice } from "./money";
import { sql } from "./db";
import { parseCsv } from "./csv";

/** Une ligne = une variante. Format identique à l'export, pour un aller-retour sans perte. */
export const CSV_COLUMNS = [
  "produit_slug", "produit_nom", "sous_titre", "statut", "disponibilite", "categories", "collections",
  "variante_sku", "variante_libelle", "prix_dt", "poids_g", "pieces_min", "pieces_max", "format", "page_source",
] as const;
type Col = (typeof CSV_COLUMNS)[number];

const STATUS: Record<string, string> = { brouillon: "draft", draft: "draft", publie: "published", "publié": "published", published: "published", archive: "archived", "archivé": "archived", archived: "archived" };
const STATUS_OUT: Record<string, string> = { draft: "brouillon", published: "publie", archived: "archive" };
const AVAIL = ["non_renseignee", "disponible", "sur_commande", "indisponible"];

export async function exportRows(): Promise<string[][]> {
  const rows = await sql<{ slug: string; name: string; subtitle: string; status: string; availability: string; cats: string; cols: string; sku: string | null; label: string | null; price_millimes: number | null; weight_g: number | null; pieces_min: number | null; pieces_max: number | null; size_label: string | null; source_page: number | null }[]>`
    select p.slug, p.name, p.subtitle, p.status, p.availability,
      coalesce((select string_agg(c.slug, '|' order by c.slug) from product_categories pc join categories c on c.id = pc.category_id where pc.product_id = p.id), '') cats,
      coalesce((select string_agg(c.slug, '|' order by c.slug) from product_collections pc join collections c on c.id = pc.collection_id where pc.product_id = p.id), '') cols,
      v.sku, v.label, v.price_millimes, v.weight_g, v.pieces_min, v.pieces_max, v.size_label, p.source_page
    from products p left join product_variants v on v.product_id = p.id
    order by p.sort_order, p.name, v.sort_order`;
  return rows.map((r) => [r.slug, r.name, r.subtitle, STATUS_OUT[r.status], r.availability, r.cats, r.cols, r.sku ?? "", r.label ?? "",
    r.price_millimes == null ? "" : formatPrice(r.price_millimes).replace(" DT", ""), r.weight_g?.toString() ?? "", r.pieces_min?.toString() ?? "", r.pieces_max?.toString() ?? "", r.size_label ?? "", r.source_page?.toString() ?? ""]);
}

export type ImportIssue = { line: number; message: string };
export type ImportPlan = {
  errors: ImportIssue[]; warnings: ImportIssue[];
  newProducts: string[]; updatedProducts: string[];
  newVariants: number; updatedVariants: number;
  priceChanges: { product: string; variant: string; from: number | null; to: number | null }[];
  ops: ProductOp[];
};
type VariantOp = { id: string | null; sku: string | null; label: string; price: number | null; weight: number | null; pmin: number | null; pmax: number | null; size: string };
type ProductOp = { id: string | null; slug: string; name: string; subtitle: string | null; status: string | null; availability: string | null; categories: string[] | null; collections: string[] | null; sourcePage: number | null; variants: VariantOp[] };

const intOrNull = (v: string, line: number, label: string, errors: ImportIssue[]) => {
  if (!v.trim()) return null;
  const n = Number(v.trim());
  if (!Number.isInteger(n) || n <= 0) { errors.push({ line, message: `${label} « ${v} » : nombre entier positif attendu.` }); return null; }
  return n;
};

/** Analyse le fichier et calcule les changements, sans rien écrire. */
export async function planImport(text: string): Promise<ImportPlan> {
  const plan: ImportPlan = { errors: [], warnings: [], newProducts: [], updatedProducts: [], newVariants: 0, updatedVariants: 0, priceChanges: [], ops: [] };
  const table = parseCsv(text);
  if (!table.length) { plan.errors.push({ line: 1, message: "Fichier vide." }); return plan; }
  const header = table[0].map((h) => h.trim().toLowerCase());
  const idx = Object.fromEntries(CSV_COLUMNS.map((c) => [c, header.indexOf(c)])) as Record<Col, number>;
  for (const c of ["produit_slug", "variante_libelle", "prix_dt"] as const) if (idx[c] < 0) plan.errors.push({ line: 1, message: `Colonne obligatoire manquante : « ${c} ». Partez du fichier exporté.` });
  if (plan.errors.length) return plan;
  if (table.length > 2001) { plan.errors.push({ line: 1, message: "2 000 lignes maximum par import." }); return plan; }

  const [products, variants, cats, cols] = await Promise.all([
    sql<{ id: string; slug: string; name: string }[]>`select id, slug, name from products`,
    sql<{ id: string; product_id: string; sku: string | null; label: string; price_millimes: number | null }[]>`select id, product_id, sku, label, price_millimes from product_variants`,
    sql<{ id: string; slug: string }[]>`select id, slug from categories`,
    sql<{ id: string; slug: string }[]>`select id, slug from collections`,
  ]);
  const pBySlug = new Map(products.map((p) => [p.slug, p]));
  const vBySku = new Map(variants.filter((v) => v.sku).map((v) => [v.sku!.toLowerCase(), v]));
  const catSlugs = new Map(cats.map((c) => [c.slug, c.id])), colSlugs = new Map(cols.map((c) => [c.slug, c.id]));
  const seenSku = new Map<string, number>(), seenLabel = new Map<string, number>();
  const ops = new Map<string, ProductOp>();
  const get = (r: string[], c: Col) => (idx[c] >= 0 ? (r[idx[c]] ?? "").trim() : "");
  const list = (v: string, known: Map<string, string>, line: number, what: string) => {
    const out: string[] = [];
    for (const s of v.split("|").map((x) => x.trim()).filter(Boolean)) {
      const id = known.get(s);
      if (id) out.push(id); else plan.errors.push({ line, message: `${what} inconnue : « ${s} ». Créez-la d’abord ou corrigez l’adresse (slug).` });
    }
    return out;
  };

  table.slice(1).forEach((r, i) => {
    const line = i + 2;
    const slug = get(r, "produit_slug").toLowerCase(), label = get(r, "variante_libelle"), sku = get(r, "variante_sku") || null;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) { plan.errors.push({ line, message: `Adresse produit « ${slug || "(vide)"} » invalide (minuscules, chiffres, tirets).` }); return; }
    if (!label) {
      if (pBySlug.has(slug) && !get(r, "prix_dt")) plan.warnings.push({ line, message: `« ${slug} » : ligne sans variante, ignorée.` });
      else plan.errors.push({ line, message: "Libellé de variante manquant." });
      return;
    }
    const rawPrice = get(r, "prix_dt");
    const price = rawPrice ? parsePrice(rawPrice) : null;
    if (rawPrice && price === null) plan.errors.push({ line, message: `Prix « ${rawPrice} » illisible. Format attendu : 50,500 (dinars,millimes).` });
    if (!rawPrice) plan.warnings.push({ line, message: `« ${slug} / ${label} » sans prix : affiché « Prix sur demande ».` });
    if (price !== null && price > 0 && price < 1000) plan.warnings.push({ line, message: `Prix très bas (${formatPrice(price)}) : vérifiez qu’il ne s’agit pas d’une erreur de virgule.` });
    if (sku) {
      const k = sku.toLowerCase();
      if (seenSku.has(k)) plan.errors.push({ line, message: `Référence (SKU) « ${sku} » en double (déjà ligne ${seenSku.get(k)}).` });
      seenSku.set(k, line);
      const existing = vBySku.get(k), owner = pBySlug.get(slug);
      if (existing && (!owner || existing.product_id !== owner.id)) plan.errors.push({ line, message: `Référence (SKU) « ${sku} » déjà utilisée par un autre produit.` });
    }
    const lk = `${slug}::${label.toLowerCase()}`;
    if (seenLabel.has(lk)) plan.errors.push({ line, message: `Variante « ${label} » en double pour « ${slug} » (déjà ligne ${seenLabel.get(lk)}).` });
    seenLabel.set(lk, line);
    const st = get(r, "statut").toLowerCase(), av = get(r, "disponibilite").toLowerCase();
    if (st && !STATUS[st]) plan.errors.push({ line, message: `Statut « ${st} » inconnu (brouillon, publie, archive).` });
    if (av && !AVAIL.includes(av)) plan.errors.push({ line, message: `Disponibilité « ${av} » inconnue (${AVAIL.join(", ")}).` });
    const pmin = intOrNull(get(r, "pieces_min"), line, "Pièces min", plan.errors), pmax = intOrNull(get(r, "pieces_max"), line, "Pièces max", plan.errors);
    if (pmin && pmax && pmax < pmin) plan.errors.push({ line, message: "Pièces max inférieur à pièces min." });
    let op = ops.get(slug);
    if (!op) {
      const ex = pBySlug.get(slug), name = get(r, "produit_nom");
      if (!ex && !name) plan.errors.push({ line, message: `Nouveau produit « ${slug} » : le nom (produit_nom) est obligatoire.` });
      op = { id: ex?.id ?? null, slug, name: name || ex?.name || slug, subtitle: idx.sous_titre >= 0 ? get(r, "sous_titre") : null,
        status: st ? STATUS[st] ?? null : null, availability: av || null,
        categories: idx.categories >= 0 ? list(get(r, "categories"), catSlugs, line, "Catégorie") : null,
        collections: idx.collections >= 0 ? list(get(r, "collections"), colSlugs, line, "Collection") : null,
        sourcePage: intOrNull(get(r, "page_source"), line, "Page source", plan.errors), variants: [] };
      ops.set(slug, op);
    }
    const ex = op.id ? (sku ? variants.find((v) => v.product_id === op!.id && v.sku?.toLowerCase() === sku.toLowerCase()) : undefined) ?? variants.find((v) => v.product_id === op!.id && v.label.toLowerCase() === label.toLowerCase()) : undefined;
    op.variants.push({ id: ex?.id ?? null, sku, label, price, weight: intOrNull(get(r, "poids_g"), line, "Poids", plan.errors), pmin, pmax, size: get(r, "format") });
    if (ex) { plan.updatedVariants++; if (ex.price_millimes !== price) plan.priceChanges.push({ product: op.name, variant: label, from: ex.price_millimes, to: price }); }
    else plan.newVariants++;
  });
  for (const op of ops.values()) (op.id ? plan.updatedProducts : plan.newProducts).push(op.name);
  plan.ops = [...ops.values()];
  return plan;
}

/** Applique un plan sans erreur, dans une transaction. Ne supprime jamais rien. */
export async function applyPlan(plan: ImportPlan) {
  await sql.begin(async (tx) => {
    for (const op of plan.ops) {
      let pid = op.id;
      if (!pid) {
        [{ id: pid }] = await tx<{ id: string }[]>`insert into products (slug, name, subtitle, status, availability, source_page, source_note)
          values (${op.slug}, ${op.name}, ${op.subtitle ?? ""}, ${op.status ?? "draft"}, ${op.availability ?? "non_renseignee"}, ${op.sourcePage}, 'Import CSV') returning id`;
      } else {
        await tx`update products set name = ${op.name}, subtitle = coalesce(${op.subtitle}, subtitle), status = coalesce(${op.status}, status),
          availability = coalesce(${op.availability}, availability), source_page = coalesce(${op.sourcePage}, source_page),
          published_at = case when coalesce(${op.status}, status) = 'published' then coalesce(published_at, now()) else published_at end, updated_at = now() where id = ${pid}`;
      }
      if (op.categories) { await tx`delete from product_categories where product_id = ${pid}`; for (const c of op.categories) await tx`insert into product_categories values (${pid}, ${c}) on conflict do nothing`; }
      if (op.collections) { await tx`delete from product_collections where product_id = ${pid}`; for (const c of op.collections) await tx`insert into product_collections values (${pid}, ${c}) on conflict do nothing`; }
      let order = 0;
      for (const v of op.variants) {
        order += 10;
        if (v.id) await tx`update product_variants set sku = ${v.sku}, label = ${v.label}, price_millimes = ${v.price}, weight_g = ${v.weight}, pieces_min = ${v.pmin}, pieces_max = ${v.pmax}, size_label = ${v.size}, updated_at = now() where id = ${v.id}`;
        else await tx`insert into product_variants (product_id, sku, label, price_millimes, weight_g, pieces_min, pieces_max, size_label, sort_order) values (${pid}, ${v.sku}, ${v.label}, ${v.price}, ${v.weight}, ${v.pmin}, ${v.pmax}, ${v.size}, ${order})`;
      }
    }
  });
}
