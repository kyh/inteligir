import { isEveDevEnvironment, resolveInstrumentationEnvironment } from "./eve2.mjs";
import { eveGlobal } from "./eve5.mjs";
import { isObject } from "./eve6.mjs";
import { y } from "./eve8.mjs";
import "./eve9.mjs";
import { createErrorId, createLogger, formatError, logError } from "./eve11.mjs";
import { isReservedSessionCommandToken } from "./eve13.mjs";
import { AuthKey, ChannelInstrumentationKey, ContextContainer, ContextKey, ContinuationHookTokensKey, ContinuationTokenKey, InitiatorAuthKey, OccurrenceIdKey, ParentSessionKey, ParentTraceContextKey, ScheduleIdKey, ScheduleInstanceKey, SessionCallbackKey, SessionIdKey, SessionInboxKey, SessionTitleKey, SessionTraceSeedKey, SteeredByKey, contextStorage } from "./eve14.mjs";
import { ConversationContextKey, HTTP_ADAPTER, SessionNotActiveError, SessionStrandedError, attachClientContext, attachInputText, describeStrandedSession, deserializeUrlFilePart, getAdapterKind, getKnownByteLength, hasInternalRefScheme, isCompiledChannel, isHttpRouteDefinition, isSerializedUrlFilePart, isWebSocketRouteDefinition, normalizeChannelAudience, readClientContext, readForwardedTraceAssertion, readInputText, readInstrumentationPrincipals, readSessionSchedule, removedEventKeyMessage, resolveConversationContext, resolveForwardedTraceSeed, seedChannelState, serializeUrlFilePart, setChannelInstrumentationKind } from "./eve15.mjs";
import { checkJsonBounds, parseJsonObject, parseJsonValue } from "./eve16.mjs";
import { createGateway } from "./@ai-sdk/gateway+[...].mjs";
import { activeTurn, displayTitle, emptySessionView, foldReceivedEvent, interactionBatches, openInteractions } from "./eve17.mjs";
import { askedCall, interaction } from "./eve18.mjs";
import { decodeSandboxRef, isSandboxRefUrl } from "./eve20.mjs";
import { Fc } from "./eve21.mjs";
import { conforming } from "./eve22.mjs";
import { compiledModuleMapSchema, expectAgentToolExposure, expectBoolean, expectFunction, expectObjectRecord, expectOnlyKnownKeys, expectPositiveInteger, expectProviderOptions, expectString, getAuthoredModuleExport, materializeAuthoredModuleExport, stripLogicalPathExtension, validateCompiledModuleMap } from "./eve23.mjs";
import { f } from "./eve25.mjs";
import { toErrorMessage } from "./eve26.mjs";
import { getStandardSchemaProperties, isToolSchema, serializeInputSchema, serializeOutputSchema, toInputSchema, toOutputSchema, withOptionalStringProperty } from "./eve27.mjs";
import { SUBAGENT_TOOL_INPUT_SCHEMA } from "./eve28.mjs";
import { developmentModelBrokerAvailable, formatValidationError, getActiveRuntimeSession, getRuntimeCompiledArtifactsCacheKey, loadCompiledManifest, readBundledCompiledArtifacts, readDevelopmentModelCredential, resolveGatewayModelCredential, resolveRuntimeCompilerArtifactPaths } from "./eve29.mjs";
import { assertDynamicSentinelKeys, connectionDefinitionKey, dynamicEvaluate, isDynamicSentinel, registerDefinitionSource } from "./eve36.mjs";
import { AGENT_WORKFLOW_RETENTION_VALUES, ANTHROPIC_PROMPT_CACHE_TTLS, isDynamicModelDefinition } from "./eve37.mjs";
import { MockLanguageModelV3 } from "./ai.mjs";
import "./eve38.mjs";
import { defineParentSandbox, getBoundSandboxEnvironment, isSandboxEnvironment } from "./eve39.mjs";
import { frameworkTool, isFrameworkTool, isInteractionOnly, isPromotesToTask, markInteractionOnly, markPromotesToTask } from "./eve40.mjs";
import { pathToFileURL } from "node:url";
import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
function deliveryStatus(e, t, n) {
	switch (e) {
		case void 0: return n === `failed` ? `failed` : `working`;
		case `awaiting-input`: return `awaiting-input`;
		case `failed`:
		case `refused`: return `failed`;
		case `ignored`:
		case `applied`: return `completed`;
		case `handled`: return t === `cancelled` ? `cancelled` : t === `failed` ? `failed` : `completed`;
		default: return `failed`;
	}
}
function turnSummary(e) {
	let t = new ResponseSegment({ deliveryId: e });
	let n;
	let r;
	let i = !1;
	let a = /* @__PURE__ */ new Map();
	let o = /* @__PURE__ */ new Map();
	let s = /* @__PURE__ */ new Map();
	let c = /* @__PURE__ */ new Map();
	let l;
	let u = /* @__PURE__ */ new Map();
	let d;
	let f;
	let p;
	let m;
	function observe(h) {
		h.type === `session.ended` && (i = !0), h.type === `delivery.consumed` && h.data.deliveryId === e && (r = h.data.turnId), h.type === `delivery.settled` && h.data.deliveryId === e && (n = h.data), h.type === `turn.settled` && a.set(h.data.turnId, h.data.outcome), t.observe(h) && (d = t.boundary);
		let g = failureOf(h);
		if (f = g ?? f, g !== void 0 && (h.type === `turn.settled` && c.set(h.data.turnId, g), h.type === `session.ended` && (l = g)), h.type === `content.completed` && (u.set(h.data.partId, {
			kind: h.data.kind,
			value: h.data.value
		}), h.data.kind === `result` && (m = h.data.value, h.scope?.turnId !== void 0 && s.set(h.scope.turnId, m))), h.type === `turn.settled`) {
			let e = (h.data.reply ?? []).flatMap((e) => {
				let t = u.get(e);
				return t?.kind === `text` && typeof t.value == `string` ? [t.value] : [];
			});
			p = e.length === 0 ? void 0 : e.join(`
`), o.set(h.data.turnId, p);
			for (let e of h.data.reply ?? []) {
				let t = u.get(e);
				t?.kind === `result` && s.set(h.data.turnId, t.value);
			}
		}
	}
	function summarize() {
		let u = n?.turnId ?? r;
		let h = e === void 0 ? summarizeBoundaryStatus(d, f) : deliveryStatus(n?.outcome, a.get(u ?? ``), l === void 0 ? void 0 : `failed`);
		if (e !== void 0) {
			let e = n?.outcome === `handled` || n?.outcome === `awaiting-input`;
			p = e && u !== void 0 ? o.get(u) : void 0, m = e && u !== void 0 ? s.get(u) : void 0, f = h === `failed` ? c.get(u ?? ``) ?? l : void 0, h === `failed` && f === void 0 && (f = {
				code: n?.outcome === `refused` ? `DELIVERY_REFUSED` : `DELIVERY_FAILED`,
				message: n?.reason ?? (n?.outcome === `refused` ? `The delivery was refused.` : `The delivery failed.`)
			});
		}
		return {
			boundary: d,
			failure: f,
			interactions: t.interactions,
			message: p,
			result: m,
			sessionEnded: i,
			status: h,
			outcome: n?.outcome
		};
	}
	return {
		observe,
		result: summarize
	};
}
function summarizeBoundaryStatus(e, t) {
	return t === void 0 ? e?.type === `turn.settled` || e?.type === `session.ended` ? e.data.outcome : e?.type === `turn.paused` ? `awaiting-input` : `working` : `failed`;
}
function failureOf(e) {
	if (e.type === `turn.settled` && e.data.outcome === `failed`) return e.data.error ?? {
		code: `TURN_FAILED`,
		message: `The turn failed.`
	};
	if (e.type === `session.ended` && e.data.outcome === `failed`) return e.data.error ?? {
		code: `SESSION_FAILED`,
		message: `The session failed.`
	};
}
function endsTurn(e) {
	return e.type === `turn.settled` || e.type === `session.ended` || e.type === `turn.paused` && e.data.awaiting.some((e) => `interactionId` in e);
}
var ResponseSegment = class {
	#e = emptySessionView();
	#t;
	#n;
	constructor(e = {}) {
		this.#t = e.deliveryId;
	}
	get interactions() {
		return openInteractions(this.#e).flatMap((e) => interaction(this.#e, e.interactionId) ?? []);
	}
	get boundary() {
		return this.#n;
	}
	observe(e) {
		foldReceivedEvent(this.#e, e), (this.#t === void 0 ? endsTurn(e) : e.type === `session.ended` || e.type === `delivery.settled` && e.data.deliveryId === this.#t) && (this.#n = e);
		let t = `meta` in e ? e.meta : void 0;
		let n = typeof t == `object` && t && `endOfLine` in t ? t.endOfLine : void 0;
		return this.#n !== void 0 && n !== !1;
	}
};
function throwIfAborted(e) {
	if (e === void 0) return;
	let t = e.throwIfAborted;
	if (typeof t == `function`) {
		t.call(e);
		return;
	}
	if (!e.aborted) return;
	if (e.reason !== void 0) throw e.reason;
	let n = Error(`The operation was aborted.`);
	throw n.name = `AbortError`, n;
}
const sendReceipts = /* @__PURE__ */ new WeakMap();
var StreamDelivery = class {
	sessionId;
	deliveryId;
	inbox;
	#e;
	#t;
	constructor(e) {
		this.sessionId = e.sessionId, this.inbox = e.inbox, this.deliveryId = e.deliveryId, e.receipt !== void 0 && sendReceipts.set(this, e.receipt), this.#e = e.createStream;
	}
	async *stream(e) {
		throwIfAborted(e?.signal);
		for await (let t of this.#e(e)) throwIfAborted(e?.signal), yield t;
		throwIfAborted(e?.signal);
	}
	async result(e) {
		if (throwIfAborted(e?.signal), this.#t !== void 0) return this.#t;
		let t = turnSummary(this.deliveryId);
		for await (let n of this.stream(e)) t.observe(n);
		let n = t.result();
		if (n.status === `working` || n.outcome === void 0) throw Error(`The stream ended before the accepted delivery settled.`);
		let r = {
			data: n.result,
			deliveryId: this.deliveryId,
			interactions: n.interactions,
			outcome: n.outcome,
			reply: n.message,
			sessionEnded: n.sessionEnded,
			sessionId: this.sessionId
		};
		let i = n.status === `failed` ? {
			...r,
			status: `failed`,
			error: n.failure ?? {
				code: `DELIVERY_FAILED`,
				message: `The delivery failed.`
			}
		} : {
			...r,
			status: n.status
		};
		return this.#t = i, i;
	}
};
async function* deliveryEvents(e, t, n, r) {
	let i = new ResponseSegment({ deliveryId: t });
	let a = !1;
	let o = [];
	for await (let n of e) {
		if (!a) {
			if (n.type === `session.ended`) throw Error(`The session ended before admitting the accepted delivery.`);
			if (o[0]?.meta.position.line !== n.meta.position.line) {
				for (let e of o) r?.(e);
				o = [];
			}
			if (o.push(n), n.type !== `delivery.admitted` || n.data.deliveryId !== t) continue;
			a = !0;
		}
		let e = o.length > 0 ? o : [n];
		o = [];
		for (let t of e) {
			let e = i.observe(t);
			if (yield t, e) return;
		}
	}
	if (!n?.aborted) throw Error(`The stream ended before the accepted delivery settled.`);
}
function commandDelivery(e, t, n, r = {}) {
	if (t.status !== `accepted` && t.status !== `reset`) throw new SessionNotActiveError();
	let i = t.status === `reset` ? t.previousSessionId : t.sessionId;
	return new StreamDelivery({
		inbox: `inbox` in t ? t.inbox : void 0,
		sessionId: i,
		deliveryId: n,
		createStream: async function* (t) {
			yield* deliveryEvents(await e.getEventStream(i, {
				...r,
				signal: t?.signal
			}), n, t?.signal);
		}
	});
}
function createChannelDeliveryMetadata(e) {
	let t = {
		channelKind: e.channelKind,
		channelName: e.channelName,
		deliveryId: crypto.randomUUID()
	};
	return e.acceptedDeploymentId !== void 0 && (t.acceptedDeploymentId = e.acceptedDeploymentId), e.requestId !== void 0 && (t.requestId = e.requestId), e.requestTraceContext !== void 0 && (t.requestTraceContext = e.requestTraceContext), t;
}
function scheduleDisplayName(e) {
	return e.replace(/--[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u, ``);
}
function projectScheduleRecord(e) {
	return {
		...e,
		displayName: scheduleDisplayName(e.name)
	};
}
const SCHEDULE_APP_AUTH = {
	attributes: {},
	authenticator: `app`,
	principalId: `eve:app`,
	principalType: `runtime`
};
function validateDeliveryIdempotencyKey(e) {
	if (e !== void 0 && (typeof e != `string` || e.length === 0 || e.length > 256)) throw Error(`idempotencyKey must be a nonempty string of at most 256 characters.`);
}
async function deliveryIdForIdempotencyKey(e) {
	let t = new Uint8Array(await crypto.subtle.digest(`SHA-256`, new TextEncoder().encode(`eve:delivery:${e}`)));
	t[6] = t[6] & 15 | 128, t[8] = t[8] & 63 | 128;
	let n = Array.from(t.subarray(0, 16), (e) => e.toString(16).padStart(2, `0`)).join(``);
	return `${n.slice(0, 8)}-${n.slice(8, 12)}-${n.slice(12, 16)}-${n.slice(16, 20)}-${n.slice(20, 32)}`;
}
function describeFilePart(e, t, n) {
	if (isSandboxRefUrl(e)) {
		let t = decodeSandboxRef(e);
		return buildFilePart({
			filename: basenameOf(n ?? t.path),
			mediaType: t.mediaType,
			size: t.size
		});
	}
	if (isTaggedFileData(e)) switch (e.type) {
		case `data`: return buildFilePart({
			filename: n,
			mediaType: t,
			size: byteLengthOf(e.data)
		});
		case `reference`:
		case `text`: return buildFilePart({
			filename: n,
			mediaType: t
		});
		case `url`: return buildFilePart({
			filename: n,
			mediaType: t,
			url: clientUrl(e.url)
		});
	}
	let r = byteLengthOf(e);
	return buildFilePart(r === void 0 ? {
		filename: n,
		mediaType: t,
		url: clientUrl(e)
	} : {
		filename: n,
		mediaType: t,
		size: r
	});
}
function buildFilePart(e) {
	let t = { mediaType: e.mediaType };
	return e.filename !== void 0 && (t.filename = e.filename), e.size !== void 0 && (t.size = e.size), e.url === void 0 ? t.unavailable = !0 : t.url = e.url, t;
}
function isTaggedFileData(e) {
	if (typeof e != `object` || !e) return !1;
	let t = e.type;
	return t === `data` || t === `reference` || t === `text` || t === `url`;
}
function byteLengthOf(e) {
	return getKnownByteLength(e) ?? void 0;
}
function clientUrl(e) {
	if (isSerializedUrlFilePart(e)) try {
		return httpUrl(deserializeUrlFilePart(e));
	} catch {
		return;
	}
	if (e instanceof URL) return httpUrl(e);
	if (!(typeof e != `string` || hasInternalRefScheme(e) || e.startsWith(`data:`))) try {
		return httpUrl(new URL(e));
	} catch {
		return;
	}
}
function httpUrl(e) {
	return e.protocol === `http:` || e.protocol === `https:` ? e.href : void 0;
}
function basenameOf(e) {
	let t = e.replaceAll(`\\`, `/`);
	let n = t.slice(t.lastIndexOf(`/`) + 1);
	return n.length > 0 ? n : e;
}
var InvalidSessionHistoryError = class extends Error {
	name = `InvalidSessionHistoryError`;
};
const HISTORY_FIELDS = [
	`id`,
	`role`,
	`text`,
	`parts`
];
const TEXT_PART_FIELDS = [`type`, `text`];
const FILE_PART_FIELDS = [
	`type`,
	`mediaType`,
	`filename`,
	`data`
];
const TOOL_PART_FIELDS = [
	`type`,
	`name`,
	`input`,
	`output`,
	`error`
];
const HISTORY_TOOL_NAME_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/u;
function validateSessionHistory(e) {
	if (e === void 0) return;
	if (!Array.isArray(e)) throw new InvalidSessionHistoryError(`history must be an array of messages.`);
	let t = /* @__PURE__ */ new Set();
	return e.map((e, n) => {
		let r = `history[${n}]`;
		if (!isObject(e)) throw new InvalidSessionHistoryError(`${r} must be an object.`);
		rejectUnknownFields(e, r, HISTORY_FIELDS);
		let { id: i, parts: a, role: o, text: s } = e;
		if (o !== `user` && o !== `assistant`) throw new InvalidSessionHistoryError(`${r}.role must be "user" or "assistant".`);
		let c = validateId(i, t, r);
		if (s === void 0 == (a === void 0)) throw new InvalidSessionHistoryError(`${r} must have exactly one of text or parts.`);
		let l = c === void 0 ? {} : { id: c };
		if (s !== void 0) {
			if (typeof s != `string` || s.trim().length === 0) throw new InvalidSessionHistoryError(`${r}.text must be a non-empty string.`);
			return {
				...l,
				role: o,
				text: s
			};
		}
		return o === `user` ? {
			...l,
			parts: validateParts(a, `user`, `${r}.parts`),
			role: o
		} : {
			...l,
			parts: validateParts(a, `assistant`, `${r}.parts`),
			role: o
		};
	});
}
function toImportedHistoryMessages(e) {
	return e.map((e) => {
		let t = e.id === void 0 ? { role: e.role } : {
			id: e.id,
			role: e.role
		};
		if (e.text !== void 0) return {
			...t,
			text: e.text
		};
		let n = e.parts.flatMap((e) => e.type === `text` ? [e.text] : []).join(`
`);
		let r = e.parts.map((e) => e.type === `file` ? {
			type: `file`,
			...describeFilePart(e.data, e.mediaType, e.filename)
		} : e);
		return {
			...t,
			parts: r,
			text: n
		};
	});
}
function validateId(e, t, n) {
	if (e !== void 0) {
		if (typeof e != `string` || e.length === 0) throw new InvalidSessionHistoryError(`${n}.id must be a non-empty string.`);
		if (t.has(e)) throw new InvalidSessionHistoryError(`${n}.id "${e}" is not unique.`);
		return t.add(e), e;
	}
}
function validateParts(e, t, n) {
	if (!Array.isArray(e) || e.length === 0) throw new InvalidSessionHistoryError(`${n} must be a non-empty array.`);
	return e.map((e, r) => {
		let i = `${n}[${r}]`;
		if (!isObject(e)) throw new InvalidSessionHistoryError(`${i} must be an object.`);
		if (e.type === `text`) return validateTextPart(e, i);
		if (e.type === `file`) {
			if (t === `assistant`) throw new InvalidSessionHistoryError(`${i} with type "file" is only accepted on a user message.`);
			return validateFilePart(e, i);
		}
		if (e.type === `tool`) {
			if (t === `user`) throw new InvalidSessionHistoryError(`${i} with type "tool" is only accepted on an assistant message.`);
			return validateToolPart(e, i);
		}
		throw new InvalidSessionHistoryError(t === `user` ? `${i}.type must be "text" or "file".` : `${i}.type must be "text" or "tool".`);
	});
}
function validateTextPart(e, t) {
	if (rejectUnknownFields(e, t, TEXT_PART_FIELDS), typeof e.text != `string` || e.text.trim().length === 0) throw new InvalidSessionHistoryError(`${t}.text must be a non-empty string.`);
	return {
		text: e.text,
		type: `text`
	};
}
function validateFilePart(e, t) {
	rejectUnknownFields(e, t, FILE_PART_FIELDS);
	let { data: n, filename: r, mediaType: i } = e;
	if (typeof i != `string` || i.trim().length === 0) throw new InvalidSessionHistoryError(`${t}.mediaType must be a non-empty string.`);
	if (r !== void 0 && (typeof r != `string` || r.trim().length === 0)) throw new InvalidSessionHistoryError(`${t}.filename must be a non-empty string.`);
	let a = validateFileData(n, `${t}.data`);
	return r === void 0 ? {
		data: a,
		mediaType: i,
		type: `file`
	} : {
		data: a,
		filename: r,
		mediaType: i,
		type: `file`
	};
}
function validateFileData(e, t) {
	if (typeof e == `string`) {
		let n = e.trim();
		if (n.length === 0) throw new InvalidSessionHistoryError(`${t} must be a non-empty string.`);
		if (hasInternalRefScheme(n)) throw new InvalidSessionHistoryError(`${t} must not use a framework-internal ref scheme.`);
		if (getKnownByteLength(n) === 0) throw new InvalidSessionHistoryError(`${t} must be non-empty.`);
		return n;
	}
	if (e instanceof URL) {
		if (hasInternalRefScheme(e.href)) throw new InvalidSessionHistoryError(`${t} must not use a framework-internal ref scheme.`);
		if (getKnownByteLength(e) === 0) throw new InvalidSessionHistoryError(`${t} must be non-empty.`);
		return e;
	}
	if (e instanceof Uint8Array || e instanceof ArrayBuffer) {
		if (e.byteLength === 0) throw new InvalidSessionHistoryError(`${t} must be non-empty.`);
		return e;
	}
	throw new InvalidSessionHistoryError(`${t} must be a non-empty string, URL, Uint8Array, or ArrayBuffer.`);
}
function validateToolPart(e, t) {
	rejectUnknownFields(e, t, TOOL_PART_FIELDS);
	let { error: n, input: r, name: i, output: a } = e;
	if (typeof i != `string` || !HISTORY_TOOL_NAME_PATTERN.test(i)) throw new InvalidSessionHistoryError(`${t}.name must be 1 to 64 ASCII letters, digits, underscores, or dashes.`);
	if (a === void 0 == (n === void 0)) throw new InvalidSessionHistoryError(`${t} must have exactly one of output or error.`);
	let o = r === void 0 ? void 0 : parseHistoryJson(r, `object`, `${t}.input`);
	let s = o === void 0 ? {
		name: i,
		type: `tool`
	} : {
		input: o,
		name: i,
		type: `tool`
	};
	if (n === void 0) return {
		...s,
		output: parseHistoryJson(a, `value`, `${t}.output`)
	};
	if (typeof n != `string` || n.trim().length === 0) throw new InvalidSessionHistoryError(`${t}.error must be a non-empty string.`);
	return {
		...s,
		error: n
	};
}
function parseHistoryJson(e, t, n) {
	let r;
	try {
		r = t === `object` ? parseJsonObject(e) : parseJsonValue(e);
	} catch {
		throw new InvalidSessionHistoryError(`${n} must be a JSON ${t}.`);
	}
	if (checkJsonBounds(r) === `prototype`) throw new InvalidSessionHistoryError(`${n} cannot contain prototype keys.`);
	return r;
}
function rejectUnknownFields(e, t, n) {
	let r = Object.keys(e).filter((t) => !n.includes(t) && e[t] !== void 0);
	if (r.length === 0) return;
	let i = r.slice(0, 8).sort().map((e) => JSON.stringify(e.length > 128 ? `${e.slice(0, 128)}…` : e));
	let a = r.length > 8 ? ` (and more)` : ``;
	throw new InvalidSessionHistoryError(`${t} has unknown field${r.length === 1 ? `` : `s`} ${i.join(`, `)}${a}. Accepted fields: ${n.join(`, `)}.`);
}
function normalizeSendInput(e) {
	return isMessageContent(e) ? { message: e } : e;
}
function isMessageContent(e) {
	return typeof e == `string` || Array.isArray(e);
}
function serializeFilePartsInMessage(e) {
	if (e === void 0 || typeof e == `string`) return e;
	let t = !1;
	let n = e.map((e) => {
		if (e.type !== `file`) return e;
		if (e.data instanceof URL) return t = !0, {
			...e,
			data: e.data.protocol === `data:` ? e.data.href : serializeUrlFilePart(e.data)
		};
		if (e.data instanceof Uint8Array || e.data instanceof ArrayBuffer) {
			t = !0;
			let n = Buffer.from(new Uint8Array(e.data)).toString(`base64`);
			return {
				...e,
				data: `data:${e.mediaType};base64,${n}`
			};
		}
		return e;
	});
	return t ? n : e;
}
function prepareSessionHistory(e) {
	let t = validateSessionHistory(e);
	return t === void 0 || t.length === 0 ? t : t.map((e) => e.role === `user` && e.parts !== void 0 ? {
		...e,
		parts: serializeFilePartsInMessage(e.parts)
	} : e);
}
function storedTurnPolicy(e) {
	return typeof e == `string` ? { turnPolicy: e } : e.mode !== `steer` || e.principal === void 0 || e.principal === `match` ? { turnPolicy: e.mode } : {
		turnPolicy: `steer`,
		principalPolicy: e.principal
	};
}
function controlCommand(e, t) {
	let n = crypto.randomUUID();
	return t?.auth === void 0 ? {
		...e,
		deliveryId: n
	} : {
		...e,
		auth: t.auth,
		deliveryId: n
	};
}
const answerSchema = conforming()(Fc.object({
	interactionId: Fc.string(),
	optionId: Fc.string().optional(),
	text: Fc.string().optional()
}).strict());
function parseAnswers(e) {
	return answerSchema.array().parse(e).map((e) => e);
}
function isAnswer(e) {
	return Fc.validate(answerSchema, e);
}
function toChannelLocalContinuationToken(e) {
	let t = e.indexOf(`:`);
	return t < 0 ? e : e.slice(t + 1);
}
function internalSession(e) {
	return e;
}
const SESSION_SEND_OPTION_KEYS = Object.keys({
	auth: !0,
	context: !0,
	history: !0,
	idempotencyKey: !0,
	outputSchema: !0,
	title: !0,
	turnPolicy: !0
});
function toSessionSendOptions(e) {
	validateDeliveryIdempotencyKey(e.idempotencyKey);
	let t = {};
	for (let n of SESSION_SEND_OPTION_KEYS) e[n] !== void 0 && (t[n] = e[n]);
	return t;
}
function createSession(e, t, n = {}) {
	return {
		id: e,
		async send(r, i) {
			validateDeliveryIdempotencyKey(i.idempotencyKey);
			let a = createDelivery(n, i.deliveryId);
			let o = sessionCallbackToTurnCaller(i.callback);
			let s = prepareSessionHistory(i.history);
			let c = attachClientContext({ message: serializeFilePartsInMessage(r) }, readClientContext(i));
			i.context !== void 0 && (c.context = i.context), s !== void 0 && (c.history = s), i.outputSchema !== void 0 && (c.outputSchema = i.outputSchema);
			let l = {
				idempotencyKey: i.idempotencyKey,
				auth: i.auth,
				delivery: a,
				kind: `send`,
				payload: c,
				requestId: n.requestId,
				...storedTurnPolicy(i.turnPolicy ?? n.turnPolicy ?? "steer"),
				title: i.title
			};
			return commandDelivery(t, await t.dispatchSession({
				command: o === void 0 ? l : {
					...l,
					caller: o
				},
				sessionId: e,
				inbox: i.inbox
			}), a.deliveryId);
		},
		async respond(r, i) {
			if (validateDeliveryIdempotencyKey(i.idempotencyKey), r.length === 0) throw Error(`respond() requires at least one answer.`);
			let a = parseAnswers(r);
			let o = sessionCallbackToTurnCaller(i.callback);
			let s = createDelivery(n, i.deliveryId);
			let c = attachClientContext({ answers: a }, readClientContext(i));
			i.context !== void 0 && (c.context = i.context), i.outputSchema !== void 0 && (c.outputSchema = i.outputSchema);
			let l = {
				idempotencyKey: i.idempotencyKey,
				auth: i.auth,
				delivery: s,
				kind: `send`,
				payload: c,
				requestId: n.requestId
			};
			return commandDelivery(t, await t.dispatchSession({
				command: o === void 0 ? l : {
					...l,
					caller: o
				},
				sessionId: e,
				inbox: i.inbox
			}), s.deliveryId);
		},
		async cancel(n) {
			let r = controlCommand({
				kind: `cancel`,
				turnId: n?.turnId
			}, n);
			return commandDelivery(t, await t.dispatchSession({
				command: r,
				sessionId: e
			}), r.deliveryId);
		},
		async prewarm() {
			return await t.dispatchSession({
				command: {
					kind: `prewarm`,
					targetDeploymentId: n.acceptedDeploymentId
				},
				sessionId: e
			});
		},
		async compact(n) {
			let r = controlCommand({ kind: `compact` }, n);
			return commandDelivery(t, await t.dispatchSession({
				command: r,
				sessionId: e
			}), r.deliveryId);
		},
		async clear(n) {
			let r = controlCommand({ kind: `clear` }, n);
			return commandDelivery(t, await t.dispatchSession({
				command: r,
				sessionId: e
			}), r.deliveryId);
		},
		async end(n) {
			let r = controlCommand({
				kind: `reset`,
				reason: n?.reason
			}, n);
			return commandDelivery(t, await t.dispatchSession({
				command: r,
				sessionId: e
			}), r.deliveryId, { follow: !1 });
		},
		stream(n) {
			return { [Symbol.asyncIterator]() {
				let r;
				return {
					async next() {
						r ??= t.getEventStream(e, n).then((e) => e.getReader());
						let i = await (await r).read();
						return i.done ? {
							done: !0,
							value: void 0
						} : i;
					},
					async return() {
						return await (await r?.catch(() => void 0))?.cancel(), {
							done: !0,
							value: void 0
						};
					}
				};
			} };
		},
		async getLineStream(n) {
			return t.getLineStream(e, n);
		},
		async getStreamTailIndex() {
			return t.getStreamTailIndex(e);
		},
		...t.getStreamTailInfo !== void 0 && { getStreamTailInfo: () => t.getStreamTailInfo(e) },
		async getStreamVersion() {
			return await t.getStreamVersion?.(e);
		},
		async hasRunnableOwner() {
			return await t.hasRunnableOwner?.(e) ?? !0;
		},
		async getChildBinding(n) {
			return await t.readChildBinding?.(e, n);
		}
	};
}
function createAttachSessionFn(e, t = {}) {
	return (n) => createSession(n, e, t);
}
function createDelivery(e, t) {
	let n = createChannelDeliveryMetadata({
		channelKind: `http`,
		channelName: `http`,
		...e
	});
	return t === void 0 ? n : {
		...n,
		deliveryId: t
	};
}
function buildChannelContext(e) {
	return {
		session: {
			get id() {
				return e.get(SessionIdKey) ?? ``;
			},
			get auth() {
				let t = e.get(SteeredByKey);
				return {
					current: e.get(AuthKey) ?? null,
					initiator: e.get(InitiatorAuthKey) ?? null,
					...t !== void 0 && t.length > 0 && { steeredBy: t }
				};
			}
		},
		get continuation() {
			let t = e.get(ContinuationTokenKey);
			if (t !== void 0 && t.length !== 0) return {
				token: toChannelLocalContinuationToken(t),
				alias(n) {
					if (n.length === 0) throw Error(`A session alias requires a nonempty token.`);
					let r = namespaceContinuationToken(t, n);
					t !== r && (e.set(ContinuationHookTokensKey, (e) => {
						let n = e ?? [t];
						return n.includes(r) ? n : [...n, r];
					}), e.set(ContinuationTokenKey, r));
				}
			};
		}
	};
}
function namespaceContinuationToken(e, t) {
	let n = e.indexOf(`:`);
	if (n <= 0) throw Error(`Cannot set session continuation token without an existing namespaced continuation token. Start the session with a placeholder continuationToken.`);
	return `${e.slice(0, n + 1)}${t}`;
}
function sessionCallbackToTurnCaller(e) {
	return e === void 0 ? void 0 : {
		callId: e.callId,
		replyTo: {
			kind: `callback`,
			token: e.token,
			url: e.url
		},
		subagentName: e.subagentName
	};
}
const startsNewAddress = Symbol(`eve.channel.startsNewAddress`);
function createChannelAddress(e) {
	let t = e.metadata ?? {};
	let n = `${e.channelName}:${e.continuationToken}`;
	if (isReservedSessionCommandToken(n)) throw Error(`Channel address "${n}" uses eve's reserved session namespace.`);
	return {
		continuationToken: e.continuationToken,
		async deliver(r, i) {
			validateDeliveryIdempotencyKey(i.idempotencyKey);
			let a = createChannelDeliveryMetadata({
				channelKind: `channel:${e.channelName}`,
				channelName: e.channelName,
				...t
			});
			let o = withValidatedHistory(normalizeSendInput(r));
			let s = sessionCallbackToTurnCaller(i.callback);
			let c = contextStorage.getStore();
			let l = c === void 0 ? void 0 : readSessionSchedule(c);
			let u = {
				...l !== void 0 && { schedule: l },
				idempotencyKey: i.idempotencyKey,
				auth: i.auth,
				delivery: a,
				kind: `send`,
				payload: {
					...o,
					message: serializeFilePartsInMessage(o.message)
				},
				requestId: t.requestId,
				...o.message === void 0 ? { turnPolicy: void 0 } : storedTurnPolicy(i.turnPolicy ?? e.turnPolicy ?? "steer")
			};
			let d = s === void 0 ? u : {
				...u,
				caller: s
			};
			let f = i.state;
			let p = {
				...e.adapter,
				state: seedChannelState(e.adapter.state, f)
			};
			let m = {
				idempotencyKey: i.idempotencyKey,
				adapter: p,
				auth: i.auth,
				capabilities: { requestInput: !0 },
				callback: i.callback,
				channelName: e.channelName,
				continuationConflictCommand: d,
				continuationToken: n,
				delivery: a,
				initiatorAuth: i.initiatorAuth,
				input: attachInputText({
					context: o.context,
					history: o.history,
					message: serializeFilePartsInMessage(o.message) ?? ``,
					outputSchema: o.outputSchema,
					state: o.state
				}, readInputText(o)),
				requestId: t.requestId,
				title: i.title
			};
			let h = o.answers !== void 0 && o.answers.length > 0;
			let g = i[startsNewAddress] === !0 && !h ? void 0 : await e.runtime.dispatchContinuation({
				command: d,
				continuationToken: n,
				successor: m
			});
			if (g?.status === `accepted`) return commandDelivery(e.runtime, g, a.deliveryId);
			if (h) throw new SessionNotActiveError();
			let _ = await e.runtime.createSession(m);
			return commandDelivery(e.runtime, {
				status: `accepted`,
				sessionId: _.sessionId
			}, a.deliveryId);
		},
		async create(r) {
			let i = prepareSessionHistory(r.history);
			let toSession = (n) => createSession(n, e.runtime, {
				...t,
				turnPolicy: e.turnPolicy
			});
			let a;
			try {
				a = await e.runtime.resolveContinuation(n, { runnable: !0 });
			} catch (e) {
				throw SessionStrandedError.is(e) ? new SessionStrandedError(e.owner, describeStrandedSession(e.owner, `Call end() on the address, then create() again to start a session from your history.`)) : e;
			}
			if (a !== void 0) return {
				created: !1,
				session: toSession(a.sessionId)
			};
			let o = r.state;
			let s = await e.runtime.createSession({
				adapter: {
					...e.adapter,
					state: seedChannelState(e.adapter.state, o)
				},
				auth: r.auth,
				capabilities: { requestInput: !0 },
				channelName: e.channelName,
				continuationToken: n,
				initiatorAuth: r.initiatorAuth,
				input: i === void 0 ? {} : { history: i },
				requestId: t.requestId,
				title: r.title
			});
			return {
				created: s.claimedContinuation !== !1,
				session: toSession(s.sessionId)
			};
		},
		async send(e, t) {
			return await this.deliver({ message: e }, t);
		},
		async respond(e, t) {
			if (e === void 0 || e.length === 0) throw Error(`respond() requires at least one answer.`);
			return await this.deliver({ answers: e }, t);
		},
		async cancel(t) {
			let r = controlCommand({
				kind: `cancel`,
				turnId: t?.turnId
			}, t);
			let i = await e.runtime.dispatchContinuation({
				command: r,
				continuationToken: n
			});
			return commandDelivery(e.runtime, i, r.deliveryId);
		},
		async compact(t) {
			let r = controlCommand({ kind: `compact` }, t);
			let i = await e.runtime.dispatchContinuation({
				command: r,
				continuationToken: n
			});
			return commandDelivery(e.runtime, i, r.deliveryId);
		},
		async clear(t) {
			let r = controlCommand({ kind: `clear` }, t);
			let i = await e.runtime.dispatchContinuation({
				command: r,
				continuationToken: n
			});
			return commandDelivery(e.runtime, i, r.deliveryId);
		},
		async end(t) {
			let r = controlCommand({
				kind: `reset`,
				reason: t?.reason
			}, t);
			let i = await e.runtime.dispatchContinuation({
				command: r,
				continuationToken: n
			});
			return commandDelivery(e.runtime, i, r.deliveryId, { follow: !1 });
		},
		async resolveSession() {
			let r = await e.runtime.resolveContinuation(n);
			return r === void 0 ? void 0 : createSession(r.sessionId, e.runtime, {
				...t,
				turnPolicy: e.turnPolicy
			});
		}
	};
}
function createChannelAddressFn(e) {
	return (t) => createChannelAddress({
		...e,
		continuationToken: t
	});
}
function withValidatedHistory(e) {
	let { history: t, ...n } = e;
	let r = prepareSessionHistory(t);
	return r === void 0 ? n : {
		...n,
		history: r
	};
}
function createChannelOperations(e) {
	let t = createChannelAddressFn(e);
	return {
		from(e) {
			let n = t(e);
			return {
				async send(e, t) {
					return await n.deliver(attachInputText({
						context: t.context,
						history: t.history,
						message: e,
						outputSchema: t.outputSchema,
						state: t.state
					}, t.answerText), t);
				},
				async create(e) {
					return await n.create(e);
				},
				async respond(e, t) {
					if (e.length === 0) throw Error(`respond() requires at least one answer.`);
					let r = parseAnswers(e);
					return await n.deliver({
						context: t.context,
						outputSchema: t.outputSchema,
						answers: r,
						state: t.state
					}, t);
				},
				async cancel(e) {
					return await n.cancel(e);
				},
				async compact(e) {
					return await n.compact(e);
				},
				async clear(e) {
					return await n.clear(e);
				},
				async end(e) {
					return await n.end(e);
				}
			};
		},
		async resolveSession(e) {
			return await t(e).resolveSession();
		}
	};
}
function toCrossChannelTargets(e) {
	return e.flatMap((e) => e.definition === void 0 ? [] : [{
		name: e.name,
		definition: e.definition,
		receive: e.receive,
		adapter: e.adapter,
		turnPolicy: e.turnPolicy
	}]);
}
function createCrossChannelToFn(e, t, n = {}) {
	return (r, i) => {
		let a = resolveTargetByReference(r, t);
		return { async send(t, r) {
			return await invokeChannelReceive({
				runtime: e,
				source: n,
				target: a,
				input: {
					...toSessionSendOptions(r),
					message: t,
					target: i
				},
				turnPolicy: r.turnPolicy
			});
		} };
	};
}
async function invokeChannelReceive(e) {
	let { name: t } = e.target;
	if (!e.target.receive) throw Error(`ctx.to(): channel "${t}" does not implement receive(). Declare a receive hook on the channel to accept cross-channel sessions.`);
	if (!e.target.adapter) throw Error(`ctx.to(): channel "${t}" has no adapter — cannot build ctx.from().`);
	let n = createChannelOperations({
		adapter: e.target.adapter,
		channelName: t,
		metadata: {
			...e.source,
			channelKind: `channel:${t}`,
			channelName: t
		},
		runtime: e.runtime,
		turnPolicy: e.turnPolicy ?? e.target.turnPolicy
	});
	return await e.target.receive(e.input, n);
}
function resolveTargetByReference(e, t) {
	for (let n of t) if (n.definition === e) return n;
	let n = resolveTargetByRouteFingerprint(e, t);
	if (n !== null) return n;
	throw Error(`ctx.to(): the channel passed as the first argument is not registered in this agent's channels/. Import the channel module's default export from agent/channels/<name>.ts and pass that value.`);
}
function resolveTargetByRouteFingerprint(e, t) {
	if (!isCompiledChannel(e)) return null;
	let n = createRouteFingerprint(e);
	if (n === null) return null;
	let r = /* @__PURE__ */ new Map();
	for (let e of t) createRouteFingerprint(e.definition) === n && r.set(e.name, e);
	if (r.size === 1) return [...r.values()][0];
	if (r.size > 1) throw Error(`ctx.to(): the channel passed as the first argument matches multiple registered channels by route shape. Import a channel with a unique route set from agent/channels/<name>.ts before passing it to ctx.to().`);
	return null;
}
function createRouteFingerprint(e) {
	return e.routes.length === 0 ? null : e.routes.map((e) => `${e.method.toUpperCase()} ${e.path}`).sort().join(`
`);
}
const referenceSchema$1 = Fc.string().min(1);
Fc.looseObject({
	executionId: referenceSchema$1.optional(),
	firedAt: Fc.string().optional(),
	name: referenceSchema$1,
	namespace: referenceSchema$1,
	payload: Fc.looseObject({
		eve: Fc.looseObject({
			application: referenceSchema$1,
			collection: referenceSchema$1,
			version: Fc.literal(1)
		}),
		payload: Fc.unknown()
	}),
	scheduleId: referenceSchema$1,
	scheduledAt: Fc.string().optional(),
	source: Fc.literal(`dynamic`)
});
var PermanentScheduleMessageError = class extends Error {};
const referenceSchema = Fc.string().min(1).max(2048);
const principalReferenceSchema = Fc.object({
	type: referenceSchema,
	authenticator: referenceSchema,
	issuer: referenceSchema.optional(),
	principalId: referenceSchema,
	subject: referenceSchema.optional()
}).strict();
const payloadSchema = Fc.object({
	eve: Fc.object({
		application: referenceSchema,
		collection: referenceSchema,
		version: Fc.literal(3)
	}).strict(),
	envelope: Fc.object({
		version: Fc.literal(3),
		payload: Fc.json(),
		scope: Fc.union([Fc.string().min(1), Fc.array(Fc.string().min(1)).min(1)]),
		principal: principalReferenceSchema
	}).strict()
}).strict();
function createScheduleCollectionPayload(e) {
	return parseSchedulePayload({
		eve: {
			application: e.application,
			collection: e.collection,
			version: 3
		},
		envelope: e.envelope
	});
}
function parseSchedulePayload(e, t) {
	let n;
	try {
		let t = JSON.stringify(e);
		if (t === void 0 || Buffer.byteLength(t) > 65536) throw Error();
		n = JSON.parse(t);
	} catch {
		throw Error(`Invalid scheduled collection payload; recreate the schedule.`);
	}
	let r = payloadSchema.safeParse(n);
	if (!r.success) throw Error(`Invalid scheduled collection payload; recreate the schedule.`);
	if (t !== void 0 && (r.data.eve.application !== t.application || r.data.eve.collection !== t.collection)) throw Error(`Schedule identity changed; recreate the schedule.`);
	return r.data;
}
async function validateSchedulePayload(e, t) {
	let n = await e[`~standard`].validate(t);
	if (n.issues !== void 0 || !(`value` in n)) throw Error(`Invalid schedule payload: ${n.issues?.map((e) => e.message).join(`; `) ?? `schema validation failed`}.`);
	return n.value;
}
const log$1 = createLogger(`schedule.dispatch`);
const SCHEDULE_ADAPTER = { kind: "schedule" };
var ScheduleDispatcher = class {
	runtime;
	channels;
	constructor(e) {
		this.runtime = e.runtime, this.channels = e.channels;
	}
	async trigger(e) {
		let t = new ContextContainer();
		return t.set(ScheduleIdKey, e.scheduleId), await contextStorage.run(t, async () => {
			if (e.run) return await this.runHandler(e.scheduleId, this.runtime, e.run);
			if (e.markdown !== void 0) return { sessions: [await this.runMarkdown(e.markdown)] };
			throw Error(`Schedule "${e.scheduleId}" has neither "run" nor "markdown" — at least one must be set.`);
		});
	}
	async triggerCollection(e) {
		let { envelope: t } = parseSchedulePayload(e.payload, {
			application: e.payload.eve.application,
			collection: e.collectionId
		});
		let { definition: n } = e;
		let r = {
			...e.occurrence,
			displayName: scheduleDisplayName(e.occurrence.name)
		};
		let i = n.preparePayload === void 0 ? await validateSchedulePayload(n.inputSchema, t.payload) : t.payload;
		await e.verifyDelivery?.();
		let a = resolveCreatorAuth(await n.auth({
			principal: t.principal,
			payload: i,
			occurrence: r,
			schedule: e.schedule
		}), t.principal);
		let o = new ContextContainer();
		o.set(ScheduleIdKey, e.collectionId), o.set(AuthKey, a), o.set(OccurrenceIdKey, r.executionId), o.set(ScheduleInstanceKey, r.name);
		let scheduledToken = (e) => `${e.channelName ? `${e.channelName}:` : ``}eve-scheduled-send:${e.idempotencyKey === void 0 ? randomUUID() : createHash(`sha256`).update(JSON.stringify([
			r.scheduleId,
			e.continuationToken,
			e.idempotencyKey
		])).digest(`hex`)}`;
		let s = /* @__PURE__ */ new Map();
		let occurrenceKey = (e, t, n) => {
			let i = messageDigest(n);
			let a = s.get(e) ?? /* @__PURE__ */ new Map();
			s.set(e, a);
			let o = JSON.stringify([t, i]);
			let c = a.get(o) ?? 0;
			return a.set(o, c + 1), `eve-occurrence:${createHash(`sha256`).update(JSON.stringify([
				r.executionId,
				i,
				c
			])).digest(`hex`)}`;
		};
		let freshRun = (e) => ({
			...e,
			auth: a,
			initiatorAuth: a,
			capabilities: { requestInput: !1 },
			continuationToken: scheduledToken(e),
			continuationConflictCommand: e.idempotencyKey === void 0 ? void 0 : e.continuationConflictCommand
		});
		return await contextStorage.run(o, async () => {
			let t = {
				...this.runtime,
				resolveContinuation: async () => void 0,
				dispatchContinuation: async (e) => {
					if (e.command.kind !== `send`) throw Error(`Scheduled channel receive can only start a fresh session.`);
					return { status: `session_not_active` };
				},
				createSession: async (e) => await this.runtime.createSession(freshRun(e))
			};
			return await this.runHandler(e.collectionId, t, (t) => n.run({
				payload: i,
				occurrence: r,
				auth: a,
				schedule: e.schedule,
				to: (e, n) => ({ send: (r, i) => t.to(e, n).send(r, {
					...i,
					idempotencyKey: i?.idempotencyKey ?? occurrenceKey(e, n, r),
					auth: a
				}) }),
				waitUntil: t.waitUntil
			}));
		});
	}
	async runHandler(e, t, n) {
		let r = [];
		let i = [];
		let a = [];
		let o = !1;
		let s = createCrossChannelToFn(t, toCrossChannelTargets(this.channels), { acceptedDeploymentId: process.env.VERCEL_DEPLOYMENT_ID?.trim() || void 0 });
		let c = {
			appAuth: SCHEDULE_APP_AUTH,
			to(e, t) {
				let n = s(e, t);
				return { async send(e, t) {
					let i = await n.send(e, t);
					return r.push(i), i;
				} };
			},
			waitUntil(t) {
				let n = Promise.resolve(t).then(() => {}, (t) => {
					o || a.push(t), logError(log$1, `schedule background task failed`, t, { scheduleId: e });
				});
				o ? log$1.warn(`schedule handler called waitUntil after dispatch finished; eve won't wait for it`, { scheduleId: e }) : i.push(n);
			}
		};
		try {
			await n(c);
		} finally {
			for (; i.length > 0;) await Promise.all(i.splice(0));
			o = !0;
		}
		if (a.length === 1) throw a[0];
		if (a.length > 1) throw AggregateError(a, `Schedule "${e}" had ${a.length} failed waitUntil tasks.`);
		return { sessions: r };
	}
	async runMarkdown(e) {
		let t = createChannelDeliveryMetadata({
			channelKind: `schedule`,
			channelName: `schedule`
		});
		let n = await this.runtime.createSession({
			delivery: t,
			adapter: SCHEDULE_ADAPTER,
			auth: SCHEDULE_APP_AUTH,
			input: { message: e }
		});
		return commandDelivery(this.runtime, {
			status: `accepted`,
			sessionId: n.sessionId
		}, t.deliveryId);
	}
};
function messageDigest(e) {
	let t = createHash(`sha256`);
	let field = (e) => {
		t.update(`${typeof e == `string` ? Buffer.byteLength(e) : e.byteLength}:`), t.update(e);
	};
	for (let t of typeof e == `string` ? [{
		type: `text`,
		text: e
	}] : e) {
		if (field(t.type), t.type === `text`) {
			field(t.text);
			continue;
		}
		field(t.mediaType), field(t.filename ?? ``);
		let { data: e } = t;
		typeof e == `string` ? (field(`encoded`), field(e)) : e instanceof URL ? (field(`url`), field(e.href)) : (field(`bytes`), field(e instanceof ArrayBuffer ? new Uint8Array(e) : e));
	}
	return t.digest(`hex`);
}
function resolveCreatorAuth(e, t) {
	if (e === null) throw new PermanentScheduleMessageError(`Scheduled execution is no longer authorized: "auth" returned null for the schedule creator.`);
	if (typeof e == `object` && `principalId` in e) {
		if (e.principalId !== t.principalId || e.principalType !== t.type || e.authenticator !== t.authenticator || e.issuer !== t.issuer || e.subject !== t.subject) throw new PermanentScheduleMessageError(`Scheduled execution auth must resolve the schedule creator.`);
		return e;
	}
	let n = e?.attributes;
	if (typeof n != `object` || !n) throw new PermanentScheduleMessageError(`Scheduled execution "auth" must return { attributes }, a SessionAuthContext for the schedule creator, or null.`);
	let r = {
		attributes: n,
		authenticator: t.authenticator,
		principalId: t.principalId,
		principalType: t.type
	};
	return t.issuer !== void 0 && (r.issuer = t.issuer), t.subject !== void 0 && (r.subject = t.subject), r;
}
function defined(e) {
	return Object.fromEntries(Object.entries(e).filter(([, e]) => e !== void 0));
}
function fact(e, t) {
	return {
		data: defined(t),
		type: e
	};
}
function usageOf(e) {
	return defined({
		cacheReadTokens: e.cacheReadTokens ?? 0,
		cacheWriteTokens: e.cacheWriteTokens ?? 0,
		costUsd: e.costUsd,
		inputTokens: e.inputTokens ?? 0,
		outputTokens: e.outputTokens ?? 0
	});
}
function errorInfoOf(e) {
	let { errorId: t, hint: n } = e.details ?? {};
	return defined({
		code: e.code,
		hint: typeof n == `string` && n.trim().length > 0 ? n.trim() : void 0,
		id: typeof t == `string` ? t : void 0,
		message: e.message
	});
}
function sessionEndedFacts(e, t) {
	let n = [];
	e !== void 0 && e.view.session.status === `new` && n.push(fact(`session.started`, {}));
	for (let e of t.settles ?? []) n.push(...controlSettled(e));
	let { control: r } = t;
	r !== void 0 && n.push(controlAdmitted(r, `reset`), deliveryApplied(r.deliveryId));
	let i = r === void 0 ? t.cause : { deliveryId: r.deliveryId };
	return n.push(fact(`session.ended`, {
		cause: i,
		error: t.error,
		outcome: t.outcome
	})), n;
}
function turnSettled(e, t, n = activeTurn(e.view)?.turnId) {
	if (n === void 0) return [];
	let r = e.view.turns[n]?.reply;
	return [fact(`turn.settled`, {
		...t,
		reply: r !== void 0 && r.length > 0 ? r : void 0,
		turnId: n
	})];
}
function runRequested(e, t) {
	return fact(`model.requested`, {
		owner: e,
		runId: t
	});
}
function runStarted(e) {
	let { attempt: t, modelId: n, runId: r } = e;
	return fact(`model.started`, {
		attempt: t,
		modelId: n,
		runId: r
	});
}
function runSettledFacts(e) {
	let { usage: t, ...n } = e;
	let r = [fact(`model.settled`, n)];
	return t !== void 0 && r.push(runUsageRecorded(e.runId, t)), r;
}
function runUsageRecorded(e, t) {
	return fact(`usage.recorded`, {
		kind: `model`,
		owner: { runId: e },
		usage: t
	});
}
function delegatedUsageFact(e, t) {
	let n = usageOf(t);
	return e === void 0 ? fact(`usage.recorded`, {
		kind: `delegated-late`,
		usage: n
	}) : fact(`usage.recorded`, {
		kind: `model`,
		owner: { callId: e },
		usage: n
	});
}
function contextStarted(e) {
	return fact(`context.started`, e);
}
function controlAdmitted(e, t) {
	return fact(`delivery.admitted`, {
		deliveryId: e.deliveryId,
		principal: e.principal,
		source: { control: t }
	});
}
function controlSettled(e) {
	let { control: t, outcome: n, reason: r, source: i } = e;
	return [controlAdmitted(t, i), fact(`delivery.settled`, {
		deliveryId: t.deliveryId,
		outcome: n,
		...r !== void 0 && { reason: r }
	})];
}
function deliveryApplied(e) {
	return fact(`delivery.settled`, {
		deliveryId: e,
		outcome: `applied`
	});
}
function relayEvent(e, t) {
	return {
		data: defined(t),
		type: e
	};
}
function relayedInteractionEvents(e, t, n) {
	if (t.type !== `interaction.opened`) {
		let n = relayedFact(e, t);
		return n === void 0 ? [] : [n];
	}
	let r = e.interactions[t.data.interactionId];
	return (interactionBatches(e, { signIns: !0 }).find((e) => e[0] === r) ?? []).map((t) => {
		let r = askedCall(e, t);
		let i = {
			interactionId: t.interactionId,
			sessionId: n
		};
		return relayEvent(`interaction.opened`, {
			audience: t.audience,
			interactionId: t.interactionId,
			origin: r === void 0 ? i : {
				...i,
				call: r
			},
			request: t.request,
			subject: t.subject
		});
	});
}
function relayedFact(e, t) {
	switch (t.type) {
		case `interaction.settled`: {
			let { cause: n } = t.data;
			let r = n !== void 0 && `responseId` in n ? e.responses[n.responseId] : void 0;
			return relayEvent(`interaction.settled`, r === void 0 ? t.data : {
				...t.data,
				cause: { deliveryId: r.deliveryId }
			});
		}
		case `response.admitted`: {
			let n = e.responses[t.data.responseId];
			return n === void 0 ? void 0 : relayEvent(`response.admitted`, {
				deliveryId: n.deliveryId,
				interactionId: n.interactionId
			});
		}
		case `response.settled`: {
			let { outcome: n, reason: r, responseId: i } = t.data;
			let a = e.responses[i];
			if (a === void 0 || n === `applied`) return;
			let { deliveryId: o, interactionId: s } = a;
			return relayEvent(`response.settled`, {
				deliveryId: o,
				interactionId: s,
				outcome: n,
				reason: r
			});
		}
		default: return;
	}
}
function formatCapabilityError(e, t) {
	let n = t.filter((e) => e !== void 0 && e.length > 0).flatMap((e) => [e, encodeURIComponent(e)]).sort((e, t) => t.length - e.length);
	return Object.fromEntries(Object.entries(formatError(e)).map(([e, t]) => [e, typeof t == `string` ? n.reduce((e, t) => e.replaceAll(t, `[redacted]`), t) : t]));
}
function isSubagentAdapterState(e) {
	if (typeof e != `object` || !e) return !1;
	let t = e;
	return typeof t.callId == `string` && t.callId.length > 0 && typeof t.parentContinuationToken == `string` && t.parentContinuationToken.length > 0 && typeof t.parentSessionId == `string` && typeof t.subagentName == `string` && t.subagentName.length > 0;
}
const log = createLogger(`execution.subagent-adapter`);
const SUBAGENT_ADAPTER = {
	kind: "subagent",
	async "interaction.opened"(e, t) {
		await relay(e, t);
	},
	async "interaction.settled"(e, t) {
		await relay(e, t);
	},
	async "response.admitted"(e, t) {
		await relay(e, t);
	},
	async "response.settled"(e, t) {
		await relay(e, t);
	}
};
async function relay(e, t) {
	let n = t.state;
	if (!isSubagentAdapterState(n) || t.view === void 0) return;
	let r = t.ctx.require(SessionIdKey);
	let i = relayedInteractionEvents(t.view, e, r);
	i.length !== 0 && await forwardToParentStep({
		hookPayload: {
			callId: n.callId,
			childSessionId: r,
			events: i,
			kind: `subagent-interaction`,
			subagentName: n.subagentName,
			...i.some((e) => e.type === `interaction.opened` && e.data.request.kind !== `sign-in`) && { route: {
				childContinuationToken: t.ctx.require(ContinuationTokenKey),
				...t.ctx.get(SessionInboxKey) !== void 0 && { childSessionInbox: t.ctx.get(SessionInboxKey) },
				...t.inputSource !== void 0 && { inputSource: t.inputSource }
			} }
		},
		parentContinuationToken: n.parentContinuationToken
	});
}
async function forwardToParentStep(e) {
	try {
		let { resumeRoutedHook: t } = await import("./_40.mjs");
		await t(e.parentContinuationToken, e.hookPayload);
	} catch (t) {
		throw log.warn(`failed to forward a child's interaction to its parent`, {
			callId: e.hookPayload.callId,
			childSessionId: e.hookPayload.childSessionId,
			errorId: createErrorId(),
			eventTypes: e.hookPayload.events.map((e) => e.type),
			subagentName: e.hookPayload.subagentName,
			error: formatCapabilityError(t, [e.parentContinuationToken, e.hookPayload.route?.childContinuationToken])
		}), t;
	}
}
f("step//eve@1.10.0//forwardToParentStep", forwardToParentStep);
var RuntimeRegistryError = class extends Error {
	registry;
	entryName;
	logicalPath;
	sourceId;
	constructor(e, t, n = {}) {
		super(t), this.name = `RuntimeRegistryError`, this.registry = e, n.entryName !== void 0 && (this.entryName = n.entryName), n.logicalPath !== void 0 && (this.logicalPath = n.logicalPath), n.sourceId !== void 0 && (this.sourceId = n.sourceId);
	}
};
var RuntimeRegistry = class {
	registry;
	_entries = /* @__PURE__ */ new Map();
	_reserved;
	constructor(e, t = []) {
		this.registry = e, this._reserved = new Set(t);
	}
	get size() {
		return this._entries.size;
	}
	has(e) {
		return this._entries.has(e);
	}
	get(e) {
		return this._entries.get(e) ?? null;
	}
	asMap() {
		return this._entries;
	}
	register(e, t, n = {}) {
		if (this._entries.has(e)) throw new RuntimeRegistryError(this.registry, n.duplicateMessage ?? `Duplicate ${this.registry} name "${e}".`, {
			...n.location,
			entryName: e
		});
		if (this._reserved.has(e)) throw new RuntimeRegistryError(this.registry, n.reservedMessage ?? `${capitalize(this.registry)} "${e}" collides with another runtime-visible name.`, {
			...n.location,
			entryName: e
		});
		this._entries.set(e, t), this._reserved.add(e);
	}
	set(e, t) {
		this._entries.set(e, t), this._reserved.add(e);
	}
};
function capitalize(e) {
	return e.length === 0 ? e : e.charAt(0).toUpperCase() + e.slice(1);
}
const FRAMEWORK_ADAPTERS = [
	HTTP_ADAPTER,
	SUBAGENT_ADAPTER,
	SCHEDULE_ADAPTER
];
const ADAPTER_NON_EVENT_FIELDS = /* @__PURE__ */ new Set([
	`kind`,
	`state`,
	`deliver`,
	`createAdapterContext`,
	`fetchFile`,
	`instrumentation`,
	`uploadPolicy`
]);
function createRuntimeAdapterRegistry(e) {
	let t = /* @__PURE__ */ new Map();
	let n = /* @__PURE__ */ new Set();
	for (let e of FRAMEWORK_ADAPTERS) {
		let r = requireAdapterKind(e);
		n.add(r), t.set(r, e);
	}
	for (let r of e.channels) {
		if (r.adapter === void 0) continue;
		let e = {
			logicalPath: r.logicalPath,
			sourceId: r.sourceId
		};
		let i = r.adapter;
		let a = requireAdapterKind(i, e);
		if (n.has(a)) {
			if (carriesAdapterBehavior(i)) throw new RuntimeRegistryError(`adapter`, `Channel adapter kind "${a}" is reserved by the framework. A route-declared adapter may share a framework kind only as a pass-through with no \`deliver\` hook, event handlers, \`attachments\` resolver, or \`createAdapterContext\` factory. Use a custom \`kind\` to add channel-specific behavior.`, {
				...e,
				entryName: a
			});
		} else t.set(a, i);
	}
	return { adaptersByKind: t };
}
function deserializeRuntimeAdapter(e, t) {
	let n = t;
	let r = e.adaptersByKind.get(n.kind);
	if (r === void 0) throw Error(`Unknown adapter kind: "${n.kind}". Declare the adapter on the route that starts this session so the runtime can rehydrate it.`);
	return {
		...r,
		state: seedChannelState(r.state, n.state)
	};
}
function requireAdapterKind(e, t) {
	let n = getAdapterKind(e);
	if (typeof n != `string` || n.length === 0) throw new RuntimeRegistryError(`adapter`, "Adapters must declare a non-empty `kind` field.", {
		entryName: `unknown`,
		logicalPath: t?.logicalPath,
		sourceId: t?.sourceId
	});
	return n;
}
function carriesAdapterBehavior(e) {
	if (e.deliver !== void 0 || e.fetchFile !== void 0 || e.uploadPolicy !== void 0 || e.createAdapterContext !== void 0) return !0;
	for (let [t, n] of Object.entries(e)) if (!ADAPTER_NON_EVENT_FIELDS.has(t) && typeof n == `function`) return !0;
	return !1;
}
function owningSandboxDefinition(e) {
	return e.inheritance?.definition ?? e.definition;
}
function createRuntimeSandboxRegistry(e) {
	let t = e.sandbox;
	if (t.kind === `parent` && (e.workspaceResourceRoot.contentHash !== void 0 || e.workspaceResourceRoot.rootEntries.length > 0)) throw Error(`Sandbox "${t.logicalPath}" selects parent.sandbox but has managed workspace resources. Remove the child workspace or give the child its own sandbox.`);
	return { sandbox: {
		definition: t,
		workspaceResourceRoot: e.workspaceResourceRoot
	} };
}
function eveNamespaceReservation(e) {
	return e === `eve` || e.startsWith(`eve__`) ? `eve reserves the "eve" namespace for its built-in tools` : void 0;
}
const SUBAGENT_TOOL_INPUT_JSON_SCHEMA = serializeInputSchema(SUBAGENT_TOOL_INPUT_SCHEMA);
function createRuntimeSubagentRegistry(e) {
	let t = [];
	let n = /* @__PURE__ */ new Set();
	let r = [];
	let i = new RuntimeRegistry(`subagent`);
	let a = new Set(e.reservedToolNames ?? []);
	let o = new Set(e.disabledToolNames ?? []);
	let s = /* @__PURE__ */ new Map();
	for (let c of e.subagents) {
		let e = {
			logicalPath: c.logicalPath,
			sourceId: c.sourceId
		};
		if (s.has(c.nodeId)) throw new RuntimeRegistryError(`subagent`, `Found multiple runtime subagents mapped to node id "${c.nodeId}".`, {
			...e,
			entryName: c.name
		});
		let l;
		let u = c.kind === `subagent` ? c.dynamic : void 0;
		if (u === void 0) {
			let n = createPreparedRuntimeSubagentTool(c, SUBAGENT_TOOL_INPUT_JSON_SCHEMA);
			l = {
				definition: c,
				prepared: n
			}, i.register(c.name, l, {
				location: e,
				duplicateMessage: duplicateSubagentMessage(c.name)
			});
			let r = c.tool !== !1 && !o.has(c.name);
			let s = eveNamespaceReservation(c.name);
			if (s !== void 0) throw new RuntimeRegistryError(`subagent`, `Subagent "${c.logicalPath}" uses the reserved name "${c.name}". Rename its path; ${s}.`, {
				...e,
				entryName: c.name
			});
			if (r && a.has(c.name)) throw new RuntimeRegistryError(`subagent`, `Subagent "${c.name}" collides with another runtime-visible tool name.`, {
				...e,
				entryName: c.name
			});
			r && t.push(n);
		} else n.add(c.nodeId), r.push({
			...u,
			kind: `subagent`,
			logicalPath: c.logicalPath,
			name: c.name,
			nodeId: c.nodeId,
			sourceId: c.sourceId,
			sourceKind: `module`,
			tool: !o.has(c.name) && void 0
		}), l = { definition: c };
		s.set(c.nodeId, l);
	}
	return assertUniqueDynamicSubagentNames(r, i.asMap()), {
		dynamicNodeIds: n,
		dynamicResolvers: r,
		preparedTools: t,
		subagentsByName: i.asMap(),
		subagentsByNodeId: s
	};
}
function createPreparedRuntimeSubagentTool(e, t = SUBAGENT_TOOL_INPUT_JSON_SCHEMA) {
	if (e.description === void 0) throw Error(`Static subagent "${e.name}" is missing a description.`);
	return {
		behavior: {
			availability: [],
			handling: {
				kind: `dispatch`,
				target: e.kind === `remote` ? {
					kind: `remote-agent-call`,
					nodeId: e.nodeId,
					remoteAgentName: e.name
				} : {
					kind: `subagent-call`,
					nodeId: e.nodeId,
					subagentName: e.name
				}
			}
		},
		deferred: e.tool === `deferred` || void 0,
		description: e.description,
		inputSchema: t,
		kind: e.kind,
		logicalPath: e.logicalPath,
		name: e.name,
		nodeId: e.nodeId,
		sourceId: e.sourceId
	};
}
function duplicateSubagentMessage(e) {
	return `Found multiple subagents named "${e}". Subagent names must be unique at runtime.`;
}
function assertUniqueDynamicSubagentNames(e, t) {
	let n = new Set(t.keys());
	for (let { logicalPath: t, name: r, sourceId: i } of e) {
		if (n.has(r)) throw new RuntimeRegistryError(`subagent`, duplicateSubagentMessage(r), {
			entryName: r,
			logicalPath: t,
			sourceId: i
		});
		n.add(r);
	}
}
async function createRuntimeToolRegistry(e, t = {}) {
	let n = [];
	let r = new RuntimeRegistry(`tool`, t.reservedToolNames ?? []);
	for (let i of e.tools) {
		let e = await createPreparedRuntimeTool(i, t);
		r.register(i.name, {
			definition: i,
			prepared: e
		}, {
			location: {
				logicalPath: i.logicalPath,
				sourceId: i.sourceId
			},
			duplicateMessage: `Found multiple authored tools named "${i.name}". Tool names must be unique at runtime.`,
			reservedMessage: `Tool "${i.name}" collides with another runtime-visible tool name.`
		}), n.push(e);
	}
	return {
		preparedTools: n,
		toolsByName: r.asMap()
	};
}
function findRegisteredRuntimeTool(e, t) {
	return e.toolsByName.get(t) ?? null;
}
async function createPreparedRuntimeTool(e, t) {
	let n = e.behavior?.handling?.kind === `dispatch` && e.behavior.handling.action === `self-agent`;
	return {
		availableInSubagents: e.availableInSubagents,
		behavior: prepareToolBehavior(e.behavior, t.nodeId),
		deferred: e.deferred ?? (n && t.deferSelfAgent || void 0),
		description: e.description,
		inputSchema: serializeInputSchema(e.inputSchema),
		kind: `authored-tool`,
		logicalPath: e.logicalPath,
		name: e.name,
		owner: e.owner,
		outputSchema: serializeOutputSchema(e.outputSchema),
		rootOnly: n || void 0,
		sourceId: e.sourceId,
		...e.workflowProgram !== void 0 && { workflowProgram: e.workflowProgram }
	};
}
function prepareToolBehavior(e, t) {
	if (e === void 0) return;
	let n;
	if (e.handling?.kind === `dispatch`) {
		if (t === void 0) throw Error(`The self-agent tool requires a concrete runtime node id.`);
		n = {
			kind: `dispatch`,
			target: {
				kind: `self-agent-call`,
				nodeId: t,
				subagentName: "agent"
			}
		};
	} else n = e.handling?.kind === `workflow-tool` ? {
		kind: `dispatch`,
		target: {
			entryPoint: e.handling.entryPoint,
			kind: `workflow-tool-call`,
			workflowId: e.handling.workflowId
		}
	} : e.handling;
	return {
		availability: e.availability,
		handling: n
	};
}
function createResolvedRuntimeTurnAgent(e) {
	let t = e.agent;
	let n = t.config;
	let r = e.id ?? n?.name;
	if (r === void 0) throw Error(`Expected a path-derived agent id while resolving agent resources.`);
	let i = {
		id: r,
		compactionModel: n?.compaction?.model,
		nodeId: e.nodeId,
		reasoning: n?.reasoning,
		tools: [...e.tools],
		workspaceSpec: t.workspaceSpec
	};
	return n === void 0 ? {
		...i,
		configResolver: !0
	} : n.dynamicModel === void 0 ? {
		...i,
		model: n.model
	} : {
		...i,
		dynamicModel: n.dynamicModel
	};
}
function getResolvedRuntimeAgentNode(e, t = "__root__") {
	let n = e.nodesByNodeId.get(t);
	if (n === void 0) throw Error(`Missing runtime agent node "${t}" in resolved agent graph.`);
	return n;
}
function createAgentNodeBundle(e, t = "__root__") {
	let n = getResolvedRuntimeAgentNode(e, t);
	return {
		adapterRegistry: e.adapterRegistry,
		agentGraph: e,
		appRoot: e.appRoot,
		compiledArtifactsSource: e.compiledArtifactsSource,
		graph: {
			nodesByNodeId: e.nodesByNodeId,
			root: n
		},
		modelMetadata: e.modelMetadata,
		...e.moduleMap !== void 0 && { moduleMap: e.moduleMap },
		node: n,
		...t !== `__root__` && { nodeId: t },
		...e.prepareSandboxes !== void 0 && { prepareSandboxes: e.prepareSandboxes },
		resolvedAgent: n.agent,
		...e.sandboxPreparedArtifacts !== void 0 && { sandboxPreparedArtifacts: e.sandboxPreparedArtifacts },
		subagentRegistry: n.subagentRegistry,
		toolRegistry: n.toolRegistry,
		turnAgent: n.turnAgent
	};
}
function collectResolvedChannels(e) {
	let t = [];
	for (let n of e.nodesByNodeId.values()) t.push(...n.channels);
	return t;
}
async function assembleRuntimeAgentNode(e) {
	let t = await createRuntimeToolRegistry({ tools: e.agent.tools }, {
		deferSelfAgent: e.agent.config?.tool === `deferred`,
		nodeId: e.nodeId
	});
	let n = createRuntimeSandboxRegistry({
		sandbox: e.agent.sandbox,
		workspaceResourceRoot: e.agent.workspaceResourceRoot
	});
	let r = createRuntimeSubagentRegistry({
		disabledToolNames: e.disabledToolNames,
		reservedToolNames: t.preparedTools.map((e) => e.name),
		subagents: e.subagents
	});
	return {
		agent: e.agent,
		channels: e.agent.channels,
		nodeId: e.nodeId,
		sandboxRegistry: n,
		...e.sourceId !== void 0 && { sourceId: e.sourceId },
		subagentRegistry: r,
		toolRegistry: t,
		turnAgent: createResolvedRuntimeTurnAgent({
			agent: e.agent,
			id: e.agentId,
			nodeId: e.nodeId,
			tools: [...t.preparedTools, ...r.preparedTools]
		})
	};
}
function attachInheritedSandboxWorkspaceResources(e) {
	let t = e.toNodeId ?? ((e) => e);
	let n = e.wrapError ?? ((e) => Error(e));
	let resolveOwner = (r) => {
		let i = e.nodesByNodeId.get(t(r));
		if (i === void 0) throw n(`Missing parent runtime node "${r}".`, r);
		if (i.sandboxRegistry.sandbox.definition.kind !== `parent`) return i;
		let a = e.parentNodeIdByChildNodeId.get(r);
		if (a === void 0) throw n(`Inherited sandbox node "${r}" has no parent.`, r);
		return resolveOwner(a);
	};
	for (let [t, r] of e.nodesByNodeId) {
		if (r.sandboxRegistry.sandbox.definition.kind !== `parent`) continue;
		let i = r.sandboxRegistry.sandbox.definition.logicalPath;
		if (r.agent.definitions.some(({ kind: e }) => e === `skill`)) throw n(`Sandbox "${i}" selects parent.sandbox but agent node "${t}" defines dynamic skills. Remove the child dynamic skills or give the child its own sandbox.`, t);
		let a = e.parentNodeIdByChildNodeId.get(t);
		if (a === void 0) throw n(`Sandbox "${i}" selects parent.sandbox but agent node "${t}" has no parent. Only a declared subagent can share its parent's sandbox with defineParentSandbox(). Give this agent its own sandbox with defineSandbox() and an exported environment.`, t);
		let o = resolveOwner(a);
		r.sandboxRegistry.sandbox.inheritance = {
			definition: o.sandboxRegistry.sandbox.definition,
			nodeId: o.nodeId,
			workspaceResourceRoot: o.sandboxRegistry.sandbox.workspaceResourceRoot
		}, r.turnAgent.workspaceSpec = o.agent.workspaceSpec;
	}
}
function runtimeNodeId(e) {
	return e.nodeId ?? "__root__";
}
const held = eveGlobal(`eve.held-session-agents`, () => /* @__PURE__ */ new Map());
function resolveHeldSessionAgent(e) {
	let t = held.get(e)?.agent;
	if (t === void 0) throw Error(`No agent "${e}" is held in this process. A session of a held agent runs only where it is held: hold it (holdSessionAgent) before the session's steps do.`);
	return t;
}
var ResolveAgentError = class extends Error {
	logicalPath;
	sourceId;
	constructor(e, t = {}) {
		super(e), this.name = `ResolveAgentError`, t.logicalPath !== void 0 && (this.logicalPath = t.logicalPath), t.sourceId !== void 0 && (this.sourceId = t.sourceId);
	}
};
const createResolvedModuleSourceRef = (e) => ({
	exportName: e.exportName,
	logicalPath: e.logicalPath,
	sourceId: e.sourceId,
	sourceKind: `module`
});
async function loadResolvedModuleExport(e) {
	let t = e.nodeId ?? "__root__";
	let n = e.moduleMap.nodes[t]?.modules[e.definition.sourceId];
	let r = `Missing compiled module namespace for ${e.kindLabel} source "${e.definition.sourceId}" in node "${t}".`;
	if (n === void 0) throw new ResolveAgentError(r, {
		logicalPath: e.definition.logicalPath,
		sourceId: e.definition.sourceId
	});
	let i = getAuthoredModuleExport(expectObjectRecord(n, r), {
		exportName: e.definition.exportName,
		logicalPath: e.definition.logicalPath
	});
	return await materializeAuthoredModuleExport(i);
}
function createLocalGateway() {
	if (!isEveDevEnvironment() || Reflect.get(globalThis, `AI_SDK_DEFAULT_PROVIDER`) != null) return;
	let e = process.env["EVE_MODEL_CONNECTION"];
	if (!developmentModelBrokerAvailable() && e !== `vercel` && e !== `vercel-cli` && e !== `ai-gateway-key` && e !== `ai-gateway-project`) return;
	let resolve = async (e, t) => await readDevelopmentModelCredential(`gateway`, e, t) ?? await resolveGatewayModelCredential(e);
	return createGateway({
		apiKey: `eve-local-credential`,
		fetch: async (e, t) => {
			let n = new Headers(t?.headers);
			let authenticate = (e) => {
				n.set(`authorization`, `Bearer ${e.token}`), n.delete("x-vercel-ai-gateway-team"), e.teamId && n.set("x-vercel-ai-gateway-team", e.teamId);
			};
			let r = await resolve(void 0, t?.signal);
			authenticate(r);
			let i = await fetch(e, {
				...t,
				headers: n
			});
			return i.status !== 401 || r.kind !== `oauth` || t?.body !== void 0 && t.body !== null && typeof t.body != `string` ? i : (await i.body?.cancel(), authenticate(await resolve(r.token, t?.signal)), fetch(e, {
				...t,
				headers: n
			}));
		}
	});
}
function localGatewayModel(e) {
	return createLocalGateway()?.languageModel(e);
}
function localGatewayDecisionModel(e) {
	return createLocalGateway()?.decisionModel(e);
}
const MODEL_METADATA_KIND = `eve-model-metadata`;
const catalogModelProviderSchema = Fc.object({
	provider: Fc.string().min(1),
	providerModelId: Fc.string().min(1),
	contextWindowTokens: Fc.number().int().nonnegative().optional(),
	maxOutputTokens: Fc.number().int().nonnegative().optional()
}).passthrough();
const catalogModelSchema = Fc.object({
	slug: Fc.string().min(1),
	providers: Fc.array(catalogModelProviderSchema).min(1)
}).passthrough();
Fc.object({
	models: Fc.array(catalogModelSchema),
	providerAliases: Fc.record(Fc.string(), Fc.string())
}).passthrough();
const modelMetadataSchema = Fc.object({
	fetchedAt: Fc.string().nullable(),
	kind: Fc.literal(MODEL_METADATA_KIND),
	models: Fc.array(Fc.object({
		slug: Fc.string().min(1),
		providers: Fc.array(Fc.object({
			contextWindowTokens: Fc.number().int().positive(),
			maxOutputTokens: Fc.number().int().positive().optional(),
			provider: Fc.string().min(1),
			providerModelId: Fc.string().min(1)
		}).strict()).min(1)
	}).strict()),
	providerAliases: Fc.record(Fc.string(), Fc.string()),
	version: Fc.literal(1)
}).strict();
function normalizeCatalogModelId(e) {
	return e.endsWith(`-thinking`) ? e.slice(0, -9) : e;
}
function findCatalogModelBySlug(e, t) {
	let n = e.find((e) => e.slug === t);
	if (n !== void 0) return n;
	let r = normalizeCatalogModelId(t);
	return r === t ? void 0 : e.find((e) => e.slug === r);
}
function lookupCatalogModelBySlug(e, t) {
	let n = findCatalogModelBySlug(e.models, t);
	if (n === void 0) return null;
	for (let e of n.providers) {
		let t = contextWindowOf(e);
		if (t !== null) return entryOf(n.slug, t, e);
	}
	return null;
}
const BUILTIN_PROVIDER_ALIASES = /* @__PURE__ */ new Map([
	[`amazon-bedrock`, `bedrock`],
	[`google.vertex`, `vertex`],
	[`googleVertex`, `vertex`]
]);
function lookupCatalogModelByProviderModelId(e, t, n) {
	let r = normalizeCatalogModelId(n);
	for (let n of resolveCatalogProviders(e, t)) for (let t of e.models) for (let e of t.providers) {
		let i = contextWindowOf(e);
		if (i !== null && e.provider === n && normalizeCatalogModelId(e.providerModelId) === r) return entryOf(t.slug, i, e);
	}
	return null;
}
function resolveCatalogProviders(e, t) {
	let [n = ``, r] = t.split(`.`);
	let alias = (t) => Object.hasOwn(e.providerAliases, t) ? e.providerAliases[t] : void 0;
	let i = r === void 0 ? void 0 : `${n}.${r}`;
	let a = alias(n);
	let o = [
		i === void 0 ? void 0 : alias(i) ?? BUILTIN_PROVIDER_ALIASES.get(i),
		a ?? BUILTIN_PROVIDER_ALIASES.get(n),
		a === void 0 ? n : void 0
	];
	return new Set(o.filter((e) => e !== void 0));
}
function contextWindowOf(e) {
	return e.contextWindowTokens === void 0 || e.contextWindowTokens <= 0 ? null : e.contextWindowTokens;
}
function maxOutputOf(e) {
	return e.maxOutputTokens === void 0 || e.maxOutputTokens <= 0 ? void 0 : e.maxOutputTokens;
}
function entryOf(e, t, n) {
	let r = maxOutputOf(n);
	return r === void 0 ? {
		contextWindowTokens: t,
		slug: e
	} : {
		contextWindowTokens: t,
		maxOutputTokens: r,
		slug: e
	};
}
function extractVercelConnectMetadata(e) {
	if (typeof e != `object` || !e) return;
	let { connector: t, requirement: n } = e;
	if (typeof t != `string` || t.length === 0) return;
	let r = extractCredentialRequirement(n);
	return r === void 0 ? { connector: t } : {
		connector: t,
		requirement: r
	};
}
function extractCredentialRequirement(e) {
	if (typeof e != `object` || !e) return;
	let { method: t, reference: n, service: r, subjectTypes: i } = e;
	if (typeof n != `string` || n.length === 0 || typeof r != `string` || r.length === 0 || !Array.isArray(i) || i.length === 0 || !i.every((e) => e === `app` || e === `user`) || t !== void 0 && (typeof t != `string` || t.length === 0)) return;
	let a = {
		reference: n,
		service: r,
		subjectTypes: i
	};
	return typeof t == `string` && (a.method = t), a;
}
function readConnectionEventsBackend(e) {
	if (e !== void 0) {
		if (typeof e != `object` || !e || !(`createAdapter` in e) || typeof e.createAdapter != `function` || !(`verify` in e) || typeof e.verify != `function`) throw TypeError(`Connect experimental_events must provide createAdapter and verify methods.`);
		return e;
	}
}
function validateAuthorizationSpec(e, t = `auth`) {
	if (typeof e != `object` || !e) return `The "${t}" field must be an object with a "getToken" method.`;
	let n = e;
	if (typeof n.getToken != `function`) return `The "${t}.getToken" field must be a function returning Promise<{ token }>.`;
	let r = n.startAuthorization !== void 0;
	let i = n.completeAuthorization !== void 0;
	if (`credentialOwner` in n) return `The "${t}.credentialOwner" field is no longer supported. Use "principalType": "app" or "user".`;
	if (n.principalType !== void 0 && n.principalType !== `app` && n.principalType !== `user`) return `The "${t}.principalType" field must be "app" or "user".`;
	if (r !== i) return `The "${t}" field must provide either both "startAuthorization" and "completeAuthorization" (interactive OAuth) or neither (getToken-only). Got only "${r ? `startAuthorization` : `completeAuthorization`}".`;
	if (r && typeof n.startAuthorization != `function`) return `The "${t}.startAuthorization" field must be a function when provided.`;
	if (i && typeof n.completeAuthorization != `function`) return `The "${t}.completeAuthorization" field must be a function when provided.`;
	if (r && n.principalType !== `user`) return `Interactive authorization (startAuthorization + completeAuthorization) is restricted to "principalType": "user" in v1. App-level credentials must use a getToken-only definition.`;
	if (n.displayName !== void 0 && (typeof n.displayName != `string` || n.displayName.length === 0)) return `The "${t}.displayName" field must be a non-empty string when provided.`;
}
function normalizeAuthorizationSpec(e, t, n = `auth`) {
	let r = validateAuthorizationSpec(e, n);
	if (r !== void 0) throw Error(`${t} ${r}`);
	let i = e;
	let a = extractVercelConnectMetadata(i.vercelConnect);
	let o = readConnectionEventsBackend(i.vercelConnect?.experimental_events);
	let s = a;
	o !== void 0 && a !== void 0 && (s = {
		...a,
		experimental_events: o
	});
	let c = i.displayName;
	let l = typeof i.evict == `function` ? i.evict : void 0;
	if (i.startAuthorization !== void 0 && i.completeAuthorization !== void 0) {
		let e = {
			completeAuthorization: i.completeAuthorization,
			getToken: i.getToken,
			principalType: `user`,
			startAuthorization: i.startAuthorization
		};
		return s !== void 0 && (e = {
			...e,
			vercelConnect: s
		}), c !== void 0 && (e = {
			...e,
			displayName: c
		}), l !== void 0 && (e = {
			...e,
			evict: l
		}), e;
	}
	let u = {
		getToken: i.getToken,
		principalType: i.principalType ?? `app`
	};
	return s !== void 0 && (u = {
		...u,
		vercelConnect: s
	}), c !== void 0 && (u = {
		...u,
		displayName: c
	}), l !== void 0 && (u = {
		...u,
		evict: l
	}), u;
}
function assertAuthKey(e, t) {
	if (!/^[A-Za-z0-9_.:-]+$/u.test(e)) throw Error(`${t} must contain only letters, digits, "_", "-", ".", or ":".`);
	return e;
}
function sanitizeScopeSegment(e) {
	let t = e.replace(/[^A-Za-z0-9_.:-]+/gu, `_`).replace(/^_+|_+$/gu, ``);
	return t.length > 0 ? t : `provider`;
}
const MODEL_DEFINITION = Symbol.for(`eve.model-definition`);
const MODEL_SIGN_IN_PREFIX = `eve__model__`;
function isDefinedModel(e) {
	return typeof e == `object` && !!e && Reflect.get(e, MODEL_DEFINITION) === !0;
}
function isModelSignInName(e) {
	return e.startsWith(MODEL_SIGN_IN_PREFIX);
}
function modelSignInName(e) {
	return `${MODEL_SIGN_IN_PREFIX}${e.authKey ?? sanitizeScopeSegment(e.auth.vercelConnect.connector)}`;
}
function formatLanguageModelGatewayId(e) {
	return typeof e == `string` ? e : isDefinedModel(e) ? e.id : `${e.provider.split(`.`)[0]}/${e.modelId.replace(/^(claude-[a-z]+-\d+)-(\d+)$/, `$1.$2`)}`;
}
function isRuntimeLanguageModel(e) {
	if (typeof e != `object` || !e) return !1;
	let t = e;
	return (t.specificationVersion === `v2` || t.specificationVersion === `v3` || t.specificationVersion === `v4`) && typeof t.provider == `string` && typeof t.modelId == `string` && typeof t.doGenerate == `function` && typeof t.doStream == `function`;
}
function toAiSdkLanguageModel(e) {
	return e;
}
function isAgentReasoningDefinition(e) {
	return typeof e == `string` && [
		`provider-default`,
		`none`,
		`minimal`,
		`low`,
		`medium`,
		`high`,
		`xhigh`
	].includes(e);
}
function compactionStrategy(e, t) {
	if (typeof e != `function`) throw Error(`"${t}" must be a compaction strategy: a function.`);
	return e;
}
const INTERNALS = /* @__PURE__ */ new WeakMap();
function withCompactionInternals(e, t) {
	let n = t.estimateRatio ?? 1;
	return INTERNALS.set(e, {
		estimateRatio: n,
		nativeCompaction: t.nativeCompaction,
		recompacting: t.recompacting,
		summaryRatio: t.summaryRatio ?? n
	}), e;
}
function nativeCompactionOf(e) {
	return INTERNALS.get(e)?.nativeCompaction;
}
function isRecompacting(e) {
	return INTERNALS.get(e)?.recompacting === !0;
}
function estimateRatioOf(e) {
	return INTERNALS.get(e)?.estimateRatio ?? 1;
}
var CompactionOverflowError = class extends Error {
	name = `CompactionOverflowError`;
	constructor(e) {
		super(`The compaction request is longer than the model's context window.`, e);
	}
};
function summaryRatioOf(e) {
	return INTERNALS.get(e)?.summaryRatio ?? 1;
}
function normalizeApproval(e, t) {
	if (typeof e == `function`) return e;
	let n = expectObjectRecord(e, t);
	return expectOnlyKnownKeys(n, [
		`request`,
		`prompt`,
		`response`
	], t), {
		request: expectFunction(n.request, t),
		prompt: n.prompt === void 0 ? void 0 : expectFunction(n.prompt, t),
		response: n.response === void 0 ? void 0 : expectFunction(n.response, t)
	};
}
function normalizeAgentApproval(e, t) {
	return expectFunction(e, t);
}
function validateScheduleTimezone(e) {
	let t = e.trim();
	if (t.length === 0 || t.length > 50 || /^[+-]/.test(t)) throw Error(`Schedule timezone must be a valid IANA timezone.`);
	try {
		return new Intl.DateTimeFormat(`en-US`, { timeZone: t }).resolvedOptions().timeZone;
	} catch {
		throw Error(`Invalid IANA timezone: ${t}`);
	}
}
function normalizeAgentDefinition(e, t) {
	if (isDynamicSentinel(e)) throw Error(`${t} agent.ts exports defineAgent(). To choose the model per session, make the model field dynamic: model: defineDynamic(async (ctx) => model) from "eve/models", or model: auto({ ... }).`);
	let n = expectObjectRecord(e, t);
	if (expectOnlyKnownKeys(n, [
		`approval`,
		`build`,
		`compaction`,
		`defaultTools`,
		`description`,
		`experimental`,
		`limits`,
		`model`,
		`modelContextWindowTokens`,
		`modelOptions`,
		`reasoning`,
		`tool`
	], t), n.model === void 0) throw Error(`${t} The "model" field is required.`);
	let r = { model: normalizeAgentModel(n.model, t) };
	if (isDynamicSentinel(r.model) && (n.modelContextWindowTokens !== void 0 || n.modelOptions !== void 0)) throw Error(`${t} A dynamic model returns its "modelContextWindowTokens" and "modelOptions" with the model they describe: return { model, modelContextWindowTokens, modelOptions } from its function.`);
	return n.description !== void 0 && (r.description = expectString(n.description, t)), n.defaultTools !== void 0 && (r.defaultTools = expectBoolean(n.defaultTools, t)), n.compaction !== void 0 && (r.compaction = normalizeAgentCompactionDefinition(n.compaction, t)), n.build !== void 0 && (r.build = normalizeAgentBuildDefinition(n.build, t)), n.experimental !== void 0 && (r.experimental = normalizeAgentExperimentalDefinition(n.experimental, t)), n.modelOptions !== void 0 && (r.modelOptions = normalizeAgentModelOptions(n.modelOptions, t)), n.modelContextWindowTokens !== void 0 && (r.modelContextWindowTokens = expectPositiveInteger(n.modelContextWindowTokens, t)), n.reasoning !== void 0 && (r.reasoning = normalizeAgentReasoningDefinition(n.reasoning, t)), n.tool !== void 0 && (r.tool = expectAgentToolExposure(n.tool, t)), n.limits !== void 0 && (r.limits = normalizeAgentLimitsDefinition(n.limits, t)), n.approval !== void 0 && (r.approval = normalizeAgentApproval(n.approval, t)), r;
}
function normalizeAgentModel(e, t) {
	return isDynamicSentinel(e) && assertDynamicSentinelKeys(e, `${t} The dynamic "model":`), e;
}
function normalizeAgentReasoningDefinition(e, t) {
	if (!isAgentReasoningDefinition(e)) throw Error(t);
	return e;
}
function expectPositiveIntegerOrFalse(e, t) {
	return e !== !1 && expectPositiveInteger(e, t);
}
function normalizeAgentLimitsDefinition(e, t) {
	let n = expectObjectRecord(e, t);
	expectOnlyKnownKeys(n, [`sessionTimeoutMs`, `sessionUsage`], t);
	let r = {};
	return n.sessionTimeoutMs !== void 0 && (r.sessionTimeoutMs = expectPositiveIntegerOrFalse(n.sessionTimeoutMs, t)), n.sessionUsage !== void 0 && (r.sessionUsage = n.sessionUsage !== !1 && expectFunction(n.sessionUsage, t)), r;
}
function normalizeAgentBuildDefinition(e, t) {
	let n = expectObjectRecord(e, t);
	expectOnlyKnownKeys(n, [`externalDependencies`], t);
	let r = {};
	if (n.externalDependencies !== void 0) {
		if (!Array.isArray(n.externalDependencies)) throw Error(t);
		r.externalDependencies = Object.freeze(n.externalDependencies.map((e) => expectString(e, t)));
	}
	return r;
}
function normalizeAgentWorkflowDefinition(e, t) {
	let n = expectObjectRecord(e, t);
	expectOnlyKnownKeys(n, [
		`modelCallsPerStep`,
		`retention`,
		`world`
	], t);
	let r = {};
	return n.modelCallsPerStep !== void 0 && (r.modelCallsPerStep = expectPositiveInteger(n.modelCallsPerStep, t)), n.retention !== void 0 && (r.retention = normalizeAgentWorkflowRetentionDefinition(n.retention, t)), n.world !== void 0 && (r.world = normalizeAgentWorkflowWorldDefinition(n.world, t)), r;
}
function normalizeAgentWorkflowRetentionDefinition(e, t) {
	let n = AGENT_WORKFLOW_RETENTION_VALUES.find((t) => t === e);
	if (n === void 0) {
		let e = AGENT_WORKFLOW_RETENTION_VALUES.map((e) => JSON.stringify(e)).join(` or `);
		throw Error(`${t} "experimental.workflow.retention" must be ${e}.`);
	}
	return n;
}
function normalizeAgentWorkflowWorldDefinition(e, t) {
	let n = expectString(e, t);
	if (n.trim() === ``) throw Error(`${t} "experimental.workflow.world" must be a non-empty package name.`);
	return n;
}
function normalizeAgentExperimentalDefinition(e, t) {
	let n = expectObjectRecord(e, t);
	expectOnlyKnownKeys(n, [`compaction`, `workflow`], t);
	let r = {};
	if (n.compaction !== void 0) try {
		r.compaction = compactionStrategy(n.compaction, `experimental.compaction`);
	} catch (e) {
		throw Error(`${t} ${e.message}`, { cause: e });
	}
	return n.workflow !== void 0 && (r.workflow = normalizeAgentWorkflowDefinition(n.workflow, t)), r;
}
function normalizeAgentModelOptions(e, t) {
	let n = expectObjectRecord(e, t);
	expectOnlyKnownKeys(n, [`promptCache`, `providerOptions`], t);
	let r = {};
	return n.providerOptions !== void 0 && (r.providerOptions = expectProviderOptions(n.providerOptions, t)), n.promptCache !== void 0 && (r.promptCache = normalizeAgentPromptCache(n.promptCache, t)), r;
}
function normalizeAgentPromptCache(e, t) {
	let n = expectObjectRecord(e, `${t} "modelOptions.promptCache" must be an object.`);
	if (expectOnlyKnownKeys(n, [`anthropic`], `${t} In "modelOptions.promptCache":`), n.anthropic === void 0) return {};
	let r = expectObjectRecord(n.anthropic, `${t} "modelOptions.promptCache.anthropic" must be an object.`);
	expectOnlyKnownKeys(r, [`ttl`], `${t} In "modelOptions.promptCache.anthropic":`);
	let i = r.ttl;
	if (i === void 0) return { anthropic: {} };
	if (!ANTHROPIC_PROMPT_CACHE_TTLS.includes(i)) throw Error(`${t} "modelOptions.promptCache.anthropic.ttl" must be "5m" or "1h"; received ${JSON.stringify(i)}.`);
	return { anthropic: { ttl: i } };
}
function normalizeAgentCompactionDefinition(e, t) {
	let n = expectObjectRecord(e, t);
	if (`thresholdPercent` in n) throw Error(`${t} Rename "compaction.thresholdPercent" to "compaction.threshold" (a fraction from 0 to 1).`);
	expectOnlyKnownKeys(n, [
		`model`,
		`modelContextWindowTokens`,
		`threshold`
	], t);
	let r = {};
	if (n.model !== void 0) {
		if (isDynamicSentinel(n.model)) throw Error(`${t} "compaction.model" does not support defineDynamic — provide a static model.`);
		if (isDefinedModel(n.model)) throw Error(`${t} "compaction.model" takes a model ID or a model instance. A defineModel value needs a credential, and the summary call can't hold the turn for a sign-in.`);
		r.model = n.model;
	}
	if (n.modelContextWindowTokens !== void 0 && (r.modelContextWindowTokens = expectPositiveInteger(n.modelContextWindowTokens, t)), n.threshold !== void 0) {
		let e = n.threshold;
		if (typeof e != `number` || !Number.isFinite(e) || e < 0 || e > 1) throw Error(t);
		r.threshold = e;
	}
	return r;
}
function normalizeInstructionsDefinition(e, t) {
	let n = expectObjectRecord(e, t);
	expectOnlyKnownKeys(n, [`content`, `role`], t);
	let r = n.role === void 0 ? `system` : expectString(n.role, t);
	if (r !== `system` && r !== `user`) throw Error(`${t} Expected "role" to be one of: system, user.`);
	return {
		content: expectString(n.content, t),
		role: r
	};
}
function selectionModel(e) {
	return isSelectionObject(e) ? e.model : e;
}
function isSelectionObject(e) {
	return typeof e != `string` && !isRuntimeLanguageModel(e) && !isDefinedModel(e);
}
const AGENT_TOOL_MODELS = Symbol.for(`eve.agent-tool-models`);
function readAgentToolModels(e) {
	if (typeof e == `object` && e) return e[AGENT_TOOL_MODELS];
}
function formatDuration(e) {
	if (e < 1e3) return `${String(Math.max(0, Math.round(e)))}ms`;
	let t = Math.round(e / 1e3);
	let n = Math.floor(t / 3600);
	let r = Math.floor(t % 3600 / 60);
	let i = t % 60;
	let a = [];
	return n > 0 && a.push(`${String(n)}h`), r > 0 && a.push(`${String(r)}m`), i > 0 && a.push(`${String(i)}s`), a.join(` `);
}
const TASK_SYSTEM_BLOCK_OPENING = [
	`Tasks`,
	`- A call that returns "Started task <id>" is a task: it keeps working while you continue. Every agent call is a task.`,
	`- Each result arrives once, in a <task_result> message. Until then you know nothing about it, so don't guess or report its result.`,
	`- Ending your reply doesn't end your turn. While tasks work, eve holds your turn and calls you again with each result.`
];
const TASK_SYSTEM_BLOCK_CLOSING = [`- Don't redo work you delegated. Never use sleep or shell commands to wait for a task.`, `- To correct or continue an agent, or any task that accepts more input, call its tool again with its taskId. A new message never stops your tasks: answer it if it asks you something, decide whether it changes the work, then keep each task, correct an agent by taskId, or stop a task with eve__task_cancel.`];
const TASK_SYSTEM_BLOCK = [
	...TASK_SYSTEM_BLOCK_OPENING,
	`- If the person asked for the result, or you have nothing to tell them until it arrives, call eve__task_wait. Start every independent task first, then wait; do not send an interim confirmation in place of the requested result.`,
	`- If the person should hear from you now, for example to confirm work is underway when they don't need the result yet, reply. When results arrive, report them without repeating yourself.`,
	...TASK_SYSTEM_BLOCK_CLOSING
].join(`
`);
const FINAL_REPLY_TASK_SYSTEM_BLOCK = [
	...TASK_SYSTEM_BLOCK_OPENING,
	`- Only your final reply reaches your caller. While tasks work, call eve__task_wait instead of replying. Start every independent task first, then wait.`,
	...TASK_SYSTEM_BLOCK_CLOSING
].join(`
`);
function renderTaskReceipt(e) {
	let t = `Started task ${e.id}. Its result will arrive in a <task_result> message.`;
	return e.resumable ? `${t} To send it another message, call ${e.tool} again with taskId ${e.id}.` : t;
}
function renderTaskSentReceipt(e) {
	return `Sent to task ${e}. Its reply will arrive in a <task_result> message.`;
}
function renderUnknownTaskError(e, t) {
	return `No task "${e}" is available to ${t}: it may have ended or belong to another tool. Start a new one by calling ${t} without taskId.`;
}
function renderTooManyTasksError(e, t) {
	return `${String(e)} tasks are already working (${t.join(`, `)}). Wait with eve__task_wait or stop one with eve__task_cancel, then try again.`;
}
function renderFinalOutputWhileWorkingError(e) {
	return `You can't give your final reply while tasks you started are working (${e.join(`, `)}). Wait for their results with eve__task_wait, or stop a task with eve__task_cancel, then call eve__reply.`;
}
function renderTaskResults(e) {
	let t = {
		bytes: 51200,
		lines: 2e3
	};
	return e.map((e) => {
		let n = fitToBudget(escapeTaskResultBody(e.body), t);
		return `<task_result ${`id="${escapeAttribute(e.taskId)}" tool="${escapeAttribute(e.tool)}" status="${e.status}"`}>${n}</task_result>`;
	}).join(`
`);
}
const TASK_RESULT_BLOCK = RegExp(`<task_result id="([^"]*)" tool="([^"]*)" status="(completed|failed)">([\\s\\S]*?)</task_result>`, `g`);
function readTaskResults(e) {
	return [...e.matchAll(TASK_RESULT_BLOCK)].map(([, e, t, n, r]) => ({
		body: r.replaceAll(`<\\/task_result`, `</task_result`),
		status: n,
		taskId: e,
		tool: t
	}));
}
function fitToBudget(e, t) {
	let n = new TextEncoder();
	let r = e.split(`
`);
	let i = [];
	for (let e of r) {
		let r = n.encode(e).byteLength + 1;
		if (t.lines === 0 || r > t.bytes) {
			let r = t.lines === 0 ? `` : cutToBytes(n, e, t.bytes - 1);
			r !== `` && i.push(r), i.push(`[truncated]`), t.lines = 0, t.bytes = 0;
			break;
		}
		i.push(e), --t.lines, t.bytes -= r;
	}
	return i.join(`
`);
}
function cutToBytes(e, t, n) {
	if (n <= 0) return ``;
	let { read: r } = e.encodeInto(t, new Uint8Array(n));
	return t.slice(0, r);
}
function escapeTaskResultBody(e) {
	return e.replaceAll(`</task_result`, `<\\/task_result`);
}
function renderModelOutputText(e) {
	if (typeof e == `string`) return e;
	if (isModelOutput(e)) switch (e.type) {
		case `text`:
		case `error-text`: return String(e.value);
		case `json`: return JSON.stringify(e.value);
		case `content`: return renderContentParts(e.value);
	}
	return JSON.stringify(e ?? null);
}
function renderContentParts(e) {
	return Array.isArray(e) ? e.map((e) => e.type === `text` ? String(e.text) : `[file: ${typeof e.filename == `string` ? e.filename : String(e.mediaType)}]`).join(`
`) : ``;
}
function isModelOutput(e) {
	if (typeof e != `object` || !e) return !1;
	let t = Reflect.get(e, `type`);
	return (t === `text` || t === `error-text` || t === `json` || t === `content`) && `value` in e;
}
function renderTasksNote(e) {
	let t = ["[Tasks]", `<tasks>`];
	for (let n of e.working) t.push(`<task ${listedTaskAttributes(n)} status="working"/>`);
	if (t.push(`</tasks>`), e.idle.length > 0) {
		t.push(`<idle>`);
		for (let n of e.idle) t.push(`<task ${listedTaskAttributes(n)}/>`);
		t.push(`</idle>`);
	}
	return t.join(`
`);
}
function listedTaskAttributes(e) {
	return `id="${escapeAttribute(e.id)}" tool="${escapeAttribute(e.tool)}"`;
}
function escapeAttribute(e) {
	return e.replaceAll(`&`, `&amp;`).replaceAll(`"`, `&quot;`).replaceAll(`<`, `&lt;`).replaceAll(`>`, `&gt;`);
}
const BOOTSTRAP_RESPONSE_TIMESTAMP = /* @__PURE__ */ new Date(`2026-03-16T00:00:00.000Z`);
function createBootstrapGenerateResult(e) {
	return {
		content: [{
			text: e.text,
			type: `text`
		}],
		finishReason: {
			raw: void 0,
			unified: `stop`
		},
		response: {
			id: `bootstrap-response`,
			modelId: e.modelId,
			timestamp: BOOTSTRAP_RESPONSE_TIMESTAMP
		},
		usage: {
			inputTokens: {
				cacheRead: 0,
				cacheWrite: 0,
				noCache: e.inputTokens,
				total: e.inputTokens
			},
			outputTokens: {
				reasoning: 0,
				text: e.outputTokens,
				total: e.outputTokens
			}
		},
		warnings: []
	};
}
function createBootstrapStreamResult(e) {
	let t = [{
		type: `stream-start`,
		warnings: e.warnings
	}];
	e.response !== void 0 && t.push({
		...e.response,
		type: `response-metadata`
	});
	let n = 0;
	for (let r of e.content) switch (r.type) {
		case `text`: {
			let e = `text_${n}`;
			n += 1, t.push({
				id: e,
				type: `text-start`
			}), r.text.length > 0 && t.push({
				delta: r.text,
				id: e,
				type: `text-delta`
			}), t.push({
				id: e,
				type: `text-end`
			});
			break;
		}
		case `tool-call`: t.push(r);
	}
	return t.push({
		finishReason: e.finishReason,
		type: `finish`,
		usage: e.usage
	}), { stream: new ReadableStream({ start(e) {
		for (let n of t) e.enqueue(n);
		e.close();
	} }) };
}
function estimateTokenCount(e) {
	return Math.max(1, Math.ceil(e.trim().length / 4));
}
function getPromptContentText(e) {
	return typeof e == `string` ? e : e.flatMap((e) => {
		if (typeof e == `string`) return [e];
		switch (e.type) {
			case `text`: return [e.text];
			default: return [];
		}
	}).join(``);
}
function getLastUserPromptText(e) {
	for (let t of [...e].reverse()) {
		if (t.role !== `user`) continue;
		let e = getPromptContentText(t.content).trim();
		if (!isFrameworkAnnouncementText(e) && e.length > 0) return e;
	}
	return null;
}
function isFrameworkAnnouncementText(e) {
	return e.startsWith("[Tasks]") || e.startsWith("<task_result");
}
function getPromptText(e) {
	return e.map((e) => getPromptContentText(e.content)).join(` `);
}
const bootstrapRuntimeModels = /* @__PURE__ */ new Map();
function resolveBootstrapRuntimeModel(e) {
	if (e.id !== "eve-bootstrap-model") return null;
	let t = bootstrapRuntimeModels.get(e.id);
	if (t !== void 0) return t;
	let n = new MockLanguageModelV3({
		doGenerate: async (t) => createBootstrapModelResult(t.prompt, e.id),
		doStream: async (t) => createBootstrapStreamResult(createBootstrapModelResult(t.prompt, e.id)),
		modelId: e.id,
		provider: `eve-bootstrap`
	});
	return bootstrapRuntimeModels.set(e.id, n), n;
}
function createBootstrapModelResult(e, t) {
	let n = `Bootstrap reply: ${getLastUserPromptText(e) ?? `Hello from eve`}`;
	return createBootstrapGenerateResult({
		inputTokens: estimateTokenCount(getPromptText(e)),
		modelId: t,
		outputTokens: estimateTokenCount(n),
		text: n
	});
}
function entryPointOf(e) {
	let t = dispatchTargetOf(e);
	return t === void 0 ? `execute` : t.kind === `workflow-tool-call` ? t.entryPoint : `serve`;
}
function startsTasks(e) {
	return entryPointOf(e) !== `execute`;
}
function isAgentTool(e) {
	let t = dispatchTargetOf(e);
	return t !== void 0 && t.kind !== `workflow-tool-call`;
}
function dispatchTargetOf(e) {
	let t = e?.behavior?.handling;
	if (t?.kind === `dispatch`) return t.target;
}
function normalizePresentationText(e) {
	return e.replace(/\p{Cc}/gu, ` `).replace(/\s+/g, ` `).trim().slice(0, 500);
}
function firstSentence(e) {
	for (let t of e.split(/\r?\n/u)) {
		let e = normalizePresentationText(t);
		if (e !== ``) return e.split(/(?<=[.!?])(?<!(?:^|\s)\d{1,2}\.)\s+(?=[\p{Lu}"'`(])/u, 1)[0];
	}
}
function withTaskIdSchema(e) {
	return withOptionalStringProperty(e, {
		description: "Existing task id (from its \"Started task\" receipt or [Tasks] note) to continue; omit to start a new task.",
		name: "taskId"
	});
}
function withTaskIdInput(e) {
	let t = e.inputSchema;
	if (!isToolSchema(t)) throw Error(`Tool "${e.name}" has no input schema eve can add taskId to.`);
	let n = isAgentTool(e);
	let r = {
		...e,
		description: appendSentence(e.description, n ? "Runs asynchronously as a task with no prior conversation context. Batch independent calls before waiting; pass taskId only to follow up with an existing agent, or omit to start a new one." : "Runs asynchronously as a task (start independent calls together). Pass taskId to send more input; omit to start a new task."),
		inputSchema: withTaskIdSchema(t)
	};
	return !n || e.label === !1 || e.label?.start !== void 0 ? r : {
		...r,
		label: {
			...e.label,
			start: (t) => agentCallLabel(e.name, t)
		}
	};
}
function agentCallLabel(e, t) {
	let n = typeof t == `object` && t ? t.message : void 0;
	let r = typeof n == `string` ? firstSentence(n) : void 0;
	return r === void 0 ? displayTitle(e) : e === "agent" ? r : `${displayTitle(e)}: ${r}`;
}
const ABSENT_TASK_IDS = /* @__PURE__ */ new Set([
	``,
	`undefined`,
	`null`
]);
function splitTaskIdInput(e) {
	let { ["taskId"]: t, ...n } = e;
	return typeof t != `string` || ABSENT_TASK_IDS.has(t) ? { input: n } : {
		input: n,
		taskId: t
	};
}
function appendSentence(e, t) {
	let n = e.trimEnd();
	return n === `` ? t : `${n} ${t}`;
}
function getAvailableSkills(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		if (n.role !== `system` && n.role !== `user`) continue;
		let e = getPromptContentText(n.content).split(`
`);
		let r = e.findIndex((e) => e.trim() === `Available skills`);
		if (!(r < 0)) for (let n of e.slice(r + 1)) {
			if (n.trim().length === 0) break;
			let e = parseAvailableSkill(n);
			e !== null && t.set(e.name, e);
		}
	}
	return [...t.values()];
}
function findRelevantSkill(e, t) {
	let n = normalizeText$2(t);
	for (let t of e) if (n.includes(normalizeText$2(t.name))) return t;
	return /\b(forecast|temperature|weather|wind|rain|snow)\b/u.test(n) ? e.find((e) => /\b(forecast|temperature|weather|wind|rain|snow)\b/u.test(normalizeText$2(`${e.name} ${e.description}`))) ?? null : null;
}
function getActivatedSkillIds(e) {
	return [...e.filter((e) => e.role === `system`).flatMap((e) => getPromptContentText(e.content).split(`
`).map((e) => e.trim()).flatMap((e) => {
		let t = /^Skill \((.+)\)$/.exec(e);
		return t?.[1] === void 0 ? [] : [t[1]];
	})), ...getSkillLoads(e).values()];
}
function getSkillLoads(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) if (n.role === `assistant` && typeof n.content != `string`) for (let e of n.content) {
		if (typeof e == `string` || e.type !== `tool-call` || e.toolName !== "eve__skill") continue;
		let n = readSkillFromToolInput(e.input);
		n !== void 0 && t.set(e.toolCallId, n);
	}
	return t;
}
function readSkillFromToolInput(e) {
	let t = typeof e == `string` ? safeJsonParse(e) : e;
	if (typeof t == `object` && t && `name` in t && typeof t.name == `string`) return t.name;
}
function safeJsonParse(e) {
	try {
		return JSON.parse(e);
	} catch {
		return;
	}
}
function parseAvailableSkill(e) {
	let t = /^- (.+?): (.+?)(?: \(path: (.+)\))?$/.exec(e.trim());
	return t?.[1] && t[2] ? {
		description: t[2],
		name: t[1]
	} : null;
}
function normalizeText$2(e) {
	return e.toLowerCase().replace(/[^a-z0-9]+/gu, ` `).trim();
}
function createJsonSchemaSample(e) {
	if (!isRecord$2(e)) return {};
	if (`const` in e) return e.const;
	if (Array.isArray(e.enum) && e.enum.length > 0) return e.enum[0];
	let t = getFirstSchema(e.oneOf) ?? getFirstSchema(e.anyOf);
	if (t !== void 0) return createJsonSchemaSample(t);
	switch (getJsonSchemaType(e)) {
		case `array`: return [createJsonSchemaSample(getFirstSchema(e.items) ?? e.items)];
		case `boolean`: return !0;
		case `integer`:
		case `number`: return 1;
		case `null`: return null;
		case `object`: return createJsonSchemaObjectSample(e);
		case `string`: return createJsonSchemaStringSample(e);
		default: return isRecord$2(e.properties) ? createJsonSchemaObjectSample(e) : e.items === void 0 ? {} : [createJsonSchemaSample(getFirstSchema(e.items) ?? e.items)];
	}
}
function createJsonSchemaObjectSample(e) {
	let t = isRecord$2(e.properties) ? e.properties : {};
	let n = Array.isArray(e.required) ? e.required.filter((e) => typeof e == `string`) : [];
	let r = /* @__PURE__ */ new Set([...n, ...Object.keys(t)]);
	let i = {};
	for (let e of r) i[e] = createJsonSchemaSample(t[e]);
	return i;
}
function createJsonSchemaStringSample(e) {
	switch (e.format) {
		case `date`: return `2026-01-01`;
		case `date-time`: return `2026-01-01T00:00:00.000Z`;
		case `email`: return `eve@example.com`;
		case `uri`: return `https://example.com`;
		default: return `structured-output`;
	}
}
function getJsonSchemaType(e) {
	if (typeof e.type == `string`) return e.type;
	if (Array.isArray(e.type)) return e.type.find((e) => typeof e == `string` && e !== `null`);
}
function getFirstSchema(e) {
	return Array.isArray(e) ? e[0] : e;
}
function isRecord$2(e) {
	return typeof e == `object` && !!e && !Array.isArray(e);
}
function createMockAuthoredToolInput(e, t, n) {
	let r = {
		...e,
		inputSchema: withoutTaskIdInput(e.inputSchema)
	};
	let i = getToolInputPropertyNames(r.inputSchema);
	if (i.includes(`question`)) return createQuestionInput(t);
	if (i.includes(`command`)) return { command: resolveShellCommand(t) };
	if (i.includes(`topic`) || !hasDeclaredInputProperties(r.inputSchema) && /\btopic\b/u.test(normalizeText$1(t))) return { topic: resolveLookupTopic(t) };
	let a = extractAnchoredInputs(i, t);
	if (Object.keys(a).length > 0) return a;
	if (i.length === 1 && i[0] === `message`) return { message: t };
	if (i.includes(`city`) || !hasDeclaredInputProperties(r.inputSchema)) return { city: n };
	let o = createJsonSchemaSample(r.inputSchema);
	return isRecord$1(o) ? o : {};
}
function withoutTaskIdInput(e) {
	if (!isRecord$1(e) || !isRecord$1(e.properties)) return e;
	let { ["taskId"]: t, ...n } = e.properties;
	return {
		...e,
		properties: n
	};
}
function extractAnchoredInputs(e, t) {
	let n = {};
	for (let r of e) {
		let e = RegExp(`\\b${escapeRegExp(r)}\\b\\s*(?:to|=|:)?\\s*(?:\`([^\`]+)\`|"([^"]+)"|'([^']+)')`, `iu`).exec(t);
		let i = e?.[1] ?? e?.[2] ?? e?.[3];
		i !== void 0 && (n[r] = i.trim());
	}
	return n;
}
function escapeRegExp(e) {
	return e.replace(/[$()*+.?[\\\]^{|}]/gu, String.raw`\$&`);
}
function resolveMockFixtureToken(e) {
	let t = e.filter((e) => e.role === `system`).map((e) => getPromptContentText(e.content)).join(`
`);
	let n = [
		...getLoadedSkillResultTexts(e),
		t,
		getTrailingUserText(e)
	];
	for (let e of n) {
		let t = resolveExactFixtureReply(e);
		if (t !== null) return t;
	}
	return null;
}
function resolveWeatherCity(e) {
	let t = /"city"\s*:\s*"([^"]+)"/u.exec(e);
	return t?.[1] ? t[1].trim() : (/\b(?:in|for)\s+([A-Za-z][A-Za-z\s.-]*?)(?:[?.!,]|$)/u.exec(e) ?? /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\b/u.exec(e))?.[1]?.trim() || `Brooklyn`;
}
function formatToolOutput(e) {
	if (typeof e == `string`) return e;
	try {
		return JSON.stringify(e);
	} catch {
		return String(e);
	}
}
function getTrailingUserText(e) {
	let t = [];
	for (let n of [...e].reverse()) {
		if (n.role === `system`) continue;
		if (n.role !== `user`) break;
		let e = getPromptContentText(n.content);
		isFrameworkAnnouncementText(e.trim()) || t.unshift(e);
	}
	return t.join(`
`);
}
function getLoadedSkillResultTexts(e) {
	let t = getSkillLoads(e);
	return e.flatMap((e) => e.role !== `tool` && e.role !== `assistant` ? [] : (typeof e.content == `string` ? [e.content] : e.content).flatMap((e) => typeof e == `string` || e.type !== `tool-result` || !t.has(e.toolCallId) || e.output.type === `execution-denied` ? [] : [formatToolOutput(e.output.value)]));
}
function resolveExactFixtureReply(e) {
	let t = matchExactValue(/\breply\s+with\s+the\s+exact\s+string\s+(`([^`]+)`|"([^"]+)"|'([^']+)'|([^\s.]+))\s+and\s+nothing\s+else\b/iu, e);
	if (t !== null) return t;
	let n = e.split(/\r?\n/u);
	for (let e = 0; e < n.length; e += 1) {
		let t = n[e]?.trim() ?? ``;
		let r = /\breply\s+with\s+exactly(?:\s+the\s+following\s+text\s+and\s+nothing\s+else)?:\s*(.+)$/iu.exec(t);
		if (r?.[1]) return cleanExactValue(r[1]);
		if (/\breply\s+with\s+exactly\s+the\s+following\s+text\s+and\s+nothing\s+else:\s*$/iu.test(t) || /\breply\s+with\s+exactly:\s*$/iu.test(t)) {
			let t = n.slice(e + 1).map((e) => e.trim()).find((e) => e.length > 0);
			if (t !== void 0) return cleanExactValue(t);
		}
	}
	return matchExactValue(/\binclude\s+the\s+exact\s+token\s+(`([^`]+)`|"([^"]+)"|'([^']+)'|([^\s.]+))\s+verbatim\b/iu, e);
}
function matchExactValue(e, t) {
	let n = e.exec(t);
	return n === null ? null : cleanExactValue(n[2] ?? n[3] ?? n[4] ?? n[5] ?? n[1] ?? ``);
}
function cleanExactValue(e) {
	return e.trim();
}
function getToolInputPropertyNames(e) {
	return !isRecord$1(e) || !isRecord$1(e.properties) ? [] : Object.keys(e.properties);
}
function hasDeclaredInputProperties(e) {
	return isRecord$1(e) && isRecord$1(e.properties);
}
function createQuestionInput(e) {
	let t = parseOptionLabels(e);
	return {
		question: resolveQuestionPrompt(e),
		...t.length >= 2 && { options: t.map((e) => ({
			description: `Choose ${e}.`,
			label: e
		})) }
	};
}
function parseOptionLabels(e) {
	return [...e.matchAll(/\blabel\b\s*:?\s*"([^"]+)"/giu)].map((e) => e[1] ?? ``);
}
function resolveQuestionPrompt(e) {
	let t = /\b(?:set\s+)?question\s+to:\s*'([^']+)'/iu.exec(e) ?? /\b(?:set\s+)?question\s+to:\s*"([^"]+)"/iu.exec(e);
	return t?.[1] ? t[1].trim() : /\bask(?:\s+me)?\s+(?:to\s+)?(.+?)(?:\.|$)/iu.exec(e)?.[1]?.trim() || `Please choose an option.`;
}
function resolveShellCommand(e) {
	let t = /`([^`]+)`/u.exec(e);
	return t?.[1] ? t[1].trim() : (/\b(?:run|command)\s+["']([^"']+)["']/iu.exec(e) ?? /\bcommand\s+(.+?)(?:\.|$)/iu.exec(e))?.[1]?.trim() || `pwd`;
}
function resolveLookupTopic(e) {
	return /\btopic\s+['"]?([A-Za-z0-9_.-]+)['"]?/u.exec(e)?.[1] ?? `demo`;
}
function normalizeText$1(e) {
	return e.toLowerCase().replace(/[^a-z0-9]+/gu, ` `).trim();
}
function isRecord$1(e) {
	return typeof e == `object` && !!e && !Array.isArray(e);
}
const authoredRuntimeModelMocks = /* @__PURE__ */ new Map();
const bootstrapWeatherPayloadSchema = Fc.object({
	city: Fc.string(),
	condition: Fc.string(),
	summary: Fc.string(),
	temperatureF: Fc.number().finite()
}).strict();
function shouldMockAuthoredRuntimeModels() {
	return process.env.NODE_ENV === `test` || process.env.EVE_MOCK_AUTHORED_MODELS === `1`;
}
function createMockAuthoredRuntimeModel(e) {
	let t = authoredRuntimeModelMocks.get(e.id);
	if (t !== void 0) return t;
	let n = new MockLanguageModelV3({
		modelId: e.id,
		provider: `eve-runtime-mock`,
		doGenerate: async (t) => createMockModelResult(t, e.id),
		doStream: async (t) => createBootstrapStreamResult(createMockModelResult(t, e.id))
	});
	return authoredRuntimeModelMocks.set(e.id, n), n;
}
function createMockModelResult(e, t) {
	let n = getLastAuthoredToolResult(e.prompt);
	if (n !== null) {
		let r = createFollowUpToolCallResult({
			modelId: t,
			options: e,
			result: n
		});
		if (r !== null) return r;
	} else {
		let n = createParallelAuthoredToolCallsResult(e, t) ?? createSubagentDelegationResult(e, t) ?? createSkillLoadResult(e.prompt, t) ?? createAuthoredToolCallResult(e, t);
		if (n !== null) return n;
	}
	let r = createFinalOutputResult(e, t);
	if (r !== null) return r;
	let i = n === null ? createAssistantMessage(e.prompt) : formatToolResultReply(n, e.prompt);
	return createBootstrapGenerateResult({
		inputTokens: estimateTokenCount(getPromptText(e.prompt)),
		modelId: t,
		outputTokens: estimateTokenCount(i),
		text: i
	});
}
function createFinalOutputResult(e, t) {
	let n = getAvailableTools(e).find((e) => e.name === "eve__reply");
	if (n === void 0) return null;
	let r = createJsonSchemaSample(n.inputSchema);
	return createToolCallGenerateResult({
		input: r,
		inputTokens: estimateTokenCount(getPromptText(e.prompt)),
		modelId: t,
		outputTokens: estimateTokenCount(JSON.stringify(r)),
		toolCallId: createToolCallId("eve__reply"),
		toolName: "eve__reply"
	});
}
function resolveMockAuthoredRuntimeModel(e) {
	return !shouldMockAuthoredRuntimeModels() || e.id === "eve-bootstrap-model" ? null : createMockAuthoredRuntimeModel(e);
}
function createSkillLoadResult(e, t) {
	let n = getLastUserPromptText(e);
	if (n === null || getActivatedSkillIds(e).length > 0) return null;
	let r = findRelevantSkill(getAvailableSkills(e), n);
	return r === null ? null : createToolCallGenerateResult({
		input: { name: r.name },
		inputTokens: estimateTokenCount(getPromptText(e)),
		modelId: t,
		outputTokens: estimateTokenCount(r.name),
		toolCallId: `call_execute_skill`,
		toolName: "eve__skill"
	});
}
const SUBAGENT_DELEGATION_DIRECTIVE = /\bdelegate\s+to\s+a\s+subagent\s*:\s*(.+)$/iu;
const PARALLEL_AUTHORED_TOOLS_DIRECTIVE = /^call tools in parallel:\s*(.+)$/imu;
function createParallelAuthoredToolCallsResult(e, t) {
	let n = getLastUserPromptText(e.prompt);
	if (n === null) return null;
	let r = PARALLEL_AUTHORED_TOOLS_DIRECTIVE.exec(n)?.[1]?.split(`,`).map((e) => e.trim()).filter(Boolean);
	if (r === void 0 || r.length < 2 || new Set(r).size !== r.length) return null;
	let i = new Map(getAvailableTools(e).map((e) => [e.name, e]));
	let a = [];
	for (let e of r) {
		let t = i.get(e);
		if (t === void 0) return null;
		a.push(t);
	}
	let o = resolveWeatherCity(n);
	return createToolCallsGenerateResult({
		calls: a.map((e) => ({
			input: createMockAuthoredToolInput(e, n, o),
			toolCallId: createToolCallId(e.name),
			toolName: e.name
		})),
		inputTokens: estimateTokenCount(getPromptText(e.prompt)),
		modelId: t,
		outputTokens: estimateTokenCount(n)
	});
}
function createSubagentDelegationResult(e, t) {
	let n = getLastUserPromptText(e.prompt);
	if (n === null) return null;
	let r = SUBAGENT_DELEGATION_DIRECTIVE.exec(n);
	if (r?.[1] === void 0) return null;
	let i = `agent`;
	if (getAvailableTools(e).find((e) => e.name === i) === void 0) return null;
	let a = r[1].trim();
	return createToolCallGenerateResult({
		input: { message: a },
		inputTokens: estimateTokenCount(getPromptText(e.prompt)),
		modelId: t,
		outputTokens: estimateTokenCount(a),
		toolCallId: createToolCallId(i),
		toolName: i
	});
}
function createAuthoredToolCallResult(e, t) {
	let n = getLastUserPromptText(e.prompt);
	if (n === null) return null;
	let r = findRelevantTool(getAvailableTools(e), n);
	if (r === null) return null;
	let a = createMockAuthoredToolInput(r, n, resolveWeatherCity(n));
	return createToolCallGenerateResult({
		input: a,
		inputTokens: estimateTokenCount(getPromptText(e.prompt)),
		modelId: t,
		outputTokens: estimateTokenCount(Object.values(a).join(` `)),
		toolCallId: createToolCallId(r.name),
		toolName: r.name
	});
}
function createFollowUpToolCallResult(e) {
	let t = findNextExplicitToolAfterResult({
		previousToolName: e.result.toolName,
		prompt: e.options.prompt,
		tools: getAvailableTools(e.options)
	});
	if (t === null) return null;
	let n = createFollowUpToolInput(e.result.output);
	return n === null ? null : createToolCallGenerateResult({
		input: n,
		inputTokens: estimateTokenCount(getPromptText(e.options.prompt)),
		modelId: e.modelId,
		outputTokens: estimateTokenCount(Object.values(n).join(` `)),
		toolCallId: createToolCallId(t.name),
		toolName: t.name
	});
}
const LIST_ATTACHMENTS_DIRECTIVE = /\blist the attachments\b/iu;
function createAssistantMessage(e) {
	let t = getLastUserPromptText(e) ?? `Hello from eve`;
	if (LIST_ATTACHMENTS_DIRECTIVE.test(t)) return `Attachments: ${JSON.stringify(listPromptAttachments(e))}`;
	let n = getSystemPromptLabels(e);
	let r = resolveSystemProbe(e);
	let i = resolveMockFixtureToken(e);
	return i === null ? n.length > 0 ? r === null ? `Bootstrap reply [${n.join(`, `)}]: ${t}` : `Bootstrap reply [${n.join(`, `)}; probe=${r}]: ${t}` : r === null ? `Bootstrap reply: ${t}` : `Bootstrap reply [probe=${r}]: ${t}` : i;
}
function formatToolResultReply(e, t) {
	if (e.isError) return `Local weather tool failed: ${formatToolOutput(e.output)}`;
	if (isWeatherPayload(e.output)) return `Used local weather tool for ${e.output.city}: ${e.output.condition}, ${e.output.temperatureF}F. ${e.output.summary}`;
	let n = getLastUserPromptText(t) ?? `Hello from eve`;
	return `Used ${e.toolName} for "${n}": ${formatToolOutput(e.output)}`;
}
function createToolCallGenerateResult(e) {
	return createToolCallsGenerateResult({
		calls: [{
			input: e.input,
			toolCallId: e.toolCallId,
			toolName: e.toolName
		}],
		inputTokens: e.inputTokens,
		modelId: e.modelId,
		outputTokens: e.outputTokens
	});
}
function createToolCallsGenerateResult(e) {
	return {
		content: e.calls.map((e) => ({
			input: JSON.stringify(e.input),
			toolCallId: e.toolCallId,
			toolName: e.toolName,
			type: `tool-call`
		})),
		finishReason: {
			raw: void 0,
			unified: `tool-calls`
		},
		response: {
			id: `bootstrap-response`,
			modelId: e.modelId,
			timestamp: /* @__PURE__ */ new Date(`2026-03-16T00:00:00.000Z`)
		},
		usage: {
			inputTokens: {
				cacheRead: 0,
				cacheWrite: 0,
				noCache: e.inputTokens,
				total: e.inputTokens
			},
			outputTokens: {
				reasoning: 0,
				text: e.outputTokens,
				total: e.outputTokens
			}
		},
		warnings: []
	};
}
function getAvailableTools(e) {
	return (e.tools ?? []).flatMap((e) => e.type === `function` ? [{
		description: e.description,
		inputSchema: `inputSchema` in e ? e.inputSchema : void 0,
		name: e.name,
		outputSchema: `outputSchema` in e ? e.outputSchema : void 0
	}] : []);
}
function getLastAuthoredToolResult(e) {
	let t = getSkillLoads(e);
	for (let n of [...e].reverse()) {
		if (n.role === `user`) {
			let e = getPromptContentText(n.content).trim();
			let t = readTaskResults(e).at(-1);
			if (t !== void 0) {
				let { body: e, taskId: n, tool: r } = t;
				return {
					isError: t.status === `failed`,
					output: e,
					toolCallId: n,
					toolName: r
				};
			}
			if (isFrameworkAnnouncementText(e)) continue;
			return null;
		}
		if (n.role === `tool` || n.role === `assistant`) {
			for (let e of [...n.content].reverse()) if (typeof e != `string` && e.type === `tool-result` && !t.has(e.toolCallId)) return {
				isError: e.output.type === `error-json` || e.output.type === `error-text` || e.output.type === `execution-denied`,
				output: e.output.type === `execution-denied` ? {
					reason: e.output.reason ?? null,
					type: e.output.type
				} : e.output.value,
				toolCallId: e.toolCallId,
				toolName: e.toolName
			};
		}
	}
	return null;
}
function findNextExplicitToolAfterResult(e) {
	let t = getLastUserPromptText(e.prompt);
	if (t === null) return null;
	let n = normalizeText(t);
	let r = n.indexOf(normalizeText(e.previousToolName));
	return r < 0 ? null : e.tools.filter((t) => t.name !== e.previousToolName).flatMap((e) => {
		let t = n.indexOf(normalizeText(e.name), r + 1);
		return t < 0 ? [] : [{
			index: t,
			tool: e
		}];
	}).sort((e, t) => e.index - t.index)[0]?.tool ?? null;
}
function createFollowUpToolInput(e) {
	return isRecord(e) && typeof e.stepKey == `string` ? { stepKey: e.stepKey } : null;
}
function getSystemPromptLabels(e) {
	let t = e.filter((e) => e.role === `system`);
	if (t.length === 0) return [];
	let n = t.flatMap((e) => {
		let t = getPromptContentText(e.content);
		if (t.startsWith(`Available skills
`)) return [];
		let n = t.split(`
`).map((e) => e.trim()).filter((e) => e.length > 0);
		let r = [];
		for (let e of n) {
			if (e === "You are the eve bootstrap agent. Be concise, stay grounded in the current conversation, and do not assume tools are available unless the runtime provides them." || e === `Available skills`) continue;
			let t = /^System \((.+)\)$/.exec(e);
			if (t?.[1]) {
				r.push(t[1]);
				continue;
			}
			let n = /^Skill \((.+)\)$/.exec(e);
			n?.[1] && r.push(n[1]);
		}
		if (r.length > 0) return r;
		let i = n.find((e) => e !== "You are the eve bootstrap agent. Be concise, stay grounded in the current conversation, and do not assume tools are available unless the runtime provides them." && e !== `Available skills`);
		return i === void 0 ? [] : [i];
	});
	return [...new Set(n)];
}
function findRelevantTool(e, t) {
	let n = normalizeText(t);
	let r = e.find((e) => e.name !== `agent` && n.includes(normalizeText(e.name)));
	return r === void 0 ? /\b(forecast|temperature|weather|wind|rain|snow)\b/u.test(n) ? e.find((e) => /\b(forecast|temperature|weather|wind|rain|snow)\b/u.test(normalizeText(`${e.name} ${e.description ?? ``}`))) ?? null : null : r;
}
function normalizeText(e) {
	return e.toLowerCase().replace(/[^a-z0-9]+/gu, ` `).trim();
}
function createToolCallId(e) {
	return `call_${e.toLowerCase().replace(/[^a-z0-9]+/gu, `_`).replace(/^_+|_+$/gu, ``) || `tool`}`;
}
function resolveSystemProbe(e) {
	let t = e.filter((e) => e.role === `system`).map((e) => getPromptContentText(e.content)).join(`
`);
	return /hmr-probe:\s*([^\n]+)/iu.exec(t)?.[1]?.trim() || null;
}
function isWeatherPayload(e) {
	return Fc.validate(bootstrapWeatherPayloadSchema, e);
}
function isRecord(e) {
	return typeof e == `object` && !!e && !Array.isArray(e);
}
const ATTACHMENT_NOTE = /^Attachment\b/u;
function listPromptAttachments(e) {
	return e.flatMap((e) => e.role !== `user` || typeof e.content == `string` ? [] : e.content.flatMap((e) => {
		if (typeof e == `string`) return [];
		if (e.type === `text`) return ATTACHMENT_NOTE.test(e.text) ? [{ note: e.text.replaceAll(`"`, `'`) }] : [];
		if (e.type !== `file`) return [];
		let t = e.filename?.split(`/`).at(-1) ?? null;
		let n = fileData(e.data);
		if (n instanceof URL) return [{
			mediaType: e.mediaType,
			name: t,
			url: n.href
		}];
		if (n === void 0) return [{
			mediaType: e.mediaType,
			name: t
		}];
		let r = typeof n == `string` ? Buffer.from(n, `base64`) : Buffer.from(n);
		return [{
			bytes: r.length,
			mediaType: e.mediaType,
			name: t,
			sha256: createHash(`sha256`).update(r).digest(`hex`).slice(0, 16)
		}];
	}));
}
function fileData(e) {
	if (typeof e == `string` || e instanceof Uint8Array || e instanceof URL) return e;
	if (typeof e != `object` || !e) return;
	let t = e;
	if (t.type === `url` && t.url instanceof URL) return t.url;
	if (t.type === `data`) return fileData(t.data);
}
var InvalidRuntimeModelSelectionError = class extends Error {
	constructor(e, t) {
		super(e, t), this.name = `InvalidRuntimeModelSelectionError`;
	}
};
const liveRuntimeModels = eveGlobal(`eve.runtime.live-models`, () => /* @__PURE__ */ new Map());
new FinalizationRegistry((e) => {
	for (let t of e) liveRuntimeModels.delete(t);
});
function registerLiveRuntimeModel(e) {
	let t = `live-model:${randomUUID()}`;
	return liveRuntimeModels.set(t, e), t;
}
async function resolveRuntimeModelReference(e, t) {
	if (e.liveModelId !== void 0) {
		let t = liveRuntimeModels.get(e.liveModelId);
		if (t === void 0) throw Error(`Live runtime model "${e.id}" (${e.liveModelId}) is no longer registered in this process.`);
		return isDefinedModel(t) ? t : toAiSdkLanguageModel(t);
	}
	let n = resolveBootstrapRuntimeModel(e);
	if (n !== null) return n;
	let r = resolveMockAuthoredRuntimeModel(e);
	if (r !== null) return r;
	if (isSourceBackedRuntimeModelReference(e)) return await loadSourceBackedRuntimeModelReference(e, t);
	if (e.credentialed === !0) throw Error(`The dynamic model function failed, and the "${e.id}" model needs it to run on the caller's credential.`);
	return localGatewayModel(e.id) ?? e.id;
}
async function loadSourceBackedRuntimeModelReference(e, t) {
	if (t?.moduleMap === void 0) throw Error(`Expected a compiled module-map scope to resolve the authored runtime model "${e.id}".`);
	let n = await loadResolvedModuleExport({
		definition: e.source,
		kindLabel: `runtime model "${e.id}"`,
		moduleMap: t.moduleMap,
		nodeId: e.sourceNodeId ?? t.nodeId
	});
	if (e.sourceModelOption !== void 0) return agentToolOptionModel(n, e.sourceModelOption, e.source);
	let r = normalizeAgentDefinition(n, `Expected the authored agent config export "${e.source.exportName ?? `default`}" from "${e.source.logicalPath}" to match the public eve shape.`);
	let i = e.sourceField === `compaction.model` ? r.compaction?.model : r.model;
	if (i === void 0) throw Error(`Expected the authored agent config export "${e.source.exportName ?? `default`}" from "${e.source.logicalPath}" to provide a runtime model at "${e.sourceField ?? `model`}".`);
	if (isDynamicModelDefinition(i)) throw Error(`Expected the authored agent config export "${e.source.exportName ?? `default`}" from "${e.source.logicalPath}" to provide a static runtime model.`);
	return isDefinedModel(i) ? i : toAiSdkLanguageModel(i);
}
function agentToolOptionModel(e, t, n) {
	let r = readAgentToolModels(e)?.get(t);
	if (r === void 0) throw Error(`The model option "${t}" this session chose is no longer one of the agent({ models }) options in "${n.logicalPath}".`);
	let i = selectionModel(r.selection);
	if (typeof i == `string`) throw Error(`Expected the agent({ models }) option "${t}" in "${n.logicalPath}" to hold a provider model.`);
	return isDefinedModel(i) ? i : toAiSdkLanguageModel(i);
}
function isSourceBackedRuntimeModelReference(e) {
	return e.source !== void 0;
}
async function loadDynamicRuntimeModelDefinition(e) {
	if (e.dynamicModel.definition !== void 0) return e.dynamicModel.definition;
	if (e.scope?.moduleMap === void 0) throw Error(`Expected a compiled module-map scope to resolve dynamic runtime model "${e.dynamicModel.logicalPath}".`);
	let n = normalizeAgentDefinition(await loadResolvedModuleExport({
		definition: e.dynamicModel,
		kindLabel: `dynamic runtime model`,
		moduleMap: e.scope.moduleMap,
		nodeId: e.scope.nodeId
	}), `Expected the authored agent config export "${e.dynamicModel.exportName ?? `default`}" from "${e.dynamicModel.logicalPath}" to match the public eve shape.`).model;
	if (!isDynamicModelDefinition(n)) throw Error(`Expected the authored agent config export "${e.dynamicModel.exportName ?? `default`}" from "${e.dynamicModel.logicalPath}" to provide a dynamic model definition.`);
	return n;
}
async function resolveRuntimeModelSelection(e) {
	if (e.selection === null || e.selection === void 0) throw new InvalidRuntimeModelSelectionError(`The dynamic model returned no model. Return a model ID, a provider model, or { model, reasoning?, modelContextWindowTokens?, modelOptions? }.`);
	let t;
	let n;
	let r;
	try {
		t = normalizeDynamicModelSelection(e.selection), validateDynamicModelSelection(t), n = t.modelOptions?.providerOptions === void 0 ? void 0 : parseProviderOptionsRecord(t.modelOptions.providerOptions), r = t.modelOptions?.promptCache === void 0 ? void 0 : normalizeAgentPromptCache(t.modelOptions.promptCache, `Dynamic model resolver returned an invalid selection.`);
	} catch (e) {
		throw invalidSelectionError(e);
	}
	let i = t.model;
	if (typeof i == `string`) {
		let a = formatLanguageModelGatewayId(i);
		if (r !== void 0 && !isAnthropicGatewayId(a)) throw gatewayPromptCacheError(a);
		let o = t.modelContextWindowTokens === void 0 ? await lookupModelMetadata(e.modelMetadata, a, (e) => lookupCatalogModelBySlug(e, a)) : void 0;
		return { reference: {
			id: a,
			contextWindowTokens: t.modelContextWindowTokens ?? o.contextWindowTokens,
			maxOutputTokens: o?.maxOutputTokens,
			promptCache: r,
			providerOptions: n,
			reasoning: t.reasoning
		} };
	}
	if (isDefinedModel(i) || validateRuntimeLanguageModel(i), e.durability === `durable`) throw new InvalidRuntimeModelSelectionError(`Dynamic model selection returned a model object, but durable model selections must be serializable. Return a model id string.`);
	if (isDefinedModel(i)) {
		let a = t.modelContextWindowTokens ?? (await lookupModelMetadata(e.modelMetadata, i.id, (e) => lookupCatalogModelBySlug(e, i.id))).contextWindowTokens;
		return {
			model: i,
			reference: {
				id: i.id,
				contextWindowTokens: a,
				credentialed: !0,
				promptCache: r,
				providerOptions: n,
				reasoning: t.reasoning
			}
		};
	}
	let a = formatLanguageModelGatewayId(i);
	let o = i.provider.split(`.`)[0] === `gateway`;
	if (r !== void 0 && o && !isAnthropicGatewayId(i.modelId)) throw gatewayPromptCacheError(a);
	let s = o ? i.modelId : a;
	let c = t.modelContextWindowTokens;
	let l;
	if (c === void 0) {
		let t = await lookupModelMetadata(e.modelMetadata, s, (e) => o ? lookupCatalogModelBySlug(e, i.modelId) : lookupCatalogModelByProviderModelId(e, i.provider, i.modelId));
		o || (s = t.slug), c = t.contextWindowTokens, l = t.maxOutputTokens;
	}
	return {
		model: i,
		reference: {
			id: s,
			contextWindowTokens: c,
			maxOutputTokens: l,
			promptCache: r,
			providerOptions: n,
			reasoning: t.reasoning
		}
	};
}
function invalidSelectionError(e) {
	return e instanceof InvalidRuntimeModelSelectionError ? e : new InvalidRuntimeModelSelectionError(e instanceof Error ? e.message : String(e), { cause: e });
}
function isAnthropicGatewayId(e) {
	return e.split(`/`)[0] === `anthropic`;
}
function gatewayPromptCacheError(e) {
	return new InvalidRuntimeModelSelectionError(`Dynamic model resolver returned modelOptions.promptCache for "${e}", which routes through AI Gateway. promptCache applies to Anthropic models and to models eve calls directly; Gateway manages its own prompt caching for other models through providerOptions.gateway.caching.`);
}
async function lookupModelMetadata(e, t, n) {
	let r = await e();
	let i = n(r);
	if (i !== null) return i;
	throw new InvalidRuntimeModelSelectionError(r.fetchedAt === null ? `Cannot select model "${t}" because this build couldn't read the AI Gateway model catalog, so it has no context window for the model. Return modelContextWindowTokens with this selection, or rebuild with network access to ai-gateway.vercel.sh.` : `Cannot select model "${t}" because the AI Gateway model catalog this build read at ${r.fetchedAt} has no context window for it. Return modelContextWindowTokens with this selection for an unlisted or custom model, or rebuild to pick up a newly published one.`);
}
const DYNAMIC_MODEL_SELECTION_KEYS = /* @__PURE__ */ new Set([
	`model`,
	`modelContextWindowTokens`,
	`modelOptions`,
	`reasoning`
]);
function validateDynamicModelSelection(e) {
	let t = Object.keys(e).filter((e) => !DYNAMIC_MODEL_SELECTION_KEYS.has(e));
	if (t.length > 0) throw Error(`A dynamic model returns only runtime settings: model, reasoning, modelContextWindowTokens, and modelOptions. It returned ${t.map((e) => `"${e}"`).join(`, `)}, which can't vary per session; declare ${t.length === 1 ? `it` : `them`} on defineAgent() instead.`);
	if (e.reasoning !== void 0 && !isAgentReasoningDefinition(e.reasoning)) throw Error(`Dynamic model resolver returned an invalid reasoning effort. Expected provider-default, none, minimal, low, medium, high, or xhigh.`);
	let n = e.modelContextWindowTokens;
	if (n !== void 0 && (!Number.isInteger(n) || n <= 0)) throw Error(`Dynamic model resolver returned an invalid modelContextWindowTokens value. Expected a positive integer.`);
	if (typeof e.model == `string` && e.model.trim() === ``) throw Error(`Dynamic model resolver returned an empty model id.`);
}
function normalizeDynamicModelSelection(e) {
	return isModelSelectionDefinition(e) ? e : { model: e };
}
function isModelSelectionDefinition(e) {
	return typeof e == `object` && !!e && `model` in e && !isRuntimeLanguageModel(e);
}
function validateRuntimeLanguageModel(e) {
	if (!isRuntimeLanguageModel(e)) throw new InvalidRuntimeModelSelectionError(`Dynamic model resolver returned an invalid model. Return an AI Gateway model id string, an AI SDK language model, a defineModel value, or { model, modelContextWindowTokens?, modelOptions? }.`);
}
function parseProviderOptionsRecord(e) {
	if (e === void 0) return;
	let t = {};
	for (let [n, r] of Object.entries(e)) t[n] = parseJsonObject(r);
	return t;
}
const KNOWN_TOP_LEVEL_KEYS = [
	`approval`,
	`auth`,
	`description`,
	`forwardPrincipal`,
	`experimental`,
	`headers`,
	`instanceKey`,
	`protocolVersionDiscovery`,
	`toolCall`,
	`tools`,
	`url`
];
const KNOWN_OPENAPI_TOP_LEVEL_KEYS = [
	`approval`,
	`auth`,
	`baseUrl`,
	`description`,
	`headers`,
	`instanceKey`,
	`operations`,
	`spec`,
	`toolCall`
];
const KNOWN_AUTHORIZATION_KEYS = [
	`completeAuthorization`,
	`credentialOwner`,
	`displayName`,
	`evict`,
	`getToken`,
	`principalType`,
	`startAuthorization`,
	`vercelConnect`
];
const KNOWN_TOOL_CALL_KEYS = [`providedArguments`, `toModelOutput`];
function normalizeMcpClientConnectionDefinition(e, t) {
	let n = expectObjectRecord(e, t);
	expectOnlyKnownKeys(n, KNOWN_TOP_LEVEL_KEYS, t), validateUrl(n, t), validateDescription(n, t), validateInstanceKey(n, t);
	let r = normalizeAuthorization(n, t);
	let i = normalizeHeaders(n, t);
	let a = normalizeConnectionToolCall(n, t);
	let o = normalizeToolFilter(n, t);
	if (r !== void 0 && i !== void 0 && typeof i != `function` && Object.keys(i).some((e) => e.toLowerCase() === `authorization`)) throw Error(`${t} "headers" must not include an "Authorization" key when "auth" is also provided.`);
	let s = {
		description: n.description,
		url: n.url
	};
	let c = n.experimental === void 0 ? void 0 : expectObjectRecord(n.experimental, `${t} experimental must be an object.`);
	if (c !== void 0 && expectOnlyKnownKeys(c, [`events`], t), c?.events !== void 0) {
		let e = expectObjectRecord(c.events, `${t} experimental.events must be an object.`);
		if (expectOnlyKnownKeys(e, [
			`onEvent`,
			`onGap`,
			`onTerminated`
		], t), typeof e.onEvent != `function` || e.onGap !== void 0 && typeof e.onGap != `function` || e.onTerminated !== void 0 && typeof e.onTerminated != `function`) throw Error(`${t} experimental.events requires onEvent; onGap and onTerminated must be functions when provided.`);
		if (r === void 0 || typeof r == `function` || r.vercelConnect?.experimental_events === void 0) throw Error(`${t} experimental.events requires a static Connect auth provider with the events bridge.`);
		s.experimental = { events: {
			onEvent: e.onEvent,
			onGap: e.onGap,
			onTerminated: e.onTerminated
		} };
	}
	if (n.protocolVersionDiscovery !== void 0) {
		if (typeof n.protocolVersionDiscovery != `boolean`) throw Error(`${t} "protocolVersionDiscovery" must be a boolean.`);
		s.protocolVersionDiscovery = n.protocolVersionDiscovery;
	}
	if (n.forwardPrincipal !== void 0) {
		if (typeof n.forwardPrincipal != `boolean`) throw Error(`${t} "forwardPrincipal" must be a boolean.`);
		s.forwardPrincipal = n.forwardPrincipal;
	}
	return n.instanceKey !== void 0 && (s.instanceKey = n.instanceKey), r !== void 0 && (s.auth = r), i !== void 0 && (s.headers = i), a !== void 0 && (s.toolCall = a), o !== void 0 && (s.tools = o), n.approval !== void 0 && (s.approval = normalizeApproval(n.approval, t)), s;
}
function normalizeConnectionToolCall(e, t) {
	if (e.toolCall === void 0) return;
	let n = expectObjectRecord(e.toolCall, `${t} The "toolCall" field must be a plain object.`);
	expectOnlyKnownKeys(n, KNOWN_TOOL_CALL_KEYS, `${t} The "toolCall" field`);
	let r = {};
	if (n.providedArguments !== void 0 && (r.providedArguments = normalizeProvidedArguments(n.providedArguments, t)), n.toModelOutput !== void 0) {
		if (typeof n.toModelOutput != `function`) throw Error(`${t} The "toolCall.toModelOutput" field must be a function.`);
		r.toModelOutput = n.toModelOutput;
	}
	return r;
}
function normalizeProvidedArguments(e, t) {
	let n = expectObjectRecord(e, `${t} The "toolCall.providedArguments" field must be a plain object.`);
	for (let [e, r] of Object.entries(n)) if (typeof r != `function` && !(typeof r == `object` && r && typeof r.then == `function`)) try {
		parseJsonValue(r);
	} catch {
		throw Error(`${t} The "toolCall.providedArguments.${e}" value must be JSON-serializable, a Promise, or a function.`);
	}
	return n;
}
function normalizeOpenApiConnectionDefinition(e, t) {
	let n = expectObjectRecord(e, t);
	expectOnlyKnownKeys(n, KNOWN_OPENAPI_TOP_LEVEL_KEYS, t), validateSpec(n, t), validateBaseUrl(n, t), validateDescription(n, t), validateInstanceKey(n, t);
	let r = normalizeAuthorization(n, t);
	let i = normalizeHeaders(n, t);
	let a = normalizeFilterField(n, `operations`, t);
	let o = normalizeConnectionToolCall(n, t);
	if (r !== void 0 && i !== void 0 && typeof i != `function` && Object.keys(i).some((e) => e.toLowerCase() === `authorization`)) throw Error(`${t} "headers" must not include an "Authorization" key when "auth" is also provided.`);
	let s = {
		description: n.description,
		spec: n.spec
	};
	return n.baseUrl !== void 0 && (s.baseUrl = n.baseUrl), n.instanceKey !== void 0 && (s.instanceKey = n.instanceKey), r !== void 0 && (s.auth = r), i !== void 0 && (s.headers = i), o !== void 0 && (s.toolCall = o), a !== void 0 && (s.operations = a), n.approval !== void 0 && (s.approval = normalizeApproval(n.approval, t)), s;
}
function validateSpec(e, t) {
	let n = e.spec;
	if (typeof n == `string`) {
		if (!URL.canParse(n)) throw Error(`${t} The "spec" field must be a valid URL when provided as a string.`);
		let e = new URL(n);
		if (e.protocol !== `https:` && e.protocol !== `http:`) throw Error(`${t} The "spec" URL must use the http or https protocol, got "${e.protocol}".`);
	} else if (typeof n != `object` || !n || Array.isArray(n)) throw Error(`${t} The "spec" field must be a URL string or an inline OpenAPI document object.`);
}
function validateBaseUrl(e, t) {
	if (e.baseUrl === void 0) return;
	if (typeof e.baseUrl != `string` || !URL.canParse(e.baseUrl)) throw Error(`${t} The "baseUrl" field must be a valid URL when provided.`);
	let n = new URL(e.baseUrl);
	if (n.protocol !== `https:` && n.protocol !== `http:`) throw Error(`${t} The "baseUrl" field must use the http or https protocol, got "${n.protocol}".`);
}
function validateUrl(e, t) {
	if (typeof e.url != `string` || !URL.canParse(e.url)) throw Error(`${t} The "url" field must be a valid URL.`);
	let n = new URL(e.url);
	if (n.protocol !== `https:` && n.protocol !== `http:`) throw Error(`${t} The "url" field must use the http or https protocol, got "${n.protocol}".`);
}
function validateDescription(e, t) {
	if (typeof e.description != `string` || e.description.length === 0) throw Error(`${t} The "description" field must be a non-empty string.`);
}
function validateInstanceKey(e, t) {
	if (e.instanceKey !== void 0 && (typeof e.instanceKey != `string` || e.instanceKey.length === 0)) throw Error(`${t} The "instanceKey" field must be a non-empty string.`);
}
function normalizeAuthorization(e, t) {
	if (e.auth === void 0) return;
	if (typeof e.auth == `function`) return e.auth;
	let n = expectObjectRecord(e.auth, `${t} The "auth" field must be an object with a "getToken" method or a function.`);
	return expectOnlyKnownKeys(n, KNOWN_AUTHORIZATION_KEYS, `${t} The "auth" field`), normalizeAuthorizationSpec(n, t);
}
function normalizeHeaders(e, t) {
	if (e.headers === void 0) return;
	if (typeof e.headers == `function`) return e.headers;
	if (typeof e.headers != `object` || e.headers === null || Array.isArray(e.headers)) throw Error(`${t} The "headers" field must be a plain object or a function.`);
	let n = e.headers;
	for (let [e, r] of Object.entries(n)) {
		let n = typeof r;
		if (n !== `string` && n !== `function` && n !== `object` || n === `object` && (r === null || typeof r.then != `function`)) throw Error(`${t} The "headers.${e}" value must be a string, Promise, or function.`);
	}
	return n;
}
function normalizeToolFilter(e, t) {
	return normalizeFilterField(e, `tools`, t);
}
function normalizeFilterField(e, t, n) {
	let r = e[t];
	if (r === void 0) return;
	if (typeof r != `object` || !r || Array.isArray(r)) throw Error(`${n} The "${t}" field must specify either "allow" or "block".`);
	let i = r;
	let a = `allow` in i;
	let o = `block` in i;
	if (a && o) throw Error(`${n} The "${t}" field must specify either "allow" or "block", not both.`);
	if (!a && !o) throw Error(`${n} The "${t}" field must specify either "allow" or "block".`);
	return a ? (validateStringArray(i.allow, `${n} The "${t}.allow"`), { allow: i.allow }) : (validateStringArray(i.block, `${n} The "${t}.block"`), { block: i.block });
}
function validateStringArray(e, t) {
	if (!Array.isArray(e)) throw Error(`${t} field must be an array of strings.`);
	for (let n = 0; n < e.length; n++) if (typeof e[n] != `string`) throw Error(`${t}[${n}] must be a string.`);
}
const PROTOCOL_KEY = Symbol.for(`eve.connection-protocol`);
function readStampedConnectionProtocol(e) {
	if (typeof e == `object` && e && PROTOCOL_KEY in e) return e[PROTOCOL_KEY];
}
function createConnectionInstanceId(e) {
	return `connection:${createHash(`sha256`).update(JSON.stringify([
		e.sourceId,
		e.connectionName,
		e.protocol,
		e.url,
		e.instanceKey ?? ``
	])).digest(`base64url`)}`;
}
function hydrateResolvedConnection(e, t) {
	registerDefinitionSource(t, {
		kind: `connection`,
		logicalPath: e.logicalPath,
		name: e.connectionName
	}, connectionDefinitionKey(e.url, e.description));
	let n;
	if (t.auth !== void 0) {
		if (typeof t.auth == `function`) n = t.auth;
		else try {
			n = normalizeAuthorizationSpec(t.auth, `Connection "${e.connectionName}" at "${e.logicalPath}":`);
		} catch (t) {
			throw new ResolveAgentError(toErrorMessage(t), {
				logicalPath: e.logicalPath,
				sourceId: e.sourceId
			});
		}
	}
	let r;
	let i;
	if (e.protocol === `mcp`) {
		if (t.protocolVersionDiscovery !== void 0) {
			if (typeof t.protocolVersionDiscovery != `boolean`) throw Error(`"protocolVersionDiscovery" must be a boolean.`);
			r = t.protocolVersionDiscovery;
		}
		if (t.forwardPrincipal !== void 0) {
			if (typeof t.forwardPrincipal != `boolean`) throw Error(`"forwardPrincipal" must be a boolean.`);
			i = t.forwardPrincipal;
		}
	}
	let a;
	if (e.experimental_events === !0) {
		let r = normalizeMcpClientConnectionDefinition(t, `Connection "${e.connectionName}":`).experimental?.events;
		let i = typeof n == `object` ? n : void 0;
		if (r === void 0 || i?.vercelConnect?.experimental_events === void 0) throw new ResolveAgentError(`Connection "${e.connectionName}": experimental.events requires a static Connect auth provider with the events bridge.`, {
			logicalPath: e.logicalPath,
			sourceId: e.sourceId
		});
		a = {
			authorization: i,
			backend: i.vercelConnect.experimental_events,
			callbacks: r,
			connector: i.vercelConnect.connector
		};
	}
	let o = e.protocol === `openapi` ? t.operations : t.tools;
	return omitUndefined({
		approval: t.approval === void 0 ? void 0 : normalizeApproval(t.approval, `"approval" must be a policy function or { request, response?, prompt? }.`),
		authorization: n,
		connectionName: e.connectionName,
		description: e.description,
		experimental_events: a,
		exportName: e.exportName,
		forwardPrincipal: i,
		headers: t.headers,
		instanceId: createConnectionInstanceId({
			connectionName: e.connectionName,
			instanceKey: typeof t.instanceKey == `string` ? t.instanceKey : void 0,
			protocol: e.protocol,
			sourceId: e.sourceId,
			url: e.url
		}),
		logicalPath: e.logicalPath,
		protocol: e.protocol,
		protocolVersionDiscovery: r,
		sourceId: e.sourceId,
		sourceKind: `module`,
		spec: e.protocol === `openapi` ? t.spec : void 0,
		toolCall: t.toolCall,
		tools: o,
		url: e.url
	});
}
async function resolveConnectionDefinition(e, t, n) {
	try {
		let r = await loadResolvedModuleExport({
			definition: e,
			kindLabel: `connection`,
			moduleMap: t,
			nodeId: n
		});
		return hydrateResolvedConnection(e, expectObjectRecord(r, `Expected the connection export "${e.exportName ?? `default`}" from "${e.logicalPath}" to return an object.`));
	} catch (t) {
		throw t instanceof ResolveAgentError ? t : new ResolveAgentError(`Failed to resolve connection "${e.connectionName}" from "${e.logicalPath}": ${toErrorMessage(t)}`, {
			logicalPath: e.logicalPath,
			sourceId: e.sourceId
		});
	}
}
function resolveDynamicConnectionValue(e, t) {
	let n = readStampedConnectionProtocol(e);
	let r = `Dynamic connection "${t.connectionName}" from "${t.logicalPath}" must be created by defineMcpClientConnection() or defineOpenAPIConnection().`;
	if (n === void 0) throw Error(r);
	if (registerDefinitionSource(e, {
		kind: `connection`,
		logicalPath: t.logicalPath,
		name: t.connectionName
	}), n === `openapi`) {
		let i = normalizeOpenApiConnectionDefinition(e, r);
		return assertAuthenticatedDynamicInstanceKey(i.auth, i.instanceKey, r), omitUndefined({
			approval: i.approval,
			authorization: i.auth,
			connectionName: t.connectionName,
			description: i.description,
			exportName: t.exportName,
			headers: i.headers,
			instanceId: createConnectionInstanceId({
				connectionName: t.connectionName,
				instanceKey: i.instanceKey,
				protocol: n,
				sourceId: t.sourceId,
				url: i.baseUrl ?? ``
			}),
			logicalPath: t.logicalPath,
			protocol: n,
			sourceId: t.sourceId,
			sourceKind: `module`,
			spec: i.spec,
			toolCall: i.toolCall,
			tools: i.operations,
			url: i.baseUrl ?? ``
		});
	}
	let i = normalizeMcpClientConnectionDefinition(e, r);
	if (i.experimental?.events !== void 0) throw Error(`${r} experimental_events requires a statically authored connection so eve can mount its receiver at build time.`);
	return assertAuthenticatedDynamicInstanceKey(i.auth, i.instanceKey, r), omitUndefined({
		approval: i.approval,
		authorization: i.auth,
		connectionName: t.connectionName,
		description: i.description,
		exportName: t.exportName,
		forwardPrincipal: i.forwardPrincipal,
		headers: i.headers,
		instanceId: createConnectionInstanceId({
			connectionName: t.connectionName,
			instanceKey: i.instanceKey,
			protocol: n,
			sourceId: t.sourceId,
			url: i.url
		}),
		logicalPath: t.logicalPath,
		protocol: n,
		protocolVersionDiscovery: i.protocolVersionDiscovery,
		sourceId: t.sourceId,
		sourceKind: `module`,
		toolCall: i.toolCall,
		tools: i.tools,
		url: i.url
	});
}
function omitUndefined(e) {
	return Object.fromEntries(Object.entries(e).filter(([, e]) => e !== void 0));
}
function assertAuthenticatedDynamicInstanceKey(e, t, n) {
	if (e !== void 0 && t === void 0) throw Error(`${n} Authenticated dynamic connections must set "instanceKey" so eve can isolate their cached schemas and auth state across principals.`);
}
function scheduleCollectionToolPrefix(e) {
	return `schedule__${e.replaceAll(`/`, `-`)}`;
}
function scheduleCollectionToolSlot(e) {
	return scheduleCollectionToolPrefix(e.namedScope?.definition ?? e.name);
}
const HOOK_CONTINUE_KEYS = {
	"*": !0,
	"call.input": !1,
	"call.progress": !1,
	"call.requested": !1,
	"call.settled": !1,
	"call.started": !1,
	"child.opened": !1,
	"content.completed": !1,
	"content.delta": !1,
	"context.settled": !1,
	"context.started": !1,
	"delivery.admitted": !1,
	"delivery.consumed": !1,
	"delivery.settled": !1,
	"interaction.opened": !1,
	"interaction.settled": !1,
	"model.requested": !1,
	"model.retried": !1,
	"model.settled": !1,
	"model.started": !1,
	"response.admitted": !1,
	"response.settled": !1,
	"response.submitted": !1,
	"session.ended": !1,
	"session.started": !1,
	"task.ended": !1,
	"task.started": !1,
	"turn.paused": !1,
	"turn.settled": !0,
	"turn.started": !1,
	"usage.recorded": !1
};
function defineHook(e) {
	return assertHookForm(e, `defineHook()`), e;
}
function assertHookForm(e, t) {
	if (typeof e != `object` || !e) throw Error(`${t} takes an object with events handlers.`);
	let { events: n, ...r } = e;
	let i = Object.keys(r).filter((e) => e !== `kind`);
	if (i.length > 0) throw Error(`${t} takes only events handlers; unknown key(s): ${i.join(`, `)}. A hook acts on a condition from a handler, such as "*", with ctx.cancel.`);
	if (typeof n != `object` || !n) throw Error(`${t} requires events: an object of handlers keyed by event type.`);
}
function normalizeHookHandlers(e, t) {
	let n = `the hook export "${t.exportName ?? `default`}" from "${t.logicalPath}"`;
	let r = expectObjectRecord(e, `Expected ${n} to return an object.`);
	assertHookForm(r, `The hook export "${t.exportName ?? `default`}" from "${t.logicalPath}"`);
	let i = r.events === void 0 ? {} : expectObjectRecord(r.events, `Expected ${n} to expose \`events\` as an object.`);
	let a = {};
	for (let [e, r] of Object.entries(i)) {
		if (r === void 0) continue;
		let i = removedEventKeyMessage(e);
		if (i !== void 0) throw Error(`Hook "${t.logicalPath}" handles ${i}`);
		a[e] = expectFunction(r, `Expected ${n} to provide a function for "events.${e}".`);
	}
	return a;
}
const MEMORY_DEFINITION_BRAND = Symbol.for(`eve:memory-definition`);
function isMemoryDefinition(e) {
	return typeof e == `object` && !!e && Reflect.get(e, MEMORY_DEFINITION_BRAND) === !0;
}
function memoryMismatch(e) {
	return `Expected the memory export "${e.exportName ?? `default`}" from "${e.logicalPath}" to be created with defineMemory().`;
}
function normalizeMemoryDefinition(e, t) {
	if (!isMemoryDefinition(e)) throw Error(t);
	let n = expectObjectRecord(e, t);
	if (expectOnlyKnownKeys(n, [
		`description`,
		`namespace`,
		`provider`,
		`scope`,
		`supersede`
	], t), n.description !== void 0 && (typeof n.description != `string` || n.description.trim().length === 0)) throw Error(`${t} "description" must be a non-empty string when provided.`);
	if (n.namespace !== void 0 && n.namespace !== null && typeof n.namespace != `string` && typeof n.namespace != `function`) throw Error(`${t} "namespace" must be a string, null, or resolver.`);
	if (n.scope !== null && typeof n.scope != `string` && typeof n.scope != `function`) throw Error(`${t} "scope" must be a string, null, or resolver.`);
	if (n.supersede !== void 0 && n.supersede !== `hide` && n.supersede !== `append`) throw Error(`${t} "supersede" must be "hide" or "append".`);
	let r = expectObjectRecord(n.provider, `${t} "provider" must be an object.`);
	expectOnlyKnownKeys(r, [
		`recall`,
		`capture`,
		`tools`
	], `${t} "provider"`);
	let i = expectObjectRecord(r.recall, `${t} "provider.recall" must be an object.`);
	if (expectOnlyKnownKeys(i, [`turn.started`], `${t} "provider.recall"`), typeof i[`turn.started`] != `function`) throw Error(`${t} provider.recall["turn.started"] must be a function.`);
	if (r.capture !== void 0) {
		let e = expectObjectRecord(r.capture, `${t} "provider.capture" must be an object when provided.`);
		expectOnlyKnownKeys(e, [`compaction.requested`, `turn.completed`], `${t} "provider.capture"`);
		for (let n of [`compaction.requested`, `turn.completed`]) if (e[n] !== void 0 && typeof e[n] != `function`) throw Error(`${t} provider.capture[${JSON.stringify(n)}] must be a function when provided.`);
	}
	if (r.tools !== void 0 && typeof r.tools != `function`) throw Error(`${t} "provider.tools" must be a function when provided.`);
	return e;
}
const SCHEDULE_COLLECTION_DEFINITION_BRAND = Symbol.for(`eve:schedule-collection-definition`);
const SCHEDULE_COLLECTION_SOURCE = Symbol.for(`eve:schedule-collection-source`);
function stampScheduleCollectionSource(e, t) {
	let n = readScheduleCollectionSource(e);
	if (n !== void 0) {
		if (n.application !== t.application || n.collection !== t.collection || n.logicalPath !== t.logicalPath || n.sourceId !== t.sourceId) throw Error(`Schedule collection source identity does not match its compiled module.`);
	} else Object.defineProperty(e, SCHEDULE_COLLECTION_SOURCE, {
		configurable: !1,
		enumerable: !1,
		value: Object.freeze({ ...t })
	});
}
function readScheduleCollectionSource(e) {
	return Reflect.get(e, SCHEDULE_COLLECTION_SOURCE);
}
function isScheduleCollectionDefinition(e) {
	return typeof e == `object` && !!e && Reflect.get(e, SCHEDULE_COLLECTION_DEFINITION_BRAND) === !0;
}
const SCHEDULE_OPERATIONS = [
	`create`,
	`get`,
	`list`,
	`update`,
	`enable`,
	`disable`,
	`invoke`,
	`delete`
];
const PROVIDER_KEYS = [
	`kind`,
	`create`,
	`list`,
	`get`,
	`update`,
	`enable`,
	`disable`,
	`invoke`,
	`delete`,
	`validateExpression`
];
const PROVIDER_METHODS = PROVIDER_KEYS.filter((e) => e !== `kind` && e !== `validateExpression`);
const DEFINITION_KEYS = [
	`id`,
	`description`,
	`provider`,
	`scope`,
	`inputSchema`,
	`preparePayload`,
	`run`,
	`auth`,
	`events`,
	`tool`,
	`scopes`,
	`approval`
];
const SCHEDULE_COLLECTION_ID_PATTERN = /^(?=.{1,64}$)[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/u;
const SCHEDULE_SCOPE_NAME_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/u;
function normalizeScheduleCollectionDefinition(e, t) {
	if (!isScheduleCollectionDefinition(e)) throw Error(t);
	let n = expectObjectRecord(e, t);
	if (expectOnlyKnownKeys(n, DEFINITION_KEYS, t), n.id !== void 0 && (typeof n.id != `string` || !SCHEDULE_COLLECTION_ID_PATTERN.test(n.id))) throw Error(`${t} "id" must be 1 to 64 ASCII letters, digits, underscores, and dashes, with "/" only between segments.`);
	if (n.description !== void 0 && (typeof n.description != `string` || n.description.trim() === ``)) throw Error(`${t} "description" must be a non-empty string when provided.`);
	let r = getStandardSchemaProperties(n.inputSchema);
	if (r === void 0) throw Error(`${t} "inputSchema" is required and must be a Standard Schema.`);
	if (typeof r.validate != `function`) throw Error(`${t} "inputSchema" must supply a Standard Schema validate function.`);
	if (n.preparePayload !== void 0 && typeof n.preparePayload != `function`) throw Error(`${t} "preparePayload" must be a function when provided.`);
	if (typeof n.run != `function`) throw Error(`${t} "run" is required and must be a function.`);
	if (n.scope !== void 0 && typeof n.scope != `function`) throw Error(`${t} "scope" must be a function when provided.`);
	if (typeof n.auth != `function`) throw Error(`${t} "auth" is required and must be a function that resolves the schedule creator to execution auth.`);
	if (n.events !== void 0) {
		let e = expectObjectRecord(n.events, `${t} "events" must be an object.`);
		expectOnlyKnownKeys(e, [`occurrence.dispatched`, `occurrence.failed`], `${t} "events"`);
		for (let [n, r] of Object.entries(e)) if (r !== void 0 && typeof r != `function`) throw Error(`${t} "events.${n}" must be a function.`);
	}
	let i = expectObjectRecord(n.provider, `${t} "provider" must be an object.`);
	if (expectOnlyKnownKeys(i, PROVIDER_KEYS, `${t} "provider"`), typeof i.kind != `string` || i.kind.trim() === ``) throw Error(`${t} provider.kind must be a non-empty string.`);
	for (let e of PROVIDER_METHODS) if (typeof i[e] != `function`) throw Error(`${t} provider.${e} must be a function.`);
	if (i.validateExpression !== void 0 && typeof i.validateExpression != `function`) throw Error(`${t} provider.validateExpression must be a function when provided.`);
	if (n.tool !== void 0 && expectAgentToolExposure(n.tool, t), n.scopes !== void 0) {
		if (n.scope !== void 0) throw Error(`${t} Set "scope" or "scopes", not both.`);
		let e = expectObjectRecord(n.scopes, `${t} "scopes" must be an object.`);
		if (Object.keys(e).length === 0) throw Error(`${t} "scopes" must declare at least one scope.`);
		for (let [r, i] of Object.entries(e)) {
			let e = `${t} "scopes.${r}"`;
			if (!SCHEDULE_SCOPE_NAME_PATTERN.test(r) || r === `__proto__`) throw Error(`${e} must be named with 1 to 64 ASCII letters, digits, underscores, and dashes.`);
			if (typeof i == `function`) continue;
			let a = expectObjectRecord(i, `${e} must be a scope resolver function or an object with "resolve".`);
			if (expectOnlyKnownKeys(a, [
				`description`,
				`id`,
				`resolve`,
				`preparePayload`,
				`run`,
				`approval`
			], e), typeof a.resolve != `function`) throw Error(`${e} "resolve" is required and must be a function.`);
			for (let t of [`preparePayload`, `run`]) if (a[t] !== void 0 && typeof a[t] != `function`) throw Error(`${e} "${t}" must be a function when provided.`);
			if (a.description !== void 0 && (typeof a.description != `string` || a.description.trim() === ``)) throw Error(`${e} "description" must be a non-empty string when provided.`);
			if (a.id !== void 0 && (typeof a.id != `string` || !SCHEDULE_COLLECTION_ID_PATTERN.test(a.id))) throw Error(`${e} "id" must be 1 to 64 ASCII letters, digits, underscores, and dashes, with "/" only between segments.`);
			if (a.approval !== void 0) {
				if (n.tool === !1) throw Error(`${t} "scopes.${r}.approval" cannot be configured when tool is false.`);
				expectApprovals(a.approval, t, `scopes.${r}.approval`);
			}
		}
	}
	if (n.tool === !1 && n.approval !== void 0) throw Error(`${t} "approval" cannot be configured when tool is false.`);
	return n.approval !== void 0 && expectApprovals(n.approval, t, `approval`), e;
}
function expectApprovals(e, t, n) {
	let r = expectObjectRecord(e, `${t} "${n}" must be an object.`);
	expectOnlyKnownKeys(r, SCHEDULE_OPERATIONS, `${t} "${n}"`);
	for (let [e, i] of Object.entries(r)) if (typeof i != `function` && (typeof i != `object` || !i || typeof Reflect.get(i, `request`) != `function` || Reflect.get(i, `response`) !== void 0 && typeof Reflect.get(i, `response`) != `function`)) throw Error(`${t} "${n}.${e}" must be an approval policy.`);
}
const built = /* @__PURE__ */ new WeakMap();
function namedScopeDefinition(e, t) {
	let n = e.scopes !== void 0 && Object.hasOwn(e.scopes, t) ? e.scopes[t] : void 0;
	if (n === void 0) throw Error(`Dynamic schedules definition has no scope "${t}". Its scopes are: ${Object.keys(e.scopes ?? {}).join(`, `) || `none`}.`);
	let r = built.get(e);
	r === void 0 && (r = /* @__PURE__ */ new Map(), built.set(e, r));
	let i = r.get(t);
	if (i !== void 0) return i;
	let a = typeof n == `function` ? { resolve: n } : n;
	let { scopes: o, id: s, ...c } = e;
	let l = a.preparePayload ?? c.preparePayload;
	let u = {
		...c,
		...a.run !== void 0 && { run: a.run },
		...a.approval !== void 0 && { approval: {
			...c.approval,
			...a.approval
		} },
		...l !== void 0 && { preparePayload: (e, n) => l(e, {
			...n,
			scopeName: t
		}) },
		scope: (e) => a.resolve({
			...e,
			scopeName: t
		})
	};
	return r.set(t, u), u;
}
async function resolveDefinition(e, t) {
	let { eventNames: n, ...r } = e;
	return await resolving(e, e.kind, async () => {
		let n = await loadResolvedModuleExport({
			...t,
			definition: e,
			kindLabel: e.kind
		});
		switch (e.kind) {
			case `hook`: return {
				...r,
				events: normalizeHookHandlers(n, e),
				kind: `hook`
			};
			case `memory`: return {
				...normalizeMemoryDefinition(n, memoryMismatch(e)),
				...r,
				kind: `memory`,
				...!t.toolFiles.has(e.slug) && { offersTools: !0 },
				slot: e.slug
			};
			default: return {
				...r,
				...dynamicSource(e, n, e.kind),
				kind: e.kind
			};
		}
	});
}
function hydrateScheduleCollection(e, t, n) {
	let r = normalizeScheduleCollectionDefinition(t, `Expected the schedule collection export from "${e.logicalPath}" to be created with defineDynamicSchedules().`);
	let i = e.namedScope === void 0 ? r : namedScopeDefinition(r, e.namedScope.name);
	stampScheduleCollectionSource(i, {
		application: e.application,
		collection: e.name,
		logicalPath: e.logicalPath,
		sourceId: e.sourceId
	});
	let a = e.namedScope;
	let o = a === void 0 ? void 0 : r.scopes?.[a.name];
	let s = typeof o == `object` ? o.description : void 0;
	let c = i.tool !== !1 && !n.has(scheduleCollectionToolSlot(e));
	return {
		definition: i,
		kind: `schedules`,
		logicalPath: e.logicalPath,
		name: e.name,
		...a !== void 0 && { namedScope: {
			...a,
			...s !== void 0 && { description: s }
		} },
		...c && { offersTools: !0 },
		sourceId: e.sourceId,
		sourceKind: `module`
	};
}
async function resolveScheduleCollection(e, t) {
	return await resolving(e, `schedule collection`, async () => hydrateScheduleCollection(e, await loadResolvedModuleExport({
		...t,
		definition: e,
		kindLabel: `schedule collection`
	}), t.toolFiles));
}
async function resolveDynamicDefinition(e, t) {
	return await resolving(e, t.kindLabel, async () => ({
		...e,
		...dynamicSource(e, await loadResolvedModuleExport({
			...t,
			definition: e
		}), t.kindLabel)
	}));
}
function dynamicSource(e, t, n) {
	let r = `the ${n} export "${e.exportName ?? `default`}" from "${e.logicalPath}"`;
	if (!isDynamicSentinel(t)) throw Error(`Expected ${r} to be created by defineDynamic().`);
	return assertDynamicSentinelKeys(t, `The ${r.slice(4)}:`), { evaluate: dynamicEvaluate(t) };
}
async function resolving(e, t, n) {
	try {
		return await n();
	} catch (n) {
		throw n instanceof ResolveAgentError ? n : new ResolveAgentError(`Failed to resolve ${t} from "${e.logicalPath}": ${toErrorMessage(n)}`, {
			logicalPath: e.logicalPath,
			sourceId: e.sourceId
		});
	}
}
function normalizeChannelDefinition(e, t) {
	if (!isCompiledChannel(e)) throw Error(`${t} Use \`defineChannel({ routes, ... })\` (or a wrapper like \`slackChannel\` / \`eveChannel\`) — bare \`{ fetch, receive? }\` channel objects are no longer supported.`);
	return e;
}
function hydrateResolvedChannel(e, t) {
	let n = createResolvedModuleSourceRef({
		exportName: e.exportName,
		logicalPath: e.logicalPath,
		sourceId: e.sourceId
	});
	let r = t.routes.find((t) => t.method.toUpperCase() === e.method.toUpperCase() && t.path === e.urlPath);
	let i = `channel:${e.name}`;
	setChannelInstrumentationKind(t, i);
	let a = t.adapter;
	a && a.kind !== "http" && (a.kind = i);
	let o = resolveHttpRoute(e, r);
	let s = resolveWebSocketRoute(e, r);
	return {
		name: e.name,
		method: e.method,
		urlPath: e.urlPath,
		cors: e.cors,
		fetch: async (e, t) => o ? o.handler(e, t) : Response.json({
			error: `No matching route handler.`,
			ok: !1
		}, { status: 404 }),
		handler: o?.handler,
		websocket: s?.handler,
		receive: t.receive,
		definition: t,
		adapter: a,
		turnPolicy: t.turnPolicy,
		...n
	};
}
async function resolveChannelDefinition(e, t, n) {
	try {
		return hydrateResolvedChannel(e, normalizeChannelDefinition(await loadResolvedModuleExport({
			definition: e,
			kindLabel: `channel`,
			moduleMap: t,
			nodeId: n
		}), `Expected the channel export "${e.exportName ?? `default`}" from "${e.logicalPath}" to match the public eve shape.`));
	} catch (t) {
		throw t instanceof ResolveAgentError ? t : new ResolveAgentError(`Failed to attach the channel definition from "${e.logicalPath}": ${toErrorMessage(t)}`, {
			logicalPath: e.logicalPath,
			sourceId: e.sourceId
		});
	}
}
function resolveHttpRoute(e, t) {
	if (t !== void 0 && e.method !== `WEBSOCKET` && isHttpRouteDefinition(t)) return t;
}
function resolveWebSocketRoute(e, t) {
	if (t !== void 0 && e.method === `WEBSOCKET` && isWebSocketRouteDefinition(t)) return t;
}
async function resolveSandboxDefinition(e, t, n) {
	if (e.inheritsParent === !0) return {
		exportName: e.exportName,
		kind: `parent`,
		logicalPath: e.logicalPath,
		revisionHash: e.revisionHash,
		selector: defineParentSandbox(),
		sourceId: e.sourceId,
		sourceKind: `module`
	};
	let r = t.nodes[n ?? "__root__"]?.modules[e.sourceId];
	let i = expectObjectRecord(r, `Missing sandbox module "${e.logicalPath}".`);
	let a = getAuthoredModuleExport(i, e);
	if (typeof a != `function`) throw new ResolveAgentError(`Sandbox "${e.logicalPath}" does not export a selector.`);
	let o = e.environmentExportName ? i[e.environmentExportName] : getBoundSandboxEnvironment(a);
	let s = {
		exportName: e.exportName,
		logicalPath: e.logicalPath,
		revisionHash: e.revisionHash,
		selector: a,
		sourceId: e.sourceId,
		sourceKind: `module`
	};
	if (!isSandboxEnvironment(o)) throw new ResolveAgentError(`Sandbox "${e.logicalPath}" has no environment. Export the environment its selector opens, for example \`export const environment = DefaultSandbox.environment();\`.`);
	return {
		...s,
		environment: o,
		kind: `independent`
	};
}
const WORKFLOW_PROGRAM_OPTIONS = Symbol.for(`eve.workflow-program-options`);
function readWorkflowProgramOptions(e) {
	if (typeof e == `object` && e) return e[WORKFLOW_PROGRAM_OPTIONS];
}
function createWorkflowProgramExecuteInput(e, t) {
	let n = t?.js;
	if (typeof n != `string`) throw TypeError(`workflow requires a "js" string.`);
	return {
		js: n,
		maxSubagents: e.maxSubagents
	};
}
function hydrateResolvedTool(e, t, n, r) {
	registerDefinitionSource(t, {
		kind: `tool`,
		logicalPath: e.logicalPath,
		name: e.name
	}, `tool:${t.description}`);
	let i = e.behavior?.handling?.kind === `workflow-tool` || e.behavior?.handling?.kind === `dispatch` ? void 0 : expectFunction(t.execute, `Expected the tool export "${e.exportName ?? `default`}" from "${e.logicalPath}" to provide an execute function.`);
	let a = e.workflowProgram;
	let o = {
		...r?.agentToolModels !== void 0 && { agentToolModels: r.agentToolModels },
		availableInSubagents: e.availableInSubagents,
		behavior: e.behavior,
		deferred: e.deferred,
		description: e.description,
		execute: i,
		executeInput: a === void 0 ? void 0 : (e) => createWorkflowProgramExecuteInput(a, e),
		exportName: e.exportName,
		inputSchema: isToolSchema(t.inputSchema) ? t.inputSchema : toInputSchema(e.inputSchema),
		logicalPath: e.logicalPath,
		name: e.name,
		outputSchema: isToolSchema(t.outputSchema) ? t.outputSchema : toOutputSchema(e.outputSchema),
		owner: n,
		sourceId: e.sourceId,
		sourceKind: `module`,
		...r?.workflowDefinition !== void 0 && { workflowDefinition: r.workflowDefinition },
		...a !== void 0 && { workflowProgram: a },
		...extractToolOptionalHooks(t, e.logicalPath)
	};
	let s = isFrameworkTool(t) ? frameworkTool(o) : o;
	let c = isInteractionOnly(t.execute) ? markInteractionOnly(s) : s;
	return isPromotesToTask(t.execute) ? markPromotesToTask(c) : c;
}
async function resolveToolDefinition(e, t, n, r) {
	if (!e.hasExecute) {
		let t = {
			availableInSubagents: e.availableInSubagents,
			behavior: e.behavior,
			deferred: e.deferred,
			description: e.description,
			inputSchema: toInputSchema(e.inputSchema),
			logicalPath: e.logicalPath,
			name: e.name,
			outputSchema: toOutputSchema(e.outputSchema),
			owner: r,
			sourceId: e.sourceId,
			sourceKind: `module`
		};
		return e.behavior?.handling?.kind === `provider-tool` ? frameworkTool(t) : t;
	}
	try {
		let i = await loadResolvedModuleExport({
			definition: e,
			kindLabel: `tool`,
			moduleMap: t,
			nodeId: n
		});
		let a = expectObjectRecord(i, `Expected the tool export "${e.exportName ?? `default`}" from "${e.logicalPath}" to return an object.`);
		let o = readAgentToolModels(a);
		return hydrateResolvedTool(e, a, r, {
			...o !== void 0 && { agentToolModels: o },
			...e.behavior?.handling?.kind === `workflow-tool` && { workflowDefinition: a }
		});
	} catch (t) {
		throw t instanceof ResolveAgentError ? t : new ResolveAgentError(`Failed to attach the tool execute function from "${e.logicalPath}": ${toErrorMessage(t)}`, {
			logicalPath: e.logicalPath,
			sourceId: e.sourceId
		});
	}
}
function extractToolOptionalHooks(e, t) {
	let n;
	if (e.label === !1) n = !1;
	else if (e.label !== void 0) {
		let r = expectObjectRecord(e.label, `Expected tool "${t}" to provide a valid label definition.`);
		n = {
			complete: r.complete === void 0 ? void 0 : expectFunction(r.complete, `Expected tool "${t}" to provide a valid label.complete function.`),
			delta: r.delta === void 0 ? void 0 : expectFunction(r.delta, `Expected tool "${t}" to provide a valid label.delta function.`),
			start: expectFunction(r.start, `Expected tool "${t}" to provide a valid label.start callback function.`)
		};
	}
	return {
		...n !== void 0 && { label: n },
		...e.approval !== void 0 && { approval: normalizeApproval(e.approval, `Expected tool "${t}" to provide a valid approval definition.`) },
		...e.endsTurn !== void 0 && { endsTurn: typeof e.endsTurn == `boolean` ? e.endsTurn : expectFunction(e.endsTurn, `Expected tool "${t}" to provide endsTurn as a boolean or a function.`) },
		...e.toModelOutput !== void 0 && { toModelOutput: expectFunction(e.toModelOutput, `Expected tool "${t}" to provide a toModelOutput function.`) }
	};
}
async function resolveAgent(e) {
	let { manifest: t, moduleMap: n, nodeId: r } = e;
	let i = {
		moduleMap: n,
		nodeId: r,
		toolFiles: toolFileNames(t)
	};
	let [a, o, s, c, l] = await Promise.all([
		Promise.all(t.channelRoutes.effective.map((e) => resolveChannelDefinition(e, n, r))),
		Promise.all(t.tools.map((e) => resolveToolDefinition(e, n, r, requireBindingOwner(t, e.sourceId)))),
		Promise.all([...t.definitions.map((e) => resolveDefinition(e, i)), ...t.scheduleCollections.map((e) => resolveScheduleCollection(e, i))]),
		Promise.all(t.connections.map((e) => resolveConnectionDefinition(e, n, r))),
		resolveSandboxDefinition(t.sandbox, n, r)
	]);
	let u = t.skills.map((e) => ({
		...e,
		metadata: e.metadata === void 0 ? void 0 : { ...e.metadata },
		owner: requireCompiledSourceOwner(t, e)
	}));
	let d = {
		channels: a,
		connections: c,
		definitions: s,
		instructions: t.instructions.map((e) => ({
			content: e.content,
			logicalPath: e.logicalPath,
			name: e.name,
			owner: requireCompiledSourceOwner(t, e),
			role: e.role,
			sourceId: e.sourceId,
			sourceKind: e.sourceKind
		})),
		metadata: {
			agentRoot: t.agentRoot,
			appRoot: t.appRoot,
			diagnosticsSummary: { ...t.diagnosticsSummary }
		},
		sandbox: l,
		...t.schedules.length > 0 && { schedules: t.schedules },
		skills: u,
		tools: o,
		workspaceResourceRoot: t.workspaceResourceRoot,
		workspaceSpec: { rootEntries: [...t.workspaceResourceRoot.rootEntries] }
	};
	if (!(`config` in t)) return d;
	let f = await resolveAgentConfigFunctions(t, n, r, e.inlineLiveModels === !0);
	return {
		...d,
		config: createResolvedAgentConfig(t, f)
	};
}
async function resolveAgentConfigFunctions(e, t, n, r) {
	let i = e.config.limits?.sessionUsage;
	let a = e.config.approval === !0;
	let o = e.config.experimental?.compaction === !0;
	let s = r && (e.config.model?.source !== void 0 || e.config.compaction?.model?.source !== void 0 || e.config.dynamicModel !== void 0);
	let c = e.config.source;
	if (a && c === void 0) throw Error(`The compiled agent marks an "approval" policy but has no agent config module.`);
	if (o && c === void 0) throw Error(`The compiled agent marks an "experimental.compaction" strategy but has no agent config module.`);
	if (i !== !0 && !a && !o && !s || c === void 0) return i === !1 ? { sessionUsage: !1 } : {};
	let u = normalizeAgentDefinition(await loadResolvedModuleExport({
		definition: c,
		kindLabel: `agent config`,
		moduleMap: t,
		nodeId: n
	}), `Expected the authored agent config export "${c.exportName ?? `default`}" from "${c.logicalPath}" to match the public eve shape.`);
	if (a && u.approval === void 0) throw Error(`The compiled agent marks an "approval" policy, but "${c.logicalPath}" no longer exports one. Rebuild the agent.`);
	let d = u.experimental?.compaction;
	if (o && d === void 0) throw Error(`The compiled agent marks an "experimental.compaction" strategy, but "${c.logicalPath}" no longer exports one. Rebuild the agent.`);
	let toLiveId = (e) => isDefinedModel(e) || isRuntimeLanguageModel(e) ? registerLiveRuntimeModel(e) : void 0;
	return {
		...a && { approval: u.approval },
		...o && d !== void 0 && { compact: compactionStrategy(d, `experimental.compaction`) },
		...r && e.config.model?.source !== void 0 && { liveModelId: toLiveId(u.model) },
		...r && e.config.compaction?.model?.source !== void 0 && { compactionLiveModelId: toLiveId(u.compaction?.model) },
		...r && e.config.dynamicModel !== void 0 && isDynamicModelDefinition(u.model) && { dynamicModelDefinition: u.model },
		sessionUsage: i !== !1 && u.limits?.sessionUsage
	};
}
function requireBindingOwner(e, t) {
	let n = e.bindings[t];
	if (n === void 0) throw Error(`Compiled source "${t}" has no binding.`);
	return n.owner;
}
function requireCompiledSourceOwner(e, t) {
	let n = e.bindings[t.sourceId]?.owner ?? t.owner;
	if (n === void 0) throw Error(`Compiled source "${t.sourceId}" has no owner.`);
	return n;
}
function resolveModelRef(e, t) {
	return {
		contextWindowTokens: e.contextWindowTokens,
		id: e.id,
		...t !== void 0 && { liveModelId: t },
		maxOutputTokens: e.maxOutputTokens,
		promptCache: e.promptCache,
		providerOptions: e.providerOptions,
		...e.source !== void 0 && {
			source: {
				exportName: e.source.exportName,
				logicalPath: e.source.logicalPath,
				sourceId: e.source.sourceId,
				sourceKind: `module`
			},
			...e.sourceField !== void 0 && { sourceField: e.sourceField }
		}
	};
}
function createResolvedAgentConfig(e, { approval: t, compact: n, compactionLiveModelId: r, dynamicModelDefinition: i, liveModelId: a, sessionUsage: o }) {
	let s = e.config;
	let c = {
		name: s.name,
		...s.defaultTools !== void 0 && { defaultTools: s.defaultTools },
		...t !== void 0 && { approval: t },
		...s.description !== void 0 && { description: s.description },
		...s.compaction !== void 0 && { compaction: {
			...s.compaction.model !== void 0 && { model: resolveModelRef(s.compaction.model, r) },
			...s.compaction.thresholdPercent !== void 0 && { thresholdPercent: s.compaction.thresholdPercent }
		} },
		...s.experimental !== void 0 && { experimental: {
			...n !== void 0 && { compaction: n },
			workflow: s.experimental.workflow === void 0 ? void 0 : {
				modelCallsPerStep: s.experimental.workflow.modelCallsPerStep,
				retention: s.experimental.workflow.retention,
				world: s.experimental.workflow.world
			}
		} },
		...s.reasoning !== void 0 && { reasoning: s.reasoning },
		...s.source !== void 0 && { source: createResolvedModuleSourceRef(s.source) },
		...s.tool !== void 0 && { tool: s.tool },
		...s.limits !== void 0 && { limits: {
			sessionTimeoutMs: s.limits.sessionTimeoutMs,
			sessionUsage: o
		} }
	};
	return s.dynamicModel === void 0 ? {
		...c,
		model: resolveModelRef(s.model, a)
	} : {
		...c,
		dynamicModel: {
			...createResolvedModuleSourceRef(s.dynamicModel),
			...i !== void 0 && { definition: i }
		}
	};
}
function toolFileNames(e) {
	return /* @__PURE__ */ new Set([
		...e.tools.flatMap(({ name: t, sourceId: n }) => e.bindings[n]?.owner.kind === `framework` ? [] : [t]),
		...e.definitions.flatMap((e) => e.kind === `tool` && e.extensionNamespace === void 0 ? [e.slug] : []),
		...disabledToolNames(e)
	]);
}
function disabledToolNames(e) {
	return e.sourceComposition.entries.flatMap((e) => e.kind !== `disabled` || !e.source.logicalPath.startsWith(`tools/`) ? [] : [stripLogicalPathExtension(e.source.logicalPath).replace(/^tools\//, ``).replaceAll(`/`, `-`)]);
}
var ResolveRuntimeAgentGraphError = class extends Error {
	logicalPath;
	nodeId;
	sourceId;
	constructor(e, t = {}) {
		super(e), this.name = `ResolveRuntimeAgentGraphError`, t.logicalPath !== void 0 && (this.logicalPath = t.logicalPath), t.nodeId !== void 0 && (this.nodeId = t.nodeId), t.sourceId !== void 0 && (this.sourceId = t.sourceId);
	}
};
async function resolveRuntimeAgentGraph(e) {
	validateCompiledModuleMap(e.manifest, e.moduleMap);
	let t = /* @__PURE__ */ new Map();
	let n = /* @__PURE__ */ new Map();
	let r = /* @__PURE__ */ new Map();
	for (let t of e.manifest.subagents) {
		r.set(t.nodeId, t);
		let e = n.get(t.parentNodeId);
		e === void 0 ? n.set(t.parentNodeId, [t.nodeId]) : e.push(t.nodeId);
	}
	let i = await resolveRuntimeAgentNode({
		childNodeIdsByParentNodeId: n,
		inlineLiveModels: e.inlineLiveModels,
		manifest: e.manifest,
		moduleMap: e.moduleMap,
		nodeId: "__root__",
		nodesByNodeId: t,
		subagentNodesById: r
	});
	return attachInheritedSandboxWorkspaceResources({
		nodesByNodeId: t,
		parentNodeIdByChildNodeId: new Map(e.manifest.subagents.map((e) => [e.nodeId, e.parentNodeId])),
		toNodeId: toRuntimeNodeId,
		wrapError: (e, t) => new ResolveRuntimeAgentGraphError(e, { nodeId: t })
	}), {
		nodesByNodeId: t,
		root: i
	};
}
async function resolveRuntimeAgentNode(e) {
	let t = toRuntimeNodeId(e.nodeId);
	if (e.nodesByNodeId.has(t)) throw new ResolveRuntimeAgentGraphError(`Found multiple runtime agent nodes for node id "${t}".`, {
		nodeId: t,
		sourceId: e.sourceId
	});
	let n = await resolveAgent({
		inlineLiveModels: e.inlineLiveModels,
		manifest: e.manifest,
		moduleMap: e.moduleMap,
		nodeId: e.nodeId
	});
	let r = [];
	for (let n of e.childNodeIdsByParentNodeId.get(e.nodeId) ?? []) {
		let i = e.subagentNodesById.get(n);
		if (i === void 0) throw new ResolveRuntimeAgentGraphError(`Missing compiled subagent node "${n}" while resolving runtime subagents.`, {
			nodeId: t,
			sourceId: n
		});
		r.push(await resolveRuntimeSubagent(e, i));
	}
	for (let t of e.manifest.remoteAgents) r.push(await resolveRuntimeRemoteAgent({
		moduleMap: e.moduleMap,
		nodeScopeId: e.nodeId,
		sourceRef: t
	}));
	let i = await assembleRuntimeAgentNode({
		agent: n,
		agentId: e.agentId,
		disabledToolNames: disabledToolNames(e.manifest),
		nodeId: t,
		sourceId: e.sourceId,
		subagents: r
	});
	return e.nodesByNodeId.set(t, i), i;
}
async function resolveRuntimeSubagent(e, t) {
	let n = t.configResolver === void 0 ? {
		description: t.description,
		tool: t.agent.config.tool
	} : { dynamic: await resolveDynamicDefinition(t.configResolver, {
		kindLabel: `dynamic subagent`,
		moduleMap: e.moduleMap,
		nodeId: t.nodeId
	}) };
	return await resolveRuntimeAgentNode({
		...e,
		agentId: t.name,
		manifest: t.agent,
		nodeId: t.nodeId,
		sourceId: t.sourceId
	}), {
		...n,
		kind: `subagent`,
		logicalPath: t.logicalPath,
		name: t.name,
		nodeId: toRuntimeNodeId(t.nodeId),
		sourceId: t.sourceId,
		sourceKind: `module`
	};
}
async function resolveRuntimeRemoteAgent(e) {
	let t = await loadResolvedModuleExport({
		definition: e.sourceRef,
		kindLabel: `remote agent`,
		moduleMap: e.moduleMap,
		nodeId: e.nodeScopeId
	});
	let n = expectObjectRecord(t, `Expected remote agent source "${e.sourceRef.logicalPath}" to export an object.`);
	let r = await resolveRemoteAgentUrl(e.sourceRef.url, e.sourceRef.logicalPath, n.url);
	let i = resolveRemoteAgentHeaders(n.headers);
	return {
		...typeof n.auth == `function` && { auth: n.auth },
		description: e.sourceRef.description,
		...n.forwardPrincipal === !0 && { forwardPrincipal: !0 },
		...i !== void 0 && { headers: i },
		kind: `remote`,
		logicalPath: e.sourceRef.logicalPath,
		name: e.sourceRef.name,
		nodeId: toRuntimeNodeId(e.sourceRef.nodeId),
		path: e.sourceRef.path,
		sourceId: e.sourceRef.sourceId,
		sourceKind: `module`,
		tool: e.sourceRef.tool,
		url: r
	};
}
async function resolveRemoteAgentUrl(e, t, n) {
	if (typeof n == `function`) {
		let e = await n();
		if (typeof e != `string` || e.trim().length === 0) throw new ResolveRuntimeAgentGraphError(`Remote agent "${t}" url() must return a non-empty string.`, { logicalPath: t });
		return e.trim();
	}
	if (typeof e == `string` && e.length > 0) return e;
	throw new ResolveRuntimeAgentGraphError(`Remote agent "${t}" has no url.`, { logicalPath: t });
}
function resolveRemoteAgentHeaders(e) {
	if (typeof e == `function`) return e;
	if (typeof e != `object` || !e || Array.isArray(e)) return;
	let t = {};
	for (let [n, r] of Object.entries(e)) typeof r == `string` && (t[n] = r);
	return t;
}
function toRuntimeNodeId(e) {
	return e === "__root__" ? "__root__" : e;
}
const compileArtifactDigestSchema = Fc.object({
	path: Fc.string(),
	sha256: Fc.string()
}).strict();
const compileMetadataSchema = Fc.object({
	compile: Fc.object({
		manifest: compileArtifactDigestSchema,
		moduleMap: compileArtifactDigestSchema
	}).strict(),
	discovery: Fc.object({
		diagnostics: compileArtifactDigestSchema,
		manifest: compileArtifactDigestSchema,
		sourceGraphHash: Fc.string(),
		summary: Fc.object({
			errors: Fc.number().finite(),
			warnings: Fc.number().finite()
		}).strict()
	}).strict(),
	generator: Fc.object({
		name: Fc.string(),
		version: Fc.string()
	}).strict(),
	kind: Fc.literal("eve-compile-metadata"),
	status: Fc.union([Fc.literal(`failed`), Fc.literal(`ready`)]),
	version: Fc.literal(6)
}).strict();
var LoadCompileMetadataError = class extends Error {
	metadataPath;
	constructor(e, t) {
		super(e), this.name = `LoadCompileMetadataError`, t !== void 0 && (this.metadataPath = t);
	}
};
async function loadCompileMetadata(e) {
	if (e.compiledArtifactsSource.kind === `memory`) return e.compiledArtifactsSource.metadata;
	let t = e.compiledArtifactsSource.kind === `disk` ? resolveRuntimeCompilerArtifactPaths(e.compiledArtifactsSource.appRoot).compileMetadataPath : void 0;
	if (t !== void 0) {
		let { readFile: e } = await import(`node:fs/promises`);
		let n;
		try {
			n = JSON.parse(await e(t, `utf8`));
		} catch (e) {
			throw new LoadCompileMetadataError(formatLoadErrorMessage$1(e), t);
		}
		return parseCompileMetadata(n, t);
	}
	let n = readBundledCompiledArtifacts()?.metadata;
	return n === void 0 ? null : parseCompileMetadata(n, `bundled compile metadata`);
}
function parseCompileMetadata(e, t) {
	let n = compileMetadataSchema.safeParse(e);
	if (!n.success) throw new LoadCompileMetadataError(`Expected "${t}" to contain valid eve compile metadata. ${formatValidationError(n.error)}`, t);
	return n.data;
}
function formatLoadErrorMessage$1(e) {
	return e instanceof Error ? e.message : `Unknown compile metadata load failure.`;
}
const bundledKeys = /* @__PURE__ */ new WeakMap();
const diskKeys = /* @__PURE__ */ new Map();
async function resolveRuntimeCompiledArtifactsVersionedCacheKey(e) {
	let t = getRuntimeCompiledArtifactsCacheKey(e);
	if (e.kind !== `disk`) {
		let n = readBundledCompiledArtifacts();
		if (n === null) return t;
		let r = bundledKeys.get(n);
		if (r !== void 0) return r;
		let { key: i } = await resolveVersionedKey(e, t, void 0);
		return bundledKeys.set(n, i), i;
	}
	let n = await resolveCompileMetadataMtimeMs(e);
	if (n === void 0) return (await resolveVersionedKey(e, t, void 0)).key;
	let r = diskKeys.get(t);
	if (r?.mtimeMs === n) return r.key;
	let { key: i, loaded: a } = await resolveVersionedKey(e, t, n);
	return a && diskKeys.set(t, {
		key: i,
		mtimeMs: n
	}), i;
}
async function resolveVersionedKey(e, t, n) {
	let r = n === void 0 ? `` : `:mtime-${formatMtimeMsForCacheKey(n)}`;
	try {
		let n = (await loadCompileMetadata({ compiledArtifactsSource: e }))?.discovery.sourceGraphHash;
		return {
			key: n === void 0 || n.length === 0 ? `${t}${r}` : `${t}:${n}${r}`,
			loaded: !0
		};
	} catch {
		return {
			key: `${t}${r}`,
			loaded: !1
		};
	}
}
async function resolveCompileMetadataMtimeMs(e) {
	if (e.kind !== `disk`) return;
	let { stat: t } = await import(`node:fs/promises`);
	let { compileMetadataPath: n } = resolveRuntimeCompilerArtifactPaths(e.appRoot);
	try {
		return (await t(n)).mtimeMs;
	} catch {
		return;
	}
}
function formatMtimeMsForCacheKey(e) {
	return Math.floor(e).toString(36);
}
async function loadModelMetadata(e) {
	if (e.kind === `memory`) return e.modelMetadata;
	if (e.kind === `bundled`) {
		let e = readBundledCompiledArtifacts()?.modelMetadata;
		if (e === void 0) throw Error("The bundled compiled artifacts have no model metadata. Rebuild with `eve build`.");
		return e;
	}
	let t = resolveRuntimeCompilerArtifactPaths(e.appRoot).modelMetadataPath;
	try {
		return modelMetadataSchema.parse(JSON.parse(await readFile(t, `utf8`)));
	} catch (e) {
		throw e instanceof Error && `code` in e && e.code === `ENOENT` ? Error(`The compiled artifacts have no model metadata at "${t}". Rebuild with \`eve build\`, or restart \`eve dev\`.`, { cause: e }) : e;
	}
}
const BUNDLED_MODULE_MAP_SOURCE = `bundled compiled module map`;
var LoadCompiledModuleMapError = class extends Error {
	moduleMapPath;
	constructor(e, t) {
		super(e), this.name = `LoadCompiledModuleMapError`, t !== void 0 && (this.moduleMapPath = t);
	}
};
async function loadCompiledModuleMap(e) {
	if (e.compiledArtifactsSource.kind === `memory` && e.compiledArtifactsSource.moduleMap !== void 0) return e.compiledArtifactsSource.moduleMap;
	let t = e.compiledArtifactsSource.kind === `disk` ? resolveRuntimeCompilerArtifactPaths(e.compiledArtifactsSource.appRoot).moduleMapPath : void 0;
	if (t !== void 0) {
		let e = createFileImportSpecifier(t);
		try {
			let n = await import(e);
			return parseCompiledModuleMap(n.moduleMap ?? n.default, t);
		} catch (e) {
			throw new LoadCompiledModuleMapError(formatLoadErrorMessage(e), t);
		}
	}
	let n = readBundledCompiledArtifacts();
	if (n !== null) return parseCompiledModuleMap(n.moduleMap, BUNDLED_MODULE_MAP_SOURCE);
	throw new LoadCompiledModuleMapError(`Compiled module map is unavailable without an app root or bundled compiled artifacts.`, BUNDLED_MODULE_MAP_SOURCE);
}
function parseCompiledModuleMap(e, t) {
	let n = compiledModuleMapSchema.safeParse(e);
	if (!n.success) throw new LoadCompiledModuleMapError(`Expected "${t}" to export a valid compiled eve module map. ${formatValidationError(n.error)}`, t);
	return n.data;
}
function formatLoadErrorMessage(e) {
	return e instanceof Error ? e.message : `Unknown module-map load failure.`;
}
function createFileImportSpecifier(e) {
	let t = e.replaceAll(`\\`, `/`);
	return /^[A-Za-z]:\//.test(t) ? `file:///${encodeURI(t)}` : t.startsWith(`/`) ? `file://${encodeURI(t)}` : t;
}
const isCacheDisabled = process.env.EVE_DISABLE_AGENT_CACHE === `1`;
const nodeBundlesByFullBundle = /* @__PURE__ */ new WeakMap();
async function loadFullBundle(e) {
	let [t, n] = await Promise.all([loadCompiledManifest({ compiledArtifactsSource: e }), e.kind === `disk` && e.moduleMapLoaderPath !== void 0 ? (await import(pathToFileURL(e.moduleMapLoaderPath).href)).loadCompiledModuleMapFromAuthoredSource({ compiledArtifactsSource: e }) : loadCompiledModuleMap({ compiledArtifactsSource: e })]);
	let r = await resolveRuntimeAgentGraph({
		manifest: t,
		moduleMap: n
	});
	let i;
	return {
		adapterRegistry: createRuntimeAdapterRegistry({ channels: collectResolvedChannels(r) }),
		compiledArtifactsSource: e,
		graph: r,
		modelMetadata: () => (i ??= loadModelMetadata(e).catch((e) => {
			throw i = void 0, e;
		}), i),
		moduleMap: n,
		resolvedAgent: r.root.agent,
		subagentRegistry: r.root.subagentRegistry,
		toolRegistry: r.root.toolRegistry,
		turnAgent: r.root.turnAgent
	};
}
async function getOrLoadFullBundle(e) {
	if (isCacheDisabled) return loadFullBundle(e);
	let t = getActiveRuntimeSession();
	let n = getRuntimeCompiledArtifactsCacheKey(e);
	let r = await resolveRuntimeCompiledArtifactsVersionedCacheKey(e);
	let i = t.bundleCacheKeyBySourceKey.get(n);
	i !== void 0 && i !== r && t.bundleCache.delete(i), t.bundleCacheKeyBySourceKey.set(n, r);
	let a = t.bundleCache.get(r);
	if (a !== void 0) return a;
	let o = loadFullBundle(e).catch((e) => {
		throw t.bundleCache.delete(r), t.bundleCacheKeyBySourceKey.get(n) === r && t.bundleCacheKeyBySourceKey.delete(n), e;
	});
	return t.bundleCache.set(r, o), o;
}
async function getCompiledRuntimeAgentBundle(e) {
	let t = await getOrLoadFullBundle(e.compiledArtifactsSource);
	if (e.nodeId === void 0) return t;
	let n = nodeBundlesByFullBundle.get(t);
	n === void 0 && (n = /* @__PURE__ */ new Map(), nodeBundlesByFullBundle.set(t, n));
	let r = n.get(e.nodeId);
	if (r !== void 0) return r;
	let i = getResolvedRuntimeAgentNode(t.graph, e.nodeId);
	let a = {
		...t,
		graph: {
			nodesByNodeId: t.graph.nodesByNodeId,
			root: i
		},
		nodeId: e.nodeId,
		resolvedAgent: i.agent,
		subagentRegistry: i.subagentRegistry,
		toolRegistry: i.toolRegistry,
		turnAgent: i.turnAgent
	};
	return n.set(e.nodeId, a), a;
}
async function compiledSessionAgent(e) {
	let { fromCompiledBundle: t } = await import("./_45.mjs");
	return t(e);
}
async function loadCompiledSessionAgent(e) {
	return await compiledSessionAgent(await getCompiledRuntimeAgentBundle(e));
}
const ChannelKey = new ContextKey("eve.channel", { codec: {
	serialize(e) {
		return {
			kind: getAdapterKind(e),
			state: e.state ? { ...e.state } : {}
		};
	},
	deserialize(e, t) {
		let n = t.get(SessionAgentKey);
		if (n === void 0) throw Error(`Cannot deserialize "eve.channel" before the session's agent: it must be present in context.`);
		return deserializeRuntimeAdapter(n.adapters, e);
	}
} });
const SessionAgentKey = new ContextKey("eve.sessionAgent");
function compiledBundleOf(e) {
	return e.get(SessionAgentKey)?.compiled;
}
function requireCompiledBundle(e) {
	let t = compiledBundleOf(e);
	if (t === void 0) throw Error(`This needs an agent compiled from files: the session's context has no compiled agent.`);
	return t;
}
async function resolveSessionAgent(e) {
	switch (e.kind) {
		case `bundle`: return await loadCompiledSessionAgent({
			compiledArtifactsSource: e.source,
			nodeId: e.nodeId
		});
		case `runtime`: return resolveHeldSessionAgent(e.id);
	}
}
function writeAgentReference(e) {
	switch (e.kind) {
		case `bundle`: return ["eve.bundle", {
			nodeId: e.nodeId,
			source: e.source
		}];
		case `runtime`: return ["eve.sessionAgent", e];
	}
}
function readAgentReference(e) {
	let t = e["eve.bundle"];
	return t === void 0 ? e["eve.sessionAgent"] : compiledReference(t);
}
function compiledReference(e) {
	return {
		kind: `bundle`,
		nodeId: e.nodeId,
		source: e.source
	};
}
function resolveParentLineage(e, t, n) {
	if (e === void 0) return;
	let r = t?.state;
	let i = isSubagentAdapterState(r) ? r : void 0;
	return {
		callId: n?.callId ?? i?.callId ?? e.callId,
		sessionId: e.sessionId,
		subagentName: n?.subagentName ?? i?.subagentName,
		turnId: e.turn.id
	};
}
function readInstrumentationSessionContext(e) {
	let t = e.get(SessionTraceSeedKey);
	let n = resolveForwardedTraceSeed(t);
	let r = t === void 0 || n === void 0 ? void 0 : {
		...t,
		...n
	};
	let i = e.get(ParentSessionKey);
	let a = e.get(ChannelKey);
	let o = e.get(ChannelInstrumentationKey);
	let s = readForwardedTraceAssertion(r?.forwardedTracePolicy);
	let c = resolveConversationContext(e.get(ConversationContextKey), {
		channelKind: o?.kind,
		environment: resolveInstrumentationEnvironment(),
		forwardedTracePolicy: s,
		principalType: e.get(AuthKey)?.principalType
	});
	return {
		audience: c.audience,
		channel: a,
		conversation: c,
		context: e,
		forwardedTracePolicy: s,
		instrumentation: o,
		parent: i,
		parentLineage: resolveParentLineage(i, a, e.get(SessionCallbackKey)),
		parentTraceContext: e.get(ParentTraceContextKey),
		principals: readInstrumentationPrincipals(e, c, r?.decision),
		scheduleId: e.get(ScheduleIdKey),
		title: e.get(SessionTitleKey),
		traceSeed: r
	};
}
const CHANNEL_AUDIENCE_KEY = y(`eve.channel.audience`);
function channelAudienceFromContext(e) {
	if (typeof e != `object` || !e) return `unknown`;
	let t = Reflect.get(e, `getValue`);
	return typeof t == `function` ? normalizeChannelAudience(Reflect.apply(t, e, [CHANNEL_AUDIENCE_KEY])) : `unknown`;
}
function withChannelAudience(e, t) {
	return e.setValue(CHANNEL_AUDIENCE_KEY, normalizeChannelAudience(t));
}
export { ChannelKey, CompactionOverflowError, FINAL_REPLY_TASK_SYSTEM_BLOCK, HOOK_CONTINUE_KEYS, InvalidRuntimeModelSelectionError, ScheduleDispatcher, SessionAgentKey, StreamDelivery, TASK_SYSTEM_BLOCK, assertAuthKey, buildChannelContext, channelAudienceFromContext, compactionStrategy, compiledBundleOf, compiledSessionAgent, contextStarted, controlAdmitted, controlSettled, createAgentNodeBundle, createAttachSessionFn, createChannelDeliveryMetadata, createChannelOperations, createCrossChannelToFn, createPreparedRuntimeSubagentTool, createScheduleCollectionPayload, defineHook, defined, delegatedUsageFact, deliveryApplied, deliveryEvents, deliveryIdForIdempotencyKey, describeFilePart, entryPointOf, errorInfoOf, estimateRatioOf, eveNamespaceReservation, fact, findRegisteredRuntimeTool, formatCapabilityError, formatDuration, formatLanguageModelGatewayId, getCompiledRuntimeAgentBundle, internalSession, isAgentTool, isAnswer, isDefinedModel, isModelSignInName, isRecompacting, isRuntimeLanguageModel, isSubagentAdapterState, loadCompiledSessionAgent, loadDynamicRuntimeModelDefinition, loadResolvedModuleExport, localGatewayDecisionModel, modelSignInName, namedScopeDefinition, nativeCompactionOf, normalizeAgentDefinition, normalizeAuthorizationSpec, normalizeInstructionsDefinition, normalizePresentationText, normalizeScheduleCollectionDefinition, owningSandboxDefinition, prepareSessionHistory, projectScheduleRecord, readAgentReference, readAgentToolModels, readInstrumentationSessionContext, readScheduleCollectionSource, readStampedConnectionProtocol, readWorkflowProgramOptions, relayEvent, relayedInteractionEvents, renderFinalOutputWhileWorkingError, renderModelOutputText, renderTaskReceipt, renderTaskResults, renderTaskSentReceipt, renderTasksNote, renderTooManyTasksError, renderUnknownTaskError, requireCompiledBundle, resolveDynamicConnectionValue, resolveRuntimeCompiledArtifactsVersionedCacheKey, resolveRuntimeModelReference, resolveRuntimeModelSelection, resolveSessionAgent, runRequested, runSettledFacts, runStarted, runUsageRecorded, runtimeNodeId, sanitizeScopeSegment, scheduleCollectionToolPrefix, scheduleCollectionToolSlot, scheduleDisplayName, selectionModel, serializeFilePartsInMessage, sessionEndedFacts, shouldMockAuthoredRuntimeModels, splitTaskIdInput, startsTasks, storedTurnPolicy, summaryRatioOf, throwIfAborted, toCrossChannelTargets, toImportedHistoryMessages, turnSettled, usageOf, validateDeliveryIdempotencyKey, validateSchedulePayload, validateScheduleTimezone, withChannelAudience, withCompactionInternals, withTaskIdInput, writeAgentReference };
