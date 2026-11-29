import { describe, expect, it } from "vitest";

import { cn } from "./cn";

describe("cn", () => {
  it("keeps a text color next to a brand text size", () => {
    expect(cn("text-ink", "text-h1")).toBe("text-ink text-h1");
  });

  it("lets the last conflicting class win", () => {
    expect(cn("bg-ink", "bg-surface")).toBe("bg-surface");
    expect(cn("rounded-md", "rounded-pill")).toBe("rounded-pill");
    expect(cn("text-body", "text-small")).toBe("text-small");
  });
});
