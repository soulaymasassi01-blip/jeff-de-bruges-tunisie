import { Card, dateFr } from "@/components/admin/ui";
import { sql } from "@/lib/db";

export async function RequestHistory({ entity, id }: { entity: string; id: string }) {
  const rows = await sql<{ id: string; actor_email: string; summary: string; created_at: Date }[]>`
    select id::text, actor_email, summary, created_at from audit_logs where entity = ${entity} and entity_id = ${id} order by created_at desc limit 50`;
  if (!rows.length) return null;
  return (
    <Card title="Historique">
      <ul className="flex flex-col gap-2 text-sm">{rows.map((r) => <li key={r.id}><span className="text-muted">{dateFr(r.created_at)} · {r.actor_email}</span> — {r.summary}</li>)}</ul>
    </Card>
  );
}
