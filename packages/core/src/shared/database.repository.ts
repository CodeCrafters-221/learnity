import { createDb, type Database } from "@learnity/db";

// Un client par processus et par URL : les fonctions serverless réutilisent la connexion
// d'un appel à l'autre au lieu d'en ouvrir une à chaque requête.
const clients = new Map<string, Database>();

export function getDatabase(url: string): Database {
  let db = clients.get(url);
  if (!db) {
    db = createDb(url).db;
    clients.set(url, db);
  }
  return db;
}

export type { Database };
