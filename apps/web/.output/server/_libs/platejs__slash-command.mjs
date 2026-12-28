import { withTriggerCombobox } from "./platejs__combobox.mjs";
import { KEYS, createSlatePlugin, createTSlatePlugin } from "./@platejs/basic-nodes+[...].mjs";
const BaseSlashInputPlugin = createSlatePlugin({
	key: KEYS.slashInput,
	editOnly: true,
	node: {
		isElement: true,
		isInline: true,
		isVoid: true
	}
});
createTSlatePlugin({
	key: KEYS.slashCommand,
	editOnly: true,
	options: {
		trigger: "/",
		triggerPreviousCharPattern: /^\s?$/,
		createComboboxInput: () => ({
			children: [{ text: "" }],
			type: KEYS.slashInput
		})
	},
	plugins: [BaseSlashInputPlugin]
}).overrideEditor(withTriggerCombobox);
export { BaseSlashInputPlugin };
