import "server-only";

import { createCore, type AccountMailer } from "@learnity/core";
import { renderPasswordResetEmail, renderVerificationEmail } from "@learnity/emails";
import { nextCookies } from "better-auth/next-js";

import { sendEmail } from "@/lib/email/transport";
import { env } from "@/lib/env";
import { routes } from "@/lib/routes";

const logoUrl = new URL("/email/learnity-logo.png", env.NEXT_PUBLIC_APP_URL).toString();

const mailer: AccountMailer = {
  async sendVerification({ to, name, url }) {
    await sendEmail({
      to,
      type: "verification",
      ...(await renderVerificationEmail({ name, url, logoUrl })),
    });
  },
  async sendPasswordReset({ to, name, url }) {
    await sendEmail({
      to,
      type: "password-reset",
      ...(await renderPasswordResetEmail({ name, url, logoUrl })),
    });
  },
};

/**
 * Modules métier de l'application, créés une fois par processus.
 * Les pages et les Server Actions passent par `core` ; jamais par la base directement.
 */
export const core = createCore({
  databaseUrl: env.DATABASE_URL,
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  google:
    env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET }
      : undefined,
  mailer,
  // Permet à Better Auth de poser le cookie de session depuis une Server Action.
  plugins: [nextCookies()],
  urls: {
    resetPassword: routes.resetPassword,
    emailVerified: routes.verifyEmail,
    afterGoogle: routes.dashboard,
    googleError: `${routes.signIn}?erreur=google`,
  },
});

export const isGoogleEnabled = Boolean(env.GOOGLE_CLIENT_ID);
