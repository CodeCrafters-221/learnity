import type {
  CodeLanguage,
  ContentBlock,
  ContentInline,
  LessonContent as LessonDocument,
} from "@learnity/core";
import { CodeBlock } from "@learnity/ui";
import { Fragment, type ReactNode } from "react";

import { fr } from "@/messages/fr";

import { highlightCode } from "./highlight";

type Props = {
  content: LessonDocument;
  /** URL signées des images, par identifiant d'asset (données par `getLessonPage`). */
  imageUrls: Record<string, string>;
};

/**
 * LRN-02 : résumé d'une leçon, rendu côté serveur depuis le JSON validé par `core` (jamais de HTML
 * brut). Blocs de code colorés par Shiki, encadré « À retenir », surligneur, images.
 */
export function LessonContent({ content, imageUrls }: Props) {
  return (
    <div className="lesson-content lesson-reader">
      {content.content.map((block, index) => (
        <Block key={index} block={block} imageUrls={imageUrls} />
      ))}
    </div>
  );
}

function Block({
  block,
  imageUrls,
}: {
  block: ContentBlock;
  imageUrls: Record<string, string>;
}): ReactNode {
  const children = (blocks: ContentBlock[]) =>
    blocks.map((child, index) => <Block key={index} block={child} imageUrls={imageUrls} />);

  switch (block.type) {
    case "paragraph":
      return <p>{inlines(block.content)}</p>;
    case "heading":
      return <h2>{inlines(block.content)}</h2>;
    case "bulletList":
      return (
        <ul>
          {block.content.map((item, index) => (
            <li key={index}>{children(item.content)}</li>
          ))}
        </ul>
      );
    case "orderedList":
      return (
        <ol start={block.attrs?.start}>
          {block.content.map((item, index) => (
            <li key={index}>{children(item.content)}</li>
          ))}
        </ol>
      );
    case "codeBlock":
      return (
        <HighlightedCode
          code={(block.content ?? []).map((text) => text.text).join("")}
          language={block.attrs.language}
        />
      );
    case "callout":
      return (
        <div className="lesson-callout" data-callout="remember">
          <p className="lesson-callout-label">{fr.common.rememberLabel}</p>
          <div className="lesson-callout-body">{children(block.content)}</div>
        </div>
      );
    case "image": {
      const src = imageUrls[block.attrs.assetId];
      // Fichier disparu du stockage : on n'affiche pas d'image cassée.
      if (!src) return null;
      // URL signée et courte du stockage : `next/image` mettrait l'URL en cache au-delà de sa durée.
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={src} alt={block.attrs.alt} loading="lazy" decoding="async" />;
    }
  }
}

function inlines(nodes: ContentInline[] | undefined): ReactNode[] {
  return (nodes ?? []).map((node, index) => {
    if (node.type === "hardBreak") return <br key={index} />;
    let element: ReactNode = node.text;
    for (const mark of node.marks ?? []) {
      if (mark.type === "bold") element = <strong>{element}</strong>;
      if (mark.type === "italic") element = <em>{element}</em>;
      if (mark.type === "highlight") element = <mark>{element}</mark>;
      if (mark.type === "code") element = <code>{element}</code>;
    }
    return <Fragment key={index}>{element}</Fragment>;
  });
}

async function HighlightedCode({ code, language }: { code: string; language: CodeLanguage }) {
  const lines = await highlightCode(code, language);
  return (
    <CodeBlock code={code} language={fr.common.codeLanguages[language]}>
      {lines.map((line, lineIndex) => (
        <span key={lineIndex}>
          {lineIndex > 0 ? "\n" : null}
          {line.map((token, tokenIndex) => (
            <span key={tokenIndex} style={{ color: token.color }}>
              {token.content}
            </span>
          ))}
        </span>
      ))}
    </CodeBlock>
  );
}
