import { describe, expect, it } from "vitest";

import { NotFoundError } from "../shared/errors";
import type { LearningRepository } from "./repository";
import type { Entitlement, LessonForAccess } from "./schemas";
import { createLearningService } from "./service";

const now = new Date("2026-12-13T10:00:00Z");
const lesson: LessonForAccess = {
  lessonId: "00000000-0000-4000-8000-000000000101",
  courseId: "00000000-0000-4000-8000-000000000001",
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

function service(entitlements: Record<string, Entitlement[]>) {
  const calls: string[] = [];
  const repo: LearningRepository = {
    findLessonForAccess: async (id) => (id === lesson.lessonId ? lesson : null),
    listEntitlements: async (userId) => {
      calls.push(userId);
      return entitlements[userId] ?? [];
    },
  };
  return { learning: createLearningService({ repo, now: () => now }), calls };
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
    expect(calls).toEqual([]);
  });

  it("throws NotFoundError for an unknown or unpublished lesson", async () => {
    const { learning } = service({});
    await expect(
      learning.getAccess("premium", "00000000-0000-4000-8000-000000000999"),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
