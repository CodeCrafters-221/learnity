"use server";

// Server Actions du back-office catalogue (ADM-08). Chacune suit la règle d'écriture d'AGENTS.md :
// valider avec Zod → vérifier la session et le rôle (requireAdmin) → appeler core/catalog.
import { categoryInputSchema, moveDirections, NotFoundError, tagInputSchema } from "@learnity/core";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { fieldErrorsFrom, stateFromError, text } from "@/actions/form-helpers";
import type { FormState } from "@/components/form/form-state";
import { routes } from "@/lib/routes";
import { core } from "@/lib/server";
import { requireAdmin } from "@/lib/session";
import { fr } from "@/messages/fr";

const t = fr.admin;
const idSchema = z.uuid();

function categoryValues(formData: FormData) {
  return {
    name: text(formData, "name"),
    slug: text(formData, "slug"),
    parentId: text(formData, "parentId"),
    tone: text(formData, "tone"),
    glyph: text(formData, "glyph"),
  };
}

function parseCategory(values: ReturnType<typeof categoryValues>) {
  return categoryInputSchema.safeParse({ ...values, parentId: values.parentId || null });
}

/** ADM-08 : nouveau domaine ou nouvelle technologie. */
export async function createCategoryAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const values = categoryValues(formData);
  const parsed = parseCategory(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values };
  }
  try {
    await core.catalog.createCategory(user, parsed.data);
  } catch (error) {
    return stateFromError(error, values);
  }
  revalidatePath(routes.adminCategories);
  return { status: "success", message: t.categories.created };
}

/** ADM-08 : modification ; en cas de succès, on revient à la liste (le panneau d'édition se ferme). */
export async function updateCategoryAction(
  categoryId: string,
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const values = categoryValues(formData);
  const id = idSchema.safeParse(categoryId);
  if (!id.success) return { status: "error", message: t.categories.notFound, values };
  const parsed = parseCategory(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values };
  }
  try {
    await core.catalog.updateCategory(user, id.data, parsed.data);
  } catch (error) {
    return stateFromError(error, values);
  }
  revalidatePath(routes.adminCategories);
  redirect(routes.adminCategories);
}

/** ADM-08 : suppression d'une catégorie vide (vérifié par core). */
export async function deleteCategoryAction(
  categoryId: string,
  _previous: FormState,
  _formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const id = idSchema.safeParse(categoryId);
  if (!id.success) return { status: "error", message: t.categories.notFound };
  try {
    await core.catalog.deleteCategory(user, id.data);
  } catch (error) {
    return stateFromError(error);
  }
  revalidatePath(routes.adminCategories);
  redirect(routes.adminCategories);
}

/** ADM-08 : « Monter » / « Descendre ». Fonctionne sans JavaScript (formulaire classique). */
export async function moveCategoryAction(formData: FormData): Promise<void> {
  const user = await requireAdmin();
  const parsed = z
    .object({ id: idSchema, direction: z.enum(moveDirections) })
    .safeParse({ id: text(formData, "id"), direction: text(formData, "direction") });
  if (!parsed.success) return;
  try {
    await core.catalog.moveCategory(user, parsed.data.id, parsed.data.direction);
  } catch (error) {
    // Catégorie supprimée entre-temps : la liste rechargée le montre, rien d'autre à dire.
    if (!(error instanceof NotFoundError)) throw error;
  }
  revalidatePath(routes.adminCategories);
}

export async function createTagAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin();
  const values = { name: text(formData, "name") };
  const parsed = tagInputSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values };
  }
  try {
    await core.catalog.createTag(user, parsed.data);
  } catch (error) {
    return stateFromError(error, values);
  }
  revalidatePath(routes.adminCategories);
  return { status: "success", message: t.tags.added };
}

export async function deleteTagAction(formData: FormData): Promise<void> {
  const user = await requireAdmin();
  const id = idSchema.safeParse(text(formData, "id"));
  if (!id.success) return;
  try {
    await core.catalog.deleteTag(user, id.data);
  } catch (error) {
    if (!(error instanceof NotFoundError)) throw error;
  }
  revalidatePath(routes.adminCategories);
}
