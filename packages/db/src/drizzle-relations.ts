import { defineRelations } from "drizzle-orm";

import * as schema from "./drizzle-schema.ts";
import * as schemaAuth from "./drizzle-schema-auth.ts";

// WARNING: better-auth's adapter finds tables through this graph, so every table must be in it even with no relation.
export const relations = defineRelations({ ...schemaAuth, ...schema });
