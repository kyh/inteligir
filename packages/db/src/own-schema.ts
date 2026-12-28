import { pgSchema } from "drizzle-orm/pg-core";

export const SCHEMA = "inteligir";

/** The site's tables are in a Postgres schema of their own, so it can share a database. */
export const ownSchema = pgSchema(SCHEMA);
