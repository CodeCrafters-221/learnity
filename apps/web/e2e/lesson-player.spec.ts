import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { demo, signIn, useFreshIp } from "./fixtures";

// LRN-01 à LRN-04 : lecteur de leçon, lu sur le seed « React pour débutants » :
// « Pourquoi React ? » (aperçu public), « Ton premier composant » (aperçu avec compte, résumé
// complet), « useState » et « useEffect » (Premium).
const course = "/apprendre/react-debutant";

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

/** Programme : barre latérale à partir de 768 px, onglet « Programme » en dessous. */
async function program(page: Page) {
  const sidebar = page.getByRole("navigation", { name: "Programme du cours" });
  if (await sidebar.isVisible()) return sidebar;
  await page.getByRole("tab", { name: "Programme" }).click();
  return page.getByRole("tabpanel", { name: "Programme" });
}

test.beforeEach(async ({ page }) => {
  await useFreshIp(page);
});

test.describe("LRN-02 text lesson reader", () => {
  test("BR-01 opens the public preview to a visitor and locks the rest", async ({ page }) => {
    await page.goto(`${course}/pourquoi-react`);
    await expect(page.getByRole("heading", { level: 1, name: "Pourquoi React ?" })).toBeVisible();
    await expect(page.getByText("LEÇON 1 · CHAPITRE 1")).toBeVisible();
    await expectAccessible(page);

    const list = await program(page);
    await expect(list.getByRole("link", { name: "Pourquoi React ?" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    // LRN-03 : verrouillée = pas de lien, et l'état est dit en texte.
    await expect(list.getByText("useState, verrouillée")).toBeVisible();
    await expect(list.getByRole("link", { name: /useState/ })).toHaveCount(0);
    await expect(list.getByRole("link", { name: "Passer Premium" })).toHaveAttribute(
      "href",
      "/premium",
    );
  });

  test("BR-01 asks a visitor to create an account for preview ranks 2–3", async ({ page }) => {
    await page.goto(`${course}/premier-composant`);
    await expect(
      page.getByRole("heading", { name: "Crée ton compte gratuit pour lire cette leçon" }),
    ).toBeVisible();
    // Le résumé n'est jamais envoyé sans accès.
    await expect(page.getByText("Le nom d'un composant commence")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Créer mon compte" })).toHaveAttribute(
      "href",
      `/inscription?redirection=${encodeURIComponent(`${course}/premier-composant`)}`,
    );
    await expectAccessible(page);
  });

  test("LRN-02 renders the summary with highlighted code to a free account", async ({ page }) => {
    await signIn(page, demo.student.email);
    await page.goto(`${course}/premier-composant`);
    await expect(
      page.getByRole("heading", { level: 1, name: "Ton premier composant" }),
    ).toBeVisible();
    const code = page.getByRole("figure").filter({ hasText: "function Bonjour" });
    await expect(code.getByText("JSX", { exact: true })).toBeVisible();
    await expect(code.getByRole("button", { name: "Copier le code JSX" })).toBeVisible();
    // Coloration Shiki : le mot-clé reçoit la couleur du token de la charte, pas un hex.
    const keyword = code.locator("span", { hasText: /^function$/ }).first();
    await expect(keyword).toHaveAttribute("style", /var\(--shiki-token-keyword\)/);
    await expect(page.getByText("À RETENIR")).toBeVisible();
    await expect(page.locator("mark", { hasText: "majuscule" })).toBeVisible();
    await expectAccessible(page);

    // Leçon suivante : barre du bas sur mobile, à côté du titre sinon.
    await page
      .getByRole("link", { name: /Suivante →|Leçon suivante →/ })
      .first()
      .click();
    await expect(page).toHaveURL(`${course}/use-state`);
    await expect(
      page.getByRole("heading", { name: "Cette leçon est réservée aux membres Premium" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Passer Premium" }).first()).toBeVisible();
    await expectAccessible(page);
  });

  test("BR-02 opens Premium lessons to a Premium learner, without the unlock card", async ({
    page,
  }) => {
    await signIn(page, demo.premium.email);
    await page.goto(`${course}/use-state`);
    await expect(page.getByRole("heading", { level: 1, name: "useState" })).toBeVisible();
    await expect(page.getByText("Contenu de démonstration créé par le seed.")).toBeVisible();
    const list = await program(page);
    await expect(list.getByRole("link", { name: "useEffect" })).toBeVisible();
    await expect(list.getByText(/Débloque/)).toHaveCount(0);
  });

  test("returns 404 for an unknown lesson or a draft course", async ({ page }) => {
    expect((await page.request.get(`${course}/inconnue`)).status()).toBe(404);
    expect(
      (await page.request.get("/apprendre/flutter-premiere-app/installer-le-sdk")).status(),
    ).toBe(404);
  });
});

/** Vraie vidéo WebM de quelques secondes, filmée dans le navigateur (canvas + MediaRecorder). */
async function recordWebm(page: Page, seconds: number): Promise<Buffer> {
  const base64 = await page.evaluate(async (duration) => {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 180;
    const context = canvas.getContext("2d");
    const recorder = new MediaRecorder(canvas.captureStream(25), { mimeType: "video/webm" });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => chunks.push(event.data);
    let frame = 0;
    const timer = setInterval(() => {
      if (!context) return;
      context.fillStyle = frame % 2 ? "#15130F" : "#FF5B1F";
      context.fillRect(0, 0, 320, 180);
      frame += 1;
    }, 40);
    recorder.start(250);
    await new Promise((resolve) => setTimeout(resolve, duration * 1000));
    const stopped = new Promise((resolve) => (recorder.onstop = resolve));
    recorder.stop();
    clearInterval(timer);
    await stopped;
    const bytes = new Uint8Array(await new Blob(chunks).arrayBuffer());
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  }, seconds);
  return Buffer.from(base64, "base64");
}

test.describe("LRN-01 video lesson player", () => {
  test("LRN-01 never sends a video URL for a locked lesson", async ({ page }) => {
    await signIn(page, demo.student.email);
    const response = await page.goto(`${course}/use-effect`);
    const html = (await response?.text()) ?? "";
    expect(html).not.toContain("/api/stockage");
    await expect(page.locator("video")).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: "Cette leçon est réservée aux membres Premium" }),
    ).toBeVisible();
  });

  test("LRN-04 plays a video and resumes a Premium learner where they paused", async ({
    page,
    browser,
  }, testInfo) => {
    // Remplace la vidéo d'une leçon du seed : un seul projet le fait, pour ne pas se croiser.
    test.skip(testInfo.project.name !== "desktop", "vidéo partagée : un seul projet");
    test.setTimeout(120_000);

    // Admin : vraie vidéo envoyée sur « useEffect » (Premium), « encodée » par le faux hébergeur.
    await signIn(page, demo.admin.email);
    await page.goto("/admin/cours?statut=publies");
    await page.getByRole("link", { name: "Modifier React pour débutants" }).click();
    await page.getByRole("link", { name: /useEffect/ }).click();
    const lesson = page.getByRole("region", { name: "useEffect" });
    await lesson.locator('input[type="file"][accept*="video"]').setInputFiles({
      name: "use-effect.webm",
      mimeType: "video/webm",
      buffer: await recordWebm(page, 6),
    });
    await expect(lesson.getByText("use-effect.webm", { exact: true })).toBeVisible({
      timeout: 15_000,
    });
    // WebM enregistré : pas de durée dans l'en-tête, d'où « Encodé » seul.
    await expect(lesson.getByText("Encodé", { exact: true })).toBeVisible({ timeout: 30_000 });

    // Premium : lecture, pause vers 2 s, la position part au serveur.
    const learner = await (await browser.newContext()).newPage();
    await useFreshIp(learner);
    await signIn(learner, demo.premium.email);
    await learner.goto(`${course}/use-effect`);
    const video = learner.locator("video");
    await learner.getByRole("button", { name: "Lire la vidéo" }).click();
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 15_000 })
      .toBeGreaterThan(2);
    const saved = learner.waitForResponse((r) => r.request().method() === "POST");
    await learner.getByRole("button", { name: "Mettre en pause" }).click();
    await saved;
    const pausedAt = await video.evaluate((v: HTMLVideoElement) => v.currentTime);

    // Rechargée, la leçon reprend à la seconde enregistrée.
    await learner.reload();
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 15_000 })
      .toBeGreaterThanOrEqual(Math.floor(pausedAt));
    await expect(learner.getByRole("button", { name: "Lire la vidéo" })).toBeVisible();
    await expectAccessible(learner);
  });
});
