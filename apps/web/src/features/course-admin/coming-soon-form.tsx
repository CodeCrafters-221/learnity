"use client";

import { useActionState } from "react";

import { FormMessage } from "@/components/form/form-message";
import { initialFormState, type FormState } from "@/components/form/form-state";
import { SubmitButton } from "@/components/form/submit-button";
import { fr } from "@/messages/fr";

const t = fr.admin.courses.comingSoon;

type ComingSoonFormProps = {
  comingSoon: boolean;
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
};

/** CAT-02 : annoncer un brouillon dans le catalogue (« Bientôt disponible »), ou retirer l'annonce. */
export function ComingSoonForm({ comingSoon, action }: ComingSoonFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="flex flex-col items-start gap-3">
      <p className="m-0 text-small text-ink-muted">{comingSoon ? t.on : t.off}</p>
      <FormMessage state={state} />
      <SubmitButton
        variant="secondary"
        size="md"
        block={false}
        pendingLabel={t.pending}
        className="h-auto max-w-full py-3 text-left whitespace-normal"
      >
        {comingSoon ? t.withdraw : t.announce}
      </SubmitButton>
    </form>
  );
}
