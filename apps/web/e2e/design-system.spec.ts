import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("NFR-03 design system page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/dev/ui");
  });

  test("has no WCAG 2.1 AA violation", async ({ page }) => {
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`),
    ).toEqual([]);
  });

  test("never scrolls horizontally (390 px included)", async ({ page }) => {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("copies code and announces it", async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium", "permissions presse-papiers propres à Chromium");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const button = page.getByRole("button", { name: "Copier le code JSX" }).first();
    await button.click();
    await expect(button).toContainText("Copié");
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("useState");
  });

  test("reveals the exercise hint with the keyboard", async ({ page }) => {
    const hint = page.getByText("Voir l'indice");
    await hint.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText("Tu peux appeler setCount")).toBeVisible();
  });

  test("keeps every button at least 44 px high", async ({ page }) => {
    const heights = await page
      .getByRole("button")
      .evaluateAll((buttons) => buttons.map((b) => b.getBoundingClientRect().height));
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
  });
});
