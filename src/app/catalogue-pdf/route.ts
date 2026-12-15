import { NextResponse } from "next/server";
import { getMediaRaw } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { mediaUrl } from "@/lib/storage";

/** Téléchargement du catalogue PDF : uniquement si sa publication a été validée dans les réglages. */
export async function GET(req: Request) {
  const s = await getSettings();
  if (!s.catalogue_pdf.public || !s.catalogue_pdf.media_id) return new NextResponse("Catalogue non disponible", { status: 404 });
  const m = await getMediaRaw(s.catalogue_pdf.media_id);
  if (!m || m.mime_type !== "application/pdf") return new NextResponse("Catalogue non disponible", { status: 404 });
  return NextResponse.redirect(new URL(mediaUrl(m), req.url), 302);
}
