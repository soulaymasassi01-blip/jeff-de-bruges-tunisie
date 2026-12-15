import "server-only";
import postgres from "postgres";

/**
 * Connexion PostgreSQL côté serveur uniquement (jamais exposée au navigateur).
 * En production (Supabase) : utiliser l'URL du « Session pooler » (port 5432).
 * Si le port 6543 (pooler transactionnel) est utilisé, les requêtes préparées sont désactivées.
 */
declare global {
  var __jdbSql: postgres.Sql | undefined;
}

function create() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL n'est pas défini. Voir .env.example.");
  const isPooler = /:6543\//.test(url);
  return postgres(url, {
    max: Number(process.env.DATABASE_POOL_MAX ?? 5),
    idle_timeout: 20,
    prepare: !isPooler, // le pooler transactionnel de Supabase ne gère pas les requêtes préparées
    ssl: /localhost|127\.0\.0\.1/.test(url) ? false : "require",
    onnotice: () => {},
    transform: { undefined: null },
  });
}

export const sql: postgres.Sql = globalThis.__jdbSql ?? create();
if (process.env.NODE_ENV !== "production") globalThis.__jdbSql = sql;
