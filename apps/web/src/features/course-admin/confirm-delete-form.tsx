"use client";

import { Button, cn } from "@learnity/ui";
import { useActionState, useState } from "react";

import { FormMessage } from "@/components/form/form-message";
import { initialFormState, type FormState } from "@/components/form/form-state";
import { SubmitButton } from "@/components/form/submit-button";

type ConfirmDeleteFormProps = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  labels: { delete: string; confirm: string; keep: string; pending: string };
  className?: string;
};

/**
 * Suppression en deux temps (« Supprimer », puis confirmation), pour qu'un clic égaré ne retire
 * rien. Sans JavaScript, le premier bouton envoie directement.
 */
export function ConfirmDeleteForm({ action, labels, className }: ConfirmDeleteFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);
  const [confirming, setConfirming] = useState(false);
  return (
    <form action={formAction} className={cn("flex flex-col items-start gap-3", className)}>
      <FormMessage state={state} />
      {confirming ? (
        <div className="flex flex-wrap gap-3">
          <SubmitButton variant="primary" size="md" block={false} pendingLabel={labels.pending}>
            {labels.confirm}
          </SubmitButton>
          <Button type="button" variant="secondary" size="md" onClick={() => setConfirming(false)}>
            {labels.keep}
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
          {labels.delete}
        </Button>
      )}
    </form>
  );
}
