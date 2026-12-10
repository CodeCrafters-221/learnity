import type { Metadata } from "next";
import Link from "next/link";

import { createCourseDraftAction } from "@/actions/course-admin";
import { BackLink } from "@/features/course-admin/back-link";
import { categoryOptions } from "@/features/course-admin/category-options";
import { NewCourseForm } from "@/features/course-admin/new-course-form";
import { routes } from "@/lib/routes";
import { core } from "@/lib/server";
import { fr } from "@/messages/fr";

const t = fr.admin.courses;

export const metadata: Metadata = {
  title: t.create.metaTitle,
  robots: { index: false, follow: false },
};

// ADM-03 : création d'un brouillon. L'accès admin est vérifié par le layout et par l'action.
export default async function AdminNewCoursePage() {
  const categories = categoryOptions(await core.catalog.getCategoryTree());
  return (
    <div className="flex max-w-[560px] flex-col gap-6">
      <BackLink />
      <header className="flex flex-col gap-2">
        <h1 className="text-h1">{t.create.title}</h1>
        <p className="m-0 text-body text-ink-muted">{t.create.intro}</p>
      </header>
      <section className="rounded-xl border border-line bg-surface p-6">
        {categories.length === 0 ? (
          <p className="m-0 text-body">
            <Link href={routes.adminCategories}>{t.create.noCategory}</Link>
          </p>
        ) : (
          <NewCourseForm action={createCourseDraftAction} categories={categories} />
        )}
      </section>
    </div>
  );
}
