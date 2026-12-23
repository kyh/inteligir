import type { InferClientInputs } from "@orpc/client";
import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import { BULK_FILES_MAX } from "@repo/contract/workspace/workspace-wire";
import type { View } from "@repo/contract/workspace/views";
import type { PropertySave } from "@repo/contract/workspace/properties";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import { toast } from "@repo/ui/lib/toast";
import { plural } from "@repo/ui/lib/plural";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useWorkspaceWrites, usePageWorkspace } from "../cloud/workspace-context.tsx";
import type { SaveInto } from "../cloud/workspace-writes.ts";
import { chunkedCalls, runBulk } from "./bulk-actions.ts";
import type { BulkCall, BulkJob } from "./bulk-actions.ts";
import type { CapturedLink } from "./capture/capture-payload.ts";
import { exceptOf } from "./workspace-selection.ts";
import type { Target } from "./workspace-selection.ts";
import { newId } from "../cloud/new-id.ts";

type SweepVerb = InferClientInputs<V1Client>["workspace"]["files"]["sweep"]["verb"];

export const useWorkspaceVerbs = () => {
  const { orpc } = usePageWorkspace().wire;
  const writes = useWorkspaceWrites();
  const queryClient = useQueryClient();
  const organize = useMutation(writes.organize());
  const remove = useMutation(writes.remove());
  const restore = useMutation(writes.restore());
  const purge = useMutation(writes.purge());
  const sweep = useMutation(writes.sweep());
  const writeFolders = useMutation(writes.folders());
  const refresh = useMutation(writes.refresh());
  const duplicate = useMutation(writes.duplicate());
  const createNote = useMutation(writes.createNote());
  const saveLink = useMutation(writes.saveLink());
  const addFile = useMutation(writes.addFile());
  const writeFields = useMutation(writes.writeFields());

  const saveView = useMutation(writes.saveView());
  const removeView = useMutation(writes.removeView());
  const saveProperty = useMutation(writes.saveProperty());
  const removeProperty = useMutation(writes.removeProperty());

  const folders = () =>
    queryClient.getQueryData(orpc.workspace.listing.scopes.queryKey())?.folders ?? [];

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
      await runBulk({ ...job, calls: chunkedCalls(target.ids, BULK_FILES_MAX, run) });

      return;
    }

    const swept: BulkCall = {
      run: async () => {
        const { files, refused } = await sweep.mutateAsync({ ...target.swept, verb });
        sweptRefused?.(refused.length);

        return files - refused.length;
      },
      size: target.count,
    };

    await runBulk({ ...job, calls: [swept], show: "always" });
  };

  const restoreFiles = async (target: Target) => {
    const except = exceptOf(target);
    let held = 0;

    await bulk(target, {
      done: (count) => `Restored ${plural(count, "file")}.`,
      past: "restored",
      run: async (chunk) => {
        const { addressHeld, restored } = await restore.mutateAsync({ except, ids: [...chunk] });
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
      toast.info(`${plural(held, "file")} stayed in Deleted: another file holds the same address.`);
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
    createNote: (into: SaveInto) => {
      const id = newId();
      createNote.mutate({
        blocks: [],
        id,
        parentId: into.parentId,
        savedAt: Date.now(),
        title: "",
      });

      return id;
    },
    move: async (target: Target, parentId: string | null) => {
      const parent = parentId === null ? null : { id: parentId };
      await bulk(target, {
        done: (count) => `Moved ${plural(count, "file")}.`,
        past: "moved",
        run: async (chunk) => {
          const { files } = await organize.mutateAsync({ ids: [...chunk], parent });

          return files.length;
        },
        sweep: { kind: "organize", parent },
        verb: "Moving",
      });
    },
    pin: async (target: Target, pinned: boolean) => {
      await bulk(target, {
        done: (count) => `${pinned ? "Pinned" : "Unpinned"} ${plural(count, "file")}.`,
        past: pinned ? "pinned" : "unpinned",
        run: async (chunk) => {
          const { files } = await organize.mutateAsync({ ids: [...chunk], pinned });

          return files.length;
        },
        sweep: { kind: "organize", pinned },
        verb: pinned ? "Pinning" : "Unpinning",
      });
    },
    purge: async (target: Target) => {
      const except = exceptOf(target);

      await bulk(target, {
        done: (count) => `Deleted ${plural(count, "file")} forever.`,
        past: "deleted",
        run: async (chunk) => {
          const { purged } = await purge.mutateAsync({ except, ids: [...chunk] });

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
                  void restoreFiles({ ids: went, kind: "ids" });
                },
              },
        done: (count) => `Moved ${plural(count, "file")} to Deleted.`,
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
    restore: restoreFiles,
    refresh: (id: string) => {
      refresh.mutate({ id });
    },
    duplicate: async (id: string, parentId?: string | null) => {
      const copyId = newId();
      const parent = parentId === undefined || parentId === null ? parentId : { id: parentId };
      await duplicate.mutateAsync({ id, newId: copyId, parent });

      return copyId;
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

            const { created, file } = await saveLink.mutateAsync(
              title === null ? link : { ...link, title },
            );

            made.push({ created, id: file.id });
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

    createFolder: (name: string, parentId: string | null) => {
      writeFolders.mutate({
        id: newId(),
        op: "create",
        opId: newId(),
        parentId,
        title: name,
      });
    },
    deleteFolder: (parentId: string) => {
      writeFolders.mutate({ id: parentId, op: "delete" });
    },
    removeView: (id: string) => {
      removeView.mutate({ id, opId: newId() });
    },
    setProperty: async (fileId: string, op: PropertyOp) => {
      await writeFields.mutateAsync({ fileId, opId: newId(), ops: [op] });
    },
    saveView: (view: View) => {
      saveView.mutate({ opId: newId(), view });
    },
    saveProperty: (save: PropertySave) => {
      const input: Parameters<typeof saveProperty.mutate>[0] = {
        name: save.name,
        opId: newId(),
        property: save.property,
      };

      if (save.renamedOptions !== undefined) {
        input.renamedOptions = [...save.renamedOptions];
      }

      saveProperty.mutate(input);
    },
    removeProperty: (name: string) => {
      removeProperty.mutate({ name, opId: newId() });
    },
    renameFolder: (parentId: string, name: string) => {
      const held = folders().find((folder) => folder.id === parentId);

      if (held !== undefined && held.title !== name) {
        writeFolders.mutate({ id: parentId, op: "rename", title: name });
      }
    },
  };
};

export type WorkspaceVerbs = ReturnType<typeof useWorkspaceVerbs>;
