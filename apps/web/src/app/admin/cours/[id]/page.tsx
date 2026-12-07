import { courseFormats, courseLevels, NotFoundError } from "@learnity/core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";

import {
  deleteCourseAction,
  publishCourseAction,
  unpublishCourseAction,
  updateCourseAction,
} from "@/actions/course-admin";
import { BackLink } from "@/features/course-admin/back-link";
import { categoryOptions } from "@/features/course-admin/category-options";
import { CourseEditorForm } from "@/features/course-admin/course-editor-form";
import { CourseStatusForm } from "@/features/course-admin/course-status-form";
import { DeleteCourseForm } from "@/features/course-admin/delete-course-form";
import { PublicationChecklist } from "@/features/course-admin/publication-checklist";
import { StatusBadge } from "@/features/course-admin/status-badge";
import { core } from "@/lib/server";
import { requireAdmin } from "@/lib/session";
import { fr } from "@/messages/fr";

const t = fr.admin.courses;

type PageProps = { params: Promise<{ id: string }> };

// Une seule lecture par requête, partagée entre generateMetadata et la page.
const loadCourse = cache(async (id: string) => {
  const user = await requireAdmin();
  if (!z.uuid().safeParse(id).success) notFound();
  try {
    return await core.catalog.getCourseForEdit(user, id);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { course } = await loadCourse((await params).id);
  return { title: course.title, robots: { index: false, follow: false } };
}

// ADM-03 : éditeur d'une formation (informations, réglages, publication, suppression).
// Chapitres et leçons : bloc suivant (ADM-04).
export default async function AdminCoursePage({ params }: PageProps) {
  const { id } = await params;
  const [{ course, checklist }, tree, tags] = await Promise.all([
    loadCourse(id),
    core.catalog.getCategoryTree(),
    core.catalog.listTags(),
  ]);
  const published = course.status === "published";
  const ready = checklist.every((item) => item.done);

  return (
    <div className="flex flex-col gap-6">
      <BackLink />
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col items-start gap-2">
          <StatusBadge status={course.status} />
          <h1 className="text-h1 break-words">{course.title}</h1>
        </div>
        {/* Un seul formulaire pour les deux sens : son message (« Cours publié… ») reste affiché
            quand le bouton change. Le lien vers la page publique viendra avec elle (CAT-03). */}
        <CourseStatusForm
          intent={published ? "unpublish" : "publish"}
          blocked={!published && !ready}
          action={(published ? unpublishCourseAction : publishCourseAction).bind(null, course.id)}
        />
      </header>

      <CourseEditorForm
        action={updateCourseAction.bind(null, course.id)}
        course={course}
        categories={categoryOptions(tree)}
        tags={tags}
        levels={courseLevels}
        formats={courseFormats}
      >
        <section
          aria-labelledby="checklist-titre"
          className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-6"
        >
          <h2 id="checklist-titre" className="text-h3">
            {t.checklistTitle}
          </h2>
          <PublicationChecklist items={checklist} />
          <p className="m-0 text-small text-ink-muted">{t.structureLater}</p>
        </section>
        <section
          aria-labelledby="suppression-titre"
          className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-6"
        >
          <h2 id="suppression-titre" className="text-h3">
            {t.deleteTitle}
          </h2>
          {published ? (
            <p className="m-0 text-small text-ink-muted">{t.deletePublishedHint}</p>
          ) : (
            <>
              <p className="m-0 text-small text-ink-muted">{t.deleteHint}</p>
              <DeleteCourseForm action={deleteCourseAction.bind(null, course.id)} />
            </>
          )}
        </section>
      </CourseEditorForm>
    </div>
  );
}
