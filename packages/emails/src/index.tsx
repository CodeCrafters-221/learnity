// Modèles d'e-mails React Email. Chaque fonction renvoie un message prêt à envoyer :
// sujet, HTML et version texte (lue par certains clients et par les filtres anti-spam).
import { render } from "@react-email/render";
import type { ReactElement } from "react";

import { EmailButton, EmailHeading, EmailLayout, EmailLinkFallback, EmailText } from "./layout";
import { emailMessages } from "./messages";

export type RenderedEmail = { subject: string; html: string; text: string };

type LinkEmailProps = { name: string; url: string; logoUrl: string };

export function VerificationEmail({ name, url, logoUrl }: LinkEmailProps) {
  const t = emailMessages.verification;
  return (
    <EmailLayout preview={t.preview} logoUrl={logoUrl}>
      <EmailHeading>{t.greeting(name)}</EmailHeading>
      <EmailText>{t.body}</EmailText>
      <EmailButton href={url}>{t.cta}</EmailButton>
      <EmailText muted>{t.expiry}</EmailText>
      <EmailLinkFallback href={url} />
      <EmailText muted>{t.ignore}</EmailText>
    </EmailLayout>
  );
}

export function PasswordResetEmail({ name, url, logoUrl }: LinkEmailProps) {
  const t = emailMessages.passwordReset;
  return (
    <EmailLayout preview={t.preview} logoUrl={logoUrl}>
      <EmailHeading>{t.greeting(name)}</EmailHeading>
      <EmailText>{t.body}</EmailText>
      <EmailButton href={url}>{t.cta}</EmailButton>
      <EmailText muted>{t.expiry}</EmailText>
      <EmailLinkFallback href={url} />
      <EmailText muted>{t.ignore}</EmailText>
    </EmailLayout>
  );
}

async function renderEmail(subject: string, element: ReactElement): Promise<RenderedEmail> {
  const [html, text] = await Promise.all([render(element), render(element, { plainText: true })]);
  return { subject, html, text };
}

/** NTF-01 : bienvenue + vérification de l'e-mail. */
export function renderVerificationEmail(props: LinkEmailProps): Promise<RenderedEmail> {
  return renderEmail(emailMessages.verification.subject, <VerificationEmail {...props} />);
}

/** AUTH-04 : lien de réinitialisation du mot de passe. */
export function renderPasswordResetEmail(props: LinkEmailProps): Promise<RenderedEmail> {
  return renderEmail(emailMessages.passwordReset.subject, <PasswordResetEmail {...props} />);
}
