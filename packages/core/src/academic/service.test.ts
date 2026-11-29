import { describe, expect, it } from "vitest";

import { ValidationError } from "../shared/errors";
import type { AcademicRepository, NewAcademicProfile, SemesterRow } from "./repository";
import { createAcademicService, currentAcademicYear } from "./service";

// Référentiel en mémoire, à l'image du seed : UNCHK › IDA › S1–S6 (S6 sans examen),
// plus une autre université pour vérifier qu'on ne mélange pas les filières.
const ids = {
  unchk: "00000000-0000-4000-8000-000000000001",
  other: "00000000-0000-4000-8000-000000000002",
  ida: "00000000-0000-4000-8000-000000000011",
  otherProgram: "00000000-0000-4000-8000-000000000012",
  semester: (n: number) => `00000000-0000-4000-8000-0000000001${String(n).padStart(2, "0")}`,
  otherS1: "00000000-0000-4000-8000-000000000201",
};

function memoryRepo() {
  const semesters: SemesterRow[] = [1, 2, 3, 4, 5, 6].map((number) => ({
    id: ids.semester(number),
    programId: ids.ida,
    number,
    level: Math.ceil(number / 2),
    label: `Semestre ${number}`,
    hasExam: number !== 6,
  }));
  semesters.push({
    id: ids.otherS1,
    programId: ids.otherProgram,
    number: 1,
    level: 1,
    label: "Semestre 1",
    hasExam: true,
  });
  const profiles: NewAcademicProfile[] = [];
  const repo: AcademicRepository = {
    listUniversities: async () => [
      { id: ids.other, name: "Autre université", shortName: "AU", isDefault: false },
      {
        id: ids.unchk,
        name: "Université numérique Cheikh Hamidou Kane",
        shortName: "UNCHK",
        isDefault: true,
      },
    ],
    listPrograms: async () => [
      { id: ids.ida, universityId: ids.unchk, name: "IDA" },
      { id: ids.otherProgram, universityId: ids.other, name: "Autre filière" },
    ],
    listSemesters: async () => semesters,
    insertProfile: async (profile) => {
      profiles.push(profile);
    },
    findProfileSummary: async () => null,
  };
  return { repo, profiles };
}

const service = (repo: AcademicRepository) =>
  createAcademicService(repo, { academicYear: () => "2026-2027" });
const l3s5 = { universityId: ids.unchk, programId: ids.ida, level: 3, semesterId: ids.semester(5) };

describe("REN-01 academic selectors", () => {
  it("lists the default university first", async () => {
    const options = await service(memoryRepo().repo).getSelectorOptions();
    expect(options[0]?.shortName).toBe("UNCHK");
  });

  it("never offers S6 (no exam)", async () => {
    const options = await service(memoryRepo().repo).getSelectorOptions();
    const ida = options[0]?.programs[0];
    expect(ida?.semesters.map((s) => s.number)).toEqual([1, 2, 3, 4, 5]);
  });

  it("keeps each semester's level so the selector can filter L1 = S1–S2, L2 = S3–S4, L3 = S5", async () => {
    const options = await service(memoryRepo().repo).getSelectorOptions();
    const byLevel = (level: number) =>
      options[0]?.programs[0]?.semesters.filter((s) => s.level === level).map((s) => s.number);
    expect(byLevel(1)).toEqual([1, 2]);
    expect(byLevel(2)).toEqual([3, 4]);
    expect(byLevel(3)).toEqual([5]);
  });
});

describe("REN-01 academic profile validation", () => {
  it("accepts UNCHK · IDA · L3 · S5", async () => {
    await expect(service(memoryRepo().repo).validateSelection(l3s5)).resolves.toBeUndefined();
  });

  it("refuses a semester that does not match the level", async () => {
    const error = await service(memoryRepo().repo)
      .validateSelection({ ...l3s5, level: 1 })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ValidationError);
    expect(error).toMatchObject({ field: "semesterId" });
  });

  it("refuses S6, even with the matching level", async () => {
    const error = await service(memoryRepo().repo)
      .validateSelection({ ...l3s5, semesterId: ids.semester(6) })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ValidationError);
    expect(error).toMatchObject({ message: expect.stringMatching(/pas d'examen/) });
  });

  it("refuses a program from another university", async () => {
    await expect(
      service(memoryRepo().repo).validateSelection({ ...l3s5, programId: ids.otherProgram }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("refuses a semester from another program", async () => {
    await expect(
      service(memoryRepo().repo).validateSelection({ ...l3s5, level: 1, semesterId: ids.otherS1 }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("creates the profile with the current academic year", async () => {
    const { repo, profiles } = memoryRepo();
    await service(repo).createProfile("user-1", l3s5);
    expect(profiles).toEqual([
      {
        userId: "user-1",
        universityId: ids.unchk,
        programId: ids.ida,
        semesterId: ids.semester(5),
        academicYear: "2026-2027",
      },
    ]);
  });
});

describe("currentAcademicYear", () => {
  it("switches year in October", () => {
    expect(currentAcademicYear(new Date("2026-09-30T12:00:00Z"))).toBe("2025-2026");
    expect(currentAcademicYear(new Date("2026-10-01T12:00:00Z"))).toBe("2026-2027");
  });
});
