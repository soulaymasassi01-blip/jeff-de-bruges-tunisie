import { serverSecret } from "./secret";
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/** Jeton « piège temporel » signé : un formulaire envoyé en moins de 3 s ou après 12 h est refusé (robots). */
export function issueFormToken(): string {
  const ts = Date.now().toString();
  return `${ts}.${sign(ts)}`;
}
function sign(v: string) {
  return createHmac("sha256", serverSecret()).update(`form:${v}`).digest("hex").slice(0, 32);
}
export function checkFormToken(token: unknown): boolean {
  if (typeof token !== "string") return false;
  const [ts, sig] = token.split(".");
  if (!ts || !sig) return false;
  const exp = Buffer.from(sign(ts));
  const got = Buffer.from(sig);
  if (exp.length !== got.length || !timingSafeEqual(exp, got)) return false;
  const age = Date.now() - Number(ts);
  return age >= 3000 && age <= 12 * 3600_000;
}
