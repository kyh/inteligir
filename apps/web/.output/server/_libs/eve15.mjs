import { isNonEmptyString, isObject, readNonEmptyString } from "./eve6.mjs";
import { $, createLogger, formatError, logError, m, p } from "./eve11.mjs";
import { AuthKey, ContextKey, InitiatorAuthKey, OccurrenceIdKey, ScheduleIdKey, ScheduleInstanceKey, SessionIdKey, SessionTraceSeedKey, contextStorage, loadContext } from "./eve14.mjs";
import { parseJsonObject, parseJsonValue } from "./eve16.mjs";
import { contentPhase } from "./eve17.mjs";
import "./eve20.mjs";
function shouldCaptureInstrumentationContent(e) {
	return e.audience === `public` || e.environment === `development`;
}
function applyAudienceCeiling(e, t) {
	return e.action === `drop` || e.explicitContentAudience === t.audience || shouldCaptureInstrumentationContent(t) ? e : {
		action: `record`,
		recordInputs: !1,
		recordOutputs: !1
	};
}
const CHANNEL_AUDIENCES = [
	`public`,
	`private`,
	`unknown`
];
function normalizeChannelAudience(e) {
	return typeof e == `string` && CHANNEL_AUDIENCES.includes(e) ? e : `unknown`;
}
const DROP_INSTRUMENTATION = { action: `drop` };
function readInstrumentationDecision(e) {
	if (e === void 0) return;
	if (typeof e != `object` || !e || Array.isArray(e)) return DROP_INSTRUMENTATION;
	let t = e;
	return t.action === `drop` ? DROP_INSTRUMENTATION : t.action === `record` && typeof t.recordInputs == `boolean` && typeof t.recordOutputs == `boolean` ? {
		action: `record`,
		recordInputs: t.recordInputs,
		recordOutputs: t.recordOutputs,
		...t.explicitContentAudience !== void 0 && CHANNEL_AUDIENCES.includes(t.explicitContentAudience) ? { explicitContentAudience: t.explicitContentAudience } : void 0
	} : DROP_INSTRUMENTATION;
}
function intersectInstrumentationDecisions(e, t) {
	if (e.action === `drop` || t.action === `drop`) return DROP_INSTRUMENTATION;
	let n = e.explicitContentAudience === void 0 ? t.explicitContentAudience : t.explicitContentAudience === void 0 || e.explicitContentAudience === t.explicitContentAudience ? e.explicitContentAudience : void 0;
	return {
		action: `record`,
		recordInputs: e.recordInputs && t.recordInputs,
		recordOutputs: e.recordOutputs && t.recordOutputs,
		...n === void 0 ? void 0 : { explicitContentAudience: n }
	};
}
const FAIL_CLOSED_FORWARDED_TRACE_ASSERTION = {
	ceiling: {
		recordInputs: !1,
		recordOutputs: !1
	},
	originAudience: `unknown`
};
function decisionToTraceContentCeiling(e) {
	let t = readInstrumentationDecision(e);
	return t?.action === `record` ? {
		recordInputs: t.recordInputs,
		recordOutputs: t.recordOutputs
	} : void 0;
}
function traceContentCeilingToDecision(e) {
	return {
		action: `record`,
		...e
	};
}
function formatTraceContentCeiling(e) {
	return `i${e.recordInputs ? `1` : `0`}o${e.recordOutputs ? `1` : `0`}`;
}
function defaultContentCapture(e, t) {
	let n = shouldCaptureInstrumentationContent(e);
	return {
		recordInputs: n && t?.recordInputs !== !1,
		recordOutputs: n && t?.recordOutputs !== !1
	};
}
function applyLiveDeliveryAudienceCeiling(e, t, n, r) {
	return n !== void 0 && (t === `unknown` || t === n.originAudience) ? e : applyAudienceCeiling(e, {
		audience: t,
		environment: r
	});
}
function readForwardedTraceAssertion(e) {
	if (e === void 0) return;
	if (typeof e != `object` || !e || Array.isArray(e)) return FAIL_CLOSED_FORWARDED_TRACE_ASSERTION;
	let t = e;
	let n = t.ceiling;
	return typeof n != `object` || !n || typeof n.recordInputs != `boolean` || typeof n.recordOutputs != `boolean` || t.originAudience !== `public` && t.originAudience !== `private` && t.originAudience !== `unknown` ? FAIL_CLOSED_FORWARDED_TRACE_ASSERTION : {
		ceiling: {
			recordInputs: n.recordInputs,
			recordOutputs: n.recordOutputs
		},
		originAudience: t.originAudience
	};
}
function resolveForwardedTraceState(e) {
	let t = readForwardedTraceAssertion(e.forwardedTracePolicy);
	let n = readInstrumentationDecision(e.decision);
	if (t !== void 0) {
		let e = traceContentCeilingToDecision(t.ceiling);
		n = n === void 0 ? DROP_INSTRUMENTATION : intersectInstrumentationDecisions(n, e);
	}
	return {
		decision: n,
		forwardedTracePolicy: t,
		traceFlags: n?.action === `drop` ? e.traceFlags & -2 : e.traceFlags
	};
}
function resolveForwardedTraceSeed(e, t) {
	if (e === void 0) return;
	let n = Object.prototype.hasOwnProperty.call(e, `forwardedTracePolicy`);
	return resolveForwardedTraceState({
		decision: e.decision,
		forwardedTracePolicy: n ? e.forwardedTracePolicy : t,
		traceFlags: e.traceFlags
	});
}
const RUNNING_WORK_STATE_KEY = `eve.work`;
function readRunningWork(e) {
	let t = e?.[RUNNING_WORK_STATE_KEY];
	if (t === void 0) return {
		calls: [],
		tasks: []
	};
	if (!isObject(t) || t.version !== 1 || t.calls !== void 0 && !Array.isArray(t.calls) || t.tasks !== void 0 && !Array.isArray(t.tasks)) throw Error(`Corrupt running-work record: invalid version or shape.`);
	return {
		calls: Array.isArray(t.calls) ? Array.from(t.calls) : [],
		tasks: Array.isArray(t.tasks) ? Array.from(t.tasks) : []
	};
}
function writeRunningWork(e, t) {
	let n = readRunningWork(e);
	let r = t.calls ?? n.calls;
	let i = t.tasks ?? n.tasks;
	if (r.length === 0 && i.length === 0) {
		let t = { ...e };
		return delete t[RUNNING_WORK_STATE_KEY], Object.keys(t).length === 0 ? void 0 : t;
	}
	let a = { version: 1 };
	return r.length > 0 && (a.calls = r), i.length > 0 && (a.tasks = i), {
		...e,
		[RUNNING_WORK_STATE_KEY]: a
	};
}
function isWorkflowToolRun(e) {
	return isObject(e) && isNonEmptyString(e.callId) && isNonEmptyString(e.toolName) && isObject(e.origin) && isNonEmptyString(e.origin.turnId) && typeof e.origin.stepIndex == `number` && Number.isSafeInteger(e.origin.stepIndex) && e.origin.stepIndex >= 0 && isObject(e.address) && isNonEmptyString(e.address.runId) && isNonEmptyString(e.address.hookToken);
}
function parseRuns(e) {
	if (!e.every(isWorkflowToolRun)) throw Error(`Corrupt workflow tool run registry: invalid run.`);
	let t = /* @__PURE__ */ new Set();
	for (let n of e) {
		let e = JSON.stringify([n.origin.turnId, n.callId]);
		if (t.has(e)) throw Error(`Corrupt workflow tool run registry: Run identities must be unique.`);
		t.add(e);
	}
	return e.map(copyWorkflowToolRun);
}
function copyWorkflowToolRun(e) {
	return {
		...e,
		origin: { ...e.origin },
		address: { ...e.address }
	};
}
function readRuns(e) {
	return parseRuns(readRunningWork(e).calls);
}
function writeRuns(e, t) {
	return writeRunningWork(e, { calls: parseRuns(t) });
}
function getBlockingWorkflowToolRuns(e, t) {
	return readRuns(e).filter((e) => t === void 0 || e.origin.turnId === t);
}
function registerWorkflowToolRun(e, t) {
	let n = [...readRuns(e.state)];
	let r = n.findIndex((e) => e.origin.turnId === t.origin.turnId && e.callId === t.callId);
	let i = n[r];
	if (i !== void 0 && i.toolName !== t.toolName) throw Error(`Replayed invocation changed its tool identity.`);
	return i === void 0 ? n.push(t) : n[r] = {
		...i,
		...t,
		origin: i.origin,
		address: {
			...i.address,
			...t.address
		}
	}, {
		...e,
		state: writeRuns(e.state, n)
	};
}
function removeBlockingWorkflowToolRuns(e, t, n) {
	let r = readRuns(e.state);
	let i = r.filter((e) => e.origin.turnId !== t || n !== void 0 && e.callId !== n);
	return i.length === r.length ? e : {
		...e,
		state: writeRuns(e.state, i)
	};
}
function findBlockingWorkflowToolRun(e, t, n) {
	let r = getBlockingWorkflowToolRuns(e, n).filter((e) => e.callId === t);
	return r.length === 1 ? r[0] : void 0;
}
function workflowToolContinuations(e, t) {
	return getBlockingWorkflowToolRuns(e, t).map((e) => ({
		callId: e.callId,
		kind: `workflow-tool`,
		onSteer: `keep`,
		version: 1,
		waiting: { hookTokens: [e.address.hookToken] }
	}));
}
function snapshotValue(e) {
	return Array.isArray(e) ? e.map((e) => snapshotValue(e)) : isPlainObject(e) ? objectLike(e, Object.keys(e).map((t) => [t, snapshotValue(e[t])])) : e;
}
function snapshotMutableParts(e) {
	return isDeeplyFrozen(e) ? e : Array.isArray(e) ? e.map((e) => snapshotMutableParts(e)) : isPlainObject(e) ? objectLike(e, Object.keys(e).map((t) => [t, snapshotMutableParts(e[t])])) : e;
}
const deeplyFrozen = /* @__PURE__ */ new WeakSet();
const deeplyFrozenData = /* @__PURE__ */ new WeakSet();
const DYNAMIC_ENTRY = Symbol();
function isDeeplyFrozen(e) {
	return frozenNodeCount(e, 0, deeplyFrozen, !0) !== -1;
}
function isDeeplyFrozenData(e) {
	return frozenNodeCount(e, 0, deeplyFrozenData, !1) !== -1;
}
function staticProperty(e, t) {
	let n = Object.getOwnPropertyDescriptor(e, t);
	return n === void 0 ? t in e ? DYNAMIC_ENTRY : void 0 : `value` in n ? n.value : DYNAMIC_ENTRY;
}
function frozenNodeCount(e, t, n, r) {
	if (e === null || typeof e != `object` && typeof e != `function`) return 0;
	if (!Array.isArray(e) && !isPlainObject(e)) return r ? 0 : -1;
	if (n.has(e)) return 1;
	if (!Object.isFrozen(e) || !r && `toJSON` in e) return -1;
	let i = 1;
	if (Array.isArray(e)) for (let a = 0; a < e.length; a++) {
		let o = r ? e[a] : staticProperty(e, a);
		if (o === DYNAMIC_ENTRY) return -1;
		let s = frozenNodeCount(o, t + 1, n, r);
		if (s === -1) return -1;
		i += s;
	}
	else for (let a in e) {
		if (!Object.hasOwn(e, a)) continue;
		let o = r ? e[a] : staticProperty(e, a);
		if (o === DYNAMIC_ENTRY) return -1;
		let s = frozenNodeCount(o, t + 1, n, r);
		if (s === -1) return -1;
		i += s;
	}
	return (t <= 1 || i >= 32) && n.add(e), i;
}
function diffValue(e, t) {
	if (!Object.is(e, t)) return Array.isArray(e) && Array.isArray(t) ? diffArray(e, t) : isPlainObject(e) && isPlainObject(t) && isDictionary(e) === isDictionary(t) ? diffObject(e, t) : {
		kind: `value`,
		value: t
	};
}
function applyValueDelta(e, t) {
	if (t === void 0) return e;
	switch (t.kind) {
		case `value`: return t.value;
		case `array`: {
			if (!Array.isArray(e)) throw deltaMismatch(`an array`);
			let n = e.slice(0, t.length);
			for (let [e, r] of Object.entries(t.set ?? {})) n[Number(e)] = r;
			for (let [r, i] of Object.entries(t.patch ?? {})) n[Number(r)] = applyValueDelta(e[Number(r)], i);
			return n;
		}
		case `object`: {
			if (!isPlainObject(e)) throw deltaMismatch(`an object`);
			let n = Object.keys(e);
			let r = t.set ?? {};
			let i = t.patch ?? {};
			return objectLike(e, (t.keys ?? impliedKeys(n, r)).map((t) => Object.hasOwn(r, t) ? [t, r[t]] : Object.hasOwn(i, t) ? [t, applyValueDelta(e[t], i[t])] : [t, e[t]]));
		}
	}
}
function diffArray(e, t) {
	let n = [];
	let r = [];
	let i = 0;
	for (let a = 0; a < t.length; a++) {
		if (!(a in t) || a < e.length && !(a in e)) return {
			kind: `value`,
			value: t
		};
		if (a >= e.length) {
			n.push([String(a), t[a]]);
			continue;
		}
		let o = diffValue(e[a], t[a]);
		o === void 0 ? i++ : o.kind === `value` ? n.push([String(a), o.value]) : r.push([String(a), o]);
	}
	if (n.length !== 0 || r.length !== 0 || t.length !== e.length) return i === 0 && r.length === 0 ? {
		kind: `value`,
		value: t
	} : {
		...entryChanges(n, r),
		kind: `array`,
		length: t.length
	};
}
function diffObject(e, t) {
	let n = Object.keys(e);
	let r = Object.keys(t);
	let i = [];
	let a = [];
	let o = 0;
	for (let n of r) {
		if (!Object.hasOwn(e, n)) {
			i.push([n, t[n]]);
			continue;
		}
		let r = diffValue(e[n], t[n]);
		r === void 0 ? o++ : r.kind === `value` ? i.push([n, r.value]) : a.push([n, r]);
	}
	let s = entryChanges(i, a);
	let c = !sameKeys(impliedKeys(n, s.set ?? {}), r);
	if (i.length !== 0 || a.length !== 0 || c) return o === 0 && a.length === 0 ? {
		kind: `value`,
		value: t
	} : c ? {
		...s,
		keys: r,
		kind: `object`
	} : {
		...s,
		kind: `object`
	};
}
function entryChanges(e, t) {
	let n = {};
	return e.length > 0 && (n.set = Object.fromEntries(e)), t.length > 0 && (n.patch = Object.fromEntries(t)), n;
}
function impliedKeys(e, t) {
	let n = new Set(e);
	let r = Object.keys(t).filter((e) => !n.has(e));
	return r.length === 0 ? e : [...e, ...r];
}
function sameKeys(e, t) {
	return e.length === t.length && e.every((e, n) => e === t[n]);
}
function isPlainObject(e) {
	if (typeof e != `object` || !e || Array.isArray(e)) return !1;
	let t = Object.getPrototypeOf(e);
	return t === null || Object.getPrototypeOf(t) === null;
}
function isDictionary(e) {
	return Object.getPrototypeOf(e) === null;
}
function objectLike(e, t) {
	let n = Object.fromEntries(t);
	return isDictionary(e) ? Object.assign(Object.create(null), n) : n;
}
function deltaMismatch(e) {
	return Error(`Value delta does not match its base: expected ${e}.`);
}
const SERIALIZED_INSTRUMENTATION_STATE_KEYS = {
	activeChannelDeliveries: `eve.activeChannelDeliveries`,
	providerState: `eve.harness.instrumentationState`
};
function preserveSerializedInstrumentationState(e, t) {
	let n = e;
	for (let e of Object.values(SERIALIZED_INSTRUMENTATION_STATE_KEYS)) {
		let r = t[e];
		r !== void 0 && (n = {
			...n,
			[e]: r
		});
	}
	return n;
}
const InstrumentationStateKey = new ContextKey(SERIALIZED_INSTRUMENTATION_STATE_KEYS.providerState, { codec: {
	deserialize: deserializeState,
	serialize: (e) => e
} });
function instrumentationStateSlot(e, t, n = {}) {
	let r = stateKey(e, t);
	let i = !0;
	return {
		get: () => i ? contextStorage.getStore()?.get(InstrumentationStateKey)?.[r]?.value : void 0,
		revoke: () => {
			i = !1;
		},
		set: (e) => {
			if (!i) return;
			let t = e === void 0 ? void 0 : cloneAndFreezeJson(parseJsonValue(e));
			writeInstrumentationState((e) => {
				if (t === void 0) return writeSlot(e, r, void 0);
				let i = e[r];
				let a = { value: t };
				return i?.abandoned === !0 && (a.abandoned = !0), assignOwner(a, n), writeSlot(e, r, a);
			});
		}
	};
}
function abandonInstrumentationState(e, t, n = {}) {
	let r = stateKey(e, t);
	writeInstrumentationState((e) => {
		let t = e[r];
		let i = {
			attemptId: n.attemptId ?? t?.attemptId,
			sessionId: n.sessionId ?? t?.sessionId,
			turnId: n.turnId ?? t?.turnId
		};
		let a = { abandoned: !0 };
		return assignOwner(a, i), t?.value !== void 0 && (a.value = t.value), writeSlot(e, r, a);
	});
}
function isInstrumentationStateAbandoned(e, t) {
	return contextStorage.getStore()?.get(InstrumentationStateKey)?.[stateKey(e, t)]?.abandoned === !0;
}
function releaseAllInstrumentationState(e) {
	let t = `\0${e}`;
	releaseMatchingInstrumentationState((e) => e.endsWith(t));
}
function releaseAllInstrumentationAttemptState(e) {
	releaseMatchingInstrumentationState((t, n) => n.attemptId === e);
}
function releaseAllInstrumentationTurnState(e, t) {
	releaseMatchingInstrumentationState((n, r) => r.sessionId === e && (t === void 0 || r.turnId === t));
}
function releaseMatchingInstrumentationState(e) {
	let t = contextStorage.getStore()?.get(InstrumentationStateKey);
	t !== void 0 && Object.entries(t).some(([t, n]) => e(t, n)) && writeInstrumentationState((t) => {
		let n = { ...t };
		for (let [r, i] of Object.entries(t)) e(r, i) && delete n[r];
		return n;
	});
}
function writeSlot(e, t, n) {
	if (n === void 0) {
		let n = { ...e };
		return delete n[t], n;
	}
	return {
		...e,
		[t]: n
	};
}
function writeInstrumentationState(e) {
	writeContextKey(InstrumentationStateKey, e);
}
function assignOwner(e, t) {
	t.attemptId !== void 0 && (e.attemptId = t.attemptId), t.sessionId !== void 0 && (e.sessionId = t.sessionId), t.turnId !== void 0 && (e.turnId = t.turnId);
}
function writeContextKey(e, t) {
	contextStorage.getStore() !== void 0 && loadContext().set(e, (e) => t(e ?? {}));
}
function stateKey(e, t) {
	return `${e}\0${t}`;
}
function deserializeState(e) {
	if (typeof e != `object` || !e || Array.isArray(e)) return {};
	let t = {};
	for (let [n, r] of Object.entries(e)) {
		if (typeof r != `object` || !r || Array.isArray(r)) continue;
		let e = r;
		let i = typeof e.attemptId == `string` ? e.attemptId : void 0;
		let a = typeof e.sessionId == `string` ? e.sessionId : void 0;
		let o = typeof e.turnId == `string` ? e.turnId : void 0;
		let s = {};
		e.abandoned === !0 && (s.abandoned = !0), i !== void 0 && (s.attemptId = i), a !== void 0 && (s.sessionId = a), o !== void 0 && (s.turnId = o), e.value !== void 0 && (s.value = cloneAndFreezeJson(e.value)), t[n] = s;
	}
	return t;
}
function cloneAndFreezeJson(e) {
	if (isDeeplyFrozenData(e)) return e;
	if (Array.isArray(e)) return Object.freeze(e.map((e) => cloneAndFreezeJson(e)));
	if (typeof e != `object` || !e) return e;
	let t = {};
	for (let [n, r] of Object.entries(e)) t[n] = cloneAndFreezeJson(r);
	return Object.freeze(t);
}
function isSampledTrace(e) {
	return !!(e.traceFlags & 1);
}
function resolveTracePolicy(e, t, n) {
	try {
		let n = e?.(t);
		return resolveTracePolicyDecision(n ?? !0, t);
	} catch (e) {
		try {
			n?.(e);
		} catch {}
		return DROP_INSTRUMENTATION;
	}
}
function resolveTracePolicyDecision(e, t) {
	if (e === !1) return DROP_INSTRUMENTATION;
	if (e === !0) {
		let e = shouldCaptureInstrumentationContent(t);
		return {
			action: `record`,
			recordInputs: e,
			recordOutputs: e
		};
	}
	return e.emit ? {
		action: `record`,
		recordInputs: e.recordInputs,
		recordOutputs: e.recordOutputs,
		...e.recordInputs || e.recordOutputs ? { explicitContentAudience: t.audience } : void 0
	} : DROP_INSTRUMENTATION;
}
function summarizeInstrumentationPrincipal(e, t) {
	if (e !== void 0) return e === null ? { type: `none` } : instrumentationPrincipal(e.principalType, shouldCaptureInstrumentationContent(t) ? e.principalId : void 0);
}
function instrumentationPrincipal(e, t) {
	let n = isInstrumentationPrincipalType(e) && e !== `none` ? e : `other`;
	let r = m(t);
	return r === void 0 ? { type: n } : {
		id: r,
		type: n
	};
}
function applyPrincipalTraceDecision(e, t) {
	if (e !== void 0) return e.type !== `none` && t?.action === `record` && t.recordInputs && t.recordOutputs ? e : { type: e.type };
}
function readInstrumentationPrincipals(e, t, n = resolveTracePolicyDecision(!0, t)) {
	return {
		currentPrincipal: applyPrincipalTraceDecision(summarizeInstrumentationPrincipal(e.get(AuthKey), t), n),
		initiatorPrincipal: applyPrincipalTraceDecision(summarizeInstrumentationPrincipal(e.get(InitiatorAuthKey), t), n)
	};
}
function readGatewayRouting(e) {
	if (!isObject(e)) return;
	let t = e;
	let n = pickStrings(isObject(t.affinity) ? t.affinity : void 0, [
		`displacedProvider`,
		`outcome`,
		`pinnedProvider`
	]);
	let r = { ...pickStrings(t, [
		`clientSessionId`,
		`clientSessionIdSource`,
		`finalProvider`
	]) };
	return n !== void 0 && (r.affinity = n), Object.keys(r).length === 0 ? void 0 : r;
}
function pickStrings(e, t) {
	if (e === void 0) return;
	let n = {};
	for (let r of t) {
		let t = readNonEmptyString(e[r]);
		t !== void 0 && (n[r] = t);
	}
	return Object.keys(n).length === 0 ? void 0 : n;
}
function withoutInstrumentationContent(e) {
	return withInstrumentationDecision(e, {
		action: `record`,
		recordInputs: !1,
		recordOutputs: !1
	});
}
function withInstrumentationDecision(e, t) {
	switch (e.type) {
		case `session.started`: return t.recordInputs ? e : Object.freeze({
			...e,
			title: void 0
		});
		case `call.requested`: return t.recordInputs ? e : Object.freeze({
			...e,
			input: void 0,
			capability: Object.freeze({
				...e.capability,
				label: void 0
			})
		});
		case `delivery.consumed`:
		case `model.call.started`: return t.recordInputs ? e : Object.freeze({
			...e,
			input: void 0
		});
		case `interaction.opened`: return t.recordOutputs ? e : Object.freeze({
			...e,
			request: void 0
		});
		case `interaction.settled`: return Object.freeze({
			...e,
			error: t.recordOutputs ? e.error : void 0,
			answer: t.recordInputs ? e.answer : void 0,
			responder: applyPrincipalTraceDecision(e.responder, t)
		});
		case `call.settled`: return t.recordOutputs ? e : Object.freeze({
			...e,
			error: void 0,
			output: void 0
		});
		case `model.call.settled`: return e.outcome === `failed` ? t.recordOutputs ? e : Object.freeze({
			...e,
			error: void 0
		}) : t.recordOutputs ? e : Object.freeze({
			...e,
			content: void 0,
			providerMetadata: e.providerMetadata === void 0 ? void 0 : structuralProviderMetadata(e.providerMetadata)
		});
		case `memory.operation.settled`: return e.outcome === `failed` ? t.recordOutputs ? e : Object.freeze({
			...e,
			error: void 0
		}) : t.recordInputs ? e : Object.freeze({
			...e,
			outputRecords: void 0
		});
		case `model.retried`:
		case `model.settled`:
		case `session.ended`:
		case `turn.settled`: return t.recordOutputs ? e : Object.freeze({
			...e,
			error: void 0
		});
		default: return e;
	}
}
function structuralProviderMetadata(e) {
	let t = e.gateway;
	if (typeof t != `object` || !t || Array.isArray(t)) return Object.freeze({});
	let n = t;
	let r = {};
	for (let e of [
		`cost`,
		`generationId`,
		`marketCost`
	]) {
		let t = n[e];
		(typeof t == `string` || typeof t == `number`) && (r[e] = t);
	}
	let i = readGatewayRouting(n.routing);
	return i !== void 0 && (r.routing = i), Object.freeze(Object.keys(r).length === 0 ? {} : { gateway: Object.freeze(r) });
}
const traceSteps = /* @__PURE__ */ new WeakMap();
const turnScopes = /* @__PURE__ */ new WeakSet();
function instrumentationScope(e, t) {
	let n = e.rootSessionId === void 0 ? {
		...e,
		rootSessionId: e.sessionId
	} : e;
	return t !== void 0 && traceSteps.set(n, t), n;
}
function traceStepIndex(e) {
	return traceSteps.get(e);
}
function turnScope(e) {
	let t = instrumentationScope({
		...e,
		attempt: 0,
		runId: e.turnId
	});
	return turnScopes.add(t), t;
}
function isTurnScope(e) {
	return turnScopes.has(e);
}
function copyScopeMarks(e, t) {
	let n = traceSteps.get(e);
	n !== void 0 && traceSteps.set(t, n), turnScopes.has(e) && turnScopes.add(t);
}
const log$2 = createLogger(`harness.instrumentation-dispatch`);
function createInstrumentationDispatcher(e, t) {
	let n = t.handlerTimeoutMs ?? 5e3;
	let r = normalizeDispatchGroups(e);
	let i = [
		...r.serialBefore,
		...r.parallel,
		...r.serialAfter
	];
	let a = /* @__PURE__ */ new Set();
	function forTrace(e, t) {
		let o = /* @__PURE__ */ new WeakMap();
		let s = t?.ceiling === void 0 ? void 0 : traceContentCeilingToDecision(t.ceiling);
		let c = new Map(i.map((t) => {
			let n = resolveTracePolicy(t.tracePolicy, e, (e) => {
				a.has(t) || (a.add(t), log$2.warn(`instrumentation provider trace policy failed`, {
					error: formatError(e),
					provider: t.name
				}));
			});
			return [t, s === void 0 ? n : intersectInstrumentationDecisions(n, s)];
		}));
		let l = [...c.values()].some((e) => e.action === `record` && e.recordInputs);
		let u = [...c.values()].some((e) => e.action === `record` && e.recordOutputs);
		let d = l || u;
		let f = r.parallel.map((e) => c.get(e));
		return {
			authoredCapturesInputs: f.some((e) => e?.action === `record` && e.recordInputs),
			authoredCapturesOutputs: f.some((e) => e?.action === `record` && e.recordOutputs),
			capturesContent: d,
			capturesInputs: l,
			capturesOutputs: u,
			forTrace,
			publish: async (e) => {
				let t = snapshotInstrumentationEvent(withInstrumentationDecision(e, {
					action: `record`,
					recordInputs: l,
					recordOutputs: u
				}), o, e);
				let i = /* @__PURE__ */ new Map();
				let visibleEvent = (e) => {
					let n = c.get(e);
					if (n === void 0 || n.action === `drop`) return withoutInstrumentationContent(t);
					if (n.recordInputs && n.recordOutputs) return t;
					let r = `${String(n.recordInputs)}:${String(n.recordOutputs)}`;
					let a = i.get(r);
					return a === void 0 && (a = withInstrumentationDecision(t, n), i.set(r, a)), a;
				};
				let admitted = (e) => c.get(e)?.action === `record`;
				try {
					try {
						for (let e of r.serialBefore) admitted(e) && await dispatchToProvider(e, t, n, () => visibleEvent(e));
						let e = r.parallel.filter(admitted);
						if (e.length === 1) {
							let r = e[0];
							await dispatchToProvider(r, t, n, () => visibleEvent(r));
						} else if (e.length > 1) {
							let r = (await Promise.allSettled(e.map((e) => dispatchToProvider(e, t, n, () => visibleEvent(e))))).find((e) => e.status === `rejected`);
							if (r !== void 0) throw r.reason;
						}
					} finally {
						for (let e of r.serialAfter) admitted(e) && await dispatchToProvider(e, t, n, () => visibleEvent(e));
					}
				} finally {
					releaseTerminalState(t);
				}
			}
		};
	}
	let o = !1;
	return {
		capturesContent: !1,
		forTrace,
		async publish(e) {
			o || (o = !0, log$2.debug(`instrumentation event published without trace binding`, { eventType: e.type }));
		}
	};
}
function snapshotInstrumentationEvent(e, t, n) {
	let r = t.get(n);
	if (r !== void 0) return r;
	let i = snapshotPlainValue(e, t);
	return `scope` in n && `scope` in i && copyScopeMarks(n.scope, i.scope), t.set(n, i), i;
}
function snapshotPlainValue(e, t) {
	if (Array.isArray(e)) {
		let n = t.get(e);
		if (n !== void 0) return n;
		let r = [];
		t.set(e, r);
		for (let n of e) r.push(snapshotPlainValue(n, t));
		return Object.freeze(r);
	}
	if (typeof e != `object` || !e) return e;
	let n;
	try {
		n = Object.getPrototypeOf(e);
	} catch {
		return e;
	}
	if (n !== Object.prototype && n !== null) return e;
	let r = t.get(e);
	if (r !== void 0) return r;
	let i = {};
	t.set(e, i);
	for (let [n, r] of Object.entries(e)) i[n] = snapshotPlainValue(r, t);
	return Object.freeze(i);
}
function normalizeDispatchGroups(e) {
	if (!Array.isArray(e)) {
		let t = e;
		return {
			parallel: t.parallel ?? [],
			serialAfter: t.serialAfter ?? [],
			serialBefore: t.serialBefore ?? []
		};
	}
	return {
		parallel: [],
		serialAfter: [],
		serialBefore: e.map((e, t) => ({
			...e,
			name: e.name ?? `provider-${String(t)}`
		}))
	};
}
async function dispatchToProvider(e, t, n, r) {
	let i = t.type.endsWith(`.started`) || t.type === `delivery.consumed` || t.type === `call.requested` || t.type === `interaction.opened`;
	if (`scope` in t && isTurnScope(t.scope) && e.receivesTurnScopes !== !0) return;
	let a = stateOwner(t);
	let o = e.name;
	let s = e.stateNamespace ?? o;
	if (isInstrumentationStateAbandoned(s, t.idempotencyKey)) return;
	let c = e.events?.[t.type];
	if (c === void 0) return;
	let l = instrumentationStateSlot(s, t.idempotencyKey, a);
	try {
		await withTimeout(async () => {
			let t = r();
			await c(e.projectEvent === void 0 ? t : await e.projectEvent(t), { state: l });
		}, n, () => {
			l.revoke(), i && abandonInstrumentationState(s, t.idempotencyKey, a);
		}) || log$2.warn(`instrumentation provider timed out`, {
			boundary: t.type,
			provider: o,
			timeoutMs: n
		});
	} catch (e) {
		log$2.warn(`instrumentation provider failed`, {
			boundary: t.type,
			error: formatError(e),
			provider: o
		});
	} finally {
		l.revoke();
	}
}
async function withTimeout(e, t, n) {
	let r;
	try {
		return await Promise.race([Promise.resolve(e()).then(() => !0), new Promise((e) => {
			r = setTimeout(() => {
				n(), e(!1);
			}, t);
		})]);
	} finally {
		clearTimeout(r);
	}
}
function stateOwner(e) {
	return e.type === `delivery.consumed` || e.type === `delivery.settled` && e.outcome === `ignored` || e.type === `delivery.settled` && e.outcome === `handled` || e.type === `delivery.settled` && e.outcome === `failed` || e.type === `memory.operation.started` || e.type === `memory.operation.settled` && e.outcome === `completed` || e.type === `memory.operation.settled` && e.outcome === `failed` ? {
		sessionId: e.sessionId,
		turnId: e.turnId
	} : `scope` in e ? e.type.startsWith(`call.`) || e.type.startsWith(`interaction.`) ? {
		sessionId: e.scope.sessionId,
		turnId: e.scope.turnId
	} : e.type.startsWith(`model.call.`) || e.type.startsWith(`model.`) ? { attemptId: attemptIdempotencyKey(e.scope) } : {} : {};
}
function releaseTerminalState(e) {
	isTerminal(e.type) && releaseAllInstrumentationState(e.idempotencyKey), (e.type === `model.settled` || e.type === `model.retried`) && releaseAllInstrumentationAttemptState(attemptIdempotencyKey(e.scope)), e.type === `session.ended` && releaseAllInstrumentationTurnState(e.sessionId), e.type === `turn.settled` && e.outcome !== `completed` && releaseAllInstrumentationTurnState(e.sessionId, e.turnId);
}
function isTerminal(e) {
	return e.endsWith(`.completed`) || e.endsWith(`.failed`) || e.endsWith(`.cancelled`) || e.endsWith(`.settled`) || e === `session.ended` || e === `model.retried`;
}
function sessionIdempotencyKey(e) {
	return `session:${e}`;
}
function turnIdempotencyKey(e, t) {
	return `turn:${e}:${t}`;
}
function attemptIdempotencyKey(e) {
	return `model-run:${e.sessionId}:${e.runId}:${e.attempt}`;
}
function modelCallIdempotencyKey(e, t, n) {
	return `model:${e.sessionId}:${e.runId}:${e.attempt}:${String(t)}:${String(n)}`;
}
function toolCallIdempotencyKey(e, t, n) {
	return `tool:${e.sessionId}:${e.runId}:${e.attempt}:${t}:${String(n)}`;
}
function inputIdempotencyKey(e, t, n) {
	return `input:${e}:${t}:${n}`;
}
function channelDeliveryIdempotencyKey(e, t) {
	return `channel-delivery:${e}:${t}`;
}
function actionIdempotencyKey(e, t, n) {
	return `action:${e}:${t}:${n}`;
}
const INSTRUMENTATION_PRINCIPAL_TYPES = [
	`anonymous`,
	`app`,
	`local-dev`,
	`none`,
	`other`,
	`runtime`,
	`service`,
	`unknown`,
	`user`
];
function isInstrumentationPrincipalType(e) {
	return INSTRUMENTATION_PRINCIPAL_TYPES.some((t) => t === e);
}
function createInstrumentationHooks(e, t = {}) {
	return createInstrumentationDispatcher(e, t);
}
const traceStateKey = (e, t) => JSON.stringify([e, t]);
function traceStateValue(e, t, n) {
	return e?.entries[traceStateKey(t, n)]?.value;
}
const emptyAgentTraceContextState = () => ({ entries: {} });
function deserializeAgentTraceContextState(e) {
	try {
		let t = parseJsonObject(e);
		if (typeof t.entries != `object` || t.entries === null || Array.isArray(t.entries)) return emptyAgentTraceContextState();
		let n = {};
		for (let [e, r] of Object.entries(t.entries)) {
			if (typeof r != `object` || !r || Array.isArray(r)) continue;
			let t = r;
			t.kind !== `session` && t.kind !== `turn` && t.kind !== `checkpoint` && t.kind !== `action` || t.value === null || typeof t.value != `object` || Array.isArray(t.value) || (n[e] = r);
		}
		return { entries: n };
	} catch {
		return emptyAgentTraceContextState();
	}
}
const AgentTraceContextKey = new ContextKey("eve.harness.agentTrace", { codec: {
	deserialize: deserializeAgentTraceContextState,
	serialize: (e) => e
} });
function currentTraceSessionId(e) {
	return traceStateValue(contextStorage.getStore()?.get(AgentTraceContextKey), `session`, e)?.traceSessionId;
}
function pruneAgentTraceState(e, t, n) {
	try {
		pruneTraceOwnership(e, t, n);
	} catch (e) {
		createLogger(`tracing.retention`).warn(`could not reconcile trace ownership; preserving trace state`, { error: e });
	}
}
function pruneTraceOwnership(e, t, n) {
	let r = e.get(AgentTraceContextKey);
	if (r === void 0) return;
	let i = new Set(getBlockingWorkflowToolRuns(n).map((e) => e.callId));
	let a = Object.fromEntries(Object.entries(r.entries).filter(([, e]) => e.kind !== `action` || e.value.sessionId !== t || e.active || i.has(e.value.callId)));
	e.set(AgentTraceContextKey, {
		...r,
		entries: a
	});
}
function readSessionTraceDecision(e, t) {
	return traceStateValue(e.get(AgentTraceContextKey), `session`, t)?.decision;
}
function preserveSerializedAgentTraceState(e, t) {
	let n = t[AgentTraceContextKey.name];
	return n === void 0 ? e : {
		...e,
		[AgentTraceContextKey.name]: n
	};
}
function readTurnTraceContext(e, t, n) {
	let r = e[AgentTraceContextKey.name];
	if (r === void 0) return;
	let i = deserializeAgentTraceContextState(r);
	let a = traceStateValue(i, `turn`, JSON.stringify([t, n]));
	return a === void 0 ? void 0 : withTraceDecision(e, a.context, traceStateValue(i, `session`, t)?.decision);
}
function readActionTraceContext(e, t, n, r) {
	let i = e[AgentTraceContextKey.name];
	if (i === void 0) return;
	let a = deserializeAgentTraceContextState(i);
	let o = traceStateValue(a, `action`, actionIdempotencyKey(t, n, r));
	if (o !== void 0) return withTraceDecision(e, {
		...o.context,
		isRemote: !1
	}, traceStateValue(a, `session`, o.sessionId)?.decision);
}
function withTraceDecision(e, t, n) {
	let r = e[SessionTraceSeedKey.name];
	let i = resolveForwardedTraceSeed({
		decision: n ?? r?.decision,
		forwardedTracePolicy: r?.forwardedTracePolicy,
		traceFlags: t.traceFlags
	});
	let a = i.decision;
	let o = i.forwardedTracePolicy;
	let s = decisionToTraceContentCeiling(a);
	let c = {
		...t,
		traceFlags: i.traceFlags
	};
	if (o === void 0) return a === void 0 ? c : {
		...c,
		decision: a
	};
	let l = s === void 0 ? o : {
		...o,
		ceiling: s
	};
	return a === void 0 ? {
		...c,
		forwardedTracePolicy: l
	} : {
		...c,
		decision: a,
		forwardedTracePolicy: l
	};
}
var ContextAgentTraceStateStore = class {
	get(e, t) {
		let n = contextStorage.getStore()?.get(AgentTraceContextKey)?.entries[traceStateKey(e === `anchor` ? `action` : e, t)];
		if (!(n === void 0 || n.kind === `action` && !(e === `anchor` ? n.retained : n.active))) return n.value;
	}
	set(e, t, n) {
		updateState((r) => {
			let i = traceStateKey(e === `anchor` ? `action` : e, t);
			let a = r.entries[i];
			let o = e === `action` || e === `anchor` ? {
				kind: `action`,
				value: n,
				active: e === `action` || a?.kind === `action` && a.active,
				retained: e === `anchor` || a?.kind === `action` && a.retained
			} : {
				kind: e,
				value: n
			};
			return {
				...r,
				entries: {
					...r.entries,
					[i]: o
				}
			};
		});
	}
	delete(e, t) {
		updateState((n) => {
			let r = traceStateKey(e === `anchor` ? `action` : e, t);
			let i = n.entries[r];
			let a = { ...n.entries };
			return i?.kind === `action` && e === `action` && i.retained ? a[r] = {
				...i,
				active: !1
			} : i?.kind === `action` && e === `anchor` && i.active ? a[r] = {
				...i,
				retained: !1
			} : delete a[r], {
				...n,
				entries: a
			};
		});
	}
	update(e, t, n) {
		let r = this.get(e, t);
		r !== void 0 && this.set(e, t, n(r));
	}
	entries(e) {
		return Object.entries(contextStorage.getStore()?.get(AgentTraceContextKey)?.entries ?? {}).flatMap(([t, n]) => n.kind === (e === `anchor` ? `action` : e) && (n.kind !== `action` || (e === `anchor` ? n.retained : n.active)) ? [[JSON.parse(t)[1], n.value]] : []);
	}
};
function updateState(e) {
	loadContext().set(AgentTraceContextKey, (t) => e(t ?? emptyAgentTraceContextState()));
}
const INSTRUMENTATION_RUNTIME_KEY = Symbol.for(`eve.instrumentation-runtime`);
const store = globalThis;
function registerInstrumentationRuntime(e) {
	let t = store[INSTRUMENTATION_RUNTIME_KEY];
	return t === void 0 ? (store[INSTRUMENTATION_RUNTIME_KEY] = e, e) : (t.otelSettings = e.otelSettings, t);
}
function getInstrumentationRuntime() {
	return store[INSTRUMENTATION_RUNTIME_KEY];
}
const FRAMEWORK_CHANNEL_KINDS = /* @__PURE__ */ new Set([
	`http`,
	`schedule`,
	`subagent`
]);
function isInstrumentationChannelKind(e) {
	return e.startsWith(`channel:`) || FRAMEWORK_CHANNEL_KINDS.has(e);
}
function normalizeInstrumentationChannelKind(e) {
	return e !== void 0 && isInstrumentationChannelKind(e) ? e : `unknown`;
}
const CONVERSATION_SPACE_TYPES = [`direct`, `shared`];
function readSpaceId(e) {
	if (typeof e != `string`) return;
	let t = e.trim();
	if (!(t.length === 0 || t.length > 512 || /[\u0000-\u001f\u007f]/u.test(t))) return t;
}
function normalizeConversationSpace(e) {
	if (typeof e != `object` || !e || Array.isArray(e)) return;
	let t = e;
	let n = readSpaceId(t.id);
	let r = t.type;
	if (n === void 0 || typeof r != `string` || !CONVERSATION_SPACE_TYPES.includes(r)) return;
	let i = readSpaceId(t.workspaceId);
	let a = t.visibility === `public` || t.visibility === `private` ? t.visibility : void 0;
	return {
		id: n,
		type: r,
		...a !== void 0 && { visibility: a },
		...i !== void 0 && { workspaceId: i }
	};
}
const UNKNOWN_CONVERSATION_CONTEXT = {
	audience: `unknown`,
	channel: { kind: `unknown` },
	environment: `production`,
	principalType: `anonymous`
};
function resolveConversationContext(e, t, n = {}) {
	return e === void 0 ? {
		...UNKNOWN_CONVERSATION_CONTEXT,
		audience: t.forwardedTracePolicy?.originAudience ?? `unknown`,
		channel: { kind: normalizeInstrumentationChannelKind(t.channelKind) },
		environment: t.environment,
		principalType: t.principalType ?? `anonymous`
	} : !n.forwardedOverridesStored || t.forwardedTracePolicy === void 0 ? e : {
		...e,
		audience: t.forwardedTracePolicy.originAudience
	};
}
const ConversationContextKey = new ContextKey(`eve.conversation`, { codec: {
	serialize: (e) => e,
	deserialize: (e) => {
		if (typeof e != `object` || !e || Array.isArray(e)) return UNKNOWN_CONVERSATION_CONTEXT;
		let t = normalizeConversationContext(e);
		return t === void 0 ? UNKNOWN_CONVERSATION_CONTEXT : t;
	}
} });
function normalizeConversationContext(e) {
	if (typeof e != `object` || !e || Array.isArray(e)) return;
	let t = e;
	let n = normalizeConversationChannel(t.channel);
	let r = t.environment;
	let i = t.principalType;
	if (n === void 0 || r !== `development` && r !== `preview` && r !== `production` || !isNonEmptyString(i)) return;
	let a = normalizeConversationSpace(t.space);
	return {
		audience: normalizeChannelAudience(t.audience),
		channel: n,
		environment: r,
		principalType: i,
		...a !== void 0 && { space: a }
	};
}
function normalizeConversationChannel(e) {
	if (typeof e != `object` || !e || Array.isArray(e)) return;
	let t = e;
	return {
		kind: normalizeInstrumentationChannelKind(typeof t.kind == `string` ? t.kind : void 0),
		name: isNonEmptyString(t.name) ? t.name : void 0
	};
}
const clientContextKey = `__eveClientContext`;
function attachClientContext(e, t) {
	return t !== void 0 && (e[clientContextKey] = t), e;
}
function readClientContext(e) {
	return e?.[clientContextKey];
}
function omitClientContext(e) {
	if (readClientContext(e) === void 0) return e;
	let { [clientContextKey]: t, ...n } = e;
	return n;
}
function attachInputText(e, t) {
	return t !== void 0 && (e["__eveInputText"] = t), e;
}
function readInputText(e) {
	return e?.["__eveInputText"];
}
function readAnswerText(e) {
	if (typeof e?.message == `string`) return readInputText(e) ?? e.message;
}
function eveOutputMapping(e) {
	return {
		attributes(t, n) {
			let r = {};
			for (let [e, i] of Object.entries(n)) e === `agent.connection.name` ? r[`eve.connection.name`] = i : t.type === `channelRequest` && e === `agent.channel.name` ? r[`eve.channel.name`] = i : t.type === `channelRequest` && e === `agent.channel.kind` ? r[`eve.channel.kind`] = i : r[e] = i;
			if (n[`agent.run.id`] !== void 0) {
				let i = e?.resolve(t) ?? {
					platform: process.env.VERCEL_ENV === void 0 ? `other` : `vercel`,
					traceSessionId: typeof n[`agent.run.id`] == `string` ? currentTraceSessionId(n[`agent.run.id`]) : void 0
				};
				i?.platform === `vercel` && i.traceSessionId !== void 0 && (r[`vercel.session_id`] = i.traceSessionId);
			}
			return r;
		},
		link: (e, t) => ({ "eve.link.type": t.relationship === `execution.delivery` ? `workflow.delivery` : t.relationship })
	};
}
const log$1 = createLogger(`channel.delivery`);
const DeliveryAttemptKey = new ContextKey(`eve.channelDeliveryAttempt`);
function recordChannelDeliveryFailure(e, t) {
	let n = contextStorage.getStore()?.get(DeliveryAttemptKey);
	n !== void 0 && (n.failure ??= {
		code: e,
		errorId: t
	});
}
async function withChannelDeliverySpan(e, t) {
	let n = contextStorage.getStore();
	if (n === void 0) return t();
	let r = {};
	let i = Date.now();
	n.setVirtualContext(DeliveryAttemptKey, r);
	try {
		await t();
	} finally {
		n.delete(DeliveryAttemptKey);
	}
	if (e.reachesPerson || r.failure !== void 0) try {
		await recordDelivery(n, e, r, i);
	} catch (e) {
		log$1.warn(`recording a channel delivery span failed`, { error: e });
	}
}
async function recordDelivery(e, t, n, r) {
	let i = e.get(SessionIdKey);
	if (i === void 0) return;
	let a = t.turnId === void 0 ? void 0 : await getInstrumentationRuntime()?.readTurnTraceContext?.(i, t.turnId);
	let { connectionEventTraceContext: o, sideSpanHost: s } = await import("./_43.mjs");
	let c = s(e, o(a));
	if (c === void 0) return;
	let l = `agent.channel.deliver`;
	let u = {
		"agent.channel.kind": p(t.adapterKind, 128),
		"agent.channel.event.type": t.eventType,
		"agent.channel.delivery.outcome": n.failure === void 0 ? `completed` : `failed`,
		"agent.run.id": p(i, 256),
		"operation.name": l,
		"resource.name": l
	};
	t.turnId !== void 0 && (u[`agent.turn.id`] = t.turnId), n.failure?.errorId !== void 0 && (u[`eve.error.id`] = n.failure.errorId);
	let d = $({
		tracerName: `eve.channel`,
		mapping: eveOutputMapping()
	}).startSpan({
		type: `step`,
		operationId: l,
		name: l,
		kind: `PRODUCER`,
		attributes: u,
		startTimeMs: r
	}, { context: c });
	n.failure === void 0 ? d.setStatus(`OK`) : d.fail(void 0, n.failure.code), d.end();
}
const log = createLogger(`channel.adapter`);
function defaultDeliverResult(e) {
	if (e.message !== void 0) return attachClientContext(attachInputText({
		answers: e.answers,
		message: e.message,
		context: e.context,
		outputSchema: e.outputSchema
	}, readInputText(e)), readClientContext(e));
	if (e.answers !== void 0 && e.answers.length > 0) return attachClientContext({
		answers: e.answers,
		context: e.context,
		outputSchema: e.outputSchema
	}, readClientContext(e));
	if (e.context !== void 0 && e.context.length > 0 || (readClientContext(e)?.length ?? 0) > 0) return attachClientContext({
		context: e.context,
		outputSchema: e.outputSchema
	}, readClientContext(e));
	if (e.outputSchema !== void 0) return { outputSchema: e.outputSchema };
}
function getAdapterKind(e) {
	return e.kind;
}
function seedChannelState(e, t) {
	return {
		...structuredClone(e),
		...snapshotValue(t)
	};
}
async function callAdapterEventHandler(e, t, n) {
	let r = `facts` in t ? `committed` : t.type;
	let i = e[r];
	if (i === void 0) return;
	let a = getAdapterKind(e);
	await withChannelDeliverySpan({
		adapterKind: a,
		eventType: r,
		reachesPerson: reachesPerson(t),
		turnId: n.scope?.turnId
	}, async () => {
		try {
			await i(t, n);
		} catch (e) {
			recordChannelDeliveryFailure(`channel_handler_failed`, logError(log, `adapter event handler threw — event swallowed`, e, {
				adapterKind: a,
				eventType: r
			}));
		}
	});
}
function reachesPerson(e) {
	return `facts` in e ? !1 : e.type === `interaction.opened` || e.type === `content.completed` && e.data.kind === `text` && contentPhase(e.data.phase) === `reply`;
}
var SessionStrandedError = class SessionStrandedError extends Error {
	owner;
	constructor(e, t) {
		super(t ?? describeStrandedSession(e)), this.name = `SessionStrandedError`, this.owner = e;
	}
	static is(e) {
		return e instanceof SessionStrandedError || typeof e == `object` && !!e && Reflect.get(e, `name`) === `SessionStrandedError` && typeof Reflect.get(e, `owner`) == `object`;
	}
};
function describeStrandedSession(e, t) {
	return `This session is stranded: ${e.eveVersion === void 0 ? `it was created by an earlier eve release` : `it was created by eve ${e.eveVersion}`} on a deployment that is no longer available, so it cannot process messages. ${t ?? `Reset the session to start fresh.`}`;
}
const LINEAGE = Symbol.for(`eve.error.lineage`);
var EveError = class EveError extends Error {
	static errorName = `EveError`;
	code;
	constructor(e, t, n) {
		if (super(t, n), new.target !== EveError && !Object.hasOwn(new.target, `errorName`)) throw TypeError(`${new.target.name} must declare its own static errorName.`);
		this.name = new.target.errorName, this.code = e;
		let r = [new.target.errorName];
		for (let e = new.target; e !== EveError;) e = Object.getPrototypeOf(e), r.push(e.errorName);
		Object.defineProperty(this, LINEAGE, { value: Object.freeze(r) });
	}
	static is(e) {
		if (typeof e != `object` || !e) return !1;
		let t = Reflect.get(e, LINEAGE);
		return Array.isArray(t) && t.includes(this.errorName);
	}
};
var SessionNotActiveError = class extends EveError {
	static errorName = `SessionNotActiveError`;
	retryable;
	constructor(e = {}) {
		let t = e.retryable === !0;
		super(t ? `session_not_ready` : `session_not_active`, t ? `The session is not ready to accept commands. Retry shortly.` : `The session is no longer active. Start a new session.`), this.retryable = t;
	}
};
const EVE_URL_SCHEME = `eve-url:`;
function serializeUrlFilePart(e) {
	return `${EVE_URL_SCHEME}${e.href}`;
}
function isSerializedUrlFilePart(e) {
	return typeof e == `string` && e.startsWith(EVE_URL_SCHEME);
}
function deserializeUrlFilePart(e) {
	return new URL(e.slice(8));
}
const INTERNAL_REF_SCHEMES = [
	EVE_URL_SCHEME,
	"eve-sandbox:",
	"chat-sdk-file:"
];
function hasInternalRefScheme(e) {
	let t = /^\s*([a-z][a-z\d+.-]*:)/i.exec(e)?.[1]?.toLowerCase();
	return t !== void 0 && INTERNAL_REF_SCHEMES.includes(t);
}
const SCHEME_PREFIX = /^[a-z][a-z\d+.-]*:/i;
const REFERENCE = { kind: `reference` };
const UNREADABLE = { kind: `unreadable` };
function readFileData(e) {
	if (e instanceof Uint8Array) return {
		bytes: Buffer.isBuffer(e) ? e : Buffer.from(e),
		kind: `bytes`
	};
	if (e instanceof ArrayBuffer) return {
		bytes: Buffer.from(new Uint8Array(e)),
		kind: `bytes`
	};
	if (e instanceof URL) return e.protocol === `data:` ? decodeDataUrl(e.href) : {
		kind: `link`,
		url: e
	};
	if (typeof e == `string`) return readStringData(e);
	if (typeof e != `object` || !e) return UNREADABLE;
	let t = e;
	switch (t.type) {
		case `data`: return readFileData(t.data);
		case `url`: return t.url instanceof URL || typeof t.url == `string` ? readFileData(t.url) : UNREADABLE;
		case `text`: return typeof t.text == `string` ? {
			bytes: Buffer.from(t.text, `utf8`),
			kind: `bytes`
		} : UNREADABLE;
		case `reference`: return REFERENCE;
		default: return isProviderReference(e) ? REFERENCE : UNREADABLE;
	}
}
function isUnresolvedFileData(e) {
	if (e instanceof Uint8Array || e instanceof ArrayBuffer) return !1;
	if (typeof e == `string`) return SCHEME_PREFIX.test(e) && !e.startsWith(`data:`);
	if (e instanceof URL) return e.protocol !== `data:`;
	if (typeof e != `object` || !e) return !0;
	let t = e;
	switch (t.type) {
		case `data`: return isUnresolvedFileData(t.data);
		case `url`: return !0;
		case `text`: return typeof t.text != `string`;
		case `reference`: return !1;
		default: return !isProviderReference(e);
	}
}
function getKnownByteLength(e) {
	return e instanceof Uint8Array || e instanceof ArrayBuffer ? e.byteLength : e instanceof URL ? e.protocol === `data:` ? computeStringByteLength(e.href) : null : typeof e == `string` ? e.startsWith(`data:`) ? computeStringByteLength(e) : SCHEME_PREFIX.test(e) ? null : estimateBase64ByteLength(e) : null;
}
function readStringData(e) {
	if (e.startsWith(`data:`)) return decodeDataUrl(e);
	if (SCHEME_PREFIX.test(e)) {
		if (hasInternalRefScheme(e)) return UNREADABLE;
		let t = URL.parse(e);
		return t === null ? UNREADABLE : {
			kind: `link`,
			url: t
		};
	}
	return {
		bytes: Buffer.from(e, `base64`),
		kind: `bytes`
	};
}
function isProviderReference(e) {
	let t = Object.values(e);
	return t.length > 0 && t.every((e) => typeof e == `string`);
}
function decodeDataUrl(e) {
	let t = e.indexOf(`,`);
	if (t === -1) return UNREADABLE;
	let n = e.slice(5, t);
	let r = e.slice(t + 1);
	if (n.endsWith(`;base64`)) return {
		bytes: Buffer.from(r, `base64`),
		kind: `bytes`
	};
	try {
		return {
			bytes: Buffer.from(decodeURIComponent(r), `utf8`),
			kind: `bytes`
		};
	} catch {
		return UNREADABLE;
	}
}
function computeStringByteLength(e) {
	let t = e.indexOf(`,`);
	if (t === -1) return null;
	let n = e.slice(5, t);
	let r = e.slice(t + 1);
	if (n.endsWith(`;base64`)) return estimateBase64ByteLength(r);
	try {
		return Buffer.byteLength(decodeURIComponent(r), `utf8`);
	} catch {
		return Buffer.byteLength(r, `utf8`);
	}
}
function estimateBase64ByteLength(e) {
	let t = e.trimEnd();
	if (t.length === 0) return 0;
	let n = 0;
	return t.endsWith(`==`) ? n = 2 : t.endsWith(`=`) && (n = 1), Math.max(0, Math.floor(t.length * 3 / 4) - n);
}
function readSerializedSessionSchedule(e) {
	let t = e[ScheduleIdKey.name];
	if (typeof t != `string`) return;
	let n = e[ScheduleInstanceKey.name];
	let r = e[OccurrenceIdKey.name];
	return {
		definition: t,
		instance: typeof n == `string` ? n : void 0,
		occurrenceId: typeof r == `string` ? r : void 0
	};
}
function readSessionSchedule(e) {
	let t = e.get(ScheduleIdKey);
	if (t !== void 0) return {
		definition: t,
		instance: e.get(ScheduleInstanceKey),
		occurrenceId: e.get(OccurrenceIdKey)
	};
}
const CHANNEL_INSTRUMENTATION_KIND = Symbol.for(`eve.channel.instrumentationKind`);
const channelInstrumentationKinds = /* @__PURE__ */ new Map();
function isCompiledChannel(e) {
	return typeof e == `object` && !!e && e.__kind === `eve:channel`;
}
function getChannelInstrumentationKind(e) {
	if (!isCompiledChannel(e)) return;
	let t = Reflect.get(e, CHANNEL_INSTRUMENTATION_KIND);
	if (typeof t == `string` && t.length > 0) return t;
	let n = e.adapter.kind;
	if (typeof n == `string` && n.startsWith(`channel:`)) return n;
	let r = channelRouteSignature(e);
	return r === void 0 ? void 0 : channelInstrumentationKinds.get(r);
}
function setChannelInstrumentationKind(e, t) {
	Object.defineProperty(e, CHANNEL_INSTRUMENTATION_KIND, {
		configurable: !0,
		enumerable: !1,
		value: t
	});
	let n = channelRouteSignature(e);
	n !== void 0 && channelInstrumentationKinds.set(n, t);
}
function channelRouteSignature(e) {
	if (e.routes.length !== 0) return e.routes.map((e) => `${e.method.toUpperCase()} ${e.path}`).sort().join(`
`);
}
const HTTP_ADAPTER = { kind: "http" };
const REPLACED = {
	"action.input.appended": "`call.input`",
	"agent.started": "`child.opened`, which names the call whose run opened the child session",
	"approval.candidate": "`response.submitted` and `response.settled` (`refused`, `failed`, `expired`, `withdrawn`); the responder is the principal of the response's delivery",
	"approval.settled": "`interaction.settled` with `outcome: \"accepted\"` or `\"declined\"`; `cause.responseId` names the deciding response",
	"authorization.completed": "`interaction.settled` for the sign-in interaction",
	"authorization.required": "`interaction.opened` with `request.kind: \"sign-in\"`",
	"input.requested": "`interaction.opened`, one per request; one commit's requests are one batch",
	"input.resolved": "`interaction.settled`, one per request",
	"action.partial": "`call.progress`",
	"action.result": "`call.settled`, the only place a call's output appears",
	"actions.requested": "`call.requested`, one per call",
	"compaction.completed": "`context.settled` with `kind: \"compaction\"`",
	"compaction.requested": "`context.started` with `kind: \"compaction\"`",
	"context.cleared": "`context.settled` with `kind: \"clear\"`",
	"message.appended": "`content.delta` with `kind: \"text\"`",
	"message.completed": "`content.completed`; `phase: \"reply\"` marks the reply, instead of `finishReason`",
	"message.received": "`delivery.consumed`",
	"reasoning.appended": "`content.delta` with `kind: \"reasoning\"`",
	"reasoning.completed": "`content.completed` with `kind: \"reasoning\"`",
	"result.completed": "`content.completed` with `kind: \"result\"`",
	"session.completed": "`session.ended` with `outcome: \"completed\"`",
	"session.failed": "`session.ended` with `outcome: \"failed\"`",
	"session.waiting": "`delivery.settled` (a message's response is done) or `turn.settled`, and `idle(ctx.view)` from `eve/events` (nothing is running)",
	"step.completed": "`model.settled`",
	"step.failed": "`model.settled` with `outcome: \"failed\"`",
	"step.started": "`model.started`, or `model.requested` before the model is chosen",
	"task.settled": "`call.settled` for each call the task served",
	"turn.cancelled": "`turn.settled` with `outcome: \"cancelled\"`",
	"turn.completed": "`turn.settled` with `outcome: \"completed\"`",
	"turn.failed": "`turn.settled` with `outcome: \"failed\"`",
	"turn.waiting": "`turn.paused`",
	"turn.resumed": "the turn's next `model.requested` or `delivery.consumed`; `waiting(ctx.view, turnId)` from `eve/events` reads what an open turn waits on"
};
function removedEventKeyMessage(e) {
	let t = REPLACED[e];
	return t === void 0 ? void 0 : `"${e}" was removed in session stream version 27. Key on ${t}.`;
}
function GET(e, t) {
	return {
		transport: `http`,
		method: `GET`,
		path: e,
		handler: t
	};
}
function HEAD(e, t) {
	return {
		transport: `http`,
		method: `HEAD`,
		path: e,
		handler: t
	};
}
function POST(e, t) {
	return {
		transport: `http`,
		method: `POST`,
		path: e,
		handler: t
	};
}
function PUT(e, t) {
	return {
		transport: `http`,
		method: `PUT`,
		path: e,
		handler: t
	};
}
function PATCH(e, t) {
	return {
		transport: `http`,
		method: `PATCH`,
		path: e,
		handler: t
	};
}
function DELETE(e, t) {
	return {
		transport: `http`,
		method: `DELETE`,
		path: e,
		handler: t
	};
}
function isHttpRouteDefinition(e) {
	return e.transport !== `websocket`;
}
function isWebSocketRouteDefinition(e) {
	return e.transport === `websocket`;
}
export { ContextAgentTraceStateStore, ConversationContextKey, DELETE, EveError, FAIL_CLOSED_FORWARDED_TRACE_ASSERTION, GET, HEAD, HTTP_ADAPTER, PATCH, POST, PUT, SessionNotActiveError, SessionStrandedError, actionIdempotencyKey, applyAudienceCeiling, applyLiveDeliveryAudienceCeiling, applyPrincipalTraceDecision, applyValueDelta, attachClientContext, attachInputText, attemptIdempotencyKey, callAdapterEventHandler, channelDeliveryIdempotencyKey, createInstrumentationHooks, decisionToTraceContentCeiling, defaultContentCapture, defaultDeliverResult, describeStrandedSession, deserializeUrlFilePart, diffValue, eveOutputMapping, findBlockingWorkflowToolRun, formatTraceContentCeiling, getAdapterKind, getBlockingWorkflowToolRuns, getChannelInstrumentationKind, getInstrumentationRuntime, getKnownByteLength, hasInternalRefScheme, inputIdempotencyKey, instrumentationPrincipal, instrumentationScope, intersectInstrumentationDecisions, isCompiledChannel, isDeeplyFrozenData, isHttpRouteDefinition, isInstrumentationChannelKind, isSampledTrace, isSerializedUrlFilePart, isUnresolvedFileData, isWebSocketRouteDefinition, modelCallIdempotencyKey, normalizeChannelAudience, normalizeConversationContext, normalizeConversationSpace, normalizeInstrumentationChannelKind, omitClientContext, preserveSerializedAgentTraceState, preserveSerializedInstrumentationState, pruneAgentTraceState, readActionTraceContext, readAnswerText, readClientContext, readFileData, readForwardedTraceAssertion, readGatewayRouting, readInputText, readInstrumentationDecision, readInstrumentationPrincipals, readRunningWork, readSerializedSessionSchedule, readSessionSchedule, readSessionTraceDecision, readTurnTraceContext, registerInstrumentationRuntime, registerWorkflowToolRun, removeBlockingWorkflowToolRuns, removedEventKeyMessage, resolveConversationContext, resolveForwardedTraceSeed, resolveTracePolicy, resolveTracePolicyDecision, seedChannelState, serializeUrlFilePart, sessionIdempotencyKey, setChannelInstrumentationKind, shouldCaptureInstrumentationContent, snapshotMutableParts, snapshotValue, structuralProviderMetadata, toolCallIdempotencyKey, traceContentCeilingToDecision, traceStepIndex, turnIdempotencyKey, turnScope, withInstrumentationDecision, withoutInstrumentationContent, workflowToolContinuations, writeRunningWork };
