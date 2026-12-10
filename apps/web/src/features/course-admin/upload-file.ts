import type { UploadTicket } from "@learnity/core";

/**
 * 2. Envoi direct du fichier vers l'URL signée (stockage ou hébergeur vidéo), sans passer par
 * le serveur de l'application. `XMLHttpRequest` plutôt que `fetch` : lui seul donne la progression
 * d'un envoi.
 */
export function uploadFile(
  ticket: UploadTicket,
  file: File,
  { onProgress, signal }: { onProgress: (percent: number) => void; signal: AbortSignal },
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(ticket.method, ticket.url);
    for (const [name, value] of Object.entries(ticket.headers))
      request.setRequestHeader(name, value);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.floor((event.loaded / event.total) * 100));
    };
    request.onload = () =>
      request.status >= 200 && request.status < 300
        ? resolve()
        : reject(new Error(`upload failed: ${request.status}`));
    request.onerror = () => reject(new Error("upload failed: network"));
    request.onabort = () => reject(new DOMException("upload aborted", "AbortError"));
    signal.addEventListener("abort", () => request.abort(), { once: true });
    request.send(file);
  });
}

export const isAbort = (error: unknown) =>
  error instanceof DOMException && error.name === "AbortError";
