import { deviceTimeZone } from "@repo/client/agent-send";
import {
  BLANK_ROUTINE,
  routineDraftOf,
  routineReady,
  WHEN_KINDS,
  whenOf,
} from "@repo/client/routine-draft";
import type { RoutineDraft } from "@repo/client/routine-draft";
import { ROUTINE_PRESETS } from "@repo/client/routine-presets";
import type { RoutinePreset } from "@repo/client/routine-presets";
import { clockLabel, DAY_NAMES } from "@repo/client/routine-sentence";
import { UNREACHABLE } from "@repo/contract/rpc/call-outcome";
import {
  ROUTINE_EVERY_HOURS_MAX,
  ROUTINE_INSTRUCTION_MAX,
  ROUTINE_NAME_MAX,
} from "@repo/contract/workspace/routines";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { firstParam, NEW_ROUTINE } from "#/lib/routes.ts";
import { screenStyle, useTheme } from "#/lib/theme.ts";
import { useWorkspace } from "#/runtime/workspace-hooks.ts";
import { online } from "#/ui/needs-connection.ts";
import { FIELD_CLASS, pick, PickRow } from "#/ui/pick-row.tsx";
import { saidRefusal } from "#/ui/said-refusal.ts";

const HOURS = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, "0"));

const MINUTES = Array.from({ length: 12 }, (_, step) => String(step * 5).padStart(2, "0"));

const DayChips = ({
  days,
  onChange,
}: {
  days: readonly string[];
  onChange: (days: readonly string[]) => void;
}) => (
  <View className="flex-row flex-wrap gap-2">
    {DAY_NAMES.map((day, index) => {
      const value = String(index);
      const on = days.includes(value);

      return (
        <Pressable
          key={day}
          accessibilityLabel={day}
          accessibilityRole="button"
          accessibilityState={{ selected: on }}
          className={`rounded-full border px-3 py-1 active:opacity-70 ${on ? "border-primary bg-primary" : "border-border bg-card"}`}
          onPress={() => {
            onChange(on ? days.filter((held) => held !== value) : [...days, value]);
          }}
        >
          <Text className={`text-14 ${on ? "text-primary-foreground" : "text-foreground"}`}>
            {day.slice(0, 3)}
          </Text>
        </Pressable>
      );
    })}
  </View>
);

const WhenFields = ({
  draft,
  onChange,
}: {
  draft: RoutineDraft;
  onChange: (next: Partial<RoutineDraft>) => void;
}) => {
  const [hour = "09", minute = "00"] = draft.time.split(":");

  if (draft.kind === "every") {
    return (
      <View className="flex-row items-center gap-3">
        <Text className="text-16 text-foreground">Every</Text>
        <TextInput
          accessibilityLabel="Hours between runs"
          className={`${FIELD_CLASS} grow basis-0`}
          defaultValue={String(draft.hours)}
          inputMode="numeric"
          maxLength={3}
          onChangeText={(typed) => {
            const hours = Math.round(Number(typed));
            onChange({ hours: Math.min(ROUTINE_EVERY_HOURS_MAX, Math.max(1, hours || 1)) });
          }}
        />
        <Text className="text-16 text-foreground">hours</Text>
      </View>
    );
  }

  return (
    <>
      <DayChips
        days={draft.days}
        onChange={(days) => {
          onChange({ days });
        }}
      />
      <PickRow
        label="At"
        shown={clockLabel(draft.time)}
        onPress={() => {
          pick(
            "What time?",
            HOURS.map((value) => ({ label: clockLabel(`${value}:${minute}`), value })),
            (value) => {
              onChange({ time: `${value}:${minute}` });
            },
          );
        }}
      />
      <PickRow
        label="Minutes past"
        shown={minute}
        onPress={() => {
          pick(
            "How many minutes past the hour?",
            MINUTES.map((value) => ({ label: value, value })),
            (value) => {
              onChange({ time: `${hour}:${value}` });
            },
          );
        }}
      />
    </>
  );
};

const Editor = ({ id, from }: { id: string | null; from: RoutinePreset }) => {
  const { newId, queries } = useWorkspace();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<RoutineDraft>(() => routineDraftOf(from, id ?? newId()));

  const change = (next: Partial<RoutineDraft>) => {
    setDraft((held) => ({ ...held, ...next }));
  };

  const save = useMutation(
    queries.workspace.routines.save.mutationOptions({
      onError: saidRefusal("Couldn't save it"),
      onSettled: async () => {
        await queryClient.invalidateQueries({ queryKey: queries.workspace.routines.key() });
      },
      onSuccess: () => {
        router.back();
      },
    }),
  );

  return (
    <ScrollView
      contentContainerClassName="gap-3 px-4 pt-3 pb-12"
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          accessibilityLabel="Save routine"
          disabled={!routineReady(draft) || save.isPending}
          onPress={() => {
            if (online()) {
              save.mutate({
                id: draft.id,
                instruction: draft.instruction,
                name: draft.name,
                opId: newId(),
                timeZone: deviceTimeZone(),
                when: whenOf(draft),
              });
            }
          }}
        >
          Save
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      <TextInput
        accessibilityLabel="Name"
        className={FIELD_CLASS}
        placeholder="Weekly recap"
        maxLength={ROUTINE_NAME_MAX}
        defaultValue={draft.name}
        onChangeText={(name) => {
          change({ name });
        }}
      />
      <TextInput
        accessibilityLabel="What the agent does"
        className={`${FIELD_CLASS} min-h-36`}
        placeholder="What the agent does. Write it as you would to a person."
        multiline
        textAlignVertical="top"
        maxLength={ROUTINE_INSTRUCTION_MAX}
        defaultValue={draft.instruction}
        onChangeText={(instruction) => {
          change({ instruction });
        }}
      />
      <Text className="mt-3 text-13 text-muted-foreground uppercase">When</Text>
      <PickRow
        label="Runs"
        shown={WHEN_KINDS.find(({ value }) => value === draft.kind)?.label ?? ""}
        onPress={() => {
          pick("When it runs", WHEN_KINDS, (kind) => {
            change({ kind });
          });
        }}
      />
      <WhenFields draft={draft} onChange={change} />
      <Text className="mt-3 text-13 text-muted-foreground">
        The agent runs it on its own, each run a conversation you can read and undo.
      </Text>
    </ScrollView>
  );
};

const RoutineScreen = () => {
  const theme = useTheme();
  const { queries } = useWorkspace();
  const params = useLocalSearchParams<{ id: string; preset?: string }>();
  const id = firstParam(params.id) ?? NEW_ROUTINE;
  const presetName = firstParam(params.preset);
  const routines = useQuery(queries.workspace.routines.list.queryOptions());
  const making = id === NEW_ROUTINE;
  const missing = routines.isError ? UNREACHABLE : "Loading the routine…";

  const from = making
    ? (ROUTINE_PRESETS.find(({ name }) => name === presetName) ?? BLANK_ROUTINE)
    : routines.data?.routines.find((routine) => routine.id === id);

  return (
    <SafeAreaView style={screenStyle(theme)} edges={["left", "right"]}>
      <Stack.Screen options={{ title: making ? "New routine" : "Edit routine" }} />
      {from === undefined ? (
        <Text className="px-6 py-24 text-center text-16 text-muted-foreground">
          {routines.data === undefined ? missing : "This routine was deleted."}
        </Text>
      ) : (
        <Editor key={id} id={making ? null : id} from={from} />
      )}
    </SafeAreaView>
  );
};

export default RoutineScreen;
