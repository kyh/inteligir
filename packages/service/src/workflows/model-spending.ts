import { getVaultDb } from "@repo/db/drizzle-client";
import { modelSpending } from "@repo/db/drizzle-schema-vault";
import { eq, sql } from "drizzle-orm";

import type { ModelUsage } from "../meaning/model.ts";
import { RefusalError } from "../vault/refusal-error.ts";

/** The most a person's workflows may have the model do in a month, in dollars. */
export const MONTHLY_LIMIT = 5;

const MICROS = 1_000_000;

// WARNING: what the writing model costs, in dollars for a million tokens: it changes with the model.
const PRICE = { input: 2, output: 10 };

const thisMonth = () => new Date().toISOString().slice(0, 7);

/** What a person's workflows spent on the model this month, in dollars. */
export const spentThisMonth = async (userId: string) => {
  const [row] = await getVaultDb(userId)
    .select({ micros: modelSpending.micros })
    .from(modelSpending)
    .where(eq(modelSpending.month, thisMonth()));

  return (row?.micros ?? 0) / MICROS;
};

export const addSpending = async (userId: string, { input, output }: ModelUsage) => {
  const micros = Math.ceil(input * PRICE.input + output * PRICE.output);

  await getVaultDb(userId)
    .insert(modelSpending)
    .values({ micros, month: thisMonth() })
    .onConflictDoUpdate({
      set: { micros: sql`${modelSpending.micros} + ${micros}` },
      target: modelSpending.month,
    });
};

/** Refuses a person whose workflows spent this month's share. */
export const refuseOverspent = async (userId: string) => {
  if ((await spentThisMonth(userId)) >= MONTHLY_LIMIT) {
    throw new RefusalError(
      `Your workflows used this month's $${String(MONTHLY_LIMIT)} of AI. They go on next month.`,
    );
  }
};
