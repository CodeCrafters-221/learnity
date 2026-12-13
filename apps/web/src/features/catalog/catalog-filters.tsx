"use client";

import type { CatalogCategory, CatalogFormat } from "@learnity/core";
import { usePathname, useRouter } from "next/navigation";
import { useTransition, type FormEvent } from "react";

import { fr } from "@/messages/fr";

import {
  catalogFormatList,
  catalogLevels,
  catalogSearch,
  formatParam,
  levelParam,
  type CatalogFilterState,
} from "./catalog-url";

const t = fr.pages.catalog;
export const CATALOG_FORM_ID = "catalogue-filtres";

/** État des filtres lu dans le formulaire (cases cochées et recherche). */
function stateFromForm(form: HTMLFormElement): CatalogFilterState {
  const data = new FormData(form);
  const values = (name: string) => data.getAll(name).map(String);
  return {
    technologies: values("techno"),
    levels: catalogLevels.filter((level) => values("niveau").includes(levelParam(level))),
    formats: catalogFormatList.filter((format) => values("format").includes(formatParam(format))),
    preview: values("apercu").includes("1"),
    recent: values("nouveau").includes("1"),
    q: String(data.get("q") ?? "").trim(),
  };
}

/**
 * Le formulaire des filtres est un vrai GET (fonctionne sans JavaScript, bouton « Appliquer »).
 * Avec JavaScript, chaque case met l'URL à jour aussitôt, sans recharger ni remonter la page.
 */
export function useCatalogNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  function go(form: HTMLFormElement, mode: "push" | "replace") {
    const href = `${pathname}${catalogSearch(stateFromForm(form))}`;
    startTransition(() => router[mode](href, { scroll: false }));
  }
  return { pending, go };
}

type CatalogFiltersProps = {
  technologies: CatalogCategory[];
  selected: CatalogFilterState;
  /** Sur une page de technologie, la technologie vient du chemin : pas de cases. */
  showTechnologies: boolean;
};

export function CatalogFilters({ technologies, selected, showTechnologies }: CatalogFiltersProps) {
  const { go } = useCatalogNavigation();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    go(event.currentTarget, "push");
  }

  return (
    <form
      id={CATALOG_FORM_ID}
      method="get"
      aria-label={t.filters}
      onSubmit={onSubmit}
      onChange={(event) => {
        if (event.target instanceof HTMLInputElement && event.target.type === "checkbox") {
          go(event.currentTarget, "replace");
        }
      }}
      className="flex flex-col gap-7"
    >
      {showTechnologies && technologies.length > 0 ? (
        <Group legend={t.technology}>
          {technologies.map((technology) => (
            <Check
              key={technology.slug}
              name="techno"
              value={technology.slug}
              label={technology.name}
              checked={selected.technologies.includes(technology.slug)}
            />
          ))}
        </Group>
      ) : null}
      <Group legend={t.level}>
        {catalogLevels.map((level) => (
          <Check
            key={level}
            name="niveau"
            value={levelParam(level)}
            label={t.levels[level]}
            checked={selected.levels.includes(level)}
          />
        ))}
      </Group>
      <Group legend={t.format}>
        {catalogFormatList.map((format: CatalogFormat) => (
          <Check
            key={format}
            name="format"
            value={formatParam(format)}
            label={t.formats[format]}
            checked={selected.formats.includes(format)}
          />
        ))}
      </Group>
      <Group legend={t.access}>
        <Check name="apercu" value="1" label={t.preview} checked={selected.preview} />
        <Check name="nouveau" value="1" label={t.recent} checked={selected.recent} />
      </Group>
      <noscript>
        <button
          type="submit"
          className="min-h-11 rounded-[12px] bg-ink px-4 text-[15px] font-semibold text-on-ink"
        >
          {t.apply}
        </button>
      </noscript>
    </form>
  );
}

function Group({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
      <legend className="mb-2.5 p-0 font-mono text-[13px] leading-none font-semibold tracking-[1.5px] text-ink-muted">
        {legend}
      </legend>
      {children}
    </fieldset>
  );
}

function Check({
  name,
  value,
  label,
  checked,
}: {
  name: string;
  value: string;
  label: string;
  checked: boolean;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px] leading-[1.3] text-ink">
      {/* `key` sur la valeur de l'URL : un retour arrière remet la case dans son état. */}
      <input
        key={String(checked)}
        type="checkbox"
        name={name}
        value={value}
        defaultChecked={checked}
        className="size-[18px] accent-ink"
      />
      {label}
    </label>
  );
}
