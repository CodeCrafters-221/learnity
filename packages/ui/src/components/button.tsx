import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";

const buttonClasses = cva(
  [
    "inline-flex items-center justify-center gap-2 rounded-md border-[1.5px] border-transparent whitespace-nowrap",
    "cursor-pointer font-sans text-label no-underline select-none",
    // Retour immédiat à l'appui (pointer-down), sans attendre le relâchement.
    "transition-[transform,box-shadow,background-color,opacity] duration-100 ease-out",
    "disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50",
    "[&_svg]:size-5 [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        // Action principale de l'interface.
        primary: "bg-ink text-on-ink hover:opacity-90 motion-safe:active:scale-[0.98]",
        // Réservé aux actions d'apprentissage : lancer ou valider un quiz, leçon suivante.
        declic:
          "border-on-declic bg-declic text-on-declic shadow-press active:shadow-none motion-safe:active:translate-y-[3px]",
        secondary:
          "border-line-strong bg-surface text-ink hover:bg-surface-sunken motion-safe:active:scale-[0.98]",
        ghost: "bg-transparent text-ink hover:bg-surface-sunken",
      },
      size: {
        // Toutes les tailles gardent une cible d'au moins 44 px.
        sm: "min-h-11 rounded-sm px-3.5 text-small font-semibold",
        md: "min-h-12 px-5",
        lg: "min-h-13 px-6 text-body font-semibold",
      },
      block: {
        true: "w-full",
        false: "",
      },
    },
    defaultVariants: { variant: "primary", size: "md", block: false },
  },
);

type ButtonVariantProps = VariantProps<typeof buttonClasses>;

/**
 * Classes d'un bouton, fusionnées par `cn` : sans fusion, `border-transparent` de la base et la
 * bordure d'un variant (`secondary`) arrivent ensemble et la première l'emporte dans le CSS.
 */
export function buttonVariants(props?: ButtonVariantProps): string {
  return cn(buttonClasses(props));
}

export type ButtonProps = ComponentProps<"button"> & ButtonVariantProps;

/**
 * Bouton d'action. Pour un lien qui doit ressembler à un bouton, ne pas imbriquer :
 * `<a href="…" className={buttonVariants({ variant: "secondary" })}>…</a>` (ou `<Link>`).
 */
export function Button({ className, variant, size, block, ...props }: ButtonProps) {
  return (
    <button
      data-slot="button"
      className={cn(buttonVariants({ variant, size, block }), className)}
      {...props}
    />
  );
}
