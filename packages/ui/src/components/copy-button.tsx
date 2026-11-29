"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cn } from "../lib/cn";
import { uiMessages } from "../messages";

type CopyState = "idle" | "copied" | "failed";

export type CopyButtonProps = {
  value: string;
  /** Nom accessible du bouton, ex. « Copier le code JSX ». */
  label: string;
  className?: string;
};

/** Bouton « Copier » des blocs de code : retour immédiat, annoncé aux lecteurs d'écran. */
export function CopyButton({ value, label, className }: CopyButtonProps) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
    timer.current = setTimeout(() => setState("idle"), 2000);
  }

  const text =
    state === "copied"
      ? uiMessages.codeBlock.copied
      : state === "failed"
        ? uiMessages.codeBlock.copyFailed
        : uiMessages.codeBlock.copy;

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={label}
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-sm border border-inverse-line bg-inverse-surface px-3",
        "text-small font-semibold text-inverse-fg transition-colors duration-150 hover:border-inverse-muted",
        className,
      )}
    >
      {state === "copied" ? (
        <Check aria-hidden="true" strokeWidth={2} className="size-4" />
      ) : (
        <Copy aria-hidden="true" strokeWidth={2} className="size-4" />
      )}
      <span aria-live="polite">{text}</span>
    </button>
  );
}
