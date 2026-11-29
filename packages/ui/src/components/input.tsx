import type { ComponentProps } from "react";

import { cn } from "../lib/cn";

export const fieldClasses = [
  "w-full min-h-12.5 rounded-md border-[1.5px] border-line-strong bg-surface px-3.5 text-body text-ink",
  "placeholder:text-ink-muted",
  "focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-declic",
  // Erreur : bordure rouge, et le message d'erreur (texte + icône) est relié par aria-describedby.
  "aria-invalid:border-error",
  "disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-ink-muted",
];

export function Input({ className, type = "text", ...props }: ComponentProps<"input">) {
  return <input data-slot="input" type={type} className={cn(fieldClasses, className)} {...props} />;
}
