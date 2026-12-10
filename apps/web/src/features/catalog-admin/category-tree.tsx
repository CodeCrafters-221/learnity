"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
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
// Types seulement : @learnity/core embarque le client PostgreSQL, il ne doit pas partir au navigateur.
import type { CategoryNode } from "@learnity/core";
import { Alert, AlertDescription, cn } from "@learnity/ui";
import Link from "next/link";
import { useId, useState, useTransition, type ReactNode } from "react";

import { routes } from "@/lib/routes";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { fr } from "@/messages/fr";

import { swatchClasses } from "./tone";

const t = fr.admin.categories;
const dnd = fr.admin.dnd;

type CategoryTreeProps = {
  tree: CategoryNode[];
  editingId?: string;
  reorderAction: (parentId: string | null, orderedIds: string[]) => Promise<{ ok: boolean }>;
  /** Bloc « Tags », en bas de la même carte comme la maquette. */
  footer: ReactNode;
};

/**
 * ADM-08 : arbre domaine › technologie de la maquette « Gestion › Catégories » : poignée ⋮⋮ pour
 * réordonner au glisser-déposer (souris, toucher ou clavier), pastille de couleur des domaines,
 * lien « Modifier ». Une catégorie se déplace parmi ses sœurs seulement.
 */
export function CategoryTree({ tree, editingId, reorderAction, footer }: CategoryTreeProps) {
  const [domains, setDomains] = useState(tree);
  const [source, setSource] = useState(tree);
  if (tree !== source) {
    setSource(tree);
    setDomains(tree);
  }
  const [error, setError] = useState(false);
  const [, startTransition] = useTransition();
  const reducedMotion = useReducedMotion();
  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  /** Parent de chaque catégorie (`null` pour un domaine) et son nom, pour les annonces. */
  const index = new Map<UniqueIdentifier, { parentId: string | null; name: string }>();
  for (const domain of domains) {
    index.set(domain.id, { parentId: null, name: domain.name });
    for (const child of domain.children) {
      index.set(child.id, { parentId: domain.id, name: child.name });
    }
  }
  const nameOf = (id: UniqueIdentifier) => index.get(id)?.name ?? "";

  const collisionDetection: CollisionDetection = (args) => {
    const parentId = index.get(args.active.id)?.parentId;
    return closestCenter({
      ...args,
      droppableContainers: args.droppableContainers.filter(
        (container) => index.get(container.id)?.parentId === parentId,
      ),
    });
  };

  const announcements: Announcements = {
    onDragStart: ({ active }) => dnd.picked(nameOf(active.id)),
    onDragOver: ({ active, over }) => {
      if (!over) return undefined;
      const parentId = index.get(active.id)?.parentId ?? null;
      const siblings =
        parentId === null
          ? domains
          : (domains.find((domain) => domain.id === parentId)?.children ?? []);
      const position = siblings.findIndex((item) => item.id === over.id) + 1;
      return dnd.position(nameOf(active.id), position, siblings.length);
    },
    onDragEnd: ({ active }) => dnd.dropped(nameOf(active.id)),
    onDragCancel: ({ active }) => dnd.cancelled(nameOf(active.id)),
  };

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const parentId = index.get(active.id)?.parentId ?? null;
    if (index.get(over.id)?.parentId !== parentId) return;

    const siblings =
      parentId === null
        ? domains
        : (domains.find((domain) => domain.id === parentId)?.children ?? []);
    const from = siblings.findIndex((item) => item.id === active.id);
    const to = siblings.findIndex((item) => item.id === over.id);
    if (from === -1 || to === -1) return;
    const moved = arrayMove(siblings, from, to);
    const before = domains;
    const next =
      parentId === null
        ? moved
        : domains.map((domain) =>
            domain.id === parentId ? { ...domain, children: moved } : domain,
          );

    setDomains(next);
    setError(false);
    startTransition(async () => {
      const result = await reorderAction(
        parentId,
        moved.map((item) => item.id),
      );
      if (!result.ok) {
        setDomains(before);
        setError(true);
      }
    });
  }

  return (
    <section
      aria-label={t.treeLabel}
      className="flex-[999_1_460px] overflow-hidden rounded-[20px] border border-line bg-surface"
    >
      {error ? (
        <div className="p-4">
          <Alert variant="error">
            <AlertDescription className="text-small">{t.moveFailed}</AlertDescription>
          </Alert>
        </div>
      ) : null}
      {domains.length === 0 ? (
        <p className="m-0 p-4 text-body text-ink-muted">{t.empty}</p>
      ) : (
        <DndContext
          id={dndId}
          sensors={sensors}
          collisionDetection={collisionDetection}
          accessibility={{
            announcements,
            screenReaderInstructions: { draggable: dnd.instructions },
          }}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={domains.map((domain) => domain.id)}
            strategy={verticalListSortingStrategy}
          >
            <ul className="m-0 list-none p-0 [&>li:first-child>div:first-child]:border-t-0">
              {domains.map((domain) => (
                <SortableRow
                  key={domain.id}
                  category={domain}
                  editing={domain.id === editingId}
                  reducedMotion={reducedMotion}
                >
                  {domain.children.length > 0 ? (
                    <SortableContext
                      items={domain.children.map((child) => child.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <ul className="m-0 list-none p-0">
                        {domain.children.map((child) => (
                          <SortableRow
                            key={child.id}
                            category={child}
                            nested
                            editing={child.id === editingId}
                            reducedMotion={reducedMotion}
                          />
                        ))}
                      </ul>
                    </SortableContext>
                  ) : null}
                </SortableRow>
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
      {footer}
    </section>
  );
}

function SortableRow({
  category,
  nested = false,
  editing,
  reducedMotion,
  children,
}: {
  category: CategoryNode;
  nested?: boolean;
  editing: boolean;
  reducedMotion: boolean;
  children?: ReactNode;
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
    id: category.id,
    attributes: { roleDescription: dnd.roleDescription },
  });
  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition: reducedMotion ? undefined : transition,
        position: "relative",
        zIndex: isDragging ? 1 : undefined,
      }}
      className={cn("bg-surface", isDragging && "shadow-md opacity-80")}
    >
      <div
        className={cn(
          "flex min-h-13 items-center gap-3 border-t border-surface-sunken pr-4",
          nested ? "pl-11" : "pl-4",
          editing && "bg-declic-soft",
        )}
      >
        <button
          type="button"
          ref={setActivatorNodeRef}
          aria-label={t.drag(category.name)}
          className="-mx-1.5 flex min-h-11 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-sm text-[14px] leading-none text-line-strong active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <span aria-hidden="true">⋮⋮</span>
        </button>
        {nested ? null : (
          <span
            aria-hidden="true"
            className={cn("size-3.5 shrink-0 rounded-[4px]", swatchClasses[category.tone])}
          />
        )}
        <span
          className={cn(
            "min-w-0 flex-1 leading-[1.2] break-words",
            nested ? "text-[15px] font-normal" : "text-[16px] font-semibold",
          )}
        >
          {category.name}
        </span>
        <Link
          href={`${routes.adminCategories}?modifier=${category.id}`}
          aria-label={t.editLabel(category.name)}
          aria-current={editing ? "true" : undefined}
          className="inline-flex min-h-11 items-center text-[14px] leading-none font-semibold text-declic-text hover:text-on-declic-soft"
        >
          {t.edit}
        </Link>
      </div>
      {children}
    </li>
  );
}
