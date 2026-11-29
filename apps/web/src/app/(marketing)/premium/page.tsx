import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.pages.premium.title };

export default function PremiumPage() {
  return <ComingSoon title={fr.pages.premium.title} intro={fr.pages.premium.intro} />;
}
