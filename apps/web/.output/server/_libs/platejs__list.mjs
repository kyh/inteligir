import { KEYS, NodeApi, PathApi, createRuleFactory, createTSlatePlugin, getInjectMatch, isDefined, isHtmlBlockElement, postCleanHtml, traverseHtmlElements } from "./@platejs/basic-nodes+[...].mjs";
import { setIndent } from "./platejs__indent.mjs";
/** Unset listStyle, listStart if KEYS.indent is not defined. */
const normalizeListNotIndented = (editor, [node, path]) => {
	if (!isDefined(node[KEYS.indent]) && (node[KEYS.listType] || node[KEYS.listStart])) {
		editor.tf.unsetNodes([KEYS.listType, KEYS.listStart], { at: path });
		return true;
	}
};
const getHeadingType = (editor, headingKey) => {
	const getType = editor.getType;
	return typeof getType === "function" ? getType.call(editor, headingKey) : headingKey;
};
const isHeadingListNode = (editor, node) => {
	const type = node.type;
	return typeof type === "string" && KEYS.heading.some((headingKey) => type === getHeadingType(editor, headingKey));
};
const isSameListSequence = (editor, siblingNode, currentNode) => siblingNode[KEYS.listType] === currentNode[KEYS.listType] && isHeadingListNode(editor, siblingNode) === isHeadingListNode(editor, currentNode);
const isListSequenceBoundary = (editor, siblingNode, currentNode) => {
	const siblingListType = siblingNode[KEYS.listType];
	return siblingNode[KEYS.indent] === currentNode[KEYS.indent] && siblingListType != null && siblingListType === currentNode[KEYS.listType] && isHeadingListNode(editor, siblingNode) !== isHeadingListNode(editor, currentNode);
};
const getListSequenceSiblingOptions = (editor, options) => {
	const { breakQuery, query, ...rest } = options ?? {};
	return {
		...rest,
		breakQuery: (siblingNode, currentNode) => isListSequenceBoundary(editor, siblingNode, currentNode) || !!breakQuery?.(siblingNode, currentNode),
		query: (siblingNode, currentNode) => isSameListSequence(editor, siblingNode, currentNode) && (query ? !!query(siblingNode, currentNode) : true)
	};
};
/**
* Get the next sibling indent list node. Default query: the sibling node should
* have the same listStyleType.
*/
const getSiblingList = (_editor, [node, path], { breakOnEqIndentNeqListStyleType = true, breakOnListRestart = false, breakOnLowerIndent = true, breakQuery, eqIndent = true, getNextEntry, getPreviousEntry, query }) => {
	if (!getPreviousEntry && !getNextEntry) return;
	const getSiblingEntry = getNextEntry ?? getPreviousEntry;
	let nextEntry = getSiblingEntry([node, path]);
	while (true) {
		if (!nextEntry) return;
		const [nextNode, nextPath] = nextEntry;
		const indent = node[KEYS.indent];
		const nextIndent = nextNode[KEYS.indent];
		if (breakQuery?.(nextNode, node)) return;
		if (!isDefined(nextIndent)) return;
		if (breakOnListRestart) {
			if (getPreviousEntry && node[KEYS.listRestart]) return;
			if (getNextEntry && nextNode[KEYS.listRestart]) return;
		}
		if (breakOnLowerIndent && nextIndent < indent) return;
		if (breakOnEqIndentNeqListStyleType && nextIndent === indent && nextNode[KEYS.listType] !== node[KEYS.listType]) return;
		let valid = !query || query(nextNode, node);
		if (valid) {
			valid = !eqIndent || nextIndent === indent;
			if (valid) return [nextNode, nextPath];
		}
		nextEntry = getSiblingEntry(nextEntry);
	}
};
/** Get the previous indent list node. */
const getPreviousList = (editor, entry, options) => getSiblingList(editor, entry, {
	getPreviousEntry: ([, currPath]) => {
		const prevPath = PathApi.previous(currPath);
		if (!prevPath) return;
		const prevNode = NodeApi.get(editor, prevPath);
		if (!prevNode) return;
		return [prevNode, prevPath];
	},
	...options,
	getNextEntry: void 0
});
const ListStyleType = {
	ArabicIndic: "arabic-indic",
	Armenian: "armenian",
	Bengali: "bengali",
	Cambodian: "cambodian",
	Circle: "circle",
	CjkDecimal: "cjk-decimal",
	CjkEarthlyBranch: "cjk-earthly-branch",
	CjkHeavenlyStem: "cjk-heavenly-stem",
	Decimal: "decimal",
	DecimalLeadingZero: "decimal-leading-zero",
	Devanagari: "devanagari",
	Disc: "disc",
	DisclosureClosed: "disclosure-closed",
	DisclosureOpen: "disclosure-open",
	EthiopicNumeric: "ethiopic-numeric",
	Georgian: "georgian",
	Gujarati: "gujarati",
	Gurmukhi: "gurmukhi",
	Hebrew: "hebrew",
	Hiragana: "hiragana",
	HiraganaIroha: "hiragana-iroha",
	Inherit: "inherit",
	Initial: "initial",
	JapaneseFormal: "japanese-formal",
	JapaneseInformal: "japanese-informal",
	Kannada: "kannada",
	Katakana: "katakana",
	KatakanaIroha: "katakana-iroha",
	Khmer: "khmer",
	KoreanHangulFormal: "korean-hangul-formal",
	KoreanHanjaFormal: "korean-hanja-formal",
	KoreanHanjaInformal: "korean-hanja-informal",
	Lao: "lao",
	LowerAlpha: "lower-alpha",
	LowerArmenian: "lower-armenian",
	LowerGreek: "lower-greek",
	LowerLatin: "lower-latin",
	LowerRoman: "lower-roman",
	Malayalam: "malayalam",
	Mongolian: "mongolian",
	Myanmar: "myanmar",
	None: "none",
	Oriya: "oriya",
	Persian: "persian",
	SimpChineseFormal: "simp-chinese-formal",
	SimpChineseInformal: "simp-chinese-informal",
	Square: "square",
	Tamil: "tamil",
	Telugu: "telugu",
	Thai: "thai",
	Tibetan: "tibetan",
	TradChineseFormal: "trad-chinese-formal",
	TradChineseInformal: "trad-chinese-informal",
	UpperAlpha: "upper-alpha",
	UpperArmenian: "upper-armenian",
	UpperLatin: "upper-latin",
	UpperRoman: "upper-roman"
};
const ULIST_STYLE_TYPES = [
	ListStyleType.Disc,
	ListStyleType.Circle,
	ListStyleType.Square,
	ListStyleType.DisclosureOpen,
	ListStyleType.DisclosureClosed
];
const getListExpectedListStart = (entry, prevEntry) => {
	const [node] = entry;
	const [prevNode] = prevEntry ?? [null];
	const restart = node[KEYS.listRestart] ?? null;
	const restartPolite = node[KEYS.listRestartPolite] ?? null;
	if (restart) return restart;
	if (restartPolite && !prevNode) return restartPolite;
	if (prevNode) return (prevNode[KEYS.listStart] ?? 1) + 1;
	return 1;
};
const normalizeListStart = (editor, entry, options) => editor.tf.withoutNormalizing(() => {
	const [node, path] = entry;
	const listStyleType = node[KEYS.listType];
	const listStart = node[KEYS.listStart];
	if (!listStyleType) return;
	if (ULIST_STYLE_TYPES.includes(listStyleType)) {
		if (isDefined(listStart)) {
			editor.tf.unsetNodes(KEYS.listStart, { at: path });
			return true;
		}
		return;
	}
	const expectedListStart = getListExpectedListStart(entry, getPreviousList(editor, entry, getListSequenceSiblingOptions(editor, {
		breakOnEqIndentNeqListStyleType: false,
		...options
	})));
	if (isDefined(listStart) && expectedListStart === 1) {
		editor.tf.unsetNodes(KEYS.listStart, { at: path });
		return true;
	}
	if (listStart !== expectedListStart && expectedListStart > 1) {
		editor.tf.setNodes({ [KEYS.listStart]: expectedListStart }, { at: path });
		return true;
	}
	return false;
});
const withInsertBreakList = ({ editor, tf: { insertBreak } }) => ({ transforms: { insertBreak() {
	const nodeEntry = editor.api.above();
	if (!nodeEntry) return insertBreak();
	const [node, path] = nodeEntry;
	if (!isDefined(node[KEYS.listType]) || node[KEYS.listType] !== KEYS.listTodo || editor.api.isExpanded() || !editor.api.isEnd(editor.selection?.focus, path)) return insertBreak();
	editor.tf.withoutNormalizing(() => {
		insertBreak();
		const newEntry = editor.api.above();
		if (newEntry) editor.tf.setNodes({ checked: false }, { at: newEntry[1] });
	});
} } });
/** Get the next indent list. */
const getNextList = (editor, entry, options) => getSiblingList(editor, entry, {
	getNextEntry: ([, currPath]) => {
		const nextPath = PathApi.next(currPath);
		const nextNode = NodeApi.get(editor, nextPath);
		if (!nextNode) return;
		return [nextNode, nextPath];
	},
	...options,
	getPreviousEntry: void 0
});
/** Increase the indentation of the selected blocks. */
const indentList = (editor, { listStyleType = ListStyleType.Disc, ...options } = {}) => {
	setIndent(editor, {
		offset: 1,
		setNodesProps: () => ({ [KEYS.listType]: listStyleType }),
		...options
	});
};
const indentTodo = (editor, { listStyleType = ListStyleType.Disc, ...options } = {}) => {
	setIndent(editor, {
		offset: 1,
		setNodesProps: () => ({
			[KEYS.listChecked]: false,
			[KEYS.listType]: listStyleType
		}),
		...options
	});
};
/** Decrease the indentation of the selected blocks. */
const outdentList = (editor, options = {}) => {
	setIndent(editor, {
		offset: -1,
		unsetNodesProps: [KEYS.listType, KEYS.listChecked],
		...options
	});
};
const setListNode = (editor, { at, indent = 0, listStyleType = ListStyleType.Disc }) => {
	const newIndent = indent || indent + 1;
	editor.tf.setNodes({
		[KEYS.indent]: newIndent,
		[KEYS.listType]: listStyleType
	}, { at });
};
const setIndentTodoNode = (editor, { at, indent = 0, listStyleType = KEYS.listTodo }) => {
	const newIndent = indent || indent + 1;
	editor.tf.setNodes({
		[KEYS.indent]: newIndent,
		[KEYS.listChecked]: false,
		[KEYS.listType]: listStyleType
	}, { at });
};
/**
* Set indent list to the given entries. Add indent if listStyleType was not
* defined.
*/
const setListNodes = (editor, entries, { listStyleType = ListStyleType.Disc }) => {
	editor.tf.withoutNormalizing(() => {
		entries.forEach((entry) => {
			const [node, path] = entry;
			let indent = node[KEYS.indent] ?? 0;
			indent = node[KEYS.listType] || Object.hasOwn(node, KEYS.listChecked) ? indent : indent + 1;
			if (listStyleType === "todo") {
				editor.tf.unsetNodes(KEYS.listType, { at: path });
				setIndentTodoNode(editor, {
					at: path,
					indent,
					listStyleType
				});
				return;
			}
			editor.tf.unsetNodes(KEYS.listChecked, { at: path });
			setListNode(editor, {
				at: path,
				indent,
				listStyleType
			});
		});
	});
};
const getListSiblings = (editor, entry, { current = true, next = true, previous = true, ...options } = {}) => {
	const siblings = [];
	const node = entry[0];
	if (!node[KEYS.listType] && !Object.hasOwn(node, KEYS.listChecked)) return siblings;
	let iterEntry = entry;
	if (previous) while (true) {
		const prevEntry = getPreviousList(editor, iterEntry, options);
		if (!prevEntry) break;
		siblings.push(prevEntry);
		iterEntry = prevEntry;
	}
	if (current) siblings.push(entry);
	if (next) {
		iterEntry = entry;
		while (true) {
			const nextEntry = getNextList(editor, iterEntry, options);
			if (!nextEntry) break;
			siblings.push(nextEntry);
			iterEntry = nextEntry;
		}
	}
	return siblings;
};
/** Set indent list to entry + siblings. */
const setListSiblingNodes = (editor, entry, { getSiblingListOptions, listStyleType = ListStyleType.Disc }) => {
	editor.tf.withoutNormalizing(() => {
		getListSiblings(editor, entry, getSiblingListOptions).forEach(([node, path]) => {
			if (listStyleType === KEYS.listTodo) {
				editor.tf.unsetNodes(KEYS.listType, { at: path });
				setIndentTodoNode(editor, {
					at: path,
					indent: node[KEYS.indent],
					listStyleType
				});
			} else {
				editor.tf.unsetNodes(KEYS.listChecked, { at: path });
				setListNode(editor, {
					at: path,
					indent: node[KEYS.indent],
					listStyleType
				});
			}
		});
	});
};
const areEqListStyleType = (_editor, entries, { listStyleType = ListStyleType.Disc }) => {
	let eqListStyleType = true;
	for (const entry of entries) {
		const [block] = entry;
		if (listStyleType === KEYS.listTodo) {
			if (!Object.hasOwn(block, KEYS.listChecked)) {
				eqListStyleType = false;
				break;
			}
			continue;
		}
		if (!block[KEYS.listType] || block[KEYS.listType] !== listStyleType) {
			eqListStyleType = false;
			break;
		}
	}
	return eqListStyleType;
};
const getListAbove = (editor, options) => editor.api.above({
	...options,
	match: (node) => isDefined(node[KEYS.listType])
});
/** Set indent list if not set. */
const toggleListSet = (editor, [node, _path], { listStyleType = ListStyleType.Disc, ...options }) => {
	if (Object.hasOwn(node, KEYS.listChecked) || node[KEYS.listType]) return;
	if (listStyleType === "todo") indentTodo(editor, {
		listStyleType,
		...options
	});
	else indentList(editor, {
		listStyleType,
		...options
	});
	return true;
};
/** Unset list style type if already set. */
const toggleListUnset = (editor, [node, path], { listStyleType = ListStyleType.Disc }) => {
	if (listStyleType === KEYS.listTodo && Object.hasOwn(node, KEYS.listChecked)) {
		editor.tf.unsetNodes(KEYS.listChecked, { at: path });
		outdentList(editor, { listStyleType });
		return true;
	}
	if (listStyleType === node[KEYS.listType]) {
		editor.tf.unsetNodes([KEYS.listType], { at: path });
		outdentList(editor, { listStyleType });
		return true;
	}
};
/** Toggle indent list. */
const toggleList = (editor, options, getSiblingListOptions) => {
	const { listRestart, listRestartPolite, listStyleType } = options;
	const { getSiblingListOptions: pluginGetSiblingListOptions } = editor.getOptions(BaseListPlugin);
	const mergedGetSiblingListOptions = {
		...pluginGetSiblingListOptions,
		...getSiblingListOptions
	};
	/**
	* True - One or more blocks were converted to lists or changed such that they
	* remain lists.
	*
	* False - One or more list blocks were unset.
	*
	* Null - No action was taken.
	*/
	const setList = (() => {
		if (editor.api.isCollapsed()) {
			const entry = editor.api.block();
			if (!entry) return null;
			if (toggleListSet(editor, entry, options)) return true;
			if (toggleListUnset(editor, entry, { listStyleType })) return false;
			setListSiblingNodes(editor, entry, {
				getSiblingListOptions: mergedGetSiblingListOptions,
				listStyleType
			});
			return true;
		}
		if (editor.api.isExpanded()) {
			const match = getInjectMatch(editor, editor.getPlugin({ key: KEYS.list }));
			const entries = [...editor.api.nodes({
				block: true,
				match
			})];
			if (areEqListStyleType(editor, entries, { listStyleType })) {
				editor.tf.withoutNormalizing(() => {
					entries.forEach((entry) => {
						const [node, path] = entry;
						const indent = node[KEYS.indent];
						editor.tf.unsetNodes(KEYS.listType, { at: path });
						if (indent > 1) editor.tf.setNodes({ [KEYS.indent]: indent - 1 }, { at: path });
						else editor.tf.unsetNodes([KEYS.indent, KEYS.listChecked], { at: path });
					});
				});
				return false;
			}
			setListNodes(editor, entries, { listStyleType });
			return true;
		}
		return null;
	})();
	const restartValue = listRestart || listRestartPolite;
	const isRestart = !!listRestart;
	if (setList && restartValue) {
		const entry = getListAbove(editor, { at: editor.api.start(editor.selection) });
		if (!entry) return;
		const isFirst = !getPreviousList(editor, entry, getListSequenceSiblingOptions(editor, {
			breakOnEqIndentNeqListStyleType: false,
			...mergedGetSiblingListOptions
		}));
		/**
		* Only apply listRestartPolite if this is the first item and restartValue >
		* 1.
		*/
		if (!isRestart && (!isFirst || restartValue <= 0)) return;
		if (isRestart && restartValue === 1 && isFirst) return;
		const prop = isRestart ? KEYS.listRestart : KEYS.listRestartPolite;
		editor.tf.setNodes({ [prop]: restartValue }, { at: entry[1] });
	}
};
const withNormalizeList = ({ editor, getOptions, tf: { normalizeNode } }) => ({ transforms: { normalizeNode([node, path]) {
	if (editor.tf.withoutNormalizing(() => {
		if (normalizeListNotIndented(editor, [node, path])) return true;
		if (normalizeListStart(editor, [node, path], getOptions().getSiblingListOptions)) return true;
	})) return;
	return normalizeNode([node, path]);
} } });
const withList = (ctx) => {
	const { editor, getOptions, tf: { apply, resetBlock } } = ctx;
	return { transforms: {
		resetBlock(options) {
			if (editor.api.block(options)?.[0]?.[KEYS.listType]) {
				outdentList(editor);
				return;
			}
			return resetBlock(options);
		},
		...withNormalizeList(ctx).transforms,
		...withInsertBreakList(ctx).transforms,
		apply(operation) {
			const { getSiblingListOptions } = getOptions();
			/**
			* If there is a previous indent list, the inserted indent list style
			* type should be the same. Only for lower-roman and upper-roman as it
			* overlaps with lower-alpha and upper-alpha.
			*/
			if (operation.type === "insert_node") {
				const listStyleType = operation.node[KEYS.listType];
				if (listStyleType && ["lower-roman", "upper-roman"].includes(listStyleType)) {
					const prevNodeEntry = getPreviousList(editor, [operation.node, operation.path], {
						breakOnEqIndentNeqListStyleType: false,
						eqIndent: false,
						...getSiblingListOptions
					});
					if (prevNodeEntry) {
						const prevListStyleType = prevNodeEntry[0][KEYS.listType];
						if (prevListStyleType === ListStyleType.LowerAlpha && listStyleType === ListStyleType.LowerRoman) operation.node[KEYS.listType] = ListStyleType.LowerAlpha;
						else if (prevListStyleType === ListStyleType.UpperAlpha && listStyleType === ListStyleType.UpperRoman) operation.node[KEYS.listType] = ListStyleType.UpperAlpha;
					}
				}
			}
			/**
			* When inserting a line break, remove listRestart and listRestartPolite
			* from the new list item.
			*/
			if (operation.type === "split_node" && operation.properties[KEYS.listType]) {
				delete operation.properties[KEYS.listRestart];
				delete operation.properties[KEYS.listRestartPolite];
			}
			apply(operation);
			const affectedPaths = [];
			switch (operation.type) {
				case "insert_node":
				case "remove_node":
				case "set_node":
					affectedPaths.push(operation.path);
					break;
				case "merge_node":
					affectedPaths.push(PathApi.previous(operation.path));
					break;
				case "move_node":
					affectedPaths.push(operation.path, operation.newPath);
					break;
				case "split_node": affectedPaths.push(operation.path, PathApi.next(operation.path));
			}
			const isListItem = (node) => KEYS.listType in node;
			affectedPaths.forEach((affectedPath) => {
				let entry = editor.api.node(affectedPath);
				if (!entry) return;
				/**
				* Even if the affected node isn't a list item, the subsequent node
				* might be, in which case we want to normalize that node instead.
				*/
				if (!isListItem(entry[0])) entry = editor.api.node(PathApi.next(affectedPath));
				while (entry && isListItem(entry[0])) {
					/**
					* Break early since the subsequent list items will already have
					* been normalized by the `apply` that modified the current node.
					*/
					if (normalizeListStart(editor, entry, getSiblingListOptions)) break;
					entry = getNextList(editor, entry, {
						...getSiblingListOptions,
						breakOnEqIndentNeqListStyleType: false,
						breakOnLowerIndent: false,
						eqIndent: false
					});
				}
			});
		}
	} };
};
const BaseListPlugin = createTSlatePlugin({
	key: KEYS.list,
	inject: {
		plugins: { [KEYS.html]: { parser: { transformData: ({ data }) => {
			const { body } = new DOMParser().parseFromString(data, "text/html");
			const lisWithNestedLists = [];
			traverseHtmlElements(body, (element) => {
				if (element.tagName === "LI") {
					const nestedLists = [];
					Array.from(element.children).forEach((child) => {
						if (child.tagName === "UL" || child.tagName === "OL") nestedLists.push(child);
					});
					if (nestedLists.length > 0) lisWithNestedLists.push({
						li: element,
						nestedLists
					});
				}
				return true;
			});
			lisWithNestedLists.forEach(({ li, nestedLists }) => {
				nestedLists.forEach((nestedList) => {
					nestedList.remove();
					if (li.parentNode) li.parentNode.insertBefore(nestedList, li.nextSibling);
				});
			});
			traverseHtmlElements(body, (element) => {
				if (element.tagName === "LI") {
					const htmlElement = element;
					const { childNodes } = element;
					const liChildren = [];
					childNodes.forEach((child) => {
						if (child.nodeType === Node.ELEMENT_NODE) {
							const childElement = child;
							if (isHtmlBlockElement(childElement)) {
								liChildren.push(...childElement.childNodes);
								return;
							}
						}
						liChildren.push(child);
					});
					element.replaceChildren(...liChildren);
					const ariaLevel = element.getAttribute("aria-level");
					if (ariaLevel) htmlElement.dataset.indent = ariaLevel;
					else {
						let indent = 0;
						let parent = element.parentElement;
						while (parent && parent !== body) {
							if (parent.tagName === "UL" || parent.tagName === "OL") indent++;
							parent = parent.parentElement;
						}
						if (indent > 0) htmlElement.dataset.indent = String(indent);
					}
					const listStyleType = htmlElement.style.listStyleType;
					if (listStyleType) htmlElement.dataset.listStyleType = listStyleType;
					else {
						const listParent = element.closest("ul, ol");
						if (listParent) {
							const parentListStyleType = listParent.style.listStyleType;
							if (parentListStyleType) htmlElement.dataset.listStyleType = parentListStyleType;
							else if (listParent.tagName === "UL") htmlElement.dataset.listStyleType = "disc";
							else if (listParent.tagName === "OL") htmlElement.dataset.listStyleType = "decimal";
						}
					}
					return false;
				}
				return true;
			});
			return postCleanHtml(body.innerHTML);
		} } } },
		targetPlugins: [KEYS.p]
	},
	options: { getListStyleType: (element) => element.style.listStyleType },
	parsers: { html: { deserializer: {
		isElement: true,
		rules: [{ validNodeName: "LI" }],
		parse: ({ editor, element, getOptions }) => {
			const dataIndent = element.dataset.indent;
			const ariaLevel = element.getAttribute("aria-level");
			const indent = dataIndent ? Number(dataIndent) : Number(ariaLevel);
			const listStyleType = element.dataset.listStyleType || getOptions().getListStyleType?.(element);
			return {
				indent: indent || void 0,
				listStyleType: listStyleType || void 0,
				type: editor.getType(KEYS.p)
			};
		}
	} } },
	rules: {
		break: {
			empty: "reset",
			splitReset: false
		},
		delete: { start: "reset" },
		merge: { removeEmpty: false },
		match: ({ node }) => isDefined(node[KEYS.listType])
	}
}).overrideEditor(withList);
const isListInputBlocked$2 = (editor) => editor.api.some({ match: { type: [editor.getType(KEYS.codeBlock)] } });
createRuleFactory({
	type: "blockStart",
	variant: "-",
	enabled: ({ editor }) => !isListInputBlocked$2(editor),
	trigger: " ",
	match: ({ variant }) => variant,
	apply: ({ editor }, match) => {
		editor.tf.delete({ at: match.range });
		toggleList(editor, { listStyleType: KEYS.ul });
		return true;
	}
});
const isListInputBlocked$1 = (editor) => editor.api.some({ match: { type: [editor.getType(KEYS.codeBlock)] } });
const getOrderedListPattern = (variant) => /* @__PURE__ */ new RegExp(`^(\\d+)${variant === ")" ? "\\)" : "\\."}$`);
createRuleFactory({
	type: "blockStart",
	variant: ".",
	enabled: ({ editor }) => !isListInputBlocked$1(editor),
	trigger: " ",
	match: ({ variant }) => getOrderedListPattern(variant),
	resolveMatch: ({ match }) => ({ start: Number(match[1]) }),
	apply: ({ editor }, match) => {
		editor.tf.delete({ at: match.range });
		toggleList(editor, {
			listRestartPolite: match.start || 1,
			listStyleType: KEYS.ol
		});
		return true;
	}
});
const isListInputBlocked = (editor) => editor.api.some({ match: { type: [editor.getType(KEYS.codeBlock)] } });
createRuleFactory({
	type: "blockStart",
	checked: false,
	enabled: ({ editor }) => !isListInputBlocked(editor),
	trigger: " ",
	match: ({ checked }) => checked ? "[x]" : "[]",
	apply: ({ editor, checked }, match) => {
		editor.tf.delete({ at: match.range });
		toggleList(editor, { listStyleType: KEYS.listTodo });
		editor.tf.setNodes({
			checked,
			listStyleType: KEYS.listTodo
		});
		return true;
	}
});
export { BaseListPlugin };
