import { NotFoundError } from "../shared/errors";
import { decideAccess } from "./policies";
import type { LearningRepository } from "./repository";
import type { Access } from "./schemas";

export type LearningDeps = {
  repo: LearningRepository;
  now?: () => Date;
};

export function createLearningService({ repo, now = () => new Date() }: LearningDeps) {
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
  };
}

export type LearningService = ReturnType<typeof createLearningService>;
