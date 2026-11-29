import path from "node:path";

import type { NextConfig } from "next";

// Un seul .env pour tout le monorepo, à la racine (l'app et packages/db en ont besoin).
// Next.js ne lit que le dossier apps/web : on charge donc le fichier racine ici.
// Les variables déjà définies (Vercel, CI) ne sont jamais écrasées. Absent sur Vercel : normal.
try {
  process.loadEnvFile(path.resolve(import.meta.dirname, "../../.env"));
} catch (error) {
  if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
}

const nextConfig: NextConfig = {
  // Les packages du monorepo sont publiés en TypeScript source : Next les compile.
  transpilePackages: ["@learnity/core", "@learnity/ui"],
  poweredByHeader: false,
};

export default nextConfig;
