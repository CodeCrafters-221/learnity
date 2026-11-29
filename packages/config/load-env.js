// Charge les variables d'environnement de la racine du monorepo : .env.local, puis .env.
// Utilisé par next.config.ts (apps/web) et drizzle.config.ts / seed (packages/db).
// Une variable déjà définie (Vercel, CI, terminal) n'est jamais écrasée, et .env.local gagne sur .env.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(fileURLToPath(new URL(".", import.meta.url)), "../..");

export function loadRootEnv() {
  for (const file of [".env.local", ".env"]) {
    try {
      process.loadEnvFile(resolve(repoRoot, file));
    } catch (error) {
      // Fichier absent : normal sur Vercel et en CI, où les variables viennent de l'environnement.
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
    }
  }
}
