import "server-only";

/** Secret serveur (HMAC des formulaires, empreintes anti-spam). Obligatoire en production. */
export function serverSecret(): string {
  const s = process.env.SESSION_SECRET ?? "";
  if (s.length >= 32) return s;
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
    throw new Error("SESSION_SECRET manquant ou trop court (32 caractères minimum). Voir .env.example.");
  }
  return s || "secret-de-developpement-uniquement-0000";
}
