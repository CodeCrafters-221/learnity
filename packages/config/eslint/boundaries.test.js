// Vérifie que les frontières d'architecture d'AGENTS.md sont bien appliquées par ESLint.
// On lint du code fictif « comme s'il » était à tel chemin du dépôt (rien n'est écrit sur le disque).
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const eslint = new ESLint({ cwd: repoRoot });

async function restrictedImports(filePath, code) {
  const [result] = await eslint.lintText(code, { filePath: path.join(repoRoot, filePath) });
  return result.messages.filter((m) => m.ruleId === "no-restricted-imports");
}

// Le premier lintText charge toute la configuration ESLint (plugins Next, React, TypeScript) : lent.
describe("NFR-09 architecture boundaries", { timeout: 30_000 }, () => {
  it("forbids apps/web from importing packages/db", async () => {
    const errors = await restrictedImports(
      "apps/web/src/app/page.tsx",
      'import { db } from "@learnity/db";\nexport const x = db;\n',
    );
    expect(errors).toHaveLength(1);
  });

  it("forbids apps/web from using drizzle directly", async () => {
    const errors = await restrictedImports(
      "apps/web/src/actions/sign-up.ts",
      'import { eq } from "drizzle-orm";\nexport const x = eq;\n',
    );
    expect(errors).toHaveLength(1);
  });

  it("forbids packages/core from importing React or Next.js", async () => {
    const react = await restrictedImports(
      "packages/core/src/accounts/service.ts",
      'import { useState } from "react";\nexport const x = useState;\n',
    );
    const next = await restrictedImports(
      "packages/core/src/accounts/service.ts",
      'import { cookies } from "next/headers";\nexport const x = cookies;\n',
    );
    expect(react).toHaveLength(1);
    expect(next).toHaveLength(1);
  });

  it("only lets repository.ts reach the database inside packages/core", async () => {
    const code = 'import { db } from "@learnity/db";\nexport const x = db;\n';
    expect(await restrictedImports("packages/core/src/accounts/service.ts", code)).toHaveLength(1);
    expect(await restrictedImports("packages/core/src/accounts/repository.ts", code)).toHaveLength(
      0,
    );
  });

  it("lets apps/web import packages/core", async () => {
    const errors = await restrictedImports(
      "apps/web/src/app/page.tsx",
      'import * as core from "@learnity/core";\nexport const x = core;\n',
    );
    expect(errors).toHaveLength(0);
  });

  it("forbids packages/db from importing packages/core", async () => {
    const errors = await restrictedImports(
      "packages/db/src/seed.ts",
      'import * as core from "@learnity/core";\nexport const x = core;\n',
    );
    expect(errors).toHaveLength(1);
  });
});
