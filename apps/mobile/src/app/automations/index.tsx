import { automationSentence } from "@repo/client/automations";
import { folderPaths } from "@repo/client/folder-paths";
import { UNREACHABLE } from "@repo/contract/rpc/call-outcome";
import type { Automation } from "@repo/contract/workspace/automations";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { ActionSheetIOS, Alert, FlatList, Pressable, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { refusalText } from "@repo/contract/rpc/refusal-text";
import { openAutomation } from "#/lib/routes.ts";
import { screenStyle, useTheme } from "#/lib/theme.ts";
import { useWorkspace } from "#/runtime/workspace-hooks.ts";

const failed = (title: string) => (error: Error) => {
  Alert.alert(title, refusalText(error, UNREACHABLE));
};

const AutomationsScreen = () => {
  const theme = useTheme();
  const { newId, queries, reads, refreshFiles } = useWorkspace();
  const automations = useQuery(reads.automations());
  const containers = useQuery(reads.scopes()).data?.containers ?? [];
  const titles = new Map(folderPaths(containers).map((folder) => [folder.id, folder.label]));
  const folderTitle = (folderId: string) => titles.get(folderId) ?? "a deleted folder";

  const save = useMutation(
    queries.workspace.automations.save.mutationOptions({
      onError: failed("Couldn't switch it"),
      onSettled: refreshFiles,
    }),
  );

  const remove = useMutation(
    queries.workspace.automations.remove.mutationOptions({
      onError: failed("Couldn't delete it"),
      onSettled: refreshFiles,
    }),
  );

  const askRemove = (rule: Automation) => {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        cancelButtonIndex: 0,
        destructiveButtonIndex: 2,
        message: "Files it already changed stay as they are.",
        options: ["Cancel", "Edit", "Delete"],
        title: rule.name,
      },
      (index) => {
        if (index === 1) {
          openAutomation(rule.id);
        } else if (index === 2) {
          remove.mutate({ id: rule.id, opId: newId() });
        }
      },
    );
  };

  return (
    <SafeAreaView style={screenStyle(theme)} edges={["left", "right"]}>
      <Stack.Screen options={{ title: "Automations" }} />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          accessibilityLabel="New automation"
          icon="plus"
          onPress={() => {
            openAutomation();
          }}
        />
      </Stack.Toolbar>
      <FlatList
        className="grow basis-0"
        contentContainerClassName="px-4 pt-3 pb-8"
        contentInsetAdjustmentBehavior="automatic"
        data={automations.data?.automations ?? []}
        keyExtractor={(rule) => rule.id}
        ListEmptyComponent={
          <View className="items-center px-6 py-24">
            <Text className="text-center text-16 text-muted-foreground">
              {automations.isError
                ? UNREACHABLE
                : "Set other properties or move a file whenever one of its properties changes."}
            </Text>
          </View>
        }
        renderItem={({ item: rule }) => (
          <Pressable
            accessibilityRole="button"
            className="mb-2 flex-row items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 active:opacity-70"
            onPress={() => {
              openAutomation(rule.id);
            }}
            onLongPress={() => {
              askRemove(rule);
            }}
          >
            <View className="flex-1 gap-0.5">
              <Text className="text-16 text-card-foreground" numberOfLines={1}>
                {rule.name}
              </Text>
              <Text className="text-13 text-muted-foreground">
                {automationSentence(rule, folderTitle)}
              </Text>
            </View>
            <Switch
              accessibilityLabel={`Run ${rule.name}`}
              value={!rule.paused}
              disabled={save.isPending}
              onValueChange={(on) => {
                save.mutate({ automation: { ...rule, paused: !on }, opId: newId() });
              }}
            />
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
};

export default AutomationsScreen;
