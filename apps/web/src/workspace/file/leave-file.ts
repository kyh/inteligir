import { HOLDS_ANSWER_MS } from "@repo/client/note-bodies";
import { deferred } from "@repo/contract/deferred";
import type { OpenNote } from "@repo/editor/file/file-editor";
import type { ConfirmOptions } from "@repo/ui/lib/confirm";

import type { TabSession } from "../cloud/workspace-context.tsx";

const holdsInTime = async (note: Pick<OpenNote, "holds">) => {
  const late = deferred<false>();

  const timer = setTimeout(() => {
    late.resolve(false);
  }, HOLDS_ANSWER_MS);

  try {
    return await Promise.race([note.holds(), late.promise]);
  } finally {
    clearTimeout(timer);
  }
};

export const leaveFile = async (
  note: Pick<OpenNote, "holds"> | null,
  ask: (options: ConfirmOptions) => Promise<boolean>,
) => {
  if (note === null || (await holdsInTime(note))) {
    return true;
  }

  return await ask({
    body: "Some of what you typed hasn't saved yet. Leave now and it's lost.",
    cancelLabel: "Stay",
    confirmLabel: "Leave anyway",
    destructive: true,
    title: "Leave without saving?",
  });
};

export const unloadAsks = (note: Pick<OpenNote, "unloadLoses"> | null, session: TabSession) =>
  session.kind === "live" && note !== null && note.unloadLoses();
