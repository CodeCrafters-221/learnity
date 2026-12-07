"use client";

import type { CourseFormat, CourseLevel } from "@learnity/core";
import { Input, Select, Textarea } from "@learnity/ui";

import { Field } from "@/components/form/field";
import { FormMessage } from "@/components/form/form-message";
import type { FormState } from "@/components/form/form-state";
import { fr } from "@/messages/fr";

import { useAutosave } from "./editor-status";
import { panelClasses, panelLabelClasses } from "./editor-ui";
import { formatDuration, type CategoryOption } from "./format";

const t = fr.admin.courses;

export type CourseSettingsValues = {
  title: string;
  slug: string;
  summary: string;
  objectives: string;
  prerequisites: string;
  categoryId: string;
  level: CourseLevel;
  tags: string;
  format: CourseFormat;
  lifetimePrice: string;
};

type CourseSettingsFormProps = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  initial: CourseSettingsValues;
  totalDurationSec: number;
  categories: CategoryOption[];
  levels: readonly CourseLevel[];
  formats: readonly CourseFormat[];
};

/**
 * ADM-03 : « Réglages du cours », enregistrés automatiquement (maquette « Éditeur de cours »).
 * Titre, adresse, résumé, objectifs et prérequis y sont ajoutés au-dessus de la catégorie.
 */
export function CourseSettingsForm({
  action,
  initial,
  totalDurationSec,
  categories,
  levels,
  formats,
}: CourseSettingsFormProps) {
  const { state, formProps } = useAutosave(action);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};

  return (
    <form {...formProps} aria-labelledby="reglages-titre" className={panelClasses}>
      <h2 id="reglages-titre" className={panelLabelClasses}>
        {t.settings.title}
      </h2>
      {state.status === "error" ? <FormMessage state={state} /> : null}
      <Field id="course-title" label={t.settings.courseTitle} error={errors.title}>
        <Input name="title" defaultValue={initial.title} maxLength={120} required />
      </Field>
      <Field
        id="course-slug"
        label={t.settings.slug}
        hint={t.settings.slugHint}
        error={errors.slug}
      >
        <Input name="slug" defaultValue={initial.slug} maxLength={80} spellCheck={false} />
      </Field>
      <Field
        id="course-summary"
        label={t.settings.summary}
        hint={t.settings.summaryHint}
        error={errors.summary}
      >
        <Textarea name="summary" defaultValue={initial.summary} maxLength={300} rows={3} />
      </Field>
      <Field
        id="course-objectives"
        label={t.settings.objectives}
        hint={t.settings.objectivesHint}
        error={errors.objectives}
      >
        <Textarea name="objectives" defaultValue={initial.objectives} rows={4} />
      </Field>
      <Field
        id="course-prerequisites"
        label={t.settings.prerequisites}
        hint={t.settings.prerequisitesHint}
        error={errors.prerequisites}
      >
        <Textarea name="prerequisites" defaultValue={initial.prerequisites} rows={3} />
      </Field>
      <Field id="course-category" label={t.settings.category} error={errors.categoryId}>
        <Select name="categoryId" defaultValue={initial.categoryId} required>
          {initial.categoryId === "" ? (
            <option value="" disabled>
              {t.settings.categoryPlaceholder}
            </option>
          ) : null}
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="course-level" label={t.settings.level} error={errors.level}>
        <Select name="level" defaultValue={initial.level}>
          {levels.map((level) => (
            <option key={level} value={level}>
              {t.levels[level]}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        id="course-tags"
        label={t.settings.tags}
        hint={t.settings.tagsHint}
        error={errors.tags}
      >
        <Input name="tags" defaultValue={initial.tags} autoComplete="off" />
      </Field>
      <Field id="course-format" label={t.settings.format} error={errors.format}>
        <Select name="format" defaultValue={initial.format}>
          {formats.map((format) => (
            <option key={format} value={format}>
              {t.formats[format]}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="course-price" label={t.settings.price} error={errors.lifetimePrice}>
        <Input
          name="lifetimePrice"
          defaultValue={initial.lifetimePrice}
          inputMode="numeric"
          placeholder={t.settings.pricePlaceholder}
          autoComplete="off"
        />
      </Field>
      <p className="m-0 text-[13px] leading-normal text-ink-muted">
        {t.settings.duration(formatDuration(totalDurationSec))}
      </p>
    </form>
  );
}
