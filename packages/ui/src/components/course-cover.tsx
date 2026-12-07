import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";
import { Badge } from "./badge";

const coverVariants = cva("relative flex h-33 items-end overflow-hidden p-3.5", {
  variants: {
    tone: {
      ink: "bg-ink",
      paper: "bg-surface-sunken",
      declic: "bg-declic",
      highlight: "bg-surligneur",
    },
  },
  defaultVariants: { tone: "ink" },
});

// Sélecteur de variante U+FE0E : force le rendu texte d'un glyphe comme ⚛ (jamais d'emoji).
const TEXT_PRESENTATION = String.fromCharCode(0xfe0e);

const glyphColor = {
  ink: "text-declic",
  paper: "text-ink",
  declic: "text-ink",
  highlight: "text-ink",
} as const;
const badgeVariant = { ink: "declic", paper: "ink", declic: "ink", highlight: "ink" } as const;

export type CourseCoverProps = ComponentProps<"div"> &
  VariantProps<typeof coverVariants> & {
    /** Glyphe de la technologie : « </> », « { } », « ⚛ », « N », « Aa »… */
    glyph: string;
    glyphFont?: "mono" | "display";
    /** Étiquette de technologie en bas à gauche, ex. « React ». */
    label?: string;
  };

/** Couverture de cours : aplat de couleur + glyphe. Jamais de photo (charte § 6). */
export function CourseCover({
  tone,
  glyph,
  glyphFont = "mono",
  label,
  className,
  ...props
}: CourseCoverProps) {
  const resolvedTone = tone ?? "ink";
  return (
    <div data-slot="course-cover" className={cn(coverVariants({ tone }), className)} {...props}>
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-6 right-4.5 leading-none",
          glyphFont === "mono"
            ? "font-mono text-[3.75rem] font-semibold"
            : "font-display text-[5.25rem] font-bold",
          glyphColor[resolvedTone],
        )}
      >
        {glyph + TEXT_PRESENTATION}
      </span>
      {label ? <Badge variant={badgeVariant[resolvedTone]}>{label}</Badge> : null}
    </div>
  );
}
