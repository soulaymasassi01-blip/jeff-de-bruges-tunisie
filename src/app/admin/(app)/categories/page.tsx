import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, btnPrimary, Flash, PageHead } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";

export const metadata = { title: "Catégories" };

export default async function CategoriesAdmin({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requireUser();
  const { ok } = await searchParams;
  const rows = await sql<{ id: string; name: string; slug: string; parent_id: string | null; is_published: boolean; sort_order: number; n: number }[]>`
    select c.id, c.name, c.slug, c.parent_id, c.is_published, c.sort_order,
      (select count(*)::int from product_categories pc where pc.category_id = c.id) as n
    from categories c order by c.sort_order, c.name`;
  const roots = rows.filter((r) => !r.parent_id);
  return (
    <>
      <PageHead title="Catégories" intro="Les catégories structurent le menu « Nos chocolats » et les filtres du catalogue (deux niveaux : catégorie et sous-catégorie)."
        actions={<Link href="/admin/categories/nouveau" className={btnPrimary}><Plus aria-hidden className="h-4 w-4" /> Nouvelle catégorie</Link>} />
      <Flash ok={ok === "supprimee" ? "Catégorie supprimée." : undefined} />
      <div className="flex flex-col gap-4">
        {roots.map((r) => (
          <section key={r.id} className="border border-sand bg-white">
            <Link href={`/admin/categories/${r.id}`} className="flex items-center gap-3 border-b border-sand bg-cream px-5 py-3 hover:underline">
              <span className="flex-1 font-display text-lg text-chocolate">{r.name}</span>
              {!r.is_published && <Badge tone="amber">Masquée</Badge>}<span className="text-xs text-muted">/{r.slug} · ordre {r.sort_order}</span>
            </Link>
            <ul className="divide-y divide-sand">
              {rows.filter((c) => c.parent_id === r.id).map((c) => (
                <li key={c.id}><Link href={`/admin/categories/${c.id}`} className="flex items-center gap-3 px-5 py-2.5 pl-10 text-sm hover:bg-paper">
                  <span className="flex-1">{c.name}</span>{!c.is_published && <Badge tone="amber">Masquée</Badge>}<span className="text-xs text-muted">{c.n} produit(s) · ordre {c.sort_order}</span>
                </Link></li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
