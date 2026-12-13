// Apprentissage : droits d'accès et résultat de `getAccess` (BR-01, BR-02, BR-13).
import { z } from "zod";

import type { LessonContent } from "../catalog/content";

export const entitlementScopes = ["all_courses", "course", "reinforcement"] as const;
export type EntitlementScope = (typeof entitlementScopes)[number];

export const entitlementSources = ["subscription", "purchase", "admin"] as const;
export type EntitlementSource = (typeof entitlementSources)[number];

/** Droit lu en base. Actif ou non : c'est `isActiveEntitlement` qui tranche. */
export type Entitlement = {
  id: string;
  scope: EntitlementScope;
  courseId: string | null;
  source: EntitlementSource;
  startsAt: Date;
  endsAt: Date | null;
  revokedAt: Date | null;
};

/** Ce que `getAccess` doit savoir d'une leçon et de son cours. */
export type LessonForAccess = {
  lessonId: string;
  courseId: string;
  courseKind: "training" | "reinforcement";
  previewRank: number | null;
};

export type AccessDenial = "login_required" | "premium_required" | "reinforcement_required";

export type Access =
  | {
      granted: true;
      /** `preview` : aperçu gratuit ; sinon, l'origine du droit payant. */
      reason: "preview" | EntitlementSource;
    }
  | { granted: false; reason: AccessDenial };

/** État d'une leçon dans le programme latéral du lecteur (LRN-03). */
export type ProgramLessonState = "completed" | "current" | "available" | "locked";

export type ProgramLesson = {
  slug: string;
  title: string;
  type: "video" | "text";
  state: ProgramLessonState;
  /** Leçon verrouillée : ce qu'il faut pour l'ouvrir. */
  lockedBy: AccessDenial | null;
};

/** LRN-01, LRN-04 : vidéo prête et lisible par l'apprenant. */
export type LessonVideoPlayer = {
  /** URL signée de courte durée, générée après `getAccess`. */
  url: string;
  durationSec: number | null;
  /** Reprise à la dernière position (droit payant seulement, sinon 0). */
  resumeAtSec: number;
};

/** LRN-01 à LRN-03 : tout ce que la page `/apprendre/[cours]/[lecon]` affiche. */
export type LessonPage = {
  course: {
    slug: string;
    title: string;
    kind: "training" | "reinforcement";
    lessonCount: number;
  };
  lesson: {
    slug: string;
    title: string;
    type: "video" | "text";
    /** Numéros affichés « LEÇON 1 · CHAPITRE 2 », à partir de 1. */
    chapterNumber: number;
    numberInChapter: number;
  };
  chapters: { title: string; lessons: ProgramLesson[] }[];
  access: Access;
  /** Droit payant sur le cours : progression suivie (BR-13). */
  paid: boolean;
  /** Leçons terminées, `null` sans droit payant (rien n'est suivi). */
  completedCount: number | null;
  /** Leçons que l'apprenant ne peut pas ouvrir aujourd'hui. */
  lockedCount: number;
  /** Résumé de la leçon, seulement si l'accès est accordé. */
  content: LessonContent | null;
  /** URL signées des images du résumé, par identifiant d'asset (BR-03). */
  imageUrls: Record<string, string>;
  /**
   * Leçon vidéo accessible : le lecteur, ou `null` si la vidéo n'est pas encore prête. Toujours
   * `null` sans accès (LRN-01 : jamais d'URL vidéo sans droit).
   */
  video: LessonVideoPlayer | null;
  next: { slug: string; title: string } | null;
};

/** LRN-04 : position de lecture envoyée par le lecteur (en secondes entières). */
export const videoPositionSchema = z.object({
  courseSlug: z.string().min(1).max(200),
  lessonSlug: z.string().min(1).max(200),
  positionSec: z
    .number()
    .min(0)
    .max(24 * 60 * 60)
    .transform(Math.floor),
});
export type VideoPositionInput = z.input<typeof videoPositionSchema>;

/** Leçon ouverte par ses slugs (lecteur) : de quoi vérifier l'accès. */
export const lessonRefSchema = videoPositionSchema.pick({ courseSlug: true, lessonSlug: true });
