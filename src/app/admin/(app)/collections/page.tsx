import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, btnPrimary, Flash, PageHead } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { mediaUrl } from "@/lib/storage";
import { theme } from "@/lib/themes";

export const metadata = { title: "Collections" };
const KIND: Record<string, string> = { permanente: "Permanente", artisanale: "Artisanale (d’exception)", saisonniere: "Saisonnière" };

export default async function CollectionsAdmin({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requireUser();
  const { ok } = await searchParams;
  const rows = await sql<{ id: string; name: string; kind: string; theme: string; is_published: boolean; is_featured: boolean; starts_on: Date | null; ends_on: Date | null; n: number; cover: { storage: string; path: string } | null }[]>`
    select c.id, c.name, c.kind, c.theme, c.is_published, c.is_featured, c.starts_on, c.ends_on,
      (select count(*)::int from product_collections pc where pc.collection_id = c.id) as n,
      (select json_build_object('storage', m.storage, 'path', m.path) from media m where m.id = c.cover_media_id) as cover
    from collections c order by c.sort_order, c.name`;
  return (
    <>
      <PageHead title="Collections" intro="Collections permanentes, artisanales et saisonnières. Une collection saisonnière n’apparaît sur le site qu’entre ses dates de début et de fin."
        actions={<Link href="/admin/collections/nouveau" className={btnPrimary}><Plus aria-hidden className="h-4 w-4" /> Nouvelle collection</Link>} />
      <Flash ok={ok === "supprimee" ? "Collection supprimée." : undefined} />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((c) => (
          <li key={c.id}>
            <Link href={`/admin/collections/${c.id}`} className="flex h-full gap-4 border border-sand bg-white p-3 hover:border-chocolate">
              <span className="relative h-20 w-20 shrink-0 overflow-hidden" style={{ backgroundColor: theme(c.theme).bg }}>{c.cover && <Image src={mediaUrl(c.cover)} alt="" fill sizes="80px" className="object-cover" />}</span>
              <span className="flex flex-col gap-1">
                <span className="font-display text-lg text-chocolate">{c.name}</span>
                <span className="text-xs text-muted">{KIND[c.kind]} · {c.n} produit(s)</span>
                <span className="flex flex-wrap gap-1">{!c.is_published && <Badge tone="amber">Masquée</Badge>}{c.is_featured && <Badge tone="blue">Mise en avant</Badge>}
                  {(c.starts_on || c.ends_on) && <Badge>{c.starts_on?.toLocaleDateString("fr-FR") ?? "…"} → {c.ends_on?.toLocaleDateString("fr-FR") ?? "…"}</Badge>}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
