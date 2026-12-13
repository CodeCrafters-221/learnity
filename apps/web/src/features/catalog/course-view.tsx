import type { CoursePage } from "@learnity/core";
import { buttonVariants, cn, formatFcfa } from "@learnity/ui";
import Link from "next/link";

import { catalogPath, lessonPath, routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

import { CourseProgram } from "./course-program";
import { courseDuration } from "./format";

const t = fr.pages.course;
const levels = fr.pages.catalog.levels;
const formats = fr.pages.catalog.courseFormats;

const coverTone = {
  ink: "bg-ink text-declic",
  paper: "bg-surface-sunken text-ink",
  declic: "bg-declic text-ink",
  highlight: "bg-surligneur text-ink",
} as const;
const TEXT_PRESENTATION = String.fromCharCode(0xfe0e);

function Check() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mt-px flex-none text-success"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

/** CAT-04 : fiche cours (maquette « Fiche cours »). */
export function CourseView({ course }: { course: CoursePage }) {
  const lessonCount = course.chapters.reduce((sum, chapter) => sum + chapter.lessons.length, 0);
  const crumbs = [
    { href: routes.catalog, label: t.breadcrumbRoot },
    ...(course.domain
      ? [{ href: catalogPath(course.domain.slug), label: course.domain.name }]
      : []),
    ...(course.domain && course.technology
      ? [
          {
            href: catalogPath(course.domain.slug, course.technology.slug),
            label: course.technology.name,
          },
        ]
      : []),
  ];
  const meta = [
    t.lessonsMeta(formats[course.format], lessonCount),
    ...(course.totalDurationSec > 0 ? [t.duration(courseDuration(course.totalDurationSec))] : []),
    t.byTeam,
  ];

  return (
    <>
      {/* Bandeau encre pleine largeur, sans débordement horizontal (ombre + découpe). */}
      <section className="bg-ink text-on-ink shadow-[0_0_0_100vmax_var(--ink)] [clip-path:inset(0_-100vmax)]">
        <div className="flex flex-col gap-[18px] pt-10 pb-12 md:pt-12 md:pb-14">
          <nav aria-label={fr.pages.catalog.breadcrumb}>
            <ol className="m-0 flex list-none flex-wrap gap-1.5 p-0 text-[14px] leading-none font-medium text-inverse-muted">
              {crumbs.map((crumb, index) => (
                <li key={crumb.href} className="flex items-center gap-1.5">
                  {index > 0 ? <span aria-hidden="true">›</span> : null}
                  <Link
                    href={crumb.href}
                    className="inline-flex min-h-6 items-center text-inverse-muted no-underline hover:text-on-ink"
                  >
                    {crumb.label}
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
          <ul className="m-0 flex list-none flex-wrap gap-2.5 p-0">
            {course.technology ? (
              <li className="rounded-[8px] bg-declic px-2.5 py-[7px] text-[12px] leading-none font-semibold tracking-[1px] text-on-declic uppercase">
                {course.technology.name}
              </li>
            ) : null}
            <li className="rounded-[8px] bg-inverse-surface px-2.5 py-[7px] text-[12px] leading-none font-semibold tracking-[1px] text-on-ink uppercase">
              {levels[course.level]}
            </li>
            {course.isNew ? (
              <li className="rounded-[8px] bg-inverse-surface px-2.5 py-[7px] text-[12px] leading-none font-semibold tracking-[1px] text-inverse-accent uppercase">
                {t.isNew}
              </li>
            ) : null}
          </ul>
          <h1 className="m-0 max-w-[720px] font-display text-[36px] leading-[1.04] font-bold tracking-[-1.5px] md:text-[52px]">
            {course.title}
          </h1>
          {course.summary ? (
            <p className="m-0 max-w-[680px] text-[17px] leading-[1.55] text-inverse-muted md:text-[18px]">
              {course.summary}
            </p>
          ) : null}
          <ul className="m-0 flex list-none flex-wrap gap-x-7 gap-y-2.5 p-0 text-[15px] leading-[1.4] font-medium text-inverse-fg">
            {meta.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* wrap-reverse inverse l'axe : items-end garde la carte d'accès en haut (maquette). */}
      <div className="flex flex-wrap-reverse items-end gap-10 pb-24">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-12 pt-12">
          {course.prerequisites.length > 0 ? (
            <section
              aria-labelledby="prerequis"
              className="flex flex-col gap-2.5 rounded-[20px] bg-surface-sunken px-7 py-6"
            >
              <h2 id="prerequis" className="m-0 font-display text-[22px] leading-[1.1] font-bold">
                {t.prerequisites}
              </h2>
              <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-[15px] leading-[1.6]">
                {course.prerequisites.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {course.objectives.length > 0 ? (
            <section
              aria-labelledby="objectifs"
              className="flex flex-col gap-5 rounded-[20px] border border-line bg-surface p-6 md:p-8"
            >
              <h2
                id="objectifs"
                className="m-0 font-display text-[28px] leading-[1.1] font-bold tracking-[-0.5px]"
              >
                {t.objectives}
              </h2>
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-x-7 gap-y-3.5 p-0 text-[15px] leading-normal">
                {course.objectives.map((objective) => (
                  <li key={objective} className="flex gap-2.5">
                    <Check />
                    {objective}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section aria-labelledby="programme" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2
                id="programme"
                className="m-0 font-display text-[28px] leading-[1.1] font-bold tracking-[-0.5px]"
              >
                {t.program}
              </h2>
              <span className="text-[14px] leading-none font-medium text-ink-muted">
                {t.programMeta(course.chapters.length, lessonCount)}
              </span>
            </div>
            <CourseProgram courseSlug={course.slug} chapters={course.chapters} />
          </section>

          <section aria-labelledby="avis" className="flex flex-col gap-4">
            <h2
              id="avis"
              className="m-0 font-display text-[28px] leading-[1.1] font-bold tracking-[-0.5px]"
            >
              {t.reviews}
            </h2>
            <div className="flex flex-col items-start gap-2 rounded-[20px] border-[1.5px] border-dashed border-line-strong p-6 md:p-8">
              <p className="m-0 font-display text-[17px] leading-[1.3] font-semibold">
                {t.noReviews}
              </p>
              <p className="m-0 text-[15px] leading-normal text-ink-muted">{t.noReviewsHint}</p>
            </div>
          </section>
        </div>

        <aside
          aria-label={t.access}
          className="mt-12 w-full overflow-hidden rounded-[24px] border border-line bg-surface shadow-[0_16px_40px_rgba(21,19,15,.10)] md:max-w-[400px] md:flex-[1_1_340px]"
        >
          <div aria-hidden="true" className={cn("relative h-[200px]", coverTone[course.tone])}>
            <span className="absolute top-2.5 right-6 font-display text-[120px] leading-none font-bold">
              {course.glyph + TEXT_PRESENTATION}
            </span>
          </div>
          <div className="flex flex-col gap-3.5 p-6 md:p-7">
            <p className="m-0 font-mono text-[13px] leading-none font-semibold tracking-[1px] text-ink-muted">
              {t.includedInPremium}
            </p>
            {/* Paiement au sprint 5 : les boutons d'achat mènent à /premium. */}
            <Link
              href={routes.premium}
              className={buttonVariants({ variant: "declic", size: "lg", block: true })}
            >
              {t.goPremium}
            </Link>
            {course.freeLessonCount > 0 ? (
              <Link
                href={
                  course.firstPreviewSlug
                    ? lessonPath(course.slug, course.firstPreviewSlug)
                    : routes.signUp
                }
                className={buttonVariants({ variant: "secondary", size: "lg", block: true })}
              >
                {t.startFree(course.freeLessonCount)}
              </Link>
            ) : null}
            {course.lifetimePrice !== null ? (
              <>
                <div className="flex items-center gap-3 text-[13px] leading-none font-medium text-ink-muted">
                  <span className="h-px flex-1 bg-line" />
                  {t.or}
                  <span className="h-px flex-1 bg-line" />
                </div>
                <Link
                  href={routes.premium}
                  className={cn(
                    buttonVariants({ variant: "primary", size: "lg", block: true }),
                    "h-auto py-3 text-center whitespace-normal",
                  )}
                >
                  {t.buyLifetime(formatFcfa(course.lifetimePrice))}
                </Link>
              </>
            ) : null}
            <ul className="mt-1.5 mb-0 flex list-disc flex-col gap-2 pl-5 text-[14px] leading-normal">
              <li>{t.includes.lessons(lessonCount)}</li>
              <li>{t.includes.resources}</li>
              <li>{t.includes.practice}</li>
            </ul>
            <p className="mt-1 mb-0 text-[13px] leading-normal text-ink-muted">{t.payments}</p>
          </div>
        </aside>
      </div>
    </>
  );
}
