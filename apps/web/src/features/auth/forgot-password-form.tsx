"use client";

import { Button, Input } from "@learnity/ui";
import { MailCheck } from "lucide-react";
import { useActionState } from "react";

import { requestPasswordResetAction } from "@/actions/auth";
import { Field } from "@/components/form/field";
import { FormMessage } from "@/components/form/form-message";
import { initialFormState } from "@/components/form/form-state";
import { SubmitButton } from "@/components/form/submit-button";
import { fr } from "@/messages/fr";

const t = fr.auth.forgot;

/** AUTH-04 : demande de lien. Après envoi, le même écran s'affiche que l'adresse existe ou non. */
export function ForgotPasswordForm() {
  const [state, formAction] = useActionState(requestPasswordResetAction, initialFormState);

  if (state.status === "success") {
    return (
      <div className="flex flex-col items-start gap-4" role="status">
        <MailCheck aria-hidden="true" strokeWidth={2} className="size-10 text-success" />
        <h1 className="text-h2">{t.sentTitle}</h1>
        <p className="m-0 text-body text-ink-muted">{t.sentText}</p>
        <form action={formAction}>
          <input type="hidden" name="email" value={state.values?.email ?? ""} />
          <Button type="submit" variant="secondary">
            {t.resend}
          </Button>
        </form>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-h2">{t.title}</h1>
      <p className="m-0 text-body text-ink-muted">{t.intro}</p>
      <form action={formAction} noValidate className="flex flex-col gap-5">
        <FormMessage state={state} />
        <Field id="email" label={fr.auth.fields.email} error={state.fieldErrors?.email}>
          <Input
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder={fr.auth.fields.emailPlaceholder}
            defaultValue={state.values?.email}
            required
          />
        </Field>
        <SubmitButton pendingLabel={t.pending}>{t.submit}</SubmitButton>
      </form>
    </>
  );
}
