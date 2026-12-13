import type { CatalogCard } from "@learnity/core";
import { CourseCover } from "@learnity/ui";
import Link from "next/link";

import { coursePath } from "@/lib/routes";
import { fr } from "@/messages/fr";

const t = fr.pages.catalog;

// Glyphes en lettres ou symboles larges : police d'affichage, comme la maquette (⚛, N, Aa).
function glyphFont(glyph: string): "mono" | "display" {
  return /^[A-Za-zÀ-ÿ⚛▢]{1,2}$/.test(glyph) ? "display" : "mono";
}

/**
 * CAT-02 : carte de cours du catalogue (aplat + glyphe, jamais de photo). Un cours annoncé
 * « Bientôt » n'a pas encore de fiche : sa carte n'est pas un lien.
 */
export function CourseCard({ course }: { course: CatalogCard }) {
  const subject = [course.domainName, course.technologyName, t.levels[course.level]]
    .filter(Boolean)
    .join(" · ");
  const body = (
    <>
      <CourseCover
        tone={course.tone}
        glyph={course.glyph}
        glyphFont={glyphFont(course.glyph)}
        label={course.comingSoon ? t.comingSoon : course.technologyName || course.domainName}
      />
      <div className="flex flex-1 flex-col gap-2 px-[22px] pt-[18px] pb-[22px]">
        <span className="text-[13px] leading-[1.4] text-ink-muted">{subject}</span>
        <h3 className="m-0 font-display text-[19px] leading-[1.25] font-semibold">
          {course.title}
        </h3>
        <span className="text-[13px] leading-[1.4] text-ink-muted">
          {course.comingSoon
            ? t.comingSoonMeta
            : `${t.courseFormats[course.format]} · ${t.lessons(course.lessonCount)}`}
        </span>
        {course.comingSoon ? null : (
          <span className="mt-auto pt-2 text-[13px] leading-none font-semibold text-on-declic-soft">
            {course.freeLessonCount > 0 ? t.freeLessons(course.freeLessonCount) : t.premiumOnly}
          </span>
        )}
      </div>
    </>
  );
  const card =
    "flex h-full flex-col overflow-hidden rounded-[16px] border border-line bg-surface text-ink no-underline";
  if (course.comingSoon) return <article className={card}>{body}</article>;
  return (
    <Link
      href={coursePath(course.slug)}
      className={`${card} transition-shadow hover:text-ink hover:shadow-[0_1px_2px_rgba(21,19,15,.06),0_8px_24px_rgba(21,19,15,.08)] motion-reduce:transition-none`}
    >
      {body}
    </Link>
  );
}
