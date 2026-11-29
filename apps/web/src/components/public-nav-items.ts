import { fr } from "@/messages/fr";
import { routes } from "@/lib/routes";

// Navigation publique de la maquette : Formations · Renforcement (badge UNCHK) · Blog · Premium.
export const publicNavItems = [
  { href: routes.formations, label: fr.publicNav.links.formations, unchk: false },
  { href: routes.renforcement, label: fr.publicNav.links.renforcement, unchk: true },
  { href: routes.blog, label: fr.publicNav.links.blog, unchk: false },
  { href: routes.premium, label: fr.publicNav.links.premium, unchk: false },
] as const;
