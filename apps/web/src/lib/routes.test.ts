import { describe, expect, it } from "vitest";

import { isActivePath, routes } from "./routes";

describe("WEB-04 navigation active state", () => {
  it("marks the home link active only on the home page", () => {
    expect(isActivePath("/", routes.home)).toBe(true);
    expect(isActivePath("/formations", routes.home)).toBe(false);
  });

  it("marks a section active on its sub-pages", () => {
    expect(isActivePath("/renforcement/mon-semestre", routes.mySemester)).toBe(true);
    expect(isActivePath("/renforcement/mon-semestre", routes.renforcement)).toBe(true);
  });

  it("does not confuse routes that share a prefix", () => {
    expect(isActivePath("/profil-public", routes.profile)).toBe(false);
  });
});
