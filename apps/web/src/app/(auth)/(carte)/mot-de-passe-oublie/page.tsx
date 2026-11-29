import type { Metadata } from "next";
import Link from "next/link";

import { ForgotPasswordForm } from "@/features/auth/forgot-password-form";
import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.auth.forgot.metaTitle };

export default function ForgotPasswordPage() {
  return (
    <>
      <ForgotPasswordForm />
      <Link href={routes.signIn} className="self-start text-small font-semibold text-declic-text">
        {fr.auth.forgot.back}
      </Link>
    </>
  );
}
