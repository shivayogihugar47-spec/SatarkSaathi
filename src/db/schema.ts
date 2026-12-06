import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  uuid,
  pgEnum,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import type { StoredScanResult } from "@/lib/scam/types";
import type { CaseExtractedData } from "@/lib/cases/types";

// -------------------------
// Better Auth Core Tables
// -------------------------
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_user_id_idx").on(table.userId)]
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("account_user_id_idx").on(table.userId)]
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)]
);

// -------------------------
// Satark Saathi domain tables
// -------------------------
export const identifierKindEnum = pgEnum("identifier_kind", [
  "upi",
  "phone",
  "domain",
  "account",
]);

export const scans = pgTable(
  "scans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    inputType: text("input_type").notNull(), // "text" | "url" | "screenshot"
    inputText: text("input_text").notNull(), // extracted text only; never raw images
    language: text("language").notNull().default("en"), // "en" | "hi" | "kn"
    verdict: text("verdict").notNull(), // "safe" | "suspicious" | "scam"
    riskScore: integer("risk_score").notNull(),
    scamType: text("scam_type").notNull(),
    tactics: jsonb("tactics").$type<string[]>().notNull().default([]),
    result: jsonb("result").$type<StoredScanResult>().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("scans_user_created_idx").on(table.userId, table.createdAt),
  ]
);

export const reportedIdentifiers = pgTable(
  "reported_identifiers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    kind: identifierKindEnum("kind").notNull(),
    valueNormalized: text("value_normalized").notNull(),
    reportCount: integer("report_count").notNull().default(1),
    firstSeen: timestamp("first_seen").defaultNow().notNull(),
    lastSeen: timestamp("last_seen").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("reported_identifiers_kind_val_uidx").on(
      table.kind,
      table.valueNormalized
    ),
  ]
);

// One row per (user, identifier) report so a single user can only ever
// contribute once to the shared `reportCount` for a given identifier.
export const identifierReports = pgTable(
  "identifier_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: identifierKindEnum("kind").notNull(),
    valueNormalized: text("value_normalized").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("identifier_reports_user_kind_val_uidx").on(
      table.userId,
      table.kind,
      table.valueNormalized
    ),
  ]
);

export const userSettings = pgTable("user_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  language: text("language").notNull().default("en"),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const llmRateLimits = pgTable(
  "llm_rate_limits",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    route: text("route").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("llm_rate_limits_user_route_created_idx").on(
      table.userId,
      table.route,
      table.createdAt
    ),
  ]
);

export const cases = pgTable(
  "cases",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    scanId: uuid("scan_id").references(() => scans.id, { onDelete: "set null" }),
    status: text("status").notNull().default("open"), // "open" | "closed"
    paidAt: timestamp("paid_at").notNull(),
    amount: text("amount").notNull().default(""),
    utr: text("utr").notNull().default(""),
    receiverUpi: text("receiver_upi").notNull().default(""),
    receiverAccount: text("receiver_account").notNull().default(""),
    bankName: text("bank_name").notNull().default(""),
    extracted: jsonb("extracted").$type<CaseExtractedData>().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("cases_user_created_idx").on(table.userId, table.createdAt)]
);

export const caseSteps = pgTable(
  "case_steps",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    stepKey: text("step_key").notNull(),
    title: text("title").notNull(),
    done: boolean("done").notNull().default(false),
    doneAt: timestamp("done_at"),
  },
  (table) => [index("case_steps_case_id_idx").on(table.caseId)]
);

export const userScores = pgTable("user_scores", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  score: integer("score").notNull().default(0),
  streak: integer("streak").notNull().default(0),
  bestStreak: integer("best_streak").notNull().default(0),
  attempts: integer("attempts").notNull().default(0),
  correctCount: integer("correct_count").notNull().default(0),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});
