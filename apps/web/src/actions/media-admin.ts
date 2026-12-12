"use server";

// Server Actions des médias d'une leçon dans l'admin (ADM-05). Règle d'écriture d'AGENTS.md :
// valider avec Zod → vérifier la session et le rôle (requireAdmin) → appeler core/media.
// Le fichier lui-même ne passe jamais par ces actions : le navigateur l'envoie directement au
// stockage avec l'URL signée qu'elles renvoient.
import {
  uploadRequestSchema,
  type MediaStatus,
  type UploadedImage,
  type UploadTicket,
} from "@learnity/core";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { stateFromError } from "@/actions/form-helpers";
import type { FormState } from "@/components/form/form-state";
import { adminCoursePath } from "@/lib/routes";
import { core } from "@/lib/server";
import { requireAdmin } from "@/lib/session";
import { fr } from "@/messages/fr";

const t = fr.admin.courses.media;
const idSchema = z.uuid();

export type MediaActionResult<T = object> = ({ ok: true } & T) | { ok: false; message: string };

/** Message d'une erreur de core, qu'elle vise un champ ou le formulaire. */
function failure(error: unknown): { ok: false; message: string } {
  const state = stateFromError(error);
  const fieldMessage = Object.values(state.fieldErrors ?? {})[0];
  return { ok: false, message: state.message ?? fieldMessage ?? t.failed };
}

function ids(courseId: string, ...others: string[]): string[] | null {
  const all = [courseId, ...others];
  return all.every((value) => idSchema.safeParse(value).success) ? all : null;
}

/** 1. Vidéo annoncée (nom, taille) : URL signée pour l'envoyer à l'hébergeur. */
export async function requestVideoUploadAction(
  courseId: string,
  lessonId: string,
  file: unknown,
): Promise<MediaActionResult<{ ticket: UploadTicket }>> {
  const user = await requireAdmin();
  const parsed = uploadRequestSchema.safeParse(file);
  if (!ids(courseId, lessonId)) return { ok: false, message: t.failed };
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? t.failed };
  try {
    return { ok: true, ticket: await core.media.requestVideoUpload(user, lessonId, parsed.data) };
  } catch (error) {
    return failure(error);
  }
}

/** 3. Vidéo envoyée : vérifiée et liée à la leçon ; l'encodage commence. */
export async function completeVideoUploadAction(
  courseId: string,
  lessonId: string,
  assetId: string,
): Promise<MediaActionResult> {
  const user = await requireAdmin();
  if (!ids(courseId, lessonId, assetId)) return { ok: false, message: t.failed };
  try {
    await core.media.completeVideoUpload(user, lessonId, assetId);
  } catch (error) {
    return failure(error);
  }
  revalidatePath(adminCoursePath(courseId));
  return { ok: true };
}

/** Relevé de l'encodage, appelé tant que la vidéo est « en cours d'encodage ». */
export async function refreshVideoAction(
  courseId: string,
  lessonId: string,
): Promise<MediaActionResult<{ status: MediaStatus | null }>> {
  const user = await requireAdmin();
  if (!ids(courseId, lessonId)) return { ok: false, message: t.failed };
  try {
    const status = await core.media.refreshLessonVideo(user, lessonId);
    if (status !== "processing") revalidatePath(adminCoursePath(courseId));
    return { ok: true, status };
  } catch (error) {
    return failure(error);
  }
}

/** 1. PDF ou .zip annoncé : URL signée pour l'envoyer au stockage. */
export async function requestResourceUploadAction(
  courseId: string,
  lessonId: string,
  file: unknown,
): Promise<MediaActionResult<{ ticket: UploadTicket }>> {
  const user = await requireAdmin();
  const parsed = uploadRequestSchema.safeParse(file);
  if (!ids(courseId, lessonId)) return { ok: false, message: t.failed };
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? t.failed };
  try {
    return {
      ok: true,
      ticket: await core.media.requestResourceUpload(user, lessonId, parsed.data),
    };
  } catch (error) {
    return failure(error);
  }
}

/** 3. Fichier envoyé : vérifié, puis ajouté aux supports de la leçon. */
export async function completeResourceUploadAction(
  courseId: string,
  lessonId: string,
  assetId: string,
): Promise<MediaActionResult> {
  const user = await requireAdmin();
  if (!ids(courseId, lessonId, assetId)) return { ok: false, message: t.failed };
  try {
    await core.media.completeResourceUpload(user, lessonId, assetId);
  } catch (error) {
    return failure(error);
  }
  revalidatePath(adminCoursePath(courseId));
  return { ok: true };
}

/** « Retirer » un support (confirmé en deux temps dans l'éditeur). */
export async function removeResourceAction(
  courseId: string,
  resourceId: string,
  _previous: FormState,
  _formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  if (!ids(courseId, resourceId)) return { status: "error", message: t.resourceNotFound };
  try {
    await core.media.removeResource(user, resourceId);
  } catch (error) {
    return stateFromError(error);
  }
  revalidatePath(adminCoursePath(courseId));
  return { status: "success" };
}

/**
 * ADM-06 : « Résumé de la leçon », enregistré automatiquement. Le document Tiptap arrive en texte
 * JSON : ses attributs sont des objets sans prototype, que le transport des Server Actions ne
 * transmet pas. Il est ensuite validé et nettoyé par core (seuls les blocs de la barre d'outils
 * sont gardés).
 */
export async function saveLessonContentAction(
  courseId: string,
  lessonId: string,
  json: string,
): Promise<MediaActionResult> {
  const user = await requireAdmin();
  if (!ids(courseId, lessonId) || typeof json !== "string") {
    return { ok: false, message: t.failed };
  }
  try {
    await core.media.saveLessonContent(user, lessonId, parseJson(json));
  } catch (error) {
    return failure(error);
  }
  // La liste « Avant de publier » dépend du contenu des leçons texte.
  revalidatePath(adminCoursePath(courseId));
  return { ok: true };
}

/** ADM-06 : 1. image annoncée : URL signée pour l'envoyer au stockage. */
export async function requestImageUploadAction(
  courseId: string,
  lessonId: string,
  file: unknown,
): Promise<MediaActionResult<{ ticket: UploadTicket }>> {
  const user = await requireAdmin();
  const parsed = uploadRequestSchema.safeParse(file);
  if (!ids(courseId, lessonId)) return { ok: false, message: t.failed };
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? t.failed };
  try {
    return { ok: true, ticket: await core.media.requestImageUpload(user, lessonId, parsed.data) };
  } catch (error) {
    return failure(error);
  }
}

/** ADM-06 : 3. image envoyée et vérifiée ; renvoie l'URL à afficher dans l'éditeur. */
export async function completeImageUploadAction(
  courseId: string,
  lessonId: string,
  assetId: string,
): Promise<MediaActionResult<{ image: UploadedImage }>> {
  const user = await requireAdmin();
  if (!ids(courseId, lessonId, assetId)) return { ok: false, message: t.failed };
  try {
    return { ok: true, image: await core.media.completeImageUpload(user, lessonId, assetId) };
  } catch (error) {
    return failure(error);
  }
}

function parseJson(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return null; // Refusé ensuite par le schéma, avec un message clair.
  }
}
