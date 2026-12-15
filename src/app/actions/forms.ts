"use server";

import { z } from "zod";
import { headers } from "next/headers";
import { sql } from "@/lib/db";
import { checkFormToken } from "@/lib/form-guard";
import { sendMail } from "@/lib/mail";
import { rateLimit } from "@/lib/rate-limit";
import { getSettings } from "@/lib/settings";

export type FormState = { ok: boolean; message: string; errors?: Record<string, string> };

const phone = z.string().trim().min(8, "Indiquez un numéro de téléphone valide.").max(30).regex(/^[+\d\s().-]+$/, "Indiquez un numéro de téléphone valide.");
const email = z.string().trim().toLowerCase().email("Indiquez une adresse e-mail valide.").max(200);
const text = (max: number) => z.string().trim().max(max, `${max} caractères maximum.`);

const quoteSchema = z.object({
  company: text(160).min(2, "Indiquez le nom de votre société."),
  full_name: text(120).min(2, "Indiquez votre nom et prénom."),
  phone, email,
  products_wanted: text(1000),
  quantity: text(120),
  budget: text(120),
  occasion: text(120),
  desired_date: z.string().trim().refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Date invalide.").optional(),
  needs_personalization: z.string().optional(),
  message: text(4000),
  consent: z.literal("on", { message: "Merci d’accepter le traitement de vos données pour que nous puissions vous répondre." }),
});

const contactSchema = z.object({
  full_name: text(120).min(2, "Indiquez votre nom et prénom."),
  email,
  phone: z.union([z.literal(""), phone]),
  subject: text(160),
  message: text(4000).min(10, "Votre message est un peu court (10 caractères minimum)."),
  product_ref: text(200),
  store_slug: text(80),
  consent: z.literal("on", { message: "Merci d’accepter le traitement de vos données pour que nous puissions vous répondre." }),
});

function fieldErrors(e: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of e.issues) { const k = String(i.path[0] ?? "form"); out[k] ??= i.message; }
  return out;
}

async function guard(fd: FormData, action: string): Promise<FormState | null> {
  // Pot de miel : champ invisible que seuls les robots remplissent. Réponse neutre.
  if (String(fd.get("website") ?? "")) return { ok: true, message: "Merci, votre demande a bien été envoyée." };
  if (!checkFormToken(fd.get("_t"))) return { ok: false, message: "Le formulaire a expiré ou a été envoyé trop vite. Rechargez la page puis réessayez." };
  if (!(await rateLimit(action, 5, 600))) return { ok: false, message: "Trop d’envois en peu de temps. Merci de patienter quelques minutes avant de réessayer." };
  return null;
}

const entries = (fd: FormData) => Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;

export async function submitQuote(_: FormState, fd: FormData): Promise<FormState> {
  const blocked = await guard(fd, "devis");
  if (blocked) return blocked;
  const parsed = quoteSchema.safeParse(entries(fd));
  if (!parsed.success) return { ok: false, message: "Certains champs sont à compléter.", errors: fieldErrors(parsed.error) };
  const d = parsed.data;
  const referer = (await headers()).get("referer") ?? "";
  const [row] = await sql<{ id: string }[]>`
    insert into quote_requests (company, full_name, phone, email, products_wanted, quantity, budget, occasion, desired_date,
      needs_personalization, message, source_path)
    values (${d.company}, ${d.full_name}, ${d.phone}, ${d.email}, ${d.products_wanted}, ${d.quantity}, ${d.budget}, ${d.occasion},
      ${d.desired_date || null}, ${d.needs_personalization === "on"}, ${d.message}, ${referer.slice(0, 300)})
    returning id`;
  const s = await getSettings();
  const to = s.notifications.enabled ? (s.notifications.recipients || s.contact.email) : "";
  const status = await sendMail(to, `Nouvelle demande de devis — ${d.company}`, [
    `Société : ${d.company}`, `Contact : ${d.full_name}`, `Téléphone : ${d.phone}`, `E-mail : ${d.email}`,
    `Produits : ${d.products_wanted || "—"}`, `Quantité : ${d.quantity || "—"}`, `Budget : ${d.budget || "—"}`,
    `Occasion : ${d.occasion || "—"}`, `Date souhaitée : ${d.desired_date || "—"}`,
    `Personnalisation : ${d.needs_personalization === "on" ? "oui" : "non"}`, "", d.message || "(pas de message)", "",
    `Gérer la demande : ${(process.env.SITE_URL ?? "").replace(/\/$/, "")}/admin/demandes/devis/${row.id}`,
  ].join("\n"), d.email);
  await sql`update quote_requests set notification_status = ${status} where id = ${row.id}`;
  return { ok: true, message: "Merci ! Votre demande de devis a bien été enregistrée. Notre équipe vous recontactera rapidement." };
}

export async function submitContact(_: FormState, fd: FormData): Promise<FormState> {
  const blocked = await guard(fd, "contact");
  if (blocked) return blocked;
  const parsed = contactSchema.safeParse(entries(fd));
  if (!parsed.success) return { ok: false, message: "Certains champs sont à compléter.", errors: fieldErrors(parsed.error) };
  const d = parsed.data;
  const [row] = await sql<{ id: string }[]>`
    insert into contact_messages (full_name, email, phone, subject, message, product_ref, store_slug)
    values (${d.full_name}, ${d.email}, ${d.phone}, ${d.subject}, ${d.message}, ${d.product_ref}, ${d.store_slug})
    returning id`;
  const s = await getSettings();
  const to = s.notifications.enabled ? (s.notifications.recipients || s.contact.email) : "";
  const status = await sendMail(to, `Nouveau message — ${d.subject || d.full_name}`, [
    `De : ${d.full_name} <${d.email}>`, `Téléphone : ${d.phone || "—"}`, d.product_ref ? `Produit : ${d.product_ref}` : "",
    d.store_slug ? `Boutique : ${d.store_slug}` : "", "", d.message, "",
    `Gérer le message : ${(process.env.SITE_URL ?? "").replace(/\/$/, "")}/admin/demandes/messages/${row.id}`,
  ].filter((l) => l !== null).join("\n"), d.email);
  await sql`update contact_messages set notification_status = ${status} where id = ${row.id}`;
  return { ok: true, message: "Merci ! Votre message a bien été envoyé. Nous vous répondrons dans les meilleurs délais." };
}
