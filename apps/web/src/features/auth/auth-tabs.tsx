import { cn } from "@learnity/ui";
import Link from "next/link";

import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

/** Onglets « Créer un compte / Se connecter » de la maquette : deux pages, donc deux liens. */
export function AuthTabs({ current }: { current: "signUp" | "signIn" }) {
  const tabs = [
    { key: "signUp", href: routes.signUp, label: fr.auth.tabs.signUp },
    { key: "signIn", href: routes.signIn, label: fr.auth.tabs.signIn },
  ] as const;
  return (
    <nav
      aria-label={fr.auth.tabs.label}
      className="flex gap-1.5 rounded-md bg-surface-sunken p-1.5"
    >
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          aria-current={tab.key === current ? "page" : undefined}
          className={cn(
            "flex min-h-11 flex-1 items-center justify-center rounded-sm text-label text-ink no-underline",
            tab.key === current ? "bg-surface shadow-card" : "text-ink-muted hover:text-ink",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

/** Séparateur « ou avec ton e-mail ». */
export function OrSeparator() {
  return (
    <div className="flex items-center gap-3 text-small text-ink-muted">
      <span aria-hidden="true" className="h-px flex-1 bg-line" />
      {fr.auth.or}
      <span aria-hidden="true" className="h-px flex-1 bg-line" />
    </div>
  );
}
