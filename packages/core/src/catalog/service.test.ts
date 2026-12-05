import { describe, expect, it } from "vitest";

import type { SessionUser } from "../accounts/auth-gateway";
import { AccessDeniedError, NotFoundError, ValidationError } from "../shared/errors";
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
  const categories: CategoryRow[] = [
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
  const tags: Tag[] = [{ id: "tag-1", name: "TypeScript", slug: "typescript" }];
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
  let next = 0;
  const repo: CatalogRepository = {
    listCategories: async () => categories,
    findCategory: async (id) => categories.find((c) => c.id === id) ?? null,
    insertCategory: async (category) => {
      const id = `new-category-${++next}`;
      categories.push({ ...category, id });
      return { id };
    },
    listTags: async () => tags,
    isTagSlugTaken: async (slug) => tags.some((t) => t.slug === slug),
    insertTag: async (tag) => {
      const id = `new-tag-${++next}`;
      tags.push({ ...tag, id });
      return { id };
    },
    isPathSlugTaken: async (slug) =>
      categories.some((c) => c.slug === slug) || courses.some((c) => c.slug === slug),
    insertCourse: async (course) => {
      const id = `new-course-${++next}`;
      courses.push({ ...course, id });
      return { id };
    },
    findCourseOutline: async () => null,
  };
  return { repo, categories, tags, courses };
}

describe("CAT-01 category tree", () => {
  it("CAT-01 nests technologies under their domain, ordered by position", async () => {
    const tree = await createCatalogService(memoryRepo().repo).getCategoryTree();
    expect(tree.map((d) => d.slug)).toEqual(["developpement-mobile", "developpement-web"]);
    expect(tree[1]?.children.map((t) => t.slug)).toEqual(["react"]);
    expect(tree[0]?.children).toEqual([]);
  });
});

describe("ADM-08 create a category", () => {
  it("ADM-08 creates a domain with a slug computed from its name", async () => {
    const { repo, categories } = memoryRepo();
    await createCatalogService(repo).createCategory(admin, { name: "Intelligence artificielle" });
    expect(categories.at(-1)).toMatchObject({
      slug: "intelligence-artificielle",
      parentId: null,
      tone: "paper",
    });
  });

  it("ADM-08 creates a technology inside a domain", async () => {
    const { repo, categories } = memoryRepo();
    await createCatalogService(repo).createCategory(admin, { name: "Vue.js", parentId: ids.web });
    expect(categories.at(-1)).toMatchObject({ slug: "vue-js", parentId: ids.web });
  });

  it("ADM-08 refuses a third level (technology inside a technology)", async () => {
    const service = createCatalogService(memoryRepo().repo);
    await expect(
      service.createCategory(admin, { name: "Hooks", parentId: ids.react }),
    ).rejects.toThrow(ValidationError);
  });

  it("ADM-08 refuses an unknown parent", async () => {
    const service = createCatalogService(memoryRepo().repo);
    await expect(
      service.createCategory(admin, { name: "Go", parentId: ids.unknown }),
    ).rejects.toThrow(ValidationError);
  });

  it("CAT-05 refuses a slug already used by a course, since /cours/[x] serves both", async () => {
    const service = createCatalogService(memoryRepo().repo);
    await expect(service.createCategory(admin, { name: "React débutant" })).rejects.toMatchObject({
      field: "slug",
    });
  });

  it("ADM-01 refuses a student", async () => {
    const service = createCatalogService(memoryRepo().repo);
    await expect(service.createCategory(student, { name: "Go" })).rejects.toThrow(
      AccessDeniedError,
    );
    await expect(service.createCategory(null, { name: "Go" })).rejects.toThrow(AccessDeniedError);
  });
});

describe("ADM-08 create a tag", () => {
  it("ADM-08 creates a tag and refuses a duplicate slug", async () => {
    const { repo, tags } = memoryRepo();
    const service = createCatalogService(repo);
    await service.createTag(admin, { name: "Tailwind CSS" });
    expect(tags.at(-1)).toMatchObject({ slug: "tailwind-css" });
    await expect(service.createTag(admin, { name: "TypeScript" })).rejects.toThrow(ValidationError);
  });
});

describe("ADM-03 create a course draft", () => {
  it("ADM-03 creates a training draft owned by its author", async () => {
    const { repo, courses } = memoryRepo();
    await createCatalogService(repo).createCourseDraft(admin, {
      title: "Next.js en pratique",
      categoryId: ids.react,
    });
    expect(courses.at(-1)).toMatchObject({
      kind: "training",
      ownerId: "admin-1",
      slug: "next-js-en-pratique",
    });
  });

  it("CAT-05 refuses a course slug already used by a category", async () => {
    const service = createCatalogService(memoryRepo().repo);
    await expect(
      service.createCourseDraft(admin, { title: "React", categoryId: ids.react }),
    ).rejects.toMatchObject({ field: "slug" });
  });

  it("ADM-03 refuses an unknown category", async () => {
    const service = createCatalogService(memoryRepo().repo);
    await expect(
      service.createCourseDraft(admin, { title: "Go en pratique", categoryId: ids.unknown }),
    ).rejects.toMatchObject({ field: "categoryId" });
  });

  it("ADM-03 reports a missing course on the checklist", async () => {
    const service = createCatalogService(memoryRepo().repo);
    await expect(service.getPublicationChecklist(admin, "missing")).rejects.toThrow(NotFoundError);
  });
});
