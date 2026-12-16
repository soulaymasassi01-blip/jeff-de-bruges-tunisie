import type { Metadata } from "next";
import type { Settings } from "./settings";
import type { Store } from "./types";

export const siteUrl = () => (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export function pageMeta(s: Settings & { og_image_url?: string | null }, o: { title?: string; description?: string; path: string; image?: string | null; noindex?: boolean }): Metadata {
  const title = o.title ? `${o.title} | ${s.general.site_name}` : s.seo.default_title;
  const description = (o.description || s.seo.default_description).slice(0, 300);
  const images = [{ url: o.image || s.og_image_url || "/media/catalogue/ballotins-pile.webp" }];
  return {
    title, description,
    alternates: { canonical: o.path },
    openGraph: { title, description, url: o.path, siteName: s.general.site_name, locale: "fr_TN", type: "website", images },
    twitter: { card: "summary_large_image", title, description },
    robots: o.noindex ? { index: false, follow: false } : undefined,
    other: s.seo.google_verification ? { "google-site-verification": s.seo.google_verification } : undefined,
  };
}

export function storesJsonLd(s: Settings, stores: Store[]) {
  return stores.map((st) => ({
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": `${siteUrl()}/boutiques/${st.slug}`,
    name: `Jeff de Bruges — ${st.name.replace(/^Boutique\s+/i, "")}`,
    brand: { "@type": "Brand", name: "Jeff de Bruges" },
    url: `${siteUrl()}/boutiques/${st.slug}`,
    image: st.image?.url?.startsWith("http") ? st.image.url : `${siteUrl()}${st.image?.url ?? "/media/catalogue/ballotins-pile.webp"}`,
    telephone: st.phones[0],
    email: st.email || s.contact.email,
    address: { "@type": "PostalAddress", streetAddress: st.address, addressLocality: st.city, addressCountry: "TN" },
    ...(st.location_verified && st.latitude != null ? { geo: { "@type": "GeoCoordinates", latitude: st.latitude, longitude: st.longitude } } : {}),
    ...(st.opening_hours ? { openingHours: st.opening_hours } : {}),
    currenciesAccepted: "TND",
  }));
}
