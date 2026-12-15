import "server-only";
import { getPublishedProducts } from "./queries";
import { fuzzyScore } from "./text";

export async function searchProducts(q: string, limit = 50) {
  const all = await getPublishedProducts();
  return all
    .map((p) => ({ p, s: fuzzyScore(q, p.search_text) + (fuzzyScore(q, p.name) ? 5 : 0) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.p.sort_order - b.p.sort_order)
    .slice(0, limit)
    .map((x) => x.p);
}
