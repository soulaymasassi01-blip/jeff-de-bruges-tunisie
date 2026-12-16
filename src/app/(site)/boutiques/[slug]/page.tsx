import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock, Mail, MapPin, Phone } from "lucide-react";
import { JsonLd } from "@/components/site/JsonLd";
import { PageHeader } from "@/components/site/PageHeader";
import { mapsDirections, telHref } from "@/lib/format";
import { getStore, getStores } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { pageMeta, storesJsonLd } from "@/lib/seo";

export function generateStaticParams() { return []; }

const shortName = (name: string) => name.replace(/^Boutique\s+/i, "");

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = await getStore(slug);
  if (!s) return {};
  const where = `${s.address}${s.city ? `, ${s.city}` : ""}`;
  return pageMeta(await getSettings(), {
    title: `Jeff de Bruges ${shortName(s.name)} — boutique à ${s.city || "Tunis"}`,
    path: `/boutiques/${s.slug}`,
    description: `Boutique Jeff de Bruges ${shortName(s.name)}, ${where}. Horaires, téléphone et itinéraire.`,
    image: s.image?.url,
  });
}

export default async function StorePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [s, all, settings] = await Promise.all([getStore(slug), getStores(), getSettings()]);
  if (!s) notFound();
  const others = all.filter((o) => o.id !== s.id);
  const hasGeo = s.location_verified && s.latitude != null && s.longitude != null;
  const directions = mapsDirections(s.maps_query || `${s.address} ${s.city}`, hasGeo ? s.latitude : null, hasGeo ? s.longitude : null);
  const name = shortName(s.name);

  return (
    <>
      {storesJsonLd(settings, [s]).map((d, i) => <JsonLd key={i} data={d} />)}
      <PageHeader crumbs={[{ name: "Nos boutiques", href: "/boutiques" }, { name }]} eyebrow={`Boutique · ${s.city || "Tunisie"}`}
        title={`Jeff de Bruges ${name.replace(/ /g, "\u00a0")}`} intro={`${s.address}${s.city ? `, ${s.city}` : ""}`} />

      <div className="container-site grid gap-10 py-14 lg:grid-cols-12 lg:gap-14 lg:py-20">
        {/* Photo de la boutique, sinon visuel de marque */}
        <div className="relative aspect-[4/3] overflow-hidden bg-cream lg:col-span-7">
          {s.image ? (
            <Image src={s.image.url} alt={s.image.alt} fill priority sizes="(min-width:1024px) 58vw, 100vw" className="object-cover" />
          ) : (
            <div className="absolute inset-0 grid place-items-center bg-chocolate">
              <div aria-hidden className="pattern-ballotin absolute inset-0 opacity-15" />
              <p className="relative font-display text-4xl text-cream">{name}</p>
            </div>
          )}
        </div>

        {/* Coordonnées et actions principales */}
        <aside aria-labelledby="coordonnees" className="flex flex-col gap-6 lg:col-span-5">
          <h2 id="coordonnees" className="title-md text-chocolate">Coordonnées</h2>
          <address className="flex items-start gap-3 not-italic text-ink">
            <MapPin aria-hidden className="mt-1 h-4 w-4 shrink-0 text-teal-ink" />
            <span>{s.address}{s.city && <><br />{s.city}</>}<br />Tunisie</span>
          </address>
          {(s.phones.length > 0 || s.email) && (
            <ul className="flex flex-col gap-2">
              {s.phones.map((p) => <li key={p}><a href={telHref(p)} className="inline-flex items-center gap-3 text-ink link-underline"><Phone aria-hidden className="h-4 w-4 text-teal-ink" />{p}</a></li>)}
              {s.email && <li><a href={`mailto:${s.email}`} className="inline-flex items-center gap-3 break-all link-underline"><Mail aria-hidden className="h-4 w-4 shrink-0 text-teal-ink" />{s.email}</a></li>}
            </ul>
          )}
          <div className="flex flex-col gap-3 sm:flex-row">
            <a href={directions} target="_blank" rel="noopener noreferrer" className="btn btn-primary"><MapPin aria-hidden className="h-4 w-4" /> Itinéraire<span className="sr-only"> (nouvel onglet)</span></a>
            {s.phones[0] && <a href={telHref(s.phones[0])} className="btn btn-outline text-chocolate"><Phone aria-hidden className="h-4 w-4" /> Appeler la boutique</a>}
          </div>

          <div className="border-t border-sand pt-6">
            <h2 className="flex items-center gap-3 font-display text-2xl text-chocolate"><Clock aria-hidden className="h-5 w-5 text-teal-ink" />Horaires d’ouverture</h2>
            {s.opening_hours
              ? <p className="mt-4 whitespace-pre-line leading-relaxed text-ink">{s.opening_hours}</p>
              : <p className="mt-4 text-muted">Pour connaître les horaires d’ouverture, appelez la boutique.</p>}
          </div>
        </aside>
      </div>

      {(s.description || hasGeo) && (
        <div className="container-site grid gap-10 pb-16 lg:grid-cols-12 lg:gap-14 lg:pb-24">
          {s.description && (
            <section aria-labelledby="presentation" className={hasGeo ? "lg:col-span-7" : "lg:col-span-8"}>
              <h2 id="presentation" className="title-md text-chocolate">Présentation</h2>
              <div className="prose-jdb mt-5">{s.description.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}</div>
            </section>
          )}
          {hasGeo && (
            <section aria-labelledby="plan" className={s.description ? "lg:col-span-5" : "lg:col-span-12"}>
              <h2 id="plan" className="title-md text-chocolate">Plan d’accès</h2>
              <div className="relative mt-5 aspect-[4/3] overflow-hidden bg-cream">
                <iframe title={`Plan d’accès — Jeff de Bruges ${name}`} className="absolute inset-0 h-full w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade"
                  src={`https://www.google.com/maps?q=${s.latitude},${s.longitude}&z=16&output=embed`} />
              </div>
            </section>
          )}
        </div>
      )}

      {/* Suites logiques de la visite */}
      <section aria-labelledby="suite" className="bg-chocolate text-cream">
        <div className="container-site flex flex-col gap-8 py-14 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 id="suite" className="title-md text-cream">Préparer votre visite</h2>
            <p className="mt-3 max-w-xl text-cream/80">Repérez vos coffrets dans le catalogue, ou confiez-nous vos cadeaux d’entreprise : nous vous répondons avec un devis.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/catalogue" className="btn btn-light">Voir le catalogue</Link>
            <Link href="/cadeaux-entreprise" className="btn btn-outline text-cream hover:!border-cream hover:!bg-cream hover:!text-chocolate">Demander un devis</Link>
          </div>
        </div>
      </section>

      <nav aria-label="Autres boutiques" className="container-site flex flex-col gap-4 py-12 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/boutiques" className="inline-flex items-center gap-2 text-[0.74rem] uppercase tracking-[0.18em] link-underline"><ArrowLeft aria-hidden className="h-4 w-4" /> Toutes nos boutiques</Link>
        {others.map((o) => (
          <Link key={o.id} href={`/boutiques/${o.slug}`} className="inline-flex items-center gap-2 text-[0.74rem] uppercase tracking-[0.18em] link-underline">
            {shortName(o.name)} <ArrowRight aria-hidden className="h-4 w-4" />
          </Link>
        ))}
      </nav>
    </>
  );
}
