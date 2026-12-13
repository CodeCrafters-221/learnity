"use client";

import type { CoursePage } from "@learnity/core";
import { cn } from "@learnity/ui";
import Link from "next/link";
import { useId, useState } from "react";

import { lessonPath } from "@/lib/routes";
import { fr } from "@/messages/fr";

import { lessonClock } from "./format";

const t = fr.pages.course;

/**
 * CAT-04 : programme en accordéon (maquette). Chaque leçon mène au lecteur ; une leçon verrouillée
 * y affiche ce qui l'ouvre (décision du 13/12 : la fiche reste statique). Les leçons repliées
 * restent dans le HTML (attribut `hidden`), lisibles par les moteurs de recherche.
 */
export function CourseProgram({
  courseSlug,
  chapters,
}: {
  courseSlug: string;
  chapters: CoursePage["chapters"];
}) {
  const [open, setOpen] = useState<boolean[]>(() => chapters.map((_, index) => index === 0));
  const baseId = useId();

  return (
    <div className="overflow-hidden rounded-[20px] border border-line bg-surface">
      {chapters.map((chapter, index) => {
        const expanded = open[index] ?? false;
        const listId = `${baseId}-${index}`;
        return (
          <div
            key={`${index}-${chapter.title}`}
            className={cn(index > 0 && "border-t border-line")}
          >
            <h3 className="m-0">
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={listId}
                onClick={() =>
                  setOpen((current) => current.map((value, i) => (i === index ? !value : value)))
                }
                className="flex min-h-16 w-full cursor-pointer items-center gap-4 border-0 bg-surface px-4 text-left text-ink md:px-6"
              >
                <span className="font-mono text-[13px] leading-none font-semibold text-declic-text">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="flex-1 font-display text-[17px] leading-[1.3] font-semibold">
                  {chapter.title}
                </span>
                <span className="hidden text-[14px] leading-none text-ink-muted sm:inline">
                  {t.chapterMeta(chapter.lessons.length)}
                </span>
                <span
                  aria-hidden="true"
                  className="w-5 text-center text-[18px] leading-none font-semibold"
                >
                  {expanded ? "−" : "+"}
                </span>
              </button>
            </h3>
            <ul
              id={listId}
              hidden={!expanded}
              className="m-0 flex list-none flex-col px-4 pb-4 md:pr-6 md:pl-[60px]"
            >
              {chapter.lessons.map((lesson, position) => {
                const free = lesson.badge !== "premium";
                return (
                  <li key={`${position}-${lesson.slug}`} className="border-t border-surface-sunken">
                    <Link
                      href={lessonPath(courseSlug, lesson.slug)}
                      className="-mx-2 flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 rounded-sm px-2 py-2 text-[15px] leading-[1.4] text-ink no-underline hover:bg-surface-sunken"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-[26px] flex-none items-center justify-center rounded-full text-[11px] leading-none font-semibold",
                          free ? "bg-declic text-on-declic" : "bg-surface-sunken text-ink-muted",
                        )}
                      >
                        {free ? "▶" : "•"}
                      </span>
                      <span className="min-w-0 flex-1">{lesson.title}</span>
                      <span
                        className={cn(
                          "rounded-[6px] px-2 py-[5px] text-[12px] leading-none font-semibold",
                          free
                            ? "bg-success-soft text-success"
                            : "bg-surface-sunken text-ink-muted",
                        )}
                      >
                        {t.badges[lesson.badge]}
                      </span>
                      <span className="w-14 text-right font-mono text-[13px] leading-none text-ink-muted">
                        {lesson.durationSec === null
                          ? t.textLesson
                          : lessonClock(lesson.durationSec)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
