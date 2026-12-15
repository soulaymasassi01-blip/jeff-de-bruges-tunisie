/**
 * Exporte le catalogue depuis la base : produits + variantes (CSV et JSON) et inventaire des ressources graphiques.
 *   npm run catalogue:export   -> data/exports/
 */
import postgres from "postgres";
import { mkdirSync, writeFileSync } from "node:fs";
import { loadEnv } from "./load-env";

loadEnv();
const url = process.env.DATABASE_URL!;
const sql = postgres(url, { max: 1, prepare: !/:6543\//.test(url), ssl: /localhost|127\.0\.0\.1/.test(url) ? false : "require" });

const esc = (v: unknown) => {
  const s = v === null || v === undefined ? "" : Array.isArray(v) ? v.join(" | ") : String(v);
  // Neutralise l'injection de formules dans les tableurs
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
export const toCsv = (rows: Record<string, unknown>[]) =>
  rows.length ? "﻿" + [Object.keys(rows[0]).join(";"), ...rows.map((r) => Object.values(r).map(esc).join(";"))].join("\r\n") + "\r\n" : "";

async function main() {
  mkdirSync("data/exports", { recursive: true });
  const rows = await sql`
    select p.slug as produit_slug, p.name as produit, v.label as variante, v.sku,
      (select string_agg(c.name, ', ') from product_categories pc join categories c on c.id = pc.category_id where pc.product_id = p.id) as categorie,
      (select string_agg(c.name, ', ') from product_collections pc join collections c on c.id = pc.collection_id where pc.product_id = p.id) as collection,
      v.price_millimes as prix_millimes, to_char(v.price_millimes / 1000.0, 'FM999990.000') as prix_dt,
      v.weight_g as grammage_g, v.pieces_min as nb_chocolats_min, v.pieces_max as nb_chocolats_max, v.size_label as taille,
      p.status as statut, p.availability as disponibilite, p.source_page as page_catalogue, p.description,
      (select string_agg(m.path, ' | ' order by pi.sort_order) from product_images pi join media m on m.id = pi.media_id where pi.product_id = p.id) as photos
    from products p join product_variants v on v.product_id = p.id
    order by p.sort_order, v.sort_order`;
  writeFileSync("data/exports/produits-variantes.csv", toCsv(rows as unknown as Record<string, unknown>[]));
  writeFileSync("data/exports/produits-variantes.json", JSON.stringify(rows, null, 2));

  const media = await sql`
    select m.filename as fichier, m.path as chemin, m.folder as dossier, m.source, m.source_page as page_catalogue,
      m.width as largeur, m.height as hauteur, m.size_bytes as poids_octets, m.alt as texte_alternatif,
      m.rights_status as statut_droits,
      coalesce((select string_agg(p.name, ', ') from product_images pi join products p on p.id = pi.product_id where pi.media_id = m.id),
               (select string_agg(r.name, ', ') from chocolate_recipes r where r.media_id = m.id), '') as produits_associes
    from media m order by m.folder, m.path`;
  writeFileSync("data/exports/inventaire-ressources.csv", toCsv(media as unknown as Record<string, unknown>[]));

  const recipes = await sql`select family as famille, name as nom, description, array_to_string(allergens, '/') as allergenes,
      is_seasonal as saisonnier, source_page as page_catalogue from chocolate_recipes order by family, sort_order`;
  writeFileSync("data/exports/guide-chocolats.csv", toCsv(recipes as unknown as Record<string, unknown>[]));
  console.log(`Exporté : ${rows.length} variantes, ${media.length} ressources, ${recipes.length} recettes -> data/exports/`);
  await sql.end();
}
main().catch(async (e) => { console.error(e); await sql.end(); process.exit(1); });
