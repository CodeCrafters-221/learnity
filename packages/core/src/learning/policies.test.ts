import { describe, expect, it } from "vitest";

import { decideAccess, hasPaidAccess, isActiveEntitlement } from "./policies";
import type { Entitlement, EntitlementScope, LessonForAccess } from "./schemas";

const now = new Date("2026-12-13T10:00:00Z");
const day = 86_400_000;
const user = "user-1";
const courseId = "00000000-0000-4000-8000-000000000001";
const otherCourseId = "00000000-0000-4000-8000-000000000002";

const lesson = (overrides: Partial<LessonForAccess> = {}): LessonForAccess => ({
  lessonId: "00000000-0000-4000-8000-000000000101",
  courseId,
  courseKind: "training",
  previewRank: null,
  ...overrides,
});

const entitlement = (
  scope: EntitlementScope,
  overrides: Partial<Entitlement> = {},
): Entitlement => ({
  id: `ent-${scope}`,
  scope,
  courseId: scope === "course" ? courseId : null,
  source: scope === "course" ? "purchase" : "subscription",
  startsAt: new Date(now.getTime() - 10 * day),
  endsAt: scope === "course" ? null : new Date(now.getTime() + 20 * day),
  revokedAt: null,
  ...overrides,
});

describe("BR-01 previews of training courses", () => {
  it("opens preview rank 1 to a visitor without an account", () => {
    expect(decideAccess(null, lesson({ previewRank: 1 }), [], now)).toEqual({
      granted: true,
      reason: "preview",
    });
  });

  it("asks a visitor to log in for preview ranks 2 and 3", () => {
    for (const previewRank of [2, 3]) {
      expect(decideAccess(null, lesson({ previewRank }), [], now)).toEqual({
        granted: false,
        reason: "login_required",
      });
    }
  });

  it("opens preview ranks 1 to 3 to a free account", () => {
    for (const previewRank of [1, 2, 3]) {
      expect(decideAccess(user, lesson({ previewRank }), [], now).granted).toBe(true);
    }
  });

  it("refuses a lesson without preview to a free account with premium_required", () => {
    expect(decideAccess(user, lesson(), [], now)).toEqual({
      granted: false,
      reason: "premium_required",
    });
  });

  it("asks a visitor to log in for a lesson without preview", () => {
    expect(decideAccess(null, lesson(), [], now)).toEqual({
      granted: false,
      reason: "login_required",
    });
  });
});

describe("BR-02 paid entitlements on training courses", () => {
  it("opens every lesson with all_courses (Premium)", () => {
    expect(decideAccess(user, lesson(), [entitlement("all_courses")], now)).toEqual({
      granted: true,
      reason: "subscription",
    });
  });

  it("opens the bought course with a course entitlement", () => {
    expect(decideAccess(user, lesson(), [entitlement("course")], now)).toEqual({
      granted: true,
      reason: "purchase",
    });
  });

  it("does not open another course with a course entitlement", () => {
    const bought = entitlement("course", { courseId: otherCourseId });
    expect(decideAccess(user, lesson(), [bought], now).granted).toBe(false);
  });

  it("does not open training courses with the reinforcement scope alone", () => {
    expect(decideAccess(user, lesson(), [entitlement("reinforcement")], now)).toEqual({
      granted: false,
      reason: "premium_required",
    });
  });

  it("BR-13 reports the paid right on a preview lesson, so progress is tracked", () => {
    const access = decideAccess(
      user,
      lesson({ previewRank: 1 }),
      [entitlement("all_courses")],
      now,
    );
    expect(access).toEqual({ granted: true, reason: "subscription" });
    expect(hasPaidAccess(access)).toBe(true);
  });

  it("ignores entitlements when there is no user", () => {
    expect(decideAccess(null, lesson(), [entitlement("all_courses")], now).granted).toBe(false);
  });
});

describe("BR-02 reinforcement scope", () => {
  const unitLesson = (previewRank: number | null = null) =>
    lesson({ courseKind: "reinforcement", previewRank });

  it("opens reinforcement lessons with the reinforcement scope", () => {
    expect(decideAccess(user, unitLesson(), [entitlement("reinforcement")], now)).toEqual({
      granted: true,
      reason: "subscription",
    });
  });

  it("refuses reinforcement to Premium alone with reinforcement_required", () => {
    expect(decideAccess(user, unitLesson(), [entitlement("all_courses")], now)).toEqual({
      granted: false,
      reason: "reinforcement_required",
    });
  });

  it("never offers a free preview, even on preview rank 1", () => {
    expect(decideAccess(user, unitLesson(1), [], now)).toEqual({
      granted: false,
      reason: "reinforcement_required",
    });
    expect(decideAccess(null, unitLesson(1), [], now)).toEqual({
      granted: false,
      reason: "login_required",
    });
  });

  it("opens both universes with the bundle (all_courses + reinforcement)", () => {
    const bundle = [entitlement("all_courses"), entitlement("reinforcement")];
    expect(decideAccess(user, lesson(), bundle, now).granted).toBe(true);
    expect(decideAccess(user, unitLesson(), bundle, now).granted).toBe(true);
  });
});

describe("BR-02 entitlement period", () => {
  it("is active between startsAt and endsAt, and forever without endsAt", () => {
    expect(isActiveEntitlement(entitlement("all_courses"), now)).toBe(true);
    expect(isActiveEntitlement(entitlement("course"), now)).toBe(true);
  });

  it("stops at endsAt (the end of grace for a subscription)", () => {
    const ended = entitlement("all_courses", { endsAt: now });
    expect(isActiveEntitlement(ended, now)).toBe(false);
    expect(decideAccess(user, lesson(), [ended], now).granted).toBe(false);
  });

  it("does not start before startsAt", () => {
    const future = entitlement("all_courses", { startsAt: new Date(now.getTime() + day) });
    expect(isActiveEntitlement(future, now)).toBe(false);
  });

  it("is never active once revoked", () => {
    const revoked = entitlement("course", { revokedAt: new Date(now.getTime() - day) });
    expect(decideAccess(user, lesson(), [revoked], now).granted).toBe(false);
  });
});

describe("BR-13 paid access", () => {
  it("treats a preview as unpaid", () => {
    expect(hasPaidAccess({ granted: true, reason: "preview" })).toBe(false);
    expect(hasPaidAccess({ granted: false, reason: "premium_required" })).toBe(false);
  });

  it("treats a subscription, a purchase or an admin grant as paid", () => {
    for (const reason of ["subscription", "purchase", "admin"] as const) {
      expect(hasPaidAccess({ granted: true, reason })).toBe(true);
    }
  });
});
