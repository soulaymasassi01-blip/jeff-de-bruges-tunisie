import type { Metadata } from "next";
import { Business, Exceptional, Hero, InstagramBlock, Occasions, SavoirFaire, Selection, StoresBlock, Universes } from "@/components/home/HomeSections";
import { JsonLd } from "@/components/site/JsonLd";
import { getCollections, getFeaturedProducts, getHomeSections, getInstagramPosts, getMediaById, getOccasions, getStores } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { pageMeta, siteUrl, storesJsonLd } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta(await getSettings(), { path: "/" });
}

const pick = <T extends { id: string }>(all: T[], ids: unknown): T[] =>
  Array.isArray(ids) && ids.length ? (ids as string[]).map((id) => all.find((x) => x.id === id)).filter(Boolean) as T[] : [];

export default async function HomePage() {
  const [sections, collections, occasions, posts, stores, settings] = await Promise.all([
    getHomeSections(), getCollections(), getOccasions(), getInstagramPosts(), getStores(), getSettings(),
  ]);
  const ordered = Object.values(sections).filter((s) => s.is_visible).sort((a, b) => a.sort_order - b.sort_order);
  const hero = sections.hero;
  const secondary = hero ? await getMediaById(hero.data.secondary_media_id as string) : null;
  const selection = sections.selection ? await getFeaturedProducts(sections.selection.data.product_ids as string[]) : [];

  return (
    <>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Organization", name: settings.general.site_name, url: siteUrl(),
        logo: `${siteUrl()}/brand/logo-jeff-de-bruges-chocolat.png`, email: settings.contact.email,
        sameAs: [settings.social.instagram_url, settings.social.facebook_url].filter(Boolean),
      }} />
      {storesJsonLd(settings, stores).map((d, i) => <JsonLd key={i} data={d} />)}
      {ordered.map((s) => {
        switch (s.key) {
          case "hero": return <Hero key={s.key} s={s} secondary={secondary} />;
          case "universes": return <Universes key={s.key} s={s} collections={pick(collections, s.data.collection_ids).length ? pick(collections, s.data.collection_ids) : collections.filter((c) => c.kind !== "artisanale")} />;
          case "selection": return <Selection key={s.key} s={s} products={selection} />;
          case "occasions": return <Occasions key={s.key} s={s} occasions={occasions} />;
          case "exceptional": return <Exceptional key={s.key} s={s} collections={pick(collections, s.data.collection_ids).length ? pick(collections, s.data.collection_ids) : collections.filter((c) => c.kind === "artisanale")} />;
          case "business": return <Business key={s.key} s={s} />;
          case "savoir_faire": return <SavoirFaire key={s.key} s={s} />;
          case "stores": return <StoresBlock key={s.key} s={s} stores={stores} />;
          case "instagram": return <InstagramBlock key={s.key} s={s} posts={posts} />;
          default: return null;
        }
      })}
    </>
  );
}
