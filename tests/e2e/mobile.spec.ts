import { expect, test } from "@playwright/test";

for (const path of ["/", "/catalogue", "/cadeaux-entreprise", "/boutiques", "/contact", "/nos-chocolats"]) {
  test(`mobile : pas de défilement horizontal sur ${path}`, async ({ page }) => {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
}

test("mobile : menu, appel direct et panneau de filtres", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  const menu = page.locator("#menu-mobile");
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await page.goto("/catalogue");
  await page.getByRole("button", { name: /filtres/i }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
