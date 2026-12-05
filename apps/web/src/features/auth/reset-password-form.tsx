"use client";

import { Input } from "@learnity/ui";
import { useActionState } from "react";

import { resetPasswordAction } from "@/actions/auth";
import { Field } from "@/components/form/field";
import { FormMessage } from "@/components/form/form-message";
import { initialFormState } from "@/components/form/form-state";
import { SubmitButton } from "@/components/form/submit-button";
import { fr } from "@/messages/fr";

const t = fr.auth;

/** AUTH-04 : nouveau mot de passe ; le jeton vient du lien reçu par e-mail. */
export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction] = useActionState(resetPasswordAction, initialFormState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <FormMessage state={state} />
      <input type="hidden" name="token" value={token} />
      <Field id="password" label={t.fields.newPassword} error={errors.password}>
        <Input
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder={t.fields.passwordPlaceholder}
          minLength={8}
          required
        />
      </Field>
      <Field id="confirmPassword" label={t.fields.confirmPassword} error={errors.confirmPassword}>
        <Input name="confirmPassword" type="password" autoComplete="new-password" required />
      </Field>
      <SubmitButton pendingLabel={t.reset.pending}>{t.reset.submit}</SubmitButton>
    </form>
  );
}
