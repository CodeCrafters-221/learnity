// `pnpm db:seed` : référentiel de démonstration (UNCHK › IDA › S1–S6 › une UE [démo]).
// Idempotent : on peut le relancer, il met à jour au lieu de dupliquer.
// Les comptes de démo (admin, étudiant) arrivent avec le bloc auth : leur mot de passe doit être
// haché par Better Auth.
import { and, eq } from "drizzle-orm";

import { createDb } from "./client.ts";
import { readDbScriptEnv } from "./env.ts";
import { academicUnits, programs, semesters, universities } from "./schema/index.ts";
import { seedDemoUnit, seedProgram, seedSemesters, seedUniversity } from "./seed-data.ts";

const env = readDbScriptEnv();
if (env.VERCEL_ENV === "production") {
  throw new Error("Le seed de démonstration ne tourne jamais sur la base de production.");
}

const { db, close } = createDb(env.DATABASE_URL_UNPOOLED, { maxConnections: 1 });

try {
  await db.transaction(async (tx) => {
    const [university] = await tx
      .insert(universities)
      .values(seedUniversity)
      .onConflictDoUpdate({ target: universities.shortName, set: { name: seedUniversity.name } })
      .returning();
    if (!university) throw new Error("Université non créée");

    const [program] = await tx
      .insert(programs)
      .values({ ...seedProgram, universityId: university.id })
      .onConflictDoUpdate({
        target: [programs.universityId, programs.slug],
        set: { name: seedProgram.name },
      })
      .returning();
    if (!program) throw new Error("Filière non créée");

    for (const semester of seedSemesters) {
      await tx
        .insert(semesters)
        .values({ ...semester, programId: program.id })
        .onConflictDoUpdate({
          target: [semesters.programId, semesters.number],
          set: { level: semester.level, label: semester.label, hasExam: semester.hasExam },
        });
    }

    const [s5] = await tx
      .select({ id: semesters.id })
      .from(semesters)
      .where(
        and(eq(semesters.programId, program.id), eq(semesters.number, seedDemoUnit.semesterNumber)),
      );
    if (!s5) throw new Error("Semestre 5 introuvable");

    const { semesterNumber: _semesterNumber, ...unit } = seedDemoUnit;
    await tx
      .insert(academicUnits)
      .values({ ...unit, semesterId: s5.id })
      .onConflictDoUpdate({
        target: [academicUnits.semesterId, academicUnits.code, academicUnits.academicYear],
        set: { name: unit.name, description: unit.description },
      });
  });
  console.info("Seed terminé : UNCHK › IDA › S1–S6 (S6 sans examen) et une UE [démo] en S5.");
} finally {
  await close();
}
