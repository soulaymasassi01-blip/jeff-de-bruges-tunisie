import { notFound } from "next/navigation";
import { ActionForm, ConfirmAction, F, MediaPicker, Submit } from "@/components/admin/client";
import { Card, Flash, input, PageHead } from "@/components/admin/ui";
import { uuidOrNull } from "@/lib/admin";
import { pickerMedia } from "@/lib/admin-data";
import { requireUser } from "@/lib/auth";
import { ALLERGENS, FAMILIES } from "@/lib/catalogue-meta";
import { sql } from "@/lib/db";
import { uploadInline } from "../../../actions/media";
import { deleteRecipe, saveRecipe } from "../../../actions/taxonomy";

export const metadata = { title: "Chocolat du guide" };

export default async function RecipeEdit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> }) {
  await requireUser();
  const raw = (await params).id, isNew = raw === "nouveau", id = isNew ? null : uuidOrNull(raw);
  if (!isNew && !id) notFound();
  const { ok } = await searchParams;
  const [rows, media] = await Promise.all([
    id ? sql<{ id: string; name: string; slug: string; family: string; description: string; allergens: number[]; is_seasonal: boolean; media_id: string | null; source_page: number | null; sort_order: number; is_published: boolean }[]>`
      select id, name, slug, family, description, allergens::int[] as allergens, is_seasonal, media_id, source_page, sort_order, is_published from chocolate_recipes where id = ${id}` : Promise.resolve([]),
    pickerMedia(),
  ]);
  const r = rows[0];
  if (!isNew && !r) notFound();
  return (
    <>
      <PageHead title={r?.name ?? "Nouveau chocolat"} back={{ href: "/admin/chocolats", label: "Guide des chocolats" }}
        actions={r && <ConfirmAction action={deleteRecipe} fields={{ id: r.id }} label="Retirer du guide" title={`Retirer « ${r.name} » du guide ?`} body="Le chocolat sera supprimé du guide de dégustation. Sa photo reste dans la médiathèque." confirmLabel="Retirer" />} />
      <Flash ok={ok ? "Chocolat ajouté." : undefined} />
      <ActionForm action={saveRecipe.bind(null, id)} className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <div className="flex flex-col gap-4">
            <F label="Nom" name="name" required><input className={input} defaultValue={r?.name} required /></F>
            <F label="Famille" name="family"><select className={input} defaultValue={r?.family ?? "lait"}>{FAMILIES.map((f) => <option key={f.key} value={f.key}>{f.name}</option>)}</select></F>
            <F label="Description (recette)" name="description"><textarea rows={3} className={input} defaultValue={r?.description} /></F>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-[0.8rem] font-medium">Allergènes (selon le catalogue)</legend>
              {Object.entries(ALLERGENS).map(([k, v]) => <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" name="allergens" value={k} defaultChecked={r?.allergens.includes(Number(k))} className="h-4 w-4" /> {k}. {v}</label>)}
            </fieldset>
          </div>
        </Card>
        <Card>
          <div className="flex flex-col gap-4">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_published" defaultChecked={r?.is_published ?? true} className="h-4 w-4" /> Affiché dans le guide</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_seasonal" defaultChecked={r?.is_seasonal ?? false} className="h-4 w-4" /> Chocolat saisonnier (*)</label>
            <F label="Page du catalogue" name="source_page"><input type="number" className={input} defaultValue={r?.source_page ?? ""} /></F>
            <F label="Ordre" name="sort_order"><input type="number" className={input} defaultValue={r?.sort_order ?? 0} /></F>
            <F label="Identifiant (slug)" name="slug" hint="Généré automatiquement si vide."><input className={input} defaultValue={r?.slug} /></F>
            <MediaPicker name="media_id" label="Photo" media={media} value={r?.media_id} upload={uploadInline} />
            <Submit className="w-full">{isNew ? "Ajouter" : "Enregistrer"}</Submit>
          </div>
        </Card>
      </ActionForm>
    </>
  );
}
