// Contenu de démonstration de /dev/ui (page de développement, jamais en production).
// Les vrais écrans liront leurs textes dans src/messages et leurs données (prix, offres) en base.
export const demo = {
  meta: { title: "Design system · Learnity (dev)" },
  title: "Design system Learnity",
  intro:
    "Tokens et composants de packages/ui, tels qu'ils seront utilisés dans les écrans. Page visible en local et en preview, jamais en production.",
  sections: {
    colors: "Couleurs",
    type: "Typographie",
    shapes: "Rayons et ombres",
    buttons: "Boutons",
    form: "Formulaire",
    feedback: "Badges et alertes",
    tabs: "Onglets",
    learning: "Composants d'apprentissage",
    courses: "Couvertures de cours",
    pricing: "Offres",
    brand: "Logo et badge UNCHK",
  },
  typeSamples: [
    { token: "display-xl", text: "Le déclic qui lance ta carrière tech." },
    { token: "display-l", text: "Code mieux, pas plus." },
    { token: "h1", text: "Développement web : React" },
    { token: "h2", text: "Les hooks React" },
    { token: "h3", text: "Chapitre 3 · useEffect" },
    {
      token: "body-l",
      text: "Des cours clairs, du code à copier, des quiz corrigés et des projets concrets.",
    },
    { token: "body", text: "Un hook commence toujours par use et s'appelle en haut du composant." },
    { token: "small", text: "12 leçons · 3 h 20 · Niveau intermédiaire" },
    { token: "mono", text: "Question 04 / 20 · 01:45" },
  ],
  markedTitle: { before: "Apprends à coder, ", mark: "vraiment", after: "." },
  radius: ["sm", "md", "lg", "xl", "pill"],
  buttons: {
    primary: "Créer mon compte",
    declic: "Lancer le quiz",
    secondary: "Voir le programme",
    ghost: "Plus tard",
    disabled: "Indisponible",
    link: "Lien stylé en bouton",
    small: "Petit",
    large: "Grand",
  },
  form: {
    nameLabel: "Nom",
    namePlaceholder: "Awa Diop",
    emailLabel: "E-mail",
    emailError: "Cet e-mail est déjà utilisé. Connecte-toi ou utilise une autre adresse.",
    levelLabel: "Niveau",
    levels: ["L1", "L2", "L3"],
    submit: "S'inscrire",
  },
  badges: { declic: "Nouveau", ink: "Premium", outline: "Aperçu", success: "Terminé" },
  alerts: {
    info: {
      title: "Vérifie ta boîte mail",
      text: "On t'a envoyé un lien pour confirmer ton adresse.",
    },
    success: {
      title: "Mot de passe modifié",
      text: "Tu peux te connecter avec ton nouveau mot de passe.",
    },
    warning: {
      title: "Ton Premium se termine dans 3 jours",
      text: "Renouvelle pour garder l'accès.",
    },
    error: { title: "Connexion impossible", text: "E-mail ou mot de passe incorrect." },
  },
  tabs: [
    { id: "cours", label: "Cours", text: "Les chapitres de l'UE et leurs leçons." },
    { id: "ressources", label: "Ressources", text: "Résumé et guide complet en PDF." },
    { id: "quiz", label: "Quiz", text: "Un quiz par chapitre." },
    { id: "prepa", label: "Prépa examen", text: "Examen blanc, questions à préparer, flashcards." },
    { id: "live", label: "Séances live", text: "Planning des séances et replays." },
  ],
  code: {
    language: "JSX",
    source: `import { useState } from 'react';

function Compteur() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>
    Cliqué {count} fois
  </button>;
}`,
  },
  exercise: {
    statement: "Ajoute un bouton « Remettre à zéro » qui remet le compteur à 0.",
    hint: "Tu peux appeler setCount avec la valeur que tu veux, pas seulement count + 1.",
    solutionCode: "<button onClick={() => setCount(0)}>Remettre à zéro</button>",
  },
  courses: [
    {
      tone: "ink",
      glyph: "</>",
      glyphFont: "mono",
      label: "HTML/CSS",
      title: "HTML & CSS : construis ton premier site",
    },
    {
      tone: "paper",
      glyph: "⚛",
      glyphFont: "display",
      label: "React",
      title: "React : de zéro à ta première app",
    },
    {
      tone: "declic",
      glyph: "N",
      glyphFont: "display",
      label: "Next.js",
      title: "Next.js : un site pro et rapide",
    },
  ],
  pricing: [
    {
      name: "Gratuit",
      price: 0,
      description: "Pour découvrir les cours.",
      features: [
        "Les 3 premières leçons de chaque cours",
        "Questions sur les leçons",
        "Fiches, programmes et avis",
      ],
      action: "Créer mon compte",
    },
    {
      name: "Premium mensuel",
      price: 3500,
      period: "month",
      description: "Tous les cours, quiz et exercices corrigés, PDF et code source.",
      features: [
        "Tous les cours en entier",
        "Quiz et exercices corrigés",
        "PDF et code source",
        "XP et classements",
      ],
      action: "Choisir le mensuel",
    },
    {
      name: "Premium annuel",
      price: 29000,
      period: "year",
      description: "Soit 2 417 FCFA par mois, 12 mois pour apprendre à ton rythme.",
      features: ["Tout le Premium mensuel", "12 mois d'accès", "Un seul paiement"],
      action: "Choisir l'annuel",
      ribbon: "Le plus avantageux · −31 %",
    },
  ],
  pricingNote: "Prix de démonstration : en production, les offres sont lues en base (Plan).",
  brand: { navLabel: "Renforcement" },
} as const;
