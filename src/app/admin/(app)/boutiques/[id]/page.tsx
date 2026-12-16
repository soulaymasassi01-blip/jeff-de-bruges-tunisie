import { notFound } from "next/navigation";
import { ActionForm, ConfirmAction, F, MediaPicker, Submit } from "@/components/admin/client";
import { Card, Flash, input, PageHead } from "@/components/admin/ui";
import { uuidOrNull } from "@/lib/admin";
import { pickerMedia } from "@/lib/admin-data";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { deleteStore, saveStore } from "../../../actions/content";
import { uploadInline } from "../../../actions/media";

export const metadata = { title: "Boutique" };
type Row = { id: string; name: string; slug: string; address: string; city: string; phones: string[]; email: string; opening_hours: string; description: string; latitude: number | null; longitude: number | null; location_verified: boolean; maps_query: string; media_id: string | null; sort_order: number; is_published: boolean };

export default async function StoreEdit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> }) {
  const user = await requireUser();
  const raw = (await params).id, isNew = raw === "nouveau", id = isNew ? null : uuidOrNull(raw);
  if (!isNew && !id) notFound();
  const { ok } = await searchParams;
  const [rows, media] = await Promise.all([id ? sql<Row[]>`select * from stores where id = ${id}` : Promise.resolve([] as Row[]), pickerMedia()]);
  const s = rows[0];
  if (!isNew && !s) notFound();
  return (
    <>
      <PageHead title={s?.name ?? "Nouvelle boutique"} back={{ href: "/admin/boutiques", label: "Boutiques" }}
        actions={s && user.role === "admin" && <ConfirmAction action={deleteStore} fields={{ id: s.id }} label="Supprimer" title={`Supprimer « ${s.name} » ?`} body="La boutique disparaîtra du site. Pour la masquer temporairement, décochez plutôt « Publiée »." confirmLabel="Supprimer" />} />
      <Flash ok={ok ? "Boutique créée." : undefined} />
      <ActionForm action={saveStore.bind(null, id)} className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-6">
          <Card title="Coordonnées">
            <div className="grid gap-4 sm:grid-cols-2">
              <F label="Nom" name="name" required className="sm:col-span-2"><input className={input} defaultValue={s?.name} required /></F>
              <F label="Adresse" name="address" required><input className={input} defaultValue={s?.address} required /></F>
              <F label="Ville / quartier" name="city"><input className={input} defaultValue={s?.city} /></F>
              <F label="Téléphones" name="phones" hint="Un numéro par ligne, au format +216 71 000 000."><textarea rows={3} className={input} defaultValue={s?.phones.join("\n")} /></F>
              <F label="E-mail de la boutique" name="email"><input type="email" className={input} defaultValue={s?.email} /></F>
              <F label="Horaires d’ouverture" name="opening_hours" hint="Vide = « Appelez la boutique » sur le site. Une ligne par jour ou plage, par ex. « Lundi – Samedi : 9 h – 20 h »." className="sm:col-span-2"><textarea rows={4} className={input} defaultValue={s?.opening_hours} /></F>
              <F label="Présentation" name="description" hint="Texte affiché sur la page de la boutique. Laissez vide pour ne pas afficher de présentation." className="sm:col-span-2"><textarea rows={5} className={input} defaultValue={s?.description} /></F>
              <F label="Adresse (slug)" name="slug" hint="Laissez vide pour la générer automatiquement."><input className={input} defaultValue={s?.slug} /></F>
            </div>
          </Card>
          <Card title="Carte et itinéraire">
            <div className="grid gap-4 sm:grid-cols-2">
              <F label="Recherche d’itinéraire" name="maps_query" hint="Texte envoyé à Google Maps pour le bouton « Itinéraire »." className="sm:col-span-2"><input className={input} defaultValue={s?.maps_query} /></F>
              <F label="Latitude" name="latitude" hint="Ex. 36.8471"><input inputMode="decimal" className={input} defaultValue={s?.latitude ?? ""} /></F>
              <F label="Longitude" name="longitude" hint="Ex. 10.1792"><input inputMode="decimal" className={input} defaultValue={s?.longitude ?? ""} /></F>
            </div>
            <label className="mt-4 flex items-start gap-2 text-sm"><input type="checkbox" name="location_verified" defaultChecked={s?.location_verified ?? false} className="mt-0.5 h-4 w-4" />
              <span>J’ai vérifié l’emplacement sur place : afficher la carte sur le site.<span className="block text-xs text-muted">Tant que cette case n’est pas cochée, aucune carte n’est affichée (seuls l’adresse et le bouton d’itinéraire le sont).</span></span></label>
          </Card>
        </div>
        <Card>
          <div className="flex flex-col gap-4">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_published" defaultChecked={s?.is_published ?? true} className="h-4 w-4" /> Publiée</label>
            <F label="Ordre" name="sort_order"><input type="number" className={input} defaultValue={s?.sort_order ?? 0} /></F>
            <MediaPicker name="media_id" label="Photo de la boutique" media={media} value={s?.media_id} upload={uploadInline} />
            <Submit className="w-full">{isNew ? "Créer" : "Enregistrer"}</Submit>
          </div>
        </Card>
      </ActionForm>
    </>
  );
}
