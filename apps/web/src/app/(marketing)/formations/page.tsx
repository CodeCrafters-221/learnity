import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.pages.formations.title };

export default function FormationsPage() {
  return <ComingSoon title={fr.pages.formations.title} intro={fr.pages.formations.intro} />;
}
