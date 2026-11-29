// Données de démonstration du seed (`pnpm db:seed`). C'est le seul endroit du dépôt où une
// université, une filière ou une UE apparaît en dur : l'équipe saisit la vraie liste dans l'admin.

export const ACADEMIC_YEAR = "2026-2027";

export const seedUniversity = {
  name: "Université numérique Cheikh Hamidou Kane",
  shortName: "UNCHK",
  isDefault: true,
};

export const seedProgram = {
  name: "Informatique, Développement d'Applications (IDA)",
  slug: "ida",
};

// L1 = S1–S2, L2 = S3–S4, L3 = S5–S6. Le S6 est un projet noté sans examen : hasExam = false,
// il existe en base mais n'est jamais proposé dans les sélecteurs (inscription, profil).
export const seedSemesters = [1, 2, 3, 4, 5, 6].map((number) => ({
  number,
  level: Math.ceil(number / 2),
  label: `Semestre ${number}`,
  hasExam: number !== 6,
}));

// Une seule UE d'exemple, clairement marquée, pour que les écrans aient quelque chose à afficher.
export const seedDemoUnit = {
  semesterNumber: 5,
  code: "DEMO-S5",
  name: "[démo] UE d'exemple",
  description:
    "UE de démonstration créée par le seed. À supprimer une fois la vraie liste des UE saisie dans l'admin.",
  academicYear: ACADEMIC_YEAR,
  position: 0,
};
