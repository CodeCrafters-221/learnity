// Régénère les fichiers CSS des tokens : `pnpm --filter @learnity/ui tokens`.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { renderTailwindTheme, renderTokensCss, renderTokensTs, type TokensJson } from "./tokens.ts";

const source = fileURLToPath(new URL("../../../docs/design/tokens.json", import.meta.url));
const stylesDir = new URL("../src/styles/", import.meta.url);

const json: TokensJson = JSON.parse(readFileSync(source, "utf8"));
writeFileSync(new URL("tokens.css", stylesDir), renderTokensCss(json));
writeFileSync(new URL("tailwind-theme.css", stylesDir), renderTailwindTheme(json));
writeFileSync(new URL("../src/tokens.generated.ts", import.meta.url), renderTokensTs(json));
console.info("Tokens régénérés depuis docs/design/tokens.json");
