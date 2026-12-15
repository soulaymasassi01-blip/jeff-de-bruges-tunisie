import Link from "next/link";
import { Download } from "lucide-react";
import { Badge, btnGhost, dateFr, Empty, input, PageHead } from "@/components/admin/ui";
import { STATUS_LABELS } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";

export const metadata = { title: "Demandes" };
type SP = { type?: string; statut?: string; q?: string };
const statusTone = (s: string) => (s === "nouveau" ? "blue" : s === "traite" ? "green" : s === "archive" ? "gray" : "amber") as "blue" | "green" | "gray" | "amber";
const NOTIF: Record<string, string> = { envoyee: "E-mail envoyé", echec: "Échec d’envoi de l’e-mail", non_configuree: "E-mail non configuré", en_attente: "E-mail en attente" };

export default async function Requests({ searchParams }: { searchParams: Promise<SP> }) {
  await requireUser();
  const sp = await searchParams;
  const type = sp.type === "messages" ? "messages" : "devis";
  const statut = sp.statut && sp.statut in STATUS_LABELS ? sp.statut : "";
  const q = (sp.q ?? "").trim().slice(0, 100), like = `%${q}%`;
  const [counts] = await sql<{ q: number; m: number }[]>`select (select count(*)::int from quote_requests where status = 'nouveau') q, (select count(*)::int from contact_messages where status = 'nouveau') m`;
  const rows = type === "devis"
    ? await sql<{ id: string; title: string; who: string; extra: string; status: string; notification_status: string; created_at: Date }[]>`
        select id, company as title, full_name || ' · ' || phone || ' · ' || email as who, coalesce(nullif(quantity, ''), '') || case when budget <> '' then ' · budget ' || budget else '' end as extra, status, notification_status, created_at
        from quote_requests where (${statut} = '' or status = ${statut}) and (${q} = '' or company ilike ${like} or full_name ilike ${like} or email::text ilike ${like} or phone ilike ${like} or products_wanted ilike ${like})
        and (${statut} <> '' or status <> 'archive') order by created_at desc limit 300`
    : await sql<{ id: string; title: string; who: string; extra: string; status: string; notification_status: string; created_at: Date }[]>`
        select id, coalesce(nullif(subject, ''), 'Message') as title, full_name || ' · ' || email || case when phone <> '' then ' · ' || phone else '' end as who, left(message, 120) as extra, status, notification_status, created_at
        from contact_messages where (${statut} = '' or status = ${statut}) and (${q} = '' or full_name ilike ${like} or email::text ilike ${like} or message ilike ${like} or subject ilike ${like})
        and (${statut} <> '' or status <> 'archive') order by created_at desc limit 300`;
  const exportHref = `/admin/demandes/export?${new URLSearchParams({ type, ...(statut ? { statut } : {}) })}`;
  const tab = (t: string, label: string, n: number) => (
    <Link href={`/admin/demandes?type=${t}`} aria-current={type === t ? "page" : undefined}
      className={`border-b-2 px-1 pb-2 text-sm ${type === t ? "border-chocolate font-medium text-chocolate" : "border-transparent text-muted hover:text-chocolate"}`}>
      {label}{n > 0 && <span className="ml-1.5 bg-teal px-1.5 text-xs text-white">{n}<span className="sr-only"> nouvelle(s)</span></span>}
    </Link>
  );
  return (
    <>
      <PageHead title="Demandes" intro="Demandes de devis entreprise et messages du formulaire de contact. Les demandes archivées sont masquées par défaut."
        actions={<a href={exportHref} className={btnGhost}><Download aria-hidden className="h-4 w-4" />Exporter en CSV</a>} />
      <nav aria-label="Type de demande" className="mb-5 flex gap-6 border-b border-sand">{tab("devis", "Demandes de devis", counts.q)}{tab("messages", "Messages de contact", counts.m)}</nav>
      <form className="mb-5 grid gap-3 border border-sand bg-white p-4 md:grid-cols-[2fr_1fr_auto]" role="search">
        <input type="hidden" name="type" value={type} />
        <label className="sr-only" htmlFor="rq">Rechercher</label>
        <input id="rq" name="q" defaultValue={q} className={input} placeholder="Nom, société, e-mail, téléphone…" />
        <label className="sr-only" htmlFor="rs">Statut</label>
        <select id="rs" name="statut" defaultValue={statut} className={input}><option value="">Tous (hors archivés)</option>{Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <button className={btnGhost}>Filtrer</button>
      </form>
      {!rows.length ? <Empty>{q || statut ? "Aucune demande ne correspond à ces critères." : "Aucune demande pour le moment. Elles apparaîtront ici dès qu’un visiteur remplira le formulaire."}</Empty> : (
        <ul className="divide-y divide-sand border border-sand bg-white">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/demandes/${type}/${r.id}`} className={`flex flex-col gap-1 px-4 py-3 hover:bg-paper sm:flex-row sm:items-center sm:gap-4 ${r.status === "nouveau" ? "font-medium" : ""}`}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-chocolate">{r.title}</span>
                  <span className="block truncate text-xs font-normal text-muted">{r.who}{r.extra ? ` — ${r.extra}` : ""}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2 text-xs font-normal">
                  {r.notification_status === "echec" && <Badge tone="red">{NOTIF.echec}</Badge>}
                  <Badge tone={statusTone(r.status)}>{STATUS_LABELS[r.status]}</Badge>
                  <time className="w-36 text-right text-muted">{dateFr(r.created_at)}</time>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
