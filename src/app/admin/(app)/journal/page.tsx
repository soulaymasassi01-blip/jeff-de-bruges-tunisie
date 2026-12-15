import Link from "next/link";
import { btnGhost, dateFr, Empty, input, PageHead } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";

export const metadata = { title: "Journal des modifications" };
const ACTIONS: Record<string, string> = { create: "Création", update: "Modification", delete: "Suppression", publish: "Publication", import: "Import", export: "Export", login: "Connexion", logout: "Déconnexion", login_failed: "Échec de connexion" };
const PER = 50;

export default async function Journal({ searchParams }: { searchParams: Promise<{ page?: string; entite?: string; q?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1), entite = (sp.entite ?? "").slice(0, 40), q = (sp.q ?? "").trim().slice(0, 100);
  const [rows, entities, [{ n }]] = await Promise.all([
    sql<{ id: string; actor_email: string; action: string; entity: string; entity_id: string | null; summary: string; created_at: Date }[]>`
      select id::text, actor_email, action, entity, entity_id, summary, created_at from audit_logs
      where (${entite} = '' or entity = ${entite}) and (${q} = '' or summary ilike ${"%" + q + "%"} or actor_email ilike ${"%" + q + "%"})
      order by created_at desc limit ${PER} offset ${(page - 1) * PER}`,
    sql<{ entity: string }[]>`select distinct entity from audit_logs order by entity`,
    sql<{ n: number }[]>`select count(*)::int n from audit_logs where (${entite} = '' or entity = ${entite}) and (${q} = '' or summary ilike ${"%" + q + "%"} or actor_email ilike ${"%" + q + "%"})`,
  ]);
  const pages = Math.max(1, Math.ceil(n / PER));
  const link = (p: number) => `/admin/journal?${new URLSearchParams({ ...(entite ? { entite } : {}), ...(q ? { q } : {}), page: String(p) })}`;
  return (
    <>
      <PageHead title="Journal des modifications" intro="Qui a modifié quoi et quand : produits, prix, contenus, réglages, comptes et connexions." />
      <form className="mb-5 grid gap-3 border border-sand bg-white p-4 md:grid-cols-[2fr_1fr_auto]" role="search">
        <label className="sr-only" htmlFor="jq">Rechercher</label><input id="jq" name="q" defaultValue={q} className={input} placeholder="Texte ou adresse e-mail…" />
        <label className="sr-only" htmlFor="je">Élément</label>
        <select id="je" name="entite" defaultValue={entite} className={input}><option value="">Tous les éléments</option>{entities.map((e) => <option key={e.entity}>{e.entity}</option>)}</select>
        <button className={btnGhost}>Filtrer</button>
      </form>
      {!rows.length ? <Empty>Aucune entrée.</Empty> : (
        <div className="overflow-x-auto border border-sand bg-white">
          <table className="w-full text-sm"><caption className="sr-only">Journal, page {page} sur {pages}</caption>
            <thead className="bg-paper text-left text-xs text-muted"><tr><th className="p-3">Date</th><th className="p-3">Par</th><th className="p-3">Action</th><th className="p-3">Élément</th><th className="p-3">Détail</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id} className="border-t border-sand align-top">
                <td className="whitespace-nowrap p-3 text-muted">{dateFr(r.created_at)}</td><td className="p-3">{r.actor_email}</td>
                <td className="p-3">{ACTIONS[r.action] ?? r.action}</td><td className="p-3 text-muted">{r.entity}</td><td className="p-3">{r.summary}</td>
              </tr>))}</tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-5 flex items-center gap-3 text-sm">
          {page > 1 && <Link href={link(page - 1)} className={btnGhost}>Précédent</Link>}
          <span className="text-muted">Page {page} sur {pages}</span>
          {page < pages && <Link href={link(page + 1)} className={btnGhost}>Suivant</Link>}
        </nav>
      )}
    </>
  );
}
