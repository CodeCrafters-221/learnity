import type { AccessDenial, LessonPage } from "@learnity/core";
import { buttonVariants, cn } from "@learnity/ui";
import Link from "next/link";

import { coursePath, lessonPath, routes, withReturnTo } from "@/lib/routes";
import { fr } from "@/messages/fr";

const t = fr.player;

/** Offres qui ouvrent le cours : Premium pour une formation, Pass Renforcement sinon (BR-11). */
function offerFor(kind: LessonPage["course"]["kind"]) {
  return kind === "reinforcement"
    ? { href: `${routes.renforcement}#tarifs`, label: t.seeReinforcementPlans }
    : { href: routes.premium, label: t.goPremium };
}

/** Bloc encre du programme de la maquette : « Débloque les N leçons suivantes ». */
export function UnlockCard({ page }: { page: LessonPage }) {
  if (page.paid || page.lockedCount === 0) return null;
  const offer = offerFor(page.course.kind);
  return (
    <div className="mx-3 flex flex-col gap-2.5 rounded-[14px] bg-ink p-4 text-on-ink">
      <p className="m-0 font-display text-[15px] leading-[1.3] font-semibold">
        {t.unlockTitle(page.lockedCount)}
      </p>
      {/* Orange de la maquette sur fond encre (décision du 13/12, AGENTS.md). */}
      <Link href={offer.href} className={cn(buttonVariants({ variant: "declic" }), "min-h-11")}>
        {offer.label}
      </Link>
    </div>
  );
}

/**
 * Leçon verrouillée (décision du 13/12) : à la place du résumé, un bloc encre qui dit ce qui
 * ouvrira la leçon. Rien du contenu n'est envoyé au navigateur.
 */
export function LockedPanel({ page, lockedBy }: { page: LessonPage; lockedBy: AccessDenial }) {
  const here = lessonPath(page.course.slug, page.lesson.slug);
  const copy = t.locked[lockedBy];
  const isVisitor = page.access.granted === false && page.access.reason === "login_required";
  const primary =
    lockedBy === "login_required"
      ? { href: withReturnTo(routes.signUp, here), label: copy.cta, variant: "secondary" as const }
      : { ...offerFor(page.course.kind), label: copy.cta, variant: "declic" as const };
  const secondary = isVisitor
    ? { href: withReturnTo(routes.signIn, here), label: t.locked.signIn }
    : { href: coursePath(page.course.slug), label: t.locked.courseSheet };

  return (
    <div className="flex max-w-[720px] flex-col gap-3 rounded-[20px] bg-ink p-6 text-on-ink md:p-7">
      <h2 className="m-0 font-display text-[22px] leading-[1.2] font-bold">{copy.title}</h2>
      <p className="m-0 text-[15px] leading-normal text-inverse-muted">{copy.text}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Link href={primary.href} className={buttonVariants({ variant: primary.variant })}>
          {primary.label}
        </Link>
        <Link
          href={secondary.href}
          className="inline-flex min-h-11 items-center text-[15px] font-semibold text-inverse-fg underline underline-offset-4"
        >
          {secondary.label}
        </Link>
      </div>
    </div>
  );
}
