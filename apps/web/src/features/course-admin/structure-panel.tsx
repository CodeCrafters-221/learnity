"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { LessonVisibility, StructureChapter as CoreChapter } from "@learnity/core";
import { Alert, AlertDescription, buttonVariants, cn } from "@learnity/ui";
import Link from "next/link";
import { useActionState, useId, useRef, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";

import { FormMessage } from "@/components/form/form-message";
import { initialFormState, type FormState } from "@/components/form/form-state";
import { adminCoursePath } from "@/lib/routes";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { fr } from "@/messages/fr";

import { panelClasses, panelLabelClasses } from "./editor-ui";

const t = fr.admin.courses.structure;
const dnd = fr.admin.dnd;

/** Leçon de la structure, avec sa visibilité calculée côté serveur (`visibilityOf`). */
export type EditorLesson = CoreChapter["lessons"][number] & { visibility: LessonVisibility };
export type EditorChapter = Omit<CoreChapter, "lessons"> & { lessons: EditorLesson[] };
type StructureChapter = EditorChapter;
type StructureLesson = EditorLesson;

type FormAction = (previous: FormState, formData: FormData) => Promise<FormState>;
type ReorderResult = { ok: true } | { ok: false; message: string };

type StructurePanelProps = {
  courseId: string;
  structure: StructureChapter[];
  /** Leçon ou chapitre ouvert dans le panneau central. */
  open: { lessonId: string } | { chapterId: string } | null;
  addChapterAction: FormAction;
  addLessonAction: (
    chapterId: string,
    previous: FormState,
    formData: FormData,
  ) => Promise<FormState>;
  reorderAction: (order: { chapterId: string; lessonIds: string[] }[]) => Promise<ReorderResult>;
};

// Identifiants dnd-kit : les chapitres et les zones de dépôt des chapitres vides sont préfixés,
// les leçons gardent leur UUID.
const chapterKey = (id: string) => `c:${id}`;
const dropKey = (id: string) => `drop:${id}`;
const isChapterKey = (key: UniqueIdentifier) => String(key).startsWith("c:");
const idOf = (key: UniqueIdentifier) => String(key).replace(/^(c|drop):/, "");

/**
 * ADM-04 : « Structure » de la maquette « Éditeur de cours » : chapitres et leçons réordonnables
 * au glisser-déposer (souris, toucher ou clavier), une leçon pouvant changer de chapitre.
 * L'ordre s'affiche tout de suite, puis s'enregistre ; en cas de refus, il revient en arrière.
 */
export function StructurePanel({
  courseId,
  structure,
  open,
  addChapterAction,
  addLessonAction,
  reorderAction,
}: StructurePanelProps) {
  const [chapters, setChapters] = useState(structure);
  const [source, setSource] = useState(structure);
  // Nouvelle structure du serveur (ajout, renommage, enregistrement) : elle remplace la copie locale.
  if (structure !== source) {
    setSource(structure);
    setChapters(structure);
  }
  const snapshot = useRef<StructureChapter[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const reducedMotion = useReducedMotion();
  const dndId = useId();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const titleOf = (key: UniqueIdentifier): string => {
    const id = idOf(key);
    for (const chapter of chapters) {
      if (chapter.id === id) return chapter.title;
      const lesson = chapter.lessons.find((item) => item.id === id);
      if (lesson) return lesson.title;
    }
    return "";
  };
  const chapterOf = (key: UniqueIdentifier, list = chapters) => {
    const id = idOf(key);
    return list.find(
      (chapter) => chapter.id === id || chapter.lessons.some((lesson) => lesson.id === id),
    );
  };

  /**
   * Annonce de la place visée : celle de l'élément survolé, ou la place actuelle de l'élément
   * glissé quand il vient de changer de chapitre (il se survole alors lui-même).
   */
  const positionOf = (activeKey: UniqueIdentifier, overKey: UniqueIdentifier): string => {
    const title = titleOf(activeKey);
    if (isChapterKey(activeKey)) {
      const index = chapters.findIndex((chapter) => chapterKey(chapter.id) === overKey);
      return dnd.position(title, index + 1, chapters.length);
    }
    const chapter = chapterOf(overKey);
    if (!chapter) return title;
    const index = chapter.lessons.findIndex((lesson) => lesson.id === idOf(overKey));
    return dnd.positionIn(
      title,
      t.inChapter(chapters.indexOf(chapter) + 1),
      index === -1 ? chapter.lessons.length : index + 1,
      chapter.lessons.length,
    );
  };

  // Un chapitre ne se dépose que parmi les chapitres ; une leçon parmi les leçons ou dans un
  // chapitre vide.
  const collisionDetection: CollisionDetection = (args) => {
    const draggingChapter = isChapterKey(args.active.id);
    return closestCenter({
      ...args,
      droppableContainers: args.droppableContainers.filter((container) =>
        draggingChapter ? isChapterKey(container.id) : !isChapterKey(container.id),
      ),
    });
  };

  const announcements: Announcements = {
    onDragStart: ({ active }) => dnd.picked(titleOf(active.id)),
    onDragOver: ({ active, over }) => (over ? positionOf(active.id, over.id) : undefined),
    onDragEnd: ({ active }) => dnd.dropped(titleOf(active.id)),
    onDragCancel: ({ active }) => dnd.cancelled(titleOf(active.id)),
  };

  // Leçon glissée au-dessus d'un autre chapitre : elle y passe tout de suite, pour que la liste
  // d'arrivée s'ouvre sous le pointeur.
  function handleDragOver({ active, over }: DragOverEvent) {
    if (!over || isChapterKey(active.id)) return;
    const from = chapterOf(active.id);
    const to = chapterOf(over.id);
    if (!from || !to || from.id === to.id) return;
    setChapters((current) => {
      const lesson = from.lessons.find((item) => item.id === active.id);
      if (!lesson) return current;
      const overIndex = to.lessons.findIndex((item) => item.id === over.id);
      const index = overIndex === -1 ? to.lessons.length : overIndex;
      return current.map((chapter) => {
        if (chapter.id === from.id) {
          return { ...chapter, lessons: chapter.lessons.filter((item) => item.id !== lesson.id) };
        }
        if (chapter.id === to.id) {
          const lessons = [...chapter.lessons];
          lessons.splice(index, 0, lesson);
          return { ...chapter, lessons };
        }
        return chapter;
      });
    });
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    const before = snapshot.current;
    snapshot.current = null;
    let next = chapters;
    if (over && active.id !== over.id) {
      if (isChapterKey(active.id)) {
        const from = chapters.findIndex((chapter) => chapterKey(chapter.id) === active.id);
        const to = chapters.findIndex((chapter) => chapterKey(chapter.id) === over.id);
        if (from !== -1 && to !== -1) next = arrayMove(chapters, from, to);
      } else {
        const chapter = chapterOf(active.id);
        if (chapter) {
          const from = chapter.lessons.findIndex((item) => item.id === active.id);
          const to = chapter.lessons.findIndex((item) => item.id === over.id);
          if (from !== -1 && to !== -1) {
            next = chapters.map((item) =>
              item.id === chapter.id
                ? { ...item, lessons: arrayMove(item.lessons, from, to) }
                : item,
            );
          }
        }
      }
    }
    if (!before || sameOrder(before, next)) {
      setChapters(next);
      return;
    }
    setChapters(next);
    setError(null);
    startTransition(async () => {
      const result = await reorderAction(
        next.map((chapter) => ({
          chapterId: chapter.id,
          lessonIds: chapter.lessons.map((lesson) => lesson.id),
        })),
      );
      if (!result.ok) {
        setChapters(before);
        setError(result.message);
      }
    });
  }

  function handleDragCancel() {
    if (snapshot.current) setChapters(snapshot.current);
    snapshot.current = null;
  }

  return (
    <section aria-label={t.label} className={cn(panelClasses, "gap-2.5")}>
      <h2 className={panelLabelClasses}>{t.title}</h2>
      {error ? (
        <Alert variant="error">
          <AlertDescription className="text-small">{error}</AlertDescription>
        </Alert>
      ) : null}
      {chapters.length === 0 ? <p className="m-0 text-small text-ink-muted">{t.empty}</p> : null}
      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={collisionDetection}
        accessibility={{ announcements, screenReaderInstructions: { draggable: dnd.instructions } }}
        onDragStart={() => {
          snapshot.current = chapters;
        }}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <SortableContext
          items={chapters.map((chapter) => chapterKey(chapter.id))}
          strategy={verticalListSortingStrategy}
        >
          <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
            {chapters.map((chapter, index) => (
              <ChapterItem
                key={chapter.id}
                courseId={courseId}
                chapter={chapter}
                number={index + 1}
                open={open}
                reducedMotion={reducedMotion}
                addLessonAction={addLessonAction.bind(null, chapter.id)}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      <AddChapterForm action={addChapterAction} />
    </section>
  );
}

function sameOrder(a: StructureChapter[], b: StructureChapter[]): boolean {
  const flat = (list: StructureChapter[]) =>
    list.map((chapter) => `${chapter.id}:${chapter.lessons.map((l) => l.id).join(",")}`).join("|");
  return flat(a) === flat(b);
}

function sortableStyle(
  transform: Parameters<typeof CSS.Translate.toString>[0],
  transition: string | undefined,
  reducedMotion: boolean,
  dragging: boolean,
) {
  return {
    transform: CSS.Translate.toString(transform),
    transition: reducedMotion ? undefined : transition,
    position: "relative" as const,
    zIndex: dragging ? 1 : undefined,
  };
}

const handleClasses =
  "flex min-h-11 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-sm text-[14px] leading-none font-semibold text-line-strong active:cursor-grabbing";

function ChapterItem({
  courseId,
  chapter,
  number,
  open,
  reducedMotion,
  addLessonAction,
}: {
  courseId: string;
  chapter: StructureChapter;
  number: number;
  open: StructurePanelProps["open"];
  reducedMotion: boolean;
  addLessonAction: FormAction;
}) {
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: chapterKey(chapter.id),
    attributes: { roleDescription: dnd.roleDescription },
  });
  const { setNodeRef: setDropRef } = useDroppable({
    id: dropKey(chapter.id),
    disabled: chapter.lessons.length > 0,
  });
  const current = open !== null && "chapterId" in open && open.chapterId === chapter.id;

  return (
    <li
      ref={setNodeRef}
      style={sortableStyle(transform, transition, reducedMotion, isDragging)}
      className={cn("flex flex-col gap-1 bg-surface", isDragging && "opacity-80")}
    >
      <div className="mt-2 mb-1 flex items-center gap-2">
        <button
          type="button"
          ref={setActivatorNodeRef}
          aria-label={t.dragChapter(chapter.title)}
          className={handleClasses}
          {...attributes}
          {...listeners}
        >
          <span aria-hidden="true">⋮⋮</span>
        </button>
        <Link
          href={adminCoursePath(courseId, { chapitre: chapter.id })}
          aria-current={current ? "page" : undefined}
          className={cn(
            "min-w-0 flex-1 rounded-sm py-1 font-display text-[15px] leading-[1.3] font-semibold break-words text-ink no-underline hover:text-ink hover:underline",
            current && "underline decoration-declic decoration-2 underline-offset-4",
          )}
        >
          {t.chapterNumber(number)} · {chapter.title}
        </Link>
      </div>
      <SortableContext
        items={chapter.lessons.map((lesson) => lesson.id)}
        strategy={verticalListSortingStrategy}
      >
        <ul
          ref={setDropRef}
          className={cn(
            "m-0 flex list-none flex-col gap-1 p-0",
            chapter.lessons.length === 0 && "min-h-2",
          )}
        >
          {chapter.lessons.map((lesson) => (
            <LessonItem
              key={lesson.id}
              courseId={courseId}
              lesson={lesson}
              current={open !== null && "lessonId" in open && open.lessonId === lesson.id}
              reducedMotion={reducedMotion}
            />
          ))}
        </ul>
      </SortableContext>
      <AddLessonForm action={addLessonAction} />
    </li>
  );
}

function LessonItem({
  courseId,
  lesson,
  current,
  reducedMotion,
}: {
  courseId: string;
  lesson: StructureLesson;
  current: boolean;
  reducedMotion: boolean;
}) {
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: lesson.id,
    attributes: { roleDescription: dnd.roleDescription },
  });
  const preview = t.previews[lesson.visibility];

  return (
    <li
      ref={setNodeRef}
      style={sortableStyle(transform, transition, reducedMotion, isDragging)}
      className={cn(
        "flex min-h-11 items-center gap-2.5 rounded-[10px] border-[1.5px] px-2.5",
        current ? "border-ink bg-declic-soft" : "border-transparent bg-surface",
        isDragging && "shadow-md opacity-80",
      )}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        aria-label={t.dragLesson(lesson.title)}
        className={cn(handleClasses, "-ml-1")}
        {...attributes}
        {...listeners}
      >
        <span aria-hidden="true">⋮⋮</span>
      </button>
      <Link
        href={adminCoursePath(courseId, { lecon: lesson.id })}
        aria-current={current ? "page" : undefined}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 text-[14px] leading-[1.3] font-medium text-ink no-underline hover:text-ink"
      >
        <span className="shrink-0 rounded-[5px] bg-surface-sunken px-1.5 py-1 text-[11px] leading-none font-semibold text-ink-muted">
          {t.types[lesson.type]}
        </span>
        <span className="min-w-0 flex-1 break-words">{lesson.title}</span>
        {preview ? (
          <span className="shrink-0 rounded-[5px] bg-success-soft px-1.5 py-1 text-[11px] leading-none font-semibold text-success">
            {preview}
          </span>
        ) : null}
      </Link>
    </li>
  );
}

function AddLessonForm({ action }: { action: FormAction }) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="flex flex-col gap-2">
      <FormMessage state={state} />
      <AddLessonButton />
    </form>
  );
}

function AddLessonButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-11 w-full cursor-pointer rounded-[10px] border-[1.5px] border-dashed border-line-strong bg-transparent text-[13px] leading-none font-semibold text-ink-muted hover:bg-surface-sunken disabled:opacity-60"
    >
      {pending ? t.addingLesson : t.addLesson}
    </button>
  );
}

function AddChapterForm({ action }: { action: FormAction }) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="mt-1.5 flex flex-col gap-2">
      <FormMessage state={state} />
      <AddChapterButton />
    </form>
  );
}

function AddChapterButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(buttonVariants({ variant: "secondary" }), "min-h-11 w-full text-[14px]")}
    >
      {pending ? t.addingChapter : t.addChapter}
    </button>
  );
}
