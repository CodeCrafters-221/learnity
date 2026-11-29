import type { Metadata } from "next";
import type { ReactNode } from "react";

import { fr } from "@/messages/fr";

import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: fr.meta.title,
  description: fr.meta.description,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
