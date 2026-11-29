// Better Auth branché sur notre base (docs/adr/0001-authentification.md).
// Fichier « repository » : c'est ici, et seulement ici dans le module, que l'authentification
// touche PostgreSQL (via l'adaptateur Drizzle).
import {
  accounts,
  getTableColumns,
  rateLimits,
  sessions,
  users,
  verifications,
} from "@learnity/db";
import { betterAuth, type BetterAuthOptions, type BetterAuthPlugin } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { isAPIError } from "better-auth/api";
import { z } from "zod";

import { getDatabase } from "../shared/database.repository";
import {
  EmailAlreadyUsedError,
  InvalidCredentialsError,
  InvalidTokenError,
  ValidationError,
} from "../shared/errors";
import type { AccountMailer, AuthGateway, SessionUser } from "./auth-gateway";

export type AuthConfig = {
  databaseUrl: string;
  secret: string;
  baseURL: string;
  google?: { clientId: string; clientSecret: string };
  mailer: AccountMailer;
  /** Plugins fournis par l'application (ex. nextCookies de better-auth/next-js). */
  plugins?: BetterAuthPlugin[];
};

export const authSchema = { users, sessions, accounts, verifications, rateLimits };

/** Colonnes (noms TypeScript) de nos tables d'auth, pour vérifier qu'elles couvrent Better Auth. */
export function authTableColumns(): Record<keyof typeof authSchema, string[]> {
  return {
    users: Object.keys(getTableColumns(users)),
    sessions: Object.keys(getTableColumns(sessions)),
    accounts: Object.keys(getTableColumns(accounts)),
    verifications: Object.keys(getTableColumns(verifications)),
    rateLimits: Object.keys(getTableColumns(rateLimits)),
  };
}

// Routes HTTP de Better Auth que l'on ferme : inscription, connexion et mot de passe passent par
// nos Server Actions (Zod, limitation de débit, profil académique). Les liens envoyés par e-mail
// (/verify-email, /reset-password/:token) et le retour de Google restent ouverts.
export const disabledAuthPaths = [
  "/sign-up/email",
  "/sign-in/email",
  "/request-password-reset",
  "/forget-password",
  "/reset-password",
  "/send-verification-email",
];

/** Options Better Auth, sans la base (séparées pour pouvoir les vérifier dans les tests). */
export function buildAuthOptions(config: Omit<AuthConfig, "databaseUrl">) {
  return {
    appName: "Learnity",
    secret: config.secret,
    baseURL: config.baseURL,
    telemetry: { enabled: false },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      // AUTH-02 : les aperçus restent accessibles avant la vérification ; le paiement l'exigera.
      requireEmailVerification: false,
      autoSignIn: true,
      // AUTH-04 : lien de réinitialisation valable 1 heure.
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await config.mailer.sendPasswordReset({ to: user.email, name: user.name, url });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      expiresIn: 24 * 60 * 60,
      sendVerificationEmail: async ({ user, url }) => {
        await config.mailer.sendVerification({ to: user.email, name: user.name, url });
      },
    },
    socialProviders: config.google
      ? {
          google: {
            clientId: config.google.clientId,
            clientSecret: config.google.clientSecret,
            prompt: "select_account",
          },
        }
      : {},
    user: {
      additionalFields: {
        // input: false — jamais accepté depuis le navigateur : personne ne s'inscrit admin.
        role: { type: "string", input: false, required: false, defaultValue: "student" },
        goal: { type: "string", input: true, required: false },
        level: { type: "string", input: false, required: false },
        xpTotal: { type: "number", input: false, required: false, defaultValue: 0 },
        deletedAt: { type: "date", input: false, required: false },
      },
    },
    // Limitation intégrée pour les routes HTTP restées ouvertes ; stockée en base (serverless).
    rateLimit: { enabled: true, storage: "database", window: 60, max: 60 },
    disabledPaths: disabledAuthPaths,
    advanced: {
      // Vercel renseigne x-real-ip et x-forwarded-for ; ils ne viennent pas du client.
      ipAddress: { ipAddressHeaders: ["x-real-ip", "x-forwarded-for"] },
    },
    plugins: config.plugins ?? [],
  } satisfies BetterAuthOptions;
}

export function createAuth(config: AuthConfig) {
  const db = getDatabase(config.databaseUrl);
  return betterAuth({
    ...buildAuthOptions(config),
    database: drizzleAdapter(db, {
      provider: "pg",
      usePlural: true,
      schema: authSchema,
      transaction: true,
    }),
  });
}

export type Auth = ReturnType<typeof createAuth>;

const sessionUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  emailVerified: z.boolean(),
  role: z.enum(["student", "admin"]).catch("student"),
  deletedAt: z.coerce
    .date()
    .nullish()
    .transform((value) => value ?? null),
});

function errorCode(error: unknown): string | undefined {
  if (!isAPIError(error)) return undefined;
  const body: unknown = error.body;
  const parsed = z.object({ code: z.string() }).safeParse(body);
  return parsed.success ? parsed.data.code : undefined;
}

/** Adaptateur : l'API de Better Auth vue comme notre AuthGateway, erreurs traduites. */
export function createAuthGateway(auth: Auth): AuthGateway {
  return {
    async signUp({ name, email, password, goal, verificationCallbackURL }, { headers }) {
      try {
        const result = await auth.api.signUpEmail({
          body: { name, email, password, goal, callbackURL: verificationCallbackURL },
          headers,
        });
        return { userId: result.user.id };
      } catch (error) {
        const code = errorCode(error);
        if (code?.startsWith("USER_ALREADY_EXISTS")) throw new EmailAlreadyUsedError();
        if (code === "PASSWORD_TOO_SHORT")
          throw new ValidationError("8 caractères minimum.", "password");
        if (code === "INVALID_EMAIL")
          throw new ValidationError("Cette adresse e-mail n'est pas valide.", "email");
        throw error;
      }
    },

    async signIn({ email, password }, { headers }) {
      try {
        await auth.api.signInEmail({ body: { email, password, rememberMe: true }, headers });
      } catch (error) {
        const code = errorCode(error);
        if (
          code === "INVALID_EMAIL_OR_PASSWORD" ||
          code === "INVALID_EMAIL" ||
          code === "INVALID_PASSWORD"
        ) {
          throw new InvalidCredentialsError();
        }
        throw error;
      }
    },

    async signInWithGoogle({ callbackURL, errorCallbackURL }, { headers }) {
      const result = await auth.api.signInSocial({
        body: { provider: "google", callbackURL, errorCallbackURL },
        headers,
      });
      if (!result.url) throw new Error("Google n'a pas renvoyé d'URL de connexion.");
      return { url: result.url };
    },

    async requestPasswordReset({ email, redirectTo }, { headers }) {
      // Better Auth répond pareil que le compte existe ou non (AUTH-04).
      await auth.api.requestPasswordReset({ body: { email, redirectTo }, headers });
    },

    async resetPassword({ token, newPassword }, { headers }) {
      try {
        await auth.api.resetPassword({ body: { token, newPassword }, headers });
      } catch (error) {
        const code = errorCode(error);
        if (code === "INVALID_TOKEN" || code === "TOKEN_EXPIRED") throw new InvalidTokenError();
        if (code === "PASSWORD_TOO_SHORT")
          throw new ValidationError("8 caractères minimum.", "password");
        throw error;
      }
    },

    async sendVerificationEmail({ email, callbackURL }, { headers }) {
      await auth.api.sendVerificationEmail({ body: { email, callbackURL }, headers });
    },

    async signOut({ headers }) {
      await auth.api.signOut({ headers });
    },

    async getSession({ headers }): Promise<SessionUser | null> {
      const session = await auth.api.getSession({ headers });
      if (!session) return null;
      return sessionUserSchema.parse(session.user);
    },
  };
}
