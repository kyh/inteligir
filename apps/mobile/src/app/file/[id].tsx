import { router, Stack, useLocalSearchParams, useNavigation, useRoute } from "expo-router";
import {
  useHeaderHeight,
  useNavigationState,
  usePreventRemove,
} from "expo-router/react-navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Linking, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { UNREACHABLE } from "@repo/contract/rpc/call-outcome";
import { shownTitle } from "@repo/contract/files/file-name";
import type { FileKind } from "@repo/contract/files/file-kind";
import NotePage from "#/editor/page/note-page.tsx";
import { useNotePage } from "#/screens/use-note-page.ts";
import { EVERY_ORIGIN, loadVerdict, openWindowVerdict } from "#/editor/web-view-policy.ts";
import type { LoadVerdict } from "#/editor/web-view-policy.ts";
import { FileInfoSheet } from "#/files/file-info-sheet.tsx";
import { useFile, useWorkspace, useMoveToDeleted } from "#/runtime/workspace-hooks.ts";
import { useOpenFileChanges } from "#/files/use-file-changes.ts";
import { usePublication } from "#/files/use-publication.ts";
import { FOCUS, firstParam, openAgent, openFile, openViewer } from "#/lib/routes.ts";
import { screenStyle, useTheme } from "#/lib/theme.ts";
import { online } from "#/ui/needs-connection.ts";
import { useEmbeddedViews } from "#/views/use-embedded-views.ts";
import { useViewActions } from "#/views/use-view-actions.ts";

const RELEASE_DEPTH = 2;

const WHEN = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

const LEAVE_TITLE = "Leave before it saves?";

const LEAVE_BODY =
  "Some of what you typed hasn't saved to your workspace yet. It stays on this iPhone and saves the next time you open this note here.";

const depthOf = (routes: readonly { key: string }[], key: string) => {
  const index = routes.findIndex((route) => route.key === key);

  return index === -1 ? 0 : routes.length - 1 - index;
};

const openOutside = async (url: string) => {
  await Promise.allSettled([Linking.openURL(url)]);
};

const followVerdict = (verdict: LoadVerdict) => {
  if (verdict.kind === "open-outside") {
    void openOutside(verdict.url);
  }

  return verdict.kind === "allow";
};

const PRESENTED_KINDS: ReadonlySet<FileKind> = new Set(["md", "folder"]);

const VIEWED_KINDS: ReadonlySet<FileKind> = new Set(["image", "pdf", "html"]);

const FileScreen = () => {
  const theme = useTheme();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation();
  const params = useLocalSearchParams<{ id: string; focus?: string }>();
  const fileId = firstParam(params.id) ?? "";
  const route = useRoute();
  const depth = useNavigationState((state) => depthOf(state.routes, route.key));
  const { newId, queries, reads, refreshFiles } = useWorkspace();
  const read = useFile(fileId);
  const file = read.kind === "held" ? read.file : null;
  const folders = useQuery(reads.scopes()).data?.folders ?? [];
  const attachments = useQuery(reads.attachments(fileId)).data?.files ?? [];
  const versions = useQuery(reads.versions(fileId)).data?.versions ?? [];

  const restoreVersion = useMutation(
    queries.workspace.files.restoreVersion.mutationOptions({
      onSettled: refreshFiles,
      onError: (error) => {
        Alert.alert("Couldn't restore", refusalText(error, UNREACHABLE));
      },
    }),
  );

  const publishing = usePublication(fileId, file !== null && file.fields.ownerId === null);

  const askRestore = (savedAt: number) => {
    Alert.alert(
      `Restore the version from ${WHEN.format(savedAt)}?`,
      "The note's text now is kept as a version too, so you can go back.",
      [
        { style: "cancel", text: "Cancel" },
        {
          onPress: () => {
            restoreVersion.mutate({ id: fileId, opId: newId(), savedAt });
          },
          text: "Restore",
        },
      ],
    );
  };

  const moveToDeleted = useMoveToDeleted();
  const { addView: _addView, openFile: _openView, ...viewActions } = useViewActions();
  const embedded = useEmbeddedViews();
  const changes = useOpenFileChanges(file);
  const [showInfo, setShowInfo] = useState(false);
  const [presents, setPresents] = useState(0);
  const [presenting, setPresenting] = useState(false);

  const page = useNotePage(fileId, {
    deep: depth >= RELEASE_DEPTH,
    focus: firstParam(params.focus) === FOCUS,
  });

  const { guarded, leave } = page;

  usePreventRemove(guarded, ({ data }) => {
    leave(
      () => {
        navigation.dispatch(data.action);
      },
      (discard) => {
        Alert.alert(LEAVE_TITLE, LEAVE_BODY, [
          { style: "cancel", text: "Stay" },
          { onPress: discard, style: "destructive", text: "Leave" },
        ]);
      },
    );
  });

  const confirmDelete = () => {
    if (!online()) {
      return;
    }

    Alert.alert(
      "Move to Deleted?",
      file?.fields.kind === "folder"
        ? "The folder and everything in it leave your workspace on every device. Restore the folder from Deleted to bring it all back."
        : "It leaves your workspace on every device, and you can restore it from Deleted.",
      [
        { style: "cancel", text: "Cancel" },
        {
          onPress: () => {
            moveToDeleted(fileId);
            router.back();
          },
          style: "destructive",
          text: "Move to Deleted",
        },
      ],
    );
  };

  const url = file?.fields.url ?? null;
  let body = null;

  if (read.kind === "missing") {
    body = (
      <Text className="px-6 py-24 text-center text-16 text-muted-foreground">
        This file is not in your workspace.
      </Text>
    );
  } else if (read.kind === "unreachable") {
    body = (
      <Text className="px-6 py-24 text-center text-16 text-muted-foreground">{UNREACHABLE}</Text>
    );
  } else if (page.shown) {
    body = (
      <NotePage
        {...viewActions}
        {...embedded}
        {...page.props}
        presents={presents}
        presenting={setPresenting}
        dom={{
          allowFileAccessFromFileURLs: false,
          allowsLinkPreview: false,
          contentInsetAdjustmentBehavior: "never",
          dataDetectorTypes: "none",
          decelerationRate: "normal",
          hideKeyboardAccessoryView: true,
          keyboardDisplayRequiresUserAction: false,
          onOpenWindow: (event) => {
            followVerdict(openWindowVerdict(event.nativeEvent.targetUrl));
          },
          onShouldStartLoadWithRequest: (request) => followVerdict(loadVerdict(request, __DEV__)),
          originWhitelist: EVERY_ORIGIN,
          style: screenStyle(theme),
          useExpoDOMWebView: false,
          webviewDebuggingEnabled: __DEV__,
        }}
      />
    );
  }

  return (
    <SafeAreaView style={screenStyle(theme)} edges={["left", "right"]}>
      {/* Slides take the whole screen: no bar above them, and no edge swipe that leaves the note. */}
      <Stack.Screen
        options={{
          gestureEnabled: !presenting,
          headerShown: !presenting,
          title: file === null ? "" : shownTitle(file.card.title),
        }}
      />
      <StatusBar hidden={presenting} animated />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Menu
          accessibilityLabel="More"
          hidden={read.kind === "missing"}
          icon="ellipsis.circle"
        >
          <Stack.Toolbar.MenuAction
            hidden={url === null}
            onPress={() => {
              if (url !== null) {
                void openOutside(url);
              }
            }}
          >
            Open original
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.Menu title="Attachments" hidden={attachments.length === 0}>
            {attachments.map((attached) => (
              <Stack.Toolbar.MenuAction
                key={attached.id}
                icon="paperclip"
                onPress={() => {
                  if (VIEWED_KINDS.has(attached.kind)) {
                    openViewer(attached.id);
                  } else {
                    openFile(attached.id);
                  }
                }}
              >
                {shownTitle(attached.title)}
              </Stack.Toolbar.MenuAction>
            ))}
          </Stack.Toolbar.Menu>
          <Stack.Toolbar.Menu title="Versions" hidden={versions.length === 0}>
            {versions.map((version) => (
              <Stack.Toolbar.MenuAction
                key={version.savedAt}
                icon="clock.arrow.circlepath"
                onPress={() => {
                  askRestore(version.savedAt);
                }}
              >
                {WHEN.format(version.savedAt)}
              </Stack.Toolbar.MenuAction>
            ))}
          </Stack.Toolbar.Menu>
          <Stack.Toolbar.MenuAction
            hidden={!page.shown || !PRESENTED_KINDS.has(file?.fields.kind ?? "file")}
            icon="play.rectangle"
            onPress={() => {
              setPresents((count) => count + 1);
            }}
          >
            Present
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction
            hidden={!publishing.canPublish}
            icon="globe"
            onPress={publishing.handlePublish}
          >
            Publish to the web
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.Menu title="Published to the web" hidden={!publishing.published}>
            <Stack.Toolbar.MenuAction icon="square.and.arrow.up" onPress={publishing.handleShare}>
              Share link
            </Stack.Toolbar.MenuAction>
            <Stack.Toolbar.MenuAction destructive onPress={publishing.handleUnpublish}>
              Stop publishing
            </Stack.Toolbar.MenuAction>
          </Stack.Toolbar.Menu>
          <Stack.Toolbar.MenuAction
            hidden={!changes.canChange}
            icon="folder"
            onPress={changes.handleMove}
          >
            Move to…
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction
            hidden={!changes.canChange}
            icon="pencil"
            onPress={changes.handleRename}
          >
            Rename…
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction
            hidden={!changes.canChange}
            icon="pin"
            isOn={changes.pinned}
            onPress={changes.handlePin}
          >
            Pinned
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction
            hidden={!changes.canReadAgain}
            icon="arrow.clockwise"
            onPress={changes.handleReadAgain}
          >
            Read the page again
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction
            hidden={file === null}
            onPress={() => {
              setShowInfo(true);
            }}
          >
            Info
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction
            onPress={() => {
              openAgent(undefined, fileId);
            }}
          >
            Ask the agent
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction destructive onPress={confirmDelete}>
            Delete
          </Stack.Toolbar.MenuAction>
        </Stack.Toolbar.Menu>
      </Stack.Toolbar>
      <KeyboardAvoidingView
        className="grow basis-0"
        behavior="padding"
        keyboardVerticalOffset={headerHeight}
      >
        {body}
      </KeyboardAvoidingView>
      {file === null ? null : (
        <FileInfoSheet
          fields={file.fields}
          fileId={fileId}
          folders={folders}
          visible={showInfo}
          onClose={() => {
            setShowInfo(false);
          }}
        />
      )}
    </SafeAreaView>
  );
};

export default FileScreen;
