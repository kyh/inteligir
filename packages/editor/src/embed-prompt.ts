import type { PluginConfig } from "platejs";
import { createTPlatePlugin } from "platejs/react";

export const EmbedPromptPlugin = createTPlatePlugin<PluginConfig<"embedPrompt", { open: boolean }>>(
  {
    key: "embedPrompt",
    options: { open: false },
  },
);
