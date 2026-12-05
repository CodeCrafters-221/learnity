import {
  and,
  asc,
  categories,
  chapters,
  courses,
  eq,
  isNull,
  lessons,
  mediaAssets,
  sql,
  tags,
} from "@learnity/db";

import type { Database } from "../shared/database.repository";
import type { CourseKind, CourseOutline, CoverTone, LessonType, Tag } from "./schemas";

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
export type NewTag = Omit<Tag, "id">;
export type NewCourse = {
  kind: CourseKind;
  ownerId: string;
  title: string;
  slug: string;
  categoryId: string;
};

export type CatalogRepository = {
  listCategories(): Promise<CategoryRow[]>;
  findCategory(id: string): Promise<CategoryRow | null>;
  insertCategory(category: NewCategory): Promise<{ id: string }>;
  listTags(): Promise<Tag[]>;
  isTagSlugTaken(slug: string): Promise<boolean>;
  insertTag(tag: NewTag): Promise<{ id: string }>;
  /** Un slug sert à `/cours/[x]` pour une catégorie comme pour un cours : il est unique entre les deux. */
  isPathSlugTaken(slug: string): Promise<boolean>;
  insertCourse(course: NewCourse): Promise<{ id: string }>;
  findCourseOutline(courseId: string): Promise<CourseOutline | null>;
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

  return {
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

    async isPathSlugTaken(slug) {
      // Un cours supprimé (logiquement) garde son slug : l'ancienne URL ne doit pas changer de cible.
      const [row] = await db.execute<{ taken: boolean }>(sql`
        select exists (select 1 from ${categories} where ${categories.slug} = ${slug})
            or exists (select 1 from ${courses} where ${courses.slug} = ${slug}) as taken`);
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
            chapterId: lessons.chapterId,
            title: lessons.title,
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
          title: chapter.title,
          lessons: lessonRows
            .filter((lesson) => lesson.chapterId === chapter.id)
            .map((lesson) => ({
              title: lesson.title,
              type: lesson.type satisfies LessonType,
              previewRank: lesson.previewRank,
              hasReadyVideo: lesson.videoStatus === "ready",
              hasTextContent: hasDocumentContent(lesson.content),
            })),
        })),
      };
    },
  };
}

// Un document Tiptap vide est `{ type: "doc", content: [{ type: "paragraph" }] }`.
function hasDocumentContent(content: Record<string, unknown> | null): boolean {
  if (!content) return false;
  const blocks = content["content"];
  if (!Array.isArray(blocks)) return false;
  return blocks.some(
    (block: unknown) =>
      typeof block === "object" &&
      block !== null &&
      ("content" in block || ("type" in block && block.type !== "paragraph")),
  );
}
