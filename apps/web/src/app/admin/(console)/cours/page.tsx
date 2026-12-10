import type { CourseStatusFilter } from "@learnity/core";
import type { Metadata } from "next";

import { CourseSection } from "@/features/course-admin/course-section";
import { StatusFilters, statusParams } from "@/features/course-admin/status-filters";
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

// ADM-03 : formations de l'admin, filtrables par statut. Même bloc « Cours » que les Indicateurs.
export default async function AdminCoursesPage({ searchParams }: PageProps) {
  const user = await requireAdmin();
  const filter = filterFrom((await searchParams).statut);
  const courses = await core.catalog.listCourses(user, filter);

  return (
    <div className="flex flex-col gap-7">
      <h1 className="m-0 font-display text-[34px] leading-[1.1] font-bold tracking-[-1px]">
        {t.title}
      </h1>
      <CourseSection
        courses={courses}
        emptyText={t.empty[filter]}
        filters={<StatusFilters active={filter} />}
      />
    </div>
  );
}
