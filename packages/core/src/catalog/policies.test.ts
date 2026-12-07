import { describe, expect, it } from "vitest";

import type { SessionUser } from "../accounts/auth-gateway";
import { canEditCourse, getPublicationChecklist, isPublishable } from "./policies";
import type { CourseOutline } from "./schemas";

const user = (overrides: Partial<SessionUser> = {}): SessionUser => ({
  id: "user-1",
  name: "Awa",
  email: "awa@learnity.test",
  emailVerified: true,
  role: "student",
  deletedAt: null,
  ...overrides,
});

const readyCourse = (overrides: Partial<CourseOutline> = {}): CourseOutline => ({
  id: "course-1",
  kind: "training",
  ownerId: "admin-1",
  title: "React pour débutants",
  summary: "Construis ta première interface.",
  categoryId: "category-1",
  academicUnitId: null,
  objectives: ["Créer un composant"],
  chapters: [
    {
      id: "chapter-1",
      title: "Premiers pas",
      lessons: [
        {
          id: "lesson-1",
          title: "Intro",
          xpReward: 10,
          type: "video",
          previewRank: 1,
          hasReadyVideo: true,
          hasTextContent: false,
        },
        {
          id: "lesson-2",
          title: "JSX",
          xpReward: 10,
          type: "text",
          previewRank: null,
          hasReadyVideo: false,
          hasTextContent: true,
        },
      ],
    },
  ],
  ...overrides,
});

type Lesson = CourseOutline["chapters"][number]["lessons"][number];

/** Copie du cours avec la première leçon modifiée. */
const withFirstLesson = (course: CourseOutline, patch: Partial<Lesson>): CourseOutline => ({
  ...course,
  chapters: course.chapters.map((chapter, c) => ({
    ...chapter,
    lessons: chapter.lessons.map((lesson, l) =>
      c === 0 && l === 0 ? { ...lesson, ...patch } : lesson,
    ),
  })),
});

const undone = (course: CourseOutline) =>
  getPublicationChecklist(course)
    .filter((item) => !item.done)
    .map((item) => item.id);

describe("ADM-03 publication checklist", () => {
  it("ADM-03 accepts a complete course", () => {
    expect(undone(readyCourse())).toEqual([]);
    expect(isPublishable(readyCourse())).toBe(true);
  });

  it("ADM-03 requires a title, a summary, a category and an objective", () => {
    const course = readyCourse({ summary: "  ", categoryId: null, objectives: [" "] });
    expect(undone(course)).toEqual(["title", "category", "objectives"]);
  });

  it("ADM-03 requires every chapter to have a lesson", () => {
    const course = readyCourse();
    course.chapters.push({ id: "chapter-2", title: "Vide", lessons: [] });
    expect(undone(course)).toEqual(["chapters"]);
  });

  it("ADM-03 requires an encoded video or a text for each lesson", () => {
    const course = withFirstLesson(readyCourse(), { hasReadyVideo: false });
    expect(undone(course)).toEqual(["lessons_ready"]);
  });

  it("ADM-03 requires a public preview lesson for a training course", () => {
    const course = withFirstLesson(readyCourse(), { previewRank: 2 });
    expect(undone(course)).toEqual(["preview"]);
  });

  it("ADM-03 never asks for a preview on a reinforcement course (no free preview)", () => {
    const course = withFirstLesson(
      readyCourse({ kind: "reinforcement", categoryId: null, academicUnitId: "unit-1" }),
      { previewRank: null },
    );
    const ids = getPublicationChecklist(course).map((item) => item.id);
    expect(ids).not.toContain("preview");
    expect(ids).toContain("academic_unit");
    expect(isPublishable(course)).toBe(true);
  });

  it("ADM-03 refuses an empty course", () => {
    expect(undone(readyCourse({ chapters: [] }))).toEqual(["chapters", "lessons_ready", "preview"]);
  });
});

describe("course edit policy (owner or admin)", () => {
  it("lets an admin edit any course", () => {
    expect(canEditCourse(user({ role: "admin" }), { ownerId: "someone-else" })).toBe(true);
  });

  it("lets the owner edit their course", () => {
    expect(canEditCourse(user(), { ownerId: "user-1" })).toBe(true);
  });

  it("refuses other students, visitors and deleted accounts", () => {
    expect(canEditCourse(user(), { ownerId: "someone-else" })).toBe(false);
    expect(canEditCourse(null, { ownerId: "user-1" })).toBe(false);
    expect(canEditCourse(user({ role: "admin", deletedAt: new Date() }), { ownerId: "x" })).toBe(
      false,
    );
  });
});
