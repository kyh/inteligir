import {
  BLANK_AUTOMATION,
  automationDraftOf,
  automationOfDraft,
  draftReady,
  shownValueText,
  valueFromText,
} from "@repo/client/automations";
import type { AutomationDraft } from "@repo/client/automations";
import { folderPaths } from "@repo/client/folder-paths";
import { UNREACHABLE } from "@repo/contract/rpc/call-outcome";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import type { JsonValue } from "@repo/contract/workspace/canonical-json";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActionSheetIOS, Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { NEW_AUTOMATION, firstParam } from "#/lib/routes.ts";
import { screenStyle, useTheme } from "#/lib/theme.ts";
import { useWorkspace } from "#/runtime/workspace-hooks.ts";

const FIELD_CLASS =
  "rounded-lg border border-input bg-card px-4 py-3 text-16 text-foreground placeholder:text-muted-foreground";

interface Choice<T> {
  readonly label: string;
  readonly value: T;
}

const pick = <T,>(title: string, choices: readonly Choice<T>[], onPick: (value: T) => void) => {
  ActionSheetIOS.showActionSheetWithOptions(
    { cancelButtonIndex: 0, options: ["Cancel", ...choices.map(({ label }) => label)], title },
    (index) => {
      const chosen = choices[index - 1];

      if (chosen !== undefined) {
        onPick(chosen.value);
      }
    },
  );
};

const PickRow = ({
  label,
  shown,
  onPress,
}: {
  label: string;
  shown: string;
  onPress: () => void;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={`${label}: ${shown}`}
    className="flex-row items-center justify-between rounded-lg border border-input bg-card px-4 py-3 active:opacity-70"
    onPress={onPress}
  >
    <Text className="text-16 text-muted-foreground">{label}</Text>
    <Text className="shrink text-16 text-foreground" numberOfLines={1}>
      {shown}
    </Text>
  </Pressable>
);

const valueChoices = (def: PropertyDef | undefined, empty: string) => {
  const none: Choice<JsonValue | undefined> = { label: empty, value: undefined };

  if (def !== undefined && "options" in def) {
    return [none, ...def.options.map((option) => ({ label: option.name, value: option.name }))];
  }

  if (def?.type === "checkbox") {
    return [none, { label: "Checked", value: true }, { label: "Unchecked", value: false }];
  }

  return null;
};

const ValueRow = ({
  def,
  label,
  empty,
  value,
  onChange,
}: {
  def: PropertyDef | undefined;
  label: string;
  empty: string;
  value: JsonValue | undefined;
  onChange: (next: JsonValue | undefined) => void;
}) => {
  const choices = valueChoices(def, empty);

  if (choices === null) {
    return (
      <TextInput
        accessibilityLabel={label}
        className={FIELD_CLASS}
        placeholder={empty}
        defaultValue={shownValueText(value)}
        onChangeText={(text) => {
          onChange(valueFromText(def, text));
        }}
      />
    );
  }

  const shown = shownValueText(value);

  return (
    <PickRow
      label={label}
      shown={shown === "" ? empty : shown}
      onPress={() => {
        pick(label, choices, onChange);
      }}
    />
  );
};

const Editor = ({ initial, defs }: { initial: AutomationDraft; defs: readonly PropertyDef[] }) => {
  const { newId, queries, reads, refreshFiles } = useWorkspace();
  const containers = useQuery(reads.scopes()).data?.containers ?? [];
  const folders = folderPaths(containers);
  const [draft, setDraft] = useState(initial);
  const defOf = (name: string) => defs.find((def) => def.name === name);

  const folderLabel = (id: string | null, none: string) =>
    folders.find((folder) => folder.id === id)?.label ?? none;

  const properties = defs.map((def) => ({ label: def.name, value: def.name }));

  const folderChoices = (none: string) => [
    { label: none, value: null },
    ...folders.map((folder) => ({ label: folder.label, value: folder.id })),
  ];

  const save = useMutation(
    queries.workspace.automations.save.mutationOptions({
      onError: (error) => {
        Alert.alert("Couldn't save it", refusalText(error, UNREACHABLE));
      },
      onSettled: refreshFiles,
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
          accessibilityLabel="Save automation"
          disabled={!draftReady(draft) || save.isPending}
          onPress={() => {
            save.mutate({ automation: automationOfDraft(draft), opId: newId() });
          }}
        >
          Save
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      <TextInput
        accessibilityLabel="Name"
        className={FIELD_CLASS}
        placeholder="Name"
        maxLength={100}
        defaultValue={draft.name}
        onChangeText={(name) => {
          setDraft((held) => ({ ...held, name }));
        }}
      />
      <Text className="mt-3 text-13 text-muted-foreground uppercase">When</Text>
      <PickRow
        label="Property"
        shown={draft.property === "" ? "Pick one" : draft.property}
        onPress={() => {
          pick("When this property changes", properties, (property) => {
            setDraft((held) => ({ ...held, is: undefined, property }));
          });
        }}
      />
      <ValueRow
        key={`is-${draft.property}`}
        def={defOf(draft.property)}
        label="Becomes"
        empty="Any value"
        value={draft.is}
        onChange={(is) => {
          setDraft((held) => ({ ...held, is }));
        }}
      />
      <PickRow
        label="In"
        shown={folderLabel(draft.folderId, "Anywhere")}
        onPress={() => {
          pick("On files in", folderChoices("Anywhere"), (folderId) => {
            setDraft((held) => ({ ...held, folderId }));
          });
        }}
      />
      <Text className="mt-3 text-13 text-muted-foreground uppercase">Then</Text>
      <PickRow
        label="Set"
        shown={draft.setProperty === "" ? "Nothing" : draft.setProperty}
        onPress={() => {
          pick(
            "Set this property",
            [{ label: "Nothing", value: "" }, ...properties],
            (setProperty) => {
              setDraft((held) => ({ ...held, setProperty, setValue: undefined }));
            },
          );
        }}
      />
      {draft.setProperty === "" ? null : (
        <ValueRow
          key={`set-${draft.setProperty}`}
          def={defOf(draft.setProperty)}
          label="To"
          empty="Clear it"
          value={draft.setValue}
          onChange={(setValue) => {
            setDraft((held) => ({ ...held, setValue }));
          }}
        />
      )}
      <PickRow
        label="Move to"
        shown={folderLabel(draft.moveTo, "Leave it")}
        onPress={() => {
          pick("Move the file to", folderChoices("Leave it"), (moveTo) => {
            setDraft((held) => ({ ...held, moveTo }));
          });
        }}
      />
      <View className="mt-3">
        <Text className="text-13 text-muted-foreground">
          What it writes never sets off another automation. Undo takes its changes back too.
        </Text>
      </View>
    </ScrollView>
  );
};

const AutomationScreen = () => {
  const theme = useTheme();
  const params = useLocalSearchParams<{ id: string }>();
  const id = firstParam(params.id) ?? NEW_AUTOMATION;
  const { reads } = useWorkspace();
  const automations = useQuery(reads.automations());
  const defs = useQuery(reads.properties());
  const held = automations.data?.automations.find((rule) => rule.id === id) ?? null;
  const loaded = automations.data !== undefined && defs.data !== undefined;
  const initial = held === null ? BLANK_AUTOMATION : automationDraftOf(held);

  return (
    <SafeAreaView style={screenStyle(theme)} edges={["left", "right", "bottom"]}>
      <Stack.Screen options={{ title: held === null ? "New automation" : held.name }} />
      {loaded ? (
        <Editor key={id} initial={initial} defs={defs.data.properties} />
      ) : (
        <Text className="px-6 py-24 text-center text-16 text-muted-foreground">
          {automations.isError || defs.isError ? UNREACHABLE : ""}
        </Text>
      )}
    </SafeAreaView>
  );
};

export default AutomationScreen;
