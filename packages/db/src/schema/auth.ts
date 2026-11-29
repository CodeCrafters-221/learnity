// Tables de l'authentification (Better Auth, voir docs/adr/0001-authentification.md).
// Champs et types attendus par Better Auth 1.x avec l'adaptateur Drizzle (`usePlural: true`) ;
// le bloc auth les revérifiera avec le CLI de Better Auth et ajoutera une migration si besoin.
// Les colonnes sont en camelCase côté TypeScript et en snake_case en base (option `casing`).
import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  bigint,
} from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["student", "admin"]);
export const userGoal = pgEnum("user_goal", ["discover", "career_change", "studies", "freelance"]);
export const userLevel = pgEnum("user_level", ["beginner", "intermediate", "advanced"]);

const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

// « users » au pluriel : « user » est un mot réservé de PostgreSQL (`select * from user` renvoie
// l'utilisateur de la connexion, pas la table).
export const users = pgTable(
  "users",
  {
    id: text().primaryKey(),
    name: text().notNull(),
    email: text().notNull().unique(),
    emailVerified: boolean().notNull().default(false),
    image: text(),
    // Champs Learnity (déclarés en `additionalFields` dans Better Auth). Le rôle est vérifié côté serveur.
    role: userRole().notNull().default("student"),
    goal: userGoal(),
    level: userLevel(),
    xpTotal: integer().notNull().default(0),
    // Suppression logique (AGENTS.md) : un compte supprimé garde son historique de paiements.
    deletedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (table) => [index("users_role_idx").on(table.role)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: text().primaryKey(),
    token: text().notNull().unique(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    ipAddress: text(),
    userAgent: text(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (table) => [
    index("sessions_user_id_idx").on(table.userId),
    index("sessions_expires_at_idx").on(table.expiresAt),
  ],
);

// Un compte par moyen de connexion : « credential » (e-mail + mot de passe haché en scrypt) ou « google ».
export const accounts = pgTable(
  "accounts",
  {
    id: text().primaryKey(),
    accountId: text().notNull(),
    providerId: text().notNull(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: timestamp({ withTimezone: true }),
    refreshTokenExpiresAt: timestamp({ withTimezone: true }),
    scope: text(),
    password: text(),
    ...timestamps,
  },
  (table) => [index("accounts_user_id_idx").on(table.userId)],
);

// Jetons de vérification d'e-mail et de réinitialisation de mot de passe (expiration 1 h, AUTH-04).
export const verifications = pgTable(
  "verifications",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    ...timestamps,
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)],
);

// Compteurs de la limitation de débit de Better Auth (connexion, mot de passe oublié), stockés en base.
export const rateLimits = pgTable("rate_limits", {
  id: text()
    .primaryKey()
    .default(sql`gen_random_uuid()::text`),
  key: text().notNull().unique(),
  count: integer().notNull(),
  lastRequest: bigint({ mode: "number" }).notNull(),
});
