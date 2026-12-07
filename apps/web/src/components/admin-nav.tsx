import { Logo } from "@learnity/ui";
import { ArrowLeft, BookOpen, FolderTree, LayoutDashboard, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

import { NavLink } from "./nav-link";

const t = fr.admin.nav;

// Entrées de la maquette « Admin » : Renforcement, Quiz et offres, Paiements et
// Modération s'ajouteront avec leurs pages (aucun lien ne mène à une 404).
const items: { href: string; label: string; icon: LucideIcon; exact?: boolean }[] = [
  { href: routes.admin, label: t.dashboard, icon: LayoutDashboard, exact: true },
  { href: routes.adminCourses, label: t.courses, icon: BookOpen },
  { href: routes.adminCategories, label: t.categories, icon: FolderTree },
];

const linkClasses =
  "flex min-h-11 shrink-0 items-center gap-3 rounded-md px-3.5 text-label font-medium whitespace-nowrap text-inverse-fg no-underline hover:bg-inverse-surface";

/**
 * Navigation du back-office, fond encre comme la maquette : barre latérale à partir de 768 px,
 * bandeau défilant horizontalement en dessous.
 */
export function AdminNav() {
  return (
    <nav
      aria-label={t.label}
      className="flex shrink-0 flex-col gap-3 bg-ink px-3.5 py-4 md:sticky md:top-0 md:h-dvh md:w-64 md:py-6"
    >
      <div className="flex items-center gap-2.5 px-2.5 md:pb-4">
        <Link href={routes.home} aria-label={fr.common.homeLabel} className="flex">
          <Logo variant="negative" title={null} className="h-7" />
        </Link>
        <span className="rounded-sm bg-declic px-1.5 py-1 font-mono text-overline text-on-declic">
          {fr.admin.badge}
        </span>
      </div>
      <ul className="m-0 flex list-none gap-1.5 overflow-x-auto p-0 md:flex-col md:overflow-visible">
        {items.map(({ href, label, icon: Icon, exact }) => (
          <li key={href}>
            <NavLink
              href={href}
              exact={exact}
              className={linkClasses}
              activeClassName="bg-inverse-surface font-semibold"
            >
              <Icon aria-hidden="true" strokeWidth={2} className="size-5" />
              {label}
            </NavLink>
          </li>
        ))}
        <li className="md:mt-auto">
          <Link href={routes.home} className={linkClasses}>
            <ArrowLeft aria-hidden="true" strokeWidth={2} className="size-5" />
            {t.backToSite}
          </Link>
        </li>
      </ul>
    </nav>
  );
}
