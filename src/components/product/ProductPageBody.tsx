import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { JsonLd } from "@/components/site/JsonLd";
import { ProductCard } from "@/components/site/ProductCard";
import { ProductGallery } from "./ProductGallery";
import { ProductPurchase } from "./ProductPurchase";
import { mapsDirections, telHref } from "@/lib/format";
import { priceDecimal } from "@/lib/money";
import { siteUrl } from "@/lib/seo";
import { type Settings, whatsappNumber } from "@/lib/settings";
import type { ProductCard as P, ProductDetail, Store } from "@/lib/types";
import { t } from "@/i18n/fr";

export function ProductPageBody({ product: p, all, stores, settings, preview = false }: {
  product: ProductDetail; all: P[]; stores: Store[]; settings: Settings; preview?: boolean;
}) {
  const url = `${siteUrl()}/produits/${p.slug}`;
  const col = p.collections[0];
  const cat = p.categories[0];
  const similar = all.filter((x) => x.id !== p.id && x.collections.some((c) => p.collections.some((d) => d.slug === c.slug))).slice(0, 4);
  const ref = p.price_min ?? 0;
  const gifts = all
    .filter((x) => x.id !== p.id && !similar.includes(x) && x.price_min !== null && !x.collections.some((c) => c.slug === col?.slug))
    .sort((a, b) => Math.abs((a.price_min ?? 0) - ref) - Math.abs((b.price_min ?? 0) - ref))
    .slice(0, 4);
  const availability = t.product.availability[p.availability] ?? "";
  const priced = p.variant_rows.filter((v) => v.price_millimes !== null);

  return (
    <>
      {!preview && (
        <JsonLd data={{
          "@context": "https://schema.org", "@type": "Product", name: p.name, url,
          description: (p.description || p.subtitle || p.name).slice(0, 500),
          image: p.images.map((m) => new URL(m.url, siteUrl()).toString()),
          brand: { "@type": "Brand", name: "Jeff de Bruges" },
          ...(col ? { category: col.name } : {}),
          ...(priced.length ? {
            offers: priced.length === 1
              ? { "@type": "Offer", price: priceDecimal(priced[0].price_millimes!), priceCurrency: "TND", url, ...(p.availability === "disponible" ? { availability: "https://schema.org/InStoreOnly" } : {}) }
              : { "@type": "AggregateOffer", priceCurrency: "TND", lowPrice: priceDecimal(Math.min(...priced.map((v) => v.price_millimes!))), highPrice: priceDecimal(Math.max(...priced.map((v) => v.price_millimes!))), offerCount: priced.length, url },
          } : {}),
        }} />
      )}
      {preview && (
        <div className="bg-copper px-4 py-2 text-center text-sm text-ink" role="status">
          Aperçu administrateur — statut : <strong>{p.status === "published" ? "publié" : p.status === "draft" ? "brouillon" : p.status}</strong>. Cette page n’est pas indexée.
        </div>
      )}
      <div className="container-site pt-8">
        <Breadcrumbs items={[
          { name: "Catalogue", href: "/catalogue" },
          ...(cat ? [{ name: cat.name, href: `/categories/${cat.slug}` }] : []),
          { name: p.name },
        ]} />
      </div>

      <article className="container-site grid gap-10 py-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:py-14">
        <ProductGallery images={p.images} name={p.name} />
        <div className="flex flex-col gap-7 lg:sticky lg:top-36 lg:self-start">
          <div className="flex flex-col gap-3">
            {col && <Link href={`/collections/${col.slug}`} className="eyebrow w-fit text-teal-ink link-underline">{col.name}</Link>}
            <h1 className="title-lg text-chocolate">{p.name}</h1>
            {p.subtitle && <p className="font-display text-lg italic text-muted">{p.subtitle}</p>}
            {availability && <p className="inline-flex w-fit items-center gap-2 bg-cream px-3 py-1 text-xs text-ink"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-teal" />{availability}</p>}
          </div>
          <ProductPurchase name={p.name} slug={p.slug} url={url} variants={p.variant_rows} whatsapp={whatsappNumber(settings)} />
          {p.description && <div className="prose-jdb whitespace-pre-line border-t border-sand pt-6">{p.description}</div>}
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t border-sand pt-6 text-sm">
            {col && <><dt className="text-muted">{t.product.collection}</dt><dd><Link className="link-underline" href={`/collections/${col.slug}`}>{p.collections.map((c) => c.name).join(", ")}</Link></dd></>}
            {cat && <><dt className="text-muted">{t.product.category}</dt><dd><Link className="link-underline" href={`/categories/${cat.slug}`}>{cat.name}</Link></dd></>}
            {p.details && <><dt className="text-muted">Précisions</dt><dd className="whitespace-pre-line">{p.details}</dd></>}
          </dl>
          {p.variant_rows.length > 1 && (
            <details className="border-t border-sand pt-5 text-sm">
              <summary className="cursor-pointer font-medium text-chocolate">Tous les formats et prix</summary>
              <table className="mt-4 w-full text-left">
                <caption className="sr-only">Formats et prix de {p.name}</caption>
                <thead><tr className="border-b border-sand text-xs uppercase tracking-[0.12em] text-muted"><th className="py-2 font-normal">Format</th><th className="py-2 font-normal">Grammage</th><th className="py-2 text-right font-normal">Prix</th></tr></thead>
                <tbody>
                  {p.variant_rows.map((v) => (
                    <tr key={v.id} className="border-b border-sand/70">
                      <td className="py-2">{v.label}</td>
                      <td className="py-2 text-muted">{v.weight_g ? `${v.weight_g} g` : "—"}</td>
                      <td className="py-2 text-right tabular-nums">{v.price_millimes === null ? "Sur demande" : `${(v.price_millimes / 1000).toFixed(3).replace(".", ",")} DT`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          )}
          <p className="text-xs text-muted">{t.product.priceNote}</p>
        </div>
      </article>

      <section id="boutiques" aria-labelledby="boutiques-produit" className="scroll-mt-40 bg-cream">
        <div className="container-site grid gap-8 py-12 lg:grid-cols-[1fr_2fr] lg:items-start">
          <div>
            <p className="eyebrow text-teal-ink">Nos boutiques</p>
            <h2 id="boutiques-produit" className="title-md mt-3 text-chocolate">Retrouvez cette création en boutique</h2>
            <p className="mt-3 text-sm text-muted">Nos conseillers vous renseignent sur la disponibilité et la composition de votre cadeau.</p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {stores.map((s) => (
              <li key={s.id} className="flex flex-col gap-3 bg-paper p-6">
                <p className="font-display text-xl text-chocolate">{s.name}</p>
                <p className="text-sm text-muted">{s.address}{s.city ? `, ${s.city}` : ""}</p>
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                  {s.phones.map((ph) => <a key={ph} href={telHref(ph)} className="inline-flex items-center gap-1.5 text-chocolate link-underline"><Phone aria-hidden className="h-3.5 w-3.5" />{ph}</a>)}
                </div>
                <a href={mapsDirections(s.maps_query || `${s.address} ${s.city}`, s.location_verified ? s.latitude : null, s.location_verified ? s.longitude : null)} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-teal-ink link-underline w-fit">
                  <MapPin aria-hidden className="h-3.5 w-3.5" /> Itinéraire<span className="sr-only"> (nouvel onglet)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {similar.length > 0 && <Related id="similaires" title={t.product.similar} items={similar} />}
      {gifts.length > 0 && <Related id="suggestions" title={t.product.giftIdeas} items={gifts} />}
    </>
  );
}

function Related({ id, title, items }: { id: string; title: string; items: P[] }) {
  return (
    <section aria-labelledby={id} className="container-site py-14">
      <h2 id={id} className="title-md text-chocolate">{title}</h2>
      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
        {items.map((p) => <li key={p.id}><ProductCard product={p} /></li>)}
      </ul>
    </section>
  );
}
