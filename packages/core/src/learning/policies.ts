// Règles d'accès pures (PRD 4.1) : aucune lecture en base ici, tout est testé sans PostgreSQL.
import type { Access, Entitlement, LessonForAccess } from "./schemas";

/** Aperçus des formations : 1re leçon sans compte, 3 premières avec un compte gratuit. */
export const PUBLIC_PREVIEW_LIMIT = 1;
export const FREE_ACCOUNT_PREVIEW_LIMIT = 3;

/** BR-02 : non révoqué, commencé, et pas encore terminé (fin de grâce comprise). */
export function isActiveEntitlement(entitlement: Entitlement, now: Date): boolean {
  return (
    entitlement.revokedAt === null &&
    entitlement.startsAt <= now &&
    (entitlement.endsAt === null || entitlement.endsAt > now)
  );
}

/**
 * Le droit qui ouvre ce cours, s'il existe. Formation : `all_courses` (Premium) ou `course` (achat
 * de ce cours). Renforcement : `reinforcement` seulement ; Premium seul ne l'ouvre pas.
 */
export function courseEntitlement(
  course: Pick<LessonForAccess, "courseId" | "courseKind">,
  entitlements: Entitlement[],
  now: Date,
): Entitlement | undefined {
  return entitlements.find((entitlement) => {
    if (!isActiveEntitlement(entitlement, now)) return false;
    if (course.courseKind === "reinforcement") return entitlement.scope === "reinforcement";
    if (entitlement.scope === "all_courses") return true;
    return entitlement.scope === "course" && entitlement.courseId === course.courseId;
  });
}

/**
 * BR-01 : décision d'accès à une leçon. Un droit payant passe avant l'aperçu, pour que la
 * progression d'un apprenant Premium soit suivie même sur la leçon 1 (BR-13).
 */
export function decideAccess(
  userId: string | null,
  lesson: LessonForAccess,
  entitlements: Entitlement[],
  now: Date,
): Access {
  if (userId) {
    const entitlement = courseEntitlement(lesson, entitlements, now);
    if (entitlement) return { granted: true, reason: entitlement.source };
  }
  // Le renforcement n'a aucun aperçu gratuit.
  const previewLimit =
    lesson.courseKind === "reinforcement"
      ? 0
      : userId
        ? FREE_ACCOUNT_PREVIEW_LIMIT
        : PUBLIC_PREVIEW_LIMIT;
  if (lesson.previewRank !== null && lesson.previewRank <= previewLimit) {
    return { granted: true, reason: "preview" };
  }
  if (!userId) return { granted: false, reason: "login_required" };
  return {
    granted: false,
    reason: lesson.courseKind === "reinforcement" ? "reinforcement_required" : "premium_required",
  };
}

/**
 * Droit payant sur le cours : progression comptée (BR-13), PDF et code source (BR-03), puis quiz,
 * XP et classement. Un aperçu ne suffit pas.
 */
export function hasPaidAccess(access: Access): boolean {
  return access.granted && access.reason !== "preview";
}
