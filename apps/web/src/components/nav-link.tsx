"use client";

import { cn } from "@learnity/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";

import { isActivePath } from "@/lib/routes";

type NavLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
  /** Classes ajoutées quand le lien mène à la page courante. */
  activeClassName?: string;
  /** Actif seulement sur la page elle-même, pas sur ses sous-pages (ex. /admin). */
  exact?: boolean;
};

/**
 * Lien de navigation qui sait s'il mène à la page courante (aria-current="page").
 * Les classes sont des chaînes, pas des fonctions : un Server Component ne peut pas passer
 * de fonction à un composant client.
 */
export function NavLink({ href, className, activeClassName, exact, ...props }: NavLinkProps) {
  const pathname = usePathname();
  const active = exact ? pathname === href : isActivePath(pathname, href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(className, active && activeClassName)}
      {...props}
    />
  );
}
