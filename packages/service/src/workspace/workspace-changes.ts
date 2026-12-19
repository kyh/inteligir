import type { workspaceMovedSchema } from "@repo/contract/workspace/workspace-wire";
import { agentThread } from "@repo/db/agent-schema";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { file, purgedFile } from "@repo/db/workspace-schema";
import { and, asc, eq, gt, inArray } from "drizzle-orm";
import type { z } from "zod";

import { savedViews } from "./saved-views.ts";

type WorkspaceMoved = z.infer<typeof workspaceMovedSchema>;

const MOVED_IDS_MAX = 200;

const EVERYTHING: WorkspaceMoved = { files: "all", threads: "all", tree: true };

export const workspaceChanges = async (db: DbExecutor, accountId: string, after?: number) => {
  const { head, viewsSeq } = await savedViews(db, accountId);

  if (after === undefined || after === head) {
    return { head, moved: null };
  }

  if (after > head) {
    return { head, moved: EVERYTHING };
  }

  const [files, purged, parents, threads] = await Promise.all([
    db
      .select({ id: file.id, seq: file.seq })
      .from(file)
      .where(and(eq(file.accountId, accountId), gt(file.seq, after)))
      .orderBy(asc(file.seq))
      .limit(MOVED_IDS_MAX + 1),
    db
      .select({ id: purgedFile.id, seq: purgedFile.seq })
      .from(purgedFile)
      .where(and(eq(purgedFile.accountId, accountId), gt(purgedFile.seq, after)))
      .orderBy(asc(purgedFile.seq))
      .limit(MOVED_IDS_MAX + 1),
    db
      .select({ id: file.id })
      .from(file)
      .where(
        and(
          eq(file.accountId, accountId),
          gt(file.seq, after),
          inArray(file.kind, ["folder", "list", "note"]),
        ),
      )
      .limit(1),
    db
      .select({ id: agentThread.id })
      .from(agentThread)
      .where(and(eq(agentThread.accountId, accountId), gt(agentThread.seq, after)))
      .orderBy(asc(agentThread.seq))
      .limit(MOVED_IDS_MAX + 1),
  ]);

  const stamped = [...files, ...purged];
  const treeMoved = parents.length > 0 || purged.length > 0 || viewsSeq > after;

  if (stamped.length === 0 && threads.length === 0 && !treeMoved) {
    return { head, moved: null };
  }

  const moved: WorkspaceMoved = {
    files: stamped.length > MOVED_IDS_MAX ? "all" : stamped,
    threads: threads.length > MOVED_IDS_MAX ? "all" : threads.map(({ id }) => id),
    tree: treeMoved,
  };

  return { head, moved };
};
