import type { ReactNode } from "react";

import { requireAdmin } from "@/lib/session";

// Back-office : réservé au rôle admin, vérifié côté serveur avant tout rendu (ADM-01).
// Chaque Server Action d'administration appellera aussi requireAdmin().
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <main id="contenu" className="mx-auto w-full max-w-[1200px] px-4 md:px-6">
      {children}
    </main>
  );
}
