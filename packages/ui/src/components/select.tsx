import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";
import { fieldClasses } from "./input";

/**
 * Liste déroulante native, stylée aux couleurs de Learnity.
 * Native plutôt que Radix : clavier, lecteurs d'écran et sélecteur mobile du système gratuits,
 * fonctionne sans JavaScript et s'envoie tel quel dans un FormData de Server Action.
 */
export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <div className="relative w-full">
      <select
        data-slot="select"
        className={cn(fieldClasses, "cursor-pointer appearance-none pr-11", className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        strokeWidth={2}
        className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 text-ink-muted"
      />
    </div>
  );
}
