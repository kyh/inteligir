import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { KIND_LABELS } from "@repo/client/library-labels";
import type { LibraryItemFields } from "@repo/contract/library/library-item";
import { SPACE } from "#/lib/theme.ts";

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

const rowsOf = (fields: LibraryItemFields, folders: readonly InfoFolder[]) =>
  [
    { label: "Address", value: fields.url },
    { label: "Site", value: fields.site },
    { label: "Saved", value: new Date(fields.savedAt).toLocaleString() },
    { label: "Kind", value: KIND_LABELS[fields.kind] },
    { label: "Folder", value: folderPath(folders, fields.parentId) },
    {
      label: "Tags",
      value: fields.tags.length === 0 ? null : fields.tags.map((tag) => `#${tag}`).join(" "),
    },
  ].flatMap((row) => (row.value === null ? [] : [{ label: row.label, value: row.value }]));

export const ItemInfoSheet = ({
  fields,
  folders,
  onClose,
  visible,
}: {
  fields: LibraryItemFields;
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
            <Text className="text-12 font-semibold tracking-[0.5px] uppercase text-muted-foreground">
              {row.label}
            </Text>
            <Text selectable className="text-16 text-foreground">
              {row.value}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  </Modal>
);
