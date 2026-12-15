import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { ContactForm } from "@/components/forms/Forms";
import { PageHeader } from "@/components/site/PageHeader";
import { Instagram, WhatsApp } from "@/components/site/SocialIcons";
import { telHref } from "@/lib/format";
import { issueFormToken } from "@/lib/form-guard";
import { getProductBySlug, getStores } from "@/lib/queries";
import { getSettings, whatsappNumber } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta(await getSettings(), { title: "Contact", path: "/contact",
    description: "Contactez Jeff de Bruges Tunisie : formulaire, téléphones des boutiques d’El Menzah 5 et de Carrefour La Marsa, e-mail." });
}

type Props = { searchParams: Promise<{ produit?: string; format?: string; boutique?: string }> };

export default async function ContactPage({ searchParams }: Props) {
  const { produit, format, boutique } = await searchParams;
  const [settings, stores, product] = await Promise.all([
    getSettings(), getStores(), produit && /^[a-z0-9-]{1,80}$/.test(produit) ? getProductBySlug(produit) : Promise.resolve(null),
  ]);
  const productLabel = product ? `${product.name}${format ? ` — ${format.slice(0, 80)}` : ""}` : "";
  const wa = whatsappNumber(settings);
  return (
    <>
      <PageHeader crumbs={[{ name: "Contact" }]} eyebrow="Contact" title="Une question, un conseil ?"
        intro="Écrivez-nous ou appelez directement l’une de nos boutiques : nos équipes vous répondent avec plaisir." />
      <div className="container-site grid gap-14 py-16 lg:grid-cols-[1.6fr_1fr]">
        <section aria-labelledby="form-t">
          <h2 id="form-t" className="title-md mb-8 text-chocolate">Nous écrire</h2>
          {product && <p className="mb-6 bg-cream px-4 py-3 text-sm">Votre message concerne : <strong className="font-medium">{productLabel}</strong></p>}
          <ContactForm token={issueFormToken()} stores={stores.map((s) => ({ slug: s.slug, name: s.name }))}
            defaults={{ subject: product ? `Renseignement : ${productLabel}` : "", product: productLabel, store: stores.some((s) => s.slug === boutique) ? boutique : "" }} />
        </section>
        <aside aria-label="Coordonnées" className="flex flex-col gap-8 lg:border-l lg:border-sand lg:pl-12">
          {stores.map((s) => (
            <div key={s.id} className="flex flex-col gap-2">
              <h2 className="font-display text-xl text-chocolate">{s.name}</h2>
              <p className="text-sm text-muted">{s.address}{s.city ? `, ${s.city}` : ""}</p>
              {s.phones.map((p) => <a key={p} href={telHref(p)} className="inline-flex w-fit items-center gap-2 text-sm link-underline"><Phone aria-hidden className="h-3.5 w-3.5 text-teal-ink" />{p}</a>)}
              <Link href={`/boutiques#${s.slug}`} className="text-xs uppercase tracking-[0.16em] text-teal-ink link-underline w-fit">Itinéraire</Link>
            </div>
          ))}
          <div className="flex flex-col gap-3 border-t border-sand pt-6 text-sm">
            <a href={`mailto:${settings.contact.email}`} className="inline-flex items-center gap-2 link-underline"><Mail aria-hidden className="h-4 w-4 text-teal-ink" />{settings.contact.email}</a>
            {wa && <a href={`https://wa.me/${wa}?text=${encodeURIComponent(settings.whatsapp.default_message)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 link-underline"><WhatsApp className="h-4 w-4" aria-hidden />WhatsApp</a>}
            {settings.social.instagram_url && <a href={settings.social.instagram_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 link-underline"><Instagram className="h-4 w-4" aria-hidden />@{settings.social.instagram_handle}</a>}
          </div>
          <div className="bg-cream p-6 text-sm">
            <p className="font-display text-lg text-chocolate">Cadeaux d’entreprise</p>
            <p className="mt-2 text-muted">Pour une commande en nombre, utilisez notre formulaire dédié.</p>
            <Link href="/cadeaux-entreprise#devis" className="btn btn-outline mt-4 text-chocolate">Demander un devis</Link>
          </div>
        </aside>
      </div>
    </>
  );
}
