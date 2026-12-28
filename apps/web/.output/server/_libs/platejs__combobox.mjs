const withTriggerCombobox = ({ editor, getOptions, tf: { insertText }, type }) => {
	const matchesTrigger = (text) => {
		const { trigger } = getOptions();
		if (trigger instanceof RegExp) return trigger.test(text);
		if (Array.isArray(trigger)) return trigger.includes(text);
		return text === trigger;
	};
	return { transforms: { insertText(text, options) {
		const { createComboboxInput, triggerPreviousCharPattern, triggerQuery } = getOptions();
		if (options?.at || !editor.selection || !matchesTrigger(text) || triggerQuery && !triggerQuery(editor)) return insertText(text, options);
		const previousChar = editor.api.string(editor.api.range("before", editor.selection));
		if (triggerPreviousCharPattern?.test(previousChar)) {
			const inputNode = createComboboxInput ? createComboboxInput(text) : {
				children: [{ text: "" }],
				type
			};
			if (editor.meta.userId) inputNode.userId = editor.meta.userId;
			return editor.tf.insertNodes(inputNode, options);
		}
		return insertText(text, options);
	} } };
};
export { withTriggerCombobox };
