// LRN-03 : assemblage pur de la page de leçon (programme, états, leçon suivante). Les lectures en
// base sont faites par le service ; ici, rien que des règles testables.
import { decideAccess, hasPaidAccess } from "./policies";
import type {
  Access,
  AccessDenial,
  Entitlement,
  LessonPage,
  ProgramLesson,
  ProgramLessonState,
} from "./schemas";

export type OutlineLesson = {
  id: string;
  slug: string;
  title: string;
  type: "video" | "text";
  previewRank: number | null;
};

/** Cours publié, chapitres et leçons dans l'ordre de l'éditeur. */
export type CourseOutline = {
  id: string;
  slug: string;
  title: string;
  kind: "training" | "reinforcement";
  chapters: { title: string; lessons: OutlineLesson[] }[];
};

export type LessonPageFrame = Omit<LessonPage, "content" | "imageUrls" | "video"> & {
  /** Leçon ouverte, pour lire son contenu si l'accès est accordé. */
  lessonId: string;
};

/**
 * Ce qui ouvrira la leçon. Un visiteur est refusé avec `login_required` partout ; dans le
 * programme, on affiche plutôt le droit payant quand un compte gratuit ne suffirait pas.
 */
function unlockedBy(lesson: OutlineLesson, reason: AccessDenial, kind: CourseOutline["kind"]) {
  if (reason !== "login_required") return reason;
  if (kind === "reinforcement") return "reinforcement_required";
  return lesson.previewRank === null ? "premium_required" : "login_required";
}

/** Page de la leçon `lessonSlug`, sans son contenu ; null si elle n'est pas dans le cours. */
export function buildLessonPage(input: {
  outline: CourseOutline;
  lessonSlug: string;
  userId: string | null;
  entitlements: Entitlement[];
  completedLessonIds: ReadonlySet<string>;
  now: Date;
}): LessonPageFrame | null {
  const { outline, lessonSlug, userId, entitlements, completedLessonIds, now } = input;
  const accessOf = (lesson: OutlineLesson): Access =>
    decideAccess(
      userId,
      {
        lessonId: lesson.id,
        courseId: outline.id,
        courseKind: outline.kind,
        previewRank: lesson.previewRank,
      },
      entitlements,
      now,
    );

  const flat = outline.chapters.flatMap((chapter, chapterIndex) =>
    chapter.lessons.map((lesson, lessonIndex) => ({
      lesson,
      chapterIndex,
      lessonIndex,
      access: accessOf(lesson),
    })),
  );
  const index = flat.findIndex((entry) => entry.lesson.slug === lessonSlug);
  const current = flat[index];
  if (!current) return null;

  // BR-13 : sans droit payant, aucune leçon n'est marquée terminée.
  const paid = hasPaidAccess(current.access);
  const stateOf = (lesson: OutlineLesson, access: Access): ProgramLessonState => {
    if (lesson.id === current.lesson.id) return "current";
    if (paid && completedLessonIds.has(lesson.id)) return "completed";
    return access.granted ? "available" : "locked";
  };
  const byId = new Map(flat.map((entry) => [entry.lesson.id, entry.access]));
  const programLesson = (lesson: OutlineLesson): ProgramLesson => {
    const access = byId.get(lesson.id) ?? accessOf(lesson);
    return {
      slug: lesson.slug,
      title: lesson.title,
      type: lesson.type,
      state: stateOf(lesson, access),
      lockedBy: access.granted ? null : unlockedBy(lesson, access.reason, outline.kind),
    };
  };
  const next = flat[index + 1];

  return {
    lessonId: current.lesson.id,
    course: {
      slug: outline.slug,
      title: outline.title,
      kind: outline.kind,
      lessonCount: flat.length,
    },
    lesson: {
      slug: current.lesson.slug,
      title: current.lesson.title,
      type: current.lesson.type,
      chapterNumber: current.chapterIndex + 1,
      numberInChapter: current.lessonIndex + 1,
    },
    chapters: outline.chapters.map((chapter) => ({
      title: chapter.title,
      lessons: chapter.lessons.map(programLesson),
    })),
    access: current.access,
    paid,
    completedCount: paid
      ? flat.filter((entry) => completedLessonIds.has(entry.lesson.id)).length
      : null,
    lockedCount: flat.filter((entry) => !entry.access.granted).length,
    next: next ? { slug: next.lesson.slug, title: next.lesson.title } : null,
  };
}
