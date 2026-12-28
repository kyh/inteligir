import { defineRelations } from "drizzle-orm";

import * as agentSchema from "./agent-schema.ts";
import * as authSchema from "./auth-schema.ts";
import * as vaultSchema from "./vault-schema.ts";
import * as workspaceSchema from "./workspace-schema.ts";

export const relations = defineRelations({
  ...agentSchema,
  ...authSchema,
  ...vaultSchema,
  ...workspaceSchema,
});
