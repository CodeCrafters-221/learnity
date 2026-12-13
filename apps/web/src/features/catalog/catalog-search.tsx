"use client";

import { fr } from "@/messages/fr";

import { CATALOG_FORM_ID } from "./catalog-filters";

const t = fr.pages.catalog;

/**
 * CAT-03 : champ de recherche de la maquette. Il appartient au formulaire des filtres
 * (attribut `form`) : Entrée lance la recherche en gardant les filtres cochés.
 */
export function CatalogSearch({ value }: { value: string }) {
  return (
    <label className="flex min-h-12 flex-[0_1_360px] items-center gap-2.5 rounded-[12px] border-[1.5px] border-line-strong bg-surface px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-declic">
      <svg
        aria-hidden="true"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className="shrink-0 text-ink-muted"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <span className="sr-only">{t.searchLabel}</span>
      <input
        key={value}
        type="search"
        name="q"
        form={CATALOG_FORM_ID}
        defaultValue={value}
        maxLength={100}
        enterKeyHint="search"
        placeholder={t.searchPlaceholder}
        className="w-full min-w-0 border-0 bg-transparent text-[15px] leading-none text-ink outline-none placeholder:text-ink-muted"
      />
    </label>
  );
}
