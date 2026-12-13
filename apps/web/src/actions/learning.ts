"use server";

// Server Actions du lecteur de leçon. Règle d'écriture d'AGENTS.md : valider avec Zod → vérifier
// la session → appeler core/learning, qui repasse par getAccess.
import { lessonRefSchema, NotFoundError, videoPositionSchema } from "@learnity/core";

import { core } from "@/lib/server";
import { getCurrentUser } from "@/lib/session";

/**
 * LRN-04 : position de lecture, envoyée par le lecteur pendant la lecture et à la pause. Sans
 * droit payant, core n'enregistre rien (BR-13) ; une erreur ne doit jamais gêner la lecture.
 */
export async function saveVideoPositionAction(input: unknown): Promise<void> {
  const parsed = videoPositionSchema.safeParse(input);
  if (!parsed.success) return;
  const user = await getCurrentUser();
  if (!user) return;
  try {
    await core.learning.saveVideoPosition(user.id, parsed.data);
  } catch (error) {
    // Leçon dépubliée ou supprimée entre-temps : rien à enregistrer.
    if (!(error instanceof NotFoundError)) throw error;
  }
}

/** LRN-01 : nouvelle URL signée quand la précédente a expiré pendant la lecture. */
export async function refreshPlaybackUrlAction(input: unknown): Promise<string | null> {
  const parsed = lessonRefSchema.safeParse(input);
  if (!parsed.success) return null;
  const user = await getCurrentUser();
  try {
    return await core.learning.refreshPlaybackUrl(user?.id ?? null, parsed.data);
  } catch (error) {
    if (error instanceof NotFoundError) return null;
    throw error;
  }
}
