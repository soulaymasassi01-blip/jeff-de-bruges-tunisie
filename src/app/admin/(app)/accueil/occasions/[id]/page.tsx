import { notFound } from "next/navigation";
import { ActionForm, ConfirmAction, F, MediaPicker, Submit } from "@/components/admin/client";
import { Card, input, PageHead } from "@/components/admin/ui";
import { uuidOrNull } from "@/lib/admin";
import { pickerMedia } from "@/lib/admin-data";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { deleteOccasion, saveOccasion } from "../../../../actions/content";
import { uploadInline } from "../../../../actions/media";

export const metadata = { title: "Occasion" };

export default async function OccasionEdit({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const raw = (await params).id, isNew = raw === "nouveau", id = isNew ? null : uuidOrNull(raw);
  if (!isNew && !id) notFound();
  const [rows, media] = await Promise.all([
    id ? sql<{ id: string; name: string; slug: string; description: string; href: string; media_id: string | null; sort_order: number; is_published: boolean }[]>`select * from occasions where id = ${id}` : Promise.resolve([]),
    pickerMedia(),
  ]);
  const o = rows[0];
  if (!isNew && !o) notFound();
  return (
    <>
      <PageHead title={o?.name ?? "Nouvelle occasion"} back={{ href: "/admin/accueil#occasions", label: "Page d’accueil" }}
        actions={o && <ConfirmAction action={deleteOccasion} fields={{ id: o.id }} label="Supprimer" title={`Supprimer « ${o.name} » ?`} body="L’occasion disparaîtra de la page d’accueil et de la page Idées cadeaux." confirmLabel="Supprimer" />} />
      <ActionForm action={saveOccasion.bind(null, id)} className="grid max-w-5xl gap-6 lg:grid-cols-[1fr_300px]">
        <Card>
          <div className="flex flex-col gap-4">
            <F label="Nom" name="name" required><input className={input} defaultValue={o?.name} required /></F>
            <F label="Description courte" name="description"><textarea rows={3} className={input} defaultValue={o?.description} /></F>
            <F label="Lien" name="href" hint="Ex. /catalogue?collection=noel ou /idees-cadeaux?occasion=… — vide : page Idées cadeaux filtrée sur cette occasion."><input className={input} defaultValue={o?.href} /></F>
            <F label="Adresse (slug)" name="slug" hint="Laissez vide pour la générer automatiquement."><input className={input} defaultValue={o?.slug} /></F>
          </div>
        </Card>
        <Card>
          <div className="flex flex-col gap-4">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_published" defaultChecked={o?.is_published ?? true} className="h-4 w-4" /> Publiée</label>
            <F label="Ordre" name="sort_order"><input type="number" className={input} defaultValue={o?.sort_order ?? 0} /></F>
            <MediaPicker name="media_id" label="Image" media={media} value={o?.media_id} upload={uploadInline} />
            <Submit className="w-full">{isNew ? "Créer" : "Enregistrer"}</Submit>
          </div>
        </Card>
      </ActionForm>
    </>
  );
}
