import { job } from "@repo/db/workspace-schema";
import { notInArray } from "drizzle-orm";

export const notSettling = notInArray(job.kind, ["auto-file", "meaning"]);
