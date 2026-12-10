"use client";

import { Input } from "@learnity/ui";

import { Field } from "@/components/form/field";
import { FormMessage } from "@/components/form/form-message";
import type { FormState } from "@/components/form/form-state";
import { fr } from "@/messages/fr";

import { ConfirmDeleteForm } from "./confirm-delete-form";
import { useAutosave } from "./editor-status";
import { panelClasses } from "./editor-ui";

const t = fr.admin.courses.chapter;

type Action = (previous: FormState, formData: FormData) => Promise<FormState>;

type ChapterPanelProps = {
  title: string;
  number: number;
  action: Action;
  deleteAction: Action;
};

/** ADM-04 : chapitre ouvert dans l'éditeur : titre enregistré automatiquement, suppression. */
export function ChapterPanel({ title, number, action, deleteAction }: ChapterPanelProps) {
  const { state, formProps } = useAutosave(action);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};

  return (
    <section aria-labelledby="chapitre-titre" className={panelClasses}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1
          id="chapitre-titre"
          className="m-0 font-display text-[26px] leading-[1.2] font-bold break-words"
        >
          {title}
        </h1>
        <span className="font-mono text-[12px] leading-none font-semibold text-ink-muted">
          {t.where(number)}
        </span>
      </div>
      <form {...formProps} className="flex flex-col gap-4">
        {state.status === "error" ? <FormMessage state={state} /> : null}
        <Field id="chapter-title" label={t.title} error={errors.title}>
          <Input name="title" defaultValue={title} maxLength={120} required />
        </Field>
      </form>
      <p className="m-0 text-small text-ink-muted">{t.deleteHint}</p>
      <ConfirmDeleteForm
        action={deleteAction}
        labels={{ delete: t.delete, confirm: t.deleteConfirm, keep: t.keep, pending: t.deleting }}
      />
    </section>
  );
}
