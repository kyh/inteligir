import { showRefusal } from "./show-refusal.ts";
import type { InferClientInputs, InferClientOutputs } from "@orpc/client";
import { inLibraryQueue, LIBRARY_WRITES } from "@repo/client/library-cache";
import type { V1Queries } from "@repo/client/library-cache";
import { keptFileType } from "@repo/contract/items/item-kind";
import { organized, tagsAfter } from "@repo/contract/library/cell-rules";
import { ItemTree } from "@repo/contract/library/item-tree";
import { applyPropertyOps } from "@repo/contract/library/field-ops";
import type { PropertyOp } from "@repo/contract/library/field-ops";
import type { LibraryItemFields } from "@repo/contract/library/library-item";
import type { LibraryBlock } from "@repo/contract/library/library-nodes";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import { plural } from "@repo/ui/lib/plural";
import { toast } from "@repo/ui/lib/toast";
import { mutationOptions, notifyManager } from "@tanstack/react-query";
import type {
  InfiniteData,
  MutationFunctionContext,
  MutationOptions,
  QueryClient,
  QueryKey,
} from "@tanstack/react-query";

import { UnwritableTextError } from "../item/pdf/text-edits.ts";
import type { TextEdit } from "../item/pdf/text-edits.ts";
import type { ListedItem } from "./library-queries.ts";
import { newId } from "./new-id.ts";
import { uploadFile } from "./library-files.ts";
import type { FileCloud } from "./library-files.ts";
import type { CloudWire } from "./v1.ts";

type Outputs = InferClientOutputs<V1Client>["library"];

type Inputs = InferClientInputs<V1Client>["library"];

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
  const listings = { queryKey: orpc.library.listing.page.key({ type: "infinite" }) };
  const items = { queryKey: orpc.library.items.row.key() };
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

  const fields = (held: LibraryItemFields) => organized(held, input, parentId, now);

  const retitled = <C extends { readonly title: string }>(card: C) =>
    (input.title === undefined ? card : { ...card, title: input.title }) satisfies C;

  return {
    item: (item) => ({ ...item, card: retitled(item.card), fields: fields(item.fields) }),
    row: (row) => ({
      ...row,
      card: retitled(row.card),
      fields: fields(row.fields),
      tags: tagsAfter(row.tags, input),
    }),
  } satisfies Overlay;
};

const changeFields = (change: (held: LibraryItemFields) => LibraryItemFields) =>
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

type Settled = NonNullable<MutationOptions<unknown, unknown, unknown>["onSettled"]>;

export interface SaveInto {
  readonly parentId: string | null;
  readonly tags: readonly string[];
}

interface NoteMade {
  readonly title: string;
  readonly blocks: readonly LibraryBlock[];
}

interface EditedPdf {
  readonly bytes: Uint8Array;
  readonly edits: readonly TextEdit[];
  readonly id: string;
}

const readAgainAfter = (queued: boolean, reads: readonly QueryKey[]) =>
  (async (_data, _error, _input, _held, { client: queryClient }) => {
    if (queryClient.isMutating({ predicate: inLibraryQueue }) > (queued ? 1 : 0)) {
      return;
    }

    await Promise.all(
      reads.map(async (queryKey) => {
        await queryClient.invalidateQueries({ queryKey });
      }),
    );
  }) satisfies Settled;

const queuedReading = (reads: readonly QueryKey[]) => ({
  onSettled: readAgainAfter(true, reads),
  scope: LIBRARY_WRITES,
});

const selected = (input: { ids: readonly string[] }) => input.ids;

const EMPTY_NOTE: NoteMade = { blocks: [], title: "" };

export const libraryWrites = ({
  cloud,
  wire: { client, orpc },
}: {
  readonly cloud: FileCloud;
  readonly wire: CloudWire;
}) => {
  const moved = [orpc.library.listing.key(), orpc.library.items.row.key()];
  const retagged = [orpc.library.listing.key(), orpc.library.items.key()];
  const viewed = [orpc.library.listing.scopes.key()];
  const queued = queuedReading(moved);
  const unqueued = { onSettled: readAgainAfter(false, moved) };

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
      orpc.library.items.organize.mutationOptions(overlaid(selected, organizedOverlay, failed)),
    remove: () => orpc.library.items.delete.mutationOptions(overlaid(selected, deletedNow, null)),
    restore: () =>
      orpc.library.items.restore.mutationOptions(overlaid(selected, () => deletedAt(null), null)),
    purge: () => orpc.library.items.purge.mutationOptions(overlaid(selected, () => PURGED, null)),
    writeFields: () =>
      orpc.library.write.mutationOptions(
        overlaid(
          (input: Inputs["write"]) => [input.itemId],
          (input) => fieldsOverlay(input.ops),
          "That couldn't be changed.",
        ),
      ),
    setList: () =>
      orpc.library.items.setList.mutationOptions(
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
              return await client.library.items.create({
                blocks: [],
                id: op.id,
                kind: op.kind,
                parentId: op.parentId,
                savedAt: Date.now(),
                tags: [],
                title: op.title,
              });
            }

            case "rename": {
              return await client.library.items.organize({ ids: [op.id], title: op.title });
            }

            case "move": {
              return await client.library.items.organize({
                ids: [op.id],
                parent: op.parentId === null ? null : { id: op.parentId },
              });
            }

            case "delete": {
              return await client.library.items.delete({ ids: [op.id] });
            }

            default: {
              throw new Error(`unexpected ${String(op satisfies never)}`);
            }
          }
        },
        onError: (cause, _op, changes, { client: queryClient }) => {
          queryClient.setQueryData(orpc.library.listing.scopes.queryKey(), (scopes) =>
            scopes === undefined || changes === undefined
              ? scopes
              : { ...scopes, containers: undoneIn(scopes.containers, changes) },
          );
          toast.error(refusalText(cause, "That folder couldn't be changed."));
        },
        onMutate: async (op, { client: queryClient }) => {
          const scopesKey = orpc.library.listing.scopes.queryKey();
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
      orpc.library.items.refresh.mutationOptions({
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
        mutationFn: async ({ into, note = EMPTY_NOTE }: { into: SaveInto; note?: NoteMade }) => {
          const { item } = await client.library.items.create({
            blocks: note.blocks.map((block) => ({ block, section: "note" })),
            parentId: into.parentId,
            id: newId(),
            savedAt: Date.now(),
            tags: [...into.tags],
            title: note.title,
          });

          return item.id;
        },
        ...unqueued,
      }),
    saveLink: () => orpc.library.items.saveLink.mutationOptions(unqueued),
    addFile: () =>
      mutationOptions({
        mutationFn: async ({ file, into }: { file: File; into: SaveInto }) => {
          const sha = await uploadFile(
            cloud,
            new Uint8Array(await file.arrayBuffer()),
            keptFileType(file.type),
          );

          const { item } = await client.library.items.createFile({
            parentId: into.parentId,
            id: newId(),
            name: file.name,
            savedAt: Date.now(),
            sha,
            tags: [...into.tags],
          });

          return item;
        },
        ...unqueued,
      }),
    sweep: () => orpc.library.items.sweep.mutationOptions(queued),
    renameTag: () =>
      orpc.library.tags.rename.mutationOptions({
        onError: showRefusal("The tag couldn't be renamed."),
        onSuccess: ({ items }, { to }) => {
          toast.success(`Moved ${plural(items, "item")} to #${to}.`);
        },
        ...queuedReading(retagged),
      }),
    removeTag: () =>
      orpc.library.tags.remove.mutationOptions({
        onError: showRefusal("The tag couldn't be deleted."),
        onSuccess: ({ items }, { tag }) => {
          toast.success(`Took #${tag} off ${plural(items, "item")}.`);
        },
        ...queuedReading(retagged),
      }),
    saveView: () =>
      orpc.library.views.save.mutationOptions({
        onError: showRefusal("The view couldn't be saved."),
        ...queuedReading(viewed),
      }),
    removeView: () =>
      orpc.library.views.remove.mutationOptions({
        onError: showRefusal("The view couldn't be deleted."),
        ...queuedReading(viewed),
      }),
    saveEditedPdf: () =>
      mutationOptions({
        mutationFn: async ({ bytes, edits, id }: EditedPdf) => {
          const [{ savedVersion }, { tabFonts }] = await Promise.all([
            import("../item/pdf/pdf-save.ts"),
            import("../item/pdf/system-fonts.ts"),
          ]);

          const saved = await savedVersion(bytes, edits, { fontFor: tabFonts.choose, strip: true });
          const sha = await uploadFile(cloud, Uint8Array.from(saved), "application/pdf");
          await client.library.items.saveEdited({ id, opId: newId(), sha });
        },
        onError: (cause) => {
          toast.error(
            cause instanceof UnwritableTextError
              ? `${cause.message} Try other letters, or leave that line as it was.`
              : refusalText(cause, "The edited PDF couldn't be saved."),
          );
        },
        ...unqueued,
      }),
    revertPdf: () =>
      orpc.library.items.saveEdited.mutationOptions({
        onError: showRefusal("The PDF couldn't go back to its original."),
        ...unqueued,
      }),
  };
};
