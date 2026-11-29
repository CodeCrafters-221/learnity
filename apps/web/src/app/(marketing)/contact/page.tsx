import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.pages.contact.title };

export default function ContactPage() {
  return <ComingSoon title={fr.pages.contact.title} intro={fr.pages.contact.intro} />;
}
