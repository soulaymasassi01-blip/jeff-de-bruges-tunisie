import Image from "next/image";
import { notFound } from "next/navigation";
import { ActionForm, ConfirmAction, F, Submit } from "@/components/admin/client";
import { Cropper } from "@/components/admin/MediaTools";
import { Card, dateFr, Flash, input, PageHead } from "@/components/admin/ui";
import { RIGHTS, uuidOrNull } from "@/lib/admin";
import { mediaUsage } from "@/lib/admin-data";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { mediaUrl } from "@/lib/storage";
import { cropMedia, deleteMedia, replaceMedia, updateMedia } from "../../../actions/media";

export const metadata = { title: "Média" };

export default async function MediaDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erreur?: string }> }) {
  await requireUser();
  const id = uuidOrNull((await params).id);
  if (!id) notFound();
  const { erreur } = await searchParams;
  const [m] = await sql<{ id: string; storage: string; path: string; filename: string; mime_type: string; alt: string; folder: string; rights_status: string; source: string; source_page: number | null; notes: string; width: number | null; height: number | null; size_bytes: number | null; created_at: Date; updated_at: Date }[]>`select * from media where id = ${id}`;
  if (!m) notFound();
  const used = await mediaUsage(id);
  const url = mediaUrl(m);
  const isImg = m.mime_type.startsWith("image/");
  return (
    <>
      <PageHead title={m.filename} back={{ href: "/admin/medias", label: "Médiathèque" }}
        actions={<ConfirmAction action={deleteMedia} fields={{ id }} label="Supprimer" title={`Supprimer « ${m.filename} » ?`}
          body={used.length ? `Ce média est utilisé (${used.join(", ")}) : la suppression sera refusée tant qu’il est utilisé.` : "Le fichier sera supprimé définitivement."} confirmLabel="Supprimer" />} />
      <Flash error={erreur} />
      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col gap-6">
          <Card>
            {isImg ? <div className="relative w-full bg-cream" style={{ aspectRatio: `${m.width ?? 4} / ${m.height ?? 3}` }}><Image src={url} alt={m.alt} fill sizes="700px" className="object-contain" /></div>
              : <a href={url} target="_blank" rel="noopener noreferrer" className="text-teal-ink underline">Ouvrir le document</a>}
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs text-muted">
              <dt>Format</dt><dd>{m.mime_type}{m.width ? ` · ${m.width} × ${m.height} px` : ""}{m.size_bytes ? ` · ${Math.max(1, Math.round(m.size_bytes / 1024))} Ko` : ""}</dd>
              <dt>Adresse</dt><dd className="break-all">{url}</dd>
              <dt>Ajouté</dt><dd>{dateFr(m.created_at)} · modifié {dateFr(m.updated_at)}</dd>
              {m.source_page && <><dt>Source</dt><dd>Catalogue, page {m.source_page}</dd></>}
            </dl>
          </Card>
          {isImg && m.width && m.height && <Card title="Recadrer"><Cropper url={url} width={m.width} height={m.height} action={cropMedia.bind(null, id)} /></Card>}
        </div>
        <div className="flex flex-col gap-6">
          <Card title="Informations">
            <ActionForm action={updateMedia.bind(null, id)} className="flex flex-col gap-4">
              <F label="Texte alternatif (accessibilité et référencement)" name="alt" hint="Décrivez l’image en une phrase : ce que l’on voit, pas « image de… »."><textarea rows={2} className={input} defaultValue={m.alt} /></F>
              <F label="Droits d’utilisation" name="rights_status"><select className={input} defaultValue={m.rights_status}>{Object.entries(RIGHTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></F>
              <F label="Provenance" name="source"><input className={input} defaultValue={m.source} /></F>
              <F label="Dossier" name="folder"><select className={input} defaultValue={m.folder}>{["general", "produits", "collections", "accueil", "boutiques", "instagram", "chocolats", "documents", "catalogue"].map((f) => <option key={f}>{f}</option>)}</select></F>
              <F label="Notes internes" name="notes"><textarea rows={3} className={input} defaultValue={m.notes} /></F>
              <Submit>Enregistrer</Submit>
            </ActionForm>
          </Card>
          <Card title="Remplacer le fichier">
            <ActionForm action={replaceMedia.bind(null, id)} className="flex flex-col gap-3" resetOnSuccess>
              <p className="text-xs text-muted">Le nouveau fichier remplace l’ancien partout où il est utilisé (produits, pages…).</p>
              <input type="file" name="file" accept={isImg ? "image/jpeg,image/png,image/webp,image/avif" : "application/pdf"} className="text-sm" required aria-label="Fichier de remplacement" />
              <Submit variant="ghost">Remplacer</Submit>
            </ActionForm>
          </Card>
          <Card title={`Utilisation (${used.length})`}>
            {used.length ? <ul className="list-disc pl-5 text-sm">{used.map((u, i) => <li key={i}>{u}</li>)}</ul> : <p className="text-sm text-muted">Ce média n’est utilisé nulle part.</p>}
          </Card>
        </div>
      </div>
      <p className="mt-6 text-xs text-muted">Statut actuel des droits : {RIGHTS[m.rights_status]}.</p>
    </>
  );
}
