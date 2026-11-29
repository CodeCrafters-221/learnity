import { loadRootEnv } from "@learnity/config/load-env";
import type { NextConfig } from "next";

// Un seul fichier d'environnement pour tout le monorepo, à la racine (.env.local, puis .env).
// Next.js ne lit que le dossier apps/web : on charge donc les fichiers de la racine ici.
loadRootEnv();

const nextConfig: NextConfig = {
  // Les packages du monorepo sont publiés en TypeScript source : Next les compile.
  transpilePackages: ["@learnity/core", "@learnity/db", "@learnity/ui"],
  poweredByHeader: false,
};

export default nextConfig;
