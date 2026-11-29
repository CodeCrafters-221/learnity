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

// Comptes de démonstration, pour les branches Neon de dev et de preview uniquement (le seed
// refuse la production). Domaine .test : réservé, aucun e-mail ne peut y partir.
// Mot de passe commun : SEED_DEMO_PASSWORD s'il est défini, sinon celui-ci.
export const DEFAULT_DEMO_PASSWORD = "learnity-demo-2026";

export const seedDemoAccounts = [
  {
    email: "admin@learnity.test",
    name: "Admin Démo",
    role: "admin",
    goal: null,
    studentSemester: null,
  },
  {
    email: "etudiant@learnity.test",
    name: "Étudiant Démo",
    role: "student",
    goal: "studies",
    // Profil académique : UNCHK › IDA › L3 › S5.
    studentSemester: 5,
  },
] as const;
