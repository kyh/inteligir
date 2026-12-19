import { showRefusal } from "./show-refusal.ts";
import type { InferClientInputs, InferClientOutputs } from "@orpc/client";
import { workspaceRefresh } from "@repo/client/workspace-cache";
import type { V1Queries } from "@repo/client/workspace-cache";
import { keptFileType } from "@repo/contract/items/item-kind";
import { organized } from "@repo/contract/workspace/cell-rules";
import { ItemTree } from "@repo/contract/workspace/item-tree";
import { applyPropertyOps } from "@repo/contract/workspace/field-ops";
import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import type { WorkspaceItemFields } from "@repo/contract/workspace/workspace-item";
import { createNote } from "@repo/client/note-bodies";
import type { NoteMade } from "@repo/client/note-bodies";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import { toast } from "@repo/ui/lib/toast";
import { mutationOptions, notifyManager } from "@tanstack/react-query";
import type { InfiniteData, MutationFunctionContext, QueryClient } from "@tanstack/react-query";

import type { ListedItem } from "@repo/client/workspace-queries";
import { newId } from "./new-id.ts";
import { uploadFile } from "./workspace-files.ts";
import type { FileCloud } from "./workspace-files.ts";
import type { CloudWire } from "./v1.ts";

type Outputs = InferClientOutputs<V1Client>["workspace"];

type Inputs = InferClientInputs<V1Client>["workspace"];

type ListingAnswer = Outputs["listing"]["page"];

type ItemAnswer = Outputs["items"]["row"];

type ScopesAnswer = Outputs["listing"]["scopes"];

type OrganizeInput = Inputs["items"]["organize"];

type Container = ScopesAnswer["containers"][number];

export type ContainerOp =
  | {
      readonly op: "create";
      readonly id: string;
      readonly kind: Container["kind"];
      readonly parentId: string | null;
      readonly title: string;
    }
  | { readonly op: "rename"; readonly id: string; readonly title: string }
  | { readonly op: "move"; readonly id: string; readonly parentId: string | null }
  | { readonly op: "delete"; readonly id: string };

interface Overlay {
  readonly row: (row: ListedItem) => ListedItem | null;
  readonly item: (item: ItemAnswer) => ItemAnswer;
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
  const items = { queryKey: orpc.workspace.items.row.key() };
  await Promise.all([queryClient.cancelQueries(listings), queryClient.cancelQueries(items)]);

  const undo: Rollback[] = [];

  notifyManager.batch(() => {
    for (const [key, before] of queryClient.getQueriesData<ItemAnswer>(items)) {
      if (before === undefined || !ids.has(before.id)) {
        continue;
      }

      const shown = queryClient.setQueryData<ItemAnswer>(key, overlay.item(before));

      undo.push(() => {
        if (shown !== undefined && queryClient.getQueryData(key) === shown) {
          queryClient.setQueryData<ItemAnswer>(key, before);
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
          items: page.items.flatMap((row) => (ids.has(row.id) ? (overlay.row(row) ?? []) : row)),
        })),
      });

      const changes = before.pages.map((page, index) =>
        changesIn(page.items, after?.pages[index]?.items ?? page.items),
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
  changes: readonly Change<ListedItem>[][],
) => {
  const listed = new Set(data.pages.flatMap((page) => page.items.map((row) => row.id)));

  return {
    ...data,
    pages: data.pages.map((page, index) => ({
      ...page,
      items: undoneIn(
        page.items,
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

  const fields = (held: WorkspaceItemFields) => organized(held, input, parentId, now);

  const retitled = <C extends { readonly title: string }>(card: C) =>
    (input.title === undefined ? card : { ...card, title: input.title }) satisfies C;

  return {
    item: (item) => ({ ...item, card: retitled(item.card), fields: fields(item.fields) }),
    row: (row) => ({ ...row, card: retitled(row.card), fields: fields(row.fields) }),
  } satisfies Overlay;
};

const changeFields = (change: (held: WorkspaceItemFields) => WorkspaceItemFields) =>
  ({
    item: (item) => ({ ...item, fields: change(item.fields) }),
    row: (row) => ({ ...row, fields: change(row.fields) }),
  }) satisfies Overlay;

const fieldsOverlay = (ops: readonly PropertyOp[]) =>
  changeFields((fields) => {
    const outcome = applyPropertyOps(fields, ops);

    return outcome.kind === "applied" ? outcome.fields : fields;
  });

const deletedAt = (at: number | null) =>
  ({
    item: (item) => ({ ...item, fields: { ...item.fields, deletedAt: at } }),
    row: () => null,
  }) satisfies Overlay;

const deletedNow = () => deletedAt(Date.now());

const PURGED: Overlay = { item: (item) => item, row: () => null };

const containersAfter = (containers: ScopesAnswer["containers"], op: ContainerOp) => {
  if (op.op === "create") {
    const { id, kind, parentId, title } = op;

    return [...containers, { id, items: 0, kind, parentId, title }];
  }

  if (op.op === "delete") {
    const gone = new ItemTree(containers).subtree(op.id);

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
      orpc.workspace.items.organize.mutationOptions(overlaid(selected, organizedOverlay, failed)),
    remove: () => orpc.workspace.items.delete.mutationOptions(overlaid(selected, deletedNow, null)),
    restore: () =>
      orpc.workspace.items.restore.mutationOptions(overlaid(selected, () => deletedAt(null), null)),
    purge: () => orpc.workspace.items.purge.mutationOptions(overlaid(selected, () => PURGED, null)),
    writeFields: () =>
      orpc.workspace.write.mutationOptions(
        overlaid(
          (input: Inputs["write"]) => [input.itemId],
          (input) => fieldsOverlay(input.ops),
          "That couldn't be changed.",
        ),
      ),
    setList: () =>
      orpc.workspace.items.setList.mutationOptions(
        overlaid(
          (input: Inputs["items"]["setList"]) => [input.id],
          (input) => changeFields((fields) => ({ ...fields, list: input.list })),
          "That list couldn't be changed.",
        ),
      ),
    containers: () =>
      mutationOptions<unknown, Error, ContainerOp, readonly Change<Container>[]>({
        mutationFn: async (op: ContainerOp) => {
          switch (op.op) {
            case "create": {
              return await client.workspace.items.create({
                blocks: [],
                id: op.id,
                kind: op.kind,
                parentId: op.parentId,
                savedAt: Date.now(),
                title: op.title,
              });
            }

            case "rename": {
              return await client.workspace.items.organize({ ids: [op.id], title: op.title });
            }

            case "move": {
              return await client.workspace.items.organize({
                ids: [op.id],
                parent: op.parentId === null ? null : { id: op.parentId },
              });
            }

            case "delete": {
              return await client.workspace.items.delete({ ids: [op.id] });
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
      orpc.workspace.items.refresh.mutationOptions({
        onError: showRefusal("The page couldn't be read again."),
        onSuccess: ({ item }) => {
          toast.success(
            item.fields.url === null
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
    saveLink: () => orpc.workspace.items.saveLink.mutationOptions(unqueued),
    addFile: () =>
      mutationOptions({
        mutationFn: async ({ file, into }: { file: File; into: SaveInto }) => {
          const sha = await uploadFile(
            cloud,
            new Uint8Array(await file.arrayBuffer()),
            keptFileType(file.type),
          );

          const { item } = await client.workspace.items.createFile({
            parentId: into.parentId,
            id: newId(),
            name: file.name,
            savedAt: Date.now(),
            sha,
          });

          return item;
        },
        ...unqueued,
      }),
    sweep: () => orpc.workspace.items.sweep.mutationOptions(queued),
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
