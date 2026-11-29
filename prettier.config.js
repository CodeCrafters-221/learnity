import base from "@learnity/config/prettier";

export default {
  ...base,
  // Trie les classes Tailwind dans l'ordre officiel, y compris dans cn() et cva().
  plugins: ["prettier-plugin-tailwindcss"],
  tailwindStylesheet: "./apps/web/src/app/globals.css",
  tailwindFunctions: ["cn", "cva"],
};
