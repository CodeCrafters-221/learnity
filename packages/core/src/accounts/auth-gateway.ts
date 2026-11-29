import type { UserGoal } from "./schemas";

/** Utilisateur de la session, tel que le reste de l'application le voit. */
export type SessionUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: "student" | "admin";
  deletedAt: Date | null;
};

/** Contexte d'une requête : les en-têtes portent le cookie de session et l'adresse IP. */
export type RequestContext = { headers: Headers };

/**
 * Ce dont le service a besoin de l'authentification. Implémenté par Better Auth
 * (auth.repository.ts) et remplacé par un faux dans les tests.
 * Les erreurs sont déjà traduites en erreurs métier (EmailAlreadyUsedError, InvalidCredentialsError…).
 */
export type AuthGateway = {
  signUp(
    input: {
      name: string;
      email: string;
      password: string;
      goal: UserGoal;
      /** Page ouverte après un clic sur le lien de vérification envoyé à l'inscription. */
      verificationCallbackURL: string;
    },
    ctx: RequestContext,
  ): Promise<{ userId: string }>;
  signIn(input: { email: string; password: string }, ctx: RequestContext): Promise<void>;
  signInWithGoogle(
    input: { callbackURL: string; errorCallbackURL: string },
    ctx: RequestContext,
  ): Promise<{ url: string }>;
  requestPasswordReset(
    input: { email: string; redirectTo: string },
    ctx: RequestContext,
  ): Promise<void>;
  resetPassword(input: { token: string; newPassword: string }, ctx: RequestContext): Promise<void>;
  sendVerificationEmail(
    input: { email: string; callbackURL: string },
    ctx: RequestContext,
  ): Promise<void>;
  signOut(ctx: RequestContext): Promise<void>;
  getSession(ctx: RequestContext): Promise<SessionUser | null>;
};

/** Envoi des e-mails du compte. Implémenté dans apps/web avec packages/emails (React Email). */
export type AccountMailer = {
  sendVerification(message: { to: string; name: string; url: string }): Promise<void>;
  sendPasswordReset(message: { to: string; name: string; url: string }): Promise<void>;
};
