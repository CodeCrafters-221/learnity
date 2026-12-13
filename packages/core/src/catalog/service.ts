import type { SessionUser } from "../accounts/auth-gateway";
import { assertAdmin } from "../accounts/policies";
import type { AuditLog } from "../shared/audit.repository";
import { NotFoundError, ValidationError } from "../shared/errors";
import { slugify } from "../shared/slug";
import { lessonBadge, type CoursePage } from "./course-page";
import { getPublicationChecklist, isPublishable } from "./policies";
import {
  catalogQuerySchema,
  NEW_COURSE_DAYS,
  type CatalogPage,
  type CatalogPath,
  type CatalogQueryInput,
} from "./public-catalog";
import type { CatalogRepository, CategoryRow } from "./repository";
import { createStructureMethods } from "./structure";
import {
  categoryInputSchema,
  categoryOrderSchema,
  courseDraftSchema,
  courseUpdateSchema,
  slugSchema,
  tagInputSchema,
  type CategoryInput,
  type CategoryNode,
  type ChecklistItem,
  type CourseDraftInput,
  type CourseForEdit,
  type CourseListItem,
  type CourseStatusFilter,
  type CourseUpdateInput,
  type StructureChapter,
  type Tag,
  type TagInput,
} from "./schemas";

export type CatalogService = ReturnType<typeof createCatalogService>;

export type CatalogDeps = {
  repo: CatalogRepository;
  audit: AuditLog;
  /** Horloge injectable pour les tests (dates de publication et de suppression). */
  now?: () => Date;
};

export function createCatalogService({ repo, audit, now = () => new Date() }: CatalogDeps) {
  /** Slug choisi, ou calculé depuis le nom ; refusé s'il est déjà pris. */
  async function resolveSlug(
    explicit: string | undefined,
    name: string,
    isTaken: (slug: string) => Promise<boolean>,
    takenMessage = "Cette adresse est déjà utilisée par un cours ou une catégorie.",
  ): Promise<string> {
    const parsed = slugSchema.safeParse(explicit ?? slugify(name));
    if (!parsed.success) {
      throw new ValidationError("Choisis une adresse (slug) d'au moins 2 caractères.", "slug");
    }
    if (await isTaken(parsed.data)) throw new ValidationError(takenMessage, "slug");
    return parsed.data;
  }

  /** Le parent d'une technologie doit être un domaine : l'arbre a deux niveaux au plus. */
  async function checkParent(parentId: string | null, categoryId?: string): Promise<void> {
    if (!parentId) return;
    if (parentId === categoryId) {
      throw new ValidationError("Une catégorie ne peut pas se ranger dans elle-même.", "parentId");
    }
    const parent = await repo.findCategory(parentId);
    if (!parent) throw new ValidationError("Ce domaine n'existe pas.", "parentId");
    if (parent.parentId !== null) {
      throw new ValidationError(
        "Une technologie se range dans un domaine, pas dans une autre technologie.",
        "parentId",
      );
    }
  }

  async function findCategoryOrThrow(id: string): Promise<CategoryRow> {
    const category = await repo.findCategory(id);
    if (!category) throw new NotFoundError("category");
    return category;
  }

  async function findCourseOrThrow(courseId: string): Promise<CourseForEdit> {
    const course = await repo.findCourseForEdit(courseId);
    // Le renforcement a son propre back-office (sprint 4) : on ne l'ouvre pas ici.
    if (!course || course.kind !== "training") throw new NotFoundError("course");
    return course;
  }

  /** Position suivante dans une fratrie : la nouvelle catégorie va en dernier. */
  async function nextPosition(parentId: string | null): Promise<number> {
    const siblings = (await repo.listCategories()).filter((c) => c.parentId === parentId);
    return siblings.reduce((max, c) => Math.max(max, c.position + 1), 0);
  }

  /**
   * Tags saisis en texte (« react, hooks ») → identifiants. Un tag inconnu est créé et journalisé ;
   * deux noms qui donnent la même adresse ne comptent qu'une fois.
   */
  async function resolveTagNames(actorId: string, names: string[]): Promise<string[]> {
    // Tout vérifier avant de créer quoi que ce soit : une saisie refusée ne laisse aucun tag.
    const wanted = names.map((name) => ({ name, slug: slugify(name) }));
    const invalid = wanted.find(({ slug }) => !slugSchema.safeParse(slug).success);
    if (invalid) {
      throw new ValidationError(
        `« ${invalid.name} » n'est pas un tag valide : 2 lettres ou chiffres au moins.`,
        "tags",
      );
    }
    const bySlug = new Map((await repo.listTags()).map((tag) => [tag.slug, tag.id]));
    const ids: string[] = [];
    for (const { name, slug } of wanted) {
      let id = bySlug.get(slug);
      if (!id) {
        ({ id } = await repo.insertTag({ name, slug }));
        bySlug.set(slug, id);
        await audit.record({
          actorId,
          action: "tag.created",
          targetType: "tag",
          targetId: id,
          data: { name, slug },
        });
      }
      if (!ids.includes(id)) ids.push(id);
    }
    return ids;
  }

  return {
    ...createStructureMethods({ repo, audit }),

    /** CAT-01 : arbre domaine › technologie, trié par position puis par nom. */
    async getCategoryTree(): Promise<CategoryNode[]> {
      const [rows, counts] = await Promise.all([
        repo.listCategories(),
        repo.countCoursesByCategory(),
      ]);
      return buildCategoryTree(rows, counts);
    },

    /** ADM-08 : un domaine, ou une technologie rattachée à un domaine (deux niveaux au plus). */
    async createCategory(actor: SessionUser | null, input: CategoryInput): Promise<{ id: string }> {
      assertAdmin(actor);
      const data = categoryInputSchema.parse(input);
      await checkParent(data.parentId);
      const slug = await resolveSlug(data.slug, data.name, (s) => repo.isPathSlugTaken(s));
      const category = { ...data, slug, position: await nextPosition(data.parentId) };
      const { id } = await repo.insertCategory(category);
      await audit.record({
        actorId: actor.id,
        action: "category.created",
        targetType: "category",
        targetId: id,
        data: { name: category.name, slug, parentId: category.parentId },
      });
      return { id };
    },

    /**
     * ADM-08 : renommer, changer de domaine, de teinte, de glyphe ou d'adresse. Changer le slug
     * change l'URL publique (`/cours/[x]`) : c'est journalisé.
     */
    async updateCategory(
      actor: SessionUser | null,
      id: string,
      input: CategoryInput,
    ): Promise<void> {
      assertAdmin(actor);
      const current = await findCategoryOrThrow(id);
      const data = categoryInputSchema.parse(input);
      await checkParent(data.parentId, id);
      if (data.parentId !== null && current.parentId === null) {
        const hasChildren = (await repo.listCategories()).some((c) => c.parentId === id);
        if (hasChildren) {
          throw new ValidationError(
            "Ce domaine contient des technologies : déplace-les avant d'en faire une technologie.",
            "parentId",
          );
        }
      }
      const slug = await resolveSlug(data.slug ?? current.slug, data.name, (s) =>
        repo.isPathSlugTaken(s, { categoryId: id }),
      );
      const position =
        data.parentId === current.parentId ? current.position : await nextPosition(data.parentId);
      await repo.updateCategory(id, { ...data, slug, position });
      await audit.record({
        actorId: actor.id,
        action: "category.updated",
        targetType: "category",
        targetId: id,
        data: {
          before: { name: current.name, slug: current.slug, parentId: current.parentId },
          after: { name: data.name, slug, parentId: data.parentId },
        },
      });
    },

    /**
     * ADM-08 : ordre d'une fratrie après un glisser-déposer (domaines entre eux, ou technologies
     * d'un même domaine). L'ordre envoyé doit contenir exactement les sœurs actuelles.
     */
    async reorderCategories(
      actor: SessionUser | null,
      parentId: string | null,
      orderedIds: string[],
    ): Promise<void> {
      assertAdmin(actor);
      const ids = categoryOrderSchema.parse(orderedIds);
      const siblings = (await repo.listCategories()).filter((c) => c.parentId === parentId);
      if (
        ids.length !== siblings.length ||
        new Set(ids).size !== ids.length ||
        !siblings.every((c) => ids.includes(c.id))
      ) {
        throw new ValidationError(
          "Les catégories ont changé entre-temps : recharge la page et recommence.",
        );
      }
      await repo.setCategoryPositions(ids.map((id, position) => ({ id, position })));
    },

    /** ADM-08 : seule une catégorie vide (sans technologie ni cours) se supprime. */
    async deleteCategory(actor: SessionUser | null, id: string): Promise<void> {
      assertAdmin(actor);
      const current = await findCategoryOrThrow(id);
      const [rows, counts] = await Promise.all([
        repo.listCategories(),
        repo.countCoursesByCategory(),
      ]);
      if (rows.some((c) => c.parentId === id)) {
        throw new ValidationError("Ce domaine contient des technologies : supprime-les d'abord.");
      }
      if ((counts[id] ?? 0) > 0) {
        throw new ValidationError(
          "Des cours sont rangés dans cette catégorie : déplace-les avant de la supprimer.",
        );
      }
      await repo.deleteCategory(id);
      await audit.record({
        actorId: actor.id,
        action: "category.deleted",
        targetType: "category",
        targetId: id,
        data: { name: current.name, slug: current.slug, parentId: current.parentId },
      });
    },

    listTags(): Promise<Tag[]> {
      return repo.listTags();
    },

    async createTag(actor: SessionUser | null, input: TagInput): Promise<{ id: string }> {
      assertAdmin(actor);
      const data = tagInputSchema.parse(input);
      const slug = await resolveSlug(
        data.slug,
        data.name,
        (s) => repo.isTagSlugTaken(s),
        "Ce tag existe déjà.",
      );
      const { id } = await repo.insertTag({ name: data.name, slug });
      await audit.record({
        actorId: actor.id,
        action: "tag.created",
        targetType: "tag",
        targetId: id,
        data: { name: data.name, slug },
      });
      return { id };
    },

    /** Le tag est retiré des cours qui le portent (course_tags en cascade). */
    async deleteTag(actor: SessionUser | null, id: string): Promise<void> {
      assertAdmin(actor);
      const tag = await repo.findTag(id);
      if (!tag) throw new NotFoundError("tag");
      await repo.deleteTag(id);
      await audit.record({
        actorId: actor.id,
        action: "tag.deleted",
        targetType: "tag",
        targetId: id,
        data: { name: tag.name, slug: tag.slug },
      });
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
      const slug = await resolveSlug(data.slug, data.title, (s) => repo.isPathSlugTaken(s));
      return repo.insertCourse({
        kind: "training",
        ownerId: actor.id,
        title: data.title,
        slug,
        categoryId: data.categoryId,
      });
    },

    /** ADM-03 : liste des formations de l'admin, filtrable par statut. */
    async listCourses(
      actor: SessionUser | null,
      filter: CourseStatusFilter = "all",
    ): Promise<CourseListItem[]> {
      assertAdmin(actor);
      return repo.listTrainingCourses(filter === "all" ? undefined : filter);
    },

    /** ADM-03 : le cours ouvert dans l'éditeur, avec sa liste « Avant de publier ». */
    async getCourseForEdit(
      actor: SessionUser | null,
      courseId: string,
    ): Promise<{
      course: CourseForEdit;
      checklist: ChecklistItem[];
      structure: StructureChapter[];
    }> {
      assertAdmin(actor);
      const course = await findCourseOrThrow(courseId);
      const outline = await repo.findCourseOutline(courseId);
      if (!outline) throw new NotFoundError("course");
      return {
        course,
        checklist: getPublicationChecklist(outline),
        structure: outline.chapters,
      };
    },

    /**
     * ADM-03 : informations et réglages. Un cours publié doit rester publiable : on refuse une
     * modification qui viderait son résumé ou ses objectifs. Le prix et l'adresse sont journalisés.
     */
    async updateCourse(
      actor: SessionUser | null,
      courseId: string,
      input: CourseUpdateInput,
    ): Promise<void> {
      assertAdmin(actor);
      const current = await findCourseOrThrow(courseId);
      const data = courseUpdateSchema.parse(input);
      if (!(await repo.findCategory(data.categoryId))) {
        throw new ValidationError("Cette catégorie n'existe pas.", "categoryId");
      }
      const slug = await resolveSlug(data.slug ?? current.slug, data.title, (s) =>
        repo.isPathSlugTaken(s, { courseId }),
      );
      const patch = {
        title: data.title,
        slug,
        summary: data.summary,
        categoryId: data.categoryId,
        level: data.level,
        format: data.format,
        objectives: data.objectives,
        prerequisites: data.prerequisites,
        lifetimePrice: data.lifetimePrice,
      };
      if (current.status === "published") {
        const outline = await repo.findCourseOutline(courseId);
        if (outline && !isPublishable({ ...outline, ...patch })) {
          throw new ValidationError(
            "Ce cours est publié : il doit garder un titre, un résumé, une catégorie et au moins un objectif. Repasse-le en brouillon pour le modifier librement.",
          );
        }
      }
      // En dernier : un tag n'est créé que si la modification est acceptée.
      const tagIds = await resolveTagNames(actor.id, data.tags);
      await repo.updateCourse(courseId, patch, tagIds);
      await audit.record({
        actorId: actor.id,
        action: "course.updated",
        targetType: "course",
        targetId: courseId,
        data: {
          before: {
            title: current.title,
            slug: current.slug,
            lifetimePrice: current.lifetimePrice,
          },
          after: { title: patch.title, slug, lifetimePrice: patch.lifetimePrice },
        },
      });
    },

    /**
     * CAT-02 : un brouillon peut être annoncé dans le catalogue (carte « Bientôt disponible »,
     * non cliquable). La publication retire l'annonce.
     */
    async setComingSoon(
      actor: SessionUser | null,
      courseId: string,
      comingSoon: boolean,
    ): Promise<void> {
      assertAdmin(actor);
      const course = await findCourseOrThrow(courseId);
      if (course.status === "published") {
        throw new ValidationError("Ce cours est déjà publié : il est visible dans le catalogue.");
      }
      if (course.comingSoon === comingSoon) return;
      if (comingSoon && (!course.categoryId || course.title.trim().length === 0)) {
        throw new ValidationError("Choisis d'abord une catégorie pour annoncer ce cours.");
      }
      await repo.setComingSoon(courseId, comingSoon);
      await audit.record({
        actorId: actor.id,
        action: comingSoon ? "course.announced" : "course.unannounced",
        targetType: "course",
        targetId: courseId,
        data: { title: course.title, slug: course.slug },
      });
    },

    /** CAT-02, CAT-03 : catalogue public, filtré ; null si le chemin ne désigne aucune catégorie. */
    async getCatalog(input: CatalogQueryInput): Promise<CatalogPage | null> {
      const query = catalogQuerySchema.parse(input);
      const [all, usedIds] = await Promise.all([
        repo.listCategories(),
        repo.listCatalogCategoryIds(),
      ]);
      const path = catalogPathOf(all, query.domainSlug, query.technologySlug);
      if (path.kind === "none" && (query.domainSlug || query.technologySlug)) return null;
      if (path.kind === "domain" && query.technologySlug) return null;

      const byId = new Map(all.map((category) => [category.id, category]));
      const domainRow = path.kind === "none" ? null : all.find((c) => c.slug === path.domain.slug);
      const inDomain = all.filter(
        (category) =>
          category.parentId !== null && (!domainRow || category.parentId === domainRow.id),
      );
      const used = new Set(usedIds);
      const offered = inDomain.filter((category) => used.has(category.id));

      let categoryIds: string[] | null = null;
      if (path.kind === "technology") {
        const technology = all.find((c) => c.slug === path.technology.slug);
        categoryIds = technology ? [technology.id] : [];
      } else if (query.technologies.length > 0) {
        categoryIds = inDomain.filter((c) => query.technologies.includes(c.slug)).map((c) => c.id);
      } else if (domainRow) {
        categoryIds = [domainRow.id, ...inDomain.map((c) => c.id)];
      }

      const rows = await repo.listCatalogCourses({
        categoryIds,
        levels: query.levels,
        formats: query.formats,
        preview: query.preview,
        publishedSince: query.recent ? new Date(now().getTime() - NEW_COURSE_DAYS * DAY_MS) : null,
        q: query.q,
      });

      return {
        // Les domaines qui ont au moins un cours visible (eux ou une de leurs technologies), et
        // celui qui est ouvert.
        domains: all
          .filter(
            (c) =>
              c.parentId === null &&
              (c.id === domainRow?.id ||
                used.has(c.id) ||
                all.some((child) => child.parentId === c.id && used.has(child.id))),
          )
          .map(({ name, slug }) => ({ name, slug })),
        domain: path.kind === "none" ? null : path.domain,
        technology: path.kind === "technology" ? path.technology : null,
        technologies: offered.map(({ name, slug }) => ({ name, slug })),
        query,
        courses: rows.map((row) => {
          const category = row.categoryId ? byId.get(row.categoryId) : undefined;
          const parent = category?.parentId ? byId.get(category.parentId) : undefined;
          return {
            slug: row.slug,
            title: row.title,
            domainName: parent?.name ?? category?.name ?? "",
            technologyName: parent ? (category?.name ?? "") : "",
            level: row.level,
            format: row.format,
            lessonCount: row.lessonCount,
            freeLessonCount: row.freeLessonCount,
            tone: row.coverTone ?? category?.tone ?? "ink",
            glyph: row.coverGlyph ?? category?.glyph ?? "</>",
            comingSoon: row.comingSoon,
          };
        }),
      };
    },

    /** CAT-04 : fiche publique d'un cours publié ; null s'il n'existe pas ou n'est pas publié. */
    async getCoursePage(slug: string): Promise<CoursePage | null> {
      const [course, all] = await Promise.all([
        repo.findPublishedCourse(slug),
        repo.listCategories(),
      ]);
      if (!course) return null;
      const category = all.find((c) => c.id === course.categoryId);
      const parent = category?.parentId ? all.find((c) => c.id === category.parentId) : undefined;
      const pick = (row: CategoryRow | undefined) =>
        row ? { name: row.name, slug: row.slug } : null;
      const lessons = course.chapters.flatMap((chapter) => chapter.lessons);
      const newSince = now().getTime() - NEW_COURSE_DAYS * DAY_MS;
      return {
        slug: course.slug,
        title: course.title,
        summary: course.summary,
        domain: pick(parent ?? category),
        technology: parent ? pick(category) : null,
        level: course.level,
        format: course.format,
        objectives: course.objectives,
        prerequisites: course.prerequisites,
        tone: course.coverTone ?? category?.tone ?? "ink",
        glyph: course.coverGlyph ?? category?.glyph ?? "</>",
        lifetimePrice: course.lifetimePrice,
        publishedAt: course.publishedAt?.toISOString() ?? null,
        isNew: course.publishedAt !== null && course.publishedAt.getTime() >= newSince,
        lessonCount: lessons.length,
        freeLessonCount: lessons.filter((lesson) => lesson.previewRank !== null).length,
        firstPreviewSlug: lessons.find((lesson) => lesson.previewRank === 1)?.slug ?? null,
        totalDurationSec: lessons.reduce(
          (sum, lesson) => sum + (lesson.type === "video" ? (lesson.durationSec ?? 0) : 0),
          0,
        ),
        chapters: course.chapters.map((chapter) => ({
          title: chapter.title,
          lessons: chapter.lessons.map((lesson) => ({
            slug: lesson.slug,
            title: lesson.title,
            type: lesson.type,
            badge: lessonBadge(lesson.previewRank),
            durationSec: lesson.type === "video" && lesson.durationSec ? lesson.durationSec : null,
          })),
        })),
      };
    },

    /**
     * CAT-05 : ce que désigne `/cours/[slug]` (et `/cours/[slug]/[sous-slug]`). Un slug est unique
     * entre catégories et cours.
     */
    async resolveCatalogSlug(
      slug: string,
      subSlug?: string,
    ): Promise<CatalogPath | { kind: "course" }> {
      const path = catalogPathOf(await repo.listCategories(), slug, subSlug);
      if (path.kind !== "none" || subSlug) return path;
      return (await repo.isCourseSlug(slug)) ? { kind: "course" } : path;
    },

    /** ADM-03 : publication, seulement si toute la liste « Avant de publier » est cochée. */
    async publishCourse(actor: SessionUser | null, courseId: string): Promise<void> {
      assertAdmin(actor);
      const course = await findCourseOrThrow(courseId);
      if (course.status === "published") return;
      const outline = await repo.findCourseOutline(courseId);
      if (!outline || !isPublishable(outline)) {
        throw new ValidationError(
          "Ce cours n'est pas encore prêt : complète la liste « Avant de publier ».",
        );
      }
      // La date de première publication est conservée si le cours repasse par le brouillon.
      await repo.setCourseStatus(courseId, "published", course.publishedAt ?? now());
      await audit.record({
        actorId: actor.id,
        action: "course.published",
        targetType: "course",
        targetId: courseId,
        data: { title: course.title, slug: course.slug },
      });
    },

    /** ADM-03 : retour au brouillon ; le cours disparaît du catalogue public. */
    async unpublishCourse(actor: SessionUser | null, courseId: string): Promise<void> {
      assertAdmin(actor);
      const course = await findCourseOrThrow(courseId);
      if (course.status === "draft") return;
      await repo.setCourseStatus(courseId, "draft", course.publishedAt);
      await audit.record({
        actorId: actor.id,
        action: "course.unpublished",
        targetType: "course",
        targetId: courseId,
        data: { title: course.title, slug: course.slug },
      });
    },

    /**
     * ADM-03 : suppression logique (`deletedAt`), réservée aux brouillons. Le slug reste réservé :
     * l'ancienne URL ne pourra pas désigner un autre cours.
     */
    async deleteCourse(actor: SessionUser | null, courseId: string): Promise<void> {
      assertAdmin(actor);
      const course = await findCourseOrThrow(courseId);
      if (course.status === "published") {
        throw new ValidationError("Repasse ce cours en brouillon avant de le supprimer.");
      }
      await repo.softDeleteCourse(courseId, now());
      await audit.record({
        actorId: actor.id,
        action: "course.deleted",
        targetType: "course",
        targetId: courseId,
        data: { title: course.title, slug: course.slug },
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

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Domaine et technologie désignés par le chemin. Une technologie seule (`/cours/react`) est
 * reconnue avec son domaine : la page redirige vers l'adresse complète.
 */
export function catalogPathOf(
  all: readonly CategoryRow[],
  slug?: string,
  subSlug?: string,
): CatalogPath {
  if (!slug) return { kind: "none" };
  const first = all.find((category) => category.slug === slug);
  if (!first) return { kind: "none" };
  const pick = ({ name, slug: value }: CategoryRow) => ({ name, slug: value });
  if (first.parentId === null) {
    if (!subSlug) return { kind: "domain", domain: pick(first) };
    const technology = all.find((c) => c.slug === subSlug && c.parentId === first.id);
    return technology
      ? { kind: "technology", domain: pick(first), technology: pick(technology) }
      : { kind: "none" };
  }
  if (subSlug) return { kind: "none" };
  const parent = all.find((category) => category.id === first.parentId);
  return parent
    ? { kind: "technology", domain: pick(parent), technology: pick(first) }
    : { kind: "none" };
}

export function buildCategoryTree(
  rows: CategoryRow[],
  courseCounts: Record<string, number> = {},
): CategoryNode[] {
  const node = ({ parentId: _parentId, ...row }: CategoryRow): CategoryNode => ({
    ...row,
    courseCount: courseCounts[row.id] ?? 0,
    children: rows.filter((child) => child.parentId === row.id).map(node),
  });
  return rows.filter((row) => row.parentId === null).map(node);
}
