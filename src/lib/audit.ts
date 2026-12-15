import "server-only";
import type postgres from "postgres";
import { sql } from "./db";
import type { CurrentUser } from "./auth";

export async function audit(
  user: CurrentUser | null, action: string, entity: string, entityId: string | null, summary: string, diff?: unknown,
) {
  await sql`insert into audit_logs (profile_id, actor_email, action, entity, entity_id, summary, diff)
            values (${user?.id ?? null}, ${user?.email ?? "système"}, ${action}, ${entity}, ${entityId},
                    ${summary.slice(0, 500)}, ${diff === undefined ? null : sql.json(diff as postgres.JSONValue)})`;
}
