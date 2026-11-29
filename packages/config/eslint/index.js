// Configuration ESLint partagée (flat config). Le fichier eslint.config.js à la racine
// l'applique à chaque dossier du monorepo.
import js from "@eslint/js";
import nextPlugin from "@next/eslint-plugin-next";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

const TS_FILES = ["**/*.{ts,tsx,mts,cts}"];
const JS_FILES = ["**/*.{js,mjs,cjs}"];

// Frontières d'architecture (AGENTS.md, règles 1 à 3) : app → core → db, à sens unique.
const DB_IMPORTS = {
  group: [
    "@learnity/db",
    "@learnity/db/*",
    "**/packages/db/**",
    "drizzle-orm",
    "drizzle-orm/*",
    "postgres",
  ],
  message:
    "La base n'est accessible que depuis packages/core (repository.ts). Passe par un service core.",
};
const REACT_NEXT_IMPORTS = {
  group: [
    "react",
    "react/*",
    "react-dom",
    "react-dom/*",
    "next",
    "next/*",
    "@learnity/ui",
    "@learnity/ui/*",
    "@learnity/emails",
    "@learnity/emails/*",
  ],
  message:
    "packages/core est du métier pur : ni React, ni Next.js, ni composants. Injecte une dépendance depuis apps/web.",
};
const CORE_IMPORTS = {
  group: ["@learnity/core", "@learnity/core/*", "**/packages/core/**"],
  message:
    "Ce package est en dessous de core dans le graphe de dépendances : il ne peut pas l'importer.",
};
const APP_IMPORTS = {
  group: ["@learnity/web", "@learnity/web/*", "**/apps/web/**"],
  message: "Un package n'importe jamais l'application.",
};

function restrict(...patterns) {
  return { "no-restricted-imports": ["error", { patterns }] };
}

/** Règles communes à tout le TypeScript du dépôt. */
export const base = [
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/.turbo/**",
      "**/dist/**",
      "**/coverage/**",
      "**/playwright-report/**",
      "**/test-results/**",
      "**/next-env.d.ts",
      "**/drizzle/**",
      "Learnity-final-kit-complet/**",
      "kit-logo/**",
    ],
  },
  js.configs.recommended,
  // Fichiers de configuration et utilitaires en JavaScript (packages/config) : exécutés par Node.
  { files: JS_FILES, languageOptions: { globals: { ...globals.node } } },
  ...tseslint.configs.strict,
  {
    files: TS_FILES,
    languageOptions: { globals: { ...globals.node } },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      // Un `as` ne doit jamais fabriquer un objet du bon type : on passe par Zod ou par un type explicite.
      "@typescript-eslint/consistent-type-assertions": [
        "error",
        { assertionStyle: "as", objectLiteralTypeAssertions: "never" },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "no-console": ["error", { allow: ["warn", "error", "info"] }],
    },
  },
];

/** apps/web : Next.js, hooks React, et interdiction d'atteindre la base. */
export const web = [
  {
    files: ["apps/web/**/*.{ts,tsx}"],
    plugins: { "@next/next": nextPlugin, "react-hooks": reactHooks },
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    settings: { next: { rootDir: "apps/web" } },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs["core-web-vitals"].rules,
      ...reactHooks.configs.recommended.rules,
      ...restrict(DB_IMPORTS),
    },
  },
];

/** packages/core : métier pur ; seul repository.ts parle à la base. */
export const core = [
  {
    files: ["packages/core/**/*.ts"],
    rules: restrict(REACT_NEXT_IMPORTS, APP_IMPORTS, DB_IMPORTS),
  },
  {
    files: ["packages/core/**/repository.ts", "packages/core/**/*.repository.ts"],
    rules: restrict(REACT_NEXT_IMPORTS, APP_IMPORTS),
  },
];

/** packages/db : tout en bas du graphe. */
export const db = [
  {
    files: ["packages/db/**/*.ts"],
    rules: restrict(CORE_IMPORTS, APP_IMPORTS, {
      ...REACT_NEXT_IMPORTS,
      message: "packages/db ne contient que le schéma, les migrations et le seed.",
    }),
  },
];

/** packages/ui et packages/emails : présentation seulement, sans métier ni base. */
export const presentation = [
  {
    files: ["packages/ui/**/*.{ts,tsx}", "packages/emails/**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    languageOptions: { globals: { ...globals.browser } },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...restrict(DB_IMPORTS, CORE_IMPORTS, APP_IMPORTS),
    },
  },
];

export default [...base, ...web, ...core, ...db, ...presentation];
