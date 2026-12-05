"use server";

// Server Actions du compte. Chacune suit la règle d'écriture d'AGENTS.md :
// valider avec Zod → vérifier la session si besoin → appeler un service core.
import {
  requestPasswordResetSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "@learnity/core";
import { redirect } from "next/navigation";

import { fieldErrorsFrom, stateFromError, text } from "@/actions/form-helpers";
import type { FormState } from "@/components/form/form-state";
import { routes, safeRedirect } from "@/lib/routes";
import { core } from "@/lib/server";
import { actionContext, getCurrentUser } from "@/lib/session";
import { fr } from "@/messages/fr";

/** AUTH-01 + REN-01 : inscription, avec le profil académique si « Tu es étudiant ? » = Oui. */
export async function signUpAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const isStudent = text(formData, "isStudent") === "oui";
  const values = {
    name: text(formData, "name"),
    email: text(formData, "email"),
    goal: text(formData, "goal"),
    isStudent: isStudent ? "oui" : "non",
    universityId: text(formData, "universityId"),
    programId: text(formData, "programId"),
    level: text(formData, "level"),
    semesterId: text(formData, "semesterId"),
  };
  const parsed = signUpSchema.safeParse({
    name: values.name,
    email: values.email,
    password: text(formData, "password"),
    goal: values.goal,
    acceptTerms: formData.get("acceptTerms") === "on",
    isStudent,
    academic: isStudent
      ? {
          universityId: values.universityId,
          programId: values.programId,
          level: values.level,
          semesterId: values.semesterId,
        }
      : undefined,
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: fr.auth.errors.fixFields,
      fieldErrors: fieldErrorsFrom(parsed.error),
      values,
    };
  }

  try {
    await core.accounts.signUp(parsed.data, await actionContext());
  } catch (error) {
    return stateFromError(error, values);
  }
  redirect(routes.dashboard);
}

/** AUTH-03 : connexion e-mail + mot de passe. */
export async function signInAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const values = { email: text(formData, "email") };
  const parsed = signInSchema.safeParse({
    email: values.email,
    password: text(formData, "password"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values };
  }
  try {
    await core.accounts.signIn(parsed.data, await actionContext());
  } catch (error) {
    return stateFromError(error, values);
  }
  redirect(safeRedirect(formData.get("redirection")));
}

/** AUTH-03 : connexion Google (seulement si les identifiants Google sont configurés). */
export async function googleSignInAction(): Promise<void> {
  const { url } = await core.accounts.signInWithGoogle(await actionContext());
  redirect(url);
}

/** AUTH-04 : même réponse que le compte existe ou non. */
export async function requestPasswordResetAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = { email: text(formData, "email") };
  const parsed = requestPasswordResetSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values };
  }
  try {
    await core.accounts.requestPasswordReset(parsed.data.email, await actionContext());
  } catch (error) {
    return stateFromError(error, values);
  }
  return { status: "success", values };
}

/** AUTH-04 : nouveau mot de passe depuis le lien reçu par e-mail. */
export async function resetPasswordAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse({
    token: text(formData, "token"),
    password: text(formData, "password"),
    confirmPassword: text(formData, "confirmPassword"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  try {
    await core.accounts.resetPassword(
      parsed.data.token,
      parsed.data.password,
      await actionContext(),
    );
  } catch (error) {
    return stateFromError(error);
  }
  redirect(`${routes.signIn}?mot-de-passe=modifie`);
}

/** AUTH-02 : renvoyer le lien de vérification (utilisateur connecté). */
export async function resendVerificationAction(): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect(routes.signIn);
  try {
    await core.accounts.resendVerificationEmail(user, await actionContext());
  } catch (error) {
    return stateFromError(error);
  }
  return { status: "success", message: fr.auth.dashboard.resent };
}

export async function signOutAction(): Promise<void> {
  await core.accounts.signOut(await actionContext());
  redirect(routes.home);
}
