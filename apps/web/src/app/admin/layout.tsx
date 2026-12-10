import type { ReactNode } from "react";

import { requireAdmin } from "@/lib/session";

// Back-office : réservé au rôle admin, vérifié côté serveur avant tout rendu (ADM-01).
// Chaque Server Action d'administration appelle aussi requireAdmin(). La mise en page dépend
// de l'écran : console avec barre latérale `(console)`, éditeur de cours plein écran `(editeur)`.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return children;
}
