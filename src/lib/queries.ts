import "server-only";
import { cache } from "react";
import { sql } from "./db";
import { mediaUrl } from "./storage";
import type {
  Banner, Category, Collection, HomeSection, InstagramPost, MediaRef, Occasion, ProductCard, ProductDetail, Recipe, Store,
} from "./types";

type RawMedia = { id: string; storage: string; path: string; alt: string; width: number | null; height: number | null } | null;

export function toMedia(m: RawMedia): MediaRef | null {
  if (!m || !m.id) return null;
  return { id: m.id, url: mediaUrl(m), alt: m.alt, width: m.width, height: m.height };
}

// Fragment SQL : objet JSON média à partir d'un alias de table media
const mediaJson = (alias: string) =>
  sql.unsafe(`case when ${alias}.id is null then null else json_build_object('id', ${alias}.id, 'storage', ${alias}.storage,
    'path', ${alias}.path, 'alt', ${alias}.alt, 'width', ${alias}.width, 'height', ${alias}.height) end`);

type CardRow = Omit<ProductCard, "image"> & { image: RawMedia };

/** Produits pour les listes. `includeDrafts` réservé à l'administration (prévisualisation). */
type CardFilter = { slug?: string; preview?: boolean };

/** Toujours paramétré (aucune concaténation de chaîne dans le SQL). */
async function fetchCards(f: CardFilter = {}): Promise<ProductCard[]> {
  const statusFilter = f.preview ? sql`p.status <> 'archived'` : sql`p.status = 'published'`;
  const slugFilter = f.slug !== undefined ? sql`and p.slug = ${f.slug}` : sql``;
  const rows = await sql<CardRow[]>`
    select p.id, p.slug, p.name, p.subtitle, p.is_featured, p.availability, p.sort_order,
      (select ${mediaJson("m")} from product_images pi join media m on m.id = pi.media_id
         where pi.product_id = p.id and m.rights_status <> 'refuse' order by pi.sort_order limit 1) as image,
      (select min(v.price_millimes) from product_variants v where v.product_id = p.id) as price_min,
      (select max(v.price_millimes) from product_variants v where v.product_id = p.id) as price_max,
      (select min(v.weight_g) from product_variants v where v.product_id = p.id) as weight_min,
      (select max(v.weight_g) from product_variants v where v.product_id = p.id) as weight_max,
      (select count(*)::int from product_variants v where v.product_id = p.id) as variant_count,
      coalesce((select json_agg(json_build_object('slug', c.slug, 'name', c.name) order by c.sort_order)
         from product_collections pc join collections c on c.id = pc.collection_id
         where pc.product_id = p.id and c.is_published), '[]') as collections,
      coalesce((select json_agg(json_build_object('slug', c.slug, 'name', c.name, 'parent_slug', pa.slug) order by c.sort_order)
         from product_categories pc join categories c on c.id = pc.category_id left join categories pa on pa.id = c.parent_id
         where pc.product_id = p.id and c.is_published), '[]') as categories,
      coalesce((select json_agg(json_build_object('label', v.label, 'price_millimes', v.price_millimes, 'weight_g', v.weight_g) order by v.sort_order)
         from product_variants v where v.product_id = p.id), '[]') as variants,
      concat_ws(' ', p.name, p.subtitle, p.description,
        (select string_agg(c.name, ' ') from product_collections pc join collections c on c.id = pc.collection_id where pc.product_id = p.id),
        (select string_agg(c.name, ' ') from product_categories pc join categories c on c.id = pc.category_id where pc.product_id = p.id),
        (select string_agg(v.label, ' ') from product_variants v where v.product_id = p.id)) as search_text
    from products p
    where ${statusFilter} ${slugFilter}
    order by p.sort_order, p.name`;
  return rows.map((r) => ({ ...r, image: toMedia(r.image) }));
}

export const getPublishedProducts = cache(() => fetchCards());

export const getFeaturedProducts = cache(async (ids?: string[]) => {
  const all = await getPublishedProducts();
  if (ids?.length) return ids.map((id) => all.find((p) => p.id === id)).filter(Boolean) as ProductCard[];
  return all.filter((p) => p.is_featured);
});

export const getProductBySlug = cache(async (slug: string, preview = false): Promise<ProductDetail | null> => {
  const base = await fetchCards({ slug, preview });
  if (!base[0]) return null;
  const card = base[0];
  const [p] = await sql<{ description: string; details: string; status: string; source_page: number | null; seo_title: string; seo_description: string; updated_at: Date }[]>`
    select description, details, status, source_page, seo_title, seo_description, updated_at from products where id = ${card.id}`;
  const images = await sql<{ m: RawMedia }[]>`
    select ${mediaJson("m")} as m from product_images pi join media m on m.id = pi.media_id
    where pi.product_id = ${card.id} and m.rights_status <> 'refuse' order by pi.sort_order`;
  const variant_rows = await sql<ProductDetail["variant_rows"]>`
    select id, label, price_millimes, weight_g, pieces_min, pieces_max, size_label, availability, sku
    from product_variants where product_id = ${card.id} order by sort_order, price_millimes nulls last`;
  return {
    ...card, ...p, updated_at: p.updated_at.toISOString(),
    images: images.map((r) => toMedia(r.m)).filter(Boolean) as MediaRef[],
    variant_rows: [...variant_rows],
  };
});

export const getCategories = cache(async (): Promise<Category[]> => {
  const rows = await sql<(Omit<Category, "cover"> & { cover: RawMedia })[]>`
    select c.id, c.slug, c.name, c.description, c.parent_id, pa.slug as parent_slug, c.sort_order,
      ${mediaJson("m")} as cover,
      (select count(distinct pc.product_id)::int from product_categories pc join products p on p.id = pc.product_id
        join categories cc on cc.id = pc.category_id
        where p.status = 'published' and (cc.id = c.id or cc.parent_id = c.id)) as product_count
    from categories c left join categories pa on pa.id = c.parent_id left join media m on m.id = c.cover_media_id
    where c.is_published and (pa.id is null or pa.is_published)
    order by coalesce(pa.sort_order, c.sort_order), c.parent_id nulls first, c.sort_order, c.name`;
  return rows.map((r) => ({ ...r, cover: toMedia(r.cover) }));
});

export const getCollections = cache(async (): Promise<Collection[]> => {
  const rows = await sql<(Omit<Collection, "cover"> & { cover: RawMedia })[]>`
    select c.id, c.slug, c.name, c.tagline, c.description, c.kind, c.theme, c.is_featured, c.sort_order,
      ${mediaJson("m")} as cover,
      (select count(*)::int from product_collections pc join products p on p.id = pc.product_id
        where pc.collection_id = c.id and p.status = 'published') as product_count
    from collections c left join media m on m.id = c.cover_media_id
    where c.is_published and (c.ends_on is null or c.ends_on >= current_date) and (c.starts_on is null or c.starts_on <= current_date)
    order by c.sort_order, c.name`;
  return rows.map((r) => ({ ...r, cover: toMedia(r.cover) }));
});

export const getStores = cache(async (): Promise<Store[]> => {
  const rows = await sql<(Omit<Store, "image"> & { image: RawMedia })[]>`
    select s.id, s.slug, s.name, s.address, s.city, s.phones, s.email, s.opening_hours, s.latitude, s.longitude,
      s.location_verified, s.maps_query, s.description, ${mediaJson("m")} as image
    from stores s left join media m on m.id = s.media_id where s.is_published order by s.sort_order, s.name`;
  return rows.map((r) => ({ ...r, image: toMedia(r.image) }));
});

export const getStore = cache(async (slug: string): Promise<Store | null> =>
  (await getStores()).find((s) => s.slug === slug) ?? null);

export const getRecipes = cache(async (): Promise<Recipe[]> => {
  const rows = await sql<(Omit<Recipe, "image"> & { image: RawMedia })[]>`
    select r.id, r.slug, r.name, r.family, r.description, r.allergens::int[] as allergens, r.is_seasonal, r.source_page,
      ${mediaJson("m")} as image
    from chocolate_recipes r left join media m on m.id = r.media_id where r.is_published order by r.family, r.sort_order, r.name`;
  return rows.map((r) => ({ ...r, image: toMedia(r.image) }));
});

export const getHomeSections = cache(async (): Promise<Record<string, HomeSection>> => {
  const rows = await sql<(Omit<HomeSection, "media"> & { media: RawMedia })[]>`
    select h.key, h.label, h.eyebrow, h.title, h.subtitle, h.body, h.cta_label, h.cta_href, h.cta2_label, h.cta2_href,
      h.data, h.is_visible, h.sort_order, ${mediaJson("m")} as media
    from homepage_sections h left join media m on m.id = h.media_id order by h.sort_order`;
  return Object.fromEntries(rows.map((r) => [r.key, { ...r, media: toMedia(r.media) }]));
});

export const getActiveBanners = cache(async (): Promise<Banner[]> => {
  return sql<Banner[]>`
    select id, text, link_label, link_href from banners
    where is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())
    order by sort_order, created_at`;
});

export const getOccasions = cache(async (): Promise<Occasion[]> => {
  const rows = await sql<(Omit<Occasion, "media"> & { media: RawMedia })[]>`
    select o.id, o.slug, o.name, o.description, o.href, ${mediaJson("m")} as media
    from occasions o left join media m on m.id = o.media_id where o.is_published order by o.sort_order, o.name`;
  return rows.map((r) => ({ ...r, media: toMedia(r.media) }));
});

export const getInstagramPosts = cache(async (): Promise<InstagramPost[]> => {
  const rows = await sql<(Omit<InstagramPost, "media"> & { media: RawMedia })[]>`
    select i.id, i.permalink, i.caption, ${mediaJson("m")} as media
    from instagram_posts i join media m on m.id = i.media_id
    where i.is_published and m.rights_status <> 'refuse' order by i.sort_order, i.created_at desc limit 12`;
  return rows.map((r) => ({ ...r, media: toMedia(r.media)! }));
});

export async function getMediaById(id: string | null | undefined): Promise<MediaRef | null> {
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [r] = await sql<{ m: RawMedia }[]>`select ${mediaJson("m")} as m from media m where m.id = ${id}`;
  return r ? toMedia(r.m) : null;
}

export async function getMediaRaw(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [r] = await sql<{ id: string; storage: string; path: string; mime_type: string; filename: string }[]>`
    select id, storage, path, mime_type, filename from media where id = ${id}`;
  return r ?? null;
}
