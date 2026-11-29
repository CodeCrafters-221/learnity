// Fichier généré par packages/ui/scripts/generate-tokens.ts depuis docs/design/tokens.json. Ne pas modifier.
export const colorTokens = [
  {
    "name": "bg",
    "light": "#FAF8F3",
    "usage": "Fond de page « papier ». Jamais de blanc pur en fond de page."
  },
  {
    "name": "surface",
    "light": "#FFFFFF",
    "usage": "Cartes de cours, modales, champs de saisie posés sur bg."
  },
  {
    "name": "surface-sunken",
    "light": "#F1EEE6",
    "usage": "Zones en retrait : barre latérale du lecteur de cours, blocs de code, fonds de section alternés."
  },
  {
    "name": "line",
    "light": "#E4DFD4",
    "usage": "Bordures 1px des cartes et séparateurs. Décoratif uniquement (pas pour les bordures de champs)."
  },
  {
    "name": "line-strong",
    "light": "#8A8377",
    "usage": "Bordures de champs, options de quiz non sélectionnées : 3:1 minimum sur bg et surface."
  },
  {
    "name": "ink",
    "light": "#15130F",
    "usage": "Texte principal, titres, fond des boutons primaires. 17:1 sur bg."
  },
  {
    "name": "ink-muted",
    "light": "#6B655B",
    "usage": "Texte secondaire : méta des cours, légendes, placeholders. 5.4:1 sur bg."
  },
  {
    "name": "on-ink",
    "light": "#FAF8F3",
    "usage": "Texte posé sur un fond ink (bouton primaire, footer)."
  },
  {
    "name": "declic",
    "light": "#FF5B1F",
    "usage": "Orange Déclic, couleur signature : point du logo, CTA d'accent, barres de progression, focus. En aplat uniquement, jamais en texte sur fond clair (2.9:1)."
  },
  {
    "name": "on-declic",
    "light": "#15130F",
    "usage": "Texte sur un aplat declic (toujours encre, 6:1). Jamais de blanc sur orange."
  },
  {
    "name": "declic-text",
    "light": "#C2410C",
    "usage": "Orange lisible pour liens et mots mis en avant dans le texte (4.9:1 sur bg)."
  },
  {
    "name": "declic-soft",
    "light": "#FFE8DC",
    "usage": "Fond teinté orange : badges « Nouveau », bandeaux d'info, état survol d'une carte."
  },
  {
    "name": "on-declic-soft",
    "light": "#9A3412",
    "usage": "Texte sur declic-soft (6.2:1)."
  },
  {
    "name": "surligneur",
    "light": "#FFE36E",
    "usage": "Jaune surligneur : souligne un mot-clé dans un titre, marque une notion à retenir. Toujours avec texte on-surligneur."
  },
  {
    "name": "on-surligneur",
    "light": "#15130F",
    "usage": "Texte sur surligneur, dans les deux thèmes (14:1)."
  },
  {
    "name": "success",
    "light": "#15803D",
    "usage": "Bonne réponse, chapitre validé, texte et icônes (4.7:1 sur bg)."
  },
  {
    "name": "success-soft",
    "light": "#DCFCE7",
    "usage": "Fond d'une option de quiz correcte."
  },
  {
    "name": "error",
    "light": "#B91C1C",
    "usage": "Mauvaise réponse, erreurs de formulaire (6.1:1 sur bg). Toujours avec une icône."
  },
  {
    "name": "error-soft",
    "light": "#FEE2E2",
    "usage": "Fond d'une option de quiz incorrecte."
  },
  {
    "name": "warning",
    "light": "#B45309",
    "usage": "Échéance d'abonnement proche, avertissements (4.7:1 sur bg)."
  }
] as const;

export type ColorTokenName = (typeof colorTokens)[number]["name"];
