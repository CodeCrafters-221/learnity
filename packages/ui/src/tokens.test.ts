import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  renderTailwindTheme,
  renderTokensCss,
  renderTokensTs,
  type TokensJson,
} from "../scripts/tokens.ts";

const read = (relative: string) => readFileSync(new URL(relative, import.meta.url), "utf8");
const json: TokensJson = JSON.parse(read("../../../docs/design/tokens.json"));

describe("NFR-03 design tokens", () => {
  it("generated files match docs/design/tokens.json (run `pnpm --filter @learnity/ui tokens`)", () => {
    expect(read("./styles/tokens.css")).toBe(renderTokensCss(json));
    expect(read("./styles/tailwind-theme.css")).toBe(renderTailwindTheme(json));
    expect(read("./tokens.generated.ts")).toBe(renderTokensTs(json));
  });

  it("disables the default Tailwind palette so only brand colors exist", () => {
    expect(renderTailwindTheme(json)).toContain("--color-*: initial;");
  });
});

// Ratio de contraste WCAG 2.1 entre deux couleurs hexadécimales.
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

const light = (name: string) => {
  const token = json.color.tokens.find((t) => t.name === name);
  if (!token) throw new Error(`token ${name} absent`);
  return token.value.light;
};
const dark = (name: string) => {
  const token = json.color.tokens.find((t) => t.name === name);
  if (!token) throw new Error(`token ${name} absent`);
  return token.value.dark;
};

describe("NFR-03 contrast pairs used by the components (WCAG AA)", () => {
  const textPairs: [string, string, string][] = [
    ["ink sur bg", light("ink"), light("bg")],
    ["ink-muted sur bg", light("ink-muted"), light("bg")],
    ["ink-muted sur surface", light("ink-muted"), light("surface")],
    ["ink-muted sur surface-sunken (onglets)", light("ink-muted"), light("surface-sunken")],
    ["declic-text sur bg", light("declic-text"), light("bg")],
    ["on-ink sur ink (bouton primaire)", light("on-ink"), light("ink")],
    ["on-declic sur declic (bouton déclic)", light("on-declic"), light("declic")],
    ["on-declic-soft sur declic-soft (badge)", light("on-declic-soft"), light("declic-soft")],
    ["on-declic-soft sur surface (exercice)", light("on-declic-soft"), light("surface")],
    ["on-surligneur sur surligneur", light("on-surligneur"), light("surligneur")],
    ["success sur success-soft", light("success"), light("success-soft")],
    ["error sur bg", light("error"), light("bg")],
    ["warning sur surface", light("warning"), light("surface")],
    ["inverse-fg sur ink (code)", dark("ink"), light("ink")],
    ["inverse-muted sur ink (code, carte annuelle)", dark("ink-muted"), light("ink")],
    ["inverse-fg sur inverse-surface (bouton Copier)", dark("ink"), dark("surface")],
  ];

  it.each(textPairs)("%s ≥ 4.5:1", (_label, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it("field borders (line-strong) reach 3:1 on bg and surface", () => {
    expect(contrast(light("line-strong"), light("bg"))).toBeGreaterThanOrEqual(3);
    expect(contrast(light("line-strong"), light("surface"))).toBeGreaterThanOrEqual(3);
  });

  it("documents why declic is never used for text on a light background", () => {
    expect(contrast(light("declic"), light("bg"))).toBeLessThan(4.5);
  });
});
