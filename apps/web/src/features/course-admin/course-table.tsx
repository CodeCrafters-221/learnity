import type { CourseListItem } from "@learnity/core";
import { formatFcfa } from "@learnity/ui";
import Link from "next/link";

import { adminCoursePath } from "@/lib/routes";
import { fr } from "@/messages/fr";

import { StatusBadge } from "./status-badge";

const t = fr.admin.courses;

const head =
  "border-b border-line px-4 py-3 text-left font-mono text-[12px] leading-none font-semibold tracking-[1px] whitespace-nowrap text-ink-muted";
const cell = "border-b border-surface-sunken px-4 py-3.5 align-middle text-[14px] leading-[1.4]";

/**
 * ADM-03 : tableau « Cours » de la maquette « Admin ». Il garde ses 760 px de large et défile
 * horizontalement sur petit écran (le conteneur défilant est dans `CourseSection`).
 */
export function CourseTable({ courses }: { courses: CourseListItem[] }) {
  return (
    <table className="w-full min-w-[760px] border-collapse">
      <thead>
        <tr>
          <th scope="col" className={head}>
            {t.columns.course}
          </th>
          <th scope="col" className={head}>
            {t.columns.domain}
          </th>
          <th scope="col" className={head}>
            {t.columns.format}
          </th>
          <th scope="col" className={head}>
            {t.columns.lessons}
          </th>
          <th scope="col" className={head}>
            {t.columns.price}
          </th>
          <th scope="col" className={head}>
            {t.columns.status}
          </th>
          <th scope="col" className={head}>
            <span className="sr-only">{t.columns.actions}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {courses.map((course) => (
          <tr key={course.id}>
            <td className={`${cell} font-semibold`}>{course.title}</td>
            <td className={cell}>
              {[course.domainName, course.categoryName].filter(Boolean).join(" · ")}
            </td>
            <td className={cell}>{t.formats[course.format]}</td>
            <td className={`${cell} font-mono`}>{course.lessonCount}</td>
            <td className={`${cell} font-mono whitespace-nowrap`}>
              {course.lifetimePrice === null ? (
                <>
                  <span aria-hidden="true">{t.noPrice}</span>
                  <span className="sr-only">{t.noPriceLabel}</span>
                </>
              ) : (
                formatFcfa(course.lifetimePrice)
              )}
            </td>
            <td className={cell}>
              <StatusBadge status={course.status} />
            </td>
            <td className={`${cell} text-right`}>
              <Link
                href={adminCoursePath(course.id)}
                aria-label={t.editLabel(course.title)}
                className="inline-flex min-h-11 items-center font-semibold text-declic-text hover:text-on-declic-soft"
              >
                {t.edit}
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
