import { notFound } from "next/navigation";
import { ActionForm, ConfirmAction, F, MediaPicker, Submit } from "@/components/admin/client";
import { Card, Flash, input, PageHead } from "@/components/admin/ui";
import { uuidOrNull } from "@/lib/admin";
import { pickerMedia } from "@/lib/admin-data";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { THEMES } from "@/lib/themes";
import { uploadInline } from "../../../actions/media";
import { deleteCollection, saveCollection } from "../../../actions/taxonomy";

export const metadata = { title: "Collection" };
const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

export default async function CollectionEdit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  await requireUser();
  const raw = (await params).id, isNew = raw === "nouveau", id = isNew ? null : uuidOrNull(raw);
  if (!isNew && !id) notFound();
  const { ok, erreur } = await searchParams;
  const [rows, media, products] = await Promise.all([
    id ? sql<{ id: string; name: string; slug: string; tagline: string; description: string; kind: string; theme: string; cover_media_id: string | null; sort_order: number; is_published: boolean; is_featured: boolean; starts_on: Date | null; ends_on: Date | null }[]>`select * from collections where id = ${id}` : Promise.resolve([]),
    pickerMedia(),
    id ? sql<{ id: string; name: string; status: string }[]>`select p.id, p.name, p.status from product_collections pc join products p on p.id = pc.product_id where pc.collection_id = ${id} order by p.sort_order` : Promise.resolve([]),
  ]);
  const c = rows[0];
  if (!isNew && !c) notFound();
  return (
    <>
      <PageHead title={c?.name ?? "Nouvelle collection"} back={{ href: "/admin/collections", label: "Collections" }}
        actions={c && <ConfirmAction action={deleteCollection} fields={{ id: c.id }} label="Supprimer" title={`Supprimer « ${c.name} » ?`}
          body="La suppression n’est possible que si aucun produit n’est rattaché à la collection. Pour la retirer du site, décochez plutôt « Publiée »." confirmLabel="Supprimer" />} />
      <Flash ok={ok ? "Collection créée." : undefined} error={erreur} />
      <ActionForm action={saveCollection.bind(null, id)} className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-6">
          <Card>
            <div className="flex flex-col gap-4">
              <F label="Nom" name="name" required><input className={input} defaultValue={c?.name} required /></F>
              <F label="Accroche" name="tagline"><input className={input} defaultValue={c?.tagline} /></F>
              <F label="Description" name="description"><textarea rows={5} className={input} defaultValue={c?.description} /></F>
              <F label="Adresse (slug)" name="slug" hint="Laissez vide pour la générer automatiquement."><input className={input} defaultValue={c?.slug} /></F>
            </div>
          </Card>
          {c && (
            <Card title={`Produits rattachés (${products.length})`}>
              <p className="mb-3 text-xs text-muted">Pour ajouter ou retirer un produit, cochez la collection dans la fiche du produit.</p>
              <ul className="grid gap-1 text-sm sm:grid-cols-2">{products.map((p) => <li key={p.id}><a href={`/admin/produits/${p.id}`} className="hover:underline">{p.name}</a>{p.status !== "published" && <span className="text-xs text-muted"> ({p.status === "draft" ? "brouillon" : "archivé"})</span>}</li>)}</ul>
            </Card>
          )}
        </div>
        <Card>
          <div className="flex flex-col gap-4">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_published" defaultChecked={c?.is_published ?? true} className="h-4 w-4" /> Publiée</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_featured" defaultChecked={c?.is_featured ?? false} className="h-4 w-4" /> Mise en avant</label>
            <F label="Type" name="kind"><select className={input} defaultValue={c?.kind ?? "permanente"}><option value="permanente">Permanente</option><option value="artisanale">Artisanale (d’exception)</option><option value="saisonniere">Saisonnière</option></select></F>
            <div className="grid grid-cols-2 gap-3">
              <F label="Début" name="starts_on"><input type="date" className={input} defaultValue={iso(c?.starts_on ?? null)} /></F>
              <F label="Fin" name="ends_on"><input type="date" className={input} defaultValue={iso(c?.ends_on ?? null)} /></F>
            </div>
            <F label="Univers de couleurs" name="theme" hint="Couleurs relevées dans le catalogue."><select className={input} defaultValue={c?.theme ?? "chocolat"}>{Object.entries(THEMES).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}</select></F>
            <F label="Ordre" name="sort_order"><input type="number" className={input} defaultValue={c?.sort_order ?? 0} /></F>
            <MediaPicker name="cover_media_id" label="Image de couverture" media={media} value={c?.cover_media_id} upload={uploadInline} />
            <Submit className="w-full">{isNew ? "Créer" : "Enregistrer"}</Submit>
          </div>
        </Card>
      </ActionForm>
    </>
  );
}
