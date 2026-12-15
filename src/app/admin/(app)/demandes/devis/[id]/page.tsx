import { notFound } from "next/navigation";
import { RequestStatusForm } from "@/components/admin/RequestStatusForm";
import { Badge, Card, dateFr, PageHead } from "@/components/admin/ui";
import { STATUS_LABELS, uuidOrNull } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { updateRequest } from "../../../../actions/requests";
import { RequestHistory } from "../../history";

export const metadata = { title: "Demande de devis" };
type Q = { id: string; company: string; full_name: string; phone: string; email: string; products_wanted: string; quantity: string; budget: string; occasion: string; desired_date: Date | null; needs_personalization: boolean; message: string; status: string; internal_notes: string; notification_status: string; source_path: string; created_at: Date };

export default async function QuoteDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const id = uuidOrNull((await params).id);
  if (!id) notFound();
  const [r] = await sql<Q[]>`select * from quote_requests where id = ${id}`;
  if (!r) notFound();
  const rows: [string, React.ReactNode][] = [
    ["Société", r.company], ["Contact", r.full_name],
    ["Téléphone", <a key="t" href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="text-teal-ink underline">{r.phone}</a>],
    ["E-mail", <a key="e" href={`mailto:${r.email}?subject=${encodeURIComponent("Votre demande de devis Jeff de Bruges Tunisie")}`} className="text-teal-ink underline">{r.email}</a>],
    ["Produits souhaités", r.products_wanted || "—"], ["Quantité", r.quantity || "—"], ["Budget", r.budget || "—"], ["Occasion", r.occasion || "—"],
    ["Date souhaitée", r.desired_date ? r.desired_date.toLocaleDateString("fr-FR", { timeZone: "UTC", dateStyle: "long" }) : "—"],
    ["Personnalisation", r.needs_personalization ? "Oui" : "Non"],
    ["Page d’origine", r.source_path || "—"],
  ];
  return (
    <>
      <PageHead title={r.company} intro={`Reçue le ${dateFr(r.created_at)}`} back={{ href: "/admin/demandes?type=devis", label: "Demandes de devis" }} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-6">
          <Card>
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[180px_1fr]">{rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="break-words">{v}</dd></div>)}</dl>
            {r.message && <><h2 className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted">Message</h2><p className="mt-2 whitespace-pre-line text-sm">{r.message}</p></>}
          </Card>
          <RequestHistory entity="quote_request" id={r.id} />
        </div>
        <Card title="Suivi">
          <p className="mb-4 flex flex-wrap gap-2 text-xs"><Badge>{STATUS_LABELS[r.status]}</Badge><Badge tone={r.notification_status === "envoyee" ? "green" : r.notification_status === "echec" ? "red" : "gray"}>{({ envoyee: "Notification e-mail envoyée", echec: "Échec de la notification e-mail", non_configuree: "Notifications e-mail non configurées", en_attente: "Notification en attente" } as Record<string, string>)[r.notification_status]}</Badge></p>
          <RequestStatusForm action={updateRequest.bind(null, "devis", r.id)} status={r.status} notes={r.internal_notes} />
        </Card>
      </div>
    </>
  );
}
