import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock, Mail, MapPin, Phone } from "lucide-react";
import { JsonLd } from "@/components/site/JsonLd";
import { PageHeader } from "@/components/site/PageHeader";
import { mapsDirections, telHref } from "@/lib/format";
import { getStores } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { pageMeta, storesJsonLd } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta(await getSettings(), { title: "Nos boutiques en Tunisie", path: "/boutiques",
    description: "Boutiques Jeff de Bruges à El Menzah 5 (34, rue Ahmed Tlili) et à Carrefour La Marsa (Sidi Daoued) : téléphones et itinéraires." });
}

export default async function StoresPage() {
  const [stores, settings] = await Promise.all([getStores(), getSettings()]);
  return (
    <>
      {storesJsonLd(settings, stores).map((d, i) => <JsonLd key={i} data={d} />)}
      <PageHeader crumbs={[{ name: "Nos boutiques" }]} eyebrow="Nos boutiques en Tunisie" title="Venez nous rendre visite"
        intro="Deux adresses pour composer votre ballotin, découvrir nos créations et préparer vos cadeaux avec nos conseillers." />
      <div className="container-site flex flex-col gap-16 py-16">
        {stores.map((s, i) => {
          const showMap = s.location_verified && s.latitude != null && s.longitude != null;
          return (
            <section key={s.id} id={s.slug} aria-labelledby={`st-${s.slug}`} className={`grid scroll-mt-40 gap-8 lg:grid-cols-2 lg:items-center ${i % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}>
              <div className="relative aspect-[4/3] overflow-hidden bg-cream">
                {showMap ? (
                  <iframe title={`Plan d’accès — ${s.name}`} className="absolute inset-0 h-full w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade"
                    src={`https://www.google.com/maps?q=${s.latitude},${s.longitude}&z=16&output=embed`} />
                ) : s.image ? (
                  <Image src={s.image.url} alt={s.image.alt} fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
                ) : (
                  <div className="absolute inset-0 grid place-items-center bg-chocolate">
                    <div aria-hidden className="pattern-ballotin absolute inset-0 opacity-15" />
                    <div className="relative px-6 py-4 text-center">
                      <MapPin aria-hidden className="mx-auto h-6 w-6 text-turquoise" />
                      <p className="mt-3 font-display text-3xl text-cream">{s.city || s.name}</p>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-5">
                <h2 id={`st-${s.slug}`} className="title-md text-chocolate"><Link href={`/boutiques/${s.slug}`} className="hover:text-teal-ink">{s.name}</Link></h2>
                <p className="flex items-start gap-3 text-ink"><MapPin aria-hidden className="mt-1 h-4 w-4 shrink-0 text-teal-ink" />{s.address}{s.city ? `, ${s.city}` : ""}</p>
                <ul className="flex flex-col gap-2">
                  {s.phones.map((p) => <li key={p}><a href={telHref(p)} className="inline-flex items-center gap-3 text-ink link-underline"><Phone aria-hidden className="h-4 w-4 text-teal-ink" />{p}</a></li>)}
                  {s.email && <li><a href={`mailto:${s.email}`} className="inline-flex items-center gap-3 link-underline"><Mail aria-hidden className="h-4 w-4 text-teal-ink" />{s.email}</a></li>}
                </ul>
                {s.opening_hours ? (
                  <div className="flex items-start gap-3"><Clock aria-hidden className="mt-1 h-4 w-4 shrink-0 text-teal-ink" /><p className="whitespace-pre-line text-sm">{s.opening_hours}</p></div>
                ) : (
                  <p className="text-sm text-muted">Pour connaître les horaires d’ouverture, appelez la boutique.</p>
                )}
                <div className="flex flex-wrap gap-3 pt-2">
                  <a href={mapsDirections(s.maps_query || `${s.address} ${s.city}`, s.location_verified ? s.latitude : null, s.location_verified ? s.longitude : null)}
                    target="_blank" rel="noopener noreferrer" className="btn btn-primary"><MapPin aria-hidden className="h-4 w-4" /> Itinéraire<span className="sr-only"> (nouvel onglet)</span></a>
                  {s.phones[0] && <a href={telHref(s.phones[0])} className="btn btn-outline text-chocolate"><Phone aria-hidden className="h-4 w-4" /> Appeler</a>}
                </div>
                <Link href={`/boutiques/${s.slug}`} className="inline-flex items-center gap-2 self-start text-[0.74rem] uppercase tracking-[0.18em] link-underline">
                  Voir la page de la boutique<span className="sr-only"> {s.name}</span> <ArrowRight aria-hidden className="h-4 w-4" />
                </Link>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
