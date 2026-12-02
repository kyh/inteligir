export type Theme = "system" | "light" | "dark";

export const parseTheme = (value: string | null | undefined) => {
  if (value === "system" || value === "light" || value === "dark") {
    return value;
  }

  return null;
};
