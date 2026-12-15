import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";

export const metadata: Metadata = { title: { default: "Administration", template: "%s — Administration Jeff de Bruges Tunisie" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [c] = await sql<{ q: number; m: number }[]>`
    select (select count(*)::int from quote_requests where status = 'nouveau') as q,
           (select count(*)::int from contact_messages where status = 'nouveau') as m`;
  return (
    <div className="min-h-screen bg-[#f4efe8] text-ink lg:grid lg:grid-cols-[250px_1fr]">
      <AdminNav user={user} newRequests={c.q + c.m} />
      <main id="contenu" className="min-w-0 px-4 py-8 sm:px-8 lg:px-10">{children}</main>
    </div>
  );
}
