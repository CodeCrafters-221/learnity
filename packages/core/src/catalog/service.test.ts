import { describe, expect, it } from "vitest";

import type { SessionUser } from "../accounts/auth-gateway";
import { AccessDeniedError, NotFoundError, ValidationError } from "../shared/errors";
import type { AuditEntry } from "../shared/audit.repository";
import type { CatalogRepository, CategoryRow, NewCourse } from "./repository";
import type { Tag } from "./schemas";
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
  let tags: Tag[] = [{ id: "tag-1", name: "TypeScript", slug: "typescript" }];
  const courses: (NewCourse & { id: string })[] = [
    {
      id: "course-1",
      kind: "training",
      ownerId: "admin-1",
      title: "React débutant",
      slug: "react-debutant",
      categoryId: ids.react,
    },
  ];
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
      for (const c of courses) counts[c.categoryId] = (counts[c.categoryId] ?? 0) + 1;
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
    insertCourse: async (course) => {
      const id = `new-course-${++next}`;
      courses.push({ ...course, id });
      return { id };
    },
    findCourseOutline: async () => null,
  };
  return {
    repo,
    courses,
    audits,
    service: () =>
      createCatalogService({ repo, audit: { record: async (entry) => void audits.push(entry) } }),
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
    await memory.service().deleteTag(admin, "tag-1");
    expect(memory.tags()).toEqual([]);
    expect(memory.audits[0]).toMatchObject({ action: "tag.deleted", targetId: "tag-1" });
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
