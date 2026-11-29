import type { ReactNode } from "react";

import { LearnerSidebar, LearnerTabBar } from "@/components/learner-nav";
import { requireUser } from "@/lib/session";

// Espace apprenant : barre latérale sur ordinateur, barre du bas sur mobile.
// Réservé aux comptes connectés : un visiteur est envoyé vers /connexion.
export default async function LearnerLayout({ children }: { children: ReactNode }) {
  await requireUser();
  return (
    <div className="flex min-h-dvh">
      <LearnerSidebar />
      {/* pb-24 : le contenu ne passe jamais sous la barre du bas sur mobile. */}
      <main id="contenu" className="min-w-0 flex-1 px-4 pb-24 md:px-10 md:pb-0">
        {children}
      </main>
      <LearnerTabBar />
    </div>
  );
}
