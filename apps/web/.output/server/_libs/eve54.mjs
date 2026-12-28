import { c, d, p } from "./eve7.mjs";
import "./eve55.mjs";
import { n as n$3, t as t$3 } from "./eve56.mjs";
import { t as t$4 } from "./eve57.mjs";
import { Fc } from "./eve21.mjs";
import { require_undici } from "./undici.mjs";
import { setTimeout as setTimeout$1 } from "node:timers/promises";
import n$2, { dirname, resolve } from "path";
import { createWriteStream } from "fs";
import y from "os";
import { Readable, Writable } from "stream";
import m from "zlib";
import { StringDecoder } from "node:string_decoder";
import { pipeline } from "stream/promises";
import { mkdir } from "fs/promises";
import * as ee from "node:constants";
var t$2 = c(((e, t) => {
	function n(e, t) {
		typeof t == `boolean` && (t = { forever: t }), this._originalTimeouts = JSON.parse(JSON.stringify(e)), this._timeouts = e, this._options = t || {}, this._maxRetryTime = t && t.maxRetryTime || 1 / 0, this._fn = null, this._errors = [], this._attempts = 1, this._operationTimeout = null, this._operationTimeoutCb = null, this._timeout = null, this._operationStart = null, this._timer = null, this._options.forever && (this._cachedTimeouts = this._timeouts.slice(0));
	}
	t.exports = n, n.prototype.reset = function() {
		this._attempts = 1, this._timeouts = this._originalTimeouts.slice(0);
	}, n.prototype.stop = function() {
		this._timeout && clearTimeout(this._timeout), this._timer && clearTimeout(this._timer), this._timeouts = [], this._cachedTimeouts = null;
	}, n.prototype.retry = function(e) {
		if (this._timeout && clearTimeout(this._timeout), !e) return !1;
		var t = (/* @__PURE__ */ new Date()).getTime();
		if (e && t - this._operationStart >= this._maxRetryTime) return this._errors.push(e), this._errors.unshift(Error(`RetryOperation timeout occurred`)), !1;
		this._errors.push(e);
		var n = this._timeouts.shift();
		if (n === void 0) {
			if (this._cachedTimeouts) this._errors.splice(0, this._errors.length - 1), n = this._cachedTimeouts.slice(-1);
			else return !1;
		}
		var r = this;
		return this._timer = setTimeout(function() {
			r._attempts++, r._operationTimeoutCb && (r._timeout = setTimeout(function() {
				r._operationTimeoutCb(r._attempts);
			}, r._operationTimeout), r._options.unref && r._timeout.unref()), r._fn(r._attempts);
		}, n), this._options.unref && this._timer.unref(), !0;
	}, n.prototype.attempt = function(e, t) {
		this._fn = e, t && (t.timeout && (this._operationTimeout = t.timeout), t.cb && (this._operationTimeoutCb = t.cb));
		var n = this;
		this._operationTimeoutCb && (this._timeout = setTimeout(function() {
			n._operationTimeoutCb();
		}, n._operationTimeout)), this._operationStart = (/* @__PURE__ */ new Date()).getTime(), this._fn(this._attempts);
	}, n.prototype.try = function(e) {
		console.log(`Using RetryOperation.try() is deprecated`), this.attempt(e);
	}, n.prototype.start = function(e) {
		console.log(`Using RetryOperation.start() is deprecated`), this.attempt(e);
	}, n.prototype.start = n.prototype.try, n.prototype.errors = function() {
		return this._errors;
	}, n.prototype.attempts = function() {
		return this._attempts;
	}, n.prototype.mainError = function() {
		if (this._errors.length === 0) return null;
		for (var e = {}, t = null, n = 0, r = 0; r < this._errors.length; r++) {
			var i = this._errors[r], a = i.message, o = (e[a] || 0) + 1;
			e[a] = o, o >= n && (t = i, n = o);
		}
		return t;
	};
}));
var n$1 = c(((e) => {
	var n = t$2();
	e.operation = function(t) {
		return new n(e.timeouts(t), {
			forever: t && (t.forever || t.retries === 1 / 0),
			unref: t && t.unref,
			maxRetryTime: t && t.maxRetryTime
		});
	}, e.timeouts = function(e) {
		if (e instanceof Array) return [].concat(e);
		var t = {
			retries: 10,
			factor: 2,
			minTimeout: 1e3,
			maxTimeout: 1 / 0,
			randomize: !1
		};
		for (var n in e) t[n] = e[n];
		if (t.minTimeout > t.maxTimeout) throw Error(`minTimeout is greater than maxTimeout`);
		for (var r = [], i = 0; i < t.retries; i++) r.push(this.createTimeout(i, t));
		return e && e.forever && !r.length && r.push(this.createTimeout(i, t)), r.sort(function(e, t) {
			return e - t;
		}), r;
	}, e.createTimeout = function(e, t) {
		var n = t.randomize ? Math.random() + 1 : 1, r = Math.round(n * Math.max(t.minTimeout, 1) * t.factor ** +e);
		return r = Math.min(r, t.maxTimeout), r;
	}, e.wrap = function(t, n, r) {
		if (n instanceof Array && (r = n, n = null), !r) for (var i in r = [], t) typeof t[i] == `function` && r.push(i);
		for (var a = 0; a < r.length; a++) {
			var o = r[a], s = t[o];
			t[o] = function(r) {
				var i = e.operation(n), a = Array.prototype.slice.call(arguments, 1), o = a.pop();
				a.push(function(e) {
					i.retry(e) || (e && (arguments[0] = i.mainError()), o.apply(this, arguments));
				}), i.attempt(function() {
					r.apply(t, a);
				});
			}.bind(t, s), t[o].options = n;
		}
	};
}));
var r = c(((e, t) => {
	t.exports = n$1();
}));
var n = c(((e, n) => {
	var r$1 = r();
	function i(e, t) {
		function n(n, i) {
			var a = t || {}, o;
			`randomize` in a || (a.randomize = !0), o = r$1.operation(a);
			function s(e) {
				i(e || Error(`Aborted`));
			}
			function c(e, t) {
				e.bail ? s(e) : o.retry(e) ? a.onRetry && a.onRetry(e, t) : i(o.mainError());
			}
			function l(t) {
				var r;
				try {
					r = e(s, t);
				} catch (e) {
					c(e, t);
					return;
				}
				Promise.resolve(r).then(n).catch(function(e) {
					c(e, t);
				});
			}
			o.attempt(l);
		}
		return new Promise(n);
	}
	n.exports = i;
}));
var t$1 = c(((e, t) => {
	let n = process || {}, r = n.argv || [], i = n.env || {}, a = !(i.NO_COLOR || r.includes(`--no-color`)) && (!!i.FORCE_COLOR || r.includes(`--color`) || n.platform === `win32` || (n.stdout || {}).isTTY && i.TERM !== `dumb` || !!i.CI), o = (e, t, n = e) => (r) => {
		let i = `` + r, a = i.indexOf(t, e.length);
		return ~a ? e + s(i, t, n, a) + t : e + i + t;
	}, s = (e, t, n, r) => {
		let i = ``, a = 0;
		do
			i += e.substring(a, r) + n, a = r + t.length, r = e.indexOf(t, a);
		while (~r);
		return i + e.substring(a);
	}, c = (e = a) => {
		let t = e ? o : () => String;
		return {
			isColorSupported: e,
			reset: t(`\x1B[0m`, `\x1B[0m`),
			bold: t(`\x1B[1m`, `\x1B[22m`, `\x1B[22m\x1B[1m`),
			dim: t(`\x1B[2m`, `\x1B[22m`, `\x1B[22m\x1B[2m`),
			italic: t(`\x1B[3m`, `\x1B[23m`),
			underline: t(`\x1B[4m`, `\x1B[24m`),
			inverse: t(`\x1B[7m`, `\x1B[27m`),
			hidden: t(`\x1B[8m`, `\x1B[28m`),
			strikethrough: t(`\x1B[9m`, `\x1B[29m`),
			black: t(`\x1B[30m`, `\x1B[39m`),
			red: t(`\x1B[31m`, `\x1B[39m`),
			green: t(`\x1B[32m`, `\x1B[39m`),
			yellow: t(`\x1B[33m`, `\x1B[39m`),
			blue: t(`\x1B[34m`, `\x1B[39m`),
			magenta: t(`\x1B[35m`, `\x1B[39m`),
			cyan: t(`\x1B[36m`, `\x1B[39m`),
			white: t(`\x1B[37m`, `\x1B[39m`),
			gray: t(`\x1B[90m`, `\x1B[39m`),
			bgBlack: t(`\x1B[40m`, `\x1B[49m`),
			bgRed: t(`\x1B[41m`, `\x1B[49m`),
			bgGreen: t(`\x1B[42m`, `\x1B[49m`),
			bgYellow: t(`\x1B[43m`, `\x1B[49m`),
			bgBlue: t(`\x1B[44m`, `\x1B[49m`),
			bgMagenta: t(`\x1B[45m`, `\x1B[49m`),
			bgCyan: t(`\x1B[46m`, `\x1B[49m`),
			bgWhite: t(`\x1B[47m`, `\x1B[49m`),
			blackBright: t(`\x1B[90m`, `\x1B[39m`),
			redBright: t(`\x1B[91m`, `\x1B[39m`),
			greenBright: t(`\x1B[92m`, `\x1B[39m`),
			yellowBright: t(`\x1B[93m`, `\x1B[39m`),
			blueBright: t(`\x1B[94m`, `\x1B[39m`),
			magentaBright: t(`\x1B[95m`, `\x1B[39m`),
			cyanBright: t(`\x1B[96m`, `\x1B[39m`),
			whiteBright: t(`\x1B[97m`, `\x1B[39m`),
			bgBlackBright: t(`\x1B[100m`, `\x1B[49m`),
			bgRedBright: t(`\x1B[101m`, `\x1B[49m`),
			bgGreenBright: t(`\x1B[102m`, `\x1B[49m`),
			bgYellowBright: t(`\x1B[103m`, `\x1B[49m`),
			bgBlueBright: t(`\x1B[104m`, `\x1B[49m`),
			bgMagentaBright: t(`\x1B[105m`, `\x1B[49m`),
			bgCyanBright: t(`\x1B[106m`, `\x1B[49m`),
			bgWhiteBright: t(`\x1B[107m`, `\x1B[49m`)
		};
	};
	t.exports = c(), t.exports.createColors = c;
}));
const e = Symbol.for(`workflow-serialize`);
const t = Symbol.for(`workflow-deserialize`);
var import_undici = require_undici();
var D = class e extends Error {
	constructor(t, n) {
		super(t.statusText), Error.captureStackTrace && Error.captureStackTrace(this, e), this.response = t, this.message = n?.message ?? ``, this.json = n?.json, this.text = n?.text, this.sandboxName = n?.sandboxName, this.sessionId = n?.sessionId;
	}
};
var O = class e extends Error {
	constructor(t, n, r) {
		super(n), this.name = `StreamError`, this.code = t, this.sessionId = r, Error.captureStackTrace && Error.captureStackTrace(this, e);
	}
};
const k = Fc.object({
	exact: Fc.string().optional(),
	startsWith: Fc.string().optional(),
	regex: Fc.string().optional()
});
const te = Fc.object({
	key: k.optional(),
	value: k.optional()
});
const ne = Fc.object({
	path: k.optional(),
	method: Fc.array(Fc.string()).optional(),
	queryString: Fc.array(te).optional(),
	headers: Fc.array(te).optional()
});
const re = Fc.object({
	domain: Fc.string(),
	headers: Fc.record(Fc.string(), Fc.string()).optional(),
	headerNames: Fc.array(Fc.string()).optional(),
	match: ne.optional()
});
const ie = Fc.object({
	domain: Fc.string(),
	forwardURL: Fc.string(),
	match: ne.optional()
});
const ae = Fc.object({ headers: Fc.record(Fc.string(), Fc.string()).optional() });
const oe = /* @__PURE__ */ new Set([
	`connection`,
	`content-length`,
	`transfer-encoding`
]);
const se = /* @__PURE__ */ new Set([
	204,
	205,
	304
]);
const ce = Fc.object({
	statusCode: Fc.number().int().min(200).max(599),
	headers: Fc.record(Fc.string(), Fc.string()).optional(),
	body: Fc.string().optional(),
	contentType: Fc.string().optional()
}).refine(({ body: e, contentType: t }) => e === void 0 || t !== void 0, { message: `contentType must be provided when body is set` }).refine(({ statusCode: e, body: t }) => t === void 0 || !se.has(e), { message: `body is not allowed on status codes 204, 205, and 304` }).refine(({ headers: e }) => Object.keys(e ?? {}).every((e) => !oe.has(e.toLowerCase())), { message: `headers cannot set proxy-managed headers` }).refine(({ headers: e }) => {
	let t = Object.keys(e ?? {}).map((e) => e.toLowerCase());
	return new Set(t).size === t.length;
}, { message: `headers cannot contain duplicate names` });
const le = Fc.object({
	match: ne.optional(),
	transform: Fc.array(ae).optional(),
	forwardURL: Fc.string().optional(),
	response: ce.optional()
}).refine(({ transform: e, forwardURL: t, response: n }) => [
	e,
	t,
	n
].filter((e) => e !== void 0).length <= 1, { message: `only one of transform, forwardURL, or response can be used per rule` }).refine(({ transform: e, forwardURL: t, response: n }) => e !== void 0 || t !== void 0 || n !== void 0, { message: `transform, forwardURL, or response must be provided` });
const ue = Fc.object({
	allow: Fc.union([Fc.array(Fc.string()), Fc.record(Fc.string(), Fc.array(le))]).optional(),
	subnets: Fc.object({
		allow: Fc.array(Fc.string()).optional(),
		deny: Fc.array(Fc.string()).optional()
	}).optional()
});
const de = Fc.union([Fc.object({ mode: Fc.literal(`allow-all`) }).passthrough(), Fc.object({ mode: Fc.literal(`deny-all`) }).passthrough()]);
const fe = Fc.object({
	mode: Fc.literal(`custom`),
	allowedDomains: Fc.array(Fc.string()).optional(),
	allowedCIDRs: Fc.array(Fc.string()).optional(),
	deniedCIDRs: Fc.array(Fc.string()).optional(),
	injectionRules: Fc.array(re).optional(),
	forwardRules: Fc.array(ie).optional()
}).passthrough();
const pe = Fc.union([de, ue.passthrough()]);
const me = Fc.union([de, fe]);
const A = Fc.object({
	id: Fc.string(),
	memory: Fc.number(),
	vcpus: Fc.number(),
	region: Fc.string(),
	runtime: Fc.string().optional(),
	timeout: Fc.number(),
	status: Fc.enum([
		`pending`,
		`running`,
		`stopping`,
		`stopped`,
		`failed`,
		`aborted`,
		`snapshotting`
	]),
	requestedAt: Fc.number(),
	startedAt: Fc.number().optional(),
	requestedStopAt: Fc.number().optional(),
	stoppedAt: Fc.number().optional(),
	abortedAt: Fc.number().optional(),
	duration: Fc.number().optional(),
	sourceSnapshotId: Fc.string().optional(),
	snapshottedAt: Fc.number().optional(),
	createdAt: Fc.number(),
	cwd: Fc.string(),
	updatedAt: Fc.number(),
	interactivePort: Fc.number().optional(),
	networkPolicy: me.optional(),
	activeCpuDurationMs: Fc.number().optional(),
	networkTransfer: Fc.object({
		ingress: Fc.number(),
		egress: Fc.number()
	}).optional()
});
const he = Fc.object({
	url: Fc.string(),
	subdomain: Fc.string(),
	port: Fc.number()
});
const j = Fc.object({
	id: Fc.string(),
	sourceSessionId: Fc.string(),
	region: Fc.string(),
	regions: Fc.array(Fc.string()).optional(),
	status: Fc.enum([
		`created`,
		`deleted`,
		`failed`
	]),
	sizeBytes: Fc.number(),
	expiresAt: Fc.number().optional(),
	createdAt: Fc.number(),
	updatedAt: Fc.number(),
	lastUsedAt: Fc.number().optional(),
	creationMethod: Fc.string().optional(),
	parentId: Fc.string().optional()
});
const M = Fc.object({
	count: Fc.number(),
	next: Fc.string().nullable()
});
const ge = Fc.object({
	id: Fc.string(),
	name: Fc.string(),
	args: Fc.array(Fc.string()),
	cwd: Fc.string(),
	sessionId: Fc.string(),
	exitCode: Fc.number().nullable(),
	durationMs: Fc.number().optional(),
	startedAt: Fc.number()
});
const _e = ge.extend({ exitCode: Fc.number() });
const ve = Fc.object({ session: A.passthrough() });
const ye = ve.extend({ routes: Fc.array(he) });
const be = Fc.object({
	url: Fc.string(),
	token: Fc.string()
});
const xe = Fc.object({
	sessions: Fc.array(A.passthrough()),
	pagination: M
});
const N = Fc.object({ command: ge });
const Se = N.extend({ bytesWritten: Fc.number().int().nonnegative().optional() });
const Ce = Fc.object({ command: _e });
const we = Fc.object({});
const Te = Fc.object({ data: Fc.string() });
const Ee = Te.extend({ stream: Fc.literal(`stdout`) });
const De = Te.extend({ stream: Fc.literal(`stderr`) });
const Oe = Fc.object({
	stream: Fc.literal(`error`),
	data: Fc.object({
		code: Fc.string(),
		message: Fc.string()
	})
});
const ke = Fc.discriminatedUnion(`stream`, [
	Ee,
	De,
	Oe
]);
const Ae = Fc.object({
	snapshots: Fc.array(j),
	pagination: M
});
const je = Fc.object({
	snapshot: j,
	siblings: Fc.array(j),
	count: Fc.string()
});
const Me = Fc.object({
	snapshots: Fc.array(je),
	anchor: je.optional(),
	pagination: M
});
const Ne = Fc.object({
	snapshot: j,
	session: A.passthrough()
});
const Pe = Fc.object({ snapshot: j });
const Fe = Fc.object({
	id: Fc.string(),
	parentDriveId: Fc.string().optional(),
	rootDriveId: Fc.string().optional(),
	name: Fc.string(),
	projectId: Fc.string(),
	region: Fc.string(),
	maxSizeBytes: Fc.number(),
	currentSessionId: Fc.string().optional(),
	currentSandboxName: Fc.string().optional(),
	createdAt: Fc.number(),
	updatedAt: Fc.number()
});
const Ie = Fc.object({
	drives: Fc.array(Fe),
	pagination: M
});
const P = Fc.object({ drive: Fe });
const Le = Fc.object({
	name: Fc.string(),
	persistent: Fc.boolean(),
	region: Fc.string().optional(),
	failoverRegions: Fc.array(Fc.string()).optional(),
	networkId: Fc.string().optional(),
	vcpus: Fc.number().optional(),
	memory: Fc.number().optional(),
	runtime: Fc.string().optional(),
	image: Fc.string().optional(),
	timeout: Fc.number().optional(),
	networkPolicy: me.optional(),
	totalEgressBytes: Fc.number().optional(),
	totalIngressBytes: Fc.number().optional(),
	totalActiveCpuDurationMs: Fc.number().optional(),
	totalDurationMs: Fc.number().optional(),
	createdAt: Fc.number(),
	updatedAt: Fc.number(),
	expiresAt: Fc.number().optional(),
	currentSessionId: Fc.string(),
	currentSnapshotId: Fc.string().optional(),
	status: A.shape.status,
	statusUpdatedAt: Fc.number().optional(),
	cwd: Fc.string().optional(),
	tags: Fc.record(Fc.string(), Fc.string()).optional(),
	mounts: Fc.record(Fc.string(), Fc.object({
		drive: Fc.string(),
		mode: Fc.enum([
			`snapshot`,
			`read-write`,
			`read-only`
		]).optional()
	}).transform((e) => ({
		drive: e.drive,
		mode: e.mode === `read-only` ? `snapshot` : e.mode ?? `read-write`
	}))).optional(),
	snapshotExpiration: Fc.number().optional(),
	keepLastSnapshots: Fc.object({
		count: Fc.number(),
		expiration: Fc.number().optional(),
		deleteEvicted: Fc.boolean().optional()
	}).optional()
});
const Re = Fc.object({
	session: A.passthrough(),
	sandbox: Le.optional(),
	snapshot: j.optional()
});
const ze = Fc.object({
	sandbox: Le,
	session: A.passthrough(),
	routes: Fc.array(he),
	resumed: Fc.boolean().optional()
});
const Be = Fc.object({
	sandboxes: Fc.array(Le),
	pagination: M
});
const Ve = Fc.object({
	sandbox: Le,
	routes: Fc.array(he).optional()
});
function He(e) {
	let t = e === `allow-all` || e === `deny-all` ? { mode: e } : e;
	return pe.parse(t), t;
}
function Ue(e) {
	if (e.mode === `allow-all` || e.mode === `deny-all`) return e.mode;
	let t = e.allowedCIDRs || e.deniedCIDRs ? { subnets: {
		...e.allowedCIDRs && { allow: e.allowedCIDRs },
		...e.deniedCIDRs && { deny: e.deniedCIDRs }
	} } : void 0;
	if (e.injectionRules && e.injectionRules.length > 0 || e.forwardRules && e.forwardRules.length > 0) {
		let n = /* @__PURE__ */ new Map();
		for (let t of e.injectionRules ?? []) {
			let e = Object.fromEntries((t.headerNames ?? []).map((e) => [e, `<redacted>`])), r = n.get(t.domain) ?? [];
			r.push({
				...t.match ? { match: t.match } : {},
				transform: [{ headers: e }]
			}), n.set(t.domain, r);
		}
		for (let t of e.forwardRules ?? []) {
			let e = n.get(t.domain) ?? [];
			e.push({
				...t.match ? { match: t.match } : {},
				forwardURL: t.forwardURL
			}), n.set(t.domain, e);
		}
		let r = {};
		for (let t of e.allowedDomains ?? []) r[t] = n.get(t) ?? [];
		for (let t of [...e.injectionRules ?? [], ...e.forwardRules ?? []]) t.domain in r || (r[t.domain] = n.get(t.domain) ?? []);
		return {
			allow: r,
			...t
		};
	}
	return {
		...e.allowedDomains && { allow: e.allowedDomains },
		...t
	};
}
var We = class extends Error {
	constructor(e) {
		super([`Invalid network policy:`, ...e.map((e) => `  ${e}`)].join(`
`)), this.name = `NetworkPolicyParseError`, this.issues = e;
	}
};
function Ge(e) {
	if (e === `allow-all` || e === `deny-all`) return e;
	let t = ue.safeParse(e);
	if (!t.success) throw new We(t.error.issues.flatMap((e) => Ke(e, [])));
	let n = qe(e, t.data, []);
	if (n.length > 0) throw new We(n.map((e) => `${Ye(e)}: unknown key`));
	return t.data;
}
function Ke(e, t) {
	let n = [...t, ...e.path];
	if (e.code === `invalid_union`) {
		let t = e.errors.filter((e) => !e.some((e) => e.code === `invalid_type` && e.path.length === 0));
		if (t.length > 0) return t.flatMap((e) => e.flatMap((e) => Ke(e, n)));
		let r = e.errors.flatMap((e) => e.flatMap((e) => e.code === `invalid_type` ? [e.expected] : []));
		return [`${Ye(n)}: Invalid input: expected ${r.join(` or `)}`];
	}
	return [`${Ye(n)}: ${e.message}`];
}
function qe(e, t, n) {
	return Array.isArray(e) && Array.isArray(t) ? e.flatMap((e, r) => qe(e, t[r], [...n, r])) : Je(e) && Je(t) ? Object.keys(e).flatMap((r) => Object.hasOwn(t, r) ? qe(e[r], t[r], [...n, r]) : [[...n, r]]) : [];
}
function Je(e) {
	return typeof e == `object` && !!e && !Array.isArray(e);
}
function Ye(e) {
	return e.length === 0 ? `policy` : e.map((e, t) => typeof e == `number` ? `[${e}]` : /^[A-Za-z_$][\w$]*$/.test(String(e)) ? `${t === 0 ? `` : `.`}${String(e)}` : `[${JSON.stringify(String(e))}]`).join(``);
}
const Xe = `iad1`;
var Ze = d(n(), 1);
function Qe(e) {
	return async (t, n = {}) => {
		let r = Object.assign({
			minTimeout: 400,
			retries: 2,
			factor: 2
		}, n.retry);
		n.onRetry && (r.onRetry = (e, t) => {
			n.onRetry(e, n), n.retry && n.retry.onRetry && n.retry.onRetry(e, t);
		});
		try {
			return await (0, Ze.default)(async (i, a) => {
				try {
					if (n.signal?.aborted) return i(n.signal.reason || Error(`Request aborted`));
					let o = await e(t, n);
					if (o.status === 429) {
						let e = Number(o.headers.get(`Retry-After`));
						if (e > 20) return i(new D(o));
						let t = r.forever || a <= r.retries;
						throw e > 0 && t && await $e(e * 1e3, n.signal), new D(o);
					}
					if (o.status >= 500 && o.status < 600) throw new D(o);
					return o;
				} catch (e) {
					if (et(e)) return i(e);
					if (n.signal?.aborted) return i(n.signal.reason || Error(`Request aborted`));
					throw e;
				}
			}, r);
		} catch (e) {
			if (e instanceof D) return e.response;
			throw e;
		}
	};
}
async function $e(e, t) {
	if (t?.aborted) throw t.reason || Error(`Request aborted`);
	await new Promise((n, r) => {
		let i = () => {
			clearTimeout(a), r(t?.reason || Error(`Request aborted`));
		}, a = setTimeout(() => {
			t?.removeEventListener(`abort`, i), n(null);
		}, e);
		t?.addEventListener(`abort`, i, { once: !0 });
	});
}
function et(e) {
	return e != null && e.name === `AbortError`;
}
function tt(e) {
	return e == null ? [] : Array.isArray(e) ? e : [e];
}
const nt = new import_undici.Agent({ bodyTimeout: 0 });
const rt = new import_undici.Dispatcher1Wrapper(nt);
var it = class {
	constructor(e) {
		this.fetch = Qe(e.fetch ?? import_undici.fetch), this.baseUrl = e.baseUrl, this.debug = e.debug ?? process.env.DEBUG_FETCH === `true`, this.token = e.token, this.agent = e.fetch ? rt : nt;
	}
	async request(e, t) {
		let n = new URL(`${this.baseUrl}${e}`);
		if (t?.query) for (let [e, r] of Object.entries(t.query)) tt(r).forEach((t) => {
			n.searchParams.append(e, t.toString());
		});
		let r = Date.now(), i = await this.fetch(n.toString(), {
			...t,
			body: t?.body,
			method: t?.method || `GET`,
			headers: this.token ? {
				Authorization: `Bearer ${this.token}`,
				...t?.headers
			} : t?.headers,
			dispatcher: this.agent,
			signal: t?.signal
		});
		if (this.debug) {
			let e = Date.now() - r;
			if (console.log(`[API] ${n} (${i.status}) ${e}ms`), i.status === 429) {
				let e = parseInt(i.headers.get(`Retry-After`) ?? ``, 10), t = Math.floor(e / 60 / 60), r = Math.floor(e / 60) % 60, a = e % 60;
				console.warn(`[API] ${n} Rate Limited, Retry After ${t}h ${r}m ${a}s`);
			}
		}
		return i;
	}
};
function at(e) {
	return e.match(/\/v2\/sandboxes\/sessions\/([^/?]+)/)?.[1];
}
function ot(e) {
	return e.match(/\/v2\/sandboxes\/(?!sessions(?:\/|$|\?))(?!snapshots(?:\/|$|\?))([^/?]+)/)?.[1];
}
const st = Fc.object({ error: Fc.object({ message: Fc.string() }) });
function ct(e) {
	let t = st.safeParse(e);
	return t.success ? t.data.error.message : void 0;
}
async function lt(e, t, n) {
	let r = at(t.url), i;
	r || (i = ot(t.url));
	let a = n ?? await t.text().catch((e) => new D(t, {
		message: `Can't read response text: ${String(e)}`,
		sessionId: r,
		sandboxName: i
	}));
	if (typeof a != `string`) return a;
	let o;
	try {
		o = JSON.parse(a || `{}`);
	} catch (e) {
		return new D(t, {
			message: `Can't parse JSON: ${String(e)}`,
			text: a,
			sessionId: r,
			sandboxName: i
		});
	}
	if (!t.ok) {
		let e = ct(o);
		return new D(t, {
			message: e ? `Status code ${t.status} is not ok: ${e}` : `Status code ${t.status} is not ok`,
			json: o,
			text: a,
			sessionId: r,
			sandboxName: i
		});
	}
	let s = e.safeParse(o);
	return s.success ? {
		json: s.data,
		response: t,
		text: a
	} : new D(t, {
		message: `Response JSON is not valid: ${s.error}`,
		json: o,
		text: a,
		sessionId: r,
		sandboxName: i
	});
}
async function F(e, t, n) {
	let r = await lt(e, t, n);
	if (r instanceof D) throw r;
	return r;
}
var ut = c(((t, n) => {
	n.exports = p(`events`);
}));
var dt = c(((e, t) => {
	t.exports = class {
		constructor(e) {
			if (!(e > 0) || e - 1 & e) throw Error(`Max size for a FixedFIFO should be a power of two`);
			this.buffer = Array(e), this.mask = e - 1, this.top = 0, this.btm = 0, this.next = null;
		}
		clear() {
			this.top = this.btm = 0, this.next = null, this.buffer.fill(void 0);
		}
		push(e) {
			return this.buffer[this.top] === void 0 && (this.buffer[this.top] = e, this.top = this.top + 1 & this.mask, !0);
		}
		shift() {
			let e = this.buffer[this.btm];
			if (e !== void 0) return this.buffer[this.btm] = void 0, this.btm = this.btm + 1 & this.mask, e;
		}
		peek() {
			return this.buffer[this.btm];
		}
		isEmpty() {
			return this.buffer[this.btm] === void 0;
		}
	};
}));
var ft = c(((e, t) => {
	let n = dt();
	t.exports = class {
		constructor(e) {
			this.hwm = e || 16, this.head = new n(this.hwm), this.tail = this.head, this.length = 0;
		}
		clear() {
			this.head = this.tail, this.head.clear(), this.length = 0;
		}
		push(e) {
			if (this.length++, !this.head.push(e)) {
				let t = this.head;
				this.head = t.next = new n(2 * this.head.buffer.length), this.head.push(e);
			}
		}
		shift() {
			this.length !== 0 && this.length--;
			let e = this.tail.shift();
			if (e === void 0 && this.tail.next) {
				let e = this.tail.next;
				return this.tail.next = null, this.tail = e, this.tail.shift();
			}
			return e;
		}
		peek() {
			let e = this.tail.peek();
			return e === void 0 && this.tail.next ? this.tail.next.peek() : e;
		}
		isEmpty() {
			return this.length === 0;
		}
	};
}));
var pt = c(((e, t) => {
	function n(e) {
		return Buffer.isBuffer(e) || e instanceof Uint8Array;
	}
	function r(e) {
		return Buffer.isEncoding(e);
	}
	function i(e, t, n) {
		return Buffer.alloc(e, t, n);
	}
	function a(e) {
		return Buffer.allocUnsafe(e);
	}
	function o(e) {
		return Buffer.allocUnsafeSlow(e);
	}
	function s(e, t) {
		return Buffer.byteLength(e, t);
	}
	function c(e, t) {
		return Buffer.compare(e, t);
	}
	function l(e, t) {
		return Buffer.concat(e, t);
	}
	function u(e, t, n, r, i) {
		return b(e).copy(t, n, r, i);
	}
	function d(e, t) {
		return b(e).equals(t);
	}
	function f(e, t, n, r, i) {
		return b(e).fill(t, n, r, i);
	}
	function p(e, t, n) {
		return Buffer.from(e, t, n);
	}
	function m(e, t, n, r) {
		return b(e).includes(t, n, r);
	}
	function h(e, t, n, r) {
		return b(e).indexOf(t, n, r);
	}
	function g(e, t, n, r) {
		return b(e).lastIndexOf(t, n, r);
	}
	function _(e) {
		return b(e).swap16();
	}
	function v(e) {
		return b(e).swap32();
	}
	function y(e) {
		return b(e).swap64();
	}
	function b(e) {
		return Buffer.isBuffer(e) ? e : Buffer.from(e.buffer, e.byteOffset, e.byteLength);
	}
	function x(e, t, n, r) {
		return b(e).toString(t, n, r);
	}
	function S(e, t, n) {
		return b(e).toString(`hex`, t, n);
	}
	function C(e, t, n, r, i) {
		return b(e).write(t, n, r, i);
	}
	function w(e, t) {
		return b(e).readDoubleBE(t);
	}
	function T(e, t) {
		return b(e).readDoubleLE(t);
	}
	function E(e, t) {
		return b(e).readFloatBE(t);
	}
	function ee(e, t) {
		return b(e).readFloatLE(t);
	}
	function D(e, t) {
		return b(e).readInt32BE(t);
	}
	function O(e, t) {
		return b(e).readInt32LE(t);
	}
	function k(e, t) {
		return b(e).readUInt32BE(t);
	}
	function te(e, t) {
		return b(e).readUInt32LE(t);
	}
	function ne(e, t, n) {
		return b(e).writeDoubleBE(t, n);
	}
	function re(e, t, n) {
		return b(e).writeDoubleLE(t, n);
	}
	function ie(e, t, n) {
		return b(e).writeFloatBE(t, n);
	}
	function ae(e, t, n) {
		return b(e).writeFloatLE(t, n);
	}
	function oe(e, t, n) {
		return b(e).writeInt32BE(t, n);
	}
	function se(e, t, n) {
		return b(e).writeInt32LE(t, n);
	}
	function ce(e, t, n) {
		return b(e).writeUInt32BE(t, n);
	}
	function le(e, t, n) {
		return b(e).writeUInt32LE(t, n);
	}
	t.exports = {
		isBuffer: n,
		isEncoding: r,
		alloc: i,
		allocUnsafe: a,
		allocUnsafeSlow: o,
		byteLength: s,
		compare: c,
		concat: l,
		copy: u,
		equals: d,
		fill: f,
		from: p,
		includes: m,
		indexOf: h,
		lastIndexOf: g,
		swap16: _,
		swap32: v,
		swap64: y,
		toBuffer: b,
		toString: x,
		toHex: S,
		write: C,
		readDoubleBE: w,
		readDoubleLE: T,
		readFloatBE: E,
		readFloatLE: ee,
		readInt32BE: D,
		readInt32LE: O,
		readUInt32BE: k,
		readUInt32LE: te,
		writeDoubleBE: ne,
		writeDoubleLE: re,
		writeFloatBE: ie,
		writeFloatLE: ae,
		writeInt32BE: oe,
		writeInt32LE: se,
		writeUInt32BE: ce,
		writeUInt32LE: le
	};
}));
var mt = c(((e, t) => {
	let n = pt();
	t.exports = class {
		constructor(e) {
			this.encoding = e;
		}
		get remaining() {
			return 0;
		}
		decode(e) {
			return n.toString(e, this.encoding);
		}
		flush() {
			return ``;
		}
	};
}));
var ht = c(((e, t) => {
	let n = pt();
	t.exports = class {
		constructor() {
			this._reset();
		}
		get remaining() {
			return this.bytesSeen;
		}
		decode(e) {
			if (e.byteLength === 0) return ``;
			if (this.bytesNeeded === 0 && r(e, 0) === 0) return this.bytesSeen = i(e), n.toString(e, `utf8`);
			let t = ``, a = 0;
			if (this.bytesNeeded > 0) {
				for (; a < e.byteLength;) {
					let n = e[a];
					if (n < this.lowerBoundary || n > this.upperBoundary) {
						t += `�`, this._reset();
						break;
					}
					if (this.lowerBoundary = 128, this.upperBoundary = 191, this.codePoint = this.codePoint << 6 | n & 63, this.bytesSeen++, a++, this.bytesSeen === this.bytesNeeded) {
						t += String.fromCodePoint(this.codePoint), this._reset();
						break;
					}
				}
				if (this.bytesNeeded > 0) return t;
			}
			let o = r(e, a), s = e.byteLength - o;
			s > a && (t += n.toString(e, `utf8`, a, s));
			for (let n = s; n < e.byteLength; n++) {
				let r = e[n];
				this.bytesNeeded === 0 ? r <= 127 ? (this.bytesSeen = 0, t += String.fromCharCode(r)) : r >= 194 && r <= 223 ? (this.bytesNeeded = 2, this.bytesSeen = 1, this.codePoint = r & 31) : r >= 224 && r <= 239 ? (r === 224 ? this.lowerBoundary = 160 : r === 237 && (this.upperBoundary = 159), this.bytesNeeded = 3, this.bytesSeen = 1, this.codePoint = r & 15) : r >= 240 && r <= 244 ? (r === 240 ? this.lowerBoundary = 144 : r === 244 && (this.upperBoundary = 143), this.bytesNeeded = 4, this.bytesSeen = 1, this.codePoint = r & 7) : (this.bytesSeen = 1, t += `�`) : r < this.lowerBoundary || r > this.upperBoundary ? (t += `�`, n--, this._reset()) : (this.lowerBoundary = 128, this.upperBoundary = 191, this.codePoint = this.codePoint << 6 | r & 63, this.bytesSeen++, this.bytesSeen === this.bytesNeeded && (t += String.fromCodePoint(this.codePoint), this._reset()));
			}
			return t;
		}
		flush() {
			let e = this.bytesNeeded > 0 ? `�` : ``;
			return this._reset(), e;
		}
		_reset() {
			this.codePoint = 0, this.bytesNeeded = 0, this.bytesSeen = 0, this.lowerBoundary = 128, this.upperBoundary = 191;
		}
	};
	function r(e, t) {
		let n = e.byteLength;
		if (n <= t) return 0;
		let r = Math.max(t, n - 4), i = n - 1;
		for (; i > r && (e[i] & 192) == 128;) i--;
		if (i < t) return 0;
		let a = e[i], o;
		if (a <= 127) return 0;
		if (a >= 194 && a <= 223) o = 2;
		else if (a >= 224 && a <= 239) o = 3;
		else if (a >= 240 && a <= 244) o = 4;
		else return 0;
		let s = n - i;
		return s < o ? s : 0;
	}
	function i(e) {
		let t = e.byteLength;
		if (t === 0) return 0;
		let n = e[t - 1];
		if (n <= 127) return 0;
		if ((n & 192) != 128) return 1;
		let r = Math.max(0, t - 4), i = t - 2;
		for (; i >= r && (e[i] & 192) == 128;) i--;
		if (i < 0) return 1;
		let a = e[i], o;
		if (a >= 194 && a <= 223) o = 2;
		else if (a >= 224 && a <= 239) o = 3;
		else if (a >= 240 && a <= 244) o = 4;
		else return 1;
		if (t - i !== o) return 1;
		if (o >= 3) {
			let t = e[i + 1];
			if (a === 224 && t < 160 || a === 237 && t > 159 || a === 240 && t < 144 || a === 244 && t > 143) return 1;
		}
		return 0;
	}
}));
var gt = c(((e, t) => {
	let n = mt(), r = ht();
	t.exports = class {
		constructor(e = `utf8`) {
			switch (this.encoding = i(e), this.encoding) {
				case `utf8`:
					this.decoder = new r();
					break;
				case `utf16le`:
				case `base64`: throw Error(`Unsupported encoding: ` + this.encoding);
				default: this.decoder = new n(this.encoding);
			}
		}
		get remaining() {
			return this.decoder.remaining;
		}
		push(e) {
			return typeof e == `string` ? e : this.decoder.decode(e);
		}
		write(e) {
			return this.push(e);
		}
		end(e) {
			let t = ``;
			return e && (t = this.push(e)), t += this.decoder.flush(), t;
		}
	};
	function i(e) {
		switch (e = e.toLowerCase(), e) {
			case `utf8`:
			case `utf-8`: return `utf8`;
			case `ucs2`:
			case `ucs-2`:
			case `utf16le`:
			case `utf-16le`: return `utf16le`;
			case `latin1`:
			case `binary`: return `latin1`;
			case `base64`:
			case `ascii`:
			case `hex`: return e;
			default: throw Error(`Unknown encoding: ` + e);
		}
	}
}));
var _t = c(((e, t) => {
	t.exports = class e extends Error {
		constructor(t, n, r = e) {
			super(t), this.code = n, Error.captureStackTrace && Error.captureStackTrace(this, r);
		}
		static isStreamDestroyed(e) {
			return e && e.code === `STREAM_DESTROYED`;
		}
		static isPrematureClose(e) {
			return e && e.code === `PREMATURE_CLOSE`;
		}
		static isAborted(e) {
			return e && e.code === `ABORTED`;
		}
		static isBadArgument(e) {
			return e && e.code === `BAD_ARGUMENT`;
		}
		get name() {
			return `StreamError`;
		}
		static STREAM_DESTROYED() {
			return new e(`Stream was destroyed`, `STREAM_DESTROYED`, e.STREAM_DESTROYED);
		}
		static PREMATURE_CLOSE(t = `Premature close`) {
			return new e(t, `PREMATURE_CLOSE`, e.PREMATURE_CLOSE);
		}
		static ABORTED() {
			return new e(`Stream aborted`, `ABORTED`, e.ABORTED);
		}
		static BAD_ARGUMENT(t = `Bad argument`) {
			return new e(t, `BAD_ARGUMENT`, e.BAD_ARGUMENT);
		}
	};
}));
var vt = c(((e, t) => {
	let { EventEmitter: n } = ut(), r = ft(), i = gt(), a = _t(), o = typeof queueMicrotask > `u` ? (e) => global.process.nextTick(e) : queueMicrotask, s = 536870910, c = 1024, l = 2048, u = 16384, d = 32768, f = 131072, p = 536805375, m = 536870143, h = 536838143, g = 536739839, _ = 2 << 18, v = 4 << 18, y = 8 << 18, b = 32 << 18, x = 64 << 18, S = 128 << 18, C = 512 << 18, w = 1024 << 18, T = 503316479, E = 268435455, ee = 262160, D = 8404992, O = 8405006, k = 33587200, te = 33587215, ne = 16527, re = 270794767, ie = Symbol.asyncIterator || Symbol(`asyncIterator`);
	var ae = class {
		constructor(e, { highWaterMark: t = 16384, map: n = null, mapWritable: i, byteLength: a, byteLengthWritable: o } = {}) {
			this.stream = e, this.queue = new r(), this.highWaterMark = t, this.buffered = 0, this.error = null, this.pipeline = null, this.drains = null, this.byteLength = o || a || Ie, this.map = i || n, this.afterWrite = fe.bind(this), this.afterUpdateNextTick = A.bind(this);
		}
		get ending() {
			return !!(this.stream._duplexState & C);
		}
		get ended() {
			return !!(this.stream._duplexState & b);
		}
		push(e) {
			return this.stream._duplexState & 142606350 ? !1 : (this.map !== null && (e = this.map(e)), this.buffered += this.byteLength(e), this.queue.push(e), this.buffered < this.highWaterMark ? (this.stream._duplexState |= y, !0) : (this.stream._duplexState |= 6291456, !1));
		}
		shift() {
			let e = this.queue.shift();
			return this.buffered -= this.byteLength(e), this.buffered === 0 && (this.stream._duplexState &= 534773759), e;
		}
		end(e) {
			typeof e == `function` ? this.stream.once(`finish`, e) : e != null && this.push(e), this.stream._duplexState = (this.stream._duplexState | C) & 535822335;
		}
		autoBatch(e, t) {
			let n = [], r = this.stream;
			for (n.push(e); (r._duplexState & re) == 2359296;) n.push(r._writableState.shift());
			if (r._duplexState & 15) return t(null);
			r._writev(n, t);
		}
		update() {
			let e = this.stream;
			e._duplexState |= _;
			do {
				for (; (e._duplexState & re) == y;) {
					let t = this.shift();
					e._duplexState |= 67371008, e._write(t, this.afterWrite);
				}
				e._duplexState & 1310720 || this.updateNonPrimary();
			} while (this.continueUpdate() === !0);
			e._duplexState &= 536346623;
		}
		updateNonPrimary() {
			let e = this.stream;
			(e._duplexState & 144965647) == C ? (e._duplexState |= 262144, e._final(ue.bind(this))) : (e._duplexState & 14) == 4 ? e._duplexState & k || (e._duplexState |= ee, e._destroy(de.bind(this))) : (e._duplexState & te) == 1 && (e._duplexState = (e._duplexState | ee) & s, e._open(j.bind(this)));
		}
		continueUpdate() {
			return this.stream._duplexState & S ? (this.stream._duplexState &= T, !0) : !1;
		}
		updateCallback() {
			(this.stream._duplexState & 35127311) == v ? this.update() : this.updateNextTick();
		}
		updateNextTick() {
			this.stream._duplexState & S || (this.stream._duplexState |= S, this.stream._duplexState & _ || o(this.afterUpdateNextTick));
		}
	}, oe = class {
		constructor(e, { highWaterMark: t = 16384, map: n = null, mapReadable: i, byteLength: a, byteLengthReadable: o } = {}) {
			this.stream = e, this.queue = new r(), this.highWaterMark = t === 0 ? 1 : t, this.buffered = 0, this.readAhead = t > 0, this.error = null, this.pipeline = null, this.byteLength = o || a || Ie, this.map = i || n, this.pipeTo = null, this.afterRead = pe.bind(this), this.afterUpdateNextTick = me.bind(this);
		}
		get ending() {
			return !!(this.stream._duplexState & c);
		}
		get ended() {
			return !!(this.stream._duplexState & u);
		}
		pipe(e, t) {
			if (this.pipeTo !== null) throw a.BAD_ARGUMENT(`Can only pipe to one destination`);
			if (typeof t != `function` && (t = null), this.stream._duplexState |= 512, this.pipeTo = e, this.pipeline = new ce(this.stream, e, t), t && this.stream.on(`error`, P), De(e)) e._writableState.pipeline = this.pipeline, t && e.on(`error`, P), e.on(`finish`, this.pipeline.finished.bind(this.pipeline));
			else {
				let t = this.pipeline.done.bind(this.pipeline, e), n = this.pipeline.done.bind(this.pipeline, e, null);
				e.on(`error`, t), e.on(`close`, n), e.on(`finish`, this.pipeline.finished.bind(this.pipeline));
			}
			e.on(`drain`, le.bind(this)), this.stream.emit(`piping`, e), e.emit(`pipe`, this.stream);
		}
		push(e) {
			let t = this.stream;
			return e === null ? (this.highWaterMark = 0, t._duplexState = (t._duplexState | c) & 536805311, !1) : this.map !== null && (e = this.map(e), e === null) ? (t._duplexState &= p, this.buffered < this.highWaterMark) : (this.buffered += this.byteLength(e), this.queue.push(e), t._duplexState = (t._duplexState | 128) & p, this.buffered < this.highWaterMark);
		}
		shift() {
			let e = this.queue.shift();
			return this.buffered -= this.byteLength(e), this.buffered === 0 && (this.stream._duplexState &= 536862591), e;
		}
		unshift(e) {
			let t = [this.map === null ? e : this.map(e)];
			for (; this.buffered > 0;) t.push(this.shift());
			for (let e = 0; e < t.length - 1; e++) {
				let n = t[e];
				this.buffered += this.byteLength(n), this.queue.push(n);
			}
			this.push(t[t.length - 1]);
		}
		read() {
			let e = this.stream;
			if ((e._duplexState & ne) == 128) {
				let t = this.shift();
				return this.pipeTo !== null && this.pipeTo.write(t) === !1 && (e._duplexState &= m), e._duplexState & l && e.emit(`data`, t), t;
			}
			return this.readAhead === !1 && (e._duplexState |= f, this.updateNextTick()), null;
		}
		drain() {
			let e = this.stream;
			for (; (e._duplexState & ne) == 128 && e._duplexState & 768;) {
				let t = this.shift();
				this.pipeTo !== null && this.pipeTo.write(t) === !1 && (e._duplexState &= m), e._duplexState & l && e.emit(`data`, t);
			}
		}
		update() {
			let e = this.stream;
			e._duplexState |= 32;
			do {
				for (this.drain(); this.buffered < this.highWaterMark && (e._duplexState & 214047) == f;) e._duplexState |= 65552, e._read(this.afterRead), this.drain();
				(e._duplexState & 12431) == 4224 && (e._duplexState |= 8192, e.emit(`readable`)), e._duplexState & 80 || this.updateNonPrimary();
			} while (this.continueUpdate() === !0);
			e._duplexState &= 536870879;
		}
		updateNonPrimary() {
			let e = this.stream;
			(e._duplexState & 1167) == c && (e._duplexState = (e._duplexState | u) & 536869887, e.emit(`end`), (e._duplexState & O) == D && (e._duplexState |= 4), this.pipeTo !== null && this.pipeTo.end()), (e._duplexState & 14) == 4 ? e._duplexState & k || (e._duplexState |= ee, e._destroy(de.bind(this))) : (e._duplexState & te) == 1 && (e._duplexState = (e._duplexState | ee) & s, e._open(j.bind(this)));
		}
		continueUpdate() {
			return this.stream._duplexState & d ? (this.stream._duplexState &= h, !0) : !1;
		}
		updateCallback() {
			(this.stream._duplexState & 32879) == 64 ? this.update() : this.updateNextTick();
		}
		updateNextTickIfOpen() {
			this.stream._duplexState & 32769 || (this.stream._duplexState |= d, this.stream._duplexState & 32 || o(this.afterUpdateNextTick));
		}
		updateNextTick() {
			this.stream._duplexState & d || (this.stream._duplexState |= d, this.stream._duplexState & 32 || o(this.afterUpdateNextTick));
		}
	}, se = class {
		constructor(e) {
			this.data = null, this.afterTransform = M.bind(e), this.afterFinal = null;
		}
	}, ce = class {
		constructor(e, t, n) {
			this.from = e, this.to = t, this.afterPipe = n, this.error = null, this.pipeToFinished = !1;
		}
		finished() {
			this.pipeToFinished = !0;
		}
		done(e, t) {
			t && (this.error = t), e === this.to && (this.to = null, this.from !== null) ? this.from._duplexState & u && this.pipeToFinished || this.from.destroy(this.error || a.PREMATURE_CLOSE(`Writable stream closed`)) : e === this.from && (this.from = null, this.to !== null) ? e._duplexState & u || this.to.destroy(this.error || a.PREMATURE_CLOSE(`Readable stream closed`)) : (this.afterPipe !== null && this.afterPipe(this.error), this.to = this.from = this.afterPipe = null);
		}
	};
	function le() {
		this.stream._duplexState |= 512, this.updateCallback();
	}
	function ue(e) {
		let t = this.stream;
		e && t.destroy(e), t._duplexState & 14 || (t._duplexState |= b, t.emit(`finish`)), (t._duplexState & O) == D && (t._duplexState |= 4), t._duplexState &= 402391039, t._duplexState & _ ? this.updateNextTick() : this.update();
	}
	function de(e) {
		let t = this.stream;
		!e && !a.isStreamDestroyed(this.error) && (e = this.error), e && t.emit(`error`, e), t._duplexState |= 8, t.emit(`close`);
		let n = t._readableState, r = t._writableState;
		if (n !== null && n.pipeline !== null && n.pipeline.done(t, e), r !== null) {
			for (; r.drains !== null && r.drains.length > 0;) r.drains.shift().resolve(!1);
			r.pipeline !== null && r.pipeline.done(t, e);
		}
	}
	function fe(e) {
		let t = this.stream;
		e && t.destroy(e), t._duplexState &= 469499903, this.drains !== null && he(this.drains), (t._duplexState & 6553615) == 4194304 && (t._duplexState &= 532676607, (t._duplexState & x) == x && t.emit(`drain`)), this.updateCallback();
	}
	function pe(e) {
		e && this.stream.destroy(e), this.stream._duplexState &= 536870895, this.readAhead === !1 && !(this.stream._duplexState & 256) && (this.stream._duplexState &= g), this.updateCallback();
	}
	function me() {
		this.stream._duplexState & 32 || (this.stream._duplexState &= h, this.update());
	}
	function A() {
		this.stream._duplexState & _ || (this.stream._duplexState &= T, this.update());
	}
	function he(e) {
		for (let t = 0; t < e.length; t++) --e[t].writes === 0 && (e.shift().resolve(!0), t--);
	}
	function j(e) {
		let t = this.stream;
		e && t.destroy(e), t._duplexState & 4 || (t._duplexState & 17423 || (t._duplexState |= 64), t._duplexState & 142606351 || (t._duplexState |= v), t.emit(`open`)), t._duplexState &= 536608751, t._writableState !== null && t._writableState.updateCallback(), t._readableState !== null && t._readableState.updateCallback();
	}
	function M(e, t) {
		t != null && this.push(t), this._writableState.afterWrite(e);
	}
	function ge(e) {
		this._readableState !== null && (e === `data` && (this._duplexState |= 133376, this._readableState.updateNextTick()), e === `readable` && (this._duplexState |= 4096, this._readableState.updateNextTick())), this._writableState !== null && e === `drain` && (this._duplexState |= x, this._writableState.updateNextTick());
	}
	var _e = class extends n {
		constructor(e) {
			super(), this._duplexState = 0, this._readableState = null, this._writableState = null, e && (e.open && (this._open = e.open), e.destroy && (this._destroy = e.destroy), e.predestroy && (this._predestroy = e.predestroy), e.signal && e.signal.addEventListener(`abort`, Le.bind(this))), this.on(`newListener`, ge);
		}
		_open(e) {
			e(null);
		}
		_destroy(e) {
			e(null);
		}
		_predestroy() {}
		get readable() {
			return this._readableState !== null || void 0;
		}
		get writable() {
			return this._writableState !== null || void 0;
		}
		get destroyed() {
			return !!(this._duplexState & 8);
		}
		get destroying() {
			return !!(this._duplexState & 14);
		}
		destroy(e) {
			this._duplexState & 14 || (e ||= a.STREAM_DESTROYED(), this._duplexState = (this._duplexState | 4) & 535822271, this._readableState !== null && (this._readableState.highWaterMark = 0, this._readableState.error = e), this._writableState !== null && (this._writableState.highWaterMark = 0, this._writableState.error = e), this._duplexState |= 2, this._predestroy(), this._duplexState &= 536870909, this._readableState !== null && this._readableState.updateNextTick(), this._writableState !== null && this._writableState.updateNextTick());
		}
	}, ve = class e extends _e {
		constructor(e) {
			super(e), this._duplexState |= 8519681, this._readableState = new oe(this, e), e && (this._readableState.readAhead === !1 && (this._duplexState &= g), e.read && (this._read = e.read), e.eagerOpen && this._readableState.updateNextTick(), e.encoding && this.setEncoding(e.encoding));
		}
		static deferred(e, t) {
			let n = new N(t);
			return e().then((e) => {
				if (e === null) return n.end();
				n.destroying || we(e, n, P);
			}).catch((e) => n.destroy(e)), n;
		}
		setEncoding(e) {
			let t = new i(e), n = this._readableState.map || Te;
			return this._readableState.map = r, this;
			function r(e) {
				let r = t.push(e);
				return r === `` && (e.byteLength !== 0 || t.remaining > 0) ? null : n(r);
			}
		}
		_read(e) {
			e(null);
		}
		pipe(e, t) {
			return this._readableState.updateNextTick(), this._readableState.pipe(e, t), e;
		}
		read() {
			return this._readableState.updateNextTick(), this._readableState.read();
		}
		push(e) {
			return this._readableState.updateNextTickIfOpen(), this._readableState.push(e);
		}
		unshift(e) {
			return this._readableState.updateNextTickIfOpen(), this._readableState.unshift(e);
		}
		resume() {
			return this._duplexState |= 131328, this._readableState.updateNextTick(), this;
		}
		pause() {
			return this._duplexState &= this._readableState.readAhead === !1 ? 536739583 : 536870655, this;
		}
		static _fromAsyncIterator(t, n) {
			let r, i = new e({
				...n,
				read(e) {
					t.next().then(a).then(e.bind(null, null)).catch(e);
				},
				predestroy() {
					r = t.return();
				},
				destroy(e) {
					if (!r) return e(null);
					r.then(e.bind(null, null)).catch(e);
				}
			});
			return i;
			function a(e) {
				e.done ? i.push(null) : i.push(e.value);
			}
		}
		static from(t, n) {
			if (Ne(t)) return t;
			if (t[ie]) return this._fromAsyncIterator(t[ie](), n);
			Array.isArray(t) || (t = t === void 0 ? [] : [t]);
			let r = 0;
			return new e({
				...n,
				read(e) {
					this.push(r === t.length ? null : t[r++]), e(null);
				}
			});
		}
		static isBackpressured(e) {
			return !!(e._duplexState & 17422) || e._readableState.buffered >= e._readableState.highWaterMark;
		}
		static isPaused(e) {
			return !(e._duplexState & 256);
		}
		[ie]() {
			let e = this, t = null, n = null, r = null;
			return this.on(`error`, (e) => {
				t = e;
			}), this.on(`readable`, i), this.on(`close`, o), {
				[ie]() {
					return this;
				},
				next() {
					return new Promise(function(t, i) {
						n = t, r = i;
						let a = e.read();
						a === null ? e._duplexState & 8 && s(null) : s(a);
					});
				},
				return() {
					return c(null);
				},
				throw(e) {
					return c(e);
				}
			};
			function i() {
				n !== null && s(e.read());
			}
			function o() {
				n !== null && s(null);
			}
			function s(i) {
				r !== null && (t ? r(t) : i === null && !(e._duplexState & u) ? r(a.STREAM_DESTROYED()) : n({
					value: i,
					done: i === null
				}), r = n = null);
			}
			function c(t) {
				return e.destroy(t), new Promise((n, r) => {
					if (e._duplexState & 8) return n({
						value: void 0,
						done: !0
					});
					e.once(`close`, function() {
						t ? r(t) : n({
							value: void 0,
							done: !0
						});
					});
				});
			}
		}
	}, ye = class extends _e {
		constructor(e) {
			super(e), this._duplexState |= 16385, this._writableState = new ae(this, e), e && (e.writev && (this._writev = e.writev), e.write && (this._write = e.write), e.final && (this._final = e.final), e.eagerOpen && this._writableState.updateNextTick());
		}
		cork() {
			this._duplexState |= w;
		}
		uncork() {
			this._duplexState &= E, this._writableState.updateNextTick();
		}
		_writev(e, t) {
			t(null);
		}
		_write(e, t) {
			this._writableState.autoBatch(e, t);
		}
		_final(e) {
			e(null);
		}
		static isBackpressured(e) {
			return !!(e._duplexState & 146800654);
		}
		static drained(e) {
			if (e.destroyed) return Promise.resolve(!1);
			let t = e._writableState, n = (Re(e) ? Math.min(1, t.queue.length) : t.queue.length) + (e._duplexState & 67108864 ? 1 : 0);
			return n === 0 ? Promise.resolve(!0) : (t.drains === null && (t.drains = []), new Promise((e) => {
				t.drains.push({
					writes: n,
					resolve: e
				});
			}));
		}
		write(e) {
			return this._writableState.updateNextTick(), this._writableState.push(e);
		}
		end(e) {
			return this._writableState.updateNextTick(), this._writableState.end(e), this;
		}
	}, be = class extends ve {
		constructor(e) {
			super(e), this._duplexState = 1 | this._duplexState & f, this._writableState = new ae(this, e), e && (e.writev && (this._writev = e.writev), e.write && (this._write = e.write), e.final && (this._final = e.final));
		}
		cork() {
			this._duplexState |= w;
		}
		uncork() {
			this._duplexState &= E, this._writableState.updateNextTick();
		}
		_writev(e, t) {
			t(null);
		}
		_write(e, t) {
			this._writableState.autoBatch(e, t);
		}
		_final(e) {
			e(null);
		}
		write(e) {
			return this._writableState.updateNextTick(), this._writableState.push(e);
		}
		end(e) {
			return this._writableState.updateNextTick(), this._writableState.end(e), this;
		}
	}, xe = class extends be {
		constructor(e) {
			super(e), this._transformState = new se(this), e && (e.transform && (this._transform = e.transform), e.flush && (this._flush = e.flush));
		}
		_write(e, t) {
			this._readableState.buffered >= this._readableState.highWaterMark ? this._transformState.data = e : this._transform(e, this._transformState.afterTransform);
		}
		_read(e) {
			if (this._transformState.data !== null) {
				let t = this._transformState.data;
				this._transformState.data = null, e(null), this._transform(t, this._transformState.afterTransform);
			} else e(null);
		}
		destroy(e) {
			super.destroy(e), this._transformState.data !== null && (this._transformState.data = null, this._transformState.afterTransform());
		}
		_transform(e, t) {
			t(null, e);
		}
		_flush(e) {
			e(null);
		}
		_final(e) {
			this._transformState.afterFinal = e, this._flush(Se.bind(this));
		}
	}, N = class extends xe {};
	function Se(e, t) {
		let n = this._transformState.afterFinal;
		if (e) return n(e);
		t != null && this.push(t), this.push(null), n(null);
	}
	function Ce(...e) {
		return new Promise((t, n) => we(...e, (e) => {
			if (e) return n(e);
			t();
		}));
	}
	function we(e, ...t) {
		let n = Array.isArray(e) ? [...e, ...t] : [e, ...t], r = n.length && typeof n[n.length - 1] == `function` ? n.pop() : null;
		if (n.length < 2) throw a.BAD_ARGUMENT(`Pipeline requires at least 2 streams`);
		let i = n[0], o = null, s = null;
		for (let e = 1; e < n.length; e++) o = n[e], De(i) ? i.pipe(o, l) : (c(i, !0, e > 1, l), i.pipe(o)), i = o;
		if (r) {
			let e = !1, t = De(o) || !!(o._writableState && o._writableState.autoDestroy);
			o.on(`error`, (e) => {
				s === null && (s = e);
			}), o.on(`finish`, () => {
				e = !0, t || r(s);
			}), t && o.on(`close`, () => r(s || (e ? null : a.PREMATURE_CLOSE())));
		}
		return o;
		function c(e, t, n, r) {
			e.on(`error`, r), e.on(`close`, i);
			function i() {
				if (t && e._readableState && !e._readableState.ended || n && e._writableState && !e._writableState.ended) return r(a.PREMATURE_CLOSE());
			}
		}
		function l(e) {
			if (e && !s) {
				s = e;
				for (let t of n) t.destroy(e);
			}
		}
	}
	function Te(e) {
		return e;
	}
	function Ee(e) {
		return !!e._readableState || !!e._writableState;
	}
	function De(e) {
		return typeof e._duplexState == `number` && Ee(e);
	}
	function Oe(e) {
		return !!e._readableState && e._readableState.ending;
	}
	function ke(e) {
		return !!e._readableState && e._readableState.ended;
	}
	function Ae(e) {
		return !!e._writableState && e._writableState.ending;
	}
	function je(e) {
		return !!e._writableState && e._writableState.ended;
	}
	function Me(e, t = {}) {
		let n = e._readableState && e._readableState.error || e._writableState && e._writableState.error;
		return !t.all && a.isStreamDestroyed(n) ? null : n;
	}
	function Ne(e) {
		return De(e) && e.readable;
	}
	function Pe(e) {
		return (e._duplexState & 1) != 1 || (e._duplexState & 4) == 4 || !!(e._duplexState & k);
	}
	function Fe(e) {
		return typeof e == `object` && !!e && typeof e.byteLength == `number`;
	}
	function Ie(e) {
		return Fe(e) ? e.byteLength : 1024;
	}
	function P() {}
	function Le() {
		this.destroy(a.ABORTED());
	}
	function Re(e) {
		return e._writev !== ye.prototype._writev && e._writev !== be.prototype._writev;
	}
	t.exports = {
		pipeline: we,
		pipelinePromise: Ce,
		isStream: Ee,
		isStreamx: De,
		isEnding: Oe,
		isEnded: ke,
		isFinishing: Ae,
		isFinished: je,
		isDisturbed: Pe,
		getStreamError: Me,
		Stream: _e,
		Writable: ye,
		Readable: ve,
		Duplex: be,
		Transform: xe,
		PassThrough: N
	};
}));
var yt = c(((e) => {
	let t = pt(), n = t.from([
		117,
		115,
		116,
		97,
		114,
		0
	]), r = t.from([48, 48]), i = t.from([
		117,
		115,
		116,
		97,
		114,
		32
	]), a = t.from([32, 0]);
	e.decodeLongPath = function(e, t) {
		return v(e, 0, e.length, t);
	}, e.encodePax = function(e) {
		let n = ``;
		e.name && (n += y(` path=` + e.name + `
`)), e.linkname && (n += y(` linkpath=` + e.linkname + `
`));
		let r = e.pax;
		if (r) for (let e in r) n += y(` ` + e + `=` + r[e] + `
`);
		return t.from(n);
	}, e.decodePax = function(e) {
		let n = {};
		for (; e.length;) {
			let r = 0;
			for (; r < e.length && e[r] !== 32;) r++;
			let i = parseInt(t.toString(e.subarray(0, r)), 10);
			if (!i) return n;
			let a = t.toString(e.subarray(r + 1, i - 1)), o = a.indexOf(`=`);
			if (o === -1) return n;
			n[a.slice(0, o)] = a.slice(o + 1), e = e.subarray(i);
		}
		return n;
	}, e.encode = function(e) {
		let i = t.alloc(512), a = e.name, o = ``;
		if (e.typeflag === 5 && a[a.length - 1] !== `/` && (a += `/`), t.byteLength(a) !== a.length) return null;
		for (; t.byteLength(a) > 100;) {
			let e = a.indexOf(`/`);
			if (e === -1) return null;
			o += o ? `/` + a.slice(0, e) : a.slice(0, e), a = a.slice(e + 1);
		}
		return t.byteLength(a) > 100 || t.byteLength(o) > 155 || e.linkname && t.byteLength(e.linkname) > 100 ? null : (t.write(i, a), t.write(i, p(e.mode & 4095, 6), 100), t.write(i, p(e.uid, 6), 108), t.write(i, p(e.gid, 6), 116), h(e.size, i, 124), t.write(i, p(e.mtime.getTime() / 1e3 | 0, 11), 136), i[156] = 48 + u(e.type), e.linkname && t.write(i, e.linkname, 157), t.copy(n, i, 257), t.copy(r, i, 263), e.uname && t.write(i, e.uname, 265), e.gname && t.write(i, e.gname, 297), t.write(i, p(e.devmajor || 0, 6), 329), t.write(i, p(e.devminor || 0, 6), 337), o && t.write(i, o, 345), t.write(i, p(f(i), 6), 148), i);
	}, e.decode = function(e, t, n) {
		let r = e[156] === 0 ? 0 : e[156] - 48, i = v(e, 0, 100, t), a = _(e, 100, 8), c = _(e, 108, 8), u = _(e, 116, 8), d = _(e, 124, 12), p = _(e, 136, 12), m = l(r), h = e[157] === 0 ? null : v(e, 157, 100, t), g = v(e, 265, 32), y = v(e, 297, 32), b = _(e, 329, 8), x = _(e, 337, 8), S = f(e);
		if (S === 256) return null;
		if (S !== _(e, 148, 8)) throw Error(`Invalid tar header. Maybe the tar is corrupted or it needs to be gunzipped?`);
		if (o(e)) e[345] && (i = v(e, 345, 155, t) + `/` + i);
		else if (!s(e) && !n) throw Error(`Invalid tar header: unknown format.`);
		return r === 0 && i && i[i.length - 1] === `/` && (r = 5), {
			name: i,
			mode: a,
			uid: c,
			gid: u,
			size: d,
			mtime: /* @__PURE__ */ new Date(1e3 * p),
			type: m,
			linkname: h,
			uname: g,
			gname: y,
			devmajor: b,
			devminor: x,
			pax: null
		};
	};
	function o(e) {
		return t.equals(n, e.subarray(257, 263));
	}
	function s(e) {
		return t.equals(i, e.subarray(257, 263)) && t.equals(a, e.subarray(263, 265));
	}
	function c(e, t, n) {
		return typeof e == `number` ? (e = ~~e, e >= t ? t : e >= 0 || (e += t, e >= 0) ? e : 0) : n;
	}
	function l(e) {
		switch (e) {
			case 0: return `file`;
			case 1: return `link`;
			case 2: return `symlink`;
			case 3: return `character-device`;
			case 4: return `block-device`;
			case 5: return `directory`;
			case 6: return `fifo`;
			case 7: return `contiguous-file`;
			case 72: return `pax-header`;
			case 55: return `pax-global-header`;
			case 27: return `gnu-long-link-path`;
			case 28:
			case 30: return `gnu-long-path`;
		}
		return null;
	}
	function u(e) {
		switch (e) {
			case `file`: return 0;
			case `link`: return 1;
			case `symlink`: return 2;
			case `character-device`: return 3;
			case `block-device`: return 4;
			case `directory`: return 5;
			case `fifo`: return 6;
			case `contiguous-file`: return 7;
			case `pax-header`: return 72;
		}
		return 0;
	}
	function d(e, t, n, r) {
		for (; n < r; n++) if (e[n] === t) return n;
		return r;
	}
	function f(e) {
		let t = 256;
		for (let n = 0; n < 148; n++) t += e[n];
		for (let n = 156; n < 512; n++) t += e[n];
		return t;
	}
	function p(e, t) {
		return e = e.toString(8), e.length > t ? `7777777777777777777`.slice(0, t) + ` ` : `0000000000000000000`.slice(0, t - e.length) + e + ` `;
	}
	function m(e, t, n) {
		t[n] = 128;
		for (let r = 11; r > 0; r--) t[n + r] = e & 255, e = Math.floor(e / 256);
	}
	function h(e, n, r) {
		e.toString(8).length > 11 ? m(e, n, r) : t.write(n, p(e, 11), r);
	}
	function g(e) {
		let t;
		if (e[0] === 128) t = !0;
		else if (e[0] === 255) t = !1;
		else return null;
		let n = [], r;
		for (r = e.length - 1; r > 0; r--) {
			let i = e[r];
			t ? n.push(i) : n.push(255 - i);
		}
		let i = 0, a = n.length;
		for (r = 0; r < a; r++) i += n[r] * 256 ** r;
		return t ? i : -1 * i;
	}
	function _(e, n, r) {
		if (e = e.subarray(n, n + r), n = 0, e[n] & 128) return g(e);
		{
			for (; n < e.length && e[n] === 32;) n++;
			let r = c(d(e, 32, n, e.length), e.length, e.length);
			for (; n < r && e[n] === 0;) n++;
			return r === n ? 0 : parseInt(t.toString(e.subarray(n, r)), 8);
		}
	}
	function v(e, n, r, i) {
		return t.toString(e.subarray(n, d(e, 0, n, n + r)), i);
	}
	function y(e) {
		let n = t.byteLength(e), r = Math.floor(Math.log(n) / Math.log(10)) + 1;
		return n + r >= 10 ** r && r++, n + r + e;
	}
}));
var bt = c(((e, t) => {
	let { Writable: n, Readable: r, getStreamError: i } = vt(), a = ft(), o = pt(), s = yt(), c = o.alloc(0);
	var l = class {
		constructor() {
			this.buffered = 0, this.shifted = 0, this.queue = new a(), this._offset = 0;
		}
		push(e) {
			this.buffered += e.byteLength, this.queue.push(e);
		}
		shiftFirst(e) {
			return this._buffered === 0 ? null : this._next(e);
		}
		shift(e) {
			if (e > this.buffered) return null;
			if (e === 0) return c;
			let t = this._next(e);
			if (e === t.byteLength) return t;
			let n = [t];
			for (; (e -= t.byteLength) > 0;) t = this._next(e), n.push(t);
			return o.concat(n);
		}
		_next(e) {
			let t = this.queue.peek(), n = t.byteLength - this._offset;
			if (e >= n) {
				let e = this._offset ? t.subarray(this._offset, t.byteLength) : t;
				return this.queue.shift(), this._offset = 0, this.buffered -= n, this.shifted += n, e;
			}
			return this.buffered -= e, this.shifted += e, t.subarray(this._offset, this._offset += e);
		}
	}, u = class extends r {
		constructor(e, t, n) {
			super(), this.header = t, this.offset = n, this._parent = e;
		}
		_read(e) {
			this.header.size === 0 && this.push(null), this._parent._stream === this && this._parent._update(), e(null);
		}
		_predestroy() {
			this._parent.destroy(i(this));
		}
		_detach() {
			this._parent._stream === this && (this._parent._stream = null, this._parent._missing = p(this.header.size), this._parent._update());
		}
		_destroy(e) {
			this._detach(), e(null);
		}
	}, d = class extends n {
		constructor(e) {
			super(e), e ||= {}, this._buffer = new l(), this._offset = 0, this._header = null, this._stream = null, this._missing = 0, this._longHeader = !1, this._callback = f, this._locked = !1, this._finished = !1, this._pax = null, this._paxGlobal = null, this._gnuLongPath = null, this._gnuLongLinkPath = null, this._filenameEncoding = e.filenameEncoding || `utf-8`, this._allowUnknownFormat = !!e.allowUnknownFormat, this._unlockBound = this._unlock.bind(this);
		}
		_unlock(e) {
			this._locked = !1, e ? (this.destroy(e), this._continueWrite(e)) : this._update();
		}
		_consumeHeader() {
			if (this._locked) return !1;
			this._offset = this._buffer.shifted;
			try {
				this._header = s.decode(this._buffer.shift(512), this._filenameEncoding, this._allowUnknownFormat);
			} catch (e) {
				return this._continueWrite(e), !1;
			}
			if (!this._header) return !0;
			switch (this._header.type) {
				case `gnu-long-path`:
				case `gnu-long-link-path`:
				case `pax-global-header`:
				case `pax-header`: return this._longHeader = !0, this._missing = this._header.size, !0;
			}
			return this._locked = !0, this._applyLongHeaders(), this._header.size === 0 || this._header.type === `directory` ? (this.emit(`entry`, this._header, this._createStream(), this._unlockBound), !0) : (this._stream = this._createStream(), this._missing = this._header.size, this.emit(`entry`, this._header, this._stream, this._unlockBound), !0);
		}
		_applyLongHeaders() {
			this._gnuLongPath &&= (this._header.name = this._gnuLongPath, null), this._gnuLongLinkPath &&= (this._header.linkname = this._gnuLongLinkPath, null), this._pax &&= (this._pax.path && (this._header.name = this._pax.path), this._pax.linkpath && (this._header.linkname = this._pax.linkpath), this._pax.size && (this._header.size = parseInt(this._pax.size, 10)), this._header.pax = this._pax, null);
		}
		_decodeLongHeader(e) {
			switch (this._header.type) {
				case `gnu-long-path`:
					this._gnuLongPath = s.decodeLongPath(e, this._filenameEncoding);
					break;
				case `gnu-long-link-path`:
					this._gnuLongLinkPath = s.decodeLongPath(e, this._filenameEncoding);
					break;
				case `pax-global-header`:
					this._paxGlobal = s.decodePax(e);
					break;
				case `pax-header`: this._pax = this._paxGlobal === null ? s.decodePax(e) : Object.assign({}, this._paxGlobal, s.decodePax(e));
			}
		}
		_consumeLongHeader() {
			this._longHeader = !1, this._missing = p(this._header.size);
			let e = this._buffer.shift(this._header.size);
			try {
				this._decodeLongHeader(e);
			} catch (e) {
				return this._continueWrite(e), !1;
			}
			return !0;
		}
		_consumeStream() {
			let e = this._buffer.shiftFirst(this._missing);
			if (e === null) return !1;
			this._missing -= e.byteLength;
			let t = this._stream.push(e);
			return this._missing === 0 ? (this._stream.push(null), t && this._stream._detach(), t && this._locked === !1) : t;
		}
		_createStream() {
			return new u(this, this._header, this._offset);
		}
		_update() {
			for (; this._buffer.buffered > 0 && !this.destroying;) if (this._missing > 0) {
				if (this._stream !== null) {
					if (this._consumeStream() === !1) return;
					continue;
				}
				if (this._longHeader === !0) {
					if (this._missing > this._buffer.buffered) break;
					if (this._consumeLongHeader() === !1) return !1;
					continue;
				}
				let e = this._buffer.shiftFirst(this._missing);
				e !== null && (this._missing -= e.byteLength);
			} else {
				if (this._buffer.buffered < 512) break;
				if (this._stream !== null || this._consumeHeader() === !1) return;
			}
			this._continueWrite(null);
		}
		_continueWrite(e) {
			let t = this._callback;
			this._callback = f, t(e);
		}
		_write(e, t) {
			this._callback = t, this._buffer.push(e), this._update();
		}
		_final(e) {
			this._finished = this._missing === 0 && this._buffer.buffered === 0, e(this._finished ? null : Error(`Unexpected end of data`));
		}
		_predestroy() {
			this._continueWrite(null);
		}
		_destroy(e) {
			this._stream && this._stream.destroy(i(this)), e(null);
		}
		[Symbol.asyncIterator]() {
			let e = null, t = null, n = null, r = null, i = null, a = this;
			return this.on(`entry`, c), this.on(`error`, (t) => {
				e = t;
			}), this.on(`close`, l), {
				[Symbol.asyncIterator]() {
					return this;
				},
				next() {
					return new Promise(s);
				},
				return() {
					return u(null);
				},
				throw(e) {
					return u(e);
				}
			};
			function o(e) {
				if (!i) return;
				let t = i;
				i = null, t(e);
			}
			function s(i, s) {
				if (e) return s(e);
				r ? (i({
					value: r,
					done: !1
				}), r = null) : (t = i, n = s, o(null), a._finished && t && (t({
					value: void 0,
					done: !0
				}), t = n = null));
			}
			function c(e, a, o) {
				i = o, a.on(`error`, f), t ? (t({
					value: a,
					done: !1
				}), t = n = null) : r = a;
			}
			function l() {
				o(e), t &&= (e ? n(e) : t({
					value: void 0,
					done: !0
				}), n = null);
			}
			function u(e) {
				return a.destroy(e), o(e), new Promise((t, n) => {
					if (a.destroyed) return t({
						value: void 0,
						done: !0
					});
					a.once(`close`, function() {
						e ? n(e) : t({
							value: void 0,
							done: !0
						});
					});
				});
			}
		}
	};
	t.exports = function(e) {
		return new d(e);
	};
	function f() {}
	function p(e) {
		return e &= 511, e && 512 - e;
	}
}));
var xt = c(((t, n) => {
	let r = {
		S_IFMT: 61440,
		S_IFDIR: 16384,
		S_IFCHR: 8192,
		S_IFBLK: 24576,
		S_IFIFO: 4096,
		S_IFLNK: 40960
	};
	try {
		n.exports = p(`fs`).constants || r;
	} catch {
		n.exports = r;
	}
}));
var St = c(((e, t) => {
	let { Readable: n, Writable: r, getStreamError: i } = vt(), a = pt(), o = xt(), s = yt(), c = a.alloc(1024);
	var l = class extends r {
		constructor(e, t, n) {
			super({
				mapWritable: m,
				eagerOpen: !0
			}), this.written = 0, this.header = t, this._callback = n, this._linkname = null, this._isLinkname = t.type === `symlink` && !t.linkname, this._isVoid = t.type !== `file` && t.type !== `contiguous-file`, this._finished = !1, this._pack = e, this._openCallback = null, this._pack._stream === null ? this._pack._stream = this : this._pack._pending.push(this);
		}
		_open(e) {
			this._openCallback = e, this._pack._stream === this && this._continueOpen();
		}
		_continuePack(e) {
			if (this._callback === null) return;
			let t = this._callback;
			this._callback = null, t(e);
		}
		_continueOpen() {
			this._pack._stream === null && (this._pack._stream = this);
			let e = this._openCallback;
			if (this._openCallback = null, e !== null) {
				if (this._pack.destroying) return e(Error(`pack stream destroyed`));
				if (this._pack._finalized) return e(Error(`pack stream is already finalized`));
				this._pack._stream = this, this._isLinkname || this._pack._encode(this.header), this._isVoid && (this._finish(), this._continuePack(null)), e(null);
			}
		}
		_write(e, t) {
			if (this._isLinkname) return this._linkname = this._linkname ? a.concat([this._linkname, e]) : e, t(null);
			if (this._isVoid) return e.byteLength > 0 ? t(Error(`No body allowed for this entry`)) : t();
			if (this.written += e.byteLength, this._pack.push(e)) return t();
			this._pack._drain = t;
		}
		_finish() {
			this._finished || (this._finished = !0, this._isLinkname && (this.header.linkname = this._linkname ? a.toString(this._linkname, `utf-8`) : ``, this._pack._encode(this.header)), p(this._pack, this.header.size), this._pack._done(this));
		}
		_final(e) {
			if (this.written !== this.header.size) return e(Error(`Size mismatch`));
			this._finish(), e(null);
		}
		_getError() {
			return i(this) || Error(`tar entry destroyed`);
		}
		_predestroy() {
			this._pack.destroy(this._getError());
		}
		_destroy(e) {
			this._pack._done(this), this._continuePack(this._finished ? null : this._getError()), e();
		}
	}, u = class extends n {
		constructor(e) {
			super(e), this._drain = f, this._finalized = !1, this._finalizing = !1, this._pending = [], this._stream = null;
		}
		entry(e, t, n) {
			if (this._finalized || this.destroying) throw Error(`already finalized or destroyed`);
			typeof t == `function` && (n = t, t = null), n ||= f, e.size && e.type !== `symlink` || (e.size = 0), e.type ||= d(e.mode), e.mode ||= e.type === `directory` ? 493 : 420, e.uid ||= 0, e.gid ||= 0, e.mtime ||= /* @__PURE__ */ new Date(), typeof t == `string` && (t = a.from(t));
			let r = new l(this, e, n);
			return a.isBuffer(t) ? (e.size = t.byteLength, r.write(t), r.end(), r) : (r._isVoid, r);
		}
		finalize() {
			this._stream || this._pending.length > 0 ? this._finalizing = !0 : this._finalized || (this._finalized = !0, this.push(c), this.push(null));
		}
		_done(e) {
			e === this._stream && (this._stream = null, this._finalizing && this.finalize(), this._pending.length && this._pending.shift()._continueOpen());
		}
		_encode(e) {
			if (!e.pax) {
				let t = s.encode(e);
				if (t) {
					this.push(t);
					return;
				}
			}
			this._encodePax(e);
		}
		_encodePax(e) {
			let t = s.encodePax({
				name: e.name,
				linkname: e.linkname,
				pax: e.pax
			}), n = {
				name: `PaxHeader`,
				mode: e.mode,
				uid: e.uid,
				gid: e.gid,
				size: t.byteLength,
				mtime: e.mtime,
				type: `pax-header`,
				linkname: e.linkname && `PaxHeader`,
				uname: e.uname,
				gname: e.gname,
				devmajor: e.devmajor,
				devminor: e.devminor
			};
			this.push(s.encode(n)), this.push(t), p(this, t.byteLength), n.size = e.size, n.type = e.type, this.push(s.encode(n));
		}
		_doDrain() {
			let e = this._drain;
			this._drain = f, e();
		}
		_predestroy() {
			let e = i(this);
			for (this._stream && this._stream.destroy(e); this._pending.length;) {
				let t = this._pending.shift();
				t.destroy(e), t._continueOpen();
			}
			this._doDrain();
		}
		_read(e) {
			this._doDrain(), e();
		}
	};
	t.exports = function(e) {
		return new u(e);
	};
	function d(e) {
		switch (e & o.S_IFMT) {
			case o.S_IFBLK: return `block-device`;
			case o.S_IFCHR: return `character-device`;
			case o.S_IFDIR: return `directory`;
			case o.S_IFIFO: return `fifo`;
			case o.S_IFLNK: return `symlink`;
		}
		return `file`;
	}
	function f() {}
	function p(e, t) {
		t &= 511, t && e.push(c.subarray(0, 512 - t));
	}
	function m(e) {
		return a.isBuffer(e) ? e : a.from(e);
	}
}));
var Ct = d(c(((e) => {
	e.extract = bt(), e.pack = St();
}))(), 1);
var wt = class {
	constructor() {
		let e = m.createGzip();
		this.pack = Ct.pack(), this.readable = this.pack.pipe(e);
	}
	async addFile(e) {
		return new Promise((t, n) => {
			let r = this.pack.entry(`size` in e ? {
				name: e.name,
				size: e.size,
				mode: e.mode
			} : {
				name: e.name,
				size: Buffer.byteLength(e.content),
				mode: e.mode
			}, (e) => {
				if (e) return n(e);
				t();
			});
			e.content instanceof Readable ? e.content.pipe(r) : r.end(e.content);
		});
	}
	async end() {
		return new Promise((e, t) => {
			this.readable.on(`error`, t), this.readable.on(`end`, e), this.pack.finalize();
		});
	}
};
function Tt(e) {
	return new Promise((t, n) => {
		let r = [];
		e.on(`error`, (e) => n(e)), e.on(`data`, (e) => r.push(e)), e.on(`end`, () => t(Buffer.concat(r)));
	});
}
function Et(e) {
	if (!n$2.posix.isAbsolute(e.cwd)) throw Error(`cwd dir must be absolute`);
	if (!n$2.posix.isAbsolute(e.extractDir)) throw Error(`extractDir must be absolute`);
	let t = n$2.posix.isAbsolute(e.filePath) ? n$2.posix.normalize(e.filePath) : n$2.posix.join(e.cwd, e.filePath);
	return n$2.posix.relative(e.extractDir, t);
}
const I = (e) => {
	let t = Object.entries(e ?? {}).filter(([e]) => e.startsWith(`__`));
	return Object.fromEntries(t);
};
var Dt = c(((t, n) => {
	var r = Object.defineProperty, i = Object.getOwnPropertyDescriptor, a = Object.getOwnPropertyNames, o = Object.prototype.hasOwnProperty, s = (e, t) => {
		for (var n in t) r(e, n, {
			get: t[n],
			enumerable: !0
		});
	}, c = (e, t, n, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of a(t)) !o.call(e, c) && c !== n && r(e, c, {
			get: () => t[c],
			enumerable: !(s = i(t, c)) || s.enumerable
		});
		return e;
	}, l = (e) => c(r({}, `__esModule`, { value: !0 }), e), u = {};
	s(u, {
		KNOWN_AGENTS: () => T,
		determineAgent: () => E
	}), n.exports = l(u);
	var d = p(`node:fs/promises`), f = p(`node:fs`);
	let p$1 = `cursor`, m = `cursor-cli`, h = `claude`, g = `cowork`, _ = `devin`, v = `replit`, y = `gemini`, b = `codex`, x = `antigravity`, S = `augment-cli`, C = `opencode`, w = `github-copilot`, T = {
		CURSOR: p$1,
		CURSOR_CLI: m,
		CLAUDE: h,
		COWORK: g,
		DEVIN: _,
		REPLIT: v,
		GEMINI: y,
		CODEX: b,
		ANTIGRAVITY: x,
		AUGMENT_CLI: S,
		OPENCODE: C,
		GITHUB_COPILOT: w,
		V0: `v0`
	};
	async function E() {
		if (process.env.AI_AGENT) {
			let e = process.env.AI_AGENT.trim();
			if (e) return e === w || e === `github-copilot-cli` ? {
				isAgent: !0,
				agent: { name: w }
			} : e === `v0` ? {
				isAgent: !0,
				agent: { name: `v0` }
			} : {
				isAgent: !0,
				agent: { name: e }
			};
		}
		if (process.env.CURSOR_TRACE_ID) return {
			isAgent: !0,
			agent: { name: p$1 }
		};
		if (process.env.CURSOR_AGENT || process.env.CURSOR_EXTENSION_HOST_ROLE === `agent-exec`) return {
			isAgent: !0,
			agent: { name: m }
		};
		if (process.env.GEMINI_CLI) return {
			isAgent: !0,
			agent: { name: y }
		};
		if (process.env.CODEX_SANDBOX || process.env.CODEX_CI || process.env.CODEX_THREAD_ID) return {
			isAgent: !0,
			agent: { name: b }
		};
		if (process.env.ANTIGRAVITY_AGENT) return {
			isAgent: !0,
			agent: { name: x }
		};
		if (process.env.AUGMENT_AGENT) return {
			isAgent: !0,
			agent: { name: S }
		};
		if (process.env.OPENCODE_CLIENT) return {
			isAgent: !0,
			agent: { name: C }
		};
		if (process.env.CLAUDECODE || process.env.CLAUDE_CODE) return process.env.CLAUDE_CODE_IS_COWORK ? {
			isAgent: !0,
			agent: { name: g }
		} : {
			isAgent: !0,
			agent: { name: h }
		};
		if (process.env.REPL_ID) return {
			isAgent: !0,
			agent: { name: v }
		};
		if (process.env.COPILOT_MODEL || process.env.COPILOT_ALLOW_ALL || process.env.COPILOT_GITHUB_TOKEN) return {
			isAgent: !0,
			agent: { name: w }
		};
		try {
			return await (0, d.access)(`/opt/.devin`, f.constants.F_OK), {
				isAgent: !0,
				agent: { name: _ }
			};
		} catch {}
		return {
			isAgent: !1,
			agent: void 0
		};
	}
}))();
let Ot;
function kt() {
	return process.env.VERCEL_TELEMETRY_DISABLED || process.env.VERCEL_SANDBOX_TELEMETRY_DISABLED ? Promise.resolve(void 0) : (Ot ||= (0, Dt.determineAgent)().then((e) => e.isAgent ? e.agent.name : void 0, () => void 0), Ot);
}
var At = c(((t, n) => {
	var r = p(`stream`).Transform;
	function i(e) {
		if (!(this instanceof i)) throw TypeError(`Cannot call a class as a function`);
		e ||= {}, r.call(this, { objectMode: !0 }), this._memory = ``, this._emitInvalidLines = e.emitInvalidLines || !1;
	}
	i.prototype = Object.create(r.prototype), i.prototype._handleLines = function(e, t) {
		for (var n = 0; n < e.length; n++) if (e[n] !== ``) {
			var r = null, i = null;
			try {
				i = JSON.parse(e[n]);
			} catch (t) {
				t.source = e[n], r = t;
			}
			if (r) {
				if (this._emitInvalidLines) this.emit(`invalid-line`, r);
				else return t(r);
			} else this.push(i);
		}
		t(null);
	}, i.prototype._transform = function(e, t, n) {
		var r = (this._memory + e.toString()).split(`
`);
		this._memory = r.pop(), this._handleLines(r, n);
	}, i.prototype._flush = function(e) {
		if (!this._memory) return e(null);
		var t = this._memory;
		this._memory = ``, this._handleLines([t], e);
	}, n.exports = i;
}));
var jt = c(((t, n) => {
	var r = p(`stream`).Transform;
	function i() {
		if (!(this instanceof i)) throw TypeError(`Cannot call a class as a function`);
		r.call(this, { objectMode: !0 });
	}
	i.prototype = Object.create(r.prototype), i.prototype._transform = function(e, t, n) {
		var r;
		try {
			r = JSON.stringify(e);
		} catch (t) {
			return t.source = e, n(t);
		}
		n(null, r + `
`);
	}, n.exports = i;
}));
var Mt = c(((e) => {
	var t = At();
	jt(), e.parse = function(e) {
		return new t(e);
	};
}));
var Nt = c(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, s = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, c = (e) => s(n({}, `__esModule`, { value: !0 }), e), l = {};
	o(l, { version: () => u }), t.exports = c(l);
	let u = `4.0.0`;
}));
var Pt = c(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, s = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, c = (e) => s(n({}, `__esModule`, { value: !0 }), e), l = {};
	o(l, { exchangeVercelOidcToken: () => p }), t.exports = c(l);
	var u = Nt();
	let d = new class {
		constructor(e) {
			this.maxEntries = e, this.entries = /* @__PURE__ */ new Map();
		}
		get(e) {
			let t = this.entries.get(e);
			if (t !== void 0) {
				if (t.expiresAt <= Date.now()) this.entries.delete(e);
				else return this.entries.delete(e), this.entries.set(e, t), t.token;
			}
		}
		set({ key: e, token: t, expiresAt: n }) {
			for (this.entries.delete(e), this.entries.set(e, {
				token: t,
				expiresAt: n
			}); this.entries.size > this.maxEntries;) {
				let e = this.entries.keys().next().value;
				if (e === void 0) break;
				this.entries.delete(e);
			}
		}
	}(1e3);
	async function f(e) {
		let t = JSON.stringify([
			e.token,
			e.audience,
			e.jti
		]), n = await crypto.subtle.digest(`SHA-256`, new TextEncoder().encode(t));
		return Array.from(new Uint8Array(n)).map((e) => e.toString(16).padStart(2, `0`)).join(``);
	}
	async function p(e) {
		let t = await f(e);
		if (!e.skipCache) {
			let e = d.get(t);
			if (e !== void 0) return e;
		}
		let n = await fetch(`https://oidc.vercel.com/~token`, {
			method: `POST`,
			headers: {
				"Content-Type": `application/json`,
				Accept: `application/json`,
				"User-Agent": `@vercel/oidc@${u.version}`
			},
			body: JSON.stringify({
				token: e.token,
				aud: e.audience,
				...e.jti ? { jti: e.jti } : void 0
			})
		});
		if (!n.ok) throw Error(`Failed to exchange token: ${await m(n)}`);
		let r;
		try {
			r = await n.json();
		} catch {
			throw Error(`Failed to exchange token: response was not valid JSON`);
		}
		if (!r || typeof r != `object` || !(`token` in r) || typeof r.token != `string`) throw Error(`Failed to exchange token: response did not contain a token`);
		let { token: i } = r, a = `expiry` in r && typeof r.expiry == `number` ? r.expiry : void 0;
		if (a !== void 0) {
			let e = a * 1e3;
			e > Date.now() && d.set({
				key: t,
				token: i,
				expiresAt: e
			});
		}
		return i;
	}
	async function m(e) {
		try {
			let t = await e.json();
			if (t && typeof t == `object` && `error` in t && typeof t.error == `string`) return t.error;
		} catch {}
		return e.statusText || `HTTP ${e.status}`;
	}
}));
var Ft = c(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, s = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, c = (e) => s(n({}, `__esModule`, { value: !0 }), e), l = {};
	o(l, {
		SYMBOL_FOR_REQ_CONTEXT: () => u,
		getContext: () => d
	}), t.exports = c(l);
	let u = Symbol.for(`@vercel/request-context`);
	function d() {
		return globalThis[u]?.get?.() ?? {};
	}
}));
var It = c(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, s = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, c = (e) => s(n({}, `__esModule`, { value: !0 }), e), l = {};
	o(l, { getVercelOidcTokenSync: () => d }), t.exports = c(l);
	var u = Ft();
	function d() {
		let e = (0, u.getContext)().headers?.[`x-vercel-oidc-token`] ?? process.env.VERCEL_OIDC_TOKEN;
		if (!e) throw Error(`The 'x-vercel-oidc-token' header is missing from the request.`);
		return e;
	}
}));
var Lt = c(((n, r) => {
	var i = Object.defineProperty, o = Object.getOwnPropertyDescriptor, s = Object.getOwnPropertyNames, c = Object.prototype.hasOwnProperty, l = (e, t) => {
		for (var n in t) i(e, n, {
			get: t[n],
			enumerable: !0
		});
	}, u = (e, t, n, r) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let a of s(t)) !c.call(e, a) && a !== n && i(e, a, {
			get: () => t[a],
			enumerable: !(r = o(t, a)) || r.enumerable
		});
		return e;
	}, d$1 = (e) => u(i({}, `__esModule`, { value: !0 }), e), f = {};
	l(f, { getVercelOidcToken: () => v }), r.exports = d$1(f);
	var p$2 = p(`node:fs/promises`), m = Pt(), h = Ft(), g = It(), _ = t$3();
	async function v(e) {
		let n = ``, r, i = (0, h.getContext)().headers?.[`x-vercel-oidc-token`] ? null : await y();
		try {
			n = i ?? (0, g.getVercelOidcTokenSync)();
		} catch (e) {
			r = e;
		}
		try {
			let [{ getTokenPayload: r, isExpired: i }, { refreshToken: a }] = await Promise.all([await import("./_32.mjs").then((e) => d(e.default)), await import("./_29.mjs").then((e) => d(e.default))]);
			(!n || i(r(n), e?.expirationBufferMs)) && (await a(e), n = (0, g.getVercelOidcTokenSync)());
		} catch (e) {
			let t = r instanceof Error ? r.message : ``;
			throw e instanceof Error && (t = `${t}
${e.message}`), t ? new _.VercelOidcTokenError(t) : e;
		}
		return e?.audience && (n = await (0, m.exchangeVercelOidcToken)({
			token: n,
			audience: e.audience,
			jti: e.jti,
			skipCache: e.skipCache
		})), n;
	}
	async function y() {
		let e = process.env.VERCEL_OIDC_TOKEN_FILE;
		if (!e) return null;
		let t = (await (0, p$2.readFile)(e, `utf8`)).trim();
		if (!t) throw new _.VercelOidcTokenError(`The Vercel OIDC token file is empty: ${e}`);
		return t;
	}
}));
var Rt = c(((e, n) => {
	var r = Object.defineProperty, i = Object.getOwnPropertyDescriptor, a = Object.getOwnPropertyNames, s = Object.prototype.hasOwnProperty, c = (e, t) => {
		for (var n in t) r(e, n, {
			get: t[n],
			enumerable: !0
		});
	}, l = (e, t, n, o) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of a(t)) !s.call(e, c) && c !== n && r(e, c, {
			get: () => t[c],
			enumerable: !(o = i(t, c)) || o.enumerable
		});
		return e;
	}, u = (e) => l(r({}, `__esModule`, { value: !0 }), e), d$2 = {};
	c(d$2, {
		AccessTokenMissingError: () => g.AccessTokenMissingError,
		RefreshAccessTokenFailedError: () => g.RefreshAccessTokenFailedError,
		exchangeVercelOidcToken: () => _.exchangeVercelOidcToken,
		getContext: () => m.getContext,
		getVercelOidcToken: () => f.getVercelOidcToken,
		getVercelOidcTokenSync: () => p.getVercelOidcTokenSync,
		getVercelToken: () => v.getVercelToken,
		verifyVercelOidcToken: () => h.verifyVercelOidcToken
	}), n.exports = u(d$2);
	var f = Lt(), p = It(), m = Ft(), h = { verifyVercelOidcToken: async (...e) => (await import("./_35.mjs").then((e) => d(e.default))).verifyVercelOidcToken(...e) }, g = n$3(), _ = Pt(), v = { getVercelToken: async (...e) => (await import("./_32.mjs").then((e) => d(e.default))).getVercelToken(...e) };
}));
var zt = d(Mt(), 1);
var Bt = Rt();
function Vt(e) {
	return 400 * 2 ** e;
}
function Ht(e, t) {
	return new Promise((n, r) => {
		if (t?.aborted) return r(t.reason);
		let i = () => {
			clearTimeout(a), r(t.reason);
		}, a = setTimeout(() => {
			t?.removeEventListener(`abort`, i), n();
		}, e);
		t?.addEventListener(`abort`, i, { once: !0 });
	});
}
const Ut = /* @__PURE__ */ new WeakSet();
function Wt(e) {
	return typeof e == `object` && !!e && Ut.has(e);
}
async function Gt(e, t = !1) {
	try {
		return { bytesWritten: (await F(Se, e)).json.bytesWritten };
	} catch (e) {
		throw t && typeof e == `object` && e && Ut.add(e), e;
	}
}
async function Kt(e) {
	let t = await e.text(), n;
	try {
		let e = JSON.parse(t)?.error?.bytesWritten;
		Number.isSafeInteger(e) && e >= 0 && (n = e);
	} catch {}
	return {
		bytesWritten: n,
		response: new Response(t, {
			status: e.status,
			statusText: e.statusText,
			headers: e.headers
		})
	};
}
const qt = 3e5;
function Jt(e) {
	return e.exp === void 0 ? void 0 : e.exp * 1e3;
}
function Yt(e) {
	if (e.split(`.`).length !== 3) return null;
	try {
		let t = JSON.parse(Buffer.from(e.split(`.`)[1], `base64url`).toString(`utf8`));
		return t.owner_id ? {
			owner_id: t.owner_id,
			project_id: t.project_id,
			exp: typeof t.exp == `number` ? t.exp : void 0
		} : null;
	} catch {
		return null;
	}
}
var L = class extends it {
	constructor(e) {
		super({
			baseUrl: e.baseUrl ?? `https://api.vercel.com`,
			token: e.token,
			debug: !1,
			fetch: e.fetch
		}), this.teamId = e.teamId, this.isJwtToken = !1;
		let t = Yt(e.token);
		t && (this.isJwtToken = !0, this.projectId = t.project_id, this.teamId = t.owner_id, this.tokenExpiresAt = Jt(t));
	}
	async ensureValidToken() {
		if (this.isJwtToken && !(this.tokenExpiresAt !== void 0 && this.tokenExpiresAt - Date.now() > qt)) return this.tokenRefresh ??= this.refreshToken().finally(() => {
			this.tokenRefresh = void 0;
		}), this.tokenRefresh;
	}
	async refreshToken() {
		try {
			let e = await (0, Bt.getVercelOidcToken)({
				expirationBufferMs: qt,
				team: this.teamId,
				project: this.projectId
			});
			if (e !== this.token) {
				this.token = e;
				let t = Yt(e);
				t && (this.teamId = t.owner_id, this.tokenExpiresAt = Jt(t));
			}
		} catch {}
	}
	async request(e, t) {
		await this.ensureValidToken();
		let n = await kt(), r = n ? ` agent/${n}` : ``;
		return super.request(e, {
			...t,
			query: {
				teamId: this.teamId,
				...t?.query
			},
			headers: {
				"content-type": `application/json`,
				"user-agent": `vercel/sandbox/4.0.0${r} (Node.js/${process.version}; ${y.platform()}/${y.arch()})`,
				...t?.headers
			}
		});
	}
	async getSession(e) {
		let t = I(e), n = new URLSearchParams(t).toString();
		return n = n ? `?${n}` : ``, F(ye, await this.request(`/v2/sandboxes/sessions/${e.sessionId}${n}`, { signal: e.signal }));
	}
	async createSandbox(e) {
		let t = I(e), n = e.runtime === void 0 ? `/v3/sandboxes` : `/v2/sandboxes`;
		return F(ze, await this.request(n, {
			method: `POST`,
			body: JSON.stringify({
				projectId: e.projectId,
				ports: e.ports,
				source: e.source,
				timeout: e.timeout,
				resources: e.resources,
				runtime: e.runtime,
				image: e.image,
				name: e.name,
				persistent: e.persistent,
				networkPolicy: e.networkPolicy ? He(e.networkPolicy) : void 0,
				networkId: e.networkId,
				env: e.env,
				tags: e.tags,
				snapshotExpiration: e.snapshotExpiration,
				keepLastSnapshots: e.keepLastSnapshots,
				mounts: e.mounts,
				region: e.region,
				failoverRegions: e.failoverRegions,
				credentials: e.credentials,
				...t
			}),
			signal: e.signal
		}));
	}
	async forkSandbox(e) {
		let t = I(e);
		return F(ze, await this.request(`/v2/sandboxes/${encodeURIComponent(e.sourceSandbox)}/fork`, {
			method: `POST`,
			query: { projectId: e.projectId },
			body: JSON.stringify({
				name: e.name,
				ports: e.ports,
				timeout: e.timeout,
				resources: e.resources,
				image: e.image,
				persistent: e.persistent,
				networkPolicy: e.networkPolicy ? He(e.networkPolicy) : void 0,
				networkId: e.networkId,
				env: e.env,
				mounts: e.mounts,
				tags: e.tags,
				snapshotExpiration: e.snapshotExpiration,
				keepLastSnapshots: e.keepLastSnapshots,
				region: e.region,
				failoverRegions: e.failoverRegions,
				...t
			}),
			signal: e.signal
		}));
	}
	async runCommand(e) {
		if (e.wait) {
			let t = await this.request(`/v2/sandboxes/sessions/${e.sessionId}/cmd`, {
				method: `POST`,
				body: JSON.stringify({
					command: e.command,
					args: e.args,
					cwd: e.cwd,
					env: e.env,
					sudo: e.sudo,
					wait: !0,
					attachStdin: e.attachStdin || void 0,
					logs: e.logs || void 0,
					timeout: e.timeout
				}),
				signal: e.signal,
				retry: { retries: 0 }
			});
			if (t.ok || await F(Fc.any(), t), t.headers.get(`content-type`) !== `application/x-ndjson`) throw new D(t, {
				message: `Expected a stream of command data`,
				sessionId: e.sessionId
			});
			if (t.body === null) throw new D(t, {
				message: `No response body`,
				sessionId: e.sessionId
			});
			let n = Zt(t.body, e.signal), r;
			try {
				let t = await n.next();
				if (t.done) throw new O(`stream_ended_early`, `Stream ended before command data was received`, e.sessionId);
				r = N.parse(t.value).command;
			} catch (e) {
				throw await n.return(), e;
			}
			let i = {
				stdout: 0,
				stderr: 0
			}, a = (async () => {
				try {
					for (;;) {
						let t = await n.next();
						if (t.done) throw new Xt(`Stream ended before command finished`);
						if (t.value?.command) return Ce.parse(t.value).command;
						let r = ke.parse(t.value);
						if (r.stream === `error`) throw new O(r.data.code, r.data.message, e.sessionId);
						e.onLog?.(r), i[r.stream] += r.data.length;
					}
				} catch (t) {
					if (e.signal?.aborted || !(t instanceof Xt)) throw t;
					if (e.logs) for await (let t of this.getLogsStream({
						sessionId: e.sessionId,
						cmdId: r.id,
						signal: e.signal
					}, i)) e.onLog?.(t);
					return (await this.getCommand({
						sessionId: e.sessionId,
						cmdId: r.id,
						wait: !0,
						signal: e.signal
					})).json.command;
				} finally {
					await n.return();
				}
			})();
			return {
				command: r,
				finished: a
			};
		}
		return F(N, await this.request(`/v2/sandboxes/sessions/${e.sessionId}/cmd`, {
			method: `POST`,
			body: JSON.stringify({
				command: e.command,
				args: e.args,
				cwd: e.cwd,
				env: e.env,
				sudo: e.sudo,
				attachStdin: e.attachStdin || void 0,
				timeout: e.timeout
			}),
			signal: e.signal
		}));
	}
	async getCommand(e) {
		let t = `/v2/sandboxes/sessions/${e.sessionId}/cmd/${e.cmdId}`, n, r = await Qe(async () => {
			let r = await this.request(t, {
				signal: e.signal,
				query: e.wait ? { wait: `true` } : void 0,
				retry: { retries: 0 }
			});
			return n = r.ok ? await r.text() : void 0, r;
		})(t, {
			signal: e.signal,
			retry: { retries: 2 }
		});
		return e.wait ? F(Ce, r, n) : F(N, r, n);
	}
	async openInteractive(e) {
		return F(be, await this.request(`/v2/sandboxes/sessions/${e.sessionId}/interactive`, {
			method: `POST`,
			body: JSON.stringify({}),
			signal: e.signal
		}));
	}
	async mkDir(e) {
		return F(we, await this.request(`/v2/sandboxes/sessions/${e.sessionId}/fs/mkdir`, {
			method: `POST`,
			body: JSON.stringify({
				path: e.path,
				cwd: e.cwd
			}),
			signal: e.signal
		}));
	}
	getFileWriter(e) {
		let t = new wt();
		return {
			response: (async () => this.request(`/v2/sandboxes/sessions/${e.sessionId}/fs/write`, {
				method: `POST`,
				headers: {
					"content-type": `application/gzip`,
					"x-cwd": e.extractDir
				},
				body: await Tt(t.readable),
				signal: e.signal
			}))(),
			writer: t
		};
	}
	async listSessions(e) {
		return F(xe, await this.request(`/v2/sandboxes/sessions`, {
			query: {
				project: e.projectId,
				name: e.name,
				limit: e.limit,
				cursor: e.cursor,
				sortOrder: e.sortOrder
			},
			method: `GET`,
			signal: e.signal
		}));
	}
	async listSnapshots(e) {
		return F(Ae, await this.request(`/v2/sandboxes/snapshots`, {
			query: {
				project: e.projectId,
				name: e.name,
				limit: e.limit,
				cursor: e.cursor,
				sortOrder: e.sortOrder
			},
			method: `GET`,
			signal: e.signal
		}));
	}
	async getSnapshotTree(e) {
		return F(Me, await this.request(`/v2/sandboxes/snapshots/tree`, {
			query: {
				project: e.projectId,
				snapshotId: e.snapshotId,
				limit: e.limit,
				sortOrder: e.sortOrder
			},
			method: `GET`,
			signal: e.signal
		}));
	}
	async listDrives(e) {
		return F(Ie, await this.request(`/v2/sandboxes/drives`, {
			query: {
				projectId: e.projectId,
				limit: e.limit,
				cursor: e.cursor,
				sortBy: e.sortBy,
				sortOrder: e.sortOrder,
				namePrefix: e.namePrefix
			},
			method: `GET`,
			signal: e.signal
		}));
	}
	async getDrive(e) {
		return F(P, await this.request(`/v2/sandboxes/drives/${encodeURIComponent(e.name)}`, {
			method: `GET`,
			query: { projectId: e.projectId },
			signal: e.signal
		}));
	}
	async getOrCreateDrive(e) {
		return F(P, await this.request(`/v2/sandboxes/drives/${encodeURIComponent(e.name)}`, {
			method: `POST`,
			body: JSON.stringify({
				projectId: e.projectId,
				region: e.region,
				maxSizeBytes: e.maxSizeBytes
			}),
			signal: e.signal
		}));
	}
	async forkDrive(e) {
		return F(P, await this.request(`/v2/sandboxes/drives/${encodeURIComponent(e.name)}/fork`, {
			method: `POST`,
			query: { projectId: e.projectId },
			body: JSON.stringify({ name: e.forkName }),
			signal: e.signal
		}));
	}
	async writeFiles(e) {
		let { writer: t, response: n } = this.getFileWriter({
			sessionId: e.sessionId,
			extractDir: e.extractDir,
			signal: e.signal
		});
		for (let n of e.files) await t.addFile({
			name: Et({
				filePath: n.path,
				extractDir: e.extractDir,
				cwd: e.cwd
			}),
			content: n.content,
			mode: n.mode
		});
		t.end(), await F(we, await n);
	}
	async readFile(e) {
		let t = await this.request(`/v2/sandboxes/sessions/${e.sessionId}/fs/read`, {
			method: `POST`,
			body: JSON.stringify({
				path: e.path,
				cwd: e.cwd
			}),
			signal: e.signal
		});
		if (t.status === 404) return null;
		let n = t.headers.get(`content-type`) ?? ``;
		if (!t.ok || !n.includes(`application/octet-stream`)) {
			let e = await t.text().catch(() => ``), r;
			try {
				r = JSON.parse(e || `{}`);
			} catch {
				r = void 0;
			}
			throw new D(t, {
				message: `Unexpected response reading file: status ${t.status}, content-type ${n || `(none)`}`,
				json: r,
				text: e
			});
		}
		return t.body === null ? null : Readable.fromWeb(t.body);
	}
	async killCommand(e) {
		return F(N, await this.request(`/v2/sandboxes/sessions/${e.sessionId}/cmd/${e.commandId}/kill`, {
			method: `POST`,
			body: JSON.stringify({ signal: e.signal }),
			signal: e.abortSignal
		}));
	}
	async writeCommandStdin(e) {
		let t = (t) => this.request(`/v2/sandboxes/sessions/${e.sessionId}/cmd/${e.commandId}/stdin`, {
			method: `POST`,
			body: JSON.stringify(t),
			signal: e.abortSignal,
			retry: { retries: 0 }
		}), n = {
			data: e.data?.length ? Buffer.from(e.data).toString(`base64`) : void 0,
			offset: e.offset,
			close: e.close || void 0
		}, r = e.offset !== void 0 || !e.data?.length && !e.close, i = !1, a = 0, o = e.offset ?? 0;
		for (let s = 0;; s++) {
			let c = s < 5, l;
			try {
				l = await t(n);
			} catch (t) {
				if (!r || !c || e.abortSignal?.aborted || t?.name === `AbortError`) throw t;
				i = !0, await Ht(Vt(s), e.abortSignal);
				continue;
			}
			let u = l.status;
			if (u === 404 && i && e.close && !e.data?.length) return await l.body?.cancel(), {};
			if (u === 429 && c) {
				let t = Number(l.headers.get(`Retry-After`));
				if (!(t > 20)) {
					await l.body?.cancel(), await Ht(t > 0 ? t * 1e3 : Vt(s), e.abortSignal);
					continue;
				}
			}
			if (r && c && (u === 502 || u === 503)) i = !0, await l.body?.cancel(), await Ht(Vt(s), e.abortSignal);
			else if (r && c && u === 504) {
				i = !0;
				let e = await Kt(l), t = e.bytesWritten;
				if (t !== void 0 && t > o) o = t, a = 0;
				else if (++a >= 2) return Gt(e.response, i);
			} else return Gt(l, i);
		}
	}
	getLogs(e) {
		let t = new AbortController(), n = e.signal ? $t(e.signal, t.signal) : t.signal, r = this.getLogsStream({
			...e,
			signal: n
		});
		return Object.assign(r, {
			[Symbol.dispose]() {
				t.abort(`Disposed`);
			},
			close: () => t.abort(`Disposed`)
		});
	}
	async *getLogsStream(e, t = {
		stdout: 0,
		stderr: 0
	}) {
		let n = `/v2/sandboxes/sessions/${e.sessionId}/cmd/${e.cmdId}/logs`;
		for (let r = 0;; r++) {
			let i = await this.request(n, { signal: e.signal });
			if (i.ok || await F(Fc.any(), i), i.headers.get(`content-type`) !== `application/x-ndjson`) throw new D(i, {
				message: `Expected a stream of logs`,
				sessionId: e.sessionId
			});
			if (i.body === null) throw new D(i, {
				message: `No response body`,
				sessionId: e.sessionId
			});
			let a = { ...t };
			try {
				for await (let n of Zt(i.body, e.signal)) {
					let r = ke.parse(n);
					if (r.stream === `error`) throw new O(r.data.code, r.data.message, e.sessionId);
					let i = Math.min(a[r.stream], r.data.length);
					a[r.stream] -= i;
					let o = r.data.slice(i);
					(o.length > 0 || r.data.length === 0) && (t[r.stream] += o.length, yield {
						...r,
						data: o
					});
				}
				return;
			} catch (t) {
				if (e.signal?.aborted || !(t instanceof Xt) || r >= 2) throw t;
				await setTimeout$1(200 * 2 ** r, void 0, { signal: e.signal });
			}
		}
	}
	async stopSession(e) {
		let t = `/v2/sandboxes/sessions/${e.sessionId}/stop`;
		return F(Re, await this.request(t, {
			method: `POST`,
			signal: e.signal
		}));
	}
	async updateNetworkPolicy(e) {
		let t = `/v2/sandboxes/sessions/${e.sessionId}/network-policy`;
		return F(ve, await this.request(t, {
			method: `POST`,
			body: JSON.stringify(He(e.networkPolicy)),
			signal: e.signal
		}));
	}
	async extendTimeout(e) {
		let t = `/v2/sandboxes/sessions/${e.sessionId}/extend-timeout`;
		return F(ve, await this.request(t, {
			method: `POST`,
			body: JSON.stringify({ duration: e.duration }),
			signal: e.signal
		}));
	}
	async createSnapshot(e) {
		let t = `/v2/sandboxes/sessions/${e.sessionId}/snapshot`, n = e.expiration === void 0 ? void 0 : JSON.stringify({ expiration: e.expiration });
		return F(Ne, await this.request(t, {
			method: `POST`,
			body: n,
			signal: e.signal
		}));
	}
	async deleteSnapshot(e) {
		let t = `/v2/sandboxes/snapshots/${e.snapshotId}`;
		return F(Pe, await this.request(t, {
			method: `DELETE`,
			signal: e.signal
		}));
	}
	async getSnapshot(e) {
		let t = `/v2/sandboxes/snapshots/${e.snapshotId}`;
		return F(Pe, await this.request(t, { signal: e.signal }));
	}
	async getSandbox(e) {
		let t = I(e), n = {
			projectId: e.projectId,
			...t
		};
		return e.resume !== void 0 && (n.resume = String(e.resume)), F(ze, await this.request(`/v2/sandboxes/${encodeURIComponent(e.name)}`, {
			query: n,
			signal: e.signal
		}));
	}
	async listSandboxes(e) {
		return F(Be, await this.request(`/v2/sandboxes`, {
			query: {
				project: e.projectId,
				limit: e.limit,
				sortBy: e.sortBy,
				sortOrder: e.sortOrder,
				namePrefix: e.namePrefix,
				cursor: e.cursor,
				tags: en(e.tags)
			},
			method: `GET`,
			signal: e.signal
		}));
	}
	async deleteDrive(e) {
		let t = `/v2/sandboxes/drives/${encodeURIComponent(e.name)}`;
		return F(P, await this.request(t, {
			method: `DELETE`,
			query: { projectId: e.projectId },
			signal: e.signal
		}));
	}
	async updateSandbox(e) {
		return F(Ve, await this.request(`/v2/sandboxes/${encodeURIComponent(e.name)}`, {
			method: `PATCH`,
			query: { projectId: e.projectId },
			body: JSON.stringify({
				persistent: e.persistent,
				resources: e.resources,
				timeout: e.timeout,
				networkPolicy: e.networkPolicy ? He(e.networkPolicy) : void 0,
				networkId: e.networkId,
				tags: e.tags,
				ports: e.ports,
				snapshotExpiration: e.snapshotExpiration,
				keepLastSnapshots: e.keepLastSnapshots,
				currentSnapshotId: e.currentSnapshotId,
				region: e.region,
				failoverRegions: e.failoverRegions,
				mounts: e.mounts
			}),
			signal: e.signal
		}));
	}
	async deleteSandbox(e) {
		return F(Ve, await this.request(`/v2/sandboxes/${encodeURIComponent(e.name)}`, {
			method: `DELETE`,
			query: {
				projectId: e.projectId,
				deleteOrphanSnapshots: e.deleteOrphanSnapshots ? `true` : void 0
			},
			signal: e.signal
		}));
	}
};
var Xt = class extends Error {};
async function* Zt(e, t) {
	let n = new AbortController(), r = !1, i = zt.parse({ emitInvalidLines: !0 });
	i.on(`invalid-line`, (e) => {
		i.destroy(r ? new Xt(`Stream ended with an incomplete JSON record`, { cause: e }) : e);
	});
	let a = Qt(e, i, {
		signal: t ? $t(t, n.signal) : n.signal,
		onEnd: () => {
			r = !0;
		}
	});
	try {
		for await (let e of i) yield e;
	} finally {
		n.abort(), await a;
	}
}
async function Qt(e, t, n) {
	let r = e.getReader(), i = new StringDecoder(`utf8`), a = !1, o = n?.signal, s = () => {
		a = !0;
		let e = o?.reason ?? new DOMException(`The operation was aborted.`, `AbortError`);
		r.cancel(e).catch(() => {}), `destroy` in t && typeof t.destroy == `function` ? t.destroy(e) : (t.emit(`error`, e), t.end());
	};
	o && (o.aborted ? s() : o.addEventListener(`abort`, s, { once: !0 }));
	try {
		for (;;) {
			let e = await r.read();
			if (e.value && t.write(i.write(Buffer.from(e.value))), e.done) {
				a || t.write(i.end());
				break;
			}
		}
	} catch (e) {
		a || (`destroy` in t && typeof t.destroy == `function` ? t.destroy(new Xt(`Stream connection was interrupted`, { cause: e })) : t.emit(`error`, e));
	} finally {
		o?.removeEventListener(`abort`, s), r.releaseLock(), a || (n?.onEnd?.(), t.end());
	}
}
function $t(...e) {
	let t = new AbortController(), n = () => {
		t.abort();
		for (let t of e) t.removeEventListener(`abort`, n);
	};
	for (let r of e) {
		if (r.aborted) {
			t.abort();
			break;
		}
		r.addEventListener(`abort`, n);
	}
	return t.signal;
}
function en(e) {
	if (e === void 0) return;
	let t = Object.entries(e);
	if (t.length !== 0) {
		if (t.length > 1) throw Error("Filtering by multiple tags is not supported. Pass a single `{ key: value }` tag.");
		return t.map(([e, t]) => `${e}:${t}`);
	}
}
function tn(e) {
	return JSON.parse(Buffer.from(e.replace(/-/g, `+`).replace(/_/g, `/`), `base64`).toString(`utf8`));
}
var R = d(t$1(), 1);
const nn = {
	warn: R.default.yellow,
	error: R.default.red,
	success: R.default.green,
	info: R.default.blue
};
const rn = R.default.dim(`[vercel/sandbox]`);
function z(e, t) {
	t = Array.isArray(t) ? t.join(`
`) : t;
	let n = t.replace(/^/gm, `${rn} `);
	console.error(nn[e](n));
}
function an(e) {
	return R.default.italic(R.default.dim("`") + e + R.default.dim("`"));
}
var on = d(t$4(), 1);
async function sn() {
	return await import("./_19.mjs");
}
function cn() {
	return process.env.NODE_ENV !== `production` && ![`1`, `true`].includes(process.env.CI || ``) && process.stdout.isTTY && process.stdin.isTTY;
}
const ln = (() => {
	let e = null;
	return async (t) => {
		e && e[0].teamId === t.teamId && e[0].projectId === t.projectId || (e = [t, un(t).catch((t) => {
			throw e = null, t;
		})]);
		let n = await e[1];
		return z(`warn`, `using inferred credentials team=${n.teamId} project=${n.projectId}`), n;
	};
})();
async function un(e) {
	let { OAuth: t, pollForToken: n, getAuth: r, updateAuthConfig: i, inferScope: a } = await sn(), o = r();
	if (!o?.token) {
		let e = process.env.VERCEL_URL ? `1 minute` : `5 minutes`;
		o = await dn({
			OAuth: t,
			pollForToken: n,
			getAuth: r
		}, e);
	}
	if (o?.refreshToken && o.expiresAt && o.expiresAt.getTime() <= Date.now()) {
		let e = await (await t()).refreshToken(o.refreshToken);
		o = {
			expiresAt: new Date(Date.now() + e.expires_in * 1e3),
			token: e.access_token,
			refreshToken: e.refresh_token || o.refreshToken
		}, i(o);
	}
	if (!o?.token) throw Error([
		`Failed to retrieve authentication token.`,
		`${R.default.bold(`hint:`)} Set VERCEL_OIDC_TOKEN or provide a Vercel API token.`,
		`├▶ Sandbox docs: https://vercel.com/docs/vercel-sandbox`,
		`╰▶ Access tokens: https://vercel.com/kb/guide/how-do-i-use-a-vercel-api-access-token`
	].join(`
`));
	if (e.teamId && e.projectId) return {
		token: o.token,
		teamId: e.teamId,
		projectId: e.projectId
	};
	let s = await a({
		teamId: e.teamId,
		token: o.token
	});
	return s.created && z(`info`, `Created default project "${s.projectId}" in team "${s.teamId}".`), {
		token: o.token,
		teamId: e.teamId || s.teamId,
		projectId: e.projectId || s.projectId
	};
}
async function dn(e, t) {
	z(`warn`, [
		`No VERCEL_OIDC_TOKEN environment variable found, initiating device authorization flow...`,
		`│  ${R.default.bold(`help:`)} this flow only happens on development environment.`,
		`│  In production, make sure to set up a proper token, or set up Vercel OIDC [https://vercel.com/docs/oidc].`
	]);
	let n = await e.OAuth(), r = await n.deviceAuthorizationRequest();
	z(`info`, [
		`╰▶ To authenticate, visit: ${r.verification_uri_complete}`,
		`   or visit ${R.default.italic(r.verification_uri)} and type ${R.default.bold(r.user_code)}`,
		`   Press ${R.default.bold(`<return>`)} to open in your browser`
	]);
	let i, a = e.pollForToken({
		request: r,
		oauth: n
	}), o = !1, s = setTimeout(() => {
		if (o) return;
		let e = [
			`Authentication flow timed out after ${t}.`,
			`│  Make sure to provide a token to avoid prompting an interactive flow.`,
			`╰▶ ${R.default.bold(`help:`)} Link your project with ${an(`npx vercel link`)} to refresh OIDC token automatically.`
		].join(`
`);
		i = Error(e), a.return();
	}, (0, on.default)(t));
	try {
		for await (let e of a) switch (e._tag) {
			case `SlowDown`:
			case `Timeout`:
			case `Response`: break;
			case `Error`:
				i = e.error;
				break;
			default: throw Error(`Unknown event type: ${JSON.stringify(e)}`);
		}
	} finally {
		o = !0, clearTimeout(s);
	}
	if (i) throw z(`error`, `${R.default.bold(`error:`)} Authentication failed: ${i.message}`), i;
	return z(`success`, `${R.default.bold(`done!`)} Authenticated successfully!`), e.getAuth();
}
var fn = class extends Error {
	constructor(e) {
		super("Could not get credentials from OIDC context.\nPlease link your Vercel project using `npx vercel link`.\nThen, pull an initial OIDC token with `npx vercel env pull`\nand retry.\n╰▶ Make sure you are loading `.env.local` correctly, or passing $VERCEL_OIDC_TOKEN directly.", { cause: e }), this.name = `LocalOidcContextError`;
	}
};
var pn = class extends Error {
	constructor(e) {
		super(`Could not get credentials from OIDC context.
Please make sure OIDC is set up for your project
╰▶ Docs: https://vercel.com/docs/oidc`, { cause: e }), this.name = `VercelOidcContextError`;
	}
};
async function mn(e) {
	try {
		return _n(await (0, Bt.getVercelOidcToken)({
			team: e.teamId,
			project: e.projectId
		}));
	} catch (t) {
		if (!cn()) throw process.env.VERCEL_URL ? new pn(t) : new fn(t);
		return await ln(e);
	}
}
async function B(e) {
	return hn(e ?? {}) || await mn({
		teamId: e && typeof e == `object` && `teamId` in e && typeof e.teamId == `string` ? e.teamId : void 0,
		projectId: e && typeof e == `object` && `projectId` in e && typeof e.projectId == `string` ? e.projectId : void 0
	});
}
function hn(e) {
	if (!e || typeof e != `object`) return null;
	let t = [
		`token` in e && typeof e.token == `string` ? null : `token`,
		`teamId` in e && typeof e.teamId == `string` ? null : `teamId`,
		`projectId` in e && typeof e.projectId == `string` ? null : `projectId`
	].filter((e) => e !== null);
	if (t.length === 0) return {
		token: e.token,
		projectId: e.projectId,
		teamId: e.teamId
	};
	if (t.length < 3) throw Error(`Missing credentials parameters to access the Vercel API: ${t.filter((e) => e !== null).join(`, `)}`);
	return null;
}
const gn = Fc.object({
	exp: Fc.number().optional().describe(`Expiry timestamp (seconds since epoch)`),
	iat: Fc.number().optional().describe(`Issued at timestamp`),
	owner_id: Fc.string(),
	project_id: Fc.string()
});
function _n(e) {
	try {
		let t = gn.parse(tn(e.split(`.`)[1]));
		return {
			token: e,
			projectId: t.project_id,
			teamId: t.owner_id
		};
	} catch (e) {
		throw Error(`Invalid Vercel OIDC token: ${e instanceof Error ? e.message : String(e)}`);
	}
}
const vn = {
	SIGHUP: 1,
	SIGINT: 2,
	SIGQUIT: 3,
	SIGKILL: 9,
	SIGTERM: 15,
	SIGCONT: 18,
	SIGSTOP: 19
};
function yn(e) {
	if (typeof e == `number`) return e;
	if (e in vn) return vn[e];
	throw Error(`Unknown signal name: ${String(e)}`);
}
function bn(e, t, n) {
	let r = !1, i, a, o = new Promise((e, t) => {
		i = e, a = t;
	});
	o.catch(() => {});
	let s = new Writable({
		highWaterMark: 524288,
		writev(t, n) {
			e.writeStdin(Buffer.concat(t.map(({ chunk: e }) => e))).then(() => n(), n);
		},
		final(t) {
			e.closeStdin().then(() => t(), t);
		}
	}), c = () => !r && (r = !0, t.unpipe(s), t.off(`error`, u), t.off(`close`, d), n?.removeEventListener(`abort`, f), t.pause(), s.destroy(), !0), l = (e) => {
		c() && (e === void 0 ? i() : a(e));
	}, u = (t) => {
		c() && e.closeStdin().catch(() => {}).finally(() => a(t));
	}, d = () => {
		t.readableEnded || u(Error(`The stdin stream closed before it ended`));
	}, f = () => l();
	return s.on(`finish`, () => l()), s.on(`error`, (e) => l(Sn(e) ? void 0 : e)), n?.aborted ? l() : (n?.addEventListener(`abort`, f, { once: !0 }), t.on(`error`, u), t.on(`close`, d), t.destroyed && !t.readableEnded ? d() : t.pipe(s)), {
		done: o,
		stop: () => l()
	};
}
async function xn(e, t, n) {
	return t ? (e.then(() => t.stop(), () => {
		n?.signal?.aborted || t.stop();
	}), Promise.race([e, t.done.then(() => e, (e) => {
		throw n?.onPipeError?.(), e;
	})])) : e;
}
function Sn(e) {
	if (!(e instanceof D)) return !1;
	let t = e.json?.error?.code;
	return e.response.status === 404 || e.response.status === 400 && t === `command_stdin_unavailable`;
}
const Cn = 524288;
var V = class e$1 {
	async ensureClient() {
		"use step";
		if (this._client) return this._client;
		let e = await B();
		return this._client = new L({
			teamId: e.teamId,
			token: e.token
		}), this._client;
	}
	get cmdId() {
		return this.cmd.id;
	}
	get cwd() {
		return this.cmd.cwd;
	}
	get startedAt() {
		return this.cmd.startedAt;
	}
	constructor({ client: e, sessionId: t, cmd: n, output: r }) {
		this._client = null, this.outputCache = null, this._resolvedOutput = null, this.stdinQueue = Promise.resolve(), this.stdinError = null, this.stdinOffset = null, this.stdinPipe = null, this._client = e ?? null, this.sessionId = t, this.cmd = n, this.exitCode = n.exitCode ?? null, this.durationMs = n.durationMs, r && (this._resolvedOutput = r, this.outputCache = Promise.resolve({
			stdout: r.stdout,
			stderr: r.stderr,
			both: r.stdout + r.stderr
		}));
	}
	static [e](e) {
		let t = {
			sandboxId: e.sessionId,
			cmd: e.cmd
		};
		return e._resolvedOutput && (t.output = e._resolvedOutput), t;
	}
	static [t](t) {
		return new e$1({
			sessionId: t.sandboxId,
			cmd: t.cmd,
			output: t.output
		});
	}
	logs(e) {
		if (!this._client) throw Error(`logs() requires an API client. Call an async method first to initialize the client.`);
		return this._client.getLogs({
			sessionId: this.sessionId,
			cmdId: this.cmd.id,
			signal: e?.signal
		});
	}
	async wait(e) {
		"use step";
		let t = await this.ensureClient();
		e?.signal?.throwIfAborted();
		let n = this.stdinPipe, r = await xn(t.getCommand({
			sessionId: this.sessionId,
			cmdId: this.cmd.id,
			wait: !0,
			signal: e?.signal
		}), n, {
			signal: e?.signal,
			onPipeError: () => {
				this.stdinPipe === n && (this.stdinPipe = null);
			}
		});
		return new En({
			client: t,
			sessionId: this.sessionId,
			cmd: r.json.command,
			exitCode: r.json.command.exitCode,
			durationMs: r.json.command.durationMs
		});
	}
	async getCachedOutput(e) {
		return this.outputCache ||= (async () => {
			try {
				e?.signal?.throwIfAborted(), await this.ensureClient();
				let t = ``, n = ``, r = ``;
				for await (let i of this.logs({ signal: e?.signal })) r += i.data, i.stream === `stdout` ? t += i.data : n += i.data;
				return this._resolvedOutput = {
					stdout: t,
					stderr: n
				}, {
					stdout: t,
					stderr: n,
					both: r
				};
			} catch (e) {
				throw this.outputCache = null, e;
			}
		})(), this.outputCache;
	}
	async output(e = `both`, t) {
		"use step";
		return (await this.getCachedOutput(t))[e];
	}
	async stdout(e) {
		"use step";
		return this.output(`stdout`, e);
	}
	async stderr(e) {
		"use step";
		return this.output(`stderr`, e);
	}
	async kill(e, t) {
		"use step";
		await (await this.ensureClient()).killCommand({
			sessionId: this.sessionId,
			commandId: this.cmd.id,
			signal: yn(e ?? `SIGTERM`),
			abortSignal: t?.abortSignal
		});
	}
	async writeStdin(e, t) {
		"use step";
		let n = typeof e == `string` ? new TextEncoder().encode(e) : e;
		n.length !== 0 && await this.enqueueStdin(async (e) => {
			if (this.stdinError) throw Error(`Stdin is in an unknown state after an earlier write failed. Close stdin or kill the command.`, { cause: this.stdinError });
			await this.resolveStdinOffset(e, t?.abortSignal);
			let r = 0;
			try {
				for (let i = 0; i < n.length; i += Cn) {
					let a = n.subarray(i, i + Cn), { bytesWritten: o } = await e.writeCommandStdin({
						sessionId: this.sessionId,
						commandId: this.cmd.id,
						data: a,
						offset: this.stdinOffset ?? 0,
						abortSignal: t?.abortSignal
					});
					this.stdinOffset = o ?? (this.stdinOffset ?? 0) + a.length, r++;
				}
			} catch (e) {
				throw (r > 0 || !wn(e)) && (this.stdinError = e, this.stdinOffset = null), e;
			}
		}, t?.abortSignal);
	}
	async closeStdin(e) {
		"use step";
		await this.enqueueStdin(async (t) => {
			await this.resolveStdinOffset(t, e?.abortSignal), await t.writeCommandStdin({
				sessionId: this.sessionId,
				commandId: this.cmd.id,
				offset: this.stdinOffset ?? 0,
				close: !0,
				abortSignal: e?.abortSignal
			});
		}, e?.abortSignal);
	}
	async resolveStdinOffset(e, t) {
		if (this.stdinOffset !== null) return;
		let { bytesWritten: n } = await e.writeCommandStdin({
			sessionId: this.sessionId,
			commandId: this.cmd.id,
			abortSignal: t
		});
		if (n === void 0) throw Error(`The API did not report the bytes written to stdin.`);
		this.stdinOffset = n;
	}
	enqueueStdin(e, t) {
		let n = this.stdinQueue, r = (async () => (await Tn(n, t), e(await this.ensureClient())))();
		return this.stdinQueue = Promise.allSettled([n, r]).then(() => {}), r;
	}
};
V.prototype.writeStdin.maxRetries = 0, V.prototype.closeStdin.maxRetries = 0;
function wn(e) {
	return e instanceof D && e.response.status >= 400 && e.response.status < 500 && !Wt(e);
}
function Tn(e, t) {
	return t ? (t.throwIfAborted(), new Promise((n, r) => {
		let i = () => r(t.reason);
		t.addEventListener(`abort`, i, { once: !0 }), e.then(() => {
			t.removeEventListener(`abort`, i), n();
		});
	})) : e;
}
var En = class e$2 extends V {
	constructor(e) {
		super({ ...e }), this.exitCode = e.exitCode, this.durationMs = e.durationMs ?? e.cmd.durationMs;
	}
	static [e](e$3) {
		return {
			...V[e](e$3),
			exitCode: e$3.exitCode,
			durationMs: e$3.durationMs
		};
	}
	static [t](t) {
		return new e$2({
			sessionId: t.sandboxId,
			cmd: t.cmd,
			exitCode: t.exitCode,
			durationMs: t.durationMs,
			output: t.output
		});
	}
	async wait() {
		return this;
	}
	async writeStdin(e, t) {
		throw Error(`Cannot write to stdin: the command has already finished.`);
	}
	async closeStdin(e) {
		throw Error(`Cannot close stdin: the command has already finished.`);
	}
};
function H(e, t) {
	let { itemsKey: n, fetchNext: r, signal: i } = t;
	async function* a() {
		Dn(i);
		let t = e;
		for (yield t; t.pagination.next !== null;) Dn(i), t = await r(t.pagination.next), yield t;
	}
	async function* o() {
		for await (let e of a()) {
			let t = e[n];
			for (let e of t) Dn(i), yield e;
		}
	}
	return {
		...e,
		[Symbol.asyncIterator]: o,
		pages: a,
		toArray: async () => {
			let e = [];
			for await (let t of o()) e.push(t);
			return e;
		}
	};
}
function Dn(e) {
	if (e?.aborted) throw e.reason ?? new DOMException(`Aborted`, `AbortError`);
}
var On = class e$4 {
	async ensureClient() {
		"use step";
		if (this._client) return this._client;
		let e = await B();
		return this._client = new L({
			teamId: e.teamId,
			token: e.token
		}), this._client;
	}
	get snapshotId() {
		return this.snapshot.id;
	}
	get sourceSessionId() {
		return this.snapshot.sourceSessionId;
	}
	get regions() {
		return this.snapshot.regions ?? [this.snapshot.region];
	}
	get status() {
		return this.snapshot.status;
	}
	get sizeBytes() {
		return this.snapshot.sizeBytes;
	}
	get createdAt() {
		return new Date(this.snapshot.createdAt);
	}
	get updatedAt() {
		return new Date(this.snapshot.updatedAt);
	}
	get expiresAt() {
		if (this.snapshot.expiresAt !== void 0) return new Date(this.snapshot.expiresAt);
	}
	static [e](e) {
		return { snapshot: e.snapshot };
	}
	static [t](t) {
		return new e$4({ snapshot: t.snapshot });
	}
	constructor({ client: e, snapshot: t }) {
		this._client = null, this._client = e ?? null, this.snapshot = t;
	}
	static async list(e) {
		"use step";
		let t = await B(e), n = new L({
			teamId: t.teamId,
			token: t.token,
			fetch: e?.fetch
		}), r = async (r) => (await n.listSnapshots({
			...t,
			...e,
			...r !== void 0 && { cursor: r }
		})).json;
		return H(await r(e?.cursor), {
			itemsKey: `snapshots`,
			fetchNext: r,
			signal: e?.signal
		});
	}
	static async tree(e) {
		"use step";
		let t = await B(e), n = new L({
			teamId: t.teamId,
			token: t.token,
			fetch: e.fetch
		}), r = async (r) => (await n.getSnapshotTree({
			...t,
			...e,
			snapshotId: r
		})).json;
		return H(await r(e.snapshotId), {
			itemsKey: `snapshots`,
			fetchNext: r,
			signal: e.signal
		});
	}
	static async get(t) {
		"use step";
		let n = await B(t), r = new L({
			teamId: n.teamId,
			token: n.token,
			fetch: t.fetch
		});
		return new e$4({
			client: r,
			snapshot: (await r.getSnapshot({
				snapshotId: t.snapshotId,
				signal: t.signal
			})).json.snapshot
		});
	}
	async delete(e) {
		"use step";
		this.snapshot = (await (await this.ensureClient()).deleteSnapshot({
			snapshotId: this.snapshot.id,
			signal: e?.signal
		})).json.snapshot;
	}
};
function kn(e) {
	let { networkPolicy: t, ...n } = e;
	return {
		...n,
		networkPolicy: t ? Ue(t) : void 0
	};
}
function An(e, t, n) {
	let r = bn(e, t, n), i = r.done.catch((t) => {
		throw e.kill().catch(() => {}), t;
	});
	return i.catch(() => {}), {
		done: i,
		stop: r.stop
	};
}
var jn = class e$5 {
	async ensureClient() {
		"use step";
		if (this._client) return this._client;
		let e = await B();
		return this._client = new L({
			teamId: e.teamId,
			token: e.token
		}), this._client;
	}
	get client() {
		if (!this._client) throw Error(`API client not initialized`);
		return this._client;
	}
	get _sessionSnapshot() {
		return this.session;
	}
	get sessionId() {
		return this.session.id;
	}
	get interactivePort() {
		return this.session.interactivePort ?? void 0;
	}
	get status() {
		return this.session.status;
	}
	get createdAt() {
		return new Date(this.session.createdAt);
	}
	get timeout() {
		return this.session.timeout;
	}
	get networkPolicy() {
		return this.session.networkPolicy;
	}
	get sourceSnapshotId() {
		return this.session.sourceSnapshotId;
	}
	get memory() {
		return this.session.memory;
	}
	get vcpus() {
		return this.session.vcpus;
	}
	get region() {
		return this.session.region;
	}
	get runtime() {
		return this.session.runtime;
	}
	get cwd() {
		return this.session.cwd;
	}
	get requestedAt() {
		return new Date(this.session.requestedAt);
	}
	get startedAt() {
		return this.session.startedAt == null ? void 0 : new Date(this.session.startedAt);
	}
	get requestedStopAt() {
		return this.session.requestedStopAt == null ? void 0 : new Date(this.session.requestedStopAt);
	}
	get stoppedAt() {
		return this.session.stoppedAt == null ? void 0 : new Date(this.session.stoppedAt);
	}
	get abortedAt() {
		return this.session.abortedAt == null ? void 0 : new Date(this.session.abortedAt);
	}
	get duration() {
		return this.session.duration;
	}
	get snapshottedAt() {
		return this.session.snapshottedAt == null ? void 0 : new Date(this.session.snapshottedAt);
	}
	get updatedAt() {
		return new Date(this.session.updatedAt);
	}
	get activeCpuUsageMs() {
		return this.session.activeCpuDurationMs;
	}
	get networkTransfer() {
		return this.session.networkTransfer;
	}
	static [e](e) {
		return {
			session: e.session,
			routes: e.routes
		};
	}
	static [t](t) {
		return new e$5({
			routes: t.routes,
			snapshot: t.session
		});
	}
	constructor(e) {
		this._client = null, this.routes = e.routes, `snapshot` in e ? this.session = e.snapshot : (this._client = e.client, this.session = kn(e.session));
	}
	updateRoutes(e) {
		this.routes = e;
	}
	async getCommand(e, t) {
		"use step";
		let n = await this.ensureClient(), r = await n.getCommand({
			sessionId: this.session.id,
			cmdId: e,
			signal: t?.signal
		});
		return new V({
			client: n,
			sessionId: this.session.id,
			cmd: r.json.command
		});
	}
	async runCommand(e, t, n) {
		"use step";
		let r = await this.ensureClient(), i = typeof e == `string` ? {
			cmd: e,
			args: t,
			signal: n?.signal,
			timeoutMs: n?.timeoutMs
		} : e, a = !i.detached, o = !!(i.stdout || i.stderr), s = typeof i.stdin == `object` && i.stdin !== null ? i.stdin : null, c = !!i.stdin || void 0;
		if (i.stdin === !0 && a) throw TypeError("`stdin: true` requires `detached: true`, otherwise the command would wait for input that can never be written");
		if (a) {
			let e = ``, t = ``, n = await r.runCommand({
				sessionId: this.session.id,
				command: i.cmd,
				args: i.args ?? [],
				cwd: i.cwd,
				env: i.env ?? {},
				sudo: i.sudo ?? !1,
				wait: !0,
				attachStdin: c,
				logs: !0,
				onLog: (n) => {
					n.stream === `stdout` ? (e += n.data, i.stdout?.write(n.data)) : (t += n.data, i.stderr?.write(n.data));
				},
				timeout: i.timeoutMs,
				signal: i.signal
			}), a = new V({
				client: r,
				sessionId: this.session.id,
				cmd: n.command
			}), o = xn(n.finished, s && An(a, s, i.signal));
			i.onStart && (o.catch(() => {}), await i.onStart(a));
			let l = await o;
			return new En({
				client: r,
				sessionId: this.session.id,
				cmd: l,
				exitCode: l.exitCode ?? 0,
				durationMs: l.durationMs,
				output: {
					stdout: e,
					stderr: t
				}
			});
		}
		let l = await r.runCommand({
			sessionId: this.session.id,
			command: i.cmd,
			args: i.args ?? [],
			cwd: i.cwd,
			env: i.env ?? {},
			sudo: i.sudo ?? !1,
			attachStdin: c,
			timeout: i.timeoutMs,
			signal: i.signal
		}), u = new V({
			client: r,
			sessionId: this.session.id,
			cmd: l.json.command
		});
		return s && (u.stdinPipe = bn(u, s, i.signal)), o && (async () => {
			try {
				for await (let e of u.logs({ signal: i.signal })) e.stream === `stdout` ? i.stdout?.write(e.data) : e.stream === `stderr` && i.stderr?.write(e.data);
			} catch (e) {
				if (i.signal?.aborted) return;
				(i.stderr ?? i.stdout)?.emit(`error`, e);
			}
		})(), u;
	}
	async mkDir(e, t) {
		"use step";
		await (await this.ensureClient()).mkDir({
			sessionId: this.session.id,
			path: e,
			signal: t?.signal
		});
	}
	async openInteractive(e) {
		"use step";
		let { json: t } = await (await this.ensureClient()).openInteractive({
			sessionId: this.session.id,
			signal: e?.signal
		});
		return {
			url: t.url,
			token: t.token
		};
	}
	async readFile(e, t) {
		"use step";
		return (await this.ensureClient()).readFile({
			sessionId: this.session.id,
			path: e.path,
			cwd: e.cwd,
			signal: t?.signal
		});
	}
	async readFileToBuffer(e, t) {
		"use step";
		let n = await (await this.ensureClient()).readFile({
			sessionId: this.session.id,
			path: e.path,
			cwd: e.cwd,
			signal: t?.signal
		});
		return n === null ? null : Tt(n);
	}
	async downloadFile(e, t, n) {
		"use step";
		let r = await this.ensureClient();
		if (!e?.path) throw Error(`downloadFile: source path is required`);
		if (!t?.path) throw Error(`downloadFile: destination path is required`);
		let i = await r.readFile({
			sessionId: this.session.id,
			path: e.path,
			cwd: e.cwd,
			signal: n?.signal
		});
		if (i === null) return null;
		try {
			let e = resolve(t.cwd ?? ``, t.path);
			return n?.mkdirRecursive && await mkdir(dirname(e), { recursive: !0 }), await pipeline(i, createWriteStream(e), { signal: n?.signal }), e;
		} finally {
			i.destroy();
		}
	}
	async writeFiles(e, t) {
		"use step";
		return (await this.ensureClient()).writeFiles({
			sessionId: this.session.id,
			cwd: this.session.cwd,
			extractDir: `/`,
			files: e,
			signal: t?.signal
		});
	}
	domain(e) {
		let t = this.routes.find(({ port: t }) => t == e);
		if (t) return `https://${t.subdomain}.vercel.run`;
		throw Error(`No route for port ${e}`);
	}
	async stop(e) {
		"use step";
		let t = await (await this.ensureClient()).stopSession({
			sessionId: this.session.id,
			signal: e?.signal
		});
		return this.session = kn(t.json.session), {
			session: this.session,
			sandbox: t.json.sandbox,
			snapshot: t.json.snapshot
		};
	}
	async update(e, t) {
		"use step";
		e.networkPolicy !== void 0 && (this.session = kn((await (await this.ensureClient()).updateNetworkPolicy({
			sessionId: this.session.id,
			networkPolicy: e.networkPolicy,
			signal: t?.signal
		})).json.session));
	}
	async extendTimeout(e, t) {
		"use step";
		this.session = kn((await (await this.ensureClient()).extendTimeout({
			sessionId: this.session.id,
			duration: e,
			signal: t?.signal
		})).json.session);
	}
	async snapshot(e) {
		"use step";
		let t = await this.ensureClient(), n = await t.createSnapshot({
			sessionId: this.session.id,
			expiration: e?.expiration,
			signal: e?.signal
		});
		return this.session = kn(n.json.session), new On({
			client: t,
			snapshot: n.json.snapshot
		});
	}
};
const { S_IFMT: U, S_IFREG: Mn, S_IFDIR: Nn, S_IFLNK: Pn, S_IFBLK: Fn, S_IFCHR: In, S_IFIFO: Ln, S_IFSOCK: Rn } = ee;
function W(e, t, n, r) {
	let i = Error(`${e}: ${t}, ${n} '${r}'`);
	return i.code = e, i.syscall = n, i.path = r, i;
}
function zn(e) {
	return e == null ? { encoding: null } : typeof e == `string` ? { encoding: e } : {
		encoding: e.encoding ?? null,
		signal: e.signal
	};
}
var Bn = class {
	constructor(e, t, n, r, i, a, o, s, c, l, u, d, f, p) {
		this.dev = e, this._mode = t, this.nlink = n, this.uid = r, this.gid = i, this.rdev = a, this.blksize = o, this.ino = s, this.size = c, this.blocks = l, this.atimeMs = u, this.mtimeMs = d, this.ctimeMs = f, this.birthtimeMs = p, this.atime = new Date(u), this.mtime = new Date(d), this.ctime = new Date(f), this.birthtime = new Date(p);
	}
	get mode() {
		return this._mode;
	}
	isFile() {
		return (this.mode & U) === Mn;
	}
	isDirectory() {
		return (this.mode & U) === Nn;
	}
	isBlockDevice() {
		return (this.mode & U) === Fn;
	}
	isCharacterDevice() {
		return (this.mode & U) === In;
	}
	isSymbolicLink() {
		return (this.mode & U) === Pn;
	}
	isFIFO() {
		return (this.mode & U) === Ln;
	}
	isSocket() {
		return (this.mode & U) === Rn;
	}
};
var Vn = class {
	constructor(e, t, n) {
		this.name = e, this.type = t, this.parentPath = n, this.path = `${this.parentPath}/${this.name}`;
	}
	isFile() {
		return this.type === 1;
	}
	isDirectory() {
		return this.type === 2;
	}
	isBlockDevice() {
		return this.type === 7;
	}
	isCharacterDevice() {
		return this.type === 6;
	}
	isSymbolicLink() {
		return this.type === 3;
	}
	isFIFO() {
		return this.type === 4;
	}
	isSocket() {
		return this.type === 5;
	}
};
function Hn(e) {
	let t = e.trim().split(`|`);
	return new Bn(parseInt(t[10], 10), parseInt(t[1], 16), parseInt(t[8], 10), parseInt(t[2], 10), parseInt(t[3], 10), 0, parseInt(t[11], 10), parseInt(t[9], 10), parseInt(t[0], 10), parseInt(t[12], 10), parseFloat(t[4]) * 1e3, parseFloat(t[5]) * 1e3, parseFloat(t[6]) * 1e3, parseFloat(t[7]) * 1e3);
}
function Un(e, t) {
	let n = e.trim().split(`|`), r = n[0], i = n[1];
	if (!r) throw W(`ENOENT`, `no such file or directory`, `readdir`, t);
	if (!i) throw Error(`Invalid dirent type: ${i}`);
	return new Vn(r, Gn[i] ?? 1, t);
}
const Wn = `%s|%f|%u|%g|%X|%Y|%Z|%W|%h|%i|%d|%B|%b`;
const Gn = {
	f: 1,
	d: 2,
	l: 3,
	b: 7,
	c: 6,
	p: 4,
	s: 5
};
var Kn = class {
	constructor(e) {
		this.sandbox = e;
	}
	async readFile(e, t) {
		"use step";
		let { encoding: n, signal: r } = zn(t), i = await this.sandbox.readFileToBuffer({ path: e }, { signal: r });
		if (i === null) throw W(`ENOENT`, `no such file or directory`, `open`, e);
		return n ? i.toString(n) : i;
	}
	async writeFile(e, t, n) {
		"use step";
		let { encoding: r, signal: i } = typeof n == `string` ? {
			encoding: n,
			signal: void 0
		} : {
			encoding: n?.encoding,
			signal: n?.signal
		}, a;
		a = typeof t == `string` ? Buffer.from(t, r ?? `utf8`) : Buffer.isBuffer(t) ? t : Buffer.from(t), await this.sandbox.writeFiles([{
			path: e,
			content: a
		}], { signal: i });
	}
	async appendFile(e, t, n) {
		"use step";
		let { encoding: r, signal: i } = typeof n == `string` ? {
			encoding: n,
			signal: void 0
		} : {
			encoding: n?.encoding,
			signal: n?.signal
		}, a;
		a = typeof t == `string` ? Buffer.from(t, r ?? `utf8`) : Buffer.isBuffer(t) ? t : Buffer.from(t);
		let o = await this.sandbox.readFileToBuffer({ path: e }, { signal: i }), s = o === null ? a : Buffer.concat([o, a]);
		await this.sandbox.writeFiles([{
			path: e,
			content: s
		}], { signal: i });
	}
	async mkdir(e, t) {
		"use step";
		let n = typeof t == `number` ? { recursive: !1 } : t ?? {};
		if (n.recursive) {
			let t = await this.sandbox.runCommand(`mkdir`, [`-p`, e], { signal: n.signal });
			if (t.exitCode !== 0) throw W(`EACCES`, (await t.stderr()).trim() || `permission denied`, `mkdir`, e);
		} else await this.sandbox.mkDir(e, { signal: n.signal });
	}
	async readdir(e, t) {
		"use step";
		if (t?.withFileTypes) {
			let n = await this.sandbox.runCommand(`find`, [
				e,
				`-maxdepth`,
				`1`,
				`-mindepth`,
				`1`,
				`-printf`,
				`%f|%y\\n`
			], { signal: t?.signal });
			if (n.exitCode !== 0) {
				let t = await n.stderr();
				throw t.includes(`No such file or directory`) ? W(`ENOENT`, `no such file or directory`, `scandir`, e) : W(`EACCES`, t.trim(), `scandir`, e);
			}
			return (await n.stdout()).trim().split(`
`).filter(Boolean).map((t) => Un(t, e));
		}
		let n = await this.sandbox.runCommand(`ls`, [`-1`, e], { signal: t?.signal });
		if (n.exitCode !== 0) {
			let t = await n.stderr();
			throw t.includes(`No such file or directory`) ? W(`ENOENT`, `no such file or directory`, `scandir`, e) : W(`EACCES`, t.trim(), `scandir`, e);
		}
		return (await n.stdout()).trim().split(`
`).filter(Boolean);
	}
	async stat(e, t) {
		"use step";
		let n = await this.sandbox.runCommand(`stat`, [
			`-L`,
			`-c`,
			Wn,
			e
		], { signal: t?.signal });
		if (n.exitCode !== 0) {
			let t = await n.stderr();
			throw t.includes(`No such file or directory`) ? W(`ENOENT`, `no such file or directory`, `stat`, e) : W(`EACCES`, t.trim(), `stat`, e);
		}
		return Hn(await n.stdout());
	}
	async lstat(e, t) {
		"use step";
		let n = await this.sandbox.runCommand(`stat`, [
			`-c`,
			Wn,
			e
		], { signal: t?.signal });
		if (n.exitCode !== 0) {
			let t = await n.stderr();
			throw t.includes(`No such file or directory`) ? W(`ENOENT`, `no such file or directory`, `lstat`, e) : W(`EACCES`, t.trim(), `lstat`, e);
		}
		return Hn(await n.stdout());
	}
	async unlink(e, t) {
		"use step";
		let n = await this.sandbox.runCommand(`rm`, [e], { signal: t?.signal });
		if (n.exitCode !== 0) {
			let t = await n.stderr();
			throw t.includes(`No such file or directory`) ? W(`ENOENT`, `no such file or directory`, `unlink`, e) : W(`EACCES`, t.trim(), `unlink`, e);
		}
	}
	async rm(e, t) {
		"use step";
		let n = [];
		t?.recursive && n.push(`-r`), t?.force && n.push(`-f`), n.push(e);
		let r = await this.sandbox.runCommand(`rm`, n, { signal: t?.signal });
		if (r.exitCode !== 0) {
			let t = await r.stderr();
			throw t.includes(`No such file or directory`) ? W(`ENOENT`, `no such file or directory`, `rm`, e) : W(`EACCES`, t.trim(), `rm`, e);
		}
	}
	async rmdir(e, t) {
		"use step";
		let n = await this.sandbox.runCommand(`rmdir`, [e], { signal: t?.signal });
		if (n.exitCode !== 0) {
			let t = await n.stderr();
			throw t.includes(`No such file or directory`) ? W(`ENOENT`, `no such file or directory`, `rmdir`, e) : t.includes(`not empty`) ? W(`ENOTEMPTY`, `directory not empty`, `rmdir`, e) : W(`EACCES`, t.trim(), `rmdir`, e);
		}
	}
	async rename(e, t, n) {
		"use step";
		let r = await this.sandbox.runCommand(`mv`, [e, t], { signal: n?.signal });
		if (r.exitCode !== 0) {
			let t = await r.stderr();
			throw t.includes(`No such file or directory`) ? W(`ENOENT`, `no such file or directory`, `rename`, e) : W(`EACCES`, t.trim(), `rename`, e);
		}
	}
	async copyFile(e, t, n) {
		"use step";
		let r = await this.sandbox.runCommand(`cp`, [e, t], { signal: n?.signal });
		if (r.exitCode !== 0) {
			let t = await r.stderr();
			throw t.includes(`No such file or directory`) ? W(`ENOENT`, `no such file or directory`, `copyfile`, e) : W(`EACCES`, t.trim(), `copyfile`, e);
		}
	}
	async access(e, t) {
		"use step";
		if ((await this.sandbox.runCommand(`test`, [`-e`, e], { signal: t?.signal })).exitCode !== 0) throw W(`ENOENT`, `no such file or directory`, `access`, e);
	}
	async exists(e, t) {
		return (await this.sandbox.runCommand(`test`, [`-e`, e], { signal: t?.signal })).exitCode === 0;
	}
	async chmod(e, t, n) {
		"use step";
		let r = typeof t == `number` ? t.toString(8) : t, i = await this.sandbox.runCommand(`chmod`, [r, e], { signal: n?.signal });
		if (i.exitCode !== 0) {
			let t = await i.stderr();
			throw t.includes(`No such file or directory`) ? W(`ENOENT`, `no such file or directory`, `chmod`, e) : W(`EACCES`, t.trim(), `chmod`, e);
		}
	}
	async chown(e, t, n, r) {
		"use step";
		let i = await this.sandbox.runCommand(`chown`, [`${t}:${n}`, e], { signal: r?.signal });
		if (i.exitCode !== 0) {
			let t = await i.stderr();
			throw t.includes(`No such file or directory`) ? W(`ENOENT`, `no such file or directory`, `chown`, e) : W(`EACCES`, t.trim(), `chown`, e);
		}
	}
	async symlink(e, t, n) {
		"use step";
		let r = await this.sandbox.runCommand(`ln`, [
			`-s`,
			e,
			t
		], { signal: n?.signal });
		if (r.exitCode !== 0) {
			let e = await r.stderr();
			throw e.includes(`File exists`) ? W(`EEXIST`, `file already exists`, `symlink`, t) : W(`EACCES`, e.trim(), `symlink`, t);
		}
	}
	async readlink(e, t) {
		"use step";
		let n = await this.sandbox.runCommand(`readlink`, [e], { signal: t?.signal });
		if (n.exitCode !== 0) throw (await n.stderr()).includes(`No such file or directory`) ? W(`ENOENT`, `no such file or directory`, `readlink`, e) : W(`EINVAL`, `invalid argument`, `readlink`, e);
		return (await n.stdout()).trim();
	}
	async realpath(e, t) {
		"use step";
		let n = await this.sandbox.runCommand(`realpath`, [e], { signal: t?.signal });
		if (n.exitCode !== 0) {
			let t = await n.stderr();
			throw t.includes(`No such file or directory`) ? W(`ENOENT`, `no such file or directory`, `realpath`, e) : W(`EACCES`, t.trim(), `realpath`, e);
		}
		return (await n.stdout()).trim();
	}
	async truncate(e, t, n) {
		"use step";
		let r = await this.sandbox.runCommand(`truncate`, [
			`-s`,
			String(t ?? 0),
			e
		], { signal: n?.signal });
		if (r.exitCode !== 0) {
			let t = await r.stderr();
			throw t.includes(`No such file or directory`) ? W(`ENOENT`, `no such file or directory`, `truncate`, e) : W(`EACCES`, t.trim(), `truncate`, e);
		}
	}
	async mkdtemp(e, t) {
		"use step";
		let n = await this.sandbox.runCommand(`mktemp`, [`-d`, `${e}XXXXXX`], { signal: t?.signal });
		if (n.exitCode !== 0) throw W(`EACCES`, (await n.stderr()).trim(), `mkdtemp`, e);
		return (await n.stdout()).trim();
	}
};
const qn = /^[a-z_][a-z0-9_-]*$/;
function G(e, t) {
	if (!e) throw Error(`Invalid ${t}: must not be empty`);
	if (e.length > 32) throw Error(`Invalid ${t} "${e}": must be at most 32 characters`);
	if (!qn.test(e)) throw Error(`Invalid ${t} "${e}": must match ${qn} (lowercase letters, digits, hyphens, underscores)`);
}
var Jn = class extends Error {
	constructor(e) {
		super(`Failed to create user "${e}": user already exists`), this.name = `SandboxUserAlreadyExistsError`, this.username = e;
	}
};
var Yn = class {
	constructor({ sandbox: e, username: t }) {
		this.sandbox = e, this.username = t, this.homeDir = t === `root` ? `/root` : `/home/${t}`;
	}
	buildUserCommand(e) {
		let t = Object.entries(e.env ?? {}), n = t.length > 0 ? [`env`, ...t.map(([e, t]) => `${e}=${t}`)] : [], r = e.cwd ?? this.homeDir;
		return {
			cmd: `sudo`,
			args: [
				`-u`,
				this.username,
				`--`,
				`bash`,
				`-c`,
				`cd "$1" || exit 1; shift; exec "$@"`,
				`bash`,
				r,
				...n,
				e.cmd,
				...e.args ?? []
			]
		};
	}
	resolvePath(e) {
		return e.startsWith(`/`) ? e : `${this.homeDir}/${e}`;
	}
	async runCommand(e, t, n) {
		if (typeof e == `string`) {
			let r = this.buildUserCommand({
				cmd: e,
				args: t
			});
			return this.sandbox.runCommand({
				...r,
				signal: n?.signal,
				timeoutMs: n?.timeoutMs
			});
		}
		let r = e;
		if (r.sudo) return this.sandbox.runCommand({ ...r });
		let i = this.buildUserCommand({
			cmd: r.cmd,
			args: r.args,
			env: r.env,
			cwd: r.cwd
		});
		return this.sandbox.runCommand({
			cmd: i.cmd,
			args: i.args,
			detached: r.detached,
			onStart: r.onStart,
			stdin: r.stdin,
			stdout: r.stdout,
			stderr: r.stderr,
			signal: r.signal,
			timeoutMs: r.timeoutMs
		});
	}
	async writeFiles(e, t) {
		let n = e.map((e) => ({
			...e,
			path: this.resolvePath(e.path)
		}));
		await this.sandbox.writeFiles(n, t);
		let r = n.map((e) => e.path);
		if (r.length === 0) return;
		await this.chownOrThrow(r, `${this.username}:${await this.primaryGroup(t?.signal)}`, t?.signal);
		let i = this.ancestorDirsUnderHome(r);
		if (i.length > 0) {
			let { group: e } = await this.sandbox.getDefaultUser(t);
			await this.chownOrThrow(i, `${this.username}:${e}`, t?.signal), await this.chmodOrThrow(i, `770`, t?.signal);
		}
	}
	async readFile(e, t) {
		"use step";
		let n = await this.catAsUser(e, t);
		return n === null ? null : Readable.from([n]);
	}
	async readFileToBuffer(e, t) {
		return this.catAsUser(e, t);
	}
	async downloadFile(e, t, n) {
		"use step";
		let r = await this.readFile(e, n);
		if (r === null) return null;
		let i = resolve(t.cwd ?? ``, t.path);
		return n?.mkdirRecursive && await mkdir(dirname(i), { recursive: !0 }), await pipeline(r, createWriteStream(i), { signal: n?.signal }), i;
	}
	async catAsUser(e, t) {
		let n = e.path.startsWith(`/`) ? e.path : `${e.cwd ?? this.homeDir}/${e.path}`, r = await this.runCommand({
			cmd: `base64`,
			args: [n],
			signal: t?.signal
		});
		if (r.exitCode !== 0) {
			let e = await r.stderr();
			if (/No such file or directory/i.test(e)) return null;
			throw Error(`Failed to read ${n}: ${e}`);
		}
		return Buffer.from(await r.stdout(), `base64`);
	}
	async mkDir(e, t) {
		let n = this.resolvePath(e);
		await this.sandbox.mkDir(n, t);
		let r = [n, ...this.ancestorDirsUnderHome([n])], { group: i } = await this.sandbox.getDefaultUser(t);
		await this.chownOrThrow(r, `${this.username}:${i}`, t?.signal), await this.chmodOrThrow(r, `770`, t?.signal);
	}
	primaryGroup(e) {
		return this.primaryGroupPromise ||= this.resolvePrimaryGroup(e).catch((e) => {
			throw this.primaryGroupPromise = void 0, e;
		}), this.primaryGroupPromise;
	}
	async resolvePrimaryGroup(e) {
		let t = await this.sandbox.runCommand({
			cmd: `id`,
			args: [`-gn`, this.username],
			signal: e
		});
		if (t.exitCode !== 0) {
			let e = await t.stderr();
			throw Error(`Failed to resolve the primary group of "${this.username}": ${e}`);
		}
		let n = (await t.stdout()).trim();
		if (!n) throw Error(`Failed to resolve the primary group of "${this.username}"`);
		return n;
	}
	async chownOrThrow(e, t, n) {
		let r = await this.sandbox.runCommand({
			cmd: `chown`,
			args: [t, ...e],
			sudo: !0,
			signal: n
		});
		if (r.exitCode !== 0) {
			let t = await r.stderr();
			throw Error(`Failed to set ownership on ${e.join(`, `)}: ${t}`);
		}
	}
	async chmodOrThrow(e, t, n) {
		let r = await this.sandbox.runCommand({
			cmd: `chmod`,
			args: [t, ...e],
			sudo: !0,
			signal: n
		});
		if (r.exitCode !== 0) {
			let t = await r.stderr();
			throw Error(`Failed to set permissions on ${e.join(`, `)}: ${t}`);
		}
	}
	ancestorDirsUnderHome(e) {
		let t = /* @__PURE__ */ new Set(), n = `${this.homeDir}/`;
		for (let r of e) {
			let e = r.slice(0, r.lastIndexOf(`/`));
			for (; e.length > this.homeDir.length && e.startsWith(n);) t.add(e), e = e.slice(0, e.lastIndexOf(`/`));
		}
		return [...t];
	}
	async addToGroup(e, t) {
		G(e, `group name`), await this.sandbox.addUserToGroup(this.username, e, t);
	}
	async removeFromGroup(e, t) {
		G(e, `group name`), await this.sandbox.removeUserFromGroup(this.username, e, t);
	}
};
function Xn(e) {
	if (e !== void 0) return Object.fromEntries(Object.entries(e).map(([e, t]) => [e, {
		drive: `mode` in t ? t.drive : t.name,
		mode: `mode` in t ? t.mode : `read-write`
	}]));
}
function Zn(e) {
	return e instanceof D && e.response.status === 410;
}
function Qn(e) {
	return e instanceof D && e.response.status === 404;
}
function $n(e) {
	return e instanceof D && e.response.status === 410 && e.json?.error?.code === `snapshot_not_found`;
}
function er(e) {
	return e instanceof D && e.response.status === 422 && e.json?.error?.code === `sandbox_stopping`;
}
function tr(e) {
	return e instanceof D && e.response.status === 422 && e.json?.error?.code === `sandbox_snapshotting`;
}
var nr = class e$6 {
	async ensureClient() {
		"use step";
		if (this._client) return this._client;
		let e = await B();
		return this._client = new L({
			teamId: e.teamId,
			token: e.token
		}), this._client;
	}
	get name() {
		return this.sandbox.name;
	}
	get routes() {
		return this.currentSession().routes;
	}
	get persistent() {
		return this.sandbox.persistent;
	}
	get region() {
		return this.sandbox.region ?? `iad1`;
	}
	get failoverRegions() {
		return this.sandbox.failoverRegions ?? [];
	}
	get networkId() {
		return this.sandbox.networkId;
	}
	get vcpus() {
		return this.sandbox.vcpus;
	}
	get memory() {
		return this.sandbox.memory;
	}
	get runtime() {
		return this.sandbox.runtime;
	}
	get image() {
		return this.sandbox.image;
	}
	get totalEgressBytes() {
		return this.sandbox.totalEgressBytes;
	}
	get totalIngressBytes() {
		return this.sandbox.totalIngressBytes;
	}
	get totalActiveCpuDurationMs() {
		return this.sandbox.totalActiveCpuDurationMs;
	}
	get totalDurationMs() {
		return this.sandbox.totalDurationMs;
	}
	get updatedAt() {
		return new Date(this.sandbox.updatedAt);
	}
	get statusUpdatedAt() {
		return this.sandbox.statusUpdatedAt ? new Date(this.sandbox.statusUpdatedAt) : void 0;
	}
	get createdAt() {
		return new Date(this.sandbox.createdAt);
	}
	get interactivePort() {
		return this.currentSession().interactivePort;
	}
	get cwd() {
		return this.currentSession().cwd;
	}
	get status() {
		return this.currentSession().status;
	}
	get timeout() {
		return this.sandbox.timeout;
	}
	get expiresAt() {
		if (this.session?.status === `running`) {
			let e = this.session.startedAt ?? this.session.createdAt;
			return new Date(e.getTime() + this.session.timeout);
		}
		return this.sandbox.expiresAt === void 0 ? void 0 : new Date(this.sandbox.expiresAt);
	}
	get tags() {
		return this.sandbox.tags;
	}
	get mounts() {
		return this.sandbox.mounts;
	}
	get networkPolicy() {
		return this.sandbox.networkPolicy ? Ue(this.sandbox.networkPolicy) : void 0;
	}
	get sourceSnapshotId() {
		return this.currentSession().sourceSnapshotId;
	}
	get currentSnapshotId() {
		return this.sandbox.currentSnapshotId;
	}
	get snapshotExpiration() {
		return this.sandbox.snapshotExpiration;
	}
	get keepLastSnapshots() {
		return this.sandbox.keepLastSnapshots;
	}
	get activeCpuUsageMs() {
		return this.currentSession().activeCpuUsageMs;
	}
	get networkTransfer() {
		return this.currentSession().networkTransfer;
	}
	static async list(e) {
		"use step";
		let t = await B(e), n = new L({
			teamId: t.teamId,
			token: t.token,
			fetch: e?.fetch
		}), r = async (r) => (await n.listSandboxes({
			...t,
			...e,
			...r !== void 0 && { cursor: r }
		})).json;
		return H(await r(e?.cursor), {
			itemsKey: `sandboxes`,
			fetchNext: r,
			signal: e?.signal
		});
	}
	static [e](e) {
		return {
			metadata: e.session?._sessionSnapshot,
			routes: e.session?.routes ?? [],
			sandboxMetadata: e.sandbox,
			projectId: e.projectId
		};
	}
	static [t](t) {
		let n = new e$6({
			sandbox: t.sandboxMetadata,
			routes: t.routes,
			projectId: t.projectId
		});
		return t.metadata && (n.session = new jn({
			routes: t.routes,
			snapshot: t.metadata
		})), n;
	}
	static async create(e) {
		"use step";
		if (e?.runtime !== void 0 && e.image !== void 0) throw TypeError("`runtime` and `image` cannot be used together.");
		let t = await B(e), n = new L({
			teamId: t.teamId,
			token: t.token,
			fetch: e?.fetch
		}), r = I(e), i = await n.createSandbox({
			source: e?.source,
			projectId: t.projectId,
			ports: e?.ports ?? [],
			timeout: e?.timeout,
			resources: e?.resources,
			runtime: e?.runtime,
			image: e?.image,
			networkPolicy: e?.networkPolicy,
			networkId: e?.networkId,
			env: e?.env,
			tags: e?.tags,
			mounts: Xn(e?.mounts),
			snapshotExpiration: e?.snapshotExpiration,
			keepLastSnapshots: e?.keepLastSnapshots,
			region: e?.region,
			failoverRegions: e?.failoverRegions,
			signal: e?.signal,
			name: e?.name,
			persistent: e?.persistent,
			credentials: e?.credentials,
			...r
		});
		return new rr({
			client: n,
			session: i.json.session,
			sandbox: i.json.sandbox,
			routes: i.json.routes,
			projectId: t.projectId,
			onResume: e?.onResume
		});
	}
	static async fork(e) {
		"use step";
		let t = await B(e), n = new L({
			teamId: t.teamId,
			token: t.token,
			fetch: e.fetch
		}), r = I(e), i = await n.forkSandbox({
			sourceSandbox: e.sourceSandbox,
			projectId: t.projectId,
			name: e.name,
			ports: e.ports,
			timeout: e.timeout,
			resources: e.resources,
			image: e.image,
			networkPolicy: e.networkPolicy,
			networkId: e.networkId,
			env: e.env,
			mounts: Xn(e.mounts),
			tags: e.tags,
			snapshotExpiration: e.snapshotExpiration,
			keepLastSnapshots: e.keepLastSnapshots,
			region: e.region,
			failoverRegions: e.failoverRegions,
			persistent: e.persistent,
			signal: e.signal,
			...r
		});
		return new rr({
			client: n,
			session: i.json.session,
			sandbox: i.json.sandbox,
			routes: i.json.routes,
			projectId: t.projectId,
			onResume: e.onResume
		});
	}
	static async get(t) {
		"use step";
		let n = await B(t), r = new L({
			teamId: n.teamId,
			token: n.token,
			fetch: t.fetch
		}), i = I(t), a = await r.getSandbox({
			name: t.name,
			projectId: n.projectId,
			resume: t.resume,
			signal: t.signal,
			...i
		}), o = new e$6({
			client: r,
			session: a.json.session,
			sandbox: a.json.sandbox,
			routes: a.json.routes,
			projectId: n.projectId,
			onResume: t.onResume
		});
		return a.json.resumed && t.onResume && await t.onResume(o), o;
	}
	static async getOrCreate(t) {
		"use step";
		if (t?.runtime !== void 0 && t.image !== void 0) throw TypeError("`runtime` and `image` cannot be used together.");
		if (!t?.name) {
			let n = await e$6.create(t);
			return t?.onCreate && await t.onCreate(n), n;
		}
		try {
			return await e$6.get(t);
		} catch (n) {
			if (Qn(n)) {
				let n = await e$6.create(t);
				return t.onCreate && await t.onCreate(n), n;
			}
			if ($n(n)) {
				let n = await B(t), r = new L({
					teamId: n.teamId,
					token: n.token,
					fetch: t.fetch
				}), i = I(t);
				try {
					await r.deleteSandbox({
						name: t.name,
						projectId: n.projectId,
						signal: t.signal,
						...i
					});
				} catch (e) {
					if (!Qn(e)) throw e;
				}
				let a = await e$6.create(t);
				return t.onCreate && await t.onCreate(a), a;
			}
			throw n;
		}
	}
	constructor({ client: e, routes: t, session: n, sandbox: r, projectId: i, onResume: a }) {
		this._client = null, this.resumePromise = null, this._client = e ?? null, n && (this.session = new jn({
			client: e,
			routes: t,
			session: n
		})), this.sandbox = r, this.projectId = i ?? ``, this.onResume = a, this.fs = new Kn(this);
	}
	currentSession() {
		if (!this.session) throw Error(`No active session. Run a command or call resume first.`);
		return this.session;
	}
	async resume(e) {
		return this.resumePromise ||= this.doResume(e).finally(() => {
			this.resumePromise = null;
		}), this.resumePromise;
	}
	async doResume(e) {
		let t = await this.ensureClient(), n = await t.getSandbox({
			name: this.sandbox.name,
			projectId: this.projectId,
			resume: !0,
			signal: e
		});
		this.session = new jn({
			client: t,
			routes: n.json.routes,
			session: n.json.session
		}), this.onResume && n.json.resumed && await this.onResume(this);
	}
	async withResume(e, t) {
		this.session || await this.resume(t);
		try {
			return await e();
		} catch (n) {
			if (Zn(n) || er(n) || tr(n)) return await this.resume(t), e();
			throw n;
		}
	}
	async runCommand(e, t, n) {
		"use step";
		let r = typeof e == `string` ? n?.signal : e.signal;
		return this.withResume(() => this.session.runCommand(e, t, n), r);
	}
	async getCommand(e, t) {
		"use step";
		return this.withResume(() => this.session.getCommand(e, t), t?.signal);
	}
	async mkDir(e, t) {
		"use step";
		return this.withResume(() => this.session.mkDir(e, t), t?.signal);
	}
	async openInteractive(e) {
		"use step";
		return this.withResume(() => this.session.openInteractive(e), e?.signal);
	}
	async readFile(e, t) {
		"use step";
		return this.withResume(() => this.session.readFile(e, t), t?.signal);
	}
	async readFileToBuffer(e, t) {
		"use step";
		return this.withResume(() => this.session.readFileToBuffer(e, t), t?.signal);
	}
	async downloadFile(e, t, n) {
		"use step";
		return this.withResume(() => this.session.downloadFile(e, t, n), n?.signal);
	}
	async writeFiles(e, t) {
		"use step";
		return this.withResume(() => this.session.writeFiles(e, t), t?.signal);
	}
	domain(e) {
		return this.currentSession().domain(e);
	}
	async stop(e) {
		"use step";
		if (!this.session) throw Error(`No active session to stop.`);
		let { session: t, sandbox: n, snapshot: r } = await this.session.stop(e);
		return n && (this.sandbox = n), Object.assign(t, { snapshot: r });
	}
	async updateNetworkPolicy(e, t) {
		"use step";
		return await this.withResume(() => this.session.update({ networkPolicy: e }, t), t?.signal), this.session.networkPolicy;
	}
	async extendTimeout(e, t) {
		"use step";
		return this.withResume(() => this.session.extendTimeout(e, t), t?.signal);
	}
	getDefaultUser(e) {
		return this.defaultUserPromise ||= this.resolveDefaultUser(e).catch((e) => {
			throw this.defaultUserPromise = void 0, e;
		}), this.defaultUserPromise;
	}
	async resolveDefaultUser(e) {
		let t = await this.runCommand({
			cmd: `sh`,
			args: [`-c`, `id -un; id -gn`],
			signal: e?.signal
		});
		if (t.exitCode !== 0) {
			let e = await t.stderr();
			throw Error(`Failed to resolve the default sandbox user: ${e}`);
		}
		let [n, r] = (await t.stdout()).trim().split(`
`);
		if (!n || !r) throw Error(`Failed to resolve the default sandbox user (got "${n}:${r}")`);
		return {
			username: n,
			group: r
		};
	}
	async createUser(e, t) {
		G(e, `username`);
		let { group: n } = await this.getDefaultUser(t), r = await this.runCommand({
			cmd: `useradd`,
			args: [
				`-m`,
				`-s`,
				`/bin/bash`,
				e
			],
			sudo: !0,
			signal: t?.signal
		});
		if (r.exitCode !== 0) {
			if (r.exitCode === 9) throw new Jn(e);
			let t = await r.stderr();
			throw Error(`Failed to create user "${e}": ${t}`);
		}
		let i = await this.runCommand({
			cmd: `chown`,
			args: [`${e}:${n}`, `/home/${e}`],
			sudo: !0,
			signal: t?.signal
		});
		if (i.exitCode !== 0) {
			let t = await i.stderr();
			throw Error(`Failed to set ownership on /home/${e}: ${t}`);
		}
		let a = await this.runCommand({
			cmd: `chmod`,
			args: [`770`, `/home/${e}`],
			sudo: !0,
			signal: t?.signal
		});
		if (a.exitCode !== 0) {
			let t = await a.stderr();
			throw Error(`Failed to set permissions on /home/${e}: ${t}`);
		}
		return new Yn({
			sandbox: this,
			username: e
		});
	}
	asUser(e) {
		return G(e, `username`), new Yn({
			sandbox: this,
			username: e
		});
	}
	async createGroup(e, t) {
		G(e, `group name`);
		let { username: n } = await this.getDefaultUser(t), r = `/shared/${e}`, i = await this.runCommand({
			cmd: `groupadd`,
			args: [e],
			sudo: !0,
			signal: t?.signal
		});
		if (i.exitCode !== 0) {
			let t = await i.stderr();
			throw Error(`Failed to create group "${e}": ${t}`);
		}
		let a = await this.runCommand({
			cmd: `mkdir`,
			args: [`-p`, r],
			sudo: !0,
			signal: t?.signal
		});
		if (a.exitCode !== 0) {
			let e = await a.stderr();
			throw Error(`Failed to create shared directory ${r}: ${e}`);
		}
		let o = await this.runCommand({
			cmd: `chown`,
			args: [`${n}:${e}`, r],
			sudo: !0,
			signal: t?.signal
		});
		if (o.exitCode !== 0) {
			let e = await o.stderr();
			throw Error(`Failed to set ownership on ${r}: ${e}`);
		}
		let s = await this.runCommand({
			cmd: `chmod`,
			args: [`2770`, r],
			sudo: !0,
			signal: t?.signal
		});
		if (s.exitCode !== 0) {
			let e = await s.stderr();
			throw Error(`Failed to set permissions on ${r}: ${e}`);
		}
		return {
			groupname: e,
			sharedDir: r
		};
	}
	async addUserToGroup(e, t, n) {
		G(e, `username`), G(t, `group name`);
		let r = await this.runCommand({
			cmd: `usermod`,
			args: [
				`-aG`,
				t,
				e
			],
			sudo: !0,
			signal: n?.signal
		});
		if (r.exitCode !== 0) {
			let n = await r.stderr();
			throw Error(`Failed to add "${e}" to group "${t}": ${n}`);
		}
	}
	async removeUserFromGroup(e, t, n) {
		G(e, `username`), G(t, `group name`);
		let r = await this.runCommand({
			cmd: `gpasswd`,
			args: [
				`-d`,
				e,
				t
			],
			sudo: !0,
			signal: n?.signal
		});
		if (r.exitCode !== 0) {
			let n = await r.stderr();
			throw Error(`Failed to remove "${e}" from group "${t}": ${n}`);
		}
	}
	async snapshot(e) {
		"use step";
		return this.withResume(() => this.session.snapshot(e), e?.signal);
	}
	async update(e, t) {
		"use step";
		let n = await this.ensureClient(), r;
		if (e.resources?.vcpus && (r = {
			vcpus: e.resources.vcpus,
			memory: e.resources.vcpus * 2048
		}), e.timeout !== void 0 && this.session?.status === `running`) {
			let n = e.timeout - this.session.timeout;
			if (n > 0) try {
				await this.session.extendTimeout(n, t);
			} catch (e) {
				if (!Zn(e) && !er(e)) throw e;
			}
		}
		e.networkPolicy !== void 0 && this.session && this.session.status !== `stopped` && this.session.status !== `stopping` && this.session.status !== `aborted` && this.session.status !== `failed` && await this.session.update({ networkPolicy: e.networkPolicy }, t);
		let i = await n.updateSandbox({
			name: this.sandbox.name,
			projectId: this.projectId,
			persistent: e.persistent,
			resources: r,
			timeout: e.timeout,
			networkPolicy: e.networkPolicy,
			networkId: e.networkId,
			tags: e.tags,
			ports: e.ports,
			snapshotExpiration: e.snapshotExpiration,
			keepLastSnapshots: e.keepLastSnapshots,
			currentSnapshotId: e.currentSnapshotId,
			region: e.region,
			failoverRegions: e.failoverRegions,
			mounts: Xn(e.mounts),
			signal: t?.signal
		});
		this.sandbox = i.json.sandbox, e.ports !== void 0 && i.json.routes && this.session?.updateRoutes(i.json.routes);
	}
	async delete(e) {
		"use step";
		await (await this.ensureClient()).deleteSandbox({
			name: this.sandbox.name,
			projectId: this.projectId,
			deleteOrphanSnapshots: e?.deleteOrphanSnapshots,
			signal: e?.signal
		});
	}
	async listSessions(e) {
		"use step";
		let t = await this.ensureClient(), n = async (n) => (await t.listSessions({
			projectId: this.projectId,
			name: this.sandbox.name,
			limit: e?.limit,
			cursor: n,
			sortOrder: e?.sortOrder,
			signal: e?.signal
		})).json;
		return H(await n(e?.cursor), {
			itemsKey: `sessions`,
			fetchNext: n,
			signal: e?.signal
		});
	}
	async listSnapshots(e) {
		"use step";
		let t = await this.ensureClient(), n = async (n) => (await t.listSnapshots({
			projectId: this.projectId,
			name: this.sandbox.name,
			limit: e?.limit,
			cursor: n,
			sortOrder: e?.sortOrder,
			signal: e?.signal
		})).json;
		return H(await n(e?.cursor), {
			itemsKey: `snapshots`,
			fetchNext: n,
			signal: e?.signal
		});
	}
};
var rr = class extends nr {
	async [Symbol.asyncDispose]() {
		await this.stop();
	}
};
var ir = class e$7 {
	async ensureClient() {
		"use step";
		if (this._client) return this._client;
		let e = await B();
		return this._client = new L({
			teamId: e.teamId,
			token: e.token
		}), this._client;
	}
	get driveId() {
		return this.drive.id;
	}
	get parentDriveId() {
		return this.drive.parentDriveId;
	}
	get rootDriveId() {
		return this.drive.rootDriveId;
	}
	get name() {
		return this.drive.name;
	}
	get projectId() {
		return this._projectId;
	}
	get region() {
		return this.drive.region ?? `iad1`;
	}
	get maxSize() {
		return this.drive.maxSizeBytes;
	}
	get currentSessionId() {
		return this.drive.currentSessionId;
	}
	get currentSandboxName() {
		return this.drive.currentSandboxName;
	}
	get createdAt() {
		return new Date(this.drive.createdAt);
	}
	get updatedAt() {
		return new Date(this.drive.updatedAt);
	}
	snapshot() {
		return {
			drive: this.name,
			mode: `snapshot`
		};
	}
	static [e](e) {
		return {
			drive: e.drive,
			projectId: e._projectId
		};
	}
	static [t](t) {
		return new e$7({
			drive: t.drive,
			projectId: t.projectId
		});
	}
	constructor({ client: e, drive: t, projectId: n }) {
		this._client = null, this._client = e ?? null, this.drive = t, this._projectId = n ?? t.projectId;
	}
	static async list(t) {
		"use step";
		let n = await B(t), r = new L({
			teamId: n.teamId,
			token: n.token,
			fetch: t?.fetch
		}), i = async (i) => {
			let a = await r.listDrives({
				...n,
				...t,
				...i !== void 0 && { cursor: i }
			});
			return {
				...a.json,
				drives: a.json.drives.map((t) => new e$7({
					client: r,
					drive: t,
					projectId: n.projectId
				}))
			};
		};
		return H(await i(t?.cursor), {
			itemsKey: `drives`,
			fetchNext: i,
			signal: t?.signal
		});
	}
	static async get(t) {
		"use step";
		let n = await B(t), r = new L({
			teamId: n.teamId,
			token: n.token,
			fetch: t.fetch
		});
		return new e$7({
			client: r,
			drive: (await r.getDrive({
				projectId: n.projectId,
				name: t.name,
				signal: t.signal
			})).json.drive,
			projectId: n.projectId
		});
	}
	static async getOrCreate(t) {
		"use step";
		let n = await B(t), r = new L({
			teamId: n.teamId,
			token: n.token,
			fetch: t.fetch
		});
		return new e$7({
			client: r,
			drive: (await r.getOrCreateDrive({
				projectId: n.projectId,
				name: t.name,
				region: t.region,
				maxSizeBytes: t.maxSize,
				signal: t.signal
			})).json.drive,
			projectId: n.projectId
		});
	}
	async fork(t) {
		"use step";
		let n = await this.ensureClient();
		return new e$7({
			client: n,
			drive: (await n.forkDrive({
				projectId: this._projectId,
				name: this.drive.name,
				forkName: t.name,
				signal: t.signal
			})).json.drive,
			projectId: this._projectId
		});
	}
	async delete(e) {
		"use step";
		this.drive = (await (await this.ensureClient()).deleteDrive({
			projectId: this._projectId,
			name: this.drive.name,
			signal: e?.signal
		})).json.drive;
	}
};
const ar = new TextEncoder();
const or = new TextDecoder();
function sr(...e) {
	let t = e.reduce((e, { length: t }) => e + t, 0), n = new Uint8Array(t), r = 0;
	for (let t of e) n.set(t, r), r += t.length;
	return n;
}
function cr(e) {
	let t = new Uint8Array(e.length);
	for (let n = 0; n < e.length; n++) {
		let r = e.charCodeAt(n);
		if (r > 127) throw TypeError(`non-ASCII string encountered in encode()`);
		t[n] = r;
	}
	return t;
}
function lr(e) {
	if (Uint8Array.fromBase64) return Uint8Array.fromBase64(e);
	let t = atob(e), n = new Uint8Array(t.length);
	for (let e = 0; e < t.length; e++) n[e] = t.charCodeAt(e);
	return n;
}
function ur(e) {
	if (Uint8Array.fromBase64) return Uint8Array.fromBase64(typeof e == `string` ? e : or.decode(e), { alphabet: `base64url` });
	let t = e;
	t instanceof Uint8Array && (t = or.decode(t)), t = t.replace(/-/g, `+`).replace(/_/g, `/`);
	try {
		return lr(t);
	} catch {
		throw TypeError(`The input to be decoded is not correctly encoded.`);
	}
}
const K = (e, t = `algorithm.name`) => TypeError(`CryptoKey does not support this operation, its ${t} must be ${e}`);
const dr = (e, t) => e.name === t;
function fr(e) {
	return parseInt(e.name.slice(4), 10);
}
function pr(e, t) {
	if (fr(e.hash) !== t) throw K(`SHA-${t}`, `algorithm.hash`);
}
function mr(e) {
	switch (e) {
		case `ES256`: return `P-256`;
		case `ES384`: return `P-384`;
		case `ES512`: return `P-521`;
		default: throw Error(`unreachable`);
	}
}
function hr(e, t) {
	if (t && !e.usages.includes(t)) throw TypeError(`CryptoKey does not support this operation, its usages must include ${t}.`);
}
function gr(e, t, n) {
	switch (t) {
		case `HS256`:
		case `HS384`:
		case `HS512`:
			if (!dr(e.algorithm, `HMAC`)) throw K(`HMAC`);
			pr(e.algorithm, parseInt(t.slice(2), 10));
			break;
		case `RS256`:
		case `RS384`:
		case `RS512`:
			if (!dr(e.algorithm, `RSASSA-PKCS1-v1_5`)) throw K(`RSASSA-PKCS1-v1_5`);
			pr(e.algorithm, parseInt(t.slice(2), 10));
			break;
		case `PS256`:
		case `PS384`:
		case `PS512`:
			if (!dr(e.algorithm, `RSA-PSS`)) throw K(`RSA-PSS`);
			pr(e.algorithm, parseInt(t.slice(2), 10));
			break;
		case `Ed25519`:
		case `EdDSA`:
			if (!dr(e.algorithm, `Ed25519`)) throw K(`Ed25519`);
			break;
		case `ML-DSA-44`:
		case `ML-DSA-65`:
		case `ML-DSA-87`:
			if (!dr(e.algorithm, t)) throw K(t);
			break;
		case `ES256`:
		case `ES384`:
		case `ES512`: {
			if (!dr(e.algorithm, `ECDSA`)) throw K(`ECDSA`);
			let n = mr(t);
			if (e.algorithm.namedCurve !== n) throw K(n, `algorithm.namedCurve`);
			break;
		}
		default: throw TypeError(`CryptoKey does not support this operation`);
	}
	hr(e, n);
}
function _r(e, t, ...n) {
	if (n = n.filter(Boolean), n.length > 2) {
		let t = n.pop();
		e += `one of type ${n.join(`, `)}, or ${t}.`;
	} else n.length === 2 ? e += `one of type ${n[0]} or ${n[1]}.` : e += `of type ${n[0]}.`;
	return t == null ? e += ` Received ${t}` : typeof t == `function` && t.name ? e += ` Received function ${t.name}` : typeof t == `object` && t && t.constructor?.name && (e += ` Received an instance of ${t.constructor.name}`), e;
}
const vr = (e, ...t) => _r(`Key must be `, e, ...t);
const yr = (e, t, ...n) => _r(`Key for the ${e} algorithm must be `, t, ...n);
var q = class extends Error {
	static code = `ERR_JOSE_GENERIC`;
	code = `ERR_JOSE_GENERIC`;
	constructor(e, t) {
		super(e, t), this.name = this.constructor.name, Error.captureStackTrace?.(this, this.constructor);
	}
};
var J = class extends q {
	static code = `ERR_JWT_CLAIM_VALIDATION_FAILED`;
	code = `ERR_JWT_CLAIM_VALIDATION_FAILED`;
	claim;
	reason;
	payload;
	constructor(e, t, n = `unspecified`, r = `unspecified`) {
		super(e, { cause: {
			claim: n,
			reason: r,
			payload: t
		} }), this.claim = n, this.reason = r, this.payload = t;
	}
};
var br = class extends q {
	static code = `ERR_JWT_EXPIRED`;
	code = `ERR_JWT_EXPIRED`;
	claim;
	reason;
	payload;
	constructor(e, t, n = `unspecified`, r = `unspecified`) {
		super(e, { cause: {
			claim: n,
			reason: r,
			payload: t
		} }), this.claim = n, this.reason = r, this.payload = t;
	}
};
var xr = class extends q {
	static code = `ERR_JOSE_ALG_NOT_ALLOWED`;
	code = `ERR_JOSE_ALG_NOT_ALLOWED`;
};
var Y = class extends q {
	static code = `ERR_JOSE_NOT_SUPPORTED`;
	code = `ERR_JOSE_NOT_SUPPORTED`;
};
var X = class extends q {
	static code = `ERR_JWS_INVALID`;
	code = `ERR_JWS_INVALID`;
};
var Z = class extends q {
	static code = `ERR_JWT_INVALID`;
	code = `ERR_JWT_INVALID`;
};
var Sr = class extends q {
	static code = `ERR_JWKS_INVALID`;
	code = `ERR_JWKS_INVALID`;
};
var Cr = class extends q {
	static code = `ERR_JWKS_NO_MATCHING_KEY`;
	code = `ERR_JWKS_NO_MATCHING_KEY`;
	constructor(e = `no applicable key found in the JSON Web Key Set`, t) {
		super(e, t);
	}
};
var wr = class extends q {
	[Symbol.asyncIterator];
	static code = `ERR_JWKS_MULTIPLE_MATCHING_KEYS`;
	code = `ERR_JWKS_MULTIPLE_MATCHING_KEYS`;
	constructor(e = `multiple matching keys found in the JSON Web Key Set`, t) {
		super(e, t);
	}
};
var Tr = class extends q {
	static code = `ERR_JWKS_TIMEOUT`;
	code = `ERR_JWKS_TIMEOUT`;
	constructor(e = `request timed out`, t) {
		super(e, t);
	}
};
var Er = class extends q {
	static code = `ERR_JWS_SIGNATURE_VERIFICATION_FAILED`;
	code = `ERR_JWS_SIGNATURE_VERIFICATION_FAILED`;
	constructor(e = `signature verification failed`, t) {
		super(e, t);
	}
};
const Dr = (e) => {
	if (e?.[Symbol.toStringTag] === `CryptoKey`) return !0;
	try {
		return e instanceof CryptoKey;
	} catch {
		return !1;
	}
};
const Or = (e) => e?.[Symbol.toStringTag] === `KeyObject`;
const kr = (e) => Dr(e) || Or(e);
function Ar(e, t, n) {
	try {
		return ur(e);
	} catch {
		throw new n(`Failed to base64url decode the ${t}`);
	}
}
const jr = (e) => typeof e == `object` && !!e;
function Q(e) {
	if (!jr(e) || Object.prototype.toString.call(e) !== `[object Object]`) return !1;
	if (Object.getPrototypeOf(e) === null) return !0;
	let t = e;
	for (; Object.getPrototypeOf(t) !== null;) t = Object.getPrototypeOf(t);
	return Object.getPrototypeOf(e) === t;
}
function Mr(...e) {
	let t = e.filter(Boolean);
	if (t.length === 0 || t.length === 1) return !0;
	let n;
	for (let e of t) {
		let t = Object.keys(e);
		if (!n || n.size === 0) n = new Set(t);
		else for (let e of t) {
			if (n.has(e)) return !1;
			n.add(e);
		}
	}
	return !0;
}
const Nr = (e) => Q(e) && typeof e.kty == `string`;
const Pr = (e) => e.kty !== `oct` && (e.kty === `AKP` && typeof e.priv == `string` || typeof e.d == `string`);
const Fr = (e) => e.kty !== `oct` && e.d === void 0 && e.priv === void 0;
const Ir = (e) => e.kty === `oct` && typeof e.k == `string`;
function Lr(e, t) {
	if (e.startsWith(`RS`) || e.startsWith(`PS`)) {
		let { modulusLength: n } = t.algorithm;
		if (typeof n != `number` || n < 2048) throw TypeError(`${e} requires key modulusLength to be 2048 bits or larger`);
	}
}
function Rr(e, t) {
	let n = `SHA-${e.slice(-3)}`;
	switch (e) {
		case `HS256`:
		case `HS384`:
		case `HS512`: return {
			hash: n,
			name: `HMAC`
		};
		case `PS256`:
		case `PS384`:
		case `PS512`: return {
			hash: n,
			name: `RSA-PSS`,
			saltLength: parseInt(e.slice(-3), 10) >> 3
		};
		case `RS256`:
		case `RS384`:
		case `RS512`: return {
			hash: n,
			name: `RSASSA-PKCS1-v1_5`
		};
		case `ES256`:
		case `ES384`:
		case `ES512`: return {
			hash: n,
			name: `ECDSA`,
			namedCurve: t.namedCurve
		};
		case `Ed25519`:
		case `EdDSA`: return { name: `Ed25519` };
		case `ML-DSA-44`:
		case `ML-DSA-65`:
		case `ML-DSA-87`: return { name: e };
		default: throw new Y(`alg ${e} is not supported either by JOSE or your javascript runtime`);
	}
}
async function zr(e, t, n) {
	if (t instanceof Uint8Array) {
		if (!e.startsWith(`HS`)) throw TypeError(vr(t, `CryptoKey`, `KeyObject`, `JSON Web Key`));
		return crypto.subtle.importKey(`raw`, t, {
			hash: `SHA-${e.slice(-3)}`,
			name: `HMAC`
		}, !1, [n]);
	}
	return gr(t, e, n), t;
}
async function Br(e, t, n, r) {
	let i = await zr(e, t, `verify`);
	Lr(e, i);
	let a = Rr(e, i.algorithm);
	try {
		return await crypto.subtle.verify(a, i, n, r);
	} catch {
		return !1;
	}
}
const Vr = `Invalid or unsupported JWK "alg" (Algorithm) Parameter value`;
function Hr(e) {
	let t, n;
	switch (e.kty) {
		case `AKP`:
			switch (e.alg) {
				case `ML-DSA-44`:
				case `ML-DSA-65`:
				case `ML-DSA-87`:
					t = { name: e.alg }, n = e.priv ? [`sign`] : [`verify`];
					break;
				default: throw new Y(Vr);
			}
			break;
		case `RSA`:
			switch (e.alg) {
				case `PS256`:
				case `PS384`:
				case `PS512`:
					t = {
						name: `RSA-PSS`,
						hash: `SHA-${e.alg.slice(-3)}`
					}, n = e.d ? [`sign`] : [`verify`];
					break;
				case `RS256`:
				case `RS384`:
				case `RS512`:
					t = {
						name: `RSASSA-PKCS1-v1_5`,
						hash: `SHA-${e.alg.slice(-3)}`
					}, n = e.d ? [`sign`] : [`verify`];
					break;
				case `RSA-OAEP`:
				case `RSA-OAEP-256`:
				case `RSA-OAEP-384`:
				case `RSA-OAEP-512`:
					t = {
						name: `RSA-OAEP`,
						hash: `SHA-${parseInt(e.alg.slice(-3), 10) || 1}`
					}, n = e.d ? [`decrypt`, `unwrapKey`] : [`encrypt`, `wrapKey`];
					break;
				default: throw new Y(Vr);
			}
			break;
		case `EC`:
			switch (e.alg) {
				case `ES256`:
				case `ES384`:
				case `ES512`:
					t = {
						name: `ECDSA`,
						namedCurve: {
							ES256: `P-256`,
							ES384: `P-384`,
							ES512: `P-521`
						}[e.alg]
					}, n = e.d ? [`sign`] : [`verify`];
					break;
				case `ECDH-ES`:
				case `ECDH-ES+A128KW`:
				case `ECDH-ES+A192KW`:
				case `ECDH-ES+A256KW`:
					t = {
						name: `ECDH`,
						namedCurve: e.crv
					}, n = e.d ? [`deriveBits`] : [];
					break;
				default: throw new Y(Vr);
			}
			break;
		case `OKP`:
			switch (e.alg) {
				case `Ed25519`:
				case `EdDSA`:
					t = { name: `Ed25519` }, n = e.d ? [`sign`] : [`verify`];
					break;
				case `ECDH-ES`:
				case `ECDH-ES+A128KW`:
				case `ECDH-ES+A192KW`:
				case `ECDH-ES+A256KW`:
					t = { name: e.crv }, n = e.d ? [`deriveBits`] : [];
					break;
				default: throw new Y(Vr);
			}
			break;
		default: throw new Y(`Invalid or unsupported JWK "kty" (Key Type) Parameter value`);
	}
	return {
		algorithm: t,
		keyUsages: n
	};
}
async function Ur(e) {
	if (!e.alg) throw TypeError(`"alg" argument is required when "jwk.alg" is not present`);
	let { algorithm: t, keyUsages: n } = Hr(e), r = { ...e };
	return r.kty !== `AKP` && delete r.alg, delete r.use, crypto.subtle.importKey(`jwk`, r, t, e.ext ?? !(e.d || e.priv), e.key_ops ?? n);
}
const Wr = `given KeyObject instance cannot be used for this algorithm`;
let Gr;
const Kr = async (e, t, n, r = !1) => {
	Gr ||= /* @__PURE__ */ new WeakMap();
	let i = Gr.get(e);
	if (i?.[n]) return i[n];
	let a = await Ur({
		...t,
		alg: n
	});
	return r && Object.freeze(e), i ? i[n] = a : Gr.set(e, { [n]: a }), a;
};
const qr = (e, t) => {
	Gr ||= /* @__PURE__ */ new WeakMap();
	let n = Gr.get(e);
	if (n?.[t]) return n[t];
	let r = e.type === `public`, i = !!r, a;
	if (e.asymmetricKeyType === `x25519`) {
		switch (t) {
			case `ECDH-ES`:
			case `ECDH-ES+A128KW`:
			case `ECDH-ES+A192KW`:
			case `ECDH-ES+A256KW`: break;
			default: throw TypeError(Wr);
		}
		a = e.toCryptoKey(e.asymmetricKeyType, i, r ? [] : [`deriveBits`]);
	}
	if (e.asymmetricKeyType === `ed25519`) {
		if (t !== `EdDSA` && t !== `Ed25519`) throw TypeError(Wr);
		a = e.toCryptoKey(e.asymmetricKeyType, i, [r ? `verify` : `sign`]);
	}
	switch (e.asymmetricKeyType) {
		case `ml-dsa-44`:
		case `ml-dsa-65`:
		case `ml-dsa-87`:
			if (t !== e.asymmetricKeyType.toUpperCase()) throw TypeError(Wr);
			a = e.toCryptoKey(e.asymmetricKeyType, i, [r ? `verify` : `sign`]);
	}
	if (e.asymmetricKeyType === `rsa`) {
		let n;
		switch (t) {
			case `RSA-OAEP`:
				n = `SHA-1`;
				break;
			case `RS256`:
			case `PS256`:
			case `RSA-OAEP-256`:
				n = `SHA-256`;
				break;
			case `RS384`:
			case `PS384`:
			case `RSA-OAEP-384`:
				n = `SHA-384`;
				break;
			case `RS512`:
			case `PS512`:
			case `RSA-OAEP-512`:
				n = `SHA-512`;
				break;
			default: throw TypeError(Wr);
		}
		if (t.startsWith(`RSA-OAEP`)) return e.toCryptoKey({
			name: `RSA-OAEP`,
			hash: n
		}, i, r ? [`encrypt`] : [`decrypt`]);
		a = e.toCryptoKey({
			name: t.startsWith(`PS`) ? `RSA-PSS` : `RSASSA-PKCS1-v1_5`,
			hash: n
		}, i, [r ? `verify` : `sign`]);
	}
	if (e.asymmetricKeyType === `ec`) {
		let n = (/* @__PURE__ */ new Map([
			[`prime256v1`, `P-256`],
			[`secp384r1`, `P-384`],
			[`secp521r1`, `P-521`]
		])).get(e.asymmetricKeyDetails?.namedCurve);
		if (!n) throw TypeError(Wr);
		let o = {
			ES256: `P-256`,
			ES384: `P-384`,
			ES512: `P-521`
		};
		o[t] && n === o[t] && (a = e.toCryptoKey({
			name: `ECDSA`,
			namedCurve: n
		}, i, [r ? `verify` : `sign`])), t.startsWith(`ECDH-ES`) && (a = e.toCryptoKey({
			name: `ECDH`,
			namedCurve: n
		}, i, r ? [] : [`deriveBits`]));
	}
	if (!a) throw TypeError(Wr);
	return n ? n[t] = a : Gr.set(e, { [t]: a }), a;
};
async function Jr(e, t) {
	if (e instanceof Uint8Array || Dr(e)) return e;
	if (Or(e)) {
		if (e.type === `secret`) return e.export();
		if (`toCryptoKey` in e && typeof e.toCryptoKey == `function`) try {
			return qr(e, t);
		} catch (e) {
			if (e instanceof TypeError) throw e;
		}
		let n = e.export({ format: `jwk` });
		return Kr(e, n, t);
	}
	if (Nr(e)) return e.k ? ur(e.k) : Kr(e, e, t, !0);
	throw Error(`unreachable`);
}
async function Yr(e, t, n) {
	if (!Q(e)) throw TypeError(`JWK must be an object`);
	let r;
	switch (t ??= e.alg, r ??= n?.extractable ?? e.ext, e.kty) {
		case `oct`:
			if (typeof e.k != `string` || !e.k) throw TypeError(`missing "k" (Key Value) Parameter value`);
			return ur(e.k);
		case `RSA`:
			if (`oth` in e && e.oth !== void 0) throw new Y(`RSA JWK "oth" (Other Primes Info) Parameter value is not supported`);
			return Ur({
				...e,
				alg: t,
				ext: r
			});
		case `AKP`:
			if (typeof e.alg != `string` || !e.alg) throw TypeError(`missing "alg" (Algorithm) Parameter value`);
			if (t !== void 0 && t !== e.alg) throw TypeError(`JWK alg and alg option value mismatch`);
			return Ur({
				...e,
				ext: r
			});
		case `EC`:
		case `OKP`: return Ur({
			...e,
			alg: t,
			ext: r
		});
		default: throw new Y(`Unsupported "kty" (Key Type) Parameter value`);
	}
}
function Xr(e, t, n, r, i) {
	if (i.crit !== void 0 && r?.crit === void 0) throw new e(`"crit" (Critical) Header Parameter MUST be integrity protected`);
	if (!r || r.crit === void 0) return /* @__PURE__ */ new Set();
	if (!Array.isArray(r.crit) || r.crit.length === 0 || r.crit.some((e) => typeof e != `string` || e.length === 0)) throw new e(`"crit" (Critical) Header Parameter MUST be an array of non-empty strings when present`);
	let a;
	a = n === void 0 ? t : new Map([...Object.entries(n), ...t.entries()]);
	for (let t of r.crit) {
		if (!a.has(t)) throw new Y(`Extension Header Parameter "${t}" is not recognized`);
		if (i[t] === void 0) throw new e(`Extension Header Parameter "${t}" is missing`);
		if (a.get(t) && r[t] === void 0) throw new e(`Extension Header Parameter "${t}" MUST be integrity protected`);
	}
	return new Set(r.crit);
}
function Zr(e, t) {
	if (t !== void 0 && (!Array.isArray(t) || t.some((e) => typeof e != `string`))) throw TypeError(`"${e}" option must be an array of strings`);
	if (t) return new Set(t);
}
const Qr = (e) => e?.[Symbol.toStringTag];
const $r = (e, t, n) => {
	if (t.use !== void 0) {
		let e;
		switch (n) {
			case `sign`:
			case `verify`:
				e = `sig`;
				break;
			case `encrypt`:
			case `decrypt`: e = `enc`;
		}
		if (t.use !== e) throw TypeError(`Invalid key for this operation, its "use" must be "${e}" when present`);
	}
	if (t.alg !== void 0 && t.alg !== e) throw TypeError(`Invalid key for this operation, its "alg" must be "${e}" when present`);
	if (Array.isArray(t.key_ops)) {
		let r;
		switch (!0) {
			case n === `sign` || n === `verify`:
			case e === `dir`:
			case e.includes(`CBC-HS`):
				r = n;
				break;
			case e.startsWith(`PBES2`):
				r = `deriveBits`;
				break;
			case /^A\d{3}(?:GCM)?(?:KW)?$/.test(e):
				r = !e.includes(`GCM`) && e.endsWith(`KW`) ? n === `encrypt` ? `wrapKey` : `unwrapKey` : n;
				break;
			case n === `encrypt` && e.startsWith(`RSA`):
				r = `wrapKey`;
				break;
			case n === `decrypt`: r = e.startsWith(`RSA`) ? `unwrapKey` : `deriveBits`;
		}
		if (r && t.key_ops?.includes?.(r) === !1) throw TypeError(`Invalid key for this operation, its "key_ops" must include "${r}" when present`);
	}
	return !0;
};
const ei = (e, t, n) => {
	if (!(t instanceof Uint8Array)) {
		if (Nr(t)) {
			if (Ir(t) && $r(e, t, n)) return;
			throw TypeError(`JSON Web Key for symmetric algorithms must have JWK "kty" (Key Type) equal to "oct" and the JWK "k" (Key Value) present`);
		}
		if (!kr(t)) throw TypeError(yr(e, t, `CryptoKey`, `KeyObject`, `JSON Web Key`, `Uint8Array`));
		if (t.type !== `secret`) throw TypeError(`${Qr(t)} instances for symmetric algorithms must be of type "secret"`);
	}
};
const ti = (e, t, n) => {
	if (Nr(t)) switch (n) {
		case `decrypt`:
		case `sign`:
			if (Pr(t) && $r(e, t, n)) return;
			throw TypeError(`JSON Web Key for this operation must be a private JWK`);
		case `encrypt`:
		case `verify`:
			if (Fr(t) && $r(e, t, n)) return;
			throw TypeError(`JSON Web Key for this operation must be a public JWK`);
	}
	if (!kr(t)) throw TypeError(yr(e, t, `CryptoKey`, `KeyObject`, `JSON Web Key`));
	if (t.type === `secret`) throw TypeError(`${Qr(t)} instances for asymmetric algorithms must not be of type "secret"`);
	if (t.type === `public`) switch (n) {
		case `sign`: throw TypeError(`${Qr(t)} instances for asymmetric algorithm signing must be of type "private"`);
		case `decrypt`: throw TypeError(`${Qr(t)} instances for asymmetric algorithm decryption must be of type "private"`);
	}
	if (t.type === `private`) switch (n) {
		case `verify`: throw TypeError(`${Qr(t)} instances for asymmetric algorithm verifying must be of type "public"`);
		case `encrypt`: throw TypeError(`${Qr(t)} instances for asymmetric algorithm encryption must be of type "public"`);
	}
};
function ni(e, t, n) {
	switch (e.substring(0, 2)) {
		case `A1`:
		case `A2`:
		case `di`:
		case `HS`:
		case `PB`:
			ei(e, t, n);
			break;
		default: ti(e, t, n);
	}
}
async function ri(e, t, n) {
	if (!Q(e)) throw new X(`Flattened JWS must be an object`);
	if (e.protected === void 0 && e.header === void 0) throw new X(`Flattened JWS must have either of the "protected" or "header" members`);
	if (e.protected !== void 0 && typeof e.protected != `string`) throw new X(`JWS Protected Header incorrect type`);
	if (e.payload === void 0) throw new X(`JWS Payload missing`);
	if (typeof e.signature != `string`) throw new X(`JWS Signature missing or incorrect type`);
	if (e.header !== void 0 && !Q(e.header)) throw new X(`JWS Unprotected Header incorrect type`);
	let r = {};
	if (e.protected) try {
		let t = ur(e.protected);
		r = JSON.parse(or.decode(t));
	} catch {
		throw new X(`JWS Protected Header is invalid`);
	}
	if (!Mr(r, e.header)) throw new X(`JWS Protected and JWS Unprotected Header Parameter names must be disjoint`);
	let i = {
		...r,
		...e.header
	}, a = Xr(X, /* @__PURE__ */ new Map([[`b64`, !0]]), n?.crit, r, i), o = !0;
	if (a.has(`b64`) && (o = r.b64, typeof o != `boolean`)) throw new X(`The "b64" (base64url-encode payload) Header Parameter must be a boolean`);
	let { alg: s } = i;
	if (typeof s != `string` || !s) throw new X(`JWS "alg" (Algorithm) Header Parameter missing or invalid`);
	let c = n && Zr(`algorithms`, n.algorithms);
	if (c && !c.has(s)) throw new xr(`"alg" (Algorithm) Header Parameter value not allowed`);
	if (o) {
		if (typeof e.payload != `string`) throw new X(`JWS Payload must be a string`);
	} else if (typeof e.payload != `string` && !(e.payload instanceof Uint8Array)) throw new X(`JWS Payload must be a string or an Uint8Array instance`);
	let l = !1;
	typeof t == `function` && (t = await t(r, e), l = !0), ni(s, t, `verify`);
	let u = sr(e.protected === void 0 ? /* @__PURE__ */ new Uint8Array() : cr(e.protected), cr(`.`), typeof e.payload == `string` ? o ? cr(e.payload) : ar.encode(e.payload) : e.payload), d = Ar(e.signature, `signature`, X), f = await Jr(t, s);
	if (!await Br(s, f, d, u)) throw new Er();
	let p;
	p = o ? Ar(e.payload, `payload`, X) : typeof e.payload == `string` ? ar.encode(e.payload) : e.payload;
	let m = { payload: p };
	return e.protected !== void 0 && (m.protectedHeader = r), e.header !== void 0 && (m.unprotectedHeader = e.header), l ? {
		...m,
		key: f
	} : m;
}
async function ii(e, t, n) {
	if (e instanceof Uint8Array && (e = or.decode(e)), typeof e != `string`) throw new X(`Compact JWS must be a string or Uint8Array`);
	let { 0: r, 1: i, 2: a, length: o } = e.split(`.`);
	if (o !== 3) throw new X(`Invalid Compact JWS`);
	let s = await ri({
		payload: i,
		protected: r,
		signature: a
	}, t, n), c = {
		payload: s.payload,
		protectedHeader: s.protectedHeader
	};
	return typeof t == `function` ? {
		...c,
		key: s.key
	} : c;
}
const ai = (e) => Math.floor(e.getTime() / 1e3);
const oi = /^(\+|\-)? ?(\d+|\d+\.\d+) ?(seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)(?: (ago|from now))?$/i;
function si(e) {
	let t = oi.exec(e);
	if (!t || t[4] && t[1]) throw TypeError(`Invalid time period format`);
	let n = parseFloat(t[2]), r = t[3].toLowerCase(), i;
	switch (r) {
		case `sec`:
		case `secs`:
		case `second`:
		case `seconds`:
		case `s`:
			i = Math.round(n);
			break;
		case `minute`:
		case `minutes`:
		case `min`:
		case `mins`:
		case `m`:
			i = Math.round(n * 60);
			break;
		case `hour`:
		case `hours`:
		case `hr`:
		case `hrs`:
		case `h`:
			i = Math.round(n * 3600);
			break;
		case `day`:
		case `days`:
		case `d`:
			i = Math.round(n * 86400);
			break;
		case `week`:
		case `weeks`:
		case `w`:
			i = Math.round(n * 604800);
			break;
		default: i = Math.round(n * 31557600);
	}
	return t[1] === `-` || t[4] === `ago` ? -i : i;
}
const ci = (e) => e.includes(`/`) ? e.toLowerCase() : `application/${e.toLowerCase()}`;
const li = (e, t) => typeof e == `string` ? t.includes(e) : Array.isArray(e) ? t.some(Set.prototype.has.bind(new Set(e))) : !1;
function ui(e, t, n = {}) {
	let r;
	try {
		r = JSON.parse(or.decode(t));
	} catch {}
	if (!Q(r)) throw new Z(`JWT Claims Set must be a top-level JSON object`);
	let { typ: i } = n;
	if (i && (typeof e.typ != `string` || ci(e.typ) !== ci(i))) throw new J(`unexpected "typ" JWT header value`, r, `typ`, `check_failed`);
	let { requiredClaims: a = [], issuer: o, subject: s, audience: c, maxTokenAge: l } = n, u = [...a];
	l !== void 0 && u.push(`iat`), c !== void 0 && u.push(`aud`), s !== void 0 && u.push(`sub`), o !== void 0 && u.push(`iss`);
	for (let e of new Set(u.reverse())) if (!(e in r)) throw new J(`missing required "${e}" claim`, r, e, `missing`);
	if (o && !(Array.isArray(o) ? o : [o]).includes(r.iss)) throw new J(`unexpected "iss" claim value`, r, `iss`, `check_failed`);
	if (s && r.sub !== s) throw new J(`unexpected "sub" claim value`, r, `sub`, `check_failed`);
	if (c && !li(r.aud, typeof c == `string` ? [c] : c)) throw new J(`unexpected "aud" claim value`, r, `aud`, `check_failed`);
	let d;
	switch (typeof n.clockTolerance) {
		case `string`:
			d = si(n.clockTolerance);
			break;
		case `number`:
			d = n.clockTolerance;
			break;
		case `undefined`:
			d = 0;
			break;
		default: throw TypeError(`Invalid clockTolerance option type`);
	}
	let { currentDate: f } = n, p = ai(f || /* @__PURE__ */ new Date());
	if ((r.iat !== void 0 || l) && typeof r.iat != `number`) throw new J(`"iat" claim must be a number`, r, `iat`, `invalid`);
	if (r.nbf !== void 0) {
		if (typeof r.nbf != `number`) throw new J(`"nbf" claim must be a number`, r, `nbf`, `invalid`);
		if (r.nbf > p + d) throw new J(`"nbf" claim timestamp check failed`, r, `nbf`, `check_failed`);
	}
	if (r.exp !== void 0) {
		if (typeof r.exp != `number`) throw new J(`"exp" claim must be a number`, r, `exp`, `invalid`);
		if (r.exp <= p - d) throw new br(`"exp" claim timestamp check failed`, r, `exp`, `check_failed`);
	}
	if (l) {
		let e = p - r.iat, t = typeof l == `number` ? l : si(l);
		if (e - d > t) throw new br(`"iat" claim timestamp check failed (too far in the past)`, r, `iat`, `check_failed`);
		if (e < 0 - d) throw new J(`"iat" claim timestamp check failed (it should be in the past)`, r, `iat`, `check_failed`);
	}
	return r;
}
async function di(e, t, n) {
	let r = await ii(e, t, n);
	if (r.protectedHeader.crit?.includes(`b64`) && r.protectedHeader.b64 === !1) throw new Z(`JWTs MUST NOT use unencoded payload`);
	let i = {
		payload: ui(r.protectedHeader, r.payload, n),
		protectedHeader: r.protectedHeader
	};
	return typeof t == `function` ? {
		...i,
		key: r.key
	} : i;
}
function fi(e) {
	switch (typeof e == `string` && e.slice(0, 2)) {
		case `RS`:
		case `PS`: return `RSA`;
		case `ES`: return `EC`;
		case `Ed`: return `OKP`;
		case `ML`: return `AKP`;
		default: throw new Y(`Unsupported "alg" value for a JSON Web Key Set`);
	}
}
function pi(e) {
	return e && typeof e == `object` && Array.isArray(e.keys) && e.keys.every(mi);
}
function mi(e) {
	return Q(e);
}
var hi = class {
	#e;
	#t = /* @__PURE__ */ new WeakMap();
	constructor(e) {
		if (!pi(e)) throw new Sr(`JSON Web Key Set malformed`);
		this.#e = structuredClone(e);
	}
	jwks() {
		return this.#e;
	}
	async getKey(e, t) {
		let { alg: n, kid: r } = {
			...e,
			...t?.header
		}, i = fi(n), a = this.#e.keys.filter((e) => {
			let t = i === e.kty;
			if (t && typeof r == `string` && (t = r === e.kid), t && (typeof e.alg == `string` || i === `AKP`) && (t = n === e.alg), t && typeof e.use == `string` && (t = e.use === `sig`), t && Array.isArray(e.key_ops) && (t = e.key_ops.includes(`verify`)), t) switch (n) {
				case `ES256`:
					t = e.crv === `P-256`;
					break;
				case `ES384`:
					t = e.crv === `P-384`;
					break;
				case `ES512`:
					t = e.crv === `P-521`;
					break;
				case `Ed25519`:
				case `EdDSA`: t = e.crv === `Ed25519`;
			}
			return t;
		}), { 0: o, length: s } = a;
		if (s === 0) throw new Cr();
		if (s !== 1) {
			let e = new wr(), t = this.#t;
			throw e[Symbol.asyncIterator] = async function* () {
				for (let e of a) try {
					yield await gi(t, e, n);
				} catch {}
			}, e;
		}
		return gi(this.#t, o, n);
	}
};
async function gi(e, t, n) {
	let r = e.get(t) || e.set(t, {}).get(t);
	if (r[n] === void 0) {
		let e = await Yr({
			...t,
			ext: !0
		}, n);
		if (e instanceof Uint8Array || e.type !== `public`) throw new Sr(`JSON Web Key Set members must be public keys`);
		r[n] = e;
	}
	return r[n];
}
function _i(e) {
	let t = new hi(e), n = async (e, n) => t.getKey(e, n);
	return Object.defineProperties(n, { jwks: {
		value: () => structuredClone(t.jwks()),
		enumerable: !1,
		configurable: !1,
		writable: !1
	} }), n;
}
function vi() {
	return typeof WebSocketPair < `u` || typeof navigator < `u` && navigator.userAgent === `Cloudflare-Workers` || typeof EdgeRuntime < `u` && EdgeRuntime === `vercel`;
}
let yi;
typeof navigator < `u` && navigator.userAgent?.startsWith?.(`Mozilla/5.0 `) || (yi = `jose/v6.2.3`);
const bi = Symbol();
async function xi(e, t, n, r = fetch) {
	let i = await r(e, {
		method: `GET`,
		signal: n,
		redirect: `manual`,
		headers: t
	}).catch((e) => {
		throw e.name === `TimeoutError` ? new Tr() : e;
	});
	if (i.status !== 200) throw new q(`Expected 200 OK from the JSON Web Key Set HTTP response`);
	try {
		return await i.json();
	} catch {
		throw new q(`Failed to parse the JSON Web Key Set HTTP response as JSON`);
	}
}
const Si = Symbol();
function Ci(e, t) {
	return !(typeof e != `object` || !e || !(`uat` in e) || typeof e.uat != `number` || Date.now() - e.uat >= t || !(`jwks` in e) || !Q(e.jwks) || !Array.isArray(e.jwks.keys) || !Array.prototype.every.call(e.jwks.keys, Q));
}
var wi = class {
	#e;
	#t;
	#n;
	#r;
	#i;
	#a;
	#o;
	#s;
	#c;
	#l;
	constructor(e, t) {
		if (!(e instanceof URL)) throw TypeError(`url must be an instance of URL`);
		this.#e = new URL(e.href), this.#t = typeof t?.timeoutDuration == `number` ? t?.timeoutDuration : 5e3, this.#n = typeof t?.cooldownDuration == `number` ? t?.cooldownDuration : 3e4, this.#r = typeof t?.cacheMaxAge == `number` ? t?.cacheMaxAge : 6e5, this.#o = new Headers(t?.headers), yi && !this.#o.has(`User-Agent`) && this.#o.set(`User-Agent`, yi), this.#o.has(`accept`) || (this.#o.set(`accept`, `application/json`), this.#o.append(`accept`, `application/jwk-set+json`)), this.#s = t?.[bi], t?.[Si] !== void 0 && (this.#l = t?.[Si], Ci(t?.[Si], this.#r) && (this.#i = this.#l.uat, this.#c = _i(this.#l.jwks)));
	}
	pendingFetch() {
		return !!this.#a;
	}
	coolingDown() {
		return typeof this.#i == `number` && Date.now() < this.#i + this.#n;
	}
	fresh() {
		return typeof this.#i == `number` && Date.now() < this.#i + this.#r;
	}
	jwks() {
		return this.#c?.jwks();
	}
	async getKey(e, t) {
		this.#c && this.fresh() || await this.reload();
		try {
			return await this.#c(e, t);
		} catch (n) {
			if (n instanceof Cr && this.coolingDown() === !1) return await this.reload(), this.#c(e, t);
			throw n;
		}
	}
	async reload() {
		this.#a && vi() && (this.#a = void 0), this.#a ||= xi(this.#e.href, this.#o, AbortSignal.timeout(this.#t), this.#s).then((e) => {
			this.#c = _i(e), this.#l && (this.#l.uat = Date.now(), this.#l.jwks = e), this.#i = Date.now(), this.#a = void 0;
		}).catch((e) => {
			throw this.#a = void 0, e;
		}), await this.#a;
	}
};
function Ti(e, t) {
	let n = new wi(e, t), r = async (e, t) => n.getKey(e, t);
	return Object.defineProperties(r, {
		coolingDown: {
			get: () => n.coolingDown(),
			enumerable: !0,
			configurable: !1
		},
		fresh: {
			get: () => n.fresh(),
			enumerable: !0,
			configurable: !1
		},
		reload: {
			value: () => n.reload(),
			enumerable: !0,
			configurable: !1,
			writable: !1
		},
		reloading: {
			get: () => n.pendingFetch(),
			enumerable: !0,
			configurable: !1
		},
		jwks: {
			value: () => n.jwks(),
			enumerable: !0,
			configurable: !1,
			writable: !1
		}
	}), r;
}
function Ei(e) {
	if (typeof e != `string`) throw new Z(`JWTs must use Compact JWS serialization, JWT must be a string`);
	let { 1: t, length: n } = e.split(`.`);
	if (n === 5) throw new Z(`Only JWTs using Compact JWS serialization can be decoded`);
	if (n !== 3) throw new Z(`Invalid JWT`);
	if (!t) throw new Z(`JWTs must contain a payload`);
	let r;
	try {
		r = ur(t);
	} catch {
		throw new Z(`Failed to base64url decode the payload`);
	}
	let i;
	try {
		i = JSON.parse(or.decode(r));
	} catch {
		throw new Z(`Failed to parse the decoded payload as JSON`);
	}
	if (!Q(i)) throw new Z(`Invalid JWT Claims Set`);
	return i;
}
const Di = typeof performance == `object` && performance && typeof performance.now == `function` ? performance : Date;
const Oi = /* @__PURE__ */ new Set();
const ki = typeof process == `object` && process ? process : {};
const Ai = (e, t, n, r) => {
	typeof ki.emitWarning == `function` ? ki.emitWarning(e, t, n, r) : console.error(`[${n}] ${t}: ${e}`);
};
let ji = globalThis.AbortController;
let Mi = globalThis.AbortSignal;
if (ji === void 0) {
	Mi = class {
		onabort;
		_onabort = [];
		reason;
		aborted = !1;
		addEventListener(e, t) {
			this._onabort.push(t);
		}
	}, ji = class {
		constructor() {
			t();
		}
		signal = new Mi();
		abort(e) {
			if (!this.signal.aborted) {
				this.signal.reason = e, this.signal.aborted = !0;
				for (let t of this.signal._onabort) t(e);
				this.signal.onabort?.(e);
			}
		}
	};
	let e = ki.env?.LRU_CACHE_IGNORE_AC_WARNING !== `1`, t = () => {
		e && (e = !1, Ai("AbortController is not defined. If using lru-cache in node 14, load an AbortController polyfill from the `node-abort-controller` package. A minimal polyfill is provided for use by LRUCache.fetch(), but it should not be relied upon in other contexts (eg, passing it to other APIs that use AbortController/AbortSignal might have undesirable effects). You may disable this with LRU_CACHE_IGNORE_AC_WARNING=1 in the env.", `NO_ABORT_CONTROLLER`, `ENOTSUP`, t));
	};
}
const Ni = (e) => !Oi.has(e);
const $ = (e) => e && e === Math.floor(e) && e > 0 && isFinite(e);
const Pi = (e) => $(e) ? e <= 256 ? Uint8Array : e <= 2 ** 16 ? Uint16Array : e <= 2 ** 32 ? Uint32Array : e <= 2 ** 53 - 1 ? Fi : null : null;
var Fi = class extends Array {
	constructor(e) {
		super(e), this.fill(0);
	}
};
var Ii = class e {
	heap;
	length;
	static #e = !1;
	static create(t) {
		let n = Pi(t);
		if (!n) return [];
		e.#e = !0;
		let r = new e(t, n);
		return e.#e = !1, r;
	}
	constructor(t, n) {
		if (!e.#e) throw TypeError(`instantiate Stack using Stack.create(n)`);
		this.heap = new n(t), this.length = 0;
	}
	push(e) {
		this.heap[this.length++] = e;
	}
	pop() {
		return this.heap[--this.length];
	}
};
var Li = class e {
	#e;
	#t;
	#n;
	#r;
	#i;
	#a;
	ttl;
	ttlResolution;
	ttlAutopurge;
	updateAgeOnGet;
	updateAgeOnHas;
	allowStale;
	noDisposeOnSet;
	noUpdateTTL;
	maxEntrySize;
	sizeCalculation;
	noDeleteOnFetchRejection;
	noDeleteOnStaleGet;
	allowStaleOnFetchAbort;
	allowStaleOnFetchRejection;
	ignoreFetchAbort;
	#o;
	#s;
	#c;
	#l;
	#u;
	#d;
	#f;
	#p;
	#m;
	#h;
	#g;
	#_;
	#v;
	#y;
	#b;
	#x;
	#S;
	static unsafeExposeInternals(e) {
		return {
			starts: e.#v,
			ttls: e.#y,
			sizes: e.#_,
			keyMap: e.#c,
			keyList: e.#l,
			valList: e.#u,
			next: e.#d,
			prev: e.#f,
			get head() {
				return e.#p;
			},
			get tail() {
				return e.#m;
			},
			free: e.#h,
			isBackgroundFetch: (t) => e.#L(t),
			backgroundFetch: (t, n, r, i) => e.#I(t, n, r, i),
			moveToTail: (t) => e.#z(t),
			indexes: (t) => e.#M(t),
			rindexes: (t) => e.#N(t),
			isStale: (t) => e.#D(t)
		};
	}
	get max() {
		return this.#e;
	}
	get maxSize() {
		return this.#t;
	}
	get calculatedSize() {
		return this.#s;
	}
	get size() {
		return this.#o;
	}
	get fetchMethod() {
		return this.#i;
	}
	get memoMethod() {
		return this.#a;
	}
	get dispose() {
		return this.#n;
	}
	get disposeAfter() {
		return this.#r;
	}
	constructor(t) {
		let { max: n = 0, ttl: r, ttlResolution: i = 1, ttlAutopurge: a, updateAgeOnGet: o, updateAgeOnHas: s, allowStale: c, dispose: l, disposeAfter: u, noDisposeOnSet: d, noUpdateTTL: f, maxSize: p = 0, maxEntrySize: m = 0, sizeCalculation: h, fetchMethod: g, memoMethod: _, noDeleteOnFetchRejection: v, noDeleteOnStaleGet: y, allowStaleOnFetchRejection: b, allowStaleOnFetchAbort: x, ignoreFetchAbort: S } = t;
		if (n !== 0 && !$(n)) throw TypeError(`max option must be a nonnegative integer`);
		let C = n ? Pi(n) : Array;
		if (!C) throw Error(`invalid max value: ` + n);
		if (this.#e = n, this.#t = p, this.maxEntrySize = m || this.#t, this.sizeCalculation = h, this.sizeCalculation) {
			if (!this.#t && !this.maxEntrySize) throw TypeError(`cannot set sizeCalculation without setting maxSize or maxEntrySize`);
			if (typeof this.sizeCalculation != `function`) throw TypeError(`sizeCalculation set to non-function`);
		}
		if (_ !== void 0 && typeof _ != `function`) throw TypeError(`memoMethod must be a function if defined`);
		if (this.#a = _, g !== void 0 && typeof g != `function`) throw TypeError(`fetchMethod must be a function if specified`);
		if (this.#i = g, this.#x = !!g, this.#c = /* @__PURE__ */ new Map(), this.#l = Array(n).fill(void 0), this.#u = Array(n).fill(void 0), this.#d = new C(n), this.#f = new C(n), this.#p = 0, this.#m = 0, this.#h = Ii.create(n), this.#o = 0, this.#s = 0, typeof l == `function` && (this.#n = l), typeof u == `function` ? (this.#r = u, this.#g = []) : (this.#r = void 0, this.#g = void 0), this.#b = !!this.#n, this.#S = !!this.#r, this.noDisposeOnSet = !!d, this.noUpdateTTL = !!f, this.noDeleteOnFetchRejection = !!v, this.allowStaleOnFetchRejection = !!b, this.allowStaleOnFetchAbort = !!x, this.ignoreFetchAbort = !!S, this.maxEntrySize !== 0) {
			if (this.#t !== 0 && !$(this.#t)) throw TypeError(`maxSize must be a positive integer if specified`);
			if (!$(this.maxEntrySize)) throw TypeError(`maxEntrySize must be a positive integer if specified`);
			this.#O();
		}
		if (this.allowStale = !!c, this.noDeleteOnStaleGet = !!y, this.updateAgeOnGet = !!o, this.updateAgeOnHas = !!s, this.ttlResolution = $(i) || i === 0 ? i : 1, this.ttlAutopurge = !!a, this.ttl = r || 0, this.ttl) {
			if (!$(this.ttl)) throw TypeError(`ttl must be a positive integer if specified`);
			this.#C();
		}
		if (this.#e === 0 && this.ttl === 0 && this.#t === 0) throw TypeError(`At least one of max, maxSize, or ttl is required`);
		if (!this.ttlAutopurge && !this.#e && !this.#t) {
			let t = `LRU_CACHE_UNBOUNDED`;
			Ni(t) && (Oi.add(t), Ai(`TTL caching without ttlAutopurge, max, or maxSize can result in unbounded memory consumption.`, `UnboundedCacheWarning`, t, e));
		}
	}
	getRemainingTTL(e) {
		return this.#c.has(e) ? 1 / 0 : 0;
	}
	#C() {
		let e = new Fi(this.#e), t = new Fi(this.#e);
		this.#y = e, this.#v = t, this.#E = (n, r, i = Di.now()) => {
			if (t[n] = r === 0 ? 0 : i, e[n] = r, r !== 0 && this.ttlAutopurge) {
				let e = setTimeout(() => {
					this.#D(n) && this.#B(this.#l[n], `expire`);
				}, r + 1);
				e.unref && e.unref();
			}
		}, this.#w = (n) => {
			t[n] = e[n] === 0 ? 0 : Di.now();
		}, this.#T = (i, a) => {
			if (e[a]) {
				let o = e[a], s = t[a];
				if (!o || !s) return;
				i.ttl = o, i.start = s, i.now = n || r(), i.remainingTTL = o - (i.now - s);
			}
		};
		let n = 0, r = () => {
			let e = Di.now();
			if (this.ttlResolution > 0) {
				n = e;
				let t = setTimeout(() => n = 0, this.ttlResolution);
				t.unref && t.unref();
			}
			return e;
		};
		this.getRemainingTTL = (i) => {
			let a = this.#c.get(i);
			if (a === void 0) return 0;
			let o = e[a], s = t[a];
			return !o || !s ? 1 / 0 : o - ((n || r()) - s);
		}, this.#D = (i) => {
			let a = t[i], o = e[i];
			return !!o && !!a && (n || r()) - a > o;
		};
	}
	#w = () => {};
	#T = () => {};
	#E = () => {};
	#D = () => !1;
	#O() {
		let e = new Fi(this.#e);
		this.#s = 0, this.#_ = e, this.#k = (t) => {
			this.#s -= e[t], e[t] = 0;
		}, this.#j = (e, t, n, r) => {
			if (this.#L(t)) return 0;
			if (!$(n)) {
				if (r) {
					if (typeof r != `function`) throw TypeError(`sizeCalculation must be a function`);
					if (n = r(t, e), !$(n)) throw TypeError(`sizeCalculation return invalid (expect positive integer)`);
				} else throw TypeError(`invalid size value (must be positive integer). When maxSize or maxEntrySize is used, sizeCalculation or size must be set.`);
			}
			return n;
		}, this.#A = (t, n, r) => {
			if (e[t] = n, this.#t) {
				let n = this.#t - e[t];
				for (; this.#s > n;) this.#F(!0);
			}
			this.#s += e[t], r && (r.entrySize = n, r.totalCalculatedSize = this.#s);
		};
	}
	#k = (e) => {};
	#A = (e, t, n) => {};
	#j = (e, t, n, r) => {
		if (n || r) throw TypeError(`cannot set size without setting maxSize or maxEntrySize on cache`);
		return 0;
	};
	*#M({ allowStale: e = this.allowStale } = {}) {
		if (this.#o) for (let t = this.#m; !(!this.#P(t) || ((e || !this.#D(t)) && (yield t), t === this.#p));) t = this.#f[t];
	}
	*#N({ allowStale: e = this.allowStale } = {}) {
		if (this.#o) for (let t = this.#p; !(!this.#P(t) || ((e || !this.#D(t)) && (yield t), t === this.#m));) t = this.#d[t];
	}
	#P(e) {
		return e !== void 0 && this.#c.get(this.#l[e]) === e;
	}
	*entries() {
		for (let e of this.#M()) this.#u[e] !== void 0 && this.#l[e] !== void 0 && !this.#L(this.#u[e]) && (yield [this.#l[e], this.#u[e]]);
	}
	*rentries() {
		for (let e of this.#N()) this.#u[e] !== void 0 && this.#l[e] !== void 0 && !this.#L(this.#u[e]) && (yield [this.#l[e], this.#u[e]]);
	}
	*keys() {
		for (let e of this.#M()) {
			let t = this.#l[e];
			t !== void 0 && !this.#L(this.#u[e]) && (yield t);
		}
	}
	*rkeys() {
		for (let e of this.#N()) {
			let t = this.#l[e];
			t !== void 0 && !this.#L(this.#u[e]) && (yield t);
		}
	}
	*values() {
		for (let e of this.#M()) this.#u[e] !== void 0 && !this.#L(this.#u[e]) && (yield this.#u[e]);
	}
	*rvalues() {
		for (let e of this.#N()) this.#u[e] !== void 0 && !this.#L(this.#u[e]) && (yield this.#u[e]);
	}
	[Symbol.iterator]() {
		return this.entries();
	}
	[Symbol.toStringTag] = `LRUCache`;
	find(e, t = {}) {
		for (let n of this.#M()) {
			let r = this.#u[n], i = this.#L(r) ? r.__staleWhileFetching : r;
			if (i !== void 0 && e(i, this.#l[n], this)) return this.get(this.#l[n], t);
		}
	}
	forEach(e, t = this) {
		for (let n of this.#M()) {
			let r = this.#u[n], i = this.#L(r) ? r.__staleWhileFetching : r;
			i !== void 0 && e.call(t, i, this.#l[n], this);
		}
	}
	rforEach(e, t = this) {
		for (let n of this.#N()) {
			let r = this.#u[n], i = this.#L(r) ? r.__staleWhileFetching : r;
			i !== void 0 && e.call(t, i, this.#l[n], this);
		}
	}
	purgeStale() {
		let e = !1;
		for (let t of this.#N({ allowStale: !0 })) this.#D(t) && (this.#B(this.#l[t], `expire`), e = !0);
		return e;
	}
	info(e) {
		let t = this.#c.get(e);
		if (t === void 0) return;
		let n = this.#u[t], r = this.#L(n) ? n.__staleWhileFetching : n;
		if (r === void 0) return;
		let i = { value: r };
		if (this.#y && this.#v) {
			let e = this.#y[t], n = this.#v[t];
			e && n && (i.ttl = e - (Di.now() - n), i.start = Date.now());
		}
		return this.#_ && (i.size = this.#_[t]), i;
	}
	dump() {
		let e = [];
		for (let t of this.#M({ allowStale: !0 })) {
			let n = this.#l[t], r = this.#u[t], i = this.#L(r) ? r.__staleWhileFetching : r;
			if (i === void 0 || n === void 0) continue;
			let a = { value: i };
			if (this.#y && this.#v) {
				a.ttl = this.#y[t];
				let e = Di.now() - this.#v[t];
				a.start = Math.floor(Date.now() - e);
			}
			this.#_ && (a.size = this.#_[t]), e.unshift([n, a]);
		}
		return e;
	}
	load(e) {
		this.clear();
		for (let [t, n] of e) {
			if (n.start) {
				let e = Date.now() - n.start;
				n.start = Di.now() - e;
			}
			this.set(t, n.value, n);
		}
	}
	set(e, t, n = {}) {
		if (t === void 0) return this.delete(e), this;
		let { ttl: r = this.ttl, start: i, noDisposeOnSet: a = this.noDisposeOnSet, sizeCalculation: o = this.sizeCalculation, status: s } = n, { noUpdateTTL: c = this.noUpdateTTL } = n, l = this.#j(e, t, n.size || 0, o);
		if (this.maxEntrySize && l > this.maxEntrySize) return s && (s.set = `miss`, s.maxEntrySizeExceeded = !0), this.#B(e, `set`), this;
		let u = this.#o === 0 ? void 0 : this.#c.get(e);
		if (u === void 0) u = this.#o === 0 ? this.#m : this.#h.length === 0 ? this.#o === this.#e ? this.#F(!1) : this.#o : this.#h.pop(), this.#l[u] = e, this.#u[u] = t, this.#c.set(e, u), this.#d[this.#m] = u, this.#f[u] = this.#m, this.#m = u, this.#o++, this.#A(u, l, s), s && (s.set = `add`), c = !1;
		else {
			this.#z(u);
			let n = this.#u[u];
			if (t !== n) {
				if (this.#x && this.#L(n)) {
					n.__abortController.abort(Error(`replaced`));
					let { __staleWhileFetching: t } = n;
					t !== void 0 && !a && (this.#b && this.#n?.(t, e, `set`), this.#S && this.#g?.push([
						t,
						e,
						`set`
					]));
				} else a || (this.#b && this.#n?.(n, e, `set`), this.#S && this.#g?.push([
					n,
					e,
					`set`
				]));
				if (this.#k(u), this.#A(u, l, s), this.#u[u] = t, s) {
					s.set = `replace`;
					let e = n && this.#L(n) ? n.__staleWhileFetching : n;
					e !== void 0 && (s.oldValue = e);
				}
			} else s && (s.set = `update`);
		}
		if (r !== 0 && !this.#y && this.#C(), this.#y && (c || this.#E(u, r, i), s && this.#T(s, u)), !a && this.#S && this.#g) {
			let e = this.#g, t;
			for (; t = e?.shift();) this.#r?.(...t);
		}
		return this;
	}
	pop() {
		try {
			for (; this.#o;) {
				let e = this.#u[this.#p];
				if (this.#F(!0), this.#L(e)) {
					if (e.__staleWhileFetching) return e.__staleWhileFetching;
				} else if (e !== void 0) return e;
			}
		} finally {
			if (this.#S && this.#g) {
				let e = this.#g, t;
				for (; t = e?.shift();) this.#r?.(...t);
			}
		}
	}
	#F(e) {
		let t = this.#p, n = this.#l[t], r = this.#u[t];
		return this.#x && this.#L(r) ? r.__abortController.abort(Error(`evicted`)) : (this.#b || this.#S) && (this.#b && this.#n?.(r, n, `evict`), this.#S && this.#g?.push([
			r,
			n,
			`evict`
		])), this.#k(t), e && (this.#l[t] = void 0, this.#u[t] = void 0, this.#h.push(t)), this.#o === 1 ? (this.#p = this.#m = 0, this.#h.length = 0) : this.#p = this.#d[t], this.#c.delete(n), this.#o--, t;
	}
	has(e, t = {}) {
		let { updateAgeOnHas: n = this.updateAgeOnHas, status: r } = t, i = this.#c.get(e);
		if (i !== void 0) {
			let e = this.#u[i];
			if (this.#L(e) && e.__staleWhileFetching === void 0) return !1;
			if (this.#D(i)) r && (r.has = `stale`, this.#T(r, i));
			else return n && this.#w(i), r && (r.has = `hit`, this.#T(r, i)), !0;
		} else r && (r.has = `miss`);
		return !1;
	}
	peek(e, t = {}) {
		let { allowStale: n = this.allowStale } = t, r = this.#c.get(e);
		if (r === void 0 || !n && this.#D(r)) return;
		let i = this.#u[r];
		return this.#L(i) ? i.__staleWhileFetching : i;
	}
	#I(e, t, n, r) {
		let i = t === void 0 ? void 0 : this.#u[t];
		if (this.#L(i)) return i;
		let a = new ji(), { signal: o } = n;
		o?.addEventListener(`abort`, () => a.abort(o.reason), { signal: a.signal });
		let s = {
			signal: a.signal,
			options: n,
			context: r
		}, c = (r, i = !1) => {
			let { aborted: o } = a.signal, c = n.ignoreFetchAbort && r !== void 0;
			if (n.status && (o && !i ? (n.status.fetchAborted = !0, n.status.fetchError = a.signal.reason, c && (n.status.fetchAbortIgnored = !0)) : n.status.fetchResolved = !0), o && !c && !i) return u(a.signal.reason);
			let l = f;
			return this.#u[t] === f && (r === void 0 ? l.__staleWhileFetching ? this.#u[t] = l.__staleWhileFetching : this.#B(e, `fetch`) : (n.status && (n.status.fetchUpdated = !0), this.set(e, r, s.options))), r;
		}, l = (e) => (n.status && (n.status.fetchRejected = !0, n.status.fetchError = e), u(e)), u = (r) => {
			let { aborted: i } = a.signal, o = i && n.allowStaleOnFetchAbort, s = o || n.allowStaleOnFetchRejection, c = s || n.noDeleteOnFetchRejection, l = f;
			if (this.#u[t] === f && (!c || l.__staleWhileFetching === void 0 ? this.#B(e, `fetch`) : o || (this.#u[t] = l.__staleWhileFetching)), s) return n.status && l.__staleWhileFetching !== void 0 && (n.status.returnedStale = !0), l.__staleWhileFetching;
			if (l.__returned === l) throw r;
		}, d = (t, r) => {
			let o = this.#i?.(e, i, s);
			o && o instanceof Promise && o.then((e) => t(e === void 0 ? void 0 : e), r), a.signal.addEventListener(`abort`, () => {
				(!n.ignoreFetchAbort || n.allowStaleOnFetchAbort) && (t(void 0), n.allowStaleOnFetchAbort && (t = (e) => c(e, !0)));
			});
		};
		n.status && (n.status.fetchDispatched = !0);
		let f = new Promise(d).then(c, l), p = Object.assign(f, {
			__abortController: a,
			__staleWhileFetching: i,
			__returned: void 0
		});
		return t === void 0 ? (this.set(e, p, {
			...s.options,
			status: void 0
		}), t = this.#c.get(e)) : this.#u[t] = p, p;
	}
	#L(e) {
		if (!this.#x) return !1;
		let t = e;
		return !!t && t instanceof Promise && t.hasOwnProperty(`__staleWhileFetching`) && t.__abortController instanceof ji;
	}
	async fetch(e, t = {}) {
		let { allowStale: n = this.allowStale, updateAgeOnGet: r = this.updateAgeOnGet, noDeleteOnStaleGet: i = this.noDeleteOnStaleGet, ttl: a = this.ttl, noDisposeOnSet: o = this.noDisposeOnSet, size: s = 0, sizeCalculation: c = this.sizeCalculation, noUpdateTTL: l = this.noUpdateTTL, noDeleteOnFetchRejection: u = this.noDeleteOnFetchRejection, allowStaleOnFetchRejection: d = this.allowStaleOnFetchRejection, ignoreFetchAbort: f = this.ignoreFetchAbort, allowStaleOnFetchAbort: p = this.allowStaleOnFetchAbort, context: m, forceRefresh: h = !1, status: g, signal: _ } = t;
		if (!this.#x) return g && (g.fetch = `get`), this.get(e, {
			allowStale: n,
			updateAgeOnGet: r,
			noDeleteOnStaleGet: i,
			status: g
		});
		let v = {
			allowStale: n,
			updateAgeOnGet: r,
			noDeleteOnStaleGet: i,
			ttl: a,
			noDisposeOnSet: o,
			size: s,
			sizeCalculation: c,
			noUpdateTTL: l,
			noDeleteOnFetchRejection: u,
			allowStaleOnFetchRejection: d,
			allowStaleOnFetchAbort: p,
			ignoreFetchAbort: f,
			status: g,
			signal: _
		}, y = this.#c.get(e);
		if (y === void 0) {
			g && (g.fetch = `miss`);
			let t = this.#I(e, y, v, m);
			return t.__returned = t;
		}
		{
			let t = this.#u[y];
			if (this.#L(t)) {
				let e = n && t.__staleWhileFetching !== void 0;
				return g && (g.fetch = `inflight`, e && (g.returnedStale = !0)), e ? t.__staleWhileFetching : t.__returned = t;
			}
			let i = this.#D(y);
			if (!h && !i) return g && (g.fetch = `hit`), this.#z(y), r && this.#w(y), g && this.#T(g, y), t;
			let a = this.#I(e, y, v, m), o = a.__staleWhileFetching !== void 0 && n;
			return g && (g.fetch = i ? `stale` : `refresh`, o && i && (g.returnedStale = !0)), o ? a.__staleWhileFetching : a.__returned = a;
		}
	}
	async forceFetch(e, t = {}) {
		let n = await this.fetch(e, t);
		if (n === void 0) throw Error(`fetch() returned undefined`);
		return n;
	}
	memo(e, t = {}) {
		let n = this.#a;
		if (!n) throw Error(`no memoMethod provided to constructor`);
		let { context: r, forceRefresh: i, ...a } = t, o = this.get(e, a);
		if (!i && o !== void 0) return o;
		let s = n(e, o, {
			options: a,
			context: r
		});
		return this.set(e, s, a), s;
	}
	get(e, t = {}) {
		let { allowStale: n = this.allowStale, updateAgeOnGet: r = this.updateAgeOnGet, noDeleteOnStaleGet: i = this.noDeleteOnStaleGet, status: a } = t, o = this.#c.get(e);
		if (o !== void 0) {
			let t = this.#u[o], s = this.#L(t);
			return a && this.#T(a, o), this.#D(o) ? (a && (a.get = `stale`), s ? (a && n && t.__staleWhileFetching !== void 0 && (a.returnedStale = !0), n ? t.__staleWhileFetching : void 0) : (i || this.#B(e, `expire`), a && n && (a.returnedStale = !0), n ? t : void 0)) : (a && (a.get = `hit`), s ? t.__staleWhileFetching : (this.#z(o), r && this.#w(o), t));
		}
		a && (a.get = `miss`);
	}
	#R(e, t) {
		this.#f[t] = e, this.#d[e] = t;
	}
	#z(e) {
		e !== this.#m && (e === this.#p ? this.#p = this.#d[e] : this.#R(this.#f[e], this.#d[e]), this.#R(this.#m, e), this.#m = e);
	}
	delete(e) {
		return this.#B(e, `delete`);
	}
	#B(e, t) {
		let n = !1;
		if (this.#o !== 0) {
			let r = this.#c.get(e);
			if (r !== void 0) {
				if (n = !0, this.#o === 1) this.#V(t);
				else {
					this.#k(r);
					let n = this.#u[r];
					if (this.#L(n) ? n.__abortController.abort(Error(`deleted`)) : (this.#b || this.#S) && (this.#b && this.#n?.(n, e, t), this.#S && this.#g?.push([
						n,
						e,
						t
					])), this.#c.delete(e), this.#l[r] = void 0, this.#u[r] = void 0, r === this.#m) this.#m = this.#f[r];
					else if (r === this.#p) this.#p = this.#d[r];
					else {
						let e = this.#f[r];
						this.#d[e] = this.#d[r];
						let t = this.#d[r];
						this.#f[t] = this.#f[r];
					}
					this.#o--, this.#h.push(r);
				}
			}
		}
		if (this.#S && this.#g?.length) {
			let e = this.#g, t;
			for (; t = e?.shift();) this.#r?.(...t);
		}
		return n;
	}
	clear() {
		return this.#V(`delete`);
	}
	#V(e) {
		for (let t of this.#N({ allowStale: !0 })) {
			let n = this.#u[t];
			if (this.#L(n)) n.__abortController.abort(Error(`deleted`));
			else {
				let r = this.#l[t];
				this.#b && this.#n?.(n, r, e), this.#S && this.#g?.push([
					n,
					r,
					e
				]);
			}
		}
		if (this.#c.clear(), this.#u.fill(void 0), this.#l.fill(void 0), this.#y && this.#v && (this.#y.fill(0), this.#v.fill(0)), this.#_ && this.#_.fill(0), this.#p = 0, this.#m = 0, this.#h.length = 0, this.#s = 0, this.#o = 0, this.#S && this.#g) {
			let e = this.#g, t;
			for (; t = e?.shift();) this.#r?.(...t);
		}
	}
};
const Ri = `vercel-forwarded-host`;
const zi = `vercel-forwarded-scheme`;
const Bi = `vercel-forwarded-port`;
const Vi = `vercel-forwarded-path`;
const Hi = `vercel-sandbox-oidc-token`;
const Ui = new Li({ max: 100 });
function Wi(e, t = Gi) {
	return async function(n) {
		let r = new Headers(n.headers), i = r.get(Ri), a = r.get(zi), o = r.get(Bi), s = r.get(Vi), c = r.get(Hi);
		if (r.delete(Ri), r.delete(zi), r.delete(Bi), r.delete(Vi), r.delete(Hi), !i || !a || !o || !s || !c) return t(n, Error(`Missing required proxy headers`));
		let l;
		try {
			l = new Request(Ki(a, i, o, s), {
				method: n.method,
				body: n.body,
				headers: r,
				duplex: `half`
			});
		} catch {
			return t(new Request(n, { headers: r }), Error(`Invalid proxied request URL`));
		}
		l.headers.set(`host`, i);
		try {
			let t = qi(new URL(n.url), s), r = await Xi(c, t), i = Yi(t.host, r);
			return e(l, i);
		} catch (e) {
			return t(l, e instanceof Error ? e : Error(`Invalid OIDC token`));
		}
	};
}
function Gi() {
	return new Response(`Forbidden`, { status: 403 });
}
function Ki(e, t, n, r) {
	let i = `${e}://${t}:${n}`;
	return r === `/` ? i : `${i}${r}`;
}
function qi(e, t) {
	let n = Ji(new URL(t, e.origin).pathname), r = new URL(e);
	return r.pathname = Ji(r.pathname), n !== `/` && r.pathname.endsWith(n) && (r.pathname = Ji(r.pathname.slice(0, -n.length))), r;
}
function Ji(e) {
	return e.replace(/\/+$/, ``) || `/`;
}
function Yi(e, t) {
	let n = $i(t, `team_id`), r = $i(t, `project_id`), i = $i(t, `sandbox_id`), a = $i(t, `sandbox_name`) ?? i;
	if (!n || !r || !i || !a) throw Error(`Missing required claims in OIDC token`);
	return {
		host: e,
		teamId: n,
		projectId: r,
		sandboxId: i,
		sandboxName: a
	};
}
async function Xi(e, t) {
	let n = $i(Ei(e), `iss`);
	if (!n) throw Error(`Missing OIDC issuer`);
	let r;
	try {
		r = new URL(n);
	} catch {
		throw Error(`Invalid OIDC issuer`);
	}
	if (r.protocol !== `https:` || r.hostname !== `oidc.vercel.com`) throw Error(`Invalid OIDC issuer`);
	let { payload: i } = await di(e, Qi(n), {
		audience: Zi(t),
		algorithms: [`RS256`],
		clockTolerance: 60,
		issuer: n
	});
	return i;
}
function Zi(e) {
	let t = Ji(e.pathname);
	return t === `/` ? e.origin : e.origin + t;
}
function Qi(e) {
	let t = Ui.get(e);
	if (t) return t;
	let n = Ti(new URL(`${e.replace(/\/$/, ``)}/.well-known/jwks`));
	return Ui.set(e, n), n;
}
function $i(e, t) {
	let n = e[t];
	if (typeof n == `string` && n) return n;
}
export { D, En, Ge, Jn, Kn, O, On, V, We, Wi, Xe, Yn, ir, jn, nr };
