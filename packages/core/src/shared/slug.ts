/**
 * Segment d'URL lisible et en français sans accents : « Développement web » → « developpement-web ».
 * Les URL publiques sont en français (AGENTS.md) ; le slug est la partie stable de l'adresse.
 */
export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
