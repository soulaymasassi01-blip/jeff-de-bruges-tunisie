import "server-only";
import { sql } from "./db";
import { mediaUrl } from "./storage";
import type { PickerMedia } from "@/components/admin/client";

/** Médias image utilisables dans les sélecteurs (les médias refusés restent visibles côté admin). */
export async function pickerMedia(): Promise<PickerMedia[]> {
  const rows = await sql<{ id: string; storage: string; path: string; alt: string; folder: string; filename: string }[]>`
    select id, storage, path, alt, folder, filename from media where mime_type like 'image/%' order by created_at desc, filename`;
  return rows.map((r) => ({ id: r.id, url: mediaUrl(r), alt: r.alt, folder: r.folder, filename: r.filename }));
}

/** Liste lisible des endroits où un média est utilisé (protection contre la suppression). */
export async function mediaUsage(id: string): Promise<string[]> {
  const rows = await sql<{ label: string }[]>`
    select 'Produit « ' || p.name || ' »' as label from product_images pi join products p on p.id = pi.product_id where pi.media_id = ${id}
    union all select 'Catégorie « ' || name || ' »' from categories where cover_media_id = ${id}
    union all select 'Collection « ' || name || ' »' from collections where cover_media_id = ${id}
    union all select 'Accueil : section « ' || label || ' »' from homepage_sections where media_id = ${id} or data->>'secondary_media_id' = ${id}::text
    union all select 'Occasion « ' || name || ' »' from occasions where media_id = ${id}
    union all select 'Galerie Instagram' from instagram_posts where media_id = ${id}
    union all select 'Boutique « ' || name || ' »' from stores where media_id = ${id}
    union all select 'Guide des chocolats : « ' || name || ' »' from chocolate_recipes where media_id = ${id}
    union all select 'Réglages : ' || key from site_settings where value->>'media_id' = ${id}::text or value->>'og_media_id' = ${id}::text`;
  return rows.map((r) => r.label);
}
