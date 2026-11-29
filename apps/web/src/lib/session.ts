import "server-only";

import {
  assertAdmin,
  AccessDeniedError,
  type ActionContext,
  type SessionUser,
} from "@learnity/core";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { routes } from "@/lib/routes";
import { core } from "@/lib/server";

/** Contexte des Server Actions : en-têtes (cookie de session) et IP pour la limitation de débit. */
export async function actionContext(): Promise<ActionContext> {
  const requestHeaders = await headers();
  // Sur Vercel, x-real-ip et x-forwarded-for sont posés par la plateforme, pas par le client.
  const ip =
    requestHeaders.get("x-real-ip") ??
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  return { headers: requestHeaders, ip };
}

/** Utilisateur connecté, lu une seule fois par requête (layout + page partagent le résultat). */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  return core.accounts.getCurrentUser({ headers: await headers() });
});

/** Espace apprenant : un visiteur est envoyé vers la connexion, puis ramené à la page demandée. */
export async function requireUser(returnTo: string = routes.dashboard): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`${routes.signIn}?redirection=${encodeURIComponent(returnTo)}`);
  return user;
}

/**
 * ADM-01 : garde du layout admin et de chaque Server Action d'administration.
 * Visiteur → page de connexion ; compte connecté non admin → 404 (on ne révèle pas l'espace).
 */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  try {
    assertAdmin(user);
    return user;
  } catch (error) {
    if (error instanceof AccessDeniedError && error.reason === "login_required") {
      redirect(`${routes.signIn}?redirection=${encodeURIComponent(routes.admin)}`);
    }
    notFound();
  }
}
