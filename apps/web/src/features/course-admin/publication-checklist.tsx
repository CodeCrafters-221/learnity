import type { ChecklistItem } from "@learnity/core";
import { cn } from "@learnity/ui";
import { CircleCheck, CircleDashed } from "lucide-react";

import { fr } from "@/messages/fr";

const t = fr.admin.courses;

/** ADM-03 : liste « Avant de publier », calculée par core. Fait / à faire = icône + texte. */
export function PublicationChecklist({ items }: { items: ChecklistItem[] }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {items.map((item) => (
        <li key={item.id} className="flex items-start gap-2.5 text-small">
          {item.done ? (
            <CircleCheck
              aria-hidden="true"
              strokeWidth={2}
              className="mt-0.5 size-4.5 shrink-0 text-success"
            />
          ) : (
            <CircleDashed
              aria-hidden="true"
              strokeWidth={2}
              className="mt-0.5 size-4.5 shrink-0 text-ink-muted"
            />
          )}
          <span className={cn(item.done ? "text-ink" : "text-ink-muted")}>
            <span className="sr-only">{item.done ? t.checklistDone : t.checklistTodo} : </span>
            {item.label}
          </span>
        </li>
      ))}
    </ul>
  );
}
