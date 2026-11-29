import { defineConfig } from "vitest/config";

// Un seul `pnpm test` pour tout le dépôt : chaque package est un projet Vitest.
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "config",
          root: "packages/config",
          include: ["**/*.test.js"],
          environment: "node",
        },
      },
      {
        test: {
          name: "core",
          root: "packages/core",
          include: ["src/**/*.test.ts"],
          environment: "node",
        },
      },
      {
        test: {
          name: "ui",
          root: "packages/ui",
          include: ["src/**/*.test.ts"],
          environment: "node",
        },
      },
      {
        test: {
          name: "emails",
          root: "packages/emails",
          include: ["src/**/*.test.{ts,tsx}"],
          environment: "node",
        },
        esbuild: { jsx: "automatic" },
      },
      {
        test: {
          name: "db",
          root: "packages/db",
          include: ["src/**/*.test.ts"],
          environment: "node",
        },
      },
      {
        test: {
          name: "web",
          root: "apps/web",
          include: ["src/**/*.test.{ts,tsx}"],
          environment: "node",
        },
      },
    ],
    passWithNoTests: true,
  },
});
