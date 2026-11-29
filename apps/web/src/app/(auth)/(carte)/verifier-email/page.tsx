import { buttonVariants } from "@learnity/ui";
import { CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.auth.verify.metaTitle };

type VerifyEmailPageProps = { searchParams: Promise<{ error?: string }> };

// Retour du lien de vérification (AUTH-02) : Better Auth confirme l'adresse puis redirige ici.
export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  const { error } = await searchParams;
  if (error) {
    return (
      <>
        <h1 className="text-h2">{fr.auth.verify.errorTitle}</h1>
        <p className="m-0 text-body text-ink-muted">{fr.auth.verify.errorText}</p>
        <Link href={routes.signIn} className={buttonVariants({ variant: "primary", size: "lg" })}>
          {fr.auth.verify.signIn}
        </Link>
      </>
    );
  }
  return (
    <>
      <CircleCheck aria-hidden="true" strokeWidth={2} className="size-10 text-success" />
      <h1 className="text-h2">{fr.auth.verify.okTitle}</h1>
      <p className="m-0 text-body text-ink-muted">{fr.auth.verify.okText}</p>
      <Link href={routes.dashboard} className={buttonVariants({ variant: "primary", size: "lg" })}>
        {fr.auth.verify.cta}
      </Link>
    </>
  );
}
