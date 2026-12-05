import type { SessionUser } from "../accounts/auth-gateway";
import { assertAdmin } from "../accounts/policies";
import { NotFoundError, ValidationError } from "../shared/errors";
import { slugify } from "../shared/slug";
import { getPublicationChecklist } from "./policies";
import type { CatalogRepository, CategoryRow } from "./repository";
import {
  categoryInputSchema,
  courseDraftSchema,
  slugSchema,
  tagInputSchema,
  type CategoryInput,
  type CategoryNode,
  type ChecklistItem,
  type CourseDraftInput,
  type Tag,
  type TagInput,
} from "./schemas";

export type CatalogService = ReturnType<typeof createCatalogService>;

export function createCatalogService(repo: CatalogRepository) {
  /** Slug choisi, ou calculé depuis le nom ; refusé s'il est déjà pris. */
  async function resolveSlug(
    explicit: string | undefined,
    name: string,
    isTaken: (slug: string) => Promise<boolean>,
  ): Promise<string> {
    const parsed = slugSchema.safeParse(explicit ?? slugify(name));
    if (!parsed.success) {
      throw new ValidationError("Choisis une adresse (slug) d'au moins 2 caractères.", "slug");
    }
    if (await isTaken(parsed.data)) {
      throw new ValidationError(
        "Cette adresse est déjà utilisée par un cours ou une catégorie.",
        "slug",
      );
    }
    return parsed.data;
  }

  return {
    /** CAT-01 : arbre domaine › technologie, trié par position puis par nom. */
    async getCategoryTree(): Promise<CategoryNode[]> {
      return buildCategoryTree(await repo.listCategories());
    },

    /** ADM-08 : un domaine, ou une technologie rattachée à un domaine (deux niveaux au plus). */
    async createCategory(actor: SessionUser | null, input: CategoryInput): Promise<{ id: string }> {
      assertAdmin(actor);
      const data = categoryInputSchema.parse(input);
      if (data.parentId) {
        const parent = await repo.findCategory(data.parentId);
        if (!parent) throw new ValidationError("Ce domaine n'existe pas.", "parentId");
        if (parent.parentId !== null) {
          throw new ValidationError(
            "Une technologie se range dans un domaine, pas dans une autre technologie.",
            "parentId",
          );
        }
      }
      const slug = await resolveSlug(data.slug, data.name, repo.isPathSlugTaken);
      return repo.insertCategory({ ...data, slug });
    },

    listTags(): Promise<Tag[]> {
      return repo.listTags();
    },

    async createTag(actor: SessionUser | null, input: TagInput): Promise<{ id: string }> {
      assertAdmin(actor);
      const data = tagInputSchema.parse(input);
      const slug = await resolveSlug(data.slug, data.name, repo.isTagSlugTaken);
      return repo.insertTag({ name: data.name, slug });
    },

    /** ADM-03 : nouvelle formation en brouillon ; l'auteur en est le propriétaire. */
    async createCourseDraft(
      actor: SessionUser | null,
      input: CourseDraftInput,
    ): Promise<{ id: string }> {
      assertAdmin(actor);
      const data = courseDraftSchema.parse(input);
      if (!(await repo.findCategory(data.categoryId))) {
        throw new ValidationError("Cette catégorie n'existe pas.", "categoryId");
      }
      const slug = await resolveSlug(data.slug, data.title, repo.isPathSlugTaken);
      return repo.insertCourse({
        kind: "training",
        ownerId: actor.id,
        title: data.title,
        slug,
        categoryId: data.categoryId,
      });
    },

    /** ADM-03 : ce qui manque avant de pouvoir publier. */
    async getPublicationChecklist(
      actor: SessionUser | null,
      courseId: string,
    ): Promise<ChecklistItem[]> {
      assertAdmin(actor);
      const outline = await repo.findCourseOutline(courseId);
      if (!outline) throw new NotFoundError("course");
      return getPublicationChecklist(outline);
    },
  };
}

export function buildCategoryTree(rows: CategoryRow[]): CategoryNode[] {
  const node = ({ parentId: _parentId, ...row }: CategoryRow): CategoryNode => ({
    ...row,
    children: rows.filter((child) => child.parentId === row.id).map(node),
  });
  return rows.filter((row) => row.parentId === null).map(node);
}
