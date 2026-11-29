import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";
import { fr } from "@/messages/fr";

export const metadata: Metadata = {
  title: { absolute: `${fr.meta.title} · ${fr.meta.description}` },
};

// Page d'accueil provisoire : la vraie (WEB-01) arrive au sprint 6.
export default function HomePage() {
  return <ComingSoon title={fr.pages.home.title} intro={fr.pages.home.intro} />;
}
