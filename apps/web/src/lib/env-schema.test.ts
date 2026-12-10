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

  it("uses the branch URL on a Vercel preview when the app URLs are not set", () => {
    const { BETTER_AUTH_URL: _auth, NEXT_PUBLIC_APP_URL: _app, ...rest } = valid;
    const env = parseEnv({
      ...rest,
      VERCEL_ENV: "preview",
      VERCEL_BRANCH_URL: "learnity-git-feat-x.vercel.app",
    });
    expect(env.BETTER_AUTH_URL).toBe("https://learnity-git-feat-x.vercel.app");
    expect(env.NEXT_PUBLIC_APP_URL).toBe("https://learnity-git-feat-x.vercel.app");
  });

  it("never guesses the URLs in production", () => {
    const { BETTER_AUTH_URL: _auth, ...rest } = valid;
    expect(() =>
      parseEnv({
        ...rest,
        VERCEL_ENV: "production",
        EMAIL_TRANSPORT: "resend",
        RESEND_API_KEY: "re_x",
        VERCEL_BRANCH_URL: "x.vercel.app",
      }),
    ).toThrowError(/BETTER_AUTH_URL/);
  });

  it("ADM-05 stores files on local disk by default, with the fake video host", () => {
    const env = parseEnv(valid);
    expect(env.STORAGE_DRIVER).toBe("local");
    expect(env.STORAGE_LOCAL_DIR).toBe(".storage");
    expect(env.VIDEO_PROVIDER).toBe("fake");
  });

  it("ADM-05 requires every R2 variable when STORAGE_DRIVER=r2", () => {
    expect(() => parseEnv({ ...valid, STORAGE_DRIVER: "r2", R2_BUCKET: "learnity" })).toThrowError(
      /R2_ACCOUNT_ID[\s\S]*R2_ACCESS_KEY_ID[\s\S]*R2_SECRET_ACCESS_KEY/,
    );
    const env = parseEnv({
      ...valid,
      STORAGE_DRIVER: "r2",
      R2_ACCOUNT_ID: "compte",
      R2_ACCESS_KEY_ID: "cle",
      R2_SECRET_ACCESS_KEY: "secret",
      R2_BUCKET: "learnity",
    });
    expect(env.STORAGE_DRIVER).toBe("r2");
  });
});
