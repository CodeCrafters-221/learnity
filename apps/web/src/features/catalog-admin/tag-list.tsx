import type { Tag } from "@learnity/core";
import { X } from "lucide-react";

import { deleteTagAction } from "@/actions/catalog-admin";
import { fr } from "@/messages/fr";

const t = fr.admin.tags;

/** ADM-08 : tags existants ; la croix retire le tag de tous les cours qui le portent. */
export function TagList({ tags }: { tags: Tag[] }) {
  if (tags.length === 0) return <p className="m-0 text-body text-ink-muted">{t.empty}</p>;
  return (
    <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
      {tags.map((tag) => (
        <li
          key={tag.id}
          className="flex items-center gap-1 rounded-sm bg-surface-sunken py-0.5 pr-0.5 pl-3 text-small font-semibold"
        >
          {tag.name}
          <form action={deleteTagAction}>
            <input type="hidden" name="id" value={tag.id} />
            <button
              type="submit"
              aria-label={t.remove(tag.name)}
              title={t.remove(tag.name)}
              className="flex size-11 cursor-pointer items-center justify-center rounded-sm text-ink-muted hover:bg-line hover:text-ink focus-visible:outline-3 focus-visible:outline-declic"
            >
              <X aria-hidden="true" strokeWidth={2} className="size-4" />
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}
