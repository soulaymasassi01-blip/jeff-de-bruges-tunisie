import { defineConfig, devices } from "@playwright/test";

/**
 * Tests de bout en bout. Prérequis : base locale migrée et peuplée (npm run db:setup).
 * Le serveur est démarré automatiquement (ou réutilisé s'il tourne déjà sur le port 3000).
 * Les tests créent leurs propres comptes de test (tests/e2e/global-setup.ts) et nettoient leurs données.
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "test-results/rapport" }]],
  globalSetup: "./tests/e2e/global-setup.ts",
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000", locale: "fr-FR", timezoneId: "Africa/Tunis", reducedMotion: "reduce" },
  projects: [
    { name: "bureau", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 900 } }, testIgnore: /mobile\.spec/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /mobile\.spec/ },
  ],
  webServer: { command: "npm run dev", url: "http://localhost:3000", reuseExistingServer: true, timeout: 180_000 },
});
