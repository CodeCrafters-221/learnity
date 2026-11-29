import type { ReactNode } from "react";

import { LearnerSidebar, LearnerTabBar } from "@/components/learner-nav";

// Espace apprenant : barre latérale sur ordinateur, barre du bas sur mobile.
// La vérification de session (rediriger un visiteur vers /connexion) arrive avec le bloc auth.
export default function LearnerLayout({ children }: { children: ReactNode }) {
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
