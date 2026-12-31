import { defineRelations } from "drizzle-orm";

import * as schemaAuth from "./drizzle-schema-auth.ts";

// WARNING: better-auth's adapter finds tables through this graph, so every table of its own must be in it even with no relation.
export const relations = defineRelations(schemaAuth);
