// ADM-05 : hébergeur vidéo derrière une interface (décidé le 5/12). Bunny Stream ou Mux se
// branchent en écrivant une classe de plus ; en dev et en preview, `FakeVideoProvider` garde le
// fichier dans le stockage et simule l'encodage.
import { randomUUID } from "node:crypto";

import { readMp4DurationSec } from "./mp4";
import { UPLOAD_URL_TTL_SEC, type SignedUpload, type StorageProvider } from "./storage";

export type VideoState =
  | { status: "processing" }
  | { status: "ready"; durationSec: number | null }
  | { status: "failed"; reason: "missing" | "size_mismatch" | "unreadable" };

export type VideoProvider = {
  /** Enregistré dans `media_assets.provider` : « fake », puis « bunny » ou « mux ». */
  readonly name: string;
  createUpload(input: {
    contentType: string;
    sizeBytes: number;
  }): Promise<{ providerRef: string; upload: SignedUpload }>;
  /** Après l'envoi du navigateur : vérifie le fichier et lance l'encodage. */
  confirmUpload(
    providerRef: string,
    expected: { contentType: string; sizeBytes: number },
  ): Promise<VideoState>;
  /** État de l'encodage (lu à la demande ; un vrai hébergeur prévient aussi par webhook). */
  getState(providerRef: string): Promise<VideoState>;
  /** Sans erreur si la vidéo n'existe plus. */
  delete(providerRef: string): Promise<void>;
  /**
   * LRN-01 : URL de lecture signée, de courte durée, demandée seulement après `getAccess`. Le
   * lecteur en redemande une quand elle expire en cours de lecture.
   */
  getPlaybackUrl(input: { providerRef: string; filename: string }): Promise<string>;
};

/** Durée de validité d'une URL de lecture (PRD, critère LRN-01 : quelques minutes). */
export const PLAYBACK_URL_TTL_SEC = 10 * 60;

/** Formats dont le faux hébergeur sait lire la durée. */
const ISO_MEDIA = new Set(["video/mp4", "video/quicktime"]);

/**
 * Faux hébergeur : la vidéo est un fichier du stockage. « Encodée » au premier relevé d'état après
 * l'envoi, avec la durée lue dans le fichier MP4.
 */
export function createFakeVideoProvider(storage: StorageProvider): VideoProvider {
  async function duration(key: string, sizeBytes: number): Promise<number | null> {
    return readMp4DurationSec(
      (offset, length) => storage.readRange(key, offset, length),
      sizeBytes,
    );
  }

  return {
    name: "fake",

    async createUpload({ contentType, sizeBytes }) {
      const providerRef = `videos/${randomUUID()}`;
      const upload = await storage.createUploadUrl({
        key: providerRef,
        contentType,
        sizeBytes,
        expiresInSec: UPLOAD_URL_TTL_SEC,
      });
      return { providerRef, upload };
    },

    async confirmUpload(providerRef, { contentType, sizeBytes }) {
      const file = await storage.stat(providerRef);
      if (!file) return { status: "failed", reason: "missing" };
      if (file.sizeBytes !== sizeBytes) return { status: "failed", reason: "size_mismatch" };
      if (ISO_MEDIA.has(contentType) && (await duration(providerRef, sizeBytes)) === null) {
        return { status: "failed", reason: "unreadable" };
      }
      return { status: "processing" };
    },

    async getState(providerRef) {
      const file = await storage.stat(providerRef);
      if (!file) return { status: "failed", reason: "missing" };
      return { status: "ready", durationSec: await duration(providerRef, file.sizeBytes) };
    },

    async delete(providerRef) {
      await storage.delete(providerRef);
    },

    // Le faux hébergeur sert le fichier tel quel (MP4, lu par plages) ; le HLS adaptatif viendra
    // avec Bunny Stream ou Mux.
    getPlaybackUrl: ({ providerRef, filename }) =>
      storage.createDownloadUrl({
        key: providerRef,
        filename,
        expiresInSec: PLAYBACK_URL_TTL_SEC,
      }),
  };
}
