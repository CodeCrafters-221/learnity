// Transforme docs/design/tokens.json (source unique de la charte) en CSS.
// Fonctions pures : le test « tokens à jour » les rejoue et compare au fichier généré.

type Themed = { light: string; dark: string };
type ColorToken = { name: string; value: Themed; usage?: string };
type SimpleToken = { name: string; value: string; usage?: string };
type ShadowToken = { name: string; value: Themed; usage?: string };
type TypeStyle = {
  name: string;
  fontSize: string;
  lineHeight: string;
  fontWeight: number;
  letterSpacing?: string;
};

export type TokensJson = {
  color: { tokens: ColorToken[] };
  type: { families: Record<string, string>; groups: { styles: TypeStyle[] }[] };
  spacing: { tokens: SimpleToken[] };
  radius: { tokens: SimpleToken[] };
  shadow: { tokens: ShadowToken[] };
};

// Surfaces « inversées » de la maquette (bloc de code, carte tarif mise en avant, pied de page) :
// fond encre, avec les valeurs du thème sombre de tokens.json pour le texte et les traits.
// Ce ne sont pas des couleurs inventées : chacune pointe vers un token sombre existant.
const INVERSE_ALIASES: Record<string, string> = {
  "inverse-fg": "ink",
  "inverse-muted": "ink-muted",
  "inverse-line": "line",
  "inverse-surface": "surface",
  "inverse-accent": "on-declic-soft",
  "inverse-success": "success",
  "inverse-success-soft": "success-soft",
};

// next/font expose chaque police dans une variable ; le nom de famille de tokens.json sert de repli.
const FONT_VARIABLES: Record<string, string> = {
  display: "--font-display-next",
  sans: "--font-sans-next",
  mono: "--font-mono-next",
};

const HEADER =
  "/* Fichier généré par packages/ui/scripts/generate-tokens.ts depuis docs/design/tokens.json.\n" +
  " * Ne pas modifier à la main : modifier tokens.json puis lancer `pnpm --filter @learnity/ui tokens`. */\n";

function pxToRem(value: string): string {
  const match = /^(-?\d+(?:\.\d+)?)px$/.exec(value);
  if (!match?.[1]) throw new Error(`Valeur en px attendue, reçu « ${value} »`);
  return `${Number(match[1]) / 16}rem`;
}

function findColor(tokens: ColorToken[], name: string): ColorToken {
  const token = tokens.find((t) => t.name === name);
  if (!token) throw new Error(`Token de couleur inconnu : ${name}`);
  return token;
}

/** Variables CSS brutes : thème clair sur :root, thème sombre généré mais non utilisé en V1. */
export function renderTokensCss(json: TokensJson): string {
  const colors = json.color.tokens;
  const light = colors.map((t) => `  --${t.name}: ${t.value.light};`);
  const dark = colors.map((t) => `  --${t.name}: ${t.value.dark};`);
  const inverse = Object.entries(INVERSE_ALIASES).map(
    ([alias, source]) => `  --${alias}: ${findColor(colors, source).value.dark};`,
  );
  const spacing = json.spacing.tokens.map((t) => `  --${t.name}: ${t.value};`);
  const shadowsDark = json.shadow.tokens.map((t) => `  --${t.name}: ${t.value.dark};`);

  return [
    HEADER,
    ":root {",
    "  /* Couleurs (thème clair) */",
    ...light,
    "  /* Surfaces inversées (fond encre) : valeurs du thème sombre */",
    ...inverse,
    "  /* Espacements (grille de 4 px), pour le CSS écrit à la main */",
    ...spacing,
    "  /* Polices, rayons, ombres et styles de texte : dans tailwind-theme.css (@theme). */",
    "}",
    "",
    "/* Thème sombre : généré pour plus tard, aucune bascule ni interface en V1. */",
    '[data-theme="dark"] {',
    ...dark,
    ...shadowsDark,
    "}",
    "",
  ].join("\n");
}

/** Thème Tailwind 4 : chaque utilitaire (bg-ink, rounded-lg, text-h1…) pointe vers une variable. */
export function renderTailwindTheme(json: TokensJson): string {
  const colorNames = [...json.color.tokens.map((t) => t.name), ...Object.keys(INVERSE_ALIASES)];
  const colors = colorNames.map((name) => `  --color-${name}: var(--${name});`);
  const fonts = Object.entries(json.type.families).map(([name, stack]) => {
    const variable = FONT_VARIABLES[name];
    if (!variable) throw new Error(`Famille de police inconnue : ${name}`);
    const [first, ...rest] = stack.split(",").map((part) => part.trim());
    return `  --font-${name}: var(${variable}, ${first})${rest.length ? `, ${rest.join(", ")}` : ""};`;
  });
  // Les noms de tokens.json (radius-md, shadow-card) sont déjà ceux de Tailwind : valeurs directes.
  const radius = json.radius.tokens.map((t) => `  --${t.name}: ${t.value};`);
  const shadows = json.shadow.tokens.map((t) => `  --${t.name}: ${t.value.light};`);
  const text = json.type.groups.flatMap((group) =>
    group.styles.flatMap((style) => {
      const lines = [
        `  --text-${style.name}: ${pxToRem(style.fontSize)};`,
        `  --text-${style.name}--line-height: ${pxToRem(style.lineHeight)};`,
        `  --text-${style.name}--font-weight: ${style.fontWeight};`,
      ];
      if (style.letterSpacing) {
        lines.push(`  --text-${style.name}--letter-spacing: ${style.letterSpacing};`);
      }
      return lines;
    }),
  );

  return [
    HEADER,
    "@theme inline {",
    "  /* Palette Tailwind par défaut désactivée : seules les couleurs de la charte existent. */",
    "  --color-*: initial;",
    ...colors,
    "}",
    "",
    "/* Valeurs directes : Tailwind les expose en variables (--radius-md…) et les utilitaires y renvoient. */",
    "@theme {",
    "  --font-*: initial;",
    ...fonts,
    "  /* Grille de 4 px : 1 unité Tailwind = 0,25 rem = 4 px (space-1 = p-1, space-6 = p-6…). */",
    "  --spacing: 0.25rem;",
    "  --radius-*: initial;",
    ...radius,
    "  --shadow-*: initial;",
    ...shadows,
    "  /* Styles de texte (tailles en rem pour respecter le réglage de taille du navigateur) */",
    "  --text-*: initial;",
    ...text,
    "}",
    "",
  ].join("\n");
}

/** Liste typée des couleurs, pour la page /dev/ui et les tests de contraste. */
export function renderTokensTs(json: TokensJson): string {
  const colors = json.color.tokens.map((t) => ({
    name: t.name,
    light: t.value.light,
    usage: t.usage ?? "",
  }));
  return [
    "// Fichier généré par packages/ui/scripts/generate-tokens.ts depuis docs/design/tokens.json. Ne pas modifier.",
    `export const colorTokens = ${JSON.stringify(colors, null, 2)} as const;`,
    "",
    'export type ColorTokenName = (typeof colorTokens)[number]["name"];',
    "",
  ].join("\n");
}
