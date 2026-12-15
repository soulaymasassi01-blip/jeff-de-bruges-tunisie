import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductPageBody } from "@/components/product/ProductPageBody";
import { getProductBySlug, getPublishedProducts, getStores } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";
import { formatPrice } from "@/lib/money";

/** Pages générées à la première visite puis mises en cache (ISR), invalidées à chaque modification dans l’admin. */
export async function generateStaticParams() { return []; }

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [p, s] = await Promise.all([getProductBySlug(slug), getSettings()]);
  if (!p) return { title: "Produit introuvable", robots: { index: false } };
  const price = p.price_min !== null ? ` — dès ${formatPrice(p.price_min)}` : "";
  return pageMeta(s, {
    title: p.seo_title || `${p.name}${p.collections[0] ? ` · ${p.collections[0].name}` : ""}`,
    description: p.seo_description || `${p.name}${price}. ${p.description}`.trim(),
    path: `/produits/${p.slug}`,
    image: p.images[0]?.url,
  });
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [product, all, stores, settings] = await Promise.all([getProductBySlug(slug), getPublishedProducts(), getStores(), getSettings()]);
  if (!product) notFound();
  return <ProductPageBody product={product} all={all} stores={stores} settings={settings} />;
}
