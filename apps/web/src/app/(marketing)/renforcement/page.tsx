import type { Metadata } from "next";

import { ComingSoon, UnchkIndependenceNotice } from "@/components/coming-soon";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.pages.renforcement.title };

export default function RenforcementPage() {
  return (
    <ComingSoon title={fr.pages.renforcement.title} intro={fr.pages.renforcement.intro}>
      <UnchkIndependenceNotice />
    </ComingSoon>
  );
}
