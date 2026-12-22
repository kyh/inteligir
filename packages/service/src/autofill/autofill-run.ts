import { db } from "@repo/db/drizzle-client";
import { file, fileSearch, job } from "@repo/db/workspace-schema";
import { and, asc, desc, eq, isNull, or } from "drizzle-orm";
import { z } from "zod";

import { agentEnabled } from "../agent/agent-preference.ts";
import { autofillJobSchema } from "../workspace/autofill-job.ts";
import type { AutofillJob } from "../workspace/autofill-job.ts";
import { fileTextJobId } from "../workspace/file-text-job.ts";
import type { JobRun } from "../workspace/job-queue.ts";
import { propertyDefs } from "../workspace/workspace-properties.ts";
import { readFile } from "../workspace/workspace-rows.ts";
import type { StoredFile } from "../workspace/workspace-rows.ts";
import type { WorkspaceWriter } from "../workspace/workspace-store.ts";
import { writeWorkspace } from "../workspace/workspace-store.ts";
import { writeFields } from "../workspace/workspace-writes.ts";
import { askAutofill } from "./autofill-ask.ts";
import type { AutofillAnswer, AutofillAsk } from "./autofill-ask.ts";
import { stillEmpty, valuesFrom, wantedFor } from "./autofill-values.ts";

const AUTOFILL_TRIES = 6;

const filledSchema = z.enum(["filled", "stale"]);

type Filler = (ask: AutofillAsk) => Promise<AutofillAnswer | null>;

// A page still being read, or a file whose text is still coming, fills once its text is there.
const stillWaits = async (accountId: string, held: StoredFile) => {
  if (held.fields.url !== null && held.fields.reading.state === "pending") {
    return true;
  }

  const [text] = await db
    .select({ id: job.id })
    .from(job)
    .where(and(eq(job.accountId, accountId), eq(job.id, fileTextJobId(held.id))));

  return text !== undefined;
};

// A file's own text first, then what its attachments say, as a saved page's article.
const searchTextOf = async (accountId: string, fileId: string) => {
  const rows = await db
    .select({ text: fileSearch.text })
    .from(fileSearch)
    .innerJoin(file, and(eq(file.accountId, fileSearch.accountId), eq(file.id, fileSearch.fileId)))
    .where(
      and(
        eq(fileSearch.accountId, accountId),
        or(eq(file.id, fileId), and(eq(file.ownerId, fileId), isNull(file.deletedAt))),
      ),
    )
    .orderBy(desc(eq(file.id, fileId)), asc(file.savedAt), asc(file.id));

  return rows.map(({ text }) => text).join("\n\n");
};

// Only values still empty land: a person's own value written meanwhile stays.
const writeValues = async (
  writer: WorkspaceWriter,
  fileId: string,
  values: ReadonlyMap<string, string | readonly string[]>,
) =>
  await writeWorkspace(writer, { answer: filledSchema, opId: undefined }, async (scope) => {
    const held = await readFile(scope.tx, scope.accountId, fileId);

    if (held === null || held.fields.deletedAt !== null) {
      return "stale";
    }

    const fresh = [...values].filter(([name]) => stillEmpty(held.fields, name));

    if (fresh.length === 0) {
      return "stale";
    }

    const properties = z
      .record(z.string(), z.json())
      .parse({ ...held.fields.properties, ...Object.fromEntries(fresh) });

    await writeFields(scope, held, { ...held.fields, properties });

    return "filled";
  });

export const autofillRun = (filler: Filler) =>
  ({
    payload: autofillJobSchema,
    run: async ({ fileId }, { accountId }) => {
      if (!(await agentEnabled(accountId))) {
        return "done";
      }

      const held = await readFile(db, accountId, fileId);

      if (held === null || held.fields.deletedAt !== null || held.fields.ownerId !== null) {
        return "done";
      }

      const wanted = wantedFor(await propertyDefs(db, accountId), held.fields);

      if (wanted.length === 0) {
        return "done";
      }

      if (await stillWaits(accountId, held)) {
        return "retry";
      }

      const answer = await filler({
        text: await searchTextOf(accountId, fileId),
        title: held.fields.title,
        url: held.fields.url,
        wanted,
      });

      const values = answer === null ? new Map() : valuesFrom(wanted, answer);

      if (values.size === 0) {
        return "done";
      }

      const writer = { accountId, actor: { kind: "fill" } } satisfies WorkspaceWriter;
      const written = await writeValues(writer, fileId, values);

      return !written.ok && written.refusal.kind === "busy" ? "retry" : "done";
    },
    tries: {
      exhausted: async ({ fileId }) => {
        await Promise.resolve();
        console.warn({ event: "autofill-gave-up", fileId });
      },
      kind: "at-most",
      max: AUTOFILL_TRIES,
    },
  }) satisfies JobRun<AutofillJob>;

export const AUTOFILL_RUN = autofillRun(askAutofill);
