import type { SessionUser } from "../accounts/auth-gateway";
import { isActiveUser } from "../accounts/policies";
import type { ChecklistItem, CourseOutline } from "./schemas";

/** Politique « propriétaire ou admin » (AGENTS.md). En V1, seule l'équipe crée des cours. */
export function canEditCourse(user: SessionUser | null, course: { ownerId: string }): boolean {
  if (!isActiveUser(user)) return false;
  return user.role === "admin" || user.id === course.ownerId;
}

/**
 * ADM-03 : liste de vérification avant publication. Un cours n'est publiable que si tout est coché.
 * Calculée côté serveur, affichée telle quelle dans l'éditeur de cours.
 */
export function getPublicationChecklist(course: CourseOutline): ChecklistItem[] {
  const lessons = course.chapters.flatMap((chapter) => chapter.lessons);
  const lessonReady = (lesson: (typeof lessons)[number]) =>
    lesson.type === "video" ? lesson.hasReadyVideo : lesson.hasTextContent;

  const items: ChecklistItem[] = [
    {
      id: "title",
      label: "Titre et résumé renseignés",
      done: hasText(course.title) && hasText(course.summary),
    },
    course.kind === "training"
      ? { id: "category", label: "Catégorie choisie", done: course.categoryId !== null }
      : { id: "academic_unit", label: "UE choisie", done: course.academicUnitId !== null },
    { id: "objectives", label: "Au moins un objectif", done: course.objectives.some(hasText) },
    {
      id: "chapters",
      label: "Au moins un chapitre, et une leçon dans chaque chapitre",
      done: course.chapters.length > 0 && course.chapters.every((c) => c.lessons.length > 0),
    },
    {
      id: "lessons_ready",
      label: "Chaque leçon a sa vidéo encodée ou son texte",
      done: lessons.length > 0 && lessons.every(lessonReady),
    },
  ];
  // Le renforcement n'a pas d'aperçu gratuit (BR-02) : la leçon d'aperçu ne concerne que les formations.
  if (course.kind === "training") {
    items.push({
      id: "preview",
      label: "Une leçon d'aperçu visible sans compte (aperçu 1)",
      done: lessons.some((lesson) => lesson.previewRank === 1),
    });
  }
  return items;
}

export function isPublishable(course: CourseOutline): boolean {
  return getPublicationChecklist(course).every((item) => item.done);
}

const hasText = (value: string) => value.trim().length > 0;
