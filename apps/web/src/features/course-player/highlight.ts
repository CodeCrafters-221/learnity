import "server-only";

import { codeLanguages, type CodeLanguage } from "@learnity/core";
import { createCssVariablesTheme, createHighlighter, type ThemedToken } from "shiki";

// LRN-02 : coloration des blocs de code, côté serveur (aucun JS envoyé au navigateur). Le thème
// ne contient que des variables CSS, reliées aux tokens de la charte dans globals.css.
const theme = createCssVariablesTheme({
  name: "learnity",
  variablePrefix: "--shiki-",
  variableDefaults: {},
  fontStyle: true,
});

let highlighter: ReturnType<typeof createHighlighter> | undefined;

function getHighlighter() {
  highlighter ??= createHighlighter({ themes: [theme], langs: [...codeLanguages] });
  return highlighter;
}

/** Lignes de jetons colorés du code ; la couleur est une variable CSS (`var(--shiki-…)`). */
export async function highlightCode(
  code: string,
  language: CodeLanguage,
): Promise<ThemedToken[][]> {
  const instance = await getHighlighter();
  return instance.codeToTokens(code, { lang: language, theme: "learnity" }).tokens;
}
