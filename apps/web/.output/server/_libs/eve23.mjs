import { Fc } from "./eve21.mjs";
import { resolveInstalledPackageInfo } from "./eve4.mjs";
import "./eve14.mjs";
import "./eve3.mjs";
import "./eve30.mjs";
import "./eve31.mjs";
import "./eve32.mjs";
import { join, sep } from "node:path";
function interopAuthoredModuleNamespace(e) {
	if (typeof e != `object` || !e) return e;
	let t = Reflect.get(e, `default`);
	return typeof t == `object` && t && Reflect.get(t, `__esModule`) === !0 ? t : e;
}
function getAuthoredModuleExport(e, t) {
	return e[t.exportName ?? `default`];
}
async function materializeAuthoredModuleExport(e) {
	return typeof e == `function` ? await e() : e;
}
function expectObjectRecord(e, t) {
	if (typeof e != `object` || !e || Array.isArray(e)) throw Error(t);
	return e;
}
function expectString(e, t) {
	if (typeof e != `string`) throw Error(t);
	return e;
}
function expectBoolean(e, t) {
	if (typeof e != `boolean`) throw Error(t);
	return e;
}
function expectAgentToolExposure(e, t) {
	return e === `deferred` ? e : expectBoolean(e, `${t} Expected "tool" to be true, false, or "deferred".`);
}
function expectPositiveInteger(e, t) {
	if (typeof e != `number` || !Number.isInteger(e) || e <= 0) throw Error(t);
	return e;
}
function expectFunction(e, t) {
	if (typeof e != `function`) throw Error(t);
	return e;
}
function expectProviderOptions(e, t) {
	let n = expectObjectRecord(e, t);
	let r = {};
	for (let [e, i] of Object.entries(n)) r[e] = expectObjectRecord(i, t);
	return r;
}
function expectOnlyKnownKeys(e, t, n) {
	let r = new Set(t);
	for (let t of Object.keys(e)) if (!r.has(t)) throw Error(`${n} Unknown key "${t}".`);
}
function getOptionalStringRecordProperty(e, t, n) {
	let r = e[t];
	if (r === void 0) return;
	let i = expectObjectRecord(r, n);
	let a = {};
	for (let [e, t] of Object.entries(i)) a[e] = expectString(t, n);
	return a;
}
function normalizeLogicalPath(e) {
	return e.replaceAll(sep, `/`).replace(/^\.\//, ``).replace(/^\/+/, ``);
}
function stripLogicalPathExtension(e) {
	let t = normalizeLogicalPath(e);
	let n = t.lastIndexOf(`/`);
	let r = t.lastIndexOf(`.`);
	return r === -1 || r < n ? t : t.slice(0, r);
}
function memoizeModuleNamespaceFactories(e) {
	return Object.freeze(Object.fromEntries(Object.entries(e).map(([e, t]) => {
		if (typeof t != `function`) return [e, t];
		let n;
		return [e, new Proxy(t, { apply(e, t, r) {
			return r.length > 0 ? Reflect.apply(e, t, r) : (n ??= Promise.resolve().then(() => Reflect.apply(e, t, r)), n);
		} })];
	})));
}
const DEFAULT_TOOLS = [
	`bash`,
	`read_file`,
	`write_file`,
	`edit_file`,
	`web_fetch`,
	`web_search`
];
const DEFAULT_TOOL_MODULES = {
	bash: {
		logicalPath: `tools/bash.ts`,
		loadNamespace: () => import("./_53.mjs")
	},
	read_file: {
		logicalPath: `tools/read_file.ts`,
		loadNamespace: () => import("./_55.mjs")
	},
	write_file: {
		logicalPath: `tools/write_file.ts`,
		loadNamespace: () => import("./_57.mjs")
	},
	edit_file: {
		logicalPath: `tools/edit_file.ts`,
		loadNamespace: () => import("./_54.mjs")
	},
	web_fetch: {
		logicalPath: `tools/web_fetch.ts`,
		loadNamespace: () => import("./_56.mjs")
	},
	web_search: {
		logicalPath: `tools/web_search.ts`,
		loadNamespace: () => import("./_44.mjs")
	}
};
const REVISION = `eve@${resolveInstalledPackageInfo().version}:compiled-manifest-v54`;
const LOCAL_DEFAULT_MODULES = [
	{
		logicalPath: `agent.ts`,
		loadNamespace: () => import("./_46.mjs")
	},
	{
		logicalPath: `sandbox.ts`,
		semanticRevision: `eve:default-sandbox:v1`,
		loadNamespace: () => import("./_49.mjs")
	},
	...DEFAULT_TOOLS.map((e) => DEFAULT_TOOL_MODULES[e])
];
const FRAMEWORK_SOURCES = /* @__PURE__ */ new Map([[`eve:defaults`, new Map(LOCAL_DEFAULT_MODULES.map((e) => [e.logicalPath, e]))], [`eve:root-defaults`, new Map([
	{
		logicalPath: `tools/agent.ts`,
		loadNamespace: () => import("./_52.mjs")
	},
	{
		logicalPath: `channels/eve.ts`,
		loadNamespace: () => import("./_47.mjs")
	},
	{
		logicalPath: `channels/home.ts`,
		loadNamespace: () => import("./_48.mjs")
	}
].map((e) => [e.logicalPath, e]))]]);
async function loadFrameworkProgrammaticModule(e) {
	let t = FRAMEWORK_SOURCES.get(e.registryId);
	if (t === void 0) throw Error(`Unknown framework programmatic source "${e.registryId}".`);
	if (e.revision !== REVISION) throw Error(`Programmatic source "${e.registryId}" revision mismatch: artifact requires "${e.revision}", registry provides "${REVISION}".`);
	let n = t.get(e.moduleId);
	if (n === void 0) throw Error(`Programmatic source "${e.registryId}" does not register module "${e.moduleId}".`);
	if (n.semanticRevision !== e.semanticRevision) throw Error(`Programmatic module "${e.registryId}:${n.logicalPath}" semantic revision does not match the compiled binding.`);
	let r = await n.loadNamespace();
	if (typeof r != `object` || !r) throw Error(`Programmatic module "${e.registryId}:${n.logicalPath}" loader must return a module namespace object.`);
	return memoizeModuleNamespaceFactories(r);
}
const ESCAPE_REGEX_RE = /[-/\\^$*+?.()|[\]{}]/g;
function escapeRegex(e) {
	return e.replace(ESCAPE_REGEX_RE, `\\$&`);
}
function prefixRegex(e, t) {
	return RegExp(`^${escapeRegex(e)}`, t);
}
prefixRegex(`\0eve-cjs-external:`), prefixRegex(`\0eve-cjs-external-raw:`);
var i;
(function(e) {
	e[e.lineFeed = 10] = `lineFeed`, e[e.carriageReturn = 13] = `carriageReturn`, e[e.space = 32] = `space`, e[e._0 = 48] = `_0`, e[e._1 = 49] = `_1`, e[e._2 = 50] = `_2`, e[e._3 = 51] = `_3`, e[e._4 = 52] = `_4`, e[e._5 = 53] = `_5`, e[e._6 = 54] = `_6`, e[e._7 = 55] = `_7`, e[e._8 = 56] = `_8`, e[e._9 = 57] = `_9`, e[e.a = 97] = `a`, e[e.b = 98] = `b`, e[e.c = 99] = `c`, e[e.d = 100] = `d`, e[e.e = 101] = `e`, e[e.f = 102] = `f`, e[e.g = 103] = `g`, e[e.h = 104] = `h`, e[e.i = 105] = `i`, e[e.j = 106] = `j`, e[e.k = 107] = `k`, e[e.l = 108] = `l`, e[e.m = 109] = `m`, e[e.n = 110] = `n`, e[e.o = 111] = `o`, e[e.p = 112] = `p`, e[e.q = 113] = `q`, e[e.r = 114] = `r`, e[e.s = 115] = `s`, e[e.t = 116] = `t`, e[e.u = 117] = `u`, e[e.v = 118] = `v`, e[e.w = 119] = `w`, e[e.x = 120] = `x`, e[e.y = 121] = `y`, e[e.z = 122] = `z`, e[e.A = 65] = `A`, e[e.B = 66] = `B`, e[e.C = 67] = `C`, e[e.D = 68] = `D`, e[e.E = 69] = `E`, e[e.F = 70] = `F`, e[e.G = 71] = `G`, e[e.H = 72] = `H`, e[e.I = 73] = `I`, e[e.J = 74] = `J`, e[e.K = 75] = `K`, e[e.L = 76] = `L`, e[e.M = 77] = `M`, e[e.N = 78] = `N`, e[e.O = 79] = `O`, e[e.P = 80] = `P`, e[e.Q = 81] = `Q`, e[e.R = 82] = `R`, e[e.S = 83] = `S`, e[e.T = 84] = `T`, e[e.U = 85] = `U`, e[e.V = 86] = `V`, e[e.W = 87] = `W`, e[e.X = 88] = `X`, e[e.Y = 89] = `Y`, e[e.Z = 90] = `Z`, e[e.asterisk = 42] = `asterisk`, e[e.backslash = 92] = `backslash`, e[e.closeBrace = 125] = `closeBrace`, e[e.closeBracket = 93] = `closeBracket`, e[e.colon = 58] = `colon`, e[e.comma = 44] = `comma`, e[e.dot = 46] = `dot`, e[e.doubleQuote = 34] = `doubleQuote`, e[e.minus = 45] = `minus`, e[e.openBrace = 123] = `openBrace`, e[e.openBracket = 91] = `openBracket`, e[e.plus = 43] = `plus`, e[e.slash = 47] = `slash`, e[e.formFeed = 12] = `formFeed`, e[e.tab = 9] = `tab`;
})(i ||= {});
Array(20).fill(0).map((e, t) => ` `.repeat(t));
Array(200).fill(0).map((e, t) => `
` + ` `.repeat(t)), Array(200).fill(0).map((e, t) => `\r` + ` `.repeat(t)), Array(200).fill(0).map((e, t) => `\r
` + ` `.repeat(t)), Array(200).fill(0).map((e, t) => `
` + `	`.repeat(t)), Array(200).fill(0).map((e, t) => `\r` + `	`.repeat(t)), Array(200).fill(0).map((e, t) => `\r
` + `	`.repeat(t));
var p;
(function(e) {
	e.DEFAULT = { allowTrailingComma: !1 };
})(p ||= {});
var k;
(function(e) {
	e[e.None = 0] = `None`, e[e.UnexpectedEndOfComment = 1] = `UnexpectedEndOfComment`, e[e.UnexpectedEndOfString = 2] = `UnexpectedEndOfString`, e[e.UnexpectedEndOfNumber = 3] = `UnexpectedEndOfNumber`, e[e.InvalidUnicode = 4] = `InvalidUnicode`, e[e.InvalidEscapeCharacter = 5] = `InvalidEscapeCharacter`, e[e.InvalidCharacter = 6] = `InvalidCharacter`;
})(k ||= {});
var A;
(function(e) {
	e[e.OpenBraceToken = 1] = `OpenBraceToken`, e[e.CloseBraceToken = 2] = `CloseBraceToken`, e[e.OpenBracketToken = 3] = `OpenBracketToken`, e[e.CloseBracketToken = 4] = `CloseBracketToken`, e[e.CommaToken = 5] = `CommaToken`, e[e.ColonToken = 6] = `ColonToken`, e[e.NullKeyword = 7] = `NullKeyword`, e[e.TrueKeyword = 8] = `TrueKeyword`, e[e.FalseKeyword = 9] = `FalseKeyword`, e[e.StringLiteral = 10] = `StringLiteral`, e[e.NumericLiteral = 11] = `NumericLiteral`, e[e.LineCommentTrivia = 12] = `LineCommentTrivia`, e[e.BlockCommentTrivia = 13] = `BlockCommentTrivia`, e[e.LineBreakTrivia = 14] = `LineBreakTrivia`, e[e.Trivia = 15] = `Trivia`, e[e.Unknown = 16] = `Unknown`, e[e.EOF = 17] = `EOF`;
})(A ||= {});
var B;
(function(e) {
	e[e.InvalidSymbol = 1] = `InvalidSymbol`, e[e.InvalidNumberFormat = 2] = `InvalidNumberFormat`, e[e.PropertyNameExpected = 3] = `PropertyNameExpected`, e[e.ValueExpected = 4] = `ValueExpected`, e[e.ColonExpected = 5] = `ColonExpected`, e[e.CommaExpected = 6] = `CommaExpected`, e[e.CloseBraceExpected = 7] = `CloseBraceExpected`, e[e.CloseBracketExpected = 8] = `CloseBracketExpected`, e[e.EndOfFileExpected = 9] = `EndOfFileExpected`, e[e.InvalidCommentToken = 10] = `InvalidCommentToken`, e[e.UnexpectedEndOfComment = 11] = `UnexpectedEndOfComment`, e[e.UnexpectedEndOfString = 12] = `UnexpectedEndOfString`, e[e.UnexpectedEndOfNumber = 13] = `UnexpectedEndOfNumber`, e[e.InvalidUnicode = 14] = `InvalidUnicode`, e[e.InvalidEscapeCharacter = 15] = `InvalidEscapeCharacter`, e[e.InvalidCharacter = 16] = `InvalidCharacter`;
})(B ||= {});
const BANNER_LINES = [
	{
		importLine: `import { fileURLToPath as __eveFileURLToPath } from "node:url";`,
		declarationLine: `const __filename = __eveFileURLToPath(import.meta.url);`,
		bindingName: `__filename`
	},
	{
		importLine: `import { dirname as __eveDirname } from "node:path";`,
		declarationLine: `const __dirname = __eveDirname(__filename);`,
		bindingName: `__dirname`
	},
	{
		importLine: `import { createRequire as __eveCreateRequire } from "node:module";`,
		declarationLine: `const require = __eveCreateRequire(import.meta.url);`,
		bindingName: `require`
	}
];
BANNER_LINES[0];
BANNER_LINES[1];
BANNER_LINES[2];
const DEAD_BANNER_CALL_LINES = /* @__PURE__ */ new Set([
	`__eveFileURLToPath(import.meta.url);`,
	`__eveDirname(__filename);`,
	`__eveDirname(__eveFileURLToPath(import.meta.url));`,
	`__eveCreateRequire(import.meta.url);`
]);
[...BANNER_LINES.flatMap((e) => [e.importLine, e.declarationLine]), ...DEAD_BANNER_CALL_LINES];
const DECLARATION_TRIVIA = String.raw`(?:\s|/\*(?:[^*]|\*(?!/))*\*/|//[^\r\n\u2028\u2029]*[\r\n\u2028\u2029])*`;
const DECLARATION_START = String.raw`(?:(?<![\w$"'\x60])(?:var|let|const|using)\b|,)${DECLARATION_TRIVIA}`;
const BINDING_END = String.raw`(?![\w$])`;
new RegExp(String.raw`${DECLARATION_START}(?:__filename|__dirname|require)${BINDING_END}`);
const IDENTIFIER_ESCAPE = String.raw`\\u(?:[\da-fA-F]{4}|\{[\da-fA-F]+\})`;
new RegExp(String.raw`${DECLARATION_START}([\w$]*(?:${IDENTIFIER_ESCAPE}[\w$]*)+)`, `g`);
new RegExp(IDENTIFIER_ESCAPE, `g`);
const agentToolServeWorkflowReference = { workflowId: `workflow//eve//agentToolServeWorkflow` };
function workflowIdForHandling(e) {
	if (e?.kind === `dispatch`) switch (e.target.kind) {
		case `workflow-tool-call`: return e.target.workflowId;
		case `remote-agent-call`:
		case `self-agent-call`:
		case `subagent-call`: return agentToolServeWorkflowReference.workflowId;
	}
}
const programAgentCallWorkflowReference = { workflowId: `workflow//eve//programAgentCallWorkflow` };
join(`node_modules`, `.cache`, `eve`, `authored-modules`);
const compiledModuleMapSchema = Fc.object({ nodes: Fc.record(Fc.string(), Fc.object({ modules: Fc.record(Fc.string(), Fc.object({}).passthrough()) }).strict()) }).strict();
function collectRuntimeModuleBindingsForManifest(e) {
	let t = new Map(Object.entries(e.bindings).filter(([, e]) => e.usage.runtimeEntry));
	for (let n of e.remoteAgents) if (n.binding.usage.runtimeEntry) {
		if (t.has(n.sourceId)) throw Error(`Remote agent binding "${n.sourceId}" collides with a node binding.`);
		t.set(n.sourceId, n.binding);
	}
	return orderBoundModules([...t].sort(([e], [t]) => e.localeCompare(t)).map(([e, t]) => ({
		binding: t,
		sourceId: e
	})));
}
function orderBoundModules(e, t) {
	let n = new Map(e.map((e) => [e.sourceId, e]));
	let r = [];
	let i = /* @__PURE__ */ new Set();
	let a = /* @__PURE__ */ new Set();
	let visit = (e) => {
		if (a.has(e.sourceId)) return;
		if (i.has(e.sourceId)) throw Error(`Compiled module dependency cycle includes "${e.sourceId}".`);
		i.add(e.sourceId);
		let o = t?.(e.binding);
		if (o !== void 0 && o !== e.sourceId) {
			let e = n.get(o);
			e !== void 0 && visit(e);
		}
		i.delete(e.sourceId), a.add(e.sourceId), r.push(e);
	};
	for (let t of e) visit(t);
	return r;
}
const EVE_HOST_RESERVED_NAMESPACES = /* @__PURE__ */ new Set([`dev`, `hooks`]);
const EVE_PROTOCOL_RESERVED_NAMESPACES = /* @__PURE__ */ new Set([
	`callback`,
	`connections`,
	`health`,
	`info`,
	`session`
]);
function isRootEveChannel(e, t) {
	return e.name === `eve` && t !== `extension`;
}
function findReservedEveNamespaceCollision(e, t) {
	let n = e.replace(/^\/+|\/+$/g, ``).split(`/`);
	let r = "/eve/v1".replace(/^\/+|\/+$/g, ``).split(`/`);
	if (n.length < r.length + 1 || !r.every((e, t) => n[t] === e)) return;
	let i = n[r.length];
	if (i.startsWith(`:`) || i.includes(`*`) || /^\[[^\]]+\]$/.test(i)) return { kind: `dynamic` };
	if (EVE_HOST_RESERVED_NAMESPACES.has(i) || !t.allowEveProtocol && EVE_PROTOCOL_RESERVED_NAMESPACES.has(i)) return {
		kind: `reserved`,
		namespace: i
	};
}
const HOST_HTTP_INVENTORY = Object.freeze([
	{
		capability: `workflow`,
		method: `ALL`,
		path: "/.well-known/workflow/v1/flow"
	},
	{
		capability: `development`,
		method: `GET`,
		path: "/eve/v1/dev/runtime-artifacts"
	},
	{
		capability: `development`,
		method: `GET`,
		path: "/eve/v1/dev/runtime-artifacts/rebuild"
	},
	{
		capability: `development`,
		method: `POST`,
		path: "/eve/v1/dev/runtime-artifacts/rebuild"
	},
	{
		capability: `development`,
		method: `POST`,
		path: "/eve/v1/dev/runtime-artifacts/suspend"
	},
	{
		capability: `development`,
		method: `POST`,
		path: "/eve/v1/dev/runtime-artifacts/resume"
	},
	{
		capability: `development`,
		method: `POST`,
		path: "/eve/v1/dev/session"
	},
	{
		capability: `schedule`,
		method: `POST`,
		path: "/eve/v1/dev/schedules/:scheduleId"
	}
]);
const compilerDiagnosticSeveritySchema = Fc.enum([`error`, `warning`]);
const compilerDiagnosticSourceSchema = Fc.object({
	logicalPath: Fc.string().optional(),
	nodeId: Fc.string().min(1),
	sourceId: Fc.string().optional(),
	sourcePath: Fc.string().optional()
}).strict().refine((e) => e.logicalPath !== void 0 || e.sourceId !== void 0 || e.sourcePath !== void 0, `Compiler diagnostic source must identify a logical, compiled, or physical source.`);
Fc.object({
	code: Fc.string().min(1),
	message: Fc.string().min(1),
	severity: compilerDiagnosticSeveritySchema,
	sources: Fc.array(compilerDiagnosticSourceSchema).min(1).readonly()
}).strict();
function routesOverlap(e, t) {
	return methodsOverlap(e.method, t.method) && routePatternsOverlap(e.urlPath, t.path ?? t.urlPath);
}
function methodsOverlap(e, t) {
	return e === `ALL` || t === `ALL` || e === t;
}
function routePatternsOverlap(e, t) {
	let n = splitRoute(e);
	let r = splitRoute(t);
	return n.length === r.length && n.every((e, t) => isParameter(e) || isParameter(r[t]) || e === r[t]);
}
function normalizeRoutePattern(e) {
	return splitRoute(e).map((e) => isParameter(e) ? `:` : e).join(`/`);
}
function splitRoute(e) {
	return e.replace(/^\/+|\/+$/g, ``).split(`/`);
}
function isParameter(e) {
	return e.startsWith(`:`) || /^\[[^\]]+\]$/.test(e);
}
function validateCompiledAgentManifest(e) {
	let t = /* @__PURE__ */ new Map([["__root__", e]]);
	let n = /* @__PURE__ */ new Map();
	for (let r of e.subagents) t.has(r.nodeId) && fail(`subagent node id "${r.nodeId}" is duplicated`), t.set(r.nodeId, r.agent), n.set(r.nodeId, r.parentNodeId), validateSubagentRecord(r);
	for (let r of e.subagents) {
		t.has(r.parentNodeId) || fail(`subagent node "${r.nodeId}" has missing parent "${r.parentNodeId}"`);
		let e = /* @__PURE__ */ new Set();
		let i = r.nodeId;
		for (; i !== "__root__";) {
			e.has(i) && fail(`subagent graph contains a cycle at node "${i}"`), e.add(i);
			let t = n.get(i);
			t === void 0 && fail(`subagent node "${r.nodeId}" is not reachable from the root`), i = t;
		}
	}
	validateCompiledAgentResources(e, { activeResourceSourceIds: e.subagents.filter((e) => e.parentNodeId === "__root__").map((e) => e.sourceId) });
	for (let t of e.subagents) validateCompiledAgentResources(t.agent, {
		activeResourceSourceIds: e.subagents.filter((e) => e.parentNodeId === t.nodeId).map((e) => e.sourceId),
		additionalModuleSources: t.configResolver === void 0 ? [] : [t.configResolver]
	});
	for (let [n, r] of t) validateUniqueIdentities([
		...r.tools.map((e) => ({
			identity: e.name,
			kind: `tool`
		})),
		...r.remoteAgents.map((e) => ({
			identity: e.name,
			kind: `remote agent`
		})),
		...e.subagents.filter((e) => e.parentNodeId === n).map((e) => ({
			identity: e.name,
			kind: `local agent`
		}))
	], `tool and subagent public name`);
}
function validateCompiledModuleMap(e, t) {
	let n = new Map([[`__root__`, new Set(collectRuntimeModuleBindingsForManifest(e).map((e) => e.sourceId))], ...e.subagents.map((e) => [e.nodeId, new Set(collectRuntimeModuleBindingsForManifest(e.agent).map((e) => e.sourceId))])]);
	let r = Object.keys(t.nodes);
	(r.length !== n.size || r.some((e) => !n.has(e))) && fail(`compiled module map node set does not match the manifest`);
	for (let [e, r] of n) {
		let n = t.nodes[e];
		n === void 0 && fail(`compiled module map node "${e}" is missing`);
		let i = Object.keys(n.modules);
		(i.length !== r.size || i.some((e) => !r.has(e))) && fail(`compiled module map sources for node "${e}" do not match its bindings`);
	}
}
function validateCompiledAgentResources(e, t = {}) {
	validateUniqueIdentities(e.tools.map((e) => ({
		identity: e.name,
		kind: `tool`
	})), `tool name`), validateUniqueIdentities(e.skills.map((e) => ({
		identity: e.name,
		kind: `skill`
	})), `skill name`), validateUniqueIdentities(e.instructions.map((e) => ({
		identity: e.name,
		kind: `instructions`
	})), `instructions name`), validateUniqueIdentities(e.connections.map((e) => ({
		identity: e.connectionName,
		kind: `connection`
	})), `connection name`), validateUniqueIdentities(e.definitions.map(({ kind: e, slug: t }) => ({
		identity: `${e} ${t}`,
		kind: e
	})), `definition`), validateUniqueIdentities(e.schedules.map((e) => ({
		identity: e.name,
		kind: `schedule`
	})), `schedule name`), validateUniqueIdentities(e.scheduleCollections.map((e) => ({
		identity: e.name,
		kind: `schedule collection`
	})), `schedule collection name`);
	let n = collectReferencedModuleSources(e);
	for (let e of t.additionalModuleSources ?? []) n.set(e.sourceId, { logicalPath: e.logicalPath });
	for (let [t, r] of n) {
		let n = e.bindings[t];
		n === void 0 && fail(`module source "${t}" has no compiled binding`), validateBinding(t, r.logicalPath, n);
	}
	for (let t of Object.keys(e.bindings)) n.has(t) || fail(`compiled binding "${t}" is not referenced by its node manifest`);
	let r = /* @__PURE__ */ new Set([
		...n.keys(),
		...e.instructions.filter((e) => e.sourceKind !== `module`).map((e) => e.sourceId),
		...e.skills.filter((e) => e.sourceKind !== `module`).map((e) => e.sourceId),
		...e.schedules.filter((e) => e.sourceKind !== `module`).map((e) => e.sourceId),
		...e.sandboxWorkspaces.map((e) => e.sourceId),
		...e.remoteAgents.map((e) => e.sourceId),
		...t.activeResourceSourceIds ?? []
	]);
	let i = /* @__PURE__ */ new Set();
	for (let n of e.sourceComposition.entries) n.kind === `disabled` ? (i.has(n.source.sourceId) && fail(`disabled composition source "${n.source.sourceId}" is duplicated`), i.add(n.source.sourceId), e.bindings[n.source.sourceId] !== void 0 && fail(`disabled source "${n.source.sourceId}" retains an active binding`)) : r.has(n.winnerSourceId) || i.has(n.winnerSourceId) || e.sourceComposition.entries.some((e) => e.kind === `disabled` && e.source.sourceId === n.winnerSourceId) || t.allowUnknownResourceWinners === !0 || fail(`shadowed source "${n.source.sourceId}" has dangling winner "${n.winnerSourceId}"`);
	validateChannelRoutePlan(e);
	for (let t of e.remoteAgents) validateBinding(t.sourceId, t.logicalPath, t.binding), t.parentNodeId.length === 0 && fail(`remote agent "${t.sourceId}" has no parent`);
}
function validateSubagentRecord(e) {
	if (e.name === `agent` && fail(`subagent name "agent" is reserved for the built-in root-copy target`), (e.backing.kind !== `resource` || e.backing.sourcePath.length === 0) && fail(`subagent "${e.nodeId}" has no physical resource backing`), e.parentNodeId.length === 0 && fail(`subagent "${e.nodeId}" has no parent`), e.configResolver !== void 0) {
		let t = e.agent.bindings[e.configResolver.sourceId];
		t === void 0 && fail(`dynamic subagent "${e.nodeId}" config resolver has no binding`), validateBinding(e.configResolver.sourceId, e.configResolver.logicalPath, t);
	}
}
function validateBinding(e, t, n) {
	!n.usage.compile && !n.usage.runtimeEntry && fail(`compiled binding "${e}" has no compile or runtime usage`), n.logicalPath !== t && fail(`compiled binding "${e}" targets "${n.logicalPath}", not "${t}"`), n.owner.kind === `extension` && n.backing.kind === `filesystem` && n.backing.extensionScope === void 0 && fail(`extension-owned filesystem binding "${e}" has no extension scope`);
}
function collectReferencedModuleSources(e) {
	let t = /* @__PURE__ */ new Map();
	let add = (e) => {
		let n = t.get(e.sourceId);
		n !== void 0 && n.logicalPath !== e.logicalPath && fail(`module source "${e.sourceId}" is referenced with two logical paths`), t.set(e.sourceId, { logicalPath: e.logicalPath });
	};
	`config` in e && (add(e.config.source), e.config.model?.source !== void 0 && add(e.config.model.source), e.config.dynamicModel !== void 0 && add(e.config.dynamicModel));
	for (let t of e.channelRoutes.effective) add(t);
	for (let t of e.channelRoutes.shadowed) t.source.backing.kind !== `resource` && add(t.source);
	for (let t of [
		...e.connections,
		...e.definitions,
		...e.tools,
		...e.scheduleCollections,
		e.sandbox
	]) add(t);
	for (let t of [
		...e.instructions,
		...e.skills,
		...e.schedules
	]) t.sourceKind === `module` && add(t);
	for (let t of e.extensionMounts) add({
		logicalPath: t.mountLogicalPath,
		sourceId: t.mountSourceId
	});
	return t;
}
function validateChannelRoutePlan(e) {
	let t = /* @__PURE__ */ new Set();
	let n = /* @__PURE__ */ new Set();
	for (let r of e.channelRoutes.effective) {
		let i = `${r.method} ${normalizeRoutePattern(r.urlPath)}`;
		t.has(i) && fail(`effective channel route "${i}" is duplicated`), t.add(i), n.add(r.sourceId);
		let a = e.bindings[r.sourceId];
		a === void 0 && fail(`effective channel route source "${r.sourceId}" has no binding`), HOST_HTTP_INVENTORY.some((e) => routesOverlap(r, e)) && fail(`effective route ${r.method} ${r.urlPath} overlaps reserved host route`), findReservedEveNamespaceCollision(r.urlPath, { allowEveProtocol: isRootEveChannel(r, a.owner.kind) }) !== void 0 && fail(`effective route ${r.method} ${r.urlPath} overlaps reserved eve namespace`);
	}
	for (let t of e.channelRoutes.shadowed) n.has(t.winnerSourceId) || fail(`shadowed channel route has dangling winner "${t.winnerSourceId}"`);
	let r = /* @__PURE__ */ new Set();
	for (let t of e.channelRoutes.preflight) {
		let n = normalizeRoutePattern(t.urlPath);
		r.has(n) && fail(`generated preflight "${n}" is duplicated`), r.add(n), t.sourceIds.length === 0 && fail(`generated preflight "${n}" has no causes`);
		for (let r of t.sourceIds) e.channelRoutes.effective.find((e) => e.sourceId === r && e.cors !== void 0 && e.method !== `WEBSOCKET` && routePatternsOverlap(e.urlPath, t.urlPath)) === void 0 && fail(`generated preflight "${n}" has invalid cause "${r}"`);
	}
}
function validateUniqueIdentities(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let r of e) {
		let e = n.get(r.identity);
		e !== void 0 && fail(`${t} "${r.identity}" is shared by ${e} and ${r.kind}`), n.set(r.identity, r.kind);
	}
}
function fail(e) {
	throw Error(`Invalid compiled eve artifact: ${e}.`);
}
function compiledOf(e, t) {
	return e.definitions.filter((e) => e.kind === t);
}
export { compiledModuleMapSchema, compiledOf, expectAgentToolExposure, expectBoolean, expectFunction, expectObjectRecord, expectOnlyKnownKeys, expectPositiveInteger, expectProviderOptions, expectString, getAuthoredModuleExport, getOptionalStringRecordProperty, interopAuthoredModuleNamespace, loadFrameworkProgrammaticModule, materializeAuthoredModuleExport, memoizeModuleNamespaceFactories, programAgentCallWorkflowReference, stripLogicalPathExtension, validateCompiledAgentManifest, validateCompiledModuleMap, workflowIdForHandling };
