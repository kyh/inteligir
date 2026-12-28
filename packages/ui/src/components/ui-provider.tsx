"use client";

import { FluidProvider } from "#/lib/fluid-provider.tsx";
import { untitleduiIcons } from "#/lib/icons-untitledui.tsx";

/** The one place that sets the components' motion, corners, size and icons. Render it once, at the root. */
export const UiProvider = ({ children }: { children: React.ReactNode }) => (
  <FluidProvider icons={untitleduiIcons}>{children}</FluidProvider>
);
