import { db } from "@repo/db/drizzle-client";

export const databaseAnswers = async () => {
  await db.execute("select 1");
};
