import { randomUUID } from "node:crypto";

import { describe, expect, it } from "vitest";

import type { SessionUser } from "../accounts/auth-gateway";
import type { AuditEntry } from "../shared/audit.repository";
import { AccessDeniedError, NotFoundError, ValidationError } from "../shared/errors";
import type { LocalStorage } from "./local-storage";
import type { AssetRow, LessonTarget, MediaRepository, ResourceRow } from "./repository";
import type { FileResourceKind, UploadTicket } from "./schemas";
import { createMediaService } from "./service";
import { bodyOf, fakeMp4, queryOf, tempLocalStorage } from "./test-helpers";
import { createFakeVideoProvider } from "./video";

const admin: SessionUser = {
  id: "admin-1",
  name: "Admin",
  email: "admin@learnity.test",
  emailVerified: true,
  role: "admin",
  deletedAt: null,
};
const otherAdmin: SessionUser = { ...admin, id: "admin-2" };
const student: SessionUser = { ...admin, id: "student-1", role: "student" };

const ids = { video: "lesson-video", text: "lesson-text", deleted: "lesson-gone" };

type StoredResource = ResourceRow & { kind: FileResourceKind; title: string };

function memoryRepo() {
  const base = {
    courseId: "course-1",
    courseStatus: "draft",
    videoAssetId: null,
    durationSec: 0,
  } as const;
  const lessons = new Map<string, LessonTarget & { durationSec: number; content?: unknown }>([
    [ids.video, { ...base, id: ids.video, type: "video" }],
    [ids.text, { ...base, id: ids.text, type: "text" }],
  ]);
  const assets = new Map<string, AssetRow>();
  const resources = new Map<string, StoredResource>();
  let next = 0;

  const repo: MediaRepository = {
    async findLessonTarget(lessonId) {
      const lesson = lessons.get(lessonId);
      return lesson ? { ...lesson } : null;
    },
    async findAsset(assetId) {
      const asset = assets.get(assetId);
      return asset ? { ...asset } : null;
    },
    async findAssets(assetIds) {
      return assetIds.flatMap((id) => {
        const asset = assets.get(id);
        return asset ? [{ ...asset }] : [];
      });
    },
    async getLessonContent(lessonId) {
      return lessons.get(lessonId)?.content ?? null;
    },
    async setLessonContent(lessonId, content) {
      const lesson = lessons.get(lessonId);
      if (lesson) lessons.set(lessonId, { ...lesson, content });
    },
    async insertAsset(asset) {
      const id = randomUUID(); // Les documents de leçon n'acceptent que des UUID.
      assets.set(id, { ...asset, id, durationSec: null });
      return { id };
    },
    async updateAsset(assetId, patch) {
      const asset = assets.get(assetId);
      if (asset) assets.set(assetId, { ...asset, ...patch });
    },
    async deleteAsset(assetId) {
      assets.delete(assetId);
    },
    async setLessonVideo(lessonId, assetId, durationSec) {
      const lesson = lessons.get(lessonId);
      if (!lesson) return;
      lessons.set(lessonId, {
        ...lesson,
        videoAssetId: assetId,
        durationSec: durationSec ?? lesson.durationSec,
      });
    },
    async findLessonsByVideo(assetId) {
      return [...lessons.values()]
        .filter((l) => l.videoAssetId === assetId)
        .map(({ id }) => ({ id }));
    },
    async getLessonVideo(lessonId) {
      const assetId = lessons.get(lessonId)?.videoAssetId;
      const asset = assetId ? assets.get(assetId) : undefined;
      return asset
        ? {
            assetId: asset.id,
            filename: asset.filename,
            status: asset.status,
            durationSec: asset.durationSec,
          }
        : null;
    },
    async listLessonResources(lessonId) {
      return [...resources.values()]
        .filter((resource) => resource.lessonId === lessonId)
        .map((resource) => ({
          id: resource.id,
          kind: resource.kind,
          title: resource.title,
          sizeBytes: resource.assetId ? (assets.get(resource.assetId)?.sizeBytes ?? null) : null,
          isPremium: true,
        }));
    },
    async insertResource({ lessonId, kind, title, assetId }) {
      const id = `resource-${++next}`;
      resources.set(id, { id, lessonId, courseId: "course-1", assetId, kind, title });
      return { id };
    },
    async findResource(resourceId) {
      const resource = resources.get(resourceId);
      return resource ? { ...resource } : null;
    },
    async deleteResource(resourceId) {
      resources.delete(resourceId);
    },
  };
  return { repo, lessons, assets, resources };
}

async function setup() {
  const memory = memoryRepo();
  const storage = await tempLocalStorage();
  const audit: AuditEntry[] = [];
  const service = createMediaService({
    repo: memory.repo,
    audit: { record: async (entry) => void audit.push(entry) },
    storage,
    video: createFakeVideoProvider(storage),
  });
  return { ...memory, storage, audit, service };
}

/** 2. Ce que fait le navigateur : un PUT sur l'URL signée. */
async function send(storage: LocalStorage, ticket: UploadTicket, bytes: Uint8Array) {
  const result = await storage.receive(
    queryOf(ticket.url),
    ticket.headers["Content-Type"] ?? null,
    bodyOf(bytes),
  );
  expect(result.status).toBe(204);
}

const pdf = new TextEncoder().encode("%PDF-1.7\nfiche useState");
const zip = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3, 4, 5, 6]);

describe("media service — lesson video", () => {
  it("ADM-05 refuses anyone but an admin", async () => {
    const { service } = await setup();
    const request = { filename: "intro.mp4", sizeBytes: 100 };
    await expect(service.requestVideoUpload(student, ids.video, request)).rejects.toThrow(
      AccessDeniedError,
    );
    await expect(service.getLessonMedia(null, ids.video)).rejects.toThrow(AccessDeniedError);
  });

  it("ADM-05 rejects a video on a text lesson, an unknown format and a file too large", async () => {
    const { service } = await setup();
    await expect(
      service.requestVideoUpload(admin, ids.text, { filename: "intro.mp4", sizeBytes: 100 }),
    ).rejects.toThrow(ValidationError);
    await expect(
      service.requestVideoUpload(admin, ids.video, { filename: "intro.avi", sizeBytes: 100 }),
    ).rejects.toThrow("MP4, MOV ou WebM");
    await expect(
      service.requestVideoUpload(admin, ids.video, {
        filename: "intro.mp4",
        sizeBytes: 3 * 1024 ** 3,
      }),
    ).rejects.toThrow("trop lourde");
    await expect(
      service.requestVideoUpload(admin, ids.deleted, { filename: "intro.mp4", sizeBytes: 100 }),
    ).rejects.toThrow(NotFoundError);
  });

  it("ADM-05 uploads a video, encodes it and gives its duration to the lesson", async () => {
    const { service, storage, lessons, audit } = await setup();
    const file = fakeMp4({ seconds: 980 });
    const ticket = await service.requestVideoUpload(admin, ids.video, {
      filename: "usestate-etat-composant.MP4",
      sizeBytes: file.length,
    });
    expect(ticket.headers).toEqual({ "Content-Type": "video/mp4" });
    await send(storage, ticket, file);

    await service.completeVideoUpload(admin, ids.video, ticket.assetId);
    let media = await service.getLessonMedia(admin, ids.video);
    expect(media.video).toMatchObject({
      filename: "usestate-etat-composant.MP4",
      status: "processing",
    });

    expect(await service.refreshLessonVideo(admin, ids.video)).toBe("ready");
    media = await service.getLessonMedia(admin, ids.video);
    expect(media.video).toMatchObject({ status: "ready", durationSec: 980 });
    expect(lessons.get(ids.video)?.durationSec).toBe(980);
    expect(audit.map((entry) => entry.action)).toEqual(["lesson.video_added"]);
  });

  it("ADM-05 replacing a video removes the old one from the host", async () => {
    const { service, storage, assets, audit } = await setup();
    const upload = async (seconds: number) => {
      const file = fakeMp4({ seconds });
      const ticket = await service.requestVideoUpload(admin, ids.video, {
        filename: `v${seconds}.mp4`,
        sizeBytes: file.length,
      });
      await send(storage, ticket, file);
      await service.completeVideoUpload(admin, ids.video, ticket.assetId);
      return ticket.assetId;
    };
    const first = await upload(60);
    const firstRef = assets.get(first)?.providerRef ?? "";
    const second = await upload(90);

    expect(assets.has(first)).toBe(false);
    expect(await storage.stat(firstRef)).toBeNull();
    expect((await service.getLessonMedia(admin, ids.video)).video?.assetId).toBe(second);
    expect(audit.at(-1)?.action).toBe("lesson.video_replaced");
  });

  it("ADM-05 rejects an interrupted or unreadable video and forgets it", async () => {
    const { service, storage, assets } = await setup();
    const file = fakeMp4({ seconds: 30 });

    const missing = await service.requestVideoUpload(admin, ids.video, {
      filename: "coupee.mp4",
      sizeBytes: file.length,
    });
    await expect(service.completeVideoUpload(admin, ids.video, missing.assetId)).rejects.toThrow(
      "pas arrivée",
    );
    expect(assets.has(missing.assetId)).toBe(false);

    const garbage = new TextEncoder().encode("pas une vidéo du tout, juste du texte");
    const unreadable = await service.requestVideoUpload(admin, ids.video, {
      filename: "faux.mp4",
      sizeBytes: garbage.length,
    });
    await send(storage, unreadable, garbage);
    await expect(service.completeVideoUpload(admin, ids.video, unreadable.assetId)).rejects.toThrow(
      "illisible",
    );
    expect((await service.getLessonMedia(admin, ids.video)).video).toBeNull();
  });

  it("ADM-05 only confirms an upload announced by the same admin", async () => {
    const { service, storage } = await setup();
    const file = fakeMp4({ seconds: 5 });
    const ticket = await service.requestVideoUpload(admin, ids.video, {
      filename: "intro.mp4",
      sizeBytes: file.length,
    });
    await send(storage, ticket, file);
    await expect(
      service.completeVideoUpload(otherAdmin, ids.video, ticket.assetId),
    ).rejects.toThrow(NotFoundError);
    await service.completeVideoUpload(admin, ids.video, ticket.assetId);
    await expect(service.completeVideoUpload(admin, ids.video, ticket.assetId)).rejects.toThrow(
      "déjà confirmé",
    );
  });
});

describe("media service — lesson resources", () => {
  it("ADM-05 adds a PDF and a source-code zip as paid resources", async () => {
    const { service, storage, audit } = await setup();
    for (const [filename, bytes] of [
      ["fiche-usestate.pdf", pdf],
      ["projet-compteur.ZIP", zip],
    ] as const) {
      const ticket = await service.requestResourceUpload(admin, ids.text, {
        filename,
        sizeBytes: bytes.length,
      });
      await send(storage, ticket, bytes);
      await service.completeResourceUpload(admin, ids.text, ticket.assetId);
    }
    const { resources } = await service.getLessonMedia(admin, ids.text);
    expect(resources).toEqual([
      expect.objectContaining({ kind: "pdf", title: "fiche-usestate.pdf", isPremium: true }),
      expect.objectContaining({
        kind: "source_code",
        title: "projet-compteur.ZIP",
        isPremium: true,
      }),
    ]);
    expect(audit.map((entry) => entry.action)).toEqual(["resource.added", "resource.added"]);
  });

  it("ADM-05 rejects other formats, files too large and a file renamed to .pdf", async () => {
    const { service, storage, assets } = await setup();
    await expect(
      service.requestResourceUpload(admin, ids.text, { filename: "notes.docx", sizeBytes: 10 }),
    ).rejects.toThrow("PDF, ou code source en .zip");
    await expect(
      service.requestResourceUpload(admin, ids.text, {
        filename: "gros.pdf",
        sizeBytes: 21 * 1024 ** 2,
      }),
    ).rejects.toThrow("20 Mo au plus");

    const fake = new TextEncoder().encode("<html>pas un pdf</html>");
    const ticket = await service.requestResourceUpload(admin, ids.text, {
      filename: "fiche.pdf",
      sizeBytes: fake.length,
    });
    await send(storage, ticket, fake);
    await expect(service.completeResourceUpload(admin, ids.text, ticket.assetId)).rejects.toThrow(
      "pas un vrai PDF",
    );
    expect(assets.has(ticket.assetId)).toBe(false);
    expect((await service.getLessonMedia(admin, ids.text)).resources).toEqual([]);
  });

  it("ADM-05 removes a resource and its file", async () => {
    const { service, storage, assets, audit } = await setup();
    const ticket = await service.requestResourceUpload(admin, ids.text, {
      filename: "fiche.pdf",
      sizeBytes: pdf.length,
    });
    await send(storage, ticket, pdf);
    const { id } = await service.completeResourceUpload(admin, ids.text, ticket.assetId);
    const key = assets.get(ticket.assetId)?.providerRef ?? "";

    expect(await service.removeResource(admin, id)).toEqual({ courseId: "course-1" });
    expect((await service.getLessonMedia(admin, ids.text)).resources).toEqual([]);
    expect(await storage.stat(key)).toBeNull();
    expect(audit.at(-1)?.action).toBe("resource.removed");
    await expect(service.removeResource(admin, id)).rejects.toThrow(NotFoundError);
  });
});

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);

async function uploadImage(
  service: Awaited<ReturnType<typeof setup>>["service"],
  storage: LocalStorage,
  filename = "schema.png",
  bytes: Uint8Array = png,
) {
  const ticket = await service.requestImageUpload(admin, ids.text, {
    filename,
    sizeBytes: bytes.length,
  });
  await send(storage, ticket, bytes);
  return service.completeImageUpload(admin, ids.text, ticket.assetId);
}

describe("media service — lesson content", () => {
  const doc = (content: unknown[]) => ({ type: "doc", content });

  it("ADM-06 saves the toolbar's blocks and strips everything else", async () => {
    const { service, lessons } = await setup();
    await service.saveLessonContent(
      admin,
      ids.text,
      doc([
        {
          type: "paragraph",
          attrs: { style: "color:red" },
          content: [
            { type: "text", text: "L'", marks: [{ type: "bold" }] },
            { type: "text", text: "état", marks: [{ type: "highlight", attrs: { color: "red" } }] },
          ],
        },
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "useState" }] },
        {
          type: "codeBlock",
          attrs: { language: "jsx" },
          content: [{ type: "text", text: "useState(0);" }],
        },
        {
          type: "callout",
          content: [{ type: "paragraph", content: [{ type: "text", text: "À retenir" }] }],
        },
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [{ type: "paragraph", content: [{ type: "text", text: "un" }] }],
            },
          ],
        },
      ]),
    );
    const saved = lessons.get(ids.text)?.content;
    expect(saved).toMatchObject({ type: "doc" });
    expect(JSON.stringify(saved)).not.toContain("color");
    expect(await service.getLessonContent(admin, ids.text)).toEqual(saved);
  });

  it("ADM-06 rejects links, raw HTML, unknown languages and other heading levels", async () => {
    const { service } = await setup();
    const bad = [
      doc([
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "x",
              marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
            },
          ],
        },
      ]),
      doc([{ type: "html", content: "<script>alert(1)</script>" }]),
      doc([{ type: "codeBlock", attrs: { language: "php" } }]),
      doc([{ type: "heading", attrs: { level: 1 } }]),
      { type: "doc", content: "pas un tableau" },
    ];
    for (const content of bad) {
      await expect(service.saveLessonContent(admin, ids.text, content)).rejects.toThrow(
        ValidationError,
      );
    }
  });

  it("ADM-06 keeps a published text lesson from becoming empty", async () => {
    const { service, lessons } = await setup();
    const lesson = lessons.get(ids.text);
    if (lesson) lessons.set(ids.text, { ...lesson, courseStatus: "published" });
    await expect(
      service.saveLessonContent(admin, ids.text, doc([{ type: "paragraph" }])),
    ).rejects.toThrow("ne peut pas être vide");
    await service.saveLessonContent(
      admin,
      ids.text,
      doc([{ type: "paragraph", content: [{ type: "text", text: "Du texte" }] }]),
    );
  });

  it("ADM-06 uploads an image, saves it with its alt text and signs its URL for the editor", async () => {
    const { service, storage } = await setup();
    const image = await uploadImage(service, storage);
    expect(image.url).toMatch(/^\/api\/stockage\?/);

    await expect(
      service.saveLessonContent(
        admin,
        ids.text,
        doc([{ type: "image", attrs: { assetId: image.assetId, alt: " " } }]),
      ),
    ).rejects.toThrow("texte alternatif");

    await service.saveLessonContent(
      admin,
      ids.text,
      doc([
        {
          type: "image",
          attrs: {
            assetId: image.assetId,
            alt: "Schéma du cycle de rendu",
            src: "https://ailleurs.example/x.png",
          },
        },
      ]),
    );
    const content = await service.getLessonContent(admin, ids.text);
    expect(content.content).toEqual([
      {
        type: "image",
        attrs: {
          assetId: image.assetId,
          alt: "Schéma du cycle de rendu",
          src: expect.stringMatching(/^\/api\/stockage\?/),
        },
      },
    ]);
  });

  it("ADM-06 rejects a fake image and an image that was never uploaded", async () => {
    const { service, storage } = await setup();
    await expect(
      service.requestImageUpload(admin, ids.text, { filename: "logo.svg", sizeBytes: 10 }),
    ).rejects.toThrow("PNG, JPEG ou WebP");
    await expect(
      uploadImage(service, storage, "faux.png", new TextEncoder().encode("<svg/>")),
    ).rejects.toThrow("pas une image");
    await expect(
      service.saveLessonContent(
        admin,
        ids.text,
        doc([
          { type: "image", attrs: { assetId: "00000000-0000-4000-8000-000000000099", alt: "x" } },
        ]),
      ),
    ).rejects.toThrow("n'est plus disponible");
  });
});
