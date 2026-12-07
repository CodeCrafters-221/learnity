import type { CourseStatusFilter } from "@learnity/core";
import { buttonVariants } from "@learnity/ui";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { CourseTable } from "@/features/course-admin/course-table";
import { StatusFilters, statusParams } from "@/features/course-admin/status-filters";
import { routes } from "@/lib/routes";
import { core } from "@/lib/server";
import { requireAdmin } from "@/lib/session";
import { fr } from "@/messages/fr";

const t = fr.admin.courses;

export const metadata: Metadata = {
  title: t.metaTitle,
  robots: { index: false, follow: false },
};

type PageProps = { searchParams: Promise<{ statut?: string | string[] }> };

function filterFrom(statut: string | string[] | undefined): CourseStatusFilter {
  if (statut === "brouillons" || statut === "publies") return statusParams[statut];
  return "all";
}

// ADM-03 : formations de l'admin, filtrables par statut.
export default async function AdminCoursesPage({ searchParams }: PageProps) {
  const user = await requireAdmin();
  const filter = filterFrom((await searchParams).statut);
  const courses = await core.catalog.listCourses(user, filter);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-h1">{t.title}</h1>
          <p className="m-0 max-w-[60ch] text-body text-ink-muted">{t.intro}</p>
        </div>
        <Link href={routes.adminNewCourse} className={buttonVariants()}>
          <Plus aria-hidden="true" strokeWidth={2} className="size-5" />
          {t.newCourse}
        </Link>
      </header>
      <StatusFilters active={filter} />
      <section
        aria-label={t.tableLabel}
        className="overflow-hidden rounded-xl border border-line bg-surface"
      >
        <CourseTable courses={courses} filter={filter} />
      </section>
    </div>
  );
}
