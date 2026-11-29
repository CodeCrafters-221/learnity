import type { Metadata } from "next";

import { ComingSoon, UnchkIndependenceNotice } from "@/components/coming-soon";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.pages.mySemester.title };

export default function MySemesterPage() {
  return (
    <ComingSoon title={fr.pages.mySemester.title} intro={fr.pages.mySemester.intro}>
      <UnchkIndependenceNotice />
    </ComingSoon>
  );
}
