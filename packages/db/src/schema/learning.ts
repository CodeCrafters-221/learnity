// Apprentissage (LRN-01 à LRN-06, STU-01, STU-02) : droits d'accès, inscriptions aux cours et
// progression par leçon. `entitlements` est la seule table que lit `getAccess` (BR-02).
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { users } from "./auth.ts";
import { courses, lessons } from "./catalog.ts";

export const entitlementScope = pgEnum("entitlement_scope", [
  "all_courses",
  "course",
  "reinforcement",
]);
export const entitlementSource = pgEnum("entitlement_source", [
  "subscription",
  "purchase",
  "admin",
]);
export const enrollmentStatus = pgEnum("enrollment_status", ["in_progress", "completed"]);

const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

// Un droit actif = startsAt passé et endsAt (fin de grâce comprise pour un abonnement) à venir ou
// null (achat à vie). Le paiement (sprint 5) en crée un par scope de l'offre.
export const entitlements = pgTable(
  "entitlements",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    scope: entitlementScope().notNull(),
    // Scope `course` uniquement : le cours acheté.
    courseId: uuid().references(() => courses.id, { onDelete: "restrict" }),
    source: entitlementSource().notNull(),
    // Abonnement ou paiement à l'origine du droit (tables du sprint 5) ; null pour un geste admin.
    sourceRef: text(),
    startsAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    endsAt: timestamp({ withTimezone: true }),
    revokedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("entitlements_user_id_idx").on(table.userId),
    index("entitlements_course_id_idx").on(table.courseId),
    index("entitlements_ends_at_idx").on(table.endsAt),
    check(
      "entitlements_course_scope",
      sql`(${table.scope} = 'course') = (${table.courseId} is not null)`,
    ),
    check(
      "entitlements_period",
      sql`${table.endsAt} is null or ${table.endsAt} > ${table.startsAt}`,
    ),
  ],
);

// Un apprenant suit un cours dès sa première leçon ouverte avec un droit payant (BR-13).
export const enrollments = pgTable(
  "enrollments",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    status: enrollmentStatus().notNull().default("in_progress"),
    // Leçons terminées / leçons du cours, en entier de 0 à 100 (recalculé par core/learning).
    progressPct: smallint().notNull().default(0),
    lastLessonId: uuid().references(() => lessons.id, { onDelete: "set null" }),
    lastActivityAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("enrollments_user_course_idx").on(table.userId, table.courseId),
    index("enrollments_course_id_idx").on(table.courseId),
    index("enrollments_last_lesson_id_idx").on(table.lastLessonId),
    index("enrollments_status_idx").on(table.status),
    check("enrollments_progress_range", sql`${table.progressPct} between 0 and 100`),
  ],
);

// Reprise vidéo (LRN-04) et leçon terminée (LRN-05). `completedAt` sert aussi à la série (STU-09).
export const lessonProgress = pgTable(
  "lesson_progress",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: uuid()
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    // Copie du cours de la leçon : progression d'un cours sans jointure.
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    completed: boolean().notNull().default(false),
    completedAt: timestamp({ withTimezone: true }),
    positionSec: integer().notNull().default(0),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("lesson_progress_user_lesson_idx").on(table.userId, table.lessonId),
    index("lesson_progress_lesson_id_idx").on(table.lessonId),
    index("lesson_progress_user_course_idx").on(table.userId, table.courseId),
    index("lesson_progress_course_id_idx").on(table.courseId),
    index("lesson_progress_completed_at_idx").on(table.userId, table.completedAt),
    check("lesson_progress_position_positive", sql`${table.positionSec} >= 0`),
  ],
);
