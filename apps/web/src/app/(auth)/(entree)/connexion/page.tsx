import { Alert, AlertDescription } from "@learnity/ui";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthTabs, OrSeparator } from "@/features/auth/auth-tabs";
import { GoogleButton } from "@/features/auth/google-button";
import { SignInForm } from "@/features/auth/sign-in-form";
import { safeRedirect } from "@/lib/routes";
import { isGoogleEnabled } from "@/lib/server";
import { getCurrentUser } from "@/lib/session";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.auth.signIn.metaTitle };

type SignInPageProps = {
  searchParams: Promise<{ redirection?: string; "mot-de-passe"?: string; erreur?: string }>;
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  const redirection = safeRedirect(params.redirection);
  if (await getCurrentUser()) redirect(redirection);
  return (
    <>
      <AuthTabs current="signIn" />
      <div className="flex flex-col gap-2">
        <h1 className="text-h2">{fr.auth.signIn.title}</h1>
        <p className="m-0 text-body text-ink-muted">{fr.auth.signIn.subtitle}</p>
      </div>
      {params["mot-de-passe"] === "modifie" ? (
        <Alert variant="success">
          <AlertDescription className="text-body">
            {fr.auth.signIn.passwordChanged}
          </AlertDescription>
        </Alert>
      ) : null}
      {params.erreur === "google" ? (
        <Alert variant="error">
          <AlertDescription className="text-body">{fr.auth.signIn.googleError}</AlertDescription>
        </Alert>
      ) : null}
      {isGoogleEnabled ? (
        <>
          <GoogleButton />
          <OrSeparator />
        </>
      ) : null}
      <SignInForm redirection={redirection} />
    </>
  );
}
