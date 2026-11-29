import "server-only";

import { notFound } from "next/navigation";

/**
 * Garde de l'espace admin (ADM-01), appelée par le layout `admin/` et, plus tard, par chaque
 * Server Action d'administration.
 *
 * Fermé par défaut : tant que l'authentification n'existe pas, personne n'est admin et
 * l'espace répond 404 (on ne révèle pas qu'il existe). Le bloc auth remplacera ce corps par la
 * lecture de la session et la vérification de `role === "admin"` côté serveur.
 */
export async function requireAdmin(): Promise<void> {
  notFound();
}
