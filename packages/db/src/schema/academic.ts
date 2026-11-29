// Référentiel du renforcement universitaire : University › Program › Semester › AcademicUnit,
// et le profil académique de l'étudiant (REN-01, REN-13). Tout est saisi en base : aucune
// université, filière ou UE n'est codée en dur dans l'application.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { users } from "./auth.ts";

const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const universities = pgTable(
  "universities",
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    shortName: text().notNull().unique(),
    // Université proposée par défaut à l'inscription (UNCHK en V1) : une seule à la fois.
    isDefault: boolean().notNull().default(false),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("universities_single_default_idx")
      .on(table.isDefault)
      .where(sql`${table.isDefault}`),
  ],
);

export const programs = pgTable(
  "programs",
  {
    id: uuid().primaryKey().defaultRandom(),
    universityId: uuid()
      .notNull()
      .references(() => universities.id, { onDelete: "restrict" }),
    name: text().notNull(),
    slug: text().notNull(),
    ...timestamps,
  },
  (table) => [
    index("programs_university_id_idx").on(table.universityId),
    uniqueIndex("programs_university_slug_idx").on(table.universityId, table.slug),
  ],
);

export const semesters = pgTable(
  "semesters",
  {
    id: uuid().primaryKey().defaultRandom(),
    programId: uuid()
      .notNull()
      .references(() => programs.id, { onDelete: "restrict" }),
    // Année de licence : 1 = L1, 2 = L2, 3 = L3.
    level: smallint().notNull(),
    // Numéro du semestre dans la filière : 1 à 6.
    number: smallint().notNull(),
    label: text().notNull(),
    // false pour un semestre sans examen (ex. S6 = projet noté) : jamais proposé dans les sélecteurs.
    hasExam: boolean().notNull().default(true),
    ...timestamps,
  },
  (table) => [
    index("semesters_program_id_idx").on(table.programId),
    uniqueIndex("semesters_program_number_idx").on(table.programId, table.number),
    check("semesters_level_range", sql`${table.level} between 1 and 3`),
    check("semesters_number_range", sql`${table.number} between 1 and 6`),
  ],
);

export const academicUnits = pgTable(
  "academic_units",
  {
    id: uuid().primaryKey().defaultRandom(),
    semesterId: uuid()
      .notNull()
      .references(() => semesters.id, { onDelete: "restrict" }),
    code: text().notNull(),
    name: text().notNull(),
    description: text(),
    // Ex. « 2026-2027 » : un programme peut changer d'une année à l'autre, l'historique est gardé.
    academicYear: text().notNull(),
    position: integer().notNull().default(0),
    ...timestamps,
  },
  (table) => [
    index("academic_units_semester_id_idx").on(table.semesterId),
    uniqueIndex("academic_units_semester_code_year_idx").on(
      table.semesterId,
      table.code,
      table.academicYear,
    ),
  ],
);

// Où en est l'étudiant. La cohérence université › filière › semestre (et niveau ↔ semestre)
// est vérifiée par le service core/academic avant l'écriture.
export const academicProfiles = pgTable(
  "academic_profiles",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: "cascade" }),
    universityId: uuid()
      .notNull()
      .references(() => universities.id, { onDelete: "restrict" }),
    programId: uuid()
      .notNull()
      .references(() => programs.id, { onDelete: "restrict" }),
    semesterId: uuid()
      .notNull()
      .references(() => semesters.id, { onDelete: "restrict" }),
    academicYear: text().notNull(),
    ...timestamps,
  },
  (table) => [
    index("academic_profiles_university_id_idx").on(table.universityId),
    index("academic_profiles_program_id_idx").on(table.programId),
    index("academic_profiles_semester_id_idx").on(table.semesterId),
  ],
);
