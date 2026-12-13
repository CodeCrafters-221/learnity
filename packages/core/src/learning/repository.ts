import { and, courses, entitlements, eq, isNull, lessons } from "@learnity/db";

import type { Database } from "../shared/database.repository";
import type { Entitlement, LessonForAccess } from "./schemas";

export type LearningRepository = {
  /** Leçon d'un cours publié et non supprimé ; null sinon. */
  findLessonForAccess(lessonId: string): Promise<LessonForAccess | null>;
  /** Droits non révoqués de l'apprenant ; la période est vérifiée par `isActiveEntitlement`. */
  listEntitlements(userId: string): Promise<Entitlement[]>;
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
  };
}
