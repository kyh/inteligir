import { isNonEmptyString, isObject } from "./eve6.mjs";
import "./eve9.mjs";
import { b as b$3 } from "./eve10.mjs";
import { $ as $$1, $t, Dt, G as G$2, b as b$4, dt, pt, y as y$2 } from "./eve8.mjs";
import { inspect } from "node:util";
import { createHash, randomBytes, randomUUID } from "node:crypto";
const e$1 = /* @__PURE__ */ new WeakMap();
$t();
const l$1 = {
	json: g$1,
	text: w$2,
	inputMessages: (e) => _$1(e, (e) => typeof e == `string` ? e : void 0),
	instructions: v$1,
	toolDefinitions: S$2,
	outputMessages: y$1,
	toolResults: b$2
};
const u$1 = new TextEncoder();
const d$1 = new TextDecoder();
function f$1(e) {
	return u$1.encode(e).length;
}
function p$1(e, t) {
	let n = e.slice(0, t + 1), r = u$1.encode(n);
	if (n.length === e.length && r.length <= t) return e;
	let i = `... [truncated]`.slice(0, t), a = Math.max(0, t - i.length);
	for (; a > 0 && (r[a] & 192) == 128;) --a;
	return d$1.decode(r.subarray(0, a)) + i;
}
function m$1(e) {
	return typeof e == `string` && e.length > 0 && e.length <= 1024 && f$1(e) <= 1024 ? e : void 0;
}
function h$1(e) {
	let t = Error(p$1(e.message, 4096));
	return t.name = p$1(e.name, 128), t.stack = e.stack === void 0 ? void 0 : p$1(e.stack, 8192), t;
}
function g$1(e) {
	if (e === void 0) return;
	let t;
	try {
		t = JSON.stringify(e);
	} catch {
		return;
	}
	if (t !== void 0) return w$2(t);
}
function _$1(e, t) {
	if (!Array.isArray(e)) return;
	let n = e.flatMap((e) => {
		if (!P$1(e) || e.role === `system` || typeof e.role != `string`) return [];
		let n = A$2(e.content);
		if (n.length === 0) return [];
		let r = e.role === `user` ? t?.(e.kind) : void 0;
		return [r === void 0 ? {
			parts: n,
			role: e.role
		} : {
			kind: r,
			parts: n,
			role: e.role
		}];
	}), r = 0, i = n.length;
	for (; r < i;) {
		let e = Math.floor((r + i) / 2);
		E$2(n.slice(e)) === void 0 ? r = e + 1 : i = e;
	}
	if (r < n.length) {
		let e = E$2(n.slice(r));
		if (e !== void 0) return {
			json: e,
			omitted: r
		};
	}
	let a = D$2(n);
	return a === void 0 ? {
		json: `[]`,
		omitted: n.length
	} : {
		json: a,
		omitted: n.length - 1
	};
}
function v$1(e) {
	let t = C$2(e);
	if (t !== void 0) return O$2(t, (e) => [{
		content: e,
		type: `text`
	}]);
}
function y$1(e, t) {
	let n = A$2(e), r = t === `tool-calls` ? `tool_call` : t, i = (e) => [{
		finish_reason: r,
		parts: e,
		role: `assistant`
	}];
	return E$2(i(n)) ?? O$2(k$2(n), (e) => i([{
		content: e,
		type: `text`
	}]), !0);
}
function b$2(e) {
	if (e.length === 0) return;
	let t = T$2(e);
	if (t !== void 0 && t.length <= 256e3) return t;
	for (let t = 256e3; t >= 0; t = t >= 256 ? Math.floor(t / 2) : -1) {
		let n = T$2(e.map((e) => x$2(e, t)));
		if (n !== void 0 && n.length <= 256e3) return n;
	}
}
function x$2(e, t) {
	let n = { toolName: e.toolName };
	for (let r of [
		`input`,
		`output`,
		`error`
	]) {
		if (!(r in e)) continue;
		let i = e[r], a = typeof i == `string` ? i : T$2(i) ?? ``;
		n[r] = a.length <= t ? a : `${a.slice(0, t)}… [truncated]`;
	}
	return n;
}
function S$2(e) {
	if (!Array.isArray(e)) return;
	let t = e.flatMap((e) => {
		if (!P$1(e) || typeof e.name != `string`) return [];
		let t = { name: e.name };
		return typeof e.description == `string` && (t.description = e.description), e.inputSchema !== void 0 && (t.parameters = e.inputSchema), [t];
	});
	if (t.length === 0) return;
	let n = [], r = 2;
	for (let e of t) {
		let t = T$2(e);
		if (t === void 0) break;
		let i = r + (n.length === 0 ? 0 : 1) + t.length;
		if (i > 256e3) break;
		n.push(t), r = i;
	}
	return `[${n.join(`,`)}]`;
}
function C$2(e) {
	if (typeof e == `string`) return e.length === 0 ? void 0 : e;
	if (!P$1(e) && !Array.isArray(e)) return;
	let t = Array.isArray(e) ? e : [e], n = [];
	for (let e of t) if (P$1(e)) {
		if (typeof e.content == `string`) n.push(e.content);
		else if (Array.isArray(e.content)) for (let t of e.content) P$1(t) && t.type === `text` && typeof t.text == `string` && n.push(t.text);
	}
	let r = n.join(`

`).trim();
	return r.length === 0 ? void 0 : r;
}
function w$2(e) {
	if (e.length !== 0) return e.length <= 256e3 ? e : `${e.slice(0, 256e3)}… [truncated]`;
}
function T$2(e) {
	try {
		return JSON.stringify(e);
	} catch {
		return;
	}
}
function E$2(e) {
	let t = T$2(e);
	return t !== void 0 && t.length <= 256e3 ? t : void 0;
}
function D$2(e) {
	let t = e.at(-1);
	if (t === void 0 || typeof t.role != `string`) return;
	let n = k$2(t.parts), r = typeof t.kind == `string` ? {
		kind: t.kind,
		role: t.role
	} : { role: t.role };
	return O$2(n, (e) => [{
		...r,
		parts: [{
			content: e,
			type: `text`
		}]
	}], !0);
}
function O$2(e, t, n = !1) {
	if (!n && e.length <= 256e3) {
		let n = E$2(t(e));
		if (n !== void 0) return n;
	}
	let r = (n) => E$2(t(`${e.slice(0, n)}… [truncated]`)), i, a = 1, o = Math.min(e.length, 256e3);
	for (; a <= o;) {
		let e = Math.floor((a + o) / 2), t = r(e);
		t === void 0 ? o = e - 1 : (i = t, a = e + 1);
	}
	return i === void 0 ? E$2(t(`… [truncated]`)) : i;
}
function k$2(e) {
	if (!Array.isArray(e)) return ``;
	let t = ``;
	for (let n of e) {
		if (!P$1(n) || n.type !== `text` || typeof n.content != `string`) continue;
		let e = t.length === 0 ? `` : `
`, r = 256001 - t.length - e.length;
		if (r <= 0) break;
		t += e + n.content.slice(0, r);
	}
	return t;
}
function A$2(e) {
	if (typeof e == `string`) return [{
		content: e,
		type: `text`
	}];
	if (!Array.isArray(e)) return [];
	let t = [];
	for (let n of e) {
		let e = j$2(n);
		e !== void 0 && t.push(e);
	}
	return t;
}
function j$2(e) {
	if (P$1(e) && typeof e.type == `string`) switch (e.type) {
		case `text`:
		case `reasoning`: {
			let t = typeof e.text == `string` ? e.text : e.content;
			return typeof t == `string` ? {
				content: t,
				type: e.type
			} : void 0;
		}
		case `tool-call`: return {
			arguments: e.input,
			id: N$2(e.toolCallId) ?? N$2(e.callId) ?? null,
			name: e.toolName,
			type: `tool_call`
		};
		case `tool-result`: return {
			id: N$2(e.toolCallId) ?? N$2(e.callId) ?? null,
			response: M$2(e.output),
			type: `tool_call_response`
		};
		case `tool-error`: return {
			id: N$2(e.toolCallId) ?? N$2(e.callId) ?? null,
			response: e.error instanceof Error ? e.error.message : e.error,
			type: `tool_call_response`
		};
		default: return { type: e.type };
	}
}
function M$2(e) {
	return P$1(e) ? (e.type === `text` || e.type === `error-text` || e.type === `json` || e.type === `error-json`) && `value` in e ? e.value : e.type === `execution-denied` ? {
		denied: !0,
		reason: e.reason
	} : e : e;
}
function N$2(e) {
	return typeof e == `string` ? e : void 0;
}
function P$1(e) {
	return typeof e == `object` && !!e && !Array.isArray(e);
}
function F$1(e, t, n) {
	e.setAttribute(`error.type`, p$1(n ?? (t instanceof Error ? t.name : `_OTHER`), 128));
	let r = t !== void 0 && !(t instanceof Error);
	if (r) {
		let e = g$1(t), n = typeof t == `object` && t ? Reflect.get(t, `message`) : void 0, r = typeof t == `string` ? w$2(t) : typeof n == `string` ? w$2(e === void 0 ? n : `${n}\n${e}`) : e;
		r !== void 0 && (t = Error(r));
	}
	if (t instanceof Error) {
		let a = h$1(t);
		r && n !== void 0 && (a.name = p$1(n, 128)), e.recordException(a), e.setStatus({
			code: pt.ERROR,
			message: a.message
		});
	} else e.setStatus({ code: pt.ERROR });
}
function I$1(e, t) {
	let n = e.emit && (t?.emit ?? !0);
	return {
		emit: n,
		recordInputs: n && e.recordInputs && (t?.recordInputs ?? !0),
		recordOutputs: n && e.recordOutputs && (t?.recordOutputs ?? !0)
	};
}
function L$1(e, t) {
	let n = e.mcp;
	return {
		type: e.type,
		reference: e.reference,
		capture: t,
		memory: e.memory,
		mcp: n === void 0 ? void 0 : {
			update: (e) => n.update(e),
			error: (e, r) => n.error(t.recordOutputs ? e : void 0, r ?? (e instanceof Error ? e.name : void 0)),
			arguments: (e) => {
				t.recordInputs && n.arguments(e);
			},
			result: (e) => {
				t.recordOutputs && n.result(e);
			}
		}
	};
}
$t();
const R$1 = y$2(`agent.tracing.capture`);
function z$1() {
	return G$2.active().getValue(R$1);
}
function B$1(e, t) {
	return e.setValue(R$1, t);
}
$t();
const V$1 = y$2(`agent.tracing.active-operation`);
const H$1 = y$2(`OpenTelemetry SDK Context Key SUPPRESS_TRACING`);
function U$1(e, t) {
	return B$1(e, {
		emit: !0,
		recordInputs: t,
		recordOutputs: t
	});
}
function W$1(e) {
	return e.setValue(H$1, !0);
}
function G$1(e = G$2.active()) {
	return typeof e.getValue == `function` ? e.getValue(V$1) : void 0;
}
function K$1(t, r) {
	let i = r ?? b$4;
	return t === void 0 ? i : $$1.setSpan(i, $$1.wrapSpanContext(q$1(t)));
}
function q$1(e) {
	return {
		...e,
		traceState: e.tracestate === void 0 ? void 0 : Dt(e.tracestate)
	};
}
function J(e) {
	return {
		traceId: e.traceId,
		spanId: e.spanId,
		traceFlags: e.traceFlags,
		isRemote: e.isRemote,
		tracestate: e.traceState?.serialize()
	};
}
function Y(e, t, n) {
	return e?.attributes(t, n) ?? n;
}
const X = {
	attributes(e, t) {
		let n = t[`agent.run.id`];
		return Q() && typeof n == `string` && t[`vercel.session_id`] === void 0 ? {
			...t,
			"vercel.session_id": n
		} : t;
	},
	link: (e, t) => ({ "agent.link.type": t.relationship })
};
const Z = /* @__PURE__ */ new WeakMap();
function Q() {
	return globalThis.process?.env?.VERCEL_ENV !== void 0;
}
function $(t = {}) {
	let a = () => t.provider ?? $$1.getTracerProvider(), o = t.mapping ?? X, c = t.idGenerator;
	function l(e) {
		return t[e] ?? (async () => {
			let t = a(), n = t.getDelegate?.() ?? t, r = n[e];
			if (r === void 0) throw Error(`The tracer provider does not support ${e}.`);
			await r.call(n);
		});
	}
	function u(e, n) {
		let r = a().getTracer(t.tracerName ?? `vercel.ai.tracing`, t.tracerVersion).startSpan(e.name, {
			attributes: Y(o, e, e.attributes),
			kind: e.kind === void 0 ? void 0 : dt[e.kind],
			root: e.root,
			startTime: e.startTimeMs,
			links: e.links?.map((t) => ({
				context: q$1(t.context),
				attributes: o?.link(e, t) ?? { "agent.link.type": t.relationship }
			}))
		}, K$1(e.root ? void 0 : e.parent, n));
		return {
			reference: J(r.spanContext()),
			setAttribute(t, n) {
				for (let [i, a] of Object.entries(Y(o, e, { [t]: n }))) a !== void 0 && r.setAttribute(i, a);
			},
			addEvent: (e, t, n) => {
				r.addEvent(e, t, n);
			},
			fail: (e, t) => F$1(r, e, t),
			setStatus: (e) => {
				r.setStatus({ code: pt[e] });
			},
			end: (e) => {
				r.end(e);
			}
		};
	}
	let d = {
		startSpan(e, { reference: t, context: n } = {}) {
			if (t === void 0 || c === void 0) return u(e, n);
			let r = c.withTraceId(t.traceId, () => c.withSpanId(t.spanId, () => u(e, n)));
			if (r.reference.spanId !== t.spanId || r.reference.traceId !== t.traceId) throw Error(`The tracer provider must use the telemetry's ID generator.`);
			return r;
		},
		active: () => G$1(),
		activeSpan(e) {
			let t = $$1.getSpan(e ?? G$2.active());
			return t === void 0 ? void 0 : J(t.spanContext());
		},
		suppressed(t) {
			return G$2.with(U$1(W$1(b$4), !1), t);
		},
		run(e, t, i) {
			let a = I$1(e.capture, G$1()?.capture), o = $$1.setSpan(i ?? G$2.active(), $$1.wrapSpanContext(q$1(e.reference)));
			return a = I$1(a, o.getValue(V$1)?.capture), o = o.setValue(V$1, L$1(e, a)), o = B$1(o, a), a.emit && e.reference.traceFlags & 1 || (o = W$1(o)), G$2.with(o, t);
		},
		samples: (e, n) => t.samplesTrace?.(e, {
			name: n.name,
			attributes: Y(o, n, n.attributes)
		}) ?? !0,
		ids: c === void 0 ? void 0 : {
			traceId: (e) => c.deriveTraceId(e),
			spanId: (e) => c.deriveSpanId(e)
		},
		forceFlush: l(`forceFlush`),
		shutdown: l(`shutdown`)
	};
	return Z.set(d, a), d;
}
const e = /* @__PURE__ */ new Set([
	`agent.channel.delivery.input`,
	`agent.session.title`,
	`agent.approval.request`,
	`ai.decision.questions`,
	`ai.decision.state`,
	`ai.documents`,
	`ai.prompt`,
	`ai.prompt.messages`,
	`ai.prompt.toolChoice`,
	`ai.prompt.tools`,
	`ai.request.text`,
	`ai.value`,
	`ai.values`,
	`gen_ai.input.messages`,
	`gen_ai.memory.records`,
	`gen_ai.system_instructions`,
	`gen_ai.tool.call.arguments`,
	`gen_ai.tool.definitions`
]);
const t = /* @__PURE__ */ new Set([
	`agent.approval.response`,
	`ai.decision.answers`,
	`ai.embedding`,
	`ai.embeddings`,
	`ai.ranking`,
	`ai.response.files`,
	`ai.response.object`,
	`ai.response.reasoning`,
	`ai.response.text`,
	`ai.response.toolCalls`,
	`ai.response.tool_calls`,
	`ai.response.tool_results`,
	`ai.toolCall.args`,
	`ai.toolCall.result`,
	`gen_ai.decision.results`,
	`gen_ai.output.messages`,
	`gen_ai.tool.call.result`
]);
const n = `agent.trace.content.input`;
const r$1 = `agent.trace.content.output`;
function i$1(n, r) {
	return !r.recordInputs && e.has(n) ? !0 : !r.recordOutputs && t.has(n);
}
function a$1(e, t) {
	return !t.recordInputs && e[n] === !0 || !t.recordOutputs && e[r$1] === !0;
}
function o(e, t, i) {
	return e === n && t === !0 && !i.recordInputs || e === r$1 && t === !0 && !i.recordOutputs ? !1 : t;
}
function s(e, t) {
	let i = { ...e };
	for (let e of [n, r$1]) e in t && (i[e] = t[e]);
	return i;
}
function c(e, t) {
	let n = Object.keys(e);
	if (!n.some((e) => i$1(e, t)) && !a$1(e, t)) return;
	let r = {};
	for (let a of n) i$1(a, t) || (r[a] = o(a, e[a], t));
	return r;
}
const l = {
	costUsd: `agent.usage.cost_usd`,
	inputTokens: `agent.usage.input_tokens`,
	outputTokens: `agent.usage.output_tokens`,
	cacheReadTokens: `agent.usage.cache_read_tokens`,
	cacheWriteTokens: `agent.usage.cache_write_tokens`
};
function u(e) {
	return {
		"agent.run.id": e.runId,
		"agent.trace.schema.version": 4,
		"gen_ai.conversation.id": e.conversationId
	};
}
function d(e, t = e) {
	return {
		"operation.name": t,
		"resource.name": e
	};
}
function f(e) {
	return {
		"agent.framework.name": e?.name || void 0,
		"agent.framework.version": e?.version || void 0
	};
}
function p(e, t = !1) {
	return t ? {
		[l.costUsd]: e.costUsd,
		"gen_ai.usage.input_tokens": e.inputTokens,
		"gen_ai.usage.output_tokens": e.outputTokens,
		"gen_ai.usage.cache_read.input_tokens": e.inputTokenDetails?.cacheReadTokens,
		"gen_ai.usage.cache_write.input_tokens": e.inputTokenDetails?.cacheWriteTokens
	} : {
		[l.costUsd]: e.costUsd,
		[l.inputTokens]: e.inputTokens,
		[l.outputTokens]: e.outputTokens,
		[l.cacheReadTokens]: e.inputTokenDetails?.cacheReadTokens,
		[l.cacheWriteTokens]: e.inputTokenDetails?.cacheWriteTokens
	};
}
function m(e) {
	let t = {}, n = /* @__PURE__ */ new WeakSet(), r = 256;
	function i(e, a, o) {
		if (!(r <= 0 || o > 8 || a == null)) {
			if (typeof a == `string` || typeof a == `number` || typeof a == `boolean`) t[e] = a, --r;
			else if (Array.isArray(a)) a.length <= 256 && a.every((e) => typeof e == `string` || typeof e == `number` || typeof e == `boolean`) && new Set(a.map((e) => typeof e)).size === 1 && (t[e] = a, --r);
			else if (typeof a == `object` && !n.has(a)) {
				n.add(a);
				for (let t of Object.keys(a)) {
					if (r <= 0) break;
					i(`${e}.${t}`, Reflect.get(a, t), o + 1);
				}
				n.delete(a);
			}
		}
	}
	return e !== void 0 && i(`ai.settings.context`, e, 0), t;
}
const h = (e) => e === void 0 ? `invoke_agent` : `invoke_agent ${e}`;
const g = (e) => `chat ${e}`;
const _ = (e) => `execute_tool ${e}`;
const v = (e) => `decision ${e}`;
const y = {
	approval: `agent.approval`,
	step: `agent.step`
};
const b$1 = {
	toolArguments: `gen_ai.tool.call.arguments`,
	toolResult: `gen_ai.tool.call.result`,
	approvalRequest: `agent.approval.request`,
	approvalResponse: `agent.approval.response`,
	memoryRecords: `gen_ai.memory.records`,
	decisionResults: `gen_ai.decision.results`
};
function x$1(e, t) {
	for (let [n, r] of Object.entries(t)) r !== void 0 && e.setAttribute(n, r);
}
function S$1(e) {
	return {
		"agent.turn.id": e.attempt.turnId,
		"agent.step.index": e.attempt.index,
		"agent.step.attempt": e.attempt.attempt
	};
}
function C$1(e, t) {
	return c(e ?? {}, t) ?? e;
}
function w$1(e, t) {
	return { [b$1.toolArguments]: t.capture.recordInputs ? t.serializer.json(e) : void 0 };
}
function T$1(e, t, n) {
	n.capture.recordOutputs && x$1(e, { [b$1.toolResult]: n.serializer.json(t.output) });
}
const E$1 = {
	activation: {
		parents: [],
		prepare({ options: e }, t) {
			let { identity: n, capture: r } = t;
			return {
				name: h(n.agentName),
				attributes: {
					...t.attributes,
					...f(n.framework),
					...d(h(n.agentName), `invoke_agent`),
					"agent.channel.kind": e.channel?.kind,
					"agent.session.origin": e.channel?.origin,
					"agent.name": n.agentName,
					"gen_ai.agent.name": n.agentName,
					"gen_ai.operation.name": `invoke_agent`,
					"agent.turn.id": n.turnId,
					"agent.turn.sequence": e.sequence,
					"agent.run.type": e.subagent ? `subagent` : `session`,
					"agent.parent_call.id": e.parentCallId,
					"agent.parent_run.id": e.parentRunId,
					"agent.subagent.name": e.subagentName,
					"agent.trace.content.input": r.recordInputs,
					"agent.trace.content.output": r.recordOutputs,
					...C$1(e.attributes, r)
				}
			};
		},
		complete(e, t, n, r) {
			e.addEvent(`turn.started`, void 0, r.startTimeMs), (n.outcomeUnknown !== !0 || n.failed === !0) && e.addEvent(`turn.${r.outcome}`, void 0, n.endTimeMs);
		},
		redact(e, t) {
			return {
				...e,
				options: {
					...e.options,
					attributes: C$1(e.options.attributes, t)
				}
			};
		}
	},
	step: {
		parents: [`activation`],
		prepare({ options: e }, t) {
			return {
				name: y.step,
				attributes: {
					...t.attributes,
					...f(t.identity.framework),
					...S$1(t),
					...d(y.step, `workflow`),
					"gen_ai.operation.name": `workflow`,
					"agent.name": t.identity.agentName,
					"agent.channel.kind": e.channel?.kind === `unknown` ? void 0 : e.channel?.kind,
					"agent.session.origin": e.channel?.kind === `unknown` ? void 0 : e.channel?.origin,
					...m(e.runtimeContext)
				}
			};
		},
		complete(e, t, n) {
			e.addEvent(n.failed ? `step.failed` : `step.completed`, void 0, n.endTimeMs);
		}
	},
	model: {
		parents: [`step`, `activation`],
		prepare({ options: e }, t) {
			let n = t.capture.recordInputs && e.messages !== void 0 ? t.serializer.inputMessages(e.messages) : void 0;
			return {
				name: g(e.modelId),
				kind: `CLIENT`,
				attributes: {
					...t.attributes,
					...d(g(e.modelId), `chat`),
					"gen_ai.agent.name": t.identity.agentName,
					"gen_ai.operation.name": `chat`,
					"agent.turn.id": t.identity.turnId,
					"gen_ai.provider.name": e.provider,
					"gen_ai.request.model": e.modelId,
					...m(e.runtimeContext),
					...t.capture.recordInputs && e.messages !== void 0 ? {
						"gen_ai.input.messages": n?.json,
						"agent.input.messages.omitted": n?.omitted || void 0,
						"gen_ai.system_instructions": t.serializer.instructions(e.instructions)
					} : void 0,
					"gen_ai.tool.definitions": t.capture.recordInputs ? t.serializer.toolDefinitions(e.tools) : void 0
				}
			};
		},
		complete(e, t, n, r) {
			n.model !== void 0 && x$1(e, M$1(n.model, r.serializer, r.capture.recordOutputs));
		},
		redact(e, t) {
			return t.recordInputs ? e : {
				...e,
				options: {
					...e.options,
					messages: void 0,
					instructions: void 0,
					tools: void 0
				}
			};
		}
	},
	tool: {
		parents: [`step`, `tool`],
		prepare({ options: e }, t) {
			let n = e.kind === `subagent-call` || e.kind === `remote-agent-call`;
			return {
				name: _(e.name),
				kind: e.kind === `remote-agent-call` ? `CLIENT` : `INTERNAL`,
				attributes: {
					...t.attributes,
					...f(t.identity.framework),
					...S$1(t),
					...d(_(e.name), `execute_tool`),
					"gen_ai.agent.name": n ? e.name : t.identity.agentName,
					"gen_ai.operation.name": `execute_tool`,
					"gen_ai.tool.call.id": e.callId,
					"gen_ai.tool.name": e.name,
					"gen_ai.tool.type": `function`,
					"agent.action.kind": e.kind,
					"agent.action.name": e.kind === void 0 ? void 0 : e.name,
					"agent.invocation.role": n ? `caller` : void 0,
					...w$1(e.arguments, t)
				}
			};
		},
		complete(e, t, n, r) {
			n.outcome !== void 0 && x$1(e, { "agent.action.outcome": n.outcome }), T$1(e, n, r);
		},
		redact(e, t) {
			return t.recordInputs ? e : {
				...e,
				options: {
					...e.options,
					arguments: void 0
				}
			};
		}
	},
	approval: {
		parents: [`tool`, `activation`],
		prepare({ options: e }, t) {
			return {
				name: y.approval,
				attributes: {
					...t.attributes,
					...f(t.identity.framework),
					...e.callId === void 0 ? { "agent.turn.id": t.attempt.turnId } : S$1(t),
					...d(y.approval, `workflow`),
					"agent.name": t.identity.agentName,
					"gen_ai.agent.name": t.identity.agentName,
					"gen_ai.operation.name": `workflow`,
					"gen_ai.tool.call.id": e.callId,
					"agent.action.name": e.toolName,
					"agent.approval.kind": e.kind ?? `tool-approval`,
					"agent.connection.name": e.connectionName,
					"agent.approval.request_id": e.requestId,
					[b$1.approvalRequest]: t.capture.recordInputs ? t.serializer.json(e.request) : void 0
				}
			};
		},
		complete(e, t, n, r) {
			r.capture.recordOutputs && x$1(e, { [b$1.approvalResponse]: r.serializer.json(n.response) });
		},
		redact(e, t) {
			return t.recordInputs ? e : {
				...e,
				options: {
					...e.options,
					request: void 0
				}
			};
		}
	},
	decision: {
		parents: [
			`activation`,
			`step`,
			`tool`
		],
		prepare({ options: e }, t) {
			let n = t.identity.runId !== ``;
			return {
				name: v(e.modelId),
				kind: `CLIENT`,
				attributes: {
					...n ? t.attributes : void 0,
					...d(v(e.modelId), `decision`),
					"agent.turn.id": n && t.identity.turnId || void 0,
					"agent.decision.purpose": e.purpose,
					"gen_ai.agent.name": t.identity.agentName,
					"gen_ai.operation.name": `decision`,
					"gen_ai.provider.name": e.provider,
					"gen_ai.request.model": e.modelId
				}
			};
		},
		complete(e, t, n, r) {
			r.capture.recordOutputs && Array.isArray(n.output) && n.output.length && x$1(e, { [b$1.decisionResults]: r.serializer.json(n.output) });
		}
	},
	memory: {
		parents: [
			`activation`,
			`step`,
			`tool`
		],
		prepare({ options: e }, t) {
			return {
				name: e.operation,
				kind: `CLIENT`,
				attributes: {
					...t.attributes,
					...d(e.operation),
					"gen_ai.operation.name": e.operation,
					"gen_ai.memory.store.id": e.storeId,
					"agent.memory.phase": e.phase,
					"agent.memory.slot": e.slot,
					"agent.turn.id": t.identity.turnId
				}
			};
		},
		complete(e, t, n, r) {
			n.recordCount !== void 0 && x$1(e, { "gen_ai.memory.record.count": n.recordCount }), r.capture.recordInputs && x$1(e, { [b$1.memoryRecords]: r.serializer.json(n.records) });
		}
	}
};
function D$1(e) {
	return E$1[e.type];
}
function O$1(e) {
	return D$1(e).parents;
}
function k$1(e, t) {
	let n = {
		identity: e.identity,
		attributes: u(e.identity),
		attempt: {
			turnId: e.identity.turnId,
			index: e.attempt?.index ?? 0,
			attempt: e.attempt?.attempt ?? 0
		},
		capture: e.capture,
		serializer: t
	};
	return {
		type: e.data.type,
		operationId: e.key,
		kind: `INTERNAL`,
		...D$1(e.data).prepare(e.data, n),
		parent: e.parent,
		root: e.data.type === `activation` && e.parent === void 0,
		startTimeMs: e.startTimeMs,
		links: e.links
	};
}
function A$1(e, t, n, r, i, a) {
	let o = n.outcome ?? (n.failed ? `failed` : `completed`), s = n.outcomeUnknown !== !0 || n.failed === !0;
	(t.type === `activation` || t.type === `approval`) && s && x$1(e, { [t.type === `activation` ? `agent.turn.outcome` : `agent.approval.outcome`]: o }), n.usage !== void 0 && x$1(e, p(n.usage, t.type === `activation` || t.type === `model` || t.type === `decision`)), D$1(t).complete?.(e, t, n, {
		capture: r,
		startTimeMs: i,
		serializer: a,
		outcome: o
	}), n.failed && e.fail(n.error, n.errorCode);
}
function j$1(e, t) {
	return t.emit || (t = {
		emit: !1,
		recordInputs: !1,
		recordOutputs: !1
	}), D$1(e).redact?.(e, t) ?? e;
}
function M$1(e, t, n) {
	let r = {
		...p(e.usage, !0),
		"gen_ai.response.id": e.responseId,
		"gen_ai.response.model": e.responseModelId,
		"gen_ai.response.finish_reasons": [e.finishReason]
	};
	if (!n) return r;
	r[`ai.response.finish_reason`] = e.finishReason;
	let i = e.content;
	if (i === void 0) return r;
	r[`gen_ai.output.messages`] = t.outputMessages(i, e.finishReason), r[`ai.response.reasoning`] = t.text(i.filter((e) => e.type === `reasoning`).map((e) => e.text).filter((e) => e.trim().length > 0).join(`
`)), r[`ai.response.text`] = t.text(i.filter((e) => e.type === `text`).map((e) => e.text).join(``));
	let a = i.filter((e) => e.type === `tool-call`).map((e) => ({
		callId: e.callId,
		input: e.input,
		toolName: e.toolName
	}));
	a.length > 0 && (r[`ai.response.tool_calls`] = t.json(a));
	let o = i.filter((e) => e.type === `tool-result` || e.type === `tool-error`).map((e) => e.type === `tool-result` ? {
		callId: e.callId,
		input: e.input,
		output: e.output,
		toolName: e.toolName
	} : {
		callId: e.callId,
		input: e.input,
		error: e.error instanceof Error ? e.error.message : e.error,
		toolName: e.toolName
	});
	return o.length > 0 && (r[`ai.response.tool_results`] = t.toolResults(o)), r;
}
function N$1(e) {
	return {
		update(t) {
			t.connectionName !== void 0 && t.method !== void 0 && e.write({
				"agent.connection.name": t.connectionName,
				"mcp.method.name": t.method,
				"network.protocol.name": `http`,
				"network.transport": `tcp`,
				"mcp.protocol.version": t.protocolVersion,
				"jsonrpc.request.id": t.requestId,
				"gen_ai.operation.name": t.method === `tools/call` ? `execute_tool` : void 0,
				"gen_ai.tool.name": t.method === `tools/call` ? t.toolName : void 0
			}), t.sessionId !== void 0 && e.write({ "mcp.session.id": t.sessionId }), t.statusCode !== void 0 && e.write({ "rpc.response.status_code": t.statusCode });
		},
		error(t, n) {
			e.error(e.recordOutputs ? t : void 0, n ?? (t instanceof Error ? t.name : void 0));
		},
		arguments(t) {
			e.recordInputs && e.write({ "gen_ai.tool.call.arguments": e.serializer.json(t) });
		},
		result(t) {
			e.recordOutputs && e.write({ "gen_ai.tool.call.result": e.serializer.json(t) });
		}
	};
}
$t();
const r = y$2(`agent.tracing.handoff`);
const i = () => G$2.active().getValue(r);
function a(e, n) {
	return G$2.with(G$2.active().setValue(r, e), n);
}
var b = class {
	#e;
	#t;
	allocateSpanId() {
		return S(16);
	}
	deriveSpanId(e) {
		return x(e);
	}
	deriveTraceId(e) {
		let t = createHash(`sha256`).update(e).digest(`hex`).slice(0, 32);
		return /^0+$/u.test(t) ? `00000000000000000000000000000001` : t;
	}
	generateSpanId() {
		let e = this.#e;
		return e === void 0 ? S(16) : (this.#e = void 0, e);
	}
	generateTraceId() {
		let e = this.#t;
		return e === void 0 ? S(32) : (this.#t = void 0, e);
	}
	withSpanId(e, t) {
		this.#e = e;
		try {
			return t();
		} finally {
			this.#e = void 0;
		}
	}
	withTraceId(e, t) {
		this.#t = e;
		try {
			return t();
		} finally {
			this.#t = void 0;
		}
	}
};
function x(e) {
	let t = createHash(`sha256`).update(e).digest(`hex`).slice(0, 16);
	return /^0+$/u.test(t) ? `0000000000000001` : t;
}
function S(e) {
	let t;
	do {
		t = ``;
		for (let n = 0; n < e; n += 1) t += `0123456789abcdef`[Math.trunc(Math.random() * 16)];
	} while (!/[1-9a-f]/u.test(t));
	return t;
}
function C(e, t, n, r) {
	let i = !1;
	try {
		return e.run(t, () => (i = !0, n()), r);
	} catch (t) {
		if (i) throw t;
		if (e.suppressed !== void 0) try {
			return e.suppressed(() => (i = !0, n()));
		} catch (e) {
			if (i) throw e;
		}
		return n();
	}
}
function w(e) {
	function t(t, n = `complete`, r) {
		try {
			return t();
		} catch (t) {
			try {
				e.onError?.(t, {
					phase: n,
					reference: r
				});
			} catch {}
			return;
		}
	}
	function n(n, r, i, s) {
		let c$2 = c(n.attributes, r) ?? n.attributes, l = r.emit ? t(() => e.telemetry.startSpan({
			...n,
			attributes: c$2
		}, {
			reference: s,
			context: i
		}), `start`, s) : void 0, u = l?.reference ?? {
			traceId: `0`.repeat(32),
			spanId: `0`.repeat(16),
			traceFlags: 0
		}, d = !1;
		return {
			reference: u,
			get capture() {
				return r;
			},
			narrow(e) {
				r = I$1(r, e);
			},
			get finished() {
				return d;
			},
			setAttribute(e, n) {
				let i = c({ [e]: n }, r);
				!d && (i === void 0 || e in i) && t(() => l?.setAttribute(e, i === void 0 ? n : i[e]));
			},
			addEvent(e, n, i) {
				d || t(() => l?.addEvent(e, n === void 0 ? void 0 : c(n, r) ?? n, i));
			},
			fail(e, n) {
				d || t(() => l?.fail(r.recordOutputs ? e : void 0, n ?? (e instanceof Error ? e.name : void 0)));
			},
			setStatus(e) {
				d || t(() => l?.setStatus(e));
			},
			end(e) {
				d || (d = !0, t(() => l?.end(e)));
			},
			run(t) {
				return d ? t() : C(e.telemetry, {
					type: n.type,
					reference: u,
					capture: r
				}, t, i);
			}
		};
	}
	return {
		start: n,
		startReserved: (e, t, r, i) => n(e, r, i, t)
	};
}
function ee(e) {
	return { store({ storeId: t, slot: n }) {
		e({
			"gen_ai.memory.store.id": t,
			"agent.memory.slot": n
		});
	} };
}
const T = 262144;
const E = 524288;
const D = [`gen_ai.input.messages`, `gen_ai.output.messages`];
const O = new TextEncoder();
function k(e) {
	return O.encode(e).length;
}
function A(e) {
	if (!Array.isArray(e)) return ``;
	let t = ``;
	for (let n of e) {
		if (typeof n != `object` || !n) continue;
		let e = n;
		e.type === `text` && typeof e.content == `string` && (t += (t.length === 0 ? `` : `
`) + e.content);
	}
	return t;
}
function j(e, t) {
	if (t <= 0) return;
	if (k(e) <= t) return e;
	let n;
	try {
		n = JSON.parse(e);
	} catch {
		return;
	}
	if (!Array.isArray(n) || n.length === 0) return;
	let r = n.at(-1);
	if (typeof r != `object` || !r) return;
	let i = r;
	if (typeof i.role != `string`) return;
	let a = A(i.parts), o = typeof i.kind == `string` ? {
		kind: i.kind,
		role: i.role
	} : { role: i.role }, s = (e) => JSON.stringify([{
		...o,
		parts: [{
			content: `${a.slice(0, e)}… [truncated]`,
			type: `text`
		}]
	}]), c, l = 1, u = a.length;
	for (; l <= u;) {
		let e = Math.floor((l + u) / 2), n = s(e);
		k(n) <= t ? (c = n, l = e + 1) : u = e - 1;
	}
	if (c !== void 0) return c;
	let d = s(0);
	return k(d) <= t ? d : void 0;
}
function M(e, t, n) {
	let r = e;
	for (let e of D) {
		let i = t[e];
		if (typeof i != `string`) continue;
		let a = { ...r };
		delete a[e];
		let o = {
			...n,
			attributes: a
		}, s = Math.min(T - k(JSON.stringify(o.data)), E - N(o));
		for (; s > 0;) {
			let t = j(i, s);
			if (t === void 0) break;
			let a = {
				...r,
				[e]: t
			};
			if (N({
				...n,
				attributes: a
			}) <= E) {
				r = a;
				break;
			}
			s = Math.floor(s / 2);
		}
	}
	return r;
}
function te(e, t) {
	function n(t, n) {
		return r(() => Reflect.apply(e[t], e, n));
	}
	function r(e) {
		try {
			let t = e();
			return t === void 0 || new TextEncoder().encode(t).length > T ? void 0 : t;
		} catch (e) {
			try {
				t?.(e, { phase: `serialize` });
			} catch {}
			return;
		}
	}
	return {
		json: (e) => n(`json`, [e]),
		text: (e) => n(`text`, [e]),
		inputMessages: (t) => {
			let n = 0, i = r(() => {
				let r = e.inputMessages(t);
				return n = r?.omitted ?? 0, r?.json;
			});
			return i === void 0 ? void 0 : {
				json: i,
				omitted: n
			};
		},
		instructions: (e) => n(`instructions`, [e]),
		toolDefinitions: (e) => n(`toolDefinitions`, [e]),
		outputMessages: (e, t) => n(`outputMessages`, [e, t]),
		toolResults: (e) => n(`toolResults`, [e])
	};
}
function N(e) {
	return new TextEncoder().encode(JSON.stringify({
		...e,
		children: void 0
	})).length;
}
function P(e) {
	return JSON.parse(JSON.stringify(e));
}
function F(e, t = E, n = 0) {
	try {
		if (n > 16 || typeof e != `object` || !e) return !1;
		let r = e;
		if (r.children !== void 0 && (!Array.isArray(r.children) || r.children.length > 1e4 || !r.children.every((e) => F(e, t, n + 1))) || r.version !== 1 || r.finished !== void 0 && typeof r.finished != `boolean` || r.childSequence !== void 0 && (!Number.isSafeInteger(r.childSequence) || r.childSequence < 0) || typeof r.key != `string` || typeof r.startTimeMs != `number` || !Number.isFinite(r.startTimeMs) || r.reference.traceFlags !== 0 && r.reference.traceFlags !== 1 || r.reference.tracestate !== void 0 && (typeof r.reference.tracestate != `string` || r.reference.tracestate.length > 512) || r.parent !== void 0 && (!/^[a-f0-9]{32}$/u.test(r.parent.traceId) || !/^[a-f0-9]{16}$/u.test(r.parent.spanId)) || ![
			r.identity.conversationId,
			r.identity.runId,
			r.identity.turnId
		].every((e) => typeof e == `string`)) return !1;
		let i = r.data.options;
		return !(!{
			activation: [],
			step: [],
			model: [`provider`, `modelId`],
			tool: [`callId`, `name`],
			approval: [`requestId`],
			memory: [
				`operation`,
				`phase`,
				`slot`,
				`storeId`
			],
			decision: [`modelId`]
		}[r.data.type].every((e) => typeof i[e] == `string`) || r.data.type === `approval` && ![
			`kind`,
			`connectionName`,
			`callId`,
			`toolName`
		].every((e) => i[e] === void 0 || typeof i[e] == `string`) || r.data.type === `activation` && !Number.isSafeInteger(i.sequence) || r.data.type === `step` && !Number.isSafeInteger(i.index) || r.data.type === `memory` && i.operation !== `search_memory` && i.operation !== `upsert_memory` || !/^[a-f0-9]{32}$/u.test(r.reference.traceId) || !/^[a-f0-9]{16}$/u.test(r.reference.spanId) || typeof r.reference.traceFlags != `number` || ![
			r.capture.emit,
			r.capture.recordInputs,
			r.capture.recordOutputs
		].every((e) => typeof e == `boolean`) || ![
			`activation`,
			`step`,
			`model`,
			`tool`,
			`approval`,
			`memory`
		].includes(r.data.type) || typeof r.data.options != `object` || r.data.options === null || N(r) > t);
	} catch {
		return !1;
	}
}
function I(e, t) {
	let n = e.terminal;
	e = {
		...e,
		children: e.children?.map((n) => I({
			...n,
			capture: {
				emit: n.capture.emit && e.capture.emit,
				recordInputs: n.capture.recordInputs && e.capture.recordInputs,
				recordOutputs: n.capture.recordOutputs && e.capture.recordOutputs
			}
		}, t))
	}, e = {
		...e,
		terminal: n === void 0 || e.finished ? void 0 : {
			...n,
			errorCode: n.errorCode ?? (n.error instanceof Error ? n.error.name : void 0),
			error: e.capture.recordOutputs ? n.error instanceof Error ? {
				name: n.error.name,
				message: t.text(n.error.message)
			} : n.error : void 0,
			output: e.capture.recordOutputs ? n.output : void 0,
			response: e.capture.recordOutputs ? n.response : void 0,
			records: e.capture.recordInputs ? n.records : void 0,
			model: n.model === void 0 ? void 0 : {
				...n.model,
				content: e.capture.recordOutputs ? n.model.content : void 0
			}
		}
	}, e = {
		...e,
		attributes: c(e.attributes ?? {}, e.capture) ?? e.attributes
	};
	let r = j$1(e.data, e.capture), i;
	try {
		i = t.json(r);
	} catch {}
	let a = () => {
		let t = {
			emit: e.capture.emit,
			recordInputs: !1,
			recordOutputs: !1
		}, n = j$1(r, t);
		n.type === `step` && (n = {
			...n,
			options: {
				...n.options,
				runtimeContext: void 0
			}
		}), n.type === `model` && (n = {
			...n,
			options: {
				...n.options,
				runtimeContext: void 0
			}
		});
		let i = e.attributes ?? {}, a = M(s(c(i, t) ?? {}, i), i, {
			...e,
			version: 1,
			data: n
		});
		return JSON.parse(JSON.stringify({
			...e,
			version: 1,
			data: n,
			terminal: e.terminal === void 0 ? void 0 : {
				outcome: e.terminal.outcome,
				failed: e.terminal.failed,
				errorCode: e.terminal.errorCode,
				usage: e.terminal.usage
			},
			attributes: a
		}));
	};
	if (i === void 0 || new TextEncoder().encode(i).length > T) return a();
	try {
		let t = JSON.parse(JSON.stringify({
			...e,
			version: 1,
			data: JSON.parse(i)
		}));
		return N(t) <= E ? t : a();
	} catch {
		return a();
	}
}
const L = 1e4;
const R = {
	emit: !1,
	recordInputs: !1,
	recordOutputs: !1
};
const ne = /* @__PURE__ */ new Set([
	`activation`,
	`tool`,
	`approval`
]);
const re = /* @__PURE__ */ new Set([`tool`, `approval`]);
function z(e) {
	return encodeURIComponent(String(e));
}
function ie(e) {
	switch (e.type) {
		case `step`: return `step:${z(e.options.index)}:${z(e.options.attempt ?? 0)}`;
		case `tool`: return `tool:${z(e.options.callId)}`;
		case `approval`: return `approval:${z(e.options.requestId)}`;
		default: return;
	}
}
function ae(e) {
	let t = e.failed || e.outcome === `failed`;
	return {
		...e,
		model: `result` in e ? e.result : e.model,
		failed: t,
		errorCode: `errorType` in e ? e.errorType : e.errorCode
	};
}
function B(e) {
	let t = e.telemetry, r = te(e.serializer, e.onError), i = w({
		telemetry: t,
		onError: e.onError
	}), m = (t, n) => {
		try {
			e.onError?.(t, n);
		} catch {}
	};
	function g(e) {
		let t = r.json(e);
		try {
			return t === void 0 ? void 0 : JSON.parse(t);
		} catch {
			return;
		}
	}
	function _(n, r, i, a, o) {
		let s = t.ids;
		if (e.durable && s !== void 0 && n.type !== `model` && n.type !== `decision` && n.type !== `memory`) {
			if (n.type === `activation` && i !== void 0) return {
				traceId: i.traceId,
				spanId: s.spanId(r),
				traceFlags: o.emit ? i.traceFlags & 1 : 0
			};
			if (n.type === `activation`) {
				let e = s.traceId(r);
				return {
					traceId: e,
					spanId: s.spanId(r),
					traceFlags: o.emit && (t.samples?.(e, a) ?? !0) ? 1 : 0
				};
			}
			return i === void 0 ? void 0 : {
				...i,
				spanId: s.spanId(r),
				isRemote: !1
			};
		}
	}
	async function y(e, t, n, r, i, a, o) {
		try {
			return await b(e, t, n, r, i, a, o);
		} catch (t) {
			return m(t, {
				phase: `start`,
				operation: n.type,
				reference: a.reference
			}), b(e, R, j$1(n, R), r, i, {
				...a,
				sample: !1,
				reference: {
					traceId: a.reference?.traceId ?? r?.reference.traceId ?? a.parent?.traceId ?? randomBytes(16).toString(`hex`),
					spanId: a.reference?.spanId ?? randomBytes(8).toString(`hex`),
					traceFlags: 0
				}
			}, o);
		}
	}
	async function b(v, b, x, S, w, T, E) {
		if (T.terminal?.error !== null && typeof T.terminal?.error == `object` && !(T.terminal.error instanceof Error) && `message` in T.terminal.error && typeof T.terminal.error.message == `string`) {
			let e = Error(T.terminal.error.message);
			e.name = T.terminal.errorCode ?? `Error`, T = {
				...T,
				terminal: {
					...T.terminal,
					error: e
				}
			};
		}
		let D = T.key, O = T.startTimeMs ?? Date.now(), k = T.parent ?? S?.reference;
		b.emit && (b = I$1(b, t.active()?.capture));
		let A = b, j = j$1(x, A), M = k$1({
			identity: v,
			data: j,
			attempt: w,
			capture: A,
			key: D,
			parent: k,
			startTimeMs: O,
			links: T.links
		}, r);
		M = {
			...M,
			attributes: {
				...M.attributes,
				...T.attributes
			}
		}, j = I({
			key: D,
			identity: v,
			data: j,
			capture: A,
			reference: T.reference ?? {
				traceId: `0`.repeat(32),
				spanId: `0`.repeat(16),
				traceFlags: 0
			},
			startTimeMs: O
		}, r).data;
		let te = T.deferred ?? (e.durable && ne.has(j.type)), N = T.executionContext, F = T.reference ?? _(x, D, k, M, A);
		T.sample === !0 && F !== void 0 && (F = {
			...F,
			traceFlags: F.traceFlags & 1 && A.emit && (k !== void 0 || (t.samples?.(F.traceId, M) ?? !0)) ? 1 : 0
		});
		let B = te ? void 0 : i.start(M, A, N, F), V = F ?? B?.reference;
		if (V === void 0) throw Error(`A deferred trace scope requires a reserved reference.`);
		let H = !!(V.traceFlags & 1);
		A = {
			emit: A.emit && H,
			recordInputs: A.emit && H && A.recordInputs,
			recordOutputs: A.emit && H && A.recordOutputs
		}, j = j$1(j, A);
		let U = S?.type === `step` ? S : void 0, W = T.finished ?? !1, G = T.terminal, K = /* @__PURE__ */ new Map(), q = /* @__PURE__ */ new Set(), oe = T.childSequence ?? 0, J = T.usage, Y = new Set(T.usageKeys ?? []), X = {}, se = j.type === `tool` ? j.options.callId : void 0;
		function Z() {
			E();
		}
		function Q() {
			return I$1(A, t.active()?.capture);
		}
		function ce(e) {
			let t = c(e, Q()) ?? e;
			Object.assign(X, t), B !== void 0 && x$1(B, t);
		}
		async function le(t, n, r = {}) {
			let i = K.get(n);
			if (e.durable && i !== void 0 && !i.settled) return i.refine(t, r.startTimeMs), i;
			if (W) throw Error(`The operation is not permitted in this trace scope.`);
			for (let [e, t] of K) t.settled && K.delete(e);
			let a = A;
			K.size >= L && (m(Error(`Trace unfinished-child limit reached.`), {
				phase: `start`,
				operation: t.type,
				reference: V
			}), a = R), t.type === `model` && B !== void 0 && x$1(B, { "agent.model.id": t.options.modelId });
			let o = await y(v, a, t, $, t.type === `step` ? {
				index: t.options.index,
				attempt: t.options.attempt ?? 0
			} : w, {
				key: n,
				executionContext: N,
				links: r.links,
				startTimeMs: r.startTimeMs
			}, E);
			return (a.emit || K.size < L) && K.set(n, o), await E(), o;
		}
		async function ue(e, t) {
			let n = j.type === `step` || j.type === `activation`;
			for (let r of K.values()) !t && n && re.has(r.type) || await r.release({
				failed: e.failed,
				error: e.error,
				errorCode: e.errorCode,
				outcome: `abandoned`
			});
		}
		async function de(t) {
			if (q.size > 0 && await Promise.allSettled(q), W) return;
			let n = Q();
			n.recordOutputs || (t = {
				...t,
				error: void 0
			}), G?.failed && (t = {
				...t,
				outcome: t.outcome === `completed` ? `failed` : t.outcome,
				failed: !0,
				error: G.error,
				errorCode: t.errorCode ?? G.errorCode
			}), W = !0, G = t, await ue(t, t.failed === !0 || !e.durable), B ??= i.start(M, A, N, V);
			let a = j.type === `activation` && t.usage === void 0 ? {
				...t,
				usage: J
			} : t;
			try {
				A$1(B, j, a, {
					...n,
					emit: A.emit
				}, O, r);
			} catch (e) {
				m(e, {
					phase: `complete`,
					operation: j.type,
					reference: V
				});
			}
			if (x$1(B, X), j.type === `model` && t.model !== void 0) {
				await S?.usage(t.model.usage, D);
				let e = t.model.content;
				if (n.recordOutputs && A.recordOutputs && e !== void 0) {
					let n = r.outputMessages(e, t.model.finishReason);
					n !== void 0 && U?.turnContent({ output: n });
				}
			}
			B.end(t.endTimeMs), await E();
		}
		let $ = {
			waitUntil(e) {
				q.add(e), S?.waitUntil(e), e.then(() => q.delete(e), () => q.delete(e));
			},
			snapshot: () => P($.record()),
			attributes: (e) => $.update({ attributes: e }),
			modelCall: (e, t) => $.child({
				type: `model`,
				options: e
			}, t),
			fail(e) {
				return $.error(e), $.complete({
					outcome: `failed`,
					failed: !0
				});
			},
			update(e) {
				if (W) return;
				let t = c(e.attributes ?? {}, Q()) ?? e.attributes;
				M = {
					...M,
					attributes: {
						...M.attributes,
						...t
					},
					links: e.links ?? M.links
				}, B !== void 0 && x$1(B, t), Z();
			},
			useContext(e) {
				N = e;
				for (let t of K.values()) t.useContext(e);
			},
			refine(e, t) {
				if (W || B !== void 0) return;
				if (t !== void 0 && t < O && (O = t), e.type === `tool` && j.type === `tool`) {
					let t = j.options;
					j = j$1({
						type: `tool`,
						options: {
							...t,
							kind: t.kind ?? e.options.kind,
							arguments: t.arguments ?? (Q().recordInputs ? g(e.options.arguments) : void 0)
						}
					}, A);
				}
				let n = k$1({
					identity: v,
					data: j,
					attempt: w,
					capture: A,
					key: D,
					parent: k,
					startTimeMs: O,
					links: M.links
				}, r), i = Object.fromEntries(Object.entries(n.attributes).filter(([, e]) => e !== void 0));
				M = {
					...M,
					name: n.name,
					kind: n.kind,
					startTimeMs: O,
					attributes: {
						...M.attributes,
						...i
					}
				}, Z();
			},
			narrow(e) {
				A = {
					...I$1(A, e),
					emit: A.emit
				}, j = j$1(j, A);
				let t = c(M.attributes, A) ?? M.attributes;
				M = {
					...M,
					attributes: j.type === `activation` ? {
						...t,
						"agent.trace.content.input": A.recordInputs,
						"agent.trace.content.output": A.recordOutputs
					} : t
				};
				let n = c(X, A) ?? X;
				for (let e of Object.keys(X)) e in n || delete X[e];
				!A.recordOutputs && G?.error !== void 0 && (G = {
					...G,
					error: void 0
				}), B?.narrow(A);
				for (let e of K.values()) e.narrow(A);
				Z();
			},
			async release(t) {
				W ? await ue(t, t.failed === !0 || !e.durable) : await de(ae(t));
			},
			record() {
				return I({
					version: 1,
					finished: W,
					terminal: G,
					usage: J,
					usageKeys: [...Y],
					attributes: {
						...M.attributes,
						...X
					},
					childSequence: oe,
					children: [...K.values()].filter((e) => !e.settled).map((e) => e.record()),
					key: D,
					identity: v,
					data: j,
					capture: A,
					reference: V,
					parent: k,
					startTimeMs: O,
					attempt: w,
					links: M.links
				}, r);
			},
			get parent() {
				return k;
			},
			get startTimeMs() {
				return O;
			},
			child(t, n, r) {
				if (!O$1(t).includes(j.type)) throw Error(`The operation is not permitted in this trace scope.`);
				let i = n === void 0 ? (e.durable ? ie(t) : void 0) ?? `${t.type}:${oe++}` : `${t.type}:${z(n)}`;
				return le(t, `${D}/${i}`, r);
			},
			find(e) {
				let t = ie(e), n = t === void 0 ? void 0 : K.get(`${D}/${t}`);
				return n === void 0 || n.settled ? void 0 : n;
			},
			get children() {
				return [...K.values()].filter((e) => !e.settled);
			},
			type: j.type,
			reference: V,
			callId: se,
			get capture() {
				return A;
			},
			mcp: N$1({
				serializer: r,
				...A,
				write: ce,
				error(e, t) {
					$.error(e, t);
				}
			}),
			memory: j.type === `tool` ? ee(ce) : void 0,
			get finished() {
				return W;
			},
			get settled() {
				return W && [...K.values()].every((e) => e.settled);
			},
			run(e, n) {
				if (W) throw Error(`The trace scope has already finished.`);
				let r = I$1(I$1(A, n), t.active()?.capture), i = j.type === `tool` && (j.options.kind === `subagent-call` || j.options.kind === `remote-agent-call`) ? j.options : void 0, o = i === void 0 ? e : () => a({
					caller: V,
					conversationId: v.conversationId,
					parentRunId: v.runId,
					parentCallId: i.callId,
					agentName: i.name,
					capture: r
				}, e);
				return C(t, {
					type: $.type,
					reference: V,
					capture: r,
					mcp: $.mcp,
					memory: $.memory
				}, o, N);
			},
			async complete(e = G ?? {}) {
				W || await de(ae(e));
			},
			async usage(e, t) {
				t !== void 0 && Y.has(t) || (t !== void 0 && Y.add(t), B !== void 0 && x$1(B, p(e)), J = {
					inputTokens: e.inputTokens === void 0 ? J?.inputTokens : (J?.inputTokens ?? 0) + e.inputTokens,
					outputTokens: e.outputTokens === void 0 ? J?.outputTokens : (J?.outputTokens ?? 0) + e.outputTokens,
					costUsd: e.costUsd === void 0 ? J?.costUsd : (J?.costUsd ?? 0) + e.costUsd
				}, await S?.usage(e, t));
			},
			turnContent(e) {
				if (j.type !== `activation`) return S?.turnContent(e);
				if (W) return;
				let t = {};
				e.input !== void 0 && M.attributes[`gen_ai.input.messages`] === void 0 && (t[`gen_ai.input.messages`] = e.input), e.output !== void 0 && (t[`gen_ai.output.messages`] = e.output), Object.keys(t).length > 0 && $.update({ attributes: t });
			},
			error(e, t) {
				G = {
					...G,
					failed: !0,
					error: Q().recordOutputs ? e instanceof Error ? h$1(e) : g(e) : void 0,
					errorCode: t ?? (e instanceof Error ? e.name : void 0)
				}, B !== void 0 && B.fail(G.error, G.errorCode), Z();
			}
		};
		for (let e of T.children ?? []) K.set(e.key, await y(e.identity, I$1(e.capture, A), e.data, $, e.attempt, {
			...e,
			deferred: !0,
			executionContext: N
		}, E));
		!W && B !== void 0 && j.type === `step` && B.addEvent(`step.started`, void 0, O);
		let fe = M.attributes[`gen_ai.input.messages`];
		return !W && j.type === `model` && typeof fe == `string` && U?.turnContent({ input: fe }), $;
	}
	return {
		start(e) {
			return y(e.identity, e.capture, e.data, void 0, void 0, {
				key: e.key,
				parent: e.parent,
				reference: e.reference,
				sample: e.reference !== void 0 && e.data.type === `activation`,
				startTimeMs: e.startTimeMs,
				links: e.links,
				executionContext: e.context
			}, e.onChange ?? (() => Promise.resolve()));
		},
		async restore(e, t = {}) {
			if (!F(e)) m(Error(`Invalid tracing checkpoint.`), { phase: `restore` });
			else return y(e.identity, I$1(e.capture, t.capture), e.data, void 0, e.attempt, {
				...e,
				deferred: !0,
				executionContext: t.context
			}, t.onChange ?? (() => Promise.resolve()));
		}
	};
}
function V(e, t, n) {
	try {
		e?.(t, { phase: n });
	} catch {}
}
function H(e, t = { outcome: `completed` }, n) {
	async function r(r, i) {
		if (i === void 0) return e(r);
		let a = await e(r), o = t;
		try {
			let e = await a.run(() => i(a));
			try {
				o = r.describe?.(e) ?? t;
			} catch (e) {
				V(n, e, `complete`);
			}
			return e;
		} catch (e) {
			throw o = {
				outcome: `failed`,
				errorType: e instanceof Error ? e.name : `_OTHER`,
				error: e
			}, e;
		} finally {
			try {
				await a.complete(o);
			} catch (e) {
				V(n, e, `complete`);
			}
		}
	}
	return r;
}
function U(e, t, n) {
	let r = (t) => Object.defineProperties(t, {
		finished: { get: () => e.finished },
		capture: { get: () => e.capture },
		parent: { get: () => e.parent }
	}), i = {
		type: e.type,
		reference: e.reference,
		get startTimeMs() {
			return e.startTimeMs;
		},
		get parent() {
			return e.parent;
		},
		get finished() {
			return e.finished;
		},
		get capture() {
			return e.capture;
		},
		run: (t, n) => e.run(t, n),
		attributes: (t) => e.attributes(t),
		complete: (t) => e.complete(t),
		fail: (t) => e.fail(t),
		recordError: (t, n) => e.error(t, n)
	}, a = async (t, r, i) => U(await e.child(t, r, i), t, n), o = H(async ({ startTimeMs: e, ...t }) => a({
		type: `tool`,
		options: t
	}, void 0, { startTimeMs: e }), void 0, n), s = (e) => e === void 0 ? void 0 : U(e, e.record().data, n), c = H(async (e) => a({
		type: `memory`,
		options: e
	}), void 0, n), l = (t) => ({
		findApproval: (n) => s(e.find({
			type: `approval`,
			options: {
				requestId: n,
				...t
			}
		})),
		approval: H(async (e) => a({
			type: `approval`,
			options: {
				...e,
				...t
			}
		}), { outcome: `ignored` }, n)
	});
	if (t.type === `activation`) return r({
		...i,
		memory: c,
		...l(),
		links: (t) => e.update({ links: t }),
		modelCall: (e, t) => a({
			type: `model`,
			options: e
		}, t),
		findAttempt: (t) => s(e.find({
			type: `step`,
			options: {
				index: t.stepIndex,
				attempt: t.attempt
			}
		})),
		findTool: (t) => s(W(e, t)),
		attempt: H(async (e) => a({
			type: `step`,
			options: {
				index: e.stepIndex,
				attempt: e.attempt,
				runtimeContext: e.runtimeContext,
				channel: e.channel
			}
		}, void 0, { links: e.links }), void 0, n)
	});
	if (t.type === `step`) {
		let t = (e) => H(async (t) => a({
			type: `tool`,
			options: {
				callId: t.callId,
				name: t.agentName,
				kind: e
			}
		}), void 0, n), s = (e, t) => a({
			type: `model`,
			options: e
		}, t);
		async function l(e, t) {
			if (typeof t != `function`) return s(e, t);
			let r = await s(e), i;
			try {
				i = await r.run(t);
			} catch (e) {
				try {
					await r.fail(e);
				} catch (e) {
					V(n, e, `complete`);
				}
				throw e;
			}
			try {
				await r.complete({
					outcome: `completed`,
					result: i
				});
			} catch (e) {
				V(n, e, `complete`);
			}
			return i.result;
		}
		return r({
			...i,
			memory: c,
			tool: o,
			callSubAgent: t(`subagent-call`),
			callRemoteAgent: t(`remote-agent-call`),
			modelCall: l,
			async modelStream(t, r) {
				let i = await s(t);
				try {
					let t = await i.run(r), a = Promise.resolve(t.completion).then((e) => i.complete({
						outcome: `completed`,
						result: e
					}), (e) => i.fail(e)).catch((e) => V(n, e, `complete`));
					return e.waitUntil(a), t.result;
				} catch (e) {
					try {
						await i.fail(e);
					} catch (e) {
						V(n, e, `complete`);
					}
					throw e;
				}
			}
		});
	}
	return t.type === `tool` ? r({
		...i,
		memory: c,
		tool: o,
		...l({
			callId: t.options.callId,
			toolName: t.options.name
		})
	}) : i;
}
function W(e, t) {
	for (let n of e.children) {
		if (n.type === `tool` && n.callId === t) return n;
		if (n.type === `step` || n.type === `tool`) {
			let e = W(n, t);
			if (e !== void 0) return e;
		}
	}
}
const G = {
	emit: !0,
	recordInputs: !1,
	recordOutputs: !1
};
const K = {
	emit: !1,
	recordInputs: !1,
	recordOutputs: !1
};
function q(t) {
	let n = t.telemetry ?? $(), o = t.checkpointer;
	if (o !== void 0 && n.ids === void 0) throw Error(`Durable agent tracing needs stable span IDs. Pass the AgentSpanIdGenerator installed on your tracer provider to otelTelemetry({ idGenerator }).`);
	let s = (e, n) => {
		try {
			t.onError?.(e, n);
		} catch {}
	}, c = B({
		telemetry: n,
		serializer: t.serializer ?? l$1,
		durable: o !== void 0,
		onError: t.onError
	}), l = /* @__PURE__ */ new Map();
	function u(e) {
		return o === void 0 ? `turn:${randomUUID()}` : [
			`turn`,
			e.runId,
			e.turnId
		].map(encodeURIComponent).join(`:`);
	}
	function d(e, t) {
		let n = Promise.resolve();
		return () => {
			let r = t();
			return o === void 0 || r === void 0 || r.retired || (r.writes++, n = n.then(async () => {
				try {
					if (r.root.settled) l.delete(e), await o.delete(e);
					else {
						let t = randomUUID();
						await o.set(e, P({
							...r.root.record(),
							revision: t
						})), r.revision = t, r.revisions.size < 1e4 && r.revisions.add(t);
					}
				} catch (e) {
					s(e, {
						phase: `checkpoint`,
						operation: `activation`
					});
				} finally {
					r.writes--;
				}
			})), n;
		};
	}
	async function f(e) {
		try {
			return await o.get(e);
		} catch (e) {
			s(e, {
				phase: `restore`,
				operation: `activation`
			});
			return;
		}
	}
	async function p(e, t, n, r, i$2) {
		let s = i()?.capture;
		i$2 = i$2 === void 0 ? s : I$1(i$2, s);
		let l = o === void 0 ? void 0 : await f(e), u = l?.revision;
		if (t !== void 0 && (t.writes > 0 || u === t.revision || u !== void 0 && t.revisions.has(u))) return r !== void 0 && t.root.useContext(r), i$2 !== void 0 && t.root.narrow(i$2), t;
		t !== void 0 && (t.retired = !0);
		let p, m = d(e, () => p), h = l === void 0 ? void 0 : await c.restore(l, {
			capture: i$2,
			context: r,
			onChange: m
		}), _ = h ?? await n?.(m);
		if (_ !== void 0) return p = {
			root: _,
			revision: u,
			revisions: new Set(u === void 0 ? [] : [u]),
			retired: !1,
			writes: 0
		}, h === void 0 && await m(), p;
	}
	function m(e, t) {
		let n = l.get(e), r = (async () => t(n === void 0 ? void 0 : await n.catch(() => void 0)))();
		return l.set(e, r), r.then((t) => {
			(t === void 0 || t.root.settled) && l.delete(e);
		}, () => l.delete(e)), l.size > 1e3 && l.delete(l.keys().next().value), r;
	}
	function h(e, t) {
		return (r) => {
			let i$3 = i(), o = I$1(e.capture ?? G, i$3?.capture), s = i$3 !== void 0 && e.sequence === 0, l = e.parent ?? (s && i$3?.remote !== !0 ? i$3?.caller : void 0), u = [...s && i$3?.remote === !0 ? [{
				relationship: `agent.dispatch`,
				context: i$3.caller
			}] : [], ...e.links ?? []];
			return c.start({
				identity: {
					...e.identity,
					conversationId: i$3?.conversationId ?? e.identity.conversationId,
					agentName: e.agentName,
					framework: e.framework
				},
				key: t,
				capture: o,
				parent: l,
				reference: n.ids === void 0 ? void 0 : e.reference,
				startTimeMs: e.startTimeMs,
				data: {
					type: `activation`,
					options: {
						sequence: e.sequence,
						attributes: e.attributes,
						channel: e.channel,
						subagent: i$3 !== void 0 || e.lineage !== void 0,
						subagentName: i$3?.agentName ?? e.lineage?.agentName,
						parentRunId: i$3?.parentRunId ?? e.lineage?.parentRunId,
						parentCallId: i$3?.parentCallId ?? e.lineage?.parentCallId
					}
				},
				links: u.length === 0 ? void 0 : u,
				context: e.context,
				onChange: r
			});
		};
	}
	function _(e) {
		return U(e, {
			type: `activation`,
			options: { sequence: 0 }
		}, t.onError);
	}
	async function v(e) {
		let t = u(e.identity);
		return _((o === void 0 ? await p(t, void 0, h(e, t), e.context) : await m(t, (n) => p(t, n, h(e, t), e.context, e.capture))).root);
	}
	async function b(e) {
		if (o === void 0) return;
		let t = u(e.identity), n = await m(t, (n) => p(t, n, void 0, e.context));
		return n === void 0 ? void 0 : _(n.root);
	}
	async function x(e) {
		try {
			await e();
		} catch (e) {
			s(e, { phase: `complete` });
		}
	}
	async function S(e, t, r) {
		let i = n.active(), a = await c.start({
			identity: t.identity,
			key: `memory:${randomUUID()}`,
			capture: t.capture ?? i?.capture ?? G,
			parent: t.parent ?? i?.reference,
			context: t.context,
			data: {
				type: `memory`,
				options: {
					operation: e,
					phase: t.phase,
					slot: t.slot,
					storeId: t.storeId
				}
			}
		}), o;
		try {
			o = await a.run(r);
		} catch (e) {
			throw await a.fail(e).catch((e) => s(e, { phase: `complete` })), e;
		}
		return await a.complete({
			outcome: `completed`,
			...t.describe?.(o)
		}).catch((e) => s(e, { phase: `complete` })), o;
	}
	async function C(e) {
		let r = n.active(), i = r?.reference ?? e.parent, a = n.activeSpan?.(e.context), o = i === void 0 || a?.traceId === i.traceId ? a : i, s = o === void 0 || !!(o.traceFlags & 1), l = await c.start({
			identity: {
				...e.identity ?? {
					conversationId: ``,
					runId: ``,
					turnId: ``
				},
				agentName: e.agentName
			},
			key: `decision:${randomUUID()}`,
			capture: s ? e.capture ?? r?.capture ?? G : K,
			parent: o,
			context: e.context,
			data: {
				type: `decision`,
				options: {
					modelId: e.modelId,
					provider: e.provider,
					purpose: e.purpose
				}
			}
		});
		return U(l, l.record().data, t.onError);
	}
	let w = {
		turn: H(v, void 0, t.onError),
		decision: H(C, void 0, t.onError),
		resume: b,
		memory: {
			search: (e, t) => S(`search_memory`, e, t),
			write: (e, t) => S(`upsert_memory`, e, t)
		},
		forceFlush: () => x(() => n.forceFlush()),
		shutdown: () => x(() => n.shutdown())
	};
	return e$1.set(w, {
		telemetry: n,
		usesGlobalProvider: t.telemetry === void 0
	}), w;
}
const LEVEL_SEVERITY = {
	debug: 10,
	info: 20,
	warn: 30,
	error: 40
};
function createLogger(e) {
	return {
		debug(t, n) {
			write(`debug`, e, t, n);
		},
		info(t, n) {
			write(`info`, e, t, n);
		},
		warn(t, n) {
			write(`warn`, e, t, n);
		},
		error(t, n) {
			write(`error`, e, t, n), recordOnActiveSpan(t, n);
		}
	};
}
function logError(e, t, n, r) {
	let i = formatError(n);
	return e.error(t, {
		...r,
		error: i
	}), typeof i.errorId == `string` ? i.errorId : createErrorId();
}
function createErrorId() {
	return crypto.randomUUID();
}
function formatError(e, t) {
	let n = {
		errorId: t ?? createErrorId(),
		message: extractErrorMessage(e)
	};
	let r = extractErrorName(e);
	return r !== void 0 && (n.name = r), n.detail = inspectError(e), n;
}
function extractErrorName(e) {
	if (e instanceof Error) return e.name === `Error` ? void 0 : e.name;
	if (isObject(e) && isNonEmptyString(e.name) && e.name !== `Error`) return e.name;
}
function extractErrorMessage(e) {
	return isObject(e) && !(e instanceof Error) && typeof e.message == `string` ? e.message : b$3(e);
}
function recordErrorOnSpan(e, t) {
	if (z$1()?.recordOutputs === !1) {
		e.setStatus({ code: pt.ERROR });
		return;
	}
	let n = p$1(t instanceof Error ? t.message : b$3(t), 4096);
	let r = t instanceof Error ? p$1(t.name, 128) : `Error`;
	e.setStatus({
		code: pt.ERROR,
		message: n
	}), e.recordException({
		message: n,
		name: r,
		stack: inspectError(t)
	});
}
function resolveThreshold() {
	let e = process.env.EVE_LOG_LEVEL?.toLowerCase();
	return e === `debug` || e === `info` || e === `warn` || e === `error` ? LEVEL_SEVERITY[e] : LEVEL_SEVERITY.info;
}
function write(e, t, n, r) {
	if (LEVEL_SEVERITY[e] < resolveThreshold()) return;
	let a = e === `error` ? console.error : e === `warn` ? console.warn : console.log;
	let o = `[eve:${t}] ${n}`;
	r === void 0 ? a(o) : a(o, renderFields(r));
}
function renderFields(e) {
	let t = {};
	for (let [n, r] of Object.entries(e)) r !== void 0 && (t[n] = r instanceof Error ? formatError(r) : r);
	return t;
}
function recordOnActiveSpan(e, t) {
	let n = $$1.getActiveSpan();
	if (n === void 0) return;
	let r = t?.error;
	if (z$1()?.recordOutputs === !1) (r instanceof Error || isFormattedError(r)) && n.setStatus({ code: pt.ERROR });
	else if (r instanceof Error) recordErrorOnSpan(n, r);
	else if (isFormattedError(r)) {
		let e = p$1(r.message, 4096);
		n.setStatus({
			code: pt.ERROR,
			message: e
		}), n.recordException({
			message: e,
			name: typeof r.name == `string` ? p$1(r.name, 128) : `Error`,
			stack: typeof r.detail == `string` ? p$1(r.detail, 8192) : void 0
		});
	} else n.addEvent(e, t ? renderFields(t) : void 0);
}
function isFormattedError(e) {
	return isObject(e) && typeof e.errorId == `string` && typeof e.message == `string`;
}
function inspectError(e) {
	return truncate(inspect(e, {
		breakLength: 1 / 0,
		compact: !1,
		depth: 10,
		maxStringLength: 8192
	}), 16384);
}
function truncate(e, t) {
	if (Buffer.byteLength(e, `utf8`) <= t) return e;
	let n = e.slice(0, t);
	for (; Buffer.byteLength(n, `utf8`) > t && n.length > 0;) n = n.slice(0, -1);
	return `${n}<…truncated>`;
}
export { $, B$1 as B, G$1 as G, N$1 as N, U$1 as U, a, b, c, createErrorId, createLogger, formatError, g$1 as g, h, i, logError, m$1 as m, p$1 as p, q, recordErrorOnSpan, z$1 as z };
