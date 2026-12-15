import Image from "next/image";
import Link from "next/link";
import { FileText } from "lucide-react";
import { DropUpload } from "@/components/admin/MediaTools";
import { Badge, btnGhost, Card, Empty, Flash, input, PageHead } from "@/components/admin/ui";
import { RIGHTS } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { mediaUrl } from "@/lib/storage";
import { normalize } from "@/lib/text";
import { uploadMany } from "../../actions/media";

export const metadata = { title: "Médiathèque" };
type SP = { q?: string; dossier?: string; droits?: string; ok?: string; page?: string };

export default async function MediaLibrary({ searchParams }: { searchParams: Promise<SP> }) {
  await requireUser();
  const sp = await searchParams;
  const rows = await sql<{ id: string; storage: string; path: string; filename: string; mime_type: string; alt: string; folder: string; rights_status: string; source: string; width: number | null; height: number | null; size_bytes: number | null }[]>`
    select id, storage, path, filename, mime_type, alt, folder, rights_status, source, width, height, size_bytes from media order by created_at desc, filename`;
  const folders = [...new Set(rows.map((r) => r.folder))].sort();
  const q = normalize(sp.q ?? "");
  const list = rows.filter((r) => (!q || normalize(`${r.alt} ${r.filename} ${r.source}`).includes(q)) && (!sp.dossier || r.folder === sp.dossier) && (!sp.droits || r.rights_status === sp.droits));
  const page = Math.max(1, Number(sp.page) || 1), per = 60, shown = list.slice((page - 1) * per, page * per), pages = Math.ceil(list.length / per);
  const qs = (p: number) => `/admin/medias?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.dossier ? { dossier: sp.dossier } : {}), ...(sp.droits ? { droits: sp.droits } : {}), page: String(p) })}`;
  return (
    <>
      <PageHead title="Médiathèque" intro="Toutes les images et documents du site. Une image dont les droits sont « refusés » est automatiquement masquée du site public." />
      <Flash ok={sp.ok === "supprime" ? "Média supprimé." : undefined} />
      <Card title="Ajouter des fichiers" className="mb-6"><DropUpload action={uploadMany} /></Card>
      <form className="mb-5 grid gap-3 border border-sand bg-white p-4 md:grid-cols-[2fr_1fr_1fr_auto]" role="search">
        <label className="sr-only" htmlFor="mq">Rechercher</label>
        <input id="mq" name="q" defaultValue={sp.q} className={input} placeholder="Texte alternatif, nom de fichier, provenance…" />
        <label className="sr-only" htmlFor="md">Dossier</label>
        <select id="md" name="dossier" defaultValue={sp.dossier ?? ""} className={input}><option value="">Tous les dossiers</option>{folders.map((f) => <option key={f}>{f}</option>)}</select>
        <label className="sr-only" htmlFor="mr">Droits</label>
        <select id="mr" name="droits" defaultValue={sp.droits ?? ""} className={input}><option value="">Tous les droits</option>{Object.entries(RIGHTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <button className={btnGhost}>Filtrer</button>
      </form>
      <p className="mb-3 text-sm text-muted">{list.length} média(s)</p>
      {!shown.length ? <Empty>Aucun média ne correspond.</Empty> : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {shown.map((m) => (
            <li key={m.id}>
              <Link href={`/admin/medias/${m.id}`} className="flex h-full flex-col gap-1.5 border border-sand bg-white p-2 hover:border-chocolate">
                <span className="relative aspect-square overflow-hidden bg-cream">
                  {m.mime_type.startsWith("image/") ? <Image src={mediaUrl(m)} alt="" fill sizes="180px" className="object-cover" /> : <FileText aria-hidden className="m-auto mt-10 h-10 w-10 text-muted" />}
                </span>
                <span className="line-clamp-2 text-xs text-ink">{m.alt || <em className="text-[#9b2c1f]">Texte alternatif manquant</em>}</span>
                <span className="flex flex-wrap gap-1"><Badge tone={m.rights_status === "valide" ? "green" : m.rights_status === "refuse" ? "red" : "amber"}>{RIGHTS[m.rights_status]}</Badge><Badge>{m.folder}</Badge></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex flex-wrap gap-2 text-sm">
          {Array.from({ length: pages }, (_, i) => i + 1).map((p) => <Link key={p} href={qs(p)} aria-current={p === page ? "page" : undefined} className={`border px-3 py-1 ${p === page ? "border-chocolate bg-chocolate text-cream" : "border-sand-dark bg-white"}`}>{p}</Link>)}
        </nav>
      )}
    </>
  );
}
