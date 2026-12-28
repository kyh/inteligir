import { b as b$1, i as i$1, n as n$2, p as p$2, r as r$2, t as t$1, x as x$1 } from "./eve25.mjs";
import { E as E$2, Fc as Fc$1, Ro as Ro$1, z as z$2 } from "./eve21.mjs";
import { B as B$2, C as C$1, G as G$2, H as H$2, M as M$2, N as N$2, O as O$2, T as T$2, W as W$2, ae as ae$1, ce, ie as ie$1, j as j$2, k as k$2, le as le$1, ne as ne$1, p as p$3, re as re$1, se, ue as ue$1, x as x$2, z as z$3 } from "./eve24.mjs";
import { types } from "node:util";
import n$1 from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";
const r$1 = Symbol.for(`@workflow/world//warnedEnvValues/v1`);
const i = globalThis;
const a$1 = i[r$1] ??= /* @__PURE__ */ new Set();
function o(e, t) {
	a$1.has(e) || (a$1.add(e), console.warn(`[workflow] ${t}`));
}
function s$1(e, t, n = {}) {
	let r = process.env[e];
	if (r === void 0 || r === ``) return t;
	let { min: i = 0, max: a, integer: s = !1 } = n, c = Number(r);
	return !Number.isFinite(c) || s && !Number.isInteger(c) ? (o(`${e}=${r}`, `Ignoring ${e}: not a ${s ? `finite integer` : `finite number`}; using default ${t}`), t) : c < i ? (o(`${e}=${r}`, `${e} below minimum ${i}; clamped`), i) : a !== void 0 && c > a ? (o(`${e}=${r}`, `${e} above maximum ${a}; clamped`), a) : c;
}
function c$1(e, t, n = process.env) {
	let r = n[e];
	if (r === void 0 || r === ``) return t;
	let i = r.toLowerCase();
	return i === `0` || i === `false` ? !1 : i === `1` || i === `true` || (o(`${e}=${r}`, `Ignoring ${e}: expected 0/1/true/false; using default ${t}`), t);
}
const l$1 = 25e3;
function u$1() {
	let e = s$1(`WORKFLOW_MAX_EVENTS`, l$1, { integer: !0 });
	return e > 0 ? e : l$1;
}
function d$1(e) {
	let t = e?.executionContext;
	if (typeof t != `object` || !t) return !1;
	let { workflowVm: n, snapshotThreshold: r } = t;
	return n === `quickjs` && typeof r == `number` && Number.isSafeInteger(r) && r > 0;
}
function f$1(e) {
	return d$1(e) ? 2 ** 53 - 1 : u$1();
}
const p$1 = `0123456789ABCDEFGHJKMNPQRSTVWXYZ`;
var m;
(function(e) {
	e.Base32IncorrectEncoding = `B32_ENC_INVALID`, e.DecodeTimeInvalidCharacter = `DEC_TIME_CHAR`, e.DecodeTimeValueMalformed = `DEC_TIME_MALFORMED`, e.EncodeTimeNegative = `ENC_TIME_NEG`, e.EncodeTimeSizeExceeded = `ENC_TIME_SIZE_EXCEED`, e.EncodeTimeValueMalformed = `ENC_TIME_MALFORMED`, e.PRNGDetectFailure = `PRNG_DETECT`, e.ULIDInvalid = `ULID_INVALID`, e.Unexpected = `UNEXPECTED`, e.UUIDInvalid = `UUID_INVALID`;
})(m ||= {});
var h = class extends Error {
	constructor(e, t) {
		super(`${t} (${e})`), this.name = `ULIDError`, this.code = e;
	}
};
function ee(e) {
	let t = Math.floor(e() * 32) % 32;
	return p$1.charAt(t);
}
function te(e, t, n) {
	return t > e.length - 1 ? e : e.substr(0, t) + n + e.substr(t + 1);
}
function ne(e) {
	let t, n = e.length, r, i, a = e;
	for (; !t && n-- >= 0;) {
		if (r = a[n], i = p$1.indexOf(r), i === -1) throw new h(m.Base32IncorrectEncoding, `Incorrectly encoded string`);
		i === 31 ? a = te(a, n, p$1[0]) : t = te(a, n, p$1[i + 1]);
	}
	if (typeof t == `string`) return t;
	throw new h(m.Base32IncorrectEncoding, `Failed incrementing string`);
}
function g(e) {
	if (e.length !== 26) throw new h(m.DecodeTimeValueMalformed, `Malformed ULID`);
	let t = e.substr(0, 10).toUpperCase().split(``).reverse().reduce((e, t, n) => {
		let r = p$1.indexOf(t);
		if (r === -1) throw new h(m.DecodeTimeInvalidCharacter, `Time decode error: Invalid character: ${t}`);
		return e += r * 32 ** n;
	}, 0);
	if (t > 0xffffffffffff) throw new h(m.DecodeTimeValueMalformed, `Malformed ULID: timestamp too large: ${t}`);
	return t;
}
function _(e) {
	let t = re(), r = t && (t.crypto || t.msCrypto) || (n$1 === void 0 ? null : n$1);
	if (typeof r?.getRandomValues == `function`) return () => {
		let e = /* @__PURE__ */ new Uint8Array(1);
		return r.getRandomValues(e), e[0] / 256;
	};
	if (typeof r?.randomBytes == `function`) return () => r.randomBytes(1).readUInt8() / 256;
	if (n$1?.randomBytes) return () => n$1.randomBytes(1).readUInt8() / 256;
	throw new h(m.PRNGDetectFailure, `Failed to find a reliable PRNG`);
}
function re() {
	return ie() ? self : typeof window < `u` ? window : typeof global < `u` ? global : typeof globalThis < `u` ? globalThis : null;
}
function v(e, t) {
	let n = ``;
	for (; e > 0; e--) n = ee(t) + n;
	return n;
}
function y(e, t = 10) {
	if (isNaN(e)) throw new h(m.EncodeTimeValueMalformed, `Time must be a number: ${e}`);
	if (e > 0xffffffffffff) throw new h(m.EncodeTimeSizeExceeded, `Cannot encode a time larger than 281474976710655: ${e}`);
	if (e < 0) throw new h(m.EncodeTimeNegative, `Time must be positive: ${e}`);
	if (Number.isInteger(e) === !1) throw new h(m.EncodeTimeValueMalformed, `Time must be an integer: ${e}`);
	let n, r = ``;
	for (let i = t; i > 0; i--) n = e % 32, r = p$1.charAt(n) + r, e = (e - n) / 32;
	return r;
}
function ie() {
	return typeof WorkerGlobalScope < `u` && self instanceof WorkerGlobalScope;
}
function ae(e) {
	let t = e || _(), n = 0, r;
	return function(e) {
		let i = !e || isNaN(e) ? Date.now() : e;
		if (i <= n) {
			let e = r = ne(r);
			return y(n, 10) + e;
		}
		n = i;
		let a = r = v(16, t);
		return y(i, 10) + a;
	};
}
function oe(e, t) {
	let n = t || _();
	return y(!e || isNaN(e) ? Date.now() : e, 10) + v(16, n);
}
const ue = /^(?:0|[1-9]\d*)$/;
function de(e) {
	let t = e?.["$retention"];
	return t === void 0 ? {
		mode: `default`,
		wellFormed: !1,
		unsupported: !1
	} : ue.test(t) ? t === `0` ? {
		mode: `none`,
		raw: t,
		wellFormed: !0,
		unsupported: !1
	} : {
		mode: `default`,
		raw: t,
		wellFormed: !0,
		unsupported: !0
	} : {
		mode: `default`,
		raw: t,
		wellFormed: !1,
		unsupported: t !== "default"
	};
}
const fe = new TextEncoder();
var b = class extends Error {
	constructor(e) {
		super(e), this.name = `AttributeValidationError`;
	}
};
function pe(e) {
	let t = fe.encode(JSON.stringify(e)).length;
	if (t > 8192) throw new b(`Attribute eventData exceeds limit 8192 UTF-8 JSON bytes (received ${t} bytes). Split the changes into smaller setAttributes() calls.`);
}
function me(e, t) {
	if (typeof e != `string`) throw new b(`Attribute key must be a string, got ${typeof e}`);
	if (e.length === 0) throw new b(`Attribute key must not be empty`);
	if (e.length > 256) throw new b(`Attribute key length ${e.length} exceeds limit 256: ${JSON.stringify(e.slice(0, 32))}…`);
	if (!t && e.startsWith(`$`)) throw new b(`Attribute key ${JSON.stringify(e)} starts with reserved prefix "$" — that namespace is reserved for framework/library code. Set { allowReservedAttributes: true } only if your caller is framework-level.`);
}
function he(e) {
	if (e !== null && typeof e != `string`) throw new b(`Attribute value must be a string or null, got ${typeof e}`);
	if (e === null) return;
	let t = fe.encode(e).length;
	if (t > 256) throw new b(`Attribute value byte length ${t} exceeds limit 256`);
}
function ge$1(e, t, n) {
	return t === null ? n?.has(e) ? -1 : 0 : +(n === void 0 || !n.has(e));
}
function _e$1(e, t = {}) {
	let n = /* @__PURE__ */ new Set(), r = t.existingKeys === void 0 ? void 0 : t.existingKeys instanceof Set ? t.existingKeys : new Set(t.existingKeys), i = r?.size ?? 0;
	for (let { key: t, value: a } of e) {
		if (n.has(t)) throw new b(`Attribute key ${JSON.stringify(t)} appears more than once in the same batch`);
		n.add(t), i += ge$1(t, a, r);
	}
	if (i > 64) throw new b(`Run attribute count would exceed limit 64 (post-merge ${i})`);
}
function ve$1(e, t = {}) {
	for (let { key: n, value: r } of e) me(n, t.allowReservedAttributes === !0), he(r);
	_e$1(e, t);
}
function ye$1(e, t) {
	let n = { ...e ?? {} };
	for (let { key: e, value: r } of t) r === null ? delete n[e] : n[e] = r;
	return n;
}
const be$1 = new TextEncoder();
const x = E$2().min(1, { error: `Attribute key must not be empty` }).max(256, { error: `Attribute key exceeds limit 256` });
const S = E$2().refine((e) => be$1.encode(e).length <= 256, { error: `Attribute value exceeds limit 256 UTF-8 bytes` }).nullable();
const xe$1 = Ro$1({
	key: x,
	value: S
});
const Se$1 = z$2(xe$1).superRefine((e, t) => {
	try {
		_e$1(e);
	} catch (n) {
		if (!(n instanceof b)) throw n;
		t.addIssue({
			code: `custom`,
			message: n.message,
			input: e
		});
	}
});
function C(e, t) {
	return Object.hasOwn(e, t) ? e[t] : void 0;
}
function w$1(e) {
	return e.eventType === `noop`;
}
const Ce$1 = {
	attr_set: `attr_set`,
	step_created: `step_created`,
	step_started: `step_started`,
	step_retrying: `step_retrying`,
	step_completed: `step_terminal`,
	step_failed: `step_terminal`,
	wait_created: `wait_created`,
	wait_completed: `wait_completed`,
	rate_created: `rate_created`,
	rate_acquired: `rate_terminal`,
	rate_failed: `rate_terminal`,
	hook_created: `hook_created`,
	hook_disposed: `hook_disposed`,
	run_started: `run_started`
};
function T$1(e) {
	return C(Ce$1, e);
}
const we$1 = /* @__PURE__ */ new Set([
	`attr_set`,
	`step_terminal`,
	`wait_completed`,
	`rate_terminal`,
	`hook_disposed`
]);
function Te$1(e) {
	let t = T$1(e.eventType);
	if (t !== void 0) return t === `run_started` ? {
		eventClass: t,
		entity: ``
	} : e.correlationId ? {
		eventClass: t,
		entity: e.correlationId
	} : void 0;
}
const Ee$1 = {
	run_created: [`input`],
	run_started: [`input`],
	run_completed: [`output`],
	run_failed: [`error`],
	step_created: [`input`],
	step_started: [`input`],
	step_completed: [`result`],
	step_failed: [`error`],
	step_retrying: [`error`],
	hook_created: [`metadata`],
	hook_received: [`payload`]
};
const De$1 = [];
function E$1(e) {
	return C(Ee$1, e) ?? De$1;
}
const ke$1 = Fc$1.instanceof(Uint8Array);
const Ae$1 = Fc$1.any();
const D$1 = Fc$1.union([ke$1, Ae$1]);
const O$1 = Fc$1.object({
	token: Fc$1.string().min(1),
	hookId: Fc$1.string().optional(),
	tokenRetentionUntil: Fc$1.coerce.date().optional(),
	metadata: D$1.optional()
});
function k$1(e) {
	if (!e.startsWith(`wrun_`) || e.length <= 5) throw Error(`Not a workflow run id: "${e}"`);
	return `hook_${e.slice(5)}`;
}
function Me$1(e, t) {
	return e.startsWith(`wrun_`) && t === k$1(e);
}
const A$1 = Fc$1.enum([
	`run_created`,
	`run_started`,
	`run_completed`,
	`run_failed`,
	`run_cancelled`,
	`attr_set`,
	`step_created`,
	`step_completed`,
	`step_failed`,
	`step_retrying`,
	`step_started`,
	`hook_created`,
	`hook_received`,
	`hook_disposed`,
	`hook_conflict`,
	`wait_created`,
	`wait_completed`,
	`rate_created`,
	`rate_acquired`,
	`rate_failed`,
	`noop`
]);
A$1.extract([
	`run_created`,
	`run_started`,
	`run_completed`,
	`run_failed`,
	`run_cancelled`
]).options;
const Pe$1 = A$1.extract([
	`run_completed`,
	`run_failed`,
	`run_cancelled`
]).options;
function Fe$1(e) {
	return Pe$1.includes(e);
}
const Ie$1 = A$1.extract([
	`step_created`,
	`step_completed`,
	`step_failed`,
	`step_retrying`,
	`step_started`
]).options;
function Le$1(e) {
	return Ie$1.includes(e);
}
A$1.extract([`step_completed`, `step_failed`]).options, A$1.extract([
	`hook_created`,
	`hook_received`,
	`hook_disposed`
]).options;
const Re$1 = A$1.extract([`hook_disposed`, `hook_received`]).options;
function ze$1(e) {
	return Re$1.includes(e);
}
A$1.extract([`wait_created`, `wait_completed`]).options;
const Be$1 = A$1.extract([
	`rate_created`,
	`rate_acquired`,
	`rate_failed`
]).options;
function Ve$1(e) {
	return Be$1.includes(e);
}
const He$1 = A$1.extract([
	`step_created`,
	`hook_created`,
	`wait_created`,
	`rate_created`
]).options;
function Ue$1(e) {
	return He$1.includes(e);
}
function We$1(e, t) {
	if (t !== `none` || !(`eventData` in e)) return e;
	let n = e.eventData;
	if (!n || typeof n != `object`) {
		let { eventData: t, ...n } = e;
		return n;
	}
	let r = E$1(e.eventType);
	if (r.length === 0) return e;
	let i = { ...n };
	for (let e of r) delete i[e];
	let { eventData: a, ...o } = e;
	return {
		...o,
		...Object.keys(i).length > 0 ? { eventData: i } : {}
	};
}
const j$1 = Fc$1.object({
	eventType: A$1,
	correlationId: Fc$1.string().optional(),
	specVersion: Fc$1.number().optional()
});
const M$1 = {
	ttfs: Fc$1.number().optional(),
	stso: Fc$1.number().optional(),
	stepCount: Fc$1.number().int().positive().optional(),
	eventCount: Fc$1.number().int().positive().optional(),
	rsfs: Fc$1.number().optional(),
	finalSchedulingReplay: Fc$1.number().optional(),
	optimizations: Fc$1.array(Fc$1.string()).optional()
};
const N$1 = j$1.extend({
	eventType: Fc$1.literal(`step_completed`),
	correlationId: Fc$1.string(),
	eventData: Fc$1.object({
		stepName: Fc$1.string().optional(),
		workflowName: Fc$1.string().optional(),
		result: D$1,
		...M$1
	})
});
const P$1 = j$1.extend({
	eventType: Fc$1.literal(`step_failed`),
	correlationId: Fc$1.string(),
	eventData: Fc$1.object({
		stepName: Fc$1.string().optional(),
		error: D$1,
		attempt: Fc$1.number().int().positive().optional(),
		...M$1
	})
});
const F$1 = j$1.extend({
	eventType: Fc$1.literal(`step_retrying`),
	correlationId: Fc$1.string(),
	eventData: Fc$1.object({
		stepName: Fc$1.string().optional(),
		error: D$1,
		retryAfter: Fc$1.coerce.date().optional(),
		attempt: Fc$1.number().int().positive().optional(),
		creatorMessageId: Fc$1.string().optional()
	})
});
const I$1 = j$1.extend({
	eventType: Fc$1.literal(`step_started`),
	correlationId: Fc$1.string(),
	eventData: Fc$1.object({
		stepName: Fc$1.string().optional(),
		attempt: Fc$1.number().optional(),
		workflowName: Fc$1.string().optional(),
		input: D$1.optional(),
		inline: Fc$1.boolean().optional(),
		ownerMessageId: Fc$1.string().optional()
	}).optional()
});
const Ge$1 = j$1.extend({
	eventType: Fc$1.literal(`step_created`),
	correlationId: Fc$1.string(),
	eventData: Fc$1.object({
		stepName: Fc$1.string(),
		workflowName: Fc$1.string().optional(),
		input: D$1,
		inline: Fc$1.boolean().optional(),
		creatorMessageId: Fc$1.string().optional()
	})
});
const Ke$1 = j$1.extend({
	eventType: Fc$1.literal(`hook_created`),
	correlationId: Fc$1.string(),
	eventData: Fc$1.object({
		token: Fc$1.string(),
		tokenRetentionUntil: Fc$1.coerce.date().optional(),
		metadata: D$1.optional(),
		isWebhook: Fc$1.boolean().optional(),
		isSystem: Fc$1.boolean().optional(),
		force: Fc$1.boolean().optional(),
		forceClaimedFrom: Fc$1.object({
			runId: Fc$1.string(),
			hookId: Fc$1.string(),
			workflowName: Fc$1.string().optional(),
			deploymentId: Fc$1.string().optional(),
			runSpecVersion: Fc$1.number().optional()
		}).optional()
	})
});
const qe$1 = j$1.extend({
	eventType: Fc$1.literal(`hook_received`),
	correlationId: Fc$1.string(),
	eventData: Fc$1.object({
		token: Fc$1.string().optional(),
		workflowName: Fc$1.string().optional(),
		payload: D$1
	})
});
const Je$1 = j$1.extend({
	eventType: Fc$1.literal(`hook_disposed`),
	correlationId: Fc$1.string(),
	eventData: Fc$1.object({
		token: Fc$1.string().optional(),
		forceClaimedBy: Fc$1.object({
			runId: Fc$1.string(),
			hookId: Fc$1.string()
		}).optional()
	}).optional()
});
const Ye$1 = j$1.extend({
	eventType: Fc$1.literal(`hook_conflict`),
	correlationId: Fc$1.string(),
	eventData: Fc$1.object({
		token: Fc$1.string(),
		conflictingRunId: Fc$1.string().optional(),
		forceRefusedReason: Fc$1.literal(`victim-spec-version`).optional()
	})
});
const Xe$1 = j$1.extend({
	eventType: Fc$1.literal(`noop`),
	eventData: Fc$1.object({ sealed: Fc$1.boolean().optional() }).passthrough().optional()
});
const Ze$1 = j$1.extend({
	eventType: Fc$1.literal(`wait_created`),
	correlationId: Fc$1.string(),
	eventData: Fc$1.object({
		resumeAt: Fc$1.coerce.date(),
		creatorMessageId: Fc$1.string().optional()
	})
});
const Qe$1 = j$1.extend({
	eventType: Fc$1.literal(`wait_completed`),
	correlationId: Fc$1.string(),
	eventData: Fc$1.object({ resumeAt: Fc$1.coerce.date().optional() }).optional()
});
const L$1 = Fc$1.object({
	key: Fc$1.string(),
	limit: Fc$1.number(),
	periodMs: Fc$1.number(),
	expiresAt: Fc$1.coerce.date(),
	burst: Fc$1.number().int().positive().optional()
});
const $e$1 = j$1.extend({
	eventType: Fc$1.literal(`rate_created`),
	correlationId: Fc$1.string(),
	eventData: L$1.extend({
		acquireAt: Fc$1.coerce.date().optional(),
		creatorMessageId: Fc$1.string().optional(),
		lateWakes: Fc$1.number().int().nonnegative().optional(),
		allowReservedKey: Fc$1.literal(!0).optional()
	})
});
const et$1 = j$1.extend({
	eventType: Fc$1.literal(`rate_acquired`),
	correlationId: Fc$1.string(),
	eventData: L$1.partial().extend({
		acquireAt: Fc$1.coerce.date().optional(),
		createdSlot: Fc$1.number().int().positive().optional()
	})
});
const tt$1 = j$1.extend({
	eventType: Fc$1.literal(`rate_failed`),
	correlationId: Fc$1.string(),
	eventData: L$1.extend({
		reason: Fc$1.literal(`max_wait`),
		acquireAt: Fc$1.coerce.date().optional(),
		lateWakes: Fc$1.number().int().nonnegative().optional()
	})
});
const nt$1 = Fc$1.discriminatedUnion(`type`, [Fc$1.object({ type: Fc$1.literal(`workflow`) }), Fc$1.object({
	type: Fc$1.literal(`step`),
	stepId: Fc$1.string(),
	attempt: Fc$1.number()
})]);
const rt$1 = j$1.extend({
	eventType: Fc$1.literal(`attr_set`),
	correlationId: Fc$1.string().optional(),
	eventData: Fc$1.object({
		changes: Se$1,
		writer: nt$1,
		allowReservedAttributes: Fc$1.literal(!0).optional()
	})
});
const it$1 = j$1.extend({
	eventType: Fc$1.literal(`run_created`),
	eventData: Fc$1.object({
		deploymentId: Fc$1.string(),
		workflowName: Fc$1.string(),
		input: D$1,
		executionContext: Fc$1.record(Fc$1.string(), Fc$1.any()).optional(),
		attributes: Fc$1.record(Fc$1.string(), Fc$1.string()).optional(),
		allowReservedAttributes: Fc$1.literal(!0).optional(),
		dynamicWorkflowCode: D$1.optional(),
		dynamicWorkflowCodeRef: Fc$1.string().optional(),
		encryptionPublicKey: Fc$1.string().optional(),
		startHook: O$1.optional()
	}).refine((e) => e.dynamicWorkflowCode === void 0 || e.dynamicWorkflowCodeRef === void 0, {
		path: [`dynamicWorkflowCodeRef`],
		message: `dynamicWorkflowCode and dynamicWorkflowCodeRef are mutually exclusive`
	})
});
const at$1 = j$1.extend({
	eventType: Fc$1.literal(`run_started`),
	eventData: Fc$1.object({
		input: D$1.optional(),
		deploymentId: Fc$1.string().optional(),
		workflowName: Fc$1.string().optional(),
		executionContext: Fc$1.record(Fc$1.string(), Fc$1.any()).optional(),
		attributes: Fc$1.record(Fc$1.string(), Fc$1.string()).optional(),
		allowReservedAttributes: Fc$1.literal(!0).optional(),
		encryptionPublicKey: Fc$1.string().optional(),
		dynamicWorkflowCode: D$1.optional(),
		dynamicWorkflowCodeRef: Fc$1.string().optional(),
		startHook: O$1.optional()
	}).refine((e) => e.dynamicWorkflowCode === void 0 || e.dynamicWorkflowCodeRef === void 0, {
		path: [`dynamicWorkflowCodeRef`],
		message: `dynamicWorkflowCode and dynamicWorkflowCodeRef are mutually exclusive`
	}).optional()
});
const ot$1 = j$1.extend({
	eventType: Fc$1.literal(`run_completed`),
	eventData: Fc$1.object({ output: D$1.optional() })
});
const st$1 = j$1.extend({
	eventType: Fc$1.literal(`run_failed`),
	eventData: Fc$1.object({
		error: D$1,
		errorCode: Fc$1.string().optional()
	})
});
const R$1 = j$1.extend({
	eventType: Fc$1.literal(`run_cancelled`),
	eventData: Fc$1.object({ cancelReason: Fc$1.string().max(512).optional() }).optional()
});
Fc$1.discriminatedUnion(`eventType`, [
	it$1,
	at$1,
	ot$1,
	st$1,
	R$1,
	rt$1,
	Ge$1,
	N$1,
	P$1,
	F$1,
	I$1,
	Ke$1,
	qe$1,
	Je$1,
	Ze$1,
	Qe$1,
	$e$1,
	et$1
]);
Fc$1.discriminatedUnion(`eventType`, [
	it$1,
	at$1,
	ot$1,
	st$1,
	R$1,
	rt$1,
	Ge$1,
	N$1,
	P$1,
	F$1,
	I$1,
	Ke$1,
	qe$1,
	Je$1,
	Ye$1,
	Ze$1,
	Qe$1,
	$e$1,
	et$1,
	tt$1,
	Xe$1
]).and(Fc$1.object({
	runId: Fc$1.string(),
	eventId: Fc$1.string(),
	createdAt: Fc$1.coerce.date(),
	occurredAt: Fc$1.coerce.date().optional(),
	specVersion: Fc$1.number().optional(),
	resumeId: Fc$1.string().optional()
}));
function lt$1(e) {
	return Ue$1(e.eventType) ? !0 : e.eventType === `step_started` && typeof e.eventData?.stepName == `string` && e.eventData.input !== void 0;
}
const z$1 = Fc$1.enum([
	`pending`,
	`running`,
	`completed`,
	`failed`,
	`cancelled`
]);
const ut$1 = z$1.extract([
	`completed`,
	`failed`,
	`cancelled`
]).options;
function dt$1(e) {
	return ut$1.includes(e);
}
const B$1 = Fc$1.object({
	runId: Fc$1.string(),
	status: z$1,
	deploymentId: Fc$1.string(),
	workflowName: Fc$1.string(),
	specVersion: Fc$1.number().optional(),
	executionContext: Fc$1.record(Fc$1.string(), Fc$1.any()).optional(),
	input: D$1.optional(),
	output: D$1.optional(),
	dynamicWorkflowCode: D$1.optional(),
	error: D$1.optional(),
	errorCode: Fc$1.string().optional(),
	attributes: Fc$1.record(Fc$1.string(), Fc$1.string()).default({}),
	encryptionPublicKey: Fc$1.string().optional(),
	startHook: O$1.optional(),
	expiredAt: Fc$1.coerce.date().optional(),
	startedAt: Fc$1.coerce.date().optional(),
	completedAt: Fc$1.coerce.date().optional(),
	createdAt: Fc$1.coerce.date(),
	updatedAt: Fc$1.coerce.date()
});
Fc$1.discriminatedUnion(`status`, [
	B$1.extend({
		status: Fc$1.enum([`pending`, `running`]),
		output: Fc$1.undefined().optional(),
		error: Fc$1.undefined().optional(),
		completedAt: Fc$1.undefined().optional()
	}),
	B$1.extend({
		status: Fc$1.literal(`cancelled`),
		output: Fc$1.undefined().optional(),
		error: Fc$1.undefined().optional(),
		completedAt: Fc$1.coerce.date()
	}),
	B$1.extend({
		status: Fc$1.literal(`completed`),
		output: D$1.optional(),
		error: Fc$1.undefined().optional(),
		completedAt: Fc$1.coerce.date()
	}),
	B$1.extend({
		status: Fc$1.literal(`failed`),
		output: Fc$1.undefined().optional(),
		error: D$1.optional(),
		completedAt: Fc$1.coerce.date()
	})
]);
Fc$1.object({
	runIds: Fc$1.array(Fc$1.string()).min(1).max(500).refine((e) => new Set(e).size === e.length, { message: `runIds must not contain duplicates` }),
	cancelReason: Fc$1.string().max(512).optional()
});
const mt$1 = Fc$1.discriminatedUnion(`outcome`, [
	Fc$1.object({
		runId: Fc$1.string(),
		outcome: Fc$1.literal(`cancelled`)
	}),
	Fc$1.object({
		runId: Fc$1.string(),
		outcome: Fc$1.literal(`already_cancelled`)
	}),
	Fc$1.object({
		runId: Fc$1.string(),
		outcome: Fc$1.literal(`not_cancellable`),
		status: Fc$1.string()
	}),
	Fc$1.object({
		runId: Fc$1.string(),
		outcome: Fc$1.literal(`not_found`)
	}),
	Fc$1.object({
		runId: Fc$1.string(),
		outcome: Fc$1.literal(`failed`),
		code: Fc$1.string(),
		retryable: Fc$1.boolean()
	})
]);
Fc$1.object({
	summary: Fc$1.object({
		requested: Fc$1.number(),
		cancelled: Fc$1.number(),
		alreadyCancelled: Fc$1.number(),
		notCancellable: Fc$1.number(),
		notFound: Fc$1.number(),
		failed: Fc$1.number()
	}),
	results: Fc$1.array(mt$1)
});
const gt$1 = Fc$1.object({ runIds: Fc$1.array(Fc$1.string()).min(1).max(100).refine((e) => new Set(e).size === e.length, { message: `runIds must not contain duplicates` }) });
const _t$1 = Fc$1.discriminatedUnion(`outcome`, [
	Fc$1.object({
		runId: Fc$1.string(),
		outcome: Fc$1.literal(`deleted`)
	}),
	Fc$1.object({
		runId: Fc$1.string(),
		outcome: Fc$1.literal(`already_deleted`)
	}),
	Fc$1.object({
		runId: Fc$1.string(),
		outcome: Fc$1.literal(`skipped`),
		reason: Fc$1.string(),
		status: Fc$1.string()
	}),
	Fc$1.object({
		runId: Fc$1.string(),
		outcome: Fc$1.literal(`not_created`)
	}),
	Fc$1.object({
		runId: Fc$1.string(),
		outcome: Fc$1.literal(`not_found`)
	}),
	Fc$1.object({
		runId: Fc$1.string(),
		outcome: Fc$1.literal(`failed`),
		code: Fc$1.string(),
		retryable: Fc$1.boolean()
	})
]);
Fc$1.object({
	summary: Fc$1.object({
		requested: Fc$1.number(),
		deleted: Fc$1.number(),
		alreadyDeleted: Fc$1.number(),
		skipped: Fc$1.number(),
		notCreated: Fc$1.number(),
		notFound: Fc$1.number(),
		failed: Fc$1.number()
	}),
	results: Fc$1.array(_t$1)
});
const V$1 = Fc$1.enum([
	`pending`,
	`running`,
	`completed`,
	`failed`,
	`cancelled`
]);
Fc$1.object({
	runId: Fc$1.string(),
	stepId: Fc$1.string(),
	stepName: Fc$1.string(),
	status: V$1,
	input: D$1.optional(),
	output: D$1.optional(),
	error: D$1.optional(),
	attempt: Fc$1.number(),
	startedAt: Fc$1.coerce.date().optional(),
	completedAt: Fc$1.coerce.date().optional(),
	createdAt: Fc$1.coerce.date(),
	updatedAt: Fc$1.coerce.date(),
	retryAfter: Fc$1.coerce.date().optional(),
	specVersion: Fc$1.number().optional()
});
const yt$1 = V$1.extract([
	`completed`,
	`failed`,
	`cancelled`
]).options;
function bt$1(e) {
	return yt$1.includes(e);
}
const xt$1 = Fc$1.enum([`waiting`, `completed`]);
Fc$1.object({
	waitId: Fc$1.string(),
	runId: Fc$1.string(),
	status: xt$1,
	resumeAt: Fc$1.coerce.date().optional(),
	completedAt: Fc$1.coerce.date().optional(),
	createdAt: Fc$1.coerce.date(),
	updatedAt: Fc$1.coerce.date(),
	specVersion: Fc$1.number().optional()
});
const Ct$1 = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?$/;
const H$1 = Fc$1.preprocess((e) => typeof e == `string` && Ct$1.test(e) ? `${e.replace(` `, `T`)}Z` : e, Fc$1.coerce.date());
const U$1 = H$1.nullable().optional();
const W$1 = Fc$1.string().nullable().optional();
const G$1 = Fc$1.boolean().nullable().optional();
Fc$1.object({
	runId: Fc$1.string(),
	status: z$1,
	deploymentId: Fc$1.string(),
	workflowName: Fc$1.string(),
	specVersion: Fc$1.coerce.number().optional(),
	attributes: Fc$1.record(Fc$1.string(), Fc$1.string()).default({}),
	createdAt: H$1,
	updatedAt: H$1,
	startedAt: U$1,
	completedAt: U$1,
	errorCode: W$1,
	workflowCoreVersion: W$1,
	workflowEncryptionEnabled: G$1
});
Fc$1.object({
	runId: Fc$1.string(),
	stepId: Fc$1.string(),
	stepName: W$1,
	status: V$1,
	attempt: Fc$1.number().optional(),
	createdAt: H$1,
	updatedAt: H$1,
	startedAt: U$1,
	completedAt: U$1,
	retryAfter: U$1,
	errorCode: W$1,
	workflowCoreVersion: W$1,
	workflowEncryptionEnabled: G$1,
	computeInstanceId: W$1
});
Fc$1.object({
	runId: Fc$1.string(),
	eventId: Fc$1.string(),
	eventType: A$1,
	correlationId: W$1,
	entityId: W$1,
	stepName: W$1,
	workflowName: Fc$1.string(),
	deploymentId: Fc$1.string(),
	specVersion: Fc$1.coerce.number().optional(),
	runCreatedAt: H$1,
	createdAt: H$1,
	region: W$1,
	vercelId: W$1,
	requestId: W$1,
	computeInstanceId: W$1,
	resumeAt: U$1,
	retryAfter: U$1,
	errorCode: W$1,
	workflowCoreVersion: W$1,
	isWebhook: G$1,
	isSystem: G$1,
	workflowEncryptionEnabled: G$1
});
Fc$1.object({
	runId: Fc$1.string(),
	hookId: Fc$1.string(),
	status: Fc$1.enum([
		`created`,
		`received`,
		`disposed`,
		`conflict`
	]),
	createdAt: H$1,
	updatedAt: H$1,
	receivedAt: U$1,
	disposedAt: U$1,
	isWebhook: G$1,
	isSystem: G$1,
	workflowCoreVersion: W$1,
	workflowEncryptionEnabled: G$1
});
Fc$1.object({
	runId: Fc$1.string(),
	waitId: Fc$1.string(),
	status: xt$1,
	resumeAt: U$1,
	createdAt: H$1,
	updatedAt: H$1,
	completedAt: U$1,
	workflowCoreVersion: W$1,
	workflowEncryptionEnabled: G$1
});
Fc$1.object({
	key: Fc$1.string(),
	runCount: Fc$1.coerce.number(),
	firstSeenAt: H$1,
	lastSeenAt: H$1
});
const K$1 = Fc$1.boolean().optional().catch(void 0);
const jt$1 = Fc$1.object({ active: Fc$1.boolean() }).optional().catch(void 0);
const Mt$1 = Fc$1.object({
	invoke: K$1,
	hookRetention: jt$1,
	atomicStartHook: jt$1,
	maxConcurrency: K$1,
	experimental_queueHold: K$1,
	inBandFence: K$1,
	rateLimits: K$1,
	rateEventsInBatch: K$1,
	hookResumeDedup: K$1,
	resolvedHookResume: K$1,
	hookForceClaim: K$1,
	deploymentAffinity: K$1,
	dynamicWorkflowCode: K$1
}).optional().catch(void 0);
function Nt$1(e) {
	let t = Mt$1.parse(e);
	if (t) return Object.fromEntries(Object.entries(t).filter(([, e]) => e !== void 0));
}
const q$1 = `WORKFLOW_SPEC_VERSION`;
function Pt$1(e = process.env, t = {}) {
	let n = t.inBandFence === !0, r = n ? t.rateLimits === !0 ? 10 : 9 : 8, i = e[q$1]?.trim();
	if (i !== void 0 && i !== ``) {
		let e = Number(i);
		return /^\d+$/.test(i) && e >= 6 && e <= 10 ? e >= 9 && !n ? (o(`${q$1}=${i}:no-fence`, `Ignoring ${q$1}=${e}: the World does not declare the in-band writer fence (capabilities.inBandFence) that spec 9 runs need, so new runs use spec ${r}.`), r) : e >= 10 && t.rateLimits !== !0 ? (o(`${q$1}=${i}:no-rate-limits`, `Ignoring ${q$1}=${e}: the World does not reserve rate limit slots (capabilities.rateLimits) that spec 10 runs need, so new runs use spec 9.`), 9) : e : (o(`${q$1}=${i}`, `Ignoring ${q$1}=${JSON.stringify(i)}: expected an integer from 6 to 10, so new runs use spec 8.`), 8);
	}
	return r;
}
function Ft$1(e) {
	return e == null || e <= 1;
}
function It$1(e) {
	return e != null && e > 10;
}
const Lt$1 = Fc$1.string().regex(/^__(?:[a-z][a-z0-9]*_)?wkf_workflow_$/, `Must match __wkf_workflow_ or __{namespace}_wkf_workflow_`);
const Rt$1 = Fc$1.string().regex(/^__(?:[a-z][a-z0-9]*_)?wkf_workflow_.+$/, `Must be a valid queue name with a recognized prefix`);
const zt$1 = Fc$1.string().regex(/^[a-z][a-z0-9]*$/, `Must be lowercase alphanumeric, starting with a letter`);
function Bt$1(e) {
	return e ?? process.env.WORKFLOW_QUEUE_NAMESPACE ?? void 0;
}
function J$1(e, t) {
	if (e !== `workflow`) throw Error(`Unsupported queue kind: ${e}`);
	return t === void 0 ? `__wkf_workflow_` : (zt$1.parse(t), `__${t}_wkf_workflow_`);
}
function Ht$1(e) {
	if (typeof e != `string` || !e.startsWith(`/`) || e.startsWith(`//`) || /[?#\s]/.test(e)) throw TypeError(`Invalid queue route "${String(e)}": must be an absolute path such as "/api/agent/queue", without a query or fragment`);
	return e;
}
function Ut$1(e) {
	if (typeof e != `object` || !e || e instanceof Uint8Array) return;
	let t = e.queueNamespace;
	return typeof t == `string` && zt$1.safeParse(t).success ? t : void 0;
}
function Wt$1(e) {
	let t = e.match(/^(__(?:[a-z][a-z0-9]*_)?wkf_workflow_)(.+)$/);
	if (!t) throw Error(`Invalid queue name: ${e}`);
	return {
		prefix: Lt$1.parse(t[1]),
		id: t[2]
	};
}
const Gt$1 = Fc$1.string().brand().describe(`A stored queue message ID`);
const Kt$1 = Fc$1.record(Fc$1.string(), Fc$1.string());
const qt$1 = Fc$1.object({
	input: Fc$1.unknown(),
	deploymentId: Fc$1.string(),
	workflowName: Fc$1.string(),
	specVersion: Fc$1.number(),
	executionContext: Fc$1.record(Fc$1.string(), Fc$1.any()).optional(),
	dynamicWorkflowCode: D$1.optional(),
	dynamicWorkflowCodeRef: Fc$1.string().optional(),
	attributes: Fc$1.record(Fc$1.string(), Fc$1.string()).optional(),
	allowReservedAttributes: Fc$1.literal(!0).optional(),
	encryptionPublicKey: Fc$1.string().optional(),
	startHook: O$1.optional(),
	environment: Fc$1.string().optional()
}).refine((e) => e.dynamicWorkflowCode === void 0 || e.dynamicWorkflowCodeRef === void 0, {
	path: [`dynamicWorkflowCodeRef`],
	message: `dynamicWorkflowCode and dynamicWorkflowCodeRef are mutually exclusive`
});
const Jt$1 = Fc$1.object({ input: Fc$1.custom((e) => e instanceof Uint8Array, { message: `stepInput.input must be a Uint8Array` }) });
const Yt$1 = Fc$1.object({
	deploymentId: Fc$1.string(),
	specVersion: Fc$1.number(),
	startedAt: Fc$1.number().optional(),
	rootRunId: Fc$1.string().optional()
});
const Xt$1 = Fc$1.object({
	resumeId: Fc$1.string(),
	hookId: Fc$1.string(),
	token: Fc$1.string(),
	payload: Fc$1.unknown(),
	payloadDigest: Fc$1.string(),
	deploymentId: Fc$1.string().optional()
});
const Zt$1 = Fc$1.object({
	resumeRequestedAtMs: Fc$1.number(),
	queuePublishRequestedAtMs: Fc$1.number(),
	strategy: Fc$1.string().optional(),
	consumerStartedAtMs: Fc$1.number().optional(),
	replayStartedAtMs: Fc$1.number().optional(),
	nextStepEncounteredAtMs: Fc$1.number().optional(),
	setupSource: Fc$1.string().optional()
});
const Qt$1 = Fc$1.object({
	runId: Fc$1.string(),
	runSpecVersion: Fc$1.number().int().optional().catch(void 0),
	recovery: Fc$1.literal(!0).optional().catch(void 0),
	invoke: Fc$1.literal(!0).optional(),
	requestId: Fc$1.string().optional(),
	input: Fc$1.unknown().optional(),
	traceCarrier: Kt$1.optional(),
	requestedAt: Fc$1.coerce.date().optional(),
	replayDivergence: Fc$1.object({
		eventId: Fc$1.string(),
		count: Fc$1.number().int().positive(),
		eventIds: Fc$1.array(Fc$1.string()).optional().catch(void 0)
	}).optional(),
	preconditionReinvocations: Fc$1.number().int().positive().optional(),
	serverErrorRetryCount: Fc$1.number().int().optional(),
	deploymentMismatchRetryCount: Fc$1.number().int().nonnegative().optional(),
	waitContinuation: Fc$1.object({
		correlationId: Fc$1.string(),
		attempt: Fc$1.number().int().nonnegative(),
		resumeAtMs: Fc$1.number().optional(),
		hopAtMs: Fc$1.number().optional()
	}).optional().catch(void 0),
	completeWaits: Fc$1.array(Fc$1.string()).optional().catch(void 0),
	stepId: Fc$1.string().optional(),
	stepName: Fc$1.string().optional(),
	stepAttempt: Fc$1.number().int().positive().optional(),
	stepResent: Fc$1.boolean().optional(),
	stepCreatedEventId: Fc$1.string().optional(),
	stepCreatedAt: Fc$1.number().optional().catch(void 0),
	runInput: qt$1.optional(),
	hookInput: Xt$1.optional(),
	stepInput: Jt$1.optional(),
	runContext: Yt$1.optional(),
	hookResumeTiming: Zt$1.optional().catch(void 0),
	wakeEventId: Fc$1.string().optional().catch(void 0)
});
const $t$1 = Fc$1.object({
	__healthCheck: Fc$1.literal(!0),
	correlationId: Fc$1.string(),
	probeRunId: Fc$1.string().optional(),
	runId: Fc$1.string().optional()
});
Fc$1.union([$t$1, Qt$1]);
function tn$1(e) {
	if (typeof e != `object` || !e) return;
	let t = e;
	if (t.__healthCheck !== !0 && typeof t.stepId != `string` && !nn$1(e)) return typeof t.runId == `string` ? t.runId : void 0;
}
function nn$1(e) {
	if (typeof e != `object` || !e) return !1;
	let t = e.waitContinuation;
	return typeof t == `object` && !!t && Number.isFinite(t.resumeAtMs);
}
function Y$1(e) {
	if (typeof e != `object` || !e) return;
	let t = e;
	if (t.__healthCheck === !0 || typeof t.runId != `string`) return;
	let n = (e) => typeof e == `object` && e && typeof e.specVersion == `number` ? e.specVersion : void 0;
	return n(t.runInput) ?? n(t.runContext) ?? (typeof t.runSpecVersion == `number` ? t.runSpecVersion : void 0);
}
function rn$1(e) {
	let t = Y$1(e);
	return t !== void 0 && t >= 9;
}
function an$1(e) {
	return rn$1(e) ? tn$1(e) : void 0;
}
const un$1 = Fc$1.object({
	deploymentId: Fc$1.string(),
	workflowName: Fc$1.string(),
	runSpecVersion: Fc$1.number().optional(),
	workflowCoreVersion: Fc$1.string().optional(),
	nodeVersion: Fc$1.string().optional(),
	traceCarrier: Kt$1.optional(),
	encryptionPublicKey: Fc$1.string().optional(),
	hookResumeInputVersion: Fc$1.number().optional()
});
const dn$1 = Fc$1.object({ hookResumeDedupVersion: Fc$1.number() });
const fn$1 = Fc$1.object({
	runId: Fc$1.string(),
	hookId: Fc$1.string(),
	workflowName: Fc$1.string().optional(),
	deploymentId: Fc$1.string().optional(),
	runSpecVersion: Fc$1.number().optional()
});
const pn$1 = Fc$1.object({
	runId: Fc$1.string(),
	hookId: Fc$1.string(),
	token: Fc$1.string(),
	ownerId: Fc$1.string(),
	projectId: Fc$1.string(),
	environment: Fc$1.string(),
	metadata: D$1.optional(),
	createdAt: Fc$1.coerce.date(),
	specVersion: Fc$1.number().optional(),
	isWebhook: Fc$1.boolean().optional(),
	isSystem: Fc$1.boolean().optional(),
	tokenRetentionUntil: Fc$1.coerce.date().optional(),
	resumeContext: un$1.optional(),
	resumeCapabilities: dn$1.optional(),
	claimedFrom: fn$1.optional()
});
function mn$1(e = process.env) {
	return c$1(`WORKFLOW_NODE_HTTP`, !1, e);
}
async function hn$1(e, t, n, r, i = {}) {
	let a = Bt$1(r);
	J$1(`workflow`, a);
	let o = 0, s, c = !0;
	for (; c;) {
		let r = await e.list({
			status: [`pending`, `running`],
			resolveData: `none`,
			pagination: { cursor: s }
		});
		for (let e of r.data) try {
			await t(`${J$1(`workflow`, Ut$1(e.executionContext) ?? a)}${e.workflowName}`, {
				runId: e.runId,
				...typeof e.specVersion == `number` && { runSpecVersion: e.specVersion },
				...i.queueLost === !0 && { recovery: !0 }
			}), o++;
		} catch (t) {
			console.warn(`[${n}] Failed to re-enqueue run ${e.runId}: ${t}`);
		}
		c = r.hasMore, s = r.cursor ?? void 0;
	}
	o > 0 && gn$1() && console.debug(`[${n}] Re-enqueued ${o} active run(s) on startup`);
}
function gn$1() {
	let e = typeof process < `u` ? process.env.DEBUG : void 0;
	return typeof e == `string` ? e.includes(`workflow:`) || e === `*` : !1;
}
const _n$1 = Fc$1.lazy(() => Fc$1.union([
	Fc$1.string(),
	Fc$1.number(),
	Fc$1.boolean(),
	Fc$1.null(),
	Fc$1.array(_n$1),
	Fc$1.record(Fc$1.string(), _n$1)
]));
Fc$1.object({
	currentLookbackDays: Fc$1.number(),
	maxLookbackDays: Fc$1.number(),
	currentWindowStart: Fc$1.coerce.date(),
	maxWindowStart: Fc$1.coerce.date(),
	upgradeAvailable: Fc$1.boolean()
});
Fc$1.object({
	message: Fc$1.string(),
	stack: Fc$1.string().optional(),
	code: Fc$1.string().optional()
});
function wn$1(e) {
	if (e.length !== 26) return !1;
	for (let t = 0; t < 10; t++) if (e[t] !== `0`) return !1;
	for (let t = 10; t < 26; t++) {
		let n = e.charCodeAt(t);
		if (n < 48 || n > 57) return !1;
	}
	return !0;
}
function Tn$1(e) {
	let t = e.indexOf(`_`);
	return t === -1 ? e : e.slice(t + 1);
}
function En$1(e) {
	if (!Number.isSafeInteger(e) || e < 1) throw RangeError(`Invalid event slot: ${e}`);
	return `evnt_${String(e).padStart(26, `0`)}`;
}
function X$1(e) {
	let t = Tn$1(e);
	if (!wn$1(t)) return null;
	let n = Number(t);
	return Number.isSafeInteger(n) && n >= 1 ? n : null;
}
function Dn$1(e) {
	let t = X$1(e);
	if (t === null) throw Error(`Event id is not slot-numbered: ${e}. This World allocates event positions the runtime cannot read.`);
	return t;
}
function On$1(e) {
	return e.eventType === `run_created` || e.eventType === `run_started` && X$1(e.eventId) === 1;
}
const kn$1 = Fc$1.object({
	eventsCursor: Fc$1.string().nullable(),
	createdAt: Fc$1.coerce.date(),
	eventCount: Fc$1.number().int().nonnegative().optional(),
	rngDraws: Fc$1.number().int().nonnegative().optional(),
	serdeRootPtr: Fc$1.number().int().optional(),
	lastUlid: Fc$1.string().optional(),
	engineVersion: Fc$1.string().optional(),
	clockMs: Fc$1.number().optional(),
	formatVersion: Fc$1.number().int().optional()
});
const Z$1 = [
	87,
	83,
	78,
	80
];
function An$1(e, t) {
	let n = new TextEncoder().encode(JSON.stringify(e)), r = new Uint8Array(9 + n.length + t.length);
	return r.set(Z$1, 0), r[4] = 1, new DataView(r.buffer).setUint32(5, n.length, !0), r.set(n, 9), r.set(t, 9 + n.length), r;
}
function jn$1(e) {
	if (e.length < 9) return null;
	for (let t = 0; t < Z$1.length; t++) if (e[t] !== Z$1[t]) return null;
	if (e[4] !== 1) return null;
	let t = new DataView(e.buffer, e.byteOffset, e.byteLength).getUint32(5, !0);
	if (9 + t > e.length) return null;
	try {
		let n = new TextDecoder().decode(e.subarray(9, 9 + t));
		return {
			metadata: kn$1.passthrough().parse(JSON.parse(n)),
			data: e.subarray(9 + t)
		};
	} catch {
		return null;
	}
}
const Mn$1 = Fc$1.string().ulid();
const Nn$1 = Fc$1.templateLiteral([`wrun_`, Fc$1.ulid()]);
function Pn$1(e) {
	if (wn$1(e)) return null;
	let t = Mn$1.safeParse(e);
	return t.success ? new Date(g(t.data)) : null;
}
function Fn$1(e, t, n = 864e5, r = 3e5) {
	let i = Pn$1(e.startsWith(t) ? e.slice(t.length) : e);
	if (!i) return `Invalid runId: "${e}" is not a valid ULID`;
	let a = (/* @__PURE__ */ new Date()).getTime() - i.getTime();
	return a > 0 && a <= n || a <= 0 && -a <= r ? null : `Invalid runId timestamp: embedded timestamp is ${Math.round(Math.abs(a) / 1e3)}s in the ${a > 0 ? `past` : `future`} (threshold: ${Math.round((a > 0 ? n : r) / 1e3)}s)`;
}
const In$1 = [
	`created`,
	`started`,
	`completed`,
	`failed`,
	`cancelled`
];
const Ln$1 = [
	`created`,
	`started`,
	`completed`,
	`failed`,
	`retrying`
];
function Rn$1(e, t) {
	return e.startsWith(`hook_`) ? {
		kind: `hook`,
		name: `hook`
	} : e.startsWith(`wait_`) ? {
		kind: `wait`,
		name: `sleep`
	} : e.startsWith(`run_`) ? {
		kind: `run`,
		name: t
	} : e === `attr_set` ? {
		kind: `attributes`,
		name: `attributes`
	} : {
		kind: `other`,
		name: `other`
	};
}
function Q$1(e, t) {
	return e < t ? -1 : +(e > t);
}
function $$1(e) {
	let t = Number(e);
	return Number.isFinite(t) && t > 0 ? t : 0;
}
function zn$1(e) {
	return w$1({ eventType: e }) ? null : e.startsWith(`step_`) ? `step` : e.startsWith(`hook_`) ? `hook` : `run`;
}
function Bn$1(e) {
	let t = /* @__PURE__ */ new Map(), n = {
		run: 0,
		step: 0,
		hook: 0,
		stream: $$1(e.streamBytes)
	}, r = 0, i = 0, a = (e, a, o, s, c, l) => {
		if (s <= 0) return;
		let u = `${e}\u0000${a}`, d = t.get(u);
		d || (d = {
			kind: e,
			name: a,
			events: 0,
			share: 0,
			retries: 0,
			calls: 0
		}, t.set(u, d)), d.events += s, d.retries += c, r += s, i += c, n[o] += l;
	}, o = {
		hook: 0,
		wait: 0
	}, s = e.hookGroups, c = 0, l = {
		events: 0,
		byType: {
			created: 0,
			started: 0,
			completed: 0,
			failed: 0,
			cancelled: 0
		}
	};
	for (let t of e.eventGroups) {
		let i = zn$1(t.eventType);
		if (!i) continue;
		let u = t.eventType.slice(4);
		t.eventType.startsWith(`run_`) && In$1.includes(u) && (l.byType[u] += $$1(t.events)), t.eventType.startsWith(`run_`) && (l.events += $$1(t.events)), t.eventType === `hook_created` && (o.hook += $$1(t.events)), t.eventType === `wait_created` && (o.wait += $$1(t.events));
		let { kind: d, name: f } = Rn$1(t.eventType, e.workflowName);
		d === `hook` && s ? (c += $$1(t.events), r += $$1(t.events), n[i] += $$1(t.bytes)) : a(d, f, i, $$1(t.events), 0, $$1(t.bytes));
	}
	if (s) {
		let e = 0;
		for (let n of s) {
			let r = $$1(n.events);
			r <= 0 || !n.hookId || (e += r, t.set(`hook\u0000${n.hookId}`, {
				kind: `hook`,
				name: n.token || n.hookId,
				id: n.hookId,
				events: r,
				share: 0,
				retries: 0,
				calls: 1
			}));
		}
		c > e && t.set(`hook\0`, {
			kind: `hook`,
			name: `hook`,
			events: c - e,
			share: 0,
			retries: 0,
			calls: 0
		});
	}
	let u = {
		hook: $$1(o.hook),
		wait: $$1(e.calls?.wait ?? o.wait)
	}, d = {
		steps: 0,
		events: 0,
		byType: {
			created: 0,
			started: 0,
			completed: 0,
			failed: 0,
			retrying: 0,
			other: 0
		}
	}, f = 0;
	for (let n of e.stepGroups) {
		f += $$1(n.restarts);
		let e = {
			created: $$1(n.created),
			started: $$1(n.started),
			completed: $$1(n.completed),
			failed: $$1(n.failed),
			retrying: $$1(n.retries)
		}, r = $$1(n.events);
		if (r <= 0) continue;
		d.steps += $$1(n.steps), d.events += r;
		let i = 0;
		for (let t of Ln$1) d.byType[t] += e[t], i += e[t];
		d.byType.other += Math.max(0, r - i);
		let o = n.stepName || `(unknown step)`;
		a(`step`, o, `step`, $$1(n.events), $$1(n.retries), $$1(n.bytes));
		let s = t.get(`step\u0000${o}`);
		s && (s.calls += $$1(n.steps));
	}
	for (let e of t.values()) e.kind === `run` && (e.calls = 1), e.kind === `hook` && !s && (e.calls = u.hook), e.kind === `wait` && (e.calls = u.wait), (e.kind === `attributes` || e.kind === `other`) && (e.calls = e.events);
	let p = [...t.values()].map((e) => ({
		...e,
		share: r > 0 ? e.events / r : 0
	})).sort((e, t) => t.events - e.events || Q$1(e.name, t.name) || Q$1(e.kind, t.kind) || Q$1(e.id ?? ``, t.id ?? ``));
	return {
		runId: e.runId,
		status: e.status,
		workflowName: e.workflowName,
		billed: e.billed === !0,
		inProgress: !dt$1(e.status),
		events: r,
		billableEvents: r,
		retries: {
			count: i,
			events: i + f
		},
		runEvents: l,
		stepEvents: d,
		eventsBySpan: p,
		dataWritten: Vn$1(e, n),
		dataPurged: e.dataPurged === !0,
		dataRetained: e.dataRetained ?? null
	};
}
function Vn$1(e, t) {
	let n = e.dataPurged ? e.savedDataWritten : void 0, r = n ? {
		run: $$1(n.run),
		step: $$1(n.step),
		hook: $$1(n.hook),
		stream: $$1(n.stream)
	} : t;
	return {
		bytes: r.run + r.step + r.hook + r.stream,
		byEntity: r,
		source: e.dataPurged ? n ? `saved-at-purge` : `left-after-purge` : `log`
	};
}
const e$1 = (() => {
	let e = globalThis.process;
	return e?.env ? e.env.FORCE_COLOR && e.env.FORCE_COLOR !== `0` ? !0 : !e.env.NO_COLOR && !!e.stdout?.isTTY : !1;
})();
const t = (t, n) => (r) => e$1 ? `\x1b[${t}m${r}\x1b[${n}m` : r;
const n = {
	bold: t(1, 22),
	dim: t(2, 22),
	italic: t(3, 23),
	red: t(31, 39),
	blue: t(34, 39),
	cyan: t(36, 39),
	yellow: t(33, 39),
	magenta: t(35, 39)
};
const r = {
	info: n.blue,
	help: n.cyan,
	warn: n.yellow,
	error: n.red
};
function a(e) {
	let t = Array.isArray(e) ? e.join(`
`) : e;
	return r.info(`${n.bold(`hint:`)} ${t}`);
}
function s(e) {
	return r.info(`${n.bold(`docs:`)} ${e}`);
}
function c(e) {
	return n.italic(`${n.dim("`")}${e}${n.dim("`")}`);
}
function l(e) {
	return n.dim(e);
}
function u(e) {
	return n.bold(e);
}
function d(e) {
	return n.red(e);
}
function f(e) {
	return n.magenta(e);
}
function p(e, t) {
	let n = [e];
	return t.forEach((e, r) => {
		let i = e.split(`
`), a = r === t.length - 1, o = a ? `╰▶ ` : `├▶ `, s = a ? `   ` : `│  `, c = i.map((e, t) => `${t === 0 ? o : s}${e}`);
		n.push(...c);
	}), n.join(`
`);
}
function e(e, t, n) {
	let r = Symbol.for(`${e}/v${t}`), i = globalThis, a = i[r];
	if (a !== void 0) return a;
	let o = n();
	return i[r] = o, o;
}
function ge(e, t) {
	if (typeof t != `string`) return null;
	let [n, r, ...i] = t.split(`//`);
	if (n !== e || !r || i.length === 0) return null;
	let a = i.join(`//`), o = a.split(`/`).at(-1) ?? ``, s = ``;
	return s = r.startsWith(`./`) ? r.split(`/`).at(-1) ?? `` : (r.split(`@`).slice(0, -1).join(`@`) || r.split(`@`)[0])?.split(`/`).at(-1) ?? ``, [`default`, `__default`].includes(o) && s && (o = s), {
		shortName: o,
		moduleSpecifier: r,
		functionName: a
	};
}
function _e(e) {
	return ge(`workflow`, e);
}
function ve(e) {
	return ge(`step`, e);
}
function ye(e) {
	return we(ve(e), e);
}
function be(e) {
	return we(_e(e), e);
}
function xe(e) {
	return _e(e)?.shortName ?? Ce(`workflow`, e) ?? e;
}
function Se(e) {
	return ve(e)?.shortName ?? Ce(`step`, e) ?? e;
}
function Ce(e, t) {
	if (!t.startsWith(`${e}--`)) return null;
	let n = t.split(`--`).filter(Boolean), r = n.at(-1)?.split(`-`).filter(Boolean).at(-1) ?? ``;
	if ([`default`, `__default`].includes(r)) {
		let t = n.at(-2)?.split(`-`).filter(Boolean).at(-1);
		t && t !== e && (r = t);
	}
	return r || null;
}
function we(e, t) {
	return e ? `${e.shortName} (${e.moduleSpecifier})` : t;
}
const Te = 2 ** 32 - 1;
const Ee = Te - 1;
var De = class extends Error {
	constructor(e, t, n, r) {
		super(e), this.name = `DevalueError`, this.path = t.join(``), this.value = n, this.root = r;
	}
};
const Oe = Symbol();
function ke(e, t) {
	let n = [];
	for (let r = 0; r < e.length; r += 1) {
		let i = e[r];
		i === Oe ? n.push(`.get(${t(e[++r])})`) : typeof i == `number` ? n.push(`[${i}]`) : n.push(Ue(i));
	}
	return n;
}
const Ae = Object.getOwnPropertyNames(Object.prototype).sort().join(`\0`);
function je(e) {
	let t = Object.getPrototypeOf(e);
	return t === Object.prototype || t === null || Object.getPrototypeOf(t) === null || Object.getOwnPropertyNames(t).sort().join(`\0`) === Ae;
}
function Me(e) {
	return Object.prototype.toString.call(e).slice(8, -1);
}
function Ne(e) {
	return typeof Buffer < `u` && Buffer.isBuffer(e);
}
const Pe = /["<\\\u0000-\u001f\u2028\u2029]/;
const Fe = /[<\u2028\u2029]/g;
const Ie = {
	"<": `\\u003C`,
	"\u2028": `\\u2028`,
	"\u2029": `\\u2029`
};
function Le(e) {
	return Ie[e];
}
function Re(e) {
	return !Pe.test(e) && e.isWellFormed() ? `"${e}"` : JSON.stringify(e).replace(Fe, Le);
}
const ze = /* @__PURE__ */ new Map();
function Be(e) {
	if (e.length > 64) return Re(e);
	let t = ze.get(e);
	return t === void 0 && (ze.size >= 1024 && ze.clear(), t = Re(e), ze.set(e, t)), t;
}
function Ve(e) {
	let t = Object.getOwnPropertySymbols(e);
	return t.length === 0 ? t : t.filter((t) => Object.getOwnPropertyDescriptor(e, t)?.enumerable);
}
const He = /^[a-zA-Z_$][a-zA-Z_$0-9]*$/;
function Ue(e) {
	return He.test(e) ? `.` + e : `[` + JSON.stringify(e) + `]`;
}
function We(e) {
	return !(!Number.isInteger(e) || e < 0 || e > Ee);
}
function Ge(e) {
	return !(!Number.isInteger(e) || e < 0 || e > Te);
}
function Ke(e) {
	if (e.length === 0 || e.length > 1 && e.charCodeAt(0) === 48) return !1;
	for (let t = 0; t < e.length; t++) {
		let n = e.charCodeAt(t);
		if (n < 48 || n > 57) return !1;
	}
	return We(+e);
}
function qe(e) {
	for (var t = e.length - 1; t >= 0 && !Ke(e[t]); t--);
	return t + 1;
}
function Je(e) {
	let t = Object.keys(e);
	return t.length = qe(t), t;
}
function Ye(e) {
	return new Uint8Array(e).toBase64();
}
function Xe(e) {
	return Uint8Array.fromBase64(e).buffer;
}
function Ze(e) {
	return Buffer.from(e).toString(`base64`);
}
function Qe(e) {
	return Uint8Array.from(Buffer.from(e, `base64`)).buffer;
}
function $e(e) {
	let t = new Uint8Array(e), n = ``, r = 32768;
	for (let e = 0; e < t.length; e += r) {
		let i = t.subarray(e, e + r);
		n += String.fromCharCode.apply(null, i);
	}
	return btoa(n);
}
function et(e) {
	let t = atob(e), n = t.length, r = new Uint8Array(n);
	for (let e = 0; e < n; e++) r[e] = t.charCodeAt(e);
	return r.buffer;
}
const tt = typeof Uint8Array.fromBase64 == `function`;
const nt = typeof process == `object` && process.versions?.node !== void 0;
const rt = tt ? Ye : nt ? Ze : $e;
const it = tt ? Xe : nt ? Qe : et;
function at(e, t) {
	if (!t) return e;
	let n = {};
	for (let r of Object.keys(e)) n[r] = t[r] ?? e[r];
	return n;
}
const ot = Object.freeze({ kind: `not-plain` });
const st = Object.freeze({ kind: `symbol-keys` });
const ct = Object.freeze({
	identify: (e) => e,
	typeOf: (e) => e === null ? `null` : typeof e,
	toPrimitive: (e) => e,
	tagOf: (e) => Me(e),
	isThenable: (e) => typeof e.then == `function`,
	toPromise: (e) => Promise.resolve(e),
	unbox: (e) => e.valueOf(),
	toISOString: (e) => isNaN(e.getDate()) ? `` : e.toISOString(),
	toStringValue: (e) => e.toString(),
	regExpInfo: (e) => ({
		source: e.source,
		flags: e.flags
	}),
	valuesOf: (e) => e,
	entriesOf: (e) => e,
	viewInfo: (e) => (Ne(e) && (e = new Uint8Array(e)), {
		buffer: e.buffer,
		byteOffset: e.byteOffset,
		byteLength: e.byteLength,
		length: e.length,
		bufferByteLength: e.buffer.byteLength
	}),
	toArrayBuffer: (e) => e,
	lengthOf: (e) => e.length,
	hasOwn: (e, t) => Object.hasOwn(e, t),
	indicesOf: (e) => Je(e),
	shapeOf: (e) => je(e) ? Ve(e).length > 0 ? st : {
		kind: Object.getPrototypeOf(e) === null ? `null-proto` : `plain`,
		keys: Object.keys(e)
	} : ot,
	get: (e, t) => e[t]
});
const lt = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, `byteLength`)?.get;
const ut = typeof SharedArrayBuffer > `u` ? void 0 : Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, `byteLength`)?.get;
const dt = Object.freeze({
	fromPrimitive: (e) => e,
	fromISOString: (e) => new Date(e),
	fromStringValue: (e, t) => e === `URL` ? new URL(t) : e === `URLSearchParams` ? new URLSearchParams(t) : Temporal[e.slice(9)].from(t),
	fromArrayBuffer: (e) => e,
	fromRegExpInfo: (e, t) => new RegExp(e, t),
	fromViewInfo: (e, t, n, r) => {
		try {
			lt.call(t);
		} catch (e) {
			if (!ut) throw e;
			ut.call(t);
		}
		let i = globalThis[e];
		return n === void 0 ? new i(t) : new i(t, n, r);
	},
	box: (e) => Object(e),
	createArray: (e) => Array(e),
	createSparseArray: (e) => {
		let t = [];
		return t[Ee] = void 0, delete t[Ee], t.length = e, t;
	},
	createObject: () => ({}),
	createNullPrototypeObject: () => Object.create(null),
	createSet: () => /* @__PURE__ */ new Set(),
	createMap: () => /* @__PURE__ */ new Map(),
	set: (e, t, n) => {
		e[t] = n;
	},
	addValue: (e, t) => {
		e.add(t);
	},
	addEntry: (e, t, n) => {
		e.set(t, n);
	}
});
function ft() {
	throw Error(`Invalid input`);
}
function pt(e, t, n) {
	return mt(JSON.parse(e), t, n);
}
function mt(e, t, n) {
	let r = at(dt, n?.operations);
	if (typeof e == `number`) return c(e, !0);
	Array.isArray(e) && e.length !== 0 || ft();
	let i = e, a = Array(i.length), o = null;
	function s(e) {
		return (!We(e) || e >= i.length) && ft(), i[e];
	}
	function c(e, n = !1) {
		if (e === -1) return r.fromPrimitive(void 0);
		if (e === -3) return r.fromPrimitive(NaN);
		if (e === -4) return r.fromPrimitive(1 / 0);
		if (e === -5) return r.fromPrimitive(-1 / 0);
		if (e === -6) return r.fromPrimitive(-0);
		if ((n || typeof e != `number`) && ft(), e in a) return a[e];
		e >= i.length && ft();
		let l = i[e];
		if (!l || typeof l != `object`) a[e] = r.fromPrimitive(l);
		else if (Array.isArray(l)) {
			if (typeof l[0] == `string`) {
				let n = l[0], u = t && Object.hasOwn(t, n) ? t[n] : void 0;
				if (u) {
					let t = l[1];
					if (typeof t != `number` && (t = i.push(l[1]) - 1), Object.hasOwn(a, t)) return a[e] = u(a[t]);
					if (o ??= /* @__PURE__ */ new Set(), o.has(t)) throw Error(`Invalid circular reference`);
					return o.add(t), a[e] = u(c(t)), o.delete(t), a[e];
				}
				switch (n) {
					case `Date`:
						a[e] = r.fromISOString(l[1]);
						break;
					case `Set`:
						let t = r.createSet();
						a[e] = t;
						for (let e = 1; e < l.length; e += 1) r.addValue(t, c(l[e]));
						break;
					case `Map`:
						let i = r.createMap();
						a[e] = i;
						for (let e = 1; e < l.length; e += 2) r.addEntry(i, c(l[e]), c(l[e + 1]));
						break;
					case `RegExp`:
						a[e] = r.fromRegExpInfo(l[1], l[2]);
						break;
					case `Object`: {
						let t = l[1];
						if (t !== -3 && t !== -4 && t !== -5 && t !== -6) {
							let e = s(t), n = Array.isArray(e) && e[0] === `BigInt`;
							e !== void 0 && typeof e != `object` || n || ft();
						}
						a[e] = r.box(c(t));
						break;
					}
					case `BigInt`:
						a[e] = r.fromPrimitive(BigInt(l[1]));
						break;
					case `null`:
						let o = r.createNullPrototypeObject();
						a[e] = o;
						for (let e = 1; e < l.length; e += 2) {
							let t = l[e];
							if (typeof t != `string`) throw Error(`Cannot parse an object with a non-string key`);
							if (t === `__proto__`) throw Error("Cannot parse an object with a `__proto__` property");
							r.set(o, t, c(l[e + 1]));
						}
						break;
					case `Int8Array`:
					case `Uint8Array`:
					case `Uint8ClampedArray`:
					case `Int16Array`:
					case `Uint16Array`:
					case `Float16Array`:
					case `Int32Array`:
					case `Uint32Array`:
					case `Float32Array`:
					case `Float64Array`:
					case `BigInt64Array`:
					case `BigUint64Array`:
					case `DataView`: {
						let t = l[1], i = s(t);
						Array.isArray(i) && i[0] === `ArrayBuffer` || ft();
						let o = c(t);
						a[e] = r.fromViewInfo(n, o, l[2], l[3]);
						break;
					}
					case `ArrayBuffer`: {
						let t = l[1];
						if (typeof t != `string`) throw Error(`Invalid ArrayBuffer encoding`);
						a[e] = r.fromArrayBuffer(it(t));
						break;
					}
					case `URL`:
					case `URLSearchParams`:
					case `Temporal.Duration`:
					case `Temporal.Instant`:
					case `Temporal.PlainDate`:
					case `Temporal.PlainTime`:
					case `Temporal.PlainDateTime`:
					case `Temporal.PlainMonthDay`:
					case `Temporal.PlainYearMonth`:
					case `Temporal.ZonedDateTime`:
						a[e] = r.fromStringValue(n, l[1]);
						break;
					default: throw Error(`Unknown type ${n}`);
				}
			} else if (l[0] === -7) {
				let t = l[1];
				Ge(t) || ft();
				let n = r.createSparseArray(t);
				a[e] = n;
				for (let e = 2; e < l.length; e += 2) {
					let i = l[e];
					(!We(i) || i >= t) && ft(), r.set(n, i, c(l[e + 1]));
				}
			} else {
				let t = r.createArray(l.length);
				a[e] = t;
				for (let e = 0; e < l.length; e += 1) {
					let n = l[e];
					n !== -2 && r.set(t, e, c(n));
				}
			}
		} else {
			let t = r.createObject();
			a[e] = t;
			for (let e of Object.keys(l)) {
				if (e === `__proto__`) throw Error("Cannot parse an object with a `__proto__` property");
				r.set(t, e, c(l[e]));
			}
		}
		return a[e];
	}
	return c(0);
}
function w(e, t, n) {
	let r = ht(!1, e, t, n);
	return typeof r == `string` ? r : `[${r.join(`,`)}]`;
}
function ht(e, t, n, r) {
	let i = at(ct, r?.operations), a = [], o = /* @__PURE__ */ new Map(), s = [];
	if (n) for (let e of Object.getOwnPropertyNames(n)) s.push({
		key: e,
		fn: n[e]
	});
	let c = [], l = 0;
	function u(e, n) {
		throw new De(e, ke(c, (e) => {
			let t = i.typeOf(e);
			return t !== `object` && t !== `function` && t !== `symbol` ? gt(i.toPrimitive(e)) : `...`;
		}), n, t);
	}
	function d(t, n) {
		let r = i.typeOf(t);
		if (r === `undefined`) return -1;
		let f;
		if (r === `number`) {
			if (f = i.toPrimitive(t), Number.isNaN(f)) return -3;
			if (f === 1 / 0) return -4;
			if (f === -1 / 0) return -5;
			if (f === 0 && 1 / f < 0) return -6;
		}
		let p = i.identify(t);
		if (o.has(p)) return o.get(p);
		n ??= l++, o.set(p, n);
		for (let { key: e, fn: r } of s) {
			let i = r(t);
			if (i) return a[n] = `["${e}",${d(i)}]`, n;
		}
		r === `function` ? u(`Cannot stringify a function`, t) : r === `symbol` && u(`Cannot stringify a Symbol primitive`, t);
		let m = ``;
		if (r !== `object`) m = gt(r === `number` ? f : i.toPrimitive(t));
		else if (i.isThenable(t)) {
			e || u(`Cannot stringify a Promise or thenable — use stringifyAsync instead`, t);
			let r = c.slice();
			m = i.toPromise(t).then((e) => {
				c = r;
				let t = d(e, n);
				t < 0 && (a[n] = t);
			}), m.catch(() => {});
		} else {
			let e = i.tagOf(t);
			switch (e) {
				case `Number`:
				case `String`:
				case `Boolean`:
				case `BigInt`:
					m = `["Object",${d(i.unbox(t))}]`;
					break;
				case `Date`:
					m = `["Date","${i.toISOString(t)}"]`;
					break;
				case `URL`:
					m = `["URL",${Re(i.toStringValue(t))}]`;
					break;
				case `URLSearchParams`:
					m = `["URLSearchParams",${Re(i.toStringValue(t))}]`;
					break;
				case `RegExp`:
					let { source: n, flags: r } = i.regExpInfo(t);
					m = r ? `["RegExp",${Re(n)},"${r}"]` : `["RegExp",${Re(n)}]`;
					break;
				case `Array`: {
					let e = !1, n = i.lengthOf(t);
					m = `[`;
					for (let r = 0; r < n; r += 1) if (r > 0 && (m += `,`), i.hasOwn(t, r)) c.push(r), m += d(i.get(t, r)), c.pop();
					else if (e) m += -2;
					else {
						let r = i.indicesOf(t), a = r.length, o = String(n).length;
						if ((n - a) * 3 > 4 + o + a * (o + 1)) {
							m = `[-7,` + n;
							for (let e = 0; e < r.length; e++) {
								let n = r[e];
								c.push(+n), m += `,` + n + `,` + d(i.get(t, n)), c.pop();
							}
							break;
						}
						e = !0, m += -2;
					}
					m += `]`;
					break;
				}
				case `Set`:
					m = `["Set"`;
					for (let e of i.valuesOf(t)) m += `,${d(e)}`;
					m += `]`;
					break;
				case `Map`:
					m = `["Map"`;
					for (let [e, n] of i.entriesOf(t)) c.push(Oe, e), m += `,${d(e)},${d(n)}`, c.pop(), c.pop();
					m += `]`;
					break;
				case `Int8Array`:
				case `Uint8Array`:
				case `Uint8ClampedArray`:
				case `Int16Array`:
				case `Uint16Array`:
				case `Float16Array`:
				case `Int32Array`:
				case `Uint32Array`:
				case `Float32Array`:
				case `Float64Array`:
				case `BigInt64Array`:
				case `BigUint64Array`: {
					let n = i.viewInfo(t);
					m = `["` + e + `",` + d(n.buffer), n.byteLength !== n.bufferByteLength && (m += `,${n.byteOffset},${n.length}`), m += `]`;
					break;
				}
				case `DataView`: {
					let n = i.viewInfo(t);
					m = `["` + e + `",` + d(n.buffer), n.byteLength !== n.bufferByteLength && (m += `,${n.byteOffset},${n.byteLength}`), m += `]`;
					break;
				}
				case `ArrayBuffer`:
					m = `["ArrayBuffer","${rt(i.toArrayBuffer(t))}"]`;
					break;
				case `Temporal.Duration`:
				case `Temporal.Instant`:
				case `Temporal.PlainDate`:
				case `Temporal.PlainTime`:
				case `Temporal.PlainDateTime`:
				case `Temporal.PlainMonthDay`:
				case `Temporal.PlainYearMonth`:
				case `Temporal.ZonedDateTime`:
					m = `["${e}",${Re(i.toStringValue(t))}]`;
					break;
				default: {
					let e = i.shapeOf(t);
					if (e.kind === `not-plain` && u(`Cannot stringify arbitrary non-POJOs`, t), e.kind === `symbol-keys` && u(`Cannot stringify POJOs with symbolic keys`, t), e.kind === `null-proto`) {
						m = `["null"`;
						for (let n of e.keys) n === `__proto__` && u(`Cannot stringify objects with __proto__ keys`, t), c.push(n), m += `,${Be(n)},${d(i.get(t, n))}`, c.pop();
						m += `]`;
					} else {
						m = `{`;
						let n = !1;
						for (let r of e.keys) r === `__proto__` && u(`Cannot stringify objects with __proto__ keys`, t), n && (m += `,`), n = !0, c.push(r), m += `${Be(r)}:${d(i.get(t, r))}`, c.pop();
						m += `}`;
					}
				}
			}
		}
		return a[n] = m, n;
	}
	let f = d(t);
	return f < 0 ? `${f}` : a;
}
function gt(e) {
	let t = typeof e;
	return t === `string` ? Re(e) : e === void 0 ? `-1` : e === 0 && 1 / e < 0 ? `-6` : t === `bigint` ? `["BigInt","${e}"]` : String(e);
}
const _t = /* @__PURE__ */ new Set([
	`PARSE_ERROR`,
	`SCHEMA_VALIDATION`,
	p$3.WORLD_CONTRACT_ERROR
]);
const vt = /* @__PURE__ */ new Set([
	`TRANSPORT`,
	`TIMEOUT`,
	p$3.STREAM_ERROR
]);
const yt = [
	O$2.is,
	ce.is,
	k$2.is,
	ae$1.is
];
function bt(e) {
	if (!x$2.is(e) || e.status !== void 0) return !1;
	let t = `cause` in e ? e.cause : void 0;
	return e.code !== void 0 && _t.has(e.code) || e.message.startsWith(`Failed to parse response body for `) || e.message.startsWith(`Schema validation failed for `) || typeof t == `object` && !!t && `name` in t && t.name === `ZodError`;
}
function xt(e) {
	return H$2.is(e) ? !0 : z$3.is(e) ? e.status === void 0 || e.status >= 500 : x$2.is(e) ? e.status !== void 0 && e.status >= 500 || e.code !== void 0 && vt.has(e.code) : !1;
}
function St(e) {
	if (T$2.is(e)) return p$3.USER_ERROR;
	if (re$1.is(e)) return p$3.REPLAY_DIVERGENCE;
	if (ne$1.is(e)) return p$3.CORRUPTED_EVENT_LOG;
	if (ie$1.is(e)) return p$3.MAX_EVENTS_EXCEEDED;
	if (ue$1.is(e)) return p$3.DEPLOYMENT_MISMATCH;
	if (le$1.is(e)) return p$3.WORKFLOW_NOT_REGISTERED;
	if (z$3.is(e)) return p$3.STREAM_ERROR;
	if (bt(e) || xt(e)) return p$3.WORLD_CONTRACT_ERROR;
	for (let t of yt) if (t(e)) return p$3.RUNTIME_ERROR;
	return p$3.USER_ERROR;
}
async function Ct(e, t = [`encrypt`, `decrypt`]) {
	if (e.byteLength !== 32) throw new O$2(`Encryption key must be exactly 32 bytes, got ${e.byteLength}`);
	return globalThis.crypto.subtle.importKey(`raw`, e, `AES-GCM`, !1, t);
}
async function wt(e, t, n) {
	let r = globalThis.crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(12)), i;
	try {
		i = await globalThis.crypto.subtle.encrypt({
			name: `AES-GCM`,
			iv: r,
			tagLength: 128,
			...n ? { additionalData: n } : {}
		}, e, t);
	} catch (e) {
		throw new k$2(`AES-256-GCM encryption failed: ${e instanceof Error ? e.message : String(e)}`, {
			cause: e,
			context: {
				operation: `encrypt`,
				byteLength: t.byteLength
			}
		});
	}
	let a = new Uint8Array(12 + i.byteLength);
	return a.set(r, 0), a.set(new Uint8Array(i), 12), a;
}
async function Tt(e, t, n) {
	if (t.byteLength < 28) throw new k$2(`Encrypted data too short: expected at least 28 bytes, got ${t.byteLength}`, { context: {
		operation: `decrypt`,
		byteLength: t.byteLength
	} });
	let r = t.subarray(0, 12), i = t.subarray(12), a;
	try {
		a = await globalThis.crypto.subtle.decrypt({
			name: `AES-GCM`,
			iv: r,
			tagLength: 128,
			...n ? { additionalData: n } : {}
		}, e, i);
	} catch (e) {
		let n = e instanceof Error ? e.message : String(e);
		throw new k$2(`AES-256-GCM decryption failed: ${n}`, {
			cause: e,
			context: {
				operation: `decrypt`,
				byteLength: t.byteLength
			}
		});
	}
	return new Uint8Array(a);
}
const Et = Symbol.for(`WORKFLOW_USE_STEP`);
const Dt = Symbol.for(`WORKFLOW_SET_ATTRIBUTES`);
const Ot = Symbol.for(`WORKFLOW_CREATE_HOOK`);
const kt = Symbol.for(`WORKFLOW_SLEEP`);
const At = Symbol.for(`WORKFLOW_RATE_LIMIT`);
const jt = Symbol.for(`WORKFLOW_GET_STREAM_ID`);
const Mt = Symbol.for(`WORKFLOW_STABLE_ULID`);
const T = Symbol.for(`WORKFLOW_STREAM_NAME`);
const Nt = Symbol.for(`WORKFLOW_STREAM_TYPE`);
const Pt = Symbol.for(`WORKFLOW_STREAM_FRAMING`);
const Ft = Symbol.for(`WORKFLOW_STREAM_SERVER_RUN_ID`);
const It = Symbol.for(`WORKFLOW_STREAM_SERVER_DEPLOYMENT_ID`);
const Lt = Symbol.for(`WORKFLOW_STREAM_SERVER_PUBLIC_KEY`);
const Rt = Symbol.for(`WORKFLOW_STREAM_DRAIN`);
const zt = Symbol.for(`WORKFLOW_STREAM_RELEASE`);
const Bt = Symbol.for(`BODY_INIT`);
const Vt = Symbol.for(`WEBHOOK_RESPONSE_WRITABLE`);
const Ht = Symbol.for(`workflow-class-registry`);
const E = Symbol.for(`WORKFLOW_ABORT_STREAM_NAME`);
const D = Symbol.for(`WORKFLOW_ABORT_HOOK_TOKEN`);
const Ut = Symbol.for(`WORKFLOW_ABORT_LISTENER_ATTACHED`);
const Wt = Symbol.for(`WORKFLOW_ABORT_READER_CANCEL`);
const Gt = () => s$1(`WORKFLOW_STREAM_MAX_INFLIGHT_CHUNKS`, 1e3, {
	integer: !0,
	min: 1
});
const Kt = () => s$1(`WORKFLOW_STREAM_MAX_CHUNKS_PER_BATCH`, 1e3, {
	integer: !0,
	min: 1
});
const qt = () => s$1(`WORKFLOW_STREAM_MAX_BYTES_PER_BATCH`, 1048576, {
	integer: !0,
	min: 1
});
const Jt = () => s$1(`WORKFLOW_STREAM_MAX_BUFFERED_BYTES`, 8388608, {
	integer: !0,
	min: 1
});
const Yt = () => s$1(`WORKFLOW_LOCK_POLL_INTERVAL_MS`, 10, {
	integer: !0,
	min: 1
});
function Xt() {
	let e = {
		...n$2(),
		pendingOps: 0,
		producedFrames: 0,
		acceptedFrames: 0,
		frameWaiters: [],
		doneResolved: !1,
		streamEnded: !1
	};
	return e.promise.catch(() => {}), e;
}
function Zt(e) {
	if (e.locked) return !1;
	let t;
	try {
		t = e.getWriter();
	} catch {
		return !1;
	}
	try {
		t.releaseLock();
	} catch {
		return !1;
	}
	return !0;
}
function Qt(e) {
	if (e.locked) return !1;
	let t;
	try {
		t = e.getReader();
	} catch {
		return !1;
	}
	try {
		t.releaseLock();
	} catch {
		return !1;
	}
	return !0;
}
function $t(e) {
	(async () => {
		await e.drainBarrier?.(), await e.releaseTransport?.();
	})().then(() => e.resolve(), (t) => e.reject(t));
}
function en(e) {
	e.producedFrames++;
}
async function tn(e) {
	let t = async (t) => {
		throw await e.drainBarrier?.().catch(() => {}), t;
	}, n = e.producedFrames;
	if (e.acceptedFrames < n) {
		if (e.pipeError !== void 0) return t(e.pipeError);
		try {
			await new Promise((t, r) => {
				e.frameWaiters.push({
					target: n,
					resolve: t,
					reject: r
				});
			});
		} catch (e) {
			return t(e);
		}
	}
	if (e.pipeError !== void 0) return t(e.pipeError);
	await e.drainBarrier?.();
}
function nn(e, t, n = WritableStream) {
	let r = e.getWriter(), i = Symbol(`workflow-stream-release-checkpoint`), a, o = new n({
		start(e) {
			a = e;
		},
		async write(e) {
			e !== i && (en(t), await r.write(e));
		},
		async close() {
			t.userWritableClosing = !0;
			try {
				await r.close();
			} finally {
				r.releaseLock();
			}
		},
		async abort(e) {
			try {
				await r.abort(e);
			} finally {
				r.releaseLock();
			}
		}
	});
	r.closed.catch((e) => {
		a.error(e);
	});
	let s;
	return t.settleReleasedWrites = () => {
		if (t.releaseSettlementArmed = !0, s) return s;
		if (o.locked) return Promise.resolve(!1);
		if (t.userWritableClosing) return s = t.promise.then(() => !0), s;
		let e;
		try {
			e = o.getWriter();
		} catch {
			return Promise.resolve(!1);
		}
		return s = (async () => {
			try {
				try {
					await e.write(i);
				} catch (e) {
					try {
						return await t.promise, !0;
					} catch (t) {
						throw t ?? e;
					}
				}
				return await tn(t), await t.releaseTransport?.(), t.doneResolved || (t.doneResolved = !0, t.resolve()), !0;
			} catch (e) {
				throw t.doneResolved || (t.doneResolved = !0, t.reject(e)), e;
			} finally {
				e.releaseLock();
			}
		})(), s;
	}, o;
}
function rn(e, t) {
	if (t.writablePollingInterval !== void 0) return;
	let n = setInterval(() => {
		t.doneResolved || t.streamEnded ? (clearInterval(n), t.writablePollingInterval = void 0) : t.settleReleasedWrites ? t.deferReleaseSettlement && !t.releaseSettlementArmed || e.locked || (clearInterval(n), t.writablePollingInterval = void 0, t.settleReleasedWrites().catch(() => {})) : Zt(e) && t.pendingOps === 0 && (t.doneResolved = !0, clearInterval(n), t.writablePollingInterval = void 0, $t(t));
	}, Yt());
	t.writablePollingInterval = n;
}
function an(e, t) {
	if (t.readablePollingInterval !== void 0) return;
	let n = setInterval(() => {
		t.doneResolved || t.streamEnded ? (clearInterval(n), t.readablePollingInterval = void 0) : Qt(e) && t.pendingOps === 0 && (t.doneResolved = !0, clearInterval(n), t.readablePollingInterval = void 0, $t(t));
	}, Yt());
	t.readablePollingInterval = n;
}
function on(e, t, n) {
	let r = t[Rt];
	typeof r == `function` && (n.drainBarrier = r);
	let i = t[zt];
	return typeof i == `function` && (n.releaseTransport = i), sn(e, t, n);
}
async function sn(e, t, n) {
	let r = e.getReader(), i = t.getWriter(), a;
	try {
		for (;;) {
			if (n.streamEnded) return;
			let e = await Promise.race([r.read(), i.closed.then(() => {
				throw new O$2(`Writable stream closed prematurely`);
			})]);
			if (n.streamEnded) return;
			if (e.done) {
				n.streamEnded = !0;
				try {
					await i.close();
				} catch (e) {
					throw await i.closed.then(() => e, (t) => t ?? e);
				}
				n.doneResolved || (n.doneResolved = !0, n.resolve());
				return;
			}
			n.pendingOps++;
			try {
				await i.write(e.value), n.acceptedFrames++;
				let t = n.frameWaiters.filter((e) => e.target <= n.acceptedFrames);
				n.frameWaiters = n.frameWaiters.filter((e) => e.target > n.acceptedFrames);
				for (let e of t) e.resolve();
			} finally {
				n.pendingOps--;
			}
		}
	} catch (e) {
		n.streamEnded = !0, n.pipeError = e, a = e;
		let t = n.frameWaiters;
		n.frameWaiters = [];
		for (let n of t) n.reject(e);
		throw n.drainBarrier && await n.drainBarrier().catch(() => {}), await i.abort(e).catch(() => {}), n.doneResolved || (n.doneResolved = !0, n.reject(e)), e;
	} finally {
		r.cancel(a).catch(() => {}), r.releaseLock(), i.releaseLock();
	}
}
function cn(e, t, n) {
	let [r, ...i] = t.split(`
`), a = i.join(`
`), o = a.trim() ? a : O(n ?? {}, `errorStack`) ?? ``, s = ln(r ?? ``, o, n), c = un(o), l = [`${e} ${r ?? ``}`];
	return s && l.push(s), c && l.push(c), l.join(`
`);
}
function ln(e, t, n) {
	if (!n || Object.keys(n).length === 0) return null;
	let r = /* @__PURE__ */ new Set();
	r.add(`errorStack`);
	let i = O(n, `errorMessage`);
	i && (e.includes(i) || t.includes(i)) && r.add(`errorMessage`);
	let a$2 = /* @__PURE__ */ new Set([
		`workflowRunId`,
		`workflowName`,
		`stepId`,
		`stepName`,
		`errorAttribution`,
		`errorCode`,
		`errorName`,
		`errorMessage`,
		`errorStack`,
		`errorCause`,
		`hint`,
		`attempt`,
		`retryCount`
	]), o = [], s = O(n, `errorName`), c = O(n, `errorAttribution`), l$2 = s !== null && fn(t, s);
	if (c || s && !l$2) {
		let e = c ? c === `sdk` ? f(`sdk error`) : d(`user error`) : ``, t = s ? u(s) : ``, n = e && t ? l(` · `) : ``;
		o.push(`  ${e}${n}${t}`);
	}
	let u$2 = O(n, `workflowRunId`), d$2 = O(n, `workflowName`);
	u$2 ? o.push(mn(`run`, u$2, d$2, be)) : d$2 && o.push(mn(`run`, null, d$2, be));
	let f$2 = O(n, `stepId`), p = O(n, `stepName`);
	if ((f$2 || p) && o.push(mn(`step`, f$2, p, ye)), n.attempt !== void 0 || n.retryCount !== void 0) {
		let e = n.attempt, t = n.retryCount;
		e !== void 0 && t !== void 0 ? o.push(`  ${pn(`retry`)} ${e} ${l(`attempts ·`)} ${t} ${l(`max retries`)}`) : e !== void 0 && o.push(`  ${pn(`retry`)} ${e} ${l(`attempts`)}`);
	}
	let m = O(n, `errorCode`);
	m && m !== s && o.push(`  ${pn(`code`)} ${l(m)}`), i && !r.has(`errorMessage`) && o.push(`  ${pn(`error`)} ${hn(i)}`);
	let h = O(n, `errorCause`);
	h && !t.includes(h) && o.push(`  ${pn(`cause`)} ${hn(h)}`);
	let g = O(n, `hint`);
	g && o.push(`  ${a(g)}`);
	let ee = Object.entries(n).filter(([e, t]) => !a$2.has(e) && !r.has(e) && t != null).sort(([e], [t]) => e.localeCompare(t));
	for (let [e, t] of ee) o.push(`  ${pn(e)} ${hn(t)}`);
	return o.length ? o.join(`
`) : null;
}
function un(e) {
	if (!e) return null;
	let t = e.split(`
`), n = [], r = 0, i = 0, a = 0, o = () => {
		r > 0 && (n.push(l(`        … ${r} more ${r === 1 ? `frame` : `frames`} in framework internals`)), r = 0);
	};
	for (let e of t) {
		let t = e.trimStart().startsWith(`at `);
		t && dn(e) ? r++ : t && i >= 6 ? a++ : (o(), n.push(e), t && i++);
	}
	return o(), a > 0 && n.push(l(`        … ${a} more ${a === 1 ? `frame` : `frames`} (run \`pnpm wf inspect run <id>\` for the full stack)`)), n.join(`
`);
}
function dn(e) {
	let t = e.trimStart();
	return t.startsWith(`at `) ? !!(t.includes(`node:internal/`) || t.includes(`node_modules/.pnpm/`) || t.includes(`node_modules__pnpm_`) || t.includes(`_next_dist_`) || t.includes(`node_modules/next/`) || t.includes(`node_modules/@opentelemetry/`) || t.includes(`node_modules/vitest/`) || t.includes(`node_modules/@vitest/`)) : !1;
}
function fn(e, t) {
	let n = e.split(`
`, 1)[0]?.trim() ?? ``;
	return n === t || n.startsWith(`${t}:`);
}
function O(e, t) {
	let n = e[t];
	return typeof n == `string` && n.length > 0 ? n : null;
}
function pn(e) {
	return l(e.padEnd(6));
}
function mn(e, t, n, r) {
	let i = t || l(`—`), a = n && (e === `run` ? _e(n) : ve(n)) ? `${l(`·`)} ${r(n)}` : ``;
	return `  ${pn(e)} ${i}${a ? ` ` + a : ``}`;
}
function hn(e) {
	if (typeof e == `string`) return e.includes(`
`) ? e.split(`
`).map((e, t) => t === 0 ? e : `         ${e}`).join(`
`) : e;
	if (typeof e == `number` || typeof e == `boolean`) return String(e);
	try {
		return JSON.stringify(e);
	} catch {
		return String(e);
	}
}
function k(...e) {
	return (t) => Object.fromEntries(e.map((e) => [e, t]));
}
const gn = k(`workflow.name`);
const _n = k(`workflow.operation`);
const vn = k(`workflow.run.id`);
const yn = k(`workflow.run.status`);
const bn = k(`workflow.started_at`);
const xn = k(`workflow.events.count`);
const Sn = k(`workflow.execution.mode`);
const Cn = k(`workflow.dynamic`);
const wn = k(`workflow.start_hook`);
const Tn = k(`workflow.start_hook.retention_until`);
const En = k(`workflow.start_hook.outcome`);
const Dn = k(`workflow.start_hook.conflicting_run_id`);
const On = k(`workflow.start_hook.rejection_reason`);
const kn = k(`workflow.start_hook.error_code`);
const An = k(`workflow.start_hook.confirm_attempts`);
const jn = k(`workflow.start_hook.enqueue_failed`);
const Mn = k(`workflow.start_hook.trigger`);
const Nn = k(`workflow.dynamic.source_hash`);
const Pn = k(`workflow.dynamic.code_bytes`);
const Fn = k(`workflow.dynamic.code_storage`);
const In = k(`workflow.bundle.compile.cache_hit`);
const Ln = k(`workflow.replay.load.source`);
const Rn = k(`workflow.events.parked.count`);
const zn = k(`workflow.events.parked.event_id`);
const Bn = k(`workflow.events.parked.event_type`);
const Vn = k(`workflow.events.parked.start_hook_count`);
const Hn = k(`workflow.arguments.count`);
const Un = k(`workflow.result.type`);
const Wn = k(`workflow.trace.propagated`);
const Gn = k(`workflow.trace.mode`);
const Kn = k(`workflow.turbo`);
const qn = k(`workflow.start_hook.first_delivery`);
const Jn = k(`workflow.start_hook.first_delivery.fallback`);
const Yn = k(`workflow.start_hook.first_delivery.run_ended`);
const Xn = k(`workflow.noop_delivery`);
const Zn = k(`workflow.noop_delivery.reason`);
const Qn = k(`workflow.linger.wait_ms`);
const $n = k(`workflow.linger.step_ms`);
const er = k(`workflow.linger.hook_ms`);
const tr = k(`workflow.noop_check_skipped`);
const nr = k(`workflow.superseded`);
const rr = k(`workflow.start_conflict_restart`);
const ir = k(`workflow.turbo_skipped_message_age_ms`);
const ar = k(`workflow.replayed_first_delivery`);
const or = k(`workflow.delivery.attempt`);
const sr = k(`workflow.delivery.count`);
const cr = k(`workflow.delivery.exit_reason`);
const lr = k(`workflow.delivery.handoff`);
const ur = k(`workflow.consecutive_fence_refusals`);
const dr = k(`workflow.reenqueue.count`);
const fr = k(`workflow.reenqueue.skipped_too_old`);
const pr = k(`workflow.reenqueue.recovery`);
const mr = k(`workflow.error.name`);
const hr = k(`workflow.error.message`);
const gr = k(`workflow.error.code`);
const _r = k(`workflow.steps.created`);
const vr = k(`workflow.hooks.created`);
const yr = k(`workflow.waits.created`);
const br = k(`workflow.steps.failed_serialization`);
const xr = k(`workflow.inline_ownership.owned_recovery_steps`);
const Sr = k(`workflow.inline_ownership.backstop_wakes_armed`);
const Cr = k(`workflow.inline.early_advances`);
const wr = k(`workflow.inline.running_at_terminal`);
const Tr = k(`workflow.inline.discarded_outcomes`);
const Er = k(`workflow.inline.slots_held_back`);
const Dr = k(`workflow.dispatch.republish_skipped`);
const Or = k(`workflow.route.type`);
const kr = k(`workflow.route.handler_cached`);
const Ar = k(`workflow.route.invocation_count`);
const jr = k(`workflow.route.entrypoint_age_ms`);
const Mr = k(`workflow.route.module_body_init_ms`);
const Nr = k(`faas.instance`);
const Pr = k(`step.name`);
const Fr = k(`step.id`);
const Ir = k(`step.attempt`);
const Lr = k(`step.status`);
const Rr = k(`step.max_retries`);
const zr = k(`step.ttfs_ms`);
const Br = k(`step.stso_ms`);
const Vr = k(`step.rsfs_ms`);
const Hr = k(`step.final_scheduling_replay_ms`);
const Ur = k(`step.latency_optimizations`);
const Wr = k(`workflow.step_start.strategy`);
const Gr = k(`step.skipped`);
const Kr = k(`step.skip_reason`);
const qr = k(`step.arguments.count`);
const Jr = k(`step.result.type`);
const Yr = k(`step.error.name`);
const Xr = k(`step.error.message`);
const Zr = k(`step.fatal_error`);
const Qr = k(`step.retry.exhausted`);
const $r = k(`step.retry.timeout_seconds`);
const ei = k(`step.retry.will_retry`);
const ti = k(`messaging.system`);
const ni = k(`messaging.destination.name`);
const ri = k(`messaging.message.id`);
const ii = k(`messaging.operation.type`);
const ai = k(`messaging.batch.message_count`);
const oi = k(`workflow.queue.overhead_ms`);
const si = k(`deployment.id`);
const ci = k(`workflow.deployment.pinned_id`);
const li = k(`workflow.deployment_mismatch.retry_count`);
const ui = k(`workflow.deployment_mismatch.recovered`);
const di = k(`workflow.run.spec_version`);
const fi = k(`workflow.run.spec_version_source`);
const pi = k(`workflow.capability_probe.latency_ms`);
const mi = k(`workflow.capability_probe.cached`);
const hi = k(`workflow.capability_probe.error`);
const gi = k(`workflow.hook.token`);
const _i = k(`workflow.hook.id`);
const vi = k(`workflow.hook.found`);
const yi = k(`workflow.hook.lookup_result`);
const bi = k(`workflow.hook.resume_committed`);
const xi = k(`workflow.hook.wake_published`);
const Si = k(`workflow.hook.resilient_resume_materialized`);
const Ci = k(`workflow.resume_setup_source`);
const wi = k(`workflow.step.dispatch_prologue`);
const Ti = k(`step.delivery.decision`);
const Ei = k(`step.delivery.reason`);
const Di = k(`step.delivery.log_read`);
const Oi = k(`step.delivery.timeout_seconds`);
const ki = k(`workflow.resume.total_ms`);
const Ai = k(`workflow.resume.phase.producer_prep_ms`);
const ji = k(`workflow.resume.phase.queue_delivery_ms`);
const Mi = k(`workflow.resume.phase.resume_setup_ms`);
const Ni = k(`workflow.resume.phase.replay_ms`);
const Pi = k(`workflow.resume.phase.step_dispatch_ms`);
const Fi = k(`workflow.resume.phase.step_claim_ms`);
const Ii = k(`workflow.resume.phase.step_prepare_ms`);
const Li = k(`workflow.resume.trigger`);
const Ri = k(`workflow.resume.strategy`);
const zi = k(`workflow.resume.setup_source`);
const Bi = k(`workflow.resume.step_execution`);
const Vi = k(`workflow.suspension.state`);
const Hi = k(`workflow.suspension.hook_count`);
const Ui = k(`workflow.suspension.step_count`);
const Wi = k(`workflow.suspension.wait_count`);
const Gi = k(`http.request.method`);
const Ki = k(`http.route`);
const qi = k(`http.response.status_code`);
const Ji = k(`error.type`);
const Yi = k(`workflow.events.pages_loaded`);
const Xi = k(`workflow.events.load_stopped_at_limit`);
const Zi = k(`workflow.events.limit`);
const Qi = k(`workflow.queue.deserialize_time_ms`);
const $i = k(`workflow.queue.execution_time_ms`);
const ea = k(`workflow.queue.serialize_time_ms`);
const ta = k(`workflow.serialization.operation`);
const na = k(`workflow.serialization.compressed`);
const ra = k(`workflow.serialization.codec`);
const ia = k(`workflow.serialization.uncompressed_bytes`);
const aa = k(`workflow.serialization.stored_bytes`);
const oa = k(`workflow.serialization.compression_ratio`);
const sa = k(`workflow.serialization.guest_code_executions`);
const ca = k(`workflow.serialization.guest_code_details`);
const la = k(`peer.service`);
const ua = k(`rpc.system`);
const da = k(`rpc.service`);
const fa = k(`rpc.method`);
const pa = k(`error.retryable`);
const ma = k(`error.category`);
const ha = e(`@workflow/core//traceModeWarnings`, 1, () => ({ unrecognized: /* @__PURE__ */ new Set() }));
function ga() {
	let e = process.env.WORKFLOW_TRACE_MODE;
	return e === `continuous` ? `continuous` : (e && e !== `linked` && !ha.unrecognized.has(e) && (ha.unrecognized.add(e), Xa.warn(`Unrecognized WORKFLOW_TRACE_MODE value "${e}"; expected "linked" or "continuous". Falling back to "linked".`)), `linked`);
}
function _a(e) {
	return e !== void 0 && Object.keys(e).length > 0;
}
function va(e, t) {
	return e === `linked` && _a(t) ? Promise.resolve(t) : ba();
}
async function ya(e, t) {
	if (e !== `linked`) return Va();
	let n = await Ha(_a(t) ? t : void 0);
	return n ? [n] : void 0;
}
async function ba() {
	let e = await A.value;
	if (!e) return {};
	let t = {};
	return e.propagation.inject(e.context.active(), t), t;
}
async function xa(e) {
	let t = await A.value;
	if (t) return t.propagation.extract(t.context.active(), e);
}
async function Sa(e, t) {
	if (!e) return t();
	let n = await A.value;
	if (!n) return t();
	let r = await xa(e);
	return r ? n.context.with(r, async () => await t()) : t();
}
const A = r$2(async () => {
	try {
		return await import("./_.mjs");
	} catch {
		return Xa.info(`OpenTelemetry not available, tracing will be disabled`), null;
	}
});
const Ca = r$2(async () => {
	let e = await A.value;
	if (!e) return null;
	let t = e.trace.getTracer(`workflow`);
	return Oa(e, t), t;
});
const wa = r$2(async () => {
	let e = await A.value;
	return e ? e.metrics.getMeter(`workflow`).createHistogram(`workflow.step.execute.duration`, {
		description: `Duration of user step execution`,
		unit: `ms`
	}) : null;
});
const Ta = r$2(async () => {
	let e = await A.value;
	return e ? e.metrics.getMeter(`workflow`).createCounter(`workflow.queue.delivery.refused`, {
		description: `Queue deliveries a route refused because they did not carry the process queue key`,
		unit: `{delivery}`
	}) : null;
});
let Ea = !1;
function Da(e) {
	try {
		return typeof e == `object` && e && `message` in e && typeof e.message == `string` ? e.message : String(e);
	} catch {
		return `Unknown error`;
	}
}
function Oa(e, t) {
	let n = typeof process < `u` && typeof process.env.DEBUG == `string` && (process.env.DEBUG.includes(`workflow:`) || process.env.DEBUG === `*`);
	if (!Ea && n) {
		Ea = !0;
		try {
			let n = globalThis[Symbol.for(`opentelemetry.js.api.1`)], r = e.trace.getTracerProvider(), i = r.getDelegate?.() ?? r, a = t.startSpan(`workflow.otel.probe.core`);
			console.warn(`[workflow:otel-diag] core`, JSON.stringify({
				globalRegistrationVersion: n?.version ?? null,
				providerCtor: r?.constructor?.name ?? null,
				delegateCtor: i?.constructor?.name ?? null,
				tracerCtor: t?.constructor?.name ?? null,
				probeCtor: a?.constructor?.name ?? null,
				probeRecording: a.isRecording()
			})), a.end();
		} catch (e) {
			console.warn(`[workflow:otel-diag] core failed:`, e instanceof Error ? e.message : e);
		}
	}
}
async function ka(e, ...t) {
	let [n, r] = await Promise.all([Ca.value, A.value]), { fn: i, opts: a } = typeof t[0] == `function` ? {
		fn: t[0],
		opts: {}
	} : {
		fn: t[1],
		opts: t[0]
	};
	if (!i) throw Error(`Function to trace must be provided`);
	return !n || !r ? await i() : n.startActiveSpan(e, a, async (e) => {
		try {
			let t = await i(e);
			return e.setStatus({ code: r.SpanStatusCode.OK }), t;
		} catch (t) {
			throw i$1.is(t) ? (e.setStatus({ code: r.SpanStatusCode.OK }), Ia(t, e)) : e.setStatus({
				code: r.SpanStatusCode.ERROR,
				message: Da(t)
			}), t;
		} finally {
			e.end();
		}
	});
}
async function Aa(e) {
	let [t, n] = await Promise.all([Ca.value, A.value]);
	if (!t || !n) return {
		end() {},
		fail() {}
	};
	let r = t.startSpan(e), i = !1, a = (e) => {
		i || (i = !0, r.setStatus(e), r.end());
	};
	return {
		end: () => a({ code: n.SpanStatusCode.OK }),
		fail: (e) => a({
			code: n.SpanStatusCode.ERROR,
			message: Da(e)
		})
	};
}
async function ja(e) {
	let t = await A.value;
	return t ? t.context.bind(t.context.active(), e) : e;
}
async function Ma() {
	let e = await A.value;
	if (!e) return {
		refresh() {},
		run: (e) => e()
	};
	let t = e.context.active(), n = {
		getValue: (e) => t.getValue(e),
		setValue: (e, n) => t.setValue(e, n),
		deleteValue: (e) => t.deleteValue(e)
	};
	return {
		refresh: () => {
			t = e.context.active();
		},
		run: (t) => e.context.with(n, t)
	};
}
async function Na(e, t, n) {
	let r = await Ca.value;
	r && r.startSpan(e, {
		...n,
		startTime: t
	}).end();
}
async function Pa(e, t) {
	(await wa.value)?.record(e, { "workflow.step.status": t });
}
async function Fa(e) {
	(await Ta.value)?.add(1, {
		"workflow.world": e.world,
		"http.route": e.route,
		"workflow.queue.refusal_reason": e.reason
	});
}
function Ia(e, t) {
	t.setAttributes({
		...Vi(`suspended`),
		...Ui(e.stepCount),
		...Hi(e.hookCount),
		...Wi(e.waitCount)
	});
}
async function La(e) {
	let [t, n] = await Promise.all([xa(e), A.value]);
	if (t && n) return n.trace.getSpanContext(t);
}
async function Ra() {
	return await Ba((e) => e.trace.getActiveSpan());
}
async function za(e) {
	return Ba((t) => t.SpanKind[e]);
}
async function Ba(e) {
	let t = await A.value;
	if (t) return await e(t);
}
function Va() {
	return Ba((e) => {
		let t = e.trace.getActiveSpan()?.spanContext();
		if (t) return [{ context: t }];
	});
}
async function Ha(e) {
	if (!e) return;
	let [t, n] = await Promise.all([La(e), A.value]);
	if (t && n && n.trace.isSpanContextValid(t)) return { context: t };
}
async function Ua(e, t) {
	let n = await A.value;
	if (!n) return t();
	let r = n.propagation.createBaggage({
		"workflow.run_id": { value: e.workflowRunId },
		"workflow.name": { value: e.workflowName }
	}), i = n.propagation.setBaggage(n.context.active(), r);
	return n.context.with(i, () => t());
}
function Wa(e, t) {
	if (typeof t != `string` || !t) return !1;
	let n = !1;
	for (let r of t.split(`,`)) {
		let t = r.trim();
		if (!t) continue;
		let i = t.startsWith(`-`), a = i ? t.slice(1) : t;
		RegExp(`^${a.replace(/[|\\{}()[\]^$+?.]/g, `\\$&`).replace(/\*/g, `.*`)}$`).test(e) && (n = !i);
	}
	return n;
}
function Ga(e, t) {
	let n = Object.keys(e).length > 0, r = t && Object.keys(t).length > 0;
	return n || r ? {
		...e,
		...t ?? {}
	} : void 0;
}
function Ka(e, t, n, r) {
	console.debug(`[${e}] ${n}`, r ?? ``), Ra().then((e) => {
		e?.addEvent(t, {
			message: n,
			...r
		});
	}).catch(() => {});
}
function qa(e, t, n, r) {
	let i = t === `error` || t === `warn`, a, o = !1, s = () => {
		let e = process.env.DEBUG;
		return e ? (e !== a && (a = e, o = Wa(n, e)), o) : !1;
	};
	return (a, o) => {
		let c = s();
		if (!i && !c) return;
		let l = Ga(r, o);
		i && (t === `error` ? console.error : console.warn)(cn(`[workflow-sdk]`, a, l)), c && Ka(n, `${t}.${e}`, a, l);
	};
}
function Ja(e, t = {}) {
	let n = (r) => {
		let i = (n) => t.debugNamespace ?? `workflow:${e}:${n}`, a = (t) => qa(e, t, i(t), r);
		return {
			debug: a(`debug`),
			info: a(`info`),
			warn: a(`warn`),
			error: a(`error`),
			child: (e) => n({
				...r,
				...e
			}),
			forRun: (e, t, i) => n({
				...r,
				workflowRunId: e,
				...t === void 0 ? {} : { workflowName: t },
				...i ?? {}
			})
		};
	};
	return n({});
}
const Ya = Ja(`step`);
const Xa = Ja(`runtime`);
const Za = Ja(`webhook`);
const j = Ja(`events`);
Ja(`adapter`), Ja(`build`, { debugNamespace: `workflow:build` });
function Qa(e) {
	let t = e.specVersion;
	if (!(t != null && t >= 6 && t <= 10)) throw new O$2(`This Workflow runtime supports Worlds with spec version 6 through 10, but the configured World declares spec version ${t ?? `none`}. Install a World package version compatible with the current Workflow runtime.`);
}
function $a(e) {
	if (e.capabilities?.inBandFence !== !0) throw new O$2("Spec version 9 runs require the in-band writer fence (`capabilities.inBandFence`), which the configured World does not declare. A World that has not implemented the fence should declare `specVersion: mintedSpecVersion()`, which creates spec 8 runs. Once it returns `snapshot: { seq, seqInBand }` from `events.list` and refuses a stale in-band write with `InBandSupersededError` (412), it can declare `capabilities.inBandFence: true` and `specVersion: mintedSpecVersion(process.env, { inBandFence: true })`, which creates spec 9 runs by default (`WORKFLOW_SPEC_VERSION=8` opts out), or spec 10 runs once it also declares `capabilities.rateLimits` and passes `rateLimits: true`. See \"Building a World\" in the Workflow docs.");
}
function eo(e) {
	if (e.capabilities?.rateLimits !== !0) throw new O$2("Spec version 10 runs require a World that reserves rate limit slots (`capabilities.rateLimits`), which the configured World does not declare. A World that has not implemented them should declare `specVersion: mintedSpecVersion(process.env, { inBandFence: true })`, which never creates spec 10 runs. See \"Building a World\" in the Workflow docs.");
}
const to = Symbol.for(`@workflow/world//cache`);
const no = Symbol.for(`@workflow/world//cachePromise`);
const ro = Symbol.for(`@workflow/world//getWorldFn`);
async function io() {
	let e = globalThis;
	if (e[to]) return Qa(e[to]), e[to];
	if (e[no]) return e[to] = await e[no], Qa(e[to]), e[to];
	let t = e[ro];
	if (t) {
		let e = await t();
		return Qa(e), e;
	}
	throw Error("Workflow world runtime was not initialized. Import from the host workflow entrypoints (`workflow`, `workflow/api`, or `workflow/runtime`) so @workflow/core/runtime/world-init can register getWorld before getWorldLazy() is used.");
}
const ao = new Uint8Array([
	48,
	46,
	2,
	1,
	0,
	48,
	5,
	6,
	3,
	43,
	101,
	110,
	4,
	34,
	4,
	32
]);
const oo = new TextEncoder();
function so(e) {
	if (e.byteLength !== 32) throw new O$2(`Run key material must be exactly 32 bytes, got ${e.byteLength}`);
}
function co(e, t) {
	if (e.byteLength !== 32) throw new O$2(`${t} must be exactly 32 bytes, got ${e.byteLength}`);
}
async function lo(e) {
	so(e);
	let t = await globalThis.crypto.subtle.importKey(`raw`, e, `HKDF`, !1, [`deriveBits`]), n = await globalThis.crypto.subtle.deriveBits({
		name: `HKDF`,
		hash: `SHA-256`,
		salt: /* @__PURE__ */ new Uint8Array(32),
		info: oo.encode(`workflow/encp/x25519/v1`)
	}, t, 256), r = new Uint8Array(n);
	return {
		scalar: r,
		publicKey: await uo(r)
	};
}
async function uo(e) {
	let t = await fo(e, !0), n = await globalThis.crypto.subtle.exportKey(`jwk`, t);
	if (!n.x) throw new O$2(`X25519 JWK export did not include a public key component ("x")`);
	let r = _o(n.x);
	if (r.byteLength !== 32) throw new O$2(`X25519 JWK export produced a ${r.byteLength}-byte public key, expected 32`);
	return r;
}
async function fo(e, t) {
	let n = new Uint8Array(ao.length + e.byteLength);
	return n.set(ao, 0), n.set(e, ao.length), globalThis.crypto.subtle.importKey(`pkcs8`, n, { name: `X25519` }, t, [`deriveBits`]);
}
function po(e) {
	return globalThis.crypto.subtle.importKey(`raw`, e, { name: `X25519` }, !0, []);
}
const mo = `ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/`;
function ho(e) {
	let t = ``;
	for (let n = 0; n < e.length; n += 3) {
		let r = e[n], i = n + 1 < e.length ? e[n + 1] : 0, a = n + 2 < e.length ? e[n + 2] : 0;
		t += mo[r >> 2 & 63], t += mo[(r & 3) << 4 | i >> 4 & 15], t += n + 1 < e.length ? mo[(i & 15) << 2 | a >> 6 & 3] : `=`, t += n + 2 < e.length ? mo[a & 63] : `=`;
	}
	return t;
}
function go(e) {
	let t = e.length;
	for (; t > 0 && e[t - 1] === `=`;) t--;
	let n = e.slice(0, t);
	if (n.includes(`=`) || n.length % 4 == 1 || t !== e.length && e.length % 4 != 0) return;
	let r = 0, i = 0, a = [];
	for (let e = 0; e < n.length; e++) {
		let t = mo.indexOf(n[e]);
		if (t === -1) return;
		r = r << 6 | t, i += 6, i >= 8 && (i -= 8, a.push(r >> i & 255));
	}
	if (!(i > 0 && r & (1 << i) - 1)) return new Uint8Array(a);
}
function _o(e) {
	let t = 0, n = 0, r = [];
	for (let i = 0; i < e.length; i++) {
		let a = e[i];
		if (a === `=`) break;
		let o = `ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_`.indexOf(a);
		if (o === -1) throw new O$2(`Invalid base64url character "${a}" in X25519 JWK key component`);
		t = t << 6 | o, n += 6, n >= 8 && (n -= 8, r.push(t >> n & 255));
	}
	return new Uint8Array(r);
}
async function vo(e, t, n, r) {
	let i = oo.encode(`workflow/encp/aes256gcm/v1`), a = new Uint8Array(i.length + t.length + n.length);
	a.set(i, 0), a.set(t, i.length), a.set(n, i.length + t.length);
	let o = await globalThis.crypto.subtle.importKey(`raw`, e, `HKDF`, !1, [`deriveBits`]), s = await globalThis.crypto.subtle.deriveBits({
		name: `HKDF`,
		hash: `SHA-256`,
		salt: /* @__PURE__ */ new Uint8Array(32),
		info: a
	}, o, 256);
	return globalThis.crypto.subtle.importKey(`raw`, new Uint8Array(s), `AES-GCM`, !1, r);
}
async function yo(e) {
	co(e, `Recipient public key`);
	let t;
	try {
		t = await po(e);
	} catch (e) {
		throw new O$2(`Invalid X25519 recipient public key: ${e instanceof Error ? e.message : String(e)}`, { cause: e });
	}
	let n = await globalThis.crypto.subtle.generateKey({ name: `X25519` }, !0, [`deriveBits`]), r = new Uint8Array(await globalThis.crypto.subtle.exportKey(`raw`, n.publicKey)), i;
	try {
		i = await globalThis.crypto.subtle.deriveBits({
			name: `X25519`,
			public: t
		}, n.privateKey, 256);
	} catch (e) {
		throw new O$2(`X25519 key agreement failed: the recipient public key is not a valid curve point (low-order point or corrupted key material)`, { cause: e });
	}
	return {
		ephemeralPublicKey: r,
		contentKey: await vo(new Uint8Array(i), r, e, [`encrypt`])
	};
}
async function bo(e, t) {
	if (t.byteLength !== 32) throw new k$2(`Sealed payload has a malformed ephemeral public key: expected 32 bytes, got ${t.byteLength}`, { context: {
		operation: `decrypt`,
		byteLength: t.byteLength
	} });
	let n;
	try {
		let [r, i] = await Promise.all([fo(e.scalar, !1), po(t)]);
		n = await globalThis.crypto.subtle.deriveBits({
			name: `X25519`,
			public: i
		}, r, 256);
	} catch (e) {
		throw new k$2(`X25519 key agreement failed while opening a sealed payload: ${e instanceof Error ? e.message : String(e)}`, {
			cause: e,
			context: {
				operation: `decrypt`,
				byteLength: t.byteLength
			}
		});
	}
	return vo(new Uint8Array(n), t, e.publicKey, [`decrypt`]);
}
async function xo(e, t, n) {
	let { ephemeralPublicKey: r, contentKey: i } = await yo(e), a = await wt(i, t, n), o = new Uint8Array(r.byteLength + a.byteLength);
	return o.set(r, 0), o.set(a, r.byteLength), o;
}
async function So(e, t, n) {
	if (t.byteLength < 60) throw new k$2(`Sealed payload too short: expected at least 60 bytes, got ${t.byteLength}`, { context: {
		operation: `decrypt`,
		byteLength: t.byteLength
	} });
	let r = t.subarray(0, 32), i = t.subarray(32);
	return Tt(await bo(e, r), i, n);
}
function Co(e, t) {
	let n;
	return { async seal(r) {
		n ??= yo(e);
		let { ephemeralPublicKey: i, contentKey: a } = await n, o = await wt(a, r, t), s = new Uint8Array(i.byteLength + o.byteLength);
		return s.set(i, 0), s.set(o, i.byteLength), s;
	} };
}
function wo(e, t) {
	let n, r;
	return { async open(i) {
		if (i.byteLength < 60) throw new k$2(`Sealed payload too short: expected at least 60 bytes, got ${i.byteLength}`, { context: {
			operation: `decrypt`,
			byteLength: i.byteLength
		} });
		let a = i.subarray(0, 32), o = i.subarray(32), s = To(a);
		s === n && r || (n = s, r = bo(e, a));
		let c;
		try {
			c = await r;
		} catch (e) {
			throw n = void 0, r = void 0, e;
		}
		return Tt(c, o, t);
	} };
}
function To(e) {
	let t = ``;
	for (let n = 0; n < e.length; n++) t += e[n].toString(16).padStart(2, `0`);
	return t;
}
function Eo(e) {
	if (!e) return;
	let t = go(e);
	if (t && t.byteLength === 32) return t;
}
const Do = Symbol.for(`@workflow/core//localAbortDelivery`);
function Oo() {
	let e = globalThis;
	return e[Do] ??= {
		listeners: /* @__PURE__ */ new Map(),
		published: /* @__PURE__ */ new Map()
	}, e[Do];
}
function ko(e, t) {
	return `${e}\u0000${t}`;
}
function Ao(e, t) {
	for (let [n, r] of e) {
		if (t - r.at < 6e4 && e.size <= 256) break;
		e.delete(n);
	}
}
function jo(e, t, n) {
	let { listeners: r, published: i } = Oo(), a = ko(e, t), o = Date.now();
	i.delete(a), i.set(a, {
		packet: n,
		at: o
	}), Ao(i, o);
	for (let e of r.get(a) ?? []) try {
		e(n);
	} catch {}
}
function Mo(e, t, n) {
	let { listeners: r, published: i } = Oo(), a = ko(e, t);
	Ao(i, Date.now());
	let o = i.get(a);
	if (o) return n(o.packet), () => {};
	let s = r.get(a);
	return s || (s = /* @__PURE__ */ new Set(), r.set(a, s)), s.add(n), () => {
		let e = r.get(a);
		e && (e.delete(n), e.size === 0 && r.delete(a));
	};
}
function No(e) {
	return e.length === 4 && /^[a-z0-9]{4}$/.test(e);
}
const M = {
	DEVALUE_V1: `devl`,
	ENCRYPTED: `encr`,
	SEALED: `encp`,
	GZIP: `gzip`,
	ZSTD: `zstd`
};
const Po = new TextEncoder();
const Fo = new TextDecoder();
function N(e, t) {
	if (!(t instanceof Uint8Array)) return t;
	let n = Po.encode(e), r = new Uint8Array(4 + t.length);
	return r.set(n, 0), r.set(t, 4), r;
}
function P(e) {
	if (!(e instanceof Uint8Array) || e.length < 4) return null;
	let t = e.subarray(0, 4), n = Fo.decode(t);
	return No(n) ? n : null;
}
function F(e) {
	if (!(e instanceof Uint8Array)) return {
		format: M.DEVALUE_V1,
		payload: new TextEncoder().encode(JSON.stringify(e))
	};
	if (e.length < 4) throw Error(`Data too short to contain format prefix: expected at least 4 bytes, got ${e.length}`);
	let t = e.subarray(0, 4), n = Fo.decode(t);
	if (!No(n)) throw Error(`Invalid format prefix: "${n}". Must be 4 characters of [a-z0-9].`);
	return {
		format: n,
		payload: e.subarray(4)
	};
}
const Lo = 1e8;
function Ro(e) {
	if (e.length < 4 || e.length > Lo) throw new z$3(`Invalid abort stream packet length`);
	let t = new Uint8Array(4 + e.length);
	return new DataView(t.buffer).setUint32(0, e.length, !1), t.set(e, 4), t;
}
const zo = typeof setImmediate == `function` ? setImmediate : (e) => setTimeout(e, 0);
function Bo() {
	return new Promise((e) => zo(() => e(!1)));
}
var Vo = class {
	bytes = /* @__PURE__ */ new Uint8Array(1024);
	size = 0;
	append(e) {
		let t = this.size + e.length;
		if (t > 100000004) throw new z$3(`Abort stream packet exceeds maximum size`);
		if (t > this.bytes.length) {
			let e = new Uint8Array(Math.max(t, this.bytes.length * 2));
			e.set(this.bytes.subarray(0, this.size)), this.bytes = e;
		}
		this.bytes.set(e, this.size), this.size = t;
	}
	copy(e, t) {
		return this.bytes.slice(e, t);
	}
	frameLength() {
		let e = this.bytes.subarray(0, 4);
		if (P(e)) return;
		let t = new DataView(e.buffer).getUint32(0, !1);
		if (t < 4 || t > Lo) throw new z$3(`Invalid abort stream frame length`);
		return t;
	}
};
async function Ho(e, t) {
	let n = new Vo(), r, i = !1, a = [], o = 8;
	async function s(e) {
		let r = n.copy(0, e);
		try {
			return await t?.(r), r;
		} catch {
			return;
		}
	}
	async function c() {
		let e = [n.size, ...a.filter((e) => e < n.size)];
		a = [];
		for (let t of e) {
			let e = await s(t);
			if (e) return e;
			t !== n.size && o--;
		}
	}
	async function l() {
		for (;;) {
			let t = await e.read();
			if (t.done || t.value.length) return t;
		}
	}
	let u;
	for (;;) {
		let { value: e, done: s } = await (u ?? l());
		if (u = void 0, s) {
			if (n.size === 0) return;
			if (i) return n.copy(0, n.size);
			throw new z$3(`Abort stream ended with an incomplete frame`);
		}
		if (n.append(e), n.size < 4) continue;
		if (r === void 0 && !i && (r = n.frameLength(), i = r === void 0), r !== void 0) {
			if (n.size < 4 + r) continue;
			return n.copy(4, 4 + r);
		}
		if (!t) continue;
		a.length < o && a.push(n.size);
		let d = l();
		if (d.catch(() => {}), u = d, await Promise.race([d.then((e) => !e.done, () => !1), Bo()])) continue;
		let f = await c();
		if (f) return f;
	}
}
let I = null;
let Uo = null;
function Wo(e, t) {
	let n = I, r = Uo;
	I = e ?? null, Uo = e ? /* @__PURE__ */ new WeakSet() : null;
	try {
		return t();
	} finally {
		I = n, Uo = r;
	}
}
const Go = e(`@workflow/core//useStepClosures.fns`, 1, () => ({ fns: /* @__PURE__ */ new WeakSet() }));
function Ko(e) {
	return Go.fns.add(e), e;
}
function qo(e) {
	return typeof e == `function` && Go.fns.has(e);
}
function Jo(e, t) {
	if (!I || (I.totalExecutions = (I.totalExecutions ?? I.executions.length) + 1, I.executions.length >= 5)) return;
	let n = { kind: e };
	t !== void 0 && (n.detail = t), I.executions.push(n);
}
function L(e) {
	I && Uo && (Uo.has(e) || (Uo.add(e), Jo(`proxy`)));
}
const R = Function.prototype.bind.bind(Function.prototype.call);
function z(e, t) {
	let n = Object.getOwnPropertyDescriptor(e, t)?.get;
	if (!n) throw Error(`Missing intrinsic getter: ${String(t)}`);
	return R(n);
}
const Yo = R(Date.prototype.getDate), Xo = R(Date.prototype.getTime), Zo = R(Date.prototype.toISOString), Qo = z(RegExp.prototype, `source`), $o = z(RegExp.prototype, `flags`), es = z(ArrayBuffer.prototype, `byteLength`), ts = R(Map.prototype.entries), ns = R(Set.prototype.values), rs = R(Number.prototype.valueOf), is = R(String.prototype.valueOf), as = R(Boolean.prototype.valueOf), os = R(BigInt.prototype.valueOf), ss = Object.getPrototypeOf(Uint8Array.prototype), cs = z(ss, Symbol.toStringTag), ls = z(ss, `buffer`), us = z(ss, `byteOffset`), ds = z(ss, `byteLength`), fs = z(ss, `length`), ps = R(ss.set), ms = ArrayBuffer, hs = Uint8Array, gs = z(DataView.prototype, `buffer`), _s = z(DataView.prototype, `byteOffset`), vs = z(DataView.prototype, `byteLength`), ys = z(SharedArrayBuffer.prototype, `byteLength`), bs = R(Headers.prototype[Symbol.iterator]), xs = z(URL.prototype, `href`), Ss = R(URLSearchParams.prototype.toString), { isProxy: B } = types, Cs = R(Function.prototype.toString);
function ws(e) {
	if (B(e)) return !1;
	let t = Object.getOwnPropertyDescriptor(e, `name`)?.value;
	return typeof t == `string` && t.startsWith(`bound `) ? !1 : Cs(e).endsWith(`{ [native code] }`) || Reflect.getPrototypeOf(e) === Function.prototype;
}
function V(e, t) {
	if (e === null || typeof e != `object` && typeof e != `function`) return;
	if (B(e)) return L(e), e[t];
	let n = e;
	for (; n !== null;) {
		if (B(n)) return L(n), e[t];
		let r = Object.getOwnPropertyDescriptor(n, t);
		if (r) return `value` in r ? r.value : r.get ? (ws(r.get) || Jo(`getter`, String(t)), r.get.call(e)) : void 0;
		n = Reflect.getPrototypeOf(n);
	}
}
function Ts(e, t) {
	if (e === null || typeof e != `object` && typeof e != `function`) return !1;
	if (B(e)) return L(e), t in e;
	let n = e;
	for (; n !== null;) {
		if (B(n)) return L(n), t in e;
		if (Object.getOwnPropertyDescriptor(n, t)) return !0;
		n = Reflect.getPrototypeOf(n);
	}
	return !1;
}
function H(e, t) {
	if (!t || typeof e != `object` || !e) return !1;
	B(e) && L(e);
	let n = Reflect.getPrototypeOf(e);
	for (; n !== null;) {
		if (n === t) return !0;
		B(n) && L(n), n = Reflect.getPrototypeOf(n);
	}
	return !1;
}
function Es(e) {
	return B(e) ? (L(e), e.href) : xs(e);
}
function Ds(e) {
	return B(e) ? (L(e), String(e)) : Ss(e);
}
function Os(e) {
	if (B(e)) return L(e), Array.from(e);
	try {
		return [...bs(e)];
	} catch (t) {
		if (!(t instanceof TypeError)) throw t;
		return Jo(`method`, `Headers[Symbol.iterator]`), Array.from(e);
	}
}
function ks(e) {
	return [...ts(e)];
}
function As(e) {
	return [...ns(e)];
}
function js(e) {
	return types.isDataView(e) ? {
		buffer: gs(e),
		byteOffset: _s(e),
		byteLength: vs(e)
	} : {
		buffer: ls(e),
		byteOffset: us(e),
		byteLength: ds(e)
	};
}
const Ms = /* @__PURE__ */ new Set([
	`Int8Array`,
	`Uint8Array`,
	`Uint8ClampedArray`,
	`Int16Array`,
	`Uint16Array`,
	`Float16Array`,
	`Int32Array`,
	`Uint32Array`,
	`Float32Array`,
	`Float64Array`,
	`BigInt64Array`,
	`BigUint64Array`
]);
const Ns = /* @__PURE__ */ new Set([
	`Date`,
	`RegExp`,
	`Map`,
	`Set`,
	`Array`,
	`DataView`,
	`ArrayBuffer`,
	`SharedArrayBuffer`,
	`Number`,
	`String`,
	`Boolean`,
	`BigInt`,
	`URL`,
	`URLSearchParams`,
	...Ms
]);
function Ps(e) {
	if (types.isDate(e)) return `Date`;
	if (types.isRegExp(e)) return `RegExp`;
	if (types.isMap(e)) return `Map`;
	if (types.isSet(e)) return `Set`;
	if (Array.isArray(e)) return `Array`;
	if (types.isTypedArray(e)) {
		let t = cs(e);
		return t !== void 0 && Ms.has(t) ? t : void 0;
	}
	if (types.isDataView(e)) return `DataView`;
	if (types.isArrayBuffer(e)) return `ArrayBuffer`;
	if (types.isSharedArrayBuffer(e)) return `SharedArrayBuffer`;
	if (types.isNumberObject(e)) return `Number`;
	if (types.isStringObject(e)) return `String`;
	if (types.isBooleanObject(e)) return `Boolean`;
	if (types.isBigIntObject(e)) return `BigInt`;
	if (H(e, URL.prototype)) return `URL`;
	if (H(e, URLSearchParams.prototype)) return `URLSearchParams`;
}
function Fs(e) {
	let t = V(e, Symbol.toStringTag);
	return typeof t == `string` ? t : void 0;
}
const Is = {
	tagOf: (e) => {
		if (B(e)) return L(e), ct.tagOf(e);
		let t = Ps(e);
		if (t !== void 0) return t;
		let n = Fs(e);
		return n === void 0 || Ns.has(n) ? `Object` : n;
	},
	isThenable: (e) => types.isPromise(e) ? !0 : typeof V(e, `then`) == `function`,
	unbox: (e) => types.isNumberObject(e) ? rs(e) : types.isStringObject(e) ? is(e) : types.isBooleanObject(e) ? as(e) : os(e),
	toISOString: (e) => Number.isNaN(Yo(e)) ? `` : Zo(e),
	toStringValue: (e) => H(e, URL.prototype) ? Es(e) : H(e, URLSearchParams.prototype) ? Ds(e) : (Jo(`method`, `toString (${Fs(e) ?? `unknown`})`), e.toString()),
	regExpInfo: (e) => ({
		source: Qo(e),
		flags: $o(e)
	}),
	valuesOf: (e) => As(e),
	entriesOf: (e) => ks(e),
	viewInfo: (e) => {
		let t = js(e), n = types.isDataView(e) ? 0 : fs(e), r = types.isSharedArrayBuffer(t.buffer) ? ys(t.buffer) : es(t.buffer);
		if (t.byteLength === r) return {
			...t,
			length: n,
			bufferByteLength: r
		};
		let i = new ms(t.byteLength);
		return ps(new hs(i), new hs(t.buffer, t.byteOffset, t.byteLength)), {
			buffer: i,
			byteOffset: 0,
			byteLength: t.byteLength,
			length: n,
			bufferByteLength: t.byteLength
		};
	},
	shapeOf: (e) => (B(e) && L(e), ct.shapeOf(e)),
	get: (e, t) => V(e, t)
};
const Ls = Symbol.for(`workflow-serialize`);
const Rs = Symbol.for(`workflow-deserialize`);
function zs(e = globalThis) {
	let t = e, n = t[Ht];
	return n || (n = /* @__PURE__ */ new Map(), t[Ht] = n), n;
}
function Hs(e, t) {
	return zs(t).get(e);
}
var Us = class {
	error;
	constructor(e) {
		this.error = e;
	}
};
var Ws = class {
	classId;
	data;
	original;
	constructor(e, t, n) {
		this.classId = e, this.data = t, this.original = n;
	}
};
function Gs(e) {
	return e instanceof Ws ? e.original : e;
}
function Ks(e) {
	if (typeof e != `object` || !e) return e;
	try {
		let t = V(e, `constructor`);
		if (!t || typeof t != `function`) return e;
		let n = V(t, Ls);
		if (typeof n != `function`) return e;
		let r = V(t, `classId`);
		return typeof r == `string` ? new Ws(r, n.call(t, e), e) : e;
	} catch (e) {
		return new Us(e);
	}
}
function qs() {
	return {
		Class: (e) => {
			if (typeof e != `function`) return !1;
			let t = V(e, `classId`);
			return typeof t == `string` && { classId: t };
		},
		Instance: (e) => {
			if (typeof e != `object` || !e) return !1;
			if (e instanceof Us) throw e.error;
			if (e instanceof Ws) return {
				classId: e.classId,
				data: e.data
			};
			let t = V(e, `constructor`);
			if (!t || typeof t != `function`) return !1;
			let n = V(t, Ls);
			if (typeof n != `function`) return !1;
			let r = V(t, `classId`);
			if (typeof r != `string`) throw Error(`Class "${String(V(t, `name`))}" with ${String(Ls)} must have a static "classId" property.`);
			return Jo(`method`, `[WORKFLOW_SERIALIZE] (${r})`), {
				classId: r,
				data: n.call(t, e)
			};
		}
	};
}
function Js(e = globalThis) {
	return {
		Class: (t) => {
			let n = t.classId, r = Hs(n, e);
			if (!r) throw Error(`Class "${n}" not found. Make sure the class is registered with registerSerializationClass.`);
			return r;
		},
		Instance: (t) => {
			let n = t.classId, r = t.data, i = Hs(n, e);
			if (!i) throw Error(`Class "${n}" not found. Make sure the class is registered with registerSerializationClass.`);
			let a = i[Rs];
			if (typeof a != `function`) throw Error(`Class "${n}" does not have a static ${String(Rs)} method.`);
			return a.call(i, r);
		}
	};
}
function Ys(e, t, n) {
	if (n === 0) return `.`;
	let r = new Uint8Array(e, t, n);
	return Buffer.from(r).toString(`base64`);
}
function U(e) {
	let t = js(e);
	return Ys(t.buffer, t.byteOffset, t.byteLength);
}
function W(e, t) {
	let n = e === `.` ? `` : e, r = Buffer.from(n, `base64`), i = new t.ArrayBuffer(r.length);
	return new t.Uint8Array(i).set(r), i;
}
function Xs(e) {
	return JSON.parse(e);
}
function Zs(e) {
	let t = Object.getOwnPropertyDescriptor(e, `stack`);
	return t && `value` in t ? t.value : (Jo(`getter`, `stack`), t?.get ? t.get.call(e) : V(e, `stack`));
}
function Qs(e) {
	if (!types.isNativeError(e)) return !1;
	let t = {
		message: V(e, `message`),
		stack: Zs(e)
	};
	return Ts(e, `cause`) && (t.cause = V(e, `cause`)), t;
}
function G(e, t) {
	return !types.isNativeError(t) || V(t, `name`) !== e ? !1 : Qs(t);
}
function $s(e) {
	return (t) => G(e, t) || !1;
}
function ec(e, t) {
	return (n) => {
		let r = n, i = `cause` in r ? { cause: r.cause } : void 0, a = e[t], o = new a(r.message, i);
		return r.stack !== void 0 && (o.stack = r.stack), o;
	};
}
function tc(e = globalThis) {
	return {
		ArrayBuffer: (e) => types.isArrayBuffer(e) && Ys(e, 0, es(e)),
		BigInt: (e) => typeof e == `bigint` && String(e),
		BigInt64Array: (e) => types.isBigInt64Array(e) && U(e),
		BigUint64Array: (e) => types.isBigUint64Array(e) && U(e),
		DataViewBytes: (e) => types.isDataView(e) && U(e),
		Date: (e) => types.isDate(e) ? Number.isNaN(Yo(e)) ? `.` : Zo(e) : !1,
		DOMException: (e) => {
			if (typeof e != `object` || !e) return !1;
			let t = V(e, `constructor`);
			if (!t || V(t, `name`) !== `DOMException`) return !1;
			let n = {
				message: V(e, `message`),
				name: V(e, `name`),
				stack: Zs(e)
			};
			return Ts(e, `cause`) && (n.cause = V(e, `cause`)), n;
		},
		EvalError: $s(`EvalError`),
		FatalError: $s(`FatalError`),
		HookConflictError: (e) => {
			let t = G(`HookConflictError`, e);
			if (!t) return !1;
			let n = {
				...t,
				token: V(e, `token`)
			}, r = V(e, `conflictingRunId`);
			return r !== void 0 && (n.conflictingRunId = r), V(e, `kind`) === `start` && (n.kind = `start`), n;
		},
		HookForceClaimedError: (e) => {
			let t = G(`HookForceClaimedError`, e);
			if (!t) return !1;
			let n = {
				...t,
				token: V(e, `token`),
				claimedByRunId: V(e, `claimedByRunId`)
			}, r = V(e, `claimedByHookId`);
			return r !== void 0 && (n.claimedByHookId = r), n;
		},
		RateLimitMaxWaitError: (e) => {
			let t = G(`RateLimitMaxWaitError`, e);
			if (!t) return !1;
			let n = {
				...t,
				key: V(e, `key`)
			}, r = V(e, `wouldAcquireAt`);
			return r !== void 0 && (n.wouldAcquireAt = r), n;
		},
		WorkflowStartError: (e) => {
			let t = G(`WorkflowStartError`, e);
			return t ? {
				...t,
				runId: V(e, `runId`),
				stage: V(e, `stage`)
			} : !1;
		},
		RangeError: $s(`RangeError`),
		ReferenceError: $s(`ReferenceError`),
		RetryableError: (e) => {
			let t = G(`RetryableError`, e);
			if (!t) return !1;
			let n = V(e, `retryAfter`), r;
			if (types.isDate(n)) {
				let e = Xo(n);
				r = Number.isNaN(e) ? Date.now() + 1e3 : e;
			} else if (n && typeof n == `object`) {
				let e = V(n, `getTime`);
				if (typeof e == `function`) {
					Jo(`method`, `getTime`);
					let t = e.call(n);
					r = Number.isNaN(t) ? Date.now() + 1e3 : t;
				} else r = Date.now() + 1e3;
			} else if (typeof n == `string` || typeof n == `number`) {
				let e = new Date(n).getTime();
				r = Number.isNaN(e) ? Date.now() + 1e3 : e;
			} else r = Date.now() + 1e3;
			return {
				...t,
				retryAfter: r
			};
		},
		RuntimeDecryptionError: (e) => {
			let t = G(`RuntimeDecryptionError`, e);
			if (!t) return !1;
			let n = { ...t }, r = V(e, `context`);
			return r !== void 0 && (n.context = r), n;
		},
		StreamError: (e) => {
			let t = G(`StreamError`, e);
			if (!t) return !1;
			let n = { ...t }, r = V(e, `status`), i = V(e, `url`);
			return typeof r == `number` && (n.status = r), typeof i == `string` && (n.url = i), n;
		},
		SyntaxError: $s(`SyntaxError`),
		TypeError: $s(`TypeError`),
		URIError: $s(`URIError`),
		AggregateError: (e) => {
			let t = G(`AggregateError`, e);
			return t ? {
				...t,
				errors: V(e, `errors`)
			} : !1;
		},
		Error: (e) => {
			if (!types.isNativeError(e)) return !1;
			let t = {
				name: V(e, `name`),
				message: V(e, `message`),
				stack: Zs(e)
			};
			return Ts(e, `cause`) && (t.cause = V(e, `cause`)), t;
		},
		Float32Array: (e) => types.isFloat32Array(e) && U(e),
		Float64Array: (e) => types.isFloat64Array(e) && U(e),
		Headers: (e) => H(e, Headers.prototype) && Os(e),
		Int8Array: (e) => types.isInt8Array(e) && U(e),
		Int16Array: (e) => types.isInt16Array(e) && U(e),
		Int32Array: (e) => types.isInt32Array(e) && U(e),
		Map: (e) => types.isMap(e) && ks(e),
		RegExp: (e) => types.isRegExp(e) && {
			source: Qo(e),
			flags: $o(e)
		},
		Set: (e) => types.isSet(e) && As(e),
		URL: (e) => H(e, URL.prototype) && Es(e),
		WorkflowFunction: (e) => {
			if (typeof e != `function`) return !1;
			let t = V(e, `workflowId`);
			return typeof t == `string` && { workflowId: t };
		},
		URLSearchParams: (e) => {
			if (!H(e, URLSearchParams.prototype)) return !1;
			let t = Ds(e);
			return t === `` ? `.` : t;
		},
		Uint8Array: (e) => types.isUint8Array(e) && U(e),
		Uint8ClampedArray: (e) => types.isUint8ClampedArray(e) && U(e),
		Uint16Array: (e) => types.isUint16Array(e) && U(e),
		Uint32Array: (e) => types.isUint32Array(e) && U(e)
	};
}
function nc(e = globalThis) {
	return {
		ArrayBuffer: (t) => W(t, e),
		BigInt: (t) => e.BigInt(t),
		BigInt64Array: (t) => new e.BigInt64Array(W(t, e)),
		BigUint64Array: (t) => new e.BigUint64Array(W(t, e)),
		DataViewBytes: (t) => new e.DataView(W(t, e)),
		Date: (t) => new e.Date(t),
		DOMException: (t) => {
			let n = new e.DOMException(t.message, t.name);
			return t.stack !== void 0 && (n.stack = t.stack), `cause` in t && (n.cause = t.cause), n;
		},
		EvalError: ec(e, `EvalError`),
		FatalError: (t) => {
			let n = new (e[Symbol.for(`@workflow/errors//FatalError`)] ?? W$2)(t.message);
			return t.stack !== void 0 && (n.stack = t.stack), `cause` in t && (n.cause = t.cause), n;
		},
		HookConflictError: (t) => {
			let n = new (e[Symbol.for(`@workflow/errors//HookConflictError`)] ?? j$2)(t.token, t.conflictingRunId, t.kind === `start` ? { kind: `start` } : void 0);
			return t.stack !== void 0 && (n.stack = t.stack), `cause` in t && (n.cause = t.cause), n;
		},
		HookForceClaimedError: (t) => {
			let n = new (e[Symbol.for(`@workflow/errors//HookForceClaimedError`)] ?? M$2)(t.token, t.claimedByRunId, t.claimedByHookId);
			return t.stack !== void 0 && (n.stack = t.stack), `cause` in t && (n.cause = t.cause), n;
		},
		RateLimitMaxWaitError: (t) => {
			let n = new (e[Symbol.for(`@workflow/errors//RateLimitMaxWaitError`)] ?? N$2)(t.key, t.wouldAcquireAt);
			return n.message = t.message, t.stack !== void 0 && (n.stack = t.stack), `cause` in t && (n.cause = t.cause), n;
		},
		WorkflowStartError: (t) => {
			let n = new (e[Symbol.for(`@workflow/errors//WorkflowStartError`)] ?? C$1)(t.runId, t.stage, t.cause);
			return n.message = t.message, t.stack !== void 0 && (n.stack = t.stack), n;
		},
		RangeError: ec(e, `RangeError`),
		ReferenceError: ec(e, `ReferenceError`),
		RetryableError: (t) => {
			let n = new (e[Symbol.for(`@workflow/errors//RetryableError`)] ?? G$2)(t.message, { retryAfter: new e.Date(t.retryAfter) });
			return t.stack !== void 0 && (n.stack = t.stack), `cause` in t && (n.cause = t.cause), n;
		},
		RuntimeDecryptionError: (t) => {
			let n = e[Symbol.for(`@workflow/errors//RuntimeDecryptionError`)] ?? k$2, r = {};
			`cause` in t && (r.cause = t.cause), t.context !== void 0 && (r.context = t.context);
			let i = new n(t.message, r);
			return t.stack !== void 0 && (i.stack = t.stack), i;
		},
		StreamError: (t) => {
			let n = new (e[Symbol.for(`@workflow/errors//StreamError`)] ?? z$3)(t.message, {
				...`cause` in t ? { cause: t.cause } : {},
				status: t.status,
				url: t.url
			});
			return t.stack !== void 0 && (n.stack = t.stack), n;
		},
		SyntaxError: ec(e, `SyntaxError`),
		TypeError: ec(e, `TypeError`),
		URIError: ec(e, `URIError`),
		AggregateError: (t) => {
			let n = `cause` in t ? { cause: t.cause } : void 0, r = new e.AggregateError(t.errors ?? [], t.message, n);
			return t.stack !== void 0 && (r.stack = t.stack), r;
		},
		Error: (t) => {
			let n = `cause` in t ? { cause: t.cause } : void 0, r = new e.Error(t.message, n);
			return r.name = t.name, t.stack !== void 0 && (r.stack = t.stack), r;
		},
		Float32Array: (t) => new e.Float32Array(W(t, e)),
		Float64Array: (t) => new e.Float64Array(W(t, e)),
		Headers: (t) => new e.Headers(t),
		Int8Array: (t) => new e.Int8Array(W(t, e)),
		Int16Array: (t) => new e.Int16Array(W(t, e)),
		Int32Array: (t) => new e.Int32Array(W(t, e)),
		Map: (t) => new e.Map(t),
		RegExp: (t) => new e.RegExp(t.source, t.flags),
		Set: (t) => new e.Set(t),
		URL: (t) => new e.URL(t),
		WorkflowFunction: (e) => Object.assign(() => {
			throw Error(`Workflow functions cannot be called directly. Use start() to invoke them.`);
		}, { workflowId: e.workflowId }),
		URLSearchParams: (t) => new e.URLSearchParams(t === `.` ? `` : t),
		Uint8Array: (t) => new e.Uint8Array(W(t, e)),
		Uint8ClampedArray: (t) => new e.Uint8ClampedArray(W(t, e)),
		Uint16Array: (t) => new e.Uint16Array(W(t, e)),
		Uint32Array: (t) => new e.Uint32Array(W(t, e))
	};
}
function rc() {
	return { StepFunction: (e) => {
		if (typeof e != `function`) return !1;
		let t = V(e, `stepId`);
		if (typeof t != `string`) return !1;
		let n = V(e, `__closureVarsFn`), r;
		typeof n == `function` && (qo(n) || Jo(`method`, `__closureVarsFn`), r = n());
		let i = Ts(e, `__boundThis`), a = i ? V(e, `__boundThis`) : void 0, o = V(e, `__boundArgs`), s = { stepId: t };
		return r !== void 0 && (s.closureVars = r), i && (s.boundThis = a), Array.isArray(o) && o.length > 0 && (s.boundArgs = o), s;
	} };
}
function ic(e = globalThis) {
	let t = e[Symbol.for(`WORKFLOW_USE_STEP`)];
	return { StepFunction: (e) => {
		let n = e.stepId, r = e.closureVars;
		if (!t) throw Error(`WORKFLOW_USE_STEP not found on global object. Step functions cannot be deserialized outside workflow context.`);
		let i = r ? t(n, () => r) : t(n);
		if (`boundThis` in e) {
			let t = Array.isArray(e.boundArgs) ? e.boundArgs : [];
			return i.bind(e.boundThis, ...t);
		}
		return i;
	} };
}
function K(e) {
	if (typeof e != `object` || !e || Array.isArray(e)) return !1;
	let t = Object.getPrototypeOf(e);
	return t === null || Object.getPrototypeOf(t) === null;
}
function ac(e, t) {
	return Object.getPrototypeOf(e) === null == (Object.getPrototypeOf(t) === null);
}
function oc(e, t) {
	if (Object.is(e, t)) return !0;
	if (e instanceof Date && t instanceof Date) return e.getTime() === t.getTime();
	if (e instanceof Uint8Array && t instanceof Uint8Array) return e.length === t.length && e.every((e, n) => e === t[n]);
	if (Array.isArray(e) && Array.isArray(t)) {
		if (e.length !== t.length) return !1;
		for (let n = 0; n < e.length; n++) if (n in e != n in t || !oc(e[n], t[n])) return !1;
		return !0;
	}
	if (K(e) && K(t)) {
		let n = Object.keys(e), r = Object.keys(t);
		return ac(e, t) && n.length === r.length && n.every((n, i) => r[i] === n && oc(e[n], t[n]));
	}
	return !1;
}
function sc(e, t, n = [], r = []) {
	if (Object.is(e, t)) return r;
	if (Array.isArray(e) && Array.isArray(t)) {
		if (cc(e) || cc(t)) return r.push({
			op: `set`,
			path: n,
			value: t
		}), r;
		if (t.length >= e.length && e.every((e, n) => oc(e, t[n]))) t.length > e.length && r.push({
			op: `append`,
			path: n,
			items: t.slice(e.length)
		});
		else if (t.length === e.length) for (let i = 0; i < t.length; i++) sc(e[i], t[i], [...n, i], r);
		else r.push({
			op: `set`,
			path: n,
			value: t
		});
		return r;
	}
	if (K(e) && K(t) && ac(e, t)) {
		let i = Object.keys(e), a = Object.keys(t);
		for (let e of i) Object.hasOwn(t, e) || r.push({
			op: `del`,
			path: [...n, e]
		});
		for (let i of a) Object.hasOwn(e, i) ? sc(e[i], t[i], [...n, i], r) : r.push({
			op: `set`,
			path: [...n, i],
			value: t[i]
		});
		return [...i.filter((e) => Object.hasOwn(t, e)), ...a.filter((t) => !Object.hasOwn(e, t))].some((e, t) => e !== a[t]) && r.push({
			op: `order`,
			path: n,
			keys: a
		}), r;
	}
	return oc(e, t) || r.push({
		op: `set`,
		path: n,
		value: t
	}), r;
}
function cc(e) {
	for (let t = 0; t < e.length; t++) if (!(t in e)) return !0;
	return !1;
}
function lc(e, t, n) {
	return uc(e, t, /* @__PURE__ */ new Map(), n);
}
function uc(e, t, n, r) {
	if (Object.is(e, t)) return e;
	if (typeof t != `object` || !t) return t;
	let i = n.get(t);
	if (i !== void 0) return i;
	let a = r?.has(t) === !0;
	if (Object.isFrozen(t)) {
		let r = !a && oc(e, t) ? e : t;
		return n.set(t, r), r;
	}
	if (Array.isArray(e) && Array.isArray(t)) {
		if (cc(e) || cc(t)) return t;
		n.set(t, t);
		let i = !a && e.length === t.length;
		for (let a = 0; a < t.length; a++) {
			if (a >= e.length) continue;
			let o = uc(e[a], t[a], n, r);
			t[a] = o, Object.is(o, e[a]) || (i = !1);
		}
		return i && n.set(t, e), i ? e : t;
	}
	if (K(e) && K(t) && ac(e, t)) {
		n.set(t, t);
		let i = Object.keys(e), o = Object.keys(t), s = !a && i.length === o.length && i.every((e, t) => o[t] === e);
		for (let i of o) {
			if (!Object.hasOwn(e, i)) {
				s = !1;
				continue;
			}
			let a = uc(e[i], t[i], n, r);
			pc(t, i, a), Object.is(a, e[i]) || (s = !1);
		}
		return s && n.set(t, e), s ? e : t;
	}
	return !a && oc(e, t) ? e : t;
}
function dc(e) {
	try {
		return JSON.stringify(e)?.length ?? 0;
	} catch {
		return 2 ** 53 - 1;
	}
}
function fc(e, t) {
	return Object.hasOwn(e, t) ? e[t] : void 0;
}
function pc(e, t, n) {
	!Object.hasOwn(e, t) && t in e ? Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		writable: !0,
		configurable: !0
	}) : e[t] = n;
}
function mc(e) {
	let t = Object.getPrototypeOf(e) === null ? Object.create(null) : {};
	for (let n of Object.keys(e)) pc(t, n, e[n]);
	return t;
}
function hc(e, t, n, r, i) {
	if (n === t.length) return r(e);
	let a = t[n];
	if (Array.isArray(e)) {
		let o = i.has(e) ? e : e.slice();
		return i.add(o), o[Number(a)] = hc(e[Number(a)], t, n + 1, r, i), o;
	}
	if (!K(e)) throw Error(`State change does not match its base`);
	let o = i.has(e) ? e : mc(e);
	return i.add(o), pc(o, String(a), hc(fc(e, String(a)), t, n + 1, r, i)), o;
}
function gc(e, t) {
	let n = /* @__PURE__ */ new WeakSet(), r = e;
	for (let e of t) if (e.op === `set`) r = hc(r, e.path, 0, () => e.value, n);
	else if (e.op === `append`) r = hc(r, e.path, 0, (t) => {
		if (!Array.isArray(t)) throw Error(`State append does not match its base`);
		if (n.has(t)) {
			for (let n of e.items) t.push(n);
			return t;
		}
		let r = [...t, ...e.items];
		return n.add(r), r;
	}, n);
	else if (e.op === `order`) r = hc(r, e.path, 0, (t) => {
		if (!K(t) || e.keys.length !== Object.keys(t).length || !e.keys.every((e) => Object.hasOwn(t, e))) throw Error(`State key order does not match its base`);
		let r = Object.getPrototypeOf(t) === null ? Object.create(null) : {};
		for (let n of e.keys) pc(r, n, t[n]);
		return n.add(r), r;
	}, n);
	else {
		let t = e.path.slice(0, -1), i = e.path[e.path.length - 1];
		r = hc(r, t, 0, (e) => {
			if (!K(e)) throw Error(`State delete does not match its base`);
			let t = n.has(e) ? e : mc(e);
			return n.add(t), delete t[String(i)], t;
		}, n);
	}
	return r;
}
var _c = class {
	flat;
	recordTag;
	length;
	refs;
	records;
	constructor(e, t) {
		this.flat = e, this.recordTag = t, this.length = e.length;
	}
	pinned(e, t, n) {
		let r = this.recordValues().get(vc(e, t));
		if (r === void 0) return;
		let i = this.references(), a = (e) => i[e] > 1, o = /* @__PURE__ */ new WeakSet(), s = /* @__PURE__ */ new Map(), c = (e) => {
			let t = this.flat[e];
			if (typeof t != `object` || !t) return !1;
			let n = s.get(e);
			if (n !== void 0) return n;
			s.set(e, !0);
			let r = Sc(this.flat[e]).map(c).includes(!0) || a(e);
			return s.set(e, r), r;
		}, l = (e, t) => {
			if (typeof t != `object` || !t) return !1;
			if (!s.has(e)) {
				s.set(e, !0);
				let n = u(e, t);
				s.set(e, n || a(e));
			}
			let n = s.get(e) === !0;
			return n && o.add(t), n;
		}, u = (e, t) => {
			let n = xc(this.flat[e], t);
			return n === void 0 ? Sc(this.flat[e]).map(c).includes(!0) : n.map(([e, t]) => l(e, t)).includes(!0);
		};
		return l(r, n), o;
	}
	references() {
		if (this.refs !== void 0) return this.refs;
		let e = new Uint32Array(this.length);
		for (let t = 0; t < this.length; t++) for (let n of Sc(this.flat[t])) n < this.length && e[n]++;
		return this.refs = e, e;
	}
	recordValues() {
		if (this.records !== void 0) return this.records;
		let e = /* @__PURE__ */ new Map();
		for (let t = 0; t < this.length; t++) {
			let n = this.flat[t];
			if (!Array.isArray(n) || n[0] !== this.recordTag || typeof n[1] != `number`) continue;
			let r = this.flat[n[1]];
			if (!bc(r)) continue;
			let i = (e) => typeof r[e] == `number` ? this.flat[r[e]] : void 0, a = i(`logId`), o = i(`version`);
			i(`kind`) === `full` && typeof a == `string` && typeof o == `string` && typeof r.value == `number` && e.set(vc(a, o), r.value);
		}
		return this.records = e, e;
	}
};
function vc(e, t) {
	return JSON.stringify([e, t]);
}
function yc(e) {
	return Array.isArray(e) && typeof e[0] != `string` && e[0] !== -7;
}
function bc(e) {
	return typeof e == `object` && !!e && !Array.isArray(e);
}
function xc(e, t) {
	let n = t;
	if (Array.isArray(e) && e[0] === `null`) {
		let t = [];
		for (let r = 1; r < e.length; r += 2) t.push([e[r + 1], n[e[r]]]);
		return t;
	}
	if (yc(e)) return e.flatMap((e, t) => typeof e == `number` && e >= 0 ? [[e, n[t]]] : []);
	if (bc(e)) return Object.keys(e).map((t) => [e[t], n[t]]);
}
function Sc(e) {
	if (typeof e != `object` || !e) return [];
	if (!Array.isArray(e)) return Cc(Object.values(e));
	let t = e[0];
	return typeof t == `string` ? t === `Map` || t === `Set` ? Cc(e.slice(1)) : t === `null` ? Cc(e.filter((e, t) => t >= 2 && t % 2 == 0)) : typeof e[1] == `number` ? Cc([e[1]]) : [] : Cc(t === -7 ? e.filter((e, t) => t >= 3 && t % 2 == 1) : e);
}
function Cc(e) {
	return e.filter((e) => typeof e == `number` && e >= 0);
}
const wc = `StateRefV1`;
const Tc = `StateSrcV1`;
var Ec = class extends Error {
	name = `WorkflowStateMissingError`;
};
function Dc(e) {
	return e === `run-input` ? `run` : e.eventType === `hook_received` && e.eventId ? `hook:${e.eventId}` : void 0;
}
const Oc = /* @__PURE__ */ new Map();
function kc(e, t) {
	if (!Array.isArray(t)) return;
	let n = e;
	for (let e of t) {
		if (typeof n == `string` || n === void 0 || typeof e != `string` && typeof e != `number`) return;
		n = n.get(e);
	}
	return typeof n == `string` ? n : void 0;
}
function Ac(e) {
	return JSON.stringify(e).length;
}
var jc = class {
	id;
	path;
	constructor(e, t) {
		this.id = e, this.path = t;
	}
};
const Mc = Symbol.for(`@workflow/core//state-refs-opaque`);
const Nc = /* @__PURE__ */ new Set([
	`null`,
	`Object`,
	`DataView`,
	`Float16Array`,
	`Temporal.Duration`,
	`Temporal.Instant`,
	`Temporal.PlainDate`,
	`Temporal.PlainTime`,
	`Temporal.PlainDateTime`,
	`Temporal.PlainMonthDay`,
	`Temporal.PlainYearMonth`,
	`Temporal.ZonedDateTime`
]);
function Pc(e) {
	let t = globalThis.atob(e === `.` ? `` : e), n = new Uint8Array(t.length);
	for (let e = 0; e < t.length; e++) n[e] = t.charCodeAt(e);
	return n.buffer;
}
const q = (e) => (t) => new e(Pc(t));
const Fc = {
	ArrayBuffer: Pc,
	BigInt: (e) => BigInt(e),
	BigInt64Array: q(BigInt64Array),
	BigUint64Array: q(BigUint64Array),
	DataViewBytes: q(DataView),
	Date: (e) => new Date(e),
	Float32Array: q(Float32Array),
	Float64Array: q(Float64Array),
	Int8Array: q(Int8Array),
	Int16Array: q(Int16Array),
	Int32Array: q(Int32Array),
	Map: (e) => new Map(e),
	RegExp: (e) => new RegExp(e.source, e.flags),
	Set: (e) => new Set(e),
	URL: (e) => new URL(e),
	URLSearchParams: (e) => new URLSearchParams(e === `.` ? `` : e),
	Uint8Array: q(Uint8Array),
	Uint8ClampedArray: q(Uint8ClampedArray),
	Uint16Array: q(Uint16Array),
	Uint32Array: q(Uint32Array)
};
function Ic(e) {
	if (e && typeof e == `object` && !Object.isFrozen(e) && !ArrayBuffer.isView(e)) {
		Object.freeze(e);
		for (let t of Object.keys(e)) Ic(e[t]);
	}
}
function Lc(e) {
	return Array.isArray(e) ? e.slice() : Object.getPrototypeOf(e) === null ? Object.assign(Object.create(null), e) : { ...e };
}
function Rc(e) {
	try {
		return JSON.stringify(e)?.length ?? 0;
	} catch {
		return 0;
	}
}
function zc(e, t) {
	if (typeof e != `string` || e.length === 0 || e.length > 256) throw Error(`Invalid ${t}`);
	return e;
}
function Bc(e) {
	if (ArrayBuffer.isView(e)) return !0;
	switch (Object.prototype.toString.call(e)) {
		case `[object Date]`: return Vc(() => Date.prototype.getTime.call(e));
		case `[object Map]`: return Vc(() => Map.prototype.has.call(e, void 0));
		case `[object Set]`: return Vc(() => Set.prototype.has.call(e, void 0));
		case `[object ArrayBuffer]`: return Vc(() => Reflect.apply(Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, `byteLength`)?.get, e, []));
		default: return !1;
	}
}
function Vc(e) {
	try {
		return e(), !0;
	} catch {
		return !1;
	}
}
function Hc(e, t, n) {
	let r = Object.prototype.toString.call(e);
	if (r !== `[object Map]` && r !== `[object Set]` || (n.get(e) ?? -1) >= t) return !0;
	if (t > 256) return !1;
	let i = !0, a = (e) => {
		i && (typeof e != `object` || !e ? (typeof e == `function` || typeof e == `symbol`) && (i = !1) : Uc.has(e) || (Bc(e) ? Hc(e, t + 1, n) || (i = !1) : Wc(e, t + 1, n) || (i = !1)));
	};
	return r === `[object Map]` ? Map.prototype.forEach.call(e, (e, t) => {
		a(t), a(e);
	}) : Set.prototype.forEach.call(e, (e) => a(e)), i && n.set(e, t), i;
}
const Uc = e(`@workflow/core//frozen-state`, 1, () => /* @__PURE__ */ new WeakSet());
function Wc(e, t = 0, n) {
	if (typeof e != `object` || !e) return !1;
	if (Uc.has(e)) return !0;
	if (t > 256 || !Object.isFrozen(e) || !Array.isArray(e) && !K(e)) return !1;
	n ??= /* @__PURE__ */ new Map();
	for (let t of Object.keys(e)) {
		let n = Object.getOwnPropertyDescriptor(e, t);
		if (n === void 0 || !(`value` in n)) return !1;
	}
	let r = Array.isArray(e) ? e : Object.keys(e).map((t) => e[t]);
	for (let e of r) if (typeof e != `object` || !e) {
		if (typeof e == `function` || typeof e == `symbol`) return !1;
	} else if (!Uc.has(e)) {
		if (Bc(e)) {
			if (!Hc(e, t + 1, n)) return !1;
		} else if (!Wc(e, t + 1, n)) return !1;
	}
	return Uc.add(e), !0;
}
function Gc(e) {
	let t = [], n = Object.prototype.toString.call(e);
	if (n === `[object Map]` || n === `[object Set]`) try {
		return n === `[object Map]` ? Map.prototype.forEach.call(e, (e, n) => {
			t.push(n, e);
		}) : Set.prototype.forEach.call(e, (e) => {
			t.push(e);
		}), t;
	} catch {}
	for (let n of Object.keys(e)) t.push(e[n]);
	return t;
}
function Kc() {
	return globalThis.crypto.randomUUID();
}
var J = class e {
	versions = /* @__PURE__ */ new Map();
	versionOf = /* @__PURE__ */ new WeakMap();
	owners = /* @__PURE__ */ new WeakMap();
	recentInputs = [];
	order = /* @__PURE__ */ new Map();
	latestOfLog = /* @__PURE__ */ new Map();
	reading;
	inside = /* @__PURE__ */ new WeakSet();
	standalone = !1;
	writesSourceRefs = !0;
	writesRecords = !0;
	forStep() {
		let t = new e();
		return t.parent = this, t.registrations = this.registrations, t.sources = this.sources, t.strings = this.strings, t.recentInputs = [...this.recentInputs], t.standalone = this.standalone, t.writesSourceRefs = this.writesSourceRefs, t.writesRecords = this.writesRecords, Object.assign(t.stats, this.stats), t;
	}
	version(e) {
		return this.versions.get(e) ?? this.parent?.version(e);
	}
	versionOfValue(e) {
		return this.versionOf.get(e) ?? this.parent?.versionOfValue(e);
	}
	ownerOf(e) {
		return this.owners.get(e) ?? this.parent?.ownerOf(e);
	}
	rank(e) {
		return this.order.get(e) ?? this.parent?.rank(e) ?? 0;
	}
	latestVersionOf(e) {
		let t = this.latestOfLog.get(e);
		return (t === void 0 ? void 0 : this.versions.get(t)) ?? this.parent?.latestVersionOf(e);
	}
	static standalone() {
		let t = new e();
		return t.standalone = !0, t;
	}
	sources = /* @__PURE__ */ new Map();
	strings = /* @__PURE__ */ new Map();
	parent;
	registrations = { count: 0 };
	stats = {
		refs: 0,
		patches: 0,
		full: 0,
		sourceRefs: 0,
		recoveryFetches: 0,
		recoveryBytes: 0,
		recoveryMs: 0,
		collectedReplayContexts: 0
	};
	readFlattened(e, t) {
		let n = this.reading;
		this.reading = Array.isArray(e) ? new _c(e, wc) : void 0;
		try {
			return t();
		} finally {
			this.reading = n;
		}
	}
	beginWrite() {
		this.inside = /* @__PURE__ */ new WeakSet();
	}
	reduce = (e) => this.reduceValue(e, !0);
	reduceInput = (e) => this.reduceValue(e, !1);
	reduceValue(e, t) {
		return typeof e != `object` || !e ? !1 : this.inside.has(e) ? (this.markInside(e), !1) : this.standalone || !this.writesRecords || !qc() || !Wc(e) ? !1 : this.reduceTracked(e, t);
	}
	markInside(e) {
		if (Bc(e)) return;
		let t = Array.isArray(e) ? e : Object.keys(e).map((t) => e[t]);
		for (let e of t) typeof e == `object` && e && !this.isKnown(e) && this.inside.add(e);
	}
	isKnown(e) {
		let t = this.versionOfValue(e);
		return t !== void 0 && this.version(t) !== void 0;
	}
	markOps(e) {
		for (let t of e) {
			let e = t.op === `set` ? [t.value] : t.op === `append` ? t.items : [];
			for (let t of e) typeof t == `object` && t && !this.isKnown(t) && this.inside.add(t);
		}
	}
	findBase(e) {
		let t = /* @__PURE__ */ new Map(), n = [e];
		for (; n.length > 0;) {
			let r = n.pop();
			if (typeof r != `object` || !r || r !== e && this.versionOfValue(r) !== void 0) continue;
			let i = r === e ? void 0 : this.ownerOf(r);
			if (i !== void 0) t.set(i, (t.get(i) ?? 0) + 1);
			else if (!Bc(r)) {
				if (Array.isArray(r)) for (let e of r) n.push(e);
				else for (let e of Object.keys(r)) n.push(r[e]);
			}
		}
		if (t.size === 0) return this.closestInput(e);
		let r;
		for (let [e, n] of t) {
			if (this.version(e) === void 0) continue;
			let i = r === void 0 ? -1 : t.get(r);
			(n > i || n === i && this.rank(e) > this.rank(r)) && (r = e);
		}
		return r;
	}
	closestInput(e) {
		let t, n = 1 / 0;
		for (let r of this.recentInputs) {
			let i = this.version(r);
			if (i === void 0) continue;
			let a = sc(i.value, e);
			if (a.some((e) => e.op === `set` && e.path.length === 0)) continue;
			let o = dc(a);
			o < n && (t = r, n = o);
		}
		return t;
	}
	register(e, t) {
		this.versions.set(e, t), this.order.set(e, ++this.registrations.count), this.latestOfLog.set(t.logId, e);
		let { value: n } = t;
		if (typeof n != `object` || !n) return;
		this.versionOf.set(n, e);
		let r = [n];
		for (; r.length > 0;) {
			let t = r.pop();
			if (typeof t != `object` || !t) continue;
			let n = this.ownerOf(t) !== void 0;
			if (this.owners.set(t, e), !(n || Bc(t))) {
				if (Array.isArray(t)) for (let e of t) r.push(e);
				else for (let e of Object.keys(t)) r.push(t[e]);
			}
		}
	}
	shareWithPrevious(e, t, n) {
		let r = this.latestVersionOf(e)?.value;
		if (typeof r != `object` || !r || typeof n != `object` || !n) return n;
		let i = this.reading?.pinned(e, t, n);
		return i === void 0 ? n : lc(r, n, i);
	}
	reduceSourceRef = (e) => e instanceof jc && [e.id, e.path];
	reviveSourceRef = ([e, t]) => new jc(zc(e, `state source id`), t);
	revive = (e) => this.reviveRecord(e, !0);
	reviveInput = (e) => this.reviveRecord(e, !1);
	reviveRecord(e, t) {
		switch (e.kind) {
			case `source`: return this.reviveSource(e);
			case `ref`:
			case `patch`:
			case `full`: return this.reviveTracked(e, t);
			default: throw Error(`Unknown workflow state record`);
		}
	}
	reduceTracked(e, t) {
		let n = this.versionOfValue(e), r = n === void 0 ? void 0 : this.version(n);
		if (n !== void 0 && r !== void 0) return this.stats.refs++, {
			kind: `ref`,
			logId: r.logId,
			version: n
		};
		let i = this.findBase(e), a = i === void 0 ? void 0 : this.version(i);
		if (i !== void 0 && a !== void 0) {
			let n = sc(a.value, e);
			if (n.length === 0) return t && this.versionOf.set(e, i), this.stats.refs++, {
				kind: `ref`,
				logId: a.logId,
				version: i
			};
			let r = a.bytesSinceFull + dc(n), o = a.recordsSinceFull + 1, s = this.snapshotRule(e, r, a.measured), { measured: c } = s, l = s.snapshot || o >= 1e3, u = n.some((e) => e.op === `set` && e.path.length === 0);
			if (!l && !u) {
				let s = Kc();
				return t && this.register(s, {
					logId: a.logId,
					value: e,
					bytesSinceFull: r,
					recordsSinceFull: o,
					measured: c
				}), this.stats.patches++, this.markOps(n), {
					kind: `patch`,
					logId: a.logId,
					base: i,
					version: s,
					ops: this.withSourceRefs(n)
				};
			}
			return this.writeFull(e, a.logId, t, c);
		}
		return this.writeFull(e, Kc(), t, void 0);
	}
	writeFull(e, t, n, r) {
		let i = Kc();
		return n && this.register(i, {
			logId: t,
			value: e,
			bytesSinceFull: 0,
			recordsSinceFull: 0,
			measured: r && {
				bytes: r.bytes,
				at: 0
			}
		}), this.stats.full++, this.markInside(e), {
			kind: `full`,
			logId: t,
			version: i,
			value: Lc(e)
		};
	}
	snapshotRule(e, t, n) {
		if (t <= 65536) return {
			snapshot: !1,
			measured: n
		};
		if (n !== void 0 && t >= n.at) {
			let e = n.bytes - (t - n.at);
			if (2 * t <= e) return {
				snapshot: !1,
				measured: n
			};
		}
		let r = Rc(e);
		return {
			snapshot: 2 * t > r,
			measured: {
				bytes: r,
				at: t
			}
		};
	}
	reviveTracked(e, t) {
		let n = zc(e.logId, `workflow state log`), r = zc(e.version, `workflow state version`), i = this.version(r);
		if (e.kind === `ref`) {
			if (i?.logId !== n) throw new Ec(`Missing workflow state version ${n}:${r}`);
			return t || (this.recentInputs = [r, ...this.recentInputs.filter((e) => e !== r)].slice(0, 4)), i.value;
		}
		if (i !== void 0) return i.value;
		let a, o, s = 0, c = 0, l;
		if (e.kind === `full`) o = e.value, this.assertKnownTypes(o), l = this.placeholders.size > 0 && this.holdsPlaceholder(o), a = l ? o : this.shareWithPrevious(n, r, o);
		else {
			let t = typeof e.base == `string` ? this.version(e.base) : void 0;
			if (t?.logId !== n) throw new Ec(`Missing workflow state base ${n}:${String(e.base)}`);
			if (!Array.isArray(e.ops)) throw Error(`Invalid workflow state change`);
			let r = this.resolveSourceRefs(e.ops);
			this.assertKnownTypes(r), o = r, a = gc(t.value, r), s = t.bytesSinceFull + dc(r), c = t.recordsSinceFull + 1, l = this.placeholders.size > 0 && this.holdsPlaceholder(o);
		}
		return l || (Ic(a), t && this.register(r, {
			logId: n,
			value: a,
			bytesSinceFull: s,
			recordsSinceFull: c
		})), a;
	}
	addSource(e, t) {
		if (zc(e, `state source id`), this.sources.has(e)) return;
		let n = [], r = /* @__PURE__ */ new Map(), i = Ac(e), a = (t, o) => {
			if (n.length > 64) return;
			if (typeof t == `string`) return t.length < 128 ? void 0 : (i + o < t.length && this.strings.size < 1e4 && !this.strings.has(t) && this.strings.set(t, {
				id: e,
				path: n.slice()
			}), t);
			if (typeof t != `object` || !t) return;
			let s = n.length, c = r.get(t);
			if (c?.has(s)) return c.get(s);
			c === void 0 && (c = /* @__PURE__ */ new Map(), r.set(t, c));
			let l, u = (e, t) => {
				n.push(e);
				let r = a(t, o + 1 + (typeof e == `number` ? String(e).length : Ac(e)));
				n.pop(), r !== void 0 && (l ??= /* @__PURE__ */ new Map(), l.set(e, r));
			};
			if (Array.isArray(t)) for (let e = 0; e < t.length; e++) u(e, t[e]);
			else if (K(t)) for (let e of Object.keys(t)) u(e, t[e]);
			return c.set(s, l), l;
		};
		this.sources.set(e, a(t, 2) ?? Oc);
	}
	reviveSource(e) {
		let t = zc(e.id, `state source id`);
		return this.addSource(t, e.value), e.value;
	}
	withSourceRefs(e) {
		if (!this.writesSourceRefs || this.strings.size === 0) return [...e];
		let t = (e) => {
			if (typeof e == `string`) {
				let t = e.length >= 128 ? this.strings.get(e) : void 0;
				return t === void 0 ? e : (this.stats.sourceRefs++, new jc(t.id, t.path));
			}
			if (Array.isArray(e)) return e.map(t);
			if (K(e)) {
				let n = Object.getPrototypeOf(e) === null ? Object.create(null) : {};
				for (let r of Object.keys(e)) n[r] = t(e[r]);
				return n;
			}
			return e;
		};
		return e.map(t);
	}
	resolveSourceRefs(e) {
		if (e instanceof jc) {
			let t = this.sources.get(e.id);
			if (t === void 0) throw new Ec(`Missing workflow state source ${e.id}`);
			let n = kc(t, e.path);
			if (n === void 0) throw new Ec(`Missing workflow state source field`);
			return n;
		}
		if (Array.isArray(e)) return e.map((e) => this.resolveSourceRefs(e));
		if (e?.[Mc] === !0) return e;
		if (K(e)) {
			let t = Object.getPrototypeOf(e) === null ? Object.create(null) : {};
			for (let n of Object.keys(e)) t[n] = this.resolveSourceRefs(e[n]);
			return t;
		}
		return e;
	}
	allowPlaceholders = !1;
	placeholders = /* @__PURE__ */ new Set();
	placeholderFor(e) {
		if (e.kind === `source` || e.kind === `full`) return e.value;
		let t = `<state ${String(e.version)}>`;
		return this.placeholders.add(t), t;
	}
	holdsPlaceholder(e) {
		let t = /* @__PURE__ */ new Map(), n = 1e5, r = (e, i) => {
			if (typeof e == `string`) return this.placeholders.has(e);
			if (i > 256 || typeof e != `object` || !e || (t.get(e) ?? 1 / 0) <= i) return !1;
			if (t.set(e, i), --n < 0) return !0;
			for (let t of Gc(e)) if (r(t, i + 1)) return !0;
			return !1;
		};
		return r(e, 0);
	}
	assertKnownTypes(e) {
		if (this.allowPlaceholders) return;
		let t = /* @__PURE__ */ new Map(), n = (e, r) => {
			if (r > 256 || typeof e != `object` || !e || (t.get(e) ?? 1 / 0) <= r) return;
			if (t.set(e, r), e[Mc] === !0) throw Error(`Workflow state holds a value that cannot be recovered without running workflow code`);
			let i = Object.prototype.toString.call(e);
			if (i === `[object Map]`) Map.prototype.forEach.call(e, (e, t) => {
				n(t, r + 1), n(e, r + 1);
			});
			else if (i === `[object Set]`) Set.prototype.forEach.call(e, (e) => n(e, r + 1));
			else for (let t of Object.keys(e)) n(e[t], r + 1);
		};
		n(e, 0);
	}
	ingest(e, t = {}, n) {
		let r = new TextDecoder().decode(e);
		if (n === void 0 && !r.includes(`StateRefV1`)) return;
		let i = () => ({ [Mc]: !0 }), a = (e) => typeof e == `string` ? e === `StateRefV1` ? this.revive : e === `StateSrcV1` ? this.reviveSourceRef : Object.hasOwn(t, e) ? t[e] : Object.hasOwn(Fc, e) ? Fc[e] : Nc.has(e) ? void 0 : i : void 0, o = new Proxy({}, {
			get: (e, t) => a(t),
			has: (e, t) => a(t) !== void 0,
			getOwnPropertyDescriptor: (e, t) => {
				let n = a(t);
				return n === void 0 ? void 0 : {
					value: n,
					enumerable: !0,
					configurable: !0
				};
			}
		}), s = JSON.parse(r), c = this.readFlattened(s, () => mt(s, o));
		n !== void 0 && this.addSource(n, c);
	}
	needsRecovery(t) {
		if (!new TextDecoder().decode(t).includes(`StateRefV1`)) return !1;
		let n = new e();
		for (let [e, t] of this.versions) n.versions.set(e, t);
		for (let [e, t] of this.sources) n.sources.set(e, t);
		try {
			return n.ingest(t), !1;
		} catch {
			return !0;
		}
	}
};
function qc() {
	return process.env.WORKFLOW_VM !== `quickjs`;
}
const Y = e(`@workflow/core//state-ref-contexts`, 1, () => ({
	globals: /* @__PURE__ */ new WeakMap(),
	data: /* @__PURE__ */ new WeakMap()
}));
function Jc() {
	return Y.replayInputs ??= /* @__PURE__ */ new WeakMap(), Y.replayInputs;
}
function Yc(e, t) {
	Y.globals.set(e, t);
}
function Xc(e) {
	return Y.globals.get(e);
}
function Zc(e, t, n) {
	t !== void 0 && Y.globals.get(e)?.addSource(t, n);
}
function Qc(e, t) {
	typeof e == `object` && e && t && Y.data.set(e, t);
}
function $c(e, t) {
	typeof e == `object` && e && t && Jc().set(e, new WeakRef(t));
}
function el(e) {
	if (typeof e != `object` || !e) return !1;
	let t = Y.replayInputs?.get(e);
	return t !== void 0 && t.deref() === void 0;
}
function tl(e) {
	if (typeof e == `object` && e) return Y.data.get(e) ?? Y.replayInputs?.get(e)?.deref();
}
function nl(e) {
	if (e === void 0) return {};
	let { recoveryFetches: t, recoveryBytes: n, recoveryMs: r, collectedReplayContexts: i } = e.stats;
	return {
		"workflow.state_refs.recovery_fetches": t,
		"workflow.state_refs.recovery_bytes": n,
		"workflow.state_refs.recovery_ms": r,
		"workflow.state_refs.collected_replay_contexts": i
	};
}
function rl(e) {
	if (e === void 0) return;
	let { refs: t, patches: n, full: r, sourceRefs: i } = e.stats;
	return {
		refs: t,
		patches: n,
		full: r,
		sourceRefs: i
	};
}
function il(e, t) {
	let n = rl(e);
	return n === void 0 || t === void 0 ? {} : {
		"workflow.state_refs.refs": n.refs - t.refs,
		"workflow.state_refs.patches": n.patches - t.patches,
		"workflow.state_refs.full": n.full - t.full,
		"workflow.state_refs.source_refs": n.sourceRefs - t.sourceRefs
	};
}
const al = new TextEncoder();
const ol = new TextDecoder();
const sl = 1e5;
const cl = { operations: { createSparseArray(e) {
	if (e > sl) throw RangeError(`Sparse array length ${e} exceeds the maximum of ${sl}`);
	return dt.createSparseArray(e);
} } };
function ll(e, t = globalThis, n) {
	let r;
	switch (e) {
		case `workflow`:
			r = {
				...qs(),
				...rc(),
				...tc(t)
			};
			break;
		case `step`:
			r = {
				...qs(),
				...tc(t)
			};
			break;
		case `client`: r = {
			...qs(),
			...tc(t)
		};
	}
	return n ? {
		...r,
		...n
	} : r;
}
function ul(e, t = globalThis, n) {
	let r;
	switch (e) {
		case `workflow`:
			r = {
				...Js(t),
				...ic(t),
				...nc(t)
			};
			break;
		case `step`:
			r = {
				...Js(t),
				...nc(t)
			};
			break;
		case `client`: r = {
			...Js(t),
			...nc(t),
			StepFunction: () => {
				throw Error(`Step functions cannot be deserialized in client context.`);
			}
		};
	}
	return n ? {
		...r,
		...n
	} : r;
}
function dl(e) {
	return e?.stateContext ?? Xc(e?.global ?? globalThis) ?? J.standalone();
}
const X = {
	formatPrefix: M.DEVALUE_V1,
	serialize(e, t, n) {
		let r = ll(t, n?.global, n?.extraReducers), i = dl(n);
		i.beginWrite(), r[wc] = n?.stateInput ? i.reduceInput : i.reduce, r[Tc] = i.reduceSourceRef;
		let a = Wo(n?.guestCodeStats, () => w(e, r, { operations: {
			...Is,
			identify: Gs
		} }));
		return al.encode(a);
	},
	deserialize(e, t, n) {
		let r = ul(t, n?.global, n?.extraRevivers), i = ol.decode(e);
		if (n?.extraRevivers?.StateRefV1) return pt(i, r, cl);
		let a = dl(n);
		r[wc] = n?.stateInput ? a.reviveInput : a.revive, r[Tc] = a.reviveSourceRef;
		let o = JSON.parse(i);
		return a.readFlattened(o, () => mt(o, r, cl));
	},
	deserializeLegacy(e, t, n) {
		return mt(e, ul(t, n?.global, n?.extraRevivers), cl);
	}
};
function fl() {
	try {
		return typeof process < `u` && process.env?.WORKFLOW_DISABLE_COMPRESSION === `1`;
	} catch {
		return !1;
	}
}
function pl() {
	try {
		let e = process.env?.WORKFLOW_COMPRESSION_CODEC;
		return e === `gzip` || e === `zstd` ? e : void 0;
	} catch {
		return;
	}
}
function ml() {
	try {
		return globalThis.process?.getBuiltinModule?.(`node:zlib`);
	} catch {
		return;
	}
}
function hl() {
	let e = ml();
	return typeof e?.zstdCompressSync == `function` && typeof e?.zstdDecompressSync == `function`;
}
function gl() {
	return typeof CompressionStream == `function` && typeof DecompressionStream == `function`;
}
async function _l(e, t, n) {
	let r = t.writable.getWriter(), i = r.write(e).then(() => r.close());
	i.catch(() => {});
	let a = [], o = 0, s = t.readable.getReader();
	for (;;) {
		let { done: e, value: t } = await s.read();
		if (e) break;
		if (a.push(t), o += t.length, n !== void 0 && o > n) throw await s.cancel().catch(() => {}), new bl(n);
	}
	await i;
	let c = new Uint8Array(o), l = 0;
	for (let e of a) c.set(e, l), l += e.length;
	return c;
}
async function vl(e) {
	return _l(e, new CompressionStream(`gzip`));
}
async function yl(e, t) {
	return _l(e, new DecompressionStream(`gzip`), t);
}
var bl = class extends Error {
	maxOutputBytes;
	constructor(e) {
		super(`Decompressed payload exceeds ${e} bytes`), this.maxOutputBytes = e, this.name = `DecompressedSizeLimitError`;
	}
};
function xl(e) {
	let t = e?.constants?.ZSTD_c_compressionLevel;
	return t === void 0 ? void 0 : { params: { [t]: 3 } };
}
function Sl(e) {
	let t = ml();
	return new Uint8Array(t.zstdCompressSync(e, xl(t)));
}
function Cl(e) {
	let t = ml();
	return typeof t?.zstdCompress == `function` ? new Promise((n, r) => {
		t.zstdCompress(e, xl(t), (e, t) => {
			e ? r(e) : n(new Uint8Array(t));
		});
	}) : Promise.resolve(Sl(e));
}
function wl(e, t) {
	let n = ml();
	if (!n?.zstdDecompressSync) throw Error(`Compressed (zstd) workflow data encountered but node:zlib zstd support is not available in this runtime (requires Node.js 22.15+). In the browser, register a zstd decoder via registerZstdDecoder (serialization-format.ts).`);
	if (t === void 0) return new Uint8Array(n.zstdDecompressSync(e));
	try {
		return new Uint8Array(n.zstdDecompressSync(e, { maxOutputLength: t }));
	} catch (e) {
		throw e?.code === `ERR_BUFFER_TOO_LARGE` ? new bl(t) : e;
	}
}
function Tl(e, t, n, r) {
	e && (e.recorded = !0, e.compressed = t !== `none`, e.codec = t, e.uncompressedBytes = n, e.storedBytes = r);
}
function El(e) {
	let t = pl();
	return e === `gzip` || t === `gzip` ? gl() ? `gzip` : `none` : hl() ? `zstd` : gl() ? `gzip` : `none`;
}
async function Dl(e, t, n, r) {
	if (!(e instanceof Uint8Array)) return e;
	if (!t || e.length < 1024 || fl()) return Tl(n, `none`, e.length, e.length), e;
	let i = El(t);
	if (i === `none`) return Tl(n, `none`, e.length, e.length), e;
	let a = i === `zstd` ? r?.preferAsync && e.length >= 262144 ? await Cl(e) : Sl(e) : await vl(e), o = i === `zstd` ? M.ZSTD : M.GZIP, s = 4 + a.length;
	return s >= e.length * .95 ? (Tl(n, `none`, e.length, e.length), e) : (Tl(n, i, e.length, s), N(o, a));
}
async function Ol(e, t, n) {
	if (!(e instanceof Uint8Array)) return e;
	let r = P(e);
	if (r === M.ZSTD) {
		let { payload: r } = F(e), i = wl(r, n?.maxOutputBytes);
		return Tl(t, `zstd`, i.length, e.length), i;
	}
	if (r === M.GZIP) {
		if (!gl()) throw Error(`Compressed (gzip) workflow data encountered but DecompressionStream is not available in this runtime. Node.js 18+, browsers, and edge runtimes all support it.`);
		let { payload: r } = F(e), i = await yl(r, n?.maxOutputBytes);
		return Tl(t, `gzip`, i.length, e.length), i;
	}
	return Tl(t, `none`, e.length, e.length), e;
}
const kl = Symbol.for(`workflow.serialization.sealTarget`);
const Al = Symbol.for(`workflow.serialization.runKeys`);
function jl(e, t) {
	return {
		[kl]: !0,
		recipientPublicKey: e,
		aad: t
	};
}
function Ml(e, t, n) {
	return {
		[Al]: !0,
		aes: e,
		keyPair: t,
		aad: n
	};
}
async function Nl(e) {
	let [t, n] = await Promise.all([Ct(e), lo(e)]);
	return Ml(t, n);
}
function Pl(e) {
	return typeof e == `object` && !!e && e[kl] === !0;
}
function Fl(e) {
	return typeof e == `object` && !!e && e[Al] === !0;
}
function Il(e) {
	if (e) {
		if (Fl(e)) return e.aes;
		if (!Pl(e)) return e;
	}
}
async function Ll(e) {
	return typeof e == `function` ? e() : e;
}
async function Rl(e, t) {
	if (!t || !(e instanceof Uint8Array)) return e;
	if (Pl(t)) {
		let n = await xo(t.recipientPublicKey, e, t.aad);
		return N(M.SEALED, n);
	}
	let n = await wt(Fl(t) ? t.aes : t, e);
	return N(M.ENCRYPTED, n);
}
async function zl(e, t) {
	if (!Fl(t)) throw new k$2(`Sealed data encountered but no run keypair is available. Opening a sealed payload requires the run's own encryption key material; a symmetric key or a seal-only target cannot decrypt it.`, { context: {
		operation: `decrypt`,
		byteLength: e.byteLength,
		formatPrefix: `encp`
	} });
	let { payload: n } = F(e);
	try {
		return await So(t.keyPair, n, t.aad);
	} catch (e) {
		throw k$2.is(e) && e.context && (e.context.formatPrefix = M.SEALED), e;
	}
}
async function Bl(e, t) {
	if (!(e instanceof Uint8Array)) return e;
	let n = P(e);
	if (n === M.SEALED) return zl(e, t);
	if (n !== M.ENCRYPTED) return e;
	let r = Il(t);
	if (!r) throw new k$2(`Encrypted data encountered but no encryption key is available. Encryption is not configured or no key was provided for this run.`, { context: {
		operation: `decrypt`,
		byteLength: e.byteLength,
		formatPrefix: `encr`
	} });
	let { payload: i } = F(e);
	try {
		return await Tt(r, i);
	} catch (e) {
		throw k$2.is(e) && e.context && (e.context.formatPrefix = n), e;
	}
}
function Vl(e) {
	if (k$2.is(e)) throw e;
}
function Z(e, t) {
	let n = e.includes(`return value`) ? `returning` : `passing`, r = `Failed to serialize ${e}`;
	t instanceof De && t.path && (r += ` at path "${t.path}"`);
	let i = `Ensure you're ${n} workflow serializable types. Check the serialization docs to see what's serializable: https://workflow-sdk.dev/docs/foundations/serialization`;
	return t instanceof De && t.value !== void 0 && Xa.error(`Serialization failed`, {
		context: e,
		problematicValue: t.value
	}), {
		message: r,
		hint: i
	};
}
async function Hl(e, t, n) {
	try {
		let r = X.serialize(e, `client`, n);
		return Rl(await Dl(N(M.DEVALUE_V1, r), n?.compression ?? !1, n?.compressionStats, { preferAsync: !0 }), t);
	} catch (e) {
		Vl(e);
		let { message: t, hint: n } = Z(`client value`, e);
		throw new se(t, {
			hint: n,
			cause: e
		});
	}
}
async function Ul(e, t, n) {
	let r = await Ol(await Bl(e, t), n?.compressionStats);
	if (!(r instanceof Uint8Array)) {
		if (X.deserializeLegacy) return X.deserializeLegacy(r, `client`, n);
		throw Error(`Cannot deserialize non-binary data without legacy support`);
	}
	let { format: i, payload: a } = F(r);
	if (i === M.DEVALUE_V1) return X.deserialize(a, `client`, n);
	throw Error(`Unsupported serialization format: ${i}`);
}
var Wl = class extends Error {
	name = `WorkflowStateRecoveryError`;
	static is(e) {
		return e instanceof Error && e.name === `WorkflowStateRecoveryError`;
	}
};
function Gl(e) {
	return new W$2(`Cannot rebuild the frozen state in this step's input: ${e}`);
}
async function Kl(e, t) {
	try {
		return await t();
	} catch (t) {
		throw Object.assign(new Wl(`Could not read the run's ${e} to rebuild frozen state: ${t instanceof Error ? t.message : String(t)}`), { cause: t });
	}
}
async function ql(e, t, n) {
	if (!(n instanceof Uint8Array) || P(n) !== `devl`) return;
	let r = Date.now(), i = await io(), a = new J();
	a.writesSourceRefs = !1;
	let { prepareReplayPayload: o } = await import("./_17.mjs"), s = async (e, n) => {
		if (e === void 0) return;
		let r = (await o(e, t)).data;
		if (!(r instanceof Uint8Array) || P(r) !== `devl`) return;
		let i = F(r).payload;
		if (n !== void 0 || new TextDecoder().decode(i).includes(`StateRefV1`)) {
			if (a.stats.recoveryBytes += r.byteLength, a.stats.recoveryBytes > 268435456) throw Gl(`the run log is larger than the 256 MiB recovery limit`);
			a.ingest(i, nc(globalThis), n);
		}
	};
	await s((await Kl(`input`, () => i.runs.get(e, { resolveData: `all` }))).input, Dc(`run-input`));
	let c, l = /* @__PURE__ */ new Set();
	for (let t = 0; t < 1e3; t++) {
		let t = await Kl(`events`, () => i.events.list({
			runId: e,
			resolveData: `skip-step-inputs`,
			pagination: {
				cursor: c,
				sortOrder: `asc`,
				limit: 1e3
			}
		}));
		a.stats.recoveryFetches++;
		for (let e of t.data) e.eventType === `hook_received` ? await s(e.eventData?.payload, Dc(e)) : e.eventType === `step_completed` && await s(e.eventData?.result);
		if (!t.hasMore) return a.stats.recoveryMs = Date.now() - r, Xa.debug(`Rebuilt frozen state from the run log`, {
			workflowRunId: e,
			pages: a.stats.recoveryFetches,
			bytes: a.stats.recoveryBytes,
			durationMs: a.stats.recoveryMs
		}), a;
		if (!t.cursor || l.has(t.cursor)) throw new Wl(`The run log cursor did not advance while rebuilding frozen state`);
		l.add(t.cursor), c = t.cursor;
	}
	throw Gl(`the run log has more than 1000 pages`);
}
async function Jl(e, t, n) {
	try {
		let r = X.serialize(e, `step`, n);
		return Rl(await Dl(N(M.DEVALUE_V1, r), n?.compression ?? !1, n?.compressionStats), t);
	} catch (e) {
		Vl(e);
		let { message: t, hint: n } = Z(`step value`, e);
		throw new se(t, {
			hint: n,
			cause: e
		});
	}
}
async function Yl(e, t, n) {
	let r = await Ol(await Bl(e, t), n?.compressionStats);
	if (n?.recoverStateContext && !n.stateContext && r instanceof Uint8Array && P(r) === M.DEVALUE_V1 && new J().needsRecovery(F(r).payload) && (n.stateContext = await n.recoverStateContext(r)), !(r instanceof Uint8Array)) {
		if (X.deserializeLegacy) return X.deserializeLegacy(r, `step`, n);
		throw Error(`Cannot deserialize non-binary data without legacy support`);
	}
	let { format: i, payload: a } = F(r);
	if (i === M.DEVALUE_V1) try {
		return X.deserialize(a, `step`, n);
	} catch (e) {
		throw e instanceof Ec ? Object.assign(new W$2(`Cannot read the frozen state in this step's input: ${e.message}`), { cause: e }) : e;
	}
	throw Error(`Unsupported serialization format: ${i}`);
}
function Zl(e, t) {
	if (!(e instanceof Uint8Array)) {
		if (X.deserializeLegacy) return X.deserializeLegacy(e, `workflow`, t);
		throw Error(`Cannot deserialize non-binary data without legacy support`);
	}
	let { format: n, payload: r } = F(e);
	if (n === M.DEVALUE_V1) return X.deserialize(r, `workflow`, t);
	throw Error(`Unsupported serialization format: ${n}`);
}
const Ql = Symbol.for(`WORKFLOW_STEP_CONTEXT_STORAGE`);
const $l = (() => {
	let e = globalThis;
	return e[Ql] ??= new AsyncLocalStorage(), e[Ql];
})();
function eu(e, t, n) {
	if (e === 0 && t === 0 && n === 0) return null;
	let r = [];
	e > 0 && r.push(`${e} ${t$1(`step`, `steps`, e)}`), t > 0 && r.push(`${t} ${t$1(`hook`, `hooks`, t)}`), n > 0 && r.push(`${n} ${t$1(`timer`, `timers`, n)}`);
	let a = [];
	e > 0 && a.push(`steps are completed`), t > 0 && a.push(`hooks are received`), n > 0 && a.push(`timers have elapsed`);
	let o = a.join(` and `);
	return `${r.join(` and `)} to be enqueued\n  Workflow will suspend and resume when ${o}`;
}
function tu(e, t) {
	let n = `${e.replace(`wrun_`, `strm_`)}_user`;
	return t ? `${n}_${Buffer.from(t, `utf-8`).toString(`base64url`)}` : n;
}
function nu(e) {
	return `strm_${e}_system_abort`;
}
function ru(e) {
	if (!e.startsWith(`abrt_`)) throw Error(`Invalid abort hook token format: expected "abrt_" prefix, got "${e}"`);
	return nu(e.slice(5));
}
const iu = () => s$1(`WORKFLOW_DEFERRED_CHECK_DELAY_MS`, 100, {
	integer: !0,
	min: 10
});
const au = /* @__PURE__ */ new Set([
	`hook_received`,
	`hook_conflict`,
	`wait_completed`,
	`attr_set`,
	`run_cancelled`
]);
const ou = /* @__PURE__ */ new Set([`wait_completed`]);
function su(e, t) {
	return `${e}:${t}`;
}
const cu = /* @__PURE__ */ new Set([
	`run_completed`,
	`run_failed`,
	`run_cancelled`
]);
var Q;
(function(e) {
	e[e.Consumed = 0] = `Consumed`, e[e.NotConsumed = 1] = `NotConsumed`, e[e.Finished = 2] = `Finished`;
})(Q ||= {});
var lu = class {
	eventIndex;
	events;
	callbacks = [];
	registrations = [];
	unkeyed = [];
	keyed = /* @__PURE__ */ new Map();
	nextRegistrationSeq = 0;
	parked = [];
	resolved = /* @__PURE__ */ new Set();
	seenEventClasses = /* @__PURE__ */ new Map();
	closedEntities = /* @__PURE__ */ new Map();
	onConsumedEvent;
	onUnconsumedEvent;
	onDuplicateEvent;
	getPromiseQueue;
	isDeliveryIdle;
	eagerParkCorrelationId;
	startHookOpen = !1;
	pendingUnconsumedCheck = null;
	pendingUnconsumedTimeout = null;
	unconsumedCheckVersion = 0;
	lastConsumed;
	constructor(e, t) {
		this.events = [...e], this.eventIndex = 0, this.onConsumedEvent = t.onConsumedEvent, this.onUnconsumedEvent = t.onUnconsumedEvent, this.onDuplicateEvent = t.onDuplicateEvent, this.getPromiseQueue = t.getPromiseQueue, this.isDeliveryIdle = t.isDeliveryIdle, this.eagerParkCorrelationId = t.eagerParkCorrelationId;
	}
	startHookOpened() {
		this.startHookOpen = !0;
	}
	isStartHookEvent(e) {
		return this.eagerParkCorrelationId === void 0 || e.correlationId !== this.eagerParkCorrelationId ? !1 : e.eventType === `hook_received` || e.eventType === `hook_disposed` && e.eventData?.forceClaimedBy !== void 0;
	}
	oldestStrandable() {
		return this.eagerParkCorrelationId === void 0 ? this.parked[0]?.event : this.parked.find((e) => !this.isStartHookEvent(e.event))?.event;
	}
	get strandedEvent() {
		return this.oldestStrandable();
	}
	get parkedSummary() {
		if (this.eagerParkCorrelationId === void 0) {
			let e = this.parked[0]?.event;
			return e ? {
				count: this.parked.length,
				eventId: e.eventId,
				eventType: e.eventType
			} : void 0;
		}
		let e = 0, t;
		for (let { event: n } of this.parked) this.isStartHookEvent(n) ? e++ : t ??= n;
		if (t || e !== 0) return {
			count: this.parked.length - e,
			...t ? {
				eventId: t.eventId,
				eventType: t.eventType
			} : {},
			...e > 0 ? { unclaimedStartHook: e } : {}
		};
	}
	describe() {
		return {
			index: this.eventIndex,
			length: this.events.length,
			parked: this.parked.length,
			lastConsumedEventId: this.lastConsumed?.eventId
		};
	}
	append(e) {
		for (let t of e) this.events.push(t);
		process.nextTick(this.consume);
	}
	subscribe(e, t = {}) {
		this.register(e, t.correlationId);
	}
	subscribeFor(e, t) {
		this.register(t, e);
	}
	register(e, t) {
		let n = {
			fn: e,
			correlationId: t,
			seq: this.nextRegistrationSeq++
		};
		if (this.callbacks.push(e), this.registrations.push(n), n.correlationId === void 0) this.unkeyed.push(n);
		else {
			let e = this.keyed.get(n.correlationId);
			e ? e.push(n) : this.keyed.set(n.correlationId, [n]);
		}
		this.pendingUnconsumedCheck !== null && (this.unconsumedCheckVersion++, this.pendingUnconsumedCheck = null, this.pendingUnconsumedTimeout !== null && (clearTimeout(this.pendingUnconsumedTimeout), this.pendingUnconsumedTimeout = null)), process.nextTick(this.consume);
	}
	notifyConsumedEvent(e) {
		if (this.onConsumedEvent) try {
			this.onConsumedEvent(e);
		} catch (e) {
			j.error(`onConsumedEvent callback threw an error`, { error: e });
		}
	}
	consume = () => {
		for (;;) {
			this.drainParked();
			let e = this.events[this.eventIndex] ?? null;
			if (e !== null && w$1(e)) {
				this.skipSealedNoop(e);
				continue;
			}
			let t = this.offer(e);
			if (t && this.eventIndex++, e === null) {
				t || this.handleEndOfLog();
				return;
			}
			if (!t) {
				let t = this.firstEventTypeOfClass(e);
				if (t !== void 0) {
					this.skipDuplicateEvent(e, t);
					continue;
				}
				if (this.isStartHookEvent(e)) {
					this.parkStartHookEvent(e);
					continue;
				}
				this.scheduleUnconsumedCheck(e, !0);
				return;
			}
		}
	};
	offer(e) {
		let t = this.candidatesFor(e);
		for (let n = 0; n < t.length; n++) {
			let r = t[n], i = Q.NotConsumed;
			try {
				i = r.fn(e);
			} catch (e) {
				j.error(`EventConsumer callback threw an error`, { error: e });
			}
			if (i === Q.Consumed || i === Q.Finished) return e !== null && (e.correlationId && ou.has(e.eventType) && this.resolved.add(su(e.eventType, e.correlationId)), this.recordEventClass(e), this.lastConsumed = e, this.notifyConsumedEvent(e)), i === Q.Finished && this.unregister(r), !0;
		}
		return !1;
	}
	candidatesFor(e) {
		if (e === null || this.keyed.size === 0) return this.registrations;
		let t = e.correlationId === void 0 ? void 0 : this.keyed.get(e.correlationId);
		return uu(this.unkeyed, t ?? []);
	}
	unregister(e) {
		let t = this.registrations.indexOf(e);
		t !== -1 && (this.registrations.splice(t, 1), this.callbacks.splice(t, 1));
		let n = e.correlationId === void 0 ? this.unkeyed : this.keyed.get(e.correlationId);
		if (!n) return;
		let r = n.indexOf(e);
		r !== -1 && n.splice(r, 1), n.length === 0 && e.correlationId !== void 0 && this.keyed.delete(e.correlationId);
	}
	drainParked() {
		let e = this.parked.length > 0;
		for (; e;) {
			e = !1, this.dropParkedDuplicates();
			for (let t = 0; t < this.parked.length; t++) {
				let n = this.parked[t];
				if (!this.startHookOpen && this.isStartHookEvent(n.event)) continue;
				let r = this.eventIndex;
				this.eventIndex = n.index;
				let i;
				try {
					i = this.offer(n.event);
				} finally {
					this.eventIndex = r;
				}
				if (i) {
					this.parked.splice(t, 1), e = this.parked.length > 0;
					break;
				}
			}
		}
	}
	dropParkedDuplicates() {
		for (let e = this.parked.length - 1; e >= 0; e--) {
			let t = this.parked[e].event, n = this.firstEventTypeOfClass(t);
			if (n !== void 0) {
				this.parked.splice(e, 1), j.debug(`Releasing a parked event that repeats a class already in the log`, {
					eventId: t.eventId,
					eventType: t.eventType,
					firstEventType: n,
					correlationId: t.correlationId
				});
				try {
					this.onDuplicateEvent?.(t, n);
				} catch (e) {
					j.error(`onDuplicateEvent callback threw an error`, { error: e });
				}
			}
		}
	}
	park(e) {
		return !au.has(e.eventType) || e.correlationId && this.resolved.has(su(e.eventType, e.correlationId)) ? !1 : (this.parked.push({
			event: e,
			index: this.eventIndex
		}), this.eventIndex++, j.debug(`Parked an unclaimed event for later delivery`, {
			eventId: e.eventId,
			eventType: e.eventType,
			correlationId: e.correlationId,
			parked: this.parked.length
		}), !0);
	}
	parkStartHookEvent(e) {
		this.parked.push({
			event: e,
			index: this.eventIndex
		}), this.eventIndex++, j.debug(`Parked a start Hook delivery for later claim`, {
			eventId: e.eventId,
			eventType: e.eventType,
			correlationId: e.correlationId,
			parked: this.parked.length
		});
	}
	eventClassKey(e) {
		let t = Te$1(e);
		return t === void 0 ? void 0 : `${t.eventClass}:${t.entity}`;
	}
	recordEventClass(e) {
		let t = this.eventClassKey(e);
		t !== void 0 && !this.seenEventClasses.has(t) && this.seenEventClasses.set(t, e.eventType);
		let n = Te$1(e);
		n !== void 0 && n.entity !== `` && we$1.has(n.eventClass) && !this.closedEntities.has(n.entity) && this.closedEntities.set(n.entity, e.eventType);
	}
	firstEventTypeOfClass(e) {
		let t = this.eventClassKey(e), n = t === void 0 ? void 0 : this.seenEventClasses.get(t);
		return n === void 0 ? e.correlationId ? this.closedEntities.get(e.correlationId) : void 0 : n;
	}
	skipSealedNoop(e) {
		this.eventIndex++, j.debug(`Skipping sealed-log noop event`, { eventId: e.eventId });
	}
	skipDuplicateEvent(e, t) {
		this.eventIndex++, j.debug(`Skipping event that repeats a class already in the log`, {
			eventId: e.eventId,
			eventType: e.eventType,
			firstEventType: t,
			correlationId: e.correlationId
		});
		try {
			this.onDuplicateEvent?.(e, t);
		} catch (e) {
			j.error(`onDuplicateEvent callback threw an error`, { error: e });
		}
	}
	handleEndOfLog() {
		if (this.parked.length === 0) return;
		let e = this.oldestStrandable();
		if (!e) return;
		let t = this.events.at(-1);
		!t || !cu.has(t.eventType) ? j.debug(`Reached the end of the log still holding events`, {
			eventId: this.parked[0].event.eventId,
			eventType: this.parked[0].event.eventType,
			correlationId: this.parked[0].event.correlationId,
			parked: this.parked.length
		}) : this.scheduleUnconsumedCheck(e, !1);
	}
	scheduleUnconsumedCheck(e, t) {
		let n = ++this.unconsumedCheckVersion;
		this.pendingUnconsumedCheck = this.getPromiseQueue().then(() => new Promise((e) => setTimeout(e, 0))).then(() => this.getPromiseQueue()).then(() => {
			this.whenDeliveryIdle(n, () => {
				this.pendingUnconsumedTimeout = setTimeout(() => {
					this.pendingUnconsumedTimeout = null, this.unconsumedCheckVersion === n && (this.pendingUnconsumedCheck = null, this.resolveUnconsumedEvent(e, t));
				}, iu());
			});
		});
	}
	resolveUnconsumedEvent(e, t) {
		if (t) {
			if (this.events[this.eventIndex] !== e) return;
			if (this.park(e)) {
				this.consume();
				return;
			}
		}
		this.onUnconsumedEvent(e);
	}
	whenDeliveryIdle(e, t) {
		let n = () => {
			this.pendingUnconsumedTimeout = null, this.unconsumedCheckVersion === e && (this.isDeliveryIdle() ? t() : this.getPromiseQueue().then(() => {
				this.unconsumedCheckVersion === e && (this.pendingUnconsumedTimeout = setTimeout(n, 0));
			}));
		};
		n();
	}
};
function uu(e, t) {
	if (t.length === 0) return e;
	if (e.length === 0) return t;
	let n = [], r = 0, i = 0;
	for (; r < e.length && i < t.length;) n.push(e[r].seq < t[i].seq ? e[r++] : t[i++]);
	for (; r < e.length;) n.push(e[r++]);
	for (; i < t.length;) n.push(t[i++]);
	return n;
}
function du(e) {
	return `${e.eventId}:${e.correlationId ?? ``}`;
}
function fu(e) {
	if (e === null) return !0;
	let t = typeof e;
	return t !== `object` && t !== `function`;
}
var pu = class {
	preparer;
	stateContext = new J();
	preparedPayloads = /* @__PURE__ */ new Map();
	primitiveStepResults = /* @__PURE__ */ new Map();
	encryptionKey;
	nextUnscannedEventIndex = 0;
	constructor(e, t = yd) {
		this.preparer = t, this.encryptionKey = Promise.resolve(e);
	}
	prepareEvent(e) {
		this.prepareEventIfMissing(e)?.catch(() => {});
	}
	async prewarm(e, t) {
		let n = [], r = this.startPreparation(this.workflowInputKey(e.runId), e.input);
		r && n.push(r);
		for (let e = this.nextUnscannedEventIndex; e < t.length; e++) {
			let r = t[e], i = this.prepareEventIfMissing(r);
			i && n.push(i);
		}
		this.nextUnscannedEventIndex = t.length, await Promise.allSettled(n);
	}
	resetScan() {
		this.nextUnscannedEventIndex = 0;
	}
	prepareWorkflowInput(e) {
		return this.consumePreparation(this.workflowInputKey(e.runId), e.input);
	}
	prepareEventPayload(e, t, n) {
		return this.consumePreparation(this.eventPayloadKey(e, t), n);
	}
	async getStepResult(e, t) {
		if (this.primitiveStepResults.has(e)) return this.primitiveStepResults.get(e);
		let n = await t();
		return fu(n) && this.primitiveStepResults.set(e, n), n;
	}
	consumePreparation(e, t) {
		if (!(t instanceof Uint8Array)) return this.runPreparation(t);
		let n = this.ensurePreparation(e, t);
		return n.catch(() => {
			this.preparedPayloads.get(e) === n && this.preparedPayloads.delete(e);
		}), n;
	}
	ensurePreparation(e, t) {
		let n = this.preparedPayloads.get(e);
		if (n) return n;
		let r = this.runPreparation(t);
		return this.preparedPayloads.set(e, r), r;
	}
	async runPreparation(e) {
		return this.preparer(e, await this.encryptionKey);
	}
	prepareEventIfMissing(e) {
		let t, n;
		switch (e.eventType) {
			case `run_created`: return this.startPreparation(this.workflowInputKey(e.runId), e.eventData.input);
			case `run_started`: return this.startPreparation(this.workflowInputKey(e.runId), e.eventData?.input);
			case `step_completed`:
				t = `result`, n = e.eventData?.result;
				break;
			case `step_failed`:
				t = `error`, n = e.eventData?.error;
				break;
			case `hook_received`:
				t = `payload`, n = e.eventData?.payload;
				break;
			default: return;
		}
		return this.startPreparation(this.eventPayloadKey(du(e), t), n);
	}
	startPreparation(e, t) {
		if (t instanceof Uint8Array && !this.preparedPayloads.has(e)) return this.ensurePreparation(e, t);
	}
	workflowInputKey(e) {
		return `run:${e}:input`;
	}
	eventPayloadKey(e, t) {
		return `event:${e}:${t}`;
	}
};
function mu(e) {
	if (typeof e != `object` || !e) return;
	let { token: t, tokenRetentionUntil: n } = e;
	if (typeof t == `string` && t.length !== 0) {
		if (n instanceof Date || typeof n == `string` || typeof n == `number`) {
			let e = new Date(n);
			if (!Number.isNaN(+e)) return {
				token: t,
				tokenRetentionUntil: e
			};
		}
		return { token: t };
	}
}
function hu({ events: e, workflowRun: t, runInput: n }) {
	let r = e?.find(On$1), i = [
		[r?.eventType ?? `run_created`, mu(r && `eventData` in r ? r.eventData?.startHook : void 0)],
		[`runInput`, mu(n?.startHook)],
		[`run`, mu(t.startHook)]
	], a, o;
	for (let [e, n] of i) if (n !== void 0) {
		if (a === void 0) a = n, o = e;
		else if (n.token !== a.token) throw new O$2(`Workflow run "${t.runId}" has conflicting start Hook tokens: ${o} and ${e} carry different ones.`);
		else a.tokenRetentionUntil === void 0 && n.tokenRetentionUntil !== void 0 && (a = {
			...a,
			tokenRetentionUntil: n.tokenRetentionUntil
		});
	}
	if (a !== void 0) return {
		token: a.token,
		hookId: k$1(t.runId),
		...a.tokenRetentionUntil === void 0 ? {} : { tokenRetentionUntil: a.tokenRetentionUntil }
	};
}
function gu(e, t) {
	let n = `hook_${e()}`;
	for (; t !== void 0 && n === t.hookId;) n = `hook_${e()}`;
	return n;
}
var _u = class {
	aborted = !1;
	reason = void 0;
	[E];
	[D];
	#e = [];
	#t = null;
	get onabort() {
		return this.#t;
	}
	set onabort(e) {
		this.#t = e, e && this.aborted && e.call(this);
	}
	constructor(e, t) {
		this[E] = e, this[D] = t;
	}
	_setAborted(e) {
		if (!this.aborted) {
			this.aborted = !0, this.reason = e, this.#t && this.#t.call(this);
			for (let e of this.#e) e();
			this.#e = [];
		}
	}
	addEventListener(e, t) {
		e === `abort` && (this.aborted ? t() : this.#e.push(t));
	}
	removeEventListener(e, t) {
		e === `abort` && (this.#e = this.#e.filter((e) => e !== t));
	}
	throwIfAborted() {
		if (this.aborted) throw this.reason ?? new DOMException(`The operation was aborted.`, `AbortError`);
	}
};
function vu(t) {
	return class {
		signal;
		[E];
		[D];
		constructor() {
			let n = t.generateUlid(), r = nu(n), i = `abrt_${n}`;
			this[E] = r, this[D] = i, this.signal = new _u(r, i);
			let o = gu(t.generateUlid, t.startHook);
			t.invocationsQueue.set(o, {
				type: `hook`,
				correlationId: o,
				token: i,
				isWebhook: !1,
				isSystem: !0
			}), t.eventsConsumer.subscribe((n) => {
				if (!n || n.correlationId !== o) return Q.NotConsumed;
				let r = `eventData` in n && n.eventData && `token` in n.eventData ? n.eventData.token : void 0;
				if (typeof r == `string` && r !== this[D]) return t.promiseQueue = t.promiseQueue.then(() => {
					t.onWorkflowError(new re$1(`Replay divergence: abort hook event ${n.eventType} for ${o} belongs to token "${r}", but the current abort hook expects "${this[D]}"`, { eventId: n.eventId }));
				}), Q.Finished;
				if (n.eventType === `hook_created`) {
					let e = t.invocationsQueue.get(o);
					return e && e.type === `hook` && (e.hasCreatedEvent = !0), Q.Consumed;
				}
				if (n.eventType === `hook_received`) {
					let r = n.eventData?.payload, i = t.eventsConsumer.eventIndex, s = x$1(t, i, `hook`, { deliveredAt: +n.createdAt }), c = b$1(t, i, `hook`);
					return t.pendingDeliveries++, t.promiseQueue = t.promiseQueue.then(async () => {
						let e;
						try {
							if (r !== void 0) try {
								let i = await t.replayPayloadCache.prepareEventPayload(du(n), `payload`, r), a = await Id(r, t.runId, t.encryptionKey, t.globalThis, {}, i);
								a && typeof a == `object` && `reason` in a && (e = a.reason);
							} catch {}
						} finally {
							t.pendingDeliveries--;
						}
						c.then(() => {
							s.markDelivered(), this.signal._setAborted(e);
						});
					}), t.invocationsQueue.delete(o), Q.Consumed;
				}
				return n.eventType === `hook_disposed` ? (t.invocationsQueue.delete(o), Q.Finished) : Q.NotConsumed;
			});
		}
		abort(e) {
			if (!this.signal.aborted) {
				this.signal._setAborted(e);
				for (let [, n] of t.invocationsQueue) if (n.type === `hook` && n.token === this[D]) {
					n.abortRequested = !0, n.abortReason = e;
					break;
				}
			}
		}
	};
}
function yu() {
	return {
		abort(e) {
			let t = new _u(``, ``);
			return t._setAborted(e ?? new DOMException(`The operation was aborted.`, `AbortError`)), t;
		},
		any(e) {
			let t = new _u(``, ``), n = Array.from(e);
			for (let e of n) if (e.aborted) return t._setAborted(e.reason), t;
			let r = [], i = () => {
				for (let { signal: e, listener: t } of r) e.removeEventListener && e.removeEventListener(`abort`, t);
				r.length = 0;
			};
			for (let e of n) {
				if (!e.addEventListener) continue;
				let n = () => {
					t.aborted || (t._setAborted(e.reason), i());
				};
				r.push({
					signal: e,
					listener: n
				}), e.addEventListener(`abort`, n);
			}
			return t;
		},
		timeout() {
			throw Error(`AbortSignal.timeout() is not supported in workflow functions. Use sleep() with an AbortController instead. See: /docs/errors/abort-signal-timeout-in-workflow`);
		}
	};
}
const bu = ae();
function xu(e) {
	try {
		return e.getReader({ mode: `byob` }).releaseLock(), `bytes`;
	} catch {}
}
function Su(e) {
	return Vl(e), e instanceof se && e.cause !== void 0 || e instanceof O$2 && e.cause !== void 0 ? e.cause : e;
}
async function $(e, t) {
	if (e.recorded) try {
		let n = await Ra();
		if (!n) return;
		let r = e.uncompressedBytes ?? 0, i = e.storedBytes ?? 0;
		n.setAttributes({
			...ta(t),
			...na(e.compressed ?? !1),
			...ra(e.codec ?? `none`),
			...ia(r),
			...aa(i),
			...e.compressed && r > 0 ? oa(1 - i / r) : {}
		});
	} catch {}
}
async function Cu(e) {
	let t = e.totalExecutions ?? e.executions.length;
	if (t !== 0) try {
		let n = await Ra();
		if (!n) return;
		let r = [...new Set(e.executions.map((e) => e.detail ? `${e.kind} (${e.detail})` : e.kind))];
		n.setAttributes({
			...sa(t),
			...ca(r)
		});
	} catch {}
}
function wu(e) {
	if (xt(e)) return !0;
	let t = typeof e == `object` && e ? e.status : void 0;
	return typeof t == `number` && (t === 429 || t >= 500);
}
function Tu(e, t) {
	let n = new TextEncoder(), r = {
		resolved: !1,
		key: void 0
	}, i;
	return new TransformStream({ async transform(a, o) {
		try {
			r.resolved || (r.key = await Ll(t), r.resolved = !0, Pl(r.key) && (i = Co(r.key.recipientPublicKey, r.key.aad)));
			let s = w(a, e), c = n.encode(s), l = N(M.DEVALUE_V1, c);
			i ? l = N(M.SEALED, await i.seal(l)) : r.key && (l = await Rl(l, r.key));
			let u = new Uint8Array(4 + l.length);
			new DataView(u.buffer).setUint32(0, l.length, !1), u.set(l, 4), o.enqueue(u);
		} catch (e) {
			if (k$2.is(e)) {
				o.error(e);
				return;
			}
			if (!r.resolved) {
				o.error(wu(e) ? e : new ae$1(`Failed to resolve the encryption key for stream writes (owner run key lookup failed: ${e instanceof Error ? e.message : String(e)})`, { cause: e }));
				return;
			}
			let { message: t, hint: n } = Z(`stream chunk`, e);
			o.error(new se(t, {
				hint: n,
				cause: e
			}));
		}
	} });
}
function Eu(e, t) {
	let n = new TextDecoder(), r = /* @__PURE__ */ new Uint8Array(), i = {
		resolved: !1,
		key: void 0
	}, a;
	function o(e) {
		let t = new Uint8Array(r.length + e.length);
		t.set(r, 0), t.set(e, r.length), r = t;
	}
	async function s(o) {
		for (i.resolved || (i.key = await Ll(t), i.resolved = !0, Fl(i.key) && (a = wo(i.key.keyPair, i.key.aad))); r.length >= 4;) {
			let t = new DataView(r.buffer, r.byteOffset, r.byteLength).getUint32(0, !1);
			if (r.length < 4 + t) break;
			let s = r.slice(4, 4 + t);
			r = r.slice(4 + t);
			let { format: c, payload: l } = F(s);
			if (c === M.ENCRYPTED || c === M.SEALED) {
				let e = c === M.SEALED;
				if (!(e ? Fl(i.key) : Il(i.key) !== void 0)) {
					o.error(new k$2(e ? `Sealed stream data encountered but no run keypair is available. Opening a sealed frame requires the run's own encryption key material.` : `Encrypted stream data encountered but no encryption key is available. Encryption is not configured or no key was provided for this run.`, { context: {
						operation: `decrypt`,
						byteLength: l.byteLength,
						formatPrefix: e ? `encp` : `encr`
					} }));
					return;
				}
				let t;
				try {
					t = e ? await a.open(F(s).payload) : await Bl(s, i.key);
				} catch (e) {
					throw k$2.is(e) && e.context && (e.context.formatPrefix = c), e;
				}
				({format: c, payload: l} = F(t));
			}
			if (c === M.DEVALUE_V1) {
				let t = n.decode(l);
				o.enqueue(pt(t, e));
			}
		}
	}
	return new TransformStream({
		async transform(t, i) {
			if (r.length === 0 && t.length >= 4) {
				let e = new DataView(t.buffer, t.byteOffset, t.byteLength).getUint32(0, !1);
				if (e > 0 && e < 1e8) {
					o(t), await s(i);
					return;
				}
			} else if (r.length > 0) {
				o(t), await s(i);
				return;
			}
			let a = n.decode(t).split(`
`);
			for (let t of a) t.length > 0 && i.enqueue(pt(t, e));
		},
		async flush(e) {
			r.length > 0 && await s(e);
		}
	});
}
const Du = 1e8;
function Ou() {
	return new TransformStream({ transform(e, t) {
		if (e.length === 0) return;
		if (e.length > Du) {
			t.error(new O$2(`Byte-stream chunk of ${e.length} bytes exceeds the maximum framed chunk size (${Du}). Split the data into smaller chunks before writing.`, { slug: `serialization-failed` }));
			return;
		}
		let n = new Uint8Array(4 + e.length);
		new DataView(n.buffer).setUint32(0, e.length, !1), n.set(e, 4), t.enqueue(n);
	} });
}
function ku() {
	let e = /* @__PURE__ */ new Uint8Array();
	function t(t) {
		let n = new Uint8Array(e.length + t.length);
		n.set(e, 0), n.set(t, e.length), e = n;
	}
	return new TransformStream({
		transform(n, r) {
			for (n.length > 0 && t(n); e.length >= 4;) {
				let t = new DataView(e.buffer, e.byteOffset, e.byteLength).getUint32(0, !1);
				if (t > Du) {
					r.error(new O$2(`Byte-stream frame length ${t} exceeds maximum (${Du}). This usually means a non-framed byte stream is being read as framed.`, { slug: `serialization-failed` }));
					return;
				}
				let n = 4 + t;
				if (e.length < n) break;
				r.enqueue(e.slice(4, n)), e = e.slice(n);
			}
		},
		flush(t) {
			e.length > 0 && t.error(new O$2(`Byte-stream ended with ${e.length} bytes of incomplete frame data. The stream was truncated mid-frame.`, { slug: `serialization-failed` }));
		}
	});
}
function Au(e, t, n, r, i) {
	(async () => {
		await Na(`workflow.stream.read`, e, {
			kind: await za(`CLIENT`),
			attributes: {
				"workflow.run.id": t,
				"workflow.stream.name": n,
				"workflow.stream.operation": `read`,
				"workflow.stream.read.ttfc_ms": Date.now() - e,
				...typeof i == `number` ? { "workflow.stream.read.connect_ms": i } : {},
				...typeof r == `number` ? { "workflow.stream.start_index": r } : {}
			}
		});
	})();
}
function ju(e, t, n, r) {
	(async () => {
		await Na(`workflow.stream.read.resolve_key`, e, {
			kind: await za(`CLIENT`),
			attributes: {
				"workflow.run.id": t,
				"workflow.stream.name": n,
				"workflow.stream.read.key_succeeded": r
			}
		});
	})();
}
function Mu(e, t, n, r, i, a) {
	(async () => {
		await Na(`workflow.stream.read.complete`, e, {
			kind: await za(`CLIENT`),
			attributes: {
				"workflow.run.id": t,
				"workflow.stream.name": n,
				"workflow.stream.operation": `read_complete`,
				"workflow.stream.read.total_ms": Date.now() - e,
				"workflow.stream.read.chunks": r,
				"workflow.stream.read.bytes": i,
				...typeof a == `number` ? { "workflow.stream.read.reconnects": a } : {}
			}
		});
	})();
}
var Nu = class extends ReadableStream {
	#e;
	#t = !1;
	constructor(e, t, n) {
		if (typeof t != `string` || t.length === 0) throw new O$2(`"name" is required, got "${t}"`);
		let r, i = !1, a, o = 0, s = 0;
		super({
			type: `bytes`,
			pull: async (c) => {
				let l = this.#e;
				if (!l) {
					r === void 0 && (r = Date.now());
					let i = await io();
					if (this.#t) return;
					let o = Date.now(), s = await i.streams.get(e, t, n);
					if (a = Date.now() - o, this.#t) {
						await s.cancel().catch(() => {});
						return;
					}
					l = this.#e = s.getReader();
				}
				if (!l) {
					c.error(Error(`Failed to get reader`));
					return;
				}
				let u = await l.read();
				u.done ? (this.#e = void 0, r !== void 0 && Mu(r, e, t, o, s), c.close()) : (!i && u.value.byteLength > 0 && r !== void 0 && (i = !0, Au(r, e, t, n, a)), o += 1, s += u.value.byteLength, c.enqueue(u.value));
			},
			cancel: async (e) => {
				this.#t = !0, this.#e &&= (await this.#e.cancel(e).catch(() => {}), void 0);
			}
		});
	}
};
const Fu = () => s$1(`WORKFLOW_FRAMED_STREAM_MAX_RECONNECTS`, 50, {
	integer: !0,
	min: 1
});
const Lu = () => s$1(`WORKFLOW_FRAMED_STREAM_MAX_TOTAL_RECONNECTS`, 1e3, {
	integer: !0,
	min: 1
});
function Bu(e, t, n, r = async () => void 0) {
	let i = n === void 0 || n >= 0, a = n ?? 0, o = 0, s = 0, c = 0, l = 0, u = 0, d, f = !1, p, m = /* @__PURE__ */ new Uint8Array(), h, g, ee = !1, te = 0, ne = 0, re = !1;
	function ie() {
		if (re) return;
		re = !0;
		let n = Date.now();
		r().then((r) => {
			r && ju(n, e, t, !0);
		}, () => ju(n, e, t, !1));
	}
	async function _() {
		if (f) return !1;
		let r = await io();
		if (f) return !1;
		let s = i ? a + o : n, c = Date.now(), l = await r.streams.get(e, t, s);
		return f ? (await l.cancel(p).catch(() => {}), !1) : (g === void 0 && (g = Date.now() - c), u = Date.now(), d = l.getReader(), !0);
	}
	async function ae() {
		try {
			return await (await io()).streams.getInfo(e, t);
		} catch {
			return;
		}
	}
	function v(e) {
		return !e || e.done && a + o > e.tailIndex;
	}
	async function oe(n) {
		if (o > 0 || m.length > 0) {
			l = 0;
			return;
		}
		if (Date.now() - u < 1e4) return;
		let r = n ?? await ae();
		if (r) {
			if (r.tailIndex < a) l = 0;
			else if (l++, l >= 3) throw new z$3(`Stream "${t}" of run "${e}" has no readable chunk at index ${a}, below its tail index ${r.tailIndex}: ${l} consecutive reads from that index delivered nothing. The chunk is missing from storage; read from startIndex ${a + 1} or later to continue past it.`);
		}
	}
	async function se() {
		if (f || (d &&= (await d.cancel().catch(() => {}), void 0), f)) return !1;
		a += o, o = 0, m = /* @__PURE__ */ new Uint8Array();
		let e = Fu(), n = Lu();
		for (;;) {
			if (s++, c++, s > e) throw new z$3(`Stream "${t}" exceeded maximum reconnection attempts (${e})`);
			if (c > n) throw new z$3(`Stream "${t}" exceeded maximum total reconnection attempts (${n})`);
			try {
				return !!await _();
			} catch (e) {
				if (f) return !1;
				if (B$2.is(e)) throw e;
			}
		}
	}
	return new ReadableStream({
		pull: async (r) => {
			if (!f) for (h === void 0 && (h = Date.now()), ie();;) {
				if (!d) try {
					if (!await _()) return;
				} catch (e) {
					if (f) return;
					r.error(e);
					return;
				}
				let a;
				try {
					a = await d.read();
				} catch (e) {
					if (f) return;
					if (!i) {
						r.error(e);
						return;
					}
					try {
						if (await oe(), f || !await se()) return;
					} catch (e) {
						r.error(e);
						return;
					}
					continue;
				}
				if (f) return;
				if (a.done || !a.value) {
					d = void 0;
					let n = i ? await ae() : void 0;
					if (f) return;
					if (i && !v(n)) {
						try {
							if (await oe(n), !await se()) return;
						} catch (e) {
							r.error(e);
							return;
						}
						continue;
					}
					h !== void 0 && Mu(h, e, t, te, ne, c), r.close();
					return;
				}
				let l = a.value;
				if (l.length > 0) {
					let e = new Uint8Array(m.length + l.length);
					e.set(m, 0), e.set(l, m.length), m = e;
				}
				let u = !1;
				for (; m.length >= 4;) {
					let i = 4 + new DataView(m.buffer, m.byteOffset, m.byteLength).getUint32(0, !1);
					if (m.length < i) break;
					r.enqueue(m.slice(0, i)), m = m.slice(i), o++, te++, ne += i, !ee && h !== void 0 && (ee = !0, Au(h, e, t, n, g)), u = !0;
				}
				if (u) {
					s = 0;
					return;
				}
			}
		},
		cancel: async (e) => {
			f = !0, p = e;
			let t = d;
			d = void 0, t && await t.cancel(e).catch((e) => {
				console.warn(`Error closing ReadableStream reader:`, e);
			});
		}
	});
}
const Vu = () => {
	let e = s$1(`WORKFLOW_STREAM_FLUSH_INTERVAL_MS`, NaN, { integer: !0 });
	return Number.isNaN(e) ? void 0 : e;
};
function Hu(e, t, n, r, i, a, o) {
	(async () => {
		await Na(`workflow.stream.flush`, e, {
			kind: await za(`CLIENT`),
			attributes: {
				"workflow.run.id": n,
				"workflow.stream.name": r,
				"workflow.stream.operation": `flush`,
				"workflow.stream.flush.buffer_dwell_ms": t - e,
				"workflow.stream.flush.chunks": i,
				"workflow.stream.flush.bytes": a,
				"workflow.stream.write.chunk_rtt": o
			}
		});
	})();
}
function Uu(e, t, n) {
	(async () => {
		await Na(`workflow.stream.close`, e, {
			kind: await za(`CLIENT`),
			attributes: {
				"workflow.run.id": t,
				"workflow.stream.name": n,
				"workflow.stream.operation": `close`,
				"workflow.stream.close.rpc_ms": Date.now() - e
			}
		});
	})();
}
var Wu = class extends WritableStream {
	constructor(e, t, n) {
		if (typeof e != `string`) throw new O$2(`"runId" must be a string, got "${typeof e}"`);
		if (typeof t != `string` || t.length === 0) throw new O$2(`"name" is required, got "${t}"`);
		let r = io(), i = n, a = async () => {
			i &&= (await i, void 0);
		}, o = `wrtr_${bu()}`, s = a().then(async () => (await r).streams.createWriteSession?.(e, t, { writerId: o }));
		s.catch(() => {});
		let c = 0, l = [], u = 0, d = 0, f = 0, p = null, m = null, h, g = Vu(), ee = null, te = Kt(), ne = qt(), re = Gt(), ie = Jt(), _, ae = [], v = [], oe = (e) => {
			let t = [...ae, ...v];
			ae = [], v = [];
			for (let n of t) n.reject(e);
		}, se = () => {
			let e = 0, t = 0;
			for (let n of l) {
				if (e >= te || e > 0 && t + n.byteLength > ne) break;
				e++, t += n.byteLength;
			}
			let n = l.slice(0, e);
			return l = l.slice(e), u -= t, {
				group: n,
				bytes: t
			};
		}, ce = async (n, i, o) => {
			await a();
			let l = await r, u = await s, d = Date.now();
			if (u) await u.write(c, n);
			else if (typeof l.streams.writeMulti == `function` && n.length > 1) await l.streams.writeMulti(e, t, n);
			else for (let r of n) await l.streams.write(e, t, r);
			c += n.length, o !== void 0 && Hu(o, d, e, t, n.length, i, Date.now() - d);
		}, y = async () => {
			for (; l.length > 0;) {
				p &&= (clearTimeout(p), null);
				let e = _, t = Date.now(), { group: n, bytes: r } = se();
				d = n.length, f = r, _ = l.length > 0 ? t : void 0;
				try {
					await ce(n, r, e), d = 0, f = 0;
				} catch (t) {
					throw l = n.concat(l), u += r, d = 0, f = 0, _ = e !== void 0 && _ !== void 0 ? Math.min(e, _) : e ?? _, t;
				}
				let i = ae;
				ae = [];
				for (let e of i) e.resolve();
			}
		}, b = () => {
			m || h !== void 0 || l.length === 0 || (m = y().then(() => {
				if (m = null, l.length > 0) {
					b();
					return;
				}
				let e = v;
				v = [];
				for (let t of e) t.resolve();
			}, (e) => {
				m = null, h ??= e, oe(h);
			}));
		}, le = () => {
			p || m || (g === void 0 ? ee ??= Promise.resolve(r).then((e) => {
				g = e.streamFlushIntervalMs ?? 0;
			}, () => {
				g = 0;
			}).then(() => {
				l.length > 0 && le();
			}) : g <= 0 ? b() : p = setTimeout(() => {
				p = null, b();
			}, g));
		}, x = async () => {
			for (;;) {
				if (h !== void 0) throw h;
				if (l.length === 0 && !m) return;
				b(), await new Promise((e, t) => {
					v.push({
						resolve: e,
						reject: t
					});
				});
			}
		};
		super({
			async write(e) {
				if (h !== void 0) throw h;
				for (_ === void 0 && (_ = Date.now()), l.push(e), u += e.byteLength, l.length >= te || u >= ne ? b() : le(); h === void 0 && (l.length + d >= re || u + f >= ie);) b(), await new Promise((e, t) => {
					ae.push({
						resolve: e,
						reject: t
					});
				});
				if (h !== void 0) throw h;
			},
			async close() {
				await x(), await a();
				let n = await r, i = await s, o = Date.now();
				i ? await i.close() : await n.streams.close(e, t), Uu(o, e, t);
			},
			async abort(e) {
				try {
					await x();
				} catch {}
				p &&= (clearTimeout(p), null), l = [], u = 0, h ??= e ?? Error(`Stream aborted`), oe(h), await (await s.catch(() => void 0))?.dispose?.();
			}
		}), Object.defineProperty(this, Rt, {
			value: x,
			enumerable: !1,
			writable: !1
		}), Object.defineProperty(this, zt, {
			value: async () => {
				await (await s.catch(() => void 0))?.release?.();
			},
			enumerable: !1,
			writable: !1
		});
	}
};
function Gu(e = globalThis) {
	let n = r$2(() => Qu(e, `Request`)), r = r$2(() => Qu(e, `Response`));
	return {
		...qs(),
		...rc(),
		...tc(e),
		Request: (e) => {
			if (!H(e, n.value)) return !1;
			let t = {
				method: V(e, `method`),
				url: V(e, `url`),
				headers: V(e, `headers`),
				body: V(e, `body`),
				duplex: V(e, `duplex`)
			}, r = V(e, Vt);
			r && (t.responseWritable = r);
			let i = V(e, `signal`);
			return i && (V(i, `aborted`) || V(i, E)) && (t.signal = i), t;
		},
		Response: (e) => H(e, r.value) ? {
			type: V(e, `type`),
			url: V(e, `url`),
			status: V(e, `status`),
			statusText: V(e, `statusText`),
			headers: V(e, `headers`),
			body: V(e, `body`),
			redirected: V(e, `redirected`)
		} : !1
	};
}
function Ku(e, t, n, r, i, a, o) {
	let s = t[E], c = t[D];
	if (!s) {
		let e = (n[Mt] || bu)();
		s = nu(e), c = `abrt_${e}`, t[E] = s, t[D] = c, t.signal && (t.signal[E] = s, t.signal[D] = c);
	}
	return Ju(e, s, i, a, r, o), {
		streamName: s,
		hookToken: c,
		aborted: e.aborted,
		reason: e.aborted ? e.reason : void 0
	};
}
function qu(e, t) {
	let n = t[E] ?? t.signal?.[E], r = t[D] ?? t.signal?.[D];
	if (!n) throw Error(`AbortController/AbortSignal stream name is not set`);
	return {
		streamName: n,
		hookToken: r,
		aborted: e.aborted,
		reason: e.aborted ? e.reason : void 0
	};
}
function Ju(e, t, n, r, i, a) {
	e.aborted || e[Ut] || (e[Ut] = !0, e.addEventListener(`abort`, () => {
		i.push((async () => {
			try {
				let i = await Ll(r), o = await Ed({
					aborted: !0,
					reason: e.reason
				}, n, i);
				jo(n, t, o);
				let s = new Wu(n, t).getWriter();
				await s.write(a ? Ro(o) : o), await s.close();
			} catch {}
		})());
	}, { once: !0 }));
}
function Yu(e, t) {
	t.catch((e) => {
		try {
			Xa.debug(`Stream pipe failed`, {
				errorName: e instanceof Error ? e.name : void 0,
				errorMessage: e instanceof Error ? e.message : String(e),
				cause: e instanceof Error && e.cause instanceof Error ? e.cause.message : void 0
			});
		} catch {}
	}), e.push(t);
}
function Xu(e, t) {
	return e ? e.then((e) => e ? t() : void 0, () => void 0) : t();
}
function Zu(e = globalThis, t, n, r, i = !1, a, o = t, s = !1, c) {
	return {
		...Gu(e),
		ReadableStream: (l) => {
			if (!(l instanceof e.ReadableStream)) return !1;
			if (l.locked) throw new se(`ReadableStream is locked and cannot be passed across a workflow boundary.`, { hint: `Pass the stream before calling .getReader() / .pipeThrough() / .pipeTo(), or tee it with .tee() and pass one of the branches.` });
			let u = `strm_${(e[Mt] || bu)()}`, d = xu(l);
			Yu(t, Xu(c, () => {
				let f = new Wu(n, u, a);
				return d === `bytes` ? i ? l.pipeThrough(Ou()).pipeTo(f) : l.pipeTo(f) : l.pipeThrough(Tu(Zu(e, t, n, r, i, a, o, s, c), r)).pipeTo(f);
			}));
			let f = { name: u };
			return d && (f.type = d), d === `bytes` && i && (f.framing = `framed-v1`), f;
		},
		WritableStream: (t) => {
			if (!(t instanceof e.WritableStream)) return !1;
			let r = t[T], i = t[Ft];
			if (typeof r == `string` && typeof i == `string`) {
				let e = {
					name: r,
					runId: i
				}, n = t[Lt];
				typeof n == `string` && (e.encryptionPublicKey = n);
				let a = t[It];
				return typeof a == `string` && (e.deploymentId = a), e;
			}
			let a = `strm_${(e[Mt] || bu)()}`;
			return Yu(o, Xu(c, () => new Nu(n, a).pipeTo(t))), { name: a };
		},
		AbortController: (i) => !e.AbortController || typeof e.AbortController != `function` || !(i instanceof e.AbortController) ? !1 : Ku(i.signal, i, e, t, n, r, s),
		AbortSignal: (i) => !e.AbortSignal || typeof e.AbortSignal != `function` || !(i instanceof e.AbortSignal) ? !1 : Ku(i, i, e, t, n, r, s)
	};
}
function Qu(e, t) {
	let n = V(e, t) ?? V(globalThis, t);
	if (typeof n == `function`) return V(n, `prototype`);
}
function $u(e = globalThis) {
	let n = r$2(() => Qu(e, `ReadableStream`)), r = r$2(() => Qu(e, `WritableStream`)), i = r$2(() => Qu(e, `AbortController`)), a = r$2(() => Qu(e, `AbortSignal`));
	return {
		...Gu(e),
		ReadableStream: (e) => {
			if (!H(e, n.value)) return !1;
			let t = V(e, Bt);
			if (t !== void 0) return { bodyInit: t };
			let r = V(e, T);
			if (!r) throw new O$2("ReadableStream `name` is not set");
			let i = { name: r }, a = V(e, Nt);
			a && (i.type = a);
			let o = V(e, Pt);
			return o && (i.framing = o), i;
		},
		WritableStream: (e) => {
			if (!H(e, r.value)) return !1;
			let t = V(e, T);
			if (!t) throw new O$2("WritableStream `name` is not set");
			let n = { name: t }, i = V(e, Ft);
			typeof i == `string` && (n.runId = i);
			let a = V(e, It);
			typeof a == `string` && (n.deploymentId = a);
			let o = V(e, Lt);
			return typeof o == `string` && (n.encryptionPublicKey = o), n;
		},
		AbortController: (e) => {
			if (typeof e != `object` || !e) return !1;
			let t = e, n = V(e, E), r = H(e, i.value);
			if (n === void 0 && !r) {
				let t = V(e, `signal`);
				if (typeof t != `object` || !t || V(t, E) === void 0) return !1;
			}
			let a = V(e, `signal`);
			return a ? qu(a, t) : !1;
		},
		AbortSignal: (e) => {
			if (typeof e != `object` || !e) return !1;
			let t = V(e, E) !== void 0, n = H(e, a.value);
			return !t && !n ? !1 : qu(e, e);
		}
	};
}
function ed(e = globalThis, t, n, r, i = !1, a, o = t, s = !1) {
	return {
		...Gu(e),
		ReadableStream: (c) => {
			if (!(c instanceof e.ReadableStream)) return !1;
			if (c.locked) throw new se(`ReadableStream is locked and cannot be passed across a workflow boundary.`, { hint: `Pass the stream before calling .getReader() / .pipeThrough() / .pipeTo(), or tee it with .tee() and pass one of the branches.` });
			let l = c[T], u = c[Nt], d = c[Pt];
			if (!l) {
				l = `strm_${(e[Mt] || bu)()}`, u = xu(c), d = u === `bytes` && i ? `framed-v1` : d;
				let f = new Wu(n, l, a);
				u === `bytes` ? d === `framed-v1` ? Yu(t, c.pipeThrough(Ou()).pipeTo(f)) : Yu(t, c.pipeTo(f)) : Yu(t, c.pipeThrough(Tu(ed(e, t, n, r, i, a, o, s), r)).pipeTo(f));
			}
			let f = { name: l };
			return u && (f.type = u), d && (f.framing = d), f;
		},
		WritableStream: (t) => {
			if (!(t instanceof e.WritableStream)) return !1;
			let i = t[T], a = t[Ft];
			i || (i = `strm_${(e[Mt] || bu)()}`, Yu(o, new Nu(n, i).pipeThrough(Eu(gd(e, o, n, r), r)).pipeTo(t)));
			let s = { name: i };
			typeof a == `string` && (s.runId = a);
			let c = t[Lt];
			typeof c == `string` && (s.encryptionPublicKey = c);
			let l = t[It];
			return typeof l == `string` && (s.deploymentId = l), s;
		},
		AbortController: (i) => !e.AbortController || typeof e.AbortController != `function` || !(i instanceof e.AbortController) ? !1 : Ku(i.signal, i, e, t, n, r, s),
		AbortSignal: (i) => !e.AbortSignal || typeof e.AbortSignal != `function` || !(i instanceof e.AbortSignal) ? !1 : Ku(i, i, e, t, n, r, s)
	};
}
function td(...e) {
	let t = /* @__PURE__ */ new WeakSet();
	function n(e) {
		let t = e[Wt];
		t && !t.signal.aborted && t.abort();
	}
	function r(e) {
		if (typeof e == `object` && e && !t.has(e)) {
			if (t.add(e), e instanceof AbortController) n(e), n(e.signal);
			else if (e instanceof AbortSignal) n(e);
			else if (Array.isArray(e)) for (let t of e) r(t);
			else if (e instanceof Map) for (let t of e.values()) r(t);
			else if (e instanceof Set) for (let t of e) r(t);
			else if (typeof Request < `u` && e instanceof Request) r(e.signal);
			else for (let t of Object.values(e)) r(t);
		}
	}
	for (let t of e) r(t);
}
function nd(e, t, n, r, i, a) {
	let o = new AbortController(), s, c = new Promise((e) => {
		s = e;
	}), l = Mo(t, n, (e) => s?.(e));
	return r.push((async () => {
		let r, s = !1;
		try {
			let u, d, f = async (e) => {
				u ??= Ll(i), d = await Od(e, t, await u);
			}, p = async (t, n) => {
				try {
					d = n, d === void 0 && await f(t), e.abort(d?.reason);
				} catch {
					e.abort();
				}
			}, m = new Promise((e) => {
				o.signal.aborted ? e(void 0) : o.signal.addEventListener(`abort`, () => e(void 0), { once: !0 });
			}), h;
			try {
				r = new Nu(t, n).getReader(), h = Ho(r, f);
			} catch {
				h = new Promise(() => {});
			}
			let g = c.then((e) => ({
				packet: e,
				local: !0
			})), ee = await Promise.race([
				g,
				a ? h.then((e) => e ? {
					packet: e,
					local: !1
				} : void 0, () => void 0) : h.then((e) => e ? {
					packet: e,
					local: !1
				} : void 0),
				m
			]);
			if (ee) await p(ee.packet, ee.local ? void 0 : d);
			else if (a && !o.signal.aborted) {
				s = !0;
				let e = setTimeout(l, 36e5);
				e.unref?.(), Promise.race([g, m]).then(async (t) => {
					clearTimeout(e), l(), t && await p(t.packet, void 0);
				}).catch(() => {});
			}
		} catch {} finally {
			s || l(), r?.cancel().catch(() => {});
		}
	})()), o;
}
function rd(e, t, n) {
	let r = e, i = e.signal;
	r[E] = t.streamName, r[D] = t.hookToken, i[E] = t.streamName, i[D] = t.hookToken, n && (r[Wt] = n, i[Wt] = n);
}
function id(e, t) {
	let n = e, r = t;
	n[E] !== void 0 && (r[E] = n[E]), n[D] !== void 0 && (r[D] = n[D]), n[Wt] !== void 0 && (r[Wt] = n[Wt]);
}
function ad(e, t, n, r, i = !1) {
	let a = new AbortController();
	e.aborted ? (rd(a, e), a.abort(e.reason)) : e.streamName ? rd(a, e, nd(a, n, e.streamName, t, r, i)) : rd(a, e);
	let o = a.abort.bind(a);
	return a.abort = (t) => {
		if (a.signal.aborted) return;
		o(t);
		let n = $l.getStore();
		if (n && (n.ops.push((async () => {
			try {
				let r = await Ed({
					aborted: !0,
					reason: t
				}, n.workflowMetadata.workflowRunId, n.encryptionKey);
				jo(n.workflowMetadata.workflowRunId, e.streamName, r);
				let i = new Wu(n.workflowMetadata.workflowRunId, e.streamName).getWriter();
				await i.write(Ro(r)), await i.close();
			} catch {}
		})()), e.hookToken)) {
			let r = (async () => {
				try {
					let { resumeHook: n } = await import("./_27.mjs");
					await n(e.hookToken, {
						aborted: !0,
						reason: t
					});
				} catch {}
			})();
			n.preCompletionOps.push(r);
		}
	}, a;
}
function od(e, t, n, r, i = !1) {
	let a = new AbortController();
	return e.aborted ? (rd(a, e), a.abort(e.reason)) : e.streamName ? rd(a, e, nd(a, n, e.streamName, t, r, i)) : rd(a, e), a.signal;
}
function sd(e = globalThis) {
	return {
		...Js(e),
		...nc(e)
	};
}
async function cd(e, t, n) {
	let r = Eo(n);
	if (r) return jl(r);
	let i = await io();
	if (!i.getEncryptionKeyForRun) return;
	let a = t ?? (await i.runs.get(e, { resolveData: `none` })).deploymentId, o = await i.getEncryptionKeyForRun(e, { deploymentId: a });
	return o ? await Ct(o, [`encrypt`]) : void 0;
}
function ld(e, t, n) {
	let r;
	return () => (r ??= cd(e, t, n), r);
}
function ud(e, { deploymentId: t, encryptionPublicKey: n }) {
	typeof t == `string` && Object.defineProperty(e, It, {
		value: t,
		writable: !1
	}), typeof n == `string` && Object.defineProperty(e, Lt, {
		value: n,
		writable: !1
	});
}
function dd({ global: e, ops: t, runId: n, name: r, key: i, deploymentId: a, encryptionPublicKey: o, runReadyBarrier: s }) {
	let c = Tu(Zu(e, t, n, i), i), l = new Wu(n, r, s), u = Xt();
	return t.push(u.promise), on(c.readable, l, u).catch(() => {}), rn(c.writable, u), Object.defineProperty(c.writable, T, {
		value: r,
		writable: !1
	}), Object.defineProperty(c.writable, Ft, {
		value: n,
		writable: !1
	}), ud(c.writable, {
		deploymentId: a,
		encryptionPublicKey: o
	}), c.writable;
}
function fd(e, t, n, r, i, a) {
	return pd((o) => md(e, t, n, a, { onReadableState: o }).ReadableStream({
		name: r,
		startIndex: i
	}));
}
function pd(e, t) {
	let n, r, i = !1, a;
	return a = new ReadableStream({
		async pull(o) {
			try {
				n || (n = e((e) => {
					r = e;
				}).getReader(), r && !i && (i = !0, t ? t(r) : an(a, r)));
				let s = await n.read();
				s.done ? o.close() : o.enqueue(s.value);
			} catch (e) {
				o.error(e);
			}
		},
		async cancel(e) {
			await n?.cancel(e).catch(() => {});
		}
	}, { highWaterMark: 0 }), a;
}
function md(e = globalThis, t, n, r, i) {
	function a(a, o = i?.onReadableState) {
		if (a.type === `bytes`) {
			let r = new Nu(n, a.name, a.startIndex), i = Xt();
			t.push(i.promise);
			let { readable: s, writable: c } = a.framing === `framed-v1` ? ku() : new e.TransformStream();
			return on(r, c, i).catch(() => {}), o ? o(i) : an(s, i), s;
		}
		let s, c = () => (s ??= Ll(r), s), l = Bu(n, a.name, a.startIndex, c), u = Eu(md(e, t, n, c, {
			lazyStreams: i?.lazyStreams,
			liveAbortSignals: i?.liveAbortSignals
		}), c), d = Xt();
		return t.push(d.promise), on(l, u.writable, d).catch(() => {}), o ? o(d) : an(u.readable, d), u.readable;
	}
	function o(e) {
		let t = new AbortController();
		return e.aborted && t.abort(e.reason), t;
	}
	return {
		...sd(e),
		StepFunction: () => {
			throw new se(`Step functions cannot be deserialized in client context. Step functions should not be returned from workflows.`, { hint: `A step function reference reached the client. Return a serializable value (e.g. the step result) instead of the step itself.` });
		},
		WorkflowFunction: (e) => Object.assign(() => {
			throw new se(`Workflow functions cannot be called directly. Use start() to invoke them.`, { hint: "Wrap the workflow with `start(workflowFn, { ... })` from `workflow` to begin a run instead of invoking it like a normal function." });
		}, { workflowId: e.workflowId }),
		Request: (t) => {
			let n = {
				method: t.method,
				headers: new e.Headers(t.headers),
				body: t.body,
				duplex: t.duplex
			};
			t.signal && (n.signal = t.signal);
			let r = new e.Request(t.url, n);
			return t.signal && id(t.signal, r.signal), r;
		},
		Response: (t) => new e.Response(t.body, {
			status: t.status,
			statusText: t.statusText,
			headers: new e.Headers(t.headers)
		}),
		ReadableStream: (t) => {
			if (`bodyInit` in t) {
				let n = t.bodyInit;
				return new e.Response(n).body;
			}
			return i?.lazyStreams ? pd((e) => a(t, e), i.onReadableState) : a(t);
		},
		WritableStream: (i) => {
			let a = typeof i.runId == `string` ? i.runId : n, o = a === n ? r : ld(a, i.deploymentId, i.encryptionPublicKey);
			return dd({
				global: e,
				ops: t,
				runId: a,
				name: i.name,
				key: o,
				deploymentId: i.deploymentId,
				encryptionPublicKey: i.encryptionPublicKey
			});
		},
		AbortController: (e) => i?.liveAbortSignals === !1 ? o(e) : ad(e, t, n, r),
		AbortSignal: (e) => i?.liveAbortSignals === !1 ? o(e).signal : od(e, t, n, r)
	};
}
function hd(e = globalThis) {
	return {
		...sd(e),
		...ic(e),
		Request: (t) => {
			Object.setPrototypeOf(t, e.Request.prototype);
			let n = t.responseWritable;
			return n && (t[Vt] = n, delete t.responseWritable, t.respondWith = () => {
				throw new se("`respondWith()` must be called from within a step function.", { hint: "Move the `respondWith(...)` call inside a `\"use step\"` function — it cannot be invoked from a workflow context." });
			}), t;
		},
		WorkflowFunction: (e) => Object.assign(() => {
			throw new se(`Workflow functions cannot be called directly. Use start() to invoke them.`, { hint: "Wrap the workflow with `start(workflowFn, { ... })` from `workflow` to begin a run instead of invoking it like a normal function." });
		}, { workflowId: e.workflowId }),
		Response: (t) => (Object.setPrototypeOf(t, e.Response.prototype), t),
		ReadableStream: (t) => `bodyInit` in t ? Object.create(e.ReadableStream.prototype, { [Bt]: {
			value: t.bodyInit,
			writable: !1
		} }) : Object.create(e.ReadableStream.prototype, {
			[T]: {
				value: t.name,
				writable: !1
			},
			[Nt]: {
				value: t.type,
				writable: !1
			},
			[Pt]: {
				value: t.framing,
				writable: !1
			}
		}),
		WritableStream: (t) => {
			let n = { [T]: {
				value: t.name,
				writable: !1
			} };
			return typeof t.runId == `string` && (n[Ft] = {
				value: t.runId,
				writable: !1
			}), typeof t.deploymentId == `string` && (n[It] = {
				value: t.deploymentId,
				writable: !1
			}), typeof t.encryptionPublicKey == `string` && (n[Lt] = {
				value: t.encryptionPublicKey,
				writable: !1
			}), Object.create(e.WritableStream.prototype, n);
		},
		AbortController: (e) => {
			let t = new _u(e.streamName, e.hookToken);
			return e.aborted && t._setAborted(e.reason), {
				[E]: e.streamName,
				[D]: e.hookToken,
				signal: t,
				abort: () => {}
			};
		},
		AbortSignal: (e) => {
			let t = new _u(e.streamName, e.hookToken);
			return e.aborted && t._setAborted(e.reason), t;
		}
	};
}
function gd(e = globalThis, t, n, i, a, o, s) {
	return {
		...sd(e),
		StepFunction: (e) => {
			let t = e.stepId, n = e.closureVars, i = `boundThis` in e, a = i ? e.boundThis : void 0, o = Array.isArray(e.boundArgs) ? e.boundArgs : [], s = p$2(t);
			if (!s) throw new se(`Step function "${t}" not found. Make sure the step function is registered.`, { hint: `Make sure the step file is included in your build (i.e. it is listed in the workflow manifest), and that the SWC plugin is configured for the file.` });
			if (!n && !i && o.length === 0) return s;
			let c = function(...e) {
				let t = i ? a : this, r = o.length > 0 ? [...o, ...e] : e;
				if (n) {
					let e = $l.getStore();
					if (!e) throw new O$2(`Cannot call step function with closure variables outside step context`);
					let i = {
						...e,
						closureVars: n
					};
					return $l.run(i, () => s.apply(t, r));
				}
				return s.apply(t, r);
			};
			return Object.defineProperty(c, "name", { value: s.name }), Object.defineProperty(c, "stepId", {
				value: t,
				writable: !1,
				enumerable: !1,
				configurable: !1
			}), s.maxRetries !== void 0 && (c.maxRetries = s.maxRetries), c;
		},
		WorkflowFunction: (e) => Object.assign(() => {
			throw new se(`Workflow functions cannot be called directly. Use start() to invoke them.`, { hint: "Wrap the workflow with `start(workflowFn, { ... })` from `workflow` to begin a run instead of invoking it like a normal function." });
		}, { workflowId: e.workflowId }),
		Request: (t) => {
			let n = t.responseWritable, r = {
				method: t.method,
				headers: new e.Headers(t.headers),
				body: t.body,
				duplex: t.duplex
			};
			t.signal && (r.signal = t.signal);
			let i = new e.Request(t.url, r);
			return t.signal && id(t.signal, i.signal), n && (i.respondWith = async (e) => {
				let t = n.getWriter();
				await t.write(e), await t.close();
			}), i;
		},
		Response: (t) => new e.Response(t.body, {
			status: t.status,
			statusText: t.statusText,
			headers: new e.Headers(t.headers)
		}),
		ReadableStream: (r) => {
			if (`bodyInit` in r) {
				let t = r.bodyInit;
				return new e.Response(t).body;
			}
			let c = new Nu(n, r.name);
			if (r.type === `bytes`) {
				let n = Xt();
				t.push(n.promise);
				let { readable: i, writable: a } = r.framing === `framed-v1` ? ku() : new e.TransformStream();
				return on(c, a, n).catch(() => {}), an(i, n), i;
			}
			{
				let r = Eu(gd(e, t, n, i, a, o, s), i), l = Xt();
				return t.push(l.promise), on(c, r.writable, l).catch(() => {}), an(r.readable, l), r.readable;
			}
		},
		WritableStream: (r) => {
			let c = typeof r.runId == `string` ? r.runId : n, l = typeof r.deploymentId == `string` ? r.deploymentId : c === n ? a : void 0, u = c === n ? i : ld(c, l, r.encryptionPublicKey), d = c === n ? s : void 0, f = Tu(ed(e, t, c, u, !1, d), u), p = new Wu(c, r.name, d), m = Xt();
			m.deferReleaseSettlement = o !== void 0, o?.push(m), t.push(m.promise), on(f.readable, p, m).catch(() => {});
			let h = nn(f.writable, m, e.WritableStream);
			return rn(h, m), Object.defineProperty(h, T, {
				value: r.name,
				writable: !1
			}), Object.defineProperty(h, Ft, {
				value: c,
				writable: !1
			}), l && Object.defineProperty(h, It, {
				value: l,
				writable: !1
			}), typeof r.encryptionPublicKey != `string` && c === n && Fl(i) && Object.defineProperty(h, Lt, {
				value: ho(i.keyPair.publicKey),
				writable: !1
			}), typeof r.encryptionPublicKey == `string` && Object.defineProperty(h, Lt, {
				value: r.encryptionPublicKey,
				writable: !1
			}), h;
		},
		AbortController: (e) => ad(e, t, n, i, !0),
		AbortSignal: (e) => od(e, t, n, i, !0)
	};
}
async function _d(e, t) {
	return await Rl(e, t);
}
const yd = async (e, t) => {
	let n = {}, r = await Ol(await Bl(e, t), n);
	return await $(n, `deserialize`), { data: r };
};
function bd(e, t = globalThis, n = {}) {
	return Zl(e.data, {
		global: t,
		extraRevivers: {
			...zd(hd(t)),
			...n
		}
	});
}
function xd(e, t = globalThis, n = {}) {
	let { data: r } = e;
	if (!(r instanceof Uint8Array)) return mt(r, {
		...hd(t),
		...n
	});
	let { format: i, payload: a } = F(r);
	if (i === M.DEVALUE_V1) return pt(new TextDecoder().decode(a), {
		...hd(t),
		...n
	});
	throw Error(`Unsupported serialization format: ${i}`);
}
async function Sd(e, t, n, r = [], i = globalThis, a = !1, o = !1, s = !1, c = r, l = !1, u) {
	if (a) return Xs(w(e, Zu(i, r, t, n, o, void 0, c, l, u)));
	try {
		let a = {}, d = await Hl(e, n, {
			global: i,
			stateContext: J.standalone(),
			extraReducers: Rd(Zu(i, r, t, n, o, void 0, c, l, u)),
			compression: s,
			compressionStats: a
		});
		return await $(a, `serialize`), d;
	} catch (e) {
		let t = Su(e), { message: n, hint: r } = Z(`workflow arguments`, t);
		throw new se(n, {
			hint: r,
			cause: t
		});
	}
}
async function Cd(e, t, n, r = globalThis, i = {}, a) {
	return bd(a ?? await yd(e, n), r, i);
}
async function wd(e, t, n, r = globalThis, i = !1, a = !1, o) {
	if (i) return Xs(w(e, $u(r)));
	try {
		let t = {}, i = o ?? { executions: [] }, s = await Jl(e, n, {
			global: r,
			stateContext: J.standalone(),
			extraReducers: Rd($u(r)),
			compression: a,
			compressionStats: t,
			guestCodeStats: i
		});
		return await $(t, `serialize`), await Cu(i), s;
	} catch (e) {
		let t = Su(e), { message: n, hint: r } = Z(`workflow return value`, t);
		throw new se(n, {
			hint: r,
			cause: t
		});
	}
}
async function Td(e, t, n, r = [], i = globalThis, a = {}) {
	let o = {}, s = await Ul(e, n, {
		global: i,
		extraRevivers: {
			...zd(md(i, r, t, n)),
			...a
		},
		compressionStats: o
	});
	return await $(o, `deserialize`), s;
}
async function Ed(e, t, n, r = globalThis, i = !1, a = !1, o) {
	if (i) return Xs(w(e, $u(r), { operations: { identify: Gs } }));
	try {
		let t = {}, i = o ?? { executions: [] }, s = await Jl((Xc(r) === void 0 ? void 0 : Dd(e)) ?? e, n, {
			global: r,
			stateInput: !0,
			extraReducers: Rd($u(r)),
			compression: a,
			compressionStats: t,
			guestCodeStats: i
		});
		return $c(s, Xc(r)), await $(t, `serialize`), await Cu(i), s;
	} catch (e) {
		let t = Su(e), { message: n, hint: r } = Z(`step arguments`, t);
		throw new se(n, {
			hint: r,
			cause: t
		});
	}
}
function Dd(e) {
	if (typeof e != `object` || !e || Array.isArray(e)) return;
	let t = [
		`args`,
		`closureVars`,
		`thisVal`
	], n = {};
	for (let r of Object.keys(e)) {
		if (!t.includes(r)) return;
		let i = Object.getOwnPropertyDescriptor(e, r);
		if (i === void 0 || !(`value` in i)) return;
		n[r] = i.value;
	}
	if (`args` in n) return n.stateRefs = 1, n;
}
async function Od(e, t, n, r = [], i = globalThis, a = {}, o, s, c, l) {
	let u = {}, d = l ?? tl(e), f = d === void 0 && el(e), p = {
		global: i,
		stateContext: d,
		stateInput: !0,
		recoverStateContext: async (e) => {
			let r = await ql(t, n, e);
			return r && f && r.stats.collectedReplayContexts++, r;
		},
		extraRevivers: {
			...zd(gd(i, r, t, n, o, s, c)),
			...a
		},
		compressionStats: u
	}, m = await Yl(e, n, p), h = (p.stateContext ?? new J()).forStep();
	return m?.stateRefs !== 1 && (h.writesRecords = !1), Qc(m, h), await $(u, `deserialize`), m;
}
async function kd(e, t, n, r = [], i = globalThis, a = !1, o = !1, s = !1, c, l = r, u = !1, d) {
	if (a) return Xs(w(e, ed(i, r, t, n, o, c, l, u)));
	try {
		let a = {}, f = await Jl(e, n, {
			global: i,
			stateContext: d,
			extraReducers: Rd(ed(i, r, t, n, o, c, l, u)),
			compression: s,
			compressionStats: a
		});
		return await $(a, `serialize`), f;
	} catch (e) {
		let t = Su(e), { message: n, hint: r } = Z(`step return value`, t);
		throw new se(n, {
			hint: r,
			cause: t
		});
	}
}
async function Ad(e, t, n, r = [], i = globalThis, a = !1) {
	try {
		let o = w(e, ed(i, r, t, n)), s = new TextEncoder().encode(o), c = N(M.DEVALUE_V1, s), l = {}, u = await _d(await Dl(c, a, l), n);
		return await $(l, `serialize`), u;
	} catch (e) {
		let t = Su(e), { message: n, hint: r } = Z(`step error`, t);
		throw new se(n, {
			hint: r,
			cause: t
		});
	}
}
async function jd(e, t, n, r = globalThis, i = {}, a) {
	return xd(a ?? await yd(e, n), r, i);
}
async function Md(e, t, n = !1) {
	try {
		let r = new TextEncoder().encode(w(e)), i = N(M.DEVALUE_V1, r), a = {}, o = await _d(await Dl(i, n, a), t);
		return await $(a, `serialize`), o;
	} catch (e) {
		let t = Su(e), { message: n, hint: r } = Z(`dynamic workflow code`, t);
		throw new se(n, {
			hint: r,
			cause: t
		});
	}
}
async function Nd(e, t, n = {}) {
	if (t !== void 0 || n.encryptionRequired === !0) {
		let t = P(e);
		if (t !== M.ENCRYPTED) throw new se(`Dynamic workflow code must be encrypted with the run's key ("${M.ENCRYPTED}"), but the stored payload is ${t ? `"${t}"` : `not a recognized format`}.`);
	}
	let r = {}, i = await Ol(await Bl(e, t), r);
	if (await $(r, `deserialize`), !(i instanceof Uint8Array)) throw new se(`Dynamic workflow code did not decode to binary data.`);
	let { format: a, payload: o } = F(i);
	if (a !== M.DEVALUE_V1) throw new se(`Unsupported serialization format for dynamic workflow code: ${a}`);
	let s;
	try {
		s = pt(new TextDecoder().decode(o));
	} catch (e) {
		throw new se(`Dynamic workflow code payload is not valid devalue.`, { cause: e });
	}
	if (typeof s != `string`) throw new se(`Dynamic workflow code decoded to ${typeof s}, expected a string.`);
	return s;
}
async function Pd(e, t, n, r = globalThis, i = !1) {
	try {
		let t = w(e, $u(r)), a = new TextEncoder().encode(t), o = N(M.DEVALUE_V1, a), s = {}, c = await _d(await Dl(o, i, s), n);
		return await $(s, `serialize`), c;
	} catch (e) {
		let t = Su(e), { message: n, hint: r } = Z(`run error`, t);
		throw new se(n, {
			hint: r,
			cause: t
		});
	}
}
async function Fd(e, t, n, r = [], i = globalThis, a = {}, o) {
	let s = {}, c = await Ol(await Bl(e, n), s);
	if (await $(s, `deserialize`), !(c instanceof Uint8Array)) return mt(c, {
		...md(i, r, t, n, o),
		...a
	});
	let { format: l, payload: u } = F(c);
	if (l === M.DEVALUE_V1) return pt(new TextDecoder().decode(u), {
		...md(i, r, t, n, o),
		...a
	});
	throw Error(`Unsupported serialization format: ${l}`);
}
async function Id(e, t, n, r = globalThis, i = {}, a) {
	return bd(a ?? await yd(e, n), r, i);
}
const Ld = [
	`ReadableStream`,
	`WritableStream`,
	`Request`,
	`Response`,
	`StepFunction`,
	`AbortController`,
	`AbortSignal`
];
function Rd(e) {
	let t = {};
	for (let n of Ld) n in e && (t[n] = e[n]);
	return t;
}
function zd(e) {
	let t = {};
	for (let n of Ld) n in e && (t[n] = e[n]);
	return t;
}
export { $a, $i, $l, $n, $r, $t$1 as $t, $u, Aa, Ad, Ai, An, An$1, Ar, At, Bi, Bl, Bn, Bn$1, Br, Bt, Bt$1, Bu, Cd, Ci, Cn, Cr, Ct, Dc, Di, Dl, Dn, Dn$1, Dr, Dt, E$1 as E, Ed, Ei, En, En$1, Eo, Er, Et, Eu, F, Fa, Fd, Fe$1 as Fe, Fi, Fl, Fn, Fn$1, Fr, Ft, Ft$1, Gi, Gn, Gr, Gt$1 as Gt, Ha, Hn, Hr, Hs, Ht$1 as Ht, Ia, Id, Ii, Il, In, Ir, It, It$1, J, J$1, Ji, Jn, Jr, Ki, Kn, Ko, Kr, Ks, Le$1 as Le, Li, Ln, Lr, Ls, Lt, Lt$1, M, Ma, Md, Me$1 as Me, Mi, Ml, Mn, Mr, Mt, N, Nd, Ni, Nl, Nn, Nn$1, No, Nr, Nt$1 as Nt, Nu, Od, Oi, Ol, On, On$1, Or, Ot, Ou, P, Pa, Pd, Pi, Pl, Pn, Pn$1, Pr, Pt$1 as Pt, Q, Qa, Qi, Qn, Qr, Qt$1 as Qt, Ri, Rl, Rn, Ro, Rr, Rs, Rt$1 as Rt, Sa, Sd, Se, Si, Sn, Sr, St, T, T$1, Td, Ti, Tn, Tr, Tu, Ua, Un, Ur, Ut$1 as Ut, Ve$1 as Ve, Vn, Vr, Vt, We$1 as We, Wl, Wn, Wr, Wt$1 as Wt, Wu, X$1 as X, Xa, Xi, Xn, Xr, Xt, Y$1 as Y, Ya, Yc, Yi, Yn, Yr, Z, Za, Zc, Zi, Zn, Zr, Zu, _a, _d, _e, _i, _n, _r, ae, ai, an$1 as an, ar, b, ba, bd, bi, bn, br, bt, bt$1, c, cd, ci, cr, da, dd, de, di, dr, dt$1 as dt, du, e, ea, ei, eo, er, eu, f$1 as f, fa, fd, fi, fr, g, ga, gi, gn, gr, gt$1 as gt, gu, hd, hi, hn$1 as hn, ho, hr, hu, ii, il, io, ir, ja, jd, ji, jl, jn, jn$1, jo, jr, jt, k$1 as k, ka, kd, ki, kn, kr, kt, ku, l, la, li, lo, lr, lt$1 as lt, lu, ma, md, mi, mn$1 as mn, mr, ni, nl, nn, nr, oe, oi, on, or, p, pa, pe, pi, pn$1 as pn, pr, pu, qi, qn, qr, ri, rl, rn, rn$1, rr, ru, s, s$1, sd, si, sr, td, ti, tl, tn$1 as tn, tr, tu, u$1 as u, ua, ud, ui, ur, va, ve$1 as ve, vi, vn, vr, vu, w$1 as w, wd, wi, wn, wr, xd, xe, xi, xn, xr, xt, xu, ya, yd, ye$1 as ye, yi, yn, yr, yu, za, ze$1 as ze, zi, zn, zn$1, zr };
