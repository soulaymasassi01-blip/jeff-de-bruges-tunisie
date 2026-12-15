import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import { getCollections } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";
import { theme } from "@/lib/themes";
import type { Collection } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta(await getSettings(), { title: "Toutes nos collections", path: "/collections",
    description: "Ballotins, boîtes cacao, Giandujas, Divins Desserts, Juliettes et collections d’exception en céramique, verre soufflé, cuivre et bois." });
}

function Card({ c, large = false }: { c: Collection; large?: boolean }) {
  const th = theme(c.theme);
  return (
    <Link href={`/collections/${c.slug}`} className="img-zoom group flex h-full flex-col" style={{ backgroundColor: th.bg, color: th.fg }}>
      <div className={`relative w-full overflow-hidden ${large ? "aspect-[4/3]" : "aspect-[4/3]"}`}>
        {c.cover && <Image src={c.cover.url} alt={c.cover.alt} fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover" />}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-6">
        <p className="eyebrow" style={{ color: th.accent }}>{c.product_count} {c.product_count > 1 ? "créations" : "création"}</p>
        <h3 className="font-display text-2xl">{c.name}</h3>
        {c.tagline && <p className="text-sm opacity-85">{c.tagline}</p>}
        <span className="mt-auto inline-flex items-center gap-2 pt-4 text-[0.7rem] uppercase tracking-[0.18em]">
          Découvrir <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}

export default async function CollectionsPage() {
  const all = await getCollections();
  const main = all.filter((c) => c.kind !== "artisanale");
  const art = all.filter((c) => c.kind === "artisanale");
  return (
    <>
      <PageHeader crumbs={[{ name: "Collections" }]} eyebrow="Collections" title="Toutes nos collections"
        intro="Des ballotins à composer aux présentations façonnées par des artisans : chaque collection a son univers, ses couleurs et ses gourmandises." />
      <section aria-labelledby="col-main" className="container-site py-16">
        <h2 id="col-main" className="title-md text-chocolate">Nos collections chocolatées</h2>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{main.map((c) => <li key={c.id}><Card c={c} /></li>)}</ul>
      </section>
      {art.length > 0 && (
        <section id="exception" aria-labelledby="col-art" className="scroll-mt-40 bg-espresso py-16 text-cream">
          <div className="container-site">
            <p className="eyebrow text-turquoise">Collections d’exception</p>
            <h2 id="col-art" className="title-md mt-3">Quand l’artisanat sublime le chocolat</h2>
            <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{art.map((c) => <li key={c.id}><Card c={c} /></li>)}</ul>
          </div>
        </section>
      )}
    </>
  );
}
