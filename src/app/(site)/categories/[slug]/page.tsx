import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/site/PageHeader";
import { ProductGrid } from "@/components/site/ProductGrid";
import { getCategories, getPublishedProducts } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";

/** Pages générées à la première visite puis mises en cache (ISR), invalidées à chaque modification dans l’admin. */
export async function generateStaticParams() { return []; }

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = (await getCategories()).find((x) => x.slug === slug);
  if (!c) return { title: "Catégorie introuvable", robots: { index: false } };
  return pageMeta(await getSettings(), { title: c.name, description: c.description, path: `/categories/${c.slug}`, image: c.cover?.url });
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const [cats, products] = await Promise.all([getCategories(), getPublishedProducts()]);
  const c = cats.find((x) => x.slug === slug);
  if (!c) notFound();
  const parent = c.parent_id ? cats.find((x) => x.id === c.parent_id) : null;
  const subs = cats.filter((x) => x.parent_id === c.id);
  const siblings = parent ? cats.filter((x) => x.parent_id === parent.id) : subs;
  const items = products.filter((p) => p.categories.some((x) => x.slug === c.slug || x.parent_slug === c.slug));
  return (
    <>
      <PageHeader crumbs={[...(parent ? [{ name: parent.name, href: `/categories/${parent.slug}` }] : [{ name: "Catalogue", href: "/catalogue" }]), { name: c.name }]}
        eyebrow={parent?.name ?? "Catégorie"} title={c.name} intro={c.description} media={c.cover} />
      {siblings.length > 0 && (
        <nav aria-label="Sous-catégories" className="container-site flex flex-wrap gap-2 pt-10">
          {parent && <Link href={`/categories/${parent.slug}`} className="border border-sand-dark/60 px-4 py-2 text-sm hover:border-chocolate">Tout voir</Link>}
          {siblings.map((s) => (
            <Link key={s.id} href={`/categories/${s.slug}`} aria-current={s.id === c.id ? "page" : undefined}
              className={`border px-4 py-2 text-sm ${s.id === c.id ? "border-chocolate bg-chocolate text-cream" : "border-sand-dark/60 hover:border-chocolate"}`}>
              {s.name} <span className="opacity-70">({s.product_count})</span>
            </Link>
          ))}
        </nav>
      )}
      <section aria-label="Produits" className="container-site py-12">
        <ProductGrid products={items} />
        <p className="mt-12 text-sm text-muted">Besoin de filtrer par budget ou grammage ? <Link href={`/catalogue?categorie=${c.slug}`} className="link-underline text-teal-ink">Ouvrir dans le catalogue</Link></p>
      </section>
    </>
  );
}
