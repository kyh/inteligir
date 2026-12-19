import type { InferClientInputs } from "@orpc/client";
import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import { BULK_ITEMS_MAX } from "@repo/contract/workspace/workspace-wire";
import type { SavedView } from "@repo/contract/workspace/saved-views";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import { toast } from "@repo/ui/lib/toast";
import { plural } from "@repo/ui/lib/plural";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useWorkspaceWrites, usePageWorkspace } from "../cloud/workspace-context.tsx";
import type { SaveInto } from "../cloud/workspace-writes.ts";
import { chunkedCalls, runBulk } from "./bulk-actions.ts";
import type { BulkCall, BulkJob } from "./bulk-actions.ts";
import type { CapturedLink } from "./capture/capture-payload.ts";
import type { Target } from "./workspace-selection.ts";
import { newId } from "../cloud/new-id.ts";

type SweepVerb = InferClientInputs<V1Client>["workspace"]["items"]["sweep"]["verb"];

export const useWorkspaceVerbs = () => {
  const { orpc } = usePageWorkspace().wire;
  const writes = useWorkspaceWrites();
  const queryClient = useQueryClient();
  const organize = useMutation(writes.organize());
  const remove = useMutation(writes.remove());
  const restore = useMutation(writes.restore());
  const purge = useMutation(writes.purge());
  const sweep = useMutation(writes.sweep());
  const writeContainers = useMutation(writes.containers());
  const refresh = useMutation(writes.refresh());
  const createNote = useMutation(writes.createNote());
  const saveLink = useMutation(writes.saveLink());
  const addFile = useMutation(writes.addFile());
  const writeFields = useMutation(writes.writeFields());

  const saveView = useMutation(writes.saveView());
  const removeView = useMutation(writes.removeView());

  const containers = () =>
    queryClient.getQueryData(orpc.workspace.listing.scopes.queryKey())?.containers ?? [];

  const bulk = async (
    target: Target,
    {
      run,
      sweep: verb,
      sweptRefused,
      ...job
    }: Omit<BulkJob, "calls"> & {
      readonly run: (chunk: readonly string[]) => Promise<number>;
      readonly sweep: SweepVerb;
      readonly sweptRefused?: (count: number) => void;
    },
  ) => {
    if (target.kind === "ids") {
      await runBulk({ ...job, calls: chunkedCalls(target.ids, BULK_ITEMS_MAX, run) });

      return;
    }

    const swept: BulkCall = {
      run: async () => {
        const { items, refused } = await sweep.mutateAsync({ ...target.swept, verb });
        sweptRefused?.(refused.length);

        return items - refused.length;
      },
      size: target.count,
    };

    await runBulk({ ...job, calls: [swept], show: "always" });
  };

  const restoreItems = async (target: Target) => {
    let held = 0;

    await bulk(target, {
      done: (count) => `Restored ${plural(count, "item")}.`,
      past: "restored",
      run: async (chunk) => {
        const { addressHeld, restored } = await restore.mutateAsync({ ids: [...chunk] });
        held += addressHeld.length;

        return restored.length;
      },
      sweep: { kind: "restore" },
      sweptRefused: (count) => {
        held += count;
      },
      verb: "Restoring",
    });

    if (held > 0) {
      toast.info(`${plural(held, "item")} stayed in Deleted: another item holds the same address.`);
    }
  };

  return {
    addFiles: async (files: readonly File[], into: SaveInto) => {
      await runBulk({
        calls: chunkedCalls(files, 1, async (chunk) => {
          for (const file of chunk) {
            await addFile.mutateAsync({ file, into });
          }

          return chunk.length;
        }),
        done: (count) => `Added ${plural(count, "file")}.`,
        noun: "file",
        past: "added",
        show: "always",
        verb: "Adding",
      });
    },
    createNote: async (into: SaveInto) => await createNote.mutateAsync({ into }),
    move: async (target: Target, parentId: string | null) => {
      const parent = parentId === null ? null : { id: parentId };
      await bulk(target, {
        done: (count) => `Moved ${plural(count, "item")}.`,
        past: "moved",
        run: async (chunk) => {
          const { items } = await organize.mutateAsync({ ids: [...chunk], parent });

          return items.length;
        },
        sweep: { kind: "organize", parent },
        verb: "Moving",
      });
    },
    pin: async (target: Target, pinned: boolean) => {
      await bulk(target, {
        done: (count) => `${pinned ? "Pinned" : "Unpinned"} ${plural(count, "item")}.`,
        past: pinned ? "pinned" : "unpinned",
        run: async (chunk) => {
          const { items } = await organize.mutateAsync({ ids: [...chunk], pinned });

          return items.length;
        },
        sweep: { kind: "organize", pinned },
        verb: pinned ? "Pinning" : "Unpinning",
      });
    },
    purge: async (target: Target) => {
      await bulk(target, {
        done: (count) => `Deleted ${plural(count, "item")} forever.`,
        past: "deleted",
        run: async (chunk) => {
          const { purged } = await purge.mutateAsync({ ids: [...chunk] });

          return purged.length;
        },
        sweep: { kind: "purge" },
        verb: "Deleting",
      });
    },
    remove: async (target: Target) => {
      const went: string[] = [];
      await bulk(target, {
        action: () =>
          went.length === 0
            ? undefined
            : {
                label: "Undo",
                onClick: () => {
                  void restoreItems({ ids: went, kind: "ids" });
                },
              },
        done: (count) => `Moved ${plural(count, "item")} to Deleted.`,
        past: "deleted",
        run: async (chunk) => {
          const { deleted } = await remove.mutateAsync({ ids: [...chunk] });
          went.push(...deleted);

          return deleted.length;
        },
        sweep: { kind: "delete" },
        verb: "Deleting",
      });
    },
    restore: restoreItems,
    refresh: (id: string) => {
      refresh.mutate({ id });
    },
    saveLinks: async (
      links: readonly CapturedLink[],
      into: SaveInto,
      open: (id: string) => void,
    ) => {
      const made: { readonly created: boolean; readonly id: string }[] = [];
      await runBulk({
        action: () => {
          const [only, ...more] = made;

          return only === undefined || more.length > 0
            ? undefined
            : {
                label: "Open",
                onClick: () => {
                  open(only.id);
                },
              };
        },
        calls: chunkedCalls(links, 1, async (chunk) => {
          for (const { title, url } of chunk) {
            const link = {
              parent: into.parentId === null ? null : { id: into.parentId },
              url,
            };

            const { created, item } = await saveLink.mutateAsync(
              title === null ? link : { ...link, title },
            );

            made.push({ created, id: item.id });
          }

          return chunk.length;
        }),
        done: (count) => {
          if (count > 1) {
            return `Saved ${plural(count, "link")}.`;
          }

          return made[0]?.created === false ? "Your workspace already holds that link." : "Saved.";
        },
        noun: "link",
        past: "saved",
        verb: "Saving",
      });
    },

    createFolder: (name: string, parentId: string | null, kind: "folder" | "list" = "folder") => {
      writeContainers.mutate({ id: newId(), kind, op: "create", parentId, title: name });
    },
    deleteFolder: (parentId: string) => {
      writeContainers.mutate({ id: parentId, op: "delete" });
    },
    removeView: (id: string) => {
      removeView.mutate({ id, opId: newId() });
    },
    setProperty: async (itemId: string, op: PropertyOp) => {
      await writeFields.mutateAsync({ itemId, opId: newId(), ops: [op] });
    },
    saveView: (view: SavedView) => {
      saveView.mutate({ opId: newId(), view });
    },
    renameFolder: (parentId: string, name: string) => {
      const held = containers().find((container) => container.id === parentId);

      if (held !== undefined && held.title !== name) {
        writeContainers.mutate({ id: parentId, op: "rename", title: name });
      }
    },
  };
};

export type WorkspaceVerbs = ReturnType<typeof useWorkspaceVerbs>;
