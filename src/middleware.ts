import { NextResponse, type NextRequest } from "next/server";

/**
 * Première barrière : sans cookie de session, toute page /admin renvoie vers la connexion.
 * La vérification réelle (session en base, rôle) est faite par requireUser() dans chaque page et chaque action.
 */
const PUBLIC = ["/admin/connexion", "/admin/mot-de-passe-oublie", "/admin/reinitialiser"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return NextResponse.next();
  const has = req.cookies.has("__Host-jdb_session") || req.cookies.has("jdb_session");
  if (!has) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin/connexion";
    url.search = pathname === "/admin" ? "" : `?suite=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/apercu/:path*"] };
