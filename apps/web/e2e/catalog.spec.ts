import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { demo, signIn, useFreshIp } from "./fixtures";

// CAT-02 à CAT-05 : catalogue public et fiche cours, lu sur le seed (« HTML et CSS : tes premiers pas »,
// débutant ; « React pour débutants », intermédiaire). Chaque test d'écriture crée son brouillon.
const server = expect.configure({ timeout: 15_000 });
const unique = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

async function expectAccessible(page: Page) {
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

const cards = (page: Page) => page.getByRole("main").getByRole("heading", { level: 3 });

/** Sous 768 px, les filtres sont repliés derrière « Filtres ». */
async function openFilters(page: Page) {
  const toggle = page.getByRole("button", { name: /^Filtres/ });
  if (await toggle.isVisible()) await toggle.click();
}

test.beforeEach(async ({ page }) => {
  await useFreshIp(page);
});

test.describe("CAT-02 public catalog", () => {
  test("CAT-05 redirects /formations to /cours (308)", async ({ page }) => {
    const response = await page.request.get("/formations", { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(response.headers()["location"]).toBe("/cours");
  });

  test("CAT-02 lists published courses and filters them through the URL, accessibly", async ({
    page,
  }) => {
    await page.goto("/cours");
    await expect(
      page.getByRole("heading", { level: 1, name: "Toutes les formations" }),
    ).toBeVisible();
    await expect(cards(page).filter({ hasText: "React pour débutants" })).toBeVisible();
    await expect(cards(page).filter({ hasText: "HTML et CSS : tes premiers pas" })).toBeVisible();
    await expectAccessible(page);

    // Niveau « Débutant » : l'URL porte le filtre, la liste suit.
    await openFilters(page);
    await page.getByRole("checkbox", { name: "Débutant" }).check();
    await server(page).toHaveURL(/\/cours\?niveau=debutant$/);
    await server(cards(page).filter({ hasText: "React pour débutants" })).toHaveCount(0);
    await expect(cards(page).filter({ hasText: "HTML et CSS : tes premiers pas" })).toBeVisible();

    // L'URL se partage : rechargée, elle garde le filtre coché.
    await page.reload();
    await openFilters(page);
    await expect(page.getByRole("checkbox", { name: "Débutant" })).toBeChecked();

    // Domaine puis technologie : /cours/developpement-web, /cours/react → adresse complète.
    await page
      .getByRole("navigation", { name: "Filtrer par domaine" })
      .getByRole("link", { name: "Développement web" })
      .click();
    await server(page).toHaveURL(/\/cours\/developpement-web\?niveau=debutant$/);
    await expect(page.getByRole("heading", { level: 1, name: "Développement web" })).toBeVisible();
    await page.goto("/cours/react");
    await server(page).toHaveURL(/\/cours\/developpement-web\/react$/);
    await expect(page.getByRole("heading", { level: 1, name: "React" })).toBeVisible();
    await expect(cards(page)).toHaveText(["React pour débutants"]);
    await expectAccessible(page);

    expect((await page.request.get("/cours/inconnu-du-catalogue")).status()).toBe(404);
  });

  test("CAT-03 searches courses in French, with filters kept", async ({ page }) => {
    await page.goto("/cours");
    const search = page.getByRole("searchbox", { name: "Rechercher un cours, une technologie…" });
    // « composants » (pluriel) trouve « composant » : racinisation du français.
    await search.fill("composants");
    await search.press("Enter");
    await server(page).toHaveURL(/\/cours\?q=composants$/);
    await expect(page.getByRole("status").filter({ hasText: "pour « composants »" })).toBeVisible();
    await expect(cards(page)).toHaveText(["React pour débutants"]);

    await search.fill("zzzz introuvable");
    await search.press("Enter");
    await server(page.getByText("Aucun cours ne correspond à ces filtres.")).toBeVisible();
    await page.getByRole("link", { name: "Voir toutes les formations" }).click();
    await server(page).toHaveURL(/\/cours$/);
  });

  test("CAT-02 shows an announced draft as a non-clickable « Bientôt » card", async ({ page }) => {
    test.setTimeout(90_000);
    const title = `E2E bientôt ${unique()}`;
    await signIn(page, demo.admin.email);
    await page.goto("/admin/cours/nouveau");
    await page.getByLabel("Titre du cours").fill(title);
    await page.getByLabel("Catégorie").selectOption({ label: "Développement mobile › Flutter" });
    await page.getByRole("button", { name: "Créer le brouillon" }).click();
    await server(
      page.getByRole("button", { name: "Annoncer « Bientôt disponible »" }),
    ).toBeVisible();
    const editor = page.url();

    await page.getByRole("button", { name: "Annoncer « Bientôt disponible »" }).click();
    await server(page.getByRole("button", { name: "Retirer l'annonce" })).toBeVisible();

    await page.goto("/cours/developpement-mobile");
    const card = page.getByRole("listitem").filter({ hasText: title });
    await expect(card).toBeVisible();
    await expect(card.getByText("Bientôt disponible")).toBeVisible();
    await expect(card.getByRole("link")).toHaveCount(0);
    await expectAccessible(page);

    // Nettoyage : l'annonce retirée, le brouillon quitte le catalogue ; puis suppression.
    await page.goto(editor);
    await page.getByRole("button", { name: "Retirer l'annonce" }).click();
    await server(
      page.getByRole("button", { name: "Annoncer « Bientôt disponible »" }),
    ).toBeVisible();
    await page.goto("/cours");
    await expect(cards(page).filter({ hasText: title })).toHaveCount(0);
    await page.goto(editor);
    await page.getByRole("button", { name: "Supprimer", exact: true }).click();
    await page.getByRole("button", { name: "Oui, supprimer ce cours" }).click();
    await server(page).toHaveURL(/\/admin\/cours$/);
  });
});

test.describe("CAT-04 course page", () => {
  test.beforeEach(async ({ page }) => {
    await useFreshIp(page);
  });

  test("CAT-04 shows the course page from its catalog card, accessibly, with Course data", async ({
    page,
  }) => {
    await page.goto("/cours");
    await page.getByRole("link", { name: /React pour débutants/ }).click();
    await server(page).toHaveURL(/\/cours\/react-debutant$/);
    await expect(page).toHaveTitle(/React pour débutants/);
    await expect(
      page.getByRole("heading", { level: 1, name: "React pour débutants" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Ce que tu sauras faire" }),
    ).toBeVisible();
    await expect(page.getByText("Pas encore d'avis")).toBeVisible();

    // Programme : premier chapitre ouvert, badges d'aperçu ; chaque leçon mène au lecteur (LRN-02).
    const program = page.getByRole("region", { name: "Programme" });
    const chapters = program.getByRole("button");
    await expect(chapters.first()).toHaveAttribute("aria-expanded", "true");
    await expect(program.getByText("Aperçu public").first()).toBeVisible();
    await expect(program.getByRole("link", { name: /Pourquoi React/ })).toHaveAttribute(
      "href",
      "/apprendre/react-debutant/pourquoi-react",
    );
    const second = chapters.nth(1);
    await second.click();
    await expect(second).toHaveAttribute("aria-expanded", "true");

    // Trois options d'accès : Premium, leçons gratuites (1re leçon), achat à vie.
    const access = page.getByRole("complementary", { name: "Accéder au cours" });
    await expect(access.getByRole("link", { name: "Passer Premium" })).toHaveAttribute(
      "href",
      "/premium",
    );
    await expect(access.getByRole("link", { name: /leçons? gratuites?/ })).toHaveAttribute(
      "href",
      "/apprendre/react-debutant/pourquoi-react",
    );
    await expect(access.getByRole("link", { name: /Acheter ce cours à vie/ })).toHaveAttribute(
      "href",
      "/premium",
    );

    const jsonLd = JSON.parse(
      (await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}",
    );
    expect(jsonLd).toMatchObject({
      "@type": "Course",
      name: "React pour débutants",
      inLanguage: "fr",
      provider: { name: "Learnity" },
    });
    await expectAccessible(page);
  });

  test("CAT-04 has no page for an unpublished course", async ({ page }) => {
    expect((await page.request.get("/cours/flutter-premiere-app")).status()).toBe(404);
  });
});
