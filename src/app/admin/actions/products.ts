"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { done, fail, makeSlug, priceField, refreshSite, slugSchema, uuidOrNull, zodErrors, type ActionResult } from "@/lib/admin";
import { sql } from "@/lib/db";
import { formatPrice } from "@/lib/money";

const intOrNull = z.union([z.literal(""), z.coerce.number().int().min(0).max(1_000_000)]).transform((v) => (v === "" ? null : v));

const variantSchema = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(1, "Libellé du format obligatoire.").max(120),
  price: z.string().trim().max(30),
  weight_g: intOrNull, pieces_min: intOrNull, pieces_max: intOrNull,
  size_label: z.string().trim().max(120),
  sku: z.string().trim().max(60),
  availability: z.enum(["non_renseignee", "disponible", "sur_commande", "indisponible"]),
});

const productSchema = z.object({
  name: z.string().trim().min(2, "Le nom est obligatoire.").max(160),
  slug: z.string(),
  subtitle: z.string().trim().max(160),
  description: z.string().trim().max(6000),
  details: z.string().trim().max(4000),
  status: z.enum(["draft", "published", "archived"]),
  availability: z.enum(["non_renseignee", "disponible", "sur_commande", "indisponible"]),
  sort_order: z.coerce.number().int().min(-10000).max(10000),
  source_page: intOrNull,
  source_note: z.string().trim().max(2000),
  seo_title: z.string().trim().max(70, "Titre SEO : 70 caractères maximum."),
  seo_description: z.string().trim().max(170, "Description SEO : 170 caractères maximum."),
});

export async function saveProduct(id: string | null, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const raw = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
  const p = productSchema.safeParse(raw);
  if (!p.success) return fail("Certains champs sont à corriger.", zodErrors(p.error));
  const d = p.data;
  const slug = slugSchema.safeParse(makeSlug(d.slug, d.name));
  if (!slug.success) return fail("Adresse invalide.", { slug: slug.error.issues[0].message });

  let variantsRaw: unknown;
  try { variantsRaw = JSON.parse(raw.variants || "[]"); } catch { return fail("Formats illisibles."); }
  const vs = z.array(variantSchema).max(40).safeParse(variantsRaw);
  if (!vs.success) {
    const e = vs.error.issues[0];
    return fail(`Format n°${Number(e.path[0]) + 1} : ${e.message}`, { variants: e.message });
  }
  type V = z.infer<typeof variantSchema>;
  const variants: (Omit<V, "price" | "id"> & { price: number | null; id: string | null })[] = [];
  for (const [i, v] of vs.data.entries()) {
    const price = priceField(v.price);
    if (price === "invalid") return fail(`Format n°${i + 1} : prix « ${v.price} » invalide. Exemple : 50,500`, { variants: "Prix invalide" });
    if (v.pieces_min !== null && v.pieces_max !== null && v.pieces_max < v.pieces_min) return fail(`Format n°${i + 1} : le nombre maximum de chocolats est inférieur au minimum.`);
    variants.push({ ...v, price, id: uuidOrNull(v.id) });
  }
  if (d.status === "published" && !variants.length) return fail("Ajoutez au moins un format avant de publier le produit.");

  const images = (JSON.parse(raw.images || "[]") as unknown[]).map(uuidOrNull).filter(Boolean) as string[];
  const categories = fd.getAll("categories").map(uuidOrNull).filter(Boolean) as string[];
  const collections = fd.getAll("collections").map(uuidOrNull).filter(Boolean) as string[];
  const featured = fd.get("is_featured") === "on";

  const dup = await sql`select 1 from products where slug = ${slug.data} and id is distinct from ${id}`;
  if (dup.length) return fail("Cette adresse est déjà utilisée par un autre produit.", { slug: "Adresse déjà utilisée." });
  const skus = variants.map((v) => v.sku).filter(Boolean);
  if (new Set(skus).size !== skus.length) return fail("Deux formats ont la même référence (SKU).");

  let productId = id;
  const before = id ? await sql<{ label: string; price_millimes: number | null }[]>`select label, price_millimes from product_variants where product_id = ${id}` : [];
  try {
    await sql.begin(async (tx) => {
      if (productId) {
        const r = await tx`update products set name = ${d.name}, slug = ${slug.data}, subtitle = ${d.subtitle}, description = ${d.description}, details = ${d.details},
          status = ${d.status}, availability = ${d.availability}, is_featured = ${featured}, sort_order = ${d.sort_order}, source_page = ${d.source_page},
          source_note = ${d.source_note}, seo_title = ${d.seo_title}, seo_description = ${d.seo_description},
          published_at = case when ${d.status} = 'published' then coalesce(published_at, now()) else published_at end, updated_at = now()
          where id = ${productId} returning id`;
        if (!r.length) throw new Error("Produit introuvable.");
      } else {
        const [r] = await tx<{ id: string }[]>`insert into products (name, slug, subtitle, description, details, status, availability, is_featured, sort_order,
          source_page, source_note, seo_title, seo_description, published_at)
          values (${d.name}, ${slug.data}, ${d.subtitle}, ${d.description}, ${d.details}, ${d.status}, ${d.availability}, ${featured}, ${d.sort_order},
          ${d.source_page}, ${d.source_note}, ${d.seo_title}, ${d.seo_description}, ${d.status === "published" ? new Date() : null}) returning id`;
        productId = r.id;
      }
      const pid = productId!;
      // Formats : mise à jour, ajout, suppression
      const keep = variants.map((v) => v.id).filter(Boolean) as string[];
      await tx`delete from product_variants where product_id = ${pid} and not (id = any(${keep}::uuid[]))`;
      for (const [i, v] of variants.entries()) {
        if (v.id) {
          await tx`update product_variants set label = ${v.label}, price_millimes = ${v.price}, weight_g = ${v.weight_g}, pieces_min = ${v.pieces_min},
            pieces_max = ${v.pieces_max}, size_label = ${v.size_label}, sku = ${v.sku || null}, availability = ${v.availability}, sort_order = ${i}, updated_at = now()
            where id = ${v.id} and product_id = ${pid}`;
        } else {
          await tx`insert into product_variants (product_id, label, price_millimes, weight_g, pieces_min, pieces_max, size_label, sku, availability, sort_order)
            values (${pid}, ${v.label}, ${v.price}, ${v.weight_g}, ${v.pieces_min}, ${v.pieces_max}, ${v.size_label}, ${v.sku || null}, ${v.availability}, ${i})`;
        }
      }
      await tx`delete from product_images where product_id = ${pid}`;
      for (const [i, m] of images.entries()) await tx`insert into product_images (product_id, media_id, sort_order) values (${pid}, ${m}, ${i})`;
      await tx`delete from product_categories where product_id = ${pid}`;
      for (const c of categories) await tx`insert into product_categories (product_id, category_id) values (${pid}, ${c})`;
      await tx`delete from product_collections where product_id = ${pid}`;
      for (const c of collections) await tx`insert into product_collections (product_id, collection_id) values (${pid}, ${c})`;
    });
  } catch (e) {
    const msg = (e as Error).message;
    return fail(msg.includes("product_variants_sku") ? "Une référence (SKU) est déjà utilisée par un autre produit." : `Enregistrement impossible : ${msg}`);
  }

  const priceChanges = variants.flatMap((v) => {
    const b = before.find((x) => x.label === v.label);
    return b && b.price_millimes !== v.price ? [`${v.label} : ${formatPrice(b.price_millimes)} → ${formatPrice(v.price)}`] : [];
  });
  await audit(user, id ? "update" : "create", "product", productId, `${id ? "Produit modifié" : "Produit créé"} : « ${d.name} »${priceChanges.length ? ` (prix : ${priceChanges.join(" ; ")})` : ""}`,
    { status: d.status, variants: variants.length, priceChanges });
  refreshSite();
  if (!id) redirect(`/admin/produits/${productId}?ok=cree`);
  return done("Produit enregistré. Les modifications sont visibles sur le site.");
}

export async function duplicateProduct(fd: FormData) {
  const user = await requireUser();
  const id = uuidOrNull(fd.get("id"));
  if (!id) return;
  const [src] = await sql<{ name: string; slug: string }[]>`select name, slug from products where id = ${id}`;
  if (!src) return;
  let slug = `${src.slug}-copie`.slice(0, 80), n = 2;
  while ((await sql`select 1 from products where slug = ${slug}`).length) slug = `${src.slug}-copie-${n++}`.slice(0, 80);
  const newId = await sql.begin(async (tx) => {
    const [p] = await tx<{ id: string }[]>`insert into products (name, slug, subtitle, description, details, status, availability, is_featured, sort_order, source_page, source_note, seo_title, seo_description, i18n)
      select name || ' (copie)', ${slug}, subtitle, description, details, 'draft', availability, false, sort_order, source_page, source_note, seo_title, seo_description, i18n from products where id = ${id} returning id`;
    await tx`insert into product_variants (product_id, label, price_millimes, weight_g, pieces_min, pieces_max, size_label, availability, sort_order)
      select ${p.id}, label, price_millimes, weight_g, pieces_min, pieces_max, size_label, availability, sort_order from product_variants where product_id = ${id}`;
    await tx`insert into product_images (product_id, media_id, sort_order) select ${p.id}, media_id, sort_order from product_images where product_id = ${id}`;
    await tx`insert into product_categories (product_id, category_id) select ${p.id}, category_id from product_categories where product_id = ${id}`;
    await tx`insert into product_collections (product_id, collection_id) select ${p.id}, collection_id from product_collections where product_id = ${id}`;
    return p.id;
  });
  await audit(user, "create", "product", newId, `Produit dupliqué depuis « ${src.name} » (brouillon)`);
  redirect(`/admin/produits/${newId}?ok=duplique`);
}

export async function deleteProduct(fd: FormData) {
  const user = await requireUser("admin");
  const id = uuidOrNull(fd.get("id"));
  if (!id) return;
  const [p] = await sql<{ name: string }[]>`delete from products where id = ${id} returning name`;
  await audit(user, "delete", "product", id, `Produit supprimé définitivement : « ${p?.name} »`);
  refreshSite();
  redirect("/admin/produits?ok=supprime");
}

const BULK = ["publish", "draft", "archive", "feature", "unfeature", "delete"] as const;

export async function bulkProducts(fd: FormData) {
  const user = await requireUser();
  const op = String(fd.get("op") ?? "") as (typeof BULK)[number];
  const list = fd.getAll("ids").map(uuidOrNull).filter(Boolean) as string[];
  const back = String(fd.get("back") ?? "/admin/produits").startsWith("/admin/produits") ? String(fd.get("back")) : "/admin/produits";
  const sep = back.includes("?") ? "&" : "?";
  if (!BULK.includes(op) || !list.length) redirect(`${back}${sep}erreur=${encodeURIComponent("Sélectionnez des produits et une action.")}`);
  if (op === "delete" && user.role !== "admin") redirect(`${back}${sep}erreur=${encodeURIComponent("Seul un administrateur peut supprimer définitivement.")}`);
  if (op === "publish") {
    const empty = await sql<{ name: string }[]>`select name from products p where id = any(${list}::uuid[]) and not exists (select 1 from product_variants v where v.product_id = p.id)`;
    if (empty.length) redirect(`${back}${sep}erreur=${encodeURIComponent(`Publication impossible sans format : ${empty.map((e) => e.name).join(", ")}`)}`);
    await sql`update products set status = 'published', published_at = coalesce(published_at, now()), updated_at = now() where id = any(${list}::uuid[])`;
  }
  if (op === "draft") await sql`update products set status = 'draft', updated_at = now() where id = any(${list}::uuid[])`;
  if (op === "archive") await sql`update products set status = 'archived', updated_at = now() where id = any(${list}::uuid[])`;
  if (op === "feature") await sql`update products set is_featured = true, updated_at = now() where id = any(${list}::uuid[])`;
  if (op === "unfeature") await sql`update products set is_featured = false, updated_at = now() where id = any(${list}::uuid[])`;
  if (op === "delete") await sql`delete from products where id = any(${list}::uuid[])`;
  const labels = { publish: "publiés", draft: "passés en brouillon", archive: "archivés", feature: "mis en avant", unfeature: "retirés de la mise en avant", delete: "supprimés" };
  await audit(user, op === "delete" ? "delete" : "update", "product", null, `${list.length} produit(s) ${labels[op]} (action groupée)`, { ids: list });
  refreshSite();
  redirect(`${back}${sep}ok=${encodeURIComponent(`${list.length} produit(s) ${labels[op]}.`)}`);
}
