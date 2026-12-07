import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { demo, keyboardMove, signIn, useFreshIp } from "./fixtures";

// ADM-02, ADM-03, ADM-04 : indicateurs, formations et éditeur de cours de l'admin. Les tests tournent en parallèle (desktop et 390 px) sur la même
// base : chacun crée son propre brouillon avec un suffixe unique, puis le supprime (suppression
// logique). On ne publie ni ne dépublie les cours du seed, que d'autres tests lisent.
// Chaque enregistrement fait un aller-retour vers la base distante (Neon) : il peut dépasser 5 s
// quand les deux projets tournent en parallèle.
const server = expect.configure({ timeout: 15_000 });

const unique = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test.beforeEach(async ({ page }) => {
  await useFreshIp(page);
});

/**
 * Quitte le champ (Tab), ce qui enregistre tout de suite, puis attend la réponse du serveur et le
 * bandeau « enregistré automatiquement ».
 */
async function saveByLeaving(page: Page, label: string) {
  const saved = page.waitForResponse((response) => response.request().method() === "POST");
  await page.getByLabel(label).press("Tab");
  await saved;
  await server(page.getByRole("banner").getByRole("status")).toHaveText(
    /enregistré automatiquement/,
  );
}

/** Leçons de la structure, chapitre par chapitre, lues sur les poignées ⋮⋮. */
async function lessonOrder(page: Page): Promise<string[]> {
  return page
    .getByRole("region", { name: "Structure du cours" })
    .getByRole("button", { name: /^Déplacer la leçon / })
    .evaluateAll((handles) =>
      handles.map((h) => h.getAttribute("aria-label")?.replace(/^Déplacer la leçon /, "") ?? ""),
    );
}

test.describe("ADM-03 courses admin", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, demo.admin.email);
  });

  test("ADM-02 shows the indicators with the course list, accessibly and within 390 px", async ({
    page,
  }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { level: 1, name: "Indicateurs" })).toBeVisible();
    await expect(page.getByText("NOUVEAUX INSCRITS")).toBeVisible();
    await page.getByRole("link", { name: "7 jours" }).click();
    await expect(page).toHaveURL(/periode=7j/);
    await expect(page.getByRole("link", { name: "7 jours" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const list = page.getByRole("region", { name: "Liste des cours" });
    await expect(list.getByText("React pour débutants", { exact: true })).toBeVisible();
    await expectAccessible(page);
  });

  test("ADM-03 lists courses with status filters, accessibly and within 390 px", async ({
    page,
  }) => {
    await page.goto("/admin/cours");
    await expect(page.getByRole("heading", { level: 1, name: "Formations" })).toBeVisible();
    const list = page.getByRole("region", { name: "Liste des cours" });
    await expect(list.getByText("React pour débutants", { exact: true })).toBeVisible();
    await expectAccessible(page);

    await page.getByRole("link", { name: "Brouillons" }).click();
    await expect(page).toHaveURL(/statut=brouillons/);
    await expect(page.getByRole("link", { name: "Brouillons" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(list.getByText("Flutter : ta première application mobile")).toBeVisible();
    await expect(list.getByText("React pour débutants", { exact: true })).toHaveCount(0);
  });

  test("ADM-04 opens a seeded course on its first lesson, accessibly", async ({ page }) => {
    await page.goto("/admin/cours?statut=publies");
    await page.getByRole("link", { name: "Modifier React pour débutants" }).click();
    await expect(page.getByRole("banner").getByText("React pour débutants")).toBeVisible();
    await expect(page.getByRole("button", { name: "Repasser en brouillon" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Pourquoi React ?" })).toBeVisible();
    await expect(page.getByText("Chapitre 1 · élément 1")).toBeVisible();
    await expect(page.getByLabel("Visibilité")).toHaveValue("public");
    await expect(page.getByRole("heading", { name: "AVANT DE PUBLIER" })).toBeVisible();
    await expectAccessible(page);
  });

  test("ADM-03 ADM-04 builds a draft with autosave, structure and visibility, then deletes it", async ({
    page,
  }) => {
    // Une vingtaine d'allers-retours vers la base distante : plus que les 30 s par défaut.
    test.setTimeout(120_000);
    const title = `E2E cours ${unique()}`;
    await page.goto("/admin/cours");
    await page.getByRole("link", { name: "+ Nouveau cours" }).click();
    await page.getByLabel("Titre du cours").fill(title);
    await page.getByLabel("Catégorie").selectOption({ label: "Développement web › React" });
    await page.getByRole("button", { name: "Créer le brouillon" }).click();

    const banner = page.getByRole("banner");
    await expect(banner.getByText(title)).toBeVisible();
    await expect(banner.getByText("Brouillon", { exact: true })).toBeVisible();
    await server(
      page.getByRole("heading", { level: 1, name: "Commence par un chapitre" }),
    ).toBeVisible();

    // Publier un cours vide : le serveur refuse et le dit sous le bandeau.
    await page.getByRole("button", { name: "Publier le cours" }).click();
    await server(page.getByRole("alert")).toBeVisible();
    await expect(banner.getByText("Brouillon", { exact: true })).toBeVisible();

    // Réglages enregistrés automatiquement : un prix illisible est signalé sur le champ.
    await page.getByLabel("Prix d'achat à vie").fill("12,5");
    await page.getByLabel("Prix d'achat à vie").press("Tab");
    await server(page.getByText("Saisis un montant en FCFA, en chiffres seulement")).toBeVisible();

    await page.getByLabel("Résumé").fill("Un cours créé par le test de bout en bout.");
    await page.getByLabel("Ce que tu vas apprendre").fill("Premier objectif\n\nSecond objectif");
    await page.getByLabel("Niveau").selectOption({ label: "Intermédiaire" });
    await page.getByLabel("Tags").fill("React");
    await page.getByLabel("Prix d'achat à vie").fill("15 000");
    await saveByLeaving(page, "Prix d'achat à vie");

    // + Chapitre, renommé ; puis deux leçons.
    await page.getByRole("button", { name: "+ Chapitre" }).click();
    await server(page.getByRole("heading", { level: 1, name: "Nouveau chapitre" })).toBeVisible();
    await page.getByLabel("Titre du chapitre").fill("Les bases");
    await saveByLeaving(page, "Titre du chapitre");
    await server(page.getByRole("link", { name: "01 · Les bases" })).toBeVisible();

    await page.getByRole("button", { name: "+ Leçon" }).click();
    await server(page.getByRole("heading", { level: 1, name: "Nouvelle leçon" })).toBeVisible();
    await page.getByLabel("Titre de la leçon").fill("Leçon A");
    await page.getByLabel("Visibilité").selectOption({ label: "Aperçu public (sans compte)" });
    await page.getByLabel("XP à la fin").fill("25");
    await saveByLeaving(page, "XP à la fin");

    await page.getByRole("button", { name: "+ Leçon" }).click();
    await server(page.getByText("Chapitre 1 · élément 2")).toBeVisible();
    await page.getByLabel("Titre de la leçon").fill("Leçon B");
    await saveByLeaving(page, "Titre de la leçon");
    await server.poll(() => lessonOrder(page)).toEqual(["Leçon A", "Leçon B"]);

    // Une seule leçon en aperçu public par cours : refus sur le champ.
    await page.getByLabel("Visibilité").selectOption({ label: "Aperçu public (sans compte)" });
    await server(page.getByText("Certains champs sont à corriger")).toBeVisible();
    await page.getByLabel("Visibilité").selectOption({ label: "Aperçu compte gratuit" });
    await saveByLeaving(page, "Visibilité");

    // Glisser-déposer au clavier : B passe devant A, et l'ordre tient après rechargement.
    await keyboardMove(page, "Déplacer la leçon Leçon B", "ArrowUp");
    await server.poll(() => lessonOrder(page)).toEqual(["Leçon B", "Leçon A"]);
    await page.reload();
    await server.poll(() => lessonOrder(page)).toEqual(["Leçon B", "Leçon A"]);

    // Après rechargement, la base renvoie ce qui a été enregistré.
    await page.getByRole("link", { name: /Leçon A/ }).click();
    await server(page.getByText("Chapitre 1 · élément 2")).toBeVisible();
    await expect(page.getByLabel("Visibilité")).toHaveValue("public");
    await expect(page.getByLabel("XP à la fin")).toHaveValue("25");
    await expect(page.getByLabel("Ce que tu vas apprendre")).toHaveValue(
      "Premier objectif\nSecond objectif",
    );
    await expect(page.getByLabel("Prix d'achat à vie")).toHaveValue("15000");
    await expect(page.getByLabel("Niveau")).toHaveValue("intermediate");
    await expect(page.getByLabel("Tags")).toHaveValue("React");
    await expectAccessible(page);

    // Supprimer une leçon, en deux temps.
    await page.getByRole("button", { name: "Supprimer la leçon" }).click();
    await page.getByRole("button", { name: "Oui, supprimer la leçon" }).click();
    await server.poll(() => lessonOrder(page)).toEqual(["Leçon B"]);

    // Suppression du cours en deux temps, puis retour à la liste sans lui.
    await page.getByRole("button", { name: "Supprimer", exact: true }).click();
    await page.getByRole("button", { name: "Garder le cours" }).click();
    await page.getByRole("button", { name: "Supprimer", exact: true }).click();
    await page.getByRole("button", { name: "Oui, supprimer ce cours" }).click();
    await server(page).toHaveURL(/\/admin\/cours$/);
    await expect(page.getByText(title)).toHaveCount(0);
  });
});

test.describe("ADM-01 courses admin access", () => {
  test("hides the course pages from a student (404)", async ({ page }) => {
    await signIn(page, demo.student.email);
    const response = await page.goto("/admin/cours");
    expect(response?.status()).toBe(404);
  });
});
