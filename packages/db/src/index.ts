// Point d'entrée de packages/db. Réservé à packages/core (repository.ts) : ESLint l'interdit ailleurs.
export { createDb, type Database } from "./client.ts";
export * from "./schema/index.ts";
