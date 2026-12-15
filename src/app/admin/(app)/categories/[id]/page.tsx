import { notFound } from "next/navigation";
import { ActionForm, ConfirmAction, F, MediaPicker, Submit } from "@/components/admin/client";
import { Card, Flash, input, PageHead } from "@/components/admin/ui";
import { uuidOrNull } from "@/lib/admin";
import { pickerMedia } from "@/lib/admin-data";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { uploadInline } from "../../../actions/media";
import { deleteCategory, saveCategory } from "../../../actions/taxonomy";

export const metadata = { title: "Catégorie" };

export default async function CategoryEdit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  await requireUser();
  const raw = (await params).id, isNew = raw === "nouveau", id = isNew ? null : uuidOrNull(raw);
  if (!isNew && !id) notFound();
  const { ok, erreur } = await searchParams;
  const [rows, media, parents] = await Promise.all([
    id ? sql<{ id: string; name: string; slug: string; description: string; parent_id: string | null; cover_media_id: string | null; sort_order: number; is_published: boolean }[]>`select * from categories where id = ${id}` : Promise.resolve([]),
    pickerMedia(),
    sql<{ id: string; name: string }[]>`select id, name from categories where parent_id is null and id is distinct from ${id} order by sort_order`,
  ]);
  const c = rows[0];
  if (!isNew && !c) notFound();
  return (
    <>
      <PageHead title={c?.name ?? "Nouvelle catégorie"} back={{ href: "/admin/categories", label: "Catégories" }}
        actions={c && <ConfirmAction action={deleteCategory} fields={{ id: c.id }} label="Supprimer" title={`Supprimer « ${c.name} » ?`}
          body="La suppression n’est possible que si la catégorie ne contient ni produit ni sous-catégorie. Pour la retirer du site sans rien perdre, décochez plutôt « Publiée »." confirmLabel="Supprimer" />} />
      <Flash ok={ok ? "Catégorie créée." : undefined} error={erreur} />
      <ActionForm action={saveCategory.bind(null, id)} className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <div className="flex flex-col gap-4">
            <F label="Nom" name="name" required><input className={input} defaultValue={c?.name} required /></F>
            <F label="Adresse (slug)" name="slug" hint="Laissez vide pour la générer automatiquement."><input className={input} defaultValue={c?.slug} /></F>
            <F label="Catégorie parente" name="parent_id"><select className={input} defaultValue={c?.parent_id ?? ""}><option value="">— Aucune (catégorie principale) —</option>{parents.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></F>
            <F label="Description" name="description"><textarea rows={4} className={input} defaultValue={c?.description} /></F>
          </div>
        </Card>
        <Card>
          <div className="flex flex-col gap-4">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_published" defaultChecked={c?.is_published ?? true} className="h-4 w-4" /> Publiée (visible sur le site)</label>
            <F label="Ordre" name="sort_order"><input type="number" className={input} defaultValue={c?.sort_order ?? 0} /></F>
            <MediaPicker name="cover_media_id" label="Image de couverture" media={media} value={c?.cover_media_id} upload={uploadInline} />
            <Submit className="w-full">{isNew ? "Créer" : "Enregistrer"}</Submit>
          </div>
        </Card>
      </ActionForm>
    </>
  );
}
