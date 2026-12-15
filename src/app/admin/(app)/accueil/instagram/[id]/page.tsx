import { notFound } from "next/navigation";
import { ActionForm, ConfirmAction, F, MediaPicker, Submit } from "@/components/admin/client";
import { Card, input, PageHead } from "@/components/admin/ui";
import { uuidOrNull } from "@/lib/admin";
import { pickerMedia } from "@/lib/admin-data";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { deleteInstagram, saveInstagram } from "../../../../actions/content";
import { uploadInline } from "../../../../actions/media";

export const metadata = { title: "Visuel Instagram" };

export default async function InstagramEdit({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const raw = (await params).id, isNew = raw === "nouveau", id = isNew ? null : uuidOrNull(raw);
  if (!isNew && !id) notFound();
  const [rows, media] = await Promise.all([
    id ? sql<{ id: string; media_id: string; permalink: string; caption: string; sort_order: number; is_published: boolean }[]>`select * from instagram_posts where id = ${id}` : Promise.resolve([]),
    pickerMedia(),
  ]);
  const p = rows[0];
  if (!isNew && !p) notFound();
  return (
    <>
      <PageHead title={isNew ? "Nouveau visuel" : "Visuel de la galerie"} back={{ href: "/admin/accueil#instagram", label: "Page d’accueil" }}
        actions={p && <ConfirmAction action={deleteInstagram} fields={{ id: p.id }} label="Retirer" title="Retirer ce visuel de la galerie ?" body="L’image reste dans la médiathèque." confirmLabel="Retirer" />} />
      <ActionForm action={saveInstagram.bind(null, id)} className="grid max-w-5xl gap-6 lg:grid-cols-[1fr_300px]">
        <Card>
          <div className="flex flex-col gap-4">
            <F label="Lien de la publication" name="permalink" hint="Facultatif. Ex. https://www.instagram.com/p/…"><input className={input} defaultValue={p?.permalink} /></F>
            <F label="Légende (sert aussi de texte alternatif)" name="caption"><textarea rows={3} className={input} defaultValue={p?.caption} /></F>
            <F label="Ordre" name="sort_order"><input type="number" className={input} defaultValue={p?.sort_order ?? 0} /></F>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_published" defaultChecked={p?.is_published ?? true} className="h-4 w-4" /> Affiché</label>
          </div>
        </Card>
        <Card>
          <div className="flex flex-col gap-4">
            <MediaPicker name="media_id" label="Image" media={media} value={p?.media_id} upload={uploadInline} allowEmpty={false} />
            <Submit className="w-full">{isNew ? "Ajouter" : "Enregistrer"}</Submit>
          </div>
        </Card>
      </ActionForm>
    </>
  );
}
