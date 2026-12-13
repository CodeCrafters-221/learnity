// `pnpm db:seed` : référentiel de démonstration (UNCHK › IDA › S1–S6 › une UE [démo]), comptes de
// démo (admin, étudiant L3 · S5 gratuit, Premium, acheteur à vie) et un catalogue de démo
// (catégories, tags, 3 cours).
// Idempotent : on peut le relancer, il met à jour au lieu de dupliquer.
import { hashPassword } from "better-auth/crypto";
import { and, eq, inArray } from "drizzle-orm";

import { createDb } from "./client.ts";
import { readDbScriptEnv } from "./env.ts";
import {
  academicProfiles,
  academicUnits,
  accounts,
  categories,
  chapters,
  courses,
  courseTags,
  entitlements,
  lessons,
  mediaAssets,
  programs,
  semesters,
  tags,
  universities,
  users,
} from "./schema/index.ts";
import {
  ACADEMIC_YEAR,
  DEFAULT_DEMO_PASSWORD,
  SEED_ENTITLEMENT_REF,
  seedDemoAccounts,
  seedCategories,
  seedCourses,
  seedDemoUnit,
  seedProgram,
  seedSemesters,
  seedTags,
  seedTextContent,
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

    let adminId: string | undefined;
    const userIds = new Map<string, string>();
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
      if (demo.role === "admin") adminId = user.id;
      userIds.set(demo.email, user.id);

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
    if (!adminId) throw new Error("Compte admin de démo introuvable");

    // Catalogue de démo : catégories, tags, puis cours. Les chapitres et leçons d'un cours de démo
    // sont recréés à chaque seed (l'état reste celui de seed-data.ts).
    const categoryIds = new Map<string, string>();
    for (const { children, ...domain } of seedCategories) {
      const [row] = await tx
        .insert(categories)
        .values({ ...domain, parentId: null })
        .onConflictDoUpdate({ target: categories.slug, set: { ...domain, parentId: null } })
        .returning({ id: categories.id });
      if (!row) throw new Error(`Domaine ${domain.slug} non créé`);
      categoryIds.set(domain.slug, row.id);
      for (const technology of children) {
        const values = { ...technology, parentId: row.id };
        const [child] = await tx
          .insert(categories)
          .values(values)
          .onConflictDoUpdate({ target: categories.slug, set: values })
          .returning({ id: categories.id });
        if (!child) throw new Error(`Technologie ${technology.slug} non créée`);
        categoryIds.set(technology.slug, child.id);
      }
    }

    const tagIds = new Map<string, string>();
    for (const tag of seedTags) {
      const [row] = await tx
        .insert(tags)
        .values(tag)
        .onConflictDoUpdate({ target: tags.slug, set: { name: tag.name } })
        .returning({ id: tags.id });
      if (!row) throw new Error(`Tag ${tag.slug} non créé`);
      tagIds.set(tag.slug, row.id);
    }

    const courseIds = new Map<string, string>();
    for (const { chapters: seedChapters, categorySlug, tagSlugs, ...course } of seedCourses) {
      const values = {
        ...course,
        kind: "training" as const,
        ownerId: adminId,
        categoryId: categoryIds.get(categorySlug),
        publishedAt: course.status === "published" ? new Date() : null,
        deletedAt: null,
      };
      const [row] = await tx
        .insert(courses)
        .values(values)
        .onConflictDoUpdate({ target: courses.slug, set: values })
        .returning({ id: courses.id });
      if (!row) throw new Error(`Cours ${course.slug} non créé`);
      courseIds.set(course.slug, row.id);

      await tx.delete(courseTags).where(eq(courseTags.courseId, row.id));
      for (const slug of tagSlugs) {
        const tagId = tagIds.get(slug);
        if (!tagId) throw new Error(`Tag ${slug} introuvable`);
        await tx.insert(courseTags).values({ courseId: row.id, tagId });
      }

      await tx.delete(chapters).where(eq(chapters.courseId, row.id));
      for (const [chapterIndex, chapter] of seedChapters.entries()) {
        const [chapterRow] = await tx
          .insert(chapters)
          .values({ courseId: row.id, title: chapter.title, position: chapterIndex })
          .returning({ id: chapters.id });
        if (!chapterRow) throw new Error(`Chapitre ${chapter.title} non créé`);

        for (const [lessonIndex, lesson] of chapter.lessons.entries()) {
          let videoAssetId: string | null = null;
          // Vidéo factice du FakeVideoProvider : « prête » si elle a une durée, sinon en attente.
          if (lesson.type === "video") {
            const asset = {
              kind: "video" as const,
              provider: "fake",
              providerRef: `demo/${course.slug}/${lesson.slug}`,
              status: lesson.durationSec > 0 ? ("ready" as const) : ("pending" as const),
              filename: `${lesson.slug}.mp4`,
              mimeType: "video/mp4",
              durationSec: lesson.durationSec,
              uploadedBy: adminId,
            };
            const [assetRow] = await tx
              .insert(mediaAssets)
              .values(asset)
              .onConflictDoUpdate({
                target: [mediaAssets.provider, mediaAssets.providerRef],
                set: asset,
              })
              .returning({ id: mediaAssets.id });
            videoAssetId = assetRow?.id ?? null;
          }
          await tx.insert(lessons).values({
            chapterId: chapterRow.id,
            courseId: row.id,
            title: lesson.title,
            slug: lesson.slug,
            type: lesson.type,
            position: lessonIndex,
            previewRank: lesson.previewRank,
            videoAssetId,
            // Résumé de la leçon (ADM-06) : texte ou vidéo, comme dans l'éditeur.
            content: seedTextContent(lesson),
            durationSec: lesson.durationSec,
          });
        }
      }
    }

    // Droits de démo (BR-02), en attendant le paiement : ceux du seed sont remplacés à chaque fois.
    await tx
      .delete(entitlements)
      .where(
        and(
          inArray(entitlements.userId, [...userIds.values()]),
          eq(entitlements.sourceRef, SEED_ENTITLEMENT_REF),
        ),
      );
    for (const demo of seedDemoAccounts) {
      if (!demo.entitlement) continue;
      const userId = userIds.get(demo.email);
      const { scope, courseSlug } = demo.entitlement;
      const courseId = courseSlug ? courseIds.get(courseSlug) : null;
      if (!userId || courseId === undefined) throw new Error(`Droit de ${demo.email} non créé`);
      const startsAt = new Date();
      await tx.insert(entitlements).values({
        userId,
        scope,
        courseId,
        source: scope === "course" ? "purchase" : "subscription",
        sourceRef: SEED_ENTITLEMENT_REF,
        startsAt,
        // Achat à vie : sans fin ; abonnement de démo : un an.
        endsAt: scope === "course" ? null : new Date(startsAt.getTime() + 365 * 86_400_000),
      });
    }
  });
  console.info(
    "Seed terminé : UNCHK › IDA › S1–S6 (S6 sans examen), une UE [démo] en S5, " +
      `catalogue de démo (${seedCourses.length} cours), ` +
      `comptes de démo : ${seedDemoAccounts.map((a) => a.email).join(", ")} (mot de passe : voir seed-data.ts).`,
  );
} finally {
  await close();
}
