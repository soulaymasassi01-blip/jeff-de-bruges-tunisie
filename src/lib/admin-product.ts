import "server-only";
import { sql } from "./db";
import type { ProductDraft } from "@/components/admin/ProductForm";

export async function productOptions() {
  const [cats, cols] = await Promise.all([
    sql<{ id: string; name: string; parent: string | null }[]>`
      select c.id, c.name, c.parent_id as parent from categories c left join categories p on p.id = c.parent_id
      order by coalesce(p.sort_order, c.sort_order), c.parent_id nulls first, c.sort_order`,
    sql<{ id: string; name: string }[]>`select id, name from collections order by sort_order, name`,
  ]);
  return { cats, cols };
}

const dt = (m: number | null) => (m === null ? "" : `${Math.floor(m / 1000)},${String(m % 1000).padStart(3, "0")}`);
const s = (v: number | null) => (v === null ? "" : String(v));

export async function productDraft(id: string): Promise<(ProductDraft & { id: string; name: string; status: string }) | null> {
  const [p] = await sql<{ id: string; name: string; slug: string; subtitle: string; description: string; details: string; status: string; availability: string;
    is_featured: boolean; sort_order: number; source_page: number | null; source_note: string; seo_title: string; seo_description: string }[]>`
    select id, name, slug, subtitle, description, details, status, availability, is_featured, sort_order, source_page, source_note, seo_title, seo_description
    from products where id = ${id}`;
  if (!p) return null;
  const [variants, images, cats, cols] = await Promise.all([
    sql<{ id: string; label: string; price_millimes: number | null; weight_g: number | null; pieces_min: number | null; pieces_max: number | null; size_label: string; sku: string | null; availability: string }[]>`
      select id, label, price_millimes, weight_g, pieces_min, pieces_max, size_label, sku, availability from product_variants where product_id = ${id} order by sort_order, price_millimes`,
    sql<{ media_id: string }[]>`select media_id from product_images where product_id = ${id} order by sort_order`,
    sql<{ category_id: string }[]>`select category_id from product_categories where product_id = ${id}`,
    sql<{ collection_id: string }[]>`select collection_id from product_collections where product_id = ${id}`,
  ]);
  return {
    ...p, source_page: s(p.source_page),
    variants: variants.map((v) => ({ id: v.id, label: v.label, price: dt(v.price_millimes), weight_g: s(v.weight_g), pieces_min: s(v.pieces_min), pieces_max: s(v.pieces_max), size_label: v.size_label, sku: v.sku ?? "", availability: v.availability })),
    images: images.map((i) => i.media_id), categories: cats.map((c) => c.category_id), collections: cols.map((c) => c.collection_id),
  };
}
