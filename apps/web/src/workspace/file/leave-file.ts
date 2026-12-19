import { HOLDS_ANSWER_MS } from "@repo/client/note-bodies";
import { deferred } from "@repo/contract/deferred";
import type { OpenNote } from "@repo/editor/file/file-editor";
import type { ConfirmOptions } from "@repo/ui/lib/confirm";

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
    body: "Some of what you typed hasn't saved to your workspace yet. It stays on this device and saves the next time you open this note here.",
    cancelLabel: "Stay",
    confirmLabel: "Leave",
    title: "Leave before it saves?",
  });
};
