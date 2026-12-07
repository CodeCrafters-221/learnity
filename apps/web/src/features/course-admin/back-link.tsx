import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

/** « ← Formations » : retour à la liste des cours de l'admin. */
export function BackLink() {
  return (
    <Link
      href={routes.adminCourses}
      className="inline-flex min-h-11 items-center gap-2 self-start text-label font-semibold text-ink no-underline hover:underline"
    >
      <ArrowLeft aria-hidden="true" strokeWidth={2} className="size-4" />
      {fr.admin.courses.back}
    </Link>
  );
}
