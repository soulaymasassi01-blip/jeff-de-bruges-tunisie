/** Les prix sont stockés en millimes entiers (1 DT = 1 000 millimes). */
export function formatPrice(millimes: number | null | undefined): string {
  if (millimes === null || millimes === undefined) return "Prix sur demande";
  const neg = millimes < 0;
  const abs = Math.abs(Math.trunc(millimes));
  const dinars = Math.floor(abs / 1000);
  const mill = String(abs % 1000).padStart(3, "0");
  const grouped = String(dinars).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${neg ? "-" : ""}${grouped},${mill} DT`;
}

/** « 50,500 », « 50.500 », « 50,500 DT » → 50500 millimes ; « 1 250,000 » → 1250000 (espaces = milliers). Retourne null si invalide. */
export function parsePrice(input: string): number | null {
  const s = input.trim().toLowerCase().replace(/(dt|tnd|dinars?)$/i, "").replace(/[\s  ]/g, "");
  if (!s) return null;
  const m = s.match(/^(\d+)(?:[.,](\d{1,3}))?$/);
  if (!m) return null;
  const dinars = Number(m[1]);
  const mill = m[2] ? Number(m[2].padEnd(3, "0")) : 0;
  const v = dinars * 1000 + mill;
  return Number.isSafeInteger(v) ? v : null;
}

/** Valeur décimale « 50.500 » pour les données structurées (schema.org). */
export function priceDecimal(millimes: number): string {
  return (millimes / 1000).toFixed(3);
}

export function formatWeight(g: number | null | undefined): string {
  if (!g) return "";
  return g >= 1000 ? `${String(g).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} g` : `${g} g`;
}
