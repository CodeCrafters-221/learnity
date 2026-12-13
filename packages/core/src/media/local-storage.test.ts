import { describe, expect, it } from "vitest";

import { parseRange } from "./local-storage";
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

  it("LRN-01 serves byte ranges of a video, as the browser player asks", async () => {
    const storage = await tempLocalStorage();
    const video = new TextEncoder().encode("0123456789");
    const upload = await storage.createUploadUrl({
      key: "videos/cours",
      contentType: "video/mp4",
      sizeBytes: video.length,
      expiresInSec: 60,
    });
    await storage.receive(queryOf(upload.url), "video/mp4", bodyOf(video));
    const url = await storage.createDownloadUrl({
      key: "videos/cours",
      filename: "intro.mp4",
      expiresInSec: 60,
    });

    const part = await storage.open(queryOf(url), "bytes=2-5");
    expect(part.status).toBe(206);
    expect(part.status === 206 && part.headers).toMatchObject({
      "Content-Range": "bytes 2-5/10",
      "Content-Length": "4",
      "Content-Type": "video/mp4",
      "Accept-Ranges": "bytes",
    });
    expect(part.status === 206 && (await readAll(part.body))).toBe("2345");

    const whole = await storage.open(queryOf(url));
    expect(whole.status === 200 && whole.headers?.["Accept-Ranges"]).toBe("bytes");

    const outside = await storage.open(queryOf(url), "bytes=20-");
    expect(outside).toEqual({ status: 416, headers: { "Content-Range": "bytes */10" } });
  });

  it("LRN-01 reads open, suffix and clamped ranges", () => {
    expect(parseRange(null, 10)).toBeNull();
    expect(parseRange("bytes=4-", 10)).toEqual({ start: 4, end: 9 });
    expect(parseRange("bytes=-3", 10)).toEqual({ start: 7, end: 9 });
    expect(parseRange("bytes=0-99", 10)).toEqual({ start: 0, end: 9 });
    expect(parseRange("bytes=5-2", 10)).toBe("invalid");
    expect(parseRange("items=0-1", 10)).toBe("invalid");
  });
});
