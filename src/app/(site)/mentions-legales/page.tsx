import type { Metadata } from "next";
import { LegalText } from "@/components/site/LegalText";
import { PageHeader } from "@/components/site/PageHeader";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta(await getSettings(), { title: "Mentions légales", path: "/mentions-legales" });
}

export default async function LegalPage() {
  const s = await getSettings();
  return (
    <>
      <PageHeader crumbs={[{ name: "Mentions légales" }]} title="Mentions légales" intro={s.legal.updated_on ? `Dernière mise à jour : ${s.legal.updated_on}` : undefined} />
      <div className="container-site py-14">
        {s.legal.mentions ? <LegalText text={s.legal.mentions} /> : <p className="text-muted">Ce texte est en cours de rédaction.</p>}
      </div>
    </>
  );
}
