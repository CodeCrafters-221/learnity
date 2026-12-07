import "server-only";

import type { CategoryNode } from "@learnity/core";

import type { CategoryOption } from "./format";

/** Arbre domaine › technologie → options « Développement web » puis « Développement web › React ». */
export function categoryOptions(tree: CategoryNode[]): CategoryOption[] {
  return tree.flatMap((domain) => [
    { id: domain.id, label: domain.name },
    ...domain.children.map((child) => ({ id: child.id, label: `${domain.name} › ${child.name}` })),
  ]);
}
