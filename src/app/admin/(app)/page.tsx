import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { Badge, Card, dateFr, Flash, PageHead } from "@/components/admin/ui";
import { STATUS_LABELS } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Tableau de bord" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const user = await requireUser();
  const { erreur } = await searchParams;
  const [[k], logs, quotes, msgs, settings] = await Promise.all([
    sql<Record<string, number>[]>`select
      (select count(*)::int from products where status <> 'archived') as products,
      (select count(*)::int from products where status = 'published') as published,
      (select count(*)::int from products where status = 'draft') as drafts,
      (select count(*)::int from products where status = 'archived') as archived,
      (select count(*)::int from categories) as categories,
      (select count(*)::int from collections) as collections,
      (select count(*)::int from quote_requests where status not in ('traite','archive')) as quotes_open,
      (select count(*)::int from quote_requests where status = 'nouveau') as quotes_new,
      (select count(*)::int from contact_messages where status not in ('traite','archive')) as msgs_open,
      (select count(*)::int from contact_messages where status = 'nouveau') as msgs_new,
      (select count(*)::int from media) as media,
      (select count(*)::int from media where rights_status = 'a_verifier') as media_check,
      (select count(*)::int from products p where not exists (select 1 from product_images i where i.product_id = p.id)) as no_image,
      (select count(*)::int from data_issues where not resolved and severity = 'bloquant') as blocking,
      (select count(*)::int from data_issues where not resolved) as issues`,
    sql<{ actor_email: string; action: string; entity: string; summary: string; created_at: Date }[]>`
      select actor_email, action, entity, summary, created_at from audit_logs order by created_at desc limit 8`,
    sql<{ id: string; company: string; full_name: string; status: string; created_at: Date }[]>`
      select id, company, full_name, status, created_at from quote_requests order by created_at desc limit 5`,
    sql<{ id: string; full_name: string; subject: string; status: string; created_at: Date }[]>`
      select id, full_name, subject, status, created_at from contact_messages order by created_at desc limit 5`,
    getSettings(),
  ]);
  const todo = [
    !settings.whatsapp.confirmed && { href: "/admin/reglages#whatsapp", text: "Numéro WhatsApp non confirmé : le bouton WhatsApp est masqué sur le site." },
    k.blocking > 0 && { href: "/admin/rapport", text: `${k.blocking} point(s) bloquant(s) dans le rapport des données.` },
    k.media_check > 0 && { href: "/admin/medias?droits=a_verifier", text: `${k.media_check} médias dont les droits d’utilisation sont à vérifier.` },
    k.no_image > 0 && { href: "/admin/produits?photo=sans", text: `${k.no_image} produit(s) sans photo.` },
    !settings.notifications.recipients && { href: "/admin/reglages#notifications", text: "Aucun destinataire de notification défini : l’e-mail de contact sera utilisé." },
  ].filter(Boolean) as { href: string; text: string }[];

  const stat = (label: string, v: number, href: string, sub?: string) => (
    <Link href={href} className="group flex flex-col gap-1 border border-sand bg-white p-5 hover:border-chocolate">
      <span className="text-xs uppercase tracking-[0.14em] text-muted">{label}</span>
      <span className="font-display text-3xl text-chocolate">{v}</span>
      {sub && <span className="text-xs text-muted">{sub}</span>}
    </Link>
  );

  return (
    <>
      <PageHead title={`Bonjour${user.full_name ? ` ${user.full_name.split(" ")[0]}` : ""}`} intro="Vue d’ensemble du site et des demandes reçues. Les chiffres sont calculés en direct depuis la base de données." />
      <Flash error={erreur === "droits" ? "Cette section est réservée aux administrateurs." : undefined} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stat("Produits", k.products, "/admin/produits", `${k.published} publiés · ${k.drafts} brouillons${k.archived ? ` · ${k.archived} archivés` : ""}`)}
        {stat("Catégories / collections", k.categories + k.collections, "/admin/categories", `${k.categories} catégories · ${k.collections} collections`)}
        {stat("Devis à traiter", k.quotes_open, "/admin/demandes?type=devis", `${k.quotes_new} nouveau(x)`)}
        {stat("Messages à traiter", k.msgs_open, "/admin/demandes?type=messages", `${k.msgs_new} nouveau(x)`)}
      </div>
      {todo.length > 0 && (
        <Card title="À faire" className="mt-6">
          <ul className="flex flex-col divide-y divide-sand">
            {todo.map((t) => (
              <li key={t.href}><Link href={t.href} className="flex items-center gap-3 py-2.5 text-sm hover:text-chocolate"><AlertTriangle aria-hidden className="h-4 w-4 shrink-0 text-copper" /><span className="flex-1">{t.text}</span><ArrowRight aria-hidden className="h-4 w-4" /></Link></li>
            ))}
          </ul>
        </Card>
      )}
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card title="Dernières demandes de devis" aside={<Link href="/admin/demandes?type=devis" className="text-xs text-teal-ink hover:underline">Tout voir</Link>}>
          {quotes.length ? <ul className="divide-y divide-sand text-sm">{quotes.map((q) => (
            <li key={q.id}><Link href={`/admin/demandes/devis/${q.id}`} className="flex items-center gap-3 py-2.5 hover:text-chocolate"><span className="flex-1 truncate">{q.company} — {q.full_name}</span><Badge tone={q.status === "nouveau" ? "blue" : "gray"}>{STATUS_LABELS[q.status]}</Badge><span className="text-xs text-muted">{dateFr(q.created_at)}</span></Link></li>
          ))}</ul> : <p className="text-sm text-muted">Aucune demande pour le moment.</p>}
        </Card>
        <Card title="Derniers messages" aside={<Link href="/admin/demandes?type=messages" className="text-xs text-teal-ink hover:underline">Tout voir</Link>}>
          {msgs.length ? <ul className="divide-y divide-sand text-sm">{msgs.map((q) => (
            <li key={q.id}><Link href={`/admin/demandes/messages/${q.id}`} className="flex items-center gap-3 py-2.5 hover:text-chocolate"><span className="flex-1 truncate">{q.full_name}{q.subject ? ` — ${q.subject}` : ""}</span><Badge tone={q.status === "nouveau" ? "blue" : "gray"}>{STATUS_LABELS[q.status]}</Badge><span className="text-xs text-muted">{dateFr(q.created_at)}</span></Link></li>
          ))}</ul> : <p className="text-sm text-muted">Aucun message pour le moment.</p>}
        </Card>
      </div>
      <Card title="Dernières modifications" className="mt-6" aside={<Link href="/admin/journal" className="text-xs text-teal-ink hover:underline">Journal complet</Link>}>
        <ul className="divide-y divide-sand text-sm">
          {logs.map((l, i) => <li key={i} className="flex flex-wrap gap-x-3 py-2"><span className="text-xs text-muted">{dateFr(l.created_at)}</span><span className="text-muted">{l.actor_email}</span><span>{l.summary}</span></li>)}
        </ul>
      </Card>
    </>
  );
}
