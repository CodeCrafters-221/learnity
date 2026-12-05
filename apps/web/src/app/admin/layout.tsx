import type { ReactNode } from "react";

import { AdminNav } from "@/components/admin-nav";
import { requireAdmin } from "@/lib/session";

// Back-office : réservé au rôle admin, vérifié côté serveur avant tout rendu (ADM-01).
// Chaque Server Action d'administration appelle aussi requireAdmin().
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <AdminNav />
      <main id="contenu" className="w-full max-w-[1200px] min-w-0 flex-1 px-4 py-8 md:px-8">
        {children}
      </main>
    </div>
  );
}
