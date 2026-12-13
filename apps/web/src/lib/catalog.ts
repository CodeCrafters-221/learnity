import "server-only";

import type { CatalogPage, CatalogQueryInput, CoursePage } from "@learnity/core";
import { unstable_cache, updateTag } from "next/cache";

import { core } from "@/lib/server";

// NFR-02 : le catalogue public est mis en cache et rafraîchi quand l'admin change un cours ou une
// catégorie (updateTag), au plus tard après une heure.
const CATALOG_TAG = "catalogue";
// À changer quand la forme de `CatalogPage` change : le cache survit aux déploiements.
const CACHE_VERSION = "1";

export function getCatalogPage(input: CatalogQueryInput): Promise<CatalogPage | null> {
  return unstable_cache(
    () => core.catalog.getCatalog(input),
    ["catalogue", CACHE_VERSION, JSON.stringify(input)],
    {
      tags: [CATALOG_TAG],
      revalidate: 3600,
    },
  )();
}

/** CAT-04 : fiche d'un cours publié, mise en cache avec le catalogue. */
export function getCoursePage(slug: string): Promise<CoursePage | null> {
  return unstable_cache(
    () => core.catalog.getCoursePage(slug),
    ["fiche-cours", CACHE_VERSION, slug],
    {
      tags: [CATALOG_TAG],
      revalidate: 3600,
    },
  )();
}

/** À appeler dans une Server Action après toute écriture qui change le catalogue public. */
export function refreshCatalog(): void {
  updateTag(CATALOG_TAG);
}
