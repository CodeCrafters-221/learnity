import type { CategoryNode } from "@learnity/core";
import { Button, cn } from "@learnity/ui";
import { ChevronDown, ChevronUp, Pencil } from "lucide-react";
import Link from "next/link";

import { moveCategoryAction } from "@/actions/catalog-admin";
import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

import { toneClasses } from "./tone";

const t = fr.admin.categories;

/** ADM-08 : arbre domaine › technologie, avec « Monter / Descendre » et « Modifier ». */
export function CategoryTree({ tree, editingId }: { tree: CategoryNode[]; editingId?: string }) {
  if (tree.length === 0) return <p className="m-0 p-4 text-body text-ink-muted">{t.empty}</p>;
  return (
    <ul className="m-0 list-none p-0">
      {tree.map((domain, index) => (
        <li key={domain.id}>
          <CategoryRow
            category={domain}
            path={`${routes.catalog}/${domain.slug}`}
            isFirst={index === 0}
            isLast={index === tree.length - 1}
            editing={domain.id === editingId}
          />
          {domain.children.length > 0 ? (
            <ul className="m-0 list-none p-0">
              {domain.children.map((technology, childIndex) => (
                <li key={technology.id}>
                  <CategoryRow
                    category={technology}
                    path={`${routes.catalog}/${domain.slug}/${technology.slug}`}
                    nested
                    isFirst={childIndex === 0}
                    isLast={childIndex === domain.children.length - 1}
                    editing={technology.id === editingId}
                  />
                </li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

type CategoryRowProps = {
  category: CategoryNode;
  /** URL publique de la catégorie (CAT-05). */
  path: string;
  nested?: boolean;
  isFirst: boolean;
  isLast: boolean;
  editing: boolean;
};

function CategoryRow({
  category,
  path,
  nested = false,
  isFirst,
  isLast,
  editing,
}: CategoryRowProps) {
  return (
    <div
      className={cn(
        "flex min-h-14 items-center gap-2 border-t border-surface-sunken py-1.5 pr-1 pl-3 sm:gap-3 sm:pr-2 sm:pl-4",
        nested && "pl-6 sm:pl-8 md:pl-12",
        editing && "bg-declic-soft",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-sm font-mono text-small font-semibold",
          toneClasses[category.tone],
        )}
      >
        {category.glyph}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Le nom passe à la ligne plutôt que d'être coupé : à 390 px, il doit rester lisible. */}
        <span className={cn("text-body break-words", nested ? "font-normal" : "font-semibold")}>
          {category.name}
        </span>
        <span className="text-small text-ink-muted">
          {/* L'URL publique ne tient pas à 390 px : on la garde pour les écrans plus larges. */}
          <span className="hidden break-all sm:inline">{path} · </span>
          {t.courseCount(category.courseCount)}
        </span>
      </div>
      <MoveButton category={category} direction="up" disabled={isFirst} />
      <MoveButton category={category} direction="down" disabled={isLast} />
      <Link
        href={`${routes.adminCategories}?modifier=${category.id}`}
        aria-label={t.editLabel(category.name)}
        aria-current={editing ? "true" : undefined}
        title={t.editLabel(category.name)}
        className="inline-flex min-h-11 min-w-11 items-center justify-center text-label font-semibold sm:px-2"
      >
        {/* Sous 640 px, une icône : la place va au nom de la catégorie. */}
        <Pencil aria-hidden="true" strokeWidth={2} className="size-5 sm:hidden" />
        <span className="hidden sm:inline">{t.edit}</span>
      </Link>
    </div>
  );
}

function MoveButton({
  category,
  direction,
  disabled,
}: {
  category: CategoryNode;
  direction: "up" | "down";
  disabled: boolean;
}) {
  const Icon = direction === "up" ? ChevronUp : ChevronDown;
  const label = direction === "up" ? t.moveUp(category.name) : t.moveDown(category.name);
  return (
    <form action={moveCategoryAction}>
      <input type="hidden" name="id" value={category.id} />
      <input type="hidden" name="direction" value={direction} />
      <Button
        type="submit"
        variant="ghost"
        size="sm"
        aria-label={label}
        title={label}
        disabled={disabled}
        className="w-11 px-0"
      >
        <Icon aria-hidden="true" strokeWidth={2} />
      </Button>
    </form>
  );
}
