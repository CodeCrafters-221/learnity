"use client";

import type { CodeLanguage } from "@learnity/core";
import Image from "@tiptap/extension-image";
import {
  mergeAttributes,
  Node,
  NodeViewContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type JSONContent,
} from "@tiptap/react";

import { fr } from "@/messages/fr";

// ADM-06 : extensions Tiptap propres à Learnity. Le document produit doit passer le schéma de
// core (`lessonContentSchema`) : seuls les blocs de la barre d'outils de la maquette y sont admis.

function CalloutView() {
  return (
    <NodeViewWrapper className="lesson-callout" data-callout="remember">
      <p className="lesson-callout-label" contentEditable={false}>
        {fr.admin.courses.content.calloutLabel}
      </p>
      <NodeViewContent />
    </NodeViewWrapper>
  );
}

/** Encadré « À retenir » de la maquette (éditeur et page leçon). */
export const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  parseHTML() {
    return [{ tag: "div[data-callout]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-callout": "remember" }), 0];
  },
  addNodeView() {
    return ReactNodeViewRenderer(CalloutView);
  },
});

/**
 * Image envoyée au stockage (bloc 5) : seul `assetId` et le texte alternatif sont enregistrés ;
 * `src` est une URL signée de courte durée, fournie par le serveur à chaque ouverture.
 * Une image collée depuis un autre site (sans `data-asset-id`) n'est pas reprise.
 */
export const LessonImage = Image.extend({
  addAttributes() {
    return {
      src: { default: null },
      alt: { default: "" },
      assetId: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-asset-id"),
        renderHTML: (attributes) => ({ "data-asset-id": attributes.assetId }),
      },
    };
  },
  parseHTML() {
    return [{ tag: "img[data-asset-id]" }];
  },
}).configure({ inline: false, allowBase64: false });

/**
 * Document prêt à enregistrer : langage connu sur chaque bloc de code, et aucune image sans
 * fichier du stockage. Le serveur valide de toute façon ; ceci évite un refus pour un bloc créé
 * par le raccourci « ``` » suivi d'un langage hors liste.
 */
export function normalizeContent(
  node: JSONContent,
  languages: readonly CodeLanguage[],
): JSONContent | null {
  if (node.type === "image" && !node.attrs?.["assetId"]) return null;
  if (node.type === "codeBlock") {
    const language = node.attrs?.["language"];
    const known = languages.find((item) => item === language) ?? languages[0];
    return { ...node, attrs: { language: known } };
  }
  if (!node.content) return node;
  return {
    ...node,
    content: node.content.flatMap((child) => {
      const normalized = normalizeContent(child, languages);
      return normalized ? [normalized] : [];
    }),
  };
}
