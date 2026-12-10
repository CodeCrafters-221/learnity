import type { ChecklistItem } from "@learnity/core";
import { cn } from "@learnity/ui";

import { fr } from "@/messages/fr";

const t = fr.admin.courses.checklist;

/**
 * ADM-03 : liste « Avant de publier », calculée par core. Comme la maquette : ✓ vert ou ✕ rouge,
 * doublés d'un texte pour les lecteurs d'écran (jamais la couleur seule).
 */
export function PublicationChecklist({ items }: { items: ChecklistItem[] }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-[14px] leading-[1.4]">
      {items.map((item) => (
        <li key={item.id} className="flex gap-2">
          <span
            aria-hidden="true"
            className={cn("font-bold", item.done ? "text-success" : "text-error")}
          >
            {item.done ? "✓" : "✕"}
          </span>
          <span>
            <span className="sr-only">{item.done ? t.done : t.todo} : </span>
            {item.label}
          </span>
        </li>
      ))}
    </ul>
  );
}
