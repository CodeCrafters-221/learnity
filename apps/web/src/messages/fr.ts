// Textes de l'interface en français (tutoiement). Un fichier par langue ; jamais de texte en dur dans les composants.
export const fr = {
  meta: {
    title: "Learnity",
    titleTemplate: "%s · Learnity",
    description: "Le déclic qui lance ta carrière tech.",
  },
  common: {
    soon: "Bientôt",
    skipToContent: "Aller au contenu",
    homeLabel: "Learnity, accueil",
    unchkIndependence: "Learnity est indépendant de l'UNCHK.",
  },
  publicNav: {
    label: "Navigation principale",
    links: {
      formations: "Formations",
      renforcement: "Renforcement",
      blog: "Blog",
      premium: "Premium",
    },
    signIn: "Connexion",
    signUp: "S'inscrire",
    openMenu: "Ouvrir le menu",
    closeMenu: "Fermer le menu",
  },
  learnerNav: {
    label: "Espace apprenant",
    mobileLabel: "Navigation",
    links: {
      dashboard: "Tableau de bord",
      home: "Accueil",
      formations: "Formations",
      renforcement: "Renforcement",
      renforcementShort: "Renfo",
      courses: "Mes cours",
      profile: "Profil",
    },
  },
  footer: {
    tagline: "Apprendre ensemble. Grandir pour toujours.",
    label: "Pied de page",
    learn: {
      title: "Apprendre",
      web: "Développement web",
      mobile: "Développement mobile",
      renforcement: "Renforcement UNCHK",
    },
    company: { title: "Learnity", about: "À propos", blog: "Blog", contact: "Contact" },
    legal: { title: "Légal", terms: "CGU", privacy: "Confidentialité" },
    copyright: "© 2026 Learnity · Dakar, Sénégal",
    payments: "Paiement : Wave · Orange Money · Visa",
  },
  pages: {
    home: {
      title: "Le déclic qui lance ta carrière tech.",
      intro: "Des cours clairs, du code à copier, des quiz corrigés et des projets concrets.",
    },
    formations: {
      title: "Formations",
      intro: "Le catalogue des cours de développement web et mobile.",
    },
    renforcement: {
      title: "Renforcement UNCHK",
      intro: "Ton semestre, UE par UE : cours, ressources, quiz et préparation à l'examen.",
    },
    premium: {
      title: "Premium",
      intro: "Tous les cours, les quiz corrigés, le code source et les PDF.",
    },
    blog: { title: "Blog", intro: "Des tutoriels tech pour avancer pas à pas." },
    about: { title: "À propos", intro: "Qui sommes-nous et pourquoi Learnity." },
    contact: { title: "Contact", intro: "Une question ? Écris-nous." },
    terms: {
      title: "Conditions générales d'utilisation",
      intro: "Les règles d'utilisation de Learnity.",
    },
    privacy: {
      title: "Confidentialité",
      intro: "Comment Learnity protège tes données personnelles.",
    },
    signIn: { title: "Connexion", intro: "Retrouve tes cours là où tu les as laissés." },
    signUp: { title: "Inscription", intro: "Crée ton compte gratuit en une minute." },
    dashboard: {
      title: "Tableau de bord",
      intro: "Reprends ton cours, suis ta progression et ton semestre.",
    },
    courses: { title: "Mes cours", intro: "Tes cours en cours, terminés, achetés et favoris." },
    profile: { title: "Profil", intro: "Ton objectif, ton niveau et ton profil académique." },
    mySemester: { title: "Mon semestre", intro: "Les UE de ton semestre, avec ta progression." },
    admin: { title: "Administration", intro: "Indicateurs, cours, apprenants et renforcement." },
    notFound: {
      title: "Page introuvable",
      intro: "Cette page n'existe pas, ou plus. Vérifie l'adresse ou repars de l'accueil.",
      back: "Retour à l'accueil",
    },
  },
} as const;
