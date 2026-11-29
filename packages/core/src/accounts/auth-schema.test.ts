import { getSchema } from "better-auth/db";
import { describe, expect, it } from "vitest";

import { authTableColumns, buildAuthOptions, disabledAuthPaths } from "./auth.repository";

const options = buildAuthOptions({
  secret: "x".repeat(32),
  baseURL: "http://localhost:3000",
  mailer: { sendVerification: async () => undefined, sendPasswordReset: async () => undefined },
});

// Modèle Better Auth → notre table (adaptateur Drizzle avec usePlural: true).
const tableFor: Record<string, keyof ReturnType<typeof authTableColumns>> = {
  user: "users",
  session: "sessions",
  account: "accounts",
  verification: "verifications",
  rateLimit: "rateLimits",
};

describe("AUTH-01 Better Auth schema matches packages/db", () => {
  const expected = getSchema(options);
  const columns = authTableColumns();

  it("maps every Better Auth table to one of ours", () => {
    expect(Object.keys(expected).sort()).toEqual(Object.keys(tableFor).sort());
  });

  it.each(Object.entries(tableFor))(
    "%s : every field expected by Better Auth exists in %s",
    (model, table) => {
      const fields = Object.keys(expected[model]?.fields ?? {});
      const missing = fields.filter((field) => !columns[table].includes(field));
      expect(missing).toEqual([]);
    },
  );
});

describe("NFR-04 Better Auth configuration", () => {
  it("never accepts the role from the browser", () => {
    expect(options.user.additionalFields.role.input).toBe(false);
  });

  it("AUTH-04 password reset link lasts 1 hour", () => {
    expect(options.emailAndPassword.resetPasswordTokenExpiresIn).toBe(3600);
  });

  it("closes the HTTP routes handled by our Server Actions", () => {
    expect(disabledAuthPaths).toEqual(
      expect.arrayContaining([
        "/sign-up/email",
        "/sign-in/email",
        "/request-password-reset",
        "/reset-password",
      ]),
    );
  });

  it("sends no telemetry", () => {
    expect(options.telemetry.enabled).toBe(false);
  });
});
