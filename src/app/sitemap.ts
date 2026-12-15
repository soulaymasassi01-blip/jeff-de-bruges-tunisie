import type { MetadataRoute } from "next";
import { getCategories, getCollections, getPublishedProducts } from "@/lib/queries";
import { siteUrl } from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [products, cats, cols] = await Promise.all([getPublishedProducts(), getCategories(), getCollections()]);
  const fixed = ["", "/nos-chocolats", "/collections", "/catalogue", "/idees-cadeaux", "/cadeaux-entreprise", "/univers", "/savoir-faire",
    "/boutiques", "/contact", "/mentions-legales", "/politique-de-confidentialite"];
  return [
    ...fixed.map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...cats.map((c) => ({ url: `${base}/categories/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...cols.map((c) => ({ url: `${base}/collections/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...products.map((p) => ({ url: `${base}/produits/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
