import { relativeTimeLabel } from "@repo/client/relative-time";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { ScrollView, Switch, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { openAutomations, openFilingRules, openRoutines } from "#/lib/routes.ts";
import { screenStyle, useTheme } from "#/lib/theme.ts";
import { confirmSignOut } from "#/runtime/confirm-sign-out.ts";
import { useRuntime } from "#/runtime/runtime-context.ts";
import { useAccount } from "#/runtime/use-account.ts";
import { useWorkspace } from "#/runtime/workspace-hooks.ts";
import { online } from "#/ui/needs-connection.ts";
import { saidRefusal } from "#/ui/said-refusal.ts";
import { PressRow, SectionTitle, SettingRow } from "#/ui/settings-rows.tsx";
import { useNow } from "#/ui/use-now.ts";
import { TextButton } from "#/ui/text-button.tsx";
import { useAiReading } from "#/workspace/use-ai-reading.ts";

const TIME = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

const AgentRow = () => {
  const { newId, queries } = useWorkspace();
  const queryClient = useQueryClient();
  const status = useQuery(queries.workspace.agent.status.queryOptions()).data;

  const setEnabled = useMutation(
    queries.workspace.agent.setEnabled.mutationOptions({
      onError: saidRefusal("Couldn't switch the agent"),
      onSettled: async () => {
        await queryClient.invalidateQueries({ queryKey: queries.workspace.agent.status.key() });
      },
    }),
  );

  const enabled = setEnabled.isPending ? setEnabled.variables.enabled : (status?.enabled ?? false);

  const description =
    status === undefined || status.enabled
      ? status &&
        `${String(status.turnsLeft)} turns left today; more at ${TIME.format(status.resetsAt)}.`
      : "Off: it answers nothing, and your conversations stay readable.";

  return (
    <SettingRow label="Built-in agent" description={description}>
      <Switch
        accessibilityLabel="Built-in agent"
        value={enabled}
        disabled={status === undefined || setEnabled.isPending}
        onValueChange={(on) => {
          if (online()) {
            setEnabled.mutate({ enabled: on, opId: newId() });
          }
        }}
      />
    </SettingRow>
  );
};

const AiReadingRow = () => {
  const aiReading = useAiReading();

  return (
    <SettingRow
      label="AI reading"
      description="AI models read what you save, so search matches by meaning and finds words in pictures, recordings and YouTube videos."
    >
      <Switch
        accessibilityLabel="AI reading"
        value={aiReading.on}
        disabled={aiReading.disabled}
        onValueChange={aiReading.handleToggle}
      />
    </SettingRow>
  );
};

const Devices = () => {
  const { queries } = useWorkspace();
  const queryClient = useQueryClient();
  const nowMs = useNow();
  const devices = useQuery(queries.account.devices.list.queryOptions()).data?.devices ?? [];

  const revoke = useMutation(
    queries.account.devices.revoke.mutationOptions({
      onError: saidRefusal("Couldn't sign that device out"),
      onSettled: async () => {
        await queryClient.invalidateQueries({ queryKey: queries.account.devices.key() });
      },
    }),
  );

  return devices.map((device) => (
    <SettingRow
      key={device.id}
      label={device.name}
      description={device.current ? "This iPhone" : relativeTimeLabel(device.lastSeenAt, nowMs)}
    >
      {device.current ? null : (
        <TextButton
          fontSize={14}
          label="Sign out"
          onPress={() => {
            if (!revoke.isPending && online()) {
              revoke.mutate({ id: device.id });
            }
          }}
        />
      )}
    </SettingRow>
  ));
};

const Assistants = () => {
  const { queries } = useWorkspace();
  const queryClient = useQueryClient();
  const listed = useQuery(queries.account.assistants.list.queryOptions()).data;

  const revoke = useMutation(
    queries.account.assistants.revoke.mutationOptions({
      onError: saidRefusal("Couldn't disconnect that assistant"),
      onSettled: async () => {
        await queryClient.invalidateQueries({ queryKey: queries.account.assistants.key() });
      },
    }),
  );

  if (listed?.assistants.length === 0) {
    return (
      <Text className="text-13 text-muted-foreground">
        None. Claude or ChatGPT can reach your workspace once you connect it.
      </Text>
    );
  }

  return listed?.assistants.map((assistant) => (
    <SettingRow
      key={assistant.grantId}
      label={assistant.clientName}
      description={assistant.scopes.includes("workspace") ? "Reads and changes" : "Reads only"}
    >
      <TextButton
        fontSize={14}
        label="Disconnect"
        onPress={() => {
          if (!revoke.isPending && online()) {
            revoke.mutate({ grantId: assistant.grantId });
          }
        }}
      />
    </SettingRow>
  ));
};

const SettingsScreen = () => {
  const theme = useTheme();
  const runtime = useRuntime();
  const account = useAccount();

  return (
    <SafeAreaView style={screenStyle(theme)} edges={["left", "right"]}>
      <Stack.Screen options={{ title: "Settings" }} />
      <ScrollView
        className="grow basis-0"
        contentContainerClassName="px-4 pb-12"
        contentInsetAdjustmentBehavior="automatic"
      >
        <SectionTitle>Agent</SectionTitle>
        <AgentRow />
        <AiReadingRow />
        <PressRow
          label="Filing rules"
          description="How the agent files what you save."
          onPress={openFilingRules}
        />
        <PressRow
          label="Routines"
          description="What the agent does on its own, on a schedule."
          onPress={openRoutines}
        />
        <PressRow
          label="Automations"
          description="Set properties or move a file whenever a property changes."
          onPress={openAutomations}
        />
        <SectionTitle>Devices</SectionTitle>
        <Devices />
        <SectionTitle>Connected assistants</SectionTitle>
        <Assistants />
        <SectionTitle>Account</SectionTitle>
        <PressRow
          label="Sign out"
          description={account.address ?? undefined}
          onPress={() => {
            void confirmSignOut(runtime);
          }}
        />
        <PressRow
          destructive
          disabled={account.address === null || account.deleting}
          label="Delete account…"
          description="Your workspace, its files and your conversations, for good."
          onPress={account.handleDelete}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

export default SettingsScreen;
