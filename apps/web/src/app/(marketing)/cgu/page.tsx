import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.pages.terms.title };

export default function TermsPage() {
  return <ComingSoon title={fr.pages.terms.title} intro={fr.pages.terms.intro} />;
}
