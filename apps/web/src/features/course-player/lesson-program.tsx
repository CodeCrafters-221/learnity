import type { LessonPage, ProgramLesson } from "@learnity/core";
import { cn } from "@learnity/ui";
import { Check, Play } from "lucide-react";
import Link from "next/link";

import { lessonPath } from "@/lib/routes";
import { fr } from "@/messages/fr";

const t = fr.player;

/**
 * LRN-03 : programme du cours, avec les états terminé / en cours / verrouillé (maquette « Leçon »).
 * L'état est dit en texte aux lecteurs d'écran, jamais par la couleur seule.
 */
export function LessonProgram({ page }: { page: LessonPage }) {
  return (
    <div className="flex flex-col gap-[18px]">
      {page.chapters.map((chapter, index) => (
        <div key={`${index}-${chapter.title}`} className="flex flex-col gap-0.5">
          <h2 className="m-0 mx-3 mb-2 font-mono text-[12px] leading-none font-semibold tracking-[1.5px] text-ink-muted">
            {t.chapterLabel(index + 1, chapter.title)}
          </h2>
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
            {chapter.lessons.map((lesson) => (
              <li key={lesson.slug}>
                <ProgramRow courseSlug={page.course.slug} lesson={lesson} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

const row =
  "flex min-h-11 items-center gap-3 rounded-[10px] px-3 py-2 text-[14px] leading-[1.35] text-ink no-underline";

function ProgramRow({ courseSlug, lesson }: { courseSlug: string; lesson: ProgramLesson }) {
  if (lesson.state === "locked") {
    return (
      <span className={cn(row, "text-ink-muted")}>
        <StateIcon state="locked" />
        <span className="min-w-0 flex-1">
          {lesson.title}
          <span className="sr-only">, {t.states.locked}</span>
        </span>
        {lesson.lockedBy ? (
          <span className="rounded-[6px] bg-surface-sunken px-1.5 py-1 text-[11px] leading-none font-semibold">
            {t.lockBadges[lesson.lockedBy]}
          </span>
        ) : null}
      </span>
    );
  }
  const current = lesson.state === "current";
  return (
    <Link
      href={lessonPath(courseSlug, lesson.slug)}
      aria-current={current ? "page" : undefined}
      className={cn(
        row,
        "hover:bg-surface-sunken",
        current && "bg-declic-soft font-semibold hover:bg-declic-soft",
      )}
    >
      <StateIcon state={lesson.state} />
      <span className="min-w-0 flex-1">
        {lesson.title}
        {lesson.state === "completed" ? (
          <span className="sr-only">, {t.states.completed}</span>
        ) : null}
      </span>
    </Link>
  );
}

function StateIcon({ state }: { state: ProgramLesson["state"] }) {
  const base = "flex size-[22px] flex-none items-center justify-center rounded-full";
  if (state === "completed") {
    return (
      <span aria-hidden="true" className={cn(base, "bg-success text-surface")}>
        <Check strokeWidth={3} className="size-3" />
      </span>
    );
  }
  if (state === "current") {
    return (
      <span aria-hidden="true" className={cn(base, "bg-declic text-on-declic")}>
        <Play strokeWidth={2} className="size-2.5 fill-current" />
      </span>
    );
  }
  if (state === "locked") {
    return <span aria-hidden="true" className={cn(base, "bg-surface-sunken")} />;
  }
  return <span aria-hidden="true" className={cn(base, "border-[1.5px] border-line-strong")} />;
}
