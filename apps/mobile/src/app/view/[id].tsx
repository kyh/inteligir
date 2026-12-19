import { shownTitle } from "@repo/contract/files/file-name";
import type { FileKind } from "@repo/contract/files/file-kind";
import { UNREACHABLE } from "@repo/contract/rpc/call-outcome";
import { Stack, useLocalSearchParams } from "expo-router";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { EVERY_ORIGIN } from "#/editor/web-view-policy.ts";
import { useBlobUri, useFile } from "#/runtime/workspace-hooks.ts";
import { firstParam } from "#/lib/routes.ts";
import { sameDocument } from "#/lib/same-document.ts";
import { screenStyle, useTheme } from "#/lib/theme.ts";

const CENTERED = "grow basis-0 items-center justify-center";

const MAX_ZOOM = 5;

const ImageView = ({ uri }: { uri: string }) => {
  const { height, width } = useWindowDimensions();

  return (
    <ScrollView
      centerContent
      maximumZoomScale={MAX_ZOOM}
      minimumZoomScale={1}
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
    >
      <Image
        accessibilityIgnoresInvertColors
        resizeMode="contain"
        source={{ uri }}
        style={{ height: height * 0.8, width }}
      />
    </ScrollView>
  );
};

const DocumentView = ({ uri }: { uri: string }) => {
  const theme = useTheme();

  return (
    <WebView
      style={screenStyle(theme)}
      source={{ uri }}
      allowingReadAccessToURL={uri}
      originWhitelist={EVERY_ORIGIN}
      onShouldStartLoadWithRequest={(request) => sameDocument(request.url, uri)}
      javaScriptEnabled={false}
      allowsLinkPreview={false}
      dataDetectorTypes="none"
    />
  );
};

const Centered = ({ children }: { children: string }) => (
  <View className={CENTERED}>
    <Text className="px-6 text-center text-16 text-muted-foreground">{children}</Text>
  </View>
);

const SHOWN_KINDS: ReadonlySet<FileKind | null> = new Set(["image", "pdf", "html"]);

const ViewerScreen = () => {
  const theme = useTheme();
  const params = useLocalSearchParams<{ id: string }>();
  const read = useFile(firstParam(params.id) ?? "");
  const file = read.kind === "held" ? read.file : null;
  const sha = file?.fields.originalSha ?? null;
  const kind = file?.fields.kind ?? null;
  const shown = SHOWN_KINDS.has(kind);
  const bytes = useBlobUri(shown ? sha : null);

  let body = (
    <View className={CENTERED}>
      <ActivityIndicator />
    </View>
  );

  if (read.kind === "missing" || (file !== null && sha === null) || bytes.kind === "none") {
    body = <Centered>This file is not in your workspace.</Centered>;
  } else if (read.kind === "unreachable") {
    body = <Centered>{UNREACHABLE}</Centered>;
  } else if (file !== null && !shown) {
    body = <Centered>This file opens on your Mac.</Centered>;
  } else if (bytes.kind === "unreachable") {
    body = (
      <Centered>
        This file is not on this iPhone yet. It comes once your workspace can be reached.
      </Centered>
    );
  } else if (bytes.kind === "held") {
    body =
      kind === "pdf" || kind === "html" ? (
        <DocumentView uri={bytes.uri} />
      ) : (
        <ImageView uri={bytes.uri} />
      );
  }

  return (
    <SafeAreaView style={screenStyle(theme)} edges={["left", "right", "bottom"]}>
      <Stack.Screen
        options={{
          title: file === null ? "" : shownTitle(file.card.title),
        }}
      />
      {body}
    </SafeAreaView>
  );
};

export default ViewerScreen;
