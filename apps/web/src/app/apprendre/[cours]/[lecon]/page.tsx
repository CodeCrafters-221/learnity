import { NotFoundError } from "@learnity/core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { LessonView } from "@/features/course-player/lesson-view";
import { lessonPath } from "@/lib/routes";
import { core } from "@/lib/server";
import { getCurrentUser } from "@/lib/session";

type Props = { params: Promise<{ cours: string; lecon: string }> };

/** Page calculée pour l'apprenant connecté (ou le visiteur), une fois par requête. */
const loadLessonPage = cache(async (courseSlug: string, lessonSlug: string) => {
  const user = await getCurrentUser();
  try {
    return {
      user,
      page: await core.learning.getLessonPage(user?.id ?? null, courseSlug, lessonSlug),
    };
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { cours, lecon } = await params;
  const { page } = await loadLessonPage(cours, lecon);
  return {
    title: `${page.lesson.title} · ${page.course.title}`,
    alternates: { canonical: lessonPath(page.course.slug, page.lesson.slug) },
    // Seul un aperçu public est indexable ; le reste dépend du compte de l'apprenant.
    robots: page.access.granted && page.access.reason === "preview" ? undefined : { index: false },
  };
}

/**
 * LRN-01 à LRN-03 : lecteur de leçon. Accès calculé côté serveur par `getAccess` (BR-01) : une
 * leçon verrouillée n'envoie jamais son contenu.
 */
export default async function LessonPage({ params }: Props) {
  const { cours, lecon } = await params;
  const { page, user } = await loadLessonPage(cours, lecon);
  return <LessonView page={page} user={user} />;
}
