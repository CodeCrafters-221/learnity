import { describe, expect, it } from "vitest";

import { AccessDeniedError } from "../shared/errors";
import type { SessionUser } from "./auth-gateway";
import { assertAdmin } from "./policies";

const base: SessionUser = {
  id: "user-1",
  name: "Awa Diop",
  email: "awa@exemple.sn",
  emailVerified: true,
  role: "student",
  deletedAt: null,
};

describe("ADM-01 admin guard", () => {
  it("lets an admin through", () => {
    expect(() => assertAdmin({ ...base, role: "admin" })).not.toThrow();
  });

  it("refuses a visitor and asks to sign in", () => {
    expect(() => assertAdmin(null)).toThrowError(
      expect.objectContaining({ reason: "login_required" }),
    );
  });

  it("refuses a student", () => {
    expect(() => assertAdmin(base)).toThrowError(AccessDeniedError);
    expect(() => assertAdmin(base)).toThrowError(
      expect.objectContaining({ reason: "admin_required" }),
    );
  });

  it("refuses a soft-deleted admin", () => {
    expect(() => assertAdmin({ ...base, role: "admin", deletedAt: new Date() })).toThrowError(
      expect.objectContaining({ reason: "login_required" }),
    );
  });
});
