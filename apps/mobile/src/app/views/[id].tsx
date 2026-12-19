import { UNREACHABLE } from "@repo/contract/rpc/call-outcome";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import { useQuery } from "@tanstack/react-query";
import { Stack, useLocalSearchParams } from "expo-router";
import { Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EVERY_ORIGIN, loadVerdict } from "#/editor/web-view-policy.ts";
import { firstParam } from "#/lib/routes.ts";
import { screenStyle, useTheme } from "#/lib/theme.ts";
import { useWorkspace } from "#/runtime/workspace-hooks.ts";
import { useViewActions } from "#/views/use-view-actions.ts";
import ViewPage from "#/editor/page/view-page.tsx";

const NO_DEFS: PropertyDef[] = [];

const Note = ({ children }: { children: string }) => (
  <Text className="px-6 py-24 text-center text-16 text-muted-foreground">{children}</Text>
);

const ViewScreen = () => {
  const theme = useTheme();
  const params = useLocalSearchParams<{ id: string }>();
  const viewId = firstParam(params.id) ?? "";
  const { reads } = useWorkspace();
  const scopes = useQuery(reads.scopes());
  const view = scopes.data?.views.find((held) => held.id === viewId) ?? null;
  const source = view?.source ?? { kind: "all" as const };
  const rows = useQuery({ ...reads.viewRows(source), enabled: view !== null });
  const defs = useQuery(reads.properties()).data?.properties ?? NO_DEFS;
  const { addView, ...actions } = useViewActions();

  let body = null;

  if (scopes.data !== undefined && view === null) {
    body = <Note>This view is not in your workspace.</Note>;
  } else if (rows.isError || scopes.isError) {
    body = <Note>{UNREACHABLE}</Note>;
  } else if (view !== null && rows.data !== undefined) {
    body = (
      <ViewPage
        {...actions}
        view={view}
        files={rows.data.files}
        related={rows.data.related}
        defs={[...defs]}
        truncated={rows.data.truncated}
        dom={{
          allowFileAccessFromFileURLs: false,
          allowsLinkPreview: false,
          contentInsetAdjustmentBehavior: "never",
          dataDetectorTypes: "none",
          onShouldStartLoadWithRequest: (request) => loadVerdict(request, __DEV__).kind === "allow",
          originWhitelist: EVERY_ORIGIN,
          style: screenStyle(theme),
          useExpoDOMWebView: false,
          webviewDebuggingEnabled: __DEV__,
        }}
      />
    );
  }

  return (
    <SafeAreaView style={screenStyle(theme)} edges={["left", "right", "bottom"]}>
      <Stack.Screen options={{ title: view?.name ?? "" }} />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          accessibilityLabel="New view"
          hidden={view === null}
          icon="plus.rectangle.on.rectangle"
          onPress={() => {
            if (view !== null) {
              addView(view.source);
            }
          }}
        />
      </Stack.Toolbar>
      {body}
    </SafeAreaView>
  );
};

export default ViewScreen;
