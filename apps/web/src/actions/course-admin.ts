"use server";

// Server Actions des formations dans l'admin (ADM-03, ADM-04). Règle d'écriture d'AGENTS.md :
// valider avec Zod → vérifier la session et le rôle (requireAdmin) → appeler core/catalog.
// Les réglages et la leçon s'enregistrent automatiquement (maquette « Éditeur de cours ») : leurs
// actions renvoient l'état du formulaire sans rediriger.
import {
  chapterInputSchema,
  courseDraftSchema,
  courseUpdateSchema,
  lessonUpdateSchema,
  structureOrderSchema,
} from "@learnity/core";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { fieldErrorsFrom, stateFromError, text } from "@/actions/form-helpers";
import type { FormState } from "@/components/form/form-state";
import { refreshCatalog } from "@/lib/catalog";
import { adminCoursePath, routes } from "@/lib/routes";
import { core } from "@/lib/server";
import { requireAdmin } from "@/lib/session";
import { fr } from "@/messages/fr";

const t = fr.admin.courses;
const idSchema = z.uuid();

/** Une ligne par objectif ou prérequis ; core retire les espaces et les lignes vides. */
const lines = (value: string) => value.split(/\r?\n/);

/**
 * Nombre entier saisi : chiffres, espaces de milliers tolérés (« 15 000 »). Vide = `null`.
 * `undefined` = saisie illisible, signalée sur le champ.
 */
function parseWholeNumber(value: string): number | null | undefined {
  const digits = value.replace(/\s/g, ""); // \s couvre aussi les espaces insécables.
  if (digits === "") return null;
  return /^\d+$/.test(digits) ? Number(digits) : undefined;
}

function revalidateCourses(courseId?: string) {
  revalidatePath(routes.admin);
  revalidatePath(routes.adminCourses);
  revalidatePath(routes.adminCategories);
  if (courseId) revalidatePath(adminCoursePath(courseId));
  refreshCatalog();
}

/** Erreur d'un formulaire enregistré automatiquement : le message général dit où regarder. */
function autosaveError(error: unknown, values: Record<string, string>): FormState {
  const state = stateFromError(error, values);
  return state.fieldErrors ? { ...state, message: t.fixErrors } : state;
}

/** ADM-03 : nouveau brouillon (titre + catégorie), puis ouverture de l'éditeur. */
export async function createCourseDraftAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const values = { title: text(formData, "title"), categoryId: text(formData, "categoryId") };
  const parsed = courseDraftSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values };
  }
  let courseId: string;
  try {
    ({ id: courseId } = await core.catalog.createCourseDraft(user, parsed.data));
  } catch (error) {
    return stateFromError(error, values);
  }
  revalidateCourses();
  redirect(adminCoursePath(courseId));
}

/** ADM-03 : « Réglages du cours », enregistrés automatiquement. */
export async function updateCourseAction(
  courseId: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const values = {
    title: text(formData, "title"),
    slug: text(formData, "slug"),
    summary: text(formData, "summary"),
    objectives: text(formData, "objectives"),
    prerequisites: text(formData, "prerequisites"),
    categoryId: text(formData, "categoryId"),
    level: text(formData, "level"),
    tags: text(formData, "tags"),
    format: text(formData, "format"),
    lifetimePrice: text(formData, "lifetimePrice"),
  };
  const id = idSchema.safeParse(courseId);
  if (!id.success) return { status: "error", message: t.notFound, values };

  const lifetimePrice = parseWholeNumber(values.lifetimePrice);
  const input = {
    ...values,
    objectives: lines(values.objectives),
    prerequisites: lines(values.prerequisites),
    lifetimePrice: lifetimePrice ?? null,
  };
  const parsed = courseUpdateSchema.safeParse(input);
  if (!parsed.success || lifetimePrice === undefined) {
    const fieldErrors = parsed.success ? {} : fieldErrorsFrom(parsed.error);
    if (lifetimePrice === undefined) fieldErrors.lifetimePrice = t.settings.priceInvalid;
    return { status: "error", message: t.fixErrors, fieldErrors, values };
  }
  try {
    // core valide de nouveau : il reçoit les tags tels que saisis (« react, hooks »).
    await core.catalog.updateCourse(user, id.data, { ...parsed.data, tags: values.tags });
  } catch (error) {
    return autosaveError(error, values);
  }
  revalidateCourses(id.data);
  return { status: "success", values };
}

/** ADM-03 : publication (core vérifie la liste « Avant de publier »). */
export async function publishCourseAction(
  courseId: string,
  _previous: FormState,
  _formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const id = idSchema.safeParse(courseId);
  if (!id.success) return { status: "error", message: t.notFound };
  try {
    await core.catalog.publishCourse(user, id.data);
  } catch (error) {
    return stateFromError(error);
  }
  revalidateCourses(id.data);
  return { status: "success" };
}

/** ADM-03 : retour au brouillon ; le cours quitte le catalogue public. */
export async function unpublishCourseAction(
  courseId: string,
  _previous: FormState,
  _formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const id = idSchema.safeParse(courseId);
  if (!id.success) return { status: "error", message: t.notFound };
  try {
    await core.catalog.unpublishCourse(user, id.data);
  } catch (error) {
    return stateFromError(error);
  }
  revalidateCourses(id.data);
  return { status: "success" };
}

/** CAT-02 : annonce d'un brouillon dans le catalogue (« Bientôt disponible »), ou son retrait. */
export async function setComingSoonAction(
  courseId: string,
  comingSoon: boolean,
  _previous: FormState,
  _formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const id = idSchema.safeParse(courseId);
  if (!id.success || typeof comingSoon !== "boolean")
    return { status: "error", message: t.notFound };
  try {
    await core.catalog.setComingSoon(user, id.data, comingSoon);
  } catch (error) {
    return stateFromError(error);
  }
  revalidateCourses(id.data);
  return { status: "success" };
}

/** ADM-03 : suppression logique d'un brouillon, puis retour à la liste. */
export async function deleteCourseAction(
  courseId: string,
  _previous: FormState,
  _formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const id = idSchema.safeParse(courseId);
  if (!id.success) return { status: "error", message: t.notFound };
  try {
    await core.catalog.deleteCourse(user, id.data);
  } catch (error) {
    return stateFromError(error);
  }
  revalidateCourses(id.data);
  redirect(routes.adminCourses);
}

/** ADM-04 : « + Chapitre » ; le nouveau chapitre s'ouvre pour être renommé. */
export async function addChapterAction(
  courseId: string,
  _previous: FormState,
  _formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const id = idSchema.safeParse(courseId);
  if (!id.success) return { status: "error", message: t.notFound };
  let chapterId: string;
  try {
    ({ id: chapterId } = await core.catalog.addChapter(user, id.data));
  } catch (error) {
    return stateFromError(error);
  }
  revalidateCourses(id.data);
  redirect(adminCoursePath(id.data, { chapitre: chapterId }));
}

/** ADM-04 : titre du chapitre, enregistré automatiquement. */
export async function renameChapterAction(
  courseId: string,
  chapterId: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const values = { title: text(formData, "title") };
  const id = idSchema.safeParse(chapterId);
  if (!id.success) return { status: "error", message: t.chapter.notFound, values };
  const parsed = chapterInputSchema.safeParse(values);
  if (!parsed.success) {
    return {
      status: "error",
      message: t.fixErrors,
      fieldErrors: fieldErrorsFrom(parsed.error),
      values,
    };
  }
  try {
    await core.catalog.renameChapter(user, id.data, parsed.data);
  } catch (error) {
    return autosaveError(error, values);
  }
  revalidateCourses(courseId);
  return { status: "success", values };
}

export async function deleteChapterAction(
  courseId: string,
  chapterId: string,
  _previous: FormState,
  _formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const id = idSchema.safeParse(chapterId);
  if (!id.success) return { status: "error", message: t.chapter.notFound };
  try {
    await core.catalog.deleteChapter(user, id.data);
  } catch (error) {
    return stateFromError(error);
  }
  revalidateCourses(courseId);
  redirect(adminCoursePath(courseId));
}

/** ADM-04 : « + Leçon » en fin de chapitre ; la nouvelle leçon s'ouvre pour être réglée. */
export async function addLessonAction(
  courseId: string,
  chapterId: string,
  _previous: FormState,
  _formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const id = idSchema.safeParse(chapterId);
  if (!id.success) return { status: "error", message: t.chapter.notFound };
  let lessonId: string;
  try {
    ({ id: lessonId } = await core.catalog.addLesson(user, id.data, { type: "video" }));
  } catch (error) {
    return stateFromError(error);
  }
  revalidateCourses(courseId);
  redirect(adminCoursePath(courseId, { lecon: lessonId }));
}

/** ADM-04 : titre, type, visibilité et XP de la leçon, enregistrés automatiquement. */
export async function updateLessonAction(
  courseId: string,
  lessonId: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const values = {
    title: text(formData, "title"),
    type: text(formData, "type"),
    visibility: text(formData, "visibility"),
    xpReward: text(formData, "xpReward"),
  };
  const id = idSchema.safeParse(lessonId);
  if (!id.success) return { status: "error", message: t.lesson.notFound, values };
  const xpReward = parseWholeNumber(values.xpReward);
  const parsed = lessonUpdateSchema.safeParse({ ...values, xpReward: xpReward ?? 0 });
  if (!parsed.success || xpReward === undefined) {
    const fieldErrors = parsed.success ? {} : fieldErrorsFrom(parsed.error);
    if (xpReward === undefined) fieldErrors.xpReward = t.lesson.xpInvalid;
    return { status: "error", message: t.fixErrors, fieldErrors, values };
  }
  try {
    await core.catalog.updateLesson(user, id.data, parsed.data);
  } catch (error) {
    return autosaveError(error, values);
  }
  revalidateCourses(courseId);
  return { status: "success", values };
}

export async function deleteLessonAction(
  courseId: string,
  lessonId: string,
  _previous: FormState,
  _formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const id = idSchema.safeParse(lessonId);
  if (!id.success) return { status: "error", message: t.lesson.notFound };
  try {
    await core.catalog.deleteLesson(user, id.data);
  } catch (error) {
    return stateFromError(error);
  }
  revalidateCourses(courseId);
  redirect(adminCoursePath(courseId));
}

/**
 * ADM-04 : ordre de la structure après un glisser-déposer. Appelée par le composant client ;
 * renvoie le message à afficher si l'ordre est refusé.
 */
export async function reorderStructureAction(
  courseId: string,
  order: unknown,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const user = await requireAdmin();
  const id = idSchema.safeParse(courseId);
  const parsed = structureOrderSchema.safeParse(order);
  if (!id.success || !parsed.success) return { ok: false, message: t.structure.moveFailed };
  try {
    await core.catalog.reorderStructure(user, id.data, parsed.data);
  } catch (error) {
    const state = stateFromError(error);
    return { ok: false, message: state.message ?? t.structure.moveFailed };
  }
  revalidateCourses(id.data);
  return { ok: true };
}
