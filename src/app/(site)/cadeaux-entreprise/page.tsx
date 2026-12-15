import type { Metadata } from "next";
import Image from "next/image";
import { Download, Phone } from "lucide-react";
import { QuoteForm } from "@/components/forms/Forms";
import { SERVICES } from "@/components/home/HomeSections";
import { PageHeader } from "@/components/site/PageHeader";
import { ProductGrid } from "@/components/site/ProductGrid";
import { telHref } from "@/lib/format";
import { issueFormToken } from "@/lib/form-guard";
import { getHomeSections, getProductBySlug, getPublishedProducts, getStores } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta(await getSettings(), { title: "Cadeaux d’entreprise et devis", path: "/cadeaux-entreprise",
    description: "Coffrets et présentations artisanales Jeff de Bruges pour vos collaborateurs et partenaires : rubans personnalisés à votre logo, cartes, conseils et devis sur mesure." });
}

type Props = { searchParams: Promise<{ produit?: string; format?: string }> };

export default async function BusinessPage({ searchParams }: Props) {
  const { produit, format } = await searchParams;
  const [settings, sections, products, stores, picked] = await Promise.all([
    getSettings(), getHomeSections(), getPublishedProducts(), getStores(),
    produit && /^[a-z0-9-]{1,80}$/.test(produit) ? getProductBySlug(produit) : Promise.resolve(null),
  ]);
  const s = sections.business;
  const showcase = products.filter((p) => p.collections.some((c) => ["ceramique-blanche", "ceramique-bleue", "verre-souffle", "cuivre", "plateaux-en-bois"].includes(c.slug)))
    .sort((a, b) => (b.price_min ?? 0) - (a.price_min ?? 0)).slice(0, 4);
  const pdfAvailable = settings.catalogue_pdf.public && !!settings.catalogue_pdf.media_id;
  const prefill = picked ? `${picked.name}${format ? ` — ${format.slice(0, 80)}` : ""}` : "";

  return (
    <>
      <PageHeader crumbs={[{ name: "Cadeaux d’entreprise" }]} eyebrow="Cadeaux d’entreprise" bg="#441003" dark
        title="Offrir du chocolat, c’est bien plus qu’un simple geste."
        intro="C’est une manière délicate d’exprimer son attention, de partager un moment de plaisir et d’émotion. Que ce soit pour remercier des collaborateurs ou ravir des partenaires, chaque coffret porte l’exigence de la qualité et l’authenticité qui nous tient à cœur."
        media={s?.media}>
        <div className="flex flex-wrap gap-3 pt-2">
          <a href="#devis" className="btn btn-light">Demander un devis</a>
          {pdfAvailable && <a href="/catalogue-pdf" className="btn border border-cream/70 text-cream hover:bg-cream hover:text-chocolate"><Download aria-hidden className="h-4 w-4" /> {settings.catalogue_pdf.label}</a>}
        </div>
      </PageHeader>

      <section aria-labelledby="services" className="container-site py-16">
        <h2 id="services" className="title-md text-chocolate">Un accompagnement sur mesure</h2>
        <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {SERVICES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex flex-col gap-3 border-t border-sand pt-5">
              <Icon aria-hidden className="h-6 w-6 text-teal-ink" strokeWidth={1.5} />
              <h3 className="font-display text-xl text-chocolate">{title}</h3>
              <p className="text-sm text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {showcase.length > 0 && (
        <section aria-labelledby="pieces" className="bg-cream py-16">
          <div className="container-site">
            <p className="eyebrow text-teal-ink">Présentations artisanales</p>
            <h2 id="pieces" className="title-md mt-3 text-chocolate">Des pièces qui marquent les esprits</h2>
            <div className="mt-10"><ProductGrid products={showcase} /></div>
          </div>
        </section>
      )}

      <section id="devis" aria-labelledby="devis-t" className="scroll-mt-40 py-16 lg:py-24">
        <div className="container-site grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div className="flex flex-col gap-5">
            <p className="eyebrow text-teal-ink">Devis gratuit</p>
            <h2 id="devis-t" className="title-lg text-chocolate">Demander un devis</h2>
            <p className="prose-jdb">{settings.contact.quote_intro} Précisez vos besoins : nous revenons vers vous avec une proposition adaptée.</p>
            {picked && (
              <div className="flex items-center gap-4 bg-cream p-4">
                {picked.images[0] && <div className="relative h-16 w-16 shrink-0"><Image src={picked.images[0].url} alt="" fill sizes="64px" className="object-cover" /></div>}
                <p className="text-sm">Produit sélectionné : <strong className="font-medium">{prefill}</strong></p>
              </div>
            )}
            <div className="mt-4 border-t border-sand pt-6 text-sm">
              <p className="font-medium text-chocolate">Vous préférez nous appeler ?</p>
              <ul className="mt-3 space-y-2">
                {stores.map((st) => (
                  <li key={st.id}>{st.name} : {st.phones.map((p, i) => <span key={p}>{i > 0 && " / "}<a href={telHref(p)} className="link-underline"><Phone aria-hidden className="mr-1 inline h-3 w-3" />{p}</a></span>)}</li>
                ))}
                <li>E-mail : <a className="link-underline" href={`mailto:${settings.contact.email}`}>{settings.contact.email}</a></li>
              </ul>
            </div>
          </div>
          <div className="bg-paper lg:border lg:border-sand lg:p-10">
            <QuoteForm token={issueFormToken()} defaults={{ products: prefill }} />
          </div>
        </div>
      </section>
    </>
  );
}
