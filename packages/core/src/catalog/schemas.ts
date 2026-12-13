import { z } from "zod";

import { SLUG_PATTERN } from "../shared/slug";

// Valeurs des énumérations de la base (packages/db/src/schema/catalog.ts), en un seul endroit côté core.
export const courseKinds = ["training", "reinforcement"] as const;
export const courseFormats = ["video", "text", "mixed"] as const;
export const courseLevels = ["beginner", "intermediate", "advanced"] as const;
export const courseStatuses = ["draft", "published"] as const;
export const lessonTypes = ["video", "text"] as const;
export const coverTones = ["ink", "paper", "declic", "highlight"] as const;

export type CourseKind = (typeof courseKinds)[number];
export type CourseFormat = (typeof courseFormats)[number];
export type CourseLevel = (typeof courseLevels)[number];
export type CourseStatus = (typeof courseStatuses)[number];
export type LessonType = (typeof lessonTypes)[number];
export type CoverTone = (typeof coverTones)[number];

/** Aperçu gratuit : 1 = sans compte, 2–3 = avec un compte gratuit (BR-01). */
export const MAX_PREVIEW_RANK = 3;

export const slugSchema = z
  .string()
  .trim()
  .min(2, "2 caractères minimum.")
  .max(80, "80 caractères maximum.")
  .regex(SLUG_PATTERN, "Lettres minuscules sans accents, chiffres et tirets seulement.");

// Champ facultatif d'un formulaire : vide = « calcule-le depuis le nom ».
const optionalSlug = z
  .string()
  .trim()
  .transform((value) => value || undefined)
  .pipe(slugSchema.optional())
  .optional();

/** ADM-08 : domaine (sans parent) ou technologie (parent = un domaine). */
export const categoryInputSchema = z.object({
  name: z.string().trim().min(2, "2 caractères minimum.").max(60, "60 caractères maximum."),
  slug: optionalSlug,
  parentId: z.uuid({ error: "Domaine inconnu." }).nullable().default(null),
  tone: z.enum(coverTones, { error: "Choisis une teinte." }).default("paper"),
  // Glyphe de couverture (« </> », « ⚛ ») : court, jamais d'emoji (vérifié par la charte en relecture).
  glyph: z
    .string()
    .trim()
    .min(1, "Choisis un glyphe.")
    .max(4, "4 caractères maximum.")
    .default("</>"),
});
export type CategoryInput = z.input<typeof categoryInputSchema>;

/** Ordre d'une fratrie de catégories après un glisser-déposer. */
export const categoryOrderSchema = z.array(z.uuid()).max(200);

export const tagInputSchema = z.object({
  name: z.string().trim().min(1, "Saisis un nom.").max(40, "40 caractères maximum."),
  slug: optionalSlug,
});
export type TagInput = z.input<typeof tagInputSchema>;

/** ADM-03 : création d'une formation en brouillon ; le reste se complète dans l'éditeur. */
export const courseDraftSchema = z.object({
  title: z.string().trim().min(3, "3 caractères minimum.").max(120, "120 caractères maximum."),
  slug: optionalSlug,
  categoryId: z.uuid({ error: "Choisis une catégorie." }),
});
export type CourseDraftInput = z.input<typeof courseDraftSchema>;

/** Prix d'achat à vie le plus élevé accepté, en FCFA : garde-fou contre une faute de frappe. */
export const MAX_LIFETIME_PRICE = 1_000_000;

// Une ligne par objectif ou prérequis ; les lignes vides sont ignorées.
const textLines = (label: string) =>
  z
    .array(z.string().trim().max(160, `Chaque ${label} tient en 160 caractères.`))
    .transform((lines) => lines.filter((line) => line.length > 0))
    .pipe(z.array(z.string()).max(10, `10 ${label}s au plus.`));

/** ADM-03 : informations et réglages d'une formation, modifiables tant qu'elle existe. */
export const courseUpdateSchema = z.object({
  title: z.string().trim().min(3, "3 caractères minimum.").max(120, "120 caractères maximum."),
  slug: optionalSlug,
  summary: z.string().trim().max(300, "300 caractères maximum."),
  categoryId: z.uuid({ error: "Choisis une catégorie." }),
  level: z.enum(courseLevels, { error: "Choisis un niveau." }),
  format: z.enum(courseFormats, { error: "Choisis un format." }),
  objectives: textLines("objectif"),
  prerequisites: textLines("prérequis"),
  // Montant en FCFA entiers (XOF) ; vide = pas d'achat à vie, le cours reste dans Premium.
  lifetimePrice: z
    .number({ error: "Saisis un montant en FCFA, sans espace ni décimale." })
    .int("Le FCFA n'a pas de centimes : saisis un nombre entier.")
    .positive("Le prix doit être supérieur à 0.")
    .max(MAX_LIFETIME_PRICE, "Ce prix semble trop élevé : vérifie le montant.")
    .nullable(),
  // Saisie libre comme la maquette (« react, hooks, front-end ») ; les tags absents sont créés.
  tags: z
    .string()
    .transform((value) =>
      value
        .split(",")
        .map((name) => name.trim())
        .filter((name) => name.length > 0),
    )
    .pipe(
      z.array(z.string().max(40, "Chaque tag tient en 40 caractères.")).max(20, "20 tags au plus."),
    ),
});
export type CourseUpdateInput = z.input<typeof courseUpdateSchema>;

export const courseStatusFilters = ["all", ...courseStatuses] as const;
export type CourseStatusFilter = (typeof courseStatusFilters)[number];

/** Ligne de la liste des cours de l'admin. */
export type CourseListItem = {
  id: string;
  title: string;
  slug: string;
  status: CourseStatus;
  format: CourseFormat;
  categoryName: string | null;
  domainName: string | null;
  lessonCount: number;
  lifetimePrice: number | null;
  updatedAt: Date;
};

/** Cours ouvert dans l'éditeur de l'admin. */
export type CourseForEdit = {
  id: string;
  kind: CourseKind;
  ownerId: string;
  title: string;
  slug: string;
  summary: string;
  categoryId: string | null;
  level: CourseLevel;
  format: CourseFormat;
  objectives: string[];
  prerequisites: string[];
  lifetimePrice: number | null;
  status: CourseStatus;
  /** CAT-02 : brouillon annoncé « Bientôt disponible » dans le catalogue. */
  comingSoon: boolean;
  publishedAt: Date | null;
  updatedAt: Date;
  tagIds: string[];
  lessonCount: number;
  /** Somme des durées des leçons : « Durée totale calculée » de la maquette. */
  totalDurationSec: number;
};

export type CategoryNode = {
  id: string;
  name: string;
  slug: string;
  tone: CoverTone;
  glyph: string;
  position: number;
  /** Cours (non supprimés) rangés directement dans cette catégorie. */
  courseCount: number;
  children: CategoryNode[];
};

export type Tag = { id: string; name: string; slug: string };

/** Contenu d'un cours vu par la liste de vérification avant publication (ADM-03). */
export type CourseOutline = {
  id: string;
  kind: CourseKind;
  ownerId: string;
  title: string;
  summary: string;
  categoryId: string | null;
  academicUnitId: string | null;
  objectives: string[];
  chapters: {
    id: string;
    title: string;
    lessons: {
      id: string;
      title: string;
      xpReward: number;
      type: LessonType;
      previewRank: number | null;
      /** Vidéo encodée et prête chez l'hébergeur. */
      hasReadyVideo: boolean;
      /** Document Tiptap non vide. */
      hasTextContent: boolean;
    }[];
  }[];
};

export type ChecklistItem = { id: string; label: string; done: boolean };

// ADM-04 : structure d'un cours (chapitres, leçons).

/**
 * Visibilité d'une leçon, comme la maquette : `public` = aperçu sans compte (previewRank 1),
 * `free` = aperçu avec un compte gratuit (previewRank 2 ou 3), `paid` = Premium ou achat (null).
 */
export const lessonVisibilities = ["public", "free", "paid"] as const;
export type LessonVisibility = (typeof lessonVisibilities)[number];

export function visibilityOf(previewRank: number | null): LessonVisibility {
  if (previewRank === 1) return "public";
  return previewRank === null ? "paid" : "free";
}

/** XP le plus élevé accepté pour une leçon : garde-fou de saisie. */
export const MAX_LESSON_XP = 1000;

export const chapterInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Donne un titre au chapitre.")
    .max(120, "120 caractères maximum."),
});
export type ChapterInput = z.input<typeof chapterInputSchema>;

export const newLessonSchema = z.object({
  type: z.enum(lessonTypes, { error: "Choisis un type." }),
});
export type NewLessonInput = z.input<typeof newLessonSchema>;

export const lessonUpdateSchema = z.object({
  title: z.string().trim().min(1, "Donne un titre à la leçon.").max(120, "120 caractères maximum."),
  type: z.enum(lessonTypes, { error: "Choisis un type." }),
  visibility: z.enum(lessonVisibilities, { error: "Choisis une visibilité." }),
  xpReward: z
    .number({ error: "Saisis un nombre d'XP." })
    .int("Saisis un nombre entier d'XP.")
    .min(0, "Les XP ne peuvent pas être négatifs.")
    .max(MAX_LESSON_XP, `${MAX_LESSON_XP} XP au plus.`),
});
export type LessonUpdateInput = z.input<typeof lessonUpdateSchema>;

/** Nouvel ordre complet après un glisser-déposer : chapitres, et leçons de chaque chapitre. */
export const structureOrderSchema = z
  .array(z.object({ chapterId: z.uuid(), lessonIds: z.array(z.uuid()) }))
  .max(100);
export type StructureOrderInput = z.input<typeof structureOrderSchema>;

export type StructureLesson = CourseOutline["chapters"][number]["lessons"][number];
export type StructureChapter = CourseOutline["chapters"][number];
