import type { CoverTone } from "@learnity/core";

/** Aperçu de la couverture d'une catégorie : mêmes aplats que `CourseCover` (tokens uniquement). */
export const toneClasses: Record<CoverTone, string> = {
  ink: "bg-ink text-declic",
  paper: "border border-line bg-surface-sunken text-ink",
  declic: "bg-declic text-ink",
};
