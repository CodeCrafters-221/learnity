"use client";

import type { LessonType, LessonVisibility } from "@learnity/core";
import { Input, Select } from "@learnity/ui";
import type { ReactNode } from "react";

import { Field } from "@/components/form/field";
import { FormMessage } from "@/components/form/form-message";
import type { FormState } from "@/components/form/form-state";
import { fr } from "@/messages/fr";

import { ConfirmDeleteForm } from "./confirm-delete-form";
import { useAutosave } from "./editor-status";
import { panelClasses } from "./editor-ui";

const t = fr.admin.courses.lesson;

type Action = (previous: FormState, formData: FormData) => Promise<FormState>;

type LessonPanelProps = {
  lesson: { title: string; type: LessonType; visibility: LessonVisibility; xpReward: number };
  chapterNumber: number;
  itemNumber: number;
  types: readonly LessonType[];
  visibilities: readonly LessonVisibility[];
  action: Action;
  deleteAction: Action;
  /** Vidéo (ADM-05) et « Résumé de la leçon » (ADM-06), sous les réglages comme dans la maquette. */
  children?: ReactNode;
};

/**
 * ADM-04 : leçon ouverte dans l'éditeur (maquette « Éditeur de cours ») : titre, type, visibilité
 * et XP, enregistrés automatiquement, puis la vidéo (ADM-05) et le résumé (ADM-06).
 */
export function LessonPanel({
  lesson,
  chapterNumber,
  itemNumber,
  types,
  visibilities,
  action,
  deleteAction,
  children,
}: LessonPanelProps) {
  const { state, formProps } = useAutosave(action);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};

  return (
    <section aria-labelledby="lecon-titre" className={panelClasses}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1
          id="lecon-titre"
          className="m-0 font-display text-[26px] leading-[1.2] font-bold break-words"
        >
          {lesson.title}
        </h1>
        <span className="font-mono text-[12px] leading-none font-semibold text-ink-muted">
          {t.where(chapterNumber, itemNumber)}
        </span>
      </div>
      <form {...formProps} className="flex flex-col gap-4">
        {state.status === "error" ? <FormMessage state={state} /> : null}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          <Field id="lesson-title" label={t.title} error={errors.title}>
            <Input name="title" defaultValue={lesson.title} maxLength={120} required />
          </Field>
          <Field id="lesson-type" label={t.type} error={errors.type}>
            <Select name="type" defaultValue={lesson.type}>
              {types.map((type) => (
                <option key={type} value={type}>
                  {fr.admin.courses.structure.types[type]}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="lesson-visibility" label={t.visibility} error={errors.visibility}>
            <Select name="visibility" defaultValue={lesson.visibility}>
              {visibilities.map((visibility) => (
                <option key={visibility} value={visibility}>
                  {t.visibilities[visibility]}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="lesson-xp" label={t.xp} error={errors.xpReward}>
            <Input
              name="xpReward"
              defaultValue={String(lesson.xpReward)}
              inputMode="numeric"
              autoComplete="off"
            />
          </Field>
        </div>
      </form>
      {children}
      <ConfirmDeleteForm
        action={deleteAction}
        labels={{ delete: t.delete, confirm: t.deleteConfirm, keep: t.keep, pending: t.deleting }}
      />
    </section>
  );
}
