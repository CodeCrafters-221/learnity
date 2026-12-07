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

type StoredCourse = CourseForEdit & {
  deletedAt: Date | null;
  chapters: CourseOutline["chapters"];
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
      title: "Les bases",
      lessons: [
        {
          title: "Ton premier composant",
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
  const repo: CatalogRepository = {
    listCategories: async () => sorted(),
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
      return course ? { ...course, academicUnitId: null } : null;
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
      if (course) Object.assign(course, { status, publishedAt });
    },
    softDeleteCourse: async (id, at) => {
      const course = live(id);
      if (course) course.deletedAt = at;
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
    await expect(service.moveCategory(student, ids.mobile, "up")).rejects.toThrow(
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
  it("ADM-08 moves a domain up among its siblings", async () => {
    const memory = memoryRepo();
    await memory.service().moveCategory(admin, ids.mobile, "up");
    const tree = await memory.service().getCategoryTree();
    expect(tree.map((d) => d.slug)).toEqual(["developpement-mobile", "developpement-web"]);
  });

  it("ADM-08 does nothing when the category is already first", async () => {
    const memory = memoryRepo();
    await memory.service().moveCategory(admin, ids.web, "up");
    expect(memory.category(ids.web)?.position).toBe(0);
    expect(memory.category(ids.mobile)?.position).toBe(1);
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
    tagIds: [ids.tag, ids.tag],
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
      tagIds: [ids.tag],
    });
    expect(memory.audits[0]).toMatchObject({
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

  it("ADM-03 refuses an unknown category or tag", async () => {
    const service = memoryRepo().service();
    await expect(
      service.updateCourse(admin, "course-1", { ...input, categoryId: ids.unknown }),
    ).rejects.toMatchObject({ field: "categoryId" });
    await expect(
      service.updateCourse(admin, "course-1", { ...input, tagIds: [ids.unknown] }),
    ).rejects.toMatchObject({ field: "tagIds" });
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
