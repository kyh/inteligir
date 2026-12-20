import { createTSlatePlugin } from "platejs";
import type { PluginConfig } from "platejs";

interface OpenFileOptions {
  readonly fileId: string | null;
  readonly onFileKeep: (keep: Promise<void>) => void;
}

// oxlint-disable-next-line no-empty-function -- an editor made for no open note has no leave to hold
const noNoteWaits = () => {};

export const OpenFilePlugin = createTSlatePlugin<PluginConfig<"openFile", OpenFileOptions>>({
  key: "openFile",
  options: { fileId: null, onFileKeep: noNoteWaits },
});
