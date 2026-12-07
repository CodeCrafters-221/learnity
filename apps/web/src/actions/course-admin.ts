"use server";

// Server Actions des formations dans l'admin (ADM-03). Règle d'écriture d'AGENTS.md :
// valider avec Zod → vérifier la session et le rôle (requireAdmin) → appeler core/catalog.
import { courseDraftSchema, courseUpdateSchema } from "@learnity/core";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { fieldErrorsFrom, stateFromError, text } from "@/actions/form-helpers";
import type { FormState } from "@/components/form/form-state";
import { adminCoursePath, routes } from "@/lib/routes";
import { core } from "@/lib/server";
import { requireAdmin } from "@/lib/session";
import { fr } from "@/messages/fr";

const t = fr.admin.courses;
const idSchema = z.uuid();

/** Une ligne par objectif ou prérequis ; core retire les espaces et les lignes vides. */
const lines = (value: string) => value.split(/\r?\n/);

/**
 * Prix saisi : chiffres, espaces de milliers tolérés (« 15 000 »). Vide = pas d'achat à vie.
 * `undefined` = saisie illisible, signalée sur le champ.
 */
function parsePrice(value: string): number | null | undefined {
  const digits = value.replace(/\s/g, ""); // \s couvre aussi les espaces insécables.
  if (digits === "") return null;
  return /^\d+$/.test(digits) ? Number(digits) : undefined;
}

function revalidateCourses(courseId?: string) {
  revalidatePath(routes.adminCourses);
  revalidatePath(routes.adminCategories);
  if (courseId) revalidatePath(adminCoursePath(courseId));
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

/** ADM-03 : informations et réglages. Les valeurs sont renvoyées pour rester affichées. */
export async function updateCourseAction(
  courseId: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const tagIds = formData.getAll("tagIds").filter((v): v is string => typeof v === "string");
  const values = {
    title: text(formData, "title"),
    slug: text(formData, "slug"),
    summary: text(formData, "summary"),
    objectives: text(formData, "objectives"),
    prerequisites: text(formData, "prerequisites"),
    categoryId: text(formData, "categoryId"),
    level: text(formData, "level"),
    format: text(formData, "format"),
    lifetimePrice: text(formData, "lifetimePrice"),
    tagIds: tagIds.join(","),
  };
  const id = idSchema.safeParse(courseId);
  if (!id.success) return { status: "error", message: t.notFound, values };

  const lifetimePrice = parsePrice(values.lifetimePrice);
  const parsed = courseUpdateSchema.safeParse({
    ...values,
    objectives: lines(values.objectives),
    prerequisites: lines(values.prerequisites),
    lifetimePrice: lifetimePrice ?? null,
    tagIds,
  });
  if (!parsed.success || lifetimePrice === undefined) {
    const fieldErrors = parsed.success ? {} : fieldErrorsFrom(parsed.error);
    if (lifetimePrice === undefined) fieldErrors.lifetimePrice = t.fields.priceInvalid;
    return { status: "error", message: t.fixErrors, fieldErrors, values };
  }
  try {
    await core.catalog.updateCourse(user, id.data, parsed.data);
  } catch (error) {
    // « Enregistrer » est dans la colonne de droite : on y redit qu'un champ est à corriger.
    const state = stateFromError(error, values);
    return state.fieldErrors ? { ...state, message: t.fixErrors } : state;
  }
  revalidateCourses(id.data);
  return { status: "success", message: t.saved, values };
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
  return { status: "success", message: t.published };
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
  return { status: "success", message: t.unpublished };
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
