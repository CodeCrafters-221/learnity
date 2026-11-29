import "server-only";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import type { RenderedEmail } from "@learnity/emails";
import { Resend } from "resend";

import { env } from "@/lib/env";

export type OutgoingEmail = RenderedEmail & { to: string; type: string };

// Aucun envoi réel hors production : console en local, boîte « outbox » pour les tests e2e
// (AGENTS.md : pas de test qui appelle un vrai prestataire d'e-mail).
export async function sendEmail(email: OutgoingEmail): Promise<void> {
  switch (env.EMAIL_TRANSPORT) {
    case "console": {
      // Le lien suffit en développement ; le HTML complet encombrerait le terminal.
      const link = email.text.match(/https?:\/\/\S+/)?.[0] ?? "";
      console.info(`[e-mail] ${email.type} → ${email.to} : ${email.subject}\n  ${link}`);
      return;
    }
    case "outbox": {
      const dir = env.EMAIL_OUTBOX_DIR ?? ".";
      await mkdir(dir, { recursive: true });
      const file = path.join(dir, `${Date.now()}-${email.type}-${crypto.randomUUID()}.json`);
      await writeFile(
        file,
        JSON.stringify({
          to: email.to,
          type: email.type,
          subject: email.subject,
          text: email.text,
        }),
      );
      return;
    }
    case "resend": {
      const resend = new Resend(env.RESEND_API_KEY);
      const { error } = await resend.emails.send({
        from: env.EMAIL_FROM,
        to: email.to,
        subject: email.subject,
        html: email.html,
        text: email.text,
      });
      if (error) throw new Error(`Envoi de l'e-mail impossible : ${error.message}`);
      return;
    }
  }
}
