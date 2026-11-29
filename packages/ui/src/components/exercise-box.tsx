import { ChevronRight } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "../lib/cn";
import { uiMessages } from "../messages";

export type ExerciseBoxProps = Omit<ComponentProps<"section">, "children"> & {
  statement: ReactNode;
  hint?: ReactNode;
  solution?: ReactNode;
  labels?: Partial<typeof uiMessages.exercise>;
};

// <details> natif : dépliable au clavier, lu correctement, sans JavaScript.
function Reveal({ summary, children }: { summary: string; children: ReactNode }) {
  return (
    <details className="group text-body">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 font-semibold text-on-declic-soft [&::-webkit-details-marker]:hidden">
        <ChevronRight
          aria-hidden="true"
          strokeWidth={2}
          className="size-4 transition-transform duration-150 group-open:rotate-90"
        />
        {summary}
      </summary>
      <div className="flex flex-col gap-2 pb-2">{children}</div>
    </details>
  );
}

/** Encadré d'exercice de la maquette : énoncé, puis indice et correction à dévoiler. */
export function ExerciseBox({
  statement,
  hint,
  solution,
  labels,
  className,
  ...props
}: ExerciseBoxProps) {
  const text = { ...uiMessages.exercise, ...labels };
  return (
    <section
      data-slot="exercise-box"
      className={cn(
        "flex flex-col gap-2.5 rounded-lg border-[1.5px] border-ink bg-surface px-5 py-4.5",
        className,
      )}
      {...props}
    >
      <p className="m-0 font-mono text-overline text-on-declic-soft uppercase">{text.label}</p>
      <div className="text-body">{statement}</div>
      {hint ? <Reveal summary={text.showHint}>{hint}</Reveal> : null}
      {solution ? <Reveal summary={text.showSolution}>{solution}</Reveal> : null}
    </section>
  );
}
