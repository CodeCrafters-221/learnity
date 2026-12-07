import { and, count, eq, gte, isNull, users } from "@learnity/db";

import type { Database } from "../shared/database.repository";

export type UsersRepository = {
  /**
   * Suppression définitive, réservée à l'annulation d'une inscription qui n'a pas pu aller au bout
   * (le compte vient d'être créé, sans aucune donnée). Les suppressions demandées par un
   * utilisateur sont logiques (`deletedAt`, AUTH-07).
   */
  deleteJustCreatedUser(userId: string): Promise<void>;
  /** ADM-02 : comptes apprenants créés depuis `since`, comptes supprimés exclus. */
  countStudentsCreatedSince(since: Date): Promise<number>;
};

export function createUsersRepository(db: Database): UsersRepository {
  return {
    async deleteJustCreatedUser(userId) {
      // Sessions et comptes partent en cascade (clés étrangères ON DELETE CASCADE).
      await db.delete(users).where(eq(users.id, userId));
    },

    async countStudentsCreatedSince(since) {
      const [row] = await db
        .select({ value: count() })
        .from(users)
        .where(
          and(eq(users.role, "student"), gte(users.createdAt, since), isNull(users.deletedAt)),
        );
      return row?.value ?? 0;
    },
  };
}
