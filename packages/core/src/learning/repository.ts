import {
  and,
  asc,
  chapters,
  courses,
  entitlements,
  eq,
  isNull,
  lessonProgress,
  lessons,
} from "@learnity/db";

import type { Database } from "../shared/database.repository";
import type { CourseOutline } from "./lesson-page";
import type { Entitlement, LessonForAccess } from "./schemas";

export type LearningRepository = {
  /** Leçon d'un cours publié et non supprimé ; null sinon. */
  findLessonForAccess(lessonId: string): Promise<LessonForAccess | null>;
  /** Droits non révoqués de l'apprenant ; la période est vérifiée par `isActiveEntitlement`. */
  listEntitlements(userId: string): Promise<Entitlement[]>;
  /** Cours publié et non supprimé, avec chapitres et leçons dans l'ordre ; null sinon. */
  findCourseOutline(courseSlug: string): Promise<CourseOutline | null>;
  /** Résumé enregistré de la leçon (JSON Tiptap), tel quel : validé par l'appelant. */
  getLessonContent(lessonId: string): Promise<unknown>;
  listCompletedLessonIds(userId: string, courseId: string): Promise<string[]>;
};

// Seul fichier du module qui parle à la base (AGENTS.md, règle 3).
export function createLearningRepository(db: Database): LearningRepository {
  return {
    async findLessonForAccess(lessonId) {
      const [row] = await db
        .select({
          lessonId: lessons.id,
          courseId: lessons.courseId,
          courseKind: courses.kind,
          previewRank: lessons.previewRank,
        })
        .from(lessons)
        .innerJoin(courses, eq(courses.id, lessons.courseId))
        .where(
          and(eq(lessons.id, lessonId), eq(courses.status, "published"), isNull(courses.deletedAt)),
        );
      return row ?? null;
    },

    listEntitlements: (userId) =>
      db
        .select({
          id: entitlements.id,
          scope: entitlements.scope,
          courseId: entitlements.courseId,
          source: entitlements.source,
          startsAt: entitlements.startsAt,
          endsAt: entitlements.endsAt,
          revokedAt: entitlements.revokedAt,
        })
        .from(entitlements)
        .where(and(eq(entitlements.userId, userId), isNull(entitlements.revokedAt))),

    async findCourseOutline(courseSlug) {
      const [course] = await db
        .select({ id: courses.id, slug: courses.slug, title: courses.title, kind: courses.kind })
        .from(courses)
        .where(
          and(
            eq(courses.slug, courseSlug),
            eq(courses.status, "published"),
            isNull(courses.deletedAt),
          ),
        );
      if (!course) return null;
      const rows = await db
        .select({
          chapterId: chapters.id,
          chapterTitle: chapters.title,
          id: lessons.id,
          slug: lessons.slug,
          title: lessons.title,
          type: lessons.type,
          previewRank: lessons.previewRank,
        })
        .from(chapters)
        .leftJoin(lessons, eq(lessons.chapterId, chapters.id))
        .where(eq(chapters.courseId, course.id))
        .orderBy(asc(chapters.position), asc(chapters.createdAt), asc(lessons.position));
      const outline: CourseOutline = { ...course, chapters: [] };
      const byChapter = new Map<string, CourseOutline["chapters"][number]>();
      for (const row of rows) {
        let chapter = byChapter.get(row.chapterId);
        if (!chapter) {
          chapter = { title: row.chapterTitle, lessons: [] };
          byChapter.set(row.chapterId, chapter);
          outline.chapters.push(chapter);
        }
        if (row.id && row.slug && row.title && row.type) {
          chapter.lessons.push({
            id: row.id,
            slug: row.slug,
            title: row.title,
            type: row.type,
            previewRank: row.previewRank,
          });
        }
      }
      return outline;
    },

    async getLessonContent(lessonId) {
      const [row] = await db
        .select({ content: lessons.content })
        .from(lessons)
        .where(eq(lessons.id, lessonId));
      return row?.content ?? null;
    },

    async listCompletedLessonIds(userId, courseId) {
      const rows = await db
        .select({ lessonId: lessonProgress.lessonId })
        .from(lessonProgress)
        .where(
          and(
            eq(lessonProgress.userId, userId),
            eq(lessonProgress.courseId, courseId),
            eq(lessonProgress.completed, true),
          ),
        );
      return rows.map((row) => row.lessonId);
    },
  };
}
