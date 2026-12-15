import Link from "next/link";
import { ActionForm, F, MediaPicker, Submit } from "@/components/admin/client";
import { Card, PageHead, input } from "@/components/admin/ui";
import { pickerMedia } from "@/lib/admin-data";
import { requireUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { mailConfigured } from "@/lib/mail";
import { getSettings } from "@/lib/settings";
import { uploadInline } from "../../actions/media";
import { saveSettings } from "../../actions/system";

export const metadata = { title: "Réglages" };
const SECTIONS = [["general", "Général"], ["contact", "Contact"], ["social", "Réseaux sociaux"], ["whatsapp", "WhatsApp"], ["notifications", "Notifications"], ["catalogue_pdf", "Catalogue PDF"], ["seo", "Référencement"], ["legal", "Textes légaux"]] as const;
const Check = ({ name, checked, children }: { name: string; checked: boolean; children: React.ReactNode }) => (
  <label className="flex items-start gap-2 text-sm"><input type="checkbox" name={name} defaultChecked={checked} className="mt-0.5 h-4 w-4" /><span>{children}</span></label>
);

export default async function SettingsPage() {
  await requireUser("admin");
  const [s, media, pdfs] = await Promise.all([
    getSettings(), pickerMedia(),
    sql<{ id: string; filename: string; rights_status: string }[]>`select id, filename, rights_status from media where mime_type = 'application/pdf' order by created_at desc`,
  ]);
  const mail = mailConfigured();
  const save = (k: (typeof SECTIONS)[number][0]) => saveSettings.bind(null, k);
  return (
    <>
      <PageHead title="Réglages" intro="Informations générales du site. Réservé aux administrateurs." />
      <nav aria-label="Sections des réglages" className="mb-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">{SECTIONS.map(([k, l]) => <a key={k} href={`#${k}`} className="text-teal-ink hover:underline">{l}</a>)}</nav>
      <div className="flex max-w-3xl flex-col gap-6">
        <Card title="Général"><div id="general" className="scroll-mt-6" />
          <ActionForm action={save("general")} className="grid gap-4 sm:grid-cols-2">
            <F label="Nom du site" name="site_name" required><input className={input} defaultValue={s.general.site_name} /></F>
            <F label="Pays" name="country_label"><input className={input} defaultValue={s.general.country_label} /></F>
            <F label="Signature" name="tagline" className="sm:col-span-2"><input className={input} defaultValue={s.general.tagline} /></F>
            <F label="Présentation courte" name="description" className="sm:col-span-2"><textarea rows={2} className={input} defaultValue={s.general.description} /></F>
            <F label="Lien vers le site Jeff de Bruges France" name="french_site_url" className="sm:col-span-2"><input className={input} defaultValue={s.general.french_site_url} /></F>
            <div><Submit>Enregistrer</Submit></div>
          </ActionForm>
        </Card>
        <Card title="Contact"><div id="contact" className="scroll-mt-6" />
          <ActionForm action={save("contact")} className="grid gap-4 sm:grid-cols-2">
            <F label="E-mail de contact" name="email" required><input type="email" className={input} defaultValue={s.contact.email} /></F>
            <F label="Téléphone principal" name="phone"><input className={input} defaultValue={s.contact.phone} /></F>
            <F label="Texte d’introduction des devis" name="quote_intro" className="sm:col-span-2"><textarea rows={2} className={input} defaultValue={s.contact.quote_intro} /></F>
            <div><Submit>Enregistrer</Submit></div>
          </ActionForm>
        </Card>
        <Card title="Réseaux sociaux"><div id="social" className="scroll-mt-6" />
          <ActionForm action={save("social")} className="grid gap-4 sm:grid-cols-2">
            <F label="Lien Instagram" name="instagram_url"><input className={input} defaultValue={s.social.instagram_url} /></F>
            <F label="Nom du compte Instagram" name="instagram_handle"><input className={input} defaultValue={s.social.instagram_handle} /></F>
            <F label="Lien Facebook" name="facebook_url" hint="Vide = non affiché."><input className={input} defaultValue={s.social.facebook_url} /></F>
            <div className="sm:col-span-2"><Submit>Enregistrer</Submit></div>
          </ActionForm>
        </Card>
        <Card title="WhatsApp"><div id="whatsapp" className="scroll-mt-6" />
          <p className="mb-4 text-sm text-muted">Le bouton WhatsApp n’apparaît sur les fiches produits qu’une fois le numéro saisi <strong>et</strong> la case de confirmation cochée. Aucun numéro WhatsApp n’est indiqué dans le catalogue : il doit être confirmé par l’équipe.</p>
          <ActionForm action={save("whatsapp")} className="grid gap-4 sm:grid-cols-2">
            <F label="Numéro WhatsApp" name="number" hint="Format international, ex. +216 99 000 000."><input className={input} defaultValue={s.whatsapp.number} /></F>
            <F label="Message pré-rempli" name="default_message"><input className={input} defaultValue={s.whatsapp.default_message} /></F>
            <div className="sm:col-span-2"><Check name="confirmed" checked={s.whatsapp.confirmed}>Je confirme que ce numéro est bien relié à WhatsApp et suivi par l’équipe : afficher le bouton.</Check></div>
            <div><Submit>Enregistrer</Submit></div>
          </ActionForm>
        </Card>
        <Card title="Notifications par e-mail"><div id="notifications" className="scroll-mt-6" />
          <p className={`mb-4 border p-3 text-sm ${mail ? "border-[#b9d8c1] bg-[#eef7f0]" : "border-[#ecd8a8] bg-[#fdf6e6]"}`}>
            {mail ? "Le serveur d’envoi d’e-mails est configuré." : "Le serveur d’envoi d’e-mails (SMTP) n’est pas encore configuré : les demandes sont bien enregistrées et visibles dans « Demandes », mais aucun e-mail n’est envoyé. Voir le guide de déploiement (variables SMTP_…)."}
          </p>
          <ActionForm action={save("notifications")} className="flex flex-col gap-4">
            <F label="Destinataires" name="recipients" hint="Adresses séparées par des virgules. Vide = e-mail de contact."><input className={input} defaultValue={s.notifications.recipients} /></F>
            <Check name="enabled" checked={s.notifications.enabled}>Recevoir un e-mail à chaque nouvelle demande de devis ou message.</Check>
            <div><Submit>Enregistrer</Submit></div>
          </ActionForm>
        </Card>
        <Card title="Catalogue PDF téléchargeable"><div id="catalogue_pdf" className="scroll-mt-6" />
          <div className="mb-4 space-y-2 text-sm text-muted">
            <p>Le bouton « Télécharger le catalogue » de la page Cadeaux d’entreprise n’apparaît que si un PDF est choisi <strong>et</strong> rendu public.</p>
            <p className="border-l-2 border-[#c99a3b] pl-3">Avant publication : le fichier PDF fourni contient une annotation de travail (page 6) et des points listés dans le <Link href="/admin/rapport" className="text-teal-ink underline">rapport des données</Link>. Publiez de préférence une version finale validée.</p>
            <p>Pour ajouter un PDF, déposez-le dans la <Link href="/admin/medias" className="text-teal-ink underline">médiathèque</Link> (dossier « catalogue »).</p>
          </div>
          <ActionForm action={save("catalogue_pdf")} className="flex flex-col gap-4">
            <F label="Fichier PDF" name="media_id"><select className={input} defaultValue={s.catalogue_pdf.media_id}><option value="">— Aucun —</option>{pdfs.map((p) => <option key={p.id} value={p.id}>{p.filename}{p.rights_status === "refuse" ? " (droits refusés)" : ""}</option>)}</select></F>
            <F label="Libellé du bouton" name="label"><input className={input} defaultValue={s.catalogue_pdf.label} /></F>
            <Check name="public" checked={s.catalogue_pdf.public}>Publication validée : rendre le catalogue téléchargeable sur le site.</Check>
            <div><Submit>Enregistrer</Submit></div>
          </ActionForm>
        </Card>
        <Card title="Référencement (SEO)"><div id="seo" className="scroll-mt-6" />
          <ActionForm action={save("seo")} className="flex flex-col gap-4">
            <F label="Titre par défaut" name="default_title" hint="70 caractères maximum."><input className={input} maxLength={70} defaultValue={s.seo.default_title} /></F>
            <F label="Description par défaut" name="default_description" hint="170 caractères maximum."><textarea rows={3} maxLength={170} className={input} defaultValue={s.seo.default_description} /></F>
            <MediaPicker name="og_media_id" label="Image de partage (réseaux sociaux)" media={media} value={s.seo.og_media_id || null} upload={uploadInline} />
            <F label="Code de vérification Google Search Console" name="google_verification" hint="Uniquement le contenu de la balise, ex. abc123…"><input className={input} defaultValue={s.seo.google_verification} /></F>
            <div><Submit>Enregistrer</Submit></div>
          </ActionForm>
        </Card>
        <Card title="Textes légaux"><div id="legal" className="scroll-mt-6" />
          <p className="mb-4 text-sm text-muted">Texte brut. Une ligne entièrement en MAJUSCULES devient un intertitre. Complétez les mentions entre crochets (raison sociale, identifiant fiscal…) avec des informations officielles.</p>
          <ActionForm action={save("legal")} className="flex flex-col gap-4">
            <F label="Mentions légales" name="mentions"><textarea rows={12} className={`${input} font-mono text-xs`} defaultValue={s.legal.mentions} /></F>
            <F label="Politique de confidentialité" name="privacy"><textarea rows={12} className={`${input} font-mono text-xs`} defaultValue={s.legal.privacy} /></F>
            <F label="Date de mise à jour affichée" name="updated_on" hint="Ex. 15 décembre 2026"><input className={input} defaultValue={s.legal.updated_on} /></F>
            <div><Submit>Enregistrer</Submit></div>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
