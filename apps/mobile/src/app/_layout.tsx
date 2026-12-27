import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { Stack } from "expo-router";
import { ShareIntentProvider } from "expo-share-intent";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ShareInbox } from "#/screens/share-inbox.tsx";
import { ReminderNotifications } from "#/reminders/use-reminder-notifications.ts";
import { appRuntime } from "#/runtime/app-runtime.ts";
import type { PhoneSession } from "#/runtime/compose-runtime.ts";
import { WorkspaceContext } from "#/runtime/workspace-hooks.ts";
import { RuntimeContext, useRuntime, useSession } from "#/runtime/runtime-context.ts";
import { useTheme } from "#/lib/theme.ts";

import "../styles.css";

void SplashScreen.preventAutoHideAsync();

const SHARE_OPTIONS = { resetOnBackground: false };

const stoppedLine = (session: Extract<PhoneSession, { kind: "outdated" | "failed" }>) =>
  session.kind === "outdated"
    ? "This version of Inteligir is too old for your workspace. Update it from the App Store to go on."
    : `Your workspace couldn't open on this iPhone: ${session.message}`;

const Root = () => {
  const runtime = useRuntime();
  const session = useSession();
  const theme = useTheme();
  const restoring = session.kind === "restoring";

  useEffect(() => {
    void runtime.start();
  }, [runtime]);

  useEffect(() => {
    if (!restoring) {
      SplashScreen.hide();
    }
  }, [restoring]);

  if (restoring) {
    return null;
  }

  if (session.kind === "outdated" || session.kind === "failed") {
    return (
      <View className="grow basis-0 items-center justify-center bg-background px-8">
        <Text className="text-center text-16 text-foreground">{stoppedLine(session)}</Text>
      </View>
    );
  }

  const workspace = session.kind === "signed-in" ? session.workspace : null;
  const { persistOptions, queryClient, resumeWrites } = runtime;

  return (
    <SafeAreaProvider>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={persistOptions}
        onSuccess={resumeWrites}
      >
        <WorkspaceContext value={workspace}>
          <ShareIntentProvider options={SHARE_OPTIONS}>
            <Stack
              screenOptions={{
                contentStyle: { backgroundColor: theme.background },
                headerShadowVisible: false,
                headerStyle: { backgroundColor: theme.background },
                headerTintColor: theme.foreground,
              }}
            >
              <Stack.Protected guard={workspace !== null}>
                <Stack.Screen name="index" />
                <Stack.Screen name="file/[id]" />
                <Stack.Screen name="view/[id]" />
                <Stack.Screen name="agent/index" options={{ title: "Conversations" }} />
                <Stack.Screen name="automations/index" />
                <Stack.Screen name="automations/[id]" />
                <Stack.Screen name="agent/[thread]" />
                <Stack.Screen name="routines/index" />
                <Stack.Screen name="routines/[id]" />
                <Stack.Screen name="settings" />
                <Stack.Screen name="filing-rules" />
              </Stack.Protected>
              <Stack.Protected guard={workspace === null}>
                <Stack.Screen name="sign-in" />
              </Stack.Protected>
            </Stack>
            {workspace === null ? null : <ShareInbox />}
            {workspace === null ? null : <ReminderNotifications />}
            <StatusBar />
          </ShareIntentProvider>
        </WorkspaceContext>
      </PersistQueryClientProvider>
    </SafeAreaProvider>
  );
};

const RootLayout = () => (
  <RuntimeContext value={appRuntime()}>
    <Root />
  </RuntimeContext>
);

export default RootLayout;
