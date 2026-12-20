import { YjsEditor, withYHistory, withYjs } from "@slate-yjs/core";
import { createTSlatePlugin } from "platejs";
import type { PluginConfig, SlateEditor } from "platejs";
import type { XmlText } from "yjs";

/**
 * Binds the editor to a note's shared document: every change is a Yjs change, and undo walks the
 * document's own history, so it never undoes another device's typing.
 */
type SlateCore = Parameters<typeof withYjs>[0];

interface SharedUndo {
  readonly redo: () => void;
  readonly undo: () => void;
}

// Plate's editor is slate's own object under Plate's types; this says so without a cast.
const isSlateCore = (editor: SlateEditor): editor is SlateEditor & SlateCore =>
  typeof editor.apply === "function" && typeof editor.onChange === "function";

const SHARED_UNDO = new WeakMap<object, SharedUndo>();

// Plate extends the editor plugin by plugin, highest priority first, each wrapping the last, so the
// first sits nearest the bare editor. The document binds there, under every other plugin: they
// rewrite operations on their way down (a split block takes a new id), and the document must take
// them as rewritten, or it would hold what the screen does not. Plate's own plugins sit at 100,
// and the root that holds them at 10,000.
const UNDER_EVERY_PLUGIN = 20_000;
const OVER_EVERY_PLUGIN = 0;

type SharedBodyConfig = PluginConfig<"sharedBody", { root: XmlText | null }>;

const SharedBodyPlugin = createTSlatePlugin<SharedBodyConfig>({
  extendEditor: ({ editor, getOptions }) => {
    const { root } = getOptions();

    if (root === null || !isSlateCore(editor)) {
      return editor;
    }

    const shared = withYHistory(withYjs(editor, root, { autoConnect: false }));
    SHARED_UNDO.set(shared, { redo: shared.redo, undo: shared.undo });

    return shared;
  },
  key: "sharedBody",
  options: { root: null },
  priority: UNDER_EVERY_PLUGIN,
});

// Plate's own history wraps undo on top of the document's, and would undo what came from elsewhere.
const SharedUndoPlugin = createTSlatePlugin({
  extendEditor: ({ editor }) => {
    const shared = SHARED_UNDO.get(editor);

    if (shared !== undefined) {
      editor.undo = shared.undo;
      editor.redo = shared.redo;
    }

    return editor;
  },
  key: "sharedUndo",
  priority: OVER_EVERY_PLUGIN,
});

export const sharedBodyKit = (root: XmlText) => [
  SharedBodyPlugin.configure({ options: { root } }),
  SharedUndoPlugin,
];

/** Draws the document and follows it from now on; the returned call lets it go. */
export const joinSharedBody = (editor: SlateEditor) => {
  if (!YjsEditor.isYjsEditor(editor)) {
    return () => null;
  }

  YjsEditor.connect(editor);
  editor.tf.init({ shouldNormalizeEditor: false, value: null });

  return () => {
    YjsEditor.disconnect(editor);
  };
};
