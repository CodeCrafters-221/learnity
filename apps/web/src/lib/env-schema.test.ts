import { describe, expect, it } from "vitest";

import { parseEnv } from "./env-schema";

const valid = {
  DATABASE_URL: "postgresql://user:pass@localhost:5432/learnity",
  BETTER_AUTH_SECRET: "a".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3000",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
};

describe("NFR-04 environment validation", () => {
  it("accepts a minimal local configuration and applies defaults", () => {
    const env = parseEnv(valid);
    expect(env.EMAIL_TRANSPORT).toBe("console");
    expect(env.NODE_ENV).toBe("development");
  });

  it("lists every missing variable in one error", () => {
    expect(() => parseEnv({})).toThrowError(
      /DATABASE_URL : Obligatoire\.[\s\S]*BETTER_AUTH_SECRET : Obligatoire\./,
    );
  });

  it("treats empty values as missing", () => {
    expect(() => parseEnv({ ...valid, DATABASE_URL: "" })).toThrowError(/DATABASE_URL/);
  });

  it("rejects a non-Postgres database URL", () => {
    expect(() => parseEnv({ ...valid, DATABASE_URL: "mysql://localhost/db" })).toThrowError(
      /postgres/,
    );
  });

  it("rejects a short auth secret", () => {
    expect(() => parseEnv({ ...valid, BETTER_AUTH_SECRET: "court" })).toThrowError(
      /BETTER_AUTH_SECRET/,
    );
  });

  it("requires both Google credentials or none", () => {
    expect(() => parseEnv({ ...valid, GOOGLE_CLIENT_ID: "id" })).toThrowError(
      /GOOGLE_CLIENT_SECRET/,
    );
  });

  it("requires a Resend key when the Resend transport is selected", () => {
    expect(() => parseEnv({ ...valid, EMAIL_TRANSPORT: "resend" })).toThrowError(/RESEND_API_KEY/);
  });

  it("refuses the console e-mail transport in production", () => {
    expect(() => parseEnv({ ...valid, VERCEL_ENV: "production" })).toThrowError(/EMAIL_TRANSPORT/);
  });
});
