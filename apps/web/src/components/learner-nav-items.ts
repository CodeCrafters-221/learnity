import { BookOpen, GraduationCap, House, Library, UserRound, type LucideIcon } from "lucide-react";

import { routes } from "@/lib/routes";
import { fr } from "@/messages/fr";

type LearnerNavItem = {
  href: string;
  /** Libellé de la barre latérale (desktop). */
  label: string;
  /** Libellé court de la barre du bas (mobile), si différent. */
  shortLabel: string;
  icon: LucideIcon;
};

// Barre mobile d'AGENTS.md : Accueil · Formations · Renforcement · Mes cours · Profil.
// La barre latérale reprend les mêmes entrées ; Mes quiz, Classement et Abonnement (maquette)
// s'ajouteront avec leurs pages.
export const learnerNavItems: LearnerNavItem[] = [
  {
    href: routes.dashboard,
    label: fr.learnerNav.links.dashboard,
    shortLabel: fr.learnerNav.links.home,
    icon: House,
  },
  {
    href: routes.formations,
    label: fr.learnerNav.links.formations,
    shortLabel: fr.learnerNav.links.formations,
    icon: BookOpen,
  },
  {
    href: routes.mySemester,
    label: fr.learnerNav.links.renforcement,
    shortLabel: fr.learnerNav.links.renforcementShort,
    icon: GraduationCap,
  },
  {
    href: routes.courses,
    label: fr.learnerNav.links.courses,
    shortLabel: fr.learnerNav.links.courses,
    icon: Library,
  },
  {
    href: routes.profile,
    label: fr.learnerNav.links.profile,
    shortLabel: fr.learnerNav.links.profile,
    icon: UserRound,
  },
];
