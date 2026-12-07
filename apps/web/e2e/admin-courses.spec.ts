import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { demo, signIn, useFreshIp } from "./fixtures";

// ADM-03 : formations de l'admin. Les tests tournent en parallèle (desktop et 390 px) sur la même
// base : chacun crée son propre brouillon avec un suffixe unique, puis le supprime (suppression
// logique). On ne publie ni ne dépublie les cours du seed, que d'autres tests lisent.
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

test.describe("ADM-03 courses admin", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, demo.admin.email);
  });

  test("ADM-03 lists courses with status filters, accessibly and within 390 px", async ({
    page,
  }) => {
    await page.goto("/admin/cours");
    await expect(page.getByRole("heading", { level: 1, name: "Formations" })).toBeVisible();
    const list = page.getByRole("region", { name: "Liste des formations" });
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

  test("ADM-03 opens a seeded course with its checklist, accessibly", async ({ page }) => {
    await page.goto("/admin/cours?statut=publies");
    await page.getByRole("link", { name: "Modifier React pour débutants" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "React pour débutants" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Repasser en brouillon" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Avant de publier" })).toBeVisible();
    await expectAccessible(page);
  });

  test("ADM-03 creates a draft, edits it, refuses publication and deletes it", async ({ page }) => {
    const title = `E2E cours ${unique()}`;
    await page.goto("/admin/cours");
    await page.getByRole("link", { name: "Nouveau cours" }).click();
    await page.getByLabel("Titre").fill(title);
    await page.getByLabel("Catégorie").selectOption({ label: "Développement web › React" });
    await page.getByRole("button", { name: "Créer le brouillon" }).click();

    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByText("Brouillon", { exact: true })).toBeVisible();
    // Pas de chapitre ni de leçon : publication impossible, et c'est dit.
    await expect(page.getByRole("button", { name: "Publier" })).toBeDisabled();
    await expect(
      page.getByText("Complète la liste « Avant de publier » pour pouvoir publier."),
    ).toBeVisible();

    // Un prix illisible est refusé sur le champ, avec un message général près du bouton.
    await page.getByLabel("Prix d'achat à vie").fill("12,5");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByText("Saisis un montant en FCFA, en chiffres seulement")).toBeVisible();

    await page.getByLabel("Résumé").fill("Un cours créé par le test de bout en bout.");
    await page.getByLabel("Ce que tu vas apprendre").fill("Premier objectif\n\nSecond objectif");
    await page.getByLabel("Niveau").selectOption({ label: "Intermédiaire" });
    await page.getByLabel("Prix d'achat à vie").fill("15 000");
    await page.getByRole("checkbox", { name: "React" }).check();
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByText("Modifications enregistrées.")).toBeVisible();

    // Après rechargement, la base renvoie ce qui a été enregistré (lignes vides retirées).
    await page.reload();
    await expect(page.getByLabel("Ce que tu vas apprendre")).toHaveValue(
      "Premier objectif\nSecond objectif",
    );
    await expect(page.getByLabel("Prix d'achat à vie")).toHaveValue("15000");
    await expect(page.getByLabel("Niveau")).toHaveValue("intermediate");
    await expect(page.getByRole("checkbox", { name: "React" })).toBeChecked();
    await expectAccessible(page);

    // Suppression en deux temps, puis retour à la liste sans le cours.
    await page.getByRole("button", { name: "Supprimer", exact: true }).click();
    await page.getByRole("button", { name: "Garder le cours" }).click();
    await page.getByRole("button", { name: "Supprimer", exact: true }).click();
    await page.getByRole("button", { name: "Oui, supprimer ce cours" }).click();
    await expect(page).toHaveURL(/\/admin\/cours$/);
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
