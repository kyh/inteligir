import { KEYS, PathApi, PointApi, TextApi, createTSlatePlugin, isUrl, sanitizeUrl } from "./@platejs/basic-nodes+[...].mjs";
const getLinkAttributes = (editor, link) => {
	const { allowedSchemes, dangerouslySkipSanitization, defaultLinkAttributes } = editor.getOptions({ key: KEYS.link });
	const attributes = { ...defaultLinkAttributes };
	const href = dangerouslySkipSanitization ? link.url : sanitizeUrl(link.url, { allowedSchemes }) || void 0;
	if (href !== void 0) attributes.href = href;
	if ("target" in link && link.target !== void 0) attributes.target = link.target;
	return attributes;
};
const WHITESPACE_PATTERN = /\s/;
const validateUrl = (editor, url) => {
	const { allowedSchemes, dangerouslySkipSanitization, isUrl: isUrl$1 } = editor.getOptions(BaseLinkPlugin);
	const customIsUrl = isUrl$1 && isUrl$1 !== isUrl ? isUrl$1 : void 0;
	if ((url.startsWith("/") || url.startsWith("#")) && WHITESPACE_PATTERN.test(url)) return false;
	if (url.startsWith("/") && !url.startsWith("//")) return customIsUrl ? customIsUrl(url) : true;
	if (url.startsWith("#")) return customIsUrl ? customIsUrl(url) : true;
	if (isUrl$1 && !isUrl$1(url)) return false;
	if (!dangerouslySkipSanitization && !sanitizeUrl(url, {
		allowedSchemes,
		permitInvalid: true
	})) return false;
	return true;
};
/**
* Insert space after a url to wrap a link. Lookup from the block start to the
* cursor to check if there is an url. If not found, lookup before the cursor
* for a space character to check the url.
*
* On insert data: Paste a string inside a link element will edit its children
* text but not its url.
*/
const withLink = ({ editor, tf: { normalizeNode }, type }) => {
	return { transforms: { normalizeNode([node, path]) {
		if (node.type === type) {
			const focus = editor.selection?.focus;
			const focusEntry = focus ? editor.api.node(focus.path) : void 0;
			const focusIsValid = !!focusEntry && (!TextApi.isText(focusEntry[0]) || (focus?.offset ?? 0) <= focusEntry[0].text.length);
			const endPoint = editor.api.end(path);
			if (focus && editor.api.isCollapsed() && focusIsValid && endPoint && PointApi.equals(focus, endPoint)) {
				if (!editor.api.start(path, { next: true })) {
					const nextPath = PathApi.next(path);
					editor.tf.insertNodes({ text: "" }, { at: nextPath });
					editor.tf.select(nextPath);
				}
			}
		}
		normalizeNode([node, path]);
	} } };
};
/** Enables support for hyperlinks. */
const BaseLinkPlugin = createTSlatePlugin({
	key: KEYS.link,
	node: {
		dangerouslyAllowAttributes: ["target"],
		isElement: true,
		isInline: true,
		props: ({ editor, element }) => getLinkAttributes(editor, element)
	},
	options: {
		allowedSchemes: [
			"http",
			"https",
			"mailto",
			"tel"
		],
		dangerouslySkipSanitization: false,
		defaultLinkAttributes: {},
		isUrl,
		keepSelectedTextOnPaste: true,
		rangeBeforeOptions: {
			afterMatch: true,
			matchBlockStart: true,
			matchString: " ",
			skipInvalid: true
		}
	},
	parsers: { html: { deserializer: {
		rules: [{ validNodeName: "A" }],
		parse: ({ editor, element, type }) => {
			const url = element.getAttribute("href");
			if (url && validateUrl(editor, url)) return {
				target: element.getAttribute("target") || "_blank",
				type,
				url
			};
		}
	} } },
	rules: {
		normalize: { removeEmpty: true },
		selection: { affinity: "directional" }
	}
}).overrideEditor(withLink);
export { BaseLinkPlugin };
