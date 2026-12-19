import { showRefusal } from "./show-refusal.ts";
import type { InferClientInputs, InferClientOutputs } from "@orpc/client";
import { workspaceRefresh } from "@repo/client/workspace-cache";
import type { V1Queries } from "@repo/client/workspace-cache";
import { keptFileType } from "@repo/contract/files/file-kind";
import { organized } from "@repo/contract/workspace/cell-rules";
import { FileTree } from "@repo/contract/workspace/file-tree";
import { applyPropertyOps } from "@repo/contract/workspace/field-ops";
import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import type { ListSettings, WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { createNote } from "@repo/client/note-bodies";
import type { NoteMade } from "@repo/client/note-bodies";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import { toast } from "@repo/ui/lib/toast";
import { mutationOptions, notifyManager } from "@tanstack/react-query";
import type { InfiniteData, MutationFunctionContext, QueryClient } from "@tanstack/react-query";

import type { ListedFile } from "@repo/client/workspace-queries";
import { newId } from "./new-id.ts";
import { uploadFile } from "./workspace-files.ts";
import type { FileCloud } from "./workspace-files.ts";
import type { CloudWire } from "./v1.ts";

type Outputs = InferClientOutputs<V1Client>["workspace"];

type Inputs = InferClientInputs<V1Client>["workspace"];

type ListingAnswer = Outputs["listing"]["page"];

type FileAnswer = Outputs["files"]["row"];

type ScopesAnswer = Outputs["listing"]["scopes"];

type OrganizeInput = Inputs["files"]["organize"];

type Container = ScopesAnswer["containers"][number];

export type ContainerOp =
  | {
      readonly op: "create";
      readonly id: string;
      readonly list: ListSettings | null;
      readonly parentId: string | null;
      readonly title: string;
    }
  | { readonly op: "rename"; readonly id: string; readonly title: string }
  | { readonly op: "move"; readonly id: string; readonly parentId: string | null }
  | { readonly op: "delete"; readonly id: string };

interface Overlay {
  readonly row: (row: ListedFile) => ListedFile | null;
  readonly file: (file: FileAnswer) => FileAnswer;
}

type Change<T> =
  | {
      readonly kind: "held";
      readonly id: string;
      readonly at: number;
      readonly before: T;
      readonly laid: T | undefined;
    }
  | { readonly kind: "added"; readonly id: string; readonly laid: T };

const changesIn = <T extends { readonly id: string }>(
  before: readonly T[],
  after: readonly T[],
) => {
  const remaining = new Map(after.map((entry) => [entry.id, entry]));
  const changes: Change<T>[] = [];

  for (const [at, entry] of before.entries()) {
    const laid = remaining.get(entry.id);
    remaining.delete(entry.id);

    if (laid !== entry) {
      changes.push({ at, before: entry, id: entry.id, kind: "held", laid });
    }
  }

  for (const [id, laid] of remaining) {
    changes.push({ id, kind: "added", laid });
  }

  return changes;
};

const undoneIn = <T extends { readonly id: string }>(
  list: readonly T[],
  changes: readonly Change<T>[],
) => {
  const next = [...list];

  for (const change of changes) {
    const index = next.findIndex((entry) => entry.id === change.id);

    if ((index === -1 ? undefined : next[index]) !== change.laid) {
      continue;
    }

    if (index !== -1) {
      next.splice(index, 1);
    }

    if (change.kind === "held") {
      next.splice(index === -1 ? change.at : index, 0, change.before);
    }
  }

  return next;
};

type Rollback = () => void;

const layOver = async (
  queryClient: QueryClient,
  orpc: V1Queries,
  ids: ReadonlySet<string>,
  overlay: Overlay,
) => {
  const listings = { queryKey: orpc.workspace.listing.page.key({ type: "infinite" }) };
  const files = { queryKey: orpc.workspace.files.row.key() };
  await Promise.all([queryClient.cancelQueries(listings), queryClient.cancelQueries(files)]);

  const undo: Rollback[] = [];

  notifyManager.batch(() => {
    for (const [key, before] of queryClient.getQueriesData<FileAnswer>(files)) {
      if (before === undefined || !ids.has(before.id)) {
        continue;
      }

      const shown = queryClient.setQueryData<FileAnswer>(key, overlay.file(before));

      undo.push(() => {
        if (shown !== undefined && queryClient.getQueryData(key) === shown) {
          queryClient.setQueryData<FileAnswer>(key, before);
        }
      });
    }

    for (const [key, before] of queryClient.getQueriesData<InfiniteData<ListingAnswer>>(listings)) {
      if (before === undefined) {
        continue;
      }

      const after = queryClient.setQueryData<InfiniteData<ListingAnswer>>(key, {
        ...before,
        pages: before.pages.map((page) => ({
          ...page,
          files: page.files.flatMap((row) => (ids.has(row.id) ? (overlay.row(row) ?? []) : row)),
        })),
      });

      const changes = before.pages.map((page, index) =>
        changesIn(page.files, after?.pages[index]?.files ?? page.files),
      );

      if (changes.some((page) => page.length > 0)) {
        undo.push(() => {
          queryClient.setQueryData<InfiniteData<ListingAnswer>>(key, (data) =>
            data === undefined ? data : restorePages(data, changes),
          );
        });
      }
    }
  });

  return () => {
    notifyManager.batch(() => {
      for (const rollback of undo) {
        rollback();
      }
    });
  };
};

const restorePages = (
  data: InfiniteData<ListingAnswer>,
  changes: readonly Change<ListedFile>[][],
) => {
  const listed = new Set(data.pages.flatMap((page) => page.files.map((row) => row.id)));

  return {
    ...data,
    pages: data.pages.map((page, index) => ({
      ...page,
      files: undoneIn(
        page.files,
        (changes[index] ?? []).filter(
          (change) => change.laid !== undefined || !listed.has(change.id),
        ),
      ),
    })),
  };
};

const knownParentId = (parent: OrganizeInput["parent"]) => {
  if (parent === undefined || parent === null) {
    return parent;
  }

  return "id" in parent ? parent.id : undefined;
};

export const organizedOverlay = (input: OrganizeInput) => {
  const parentId = knownParentId(input.parent);
  const now = Date.now();

  const fields = (held: WorkspaceFileFields) => organized(held, input, parentId, now);

  const retitled = <C extends { readonly title: string }>(card: C) =>
    (input.title === undefined ? card : { ...card, title: input.title }) satisfies C;

  return {
    file: (file) => ({ ...file, card: retitled(file.card), fields: fields(file.fields) }),
    row: (row) => ({ ...row, card: retitled(row.card), fields: fields(row.fields) }),
  } satisfies Overlay;
};

const changeFields = (change: (held: WorkspaceFileFields) => WorkspaceFileFields) =>
  ({
    file: (file) => ({ ...file, fields: change(file.fields) }),
    row: (row) => ({ ...row, fields: change(row.fields) }),
  }) satisfies Overlay;

const fieldsOverlay = (ops: readonly PropertyOp[]) =>
  changeFields((fields) => {
    const outcome = applyPropertyOps(fields, ops);

    return outcome.kind === "applied" ? outcome.fields : fields;
  });

const deletedAt = (at: number | null) =>
  ({
    file: (file) => ({ ...file, fields: { ...file.fields, deletedAt: at } }),
    row: () => null,
  }) satisfies Overlay;

const deletedNow = () => deletedAt(Date.now());

const PURGED: Overlay = { file: (file) => file, row: () => null };

const containersAfter = (containers: ScopesAnswer["containers"], op: ContainerOp) => {
  if (op.op === "create") {
    const { id, parentId, title } = op;

    return [...containers, { id, files: 0, kind: "folder" as const, parentId, title }];
  }

  if (op.op === "delete") {
    const gone = new FileTree(containers).subtree(op.id);

    return containers.filter((held) => !gone.has(held.id));
  }

  const patch = op.op === "rename" ? { title: op.title } : { parentId: op.parentId };

  return containers.map((held) => (held.id === op.id ? { ...held, ...patch } : held));
};

export interface SaveInto {
  readonly parentId: string | null;
}

const selected = (input: { ids: readonly string[] }) => input.ids;

const EMPTY_NOTE: NoteMade = { blocks: [], title: "" };

export const workspaceWrites = ({
  cloud,
  wire: { client, orpc },
}: {
  readonly cloud: FileCloud;
  readonly wire: CloudWire;
}) => {
  const { moved: queued, viewed, unqueued } = workspaceRefresh(orpc);

  const overlaid = <I>(
    idsOf: (input: I) => readonly string[],
    overlayOf: (input: I) => Overlay,
    failed: string | null,
  ) => ({
    onError: (cause: unknown, _input: I, rollback: Rollback | undefined) => {
      rollback?.();

      if (failed !== null) {
        toast.error(refusalText(cause, failed));
      }
    },
    onMutate: async (input: I, { client: queryClient }: MutationFunctionContext) =>
      await layOver(queryClient, orpc, new Set(idsOf(input)), overlayOf(input)),
    ...queued,
  });

  return {
    organize: (failed: string | null = null) =>
      orpc.workspace.files.organize.mutationOptions(overlaid(selected, organizedOverlay, failed)),
    remove: () => orpc.workspace.files.delete.mutationOptions(overlaid(selected, deletedNow, null)),
    restore: () =>
      orpc.workspace.files.restore.mutationOptions(overlaid(selected, () => deletedAt(null), null)),
    purge: () => orpc.workspace.files.purge.mutationOptions(overlaid(selected, () => PURGED, null)),
    writeFields: () =>
      orpc.workspace.write.mutationOptions(
        overlaid(
          (input: Inputs["write"]) => [input.fileId],
          (input) => fieldsOverlay(input.ops),
          "That couldn't be changed.",
        ),
      ),
    setList: () =>
      orpc.workspace.files.setList.mutationOptions(
        overlaid(
          (input: Inputs["files"]["setList"]) => [input.id],
          (input) => changeFields((fields) => ({ ...fields, list: input.list })),
          "That list couldn't be changed.",
        ),
      ),
    containers: () =>
      mutationOptions<unknown, Error, ContainerOp, readonly Change<Container>[]>({
        mutationFn: async (op: ContainerOp) => {
          switch (op.op) {
            case "create": {
              const made = await client.workspace.files.create({
                blocks: [],
                id: op.id,
                kind: "folder",
                parentId: op.parentId,
                savedAt: Date.now(),
                title: op.title,
              });

              if (op.list !== null) {
                return await client.workspace.files.setList({
                  id: op.id,
                  list: op.list,
                  opId: newId(),
                });
              }

              return made;
            }

            case "rename": {
              return await client.workspace.files.organize({ ids: [op.id], title: op.title });
            }

            case "move": {
              return await client.workspace.files.organize({
                ids: [op.id],
                parent: op.parentId === null ? null : { id: op.parentId },
              });
            }

            case "delete": {
              return await client.workspace.files.delete({ ids: [op.id] });
            }

            default: {
              throw new Error(`unexpected ${String(op satisfies never)}`);
            }
          }
        },
        onError: (cause, _op, changes, { client: queryClient }) => {
          queryClient.setQueryData(orpc.workspace.listing.scopes.queryKey(), (scopes) =>
            scopes === undefined || changes === undefined
              ? scopes
              : { ...scopes, containers: undoneIn(scopes.containers, changes) },
          );
          toast.error(refusalText(cause, "That folder couldn't be changed."));
        },
        onMutate: async (op, { client: queryClient }) => {
          const scopesKey = orpc.workspace.listing.scopes.queryKey();
          await queryClient.cancelQueries({ queryKey: scopesKey });
          const before = queryClient.getQueryData(scopesKey);

          if (before === undefined) {
            return [];
          }

          const after = queryClient.setQueryData(scopesKey, {
            ...before,
            containers: containersAfter(before.containers, op),
          });

          return changesIn(before.containers, after?.containers ?? before.containers);
        },
        ...queued,
      }),
    refresh: () =>
      orpc.workspace.files.refresh.mutationOptions({
        onError: showRefusal("The page couldn't be read again."),
        onSuccess: ({ file }) => {
          toast.success(
            file.fields.url === null
              ? "Reading the file again. Its text replaces the text shown soon."
              : "Reading the page again. Its text lands soon.",
          );
        },
      }),
    createNote: () =>
      mutationOptions({
        mutationFn: async ({ into, note = EMPTY_NOTE }: { into: SaveInto; note?: NoteMade }) =>
          await createNote(client, note, { ...into, id: newId() }),
        ...unqueued,
      }),
    saveLink: () => orpc.workspace.files.saveLink.mutationOptions(unqueued),
    addFile: () =>
      mutationOptions({
        mutationFn: async ({ file, into }: { file: File; into: SaveInto }) => {
          const sha = await uploadFile(
            cloud,
            new Uint8Array(await file.arrayBuffer()),
            keptFileType(file.type),
          );

          const { file: added } = await client.workspace.files.upload({
            parentId: into.parentId,
            id: newId(),
            name: file.name,
            savedAt: Date.now(),
            sha,
          });

          return added;
        },
        ...unqueued,
      }),
    sweep: () => orpc.workspace.files.sweep.mutationOptions(queued),
    saveView: () =>
      orpc.workspace.views.save.mutationOptions({
        onError: showRefusal("The view couldn't be saved."),
        ...viewed,
      }),
    removeView: () =>
      orpc.workspace.views.remove.mutationOptions({
        onError: showRefusal("The view couldn't be deleted."),
        ...viewed,
      }),
  };
};
