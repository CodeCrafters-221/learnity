import type { CoverTone } from "@learnity/core";

/** Pastille de couleur d'un domaine dans l'arbre (maquette « Gestion › Catégories »), en tokens. */
export const swatchClasses: Record<CoverTone, string> = {
  declic: "bg-declic",
  ink: "bg-ink",
  highlight: "bg-surligneur",
  paper: "bg-surface-sunken",
};
