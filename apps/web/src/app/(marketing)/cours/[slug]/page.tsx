import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { CatalogView } from "@/features/catalog/catalog-view";
import { catalogQueryFromParams, type SearchParams } from "@/features/catalog/catalog-url";
import { CourseJsonLd } from "@/features/catalog/course-json-ld";
import { CourseView } from "@/features/catalog/course-view";
import { getCatalogPage, getCoursePage } from "@/lib/catalog";
import { env } from "@/lib/env";
import { catalogPath, coursePath } from "@/lib/routes";
import { core } from "@/lib/server";
import { fr } from "@/messages/fr";

const t = fr.pages.catalog;

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const path = await core.catalog.resolveCatalogSlug(slug);
  if (path.kind === "domain") {
    return {
      title: path.domain.name,
      description: t.domainDescription(path.domain.name),
      alternates: { canonical: catalogPath(path.domain.slug) },
    };
  }
  if (path.kind !== "course") return {};
  const course = await getCoursePage(slug);
  if (!course) return {};
  const description = course.summary || course.title;
  return {
    title: course.title,
    description,
    alternates: { canonical: coursePath(course.slug) },
    openGraph: { title: course.title, description, type: "website", locale: "fr_SN" },
  };
}

/**
 * CAT-05 : `/cours/[slug]` désigne un domaine (liste filtrée), une technologie (redirigée vers
 * `/cours/[domaine]/[technologie]`) ou un cours (fiche CAT-04). Un slug est unique entre les deux.
 */
export default async function CatalogSlugPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const path = await core.catalog.resolveCatalogSlug(slug);
  if (path.kind === "technology") {
    permanentRedirect(catalogPath(path.domain.slug, path.technology.slug));
  }
  if (path.kind === "course") {
    // Brouillon, annonce « Bientôt » ou cours supprimé : pas de fiche publique.
    const course = await getCoursePage(slug);
    if (!course) notFound();
    return (
      <>
        <CourseJsonLd course={course} siteUrl={env.NEXT_PUBLIC_APP_URL} />
        <CourseView course={course} />
      </>
    );
  }
  if (path.kind !== "domain") notFound();
  const page = await getCatalogPage({
    ...catalogQueryFromParams(await searchParams),
    domainSlug: path.domain.slug,
  });
  if (!page) notFound();
  return <CatalogView page={page} />;
}
