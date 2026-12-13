// CAT-04 : fiche publique d'un cours publié. Le résultat est mis en cache en JSON côté web :
// aucune Date (les dates sont des chaînes ISO).
import type { CatalogCategory } from "./public-catalog";
import type { CourseFormat, CourseLevel, CoverTone, LessonType } from "./schemas";

/** Badge d'une leçon dans le programme (PRD § 4.1) : rang 1 public, 2–3 avec un compte gratuit. */
export type LessonBadge = "public_preview" | "free_preview" | "premium";

export type CoursePageLesson = {
  /** Segment d'URL du lecteur : `/apprendre/[cours]/[lecon]` (LRN-02). */
  slug: string;
  title: string;
  type: LessonType;
  badge: LessonBadge;
  /** Durée de la vidéo, en secondes ; null pour une leçon texte ou une vidéo pas encore encodée. */
  durationSec: number | null;
};

export type CoursePage = {
  slug: string;
  title: string;
  summary: string;
  domain: CatalogCategory | null;
  technology: CatalogCategory | null;
  level: CourseLevel;
  format: CourseFormat;
  objectives: string[];
  prerequisites: string[];
  tone: CoverTone;
  glyph: string;
  /** Prix de l'achat à vie en FCFA ; null = seulement avec Premium. */
  lifetimePrice: number | null;
  publishedAt: string | null;
  /** Publié depuis moins de NEW_COURSE_DAYS jours (badge « Nouveau »). */
  isNew: boolean;
  lessonCount: number;
  freeLessonCount: number;
  /** Somme des durées des vidéos, en secondes. */
  totalDurationSec: number;
  chapters: { title: string; lessons: CoursePageLesson[] }[];
  /** Première leçon en aperçu public (rang 1) : « Commencer les leçons gratuites ». */
  firstPreviewSlug: string | null;
};

export function lessonBadge(previewRank: number | null): LessonBadge {
  if (previewRank === 1) return "public_preview";
  if (previewRank !== null) return "free_preview";
  return "premium";
}
