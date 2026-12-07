// ADM-04 : structure d'une formation (chapitres, leçons, ordre, visibilité, XP).
// Fusionné dans le service catalogue (`createCatalogService`) : même module, mêmes dépendances.
import type { SessionUser } from "../accounts/auth-gateway";
import { assertAdmin } from "../accounts/policies";
import type { AuditLog } from "../shared/audit.repository";
import { NotFoundError, ValidationError } from "../shared/errors";
import { slugify } from "../shared/slug";
import { isPublishable } from "./policies";
import type { CatalogRepository, ChapterRow, LessonRow } from "./repository";
import {
  chapterInputSchema,
  lessonUpdateSchema,
  MAX_PREVIEW_RANK,
  newLessonSchema,
  structureOrderSchema,
  type ChapterInput,
  type CourseOutline,
  type LessonUpdateInput,
  type LessonVisibility,
  type NewLessonInput,
  type StructureOrderInput,
} from "./schemas";

const NEW_CHAPTER_TITLE = "Nouveau chapitre";
const NEW_LESSON_TITLE = "Nouvelle leçon";
const DEFAULT_XP = 10;

type StructureDeps = { repo: CatalogRepository; audit: AuditLog };

export function createStructureMethods({ repo, audit }: StructureDeps) {
  /** La formation, non supprimée ; le renforcement a son propre back-office (sprint 4). */
  async function outlineOrThrow(courseId: string): Promise<CourseOutline> {
    const outline = await repo.findCourseOutline(courseId);
    if (!outline || outline.kind !== "training") throw new NotFoundError("course");
    return outline;
  }

  async function chapterOrThrow(chapterId: string): Promise<ChapterRow> {
    const chapter = await repo.findChapter(chapterId);
    if (!chapter) throw new NotFoundError("chapter");
    await outlineOrThrow(chapter.courseId);
    return chapter;
  }

  async function lessonOrThrow(lessonId: string): Promise<LessonRow> {
    const lesson = await repo.findLesson(lessonId);
    if (!lesson) throw new NotFoundError("lesson");
    await outlineOrThrow(lesson.courseId);
    return lesson;
  }

  /**
   * Un cours publié doit rester publiable : on applique le changement à sa structure en mémoire
   * et on refuse s'il casserait la liste « Avant de publier » (ex. supprimer la leçon d'aperçu).
   */
  async function guardPublished(
    courseId: string,
    change: (outline: CourseOutline) => CourseOutline,
  ): Promise<void> {
    const outline = await outlineOrThrow(courseId);
    const course = await repo.findCourseForEdit(courseId);
    if (course?.status !== "published") return;
    if (!isPublishable(change(outline))) {
      throw new ValidationError(
        "Ce cours est publié : ce changement le rendrait incomplet. Repasse-le en brouillon pour le faire.",
      );
    }
  }

  /** Slug de leçon unique dans le cours : « les-props », puis « les-props-2 »… */
  async function lessonSlug(courseId: string, title: string, except?: string): Promise<string> {
    const base = slugify(title) || "lecon";
    for (let n = 1; ; n++) {
      const candidate = n === 1 ? base : `${base}-${n}`;
      if (candidate === except || !(await repo.isLessonSlugTaken(courseId, candidate))) {
        return candidate;
      }
    }
  }

  /**
   * Visibilité → previewRank. Un seul aperçu public (1) et deux aperçus « compte gratuit »
   * (2 et 3) par cours (BR-01) ; la leçon garde son rang si sa visibilité ne change pas.
   */
  function previewRankFor(
    visibility: LessonVisibility,
    lesson: LessonRow,
    outline: CourseOutline,
  ): number | null {
    if (visibility === "paid") return null;
    const others = outline.chapters
      .flatMap((chapter) => chapter.lessons)
      .filter((other) => other.id !== lesson.id);
    if (visibility === "public") {
      const holder = others.find((other) => other.previewRank === 1);
      if (holder) {
        throw new ValidationError(
          `« ${holder.title} » est déjà l'aperçu public : passe-la d'abord en « Aperçu compte gratuit » ou « Premium ou achat ».`,
          "visibility",
        );
      }
      return 1;
    }
    if (lesson.previewRank !== null && lesson.previewRank > 1) return lesson.previewRank;
    const taken = new Set(others.map((other) => other.previewRank));
    for (let rank = 2; rank <= MAX_PREVIEW_RANK; rank++) {
      if (!taken.has(rank)) return rank;
    }
    throw new ValidationError(
      "Deux leçons au plus en aperçu compte gratuit : passe d'abord l'une d'elles en « Premium ou achat ».",
      "visibility",
    );
  }

  return {
    /** ADM-04 : « + Chapitre ». Créé en dernier avec un titre provisoire, renommé ensuite. */
    async addChapter(actor: SessionUser | null, courseId: string): Promise<{ id: string }> {
      assertAdmin(actor);
      const outline = await outlineOrThrow(courseId);
      const created = await repo.insertChapter({
        courseId,
        title: NEW_CHAPTER_TITLE,
        position: outline.chapters.length,
      });
      await repo.touchCourse(courseId);
      return created;
    },

    async renameChapter(
      actor: SessionUser | null,
      chapterId: string,
      input: ChapterInput,
    ): Promise<void> {
      assertAdmin(actor);
      const chapter = await chapterOrThrow(chapterId);
      const { title } = chapterInputSchema.parse(input);
      await repo.updateChapter(chapterId, { title });
      await repo.touchCourse(chapter.courseId);
    },

    /** Supprime le chapitre et ses leçons ; journalisé (le contenu des leçons est perdu). */
    async deleteChapter(actor: SessionUser | null, chapterId: string): Promise<void> {
      assertAdmin(actor);
      const chapter = await chapterOrThrow(chapterId);
      await guardPublished(chapter.courseId, (outline) => ({
        ...outline,
        chapters: outline.chapters.filter((c) => c.id !== chapterId),
      }));
      await repo.deleteChapter(chapterId);
      await repo.touchCourse(chapter.courseId);
      await audit.record({
        actorId: actor.id,
        action: "chapter.deleted",
        targetType: "chapter",
        targetId: chapterId,
        data: { courseId: chapter.courseId, title: chapter.title },
      });
    },

    /** ADM-04 : « + Leçon », en fin de chapitre, réservée au Premium par défaut. */
    async addLesson(
      actor: SessionUser | null,
      chapterId: string,
      input: NewLessonInput,
    ): Promise<{ id: string }> {
      assertAdmin(actor);
      const chapter = await chapterOrThrow(chapterId);
      const { type } = newLessonSchema.parse(input);
      const outline = await outlineOrThrow(chapter.courseId);
      // Un cours publié doit garder « chaque leçon a sa vidéo ou son texte » : une leçon vide le casserait.
      await guardPublished(chapter.courseId, (current) => ({
        ...current,
        chapters: current.chapters.map((c) =>
          c.id === chapterId
            ? {
                ...c,
                lessons: [
                  ...c.lessons,
                  {
                    id: "new",
                    title: NEW_LESSON_TITLE,
                    type,
                    xpReward: DEFAULT_XP,
                    previewRank: null,
                    hasReadyVideo: false,
                    hasTextContent: false,
                  },
                ],
              }
            : c,
        ),
      }));
      const siblings = outline.chapters.find((c) => c.id === chapterId)?.lessons.length ?? 0;
      const created = await repo.insertLesson({
        chapterId,
        courseId: chapter.courseId,
        title: NEW_LESSON_TITLE,
        slug: await lessonSlug(chapter.courseId, NEW_LESSON_TITLE),
        type,
        xpReward: DEFAULT_XP,
        position: siblings,
      });
      await repo.touchCourse(chapter.courseId);
      return created;
    },

    /** ADM-04 : titre, type, visibilité (previewRank) et XP de la leçon. */
    async updateLesson(
      actor: SessionUser | null,
      lessonId: string,
      input: LessonUpdateInput,
    ): Promise<void> {
      assertAdmin(actor);
      const lesson = await lessonOrThrow(lessonId);
      const data = lessonUpdateSchema.parse(input);
      const outline = await outlineOrThrow(lesson.courseId);
      const previewRank = previewRankFor(data.visibility, lesson, outline);
      await guardPublished(lesson.courseId, (current) => ({
        ...current,
        chapters: current.chapters.map((c) => ({
          ...c,
          lessons: c.lessons.map((l) => (l.id === lessonId ? { ...l, ...data, previewRank } : l)),
        })),
      }));
      // L'adresse de la leçon suit son titre tant que le cours n'est pas publié ; ensuite, elle
      // reste stable pour ne pas casser les liens partagés.
      const course = await repo.findCourseForEdit(lesson.courseId);
      const slug =
        course?.status === "published" || data.title === lesson.title
          ? lesson.slug
          : await lessonSlug(lesson.courseId, data.title, lesson.slug);
      await repo.updateLesson(lessonId, {
        title: data.title,
        type: data.type,
        previewRank,
        xpReward: data.xpReward,
        ...(slug === lesson.slug ? {} : { slug }),
      });
      await repo.touchCourse(lesson.courseId);
    },

    async deleteLesson(actor: SessionUser | null, lessonId: string): Promise<void> {
      assertAdmin(actor);
      const lesson = await lessonOrThrow(lessonId);
      await guardPublished(lesson.courseId, (outline) => ({
        ...outline,
        chapters: outline.chapters.map((c) => ({
          ...c,
          lessons: c.lessons.filter((l) => l.id !== lessonId),
        })),
      }));
      await repo.deleteLesson(lessonId);
      await repo.touchCourse(lesson.courseId);
      await audit.record({
        actorId: actor.id,
        action: "lesson.deleted",
        targetType: "lesson",
        targetId: lessonId,
        data: { courseId: lesson.courseId, title: lesson.title },
      });
    },

    /**
     * ADM-04 : ordre après un glisser-déposer (chapitres, et leçons déplacées d'un chapitre à
     * l'autre). L'ordre envoyé doit contenir exactement les chapitres et les leçons du cours.
     */
    async reorderStructure(
      actor: SessionUser | null,
      courseId: string,
      input: StructureOrderInput,
    ): Promise<void> {
      assertAdmin(actor);
      const order = structureOrderSchema.parse(input);
      const outline = await outlineOrThrow(courseId);
      const sameSet = (a: string[], b: string[]) =>
        a.length === b.length && new Set(a).size === a.length && a.every((id) => b.includes(id));
      const chapterIds = outline.chapters.map((c) => c.id);
      const lessonIds = outline.chapters.flatMap((c) => c.lessons.map((l) => l.id));
      if (
        !sameSet(
          order.map((o) => o.chapterId),
          chapterIds,
        ) ||
        !sameSet(
          order.flatMap((o) => o.lessonIds),
          lessonIds,
        )
      ) {
        throw new ValidationError(
          "La structure a changé entre-temps : recharge la page et recommence.",
        );
      }
      const lessonsById = new Map(
        outline.chapters.flatMap((c) => c.lessons).map((lesson) => [lesson.id, lesson]),
      );
      await guardPublished(courseId, (current) => ({
        ...current,
        chapters: order.map(({ chapterId, lessonIds: ids }) => ({
          id: chapterId,
          title: current.chapters.find((c) => c.id === chapterId)?.title ?? "",
          lessons: ids.flatMap((id) => lessonsById.get(id) ?? []),
        })),
      }));
      await repo.setStructureOrder(courseId, order);
      await repo.touchCourse(courseId);
    },
  };
}
