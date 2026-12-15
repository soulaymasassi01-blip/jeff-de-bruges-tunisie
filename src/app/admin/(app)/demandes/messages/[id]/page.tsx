import { notFound } from "next/navigation";
import { RequestStatusForm } from "@/components/admin/RequestStatusForm";
import { Badge, Card, dateFr, PageHead } from "@/components/admin/ui";
import { STATUS_LABELS, uuidOrNull } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { updateRequest } from "../../../../actions/requests";
import { RequestHistory } from "../../history";

export const metadata = { title: "Message de contact" };
type M = { id: string; full_name: string; email: string; phone: string; subject: string; message: string; product_ref: string; store_slug: string; status: string; internal_notes: string; notification_status: string; created_at: Date };

export default async function MessageDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const id = uuidOrNull((await params).id);
  if (!id) notFound();
  const [r] = await sql<M[]>`select * from contact_messages where id = ${id}`;
  if (!r) notFound();
  const [store] = r.store_slug ? await sql<{ name: string }[]>`select name from stores where slug = ${r.store_slug}` : [];
  const rows: [string, React.ReactNode][] = [
    ["Nom", r.full_name],
    ["E-mail", <a key="e" href={`mailto:${r.email}?subject=${encodeURIComponent(`Re : ${r.subject || "votre message"}`)}`} className="text-teal-ink underline">{r.email}</a>],
    ["Téléphone", r.phone ? <a key="t" href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="text-teal-ink underline">{r.phone}</a> : "—"],
    ["Objet", r.subject || "—"], ["Produit concerné", r.product_ref || "—"], ["Boutique", store?.name ?? (r.store_slug || "—")],
  ];
  return (
    <>
      <PageHead title={r.subject || `Message de ${r.full_name}`} intro={`Reçu le ${dateFr(r.created_at)}`} back={{ href: "/admin/demandes?type=messages", label: "Messages de contact" }} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-6">
          <Card>
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[180px_1fr]">{rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="break-words">{v}</dd></div>)}</dl>
            <h2 className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted">Message</h2>
            <p className="mt-2 whitespace-pre-line text-sm">{r.message}</p>
          </Card>
          <RequestHistory entity="contact_message" id={r.id} />
        </div>
        <Card title="Suivi">
          <p className="mb-4 flex flex-wrap gap-2 text-xs"><Badge>{STATUS_LABELS[r.status]}</Badge></p>
          <RequestStatusForm action={updateRequest.bind(null, "messages", r.id)} status={r.status} notes={r.internal_notes} />
        </Card>
      </div>
    </>
  );
}
