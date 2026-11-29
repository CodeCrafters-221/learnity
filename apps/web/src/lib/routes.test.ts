import { describe, expect, it } from "vitest";

import { isActivePath, routes, safeRedirect } from "./routes";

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

describe("NFR-04 redirect after sign in", () => {
  it("keeps an internal path", () => {
    expect(safeRedirect("/mes-cours")).toBe("/mes-cours");
  });

  it("refuses external or protocol-relative addresses", () => {
    expect(safeRedirect("https://exemple.com")).toBe(routes.dashboard);
    expect(safeRedirect("//exemple.com")).toBe(routes.dashboard);
    expect(safeRedirect("/\\exemple.com")).toBe(routes.dashboard);
    expect(safeRedirect(undefined)).toBe(routes.dashboard);
  });
});
