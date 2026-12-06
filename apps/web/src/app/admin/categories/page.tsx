import { coverTones } from "@learnity/core";
import type { Metadata } from "next";

import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from "@/actions/catalog-admin";
import { CategoryForm } from "@/features/catalog-admin/category-form";
import { CategoryTree } from "@/features/catalog-admin/category-tree";
import { DeleteCategoryForm } from "@/features/catalog-admin/delete-category-form";
import { TagForm } from "@/features/catalog-admin/tag-form";
import { TagList } from "@/features/catalog-admin/tag-list";
import { core } from "@/lib/server";
import { fr } from "@/messages/fr";

const t = fr.admin.categories;

export const metadata: Metadata = {
  title: t.metaTitle,
  robots: { index: false, follow: false },
};

type PageProps = { searchParams: Promise<{ modifier?: string | string[] }> };

// ADM-08 : arbre des domaines et technologies, et tags. L'accès admin est vérifié par le layout
// et par chaque Server Action.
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
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-h1">{t.title}</h1>
        <p className="m-0 max-w-[60ch] text-body text-ink-muted">{t.intro}</p>
      </header>

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_460px] flex-col gap-6">
          <section
            aria-label={t.treeLabel}
            className="overflow-hidden rounded-xl border border-line bg-surface [&>ul>li:first-child>div]:border-t-0"
          >
            <CategoryTree tree={tree} editingId={editing?.id} />
          </section>

          <section
            aria-labelledby="tags-titre"
            className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-6"
          >
            <div className="flex flex-col gap-1">
              <h2 id="tags-titre" className="text-h3">
                {fr.admin.tags.title}
              </h2>
              <p className="m-0 text-small text-ink-muted">{fr.admin.tags.intro}</p>
            </div>
            <TagList tags={tags} />
            <TagForm />
          </section>
        </div>

        <section
          aria-labelledby="categorie-panneau-titre"
          className="flex w-full flex-[1_1_300px] flex-col gap-5 rounded-xl border border-line bg-surface p-6 md:max-w-[400px]"
        >
          {editing ? (
            <>
              <h2 id="categorie-panneau-titre" className="text-h3">
                {t.editTitle(editing.name)}
              </h2>
              <CategoryForm
                // Une autre catégorie choisie = un formulaire neuf (pas d'erreurs de la précédente).
                key={editing.id}
                action={updateCategoryAction.bind(null, editing.id)}
                domains={domains}
                tones={coverTones}
                category={{
                  name: editing.name,
                  slug: editing.slug,
                  parentId: editing.parentId,
                  tone: editing.tone,
                  glyph: editing.glyph,
                }}
              />
              <div className="flex flex-col gap-3 border-t border-line pt-5">
                <h3 className="text-label font-semibold">{t.deleteTitle}</h3>
                <p className="m-0 text-small text-ink-muted">{t.deleteHint}</p>
                <DeleteCategoryForm
                  key={editing.id}
                  action={deleteCategoryAction.bind(null, editing.id)}
                />
              </div>
            </>
          ) : (
            <>
              <h2 id="categorie-panneau-titre" className="text-h3">
                {t.newTitle}
              </h2>
              <CategoryForm action={createCategoryAction} domains={domains} tones={coverTones} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
