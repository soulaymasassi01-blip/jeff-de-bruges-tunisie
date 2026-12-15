"use server";

import { redirect } from "next/navigation";
import type postgres from "postgres";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { createResetToken, hashPassword, requireUser, validatePasswordStrength } from "@/lib/auth";
import { done, fail, refreshSite, uuidOrNull, zodErrors, type ActionResult } from "@/lib/admin";
import { sql } from "@/lib/db";
import { siteUrl } from "@/lib/seo";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/settings";

/* ------------------------------------------------------------------- Réglages */
const https = z.string().trim().max(300).refine((v) => !v || /^https:\/\/[^\s]+$/i.test(v), "Adresse https://… attendue.");
const text = (max: number) => z.string().trim().max(max);
const checkbox = z.preprocess((v) => v === "on" || v === "true", z.boolean());
const mediaId = z.string().trim().refine((v) => !v || uuidOrNull(v) !== null, "Média invalide.");

const SCHEMAS: { [K in keyof Settings]: z.ZodType<Settings[K]> } = {
  general: z.object({ site_name: text(80).min(2, "Obligatoire."), country_label: text(40), tagline: text(120), description: text(400), french_site_url: https }),
  contact: z.object({ email: z.string().trim().email("Adresse e-mail invalide."), phone: text(40), quote_intro: text(400) }),
  social: z.object({ instagram_url: https, instagram_handle: text(60).transform((v) => v.replace(/^@/, "")), facebook_url: https }),
  whatsapp: z.object({ number: text(30).refine((v) => !v || /^\+?[\d\s]{8,20}$/.test(v), "Format international attendu, ex. +216 99 000 000."), confirmed: checkbox, default_message: text(300) })
    .refine((w) => !w.confirmed || w.number.replace(/\D/g, "").length >= 8, { message: "Saisissez le numéro avant de l’activer.", path: ["number"] }),
  notifications: z.object({ recipients: text(500).refine((v) => v.split(/[,;\s]+/).filter(Boolean).every((e) => z.string().email().safeParse(e).success), "Adresses séparées par des virgules."), enabled: checkbox }),
  catalogue_pdf: z.object({ media_id: mediaId, public: checkbox, label: text(120) }),
  seo: z.object({ default_title: text(70), default_description: text(170), og_media_id: mediaId, google_verification: text(100) }),
  legal: z.object({ mentions: text(20000), privacy: text(20000), updated_on: text(40) }),
};
const LABELS: Record<keyof Settings, string> = { general: "Général", contact: "Contact", social: "Réseaux sociaux", whatsapp: "WhatsApp", notifications: "Notifications", catalogue_pdf: "Catalogue PDF", seo: "Référencement", legal: "Textes légaux" };

export async function saveSettings(section: keyof Settings, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requireUser("admin");
  const schema = SCHEMAS[section];
  if (!schema) return fail("Section inconnue.");
  const raw: Record<string, unknown> = {};
  for (const k of Object.keys(DEFAULT_SETTINGS[section])) raw[k] = fd.get(k) ?? "";
  const p = schema.safeParse(raw);
  if (!p.success) return fail("Certains champs sont à corriger.", zodErrors(p.error));
  const v = p.data as Record<string, unknown>;
  if (section === "catalogue_pdf") {
    if (v.public && !v.media_id) return fail("Choisissez le fichier PDF avant de le rendre public.", { media_id: "Fichier obligatoire." });
    if (v.media_id) {
      const [m] = await sql<{ mime_type: string; rights_status: string }[]>`select mime_type, rights_status from media where id = ${v.media_id as string}`;
      if (!m || m.mime_type !== "application/pdf") return fail("Le fichier choisi n’est pas un PDF.", { media_id: "PDF attendu." });
      if (v.public && m.rights_status === "refuse") return fail("Ce PDF est marqué « droits refusés ».", { media_id: "Droits refusés." });
    }
  }
  await sql`insert into site_settings (key, value) values (${section}, ${sql.json(v as postgres.JSONValue)})
            on conflict (key) do update set value = excluded.value, updated_at = now()`;
  await audit(user, "update", "settings", section, `Réglages « ${LABELS[section]} » modifiés`, section === "legal" ? undefined : v);
  refreshSite();
  return done(`Réglages « ${LABELS[section]} » enregistrés.`);
}

/* --------------------------------------------------------------- Utilisateurs */
const userSchema = z.object({
  full_name: text(120).min(2, "Le nom est obligatoire."),
  role: z.enum(["admin", "editor"]),
});

async function activeAdmins(excluding: string) {
  const [r] = await sql<{ n: number }[]>`select count(*)::int n from profiles where role = 'admin' and is_active and id <> ${excluding}`;
  return r.n;
}

export async function createUser(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requireUser("admin");
  const p = userSchema.extend({ email: z.string().trim().toLowerCase().email("Adresse e-mail invalide."), password: z.string() })
    .safeParse({ full_name: fd.get("full_name"), role: fd.get("role"), email: fd.get("email"), password: fd.get("password") ?? "" });
  if (!p.success) return fail("Certains champs sont à corriger.", zodErrors(p.error));
  const d = p.data;
  if ((await sql`select 1 from profiles where email = ${d.email}`).length) return fail("Un compte existe déjà avec cette adresse.", { email: "Déjà utilisée." });
  if (d.password) { const weak = validatePasswordStrength(d.password); if (weak) return fail(weak, { password: weak }); }
  const hash = await hashPassword(d.password || crypto.randomUUID() + crypto.randomUUID());
  const [{ id }] = await sql<{ id: string }[]>`insert into profiles (email, full_name, role, password_hash) values (${d.email}, ${d.full_name}, ${d.role}, ${hash}) returning id`;
  await audit(user, "create", "profile", id, `Compte créé : ${d.email} (${d.role === "admin" ? "administrateur" : "éditeur"})`);
  if (d.password) return done(`Compte créé. Communiquez le mot de passe à ${d.full_name} par un canal sûr.`);
  const token = await createResetToken(id);
  return done(`Compte créé. Envoyez ce lien à ${d.full_name} pour qu’il ou elle choisisse son mot de passe (valable 1 heure, affiché une seule fois) : ${siteUrl()}/admin/reinitialiser?jeton=${token}`);
}

export async function updateUser(id: string, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requireUser("admin");
  const p = userSchema.safeParse({ full_name: fd.get("full_name"), role: fd.get("role") });
  if (!p.success) return fail("Certains champs sont à corriger.", zodErrors(p.error));
  const active = fd.get("is_active") === "on";
  const [cur] = await sql<{ role: string; is_active: boolean; email: string }[]>`select role, is_active, email from profiles where id = ${id}`;
  if (!cur) return fail("Compte introuvable.");
  if (id === user.id && (!active || p.data.role !== "admin")) return fail("Vous ne pouvez pas retirer vos propres droits d’administrateur ni désactiver votre compte.");
  if (cur.role === "admin" && cur.is_active && (p.data.role !== "admin" || !active) && (await activeAdmins(id)) === 0) return fail("Il doit rester au moins un administrateur actif.");
  await sql`update profiles set full_name = ${p.data.full_name}, role = ${p.data.role}, is_active = ${active}, updated_at = now() where id = ${id}`;
  if (!active) await sql`delete from sessions where profile_id = ${id}`;
  await audit(user, "update", "profile", id, `Compte ${cur.email} : ${p.data.role === "admin" ? "administrateur" : "éditeur"}, ${active ? "actif" : "désactivé"}`);
  return done("Compte mis à jour.");
}

export async function resetLink(id: string): Promise<ActionResult> {
  const user = await requireUser("admin");
  const [u] = await sql<{ email: string; is_active: boolean }[]>`select email, is_active from profiles where id = ${id}`;
  if (!u) return fail("Compte introuvable.");
  if (!u.is_active) return fail("Réactivez d’abord le compte.");
  const token = await createResetToken(id);
  await audit(user, "update", "profile", id, `Lien de réinitialisation généré pour ${u.email}`);
  return done(`Lien à transmettre (valable 1 heure, affiché une seule fois) : ${siteUrl()}/admin/reinitialiser?jeton=${token}`);
}

/* ------------------------------------------------------------ Rapport données */
export async function toggleIssue(fd: FormData) {
  const user = await requireUser();
  const id = uuidOrNull(fd.get("id"));
  if (id) {
    const [r] = await sql<{ resolved: boolean; entity_ref: string }[]>`update data_issues set resolved = not resolved, updated_at = now() where id = ${id} returning resolved, entity_ref`;
    if (r) await audit(user, "update", "data_issue", id, `Point « ${r.entity_ref} » ${r.resolved ? "marqué comme résolu" : "rouvert"}`);
  }
  redirect(`/admin/rapport${fd.get("voir") === "tous" ? "?voir=tous" : ""}`);
}
