import { getCurrentUser } from "@/lib/auth";
import { STATUS_LABELS } from "@/lib/admin";
import { toCsv } from "@/lib/csv";
import { sql } from "@/lib/db";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";
const d = (v: Date | null) => (v ? v.toLocaleString("fr-FR", { timeZone: "Africa/Tunis" }) : "");

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Non autorisé", { status: 401 });
  const url = new URL(req.url);
  const type = url.searchParams.get("type") === "messages" ? "messages" : "devis";
  const s = url.searchParams.get("statut") ?? "";
  const statut = s in STATUS_LABELS ? s : "";
  let csv: string;
  if (type === "devis") {
    const rows = await sql`select * from quote_requests where (${statut} = '' or status = ${statut}) order by created_at desc`;
    csv = toCsv(["Date", "Statut", "Société", "Contact", "Téléphone", "E-mail", "Produits", "Quantité", "Budget", "Occasion", "Date souhaitée", "Personnalisation", "Message", "Notes internes"],
      rows.map((r) => [d(r.created_at), STATUS_LABELS[r.status], r.company, r.full_name, r.phone, r.email, r.products_wanted, r.quantity, r.budget, r.occasion, r.desired_date ? (r.desired_date as Date).toISOString().slice(0, 10) : "", r.needs_personalization ? "Oui" : "Non", r.message, r.internal_notes]));
  } else {
    const rows = await sql`select * from contact_messages where (${statut} = '' or status = ${statut}) order by created_at desc`;
    csv = toCsv(["Date", "Statut", "Nom", "E-mail", "Téléphone", "Objet", "Produit", "Boutique", "Message", "Notes internes"],
      rows.map((r) => [d(r.created_at), STATUS_LABELS[r.status], r.full_name, r.email, r.phone, r.subject, r.product_ref, r.store_slug, r.message, r.internal_notes]));
  }
  await audit(user, "export", type === "devis" ? "quote_request" : "contact_message", null, `Export CSV des ${type === "devis" ? "demandes de devis" : "messages"}${statut ? ` (${STATUS_LABELS[statut]})` : ""}`);
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${type === "devis" ? "demandes-devis" : "messages-contact"}-${stamp}.csv"`, "Cache-Control": "no-store" },
  });
}
