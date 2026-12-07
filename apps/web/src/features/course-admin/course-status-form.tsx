"use client";

import { useActionState } from "react";

import { FormMessage } from "@/components/form/form-message";
import { initialFormState, type FormState } from "@/components/form/form-state";
import { SubmitButton } from "@/components/form/submit-button";
import { fr } from "@/messages/fr";

const t = fr.admin.courses;

type CourseStatusFormProps = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  /** Ce que fait le bouton : publier un brouillon, ou repasser un cours publié en brouillon. */
  intent: "publish" | "unpublish";
  /** Publier : liste « Avant de publier » incomplète. core refuse aussi, ceci évite l'aller-retour. */
  blocked?: boolean;
};

/** ADM-03 : « Publier » ou « Repasser en brouillon », avec le message de résultat. */
export function CourseStatusForm({ action, intent, blocked = false }: CourseStatusFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);
  const publish = intent === "publish";
  return (
    <form action={formAction} className="flex flex-col items-start gap-3">
      <SubmitButton
        variant={publish ? "primary" : "secondary"}
        size="md"
        block={false}
        disabled={blocked}
        aria-describedby={blocked ? "publication-bloquee" : undefined}
        pendingLabel={publish ? t.publishing : t.unpublishing}
      >
        {publish ? t.publish : t.unpublish}
      </SubmitButton>
      {blocked ? (
        <p id="publication-bloquee" className="m-0 max-w-[36ch] text-small text-ink-muted">
          {t.publishBlocked}
        </p>
      ) : null}
      <FormMessage state={state} />
    </form>
  );
}
