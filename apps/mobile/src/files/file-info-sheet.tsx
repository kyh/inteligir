import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { KIND_LABELS } from "@repo/client/workspace-labels";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { shownTitle } from "@repo/contract/files/file-name";
import { useQuery } from "@tanstack/react-query";
import { openFile } from "#/lib/routes.ts";
import { SPACE } from "#/lib/theme.ts";
import { useWorkspace } from "#/runtime/workspace-hooks.ts";

export interface InfoFolder {
  readonly id: string;
  readonly title: string;
  readonly parentId: string | null;
}

const folderPath = (folders: readonly InfoFolder[], filedIn: string | null) => {
  if (filedIn === null) {
    return "No folder";
  }

  const names: string[] = [];
  let at = folders.find((folder) => folder.id === filedIn);

  while (at !== undefined && names.length < folders.length) {
    names.unshift(at.title);
    const { parentId } = at;
    at = folders.find((folder) => folder.id === parentId);
  }

  return names.length === 0 ? "A folder not here yet" : names.join(" / ");
};

const rowsOf = (fields: WorkspaceFileFields, folders: readonly InfoFolder[]) =>
  [
    { label: "Address", value: fields.url },
    { label: "Site", value: fields.site },
    { label: "Saved", value: new Date(fields.savedAt).toLocaleString() },
    { label: "Kind", value: KIND_LABELS[fields.kind] },
    { label: "Folder", value: folderPath(folders, fields.parentId) },
  ].flatMap((row) => (row.value === null ? [] : [{ label: row.label, value: row.value }]));

const LABEL_CLASS = "text-12 font-semibold tracking-[0.5px] uppercase text-muted-foreground";

const Related = ({ fileId, onClose }: { fileId: string; onClose: () => void }) => {
  const { reads } = useWorkspace();
  const near = useQuery(reads.related(fileId)).data?.files ?? [];

  if (near.length === 0) {
    return null;
  }

  return (
    <View className="gap-1">
      <Text className={LABEL_CLASS}>Related</Text>
      {near.map((row) => (
        <Pressable
          key={row.id}
          accessibilityRole="button"
          className="py-1 active:opacity-70"
          onPress={() => {
            onClose();
            openFile(row.id);
          }}
        >
          <Text className="text-16 text-foreground">{shownTitle(row.card.title)}</Text>
        </Pressable>
      ))}
    </View>
  );
};

export const FileInfoSheet = ({
  fields,
  fileId,
  folders,
  onClose,
  visible,
}: {
  fields: WorkspaceFileFields;
  fileId: string;
  folders: readonly InfoFolder[];
  onClose: () => void;
  visible: boolean;
}) => (
  <Modal
    visible={visible}
    animationType="slide"
    presentationStyle="pageSheet"
    onRequestClose={onClose}
  >
    <View className="grow basis-0 bg-background">
      <View className="flex-row items-center justify-end px-4 pt-4">
        <Pressable accessibilityRole="button" hitSlop={SPACE.md} onPress={onClose}>
          <Text className="text-16 font-semibold text-foreground">Done</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerClassName="gap-4 px-4 pt-6 pb-12">
        {rowsOf(fields, folders).map((row) => (
          <View key={row.label} className="gap-1">
            <Text className={LABEL_CLASS}>{row.label}</Text>
            <Text selectable className="text-16 text-foreground">
              {row.value}
            </Text>
          </View>
        ))}
        {visible ? <Related fileId={fileId} onClose={onClose} /> : null}
      </ScrollView>
    </View>
  </Modal>
);
