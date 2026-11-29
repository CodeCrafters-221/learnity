import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.pages.about.title };

export default function AboutPage() {
  return <ComingSoon title={fr.pages.about.title} intro={fr.pages.about.intro} />;
}
