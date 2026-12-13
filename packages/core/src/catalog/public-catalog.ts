// CAT-02, CAT-03 : catalogue public des formations. Les filtres viennent de l'URL : ce schéma
// les borne avant toute requête (valeurs inconnues ignorées, jamais d'erreur pour le visiteur).
import { z } from "zod";

import { courseLevels, type CourseFormat, type CourseLevel, type CoverTone } from "./schemas";

/** Format demandé : un cours « mixte » répond aux deux. */
export const catalogFormats = ["video", "text"] as const;
export type CatalogFormat = (typeof catalogFormats)[number];

/** « Nouveautés » : cours publiés depuis moins de 30 jours (décision du 13/12). */
export const NEW_COURSE_DAYS = 30;
export const MAX_SEARCH_CHARS = 100;

/** Garde les valeurs connues d'une liste venue de l'URL, sans doublon. */
function knownValues<const T extends readonly string[]>(values: T) {
  return z
    .array(z.string())
    .default([])
    .transform((items) => [...new Set(items.filter((item) => values.includes(item)))])
    .pipe(z.array(z.enum(values)));
}

export const catalogQuerySchema = z.object({
  /** Domaine et technologie donnés par le chemin (/cours/[domaine]/[technologie]). */
  domainSlug: z.string().max(120).optional(),
  technologySlug: z.string().max(120).optional(),
  /** Technologies cochées (slugs) ; les slugs inconnus ne renvoient simplement rien. */
  technologies: z
    .array(z.string().max(120))
    .max(30)
    .default([])
    .transform((items) => [...new Set(items)]),
  levels: knownValues(courseLevels),
  formats: knownValues(catalogFormats),
  preview: z.boolean().default(false),
  recent: z.boolean().default(false),
  q: z
    .string()
    .default("")
    .transform((value) => value.trim().replace(/\s+/g, " ").slice(0, MAX_SEARCH_CHARS)),
});
export type CatalogQueryInput = z.input<typeof catalogQuerySchema>;
export type CatalogQuery = z.output<typeof catalogQuerySchema>;

export type CatalogCategory = { name: string; slug: string };

/** Carte de cours du catalogue (sans date : le résultat est mis en cache en JSON). */
export type CatalogCard = {
  slug: string;
  title: string;
  domainName: string;
  technologyName: string;
  level: CourseLevel;
  format: CourseFormat;
  lessonCount: number;
  /** Leçons en aperçu (rangs 1 à 3) : « 3 leçons gratuites ». */
  freeLessonCount: number;
  tone: CoverTone;
  glyph: string;
  /** Brouillon annoncé : carte « Bientôt disponible », non cliquable. */
  comingSoon: boolean;
};

export type CatalogPage = {
  domains: CatalogCategory[];
  domain: CatalogCategory | null;
  technology: CatalogCategory | null;
  /** Technologies proposées en filtre : celles du domaine ouvert qui ont au moins un cours. */
  technologies: CatalogCategory[];
  query: CatalogQuery;
  courses: CatalogCard[];
};

/** Ce que le chemin désigne : un domaine, une technologie (avec son domaine) ou rien. */
export type CatalogPath =
  | { kind: "domain"; domain: CatalogCategory }
  | { kind: "technology"; domain: CatalogCategory; technology: CatalogCategory }
  | { kind: "none" };
