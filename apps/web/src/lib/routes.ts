// URLs de l'application, en français (AGENTS.md). Un seul endroit à modifier si une URL change.
export const routes = {
  home: "/",
  // CAT-05 : URL canonique du catalogue ; /formations y redirige (308, next.config.ts).
  catalog: "/cours",
  renforcement: "/renforcement",
  mySemester: "/renforcement/mon-semestre",
  premium: "/premium",
  blog: "/blog",
  about: "/a-propos",
  contact: "/contact",
  terms: "/cgu",
  privacy: "/confidentialite",
  signIn: "/connexion",
  signUp: "/inscription",
  forgotPassword: "/mot-de-passe-oublie",
  resetPassword: "/reinitialiser-mot-de-passe",
  verifyEmail: "/verifier-email",
  dashboard: "/tableau-de-bord",
  courses: "/mes-cours",
  profile: "/profil",
  admin: "/admin",
  adminCategories: "/admin/categories",
  adminCourses: "/admin/cours",
  adminNewCourse: "/admin/cours/nouveau",
  // ADM-05 : envois et lectures signés du stockage local (dev, e2e).
  storageApi: "/api/stockage",
} as const;

/**
 * Éditeur d'une formation dans l'admin (ADM-03, ADM-04). `lecon` ou `chapitre` : l'élément de la
 * structure ouvert dans le panneau central.
 */
export function adminCoursePath(
  courseId: string,
  open?: { lecon: string } | { chapitre: string },
): string {
  const path = `${routes.adminCourses}/${courseId}`;
  return open ? `${path}?${new URLSearchParams(open).toString()}` : path;
}

/** CAT-05 : `/cours`, `/cours/[domaine]` ou `/cours/[domaine]/[technologie]`. */
export function catalogPath(domain?: string, technology?: string): string {
  return [routes.catalog, domain, domain ? technology : undefined].filter(Boolean).join("/");
}

/** CAT-04 : fiche d'un cours, `/cours/[slug]` (un slug est unique entre catégories et cours). */
export function coursePath(slug: string): string {
  return `${routes.catalog}/${slug}`;
}

/** Lien actif : la page elle-même ou une de ses sous-pages (/renforcement/… pour /renforcement). */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === routes.home) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Adresse de retour après connexion, venue de l'URL (?redirection=…). On n'accepte qu'un chemin
 * interne : « //exemple.com » ou « https://… » renverraient le visiteur sur un autre site.
 */
export function safeRedirect(value: unknown, fallback: string = routes.dashboard): string {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.startsWith("/\\")
  ) {
    return fallback;
  }
  return value;
}

/** LRN-01, LRN-02 : lecteur d'une leçon, `/apprendre/[cours]/[lecon]`. */
export function lessonPath(courseSlug: string, lessonSlug: string): string {
  return `/apprendre/${courseSlug}/${lessonSlug}`;
}

/** Page de connexion (ou d'inscription) qui ramène ensuite à `returnTo`. */
export function withReturnTo(path: string, returnTo: string): string {
  return `${path}?redirection=${encodeURIComponent(returnTo)}`;
}
