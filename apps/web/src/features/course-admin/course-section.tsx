import type { CourseListItem } from "@learnity/core";
import { buttonVariants, cn } from "@learnity/ui";
import Link from "next/link";
import type { ReactNode } from "react";

import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

import { CourseTable } from "./course-table";

const t = fr.admin.courses;

type CourseSectionProps = {
  courses: CourseListItem[];
  emptyText: string;
  /** Filtres de statut (page « Formations ») ; absents sur « Indicateurs », comme la maquette. */
  filters?: ReactNode;
};

/** ADM-03 : bloc « Cours » de la maquette « Admin » (titre, « + Nouveau cours », tableau). */
export function CourseSection({ courses, emptyText, filters }: CourseSectionProps) {
  return (
    <section
      aria-labelledby="cours-titre"
      className="overflow-hidden rounded-[20px] border border-line bg-surface"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-4">
        <h2 id="cours-titre" className="m-0 font-display text-[22px] leading-[1.2] font-bold">
          {t.sectionTitle}
        </h2>
        <Link
          href={routes.adminNewCourse}
          className={cn(buttonVariants(), "min-h-11 px-4.5 text-[14px]")}
        >
          {t.newCourse}
        </Link>
      </div>
      {filters ? <div className="px-5 pb-4">{filters}</div> : null}
      {courses.length === 0 ? (
        <p className="m-0 px-5 pb-5 text-body text-ink-muted">{emptyText}</p>
      ) : (
        // Conteneur défilant atteignable au clavier : le tableau dépasse l'écran sous 760 px.
        <div
          role="region"
          aria-label={t.tableLabel}
          tabIndex={0}
          className="relative overflow-x-auto focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-declic"
        >
          <CourseTable courses={courses} />
        </div>
      )}
    </section>
  );
}
