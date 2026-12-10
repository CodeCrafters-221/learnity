import { describe, expect, it } from "vitest";

import { createR2Storage } from "./r2-storage";

// Aucune requête réseau : la signature d'URL se calcule localement.
const storage = createR2Storage({
  accountId: "compte-de-test",
  accessKeyId: "cle-de-test",
  secretAccessKey: "secret-de-test",
  bucket: "learnity-test",
});

describe("R2 storage", () => {
  it("ADM-05 signs the content type and size of a direct upload", async () => {
    const upload = await storage.createUploadUrl({
      key: "resources/fiche.pdf",
      contentType: "application/pdf",
      sizeBytes: 1234,
      expiresInSec: 600,
    });
    const url = new URL(upload.url);
    expect(url.host).toBe("learnity-test.compte-de-test.r2.cloudflarestorage.com");
    expect(url.pathname).toBe("/resources/fiche.pdf");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("600");
    expect(url.searchParams.get("X-Amz-SignedHeaders")?.split(";")).toEqual(
      expect.arrayContaining(["content-length", "content-type", "host"]),
    );
    expect(upload).toMatchObject({ method: "PUT", headers: { "Content-Type": "application/pdf" } });
  });

  it("ADM-05 signs a short-lived download that keeps the file name", async () => {
    const url = new URL(
      await storage.createDownloadUrl({
        key: "resources/fiche.pdf",
        filename: "Fiche useState.pdf",
        expiresInSec: 300,
      }),
    );
    expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(url.searchParams.get("response-content-disposition")).toBe(
      "inline; filename*=UTF-8''Fiche%20useState.pdf",
    );
  });
});
