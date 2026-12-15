import postgres from "postgres";
import { loadEnv } from "../../scripts/load-env";
import type { Page } from "@playwright/test";

loadEnv();
export const sql = postgres(process.env.DATABASE_URL!, { max: 2, prepare: false, idle_timeout: 5, onnotice: () => {} });

/** Comptes créés par global-setup (données de test locales uniquement). */
export const ADMIN = { email: "e2e-admin@exemple.test", password: "E2e-Admin-Test-2026" };
export const EDITOR = { email: "e2e-editeur@exemple.test", password: "E2e-Editeur-Test-2026" };
export const MARK = "E2E-TEST";

export async function login(page: Page, who = ADMIN) {
  // Les tests se connectent souvent : on remet à zéro la limite anti-force brute (base de test locale uniquement).
  await sql`delete from rate_limits where key like 'login:%'`;
  await page.goto("/admin/connexion");
  await page.getByLabel("Adresse e-mail").fill(who.email);
  await page.getByLabel("Mot de passe").fill(who.password);
  await Promise.all([page.waitForURL(/\/admin$/), page.getByRole("button", { name: /se connecter/i }).click()]);
}
