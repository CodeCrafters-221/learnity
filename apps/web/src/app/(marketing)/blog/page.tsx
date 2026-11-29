import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.pages.blog.title };

export default function BlogPage() {
  return <ComingSoon title={fr.pages.blog.title} intro={fr.pages.blog.intro} />;
}
