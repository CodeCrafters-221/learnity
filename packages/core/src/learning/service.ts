import { imagesOf, lessonContentSchema } from "../catalog/content";
import type { ImageSigner } from "../media/service";
import type { VideoProvider } from "../media/video";
import { NotFoundError } from "../shared/errors";
import { buildLessonPage } from "./lesson-page";
import { courseEntitlement, decideAccess } from "./policies";
import type { LearningRepository } from "./repository";
import {
  lessonRefSchema,
  videoPositionSchema,
  type Access,
  type Entitlement,
  type LessonForAccess,
  type LessonPage,
  type LessonVideoPlayer,
  type VideoPositionInput,
} from "./schemas";

/** Près de la fin, la reprise repart du début : la vidéo a été vue. */
const RESUME_END_MARGIN_SEC = 10;

export type LearningDeps = {
  repo: LearningRepository;
  /** URL signées des images du résumé, demandées seulement après `getAccess`. */
  signImages: ImageSigner;
  /** URL de lecture signées, demandées seulement après `getAccess` (LRN-01). */
  video: Pick<VideoProvider, "getPlaybackUrl">;
  now?: () => Date;
};

export function createLearningService({
  repo,
  signImages,
  video,
  now = () => new Date(),
}: LearningDeps) {
  /** Droit payant sur le cours de la leçon : progression suivie (BR-13). */
  function paidOn(lesson: Pick<LessonForAccess, "courseId" | "courseKind">, rights: Entitlement[]) {
    return courseEntitlement(lesson, rights, now()) !== undefined;
  }

  /** Lecteur d'une leçon déjà accordée par `getAccess` ; null si la vidéo n'est pas prête. */
  async function videoPlayer(
    lessonId: string,
    resumeFor: string | null,
  ): Promise<LessonVideoPlayer | null> {
    const stored = await repo.findLessonVideo(lessonId);
    if (!stored || stored.status !== "ready") return null;
    const position = resumeFor ? await repo.getVideoPosition(resumeFor, lessonId) : 0;
    const nearEnd =
      stored.durationSec !== null && position >= stored.durationSec - RESUME_END_MARGIN_SEC;
    return {
      url: await video.getPlaybackUrl(stored),
      durationSec: stored.durationSec,
      resumeAtSec: nearEnd ? 0 : position,
    };
  }

  /** Leçon par ses slugs, avec l'accès de l'apprenant. */
  async function openLesson(userId: string | null, courseSlug: string, lessonSlug: string) {
    const lesson = await repo.findLessonBySlugs(courseSlug, lessonSlug);
    if (!lesson) throw new NotFoundError("lesson");
    const rights = userId ? await repo.listEntitlements(userId) : [];
    return { lesson, rights, access: decideAccess(userId, lesson, rights, now()) };
  }

  return {
    /**
     * BR-01 : seule porte d'accès au contenu d'une leçon, côté serveur. Vidéo, texte, PDF et
     * progression passent par ici avant toute URL signée ou écriture.
     */
    async getAccess(userId: string | null, lessonId: string): Promise<Access> {
      const lesson = await repo.findLessonForAccess(lessonId);
      if (!lesson) throw new NotFoundError("lesson");
      const entitlements = userId ? await repo.listEntitlements(userId) : [];
      return decideAccess(userId, lesson, entitlements, now());
    },

    /**
     * LRN-02, LRN-03 : page du lecteur. Le programme est toujours visible ; le résumé et ses
     * images ne sont lus que si `getAccess` accorde la leçon.
     */
    async getLessonPage(
      userId: string | null,
      courseSlug: string,
      lessonSlug: string,
    ): Promise<LessonPage> {
      const outline = await repo.findCourseOutline(courseSlug);
      if (!outline) throw new NotFoundError("course");
      const entitlements = userId ? await repo.listEntitlements(userId) : [];
      // Lecture de la progression seulement avec un droit payant (BR-13).
      const paidOnCourse = paidOn({ courseId: outline.id, courseKind: outline.kind }, entitlements);
      const completed =
        userId && paidOnCourse ? await repo.listCompletedLessonIds(userId, outline.id) : [];
      const frame = buildLessonPage({
        outline,
        lessonSlug,
        userId,
        entitlements,
        completedLessonIds: new Set(completed),
        now: now(),
      });
      if (!frame) throw new NotFoundError("lesson");
      const { lessonId, ...page } = frame;
      if (!page.access.granted) return { ...page, content: null, imageUrls: {}, video: null };

      const parsed = lessonContentSchema.safeParse(await repo.getLessonContent(lessonId));
      const content = parsed.success ? parsed.data : null;
      const urls = content
        ? await signImages(imagesOf(content).map((image) => image.attrs.assetId))
        : new Map<string, string>();
      const player =
        page.lesson.type === "video"
          ? await videoPlayer(lessonId, paidOnCourse ? userId : null)
          : null;
      return { ...page, content, imageUrls: Object.fromEntries(urls), video: player };
    },

    /**
     * LRN-01 : nouvelle URL de lecture quand la précédente a expiré pendant la lecture. Même porte
     * que la page : `getAccess`, sinon null.
     */
    async refreshPlaybackUrl(
      userId: string | null,
      input: { courseSlug: string; lessonSlug: string },
    ): Promise<string | null> {
      const { courseSlug, lessonSlug } = lessonRefSchema.parse(input);
      const { lesson, access } = await openLesson(userId, courseSlug, lessonSlug);
      if (!access.granted) return null;
      const stored = await repo.findLessonVideo(lesson.lessonId);
      if (!stored || stored.status !== "ready") return null;
      return video.getPlaybackUrl(stored);
    },

    /**
     * LRN-04 : enregistre la position de lecture et la dernière leçon ouverte du cours. Rien sans
     * droit payant sur le cours (BR-13) : renvoie false.
     */
    async saveVideoPosition(userId: string, input: VideoPositionInput): Promise<boolean> {
      const { courseSlug, lessonSlug, positionSec } = videoPositionSchema.parse(input);
      const { lesson, rights, access } = await openLesson(userId, courseSlug, lessonSlug);
      if (!access.granted || !paidOn(lesson, rights)) return false;
      await repo.saveVideoPosition({
        userId,
        lessonId: lesson.lessonId,
        courseId: lesson.courseId,
        positionSec,
        at: now(),
      });
      return true;
    },
  };
}

export type LearningService = ReturnType<typeof createLearningService>;
