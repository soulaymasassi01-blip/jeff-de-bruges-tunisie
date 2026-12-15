/**
 * Applique les migrations SQL de db/migrations dans l'ordre, une seule fois chacune.
 * Usage : npm run db:migrate   (lit DATABASE_URL)
 */
import postgres from "postgres";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadEnv } from "./load-env";

loadEnv();
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL manquant (voir .env.example)");

const sql = postgres(url, { max: 1, onnotice: () => {} });

async function main() {
  await sql`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
  const dir = join(process.cwd(), "db", "migrations");
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  const done = new Set((await sql<{ name: string }[]>`select name from schema_migrations`).map((r) => r.name));
  for (const file of files) {
    if (done.has(file)) { console.log(`= ${file} (déjà appliquée)`); continue; }
    const body = readFileSync(join(dir, file), "utf8");
    await sql.begin(async (tx) => {
      await tx.unsafe(body);
      await tx`insert into schema_migrations(name) values (${file})`;
    });
    console.log(`+ ${file}`);
  }
  await sql.end();
}
main().catch(async (e) => { console.error(e); await sql.end(); process.exit(1); });
