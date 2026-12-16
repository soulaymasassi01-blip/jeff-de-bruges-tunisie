"use server";

import { redirect } from "next/navigation";
import type postgres from "postgres";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { done, fail, ids, makeSlug, refreshSite, safeHref, slugSchema, str, uuidOrNull, zodErrors, type ActionResult } from "@/lib/admin";
import { sql } from "@/lib/db";

const strings = (fd: FormData) => Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
const order = z.coerce.number().int().min(-10000).max(10000);
const on = (fd: FormData, k: string) => fd.get(k) === "on";

/* --------------------------------------------------------- Sections d'accueil */
const sectionSchema = z.object({
  eyebrow: z.string().trim().max(120), title: z.string().trim().max(200), subtitle: z.string().trim().max(400),
  body: z.string().trim().max(3000), cta_label: z.string().trim().max(60), cta_href: safeHref,
  cta2_label: z.string().trim().max(60), cta2_href: safeHref, sort_order: order,
});

export async function saveSection(key: string, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const [cur] = await sql<{ data: Record<string, unknown> }[]>`select data from homepage_sections where key = ${key}`;
  if (!cur) return fail("Section introuvable.");
  const p = sectionSchema.safeParse(strings(fd));
  if (!p.success) return fail("Certains champs sont à corriger.", zodErrors(p.error));
  const d = p.data;
  if (d.cta_label && !d.cta_href) return fail("Indiquez le lien du bouton.", { cta_href: "Lien obligatoire si un libellé est saisi." });
  if (d.cta2_label && !d.cta2_href) return fail("Indiquez le lien du second bouton.", { cta2_href: "Lien obligatoire si un libellé est saisi." });
  const data: Record<string, unknown> = { ...cur.data };
  if (fd.has("has_collection_ids")) data.collection_ids = ids(fd, "collection_ids");
  if (fd.has("has_product_ids")) data.product_ids = ids(fd, "product_ids").slice(0, 12);
  if (fd.has("has_secondary")) data.secondary_media_id = uuidOrNull(fd.get("secondary_media_id")) ?? "";
  await sql`update homepage_sections set eyebrow = ${d.eyebrow}, title = ${d.title}, subtitle = ${d.subtitle}, body = ${d.body},
    cta_label = ${d.cta_label}, cta_href = ${d.cta_href}, cta2_label = ${d.cta2_label}, cta2_href = ${d.cta2_href},
    media_id = ${uuidOrNull(fd.get("media_id"))}, data = ${sql.json(data as postgres.JSONValue)}, is_visible = ${on(fd, "is_visible")},
    sort_order = ${d.sort_order}, updated_at = now() where key = ${key}`;
  await audit(user, "update", "homepage_section", key, `Section d’accueil « ${key} » modifiée${on(fd, "is_visible") ? "" : " (masquée)"}`);
  refreshSite();
  return done("Section enregistrée. La page d’accueil est à jour.");
}

export async function toggleSection(fd: FormData) {
  const user = await requireUser();
  const key = str(fd, "key");
  const [r] = await sql<{ is_visible: boolean }[]>`update homepage_sections set is_visible = not is_visible, updated_at = now() where key = ${key} returning is_visible`;
  if (r) await audit(user, "update", "homepage_section", key, `Section « ${key} » ${r.is_visible ? "affichée" : "masquée"}`);
  refreshSite();
  redirect("/admin/accueil?ok=section");
}

/* ------------------------------------------------------------ Bandeaux d'annonce */
const bannerSchema = z.object({
  text: z.string().trim().min(3, "Le texte est obligatoire.").max(200), link_label: z.string().trim().max(60), link_href: safeHref,
  starts_at: z.string(), ends_at: z.string(), sort_order: order,
});
const dateOrNull = (v: string) => (v ? new Date(`${v}T00:00:00+01:00`) : null);

export async function saveBanner(id: string | null, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const p = bannerSchema.safeParse(strings(fd));
  if (!p.success) return fail("Certains champs sont à corriger.", zodErrors(p.error));
  const d = p.data, s = dateOrNull(d.starts_at), e = dateOrNull(d.ends_at);
  if (s && e && e <= s) return fail("La date de fin doit suivre la date de début.", { ends_at: "Date incohérente." });
  if (d.link_label && !d.link_href) return fail("Indiquez le lien.", { link_href: "Lien obligatoire si un libellé est saisi." });
  const active = on(fd, "is_active");
  let newId = id;
  if (id) await sql`update banners set text = ${d.text}, link_label = ${d.link_label}, link_href = ${d.link_href}, is_active = ${active}, starts_at = ${s}, ends_at = ${e}, sort_order = ${d.sort_order} where id = ${id}`;
  else [{ id: newId }] = await sql<{ id: string }[]>`insert into banners (text, link_label, link_href, is_active, starts_at, ends_at, sort_order) values (${d.text}, ${d.link_label}, ${d.link_href}, ${active}, ${s}, ${e}, ${d.sort_order}) returning id`;
  await audit(user, id ? "update" : "create", "banner", newId, `Bandeau « ${d.text.slice(0, 60)} »`);
  refreshSite();
  if (!id) redirect("/admin/accueil?ok=bandeau");
  return done("Bandeau enregistré.");
}

export async function deleteBanner(fd: FormData) {
  const user = await requireUser();
  const id = uuidOrNull(fd.get("id"));
  if (id) { await sql`delete from banners where id = ${id}`; await audit(user, "delete", "banner", id, "Bandeau supprimé"); }
  refreshSite();
  redirect("/admin/accueil?ok=supprime");
}

/* ---------------------------------------------------------------- Occasions */
const occSchema = z.object({
  name: z.string().trim().min(2, "Le nom est obligatoire.").max(80), slug: z.string(), description: z.string().trim().max(400),
  href: safeHref, sort_order: order,
});

export async function saveOccasion(id: string | null, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const p = occSchema.safeParse(strings(fd));
  if (!p.success) return fail("Certains champs sont à corriger.", zodErrors(p.error));
  const d = p.data;
  const slug = slugSchema.safeParse(makeSlug(d.slug, d.name));
  if (!slug.success) return fail("Adresse invalide.", { slug: slug.error.issues[0].message });
  if ((await sql`select 1 from occasions where slug = ${slug.data} and id is distinct from ${id}`).length) return fail("Adresse déjà utilisée.", { slug: "Déjà utilisée." });
  const media = uuidOrNull(fd.get("media_id")), pub = on(fd, "is_published");
  let newId = id;
  if (id) await sql`update occasions set name = ${d.name}, slug = ${slug.data}, description = ${d.description}, href = ${d.href}, media_id = ${media}, sort_order = ${d.sort_order}, is_published = ${pub} where id = ${id}`;
  else [{ id: newId }] = await sql<{ id: string }[]>`insert into occasions (name, slug, description, href, media_id, sort_order, is_published) values (${d.name}, ${slug.data}, ${d.description}, ${d.href}, ${media}, ${d.sort_order}, ${pub}) returning id`;
  await audit(user, id ? "update" : "create", "occasion", newId, `Occasion « ${d.name} »`);
  refreshSite();
  if (!id) redirect("/admin/accueil?ok=occasion#occasions");
  return done("Occasion enregistrée.");
}

export async function deleteOccasion(fd: FormData) {
  const user = await requireUser();
  const id = uuidOrNull(fd.get("id"));
  if (id) { const [o] = await sql<{ name: string }[]>`delete from occasions where id = ${id} returning name`; await audit(user, "delete", "occasion", id, `Occasion supprimée : « ${o?.name} »`); }
  refreshSite();
  redirect("/admin/accueil?ok=supprime#occasions");
}

/* ---------------------------------------------------------------- Instagram */
const igSchema = z.object({
  permalink: z.string().trim().max(300).refine((v) => !v || /^https:\/\/(www\.)?instagram\.com\/[^\s]+$/i.test(v), "Lien Instagram attendu (https://www.instagram.com/…)."),
  caption: z.string().trim().max(300), sort_order: order,
});

export async function saveInstagram(id: string | null, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const p = igSchema.safeParse(strings(fd));
  if (!p.success) return fail("Certains champs sont à corriger.", zodErrors(p.error));
  const media = uuidOrNull(fd.get("media_id"));
  if (!media) return fail("Choisissez une image.", { media_id: "Image obligatoire." });
  const d = p.data, pub = on(fd, "is_published");
  let newId = id;
  if (id) await sql`update instagram_posts set media_id = ${media}, permalink = ${d.permalink}, caption = ${d.caption}, sort_order = ${d.sort_order}, is_published = ${pub} where id = ${id}`;
  else [{ id: newId }] = await sql<{ id: string }[]>`insert into instagram_posts (media_id, permalink, caption, sort_order, is_published) values (${media}, ${d.permalink}, ${d.caption}, ${d.sort_order}, ${pub}) returning id`;
  await audit(user, id ? "update" : "create", "instagram_post", newId, "Visuel de la galerie Instagram");
  refreshSite();
  if (!id) redirect("/admin/accueil?ok=instagram#instagram");
  return done("Visuel enregistré.");
}

export async function deleteInstagram(fd: FormData) {
  const user = await requireUser();
  const id = uuidOrNull(fd.get("id"));
  if (id) { await sql`delete from instagram_posts where id = ${id}`; await audit(user, "delete", "instagram_post", id, "Visuel retiré de la galerie"); }
  refreshSite();
  redirect("/admin/accueil?ok=supprime#instagram");
}

/* ---------------------------------------------------------------- Boutiques */
const phone = z.string().trim().regex(/^\+?[\d\s.()-]{6,24}$/, "Numéro invalide.");
const storeSchema = z.object({
  name: z.string().trim().min(2, "Le nom est obligatoire.").max(120), slug: z.string(),
  address: z.string().trim().min(3, "L’adresse est obligatoire.").max(300), city: z.string().trim().max(120),
  email: z.union([z.literal(""), z.string().trim().email("Adresse e-mail invalide.")]),
  opening_hours: z.string().trim().max(1000), description: z.string().trim().max(3000), maps_query: z.string().trim().max(300), sort_order: order,
  latitude: z.string().trim(), longitude: z.string().trim(),
});
const coord = (v: string, max: number) => { if (!v) return null; const n = Number(v.replace(",", ".")); return Number.isFinite(n) && Math.abs(n) <= max ? n : NaN; };

export async function saveStore(id: string | null, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const p = storeSchema.safeParse(strings(fd));
  if (!p.success) return fail("Certains champs sont à corriger.", zodErrors(p.error));
  const d = p.data;
  const slug = slugSchema.safeParse(makeSlug(d.slug, d.name));
  if (!slug.success) return fail("Adresse invalide.", { slug: slug.error.issues[0].message });
  if ((await sql`select 1 from stores where slug = ${slug.data} and id is distinct from ${id}`).length) return fail("Adresse déjà utilisée.", { slug: "Déjà utilisée." });
  const phones = str(fd, "phones").split(/\n|;/).map((x) => x.trim()).filter(Boolean);
  const bad = phones.find((x) => !phone.safeParse(x).success);
  if (bad) return fail("Un numéro de téléphone est invalide.", { phones: `« ${bad} » n’est pas un numéro valide.` });
  const lat = coord(d.latitude, 90), lng = coord(d.longitude, 180);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return fail("Coordonnées invalides.", { latitude: "Ex. 36.8471" });
  if ((lat === null) !== (lng === null)) return fail("Saisissez la latitude et la longitude, ou aucune des deux.", { longitude: "Les deux valeurs vont ensemble." });
  const verified = on(fd, "location_verified");
  if (verified && lat === null && !d.maps_query) return fail("Pour afficher la carte, indiquez des coordonnées ou une adresse de recherche.", { maps_query: "Requis si l’emplacement est vérifié." });
  const media = uuidOrNull(fd.get("media_id")), pub = on(fd, "is_published");
  let newId = id;
  if (id) await sql`update stores set name = ${d.name}, slug = ${slug.data}, address = ${d.address}, city = ${d.city}, phones = ${phones}, email = ${d.email},
      opening_hours = ${d.opening_hours}, description = ${d.description}, latitude = ${lat}, longitude = ${lng}, location_verified = ${verified}, maps_query = ${d.maps_query},
      media_id = ${media}, sort_order = ${d.sort_order}, is_published = ${pub} where id = ${id}`;
  else [{ id: newId }] = await sql<{ id: string }[]>`insert into stores (name, slug, address, city, phones, email, opening_hours, description, latitude, longitude, location_verified, maps_query, media_id, sort_order, is_published)
      values (${d.name}, ${slug.data}, ${d.address}, ${d.city}, ${phones}, ${d.email}, ${d.opening_hours}, ${d.description}, ${lat}, ${lng}, ${verified}, ${d.maps_query}, ${media}, ${d.sort_order}, ${pub}) returning id`;
  await audit(user, id ? "update" : "create", "store", newId, `Boutique « ${d.name} »${verified ? " (emplacement vérifié)" : ""}`);
  refreshSite();
  if (!id) redirect(`/admin/boutiques/${newId}?ok=cree`);
  return done("Boutique enregistrée.");
}

export async function deleteStore(fd: FormData) {
  const user = await requireUser("admin");
  const id = uuidOrNull(fd.get("id"));
  if (id) { const [s] = await sql<{ name: string }[]>`delete from stores where id = ${id} returning name`; await audit(user, "delete", "store", id, `Boutique supprimée : « ${s?.name} »`); }
  refreshSite();
  redirect("/admin/boutiques?ok=supprime");
}
