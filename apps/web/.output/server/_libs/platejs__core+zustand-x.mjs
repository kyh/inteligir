import { __toESM } from "../_runtime.mjs";
import { ElementApi, NodeApi, OperationApi, PathApi, PointApi, RangeApi, TextApi, assignLegacyApi, assignLegacyTransforms, bindFirst, combineMatchOptions, create, createEditor, createStore, devtools, import_dist as import_dist$2, isDefined, nanoid, persist, produce, queryNode, require_castArray, require_cloneDeep, require_dist as require_dist$1, require_dist$1 as require_dist, require_isEqual, require_isUndefined, require_kebabCase, require_merge, require_mergeWith, require_omitBy, require_pick, subscribeWithSelector, syncLegacyMethods, withHistory } from "./@platejs/basic-nodes+[...].mjs";
var import_merge = /* @__PURE__ */ __toESM(require_merge(), 1);
var immerImpl = (initializer) => (set, get, store) => {
	store.setState = (updater, replace, ...a) => {
		return set(typeof updater === "function" ? produce(updater) : updater, typeof replace === "boolean" ? replace : true, ...a);
	};
	return initializer(store.setState, get, store);
};
var immerMiddleware = immerImpl;
var mutativeImpl = (initializer, options) => (set, get, store) => {
	store.setState = (updater, replace, ...a) => {
		return set(typeof updater === "function" ? create(updater, options ? {
			...options,
			enablePatches: false
		} : options) : updater, typeof replace === "boolean" ? replace : true, ...a);
	};
	return initializer(store.setState, get, store);
};
var mutativeMiddleware = mutativeImpl;
var getOptions = (option, fallbackEnabled = false) => {
	const isBooleanValue = typeof option === "boolean";
	const { enabled, ...config } = isBooleanValue ? {} : option || {};
	return {
		enabled: (isBooleanValue ? option : enabled) ?? fallbackEnabled,
		...config
	};
};
var extendActions = (builder, api) => {
	const newActions = builder(api);
	const actions = {
		...api.actions,
		...newActions
	};
	return {
		...api,
		actions,
		set: (key, ...args) => {
			if (key in actions) {
				const action = actions[key];
				return action?.(...args);
			}
			return api.set(key, args[0]);
		}
	};
};
var identity = (arg) => arg;
var extendSelectors = (builder, api, options) => {
	const baseGet = api.get.bind(api);
	const baseSubscribe = api.subscribe.bind(api);
	const newSelectors = builder(api);
	const selectors = {
		...api.selectors,
		...newSelectors
	};
	const extendedApi = {
		...api,
		selectors,
		get: (key, ...args) => {
			if (key in selectors) {
				const selector = selectors[key];
				return selector?.(...args);
			}
			return baseGet(key);
		},
		subscribe: (key, ...args) => {
			if (key in selectors) {
				const params = [...args];
				let optionsArg;
				let selectorArg = identity;
				if (typeof params.at(-1) !== "function") optionsArg = params.pop();
				const listener = params.pop();
				if (typeof params.at(-1) === "function") selectorArg = params.pop();
				const selectorArgs = params;
				return baseSubscribe("state", () => selectorArg(selectors[key](...selectorArgs)), listener, optionsArg);
			}
			return baseSubscribe(key, ...args);
		}
	};
	if (options?.selectWithStore) {
		const selectWithStore = options.selectWithStore;
		extendedApi.useValue = (key, ...args) => {
			if (key in selectors) {
				const selector = selectors[key];
				const maybeEqualityFn = args.at(-1);
				const equalityFn = typeof maybeEqualityFn === "function" ? maybeEqualityFn : void 0;
				const selectorArgs = equalityFn ? args.slice(0, -1) : args;
				return selectWithStore(() => selector?.(...selectorArgs), equalityFn);
			}
			return api.useValue?.(key, ...args);
		};
	}
	return extendedApi;
};
var buildStateCreator = (initializer, options) => {
	const { name, devtools: devtoolsOptions, immer: immerOptions, mutative: mutativeOptions, persist: persistOptions, isMutativeState } = options;
	const middlewares = [];
	const devtoolsConfig = getOptions(devtoolsOptions);
	if (devtoolsConfig.enabled) middlewares.push((config) => devtools(config, {
		...devtoolsConfig,
		name: devtoolsConfig?.name ?? name
	}));
	const persistConfig = getOptions(persistOptions);
	if (persistConfig.enabled) middlewares.push((config) => persist(config, {
		...persistConfig,
		name: persistConfig.name ?? name
	}));
	const immerConfig = getOptions(immerOptions);
	if (immerConfig.enabled) middlewares.push((config) => immerMiddleware(config, immerConfig));
	const mutativeConfig = getOptions(mutativeOptions);
	if (mutativeConfig.enabled) middlewares.push((config) => mutativeMiddleware(config, mutativeConfig));
	const stateCreator = middlewares.reverse().reduce((creator, middleware) => middleware(creator), typeof initializer === "function" ? initializer : () => initializer);
	const isMutative = isMutativeState || immerConfig.enabled || mutativeConfig.enabled;
	return {
		stateCreator: subscribeWithSelector(stateCreator),
		isMutative,
		name
	};
};
var createBaseApi = (store, { name, isMutative }) => {
	const get = (key) => {
		if (key === "state") return store.getState();
		return store.getState()[key];
	};
	const set = (key, value) => {
		if (key === "state") return store.setState(value);
		const typedKey = key;
		const prevValue = store.getState()[typedKey];
		if (typeof value === "function" && prevValue !== void 0 && prevValue !== null && typeof prevValue !== "function") value = value(prevValue);
		if (prevValue === value) return;
		const actionKey = key.replace(/^\S/, (s) => s.toUpperCase());
		const debugLog = name ? `@@${name}/set${actionKey}` : void 0;
		store.setState(isMutative ? (draft) => {
			draft[typedKey] = value;
		} : { [typedKey]: value }, void 0, debugLog);
	};
	const subscribe = (key, selectorOrListener, listener, options) => {
		if (key === "state") {
			if (!listener) return store.subscribe(selectorOrListener);
			return store.subscribe(selectorOrListener, listener, options);
		}
		let wrappedSelector;
		let wrappedListener;
		let subscribeOptions;
		if (listener) {
			wrappedSelector = (state) => selectorOrListener(state[key]);
			wrappedListener = listener;
			subscribeOptions = options;
		} else {
			wrappedSelector = (state) => state[key];
			wrappedListener = selectorOrListener;
			subscribeOptions = options;
		}
		return store.subscribe(wrappedSelector, wrappedListener, subscribeOptions);
	};
	return {
		get,
		set,
		subscribe,
		store,
		name,
		actions: {},
		selectors: {}
	};
};
var storeFactory = (api, overrides) => {
	const extendSelectorsImpl = overrides?.extendSelectors ?? extendSelectors;
	const extendActionsImpl = overrides?.extendActions ?? extendActions;
	return {
		...api,
		actions: api.actions || {},
		extendSelectors: (builder) => storeFactory(extendSelectorsImpl(builder, api), overrides),
		extendActions: (builder) => storeFactory(extendActionsImpl(builder, api), overrides)
	};
};
var createVanillaStore = (initializer, options) => {
	const builder = buildStateCreator(initializer, options);
	return storeFactory(createBaseApi(createStore(builder.stateCreator), {
		name: builder.name,
		isMutative: builder.isMutative
	}));
};
var import_mergeWith = /* @__PURE__ */ __toESM(require_mergeWith(), 1);
require_kebabCase();
require_pick();
var import_castArray = /* @__PURE__ */ __toESM(require_castArray(), 1);
var import_dist = require_dist();
var import_isEqual = /* @__PURE__ */ __toESM(require_isEqual(), 1);
var import_isUndefined = /* @__PURE__ */ __toESM(require_isUndefined(), 1);
var import_omitBy = /* @__PURE__ */ __toESM(require_omitBy(), 1);
var import_dist$1 = require_dist$1();
var import_cloneDeep = /* @__PURE__ */ __toESM(require_cloneDeep(), 1);
function isFunction(value) {
	return typeof value === "function";
}
function mergePlugins(basePlugin, ...sourcePlugins) {
	return (0, import_mergeWith.default)({}, basePlugin, ...sourcePlugins, (objValue, srcValue, key) => {
		if (Array.isArray(srcValue)) return srcValue;
		if (key === "options") return {
			...objValue,
			...srcValue
		};
	});
}
/**
* Creates a new Plate plugin with the given configuration.
*
* @remarks
*   - The plugin's key is required and specified by the K generic.
*   - The `__extensions` array stores functions to be applied when `resolvePlugin`
*       is called with an editor.
*   - The `extend` method adds new extensions to be applied later.
*   - The `extendPlugin` method extends an existing plugin (including nested
*       plugins) or adds a new one if not found.
*
* @example
*   const myPlugin = createSlatePlugin<
*     'myPlugin',
*     MyOptions,
*     MyApi,
*     MyTransforms
*   >({
*     key: 'myPlugin',
*     options: { someOption: true },
*     transforms: { someTransform: () => {} },
*   });
*
*   const extendedPlugin = myPlugin.extend({
*     options: { anotherOption: false },
*   });
*
*   const pluginWithNestedExtension = extendedPlugin.extendPlugin(
*     nestedPlugin,
*     { options: { nestedOption: true } }
*   );
*
* @template K - The literal type of the plugin key.
* @template O - The type of the plugin options.
* @template A - The type of the plugin utilities.
* @template T - The type of the plugin transforms.
* @template S - The type of the plugin storage.
* @param {Partial<SlatePlugin<K, O, A, T, S>>} config - The configuration
*   object for the plugin.
* @returns {SlatePlugin<K, O, A, T, S>} A new Plate plugin instance with the
*   following properties and methods:
*
*   - All properties from the input config, merged with default values.
*   - `configure`: A method to create a new plugin instance with updated options.
*   - `extend`: A method to create a new plugin instance with additional
*       configuration.
*   - `extendPlugin`: A method to extend an existing plugin (including nested
*       plugins) or add a new one if not found.
*/
function createSlatePlugin(config = {}) {
	let baseConfig;
	let initialExtension;
	if (isFunction(config)) {
		baseConfig = { key: "" };
		initialExtension = (editor) => config(editor);
	} else baseConfig = config;
	const key = baseConfig.key ?? "";
	const plugin = mergePlugins({
		key,
		__apiExtensions: [],
		__configuration: null,
		__extensions: initialExtension ? [initialExtension] : [],
		__selectorExtensions: [],
		api: {},
		dependencies: [],
		editor: {},
		handlers: {},
		inject: {},
		node: { type: key },
		options: {},
		override: {},
		parser: {},
		parsers: {},
		plugins: [],
		priority: 100,
		render: {},
		rules: {},
		shortcuts: {},
		inputRules: [],
		transforms: {}
	}, config);
	if (plugin.node.isLeaf && !isDefined(plugin.node.isDecoration)) plugin.node.isDecoration = true;
	plugin.configure = (config$1) => {
		const newPlugin = { ...plugin };
		newPlugin.__configuration = (ctx) => isFunction(config$1) ? config$1(ctx) : config$1;
		return createSlatePlugin(newPlugin);
	};
	plugin.configurePlugin = (p, config$1) => {
		const newPlugin = { ...plugin };
		const configureNestedPlugin = (plugins) => {
			let found = false;
			const updatedPlugins = plugins.map((nestedPlugin) => {
				if (nestedPlugin.key === p.key) {
					found = true;
					return createSlatePlugin({
						...nestedPlugin,
						__configuration: (ctx) => isFunction(config$1) ? config$1(ctx) : config$1
					});
				}
				if (nestedPlugin.plugins && nestedPlugin.plugins.length > 0) {
					const result = configureNestedPlugin(nestedPlugin.plugins);
					if (result.found) {
						found = true;
						return {
							...nestedPlugin,
							plugins: result.plugins
						};
					}
				}
				return nestedPlugin;
			});
			return {
				found,
				plugins: updatedPlugins
			};
		};
		newPlugin.plugins = configureNestedPlugin(newPlugin.plugins).plugins;
		return createSlatePlugin(newPlugin);
	};
	plugin.extendEditorApi = (extension) => {
		const newPlugin = { ...plugin };
		newPlugin.__apiExtensions = [...newPlugin.__apiExtensions, {
			extension,
			isPluginSpecific: false
		}];
		return createSlatePlugin(newPlugin);
	};
	plugin.extendSelectors = (extension) => {
		const newPlugin = { ...plugin };
		newPlugin.__selectorExtensions = [...newPlugin.__selectorExtensions, extension];
		return createSlatePlugin(newPlugin);
	};
	plugin.extendApi = (extension) => {
		const newPlugin = { ...plugin };
		newPlugin.__apiExtensions = [...newPlugin.__apiExtensions, {
			extension,
			isPluginSpecific: true
		}];
		return createSlatePlugin(newPlugin);
	};
	plugin.extendEditorTransforms = (extension) => {
		const newPlugin = { ...plugin };
		newPlugin.__apiExtensions = [...newPlugin.__apiExtensions, {
			extension,
			isPluginSpecific: false,
			isTransform: true
		}];
		return createSlatePlugin(newPlugin);
	};
	plugin.extendTransforms = (extension) => {
		const newPlugin = { ...plugin };
		newPlugin.__apiExtensions = [...newPlugin.__apiExtensions, {
			extension,
			isPluginSpecific: true,
			isTransform: true
		}];
		return createSlatePlugin(newPlugin);
	};
	plugin.overrideEditor = (extension) => {
		const newPlugin = { ...plugin };
		newPlugin.__apiExtensions = [...newPlugin.__apiExtensions, {
			extension,
			isOverride: true,
			isPluginSpecific: false,
			isTransform: true
		}];
		return createSlatePlugin(newPlugin);
	};
	plugin.extend = (extendConfig) => {
		let newPlugin = { ...plugin };
		if (isFunction(extendConfig)) newPlugin.__extensions = [...newPlugin.__extensions, extendConfig];
		else newPlugin = mergePlugins(newPlugin, extendConfig);
		return createSlatePlugin(newPlugin);
	};
	plugin.clone = () => mergePlugins(plugin);
	plugin.extendPlugin = (p, extendConfig) => {
		const newPlugin = { ...plugin };
		const extendNestedPlugin = (plugins) => {
			let found = false;
			const updatedPlugins = plugins.map((nestedPlugin) => {
				if (nestedPlugin.key === p.key) {
					found = true;
					return createSlatePlugin({
						...nestedPlugin,
						__extensions: [...nestedPlugin.__extensions, (ctx) => isFunction(extendConfig) ? extendConfig(ctx) : extendConfig]
					});
				}
				if (nestedPlugin.plugins && nestedPlugin.plugins.length > 0) {
					const result$1 = extendNestedPlugin(nestedPlugin.plugins);
					if (result$1.found) {
						found = true;
						return {
							...nestedPlugin,
							plugins: result$1.plugins
						};
					}
				}
				return nestedPlugin;
			});
			return {
				found,
				plugins: updatedPlugins
			};
		};
		const result = extendNestedPlugin(newPlugin.plugins);
		newPlugin.plugins = result.plugins;
		if (!result.found) newPlugin.plugins.push(createSlatePlugin({
			key: p.key,
			__extensions: [(ctx) => isFunction(extendConfig) ? extendConfig(ctx) : extendConfig]
		}));
		return createSlatePlugin(newPlugin);
	};
	plugin.withComponent = (component) => plugin.extend({
		node: { component },
		render: { node: component }
	});
	return plugin;
}
/**
* Explicitly typed version of `createSlatePlugin`.
*
* @remarks
*   While `createSlatePlugin` uses type inference, this function requires an
*   explicit type parameter. Use this when you need precise control over the
*   plugin's type structure or when type inference doesn't provide the desired
*   result.
*/
function createTSlatePlugin(config = {}) {
	return createSlatePlugin(config);
}
function getEditorPlugin(editor, p) {
	const plugin = editor.getPlugin(p);
	return {
		api: editor.api,
		editor,
		plugin,
		setOption: ((keyOrOptions, value) => editor.setOption(plugin, keyOrOptions, value)),
		setOptions: ((options) => editor.setOptions(plugin, options)),
		tf: editor.transforms,
		type: plugin.node.type,
		getOption: (key, ...args) => editor.getOption(plugin, key, ...args),
		getOptions: () => editor.getOptions(plugin)
	};
}
const normalizeConfiguredInputRules = (config) => {
	if (config === void 0) return [];
	if (Array.isArray(config)) return [...config];
	throw new Error("inputRules config must be an array of explicit rule instances.");
};
/**
* Resolves and finalizes a plugin configuration for use in a Plate editor.
*
* This function processes a given plugin configuration, applying any extensions
* and resolving nested plugins. It prepares the plugin for integration into the
* Plate editor system by:
*
* 1. Cloning the plugin to avoid mutating the original
* 2. Applying all stored extensions to the plugin
* 3. Clearing the extensions array after application
*
* @example
*   const plugin = createSlatePlugin({ key: 'myPlugin', ...otherOptions }).extend(...);
*   const resolvedPlugin = resolvePlugin(editor, plugin);
*/
const resolvePlugin = (editor, _plugin) => {
	let plugin = mergePlugins({}, _plugin);
	plugin.__resolved = true;
	if (plugin.__configuration) {
		const { inputRules: configInputRules, ...configResult } = plugin.__configuration(getEditorPlugin(editor, plugin));
		if (configInputRules !== void 0) {
			const normalizedInputRules = normalizeConfiguredInputRules(configInputRules);
			plugin.__configuredInputRules = [...normalizeConfiguredInputRules(plugin.__configuredInputRules), ...normalizedInputRules];
		}
		plugin = mergePlugins(plugin, configResult);
		plugin.__configuration = void 0;
	}
	if (plugin.__extensions && plugin.__extensions.length > 0) {
		for (const extension of plugin.__extensions) plugin = mergePlugins(plugin, extension(getEditorPlugin(editor, plugin)));
		plugin.__extensions = [];
	}
	const targetPluginToInject = plugin.inject?.targetPluginToInject;
	const targetPlugins = plugin.inject?.targetPlugins;
	if (targetPluginToInject && targetPlugins && targetPlugins.length > 0) {
		plugin.inject = plugin.inject || {};
		plugin.inject.plugins = (0, import_merge.default)({}, plugin.inject.plugins, Object.fromEntries(targetPlugins.map((targetPlugin) => {
			return [targetPlugin, targetPluginToInject({
				...getEditorPlugin(editor, plugin),
				targetPlugin
			})];
		})));
	}
	if (plugin.node?.component) plugin.render.node = plugin.node.component;
	if (plugin.render?.node) plugin.node.component = plugin.render.node;
	validatePlugin(editor, plugin);
	return plugin;
};
const validatePlugin = (editor, plugin) => {
	if (!plugin.__extensions) editor.api.debug.error(`Invalid plugin '${plugin.key}', you should use createSlatePlugin.`, "USE_CREATE_PLUGIN");
	if (plugin.node.isElement && plugin.node.isLeaf) editor.api.debug.error(`Plugin ${plugin.key} cannot be both an element and a leaf.`, "PLUGIN_NODE_TYPE");
};
/** Get editor plugin by key or plugin object. */
function getSlatePlugin(editor, p) {
	let plugin = p;
	const editorPlugin = editor.plugins[p.key];
	if (!editorPlugin) {
		if (!plugin.node) plugin = createSlatePlugin(plugin);
		return plugin.__resolved ? plugin : resolvePlugin(editor, plugin);
	}
	return editorPlugin;
}
/** Get editor plugin type by key or plugin object. */
function getPluginType(editor, key) {
	const p = editor.plugins[key];
	if (!p) return key ?? "";
	return p.node.type ?? p.key ?? "";
}
const getPluginKey = (editor, type) => editor.meta.pluginCache.node.types[type];
const getPluginByType = (editor, type) => {
	const key = getPluginKey(editor, type);
	if (!key) return null;
	return editor.getPlugin({ key });
};
function defineInputRule(rule) {
	return rule;
}
const noWhiteSpaceRegex = /\S+/;
const isPreviousCharacterEmpty = (editor, at) => {
	const range = editor.api.range("before", at);
	if (!range) return true;
	const text = editor.api.string(range);
	return text ? !noWhiteSpaceRegex.exec(text) : true;
};
const getMarkMatch = (editor, { end = "", start }) => {
	const { selection } = editor;
	if (!selection) return;
	let beforeEndMatchPoint = selection.anchor;
	if (end) {
		beforeEndMatchPoint = editor.api.before(selection, { matchString: end });
		if (!beforeEndMatchPoint) return;
	}
	const afterStartMatchPoint = editor.api.before(beforeEndMatchPoint, {
		afterMatch: true,
		matchString: start,
		skipInvalid: true
	});
	if (!afterStartMatchPoint) return;
	const beforeStartMatchPoint = editor.api.before(beforeEndMatchPoint, {
		matchString: start,
		skipInvalid: true
	});
	if (!beforeStartMatchPoint) return;
	if (!isPreviousCharacterEmpty(editor, beforeStartMatchPoint)) return;
	return {
		afterStartMatchPoint,
		beforeEndMatchPoint,
		beforeStartMatchPoint
	};
};
const createMarkInputRule = (config) => defineInputRule({
	enabled: config.enabled,
	priority: config.priority,
	target: "insertText",
	trigger: config.trigger,
	resolve: ({ editor, text }) => {
		if (text !== config.trigger || !editor.selection || !editor.api.isCollapsed()) return;
		const match = getMarkMatch(editor, {
			end: config.end,
			start: config.start
		});
		if (!match) return;
		const range = {
			anchor: match.afterStartMatchPoint,
			focus: match.beforeEndMatchPoint
		};
		const matchText = editor.api.string(range);
		if (config.trim !== "allow" && matchText.trim() !== matchText) return;
		return {
			...match,
			end: config.end
		};
	},
	apply: ({ editor, pluginKey }, match) => {
		const marks = config.marks ? [...config.marks] : [config.mark ?? pluginKey];
		if (match.beforeEndMatchPoint !== editor.selection?.anchor) editor.tf.delete({ at: {
			anchor: match.beforeEndMatchPoint,
			focus: editor.selection.anchor
		} });
		editor.tf.select({
			anchor: match.afterStartMatchPoint,
			focus: match.beforeEndMatchPoint
		});
		marks.forEach((mark) => {
			editor.tf.addMark(editor.getType(mark), true);
		});
		editor.tf.collapse({ edge: "end" });
		editor.tf.removeMarks(marks.map((mark) => editor.getType(mark)), { shouldChange: false });
		editor.tf.delete({ at: {
			anchor: match.beforeStartMatchPoint,
			focus: match.afterStartMatchPoint
		} });
		return true;
	}
});
const matchBlockStart = (context, config) => {
	if (!context.isCollapsed) return;
	const pattern = typeof config.match === "function" ? config.match(context) : config.match;
	if (!pattern) return;
	const range = context.getBlockStartRange();
	const blockText = context.getBlockStartText();
	if (!range || blockText === void 0) return;
	const baseMatch = {
		range,
		text: blockText
	};
	if (typeof pattern === "string") {
		if (blockText !== pattern) return;
		if (config.resolveMatch) {
			const resolved = config.resolveMatch({
				match: pattern,
				range,
				text: blockText
			});
			if (resolved === void 0) return;
			return {
				...baseMatch,
				...resolved
			};
		}
		return baseMatch;
	}
	const regexMatch = blockText.match(pattern);
	if (!regexMatch) return;
	if (config.resolveMatch) {
		const resolved = config.resolveMatch({
			match: regexMatch,
			range,
			text: blockText
		});
		if (resolved === void 0) return;
		return {
			...baseMatch,
			...resolved
		};
	}
	return baseMatch;
};
const createBlockStartInputRule = (config) => defineInputRule({
	enabled: config.enabled,
	priority: config.priority,
	target: "insertText",
	trigger: config.trigger,
	resolve: (context) => matchBlockStart(context, config),
	apply: (context, match) => {
		if (config.apply) return config.apply(context, match);
		const { editor, pluginKey } = context;
		const defaultMatch = match;
		if (config.removeMatchedText !== false) editor.tf.delete({ at: defaultMatch.range });
		const node = editor.getType(config.node ?? pluginKey);
		if (config.mode === "wrap") {
			editor.tf.toggleBlock(node, { wrap: true });
			return true;
		}
		if (config.mode === "toggle") {
			editor.tf.toggleBlock(node);
			return true;
		}
		editor.tf.setNodes({ type: node }, { match: (entryNode) => editor.api.isBlock(entryNode) });
		return true;
	}
});
const matchBlockFence = (context, config) => {
	const { editor } = context;
	const { selection } = editor;
	if (!context.isCollapsed || !selection) return;
	const blockEntry = context.getBlockEntry();
	if (!blockEntry) return;
	const [blockNode, path] = blockEntry;
	const endPoint = editor.api.end(path);
	if (config.block && blockNode.type !== editor.getType(config.block)) return;
	if (!endPoint || !editor.api.isEnd(selection.focus, path)) return;
	const range = context.getBlockStartRange();
	const blockText = context.getBlockStartText();
	if (!range || blockText === void 0 || blockText !== config.fence) return;
	return config.resolveMatch ? config.resolveMatch({
		fence: config.fence,
		path,
		range,
		text: blockText
	}) : {
		path,
		range,
		text: blockText
	};
};
function createBlockFenceInputRule(config) {
	if (config.on === "break") return defineInputRule({
		priority: config.priority,
		target: "insertBreak",
		enabled: config.enabled,
		resolve: (context) => matchBlockFence(context, {
			block: config.block,
			fence: config.fence,
			resolveMatch: config.resolveMatch
		}),
		apply: config.apply
	});
	const trigger = config.fence.at(-1);
	if (!trigger) throw new Error("createBlockFenceInputRule requires a non-empty fence.");
	return defineInputRule({
		priority: config.priority,
		target: "insertText",
		enabled: config.enabled,
		trigger,
		resolve: (context) => {
			if (context.text !== trigger) return;
			return matchBlockFence(context, {
				block: config.block,
				fence: config.fence.slice(0, -trigger.length),
				resolveMatch: config.resolveMatch
			});
		},
		apply: config.apply
	});
}
const createInputRuleBuilder = () => ({
	blockFence: (config) => createBlockFenceInputRule(config),
	blockStart: (config) => createBlockStartInputRule(config),
	insertBreak: (rule) => defineInputRule(rule),
	insertData: (rule) => defineInputRule(rule),
	insertText: (rule) => defineInputRule(rule),
	mark: (config) => createMarkInputRule(config)
});
const resolvePlugins = (editor, plugins = [], createStore = createVanillaStore) => {
	editor.plugins = {};
	editor.meta.pluginList = [];
	editor.meta.inputRules = {
		insertBreak: [],
		insertData: [],
		insertText: {
			all: [],
			byTrigger: {}
		},
		plugins: {}
	};
	editor.meta.shortcuts = {};
	editor.meta.components = {};
	editor.meta.pluginCache = {
		decorate: [],
		handlers: {
			onChange: [],
			onNodeChange: [],
			onTextChange: []
		},
		inject: { nodeProps: [] },
		node: {
			isContainer: [],
			isLeaf: [],
			isMetadataProp: [],
			isText: [],
			leafProps: [],
			textProps: [],
			types: {}
		},
		transformInitialValue: [],
		render: {
			aboveEditable: [],
			aboveNodes: [],
			aboveSlate: [],
			afterContainer: [],
			afterEditable: [],
			beforeContainer: [],
			beforeEditable: [],
			belowNodes: [],
			belowRootNodes: []
		},
		rules: { match: [] },
		useHooks: []
	};
	const resolvedPlugins = resolveAndSortPlugins(editor, plugins);
	applyPluginsToEditor(editor, resolvedPlugins);
	resolvePluginOverrides(editor);
	resolvePluginStores(editor, createStore);
	editor.meta.pluginList.forEach((plugin) => {
		if (plugin.extendEditor) {
			editor = plugin.extendEditor(getEditorPlugin(editor, plugin));
			syncLegacyMethods(editor);
		}
		resolvePluginMethods(editor, plugin);
		if (plugin.node?.isContainer) editor.meta.pluginCache.node.isContainer.push(plugin.key);
		if (plugin.node?.isMetadataProp) editor.meta.pluginCache.node.isMetadataProp.push(plugin.key);
		editor.meta.pluginCache.node.types[plugin.node.type] = plugin.key;
		if (plugin.inject?.nodeProps) editor.meta.pluginCache.inject.nodeProps.push(plugin.key);
		if (plugin.render?.node) editor.meta.components[plugin.key] = plugin.render.node;
		if (plugin.node?.isLeaf && (plugin.node?.isDecoration === true || plugin.render.leaf)) editor.meta.pluginCache.node.isLeaf.push(plugin.key);
		if (plugin.node.isLeaf && plugin.node.isDecoration === false) editor.meta.pluginCache.node.isText.push(plugin.key);
		if (plugin.node?.leafProps) editor.meta.pluginCache.node.leafProps.push(plugin.key);
		if (plugin.node.textProps) editor.meta.pluginCache.node.textProps.push(plugin.key);
		if (plugin.render.aboveEditable) editor.meta.pluginCache.render.aboveEditable.push(plugin.key);
		if (plugin.render.aboveSlate) editor.meta.pluginCache.render.aboveSlate.push(plugin.key);
		if (plugin.render.afterEditable) editor.meta.pluginCache.render.afterEditable.push(plugin.key);
		if (plugin.render.beforeEditable) editor.meta.pluginCache.render.beforeEditable.push(plugin.key);
		if (plugin.rules?.match) editor.meta.pluginCache.rules.match.push(plugin.key);
		if (plugin.render.afterContainer) editor.meta.pluginCache.render.afterContainer.push(plugin.key);
		if (plugin.render.beforeContainer) editor.meta.pluginCache.render.beforeContainer.push(plugin.key);
		if (plugin.render.belowRootNodes) editor.meta.pluginCache.render.belowRootNodes.push(plugin.key);
		if (plugin.transformInitialValue || plugin.normalizeInitialValue) editor.meta.pluginCache.transformInitialValue.push(plugin.key);
		if (plugin.decorate) editor.meta.pluginCache.decorate.push(plugin.key);
		if (plugin.render.aboveNodes) editor.meta.pluginCache.render.aboveNodes.push(plugin.key);
		if (plugin.render.belowNodes) editor.meta.pluginCache.render.belowNodes.push(plugin.key);
		if (plugin.useHooks) editor.meta.pluginCache.useHooks.push(plugin.key);
		if (plugin.handlers?.onChange) editor.meta.pluginCache.handlers.onChange.push(plugin.key);
		if (plugin.handlers?.onNodeChange) editor.meta.pluginCache.handlers.onNodeChange.push(plugin.key);
		if (plugin.handlers?.onTextChange) editor.meta.pluginCache.handlers.onTextChange.push(plugin.key);
	});
	resolvePluginShortcuts(editor);
	resolvePluginInputRules(editor);
	validateRemovedRuntimePlugins(editor);
	return editor;
};
const resolvePluginStores = (editor, createStore) => {
	editor.meta.pluginList.forEach((plugin) => {
		let store = createStore(plugin.options, {
			mutative: true,
			name: plugin.key
		});
		if (plugin.__selectorExtensions && plugin.__selectorExtensions.length > 0) plugin.__selectorExtensions.forEach((extension) => {
			const extendedOptions = extension(getEditorPlugin(editor, plugin));
			store = store.extendSelectors(() => extendedOptions);
		});
		plugin.optionsStore = store;
	});
};
const resolvePluginMethods = (editor, plugin) => {
	Object.entries(plugin.api).forEach(([apiKey, apiFunction]) => {
		editor.api[apiKey] = apiFunction;
	});
	if (plugin.__apiExtensions && plugin.__apiExtensions.length > 0) {
		plugin.__apiExtensions.forEach(({ extension, isOverride, isPluginSpecific, isTransform }) => {
			const newExtensions = extension(getEditorPlugin(editor, plugin));
			if (isOverride) {
				if (newExtensions.api) {
					(0, import_merge.default)(editor.api, newExtensions.api);
					(0, import_merge.default)(plugin.api, newExtensions.api);
					assignLegacyApi(editor, editor.api);
				}
				if (newExtensions.transforms) {
					(0, import_merge.default)(editor.transforms, newExtensions.transforms);
					(0, import_merge.default)(plugin.transforms, newExtensions.transforms);
					assignLegacyTransforms(editor, newExtensions.transforms);
				}
			} else if (isTransform) if (isPluginSpecific) {
				if (!editor.transforms[plugin.key]) editor.transforms[plugin.key] = {};
				if (!plugin.transforms[plugin.key]) plugin.transforms[plugin.key] = {};
				(0, import_merge.default)(editor.transforms[plugin.key], newExtensions);
				(0, import_merge.default)(plugin.transforms[plugin.key], newExtensions);
			} else {
				(0, import_merge.default)(editor.transforms, newExtensions);
				(0, import_merge.default)(plugin.transforms, newExtensions);
				assignLegacyTransforms(editor, newExtensions);
			}
			else if (isPluginSpecific) {
				if (!editor.api[plugin.key]) editor.api[plugin.key] = {};
				if (!plugin.api[plugin.key]) plugin.api[plugin.key] = {};
				(0, import_merge.default)(editor.api[plugin.key], newExtensions);
				(0, import_merge.default)(plugin.api[plugin.key], newExtensions);
			} else {
				(0, import_merge.default)(editor.api, newExtensions);
				(0, import_merge.default)(plugin.api, newExtensions);
				assignLegacyApi(editor, editor.api);
			}
		});
		plugin.__apiExtensions = void 0;
	}
};
const resolvePluginShortcuts = (editor) => {
	editor.meta.shortcuts = {};
	editor.meta.pluginList.forEach((plugin) => {
		Object.entries(plugin.shortcuts).forEach(([originalKey, hotkey]) => {
			const namespacedKey = `${plugin.key}.${originalKey}`;
			if (hotkey === null) delete editor.meta.shortcuts[namespacedKey];
			else if (hotkey && typeof hotkey === "object") {
				const resolvedHotkey = { ...hotkey };
				if (!resolvedHotkey.handler) {
					const pluginSpecificTransforms = plugin.transforms?.[plugin.key];
					const pluginSpecificApi = plugin.api?.[plugin.key];
					if (pluginSpecificTransforms?.[originalKey]) resolvedHotkey.handler = () => pluginSpecificTransforms[originalKey]();
					else if (pluginSpecificApi?.[originalKey]) resolvedHotkey.handler = () => pluginSpecificApi[originalKey]();
				}
				resolvedHotkey.priority = resolvedHotkey.priority ?? plugin.priority;
				editor.meta.shortcuts[namespacedKey] = resolvedHotkey;
			}
		});
	});
};
const resolvePluginInputRules = (editor) => {
	const resolvedMeta = {
		insertBreak: [],
		insertData: [],
		insertText: {
			all: [],
			byTrigger: {}
		},
		plugins: {}
	};
	editor.meta.pluginList.forEach((plugin, pluginIndex) => {
		const pluginKey = plugin.key;
		const inputRulesDefinition = plugin.inputRules;
		const definitionRules = typeof inputRulesDefinition === "function" ? inputRulesDefinition({ rule: createInputRuleBuilder() }) : inputRulesDefinition ?? [];
		const configuredRules = plugin.__configuredInputRules ?? [];
		const ruleDefinitions = [...definitionRules, ...configuredRules];
		resolvedMeta.plugins[pluginKey] = { rules: [] };
		ruleDefinitions.forEach((definition, ruleIndex) => {
			if (!definition) return;
			const mergedRule = mergePlugins({}, definition);
			const resolvedRule = {
				...mergedRule,
				id: `${pluginKey}.${ruleIndex}`,
				pluginIndex,
				pluginKey,
				priority: mergedRule.priority ?? plugin.priority,
				ruleIndex
			};
			resolvedMeta.plugins[pluginKey].rules.push(resolvedRule);
			if (resolvedRule.target === "insertText") {
				const triggers = Array.isArray(resolvedRule.trigger) ? [...resolvedRule.trigger] : [resolvedRule.trigger];
				resolvedMeta.insertText.all.push(resolvedRule);
				triggers.forEach((trigger) => {
					if (!resolvedMeta.insertText.byTrigger[trigger]) resolvedMeta.insertText.byTrigger[trigger] = [];
					resolvedMeta.insertText.byTrigger[trigger].push(resolvedRule);
				});
			} else if (resolvedRule.target === "insertBreak") resolvedMeta.insertBreak.push(resolvedRule);
			else if (resolvedRule.target === "insertData") resolvedMeta.insertData.push(resolvedRule);
		});
	});
	const sortRules = (a, b) => {
		if (b.priority !== a.priority) return b.priority - a.priority;
		if (a.pluginIndex !== b.pluginIndex) return a.pluginIndex - b.pluginIndex;
		return a.ruleIndex - b.ruleIndex;
	};
	resolvedMeta.insertBreak.sort(sortRules);
	resolvedMeta.insertData.sort(sortRules);
	resolvedMeta.insertText.all.sort(sortRules);
	Object.values(resolvedMeta.insertText.byTrigger).forEach((rules) => {
		rules.sort(sortRules);
	});
	editor.meta.inputRules = resolvedMeta;
};
const validateRemovedRuntimePlugins = (editor) => {
	const hasAutoformatPlugin = !!editor.plugins.autoformat;
	const hasResolvedInputRules = editor.meta.inputRules.insertBreak.length > 0 || editor.meta.inputRules.insertData.length > 0 || editor.meta.inputRules.insertText.all.length > 0;
	if (hasAutoformatPlugin && hasResolvedInputRules) throw new Error([
		"AutoformatPlugin cannot be used with plugin-owned input rules.",
		"Remove AutoformatPlugin from your editor plugins.",
		"Enable inputRules on the feature plugins you use instead."
	].join(" "));
};
const flattenAndResolvePlugins = (editor, plugins) => {
	const pluginMap = /* @__PURE__ */ new Map();
	const processPlugin = (plugin) => {
		const resolvedPlugin = resolvePlugin(editor, plugin);
		if (resolvedPlugin.key) {
			const existingPlugin = pluginMap.get(resolvedPlugin.key);
			if (existingPlugin) pluginMap.set(resolvedPlugin.key, mergePlugins(existingPlugin, resolvedPlugin));
			else pluginMap.set(resolvedPlugin.key, resolvedPlugin);
		}
		if (resolvedPlugin.plugins && resolvedPlugin.plugins.length > 0) resolvedPlugin.plugins.forEach(processPlugin);
	};
	plugins.forEach(processPlugin);
	return pluginMap;
};
const resolveAndSortPlugins = (editor, plugins) => {
	const pluginMap = flattenAndResolvePlugins(editor, plugins);
	const enabledPlugins = Array.from(pluginMap.values()).filter((plugin) => plugin.enabled !== false);
	enabledPlugins.sort((a, b) => b.priority - a.priority);
	const orderedPlugins = [];
	const visited = /* @__PURE__ */ new Set();
	const visit = (plugin) => {
		if (visited.has(plugin.key)) return;
		visited.add(plugin.key);
		plugin.dependencies?.forEach((depKey) => {
			const depPlugin = pluginMap.get(depKey);
			if (depPlugin) visit(depPlugin);
			else editor.api.debug.warn(`Plugin "${plugin.key}" depends on missing plugin "${depKey}"`, "PLUGIN_DEPENDENCY_MISSING");
		});
		orderedPlugins.push(plugin);
	};
	enabledPlugins.forEach(visit);
	return orderedPlugins;
};
const applyPluginsToEditor = (editor, plugins) => {
	editor.meta.pluginList = plugins;
	editor.plugins = Object.fromEntries(plugins.map((plugin) => [plugin.key, plugin]));
};
const resolvePluginOverrides = (editor) => {
	const applyOverrides = (plugins) => {
		let overriddenPlugins = [...plugins];
		const enabledOverrides = {};
		const componentOverrides = {};
		const pluginOverrides = {};
		for (const plugin of plugins) {
			if (plugin.override.enabled) Object.assign(enabledOverrides, plugin.override.enabled);
			if (plugin.override.components) Object.entries(plugin.override.components).forEach(([key, component]) => {
				if (!componentOverrides[key] || plugin.priority > componentOverrides[key].priority) componentOverrides[key] = {
					component,
					priority: plugin.priority
				};
			});
			if (plugin.override.plugins) Object.entries(plugin.override.plugins).forEach(([key, value]) => {
				pluginOverrides[key] = mergePlugins(pluginOverrides[key], value);
				if (value.enabled !== void 0) enabledOverrides[key] = value.enabled;
			});
		}
		overriddenPlugins = overriddenPlugins.map((p) => {
			let updatedPlugin = { ...p };
			if (pluginOverrides[p.key]) updatedPlugin = mergePlugins(updatedPlugin, pluginOverrides[p.key]);
			if (componentOverrides[p.key] && (!p.render.node && !p.node.component || componentOverrides[p.key].priority > p.priority)) {
				updatedPlugin.render.node = componentOverrides[p.key].component;
				updatedPlugin.node.component = componentOverrides[p.key].component;
			}
			const enabled = enabledOverrides[p.key] ?? updatedPlugin.enabled;
			if (isDefined(enabled)) updatedPlugin.enabled = enabled;
			return updatedPlugin;
		});
		return overriddenPlugins.filter((p) => p.enabled !== false).map((plugin) => ({
			...plugin,
			plugins: applyOverrides(plugin.plugins || [])
		}));
	};
	editor.meta.pluginList = applyOverrides(editor.meta.pluginList);
	editor.plugins = Object.fromEntries(editor.meta.pluginList.map((plugin) => [plugin.key, plugin]));
};
/**
* Enables support for deserializing inserted content from Slate Ast format to
* Slate format while apply a small bug fix.
*/
const AstPlugin = createSlatePlugin({
	key: "ast",
	parser: {
		format: "application/x-slate-fragment",
		deserialize: ({ data }) => {
			const decoded = decodeURIComponent(window.atob(data));
			let parsed;
			try {
				parsed = JSON.parse(decoded);
			} catch {}
			return parsed;
		}
	}
});
const withPlateHistory = ({ editor }) => withHistory(editor);
/** @see {@link withHistory} */
const HistoryPlugin = createSlatePlugin({
	key: "history",
	extendEditor: withPlateHistory
});
const BaseParagraphPlugin = createSlatePlugin({
	key: "p",
	node: { isElement: true },
	parsers: { html: { deserializer: {
		rules: [{ validNodeName: "P" }],
		query: ({ element }) => element.style.fontFamily !== "Consolas"
	} } },
	rules: { merge: { removeEmpty: true } }
});
const withBreakRules = (ctx) => {
	const { editor, tf: { insertBreak } } = ctx;
	const checkMatchRulesOverride = (rule, blockNode, blockPath) => {
		const matchRulesKeys = editor.meta.pluginCache.rules.match;
		for (const key of matchRulesKeys) {
			const overridePlugin = editor.getPlugin({ key });
			if (overridePlugin.rules?.break && overridePlugin.rules?.match?.({
				...ctx,
				node: blockNode,
				path: blockPath,
				rule
			})) return overridePlugin;
		}
		return null;
	};
	const executeBreakAction = (action, blockPath, type) => {
		if (action === "reset") {
			editor.tf.resetBlock({ at: blockPath });
			return true;
		}
		if (action === "exit") {
			editor.tf.insertExitBreak();
			return true;
		}
		if (action === "deleteExit") {
			editor.tf.deleteBackward("character");
			editor.tf.insertExitBreak();
			return true;
		}
		if (action === "lineBreak") {
			editor.tf.insertSoftBreak();
			return true;
		}
		if (action === "lift" && type) return !!editor.tf.liftBlock({
			at: blockPath,
			match: { type }
		});
		return false;
	};
	return { transforms: { insertBreak() {
		if (editor.selection) {
			const block = editor.api.block();
			if (block) {
				const [blockNode, blockPath] = block;
				const breakRules = getPluginByType(editor, blockNode.type)?.rules.break;
				if (editor.api.isCollapsed() && editor.api.isEmpty(editor.selection, { block: true })) {
					const overridePlugin = checkMatchRulesOverride("break.empty", blockNode, blockPath);
					const emptyAction = (overridePlugin?.rules.break ?? breakRules)?.empty;
					const actionType = overridePlugin?.node.type;
					if (executeBreakAction(emptyAction, blockPath, actionType)) return;
				}
				if (editor.api.isCollapsed() && !editor.api.isEmpty(editor.selection, { block: true }) && editor.api.isAt({ end: true })) {
					const range = editor.api.range("before", editor.selection);
					if (range) {
						if (editor.api.string(range) === "\n") {
							const overridePlugin = checkMatchRulesOverride("break.emptyLineEnd", blockNode, blockPath);
							const emptyLineEndAction = (overridePlugin?.rules.break ?? breakRules)?.emptyLineEnd;
							const actionType = overridePlugin?.node.type;
							if (executeBreakAction(emptyLineEndAction, blockPath, actionType)) return;
						}
					}
				}
				const overrideDefaultPlugin = checkMatchRulesOverride("break.default", blockNode, blockPath);
				const defaultAction = (overrideDefaultPlugin?.rules.break ?? breakRules)?.default;
				const defaultActionType = overrideDefaultPlugin?.node.type;
				if (executeBreakAction(defaultAction, blockPath, defaultActionType)) return;
				if ((checkMatchRulesOverride("break.splitReset", blockNode, blockPath)?.rules.break?.splitReset ?? breakRules?.splitReset) && !editor.api.isAt({ blocks: true })) {
					const isAtStart = editor.api.isAt({ start: true });
					insertBreak();
					editor.tf.resetBlock({ at: isAtStart ? blockPath : PathApi.next(blockPath) });
					return;
				}
			}
		}
		insertBreak();
	} } };
};
const withDeleteRules = (ctx) => {
	const { editor, tf: { deleteBackward, deleteForward, deleteFragment } } = ctx;
	const resetMarks = () => {
		if (editor.api.isAt({ start: true })) editor.tf.removeMarks();
	};
	const checkMatchRulesOverride = (rule, blockNode, blockPath) => {
		const matchRulesKeys = editor.meta.pluginCache.rules.match;
		for (const key of matchRulesKeys) {
			const overridePlugin = editor.getPlugin({ key });
			if (overridePlugin.rules?.delete && overridePlugin.rules?.match?.({
				...ctx,
				node: blockNode,
				path: blockPath,
				rule
			})) return overridePlugin;
		}
		return null;
	};
	const executeDeleteAction = (action, blockPath, type) => {
		if (action === "reset") {
			editor.tf.resetBlock({ at: blockPath });
			return true;
		}
		if (action === "lift" && type) return !!editor.tf.liftBlock({
			at: blockPath,
			match: { type }
		});
		return false;
	};
	return { transforms: {
		deleteBackward(unit) {
			if (editor.selection && editor.api.isCollapsed()) {
				const block = editor.api.block();
				if (block) {
					const [blockNode, blockPath] = block;
					const deleteRules = getPluginByType(editor, blockNode.type)?.rules.delete;
					if (editor.api.isAt({ start: true })) {
						const overridePlugin = checkMatchRulesOverride("delete.start", blockNode, blockPath);
						const startAction = (overridePlugin?.rules.delete ?? deleteRules)?.start;
						const actionType = overridePlugin?.node.type;
						if (executeDeleteAction(startAction, blockPath, actionType)) return;
					}
					if (editor.api.isEmpty(editor.selection, { block: true })) {
						const overridePlugin = checkMatchRulesOverride("delete.empty", blockNode, blockPath);
						const emptyAction = (overridePlugin?.rules.delete ?? deleteRules)?.empty;
						const actionType = overridePlugin?.node.type;
						if (executeDeleteAction(emptyAction, blockPath, actionType)) return;
					}
				}
				if (PointApi.equals(editor.selection.anchor, editor.api.start([]))) {
					editor.tf.resetBlock({ at: [0] });
					return;
				}
			}
			deleteBackward(unit);
			resetMarks();
		},
		deleteForward(unit) {
			deleteForward(unit);
			resetMarks();
		},
		deleteFragment(options) {
			if (editor.selection && RangeApi.equals(editor.selection, editor.api.range([]))) {
				editor.tf.reset({
					children: true,
					select: true
				});
				return;
			}
			deleteFragment(options);
			resetMarks();
		}
	} };
};
const withMergeRules = (ctx) => {
	const { editor, tf: { removeNodes } } = ctx;
	const checkMatchRulesOverride = (rule, blockNode, blockPath) => {
		const matchRulesKeys = editor.meta.pluginCache.rules.match;
		for (const key of matchRulesKeys) {
			const overridePlugin = editor.getPlugin({ key });
			if (overridePlugin.rules.merge && overridePlugin.rules?.match?.({
				...ctx,
				node: blockNode,
				path: blockPath,
				rule
			})) return overridePlugin.rules.merge;
		}
		return null;
	};
	return {
		api: { shouldMergeNodes(prevNodeEntry, nextNodeEntry, { reverse } = {}) {
			const [prevNode, prevPath] = prevNodeEntry;
			const [, nextPath] = nextNodeEntry;
			const [curNode, curPath] = reverse ? prevNodeEntry : nextNodeEntry;
			const [targetNode, targetPath] = reverse ? nextNodeEntry : prevNodeEntry;
			if (TextApi.isText(prevNode) && prevNode.text === "" && prevPath.at(-1) !== 0) {
				editor.tf.removeNodes({ at: prevPath });
				return false;
			}
			const shouldRemove = (node, path) => {
				const plugin = getPluginByType(editor, node.type);
				if (!plugin) return true;
				if (!plugin.rules.merge?.removeEmpty) return false;
				if (checkMatchRulesOverride("merge.removeEmpty", node, path)?.removeEmpty === false) return false;
				return true;
			};
			if (ElementApi.isElement(targetNode) && editor.api.isVoid(targetNode)) {
				if (shouldRemove(targetNode, targetPath)) editor.tf.removeNodes({ at: prevPath });
				else if (ElementApi.isElement(curNode) && editor.api.isEmpty(curNode)) editor.tf.removeNodes({ at: curPath });
				return false;
			}
			if (ElementApi.isElement(prevNode) && editor.api.isEmpty(prevNode) && PathApi.isSibling(prevPath, nextPath) && shouldRemove(prevNode, prevPath)) {
				editor.tf.removeNodes({ at: prevPath });
				return false;
			}
			return true;
		} },
		transforms: { removeNodes(options = {}) {
			if (options.event?.type === "mergeNodes" && options.at) {
				const nodeEntry = editor.api.node(options.at);
				if (nodeEntry) {
					const [node, path] = nodeEntry;
					if (ElementApi.isElement(node)) {
						const plugin = getPluginByType(editor, node.type);
						if (plugin) {
							const mergeRules = plugin.rules.merge;
							if (checkMatchRulesOverride("merge.removeEmpty", node, path)?.removeEmpty === false || mergeRules?.removeEmpty === false) return;
						}
					}
				}
			}
			removeNodes(options);
		} }
	};
};
const withNormalizeRules = (ctx) => {
	const { editor, tf: { normalizeNode } } = ctx;
	const checkMatchRulesOverride = (rule, node, path) => {
		const matchRulesKeys = editor.meta.pluginCache.rules.match;
		for (const key of matchRulesKeys) {
			const overridePlugin = editor.getPlugin({ key });
			if (overridePlugin.rules?.normalize && overridePlugin.rules?.match?.({
				...ctx,
				node,
				path,
				rule
			})) return overridePlugin.rules.normalize;
		}
		return null;
	};
	return { transforms: { normalizeNode([node, path]) {
		if (ElementApi.isElement(node) && node.type) {
			const normalizeRules = getPluginByType(editor, node.type)?.rules.normalize;
			if ((checkMatchRulesOverride("normalize.removeEmpty", node, path) || normalizeRules)?.removeEmpty && editor.api.isEmpty(node)) {
				editor.tf.removeNodes({ at: path });
				return;
			}
		}
		normalizeNode([node, path]);
	} } };
};
/**
* Merge and register all the inline types and void types from the plugins and
* options, using `editor.api.isInline`, `editor.api.markableVoid` and
* `editor.api.isVoid`
*/
const withOverrides = ({ api: { isInline, isSelectable, isVoid, markableVoid }, editor }) => {
	return { api: {
		create: { block: (node) => ({
			children: [{ text: "" }],
			type: editor.getType(BaseParagraphPlugin.key),
			...node
		}) },
		isInline(element) {
			return getPluginByType(editor, element.type)?.node.isInline ? true : isInline(element);
		},
		isSelectable(element) {
			return getPluginByType(editor, element.type)?.node.isSelectable === false ? false : isSelectable(element);
		},
		isVoid(element) {
			return getPluginByType(editor, element.type)?.node.isVoid ? true : isVoid(element);
		},
		markableVoid(element) {
			return getPluginByType(editor, element.type)?.node.isMarkableVoid ? true : markableVoid(element);
		}
	} };
};
/** Override the editor api and transforms based on the plugins. */
const OverridePlugin = createSlatePlugin({ key: "override" }).overrideEditor(withOverrides).overrideEditor(withBreakRules).overrideEditor(withDeleteRules).overrideEditor(withMergeRules).overrideEditor(withNormalizeRules);
/** Pipe preInsert then insertFragment. */
const pipeInsertFragment = (editor, injectedPlugins, { fragment, ...options }) => {
	editor.tf.withoutNormalizing(() => {
		injectedPlugins.some((p) => p.parser?.preInsert?.({
			...getEditorPlugin(editor, p),
			fragment,
			...options
		}) === true);
		editor.tf.insertFragment(fragment);
	});
};
/** Pipe editor.tf.insertData.transformData */
const pipeTransformData = (editor, plugins, { data, ...options }) => {
	plugins.forEach((p) => {
		const transformData = p.parser?.transformData;
		if (!transformData) return;
		data = transformData({
			...getEditorPlugin(editor, p),
			data,
			...options
		});
	});
	return data;
};
/** Pipe editor.tf.insertData.transformFragment */
const pipeTransformFragment = (editor, plugins, { fragment, ...options }) => {
	plugins.forEach((p) => {
		const transformFragment = p.parser?.transformFragment;
		if (!transformFragment) return;
		fragment = transformFragment({
			fragment,
			...options,
			...getEditorPlugin(editor, p)
		});
	});
	return fragment;
};
/** Recursively apply an operation to children nodes with a query. */
const applyDeepToNodes = ({ apply, node, path = [], query, source }) => {
	if (queryNode([node, path], query)) if (typeof source === "function") apply(node, source());
	else apply(node, source);
	if (!NodeApi.isAncestor(node)) return;
	node.children.forEach((child, index) => {
		applyDeepToNodes({
			apply,
			node: child,
			path: path.concat([index]),
			query,
			source
		});
	});
};
const isSlateVoid = (element) => element.dataset.slateVoid === "true";
const isSlateElement = (element) => element.dataset.slateNode === "element";
const isSlateText = (element) => element.dataset.slateNode === "text";
const isSlateString = (element) => element.dataset.slateString === "true";
const isSlateLeaf = (element) => element.dataset.slateLeaf === "true";
const isSlateNode = (element) => isSlateLeaf(element) || isSlateElement(element) || isSlateVoid(element) || isSlateString(element) || isSlateText(element);
const isSlatePluginNode = (element, pluginKey) => element.classList.contains(`slate-${pluginKey}`);
/**
* Get all plugins having a defined `inject.plugins[plugin.key]`. It includes
* `plugin` itself.
*/
const getInjectedPlugins = (editor, plugin) => {
	const injectedPlugins = [];
	[...editor.meta.pluginList].reverse().forEach((p) => {
		const injectedPlugin = p.inject.plugins?.[plugin.key];
		if (injectedPlugin) injectedPlugins.push(injectedPlugin);
	});
	return [plugin, ...injectedPlugins];
};
/** Recursively merge a source object to children nodes with a query. */
const mergeDeepToNodes = (options) => {
	applyDeepToNodes({
		...options,
		apply: import_merge.default
	});
};
/**
* When the cursor is at a mark edge, this function returns the inward node and
* the outward node (if any). If the cursor is at the start of the text, then
* the node before the text is returned. If the cursor is at the end of the
* text, then the node after the text is returned. Otherwise, null is returned.
*/
const getEdgeNodes = (editor) => {
	if (!editor.api.isCollapsed()) return null;
	const cursor = editor.selection.anchor;
	const textRange = editor.api.range(cursor.path);
	if (!textRange) return null;
	const edge = editor.api.isStart(cursor, textRange) ? "start" : editor.api.isEnd(cursor, textRange) ? "end" : null;
	if (!edge) return null;
	const parent = NodeApi.parent(editor, cursor.path) ?? null;
	/** Inline elements */
	const isAffinityInlineElement = (() => {
		if (!parent || !ElementApi.isElement(parent)) return false;
		const parentAffinity = getPluginByType(editor, parent.type)?.rules.selection?.affinity;
		return parentAffinity === "hard" || parentAffinity === "directional";
	})();
	const nodeEntry = isAffinityInlineElement ? [parent, PathApi.parent(cursor.path)] : [NodeApi.get(editor, cursor.path), cursor.path];
	if (edge === "start" && cursor.path.at(-1) === 0 && !isAffinityInlineElement) return [null, nodeEntry];
	const siblingPath = edge === "end" ? import_dist.Path.next(nodeEntry[1]) : import_dist.Path.previous(nodeEntry[1]);
	const siblingNode = NodeApi.get(editor, siblingPath);
	const siblingEntry = siblingNode ? [siblingNode, siblingPath] : null;
	return edge === "end" ? [nodeEntry, siblingEntry] : [siblingEntry, nodeEntry];
};
const getMarkBoundaryAffinity = (editor, markBoundary) => {
	const { marks, selection } = editor;
	if (!selection) return;
	const marksMatchLeaf = (leaf) => marks && (0, import_isEqual.default)(NodeApi.extractProps(leaf), marks) && Object.keys(marks).length > 1;
	const [backwardLeafEntry, forwardLeafEntry] = markBoundary;
	if (!backwardLeafEntry || !forwardLeafEntry) {
		const leafEntry = backwardLeafEntry || forwardLeafEntry;
		if (!marks || marksMatchLeaf(leafEntry[0])) return leafEntry === backwardLeafEntry ? "backward" : "forward";
		return;
	}
	const marksDirection = marks && (() => {
		if (backwardLeafEntry && marksMatchLeaf(backwardLeafEntry[0])) return "backward";
		if (forwardLeafEntry && marksMatchLeaf(forwardLeafEntry[0])) return "forward";
		return null;
	})();
	const selectionDirection = selection.anchor.offset === 0 ? "forward" : "backward";
	if (selectionDirection === "backward" && marksDirection === "forward") return "forward";
	if (import_dist$2.IS_FIREFOX && selectionDirection === "forward" && marksDirection !== "backward") return "forward";
	return "backward";
};
const isNodeAffinity = (editor, node, affinity) => {
	const marks = Object.keys(NodeApi.extractProps(node));
	return (ElementApi.isElement(node) ? [node.type] : marks).some((type) => getPluginByType(editor, type)?.rules.selection?.affinity === affinity);
};
const isNodesAffinity = (editor, edgeNodes, affinity) => {
	const [backwardLeafEntry, forwardLeafEntry] = edgeNodes;
	return backwardLeafEntry && isNodeAffinity(editor, backwardLeafEntry[0], affinity) || forwardLeafEntry && isNodeAffinity(editor, forwardLeafEntry[0], affinity);
};
const setAffinitySelection = (editor, edgeNodes, affinity) => {
	const setMarks = (marks) => {
		editor.marks = marks;
		editor.api.onChange();
	};
	const select = (point) => {
		editor.tf.setSelection({
			anchor: point,
			focus: point
		});
	};
	const [before, after] = edgeNodes;
	if (affinity === "backward") {
		if (before === null) {
			setMarks({});
			return;
		}
		const beforeEnd = editor.api.end(before[1]);
		if (beforeEnd) select(beforeEnd);
		if (ElementApi.isElement(before[0])) return;
		setMarks(null);
		return;
	}
	if (before === null) {
		setMarks(null);
		return;
	}
	if (after === null) {
		setMarks({});
		return;
	}
	select(editor.api.end(before[1]));
	if (ElementApi.isElement(after[0])) return;
	setMarks(NodeApi.extractProps(after[0]));
};
const AffinityPlugin = createTSlatePlugin({ key: "affinity" }).overrideEditor(({ editor, tf: { deleteBackward, insertText, move } }) => ({ transforms: {
	deleteBackward: (unit) => {
		const apply = () => {
			if (unit === "character" && editor.api.isCollapsed()) {
				const [start] = getEdgeNodes(editor) ?? [null];
				const startText = start && (TextApi.isText(start[0]) ? start[0].text : NodeApi.string(start[0]));
				deleteBackward(unit);
				const edgeNodes = getEdgeNodes(editor);
				if (edgeNodes && isNodesAffinity(editor, edgeNodes, "directional") && !hasElement(edgeNodes)) setAffinitySelection(editor, edgeNodes, startText && startText.length > 1 ? "backward" : "forward");
				return true;
			}
		};
		if (apply()) return;
		deleteBackward(unit);
	},
	insertText(text, options) {
		/** This will be computed only for text nodes with marks. */
		const applyOutwardAffinity = () => {
			if (!editor.selection || editor.api.isExpanded()) return;
			const textPath = editor.selection.focus.path;
			const textNode = NodeApi.get(editor, textPath);
			if (!textNode) return;
			const outwardMarks = Object.keys(NodeApi.extractProps(textNode)).filter((type) => getPluginByType(editor, type)?.rules.selection?.affinity === "outward");
			if (!outwardMarks.length || !editor.api.isEnd(editor.selection.focus, textPath)) return;
			const nextPoint = editor.api.start(textPath, { next: true });
			const marksToRemove = [];
			let nextTextNode = null;
			if (nextPoint) {
				const nextTextPath = nextPoint.path;
				nextTextNode = NodeApi.get(editor, nextTextPath) || null;
			}
			for (const markKey of outwardMarks) {
				if (!textNode[markKey]) continue;
				if (!nextTextNode?.[markKey]) marksToRemove.push(markKey);
			}
			if (marksToRemove.length > 0) editor.tf.removeMarks(marksToRemove);
		};
		applyOutwardAffinity();
		return insertText(text, options);
	},
	move: (options) => {
		const apply = () => {
			const { distance = 1, reverse = false, unit = "character" } = options || {};
			if (unit === "character" && distance === 1 && editor.api.isCollapsed()) {
				const preEdgeNodes = getEdgeNodes(editor);
				if (preEdgeNodes && isNodesAffinity(editor, preEdgeNodes, "hard")) {
					if (preEdgeNodes && preEdgeNodes[reverse ? 0 : 1] === null && getMarkBoundaryAffinity(editor, preEdgeNodes) === (reverse ? "forward" : "backward")) {
						setAffinitySelection(editor, preEdgeNodes, reverse ? "backward" : "forward");
						return true;
					}
					move({
						...options,
						unit: "offset"
					});
					return true;
				}
				move(options);
				const postEdgeNodes = getEdgeNodes(editor);
				/**
				* If the move places the cursor at a mark boundary, then the affinity
				* should be set to the direction the cursor came from.
				*/
				if (postEdgeNodes && isNodesAffinity(editor, postEdgeNodes, "directional") && !hasElement(postEdgeNodes)) setAffinitySelection(editor, postEdgeNodes, reverse ? "forward" : "backward");
				return true;
			}
		};
		if (apply()) return;
		move(options);
	}
} }));
const hasElement = (edgeNodes) => {
	const [before, after] = edgeNodes;
	return before && ElementApi.isElement(before[0]) || after && ElementApi.isElement(after[0]);
};
const withChunking = ({ editor, getOptions }) => {
	const { chunkSize, query } = getOptions();
	editor.getChunkSize = (ancestor) => query(ancestor) ? chunkSize : null;
	return {};
};
const ChunkingPlugin = createTSlatePlugin({
	key: "chunking",
	options: {
		chunkSize: 1e3,
		contentVisibilityAuto: true,
		query: NodeApi.isEditor
	}
}).overrideEditor(withChunking);
var PlateError = class extends Error {
	type;
	constructor(message, type = "DEFAULT") {
		super(`[${type}] ${message}`);
		this.name = "PlateError";
		this.type = type;
	}
};
const DebugPlugin = createTSlatePlugin({
	key: "debug",
	options: {
		isProduction: process.env.NODE_ENV === "production",
		logger: {
			error: (message, type, details) => console.error(`${type ? `[${type}] ` : ""}${message}`, details),
			info: (message, type, details) => console.info(`${type ? `[${type}] ` : ""}${message}`, details),
			log: (message, type, details) => console.log(`${type ? `[${type}] ` : ""}${message}`, details),
			warn: (message, type, details) => console.warn(`${type ? `[${type}] ` : ""}${message}`, details)
		},
		logLevel: process.env.NODE_ENV === "production" ? "error" : "log",
		throwErrors: true
	}
}).extendEditorApi(({ getOptions }) => {
	const logLevels = [
		"error",
		"warn",
		"info",
		"log"
	];
	const log = (level, message, type, details) => {
		if (process.env.NODE_ENV === "production") return;
		const options = getOptions();
		if (options.isProduction && level === "log") return;
		if (logLevels.indexOf(level) <= logLevels.indexOf(options.logLevel)) {
			if (level === "error" && options.throwErrors) throw new PlateError(message, type);
			options.logger[level]?.(message, type, details);
		}
	};
	return { debug: {
		error: (message, type, details) => log("error", message, type, details),
		info: (message, type, details) => log("info", message, type, details),
		log: (message, type, details) => log("log", message, type, details),
		warn: (message, type, details) => log("warn", message, type, details)
	} };
});
const withScrolling = (editor, fn, options) => {
	const prevOptions = editor.getOptions(DOMPlugin);
	const prevAutoScroll = AUTO_SCROLL.get(editor) ?? false;
	if (options) {
		const scrollOptions = typeof options.scrollOptions === "object" && options.scrollOptions ? {
			...typeof prevOptions.scrollOptions === "object" ? prevOptions.scrollOptions : {},
			...(0, import_omitBy.default)(options.scrollOptions, import_isUndefined.default)
		} : options.scrollOptions ?? prevOptions.scrollOptions;
		const ops = {
			...prevOptions,
			scrollOperations: {
				...prevOptions.scrollOperations,
				...(0, import_omitBy.default)(options.operations ?? {}, import_isUndefined.default)
			},
			scrollOptions,
			...(0, import_omitBy.default)({ scrollMode: options.mode }, import_isUndefined.default)
		};
		editor.setOptions(DOMPlugin, ops);
	}
	AUTO_SCROLL.set(editor, true);
	try {
		fn();
	} finally {
		AUTO_SCROLL.set(editor, prevAutoScroll);
		editor.setOptions(DOMPlugin, prevOptions);
	}
};
const AUTO_SCROLL = /* @__PURE__ */ new WeakMap();
/**
* Placeholder plugin for DOM interaction, that could be replaced with
* ReactPlugin.
*/
const DOMPlugin = createTSlatePlugin({
	key: "dom",
	options: {
		scrollMode: "last",
		scrollOperations: {
			insert_node: true,
			insert_text: true
		},
		scrollOptions: { scrollMode: "if-needed" }
	}
}).extendEditorApi(({ editor }) => ({ isScrolling: () => AUTO_SCROLL.get(editor) ?? false })).extendEditorTransforms(({ editor }) => ({ withScrolling: bindFirst(withScrolling, editor) })).overrideEditor(({ api, editor, getOption, tf: { apply } }) => ({ transforms: { apply(operation) {
	if (api.isScrolling()) {
		apply(operation);
		const scrollOperations = getOption("scrollOperations");
		if (!scrollOperations[operation.type]) return;
		const matched = editor.operations.filter((op) => !!scrollOperations[op.type]);
		if (matched.length === 0) return;
		const targetOp = getOption("scrollMode") === "first" ? matched[0] : matched.at(-1);
		if (!targetOp) return;
		const { offset, path } = targetOp.path ? targetOp : {};
		if (!path) return;
		const scrollOptions = getOption("scrollOptions");
		const scrollTarget = {
			offset: offset ?? 0,
			path
		};
		api.scrollIntoView(scrollTarget, scrollOptions);
		return;
	}
	return apply(operation);
} } })).overrideEditor(({ editor, tf: { apply } }) => ({ transforms: { apply(operation) {
	if (operation.type === "set_selection") {
		const { properties } = operation;
		editor.dom.prevSelection = properties;
		apply(operation);
		editor.dom.currentKeyboardEvent = null;
		return;
	}
	apply(operation);
} } }));
const isHtmlElement = (node) => node.nodeType === Node.ELEMENT_NODE;
const isHtmlText = (node) => node.nodeType === Node.TEXT_NODE;
/**
* # Methodology
*
* ## Step 1. Get the list of all standard tag names
*
* Go to https://developer.mozilla.org/en-US/docs/Web/HTML/Element and run the
* following in the console to generate a JSON array of tag names:
*
* ```js
* JSON.stringify(
*   Array.from(document.querySelectorAll('article table td:first-child'))
*     .map((td) => {
*       const body = document.createElement('body');
*       body.innerHTML = td.textContent;
*       return body.firstChild?.tagName;
*     })
*     .filter((tagName) => tagName)
* );
* ```
*
* Output (as of 2023-11-06):
*
* ```json
* '["BASE","LINK","META","STYLE","TITLE","ADDRESS","ARTICLE","ASIDE","FOOTER","HEADER","H1","HGROUP","MAIN","NAV","SECTION","SEARCH","BLOCKQUOTE","DD","DIV","DL","DT","FIGCAPTION","FIGURE","HR","LI","MENU","OL","P","PRE","UL","A","ABBR","B","BDI","BDO","BR","CITE","CODE","DATA","DFN","EM","I","KBD","MARK","Q","RP","RT","RUBY","S","SAMP","SMALL","SPAN","STRONG","SUB","SUP","TIME","U","VAR","WBR","AREA","AUDIO","IMG","MAP","TRACK","VIDEO","EMBED","IFRAME","OBJECT","PICTURE","PORTAL","SOURCE","svg","math","CANVAS","NOSCRIPT","SCRIPT","DEL","INS","TABLE","BUTTON","DATALIST","FIELDSET","FORM","INPUT","LABEL","LEGEND","METER","OPTGROUP","OPTION","OUTPUT","PROGRESS","SELECT","TEXTAREA","DETAILS","DIALOG","SUMMARY","SLOT","TEMPLATE","ACRONYM","BIG","CENTER","CONTENT","DIR","FONT","IMG","MARQUEE","MENUITEM","NOBR","NOEMBED","NOFRAMES","PARAM","PLAINTEXT","RB","RTC","SHADOW","STRIKE","TT","XMP"]'
* ```
*
* ## Step 2. For each tag name, determine the default browser style
*
* Open an empty HTML file in the browser and run the following in the console:
*
* ```js
* const tagNames = JSON.parse(<JSON string from step 1>);
*
* JSON.stringify(
*   tagNames.filter((tagName) => {
*     const element = document.createElement(tagName);
*     document.body.appendChild(element);
*     const display = window.getComputedStyle(element).display;
*     element.remove();
*     return display.startsWith('inline');
*   })
* );
* ```
*
* Place the result in the array below (accurate as of 2023-11-06).
*/
const inlineTagNames = /* @__PURE__ */ new Set([
	"A",
	"ABBR",
	"ACRONYM",
	"B",
	"BDI",
	"BDO",
	"BIG",
	"BR",
	"BUTTON",
	"CANVAS",
	"CITE",
	"CODE",
	"CONTENT",
	"DATA",
	"DEL",
	"DFN",
	"EM",
	"EMBED",
	"FONT",
	"I",
	"IFRAME",
	"IMG",
	"IMG",
	"INPUT",
	"INS",
	"KBD",
	"LABEL",
	"MAP",
	"MARK",
	"MARQUEE",
	"math",
	"MENUITEM",
	"METER",
	"NOBR",
	"OBJECT",
	"OUTPUT",
	"PICTURE",
	"PORTAL",
	"PROGRESS",
	"Q",
	"S",
	"SAMP",
	"SELECT",
	"SHADOW",
	"SMALL",
	"SOURCE",
	"SPAN",
	"STRIKE",
	"STRONG",
	"SUB",
	"SUP",
	"svg",
	"TEXTAREA",
	"TIME",
	"TRACK",
	"TT",
	"U",
	"VAR",
	"VIDEO",
	"WBR"
]);
const isHtmlInlineElement = (node) => {
	if (!isHtmlElement(node)) return false;
	const element = node;
	const tagNameIsInline = inlineTagNames.has(element.tagName);
	/**
	* Valid display values include 'inline flow'. We only care about the first
	* part.
	*/
	const displayProperty = element.style.display.split(" ")[0];
	if (displayProperty === "") return tagNameIsInline;
	if (displayProperty.startsWith("inline")) return true;
	if (displayProperty === "inherit" && element.parentElement) return isHtmlInlineElement(element.parentElement);
	/**
	* Handle all special values manually, so that any unhandled values can be
	* assumed to be block.
	*
	* Note: Ideally, content inside `display: none` elements should not be
	* parsed. However, if such elements are parsed, it's best for their inline or
	* block status to be left unchanged.
	*/
	if ([
		"contents",
		"initial",
		"none",
		"revert",
		"revert-layer",
		"unset"
	].includes(displayProperty)) return tagNameIsInline;
	return false;
};
const isHtmlBlockElement = (node) => {
	if (!isHtmlElement(node)) return false;
	return !isHtmlInlineElement(node);
};
const LEADING_WHITESPACE_REGEX = /^\s+/;
const TRAILING_NEWLINE_REGEX = /\n$/;
const collapseString = (text, { shouldCollapseWhiteSpace = true, trimEnd = "collapse", trimStart = "collapse", whiteSpaceIncludesNewlines = true } = {}) => {
	let result = text;
	if (trimStart === "all") result = result.replace(LEADING_WHITESPACE_REGEX, "");
	if (trimEnd === "single-newline") result = result.replace(TRAILING_NEWLINE_REGEX, "");
	if (shouldCollapseWhiteSpace) if (whiteSpaceIncludesNewlines) result = result.replaceAll(/\s+/g, " ");
	else {
		result = result.replaceAll(/[^\S\n\r]+/g, " ");
		/**
		* Trim horizontal whitespace from the start and end of lines (behavior of
		* pre-line).
		*/
		result = result.replaceAll(/^[^\S\n\r]+/gm, "");
		result = result.replaceAll(/[^\S\n\r]+$/gm, "");
	}
	return result;
};
const isLastNonEmptyTextOfInlineFormattingContext = (initialText) => {
	let currentNode = initialText;
	while (true) {
		if (currentNode.nextSibling) currentNode = currentNode.nextSibling;
		else {
			currentNode = currentNode.parentElement;
			if (currentNode && isHtmlBlockElement(currentNode)) return true;
			currentNode = currentNode?.nextSibling || null;
		}
		if (!currentNode) return true;
		if (isHtmlBlockElement(currentNode)) return true;
		if ((currentNode.textContent || "").length > 0) return false;
	}
};
const upsertInlineFormattingContext = (state) => {
	if (state.inlineFormattingContext) state.inlineFormattingContext.atStart = false;
	else state.inlineFormattingContext = {
		atStart: true,
		lastHasTrailingWhiteSpace: false
	};
};
const endInlineFormattingContext = (state) => {
	state.inlineFormattingContext = null;
};
const collapseWhiteSpaceText = (text, state) => {
	const textContent = text.textContent || "";
	const isWhiteSpaceOnly = textContent.trim() === "";
	/**
	* Do not start an inline formatting context with a text node containing only
	* white space.
	*/
	if (state.inlineFormattingContext || !isWhiteSpaceOnly) upsertInlineFormattingContext(state);
	const { whiteSpaceRule } = state;
	/**
	* Note: Due to the way HTML strings are parsed in htmlStringToDOMNode, up to
	* one newline is already trimmed from the start of text nodes inside <pre>
	* elements. If we do so again here, we may remove too many newlines. This
	* only applies to actual <pre> elements, not elements with the white-space
	* CSS property.
	*/
	const trimStart = (() => {
		if (whiteSpaceRule !== "normal") return "collapse";
		if (!state.inlineFormattingContext || state.inlineFormattingContext.atStart || state.inlineFormattingContext.lastHasTrailingWhiteSpace) return "all";
		return "collapse";
	})();
	const trimEnd = (() => {
		if (whiteSpaceRule === "normal") return "collapse";
		if (isLastNonEmptyTextOfInlineFormattingContext(text)) return "single-newline";
		return "collapse";
	})();
	const shouldCollapseWhiteSpace = {
		normal: true,
		pre: false,
		"pre-line": true
	}[whiteSpaceRule];
	const collapsedTextContent = collapseString(textContent || "", {
		shouldCollapseWhiteSpace,
		trimEnd,
		trimStart,
		whiteSpaceIncludesNewlines: whiteSpaceRule !== "pre-line"
	});
	if (state.inlineFormattingContext && shouldCollapseWhiteSpace) state.inlineFormattingContext.lastHasTrailingWhiteSpace = collapsedTextContent.endsWith(" ");
	text.textContent = collapsedTextContent;
};
const collapseWhiteSpaceNode = (node, state) => {
	if (isHtmlElement(node)) {
		collapseWhiteSpaceElement(node, state);
		return;
	}
	if (isHtmlText(node)) {
		collapseWhiteSpaceText(node, state);
		return;
	}
	collapseWhiteSpaceChildren(node, state);
};
const collapseWhiteSpaceChildren = (node, state) => {
	const childNodes = Array.from(node.childNodes);
	for (const childNode of childNodes) collapseWhiteSpaceNode(childNode, state);
};
const inferWhiteSpaceRule = (element) => {
	const whiteSpaceProperty = element.style.whiteSpace;
	switch (whiteSpaceProperty) {
		case "break-spaces":
		case "pre":
		case "pre-wrap": return "pre";
		case "normal":
		case "nowrap": return "normal";
		case "pre-line": return "pre-line";
	}
	if (element.tagName === "PRE") return "pre";
	if (whiteSpaceProperty === "initial") return "normal";
	return null;
};
/**
* Note: We do not want to start an inline formatting context until we encounter
* a text node.
*/
const collapseWhiteSpaceElement = (element, state) => {
	const isInlineElement = isHtmlInlineElement(element);
	const previousWhiteSpaceRule = state.whiteSpaceRule;
	const inferredWhiteSpaceRule = inferWhiteSpaceRule(element);
	if (inferredWhiteSpaceRule) state.whiteSpaceRule = inferredWhiteSpaceRule;
	if (!isInlineElement) endInlineFormattingContext(state);
	collapseWhiteSpaceChildren(element, state);
	if (!isInlineElement) endInlineFormattingContext(state);
	state.whiteSpaceRule = previousWhiteSpaceRule;
};
const collapseWhiteSpace = (element) => {
	const clonedElement = element.cloneNode(true);
	collapseWhiteSpaceElement(clonedElement, {
		inlineFormattingContext: null,
		whiteSpaceRule: "normal"
	});
	return clonedElement;
};
const deserializeHtmlNodeChildren = (editor, node, isSlateParent = false) => Array.from(node.childNodes).flatMap((child) => {
	if (child.nodeType === 1 && !isSlateNode(child) && isSlateParent) return deserializeHtmlNodeChildren(editor, child, isSlateParent);
	return deserializeHtmlNode(editor)(child);
});
/** Deserialize HTML body element to Fragment. */
const htmlBodyToFragment = (editor, element) => {
	if (element.nodeName === "BODY") return (0, import_dist$1.jsx)("fragment", {}, deserializeHtmlNodeChildren(editor, element));
};
/** Deserialize HTML to break line. */
const htmlBrToNewLine = (node) => {
	if (node.nodeName === "BR") return "\n";
};
const getDefaultNodeProps = ({ element, type }) => {
	if (!isSlatePluginNode(element, type) && !isSlateLeaf(element)) return;
	const dataAttributes = {};
	Object.entries(element.dataset).forEach(([key, value]) => {
		if (key.startsWith("slate") && value && ![
			"slateInline",
			"slateLeaf",
			"slateNode",
			"slateVoid"
		].includes(key)) {
			const attributeKey = key.slice(5).charAt(0).toLowerCase() + key.slice(6);
			if (value === void 0) return;
			let parsedValue = value;
			if (value === "true") parsedValue = true;
			else if (value === "false") parsedValue = false;
			else if (!Number.isNaN(Number(value))) parsedValue = Number(value);
			dataAttributes[attributeKey] = parsedValue;
		}
	});
	if (Object.keys(dataAttributes).length > 0) return dataAttributes;
};
const getDataNodeProps = ({ editor, element, plugin }) => {
	const toNodeProps = plugin.parsers.html?.deserializer?.toNodeProps;
	const defaultNodeProps = plugin.parsers.html?.deserializer?.disableDefaultNodeProps ?? false ? {} : getDefaultNodeProps({
		...getEditorPlugin(editor, plugin),
		element
	});
	if (!toNodeProps) return defaultNodeProps;
	const customNodeProps = toNodeProps({
		...getEditorPlugin(editor, plugin),
		element
	}) ?? {};
	return {
		...defaultNodeProps,
		...customNodeProps
	};
};
/**
* Get a deserializer and add default rules for deserializing plate static
* elements
*/
const getDeserializedWithStaticRules = (plugin) => {
	let deserializer = plugin.parsers?.html?.deserializer;
	const rules = deserializer?.rules ?? [];
	const staticRules = rules.some((rule) => rule.validClassName?.includes(`slate-${plugin.key}`)) ? rules : [{
		validClassName: `slate-${plugin.key}`,
		validNodeName: "*"
	}, ...rules];
	if (!deserializer) deserializer = { rules: staticRules };
	deserializer.rules = staticRules;
	return deserializer;
};
/** Get a deserializer by type, node names, class names and styles. */
const pluginDeserializeHtml = (editor, plugin, { deserializeLeaf, element: el }) => {
	const { node: { isElement: isElementRoot, isLeaf: isLeafRoot } } = plugin;
	const deserializer = getDeserializedWithStaticRules(plugin);
	if (!deserializer) return;
	const { attributeNames, isElement: isElementRule, isLeaf: isLeafRule, query, rules } = deserializer;
	let { parse } = deserializer;
	const isElement = isElementRule || isElementRoot;
	const isLeaf = isLeafRule || isLeafRoot;
	if (!deserializeLeaf && !isElement) return;
	if (deserializeLeaf && !isLeaf) return;
	if (rules) {
		if (!rules.some(({ validAttribute, validClassName, validNodeName = "*", validStyle }) => {
			if (validNodeName) {
				const validNodeNames = (0, import_castArray.default)(validNodeName);
				if (validNodeNames.length > 0 && !validNodeNames.includes(el.nodeName) && validNodeName !== "*") return false;
			}
			if (validClassName && !el.classList.contains(validClassName)) return false;
			if (validStyle) for (const [key, value] of Object.entries(validStyle)) {
				if (!(0, import_castArray.default)(value).includes(el.style[key]) && value !== "*") return false;
				if (value === "*" && !el.style[key]) return false;
				const defaultNodeValue = plugin.inject.nodeProps?.defaultNodeValue;
				if (defaultNodeValue && defaultNodeValue === el.style[key]) return false;
			}
			if (validAttribute) if (typeof validAttribute === "string") {
				if (!el.getAttributeNames().includes(validAttribute)) return false;
			} else for (const [attributeName, attributeValue] of Object.entries(validAttribute)) {
				const attributeValues = (0, import_castArray.default)(attributeValue);
				const elAttribute = el.getAttribute(attributeName);
				if (!isDefined(elAttribute) || !attributeValues.includes(elAttribute)) return false;
			}
			return true;
		})) return;
	}
	if (query && !query({
		...getEditorPlugin(editor, plugin),
		element: el
	})) return;
	if (!parse) if (isElement) parse = ({ type }) => ({ type });
	else if (isLeaf) parse = ({ type }) => ({ [type]: true });
	else return;
	const parsedNode = (() => {
		if (isSlateNode(el)) return {};
		return parse({
			...getEditorPlugin(editor, plugin),
			element: el,
			node: {}
		}) ?? {};
	})();
	const dataNodeProps = getDataNodeProps({
		editor,
		element: el,
		plugin
	});
	let node = {
		...parsedNode,
		...dataNodeProps
	};
	if (Object.keys(node).length === 0) return;
	getInjectedPlugins(editor, plugin).forEach((injectedPlugin) => {
		const res = injectedPlugin.parsers?.html?.deserializer?.parse?.({
			...getEditorPlugin(editor, plugin),
			element: el,
			node
		});
		if (res && !isSlateNode(el)) node = {
			...node,
			...res
		};
	});
	if (attributeNames) {
		const elementAttributes = {};
		const elementAttributeNames = el.getAttributeNames();
		for (const elementAttributeName of elementAttributeNames) if (attributeNames.includes(elementAttributeName)) elementAttributes[elementAttributeName] = el.getAttribute(elementAttributeName);
		if (Object.keys(elementAttributes).length > 0) node.attributes = elementAttributes;
	}
	return {
		...deserializer,
		node
	};
};
const pipeDeserializeHtmlElement = (editor, element) => {
	let result;
	[...editor.meta.pluginList].reverse().some((plugin) => {
		result = pluginDeserializeHtml(editor, plugin, { element });
		return !!result;
	});
	return result;
};
/** Deserialize HTML to Element. */
const htmlElementToElement = (editor, element, isSlate = false) => {
	const deserialized = pipeDeserializeHtmlElement(editor, element);
	if (deserialized) {
		const { node, withoutChildren } = deserialized;
		let descendants = node.children ?? deserializeHtmlNodeChildren(editor, element, isSlate);
		if (descendants.length === 0 || withoutChildren || isSlateVoid(element)) descendants = [{ text: "" }];
		return (0, import_dist$1.jsx)("element", node, descendants);
	}
};
const pipeDeserializeHtmlLeaf = (editor, element) => {
	let node = {};
	[...editor.meta.pluginList].reverse().forEach((plugin) => {
		const deserialized = pluginDeserializeHtml(editor, plugin, {
			deserializeLeaf: true,
			element
		});
		if (!deserialized) return;
		node = {
			...node,
			...deserialized.node
		};
	});
	return node;
};
/**
* Deserialize HTML to Descendant[] with marks on Text. Build the leaf from the
* leaf deserializers of each plugin.
*/
const htmlElementToLeaf = (editor, element) => {
	const node = pipeDeserializeHtmlLeaf(editor, element);
	return deserializeHtmlNodeChildren(editor, element).reduce((arr, child) => {
		if (!child) return arr;
		if (ElementApi.isElement(child)) {
			if (Object.keys(node).length > 0) mergeDeepToNodes({
				node: child,
				query: { filter: ([n]) => TextApi.isText(n) },
				source: node
			});
			arr.push(child);
		} else {
			const attributes = { ...node };
			if (TextApi.isText(child) && child.text) Object.keys(attributes).forEach((key) => {
				if (attributes[key] && child[key]) attributes[key] = child[key];
			});
			arr.push((0, import_dist$1.jsx)("text", attributes, child));
		}
		return arr;
	}, []);
};
/** Deserialize HTML text node to text. */
const htmlTextNodeToString = (node) => {
	if (isHtmlText(node)) {
		if (node.parentElement?.dataset.platePreventDeserialization) return "";
		return node.textContent || "";
	}
};
/** Check if a BR tag should be converted to an empty paragraph. */
const shouldBrBecomeEmptyParagraph = (node) => {
	if (node.nodeName !== "BR") return false;
	if (node.className === "Apple-interchange-newline") return false;
	const parent = node.parentElement;
	if (!parent) return false;
	if (parent.tagName === "P" || parent.tagName === "SPAN") return false;
	const hasAdjacentText = () => {
		let sibling = node.previousSibling;
		while (sibling) {
			if (sibling.nodeType === Node.TEXT_NODE && sibling.textContent?.trim()) return true;
			sibling = sibling.previousSibling;
		}
		sibling = node.nextSibling;
		while (sibling) {
			if (sibling.nodeType === Node.TEXT_NODE && sibling.textContent?.trim()) return true;
			sibling = sibling.nextSibling;
		}
		return false;
	};
	if (hasAdjacentText()) return false;
	return true;
};
/** Deserialize HTML element or child node. */
const deserializeHtmlNode = (editor) => (node) => {
	const textNode = htmlTextNodeToString(node);
	if (textNode) return textNode;
	if (!isHtmlElement(node)) return null;
	if (shouldBrBecomeEmptyParagraph(node)) return {
		children: [{ text: "" }],
		type: editor.getType("p")
	};
	if (node.nodeName === "BR" && node.className === "Apple-interchange-newline") return null;
	const breakLine = htmlBrToNewLine(node);
	if (breakLine) return breakLine;
	const fragment = htmlBodyToFragment(editor, node);
	if (fragment) return fragment;
	const element = htmlElementToElement(editor, node, isSlateNode(node));
	if (element) return element;
	return htmlElementToLeaf(editor, node);
};
/** Deserialize HTML element to fragment. */
const deserializeHtmlElement = (editor, element) => deserializeHtmlNode(editor)(element);
const parseHtmlDocument = (html) => new DOMParser().parseFromString(html, "text/html");
/** Convert HTML string into HTML element. */
const htmlStringToDOMNode = (rawHtml) => parseHtmlDocument(rawHtml).body;
/** Deserialize HTML element to a valid document fragment. */
const deserializeHtml = (editor, { collapseWhiteSpace: shouldCollapseWhiteSpace = true, defaultElementPlugin, element }) => {
	if (typeof element === "string") element = htmlStringToDOMNode(element);
	if (shouldCollapseWhiteSpace) element = collapseWhiteSpace(element);
	return normalizeDescendantsToDocumentFragment(editor, {
		defaultElementPlugin,
		descendants: deserializeHtmlElement(editor, element)
	});
};
/**
* Enables support for deserializing inserted content from HTML format to Slate
* format and serializing Slate content to HTML format.
*/
const HtmlPlugin = createSlatePlugin({ key: "html" }).extendApi(({ editor }) => ({ deserialize: bindFirst(deserializeHtml, editor) })).extend({ parser: {
	format: "text/html",
	deserialize: ({ api, data }) => {
		const document = parseHtmlDocument(data);
		return api.html.deserialize({ element: document.body });
	}
} });
const LengthPlugin = createTSlatePlugin({ key: "length" }).overrideEditor(({ editor, getOptions, tf: { apply } }) => {
	let isTrimming = false;
	let shouldTrimAgain = false;
	const deleteOverflow = (distance) => {
		const point = editor.selection?.focus;
		if (!point) return;
		const target = editor.api.before(point, {
			distance,
			unit: "character"
		}) ?? editor.api.start([]);
		if (!target) return;
		if (PathApi.equals(target.path, point.path)) {
			editor.tf.delete({ at: {
				anchor: target,
				focus: point
			} });
			return;
		}
		if (point.offset > 0) {
			editor.tf.delete({ at: {
				anchor: {
					offset: 0,
					path: point.path
				},
				focus: point
			} });
			return;
		}
		const block = editor.api.block({ at: point });
		if (block && block[1].length === 1 && editor.api.isEmpty(block[0])) {
			editor.tf.removeNodes({ at: block[1] });
			return;
		}
		const previous = editor.api.previous({
			at: point,
			match: TextApi.isText
		});
		if (previous) editor.tf.select(editor.api.end(previous[1]));
	};
	return { transforms: { apply(operation) {
		editor.tf.withoutNormalizing(() => {
			apply(operation);
			const options = getOptions();
			if (!options.maxLength) return;
			if (isTrimming) {
				shouldTrimAgain = true;
				return;
			}
			isTrimming = true;
			try {
				do {
					shouldTrimAgain = false;
					const overflowLength = editor.api.string([]).length - options.maxLength;
					if (overflowLength <= 0) return;
					deleteOverflow(overflowLength);
				} while (shouldTrimAgain);
			} finally {
				isTrimming = false;
				shouldTrimAgain = false;
			}
		});
	} } };
});
const NavigationFeedbackPluginKey = { key: "navigationFeedback" };
const NAVIGATION_FEEDBACK_TIMEOUT = /* @__PURE__ */ new WeakMap();
const NAVIGATION_FEEDBACK_PULSE = /* @__PURE__ */ new WeakMap();
const NAVIGATION_FEEDBACK_ATTRIBUTES = [
	"data-nav-cycle",
	"data-nav-highlight",
	"data-nav-pulse",
	"data-nav-target"
];
const clearNavigationPathRef = (target) => {
	target?.pathRef.unref();
};
const resolveNavigationFeedbackTarget = (target) => {
	const path = target?.pathRef.current;
	if (!target || !path) return null;
	const { pathRef: _pathRef, ...rest } = target;
	return {
		...rest,
		path
	};
};
const getNavigationElement = (editor, target) => {
	const node = NodeApi.get(editor, target.path);
	if (!node) return;
	try {
		return editor.api.toDOMNode(node);
	} catch {
		return;
	}
};
const clearNavigationElement = (editor, target) => {
	if (!target) return;
	const element = getNavigationElement(editor, target);
	if (!element) return;
	for (const attribute of NAVIGATION_FEEDBACK_ATTRIBUTES) element.removeAttribute(attribute);
	element.style.removeProperty("--plate-nav-feedback-duration");
};
const setNavigationElement = (editor, target) => {
	const element = getNavigationElement(editor, target);
	if (!element) return;
	element.setAttribute("data-nav-cycle", String(target.cycle));
	element.setAttribute("data-nav-highlight", target.variant);
	element.setAttribute("data-nav-pulse", String(target.pulse));
	element.setAttribute("data-nav-target", "true");
	element.style.setProperty("--plate-nav-feedback-duration", `${target.duration}ms`);
};
const clearNavigationTimeout = (editor) => {
	const timeoutId = NAVIGATION_FEEDBACK_TIMEOUT.get(editor);
	if (timeoutId) {
		clearTimeout(timeoutId);
		NAVIGATION_FEEDBACK_TIMEOUT.delete(editor);
	}
};
const nextPulse = (editor) => {
	const pulse = (NAVIGATION_FEEDBACK_PULSE.get(editor) ?? 0) + 1;
	NAVIGATION_FEEDBACK_PULSE.set(editor, pulse);
	return pulse;
};
const clearNavigationFeedbackTarget = (editor, pulse) => {
	const storedTarget = editor.getOption(NavigationFeedbackPluginKey, "activeTarget");
	const activeTarget = resolveNavigationFeedbackTarget(storedTarget);
	if (!storedTarget) return false;
	if (pulse !== void 0 && storedTarget.pulse !== pulse) return false;
	clearNavigationTimeout(editor);
	clearNavigationElement(editor, activeTarget);
	clearNavigationPathRef(storedTarget);
	editor.setOption(NavigationFeedbackPluginKey, "activeTarget", null);
	return true;
};
const flashTarget = (editor, { duration, target, variant = "navigated" }) => {
	if (!editor.api.node(target.path)) return false;
	const pulse = nextPulse(editor);
	const timeoutMs = duration ?? editor.getOption(NavigationFeedbackPluginKey, "duration") ?? 800;
	const previousTarget = editor.getOption(NavigationFeedbackPluginKey, "activeTarget");
	clearNavigationTimeout(editor);
	clearNavigationElement(editor, resolveNavigationFeedbackTarget(previousTarget));
	clearNavigationPathRef(previousTarget);
	const pathRef = editor.api.pathRef(target.path);
	const activeTarget = {
		cycle: pulse % 2,
		duration: timeoutMs,
		pathRef,
		pulse,
		type: target.type,
		variant
	};
	editor.setOption(NavigationFeedbackPluginKey, "activeTarget", activeTarget);
	setNavigationElement(editor, resolveNavigationFeedbackTarget(activeTarget) ?? {
		cycle: activeTarget.cycle,
		duration: activeTarget.duration,
		path: target.path,
		pulse: activeTarget.pulse,
		type: activeTarget.type,
		variant: activeTarget.variant
	});
	const timeoutId = setTimeout(() => {
		clearNavigationFeedbackTarget(editor, pulse);
	}, timeoutMs);
	NAVIGATION_FEEDBACK_TIMEOUT.set(editor, timeoutId);
	return true;
};
const getScrollTarget = (editor, { scrollTarget, select, target }) => {
	if (scrollTarget) return scrollTarget;
	if (select && "focus" in select && select.focus) return select.focus;
	if (select && "anchor" in select && select.anchor) return select.anchor;
	if (select && "path" in select) return select;
	return editor.api.start(target.path);
};
const navigate = (editor, { flash, focus = true, scroll = true, scrollTarget, select, target }) => {
	if (!editor.api.node(target.path)) return false;
	if (select) if ("focus" in select) editor.tf.select(select);
	else editor.tf.select({
		anchor: select,
		focus: select
	});
	if (focus) editor.tf.focus();
	if (scroll) {
		const point = getScrollTarget(editor, {
			flash,
			focus,
			scroll,
			scrollTarget,
			select,
			target
		});
		if (point) editor.api.scrollIntoView(point);
	}
	if (flash !== false) flashTarget(editor, {
		duration: flash?.duration,
		target,
		variant: flash?.variant
	});
	return true;
};
const NavigationFeedbackPlugin = createTSlatePlugin({
	key: "navigationFeedback",
	options: {
		activeTarget: null,
		duration: 1600
	}
}).extendEditorApi(({ editor }) => {
	const getActiveTarget = () => {
		const storedTarget = editor.getOption(NavigationFeedbackPluginKey, "activeTarget");
		const activeTarget = resolveNavigationFeedbackTarget(storedTarget);
		if (!activeTarget && storedTarget) {
			clearNavigationFeedbackTarget(editor);
			return null;
		}
		return activeTarget;
	};
	return { navigation: {
		activeTarget: getActiveTarget,
		clear: () => clearNavigationFeedbackTarget(editor),
		isTarget: (path) => {
			const activeTarget = getActiveTarget();
			return !!activeTarget && PathApi.equals(activeTarget.path, path);
		}
	} };
}).extendEditorTransforms(({ editor }) => ({ navigation: {
	clear: () => clearNavigationFeedbackTarget(editor),
	flashTarget: (options) => flashTarget(editor, options),
	navigate: (options) => navigate(editor, options)
} }));
const now = () => globalThis.performance?.now() ?? Date.now();
/** Enables support for inserting nodes with an id key. */
const withNodeId = ({ editor, getOptions, tf: { apply, insertNode, insertNodes } }) => {
	const idPropsCreator = () => ({ [getOptions().idKey ?? ""]: getOptions().idCreator() });
	const filterNode = (nodeEntry) => {
		const { filter, filterText } = getOptions();
		return filter(nodeEntry) && (!filterText || nodeEntry[0]?.type !== void 0);
	};
	const collectDuplicateCandidateIds = ({ disableInsertOverrides, idKey, nodeEntry, query }) => {
		const duplicateCandidateIds = /* @__PURE__ */ new Set();
		const collectNodeIds = (entry) => {
			const [entryNode, path] = entry;
			if (queryNode(entry, query)) {
				if (entryNode[idKey] !== void 0) duplicateCandidateIds.add(entryNode[idKey]);
				if (!disableInsertOverrides && isDefined(entryNode._id)) duplicateCandidateIds.add(entryNode._id);
			}
			const children = entryNode.children;
			if (!children) return;
			children.forEach((child, index) => {
				collectNodeIds([child, [...path, index]]);
			});
		};
		collectNodeIds(nodeEntry);
		return duplicateCandidateIds;
	};
	const collectExistingEditorIds = ({ duplicateCandidateIds, idKey }) => {
		if (duplicateCandidateIds.size === 0) return /* @__PURE__ */ new Set();
		const existingIds = /* @__PURE__ */ new Set();
		const start = now();
		let visitedCount = 0;
		for (const [entryNode] of NodeApi.nodes(editor)) {
			visitedCount += 1;
			const id = entryNode?.[idKey];
			if (id === void 0 || !duplicateCandidateIds.has(id)) continue;
			existingIds.add(id);
			if (existingIds.size === duplicateCandidateIds.size) break;
		}
		getOptions().onDuplicateIdScan?.({
			candidateCount: duplicateCandidateIds.size,
			duration: now() - start,
			existingCount: existingIds.size,
			visitedCount
		});
		return existingIds;
	};
	return { transforms: {
		apply(operation) {
			const { allow, disableInsertOverrides, exclude, idCreator, idKey = "", reuseId } = getOptions();
			const query = {
				allow,
				exclude,
				filter: filterNode
			};
			if (operation.type === "insert_node") {
				const node = (0, import_cloneDeep.default)(operation.node);
				const existingIds = collectExistingEditorIds({
					duplicateCandidateIds: collectDuplicateCandidateIds({
						disableInsertOverrides,
						idKey,
						nodeEntry: [node, operation.path],
						query
					}),
					idKey
				});
				const hasIdInEditor = (id) => existingIds.has(id);
				const normalizeInsertedNode = (nodeEntry) => {
					const [entryNode, path] = nodeEntry;
					if (queryNode(nodeEntry, query)) {
						if (entryNode[idKey] !== void 0 && hasIdInEditor(entryNode[idKey])) delete entryNode[idKey];
						if (entryNode[idKey] === void 0) Object.assign(entryNode, idPropsCreator());
						if (!disableInsertOverrides && isDefined(entryNode._id)) {
							const id = entryNode._id;
							delete entryNode._id;
							if (!hasIdInEditor(id)) entryNode[idKey] = id;
						}
					}
					const children = entryNode.children;
					if (!children) return;
					children.forEach((child, index) => {
						normalizeInsertedNode([child, [...path, index]]);
					});
				};
				normalizeInsertedNode([node, operation.path]);
				return apply({
					...operation,
					node
				});
			}
			if (operation.type === "split_node") {
				const node = operation.properties;
				let id = operation.properties[idKey];
				if (queryNode([node, operation.path], query)) {
					/**
					* Create a new id if:
					*
					* - The id in the new node is already being used in the editor or,
					* - The node has no id
					*/
					if (!reuseId || id === void 0 || editor.api.some({
						at: [],
						match: { [idKey]: id }
					})) id = idCreator();
					return apply({
						...operation,
						properties: {
							...operation.properties,
							[idKey]: id
						}
					});
				}
				if (id) delete operation.properties[idKey];
			}
			return apply(operation);
		},
		insertNode(node) {
			const { disableInsertOverrides, idKey = "" } = getOptions();
			if (!disableInsertOverrides && node[idKey]) {
				if (!Object.isExtensible(node)) node = (0, import_cloneDeep.default)(node);
				node._id = node[idKey];
			}
			insertNode(node);
		},
		insertNodes(_nodes, options) {
			const nodes = (0, import_castArray.default)(_nodes).filter((node) => !!node);
			if (nodes.length === 0) return;
			const { disableInsertOverrides, idKey = "" } = getOptions();
			insertNodes(nodes.map((node) => {
				if (!disableInsertOverrides && node[idKey]) {
					if (!Object.isExtensible(node)) node = (0, import_cloneDeep.default)(node);
					node._id = node[idKey];
				}
				return node;
			}), options);
		}
	} };
};
const defaultNodeIdFilter = () => true;
const isDefaultNodeIdFastPath = ({ allow, exclude, filter, filterInline = true, filterText = true }) => allow === void 0 && exclude === void 0 && (filter === void 0 || filter === defaultNodeIdFilter) && filterInline && filterText;
const isBlockCandidate = (node, isBlock) => ElementApi.isElement(node) && (isBlock ? isBlock(node) : node.inline !== true);
const shouldAssignNodeId = (entry, options = {}) => {
	const { allow, exclude, filter = () => true, filterInline = true, filterText = true, isBlock, idKey = "id" } = options;
	const [node, path] = entry;
	return !node[idKey] && queryNode([node, path], {
		allow,
		exclude,
		filter: (nextEntry) => {
			const [entryNode] = nextEntry;
			if (filterText && !ElementApi.isElement(entryNode)) return false;
			if (filterInline && ElementApi.isElement(entryNode) && !(isBlock ? isBlock(entryNode) : entryNode.inline !== true)) return false;
			return filter(nextEntry);
		}
	});
};
const resolveInitialValueIds = (options) => {
	if (options.initialValueIds !== void 0) return options.initialValueIds;
	if (options.normalizeInitialValue === null) return false;
	if (options.normalizeInitialValue === true) return "always";
	return "if-needed";
};
/**
* Normalize node IDs in a value without using editor operations. This is a pure
* function that returns the normalized value and preserves references for
* unchanged branches.
*/
const normalizeNodeIdRuntime = (value, options = {}) => {
	const { idCreator = () => nanoid(10), idKey = "id" } = options;
	if (isDefaultNodeIdFastPath(options)) {
		const normalizeNodeFast = (node) => {
			if (!ElementApi.isElement(node)) return node;
			if (!isBlockCandidate(node, options.isBlock)) return node;
			let nextChildren;
			node.children.forEach((child, index) => {
				const nextChild = normalizeNodeFast(child);
				if (nextChild !== child) {
					if (!nextChildren) nextChildren = [...node.children];
					nextChildren[index] = nextChild;
				}
			});
			if (!node[idKey]) return {
				...node,
				...nextChildren ? { children: nextChildren } : {},
				[idKey]: idCreator()
			};
			if (nextChildren) return {
				...node,
				children: nextChildren
			};
			return node;
		};
		let valueChanged$1 = false;
		const nextValue$1 = value.map((node) => {
			const nextNode = normalizeNodeFast(node);
			if (nextNode !== node) valueChanged$1 = true;
			return nextNode;
		});
		return valueChanged$1 ? nextValue$1 : value;
	}
	const normalizeNode = (node, path) => {
		let nextNode = node;
		let childrenChanged = false;
		if (shouldAssignNodeId([node, path], options)) nextNode = {
			...node,
			[idKey]: idCreator()
		};
		if (ElementApi.isElement(node)) {
			const nextChildren = node.children.map((child, index) => {
				const nextChild = normalizeNode(child, [...path, index]);
				if (nextChild !== child) childrenChanged = true;
				return nextChild;
			});
			if (childrenChanged) nextNode = nextNode === node ? {
				...node,
				children: nextChildren
			} : {
				...nextNode,
				children: nextChildren
			};
		}
		return nextNode;
	};
	let valueChanged = false;
	const nextValue = value.map((node, index) => {
		const nextNode = normalizeNode(node, [index]);
		if (nextNode !== node) valueChanged = true;
		return nextNode;
	});
	return valueChanged ? nextValue : value;
};
const normalizeNodeIdWithEditor = (editor, value, options = {}) => normalizeNodeIdRuntime(value, {
	...options,
	isBlock: editor.api.isBlock
});
/** @see {@link withNodeId} */
const NodeIdPlugin = createTSlatePlugin({
	key: "nodeId",
	options: {
		filterInline: true,
		filterText: true,
		idKey: "id",
		filter: defaultNodeIdFilter,
		idCreator: () => nanoid(10)
	}
}).extend(({ getOptions }) => ({ node: { isMetadataProp: ({ key }) => key === (getOptions().idKey ?? "id") } })).extendTransforms(({ editor, getOptions }) => ({ normalize() {
	const options = getOptions();
	const { idCreator, idKey } = options;
	const updates = [];
	if (isDefaultNodeIdFastPath({
		...options,
		isBlock: editor.api.isBlock
	})) {
		const path = [];
		const visitFast = (node) => {
			if (!ElementApi.isElement(node)) return;
			if (!isBlockCandidate(node, editor.api.isBlock)) return;
			if (!node[idKey]) updates.push({
				at: [...path],
				props: { [idKey]: idCreator() }
			});
			node.children.forEach((child, index) => {
				path.push(index);
				visitFast(child);
				path.pop();
			});
		};
		editor.children.forEach((node, index) => {
			path.push(index);
			visitFast(node);
			path.pop();
		});
		if (updates.length === 0) return;
		editor.tf.withoutSaving(() => {
			editor.tf.setNodesBatch(updates);
		});
		return;
	}
	const addNodeId = (entry) => {
		const [node, path] = entry;
		if (shouldAssignNodeId(entry, {
			...options,
			isBlock: editor.api.isBlock
		})) updates.push({
			at: path,
			props: { [idKey]: idCreator() }
		});
		if (ElementApi.isElement(node)) node.children.forEach((child, index) => {
			addNodeId([child, [...path, index]]);
		});
	};
	editor.children.forEach((node, index) => {
		addNodeId([node, [index]]);
	});
	if (updates.length === 0) return;
	editor.tf.withoutSaving(() => {
		editor.tf.setNodesBatch(updates);
	});
} })).extend({ transformInitialValue: ({ editor, getOptions, value }) => {
	const options = getOptions();
	const { idKey = "id" } = options;
	const initialValueIds = resolveInitialValueIds(options);
	if (initialValueIds === false) return value;
	if (initialValueIds === "if-needed") {
		const firstNode = value[0];
		const lastNode = value.at(-1);
		if (firstNode?.[idKey] && lastNode?.[idKey]) return value;
	}
	return normalizeNodeIdWithEditor(editor, value, options);
} }).overrideEditor(withNodeId);
const pipeOnNodeChange = (editor, node, prevNode, operation) => {
	return editor.meta.pluginCache.handlers.onNodeChange.some((key) => {
		const plugin = editor.getPlugin({ key });
		if (!plugin || editor.dom?.readOnly) return false;
		const handler = plugin.handlers?.onNodeChange;
		if (!handler) return false;
		const shouldTreatEventAsHandled = handler({
			editor,
			node,
			operation,
			plugin,
			prevNode
		});
		if (shouldTreatEventAsHandled != null) return shouldTreatEventAsHandled;
		return false;
	});
};
const pipeOnTextChange = (editor, node, text, prevText, operation) => {
	return editor.meta.pluginCache.handlers.onTextChange.some((key) => {
		const plugin = editor.getPlugin({ key });
		if (!plugin || editor.dom?.readOnly) return false;
		const handler = plugin.handlers?.onTextChange;
		if (!handler) return false;
		const shouldTreatEventAsHandled = handler({
			editor,
			node,
			operation,
			plugin,
			prevText,
			text
		});
		if (shouldTreatEventAsHandled != null) return shouldTreatEventAsHandled;
		return false;
	});
};
const DEFAULT = {
	handlers: true,
	inject: true,
	transformInitialValue: false,
	render: true
};
/**
* Check if a plugin feature is disabled in read-only mode based on editOnly
* configuration.
*
* @param plugin The plugin to check
* @param isReadOnly Whether the editor is in read-only mode
* @param feature The feature to check ('render' | 'handlers' | 'inject' |
*   'transformInitialValue')
* @returns True if the feature should be disabled
*/
const isEditOnly = (readOnly, plugin, feature) => {
	if (!readOnly) return false;
	const resolvedFeature = feature === "normalizeInitialValue" ? "transformInitialValue" : feature;
	if (plugin.editOnly === true) return DEFAULT[resolvedFeature];
	if (typeof plugin.editOnly === "object") {
		if (plugin.editOnly[resolvedFeature] !== void 0) return plugin.editOnly[resolvedFeature];
		if (resolvedFeature === "transformInitialValue") return plugin.editOnly.normalizeInitialValue ?? DEFAULT.transformInitialValue;
		return DEFAULT[resolvedFeature];
	}
	return false;
};
/** Transform initial value from editor plugins before the editor is ready. */
const pipeTransformInitialValue = (editor) => {
	const value = editor.meta.isNormalizing;
	editor.meta.isNormalizing = true;
	editor.meta.pluginCache.transformInitialValue.forEach((key) => {
		const p = editor.getPlugin({ key });
		if (isEditOnly(editor.dom.readOnly, p, "transformInitialValue")) return;
		if (!p.transformInitialValue && !p.normalizeInitialValue) return;
		const ctx = {
			...getEditorPlugin(editor, p),
			value: editor.children
		};
		if (p.transformInitialValue) {
			const nextValue$1 = p.transformInitialValue(ctx);
			if (nextValue$1 === void 0) throw new Error(`Plugin "${key}" transformInitialValue must return the next value.`);
			editor.children = nextValue$1;
			return;
		}
		const nextValue = p.normalizeInitialValue?.(ctx);
		if (nextValue !== void 0) editor.children = nextValue;
	});
	editor.meta.isNormalizing = value;
};
const init = (editor, { autoSelect, selection, shouldNormalizeEditor, value, onReady }) => {
	const onValueLoaded = (isAsync = false) => {
		if (!editor.children || editor.children?.length === 0) editor.children = editor.api.create.value();
		if (selection) editor.selection = selection;
		else if (autoSelect) {
			const target = (autoSelect === "start" ? "start" : "end") === "start" ? editor.api.start([]) : editor.api.end([]);
			editor.tf.select(target);
		}
		if (editor.children.length > 0) pipeTransformInitialValue(editor);
		if (shouldNormalizeEditor) editor.tf.normalize({ force: true });
		if (onReady) onReady({
			editor,
			isAsync,
			value: editor.children
		});
	};
	if (value === null) onValueLoaded();
	else if (typeof value === "string") {
		editor.children = editor.api.html.deserialize({ element: value });
		onValueLoaded();
	} else if (typeof value === "function") {
		const result = value(editor);
		if (result && typeof result.then === "function") result.then((resolvedValue) => {
			editor.children = resolvedValue;
			onValueLoaded(true);
		});
		else {
			editor.children = result;
			onValueLoaded();
		}
	} else if (value) {
		editor.children = value;
		onValueLoaded();
	} else onValueLoaded();
};
/**
* Exits the current block structure by creating a new block next to the
* appropriate ancestor.
*
* This function automatically determines the exit point by finding the first
* ancestor that doesn't have strict sibling constraints (`isStrictSiblings:
* false`), allowing standard text blocks to be inserted as siblings.
*
* For example:
*
* - In `column_group > column > codeblock > codeline`, exits after `codeblock`,
*   then after `column_group`
* - In `table > tr > td > p`, exits after `table`
*/
const insertExitBreak = (editor, { match, reverse } = {}) => {
	if (!editor.selection || !editor.api.isCollapsed()) return;
	const block = editor.api.block();
	if (!block) return;
	const ancestorPath = editor.api.above({
		at: block[1],
		match: combineMatchOptions(editor, (n, p) => p.length === 1 || p.length > 1 && !!n.type && !getPluginByType(editor, n.type)?.node.isStrictSiblings, { match })
	})?.[1] ?? block[1];
	const targetPath = reverse ? ancestorPath : PathApi.next(ancestorPath);
	if (!targetPath) return;
	editor.tf.insertNodes(editor.api.create.block(), {
		at: targetPath,
		select: true
	});
	return true;
};
/**
* Lift the current block out of the nearest matching ancestor container.
*
* This unwraps only the current block and splits the ancestor around it when
* needed, so one keypress changes one structural level instead of exploding the
* whole container.
*/
const liftBlock = (editor, { at, match } = {}) => {
	const block = editor.api.block({ at });
	if (!block || !match) return;
	const [, blockPath] = block;
	if (!editor.api.above({
		at: blockPath,
		match: combineMatchOptions(editor, (_node, path) => path.length < blockPath.length, { match })
	})) return;
	editor.tf.unwrapNodes({
		at: blockPath,
		match,
		split: true
	});
	return true;
};
/**
* Reset the current block to a paragraph, removing all properties except the
* configured node id key and type.
*/
const resetBlock = (editor, { at } = {}) => {
	const entry = editor.api.block({ at });
	if (!entry?.[0]) return;
	const [block, path] = entry;
	const idKey = editor.getOptions(NodeIdPlugin).idKey ?? "id";
	editor.tf.withoutNormalizing(() => {
		const { type, ...otherProps } = NodeApi.extractProps(block);
		delete otherProps[idKey];
		Object.keys(otherProps).forEach((key) => {
			editor.tf.unsetNodes(key, { at: path });
		});
		const paragraphType = editor.getType(BaseParagraphPlugin.key);
		if (block.type !== paragraphType) editor.tf.setNodes({ type: paragraphType }, { at: path });
	});
	return true;
};
const setValue = (editor, value) => {
	let children = value;
	if (typeof value === "string") children = editor.api.html.deserialize({ element: value });
	else if (!value || value.length === 0) children = editor.api.create.value();
	editor.tf.replaceNodes(children, {
		at: [],
		children: true
	});
};
const NOOP_ON_NODE_CHANGE = () => {};
const NOOP_ON_TEXT_CHANGE = () => {};
const isElementStateEmpty = (editor, element) => {
	const props = NodeApi.extractProps(element);
	return Object.entries(props).every(([key, value]) => {
		if (key === "type") return true;
		return editor.meta.pluginCache.node.isMetadataProp.some((pluginKey) => {
			const plugin = editor.plugins[pluginKey];
			return plugin.node.isMetadataProp?.({
				...getEditorPlugin(editor, plugin),
				key,
				node: element,
				value
			});
		});
	});
};
/** Opinionated extension of slate default behavior. */
const SlateExtensionPlugin = createTSlatePlugin({
	api: { redecorate: () => {} },
	key: "slateExtension",
	options: {
		onNodeChange: NOOP_ON_NODE_CHANGE,
		onTextChange: NOOP_ON_TEXT_CHANGE
	}
}).extendEditorApi(({ editor }) => ({ isElementStateEmpty: bindFirst(isElementStateEmpty, editor) })).extendEditorTransforms(({ editor, getOption, tf }) => {
	const apply = tf?.apply ?? editor.tf.apply;
	return {
		init: bindFirst(init, editor),
		insertExitBreak: bindFirst(insertExitBreak, editor),
		liftBlock: bindFirst(liftBlock, editor),
		resetBlock: bindFirst(resetBlock, editor),
		setValue: bindFirst(setValue, editor),
		apply(operation) {
			const hasNodeHandlers = editor.meta.pluginCache.handlers.onNodeChange.length > 0 || getOption("onNodeChange") !== NOOP_ON_NODE_CHANGE;
			const hasTextHandlers = editor.meta.pluginCache.handlers.onTextChange.length > 0 || getOption("onTextChange") !== NOOP_ON_TEXT_CHANGE;
			if (!hasNodeHandlers && !hasTextHandlers) {
				apply(operation);
				return;
			}
			let prevNode;
			let node;
			let prevText;
			let text;
			let parentNode;
			if (OperationApi.isNodeOperation(operation) && hasNodeHandlers) switch (operation.type) {
				case "insert_node":
					prevNode = operation.node;
					node = operation.node;
					break;
				case "merge_node":
				case "move_node":
				case "set_node":
				case "split_node":
					prevNode = NodeApi.get(editor, operation.path);
					break;
				case "remove_node":
					prevNode = operation.node;
					node = operation.node;
			}
			else if (OperationApi.isTextOperation(operation) && hasTextHandlers) {
				const parentPath = PathApi.parent(operation.path);
				parentNode = NodeApi.get(editor, parentPath);
				prevText = NodeApi.get(editor, operation.path).text;
			}
			apply(operation);
			if (OperationApi.isNodeOperation(operation) && hasNodeHandlers) {
				switch (operation.type) {
					case "insert_node":
					case "remove_node": break;
					case "merge_node": {
						const prevPath = PathApi.previous(operation.path);
						if (prevPath) node = NodeApi.get(editor, prevPath);
						break;
					}
					case "move_node":
						node = NodeApi.get(editor, operation.newPath);
						break;
					case "set_node":
						node = NodeApi.get(editor, operation.path);
						break;
					case "split_node": node = NodeApi.get(editor, operation.path);
				}
				if (!node) node = prevNode;
				if (!pipeOnNodeChange(editor, node, prevNode, operation)) getOption("onNodeChange")({
					editor,
					node,
					operation,
					prevNode
				});
			}
			if (OperationApi.isTextOperation(operation) && hasTextHandlers) {
				const textNodeAfter = NodeApi.get(editor, operation.path);
				if (textNodeAfter) text = textNodeAfter.text;
				if (!pipeOnTextChange(editor, parentNode, text, prevText, operation)) getOption("onTextChange")({
					editor,
					node: parentNode,
					operation,
					prevText,
					text
				});
			}
		}
	};
});
const isInlineNode = (editor) => (node) => TextApi.isText(node) || ElementApi.isElement(node) && editor.api.isInline(node);
const makeBlockLazy = (type) => () => ({
	children: [],
	type
});
const hasDifferentChildNodes = (descendants, isInline) => descendants.some((descendant, index, arr) => {
	const prevDescendant = arr[index - 1];
	if (index !== 0) return isInline(descendant) !== isInline(prevDescendant);
	return false;
});
/**
* Handles 3rd constraint: "Block nodes can only contain other blocks, or inline
* and text nodes."
*
* At the root, inline and text nodes are always wrapped in the default block,
* since the document root can only contain blocks.
*/
const normalizeDifferentNodeTypes = (descendants, isInline, makeDefaultBlock, forceWrapInline) => {
	const shouldWrapInlines = forceWrapInline || hasDifferentChildNodes(descendants, isInline);
	const { fragment } = descendants.reduce((memo, node) => {
		if (shouldWrapInlines && isInline(node)) {
			let block = memo.precedingBlock;
			if (!block) {
				block = makeDefaultBlock();
				memo.precedingBlock = block;
				memo.fragment.push(block);
			}
			block.children.push(node);
		} else {
			memo.fragment.push(node);
			memo.precedingBlock = null;
		}
		return memo;
	}, {
		fragment: [],
		precedingBlock: null
	});
	return fragment;
};
/**
* Handles 1st constraint: "All Element nodes must contain at least one Text
* descendant."
*/
const normalizeEmptyChildren = (descendants) => {
	if (descendants.length === 0) return [{ text: "" }];
	return descendants;
};
const normalize = (descendants, isInline, makeDefaultBlock, isRoot) => {
	descendants = normalizeEmptyChildren(descendants);
	descendants = normalizeDifferentNodeTypes(descendants, isInline, makeDefaultBlock, isRoot);
	descendants = descendants.map((node) => {
		if (ElementApi.isElement(node)) return {
			...node,
			children: normalize(node.children, isInline, makeDefaultBlock, false)
		};
		return node;
	});
	return descendants;
};
/** Normalize the descendants to a valid document fragment. */
const normalizeDescendantsToDocumentFragment = (editor, { defaultElementPlugin = BaseParagraphPlugin, descendants }) => {
	return normalize(descendants, isInlineNode(editor), makeBlockLazy(editor.getType(defaultElementPlugin.key)), true);
};
/** Is the plugin disabled by another plugin. */
const pipeInsertDataQuery = (editor, plugins, options) => plugins.every((p) => {
	const query = p.parser?.query;
	return !query || query({
		...getEditorPlugin(editor, p),
		...options
	});
});
const ParserPlugin = createSlatePlugin({ key: "parser" }).overrideEditor(({ editor, tf: { insertData } }) => ({ transforms: { insertData(dataTransfer) {
	if ([...editor.meta.pluginList].reverse().some((plugin) => {
		const parser = plugin.parser;
		if (!parser) return false;
		const injectedPlugins = getInjectedPlugins(editor, plugin);
		const { deserialize, format, mimeTypes } = parser;
		if (!format && !mimeTypes) return false;
		const mimeTypeList = mimeTypes || (Array.isArray(format) ? format : format ? [format] : []).map((fmt) => fmt.includes("/") ? fmt : `text/${fmt}`);
		for (const mimeType of mimeTypeList) {
			let data = dataTransfer.getData(mimeType);
			if (mimeType !== "Files" && !data || mimeType === "Files" && dataTransfer.files.length === 0) continue;
			if (!pipeInsertDataQuery(editor, injectedPlugins, {
				data,
				dataTransfer,
				mimeType
			})) continue;
			data = pipeTransformData(editor, injectedPlugins, {
				data,
				dataTransfer,
				mimeType
			});
			let fragment = deserialize?.({
				...getEditorPlugin(editor, plugin),
				data,
				dataTransfer,
				mimeType
			});
			if (!fragment?.length) continue;
			fragment = pipeTransformFragment(editor, injectedPlugins, {
				data,
				dataTransfer,
				fragment,
				mimeType
			});
			if (fragment.length === 0) continue;
			pipeInsertFragment(editor, injectedPlugins, {
				data,
				dataTransfer,
				fragment,
				mimeType
			});
			return true;
		}
		return false;
	})) return;
	insertData(dataTransfer);
} } }));
const createCachedGetter = (compute) => {
	let hasValue = false;
	let value;
	return () => {
		if (!hasValue) {
			value = compute();
			hasValue = true;
		}
		return value;
	};
};
const createSelectionContext = ({ editor }) => {
	const { selection } = editor;
	const isCollapsed = !!selection && editor.api.isCollapsed();
	const getBlockStartRange = createCachedGetter(() => {
		if (!selection) return;
		return editor.api.range("start", selection);
	});
	const getBlockStartText = createCachedGetter(() => {
		const range = getBlockStartRange();
		return range ? editor.api.string(range) : void 0;
	});
	return {
		editor,
		getBlockEntry: createCachedGetter(() => {
			if (!selection) return;
			return editor.api.block({ at: selection });
		}),
		getBlockStartRange,
		getBlockStartText,
		getBlockTextBeforeSelection: createCachedGetter(() => getBlockStartText() ?? ""),
		getCharAfter: createCachedGetter(() => {
			if (!selection || !isCollapsed) return;
			const afterPoint = editor.api.after(selection, {
				distance: 1,
				unit: "character"
			});
			if (!afterPoint) return;
			return editor.api.string({
				anchor: selection.anchor,
				focus: afterPoint
			}) || void 0;
		}),
		getCharBefore: createCachedGetter(() => {
			if (!selection || !isCollapsed) return;
			const beforePoint = editor.api.before(selection, {
				distance: 1,
				unit: "character"
			});
			if (!beforePoint) return;
			return editor.api.string({
				anchor: beforePoint,
				focus: selection.anchor
			}) || void 0;
		}),
		isCollapsed
	};
};
const isTriggerMatch = (trigger, text) => Array.isArray(trigger) ? trigger.includes(text) : trigger === text;
const InputRulesPlugin = createTSlatePlugin({
	editOnly: true,
	key: "inputRules"
}).overrideEditor(({ editor, tf: { insertBreak, insertData, insertText } }) => ({ transforms: {
	insertBreak() {
		const selectionContext = createSelectionContext({ editor });
		let handled = false;
		for (const rule of editor.meta.inputRules.insertBreak) {
			const context = {
				cause: "insertBreak",
				insertBreak,
				pluginKey: rule.pluginKey,
				...selectionContext
			};
			if (rule.enabled?.(context) === false) continue;
			const match = rule.resolve ? rule.resolve(context) : true;
			if (match === void 0) continue;
			if (rule.apply(context, match) !== false) {
				handled = true;
				break;
			}
		}
		if (handled) return;
		insertBreak();
	},
	insertData(data) {
		const text = data.getData("text/plain") || null;
		const selectionContext = createSelectionContext({ editor });
		let handled = false;
		for (const rule of editor.meta.inputRules.insertData) {
			const context = {
				cause: "insertData",
				data,
				insertData,
				pluginKey: rule.pluginKey,
				text,
				...selectionContext
			};
			if (rule.enabled?.(context) === false) continue;
			if (rule.mimeTypes && rule.mimeTypes.length > 0 && !rule.mimeTypes.some((type) => !!context.data.getData(type))) continue;
			const match = rule.resolve ? rule.resolve(context) : true;
			if (match === void 0) continue;
			if (rule.apply(context, match) !== false) {
				handled = true;
				break;
			}
		}
		if (handled) return;
		insertData(data);
	},
	insertText(text, options) {
		const rules = editor.meta.inputRules.insertText.byTrigger[text] ?? [];
		const selectionContext = createSelectionContext({ editor });
		let handled = false;
		for (const rule of rules) {
			const context = {
				cause: "insertText",
				insertText,
				options,
				pluginKey: rule.pluginKey,
				text,
				...selectionContext
			};
			if (!isTriggerMatch(rule.trigger, context.text)) continue;
			if (rule.enabled?.(context) === false) continue;
			const match = rule.resolve ? rule.resolve(context) : true;
			if (match === void 0) continue;
			if (rule.apply(context, match) !== false) {
				handled = true;
				break;
			}
		}
		if (handled) return;
		insertText(text, options);
	}
} }));
const getCorePlugins = ({ affinity, chunking, maxLength, navigationFeedback, nodeId, plugins = [] }) => {
	let resolvedNodeId = nodeId;
	if (process.env.NODE_ENV === "test" && nodeId === void 0) resolvedNodeId = false;
	let corePlugins = [
		DebugPlugin,
		SlateExtensionPlugin,
		DOMPlugin,
		NavigationFeedbackPlugin.configure({
			enabled: navigationFeedback !== false,
			options: typeof navigationFeedback === "boolean" ? void 0 : navigationFeedback
		}),
		HistoryPlugin,
		InputRulesPlugin,
		OverridePlugin,
		ParserPlugin,
		maxLength ? LengthPlugin.configure({ options: { maxLength } }) : LengthPlugin,
		HtmlPlugin,
		AstPlugin,
		NodeIdPlugin.configure({
			enabled: resolvedNodeId !== false,
			options: resolvedNodeId === false ? void 0 : resolvedNodeId
		}),
		AffinityPlugin.configure({ enabled: affinity }),
		BaseParagraphPlugin,
		ChunkingPlugin.configure({
			enabled: chunking !== false,
			options: typeof chunking === "boolean" ? void 0 : chunking
		})
	];
	const customPluginsMap = new Map(plugins.map((plugin) => [plugin.key, plugin]));
	corePlugins = corePlugins.map((corePlugin) => {
		const customPlugin = customPluginsMap.get(corePlugin.key);
		if (customPlugin) {
			const index = plugins.findIndex((p) => p.key === corePlugin.key);
			if (index !== -1) plugins.splice(index, 1);
			return customPlugin;
		}
		return corePlugin;
	});
	return corePlugins;
};
/**
* Applies Plate enhancements to an editor instance (non-React version).
*
* @remarks
*   This function supports server-side usage as it doesn't include React-specific
*   features like component rendering or hooks integration.
* @see {@link createSlateEditor} for a higher-level non-React editor creation function.
* @see {@link createPlateEditor} for a React-specific version of editor creation.
* @see {@link usePlateEditor} for a memoized React version.
* @see {@link withPlate} for the React-specific enhancement function.
*/
const withSlate = (e, { id, affinity = true, autoSelect, chunking = true, maxLength, navigationFeedback, nodeId, optionsStoreFactory, plugins = [], readOnly = false, rootPlugin, selection, shouldNormalizeEditor, skipInitialization, userId, value, onReady, ...pluginConfig } = {}) => {
	const editor = e;
	editor.id = id ?? editor.id ?? nanoid();
	editor.meta.key = editor.meta.key ?? nanoid();
	editor.meta.isFallback = false;
	editor.meta.userId = userId;
	editor.dom = {
		composing: false,
		currentKeyboardEvent: null,
		focused: false,
		prevSelection: null,
		readOnly
	};
	editor.getApi = () => editor.api;
	editor.getTransforms = () => editor.transforms;
	editor.getPlugin = (plugin) => getSlatePlugin(editor, plugin);
	editor.getType = (pluginKey) => getPluginType(editor, pluginKey);
	editor.getInjectProps = (plugin) => {
		const nodeProps = editor.getPlugin(plugin).inject?.nodeProps ?? {};
		nodeProps.nodeKey = nodeProps.nodeKey ?? editor.getType(plugin.key);
		nodeProps.styleKey = nodeProps.styleKey ?? nodeProps.nodeKey;
		return nodeProps;
	};
	editor.getOptionsStore = (plugin) => editor.getPlugin(plugin).optionsStore;
	editor.getOptions = (plugin) => {
		if (!editor.getOptionsStore(plugin)) return editor.getPlugin(plugin).options;
		return editor.getOptionsStore(plugin).get("state");
	};
	editor.getOption = (plugin, key, ...args) => {
		const store = editor.getOptionsStore(plugin);
		if (!store) return editor.getPlugin(plugin).options[key];
		if (!(key in store.get("state")) && !(key in store.selectors)) {
			editor.api.debug.error(`editor.getOption: ${key} option is not defined in plugin ${plugin.key}.`, "OPTION_UNDEFINED");
			return;
		}
		return store.get(key, ...args);
	};
	editor.setOption = (plugin, key, ...args) => {
		const store = editor.getOptionsStore(plugin);
		if (!store) return;
		if (!(key in store.get("state"))) {
			editor.api.debug.error(`editor.setOption: ${key} option is not defined in plugin ${plugin.key}.`, "OPTION_UNDEFINED");
			return;
		}
		store.set(key, ...args);
	};
	editor.setOptions = (plugin, options) => {
		const store = editor.getOptionsStore(plugin);
		if (!store) return;
		if (typeof options === "object") store.set("state", (draft) => {
			Object.assign(draft, options);
		});
		else if (typeof options === "function") store.set("state", options);
	};
	const corePlugins = getCorePlugins({
		affinity,
		chunking,
		maxLength,
		navigationFeedback,
		nodeId,
		plugins
	});
	let rootPluginInstance = createSlatePlugin({
		key: "root",
		priority: 1e4,
		...pluginConfig,
		override: {
			...pluginConfig.override,
			components: {
				...pluginConfig.components,
				...pluginConfig.override?.components
			}
		},
		plugins: [...corePlugins, ...plugins]
	});
	if (rootPlugin) rootPluginInstance = rootPlugin(rootPluginInstance);
	resolvePlugins(editor, [rootPluginInstance], optionsStoreFactory);
	/** Ignore normalizeNode overrides if shouldNormalizeNode returns false */
	const normalizeNode = editor.tf.normalizeNode;
	editor.tf.normalizeNode = (...args) => {
		if (!editor.api.shouldNormalizeNode(args[0])) return;
		return normalizeNode(...args);
	};
	editor.normalizeNode = editor.tf.normalizeNode;
	if (!skipInitialization) editor.tf.init({
		autoSelect,
		selection,
		shouldNormalizeEditor,
		value,
		onReady
	});
	return editor;
};
/**
* Creates a Slate editor (non-React version).
*
* This function creates a fully configured Plate editor instance that can be
* used in non-React environments or server-side contexts. It applies all the
* specified plugins and configurations to create a functional editor.
*
* Examples:
*
* ```ts
* const editor = createSlateEditor({
*   plugins: [ParagraphPlugin, HeadingPlugin],
*   value: [{ type: 'p', children: [{ text: 'Hello world!' }] }],
* });
*
* // Editor with custom configuration
* const editor = createSlateEditor({
*   plugins: [ParagraphPlugin],
*   maxLength: 1000,
*   nodeId: { idCreator: () => uuidv4() },
*   autoSelect: 'end',
* });
*
* // Server-side editor
* const editor = createSlateEditor({
*   plugins: [ParagraphPlugin],
*   value: '<p>HTML content</p>',
*   skipInitialization: true,
* });
* ```
*
* @see {@link createPlateEditor} for a React-specific version of editor creation.
* @see {@link usePlateEditor} for a memoized React version.
* @see {@link withSlate} for the underlying function that applies Slate enhancements to an editor.
*/
const createSlateEditor = ({ editor = createEditor(), ...options } = {}) => withSlate(editor, options);
export { createSlateEditor };
