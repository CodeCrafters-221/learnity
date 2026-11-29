import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.pages.courses.title };

export default function CoursesPage() {
  return <ComingSoon title={fr.pages.courses.title} intro={fr.pages.courses.intro} />;
}
