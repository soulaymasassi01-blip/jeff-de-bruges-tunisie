/** Légende et familles relevées dans le catalogue 2026/2027 (p.3-4, 8-9). Source : data/catalogue/catalogue.json */
export const ALLERGENS: Record<number, string> = {
  1: "Gluten (blé, orge)", 2: "Œuf", 3: "Arachides", 4: "Soja", 5: "Lait et lactose", 6: "Graines de sésame",
  7: "Fruits à coque (noisettes, amandes, noix, noix de pécan, pistaches)",
};
export const FAMILIES: { key: string; name: string; cacao: string; page: number }[] = [
  { key: "blanc", name: "Chocolats blancs", cacao: "25 % cacao*", page: 3 },
  { key: "lait", name: "Chocolats au lait", cacao: "35 % cacao minimum*", page: 3 },
  { key: "noir", name: "Chocolats noirs", cacao: "60 % cacao minimum*", page: 4 },
  { key: "gianduja", name: "Les Giandujas", cacao: "", page: 8 },
  { key: "dessert", name: "Les Divins Desserts", cacao: "", page: 9 },
];
