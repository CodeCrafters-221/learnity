import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.pages.signUp.title };

// Remplacée par le formulaire d'inscription au bloc auth (AUTH-01, REN-01).
export default function SignUpPage() {
  return <ComingSoon title={fr.pages.signUp.title} intro={fr.pages.signUp.intro} />;
}
