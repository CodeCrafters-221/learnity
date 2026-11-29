import { Badge } from "@learnity/ui";
import type { Metadata } from "next";

import { VerifyEmailBanner } from "@/features/auth/account-actions";
import { core } from "@/lib/server";
import { requireUser } from "@/lib/session";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.pages.dashboard.title };

// Tableau de bord provisoire : le vrai (STU-01, REN-12) arrive au sprint 2.
export default async function DashboardPage() {
  const user = await requireUser();
  const semester = await core.academic.getProfileSummary(user.id);
  return (
    <section className="flex flex-col items-start gap-6 py-12 md:py-24">
      <Badge variant="declic">{fr.common.soon}</Badge>
      <h1 className="text-h1 md:text-display-l">{fr.auth.dashboard.greeting(user.name)}</h1>
      <p className="m-0 max-w-[60ch] text-body-l text-ink-muted">{fr.pages.dashboard.intro}</p>
      {user.emailVerified ? null : (
        <div className="w-full max-w-[640px]">
          <VerifyEmailBanner email={user.email} />
        </div>
      )}
      {semester ? (
        <div className="flex flex-col gap-1 rounded-lg border border-line bg-surface px-5 py-4">
          <p className="m-0 text-overline text-ink-muted uppercase">{fr.auth.dashboard.semester}</p>
          <p className="m-0 font-display text-h3">{fr.auth.dashboard.semesterValue(semester)}</p>
          <p className="m-0 text-small text-ink-muted">{semester.program}</p>
        </div>
      ) : null}
    </section>
  );
}
