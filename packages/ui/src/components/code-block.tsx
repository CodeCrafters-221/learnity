import type { ComponentProps } from "react";

import { cn } from "../lib/cn";
import { uiMessages } from "../messages";
import { CopyButton } from "./copy-button";

export type CodeBlockProps = Omit<ComponentProps<"figure">, "children"> & {
  /** Code brut : c'est lui qui est copié. */
  code: string;
  /** Étiquette affichée en haut à gauche, ex. « JSX », « Bash ». */
  language: string;
  /**
   * Version colorée du code. La coloration (Shiki, côté serveur) arrive avec le lecteur de leçon :
   * en attendant, le code est affiché sans couleur.
   */
  children?: ComponentProps<"code">["children"];
};

/** Bloc de code de la maquette : fond encre, étiquette de langage, bouton « Copier ». */
export function CodeBlock({ code, language, children, className, ...props }: CodeBlockProps) {
  return (
    <figure
      data-slot="code-block"
      className={cn("m-0 overflow-hidden rounded-lg bg-ink text-inverse-fg", className)}
      {...props}
    >
      <figcaption className="flex items-center justify-between gap-3 border-b border-inverse-line py-2 pr-2 pl-4">
        <span className="font-mono text-overline text-inverse-muted uppercase">{language}</span>
        <CopyButton value={code} label={uiMessages.codeBlock.copyLabel(language)} />
      </figcaption>
      {/* tabIndex : un bloc qui défile horizontalement doit être atteignable au clavier. */}
      <pre tabIndex={0} className="m-0 overflow-x-auto p-4 font-mono text-mono">
        <code>{children ?? code}</code>
      </pre>
    </figure>
  );
}
