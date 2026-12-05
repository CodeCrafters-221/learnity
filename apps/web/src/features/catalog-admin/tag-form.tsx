"use client";

import { Input } from "@learnity/ui";
import { useActionState } from "react";

import { createTagAction } from "@/actions/catalog-admin";
import { Field } from "@/components/form/field";
import { FormMessage } from "@/components/form/form-message";
import { initialFormState } from "@/components/form/form-state";
import { SubmitButton } from "@/components/form/submit-button";
import { fr } from "@/messages/fr";

const t = fr.admin.tags;

export function TagForm() {
  const [state, formAction] = useActionState(createTagAction, initialFormState);
  return (
    <form action={formAction} noValidate className="flex flex-col gap-3">
      <FormMessage state={state} />
      {/* items-start + décalage du libellé : le bouton reste aligné sur le champ, même avec une erreur. */}
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-48 flex-1">
          <Field
            id="nouveau-tag"
            label={t.name}
            // Le slug est calculé depuis le nom : une erreur sur l'un ou l'autre s'affiche ici.
            error={state.fieldErrors?.name ?? state.fieldErrors?.slug}
          >
            <Input name="name" defaultValue={state.values?.name} required maxLength={40} />
          </Field>
        </div>
        <SubmitButton
          pendingLabel={t.adding}
          size="md"
          block={false}
          variant="secondary"
          className="sm:mt-7"
        >
          {t.add}
        </SubmitButton>
      </div>
    </form>
  );
}
