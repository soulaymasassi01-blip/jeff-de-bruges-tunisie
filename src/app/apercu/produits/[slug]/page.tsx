import { notFound } from "next/navigation";
import { ProductPageBody } from "@/components/product/ProductPageBody";
import { getProductBySlug, getPublishedProducts, getStores } from "@/lib/queries";
import { getSettings } from "@/lib/settings";

export default async function PreviewProduct({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [p, all, stores, settings] = await Promise.all([getProductBySlug(slug, true), getPublishedProducts(), getStores(), getSettings()]);
  if (!p) notFound();
  return <ProductPageBody product={p} all={all} stores={stores} settings={settings} preview />;
}
