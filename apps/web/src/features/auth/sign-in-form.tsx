"use client";

import { Input } from "@learnity/ui";
import Link from "next/link";
import { useActionState } from "react";

import { signInAction } from "@/actions/auth";
import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

import { Field } from "./field";
import { FormMessage } from "./form-message";
import { initialFormState } from "./form-state";
import { SubmitButton } from "./submit-button";

const t = fr.auth;

/** AUTH-03 : connexion e-mail + mot de passe. `redirection` = page à rouvrir après connexion. */
export function SignInForm({ redirection }: { redirection?: string }) {
  const [state, formAction] = useActionState(signInAction, initialFormState);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <FormMessage state={state} />
      {redirection ? <input type="hidden" name="redirection" value={redirection} /> : null}
      <Field id="email" label={t.fields.email} error={errors.email}>
        <Input
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder={t.fields.emailPlaceholder}
          defaultValue={state.values?.email}
          required
        />
      </Field>
      <Field id="password" label={t.fields.password} error={errors.password}>
        <Input name="password" type="password" autoComplete="current-password" required />
      </Field>
      <Link
        href={routes.forgotPassword}
        className="self-start text-small font-semibold text-declic-text"
      >
        {t.signIn.forgot}
      </Link>
      <SubmitButton pendingLabel={t.signIn.pending}>{t.signIn.submit}</SubmitButton>
    </form>
  );
}
