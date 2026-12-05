"use client";

import { Button, type ButtonProps } from "@learnity/ui";
import { useFormStatus } from "react-dom";

type SubmitButtonProps = Omit<ButtonProps, "type"> & { pendingLabel: string };

/** Bouton d'envoi : désactivé et libellé « … » pendant l'envoi, pour éviter les doubles clics. */
export function SubmitButton({ children, pendingLabel, ...props }: SubmitButtonProps) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" block disabled={pending} aria-disabled={pending} {...props}>
      {pending ? pendingLabel : children}
    </Button>
  );
}
