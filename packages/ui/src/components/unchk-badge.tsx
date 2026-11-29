import type { ComponentProps } from "react";

import { cn } from "../lib/cn";
import { uiMessages } from "../messages";

/** Badge « UNCHK » de la navigation et des pages renforcement. Seul ce badge distingue le renforcement. */
export function UnchkBadge({ className, children, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="unchk-badge"
      className={cn(
        "inline-flex items-center rounded-sm bg-ink px-1.5 py-0.5 font-sans text-overline text-on-ink uppercase",
        className,
      )}
      {...props}
    >
      {children ?? uiMessages.unchk.label}
    </span>
  );
}
