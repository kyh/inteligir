import electronUpdater from "electron-updater";

import type { UpdateState } from "../shared/bridge.ts";
import { sessionAfter, percentOf, wire } from "./update-session.ts";
import type { Phase, UpdateEvent } from "./update-session.ts";

const messageOf = (cause: unknown) => (cause instanceof Error ? cause.message : String(cause));

/**
 * The update flow the page drives, one phase moved by one pure step (`update-session.ts`). Nothing
 * moves without the person: the page checks when it loads, and the download and the restart each
 * wait for a click. `installing` hears when the phase enters and leaves installing, so the quit
 * flag is set before `quitAndInstall` (whose `before-quit` comes late) and let go when the install
 * fails or the page keeps the window.
 */
export const createUpdater = (
  enabled: boolean,
  announce: (state: UpdateState) => void,
  installing: (quitting: boolean) => void,
) => {
  const { autoUpdater } = electronUpdater;
  let phase: Phase = { kind: "idle" };

  const step = (event: UpdateEvent) => {
    const was = phase;
    const before = wire(was);
    const next = sessionAfter(was, event);
    ({ phase } = next);
    const after = wire(phase);

    if ((was.kind === "installing") !== (phase.kind === "installing")) {
      installing(phase.kind === "installing");
    }

    if (JSON.stringify(after) !== JSON.stringify(before)) {
      announce(after);
    }

    return { state: after, work: next.work };
  };

  if (enabled) {
    autoUpdater.autoDownload = false;
    autoUpdater.on("download-progress", (progress) => {
      step({ kind: "progress", percent: percentOf(progress.percent) });
    });
    autoUpdater.on("error", (error) => {
      step({ kind: "install-failed", message: error.message });
    });
  }

  const check = async () => {
    if (!enabled) {
      return { status: "idle" } satisfies UpdateState;
    }

    const { state, work } = step({ kind: "check-asked" });

    if (work !== "check") {
      return state;
    }

    try {
      const result = await autoUpdater.checkForUpdates();
      const found = result?.isUpdateAvailable === true ? result.updateInfo.version : null;

      return step({ found, kind: "checked" }).state;
    } catch (error: unknown) {
      return step({ kind: "check-ended-badly", message: messageOf(error) }).state;
    }
  };

  const download = async () => {
    const { state, work } = step({ kind: "download-asked" });

    if (work !== "download") {
      return state;
    }

    try {
      await autoUpdater.downloadUpdate();

      return step({ kind: "download-ended", message: null }).state;
    } catch (error: unknown) {
      return step({ kind: "download-ended", message: messageOf(error) }).state;
    }
  };

  const install = () => {
    const { state, work } = step({ kind: "install-asked" });

    if (work === "install") {
      setImmediate(() => {
        try {
          autoUpdater.quitAndInstall();
        } catch (error: unknown) {
          step({ kind: "install-failed", message: messageOf(error) });
        }
      });
    }

    return state;
  };

  const stayed = () => {
    step({ kind: "install-stayed" });
  };

  return { check, download, install, stayed };
};
