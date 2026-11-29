import { ValidationError } from "../shared/errors";
import type { AcademicRepository, SemesterRow } from "./repository";
import type { AcademicProfileSummary, AcademicSelection, UniversityOption } from "./schemas";

// Seuls les semestres avec examen sont proposés : le S6 d'IDA (projet noté) n'apparaît jamais.
const isOffered = (semester: SemesterRow) => semester.hasExam;

export type AcademicService = ReturnType<typeof createAcademicService>;

export function createAcademicService(
  repo: AcademicRepository,
  deps: { academicYear: () => string } = { academicYear: () => currentAcademicYear() },
) {
  return {
    /**
     * Options des sélecteurs (inscription, profil) : universités › filières › semestres proposés.
     * Tout vient de la base ; aucune université ni filière n'est codée en dur.
     */
    async getSelectorOptions(): Promise<UniversityOption[]> {
      const [universities, programs, semesters] = await Promise.all([
        repo.listUniversities(),
        repo.listPrograms(),
        repo.listSemesters(),
      ]);
      return (
        universities
          .map((university) => ({
            ...university,
            programs: programs
              .filter((program) => program.universityId === university.id)
              .map((program) => ({
                id: program.id,
                name: program.name,
                semesters: semesters
                  .filter((semester) => semester.programId === program.id && isOffered(semester))
                  .map(({ id, number, level, label }) => ({ id, number, level, label })),
              }))
              .filter((program) => program.semesters.length > 0),
          }))
          .filter((university) => university.programs.length > 0)
          // Université par défaut en premier (UNCHK en V1).
          .sort((a, b) => Number(b.isDefault) - Number(a.isDefault))
      );
    },

    /** Vérifie qu'un choix est cohérent avec le référentiel. Lève ValidationError sinon. */
    async validateSelection(selection: AcademicSelection): Promise<void> {
      const [programs, semesters] = await Promise.all([repo.listPrograms(), repo.listSemesters()]);
      const program = programs.find((p) => p.id === selection.programId);
      if (!program || program.universityId !== selection.universityId) {
        throw new ValidationError("Cette filière n'existe pas dans cette université.", "programId");
      }
      const semester = semesters.find((s) => s.id === selection.semesterId);
      if (!semester || semester.programId !== program.id) {
        throw new ValidationError("Ce semestre n'existe pas dans cette filière.", "semesterId");
      }
      if (!isOffered(semester)) {
        throw new ValidationError(
          "Ce semestre n'a pas d'examen : le renforcement ne le couvre pas.",
          "semesterId",
        );
      }
      if (semester.level !== selection.level) {
        throw new ValidationError(
          `Le ${semester.label.toLowerCase()} ne correspond pas au niveau L${selection.level}.`,
          "semesterId",
        );
      }
    },

    /** Crée le profil académique. Le choix doit avoir été validé avec validateSelection. */
    async createProfile(userId: string, selection: AcademicSelection): Promise<void> {
      await repo.insertProfile({
        userId,
        universityId: selection.universityId,
        programId: selection.programId,
        semesterId: selection.semesterId,
        academicYear: deps.academicYear(),
      });
    },

    getProfileSummary(userId: string): Promise<AcademicProfileSummary | null> {
      return repo.findProfileSummary(userId);
    },
  };
}

/** Année académique en cours, d'octobre à septembre : « 2026-2027 » à partir d'octobre 2026. */
export function currentAcademicYear(date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const start = date.getUTCMonth() >= 9 ? year : year - 1;
  return `${start}-${start + 1}`;
}
