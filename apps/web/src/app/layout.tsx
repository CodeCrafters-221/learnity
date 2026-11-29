import type { Metadata } from "next";
import type { ReactNode } from "react";

import { fr } from "@/messages/fr";

export const metadata: Metadata = {
  title: fr.meta.title,
  description: fr.meta.description,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
