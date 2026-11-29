import { Logo } from "@learnity/ui";
import Link from "next/link";
import type { ReactNode } from "react";

import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

// Écrans d'authentification : sobres, sans la navigation complète. Le bloc auth y posera
// les formulaires de la maquette « Inscription et connexion ».
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line px-4 py-3 md:px-6 md:py-4">
        <Link href={routes.home} aria-label={fr.common.homeLabel} className="inline-flex">
          <Logo title={null} className="h-8" />
        </Link>
      </header>
      <main id="contenu" className="mx-auto w-full max-w-[560px] flex-1 px-4 md:px-6">
        {children}
      </main>
    </div>
  );
}
