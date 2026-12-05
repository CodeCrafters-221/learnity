import { auditLogs } from "@learnity/db";

import type { Database } from "./database.repository";

export type AuditEntry = {
  /** null pour une action d'un job système. */
  actorId: string | null;
  /** Verbe pointé, ex. « category.deleted », « subscription.extended ». */
  action: string;
  targetType: string;
  targetId: string;
  data?: Record<string, unknown>;
};

/** ADM-12 : journal des actions admin sensibles. */
export type AuditLog = { record(entry: AuditEntry): Promise<void> };

export function createAuditLog(db: Database): AuditLog {
  return {
    async record(entry) {
      await db.insert(auditLogs).values(entry);
    },
  };
}
