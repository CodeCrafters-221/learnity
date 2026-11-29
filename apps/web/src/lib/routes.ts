// URLs de l'application, en français (AGENTS.md). Un seul endroit à modifier si une URL change.
export const routes = {
  home: "/",
  formations: "/formations",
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
  dashboard: "/tableau-de-bord",
  courses: "/mes-cours",
  profile: "/profil",
  admin: "/admin",
} as const;

/** Lien actif : la page elle-même ou une de ses sous-pages (/renforcement/… pour /renforcement). */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === routes.home) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
