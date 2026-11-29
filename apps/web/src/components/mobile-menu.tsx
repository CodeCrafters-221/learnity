"use client";

import { buttonVariants, cn, UnchkBadge } from "@learnity/ui";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";

import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

import { NavLink } from "./nav-link";
import { publicNavItems } from "./public-nav-items";

/** Menu de la navigation publique sous 1024 px : bouton 44 px, panneau ancré sous l'en-tête. */
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  function close(returnFocus: boolean) {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape" && open) close(true);
  }

  // Un clic sur un lien du panneau mène ailleurs : on referme le menu.
  function onPanelClick(event: MouseEvent) {
    if (event.target instanceof Element && event.target.closest("a")) close(false);
  }

  return (
    <div className="lg:hidden" onKeyDown={onKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? fr.publicNav.closeMenu : fr.publicNav.openMenu}
        onClick={() => setOpen((value) => !value)}
        className="flex size-11 cursor-pointer items-center justify-center rounded-md border-[1.5px] border-line bg-surface text-ink"
      >
        {open ? (
          <X aria-hidden="true" strokeWidth={2} className="size-5" />
        ) : (
          <Menu aria-hidden="true" strokeWidth={2} className="size-5" />
        )}
      </button>
      {/* Panneau toujours dans le DOM pour pouvoir l'animer ; invisible (donc hors tabulation) quand il est fermé. */}
      <div
        id={panelId}
        onClick={onPanelClick}
        className={cn(
          "absolute inset-x-0 top-full z-40 border-b border-line bg-bg px-4 pt-2 pb-6 shadow-card",
          "origin-top transition-[opacity,transform,visibility] duration-200 ease-out",
          open ? "visible opacity-100" : "invisible opacity-0 motion-safe:-translate-y-2",
        )}
      >
        <ul className="m-0 flex list-none flex-col p-0">
          {publicNavItems.map((item) => (
            <li key={item.href}>
              <NavLink
                href={item.href}
                className="flex min-h-12 items-center gap-2 rounded-md px-3 text-body font-medium text-ink no-underline hover:bg-surface-sunken"
                activeClassName="bg-declic-soft font-semibold"
              >
                {item.label}
                {item.unchk ? <UnchkBadge /> : null}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
          <Link
            href={routes.signIn}
            className={buttonVariants({ variant: "secondary", size: "lg", block: true })}
          >
            {fr.publicNav.signIn}
          </Link>
          <Link
            href={routes.signUp}
            className={buttonVariants({ variant: "primary", size: "lg", block: true })}
          >
            {fr.publicNav.signUp}
          </Link>
        </div>
      </div>
    </div>
  );
}
