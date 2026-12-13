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
    entitlement: null,
  },
  {
    email: "etudiant@learnity.test",
    name: "Étudiant Démo",
    role: "student",
    goal: "studies",
    // Profil académique : UNCHK › IDA › L3 › S5. Plan gratuit : aperçus seulement.
    studentSemester: 5,
    entitlement: null,
  },
  {
    // Droit `all_courses` d'un an, en attendant le paiement (sprint 5).
    email: "premium@learnity.test",
    name: "Premium Démo",
    role: "student",
    goal: "career_change",
    studentSemester: null,
    entitlement: { scope: "all_courses", courseSlug: null },
  },
  {
    // Achat à vie d'un seul cours.
    email: "acheteur@learnity.test",
    name: "Acheteur Démo",
    role: "student",
    goal: "freelance",
    studentSemester: null,
    entitlement: { scope: "course", courseSlug: "react-debutant" },
  },
] as const;

/** Marque des droits créés par le seed (`entitlements.sourceRef`) : remplacés à chaque seed. */
export const SEED_ENTITLEMENT_REF = "seed";

// Catalogue de démonstration (CAT-01, CAT-04) : de quoi remplir le catalogue, la fiche cours et
// l'admin pendant le développement. Les vrais cours sont saisis par l'équipe dans l'admin.
export const seedCategories = [
  {
    name: "Développement web",
    slug: "developpement-web",
    tone: "ink",
    glyph: "</>",
    position: 0,
    children: [
      { name: "HTML et CSS", slug: "html-css", tone: "paper", glyph: "<>", position: 0 },
      { name: "JavaScript", slug: "javascript", tone: "declic", glyph: "{ }", position: 1 },
      { name: "React", slug: "react", tone: "ink", glyph: "⚛", position: 2 },
    ],
  },
  {
    name: "Développement mobile",
    slug: "developpement-mobile",
    tone: "declic",
    glyph: "[ ]",
    position: 1,
    children: [{ name: "Flutter", slug: "flutter", tone: "paper", glyph: "F", position: 0 }],
  },
] as const;

export const seedTags = [
  { name: "HTML", slug: "html" },
  { name: "CSS", slug: "css" },
  { name: "JavaScript", slug: "javascript" },
  { name: "React", slug: "react" },
  { name: "Dart", slug: "dart" },
] as const;

type SeedLesson = {
  title: string;
  slug: string;
  type: "video" | "text";
  previewRank: number | null;
  durationSec: number;
};

const textDocument = (heading: string, paragraph: string) => ({
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: heading }] },
    { type: "paragraph", content: [{ type: "text", text: paragraph }] },
  ],
});

// Leçon de démo complète (LRN-02), en aperçu pour un compte gratuit : gras, surligneur, code
// coloré, encadré « À retenir ».
const richDemoContent = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Un " },
        { type: "text", text: "composant", marks: [{ type: "bold" }] },
        {
          type: "text",
          text: " est une fonction qui renvoie un morceau d'interface. Tu l'écris une fois, puis tu le ",
        },
        { type: "text", text: "réutilises", marks: [{ type: "bold" }] },
        { type: "text", text: " partout." },
      ],
    },
    {
      type: "codeBlock",
      attrs: { language: "jsx" },
      content: [
        {
          type: "text",
          text: 'function Bonjour({ prenom }) {\n  // Le JSX ressemble à du HTML\n  return <h1>Bonjour {prenom} !</h1>;\n}\n\nexport default function App() {\n  return <Bonjour prenom="Awa" />;\n}',
        },
      ],
    },
    {
      type: "callout",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Le nom d'un composant commence toujours par une " },
            { type: "text", text: "majuscule", marks: [{ type: "highlight" }] },
            { type: "text", text: " : sinon React le prend pour une balise HTML." },
          ],
        },
      ],
    },
  ],
};

export const seedTextContent = (lesson: SeedLesson) =>
  lesson.slug === "premier-composant"
    ? richDemoContent
    : textDocument(lesson.title, "Contenu de démonstration créé par le seed.");

export const seedCourses: {
  slug: string;
  title: string;
  summary: string;
  categorySlug: string;
  tagSlugs: string[];
  format: "video" | "text" | "mixed";
  level: "beginner" | "intermediate" | "advanced";
  objectives: string[];
  prerequisites: string[];
  estimatedMinutes: number;
  status: "draft" | "published";
  lifetimePrice: number | null;
  chapters: { title: string; lessons: SeedLesson[] }[];
}[] = [
  {
    slug: "html-css-premiers-pas",
    title: "HTML et CSS : tes premiers pas",
    summary: "Construis et mets en forme ta première page web, de zéro.",
    categorySlug: "html-css",
    tagSlugs: ["html", "css"],
    format: "mixed",
    level: "beginner",
    objectives: [
      "Structurer une page avec les bonnes balises HTML",
      "Mettre en forme une page avec CSS",
      "Publier ta page en ligne",
    ],
    prerequisites: ["Savoir utiliser un navigateur web"],
    estimatedMinutes: 180,
    status: "published",
    lifetimePrice: 9_900,
    chapters: [
      {
        title: "Découvrir le web",
        lessons: [
          {
            title: "Comment fonctionne une page web",
            slug: "comment-fonctionne-une-page-web",
            type: "video",
            previewRank: 1,
            durationSec: 420,
          },
          {
            title: "Installer ton éditeur de code",
            slug: "installer-ton-editeur",
            type: "text",
            previewRank: 2,
            durationSec: 300,
          },
        ],
      },
      {
        title: "Structurer avec HTML",
        lessons: [
          {
            title: "Titres, paragraphes et liens",
            slug: "titres-paragraphes-liens",
            type: "video",
            previewRank: 3,
            durationSec: 600,
          },
          {
            title: "Images et listes",
            slug: "images-et-listes",
            type: "text",
            previewRank: null,
            durationSec: 480,
          },
        ],
      },
      {
        title: "Mettre en forme avec CSS",
        lessons: [
          {
            title: "Sélecteurs et couleurs",
            slug: "selecteurs-et-couleurs",
            type: "video",
            previewRank: null,
            durationSec: 720,
          },
          {
            title: "Mise en page avec Flexbox",
            slug: "flexbox",
            type: "text",
            previewRank: null,
            durationSec: 900,
          },
        ],
      },
    ],
  },
  {
    slug: "react-debutant",
    title: "React pour débutants",
    summary: "Crée des interfaces modernes avec des composants réutilisables.",
    categorySlug: "react",
    tagSlugs: ["javascript", "react"],
    format: "video",
    level: "intermediate",
    objectives: ["Créer des composants", "Gérer l'état avec les hooks", "Appeler une API"],
    prerequisites: ["Bases de JavaScript", "HTML et CSS"],
    estimatedMinutes: 240,
    status: "published",
    lifetimePrice: 14_900,
    chapters: [
      {
        title: "Les composants",
        lessons: [
          {
            title: "Pourquoi React ?",
            slug: "pourquoi-react",
            type: "video",
            previewRank: 1,
            durationSec: 360,
          },
          {
            title: "Ton premier composant",
            slug: "premier-composant",
            type: "video",
            previewRank: 2,
            durationSec: 540,
          },
        ],
      },
      {
        title: "L'état et les hooks",
        lessons: [
          {
            title: "useState",
            slug: "use-state",
            type: "video",
            previewRank: null,
            durationSec: 660,
          },
          {
            title: "useEffect",
            slug: "use-effect",
            type: "video",
            previewRank: null,
            durationSec: 720,
          },
        ],
      },
    ],
  },
  {
    slug: "flutter-premiere-app",
    title: "Flutter : ta première application mobile",
    summary: "Crée une application Android et iOS avec un seul code.",
    categorySlug: "flutter",
    tagSlugs: ["dart"],
    format: "video",
    level: "beginner",
    objectives: ["Installer Flutter", "Construire des écrans avec les widgets"],
    prerequisites: ["Notions de programmation"],
    estimatedMinutes: 90,
    // Brouillon incomplet : montre la liste de vérification avant publication dans l'admin.
    status: "draft",
    lifetimePrice: null,
    chapters: [
      {
        title: "Installer Flutter",
        lessons: [
          {
            title: "Installer le SDK",
            slug: "installer-le-sdk",
            type: "video",
            previewRank: null,
            durationSec: 0,
          },
        ],
      },
    ],
  },
];
