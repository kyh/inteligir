import { FILING_RULES_TEXT } from "@repo/client/filing-rules";
import { UNREACHABLE } from "@repo/contract/rpc/call-outcome";
import { FILING_RULES_MAX } from "@repo/contract/workspace/workspace-wire";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useHeaderHeight } from "expo-router/react-navigation";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Text, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { screenStyle, useTheme } from "#/lib/theme.ts";
import { useWorkspace } from "#/runtime/workspace-hooks.ts";
import { online } from "#/ui/needs-connection.ts";
import { FIELD_CLASS } from "#/ui/pick-row.tsx";
import { saidRefusal } from "#/ui/said-refusal.ts";

const Editor = ({ initial }: { initial: string }) => {
  const { newId, queries } = useWorkspace();
  const queryClient = useQueryClient();
  const headerHeight = useHeaderHeight();
  const [rules, setRules] = useState(initial);

  const save = useMutation(
    queries.workspace.agent.setRules.mutationOptions({
      onError: saidRefusal("Couldn't save the rules"),
      onSettled: async () => {
        await queryClient.invalidateQueries({ queryKey: queries.workspace.agent.rules.key() });
      },
      onSuccess: () => {
        router.back();
      },
    }),
  );

  return (
    <KeyboardAvoidingView
      className="grow basis-0 gap-3 px-4 pt-3 pb-8"
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
    >
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          accessibilityLabel="Save filing rules"
          disabled={save.isPending}
          onPress={() => {
            if (online()) {
              save.mutate({ opId: newId(), rules });
            }
          }}
        >
          Save
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      <Text className="text-13 text-muted-foreground">
        Write them as you would to a person. The agent reads them in every conversation.
      </Text>
      <TextInput
        accessibilityLabel="Filing rules"
        className={`${FIELD_CLASS} grow basis-0`}
        defaultValue={initial}
        maxLength={FILING_RULES_MAX}
        multiline
        textAlignVertical="top"
        onChangeText={setRules}
      />
    </KeyboardAvoidingView>
  );
};

const FilingRulesScreen = () => {
  const theme = useTheme();
  const { queries } = useWorkspace();
  // read afresh each time, so an old copy never overwrites rules written on another device
  const rules = useQuery(queries.workspace.agent.rules.queryOptions({ gcTime: 0, staleTime: 0 }));

  return (
    <SafeAreaView style={screenStyle(theme)} edges={["left", "right"]}>
      <Stack.Screen options={{ title: "Filing rules" }} />
      {rules.data === undefined ? (
        <Text className="px-6 py-24 text-center text-16 text-muted-foreground">
          {rules.isError ? UNREACHABLE : "Loading your filing rules…"}
        </Text>
      ) : (
        <Editor initial={rules.data.rules ?? FILING_RULES_TEXT} />
      )}
    </SafeAreaView>
  );
};

export default FilingRulesScreen;
