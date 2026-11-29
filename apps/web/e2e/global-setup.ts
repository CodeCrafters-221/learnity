import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";

// Avant les tests : boîte d'e-mails vide, seed rejoué (référentiel UNCHK, comptes de démo remis
// à leur mot de passe d'origine) et compteurs de limitation vidés. Les deux scripts refusent la production.
export default function globalSetup() {
  rmSync(path.resolve(import.meta.dirname, ".outbox"), { recursive: true, force: true });
  const repoRoot = path.resolve(import.meta.dirname, "../../..");
  for (const script of ["db:seed", "db:reset-rate-limits"]) {
    execSync(`pnpm --filter @learnity/db ${script}`, { cwd: repoRoot, stdio: "ignore" });
  }
}
