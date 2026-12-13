"use client";

import { cn } from "@learnity/ui";
import { useId, useState, type ReactNode } from "react";

import { fr } from "@/messages/fr";

const t = fr.pages.catalog;

/**
 * Mobile d'abord : sous 768 px, les filtres se replient derrière « Filtres » pour que les cours
 * restent en haut de l'écran. Au-delà, ils sont toujours affichés (colonne de la maquette).
 */
export function FiltersDisclosure({ active, children }: { active: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex min-h-11 w-fit items-center gap-2 rounded-[12px] border-[1.5px] border-line-strong bg-surface px-4 text-[15px] leading-none font-semibold text-ink md:hidden"
      >
        {active > 0 ? t.filtersActive(active) : t.filters}
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          className={cn("transition-transform motion-reduce:transition-none", open && "rotate-180")}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div id={id} className={cn("flex-col gap-7", open ? "flex" : "hidden md:flex")}>
        {children}
      </div>
    </>
  );
}
