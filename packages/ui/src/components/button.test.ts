import { describe, expect, it } from "vitest";

import { buttonVariants } from "./button";

describe("NFR-03 buttonVariants for links styled as buttons", () => {
  it("keeps the secondary border instead of the transparent base border", () => {
    const classes = buttonVariants({ variant: "secondary" }).split(" ");
    expect(classes).toContain("border-line-strong");
    expect(classes).not.toContain("border-transparent");
  });

  it("keeps the transparent border when the variant has none", () => {
    expect(buttonVariants({ variant: "primary" }).split(" ")).toContain("border-transparent");
  });
});
