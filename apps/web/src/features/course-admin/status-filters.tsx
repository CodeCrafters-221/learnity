import type { CourseStatusFilter } from "@learnity/core";
import { cn } from "@learnity/ui";
import Link from "next/link";

import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

const t = fr.admin.courses;

/** Valeurs de `?statut=` en français (URLs en français) ↔ filtres de core. */
export const statusParams = { brouillons: "draft", publies: "published" } as const;

const filters: { filter: CourseStatusFilter; href: string }[] = [
  { filter: "all", href: routes.adminCourses },
  { filter: "draft", href: `${routes.adminCourses}?statut=brouillons` },
  { filter: "published", href: `${routes.adminCourses}?statut=publies` },
];

/** ADM-03 : filtres « Tous / Brouillons / Publiés », en pilules (charte). */
export function StatusFilters({ active }: { active: CourseStatusFilter }) {
  return (
    <nav aria-label={t.filtersLabel}>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {filters.map(({ filter, href }) => {
          const current = filter === active;
          return (
            <li key={filter}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full border-[1.5px] px-4 text-label font-semibold no-underline",
                  current
                    ? "border-ink bg-ink text-on-ink"
                    : "border-line-strong bg-surface text-ink hover:bg-surface-sunken",
                )}
              >
                {t.filters[filter]}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
