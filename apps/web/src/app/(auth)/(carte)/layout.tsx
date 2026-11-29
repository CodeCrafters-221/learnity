import { Logo } from "@learnity/ui";
import Link from "next/link";
import type { ReactNode } from "react";

import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

// Écran « Mot de passe et vérification e-mail » de la maquette : en-tête et carte centrée.
export default function CardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line px-4 py-3 md:px-6 md:py-4">
        <Link href={routes.home} aria-label={fr.common.homeLabel} className="inline-flex">
          <Logo title={null} className="h-8" />
        </Link>
      </header>
      <main id="contenu" className="flex flex-1 justify-center px-4 py-10 md:py-20">
        <div className="flex w-full max-w-[480px] flex-col gap-5 self-start rounded-xl border border-line bg-surface p-6 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
