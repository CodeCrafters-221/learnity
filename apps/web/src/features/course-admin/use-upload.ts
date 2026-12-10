"use client";

import type { UploadRequest, UploadTicket } from "@learnity/core";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useRef, useState } from "react";

import type { MediaActionResult } from "@/actions/media-admin";
import { fr } from "@/messages/fr";

import { useReportEditorStatus } from "./editor-status";
import { isAbort, uploadFile } from "./upload-file";

const t = fr.admin.courses.media;

export type UploadActions = {
  request: (file: UploadRequest) => Promise<MediaActionResult<{ ticket: UploadTicket }>>;
  complete: (assetId: string) => Promise<MediaActionResult>;
};

export type UploadPhase =
  | { phase: "idle" }
  | { phase: "uploading"; filename: string; percent: number }
  | { phase: "confirming"; filename: string };

/**
 * ADM-05 : envoi d'un fichier en trois temps (annonce → envoi direct → confirmation), avec
 * progression, annulation et un message pour les lecteurs d'écran à chaque étape.
 */
export function useUpload(actions: UploadActions, done: (filename: string) => string) {
  const [state, setState] = useState<UploadPhase>({ phase: "idle" });
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const controller = useRef<AbortController | null>(null);
  const router = useRouter();
  useReportEditorStatus(state.phase !== "idle", false);

  useEffect(() => () => controller.current?.abort(), []);

  async function start(file: File) {
    if (state.phase !== "idle") return;
    setError(null);
    setAnnouncement(t.sending(file.name));
    setState({ phase: "uploading", filename: file.name, percent: 0 });

    const announced = await actions.request({ filename: file.name, sizeBytes: file.size });
    if (!announced.ok) {
      setState({ phase: "idle" });
      setError(announced.message);
      setAnnouncement("");
      return;
    }
    controller.current = new AbortController();
    try {
      await uploadFile(announced.ticket, file, {
        signal: controller.current.signal,
        onProgress: (percent) => setState({ phase: "uploading", filename: file.name, percent }),
      });
    } catch (failure) {
      setState({ phase: "idle" });
      if (isAbort(failure)) {
        setAnnouncement(t.cancelled);
      } else {
        setError(t.failed);
        setAnnouncement("");
      }
      return;
    } finally {
      controller.current = null;
    }

    setState({ phase: "confirming", filename: file.name });
    const confirmed = await actions.complete(announced.ticket.assetId);
    setState({ phase: "idle" });
    if (confirmed.ok) {
      setAnnouncement(done(file.name));
      // Relit la leçon : la vidéo ou le support confirmé apparaît dans l'éditeur.
      startTransition(() => router.refresh());
    } else {
      setError(confirmed.message);
      setAnnouncement("");
    }
  }

  return { state, error, announcement, start, cancel: () => controller.current?.abort() };
}
