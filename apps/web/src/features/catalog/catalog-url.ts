// CAT-02 : les filtres du catalogue vivent dans l'URL, en français (?niveau=debutant&format=video…).
// Ce fichier traduit l'URL en requête pour core, et l'inverse. Pur : utilisable côté client.
import type { CatalogFormat, CatalogQueryInput } from "@learnity/core";

type CourseLevel = "beginner" | "intermediate" | "advanced";

const levelParams: Record<CourseLevel, string> = {
  beginner: "debutant",
  intermediate: "intermediaire",
  advanced: "avance",
};
const formatParams: Record<CatalogFormat, string> = { video: "video", text: "texte" };

export const catalogLevels = Object.keys(levelParams) as CourseLevel[];
export const catalogFormatList = Object.keys(formatParams) as CatalogFormat[];

/** Paramètres de recherche tels que Next les donne à une page. */
export type SearchParams = Record<string, string | string[] | undefined>;

function all(params: SearchParams, key: string): string[] {
  const value = params[key];
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

function keysOf<K extends string>(map: Record<K, string>, values: string[]): K[] {
  return (Object.keys(map) as K[]).filter((key) => values.includes(map[key]));
}

/** URL → requête pour core (core borne et nettoie de nouveau). */
export function catalogQueryFromParams(params: SearchParams): CatalogQueryInput {
  return {
    technologies: all(params, "techno").slice(0, 30),
    levels: keysOf(levelParams, all(params, "niveau")),
    formats: keysOf(formatParams, all(params, "format")),
    preview: all(params, "apercu").includes("1"),
    recent: all(params, "nouveau").includes("1"),
    q: all(params, "q")[0] ?? "",
  };
}

export type CatalogFilterState = {
  technologies: string[];
  levels: CourseLevel[];
  formats: CatalogFormat[];
  preview: boolean;
  recent: boolean;
  q: string;
};

/** Requête → chaîne de recherche (« ?niveau=debutant… », ou vide). Ordre stable, pour le cache. */
export function catalogSearch(state: CatalogFilterState): string {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  for (const slug of state.technologies) params.append("techno", slug);
  for (const level of catalogLevels)
    if (state.levels.includes(level)) params.append("niveau", levelParams[level]);
  for (const format of catalogFormatList)
    if (state.formats.includes(format)) params.append("format", formatParams[format]);
  if (state.preview) params.set("apercu", "1");
  if (state.recent) params.set("nouveau", "1");
  const search = params.toString();
  return search ? `?${search}` : "";
}

export function levelParam(level: CourseLevel): string {
  return levelParams[level];
}

export function formatParam(format: CatalogFormat): string {
  return formatParams[format];
}
