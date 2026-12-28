var e = Object.create;
var t = Object.defineProperty;
var n = Object.getOwnPropertyDescriptor;
var r = Object.getOwnPropertyNames;
var i = Object.getPrototypeOf;
var a = Object.prototype.hasOwnProperty;
var o = (e, t) => () => (t || (e((t = { exports: {} }).exports, t, t.exports), e = null), t.exports);
var s = (e, i, o, s) => {
	if (i && typeof i == `object` || typeof i == `function`) for (var c = r(i), l = 0, u = c.length, d; l < u; l++) d = c[l], !a.call(e, d) && d !== o && t(e, d, {
		get: ((e) => i[e]).bind(null, d),
		enumerable: !(s = n(i, d)) || s.enumerable
	});
	return e;
};
var c = (n, r, o) => (o = n == null ? {} : e(i(n)), s(r || !n || !n.__esModule || !a.call(n, `default`) ? t(o, `default`, {
	value: n,
	enumerable: !0
}) : o, n));
function l(e, t, n) {
	return n === 1 ? e : t;
}
var u = c(o(((e, t) => {
	var n = 1e3, r = n * 60, i = r * 60, a = i * 24, o = a * 7, s = a * 365.25;
	t.exports = function(e, t) {
		t ||= {};
		var n = typeof e;
		if (n === `string` && e.length > 0) return c(e);
		if (n === `number` && isFinite(e)) return t.long ? u(e) : l(e);
		throw Error(`val is not a non-empty string or a valid number. val=` + JSON.stringify(e));
	};
	function c(e) {
		if (e = String(e), !(e.length > 100)) {
			var t = /^(-?(?:\d+)?\.?\d+) *(milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/i.exec(e);
			if (t) {
				var c = parseFloat(t[1]);
				switch ((t[2] || `ms`).toLowerCase()) {
					case `years`:
					case `year`:
					case `yrs`:
					case `yr`:
					case `y`: return c * s;
					case `weeks`:
					case `week`:
					case `w`: return c * o;
					case `days`:
					case `day`:
					case `d`: return c * a;
					case `hours`:
					case `hour`:
					case `hrs`:
					case `hr`:
					case `h`: return c * i;
					case `minutes`:
					case `minute`:
					case `mins`:
					case `min`:
					case `m`: return c * r;
					case `seconds`:
					case `second`:
					case `secs`:
					case `sec`:
					case `s`: return c * n;
					case `milliseconds`:
					case `millisecond`:
					case `msecs`:
					case `msec`:
					case `ms`: return c;
					default: return;
				}
			}
		}
	}
	function l(e) {
		var t = Math.abs(e);
		return t >= a ? Math.round(e / a) + `d` : t >= i ? Math.round(e / i) + `h` : t >= r ? Math.round(e / r) + `m` : t >= n ? Math.round(e / n) + `s` : e + `ms`;
	}
	function u(e) {
		var t = Math.abs(e);
		return t >= a ? d(e, t, a, `day`) : t >= i ? d(e, t, i, `hour`) : t >= r ? d(e, t, r, `minute`) : t >= n ? d(e, t, n, `second`) : e + ` ms`;
	}
	function d(e, t, n, r) {
		var i = t >= n * 1.5;
		return Math.round(e / n) + ` ` + r + (i ? `s` : ``);
	}
}))(), 1);
function d(e) {
	let t = f(e);
	if (Number.isNaN(t.getTime())) throw Error(typeof e == `object` ? `Invalid date: the Date object does not hold a valid time.` : `Invalid duration: ${JSON.stringify(e)} ends past the latest time a Date can represent.`);
	return t;
}
function f(e) {
	if (typeof e == `string`) {
		let t = (0, u.default)(e);
		if (typeof t != `number` || t < 0) throw Error(`Invalid duration: "${e}". Expected a valid duration string like "1s", "1m", "1h", etc.`);
		return new Date(Date.now() + t);
	}
	if (typeof e == `number`) {
		if (e < 0 || !Number.isFinite(e)) throw Error(`Invalid duration: ${e}. Expected a non-negative finite number of milliseconds.`);
		return new Date(Date.now() + e);
	}
	if (e instanceof Date || e && typeof e == `object` && typeof e.getTime == `function`) return e instanceof Date ? e : new Date(e.getTime());
	throw Error(`Invalid duration parameter. Expected a duration string, number (milliseconds), or Date object.`);
}
const p = {
	USER_ERROR: `USER_ERROR`,
	RUNTIME_ERROR: `RUNTIME_ERROR`,
	CORRUPTED_EVENT_LOG: `CORRUPTED_EVENT_LOG`,
	REPLAY_DIVERGENCE: `REPLAY_DIVERGENCE`,
	MAX_DELIVERIES_EXCEEDED: `MAX_DELIVERIES_EXCEEDED`,
	MAX_EVENTS_EXCEEDED: `MAX_EVENTS_EXCEEDED`,
	REPLAY_TIMEOUT: `REPLAY_TIMEOUT`,
	STREAM_ERROR: `STREAM_ERROR`,
	WORLD_CONTRACT_ERROR: `WORLD_CONTRACT_ERROR`,
	DEPLOYMENT_MISMATCH: `DEPLOYMENT_MISMATCH`,
	WORKFLOW_NOT_REGISTERED: `WORKFLOW_NOT_REGISTERED`
};
function m(e) {
	return typeof e == `object` && !!e && `name` in e && `message` in e;
}
function h(e, t) {
	if (t.length === 0) return e;
	let n = [e];
	return t.forEach((e, r) => {
		let i = r === t.length - 1, a = i ? `╰▶ ` : `├▶ `, o = i ? `   ` : `│  `;
		`${e.label}: ${e.value}`.split(`
`).forEach((e, t) => {
			n.push(`${t === 0 ? a : o}${e}`);
		});
	}), n.join(`
`);
}
function g(e, t) {
	let n = [];
	return e && n.push({
		label: `hint`,
		value: e
	}), t && n.push({
		label: `docs`,
		value: `https://workflow-sdk.dev/err/${t}`
	}), n;
}
function _(e, t) {
	return h(e, g(t.hint, t.slug));
}
const y = {
	NODE_JS_MODULE_IN_WORKFLOW: `node-js-module-in-workflow`,
	START_INVALID_WORKFLOW_FUNCTION: `start-invalid-workflow-function`,
	SERIALIZATION_FAILED: `serialization-failed`,
	WEBHOOK_INVALID_RESPOND_WITH_VALUE: `webhook-invalid-respond-with-value`,
	WEBHOOK_RESPONSE_NOT_SENT: `webhook-response-not-sent`,
	FETCH_IN_WORKFLOW_FUNCTION: `fetch-in-workflow`,
	TIMEOUT_FUNCTIONS_IN_WORKFLOW: `timeout-in-workflow`,
	HOOK_CONFLICT: `hook-conflict`,
	HOOK_FORCE_CLAIMED: `hook-force-claimed`,
	RATE_LIMIT_MAX_WAIT: `rate-limit-max-wait`,
	CORRUPTED_EVENT_LOG: `corrupted-event-log`,
	REPLAY_DIVERGENCE: `replay-divergence`,
	STEP_NOT_REGISTERED: `step-not-registered`,
	WORKFLOW_NOT_REGISTERED: `workflow-not-registered`,
	RUNTIME_DECRYPTION_FAILED: `runtime-decryption-failed`,
	DEPLOYMENT_MISMATCH: `deployment-mismatch`,
	MAX_EVENTS_EXCEEDED: `max-events-exceeded`,
	REPLAY_TIMEOUT: `replay-timeout`
};
var b = class extends Error {
	cause;
	constructor(e, t) {
		let n = h(e, g(void 0, t?.slug));
		super(n, { cause: t?.cause }), t?.cause !== void 0 && (this.cause = t.cause), t?.cause instanceof Error && (this.stack = `${this.stack}\nCaused by: ${t.cause.stack}`);
	}
	static is(e) {
		return m(e) && e.name === `WorkflowError`;
	}
};
var x = class extends b {
	status;
	code;
	url;
	retryAfter;
	field;
	reason;
	constructor(e, t) {
		super(e, { cause: t?.cause }), this.name = `WorkflowWorldError`, this.status = t?.status, this.code = t?.code, this.url = t?.url, this.retryAfter = t?.retryAfter, this.field = t?.field, this.reason = t?.reason;
	}
	static is(e) {
		return m(e) && e.name === `WorkflowWorldError`;
	}
};
var C = class extends b {
	runId;
	stage;
	constructor(e, t, n) {
		let r = m(n) ? n.message : n === void 0 ? `unknown error` : String(n);
		super(`Could not confirm whether workflow run "${e}" was ${t === `queue` ? `queued` : `admitted`}: ${r}. Retrying with the same hook token is safe while the token is held: it never admits a second run while the first one holds it.`, { cause: n }), this.name = `WorkflowStartError`, this.runId = e, this.stage = t;
	}
	static is(e) {
		return m(e) && e.name === `WorkflowStartError`;
	}
};
var T = class extends b {
	fatal = !0;
	constructor(e, t) {
		super(h(e, [{
			label: `hint`,
			value: "Set the WORKFLOW_EXPERIMENTAL_DYNAMIC_WORKFLOWS=1 environment variable on your project, then redeploy (or restart your dev server) so the new value takes effect."
		}, {
			label: `docs`,
			value: `https://workflow-sdk.dev/docs/advanced/dynamic-workflows#enabling-dynamic-workflows`
		}]), { cause: t?.cause }), this.name = `DynamicWorkflowsNotEnabledError`;
	}
	static is(e) {
		return m(e) && e.name === `DynamicWorkflowsNotEnabledError`;
	}
};
var E = class extends b {
	fatal = !0;
	runId;
	errorCode;
	constructor(e, t, n = {}) {
		let r = t instanceof Error ? t.message : typeof t == `string` ? t : t && typeof t == `object` && `message` in t ? String(t.message) : `Unknown error`;
		super(`Workflow run "${e}" failed: ${r}`, { cause: t }), this.name = `WorkflowRunFailedError`, this.runId = e, n.errorCode !== void 0 && (this.errorCode = n.errorCode);
	}
	static is(e) {
		return m(e) && e.name === `WorkflowRunFailedError`;
	}
};
var D = class extends b {
	runId;
	status;
	constructor(e, t) {
		super(`Workflow run "${e}" has not completed`, {}), this.name = `WorkflowRunNotCompletedError`, this.runId = e, this.status = t;
	}
	static is(e) {
		return m(e) && e.name === `WorkflowRunNotCompletedError`;
	}
};
var O = class extends b {
	constructor(e, t) {
		super(e, { ...t }), this.name = `WorkflowRuntimeError`;
	}
	static is(e) {
		return m(e) && e.name === `WorkflowRuntimeError`;
	}
};
var ne = class extends O {
	constructor(e, t) {
		super(e, {
			...t,
			slug: y.CORRUPTED_EVENT_LOG
		}), this.name = `CorruptedEventLogError`;
	}
	static is(e) {
		return m(e) && e.name === `CorruptedEventLogError`;
	}
};
var re = class extends O {
	eventId;
	constructor(e, t) {
		super(e, {
			...t,
			slug: y.REPLAY_DIVERGENCE
		}), this.name = `ReplayDivergenceError`, this.eventId = t.eventId;
	}
	static is(e) {
		return m(e) && e.name === `ReplayDivergenceError` && typeof e.eventId == `string`;
	}
};
var ie = class extends b {
	eventCount;
	limit;
	eventCountIsLowerBound;
	constructor(e, t, n) {
		let r = n?.eventCountIsLowerBound === !0;
		super(_(r ? `Workflow exceeded the maximum of ${t} events per run (its event log holds at least ${e} events)` : `Workflow exceeded the maximum of ${t} events per run`, {
			hint: `Run long-running workflows on the QuickJS VM with snapshotting by setting WORKFLOW_VM=quickjs in the environment that starts runs. Snapshotted QuickJS runs resume without replaying the full event log and are exempt from the default per-run event limit. Runs keep the VM they started with. Alternatively, split the work into child workflows.`,
			slug: n?.slug ?? y.MAX_EVENTS_EXCEEDED
		}), { cause: n?.cause }), this.name = `MaxEventsExceededError`, this.eventCount = e, this.limit = t, this.eventCountIsLowerBound = r;
	}
	static is(e) {
		return m(e) && e.name === `MaxEventsExceededError`;
	}
};
var k = class extends O {
	constructor(e, t) {
		super(e, {
			cause: t?.cause,
			slug: y.RUNTIME_DECRYPTION_FAILED
		}), this.name = `RuntimeDecryptionError`, t?.context !== void 0 && (this.context = t.context);
	}
	static is(e) {
		return m(e) && e.name === `RuntimeDecryptionError`;
	}
};
var ae = class extends O {
	fatal = !0;
	constructor(e, t) {
		super(e, { cause: t?.cause }), this.name = `EncryptionKeyLookupError`;
	}
	static is(e) {
		return m(e) && e.name === `EncryptionKeyLookupError`;
	}
};
var se = class extends b {
	hint;
	fatal = !0;
	constructor(e, t) {
		let n = h(e, g(t?.hint, void 0));
		super(n, { cause: t?.cause }), this.name = `SerializationError`, this.hint = t?.hint;
	}
	static is(e) {
		return m(e) && e.name === `SerializationError`;
	}
};
var ce = class extends O {
	stepName;
	constructor(e) {
		super(`Step "${e}" is not registered in the current deployment. This usually indicates a build or bundling issue that caused the step to not be included in the deployment.`, { slug: y.STEP_NOT_REGISTERED }), this.name = `StepNotRegisteredError`, this.stepName = e;
	}
	static is(e) {
		return m(e) && e.name === `StepNotRegisteredError`;
	}
};
var le = class extends O {
	workflowName;
	constructor(e) {
		super(`Workflow "${e}" is not registered in the current deployment. This usually means a run was started against a deployment that does not have this workflow, or there was a build/bundling issue.`, { slug: y.WORKFLOW_NOT_REGISTERED }), this.name = `WorkflowNotRegisteredError`, this.workflowName = e;
	}
	static is(e) {
		return m(e) && e.name === `WorkflowNotRegisteredError`;
	}
};
var ue = class extends O {
	runId;
	expectedDeploymentId;
	actualDeploymentId;
	recoveryAttempts;
	constructor(e, t, n, r) {
		let i = r?.recoveryAttempts ?? 0, a = i > 0 ? ` The runtime re-routed the message to "${t}" ${i} ${l(`time`, `times`, i)} and it kept arriving elsewhere, so the run was stopped to protect against code-skew errors.` : ` The run was stopped to protect against code-skew errors.`;
		super(`Workflow run "${e}" is pinned to deployment "${t}", but was received by deployment "${n}".${a} Verify that the run's deployment is still available and that queue callbacks are routed to it.`, {
			slug: y.DEPLOYMENT_MISMATCH,
			cause: r?.cause
		}), this.name = `WorkflowDeploymentMismatchError`, this.runId = e, this.expectedDeploymentId = t, this.actualDeploymentId = n, this.recoveryAttempts = i;
	}
	static is(e) {
		return m(e) && e.name === `WorkflowDeploymentMismatchError`;
	}
};
var A = class extends b {
	runId;
	constructor(e) {
		super(`Workflow run "${e}" not found`, {}), this.name = `WorkflowRunNotFoundError`, this.runId = e;
	}
	static is(e) {
		return m(e) && e.name === `WorkflowRunNotFoundError`;
	}
};
var j = class extends b {
	token;
	conflictingRunId;
	kind;
	constructor(e, t, n) {
		super(n?.kind === `start` ? `No run was created: workflow run "${t}" already owns this hook token` : `Hook token "${e}" is already in use by another workflow${t ? ` (run "${t}")` : ``}`, { slug: y.HOOK_CONFLICT }), this.name = `HookConflictError`, this.token = e, t !== void 0 && (this.conflictingRunId = t), n?.kind !== void 0 && (this.kind = n.kind);
	}
	static is(e) {
		return m(e) && e.name === `HookConflictError`;
	}
};
var M = class extends b {
	token;
	claimedByRunId;
	claimedByHookId;
	constructor(e, t, n) {
		super(`Hook token "${e}" was force-claimed by another workflow (run "${t}")`, { slug: y.HOOK_FORCE_CLAIMED }), this.name = `HookForceClaimedError`, this.token = e, this.claimedByRunId = t, n !== void 0 && (this.claimedByHookId = n);
	}
	static is(e) {
		return m(e) && e.name === `HookForceClaimedError`;
	}
};
var N = class extends b {
	key;
	wouldAcquireAt;
	constructor(e, t) {
		super(`Rate limit "${e}" has no slot within the call's maxWait` + (t ? ` (next slot at ${t.toISOString()})` : ``), { slug: y.RATE_LIMIT_MAX_WAIT }), this.name = `RateLimitMaxWaitError`, this.key = e, t !== void 0 && (this.wouldAcquireAt = t);
	}
	static is(e) {
		return m(e) && e.name === `RateLimitMaxWaitError`;
	}
};
var P = class extends b {
	token;
	constructor(e) {
		super(`Hook not found`, {}), this.name = `HookNotFoundError`, this.token = e;
	}
	static is(e) {
		return m(e) && e.name === `HookNotFoundError`;
	}
};
var F = class extends x {
	constructor(e, t) {
		super(e, t), this.name = `EntityConflictError`;
	}
	static is(e) {
		return m(e) && e.name === `EntityConflictError`;
	}
};
function L(e) {
	return F.is(e) && e.code === `run-already-started`;
}
var R = class extends x {
	runId;
	runStatus;
	expiredAt;
	constructor(e, t, n, r) {
		super(e, {
			status: 410,
			code: `run-expired`
		}), this.runId = t, this.runStatus = n, this.expiredAt = r, this.name = `RunExpiredError`;
	}
	static is(e) {
		return m(e) && e.name === `RunExpiredError`;
	}
};
var z = class extends x {
	constructor(e, t) {
		super(e, {
			code: p.STREAM_ERROR,
			cause: t?.cause,
			url: t?.url,
			status: t?.status
		}), this.name = `StreamError`;
	}
	static is(e) {
		return m(e) && e.name === `StreamError`;
	}
};
var B = class extends x {
	runId;
	streamId;
	expiredAt;
	constructor(e, t, n, r) {
		super(e, {
			status: 410,
			code: `stream-expired`
		}), this.runId = t, this.streamId = n, this.expiredAt = r, this.name = `StreamExpiredError`;
	}
	static is(e) {
		return m(e) && e.name === `StreamExpiredError`;
	}
};
var V = class extends x {
	constructor(e, t) {
		super(e, { retryAfter: t?.retryAfter }), this.name = `TooEarlyError`;
	}
	static is(e) {
		return m(e) && e.name === `TooEarlyError`;
	}
};
var H = class extends x {
	retryAfter;
	constructor(e, t) {
		super(e), this.name = `ThrottleError`, this.retryAfter = t?.retryAfter;
	}
	static is(e) {
		return m(e) && e.name === `ThrottleError`;
	}
};
var de = class extends x {
	details;
	constructor(e, t) {
		super(e, {
			status: 412,
			retryAfter: t?.retryAfter
		}), this.name = `PreconditionFailedError`, this.details = t?.details;
	}
	static is(e) {
		return m(e) && e.name === `PreconditionFailedError`;
	}
};
var fe = class extends x {
	seq;
	seqInBand;
	constructor(e, t) {
		super(e, {
			status: 412,
			code: "in-band-superseded"
		}), this.name = `InBandSupersededError`, this.seq = t?.seq, this.seqInBand = t?.seqInBand;
	}
	static is(e) {
		return m(e) && e.name === `InBandSupersededError`;
	}
};
var pe = class extends b {
	fatal = !0;
	runId;
	constructor(e) {
		super(`Workflow run "${e}" cancelled`, {}), this.name = `WorkflowRunCancelledError`, this.runId = e;
	}
	static is(e) {
		return m(e) && e.name === `WorkflowRunCancelledError`;
	}
};
var me = class extends b {
	runSpecVersion;
	worldSpecVersion;
	constructor(e, t) {
		super(`Run requires spec version ${e}, but world supports version ${t}. Please upgrade 'workflow' package.`), this.name = `RunNotSupportedError`, this.runSpecVersion = e, this.worldSpecVersion = t;
	}
	static is(e) {
		return m(e) && e.name === `RunNotSupportedError`;
	}
};
var W = class extends Error {
	fatal = !0;
	constructor(e) {
		super(e), this.name = `FatalError`;
	}
	static is(e) {
		return m(e) ? e.name === `FatalError` || e.fatal === !0 : !1;
	}
};
var G = class extends Error {
	retryAfter;
	constructor(e, t = {}) {
		super(e), this.name = `RetryableError`, this.retryAfter = t.retryAfter === void 0 ? new Date(Date.now() + 1e3) : d(t.retryAfter);
	}
	static is(e) {
		return m(e) && e.name === `RetryableError`;
	}
};
const K = Symbol.for(`@workflow/errors//FatalError`);
const q = Symbol.for(`@workflow/errors//RetryableError`);
const J = Symbol.for(`@workflow/errors//HookConflictError`);
const Y = Symbol.for(`@workflow/errors//HookForceClaimedError`);
const X = Symbol.for(`@workflow/errors//RateLimitMaxWaitError`);
const Z = Symbol.for(`@workflow/errors//RuntimeDecryptionError`);
const Q = Symbol.for(`@workflow/errors//StreamError`);
const $ = Symbol.for(`@workflow/errors//WorkflowStartError`);
typeof globalThis < `u` && (Object.hasOwn(globalThis, K) || Object.defineProperty(globalThis, K, {
	value: W,
	writable: !1,
	enumerable: !1,
	configurable: !1
}), Object.hasOwn(globalThis, q) || Object.defineProperty(globalThis, q, {
	value: G,
	writable: !1,
	enumerable: !1,
	configurable: !1
}), Object.hasOwn(globalThis, J) || Object.defineProperty(globalThis, J, {
	value: j,
	writable: !1,
	enumerable: !1,
	configurable: !1
}), Object.hasOwn(globalThis, Y) || Object.defineProperty(globalThis, Y, {
	value: M,
	writable: !1,
	enumerable: !1,
	configurable: !1
}), Object.hasOwn(globalThis, X) || Object.defineProperty(globalThis, X, {
	value: N,
	writable: !1,
	enumerable: !1,
	configurable: !1
}), Object.hasOwn(globalThis, Z) || Object.defineProperty(globalThis, Z, {
	value: k,
	writable: !1,
	enumerable: !1,
	configurable: !1
}), Object.hasOwn(globalThis, Q) || Object.defineProperty(globalThis, Q, {
	value: z,
	writable: !1,
	enumerable: !1,
	configurable: !1
}), Object.hasOwn(globalThis, $) || Object.defineProperty(globalThis, $, {
	value: C,
	writable: !1,
	enumerable: !1,
	configurable: !1
}));
export { A, B, C, D, E, F, G, H, L, M, N, O, P, R, T, V, W, _, ae, ce, de, fe, ie, j, k, le, me, ne, p, pe, re, se, ue, x, y, z };
