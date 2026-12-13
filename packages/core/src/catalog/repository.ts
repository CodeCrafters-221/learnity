import {
  alias,
  and,
  asc,
  categories,
  chapters,
  courses,
  courseTags,
  desc,
  eq,
  gte,
  inArray,
  isNull,
  lessons,
  or,
  mediaAssets,
  sql,
  tags,
} from "@learnity/db";

import type { Database } from "../shared/database.repository";
import { hasLessonContent } from "./content";
import type { CatalogFormat } from "./public-catalog";
import type {
  CourseForEdit,
  CourseFormat,
  CourseKind,
  CourseLevel,
  CourseListItem,
  CourseOutline,
  CourseStatus,
  CoverTone,
  LessonType,
  Tag,
} from "./schemas";

export type CategoryRow = {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  tone: CoverTone;
  glyph: string;
  position: number;
};

export type NewCategory = Omit<CategoryRow, "id">;

/** CAT-02 : filtres traduits en conditions SQL par le service. */
export type CatalogCourseFilter = {
  /** null = toutes les catégories. */
  categoryIds: string[] | null;
  levels: CourseLevel[];
  formats: CatalogFormat[];
  preview: boolean;
  publishedSince: Date | null;
  q: string;
};

/** CAT-04 : cours publié lu par son slug, avec son programme. */
export type PublishedCourseRow = {
  slug: string;
  title: string;
  summary: string;
  categoryId: string | null;
  level: CourseLevel;
  format: CourseFormat;
  objectives: string[];
  prerequisites: string[];
  coverTone: CoverTone | null;
  coverGlyph: string | null;
  lifetimePrice: number | null;
  publishedAt: Date | null;
  chapters: {
    title: string;
    lessons: {
      slug: string;
      title: string;
      type: LessonType;
      previewRank: number | null;
      durationSec: number | null;
    }[];
  }[];
};

export type CatalogCourseRow = {
  slug: string;
  title: string;
  categoryId: string | null;
  level: CourseLevel;
  format: CourseFormat;
  lessonCount: number;
  freeLessonCount: number;
  coverTone: CoverTone | null;
  coverGlyph: string | null;
  comingSoon: boolean;
};
export type CategoryPatch = Partial<NewCategory>;
export type NewTag = Omit<Tag, "id">;
export type NewCourse = {
  kind: CourseKind;
  ownerId: string;
  title: string;
  slug: string;
  categoryId: string;
};

export type CoursePatch = Pick<
  CourseForEdit,
  | "title"
  | "slug"
  | "summary"
  | "categoryId"
  | "level"
  | "format"
  | "objectives"
  | "prerequisites"
  | "lifetimePrice"
>;

export type ChapterRow = { id: string; courseId: string; title: string; position: number };
export type LessonRow = {
  id: string;
  chapterId: string;
  courseId: string;
  title: string;
  slug: string;
  type: LessonType;
  previewRank: number | null;
  xpReward: number;
  position: number;
};
export type NewLesson = Omit<LessonRow, "id" | "previewRank">;
export type LessonPatch = Pick<LessonRow, "title" | "type" | "previewRank" | "xpReward"> & {
  slug?: string;
};

export type CatalogRepository = {
  listCategories(): Promise<CategoryRow[]>;
  /** CAT-02 : cours visibles au public (publiés, ou brouillons annoncés « Bientôt »). */
  listCatalogCourses(filter: CatalogCourseFilter): Promise<CatalogCourseRow[]>;
  /** Catégories qui portent au moins un cours visible au public. */
  listCatalogCategoryIds(): Promise<string[]>;
  /** CAT-04 : cours de formation publié et non supprimé, avec chapitres et leçons dans l'ordre. */
  findPublishedCourse(slug: string): Promise<PublishedCourseRow | null>;
  /** Un cours (même brouillon ou supprimé) porte déjà ce slug : réservé pour la fiche cours. */
  isCourseSlug(slug: string): Promise<boolean>;
  findCategory(id: string): Promise<CategoryRow | null>;
  insertCategory(category: NewCategory): Promise<{ id: string }>;
  updateCategory(id: string, patch: CategoryPatch): Promise<void>;
  /** Réécrit l'ordre d'une fratrie en une transaction. */
  setCategoryPositions(positions: { id: string; position: number }[]): Promise<void>;
  deleteCategory(id: string): Promise<void>;
  /** Nombre de cours (non supprimés) rangés dans chaque catégorie. */
  countCoursesByCategory(): Promise<Record<string, number>>;
  findTag(id: string): Promise<Tag | null>;
  deleteTag(id: string): Promise<void>;
  listTags(): Promise<Tag[]>;
  isTagSlugTaken(slug: string): Promise<boolean>;
  insertTag(tag: NewTag): Promise<{ id: string }>;
  /** Un slug sert à `/cours/[x]` pour une catégorie comme pour un cours : il est unique entre les deux. */
  isPathSlugTaken(
    slug: string,
    except?: { categoryId?: string; courseId?: string },
  ): Promise<boolean>;
  insertCourse(course: NewCourse): Promise<{ id: string }>;
  findCourseOutline(courseId: string): Promise<CourseOutline | null>;
  /** Formations non supprimées, les plus récemment modifiées d'abord. */
  listTrainingCourses(status?: CourseStatus): Promise<CourseListItem[]>;
  findCourseForEdit(courseId: string): Promise<CourseForEdit | null>;
  /** Met à jour le cours et remplace ses tags, en une transaction. */
  updateCourse(courseId: string, patch: CoursePatch, tagIds: string[]): Promise<void>;
  setCourseStatus(courseId: string, status: CourseStatus, publishedAt: Date | null): Promise<void>;
  setComingSoon(courseId: string, comingSoon: boolean): Promise<void>;
  softDeleteCourse(courseId: string, at: Date): Promise<void>;
  /** ADM-04 : une modification de la structure compte comme une modification du cours. */
  touchCourse(courseId: string): Promise<void>;
  findChapter(chapterId: string): Promise<ChapterRow | null>;
  insertChapter(chapter: Omit<ChapterRow, "id">): Promise<{ id: string }>;
  updateChapter(chapterId: string, patch: Pick<ChapterRow, "title">): Promise<void>;
  /** Supprime aussi ses leçons (cascade). */
  deleteChapter(chapterId: string): Promise<void>;
  findLesson(lessonId: string): Promise<LessonRow | null>;
  insertLesson(lesson: NewLesson): Promise<{ id: string }>;
  updateLesson(lessonId: string, patch: LessonPatch): Promise<void>;
  deleteLesson(lessonId: string): Promise<void>;
  isLessonSlugTaken(courseId: string, slug: string): Promise<boolean>;
  /** Réécrit l'ordre des chapitres et le chapitre et l'ordre de chaque leçon, en une transaction. */
  setStructureOrder(
    courseId: string,
    order: { chapterId: string; lessonIds: string[] }[],
  ): Promise<void>;
};

// Seul fichier du module qui parle à la base (AGENTS.md, règle 3).
export function createCatalogRepository(db: Database): CatalogRepository {
  const categoryColumns = {
    id: categories.id,
    parentId: categories.parentId,
    name: categories.name,
    slug: categories.slug,
    tone: categories.tone,
    glyph: categories.glyph,
    position: categories.position,
  };

  const visible = and(
    eq(courses.kind, "training"),
    isNull(courses.deletedAt),
    or(eq(courses.status, "published"), eq(courses.comingSoon, true)),
  );

  return {
    async listCatalogCourses(filter) {
      const publishedOnly = filter.preview || filter.publishedSince !== null;
      const pattern = `%${filter.q.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
      const freeLessons = sql<number>`(select count(*)::int from ${lessons} where ${lessons.courseId} = ${courses.id} and ${lessons.previewRank} is not null)`;
      const formatMatches = filter.formats.flatMap((format): CourseFormat[] => [format, "mixed"]);
      return db
        .select({
          slug: courses.slug,
          title: courses.title,
          categoryId: courses.categoryId,
          level: courses.level,
          format: courses.format,
          lessonCount: sql<number>`(select count(*)::int from ${lessons} where ${lessons.courseId} = ${courses.id})`,
          freeLessonCount: freeLessons,
          coverTone: courses.coverTone,
          coverGlyph: courses.coverGlyph,
          comingSoon: sql<boolean>`${courses.status} = 'draft'`,
        })
        .from(courses)
        .leftJoin(categories, eq(categories.id, courses.categoryId))
        .where(
          and(
            visible,
            publishedOnly ? eq(courses.status, "published") : undefined,
            filter.categoryIds ? inArray(courses.categoryId, filter.categoryIds) : undefined,
            filter.levels.length > 0 ? inArray(courses.level, filter.levels) : undefined,
            formatMatches.length > 0 ? inArray(courses.format, formatMatches) : undefined,
            filter.preview ? sql`${freeLessons} > 0` : undefined,
            filter.publishedSince ? gte(courses.publishedAt, filter.publishedSince) : undefined,
            filter.q
              ? or(
                  sql`to_tsvector('french', ${courses.title} || ' ' || ${courses.summary}) @@ websearch_to_tsquery('french', ${filter.q})`,
                  sql`${courses.title} ilike ${pattern}`,
                  sql`${categories.name} ilike ${pattern}`,
                )
              : undefined,
          ),
        )
        .orderBy(
          desc(courses.status),
          sql`${courses.publishedAt} desc nulls last`,
          asc(courses.title),
        );
    },

    async listCatalogCategoryIds() {
      const rows = await db
        .selectDistinct({ categoryId: courses.categoryId })
        .from(courses)
        .where(visible);
      return rows.flatMap((row) => (row.categoryId ? [row.categoryId] : []));
    },

    async findPublishedCourse(slug) {
      const [course] = await db
        .select({
          id: courses.id,
          slug: courses.slug,
          title: courses.title,
          summary: courses.summary,
          categoryId: courses.categoryId,
          level: courses.level,
          format: courses.format,
          objectives: courses.objectives,
          prerequisites: courses.prerequisites,
          coverTone: courses.coverTone,
          coverGlyph: courses.coverGlyph,
          lifetimePrice: courses.lifetimePrice,
          publishedAt: courses.publishedAt,
        })
        .from(courses)
        .where(
          and(
            eq(courses.slug, slug),
            eq(courses.kind, "training"),
            eq(courses.status, "published"),
            isNull(courses.deletedAt),
          ),
        );
      if (!course) return null;
      const [chapterRows, lessonRows] = await Promise.all([
        db
          .select({ id: chapters.id, title: chapters.title })
          .from(chapters)
          .where(eq(chapters.courseId, course.id))
          .orderBy(asc(chapters.position)),
        db
          .select({
            chapterId: lessons.chapterId,
            slug: lessons.slug,
            title: lessons.title,
            type: lessons.type,
            previewRank: lessons.previewRank,
            durationSec: lessons.durationSec,
          })
          .from(lessons)
          .where(eq(lessons.courseId, course.id))
          .orderBy(asc(lessons.position)),
      ]);
      const { id: _id, ...fields } = course;
      return {
        ...fields,
        chapters: chapterRows.map((chapter) => ({
          title: chapter.title,
          lessons: lessonRows
            .filter((lesson) => lesson.chapterId === chapter.id)
            .map(({ chapterId: _chapter, ...lesson }) => lesson),
        })),
      };
    },

    async isCourseSlug(slug) {
      const [row] = await db.select({ id: courses.id }).from(courses).where(eq(courses.slug, slug));
      return row !== undefined;
    },

    listCategories: () =>
      db
        .select(categoryColumns)
        .from(categories)
        .orderBy(asc(categories.position), asc(categories.name)),

    async findCategory(id) {
      const [row] = await db.select(categoryColumns).from(categories).where(eq(categories.id, id));
      return row ?? null;
    },

    async insertCategory(category) {
      const [row] = await db.insert(categories).values(category).returning({ id: categories.id });
      if (!row) throw new Error("Catégorie non créée");
      return row;
    },

    async updateCategory(id, patch) {
      await db.update(categories).set(patch).where(eq(categories.id, id));
    },

    async setCategoryPositions(positions) {
      await db.transaction(async (tx) => {
        for (const { id, position } of positions) {
          await tx.update(categories).set({ position }).where(eq(categories.id, id));
        }
      });
    },

    async deleteCategory(id) {
      await db.delete(categories).where(eq(categories.id, id));
    },

    async countCoursesByCategory() {
      const rows = await db
        .select({ categoryId: courses.categoryId, count: sql<number>`count(*)::int` })
        .from(courses)
        .where(isNull(courses.deletedAt))
        .groupBy(courses.categoryId);
      const counts: Record<string, number> = {};
      for (const row of rows) if (row.categoryId) counts[row.categoryId] = row.count;
      return counts;
    },

    async findTag(id) {
      const [row] = await db
        .select({ id: tags.id, name: tags.name, slug: tags.slug })
        .from(tags)
        .where(eq(tags.id, id));
      return row ?? null;
    },

    async deleteTag(id) {
      await db.delete(tags).where(eq(tags.id, id));
    },

    listTags: () =>
      db
        .select({ id: tags.id, name: tags.name, slug: tags.slug })
        .from(tags)
        .orderBy(asc(tags.name)),

    async isTagSlugTaken(slug) {
      const [row] = await db.select({ id: tags.id }).from(tags).where(eq(tags.slug, slug));
      return row !== undefined;
    },

    async insertTag(tag) {
      const [row] = await db.insert(tags).values(tag).returning({ id: tags.id });
      if (!row) throw new Error("Tag non créé");
      return row;
    },

    async isPathSlugTaken(slug, except = {}) {
      // Un cours supprimé (logiquement) garde son slug : l'ancienne URL ne doit pas changer de cible.
      const exceptCategory = except.categoryId ?? null;
      const exceptCourse = except.courseId ?? null;
      const [row] = await db.execute<{ taken: boolean }>(sql`
        select exists (
                 select 1 from ${categories}
                 where ${categories.slug} = ${slug}
                   and (${exceptCategory}::uuid is null or ${categories.id} <> ${exceptCategory}::uuid))
            or exists (
                 select 1 from ${courses}
                 where ${courses.slug} = ${slug}
                   and (${exceptCourse}::uuid is null or ${courses.id} <> ${exceptCourse}::uuid)) as taken`);
      return row?.taken === true;
    },

    async insertCourse(course) {
      const [row] = await db.insert(courses).values(course).returning({ id: courses.id });
      if (!row) throw new Error("Cours non créé");
      return row;
    },

    async findCourseOutline(courseId) {
      const [course] = await db
        .select({
          id: courses.id,
          kind: courses.kind,
          ownerId: courses.ownerId,
          title: courses.title,
          summary: courses.summary,
          categoryId: courses.categoryId,
          academicUnitId: courses.academicUnitId,
          objectives: courses.objectives,
        })
        .from(courses)
        .where(and(eq(courses.id, courseId), isNull(courses.deletedAt)));
      if (!course) return null;

      const [chapterRows, lessonRows] = await Promise.all([
        db
          .select({ id: chapters.id, title: chapters.title })
          .from(chapters)
          .where(eq(chapters.courseId, courseId))
          .orderBy(asc(chapters.position)),
        db
          .select({
            id: lessons.id,
            chapterId: lessons.chapterId,
            title: lessons.title,
            xpReward: lessons.xpReward,
            type: lessons.type,
            previewRank: lessons.previewRank,
            videoStatus: mediaAssets.status,
            content: lessons.content,
          })
          .from(lessons)
          .leftJoin(mediaAssets, eq(mediaAssets.id, lessons.videoAssetId))
          .where(eq(lessons.courseId, courseId))
          .orderBy(asc(lessons.position)),
      ]);

      return {
        ...course,
        chapters: chapterRows.map((chapter) => ({
          id: chapter.id,
          title: chapter.title,
          lessons: lessonRows
            .filter((lesson) => lesson.chapterId === chapter.id)
            .map((lesson) => ({
              id: lesson.id,
              title: lesson.title,
              xpReward: lesson.xpReward,
              type: lesson.type satisfies LessonType,
              previewRank: lesson.previewRank,
              hasReadyVideo: lesson.videoStatus === "ready",
              hasTextContent: hasLessonContent(lesson.content),
            })),
        })),
      };
    },
    async listTrainingCourses(status) {
      const domains = alias(categories, "domains");
      const rows = await db
        .select({
          id: courses.id,
          title: courses.title,
          slug: courses.slug,
          status: courses.status,
          format: courses.format,
          categoryName: categories.name,
          domainName: domains.name,
          lifetimePrice: courses.lifetimePrice,
          updatedAt: courses.updatedAt,
          lessonCount: sql<number>`(select count(*)::int from ${lessons} where ${lessons.courseId} = ${courses.id})`,
        })
        .from(courses)
        .leftJoin(categories, eq(categories.id, courses.categoryId))
        .leftJoin(domains, eq(domains.id, categories.parentId))
        .where(
          and(
            eq(courses.kind, "training"),
            isNull(courses.deletedAt),
            status ? eq(courses.status, status) : undefined,
          ),
        )
        .orderBy(desc(courses.updatedAt));
      return rows;
    },

    async findCourseForEdit(courseId) {
      const [course] = await db
        .select({
          id: courses.id,
          kind: courses.kind,
          ownerId: courses.ownerId,
          title: courses.title,
          slug: courses.slug,
          summary: courses.summary,
          categoryId: courses.categoryId,
          level: courses.level,
          format: courses.format,
          objectives: courses.objectives,
          prerequisites: courses.prerequisites,
          lifetimePrice: courses.lifetimePrice,
          status: courses.status,
          comingSoon: courses.comingSoon,
          publishedAt: courses.publishedAt,
          updatedAt: courses.updatedAt,
          lessonCount: sql<number>`(select count(*)::int from ${lessons} where ${lessons.courseId} = ${courses.id})`,
          totalDurationSec: sql<number>`(select coalesce(sum(${lessons.durationSec}), 0)::int from ${lessons} where ${lessons.courseId} = ${courses.id})`,
        })
        .from(courses)
        .where(and(eq(courses.id, courseId), isNull(courses.deletedAt)));
      if (!course) return null;
      const tagRows = await db
        .select({ tagId: courseTags.tagId })
        .from(courseTags)
        .where(eq(courseTags.courseId, courseId));
      return { ...course, tagIds: tagRows.map((row) => row.tagId) };
    },

    async updateCourse(courseId, patch, tagIds) {
      await db.transaction(async (tx) => {
        await tx.update(courses).set(patch).where(eq(courses.id, courseId));
        await tx.delete(courseTags).where(eq(courseTags.courseId, courseId));
        if (tagIds.length > 0) {
          await tx.insert(courseTags).values(tagIds.map((tagId) => ({ courseId, tagId })));
        }
      });
    },

    async setCourseStatus(courseId, status, publishedAt) {
      // Une fois publié, le cours n'est plus « Bientôt » ; il ne le redevient pas en brouillon.
      const patch =
        status === "published"
          ? { status, publishedAt, comingSoon: false }
          : { status, publishedAt };
      await db.update(courses).set(patch).where(eq(courses.id, courseId));
    },

    async setComingSoon(courseId, comingSoon) {
      await db.update(courses).set({ comingSoon }).where(eq(courses.id, courseId));
    },

    async softDeleteCourse(courseId, at) {
      await db.update(courses).set({ deletedAt: at }).where(eq(courses.id, courseId));
    },

    async touchCourse(courseId) {
      await db.update(courses).set({ updatedAt: new Date() }).where(eq(courses.id, courseId));
    },

    async findChapter(chapterId) {
      const [row] = await db
        .select({
          id: chapters.id,
          courseId: chapters.courseId,
          title: chapters.title,
          position: chapters.position,
        })
        .from(chapters)
        .where(eq(chapters.id, chapterId));
      return row ?? null;
    },

    async insertChapter(chapter) {
      const [row] = await db.insert(chapters).values(chapter).returning({ id: chapters.id });
      if (!row) throw new Error("Chapitre non créé");
      return row;
    },

    async updateChapter(chapterId, patch) {
      await db.update(chapters).set(patch).where(eq(chapters.id, chapterId));
    },

    async deleteChapter(chapterId) {
      await db.delete(chapters).where(eq(chapters.id, chapterId));
    },

    async findLesson(lessonId) {
      const [row] = await db
        .select({
          id: lessons.id,
          chapterId: lessons.chapterId,
          courseId: lessons.courseId,
          title: lessons.title,
          slug: lessons.slug,
          type: lessons.type,
          previewRank: lessons.previewRank,
          xpReward: lessons.xpReward,
          position: lessons.position,
        })
        .from(lessons)
        .where(eq(lessons.id, lessonId));
      return row ?? null;
    },

    async insertLesson(lesson) {
      const [row] = await db.insert(lessons).values(lesson).returning({ id: lessons.id });
      if (!row) throw new Error("Leçon non créée");
      return row;
    },

    async updateLesson(lessonId, patch) {
      await db.update(lessons).set(patch).where(eq(lessons.id, lessonId));
    },

    async deleteLesson(lessonId) {
      await db.delete(lessons).where(eq(lessons.id, lessonId));
    },

    async isLessonSlugTaken(courseId, slug) {
      const [row] = await db
        .select({ id: lessons.id })
        .from(lessons)
        .where(and(eq(lessons.courseId, courseId), eq(lessons.slug, slug)));
      return row !== undefined;
    },

    async setStructureOrder(courseId, order) {
      await db.transaction(async (tx) => {
        for (const [chapterIndex, { chapterId, lessonIds }] of order.entries()) {
          await tx
            .update(chapters)
            .set({ position: chapterIndex })
            .where(and(eq(chapters.id, chapterId), eq(chapters.courseId, courseId)));
          for (const [lessonIndex, lessonId] of lessonIds.entries()) {
            await tx
              .update(lessons)
              .set({ chapterId, position: lessonIndex })
              .where(and(eq(lessons.id, lessonId), eq(lessons.courseId, courseId)));
          }
        }
      });
    },
  };
}
