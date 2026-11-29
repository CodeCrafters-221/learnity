import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// tailwind-merge doit connaître nos tailles de texte : sans ça, `text-h1` (taille) serait pris
// pour une couleur et `cn("text-ink", "text-h1")` supprimerait la couleur.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        "display-xl",
        "display-l",
        "h1",
        "h2",
        "h3",
        "body-l",
        "body",
        "label",
        "small",
        "overline",
        "mono",
      ],
      radius: ["sm", "md", "lg", "xl", "pill"],
      shadow: ["card", "press"],
    },
  },
});

/** Fusionne des classes Tailwind ; la dernière gagne en cas de conflit. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
