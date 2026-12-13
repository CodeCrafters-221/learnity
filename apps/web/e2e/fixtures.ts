import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { expect, type Page } from "@playwright/test";

// Comptes créés par le seed (packages/db/src/seed-data.ts, mot de passe par défaut du seed).
export const demo = {
  student: { email: "etudiant@learnity.test", name: "Étudiant Démo" },
  admin: { email: "admin@learnity.test", name: "Admin Démo" },
  // Droit `all_courses` d'un an (BR-02), en attendant le paiement.
  premium: { email: "premium@learnity.test", name: "Premium Démo" },
  password: process.env.SEED_DEMO_PASSWORD ?? "learnity-demo-2026",
};

const outboxDir = path.resolve(import.meta.dirname, ".outbox");

/**
 * Chaque test se présente avec sa propre adresse IP : la limitation de débit (par IP) ne
 * bloque pas un test à cause des précédents. En production, Vercel écrase cet en-tête.
 */
export async function useFreshIp(page: Page) {
  const part = () => Math.floor(Math.random() * 250) + 1;
  await page.setExtraHTTPHeaders({ "x-real-ip": `10.${part()}.${part()}.${part()}` });
}

export function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@learnity.test`;
}

/** Dernier e-mail du type demandé envoyé à `to`, lu dans la boîte « outbox ». Renvoie le lien. */
export async function linkFromLastEmail(
  to: string,
  type: "verification" | "password-reset",
): Promise<string> {
  let link: string | undefined;
  await expect
    .poll(
      async () => {
        const files = (await readdir(outboxDir).catch(() => []))
          .filter((f) => f.includes(`-${type}-`))
          .sort();
        for (const file of files.reverse()) {
          const email: unknown = JSON.parse(await readFile(path.join(outboxDir, file), "utf8"));
          if (
            typeof email === "object" &&
            email &&
            "to" in email &&
            email.to === to &&
            "text" in email &&
            typeof email.text === "string"
          ) {
            link = email.text.match(/https?:\/\/\S+/)?.[0];
            if (link) return true;
          }
        }
        return false;
      },
      { timeout: 15_000 },
    )
    .toBe(true);
  if (!link) throw new Error(`Aucun e-mail ${type} pour ${to}`);
  return link;
}

export async function signIn(page: Page, email: string, password = demo.password) {
  await page.goto("/connexion");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  // Hachage scrypt + base distante + tests en parallèle : la connexion peut dépasser 5 s en local.
  await expect(page).toHaveURL(/\/tableau-de-bord$/, { timeout: 15_000 });
}

/**
 * Glisser-déposer au clavier avec dnd-kit (ADM-04, ADM-08) : poignée, Espace, flèche, Espace.
 * Chaque étape attend l'annonce de la zone « live » de dnd-kit (place de départ, puis nouvelle
 * place) : sans cela, les touches arrivent avant que l'élément soit saisi et rien ne bouge.
 */
export async function keyboardMove(page: Page, handleName: string, key: "ArrowUp" | "ArrowDown") {
  // Le nouvel ordre part au serveur (Server Action, POST) dès le dépôt : on attend sa réponse.
  const saved = page.waitForResponse((response) => response.request().method() === "POST", {
    timeout: 15_000,
  });
  const live = page.locator("[id^='DndLiveRegion']");
  await page.getByRole("button", { name: handleName, exact: true }).focus();
  await page.keyboard.press("Space");
  await expect(live).toContainText("position");
  const start = (await live.textContent()) ?? "";
  await page.keyboard.press(key);
  await expect(live).not.toHaveText(start);
  await page.keyboard.press("Space");
  await expect(live).toContainText("déposé");
  await saved;
}

function mp4Box(type: string, body: Buffer): Buffer {
  const header = Buffer.alloc(8);
  header.writeUInt32BE(8 + body.length, 0);
  header.write(type, 4, "ascii");
  return Buffer.concat([header, body]);
}

/** ADM-05 : MP4 minimal (ftyp, mdat, moov › mvhd) dont le faux hébergeur lit la durée. */
export function fakeMp4(seconds: number): Buffer {
  const mvhd = Buffer.alloc(100);
  mvhd.writeUInt32BE(1000, 12); // timescale
  mvhd.writeUInt32BE(seconds * 1000, 16); // durée
  return Buffer.concat([
    mp4Box("ftyp", Buffer.concat([Buffer.from("isom"), Buffer.alloc(4), Buffer.from("isomavc1")])),
    mp4Box("mdat", Buffer.alloc(256 * 1024)),
    mp4Box("moov", mp4Box("mvhd", mvhd)),
  ]);
}
