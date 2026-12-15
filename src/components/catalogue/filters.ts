import { fuzzyScore } from "@/lib/text";
import type { ProductCard } from "@/lib/types";

export const BUDGETS = [
  { key: "lt50", label: "Moins de 50 DT", min: 0, max: 49_999 },
  { key: "50-100", label: "50 à 100 DT", min: 50_000, max: 100_000 },
  { key: "100-200", label: "100 à 200 DT", min: 100_001, max: 200_000 },
  { key: "200-500", label: "200 à 500 DT", min: 200_001, max: 500_000 },
  { key: "gt500", label: "Plus de 500 DT", min: 500_001, max: Number.MAX_SAFE_INTEGER },
] as const;

export const WEIGHTS = [
  { key: "lt250", label: "Moins de 250 g", min: 0, max: 249 },
  { key: "250-500", label: "250 à 500 g", min: 250, max: 500 },
  { key: "500-1000", label: "500 g à 1 kg", min: 501, max: 1000 },
  { key: "gt1000", label: "Plus de 1 kg", min: 1001, max: Number.MAX_SAFE_INTEGER },
] as const;

export const AVAILABILITY_LABELS: Record<string, string> = {
  disponible: "Disponible en boutique", sur_commande: "Sur commande", indisponible: "Momentanément indisponible",
};

export type Filters = {
  q: string; categories: string[]; collections: string[]; budgets: string[]; weights: string[]; availability: string[];
  sort: "relevance" | "price_asc" | "price_desc" | "name";
};

export const EMPTY: Filters = { q: "", categories: [], collections: [], budgets: [], weights: [], availability: [], sort: "relevance" };

const list = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);

export function fromParams(p: URLSearchParams): Filters {
  const sort = p.get("tri");
  return {
    q: p.get("q") ?? "",
    categories: list(p.get("categorie")),
    collections: list(p.get("collection")),
    budgets: list(p.get("budget")),
    weights: list(p.get("grammage")),
    availability: list(p.get("disponibilite")),
    sort: sort === "prix-croissant" ? "price_asc" : sort === "prix-decroissant" ? "price_desc" : sort === "alphabetique" ? "name" : "relevance",
  };
}

export function toParams(f: Filters): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.categories.length) p.set("categorie", f.categories.join(","));
  if (f.collections.length) p.set("collection", f.collections.join(","));
  if (f.budgets.length) p.set("budget", f.budgets.join(","));
  if (f.weights.length) p.set("grammage", f.weights.join(","));
  if (f.availability.length) p.set("disponibilite", f.availability.join(","));
  const sorts = { price_asc: "prix-croissant", price_desc: "prix-decroissant", name: "alphabetique", relevance: "" } as const;
  if (sorts[f.sort]) p.set("tri", sorts[f.sort]);
  return p.toString();
}

const inRange = (v: number | null, r: { min: number; max: number }) => v !== null && v >= r.min && v <= r.max;

export function applyFilters(all: ProductCard[], f: Filters): ProductCard[] {
  let out = all.map((p) => ({ p, s: f.q ? fuzzyScore(f.q, p.search_text) + (fuzzyScore(f.q, p.name) ? 5 : 0) : 1 }))
    .filter((x) => x.s > 0);
  if (f.categories.length)
    out = out.filter(({ p }) => p.categories.some((c) => f.categories.includes(c.slug) || (c.parent_slug && f.categories.includes(c.parent_slug))));
  if (f.collections.length) out = out.filter(({ p }) => p.collections.some((c) => f.collections.includes(c.slug)));
  if (f.budgets.length) {
    const ranges = BUDGETS.filter((b) => f.budgets.includes(b.key));
    out = out.filter(({ p }) => p.variants.some((v) => ranges.some((r) => inRange(v.price_millimes, r))));
  }
  if (f.weights.length) {
    const ranges = WEIGHTS.filter((b) => f.weights.includes(b.key));
    out = out.filter(({ p }) => p.variants.some((v) => ranges.some((r) => inRange(v.weight_g, r))));
  }
  if (f.availability.length) out = out.filter(({ p }) => f.availability.includes(p.availability));
  const price = (p: ProductCard, dir: 1 | -1) => (p.price_min === null ? Number.MAX_SAFE_INTEGER * dir : dir === 1 ? p.price_min : p.price_max ?? p.price_min);
  switch (f.sort) {
    case "price_asc": out.sort((a, b) => price(a.p, 1) - price(b.p, 1)); break;
    case "price_desc": out.sort((a, b) => price(b.p, -1) - price(a.p, -1)); break;
    case "name": out.sort((a, b) => a.p.name.localeCompare(b.p.name, "fr")); break;
    default: if (f.q) out.sort((a, b) => b.s - a.s || a.p.sort_order - b.p.sort_order);
  }
  return out.map((x) => x.p);
}

export const activeCount = (f: Filters) =>
  f.categories.length + f.collections.length + f.budgets.length + f.weights.length + f.availability.length + (f.q ? 1 : 0);
