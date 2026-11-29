import { Bricolage_Grotesque, Inter, JetBrains_Mono } from "next/font/google";

// Polices de la charte, servies par Next.js depuis notre domaine (pas d'appel à Google côté visiteur).
// Chaque police expose une variable lue par les tokens (--font-display, --font-sans, --font-mono).
export const displayFont = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
  variable: "--font-display-next",
});

export const sansFont = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans-next",
});

export const monoFont = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600"],
  display: "swap",
  variable: "--font-mono-next",
});

export const fontVariables = [displayFont.variable, sansFont.variable, monoFont.variable].join(" ");
