import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { MAKE_NOTE, showMadeNote } from "@repo/client/offline-writes";
import type { NoteToMake } from "@repo/client/offline-writes";
import type { FetchStatus } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  CHIP_ORDER,
  KIND_CHIP_LABELS,
  saveFolderOf,
  scopeTitle,
} from "@repo/client/workspace-labels";
import { listingView } from "@repo/client/listing-view";
import { templatesOf } from "@repo/client/templates";
import { UNREACHABLE } from "@repo/contract/rpc/call-outcome";
import { NEEDS_CONNECTION } from "@repo/contract/needs-connection";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import { listedScope } from "@repo/contract/workspace-scope";
import type { WorkspaceScope } from "@repo/contract/workspace-scope";
import type { FileKind } from "@repo/contract/files/file-kind";
import { shownTitle } from "@repo/contract/files/file-name";
import { ingestPhoto } from "#/files/photo-ingest.ts";
import type { SaveOutcome } from "#/files/phone-saves.ts";
import { useWorkspace, useMoveToDeleted } from "#/runtime/workspace-hooks.ts";
import {
  openAutomations,
  openConversations,
  openFile,
  openView,
  openViewer,
} from "#/lib/routes.ts";
import { useViewActions } from "#/views/use-view-actions.ts";
import { viewsOf } from "@repo/contract/workspace/views";
import { screenStyle, SPACE, useTheme } from "#/lib/theme.ts";
import { WorkspaceCardRow } from "#/workspace/workspace-card.tsx";
import type { ListedFile } from "#/workspace/workspace-card.tsx";
import { useAiReading } from "#/workspace/use-ai-reading.ts";
import { listingPage } from "#/workspace/workspace-query.ts";
import { confirmSignOut } from "#/runtime/confirm-sign-out.ts";
import { useRuntime } from "#/runtime/runtime-context.ts";
import { online } from "#/ui/needs-connection.ts";

const SEARCH_PAUSE_MS = 300;

const NOT_SAVED = `${UNREACHABLE} Try again once it can.`;

const openRow = (row: ListedFile) => {
  if (row.fields.kind === "image" || row.fields.kind === "pdf") {
    openViewer(row.id);

    return;
  }

  openFile(row.id);
};

const saidIfNotSaved = (
  saved: SaveOutcome,
): saved is Extract<SaveOutcome, { kind: "answered" }> => {
  if (saved.kind === "refused") {
    Alert.alert("Couldn't save", saved.message);
  } else if (saved.kind !== "answered") {
    Alert.alert("Couldn't save", NOT_SAVED);
  }

  return saved.kind === "answered";
};

const SaveField = ({ scope }: { scope: WorkspaceScope }) => {
  const { saves } = useWorkspace();
  const [draft, setDraft] = useState("");

  const saving = useMutation({
    mutationFn: async (text: string) =>
      await saves.saveText(text, { parentId: saveFolderOf(scope) }),
    onSuccess: (saved) => {
      if (!saidIfNotSaved(saved)) {
        return;
      }

      setDraft("");

      if (!saved.answer.created) {
        Alert.alert("Already in your workspace", undefined, [
          { style: "cancel", text: "OK" },
          {
            onPress: () => {
              openFile(saved.answer.id);
            },
            text: "Open",
          },
        ]);
      }
    },
  });

  const save = () => {
    if (draft.trim() === "" || saving.isPending || !online()) {
      return;
    }

    saving.mutate(draft);
  };

  return (
    <View className="flex-row items-center gap-3">
      <TextInput
        accessibilityLabel="Save a link or a thought"
        className="grow basis-0 rounded-lg border border-input bg-card px-3 py-2 text-16 text-foreground placeholder:text-muted-foreground"
        placeholder="Save a link or a thought"
        value={draft}
        editable={!saving.isPending}
        autoCapitalize="none"
        returnKeyType="done"
        submitBehavior="blurAndSubmit"
        onChangeText={setDraft}
        onSubmitEditing={save}
      />
      <Pressable
        accessibilityRole="button"
        disabled={saving.isPending}
        hitSlop={SPACE.sm}
        onPress={save}
      >
        <Text className="text-16 font-semibold text-foreground">Save</Text>
      </Pressable>
    </View>
  );
};

const KindChips = ({
  kinds,
  toggle,
}: {
  kinds: ReadonlySet<FileKind>;
  toggle: (kind: FileKind) => void;
}) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerClassName="gap-2 py-2"
  >
    {CHIP_ORDER.map((kind) => {
      const on = kinds.has(kind);

      return (
        <Pressable
          key={kind}
          accessibilityRole="button"
          accessibilityState={{ selected: on }}
          className={`rounded-full border px-3 py-1 active:opacity-70 ${on ? "border-primary bg-primary" : "border-border bg-card"}`}
          onPress={() => {
            toggle(kind);
          }}
        >
          <Text className={`text-14 ${on ? "text-primary-foreground" : "text-foreground"}`}>
            {KIND_CHIP_LABELS[kind]}
          </Text>
        </Pressable>
      );
    })}
  </ScrollView>
);

const usePaused = (words: string) => {
  const [paused, setPaused] = useState(words);
  useEffect(() => {
    const timer = setTimeout(() => {
      setPaused(words);
    }, SEARCH_PAUSE_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [words]);

  return paused;
};

const emptyLabel = (
  listing: { isPending: boolean; isError: boolean; fetchStatus: FetchStatus },
  filtered: boolean,
) => {
  if (listing.isError) {
    return UNREACHABLE;
  }

  if (listing.isPending) {
    return listing.fetchStatus === "paused" ? NEEDS_CONNECTION : "Loading your workspace…";
  }

  return filtered
    ? "Nothing here matches."
    : "Nothing saved yet. Share a page to Inteligir, or type a link or a thought above.";
};

const WorkspaceScreen = () => {
  const runtime = useRuntime();
  const theme = useTheme();
  const { newId, queries, reads, refreshFiles, saves } = useWorkspace();
  const queryClient = useQueryClient();
  const [chosenScope, setChosenScope] = useState<WorkspaceScope>({ kind: "all" });
  const [kinds, setKinds] = useState<ReadonlySet<FileKind>>(() => new Set());
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const scopes = useQuery(reads.scopes());
  const folders = scopes.data?.folders ?? [];
  const scope = scopes.data === undefined ? chosenScope : listedScope(chosenScope, folders);
  const { addView } = useViewActions();

  const viewSource =
    scope.kind === "parent" ? { folderId: scope.parentId, kind: "folder" as const } : scope;

  const shownViews =
    viewSource.kind === "deleted" ? [] : viewsOf(scopes.data?.views ?? [], viewSource);

  const words = usePaused(query.trim());

  const listing = useInfiniteQuery({
    ...reads.listing(listingPage({ kinds, scope, words })),
    placeholderData: keepPreviousData,
  });

  const rows = listingView(listing.data?.pages ?? [])?.files ?? [];

  const moveToDeleted = useMoveToDeleted();

  const restore = useMutation(
    queries.workspace.files.restore.mutationOptions({
      onSettled: refreshFiles,
      onError: (error) => {
        Alert.alert("Couldn't restore", refusalText(error, UNREACHABLE));
      },
      onSuccess: ({ addressHeld }) => {
        if (addressHeld.length > 0) {
          Alert.alert(
            "Couldn't restore",
            "Another file already holds this address. Delete it and try again.",
          );
        }
      },
    }),
  );

  const duplicate = useMutation(
    queries.workspace.files.duplicate.mutationOptions({
      onSettled: refreshFiles,
      onError: (error) => {
        Alert.alert("Couldn't copy", refusalText(error, UNREACHABLE));
      },
    }),
  );

  const aiReading = useAiReading();
  const titles = useQuery(reads.titles());
  const templates = titles.data === undefined ? [] : templatesOf(titles.data);

  const fromTemplate = (templateId: string) => {
    const id = newId();
    const parentId = saveFolderOf(scope);

    duplicate.mutate(
      {
        id: templateId,
        newId: id,
        opId: newId(),
        parent: parentId === null ? null : { id: parentId },
      },
      {
        onSuccess: () => {
          openFile(id);
        },
      },
    );
  };

  const refresh = async () => {
    setRefreshing(true);
    await Promise.allSettled([listing.refetch(), scopes.refetch()]);
    setRefreshing(false);
  };

  const toggleKind = (kind: FileKind) => {
    setKinds((held) => {
      const next = new Set(held);

      if (next.has(kind)) {
        next.delete(kind);
      } else {
        next.add(kind);
      }

      return next;
    });
  };

  // A new note's id is made here, so it opens and takes typing offline; the workspace makes it
  // once this iPhone is back online.
  const making = useMutation<unknown, Error, NoteToMake>({
    mutationKey: [...MAKE_NOTE],
    onError: (error) => {
      Alert.alert("Couldn't make the note", refusalText(error, UNREACHABLE));
    },
    onMutate: (note) => {
      showMadeNote(queryClient, queries, note);
    },
    onSettled: refreshFiles,
  });

  const makeNote = () => {
    const id = newId();

    making.mutate({
      blocks: [],
      id,
      parentId: saveFolderOf(scope),
      savedAt: Date.now(),
      title: "",
    });
    openFile(id, { focus: true });
  };

  const adding = useMutation({
    mutationFn: async () => await ingestPhoto(saves, saveFolderOf(scope)),
    onSuccess: (added) => {
      if (added.kind === "refused") {
        Alert.alert("Couldn't add the photo", added.message);
      } else if (added.kind === "picked") {
        openViewer(added.fileId);
      }
    },
  });

  const adds = adding.isPending;

  const add = (run: () => void) => {
    if (!adds && online()) {
      run();
    }
  };

  const rowActions = (row: ListedFile) => {
    const deleted = row.fields.deletedAt !== null;
    const copies = !deleted && row.fields.kind !== "url";

    const options = [
      "Cancel",
      "Open",
      deleted ? "Restore" : "Move to Deleted",
      ...(copies ? ["Duplicate"] : []),
    ];

    ActionSheetIOS.showActionSheetWithOptions(
      {
        cancelButtonIndex: 0,
        destructiveButtonIndex: deleted ? undefined : 2,
        options,
        title: shownTitle(row.card.title),
      },
      (index) => {
        if (index === 1) {
          openRow(row);
        } else if (index === 2 && !deleted) {
          moveToDeleted(row.id);
        } else if (index === 2) {
          restore.mutate({ ids: [row.id], opId: newId() });
        } else if (index === 3 && copies) {
          duplicate.mutate({ id: row.id, opId: newId() });
        }
      },
    );
  };

  const filtered = scope.kind !== "all" || kinds.size > 0 || query.trim() !== "";

  return (
    <SafeAreaView style={screenStyle(theme)} edges={["left", "right"]}>
      <Stack.Screen
        options={{
          headerSearchBarOptions: {
            autoCapitalize: "none",
            hideWhenScrolling: true,
            onChangeText: (event) => {
              setQuery(event.nativeEvent.text);
            },
            placeholder: "Search your workspace",
          },
          title: scopeTitle(scope, folders, "Workspace"),
        }}
      />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Menu accessibilityLabel="Workspace" icon="line.3.horizontal.decrease.circle">
          <Stack.Toolbar.Menu inline title="Show">
            <Stack.Toolbar.MenuAction
              isOn={scope.kind === "all"}
              onPress={() => {
                setChosenScope({ kind: "all" });
              }}
            >
              All files
            </Stack.Toolbar.MenuAction>
            <Stack.Toolbar.Menu title="Folders" hidden={folders.length === 0}>
              {folders.map((folder) => (
                <Stack.Toolbar.MenuAction
                  key={folder.id}
                  icon="folder"
                  isOn={scope.kind === "parent" && scope.parentId === folder.id}
                  onPress={() => {
                    setChosenScope({ kind: "parent", parentId: folder.id });
                  }}
                >
                  {folder.title}
                </Stack.Toolbar.MenuAction>
              ))}
            </Stack.Toolbar.Menu>
            <Stack.Toolbar.MenuAction
              isOn={scope.kind === "deleted"}
              onPress={() => {
                setChosenScope({ kind: "deleted" });
              }}
            >
              Deleted
            </Stack.Toolbar.MenuAction>
          </Stack.Toolbar.Menu>
          <Stack.Toolbar.MenuAction
            hidden={scope.kind !== "parent"}
            onPress={() => {
              if (scope.kind === "parent") {
                openFile(scope.parentId);
              }
            }}
          >
            Folder note
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.Menu title="Views" hidden={viewSource.kind === "deleted"}>
            {shownViews.map((view) => (
              <Stack.Toolbar.MenuAction
                key={view.id}
                icon="tablecells"
                onPress={() => {
                  openView(view.id);
                }}
              >
                {view.name}
              </Stack.Toolbar.MenuAction>
            ))}
            <Stack.Toolbar.MenuAction
              icon="plus"
              onPress={() => {
                if (viewSource.kind !== "deleted") {
                  addView(viewSource);
                }
              }}
            >
              New view
            </Stack.Toolbar.MenuAction>
          </Stack.Toolbar.Menu>
          <Stack.Toolbar.MenuAction
            hidden={scope.kind === "deleted"}
            disabled={adds}
            onPress={makeNote}
          >
            New note
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.Menu
            title="From a template"
            hidden={scope.kind === "deleted" || templates.length === 0}
          >
            {templates.map((template) => (
              <Stack.Toolbar.MenuAction
                key={template.id}
                icon="doc.on.doc"
                onPress={() => {
                  add(() => {
                    fromTemplate(template.id);
                  });
                }}
              >
                {template.title === "" ? "Untitled" : template.title}
              </Stack.Toolbar.MenuAction>
            ))}
          </Stack.Toolbar.Menu>
          <Stack.Toolbar.MenuAction
            hidden={scope.kind === "deleted"}
            disabled={adds}
            onPress={() => {
              add(adding.mutate);
            }}
          >
            Add a photo
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction onPress={openConversations}>
            Ask the agent
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction onPress={openAutomations}>Automations</Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction
            isOn={aiReading.on}
            disabled={aiReading.disabled}
            subtitle="Search by meaning, and inside pictures and recordings"
            onPress={aiReading.handleToggle}
          >
            AI reading
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction
            destructive
            onPress={() => {
              void confirmSignOut(runtime);
            }}
          >
            Sign out
          </Stack.Toolbar.MenuAction>
        </Stack.Toolbar.Menu>
      </Stack.Toolbar>
      <FlatList
        className="grow basis-0"
        contentContainerClassName="px-4 pt-3 pb-8"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void refresh();
            }}
          />
        }
        data={rows}
        keyExtractor={(row) => row.id}
        onEndReached={() => {
          if (listing.hasNextPage && !listing.isFetchingNextPage) {
            void listing.fetchNextPage();
          }
        }}
        ListHeaderComponent={
          <>
            {scope.kind === "deleted" ? null : <SaveField scope={scope} />}
            {adding.isPending ? (
              <View className="flex-row items-center gap-2 pt-3">
                <ActivityIndicator />
                <Text className="text-14 text-muted-foreground">Adding the photo…</Text>
              </View>
            ) : null}
            <KindChips kinds={kinds} toggle={toggleKind} />
          </>
        }
        ListEmptyComponent={
          <View className="items-center gap-2 px-6 py-24">
            <Text className="text-center text-16 text-muted-foreground">
              {emptyLabel(listing, filtered)}
            </Text>
          </View>
        }
        renderItem={({ item: row }) => (
          <WorkspaceCardRow
            row={row}
            onPress={() => {
              openRow(row);
            }}
            onLongPress={() => {
              rowActions(row);
            }}
          />
        )}
      />
    </SafeAreaView>
  );
};

export default WorkspaceScreen;
