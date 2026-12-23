import { showRefusal } from "./show-refusal.ts";
import type { InferClientInputs, InferClientOutputs } from "@orpc/client";
import { workspaceRefresh } from "@repo/client/workspace-cache";
import type { V1Queries } from "@repo/client/workspace-cache";
import { keptFileType } from "@repo/contract/files/file-kind";
import { organized } from "@repo/contract/workspace/workspace-rules";
import { FolderTree } from "@repo/contract/workspace/folder-tree";
import { applyPropertyOps } from "@repo/contract/workspace/field-ops";
import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { viewSchema, viewsWith, viewsWithout } from "@repo/contract/workspace/views";
import {
  FOLDER_WRITE,
  MAKE_NOTE,
  makeNote,
  showMadeNote,
  writeFolder,
} from "@repo/client/offline-writes";
import type { FolderOp, NoteToMake } from "@repo/client/offline-writes";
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

type ViewRowsAnswer = Outputs["views"]["rows"];

type ScopesAnswer = Outputs["listing"]["scopes"];

type OrganizeInput = Inputs["files"]["organize"];

type Folder = ScopesAnswer["folders"][number];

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

interface FolderChange {
  readonly folders: readonly Change<Folder>[];
  // Puts back the files a folder's delete took off every listing.
  readonly showFiles: Rollback | null;
}

const layOver = async (
  queryClient: QueryClient,
  orpc: V1Queries,
  named: (file: Pick<ListedFile, "fields" | "id">) => boolean,
  overlay: Overlay,
) => {
  const listings = { queryKey: orpc.workspace.listing.page.key({ type: "infinite" }) };
  const files = { queryKey: orpc.workspace.files.row.key() };
  const viewRows = { queryKey: orpc.workspace.views.rows.key() };
  await Promise.all([
    queryClient.cancelQueries(listings),
    queryClient.cancelQueries(files),
    queryClient.cancelQueries(viewRows),
  ]);

  const undo: Rollback[] = [];

  notifyManager.batch(() => {
    for (const [key, before] of queryClient.getQueriesData<FileAnswer>(files)) {
      if (before === undefined || !named(before)) {
        continue;
      }

      const shown = queryClient.setQueryData<FileAnswer>(key, overlay.file(before));

      undo.push(() => {
        if (shown !== undefined && queryClient.getQueryData(key) === shown) {
          queryClient.setQueryData<FileAnswer>(key, before);
        }
      });
    }

    for (const [key, before] of queryClient.getQueriesData<ViewRowsAnswer>(viewRows)) {
      if (before === undefined || !before.files.some(named)) {
        continue;
      }

      const shown = queryClient.setQueryData<ViewRowsAnswer>(key, {
        ...before,
        files: before.files.flatMap((row) => (named(row) ? (overlay.row(row) ?? []) : row)),
      });

      undo.push(() => {
        if (shown !== undefined && queryClient.getQueryData(key) === shown) {
          queryClient.setQueryData<ViewRowsAnswer>(key, before);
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
          files: page.files.flatMap((row) => (named(row) ? (overlay.row(row) ?? []) : row)),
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

// A view shows as saved at once; the scopes read puts back what the server kept.
const viewsOver = async (
  queryClient: QueryClient,
  orpc: V1Queries,
  change: (views: ScopesAnswer["views"]) => ScopesAnswer["views"],
) => {
  const key = orpc.workspace.listing.scopes.queryKey();
  await queryClient.cancelQueries({ queryKey: key });
  const before = queryClient.getQueryData<ScopesAnswer>(key);

  if (before === undefined) {
    return null;
  }

  queryClient.setQueryData<ScopesAnswer>(key, { ...before, views: change(before.views) });

  return () => {
    queryClient.setQueryData<ScopesAnswer>(key, before);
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

const foldersAfter = (folders: ScopesAnswer["folders"], op: FolderOp) => {
  if (op.op === "create") {
    const { id, parentId, title } = op;

    return [...folders, { id, files: 0, parentId, title }];
  }

  if (op.op === "delete") {
    const gone = new FolderTree(folders).subtree(op.id);

    return folders.filter((held) => !gone.has(held.id));
  }

  const patch = op.op === "rename" ? { title: op.title } : { parentId: op.parentId };

  return folders.map((held) => (held.id === op.id ? { ...held, ...patch } : held));
};

export interface SaveInto {
  readonly parentId: string | null;
}

const selected = (input: { ids: readonly string[] }) => input.ids;

export const workspaceWrites = ({
  cloud,
  wire: { client, orpc },
}: {
  readonly cloud: FileCloud;
  readonly wire: CloudWire;
}) => {
  const { moved: queued, typed, viewed, unqueued } = workspaceRefresh(orpc);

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
    onMutate: async (input: I, { client: queryClient }: MutationFunctionContext) => {
      const ids = new Set(idsOf(input));

      return await layOver(queryClient, orpc, ({ id }) => ids.has(id), overlayOf(input));
    },
    ...queued,
  });

  return {
    organize: (failed: string | null = null) =>
      orpc.workspace.files.organize.mutationOptions(overlaid(selected, organizedOverlay, failed)),
    remove: () => orpc.workspace.files.delete.mutationOptions(overlaid(selected, deletedNow, null)),
    restore: () =>
      orpc.workspace.files.restore.mutationOptions(overlaid(selected, () => deletedAt(null), null)),
    purge: () => orpc.workspace.files.purge.mutationOptions(overlaid(selected, () => PURGED, null)),
    // A written property can type a new name or add an option, so definitions read again too.
    writeFields: () =>
      orpc.workspace.write.mutationOptions({
        ...overlaid(
          (input: Inputs["write"]) => [input.fileId],
          (input) => fieldsOverlay(input.ops),
          "That couldn't be changed.",
        ),
        ...typed,
      }),
    folders: () =>
      mutationOptions<unknown, Error, FolderOp, FolderChange>({
        mutationFn: async (op: FolderOp) => await writeFolder(client, op),
        mutationKey: [...FOLDER_WRITE],
        onError: (cause, _op, change, { client: queryClient }) => {
          change?.showFiles?.();
          queryClient.setQueryData(orpc.workspace.listing.scopes.queryKey(), (scopes) =>
            scopes === undefined || change === undefined
              ? scopes
              : { ...scopes, folders: undoneIn(scopes.folders, change.folders) },
          );
          toast.error(refusalText(cause, "That folder couldn't be changed."));
        },
        onMutate: async (op, { client: queryClient }) => {
          const scopesKey = orpc.workspace.listing.scopes.queryKey();
          await queryClient.cancelQueries({ queryKey: scopesKey });
          const before = queryClient.getQueryData(scopesKey);

          if (before === undefined) {
            return { folders: [], showFiles: null };
          }

          const gone = op.op === "delete" ? new FolderTree(before.folders).subtree(op.id) : null;

          const showFiles =
            gone === null
              ? null
              : await layOver(
                  queryClient,
                  orpc,
                  // What was already in Deleted keeps its place there, as the server leaves it.
                  ({ fields }) =>
                    fields.deletedAt === null &&
                    fields.parentId !== null &&
                    gone.has(fields.parentId),
                  deletedNow(),
                );

          const after = queryClient.setQueryData(scopesKey, {
            ...before,
            folders: foldersAfter(before.folders, op),
          });

          return {
            folders: changesIn(before.folders, after?.folders ?? before.folders),
            showFiles,
          };
        },
        ...queued,
      }),
    restoreVersion: () =>
      orpc.workspace.files.restoreVersion.mutationOptions({
        onError: showRefusal("That version couldn't be restored."),
        onSuccess: () => {
          toast.success("Restored.");
        },
        ...queued,
      }),
    // Online only: the link is the answer, so a publish queued for later would show none.
    publish: () =>
      orpc.workspace.files.publish.mutationOptions({
        onError: showRefusal("That couldn't be published."),
      }),
    unpublish: () =>
      orpc.workspace.files.unpublish.mutationOptions({
        onError: showRefusal("That couldn't be taken down."),
      }),
    duplicate: () =>
      orpc.workspace.files.duplicate.mutationOptions({
        onError: showRefusal("That couldn't be copied."),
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
      mutationOptions<unknown, Error, NoteToMake>({
        mutationFn: async (note: NoteToMake) => await makeNote(client, note),
        mutationKey: [...MAKE_NOTE],
        onError: (cause, note, _held, { client: queryClient }) => {
          queryClient.removeQueries({
            exact: true,
            queryKey: orpc.workspace.files.row.queryKey({ input: { id: note.id } }),
          });
          toast.error(refusalText(cause, "The note couldn't be made."));
        },
        onMutate: (note, { client: queryClient }) => {
          showMadeNote(queryClient, orpc, note);
        },
        ...queued,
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
        onMutate: async ({ view }, { client: queryClient }) =>
          await viewsOver(queryClient, orpc, (views) => {
            const whole = viewSchema.safeParse(view);

            return whole.success ? (viewsWith(views, whole.data) ?? views) : views;
          }),
        onError: (cause, _input, rollback) => {
          rollback?.();
          showRefusal("The view couldn't be saved.")(cause);
        },
        ...viewed,
      }),
    removeView: () =>
      orpc.workspace.views.remove.mutationOptions({
        onMutate: async ({ id }, { client: queryClient }) =>
          await viewsOver(queryClient, orpc, (views) => viewsWithout(views, id)),
        onError: (cause, _input, rollback) => {
          rollback?.();
          showRefusal("The view couldn't be deleted.")(cause);
        },
        ...viewed,
      }),
    saveProperty: () =>
      orpc.workspace.properties.save.mutationOptions({
        onError: showRefusal("The property couldn't be saved."),
        ...typed,
      }),
    removeProperty: () =>
      orpc.workspace.properties.remove.mutationOptions({
        onError: showRefusal("The property couldn't be deleted."),
        ...typed,
      }),
  };
};
