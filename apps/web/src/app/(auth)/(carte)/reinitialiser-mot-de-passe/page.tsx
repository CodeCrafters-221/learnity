import { buttonVariants } from "@learnity/ui";
import type { Metadata } from "next";
import Link from "next/link";

import { ResetPasswordForm } from "@/features/auth/reset-password-form";
import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.auth.reset.metaTitle };

type ResetPasswordPageProps = { searchParams: Promise<{ token?: string; error?: string }> };

// Better Auth redirige ici depuis le lien de l'e-mail : ?token=… si le lien est valable, ?error=… sinon.
export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const { token, error } = await searchParams;
  if (!token || error) {
    return (
      <>
        <h1 className="text-h2">{fr.auth.reset.invalidTitle}</h1>
        <p className="m-0 text-body text-ink-muted">{fr.auth.reset.invalidText}</p>
        <Link
          href={routes.forgotPassword}
          className={buttonVariants({ variant: "primary", size: "lg" })}
        >
          {fr.auth.reset.requestNew}
        </Link>
      </>
    );
  }
  return (
    <>
      <h1 className="text-h2">{fr.auth.reset.title}</h1>
      <ResetPasswordForm token={token} />
    </>
  );
}
