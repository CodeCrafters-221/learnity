import { Label } from "@learnity/ui";
import { CircleAlert } from "lucide-react";
import type { ReactElement, ReactNode } from "react";
import { cloneElement } from "react";

type FieldProps = {
  id: string;
  label: ReactNode;
  error?: string;
  hint?: string;
  /** Le champ (Input, Select…). Il reçoit id, aria-invalid et aria-describedby. */
  children: ReactElement<{ id?: string; "aria-invalid"?: boolean; "aria-describedby"?: string }>;
};

/** Libellé + champ + aide + erreur. L'erreur est toujours un texte avec une icône, jamais la couleur seule. */
export function Field({ id, label, error, hint, children }: FieldProps) {
  const hintId = hint ? `${id}-aide` : undefined;
  const errorId = error ? `${id}-erreur` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {cloneElement(children, {
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
      })}
      {hint ? (
        <p id={hintId} className="m-0 text-small text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="m-0 flex items-start gap-1.5 text-small text-error">
          <CircleAlert aria-hidden="true" strokeWidth={2} className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
