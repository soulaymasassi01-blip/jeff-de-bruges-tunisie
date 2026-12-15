import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { parsePrice } from "./money";
import { slugify } from "./text";

export type ActionResult = { ok: boolean; message: string; errors?: Record<string, string> };
export const fail = (message: string, errors?: Record<string, string>): ActionResult => ({ ok: false, message, errors });
export const done = (message: string): ActionResult => ({ ok: true, message });

/** Le site public est en cache (ISR) : on l'invalide entièrement après chaque modification. */
export function refreshSite() {
  revalidatePath("/", "layout");
}

export function zodErrors(e: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of e.issues) { const k = i.path.join("."); out[k] ??= i.message; }
  return out;
}

export const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
export const bool = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
export const int = (fd: FormData, k: string): number | null => {
  const v = str(fd, k); if (!v) return null;
  const n = Number(v.replace(/\s/g, "")); return Number.isInteger(n) ? n : NaN;
};
export const uuidOrNull = (v: unknown): string | null =>
  typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v) ? v : null;
export const ids = (fd: FormData, k: string) => fd.getAll(k).map(uuidOrNull).filter(Boolean) as string[];

export const slugSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Adresse (slug) : lettres minuscules, chiffres et tirets uniquement.").max(80);
export const makeSlug = (slug: string, name: string) => (slug ? slugify(slug) : slugify(name));

/** Prix saisi en dinars (« 50,500 ») → millimes. Vide = prix sur demande (null). */
export function priceField(v: string): number | null | "invalid" {
  if (!v.trim()) return null;
  const p = parsePrice(v);
  return p === null ? "invalid" : p;
}

/** Lien interne (« /catalogue ») ou externe https. Refuse javascript:, data:, etc. */
export const safeHref = z.string().trim().max(500).refine((v) => !v || v.startsWith("/") && !v.startsWith("//") || /^https:\/\/[^\s]+$/i.test(v) || /^(mailto|tel):[^\s]+$/i.test(v),
  "Lien invalide : utilisez une adresse commençant par « / », « https:// », « mailto: » ou « tel: ».");

export const STATUS_LABELS: Record<string, string> = {
  nouveau: "Nouveau", en_cours: "En cours", contacte: "Contacté", devis_envoye: "Devis envoyé", traite: "Traité", archive: "Archivé",
};
export const PRODUCT_STATUS: Record<string, string> = { draft: "Brouillon", published: "Publié", archived: "Archivé" };
export const AVAILABILITY: Record<string, string> = {
  non_renseignee: "Non renseignée (non affichée)", disponible: "Disponible en boutique", sur_commande: "Sur commande", indisponible: "Momentanément indisponible",
};
export const RIGHTS: Record<string, string> = { valide: "Droits validés", a_verifier: "À vérifier", refuse: "Refusé (masqué)" };
