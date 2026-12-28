import { defineRelations } from "drizzle-orm";

import * as authSchema from "./auth-schema.ts";
import * as siteSchema from "./site-schema.ts";

export const relations = defineRelations({ ...authSchema, ...siteSchema });
