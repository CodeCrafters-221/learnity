import { cn } from "@learnity/ui";
import type { Metadata } from "next";
import Link from "next/link";

import { CourseSection } from "@/features/course-admin/course-section";
import { routes } from "@/lib/routes";
import { core } from "@/lib/server";
import { requireAdmin } from "@/lib/session";
import { fr } from "@/messages/fr";

const t = fr.admin.dashboard;

export const metadata: Metadata = {
  title: t.metaTitle,
  robots: { index: false, follow: false },
};

const periods = { "7j": 7, "30j": 30, "12m": 365 } as const;
type Period = keyof typeof periods;

type PageProps = { searchParams: Promise<{ periode?: string | string[] }> };

/** Début de la période : hors du composant, la date du jour n'est lue qu'une fois par requête. */
function periodStart(period: Period): Date {
  return new Date(Date.now() - periods[period] * 24 * 60 * 60 * 1000);
}

const isPeriod = (value: unknown): value is Period =>
  typeof value === "string" && Object.hasOwn(periods, value);

/**
 * ADM-02 : « Indicateurs » de la maquette « Admin ». Abonnés, revenus, échéances et paiements à
 * surveiller arrivent avec la facturation (sprint 5) ; les nouveaux inscrits et les cours sont là.
 */
export default async function AdminDashboardPage({ searchParams }: PageProps) {
  const user = await requireAdmin();
  const requested = (await searchParams).periode;
  const period: Period = isPeriod(requested) ? requested : "30j";
  const since = periodStart(period);
  const [signups, courses] = await Promise.all([
    core.accounts.countNewSignups(user, since),
    core.catalog.listCourses(user, "all"),
  ]);

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="m-0 font-display text-[34px] leading-[1.1] font-bold tracking-[-1px]">
          {t.title}
        </h1>
        <nav aria-label={t.periodLabel}>
          <ul className="m-0 flex list-none gap-1.5 rounded-md bg-surface-sunken p-1">
            {(Object.keys(periods) as Period[]).map((key) => (
              <li key={key}>
                <Link
                  href={key === "30j" ? routes.admin : `${routes.admin}?periode=${key}`}
                  aria-current={key === period ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center rounded-[9px] px-3.5 text-[14px] leading-none font-semibold text-ink no-underline hover:text-ink",
                    key === period ? "bg-surface shadow-[0_1px_2px_rgba(21,19,15,.12)]" : "",
                  )}
                >
                  {t.periods[key]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <section aria-label={t.kpiLabel}>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-4">
          <div className="flex flex-col gap-2.5 rounded-[18px] border border-line bg-surface p-[22px]">
            <span className="font-mono text-[12px] leading-none font-semibold tracking-[1.5px] text-ink-muted">
              {t.newSignups}
            </span>
            <span className="font-display text-[34px] leading-none font-bold">
              {new Intl.NumberFormat("fr-FR").format(signups)}
            </span>
          </div>
        </div>
      </section>

      <CourseSection courses={courses} emptyText={fr.admin.courses.empty.all} />
    </div>
  );
}
