import { KEYS, createTSlatePlugin } from "./@platejs/basic-nodes+[...].mjs";
const BaseTogglePlugin = createTSlatePlugin({
	key: KEYS.toggle,
	node: { isElement: true },
	options: { openIds: /* @__PURE__ */ new Set() }
}).extendSelectors(({ getOptions }) => ({
	isOpen: (toggleId) => getOptions().openIds.has(toggleId),
	someClosed: (toggleIds) => {
		const { openIds } = getOptions();
		return toggleIds.some((id) => !openIds.has(id));
	}
})).extendApi(({ setOptions }) => ({ toggleIds: (ids, force = null) => {
	setOptions((draft) => {
		ids.forEach((id) => {
			const isCurrentlyOpen = draft.openIds.has(id);
			if (force === null ? !isCurrentlyOpen : force) draft.openIds.add(id);
			else draft.openIds.delete(id);
		});
	});
} }));
export { BaseTogglePlugin };
