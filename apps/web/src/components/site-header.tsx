import { buttonVariants, Logo, UnchkBadge } from "@learnity/ui";
import Link from "next/link";

import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

import { MobileMenu } from "./mobile-menu";
import { NavLink } from "./nav-link";
import { publicNavItems } from "./public-nav-items";

export function SiteHeader() {
  return (
    <header className="relative border-b border-line bg-bg">
      <nav
        aria-label={fr.publicNav.label}
        className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-3 md:px-6 md:py-4"
      >
        <Link href={routes.home} aria-label={fr.common.homeLabel} className="flex shrink-0">
          <Logo title={null} className="h-8 md:h-9" />
        </Link>

        <ul className="m-0 hidden list-none items-center gap-7 p-0 lg:flex">
          {publicNavItems.map((item) => (
            <li key={item.href}>
              <NavLink
                href={item.href}
                className="inline-flex min-h-11 items-center gap-1.5 px-1 text-label font-medium text-ink no-underline hover:text-declic-text"
                activeClassName="font-semibold underline decoration-declic decoration-2 underline-offset-8"
              >
                {item.label}
                {item.unchk ? <UnchkBadge /> : null}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-3 lg:flex">
          <Link href={routes.signIn} className={buttonVariants({ variant: "ghost" })}>
            {fr.publicNav.signIn}
          </Link>
          <Link href={routes.signUp} className={buttonVariants({ variant: "primary" })}>
            {fr.publicNav.signUp}
          </Link>
        </div>

        <MobileMenu />
      </nav>
    </header>
  );
}
