import { Alert, AlertDescription } from "@learnity/ui";

import type { FormState } from "./form-state";

/** Message général d'un formulaire (erreur ou confirmation), annoncé aux lecteurs d'écran. */
export function FormMessage({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <Alert variant={state.status === "error" ? "error" : "success"}>
      <AlertDescription className="text-body">{state.message}</AlertDescription>
    </Alert>
  );
}
