import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { db } from "@repo/db/drizzle-client";
import { applyBodyChanges } from "@repo/editor/headless/body/body-change";
import { bodyOfValue, editorValueOf } from "@repo/editor/headless/body/note-blocks";
import type { ViewEdit } from "@repo/editor/headless/body/file-edit";
import { BASE_KIT } from "@repo/editor/headless/kits/base-kit";
import { createSlateEditor } from "platejs";
import { z } from "zod";

import { editOutcomeOf } from "../workspace/workspace-codec.ts";
import { refuse } from "../workspace/workspace-refusal.ts";
import type { WorkspaceResult } from "../workspace/workspace-refusal.ts";
import { readFileWhole } from "../workspace/workspace-rows.ts";
import { priorAnswer, writeWorkspace } from "../workspace/workspace-store.ts";
import type { WorkspaceWriter } from "../workspace/workspace-store.ts";
import { writeBody } from "./write-body.ts";

const EDIT_TRIES = 2;

const editedSchema = z.object({ seq: z.number() });

export interface EditInput {
  readonly id: string;
  readonly edits: readonly ViewEdit[];
  readonly opId?: string | undefined;
}

interface MadeEdit {
  readonly baseVersion: number;
  readonly blocks: readonly BodyBlock[];
}

const makeEdit = async (accountId: string, input: EditInput) => {
  const whole = await readFileWhole(db, accountId, input.id);

  if (whole === null || whole.file.fields.deletedAt !== null) {
    return { ok: false, refusal: { kind: "not-found" } } satisfies WorkspaceResult<MadeEdit>;
  }

  const value = editorValueOf(whole.blocks);

  const outcome = await editOutcomeOf(db, accountId, {
    blocks: bodyOfValue(value).blocks,
    edits: input.edits,
    fileId: input.id,
  });

  switch (outcome.kind) {
    case "refused": {
      return {
        ok: false,
        refusal: { kind: "edit-refused", refusal: outcome.refusal },
      } satisfies WorkspaceResult<MadeEdit>;
    }

    case "failed": {
      return {
        ok: false,
        refusal: { kind: "edit-refused", refusal: { edit: outcome.edit, kind: "unstorable" } },
      } satisfies WorkspaceResult<MadeEdit>;
    }

    case "changed": {
      const editor = createSlateEditor({ nodeId: true, plugins: BASE_KIT, value });

      if (applyBodyChanges(editor, outcome.changes).kind === "moved") {
        throw new Error(`an edit of ${input.id} named blocks its own reading did not hold`);
      }

      const edited = bodyOfValue(editor.children);

      if (edited.kind === "partial") {
        return { ok: false, refusal: { kind: "too-large" } } satisfies WorkspaceResult<MadeEdit>;
      }

      return {
        ok: true,
        value: { baseVersion: whole.bodyVersion, blocks: edited.blocks },
      } satisfies WorkspaceResult<MadeEdit>;
    }

    default: {
      throw new Error(`unexpected ${String(outcome satisfies never)}`);
    }
  }
};

export const editBody = async (writer: WorkspaceWriter, input: EditInput) => {
  const { opId } = input;

  const prior =
    opId === undefined ? null : await priorAnswer(db, writer.accountId, opId, editedSchema);

  if (prior !== null) {
    return { ok: true, value: prior.value } satisfies WorkspaceResult<
      z.output<typeof editedSchema>
    >;
  }

  for (let tries = 0; tries < EDIT_TRIES; tries += 1) {
    const made = await makeEdit(writer.accountId, input);

    if (!made.ok) {
      return made;
    }

    const { baseVersion, blocks } = made.value;

    const written = await writeWorkspace(writer, { answer: editedSchema, opId }, async (scope) => {
      const write = await writeBody(scope, { baseVersion, blocks, fileId: input.id });

      switch (write.kind) {
        case "saved": {
          return { seq: write.seq };
        }

        case "stale": {
          return refuse({ kind: "conflict" });
        }

        case "full": {
          return refuse({ kind: "too-large" });
        }

        case "deleted": {
          return refuse({ kind: "not-found" });
        }

        default: {
          throw new Error(`unexpected ${String(write satisfies never)}`);
        }
      }
    });

    if (written.ok || written.refusal.kind !== "conflict") {
      return written;
    }
  }

  return { ok: false, refusal: { kind: "busy" } } satisfies WorkspaceResult<
    z.output<typeof editedSchema>
  >;
};
