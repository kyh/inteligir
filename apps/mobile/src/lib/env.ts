const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** The cloud a build calls, or undefined when unset or blank. Expo inlines it. */
export const cloudUrlSetting = () => text(process.env.EXPO_PUBLIC_CLOUD_URL);
