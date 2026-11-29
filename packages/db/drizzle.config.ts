import { defineConfig } from "drizzle-kit";

import { readDbScriptEnv } from "./src/env.ts";

const env = readDbScriptEnv();

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema/index.ts",
  // Migrations SQL versionnées : ne jamais modifier une migration déjà appliquée (AGENTS.md).
  out: "./drizzle",
  casing: "snake_case",
  dbCredentials: { url: env.DATABASE_URL_UNPOOLED },
  strict: true,
  verbose: true,
});
