"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { attemptLogin, consumeResetToken, createResetToken, destroySession, getCurrentUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { mailConfigured, sendMail } from "@/lib/mail";
import { rateLimit } from "@/lib/rate-limit";
import { siteUrl } from "@/lib/seo";
import type { ActionResult } from "@/lib/admin";

export async function loginAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  if (!(await rateLimit("login", 10, 600))) return { ok: false, message: "Trop de tentatives depuis cette connexion. Patientez 10 minutes." };
  const email = String(fd.get("email") ?? ""), password = String(fd.get("password") ?? "");
  if (!email || !password) return { ok: false, message: "Saisissez votre e-mail et votre mot de passe." };
  const r = await attemptLogin(email, password);
  if (!r.ok) return { ok: false, message: r.error };
  await audit(await getCurrentUser(), "login", "session", null, "Connexion à l’administration");
  const next = String(fd.get("suite") ?? "");
  redirect(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
}

export async function logoutAction() {
  await destroySession();
  redirect("/admin/connexion");
}

export async function forgotAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const neutral: ActionResult = { ok: true, message: "Si un compte correspond à cette adresse, un lien de réinitialisation valable 1 heure vient d’être envoyé." };
  if (!(await rateLimit("reset", 5, 3600))) return neutral;
  const email = z.string().trim().toLowerCase().email().safeParse(fd.get("email"));
  if (!email.success) return { ok: false, message: "Adresse e-mail invalide." };
  if (!mailConfigured()) return { ok: false, message: "L’envoi d’e-mails n’est pas encore configuré : demandez à un administrateur de générer un lien de réinitialisation depuis « Utilisateurs »." };
  const [p] = await sql<{ id: string }[]>`select id from profiles where email = ${email.data} and is_active`;
  if (p) {
    const token = await createResetToken(p.id);
    await sendMail(email.data, "Réinitialisation de votre mot de passe — Jeff de Bruges Tunisie",
      `Bonjour,\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable 1 heure) :\n${siteUrl()}/admin/reinitialiser?jeton=${token}\n\nSi vous n’êtes pas à l’origine de cette demande, ignorez ce message.`);
  }
  return neutral;
}

export async function resetAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const token = String(fd.get("jeton") ?? ""), pw = String(fd.get("password") ?? ""), pw2 = String(fd.get("password2") ?? "");
  if (pw !== pw2) return { ok: false, message: "Les deux mots de passe ne correspondent pas.", errors: { password2: "Ne correspond pas." } };
  const err = await consumeResetToken(token, pw);
  if (err) return { ok: false, message: err };
  redirect("/admin/connexion?ok=mdp");
}
