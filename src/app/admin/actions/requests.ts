"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { done, fail, STATUS_LABELS, type ActionResult } from "@/lib/admin";
import { sql } from "@/lib/db";

const schema = z.object({ status: z.enum(Object.keys(STATUS_LABELS) as [string, ...string[]]), internal_notes: z.string().max(5000) });

export async function updateRequest(kind: "devis" | "messages", id: string, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const p = schema.safeParse({ status: fd.get("status"), internal_notes: String(fd.get("internal_notes") ?? "") });
  if (!p.success) return fail("Statut invalide.");
  const { status, internal_notes } = p.data;
  const rows = kind === "devis"
    ? await sql<{ old: string }[]>`update quote_requests q set status = ${status}, internal_notes = ${internal_notes}, updated_at = now() from (select status as old from quote_requests where id = ${id}) o where q.id = ${id} returning o.old`
    : await sql<{ old: string }[]>`update contact_messages q set status = ${status}, internal_notes = ${internal_notes}, updated_at = now() from (select status as old from contact_messages where id = ${id}) o where q.id = ${id} returning o.old`;
  if (!rows.length) return fail("Demande introuvable.");
  const changed = rows[0].old !== status;
  await audit(user, "update", kind === "devis" ? "quote_request" : "contact_message", id,
    changed ? `Statut : ${STATUS_LABELS[rows[0].old]} → ${STATUS_LABELS[status]}` : "Notes internes mises à jour");
  revalidatePath("/admin", "layout");
  return done(changed ? `Statut passé à « ${STATUS_LABELS[status]} ».` : "Notes enregistrées.");
}
