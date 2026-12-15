import { serverSecret } from "./secret";
import "server-only";
import { headers } from "next/headers";
import { sha256 } from "./auth";
import { sql } from "./db";

export async function clientFingerprint(): Promise<string> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "inconnu";
  // On ne stocke jamais l'IP en clair : empreinte salée.
  return sha256(`${serverSecret()}:${ip}`).slice(0, 32);
}

/** Retourne true si l'action est autorisée (fenêtre glissante simple). */
export async function rateLimit(action: string, limit: number, windowSeconds: number): Promise<boolean> {
  const key = `${action}:${await clientFingerprint()}`;
  const rows = await sql<{ hits: number }[]>`
    insert into rate_limits (key, window_start, hits) values (${key}, now(), 1)
    on conflict (key) do update set
      hits = case when rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}) then 1 else rate_limits.hits + 1 end,
      window_start = case when rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}) then now() else rate_limits.window_start end
    returning hits`;
  return rows[0].hits <= limit;
}
