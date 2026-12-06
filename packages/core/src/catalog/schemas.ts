import { z } from "zod";

import { SLUG_PATTERN } from "../shared/slug";

// Valeurs des énumérations de la base (packages/db/src/schema/catalog.ts), en un seul endroit côté core.
export const courseKinds = ["training", "reinforcement"] as const;
export const courseFormats = ["video", "text", "mixed"] as const;
export const courseLevels = ["beginner", "intermediate", "advanced"] as const;
export const courseStatuses = ["draft", "published"] as const;
export const lessonTypes = ["video", "text"] as const;
export const coverTones = ["ink", "paper", "declic"] as const;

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

export const moveDirections = ["up", "down"] as const;
export type MoveDirection = (typeof moveDirections)[number];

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
    title: string;
    lessons: {
      title: string;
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
