// Textes par défaut des composants (français, tutoiement). Chaque composant accepte des libellés
// en props pour les cas particuliers ; on ne met jamais de texte en dur dans le JSX.
export const uiMessages = {
  codeBlock: {
    copy: "Copier",
    copied: "Copié",
    copyFailed: "Copie impossible",
    copyLabel: (language: string) => `Copier le code ${language}`,
  },
  exercise: {
    label: "Exercice",
    showHint: "Voir l'indice",
    showSolution: "Voir la correction",
  },
  pricing: {
    perMonth: "/ mois",
    perYear: "/ an",
  },
  unchk: {
    label: "UNCHK",
  },
  logo: {
    label: "Learnity",
  },
} as const;
