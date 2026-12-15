import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogueBrowser } from "@/components/catalogue/CatalogueBrowser";
import { PageHeader } from "@/components/site/PageHeader";
import { getCategories, getCollections, getPublishedProducts } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";
import { t } from "@/i18n/fr";

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta(await getSettings(), {
    title: "Catalogue des chocolats et coffrets",
    description: "Tous les ballotins, boîtes, spécialités et présentations artisanales Jeff de Bruges en Tunisie, avec leurs prix en dinars.",
    path: "/catalogue",
  });
}

export default async function CataloguePage() {
  const [products, categories, collections] = await Promise.all([getPublishedProducts(), getCategories(), getCollections()]);
  return (
    <>
      <PageHeader crumbs={[{ name: t.catalogue.title }]} eyebrow="Catalogue 2026 / 2027" title="Toutes nos créations"
        intro="Ballotins, boîtes signatures, spécialités et présentations artisanales : recherchez, filtrez et comparez nos créations. Les prix sont indiqués en dinars tunisiens." />
      <Suspense>
        <CatalogueBrowser products={products} categories={categories.map((c) => ({ slug: c.slug, name: c.name, parent_slug: c.parent_slug }))}
          collections={collections.map((c) => ({ slug: c.slug, name: c.name }))} />
      </Suspense>
      <p className="container-site pb-16 text-xs text-muted">{t.product.priceNote}</p>
    </>
  );
}
