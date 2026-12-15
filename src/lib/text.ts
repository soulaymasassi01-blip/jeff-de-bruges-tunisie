/** Normalisation pour la recherche : minuscules, sans accents, sans ponctuation. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function slugify(s: string): string {
  return normalize(s).replace(/\s+/g, "-").slice(0, 80) || "element";
}

/** Distance de Damerau-Levenshtein bornée (tolérance aux fautes de frappe). */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

/**
 * Score de correspondance (0 = aucune). Chaque mot de la requête doit
 * correspondre à un mot du texte : préfixe exact, inclusion, ou faute de frappe tolérée.
 */
export function fuzzyScore(query: string, haystack: string): number {
  const q = normalize(query).split(" ").filter(Boolean);
  if (!q.length) return 1;
  const words = normalize(haystack).split(" ").filter(Boolean);
  const full = words.join(" ");
  let score = 0;
  for (const term of q) {
    let best = 0;
    if (full.includes(term)) best = 3;
    for (const w of words) {
      if (w.startsWith(term)) { best = Math.max(best, 4); break; }
      const tol = term.length <= 3 ? 0 : term.length <= 6 ? 1 : 2;
      if (tol && distance(term, w.slice(0, Math.max(term.length, Math.min(w.length, term.length + 1))), tol) <= tol) best = Math.max(best, 2);
      else if (tol && distance(term, w, tol) <= tol) best = Math.max(best, 2);
    }
    if (!best) return 0;
    score += best;
  }
  return score;
}
