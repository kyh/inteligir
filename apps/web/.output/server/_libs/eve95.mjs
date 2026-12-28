import { isObject } from "./eve6.mjs";
import { G } from "./eve8.mjs";
import "./eve9.mjs";
import { re } from "./eve10.mjs";
import { createLogger, z } from "./eve11.mjs";
import { ConnectionAuthorizationFailedError, aiSdkCapture, ensureAiSdkWarningLogger, eveTurnIdentity, gatewayCostAttributes, getRegisteredTelemetryIntegrations, readGatewayCostData, resolveInstrumentationTraceDecision, resolveTraceRootSessionId, validateHarnessModelMessages, withOperationTraceContext } from "./eve12.mjs";
import { isSessionInboxAddress } from "./eve13.mjs";
import { ContextContainer, HistoryStateKey, SessionIdKey, SessionKey, SteeredByKey, contextScopeValue, contextStorage, withContextScopeValue } from "./eve14.mjs";
import { applyLiveDeliveryAudienceCeiling, defaultContentCapture, getInstrumentationRuntime, isDeeplyFrozenData, readSessionTraceDecision } from "./eve15.mjs";
import "./eve16.mjs";
import { dist_exports } from "./ai+zod.mjs";
import { SessionAgentKey, defined, delegatedUsageFact, fact, formatLanguageModelGatewayId, localGatewayDecisionModel, readInstrumentationSessionContext, runRequested, runSettledFacts, runStarted, runUsageRecorded, usageOf, withChannelAudience } from "./eve19.mjs";
import { decodeSandboxRef, estimateMediaTokens, inlinesSandboxRefAsBytes, isSandboxRefUrl, readImageDimensions } from "./eve20.mjs";
import { activeTurnId, checksSessionEvents, readTurnState, storedProjection, writeTurnState } from "./eve43.mjs";
import { resolveActiveAuthorizationChallenges } from "./eve96.mjs";
import { createHash } from "node:crypto";
function resolveApprovalPolicy(e) {
	return typeof e == `function` ? e : e.request;
}
function sameResponder(e, t) {
	return e.authenticator === t.authenticator && (e.issuer ?? ``) === (t.issuer ?? ``) && e.principalType === t.principalType && e.principalId === t.principalId;
}
function requesterOnlyResponse(e) {
	let t = e.request.principal;
	return t === null || sameResponder(t, e.response.principal) ? { status: `allowed` } : {
		reason: "Only the person who requested this action can respond to this approval.",
		status: `rejected`
	};
}
function normalizeApprovalStatus(e) {
	if (e === void 0) return;
	if (e === !1) return `not-applicable`;
	if (e === !0) return `user-approval`;
	let t = typeof e == `object` && e ? Reflect.get(e, `type`) : e;
	if (t !== `not-applicable` && t !== `approved` && t !== `denied` && t !== `user-approval`) throw Error(`An approval policy must return an approval status, a boolean, or undefined.`);
	if (typeof e != `object` || !e) return t;
	let n = Reflect.get(e, `reason`);
	if (n !== void 0 && (typeof n != `string` || t !== `approved` && t !== `denied`)) throw Error(`Only approved and denied approval statuses accept a string reason.`);
	return t === `approved` || t === `denied` ? n === void 0 ? { type: t } : {
		type: t,
		reason: n
	} : { type: t };
}
function approvalDecision(e) {
	let t = normalizeApprovalStatus(e);
	let n = typeof t == `object` ? t.type : t;
	let r = typeof t == `object` ? t.reason : void 0;
	return n === `user-approval` ? {
		denied: !1,
		awaitsPerson: !0
	} : n === `denied` ? {
		denied: !0,
		reason: r
	} : n === `approved` ? {
		denied: !1,
		clearedBy: { policy: `approval` }
	} : { denied: !1 };
}
const NO_MEMORY = {
	pending: [],
	remembered: {}
};
const evaluationKey = Symbol.for(`eve.approval-evaluation`);
function approvalEvaluation(e) {
	return e[evaluationKey];
}
async function evaluateApproval(e, t, n = {}) {
	let { memory: r = NO_MEMORY, recheck: i = !1 } = n;
	let a = /* @__PURE__ */ new WeakMap();
	let scoped = (e) => JSON.stringify([t.toolName, e]);
	let o = Object.freeze({
		ask: (e) => {
			let t = Object.freeze({ type: `user-approval` });
			return a.set(t, {
				...e,
				key: scoped(e.key)
			}), t;
		},
		read: (e) => ({
			entry: r.remembered[scoped(e)],
			pending: r.pending.includes(scoped(e))
		}),
		recheck: i
	});
	let s = {
		...t,
		[evaluationKey]: o
	};
	let { asked: c, value: l } = await trackSteeredAsk(() => e(s));
	let u = approvalDecision(l);
	if (u.awaitsPerson !== !0) return u;
	let d = typeof l == `object` && l ? a.get(l) : void 0;
	return {
		...u,
		...c && { callerOnly: !0 },
		...d !== void 0 && { remember: d }
	};
}
function rememberDecisions(e, t) {
	if (t.length === 0) return e;
	let declinedLast = (e) => +(e.outcome === `declined`);
	let n = e;
	for (let { outcome: e, request: r } of [...t].sort((e, t) => e.at - t.at || declinedLast(e) - declinedLast(t))) {
		let { remember: t } = r;
		t !== void 0 && (n = {
			...n,
			[t.key]: {
				interactionId: r.interactionId,
				outcome: e,
				...t.state !== void 0 && { state: t.state }
			}
		});
	}
	return n;
}
function inheritApprovalContext(e, t) {
	let n = approvalEvaluation(e);
	return n === void 0 || approvalEvaluation(t) === n ? t : {
		...t,
		[evaluationKey]: n
	};
}
function scopeApprovalEvaluation(e, t) {
	let n = approvalEvaluation(e);
	if (n === void 0) return e;
	let scoped = (e) => JSON.stringify([t, e]);
	let r = Object.freeze({
		ask: (e) => n.ask({
			...e,
			key: scoped(e.key)
		}),
		read: (e) => n.read(scoped(e)),
		recheck: n.recheck
	});
	return {
		...e,
		[evaluationKey]: r
	};
}
function isApprovalRecheck(e) {
	return approvalEvaluation(e)?.recheck === !0;
}
function announcementDigest(e, t) {
	return createHash(`sha256`).update(JSON.stringify([e, t])).digest(`base64url`).slice(0, 22);
}
function keptAnnouncements(e, t) {
	let n = new Set(t.flatMap((e) => e.role === `user` ? [announcementDigest(e.kind, e.content)] : []));
	let r = Object.entries(e.messages ?? {}).filter(([, e]) => n.has(e));
	return r.length === 0 ? {} : {
		announcements: Object.fromEntries(r.flatMap(([t]) => {
			let n = e.announcements?.[t];
			return n === void 0 ? [] : [[t, n]];
		})),
		messages: Object.fromEntries(r)
	};
}
const REMOTE_URL = /^https?:\/\//i;
function estimateTokens(e) {
	let { bytes: t, mediaTokens: n } = isPlainArray(e) ? measureArray(e) : isPlainRecord(e) ? measureRecord(e) : measure(e);
	return Math.ceil(t / 4) + n;
}
function isPlainArray(e) {
	return Array.isArray(e) && !(`toJSON` in e);
}
function isPlainRecord(e) {
	if (typeof e != `object` || !e || `toJSON` in e) return !1;
	let t = Object.getPrototypeOf(e);
	return (t === Object.prototype || t === null) && !isOpaqueProviderPart(e) && estimateFilePartTokens(e) === void 0;
}
function measureRecord(e) {
	let t = Object.create(null);
	let n = 0;
	let r = 0;
	for (let [i, a] of Object.entries(e)) {
		if (!isPlainArray(a)) {
			t[i] = a;
			continue;
		}
		t[i] = [];
		let e = measureArray(a);
		n += e.bytes - 2, r += e.mediaTokens;
	}
	let i = measure(t);
	return {
		bytes: n + i.bytes,
		mediaTokens: r + i.mediaTokens
	};
}
const NULL_ITEM = {
	bytes: 4,
	mediaTokens: 0
};
const itemMeasurements = /* @__PURE__ */ new WeakMap();
function measureArray(e) {
	let t = 2 + Math.max(0, e.length - 1);
	let n = 0;
	for (let r of e) {
		let e = measureItem(r);
		t += e.bytes, n += e.mediaTokens;
	}
	return {
		bytes: t,
		mediaTokens: n
	};
}
function measureItem(e) {
	if (typeof e != `object` || !e) return measureArrayItem(e);
	let t = itemMeasurements.get(e);
	if (t !== void 0) return t;
	let n = measureArrayItem(e);
	return isDeeplyFrozenData(e) && itemMeasurements.set(e, n), n;
}
function measureArrayItem(e) {
	let t = measure(e);
	return t.bytes === 0 ? NULL_ITEM : t;
}
function measure(e) {
	let t = 0;
	let n = JSON.stringify(e, (e, n) => {
		if (isOpaqueProviderPart(n)) return withoutEncryptedContent(n);
		let r = estimateFilePartTokens(n);
		if (r === void 0) return n;
		t += r;
		let { mediaType: i, type: a } = n;
		return {
			mediaType: i,
			type: a
		};
	});
	return {
		bytes: Buffer.byteLength(n ?? ``),
		mediaTokens: t
	};
}
function isOpaqueProviderPart(e) {
	if (typeof e != `object` || !e) return !1;
	let t = e;
	return t.type === `custom` && t.providerOptions !== null && typeof t.providerOptions == `object`;
}
function withoutEncryptedContent(e) {
	return {
		...e,
		providerOptions: Object.fromEntries(Object.entries(e.providerOptions).map(([e, t]) => [e, typeof t == `object` && t ? Object.fromEntries(Object.entries(t).filter(([e]) => e !== `encryptedContent`)) : t]))
	};
}
function estimateFilePartTokens(e) {
	if (typeof e != `object` || !e) return;
	let t = e;
	if (t.type === `image` && t.image !== void 0) return estimateFileDataTokens(t.image, typeof t.mediaType == `string` ? t.mediaType : `image/*`);
	if (!(t.type !== `file` && t.type !== `media` || typeof t.mediaType != `string`)) return estimateFileDataTokens(t.data, t.mediaType);
}
function estimateFileDataTokens(e, t) {
	if (isSandboxRefUrl(e)) return estimateSandboxRefTokens(e);
	if (e instanceof URL) return estimateRemoteTokens(t);
	if (isTaggedFileData(e)) switch (e.type) {
		case `data`: return estimateInlineTokens(e.data, t);
		case `url`: return isSandboxRefUrl(e.url) ? estimateSandboxRefTokens(e.url) : estimateRemoteTokens(t);
		case `reference`: return estimateRemoteTokens(t);
		default: return;
	}
	return estimateInlineTokens(e, t);
}
function estimateSandboxRefTokens(e) {
	let t = decodeSandboxRef(e);
	return inlinesSandboxRefAsBytes(t) ? estimateMediaTokens(t) : void 0;
}
function isTaggedFileData(e) {
	return typeof e == `object` && !!e && !(e instanceof Uint8Array) && !(e instanceof ArrayBuffer) && typeof e.type == `string`;
}
function estimateRemoteTokens(e) {
	return e.startsWith(`image/`) ? estimateMediaTokens({
		mediaType: e,
		size: 0
	}) : void 0;
}
function estimateInlineTokens(e, t) {
	if (typeof e == `string`) {
		if (REMOTE_URL.test(e)) return estimateRemoteTokens(t);
		let n = e.startsWith(`data:`) ? e.slice(e.indexOf(`,`) + 1) : e;
		let r = Math.floor(n.length * 3 / 4);
		return estimateMediaTokens(withHeaderMetadata(base64Header(n), t, r));
	}
	if (e instanceof Uint8Array || e instanceof ArrayBuffer) {
		let n = e instanceof Uint8Array ? e : new Uint8Array(e);
		return estimateMediaTokens(withHeaderMetadata(n, t, n.byteLength));
	}
}
function base64Header(e) {
	return Buffer.from(e.slice(0, 98304), `base64`);
}
function withHeaderMetadata(e, t, n) {
	return t.startsWith(`image/`) ? {
		...readImageDimensions(e),
		mediaType: t,
		size: n
	} : {
		mediaType: t,
		size: n
	};
}
const DEFAULT_ESTIMATE_RATIO = 1.6;
function estimateRatio(e) {
	return e.estimateRatio ?? DEFAULT_ESTIMATE_RATIO;
}
function estimateScale(e) {
	return e.estimateRatio !== void 0 && Number.isFinite(e.estimateRatio) && e.estimateRatio > 1 ? Math.min(DEFAULT_ESTIMATE_RATIO, e.estimateRatio) : 1;
}
function getInputTokenCount(e, t, n = 0, r = 0) {
	let i = t.lastKnownInputTokens;
	let a = t.lastKnownPromptMessageCount;
	let o = estimateScale(t);
	if (i === void 0 || a === void 0 || !Number.isInteger(a) || a < 0 || a > e.length) return Math.ceil((estimateTokens(e) + n) * o);
	let s = e.slice(a);
	return i + (s.length === 0 ? 0 : Math.ceil(estimateTokens(s) * o)) + Math.max(0, n - r);
}
function withoutPromptMeasurement(e) {
	let { lastKnownInputTokens: t, lastKnownPromptMessageCount: n, measurementsByModel: r, ...i } = e;
	return i;
}
function withPromptMeasurement(e, t) {
	let { recentRewrite: n, requestEnvelopeTokens: r, ...i } = withoutPromptMeasurement(e);
	let { measurementsByModel: a } = e;
	if (t.inputTokens === void 0 || t.promptMessageCount === void 0) return a === void 0 ? i : {
		...i,
		measurementsByModel: a
	};
	let { inputTokens: o } = t;
	let s = t.promptMessages === void 0 ? void 0 : estimateTokens(t.promptMessages) + (t.requestEnvelopeTokens ?? 0);
	let c = {
		inputTokens: t.inputTokens,
		promptMessageCount: t.promptMessageCount,
		...t.requestEnvelopeTokens !== void 0 && { requestEnvelopeTokens: t.requestEnvelopeTokens }
	};
	return {
		...i,
		...n === !0 && e.lastKnownInputTokens === void 0 && { recentRewrite: n },
		...s !== void 0 && s > 0 && o > 0 && { estimateRatio: o / s },
		lastKnownInputTokens: c.inputTokens,
		lastKnownPromptMessageCount: c.promptMessageCount,
		...c.requestEnvelopeTokens !== void 0 && { requestEnvelopeTokens: c.requestEnvelopeTokens },
		measurementsByModel: {
			...a,
			[t.modelId]: c
		}
	};
}
function withModelPromptMeasurement(e, t, n) {
	let r = e.measurementsByModel?.[t];
	if (r === void 0) return e;
	let { requestEnvelopeTokens: i, ...a } = e;
	let o = {
		...a,
		lastKnownInputTokens: r.inputTokens,
		lastKnownPromptMessageCount: r.promptMessageCount,
		...r.requestEnvelopeTokens !== void 0 && { requestEnvelopeTokens: r.requestEnvelopeTokens }
	};
	if (n !== void 0) {
		let t = getInputTokenCount(n.messages, o, n.requestEnvelopeTokens, r.requestEnvelopeTokens);
		if (getInputTokenCount(n.messages, e, n.requestEnvelopeTokens, e.requestEnvelopeTokens) > t) return e;
	}
	return o;
}
function changeHistory(e, t) {
	let n = applyChange(e, t);
	return n !== e && checksSessionEvents() && assertAnswersFollowCalls(n.history), n;
}
function applyChange(e, t) {
	if (`append` in t) return t.append.length === 0 ? e : {
		...e,
		history: validateHarnessModelMessages([...e.history, ...t.append])
	};
	if (`extend` in t) {
		let n = validateHarnessModelMessages(t.extend);
		return assertKeeps(e.history, n), {
			...e,
			history: n
		};
	}
	if (`repaired` in t) return {
		...e,
		history: validateHarnessModelMessages(t.repaired)
	};
	let n = validateHarnessModelMessages(t.rewrite);
	let r = contextStorage.getStore();
	let i = r?.get(HistoryStateKey);
	return r !== void 0 && i !== void 0 && r.set(HistoryStateKey, keptAnnouncements(i, n)), {
		...e,
		compaction: withoutPromptMeasurement(e.compaction),
		history: n
	};
}
function assertKeeps(e, t) {
	if (!checksSessionEvents()) return;
	let n = 0;
	for (let [r, i] of e.entries()) {
		for (; n < t.length && !sameMessage(i, t[n]);) n += 1;
		if (n === t.length) throw Error(`History was extended from ${e.length} to ${t.length} messages without message ${r} (${i.role}). A change to earlier messages is a rewrite: use changeHistory(session, { rewrite }).`);
		n += 1;
	}
}
function answersFollowCalls(e) {
	let t = /* @__PURE__ */ new Set();
	let n = /* @__PURE__ */ new Set();
	for (let [r, i] of e.entries()) if (typeof i.content != `string`) {
		for (let e of i.content) if (e.type === `tool-call` && t.add(e.toolCallId), e.type === `tool-result`) {
			if (!t.has(e.toolCallId)) return `History message ${r} answers tool call ${e.toolCallId}, which no earlier message made.`;
			if (n.has(e.toolCallId)) return `History message ${r} answers tool call ${e.toolCallId} a second time.`;
			n.add(e.toolCallId);
		}
	}
}
function assertAnswersFollowCalls(e) {
	let t = answersFollowCalls(e);
	if (t !== void 0) throw Error(t);
}
function sameMessage(e, t) {
	return e === t || JSON.stringify(e) === JSON.stringify(t);
}
function interactionOpened(e) {
	let { audience: t, interactionId: n, origin: r, request: i, subject: a } = e;
	return fact(`interaction.opened`, {
		audience: t,
		interactionId: n,
		origin: r,
		request: i,
		subject: a
	});
}
function approvalOpened(e) {
	return interactionOpened({
		interactionId: e.interactionId,
		request: e.request,
		subject: { callId: e.call.callId }
	});
}
function signInInteractionId(e) {
	return e.attemptId ?? e.name;
}
function signInOpened(e, t) {
	return fact(`interaction.opened`, signInRequest(e, t));
}
function signInRequest(e, t) {
	let n = e.challenge;
	let r = defined({
		callbackUrl: e.hookUrl,
		displayName: n.displayName,
		expiresAt: n.expiresAt,
		grant: e.grant,
		instructions: n.instructions,
		name: e.name,
		principal: signInPrincipal(e.principal),
		url: n.url,
		userCode: n.userCode
	});
	let i = defined({
		kind: `sign-in`,
		link: n.url === void 0 ? void 0 : { url: n.url },
		prompt: t.prompt ?? n.instructions ?? `Authorization required for ${e.name}`,
		signIn: r
	});
	return defined({
		audience: e.principalId === void 0 ? void 0 : { principalIds: [e.principalId] },
		interactionId: signInInteractionId(e),
		origin: t.origin,
		request: i,
		subject: t.subject
	});
}
function signInPrincipal(e) {
	if (e !== void 0) return e.type === `app` ? { type: `app` } : e.issuer === void 0 ? {
		id: e.id,
		type: `user`
	} : {
		id: e.id,
		issuer: e.issuer,
		type: `user`
	};
}
function interactionSettled(e, t, n = {}) {
	let r = n.response === void 0 ? void 0 : defined({
		optionId: n.response.optionId,
		text: n.response.text
	});
	return fact(`interaction.settled`, {
		cause: n.cause,
		interactionId: e,
		outcome: t,
		reason: n.reason,
		response: r !== void 0 && Object.keys(r).length > 0 ? r : void 0
	});
}
function responseSubmitted(e) {
	let { deliveryId: t, interactionId: n, responseId: r, value: i } = e;
	return fact(`response.submitted`, {
		deliveryId: t,
		interactionId: n,
		responseId: r,
		value: i !== void 0 && Object.keys(i).length > 0 ? i : void 0
	});
}
function responseAdmitted(e) {
	return {
		type: `response.admitted`,
		data: { responseId: e }
	};
}
function responseSettled(e, t, n) {
	return fact(`response.settled`, {
		outcome: t,
		reason: n,
		responseId: e
	});
}
const FORWARDED_SHARE = /^(.+)_forwarded_\d+$/;
function forwardedShareId(e, t) {
	return t === 0 ? e : `${e}_forwarded_${t}`;
}
function forwardedFrom(e) {
	return FORWARDED_SHARE.exec(e)?.[1] ?? e;
}
function parseRelay(e) {
	if (typeof e != `object` || !e || Array.isArray(e)) return;
	let t = Reflect.get(e, `childContinuationToken`);
	if (typeof t != `string`) return;
	let n = { childContinuationToken: t };
	let r = Reflect.get(e, `inputSource`);
	if (r !== void 0) {
		if (typeof r != `string` || r.length === 0) return;
		n.inputSource = r;
	}
	let i = Reflect.get(e, `childSessionInbox`);
	if (i !== void 0) {
		if (!isSessionInboxAddress(i)) return;
		n.childSessionInbox = i;
	}
	let a = Reflect.get(e, `remote`);
	if (a !== void 0) {
		let e = parseRemoteAgentBinding(a);
		if (e === void 0) return;
		n.remote = e;
	}
	let o = Reflect.get(e, `workflowAsk`);
	if (o !== void 0) {
		let e = isRecord(o) ? Reflect.get(o, `control`) : void 0;
		if (typeof e != `string` || e.length === 0) return;
		n.workflowAsk = { control: e };
	}
	let s = Reflect.get(e, `runId`);
	if (s !== void 0) {
		if (typeof s != `string` || s.length === 0) return;
		n.runId = s;
	}
	let c = Reflect.get(e, `receipts`);
	return isRecord(c) && Object.values(c).every((e) => typeof e == `string`) && (n.receipts = c), n;
}
function parseRemoteAgentBinding(e) {
	if (!isRecord(e)) return;
	let t = Reflect.get(e, `name`);
	let n = Reflect.get(e, `url`);
	let r = Reflect.get(e, `resolverId`);
	let i = Reflect.get(e, `forwardPrincipal`);
	let a = Reflect.get(e, `sessionId`);
	let o = Reflect.get(e, `dynamicBinding`);
	let s = Reflect.get(e, `earlierProtocol`);
	if ((s === void 0 || typeof s == `number` && Number.isInteger(s)) && typeof t == `string` && t && typeof n == `string` && n && typeof a == `string` && a && (r === void 0 || typeof r == `string` && r) && (i === void 0 || typeof i == `boolean`)) return {
		name: t,
		url: n,
		sessionId: a,
		...r !== void 0 && { resolverId: r },
		...i !== void 0 && { forwardPrincipal: i },
		...o !== void 0 && { dynamicBinding: o },
		...s !== void 0 && { earlierProtocol: s }
	};
}
function isRecord(e) {
	return typeof e == `object` && !!e && !Array.isArray(e);
}
const REQUESTS_KEY = `eve.runtime.hitl.requests`;
function readRequests(e) {
	let t = e?.[REQUESTS_KEY];
	return isObject(t) ? t : {};
}
function record(e) {
	return isObject(e) && !Array.isArray(e) ? e : {};
}
function readHitlState(e) {
	let t = readRequests(e);
	let n;
	return {
		signIns: Array.isArray(t.signIns) ? t.signIns : [],
		responders: record(t.responders),
		responderContext: record(t.responderContext),
		get relays() {
			return n ??= new Map(Object.entries(record(t.relays)).flatMap(([e, t]) => {
				let n = parseRelay(t);
				return n === void 0 ? [] : [[e, n]];
			}));
		}
	};
}
function holdsHitlRequests(e) {
	let t = e?.[REQUESTS_KEY];
	if (t === void 0) return !1;
	if (!isObject(t) || Array.isArray(t)) return !0;
	let { signIns: n, relays: r } = t;
	return n !== void 0 || r !== void 0 && (!isObject(r) || Object.keys(r).length > 0);
}
function writeHitlState(e, t, n) {
	let r = e.state?.[REQUESTS_KEY];
	if (t.signIns === void 0 && t.relays === void 0 && t.responders === void 0 && t.responderContext === void 0 && r !== void 0 && (!isObject(r) || Array.isArray(r))) return e;
	let i = readRequests(e.state);
	let a = readHitlState(e.state);
	let o = { ...i };
	let put = (e, t) => {
		Object.keys(t).length > 0 ? o[e] = t : delete o[e];
	};
	(t.signIns !== void 0 || n !== void 0 && a.signIns.length > 0) && put(`signIns`, resolveActiveAuthorizationChallenges(t.signIns ?? a.signIns).filter((e) => n?.interactions[signInInteractionId(e)]?.status !== `settled`));
	let kept = (e, t) => Object.fromEntries(Object.entries(e).filter(([e]) => t(e)));
	if (t.relays !== void 0 || n !== void 0 && a.relays.size > 0) {
		let e = {
			...record(i.relays),
			...t.relays
		};
		put(`relays`, kept(e, (t) => n === void 0 || parseRelay(e[t]) === void 0 || n.interactions[t]?.status === `open`));
	}
	let s = a.responders;
	if ((t.responders !== void 0 || n !== void 0) && (s = kept({
		...a.responders,
		...t.responders
	}, (e) => n === void 0 || (n.responses[e]?.status ?? `settled`) !== `settled`), put(`responders`, s)), t.responderContext !== void 0 || n !== void 0) {
		let e = n === void 0 ? void 0 : new Set(Object.values(s).flatMap(({ contextId: e }) => e === void 0 ? [] : [e]));
		let r = { ...a.responderContext };
		for (let [e, n] of Object.entries(t.responderContext ?? {})) n === void 0 ? delete r[e] : r[e] = n;
		put(`responderContext`, kept(r, (t) => e === void 0 || e.has(t)));
	}
	let c = { ...e.state };
	return delete c[REQUESTS_KEY], Object.keys(o).length > 0 && (c[REQUESTS_KEY] = o), {
		...e,
		state: Object.keys(c).length > 0 ? c : void 0
	};
}
function transition(e) {
	return e;
}
function unchangedBy(e, t) {
	return transition({
		events: e,
		turn: t
	});
}
function commitOf(e) {
	return e;
}
function commitTransitions(e) {
	return commitOf(e.flatMap((e) => e.events));
}
function joinCommits(e) {
	let t = [];
	for (let n of e) {
		let e = t.at(-1);
		Array.isArray(n) && Array.isArray(e) ? t[t.length - 1] = commitOf([...e, ...n]) : (!Array.isArray(n) || n.length > 0) && t.push(n);
	}
	return t;
}
function sessionView(e, t) {
	let n = readHitlState(t);
	return {
		projection: e,
		relayedRequestIds: new Set(n.relays.keys()),
		responders: n.responders,
		responderContext: n.responderContext,
		signIns: n.signIns.filter((t) => e.view.interactions[signInInteractionId(t)]?.status !== `settled`),
		turn: readTurnState(t)
	};
}
async function applyTransition(e, t, n, r) {
	return t.events.length > 0 && await n(commitOf(t.events), r), saveTransition(e, t);
}
function saveTransition(e, t) {
	let n = writeTurnState(writeHitlState(e, t), t.turn);
	if (t.history === void 0) return n;
	if (!(`history` in n)) throw Error(`A transition that changes history needs the session's history.`);
	return changeHistory(n, t.history);
}
function committedMessages(e) {
	return e.history !== void 0 && `append` in e.history ? e.history.append : [];
}
function dropClosedRecords(e, t) {
	return writeHitlState(e, {}, t.view);
}
function requestRun(e, t) {
	return commitOf([runRequested(e, t)]);
}
function startRun(e) {
	return commitOf([runStarted(e)]);
}
function retryRun(e) {
	let { usage: t, ...n } = e;
	return commitOf([fact(`model.retried`, n), ...t === void 0 ? [] : [runUsageRecorded(e.runId, t)]]);
}
function settleRun(e, t) {
	return commitOf([...t === void 0 ? [] : [fact(`content.completed`, t)], ...runSettledFacts(e)]);
}
function recordUsage$1(e) {
	return commitOf([fact(`usage.recorded`, {
		kind: e.kind,
		...e.callId !== void 0 && { owner: { callId: e.callId } },
		usage: e.usage
	})]);
}
function recordLateSpend(e) {
	return commitOf(e.map((e) => delegatedUsageFact(void 0, e)));
}
function taskSpend(e, t) {
	let n = t.settling.filter((e) => e.type === `call.settled`);
	let r = n.find((e) => e.data.callId === t.sourceCallId) ?? n[0];
	return transition({
		events: [r === void 0 ? {
			...delegatedUsageFact(void 0, t.spend),
			scope: { taskId: t.taskId }
		} : delegatedUsageFact(r.data.callId, t.spend)],
		turn: e.turn
	});
}
function lateTaskSpend(e, t) {
	return transition({
		events: t === void 0 ? [] : [delegatedUsageFact(void 0, t)],
		turn: e.turn
	});
}
const SINK = Symbol.for(`eve.usageSink`);
const log = createLogger(`harness.usage-sink`);
async function withUsageSink(e, t) {
	let n = [];
	let r = await withContextScopeValue(SINK, {
		pending: n,
		publish: e
	}, t);
	return await Promise.all(n), r;
}
function withUsageCall(e, t) {
	let n = contextScopeValue(SINK);
	return n === void 0 ? t() : withContextScopeValue(SINK, {
		...n,
		callId: e
	}, t);
}
function withUsageInEffect(e) {
	let t = contextScopeValue(SINK);
	if (t === void 0) return e();
	let { callId: n, ...r } = t;
	return withContextScopeValue(SINK, {
		...r,
		inEffect: !0
	}, e);
}
async function recordUsage(e, t = {}) {
	let n = contextScopeValue(SINK);
	if (n === void 0) return;
	let r = usageOf(e);
	let i = n.publish(recordUsage$1({
		callId: n.callId,
		kind: t.kind ?? `auxiliary`,
		usage: r
	}));
	if (n.inEffect !== !0) return await i;
	n.pending.push(i.catch((e) => log.error(`recording usage failed`, { error: e })));
}
function addTokenUsage(e, t) {
	return {
		cacheReadTokens: e.cacheReadTokens + t.cacheReadTokens,
		cacheWriteTokens: e.cacheWriteTokens + t.cacheWriteTokens,
		costUsd: e.costUsd === void 0 && t.costUsd === void 0 ? void 0 : (e.costUsd ?? 0) + (t.costUsd ?? 0),
		inputTokens: e.inputTokens + t.inputTokens,
		outputTokens: e.outputTokens + t.outputTokens
	};
}
function sameTokenUsage(e, t) {
	return t !== void 0 && e.inputTokens === t.inputTokens && e.outputTokens === t.outputTokens && e.cacheReadTokens === t.cacheReadTokens && e.cacheWriteTokens === t.cacheWriteTokens && e.costUsd === t.costUsd;
}
function usageSince(e, t) {
	return t === void 0 ? e : {
		cacheReadTokens: e.cacheReadTokens - t.cacheReadTokens,
		cacheWriteTokens: e.cacheWriteTokens - t.cacheWriteTokens,
		costUsd: e.costUsd === void 0 ? void 0 : e.costUsd - (t.costUsd ?? 0),
		inputTokens: e.inputTokens - t.inputTokens,
		outputTokens: e.outputTokens - t.outputTokens
	};
}
const REPORTED_SESSION_USAGE_STATE_KEY = `eve.harness.reportedSessionUsage`;
const NO_USAGE = {
	cacheReadTokens: 0,
	cacheWriteTokens: 0,
	inputTokens: 0,
	outputTokens: 0
};
function sessionUsage(e) {
	return storedProjection(e.state).view.usage.total;
}
function turnUsage(e, t) {
	let n = NO_USAGE;
	for (let r of Object.values(e.runs)) {
		if (r.usage === void 0) continue;
		let { owner: i } = r;
		(`turnId` in i ? i.turnId : e.changes[i.changeId]?.turnId) === t && (n = addTokenUsage(n, r.usage));
	}
	return n;
}
function takeSessionUsageDelta(e) {
	let t = sessionUsage(e);
	return {
		delta: usageSince(t, reportedUsage(e.state)),
		session: withReported(e, t)
	};
}
function markUsageReported(e, t) {
	return withReported(e, addTokenUsage(reportedUsage(e.state), t));
}
function withModelUsage(e, t) {
	return {
		...e,
		usage: {
			byKind: { model: t },
			total: t
		}
	};
}
function reportedUsage(e) {
	return e?.[REPORTED_SESSION_USAGE_STATE_KEY] ?? NO_USAGE;
}
function withReported(e, t) {
	return {
		...e,
		state: {
			...e.state,
			[REPORTED_SESSION_USAGE_STATE_KEY]: t
		}
	};
}
function gatewayModelId(e) {
	try {
		return formatLanguageModelGatewayId(e);
	} catch {
		return;
	}
}
function extractTokenUsageDelta(e) {
	let t = e.usage;
	if (t !== void 0 || e.costUsd !== void 0) return {
		cacheReadTokens: t?.inputTokenDetails?.cacheReadTokens,
		cacheWriteTokens: t?.inputTokenDetails?.cacheWriteTokens,
		costUsd: e.costUsd,
		inputTokens: t?.inputTokens,
		outputTokens: t?.outputTokens
	};
}
function extractGatewayCostUsd(e) {
	let t = readGatewayMetadata(e)?.cost;
	if (typeof t == `number` && Number.isFinite(t)) return t;
	if (typeof t == `string`) {
		let e = Number(t);
		return Number.isFinite(e) ? e : void 0;
	}
}
function readGatewayMetadata(e) {
	let t = e?.gateway;
	return t && typeof t == `object` && !Array.isArray(t) ? t : void 0;
}
function modelUsageRecorder(e, t) {
	let { setAttributes: n } = e;
	if (n === void 0) return async () => {};
	let r = activeTurnId(e.position());
	let i = turnUsage(e.view().projection.view, r);
	let a = gatewayModelId(t);
	return async (t) => {
		let o = turnUsage(e.view().projection.view, r);
		let s = t.pendingUsage === void 0 ? o : addTokenUsage(o, t.pendingUsage);
		t.ifChanged && sameTokenUsage(s, i) || await n({
			"$eve.model": a,
			"$eve.input_tokens": s.inputTokens,
			"$eve.output_tokens": s.outputTokens,
			"$eve.cache_read_tokens": s.cacheReadTokens,
			"$eve.cache_write_tokens": s.cacheWriteTokens,
			"$eve.cost_usd": s.costUsd,
			"$eve.tool_count": t.tools
		});
	};
}
function resolveDecisionModel(e) {
	if (typeof e != `string`) return e;
	let t = localGatewayDecisionModel(e);
	if (t !== void 0) return t;
	let n = Reflect.get(globalThis, `AI_SDK_DEFAULT_PROVIDER`) ?? Reflect.get(dist_exports, `gateway`);
	let r = n == null ? void 0 : Reflect.get(n, `decisionModel`) ?? Reflect.get(n, `evaluationModel`);
	if (typeof r != `function`) return e;
	try {
		return r.call(n, e) ?? e;
	} catch {
		return e;
	}
}
function resolveAiSdkDecide() {
	let e = Reflect.get(dist_exports, `decide`) ?? Reflect.get(dist_exports, `experimental_decide`);
	if (typeof e != `function`) throw Error(`decide requires an installed "ai" package that exports decide or experimental_decide. Install a version of "ai" supported by eve, such as ai@^7.0.137.`);
	return e;
}
function decideWithMetadata({ model: e = "typesafe-ai/jev", state: t, questions: n, maxRetries: r, signal: i, providerOptions: a }, o) {
	let s = resolveAiSdkDecide();
	if (ensureAiSdkWarningLogger(), typeof e != `string` && typeof Reflect.get(e, `doDecide`) != `function` && typeof Reflect.get(e, `doEvaluate`) != `function`) throw TypeError(`decide requires a provider decision model implementation, not just its identity.`);
	return s({
		model: typeof e == `string` ? localGatewayDecisionModel(e) ?? e : e,
		state: t,
		questions: n,
		maxRetries: r,
		abortSignal: i,
		providerOptions: a,
		...o
	});
}
function decisionResults(e, t) {
	return Object.entries(e).flatMap(([e, n], r) => {
		let i = {
			question_index: r,
			question_name: e
		};
		if (`refused` in t) return t.refused.includes(e) ? [{
			...i,
			type: `refusal`
		}] : [];
		let a = t.answers[e];
		if (a?.type === `refusal`) return [{
			...i,
			type: `refusal`
		}];
		if (a?.type !== n.type) return [];
		if (n.type === `boolean` && typeof a.probability == `number`) return [{
			...i,
			type: `predicate`,
			probability: a.probability
		}];
		if (n.type === `choice` && typeof a.choice == `string`) {
			let e = {
				...i,
				type: `choice`,
				value: a.choice
			};
			let t = a.probabilities?.[a.choice];
			return typeof t == `number` && (e.probability = t), [e];
		}
		if (n.type === `score` && typeof a.score == `number`) {
			let e = n.criteria;
			return e.length < 2 || !e.every((e) => typeof e == `string`) ? [] : [{
				...i,
				type: `score`,
				value: a.score,
				levels: [...e]
			}];
		}
		return [];
	});
}
async function decideWithTracing(e, t) {
	let n = getInstrumentationRuntime();
	if (n === void 0) return decideWithMetadata(e);
	let r = contextStorage.getStore() ?? new ContextContainer();
	let i = readInstrumentationSessionContext(r);
	let a = r.get(SessionAgentKey)?.name ?? `eve`;
	let o = i.forwardedTracePolicy?.ceiling;
	let s = n.hooks.forTrace?.({
		agentName: a,
		...i.conversation
	}, { ceiling: o }) ?? n.hooks;
	let c = n.otelSettings;
	let l = n.decision;
	if (c === void 0 || l === void 0) return decideWithMetadata(e, { telemetry: aiSdkCapture(defaultContentCapture(i.conversation, o), s) });
	let u = r.get(SessionIdKey);
	let d = r.get(SessionKey)?.turn.id;
	let f = u === void 0 || d === void 0 ? void 0 : await n.readTurnTraceContext?.(u, d);
	let p = resolveInstrumentationTraceDecision(c, a, i.conversation, i.traceSeed, u === void 0 ? void 0 : readSessionTraceDecision(r, u));
	let m = p === void 0 ? void 0 : applyLiveDeliveryAudienceCeiling(p, i.audience, i.forwardedTracePolicy, i.conversation.environment);
	let h = z();
	let g = m?.action === `record`;
	let _ = {
		emit: g && h?.emit !== !1,
		recordInputs: g && m.recordInputs && h?.recordInputs !== !1,
		recordOutputs: g && m.recordOutputs && h?.recordOutputs !== !1
	};
	let v = withChannelAudience(G.active(), i.audience);
	u !== void 0 && (v = withOperationTraceContext(v, {
		sessionId: u,
		rootSessionId: i.parent?.rootSessionId,
		traceSessionId: resolveTraceRootSessionId(r, u)
	}));
	let y = resolveDecisionModel(e.model ?? "typesafe-ai/jev");
	let b = await l({
		modelId: typeof y == `string` ? y : y.modelId,
		provider: typeof y == `string` ? void 0 : y.provider,
		purpose: t,
		identity: u === void 0 || d === void 0 ? void 0 : eveTurnIdentity({
			sessionId: u,
			rootSessionId: i.parent?.rootSessionId,
			turnId: d
		}),
		agentName: c.functionId ?? a,
		capture: _,
		parent: f ?? i.traceSeed,
		context: v
	});
	let x = {
		integrations: [...getRegisteredTelemetryIntegrations({ excludeEveOtelIntegration: !0 })],
		...aiSdkCapture(b.capture, s)
	};
	try {
		let t = await b.run(() => decideWithMetadata({
			...e,
			model: y
		}, { telemetry: x }));
		return b.attributes({
			"gen_ai.response.id": t.response.id,
			"gen_ai.response.model": t.response.modelId,
			...gatewayCostAttributes(readGatewayCostData(t.providerMetadata) ?? {})
		}), await b.complete({
			output: decisionResults(e.questions, { answers: t.answers }),
			usage: {
				inputTokens: t.usage.inputTokens,
				outputTokens: t.usage.outputTokens
			}
		}), t;
	} catch (t) {
		throw await b.complete(re.isInstance(t) ? { output: decisionResults(e.questions, { refused: t.questionIds }) } : {
			failed: !0,
			errorCode: `decision_error`
		}), t;
	}
}
async function decideFor(e, t) {
	let n = await decideWithTracing(t, e);
	return await recordUsage({
		costUsd: extractGatewayCostUsd(n.providerMetadata),
		inputTokens: n.usage.inputTokens,
		outputTokens: n.usage.outputTokens
	}, { kind: `decision` }), {
		answers: n.answers,
		usage: {
			inputTokens: n.usage.inputTokens,
			outputTokens: n.usage.outputTokens,
			totalTokens: n.usage.totalTokens
		}
	};
}
function always() {
	return () => `user-approval`;
}
const STEERED_APPROVAL_POLICY = Symbol.for(`eve.approval.steered`);
const STEERED_ASKED = Symbol.for(`eve.approval.steeredAsked`);
async function trackSteeredAsk(e) {
	let t = { asked: !1 };
	return {
		value: await withContextScopeValue(STEERED_ASKED, t, e),
		asked: t.asked
	};
}
function markSteeredApprovalPolicy(e) {
	return Object.defineProperty(e, STEERED_APPROVAL_POLICY, { value: !0 }), e;
}
function isSteeredApprovalPolicy(e) {
	return typeof e == `function` && e[STEERED_APPROVAL_POLICY] === !0;
}
const MODEL_CALL = Symbol.for(`eve.modelCall`);
function withModelCall(e) {
	return withContextScopeValue(MODEL_CALL, !0, e);
}
function steeredModelCall(e = contextStorage.getStore()) {
	return contextScopeValue(MODEL_CALL) === !0 && (e?.get(SteeredByKey) ?? []).length > 0;
}
function turnSteeredMessage(e) {
	return `Another person's message joined this turn after its caller last spoke, so ${e} can't use the caller's identity. Ask the caller to confirm in this conversation, then try again.`;
}
function holdCallerIdentity(e, t, n = `connection "${e}"`) {
	if (steeredModelCall(t)) throw new ConnectionAuthorizationFailedError(e, {
		message: turnSteeredMessage(n),
		reason: `turn_steered`,
		retryable: !1
	});
}
export { NO_USAGE, addTokenUsage, always, announcementDigest, answersFollowCalls, applyTransition, approvalDecision, approvalOpened, changeHistory, commitOf, commitTransitions, committedMessages, decideFor, dropClosedRecords, estimateRatio, estimateScale, estimateTokens, evaluateApproval, extractGatewayCostUsd, extractTokenUsageDelta, forwardedFrom, forwardedShareId, gatewayModelId, getInputTokenCount, holdCallerIdentity, holdsHitlRequests, inheritApprovalContext, interactionOpened, interactionSettled, isApprovalRecheck, isSteeredApprovalPolicy, joinCommits, lateTaskSpend, markSteeredApprovalPolicy, markUsageReported, modelUsageRecorder, normalizeApprovalStatus, readHitlState, recordLateSpend, rememberDecisions, requestRun, requesterOnlyResponse, resolveApprovalPolicy, responseAdmitted, responseSettled, responseSubmitted, retryRun, sameResponder, saveTransition, scopeApprovalEvaluation, sessionUsage, sessionView, settleRun, signInInteractionId, signInOpened, signInRequest, startRun, steeredModelCall, takeSessionUsageDelta, taskSpend, transition, turnSteeredMessage, unchangedBy, usageSince, withModelCall, withModelPromptMeasurement, withModelUsage, withPromptMeasurement, withUsageCall, withUsageInEffect, withUsageSink };
