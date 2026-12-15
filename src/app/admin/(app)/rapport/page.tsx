import Link from "next/link";
import { Badge, Card, Empty, PageHead } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { toggleIssue } from "../../actions/system";

export const metadata = { title: "Rapport des données" };
const SEV = { bloquant: { label: "Bloquant", tone: "red" }, attention: { label: "À vérifier", tone: "amber" }, info: { label: "Information", tone: "blue" } } as const;

export default async function Report({ searchParams }: { searchParams: Promise<{ voir?: string }> }) {
  await requireUser();
  const all = (await searchParams).voir === "tous";
  const [rows, health] = await Promise.all([
    sql<{ id: string; entity: string; entity_ref: string; severity: keyof typeof SEV; message: string; source_page: number | null; resolved: boolean }[]>`
      select id, entity, entity_ref, severity, message, source_page, resolved from data_issues where ${all} or not resolved
      order by resolved, case severity when 'bloquant' then 0 when 'attention' then 1 else 2 end, source_page nulls last`,
    sql<{ no_image: number; no_price: number; no_alt: number; rights: number; drafts: number }[]>`select
      (select count(*)::int from products p where status = 'published' and not exists (select 1 from product_images i where i.product_id = p.id)) no_image,
      (select count(*)::int from product_variants v join products p on p.id = v.product_id where p.status = 'published' and v.price_millimes is null) no_price,
      (select count(*)::int from media where alt = '' and mime_type like 'image/%') no_alt,
      (select count(*)::int from media where rights_status = 'a_verifier') rights,
      (select count(*)::int from products where status = 'draft') drafts`,
  ]);
  const h = health[0];
  const checks: [string, number, string][] = [
    ["Produits publiés sans photo", h.no_image, "/admin/produits?photo=sans"],
    ["Variantes publiées sans prix (« Prix sur demande »)", h.no_price, "/admin/produits"],
    ["Images sans texte alternatif", h.no_alt, "/admin/medias"],
    ["Images dont les droits sont à vérifier", h.rights, "/admin/medias?droits=a_verifier"],
    ["Produits en brouillon", h.drafts, "/admin/produits?statut=draft"],
  ];
  return (
    <>
      <PageHead title="Rapport des données" intro="Incohérences relevées lors de l’import du catalogue PDF et points à compléter. Rien n’a été corrigé automatiquement : chaque point attend votre validation." />
      <Card title="Contrôles automatiques" className="mb-6">
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{checks.map(([l, n, href]) => (
          <li key={l}><Link href={href} className="flex items-center justify-between gap-3 border border-sand bg-paper px-3 py-2 text-sm hover:border-chocolate">{l}<span className={`font-serif text-xl ${n ? "text-[#8a5a12]" : "text-[#2f6b3f]"}`}>{n}</span></Link></li>))}
        </ul>
      </Card>
      <div className="mb-3 flex items-center justify-between text-sm">
        <p className="text-muted">{rows.length} point(s) {all ? "au total" : "ouverts"}</p>
        <Link href={all ? "/admin/rapport" : "/admin/rapport?voir=tous"} className="text-teal-ink hover:underline">{all ? "Masquer les points résolus" : "Afficher aussi les points résolus"}</Link>
      </div>
      {!rows.length ? <Empty>Tous les points ont été traités.</Empty> : (
        <ul className="flex flex-col gap-3">{rows.map((r) => (
          <li key={r.id} className={`border bg-white p-4 ${r.resolved ? "border-sand opacity-60" : "border-sand-dark"}`}>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge tone={SEV[r.severity].tone}>{SEV[r.severity].label}</Badge><Badge>{r.entity}</Badge>
              <span className="text-muted">{r.entity_ref}{r.source_page ? ` · catalogue p. ${r.source_page}` : ""}</span>
              {r.resolved && <Badge tone="green">Résolu</Badge>}
            </div>
            <p className="mt-2 text-sm">{r.message}</p>
            <form action={toggleIssue} className="mt-2"><input type="hidden" name="id" value={r.id} />{all && <input type="hidden" name="voir" value="tous" />}
              <button className="text-sm text-teal-ink hover:underline">{r.resolved ? "Rouvrir" : "Marquer comme résolu"}</button></form>
          </li>))}
        </ul>
      )}
    </>
  );
}
