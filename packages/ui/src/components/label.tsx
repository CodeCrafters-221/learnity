import type { ComponentProps } from "react";

import { cn } from "../lib/cn";

/** Libellé de champ : toujours relié à son champ par `htmlFor`. */
export function Label({ className, ...props }: ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn("text-small font-semibold text-ink", className)}
      {...props}
    />
  );
}
