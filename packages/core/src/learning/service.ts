import { imagesOf, lessonContentSchema } from "../catalog/content";
import type { ImageSigner } from "../media/service";
import { NotFoundError } from "../shared/errors";
import { buildLessonPage } from "./lesson-page";
import { courseEntitlement, decideAccess } from "./policies";
import type { LearningRepository } from "./repository";
import type { Access, LessonPage } from "./schemas";

export type LearningDeps = {
  repo: LearningRepository;
  /** URL signées des images du résumé, demandées seulement après `getAccess`. */
  signImages: ImageSigner;
  now?: () => Date;
};

export function createLearningService({ repo, signImages, now = () => new Date() }: LearningDeps) {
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
      const paidOnCourse = courseEntitlement(
        { courseId: outline.id, courseKind: outline.kind },
        entitlements,
        now(),
      );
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
      if (!page.access.granted) return { ...page, content: null, imageUrls: {} };

      const parsed = lessonContentSchema.safeParse(await repo.getLessonContent(lessonId));
      const content = parsed.success ? parsed.data : null;
      const urls = content
        ? await signImages(imagesOf(content).map((image) => image.attrs.assetId))
        : new Map<string, string>();
      return { ...page, content, imageUrls: Object.fromEntries(urls) };
    },
  };
}

export type LearningService = ReturnType<typeof createLearningService>;
