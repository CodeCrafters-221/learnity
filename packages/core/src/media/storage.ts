// ADM-05 : stockage des fichiers (PDF, code source, images ; vidéos du faux hébergeur).
// Le navigateur envoie le fichier directement au stockage par une URL signée de courte durée :
// le serveur ne voit passer que les métadonnées, jamais le contenu.

/** Envoi direct : le navigateur fait un PUT sur `url` avec exactement ces en-têtes. */
export type SignedUpload = { url: string; method: "PUT"; headers: Record<string, string> };

export type StorageProvider = {
  /** Enregistré dans `media_assets.provider` : « local » ou « r2 ». */
  readonly name: string;
  createUploadUrl(input: {
    key: string;
    contentType: string;
    sizeBytes: number;
    expiresInSec: number;
  }): Promise<SignedUpload>;
  /** Lecture par URL signée, générée seulement après getAccess (BR-03). */
  createDownloadUrl(input: {
    key: string;
    filename: string;
    expiresInSec: number;
  }): Promise<string>;
  /** Taille du fichier envoyé, ou `null` s'il n'existe pas (envoi jamais terminé). */
  stat(key: string): Promise<{ sizeBytes: number } | null>;
  /** Octets [offset, offset + length[, moins s'il en reste moins. */
  readRange(key: string, offset: number, length: number): Promise<Uint8Array>;
  /** Sans erreur si le fichier n'existe pas. */
  delete(key: string): Promise<void>;
};

/** Durée de validité d'une URL d'envoi : assez pour une vidéo sur une connexion lente. */
export const UPLOAD_URL_TTL_SEC = 60 * 60;
