import { defineRelations } from "drizzle-orm";

import * as agentSchema from "./agent-schema.ts";
import * as authSchema from "./auth-schema.ts";
import * as librarySchema from "./library-schema.ts";

export const relations = defineRelations({ ...agentSchema, ...authSchema, ...librarySchema });
