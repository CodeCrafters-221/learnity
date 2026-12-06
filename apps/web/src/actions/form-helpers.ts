import "server-only";

import { DomainError, ValidationError } from "@learnity/core";
import type { z } from "zod";

import type { FormState } from "@/components/form/form-state";
import { fr } from "@/messages/fr";

/** Erreurs Zod → une erreur par champ ; le dernier segment du chemin est le `name` du champ. */
export function fieldErrorsFrom(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path.at(-1) ?? "form");
    errors[field] ??= issue.message;
  }
  return errors;
}

/** Erreur levée par core → état du formulaire. Une erreur inattendue ne montre aucun détail technique. */
export function stateFromError(error: unknown, values?: Record<string, string>): FormState {
  if (error instanceof ValidationError && error.field) {
    return { status: "error", fieldErrors: { [error.field]: error.message }, values };
  }
  if (error instanceof DomainError) return { status: "error", message: error.message, values };
  console.error(error);
  return { status: "error", message: fr.auth.errors.generic, values };
}

export function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}
