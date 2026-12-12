// ADM-06 : contenu d'une leçon (« Résumé de la leçon »), document Tiptap / ProseMirror en JSON.
// Le serveur ne fait jamais confiance au JSON reçu : ce schéma n'accepte que les blocs et styles
// de la barre d'outils de la maquette, et retire tout attribut inconnu (liens, styles, HTML…).
import { z } from "zod";

/** Langages du menu « Langage » de la maquette, identifiants de la coloration (Shiki). */
export const codeLanguages = [
  "jsx",
  "javascript",
  "typescript",
  "html",
  "css",
  "dart",
  "bash",
] as const;
export type CodeLanguage = (typeof codeLanguages)[number];

/** Taille maximale du document enregistré (JSON), largement au-delà d'une leçon réelle. */
export const MAX_CONTENT_CHARS = 200_000;

export type ContentMark = { type: "bold" | "italic" | "highlight" | "code" };
export type ContentText = { type: "text"; text: string; marks?: ContentMark[] };
export type ContentInline = ContentText | { type: "hardBreak" };
export type ContentImage = { type: "image"; attrs: { assetId: string; alt: string } };
export type ContentBlock =
  | { type: "paragraph"; content?: ContentInline[] }
  | { type: "heading"; attrs: { level: 2 }; content?: ContentInline[] }
  | { type: "bulletList"; content: ContentListItem[] }
  | { type: "orderedList"; attrs?: { start: number }; content: ContentListItem[] }
  | { type: "codeBlock"; attrs: { language: CodeLanguage }; content?: ContentText[] }
  | { type: "callout"; content: ContentBlock[] }
  | ContentImage;
export type ContentListItem = { type: "listItem"; content: ContentBlock[] };
export type LessonContent = { type: "doc"; content: ContentBlock[] };

const mark = z.object({ type: z.enum(["bold", "italic", "highlight", "code"]) });
const text = z.object({
  type: z.literal("text"),
  text: z.string().min(1).max(20_000),
  marks: z.array(mark).max(4).optional(),
});
const inline = z.discriminatedUnion("type", [text, z.object({ type: z.literal("hardBreak") })]);
const plainText = z.object({ type: z.literal("text"), text: z.string().min(1).max(50_000) });

const image = z.object({
  type: z.literal("image"),
  attrs: z.object({
    assetId: z.uuid(),
    alt: z.string().trim().min(1, { message: "Décris chaque image (texte alternatif)." }).max(300),
  }),
});

const listItem: z.ZodType<ContentListItem> = z.lazy(() =>
  z.object({ type: z.literal("listItem"), content: z.array(block).min(1) }),
);

const block: z.ZodType<ContentBlock> = z.lazy(() =>
  z.discriminatedUnion("type", [
    z.object({ type: z.literal("paragraph"), content: z.array(inline).optional() }),
    z.object({
      type: z.literal("heading"),
      attrs: z.object({ level: z.literal(2) }),
      content: z.array(inline).optional(),
    }),
    z.object({ type: z.literal("bulletList"), content: z.array(listItem).min(1) }),
    z.object({
      type: z.literal("orderedList"),
      attrs: z.object({ start: z.number().int().min(0).max(10_000) }).optional(),
      content: z.array(listItem).min(1),
    }),
    z.object({
      type: z.literal("codeBlock"),
      attrs: z.object({ language: z.enum(codeLanguages) }),
      content: z.array(plainText).optional(),
    }),
    z.object({ type: z.literal("callout"), content: z.array(block).min(1) }),
    image,
  ]),
);

export const lessonContentSchema: z.ZodType<LessonContent> = z.object({
  type: z.literal("doc"),
  content: z.array(block),
});

/** Un document qui contient plus qu'un paragraphe vide (règle « Avant de publier »). */
export function hasLessonContent(content: unknown): boolean {
  if (typeof content !== "object" || content === null || !("content" in content)) return false;
  const blocks = content.content;
  if (!Array.isArray(blocks)) return false;
  return blocks.some(
    (item: unknown) =>
      typeof item === "object" &&
      item !== null &&
      ("content" in item || ("type" in item && item.type !== "paragraph")),
  );
}

function blocksOf(nodes: readonly ContentBlock[]): ContentBlock[] {
  return nodes.flatMap((node) => {
    if (node.type === "callout") return [node, ...blocksOf(node.content)];
    if (node.type === "bulletList" || node.type === "orderedList") {
      return [node, ...node.content.flatMap((item) => blocksOf(item.content))];
    }
    return [node];
  });
}

/** Images du document, dans l'ordre. */
export function imagesOf(content: LessonContent): ContentImage[] {
  return blocksOf(content.content).filter((node) => node.type === "image");
}

/** Nœud tel que l'éditeur le lit (même forme que le JSON de Tiptap). */
export type EditorNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: EditorNode[];
  marks?: { type: string }[];
  text?: string;
};

/** Document pour l'éditeur : chaque image reçoit son URL signée (`src`), jamais enregistrée. */
export type EditorContent = { type: "doc"; content: EditorNode[] };

export function withImageUrls(
  content: LessonContent,
  urlOf: (assetId: string) => string | undefined,
): EditorContent {
  const visit = (node: ContentBlock | ContentListItem): EditorNode => {
    if (node.type === "image") {
      return { ...node, attrs: { ...node.attrs, src: urlOf(node.attrs.assetId) ?? "" } };
    }
    if (node.type === "callout" || node.type === "listItem") {
      return { ...node, content: node.content.map(visit) };
    }
    if (node.type === "bulletList" || node.type === "orderedList") {
      return { ...node, content: node.content.map(visit) };
    }
    return node;
  };
  return { type: "doc", content: content.content.map(visit) };
}
