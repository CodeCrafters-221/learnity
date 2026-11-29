// Commande de build sur Vercel (apps/web/vercel.json). Lancée depuis apps/web.
// 1. Applique les migrations sur la base de l'environnement (branche Neon de la preview, ou production).
// 2. Preview seulement : rejoue le seed (référentiel UNCHK et comptes de démo) pour pouvoir tester.
// 3. Construit l'application.
// Une étape en échec arrête le déploiement : l'ancienne version reste en ligne.
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const repoRoot = resolve(import.meta.dirname, "../../..");
const isPreview = process.env.VERCEL_ENV === "preview";

function run(command) {
  console.info(`\n> ${command}`);
  const result = spawnSync(command, { cwd: repoRoot, stdio: "inherit", shell: true });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!process.env.DATABASE_URL_UNPOOLED) {
  console.error(
    "DATABASE_URL_UNPOOLED manque : relie l'intégration Neon au projet Vercel (voir docs/DEPLOIEMENT.md).",
  );
  process.exit(1);
}

run("pnpm --filter @learnity/db db:migrate");
if (isPreview) run("pnpm --filter @learnity/db db:seed");
run("pnpm turbo run build --filter=@learnity/web");
