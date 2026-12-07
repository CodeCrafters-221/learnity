"use client";

import { Button } from "@learnity/ui";
import { useActionState, useState } from "react";

import { FormMessage } from "@/components/form/form-message";
import { initialFormState, type FormState } from "@/components/form/form-state";
import { SubmitButton } from "@/components/form/submit-button";
import { fr } from "@/messages/fr";

const t = fr.admin.courses;

type DeleteCourseFormProps = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
};

/**
 * ADM-03 : suppression d'un brouillon en deux temps (« Supprimer », puis confirmation), pour
 * qu'un clic égaré ne retire pas un cours. Sans JavaScript, le premier bouton envoie directement.
 */
export function DeleteCourseForm({ action }: DeleteCourseFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);
  const [confirming, setConfirming] = useState(false);
  return (
    <form action={formAction} className="flex flex-col items-start gap-3">
      <FormMessage state={state} />
      {confirming ? (
        <div className="flex flex-wrap gap-3">
          <SubmitButton variant="primary" size="md" block={false} pendingLabel={t.deleting}>
            {t.deleteConfirm}
          </SubmitButton>
          <Button type="button" variant="secondary" size="md" onClick={() => setConfirming(false)}>
            {t.deleteCancel}
          </Button>
        </div>
      ) : (
        <Button
          type="submit"
          variant="secondary"
          size="md"
          onClick={(event) => {
            event.preventDefault();
            setConfirming(true);
          }}
        >
          {t.delete}
        </Button>
      )}
    </form>
  );
}
