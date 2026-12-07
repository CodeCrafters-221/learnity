import { Logo } from "@learnity/ui";
import Link from "next/link";

import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

import { NavLink } from "./nav-link";

const t = fr.admin.nav;

// Entrées de la maquette « Admin », sans icône comme elle. Renforcement, Quiz et questions,
// Apprenants, Offres, Paiements et Modération s'ajouteront avec leurs pages (aucun lien vers une 404).
const items: { href: string; label: string; exact?: boolean }[] = [
  { href: routes.admin, label: t.dashboard, exact: true },
  { href: routes.adminCourses, label: t.courses },
  { href: routes.adminCategories, label: t.categories },
];

const linkClasses =
  "flex min-h-11 shrink-0 items-center rounded-[10px] px-3.5 text-[15px] leading-none font-medium whitespace-nowrap text-inverse-fg no-underline hover:bg-inverse-surface hover:text-inverse-fg";

/**
 * Navigation du back-office, fond encre comme la maquette : barre latérale à partir de 768 px,
 * bandeau défilant horizontalement en dessous.
 */
export function AdminNav() {
  return (
    <nav
      aria-label={t.label}
      className="flex shrink-0 flex-col gap-1.5 bg-ink px-3.5 py-4 md:sticky md:top-0 md:h-dvh md:w-[260px] md:py-6"
    >
      <div className="flex items-center gap-2.5 px-2.5 pb-2 md:pb-5.5">
        <Link href={routes.home} aria-label={fr.common.homeLabel} className="flex">
          <Logo variant="negative" title={null} className="h-7" />
        </Link>
        <span className="rounded-[5px] bg-declic px-1.5 py-1 font-mono text-[11px] leading-none font-semibold tracking-[1px] text-on-declic">
          {fr.admin.badge}
        </span>
      </div>
      <ul className="m-0 flex list-none gap-1.5 overflow-x-auto p-0 md:flex-1 md:flex-col md:overflow-visible">
        {items.map(({ href, label, exact }) => (
          <li key={href}>
            <NavLink
              href={href}
              exact={exact}
              className={linkClasses}
              activeClassName="bg-inverse-surface font-semibold"
            >
              {label}
            </NavLink>
          </li>
        ))}
        <li className="md:mt-auto">
          <Link href={routes.home} className={linkClasses}>
            {t.backToSite}
          </Link>
        </li>
      </ul>
    </nav>
  );
}
