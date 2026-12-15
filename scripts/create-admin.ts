/**
 * Crée (ou réinitialise) un compte d'administration.
 *   npm run admin:create -- --email prenom@exemple.tn --name "Prénom Nom" [--role admin|editor]
 * Le mot de passe est demandé de façon masquée (ou via la variable ADMIN_PASSWORD pour l'automatisation).
 */
import postgres from "postgres";
import bcrypt from "bcryptjs";
import { createInterface } from "node:readline";
import { loadEnv } from "./load-env";

loadEnv();
const arg = (k: string) => { const i = process.argv.indexOf(`--${k}`); return i > -1 ? process.argv[i + 1] : undefined; };
const email = arg("email")?.trim().toLowerCase();
const name = arg("name") ?? "";
const role = arg("role") ?? "admin";
if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { console.error("Usage : --email adresse@exemple.tn [--name \"Nom\"] [--role admin|editor]"); process.exit(1); }
if (!["admin", "editor"].includes(role)) { console.error("Rôle invalide (admin ou editor)"); process.exit(1); }

function ask(q: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const out = rl as unknown as { _writeToOutput: (s: string) => void; output: NodeJS.WriteStream };
    out._writeToOutput = (s: string) => { if (s.includes(q)) out.output.write(s); else out.output.write("*"); };
    rl.question(q, (a) => { rl.close(); process.stdout.write("\n"); resolve(a); });
  });
}

async function main() {
  const password = process.env.ADMIN_PASSWORD ?? await ask("Mot de passe (12 caractères min., lettres et chiffres) : ");
  if (password.length < 12 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) { console.error("Mot de passe trop faible."); process.exit(1); }
  const url = process.env.DATABASE_URL!;
  const sql = postgres(url, { max: 1, prepare: !/:6543\//.test(url), ssl: /localhost|127\.0\.0\.1/.test(url) ? false : "require" });
  const hash = await bcrypt.hash(password, 12);
  await sql`insert into profiles (email, full_name, password_hash, role) values (${email!}, ${name}, ${hash}, ${role})
            on conflict (email) do update set password_hash = excluded.password_hash, role = excluded.role, is_active = true,
              full_name = case when excluded.full_name = '' then profiles.full_name else excluded.full_name end, failed_logins = 0, locked_until = null`;
  await sql`insert into audit_logs (actor_email, action, entity, entity_id, summary) values ('système', 'create', 'profile', ${email!}, ${`Compte ${role} créé/réinitialisé en ligne de commande`})`;
  console.log(`Compte ${role} prêt : ${email}`);
  await sql.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
