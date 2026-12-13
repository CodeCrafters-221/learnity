import { describe, expect, it } from "vitest";

import { NotFoundError } from "../shared/errors";
import type { CourseOutline } from "./lesson-page";
import type { LearningRepository } from "./repository";
import type { Entitlement, LessonForAccess } from "./schemas";
import { createLearningService } from "./service";

const now = new Date("2026-12-13T10:00:00Z");
const courseId = "00000000-0000-4000-8000-000000000001";
const imageId = "00000000-0000-4000-8000-000000000501";
const lessonId = (n: number) => `00000000-0000-4000-8000-0000000001${String(n).padStart(2, "0")}`;

const lesson: LessonForAccess = {
  lessonId: lessonId(1),
  courseId,
  courseKind: "training",
  previewRank: null,
};
const premium: Entitlement = {
  id: "ent-1",
  scope: "all_courses",
  courseId: null,
  source: "subscription",
  startsAt: new Date("2026-12-01T00:00:00Z"),
  endsAt: new Date("2027-01-01T00:00:00Z"),
  revokedAt: null,
};

const outline: CourseOutline = {
  id: courseId,
  slug: "react-debutant",
  title: "React débutant",
  kind: "training",
  chapters: [
    {
      title: "Premiers pas",
      lessons: [
        { id: lessonId(1), slug: "pourquoi", title: "Pourquoi", type: "video", previewRank: 1 },
        { id: lessonId(2), slug: "composant", title: "Composant", type: "text", previewRank: 2 },
      ],
    },
    {
      title: "État",
      lessons: [
        { id: lessonId(3), slug: "use-state", title: "useState", type: "text", previewRank: null },
      ],
    },
  ],
};

const content = {
  type: "doc",
  content: [
    { type: "paragraph", content: [{ type: "text", text: "Bonjour" }] },
    { type: "image", attrs: { assetId: imageId, alt: "Schéma" } },
  ],
};

function service(entitlements: Record<string, Entitlement[]>, completed: string[] = []) {
  const calls = { entitlements: [] as string[], content: [] as string[], progress: 0, signed: 0 };
  const repo: LearningRepository = {
    findLessonForAccess: async (id) => (id === lesson.lessonId ? lesson : null),
    listEntitlements: async (userId) => {
      calls.entitlements.push(userId);
      return entitlements[userId] ?? [];
    },
    findCourseOutline: async (slug) => (slug === outline.slug ? outline : null),
    getLessonContent: async (id) => {
      calls.content.push(id);
      return content;
    },
    listCompletedLessonIds: async () => {
      calls.progress += 1;
      return completed;
    },
  };
  const learning = createLearningService({
    repo,
    signImages: async (ids) => {
      calls.signed += 1;
      return new Map(ids.map((id) => [id, `https://stockage.test/${id}`]));
    },
    now: () => now,
  });
  return { learning, calls };
}

describe("BR-01 getAccess", () => {
  it("grants a lesson to a Premium learner", async () => {
    const { learning } = service({ premium: [premium] });
    await expect(learning.getAccess("premium", lesson.lessonId)).resolves.toEqual({
      granted: true,
      reason: "subscription",
    });
  });

  it("refuses it to a free account with premium_required", async () => {
    const { learning } = service({});
    await expect(learning.getAccess("free", lesson.lessonId)).resolves.toEqual({
      granted: false,
      reason: "premium_required",
    });
  });

  it("does not read entitlements for a visitor", async () => {
    const { learning, calls } = service({});
    await learning.getAccess(null, lesson.lessonId);
    expect(calls.entitlements).toEqual([]);
  });

  it("throws NotFoundError for an unknown or unpublished lesson", async () => {
    const { learning } = service({});
    await expect(
      learning.getAccess("premium", "00000000-0000-4000-8000-000000000999"),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("LRN-02 lesson page content", () => {
  it("returns the summary and signed image URLs when access is granted", async () => {
    const { learning } = service({});
    const page = await learning.getLessonPage(null, "react-debutant", "pourquoi");
    expect(page.access).toEqual({ granted: true, reason: "preview" });
    expect(page.content?.content).toHaveLength(2);
    expect(page.imageUrls).toEqual({ [imageId]: `https://stockage.test/${imageId}` });
  });

  it("BR-03 never reads nor signs the summary of a locked lesson", async () => {
    const { learning, calls } = service({});
    const page = await learning.getLessonPage("free", "react-debutant", "use-state");
    expect(page.access).toEqual({ granted: false, reason: "premium_required" });
    expect(page.content).toBeNull();
    expect(page.imageUrls).toEqual({});
    expect(calls.content).toEqual([]);
    expect(calls.signed).toBe(0);
  });

  it("numbers the lesson within its chapter and points to the next one", async () => {
    const { learning } = service({});
    const page = await learning.getLessonPage("free", "react-debutant", "composant");
    expect(page.lesson).toMatchObject({ chapterNumber: 1, numberInChapter: 2 });
    expect(page.next).toEqual({ slug: "use-state", title: "useState" });
  });

  it("has no next lesson on the last one", async () => {
    const { learning } = service({ premium: [premium] });
    const page = await learning.getLessonPage("premium", "react-debutant", "use-state");
    expect(page.next).toBeNull();
  });

  it("throws NotFoundError for an unknown course or lesson", async () => {
    const { learning } = service({});
    await expect(learning.getLessonPage(null, "inconnu", "pourquoi")).rejects.toBeInstanceOf(
      NotFoundError,
    );
    await expect(learning.getLessonPage(null, "react-debutant", "inconnue")).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});

describe("LRN-03 course program states", () => {
  const states = (
    page: Awaited<ReturnType<ReturnType<typeof service>["learning"]["getLessonPage"]>>,
  ) =>
    page.chapters.flatMap((chapter) => chapter.lessons.map((l) => [l.slug, l.state, l.lockedBy]));

  it("locks lessons a visitor cannot open, with the reason", async () => {
    const { learning } = service({});
    const page = await learning.getLessonPage(null, "react-debutant", "pourquoi");
    expect(states(page)).toEqual([
      ["pourquoi", "current", null],
      ["composant", "locked", "login_required"],
      ["use-state", "locked", "premium_required"],
    ]);
    expect(page.lockedCount).toBe(2);
  });

  it("shows completed lessons to a paying learner, with the course progress", async () => {
    const { learning } = service({ premium: [premium] }, [lessonId(1)]);
    const page = await learning.getLessonPage("premium", "react-debutant", "composant");
    expect(states(page)).toEqual([
      ["pourquoi", "completed", null],
      ["composant", "current", null],
      ["use-state", "available", null],
    ]);
    expect(page).toMatchObject({ paid: true, completedCount: 1, lockedCount: 0 });
  });

  it("BR-13 tracks nothing for a free account, not even on a preview", async () => {
    const { learning, calls } = service({}, [lessonId(1)]);
    const page = await learning.getLessonPage("free", "react-debutant", "composant");
    expect(page).toMatchObject({ paid: false, completedCount: null });
    expect(page.chapters[0]?.lessons[0]?.state).toBe("available");
    expect(calls.progress).toBe(0);
  });
});
