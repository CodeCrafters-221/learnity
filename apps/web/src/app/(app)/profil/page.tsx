import type { Metadata } from "next";

import { ComingSoon } from "@/components/coming-soon";
import { SignOutButton } from "@/features/auth/account-actions";
import { fr } from "@/messages/fr";

export const metadata: Metadata = { title: fr.pages.profile.title };

export default function ProfilePage() {
  return (
    <ComingSoon title={fr.pages.profile.title} intro={fr.pages.profile.intro}>
      <SignOutButton />
    </ComingSoon>
  );
}
