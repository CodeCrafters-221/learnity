import { describe, expect, it } from "vitest";

import type { SessionUser } from "../accounts/auth-gateway";
import { AccessDeniedError, NotFoundError, ValidationError } from "../shared/errors";
import type { AuditEntry } from "../shared/audit.repository";
import type { CatalogRepository, CategoryRow, NewCourse } from "./repository";
import type { CourseForEdit, CourseOutline, CourseUpdateInput, Tag } from "./schemas";
import { createCatalogService } from "./service";

const admin: SessionUser = {
  id: "admin-1",
  name: "Admin",
  email: "admin@learnity.test",
  emailVerified: true,
  role: "admin",
  deletedAt: null,
};
const student: SessionUser = { ...admin, id: "student-1", role: "student" };

const ids = {
  web: "00000000-0000-4000-8000-000000000001",
  react: "00000000-0000-4000-8000-000000000002",
  mobile: "00000000-0000-4000-8000-000000000003",
  unknown: "00000000-0000-4000-8000-0000000000ff",
  tag: "00000000-0000-4000-8000-000000000010",
};

type StoredLesson = CourseOutline["chapters"][number]["lessons"][number] & { slug: string };
type StoredCourse = CourseForEdit & {
  deletedAt: Date | null;
  chapters: { id: string; title: string; lessons: StoredLesson[] }[];
};

const clock = new Date("2026-12-07T10:00:00Z");

/** Un brouillon vide, comme juste après « Nouveau cours ». */
function storedCourse(
  fields: Partial<StoredCourse> & Pick<StoredCourse, "id" | "title" | "slug">,
): StoredCourse {
  return {
    kind: "training",
    ownerId: "admin-1",
    summary: "",
    categoryId: ids.react,
    level: "beginner",
    format: "video",
    objectives: [],
    prerequisites: [],
    lifetimePrice: null,
    status: "draft",
    comingSoon: false,
    publishedAt: null,
    updatedAt: clock,
    tagIds: [],
    lessonCount: 0,
    totalDurationSec: 0,
    deletedAt: null,
    chapters: [],
    ...fields,
  };
}

/** Le même cours, prêt à publier : résumé, objectif, un chapitre, une leçon d'aperçu rédigée. */
const readyFields = {
  summary: "Construis ta première interface avec React.",
  objectives: ["Créer un composant"],
  chapters: [
    {
      id: "chapter-1",
      title: "Les bases",
      lessons: [
        {
          id: "lesson-1",
          slug: "ton-premier-composant",
          title: "Ton premier composant",
          xpReward: 10,
          type: "text" as const,
          previewRank: 1,
          hasReadyVideo: false,
          hasTextContent: true,
        },
      ],
    },
  ],
  lessonCount: 1,
};

// Catalogue en mémoire : Développement web › React, Développement mobile, un cours « react-debutant ».
function memoryRepo() {
  let categories: CategoryRow[] = [
    {
      id: ids.mobile,
      parentId: null,
      name: "Développement mobile",
      slug: "developpement-mobile",
      tone: "ink",
      glyph: "[ ]",
      position: 1,
    },
    {
      id: ids.react,
      parentId: ids.web,
      name: "React",
      slug: "react",
      tone: "declic",
      glyph: "⚛",
      position: 0,
    },
    {
      id: ids.web,
      parentId: null,
      name: "Développement web",
      slug: "developpement-web",
      tone: "paper",
      glyph: "</>",
      position: 0,
    },
  ];
  let tags: Tag[] = [{ id: ids.tag, name: "TypeScript", slug: "typescript" }];
  const courses: StoredCourse[] = [
    storedCourse({ id: "course-1", title: "React débutant", slug: "react-debutant" }),
  ];
  const live = (id: string) => courses.find((c) => c.id === id && c.deletedAt === null);
  const audits: AuditEntry[] = [];
  let next = 0;
  const sorted = () =>
    [...categories].sort((a, b) => a.position - b.position || a.name.localeCompare(b.name));
  const visible = () =>
    courses.filter(
      (c) =>
        c.kind === "training" && c.deletedAt === null && (c.status === "published" || c.comingSoon),
    );
  const repo: CatalogRepository = {
    listCategories: async () => sorted(),
    // Même logique que la requête SQL ; la recherche plein texte est couverte par l'e2e.
    listCatalogCourses: async (filter) =>
      visible()
        .filter((c) => !(filter.preview || filter.publishedSince) || c.status === "published")
        .filter(
          (c) =>
            !filter.categoryIds ||
            (c.categoryId !== null && filter.categoryIds.includes(c.categoryId)),
        )
        .filter((c) => filter.levels.length === 0 || filter.levels.includes(c.level))
        .filter(
          (c) =>
            filter.formats.length === 0 ||
            c.format === "mixed" ||
            filter.formats.some((format) => format === c.format),
        )
        .filter(
          (c) =>
            !filter.preview ||
            c.chapters.some((chapter) => chapter.lessons.some((l) => l.previewRank !== null)),
        )
        .filter(
          (c) =>
            !filter.publishedSince ||
            (c.publishedAt !== null && c.publishedAt >= filter.publishedSince),
        )
        .filter((c) => !filter.q || c.title.toLowerCase().includes(filter.q.toLowerCase()))
        .map((c) => ({
          slug: c.slug,
          title: c.title,
          categoryId: c.categoryId,
          level: c.level,
          format: c.format,
          lessonCount: c.chapters.reduce((sum, chapter) => sum + chapter.lessons.length, 0),
          freeLessonCount: c.chapters.reduce(
            (sum, chapter) => sum + chapter.lessons.filter((l) => l.previewRank !== null).length,
            0,
          ),
          coverTone: null,
          coverGlyph: null,
          comingSoon: c.status === "draft",
        })),
    listCatalogCategoryIds: async () => [
      ...new Set(visible().flatMap((c) => (c.categoryId ? [c.categoryId] : []))),
    ],
    isCourseSlug: async (slug) => courses.some((c) => c.slug === slug),
    findPublishedCourse: async (slug) => {
      const c = courses.find(
        (course) =>
          course.slug === slug && course.status === "published" && course.deletedAt === null,
      );
      if (!c) return null;
      return {
        slug: c.slug,
        title: c.title,
        summary: c.summary,
        categoryId: c.categoryId,
        level: c.level,
        format: c.format,
        objectives: c.objectives,
        prerequisites: c.prerequisites,
        coverTone: null,
        coverGlyph: null,
        lifetimePrice: c.lifetimePrice,
        publishedAt: c.publishedAt,
        chapters: c.chapters.map((chapter) => ({
          title: chapter.title,
          lessons: chapter.lessons.map((lesson) => ({
            slug: lesson.slug,
            title: lesson.title,
            type: lesson.type,
            previewRank: lesson.previewRank,
            durationSec: lesson.type === "video" ? 600 : 0,
          })),
        })),
      };
    },
    setComingSoon: async (courseId, comingSoon) => {
      const course = live(courseId);
      if (course) course.comingSoon = comingSoon;
    },
    findCategory: async (id) => categories.find((c) => c.id === id) ?? null,
    insertCategory: async (category) => {
      const id = `00000000-0000-4000-8000-1000000000${String(++next).padStart(2, "0")}`;
      categories.push({ ...category, id });
      return { id };
    },
    updateCategory: async (id, patch) => {
      categories = categories.map((c) => (c.id === id ? { ...c, ...patch } : c));
    },
    setCategoryPositions: async (positions) => {
      for (const { id, position } of positions) {
        categories = categories.map((c) => (c.id === id ? { ...c, position } : c));
      }
    },
    deleteCategory: async (id) => {
      categories = categories.filter((c) => c.id !== id);
    },
    countCoursesByCategory: async () => {
      const counts: Record<string, number> = {};
      for (const c of courses) {
        if (c.categoryId) counts[c.categoryId] = (counts[c.categoryId] ?? 0) + 1;
      }
      return counts;
    },
    findTag: async (id) => tags.find((t) => t.id === id) ?? null,
    deleteTag: async (id) => {
      tags = tags.filter((t) => t.id !== id);
    },
    listTags: async () => tags,
    isTagSlugTaken: async (slug) => tags.some((t) => t.slug === slug),
    insertTag: async (tag) => {
      const id = `new-tag-${++next}`;
      tags.push({ ...tag, id });
      return { id };
    },
    isPathSlugTaken: async (slug, except = {}) =>
      categories.some((c) => c.slug === slug && c.id !== except.categoryId) ||
      courses.some((c) => c.slug === slug && c.id !== except.courseId),
    insertCourse: async (course: NewCourse) => {
      const id = `new-course-${++next}`;
      courses.push(storedCourse({ ...course, id }));
      return { id };
    },
    findCourseOutline: async (id) => {
      const course = live(id);
      return course ? structuredClone({ ...course, academicUnitId: null }) : null;
    },
    listTrainingCourses: async (status) =>
      courses
        .filter((c) => c.deletedAt === null && (!status || c.status === status))
        .map((c) => ({
          id: c.id,
          title: c.title,
          slug: c.slug,
          status: c.status,
          format: c.format,
          categoryName: null,
          domainName: null,
          lessonCount: c.lessonCount,
          lifetimePrice: c.lifetimePrice,
          updatedAt: c.updatedAt,
        })),
    findCourseForEdit: async (id) => {
      const course = live(id);
      return course ? { ...course } : null;
    },
    updateCourse: async (id, patch, tagIds) => {
      const course = live(id);
      if (course) Object.assign(course, patch, { tagIds });
    },
    setCourseStatus: async (id, status, publishedAt) => {
      const course = live(id);
      if (course)
        Object.assign(
          course,
          { status, publishedAt },
          status === "published" ? { comingSoon: false } : {},
        );
    },
    softDeleteCourse: async (id, at) => {
      const course = live(id);
      if (course) course.deletedAt = at;
    },
    touchCourse: async (id) => {
      const course = live(id);
      if (course) course.updatedAt = new Date(course.updatedAt.getTime() + 1000);
    },
    findChapter: async (id) => {
      for (const course of courses) {
        const position = course.chapters.findIndex((c) => c.id === id);
        const chapter = course.chapters[position];
        if (chapter) return { id, courseId: course.id, title: chapter.title, position };
      }
      return null;
    },
    insertChapter: async ({ courseId, title }) => {
      const id = `00000000-0000-4000-8000-2000000000${String(++next).padStart(2, "0")}`;
      live(courseId)?.chapters.push({ id, title, lessons: [] });
      return { id };
    },
    updateChapter: async (id, { title }) => {
      for (const course of courses) {
        for (const chapter of course.chapters) if (chapter.id === id) chapter.title = title;
      }
    },
    deleteChapter: async (id) => {
      for (const course of courses) course.chapters = course.chapters.filter((c) => c.id !== id);
    },
    findLesson: async (id) => {
      for (const course of courses) {
        for (const chapter of course.chapters) {
          const position = chapter.lessons.findIndex((l) => l.id === id);
          const lesson = chapter.lessons[position];
          if (lesson) {
            return {
              id,
              chapterId: chapter.id,
              courseId: course.id,
              title: lesson.title,
              slug: lesson.slug,
              type: lesson.type,
              previewRank: lesson.previewRank,
              xpReward: lesson.xpReward,
              position,
            };
          }
        }
      }
      return null;
    },
    insertLesson: async ({ chapterId, courseId, title, slug, type, xpReward }) => {
      const id = `00000000-0000-4000-8000-3000000000${String(++next).padStart(2, "0")}`;
      live(courseId)
        ?.chapters.find((c) => c.id === chapterId)
        ?.lessons.push({
          id,
          slug,
          title,
          type,
          xpReward,
          previewRank: null,
          hasReadyVideo: false,
          hasTextContent: false,
        });
      return { id };
    },
    updateLesson: async (id, patch) => {
      for (const course of courses) {
        for (const chapter of course.chapters) {
          for (const lesson of chapter.lessons) if (lesson.id === id) Object.assign(lesson, patch);
        }
      }
    },
    deleteLesson: async (id) => {
      for (const course of courses) {
        for (const chapter of course.chapters) {
          chapter.lessons = chapter.lessons.filter((l) => l.id !== id);
        }
      }
    },
    isLessonSlugTaken: async (courseId, slug) =>
      live(courseId)?.chapters.some((c) => c.lessons.some((l) => l.slug === slug)) ?? false,
    setStructureOrder: async (courseId, order) => {
      const course = live(courseId);
      if (!course) return;
      const allLessons = course.chapters.flatMap((c) => c.lessons);
      course.chapters = order.flatMap(({ chapterId, lessonIds }) => {
        const chapter = course.chapters.find((c) => c.id === chapterId);
        if (!chapter) return [];
        return [
          { ...chapter, lessons: lessonIds.flatMap((id) => allLessons.filter((l) => l.id === id)) },
        ];
      });
    },
  };
  return {
    repo,
    courses,
    audits,
    service: () =>
      createCatalogService({
        repo,
        audit: { record: async (entry) => void audits.push(entry) },
        now: () => clock,
      }),
    course: (id: string) => courses.find((c) => c.id === id),
    category: (id: string) => categories.find((c) => c.id === id),
    tags: () => tags,
  };
}

describe("CAT-01 category tree", () => {
  it("CAT-01 nests technologies under their domain, ordered by position, with course counts", async () => {
    const tree = await memoryRepo().service().getCategoryTree();
    expect(tree.map((d) => d.slug)).toEqual(["developpement-web", "developpement-mobile"]);
    expect(tree[0]?.children.map((t) => [t.slug, t.courseCount])).toEqual([["react", 1]]);
    expect(tree[1]?.children).toEqual([]);
  });
});

describe("ADM-08 create a category", () => {
  it("ADM-08 creates a domain last, with a slug computed from its name, and audits it", async () => {
    const memory = memoryRepo();
    const { id } = await memory
      .service()
      .createCategory(admin, { name: "Intelligence artificielle" });
    expect(memory.category(id)).toMatchObject({
      slug: "intelligence-artificielle",
      parentId: null,
      tone: "paper",
      position: 2,
    });
    expect(memory.audits).toMatchObject([
      { actorId: "admin-1", action: "category.created", targetType: "category", targetId: id },
    ]);
  });

  it("ADM-08 creates a technology inside a domain", async () => {
    const memory = memoryRepo();
    const { id } = await memory
      .service()
      .createCategory(admin, { name: "Vue.js", parentId: ids.web });
    expect(memory.category(id)).toMatchObject({ slug: "vue-js", parentId: ids.web, position: 1 });
  });

  it("ADM-08 refuses a third level (technology inside a technology)", async () => {
    await expect(
      memoryRepo().service().createCategory(admin, { name: "Hooks", parentId: ids.react }),
    ).rejects.toThrow(ValidationError);
  });

  it("ADM-08 refuses an unknown parent", async () => {
    await expect(
      memoryRepo().service().createCategory(admin, { name: "Go", parentId: ids.unknown }),
    ).rejects.toThrow(ValidationError);
  });

  it("CAT-05 refuses a slug already used by a course, since /cours/[x] serves both", async () => {
    await expect(
      memoryRepo().service().createCategory(admin, { name: "React débutant" }),
    ).rejects.toMatchObject({ field: "slug" });
  });

  it("ADM-01 refuses a student or a visitor", async () => {
    const service = memoryRepo().service();
    await expect(service.createCategory(student, { name: "Go" })).rejects.toThrow(
      AccessDeniedError,
    );
    await expect(service.createCategory(null, { name: "Go" })).rejects.toThrow(AccessDeniedError);
    await expect(service.deleteCategory(student, ids.mobile)).rejects.toThrow(AccessDeniedError);
    await expect(service.reorderCategories(student, null, [ids.mobile, ids.web])).rejects.toThrow(
      AccessDeniedError,
    );
  });
});

describe("ADM-08 update a category", () => {
  const base = {
    name: "React",
    slug: "react",
    parentId: ids.web,
    tone: "ink",
    glyph: "⚛",
  } as const;

  it("ADM-08 renames a category and keeps its own slug without calling it taken", async () => {
    const memory = memoryRepo();
    await memory.service().updateCategory(admin, ids.react, { ...base, name: "React.js" });
    expect(memory.category(ids.react)).toMatchObject({
      name: "React.js",
      slug: "react",
      tone: "ink",
    });
    expect(memory.audits[0]).toMatchObject({ action: "category.updated", targetId: ids.react });
  });

  it("ADM-08 moves a technology to another domain, last among its new siblings", async () => {
    const memory = memoryRepo();
    await memory.service().updateCategory(admin, ids.react, { ...base, parentId: ids.mobile });
    expect(memory.category(ids.react)).toMatchObject({ parentId: ids.mobile, position: 0 });
  });

  it("CAT-05 refuses a slug used by another category", async () => {
    await expect(
      memoryRepo()
        .service()
        .updateCategory(admin, ids.react, { ...base, slug: "developpement-mobile" }),
    ).rejects.toMatchObject({ field: "slug" });
  });

  it("ADM-08 refuses to turn a domain with technologies into a technology", async () => {
    await expect(
      memoryRepo().service().updateCategory(admin, ids.web, { name: "Web", parentId: ids.mobile }),
    ).rejects.toMatchObject({ field: "parentId" });
  });

  it("ADM-08 refuses a category as its own parent", async () => {
    await expect(
      memoryRepo()
        .service()
        .updateCategory(admin, ids.mobile, { name: "Mobile", parentId: ids.mobile }),
    ).rejects.toMatchObject({ field: "parentId" });
  });

  it("ADM-08 reports an unknown category", async () => {
    await expect(
      memoryRepo().service().updateCategory(admin, ids.unknown, { name: "Go" }),
    ).rejects.toThrow(NotFoundError);
  });
});

describe("ADM-08 reorder categories", () => {
  it("ADM-08 stores the new order of domains after a drag and drop", async () => {
    const memory = memoryRepo();
    await memory.service().reorderCategories(admin, null, [ids.mobile, ids.web]);
    const tree = await memory.service().getCategoryTree();
    expect(tree.map((d) => d.slug)).toEqual(["developpement-mobile", "developpement-web"]);
  });

  it("ADM-08 refuses an order that is not exactly the siblings", async () => {
    const service = memoryRepo().service();
    await expect(service.reorderCategories(admin, null, [ids.web])).rejects.toThrow(
      ValidationError,
    );
    await expect(
      service.reorderCategories(admin, ids.web, [ids.react, ids.mobile]),
    ).rejects.toThrow(ValidationError);
  });
});

describe("ADM-08 delete a category", () => {
  it("ADM-08 deletes an empty category and audits it", async () => {
    const memory = memoryRepo();
    await memory.service().deleteCategory(admin, ids.mobile);
    expect(memory.category(ids.mobile)).toBeUndefined();
    expect(memory.audits[0]).toMatchObject({ action: "category.deleted", targetId: ids.mobile });
  });

  it("ADM-08 refuses to delete a domain that has technologies", async () => {
    const memory = memoryRepo();
    await expect(memory.service().deleteCategory(admin, ids.web)).rejects.toThrow(ValidationError);
    expect(memory.category(ids.web)).toBeDefined();
  });

  it("ADM-08 refuses to delete a category that holds courses", async () => {
    const memory = memoryRepo();
    await expect(memory.service().deleteCategory(admin, ids.react)).rejects.toThrow(
      ValidationError,
    );
    expect(memory.audits).toEqual([]);
  });
});

describe("ADM-08 tags", () => {
  it("ADM-08 creates a tag and refuses a duplicate slug", async () => {
    const memory = memoryRepo();
    const service = memory.service();
    await service.createTag(admin, { name: "Tailwind CSS" });
    expect(memory.tags().at(-1)).toMatchObject({ slug: "tailwind-css" });
    await expect(service.createTag(admin, { name: "TypeScript" })).rejects.toMatchObject({
      message: "Ce tag existe déjà.",
    });
  });

  it("ADM-08 deletes a tag and audits it", async () => {
    const memory = memoryRepo();
    await memory.service().deleteTag(admin, ids.tag);
    expect(memory.tags()).toEqual([]);
    expect(memory.audits[0]).toMatchObject({ action: "tag.deleted", targetId: ids.tag });
  });

  it("ADM-08 reports an unknown tag", async () => {
    await expect(memoryRepo().service().deleteTag(admin, "missing")).rejects.toThrow(NotFoundError);
  });
});

describe("ADM-03 create a course draft", () => {
  it("ADM-03 creates a training draft owned by its author", async () => {
    const memory = memoryRepo();
    await memory.service().createCourseDraft(admin, {
      title: "Next.js en pratique",
      categoryId: ids.react,
    });
    expect(memory.courses.at(-1)).toMatchObject({
      kind: "training",
      ownerId: "admin-1",
      slug: "next-js-en-pratique",
    });
  });

  it("CAT-05 refuses a course slug already used by a category", async () => {
    await expect(
      memoryRepo().service().createCourseDraft(admin, { title: "React", categoryId: ids.react }),
    ).rejects.toMatchObject({ field: "slug" });
  });

  it("ADM-03 refuses an unknown category", async () => {
    await expect(
      memoryRepo()
        .service()
        .createCourseDraft(admin, { title: "Go en pratique", categoryId: ids.unknown }),
    ).rejects.toMatchObject({ field: "categoryId" });
  });

  it("ADM-03 reports a missing course on the checklist", async () => {
    await expect(memoryRepo().service().getPublicationChecklist(admin, "missing")).rejects.toThrow(
      NotFoundError,
    );
  });
});

describe("ADM-03 list and open courses", () => {
  it("ADM-03 lists training courses filtered by status, without deleted ones", async () => {
    const memory = memoryRepo();
    const service = memory.service();
    await service.createCourseDraft(admin, {
      title: "Flutter en pratique",
      categoryId: ids.mobile,
    });
    Object.assign(memory.course("course-1") ?? {}, { status: "published" });
    expect((await service.listCourses(admin)).map((c) => c.slug)).toEqual([
      "react-debutant",
      "flutter-en-pratique",
    ]);
    expect((await service.listCourses(admin, "draft")).map((c) => c.slug)).toEqual([
      "flutter-en-pratique",
    ]);
  });

  it("ADM-03 opens a course with its publication checklist", async () => {
    const { course, checklist } = await memoryRepo().service().getCourseForEdit(admin, "course-1");
    expect(course.slug).toBe("react-debutant");
    expect(checklist.find((item) => item.id === "category")?.done).toBe(true);
    expect(checklist.find((item) => item.id === "objectives")?.done).toBe(false);
  });

  it("ADM-03 reports a missing course and refuses a student", async () => {
    const service = memoryRepo().service();
    await expect(service.getCourseForEdit(admin, "missing")).rejects.toThrow(NotFoundError);
    await expect(service.listCourses(student)).rejects.toThrow(AccessDeniedError);
  });
});

describe("ADM-03 update a course", () => {
  const input = {
    title: "React pour débutants",
    slug: "",
    summary: "Les bases de React, pas à pas.",
    categoryId: ids.react,
    level: "beginner",
    format: "mixed",
    objectives: ["Créer un composant", "", "  Gérer un état  "],
    prerequisites: ["HTML et CSS"],
    lifetimePrice: 15000,
    tags: "TypeScript, typescript ,  , Tailwind CSS",
  } satisfies CourseUpdateInput;

  it("ADM-03 saves information and settings, keeps the slug when left blank, and audits the price", async () => {
    const memory = memoryRepo();
    await memory.service().updateCourse(admin, "course-1", input);
    expect(memory.course("course-1")).toMatchObject({
      title: "React pour débutants",
      slug: "react-debutant",
      format: "mixed",
      objectives: ["Créer un composant", "Gérer un état"],
      prerequisites: ["HTML et CSS"],
      lifetimePrice: 15000,
    });
    // « TypeScript » existe déjà (même adresse) ; « Tailwind CSS » est créé.
    const tailwind = memory.tags().find((tag) => tag.slug === "tailwind-css");
    expect(memory.course("course-1")?.tagIds).toEqual([ids.tag, tailwind?.id]);
    expect(memory.audits.map((a) => a.action)).toEqual(["tag.created", "course.updated"]);
    expect(memory.audits[1]).toMatchObject({
      action: "course.updated",
      targetId: "course-1",
      data: { before: { lifetimePrice: null }, after: { lifetimePrice: 15000 } },
    });
  });

  it("ADM-03 removes the lifetime price when it is left empty", async () => {
    const memory = memoryRepo();
    await memory.service().updateCourse(admin, "course-1", { ...input, lifetimePrice: null });
    expect(memory.course("course-1")?.lifetimePrice).toBeNull();
  });

  it("ADM-03 refuses a price that is not a positive whole number of FCFA", async () => {
    const service = memoryRepo().service();
    await expect(
      service.updateCourse(admin, "course-1", { ...input, lifetimePrice: 0 }),
    ).rejects.toThrow();
    await expect(
      service.updateCourse(admin, "course-1", { ...input, lifetimePrice: 99.5 }),
    ).rejects.toThrow();
  });

  it("CAT-05 refuses a slug used by a category", async () => {
    await expect(
      memoryRepo()
        .service()
        .updateCourse(admin, "course-1", { ...input, slug: "react" }),
    ).rejects.toMatchObject({ field: "slug" });
  });

  it("ADM-03 refuses an unknown category or an unreadable tag, and creates no tag then", async () => {
    const memory = memoryRepo();
    const service = memory.service();
    await expect(
      service.updateCourse(admin, "course-1", { ...input, categoryId: ids.unknown }),
    ).rejects.toMatchObject({ field: "categoryId" });
    await expect(
      service.updateCourse(admin, "course-1", { ...input, tags: "react, +" }),
    ).rejects.toMatchObject({ field: "tags" });
    expect(memory.tags().map((tag) => tag.slug)).toEqual(["typescript"]);
  });

  it("ADM-03 refuses to empty the objectives of a published course", async () => {
    const memory = memoryRepo();
    Object.assign(memory.course("course-1") ?? {}, readyFields, { status: "published" });
    await expect(
      memory.service().updateCourse(admin, "course-1", { ...input, objectives: [] }),
    ).rejects.toThrow(ValidationError);
    expect(memory.audits).toEqual([]);
  });
});

describe("ADM-03 publish a course", () => {
  it("ADM-03 refuses to publish while the checklist is incomplete", async () => {
    const memory = memoryRepo();
    await expect(memory.service().publishCourse(admin, "course-1")).rejects.toThrow(
      ValidationError,
    );
    expect(memory.course("course-1")?.status).toBe("draft");
  });

  it("ADM-03 publishes a ready course, dates it once and audits it", async () => {
    const memory = memoryRepo();
    Object.assign(memory.course("course-1") ?? {}, readyFields);
    const service = memory.service();
    await service.publishCourse(admin, "course-1");
    expect(memory.course("course-1")).toMatchObject({ status: "published", publishedAt: clock });
    await service.unpublishCourse(admin, "course-1");
    expect(memory.course("course-1")).toMatchObject({ status: "draft", publishedAt: clock });
    expect(memory.audits.map((a) => a.action)).toEqual(["course.published", "course.unpublished"]);
  });

  it("ADM-03 refuses a student", async () => {
    await expect(memoryRepo().service().publishCourse(student, "course-1")).rejects.toThrow(
      AccessDeniedError,
    );
  });
});

describe("ADM-03 delete a course", () => {
  it("ADM-03 soft-deletes a draft and keeps its slug reserved", async () => {
    const memory = memoryRepo();
    const service = memory.service();
    await service.deleteCourse(admin, "course-1");
    expect(memory.course("course-1")?.deletedAt).toEqual(clock);
    expect(await service.listCourses(admin)).toEqual([]);
    await expect(service.getCourseForEdit(admin, "course-1")).rejects.toThrow(NotFoundError);
    await expect(
      service.createCourseDraft(admin, { title: "React débutant", categoryId: ids.react }),
    ).rejects.toMatchObject({ field: "slug" });
    expect(memory.audits[0]).toMatchObject({ action: "course.deleted", targetId: "course-1" });
  });

  it("ADM-03 refuses to delete a published course", async () => {
    const memory = memoryRepo();
    Object.assign(memory.course("course-1") ?? {}, readyFields, { status: "published" });
    await expect(memory.service().deleteCourse(admin, "course-1")).rejects.toThrow(ValidationError);
    expect(memory.course("course-1")?.deletedAt).toBeNull();
  });
});

describe("ADM-04 course structure", () => {
  /** Brouillon avec deux chapitres vides, pour composer chaque scénario. */
  async function draftWithChapters() {
    const memory = memoryRepo();
    const service = memory.service();
    const first = await service.addChapter(admin, "course-1");
    const second = await service.addChapter(admin, "course-1");
    return { memory, service, first: first.id, second: second.id };
  }

  const lessonsOf = (memory: ReturnType<typeof memoryRepo>) =>
    memory.course("course-1")?.chapters.flatMap((c) => c.lessons) ?? [];

  it("ADM-04 adds chapters and lessons at the end, with provisional titles", async () => {
    const { memory, service, first } = await draftWithChapters();
    await service.renameChapter(admin, first, { title: "01 · Les bases" });
    await service.addLesson(admin, first, { type: "video" });
    await service.addLesson(admin, first, { type: "text" });
    const chapters = memory.course("course-1")?.chapters ?? [];
    expect(chapters.map((c) => c.title)).toEqual(["01 · Les bases", "Nouveau chapitre"]);
    expect(lessonsOf(memory)).toMatchObject([
      {
        title: "Nouvelle leçon",
        slug: "nouvelle-lecon",
        type: "video",
        previewRank: null,
        xpReward: 10,
      },
      { slug: "nouvelle-lecon-2", type: "text" },
    ]);
    // Chaque changement de structure compte comme une modification du cours.
    expect(memory.course("course-1")?.updatedAt.getTime()).toBeGreaterThan(clock.getTime());
  });

  it("ADM-04 maps visibility to previewRank: one public, two free, the rest paid", async () => {
    const { memory, service, first } = await draftWithChapters();
    const ids: string[] = [];
    for (let i = 0; i < 4; i++)
      ids.push((await service.addLesson(admin, first, { type: "video" })).id);
    const set = (id: string, visibility: "public" | "free" | "paid") =>
      service.updateLesson(admin, id, {
        title: `Leçon ${id}`,
        type: "video",
        visibility,
        xpReward: 10,
      });

    await set(ids[0] ?? "", "public");
    await set(ids[1] ?? "", "free");
    await set(ids[2] ?? "", "free");
    expect(lessonsOf(memory).map((l) => l.previewRank)).toEqual([1, 2, 3, null]);

    await expect(set(ids[3] ?? "", "public")).rejects.toMatchObject({ field: "visibility" });
    await expect(set(ids[3] ?? "", "free")).rejects.toMatchObject({ field: "visibility" });
    // Une leçon « gratuite » modifiée garde son rang ; repassée en payant, elle le libère.
    await set(ids[1] ?? "", "free");
    await set(ids[2] ?? "", "paid");
    await set(ids[3] ?? "", "free");
    expect(lessonsOf(memory).map((l) => l.previewRank)).toEqual([1, 2, null, 3]);
  });

  it("ADM-04 renames the lesson address while the course is a draft only", async () => {
    const { memory, service, first } = await draftWithChapters();
    const { id } = await service.addLesson(admin, first, { type: "text" });
    const update = { title: "Les props", type: "text", visibility: "paid", xpReward: 20 } as const;
    await service.updateLesson(admin, id, update);
    expect(lessonsOf(memory)[0]).toMatchObject({
      title: "Les props",
      slug: "les-props",
      xpReward: 20,
    });
    await expect(service.updateLesson(admin, id, { ...update, xpReward: -1 })).rejects.toThrow();
  });

  it("ADM-04 moves a lesson to another chapter and reorders chapters", async () => {
    const { memory, service, first, second } = await draftWithChapters();
    const a = await service.addLesson(admin, first, { type: "video" });
    const b = await service.addLesson(admin, first, { type: "video" });
    await service.reorderStructure(admin, "course-1", [
      { chapterId: second, lessonIds: [b.id] },
      { chapterId: first, lessonIds: [a.id] },
    ]);
    const chapters = memory.course("course-1")?.chapters ?? [];
    expect(chapters.map((c) => [c.id, c.lessons.map((l) => l.id)])).toEqual([
      [second, [b.id]],
      [first, [a.id]],
    ]);
  });

  it("ADM-04 refuses an order that forgets or invents an item", async () => {
    const { service, first, second } = await draftWithChapters();
    const a = await service.addLesson(admin, first, { type: "video" });
    await expect(
      service.reorderStructure(admin, "course-1", [{ chapterId: first, lessonIds: [a.id] }]),
    ).rejects.toThrow(ValidationError);
    await expect(
      service.reorderStructure(admin, "course-1", [
        { chapterId: first, lessonIds: [a.id, a.id] },
        { chapterId: second, lessonIds: [] },
      ]),
    ).rejects.toThrow(ValidationError);
  });

  it("ADM-04 deletes lessons and chapters of a draft, and audits it", async () => {
    const { memory, service, first, second } = await draftWithChapters();
    const { id } = await service.addLesson(admin, first, { type: "video" });
    await service.deleteLesson(admin, id);
    await service.deleteChapter(admin, second);
    expect(memory.course("course-1")?.chapters.map((c) => c.id)).toEqual([first]);
    expect(memory.audits.map((a) => a.action)).toEqual(["lesson.deleted", "chapter.deleted"]);
  });

  it("ADM-04 keeps a published course publishable", async () => {
    const memory = memoryRepo();
    Object.assign(memory.course("course-1") ?? {}, structuredClone(readyFields), {
      status: "published",
    });
    const service = memory.service();
    // Supprimer la seule leçon, ou retirer l'aperçu public, casserait la liste.
    await expect(service.deleteLesson(admin, "lesson-1")).rejects.toThrow(ValidationError);
    await expect(
      service.updateLesson(admin, "lesson-1", {
        title: "Ton premier composant",
        type: "text",
        visibility: "paid",
        xpReward: 10,
      }),
    ).rejects.toThrow(ValidationError);
    // Une leçon vide ajoutée aussi (« chaque leçon a sa vidéo ou son texte »).
    await expect(service.addLesson(admin, "chapter-1", { type: "video" })).rejects.toThrow(
      ValidationError,
    );
    // Renommer, en revanche, est possible ; l'adresse ne change plus.
    await service.updateLesson(admin, "lesson-1", {
      title: "Ton tout premier composant",
      type: "text",
      visibility: "public",
      xpReward: 15,
    });
    expect(lessonsOf(memory)[0]).toMatchObject({ slug: "ton-premier-composant", xpReward: 15 });
  });

  it("ADM-04 reports missing items and refuses a student", async () => {
    const service = memoryRepo().service();
    await expect(service.addChapter(admin, "missing")).rejects.toThrow(NotFoundError);
    await expect(service.addLesson(admin, "missing", { type: "video" })).rejects.toThrow(
      NotFoundError,
    );
    await expect(service.deleteLesson(admin, "missing")).rejects.toThrow(NotFoundError);
    await expect(service.addChapter(student, "course-1")).rejects.toThrow(AccessDeniedError);
  });
});

describe("catalog service — public catalog", () => {
  const day = 24 * 60 * 60 * 1000;

  /** React débutant publié (aperçu), Flutter annoncé « Bientôt », React avancé publié il y a 2 mois. */
  function catalog() {
    const memory = memoryRepo();
    const first = memory.course("course-1");
    if (first) {
      Object.assign(first, readyFields, {
        status: "published",
        publishedAt: new Date(clock.getTime() - 3 * day),
      });
    }
    memory.courses.push(
      storedCourse({
        id: "course-2",
        title: "Flutter : ta première app",
        slug: "flutter-premiere-app",
        categoryId: ids.mobile,
        comingSoon: true,
      }),
      storedCourse({
        id: "course-3",
        title: "React avancé",
        slug: "react-avance",
        level: "advanced",
        format: "text",
        status: "published",
        publishedAt: new Date(clock.getTime() - 60 * day),
      }),
      storedCourse({ id: "course-4", title: "Brouillon caché", slug: "brouillon-cache" }),
    );
    return { memory, service: memory.service() };
  }

  const slugs = (page: { courses: { slug: string }[] } | null) =>
    page?.courses.map((course) => course.slug).sort();

  it("CAT-02 lists published courses and announced drafts, never plain drafts", async () => {
    const { service } = catalog();
    const page = await service.getCatalog({});
    expect(slugs(page)).toEqual(["flutter-premiere-app", "react-avance", "react-debutant"]);
    expect(page?.courses.find((c) => c.slug === "flutter-premiere-app")?.comingSoon).toBe(true);
    const react = page?.courses.find((c) => c.slug === "react-debutant");
    expect(react).toMatchObject({
      domainName: "Développement web",
      technologyName: "React",
      tone: "declic",
      glyph: "⚛",
      lessonCount: 1,
      freeLessonCount: 1,
    });
    expect(page?.domains.map((d) => d.slug)).toEqual(["developpement-web", "developpement-mobile"]);
  });

  it("CAT-02 filters by domain path, level, format, free preview and new courses", async () => {
    const { service } = catalog();
    expect(slugs(await service.getCatalog({ domainSlug: "developpement-mobile" }))).toEqual([
      "flutter-premiere-app",
    ]);
    const web = await service.getCatalog({ domainSlug: "developpement-web" });
    expect(web?.technologies).toEqual([{ name: "React", slug: "react" }]);
    expect(slugs(await service.getCatalog({ levels: ["advanced", "inconnu"] }))).toEqual([
      "react-avance",
    ]);
    expect(slugs(await service.getCatalog({ formats: ["text"] }))).toEqual(["react-avance"]);
    expect(slugs(await service.getCatalog({ preview: true }))).toEqual(["react-debutant"]);
    expect(slugs(await service.getCatalog({ recent: true }))).toEqual(["react-debutant"]);
    expect(slugs(await service.getCatalog({ technologies: ["react"] }))).toEqual([
      "react-avance",
      "react-debutant",
    ]);
  });

  it("CAT-05 resolves domain and technology paths, and rejects unknown ones", async () => {
    const { service } = catalog();
    const react = await service.getCatalog({
      domainSlug: "developpement-web",
      technologySlug: "react",
    });
    expect(react?.technology).toEqual({ name: "React", slug: "react" });
    expect(await service.getCatalog({ domainSlug: "inconnu" })).toBeNull();
    expect(
      await service.getCatalog({ domainSlug: "developpement-mobile", technologySlug: "react" }),
    ).toBeNull();
    expect(await service.resolveCatalogSlug("react")).toMatchObject({
      kind: "technology",
      domain: { slug: "developpement-web" },
    });
    expect(await service.resolveCatalogSlug("react-debutant")).toEqual({ kind: "course" });
    expect(await service.resolveCatalogSlug("rien")).toEqual({ kind: "none" });
  });

  it("CAT-03 searches by title, bounded in length", async () => {
    const { service } = catalog();
    expect(slugs(await service.getCatalog({ q: "  avancé " }))).toEqual(["react-avance"]);
    const long = await service.getCatalog({ q: "x".repeat(500) });
    expect(long?.query.q).toHaveLength(100);
  });

  it("CAT-02 announces a draft as coming soon, audited; publishing removes the announcement", async () => {
    const { memory, service } = catalog();
    await service.setComingSoon(admin, "course-4", true);
    expect(slugs(await service.getCatalog({}))).toContain("brouillon-cache");
    expect(memory.audits.at(-1)?.action).toBe("course.announced");
    await expect(service.setComingSoon(admin, "course-1", true)).rejects.toThrow(ValidationError);
    await expect(service.setComingSoon(student, "course-4", false)).rejects.toThrow(
      AccessDeniedError,
    );
    const announced = memory.course("course-2");
    if (announced) Object.assign(announced, readyFields);
    await service.publishCourse(admin, "course-2");
    expect(memory.course("course-2")?.comingSoon).toBe(false);
  });
});

describe("catalog service — course page", () => {
  const lesson = (id: string, type: "video" | "text", previewRank: number | null) => ({
    id,
    slug: id,
    title: `Leçon ${id}`,
    xpReward: 10,
    type,
    previewRank,
    hasReadyVideo: type === "video",
    hasTextContent: type === "text",
  });

  function published() {
    const memory = memoryRepo();
    const course = memory.course("course-1");
    if (course) {
      Object.assign(course, readyFields, {
        status: "published",
        publishedAt: new Date(clock.getTime() - 40 * 24 * 60 * 60 * 1000),
        prerequisites: ["Les bases de JavaScript"],
        lifetimePrice: 15000,
        chapters: [
          {
            id: "chapter-1",
            title: "Les bases",
            lessons: [
              lesson("l1", "video", 1),
              lesson("l2", "video", 2),
              lesson("l3", "text", 3),
              lesson("l4", "video", null),
            ],
          },
        ],
      });
    }
    return { memory, service: memory.service() };
  }

  it("CAT-04 builds the course page with preview badges, duration and categories", async () => {
    const { service } = published();
    const page = await service.getCoursePage("react-debutant");
    expect(page).toMatchObject({
      title: "React débutant",
      domain: { name: "Développement web", slug: "developpement-web" },
      technology: { name: "React", slug: "react" },
      prerequisites: ["Les bases de JavaScript"],
      lifetimePrice: 15000,
      isNew: false,
      lessonCount: 4,
      freeLessonCount: 3,
      totalDurationSec: 1800,
      tone: "declic",
      glyph: "⚛",
    });
    expect(page?.chapters[0]?.lessons.map((l) => [l.badge, l.durationSec])).toEqual([
      ["public_preview", 600],
      ["free_preview", 600],
      ["free_preview", null],
      ["premium", 600],
    ]);
    // Mis en cache en JSON : aucune Date.
    expect(JSON.parse(JSON.stringify(page))).toEqual(page);
  });

  it("CAT-04 hides drafts and deleted courses", async () => {
    const { memory, service } = published();
    expect(await service.getCoursePage("brouillon-inconnu")).toBeNull();
    const course = memory.course("course-1");
    if (course) course.status = "draft";
    expect(await service.getCoursePage("react-debutant")).toBeNull();
  });
});
