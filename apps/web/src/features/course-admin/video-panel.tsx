"use client";

import type { LessonVideo, MediaStatus } from "@learnity/core";
import { Alert, AlertDescription, cn } from "@learnity/ui";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useState } from "react";

import type { MediaActionResult } from "@/actions/media-admin";
import { fr } from "@/messages/fr";

import { FilePicker } from "./file-picker";
import { UploadProgress } from "./upload-progress";
import { useUpload, type UploadActions } from "./use-upload";

const t = fr.admin.courses.media.video;

/** Intervalle entre deux relevés de l'encodage. */
const POLL_MS = 4000;

type VideoPanelProps = {
  video: LessonVideo | null;
  accept: string;
  actions: UploadActions;
  refresh: () => Promise<MediaActionResult<{ status: MediaStatus | null }>>;
};

/** « 16:20 », ou « 1:02:05 » au-delà d'une heure. */
function clock(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = String(totalSec % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

const statusClasses: Record<MediaStatus, string> = {
  pending: "text-ink-muted",
  processing: "text-ink-muted",
  ready: "text-success",
  failed: "text-error",
};

/**
 * ADM-05 : vidéo de la leçon (maquette « Éditeur de cours », zone en pointillés) : glisser un
 * fichier ou le choisir, suivre l'envoi puis l'encodage chez l'hébergeur, remplacer la vidéo.
 */
export function VideoPanel({ video, accept, actions, refresh }: VideoPanelProps) {
  const upload = useUpload(actions, t.sent);
  const router = useRouter();
  const [dragging, setDragging] = useState(false);
  const [announced, setAnnounced] = useState(video?.status);
  const [announcement, setAnnouncement] = useState("");
  const status = video?.status;
  const processing = status === "processing" && upload.state.phase === "idle";

  // La fin de l'encodage arrive par le rafraîchissement de la page : on l'annonce une fois.
  if (status !== announced) {
    setAnnounced(status);
    if (announced === "processing" && status === "ready") setAnnouncement(t.readyAnnounce);
  }

  useEffect(() => {
    if (!processing) return;
    const timer = window.setInterval(async () => {
      const result = await refresh();
      if (!result.ok || result.status !== "processing") startTransition(() => router.refresh());
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [processing, refresh, router]);

  const busy = upload.state.phase !== "idle";

  return (
    <div className="flex flex-col gap-3">
      <div
        className={cn(
          "flex flex-wrap items-center gap-4 rounded-[14px] border-[1.5px] border-dashed border-line-strong bg-bg p-7",
          dragging && "border-solid border-ink bg-declic-soft",
        )}
        onDragOver={(event) => {
          if (busy || !event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files[0];
          if (file && !busy) void upload.start(file);
        }}
      >
        <span
          aria-hidden="true"
          className="flex size-13 shrink-0 items-center justify-center rounded-[14px] bg-ink"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" className="fill-declic">
            <path d="M7 4v16l13-8z" />
          </svg>
        </span>
        {upload.state.phase !== "idle" ? (
          <UploadProgress state={upload.state} onCancel={upload.cancel} />
        ) : (
          <div className="min-w-[220px] flex-1">
            <p className="m-0 text-[15px] leading-[1.3] font-semibold break-all">
              {video ? video.filename : t.empty}
            </p>
            <p
              className={cn(
                "m-0 mt-1 text-[13px] leading-[1.4]",
                video ? statusClasses[video.status] : "text-ink-muted",
              )}
            >
              {video
                ? video.status === "ready"
                  ? t.ready(video.durationSec === null ? null : clock(video.durationSec))
                  : t.status[video.status]
                : t.hint}
            </p>
          </div>
        )}
        {/* Désactivé pendant un envoi, mais toujours là : le focus ne se perd pas. */}
        <FilePicker
          accept={accept}
          onFile={(file) => void upload.start(file)}
          disabled={busy}
          variant="secondary"
          size="md"
        >
          {video ? t.replace : t.add}
        </FilePicker>
      </div>
      {upload.error ? (
        <Alert variant="error">
          <AlertDescription className="text-body">{upload.error}</AlertDescription>
        </Alert>
      ) : null}
      <p role="status" className="sr-only">
        {upload.announcement || announcement}
      </p>
    </div>
  );
}
