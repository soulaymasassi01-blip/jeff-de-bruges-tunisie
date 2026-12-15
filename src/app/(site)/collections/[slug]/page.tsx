import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/site/PageHeader";
import { ProductGrid } from "@/components/site/ProductGrid";
import { getCollections, getPublishedProducts } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";
import { theme } from "@/lib/themes";

/** Pages générées à la première visite puis mises en cache (ISR), invalidées à chaque modification dans l’admin. */
export async function generateStaticParams() { return []; }

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = (await getCollections()).find((x) => x.slug === slug);
  if (!c) return { title: "Collection introuvable", robots: { index: false } };
  return pageMeta(await getSettings(), { title: c.name, description: c.tagline || c.description, path: `/collections/${c.slug}`, image: c.cover?.url });
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  const [cols, products] = await Promise.all([getCollections(), getPublishedProducts()]);
  const c = cols.find((x) => x.slug === slug);
  if (!c) notFound();
  const th = theme(c.theme);
  const dark = th.fg.toLowerCase() === "#f7f1e8";
  const items = products.filter((p) => p.collections.some((x) => x.slug === c.slug));
  const others = cols.filter((x) => x.id !== c.id && x.kind === c.kind).slice(0, 6);
  return (
    <>
      <PageHeader crumbs={[{ name: "Collections", href: "/collections" }, { name: c.name }]} bg={th.bg} dark={dark}
        eyebrow={c.kind === "artisanale" ? "Collection d’exception" : "Collection"} title={c.name} intro={c.tagline} media={c.cover} />
      {c.description && (
        <section className="container-site py-12"><p className="prose-jdb max-w-3xl whitespace-pre-line text-lg">{c.description}</p></section>
      )}
      <section aria-labelledby="col-products" className="container-site pb-16">
        <h2 id="col-products" className="eyebrow mb-8 text-teal-ink">{items.length} {items.length > 1 ? "créations" : "création"}</h2>
        <ProductGrid products={items} />
      </section>
      {others.length > 0 && (
        <nav aria-label="Autres collections" className="border-t border-sand bg-cream">
          <div className="container-site flex flex-wrap items-center gap-3 py-8">
            <span className="mr-2 text-sm text-muted">Autres collections :</span>
            {others.map((o) => <a key={o.id} href={`/collections/${o.slug}`} className="border border-sand-dark/60 px-4 py-2 text-sm text-ink hover:border-chocolate">{o.name}</a>)}
          </div>
        </nav>
      )}
    </>
  );
}
