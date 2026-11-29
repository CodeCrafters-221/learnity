import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.pages.dashboard.title };

export default function DashboardPage() {
  return <ComingSoon title={fr.pages.dashboard.title} intro={fr.pages.dashboard.intro} />;
}
