import { AnnouncementBar } from "@/components/site/AnnouncementBar";
import { Footer } from "@/components/site/Footer";
import { Header, type NavItem } from "@/components/site/Header";
import { getActiveBanners, getCategories, getCollections, getStores } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { t } from "@/i18n/fr";

export const revalidate = 300;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, banners, categories, collections, stores] = await Promise.all([
    getSettings(), getActiveBanners(), getCategories(), getCollections(), getStores(),
  ]);
  const roots = categories.filter((c) => !c.parent_id);
  const children_ = (id: string) => categories.filter((c) => c.parent_id === id);
  const chocolateRoot = roots.find((c) => c.slug === "chocolats") ?? roots[0];
  const feature = (img?: string | null, alt = "", title = "", href = "/") => (img ? { image: img, alt, title, href } : undefined);

  const nav: NavItem[] = [
    {
      label: t.nav.chocolates, href: "/nos-chocolats",
      groups: [
        ...roots.map((r) => ({ title: r.name, links: [{ label: `Tout l’univers ${r.name.toLowerCase().replace(/^nos /, "")}`, href: `/categories/${r.slug}` }, ...children_(r.id).map((c) => ({ label: c.name, href: `/categories/${c.slug}` }))] })),
        { title: "Découvrir", links: [{ label: "Guide de dégustation", href: "/nos-chocolats#guide" }, { label: "Catalogue complet", href: "/catalogue" }] },
      ],
      feature: feature(chocolateRoot?.cover?.url, chocolateRoot?.cover?.alt, "Composez votre ballotin", "/categories/ballotins"),
    },
    {
      label: t.nav.collections, href: "/collections",
      groups: [
        { title: "Nos collections", links: collections.filter((c) => c.kind !== "artisanale").map((c) => ({ label: c.name, href: `/collections/${c.slug}` })) },
        { title: "Collections d’exception", links: collections.filter((c) => c.kind === "artisanale").map((c) => ({ label: c.name, href: `/collections/${c.slug}` })) },
        { title: "Tout voir", links: [{ label: "Toutes nos collections", href: "/collections" }] },
      ].filter((g) => g.links.length),
      feature: feature(collections.find((c) => c.kind === "artisanale")?.cover?.url, "Collection d’exception", "Collections d’exception", "/collections#exception"),
    },
    { label: t.nav.catalogue, href: "/catalogue" },
    { label: t.nav.gifts, href: "/idees-cadeaux" },
    { label: t.nav.business, href: "/cadeaux-entreprise" },
    {
      label: "L’univers", href: "/univers",
      groups: [{ title: "La maison", links: [{ label: t.nav.universe, href: "/univers" }, { label: t.nav.savoirFaire, href: "/savoir-faire" }, { label: t.nav.stores, href: "/boutiques" }] }],
    },
  ];

  return (
    <>
      <AnnouncementBar banners={banners} />
      <Header nav={nav} phone={stores[0]?.phones[0] ?? settings.contact.phone} />
      <main id="contenu" tabIndex={-1} className="focus:outline-none">{children}</main>
      <Footer settings={settings} stores={stores} categories={categories} />
    </>
  );
}
