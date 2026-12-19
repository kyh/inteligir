import type { PluginConfig } from "platejs";
import { createTPlatePlugin } from "platejs/react";

export const ViewPromptPlugin = createTPlatePlugin<PluginConfig<"viewPrompt", { open: boolean }>>({
  key: "viewPrompt",
  options: { open: false },
});
