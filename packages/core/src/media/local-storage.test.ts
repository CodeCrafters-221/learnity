import { describe, expect, it } from "vitest";

import { bodyOf, queryOf, tempLocalStorage } from "./test-helpers";

const pdf = new TextEncoder().encode("%PDF-1.4 fiche");

async function readAll(stream: ReadableStream<Uint8Array> | undefined): Promise<string> {
  return stream ? new Response(stream).text() : "";
}

describe("local storage", () => {
  it("ADM-05 accepts an upload that matches its signed URL, then serves a signed download", async () => {
    const storage = await tempLocalStorage();
    const upload = await storage.createUploadUrl({
      key: "resources/fiche.pdf",
      contentType: "application/pdf",
      sizeBytes: pdf.length,
      expiresInSec: 60,
    });
    expect(upload.headers).toEqual({ "Content-Type": "application/pdf" });

    const put = await storage.receive(queryOf(upload.url), "application/pdf", bodyOf(pdf));
    expect(put.status).toBe(204);
    expect(await storage.stat("resources/fiche.pdf")).toEqual({ sizeBytes: pdf.length });
    expect(await storage.readRange("resources/fiche.pdf", 0, 5)).toEqual(pdf.slice(0, 5));

    const url = await storage.createDownloadUrl({
      key: "resources/fiche.pdf",
      filename: "Fiche useState.pdf",
      expiresInSec: 60,
    });
    const get = await storage.open(queryOf(url));
    expect(get.status).toBe(200);
    expect(get.status === 200 && (await readAll(get.body))).toBe("%PDF-1.4 fiche");
  });

  it("ADM-05 rejects a tampered signature, another content type and an expired URL", async () => {
    let now = new Date("2026-12-10T10:00:00Z");
    const storage = await tempLocalStorage(() => now);
    const upload = await storage.createUploadUrl({
      key: "resources/a.pdf",
      contentType: "application/pdf",
      sizeBytes: pdf.length,
      expiresInSec: 60,
    });
    const tampered = queryOf(upload.url);
    tampered.set("size", "999");
    expect((await storage.receive(tampered, "application/pdf", bodyOf(pdf))).status).toBe(403);
    expect((await storage.receive(queryOf(upload.url), "text/html", bodyOf(pdf))).status).toBe(403);

    now = new Date("2026-12-10T10:02:00Z");
    expect(
      (await storage.receive(queryOf(upload.url), "application/pdf", bodyOf(pdf))).status,
    ).toBe(403);
    expect(await storage.stat("resources/a.pdf")).toBeNull();
  });

  it("ADM-05 refuses a body larger or smaller than announced, and keeps no partial file", async () => {
    const storage = await tempLocalStorage();
    const upload = await storage.createUploadUrl({
      key: "resources/b.pdf",
      contentType: "application/pdf",
      sizeBytes: 4,
      expiresInSec: 60,
    });
    expect(
      (await storage.receive(queryOf(upload.url), "application/pdf", bodyOf(pdf))).status,
    ).toBe(413);
    expect(
      (await storage.receive(queryOf(upload.url), "application/pdf", bodyOf(pdf.slice(0, 2))))
        .status,
    ).toBe(400);
    expect(await storage.stat("resources/b.pdf")).toBeNull();
  });

  it("ADM-05 never resolves a key outside the storage folder", async () => {
    const storage = await tempLocalStorage();
    const upload = await storage.createUploadUrl({
      key: "resources/../../evil.pdf",
      contentType: "application/pdf",
      sizeBytes: pdf.length,
      expiresInSec: 60,
    });
    expect(
      (await storage.receive(queryOf(upload.url), "application/pdf", bodyOf(pdf))).status,
    ).toBe(400);
    expect(await storage.stat("../evil.pdf")).toBeNull();
  });
});
