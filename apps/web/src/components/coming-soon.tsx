import { Badge } from "@learnity/ui";
import type { ReactNode } from "react";

import { fr } from "@/messages/fr";

type ComingSoonProps = {
  title: string;
  intro: string;
  children?: ReactNode;
};

/** Page provisoire : titre, phrase d'intention et badge « Bientôt ». Remplie aux sprints suivants. */
export function ComingSoon({ title, intro, children }: ComingSoonProps) {
  return (
    <section className="flex flex-col items-start gap-4 py-12 md:py-24">
      <Badge variant="declic">{fr.common.soon}</Badge>
      <h1 className="text-h1 md:text-display-l">{title}</h1>
      <p className="m-0 max-w-[60ch] text-body-l text-ink-muted">{intro}</p>
      {children}
    </section>
  );
}

/** Mention obligatoire sur toutes les pages du renforcement (REN-16). */
export function UnchkIndependenceNotice() {
  return <p className="m-0 text-small text-ink-muted">{fr.common.unchkIndependence}</p>;
}
