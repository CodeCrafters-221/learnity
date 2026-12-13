import type { CatalogPage } from "@learnity/core";
import { cn } from "@learnity/ui";
import Link from "next/link";

import { catalogPath, routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

import { CatalogFilters } from "./catalog-filters";
import { CatalogSearch } from "./catalog-search";
import { catalogSearch } from "./catalog-url";
import { CourseCard } from "./course-card";
import { FiltersDisclosure } from "./filters-disclosure";

const t = fr.pages.catalog;

const pill =
  "inline-flex min-h-11 items-center rounded-full border-[1.5px] px-[18px] text-[14px] leading-none font-semibold no-underline";

/** CAT-02 : catalogue public (maquette « Catalogue des cours »), pour /cours et ses catégories. */
export function CatalogView({ page }: { page: CatalogPage }) {
  const { domain, technology, query } = page;
  const filtered =
    query.technologies.length > 0 ||
    query.levels.length > 0 ||
    query.formats.length > 0 ||
    query.preview ||
    query.recent ||
    query.q.length > 0;
  const active =
    query.technologies.length +
    query.levels.length +
    query.formats.length +
    Number(query.preview) +
    Number(query.recent);
  const count = page.courses.length;
  const status =
    count === 0
      ? filtered
        ? t.emptyFiltered
        : t.empty
      : query.q
        ? t.searchCount(count, query.q)
        : t.count(count);
  const crumbs = [
    { href: routes.home, label: t.home },
    { href: routes.catalog, label: t.formations },
    ...(domain ? [{ href: catalogPath(domain.slug), label: domain.name }] : []),
    ...(technology && domain
      ? [{ href: catalogPath(domain.slug, technology.slug), label: technology.name }]
      : []),
  ];
  // Changer de domaine garde les filtres communs (niveau, format, accès, recherche).
  const keep = catalogSearch({ ...query, technologies: [] });

  return (
    <div className="flex flex-col gap-8 pt-8 pb-24 md:pt-12">
      <div className="flex flex-col gap-2.5">
        <nav aria-label={t.breadcrumb}>
          <ol className="m-0 flex list-none flex-wrap gap-1.5 p-0 text-[14px] leading-none font-medium text-ink-muted">
            {crumbs.map((crumb, index) => {
              const last = index === crumbs.length - 1;
              return (
                <li key={crumb.href} className="flex items-center gap-1.5">
                  {last ? (
                    <span aria-current="page">{crumb.label}</span>
                  ) : (
                    <>
                      <Link
                        href={crumb.href}
                        className="inline-flex min-h-6 items-center text-ink-muted no-underline hover:text-declic-text"
                      >
                        {crumb.label}
                      </Link>
                      <span aria-hidden="true">›</span>
                    </>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
        <h1 className="m-0 font-display text-[36px] leading-[1.05] font-bold tracking-[-1.5px] md:text-[48px]">
          {technology?.name ?? domain?.name ?? t.title}
        </h1>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav aria-label={t.domains}>
          <ul className="m-0 flex list-none flex-wrap gap-2.5 p-0">
            {[{ name: t.all, slug: "" }, ...page.domains].map((item) => {
              const current = item.slug === "" ? !domain : domain?.slug === item.slug;
              return (
                <li key={item.slug || "tous"}>
                  <Link
                    href={`${catalogPath(item.slug || undefined)}${keep}`}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      pill,
                      current
                        ? "border-ink bg-ink text-on-ink hover:text-on-ink"
                        : "border-line-strong bg-surface text-ink hover:text-ink",
                    )}
                  >
                    {item.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <CatalogSearch value={query.q} />
      </div>

      <div className="flex flex-wrap items-start gap-8">
        <aside
          aria-label={t.filters}
          className="flex w-full flex-col gap-4 md:max-w-[260px] md:flex-[1_1_220px] md:gap-7"
        >
          <FiltersDisclosure active={active}>
            <CatalogFilters
              technologies={page.technologies}
              selected={query}
              showTechnologies={!technology}
            />
            <div className="flex flex-col gap-3 rounded-[16px] bg-ink p-5 text-on-ink">
              <p className="m-0 font-display text-[18px] leading-[1.25] font-semibold">
                {t.premiumTitle}
              </p>
              <p className="m-0 text-[14px] leading-normal text-inverse-muted">{t.premiumText}</p>
              <Link
                href={routes.premium}
                className="inline-flex min-h-11 items-center text-[14px] leading-none font-semibold text-inverse-accent hover:text-on-ink"
              >
                {t.premiumLink}
              </Link>
            </div>
          </FiltersDisclosure>
        </aside>

        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <p role="status" className="m-0 text-[14px] leading-none font-medium text-ink-muted">
            {status}
          </p>
          {count === 0 && filtered ? (
            <Link
              href={routes.catalog}
              className="inline-flex min-h-11 w-fit items-center font-semibold"
            >
              {t.reset}
            </Link>
          ) : null}
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-6 p-0">
            {page.courses.map((course) => (
              <li key={course.slug}>
                <CourseCard course={course} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
