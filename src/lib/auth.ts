import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { sql } from "./db";

export type Role = "admin" | "editor";
export type CurrentUser = { id: string; email: string; full_name: string; role: Role };

const SESSION_DAYS = 7;
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;
const secure = process.env.NODE_ENV === "production";
export const SESSION_COOKIE = secure ? "__Host-jdb_session" : "jdb_session";

let _dummy: string | null = null;
const dummyHash = () => (_dummy ??= bcrypt.hashSync("aucun-compte", 12));

export const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");
export const hashPassword = (p: string) => bcrypt.hash(p, 12);

export function validatePasswordStrength(p: string): string | null {
  if (p.length < 12) return "Le mot de passe doit contenir au moins 12 caractères.";
  if (!/[a-zA-Z]/.test(p) || !/\d/.test(p)) return "Le mot de passe doit contenir des lettres et des chiffres.";
  return null;
}

export async function createSession(profileId: string) {
  const token = randomBytes(32).toString("base64url");
  const ua = (await headers()).get("user-agent")?.slice(0, 300) ?? null;
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await sql`insert into sessions (id, profile_id, expires_at, user_agent) values (${sha256(token)}, ${profileId}, ${expires}, ${ua})`;
  await sql`delete from sessions where expires_at < now()`;
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, secure, sameSite: "lax", path: "/", expires,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await sql`delete from sessions where id = ${sha256(token)}`;
  jar.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const rows = await sql<CurrentUser[]>`
    select p.id, p.email::text as email, p.full_name, p.role
    from sessions s join profiles p on p.id = s.profile_id
    where s.id = ${sha256(token)} and s.expires_at > now() and p.is_active`;
  return rows[0] ?? null;
});

/** À appeler en tête de chaque page et de chaque action serveur d'administration. */
export async function requireUser(role?: Role): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/connexion");
  if (role === "admin" && user.role !== "admin") redirect("/admin?erreur=droits");
  return user;
}

export type LoginResult = { ok: true } | { ok: false; error: string };

export async function attemptLogin(email: string, password: string): Promise<LoginResult> {
  const generic = "Adresse e-mail ou mot de passe incorrect.";
  const rows = await sql<{ id: string; password_hash: string; is_active: boolean; failed_logins: number; locked_until: Date | null }[]>`
    select id, password_hash, is_active, failed_logins, locked_until from profiles where email = ${email.trim().toLowerCase()}`;
  const p = rows[0];
  if (!p) { await bcrypt.compare(password, dummyHash()); return { ok: false, error: generic }; } // temps constant
  if (p.locked_until && p.locked_until > new Date())
    return { ok: false, error: `Trop de tentatives. Réessayez après ${p.locked_until.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Tunis" })}.` };
  const valid = await bcrypt.compare(password, p.password_hash);
  if (!valid || !p.is_active) {
    const failed = p.failed_logins + 1;
    const lock = failed >= MAX_FAILED ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null;
    await sql`update profiles set failed_logins = ${lock ? 0 : failed}, locked_until = ${lock} where id = ${p.id}`;
    return { ok: false, error: generic };
  }
  await sql`update profiles set failed_logins = 0, locked_until = null, last_login_at = now() where id = ${p.id}`;
  await createSession(p.id);
  return { ok: true };
}

/** Crée un jeton de réinitialisation (valable 1 h). Retourne le jeton brut à envoyer par e-mail. */
export async function createResetToken(profileId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await sql`delete from password_reset_tokens where profile_id = ${profileId} or expires_at < now()`;
  await sql`insert into password_reset_tokens (token_hash, profile_id, expires_at)
            values (${sha256(token)}, ${profileId}, now() + interval '1 hour')`;
  return token;
}

export async function consumeResetToken(token: string, newPassword: string): Promise<string | null> {
  const weak = validatePasswordStrength(newPassword);
  if (weak) return weak;
  const hash = await hashPassword(newPassword);
  const rows = await sql<{ profile_id: string }[]>`
    update password_reset_tokens set used_at = now()
    where token_hash = ${sha256(token)} and used_at is null and expires_at > now()
    returning profile_id`;
  if (!rows[0]) return "Ce lien est invalide ou a expiré. Faites une nouvelle demande.";
  await sql`update profiles set password_hash = ${hash}, failed_logins = 0, locked_until = null where id = ${rows[0].profile_id}`;
  await sql`delete from sessions where profile_id = ${rows[0].profile_id}`;
  return null;
}
