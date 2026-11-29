import { loadRootEnv } from "@learnity/config/load-env";
import { z } from "zod";

// Variables des scripts de base (drizzle-kit, seed) : l'URL directe, sans pooler.
// Les migrations ont besoin d'une vraie session PostgreSQL, que le pooler ne garantit pas.
loadRootEnv();

const schema = z.object({
  DATABASE_URL_UNPOOLED: z
    .url({
      error: (issue) =>
        issue.input === undefined ? "Obligatoire (voir .env.example)." : "Doit être une URL.",
    })
    .refine(
      (value) => /^postgres(ql)?:\/\//.test(value),
      "Doit commencer par postgres:// ou postgresql://.",
    )
    .refine(
      (value) => !new URL(value).hostname.includes("-pooler"),
      "Doit être l'URL directe (sans -pooler).",
    ),
  VERCEL_ENV: z.enum(["development", "preview", "production"]).optional(),
  // Mot de passe des comptes de démo du seed (facultatif, voir seed-data.ts).
  SEED_DEMO_PASSWORD: z.string().min(8, "8 caractères minimum.").optional(),
});

export function readDbScriptEnv() {
  const result = schema.safeParse(process.env);
  if (!result.success) {
    const lines = result.error.issues.map(
      (issue) => `  - ${issue.path.join(".")} : ${issue.message}`,
    );
    throw new Error(`Variables d'environnement invalides pour packages/db :\n${lines.join("\n")}`);
  }
  return result.data;
}
