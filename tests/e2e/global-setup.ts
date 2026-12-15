import bcrypt from "bcryptjs";
import { ADMIN, EDITOR, MARK, sql } from "./helpers";

export default async function globalSetup() {
  for (const [u, role] of [[ADMIN, "admin"], [EDITOR, "editor"]] as const) {
    const hash = await bcrypt.hash(u.password, 10);
    await sql`insert into profiles (email, full_name, role, password_hash) values (${u.email}, ${`Test ${role}`}, ${role}, ${hash})
      on conflict (email) do update set password_hash = excluded.password_hash, role = excluded.role, is_active = true, failed_logins = 0, locked_until = null`;
  }
  // Données laissées par une exécution précédente et compteurs anti-spam locaux
  await sql`delete from quote_requests where company like ${MARK + "%"}`;
  await sql`delete from contact_messages where full_name like ${MARK + "%"}`;
  await sql`delete from rate_limits`;
  await sql.end();
}
