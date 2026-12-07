import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { demo, keyboardMove, signIn, useFreshIp } from "./fixtures";

// ADM-08 : arbre des catégories et tags. Les tests tournent en parallèle (desktop et 390 px) sur
// la même base : chacun crée ses propres catégories avec un suffixe unique, puis les supprime.
const unique = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

const tree = (page: Page) => page.getByRole("region", { name: "Arbre des catégories" });
const panel = (page: Page) => page.locator("section[aria-labelledby='categorie-panneau-titre']");

/** Noms des catégories de l'arbre, dans l'ordre d'affichage (lus sur les poignées ⋮⋮). */
async function treeNames(page: Page): Promise<string[]> {
  return tree(page)
    .getByRole("button", { name: /^Déplacer / })
    .evaluateAll((handles) =>
      handles.map((handle) => handle.getAttribute("aria-label")?.replace(/^Déplacer /, "") ?? ""),
    );
}

async function createCategory(page: Page, name: string, parent?: string) {
  const form = panel(page);
  await form.getByLabel("Nom").fill(name);
  if (parent) await form.getByLabel("Catégorie parente").selectOption({ label: parent });
  await form.getByRole("button", { name: "Créer" }).click();
  await expect(form.getByText("Catégorie créée.")).toBeVisible();
  await expect(tree(page).getByText(name, { exact: true })).toBeVisible();
}

async function openEdit(page: Page, name: string) {
  await page.getByRole("link", { name: `Modifier ${name}`, exact: true }).click();
  await expect(page.getByRole("heading", { name: `Modifier « ${name} »` })).toBeVisible();
}

async function deleteCategory(page: Page, name: string) {
  await openEdit(page, name);
  await panel(page).getByRole("button", { name: "Supprimer", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/categories$/);
  await expect(tree(page).getByText(name, { exact: true })).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
  await useFreshIp(page);
});

test.describe("ADM-08 categories and tags admin", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, demo.admin.email);
    await page.goto("/admin/categories");
  });

  test("ADM-08 shows the seeded tree and tags, accessibly and within 390 px", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: "Catégories" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Administration" })).toBeVisible();
    await expect(tree(page).getByText("Développement web", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Supprimer le tag HTML" })).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("ADM-08 creates, reorders, edits and deletes categories", async ({ page }) => {
    // Trois créations, un déplacement, un renommage et trois suppressions sur la base distante.
    test.setTimeout(90_000);
    const id = unique();
    const domain = `E2E domaine ${id}`;
    const first = `E2E techno A ${id}`;
    const second = `E2E techno B ${id}`;

    await createCategory(page, domain);
    await createCategory(page, first, domain);
    await createCategory(page, second, domain);

    // Glisser-déposer au clavier (poignée ⋮⋮, Espace, flèche, Espace) : B passe devant A.
    let names = await treeNames(page);
    expect(names.indexOf(second)).toBe(names.indexOf(first) + 1);
    await keyboardMove(page, `Déplacer ${second}`, "ArrowUp");
    await expect
      .poll(async () => (await treeNames(page)).indexOf(second))
      .toBe(names.indexOf(first));
    // L'ordre est enregistré : il tient après rechargement.
    await page.reload();
    names = await treeNames(page);
    expect(names.indexOf(first)).toBe(names.indexOf(second) + 1);

    await openEdit(page, first);
    // Renommer : le panneau se ferme et l'arbre affiche le nouveau nom.
    const renamed = `${first} renommée`;
    await panel(page).getByLabel("Nom").fill(renamed);
    await panel(page).getByRole("button", { name: "Enregistrer" }).click();
    await expect(page).toHaveURL(/\/admin\/categories$/);
    await expect(tree(page).getByText(renamed, { exact: true })).toBeVisible();

    // Un domaine qui contient des technologies ne se supprime pas.
    await openEdit(page, domain);
    await panel(page).getByRole("button", { name: "Supprimer", exact: true }).click();
    await expect(
      panel(page).getByText("Ce domaine contient des technologies : supprime-les d'abord."),
    ).toBeVisible();

    await deleteCategory(page, second);
    await deleteCategory(page, renamed);
    await deleteCategory(page, domain);
  });

  test("ADM-08 refuses to delete a category that holds courses", async ({ page }) => {
    await openEdit(page, "React");
    await panel(page).getByRole("button", { name: "Supprimer", exact: true }).click();
    await expect(
      panel(page).getByText(
        "Des cours sont rangés dans cette catégorie : déplace-les avant de la supprimer.",
      ),
    ).toBeVisible();
  });

  test("ADM-08 adds a tag, refuses a duplicate and removes it", async ({ page }) => {
    const name = `E2E tag ${unique()}`;
    await page.getByRole("button", { name: "+ Ajouter un tag" }).click();
    await page.getByLabel("Nouveau tag").fill(name);
    await page.getByRole("button", { name: "Ajouter", exact: true }).click();
    await expect(page.getByText("Tag ajouté.")).toBeVisible();
    await expect(page.getByRole("button", { name: `Supprimer le tag ${name}` })).toBeVisible();

    await page.getByRole("button", { name: "+ Ajouter un tag" }).click();
    await page.getByLabel("Nouveau tag").fill(name);
    await page.getByRole("button", { name: "Ajouter", exact: true }).click();
    await expect(page.getByText("Ce tag existe déjà.")).toBeVisible();
    await page.getByRole("button", { name: "Annuler" }).click();

    await page.getByRole("button", { name: `Supprimer le tag ${name}` }).click();
    await expect(page.getByRole("button", { name: `Supprimer le tag ${name}` })).toHaveCount(0);
  });
});

test.describe("ADM-01 categories admin access", () => {
  test("sends a visitor to the sign-in page", async ({ page }) => {
    await page.goto("/admin/categories");
    await expect(page).toHaveURL(/\/connexion\?redirection=/);
  });

  test("hides the page from a student (404)", async ({ page }) => {
    await signIn(page, demo.student.email);
    const response = await page.goto("/admin/categories");
    expect(response?.status()).toBe(404);
  });
});
