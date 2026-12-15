import "server-only";
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import { dirname, join, normalize as pathNormalize } from "node:path";
import { randomBytes } from "node:crypto";
import sharp from "sharp";

/**
 * Stockage des fichiers téléversés.
 *  - STORAGE_DRIVER=local    : disque local (développement / serveur avec volume persistant)
 *  - STORAGE_DRIVER=supabase : Supabase Storage (production sur Vercel, système de fichiers éphémère)
 * Les ressources « static » (photos extraites du catalogue) sont servies depuis /public.
 */
export type StorageKind = "static" | "local" | "supabase";

const driver = (process.env.STORAGE_DRIVER ?? "local") as "local" | "supabase";
const localDir = () => process.env.STORAGE_LOCAL_DIR ?? join(process.cwd(), "storage", "uploads");
const bucket = () => process.env.SUPABASE_STORAGE_BUCKET ?? "medias";

export const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
export const MAX_PDF_BYTES = 40 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/tiff"]);

export function mediaUrl(m: { storage: StorageKind | string; path: string }): string {
  if (m.storage === "static") return m.path;
  if (m.storage === "supabase") return `${process.env.SUPABASE_URL}/storage/v1/object/public/${bucket()}/${m.path}`;
  return `/fichiers/${m.path}`;
}

/** Chemin local sûr (anti « ../ ») */
export function safeLocalPath(rel: string): string | null {
  const clean = pathNormalize(rel).replace(/^([/\\])+/, "");
  if (clean.startsWith("..") || clean.includes("\0")) return null;
  return join(localDir(), clean);
}

async function put(path: string, data: Buffer, contentType: string): Promise<StorageKind> {
  if (driver === "supabase") {
    const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY manquants pour le stockage Supabase.");
    const res = await fetch(`${url}/storage/v1/object/${bucket()}/${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, apikey: key, "Content-Type": contentType, "x-upsert": "false", "cache-control": "31536000" },
      body: new Uint8Array(data),
    });
    if (!res.ok) throw new Error(`Échec du téléversement Supabase (${res.status}) : ${await res.text()}`);
    return "supabase";
  }
  const full = safeLocalPath(path);
  if (!full) throw new Error("Chemin invalide");
  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, data);
  return "local";
}

export async function removeStored(m: { storage: string; path: string }) {
  if (m.storage === "local") {
    const full = safeLocalPath(m.path);
    if (full) await unlink(full).catch(() => {});
  } else if (m.storage === "supabase") {
    const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (url && key) await fetch(`${url}/storage/v1/object/${bucket()}/${m.path}`, { method: "DELETE", headers: { Authorization: `Bearer ${key}`, apikey: key } });
  }
}

export type ProcessedImage = { storage: StorageKind; path: string; mime: string; width: number; height: number; size: number };

export type CropBox = { x: number; y: number; w: number; h: number }; // fractions 0..1

/**
 * Valide et normalise une image téléversée : décodage réel (les fichiers déguisés sont rejetés),
 * rotation EXIF, suppression des métadonnées, recadrage optionnel, réduction à 2400 px max, WebP.
 * Les SVG sont refusés (risque XSS).
 */
export async function storeImage(file: File, folder: string, crop?: CropBox): Promise<ProcessedImage> {
  if (file.size > MAX_IMAGE_BYTES) throw new Error("Image trop lourde (12 Mo maximum).");
  if (!IMAGE_TYPES.has(file.type)) throw new Error("Format non accepté. Formats autorisés : JPEG, PNG, WebP, AVIF, GIF, TIFF.");
  const input = Buffer.from(await file.arrayBuffer());
  let img = sharp(input, { failOn: "error", limitInputPixels: 80_000_000 }).rotate();
  const meta = await img.metadata().catch(() => null);
  if (!meta?.width || !meta?.height) throw new Error("Le fichier n'est pas une image valide.");
  if (crop) {
    const w = meta.autoOrient?.width ?? meta.width, h = meta.autoOrient?.height ?? meta.height;
    const left = Math.max(0, Math.round(crop.x * w)), top = Math.max(0, Math.round(crop.y * h));
    const width = Math.min(w - left, Math.round(crop.w * w)), height = Math.min(h - top, Math.round(crop.h * h));
    if (width > 10 && height > 10) img = img.extract({ left, top, width, height });
  }
  const out = await img.resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  const path = `${folder.replace(/[^a-z0-9-]/gi, "") || "general"}/${new Date().toISOString().slice(0, 7)}/${randomBytes(8).toString("hex")}.webp`;
  const storage = await put(path, out.data, "image/webp");
  return { storage, path, mime: "image/webp", width: out.info.width, height: out.info.height, size: out.info.size };
}

export async function storePdf(file: File): Promise<ProcessedImage> {
  if (file.size > MAX_PDF_BYTES) throw new Error("PDF trop lourd (40 Mo maximum).");
  const data = Buffer.from(await file.arrayBuffer());
  if (data.subarray(0, 5).toString("latin1") !== "%PDF-") throw new Error("Le fichier n'est pas un PDF valide.");
  const path = `documents/${randomBytes(8).toString("hex")}.pdf`;
  const storage = await put(path, data, "application/pdf");
  return { storage, path, mime: "application/pdf", width: 0, height: 0, size: data.length };
}

/** Relit le fichier d'un média (pour recadrer ou recompresser une image existante). */
export async function readStored(m: { storage: string; path: string }): Promise<Buffer> {
  if (m.storage === "static") {
    const rel = pathNormalize(m.path).replace(/^([/\\])+/, "");
    if (rel.startsWith("..")) throw new Error("Chemin invalide");
    return readFile(join(process.cwd(), "public", rel));
  }
  if (m.storage === "local") {
    const full = safeLocalPath(m.path);
    if (!full) throw new Error("Chemin invalide");
    return readFile(full);
  }
  const res = await fetch(mediaUrl(m));
  if (!res.ok) throw new Error(`Lecture impossible (${res.status})`);
  return Buffer.from(await res.arrayBuffer());
}
