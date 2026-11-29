import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";
import { fr } from "@/messages/fr";

export const metadata: Metadata = {
  title: fr.pages.admin.title,
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <ComingSoon title={fr.pages.admin.title} intro={fr.pages.admin.intro} />;
}
