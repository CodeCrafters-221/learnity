import { z } from "zod";

/** Choix du profil académique à l'inscription ou dans le profil (REN-01). */
export const academicSelectionSchema = z.object({
  universityId: z.uuid({ error: "Choisis ton université." }),
  programId: z.uuid({ error: "Choisis ta filière." }),
  // Année de licence : 1 = L1, 2 = L2, 3 = L3.
  level: z.coerce
    .number({ error: "Choisis ton niveau." })
    .int()
    .min(1, "Choisis ton niveau.")
    .max(3, "Choisis ton niveau."),
  semesterId: z.uuid({ error: "Choisis ton semestre." }),
});

export type AcademicSelection = z.infer<typeof academicSelectionSchema>;

export type SemesterOption = { id: string; number: number; level: number; label: string };
export type ProgramOption = { id: string; name: string; semesters: SemesterOption[] };
export type UniversityOption = {
  id: string;
  name: string;
  shortName: string;
  isDefault: boolean;
  programs: ProgramOption[];
};

/** Résumé lisible du profil, pour le tableau de bord : « UNCHK · IDA · L3 · Semestre 5 ». */
export type AcademicProfileSummary = {
  university: string;
  program: string;
  level: number;
  semester: string;
  academicYear: string;
};
