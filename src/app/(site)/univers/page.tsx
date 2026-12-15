import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHeader } from "@/components/site/PageHeader";
import { getCollections, getHomeSections, getMediaById } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta(await getSettings(), { title: "L’univers Jeff de Bruges", path: "/univers",
    description: "Jeff de Bruges, chocolatier cacaoculteur : des coffrets imaginés comme des créations raffinées, alliant saveur, élégance et générosité." });
}

export default async function UniversePage() {
  const [sections, collections] = await Promise.all([getHomeSections(), getCollections()]);
  const hero = sections.hero?.media ?? null;
  const second = await getMediaById(sections.hero?.data.secondary_media_id as string);
  const artisanal = collections.filter((c) => c.kind === "artisanale").slice(0, 3);
  return (
    <>
      <PageHeader crumbs={[{ name: "L’univers Jeff de Bruges" }]} eyebrow="Chocolatier cacaoculteur" bg="#291715" dark
        title="L’univers Jeff de Bruges" intro="Offrir du chocolat, c’est bien plus qu’un simple geste." media={hero} />
      <section className="container-site grid gap-12 py-16 lg:grid-cols-2 lg:items-center lg:py-24">
        <div className="flex flex-col gap-5">
          <h2 className="title-lg text-chocolate">Chaque coffret est imaginé comme une création raffinée</h2>
          <p className="prose-jdb">C’est une manière délicate d’exprimer son attention, de partager un moment de plaisir et d’émotion. Chez Jeff de Bruges, chaque coffret est imaginé comme une création raffinée, alliant saveur, élégance et générosité.</p>
          <p className="prose-jdb">Des recettes gourmandes, un savoir-faire chocolatier reconnu et un soin particulier apporté à chaque détail font de nos chocolats le cadeau idéal pour toutes les occasions.</p>
          <p className="text-xs text-muted">Texte : catalogue Jeff de Bruges 2026/2027.</p>
        </div>
        {second && <div className="relative aspect-[4/3] bg-cream"><Image src={second.url} alt={second.alt} fill sizes="(min-width:1024px) 50vw, 100vw" className="object-contain p-6" /></div>}
      </section>
      <section className="bg-cream py-16">
        <div className="container-site grid gap-6 md:grid-cols-3">
          {[
            { t: "Le ballotin", d: "Composé selon vos goûts, du n°1 au n°6 : praliné croustillant, ganache fondante ou caramel onctueux.", h: "/collections/les-ballotins" },
            { t: "Les spécialités", d: "Giandujas, Divins Desserts et Juliettes : nos créations signatures, chacune dans son écrin.", h: "/categories/specialites" },
            { t: "L’artisanat", d: "Céramique, verre soufflé, cuivre et bois : des présentations façonnées avec soin, garnies de nos chocolats.", h: "/collections#exception" },
          ].map((x) => (
            <Link key={x.t} href={x.h} className="group flex flex-col gap-3 bg-paper p-8">
              <h3 className="font-display text-2xl text-chocolate">{x.t}</h3>
              <p className="text-sm text-muted">{x.d}</p>
              <span className="mt-auto pt-4 text-[0.7rem] uppercase tracking-[0.18em] text-teal-ink group-hover:underline">Découvrir</span>
            </Link>
          ))}
        </div>
      </section>
      {artisanal.length > 0 && (
        <section className="container-site grid gap-5 py-16 md:grid-cols-3">
          {artisanal.map((c) => c.cover && (
            <Link key={c.id} href={`/collections/${c.slug}`} className="img-zoom relative block aspect-[3/4] overflow-hidden">
              <Image src={c.cover.url} alt={c.cover.alt} fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover" />
              <span className="absolute bottom-0 left-0 bg-paper px-4 py-2 font-display text-lg text-chocolate">{c.name}</span>
            </Link>
          ))}
        </section>
      )}
      <section className="bg-chocolate py-14 text-cream">
        <div className="container-site flex flex-wrap items-center justify-between gap-5">
          <p className="font-display text-2xl">Envie de découvrir nos créations en vrai ?</p>
          <div className="flex flex-wrap gap-3"><Link href="/boutiques" className="btn btn-light">Nos boutiques</Link><Link href="/savoir-faire" className="btn border border-cream/70 text-cream hover:bg-cream hover:text-chocolate">Notre savoir-faire</Link></div>
        </div>
      </section>
    </>
  );
}
