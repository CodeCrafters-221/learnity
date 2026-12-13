import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CatalogView } from "@/features/catalog/catalog-view";
import { catalogQueryFromParams, type SearchParams } from "@/features/catalog/catalog-url";
import { getCatalogPage } from "@/lib/catalog";
import { catalogPath } from "@/lib/routes";
import { core } from "@/lib/server";
import { fr } from "@/messages/fr";

const t = fr.pages.catalog;

type Props = {
  params: Promise<{ slug: string; technologie: string }>;
  searchParams: Promise<SearchParams>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, technologie } = await params;
  const path = await core.catalog.resolveCatalogSlug(slug, technologie);
  if (path.kind !== "technology") return {};
  return {
    title: `${path.technology.name} · ${path.domain.name}`,
    description: t.domainDescription(path.technology.name),
    alternates: { canonical: catalogPath(path.domain.slug, path.technology.slug) },
  };
}

// CAT-05 : /cours/[domaine]/[technologie].
export default async function CatalogTechnologyPage({ params, searchParams }: Props) {
  const { slug, technologie } = await params;
  const page = await getCatalogPage({
    ...catalogQueryFromParams(await searchParams),
    domainSlug: slug,
    technologySlug: technologie,
  });
  if (!page) notFound();
  return <CatalogView page={page} />;
}
