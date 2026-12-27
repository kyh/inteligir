import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

export const SectionTitle = ({ children }: { children: string }) => (
  <Text className="mt-6 mb-2 text-13 text-muted-foreground uppercase">{children}</Text>
);

/** One setting: what it is, how it stands, and what changes it. */
export const SettingRow = ({
  label,
  description,
  children,
}: {
  label: string;
  description?: string | undefined;
  children?: ReactNode;
}) => (
  <View className="mb-2 flex-row items-center gap-3 rounded-lg border border-border bg-card px-4 py-3">
    <View className="flex-1 gap-0.5">
      <Text className="text-16 text-card-foreground">{label}</Text>
      {description === undefined ? null : (
        <Text className="text-13 text-muted-foreground">{description}</Text>
      )}
    </View>
    {children}
  </View>
);

/** A row that opens a screen or asks something. */
export const PressRow = ({
  label,
  description,
  destructive = false,
  disabled = false,
  onPress,
}: {
  label: string;
  description?: string | undefined;
  destructive?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) => (
  <Pressable
    accessibilityRole="button"
    className="mb-2 gap-0.5 rounded-lg border border-border bg-card px-4 py-3 active:opacity-70"
    disabled={disabled}
    onPress={onPress}
  >
    <Text className={`text-16 ${destructive ? "text-destructive" : "text-card-foreground"}`}>
      {label}
    </Text>
    {description === undefined ? null : (
      <Text className="text-13 text-muted-foreground">{description}</Text>
    )}
  </Pressable>
);
