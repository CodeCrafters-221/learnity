// Catalogue (CAT-01 à CAT-05, ADM-03 à ADM-06, ADM-08) : arbre de catégories domaine › technologie,
// tags, et contenu en arbre Course › Chapter › Lesson. Le même moteur sert les formations
// (`kind = training`) et le renforcement (`kind = reinforcement`, rattaché à une UE).
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

import { academicUnits } from "./academic.ts";
import { users } from "./auth.ts";

export const courseKind = pgEnum("course_kind", ["training", "reinforcement"]);
export const courseFormat = pgEnum("course_format", ["video", "text", "mixed"]);
export const courseLevel = pgEnum("course_level", ["beginner", "intermediate", "advanced"]);
export const courseStatus = pgEnum("course_status", ["draft", "published"]);
export const lessonType = pgEnum("lesson_type", ["video", "text"]);
export const resourceKind = pgEnum("resource_kind", ["pdf", "source_code", "link"]);
// Teintes de couverture du composant `CourseCover` (aplat + glyphe, jamais de photo) : des noms
// de tokens, jamais un hexadécimal.
export const coverTone = pgEnum("cover_tone", ["ink", "paper", "declic", "highlight"]);
export const mediaKind = pgEnum("media_kind", ["video", "image", "file"]);
export const mediaStatus = pgEnum("media_status", ["pending", "processing", "ready", "failed"]);

const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

// Arbre libre à deux niveaux : domaine (parentId null) › technologie. La profondeur et l'unicité
// des slugs entre catégories et cours (`/cours/[x]` sert aux deux) sont vérifiées par core/catalog.
export const categories = pgTable(
  "categories",
  {
    id: uuid().primaryKey().defaultRandom(),
    parentId: uuid().references((): AnyPgColumn => categories.id, { onDelete: "restrict" }),
    name: text().notNull(),
    slug: text().notNull().unique(),
    tone: coverTone().notNull().default("paper"),
    // Glyphe affiché sur les couvertures : « </> », « ⚛ », « Aa »… (jamais d'emoji).
    glyph: text().notNull().default("</>"),
    position: integer().notNull().default(0),
    ...timestamps,
  },
  (table) => [
    index("categories_parent_id_idx").on(table.parentId),
    check(
      "categories_not_own_parent",
      sql`${table.parentId} is null or ${table.parentId} <> ${table.id}`,
    ),
  ],
);

// Technologies transverses (`react`, `typescript`) : filtres et SEO.
export const tags = pgTable("tags", {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  slug: text().notNull().unique(),
  ...timestamps,
});

// Fichiers envoyés par l'équipe : vidéos (chez l'hébergeur vidéo), images des leçons, PDF et code
// source (stockage S3 compatible). `provider` + `providerRef` désignent le fichier chez le prestataire.
export const mediaAssets = pgTable(
  "media_assets",
  {
    id: uuid().primaryKey().defaultRandom(),
    kind: mediaKind().notNull(),
    // « fake » ou « local » en dev, « bunny » / « mux » / « r2 » ensuite.
    provider: text().notNull(),
    providerRef: text().notNull(),
    status: mediaStatus().notNull().default("pending"),
    filename: text().notNull(),
    mimeType: text().notNull(),
    sizeBytes: bigint({ mode: "number" }),
    durationSec: integer(),
    uploadedBy: text().references(() => users.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("media_assets_provider_ref_idx").on(table.provider, table.providerRef),
    index("media_assets_uploaded_by_idx").on(table.uploadedBy),
    index("media_assets_status_idx").on(table.status),
  ],
);

export const courses = pgTable(
  "courses",
  {
    id: uuid().primaryKey().defaultRandom(),
    kind: courseKind().notNull().default("training"),
    // Renforcement uniquement : l'UE couverte.
    academicUnitId: uuid().references(() => academicUnits.id, { onDelete: "restrict" }),
    // Formations uniquement : la technologie (ou le domaine) du cours.
    categoryId: uuid().references(() => categories.id, { onDelete: "restrict" }),
    // Toujours renseigné : l'équipe en V1. Politique « propriétaire ou admin ».
    ownerId: text()
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    title: text().notNull(),
    slug: text().notNull().unique(),
    summary: text().notNull().default(""),
    format: courseFormat().notNull().default("video"),
    level: courseLevel().notNull().default("beginner"),
    objectives: text()
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    prerequisites: text()
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    estimatedMinutes: integer().notNull().default(0),
    status: courseStatus().notNull().default("draft"),
    // CAT-02 : brouillon annoncé dans le catalogue (carte « Bientôt disponible », non cliquable).
    comingSoon: boolean().notNull().default(false),
    // Prix de l'achat à vie, en FCFA entiers (XOF). null = pas d'achat à vie proposé.
    lifetimePrice: integer(),
    // Couverture propre au cours ; à défaut, celle de sa catégorie.
    coverTone: coverTone(),
    coverGlyph: text(),
    publishedAt: timestamp({ withTimezone: true }),
    deletedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("courses_category_id_idx").on(table.categoryId),
    index("courses_academic_unit_id_idx").on(table.academicUnitId),
    index("courses_owner_id_idx").on(table.ownerId),
    index("courses_status_idx").on(table.status),
    index("courses_kind_idx").on(table.kind),
    index("courses_published_at_idx").on(table.publishedAt),
    // CAT-03 : recherche plein texte en français sur le titre et le résumé.
    index("courses_search_idx").using(
      "gin",
      sql`to_tsvector('french', ${table.title} || ' ' || ${table.summary})`,
    ),
    check(
      "courses_kind_target",
      sql`(${table.kind} = 'training' and ${table.academicUnitId} is null)
        or (${table.kind} = 'reinforcement' and ${table.academicUnitId} is not null and ${table.categoryId} is null)`,
    ),
    check(
      "courses_lifetime_price_positive",
      sql`${table.lifetimePrice} is null or ${table.lifetimePrice} > 0`,
    ),
    check("courses_estimated_minutes_positive", sql`${table.estimatedMinutes} >= 0`),
  ],
);

export const courseTags = pgTable(
  "course_tags",
  {
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    tagId: uuid()
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.courseId, table.tagId] }),
    index("course_tags_tag_id_idx").on(table.tagId),
  ],
);

export const chapters = pgTable(
  "chapters",
  {
    id: uuid().primaryKey().defaultRandom(),
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    title: text().notNull(),
    position: integer().notNull().default(0),
    ...timestamps,
  },
  (table) => [index("chapters_course_id_idx").on(table.courseId)],
);

export const lessons = pgTable(
  "lessons",
  {
    id: uuid().primaryKey().defaultRandom(),
    chapterId: uuid()
      .notNull()
      .references(() => chapters.id, { onDelete: "cascade" }),
    // Copie du cours du chapitre : getAccess lit le cours sans jointure, et l'unicité du
    // previewRank se vérifie par cours. Gardée cohérente par core/catalog.
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    title: text().notNull(),
    // Segment d'URL de la leçon : /apprendre/[cours]/[lecon].
    slug: text().notNull(),
    type: lessonType().notNull(),
    position: integer().notNull().default(0),
    // 1 = visible sans compte, 2–3 = avec un compte gratuit, null = droit payant (BR-01).
    previewRank: smallint(),
    videoAssetId: uuid().references(() => mediaAssets.id, { onDelete: "set null" }),
    // Leçon texte : document Tiptap (JSON), validé par core avant l'écriture.
    content: jsonb().$type<Record<string, unknown>>(),
    durationSec: integer().notNull().default(0),
    xpReward: integer().notNull().default(10),
    ...timestamps,
  },
  (table) => [
    index("lessons_chapter_id_idx").on(table.chapterId),
    index("lessons_course_id_idx").on(table.courseId),
    index("lessons_video_asset_id_idx").on(table.videoAssetId),
    uniqueIndex("lessons_course_slug_idx").on(table.courseId, table.slug),
    uniqueIndex("lessons_course_preview_rank_idx")
      .on(table.courseId, table.previewRank)
      .where(sql`${table.previewRank} is not null`),
    check(
      "lessons_preview_rank_range",
      sql`${table.previewRank} is null or ${table.previewRank} between 1 and 3`,
    ),
    check("lessons_xp_reward_positive", sql`${table.xpReward} >= 0`),
    check("lessons_duration_positive", sql`${table.durationSec} >= 0`),
  ],
);

// PDF, code source zippé ou lien, attaché à une leçon ou à tout le cours.
export const resources = pgTable(
  "resources",
  {
    id: uuid().primaryKey().defaultRandom(),
    lessonId: uuid().references(() => lessons.id, { onDelete: "cascade" }),
    courseId: uuid().references(() => courses.id, { onDelete: "cascade" }),
    kind: resourceKind().notNull(),
    title: text().notNull(),
    // Fichier (pdf, source_code) : servi par URL signée après getAccess (BR-03).
    assetId: uuid().references(() => mediaAssets.id, { onDelete: "restrict" }),
    // Lien externe (link).
    url: text(),
    isPremium: boolean().notNull().default(true),
    position: integer().notNull().default(0),
    ...timestamps,
  },
  (table) => [
    index("resources_lesson_id_idx").on(table.lessonId),
    index("resources_course_id_idx").on(table.courseId),
    index("resources_asset_id_idx").on(table.assetId),
    check(
      "resources_single_owner",
      sql`(${table.lessonId} is null) <> (${table.courseId} is null)`,
    ),
    check(
      "resources_target",
      sql`(${table.kind} = 'link' and ${table.url} is not null and ${table.assetId} is null)
        or (${table.kind} <> 'link' and ${table.assetId} is not null and ${table.url} is null)`,
    ),
  ],
);
