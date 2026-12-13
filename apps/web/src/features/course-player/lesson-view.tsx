import type { LessonPage, SessionUser } from "@learnity/core";
import { buttonVariants, cn, Logo, Tabs, TabsContent, TabsList, TabsTrigger } from "@learnity/ui";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";

import { coursePath, lessonPath, routes, withReturnTo } from "@/lib/routes";
import { fr } from "@/messages/fr";

import { LockedPanel, UnlockCard } from "./access-panels";
import { LessonContent } from "./lesson-content";
import { LessonProgram } from "./lesson-program";
import { VideoPlayer } from "./video-player";

const t = fr.player;

const tab =
  "min-h-12 flex-1 rounded-none border-0 border-b-[3px] border-transparent bg-transparent px-[18px] text-[15px] font-semibold text-ink-muted shadow-none md:flex-none " +
  "-mb-px data-[state=active]:border-declic data-[state=active]:bg-transparent data-[state=active]:text-ink data-[state=active]:shadow-none";

/** Initiales de l'avatar de l'en-tête (maquette : « AD »). */
function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts;
  return letters.map((part) => part?.charAt(0).toLocaleUpperCase("fr") ?? "").join("");
}

/**
 * LRN-01 à LRN-03 : page leçon des maquettes « Leçon » (programme latéral à partir de 768 px) et
 * « Leçon mobile » (onglet Programme et barre du bas), avec le lecteur vidéo en tête. Blocs des
 * sprints suivants masqués : XP, quiz du chapitre, onglets Ressources et Questions.
 */
export function LessonView({ page, user }: { page: LessonPage; user: SessionUser | null }) {
  const here = lessonPath(page.course.slug, page.lesson.slug);
  const current = page.chapters.flatMap((c) => c.lessons).find((l) => l.state === "current");
  const lockedBy = page.access.granted ? null : (current?.lockedBy ?? page.access.reason);
  const nextHref = page.next ? lessonPath(page.course.slug, page.next.slug) : null;

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-ink">
      <header className="border-b border-line bg-surface">
        <div className="flex items-center gap-3 px-4 py-3 md:gap-6 md:px-6">
          <Link
            href={coursePath(page.course.slug)}
            aria-label={t.backToCourse}
            className="flex size-11 flex-none items-center justify-center rounded-md text-ink md:hidden"
          >
            <ChevronLeft aria-hidden="true" strokeWidth={2} className="size-6" />
          </Link>
          <Link
            href={user ? routes.dashboard : routes.home}
            aria-label={user ? t.backToDashboard : fr.common.homeLabel}
            className="hidden flex-none md:flex"
          >
            <Logo type="symbol" title={null} className="size-9" />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Link
              href={coursePath(page.course.slug)}
              className="truncate font-display text-[14px] leading-[1.2] font-semibold text-ink no-underline md:text-[15px]"
            >
              {page.course.title}
            </Link>
            {page.completedCount !== null ? (
              <CourseProgress done={page.completedCount} total={page.course.lessonCount} />
            ) : null}
          </div>
          {user ? (
            <Link
              href={routes.profile}
              className="hidden size-10 flex-none items-center justify-center rounded-full bg-ink text-[14px] font-semibold text-on-ink no-underline md:flex"
            >
              <span aria-hidden="true">{initialsOf(user.name)}</span>
              <span className="sr-only">{t.profile}</span>
            </Link>
          ) : (
            <Link
              href={withReturnTo(routes.signIn, here)}
              className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "flex-none")}
            >
              {t.signIn}
            </Link>
          )}
        </div>
      </header>

      <div className="flex flex-1">
        <nav
          aria-label={t.program}
          className="hidden w-[340px] flex-none flex-col gap-[18px] border-r border-line bg-surface px-3 py-5 md:flex"
        >
          <LessonProgram page={page} />
          <UnlockCard page={page} />
        </nav>

        <main
          id="contenu"
          className="flex max-w-[980px] min-w-0 flex-1 flex-col gap-4 px-4 pt-5 pb-28 md:gap-6 md:px-8 md:pt-7 md:pb-14"
        >
          {page.video ? (
            <VideoPlayer
              key={page.lesson.slug}
              courseSlug={page.course.slug}
              lessonSlug={page.lesson.slug}
              title={page.lesson.title}
              video={page.video}
              track={page.paid}
            />
          ) : page.lesson.type === "video" && page.access.granted ? (
            <p className="-mx-4 -mt-5 mb-0 flex aspect-video items-center justify-center bg-ink p-6 text-center text-[15px] text-on-ink md:mx-0 md:mt-0 md:rounded-[20px]">
              {t.video.unavailable}
            </p>
          ) : null}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <p className="m-0 font-mono text-[11px] leading-none font-semibold tracking-[1.5px] text-declic-text md:text-[12px]">
                {t.overline(page.lesson.numberInChapter, page.lesson.chapterNumber)}
              </p>
              <h1 className="m-0 font-display text-[26px] leading-[1.15] font-bold tracking-[-0.5px] md:text-[34px] md:leading-[1.1] md:tracking-[-1px]">
                {page.lesson.title}
              </h1>
            </div>
            {nextHref ? (
              <Link href={nextHref} className={cn(buttonVariants(), "hidden md:inline-flex")}>
                {t.next}
              </Link>
            ) : null}
          </div>

          <Tabs defaultValue="summary" className="gap-4 md:gap-6">
            <TabsList
              aria-label={t.tabsLabel}
              className="flex w-full flex-nowrap gap-1 self-stretch rounded-none border-b border-line bg-transparent p-0"
            >
              <TabsTrigger value="summary" className={tab}>
                {t.tabs.summary}
              </TabsTrigger>
              <TabsTrigger value="program" className={cn(tab, "md:hidden")}>
                {t.tabs.program}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="summary">
              {lockedBy ? (
                <LockedPanel page={page} lockedBy={lockedBy} />
              ) : page.content ? (
                <LessonContent content={page.content} imageUrls={page.imageUrls} />
              ) : (
                <p className="m-0 text-ink-muted">{t.emptySummary}</p>
              )}
            </TabsContent>
            <TabsContent value="program" className="flex flex-col gap-[18px] md:hidden">
              <LessonProgram page={page} />
              <UnlockCard page={page} />
            </TabsContent>
          </Tabs>
        </main>
      </div>

      {nextHref ? (
        <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2.5 border-t border-line bg-surface px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:hidden">
          <Link href={nextHref} className={buttonVariants({ block: true })}>
            {t.nextShort}
          </Link>
        </div>
      ) : null}
    </div>
  );
}

function CourseProgress({ done, total }: { done: number; total: number }) {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div className="flex max-w-[360px] items-center gap-2.5">
      <div aria-hidden="true" className="h-[5px] flex-1 rounded-full bg-surface-sunken md:h-1.5">
        <div className="h-full rounded-full bg-declic" style={{ width: `${percent}%` }} />
      </div>
      <span className="hidden font-mono text-[12px] leading-none font-medium text-ink-muted md:inline">
        <span aria-hidden="true">{t.progress(done, total)}</span>
        <span className="sr-only">{t.progressLabel(done, total)}</span>
      </span>
      <span className="sr-only md:hidden">{t.progressLabel(done, total)}</span>
    </div>
  );
}
