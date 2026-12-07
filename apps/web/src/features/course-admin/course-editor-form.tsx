"use client";

// Types seulement : @learnity/core embarque le client PostgreSQL, il ne doit pas partir au navigateur.
import type { CourseFormat, CourseLevel, Tag } from "@learnity/core";
import { Button, Input, Select, Textarea } from "@learnity/ui";
import { CircleAlert } from "lucide-react";
import { useActionState, type ReactNode } from "react";

import { Field } from "@/components/form/field";
import { FormMessage } from "@/components/form/form-message";
import { initialFormState, type FormState } from "@/components/form/form-state";
import { fr } from "@/messages/fr";

import { formatDuration, type CategoryOption } from "./format";

const t = fr.admin.courses;
const FORM_ID = "cours-formulaire";

export type EditableCourse = {
  title: string;
  slug: string;
  summary: string;
  categoryId: string | null;
  level: CourseLevel;
  format: CourseFormat;
  objectives: string[];
  prerequisites: string[];
  lifetimePrice: number | null;
  tagIds: string[];
  totalDurationSec: number;
};

type CourseEditorFormProps = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  course: EditableCourse;
  categories: CategoryOption[];
  tags: Tag[];
  /** Valeurs des énumérations de core, passées par la page serveur. */
  levels: readonly CourseLevel[];
  formats: readonly CourseFormat[];
  /** Fin de la colonne de droite : « Avant de publier », suppression. */
  children?: ReactNode;
};

/**
 * ADM-03 : informations (colonne principale) et réglages (colonne de droite), comme la maquette.
 * Les deux colonnes forment un seul formulaire : les champs de droite s'y rattachent par
 * l'attribut `form`, ce qui garde l'ordre de lecture sur mobile (informations, réglages,
 * Enregistrer, puis la liste « Avant de publier »). Enregistrement explicite (pas d'autosave).
 */
export function CourseEditorForm({
  action,
  course,
  categories,
  tags,
  levels,
  formats,
  children,
}: CourseEditorFormProps) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const values = state.values;
  const errors = state.fieldErrors;
  const checkedTags = new Set(values ? values.tagIds?.split(",") : course.tagIds);

  return (
    <div className="flex flex-wrap items-start gap-6">
      <form
        id={FORM_ID}
        action={formAction}
        noValidate
        aria-labelledby="informations-titre"
        className="flex min-w-0 flex-[999_1_480px] flex-col gap-5 rounded-xl border border-line bg-surface p-6"
      >
        <h2 id="informations-titre" className="text-h3">
          {t.infoTitle}
        </h2>
        <Field id="cours-titre" label={t.fields.title} error={errors?.title}>
          <Input
            name="title"
            defaultValue={values?.title ?? course.title}
            required
            maxLength={120}
          />
        </Field>
        <Field id="cours-slug" label={t.fields.slug} hint={t.fields.slugHint} error={errors?.slug}>
          <Input
            name="slug"
            defaultValue={values?.slug ?? course.slug}
            autoCapitalize="none"
            spellCheck={false}
            maxLength={80}
            className="font-mono"
          />
        </Field>
        <Field
          id="cours-resume"
          label={t.fields.summary}
          hint={t.fields.summaryHint}
          error={errors?.summary}
        >
          <Textarea
            name="summary"
            rows={3}
            defaultValue={values?.summary ?? course.summary}
            maxLength={300}
          />
        </Field>
        <Field
          id="cours-objectifs"
          label={t.fields.objectives}
          hint={t.fields.objectivesHint}
          error={errors?.objectives}
        >
          <Textarea
            name="objectives"
            rows={5}
            defaultValue={values?.objectives ?? course.objectives.join("\n")}
          />
        </Field>
        <Field
          id="cours-prerequis"
          label={t.fields.prerequisites}
          hint={t.fields.prerequisitesHint}
          error={errors?.prerequisites}
        >
          <Textarea
            name="prerequisites"
            rows={3}
            defaultValue={values?.prerequisites ?? course.prerequisites.join("\n")}
          />
        </Field>
      </form>

      <aside className="flex w-full flex-[1_1_340px] flex-col gap-6 md:max-w-[400px]">
        <section
          aria-labelledby="reglages-titre"
          className="flex flex-col gap-5 rounded-xl border border-line bg-surface p-6"
        >
          <h2 id="reglages-titre" className="text-h3">
            {t.settingsTitle}
          </h2>
          <Field id="cours-categorie" label={t.fields.category} error={errors?.categoryId}>
            <Select
              form={FORM_ID}
              name="categoryId"
              defaultValue={values?.categoryId ?? course.categoryId ?? ""}
            >
              <option value="" disabled>
                {t.fields.categoryPlaceholder}
              </option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.label}
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex flex-col gap-5">
            <Field id="cours-niveau" label={t.fields.level} error={errors?.level}>
              <Select form={FORM_ID} name="level" defaultValue={values?.level ?? course.level}>
                {levels.map((level) => (
                  <option key={level} value={level}>
                    {t.levels[level]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="cours-format" label={t.fields.format} error={errors?.format}>
              <Select form={FORM_ID} name="format" defaultValue={values?.format ?? course.format}>
                {formats.map((format) => (
                  <option key={format} value={format}>
                    {t.formats[format]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <fieldset
            className="m-0 flex flex-col gap-2 border-0 p-0"
            aria-describedby={errors?.tagIds ? "cours-tags-erreur" : "cours-tags-aide"}
          >
            <legend className="mb-2 p-0 text-label font-medium">{t.fields.tags}</legend>
            {tags.length === 0 ? (
              <p className="m-0 text-small text-ink-muted">{t.fields.noTags}</p>
            ) : (
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {tags.map((tag) => (
                  <li key={tag.id}>
                    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-line-strong px-3.5 text-label has-checked:border-ink has-checked:bg-surface-sunken has-focus-visible:outline-3 has-focus-visible:outline-offset-1 has-focus-visible:outline-declic">
                      <input
                        form={FORM_ID}
                        type="checkbox"
                        name="tagIds"
                        value={tag.id}
                        defaultChecked={checkedTags.has(tag.id)}
                        className="size-4 accent-ink"
                      />
                      {tag.name}
                    </label>
                  </li>
                ))}
              </ul>
            )}
            <p id="cours-tags-aide" className="m-0 text-small text-ink-muted">
              {t.fields.tagsHint}
            </p>
            {errors?.tagIds ? (
              <p
                id="cours-tags-erreur"
                className="m-0 flex items-start gap-1.5 text-small text-error"
              >
                <CircleAlert
                  aria-hidden="true"
                  strokeWidth={2}
                  className="mt-0.5 size-4 shrink-0"
                />
                {errors.tagIds}
              </p>
            ) : null}
          </fieldset>

          <Field
            id="cours-prix"
            label={t.fields.price}
            hint={t.fields.priceHint}
            error={errors?.lifetimePrice}
          >
            <Input
              form={FORM_ID}
              name="lifetimePrice"
              inputMode="numeric"
              autoComplete="off"
              defaultValue={values?.lifetimePrice ?? course.lifetimePrice?.toString() ?? ""}
              className="font-mono"
            />
          </Field>

          <div className="flex flex-col gap-1">
            <p className="m-0 text-label font-medium">{t.fields.duration}</p>
            <p className="m-0 font-mono text-body">{formatDuration(course.totalDurationSec)}</p>
            <p className="m-0 text-small text-ink-muted">{t.fields.durationHint}</p>
          </div>

          <div className="flex flex-col gap-3 border-t border-line pt-5">
            <FormMessage state={state} />
            <Button
              type="submit"
              form={FORM_ID}
              size="md"
              disabled={pending}
              aria-disabled={pending}
              className="self-start"
            >
              {pending ? t.saving : t.save}
            </Button>
          </div>
        </section>
        {children}
      </aside>
    </div>
  );
}
