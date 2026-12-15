import { NextResponse } from "next/server";
import { searchProducts } from "@/lib/search";
import { priceLabel } from "@/lib/format";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.slice(0, 80) ?? "";
  if (q.trim().length < 2) return NextResponse.json({ results: [] });
  const results = (await searchProducts(q, 8)).map((p) => ({
    slug: p.slug, name: p.name, collection: p.collections[0]?.name ?? "", price: priceLabel(p),
    image: p.image?.url ?? null, alt: p.image?.alt ?? p.name,
  }));
  return NextResponse.json({ results }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
