import type { ReactNode } from "react";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

// Pages publiques (SEO) : en-tête avec la navigation de la maquette, pied de page encre.
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="contenu" className="mx-auto w-full max-w-[1200px] flex-1 px-4 md:px-6">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
