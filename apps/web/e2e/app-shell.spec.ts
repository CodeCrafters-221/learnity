import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { demo, signIn, useFreshIp } from "./fixtures";

const isMobile = (projectName: string) => projectName === "mobile-390";

const publicPages = [
  "/",
  "/formations",
  "/renforcement",
  "/premium",
  "/blog",
  "/a-propos",
  "/contact",
  "/cgu",
  "/confidentialite",
];
const learnerPages = ["/tableau-de-bord", "/mes-cours", "/profil", "/renforcement/mon-semestre"];

async function expectAccessibleAndContained(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`),
  ).toEqual([]);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

async function expectPlaceholder(page: Page, path: string) {
  const response = await page.goto(path);
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/Learnity/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("Bientôt", { exact: true })).toBeVisible();
  await expectAccessibleAndContained(page);
}

test.beforeEach(async ({ page }) => {
  await useFreshIp(page);
});

test.describe("WEB-04 public placeholder pages", () => {
  for (const path of publicPages) {
    test(`${path} answers with a titled, accessible page`, async ({ page }) => {
      await expectPlaceholder(page, path);
    });
  }
});

test.describe("WEB-04 learner placeholder pages (signed in)", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, demo.student.email);
  });

  for (const path of learnerPages) {
    test(`${path} answers with a titled, accessible page`, async ({ page }) => {
      await expectPlaceholder(page, path);
    });
  }

  test("REN-16 reinforcement pages state independence from UNCHK", async ({ page }) => {
    for (const path of ["/renforcement", "/renforcement/mon-semestre"]) {
      await page.goto(path);
      await expect(page.getByText("Learnity est indépendant de l'UNCHK.")).toBeVisible();
    }
  });
});

test.describe("WEB-04 public navigation", () => {
  test("shows Formations · Renforcement (UNCHK) · Blog · Premium", async ({ page }, testInfo) => {
    await page.goto("/premium");
    const nav = page.getByRole("navigation", { name: "Navigation principale" });
    if (isMobile(testInfo.project.name)) {
      await nav.getByRole("button", { name: "Ouvrir le menu" }).click();
    }
    for (const name of ["Formations", "Renforcement UNCHK", "Blog", "Premium"]) {
      await expect(nav.getByRole("link", { name, exact: true })).toBeVisible();
    }
    await expect(nav.getByRole("link", { name: "Premium", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(nav.getByRole("link", { name: "Connexion" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "S'inscrire" })).toBeVisible();
  });

  test("mobile menu opens, closes with Escape and gives focus back", async ({ page }, testInfo) => {
    test.skip(!isMobile(testInfo.project.name), "menu présent sous 1024 px");
    await page.goto("/");
    const button = page.getByRole("button", { name: "Ouvrir le menu" });
    await button.click();
    await expect(page.getByRole("button", { name: "Fermer le menu" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await page.keyboard.press("Escape");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button).toBeFocused();
    await expect(
      page
        .getByRole("navigation", { name: "Navigation principale" })
        .getByRole("link", { name: "Blog", exact: true }),
    ).toBeHidden();
  });

  test("mobile menu closes after following a link", async ({ page }, testInfo) => {
    test.skip(!isMobile(testInfo.project.name), "menu présent sous 1024 px");
    await page.goto("/");
    await page.getByRole("button", { name: "Ouvrir le menu" }).click();
    await page
      .getByRole("navigation", { name: "Navigation principale" })
      .getByRole("link", { name: "Blog", exact: true })
      .click();
    await expect(page).toHaveURL(/\/blog$/);
    await expect(page.getByRole("button", { name: "Ouvrir le menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  test("skip link is the first stop of the keyboard", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Aller au contenu" })).toBeFocused();
  });
});

test.describe("WEB-04 learner navigation", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, demo.student.email);
  });

  test("uses a sidebar on desktop and a bottom bar on mobile", async ({ page }, testInfo) => {
    await page.goto("/mes-cours");
    const sidebar = page.getByRole("navigation", { name: "Espace apprenant" });
    const tabBar = page.getByRole("navigation", { name: "Navigation", exact: true });
    if (isMobile(testInfo.project.name)) {
      await expect(tabBar).toBeVisible();
      await expect(sidebar).toBeHidden();
      for (const name of ["Accueil", "Formations", "Renforcement", "Mes cours", "Profil"]) {
        await expect(tabBar.getByRole("link", { name, exact: true })).toBeVisible();
      }
      await expect(tabBar.getByRole("link", { name: "Mes cours" })).toHaveAttribute(
        "aria-current",
        "page",
      );
    } else {
      await expect(sidebar).toBeVisible();
      await expect(tabBar).toBeHidden();
      await expect(sidebar.getByRole("link", { name: "Mes cours" })).toHaveAttribute(
        "aria-current",
        "page",
      );
    }
  });

  test("bottom bar never hides the end of the page content", async ({ page }, testInfo) => {
    test.skip(!isMobile(testInfo.project.name), "barre du bas sous 768 px");
    await page.goto("/profil");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const intro = page.getByText("Ton objectif, ton niveau et ton profil académique.");
    const introBox = await intro.boundingBox();
    const barBox = await page
      .getByRole("navigation", { name: "Navigation", exact: true })
      .boundingBox();
    expect(introBox && barBox && introBox.y + introBox.height <= barBox.y).toBe(true);
  });
});

test("unknown pages show the French 404", async ({ page }) => {
  const response = await page.goto("/cette-page-n-existe-pas");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "Retour à l'accueil" })).toBeVisible();
});
