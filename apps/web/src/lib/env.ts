import "server-only";

import { parseEnv } from "./env-schema";

// Validé une seule fois, au démarrage du serveur (voir src/instrumentation.ts) :
// une variable manquante fait échouer le démarrage au lieu d'une requête au hasard.
// Ne jamais importer ce fichier depuis un composant client : `server-only` le refuse au build.
export const env = parseEnv(process.env);
