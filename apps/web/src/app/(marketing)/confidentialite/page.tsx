import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.pages.privacy.title };

export default function PrivacyPage() {
  return <ComingSoon title={fr.pages.privacy.title} intro={fr.pages.privacy.intro} />;
}
