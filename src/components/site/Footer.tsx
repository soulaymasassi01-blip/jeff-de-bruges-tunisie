import Link from "next/link";
import { Mail, Phone, ExternalLink } from "lucide-react";
import { Facebook, Instagram } from "./SocialIcons";
import { Logo } from "./Logo";
import type { Settings } from "@/lib/settings";
import type { Store, Category } from "@/lib/types";
import { telHref } from "@/lib/format";
import { t } from "@/i18n/fr";

export function Footer({ settings, stores, categories }: {
  settings: Settings; stores: Store[]; categories: Category[];
}) {
  const year = new Date().getFullYear();
  return (
    <footer className="grain bg-chocolate text-cream">
      <div className="container-site grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-4">
          <Logo tone="white" className="!items-start" />
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-cream/75">{settings.general.description}</p>
          <div className="mt-6 flex gap-2">
            {settings.social.instagram_url && (
              <a href={settings.social.instagram_url} target="_blank" rel="noopener noreferrer" aria-label="Instagram Jeff de Bruges Tunisie (nouvel onglet)"
                className="inline-flex h-11 w-11 items-center justify-center border border-cream/25 transition-colors hover:border-turquoise hover:text-turquoise">
                <Instagram aria-hidden className="h-[18px] w-[18px]" />
              </a>
            )}
            {settings.social.facebook_url && (
              <a href={settings.social.facebook_url} target="_blank" rel="noopener noreferrer" aria-label="Facebook Jeff de Bruges Tunisie (nouvel onglet)"
                className="inline-flex h-11 w-11 items-center justify-center border border-cream/25 transition-colors hover:border-turquoise hover:text-turquoise">
                <Facebook aria-hidden className="h-[18px] w-[18px]" />
              </a>
            )}
          </div>
        </div>
        <nav aria-label="Pied de page — boutique" className="lg:col-span-2">
          <p className="eyebrow mb-5 text-turquoise">Découvrir</p>
          <ul className="space-y-2.5 text-sm text-cream/85">
            <li><Link className="link-underline" href="/nos-chocolats">{t.nav.chocolates}</Link></li>
            {categories.filter((c) => !c.parent_id && c.name !== t.nav.chocolates).map((c) => <li key={c.id}><Link className="link-underline" href={`/categories/${c.slug}`}>{c.name}</Link></li>)}
            <li><Link className="link-underline" href="/collections">Toutes nos collections</Link></li>
            <li><Link className="link-underline" href="/catalogue">{t.nav.catalogue}</Link></li>
            <li><Link className="link-underline" href="/idees-cadeaux">{t.nav.gifts}</Link></li>
          </ul>
        </nav>
        <nav aria-label="Pied de page — maison" className="lg:col-span-2">
          <p className="eyebrow mb-5 text-turquoise">La maison</p>
          <ul className="space-y-2.5 text-sm text-cream/85">
            <li><Link className="link-underline" href="/univers">{t.nav.universe}</Link></li>
            <li><Link className="link-underline" href="/savoir-faire">{t.nav.savoirFaire}</Link></li>
            <li><Link className="link-underline" href="/cadeaux-entreprise">{t.nav.business}</Link></li>
            <li><Link className="link-underline" href="/boutiques">{t.nav.stores}</Link></li>
            <li><Link className="link-underline" href="/contact">{t.nav.contact}</Link></li>
          </ul>
        </nav>
        <div className="lg:col-span-4">
          <p className="eyebrow mb-5 text-turquoise">Nos boutiques</p>
          <ul className="space-y-5 text-sm">
            {stores.map((s) => (
              <li key={s.id}>
                <p className="font-display text-lg">{s.name.replace(/^Boutique\s+/i, "")}</p>
                <p className="text-cream/75">{s.address}</p>
                <p className="mt-1 flex flex-wrap gap-x-4">
                  {s.phones.map((p) => <a key={p} href={telHref(p)} className="inline-flex min-h-[32px] items-center gap-1.5 link-underline"><Phone aria-hidden className="h-3.5 w-3.5" />{p}</a>)}
                </p>
              </li>
            ))}
            <li>
              <a href={`mailto:${settings.contact.email}`} className="inline-flex min-h-[32px] items-center gap-2 break-all link-underline">
                <Mail aria-hidden className="h-4 w-4 shrink-0" />{settings.contact.email}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-cream/15">
        <div className="container-site flex flex-col gap-4 py-6 text-xs text-cream/65 md:flex-row md:items-center md:justify-between">
          <p>© {year} {settings.general.site_name}. Prix en dinars tunisiens, vente en boutique.</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            <li><Link className="link-underline" href="/mentions-legales">{t.nav.legal}</Link></li>
            <li><Link className="link-underline" href="/politique-de-confidentialite">{t.nav.privacy}</Link></li>
            <li>
              <a className="link-underline inline-flex items-center gap-1" href={settings.general.french_site_url} target="_blank" rel="noopener noreferrer">
                Jeff de Bruges France <ExternalLink aria-hidden className="h-3 w-3" /><span className="sr-only">(nouvel onglet)</span>
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
