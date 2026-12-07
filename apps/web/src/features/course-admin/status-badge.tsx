import type { CourseStatus } from "@learnity/core";
import { Badge } from "@learnity/ui";
import { CircleCheck, PencilLine } from "lucide-react";

import { fr } from "@/messages/fr";

const t = fr.admin.courses.status;

/** Statut d'un cours : icône + texte, jamais la couleur seule. */
export function StatusBadge({ status }: { status: CourseStatus }) {
  return status === "published" ? (
    <Badge variant="success">
      <CircleCheck aria-hidden="true" strokeWidth={2} />
      {t.published}
    </Badge>
  ) : (
    <Badge variant="outline">
      <PencilLine aria-hidden="true" strokeWidth={2} />
      {t.draft}
    </Badge>
  );
}
