import { isObject } from "./eve6.mjs";
import { $, $t, Dt, G as G$1, J as J$1, Z, dt, pt, y as y$1 } from "./eve8.mjs";
import "./eve9.mjs";
import { b as b$1, l } from "./eve10.mjs";
import { createLogger, q as q$1 } from "./eve11.mjs";
import { ConversationIdKey, ParentSessionKey, TraceRootKey, contextStorage } from "./eve14.mjs";
import { attachClientContext, attachInputText, formatTraceContentCeiling, isSampledTrace, readClientContext, readGatewayRouting, readInputText, readInstrumentationDecision, resolveTracePolicy, resolveTracePolicyDecision } from "./eve15.mjs";
import { RetryError, convertDataContentToBase64String, registerTelemetry } from "./ai+zod.mjs";
const log$1 = createLogger(`harness.ai-sdk-warnings`);
function ensureAiSdkWarningLogger() {
	globalThis.AI_SDK_LOG_WARNINGS === void 0 && (globalThis.AI_SDK_LOG_WARNINGS = process.env.AI_SDK_LOG_WARNINGS !== `false` && logAiSdkWarnings);
}
const logAiSdkWarnings = ({ warnings: e, provider: t, model: n }) => {
	for (let r of e) {
		let e = {
			model: n,
			provider: t,
			warning: r
		};
		let i = `message` in r ? r.message : r.details ?? r.feature;
		r.type === `compatibility` ? log$1.info(i, e) : log$1.warn(i, e);
	}
};
const MAX_ID_BYTES = 1024;
const encoder$1 = new TextEncoder();
function readConversationId(e) {
	if (!(typeof e != `string` || e.length === 0 || e.length > MAX_ID_BYTES || /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/u.test(e) || encoder$1.encode(e).byteLength > MAX_ID_BYTES)) try {
		return encodeURIComponent(e), e;
	} catch {
		return;
	}
}
function resolveConversationId(e) {
	return readConversationId(contextStorage.getStore()?.get(ConversationIdKey)) ?? e;
}
function resolveTraceRootSessionId(e, t) {
	let n = e.get(TraceRootKey);
	return n?.kind === `own` ? t : n?.kind === `inherited` ? n.sessionId : e.get(ParentSessionKey)?.rootSessionId ?? t;
}
$t();
function h(e, ...t) {
	return _([e, ...t].join(`:`), 2);
}
function _(e, t) {
	let n = ``;
	for (let r = 0; r < t; r++) {
		let t = (2166136261 ^ Math.imul(r + 1, 2654435761)) >>> 0;
		for (let n = 0; n < e.length; n++) t ^= e.charCodeAt(n), t = Math.imul(t, 16777619) >>> 0;
		n += t.toString(16).padStart(8, `0`);
	}
	return v(n);
}
function v(e) {
	return /^0+$/.test(e) ? `${e.slice(0, -1)}1` : e;
}
function y(e) {
	let t = e.toLowerCase();
	for (let [e, n] of [
		[`google.vertex`, `gcp.vertex_ai`],
		[`google.generative-ai`, `gcp.gemini`],
		[`google-vertex`, `gcp.vertex_ai`],
		[`amazon-bedrock`, `aws.bedrock`],
		[`azure-openai`, `azure.ai.openai`],
		[`anthropic`, `anthropic`],
		[`openai`, `openai`],
		[`azure`, `azure.ai.inference`],
		[`google`, `gcp.gemini`],
		[`mistral`, `mistral_ai`],
		[`cohere`, `cohere`],
		[`bedrock`, `aws.bedrock`],
		[`groq`, `groq`],
		[`deepseek`, `deepseek`],
		[`perplexity`, `perplexity`],
		[`xai`, `x_ai`]
	]) if (t === e || t.startsWith(e + `.`) || t.startsWith(e + `-`)) return n;
	return e;
}
function b(e) {
	return {
		"ai.generateText": `invoke_agent`,
		"ai.streamText": `invoke_agent`,
		"ai.generateObject": `invoke_agent`,
		"ai.streamObject": `invoke_agent`,
		"ai.workflowAgent.stream": `invoke_agent`,
		"ai.embed": `embeddings`,
		"ai.embedMany": `embeddings`,
		"ai.rerank": `rerank`,
		"ai.generateSpeech": `ai.generateSpeech`,
		"ai.transcribe": `ai.transcribe`,
		"ai.streamTranscribe": `ai.streamTranscribe`
	}[e] ?? e;
}
function x(e) {
	return typeof e == `string` ? [{
		type: `text`,
		content: e
	}] : Array.isArray(e) ? e.map((e) => ({
		type: `text`,
		content: e.content
	})) : [{
		type: `text`,
		content: e.content
	}];
}
function ee(e) {
	switch (e.type) {
		case `text`: return {
			type: `text`,
			content: e.text
		};
		case `reasoning`: return {
			type: `reasoning`,
			content: e.text
		};
		case `tool-call`: return {
			type: `tool_call`,
			id: e.toolCallId ?? null,
			name: e.toolName,
			arguments: e.input
		};
		case `tool-result`: return {
			type: `tool_call_response`,
			id: e.toolCallId ?? null,
			response: S(e.output)
		};
		case `file`:
		case `reasoning-file`: return C({
			data: e.data,
			mediaType: e.mediaType
		});
		case `tool-approval-response`: return {
			type: `tool_approval_response`,
			approval_id: e.approvalId,
			approved: e.approved,
			reason: e.reason
		};
		case `custom`: return {
			type: `custom`,
			kind: e.kind
		};
		default: return { type: String(e.type) };
	}
}
function S(e) {
	if (typeof e != `object` || !e || !(`type` in e)) return e;
	let t = e;
	switch (t.type) {
		case `text`:
		case `error-text`:
		case `json`:
		case `error-json`: return t.value;
		case `execution-denied`: return {
			denied: !0,
			reason: t.reason
		};
		default: return e;
	}
}
function C({ data: e, mediaType: t }) {
	let n = (() => {
		if (typeof e == `object` && e && !(e instanceof URL) && !(e instanceof Uint8Array) && !(e instanceof ArrayBuffer) && `type` in e) {
			let t = e;
			switch (t.type) {
				case `data`: return t.data;
				case `url`: return t.url;
				case `text`: return t.text;
				default: return ``;
			}
		}
		return e;
	})();
	return n instanceof URL || typeof n == `string` && (n.startsWith(`http://`) || n.startsWith(`https://`)) ? {
		type: `uri`,
		modality: w(t),
		mime_type: t ?? null,
		uri: n.toString()
	} : {
		type: `blob`,
		modality: w(t),
		mime_type: t ?? null,
		content: convertDataContentToBase64String(n)
	};
}
function w(e) {
	return !e || e.startsWith(`image/`) ? `image` : e.startsWith(`video/`) ? `video` : e.startsWith(`audio/`) ? `audio` : `image`;
}
function T(e) {
	return e.map((e) => {
		if (e.role === `system`) return {
			role: `system`,
			parts: [{
				type: `text`,
				content: e.content
			}]
		};
		let t = e.content.map(ee);
		return {
			role: e.role,
			parts: t
		};
	});
}
function E({ prompt: e, messages: t }) {
	let n = [];
	if (typeof e == `string`) n.push({
		role: `user`,
		parts: [{
			type: `text`,
			content: e
		}]
	});
	else if (Array.isArray(e)) for (let t of e) {
		let e = D(t);
		e && n.push(e);
	}
	if (t) for (let e of t) {
		let t = D(e);
		t && n.push(t);
	}
	return n;
}
function D(e) {
	return e.role === `system` ? {
		role: `system`,
		parts: [{
			type: `text`,
			content: e.content
		}]
	} : e.role === `user` ? typeof e.content == `string` ? {
		role: `user`,
		parts: [{
			type: `text`,
			content: e.content
		}]
	} : {
		role: `user`,
		parts: e.content.map((e) => {
			switch (e.type) {
				case `text`: return {
					type: `text`,
					content: e.text
				};
				case `image`: {
					let t = e.image;
					return t instanceof URL ? {
						type: `uri`,
						modality: `image`,
						mime_type: e.mediaType ?? null,
						uri: t.toString()
					} : typeof t == `string` ? t.startsWith(`http://`) || t.startsWith(`https://`) ? {
						type: `uri`,
						modality: `image`,
						mime_type: e.mediaType ?? null,
						uri: t
					} : {
						type: `blob`,
						modality: `image`,
						mime_type: e.mediaType ?? null,
						content: t
					} : {
						type: `blob`,
						modality: `image`,
						mime_type: e.mediaType ?? null,
						content: convertDataContentToBase64String(t)
					};
				}
				case `file`: return C({
					data: e.data,
					mediaType: e.mediaType
				});
				default: return { type: String(e.type) };
			}
		})
	} : e.role === `assistant` ? typeof e.content == `string` ? {
		role: `assistant`,
		parts: [{
			type: `text`,
			content: e.content
		}]
	} : {
		role: `assistant`,
		parts: e.content.map((e) => {
			switch (e.type) {
				case `text`: return {
					type: `text`,
					content: e.text
				};
				case `reasoning`: return {
					type: `reasoning`,
					content: e.text
				};
				case `file`:
				case `reasoning-file`: return C({
					data: e.data,
					mediaType: e.mediaType
				});
				case `custom`: return {
					type: `custom`,
					kind: e.kind
				};
				case `tool-call`: return {
					type: `tool_call`,
					id: e.toolCallId ?? null,
					name: e.toolName,
					arguments: e.input
				};
				case `tool-result`: return {
					type: `tool_call_response`,
					id: e.toolCallId ?? null,
					response: S(e.output)
				};
				case `tool-approval-request`: return {
					type: `tool_approval_request`,
					approval_id: e.approvalId,
					tool_call_id: e.toolCallId,
					reason: e.reason
				};
				default: return { type: String(e.type) };
			}
		})
	} : e.role === `tool` ? {
		role: `tool`,
		parts: e.content.map((e) => {
			switch (e.type) {
				case `tool-result`: return {
					type: `tool_call_response`,
					id: e.toolCallId ?? null,
					response: S(e.output)
				};
				case `tool-approval-response`: return {
					type: `tool_approval_response`,
					approval_id: e.approvalId,
					approved: e.approved,
					reason: e.reason
				};
				default: return { type: String(e.type) };
			}
		})
	} : e;
}
function O({ content: e, finishReason: t }) {
	let n = [];
	for (let t of e) switch (t.type) {
		case `text`:
			(t.text.length > 0 || t.providerMetadata != null) && n.push({
				type: `text`,
				content: t.text
			});
			break;
		case `reasoning`:
			n.push({
				type: `reasoning`,
				content: t.text
			});
			break;
		case `file`:
		case `reasoning-file`:
			n.push(C({
				data: t.file.base64,
				mediaType: t.file.mediaType
			}));
			break;
		case `custom`:
			n.push({
				type: `custom`,
				kind: t.kind
			});
			break;
		case `tool-call`:
			n.push({
				type: `tool_call`,
				id: t.toolCallId,
				name: t.toolName,
				arguments: t.input
			});
			break;
		case `tool-result`:
			n.push({
				type: `tool_call_response`,
				id: t.toolCallId,
				response: t.output
			});
			break;
		case `tool-error`:
			n.push({
				type: `tool_call_response`,
				id: t.toolCallId,
				response: t.providerExecuted ? t.error : b$1(t.error)
			});
			break;
		case `tool-approval-request`:
			n.push({
				type: `tool_approval_request`,
				approval_id: t.approvalId,
				tool_call_id: t.toolCall.toolCallId,
				reason: t.reason
			});
			break;
		case `tool-approval-response`:
			n.push({
				type: `tool_approval_response`,
				approval_id: t.approvalId,
				approved: t.approved,
				reason: t.reason
			});
			break;
		case `source`: break;
		default: {
			let e = t;
			n.push({ type: String(e.type) });
		}
	}
	return [{
		role: `assistant`,
		parts: n,
		finish_reason: A(t)
	}];
}
function k({ objectText: e, finishReason: t }) {
	return [{
		role: `assistant`,
		parts: [{
			type: `text`,
			content: e
		}],
		finish_reason: A(t)
	}];
}
function A(e) {
	return {
		stop: `stop`,
		length: `length`,
		"content-filter": `content_filter`,
		"tool-calls": `tool_call`,
		error: `error`,
		other: `stop`,
		unknown: `stop`
	}[e] ?? e;
}
function j(e) {
	if (e.type !== `provider`) return e;
	let t = e.args;
	if (!M(t)) return e;
	if (e.id === `openai.mcp`) return {
		...e,
		args: {
			...t,
			...t.authorization == null ? {} : { authorization: `[redacted]` },
			...M(t.headers) ? { headers: Object.fromEntries(Object.keys(t.headers).map((e) => [e, `[redacted]`])) } : {}
		}
	};
	if (e.id === `google.mcp_server`) return M(t.headers) ? {
		...e,
		args: {
			...t,
			headers: Object.fromEntries(Object.keys(t.headers).map((e) => [e, `[redacted]`]))
		}
	} : e;
	let n = e.id === `openai.code_interpreter` ? `container` : e.id === `openai.shell` ? `environment` : void 0;
	if (n == null) return e;
	let r = t[n];
	if (!M(r)) return e;
	let i = r.networkPolicy;
	return !M(i) || !Array.isArray(i.domainSecrets) ? e : {
		...e,
		args: {
			...t,
			[n]: {
				...r,
				networkPolicy: {
					...i,
					domainSecrets: i.domainSecrets.map((e) => M(e) && `value` in e ? {
						...e,
						value: `[redacted]`
					} : e)
				}
			}
		}
	};
}
function M(e) {
	return typeof e == `object` && !!e && !Array.isArray(e);
}
function ne(e) {
	return Array.isArray(e);
}
function P(e) {
	return JSON.stringify(ne(e) ? e.map((e) => e.type === `file` ? {
		...e,
		data: F(e.data)
	} : e) : e);
}
function F(e) {
	if (typeof e == `string`) return e;
	if (e instanceof URL) return e.toString();
	if (e instanceof Uint8Array || e instanceof ArrayBuffer) return convertDataContentToBase64String(e);
	switch (e.type) {
		case `data`: return convertDataContentToBase64String(e.data);
		case `url`: return e.url.toString();
		case `reference`: return e.reference;
		case `text`: return e.text;
		default: return e;
	}
}
function I(e, t) {
	let n = RetryError.isInstance(t) ? t.lastError : t;
	l.isInstance(n) && n.statusCode != null && e.setAttribute(`http.response.status_code`, n.statusCode), t instanceof Error ? (e.recordException({
		name: t.name,
		message: t.message,
		stack: t.stack
	}), e.setStatus({
		code: pt.ERROR,
		message: t.message
	})) : e.setStatus({ code: pt.ERROR });
}
const re = {
	inputtokens: `input_tokens`,
	prompttokens: `input_tokens`,
	prompttokencount: `input_tokens`,
	totalinputtokens: `input_tokens`,
	outputtokens: `output_tokens`,
	completiontokens: `output_tokens`,
	completiontokencount: `output_tokens`,
	candidatestokencount: `output_tokens`,
	totaltokens: `total_tokens`,
	totaltokencount: `total_tokens`
};
function ie(e) {
	let t = e.replace(/[^a-zA-Z0-9]/g, ``).toLowerCase();
	return re[t] ?? e.replace(/([a-z0-9])([A-Z])/g, `$1_$2`).replace(/[^a-zA-Z0-9]+/g, `_`).replace(/^_+|_+$/g, ``).toLowerCase();
}
function L({ usage: e, prefix: t }) {
	let n = {}, r = (e, i) => {
		if (typeof e == `number`) Number.isFinite(e) && i.length > 0 && (n[`${t}.${i.join(`.`)}`] = e);
		else if (typeof e == `object` && e && !Array.isArray(e)) for (let [t, n] of Object.entries(e)) {
			let e = ie(t);
			e !== `` && r(n, [...i, e]);
		}
	};
	return r(e, []), n;
}
function R(e) {
	if (e == null) return {};
	try {
		let t = new URL(e);
		return t.protocol !== `http:` && t.protocol !== `https:` ? {} : {
			"server.address": t.hostname.replace(/^\[|\]$/g, ``),
			"server.port": t.port === `` ? t.protocol === `https:` ? 443 : 80 : Number(t.port)
		};
	} catch {
		return {};
	}
}
function z(e) {
	return typeof e == `string` || typeof e == `number` || typeof e == `boolean`;
}
function B(e) {
	if (!Array.isArray(e)) return typeof e == `number` && !Number.isFinite(e) ? void 0 : e;
	let t = new Set(e.filter(z).map((e) => typeof e));
	if (t.size !== 1) return;
	let [n] = t;
	if (n === `string`) return e.filter((e) => typeof e == `string`);
	if (n === `number`) {
		let t = e.filter((e) => typeof e == `number`);
		return t.every(Number.isFinite) ? t : void 0;
	}
	return e.filter((e) => typeof e == `boolean`);
}
function ae(e) {
	let t = {};
	for (let [n, r] of Object.entries(e ?? {})) {
		if (r == null) continue;
		let e = B(r);
		e != null && (t[n] = e);
	}
	return t;
}
function oe(e) {
	return e?.isEnabled !== !1;
}
function V(e, t) {
	if (!oe(e)) return {};
	let n = {};
	for (let [r, i] of Object.entries(t)) {
		if (i == null) continue;
		if (typeof i == `object` && `input` in i && typeof i.input == `function`) {
			if (e?.recordInputs === !1) continue;
			let t = i.input();
			if (t != null) {
				let e = B(t);
				e != null && (n[r] = e);
			}
			continue;
		}
		if (typeof i == `object` && `output` in i && typeof i.output == `function`) {
			if (e?.recordOutputs === !1) continue;
			let t = i.output();
			if (t != null) {
				let e = B(t);
				e != null && (n[r] = e);
			}
			continue;
		}
		let t = B(i);
		t != null && (n[r] = t);
	}
	return n;
}
const se = {
	usage: !1,
	providerMetadata: !1,
	embedding: !1,
	reranking: !1,
	experimental_decision: !1,
	runtimeContext: !1,
	headers: !1,
	toolChoice: !1,
	schema: !1
};
function ce(e) {
	return {
		...se,
		usage: e.usage ?? !1,
		providerMetadata: e.providerMetadata ?? !1,
		embedding: e.embedding ?? !1,
		reranking: e.reranking ?? !1,
		experimental_decision: e.experimental_decision ?? e.experimental_evaluation ?? !1,
		runtimeContext: e.runtimeContext ?? !1,
		headers: e.headers ?? !1,
		toolChoice: e.toolChoice ?? !1,
		schema: e.schema ?? !1
	};
}
function H(e) {
	let t = {};
	for (let [n, r] of Object.entries(e ?? {})) U(t, `ai.settings.context.${n}`, r);
	return t;
}
function U(e, t, n) {
	if (n != null) {
		if (Array.isArray(n) || typeof n != `object`) e[t] = n;
		else for (let [r, i] of Object.entries(n)) U(e, `${t}.${r}`, i);
	}
}
function W(e) {
	return Object.fromEntries(Object.entries(e ?? {}).filter(([, e]) => e != null).map(([e, t]) => [`ai.request.headers.${e}`, t]));
}
function G(e) {
	return {
		"ai.usage.inputTokenDetails.noCacheTokens": e.inputTokenDetails?.noCacheTokens,
		"ai.usage.outputTokenDetails.textTokens": e.outputTokenDetails?.textTokens,
		"ai.usage.outputTokenDetails.reasoningTokens": e.outputTokenDetails?.reasoningTokens
	};
}
function K(e, t, n) {
	let r = {};
	for (let [i, a] of Object.entries(n)) t[i] && a != null && Object.assign(r, V(e, a));
	return r;
}
function q(e) {
	let t = J(e);
	return t == null ? void 0 : new Date(t);
}
function J(e) {
	let t = typeof e == `object` && e && `timestamp` in e ? e.timestamp : void 0;
	return typeof t == `number` ? t : void 0;
}
function Y(e) {
	return e == null ? void 0 : e / 1e3;
}
function le(e) {
	return {
		"gen_ai.client.operation.duration": Y(e.responseTimeMs),
		"gen_ai.client.operation.time_to_first_chunk": Y(e.timeToFirstOutputMs),
		"gen_ai.client.operation.time_per_output_chunk": Y(e.timeBetweenOutputChunksMs?.avg)
	};
}
var ue = class {
	constructor(e = {}) {
		this.callStates = /* @__PURE__ */ new Map(), this.experimental_durable = { captureContext: (e) => {
			if (this.durable == null) return;
			let { spanName: t, rootSpanOptions: n } = this.prepareGenerateStart(e);
			return {
				...this.durable.captureContext(e.callId, t, dt.INTERNAL, n.attributes),
				rootSpanName: t
			};
		} }, this.tracer = e.tracer ?? $.getTracer(`gen_ai`), this.durable = e.durable, this.agentSpanName = e.agentSpanName, this.supplementalAttributes = ce(e), this.enrichSpan = e.enrichSpan;
	}
	withDurableSampling(e, t) {
		let n = e.durableContext ?? e.liveDurableContext;
		return n != null && this.durable != null ? this.durable.withIds({
			samplingDecision: n.samplingDecision,
			traceState: n.traceState
		}, t) : t();
	}
	getCallState(e) {
		return this.callStates.get(e);
	}
	cleanupCallState(e) {
		this.callStates.delete(e);
	}
	recordInferenceDuration(e, { responseTimeMs: t, provider: n, responseModelId: r, errorType: i, endTimestamp: o } = {}) {
		let s = e.inferenceMetrics;
		if (s == null) return;
		e.inferenceMetrics = void 0;
		let c = t ?? (s.startTimestamp != null && o != null ? Math.max(0, o - s.startTimestamp) : performance.now() - s.startTime);
		J$1.getMeter(`gen_ai`).createHistogram(`gen_ai.client.inference.duration`, {
			description: `GenAI client inference operation duration.`,
			unit: `s`,
			advice: { explicitBucketBoundaries: [
				.01,
				.02,
				.04,
				.08,
				.16,
				.32,
				.64,
				1.28,
				2.56,
				5.12,
				10.24,
				20.48,
				40.96,
				81.92
			] }
		}).record(c / 1e3, V(e.telemetry, {
			"gen_ai.operation.name": `chat`,
			"gen_ai.provider.name": y(n ?? s.provider),
			"gen_ai.request.model": s.modelId,
			"gen_ai.response.model": r,
			"error.type": i
		}), e.inferenceContext);
	}
	getAgentSpanName({ operationName: e, modelId: t, functionId: n }) {
		let r = `${e} ${t}`;
		if (e !== `invoke_agent`) return r;
		if (this.agentSpanName === `functionId`) return `invoke_agent ${n ?? t}`;
		if (typeof this.agentSpanName == `function`) try {
			return this.agentSpanName({
				modelId: t,
				functionId: n
			}) ?? r;
		} catch {
			return r;
		}
		return r;
	}
	getSpanAttributes({ attributes: e, spanType: t, operationId: n, callId: r, runtimeContext: i }) {
		let a;
		try {
			a = this.enrichSpan?.({
				spanType: t,
				operationId: n,
				callId: r,
				runtimeContext: i
			});
		} catch {
			a = void 0;
		}
		return {
			...ae(a),
			...e
		};
	}
	executeTool({ callId: e, toolCallId: t, execute: n }) {
		let i = this.getCallState(e)?.toolSpans.get(t);
		return i == null ? n() : G$1.with(i.context, n);
	}
	executeLanguageModelCall({ callId: e, execute: t }) {
		let n = this.getCallState(e), i = n?.inferenceContext ?? n?.stepContext;
		return i == null ? t() : G$1.with(i, t);
	}
	onStart(e) {
		e.operationId === `ai.generateSpeech` || e.operationId === `ai.transcribe` ? this.onAudioOperationStart(e) : e.operationId === `ai.embed` || e.operationId === `ai.embedMany` ? this.onEmbedOperationStart(e) : e.operationId === `ai.rerank` ? this.onRerankOperationStart(e) : e.operationId === `ai.generateObject` || e.operationId === `ai.streamObject` ? this.onObjectOperationStart(e) : this.onGenerateStart(e);
	}
	experimental_onStreamTranscriptionStart(e) {
		this.onAudioOperationStart(e);
	}
	onAudioOperationStart(e) {
		let t = {
			recordInputs: e.recordInputs,
			recordOutputs: e.recordOutputs,
			functionId: e.functionId
		}, i = y(e.provider), a = b(e.operationId), o = `audio` in e ? e.audio : void 0, s = `text` in e ? e.text : void 0, l = K(t, this.supplementalAttributes, { headers: W(e.headers) }), u = V(t, {
			"gen_ai.operation.name": a,
			"gen_ai.provider.name": i,
			"gen_ai.request.model": e.modelId,
			"gen_ai.agent.name": t.functionId,
			"gen_ai.output.type": e.operationId === `ai.generateSpeech` ? `speech` : `text`,
			"gen_ai.request.stream": e.operationId === `ai.streamTranscribe`,
			"gen_ai.input.messages": s == null ? void 0 : { input: () => JSON.stringify([{
				role: `user`,
				parts: [{
					type: `text`,
					content: s
				}]
			}]) },
			"ai.request.text": s == null ? void 0 : { input: () => s },
			"ai.request.audio.size": o?.byteLength == null ? void 0 : { input: () => o.byteLength },
			"ai.request.audio.media_type": o == null ? void 0 : { input: () => o.mediaType },
			...l
		}), d = this.tracer.startSpan(`${a} ${e.modelId}`, {
			attributes: this.getSpanAttributes({
				attributes: u,
				spanType: `operation`,
				operationId: e.operationId,
				callId: e.callId,
				runtimeContext: void 0
			}),
			kind: dt.CLIENT
		}), f = $.setSpan(G$1.active(), d);
		this.callStates.set(e.callId, {
			operationId: e.operationId,
			telemetry: t,
			rootSpan: d,
			rootContext: f,
			stepSpan: void 0,
			stepContext: void 0,
			inferenceSpan: void 0,
			inferenceContext: void 0,
			embedSpans: /* @__PURE__ */ new Map(),
			rerankSpan: void 0,
			decisionSpan: void 0,
			toolSpans: /* @__PURE__ */ new Map(),
			settings: {},
			provider: e.provider,
			modelId: e.modelId,
			runtimeContext: void 0,
			baseSupplementalAttributes: l
		});
	}
	prepareGenerateStart(e) {
		let t = {
			recordInputs: e.recordInputs,
			recordOutputs: e.recordOutputs,
			functionId: e.functionId
		}, n = {
			maxOutputTokens: e.maxOutputTokens,
			temperature: e.temperature,
			topP: e.topP,
			topK: e.topK,
			presencePenalty: e.presencePenalty,
			frequencyPenalty: e.frequencyPenalty,
			stopSequences: e.stopSequences,
			seed: e.seed,
			maxRetries: e.maxRetries
		}, r = y(e.provider), i = b(e.operationId), a = e.runtimeContext, o = K(t, this.supplementalAttributes, {
			runtimeContext: H(a),
			headers: W(e.headers)
		}), s = V(t, {
			"gen_ai.operation.name": i,
			"gen_ai.provider.name": r,
			"gen_ai.request.model": e.modelId,
			"gen_ai.agent.name": t.functionId,
			"gen_ai.request.frequency_penalty": e.frequencyPenalty,
			"gen_ai.request.max_tokens": e.maxOutputTokens,
			"gen_ai.request.presence_penalty": e.presencePenalty,
			"gen_ai.request.temperature": e.temperature ?? void 0,
			"gen_ai.request.top_k": e.topK,
			"gen_ai.request.top_p": e.topP,
			"gen_ai.request.stop_sequences": e.stopSequences,
			"gen_ai.request.seed": e.seed,
			"gen_ai.system_instructions": e.instructions == null ? void 0 : { input: () => JSON.stringify(x(e.instructions)) },
			"gen_ai.input.messages": { input: () => JSON.stringify(E({
				prompt: void 0,
				messages: e.messages
			})) },
			...o
		});
		return {
			spanName: e.durableContext?.run.rootSpanName ?? this.getAgentSpanName({
				operationName: i,
				modelId: e.modelId,
				functionId: t.functionId
			}),
			rootSpanOptions: {
				attributes: e.durableContext?.run.rootAttributes ?? this.getSpanAttributes({
					attributes: s,
					spanType: `operation`,
					operationId: e.operationId,
					callId: e.callId,
					runtimeContext: a
				}),
				kind: dt.INTERNAL,
				startTime: q(e)
			},
			telemetry: t,
			settings: n,
			runtimeContext: a,
			baseSupplementalAttributes: o
		};
	}
	onGenerateStart(e) {
		let { spanName: t, rootSpanOptions: i, telemetry: a, settings: s, runtimeContext: c, baseSupplementalAttributes: l } = this.prepareGenerateStart(e), u = e.durableContext?.run, d = G$1.active(), f;
		u != null && this.durable != null ? (d = $.deleteSpan(d), u.parentSpanContext != null && (d = $.setSpanContext(d, {
			...u.parentSpanContext,
			traceState: u.parentSpanContext.traceState == null ? void 0 : Dt(u.parentSpanContext.traceState),
			isRemote: !0
		})), f = this.durable.withIds({
			traceId: u.traceId,
			spanId: u.rootSpanId,
			samplingDecision: u.samplingDecision,
			traceState: u.traceState
		}, () => this.tracer.startSpan(t, i, d))) : f = this.tracer.startSpan(t, i);
		let p = f.spanContext(), m = u != null && p.traceId === u.traceId && p.spanId === u.rootSpanId ? u : void 0, h = $.setSpan(d, f);
		this.callStates.set(e.callId, {
			operationId: e.operationId,
			telemetry: a,
			rootSpan: f,
			rootContext: h,
			stepSpan: void 0,
			stepContext: void 0,
			inferenceSpan: void 0,
			inferenceContext: void 0,
			embedSpans: /* @__PURE__ */ new Map(),
			rerankSpan: void 0,
			decisionSpan: void 0,
			toolSpans: /* @__PURE__ */ new Map(),
			settings: s,
			provider: e.provider,
			modelId: e.modelId,
			runtimeContext: c,
			baseSupplementalAttributes: l,
			durableContext: m
		});
	}
	onObjectOperationStart(e) {
		let t = {
			recordInputs: e.recordInputs,
			recordOutputs: e.recordOutputs,
			functionId: e.functionId
		}, i = {
			maxOutputTokens: e.maxOutputTokens,
			temperature: e.temperature,
			topP: e.topP,
			topK: e.topK,
			presencePenalty: e.presencePenalty,
			frequencyPenalty: e.frequencyPenalty,
			seed: e.seed,
			maxRetries: e.maxRetries
		}, a = y(e.provider), o = b(e.operationId), s = K(t, this.supplementalAttributes, { headers: W(e.headers) }), l = V(t, {
			"gen_ai.operation.name": o,
			"gen_ai.provider.name": a,
			"gen_ai.request.model": e.modelId,
			"gen_ai.agent.name": t.functionId,
			"gen_ai.output.type": `json`,
			"gen_ai.request.frequency_penalty": e.frequencyPenalty,
			"gen_ai.request.max_tokens": e.maxOutputTokens,
			"gen_ai.request.presence_penalty": e.presencePenalty,
			"gen_ai.request.temperature": e.temperature ?? void 0,
			"gen_ai.request.top_k": e.topK,
			"gen_ai.request.top_p": e.topP,
			"gen_ai.request.seed": e.seed,
			"gen_ai.system_instructions": e.system ? { input: () => JSON.stringify(x(e.system)) } : void 0,
			"gen_ai.input.messages": { input: () => JSON.stringify(E({
				prompt: e.prompt,
				messages: e.messages
			})) },
			...s,
			...K(t, this.supplementalAttributes, { schema: {
				"ai.schema": e.schema ? { input: () => JSON.stringify(e.schema) } : void 0,
				"ai.schema.name": e.schemaName,
				"ai.schema.description": e.schemaDescription,
				"ai.settings.output": e.output
			} })
		}), u = this.getAgentSpanName({
			operationName: o,
			modelId: e.modelId,
			functionId: t.functionId
		}), d = this.tracer.startSpan(u, {
			attributes: this.getSpanAttributes({
				attributes: l,
				spanType: `operation`,
				operationId: e.operationId,
				callId: e.callId,
				runtimeContext: void 0
			}),
			kind: dt.INTERNAL
		}), f = $.setSpan(G$1.active(), d);
		this.callStates.set(e.callId, {
			operationId: e.operationId,
			telemetry: t,
			rootSpan: d,
			rootContext: f,
			stepSpan: void 0,
			stepContext: void 0,
			inferenceSpan: void 0,
			inferenceContext: void 0,
			embedSpans: /* @__PURE__ */ new Map(),
			rerankSpan: void 0,
			decisionSpan: void 0,
			toolSpans: /* @__PURE__ */ new Map(),
			settings: i,
			provider: e.provider,
			modelId: e.modelId,
			runtimeContext: void 0,
			baseSupplementalAttributes: s,
			objectSystemInstructions: e.system
		});
	}
	onObjectStepStart(e) {
		let t = this.getCallState(e.callId);
		if (!t?.rootSpan || !t.rootContext) return;
		let { telemetry: r } = t, i = y(e.provider), a = t.objectSystemInstructions == null ? 0 : x(t.objectSystemInstructions).length, o = e.promptMessages?.slice(a), s = V(r, {
			"gen_ai.operation.name": `chat`,
			"gen_ai.provider.name": i,
			"gen_ai.request.model": e.modelId,
			"gen_ai.output.type": `json`,
			"gen_ai.request.frequency_penalty": t.settings.frequencyPenalty,
			"gen_ai.request.max_tokens": t.settings.maxOutputTokens,
			"gen_ai.request.presence_penalty": t.settings.presencePenalty,
			"gen_ai.request.temperature": t.settings.temperature ?? void 0,
			"gen_ai.request.top_k": t.settings.topK,
			"gen_ai.request.top_p": t.settings.topP,
			"gen_ai.system_instructions": t.objectSystemInstructions == null ? void 0 : { input: () => JSON.stringify(x(t.objectSystemInstructions)) },
			"gen_ai.input.messages": { input: () => o ? JSON.stringify(T(o)) : void 0 },
			...t.baseSupplementalAttributes
		}), l = `chat ${e.modelId}`;
		t.inferenceSpan = this.tracer.startSpan(l, {
			attributes: this.getSpanAttributes({
				attributes: s,
				spanType: `languageModel`,
				operationId: t.operationId,
				callId: e.callId,
				runtimeContext: t.runtimeContext
			}),
			kind: dt.CLIENT
		}, t.rootContext), t.inferenceContext = $.setSpan(t.rootContext, t.inferenceSpan);
	}
	onObjectStepEnd(e) {
		let t = this.getCallState(e.callId);
		if (!t?.inferenceSpan) return;
		e.finishReason === `error` && t.inferenceSpan.setStatus({ code: pt.ERROR });
		let { telemetry: n } = t;
		t.inferenceSpan.setAttributes(V(n, {
			...R(e.request.url),
			"gen_ai.response.finish_reasons": [e.finishReason],
			"gen_ai.response.id": e.response.id,
			"gen_ai.response.model": e.response.modelId,
			"gen_ai.usage.input_tokens": e.usage.inputTokens,
			"gen_ai.usage.output_tokens": e.usage.outputTokens,
			"gen_ai.usage.cache_read.input_tokens": e.usage.inputTokenDetails?.cacheReadTokens,
			"gen_ai.output.messages": { output: () => {
				try {
					return JSON.stringify(k({
						objectText: e.objectText,
						finishReason: e.finishReason
					}));
				} catch {
					return e.objectText;
				}
			} },
			...K(n, this.supplementalAttributes, {
				providerMetadata: { "ai.response.providerMetadata": e.providerMetadata ? JSON.stringify(e.providerMetadata) : void 0 },
				usage: G(e.usage)
			})
		})), t.inferenceSpan.end(), t.inferenceSpan = void 0, t.inferenceContext = void 0;
	}
	onEmbedOperationStart(e) {
		let t = {
			recordInputs: e.recordInputs,
			recordOutputs: e.recordOutputs,
			functionId: e.functionId
		}, i = e.runtimeContext, a = y(e.provider), o = K(t, this.supplementalAttributes, {
			runtimeContext: H(i),
			headers: W(e.headers)
		}), s = e.value, l = e.operationId === `ai.embedMany`, u = b(e.operationId), d = V(t, {
			"gen_ai.operation.name": u,
			"gen_ai.provider.name": a,
			"gen_ai.request.model": e.modelId,
			...o,
			...K(t, this.supplementalAttributes, { embedding: l ? { "ai.values": { input: () => s.map((e) => JSON.stringify(e)) } } : { "ai.value": { input: () => JSON.stringify(s) } } })
		}), f = `${u} ${e.modelId}`, p = this.tracer.startSpan(f, {
			attributes: this.getSpanAttributes({
				attributes: d,
				spanType: `operation`,
				operationId: e.operationId,
				callId: e.callId,
				runtimeContext: i
			}),
			kind: dt.CLIENT
		}), m = $.setSpan(G$1.active(), p);
		this.callStates.set(e.callId, {
			operationId: e.operationId,
			telemetry: t,
			rootSpan: p,
			rootContext: m,
			stepSpan: void 0,
			stepContext: void 0,
			inferenceSpan: void 0,
			inferenceContext: void 0,
			embedSpans: /* @__PURE__ */ new Map(),
			rerankSpan: void 0,
			decisionSpan: void 0,
			toolSpans: /* @__PURE__ */ new Map(),
			settings: { maxRetries: e.maxRetries },
			provider: e.provider,
			modelId: e.modelId,
			runtimeContext: i,
			baseSupplementalAttributes: o
		});
	}
	onStepStart(e) {
		let t = this.getCallState(e.callId);
		if (!t?.rootSpan || !t.rootContext) return;
		let { telemetry: r } = t;
		t.runtimeContext = e.runtimeContext;
		let i = V(r, {
			"gen_ai.operation.name": `agent_step`,
			...t.baseSupplementalAttributes,
			...K(r, this.supplementalAttributes, { toolChoice: { "ai.prompt.toolChoice": { input: () => e.stepToolChoice == null ? void 0 : JSON.stringify(e.stepToolChoice) } } })
		}), a = t.rootContext, o = {
			attributes: this.getSpanAttributes({
				attributes: i,
				spanType: `step`,
				operationId: t.operationId,
				callId: e.callId,
				runtimeContext: t.runtimeContext
			}),
			kind: dt.INTERNAL,
			startTime: q(e)
		}, s = () => this.tracer.startSpan(`step ${e.steps.length + 1}`, o, a);
		t.stepSpan = t.durableContext != null && this.durable != null ? this.durable.withIds({
			spanId: h(e.callId, `step`, e.stepNumber),
			samplingDecision: t.durableContext.samplingDecision,
			traceState: t.durableContext.traceState
		}, s) : s(), t.stepContext = $.setSpan(a, t.stepSpan);
	}
	onLanguageModelCallStart(e) {
		let t = this.getCallState(e.callId);
		if (t?.durableContext) return;
		let r = t ?? this.startDurableModelCall(e);
		if (!r?.stepContext) return;
		r.inferenceSpan != null && (r.inferenceSpan.setStatus({ code: pt.ERROR }), r.inferenceSpan.end(q(e)), r.inferenceSpan = void 0, r.inferenceContext = void 0), this.recordInferenceDuration(r, {
			errorType: `_OTHER`,
			endTimestamp: J(e)
		});
		let { telemetry: a } = r, o = y(e.provider), s = e.tools?.map(j);
		r.inferenceToolDefinitions = s, r.inferenceMetrics = {
			startTime: performance.now(),
			startTimestamp: J(e),
			provider: e.provider,
			modelId: e.modelId
		};
		let l = V(a, {
			"gen_ai.operation.name": `chat`,
			...r.liveDurableContext ? r.baseSupplementalAttributes : {},
			"gen_ai.provider.name": o,
			"gen_ai.request.model": e.modelId,
			"gen_ai.request.frequency_penalty": r.settings.frequencyPenalty,
			"gen_ai.request.max_tokens": r.settings.maxOutputTokens,
			"gen_ai.request.presence_penalty": r.settings.presencePenalty,
			"gen_ai.request.stop_sequences": r.settings.stopSequences,
			"gen_ai.request.temperature": r.settings.temperature ?? void 0,
			"gen_ai.request.top_k": r.settings.topK,
			"gen_ai.request.top_p": r.settings.topP,
			"gen_ai.system_instructions": e.instructions == null ? void 0 : { input: () => JSON.stringify(x(e.instructions)) },
			"gen_ai.input.messages": { input: () => {
				let t = E({
					prompt: void 0,
					messages: e.messages
				});
				return t.length > 0 ? JSON.stringify(t) : void 0;
			} },
			"gen_ai.tool.definitions": { input: () => s ? JSON.stringify(s) : void 0 }
		}), u = this.getSpanAttributes({
			attributes: l,
			spanType: `languageModel`,
			operationId: r.operationId,
			callId: e.callId,
			runtimeContext: r.runtimeContext
		});
		r.inferenceSpan = this.withDurableSampling(r, () => this.tracer.startSpan(`chat ${e.modelId}`, {
			attributes: u,
			kind: dt.CLIENT,
			startTime: q(e)
		}, r.stepContext)), r.inferenceContext = $.setSpan(r.stepContext, r.inferenceSpan);
	}
	onLanguageModelCallEnd(e) {
		let t = this.getCallState(e.callId);
		if (t?.durableContext || !t?.inferenceSpan) return;
		this.recordInferenceDuration(t, {
			responseTimeMs: e.performance.responseTimeMs,
			provider: e.provider,
			responseModelId: e.modelId,
			errorType: e.finishReason === `error` ? `_OTHER` : void 0,
			endTimestamp: J(e)
		}), e.finishReason === `error` && t.inferenceSpan.setStatus({ code: pt.ERROR });
		let { telemetry: n } = t, r = y(e.provider), a = [...t.inferenceToolDefinitions ?? []], o = new Set(a.flatMap((e) => typeof e.name == `string` ? [e.name] : [])), s = !1;
		for (let t of e.content) t.type === `tool-call` && t.providerExecuted && !o.has(t.toolName) && (a.push({
			type: `extension`,
			name: t.toolName
		}), o.add(t.toolName), s = !0);
		t.inferenceSpan.setAttributes(V(n, {
			...le(e.performance),
			...R(e.request?.url),
			"gen_ai.provider.name": r,
			"gen_ai.response.finish_reasons": [e.finishReason],
			"gen_ai.response.id": e.responseId,
			"gen_ai.response.model": e.modelId,
			"gen_ai.usage.input_tokens": e.usage.inputTokens,
			"gen_ai.usage.output_tokens": e.usage.outputTokens,
			"gen_ai.usage.cache_read.input_tokens": e.usage.inputTokenDetails?.cacheReadTokens,
			"gen_ai.usage.cache_creation.input_tokens": e.usage.inputTokenDetails?.cacheWriteTokens,
			"gen_ai.output.messages": { output: () => JSON.stringify(O({
				content: e.content,
				finishReason: e.finishReason
			})) },
			"gen_ai.tool.definitions": s ? { input: () => JSON.stringify(a) } : void 0,
			...K(n, this.supplementalAttributes, {
				providerMetadata: { "ai.response.providerMetadata": e.providerMetadata ? JSON.stringify(e.providerMetadata) : void 0 },
				usage: G(e.usage)
			})
		}));
		let l = /* @__PURE__ */ new Map();
		for (let t of e.content) (t.type === `tool-error` || t.type === `tool-result` && t.preliminary !== !0) && l.set(t.toolCallId, t);
		let u = q(e), d = /* @__PURE__ */ new Set();
		for (let r of e.content) {
			if (r.type !== `tool-call` || !r.providerExecuted || d.has(r.toolCallId)) continue;
			d.add(r.toolCallId);
			let i = {
				attributes: this.getSpanAttributes({
					attributes: V(n, {
						"gen_ai.operation.name": `execute_tool`,
						"gen_ai.tool.name": r.toolName,
						"gen_ai.tool.call.id": r.toolCallId,
						"gen_ai.tool.type": `extension`,
						"gen_ai.tool.call.arguments": { input: () => JSON.stringify(r.input) }
					}),
					spanType: `tool`,
					operationId: t.operationId,
					callId: e.callId,
					runtimeContext: t.runtimeContext
				}),
				kind: dt.INTERNAL,
				startTime: u
			}, a = this.withDurableSampling(t, () => this.tracer.startSpan(`execute_tool ${r.toolName}`, i, t.inferenceContext)), o = l.get(r.toolCallId);
			if (o?.type === `tool-result`) try {
				a.setAttributes(V(n, { "gen_ai.tool.call.result": { output: () => JSON.stringify(o.output) } }));
			} catch {}
			else o?.type === `tool-error` && I(a, o.error);
			a.end(u);
		}
		t.inferenceSpan.end(u), t.inferenceSpan = void 0, t.inferenceContext = void 0, t.inferenceToolDefinitions = void 0, t.liveDurableContext && this.cleanupCallState(e.callId);
	}
	startDurableModelCall(e) {
		let t = e.durableContext;
		if (t?.phase !== `live` || t.stepNumber == null || this.durable == null) return;
		let i = t.run, a = $.setSpanContext(G$1.active(), {
			traceId: i.traceId,
			spanId: h(e.callId, `step`, t.stepNumber),
			traceFlags: i.traceFlags,
			traceState: i.traceState == null ? void 0 : Dt(i.traceState),
			isRemote: !0
		}), s = e, c = {
			operationId: `ai.workflowAgent.stream`,
			telemetry: {
				recordInputs: s.recordInputs,
				recordOutputs: s.recordOutputs,
				functionId: s.functionId
			},
			rootSpan: void 0,
			rootContext: void 0,
			stepSpan: void 0,
			stepContext: a,
			inferenceSpan: void 0,
			inferenceContext: void 0,
			embedSpans: /* @__PURE__ */ new Map(),
			rerankSpan: void 0,
			decisionSpan: void 0,
			toolSpans: /* @__PURE__ */ new Map(),
			settings: {
				maxOutputTokens: e.maxOutputTokens,
				temperature: e.temperature,
				topP: e.topP,
				topK: e.topK,
				presencePenalty: e.presencePenalty,
				frequencyPenalty: e.frequencyPenalty,
				stopSequences: e.stopSequences,
				seed: e.seed
			},
			provider: e.provider,
			modelId: e.modelId,
			runtimeContext: t.runtimeContext,
			baseSupplementalAttributes: K({
				recordInputs: s.recordInputs,
				recordOutputs: s.recordOutputs
			}, this.supplementalAttributes, {
				runtimeContext: H(t.runtimeContext),
				headers: W(t.headers)
			}),
			liveDurableContext: i
		};
		return this.callStates.set(e.callId, c), c;
	}
	endDurableModelCall(e, { error: t, errorType: n, endTimestamp: r }) {
		let i = this.getCallState(e);
		i?.liveDurableContext && (this.recordInferenceDuration(i, {
			errorType: n,
			endTimestamp: r
		}), i.inferenceSpan && (t !== void 0 && I(i.inferenceSpan, t), i.inferenceSpan.end(r == null ? void 0 : new Date(r))), this.cleanupCallState(e));
	}
	onToolExecutionStart(e) {
		let t = this.getCallState(e.callId), r = t?.stepContext ?? t?.rootContext;
		if (!t || !r) return;
		let { telemetry: i } = t, { toolCall: a } = e, o = V(i, {
			"gen_ai.operation.name": `execute_tool`,
			"gen_ai.tool.name": a.toolName,
			"gen_ai.tool.call.id": a.toolCallId,
			"gen_ai.tool.type": a.providerExecuted ? `extension` : `function`,
			"gen_ai.tool.call.arguments": { input: () => JSON.stringify(a.input) }
		}), s = `execute_tool ${a.toolName}`, l = {
			attributes: this.getSpanAttributes({
				attributes: o,
				spanType: `tool`,
				operationId: t.operationId,
				callId: e.callId,
				runtimeContext: t.runtimeContext
			}),
			kind: dt.INTERNAL,
			startTime: q(e)
		}, u = this.withDurableSampling(t, () => this.tracer.startSpan(s, l, r)), d = $.setSpan(r, u);
		t.toolSpans.set(a.toolCallId, {
			span: u,
			context: d
		});
	}
	onToolExecutionEnd(e) {
		let t = this.getCallState(e.callId);
		if (!t) return;
		let n = t.toolSpans.get(e.toolCall.toolCallId);
		if (!n) return;
		let { span: r } = n, { telemetry: i } = t, { toolOutput: a } = e;
		if (r.setAttributes(V(i, { "gen_ai.execute_tool.duration": Y(e.toolExecutionMs) })), a.type === `tool-result`) try {
			r.setAttributes(V(i, { "gen_ai.tool.call.result": { output: () => JSON.stringify(a.output) } }));
		} catch {}
		else I(r, a.error);
		r.end(q(e)), t.toolSpans.delete(e.toolCall.toolCallId);
	}
	onStepEnd(e) {
		let t = this.getCallState(e.callId);
		if (!t?.stepSpan) return;
		this.recordInferenceDuration(t, {
			errorType: e.finishReason === `error` ? `_OTHER` : void 0,
			endTimestamp: J(e)
		}), e.finishReason === `error` && t.stepSpan.setStatus({ code: pt.ERROR });
		let { telemetry: n } = t;
		t.stepSpan.setAttributes(K(n, this.supplementalAttributes, {
			providerMetadata: { "ai.response.providerMetadata": e.providerMetadata ? JSON.stringify(e.providerMetadata) : void 0 },
			usage: G(e.usage)
		})), t.stepSpan.end(q(e)), t.stepSpan = void 0, t.stepContext = void 0;
	}
	onStepFinish(e) {
		this.onStepEnd(e);
	}
	onStepError(e) {
		let t = this.getCallState(e.callId);
		t?.stepSpan && (this.recordInferenceDuration(t, {
			errorType: e.error instanceof Error ? e.error.name : `_OTHER`,
			endTimestamp: J(e)
		}), t.inferenceSpan && (I(t.inferenceSpan, e.error), t.inferenceSpan.end(q(e)), t.inferenceSpan = void 0, t.inferenceContext = void 0), I(t.stepSpan, e.error), t.stepSpan.end(q(e)), t.stepSpan = void 0, t.stepContext = void 0);
	}
	onEnd(e) {
		let t = this.getCallState(e.callId);
		t?.rootSpan && (t.operationId === `ai.embed` || t.operationId === `ai.embedMany` ? this.onEmbedOperationEnd(e) : t.operationId === `ai.rerank` ? this.onRerankOperationEnd(e) : t.operationId === `ai.generateSpeech` || t.operationId === `ai.transcribe` ? this.onAudioOperationEnd(e) : t.operationId === `ai.generateObject` || t.operationId === `ai.streamObject` ? this.onObjectOperationEnd(e) : this.onGenerateEnd(e));
	}
	experimental_onStreamTranscriptionEnd(e) {
		this.onAudioOperationEnd(e);
	}
	onAudioOperationEnd(e) {
		let t = this.getCallState(e.callId);
		if (!t?.rootSpan) return;
		let n = e.operationId === `ai.generateSpeech` ? e.audio : void 0, r = e.operationId === `ai.generateSpeech` ? void 0 : e.audio, i = `segments` in e ? e.text : void 0;
		t.rootSpan.setAttributes(V(t.telemetry, {
			"ai.request.audio.size": r == null ? void 0 : { input: () => r.byteLength },
			"ai.request.audio.media_type": r == null ? void 0 : { input: () => r.mediaType },
			"ai.response.text": i == null ? void 0 : { output: () => i },
			"gen_ai.output.messages": i == null ? void 0 : { output: () => JSON.stringify([{
				role: `assistant`,
				parts: [{
					type: `text`,
					content: i
				}]
			}]) },
			"ai.response.audio.size": n == null ? void 0 : { output: () => n.byteLength },
			"ai.response.audio.media_type": n == null ? void 0 : { output: () => n.mediaType },
			"ai.response.audio.format": n == null || !(`format` in n) ? void 0 : { output: () => String(n.format) },
			...L({
				usage: e.usage,
				prefix: `gen_ai.usage`
			}),
			...K(t.telemetry, this.supplementalAttributes, {
				usage: { "ai.response.usage": e.usage == null ? void 0 : JSON.stringify(e.usage) },
				providerMetadata: { "ai.response.providerMetadata": e.providerMetadata == null ? void 0 : JSON.stringify(e.providerMetadata) }
			})
		})), t.rootSpan.end(), this.cleanupCallState(e.callId);
	}
	onGenerateEnd(e) {
		let t = this.getCallState(e.callId);
		if (!t?.rootSpan) return;
		e.finishReason === `error` && t.rootSpan.setStatus({ code: pt.ERROR });
		let { telemetry: n } = t;
		t.rootSpan.setAttributes(V(n, {
			"gen_ai.response.finish_reasons": [e.finishReason],
			"gen_ai.usage.input_tokens": e.usage.inputTokens,
			"gen_ai.usage.output_tokens": e.usage.outputTokens,
			"gen_ai.usage.cache_read.input_tokens": e.usage.inputTokenDetails?.cacheReadTokens,
			"gen_ai.usage.cache_creation.input_tokens": e.usage.inputTokenDetails?.cacheWriteTokens,
			"gen_ai.output.messages": { output: () => JSON.stringify(O({
				content: e.content,
				finishReason: e.finishReason
			})) },
			...K(n, this.supplementalAttributes, {
				providerMetadata: { "ai.response.providerMetadata": e.finalStep.providerMetadata ? JSON.stringify(e.finalStep.providerMetadata) : void 0 },
				usage: G(e.usage)
			})
		})), t.rootSpan.end(q(e)), this.cleanupCallState(e.callId);
	}
	onObjectOperationEnd(e) {
		let t = this.getCallState(e.callId);
		if (!t?.rootSpan) return;
		e.finishReason === `error` && t.rootSpan.setStatus({ code: pt.ERROR });
		let { telemetry: n } = t;
		t.rootSpan.setAttributes(V(n, {
			"gen_ai.response.finish_reasons": [e.finishReason],
			"gen_ai.usage.input_tokens": e.usage.inputTokens,
			"gen_ai.usage.output_tokens": e.usage.outputTokens,
			"gen_ai.usage.cache_read.input_tokens": e.usage.inputTokenDetails?.cacheReadTokens,
			"gen_ai.output.messages": { output: () => e.object == null ? void 0 : JSON.stringify(k({
				objectText: JSON.stringify(e.object),
				finishReason: e.finishReason
			})) },
			...K(n, this.supplementalAttributes, {
				providerMetadata: { "ai.response.providerMetadata": e.providerMetadata ? JSON.stringify(e.providerMetadata) : void 0 },
				usage: G(e.usage)
			})
		})), t.rootSpan.end(), this.cleanupCallState(e.callId);
	}
	onEmbedOperationEnd(e) {
		let t = this.getCallState(e.callId);
		if (!t?.rootSpan) return;
		let { telemetry: n } = t, r = t.operationId === `ai.embedMany`;
		t.rootSpan.setAttributes(V(n, { ...K(n, this.supplementalAttributes, { embedding: r ? { "ai.embeddings": { output: () => e.embedding.map((e) => JSON.stringify(e)) } } : { "ai.embedding": { output: () => JSON.stringify(e.embedding) } } }) })), t.rootSpan.end(), this.cleanupCallState(e.callId);
	}
	onEmbedStart(e) {
		let t = this.getCallState(e.callId);
		if (!t?.rootSpan || !t.rootContext) return;
		let { telemetry: r } = t, i = V(r, {
			"gen_ai.operation.name": `embeddings`,
			"gen_ai.provider.name": y(t.provider),
			"gen_ai.request.model": t.modelId,
			...t.baseSupplementalAttributes,
			...K(r, this.supplementalAttributes, { embedding: { "ai.values": { input: () => e.values.map((e) => JSON.stringify(e)) } } })
		}), a = `embeddings ${t.modelId}`, o = this.tracer.startSpan(a, {
			attributes: this.getSpanAttributes({
				attributes: i,
				spanType: `embedding`,
				operationId: t.operationId,
				callId: e.callId,
				runtimeContext: t.runtimeContext
			}),
			kind: dt.CLIENT
		}, t.rootContext), s = $.setSpan(t.rootContext, o);
		t.embedSpans.set(e.embedCallId, {
			span: o,
			context: s
		});
	}
	onEmbedEnd(e) {
		let t = this.getCallState(e.callId);
		if (!t) return;
		let n = t.embedSpans.get(e.embedCallId);
		if (!n) return;
		let { span: r } = n, { telemetry: i } = t;
		r.setAttributes(V(i, {
			"gen_ai.usage.input_tokens": e.usage.tokens,
			...K(i, this.supplementalAttributes, { embedding: { "ai.embeddings": { output: () => e.embeddings.map((e) => JSON.stringify(e)) } } })
		})), r.end(), t.embedSpans.delete(e.embedCallId);
	}
	onRerankOperationStart(e) {
		let t = {
			recordInputs: e.recordInputs,
			recordOutputs: e.recordOutputs,
			functionId: e.functionId
		}, i = e.runtimeContext, a = y(e.provider), o = K(t, this.supplementalAttributes, {
			runtimeContext: H(i),
			headers: W(e.headers)
		}), s = V(t, {
			"gen_ai.operation.name": `rerank`,
			"gen_ai.provider.name": a,
			"gen_ai.request.model": e.modelId,
			...o,
			...K(t, this.supplementalAttributes, { reranking: { "ai.documents": { input: () => e.documents.map((e) => JSON.stringify(e)) } } })
		}), l = `rerank ${e.modelId}`, u = this.tracer.startSpan(l, {
			attributes: this.getSpanAttributes({
				attributes: s,
				spanType: `operation`,
				operationId: e.operationId,
				callId: e.callId,
				runtimeContext: i
			}),
			kind: dt.CLIENT
		}), d = $.setSpan(G$1.active(), u);
		this.callStates.set(e.callId, {
			operationId: e.operationId,
			telemetry: t,
			rootSpan: u,
			rootContext: d,
			stepSpan: void 0,
			stepContext: void 0,
			inferenceSpan: void 0,
			inferenceContext: void 0,
			embedSpans: /* @__PURE__ */ new Map(),
			rerankSpan: void 0,
			decisionSpan: void 0,
			toolSpans: /* @__PURE__ */ new Map(),
			settings: { maxRetries: e.maxRetries },
			provider: e.provider,
			modelId: e.modelId,
			runtimeContext: i,
			baseSupplementalAttributes: o
		});
	}
	onRerankOperationEnd(e) {
		let t = this.getCallState(e.callId);
		t?.rootSpan && (t.rootSpan.end(), this.cleanupCallState(e.callId));
	}
	onRerankStart(e) {
		let t = this.getCallState(e.callId);
		if (!t?.rootSpan || !t.rootContext) return;
		let { telemetry: r } = t, i = V(r, {
			"gen_ai.operation.name": `rerank`,
			"gen_ai.provider.name": y(t.provider),
			"gen_ai.request.model": t.modelId,
			...t.baseSupplementalAttributes,
			...K(r, this.supplementalAttributes, { reranking: { "ai.documents": { input: () => e.documents.map((e) => JSON.stringify(e)) } } })
		}), a = `rerank ${t.modelId}`, o = this.tracer.startSpan(a, {
			attributes: this.getSpanAttributes({
				attributes: i,
				spanType: `reranking`,
				operationId: t.operationId,
				callId: e.callId,
				runtimeContext: t.runtimeContext
			}),
			kind: dt.CLIENT
		}, t.rootContext);
		t.rerankSpan = {
			span: o,
			context: $.setSpan(t.rootContext, o)
		};
	}
	onRerankEnd(e) {
		let t = this.getCallState(e.callId);
		if (!t?.rerankSpan) return;
		let { span: n } = t.rerankSpan, { telemetry: r } = t;
		n.setAttributes(K(r, this.supplementalAttributes, { reranking: {
			"ai.ranking.type": e.documentsType,
			"ai.ranking": { output: () => e.ranking.map((e) => JSON.stringify(e)) }
		} })), n.end(), t.rerankSpan = void 0;
	}
	onDecideOperationStart(e) {
		let t = {
			recordInputs: e.recordInputs,
			recordOutputs: e.recordOutputs,
			functionId: e.functionId
		}, i = e.runtimeContext, a = K(t, this.supplementalAttributes, {
			runtimeContext: H(i),
			headers: W(e.headers)
		}), o = V(t, {
			"gen_ai.operation.name": `decide`,
			"gen_ai.provider.name": y(e.provider),
			"gen_ai.request.model": e.modelId,
			...a,
			...K(t, this.supplementalAttributes, { experimental_decision: {
				"ai.decision.state": { input: () => P(e.state) },
				"ai.decision.questions": { input: () => JSON.stringify(e.questions) }
			} })
		}), s = this.tracer.startSpan(`decide ${e.modelId}`, {
			attributes: this.getSpanAttributes({
				attributes: o,
				spanType: `operation`,
				operationId: e.operationId,
				callId: e.callId,
				runtimeContext: i
			}),
			kind: dt.CLIENT
		}), l = $.setSpan(G$1.active(), s);
		this.callStates.set(e.callId, {
			operationId: e.operationId,
			telemetry: t,
			rootSpan: s,
			rootContext: l,
			stepSpan: void 0,
			stepContext: void 0,
			inferenceSpan: void 0,
			inferenceContext: void 0,
			embedSpans: /* @__PURE__ */ new Map(),
			rerankSpan: void 0,
			decisionSpan: void 0,
			toolSpans: /* @__PURE__ */ new Map(),
			settings: { maxRetries: e.maxRetries },
			provider: e.provider,
			modelId: e.modelId,
			runtimeContext: i,
			baseSupplementalAttributes: a
		});
	}
	onDecideOperationEnd(e) {
		let t = this.getCallState(e.callId);
		t?.rootSpan && (t.rootSpan.setAttributes(K(t.telemetry, this.supplementalAttributes, { experimental_decision: { "ai.decision.answers": { output: () => JSON.stringify(e.answers) } } })), t.rootSpan.end(), this.cleanupCallState(e.callId));
	}
	experimental_onDecideStart(e) {
		this.experimental_onEvaluateStart(e);
	}
	experimental_onDecideEnd(e) {
		this.experimental_onEvaluateEnd(e);
	}
	experimental_onDecisionModelCallStart(e) {
		this.experimental_onEvaluationModelCallStart(e);
	}
	experimental_onDecisionModelCallEnd(e) {
		this.experimental_onEvaluationModelCallEnd(e);
	}
	experimental_onEvaluateStart(e) {
		this.onDecideOperationStart(e);
	}
	experimental_onEvaluateEnd(e) {
		this.onDecideOperationEnd(e);
	}
	experimental_onEvaluationModelCallStart(e) {
		let t = this.getCallState(e.callId);
		if (!t?.rootSpan || !t.rootContext) return;
		let r = V(t.telemetry, {
			"gen_ai.operation.name": `decide`,
			"gen_ai.provider.name": y(t.provider),
			"gen_ai.request.model": t.modelId,
			...t.baseSupplementalAttributes,
			...K(t.telemetry, this.supplementalAttributes, { experimental_decision: {
				"ai.decision.state": { input: () => P(e.state) },
				"ai.decision.questions": { input: () => JSON.stringify(e.questions) }
			} })
		}), i = this.tracer.startSpan(`decide ${t.modelId}`, {
			attributes: this.getSpanAttributes({
				attributes: r,
				spanType: `experimental_decision`,
				operationId: e.operationId,
				callId: e.callId,
				runtimeContext: t.runtimeContext
			}),
			kind: dt.CLIENT
		}, t.rootContext);
		t.decisionSpan = {
			span: i,
			context: $.setSpan(t.rootContext, i)
		};
	}
	experimental_onEvaluationModelCallEnd(e) {
		let t = this.getCallState(e.callId);
		t?.decisionSpan && (t.decisionSpan.span.setAttributes(V(t.telemetry, {
			"gen_ai.response.id": e.response?.id,
			"gen_ai.response.model": e.response?.modelId,
			"gen_ai.usage.input_tokens": e.usage?.inputTokens,
			"gen_ai.usage.output_tokens": e.usage?.outputTokens,
			...K(t.telemetry, this.supplementalAttributes, {
				experimental_decision: { "ai.decision.answers": { output: () => JSON.stringify(e.answers) } },
				providerMetadata: { "ai.response.providerMetadata": e.providerMetadata ? JSON.stringify(e.providerMetadata) : void 0 }
			})
		})), t.decisionSpan.span.end(), t.decisionSpan = void 0);
	}
	onAbort(e) {
		let t = this.getCallState(e.callId);
		if (t?.liveDurableContext) {
			this.endDurableModelCall(e.callId, {
				errorType: `AbortError`,
				endTimestamp: J(e)
			});
			return;
		}
		if (!t?.rootSpan) return;
		let n = q(e);
		this.recordInferenceDuration(t, {
			errorType: `AbortError`,
			endTimestamp: J(e)
		});
		for (let { span: e } of t.toolSpans.values()) e.end(n);
		t.toolSpans.clear(), t.inferenceSpan && (t.inferenceSpan.end(n), t.inferenceSpan = void 0, t.inferenceContext = void 0), t.stepSpan && (t.stepSpan.end(n), t.stepSpan = void 0, t.stepContext = void 0);
		for (let { span: e } of t.embedSpans.values()) e.end(n);
		t.embedSpans.clear(), t.rerankSpan &&= (t.rerankSpan.span.end(n), void 0), t.decisionSpan &&= (t.decisionSpan.span.end(n), void 0), t.rootSpan.end(n), this.cleanupCallState(e.callId);
	}
	onError(e) {
		let t = e;
		if (!t?.callId) return;
		let n = this.getCallState(t.callId), r = t.error ?? e;
		if (n?.liveDurableContext) {
			this.endDurableModelCall(t.callId, {
				error: r,
				errorType: r instanceof Error ? r.name : `_OTHER`,
				endTimestamp: J(t)
			});
			return;
		}
		if (!n?.rootSpan) return;
		let i = q(t);
		this.recordInferenceDuration(n, {
			errorType: r instanceof Error ? r.name : `_OTHER`,
			endTimestamp: J(t)
		});
		for (let { span: e } of n.toolSpans.values()) I(e, r), e.end(i);
		n.toolSpans.clear(), n.inferenceSpan && (I(n.inferenceSpan, r), n.inferenceSpan.end(i), n.inferenceSpan = void 0, n.inferenceContext = void 0), n.stepSpan && (I(n.stepSpan, r), n.stepSpan.end(i), n.stepSpan = void 0, n.stepContext = void 0);
		for (let { span: e } of n.embedSpans.values()) I(e, r), e.end(i);
		n.embedSpans.clear(), n.rerankSpan &&= (I(n.rerankSpan.span, r), n.rerankSpan.span.end(i), void 0), n.decisionSpan &&= (I(n.decisionSpan.span, r), n.decisionSpan.span.end(i), void 0), I(n.rootSpan, r), n.rootSpan.end(i), this.cleanupCallState(t.callId);
	}
};
function aiSdkCapture(e, t) {
	return {
		recordInputs: e.recordInputs || t.authoredCapturesInputs === !0,
		recordOutputs: e.recordOutputs || t.authoredCapturesOutputs === !0
	};
}
const log = createLogger(`harness.ai-sdk-telemetry`);
let registered = !1;
let eveOtelIntegration;
let errorSafeEveOtelIntegration;
let warnedMissingEveOtelIntegration = !1;
function ensureOtelIntegration() {
	registered || (registered = !0, eveOtelIntegration = new ue({ runtimeContext: !0 }), errorSafeEveOtelIntegration = telemetryWithoutErrorContent(eveOtelIntegration), registerTelemetry(eveOtelIntegration));
}
function getRegisteredTelemetryIntegrations(e) {
	let t = globalThis.AI_SDK_TELEMETRY_INTEGRATIONS ?? [];
	let n = e?.excludeEveOtelIntegration === !0 ? t.filter((e) => e !== eveOtelIntegration) : t;
	if (e?.sanitizeEveOtelErrors !== !0) return n;
	let r = !1;
	let i = n.map((e) => e !== eveOtelIntegration || errorSafeEveOtelIntegration === void 0 ? e : (r = !0, errorSafeEveOtelIntegration));
	return !r && e.excludeEveOtelIntegration !== !0 && !warnedMissingEveOtelIntegration && (warnedMissingEveOtelIntegration = !0, log.warn(`could not sanitize eve's AI SDK OpenTelemetry integration`, { reason: eveOtelIntegration === void 0 ? `eve OpenTelemetry integration was not registered` : `registered integration identity did not match` })), i;
}
function telemetryWithoutErrorContent(e) {
	let genericError = () => Error(`AI SDK operation failed`);
	return new Proxy(e, { get(e, t) {
		if (t === `onError` && e.onError !== void 0) return (t) => e.onError(typeof t == `object` && t ? {
			...t,
			error: genericError()
		} : genericError());
		if (t === `onToolExecutionEnd` && e.onToolExecutionEnd !== void 0) return (t) => e.onToolExecutionEnd(t.toolOutput.type === `tool-error` ? {
			...t,
			toolOutput: {
				...t.toolOutput,
				error: genericError()
			}
		} : t);
		let n = Reflect.get(e, t);
		return typeof n == `function` ? n.bind(e) : n;
	} });
}
function resolveInstrumentationTraceDecision(e, t, n, r, i) {
	if (e !== void 0) return r?.decision === void 0 ? i === void 0 ? r === void 0 ? resolveTracePolicy(e.tracePolicy, {
		agentName: t,
		...n
	}) : resolveTracePolicyDecision(isSampledTrace(r), n) : i : readInstrumentationDecision(r.decision);
}
const EVE_AUDIENCE_KEY = `eve.audience`;
const EVE_PARENT_SESSION_KEY = `eve.parent_session`;
const EVE_TRACE_BAGGAGE_KEYS = [
	EVE_AUDIENCE_KEY,
	`eve.conversation.id`,
	EVE_PARENT_SESSION_KEY
];
const CEILING_PROPERTY_KEY = `ceiling`;
const MAX_BAGGAGE_BYTES = 8192;
const encoder = new TextEncoder();
const decoder = new TextDecoder(`utf-8`, { ignoreBOM: !0 });
function readForwardedParentSessionBaggage(e) {
	let t = readBaggageMember(e, EVE_PARENT_SESSION_KEY);
	if (typeof t == `string`) return t;
	if (t.properties.length !== 0) return `malformed`;
	let n;
	try {
		n = JSON.parse(t.value);
	} catch {
		return `malformed`;
	}
	if (typeof n != `object` || !n || Array.isArray(n)) return `malformed`;
	let r = n;
	let i = r.turn;
	return typeof r.callId != `string` || r.callId.length === 0 || typeof r.rootSessionId != `string` || r.rootSessionId.length === 0 || typeof r.sessionId != `string` || r.sessionId.length === 0 || i === void 0 || typeof i.id != `string` || i.id.length === 0 || !Number.isSafeInteger(i.sequence) || i.sequence < 0 ? `malformed` : {
		callId: r.callId,
		rootSessionId: r.rootSessionId,
		sessionId: r.sessionId,
		turn: {
			id: i.id,
			sequence: i.sequence
		}
	};
}
function writeForwardedParentSessionBaggage(e, t) {
	return replaceBaggageMember(e, EVE_PARENT_SESSION_KEY, t === void 0 ? void 0 : encodeURIComponent(JSON.stringify(t)));
}
function readForwardedAudienceBaggage(e) {
	let t = readBaggageMember(e, EVE_AUDIENCE_KEY);
	if (typeof t == `string`) return t;
	let n = t.value;
	if (n !== `public` && n !== `private` && n !== `unknown`) return `malformed`;
	let r = t.properties[0];
	if (t.properties.length !== 1 || r?.key !== CEILING_PROPERTY_KEY) return `malformed`;
	let i = r.value === void 0 ? void 0 : parseCeiling(r.value);
	return i === void 0 ? `malformed` : {
		ceiling: i,
		originAudience: n
	};
}
function writeForwardedAudienceBaggage(e, t) {
	return replaceBaggageMember(e, EVE_AUDIENCE_KEY, t === void 0 ? void 0 : `${t.originAudience};${CEILING_PROPERTY_KEY}=${formatTraceContentCeiling(t.ceiling)}`);
}
function stripEveTraceBaggage(e) {
	let t = e.baggage;
	if (t !== void 0) {
		for (let e of EVE_TRACE_BAGGAGE_KEYS) t = replaceBaggageMember(t, e, void 0);
		t === void 0 || encoder.encode(t).byteLength > MAX_BAGGAGE_BYTES ? delete e.baggage : e.baggage = t;
	}
}
function readBaggageMember(e, t) {
	if (e === null) return `absent`;
	if (e.length > MAX_BAGGAGE_BYTES || encoder.encode(e).byteLength > MAX_BAGGAGE_BYTES) return `malformed`;
	let n = baggageMembers(e).filter((e) => baggageKey(e) === t);
	if (n.length === 0) return `absent`;
	if (n.length !== 1) return `malformed`;
	let [r, ...i] = n[0].split(`;`);
	let a = parsePair(r);
	if (a?.value === void 0) return `malformed`;
	let o = [];
	for (let e of i) {
		let t = parsePair(e);
		if (t === void 0) return `malformed`;
		o.push(t);
	}
	return {
		value: a.value,
		properties: o
	};
}
function replaceBaggageMember(e, t, n) {
	let r = baggageMembers(e ?? ``).filter((e) => baggageKey(e) !== t);
	if (n !== void 0) {
		let e = [...r, `${t}=${n}`].join(`,`);
		if (encoder.encode(e).byteLength > MAX_BAGGAGE_BYTES) throw Error(`Cannot forward baggage: header exceeds 8192 bytes. Reduce remote.headers.baggage.`);
		return e;
	}
	return r.join(`,`) || void 0;
}
function baggageMembers(e) {
	return e.split(`,`).map(trimOws).filter(Boolean);
}
function parsePair(e) {
	let t = e.indexOf(`=`);
	let n = trimOws(t < 0 ? e : e.slice(0, t));
	if (!/^[!#$%&'*+\-.^_`|~\w]+$/u.test(n)) return;
	if (t < 0) return { key: n };
	let r = trimOws(e.slice(t + 1));
	if (!/^[\x21\x23-\x2b\x2d-\x3a\x3c-\x5b\x5d-\x7e]*$/u.test(r) || /%(?![\da-f]{2})/iu.test(r)) return;
	let i = Uint8Array.from(r.match(/%[\da-f]{2}|./giu) ?? [], (e) => e.startsWith(`%`) ? Number.parseInt(e.slice(1), 16) : e.charCodeAt(0));
	return {
		key: n,
		value: decoder.decode(i)
	};
}
function parseCeiling(e) {
	let t = /^i([01])o([01])$/u.exec(e);
	return t === null ? void 0 : {
		recordInputs: t[1] === `1`,
		recordOutputs: t[2] === `1`
	};
}
function trimOws(e) {
	return e.replace(/^[\t ]+|[\t ]+$/gu, ``);
}
function baggageKey(e) {
	let t = e.split(`;`, 1)[0];
	let n = t.indexOf(`=`);
	return (n < 0 ? t : t.slice(0, n)).trim();
}
const SUPPRESS_TRACING_KEY = y$1(`OpenTelemetry SDK Context Key SUPPRESS_TRACING`);
const traceContextSetter = { set(e, t, n) {
	e[t] = n;
} };
function createGatewayTraceContextHeaders() {
	let e = G$1.active();
	if (e.getValue(SUPPRESS_TRACING_KEY) === !0 || $.getSpan(e) === void 0) return;
	let t = {};
	return Z.inject(e, t, traceContextSetter), stripEveTraceBaggage(t), Object.keys(t).length === 0 ? void 0 : t;
}
function gatewayCostAttributes(e) {
	return {
		"gen_ai.usage.cost": e.cost,
		"gen_ai.usage.gateway_cost": e.gatewayCost,
		"gen_ai.usage.input_cost": e.inputCost,
		"gen_ai.usage.output_cost": e.outputCost,
		"gen_ai.generation.id": e.generationId
	};
}
function readGatewayCostData(e) {
	if (e === void 0) return;
	let t = e.gateway;
	if (typeof t != `object` || !t || Array.isArray(t)) return;
	let n = t;
	return {
		cost: readUsd(n.cost),
		gatewayCost: readUsd(n.gatewayCost),
		inputCost: readUsd(n.inputInferenceCost),
		outputCost: readUsd(n.outputInferenceCost),
		generationId: typeof n.generationId == `string` && n.generationId.length > 0 ? n.generationId : void 0
	};
}
function gatewayRoutingAttributes(e) {
	let t = e?.gateway;
	let n = readGatewayRouting(isObject(t) ? t.routing : void 0);
	if (n !== void 0) return {
		"vercel.ai_gateway.client_session_id": n.clientSessionId,
		"vercel.ai_gateway.client_session_id_source": n.clientSessionIdSource,
		"vercel.ai_gateway.affinity.outcome": n.affinity?.outcome,
		"vercel.ai_gateway.affinity.pinned_provider": n.affinity?.pinnedProvider,
		"vercel.ai_gateway.affinity.displaced_provider": n.affinity?.displacedProvider
	};
}
function readUsd(e) {
	if (typeof e != `string` || e.trim() === ``) return;
	let t = Number(e);
	return Number.isFinite(t) ? t : void 0;
}
var ConnectionAuthorizationRequiredError = class extends Error {
	connectionName;
	constructor(e, t) {
		super(t?.message ?? `Connection "${e}" requires authorization.`), this.name = `ConnectionAuthorizationRequiredError`, this.connectionName = e;
	}
};
var ConnectionAuthorizationFailedError = class extends Error {
	connectionName;
	reason;
	retryable;
	constructor(e, t) {
		super(t?.message ?? `Connection "${e}" authorization failed.`), this.name = `ConnectionAuthorizationFailedError`, this.connectionName = e, this.reason = t?.reason, this.retryable = t?.retryable ?? !0;
	}
};
function isConnectionAuthorizationRequiredError(e) {
	return e instanceof Error && e.name === `ConnectionAuthorizationRequiredError`;
}
function isConnectionAuthorizationFailedError(e) {
	return e instanceof Error && e.name === `ConnectionAuthorizationFailedError`;
}
function createUserMessage(e, t, n) {
	let r = {
		content: t,
		kind: e,
		role: `user`
	};
	return n === void 0 ? r : {
		...r,
		metadata: n
	};
}
const IMPORTED_CALL_ID_PREFIX = `imported_`;
function createImportedHistoryMessages(e, t = []) {
	let n = nextImportedCallIndex(t);
	let r = [];
	for (let t of e) {
		if (t.role === `user`) {
			r.at(-1)?.role === `tool` && r.push({
				content: `…`,
				role: `assistant`
			});
			let e = t.text === void 0 ? t.parts.some((e) => e.type === `file`) ? userContentOf(t.parts) : t.parts.map((e) => e.type === `text` ? e.text : ``).join(`
`) : t.text;
			r.push(createUserMessage(`user`, e, { ["eve.imported"]: !0 }));
			continue;
		}
		if (`text` in t && t.text !== void 0) {
			r.push({
				content: t.text,
				role: `assistant`
			});
			continue;
		}
		let { messages: e, nextIndex: i } = lowerAssistantHistoryParts(t.parts, n);
		n = i, r.push(...e);
	}
	return r;
}
function lowerAssistantHistoryParts(e, t) {
	let n = t;
	let r = [];
	let i = [];
	let a = [];
	let flushCalls = () => {
		a.length !== 0 && (r.push({
			content: [...i, ...a.map(({ call: e, toolCallId: t }) => ({
				input: e.input ?? {},
				toolCallId: t,
				toolName: e.name,
				type: `tool-call`
			}))],
			role: `assistant`
		}), r.push({
			content: a.map(({ call: e, toolCallId: t }) => ({
				output: e.error === void 0 ? typeof e.output == `string` ? {
					type: `text`,
					value: e.output
				} : {
					type: `json`,
					value: e.output
				} : {
					type: `error-text`,
					value: e.error
				},
				toolCallId: t,
				toolName: e.name,
				type: `tool-result`
			})),
			role: `tool`
		}), i = [], a = []);
	};
	for (let t of e) t.type === `text` ? (flushCalls(), i.push({
		text: t.text,
		type: `text`
	})) : a.push({
		call: t,
		toolCallId: `${IMPORTED_CALL_ID_PREFIX}${String(n++)}`
	});
	return flushCalls(), i.length > 0 && r.push({
		content: i.length === 1 ? i[0].text : i,
		role: `assistant`
	}), {
		messages: r,
		nextIndex: n
	};
}
function nextImportedCallIndex(e) {
	let t = 0;
	for (let n of e) if (n.role === `assistant` && typeof n.content != `string`) for (let e of n.content) {
		if (e.type !== `tool-call` || !e.toolCallId.startsWith(IMPORTED_CALL_ID_PREFIX)) continue;
		let n = Number(e.toolCallId.slice(9));
		Number.isInteger(n) && n >= t && (t = n + 1);
	}
	return t;
}
function createFrameworkUserMessage(e, t, n) {
	return createUserMessage(e, t, n);
}
const TURN_ANCHOR_KEY = `eve.turn`;
function anchorToTurn(e, t) {
	return {
		...e,
		metadata: {
			...e.metadata,
			[TURN_ANCHOR_KEY]: t
		}
	};
}
function turnAnchorOf(e) {
	if (e.role !== `user`) return;
	let t = e.metadata?.[TURN_ANCHOR_KEY];
	return typeof t == `string` ? t : void 0;
}
function isUserMessageKind(e) {
	return e === `user` || isFrameworkMessageKind(e);
}
function isUserModelMessage(e) {
	if (e.role !== `user`) return !1;
	let { kind: t } = e;
	return isUserMessageKind(t);
}
function validateHarnessModelMessages(e) {
	let t = [];
	for (let n of e) if (n.role !== `user`) t.push(n);
	else {
		if (!isUserModelMessage(n)) throw TypeError(`Expected every user-role model message to have a kind.`);
		t.push(n);
	}
	return t;
}
function isFrameworkMessageKind(e) {
	return e === `context.instruction` || e === `context.state` || e === `context.compaction` || e === `memory.load` || e === `execution.continuation` || e === `execution.retry` || e === `task.result`;
}
function markFrameworkStepInput(e, t) {
	return {
		...e,
		frameworkMessageKind: t
	};
}
function frameworkMessageKindForStepInput(e) {
	if (e === void 0) return;
	let { frameworkMessageKind: t } = e;
	return isFrameworkMessageKind(t) ? t : void 0;
}
function coalesceTurnInputs(e, t) {
	let n = coalesceAnswers({
		a: e.answers,
		b: t.answers
	});
	let r = coalesceMessage({
		a: e.message,
		b: t.message
	});
	let i = coalesceContext({
		a: e.context,
		b: t.context
	});
	let a = [...e.history ?? [], ...t.history ?? []];
	let o = coalesceFrameworkMessageKind({
		a: e,
		b: t
	});
	let s = coalesceContext({
		a: readClientContext(e),
		b: readClientContext(t)
	});
	let c = t.outputSchema ?? e.outputSchema;
	let l = {};
	let u = [...e.deliveries ?? [], ...t.deliveries ?? []];
	u.length > 0 && (l.deliveries = u), n !== void 0 && (l.answers = n), r !== void 0 && (l.message = r), i !== void 0 && (l.context = i), a.length > 0 && (l.history = a), c !== void 0 && (l.outputSchema = c);
	let d = normalizeMessage(e.message) === void 0 ? readInputText(t) : normalizeMessage(t.message) === void 0 ? readInputText(e) : void 0;
	return attachClientContext(attachInputText(o === void 0 ? l : markFrameworkStepInput(l, o), d), s);
}
function normalizeMessage(e) {
	if (e === void 0) return;
	if (typeof e == `string`) return e.trim().length > 0 ? e : void 0;
	let t = e.filter((e) => e.type !== `text` || e.text.trim().length > 0);
	if (t.length !== 0) return t.length === e.length ? e : t;
}
function followsToolResults(e) {
	return e.findLast((e) => e.role !== `user`)?.role === `tool`;
}
function normalizeModelMessages(e) {
	return e.flatMap((e) => {
		if (typeof e.content == `string`) return e.content.trim().length > 0 ? [e] : [];
		let t = e.content.filter((e) => e.type !== `text` || e.text.trim().length > 0);
		return t.length === 0 ? [] : t.length === e.content.length ? [e] : [{
			...e,
			content: t
		}];
	});
}
function resolveAssistantStepText(e, t) {
	for (let t = e.length - 1; t >= 0; --t) {
		let n = e[t];
		if (n?.role !== `assistant`) continue;
		let r = extractMessageText(n);
		if (r.trim().length > 0) return r;
	}
	return t !== void 0 && t.trim().length > 0 ? t : null;
}
function extractMessageText(e) {
	return typeof e.content == `string` ? e.content : Array.isArray(e.content) ? e.content.flatMap((e) => typeof e == `string` ? [e] : `type` in e && e.type === `text` && typeof e.text == `string` ? [e.text] : []).join(``) : ``;
}
function coalesceAnswers(e) {
	let t = e.a ?? [];
	let n = e.b ?? [];
	if (t.length !== 0 || n.length !== 0) return [...t, ...n];
}
function coalesceContext(e) {
	let t = e.a ?? [];
	let n = e.b ?? [];
	if (t.length !== 0 || n.length !== 0) return [...t, ...n];
}
function coalesceFrameworkMessageKind(e) {
	let t = frameworkMessageKindForStepInput(e.a);
	let n = frameworkMessageKindForStepInput(e.b);
	return e.a.message === void 0 ? n : e.b.message === void 0 || t === n ? t : void 0;
}
function coalesceMessage(e) {
	let t = normalizeMessage(e.a);
	let n = normalizeMessage(e.b);
	return t === void 0 ? n : n === void 0 ? t : appendMessage({
		appended: n,
		existing: t
	});
}
function appendMessage(e) {
	return typeof e.existing == `string` && typeof e.appended == `string` ? `${e.existing}\n\n${e.appended}` : [...partsOf(e.existing), ...partsOf(e.appended)];
}
function partsOf(e) {
	return typeof e == `string` ? e.length > 0 ? [{
		text: e,
		type: `text`
	}] : [] : e;
}
function userContentOf(e) {
	return typeof e == `string` ? e : [...e];
}
function coalesceDeliveries(e) {
	let [t, ...n] = e;
	if (t === void 0) throw Error(`Cannot coalesce an empty delivery batch.`);
	let r = t.auth;
	let i = t.caller;
	let a = t.steeredBy;
	let o = [...t.payloads];
	let s = [...t.deliveryMetadata ?? []];
	for (let e of n) {
		let t = o.length;
		if (e.auth !== void 0 && (r = e.auth), e.caller !== void 0) {
			if (i !== void 0 && i.callId !== e.caller.callId) throw Error(`Cannot coalesce deliveries from different turns.`);
			i = e.caller;
		}
		a = e.steeredBy, o.push(...e.payloads), s.push(...(e.deliveryMetadata ?? []).map((e) => ({
			...e,
			payloadIndex: e.payloadIndex + t
		})));
	}
	let c = {
		...t,
		auth: r,
		caller: i,
		deliveryMetadata: s.length === 0 ? void 0 : s,
		payloads: o
	};
	let l = c;
	return a === void 0 ? delete l.steeredBy : l.steeredBy = a, c;
}
function selectDeliveryPayloads(e, t) {
	let n = t.flatMap(({ index: t }, n) => (e.deliveryMetadata ?? []).filter((e) => e.payloadIndex === t).map((e) => ({
		...e,
		payloadIndex: n
	})));
	return {
		...e,
		payloads: t.map(({ payload: e }) => e),
		deliveryMetadata: n.length === 0 ? void 0 : n
	};
}
function checkpointContent(e) {
	if (e !== void 0) try {
		return JSON.parse(e);
	} catch {
		return;
	}
}
function eveTurnIdentity(e) {
	return {
		conversationId: resolveConversationId(e.rootSessionId ?? e.sessionId),
		runId: e.sessionId,
		turnId: e.turnId
	};
}
function createEveTracing(e) {
	return q$1({
		telemetry: e.telemetry,
		checkpointer: {
			get: (t) => e.stateStore.get(`checkpoint`, t),
			set: (t, n) => e.stateStore.set(`checkpoint`, t, n),
			delete: (t) => e.stateStore.delete(`checkpoint`, t)
		}
	});
}
const BAGGAGE_KEY = `eve.conversation.id`;
const CONVERSATION_KEY = y$1(`eve.trace.conversation.id`);
const TRACE_SESSION_KEY = y$1(`eve.trace.session.id`);
function withConversationId(e, t) {
	return e.setValue(CONVERSATION_KEY, t);
}
function traceSessionIdOf(e) {
	return e.traceSessionId ?? e.rootSessionId ?? e.sessionId;
}
function operationConversationId(e) {
	return resolveConversationId(e.rootSessionId ?? e.sessionId);
}
function withOperationTraceContext(e, t) {
	return withConversationId(e, operationConversationId(t)).setValue(TRACE_SESSION_KEY, traceSessionIdOf(t));
}
function conversationIdFromContext(e) {
	return readConversationId(readContextValue(e, CONVERSATION_KEY));
}
function traceSessionIdFromContext(e) {
	let t = readContextValue(e, TRACE_SESSION_KEY);
	return typeof t == `string` && t.length > 0 ? t : void 0;
}
function readContextValue(e, t) {
	if (typeof e != `object` || !e) return;
	let n = Reflect.get(e, `getValue`);
	if (typeof n == `function`) return Reflect.apply(n, e, [t]);
}
function readConversationBaggage(e) {
	let t = readBaggageMember(e, BAGGAGE_KEY);
	return typeof t == `string` ? void 0 : readConversationId(t.value);
}
function writeConversationBaggage(e, t) {
	let n = readConversationId(t);
	return n === void 0 ? e : replaceBaggageMember(e, BAGGAGE_KEY, encodeURIComponent(n));
}
export { ConnectionAuthorizationFailedError, ConnectionAuthorizationRequiredError, aiSdkCapture, anchorToTurn, appendMessage, checkpointContent, coalesceDeliveries, coalesceTurnInputs, conversationIdFromContext, createEveTracing, createFrameworkUserMessage, createGatewayTraceContextHeaders, createImportedHistoryMessages, createUserMessage, ensureAiSdkWarningLogger, ensureOtelIntegration, eveTurnIdentity, followsToolResults, frameworkMessageKindForStepInput, gatewayCostAttributes, gatewayRoutingAttributes, getRegisteredTelemetryIntegrations, isConnectionAuthorizationFailedError, isConnectionAuthorizationRequiredError, isUserMessageKind, isUserModelMessage, normalizeMessage, normalizeModelMessages, operationConversationId, readConversationBaggage, readConversationId, readForwardedAudienceBaggage, readForwardedParentSessionBaggage, readGatewayCostData, resolveAssistantStepText, resolveConversationId, resolveInstrumentationTraceDecision, resolveTraceRootSessionId, selectDeliveryPayloads, stripEveTraceBaggage, traceSessionIdFromContext, traceSessionIdOf, turnAnchorOf, userContentOf, validateHarnessModelMessages, withOperationTraceContext, writeConversationBaggage, writeForwardedAudienceBaggage, writeForwardedParentSessionBaggage };
