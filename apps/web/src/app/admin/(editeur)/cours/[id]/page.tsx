import {
  codeLanguages,
  courseFormats,
  courseLevels,
  lessonTypes,
  lessonVisibilities,
  imageAccept,
  NotFoundError,
  resourceAccept,
  videoAccept,
  visibilityOf,
} from "@learnity/core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";

import {
  addChapterAction,
  addLessonAction,
  deleteChapterAction,
  deleteCourseAction,
  deleteLessonAction,
  publishCourseAction,
  setComingSoonAction,
  renameChapterAction,
  reorderStructureAction,
  unpublishCourseAction,
  updateCourseAction,
  updateLessonAction,
} from "@/actions/course-admin";
import {
  completeImageUploadAction,
  completeResourceUploadAction,
  completeVideoUploadAction,
  refreshVideoAction,
  removeResourceAction,
  requestImageUploadAction,
  requestResourceUploadAction,
  requestVideoUploadAction,
  saveLessonContentAction,
} from "@/actions/media-admin";
import { categoryOptions } from "@/features/course-admin/category-options";
import { ChapterPanel } from "@/features/course-admin/chapter-panel";
import { ConfirmDeleteForm } from "@/features/course-admin/confirm-delete-form";
import { CourseSettingsForm } from "@/features/course-admin/course-settings-form";
import { EditorHeader } from "@/features/course-admin/editor-header";
import { EditorStatusProvider } from "@/features/course-admin/editor-status";
import { panelClasses, panelLabelClasses } from "@/features/course-admin/editor-ui";
import { ComingSoonForm } from "@/features/course-admin/coming-soon-form";
import { LessonContentEditor } from "@/features/course-admin/lesson-content-editor";
import { LessonPanel } from "@/features/course-admin/lesson-panel";
import { PublicationChecklist } from "@/features/course-admin/publication-checklist";
import { ResourcesPanel } from "@/features/course-admin/resources-panel";
import { StructurePanel, type EditorChapter } from "@/features/course-admin/structure-panel";
import { VideoPanel } from "@/features/course-admin/video-panel";
import { core } from "@/lib/server";
import { requireAdmin } from "@/lib/session";
import { fr } from "@/messages/fr";

const t = fr.admin.courses;

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lecon?: string | string[]; chapitre?: string | string[] }>;
};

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

const single = (value: string | string[] | undefined) =>
  typeof value === "string" ? value : undefined;

/**
 * ADM-03, ADM-04 : éditeur d'une formation, plein écran comme la maquette « Éditeur de cours » :
 * bandeau encre, puis Structure · leçon ou chapitre ouvert · Réglages du cours et Avant de publier.
 */
export default async function AdminCoursePage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const query = await searchParams;
  const [{ course, checklist, structure }, tree, tags] = await Promise.all([
    loadCourse(id),
    core.catalog.getCategoryTree(),
    core.catalog.listTags(),
  ]);

  const chapters: EditorChapter[] = structure.map((chapter) => ({
    ...chapter,
    lessons: chapter.lessons.map((lesson) => ({
      ...lesson,
      visibility: visibilityOf(lesson.previewRank),
    })),
  }));

  // Élément ouvert : celui de l'adresse, sinon la première leçon du cours.
  const chapterId = single(query.chapitre);
  const lessonId = single(query.lecon);
  const openChapter = chapterId ? chapters.find((chapter) => chapter.id === chapterId) : undefined;
  const lessons = chapters.flatMap((chapter, chapterIndex) =>
    chapter.lessons.map((lesson, lessonIndex) => ({ lesson, chapterIndex, lessonIndex })),
  );
  const openLesson = openChapter
    ? undefined
    : (lessons.find((item) => item.lesson.id === lessonId) ?? lessons[0]);
  const open = openChapter
    ? { chapterId: openChapter.id }
    : openLesson
      ? { lessonId: openLesson.lesson.id }
      : null;

  // ADM-05, ADM-06 : vidéo, supports et « Résumé de la leçon » de la leçon ouverte.
  const admin = await requireAdmin();
  const [media, content] = openLesson
    ? await Promise.all([
        core.media.getLessonMedia(admin, openLesson.lesson.id),
        core.media.getLessonContent(admin, openLesson.lesson.id),
      ])
    : [null, null];

  const tagNames = new Map(tags.map((tag) => [tag.id, tag.name]));
  const published = course.status === "published";

  return (
    <EditorStatusProvider>
      <div className="flex min-h-dvh flex-col bg-bg">
        <EditorHeader
          title={course.title}
          status={course.status}
          updatedAt={course.updatedAt}
          publishAction={publishCourseAction.bind(null, course.id)}
          unpublishAction={unpublishCourseAction.bind(null, course.id)}
        />
        <div className="flex flex-1 flex-wrap items-start gap-6 p-6">
          <div className="flex max-w-[360px] min-w-0 flex-[1_1_300px] flex-col gap-4">
            <StructurePanel
              courseId={course.id}
              structure={chapters}
              open={open}
              addChapterAction={addChapterAction.bind(null, course.id)}
              addLessonAction={addLessonAction.bind(null, course.id)}
              reorderAction={reorderStructureAction.bind(null, course.id)}
            />
          </div>

          <main id="contenu" className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
            {openChapter ? (
              <ChapterPanel
                key={openChapter.id}
                title={openChapter.title}
                number={chapters.indexOf(openChapter) + 1}
                action={renameChapterAction.bind(null, course.id, openChapter.id)}
                deleteAction={deleteChapterAction.bind(null, course.id, openChapter.id)}
              />
            ) : openLesson && media ? (
              <>
                <LessonPanel
                  key={openLesson.lesson.id}
                  lesson={openLesson.lesson}
                  chapterNumber={openLesson.chapterIndex + 1}
                  itemNumber={openLesson.lessonIndex + 1}
                  types={lessonTypes}
                  visibilities={lessonVisibilities}
                  action={updateLessonAction.bind(null, course.id, openLesson.lesson.id)}
                  deleteAction={deleteLessonAction.bind(null, course.id, openLesson.lesson.id)}
                >
                  {openLesson.lesson.type === "video" ? (
                    <VideoPanel
                      video={media.video}
                      accept={videoAccept}
                      actions={{
                        request: requestVideoUploadAction.bind(
                          null,
                          course.id,
                          openLesson.lesson.id,
                        ),
                        complete: completeVideoUploadAction.bind(
                          null,
                          course.id,
                          openLesson.lesson.id,
                        ),
                      }}
                      refresh={refreshVideoAction.bind(null, course.id, openLesson.lesson.id)}
                    />
                  ) : null}
                  {content ? (
                    <LessonContentEditor
                      initial={content}
                      languages={codeLanguages}
                      imageAccept={imageAccept}
                      save={saveLessonContentAction.bind(null, course.id, openLesson.lesson.id)}
                      imageActions={{
                        request: requestImageUploadAction.bind(
                          null,
                          course.id,
                          openLesson.lesson.id,
                        ),
                        complete: completeImageUploadAction.bind(
                          null,
                          course.id,
                          openLesson.lesson.id,
                        ),
                      }}
                    />
                  ) : null}
                </LessonPanel>
                <ResourcesPanel
                  key={`supports-${openLesson.lesson.id}`}
                  resources={media.resources.map((resource) => ({
                    ...resource,
                    remove: removeResourceAction.bind(null, course.id, resource.id),
                  }))}
                  accept={resourceAccept}
                  actions={{
                    request: requestResourceUploadAction.bind(
                      null,
                      course.id,
                      openLesson.lesson.id,
                    ),
                    complete: completeResourceUploadAction.bind(
                      null,
                      course.id,
                      openLesson.lesson.id,
                    ),
                  }}
                />
              </>
            ) : (
              <section aria-labelledby="vide-titre" className={panelClasses}>
                <h1
                  id="vide-titre"
                  className="m-0 font-display text-[26px] leading-[1.2] font-bold"
                >
                  {t.emptyEditor.title}
                </h1>
                <p className="m-0 text-body text-ink-muted">{t.emptyEditor.text}</p>
              </section>
            )}
          </main>

          <div className="flex max-w-[320px] min-w-0 flex-[1_1_260px] flex-col gap-4">
            <CourseSettingsForm
              action={updateCourseAction.bind(null, course.id)}
              initial={{
                title: course.title,
                slug: course.slug,
                summary: course.summary,
                objectives: course.objectives.join("\n"),
                prerequisites: course.prerequisites.join("\n"),
                categoryId: course.categoryId ?? "",
                level: course.level,
                tags: course.tagIds
                  .map((tagId) => tagNames.get(tagId))
                  .filter(Boolean)
                  .join(", "),
                format: course.format,
                lifetimePrice: course.lifetimePrice === null ? "" : String(course.lifetimePrice),
              }}
              totalDurationSec={course.totalDurationSec}
              categories={categoryOptions(tree)}
              levels={courseLevels}
              formats={courseFormats}
            />
            <section aria-labelledby="checklist-titre" className={panelClasses}>
              <h2 id="checklist-titre" className={panelLabelClasses}>
                {t.checklist.title}
              </h2>
              <PublicationChecklist items={checklist} />
            </section>
            {published ? null : (
              <section aria-labelledby="annonce-titre" className={panelClasses}>
                <h2 id="annonce-titre" className={panelLabelClasses}>
                  {t.comingSoon.title}
                </h2>
                <ComingSoonForm
                  comingSoon={course.comingSoon}
                  action={setComingSoonAction.bind(null, course.id, !course.comingSoon)}
                />
              </section>
            )}
            <section aria-labelledby="suppression-titre" className={panelClasses}>
              <h2 id="suppression-titre" className={panelLabelClasses}>
                {t.deleteTitle.toUpperCase()}
              </h2>
              {published ? (
                <p className="m-0 text-small text-ink-muted">{t.deletePublishedHint}</p>
              ) : (
                <>
                  <p className="m-0 text-small text-ink-muted">{t.deleteHint}</p>
                  <ConfirmDeleteForm
                    action={deleteCourseAction.bind(null, course.id)}
                    labels={{
                      delete: t.delete,
                      confirm: t.deleteConfirm,
                      keep: t.deleteCancel,
                      pending: t.deleting,
                    }}
                  />
                </>
              )}
            </section>
          </div>
        </div>
      </div>
    </EditorStatusProvider>
  );
}
