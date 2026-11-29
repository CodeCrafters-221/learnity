import { academicProfiles, asc, eq, programs, semesters, universities } from "@learnity/db";

import type { Database } from "../shared/database.repository";
import type { AcademicProfileSummary } from "./schemas";

export type SemesterRow = {
  id: string;
  programId: string;
  number: number;
  level: number;
  label: string;
  hasExam: boolean;
};
export type ProgramRow = { id: string; universityId: string; name: string };
export type UniversityRow = { id: string; name: string; shortName: string; isDefault: boolean };

export type NewAcademicProfile = {
  userId: string;
  universityId: string;
  programId: string;
  semesterId: string;
  academicYear: string;
};

export type AcademicRepository = {
  listUniversities(): Promise<UniversityRow[]>;
  listPrograms(): Promise<ProgramRow[]>;
  listSemesters(): Promise<SemesterRow[]>;
  insertProfile(profile: NewAcademicProfile): Promise<void>;
  findProfileSummary(userId: string): Promise<AcademicProfileSummary | null>;
};

// Seul fichier du module qui parle à la base (AGENTS.md, règle 3).
export function createAcademicRepository(db: Database): AcademicRepository {
  return {
    listUniversities: () =>
      db
        .select({
          id: universities.id,
          name: universities.name,
          shortName: universities.shortName,
          isDefault: universities.isDefault,
        })
        .from(universities)
        .orderBy(asc(universities.name)),

    listPrograms: () =>
      db
        .select({ id: programs.id, universityId: programs.universityId, name: programs.name })
        .from(programs)
        .orderBy(asc(programs.name)),

    listSemesters: () =>
      db
        .select({
          id: semesters.id,
          programId: semesters.programId,
          number: semesters.number,
          level: semesters.level,
          label: semesters.label,
          hasExam: semesters.hasExam,
        })
        .from(semesters)
        .orderBy(asc(semesters.number)),

    async insertProfile(profile) {
      await db.insert(academicProfiles).values(profile);
    },

    async findProfileSummary(userId) {
      const [row] = await db
        .select({
          university: universities.shortName,
          program: programs.name,
          level: semesters.level,
          semester: semesters.label,
          academicYear: academicProfiles.academicYear,
        })
        .from(academicProfiles)
        .innerJoin(universities, eq(universities.id, academicProfiles.universityId))
        .innerJoin(programs, eq(programs.id, academicProfiles.programId))
        .innerJoin(semesters, eq(semesters.id, academicProfiles.semesterId))
        .where(eq(academicProfiles.userId, userId));
      return row ?? null;
    },
  };
}
