import type { Metadata } from "next";

import { CatalogView } from "@/features/catalog/catalog-view";
import { catalogQueryFromParams, type SearchParams } from "@/features/catalog/catalog-url";
import { getCatalogPage } from "@/lib/catalog";
import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

const t = fr.pages.catalog;

export const metadata: Metadata = {
  title: t.metaTitle,
  description: t.description,
  alternates: { canonical: routes.catalog },
};

// CAT-02 : catalogue public, filtres dans l'URL (/cours?niveau=debutant…).
export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const page = await getCatalogPage(catalogQueryFromParams(await searchParams));
  // Sans chemin, le catalogue existe toujours.
  if (!page) throw new Error("Catalogue indisponible");
  return <CatalogView page={page} />;
}
