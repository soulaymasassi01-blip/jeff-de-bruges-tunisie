import { getCurrentUser } from "@/lib/auth";
import { CSV_COLUMNS, exportRows } from "@/lib/catalogue-io";
import { toCsv } from "@/lib/csv";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Non autorisé", { status: 401 });
  const stamp = new Date().toISOString().slice(0, 10);
  if (new URL(req.url).searchParams.get("format") === "json") {
    const products = await sql`
      select p.slug, p.name, p.subtitle, p.description, p.details, p.status, p.availability, p.is_featured, p.source_page, p.source_note, p.seo_title, p.seo_description,
        coalesce((select json_agg(json_build_object('sku', v.sku, 'label', v.label, 'price_millimes', v.price_millimes, 'weight_g', v.weight_g, 'pieces_min', v.pieces_min, 'pieces_max', v.pieces_max, 'size_label', v.size_label) order by v.sort_order) from product_variants v where v.product_id = p.id), '[]') variants,
        coalesce((select json_agg(c.slug) from product_categories pc join categories c on c.id = pc.category_id where pc.product_id = p.id), '[]') categories,
        coalesce((select json_agg(c.slug) from product_collections pc join collections c on c.id = pc.collection_id where pc.product_id = p.id), '[]') collections,
        coalesce((select json_agg(m.filename order by pi.sort_order) from product_images pi join media m on m.id = pi.media_id where pi.product_id = p.id), '[]') images
      from products p order by p.sort_order, p.name`;
    return new Response(JSON.stringify({ exported_at: new Date().toISOString(), currency: "TND", price_unit: "millimes", products }, null, 2), {
      headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="catalogue-${stamp}.json"`, "Cache-Control": "no-store" },
    });
  }
  return new Response(toCsv([...CSV_COLUMNS], await exportRows()), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="catalogue-${stamp}.csv"`, "Cache-Control": "no-store" },
  });
}
