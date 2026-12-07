// Point d'entrée de packages/db. Réservé à packages/core (repository.ts) : ESLint l'interdit ailleurs.
export { createDb, type Database } from "./client.ts";
export * from "./schema/index.ts";

// Opérateurs de requête réexportés : packages/core les prend ici, pour n'avoir qu'une seule copie
// de drizzle-orm (deux copies ont des types incompatibles).
export {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  gte,
  inArray,
  isNull,
  or,
  sql,
} from "drizzle-orm";
// Alias de table pour joindre une table à elle-même (ex. technologie › domaine).
export { alias } from "drizzle-orm/pg-core";
