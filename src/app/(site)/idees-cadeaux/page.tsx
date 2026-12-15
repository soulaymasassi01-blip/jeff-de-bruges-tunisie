import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BUDGETS } from "@/components/catalogue/filters";
import { PageHeader } from "@/components/site/PageHeader";
import { ProductGrid } from "@/components/site/ProductGrid";
import { getOccasions, getPublishedProducts } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta(await getSettings(), { title: "Idées cadeaux chocolat", path: "/idees-cadeaux",
    description: "Anniversaires, mariages, naissances, Ramadan, Aïd, fêtes de fin d’année : trouvez le cadeau chocolat Jeff de Bruges adapté à votre budget." });
}

type Props = { searchParams: Promise<{ occasion?: string }> };

export default async function GiftsPage({ searchParams }: Props) {
  const { occasion } = await searchParams;
  const [occasions, products] = await Promise.all([getOccasions(), getPublishedProducts()]);
  const current = occasions.find((o) => o.slug === occasion);
  const bands = BUDGETS.map((b) => ({
    ...b,
    items: products.filter((p) => p.variants.some((v) => v.price_millimes !== null && v.price_millimes >= b.min && v.price_millimes <= b.max))
      .sort((a, z) => (a.price_min ?? 0) - (z.price_min ?? 0)),
  })).filter((b) => b.items.length);

  return (
    <>
      <PageHeader crumbs={[{ name: "Idées cadeaux" }]} eyebrow="L’art d’offrir"
        title={current ? `Un cadeau pour : ${current.name.toLowerCase()}` : "Pour chaque moment, une attention gourmande"}
        intro={current?.description || "Choisissez l’occasion, puis votre budget : nos conseillers en boutique vous aident ensuite à composer le cadeau juste."}
        media={current?.media} />

      <section aria-labelledby="occasions-t" className="container-site py-14">
        <h2 id="occasions-t" className="eyebrow text-teal-ink">Les occasions</h2>
        <ul className="mt-6 flex snap-x gap-4 overflow-x-auto pb-2 lg:grid lg:grid-cols-8 lg:overflow-visible">
          {occasions.map((o) => (
            <li key={o.id} className="w-40 shrink-0 snap-start lg:w-auto">
              <Link href={o.href || `/idees-cadeaux?occasion=${o.slug}`} aria-current={o.slug === current?.slug ? "page" : undefined}
                className={`img-zoom group flex flex-col gap-2 ${o.slug === current?.slug ? "" : "opacity-90 hover:opacity-100"}`}>
                <div className={`relative aspect-[3/4] overflow-hidden bg-cream ${o.slug === current?.slug ? "ring-2 ring-chocolate ring-offset-2 ring-offset-paper" : ""}`}>
                  {o.media && <Image src={o.media.url} alt="" fill sizes="160px" className="object-cover" />}
                </div>
                <span className="font-display text-base text-chocolate">{o.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="bg-cream py-6">
        <nav aria-label="Budgets" className="container-site flex flex-wrap items-center gap-3">
          <span className="mr-2 text-sm text-muted">Par budget :</span>
          {bands.map((b) => <a key={b.key} href={`#budget-${b.key}`} className="border border-sand-dark/60 bg-paper px-4 py-2 text-sm hover:border-chocolate">{b.label}</a>)}
        </nav>
      </div>

      {bands.map((b) => (
        <section key={b.key} id={`budget-${b.key}`} aria-labelledby={`h-${b.key}`} className="container-site scroll-mt-40 border-b border-sand py-14 last:border-0">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 id={`h-${b.key}`} className="title-md text-chocolate">{b.label}</h2>
            <Link href={`/catalogue?budget=${b.key}&tri=prix-croissant`} className="inline-flex items-center gap-2 text-sm text-teal-ink link-underline">
              Voir les {b.items.length} créations <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </div>
          <ProductGrid products={b.items.slice(0, 4)} />
        </section>
      ))}

      <section className="bg-chocolate py-16 text-cream">
        <div className="container-site flex flex-col items-start gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="title-md">Un cadeau pour vos clients ou vos équipes ?</h2>
            <p className="mt-3 text-cream/80">Rubans personnalisés à votre logo, cartes avec message et accompagnement sur mesure.</p>
          </div>
          <Link href="/cadeaux-entreprise#devis" className="btn btn-light">Demander un devis</Link>
        </div>
      </section>
    </>
  );
}
