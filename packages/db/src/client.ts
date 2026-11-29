import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema/index.ts";

/**
 * Client Drizzle sur PostgreSQL (Neon). Seul packages/core l'utilise, depuis ses repository.ts.
 * L'application passe l'URL « pooled » (DATABASE_URL) ; les scripts de migration et de seed, l'URL directe.
 */
export function createDb(url: string, options: { maxConnections?: number } = {}) {
  const client = postgres(url, {
    // Fonctions serverless : peu de connexions par instance, le pooler de Neon fait le reste.
    max: options.maxConnections ?? 5,
    // Le pooler de Neon (PgBouncer, mode transaction) ne gère pas les requêtes préparées nommées.
    prepare: false,
  });
  const db = drizzle({ client, schema, casing: "snake_case" });
  return { db, close: () => client.end() };
}

export type Database = ReturnType<typeof createDb>["db"];
