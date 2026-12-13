import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { CatalogView } from "@/features/catalog/catalog-view";
import { catalogQueryFromParams, type SearchParams } from "@/features/catalog/catalog-url";
import { getCatalogPage } from "@/lib/catalog";
import { catalogPath } from "@/lib/routes";
import { core } from "@/lib/server";
import { fr } from "@/messages/fr";

const t = fr.pages.catalog;

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const path = await core.catalog.resolveCatalogSlug(slug);
  if (path.kind !== "domain") return {};
  return {
    title: path.domain.name,
    description: t.domainDescription(path.domain.name),
    alternates: { canonical: catalogPath(path.domain.slug) },
  };
}

/**
 * CAT-05 : `/cours/[slug]` désigne un domaine (liste filtrée), une technologie (redirigée vers
 * `/cours/[domaine]/[technologie]`) ou un cours (fiche, bloc CAT-04).
 */
export default async function CatalogSlugPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const path = await core.catalog.resolveCatalogSlug(slug);
  if (path.kind === "technology") {
    permanentRedirect(catalogPath(path.domain.slug, path.technology.slug));
  }
  // La fiche cours arrive avec CAT-04 (bloc 8).
  if (path.kind !== "domain") notFound();
  const page = await getCatalogPage({
    ...catalogQueryFromParams(await searchParams),
    domainSlug: path.domain.slug,
  });
  if (!page) notFound();
  return <CatalogView page={page} />;
}
