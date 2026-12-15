"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { done, fail, makeSlug, refreshSite, slugSchema, uuidOrNull, zodErrors, type ActionResult } from "@/lib/admin";
import { sql } from "@/lib/db";
import { THEMES } from "@/lib/themes";

const base = {
  name: z.string().trim().min(2, "Le nom est obligatoire.").max(120),
  slug: z.string(),
  description: z.string().trim().max(3000),
  sort_order: z.coerce.number().int().min(-10000).max(10000),
};
const strings = (fd: FormData) => Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;

/* ---------------------------------------------------------------- Catégories */
const catSchema = z.object(base);

export async function saveCategory(id: string | null, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const p = catSchema.safeParse(strings(fd));
  if (!p.success) return fail("Certains champs sont à corriger.", zodErrors(p.error));
  const d = p.data;
  const slug = slugSchema.safeParse(makeSlug(d.slug, d.name));
  if (!slug.success) return fail("Adresse invalide.", { slug: slug.error.issues[0].message });
  const parent = uuidOrNull(fd.get("parent_id"));
  if (parent && parent === id) return fail("Une catégorie ne peut pas être sa propre parente.", { parent_id: "Choix impossible." });
  if (parent && id) {
    const [kids] = await sql<{ n: number }[]>`select count(*)::int as n from categories where parent_id = ${id}`;
    if (kids.n) return fail("Cette catégorie a des sous-catégories : elle ne peut pas devenir elle-même une sous-catégorie.", { parent_id: "Deux niveaux maximum." });
  }
  if (parent) {
    const [pp] = await sql<{ parent_id: string | null }[]>`select parent_id from categories where id = ${parent}`;
    if (pp?.parent_id) return fail("Choisissez une catégorie principale comme parente (deux niveaux maximum).", { parent_id: "Deux niveaux maximum." });
  }
  if ((await sql`select 1 from categories where slug = ${slug.data} and id is distinct from ${id}`).length) return fail("Adresse déjà utilisée.", { slug: "Déjà utilisée." });
  const cover = uuidOrNull(fd.get("cover_media_id")), pub = fd.get("is_published") === "on";
  let cid = id;
  if (id) await sql`update categories set name = ${d.name}, slug = ${slug.data}, description = ${d.description}, sort_order = ${d.sort_order}, parent_id = ${parent}, cover_media_id = ${cover}, is_published = ${pub}, updated_at = now() where id = ${id}`;
  else [{ id: cid }] = await sql<{ id: string }[]>`insert into categories (name, slug, description, sort_order, parent_id, cover_media_id, is_published) values (${d.name}, ${slug.data}, ${d.description}, ${d.sort_order}, ${parent}, ${cover}, ${pub}) returning id`;
  await audit(user, id ? "update" : "create", "category", cid, `${id ? "Catégorie modifiée" : "Catégorie créée"} : « ${d.name} »${pub ? "" : " (masquée)"}`);
  refreshSite();
  if (!id) redirect(`/admin/categories/${cid}?ok=1`);
  return done("Catégorie enregistrée.");
}

export async function deleteCategory(fd: FormData) {
  const user = await requireUser();
  const id = uuidOrNull(fd.get("id"));
  if (!id) return;
  const [u] = await sql<{ products: number; kids: number; name: string }[]>`select name,
    (select count(*)::int from product_categories where category_id = ${id}) as products,
    (select count(*)::int from categories where parent_id = ${id}) as kids from categories where id = ${id}`;
  if (!u) redirect("/admin/categories");
  if (u.products || u.kids)
    redirect(`/admin/categories/${id}?erreur=${encodeURIComponent(`Suppression impossible : « ${u.name} » contient ${u.products} produit(s) et ${u.kids} sous-catégorie(s). Retirez-les d’abord, ou masquez simplement la catégorie.`)}`);
  await sql`delete from categories where id = ${id}`;
  await audit(user, "delete", "category", id, `Catégorie supprimée : « ${u.name} »`);
  refreshSite();
  redirect("/admin/categories?ok=supprimee");
}

/* ---------------------------------------------------------------- Collections */
const colSchema = z.object({
  ...base,
  tagline: z.string().trim().max(240),
  kind: z.enum(["permanente", "artisanale", "saisonniere"]),
  theme: z.string().refine((v) => v in THEMES, "Thème inconnu."),
  starts_on: z.string().refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Date invalide."),
  ends_on: z.string().refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Date invalide."),
});

export async function saveCollection(id: string | null, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const p = colSchema.safeParse(strings(fd));
  if (!p.success) return fail("Certains champs sont à corriger.", zodErrors(p.error));
  const d = p.data;
  const slug = slugSchema.safeParse(makeSlug(d.slug, d.name));
  if (!slug.success) return fail("Adresse invalide.", { slug: slug.error.issues[0].message });
  if (d.starts_on && d.ends_on && d.ends_on < d.starts_on) return fail("La date de fin précède la date de début.", { ends_on: "Avant la date de début." });
  if ((await sql`select 1 from collections where slug = ${slug.data} and id is distinct from ${id}`).length) return fail("Adresse déjà utilisée.", { slug: "Déjà utilisée." });
  const cover = uuidOrNull(fd.get("cover_media_id")), pub = fd.get("is_published") === "on", feat = fd.get("is_featured") === "on";
  const s = d.starts_on || null, e = d.ends_on || null;
  let cid = id;
  if (id) await sql`update collections set name = ${d.name}, slug = ${slug.data}, tagline = ${d.tagline}, description = ${d.description}, kind = ${d.kind}, theme = ${d.theme},
    sort_order = ${d.sort_order}, cover_media_id = ${cover}, is_published = ${pub}, is_featured = ${feat}, starts_on = ${s}, ends_on = ${e}, updated_at = now() where id = ${id}`;
  else [{ id: cid }] = await sql<{ id: string }[]>`insert into collections (name, slug, tagline, description, kind, theme, sort_order, cover_media_id, is_published, is_featured, starts_on, ends_on)
    values (${d.name}, ${slug.data}, ${d.tagline}, ${d.description}, ${d.kind}, ${d.theme}, ${d.sort_order}, ${cover}, ${pub}, ${feat}, ${s}, ${e}) returning id`;
  await audit(user, id ? "update" : "create", "collection", cid, `${id ? "Collection modifiée" : "Collection créée"} : « ${d.name} »`);
  refreshSite();
  if (!id) redirect(`/admin/collections/${cid}?ok=1`);
  return done("Collection enregistrée.");
}

export async function deleteCollection(fd: FormData) {
  const user = await requireUser();
  const id = uuidOrNull(fd.get("id"));
  if (!id) return;
  const [u] = await sql<{ products: number; name: string }[]>`select name, (select count(*)::int from product_collections where collection_id = ${id}) as products from collections where id = ${id}`;
  if (!u) redirect("/admin/collections");
  if (u.products) redirect(`/admin/collections/${id}?erreur=${encodeURIComponent(`Suppression impossible : « ${u.name} » contient ${u.products} produit(s). Retirez-les d’abord, ou masquez la collection.`)}`);
  await sql`delete from collections where id = ${id}`;
  await sql`update homepage_sections set data = jsonb_set(data, '{collection_ids}', coalesce((select jsonb_agg(x) from jsonb_array_elements(data->'collection_ids') x where x #>> '{}' <> ${id}), '[]'::jsonb)) where data ? 'collection_ids'`;
  await audit(user, "delete", "collection", id, `Collection supprimée : « ${u.name} »`);
  refreshSite();
  redirect("/admin/collections?ok=supprimee");
}

/* ---------------------------------------------------------------- Guide des chocolats */
const recipeSchema = z.object({
  name: z.string().trim().min(2, "Le nom est obligatoire.").max(120),
  slug: z.string(),
  family: z.enum(["blanc", "lait", "noir", "dessert", "gianduja"]),
  description: z.string().trim().max(500),
  sort_order: z.coerce.number().int(),
  source_page: z.union([z.literal(""), z.coerce.number().int().min(1).max(999)]),
});

export async function saveRecipe(id: string | null, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const p = recipeSchema.safeParse(strings(fd));
  if (!p.success) return fail("Certains champs sont à corriger.", zodErrors(p.error));
  const d = p.data;
  const slug = slugSchema.safeParse(makeSlug(d.slug, `${d.family}-${d.name}`));
  if (!slug.success) return fail("Adresse invalide.", { slug: slug.error.issues[0].message });
  if ((await sql`select 1 from chocolate_recipes where slug = ${slug.data} and id is distinct from ${id}`).length) return fail("Identifiant déjà utilisé.", { slug: "Déjà utilisé." });
  const allergens = fd.getAll("allergens").map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 7);
  const media = uuidOrNull(fd.get("media_id")), pub = fd.get("is_published") === "on", seasonal = fd.get("is_seasonal") === "on";
  const page = d.source_page === "" ? null : d.source_page;
  let rid = id;
  if (id) await sql`update chocolate_recipes set name = ${d.name}, slug = ${slug.data}, family = ${d.family}, description = ${d.description}, allergens = ${allergens}::smallint[],
    is_seasonal = ${seasonal}, media_id = ${media}, source_page = ${page}, sort_order = ${d.sort_order}, is_published = ${pub}, updated_at = now() where id = ${id}`;
  else [{ id: rid }] = await sql<{ id: string }[]>`insert into chocolate_recipes (name, slug, family, description, allergens, is_seasonal, media_id, source_page, sort_order, is_published)
    values (${d.name}, ${slug.data}, ${d.family}, ${d.description}, ${allergens}::smallint[], ${seasonal}, ${media}, ${page}, ${d.sort_order}, ${pub}) returning id`;
  await audit(user, id ? "update" : "create", "recipe", rid, `${id ? "Chocolat modifié" : "Chocolat ajouté"} au guide : « ${d.name} »`);
  refreshSite();
  if (!id) redirect(`/admin/chocolats/${rid}?ok=1`);
  return done("Chocolat enregistré.");
}

export async function deleteRecipe(fd: FormData) {
  const user = await requireUser();
  const id = uuidOrNull(fd.get("id"));
  if (!id) return;
  const [r] = await sql<{ name: string }[]>`delete from chocolate_recipes where id = ${id} returning name`;
  await audit(user, "delete", "recipe", id, `Chocolat retiré du guide : « ${r?.name} »`);
  refreshSite();
  redirect("/admin/chocolats?ok=supprime");
}
