import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";

export const buttonVariants = cva(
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

export type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /** Rend l'enfant (ex. un lien `<a>`) avec le style du bouton, sans `<button>` imbriqué. */
    asChild?: boolean;
  };

export function Button({
  className,
  variant,
  size,
  block,
  asChild = false,
  ...props
}: ButtonProps) {
  const Component = asChild ? Slot : "button";
  return (
    <Component
      data-slot="button"
      className={cn(buttonVariants({ variant, size, block }), className)}
      {...props}
    />
  );
}
