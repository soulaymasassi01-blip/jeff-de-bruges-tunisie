"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { done, fail, refreshSite, str, type ActionResult } from "@/lib/admin";
import { mediaUsage } from "@/lib/admin-data";
import { sql } from "@/lib/db";
import { mediaUrl, readStored, removeStored, storeImage, storePdf, type CropBox } from "@/lib/storage";
import type { PickerMedia } from "@/components/admin/client";

const FOLDERS = ["general", "produits", "collections", "accueil", "boutiques", "instagram", "chocolats", "documents", "catalogue"];
const folderOf = (v: string) => (FOLDERS.includes(v) ? v : "general");
const niceName = (f: File) => f.name.replace(/[^\w.\- ()À-ÿ]/g, "_").slice(0, 120) || "fichier";
const altFrom = (f: File) => f.name.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").trim().slice(0, 200);

async function insertMedia(file: File, folder: string, userId: string, rights = "a_verifier", source = "upload") {
  const isPdf = file.type === "application/pdf";
  const r = isPdf ? await storePdf(file) : await storeImage(file, folder);
  const [m] = await sql<{ id: string }[]>`
    insert into media (storage, path, filename, mime_type, width, height, size_bytes, alt, source, rights_status, folder, created_by)
    values (${r.storage}, ${r.path}, ${niceName(file)}, ${r.mime}, ${r.width || null}, ${r.height || null}, ${r.size},
      ${isPdf ? "" : altFrom(file)}, ${source}, ${rights}, ${isPdf ? "documents" : folder}, ${userId}) returning id`;
  return { id: m.id, ...r };
}

/** Téléversement depuis un sélecteur (fiche produit, accueil…). */
export async function uploadInline(fd: FormData): Promise<PickerMedia | { error: string }> {
  const user = await requireUser();
  const f = fd.get("file");
  if (!(f instanceof File) || !f.size) return { error: "Aucun fichier reçu." };
  try {
    const m = await insertMedia(f, folderOf(String(fd.get("folder") ?? "general")), user.id);
    await audit(user, "create", "media", m.id, `Téléversement de « ${niceName(f)} »`);
    return { id: m.id, url: mediaUrl(m), alt: altFrom(f), folder: "general", filename: niceName(f) };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function uploadMany(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const files = fd.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) return fail("Sélectionnez au moins un fichier.");
  if (files.length > 30) return fail("30 fichiers maximum par envoi.");
  const folder = folderOf(str(fd, "folder")), rights = ["valide", "a_verifier"].includes(str(fd, "rights")) ? str(fd, "rights") : "a_verifier";
  const errors: string[] = []; let ok = 0;
  for (const f of files) {
    try { await insertMedia(f, folder, user.id, rights, str(fd, "source").slice(0, 200) || "upload"); ok++; }
    catch (e) { errors.push(`${niceName(f)} : ${(e as Error).message}`); }
  }
  if (ok) await audit(user, "create", "media", null, `${ok} média(s) téléversé(s) dans « ${folder} »`);
  refreshSite();
  return errors.length ? fail(`${ok} fichier(s) ajouté(s). Erreurs : ${errors.join(" · ")}`) : done(`${ok} fichier(s) ajouté(s) à la médiathèque.`);
}

const metaSchema = z.object({
  alt: z.string().trim().max(300), rights_status: z.enum(["valide", "a_verifier", "refuse"]), notes: z.string().trim().max(2000),
  folder: z.string(), source: z.string().trim().max(300),
});

export async function updateMedia(id: string, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const p = metaSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return fail("Données invalides.");
  const d = p.data;
  await sql`update media set alt = ${d.alt}, rights_status = ${d.rights_status}, notes = ${d.notes}, folder = ${folderOf(d.folder)}, source = ${d.source}, updated_at = now() where id = ${id}`;
  await audit(user, "update", "media", id, `Média modifié (droits : ${d.rights_status})`, d);
  refreshSite();
  return done("Informations enregistrées.");
}

async function swapFile(id: string, buildFile: (old: { storage: string; path: string; folder: string; filename: string; mime_type: string }) => Promise<{ storage: string; path: string; mime: string; width: number; height: number; size: number }>) {
  const [old] = await sql<{ storage: string; path: string; folder: string; filename: string; mime_type: string }[]>`select storage, path, folder, filename, mime_type from media where id = ${id}`;
  if (!old) throw new Error("Média introuvable.");
  const r = await buildFile(old);
  await sql`update media set storage = ${r.storage}, path = ${r.path}, mime_type = ${r.mime}, width = ${r.width || null}, height = ${r.height || null}, size_bytes = ${r.size}, updated_at = now() where id = ${id}`;
  if (old.storage !== "static") await removeStored(old); // les originaux extraits du catalogue sont conservés dans /public
}

export async function replaceMedia(id: string, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const f = fd.get("file");
  if (!(f instanceof File) || !f.size) return fail("Choisissez un fichier de remplacement.");
  try {
    await swapFile(id, async (old) => (old.mime_type === "application/pdf" ? storePdf(f) : storeImage(f, old.folder)));
    await sql`update media set filename = ${niceName(f)} where id = ${id}`;
  } catch (e) { return fail((e as Error).message); }
  await audit(user, "update", "media", id, `Fichier remplacé par « ${niceName(f)} »`);
  refreshSite();
  return done("Fichier remplacé : toutes les pages qui l’utilisent affichent la nouvelle version.");
}

export async function cropMedia(id: string, _: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const c: CropBox = { x: Number(fd.get("x")), y: Number(fd.get("y")), w: Number(fd.get("w")), h: Number(fd.get("h")) };
  if (![c.x, c.y, c.w, c.h].every((v) => Number.isFinite(v) && v >= 0 && v <= 1) || c.w < 0.05 || c.h < 0.05) return fail("Zone de recadrage invalide.");
  try {
    await swapFile(id, async (old) => {
      if (!old.mime_type.startsWith("image/")) throw new Error("Seules les images peuvent être recadrées.");
      const buf = await readStored(old);
      return storeImage(new File([new Uint8Array(buf)], old.filename, { type: old.mime_type === "image/webp" ? "image/webp" : old.mime_type }), old.folder, c);
    });
  } catch (e) { return fail((e as Error).message); }
  await audit(user, "update", "media", id, "Image recadrée", c);
  refreshSite();
  return done("Image recadrée.");
}

export async function deleteMedia(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  const used = await mediaUsage(id);
  if (used.length) redirect(`/admin/medias/${id}?erreur=${encodeURIComponent(`Suppression impossible : ce média est utilisé par ${used.join(", ")}.`)}`);
  const [m] = await sql<{ storage: string; path: string; filename: string }[]>`delete from media where id = ${id} returning storage, path, filename`;
  if (m && m.storage !== "static") await removeStored(m);
  await audit(user, "delete", "media", id, `Média supprimé : « ${m?.filename} »`);
  refreshSite();
  redirect("/admin/medias?ok=supprime");
}
