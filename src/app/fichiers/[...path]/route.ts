import { readFile } from "node:fs/promises";
import { sql } from "@/lib/db";
import { safeLocalPath } from "@/lib/storage";

/** Sert les fichiers téléversés en stockage local (STORAGE_DRIVER=local). Seuls les fichiers référencés dans la médiathèque sont servis. */
export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const rel = (await params).path.join("/");
  const full = safeLocalPath(rel);
  if (!full) return new Response("Introuvable", { status: 404 });
  const [m] = await sql<{ mime_type: string; filename: string }[]>`select mime_type, filename from media where storage = 'local' and path = ${rel}`;
  if (!m) return new Response("Introuvable", { status: 404 });
  try {
    const data = await readFile(full);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": m.mime_type,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        ...(m.mime_type === "application/pdf" ? { "Content-Disposition": `inline; filename="${m.filename.replace(/[^\w.-]/g, "_")}"` } : {}),
      },
    });
  } catch {
    return new Response("Introuvable", { status: 404 });
  }
}
