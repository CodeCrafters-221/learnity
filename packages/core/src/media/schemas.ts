import { z } from "zod";

// ADM-05 : formats acceptés. Le type MIME envoyé au stockage est choisi ici à partir de
// l'extension, jamais repris du navigateur (Windows annonce un .zip en x-zip-compressed, etc.).

const MB = 1024 * 1024;

/** Vidéos de leçon : l'hébergeur les réencode en plusieurs qualités. */
export const videoFormats = {
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
} as const;

export const MAX_VIDEO_BYTES = 2 * 1024 * MB;

/** Supports d'une leçon : PDF, et code source en archive .zip. Toujours réservés aux droits payants. */
export const resourceFormats = {
  pdf: { contentType: "application/pdf", kind: "pdf", maxBytes: 20 * MB },
  zip: { contentType: "application/zip", kind: "source_code", maxBytes: 50 * MB },
} as const;

/** Images d'une leçon (ADM-06), insérées dans le « Résumé de la leçon ». */
export const imageFormats = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
} as const;

export const MAX_IMAGE_BYTES = 5 * MB;

export type ImageExtension = keyof typeof imageFormats;
export type ResourceExtension = keyof typeof resourceFormats;
export type FileResourceKind = (typeof resourceFormats)[ResourceExtension]["kind"];
export type MediaStatus = "pending" | "processing" | "ready" | "failed";

/** Pour l'attribut `accept` des champs fichier. */
export const videoAccept = Object.entries(videoFormats)
  .flatMap(([extension, type]) => [`.${extension}`, type])
  .join(",");
export const imageAccept = Object.keys(imageFormats)
  .map((extension) => `.${extension}`)
  .join(",");
export const resourceAccept = Object.keys(resourceFormats)
  .map((extension) => `.${extension}`)
  .join(",");

/** Ce que le navigateur annonce avant l'envoi : nom et taille du fichier choisi. */
export const uploadRequestSchema = z.object({
  filename: z
    .string()
    .trim()
    .min(1, { message: "Choisis un fichier." })
    .max(200, { message: "Nom de fichier trop long (200 caractères au plus)." }),
  sizeBytes: z.number().int().positive({ message: "Ce fichier est vide." }),
});
export type UploadRequest = z.infer<typeof uploadRequestSchema>;

/** Extension en minuscules, sans le point (« Fiche.PDF » → « pdf »). */
export function extensionOf(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot === -1 ? "" : filename.slice(dot + 1).toLowerCase();
}

export type LessonVideo = {
  assetId: string;
  filename: string;
  status: MediaStatus;
  durationSec: number | null;
};

export type LessonResource = {
  id: string;
  kind: FileResourceKind;
  title: string;
  sizeBytes: number | null;
  isPremium: boolean;
};

export type LessonMedia = { video: LessonVideo | null; resources: LessonResource[] };

/** Image envoyée et vérifiée : l'éditeur l'insère avec cette URL (signée, de courte durée). */
export type UploadedImage = { assetId: string; url: string };

/** Réponse à « je veux envoyer ce fichier » : où et comment l'envoyer, et l'asset à confirmer. */
export type UploadTicket = {
  assetId: string;
  url: string;
  method: "PUT";
  headers: Record<string, string>;
};
