// ADM-05 : vidéo et supports (PDF, code source) d'une leçon.
// Envoi en trois temps : 1. le navigateur annonce le fichier (nom, taille) et reçoit une URL
// signée ; 2. il envoie le fichier directement au stockage ou à l'hébergeur vidéo ; 3. il confirme,
// et le serveur vérifie ce qui est arrivé (taille, signature du format) avant de le lier à la leçon.
import { randomUUID } from "node:crypto";

import type { SessionUser } from "../accounts/auth-gateway";
import { assertAdmin } from "../accounts/policies";
import type { AuditLog } from "../shared/audit.repository";
import { NotFoundError, ValidationError } from "../shared/errors";
import type { AssetRow, LessonTarget, MediaRepository } from "./repository";
import {
  extensionOf,
  MAX_VIDEO_BYTES,
  resourceFormats,
  uploadRequestSchema,
  videoFormats,
  type LessonMedia,
  type MediaStatus,
  type ResourceExtension,
  type UploadTicket,
} from "./schemas";
import { UPLOAD_URL_TTL_SEC, type StorageProvider } from "./storage";
import type { VideoProvider, VideoState } from "./video";

export type MediaService = ReturnType<typeof createMediaService>;

export type MediaDeps = {
  repo: MediaRepository;
  audit: AuditLog;
  storage: StorageProvider;
  video: VideoProvider;
};

/** Premiers octets attendus de chaque format : un fichier renommé en .pdf est refusé. */
const SIGNATURES: Record<ResourceExtension, Uint8Array[]> = {
  pdf: [new TextEncoder().encode("%PDF-")],
  // Archive avec fichiers, ou archive vide.
  zip: [new Uint8Array([0x50, 0x4b, 0x03, 0x04]), new Uint8Array([0x50, 0x4b, 0x05, 0x06])],
};

const megabytes = (bytes: number) => Math.round(bytes / (1024 * 1024));

function startsWith(bytes: Uint8Array, prefix: Uint8Array): boolean {
  return prefix.every((byte, index) => bytes[index] === byte);
}

function isVideoExtension(extension: string): extension is keyof typeof videoFormats {
  return Object.hasOwn(videoFormats, extension);
}

function isResourceExtension(extension: string): extension is ResourceExtension {
  return Object.hasOwn(resourceFormats, extension);
}

const VIDEO_FAILURES: Record<Extract<VideoState, { status: "failed" }>["reason"], string> = {
  missing: "La vidéo n'est pas arrivée. Relance l'envoi.",
  size_mismatch: "L'envoi de la vidéo a été coupé. Relance-le.",
  unreadable: "Cette vidéo est illisible. Exporte-la de nouveau en MP4, puis relance l'envoi.",
};

export function createMediaService({ repo, audit, storage, video }: MediaDeps) {
  async function lessonOrThrow(lessonId: string): Promise<LessonTarget> {
    const lesson = await repo.findLessonTarget(lessonId);
    if (!lesson) throw new NotFoundError("lesson");
    return lesson;
  }

  /** Asset annoncé par cet admin et pas encore confirmé. */
  async function pendingAssetOrThrow(
    actor: SessionUser,
    assetId: string,
    kind: AssetRow["kind"],
  ): Promise<AssetRow> {
    const asset = await repo.findAsset(assetId);
    if (!asset || asset.kind !== kind || asset.uploadedBy !== actor.id) {
      throw new NotFoundError("media");
    }
    if (asset.status !== "pending") {
      throw new ValidationError("Cet envoi est déjà confirmé. Recharge la page.");
    }
    return asset;
  }

  /** Retire un fichier refusé : la ligne et le fichier (au mieux, sans bloquer). */
  async function discard(asset: AssetRow): Promise<void> {
    await repo.deleteAsset(asset.id);
    const remove =
      asset.kind === "video" ? video.delete(asset.providerRef) : storage.delete(asset.providerRef);
    await remove.catch(() => undefined);
  }

  return {
    /** Vidéo et supports de la leçon ouverte dans l'éditeur. */
    async getLessonMedia(actor: SessionUser | null, lessonId: string): Promise<LessonMedia> {
      assertAdmin(actor);
      await lessonOrThrow(lessonId);
      const [lessonVideo, resources] = await Promise.all([
        repo.getLessonVideo(lessonId),
        repo.listLessonResources(lessonId),
      ]);
      return { video: lessonVideo, resources };
    },

    /** 1. Vidéo annoncée : URL d'envoi chez l'hébergeur. */
    async requestVideoUpload(
      actor: SessionUser | null,
      lessonId: string,
      input: unknown,
    ): Promise<UploadTicket> {
      assertAdmin(actor);
      const lesson = await lessonOrThrow(lessonId);
      if (lesson.type !== "video") {
        throw new ValidationError("Passe la leçon en type Vidéo pour y ajouter une vidéo.");
      }
      const { filename, sizeBytes } = parseUpload(input);
      const extension = extensionOf(filename);
      if (!isVideoExtension(extension)) {
        throw new ValidationError("Formats acceptés : MP4, MOV ou WebM.", "file");
      }
      if (sizeBytes > MAX_VIDEO_BYTES) {
        throw new ValidationError(
          `Vidéo trop lourde : ${megabytes(MAX_VIDEO_BYTES) / 1024} Go au plus.`,
          "file",
        );
      }
      const contentType = videoFormats[extension];
      const { providerRef, upload } = await video.createUpload({ contentType, sizeBytes });
      const { id } = await repo.insertAsset({
        kind: "video",
        provider: video.name,
        providerRef,
        status: "pending",
        filename,
        mimeType: contentType,
        sizeBytes,
        uploadedBy: actor.id,
      });
      return { assetId: id, ...upload };
    },

    /** 3. Vidéo envoyée : vérifiée, liée à la leçon (remplace l'ancienne), encodage lancé. */
    async completeVideoUpload(
      actor: SessionUser | null,
      lessonId: string,
      assetId: string,
    ): Promise<void> {
      assertAdmin(actor);
      const lesson = await lessonOrThrow(lessonId);
      const asset = await pendingAssetOrThrow(actor, assetId, "video");
      const state = await video.confirmUpload(asset.providerRef, {
        contentType: asset.mimeType,
        sizeBytes: asset.sizeBytes ?? 0,
      });
      if (state.status === "failed") {
        await discard(asset);
        throw new ValidationError(VIDEO_FAILURES[state.reason], "file");
      }
      const durationSec = state.status === "ready" ? state.durationSec : null;
      await repo.updateAsset(asset.id, { status: state.status, durationSec });
      await repo.setLessonVideo(lesson.id, asset.id, durationSec);

      // L'ancienne vidéo n'est plus montrée nulle part : on la retire chez l'hébergeur.
      const previous = lesson.videoAssetId ? await repo.findAsset(lesson.videoAssetId) : null;
      if (previous && previous.id !== asset.id) {
        const stillUsed = await repo.findLessonsByVideo(previous.id);
        if (stillUsed.length === 0) await discard(previous);
      }
      await audit.record({
        actorId: actor.id,
        action: previous ? "lesson.video_replaced" : "lesson.video_added",
        targetType: "lesson",
        targetId: lesson.id,
        data: { assetId: asset.id, filename: asset.filename },
      });
    },

    /** Relevé de l'encodage, tant que la vidéo de la leçon est « en cours ». */
    async refreshLessonVideo(
      actor: SessionUser | null,
      lessonId: string,
    ): Promise<MediaStatus | null> {
      assertAdmin(actor);
      const lesson = await lessonOrThrow(lessonId);
      if (!lesson.videoAssetId) return null;
      const asset = await repo.findAsset(lesson.videoAssetId);
      if (!asset) return null;
      if (asset.status !== "processing") return asset.status;
      const state = await video.getState(asset.providerRef);
      const durationSec = state.status === "ready" ? state.durationSec : null;
      await repo.updateAsset(asset.id, { status: state.status, durationSec });
      if (state.status === "ready") await repo.setLessonVideo(lesson.id, asset.id, durationSec);
      return state.status;
    },

    /** 1. PDF ou archive .zip annoncé : URL d'envoi au stockage. */
    async requestResourceUpload(
      actor: SessionUser | null,
      lessonId: string,
      input: unknown,
    ): Promise<UploadTicket> {
      assertAdmin(actor);
      await lessonOrThrow(lessonId);
      const { filename, sizeBytes } = parseUpload(input);
      const extension = extensionOf(filename);
      if (!isResourceExtension(extension)) {
        throw new ValidationError("Formats acceptés : PDF, ou code source en .zip.", "file");
      }
      const format = resourceFormats[extension];
      if (sizeBytes > format.maxBytes) {
        throw new ValidationError(
          `Fichier trop lourd : ${megabytes(format.maxBytes)} Mo au plus pour un ${extension.toUpperCase()}.`,
          "file",
        );
      }
      const key = `resources/${randomUUID()}.${extension}`;
      const upload = await storage.createUploadUrl({
        key,
        contentType: format.contentType,
        sizeBytes,
        expiresInSec: UPLOAD_URL_TTL_SEC,
      });
      const { id } = await repo.insertAsset({
        kind: "file",
        provider: storage.name,
        providerRef: key,
        status: "pending",
        filename,
        mimeType: format.contentType,
        sizeBytes,
        uploadedBy: actor.id,
      });
      return { assetId: id, ...upload };
    },

    /** 3. Fichier envoyé : taille et format vérifiés, puis ajouté aux supports de la leçon. */
    async completeResourceUpload(
      actor: SessionUser | null,
      lessonId: string,
      assetId: string,
    ): Promise<{ id: string }> {
      assertAdmin(actor);
      const lesson = await lessonOrThrow(lessonId);
      const asset = await pendingAssetOrThrow(actor, assetId, "file");
      const extension = extensionOf(asset.providerRef);
      if (!isResourceExtension(extension)) throw new NotFoundError("media");

      const file = await storage.stat(asset.providerRef);
      if (!file || file.sizeBytes !== asset.sizeBytes) {
        await discard(asset);
        throw new ValidationError("L'envoi du fichier a été coupé. Relance-le.", "file");
      }
      const head = await storage.readRange(asset.providerRef, 0, 8);
      if (!SIGNATURES[extension].some((signature) => startsWith(head, signature))) {
        await discard(asset);
        throw new ValidationError(
          `Ce fichier n'est pas un vrai ${extension.toUpperCase()}. Vérifie-le, puis relance l'envoi.`,
          "file",
        );
      }

      await repo.updateAsset(asset.id, { status: "ready" });
      const resource = await repo.insertResource({
        lessonId: lesson.id,
        kind: resourceFormats[extension].kind,
        title: asset.filename,
        assetId: asset.id,
      });
      await audit.record({
        actorId: actor.id,
        action: "resource.added",
        targetType: "lesson",
        targetId: lesson.id,
        data: { resourceId: resource.id, filename: asset.filename },
      });
      return resource;
    },

    /** « Retirer » : le support disparaît de la leçon, et son fichier du stockage. */
    async removeResource(
      actor: SessionUser | null,
      resourceId: string,
    ): Promise<{ courseId: string }> {
      assertAdmin(actor);
      const resource = await repo.findResource(resourceId);
      if (!resource?.lessonId) throw new NotFoundError("resource");
      await lessonOrThrow(resource.lessonId);
      const asset = resource.assetId ? await repo.findAsset(resource.assetId) : null;
      await repo.deleteResource(resource.id);
      if (asset) await discard(asset);
      await audit.record({
        actorId: actor.id,
        action: "resource.removed",
        targetType: "lesson",
        targetId: resource.lessonId,
        data: { resourceId: resource.id, filename: asset?.filename ?? null },
      });
      return { courseId: resource.courseId };
    },
  };
}

function parseUpload(input: unknown) {
  const parsed = uploadRequestSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Fichier invalide.", "file");
  }
  return parsed.data;
}
