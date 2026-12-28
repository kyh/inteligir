import { withTriggerCombobox } from "./platejs__combobox.mjs";
import { KEYS, createSlatePlugin, createTSlatePlugin } from "./@platejs/basic-nodes+[...].mjs";
const BaseMentionInputPlugin = createSlatePlugin({
	key: KEYS.mentionInput,
	node: {
		isElement: true,
		isInline: true,
		isVoid: true
	}
});
/** Enables support for autocompleting @mentions. */
const BaseMentionPlugin = createTSlatePlugin({
	key: KEYS.mention,
	node: {
		isElement: true,
		isInline: true,
		isMarkableVoid: true,
		isVoid: true
	},
	options: {
		trigger: "@",
		triggerPreviousCharPattern: /^\s?$/,
		createComboboxInput: (trigger) => ({
			children: [{ text: "" }],
			trigger,
			type: KEYS.mentionInput
		})
	},
	plugins: [BaseMentionInputPlugin]
}).extendEditorTransforms(({ editor, type }) => ({ insert: { mention: ({ key, value }) => {
	editor.tf.insertNodes({
		key,
		children: [{ text: "" }],
		type,
		value
	});
} } })).overrideEditor(withTriggerCombobox);
export { BaseMentionPlugin };
