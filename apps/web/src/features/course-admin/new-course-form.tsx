"use client";

import { Input, Select } from "@learnity/ui";
import { useActionState } from "react";

import { Field } from "@/components/form/field";
import { FormMessage } from "@/components/form/form-message";
import { initialFormState, type FormState } from "@/components/form/form-state";
import { SubmitButton } from "@/components/form/submit-button";
import { fr } from "@/messages/fr";

import type { CategoryOption } from "./format";

const t = fr.admin.courses;

type NewCourseFormProps = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  categories: CategoryOption[];
};

/** ADM-03 : titre + catégorie ; le brouillon créé s'ouvre dans l'éditeur. */
export function NewCourseForm({ action, categories }: NewCourseFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <FormMessage state={state} />
      <Field id="cours-titre" label={t.settings.courseTitle} error={state.fieldErrors?.title}>
        <Input name="title" defaultValue={state.values?.title} required maxLength={120} />
      </Field>
      <Field id="cours-categorie" label={t.settings.category} error={state.fieldErrors?.categoryId}>
        <Select name="categoryId" defaultValue={state.values?.categoryId ?? ""} required>
          <option value="" disabled>
            {t.settings.categoryPlaceholder}
          </option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.label}
            </option>
          ))}
        </Select>
      </Field>
      <SubmitButton pendingLabel={t.create.pending} size="md" block={false} className="self-start">
        {t.create.submit}
      </SubmitButton>
    </form>
  );
}
