"use client";

// Types seulement : @learnity/core embarque le client PostgreSQL, il ne doit pas partir au navigateur.
import type { CoverTone } from "@learnity/core";
import { buttonVariants, Input, Select } from "@learnity/ui";
import Link from "next/link";
import { useActionState } from "react";

import { Field } from "@/components/form/field";
import { FormMessage } from "@/components/form/form-message";
import { initialFormState, type FormState } from "@/components/form/form-state";
import { SubmitButton } from "@/components/form/submit-button";
import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

const t = fr.admin.categories;

export type CategoryFormValues = {
  name: string;
  slug: string;
  parentId: string | null;
  tone: CoverTone;
  glyph: string;
};

type CategoryFormProps = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  /** Domaines proposés comme parent (sans la catégorie modifiée elle-même). */
  domains: { id: string; name: string }[];
  /** Teintes de couverture proposées (`coverTones` de core, passées par la page serveur). */
  tones: readonly CoverTone[];
  /** Absent : création. Présent : modification de cette catégorie. */
  category?: CategoryFormValues;
};

/** ADM-08 : création ou modification d'une catégorie (domaine ou technologie). */
export function CategoryForm({ action, domains, tones, category }: CategoryFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);
  const values = state.values;
  const editing = category !== undefined;
  const idPrefix = editing ? "categorie" : "nouvelle-categorie";

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <FormMessage state={state} />
      <Field id={`${idPrefix}-nom`} label={t.fields.name} error={state.fieldErrors?.name}>
        <Input name="name" defaultValue={values?.name ?? category?.name} required maxLength={60} />
      </Field>
      <Field
        id={`${idPrefix}-slug`}
        label={t.fields.slug}
        hint={t.fields.slugHint}
        error={state.fieldErrors?.slug}
      >
        <Input
          name="slug"
          defaultValue={values?.slug ?? category?.slug}
          autoCapitalize="none"
          spellCheck={false}
          maxLength={80}
        />
      </Field>
      <Field id={`${idPrefix}-parent`} label={t.fields.parent} error={state.fieldErrors?.parentId}>
        <Select name="parentId" defaultValue={values?.parentId ?? category?.parentId ?? ""}>
          <option value="">{t.fields.noParent}</option>
          {domains.map((domain) => (
            <option key={domain.id} value={domain.id}>
              {domain.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field id={`${idPrefix}-couleur`} label={t.fields.tone} error={state.fieldErrors?.tone}>
        <Select name="tone" defaultValue={values?.tone ?? category?.tone ?? "paper"}>
          {tones.map((tone) => (
            <option key={tone} value={tone}>
              {t.tones[tone]}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        id={`${idPrefix}-glyphe`}
        label={t.fields.glyph}
        hint={t.fields.glyphHint}
        error={state.fieldErrors?.glyph}
      >
        <Input
          name="glyph"
          defaultValue={values?.glyph ?? category?.glyph ?? "</>"}
          className="font-mono"
          maxLength={4}
          spellCheck={false}
        />
      </Field>
      <div className="flex flex-wrap gap-3">
        <SubmitButton pendingLabel={editing ? t.saving : t.creating} size="md" block={false}>
          {editing ? t.save : t.create}
        </SubmitButton>
        {editing ? (
          <Link href={routes.adminCategories} className={buttonVariants({ variant: "secondary" })}>
            {t.cancel}
          </Link>
        ) : null}
      </div>
    </form>
  );
}
