import {
  and,
  asc,
  chapters,
  courses,
  enrollments,
  entitlements,
  eq,
  isNull,
  lessonProgress,
  lessons,
  mediaAssets,
} from "@learnity/db";

import type { Database } from "../shared/database.repository";
import type { CourseOutline } from "./lesson-page";
import type { MediaStatus } from "../media/schemas";
import type { Entitlement, LessonForAccess } from "./schemas";

export type StoredLessonVideo = {
  providerRef: string;
  filename: string;
  status: MediaStatus;
  durationSec: number | null;
};

export type LearningRepository = {
  /** Leçon d'un cours publié et non supprimé ; null sinon. */
  findLessonForAccess(lessonId: string): Promise<LessonForAccess | null>;
  /** Même chose, par les slugs du lecteur. */
  findLessonBySlugs(courseSlug: string, lessonSlug: string): Promise<LessonForAccess | null>;
  /** Droits non révoqués de l'apprenant ; la période est vérifiée par `isActiveEntitlement`. */
  listEntitlements(userId: string): Promise<Entitlement[]>;
  /** Cours publié et non supprimé, avec chapitres et leçons dans l'ordre ; null sinon. */
  findCourseOutline(courseSlug: string): Promise<CourseOutline | null>;
  /** Résumé enregistré de la leçon (JSON Tiptap), tel quel : validé par l'appelant. */
  getLessonContent(lessonId: string): Promise<unknown>;
  listCompletedLessonIds(userId: string, courseId: string): Promise<string[]>;
  /** Vidéo rattachée à la leçon, ou null. */
  findLessonVideo(lessonId: string): Promise<StoredLessonVideo | null>;
  /** LRN-04 : dernière position enregistrée, 0 si aucune. */
  getVideoPosition(userId: string, lessonId: string): Promise<number>;
  /** LRN-04 : position de la leçon et dernière leçon ouverte du cours, en une transaction. */
  saveVideoPosition(input: {
    userId: string;
    lessonId: string;
    courseId: string;
    positionSec: number;
    at: Date;
  }): Promise<void>;
};

const publishedLesson = and(eq(courses.status, "published"), isNull(courses.deletedAt));
const accessColumns = {
  lessonId: lessons.id,
  courseId: lessons.courseId,
  courseKind: courses.kind,
  previewRank: lessons.previewRank,
};

// Seul fichier du module qui parle à la base (AGENTS.md, règle 3).
export function createLearningRepository(db: Database): LearningRepository {
  return {
    async findLessonForAccess(lessonId) {
      const [row] = await db
        .select(accessColumns)
        .from(lessons)
        .innerJoin(courses, eq(courses.id, lessons.courseId))
        .where(and(eq(lessons.id, lessonId), publishedLesson));
      return row ?? null;
    },

    async findLessonBySlugs(courseSlug, lessonSlug) {
      const [row] = await db
        .select(accessColumns)
        .from(lessons)
        .innerJoin(courses, eq(courses.id, lessons.courseId))
        .where(and(eq(courses.slug, courseSlug), eq(lessons.slug, lessonSlug), publishedLesson));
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

    async findLessonVideo(lessonId) {
      const [row] = await db
        .select({
          providerRef: mediaAssets.providerRef,
          filename: mediaAssets.filename,
          status: mediaAssets.status,
          durationSec: mediaAssets.durationSec,
        })
        .from(lessons)
        .innerJoin(mediaAssets, eq(mediaAssets.id, lessons.videoAssetId))
        .where(eq(lessons.id, lessonId));
      return row ?? null;
    },

    async getVideoPosition(userId, lessonId) {
      const [row] = await db
        .select({ positionSec: lessonProgress.positionSec })
        .from(lessonProgress)
        .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.lessonId, lessonId)));
      return row?.positionSec ?? 0;
    },

    async saveVideoPosition({ userId, lessonId, courseId, positionSec, at }) {
      await db.transaction(async (tx) => {
        await tx
          .insert(lessonProgress)
          .values({ userId, lessonId, courseId, positionSec })
          .onConflictDoUpdate({
            target: [lessonProgress.userId, lessonProgress.lessonId],
            set: { positionSec, updatedAt: at },
          });
        await tx
          .insert(enrollments)
          .values({ userId, courseId, lastLessonId: lessonId, lastActivityAt: at })
          .onConflictDoUpdate({
            target: [enrollments.userId, enrollments.courseId],
            set: { lastLessonId: lessonId, lastActivityAt: at, updatedAt: at },
          });
      });
    },
  };
}
