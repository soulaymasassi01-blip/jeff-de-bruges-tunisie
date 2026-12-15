import { notFound } from "next/navigation";
import { ActionForm, F, MediaPicker, Submit } from "@/components/admin/client";
import { Card, input, PageHead } from "@/components/admin/ui";
import { pickerMedia } from "@/lib/admin-data";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { saveSection } from "../../../../actions/content";
import { uploadInline } from "../../../../actions/media";

export const metadata = { title: "Section d’accueil" };

/** Champs réellement affichés par chaque bloc de la page d'accueil. */
const USES: Record<string, { body?: boolean; cta?: boolean; cta2?: boolean; media?: string; secondary?: boolean; collections?: "permanent" | "artisanale"; products?: boolean; help: string }> = {
  hero: { body: true, cta: true, cta2: true, media: "Image principale", secondary: true, help: "Premier écran du site : titre, texte d’introduction, deux boutons et une image principale. Le visuel détouré apparaît sur la page « L’univers »." },
  universes: { collections: "permanent", help: "Grille des univers. Sans sélection, les collections permanentes publiées sont affichées." },
  selection: { cta: true, products: true, help: "Produits mis en avant. Sans sélection, les produits cochés « Mis en avant » sont affichés." },
  occasions: { help: "Les occasions se gèrent dans la liste « Occasions » de la page d’accueil." },
  exceptional: { cta: true, collections: "artisanale", help: "Collections d’exception. Sans sélection, les collections artisanales publiées sont affichées." },
  business: { body: true, cta: true, cta2: true, media: "Visuel", help: "Bloc cadeaux d’entreprise." },
  savoir_faire: { body: true, cta: true, media: "Visuel", help: "Bloc savoir-faire : n’indiquez que des informations vérifiées." },
  stores: { cta: true, help: "Les boutiques se gèrent dans le menu « Boutiques »." },
  instagram: { cta: true, help: "Le bouton renvoie vers votre compte Instagram. Les visuels se gèrent dans la galerie Instagram." },
};

type Row = { key: string; label: string; eyebrow: string; title: string; subtitle: string; body: string; cta_label: string; cta_href: string; cta2_label: string; cta2_href: string; media_id: string | null; data: Record<string, unknown>; is_visible: boolean; sort_order: number };

export default async function SectionEdit({ params }: { params: Promise<{ key: string }> }) {
  await requireUser();
  const { key } = await params;
  const [s] = await sql<Row[]>`select * from homepage_sections where key = ${key}`;
  if (!s) notFound();
  const u = USES[key] ?? { body: true, cta: true, media: "Visuel", help: "" };
  const [media, cols, prods] = await Promise.all([
    pickerMedia(),
    u.collections ? sql<{ id: string; name: string; kind: string; is_published: boolean }[]>`select id, name, kind, is_published from collections order by sort_order, name` : Promise.resolve([]),
    u.products ? sql<{ id: string; name: string; status: string }[]>`select id, name, status from products where status <> 'archived' order by sort_order, name` : Promise.resolve([]),
  ]);
  const selCols = (s.data.collection_ids as string[] | undefined) ?? [], selProds = (s.data.product_ids as string[] | undefined) ?? [];
  return (
    <>
      <PageHead title={s.label} intro={u.help} back={{ href: "/admin/accueil", label: "Page d’accueil" }} />
      <ActionForm action={saveSection.bind(null, key)} className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-6">
          <Card title="Textes">
            <div className="flex flex-col gap-4">
              <F label="Surtitre" name="eyebrow"><input className={input} defaultValue={s.eyebrow} /></F>
              <F label="Titre" name="title"><input className={input} defaultValue={s.title} /></F>
              <F label="Sous-titre" name="subtitle"><textarea rows={2} className={input} defaultValue={s.subtitle} /></F>
              {u.body ? <F label="Texte" name="body"><textarea rows={5} className={input} defaultValue={s.body} /></F> : <input type="hidden" name="body" value={s.body} />}
            </div>
          </Card>
          {(u.cta || u.cta2) && (
            <Card title="Boutons">
              <p className="mb-3 text-xs text-muted">Lien interne (ex. /catalogue), https://…, mailto: ou tel:. Laissez le libellé vide pour masquer un bouton.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <F label="Bouton 1 — libellé" name="cta_label"><input className={input} defaultValue={s.cta_label} /></F>
                <F label="Bouton 1 — lien" name="cta_href"><input className={input} defaultValue={s.cta_href} /></F>
                {u.cta2 && <><F label="Bouton 2 — libellé" name="cta2_label"><input className={input} defaultValue={s.cta2_label} /></F>
                  <F label="Bouton 2 — lien" name="cta2_href"><input className={input} defaultValue={s.cta2_href} /></F></>}
              </div>
            </Card>
          )}
          {!u.cta && <><input type="hidden" name="cta_label" value={s.cta_label} /><input type="hidden" name="cta_href" value={s.cta_href} /></>}
          {!u.cta2 && <><input type="hidden" name="cta2_label" value={s.cta2_label} /><input type="hidden" name="cta2_href" value={s.cta2_href} /></>}
          {u.collections && (
            <Card title="Collections affichées">
              <input type="hidden" name="has_collection_ids" value="1" />
              <fieldset><legend className="mb-3 text-xs text-muted">Cochez les collections à afficher (dans l’ordre des collections). Les collections non publiées ne s’affichent jamais.</legend>
                <ul className="grid gap-1.5 sm:grid-cols-2">{cols.map((c) => (
                  <li key={c.id}><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="collection_ids" value={c.id} defaultChecked={selCols.includes(c.id)} className="h-4 w-4" />
                    {c.name}{!c.is_published && <span className="text-xs text-muted">(non publiée)</span>}{c.kind === "artisanale" && u.collections === "permanent" && <span className="text-xs text-muted">(artisanale)</span>}</label></li>))}</ul>
              </fieldset>
            </Card>
          )}
          {u.products && (
            <Card title="Produits affichés (12 maximum)">
              <input type="hidden" name="has_product_ids" value="1" />
              <fieldset><legend className="mb-3 text-xs text-muted">Seuls les produits publiés s’affichent sur le site.</legend>
                <ul className="grid max-h-[28rem] gap-1.5 overflow-y-auto sm:grid-cols-2">{prods.map((p) => (
                  <li key={p.id}><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="product_ids" value={p.id} defaultChecked={selProds.includes(p.id)} className="h-4 w-4" />
                    {p.name}{p.status !== "published" && <span className="text-xs text-muted">(brouillon)</span>}</label></li>))}</ul>
              </fieldset>
            </Card>
          )}
        </div>
        <Card>
          <div className="flex flex-col gap-4">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_visible" defaultChecked={s.is_visible} className="h-4 w-4" /> Section visible sur le site</label>
            <F label="Ordre d’affichage" name="sort_order" hint="Les plus petits nombres s’affichent en premier."><input type="number" className={input} defaultValue={s.sort_order} /></F>
            {u.media ? <MediaPicker name="media_id" label={u.media} media={media} value={s.media_id} upload={uploadInline} /> : <input type="hidden" name="media_id" value={s.media_id ?? ""} />}
            {u.secondary && <><input type="hidden" name="has_secondary" value="1" /><MediaPicker name="secondary_media_id" label="Visuel détouré (page « L’univers »)" media={media} value={(s.data.secondary_media_id as string) || null} upload={uploadInline} /></>}
            <Submit className="w-full">Enregistrer</Submit>
            <a href="/" target="_blank" rel="noopener" className="text-center text-sm text-teal-ink hover:underline">Voir la page d’accueil</a>
          </div>
        </Card>
      </ActionForm>
    </>
  );
}
