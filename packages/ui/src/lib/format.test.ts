import { describe, expect, it } from "vitest";

import { formatFcfa } from "./format";

const NBSP = String.fromCharCode(0xa0); // espace insécable
const NNBSP = String.fromCharCode(0x202f); // espace fine insécable (séparateur de milliers fr-FR)

describe("formatFcfa", () => {
  it("formats whole FCFA amounts with non-breaking spaces", () => {
    expect(formatFcfa(3500)).toBe(`3${NNBSP}500${NBSP}FCFA`);
    expect(formatFcfa(0)).toBe(`0${NBSP}FCFA`);
  });

  it("refuses decimals: FCFA has no cents", () => {
    expect(() => formatFcfa(3500.5)).toThrowError();
  });
});
