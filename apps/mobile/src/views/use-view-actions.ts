import { findFiles } from "@repo/client/find-files";
import { MAKE_NOTE, showMadeNote, showProperties } from "@repo/client/offline-writes";
import type { NoteToMake } from "@repo/client/offline-writes";
import { onceQueueEmpty } from "@repo/client/workspace-cache";
import { UNREACHABLE } from "@repo/contract/rpc/call-outcome";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import { retypedDef } from "@repo/contract/workspace/properties";
import type { PropertyDef, PropertySave, PropertyType } from "@repo/contract/workspace/properties";
import { blankView } from "@repo/contract/workspace/views";
import type { View, ViewSource } from "@repo/contract/workspace/views";
import { propertyKeySchema } from "@repo/contract/workspace/workspace-file";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Alert } from "react-native";

import { openFile, openView } from "#/lib/routes.ts";
import { useWorkspace } from "#/runtime/workspace-hooks.ts";

const failed = (title: string) => (error: Error) => {
  Alert.alert(title, refusalText(error, UNREACHABLE));
};

const askName = (title: string, initial: string, done: (name: string) => void) => {
  Alert.prompt(
    title,
    undefined,
    [
      { style: "cancel", text: "Cancel" },
      {
        onPress: (typed?: string) => {
          const name = typed?.trim() ?? "";

          if (name !== "" && name !== initial) {
            done(name);
          }
        },
        text: "Rename",
      },
    ],
    "plain-text",
    initial,
  );
};

const askSure = (title: string, body: string, label: string, done: () => void) => {
  Alert.alert(title, body, [
    { style: "cancel", text: "Cancel" },
    { onPress: done, style: "destructive", text: label },
  ]);
};

/**
 * What a view on the iPhone asks of the app: each write goes through the same kept mutations as
 * the rest of the workspace, so it waits on this iPhone while offline.
 */
export const useViewActions = () => {
  const { client, newId, queries, refreshFiles } = useWorkspace();
  const queryClient = useQueryClient();

  const refresh = async () => {
    await Promise.all([
      refreshFiles(),
      queryClient.invalidateQueries({ queryKey: queries.workspace.views.key() }),
      queryClient.invalidateQueries({ queryKey: queries.workspace.properties.key() }),
    ]);
  };

  const write = useMutation(
    queries.workspace.write.mutationOptions({
      onError: failed("Couldn't change it"),
      onMutate: async (input) => {
        await showProperties(queryClient, queries, input);
      },
      onSettled: () => {
        onceQueueEmpty(queryClient, () => {
          void refresh();
        });
      },
    }),
  );

  const saveView = useMutation(
    queries.workspace.views.save.mutationOptions({
      onError: failed("Couldn't save the view"),
      onSettled: refresh,
    }),
  );

  const removeView = useMutation(
    queries.workspace.views.remove.mutationOptions({
      onError: failed("Couldn't delete the view"),
      onSettled: refresh,
    }),
  );

  const saveProperty = useMutation(
    queries.workspace.properties.save.mutationOptions({
      onError: failed("Couldn't save the property"),
      onSettled: refresh,
    }),
  );

  const removeProperty = useMutation(
    queries.workspace.properties.remove.mutationOptions({
      onError: failed("Couldn't delete the property"),
      onSettled: refresh,
    }),
  );

  const making = useMutation<unknown, Error, NoteToMake>({
    mutationKey: [...MAKE_NOTE],
    onError: failed("Couldn't make the note"),
    onMutate: (note) => {
      showMadeNote(queryClient, queries, note);
    },
    onSettled: refresh,
  });

  const setProperty = (fileId: string, op: PropertyOp) => {
    write.mutate({ fileId, opId: newId(), ops: [op] });
  };

  const property = (save: PropertySave) => {
    const input: Parameters<typeof saveProperty.mutate>[0] = {
      name: save.name,
      opId: newId(),
      property: save.property,
    };

    if (save.renamedOptions !== undefined) {
      input.renamedOptions = [...save.renamedOptions];
    }

    saveProperty.mutate(input);
  };

  return {
    addView: (source: ViewSource) => {
      const view = blankView(newId(), source);

      // the view opens before the workspace answers, so it is listed here first
      queryClient.setQueryData(queries.workspace.listing.scopes.queryKey(), (held) =>
        held === undefined ? held : { ...held, views: [...held.views, view] },
      );
      saveView.mutate({ opId: newId(), view });
      openView(view.id);
    },
    findFiles: async (words: string, folderId: string | null) => [
      ...(await findFiles(client, words, folderId)),
    ],
    changeView: (view: View) => {
      saveView.mutate({ opId: newId(), view });
    },
    newNoteIn: (folderId: string, placed: PropertyOp | null) => {
      const id = newId();

      making.mutate({ blocks: [], id, parentId: folderId, savedAt: Date.now(), title: "" });

      if (placed !== null) {
        setProperty(id, placed);
      }

      openFile(id, { focus: true });
    },
    openFile: (fileId: string) => {
      openFile(fileId);
    },
    removeProperty: (name: string) => {
      askSure(
        `Delete the property “${name}”?`,
        "Every file loses its value for it. Automations stop setting it, and any that wait on it or have nothing left to do are deleted.",
        "Delete property",
        () => {
          removeProperty.mutate({ name, opId: newId() });
        },
      );
    },
    removeView: (view: View) => {
      askSure(
        `Delete the view “${view.name}”?`,
        "Its files stay where they are.",
        "Delete view",
        () => {
          removeView.mutate({ id: view.id, opId: newId() });
          router.back();
        },
      );
    },
    renameProperty: (def: PropertyDef) => {
      askName("Rename property", def.name, (name) => {
        if (propertyKeySchema.safeParse(name).success) {
          property({ name: def.name, property: { ...def, name } });
        } else {
          Alert.alert("No property can take that name.");
        }
      });
    },
    renameView: (view: View) => {
      askName("Rename view", view.name, (name) => {
        saveView.mutate({ opId: newId(), view: { ...view, name } });
      });
    },
    retypeProperty: (def: PropertyDef, type: PropertyType) => {
      Alert.alert(
        `Change the type of “${def.name}”?`,
        "Values that can't be read as the new type are cleared.",
        [
          { style: "cancel", text: "Cancel" },
          {
            onPress: () => {
              property({ name: def.name, property: retypedDef(def, type) });
            },
            text: "Change type",
          },
        ],
      );
    },
    saveProperty: property,
    setProperty,
  };
};
