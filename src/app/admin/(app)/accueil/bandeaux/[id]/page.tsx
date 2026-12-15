import { notFound } from "next/navigation";
import { ActionForm, ConfirmAction, F, Submit } from "@/components/admin/client";
import { Card, input, PageHead } from "@/components/admin/ui";
import { uuidOrNull } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { deleteBanner, saveBanner } from "../../../../actions/content";

export const metadata = { title: "Bandeau d’annonce" };
const day = (d: Date | null) => (d ? new Date(d.getTime() + 3600e3).toISOString().slice(0, 10) : "");

export default async function BannerEdit({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const raw = (await params).id, isNew = raw === "nouveau", id = isNew ? null : uuidOrNull(raw);
  if (!isNew && !id) notFound();
  const [b] = id ? await sql<{ id: string; text: string; link_label: string; link_href: string; is_active: boolean; starts_at: Date | null; ends_at: Date | null; sort_order: number }[]>`select * from banners where id = ${id}` : [];
  if (!isNew && !b) notFound();
  return (
    <>
      <PageHead title={isNew ? "Nouveau bandeau" : "Bandeau d’annonce"} intro="Message court affiché tout en haut du site. Les dates sont facultatives (heure de Tunis)." back={{ href: "/admin/accueil", label: "Page d’accueil" }}
        actions={b && <ConfirmAction action={deleteBanner} fields={{ id: b.id }} label="Supprimer" title="Supprimer ce bandeau ?" body={`« ${b.text} » ne sera plus affiché.`} confirmLabel="Supprimer" />} />
      <Card className="max-w-2xl">
        <ActionForm action={saveBanner.bind(null, id)} className="flex flex-col gap-4">
          <F label="Texte" name="text" required hint="200 caractères maximum."><input className={input} defaultValue={b?.text} required maxLength={200} /></F>
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Libellé du lien" name="link_label"><input className={input} defaultValue={b?.link_label} /></F>
            <F label="Lien" name="link_href" hint="Ex. /cadeaux-entreprise"><input className={input} defaultValue={b?.link_href} /></F>
            <F label="Afficher à partir du" name="starts_at"><input type="date" className={input} defaultValue={day(b?.starts_at ?? null)} /></F>
            <F label="Jusqu’au (exclu)" name="ends_at"><input type="date" className={input} defaultValue={day(b?.ends_at ?? null)} /></F>
            <F label="Ordre" name="sort_order"><input type="number" className={input} defaultValue={b?.sort_order ?? 0} /></F>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked={b?.is_active ?? true} className="h-4 w-4" /> Actif</label>
          <Submit>{isNew ? "Créer le bandeau" : "Enregistrer"}</Submit>
        </ActionForm>
      </Card>
    </>
  );
}
