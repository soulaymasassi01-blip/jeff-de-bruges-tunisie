import { expect, test } from "@playwright/test";
import { MARK, sql } from "./helpers";

test.afterAll(async () => {
  await sql`delete from quote_requests where company like ${MARK + "%"}`;
  await sql`delete from contact_messages where full_name like ${MARK + "%"}`;
});

test("devis : erreurs de validation puis envoi enregistré en base", async ({ page }) => {
  await page.goto("/cadeaux-entreprise#devis");
  const form = page.locator("form").filter({ has: page.getByLabel("Société") });
  await form.getByLabel("Société").fill(`${MARK} Société`);
  await form.getByRole("button", { name: /envoyer/i }).click();
  // Champs requis manquants : le navigateur bloque ou le serveur renvoie des erreurs ; la saisie est conservée
  await expect(form.getByLabel("Société")).toHaveValue(`${MARK} Société`);
  await form.getByLabel("Nom et prénom").fill("Test Automatique");
  await form.getByLabel("Téléphone").fill("+216 71 000 000");
  await form.getByLabel("E-mail").fill("e2e@exemple.test");
  await form.getByLabel("Produits souhaités").fill("20 ballotins n°2");
  await form.getByRole("checkbox", { name: /j’accepte|accepte/i }).check();
  await page.waitForTimeout(3500); // délai anti-robot minimal
  await form.getByRole("button", { name: /envoyer/i }).click();
  await expect(page.getByText(/demande de devis a bien été enregistrée/i)).toBeVisible();
  const [row] = await sql<{ status: string; products_wanted: string }[]>`select status, products_wanted from quote_requests where company = ${`${MARK} Société`}`;
  expect(row).toMatchObject({ status: "nouveau", products_wanted: "20 ballotins n°2" });
});

test("contact : message enregistré en base", async ({ page }) => {
  await page.goto("/contact");
  const form = page.locator("form").filter({ has: page.getByLabel("Objet") });
  await form.getByLabel("Nom et prénom").fill(`${MARK} Contact`);
  await form.getByLabel("E-mail").fill("e2e@exemple.test");
  await form.getByLabel("Message").fill("Bonjour, ceci est un message de test automatique.");
  await form.getByRole("checkbox", { name: /accepte/i }).check();
  await page.waitForTimeout(3500);
  await form.getByRole("button", { name: /envoyer/i }).click();
  await expect(page.getByText(/message a bien été envoyé/i)).toBeVisible();
  expect((await sql`select 1 from contact_messages where full_name = ${`${MARK} Contact`}`).length).toBe(1);
});

test("anti-spam : un robot qui remplit le champ caché n'est pas enregistré", async ({ page }) => {
  await page.goto("/contact");
  const form = page.locator("form").filter({ has: page.getByLabel("Objet") });
  await form.getByLabel("Nom et prénom").fill(`${MARK} Robot`);
  await form.getByLabel("E-mail").fill("robot@exemple.test");
  await form.getByLabel("Message").fill("Spam automatique.");
  await form.getByRole("checkbox", { name: /accepte/i }).check();
  await form.locator('input[name="website"]').evaluate((el: HTMLInputElement) => { el.value = "http://spam.example"; });
  await page.waitForTimeout(3500);
  await form.getByRole("button", { name: /envoyer/i }).click();
  await expect(page.getByText(/bien été envoyée/i)).toBeVisible();
  expect((await sql`select 1 from contact_messages where full_name = ${`${MARK} Robot`}`).length).toBe(0);
});
