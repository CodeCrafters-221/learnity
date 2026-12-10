import type { CourseStatus } from "@learnity/core";
import { cn } from "@learnity/ui";

import { fr } from "@/messages/fr";

const t = fr.admin.courses.status;

/** Statut d'un cours, en pastille comme la maquette « Admin » ; le libellé dit le statut. */
export function StatusBadge({ status }: { status: CourseStatus }) {
  return (
    <span
      className={cn(
        "inline-block rounded-[6px] px-[9px] py-1.5 text-[12px] leading-none font-semibold whitespace-nowrap",
        status === "published"
          ? "bg-success-soft text-success"
          : "bg-surface-sunken text-ink-muted",
      )}
    >
      {status === "published" ? t.published : t.draft}
    </span>
  );
}
