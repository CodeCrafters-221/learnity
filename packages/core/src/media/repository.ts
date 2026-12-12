import {
  and,
  asc,
  courses,
  eq,
  inArray,
  isNull,
  lessons,
  mediaAssets,
  resources,
  sql,
} from "@learnity/db";

import type { Database } from "../shared/database.repository";
import type { LessonContent } from "../catalog/content";
import type { FileResourceKind, LessonResource, LessonVideo, MediaStatus } from "./schemas";

export type MediaKind = "video" | "image" | "file";

export type AssetRow = {
  id: string;
  kind: MediaKind;
  provider: string;
  providerRef: string;
  status: MediaStatus;
  filename: string;
  mimeType: string;
  sizeBytes: number | null;
  durationSec: number | null;
  uploadedBy: string | null;
};

export type NewAsset = Omit<AssetRow, "id" | "durationSec">;

/** Leçon d'une formation non supprimée, avec ce que le module média en lit. */
export type LessonTarget = {
  id: string;
  courseId: string;
  courseStatus: "draft" | "published";
  type: "video" | "text";
  videoAssetId: string | null;
};

export type ResourceRow = {
  id: string;
  lessonId: string | null;
  courseId: string;
  assetId: string | null;
};

export type MediaRepository = {
  findLessonTarget(lessonId: string): Promise<LessonTarget | null>;
  findAsset(assetId: string): Promise<AssetRow | null>;
  findAssets(assetIds: string[]): Promise<AssetRow[]>;
  /** Document Tiptap enregistré (ADM-06), tel quel. */
  getLessonContent(lessonId: string): Promise<unknown>;
  setLessonContent(lessonId: string, content: LessonContent): Promise<void>;
  insertAsset(asset: NewAsset): Promise<{ id: string }>;
  updateAsset(
    assetId: string,
    patch: Partial<Pick<AssetRow, "status" | "durationSec">>,
  ): Promise<void>;
  deleteAsset(assetId: string): Promise<void>;
  /** Lie la vidéo à la leçon ; la durée de la leçon suit celle de la vidéo quand elle est connue. */
  setLessonVideo(lessonId: string, assetId: string, durationSec: number | null): Promise<void>;
  /** Leçons qui affichent cette vidéo (une en pratique). */
  findLessonsByVideo(assetId: string): Promise<{ id: string }[]>;
  getLessonVideo(lessonId: string): Promise<LessonVideo | null>;
  listLessonResources(lessonId: string): Promise<LessonResource[]>;
  insertResource(resource: {
    lessonId: string;
    kind: FileResourceKind;
    title: string;
    assetId: string;
  }): Promise<{ id: string }>;
  findResource(resourceId: string): Promise<ResourceRow | null>;
  deleteResource(resourceId: string): Promise<void>;
};

// Seul fichier du module qui parle à la base (AGENTS.md, règle 3).
export function createMediaRepository(db: Database): MediaRepository {
  const assetColumns = {
    id: mediaAssets.id,
    kind: mediaAssets.kind,
    provider: mediaAssets.provider,
    providerRef: mediaAssets.providerRef,
    status: mediaAssets.status,
    filename: mediaAssets.filename,
    mimeType: mediaAssets.mimeType,
    sizeBytes: mediaAssets.sizeBytes,
    durationSec: mediaAssets.durationSec,
    uploadedBy: mediaAssets.uploadedBy,
  };

  return {
    async findLessonTarget(lessonId) {
      const [row] = await db
        .select({
          id: lessons.id,
          courseId: lessons.courseId,
          courseStatus: courses.status,
          type: lessons.type,
          videoAssetId: lessons.videoAssetId,
        })
        .from(lessons)
        .innerJoin(courses, eq(courses.id, lessons.courseId))
        .where(
          and(eq(lessons.id, lessonId), eq(courses.kind, "training"), isNull(courses.deletedAt)),
        );
      return row ?? null;
    },

    async findAsset(assetId) {
      const [row] = await db
        .select(assetColumns)
        .from(mediaAssets)
        .where(eq(mediaAssets.id, assetId));
      return row ?? null;
    },

    async findAssets(assetIds) {
      if (assetIds.length === 0) return [];
      return db.select(assetColumns).from(mediaAssets).where(inArray(mediaAssets.id, assetIds));
    },

    async getLessonContent(lessonId) {
      const [row] = await db
        .select({ content: lessons.content })
        .from(lessons)
        .where(eq(lessons.id, lessonId));
      return row?.content ?? null;
    },

    async setLessonContent(lessonId, content) {
      await db
        .update(lessons)
        .set({ content, updatedAt: new Date() })
        .where(eq(lessons.id, lessonId));
    },

    async insertAsset(asset) {
      const [row] = await db.insert(mediaAssets).values(asset).returning({ id: mediaAssets.id });
      if (!row) throw new Error("media_assets: insertion sans retour");
      return row;
    },

    async updateAsset(assetId, patch) {
      await db
        .update(mediaAssets)
        .set({ ...patch, updatedAt: new Date() })
        .where(eq(mediaAssets.id, assetId));
    },

    async deleteAsset(assetId) {
      await db.delete(mediaAssets).where(eq(mediaAssets.id, assetId));
    },

    async setLessonVideo(lessonId, assetId, durationSec) {
      await db
        .update(lessons)
        .set({
          videoAssetId: assetId,
          ...(durationSec === null ? {} : { durationSec }),
          updatedAt: new Date(),
        })
        .where(eq(lessons.id, lessonId));
    },

    async findLessonsByVideo(assetId) {
      return db.select({ id: lessons.id }).from(lessons).where(eq(lessons.videoAssetId, assetId));
    },

    async getLessonVideo(lessonId) {
      const [row] = await db
        .select({
          assetId: mediaAssets.id,
          filename: mediaAssets.filename,
          status: mediaAssets.status,
          durationSec: mediaAssets.durationSec,
        })
        .from(lessons)
        .innerJoin(mediaAssets, eq(mediaAssets.id, lessons.videoAssetId))
        .where(eq(lessons.id, lessonId));
      return row ?? null;
    },

    async listLessonResources(lessonId) {
      const rows = await db
        .select({
          id: resources.id,
          kind: resources.kind,
          title: resources.title,
          sizeBytes: mediaAssets.sizeBytes,
          isPremium: resources.isPremium,
        })
        .from(resources)
        .innerJoin(mediaAssets, eq(mediaAssets.id, resources.assetId))
        .where(eq(resources.lessonId, lessonId))
        .orderBy(asc(resources.position), asc(resources.createdAt));
      // Les liens externes n'ont pas de fichier : la jointure les écarte déjà.
      return rows.flatMap((row) => (row.kind === "link" ? [] : [{ ...row, kind: row.kind }]));
    },

    async insertResource({ lessonId, kind, title, assetId }) {
      const [row] = await db
        .insert(resources)
        .values({
          lessonId,
          kind,
          title,
          assetId,
          isPremium: true,
          position: sql`(select coalesce(max(${resources.position}) + 1, 0) from ${resources} where ${resources.lessonId} = ${lessonId})`,
        })
        .returning({ id: resources.id });
      if (!row) throw new Error("resources: insertion sans retour");
      return row;
    },

    async findResource(resourceId) {
      const [row] = await db
        .select({
          id: resources.id,
          lessonId: resources.lessonId,
          courseId: sql<string>`coalesce(${resources.courseId}, ${lessons.courseId})`,
          assetId: resources.assetId,
        })
        .from(resources)
        .leftJoin(lessons, eq(lessons.id, resources.lessonId))
        .where(eq(resources.id, resourceId));
      return row ?? null;
    },

    async deleteResource(resourceId) {
      await db.delete(resources).where(eq(resources.id, resourceId));
    },
  };
}
