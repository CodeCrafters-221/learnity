import { describe, expect, it } from "vitest";

import {
  seedCategories,
  seedCourses,
  seedDemoAccounts,
  seedDemoUnit,
  seedSemesters,
  seedTags,
  seedUniversity,
} from "./seed-data.ts";

describe("REN-01 academic seed data", () => {
  it("creates S1 to S6 for the program", () => {
    expect(seedSemesters.map((s) => s.number)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("maps semesters to levels: L1 = S1–S2, L2 = S3–S4, L3 = S5–S6", () => {
    expect(seedSemesters.map((s) => [s.number, s.level])).toEqual([
      [1, 1],
      [2, 1],
      [3, 2],
      [4, 2],
      [5, 3],
      [6, 3],
    ]);
  });

  it("marks only S6 as having no exam, so it is never offered", () => {
    expect(seedSemesters.filter((s) => !s.hasExam).map((s) => s.number)).toEqual([6]);
  });

  it("seeds a single demo unit on S5, clearly marked", () => {
    expect(seedDemoUnit.semesterNumber).toBe(5);
    expect(seedDemoUnit.name.startsWith("[démo]")).toBe(true);
  });

  it("makes UNCHK the default university", () => {
    expect(seedUniversity).toMatchObject({ shortName: "UNCHK", isDefault: true });
  });
});

describe("AUTH-01 demo accounts", () => {
  it("seeds one admin and one UNCHK student in L3 · S5, on the reserved .test domain", () => {
    expect(seedDemoAccounts.filter((a) => a.role === "admin")).toHaveLength(1);
    expect(seedDemoAccounts.filter((a) => a.studentSemester).map((a) => a.studentSemester)).toEqual(
      [5],
    );
    expect(seedDemoAccounts.every((a) => a.email.endsWith(".test"))).toBe(true);
  });
});

describe("BR-02 demo entitlements", () => {
  it("seeds a free learner, a Premium learner and a lifetime buyer", () => {
    const students = seedDemoAccounts.filter((a) => a.role === "student");
    expect(students.map((a) => a.entitlement?.scope ?? "free").sort()).toEqual([
      "all_courses",
      "course",
      "free",
    ]);
  });

  it("buys a published course that has a lifetime price", () => {
    for (const account of seedDemoAccounts) {
      const slug = account.entitlement?.courseSlug;
      if (!slug) continue;
      const course = seedCourses.find((c) => c.slug === slug);
      expect(course).toMatchObject({ status: "published" });
      expect(course?.lifetimePrice).toBeGreaterThan(0);
    }
  });
});

describe("CAT-01 demo catalog seed data", () => {
  const categorySlugs = seedCategories.flatMap((d) => [d.slug, ...d.children.map((t) => t.slug)]);

  it("CAT-05 keeps slugs unique between categories and courses (/cours/[x] serves both)", () => {
    const slugs = [...categorySlugs, ...seedCourses.map((c) => c.slug)];
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("files every course under a seeded technology, with seeded tags", () => {
    const tagSlugs = seedTags.map((t) => t.slug);
    for (const course of seedCourses) {
      expect(categorySlugs).toContain(course.categorySlug);
      for (const tag of course.tagSlugs) expect(tagSlugs).toContain(tag);
    }
  });

  it("BR-01 uses each preview rank at most once per course, between 1 and 3", () => {
    for (const course of seedCourses) {
      const ranks = course.chapters
        .flatMap((c) => c.lessons)
        .map((l) => l.previewRank)
        .filter((rank) => rank !== null);
      expect(new Set(ranks).size).toBe(ranks.length);
      expect(ranks.every((rank) => rank >= 1 && rank <= 3)).toBe(true);
    }
  });

  it("keeps lesson slugs unique within a course", () => {
    for (const course of seedCourses) {
      const slugs = course.chapters.flatMap((c) => c.lessons.map((l) => l.slug));
      expect(new Set(slugs).size).toBe(slugs.length);
    }
  });
});
