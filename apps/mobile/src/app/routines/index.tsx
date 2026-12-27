import { deviceTimeZone } from "@repo/client/agent-send";
import { ROUTINE_PRESETS } from "@repo/client/routine-presets";
import { routineSentence } from "@repo/client/routine-sentence";
import { UNREACHABLE } from "@repo/contract/rpc/call-outcome";
import type { RoutineRow } from "@repo/contract/workspace/routines";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { ActionSheetIOS, Alert, FlatList, Pressable, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { openAgent, openRoutine } from "#/lib/routes.ts";
import { screenStyle, useTheme } from "#/lib/theme.ts";
import { useWorkspace } from "#/runtime/workspace-hooks.ts";
import { online } from "#/ui/needs-connection.ts";
import { saidRefusal } from "#/ui/said-refusal.ts";
import { PressRow } from "#/ui/settings-rows.tsx";
import { useNow } from "#/ui/use-now.ts";

const Suggestions = () => (
  <View className="pt-3">
    <Text className="mb-3 text-16 text-muted-foreground">
      The agent carries out a routine on its own, on a schedule. Each run is a conversation you can
      read and undo. Start from one of these:
    </Text>
    {ROUTINE_PRESETS.map((preset) => (
      <PressRow
        key={preset.name}
        label={preset.name}
        onPress={() => {
          openRoutine({ preset: preset.name });
        }}
      />
    ))}
  </View>
);

const useRoutineWrites = () => {
  const { newId, queries } = useWorkspace();
  const queryClient = useQueryClient();

  const refreshed = async () => {
    await queryClient.invalidateQueries({ queryKey: queries.workspace.routines.key() });
  };

  const setPaused = useMutation(
    queries.workspace.routines.setPaused.mutationOptions({
      onError: saidRefusal("Couldn't switch it"),
      onSettled: refreshed,
    }),
  );

  const run = useMutation(
    queries.workspace.routines.run.mutationOptions({
      onError: saidRefusal("Couldn't start it"),
      onSettled: refreshed,
      onSuccess: ({ error, threadId }) => {
        if (threadId === null) {
          Alert.alert("Couldn't start it", error ?? "Try again in a moment.");
        } else {
          openAgent(threadId);
        }
      },
    }),
  );

  const remove = useMutation(
    queries.workspace.routines.remove.mutationOptions({
      onError: saidRefusal("Couldn't delete it"),
      onSettled: refreshed,
    }),
  );

  return {
    askRemove: ({ id, name }: RoutineRow) => {
      Alert.alert(`Delete “${name}”?`, "Its past conversations stay in Conversations.", [
        { style: "cancel", text: "Cancel" },
        {
          onPress: () => {
            remove.mutate({ id, opId: newId() });
          },
          style: "destructive",
          text: "Delete",
        },
      ]);
    },
    run: ({ id }: RoutineRow) => {
      if (!run.isPending && online()) {
        run.mutate({ id, opId: newId() });
      }
    },
    setPaused: ({ id }: RoutineRow, paused: boolean) => {
      if (online()) {
        setPaused.mutate({ id, opId: newId(), paused });
      }
    },
    switching: setPaused.isPending ? setPaused.variables : null,
  };
};

const RoutinesScreen = () => {
  const theme = useTheme();
  const { queries } = useWorkspace();
  const routines = useQuery(queries.workspace.routines.list.queryOptions());
  const writes = useRoutineWrites();
  const nowMs = useNow();

  const actionsOn = (routine: RoutineRow) => {
    const lastThread = routine.lastRun?.threadId ?? null;

    const actions = [
      {
        label: "Edit",
        run: () => {
          openRoutine({ id: routine.id });
        },
      },
      {
        label: "Run now",
        run: () => {
          writes.run(routine);
        },
      },
      ...(lastThread === null
        ? []
        : [
            {
              label: "Open last run",
              run: () => {
                openAgent(lastThread);
              },
            },
          ]),
      {
        label: "Delete…",
        run: () => {
          writes.askRemove(routine);
        },
      },
    ];

    ActionSheetIOS.showActionSheetWithOptions(
      {
        cancelButtonIndex: 0,
        destructiveButtonIndex: actions.length,
        options: ["Cancel", ...actions.map(({ label }) => label)],
        title: routine.name,
      },
      (index) => {
        actions[index - 1]?.run();
      },
    );
  };

  let empty = null;

  if (routines.isError) {
    empty = (
      <Text className="px-6 py-24 text-center text-16 text-muted-foreground">{UNREACHABLE}</Text>
    );
  } else if (routines.data !== undefined) {
    empty = <Suggestions />;
  }

  return (
    <SafeAreaView style={screenStyle(theme)} edges={["left", "right"]}>
      <Stack.Screen options={{ title: "Routines" }} />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          accessibilityLabel="New routine"
          icon="plus"
          onPress={() => {
            openRoutine();
          }}
        />
      </Stack.Toolbar>
      <FlatList
        className="grow basis-0"
        contentContainerClassName="px-4 pt-3 pb-8"
        contentInsetAdjustmentBehavior="automatic"
        data={routines.data?.routines ?? []}
        keyExtractor={(routine) => routine.id}
        ListEmptyComponent={empty}
        renderItem={({ item: routine }) => {
          const paused =
            writes.switching?.id === routine.id ? writes.switching.paused : routine.paused;

          return (
            <Pressable
              accessibilityRole="button"
              accessibilityHint="Opens it to edit. Hold for Run now and more."
              className="mb-2 flex-row items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 active:opacity-70"
              onPress={() => {
                openRoutine({ id: routine.id });
              }}
              onLongPress={() => {
                actionsOn(routine);
              }}
            >
              <View className="flex-1 gap-0.5">
                <Text className="text-16 text-card-foreground" numberOfLines={1}>
                  {routine.name}
                </Text>
                <Text className="text-13 text-muted-foreground">
                  {routineSentence(routine, nowMs, deviceTimeZone())}
                </Text>
              </View>
              <Switch
                accessibilityLabel={`Run ${routine.name}`}
                value={!paused}
                disabled={writes.switching !== null}
                onValueChange={(on) => {
                  writes.setPaused(routine, !on);
                }}
              />
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
};

export default RoutinesScreen;
