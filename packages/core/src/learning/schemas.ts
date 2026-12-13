// Apprentissage : droits d'accès et résultat de `getAccess` (BR-01, BR-02, BR-13).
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
