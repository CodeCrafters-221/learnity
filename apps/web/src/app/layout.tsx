import type { Metadata } from "next";
import type { ReactNode } from "react";

import { fr } from "@/messages/fr";

import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: fr.meta.title, template: fr.meta.titleTemplate },
  description: fr.meta.description,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={fontVariables}>
      <body>
        {/* Premier élément tabulable : permet de sauter la navigation au clavier. */}
        <a
          href="#contenu"
          className="sr-only rounded-md bg-ink px-4 py-3 text-on-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
        >
          {fr.common.skipToContent}
        </a>
        {children}
      </body>
    </html>
  );
}
