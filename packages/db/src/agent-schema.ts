import { TURN_END_REASONS } from "@repo/contract/library/agent-events";
import { ROUTINE_RUN_STATUSES, ROUTINE_TRIGGERS } from "@repo/contract/library/routines";
import type { RoutineWhen } from "@repo/contract/library/routines";
import { THREAD_STATUSES } from "@repo/contract/library/library-wire";
import { sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import {
  bigint,
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { user } from "./auth-schema.ts";

const TURN_STOPS = ["allowance", "budget", "steps"] as const;

const USAGE_KINDS = ["turn", "model", "search"] as const;

export const agentThreadStatus = pgEnum("agent_thread_status", THREAD_STATUSES);
export const agentTurnOutcome = pgEnum("agent_turn_outcome", TURN_END_REASONS);
export const agentTurnStop = pgEnum("agent_turn_stop", TURN_STOPS);
export const agentUsageKind = pgEnum("agent_usage_kind", USAGE_KINDS);
export const agentRoutineTrigger = pgEnum("agent_routine_trigger", ROUTINE_TRIGGERS);
export const agentRoutineRunStatus = pgEnum("agent_routine_run_status", ROUTINE_RUN_STATUSES);

const ms = (name: string) => bigint(name, { mode: "number" });

const accountId = () =>
  text("account_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

export const agentThread = pgTable.withRLS(
  "agent_thread",
  {
    accountId: accountId(),
    createdAt: ms("created_at").notNull(),
    deletedAt: ms("deleted_at"),
    eveSessionId: text("eve_session_id"),
    eveSessionNumber: integer("eve_session_number").notNull(),
    eveSessionStartedAt: ms("eve_session_started_at"),
    id: text("id").notNull(),
    purgeTriedAt: ms("purge_tried_at"),
    seq: ms("seq").notNull(),
    status: agentThreadStatus("status").notNull(),
    title: text("title").notNull(),
    updatedAt: ms("updated_at").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.id] }),
    uniqueIndex("agent_thread_eve_session").on(table.eveSessionId),
    index("agent_thread_listed").on(table.accountId, table.updatedAt.desc().nullsFirst()),
    index("agent_thread_seq").on(table.accountId, table.seq),
    index("agent_thread_deleted")
      .on(table.deletedAt)
      .where(sql`${table.deletedAt} is not null`),
    check(
      "agent_thread_session_started",
      sql`(${table.eveSessionId} is null) = (${table.eveSessionStartedAt} is null)`,
    ),
  ],
);

const threadFk = (name: string, columns: [AnyPgColumn, AnyPgColumn]) =>
  foreignKey({ columns, foreignColumns: [agentThread.accountId, agentThread.id], name }).onDelete(
    "cascade",
  );

export const agentThreadEvent = pgTable.withRLS(
  "agent_thread_event",
  {
    accountId: text("account_id").notNull(),
    at: ms("at").notNull(),
    event: jsonb("event").notNull(),
    eveSessionNumber: integer("eve_session_number").notNull(),
    index: integer("index").notNull(),
    line: integer("line").notNull(),
    threadId: text("thread_id").notNull(),
    type: text("type").notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.accountId, table.threadId, table.eveSessionNumber, table.line, table.index],
    }),
    threadFk("agent_thread_event_thread_fk", [table.accountId, table.threadId]),
  ],
);

export const agentTurn = pgTable.withRLS(
  "agent_turn",
  {
    accountId: text("account_id").notNull(),
    eveSessionNumber: integer("eve_session_number").notNull(),
    eveTurnId: text("eve_turn_id").notNull(),
    number: integer("number").notNull(),
    outcome: agentTurnOutcome("outcome"),
    settledAt: ms("settled_at"),
    startedAt: ms("started_at").notNull(),
    stopReason: agentTurnStop("stop_reason"),
    threadId: text("thread_id").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.threadId, table.number] }),
    threadFk("agent_turn_thread_fk", [table.accountId, table.threadId]),
    uniqueIndex("agent_turn_eve_turn").on(
      table.accountId,
      table.threadId,
      table.eveSessionNumber,
      table.eveTurnId,
    ),
    index("agent_turn_started").on(table.accountId, table.startedAt),
    check("agent_turn_settled", sql`(${table.settledAt} is null) = (${table.outcome} is null)`),
  ],
);

export const agentUsage = pgTable.withRLS(
  "agent_usage",
  {
    accountId: accountId(),
    at: ms("at").notNull(),
    costMicroUsd: bigint("cost_micro_usd", { mode: "number" }).notNull(),
    eveSessionNumber: integer("eve_session_number").notNull(),
    index: integer("index").notNull(),
    kind: agentUsageKind("kind").notNull(),
    line: integer("line").notNull(),
    threadId: text("thread_id").notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.accountId, table.threadId, table.eveSessionNumber, table.line, table.index],
    }),
    index("agent_usage_account_at").on(table.accountId, table.at),
    index("agent_usage_at").on(table.at),
  ],
);

export const agentPreference = pgTable.withRLS("agent_preference", {
  accountId: accountId().primaryKey(),
  enabled: boolean("enabled").notNull(),
  filingRules: text("filing_rules"),
  modelKey: text("model_key"),
  modelKeyHint: text("model_key_hint"),
});

export const agentDeletedAccountSession = pgTable.withRLS(
  "agent_deleted_account_session",
  {
    accountId: text("account_id").notNull(),
    eveSessionId: text("eve_session_id").primaryKey(),
    eveSessionNumber: integer("eve_session_number").notNull(),
    keptAt: ms("kept_at").notNull(),
    threadId: text("thread_id").notNull(),
    triedAt: ms("tried_at"),
  },
  (table) => [index("agent_deleted_account_session_account").on(table.accountId)],
);

export const agentRoutine = pgTable.withRLS(
  "agent_routine",
  {
    accountId: accountId(),
    createdAt: ms("created_at").notNull(),
    id: text("id").notNull(),
    instruction: text("instruction").notNull(),
    name: text("name").notNull(),
    nextRunAt: ms("next_run_at"),
    paused: boolean("paused").notNull(),
    savesSeenThrough: ms("saves_seen_through").notNull(),
    timeZone: text("time_zone").notNull(),
    updatedAt: ms("updated_at").notNull(),
    when: jsonb("when").$type<RoutineWhen>().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.id] }),
    index("agent_routine_due")
      .on(table.nextRunAt)
      .where(sql`not ${table.paused} and ${table.nextRunAt} is not null`),
    index("agent_routine_saves")
      .on(table.accountId)
      .where(sql`not ${table.paused} and ${table.when}->>'kind' = 'newSaves'`),
  ],
);

export const agentRoutineRun = pgTable.withRLS(
  "agent_routine_run",
  {
    accountId: text("account_id").notNull(),
    at: ms("at").notNull(),
    error: text("error"),
    id: text("id").notNull(),
    routineId: text("routine_id").notNull(),
    status: agentRoutineRunStatus("status").notNull(),
    threadId: text("thread_id"),
    trigger: agentRoutineTrigger("trigger").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.id] }),
    foreignKey({
      columns: [table.accountId, table.routineId],
      foreignColumns: [agentRoutine.accountId, agentRoutine.id],
      name: "agent_routine_run_routine_fk",
    }).onDelete("cascade"),
    index("agent_routine_run_listed").on(table.accountId, table.routineId, table.at.desc()),
  ],
);
