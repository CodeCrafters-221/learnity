import { describe, expect, it } from "vitest";

import { seedDemoAccounts, seedDemoUnit, seedSemesters, seedUniversity } from "./seed-data.ts";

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
    expect(seedDemoAccounts.map((a) => a.role).sort()).toEqual(["admin", "student"]);
    expect(seedDemoAccounts.find((a) => a.role === "student")?.studentSemester).toBe(5);
    expect(seedDemoAccounts.every((a) => a.email.endsWith(".test"))).toBe(true);
  });
});
