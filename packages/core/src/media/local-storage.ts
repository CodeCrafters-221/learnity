// Stockage sur le disque du serveur, pour le développement et les tests e2e (décidé le 5/12).
// Les URL signées pointent vers la route de l'application `/api/stockage`, qui appelle `receive`
// (PUT) et `open` (GET) : même contrat qu'un stockage S3, pour que R2 se branche sans changer l'UI.
import { createHmac, timingSafeEqual } from "node:crypto";
import { mkdir, open, rename, rm, stat } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";

import type { SignedUpload, StorageProvider } from "./storage";

export type LocalStorageConfig = {
  /** Dossier des fichiers (absolu, ou relatif au dossier de lancement du serveur). */
  dir: string;
  /** Secret serveur ; une clé dédiée au stockage en est dérivée. */
  secret: string;
  /** Chemin de la route qui sert les URL signées. */
  routePath: string;
  now?: () => Date;
};

/** Réponse de la route : code HTTP et, pour un GET, le contenu à renvoyer. */
export type LocalStorageResult =
  | { status: 200 | 204 | 206; body?: ReadableStream<Uint8Array>; headers?: Record<string, string> }
  | { status: 400 | 403 | 404 | 413 }
  | { status: 416; headers: Record<string, string> };

/** Corps d'une requête entrante, réduit à ce que la route lit (flux web standard). */
export type IncomingBody = {
  getReader(): { read(): Promise<{ done: boolean; value?: Uint8Array }> };
};

export type LocalStorage = StorageProvider & {
  receive(
    query: URLSearchParams,
    contentType: string | null,
    body: IncomingBody | null,
  ): Promise<LocalStorageResult>;
  /** `range` : en-tête `Range` de la requête (lecture vidéo par plages, LRN-01). */
  open(query: URLSearchParams, range?: string | null): Promise<LocalStorageResult>;
};

const CHUNK_BYTES = 64 * 1024;

/** Flux de lecture des octets [start, end] d'un fichier, par morceaux de 64 Ko. */
function streamFile(path: string, start: number, end: number): ReadableStream<Uint8Array> {
  let file: Awaited<ReturnType<typeof open>> | undefined;
  let position = start;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      file ??= await open(path, "r");
      const length = Math.min(CHUNK_BYTES, end + 1 - position);
      const buffer = new Uint8Array(Math.max(length, 0));
      const { bytesRead } =
        length > 0 ? await file.read(buffer, 0, length, position) : { bytesRead: 0 };
      position += bytesRead;
      if (bytesRead === 0) {
        await file.close();
        controller.close();
        return;
      }
      controller.enqueue(buffer.subarray(0, bytesRead));
    },
    async cancel() {
      await file?.close();
    },
  });
}

const KEY_PATTERN = /^[a-z0-9-]+(\/[a-zA-Z0-9._-]+)+$/;

/** Type servi, d'après l'extension du nom signé (R2 garde celui de l'envoi). */
const CONTENT_TYPES: Record<string, string> = {
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  pdf: "application/pdf",
  zip: "application/zip",
};

function contentTypeOf(filename: string): string | undefined {
  return CONTENT_TYPES[filename.split(".").pop()?.toLowerCase() ?? ""];
}

/**
 * Plage demandée (`bytes=start-end`, `bytes=start-` ou `bytes=-suffixe`), bornée au fichier ;
 * `null` sans en-tête, `"invalid"` si elle ne tient pas dans le fichier.
 */
export function parseRange(
  header: string | null | undefined,
  size: number,
): { start: number; end: number } | null | "invalid" {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || (!match[1] && !match[2])) return "invalid";
  if (!match[1]) {
    const suffix = Number(match[2]);
    if (suffix === 0 || size === 0) return "invalid";
    return { start: Math.max(size - suffix, 0), end: size - 1 };
  }
  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return start >= size || end < start ? "invalid" : { start, end };
}

export function createLocalStorage({
  dir,
  secret,
  routePath,
  now = () => new Date(),
}: LocalStorageConfig): LocalStorage {
  const root = resolve(dir);
  const key = createHmac("sha256", secret).update("learnity-storage-v1").digest();

  function sign(parts: string[]): string {
    return createHmac("sha256", key).update(parts.join("\n")).digest("base64url");
  }

  function signatureMatches(expected: string, given: string | null): boolean {
    if (!given) return false;
    const a = Buffer.from(expected);
    const b = Buffer.from(given);
    return a.length === b.length && timingSafeEqual(a, b);
  }

  /** Chemin sur le disque ; refuse toute clé qui sortirait du dossier. */
  function pathOf(objectKey: string): string | null {
    if (!KEY_PATTERN.test(objectKey) || objectKey.includes("..")) return null;
    const path = resolve(join(root, objectKey));
    return path.startsWith(root + sep) ? path : null;
  }

  function expiry(expiresInSec: number): string {
    return String(Math.floor(now().getTime() / 1000) + expiresInSec);
  }

  function expired(exp: string | null): boolean {
    return !exp || !/^\d+$/.test(exp) || Number(exp) * 1000 < now().getTime();
  }

  function url(params: Record<string, string>): string {
    return `${routePath}?${new URLSearchParams(params).toString()}`;
  }

  return {
    name: "local",

    async createUploadUrl({
      key: objectKey,
      contentType,
      sizeBytes,
      expiresInSec,
    }): Promise<SignedUpload> {
      const exp = expiry(expiresInSec);
      const size = String(sizeBytes);
      const sig = sign(["PUT", objectKey, exp, contentType, size]);
      return {
        url: url({ key: objectKey, exp, size, sig }),
        method: "PUT",
        headers: { "Content-Type": contentType },
      };
    },

    async createDownloadUrl({ key: objectKey, filename, expiresInSec }) {
      const exp = expiry(expiresInSec);
      return url({
        key: objectKey,
        exp,
        name: filename,
        sig: sign(["GET", objectKey, exp, filename]),
      });
    },

    async stat(objectKey) {
      const path = pathOf(objectKey);
      if (!path) return null;
      try {
        const info = await stat(path);
        return info.isFile() ? { sizeBytes: info.size } : null;
      } catch {
        return null;
      }
    },

    async readRange(objectKey, offset, length) {
      const path = pathOf(objectKey);
      if (!path) return new Uint8Array();
      const file = await open(path, "r");
      try {
        const buffer = Buffer.alloc(length);
        const { bytesRead } = await file.read(buffer, 0, length, offset);
        return new Uint8Array(buffer.subarray(0, bytesRead));
      } finally {
        await file.close();
      }
    },

    async delete(objectKey) {
      const path = pathOf(objectKey);
      if (path) await rm(path, { force: true });
    },

    async receive(query, contentType, body) {
      const objectKey = query.get("key") ?? "";
      const exp = query.get("exp");
      const size = query.get("size") ?? "";
      const path = pathOf(objectKey);
      if (!path || !/^\d+$/.test(size) || !body) return { status: 400 };
      const expected = sign(["PUT", objectKey, exp ?? "", contentType ?? "", size]);
      if (expired(exp) || !signatureMatches(expected, query.get("sig"))) return { status: 403 };

      // Écrit dans un fichier temporaire, renommé seulement si la taille annoncée est exacte :
      // un envoi coupé ou trop gros ne laisse jamais de fichier à moitié écrit.
      const limit = Number(size);
      const temporary = `${path}.part`;
      await mkdir(dirname(path), { recursive: true });
      const file = await open(temporary, "w");
      let written = 0;
      const reader = body.getReader();
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done || !value) break;
          written += value.byteLength;
          if (written > limit) break;
          await file.write(value);
        }
      } finally {
        await file.close();
      }
      if (written !== limit) {
        await rm(temporary, { force: true });
        return { status: written > limit ? 413 : 400 };
      }
      await rename(temporary, path);
      return { status: 204 };
    },

    async open(query, rangeHeader) {
      const objectKey = query.get("key") ?? "";
      const exp = query.get("exp");
      const name = query.get("name") ?? "";
      const path = pathOf(objectKey);
      if (!path) return { status: 400 };
      const expected = sign(["GET", objectKey, exp ?? "", name]);
      if (expired(exp) || !signatureMatches(expected, query.get("sig"))) return { status: 403 };
      let sizeBytes: number;
      try {
        sizeBytes = (await stat(path)).size;
      } catch {
        return { status: 404 };
      }
      const range = parseRange(rangeHeader, sizeBytes);
      if (range === "invalid") {
        return { status: 416, headers: { "Content-Range": `bytes */${sizeBytes}` } };
      }
      const { start, end } = range ?? { start: 0, end: sizeBytes - 1 };
      const contentType = contentTypeOf(name);
      return {
        status: range ? 206 : 200,
        body: streamFile(path, start, end),
        headers: {
          "Content-Length": String(Math.max(end + 1 - start, 0)),
          "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(name)}`,
          "Cache-Control": "private, no-store",
          "Accept-Ranges": "bytes",
          ...(range ? { "Content-Range": `bytes ${start}-${end}/${sizeBytes}` } : {}),
          ...(contentType ? { "Content-Type": contentType } : {}),
        },
      };
    },
  };
}
