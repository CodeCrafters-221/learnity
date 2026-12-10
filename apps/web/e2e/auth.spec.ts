import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { demo, linkFromLastEmail, signIn, uniqueEmail, useFreshIp } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await useFreshIp(page);
});

async function fillSignUp(page: Page, input: { name: string; email: string; student: boolean }) {
  await page.goto("/inscription");
  await page.getByLabel("Prénom et nom").fill(input.name);
  await page.getByLabel("E-mail").fill(input.email);
  await page.getByLabel("Mot de passe").fill("motdepasse-e2e");
  await page
    .getByLabel("Mon objectif")
    .selectOption({ label: input.student ? "Réussir mes études" : "Me reconvertir" });
  if (!input.student) await page.getByRole("button", { name: "Non" }).click();
}

async function acceptTermsAndSubmit(page: Page) {
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Créer mon compte" }).click();
}

test.describe("AUTH-01 / REN-01 sign up", () => {
  test("AUTH-01 REN-01 a UNCHK student in L3 · S5 lands on the dashboard with the profile", async ({
    page,
  }) => {
    const email = uniqueEmail("etudiant");
    await fillSignUp(page, { name: "Aminata Diallo", email, student: true });
    await expect(page.getByLabel("Université")).toHaveValue(/.+/);
    await expect(page.getByLabel("Université").locator("option:checked")).toContainText("UNCHK");
    await page.getByLabel("Niveau").selectOption({ label: "L3" });
    await expect(page.getByLabel("Semestre")).toHaveValue(/.+/);
    await expect(page.getByLabel("Semestre").locator("option:checked")).toHaveText("S5");
    await acceptTermsAndSubmit(page);

    await expect(page).toHaveURL(/\/tableau-de-bord$/);
    await expect(page.getByRole("heading", { name: "Bonjour Aminata Diallo" })).toBeVisible();
    await expect(page.getByText("UNCHK · L3 · Semestre 5")).toBeVisible();
    // AUTH-01 : un e-mail de vérification part dès l'inscription.
    await expect(page.getByText("Confirme ton e-mail")).toBeVisible();
    const link = await linkFromLastEmail(email, "verification");

    // AUTH-02 : le lien confirme l'adresse.
    await page.goto(link);
    await expect(page.getByRole("heading", { name: "E-mail confirmé" })).toBeVisible();
    await page.getByRole("link", { name: "Aller à mon tableau de bord" }).click();
    await expect(page.getByText("Confirme ton e-mail")).toBeHidden();
  });

  test("REN-01 the semester list follows the level and never offers S6", async ({ page }) => {
    await page.goto("/inscription");
    const semesters = page.getByLabel("Semestre").locator("option");
    await page.getByLabel("Niveau").selectOption({ label: "L1" });
    await expect(semesters).toHaveText(["S1", "S2"]);
    await page.getByLabel("Niveau").selectOption({ label: "L2" });
    await expect(semesters).toHaveText(["S3", "S4"]);
    await page.getByLabel("Niveau").selectOption({ label: "L3" });
    await expect(semesters).toHaveText(["S5"]);
  });

  test("a non-student signs up without an academic profile", async ({ page }) => {
    await fillSignUp(page, { name: "Moussa Ndiaye", email: uniqueEmail("pro"), student: false });
    await expect(page.getByLabel("Université")).toBeHidden();
    await acceptTermsAndSubmit(page);
    await expect(page).toHaveURL(/\/tableau-de-bord$/);
    await expect(page.getByText("Ton semestre", { exact: true })).toBeHidden();
  });

  test("AUTH-01 an e-mail already in use shows a clear error", async ({ page }) => {
    await fillSignUp(page, { name: "Doublon", email: demo.student.email, student: false });
    await acceptTermsAndSubmit(page);
    await expect(page.getByText("Cet e-mail est déjà utilisé.", { exact: false })).toBeVisible();
    await expect(page).toHaveURL(/\/inscription$/);
  });

  test("refuses a password shorter than 8 characters and requires the terms", async ({ page }) => {
    await fillSignUp(page, { name: "Court", email: uniqueEmail("court"), student: false });
    await page.getByLabel("Mot de passe").fill("court");
    await page.getByRole("button", { name: "Créer mon compte" }).click();
    await expect(page.getByText("8 caractères minimum.")).toBeVisible();
    await expect(page.getByText("Accepte les CGU", { exact: false })).toBeVisible();
  });

  test("sign up page is accessible", async ({ page }) => {
    await page.goto("/inscription");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
});

test.describe("AUTH-03 sign in", () => {
  test("signs in the demo student and signs out", async ({ page }) => {
    await signIn(page, demo.student.email);
    await expect(page.getByRole("heading", { name: `Bonjour ${demo.student.name}` })).toBeVisible();
    await page.goto("/profil");
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/tableau-de-bord");
    await expect(page).toHaveURL(/\/connexion/);
  });

  test("gives the same message for a wrong password and an unknown e-mail", async ({ page }) => {
    for (const [email, password] of [
      [demo.student.email, "mauvais-mot-de-passe"],
      [uniqueEmail("inconnu"), "peu-importe-123"],
    ] as const) {
      await page.goto("/connexion");
      await page.getByLabel("E-mail").fill(email);
      await page.getByLabel("Mot de passe", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Se connecter" }).click();
      await expect(page.getByText("E-mail ou mot de passe incorrect.")).toBeVisible();
    }
  });

  test("sends a visitor of the learner area to the sign in page", async ({ page }) => {
    await page.goto("/mes-cours");
    await expect(page).toHaveURL(/\/connexion/);
  });

  test("sign in page is accessible", async ({ page }) => {
    await page.goto("/connexion");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
});

test.describe("AUTH-04 forgotten password", () => {
  test("shows the same confirmation whether the account exists or not", async ({ page }) => {
    for (const email of [uniqueEmail("personne"), demo.admin.email]) {
      await page.goto("/mot-de-passe-oublie");
      await page.getByLabel("E-mail").fill(email);
      await page.getByRole("button", { name: "Envoyer le lien" }).click();
      await expect(page.getByRole("heading", { name: "Vérifie ta boîte mail" })).toBeVisible();
      await expect(
        page.getByText("Si un compte existe pour cette adresse", { exact: false }),
      ).toBeVisible();
    }
  });

  test("resets the password with the link from the e-mail", async ({ page }) => {
    const email = uniqueEmail("oubli");
    await fillSignUp(page, { name: "Fatou Sow", email, student: false });
    await acceptTermsAndSubmit(page);
    await expect(page).toHaveURL(/\/tableau-de-bord$/);
    await page.goto("/profil");
    await page.getByRole("button", { name: "Se déconnecter" }).click();

    await page.goto("/mot-de-passe-oublie");
    await page.getByLabel("E-mail").fill(email);
    await page.getByRole("button", { name: "Envoyer le lien" }).click();
    await expect(page.getByRole("heading", { name: "Vérifie ta boîte mail" })).toBeVisible();

    await page.goto(await linkFromLastEmail(email, "password-reset"));
    await expect(page).toHaveURL(/\/reinitialiser-mot-de-passe\?token=/);
    await page.getByLabel("Nouveau mot de passe").fill("nouveau-mdp-e2e");
    await page.getByLabel("Confirmer").fill("nouveau-mdp-e2e");
    await page.getByRole("button", { name: "Enregistrer mon mot de passe" }).click();
    await expect(page.getByText("Mot de passe modifié.", { exact: false })).toBeVisible();

    await signIn(page, email, "nouveau-mdp-e2e");
  });

  test("an invalid link explains what to do", async ({ page }) => {
    await page.goto("/reinitialiser-mot-de-passe?error=INVALID_TOKEN");
    await expect(page.getByRole("heading", { name: "Ce lien ne marche plus" })).toBeVisible();
  });
});

test.describe("ADM-01 admin area", () => {
  test("sends a visitor to the sign in page", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/connexion\?redirection=%2Fadmin$/);
  });

  test("answers 404 to a student", async ({ page }) => {
    await signIn(page, demo.student.email);
    const response = await page.goto("/admin");
    expect(response?.status()).toBe(404);
  });

  test("opens for an admin", async ({ page }) => {
    await signIn(page, demo.admin.email);
    const response = await page.goto("/admin");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: "Indicateurs" })).toBeVisible();
  });
});
