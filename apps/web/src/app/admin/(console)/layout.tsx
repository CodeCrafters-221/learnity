import type { ReactNode } from "react";

import { AdminNav } from "@/components/admin-nav";

// Écrans « Indicateurs », « Formations » et « Catégories » de la maquette : barre latérale encre.
export default function AdminConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <AdminNav />
      <main id="contenu" className="w-full max-w-[1200px] min-w-0 flex-1 px-4 py-8 md:p-8">
        {children}
      </main>
    </div>
  );
}
