"use client";

import { useActionState } from "react";

import { FormMessage } from "@/components/form/form-message";
import { initialFormState, type FormState } from "@/components/form/form-state";
import { SubmitButton } from "@/components/form/submit-button";
import { fr } from "@/messages/fr";

const t = fr.admin.categories;

type DeleteCategoryFormProps = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
};

/** ADM-08 : suppression d'une catégorie vide. core refuse si elle contient des technologies ou des cours. */
export function DeleteCategoryForm({ action }: DeleteCategoryFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="flex flex-col items-start gap-3">
      <FormMessage state={state} />
      <SubmitButton variant="secondary" size="md" block={false} pendingLabel={t.deleting}>
        {t.delete}
      </SubmitButton>
    </form>
  );
}
