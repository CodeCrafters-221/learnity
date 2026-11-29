// `pnpm db:seed` : référentiel de démonstration (UNCHK › IDA › S1–S6 › une UE [démo]) et deux
// comptes de démo (admin, étudiant L3 · S5).
// Idempotent : on peut le relancer, il met à jour au lieu de dupliquer.
import { hashPassword } from "better-auth/crypto";
import { and, eq } from "drizzle-orm";

import { createDb } from "./client.ts";
import { readDbScriptEnv } from "./env.ts";
import {
  academicProfiles,
  academicUnits,
  accounts,
  programs,
  semesters,
  universities,
  users,
} from "./schema/index.ts";
import {
  ACADEMIC_YEAR,
  DEFAULT_DEMO_PASSWORD,
  seedDemoAccounts,
  seedDemoUnit,
  seedProgram,
  seedSemesters,
  seedUniversity,
} from "./seed-data.ts";

const env = readDbScriptEnv();
if (env.VERCEL_ENV === "production") {
  throw new Error("Le seed de démonstration ne tourne jamais sur la base de production.");
}

const { db, close } = createDb(env.DATABASE_URL_UNPOOLED, { maxConnections: 1 });
// Haché comme à l'inscription (scrypt de Better Auth), donc utilisable sur l'écran de connexion.
const passwordHash = await hashPassword(env.SEED_DEMO_PASSWORD ?? DEFAULT_DEMO_PASSWORD);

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

    const semesterId = async (number: number) => {
      const [row] = await tx
        .select({ id: semesters.id })
        .from(semesters)
        .where(and(eq(semesters.programId, program.id), eq(semesters.number, number)));
      if (!row) throw new Error(`Semestre ${number} introuvable`);
      return row.id;
    };

    const { semesterNumber, ...unit } = seedDemoUnit;
    await tx
      .insert(academicUnits)
      .values({ ...unit, semesterId: await semesterId(semesterNumber) })
      .onConflictDoUpdate({
        target: [academicUnits.semesterId, academicUnits.code, academicUnits.academicYear],
        set: { name: unit.name, description: unit.description },
      });

    for (const demo of seedDemoAccounts) {
      const [user] = await tx
        .insert(users)
        .values({
          id: crypto.randomUUID(),
          email: demo.email,
          name: demo.name,
          role: demo.role,
          goal: demo.goal,
          emailVerified: true,
        })
        .onConflictDoUpdate({
          target: users.email,
          set: { name: demo.name, role: demo.role, emailVerified: true, deletedAt: null },
        })
        .returning({ id: users.id });
      if (!user) throw new Error(`Compte ${demo.email} non créé`);

      // Compte « credential » de Better Auth : mot de passe remis à la valeur de démo à chaque seed.
      const [credential] = await tx
        .select({ id: accounts.id })
        .from(accounts)
        .where(and(eq(accounts.userId, user.id), eq(accounts.providerId, "credential")));
      if (credential) {
        await tx
          .update(accounts)
          .set({ password: passwordHash })
          .where(eq(accounts.id, credential.id));
      } else {
        await tx.insert(accounts).values({
          id: crypto.randomUUID(),
          accountId: user.id,
          providerId: "credential",
          userId: user.id,
          password: passwordHash,
        });
      }

      if (demo.studentSemester) {
        const profile = {
          universityId: university.id,
          programId: program.id,
          semesterId: await semesterId(demo.studentSemester),
          academicYear: ACADEMIC_YEAR,
        };
        await tx
          .insert(academicProfiles)
          .values({ ...profile, userId: user.id })
          .onConflictDoUpdate({ target: academicProfiles.userId, set: profile });
      }
    }
  });
  console.info(
    "Seed terminé : UNCHK › IDA › S1–S6 (S6 sans examen), une UE [démo] en S5, " +
      `comptes de démo : ${seedDemoAccounts.map((a) => a.email).join(", ")} (mot de passe : voir seed-data.ts).`,
  );
} finally {
  await close();
}
