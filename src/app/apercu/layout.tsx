import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { requireUser } from "@/lib/auth";
import { getCategories, getStores } from "@/lib/queries";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

/** Aperçu des brouillons, réservé aux comptes connectés. */
export default async function PreviewLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  const [settings, categories, stores] = await Promise.all([getSettings(), getCategories(), getStores()]);
  return (
    <>
      <Header nav={[{ label: "Retour à l’administration", href: "/admin/produits" }]} phone={stores[0]?.phones[0] ?? settings.contact.phone} />
      <main id="contenu">{children}</main>
      <Footer settings={settings} stores={stores} categories={categories} />
    </>
  );
}
