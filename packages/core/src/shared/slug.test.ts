import { describe, expect, it } from "vitest";

import { slugify } from "./slug";

describe("CAT-05 slugify", () => {
  it("builds French URLs without accents", () => {
    expect(slugify("Développement web")).toBe("developpement-web");
    expect(slugify("  React : les bases !  ")).toBe("react-les-bases");
    expect(slugify("Node.js & Express")).toBe("node-js-express");
  });

  it("never ends with a dash after truncation", () => {
    const slug = slugify(`${"a".repeat(79)} b`);
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug.endsWith("-")).toBe(false);
  });
});
