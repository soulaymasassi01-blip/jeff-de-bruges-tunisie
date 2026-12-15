import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { ADMIN, EDITOR, MARK, login, sql } from "./helpers";

test.afterAll(async () => {
  await sql`delete from quote_requests where company like ${MARK + "%"}`;
});

test("accès protégé : redirection vers la connexion, mauvais mot de passe refusé", async ({ page }) => {
  await page.goto("/admin/produits");
  await expect(page).toHaveURL(/\/admin\/connexion\?suite=/);
  await page.getByLabel("Adresse e-mail").fill(ADMIN.email);
  await page.getByLabel("Mot de passe").fill("mauvais-mot-de-passe-1");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByText(/identifiants incorrects|incorrect/i)).toBeVisible();
  await sql`update profiles set failed_logins = 0, locked_until = null where email = ${ADMIN.email}`;
});

test("tableau de bord : chiffres réels", async ({ page }) => {
  const [{ n }] = await sql<{ n: number }[]>`select count(*)::int n from products where status = 'published'`;
  await login(page);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("main")).toContainText(String(n));
});

test("produit : modifier un prix met à jour le site public, puis restauration", async ({ page }) => {
  const [v] = await sql<{ pid: string; slug: string; price: number; label: string }[]>`
    select p.id pid, p.slug, v.price_millimes price, v.label from products p join product_variants v on v.product_id = p.id
    where p.status = 'published' and v.price_millimes is not null order by p.sort_order, v.sort_order limit 1`;
  await login(page);
  await page.goto(`/admin/produits/${v.pid}`);
  const price = page.getByLabel("Prix (DT)").first();
  await price.fill("123,450");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText(/Produit enregistré/)).toBeVisible();
  await page.goto(`/produits/${v.slug}`);
  await expect(page.getByText("123,450 DT").first()).toBeVisible();
  const [log] = await sql<{ summary: string }[]>`select summary from audit_logs where entity = 'product' and entity_id = ${v.pid} order by created_at desc limit 1`;
  expect(log.summary).toBeTruthy();
  // Restauration du prix d'origine via l'interface
  await page.goto(`/admin/produits/${v.pid}`);
  await page.getByLabel("Prix (DT)").first().fill(`${Math.floor(v.price / 1000)},${String(v.price % 1000).padStart(3, "0")}`);
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText(/Produit enregistré/)).toBeVisible();
  const [after] = await sql<{ p: number }[]>`select price_millimes p from product_variants where product_id = ${v.pid} and label = ${v.label}`;
  expect(after.p).toBe(v.price);
});

test("produit : un prix illisible est refusé avec un message clair", async ({ page }) => {
  const [p] = await sql<{ id: string }[]>`select id from products where status = 'published' order by sort_order limit 1`;
  await login(page);
  await page.goto(`/admin/produits/${p.id}`);
  await page.getByLabel("Prix (DT)").first().fill("douze");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText(/prix/i).filter({ hasText: /invalide|illisible|format/i }).first()).toBeVisible();
});

test("demandes : changement de statut, note interne et export CSV", async ({ page }) => {
  const [{ id }] = await sql<{ id: string }[]>`insert into quote_requests (company, full_name, phone, email, products_wanted)
    values (${`${MARK} Demande`}, 'Client Test', '+216 71 000 000', 'client@exemple.test', '=HYPERLINK("x")') returning id`;
  await login(page);
  await page.goto("/admin/demandes");
  await Promise.all([page.waitForURL(`**/admin/demandes/devis/${id}`), page.getByRole("link", { name: new RegExp(`${MARK} Demande`) }).click()]);
  await page.getByLabel("Statut").selectOption("contacte");
  await page.getByLabel("Notes internes").fill("Rappelé le client.");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText(/Statut passé à « Contacté »/)).toBeVisible();
  const [row] = await sql<{ status: string; internal_notes: string }[]>`select status, internal_notes from quote_requests where id = ${id}`;
  expect(row).toEqual({ status: "contacte", internal_notes: "Rappelé le client." });
  await page.goto("/admin/demandes");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: /Exporter en CSV/ }).click()]);
  const csv = readFileSync((await dl.path())!, "utf8");
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  expect(csv).toContain(`${MARK} Demande`);
  expect(csv).toContain(`'=HYPERLINK`); // injection de formule neutralisée
});

test("import CSV : l'export réimporté est reconnu sans erreur ni changement de prix", async ({ page }) => {
  await login(page);
  await page.goto("/admin/import-export");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: /Catalogue \(CSV\)/ }).click()]);
  const path = (await dl.path())!;
  await page.locator('input[type="file"]').setInputFiles({ name: "catalogue.csv", mimeType: "text/csv", buffer: readFileSync(path) });
  await page.getByRole("button", { name: "Analyser le fichier" }).click();
  await expect(page.getByText(/Analyse terminée/)).toBeVisible();
  await expect(page.getByText("Erreurs bloquantes")).toHaveCount(0);
  await expect(page.locator("li").filter({ hasText: "Prix modifiés" })).toContainText("0");
});

test("import CSV : doublons et prix illisibles bloquent l'import", async ({ page }) => {
  await login(page);
  await page.goto("/admin/import-export");
  const bad = "produit_slug;produit_nom;variante_sku;variante_libelle;prix_dt\nnouveau-test;Nouveau test;SKU-X;Petit;12,5x\nnouveau-test;Nouveau test;SKU-X;Petit;10,000\n";
  await page.locator('input[type="file"]').setInputFiles({ name: "erreurs.csv", mimeType: "text/csv", buffer: Buffer.from(bad) });
  await page.getByRole("button", { name: "Analyser le fichier" }).click();
  await expect(page.getByText(/erreur\(s\) à corriger/)).toBeVisible();
  await expect(page.getByText(/en double/).first()).toBeVisible();
  await expect(page.getByText(/illisible/).first()).toBeVisible();
  expect((await sql`select 1 from products where slug = 'nouveau-test'`).length).toBe(0);
});

test("éditeur : pas d'accès aux réglages ni aux comptes", async ({ page }) => {
  await login(page, EDITOR);
  await page.goto("/admin/reglages");
  await expect(page).toHaveURL(/\/admin\?erreur=droits/);
  await page.goto("/admin/utilisateurs");
  await expect(page).toHaveURL(/\/admin\?erreur=droits/);
  await expect(page.getByRole("link", { name: "Réglages" })).toHaveCount(0);
});

test("déconnexion : la session est révoquée", async ({ page }) => {
  await login(page);
  await page.getByRole("button", { name: /déconnexion|se déconnecter/i }).first().click();
  await expect(page).toHaveURL(/\/admin\/connexion/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/connexion/);
});

test("médiathèque : téléversement converti en WebP, texte alternatif, suppression", async ({ page }) => {
  const sharp = (await import("sharp")).default;
  const png = await sharp({ create: { width: 640, height: 480, channels: 3, background: { r: 110, g: 60, b: 40 } } }).png().toBuffer();
  await login(page);
  await page.goto("/admin/medias");
  await page.locator('input[name="files"]').setInputFiles({ name: "e2e-test-visuel.png", mimeType: "image/png", buffer: png });
  await page.getByRole("button", { name: "Téléverser" }).click();
  await expect(page.getByText("1 fichier(s) ajouté(s) à la médiathèque.")).toBeVisible();
  const [m] = await sql<{ id: string; mime_type: string; width: number }[]>`select id, mime_type, width from media where filename ilike 'e2e-test-visuel%' order by created_at desc limit 1`;
  expect(m.mime_type).toBe("image/webp");
  await page.goto(`/admin/medias/${m.id}`);
  await page.getByLabel(/Texte alternatif/).fill("Visuel de test");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Informations enregistrées.")).toBeVisible();
  await page.getByRole("button", { name: "Supprimer" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Supprimer" }).click();
  await expect(page).toHaveURL(/\/admin\/medias\?ok=supprime/);
  expect((await sql`select 1 from media where id = ${m.id}`).length).toBe(0);
});

test("réglages : le bouton WhatsApp n'apparaît qu'une fois le numéro confirmé", async ({ page }) => {
  const [p] = await sql<{ slug: string }[]>`select slug from products where status = 'published' order by sort_order limit 1`;
  const before = await sql<{ value: unknown }[]>`select value from site_settings where key = 'whatsapp'`;
  try {
    await login(page);
    await page.goto("/admin/reglages#whatsapp");
    const card = page.locator("form").filter({ has: page.getByLabel("Numéro WhatsApp") });
    await card.getByLabel("Numéro WhatsApp").fill("+216 99 000 000");
    await card.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByText("Réglages « WhatsApp » enregistrés.")).toBeVisible();
    await page.goto(`/produits/${p.slug}`);
    await expect(page.locator('a[href*="wa.me"]')).toHaveCount(0);
    await page.goto("/admin/reglages#whatsapp");
    await card.getByRole("checkbox").check();
    await card.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByText("Réglages « WhatsApp » enregistrés.")).toBeVisible();
    await page.goto(`/produits/${p.slug}`);
    await expect(page.locator('a[href*="wa.me/21699000000"]').first()).toBeVisible();
  } finally {
    // Restauration via l'interface, pour que le cache des pages publiques soit invalidé
    const prev = (before[0]?.value ?? { number: "", confirmed: false }) as { number: string; confirmed: boolean };
    await page.goto("/admin/reglages#whatsapp");
    const card = page.locator("form").filter({ has: page.getByLabel("Numéro WhatsApp") });
    await card.getByLabel("Numéro WhatsApp").fill(prev.number);
    await card.getByRole("checkbox").setChecked(prev.confirmed);
    await card.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByText("Réglages « WhatsApp » enregistrés.")).toBeVisible();
  }
});

test("utilisateurs : création d'un compte avec lien d'activation, dernier admin protégé", async ({ page }) => {
  const email = "e2e-nouveau@exemple.test";
  await sql`delete from profiles where email = ${email}`;
  await login(page);
  await page.goto("/admin/utilisateurs");
  const form = page.locator("form").filter({ has: page.getByRole("button", { name: "Créer le compte" }) });
  await form.getByLabel("Nom").fill("Compte Test");
  await form.getByLabel("E-mail").fill(email);
  await form.getByRole("button", { name: "Créer le compte" }).click();
  await expect(page.getByText(/admin\/reinitialiser\?jeton=/)).toBeVisible();
  const [u] = await sql<{ role: string }[]>`select role from profiles where email = ${email}`;
  expect(u.role).toBe("editor");
  await sql`delete from profiles where email = ${email}`;
  // Un administrateur ne peut pas se retirer ses propres droits
  const mine = page.locator("li").filter({ hasText: ADMIN.email }).locator("form").first();
  await mine.getByLabel("Rôle").selectOption("editor");
  await mine.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText(/ne pouvez pas retirer vos propres droits/)).toBeVisible();
  expect((await sql<{ role: string }[]>`select role from profiles where email = ${ADMIN.email}`)[0].role).toBe("admin");
});
