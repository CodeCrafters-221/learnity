import { describe, expect, it } from "vitest";

import { NotFoundError } from "../shared/errors";
import type { CourseOutline } from "./lesson-page";
import type { LearningRepository, StoredLessonVideo } from "./repository";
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
        {
          id: lessonId(4),
          slug: "use-effect",
          title: "useEffect",
          type: "video",
          previewRank: null,
        },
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

const readyVideo: StoredLessonVideo = {
  providerRef: "videos/intro",
  filename: "intro.mp4",
  status: "ready",
  durationSec: 600,
};

type Options = {
  completed?: string[];
  video?: StoredLessonVideo | null;
  /** Position enregistrée de chaque leçon vidéo. */
  position?: number;
};

function service(
  entitlements: Record<string, Entitlement[]>,
  { completed = [], video = readyVideo, position = 0 }: Options = {},
) {
  const calls = {
    entitlements: [] as string[],
    content: [] as string[],
    progress: 0,
    signed: 0,
    playback: 0,
    positionReads: 0,
    saved: [] as { lessonId: string; courseId: string; positionSec: number }[],
  };
  const bySlug = new Map(
    outline.chapters.flatMap((chapter) => chapter.lessons).map((l) => [l.slug, l] as const),
  );
  const repo: LearningRepository = {
    findLessonForAccess: async (id) => (id === lesson.lessonId ? lesson : null),
    findLessonBySlugs: async (courseSlug, lessonSlug) => {
      const found = courseSlug === outline.slug ? bySlug.get(lessonSlug) : undefined;
      return found
        ? { lessonId: found.id, courseId, courseKind: "training", previewRank: found.previewRank }
        : null;
    },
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
    findLessonVideo: async () => video,
    getVideoPosition: async () => {
      calls.positionReads += 1;
      return position;
    },
    saveVideoPosition: async ({ lessonId: id, courseId: course, positionSec }) => {
      calls.saved.push({ lessonId: id, courseId: course, positionSec });
    },
  };
  const learning = createLearningService({
    repo,
    signImages: async (ids) => {
      calls.signed += 1;
      return new Map(ids.map((id) => [id, `https://stockage.test/${id}`]));
    },
    video: {
      getPlaybackUrl: async ({ providerRef }) => {
        calls.playback += 1;
        return `https://video.test/${providerRef}?sig=1`;
      },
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
    const page = await learning.getLessonPage("premium", "react-debutant", "use-effect");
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
      ["use-effect", "locked", "premium_required"],
    ]);
    expect(page.lockedCount).toBe(3);
  });

  it("shows completed lessons to a paying learner, with the course progress", async () => {
    const { learning } = service({ premium: [premium] }, { completed: [lessonId(1)] });
    const page = await learning.getLessonPage("premium", "react-debutant", "composant");
    expect(states(page)).toEqual([
      ["pourquoi", "completed", null],
      ["composant", "current", null],
      ["use-state", "available", null],
      ["use-effect", "available", null],
    ]);
    expect(page).toMatchObject({ paid: true, completedCount: 1, lockedCount: 0 });
  });

  it("BR-13 tracks nothing for a free account, not even on a preview", async () => {
    const { learning, calls } = service({}, { completed: [lessonId(1)] });
    const page = await learning.getLessonPage("free", "react-debutant", "composant");
    expect(page).toMatchObject({ paid: false, completedCount: null });
    expect(page.chapters[0]?.lessons[0]?.state).toBe("available");
    expect(calls.progress).toBe(0);
  });
});

describe("LRN-01 video player", () => {
  it("signs the video URL of an open lesson", async () => {
    const { learning } = service({});
    const page = await learning.getLessonPage(null, "react-debutant", "pourquoi");
    expect(page.video).toEqual({
      url: "https://video.test/videos/intro?sig=1",
      durationSec: 600,
      resumeAtSec: 0,
    });
  });

  it("LRN-01 never returns the video URL without access", async () => {
    const { learning, calls } = service({});
    const page = await learning.getLessonPage("free", "react-debutant", "use-effect");
    expect(page.access.granted).toBe(false);
    expect(page.video).toBeNull();
    expect(calls.playback).toBe(0);
    await expect(
      learning.refreshPlaybackUrl("free", {
        courseSlug: "react-debutant",
        lessonSlug: "use-effect",
      }),
    ).resolves.toBeNull();
    expect(calls.playback).toBe(0);
  });

  it("has no player while the video is still encoding", async () => {
    const { learning, calls } = service(
      {},
      { video: { ...readyVideo, status: "processing", durationSec: null } },
    );
    const page = await learning.getLessonPage(null, "react-debutant", "pourquoi");
    expect(page.video).toBeNull();
    expect(calls.playback).toBe(0);
  });

  it("gives a fresh URL to a learner who still has access", async () => {
    const { learning } = service({ premium: [premium] });
    await expect(
      learning.refreshPlaybackUrl("premium", {
        courseSlug: "react-debutant",
        lessonSlug: "use-effect",
      }),
    ).resolves.toBe("https://video.test/videos/intro?sig=1");
  });
});

describe("LRN-04 video position", () => {
  const ref = { courseSlug: "react-debutant", lessonSlug: "use-effect" };

  it("resumes a paying learner at the saved position", async () => {
    const { learning } = service({ premium: [premium] }, { position: 125 });
    const page = await learning.getLessonPage("premium", "react-debutant", "use-effect");
    expect(page.video?.resumeAtSec).toBe(125);
  });

  it("starts over when the saved position is at the end", async () => {
    const { learning } = service({ premium: [premium] }, { position: 595 });
    const page = await learning.getLessonPage("premium", "react-debutant", "use-effect");
    expect(page.video?.resumeAtSec).toBe(0);
  });

  it("BR-13 neither reads nor saves the position of a free account", async () => {
    const { learning, calls } = service({}, { position: 125 });
    const page = await learning.getLessonPage("free", "react-debutant", "pourquoi");
    expect(page.video?.resumeAtSec).toBe(0);
    expect(calls.positionReads).toBe(0);
    await expect(
      learning.saveVideoPosition("free", { ...ref, lessonSlug: "pourquoi", positionSec: 30 }),
    ).resolves.toBe(false);
    expect(calls.saved).toEqual([]);
  });

  it("saves the position of a paying learner, in whole seconds", async () => {
    const { learning, calls } = service({ premium: [premium] });
    await expect(
      learning.saveVideoPosition("premium", { ...ref, positionSec: 42.8 }),
    ).resolves.toBe(true);
    expect(calls.saved).toEqual([{ lessonId: lessonId(4), courseId, positionSec: 42 }]);
  });

  it("rejects a negative position and an unknown lesson", async () => {
    const { learning } = service({ premium: [premium] });
    await expect(
      learning.saveVideoPosition("premium", { ...ref, positionSec: -1 }),
    ).rejects.toThrow();
    await expect(
      learning.saveVideoPosition("premium", { ...ref, lessonSlug: "inconnue", positionSec: 1 }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
