import type { CoverTone } from "@learnity/core";
import type { Metadata } from "next";

import {
  createCategoryAction,
  deleteCategoryAction,
  reorderCategoriesAction,
  updateCategoryAction,
} from "@/actions/catalog-admin";
import { CategoryForm } from "@/features/catalog-admin/category-form";
import { CategoryTree } from "@/features/catalog-admin/category-tree";
import { DeleteCategoryForm } from "@/features/catalog-admin/delete-category-form";
import { TagsBlock } from "@/features/catalog-admin/tags-block";
import { core } from "@/lib/server";
import { fr } from "@/messages/fr";

const t = fr.admin.categories;

export const metadata: Metadata = {
  title: t.metaTitle,
  robots: { index: false, follow: false },
};

// Ordre de la liste « Couleur » de la maquette : Orange, Encre, Surligneur, Papier.
const toneOrder: readonly CoverTone[] = ["declic", "ink", "highlight", "paper"];

type PageProps = { searchParams: Promise<{ modifier?: string | string[] }> };

/**
 * ADM-08 : maquette « Gestion › Catégories » : arbre des domaines et technologies avec ses tags,
 * et panneau « Nouvelle catégorie » (ou « Modifier »). L'accès admin est vérifié par le layout et
 * par chaque Server Action.
 */
export default async function AdminCategoriesPage({ searchParams }: PageProps) {
  const { modifier } = await searchParams;
  const [tree, tags] = await Promise.all([core.catalog.getCategoryTree(), core.catalog.listTags()]);

  const all = tree.flatMap((domain) => [
    { ...domain, parentId: null },
    ...domain.children.map((child) => ({ ...child, parentId: domain.id })),
  ]);
  const editing = typeof modifier === "string" ? all.find((c) => c.id === modifier) : undefined;
  // Une catégorie ne se range pas dans elle-même.
  const domains = tree.filter((domain) => domain.id !== editing?.id);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="m-0 font-display text-[34px] leading-[1.1] font-bold tracking-[-1px]">
        {t.title}
      </h1>

      <div className="flex flex-wrap items-start gap-6">
        <CategoryTree
          tree={tree}
          editingId={editing?.id}
          reorderAction={reorderCategoriesAction}
          footer={<TagsBlock tags={tags} />}
        />

        <section
          aria-labelledby="categorie-panneau-titre"
          className="flex w-full flex-[1_1_300px] flex-col gap-4 rounded-[18px] border border-line bg-surface p-6 md:max-w-[380px]"
        >
          {editing ? (
            <>
              <h2
                id="categorie-panneau-titre"
                className="m-0 font-display text-[20px] leading-[1.2] font-bold tracking-[-0.5px]"
              >
                {t.editTitle(editing.name)}
              </h2>
              <CategoryForm
                // Une autre catégorie choisie = un formulaire neuf (pas d'erreurs de la précédente).
                key={editing.id}
                action={updateCategoryAction.bind(null, editing.id)}
                domains={domains}
                tones={toneOrder}
                category={{
                  name: editing.name,
                  parentId: editing.parentId,
                  tone: editing.tone,
                  glyph: editing.glyph,
                }}
              />
              <div className="flex flex-col gap-3 border-t border-line pt-5">
                <h3 className="m-0 text-label font-semibold">{t.deleteTitle}</h3>
                <p className="m-0 text-small text-ink-muted">{t.deleteHint}</p>
                <DeleteCategoryForm
                  key={editing.id}
                  action={deleteCategoryAction.bind(null, editing.id)}
                />
              </div>
            </>
          ) : (
            <>
              <h2
                id="categorie-panneau-titre"
                className="m-0 font-display text-[20px] leading-[1.2] font-bold tracking-[-0.5px]"
              >
                {t.newTitle}
              </h2>
              <CategoryForm action={createCategoryAction} domains={domains} tones={toneOrder} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
