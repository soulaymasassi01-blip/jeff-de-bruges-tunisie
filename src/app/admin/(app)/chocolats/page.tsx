import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, btnPrimary, Flash, PageHead } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { FAMILIES } from "@/lib/catalogue-meta";
import { sql } from "@/lib/db";
import { mediaUrl } from "@/lib/storage";

export const metadata = { title: "Guide des chocolats" };

export default async function RecipesAdmin({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requireUser();
  const { ok } = await searchParams;
  const rows = await sql<{ id: string; name: string; family: string; is_published: boolean; is_seasonal: boolean; allergens: number[]; img: { storage: string; path: string } | null }[]>`
    select r.id, r.name, r.family, r.is_published, r.is_seasonal, r.allergens::int[] as allergens,
      (select json_build_object('storage', m.storage, 'path', m.path) from media m where m.id = r.media_id) as img
    from chocolate_recipes r order by r.family, r.sort_order, r.name`;
  return (
    <>
      <PageHead title="Guide des chocolats" intro="Les chocolats présentés dans le guide de dégustation (page « Nos chocolats »). Ils ne sont pas vendus à l’unité et n’ont pas de prix."
        actions={<Link href="/admin/chocolats/nouveau" className={btnPrimary}><Plus aria-hidden className="h-4 w-4" /> Ajouter un chocolat</Link>} />
      <Flash ok={ok === "supprime" ? "Chocolat retiré du guide." : undefined} />
      {FAMILIES.map((f) => {
        const list = rows.filter((r) => r.family === f.key);
        if (!list.length) return null;
        return (
          <section key={f.key} className="mb-8">
            <h2 className="mb-3 font-display text-xl text-chocolate">{f.name} <span className="text-sm text-muted">({list.length})</span></h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-6">
              {list.map((r) => (
                <li key={r.id}><Link href={`/admin/chocolats/${r.id}`} className="flex flex-col gap-1.5 border border-sand bg-white p-2 hover:border-chocolate">
                  <span className="relative aspect-square bg-white">{r.img && <Image src={mediaUrl(r.img)} alt="" fill sizes="150px" className="object-contain p-2" />}</span>
                  <span className="text-sm text-chocolate">{r.name}</span>
                  <span className="flex flex-wrap gap-1">{!r.is_published && <Badge tone="amber">Masqué</Badge>}{r.is_seasonal && <Badge tone="blue">Saisonnier</Badge>}{!r.allergens.length && <Badge>Allergènes non renseignés</Badge>}</span>
                </Link></li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
