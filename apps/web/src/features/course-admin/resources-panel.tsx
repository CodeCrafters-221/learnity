"use client";

import type { LessonResource } from "@learnity/core";
import { Alert, AlertDescription } from "@learnity/ui";

import type { FormState } from "@/components/form/form-state";
import { fr } from "@/messages/fr";

import { ConfirmDeleteForm } from "./confirm-delete-form";
import { panelClasses } from "./editor-ui";
import { FilePicker } from "./file-picker";
import { UploadProgress } from "./upload-progress";
import { useUpload, type UploadActions } from "./use-upload";

const t = fr.admin.courses.media.resources;

type RemoveAction = (previous: FormState, formData: FormData) => Promise<FormState>;

type ResourcesPanelProps = {
  resources: (LessonResource & { remove: RemoveAction })[];
  accept: string;
  actions: UploadActions;
};

const rowClasses =
  "flex flex-wrap items-center gap-3 rounded-[12px] border border-line px-3.5 py-3";

/** Vignette « PDF » / « ZIP » de la maquette. */
function Thumb({ label }: { label: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-[42px] w-9 shrink-0 items-center justify-center rounded-[6px] bg-surface-sunken font-mono text-[10px] leading-none font-bold text-ink-muted"
    >
      {label}
    </span>
  );
}

/**
 * ADM-05 : « Supports PDF » de la leçon (maquette « Éditeur de cours ») : PDF et code source en
 * .zip, réservés aux droits payants ; ajout par envoi direct au stockage, retrait confirmé.
 */
export function ResourcesPanel({ resources, accept, actions }: ResourcesPanelProps) {
  const upload = useUpload(actions, t.added);

  return (
    <section aria-labelledby="supports-titre" className={panelClasses}>
      <h2 id="supports-titre" className="m-0 font-display text-[20px] leading-[1.2] font-bold">
        {t.title}
      </h2>
      {resources.length === 0 && upload.state.phase === "idle" ? (
        <p className="m-0 text-[14px] leading-[1.5] text-ink-muted">{t.empty}</p>
      ) : null}
      {resources.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {resources.map((resource) => (
            <li key={resource.id} className={rowClasses}>
              <Thumb label={t.thumbs[resource.kind]} />
              <span className="min-w-[200px] flex-1 text-[14px] leading-[1.3] font-medium break-all">
                <span className="sr-only">{t.kinds[resource.kind]} : </span>
                {resource.title}
              </span>
              {resource.isPremium ? (
                <span className="rounded-[6px] bg-declic-soft px-2 py-[5px] text-[12px] leading-none font-semibold text-on-declic-soft">
                  {t.premium}
                </span>
              ) : null}
              <ConfirmDeleteForm
                action={resource.remove}
                className="flex-row flex-wrap items-center"
                labels={{
                  delete: t.remove,
                  confirm: t.removeConfirm(resource.title),
                  keep: t.keep,
                  pending: t.removing,
                }}
              />
            </li>
          ))}
        </ul>
      ) : null}
      {upload.state.phase !== "idle" ? (
        <div className={rowClasses}>
          <Thumb
            label={
              upload.state.filename.toLowerCase().endsWith(".zip")
                ? t.thumbs.source_code
                : t.thumbs.pdf
            }
          />
          <UploadProgress state={upload.state} onCancel={upload.cancel} />
        </div>
      ) : null}
      {upload.error ? (
        <Alert variant="error">
          <AlertDescription className="text-body">{upload.error}</AlertDescription>
        </Alert>
      ) : null}
      <p role="status" className="sr-only">
        {upload.announcement}
      </p>
      {/* Désactivé pendant un envoi, mais toujours là : le focus ne se perd pas. */}
      <FilePicker
        accept={accept}
        onFile={(file) => void upload.start(file)}
        disabled={upload.state.phase !== "idle"}
        variant="secondary"
        size="md"
        className="self-start"
      >
        {t.add}
      </FilePicker>
    </section>
  );
}
