import { expect, test } from "@playwright/test";
import { sql } from "./helpers";

test("accueil : hero, navigation, boutiques et lien vers le site français", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("L’art du chocolat");
  await expect(page.getByRole("navigation", { name: "Navigation principale" })).toBeVisible();
  await expect(page.getByText("34, rue Ahmed Tlili").first()).toBeVisible();
  await expect(page.locator('a[href^="tel:+21699636562"]').first()).toBeAttached();
  await expect(page.locator('footer a[href*="jeff-de-bruges.com"]')).toBeVisible();
});

test("aucun lien interne cassé sur les pages principales", async ({ page, request }) => {
  const seen = new Set<string>();
  for (const path of ["/", "/catalogue", "/collections", "/cadeaux-entreprise", "/boutiques", "/nos-chocolats", "/idees-cadeaux"]) {
    await page.goto(path, { waitUntil: "domcontentloaded" }); // seuls les liens du HTML nous intéressent
    const hrefs = await page.locator("a[href^='/']").evaluateAll((as) => as.map((a) => a.getAttribute("href")!.split("#")[0]).filter(Boolean));
    for (const h of hrefs) seen.add(h);
  }
  const broken: string[] = [];
  for (const h of seen) {
    if (h.startsWith("/catalogue-pdf")) continue; // 404 voulu tant que le PDF n'est pas publié
    const r = await request.get(h, { maxRedirects: 3 });
    if (r.status() >= 400) broken.push(`${h} → ${r.status()}`);
  }
  expect(broken).toEqual([]);
});

test("catalogue : recherche tolérante, filtre budget, réinitialisation", async ({ page }) => {
  await page.goto("/catalogue");
  const count = page.getByText(/\d+ produits?/).first();
  await expect(count).toBeVisible();
  await page.getByPlaceholder("Ballotin, gianduja, céramique…").fill("gianduija");
  await expect(page).toHaveURL(/q=gianduija/);
  await expect(page.locator("article, li").filter({ hasText: /gianduja/i }).first()).toBeVisible();
  await page.goto("/catalogue?budget=lt50");
  const prices = await page.getByText(/\d+,\d{3}\sDT/).allTextContents();
  expect(prices.length).toBeGreaterThan(0);
  for (const p of prices) {
    const n = Number(p.match(/(\d[\d\s]*),(\d{3})/)![1].replace(/\s/g, ""));
    expect(n).toBeLessThan(50);
  }
});

test("fiche produit : prix en DT issu de la base, variantes, actions", async ({ page }) => {
  const [p] = await sql<{ slug: string; name: string; price: number }[]>`
    select p.slug, p.name, min(v.price_millimes)::int price from products p join product_variants v on v.product_id = p.id
    where p.status = 'published' and v.price_millimes is not null group by p.id having count(v.id) > 1 order by p.sort_order limit 1`;
  await page.goto(`/produits/${p.slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(p.name);
  const expected = `${Math.floor(p.price / 1000)},${String(p.price % 1000).padStart(3, "0")} DT`;
  await expect(page.getByText(expected).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /demander un devis/i })).toHaveAttribute("href", new RegExp(`produit=`));
  // Pas de bouton WhatsApp tant qu'aucun numéro n'est confirmé
  await expect(page.locator('a[href*="wa.me"]')).toHaveCount(0);
});

test("guide des chocolats : aucun prix affiché", async ({ page }) => {
  await page.goto("/nos-chocolats");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("main")).not.toContainText(" DT");
});

test("boutiques : pas d'horaires inventés, pas de carte non vérifiée", async ({ page }) => {
  const stores = await sql<{ opening_hours: string; location_verified: boolean }[]>`select opening_hours, location_verified from stores where is_published`;
  await page.goto("/boutiques");
  if (stores.every((s) => !s.opening_hours)) await expect(page.getByText(/Appelez la boutique/i).first()).toBeVisible();
  if (stores.every((s) => !s.location_verified)) await expect(page.locator("iframe")).toHaveCount(0);
});

test("pages inconnues et fichiers non référencés : 404", async ({ request }) => {
  expect((await request.get("/produits/n-existe-pas")).status()).toBe(404);
  const trav = await request.get("/fichiers/..%2F..%2F.env.local");
  expect([400, 404]).toContain(trav.status());
  expect(await trav.text()).not.toContain("DATABASE_URL");
  expect((await request.get("/catalogue-pdf", { maxRedirects: 0 })).status()).toBe(404);
});

test("SEO : sitemap, robots, métadonnées", async ({ page, request }) => {
  const sm = await (await request.get("/sitemap.xml")).text();
  expect(sm).toContain("/produits/");
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /admin");
  await page.goto("/");
  await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
});
