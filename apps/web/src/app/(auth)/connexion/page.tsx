import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.pages.signIn.title };

// Remplacée par le formulaire de connexion au bloc auth (AUTH-03).
export default function SignInPage() {
  return <ComingSoon title={fr.pages.signIn.title} intro={fr.pages.signIn.intro} />;
}
