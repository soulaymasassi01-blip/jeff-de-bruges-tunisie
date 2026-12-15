import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { COMMITMENTS } from "@/components/home/HomeSections";
import { PageHeader } from "@/components/site/PageHeader";
import { FAMILIES } from "@/lib/catalogue-meta";
import { getHomeSections } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta(await getSettings(), { title: "Notre savoir-faire", path: "/savoir-faire",
    description: "Un bon chocolat, c’est du savoir-faire et de bons ingrédients d’origine naturelle, sans huile de palme, et des pourcentages de cacao élevés." });
}

export default async function SavoirFairePage() {
  const s = (await getHomeSections()).savoir_faire;
  return (
    <>
      <PageHeader crumbs={[{ name: "Notre savoir-faire" }]} eyebrow="Notre savoir-faire" title="Un bon chocolat, c’est…"
        intro="…du savoir-faire et de bons ingrédients d’origine naturelle, sans huile de palme, et des pourcentages de cacao élevés." media={s?.media} />
      <section aria-labelledby="eng" className="container-site py-16">
        <h2 id="eng" className="title-md text-chocolate">Nos engagements</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {COMMITMENTS.map((c, i) => (
            <li key={i} className="flex flex-col gap-4 border-t-2 border-chocolate pt-5">
              <span className="font-display text-4xl text-copper">{String(i + 1).padStart(2, "0")}</span>
              <p className="text-ink">{c}</p>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="cacao" className="bg-cream py-16">
        <div className="container-site">
          <h2 id="cacao" className="title-md text-chocolate">Des pourcentages de cacao élevés</h2>
          <ul className="mt-8 grid gap-5 sm:grid-cols-3">
            {FAMILIES.filter((f) => f.cacao).map((f) => (
              <li key={f.key} className="bg-paper p-8">
                <p className="font-display text-3xl text-chocolate">{f.cacao.replace("*", "")}</p>
                <p className="mt-2 text-sm text-muted">{f.name}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted">Pourcentages de cacao ou de beurre de cacao dans les chocolats de couverture, selon le catalogue 2026/2027.</p>
          <Link href="/nos-chocolats#guide" className="btn btn-primary mt-8">Découvrir le guide des chocolats</Link>
        </div>
      </section>
      {s?.media && (
        <section className="container-site py-16">
          <figure className="relative mx-auto aspect-[16/9] max-w-5xl overflow-hidden">
            <Image src={s.media.url} alt={s.media.alt} fill sizes="(min-width:1024px) 70vw, 100vw" className="object-cover" />
          </figure>
        </section>
      )}
    </>
  );
}
