import { saveFolderOf } from "@repo/client/workspace-labels";
import { isWebUrl } from "@repo/contract/files/file-url";
import { confirm } from "@repo/ui/lib/confirm";
import { toast } from "@repo/ui/lib/toast";
import { plural } from "@repo/ui/lib/plural";
import type { QueryClient } from "@tanstack/react-query";

import type { SaveInto } from "../cloud/workspace-writes.ts";
import type { CloudWire } from "../cloud/v1.ts";
import { shownScope } from "../workspace-address.ts";
import type { WorkspaceGoes } from "../workspace-history.ts";
import type { FrameStore } from "../frame-store.ts";
import { askFolder, askName } from "./ask.ts";
import type { CapturePayload } from "./capture/capture-payload.ts";
import { targetCount } from "./workspace-selection.ts";
import type { Target } from "./workspace-selection.ts";
import type { WorkspaceVerbs } from "./workspace-verbs.ts";
import { newId } from "../cloud/new-id.ts";
import type { View, ViewSource } from "@repo/contract/workspace/views";
import { siteKeyOf } from "@repo/contract/workspace/listing-filter";
import type { ListingFilter } from "@repo/contract/workspace/listing-filter";
import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import { newDef } from "@repo/contract/workspace/properties";
import type { PropertyDef, PropertyType } from "@repo/contract/workspace/properties";
import { propertyKeySchema } from "@repo/contract/workspace/workspace-file";

const DELETE_ASKS_OVER = 50;

// A new type keeps the options it can: a select turned status keeps its names and colours.
const retyped = (def: PropertyDef, type: PropertyType) => {
  const options = "options" in def ? def.options.map(({ color, name }) => ({ color, name })) : [];

  if (options.length === 0) {
    return newDef(def.name, type);
  }

  if (type === "status") {
    return {
      name: def.name,
      options: options.map((option) => ({ ...option, group: "todo" as const })),
      type,
    } satisfies PropertyDef;
  }

  return type === "select" || type === "multi_select"
    ? ({ name: def.name, options, type } satisfies PropertyDef)
    : newDef(def.name, type);
};

interface CommandPorts {
  readonly goes: Pick<
    WorkspaceGoes,
    | "closeFile"
    | "now"
    | "openFile"
    | "openSettings"
    | "showFilter"
    | "showKind"
    | "showScope"
    | "showView"
    | "showWords"
  >;
  readonly verbs: WorkspaceVerbs;
  readonly frame: Pick<FrameStore, "closePalette" | "openPalette" | "revealPanel">;
  readonly queryClient: Pick<QueryClient, "getQueryData">;
  readonly wire: Pick<CloudWire, "orpc">;
}

const FOLDER_NAME = { initial: "", label: "Folder name" };

const refuseSite = (typed: string) =>
  siteKeyOf(typed) === null ? "Type a site like github.com" : null;

const press =
  <Args extends unknown[]>(flow: (...args: Args) => Promise<void>) =>
  (...args: Args) => {
    void flow(...args);
  };

export const workspaceCommands = ({ goes, queryClient, verbs, wire, frame }: CommandPorts) => {
  const into = () => {
    const listed = queryClient.getQueryData(wire.orpc.workspace.listing.scopes.queryKey());
    const scope = shownScope(goes.now().scope, listed);

    return { parentId: saveFolderOf(scope) } satisfies SaveInto;
  };

  const saveLink = (url: string) => {
    void verbs.saveLinks([{ title: null, url }], into(), goes.openFile);
  };

  const purge = async (target: Target) => {
    const sure = await confirm({
      body: "Their text and files are gone for good. This can't be undone.",
      confirmLabel: "Delete forever",
      destructive: true,
      title: `Delete ${plural(targetCount(target), "file")} forever?`,
    });

    if (sure) {
      await verbs.purge(target);
    }
  };

  return {
    askAgent: () => {
      frame.closePalette();
      frame.revealPanel("agent");
    },
    askSite: press(async (filter: ListingFilter) => {
      const typed = await askName({
        confirm: "Show",
        initial: filter.site ?? "",
        label: "Site",
        refuse: refuseSite,
        title: "Show saves from a site",
      });

      const site = typed === null ? null : siteKeyOf(typed);

      if (site !== null) {
        goes.showFilter({ ...filter, site });
      }
    }),
    askSaveLink: press(async () => {
      const address = await askName({
        confirm: "Save",
        initial: "",
        label: "The page's address",
        refuse: (typed) =>
          isWebUrl(typed) ? null : "Type the whole address, starting with https://",
        title: "Save a link",
      });

      if (address !== null) {
        saveLink(address);
      }
    }),
    closeFile: () => {
      goes.closeFile();
    },
    deleteFolder: press(async (parentId: string, name: string) => {
      const sure = await confirm({
        body: "Its files stay in your workspace, in no folder.",
        confirmLabel: "Delete folder",
        destructive: true,
        title: `Delete the folder “${name}”?`,
      });

      if (sure) {
        verbs.deleteFolder(parentId);
      }
    }),
    emptyDeleted: press(async () => {
      const scopes = queryClient.getQueryData(wire.orpc.workspace.listing.scopes.queryKey());
      const count = scopes?.deleted ?? 0;

      if (count > 0) {
        await purge({ count, kind: "scope", swept: { except: [], scope: { kind: "deleted" } } });
      }
    }),
    move: press(async (target: Target) => {
      const picked = await askFolder({ count: targetCount(target) });

      if (picked !== null) {
        await verbs.move(target, picked.parentId);
      }
    }),
    newFolder: press(async (parentId: string | null) => {
      const name = await askName({ ...FOLDER_NAME, confirm: "Create", title: "New folder" });

      if (name !== null) {
        verbs.createFolder(name, parentId);
      }
    }),
    newNote: () => {
      goes.openFile(verbs.createNote(into()));
    },
    newNoteIn: (parentId: string, placed: PropertyOp | null = null) => {
      const id = verbs.createNote({ parentId });
      goes.openFile(id);

      if (placed !== null) {
        void verbs.setProperty(id, placed).catch(() => null);
      }
    },
    openFile: goes.openFile,
    openPalette: frame.openPalette,
    openSettings: () => {
      frame.closePalette();
      goes.openSettings();
    },
    pin: press(verbs.pin),
    purge: press(purge),
    refresh: verbs.refresh,
    remove: press(async (target: Target) => {
      const count = targetCount(target);

      if (count > DELETE_ASKS_OVER) {
        const sure = await confirm({
          body: "They wait in Deleted, where you can restore them.",
          confirmLabel: "Delete",
          destructive: true,
          title: `Delete ${plural(count, "file")}?`,
        });

        if (!sure) {
          return;
        }
      }

      const { openFile } = goes.now();

      if (openFile !== null && target.kind === "ids" && target.ids.includes(openFile)) {
        goes.closeFile({ unasked: true });
      }

      await verbs.remove(target);
    }),
    renameFolder: press(async (parentId: string, name: string) => {
      const next = await askName({
        ...FOLDER_NAME,
        confirm: "Rename",
        initial: name,
        title: "Rename folder",
      });

      if (next !== null) {
        verbs.renameFolder(parentId, next);
      }
    }),
    addView: (source: ViewSource) => {
      const view = {
        chart: null,
        columns: [],
        dateBy: null,
        filter: { match: "all", rules: [] },
        groupBy: null,
        id: newId(),
        layout: "table",
        name: "Table",
        sorts: [],
        source,
      } satisfies View;

      verbs.saveView(view);
      goes.showView(view);
    },
    changeView: verbs.saveView,
    renameView: press(async (view: View) => {
      const name = await askName({
        confirm: "Rename",
        initial: view.name,
        label: "View name",
        title: "Rename view",
      });

      if (name !== null && name !== view.name) {
        verbs.saveView({ ...view, name });
      }
    }),
    removeView: press(async (view: View) => {
      const sure = await confirm({
        body: "Its files stay where they are.",
        confirmLabel: "Delete view",
        destructive: true,
        title: `Delete the view “${view.name}”?`,
      });

      if (sure) {
        verbs.removeView(view.id);
        goes.showScope(
          view.source.kind === "all"
            ? view.source
            : { kind: "parent", parentId: view.source.folderId },
        );
      }
    }),
    saveProperty: verbs.saveProperty,
    renameProperty: press(async (def: PropertyDef) => {
      const name = await askName({
        confirm: "Rename",
        initial: def.name,
        label: "Property name",
        refuse: (typed) =>
          propertyKeySchema.safeParse(typed).success ? null : "No property can take that name.",
        title: "Rename property",
      });

      if (name !== null && name !== def.name) {
        verbs.saveProperty({ name: def.name, property: { ...def, name } });
      }
    }),
    retypeProperty: press(async (def: PropertyDef, type: PropertyType) => {
      const sure = await confirm({
        body: "Values that can't be read as the new type are cleared.",
        confirmLabel: "Change type",
        title: `Change the type of “${def.name}”?`,
      });

      if (sure) {
        verbs.saveProperty({ name: def.name, property: retyped(def, type) });
      }
    }),
    removeProperty: press(async (name: string) => {
      const sure = await confirm({
        body: "Every file loses its value for it.",
        confirmLabel: "Delete property",
        destructive: true,
        title: `Delete the property “${name}”?`,
      });

      if (sure) {
        verbs.removeProperty(name);
      }
    }),
    setProperty: (fileId: string, op: PropertyOp) => {
      void verbs.setProperty(fileId, op).catch(() => null);
    },
    restore: press(verbs.restore),
    save: (payload: CapturePayload) => {
      for (const sentence of payload.refused) {
        toast.error(sentence);
      }

      void verbs.saveLinks(payload.urls, into(), goes.openFile);
      void verbs.addFiles(payload.files, into());
    },
    saveLink,
    saveView: press(async () => {
      const { filter, kind, scope, words } = goes.now();

      if (scope.kind === "deleted") {
        return;
      }

      const name = await askName({
        confirm: "Save",
        initial: words ?? "",
        label: "View name",
        title: "Save view",
      });

      if (name === null) {
        return;
      }

      const rules: View["filter"]["rules"] = [];

      if (kind !== null) {
        rules.push({ on: { field: "kind" }, op: "is", value: kind });
      }

      if (words !== null) {
        rules.push({ on: { field: "title" }, op: "contains", value: words });
      }

      if (filter.savedWithin !== undefined) {
        rules.push({
          on: { field: "saved" },
          op: "on_or_after",
          value: filter.savedWithin === "day" ? "today" : `one_${filter.savedWithin}_ago`,
        });
      }

      const view: View = {
        chart: null,
        columns: [],
        dateBy: null,
        filter: { match: "all", rules },
        groupBy: null,
        id: newId(),
        layout: "table",
        name,
        sorts: [],
        source: scope.kind === "all" ? scope : { folderId: scope.parentId, kind: "folder" },
      };

      verbs.saveView(view);
      goes.showView(view);
    }),
    showFilter: goes.showFilter,
    showKind: goes.showKind,
    showScope: goes.showScope,
    showView: goes.showView,
    showWords: goes.showWords,
  };
};

export type WorkspaceCommands = ReturnType<typeof workspaceCommands>;
