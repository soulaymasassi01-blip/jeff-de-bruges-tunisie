import Image from "next/image";
import Link from "next/link";
import { ImageOff, Plus } from "lucide-react";
import { Submit } from "@/components/admin/client";
import { Badge, btnGhost, btnPrimary, Empty, Flash, input, PageHead } from "@/components/admin/ui";
import { PRODUCT_STATUS } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { formatPrice } from "@/lib/money";
import { mediaUrl } from "@/lib/storage";
import { normalize } from "@/lib/text";
import { bulkProducts } from "../../actions/products";

export const metadata = { title: "Produits" };

type SP = { q?: string; statut?: string; collection?: string; categorie?: string; photo?: string; ok?: string; erreur?: string };

export default async function ProductsAdmin({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const [rows, cols, cats] = await Promise.all([
    sql<{ id: string; name: string; slug: string; status: string; is_featured: boolean; updated_at: Date; pmin: number | null; pmax: number | null; nv: number;
      img: { storage: string; path: string } | null; cols: string[]; colslugs: string[]; catslugs: string[] }[]>`
      select p.id, p.name, p.slug, p.status, p.is_featured, p.updated_at,
        (select min(price_millimes) from product_variants v where v.product_id = p.id) as pmin,
        (select max(price_millimes) from product_variants v where v.product_id = p.id) as pmax,
        (select count(*)::int from product_variants v where v.product_id = p.id) as nv,
        (select json_build_object('storage', m.storage, 'path', m.path) from product_images pi join media m on m.id = pi.media_id where pi.product_id = p.id order by pi.sort_order limit 1) as img,
        coalesce((select array_agg(c.name order by c.sort_order) from product_collections pc join collections c on c.id = pc.collection_id where pc.product_id = p.id), '{}') as cols,
        coalesce((select array_agg(c.slug) from product_collections pc join collections c on c.id = pc.collection_id where pc.product_id = p.id), '{}') as colslugs,
        coalesce((select array_agg(c.slug) || array_agg(pa.slug) from product_categories pc join categories c on c.id = pc.category_id left join categories pa on pa.id = c.parent_id where pc.product_id = p.id), '{}') as catslugs
      from products p order by p.sort_order, p.name`,
    sql<{ slug: string; name: string }[]>`select slug, name from collections order by sort_order`,
    sql<{ slug: string; name: string }[]>`select slug, name from categories order by sort_order`,
  ]);
  const q = normalize(sp.q ?? "");
  const list = rows.filter((r) =>
    (!q || normalize(`${r.name} ${r.slug} ${r.cols.join(" ")}`).includes(q)) &&
    (!sp.statut || r.status === sp.statut) &&
    (sp.statut || r.status !== "archived" || false) &&
    (!sp.collection || r.colslugs.includes(sp.collection)) &&
    (!sp.categorie || r.catslugs.includes(sp.categorie)) &&
    (sp.photo !== "sans" || !r.img));
  const back = `/admin/produits?${new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && !["ok", "erreur"].includes(k)) as [string, string][])}`;
  const count = (s: string) => rows.filter((r) => r.status === s).length;

  return (
    <>
      <PageHead title="Produits" intro="Créez, modifiez et publiez les produits du catalogue. Les produits archivés sont masqués du site et de cette liste par défaut."
        actions={<Link href="/admin/produits/nouveau" className={btnPrimary}><Plus aria-hidden className="h-4 w-4" /> Nouveau produit</Link>} />
      <Flash ok={sp.ok === "supprime" ? "Produit supprimé." : sp.ok} error={sp.erreur} />
      <nav aria-label="Statut" className="mb-4 flex flex-wrap gap-2 text-sm">
        {[["", `Actifs (${rows.length - count("archived")})`], ["published", `Publiés (${count("published")})`], ["draft", `Brouillons (${count("draft")})`], ["archived", `Archivés (${count("archived")})`]].map(([k, l]) => (
          <Link key={k} href={`/admin/produits${k ? `?statut=${k}` : ""}`} aria-current={(sp.statut ?? "") === k ? "page" : undefined}
            className={`border px-3 py-1.5 ${(sp.statut ?? "") === k ? "border-chocolate bg-chocolate text-cream" : "border-sand-dark bg-white hover:border-chocolate"}`}>{l}</Link>
        ))}
      </nav>
      <form className="mb-5 grid gap-3 border border-sand bg-white p-4 md:grid-cols-[2fr_1fr_1fr_auto_auto]" role="search">
        {sp.statut && <input type="hidden" name="statut" value={sp.statut} />}
        <label className="sr-only" htmlFor="pq">Rechercher</label>
        <input id="pq" name="q" defaultValue={sp.q} placeholder="Rechercher un produit…" className={input} />
        <label className="sr-only" htmlFor="pc">Collection</label>
        <select id="pc" name="collection" defaultValue={sp.collection ?? ""} className={input}><option value="">Toutes les collections</option>{cols.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
        <label className="sr-only" htmlFor="pk">Catégorie</label>
        <select id="pk" name="categorie" defaultValue={sp.categorie ?? ""} className={input}><option value="">Toutes les catégories</option>{cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="photo" value="sans" defaultChecked={sp.photo === "sans"} /> Sans photo</label>
        <button className={btnGhost}>Filtrer</button>
      </form>

      {list.length === 0 ? <Empty>Aucun produit ne correspond. <Link href="/admin/produits" className="text-teal-ink underline">Réinitialiser les filtres</Link></Empty> : (
        <form action={bulkProducts}>
          <input type="hidden" name="back" value={back} />
          <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
            <label htmlFor="op" className="text-muted">Pour la sélection :</label>
            <select id="op" name="op" className={`${input} !w-auto`} defaultValue="">
              <option value="" disabled>Choisir une action…</option>
              <option value="publish">Publier</option><option value="draft">Passer en brouillon</option><option value="archive">Archiver (masquer)</option>
              <option value="feature">Mettre en avant</option><option value="unfeature">Retirer de la mise en avant</option>
              {user.role === "admin" && <option value="delete">Supprimer définitivement</option>}
            </select>
            <Submit variant="ghost">Appliquer</Submit>
            <span className="text-muted">{list.length} produit(s)</span>
          </div>
          <div className="overflow-x-auto border border-sand bg-white">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-cream text-xs uppercase tracking-[0.1em] text-muted">
                <tr><th className="w-10 p-3"><span className="sr-only">Sélection</span></th><th className="p-3">Produit</th><th className="p-3">Collection</th><th className="p-3">Prix</th><th className="p-3">Statut</th><th className="p-3">Modifié</th></tr>
              </thead>
              <tbody className="divide-y divide-sand">
                {list.map((r) => (
                  <tr key={r.id} className="hover:bg-paper">
                    <td className="p-3"><input type="checkbox" name="ids" value={r.id} aria-label={`Sélectionner ${r.name}`} className="h-4 w-4" /></td>
                    <td className="p-3">
                      <Link href={`/admin/produits/${r.id}`} className="flex items-center gap-3 font-medium text-chocolate hover:underline">
                        <span className="relative h-11 w-11 shrink-0 overflow-hidden bg-cream">
                          {r.img ? <Image src={mediaUrl(r.img)} alt="" fill sizes="44px" className="object-cover" /> : <ImageOff aria-label="Sans photo" className="m-auto mt-3 h-4 w-4 text-muted" />}
                        </span>
                        <span>{r.name}{r.is_featured && <span className="ml-2 text-xs font-normal text-copper">★ mis en avant</span>}</span>
                      </Link>
                    </td>
                    <td className="p-3 text-muted">{r.cols.join(", ") || "—"}</td>
                    <td className="p-3 tabular-nums">{r.nv === 0 ? <span className="text-[#9b2c1f]">Aucun format</span> : r.pmin === r.pmax ? formatPrice(r.pmin) : `${formatPrice(r.pmin)} – ${formatPrice(r.pmax)}`}<span className="block text-xs text-muted">{r.nv} format(s)</span></td>
                    <td className="p-3"><Badge tone={r.status === "published" ? "green" : r.status === "draft" ? "amber" : "gray"}>{PRODUCT_STATUS[r.status]}</Badge></td>
                    <td className="p-3 text-xs text-muted">{r.updated_at.toLocaleDateString("fr-FR", { timeZone: "Africa/Tunis" })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </form>
      )}
    </>
  );
}
