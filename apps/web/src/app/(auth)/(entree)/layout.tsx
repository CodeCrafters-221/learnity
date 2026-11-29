import { Logo } from "@learnity/ui";
import { Check } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

// Écran « Inscription et connexion » de la maquette : panneau encre (ordinateur) + formulaire.
export default function EntryLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      {/* Sur ordinateur, le panneau reste à la hauteur de la fenêtre pendant que l'on remplit le formulaire. */}
      <aside className="relative flex flex-col justify-between gap-10 overflow-hidden bg-ink px-6 py-6 text-on-ink lg:sticky lg:top-0 lg:h-dvh lg:w-[42%] lg:max-w-[560px] lg:self-start lg:px-12 lg:py-12">
        <Link
          href={routes.home}
          aria-label={fr.common.homeLabel}
          className="inline-flex self-start"
        >
          <Logo variant="negative" title={null} className="h-8 lg:h-9" />
        </Link>
        <div className="hidden flex-col gap-6 lg:flex">
          <p className="m-0 font-display text-h1 text-on-ink">
            {fr.auth.aside.title}
            <span className="text-declic">.</span>
          </p>
          <ul className="m-0 flex list-none flex-col gap-3 p-0 text-body-l text-inverse-fg">
            {fr.auth.aside.perks.map((perk) => (
              <li key={perk} className="flex items-center gap-3">
                <Check aria-hidden="true" strokeWidth={2} className="size-5 shrink-0 text-declic" />
                {perk}
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <main
        id="contenu"
        className="flex flex-1 justify-center px-4 py-8 md:px-6 lg:items-center lg:py-12"
      >
        <div className="flex w-full max-w-[480px] flex-col gap-6">{children}</div>
      </main>
    </div>
  );
}
