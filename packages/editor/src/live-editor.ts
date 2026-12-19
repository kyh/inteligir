import type { SlateEditor } from "platejs";

const editors = new Map<string, SlateEditor>();
const waiting = new Map<string, Set<(editor: SlateEditor) => void>>();

export const registerLiveEditor = (fileId: string, editor: SlateEditor) => {
  editors.set(fileId, editor);

  for (const run of waiting.get(fileId) ?? []) {
    run(editor);
  }

  waiting.delete(fileId);

  return (() => {
    if (editors.get(fileId) === editor) {
      editors.delete(fileId);
    }
  }) satisfies () => void;
};

export const getLiveEditor = (fileId: string) => editors.get(fileId) ?? null;

export const onLiveEditor = (fileId: string, run: (editor: SlateEditor) => void) => {
  const editor = editors.get(fileId);

  if (editor !== undefined) {
    run(editor);

    return () => null;
  }

  const runs = waiting.get(fileId) ?? new Set();
  runs.add(run);
  waiting.set(fileId, runs);

  return (() => {
    runs.delete(run);

    if (runs.size === 0 && waiting.get(fileId) === runs) {
      waiting.delete(fileId);
    }
  }) satisfies () => void;
};
