import { createContext, useContext, useEffect, useSyncExternalStore } from "react";

const PREFERS_DARK = "(prefers-color-scheme: dark)";

const subscribe = (listener: () => void) => {
  const query = window.matchMedia(PREFERS_DARK);
  query.addEventListener("change", listener);

  return () => {
    query.removeEventListener("change", listener);
  };
};

const ThemeContext = createContext<"dark" | "light" | null>(null);

/** Keeps the page as dark or light as the device is. */
export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const dark = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(PREFERS_DARK).matches,
    () => false,
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  return <ThemeContext value={dark ? "dark" : "light"}>{children}</ThemeContext>;
};

export const useTheme = () => {
  const theme = useContext(ThemeContext);

  if (theme === null) {
    throw new Error("useTheme must be used within a <ThemeProvider>");
  }

  return theme;
};
