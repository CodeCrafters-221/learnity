import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthTabs, OrSeparator } from "@/features/auth/auth-tabs";
import { GoogleButton } from "@/features/auth/google-button";
import { SignUpForm } from "@/features/auth/sign-up-form";
import { routes } from "@/lib/routes";
import { core, isGoogleEnabled } from "@/lib/server";
import { getCurrentUser } from "@/lib/session";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.auth.signUp.metaTitle };

export default async function SignUpPage() {
  if (await getCurrentUser()) redirect(routes.dashboard);
  // Universités, filières et semestres lus en base (S6 exclu) : rien n'est codé en dur.
  const universities = await core.academic.getSelectorOptions();
  return (
    <>
      <AuthTabs current="signUp" />
      <div className="flex flex-col gap-2">
        <h1 className="text-h2">{fr.auth.signUp.title}</h1>
        <p className="m-0 text-body text-ink-muted">{fr.auth.signUp.subtitle}</p>
      </div>
      {isGoogleEnabled ? (
        <>
          <GoogleButton />
          <OrSeparator />
        </>
      ) : null}
      <SignUpForm universities={universities} />
    </>
  );
}
