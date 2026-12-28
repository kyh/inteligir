import { eveGlobal } from "./eve5.mjs";
const DEFINITION_KEY = Symbol.for(`eve.definition-source-key`);
const resolvedSources = eveGlobal(`eve.resolved-definition-sources`, () => /* @__PURE__ */ new WeakMap());
const dynamicNameClaims = eveGlobal(`eve.dynamic-definition-name-claims`, () => /* @__PURE__ */ new Map());
const fallbackSources = eveGlobal(`eve.fallback-definition-sources`, () => /* @__PURE__ */ new Map());
function stampDefinitionKey(e, t) {
	Object.defineProperty(e, DEFINITION_KEY, {
		configurable: !0,
		value: t
	});
}
function connectionDefinitionKey(e, t) {
	return `connection:${JSON.stringify([e, t])}`;
}
function registerDefinitionSource(e, t, n) {
	addResolvedName(e, t.kind, t.name, `static`), n !== void 0 && registerFallbackSource(n, e, t);
}
function registerDynamicDefinitionSource(e, t) {
	addResolvedName(e, t.kind, t.name, `dynamic`), claimDynamicName(e, t);
}
function addResolvedName(e, t, n, r) {
	let i = resolvedSources.get(e);
	(i === void 0 || i.kind !== t) && (i = {
		dynamicNames: /* @__PURE__ */ new Set(),
		kind: t,
		staticNames: /* @__PURE__ */ new Set()
	}, resolvedSources.set(e, i)), r === `static` ? i.staticNames.add(n) : i.dynamicNames.add(n);
}
function claimDynamicName(e, t) {
	let n = dynamicClaimKey(t.kind, t.name);
	let r = dynamicNameClaims.get(n);
	r === void 0 ? dynamicNameClaims.set(n, {
		firstEntry: t,
		owner: new WeakRef(e)
	}) : `ambiguous` in r || r.owner.deref() !== e && dynamicNameClaims.set(n, {
		ambiguous: !0,
		conflict: formatDynamicConflict(r.firstEntry, t),
		warned: !1
	});
}
function registerFallbackSource(e, t, n) {
	let r = fallbackSources.get(e);
	r === void 0 ? fallbackSources.set(e, {
		definitions: new WeakSet([t]),
		firstEntry: n,
		kind: n.kind,
		names: /* @__PURE__ */ new Set([n.name])
	}) : r.kind !== `ambiguous` && (r.kind === n.kind && (r.definitions.has(t) || r.names.has(n.name)) ? (r.definitions.add(t), r.names.add(n.name)) : fallbackSources.set(e, {
		conflict: `${formatDefinitionSourceForWarning(r.firstEntry)} and ${formatDefinitionSourceForWarning(n)}`,
		kind: `ambiguous`,
		warned: !1
	}));
}
function dynamicClaimKey(e, t) {
	return `${e}:${t}`;
}
function formatDynamicConflict(e, t) {
	return e.logicalPath === t.logicalPath ? e.logicalPath === void 0 ? `Multiple dynamic ${e.kind} definitions claimed "${e.name}".` : `Multiple dynamic ${e.kind} definitions from "${e.logicalPath}" claimed "${e.name}".` : `Conflicting definitions: ${formatDefinitionSourceForWarning(e)} and ${formatDefinitionSourceForWarning(t)}.`;
}
function formatDefinitionSourceForWarning(e) {
	return e.logicalPath === void 0 ? `${e.kind} "${e.name}"` : `${e.kind} "${e.name}" from "${e.logicalPath}"`;
}
const DYNAMIC_SENTINEL = Symbol.for(`eve.dynamic`);
function defineDynamic(e) {
	assertDynamicFunction(e, `defineDynamic()`);
	let t = { [DYNAMIC_SENTINEL]: e };
	return stampDefinitionKey(t, `dynamic`), t;
}
function assertDynamicFunction(e, t) {
	if (typeof e != `function`) throw typeof e == `object` && e && `events` in e ? Error(`${t} takes a function of the session, not an events map: defineDynamic(async (ctx) => value). Key work that should run once per session, turn, or tenant with ctx.memo(key, fn).`) : Error(`${t} takes a function: defineDynamic(async (ctx) => value).`);
}
function isDynamicSentinel(e) {
	return typeof e == `object` && !!e && DYNAMIC_SENTINEL in e;
}
function dynamicEvaluate(e) {
	return e[DYNAMIC_SENTINEL];
}
function assertDynamicSentinelKeys(e, t) {
	assertDynamicFunction(dynamicEvaluate(e), `${t} defineDynamic()`);
	let n = Object.keys(e);
	if (n.length > 0) throw Error(`${t} defineDynamic() takes only a function; unknown key(s): ${n.join(`, `)}. Packaging configuration such as build.externalDependencies belongs on the root agent.ts.`);
}
export { assertDynamicSentinelKeys, connectionDefinitionKey, defineDynamic, dynamicEvaluate, isDynamicSentinel, registerDefinitionSource, registerDynamicDefinitionSource, stampDefinitionKey };
