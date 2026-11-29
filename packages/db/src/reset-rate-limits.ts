// Vide les compteurs de limitation de débit. Utilisé avant les tests e2e, qui rejouent
// connexions et demandes de mot de passe sur les mêmes comptes de démo d'un lancement à l'autre.
// Jamais en production.
import { createDb } from "./client.ts";
import { readDbScriptEnv } from "./env.ts";
import { rateLimits } from "./schema/index.ts";

const env = readDbScriptEnv();
if (env.VERCEL_ENV === "production") {
  throw new Error("Les compteurs de limitation de la production ne se vident jamais par script.");
}

const { db, close } = createDb(env.DATABASE_URL_UNPOOLED, { maxConnections: 1 });
try {
  await db.delete(rateLimits);
} finally {
  await close();
}
