"use client";

import { Button } from "@learnity/ui";

import { fr } from "@/messages/fr";

import type { UploadPhase } from "./use-upload";

const t = fr.admin.courses.media;

/** Barre de progression d'un envoi, avec « Annuler l'envoi » tant que le fichier part. */
export function UploadProgress({
  state,
  onCancel,
}: {
  state: Exclude<UploadPhase, { phase: "idle" }>;
  onCancel: () => void;
}) {
  const percent = state.phase === "uploading" ? state.percent : 100;
  return (
    <div className="flex min-w-[220px] flex-1 flex-col gap-2">
      <p className="m-0 text-[15px] leading-[1.3] font-semibold break-all">{state.filename}</p>
      <div
        role="progressbar"
        aria-label={t.progressLabel(state.filename)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-2 overflow-hidden rounded-full bg-surface-sunken"
      >
        <div
          className="h-full rounded-full bg-ink transition-[width] duration-200 motion-reduce:transition-none"
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono text-[12px] leading-none font-semibold text-ink-muted">
          {state.phase === "uploading" ? t.uploading(percent) : t.confirming}
        </span>
        {state.phase === "uploading" ? (
          <Button type="button" variant="secondary" size="md" onClick={onCancel}>
            {t.cancel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
