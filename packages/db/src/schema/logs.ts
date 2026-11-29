// Journaux transverses : actions admin sensibles (ADM-12) et e-mails envoyés (anti-doublon, BR-06).
import { index, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth.ts";

// Toute action admin sensible (prolonger, rembourser, accorder un droit) écrit une ligne ici.
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid().primaryKey().defaultRandom(),
    // null si l'action vient d'un job système ; on garde la ligne si le compte admin est supprimé.
    actorId: text().references(() => users.id, { onDelete: "set null" }),
    action: text().notNull(),
    targetType: text().notNull(),
    targetId: text().notNull(),
    data: jsonb().$type<Record<string, unknown>>(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("audit_logs_actor_id_idx").on(table.actorId),
    index("audit_logs_target_idx").on(table.targetType, table.targetId),
    index("audit_logs_created_at_idx").on(table.createdAt),
  ],
);

// Un e-mail n'est envoyé qu'une fois par `dedupeKey` (ex. « subscription.reminder_j3:<subscriptionId> ») :
// un job relancé deux fois n'envoie pas deux rappels.
export const emailLogs = pgTable(
  "email_logs",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text().references(() => users.id, { onDelete: "set null" }),
    type: text().notNull(),
    dedupeKey: text().notNull().unique(),
    providerMessageId: text(),
    sentAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("email_logs_user_id_idx").on(table.userId),
    index("email_logs_type_idx").on(table.type),
  ],
);
