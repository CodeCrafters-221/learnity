import path from "node:path";

import { defineConfig, devices } from "@playwright/test";

const port = 3100;
const baseURL = `http://localhost:${port}`;

// Les e-mails partent dans ce dossier (transport « outbox ») : les tests y lisent les liens de
// vérification et de réinitialisation. Aucun e-mail réel n'est envoyé.
const outboxDir = path.resolve(import.meta.dirname, "e2e/.outbox");
// ADM-05 : fichiers envoyés pendant les tests (stockage local), à part de ceux du dev.
const storageDir = path.resolve(import.meta.dirname, "e2e/.storage");

// Les tests e2e utilisent la base de .env.local (ta branche Neon dev-<prénom>) : voir docs/DEPLOIEMENT.md.
export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL, trace: "on-first-retry" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    // Mobile d'abord : chaque page doit fonctionner à 390 px.
    {
      name: "mobile-390",
      use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: {
    command: `pnpm build && pnpm start --port ${port}`,
    url: baseURL,
    // Toujours un serveur neuf : il doit tourner avec le transport « outbox ».
    reuseExistingServer: false,
    timeout: 240_000,
    // Les liens des e-mails doivent pointer vers ce serveur de test, pas vers celui de .env.local.
    env: {
      EMAIL_TRANSPORT: "outbox",
      EMAIL_OUTBOX_DIR: outboxDir,
      STORAGE_DRIVER: "local",
      STORAGE_LOCAL_DIR: storageDir,
      BETTER_AUTH_URL: baseURL,
      NEXT_PUBLIC_APP_URL: baseURL,
    },
  },
});
