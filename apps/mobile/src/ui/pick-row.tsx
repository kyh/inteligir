import { ActionSheetIOS, Pressable, Text } from "react-native";

export const FIELD_CLASS =
  "rounded-lg border border-input bg-card px-4 py-3 text-16 text-foreground placeholder:text-muted-foreground";

export interface Choice<T> {
  readonly label: string;
  readonly value: T;
}

export const pick = <T,>(
  title: string,
  choices: readonly Choice<T>[],
  onPick: (value: T) => void,
) => {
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

export const PickRow = ({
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
