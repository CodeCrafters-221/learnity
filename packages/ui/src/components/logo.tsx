import type { ComponentProps } from "react";

import { cn } from "../lib/cn";
import { uiMessages } from "../messages";
import { WORDMARK_PATH } from "./logo-paths";

export type LogoProps = Omit<ComponentProps<"svg">, "children" | "viewBox"> & {
  /** `color` sur fond clair (bg, surface) ; `negative` sur fond encre. */
  variant?: "color" | "negative";
  /** `horizontal` : symbole + logotype ; `symbol` : symbole seul (favicon, petits espaces). */
  type?: "horizontal" | "symbol";
  /** Nom accessible. Passer `null` si le logo est décoratif (ex. à côté du mot « Learnity »). */
  title?: string | null;
};

// Reproduit docs/design/logo/ : learnity-logo-couleur / -negatif et learnity-symbole-encre.
// Les couleurs passent par les tokens (encre, papier, déclic), identiques à celles des SVG.
export function Logo({
  variant = "color",
  type = "horizontal",
  title = uiMessages.logo.label,
  className,
  ...props
}: LogoProps) {
  const negative = variant === "negative";
  const square = negative ? "fill-bg" : "fill-ink";
  const stroke = negative ? "stroke-ink" : "stroke-bg";
  const letters = negative ? "fill-bg" : "fill-ink";
  const width = type === "horizontal" ? 253 : 64;

  return (
    <svg
      data-slot="logo"
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${width} 64`}
      role={title ? "img" : undefined}
      aria-label={title ?? undefined}
      aria-hidden={title ? undefined : true}
      className={cn(type === "horizontal" ? "h-8 w-auto" : "size-8", className)}
      {...props}
    >
      <rect width="64" height="64" rx="16" className={square} />
      <path
        d="M20 14 V44 H33 L45.5 25"
        fill="none"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={stroke}
      />
      <circle cx="48" cy="15.5" r="5" className="fill-declic" />
      {type === "horizontal" ? (
        <g transform="translate(78 45) scale(0.0255)">
          <path d={WORDMARK_PATH} className={letters} />
          <circle cx="4774.2" cy="-1364" r="158" className="fill-declic" />
        </g>
      ) : null}
    </svg>
  );
}
