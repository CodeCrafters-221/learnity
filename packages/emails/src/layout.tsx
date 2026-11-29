import {
  Body,
  Button,
  Container,
  Head,
  Html,
  Img,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import { colorTokens, type ColorTokenName } from "@learnity/ui/tokens";
import type { ReactNode } from "react";

import { emailMessages } from "./messages";

// Les clients mail ignorent les variables CSS : on reprend les valeurs des tokens de la charte.
function color(name: ColorTokenName): string {
  const token = colorTokens.find((t) => t.name === name);
  if (!token) throw new Error(`Token de couleur inconnu : ${name}`);
  return token.light;
}

const fontStack = "Inter, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";

export type EmailLayoutProps = {
  preview: string;
  logoUrl: string;
  children: ReactNode;
};

export function EmailLayout({ preview, logoUrl, children }: EmailLayoutProps) {
  return (
    <Html lang="fr">
      <Head />
      <Preview>{preview}</Preview>
      <Body
        style={{
          backgroundColor: color("bg"),
          color: color("ink"),
          fontFamily: fontStack,
          margin: 0,
          padding: "32px 12px",
        }}
      >
        <Container style={{ maxWidth: 560, margin: "0 auto" }}>
          <Img
            src={logoUrl}
            alt={emailMessages.common.logoAlt}
            width={127}
            height={32}
            style={{ marginBottom: 24 }}
          />
          <Section
            style={{
              backgroundColor: color("surface"),
              border: `1px solid ${color("line")}`,
              borderRadius: 16,
              padding: "32px 28px",
            }}
          >
            {children}
          </Section>
          <Text
            style={{ color: color("ink-muted"), fontSize: 12, lineHeight: "18px", marginTop: 24 }}
          >
            {emailMessages.common.footer}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export function EmailHeading({ children }: { children: ReactNode }) {
  return (
    <Text style={{ fontSize: 24, lineHeight: "30px", fontWeight: 700, margin: "0 0 16px" }}>
      {children}
    </Text>
  );
}

export function EmailText({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  return (
    <Text
      style={{
        fontSize: 16,
        lineHeight: "24px",
        margin: "0 0 16px",
        color: muted ? color("ink-muted") : color("ink"),
      }}
    >
      {children}
    </Text>
  );
}

/** Bouton principal : encre sur papier (l'orange reste réservé aux actions d'apprentissage). */
export function EmailButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Button
      href={href}
      style={{
        backgroundColor: color("ink"),
        color: color("on-ink"),
        borderRadius: 12,
        padding: "14px 22px",
        fontSize: 16,
        fontWeight: 600,
        textDecoration: "none",
        display: "inline-block",
        margin: "8px 0 24px",
      }}
    >
      {children}
    </Button>
  );
}

/** Lien en clair, pour les clients mail qui n'affichent pas les boutons. */
export function EmailLinkFallback({ href }: { href: string }) {
  return (
    <>
      <EmailText muted>{emailMessages.common.linkFallback}</EmailText>
      <Text
        style={{
          fontSize: 13,
          lineHeight: "20px",
          wordBreak: "break-all",
          color: color("declic-text"),
          margin: "0 0 16px",
        }}
      >
        {href}
      </Text>
    </>
  );
}
