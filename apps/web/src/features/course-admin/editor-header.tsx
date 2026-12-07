"use client";

import type { CourseStatus } from "@learnity/core";
import { Alert, AlertDescription, cn } from "@learnity/ui";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";

import { initialFormState, type FormState } from "@/components/form/form-state";
import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

import { useEditorStatus } from "./editor-status";

const t = fr.admin.courses;

type Action = (previous: FormState, formData: FormData) => Promise<FormState>;

type EditorHeaderProps = {
  title: string;
  status: CourseStatus;
  updatedAt: Date;
  publishAction: Action;
  unpublishAction: Action;
};

const buttonClasses =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-md border-[1.5px] px-4.5 text-[14px] leading-none font-semibold whitespace-nowrap no-underline transition-opacity duration-100 ease-out hover:opacity-90 disabled:opacity-60";

/** « il y a 2 min » depuis la dernière modification enregistrée. */
function ago(date: Date, now: number): string {
  const minutes = Math.floor((now - date.getTime()) / 60_000);
  if (minutes < 1) return t.ago.now;
  if (minutes < 60) return t.ago.minutes(minutes);
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t.ago.hours(hours);
  return t.ago.days(Math.floor(hours / 24));
}

/** Heure courante, rafraîchie chaque minute pour que « il y a 2 min » reste juste. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

/**
 * ADM-03, ADM-04 : bandeau encre de l'éditeur (maquette « Éditeur de cours ») : retour aux cours,
 * titre, état de l'enregistrement automatique, statut et publication.
 */
export function EditorHeader({
  title,
  status,
  updatedAt,
  publishAction,
  unpublishAction,
}: EditorHeaderProps) {
  const published = status === "published";
  const { pending, failed } = useEditorStatus();
  const now = useNow();
  // `updatedAt` vient du serveur, rafraîchi après chaque enregistrement.
  const saveText = pending
    ? t.header.saving
    : failed
      ? t.header.failed
      : t.header.saved(ago(updatedAt, now));

  return (
    <header className="bg-ink text-on-ink">
      <div className="flex flex-wrap items-center gap-4 px-6 py-3.5">
        <Link
          href={routes.adminCourses}
          className={cn(
            buttonClasses,
            "border-transparent bg-inverse-line text-on-ink hover:text-on-ink",
          )}
        >
          {t.back}
        </Link>
        <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-1">
          <p className="m-0 font-display text-[17px] leading-[1.2] font-semibold break-words">
            {title}
          </p>
          <p
            role="status"
            suppressHydrationWarning
            className={cn(
              "m-0 text-[13px] leading-none",
              failed && !pending ? "text-inverse-accent" : "text-inverse-muted",
            )}
          >
            {saveText}
          </p>
        </div>
        <span
          className={cn(
            "rounded-sm px-2.5 py-[7px] text-[12px] leading-none font-semibold",
            published
              ? "bg-inverse-success-soft text-inverse-success"
              : "bg-inverse-line text-inverse-muted",
          )}
        >
          {published ? t.status.published : t.status.draft}
        </span>
        {/* `key` : le formulaire repart à zéro quand le statut change (publication réussie). */}
        <PublishForm
          key={status}
          published={published}
          action={published ? unpublishAction : publishAction}
        />
      </div>
    </header>
  );
}

/** Publier ou repasser en brouillon ; un refus (liste « Avant de publier ») s'affiche dessous. */
function PublishForm({ published, action }: { published: boolean; action: Action }) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <>
      <form action={formAction}>
        <PublishButton published={published} />
      </form>
      {state.status === "error" && state.message ? (
        <div className="basis-full">
          <Alert variant="error">
            <AlertDescription className="text-body">{state.message}</AlertDescription>
          </Alert>
        </div>
      ) : null}
    </>
  );
}

function PublishButton({ published }: { published: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(buttonClasses, "cursor-pointer border-declic bg-declic text-on-declic")}
    >
      {published ? (pending ? t.unpublishing : t.unpublish) : pending ? t.publishing : t.publish}
    </button>
  );
}
