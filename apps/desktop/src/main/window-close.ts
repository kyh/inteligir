type CloseVerdict = "hide" | "close";

type UnloadVerdict = "leave" | "stay";

/**
 * What closing the window does: on a Mac it hides, so the tab keeps its state, until a quit is
 * asked; on Windows, with no dock to bring it back, it closes, and the app quits with it.
 */
export const closeVerdict = (platform: NodeJS.Platform, quitting: boolean) =>
  platform === "darwin" && !quitting
    ? ("hide" satisfies CloseVerdict)
    : ("close" satisfies CloseVerdict);

/**
 * The box a browser shows when the page would keep its unload (typing not yet saved, an import or
 * export running), which Electron leaves to the app: without it a quit or a reload does nothing.
 */
export const UNLOAD_BOX = {
  buttons: ["Leave", "Stay"],
  cancelId: 1,
  defaultId: 0,
  detail: "Changes you made may not be saved.",
  message: "Leave Inteligir?",
  type: "question",
} as const satisfies Electron.MessageBoxSyncOptions;

/** The person's answer to the box: Stay, or a box dismissed, keeps the page. */
export const unloadVerdict = (response: number) =>
  UNLOAD_BOX.buttons[response] === "Leave"
    ? ("leave" satisfies UnloadVerdict)
    : ("stay" satisfies UnloadVerdict);
