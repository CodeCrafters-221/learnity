import { Logo } from "@learnity/ui";
import Link from "next/link";

import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

import { learnerNavItems } from "./learner-nav-items";
import { NavLink } from "./nav-link";

/** Barre latérale de l'espace apprenant (à partir de 768 px). */
export function LearnerSidebar() {
  return (
    <nav
      aria-label={fr.learnerNav.label}
      className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-1.5 border-r border-line bg-surface px-3.5 py-6 md:flex"
    >
      <Link href={routes.home} aria-label={fr.common.homeLabel} className="mb-5 flex px-2.5">
        <Logo title={null} className="h-8" />
      </Link>
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {learnerNavItems.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <NavLink
              href={href}
              className="flex min-h-11 items-center gap-3 rounded-md px-3.5 text-label font-medium text-ink no-underline hover:bg-surface-sunken"
              activeClassName="bg-declic-soft font-semibold hover:bg-declic-soft"
            >
              <Icon aria-hidden="true" strokeWidth={2} className="size-5" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Barre du bas de l'espace apprenant (sous 768 px) : 5 onglets, point orange sous l'onglet actif. */
export function LearnerTabBar() {
  return (
    <nav
      aria-label={fr.learnerNav.mobileLabel}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <ul className="m-0 flex list-none p-0">
        {learnerNavItems.map(({ href, label, shortLabel, icon: Icon }) => (
          <li key={href} className="flex-1">
            <NavLink
              href={href}
              className="group flex min-h-14 flex-col items-center justify-center gap-1 text-overline font-semibold tracking-normal text-ink-muted no-underline"
              activeClassName="text-ink"
            >
              <Icon aria-hidden="true" strokeWidth={2} className="size-5.5" />
              {label !== shortLabel && label.startsWith(shortLabel) ? (
                // Libellé abrégé à l'écran (« Renfo »), complet pour les lecteurs d'écran (« Renforcement »).
                <>
                  <span aria-hidden="true">{shortLabel}</span>
                  <span className="sr-only">{label}</span>
                </>
              ) : (
                shortLabel
              )}
              <span
                aria-hidden="true"
                className="size-1.5 rounded-pill bg-declic opacity-0 group-aria-[current=page]:opacity-100"
              />
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
