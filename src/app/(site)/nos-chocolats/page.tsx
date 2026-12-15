import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import { ALLERGENS, FAMILIES } from "@/lib/catalogue-meta";
import { getCategories, getRecipes } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta(await getSettings(), { title: "Nos chocolats et guide de dégustation", path: "/nos-chocolats",
    description: "Ballotins, boîtes et spécialités Jeff de Bruges, et le guide des chocolats blancs, au lait et noirs avec la légende des allergènes du catalogue." });
}

export default async function ChocolatesPage() {
  const [cats, recipes] = await Promise.all([getCategories(), getRecipes()]);
  const root = cats.find((c) => c.slug === "chocolats");
  const subs = root ? cats.filter((c) => c.parent_id === root.id) : cats.filter((c) => !c.parent_id);
  return (
    <>
      <PageHeader crumbs={[{ name: "Nos chocolats" }]} eyebrow="Nos chocolats" title="Choisir son chocolat, c’est tout un art"
        intro="Praliné croustillant, ganache fondante ou caramel onctueux : composez votre ballotin, choisissez une boîte signature ou laissez-vous tenter par nos spécialités."
        media={root?.cover}>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/catalogue?categorie=chocolats" className="btn btn-primary">Voir tous nos chocolats</Link>
          <a href="#guide" className="btn btn-outline text-chocolate">Guide de dégustation</a>
        </div>
      </PageHeader>

      <section aria-labelledby="familles" className="container-site py-16">
        <h2 id="familles" className="title-md text-chocolate">Nos univers chocolatés</h2>
        <ul className="mt-8 grid gap-5 md:grid-cols-3">
          {subs.map((c) => (
            <li key={c.id}>
              <Link href={`/categories/${c.slug}`} className="img-zoom group flex h-full flex-col bg-cream">
                <div className="relative aspect-[4/3] overflow-hidden">{c.cover && <Image src={c.cover.url} alt={c.cover.alt} fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover" />}</div>
                <div className="flex flex-1 flex-col gap-2 p-6">
                  <h3 className="font-display text-2xl text-chocolate">{c.name}</h3>
                  <p className="text-sm text-muted">{c.description}</p>
                  <span className="mt-auto inline-flex items-center gap-2 pt-4 text-[0.7rem] uppercase tracking-[0.18em] text-chocolate">
                    {c.product_count} {c.product_count > 1 ? "créations" : "création"} <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="guide" aria-labelledby="guide-title" className="scroll-mt-40 bg-paper pb-20">
        <div className="container-site">
          <div className="flex flex-col gap-4 border-t border-sand pt-16 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="eyebrow text-teal-ink">Guide de dégustation</p>
              <h2 id="guide-title" className="title-lg mt-3 text-chocolate">Les chocolats de nos ballotins</h2>
              <p className="prose-jdb mt-4">Retrouvez les recettes présentées dans notre catalogue 2026/2027. Les chocolats ne sont pas vendus à l’unité : ils composent nos ballotins et nos coffrets.</p>
            </div>
            <nav aria-label="Familles de chocolats" className="flex flex-wrap gap-2">
              {FAMILIES.filter((f) => recipes.some((r) => r.family === f.key)).map((f) => (
                <a key={f.key} href={`#famille-${f.key}`} className="border border-sand-dark/60 px-3 py-1.5 text-xs uppercase tracking-[0.14em] hover:border-chocolate">{f.name.replace(/^Chocolats /, "")}</a>
              ))}
            </nav>
          </div>

          {FAMILIES.map((f) => {
            const list = recipes.filter((r) => r.family === f.key);
            if (!list.length) return null;
            return (
              <section key={f.key} id={`famille-${f.key}`} aria-labelledby={`h-${f.key}`} className="scroll-mt-40 pt-14">
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-sand pb-3">
                  <h3 id={`h-${f.key}`} className="font-display text-2xl text-chocolate">{f.name}</h3>
                  {f.cacao && <p className="text-sm text-muted">{f.cacao}</p>}
                  <p className="text-xs text-muted">· {list.length} recettes</p>
                </div>
                <ul className="mt-6 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
                  {list.map((r) => (
                    <li key={r.id} className="flex flex-col gap-2">
                      <div className="relative aspect-square bg-cream">
                        {r.image ? <Image src={r.image.url} alt={r.image.alt || r.name} fill sizes="(min-width:1024px) 18vw, 45vw" className="object-contain p-3 mix-blend-multiply" />
                          : <span className="absolute inset-0 grid place-items-center text-xs text-muted">Photo à venir</span>}
                      </div>
                      <p className="font-display text-lg leading-tight text-chocolate">{r.name}{r.is_seasonal && <abbr title="Chocolat saisonnier" className="no-underline text-copper"> *</abbr>}</p>
                      {r.description && <p className="text-xs leading-relaxed text-muted">{r.description}</p>}
                      {r.allergens.length > 0 && (
                        <p className="text-[0.7rem] text-ink/80"><span className="sr-only">Allergènes : </span>
                          {r.allergens.map((a) => <span key={a} title={ALLERGENS[a]} className="mr-1 inline-grid h-5 w-5 place-items-center rounded-full border border-sand-dark text-[0.65rem]">{a}</span>)}
                          <span className="sr-only">{r.allergens.map((a) => ALLERGENS[a]).join(", ")}</span>
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}

          <aside aria-labelledby="legende" className="mt-16 grid gap-6 bg-cream p-6 sm:p-8 lg:grid-cols-[1fr_2fr]">
            <div>
              <h3 id="legende" className="font-display text-xl text-chocolate">Légende des allergènes</h3>
              <p className="mt-2 text-xs text-muted">Selon le catalogue 2026/2027. Les allergènes ne sont pas indiqués pour les Giandujas et les Divins Desserts : renseignez-vous en boutique.</p>
            </div>
            <div>
              <ul className="grid gap-2 text-sm sm:grid-cols-2">
                {Object.entries(ALLERGENS).map(([k, v]) => <li key={k} className="flex items-start gap-2"><span className="inline-grid h-5 w-5 shrink-0 place-items-center rounded-full border border-sand-dark text-[0.65rem]">{k}</span>{v}</li>)}
              </ul>
              <p className="mt-4 text-xs text-muted">* Pourcentages de cacao ou de beurre de cacao dans les chocolats de couverture. Après le nom d’un chocolat, l’astérisque signale un chocolat saisonnier.</p>
              <p className="mt-2 text-xs text-muted">En cas d’allergie ou d’intolérance, demandez conseil à nos équipes en boutique avant toute dégustation.</p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
