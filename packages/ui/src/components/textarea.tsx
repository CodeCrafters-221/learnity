import type { ComponentProps } from "react";

import { cn } from "../lib/cn";
import { fieldClasses } from "./input";

/** Zone de texte sur plusieurs lignes, mêmes bordure, focus et état d'erreur que `Input`. */
export function Textarea({ className, rows = 4, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      rows={rows}
      className={cn(fieldClasses, "resize-y py-3 leading-relaxed", className)}
      {...props}
    />
  );
}
