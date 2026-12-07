import type { CourseListItem, CourseStatusFilter } from "@learnity/core";
import { formatFcfa } from "@learnity/ui";
import { Pencil } from "lucide-react";
import Link from "next/link";

import { adminCoursePath } from "@/lib/routes";
import { fr } from "@/messages/fr";

import { StatusBadge } from "./status-badge";

const t = fr.admin.courses;

type CourseTableProps = { courses: CourseListItem[]; filter: CourseStatusFilter };

/**
 * ADM-03 : liste des formations. Sous 1024 px (barre latérale comprise), seules les colonnes Cours et Actions restent ;
 * le statut, la catégorie et le nombre de leçons passent sous le titre.
 */
export function CourseTable({ courses, filter }: CourseTableProps) {
  if (courses.length === 0) {
    return <p className="m-0 p-6 text-body text-ink-muted">{t.empty[filter]}</p>;
  }
  const head = "px-4 py-3 text-left text-small font-semibold text-ink-muted";
  const cell = "px-4 py-3 align-middle";
  return (
    <table className="w-full border-collapse">
      <caption className="sr-only">{t.tableLabel}</caption>
      <thead>
        <tr className="border-b border-line">
          <th scope="col" className={`${head} w-full`}>
            {t.columns.course}
          </th>
          <th scope="col" className={`${head} hidden whitespace-nowrap xl:table-cell`}>
            {t.columns.format}
          </th>
          <th scope="col" className={`${head} hidden whitespace-nowrap lg:table-cell`}>
            {t.columns.lessons}
          </th>
          <th scope="col" className={`${head} hidden whitespace-nowrap lg:table-cell`}>
            {t.columns.price}
          </th>
          <th scope="col" className={`${head} hidden whitespace-nowrap lg:table-cell`}>
            {t.columns.status}
          </th>
          <th scope="col" className={`${head} text-right`}>
            <span className="sr-only">{t.columns.actions}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {courses.map((course) => {
          const category = [course.domainName, course.categoryName].filter(Boolean).join(" › ");
          return (
            <tr key={course.id} className="border-b border-line last:border-b-0">
              <td className={cell}>
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="text-body font-semibold break-words">{course.title}</span>
                  <span className="text-small text-ink-muted">{category}</span>
                  <span className="flex flex-wrap items-center gap-2 text-small text-ink-muted lg:hidden">
                    <StatusBadge status={course.status} />
                    {t.lessonCount(course.lessonCount)}
                  </span>
                </div>
              </td>
              <td className={`${cell} hidden text-body whitespace-nowrap xl:table-cell`}>
                {t.formats[course.format]}
              </td>
              <td className={`${cell} hidden font-mono text-body lg:table-cell`}>
                {course.lessonCount}
              </td>
              <td className={`${cell} hidden text-body whitespace-nowrap lg:table-cell`}>
                {course.lifetimePrice === null ? (
                  <span className="text-ink-muted">{t.noPrice}</span>
                ) : (
                  <span className="font-mono">{formatFcfa(course.lifetimePrice)}</span>
                )}
              </td>
              <td className={`${cell} hidden whitespace-nowrap lg:table-cell`}>
                <StatusBadge status={course.status} />
              </td>
              <td className={`${cell} text-right`}>
                <Link
                  href={adminCoursePath(course.id)}
                  aria-label={t.editLabel(course.title)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-label font-semibold text-ink no-underline hover:bg-surface-sunken"
                >
                  <Pencil aria-hidden="true" strokeWidth={2} className="size-4" />
                  <span className="hidden sm:inline">{t.edit}</span>
                </Link>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
