import type { ParentTarget } from "@repo/contract/workspace/workspace-rules";

import { withAttachments } from "./workspace-attachments.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";
import { writeNewFiles } from "./file-writes.ts";
import type { NewFile } from "./file-writes.ts";
import { parentOfTarget, withContents } from "./workspace-parents.ts";
import { refuse } from "./workspace-refusal.ts";
import { readFileWhole } from "./workspace-rows.ts";
import type { WriteScope } from "./workspace-store.ts";

export interface DuplicateInput {
  readonly id: string;
  readonly newId?: string | undefined;
  readonly parent?: ParentTarget | undefined;
  readonly title?: string | undefined;
}

type Whole = NonNullable<Awaited<ReturnType<typeof readFileWhole>>>;

interface Copying {
  readonly input: DuplicateInput;
  readonly parentId: string | null;
  readonly newIds: ReadonlyMap<string, string>;
  readonly now: number;
}

const copyOf = ({ input, newIds, now, parentId }: Copying, whole: Whole) => {
  const { fields, id } = whole.file;
  const top = id === input.id;
  const owner = fields.ownerId;

  return {
    blocks: whole.blocks,
    fields: {
      ...fields,
      ownerId: owner === null ? null : (newIds.get(owner) ?? null),
      parentId: top ? parentId : (newIds.get(fields.parentId ?? "") ?? null),
      savedAt: now,
      title: top ? (input.title ?? fields.title) : fields.title,
    },
    id: newIds.get(id) ?? mintWorkspaceId(now),
  } satisfies NewFile;
};

const copied = (whole: Whole | null): whole is Whole =>
  whole !== null && whole.file.fields.kind !== "url" && whole.file.fields.deletedAt === null;

const parentFor = async (scope: WriteScope, input: DuplicateInput, top: Whole, topId: string) =>
  input.parent === undefined
    ? top.file.fields.parentId
    : ((await parentOfTarget(scope, input.parent, [topId])) ?? null);

/**
 * Copies a file with its body, properties and attachments, or a folder with everything in it.
 * A saved link is left out: the workspace keeps one file per address.
 */
export const duplicateFile = async (scope: WriteScope, input: DuplicateInput) => {
  const top = await readFileWhole(scope.tx, scope.accountId, input.id);

  if (!copied(top)) {
    return refuse({ kind: "not-found" });
  }

  const topId = input.newId ?? mintWorkspaceId(scope.now);
  const inside = await withContents(scope, [input.id]);
  const ids = await withAttachments(scope.tx, scope.accountId, inside);

  const copying: Copying = {
    input,
    newIds: new Map(ids.map((id) => [id, id === input.id ? topId : mintWorkspaceId(scope.now)])),
    now: scope.now,
    parentId: await parentFor(scope, input, top, topId),
  };

  const copies = [];

  // Parents land before what they hold, and owners before their attachments.
  for (const id of ids) {
    const whole = id === input.id ? top : await readFileWhole(scope.tx, scope.accountId, id);

    if (copied(whole)) {
      const [one] = await writeNewFiles(scope, [copyOf(copying, whole)]);

      if (one === undefined || !one.ok) {
        return refuse(one?.refusal ?? { kind: "conflict" });
      }

      copies.push(one.value);
    }
  }

  return copies[0] ?? refuse({ kind: "not-found" });
};
