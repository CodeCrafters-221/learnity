"use client";

import { Alert, AlertDescription, AlertTitle, Button } from "@learnity/ui";
import { useActionState } from "react";

import { resendVerificationAction, signOutAction } from "@/actions/auth";
import { fr } from "@/messages/fr";

import { initialFormState } from "./form-state";
import { SubmitButton } from "./submit-button";

/** AUTH-02 : bandeau « Confirme ton e-mail » avec renvoi du lien. */
export function VerifyEmailBanner({ email }: { email: string }) {
  const [state, formAction] = useActionState(resendVerificationAction, initialFormState);
  return (
    <Alert variant={state.status === "error" ? "error" : "info"}>
      <AlertTitle>{fr.auth.dashboard.verifyTitle}</AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-3">
        <span>{state.message ?? fr.auth.dashboard.verifyText(email)}</span>
        {state.status !== "success" ? (
          <form action={formAction}>
            <Button type="submit" variant="secondary" size="sm">
              {fr.auth.dashboard.resend}
            </Button>
          </form>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <SubmitButton variant="ghost" size="md" block={false} pendingLabel={fr.auth.signOut}>
        {fr.auth.signOut}
      </SubmitButton>
    </form>
  );
}
