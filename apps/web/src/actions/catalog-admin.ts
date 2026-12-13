"use server";

// Server Actions du back-office catalogue (ADM-08). Chacune suit la règle d'écriture d'AGENTS.md :
// valider avec Zod → vérifier la session et le rôle (requireAdmin) → appeler core/catalog.
import {
  categoryInputSchema,
  categoryOrderSchema,
  NotFoundError,
  tagInputSchema,
} from "@learnity/core";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { fieldErrorsFrom, stateFromError, text } from "@/actions/form-helpers";
import type { FormState } from "@/components/form/form-state";
import { refreshCatalog } from "@/lib/catalog";
import { routes } from "@/lib/routes";
import { core } from "@/lib/server";
import { requireAdmin } from "@/lib/session";
import { fr } from "@/messages/fr";

const t = fr.admin;
const idSchema = z.uuid();

function categoryValues(formData: FormData) {
  return {
    name: text(formData, "name"),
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
  refreshCatalog();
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
  refreshCatalog();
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
  refreshCatalog();
  redirect(routes.adminCategories);
}

/**
 * ADM-08 : ordre d'une fratrie après un glisser-déposer. Appelée par le composant client, pas par
 * un formulaire ; renvoie seulement si l'ordre a été enregistré.
 */
export async function reorderCategoriesAction(
  parentId: string | null,
  orderedIds: unknown,
): Promise<{ ok: boolean }> {
  const user = await requireAdmin();
  const parent = idSchema.nullable().safeParse(parentId);
  const ids = categoryOrderSchema.safeParse(orderedIds);
  if (!parent.success || !ids.success) return { ok: false };
  try {
    await core.catalog.reorderCategories(user, parent.data, ids.data);
  } catch (error) {
    stateFromError(error);
    return { ok: false };
  }
  revalidatePath(routes.adminCategories);
  refreshCatalog();
  return { ok: true };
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
  refreshCatalog();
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
  refreshCatalog();
}
