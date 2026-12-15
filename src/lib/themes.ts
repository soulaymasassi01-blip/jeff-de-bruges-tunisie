/**
 * Identités visuelles des collections, relevées sur les fonds des pages du catalogue.
 * bg = fond, fg = texte, accent = filet / eyebrow. Toutes les paires bg/fg respectent un contraste AA.
 */
export type Theme = { bg: string; fg: string; accent: string; label: string };
export const THEMES: Record<string, Theme> = {
  turquoise: { bg: "#5abac3", fg: "#22110b", accent: "#441003", label: "Turquoise ballotin (p.5)" },
  ciel: { bg: "#e4f0f2", fg: "#2a1a14", accent: "#016a6d", label: "Bleu ciel (p.6)" },
  caramel: { bg: "#2c1818", fg: "#f7f1e8", accent: "#cd782a", label: "Espresso & cuivre (p.7)" },
  pastel: { bg: "#f6dfe1", fg: "#2a1a14", accent: "#9b3b2f", label: "Pastels Giandujas (p.8)" },
  lavande: { bg: "#dedae6", fg: "#2a1a14", accent: "#7a3b14", label: "Lavande Divins Desserts (p.9)" },
  framboise: { bg: "#c08c50", fg: "#22110b", accent: "#5a0f2c", label: "Or Juliettes (p.10)" },
  creme: { bg: "#f2e6d8", fg: "#2a1a14", accent: "#7a4a1d", label: "Crème céramique blanche (p.11-15)" },
  canard: { bg: "#543028", fg: "#f7f1e8", accent: "#5abac3", label: "Chocolat & bleu canard (p.16-18)" },
  ambre: { bg: "#3a1d14", fg: "#f7f1e8", accent: "#d9a35b", label: "Ambre verre soufflé (p.19-20)" },
  cuivre: { bg: "#f0c498", fg: "#2a1a14", accent: "#7a3b14", label: "Cuivre (p.25)" },
  bois: { bg: "#ece4e0", fg: "#2a1a14", accent: "#6b3a1d", label: "Bois clair (p.26)" },
  chocolat: { bg: "#441003", fg: "#f7f1e8", accent: "#5abac3", label: "Chocolat" },
};
export const theme = (key: string): Theme => THEMES[key] ?? THEMES.chocolat;
