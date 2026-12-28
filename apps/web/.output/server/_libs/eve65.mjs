import { c as c$2, d as d$1, p } from "./eve7.mjs";
import { t as t$3 } from "./eve57.mjs";
import { $a, $l, Aa as Aa$1, Ai as Ai$2, An as An$2, At as At$1, Bi as Bi$2, Bn as Bn$2, Bt as Bt$2, Bt$1, Cd, Cn as Cn$2, Ct as Ct$1, Dc, Dn as Dn$2, Dt as Dt$1, Ed, En as En$2, Eo, Et as Et$1, Fd, Fi as Fi$2, Fn as Fn$2, Ft$1, Hn as Hn$2, Hs, Ia as Ia$1, Id, Ii as Ii$2, In as In$2, J as J$2, Ko, Ks, Li as Li$2, Ls, Ma, Md, Mi as Mi$2, Mn as Mn$2, Mt as Mt$1, Nd, Ni as Ni$2, Nl, Nn as Nn$3, Nn$1 as Nn$2, On as On$2, Ot as Ot$1, Pd, Pi as Pi$2, Pn as Pn$2, Q as Q$2, Qa, Ri as Ri$2, Rn as Rn$2, Ro, Rs, Sd, Sn as Sn$2, St, T$1 as T, Td, Tn as Tn$2, Un as Un$2, Ut as Ut$1, Vn as Vn$2, Xa, Ya, Yc, Za, Zc, _e, _n as _n$2, ae, b, ba as ba$1, bt, cd, ci as ci$2, dd, di as di$2, dt, du, e as e$3, eo, fd, fi as fi$2, g, gn as gn$2, gu, hi as hi$2, ho, io, jd, ji as ji$2, jl, jn as jn$2, jo, jt as jt$1, ka as ka$1, ki as ki$2, kn as kn$2, kt as kt$1, li as li$2, lo, lu, mi as mi$2, oe, pe, pi as pi$2, ru, s$1 as s$3, si as si$2, tu, ud, ui as ui$2, vn as vn$2, vu, wd, wn as wn$2, xe, xn as xn$2, xt, yn as yn$2, yu, zi as zi$2, zn as zn$2 } from "./eve58.mjs";
import { E as E$1, O as O$1, a as a$1, b as b$1, i as i$3, n as n$4, x } from "./eve25.mjs";
import { At as At$2, F as F$1, Fn as Fn$3, K as K$1, Mt as Mt$2, R as R$1, Tt as Tt$1, Vn as Vn$3, Wt as Wt$1, Xt as Xt$1, bt as bt$1, et, ft, nt, q as q$2, sn as sn$2, st, tt, ve, wt as wt$1, yt } from "./eve60.mjs";
import { _, g as g$1, h, m, w, y } from "./eve59.mjs";
import { A as A$1, C, D as D$1, E as E$2, F as F$2, G as G$1, H as H$1, M as M$1, N as N$1, O as O$2, P as P$1, R as R$2, T as T$1, W as W$1, _ as _$1, de, j as j$1, le, ne, p as p$1, pe as pe$1, re, se, ue, x as x$1, y as y$1 } from "./eve24.mjs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { inspect, types } from "node:util";
import { createHash } from "node:crypto";
import { Script, createContext, runInContext } from "node:vm";
var Ct = d$1(t$3(), 1);
function wt(e) {
	let t = Tt(e);
	if (Number.isNaN(t.getTime())) throw Error(typeof e == `object` ? `Invalid date: the Date object does not hold a valid time.` : `Invalid duration: ${JSON.stringify(e)} ends past the latest time a Date can represent.`);
	return t;
}
function Tt(e) {
	if (typeof e == `string`) {
		let t = (0, Ct.default)(e);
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
const Et = [
	250,
	1e3,
	3e3,
	6e3
];
function Dt() {
	let e = process.env.WORKFLOW_CHILD_RUN_COMPLETION_HOOK;
	return e === void 0 || e === `` || e !== `0` && e.toLowerCase() !== `false`;
}
function Ot(e) {
	let t = e?.["completionParentRunId"];
	return typeof t == `string` && t !== `` ? t : void 0;
}
async function kt(e, t, n) {
	let r = typeof t == `string` ? t : t.runId, i;
	try {
		if (i = Ot((typeof t == `string` ? await e.runs.get(t, { resolveData: `none` }) : t).executionContext), !i) return;
		let a = st(i), o = {
			runId: r,
			status: n
		};
		for (let t = 0;; t++) try {
			await ve(e, a, o);
			return;
		} catch (e) {
			if (P$1.is(e) || R$2.is(e)) return;
			let n = Et[t];
			if (n === void 0 || !(F$2.is(e) || xt(e))) throw e;
			await new Promise((e) => setTimeout(e, n));
		}
	} catch (e) {
		Xa.error(`Failed to resume the parent workflow's child-run completion hook. A parent waiting on this run notices it finished at its next safety-net check.`, {
			workflowRunId: r,
			parentRunId: i,
			status: n,
			error: e instanceof Error ? e.message : String(e)
		});
	}
}
function At(e) {
	try {
		return inspect(e, {
			depth: 2,
			maxArrayLength: 10,
			maxStringLength: 200,
			breakLength: 1 / 0,
			customInspect: !1,
			getters: !1,
			showProxy: !1
		});
	} catch {
		return typeof e;
	}
}
function jt(e) {
	return types.isNativeError(e) ? e.name : `Error`;
}
function Mt(e) {
	return types.isNativeError(e) ? e.message : String(e);
}
function Nt(e) {
	if (types.isNativeError(e)) {
		let t = Vt(e, `stack`);
		return typeof t == `string` ? t : ``;
	}
	return ``;
}
function Pt(e) {
	if (typeof e != `object` || !e) return String(e);
	let { name: t, message: n, code: r } = e, i = typeof t == `string` && t ? t : `Error`, a = typeof n == `string` && n ? `${i}: ${n}` : i;
	return typeof r == `string` && r && !a.includes(r) ? `${a} (${r})` : a;
}
function Ft(e) {
	let t = [], n = /* @__PURE__ */ new Set();
	try {
		for (let r = It(e); r != null && t.length <= 4; r = It(r)) {
			if (typeof r != `object`) {
				t.push(String(r));
				break;
			}
			if (n.has(r)) break;
			n.add(r), t.push(Pt(r), ...Lt(r));
		}
	} catch {
		t.push(`[unavailable cause]`);
	}
	return t.length > 4 ? [...t.slice(0, 4), `…`].join(`
`) : t.join(`
`);
}
function It(e) {
	return typeof e == `object` && e ? e.cause : void 0;
}
function Lt(e) {
	let t = e.errors;
	return Array.isArray(t) ? t.slice(0, 4).map(Pt) : [];
}
function Rt(e) {
	return typeof e == `object` && !!e && `name` in e && e.name === `AbortError` && `message` in e && typeof e.message == `string` && (!(`stack` in e) || e.stack === void 0 || typeof e.stack == `string`);
}
function zt(e) {
	if (!Rt(e) || W$1.is(e)) return e;
	let t = new W$1(`Aborted: ${e.message}`);
	return e.stack && (t.stack = e.stack), t;
}
function Bt() {
	return s$3(`WORKFLOW_THROWN_THENABLE_TIMEOUT_MS`, 1e4, {
		integer: !0,
		min: 1,
		max: 2147483647
	});
}
function Vt(e, t) {
	try {
		return e[t];
	} catch {
		return;
	}
}
function Ht(e) {
	if ((typeof e != `object` || !e) && typeof e != `function`) return;
	let t = Vt(e, `then`);
	return typeof t == `function` ? t : void 0;
}
function Ut(e, t) {
	return new Promise((n) => {
		try {
			t.call(e, (e) => n({ value: e }), (e) => n({ value: e }));
		} catch (e) {
			n({ value: e });
		}
	});
}
function Wt(e) {
	if (types.isNativeError(e)) {
		let t = Vt(e, `name`), n = Vt(e, `message`);
		return {
			name: typeof t == `string` ? t : `Error`,
			message: typeof n == `string` ? n : At(n),
			stack: Nt(e)
		};
	}
	return {
		name: `Error`,
		message: typeof e == `string` ? e : At(e),
		stack: ``
	};
}
function Gt(e) {
	try {
		let t = Vt(e, `errors`);
		return Array.isArray(t) ? [...t] : [];
	} catch {
		return [];
	}
}
function Kt(e) {
	return e === null || [
		`string`,
		`number`,
		`boolean`,
		`undefined`
	].includes(typeof e);
}
function qt(e, t, n = [], r = /* @__PURE__ */ new Map()) {
	let i = typeof e == `object` && !!e && n.length < 4 && !n.includes(e), a = !i && t.name === `AggregateError` ? `Error` : t.name, o = Object.assign(Error(t.message), {
		name: a,
		stack: t.stack
	});
	if (!i) return o;
	n.push(e);
	let s = (e) => Kt(e) ? e : r.get(e) ?? qt(e, Wt(e), n, r), c = Vt(e, `cause`);
	return c !== void 0 && Object.assign(o, { cause: s(c) }), a === `AggregateError` && Object.assign(o, { errors: Gt(e).map(s) }), n.pop(), r.set(e, o), o;
}
async function Jt(e, t, n, r) {
	try {
		return await n(e);
	} catch (i) {
		let a;
		try {
			a = await n(qt(e, t));
		} catch {
			throw i;
		}
		return r(i), a;
	}
}
function Yt(e) {
	let t = {
		name: `Error`,
		message: `Promise rejection: ${e}`,
		stack: ``
	};
	return {
		...t,
		unwrapped: qt(void 0, t)
	};
}
function Xt(e) {
	types.isPromise(e) && Promise.prototype.then.call(e, void 0, () => {});
}
async function Zt(e) {
	let t = Ht(e);
	if (!t) return Wt(e);
	let n = Bt(), r, i = new Promise((e) => {
		r = setTimeout(() => e(void 0), n);
	});
	try {
		let r = e;
		for (let e = 0; t && e < 8; e++) {
			let e = await Promise.race([Ut(r, t), i]);
			if (!e) return Yt(`thrown thenable did not settle within ${n}ms`);
			r = e.value, t = Ht(r);
		}
		if (t) return Yt(`thrown thenable kept resolving to another thenable after 8 steps`);
		let a = Wt(r);
		return {
			...a,
			message: `Promise rejection: ${a.message}`,
			unwrapped: r
		};
	} finally {
		clearTimeout(r);
	}
}
const Qt$1 = Symbol.for(`@workflow/core//lifecycleHooks`);
function $t$1() {
	return Object.hasOwn(globalThis, Qt$1) || Object.defineProperty(globalThis, Qt$1, {
		value: [],
		writable: !1,
		enumerable: !1,
		configurable: !1
	}), globalThis[Qt$1];
}
function en$1(e, t, n, r, i) {
	let a, o = (r, i) => {
		let o = (e, t) => {
			try {
				return e();
			} catch {
				return t;
			}
		}, s = o(() => jt(i), `Error`), c = o(() => Mt(i), `[unavailable error message]`), l = o(() => Nt(i), ``);
		try {
			a?.addEvent(`workflow.lifecycle.failure`, {
				phase: r,
				"exception.type": s,
				"exception.message": c,
				"exception.stacktrace": l
			});
		} catch {}
		try {
			Xa.error(`Workflow lifecycle ${n} ${r}`, {
				workflowRunId: e,
				workflowName: t,
				errorName: s,
				errorMessage: c,
				errorStack: l
			});
		} catch {}
	};
	try {
		let s = $t$1().slice().filter((e) => {
			try {
				return !!e[n];
			} catch (e) {
				return o(`handler property access threw`, e), !1;
			}
		});
		if (s.length === 0) return;
		K$1(ka$1(`workflow.lifecycle.${n}`, { attributes: {
			...vn$2(e),
			...gn$2(t)
		} }, async (e) => {
			a = e;
			let t = [];
			try {
				let e = await r(t, (e) => o(`error hydration failed`, e));
				for (let t of s) try {
					await i(t, e);
				} catch (e) {
					o(`handler threw`, e);
				}
			} finally {
				let e = 0;
				for (; e < t.length;) {
					let n = t.slice(e);
					e = t.length;
					let r = await Promise.allSettled(n);
					for (let e of r) e.status === `rejected` && o(`stream operation failed`, e.reason);
				}
			}
		}), (e) => o(`dispatch failed`, e));
	} catch (e) {
		o(`dispatch failed`, e);
	}
}
function tn$1(e, t) {
	en$1(e, t, `onRunCompleted`, async () => ({
		run: new za(e),
		workflowName: t
	}), (e, t) => e.onRunCompleted?.(t));
}
async function nn$1(e, t, n, r, i) {
	try {
		return await Fd(e, t, n, r, globalThis, void 0, {
			lazyStreams: !0,
			liveAbortSignals: !1
		});
	} catch (e) {
		return i(e), Error(`Failed to hydrate workflow run error`);
	}
}
function rn$1(e, t, n, r, i) {
	en$1(e, t, `onRunFailed`, async (a, o) => ({
		run: new za(e),
		workflowName: t,
		error: new E$2(e, await nn$1(n, e, r, a, o), { errorCode: i })
	}), (e, t) => e.onRunFailed?.(t));
}
const an$1 = (e) => typeof e == `string` ? e : e.runId;
async function on$1(e, t, n) {
	tn$1(an$1(t), n), await kt(e, t, `completed`);
}
async function sn$1(e, t, n, r, i, a) {
	rn$1(an$1(t), n, r, i, a), await kt(e, t, `failed`);
}
async function cn$1(e, t) {
	await kt(e, t, `cancelled`);
}
var ln$1 = [
	509,
	0,
	227,
	0,
	150,
	4,
	294,
	9,
	1368,
	2,
	2,
	1,
	6,
	3,
	41,
	2,
	5,
	0,
	166,
	1,
	574,
	3,
	9,
	9,
	7,
	9,
	32,
	4,
	318,
	1,
	31,
	4,
	33,
	15,
	71,
	10,
	50,
	3,
	123,
	2,
	54,
	14,
	32,
	10,
	3,
	1,
	11,
	3,
	46,
	10,
	8,
	0,
	46,
	9,
	7,
	2,
	37,
	13,
	2,
	9,
	6,
	1,
	45,
	0,
	13,
	2,
	49,
	13,
	9,
	3,
	2,
	11,
	83,
	11,
	7,
	0,
	3,
	0,
	158,
	11,
	6,
	9,
	7,
	3,
	56,
	1,
	2,
	6,
	3,
	1,
	3,
	2,
	10,
	0,
	11,
	1,
	3,
	6,
	4,
	4,
	68,
	8,
	2,
	0,
	3,
	0,
	2,
	3,
	2,
	4,
	2,
	0,
	15,
	1,
	83,
	17,
	10,
	9,
	5,
	0,
	82,
	19,
	13,
	9,
	214,
	6,
	3,
	8,
	28,
	1,
	83,
	16,
	16,
	9,
	82,
	12,
	9,
	9,
	7,
	19,
	58,
	14,
	5,
	9,
	243,
	14,
	166,
	9,
	71,
	5,
	2,
	1,
	3,
	3,
	2,
	0,
	2,
	1,
	13,
	9,
	120,
	6,
	3,
	6,
	4,
	0,
	29,
	9,
	41,
	6,
	2,
	3,
	9,
	0,
	10,
	10,
	47,
	15,
	199,
	7,
	137,
	9,
	54,
	7,
	2,
	7,
	17,
	9,
	57,
	21,
	2,
	13,
	123,
	5,
	4,
	0,
	2,
	1,
	2,
	6,
	2,
	0,
	9,
	9,
	49,
	4,
	2,
	1,
	2,
	4,
	9,
	9,
	55,
	9,
	7,
	0,
	259,
	3,
	10,
	1,
	2,
	0,
	49,
	6,
	4,
	4,
	14,
	10,
	5350,
	0,
	7,
	14,
	11465,
	27,
	2343,
	9,
	87,
	9,
	39,
	4,
	60,
	6,
	26,
	9,
	535,
	9,
	470,
	0,
	2,
	54,
	8,
	3,
	82,
	0,
	12,
	1,
	19628,
	1,
	4178,
	9,
	519,
	45,
	3,
	22,
	481,
	1,
	61,
	4,
	4,
	5,
	9,
	7,
	3,
	6,
	31,
	3,
	149,
	2,
	12,
	2,
	9,
	1,
	3,
	0,
	33,
	1,
	1357,
	49,
	513,
	54,
	5,
	49,
	9,
	0,
	15,
	0,
	23,
	4,
	2,
	14,
	1361,
	6,
	2,
	16,
	3,
	6,
	2,
	1,
	2,
	4,
	101,
	0,
	161,
	6,
	10,
	9,
	357,
	0,
	62,
	13,
	499,
	13,
	245,
	1,
	2,
	9,
	233,
	0,
	3,
	0,
	8,
	1,
	6,
	0,
	475,
	6,
	110,
	6,
	6,
	9,
	4759,
	9,
	787719,
	239
];
var un$1 = [
	0,
	11,
	2,
	25,
	2,
	18,
	2,
	1,
	2,
	14,
	3,
	13,
	35,
	122,
	70,
	52,
	268,
	28,
	4,
	48,
	48,
	31,
	14,
	29,
	6,
	37,
	11,
	29,
	3,
	35,
	5,
	7,
	2,
	4,
	43,
	157,
	19,
	35,
	5,
	35,
	5,
	39,
	9,
	51,
	13,
	10,
	2,
	14,
	2,
	6,
	2,
	1,
	2,
	10,
	2,
	14,
	2,
	6,
	2,
	1,
	4,
	51,
	13,
	310,
	10,
	21,
	11,
	7,
	25,
	5,
	2,
	41,
	2,
	13,
	65,
	5,
	3,
	0,
	2,
	43,
	2,
	1,
	4,
	0,
	3,
	22,
	11,
	22,
	10,
	30,
	66,
	18,
	2,
	1,
	11,
	21,
	11,
	25,
	7,
	25,
	39,
	55,
	7,
	1,
	65,
	0,
	16,
	3,
	2,
	2,
	2,
	28,
	43,
	28,
	4,
	28,
	36,
	7,
	2,
	27,
	28,
	53,
	11,
	21,
	11,
	18,
	14,
	17,
	111,
	72,
	56,
	50,
	14,
	50,
	14,
	35,
	39,
	27,
	10,
	22,
	251,
	41,
	7,
	1,
	17,
	5,
	18,
	21,
	18,
	28,
	11,
	0,
	9,
	21,
	43,
	17,
	47,
	20,
	28,
	22,
	13,
	52,
	58,
	1,
	3,
	0,
	14,
	44,
	33,
	24,
	27,
	35,
	30,
	0,
	3,
	0,
	9,
	34,
	4,
	0,
	13,
	47,
	15,
	3,
	22,
	0,
	2,
	0,
	36,
	17,
	2,
	24,
	20,
	1,
	64,
	6,
	2,
	0,
	2,
	3,
	2,
	14,
	2,
	9,
	8,
	46,
	39,
	7,
	3,
	1,
	3,
	21,
	2,
	6,
	2,
	1,
	2,
	4,
	4,
	0,
	19,
	0,
	13,
	4,
	31,
	9,
	2,
	0,
	3,
	0,
	2,
	37,
	2,
	0,
	26,
	0,
	2,
	0,
	45,
	52,
	19,
	3,
	21,
	2,
	31,
	47,
	21,
	1,
	2,
	0,
	185,
	46,
	42,
	3,
	37,
	47,
	21,
	0,
	60,
	42,
	14,
	0,
	72,
	26,
	38,
	6,
	186,
	43,
	117,
	63,
	32,
	7,
	3,
	0,
	3,
	7,
	2,
	1,
	2,
	23,
	16,
	0,
	2,
	0,
	95,
	7,
	3,
	38,
	17,
	0,
	2,
	0,
	29,
	0,
	11,
	39,
	8,
	0,
	22,
	0,
	12,
	45,
	20,
	0,
	19,
	72,
	18,
	0,
	182,
	32,
	32,
	8,
	2,
	36,
	18,
	0,
	50,
	29,
	113,
	6,
	2,
	1,
	2,
	37,
	22,
	0,
	26,
	5,
	2,
	1,
	2,
	31,
	15,
	0,
	24,
	43,
	22,
	0,
	239,
	18,
	16,
	0,
	2,
	12,
	2,
	33,
	125,
	0,
	80,
	921,
	103,
	111,
	6,
	206,
	13,
	310,
	2314,
	96,
	16,
	1071,
	18,
	5,
	26,
	3994,
	6,
	582,
	6842,
	29,
	1763,
	568,
	8,
	30,
	18,
	78,
	18,
	29,
	19,
	47,
	17,
	3,
	32,
	20,
	6,
	18,
	433,
	44,
	212,
	63,
	33,
	24,
	3,
	24,
	45,
	74,
	6,
	0,
	67,
	12,
	65,
	1,
	2,
	0,
	15,
	4,
	10,
	7386,
	37,
	33,
	96,
	114,
	14,
	913,
	15,
	50,
	7710,
	3,
	2,
	6,
	2,
	1,
	2,
	296,
	10,
	0,
	30,
	2,
	3,
	0,
	15,
	4,
	8,
	395,
	2309,
	106,
	6,
	12,
	4,
	8,
	8,
	9,
	5991,
	84,
	2,
	70,
	2,
	1,
	3,
	0,
	3,
	1,
	3,
	3,
	2,
	11,
	2,
	0,
	2,
	6,
	2,
	64,
	2,
	3,
	3,
	7,
	2,
	6,
	2,
	27,
	2,
	3,
	2,
	4,
	2,
	0,
	4,
	6,
	2,
	340,
	2,
	24,
	2,
	24,
	2,
	30,
	2,
	24,
	2,
	30,
	2,
	24,
	2,
	30,
	2,
	24,
	2,
	30,
	2,
	24,
	2,
	7,
	1845,
	129,
	15,
	6,
	55,
	50,
	49,
	61,
	147,
	44,
	11,
	6,
	17,
	0,
	322,
	29,
	19,
	43,
	485,
	27,
	229,
	29,
	3,
	0,
	208,
	30,
	2,
	2,
	2,
	1,
	2,
	6,
	3,
	4,
	10,
	1,
	225,
	6,
	2,
	3,
	2,
	1,
	2,
	14,
	2,
	196,
	60,
	67,
	8,
	0,
	1205,
	3,
	2,
	26,
	2,
	1,
	2,
	0,
	3,
	0,
	2,
	9,
	2,
	3,
	2,
	0,
	2,
	0,
	7,
	0,
	5,
	0,
	2,
	0,
	2,
	0,
	2,
	2,
	2,
	1,
	2,
	0,
	3,
	0,
	2,
	0,
	2,
	0,
	2,
	0,
	2,
	0,
	2,
	1,
	2,
	0,
	3,
	3,
	2,
	6,
	2,
	3,
	2,
	3,
	2,
	0,
	2,
	9,
	2,
	16,
	6,
	2,
	2,
	4,
	2,
	16,
	4421,
	42719,
	33,
	4382,
	2,
	5773,
	3,
	7472,
	16,
	621,
	2467,
	541,
	1507,
	4938,
	6,
	8489,
	39815,
	11327
];
var dn$1 = `‌‍·̀-ͯ·҃-֑҇-ׇֽֿׁׂׅׄ-׉ؐ-ًؚ-٩ٰۖ-ۜ۟-۪ۤۧۨ-ۭ۰-۹ܑܰ-݊ަ-ް߀-߉߫-߽߳ࠖ-࠙ࠛ-ࠣࠥ-ࠧࠩ-࡙࠭-࡛ࢗ-࢟࣊-ࣣ࣡-ःऺ-़ा-ॏ॑-ॗॢॣ०-९ঁ-ঃ়া-ৄেৈো-্ৗৢৣ০-৯৾ਁ-ਃ਼ਾ-ੂੇੈੋ-੍ੑ੦-ੱੵઁ-ઃ઼ા-ૅે-ૉો-્ૢૣ૦-૯ૺ-૿ଁ-ଃ଼ା-ୄେୈୋ-୍୓-ୗୢୣ୦-୯ஂா-ூெ-ைொ-்ௗ௦-௯ఀ-ఄ఼ా-ౄె-ైొ-్ౕౖౢౣ౦-౯ಁ-ಃ಼ಾ-ೄೆ-ೈೊ-್ೕೖೢೣ೦-೯ೳഀ-ഃ഻഼ാ-ൄെ-ൈൊ-്ൗൢൣ൦-൯ඁ-ඃ්ා-ුූෘ-ෟ෦-෯ෲෳัิ-ฺ็-๎๐-๙ັິ-ຼ່-໎໐-໙༘༙༠-༩༹༵༷༾༿ཱ-྄྆྇ྍ-ྗྙ-ྼ࿆ါ-ှ၀-၉ၖ-ၙၞ-ၠၢ-ၤၧ-ၭၱ-ၴႂ-ႍႏ-ႝ፝-፟፩-፱ᜒ-᜕ᜲ-᜴ᝒᝓᝲᝳ឴-៓៝០-៩᠋-᠍᠏-᠙ᢩᤠ-ᤫᤰ-᤻᥆-᥏᧐-᧚ᨗ-ᨛᩕ-ᩞ᩠-᩿᩼-᪉᪐-᪙᪰-᪽ᪿ-᫰ᬀ-ᬄ᬴-᭄᭐-᭙᭫-᭳ᮀ-ᮂᮡ-ᮭ᮰-᮹᯦-᯳ᰤ-᰷᱀-᱉᱐-᱙᳐-᳔᳒-᳨᳭᳴᳷-᳹᷀-᷿‌‍‿⁀⁔⃐-⃥⃜⃡-⃰⳯-⵿⳱ⷠ-〪ⷿ-゙゚〯・꘠-꘩꙯ꙴ-꙽ꚞꚟ꛰꛱ꠂ꠆ꠋꠣ-ꠧ꠬ꢀꢁꢴ-ꣅ꣐-꣙꣠-꣱ꣿ-꤉ꤦ-꤭ꥇ-꥓ꦀ-ꦃ꦳-꧀꧐-꧙ꧥ꧰-꧹ꨩ-ꨶꩃꩌꩍ꩐-꩙ꩻ-ꩽꪰꪲ-ꪴꪷꪸꪾ꪿꫁ꫫ-ꫯꫵ꫶ꯣ-ꯪ꯬꯭꯰-꯹ﬞ︀-️︠-︯︳︴﹍-﹏０-９＿･`;
var fn$1 = `ªµºÀ-ÖØ-öø-ˁˆ-ˑˠ-ˤˬˮͰ-ʹͶͷͺ-ͽͿΆΈ-ΊΌΎ-ΡΣ-ϵϷ-ҁҊ-ԯԱ-Ֆ՘ՙՠ-ֈ֋֌א-תׯ-ײؠ-يٮٯٱ-ۓەۥۦۮۯۺ-ۼۿܐܒ-ܯݍ-ޥޱߊ-ߪߴߵߺࠀ-ࠕࠚࠤࠨࡀ-ࡘࡠ-ࡪࡰ-ࢇࢉ-࢏ࢠ-ࣉऄ-हऽॐक़-ॡॱ-ঀঅ-ঌএঐও-নপ-রলশ-হঽৎড়ঢ়য়-ৡৰৱৼਅ-ਊਏਐਓ-ਨਪ-ਰਲਲ਼ਵਸ਼ਸਹਖ਼-ੜਫ਼ੲ-ੴઅ-ઍએ-ઑઓ-નપ-રલળવ-હઽૐૠૡૹଅ-ଌଏଐଓ-ନପ-ରଲଳଵ-ହଽଡ଼ଢ଼ୟ-ୡୱஃஅ-ஊஎ-ஐஒ-கஙசஜஞடணதந-பம-ஹௐఅ-ఌఎ-ఐఒ-నప-హఽౘ-ౚ౜ౝౠౡಀಅ-ಌಎ-ಐಒ-ನಪ-ಳವ-ಹಽ೜-ೞೠೡೱೲഄ-ഌഎ-ഐഒ-ഺഽൎൔ-ൖൟ-ൡൺ-ൿඅ-ඖක-නඳ-රලව-ෆก-ะาำเ-ๆກຂຄຆ-ຊຌ-ຣລວ-ະາຳຽເ-ໄໆໜ-ໟༀཀ-ཇཉ-ཬྈ-ྌက-ဪဿၐ-ၕၚ-ၝၡၥၦၮ-ၰၵ-ႁႎႠ-ჅჇჍა-ჺჼ-ቈቊ-ቍቐ-ቖቘቚ-ቝበ-ኈኊ-ኍነ-ኰኲ-ኵኸ-ኾዀዂ-ዅወ-ዖዘ-ጐጒ-ጕጘ-ፚᎀ-ᎏᎠ-Ᏽᏸ-ᏽᐁ-ᙬᙯ-ᙿᚁ-ᚚᚠ-ᛪᛮ-ᛸᜀ-ᜑᜟ-ᜱᝀ-ᝑᝠ-ᝬᝮ-ᝰក-ឳៗៜᠠ-ᡸᢀ-ᢨᢪᢰ-ᣵᤀ-ᤞᥐ-ᥭᥰ-ᥴᦀ-ᦫᦰ-ᧉᨀ-ᨖᨠ-ᩔᪧᬅ-ᬳᭅ-ᭌᮃ-ᮠᮮᮯᮺ-ᯥᰀ-ᰣᱍ-ᱏᱚ-ᱽᲀ-ᲊᲐ-ᲺᲽ-Ჿᳩ-ᳬᳮ-ᳳᳵᳶᳺᴀ-ᶿḀ-ἕἘ-Ἕἠ-ὅὈ-Ὅὐ-ὗὙὛὝὟ-ώᾀ-ᾴᾶ-ᾼιῂ-ῄῆ-ῌῐ-ΐῖ-Ίῠ-Ῥῲ-ῴῶ-ῼⁱⁿ₏-₟ℂℇℊ-ℓℕ℘-ℝℤΩℨK-ℹℼ-ℿⅅ-ⅉⅎⅠ-ↈⰀ-ⳤⳫ-ⳮⳲⳳⴀ-ⴥⴧⴭⴰ-ⵧⵯⶀ-ⶖⶠ-ⶦⶨ-ⶮⶰ-ⶶⶸ-ⶾⷀ-ⷆⷈ-ⷎⷐ-ⷖⷘ-ⷞ々-〇〡-〩〱-〵〸-〼ぁ-ゖ゛-ゟァ-ヺー-ヿㄅ-ㄯㄱ-ㆎㆠ-ㆿㇰ-ㇿ㐀-䶿一-ꒌꓐ-ꓽꔀ-ꘌꘐ-ꘟꘪꘫꙀ-ꙮꙿ-ꚝꚠ-ꛯꜗ-ꜟꜢ-ꞈꞋ-꟝꟢꟱-ꠁꠃ-ꠅꠇ-ꠊꠌ-ꠢꡀ-ꡳꢂ-ꢳꣲ-ꣷꣻꣽꣾꤊ-ꤥꤰ-ꥆꥠ-ꥼꦄ-ꦲꧏꧠ-ꧤꧦ-ꧯꧺ-ꧾꨀ-ꨨꩀ-ꩂꩄ-ꩋꩠ-ꩶꩺꩾ-ꪯꪱꪵꪶꪹ-ꪽꫀꫂꫛ-ꫝꫠ-ꫪꫲ-ꫴꬁ-ꬆꬉ-ꬎꬑ-ꬖꬠ-ꬦꬨ-ꬮꬰ-ꭚꭜ-ꭩ꭬꭭ꭰ-ꯢ가-힣ힰ-ퟆퟋ-ퟻ豈-舘並-龎ﬀ-ﬆﬓ-ﬗיִײַ-ﬨשׁ-זּטּ-לּמּנּסּףּפּצּ-ﮱﯓ-ﴽﵐ-ﶏﶒ-ﷇﷰ-ﷻﹰ-ﹴﹶ-ﻼＡ-Ｚａ-ｚｦ-ﾾￂ-ￇￊ-ￏￒ-ￗￚ-ￜ`;
var pn$1 = {
	3: `abstract boolean byte char class double enum export extends final float goto implements import int interface long native package private protected public short static super synchronized throws transient volatile`,
	5: `class enum extends super const export import`,
	6: `enum`,
	strict: `implements interface let package private protected public static yield`,
	strictBind: `eval arguments`
};
var mn$1 = `break case catch continue debugger default do else finally for function if return switch throw try var while with null true false instanceof typeof void delete new in this`;
var hn$1 = {
	5: mn$1,
	"5module": mn$1 + ` export import`,
	6: mn$1 + ` const class extends export import super`
};
var gn$1 = /^in(stanceof)?$/;
var _n$1 = RegExp(`[` + fn$1 + `]`);
var vn$1 = RegExp(`[` + fn$1 + dn$1 + `]`);
function yn$1(e, t) {
	for (var n = 65536, r = 0; r < t.length; r += 2) {
		if (n += t[r], n > e) return !1;
		if (n += t[r + 1], n >= e) return !0;
	}
	return !1;
}
function E(e, t) {
	return e < 65 ? e === 36 : e < 91 ? !0 : e < 97 ? e === 95 : e < 123 ? !0 : e <= 65535 ? e >= 170 && _n$1.test(String.fromCharCode(e)) : t !== !1 && yn$1(e, un$1);
}
function D(e, t) {
	return e < 48 ? e === 36 : e < 58 ? !0 : e < 65 ? !1 : e < 91 ? !0 : e < 97 ? e === 95 : e < 123 ? !0 : e <= 65535 ? e >= 170 && vn$1.test(String.fromCharCode(e)) : t === !1 ? !1 : yn$1(e, un$1) || yn$1(e, ln$1);
}
var O = function(e, t) {
	t === void 0 && (t = {}), this.label = e, this.keyword = t.keyword, this.beforeExpr = !!t.beforeExpr, this.startsExpr = !!t.startsExpr, this.isLoop = !!t.isLoop, this.isAssign = !!t.isAssign, this.prefix = !!t.prefix, this.postfix = !!t.postfix, this.binop = t.binop || null, this.updateContext = null;
};
function k(e, t) {
	return new O(e, {
		beforeExpr: !0,
		binop: t
	});
}
var A = { beforeExpr: !0 };
var j = { startsExpr: !0 };
var bn$1 = {};
function M(e, t) {
	return t === void 0 && (t = {}), t.keyword = e, bn$1[e] = new O(e, t);
}
var N = {
	num: new O(`num`, j),
	regexp: new O(`regexp`, j),
	string: new O(`string`, j),
	name: new O(`name`, j),
	privateId: new O(`privateId`, j),
	eof: new O(`eof`),
	bracketL: new O(`[`, {
		beforeExpr: !0,
		startsExpr: !0
	}),
	bracketR: new O(`]`),
	braceL: new O(`{`, {
		beforeExpr: !0,
		startsExpr: !0
	}),
	braceR: new O(`}`),
	parenL: new O(`(`, {
		beforeExpr: !0,
		startsExpr: !0
	}),
	parenR: new O(`)`),
	comma: new O(`,`, A),
	semi: new O(`;`, A),
	colon: new O(`:`, A),
	dot: new O(`.`),
	question: new O(`?`, A),
	questionDot: new O(`?.`),
	arrow: new O(`=>`, A),
	template: new O(`template`),
	invalidTemplate: new O(`invalidTemplate`),
	ellipsis: new O(`...`, A),
	backQuote: new O("`", j),
	dollarBraceL: new O("${", {
		beforeExpr: !0,
		startsExpr: !0
	}),
	eq: new O(`=`, {
		beforeExpr: !0,
		isAssign: !0
	}),
	assign: new O(`_=`, {
		beforeExpr: !0,
		isAssign: !0
	}),
	incDec: new O(`++/--`, {
		prefix: !0,
		postfix: !0,
		startsExpr: !0
	}),
	prefix: new O(`!/~`, {
		beforeExpr: !0,
		prefix: !0,
		startsExpr: !0
	}),
	logicalOR: k(`||`, 1),
	logicalAND: k(`&&`, 2),
	bitwiseOR: k(`|`, 3),
	bitwiseXOR: k(`^`, 4),
	bitwiseAND: k(`&`, 5),
	equality: k(`==/!=/===/!==`, 6),
	relational: k(`</>/<=/>=`, 7),
	bitShift: k(`<</>>/>>>`, 8),
	plusMin: new O(`+/-`, {
		beforeExpr: !0,
		binop: 9,
		prefix: !0,
		startsExpr: !0
	}),
	modulo: k(`%`, 10),
	star: k(`*`, 10),
	slash: k(`/`, 10),
	starstar: new O(`**`, { beforeExpr: !0 }),
	coalesce: k(`??`, 1),
	_break: M(`break`),
	_case: M(`case`, A),
	_catch: M(`catch`),
	_continue: M(`continue`),
	_debugger: M(`debugger`),
	_default: M(`default`, A),
	_do: M(`do`, {
		isLoop: !0,
		beforeExpr: !0
	}),
	_else: M(`else`, A),
	_finally: M(`finally`),
	_for: M(`for`, { isLoop: !0 }),
	_function: M(`function`, j),
	_if: M(`if`),
	_return: M(`return`, A),
	_switch: M(`switch`),
	_throw: M(`throw`, A),
	_try: M(`try`),
	_var: M(`var`),
	_const: M(`const`),
	_while: M(`while`, { isLoop: !0 }),
	_with: M(`with`),
	_new: M(`new`, {
		beforeExpr: !0,
		startsExpr: !0
	}),
	_this: M(`this`, j),
	_super: M(`super`, j),
	_class: M(`class`, j),
	_extends: M(`extends`, A),
	_export: M(`export`),
	_import: M(`import`, j),
	_null: M(`null`, j),
	_true: M(`true`, j),
	_false: M(`false`, j),
	_in: M(`in`, {
		beforeExpr: !0,
		binop: 7
	}),
	_instanceof: M(`instanceof`, {
		beforeExpr: !0,
		binop: 7
	}),
	_typeof: M(`typeof`, {
		beforeExpr: !0,
		prefix: !0,
		startsExpr: !0
	}),
	_void: M(`void`, {
		beforeExpr: !0,
		prefix: !0,
		startsExpr: !0
	}),
	_delete: M(`delete`, {
		beforeExpr: !0,
		prefix: !0,
		startsExpr: !0
	})
};
var P = /\r\n?|\n|\u2028|\u2029/;
var xn$1 = new RegExp(P.source, `g`);
function Sn$1(e) {
	return e === 10 || e === 13 || e === 8232 || e === 8233;
}
function Cn$1(e, t, n) {
	n === void 0 && (n = e.length);
	for (var r = t; r < n; r++) {
		var i = e.charCodeAt(r);
		if (Sn$1(i)) return r < n - 1 && i === 13 && e.charCodeAt(r + 1) === 10 ? r + 2 : r + 1;
	}
	return -1;
}
var wn$1 = /[\u1680\u2000-\u200a\u202f\u205f\u3000\ufeff]/;
var F = /(?:\s|\/\/.*|\/\*[^]*?\*\/)*/g;
var Tn$1 = Object.prototype;
var En$1 = Tn$1.hasOwnProperty;
var Dn$1 = Tn$1.toString;
var On$1 = Object.hasOwn || (function(e, t) {
	return En$1.call(e, t);
});
var kn$1 = Array.isArray || (function(e) {
	return Dn$1.call(e) === `[object Array]`;
});
var An$1 = Object.create(null);
function jn$1(e) {
	return An$1[e] || (An$1[e] = RegExp(`^(?:` + e.replace(/ /g, `|`) + `)$`));
}
function I(e) {
	return e <= 65535 ? String.fromCharCode(e) : (e -= 65536, String.fromCharCode((e >> 10) + 55296, (e & 1023) + 56320));
}
var Mn$1 = /(?:[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF])/;
var Nn$1 = function(e, t) {
	this.line = e, this.column = t;
};
Nn$1.prototype.offset = function(e) {
	return new Nn$1(this.line, this.column + e);
};
var Pn$1 = function(e, t, n) {
	this.start = t, this.end = n, e.sourceFile !== null && (this.source = e.sourceFile);
};
function Fn$1(e, t) {
	for (var n = 1, r = 0;;) {
		var i = Cn$1(e, r, t);
		if (i < 0) return new Nn$1(n, t - r);
		++n, r = i;
	}
}
var In$1 = {
	ecmaVersion: null,
	sourceType: `script`,
	strict: !1,
	onInsertedSemicolon: null,
	onTrailingComma: null,
	allowReserved: null,
	allowReturnOutsideFunction: !1,
	allowImportExportEverywhere: !1,
	allowAwaitOutsideFunction: null,
	allowSuperOutsideMethod: null,
	allowHashBang: !1,
	checkPrivateFields: !0,
	locations: !1,
	startLocation: null,
	onToken: null,
	onComment: null,
	ranges: !1,
	program: null,
	sourceFile: null,
	directSourceFile: null,
	preserveParens: !1
};
var Ln$1 = !1;
function Rn$1(e) {
	var t = {};
	for (var n in In$1) t[n] = e && On$1(e, n) ? e[n] : In$1[n];
	if (t.ecmaVersion === `latest` ? t.ecmaVersion = 1e8 : t.ecmaVersion == null ? (!Ln$1 && typeof console == `object` && console.warn && (Ln$1 = !0, console.warn(`Since Acorn 8.0.0, options.ecmaVersion is required.
Defaulting to 2020, but this will stop working in the future.`)), t.ecmaVersion = 11) : t.ecmaVersion >= 2015 && (t.ecmaVersion -= 2009), t.allowReserved ??= t.ecmaVersion < 5, e && e.allowHashBang != null || (t.allowHashBang = t.ecmaVersion >= 14), kn$1(t.onToken)) {
		var r = t.onToken;
		t.onToken = function(e) {
			return r.push(e);
		};
	}
	if (kn$1(t.onComment) && (t.onComment = zn$1(t, t.onComment)), t.sourceType === `commonjs` && t.allowAwaitOutsideFunction) throw Error(`Cannot use allowAwaitOutsideFunction with sourceType: commonjs`);
	return t;
}
function zn$1(e, t) {
	return function(n, r, i, a, o, s) {
		var c = {
			type: n ? `Block` : `Line`,
			value: r,
			start: i,
			end: a
		};
		e.locations && (c.loc = new Pn$1(this, o, s)), e.ranges && (c.range = [i, a]), t.push(c);
	};
}
var Bn$1 = 1;
var Vn$1 = 2;
var Hn$1 = 4;
var Un$1 = 8;
var Wn$1 = 16;
var Gn$1 = 32;
var Kn$1 = 64;
var qn$1 = 128;
var Jn$1 = 256;
var Yn$1 = 512;
var Xn$1 = 1024;
var Zn$1 = Bn$1 | Vn$1 | Jn$1;
function Qn$1(e, t) {
	return Vn$1 | (e ? Hn$1 : 0) | (t ? Un$1 : 0);
}
var $n$1 = 0;
var er$1 = 1;
var L = 2;
var tr$1 = 3;
var nr$1 = 4;
var rr$1 = 5;
var R = function(e, t, n) {
	this.options = e = Rn$1(e), this.sourceFile = e.sourceFile, this.keywords = jn$1(hn$1[e.ecmaVersion >= 6 ? 6 : e.sourceType === `module` ? `5module` : 5]);
	var r = ``;
	e.allowReserved !== !0 && (r = pn$1[e.ecmaVersion >= 6 ? 6 : e.ecmaVersion === 5 ? 5 : 3], e.sourceType === `module` && (r += ` await`)), this.reservedWords = jn$1(r);
	var i = (r ? r + ` ` : ``) + pn$1.strict;
	this.reservedWordsStrict = jn$1(i), this.reservedWordsStrictBind = jn$1(i + ` ` + pn$1.strictBind), this.input = String(t), this.containsEsc = !1, this.pos = n || 0, this.curLine = 1, e.startLocation ? (this.lineStart = this.pos - e.startLocation.column, this.curLine = e.startLocation.line) : n ? (this.lineStart = this.input.lastIndexOf(`
`, n - 1) + 1, this.options.locations && (this.curLine = this.input.slice(0, this.lineStart).split(P).length)) : this.lineStart = 0, this.type = N.eof, this.value = null, this.start = this.end = this.pos, this.startLoc = this.endLoc = this.curPosition(), this.lastTokEndLoc = this.lastTokStartLoc = null, this.lastTokStart = this.lastTokEnd = this.pos, this.context = this.initialContext(), this.exprAllowed = !0, this.inModule = e.sourceType === `module`, this.strict = this.inModule || e.strict === !0 || this.strictDirective(this.pos), this.potentialArrowAt = -1, this.potentialArrowInForAwait = !1, this.yieldPos = this.awaitPos = this.awaitIdentPos = 0, this.labels = [], this.undefinedExports = Object.create(null), this.pos === 0 && e.allowHashBang && this.input.slice(0, 2) === `#!` && this.skipLineComment(2), this.scopeStack = [], this.enterScope(this.options.sourceType === `commonjs` ? Vn$1 : Bn$1), this.regexpState = null, this.privateNameStack = [];
};
var z = {
	inFunction: { configurable: !0 },
	inGenerator: { configurable: !0 },
	inAsync: { configurable: !0 },
	canAwait: { configurable: !0 },
	allowReturn: { configurable: !0 },
	allowSuper: { configurable: !0 },
	allowDirectSuper: { configurable: !0 },
	treatFunctionsAsVar: { configurable: !0 },
	allowNewDotTarget: { configurable: !0 },
	allowUsing: { configurable: !0 },
	inClassStaticBlock: { configurable: !0 }
};
R.prototype.parse = function() {
	var e = this, t = this.options.program || this.startNode();
	return this.nextToken(), this.catchStackOverflow(function() {
		return e.parseTopLevel(t);
	});
}, z.inFunction.get = function() {
	return (this.currentVarScope().flags & Vn$1) > 0;
}, z.inGenerator.get = function() {
	return (this.currentVarScope().flags & Un$1) > 0;
}, z.inAsync.get = function() {
	return (this.currentVarScope().flags & Hn$1) > 0;
}, z.canAwait.get = function() {
	for (var e = this.scopeStack.length - 1; e >= 0; e--) {
		var t = this.scopeStack[e].flags;
		if (t & (Jn$1 | Yn$1)) return !1;
		if (t & Vn$1) return (t & Hn$1) > 0;
	}
	return this.inModule && this.options.ecmaVersion >= 13 || this.options.allowAwaitOutsideFunction;
}, z.allowReturn.get = function() {
	return !!(this.inFunction || this.options.allowReturnOutsideFunction && this.currentVarScope().flags & Bn$1);
}, z.allowSuper.get = function() {
	return (this.currentThisScope().flags & Kn$1) > 0 || this.options.allowSuperOutsideMethod;
}, z.allowDirectSuper.get = function() {
	return (this.currentThisScope().flags & qn$1) > 0;
}, z.treatFunctionsAsVar.get = function() {
	return this.treatFunctionsAsVarInScope(this.currentScope());
}, z.allowNewDotTarget.get = function() {
	for (var e = this.scopeStack.length - 1; e >= 0; e--) {
		var t = this.scopeStack[e].flags;
		if (t & (Jn$1 | Yn$1) || t & Vn$1 && !(t & Wn$1)) return !0;
	}
	return !1;
}, z.allowUsing.get = function() {
	var e = this.currentScope().flags;
	return !(e & Xn$1 || !this.inModule && e & Bn$1);
}, z.inClassStaticBlock.get = function() {
	return (this.currentVarScope().flags & Jn$1) > 0;
}, R.extend = function() {
	for (var e = [], t = arguments.length; t--;) e[t] = arguments[t];
	for (var n = this, r = 0; r < e.length; r++) n = e[r](n);
	return n;
}, R.parse = function(e, t) {
	return new this(t, e).parse();
}, R.parseExpressionAt = function(e, t, n) {
	var r = new this(n, e, t);
	return r.nextToken(), r.parseExpression();
}, R.tokenizer = function(e, t) {
	return new this(t, e);
}, Object.defineProperties(R.prototype, z);
var B = R.prototype;
var ir$1 = /^(?:'((?:\\[^]|[^'\\])*?)'|"((?:\\[^]|[^"\\])*?)")/;
B.strictDirective = function(e) {
	if (this.options.ecmaVersion < 5) return !1;
	for (;;) {
		F.lastIndex = e, e += F.exec(this.input)[0].length;
		var t = ir$1.exec(this.input.slice(e));
		if (!t) return !1;
		if ((t[1] || t[2]) === `use strict`) {
			F.lastIndex = e + t[0].length;
			var n = F.exec(this.input), r = n.index + n[0].length, i = this.input.charAt(r);
			return i === `;` || i === `}` || P.test(n[0]) && !(/[(`.[+\-/*%<>=,?^&]/.test(i) || i === `!` && this.input.charAt(r + 1) === `=` || i === `i` && ar$1(this, r));
		}
		e += t[0].length, F.lastIndex = e, e += F.exec(this.input)[0].length, this.input[e] === `;` && e++;
	}
};
function ar$1(e, t) {
	for (var n = t + 1, r = Math.min(e.input.length, t + 11); n < r;) {
		var i = e.fullCharCodeAt(n);
		if (!D(i, !0)) break;
		n += i <= 65535 ? 1 : 2;
	}
	return n === t + 2 && e.input.slice(t, n) === `in` || n === t + 10 && e.input.slice(t, n) === `instanceof`;
}
B.eat = function(e) {
	return this.type === e && (this.next(), !0);
}, B.isContextual = function(e) {
	return this.type === N.name && this.value === e && !this.containsEsc;
}, B.eatContextual = function(e) {
	return this.isContextual(e) ? (this.next(), !0) : !1;
}, B.catchStackOverflow = function(e) {
	try {
		return e();
	} catch (e) {
		if (e instanceof Error && (/\bstack\b.*\b(exceeded|overflow)\b/i.test(e.message) || /\btoo much recursion\b/i.test(e.message))) this.raise(this.start, `Not enough stack space to parse input`);
		else throw e;
	}
}, B.expectContextual = function(e) {
	this.eatContextual(e) || this.unexpected();
}, B.canInsertSemicolon = function() {
	return this.type === N.eof || this.type === N.braceR || P.test(this.input.slice(this.lastTokEnd, this.start));
}, B.insertSemicolon = function() {
	if (this.canInsertSemicolon()) return this.options.onInsertedSemicolon && this.options.onInsertedSemicolon(this.lastTokEnd, this.lastTokEndLoc), !0;
}, B.semicolon = function() {
	!this.eat(N.semi) && !this.insertSemicolon() && this.unexpected();
}, B.afterTrailingComma = function(e, t) {
	if (this.type === e) return this.options.onTrailingComma && this.options.onTrailingComma(this.lastTokStart, this.lastTokStartLoc), t || this.next(), !0;
}, B.expect = function(e) {
	this.eat(e) || this.unexpected();
}, B.unexpected = function(e) {
	this.raise(e ?? this.start, `Unexpected token`);
};
var or$1 = function() {
	this.shorthandAssign = this.trailingComma = this.parenthesizedAssign = this.parenthesizedBind = this.doubleProto = -1;
};
B.checkPatternErrors = function(e, t) {
	if (e) {
		e.trailingComma > -1 && this.raiseRecoverable(e.trailingComma, `Comma is not permitted after the rest element`);
		var n = t ? e.parenthesizedAssign : e.parenthesizedBind;
		n > -1 && this.raiseRecoverable(n, t ? `Assigning to rvalue` : `Parenthesized pattern`);
	}
}, B.checkExpressionErrors = function(e, t) {
	if (!e) return !1;
	var n = e.shorthandAssign, r = e.doubleProto;
	if (!t) return n >= 0 || r >= 0;
	n >= 0 && this.raise(n, `Shorthand property assignments are valid only in destructuring patterns`), r >= 0 && this.raiseRecoverable(r, `Redefinition of __proto__ property`);
}, B.checkYieldAwaitInDefaultParams = function() {
	this.yieldPos && (!this.awaitPos || this.yieldPos < this.awaitPos) && this.raise(this.yieldPos, `Yield expression cannot be a default value`), this.awaitPos && this.raise(this.awaitPos, `Await expression cannot be a default value`);
}, B.isSimpleAssignTarget = function(e) {
	return e.type === `ParenthesizedExpression` ? this.isSimpleAssignTarget(e.expression) : e.type === `Identifier` || e.type === `MemberExpression`;
};
var V = R.prototype;
V.parseTopLevel = function(e) {
	var t = Object.create(null);
	for (e.body ||= []; this.type !== N.eof;) {
		var n = this.parseStatement(null, !0, t);
		e.body.push(n);
	}
	if (this.inModule) for (var r = 0, i = Object.keys(this.undefinedExports); r < i.length; r += 1) {
		var a = i[r];
		this.raiseRecoverable(this.undefinedExports[a].start, `Export '` + a + `' is not defined`);
	}
	return this.adaptDirectivePrologue(e.body), this.next(), e.sourceType = this.options.sourceType === `commonjs` ? `script` : this.options.sourceType, this.finishNode(e, `Program`);
};
var sr$1 = { kind: `loop` };
var cr$1 = { kind: `switch` };
V.isLet = function(e) {
	if (this.options.ecmaVersion < 6 || !this.isContextual(`let`)) return !1;
	F.lastIndex = this.pos;
	var t = F.exec(this.input), n = this.pos + t[0].length, r = this.fullCharCodeAt(n);
	if (r === 91 || r === 92) return !0;
	if (e) return !1;
	if (r === 123) return !0;
	if (E(r)) {
		var i = n;
		do
			n += r <= 65535 ? 1 : 2;
		while (D(r = this.fullCharCodeAt(n)));
		if (r === 92) return !0;
		var a = this.input.slice(i, n);
		if (!gn$1.test(a)) return !0;
	}
	return !1;
}, V.isAsyncFunction = function() {
	if (this.options.ecmaVersion < 8 || !this.isContextual(`async`)) return !1;
	F.lastIndex = this.pos;
	var e = F.exec(this.input), t = this.pos + e[0].length, n;
	return !P.test(this.input.slice(this.pos, t)) && this.input.slice(t, t + 8) === `function` && (t + 8 === this.input.length || !(D(n = this.fullCharCodeAt(t + 8)) || n === 92));
}, V.isUsingKeyword = function(e, t) {
	if (this.options.ecmaVersion < 17 || !this.isContextual(e ? `await` : `using`)) return !1;
	F.lastIndex = this.pos;
	var n = F.exec(this.input), r = this.pos + n[0].length;
	if (P.test(this.input.slice(this.pos, r))) return !1;
	if (e) {
		var i = r + 5, a;
		if (this.input.slice(r, i) !== `using` || i === this.input.length || D(a = this.fullCharCodeAt(i)) || a === 92) return !1;
		F.lastIndex = i;
		var o = F.exec(this.input);
		if (r = i + o[0].length, o && P.test(this.input.slice(i, r))) return !1;
	}
	var s = this.fullCharCodeAt(r);
	if (!E(s) && s !== 92) return !1;
	var c = r;
	do
		r += s <= 65535 ? 1 : 2;
	while (D(s = this.fullCharCodeAt(r)));
	if (s === 92) return !0;
	var l = this.input.slice(c, r);
	if (gn$1.test(l)) return !1;
	if (t && !e && l === `of`) {
		F.lastIndex = r;
		var u = F.exec(this.input);
		if (r += u[0].length, this.input.charCodeAt(r) !== 61 || (s = this.input.charCodeAt(r + 1)) === 61 || s === 62) return !1;
	}
	return !0;
}, V.isAwaitUsing = function(e) {
	return this.isUsingKeyword(!0, e);
}, V.isUsing = function(e) {
	return this.isUsingKeyword(!1, e);
}, V.parseStatement = function(e, t, n) {
	var r = this.type, i = this.startNode(), a;
	switch (this.isLet(e) && (r = N._var, a = `let`), r) {
		case N._break:
		case N._continue: return this.parseBreakContinueStatement(i, r.keyword);
		case N._debugger: return this.parseDebuggerStatement(i);
		case N._do: return this.parseDoStatement(i);
		case N._for: return this.parseForStatement(i);
		case N._function: return e && (this.strict || e !== `if` && e !== `label`) && this.options.ecmaVersion >= 6 && this.unexpected(), this.parseFunctionStatement(i, !1, !e);
		case N._class: return e && this.unexpected(), this.parseClass(i, !0);
		case N._if: return this.parseIfStatement(i);
		case N._return: return this.parseReturnStatement(i);
		case N._switch: return this.parseSwitchStatement(i);
		case N._throw: return this.parseThrowStatement(i);
		case N._try: return this.parseTryStatement(i);
		case N._const:
		case N._var: return a ||= this.value, e && a !== `var` && this.unexpected(), this.parseVarStatement(i, a);
		case N._while: return this.parseWhileStatement(i);
		case N._with: return this.parseWithStatement(i);
		case N.braceL: return this.parseBlock(!0, i);
		case N.semi: return this.parseEmptyStatement(i);
		case N._export:
		case N._import:
			if (this.options.ecmaVersion > 10 && r === N._import) {
				F.lastIndex = this.pos;
				var o = F.exec(this.input), s = this.pos + o[0].length, c = this.input.charCodeAt(s);
				if (c === 40 || c === 46) return this.parseExpressionStatement(i, this.parseExpression());
			}
			return this.options.allowImportExportEverywhere || (t || this.raise(this.start, `'import' and 'export' may only appear at the top level`), this.inModule || this.raise(this.start, `'import' and 'export' may appear only with 'sourceType: module'`)), r === N._import ? this.parseImport(i) : this.parseExport(i, n);
		default:
			if (this.isAsyncFunction()) return e && this.unexpected(), this.next(), this.parseFunctionStatement(i, !0, !e);
			var l = this.isAwaitUsing(!1) ? `await using` : this.isUsing(!1) ? `using` : null;
			if (l) return this.allowUsing || this.raise(this.start, "Using declaration cannot appear in the top level when source type is `script` or in the bare case statement"), e && this.raise(this.start, `Using declaration is not allowed in single-statement positions`), l === `await using` && (this.canAwait || this.raise(this.start, `Await using cannot appear outside of async function`), this.next()), this.next(), this.parseVar(i, !1, l), this.semicolon(), this.finishNode(i, `VariableDeclaration`);
			var u = this.value, d = this.parseExpression();
			return r === N.name && d.type === `Identifier` && this.eat(N.colon) ? this.parseLabeledStatement(i, u, d, e) : this.parseExpressionStatement(i, d);
	}
}, V.parseBreakContinueStatement = function(e, t) {
	var n = t === `break`;
	this.next(), this.eat(N.semi) || this.insertSemicolon() ? e.label = null : this.type === N.name ? (e.label = this.parseIdent(), this.semicolon()) : this.unexpected();
	for (var r = 0; r < this.labels.length; ++r) {
		var i = this.labels[r];
		if ((e.label == null || i.name === e.label.name) && (i.kind != null && (n || i.kind === `loop`) || e.label && n)) break;
	}
	return r === this.labels.length && this.raise(e.start, `Unsyntactic ` + t), this.finishNode(e, n ? `BreakStatement` : `ContinueStatement`);
}, V.parseDebuggerStatement = function(e) {
	return this.next(), this.semicolon(), this.finishNode(e, `DebuggerStatement`);
}, V.parseDoStatement = function(e) {
	return this.next(), this.labels.push(sr$1), e.body = this.parseStatement(`do`), this.labels.pop(), this.expect(N._while), e.test = this.parseParenExpression(), this.options.ecmaVersion >= 6 ? this.eat(N.semi) : this.semicolon(), this.finishNode(e, `DoWhileStatement`);
}, V.parseForStatement = function(e) {
	this.next();
	var t = this.options.ecmaVersion >= 9 && this.canAwait && this.eatContextual(`await`) ? this.lastTokStart : -1;
	if (this.labels.push(sr$1), this.enterScope(0), this.expect(N.parenL), this.type === N.semi) return t > -1 && this.unexpected(t), this.parseFor(e, null);
	var n = this.isLet();
	if (this.type === N._var || this.type === N._const || n) {
		var r = this.startNode(), i = n ? `let` : this.value;
		return this.next(), this.parseVar(r, !0, i), this.finishNode(r, `VariableDeclaration`), this.parseForAfterInit(e, r, t);
	}
	var a = this.isContextual(`let`), o = !1, s = this.isUsing(!0) ? `using` : this.isAwaitUsing(!0) ? `await using` : null;
	if (s) {
		var c = this.startNode();
		return this.next(), s === `await using` && (this.canAwait || this.raise(this.start, `Await using cannot appear outside of async function`), this.next()), this.parseVar(c, !0, s), this.finishNode(c, `VariableDeclaration`), this.parseForAfterInit(e, c, t);
	}
	var l = this.containsEsc, u = new or$1(), d = this.start, f = t > -1 ? this.parseExprSubscripts(u, `await`) : this.parseExpression(!0, u);
	return this.type === N._in || (o = this.options.ecmaVersion >= 6 && this.isContextual(`of`)) ? (t > -1 ? (this.type === N._in && this.unexpected(t), e.await = !0) : o && this.options.ecmaVersion >= 8 && (f.start === d && !l && f.type === `Identifier` && f.name === `async` ? this.unexpected() : this.options.ecmaVersion >= 9 && (e.await = !1)), a && o && this.raise(f.start, `The left-hand side of a for-of loop may not start with 'let'.`), this.toAssignable(f, !1, u), this.checkLValPattern(f), this.parseForIn(e, f)) : (this.checkExpressionErrors(u, !0), t > -1 && this.unexpected(t), this.parseFor(e, f));
}, V.parseForAfterInit = function(e, t, n) {
	return (this.type === N._in || this.options.ecmaVersion >= 6 && this.isContextual(`of`)) && t.declarations.length === 1 ? (this.type === N._in ? (t.kind !== `using` && t.kind !== `await using` || t.declarations[0].init || this.raise(this.start, `Using declaration is not allowed in for-in loops`), this.options.ecmaVersion >= 9 && n > -1 && this.unexpected(n)) : this.options.ecmaVersion >= 9 && (e.await = n > -1), this.parseForIn(e, t)) : (n > -1 && this.unexpected(n), this.parseFor(e, t));
}, V.parseFunctionStatement = function(e, t, n) {
	return this.next(), this.parseFunction(e, ur$1 | (n ? 0 : dr$1), !1, t);
}, V.parseIfStatement = function(e) {
	return this.next(), e.test = this.parseParenExpression(), e.consequent = this.parseStatement(`if`), e.alternate = this.eat(N._else) ? this.parseStatement(`if`) : null, this.finishNode(e, `IfStatement`);
}, V.parseReturnStatement = function(e) {
	return this.allowReturn || this.raise(this.start, `'return' outside of function`), this.next(), this.eat(N.semi) || this.insertSemicolon() ? e.argument = null : (e.argument = this.parseExpression(), this.semicolon()), this.finishNode(e, `ReturnStatement`);
}, V.parseSwitchStatement = function(e) {
	this.next(), e.discriminant = this.parseParenExpression(), e.cases = [], this.expect(N.braceL), this.labels.push(cr$1), this.enterScope(Xn$1);
	for (var t, n = !1; this.type !== N.braceR;) if (this.type === N._case || this.type === N._default) {
		var r = this.type === N._case;
		t && this.finishNode(t, `SwitchCase`), e.cases.push(t = this.startNode()), t.consequent = [], this.next(), r ? t.test = this.parseExpression() : (n && this.raiseRecoverable(this.lastTokStart, `Multiple default clauses`), n = !0, t.test = null), this.expect(N.colon);
	} else t || this.unexpected(), t.consequent.push(this.parseStatement(null));
	return this.exitScope(), t && this.finishNode(t, `SwitchCase`), this.next(), this.labels.pop(), this.finishNode(e, `SwitchStatement`);
}, V.parseThrowStatement = function(e) {
	return this.next(), P.test(this.input.slice(this.lastTokEnd, this.start)) && this.raise(this.lastTokEnd, `Illegal newline after throw`), e.argument = this.parseExpression(), this.semicolon(), this.finishNode(e, `ThrowStatement`);
};
var lr$1 = [];
V.parseCatchClauseParam = function() {
	var e = this.parseBindingAtom(), t = e.type === `Identifier`;
	return this.enterScope(t ? Gn$1 : 0), this.checkLValPattern(e, t ? nr$1 : L), this.expect(N.parenR), e;
}, V.parseTryStatement = function(e) {
	if (this.next(), e.block = this.parseBlock(), e.handler = null, this.type === N._catch) {
		var t = this.startNode();
		this.next(), this.eat(N.parenL) ? t.param = this.parseCatchClauseParam() : (this.options.ecmaVersion < 10 && this.unexpected(), t.param = null, this.enterScope(0)), t.body = this.parseBlock(!1), this.exitScope(), e.handler = this.finishNode(t, `CatchClause`);
	}
	return e.finalizer = this.eat(N._finally) ? this.parseBlock() : null, !e.handler && !e.finalizer && this.raise(e.start, `Missing catch or finally clause`), this.finishNode(e, `TryStatement`);
}, V.parseVarStatement = function(e, t, n) {
	return this.next(), this.parseVar(e, !1, t, n), this.semicolon(), this.finishNode(e, `VariableDeclaration`);
}, V.parseWhileStatement = function(e) {
	return this.next(), e.test = this.parseParenExpression(), this.labels.push(sr$1), e.body = this.parseStatement(`while`), this.labels.pop(), this.finishNode(e, `WhileStatement`);
}, V.parseWithStatement = function(e) {
	return this.strict && this.raise(this.start, `'with' in strict mode`), this.next(), e.object = this.parseParenExpression(), e.body = this.parseStatement(`with`), this.finishNode(e, `WithStatement`);
}, V.parseEmptyStatement = function(e) {
	return this.next(), this.finishNode(e, `EmptyStatement`);
}, V.parseLabeledStatement = function(e, t, n, r) {
	for (var i = 0, a = this.labels; i < a.length; i += 1) a[i].name === t && this.raise(n.start, `Label '` + t + `' is already declared`);
	for (var o = this.type.isLoop ? `loop` : this.type === N._switch ? `switch` : null, s = this.labels.length - 1; s >= 0; s--) {
		var c = this.labels[s];
		if (c.statementStart === e.start) c.statementStart = this.start, c.kind = o;
		else break;
	}
	return this.labels.push({
		name: t,
		kind: o,
		statementStart: this.start
	}), e.body = this.parseStatement(r ? r.indexOf(`label`) === -1 ? r + `label` : r : `label`), this.labels.pop(), e.label = n, this.finishNode(e, `LabeledStatement`);
}, V.parseExpressionStatement = function(e, t) {
	return e.expression = t, this.semicolon(), this.finishNode(e, `ExpressionStatement`);
}, V.parseBlock = function(e, t, n) {
	for (e === void 0 && (e = !0), t === void 0 && (t = this.startNode()), t.body = [], this.expect(N.braceL), e && this.enterScope(0); this.type !== N.braceR;) {
		var r = this.parseStatement(null);
		t.body.push(r);
	}
	return n && (this.strict = !1), this.next(), e && this.exitScope(), this.finishNode(t, `BlockStatement`);
}, V.parseFor = function(e, t) {
	return e.init = t, this.expect(N.semi), e.test = this.type === N.semi ? null : this.parseExpression(), this.expect(N.semi), e.update = this.type === N.parenR ? null : this.parseExpression(), this.expect(N.parenR), e.body = this.parseStatement(`for`), this.exitScope(), this.labels.pop(), this.finishNode(e, `ForStatement`);
}, V.parseForIn = function(e, t) {
	var n = this.type === N._in;
	return this.next(), t.type === `VariableDeclaration` && t.declarations[0].init != null && (!n || this.options.ecmaVersion < 8 || this.strict || t.kind !== `var` || t.declarations[0].id.type !== `Identifier`) && this.raise(t.start, (n ? `for-in` : `for-of`) + ` loop variable declaration may not have an initializer`), e.left = t, e.right = n ? this.parseExpression() : this.parseMaybeAssign(), this.expect(N.parenR), e.body = this.parseStatement(`for`), this.exitScope(), this.labels.pop(), this.finishNode(e, n ? `ForInStatement` : `ForOfStatement`);
}, V.parseVar = function(e, t, n, r) {
	for (e.declarations = [], e.kind = n;;) {
		var i = this.startNode();
		if (this.parseVarId(i, n), this.eat(N.eq) ? i.init = this.parseMaybeAssign(t) : !r && n === `const` && !(this.type === N._in || this.options.ecmaVersion >= 6 && this.isContextual(`of`)) ? this.unexpected() : !r && (n === `using` || n === `await using`) && this.options.ecmaVersion >= 17 && this.type !== N._in && !this.isContextual(`of`) ? this.raise(this.lastTokEnd, `Missing initializer in ` + n + ` declaration`) : !r && i.id.type !== `Identifier` && (!t || this.type !== N._in && !this.isContextual(`of`)) ? this.raise(this.lastTokEnd, `Complex binding patterns require an initialization value`) : i.init = null, e.declarations.push(this.finishNode(i, `VariableDeclarator`)), !this.eat(N.comma)) break;
	}
	return e;
}, V.parseVarId = function(e, t) {
	e.id = t === `using` || t === `await using` ? this.parseIdent() : this.parseBindingAtom(), this.checkLValPattern(e.id, t === `var` ? er$1 : L, !1);
};
var ur$1 = 1;
var dr$1 = 2;
var fr$1 = 4;
V.parseFunction = function(e, t, n, r, i) {
	this.initFunction(e), (this.options.ecmaVersion >= 9 || this.options.ecmaVersion >= 6 && !r) && (this.type === N.star && t & dr$1 && this.unexpected(), e.generator = this.eat(N.star)), this.options.ecmaVersion >= 8 && (e.async = !!r), t & ur$1 && (e.id = t & fr$1 && this.type !== N.name ? null : this.parseIdent(), e.id && !(t & dr$1) && this.checkLValSimple(e.id, this.strict || e.generator || e.async ? this.treatFunctionsAsVar ? er$1 : L : tr$1));
	var a = this.yieldPos, o = this.awaitPos, s = this.awaitIdentPos;
	return this.yieldPos = 0, this.awaitPos = 0, this.awaitIdentPos = 0, this.enterScope(Qn$1(e.async, e.generator)), t & ur$1 || (e.id = this.type === N.name ? this.parseIdent() : null), this.parseFunctionParams(e), this.parseFunctionBody(e, n, !1, i), this.yieldPos = a, this.awaitPos = o, this.awaitIdentPos = s, this.finishNode(e, t & ur$1 ? `FunctionDeclaration` : `FunctionExpression`);
}, V.parseFunctionParams = function(e) {
	this.expect(N.parenL), e.params = this.parseBindingList(N.parenR, !1, this.options.ecmaVersion >= 8), this.checkYieldAwaitInDefaultParams();
}, V.parseClass = function(e, t) {
	this.next();
	var n = this.strict;
	this.strict = !0, this.parseClassId(e, t), this.parseClassSuper(e);
	var r = this.enterClassBody(), i = this.startNode(), a = !1;
	for (i.body = [], this.expect(N.braceL); this.type !== N.braceR;) {
		var o = this.parseClassElement(e.superClass !== null);
		o && (i.body.push(o), o.type === `MethodDefinition` && o.kind === `constructor` ? (a && this.raiseRecoverable(o.start, `Duplicate constructor in the same class`), a = !0) : o.key && o.key.type === `PrivateIdentifier` && pr$1(r, o) && this.raiseRecoverable(o.key.start, `Identifier '#` + o.key.name + `' has already been declared`));
	}
	return this.strict = n, this.next(), e.body = this.finishNode(i, `ClassBody`), this.exitClassBody(), this.finishNode(e, t ? `ClassDeclaration` : `ClassExpression`);
}, V.parseClassElement = function(e) {
	if (this.eat(N.semi)) return null;
	var t = this.options.ecmaVersion, n = this.startNode(), r = ``, i = !1, a = !1, o = `method`, s = !1;
	if (this.eatContextual(`static`)) {
		if (t >= 13 && this.eat(N.braceL)) return this.parseClassStaticBlock(n), n;
		this.isClassElementNameStart() || this.type === N.star ? s = !0 : r = `static`;
	}
	if (n.static = s, !r && t >= 8 && this.eatContextual(`async`) && ((this.isClassElementNameStart() || this.type === N.star) && !this.canInsertSemicolon() ? a = !0 : r = `async`), !r && (t >= 9 || !a) && this.eat(N.star) && (i = !0), !r && !a && !i) {
		var c = this.value;
		(this.eatContextual(`get`) || this.eatContextual(`set`)) && (this.isClassElementNameStart() ? o = c : r = c);
	}
	if (r ? (n.computed = !1, n.key = this.startNodeAt(this.lastTokStart, this.lastTokStartLoc), n.key.name = r, this.finishNode(n.key, `Identifier`)) : this.parseClassElementName(n), t < 13 || this.type === N.parenL || o !== `method` || i || a) {
		var l = !n.static && mr$1(n, `constructor`), u = l && e;
		l && o !== `method` && this.raise(n.key.start, `Constructor can't have get/set modifier`), n.kind = l ? `constructor` : o, this.parseClassMethod(n, i, a, u);
	} else this.parseClassField(n);
	return n;
}, V.isClassElementNameStart = function() {
	return this.type === N.name || this.type === N.privateId || this.type === N.num || this.type === N.string || this.type === N.bracketL || this.type.keyword;
}, V.parseClassElementName = function(e) {
	this.type === N.privateId ? (this.value === `constructor` && this.raise(this.start, `Classes can't have an element named '#constructor'`), e.computed = !1, e.key = this.parsePrivateIdent()) : this.parsePropertyName(e);
}, V.parseClassMethod = function(e, t, n, r) {
	var i = e.key;
	e.kind === `constructor` ? (t && this.raise(i.start, `Constructor can't be a generator`), n && this.raise(i.start, `Constructor can't be an async method`)) : e.static && mr$1(e, `prototype`) && this.raise(i.start, `Classes may not have a static property named prototype`);
	var a = e.value = this.parseMethod(t, n, r);
	return e.kind === `get` && a.params.length !== 0 && this.raiseRecoverable(a.start, `getter should have no params`), e.kind === `set` && a.params.length !== 1 && this.raiseRecoverable(a.start, `setter should have exactly one param`), e.kind === `set` && a.params[0].type === `RestElement` && this.raiseRecoverable(a.params[0].start, `Setter cannot use rest params`), this.finishNode(e, `MethodDefinition`);
}, V.parseClassField = function(e) {
	return mr$1(e, `constructor`) ? this.raise(e.key.start, `Classes can't have a field named 'constructor'`) : e.static && mr$1(e, `prototype`) && this.raise(e.key.start, `Classes can't have a static field named 'prototype'`), this.eat(N.eq) ? (this.enterScope(Yn$1 | Kn$1), e.value = this.parseMaybeAssign(), this.exitScope()) : e.value = null, this.semicolon(), this.finishNode(e, `PropertyDefinition`);
}, V.parseClassStaticBlock = function(e) {
	e.body = [];
	var t = this.labels;
	for (this.labels = [], this.enterScope(Jn$1 | Kn$1); this.type !== N.braceR;) {
		var n = this.parseStatement(null);
		e.body.push(n);
	}
	return this.next(), this.exitScope(), this.labels = t, this.finishNode(e, `StaticBlock`);
}, V.parseClassId = function(e, t) {
	this.type === N.name ? (e.id = this.parseIdent(), t && this.checkLValSimple(e.id, L, !1)) : (t === !0 && this.unexpected(), e.id = null);
}, V.parseClassSuper = function(e) {
	e.superClass = this.eat(N._extends) ? this.parseExprSubscripts(null, !1) : null;
}, V.enterClassBody = function() {
	var e = {
		declared: Object.create(null),
		used: []
	};
	return this.privateNameStack.push(e), e.declared;
}, V.exitClassBody = function() {
	var e = this.privateNameStack.pop(), t = e.declared, n = e.used;
	if (this.options.checkPrivateFields) for (var r = this.privateNameStack.length, i = r === 0 ? null : this.privateNameStack[r - 1], a = 0; a < n.length; ++a) {
		var o = n[a];
		On$1(t, o.name) || (i ? i.used.push(o) : this.raiseRecoverable(o.start, `Private field '#` + o.name + `' must be declared in an enclosing class`));
	}
};
function pr$1(e, t) {
	var n = t.key.name, r = e[n], i = `true`;
	return t.type === `MethodDefinition` && (t.kind === `get` || t.kind === `set`) && (i = (t.static ? `s` : `i`) + t.kind), r === `iget` && i === `iset` || r === `iset` && i === `iget` || r === `sget` && i === `sset` || r === `sset` && i === `sget` ? (e[n] = `true`, !1) : r ? !0 : (e[n] = i, !1);
}
function mr$1(e, t) {
	var n = e.computed, r = e.key;
	return !n && (r.type === `Identifier` && r.name === t || r.type === `Literal` && r.value === t);
}
V.parseExportAllDeclaration = function(e, t) {
	return this.options.ecmaVersion >= 11 && (this.eatContextual(`as`) ? (e.exported = this.parseModuleExportName(), this.checkExport(t, e.exported, this.lastTokStart)) : e.exported = null), this.expectContextual(`from`), this.type !== N.string && this.unexpected(), e.source = this.parseExprAtom(), this.options.ecmaVersion >= 16 && (e.attributes = this.parseWithClause()), this.semicolon(), this.finishNode(e, `ExportAllDeclaration`);
}, V.parseExport = function(e, t) {
	if (this.next(), this.eat(N.star)) return this.parseExportAllDeclaration(e, t);
	if (this.eat(N._default)) return this.checkExport(t, `default`, this.lastTokStart), e.declaration = this.parseExportDefaultDeclaration(), this.finishNode(e, `ExportDefaultDeclaration`);
	if (this.shouldParseExportStatement()) e.declaration = this.parseExportDeclaration(e), e.declaration.type === `VariableDeclaration` ? this.checkVariableExport(t, e.declaration.declarations) : this.checkExport(t, e.declaration.id, e.declaration.id.start), e.specifiers = [], e.source = null, this.options.ecmaVersion >= 16 && (e.attributes = []);
	else {
		if (e.declaration = null, e.specifiers = this.parseExportSpecifiers(t), this.eatContextual(`from`)) this.type !== N.string && this.unexpected(), e.source = this.parseExprAtom(), this.options.ecmaVersion >= 16 && (e.attributes = this.parseWithClause());
		else {
			for (var n = 0, r = e.specifiers; n < r.length; n += 1) {
				var i = r[n];
				this.checkUnreserved(i.local), this.checkLocalExport(i.local), i.local.type === `Literal` && this.raise(i.local.start, "A string literal cannot be used as an exported binding without `from`.");
			}
			e.source = null, this.options.ecmaVersion >= 16 && (e.attributes = []);
		}
		this.semicolon();
	}
	return this.finishNode(e, `ExportNamedDeclaration`);
}, V.parseExportDeclaration = function(e) {
	return this.parseStatement(null);
}, V.parseExportDefaultDeclaration = function() {
	var e;
	if (this.type === N._function || (e = this.isAsyncFunction())) {
		var t = this.startNode();
		return this.next(), e && this.next(), this.parseFunction(t, ur$1 | fr$1, !1, e);
	}
	if (this.type === N._class) {
		var n = this.startNode();
		return this.parseClass(n, `nullableID`);
	}
	var r = this.parseMaybeAssign();
	return this.semicolon(), r;
}, V.checkExport = function(e, t, n) {
	e && (typeof t != `string` && (t = t.type === `Identifier` ? t.name : t.value), On$1(e, t) && this.raiseRecoverable(n, `Duplicate export '` + t + `'`), e[t] = !0);
}, V.checkPatternExport = function(e, t) {
	var n = t.type;
	if (n === `Identifier`) this.checkExport(e, t, t.start);
	else if (n === `ObjectPattern`) for (var r = 0, i = t.properties; r < i.length; r += 1) {
		var a = i[r];
		this.checkPatternExport(e, a);
	}
	else if (n === `ArrayPattern`) for (var o = 0, s = t.elements; o < s.length; o += 1) {
		var c = s[o];
		c && this.checkPatternExport(e, c);
	}
	else n === `Property` ? this.checkPatternExport(e, t.value) : n === `AssignmentPattern` ? this.checkPatternExport(e, t.left) : n === `RestElement` && this.checkPatternExport(e, t.argument);
}, V.checkVariableExport = function(e, t) {
	if (e) for (var n = 0, r = t; n < r.length; n += 1) {
		var i = r[n];
		this.checkPatternExport(e, i.id);
	}
}, V.shouldParseExportStatement = function() {
	return this.type.keyword === `var` || this.type.keyword === `const` || this.type.keyword === `class` || this.type.keyword === `function` || this.isLet() || this.isAsyncFunction();
}, V.parseExportSpecifier = function(e) {
	var t = this.startNode();
	return t.local = this.parseModuleExportName(), t.exported = this.eatContextual(`as`) ? this.parseModuleExportName() : t.local, this.checkExport(e, t.exported, t.exported.start), this.finishNode(t, `ExportSpecifier`);
}, V.parseExportSpecifiers = function(e) {
	var t = [], n = !0;
	for (this.expect(N.braceL); !this.eat(N.braceR);) {
		if (n) n = !1;
		else if (this.expect(N.comma), this.afterTrailingComma(N.braceR)) break;
		t.push(this.parseExportSpecifier(e));
	}
	return t;
}, V.parseImport = function(e) {
	return this.next(), this.type === N.string ? (e.specifiers = lr$1, e.source = this.parseExprAtom()) : (e.specifiers = this.parseImportSpecifiers(), this.expectContextual(`from`), e.source = this.type === N.string ? this.parseExprAtom() : this.unexpected()), this.options.ecmaVersion >= 16 && (e.attributes = this.parseWithClause()), this.semicolon(), this.finishNode(e, `ImportDeclaration`);
}, V.parseImportSpecifier = function() {
	var e = this.startNode();
	return e.imported = this.parseModuleExportName(), this.eatContextual(`as`) ? e.local = this.parseIdent() : (this.checkUnreserved(e.imported), e.local = e.imported), this.checkLValSimple(e.local, L), this.finishNode(e, `ImportSpecifier`);
}, V.parseImportDefaultSpecifier = function() {
	var e = this.startNode();
	return e.local = this.parseIdent(), this.checkLValSimple(e.local, L), this.finishNode(e, `ImportDefaultSpecifier`);
}, V.parseImportNamespaceSpecifier = function() {
	var e = this.startNode();
	return this.next(), this.expectContextual(`as`), e.local = this.parseIdent(), this.checkLValSimple(e.local, L), this.finishNode(e, `ImportNamespaceSpecifier`);
}, V.parseImportSpecifiers = function() {
	var e = [], t = !0;
	if (this.type === N.name && (e.push(this.parseImportDefaultSpecifier()), !this.eat(N.comma))) return e;
	if (this.type === N.star) return e.push(this.parseImportNamespaceSpecifier()), e;
	for (this.expect(N.braceL); !this.eat(N.braceR);) {
		if (t) t = !1;
		else if (this.expect(N.comma), this.afterTrailingComma(N.braceR)) break;
		e.push(this.parseImportSpecifier());
	}
	return e;
}, V.parseWithClause = function() {
	var e = [];
	if (!this.eat(N._with)) return e;
	this.expect(N.braceL);
	for (var t = {}, n = !0; !this.eat(N.braceR);) {
		if (n) n = !1;
		else if (this.expect(N.comma), this.afterTrailingComma(N.braceR)) break;
		var r = this.parseImportAttribute(), i = r.key.type === `Identifier` ? r.key.name : r.key.value;
		On$1(t, i) && this.raiseRecoverable(r.key.start, `Duplicate attribute key '` + i + `'`), t[i] = !0, e.push(r);
	}
	return e;
}, V.parseImportAttribute = function() {
	var e = this.startNode();
	return e.key = this.type === N.string ? this.parseExprAtom() : this.parseIdent(this.options.allowReserved !== `never`), this.expect(N.colon), this.type !== N.string && this.unexpected(), e.value = this.parseExprAtom(), this.finishNode(e, `ImportAttribute`);
}, V.parseModuleExportName = function() {
	if (this.options.ecmaVersion >= 13 && this.type === N.string) {
		var e = this.parseLiteral(this.value);
		return Mn$1.test(e.value) && this.raise(e.start, `An export name cannot include a lone surrogate.`), e;
	}
	return this.parseIdent(!0);
}, V.adaptDirectivePrologue = function(e) {
	for (var t = 0; t < e.length && this.isDirectiveCandidate(e[t]); ++t) e[t].directive = e[t].expression.raw.slice(1, -1);
}, V.isDirectiveCandidate = function(e) {
	return this.options.ecmaVersion >= 5 && e.type === `ExpressionStatement` && e.expression.type === `Literal` && typeof e.expression.value == `string` && (this.input[e.start] === `"` || this.input[e.start] === `'`);
};
var H = R.prototype;
H.toAssignable = function(e, t, n) {
	if (this.options.ecmaVersion >= 6 && e) switch (e.type) {
		case `Identifier`:
			this.inAsync && e.name === `await` && this.raise(e.start, `Cannot use 'await' as identifier inside an async function`);
			break;
		case `ObjectPattern`:
		case `ArrayPattern`:
		case `AssignmentPattern`:
		case `RestElement`: break;
		case `ObjectExpression`:
			e.type = `ObjectPattern`, n && this.checkPatternErrors(n, !0);
			for (var r = 0, i = e.properties; r < i.length; r += 1) {
				var a = i[r];
				this.toAssignable(a, t), a.type === `RestElement` && (a.argument.type === `ArrayPattern` || a.argument.type === `ObjectPattern`) && this.raise(a.argument.start, `Unexpected token`);
			}
			break;
		case `Property`:
			e.kind !== `init` && this.raise(e.key.start, `Object pattern can't contain getter or setter`), this.toAssignable(e.value, t);
			break;
		case `ArrayExpression`:
			e.type = `ArrayPattern`, n && this.checkPatternErrors(n, !0), this.toAssignableList(e.elements, t);
			break;
		case `SpreadElement`:
			e.type = `RestElement`, this.toAssignable(e.argument, t), e.argument.type === `AssignmentPattern` && this.raise(e.argument.start, `Rest elements cannot have a default value`);
			break;
		case `AssignmentExpression`:
			e.operator !== `=` && this.raise(e.left.end, `Only '=' operator can be used for specifying default value.`), e.type = `AssignmentPattern`, delete e.operator, this.toAssignable(e.left, t);
			break;
		case `ParenthesizedExpression`:
			this.toAssignable(e.expression, t, n);
			break;
		case `ChainExpression`:
			this.raiseRecoverable(e.start, `Optional chaining cannot appear in left-hand side`);
			break;
		case `MemberExpression`: if (!t) break;
		default: this.raise(e.start, `Assigning to rvalue`);
	}
	else n && this.checkPatternErrors(n, !0);
	return e;
}, H.toAssignableList = function(e, t) {
	for (var n = e.length, r = 0; r < n; r++) {
		var i = e[r];
		i && this.toAssignable(i, t);
	}
	if (n) {
		var a = e[n - 1];
		this.options.ecmaVersion === 6 && t && a && a.type === `RestElement` && a.argument.type !== `Identifier` && this.unexpected(a.argument.start);
	}
	return e;
}, H.parseSpread = function(e) {
	var t = this.startNode();
	return this.next(), t.argument = this.parseMaybeAssign(!1, e), this.finishNode(t, `SpreadElement`);
}, H.parseRestBinding = function() {
	var e = this.startNode();
	return this.next(), this.options.ecmaVersion === 6 && this.type !== N.name && this.unexpected(), e.argument = this.parseBindingAtom(), this.finishNode(e, `RestElement`);
}, H.parseBindingAtom = function() {
	if (this.options.ecmaVersion >= 6) switch (this.type) {
		case N.bracketL:
			var e = this.startNode();
			return this.next(), e.elements = this.parseBindingList(N.bracketR, !0, !0), this.finishNode(e, `ArrayPattern`);
		case N.braceL: return this.parseObj(!0);
	}
	return this.parseIdent();
}, H.parseBindingList = function(e, t, n, r) {
	for (var i = [], a = !0; !this.eat(e);) if (a ? a = !1 : this.expect(N.comma), t && this.type === N.comma) i.push(null);
	else if (n && this.afterTrailingComma(e)) break;
	else if (this.type === N.ellipsis) {
		var o = this.parseRestBinding();
		this.parseBindingListItem(o), i.push(o), this.type === N.comma && this.raiseRecoverable(this.start, `Comma is not permitted after the rest element`), this.expect(e);
		break;
	} else i.push(this.parseAssignableListItem(r));
	return i;
}, H.parseAssignableListItem = function(e) {
	var t = this.parseMaybeDefault(this.start, this.startLoc);
	return this.parseBindingListItem(t), t;
}, H.parseBindingListItem = function(e) {
	return e;
}, H.parseMaybeDefault = function(e, t, n) {
	if (n ||= this.parseBindingAtom(), this.options.ecmaVersion < 6 || !this.eat(N.eq)) return n;
	var r = this.startNodeAt(e, t);
	return r.left = n, r.right = this.parseMaybeAssign(), this.finishNode(r, `AssignmentPattern`);
}, H.checkLValSimple = function(e, t, n) {
	t === void 0 && (t = $n$1);
	var r = t !== $n$1;
	switch (e.type) {
		case `Identifier`:
			this.strict && this.reservedWordsStrictBind.test(e.name) && this.raiseRecoverable(e.start, (r ? `Binding ` : `Assigning to `) + e.name + ` in strict mode`), r && (t === L && e.name === `let` && this.raiseRecoverable(e.start, `let is disallowed as a lexically bound name`), n && (On$1(n, e.name) && this.raiseRecoverable(e.start, `Argument name clash`), n[e.name] = !0), t !== rr$1 && this.declareName(e.name, t, e.start));
			break;
		case `ChainExpression`:
			this.raiseRecoverable(e.start, `Optional chaining cannot appear in left-hand side`);
			break;
		case `MemberExpression`:
			r && this.raiseRecoverable(e.start, `Binding member expression`);
			break;
		case `ParenthesizedExpression`: return r && this.raiseRecoverable(e.start, `Binding parenthesized expression`), this.checkLValSimple(e.expression, t, n);
		default: this.raise(e.start, (r ? `Binding` : `Assigning to`) + ` rvalue`);
	}
}, H.checkLValPattern = function(e, t, n) {
	switch (t === void 0 && (t = $n$1), e.type) {
		case `ObjectPattern`:
			for (var r = 0, i = e.properties; r < i.length; r += 1) {
				var a = i[r];
				this.checkLValInnerPattern(a, t, n);
			}
			break;
		case `ArrayPattern`:
			for (var o = 0, s = e.elements; o < s.length; o += 1) {
				var c = s[o];
				c && this.checkLValInnerPattern(c, t, n);
			}
			break;
		default: this.checkLValSimple(e, t, n);
	}
}, H.checkLValInnerPattern = function(e, t, n) {
	switch (t === void 0 && (t = $n$1), e.type) {
		case `Property`:
			this.checkLValInnerPattern(e.value, t, n);
			break;
		case `AssignmentPattern`:
			this.checkLValPattern(e.left, t, n);
			break;
		case `RestElement`:
			this.checkLValPattern(e.argument, t, n);
			break;
		default: this.checkLValPattern(e, t, n);
	}
};
var U = function(e, t, n, r, i) {
	this.token = e, this.isExpr = !!t, this.preserveSpace = !!n, this.override = r, this.generator = !!i;
};
var W = {
	b_stat: new U(`{`, !1),
	b_expr: new U(`{`, !0),
	b_tmpl: new U("${", !1),
	p_stat: new U(`(`, !1),
	p_expr: new U(`(`, !0),
	q_tmpl: new U("`", !0, !0, function(e) {
		return e.tryReadTemplateToken();
	}),
	f_stat: new U(`function`, !1),
	f_expr: new U(`function`, !0),
	f_expr_gen: new U(`function`, !0, !1, null, !0),
	f_gen: new U(`function`, !1, !1, null, !0)
};
var hr$1 = R.prototype;
hr$1.initialContext = function() {
	return [W.b_stat];
}, hr$1.curContext = function() {
	return this.context[this.context.length - 1];
}, hr$1.braceIsBlock = function(e) {
	var t = this.curContext();
	return t === W.f_expr || t === W.f_stat ? !0 : e === N.colon && (t === W.b_stat || t === W.b_expr) ? !t.isExpr : e === N._return || e === N.name && this.exprAllowed ? P.test(this.input.slice(this.lastTokEnd, this.start)) : e === N._else || e === N.semi || e === N.eof || e === N.parenR || e === N.arrow ? !0 : e === N.braceL ? t === W.b_stat : e === N._var || e === N._const || e === N.name ? !1 : !this.exprAllowed;
}, hr$1.inGeneratorContext = function() {
	for (var e = this.context.length - 1; e >= 1; e--) {
		var t = this.context[e];
		if (t.token === `function`) return t.generator;
	}
	return !1;
}, hr$1.updateContext = function(e) {
	var t, n = this.type;
	n.keyword && e === N.dot ? this.exprAllowed = !1 : (t = n.updateContext) ? t.call(this, e) : this.exprAllowed = n.beforeExpr;
}, hr$1.overrideContext = function(e) {
	this.curContext() !== e && (this.context[this.context.length - 1] = e);
}, N.parenR.updateContext = N.braceR.updateContext = function() {
	if (this.context.length === 1) this.exprAllowed = !0;
	else {
		var e = this.context.pop();
		e === W.b_stat && this.curContext().token === `function` && (e = this.context.pop()), this.exprAllowed = !e.isExpr;
	}
}, N.braceL.updateContext = function(e) {
	this.context.push(this.braceIsBlock(e) ? W.b_stat : W.b_expr), this.exprAllowed = !0;
}, N.dollarBraceL.updateContext = function() {
	this.context.push(W.b_tmpl), this.exprAllowed = !0;
}, N.parenL.updateContext = function(e) {
	var t = e === N._if || e === N._for || e === N._with || e === N._while;
	this.context.push(t ? W.p_stat : W.p_expr), this.exprAllowed = !0;
}, N.incDec.updateContext = function() {}, N._function.updateContext = N._class.updateContext = function(e) {
	e.beforeExpr && e !== N._else && (e !== N.semi || this.curContext() === W.p_stat) && !(e === N._return && P.test(this.input.slice(this.lastTokEnd, this.start))) && (e !== N.colon && e !== N.braceL || this.curContext() !== W.b_stat) ? this.context.push(W.f_expr) : this.context.push(W.f_stat), this.exprAllowed = !1;
}, N.colon.updateContext = function() {
	this.curContext().token === `function` && this.context.pop(), this.exprAllowed = !0;
}, N.backQuote.updateContext = function() {
	this.curContext() === W.q_tmpl ? this.context.pop() : this.context.push(W.q_tmpl), this.exprAllowed = !1;
}, N.star.updateContext = function(e) {
	if (e === N._function) {
		var t = this.context.length - 1;
		this.context[t] === W.f_expr ? this.context[t] = W.f_expr_gen : this.context[t] = W.f_gen;
	}
	this.exprAllowed = !0;
}, N.name.updateContext = function(e) {
	var t = !1;
	this.options.ecmaVersion >= 6 && e !== N.dot && (this.value === `of` && !this.exprAllowed || this.value === `yield` && this.inGeneratorContext()) && (t = !0), this.exprAllowed = t;
};
var G = R.prototype;
G.checkPropClash = function(e, t, n) {
	if (!(this.options.ecmaVersion >= 9 && e.type === `SpreadElement`) && !(this.options.ecmaVersion >= 6 && (e.computed || e.method || e.shorthand))) {
		var r = e.key, i;
		switch (r.type) {
			case `Identifier`:
				i = r.name;
				break;
			case `Literal`:
				i = String(r.value);
				break;
			default: return;
		}
		var a = e.kind;
		if (this.options.ecmaVersion >= 6) i === `__proto__` && a === `init` && (t.proto && (n ? n.doubleProto < 0 && (n.doubleProto = r.start) : this.raiseRecoverable(r.start, `Redefinition of __proto__ property`)), t.proto = !0);
		else {
			i = `$` + i;
			var o = t[i];
			o ? (a === `init` ? this.strict && o.init || o.get || o.set : o.init || o[a]) && this.raiseRecoverable(r.start, `Redefinition of property`) : o = t[i] = {
				init: !1,
				get: !1,
				set: !1
			}, o[a] = !0;
		}
	}
}, G.parseExpression = function(e, t) {
	var n = this;
	return this.catchStackOverflow(function() {
		var r = n.start, i = n.startLoc, a = n.parseMaybeAssign(e, t);
		if (n.type === N.comma) {
			var o = n.startNodeAt(r, i);
			for (o.expressions = [a]; n.eat(N.comma);) o.expressions.push(n.parseMaybeAssign(e, t));
			return n.finishNode(o, `SequenceExpression`);
		}
		return a;
	});
}, G.parseMaybeAssign = function(e, t, n) {
	if (this.isContextual(`yield`)) {
		if (this.inGenerator) return this.parseYield(e);
		this.exprAllowed = !1;
	}
	var r = !1, i = -1, a = -1, o = -1;
	t ? (i = t.parenthesizedAssign, a = t.trailingComma, o = t.doubleProto, t.parenthesizedAssign = t.trailingComma = -1) : (t = new or$1(), r = !0);
	var s = this.start, c = this.startLoc;
	(this.type === N.parenL || this.type === N.name) && (this.potentialArrowAt = this.start, this.potentialArrowInForAwait = e === `await`);
	var l = this.parseMaybeConditional(e, t);
	if (n && (l = n.call(this, l, s, c)), this.type.isAssign) {
		var u = this.startNodeAt(s, c);
		return u.operator = this.value, this.type === N.eq && (l = this.toAssignable(l, !1, t)), r || (t.parenthesizedAssign = t.trailingComma = -1, t.shorthandAssign >= l.start && (t.shorthandAssign = -1), t.doubleProto >= l.start && (t.doubleProto = -1)), this.type === N.eq ? this.checkLValPattern(l) : this.checkLValSimple(l), u.left = l, this.next(), u.right = this.parseMaybeAssign(e), o > -1 && (t.doubleProto = o), this.finishNode(u, `AssignmentExpression`);
	}
	return r && this.checkExpressionErrors(t, !0), i > -1 && (t.parenthesizedAssign = i), a > -1 && (t.trailingComma = a), l;
}, G.parseMaybeConditional = function(e, t) {
	var n = this.start, r = this.startLoc, i = this.parseExprOps(e, t);
	if (this.checkExpressionErrors(t)) return i;
	if ((i.type !== `ArrowFunctionExpression` || i.start !== n) && this.eat(N.question)) {
		var a = this.startNodeAt(n, r);
		return a.test = i, a.consequent = this.parseMaybeAssign(), this.expect(N.colon), a.alternate = this.parseMaybeAssign(e), this.finishNode(a, `ConditionalExpression`);
	}
	return i;
}, G.parseExprOps = function(e, t) {
	var n = this.start, r = this.startLoc, i = this.parseMaybeUnary(t, !1, !1, e);
	return this.checkExpressionErrors(t) || i.start === n && i.type === `ArrowFunctionExpression` ? i : this.parseExprOp(i, n, r, -1, e);
}, G.parseExprOp = function(e, t, n, r, i) {
	var a = this.type.binop;
	if (a != null && (!i || this.type !== N._in) && a > r) {
		var o = this.type === N.logicalOR || this.type === N.logicalAND, s = this.type === N.coalesce;
		s && (a = N.logicalAND.binop);
		var c = this.value;
		this.next();
		var l = this.start, u = this.startLoc, d = this.parseExprOp(this.parseMaybeUnary(null, !1, !1, i), l, u, a, i), f = this.buildBinary(t, n, e, d, c, o || s);
		return (o && this.type === N.coalesce || s && (this.type === N.logicalOR || this.type === N.logicalAND)) && this.raiseRecoverable(this.start, `Logical expressions and coalesce expressions cannot be mixed. Wrap either by parentheses`), this.parseExprOp(f, t, n, r, i);
	}
	return e;
}, G.buildBinary = function(e, t, n, r, i, a) {
	r.type === `PrivateIdentifier` && this.raise(r.start, `Private identifier can only be left side of binary expression`);
	var o = this.startNodeAt(e, t);
	return o.left = n, o.operator = i, o.right = r, this.finishNode(o, a ? `LogicalExpression` : `BinaryExpression`);
}, G.parseMaybeUnary = function(e, t, n, r) {
	var i = this.start, a = this.startLoc, o;
	if (this.isContextual(`await`) && this.canAwait) o = this.parseAwait(r), t = !0;
	else if (this.type.prefix) {
		var s = this.startNode(), c = this.type === N.incDec;
		s.operator = this.value, s.prefix = !0, this.next(), s.argument = this.parseMaybeUnary(null, !0, c, r), this.checkExpressionErrors(e, !0), c ? this.checkLValSimple(s.argument) : this.strict && s.operator === `delete` && gr$1(s.argument) ? this.raiseRecoverable(s.start, `Deleting local variable in strict mode`) : s.operator === `delete` && _r$1(s.argument) ? this.raiseRecoverable(s.start, `Private fields can not be deleted`) : t = !0, o = this.finishNode(s, c ? `UpdateExpression` : `UnaryExpression`);
	} else if (!t && this.type === N.privateId) (r || this.privateNameStack.length === 0) && this.options.checkPrivateFields && this.unexpected(), o = this.parsePrivateIdent(), this.type !== N._in && this.unexpected();
	else {
		if (o = this.parseExprSubscripts(e, r), this.checkExpressionErrors(e)) return o;
		for (; this.type.postfix && !this.canInsertSemicolon();) {
			var l = this.startNodeAt(i, a);
			l.operator = this.value, l.prefix = !1, l.argument = o, this.checkLValSimple(o), this.next(), o = this.finishNode(l, `UpdateExpression`);
		}
	}
	if (!n && (o.type !== `ArrowFunctionExpression` || o.start !== i) && this.eat(N.starstar)) {
		if (t) this.unexpected(this.lastTokStart);
		else return this.buildBinary(i, a, o, this.parseMaybeUnary(null, !1, !1, r), `**`, !1);
	} else return o;
};
function gr$1(e) {
	return e.type === `Identifier` || e.type === `ParenthesizedExpression` && gr$1(e.expression);
}
function _r$1(e) {
	return e.type === `MemberExpression` && e.property.type === `PrivateIdentifier` || e.type === `ChainExpression` && _r$1(e.expression) || e.type === `ParenthesizedExpression` && _r$1(e.expression);
}
G.parseExprSubscripts = function(e, t) {
	var n = this.start, r = this.startLoc, i = -1, a = -1;
	e && (i = e.doubleProto, a = e.shorthandAssign, e.doubleProto = e.shorthandAssign = -1);
	var o = this.parseExprAtom(e, t);
	if (o.type === `ArrowFunctionExpression` && this.input.slice(this.lastTokStart, this.lastTokEnd) !== `)`) return o;
	var s = this.parseSubscripts(o, n, r, !1, t);
	return e && (s.end > o.end && (this.checkExpressionErrors(e, !0), e.parenthesizedAssign >= s.start && (e.parenthesizedAssign = -1), e.parenthesizedBind >= s.start && (e.parenthesizedBind = -1), e.trailingComma >= s.start && (e.trailingComma = -1)), i > -1 && (e.doubleProto = i), a > -1 && (e.shorthandAssign = a)), s;
}, G.parseSubscripts = function(e, t, n, r, i) {
	for (var a = this.options.ecmaVersion >= 8 && e.type === `Identifier` && e.name === `async` && this.lastTokEnd === e.end && !this.canInsertSemicolon() && e.end - e.start === 5 && this.potentialArrowAt === e.start, o = !1;;) {
		var s = this.parseSubscript(e, t, n, r, a, o, i);
		if (s.optional && (o = !0), s.end === e.end || s.type === `ArrowFunctionExpression`) {
			if (o) {
				var c = this.startNodeAt(t, n);
				c.expression = s, s = this.finishNode(c, `ChainExpression`);
			}
			return s;
		}
		e = s, a = !1;
	}
}, G.shouldParseAsyncArrow = function() {
	return !this.canInsertSemicolon() && this.eat(N.arrow);
}, G.parseSubscriptAsyncArrow = function(e, t, n, r) {
	return this.parseArrowExpression(this.startNodeAt(e, t), n, !0, r);
}, G.parseSubscript = function(e, t, n, r, i, a, o) {
	var s = this.options.ecmaVersion >= 11, c = s && this.eat(N.questionDot);
	r && c && this.raise(this.lastTokStart, `Optional chaining cannot appear in the callee of new expressions`);
	var l = this.eat(N.bracketL);
	if (l || c && this.type !== N.parenL && this.type !== N.backQuote || this.eat(N.dot)) {
		var u = this.startNodeAt(t, n);
		u.object = e, l ? (u.property = this.parseExpression(), this.expect(N.bracketR)) : u.property = this.type === N.privateId && e.type !== `Super` ? this.parsePrivateIdent() : this.parseIdent(this.options.allowReserved !== `never`), u.computed = !!l, s && (u.optional = c), e = this.finishNode(u, `MemberExpression`);
	} else if (!r && this.eat(N.parenL)) {
		var d = new or$1(), f = this.yieldPos, ee = this.awaitPos, p = this.awaitIdentPos;
		this.yieldPos = 0, this.awaitPos = 0, this.awaitIdentPos = 0;
		var te = this.parseExprList(N.parenR, this.options.ecmaVersion >= 8, !1, d);
		if (i && !c && this.shouldParseAsyncArrow()) return this.checkPatternErrors(d, !1), this.checkYieldAwaitInDefaultParams(), this.awaitIdentPos > 0 && this.raise(this.awaitIdentPos, `Cannot use 'await' as identifier inside an async function`), this.yieldPos = f, this.awaitPos = ee, this.awaitIdentPos = p, this.parseSubscriptAsyncArrow(t, n, te, o);
		this.checkExpressionErrors(d, !0), this.yieldPos = f || this.yieldPos, this.awaitPos = ee || this.awaitPos, this.awaitIdentPos = p || this.awaitIdentPos;
		var ne = this.startNodeAt(t, n);
		ne.callee = e, ne.arguments = te, s && (ne.optional = c), e = this.finishNode(ne, `CallExpression`);
	} else if (this.type === N.backQuote) {
		(c || a) && this.raise(this.start, `Optional chaining cannot appear in the tag of tagged template expressions`);
		var re = this.startNodeAt(t, n);
		re.tag = e, re.quasi = this.parseTemplate({ isTagged: !0 }), e = this.finishNode(re, `TaggedTemplateExpression`);
	}
	return e;
}, G.parseExprAtom = function(e, t, n) {
	this.type === N.slash && this.readRegexp();
	var r, i = this.potentialArrowAt === this.start;
	switch (this.type) {
		case N._super: return this.allowSuper || this.raise(this.start, `'super' keyword outside a method`), r = this.startNode(), this.next(), this.type === N.parenL && !this.allowDirectSuper && this.raise(r.start, `super() call outside constructor of a subclass`), this.type !== N.dot && this.type !== N.bracketL && this.type !== N.parenL && this.unexpected(), this.finishNode(r, `Super`);
		case N._this: return r = this.startNode(), this.next(), this.finishNode(r, `ThisExpression`);
		case N.name:
			var a = this.start, o = this.startLoc, s = this.containsEsc, c = this.parseIdent(!1);
			if (this.options.ecmaVersion >= 8 && !s && c.name === `async` && !this.canInsertSemicolon() && this.eat(N._function)) return this.overrideContext(W.f_expr), this.parseFunction(this.startNodeAt(a, o), 0, !1, !0, t);
			if (i && !this.canInsertSemicolon()) {
				if (this.eat(N.arrow)) return this.parseArrowExpression(this.startNodeAt(a, o), [c], !1, t);
				if (this.options.ecmaVersion >= 8 && c.name === `async` && this.type === N.name && !s && (!this.potentialArrowInForAwait || this.value !== `of` || this.containsEsc)) return c = this.parseIdent(!1), (this.canInsertSemicolon() || !this.eat(N.arrow)) && this.unexpected(), this.parseArrowExpression(this.startNodeAt(a, o), [c], !0, t);
			}
			return c;
		case N.regexp:
			var l = this.value;
			return r = this.parseLiteral(l.value), r.regex = {
				pattern: l.pattern,
				flags: l.flags
			}, r;
		case N.num:
		case N.string: return this.parseLiteral(this.value);
		case N._null:
		case N._true:
		case N._false: return r = this.startNode(), r.value = this.type === N._null ? null : this.type === N._true, r.raw = this.type.keyword, this.next(), this.finishNode(r, `Literal`);
		case N.parenL:
			var u = this.start, d = this.parseParenAndDistinguishExpression(i, t);
			return e && (e.parenthesizedAssign < 0 && !this.isSimpleAssignTarget(d) && (e.parenthesizedAssign = u), e.parenthesizedBind < 0 && (e.parenthesizedBind = u)), d;
		case N.bracketL: return r = this.startNode(), this.next(), r.elements = this.parseExprList(N.bracketR, !0, !0, e), this.finishNode(r, `ArrayExpression`);
		case N.braceL: return this.overrideContext(W.b_expr), this.parseObj(!1, e);
		case N._function: return r = this.startNode(), this.next(), this.parseFunction(r, 0);
		case N._class: return this.parseClass(this.startNode(), !1);
		case N._new: return this.parseNew();
		case N.backQuote: return this.parseTemplate();
		case N._import: return this.options.ecmaVersion >= 11 ? this.parseExprImport(n) : this.unexpected();
		default: return this.parseExprAtomDefault();
	}
}, G.parseExprAtomDefault = function() {
	this.unexpected();
}, G.parseExprImport = function(e) {
	var t = this.startNode();
	if (this.containsEsc && this.raiseRecoverable(this.start, `Escape sequence in keyword import`), this.next(), this.type === N.parenL && !e) return this.parseDynamicImport(t);
	if (this.type === N.dot) {
		var n = this.startNodeAt(t.start, t.loc && t.loc.start);
		return n.name = `import`, t.meta = this.finishNode(n, `Identifier`), this.parseImportMeta(t);
	}
	this.unexpected();
}, G.parseDynamicImport = function(e) {
	if (this.next(), e.source = this.parseMaybeAssign(), this.options.ecmaVersion >= 16) this.eat(N.parenR) ? e.options = null : (this.expect(N.comma), this.afterTrailingComma(N.parenR) ? e.options = null : (e.options = this.parseMaybeAssign(), this.eat(N.parenR) || (this.expect(N.comma), this.afterTrailingComma(N.parenR) || this.unexpected())));
	else if (!this.eat(N.parenR)) {
		var t = this.start;
		this.eat(N.comma) && this.eat(N.parenR) ? this.raiseRecoverable(t, `Trailing comma is not allowed in import()`) : this.unexpected(t);
	}
	return this.finishNode(e, `ImportExpression`);
}, G.parseImportMeta = function(e) {
	this.next();
	var t = this.containsEsc;
	return e.property = this.parseIdent(!0), e.property.name !== `meta` && this.raiseRecoverable(e.property.start, `The only valid meta property for import is 'import.meta'`), t && this.raiseRecoverable(e.start, `'import.meta' must not contain escaped characters`), this.options.sourceType !== `module` && !this.options.allowImportExportEverywhere && this.raiseRecoverable(e.start, `Cannot use 'import.meta' outside a module`), this.finishNode(e, `MetaProperty`);
}, G.parseLiteral = function(e) {
	var t = this.startNode();
	return t.value = e, t.raw = this.input.slice(this.start, this.end), t.raw.charCodeAt(t.raw.length - 1) === 110 && (t.bigint = t.value == null ? t.raw.slice(0, -1).replace(/_/g, ``) : t.value.toString()), this.next(), this.finishNode(t, `Literal`);
}, G.parseParenExpression = function() {
	this.expect(N.parenL);
	var e = this.parseExpression();
	return this.expect(N.parenR), e;
}, G.shouldParseArrow = function(e) {
	return !this.canInsertSemicolon();
}, G.parseParenAndDistinguishExpression = function(e, t) {
	var n = this.start, r = this.startLoc, i, a = this.options.ecmaVersion >= 8;
	if (this.options.ecmaVersion >= 6) {
		this.next();
		var o = this.start, s = this.startLoc, c = [], l = !0, u = !1, d = new or$1(), f = this.yieldPos, ee = this.awaitPos, p;
		for (this.yieldPos = 0, this.awaitPos = 0; this.type !== N.parenR;) {
			if (l ? l = !1 : this.expect(N.comma), a && this.afterTrailingComma(N.parenR, !0)) {
				u = !0;
				break;
			}
			if (this.type === N.ellipsis) {
				p = this.start, c.push(this.parseParenItem(this.parseRestBinding())), this.type === N.comma && this.raiseRecoverable(this.start, `Comma is not permitted after the rest element`);
				break;
			}
			c.push(this.parseMaybeAssign(!1, d, this.parseParenItem));
		}
		var te = this.lastTokEnd, ne = this.lastTokEndLoc;
		if (this.expect(N.parenR), e && this.shouldParseArrow(c) && this.eat(N.arrow)) return this.checkPatternErrors(d, !1), this.checkYieldAwaitInDefaultParams(), this.yieldPos = f, this.awaitPos = ee, this.parseParenArrowList(n, r, c, t);
		(!c.length || u) && this.unexpected(this.lastTokStart), p && this.unexpected(p), this.checkExpressionErrors(d, !0), this.yieldPos = f || this.yieldPos, this.awaitPos = ee || this.awaitPos, c.length > 1 ? (i = this.startNodeAt(o, s), i.expressions = c, this.finishNodeAt(i, `SequenceExpression`, te, ne)) : i = c[0];
	} else i = this.parseParenExpression();
	if (this.options.preserveParens) {
		var re = this.startNodeAt(n, r);
		return re.expression = i, this.finishNode(re, `ParenthesizedExpression`);
	}
	return i;
}, G.parseParenItem = function(e) {
	return e;
}, G.parseParenArrowList = function(e, t, n, r) {
	return this.parseArrowExpression(this.startNodeAt(e, t), n, !1, r);
};
var vr$1 = [];
G.parseNew = function() {
	this.containsEsc && this.raiseRecoverable(this.start, `Escape sequence in keyword new`);
	var e = this.startNode();
	if (this.next(), this.options.ecmaVersion >= 6 && this.type === N.dot) {
		var t = this.startNodeAt(e.start, e.loc && e.loc.start);
		t.name = `new`, e.meta = this.finishNode(t, `Identifier`), this.next();
		var n = this.containsEsc;
		return e.property = this.parseIdent(!0), e.property.name !== `target` && this.raiseRecoverable(e.property.start, `The only valid meta property for new is 'new.target'`), n && this.raiseRecoverable(e.start, `'new.target' must not contain escaped characters`), this.allowNewDotTarget || this.raiseRecoverable(e.start, `'new.target' can only be used in functions and class static block`), this.finishNode(e, `MetaProperty`);
	}
	var r = this.start, i = this.startLoc;
	return e.callee = this.parseSubscripts(this.parseExprAtom(null, !1, !0), r, i, !0, !1), e.callee.type === `Super` && this.raiseRecoverable(r, `Invalid use of 'super'`), e.arguments = this.eat(N.parenL) ? this.parseExprList(N.parenR, this.options.ecmaVersion >= 8, !1) : vr$1, this.finishNode(e, `NewExpression`);
}, G.parseTemplateElement = function(e) {
	var t = e.isTagged, n = this.startNode();
	return this.type === N.invalidTemplate ? (t || this.raiseRecoverable(this.start, `Bad escape sequence in untagged template literal`), n.value = {
		raw: this.value.replace(/\r\n?/g, `
`),
		cooked: null
	}) : n.value = {
		raw: this.input.slice(this.start, this.end).replace(/\r\n?/g, `
`),
		cooked: this.value
	}, this.next(), n.tail = this.type === N.backQuote, this.finishNode(n, `TemplateElement`);
}, G.parseTemplate = function(e) {
	e === void 0 && (e = {});
	var t = e.isTagged;
	t === void 0 && (t = !1);
	var n = this.startNode();
	this.next(), n.expressions = [];
	var r = this.parseTemplateElement({ isTagged: t });
	for (n.quasis = [r]; !r.tail;) this.type === N.eof && this.raise(this.pos, `Unterminated template literal`), this.expect(N.dollarBraceL), n.expressions.push(this.parseExpression()), this.expect(N.braceR), n.quasis.push(r = this.parseTemplateElement({ isTagged: t }));
	return this.next(), this.finishNode(n, `TemplateLiteral`);
}, G.isAsyncProp = function(e) {
	return !e.computed && e.key.type === `Identifier` && e.key.name === `async` && (this.type === N.name || this.type === N.num || this.type === N.string || this.type === N.bracketL || this.type.keyword || this.options.ecmaVersion >= 9 && this.type === N.star) && !P.test(this.input.slice(this.lastTokEnd, this.start));
}, G.parseObj = function(e, t) {
	var n = this.startNode(), r = !0, i = {};
	for (n.properties = [], this.next(); !this.eat(N.braceR);) {
		if (r) r = !1;
		else if (this.expect(N.comma), this.options.ecmaVersion >= 5 && this.afterTrailingComma(N.braceR)) break;
		var a = this.parseProperty(e, t);
		e || this.checkPropClash(a, i, t), n.properties.push(a);
	}
	return this.finishNode(n, e ? `ObjectPattern` : `ObjectExpression`);
}, G.parseProperty = function(e, t) {
	var n = this.startNode(), r, i, a, o;
	if (this.options.ecmaVersion >= 9 && this.eat(N.ellipsis)) return e ? (n.argument = this.parseIdent(!1), this.type === N.comma && this.raiseRecoverable(this.start, `Comma is not permitted after the rest element`), this.finishNode(n, `RestElement`)) : (n.argument = this.parseMaybeAssign(!1, t), this.type === N.comma && t && t.trailingComma < 0 && (t.trailingComma = this.start), this.finishNode(n, `SpreadElement`));
	this.options.ecmaVersion >= 6 && (n.method = !1, n.shorthand = !1, (e || t) && (a = this.start, o = this.startLoc), e || (r = this.eat(N.star)));
	var s = this.containsEsc;
	return this.parsePropertyName(n), !e && !s && this.options.ecmaVersion >= 8 && !r && this.isAsyncProp(n) ? (i = !0, r = this.options.ecmaVersion >= 9 && this.eat(N.star), this.parsePropertyName(n)) : i = !1, this.parsePropertyValue(n, e, r, i, a, o, t, s), this.finishNode(n, `Property`);
}, G.parseGetterSetter = function(e) {
	var t = e.key.name;
	this.parsePropertyName(e), e.value = this.parseMethod(!1), e.kind = t;
	var n = e.kind === `get` ? 0 : 1;
	if (e.value.params.length !== n) {
		var r = e.value.start;
		e.kind === `get` ? this.raiseRecoverable(r, `getter should have no params`) : this.raiseRecoverable(r, `setter should have exactly one param`);
	} else e.kind === `set` && e.value.params[0].type === `RestElement` && this.raiseRecoverable(e.value.params[0].start, `Setter cannot use rest params`);
}, G.parsePropertyValue = function(e, t, n, r, i, a, o, s) {
	(n || r) && this.type === N.colon && this.unexpected(), this.eat(N.colon) ? (e.value = t ? this.parseMaybeDefault(this.start, this.startLoc) : this.parseMaybeAssign(!1, o), e.kind = `init`) : this.options.ecmaVersion >= 6 && this.type === N.parenL ? (t && this.unexpected(), e.method = !0, e.value = this.parseMethod(n, r), e.kind = `init`) : !t && !s && this.options.ecmaVersion >= 5 && !e.computed && e.key.type === `Identifier` && (e.key.name === `get` || e.key.name === `set`) && this.type !== N.comma && this.type !== N.braceR && this.type !== N.eq ? ((n || r) && this.unexpected(), this.parseGetterSetter(e)) : this.options.ecmaVersion >= 6 && !e.computed && e.key.type === `Identifier` ? ((n || r) && this.unexpected(), this.checkUnreserved(e.key), e.key.name === `await` && !this.awaitIdentPos && (this.awaitIdentPos = i), t ? e.value = this.parseMaybeDefault(i, a, this.copyNode(e.key)) : this.type === N.eq && o ? (o.shorthandAssign < 0 && (o.shorthandAssign = this.start), e.value = this.parseMaybeDefault(i, a, this.copyNode(e.key))) : e.value = this.copyNode(e.key), e.kind = `init`, e.shorthand = !0) : this.unexpected();
}, G.parsePropertyName = function(e) {
	if (this.options.ecmaVersion >= 6) {
		if (this.eat(N.bracketL)) return e.computed = !0, e.key = this.parseMaybeAssign(), this.expect(N.bracketR), e.key;
		e.computed = !1;
	}
	return e.key = this.type === N.num || this.type === N.string ? this.parseExprAtom() : this.parseIdent(this.options.allowReserved !== `never`);
}, G.initFunction = function(e) {
	e.id = null, this.options.ecmaVersion >= 6 && (e.generator = e.expression = !1), this.options.ecmaVersion >= 8 && (e.async = !1);
}, G.parseMethod = function(e, t, n) {
	var r = this.startNode(), i = this.yieldPos, a = this.awaitPos, o = this.awaitIdentPos;
	return this.initFunction(r), this.options.ecmaVersion >= 6 && (r.generator = e), this.options.ecmaVersion >= 8 && (r.async = !!t), this.yieldPos = 0, this.awaitPos = 0, this.awaitIdentPos = 0, this.enterScope(Qn$1(t, r.generator) | Kn$1 | (n ? qn$1 : 0)), this.expect(N.parenL), r.params = this.parseBindingList(N.parenR, !1, this.options.ecmaVersion >= 8), this.checkYieldAwaitInDefaultParams(), this.parseFunctionBody(r, !1, !0, !1), this.yieldPos = i, this.awaitPos = a, this.awaitIdentPos = o, this.finishNode(r, `FunctionExpression`);
}, G.parseArrowExpression = function(e, t, n, r) {
	var i = this.yieldPos, a = this.awaitPos, o = this.awaitIdentPos;
	return this.enterScope(Qn$1(n, !1) | Wn$1), this.initFunction(e), this.options.ecmaVersion >= 8 && (e.async = !!n), this.yieldPos = 0, this.awaitPos = 0, this.awaitIdentPos = 0, e.params = this.toAssignableList(t, !0), this.parseFunctionBody(e, !0, !1, r), this.yieldPos = i, this.awaitPos = a, this.awaitIdentPos = o, this.finishNode(e, `ArrowFunctionExpression`);
}, G.parseFunctionBody = function(e, t, n, r) {
	var i = t && this.type !== N.braceL, a = this.strict, o = !1;
	if (i) e.body = this.parseMaybeAssign(r), e.expression = !0, this.checkParams(e, !1);
	else {
		var s = this.options.ecmaVersion >= 7 && !this.isSimpleParamList(e.params);
		(!a || s) && (o = this.strictDirective(this.end), o && s && this.raiseRecoverable(e.start, `Illegal 'use strict' directive in function with non-simple parameter list`));
		var c = this.labels;
		this.labels = [], o && (this.strict = !0), this.checkParams(e, !a && !o && !t && !n && this.isSimpleParamList(e.params)), this.strict && e.id && this.checkLValSimple(e.id, rr$1), e.body = this.parseBlock(!1, void 0, o && !a), e.expression = !1, this.adaptDirectivePrologue(e.body.body), this.labels = c;
	}
	this.exitScope();
}, G.isSimpleParamList = function(e) {
	for (var t = 0, n = e; t < n.length; t += 1) if (n[t].type !== `Identifier`) return !1;
	return !0;
}, G.checkParams = function(e, t) {
	for (var n = Object.create(null), r = 0, i = e.params; r < i.length; r += 1) {
		var a = i[r];
		this.checkLValInnerPattern(a, er$1, t ? null : n);
	}
}, G.parseExprList = function(e, t, n, r) {
	for (var i = [], a = !0; !this.eat(e);) {
		if (a) a = !1;
		else if (this.expect(N.comma), t && this.afterTrailingComma(e)) break;
		var o = void 0;
		n && this.type === N.comma ? o = null : this.type === N.ellipsis ? (o = this.parseSpread(r), r && this.type === N.comma && r.trailingComma < 0 && (r.trailingComma = this.start)) : o = this.parseMaybeAssign(!1, r), i.push(o);
	}
	return i;
}, G.checkUnreserved = function(e) {
	var t = e.start, n = e.end, r = e.name;
	this.inGenerator && r === `yield` && this.raiseRecoverable(t, `Cannot use 'yield' as identifier inside a generator`), this.inAsync && r === `await` && this.raiseRecoverable(t, `Cannot use 'await' as identifier inside an async function`), !(this.currentThisScope().flags & Zn$1) && r === `arguments` && this.raiseRecoverable(t, `Cannot use 'arguments' in class field initializer`), this.inClassStaticBlock && (r === `arguments` || r === `await`) && this.raise(t, `Cannot use ` + r + ` in class static initialization block`), this.keywords.test(r) && this.raise(t, `Unexpected keyword '` + r + `'`), this.options.ecmaVersion < 6 && this.input.slice(t, n).indexOf(`\\`) !== -1 || (this.strict ? this.reservedWordsStrict : this.reservedWords).test(r) && (!this.inAsync && r === `await` && this.raiseRecoverable(t, `Cannot use keyword 'await' outside an async function`), this.raiseRecoverable(t, `The keyword '` + r + `' is reserved`));
}, G.parseIdent = function(e) {
	var t = this.parseIdentNode();
	return this.next(!!e), this.finishNode(t, `Identifier`), e || (this.checkUnreserved(t), t.name === `await` && !this.awaitIdentPos && (this.awaitIdentPos = t.start)), t;
}, G.parseIdentNode = function() {
	var e = this.startNode();
	return this.type === N.name ? e.name = this.value : this.type.keyword ? (e.name = this.type.keyword, e.name !== `class` && e.name !== `function` || this.lastTokEnd === this.lastTokStart + 1 && this.input.charCodeAt(this.lastTokStart) === 46 || this.context.pop(), this.type = N.name) : this.unexpected(), e;
}, G.parsePrivateIdent = function() {
	var e = this.startNode();
	return this.type === N.privateId ? e.name = this.value : this.unexpected(), this.next(), this.finishNode(e, `PrivateIdentifier`), this.options.checkPrivateFields && (this.privateNameStack.length === 0 ? this.raise(e.start, `Private field '#` + e.name + `' must be declared in an enclosing class`) : this.privateNameStack[this.privateNameStack.length - 1].used.push(e)), e;
}, G.parseYield = function(e) {
	this.yieldPos ||= this.start;
	var t = this.startNode();
	return this.next(), this.type === N.semi || this.canInsertSemicolon() || this.type !== N.star && !this.type.startsExpr ? (t.delegate = !1, t.argument = null) : (t.delegate = this.eat(N.star), t.argument = this.parseMaybeAssign(e)), this.finishNode(t, `YieldExpression`);
}, G.parseAwait = function(e) {
	this.awaitPos ||= this.start;
	var t = this.startNode();
	return this.next(), t.argument = this.parseMaybeUnary(null, !0, !1, e), this.finishNode(t, `AwaitExpression`);
};
var yr$1 = R.prototype;
yr$1.raise = function(e, t) {
	var n = Fn$1(this.input, e);
	t += ` (` + n.line + `:` + n.column + `)`, this.sourceFile && (t += ` in ` + this.sourceFile);
	var r = SyntaxError(t);
	throw r.pos = e, r.loc = n, r.raisedAt = this.pos, r;
}, yr$1.raiseRecoverable = yr$1.raise, yr$1.curPosition = function() {
	if (this.options.locations) return new Nn$1(this.curLine, this.pos - this.lineStart);
};
var br$1 = R.prototype;
var xr$1 = function(e) {
	this.flags = e, this.var = [], this.lexical = [], this.functions = [];
};
br$1.enterScope = function(e) {
	this.scopeStack.push(new xr$1(e));
}, br$1.exitScope = function() {
	this.scopeStack.pop();
}, br$1.treatFunctionsAsVarInScope = function(e) {
	return e.flags & Vn$1 || !this.inModule && e.flags & Bn$1;
}, br$1.declareName = function(e, t, n) {
	var r = !1;
	if (t === L) {
		var i = this.currentScope();
		r = i.lexical.indexOf(e) > -1 || i.functions.indexOf(e) > -1 || i.var.indexOf(e) > -1, i.lexical.push(e), this.inModule && i.flags & Bn$1 && delete this.undefinedExports[e];
	} else if (t === nr$1) this.currentScope().lexical.push(e);
	else if (t === tr$1) {
		var a = this.currentScope();
		r = this.treatFunctionsAsVar ? a.lexical.indexOf(e) > -1 : a.lexical.indexOf(e) > -1 || a.var.indexOf(e) > -1, a.functions.push(e);
	} else for (var o = this.scopeStack.length - 1; o >= 0; --o) {
		var s = this.scopeStack[o];
		if (s.lexical.indexOf(e) > -1 && !(s.flags & Gn$1 && s.lexical[0] === e) || !this.treatFunctionsAsVarInScope(s) && s.functions.indexOf(e) > -1) {
			r = !0;
			break;
		}
		if (s.var.push(e), this.inModule && s.flags & Bn$1 && delete this.undefinedExports[e], s.flags & Zn$1) break;
	}
	r && this.raiseRecoverable(n, `Identifier '` + e + `' has already been declared`);
}, br$1.checkLocalExport = function(e) {
	this.scopeStack[0].lexical.indexOf(e.name) === -1 && this.scopeStack[0].var.indexOf(e.name) === -1 && (this.undefinedExports[e.name] = e);
}, br$1.currentScope = function() {
	return this.scopeStack[this.scopeStack.length - 1];
}, br$1.currentVarScope = function() {
	for (var e = this.scopeStack.length - 1;; e--) {
		var t = this.scopeStack[e];
		if (t.flags & (Zn$1 | Yn$1 | Jn$1)) return t;
	}
}, br$1.currentThisScope = function() {
	for (var e = this.scopeStack.length - 1;; e--) {
		var t = this.scopeStack[e];
		if (t.flags & (Zn$1 | Yn$1 | Jn$1) && !(t.flags & Wn$1)) return t;
	}
};
var Sr$1 = function(e, t, n) {
	this.type = ``, this.start = t, this.end = 0, e.options.locations && (this.loc = new Pn$1(e, n)), e.options.directSourceFile && (this.sourceFile = e.options.directSourceFile), e.options.ranges && (this.range = [t, 0]);
};
var Cr$1 = R.prototype;
Cr$1.startNode = function() {
	return new Sr$1(this, this.start, this.startLoc);
}, Cr$1.startNodeAt = function(e, t) {
	return new Sr$1(this, e, t);
};
function wr$1(e, t, n, r) {
	return e.type = t, e.end = n, this.options.locations && (e.loc.end = r), this.options.ranges && (e.range[1] = n), e;
}
Cr$1.finishNode = function(e, t) {
	return wr$1.call(this, e, t, this.lastTokEnd, this.lastTokEndLoc);
}, Cr$1.finishNodeAt = function(e, t, n, r) {
	return wr$1.call(this, e, t, n, r);
}, Cr$1.copyNode = function(e) {
	var t = new Sr$1(this, e.start, this.startLoc);
	for (var n in e) t[n] = e[n];
	return t;
};
var Tr$1 = `Berf Beria_Erfe Gara Garay Gukh Gurung_Khema Hrkt Katakana_Or_Hiragana Kawi Kirat_Rai Krai Nag_Mundari Nagm Ol_Onal Onao Sidetic Sidt Sunu Sunuwar Tai_Yo Tayo Todhri Todr Tolong_Siki Tols Tulu_Tigalari Tutg Unknown Zzzz`;
var Er$1 = `ASCII ASCII_Hex_Digit AHex Alphabetic Alpha Any Assigned Bidi_Control Bidi_C Bidi_Mirrored Bidi_M Case_Ignorable CI Cased Changes_When_Casefolded CWCF Changes_When_Casemapped CWCM Changes_When_Lowercased CWL Changes_When_NFKC_Casefolded CWKCF Changes_When_Titlecased CWT Changes_When_Uppercased CWU Dash Default_Ignorable_Code_Point DI Deprecated Dep Diacritic Dia Emoji Emoji_Component Emoji_Modifier Emoji_Modifier_Base Emoji_Presentation Extender Ext Grapheme_Base Gr_Base Grapheme_Extend Gr_Ext Hex_Digit Hex IDS_Binary_Operator IDSB IDS_Trinary_Operator IDST ID_Continue IDC ID_Start IDS Ideographic Ideo Join_Control Join_C Logical_Order_Exception LOE Lowercase Lower Math Noncharacter_Code_Point NChar Pattern_Syntax Pat_Syn Pattern_White_Space Pat_WS Quotation_Mark QMark Radical Regional_Indicator RI Sentence_Terminal STerm Soft_Dotted SD Terminal_Punctuation Term Unified_Ideograph UIdeo Uppercase Upper Variation_Selector VS White_Space space XID_Continue XIDC XID_Start XIDS`;
var Dr$1 = Er$1 + ` Extended_Pictographic`;
var Or$1 = Dr$1;
var kr$1 = Or$1 + ` EBase EComp EMod EPres ExtPict`;
var Ar$1 = kr$1;
var jr$1 = {
	9: Er$1,
	10: Dr$1,
	11: Or$1,
	12: kr$1,
	13: Ar$1,
	14: Ar$1
};
var Mr$1 = {
	9: ``,
	10: ``,
	11: ``,
	12: ``,
	13: ``,
	14: `Basic_Emoji Emoji_Keycap_Sequence RGI_Emoji_Modifier_Sequence RGI_Emoji_Flag_Sequence RGI_Emoji_Tag_Sequence RGI_Emoji_ZWJ_Sequence RGI_Emoji`
};
var Nr$1 = `Cased_Letter LC Close_Punctuation Pe Connector_Punctuation Pc Control Cc cntrl Currency_Symbol Sc Dash_Punctuation Pd Decimal_Number Nd digit Enclosing_Mark Me Final_Punctuation Pf Format Cf Initial_Punctuation Pi Letter L Letter_Number Nl Line_Separator Zl Lowercase_Letter Ll Mark M Combining_Mark Math_Symbol Sm Modifier_Letter Lm Modifier_Symbol Sk Nonspacing_Mark Mn Number N Open_Punctuation Ps Other C Other_Letter Lo Other_Number No Other_Punctuation Po Other_Symbol So Paragraph_Separator Zp Private_Use Co Punctuation P punct Separator Z Space_Separator Zs Spacing_Mark Mc Surrogate Cs Symbol S Titlecase_Letter Lt Unassigned Cn Uppercase_Letter Lu`;
var Pr$1 = `Adlam Adlm Ahom Anatolian_Hieroglyphs Hluw Arabic Arab Armenian Armn Avestan Avst Balinese Bali Bamum Bamu Bassa_Vah Bass Batak Batk Bengali Beng Bhaiksuki Bhks Bopomofo Bopo Brahmi Brah Braille Brai Buginese Bugi Buhid Buhd Canadian_Aboriginal Cans Carian Cari Caucasian_Albanian Aghb Chakma Cakm Cham Cham Cherokee Cher Common Zyyy Coptic Copt Qaac Cuneiform Xsux Cypriot Cprt Cyrillic Cyrl Deseret Dsrt Devanagari Deva Duployan Dupl Egyptian_Hieroglyphs Egyp Elbasan Elba Ethiopic Ethi Georgian Geor Glagolitic Glag Gothic Goth Grantha Gran Greek Grek Gujarati Gujr Gurmukhi Guru Han Hani Hangul Hang Hanunoo Hano Hatran Hatr Hebrew Hebr Hiragana Hira Imperial_Aramaic Armi Inherited Zinh Qaai Inscriptional_Pahlavi Phli Inscriptional_Parthian Prti Javanese Java Kaithi Kthi Kannada Knda Katakana Kana Kayah_Li Kali Kharoshthi Khar Khmer Khmr Khojki Khoj Khudawadi Sind Lao Laoo Latin Latn Lepcha Lepc Limbu Limb Linear_A Lina Linear_B Linb Lisu Lisu Lycian Lyci Lydian Lydi Mahajani Mahj Malayalam Mlym Mandaic Mand Manichaean Mani Marchen Marc Masaram_Gondi Gonm Meetei_Mayek Mtei Mende_Kikakui Mend Meroitic_Cursive Merc Meroitic_Hieroglyphs Mero Miao Plrd Modi Mongolian Mong Mro Mroo Multani Mult Myanmar Mymr Nabataean Nbat New_Tai_Lue Talu Newa Newa Nko Nkoo Nushu Nshu Ogham Ogam Ol_Chiki Olck Old_Hungarian Hung Old_Italic Ital Old_North_Arabian Narb Old_Permic Perm Old_Persian Xpeo Old_South_Arabian Sarb Old_Turkic Orkh Oriya Orya Osage Osge Osmanya Osma Pahawh_Hmong Hmng Palmyrene Palm Pau_Cin_Hau Pauc Phags_Pa Phag Phoenician Phnx Psalter_Pahlavi Phlp Rejang Rjng Runic Runr Samaritan Samr Saurashtra Saur Sharada Shrd Shavian Shaw Siddham Sidd SignWriting Sgnw Sinhala Sinh Sora_Sompeng Sora Soyombo Soyo Sundanese Sund Syloti_Nagri Sylo Syriac Syrc Tagalog Tglg Tagbanwa Tagb Tai_Le Tale Tai_Tham Lana Tai_Viet Tavt Takri Takr Tamil Taml Tangut Tang Telugu Telu Thaana Thaa Thai Thai Tibetan Tibt Tifinagh Tfng Tirhuta Tirh Ugaritic Ugar Vai Vaii Warang_Citi Wara Yi Yiii Zanabazar_Square Zanb`;
var Fr$1 = Pr$1 + ` Dogra Dogr Gunjala_Gondi Gong Hanifi_Rohingya Rohg Makasar Maka Medefaidrin Medf Old_Sogdian Sogo Sogdian Sogd`;
var Ir$1 = Fr$1 + ` Elymaic Elym Nandinagari Nand Nyiakeng_Puachue_Hmong Hmnp Wancho Wcho`;
var Lr$1 = Ir$1 + ` Chorasmian Chrs Diak Dives_Akuru Khitan_Small_Script Kits Yezi Yezidi`;
var Rr$1 = Lr$1 + ` Cypro_Minoan Cpmn Old_Uyghur Ougr Tangsa Tnsa Toto Vithkuqi Vith`;
var zr$1 = {
	9: Pr$1,
	10: Fr$1,
	11: Ir$1,
	12: Lr$1,
	13: Rr$1,
	14: Rr$1 + ` ` + Tr$1
};
var Br$1 = {};
function Vr$1(e) {
	var t = Br$1[e] = {
		binary: jn$1(jr$1[e] + ` ` + Nr$1),
		binaryOfStrings: jn$1(Mr$1[e]),
		nonBinary: {
			General_Category: jn$1(Nr$1),
			Script: jn$1(zr$1[e])
		}
	};
	t.nonBinary.Script_Extensions = t.nonBinary.Script, t.nonBinary.gc = t.nonBinary.General_Category, t.nonBinary.sc = t.nonBinary.Script, t.nonBinary.scx = t.nonBinary.Script_Extensions;
}
for (var Hr$1 = 0, Ur$1 = [
	9,
	10,
	11,
	12,
	13,
	14
]; Hr$1 < Ur$1.length; Hr$1 += 1) {
	var Wr$1 = Ur$1[Hr$1];
	Vr$1(Wr$1);
}
var K = R.prototype;
var Gr$1 = function(e, t) {
	this.parent = e, this.base = t || this;
};
Gr$1.prototype.separatedFrom = function(e) {
	for (var t = this; t; t = t.parent) for (var n = e; n; n = n.parent) if (t.base === n.base && t !== n) return !0;
	return !1;
}, Gr$1.prototype.sibling = function() {
	return new Gr$1(this.parent, this.base);
};
var q$1 = function(e) {
	this.parser = e, this.validFlags = `gim` + (e.options.ecmaVersion >= 6 ? `uy` : ``) + (e.options.ecmaVersion >= 9 ? `s` : ``) + (e.options.ecmaVersion >= 13 ? `d` : ``) + (e.options.ecmaVersion >= 15 ? `v` : ``), this.unicodeProperties = Br$1[e.options.ecmaVersion >= 14 ? 14 : e.options.ecmaVersion], this.source = ``, this.flags = ``, this.start = 0, this.switchU = !1, this.switchV = !1, this.switchN = !1, this.pos = 0, this.lastIntValue = 0, this.lastStringValue = ``, this.lastAssertionIsQuantifiable = !1, this.numCapturingParens = 0, this.maxBackReference = 0, this.groupNames = Object.create(null), this.backReferenceNames = [], this.branchID = null;
};
q$1.prototype.reset = function(e, t, n) {
	var r = n.indexOf(`v`) !== -1, i = n.indexOf(`u`) !== -1;
	this.start = e | 0, this.source = t + ``, this.flags = n, r && this.parser.options.ecmaVersion >= 15 ? (this.switchU = !0, this.switchV = !0, this.switchN = !0) : (this.switchU = i && this.parser.options.ecmaVersion >= 6, this.switchV = !1, this.switchN = i && this.parser.options.ecmaVersion >= 9);
}, q$1.prototype.raise = function(e) {
	this.parser.raiseRecoverable(this.start, `Invalid regular expression: /` + this.source + `/: ` + e);
}, q$1.prototype.at = function(e, t) {
	t === void 0 && (t = !1);
	var n = this.source, r = n.length;
	if (e >= r) return -1;
	var i = n.charCodeAt(e);
	if (!(t || this.switchU) || i <= 55295 || i >= 57344 || e + 1 >= r) return i;
	var a = n.charCodeAt(e + 1);
	return a >= 56320 && a <= 57343 ? (i << 10) + a - 56613888 : i;
}, q$1.prototype.nextIndex = function(e, t) {
	t === void 0 && (t = !1);
	var n = this.source, r = n.length;
	if (e >= r) return r;
	var i = n.charCodeAt(e), a;
	return !(t || this.switchU) || i <= 55295 || i >= 57344 || e + 1 >= r || (a = n.charCodeAt(e + 1)) < 56320 || a > 57343 ? e + 1 : e + 2;
}, q$1.prototype.current = function(e) {
	return e === void 0 && (e = !1), this.at(this.pos, e);
}, q$1.prototype.lookahead = function(e) {
	return e === void 0 && (e = !1), this.at(this.nextIndex(this.pos, e), e);
}, q$1.prototype.advance = function(e) {
	e === void 0 && (e = !1), this.pos = this.nextIndex(this.pos, e);
}, q$1.prototype.eat = function(e, t) {
	return t === void 0 && (t = !1), this.current(t) === e && (this.advance(t), !0);
}, q$1.prototype.eatChars = function(e, t) {
	t === void 0 && (t = !1);
	for (var n = this.pos, r = 0, i = e; r < i.length; r += 1) {
		var a = i[r], o = this.at(n, t);
		if (o === -1 || o !== a) return !1;
		n = this.nextIndex(n, t);
	}
	return this.pos = n, !0;
}, K.validateRegExpFlags = function(e) {
	for (var t = e.validFlags, n = e.flags, r = !1, i = !1, a = 0; a < n.length; a++) {
		var o = n.charAt(a);
		t.indexOf(o) === -1 && this.raise(e.start, `Invalid regular expression flag`), n.indexOf(o, a + 1) > -1 && this.raise(e.start, `Duplicate regular expression flag`), o === `u` && (r = !0), o === `v` && (i = !0);
	}
	this.options.ecmaVersion >= 15 && r && i && this.raise(e.start, `Invalid regular expression flag`);
};
function Kr$1(e) {
	for (var t in e) return !0;
	return !1;
}
K.validateRegExpPattern = function(e) {
	this.regexp_pattern(e), !e.switchN && this.options.ecmaVersion >= 9 && Kr$1(e.groupNames) && (e.switchN = !0, this.regexp_pattern(e));
}, K.regexp_pattern = function(e) {
	e.pos = 0, e.lastIntValue = 0, e.lastStringValue = ``, e.lastAssertionIsQuantifiable = !1, e.numCapturingParens = 0, e.maxBackReference = 0, e.groupNames = Object.create(null), e.backReferenceNames.length = 0, e.branchID = null, this.regexp_disjunction(e), e.pos !== e.source.length && (e.eat(41) && e.raise(`Unmatched ')'`), (e.eat(93) || e.eat(125)) && e.raise(`Lone quantifier brackets`)), e.maxBackReference > e.numCapturingParens && e.raise(`Invalid escape`);
	for (var t = 0, n = e.backReferenceNames; t < n.length; t += 1) {
		var r = n[t];
		e.groupNames[r] || e.raise(`Invalid named capture referenced`);
	}
}, K.regexp_disjunction = function(e) {
	var t = this.options.ecmaVersion >= 16;
	for (t && (e.branchID = new Gr$1(e.branchID, null)), this.regexp_alternative(e); e.eat(124);) t && (e.branchID = e.branchID.sibling()), this.regexp_alternative(e);
	t && (e.branchID = e.branchID.parent), this.regexp_eatQuantifier(e, !0) && e.raise(`Nothing to repeat`), e.eat(123) && e.raise(`Lone quantifier brackets`);
}, K.regexp_alternative = function(e) {
	for (; e.pos < e.source.length && this.regexp_eatTerm(e););
}, K.regexp_eatTerm = function(e) {
	return this.regexp_eatAssertion(e) ? (e.lastAssertionIsQuantifiable && this.regexp_eatQuantifier(e) && e.switchU && e.raise(`Invalid quantifier`), !0) : (e.switchU ? this.regexp_eatAtom(e) : this.regexp_eatExtendedAtom(e)) ? (this.regexp_eatQuantifier(e), !0) : !1;
}, K.regexp_eatAssertion = function(e) {
	var t = e.pos;
	if (e.lastAssertionIsQuantifiable = !1, e.eat(94) || e.eat(36)) return !0;
	if (e.eat(92)) {
		if (e.eat(66) || e.eat(98)) return !0;
		e.pos = t;
	}
	if (e.eat(40) && e.eat(63)) {
		var n = !1;
		if (this.options.ecmaVersion >= 9 && (n = e.eat(60)), e.eat(61) || e.eat(33)) return this.regexp_disjunction(e), e.eat(41) || e.raise(`Unterminated group`), e.lastAssertionIsQuantifiable = !n, !0;
	}
	return e.pos = t, !1;
}, K.regexp_eatQuantifier = function(e, t) {
	return t === void 0 && (t = !1), this.regexp_eatQuantifierPrefix(e, t) ? (e.eat(63), !0) : !1;
}, K.regexp_eatQuantifierPrefix = function(e, t) {
	return e.eat(42) || e.eat(43) || e.eat(63) || this.regexp_eatBracedQuantifier(e, t);
}, K.regexp_eatBracedQuantifier = function(e, t) {
	var n = e.pos;
	if (e.eat(123)) {
		var r = 0, i = -1;
		if (this.regexp_eatDecimalDigits(e) && (r = e.lastIntValue, e.eat(44) && this.regexp_eatDecimalDigits(e) && (i = e.lastIntValue), e.eat(125))) return i !== -1 && i < r && !t && e.raise(`numbers out of order in {} quantifier`), !0;
		e.switchU && !t && e.raise(`Incomplete quantifier`), e.pos = n;
	}
	return !1;
}, K.regexp_eatAtom = function(e) {
	return this.regexp_eatPatternCharacters(e) || e.eat(46) || this.regexp_eatReverseSolidusAtomEscape(e) || this.regexp_eatCharacterClass(e) || this.regexp_eatUncapturingGroup(e) || this.regexp_eatCapturingGroup(e);
}, K.regexp_eatReverseSolidusAtomEscape = function(e) {
	var t = e.pos;
	if (e.eat(92)) {
		if (this.regexp_eatAtomEscape(e)) return !0;
		e.pos = t;
	}
	return !1;
}, K.regexp_eatUncapturingGroup = function(e) {
	var t = e.pos;
	if (e.eat(40)) {
		if (e.eat(63)) {
			if (this.options.ecmaVersion >= 16) {
				var n = this.regexp_eatModifiers(e), r = e.eat(45);
				if (n || r) {
					for (var i = 0; i < n.length; i++) {
						var a = n.charAt(i);
						n.indexOf(a, i + 1) > -1 && e.raise(`Duplicate regular expression modifiers`);
					}
					if (r) {
						var o = this.regexp_eatModifiers(e);
						!n && !o && e.current() === 58 && e.raise(`Invalid regular expression modifiers`);
						for (var s = 0; s < o.length; s++) {
							var c = o.charAt(s);
							(o.indexOf(c, s + 1) > -1 || n.indexOf(c) > -1) && e.raise(`Duplicate regular expression modifiers`);
						}
					}
				}
			}
			if (e.eat(58)) {
				if (this.regexp_disjunction(e), e.eat(41)) return !0;
				e.raise(`Unterminated group`);
			}
		}
		e.pos = t;
	}
	return !1;
}, K.regexp_eatCapturingGroup = function(e) {
	if (e.eat(40)) {
		if (this.options.ecmaVersion >= 9 ? this.regexp_groupSpecifier(e) : e.current() === 63 && e.raise(`Invalid group`), this.regexp_disjunction(e), e.eat(41)) return e.numCapturingParens += 1, !0;
		e.raise(`Unterminated group`);
	}
	return !1;
}, K.regexp_eatModifiers = function(e) {
	for (var t = ``, n = 0; (n = e.current()) !== -1 && qr$1(n);) t += I(n), e.advance();
	return t;
};
function qr$1(e) {
	return e === 105 || e === 109 || e === 115;
}
K.regexp_eatExtendedAtom = function(e) {
	return e.eat(46) || this.regexp_eatReverseSolidusAtomEscape(e) || this.regexp_eatCharacterClass(e) || this.regexp_eatUncapturingGroup(e) || this.regexp_eatCapturingGroup(e) || this.regexp_eatInvalidBracedQuantifier(e) || this.regexp_eatExtendedPatternCharacter(e);
}, K.regexp_eatInvalidBracedQuantifier = function(e) {
	return this.regexp_eatBracedQuantifier(e, !0) && e.raise(`Nothing to repeat`), !1;
}, K.regexp_eatSyntaxCharacter = function(e) {
	var t = e.current();
	return Jr$1(t) ? (e.lastIntValue = t, e.advance(), !0) : !1;
};
function Jr$1(e) {
	return e === 36 || e >= 40 && e <= 43 || e === 46 || e === 63 || e >= 91 && e <= 94 || e >= 123 && e <= 125;
}
K.regexp_eatPatternCharacters = function(e) {
	for (var t = e.pos, n = 0; (n = e.current()) !== -1 && !Jr$1(n);) e.advance();
	return e.pos !== t;
}, K.regexp_eatExtendedPatternCharacter = function(e) {
	var t = e.current();
	return t !== -1 && t !== 36 && !(t >= 40 && t <= 43) && t !== 46 && t !== 63 && t !== 91 && t !== 94 && t !== 124 && (e.advance(), !0);
}, K.regexp_groupSpecifier = function(e) {
	if (e.eat(63)) {
		this.regexp_eatGroupName(e) || e.raise(`Invalid group`);
		var t = this.options.ecmaVersion >= 16, n = e.groupNames[e.lastStringValue];
		if (n) {
			if (t) for (var r = 0, i = n; r < i.length; r += 1) i[r].separatedFrom(e.branchID) || e.raise(`Duplicate capture group name`);
			else e.raise(`Duplicate capture group name`);
		}
		t ? (n || (e.groupNames[e.lastStringValue] = [])).push(e.branchID) : e.groupNames[e.lastStringValue] = !0;
	}
}, K.regexp_eatGroupName = function(e) {
	if (e.lastStringValue = ``, e.eat(60)) {
		if (this.regexp_eatRegExpIdentifierName(e) && e.eat(62)) return !0;
		e.raise(`Invalid capture group name`);
	}
	return !1;
}, K.regexp_eatRegExpIdentifierName = function(e) {
	if (e.lastStringValue = ``, this.regexp_eatRegExpIdentifierStart(e)) {
		for (e.lastStringValue += I(e.lastIntValue); this.regexp_eatRegExpIdentifierPart(e);) e.lastStringValue += I(e.lastIntValue);
		return !0;
	}
	return !1;
}, K.regexp_eatRegExpIdentifierStart = function(e) {
	var t = e.pos, n = this.options.ecmaVersion >= 11, r = e.current(n);
	return e.advance(n), r === 92 && this.regexp_eatRegExpUnicodeEscapeSequence(e, n) && (r = e.lastIntValue), Yr$1(r) ? (e.lastIntValue = r, !0) : (e.pos = t, !1);
};
function Yr$1(e) {
	return E(e, !0) || e === 36 || e === 95;
}
K.regexp_eatRegExpIdentifierPart = function(e) {
	var t = e.pos, n = this.options.ecmaVersion >= 11, r = e.current(n);
	return e.advance(n), r === 92 && this.regexp_eatRegExpUnicodeEscapeSequence(e, n) && (r = e.lastIntValue), Xr$1(r) ? (e.lastIntValue = r, !0) : (e.pos = t, !1);
};
function Xr$1(e) {
	return D(e, !0) || e === 36 || e === 95 || e === 8204 || e === 8205;
}
K.regexp_eatAtomEscape = function(e) {
	return this.regexp_eatBackReference(e) || this.regexp_eatCharacterClassEscape(e) || this.regexp_eatCharacterEscape(e) || e.switchN && this.regexp_eatKGroupName(e) ? !0 : (e.switchU && (e.current() === 99 && e.raise(`Invalid unicode escape`), e.raise(`Invalid escape`)), !1);
}, K.regexp_eatBackReference = function(e) {
	var t = e.pos;
	if (this.regexp_eatDecimalEscape(e)) {
		var n = e.lastIntValue;
		if (e.switchU) return n > e.maxBackReference && (e.maxBackReference = n), !0;
		if (n <= e.numCapturingParens) return !0;
		e.pos = t;
	}
	return !1;
}, K.regexp_eatKGroupName = function(e) {
	if (e.eat(107)) {
		if (this.regexp_eatGroupName(e)) return e.backReferenceNames.push(e.lastStringValue), !0;
		e.raise(`Invalid named reference`);
	}
	return !1;
}, K.regexp_eatCharacterEscape = function(e) {
	return this.regexp_eatControlEscape(e) || this.regexp_eatCControlLetter(e) || this.regexp_eatZero(e) || this.regexp_eatHexEscapeSequence(e) || this.regexp_eatRegExpUnicodeEscapeSequence(e, !1) || !e.switchU && this.regexp_eatLegacyOctalEscapeSequence(e) || this.regexp_eatIdentityEscape(e);
}, K.regexp_eatCControlLetter = function(e) {
	var t = e.pos;
	if (e.eat(99)) {
		if (this.regexp_eatControlLetter(e)) return !0;
		e.pos = t;
	}
	return !1;
}, K.regexp_eatZero = function(e) {
	return e.current() === 48 && !oi$1(e.lookahead()) && (e.lastIntValue = 0, e.advance(), !0);
}, K.regexp_eatControlEscape = function(e) {
	var t = e.current();
	return t === 116 ? (e.lastIntValue = 9, e.advance(), !0) : t === 110 ? (e.lastIntValue = 10, e.advance(), !0) : t === 118 ? (e.lastIntValue = 11, e.advance(), !0) : t === 102 ? (e.lastIntValue = 12, e.advance(), !0) : t === 114 && (e.lastIntValue = 13, e.advance(), !0);
}, K.regexp_eatControlLetter = function(e) {
	var t = e.current();
	return Zr$1(t) ? (e.lastIntValue = t % 32, e.advance(), !0) : !1;
};
function Zr$1(e) {
	return e >= 65 && e <= 90 || e >= 97 && e <= 122;
}
K.regexp_eatRegExpUnicodeEscapeSequence = function(e, t) {
	t === void 0 && (t = !1);
	var n = e.pos, r = t || e.switchU;
	if (e.eat(117)) {
		if (this.regexp_eatFixedHexDigits(e, 4)) {
			var i = e.lastIntValue;
			if (r && i >= 55296 && i <= 56319) {
				var a = e.pos;
				if (e.eat(92) && e.eat(117) && this.regexp_eatFixedHexDigits(e, 4)) {
					var o = e.lastIntValue;
					if (o >= 56320 && o <= 57343) return e.lastIntValue = (i - 55296) * 1024 + (o - 56320) + 65536, !0;
				}
				e.pos = a, e.lastIntValue = i;
			}
			return !0;
		}
		if (r && e.eat(123) && this.regexp_eatHexDigits(e) && e.eat(125) && Qr$1(e.lastIntValue)) return !0;
		r && e.raise(`Invalid unicode escape`), e.pos = n;
	}
	return !1;
};
function Qr$1(e) {
	return e >= 0 && e <= 1114111;
}
K.regexp_eatIdentityEscape = function(e) {
	if (e.switchU) return this.regexp_eatSyntaxCharacter(e) ? !0 : e.eat(47) ? (e.lastIntValue = 47, !0) : !1;
	var t = e.current();
	return t !== 99 && (!e.switchN || t !== 107) && (e.lastIntValue = t, e.advance(), !0);
}, K.regexp_eatDecimalEscape = function(e) {
	e.lastIntValue = 0;
	var t = e.current();
	if (t >= 49 && t <= 57) {
		do
			e.lastIntValue = 10 * e.lastIntValue + (t - 48), e.advance();
		while ((t = e.current()) >= 48 && t <= 57);
		return !0;
	}
	return !1;
};
var $r$1 = 0;
var J$1 = 1;
var Y$1 = 2;
K.regexp_eatCharacterClassEscape = function(e) {
	var t = e.current();
	if (ei$1(t)) return e.lastIntValue = -1, e.advance(), J$1;
	var n = !1;
	if (e.switchU && this.options.ecmaVersion >= 9 && ((n = t === 80) || t === 112)) {
		e.lastIntValue = -1, e.advance();
		var r;
		if (e.eat(123) && (r = this.regexp_eatUnicodePropertyValueExpression(e)) && e.eat(125)) return n && r === Y$1 && e.raise(`Invalid property name`), r;
		e.raise(`Invalid property name`);
	}
	return $r$1;
};
function ei$1(e) {
	return e === 100 || e === 68 || e === 115 || e === 83 || e === 119 || e === 87;
}
K.regexp_eatUnicodePropertyValueExpression = function(e) {
	var t = e.pos;
	if (this.regexp_eatUnicodePropertyName(e) && e.eat(61)) {
		var n = e.lastStringValue;
		if (this.regexp_eatUnicodePropertyValue(e)) {
			var r = e.lastStringValue;
			return this.regexp_validateUnicodePropertyNameAndValue(e, n, r), J$1;
		}
	}
	if (e.pos = t, this.regexp_eatLoneUnicodePropertyNameOrValue(e)) {
		var i = e.lastStringValue;
		return this.regexp_validateUnicodePropertyNameOrValue(e, i);
	}
	return $r$1;
}, K.regexp_validateUnicodePropertyNameAndValue = function(e, t, n) {
	On$1(e.unicodeProperties.nonBinary, t) || e.raise(`Invalid property name`), e.unicodeProperties.nonBinary[t].test(n) || e.raise(`Invalid property value`);
}, K.regexp_validateUnicodePropertyNameOrValue = function(e, t) {
	if (e.unicodeProperties.binary.test(t)) return J$1;
	if (e.switchV && e.unicodeProperties.binaryOfStrings.test(t)) return Y$1;
	e.raise(`Invalid property name`);
}, K.regexp_eatUnicodePropertyName = function(e) {
	var t = 0;
	for (e.lastStringValue = ``; ti$1(t = e.current());) e.lastStringValue += I(t), e.advance();
	return e.lastStringValue !== ``;
};
function ti$1(e) {
	return Zr$1(e) || e === 95;
}
K.regexp_eatUnicodePropertyValue = function(e) {
	var t = 0;
	for (e.lastStringValue = ``; ni$1(t = e.current());) e.lastStringValue += I(t), e.advance();
	return e.lastStringValue !== ``;
};
function ni$1(e) {
	return ti$1(e) || oi$1(e);
}
K.regexp_eatLoneUnicodePropertyNameOrValue = function(e) {
	return this.regexp_eatUnicodePropertyValue(e);
}, K.regexp_eatCharacterClass = function(e) {
	if (e.eat(91)) {
		var t = e.eat(94), n = this.regexp_classContents(e);
		return e.eat(93) || e.raise(`Unterminated character class`), t && n === Y$1 && e.raise(`Negated character class may contain strings`), !0;
	}
	return !1;
}, K.regexp_classContents = function(e) {
	return e.current() === 93 ? J$1 : e.switchV ? this.regexp_classSetExpression(e) : (this.regexp_nonEmptyClassRanges(e), J$1);
}, K.regexp_nonEmptyClassRanges = function(e) {
	for (; this.regexp_eatClassAtom(e);) {
		var t = e.lastIntValue;
		if (e.eat(45) && this.regexp_eatClassAtom(e)) {
			var n = e.lastIntValue;
			e.switchU && (t === -1 || n === -1) && e.raise(`Invalid character class`), t !== -1 && n !== -1 && t > n && e.raise(`Range out of order in character class`);
		}
	}
}, K.regexp_eatClassAtom = function(e) {
	var t = e.pos;
	if (e.eat(92)) {
		if (this.regexp_eatClassEscape(e)) return !0;
		if (e.switchU) {
			var n = e.current();
			(n === 99 || li$1(n)) && e.raise(`Invalid class escape`), e.raise(`Invalid escape`);
		}
		e.pos = t;
	}
	var r = e.current();
	return r !== 93 && (e.lastIntValue = r, e.advance(), !0);
}, K.regexp_eatClassEscape = function(e) {
	var t = e.pos;
	if (e.eat(98)) return e.lastIntValue = 8, !0;
	if (e.switchU && e.eat(45)) return e.lastIntValue = 45, !0;
	if (!e.switchU && e.eat(99)) {
		if (this.regexp_eatClassControlLetter(e)) return !0;
		e.pos = t;
	}
	return this.regexp_eatCharacterClassEscape(e) || this.regexp_eatCharacterEscape(e);
}, K.regexp_classSetExpression = function(e) {
	var t = J$1, n;
	if (!this.regexp_eatClassSetRange(e)) {
		if (n = this.regexp_eatClassSetOperand(e)) {
			n === Y$1 && (t = Y$1);
			for (var r = e.pos; e.eatChars([38, 38]);) e.current() !== 38 && (n = this.regexp_eatClassSetOperand(e)) ? n !== Y$1 && (t = J$1) : e.raise(`Invalid character in character class`);
			if (r !== e.pos) return t;
			for (; e.eatChars([45, 45]);) this.regexp_eatClassSetOperand(e) || e.raise(`Invalid character in character class`);
			if (r !== e.pos) return t;
		} else e.raise(`Invalid character in character class`);
	}
	for (;;) if (!this.regexp_eatClassSetRange(e)) {
		if (n = this.regexp_eatClassSetOperand(e), !n) return t;
		n === Y$1 && (t = Y$1);
	}
}, K.regexp_eatClassSetRange = function(e) {
	var t = e.pos;
	if (this.regexp_eatClassSetCharacter(e)) {
		var n = e.lastIntValue;
		if (e.eat(45) && this.regexp_eatClassSetCharacter(e)) {
			var r = e.lastIntValue;
			return n !== -1 && r !== -1 && n > r && e.raise(`Range out of order in character class`), !0;
		}
		e.pos = t;
	}
	return !1;
}, K.regexp_eatClassSetOperand = function(e) {
	return this.regexp_eatClassSetCharacter(e) ? J$1 : this.regexp_eatClassStringDisjunction(e) || this.regexp_eatNestedClass(e);
}, K.regexp_eatNestedClass = function(e) {
	var t = e.pos;
	if (e.eat(91)) {
		var n = e.eat(94), r = this.regexp_classContents(e);
		if (e.eat(93)) return n && r === Y$1 && e.raise(`Negated character class may contain strings`), r;
		e.pos = t;
	}
	if (e.eat(92)) {
		var i = this.regexp_eatCharacterClassEscape(e);
		if (i) return i;
		e.pos = t;
	}
	return null;
}, K.regexp_eatClassStringDisjunction = function(e) {
	var t = e.pos;
	if (e.eatChars([92, 113])) {
		if (e.eat(123)) {
			var n = this.regexp_classStringDisjunctionContents(e);
			if (e.eat(125)) return n;
		} else e.raise(`Invalid escape`);
		e.pos = t;
	}
	return null;
}, K.regexp_classStringDisjunctionContents = function(e) {
	for (var t = this.regexp_classString(e); e.eat(124);) this.regexp_classString(e) === Y$1 && (t = Y$1);
	return t;
}, K.regexp_classString = function(e) {
	for (var t = 0; this.regexp_eatClassSetCharacter(e);) t++;
	return t === 1 ? J$1 : Y$1;
}, K.regexp_eatClassSetCharacter = function(e) {
	var t = e.pos;
	if (e.eat(92)) return this.regexp_eatCharacterEscape(e) || this.regexp_eatClassSetReservedPunctuator(e) ? !0 : e.eat(98) ? (e.lastIntValue = 8, !0) : (e.pos = t, !1);
	var n = e.current();
	return n < 0 || n === e.lookahead() && ri$1(n) || ii$1(n) ? !1 : (e.advance(), e.lastIntValue = n, !0);
};
function ri$1(e) {
	return e === 33 || e >= 35 && e <= 38 || e >= 42 && e <= 44 || e === 46 || e >= 58 && e <= 64 || e === 94 || e === 96 || e === 126;
}
function ii$1(e) {
	return e === 40 || e === 41 || e === 45 || e === 47 || e >= 91 && e <= 93 || e >= 123 && e <= 125;
}
K.regexp_eatClassSetReservedPunctuator = function(e) {
	var t = e.current();
	return ai$1(t) ? (e.lastIntValue = t, e.advance(), !0) : !1;
};
function ai$1(e) {
	return e === 33 || e === 35 || e === 37 || e === 38 || e === 44 || e === 45 || e >= 58 && e <= 62 || e === 64 || e === 96 || e === 126;
}
K.regexp_eatClassControlLetter = function(e) {
	var t = e.current();
	return oi$1(t) || t === 95 ? (e.lastIntValue = t % 32, e.advance(), !0) : !1;
}, K.regexp_eatHexEscapeSequence = function(e) {
	var t = e.pos;
	if (e.eat(120)) {
		if (this.regexp_eatFixedHexDigits(e, 2)) return !0;
		e.switchU && e.raise(`Invalid escape`), e.pos = t;
	}
	return !1;
}, K.regexp_eatDecimalDigits = function(e) {
	var t = e.pos, n = 0;
	for (e.lastIntValue = 0; oi$1(n = e.current());) e.lastIntValue = 10 * e.lastIntValue + (n - 48), e.advance();
	return e.pos !== t;
};
function oi$1(e) {
	return e >= 48 && e <= 57;
}
K.regexp_eatHexDigits = function(e) {
	var t = e.pos, n = 0;
	for (e.lastIntValue = 0; si$1(n = e.current());) e.lastIntValue = 16 * e.lastIntValue + ci$1(n), e.advance();
	return e.pos !== t;
};
function si$1(e) {
	return e >= 48 && e <= 57 || e >= 65 && e <= 70 || e >= 97 && e <= 102;
}
function ci$1(e) {
	return e >= 65 && e <= 70 ? 10 + (e - 65) : e >= 97 && e <= 102 ? 10 + (e - 97) : e - 48;
}
K.regexp_eatLegacyOctalEscapeSequence = function(e) {
	if (this.regexp_eatOctalDigit(e)) {
		var t = e.lastIntValue;
		if (this.regexp_eatOctalDigit(e)) {
			var n = e.lastIntValue;
			e.lastIntValue = t <= 3 && this.regexp_eatOctalDigit(e) ? t * 64 + n * 8 + e.lastIntValue : t * 8 + n;
		} else e.lastIntValue = t;
		return !0;
	}
	return !1;
}, K.regexp_eatOctalDigit = function(e) {
	var t = e.current();
	return li$1(t) ? (e.lastIntValue = t - 48, e.advance(), !0) : (e.lastIntValue = 0, !1);
};
function li$1(e) {
	return e >= 48 && e <= 55;
}
K.regexp_eatFixedHexDigits = function(e, t) {
	var n = e.pos;
	e.lastIntValue = 0;
	for (var r = 0; r < t; ++r) {
		var i = e.current();
		if (!si$1(i)) return e.pos = n, !1;
		e.lastIntValue = 16 * e.lastIntValue + ci$1(i), e.advance();
	}
	return !0;
};
var ui$1 = function(e) {
	this.type = e.type, this.value = e.value, this.start = e.start, this.end = e.end, e.options.locations && (this.loc = new Pn$1(e, e.startLoc, e.endLoc)), e.options.ranges && (this.range = [e.start, e.end]);
};
var X$1 = R.prototype;
X$1.next = function(e) {
	!e && this.type.keyword && this.containsEsc && this.raiseRecoverable(this.start, `Escape sequence in keyword ` + this.type.keyword), this.options.onToken && this.options.onToken(new ui$1(this)), this.lastTokEnd = this.end, this.lastTokStart = this.start, this.lastTokEndLoc = this.endLoc, this.lastTokStartLoc = this.startLoc, this.nextToken();
}, X$1.getToken = function() {
	return this.next(), new ui$1(this);
}, typeof Symbol < `u` && (X$1[Symbol.iterator] = function() {
	var e = this;
	return { next: function() {
		var t = e.getToken();
		return {
			done: t.type === N.eof,
			value: t
		};
	} };
}), X$1.nextToken = function() {
	var e = this.curContext();
	if (e && e.preserveSpace || this.skipSpace(), this.start = this.pos, this.options.locations && (this.startLoc = this.curPosition()), this.pos >= this.input.length) return this.finishToken(N.eof);
	if (e.override) return e.override(this);
	this.readToken(this.fullCharCodeAtPos());
}, X$1.readToken = function(e) {
	return E(e, this.options.ecmaVersion >= 6) || e === 92 ? this.readWord() : this.getTokenFromCode(e);
}, X$1.fullCharCodeAt = function(e) {
	var t = this.input.charCodeAt(e);
	if (t <= 55295 || t >= 56320) return t;
	var n = this.input.charCodeAt(e + 1);
	return n <= 56319 || n >= 57344 ? t : (t << 10) + n - 56613888;
}, X$1.fullCharCodeAtPos = function() {
	return this.fullCharCodeAt(this.pos);
}, X$1.skipBlockComment = function() {
	var e = this.options.onComment && this.curPosition(), t = this.pos, n = this.input.indexOf(`*/`, this.pos += 2);
	if (n === -1 && this.raise(this.pos - 2, `Unterminated comment`), this.pos = n + 2, this.options.locations) for (var r = void 0, i = t; (r = Cn$1(this.input, i, this.pos)) > -1;) ++this.curLine, i = this.lineStart = r;
	this.options.onComment && this.options.onComment(!0, this.input.slice(t + 2, n), t, this.pos, e, this.curPosition());
}, X$1.skipLineComment = function(e) {
	for (var t = this.pos, n = this.options.onComment && this.curPosition(), r = this.input.charCodeAt(this.pos += e); this.pos < this.input.length && !Sn$1(r);) r = this.input.charCodeAt(++this.pos);
	this.options.onComment && this.options.onComment(!1, this.input.slice(t + e, this.pos), t, this.pos, n, this.curPosition());
}, X$1.skipSpace = function() {
	loop: for (; this.pos < this.input.length;) {
		var e = this.input.charCodeAt(this.pos);
		switch (e) {
			case 32:
			case 160:
				++this.pos;
				break;
			case 13: this.input.charCodeAt(this.pos + 1) === 10 && ++this.pos;
			case 10:
			case 8232:
			case 8233:
				++this.pos, this.options.locations && (++this.curLine, this.lineStart = this.pos);
				break;
			case 47:
				switch (this.input.charCodeAt(this.pos + 1)) {
					case 42:
						this.skipBlockComment();
						break;
					case 47:
						this.skipLineComment(2);
						break;
					default: break loop;
				}
				break;
			default: if (e > 8 && e < 14 || e >= 5760 && wn$1.test(String.fromCharCode(e))) ++this.pos;
			else break loop;
		}
	}
}, X$1.finishToken = function(e, t) {
	this.end = this.pos, this.options.locations && (this.endLoc = this.curPosition());
	var n = this.type;
	this.type = e, this.value = t, this.updateContext(n);
}, X$1.readToken_dot = function() {
	var e = this.input.charCodeAt(this.pos + 1);
	if (e >= 48 && e <= 57) return this.readNumber(!0);
	var t = this.input.charCodeAt(this.pos + 2);
	return this.options.ecmaVersion >= 6 && e === 46 && t === 46 ? (this.pos += 3, this.finishToken(N.ellipsis)) : (++this.pos, this.finishToken(N.dot));
}, X$1.readToken_slash = function() {
	var e = this.input.charCodeAt(this.pos + 1);
	return this.exprAllowed ? (++this.pos, this.readRegexp()) : e === 61 ? this.finishOp(N.assign, 2) : this.finishOp(N.slash, 1);
}, X$1.readToken_mult_modulo_exp = function(e) {
	var t = this.input.charCodeAt(this.pos + 1), n = 1, r = e === 42 ? N.star : N.modulo;
	return this.options.ecmaVersion >= 7 && e === 42 && t === 42 && (++n, r = N.starstar, t = this.input.charCodeAt(this.pos + 2)), t === 61 ? this.finishOp(N.assign, n + 1) : this.finishOp(r, n);
}, X$1.readToken_pipe_amp = function(e) {
	var t = this.input.charCodeAt(this.pos + 1);
	return t === e ? this.options.ecmaVersion >= 12 && this.input.charCodeAt(this.pos + 2) === 61 ? this.finishOp(N.assign, 3) : this.finishOp(e === 124 ? N.logicalOR : N.logicalAND, 2) : t === 61 ? this.finishOp(N.assign, 2) : this.finishOp(e === 124 ? N.bitwiseOR : N.bitwiseAND, 1);
}, X$1.readToken_caret = function() {
	return this.input.charCodeAt(this.pos + 1) === 61 ? this.finishOp(N.assign, 2) : this.finishOp(N.bitwiseXOR, 1);
}, X$1.readToken_plus_min = function(e) {
	var t = this.input.charCodeAt(this.pos + 1);
	return t === e ? t === 45 && !this.inModule && this.input.charCodeAt(this.pos + 2) === 62 && (this.lastTokEnd === 0 || P.test(this.input.slice(this.lastTokEnd, this.pos))) ? (this.skipLineComment(3), this.skipSpace(), this.nextToken()) : this.finishOp(N.incDec, 2) : t === 61 ? this.finishOp(N.assign, 2) : this.finishOp(N.plusMin, 1);
}, X$1.readToken_lt_gt = function(e) {
	var t = this.input.charCodeAt(this.pos + 1), n = 1;
	return t === e ? (n = e === 62 && this.input.charCodeAt(this.pos + 2) === 62 ? 3 : 2, this.input.charCodeAt(this.pos + n) === 61 ? this.finishOp(N.assign, n + 1) : this.finishOp(N.bitShift, n)) : t === 33 && e === 60 && !this.inModule && this.input.charCodeAt(this.pos + 2) === 45 && this.input.charCodeAt(this.pos + 3) === 45 ? (this.skipLineComment(4), this.skipSpace(), this.nextToken()) : (t === 61 && (n = 2), this.finishOp(N.relational, n));
}, X$1.readToken_eq_excl = function(e) {
	var t = this.input.charCodeAt(this.pos + 1);
	return t === 61 ? this.finishOp(N.equality, this.input.charCodeAt(this.pos + 2) === 61 ? 3 : 2) : e === 61 && t === 62 && this.options.ecmaVersion >= 6 ? (this.pos += 2, this.finishToken(N.arrow)) : this.finishOp(e === 61 ? N.eq : N.prefix, 1);
}, X$1.readToken_question = function() {
	var e = this.options.ecmaVersion;
	if (e >= 11) {
		var t = this.input.charCodeAt(this.pos + 1);
		if (t === 46) {
			var n = this.input.charCodeAt(this.pos + 2);
			if (n < 48 || n > 57) return this.finishOp(N.questionDot, 2);
		}
		if (t === 63) return e >= 12 && this.input.charCodeAt(this.pos + 2) === 61 ? this.finishOp(N.assign, 3) : this.finishOp(N.coalesce, 2);
	}
	return this.finishOp(N.question, 1);
}, X$1.readToken_numberSign = function() {
	var e = this.options.ecmaVersion, t = 35;
	if (e >= 13 && (++this.pos, t = this.fullCharCodeAtPos(), E(t, !0) || t === 92)) return this.finishToken(N.privateId, this.readWord1());
	this.raise(this.pos, `Unexpected character '` + I(t) + `'`);
}, X$1.getTokenFromCode = function(e) {
	switch (e) {
		case 46: return this.readToken_dot();
		case 40: return ++this.pos, this.finishToken(N.parenL);
		case 41: return ++this.pos, this.finishToken(N.parenR);
		case 59: return ++this.pos, this.finishToken(N.semi);
		case 44: return ++this.pos, this.finishToken(N.comma);
		case 91: return ++this.pos, this.finishToken(N.bracketL);
		case 93: return ++this.pos, this.finishToken(N.bracketR);
		case 123: return ++this.pos, this.finishToken(N.braceL);
		case 125: return ++this.pos, this.finishToken(N.braceR);
		case 58: return ++this.pos, this.finishToken(N.colon);
		case 96:
			if (this.options.ecmaVersion < 6) break;
			return ++this.pos, this.finishToken(N.backQuote);
		case 48:
			var t = this.input.charCodeAt(this.pos + 1);
			if (t === 120 || t === 88) return this.readRadixNumber(16);
			if (this.options.ecmaVersion >= 6) {
				if (t === 111 || t === 79) return this.readRadixNumber(8);
				if (t === 98 || t === 66) return this.readRadixNumber(2);
			}
		case 49:
		case 50:
		case 51:
		case 52:
		case 53:
		case 54:
		case 55:
		case 56:
		case 57: return this.readNumber(!1);
		case 34:
		case 39: return this.readString(e);
		case 47: return this.readToken_slash();
		case 37:
		case 42: return this.readToken_mult_modulo_exp(e);
		case 124:
		case 38: return this.readToken_pipe_amp(e);
		case 94: return this.readToken_caret();
		case 43:
		case 45: return this.readToken_plus_min(e);
		case 60:
		case 62: return this.readToken_lt_gt(e);
		case 61:
		case 33: return this.readToken_eq_excl(e);
		case 63: return this.readToken_question();
		case 126: return this.finishOp(N.prefix, 1);
		case 35: return this.readToken_numberSign();
	}
	this.raise(this.pos, `Unexpected character '` + I(e) + `'`);
}, X$1.finishOp = function(e, t) {
	var n = this.input.slice(this.pos, this.pos + t);
	return this.pos += t, this.finishToken(e, n);
}, X$1.readRegexp = function() {
	for (var e, t, n = this.pos;;) {
		this.pos >= this.input.length && this.raise(n, `Unterminated regular expression`);
		var r = this.input.charAt(this.pos);
		if (P.test(r) && this.raise(n, `Unterminated regular expression`), e) e = !1;
		else {
			if (r === `[`) t = !0;
			else if (r === `]` && t) t = !1;
			else if (r === `/` && !t) break;
			e = r === `\\`;
		}
		++this.pos;
	}
	var i = this.input.slice(n, this.pos);
	++this.pos;
	var a = this.pos, o = this.readWord1();
	this.containsEsc && this.unexpected(a);
	var s = this.regexpState ||= new q$1(this);
	s.reset(n, i, o), this.validateRegExpFlags(s), this.validateRegExpPattern(s);
	var c = null;
	try {
		c = new RegExp(i, o);
	} catch {}
	return this.finishToken(N.regexp, {
		pattern: i,
		flags: o,
		value: c
	});
}, X$1.readInt = function(e, t, n) {
	for (var r = this.options.ecmaVersion >= 12 && t === void 0, i = n && this.input.charCodeAt(this.pos) === 48, a = this.pos, o = 0, s = 0, c = 0, l = t ?? 1 / 0; c < l; ++c, ++this.pos) {
		var u = this.input.charCodeAt(this.pos), d = void 0;
		if (r && u === 95) i && this.raiseRecoverable(this.pos, `Numeric separator is not allowed in legacy octal numeric literals`), s === 95 && this.raiseRecoverable(this.pos, `Numeric separator must be exactly one underscore`), c === 0 && this.raiseRecoverable(this.pos, `Numeric separator is not allowed at the first of digits`), s = u;
		else {
			if (d = u >= 97 ? u - 97 + 10 : u >= 65 ? u - 65 + 10 : u >= 48 && u <= 57 ? u - 48 : 1 / 0, d >= e) break;
			s = u, o = o * e + d;
		}
	}
	return r && s === 95 && this.raiseRecoverable(this.pos - 1, `Numeric separator is not allowed at the last of digits`), this.pos === a || t != null && this.pos - a !== t ? null : o;
};
function di$1(e, t) {
	return t ? parseInt(e, 8) : parseFloat(e.replace(/_/g, ``));
}
function fi$1(e) {
	return typeof BigInt == `function` ? BigInt(e.replace(/_/g, ``)) : null;
}
X$1.readRadixNumber = function(e) {
	var t = this.pos;
	this.pos += 2;
	var n = this.readInt(e);
	return n ?? this.raise(this.start + 2, `Expected number in radix ` + e), this.options.ecmaVersion >= 11 && this.input.charCodeAt(this.pos) === 110 ? (n = fi$1(this.input.slice(t, this.pos)), ++this.pos) : E(this.fullCharCodeAtPos()) && this.raise(this.pos, `Identifier directly after number`), this.finishToken(N.num, n);
}, X$1.readNumber = function(e) {
	var t = this.pos;
	!e && this.readInt(10, void 0, !0) === null && this.raise(t, `Invalid number`);
	var n = this.pos - t >= 2 && this.input.charCodeAt(t) === 48;
	n && this.strict && this.raise(t, `Invalid number`);
	var r = this.input.charCodeAt(this.pos);
	if (!n && !e && this.options.ecmaVersion >= 11 && r === 110) {
		var i = fi$1(this.input.slice(t, this.pos));
		return ++this.pos, E(this.fullCharCodeAtPos()) && this.raise(this.pos, `Identifier directly after number`), this.finishToken(N.num, i);
	}
	n && /[89]/.test(this.input.slice(t, this.pos)) && (n = !1), r === 46 && !n && (++this.pos, this.readInt(10), r = this.input.charCodeAt(this.pos)), r !== 69 && r !== 101 || n || (r = this.input.charCodeAt(++this.pos), (r === 43 || r === 45) && ++this.pos, this.readInt(10) === null && this.raise(t, `Invalid number`)), E(this.fullCharCodeAtPos()) && this.raise(this.pos, `Identifier directly after number`);
	var a = di$1(this.input.slice(t, this.pos), n);
	return this.finishToken(N.num, a);
}, X$1.readCodePoint = function() {
	var e = this.input.charCodeAt(this.pos), t;
	if (e === 123) {
		this.options.ecmaVersion < 6 && this.unexpected();
		var n = ++this.pos;
		t = this.readHexChar(this.input.indexOf(`}`, this.pos) - this.pos), ++this.pos, t > 1114111 && this.invalidStringToken(n, `Code point out of bounds`);
	} else t = this.readHexChar(4);
	return t;
}, X$1.readString = function(e) {
	for (var t = ``, n = ++this.pos;;) {
		this.pos >= this.input.length && this.raise(this.start, `Unterminated string constant`);
		var r = this.input.charCodeAt(this.pos);
		if (r === e) break;
		r === 92 ? (t += this.input.slice(n, this.pos), t += this.readEscapedChar(!1), n = this.pos) : r === 8232 || r === 8233 ? (this.options.ecmaVersion < 10 && this.raise(this.start, `Unterminated string constant`), ++this.pos, this.options.locations && (this.curLine++, this.lineStart = this.pos)) : (Sn$1(r) && this.raise(this.start, `Unterminated string constant`), ++this.pos);
	}
	return t += this.input.slice(n, this.pos++), this.finishToken(N.string, t);
};
var pi$1 = {};
X$1.tryReadTemplateToken = function() {
	this.inTemplateElement = !0;
	try {
		this.readTmplToken();
	} catch (e) {
		if (e === pi$1) this.readInvalidTemplateToken();
		else throw e;
	}
	this.inTemplateElement = !1;
}, X$1.invalidStringToken = function(e, t) {
	if (this.inTemplateElement && this.options.ecmaVersion >= 9) throw pi$1;
	this.raise(e, t);
}, X$1.readTmplToken = function() {
	for (var e = ``, t = this.pos;;) {
		this.pos >= this.input.length && this.raise(this.start, `Unterminated template`);
		var n = this.input.charCodeAt(this.pos);
		if (n === 96 || n === 36 && this.input.charCodeAt(this.pos + 1) === 123) return this.pos === this.start && (this.type === N.template || this.type === N.invalidTemplate) ? n === 36 ? (this.pos += 2, this.finishToken(N.dollarBraceL)) : (++this.pos, this.finishToken(N.backQuote)) : (e += this.input.slice(t, this.pos), this.finishToken(N.template, e));
		if (n === 92) e += this.input.slice(t, this.pos), e += this.readEscapedChar(!0), t = this.pos;
		else if (Sn$1(n)) {
			switch (e += this.input.slice(t, this.pos), ++this.pos, n) {
				case 13: this.input.charCodeAt(this.pos) === 10 && ++this.pos;
				case 10:
					e += `
`;
					break;
				default: e += String.fromCharCode(n);
			}
			this.options.locations && (++this.curLine, this.lineStart = this.pos), t = this.pos;
		} else ++this.pos;
	}
}, X$1.readInvalidTemplateToken = function() {
	for (; this.pos < this.input.length; this.pos++) switch (this.input[this.pos]) {
		case `\\`:
			++this.pos;
			break;
		case `$`: if (this.input[this.pos + 1] !== `{`) break;
		case "`": return this.finishToken(N.invalidTemplate, this.input.slice(this.start, this.pos));
		case `\r`: this.input[this.pos + 1] === `
` && ++this.pos;
		case `
`:
		case `\u2028`:
		case `\u2029`: ++this.curLine, this.lineStart = this.pos + 1;
	}
	this.raise(this.start, `Unterminated template`);
}, X$1.readEscapedChar = function(e) {
	var t = this.input.charCodeAt(++this.pos);
	switch (++this.pos, t) {
		case 110: return `
`;
		case 114: return `\r`;
		case 120: return String.fromCharCode(this.readHexChar(2));
		case 117: return I(this.readCodePoint());
		case 116: return `	`;
		case 98: return `\b`;
		case 118: return `\v`;
		case 102: return `\f`;
		case 13: this.input.charCodeAt(this.pos) === 10 && ++this.pos;
		case 10: return this.options.locations && (this.lineStart = this.pos, ++this.curLine), ``;
		case 56:
		case 57: if (this.strict && this.invalidStringToken(this.pos - 1, `Invalid escape sequence`), e) {
			var n = this.pos - 1;
			this.invalidStringToken(n, `Invalid escape sequence in template string`);
		}
		default:
			if (t >= 48 && t <= 55) {
				var r = this.input.substr(this.pos - 1, 3).match(/^[0-7]+/)[0], i = parseInt(r, 8);
				return i > 255 && (r = r.slice(0, -1), i = parseInt(r, 8)), this.pos += r.length - 1, t = this.input.charCodeAt(this.pos), (r !== `0` || t === 56 || t === 57) && (this.strict || e) && this.invalidStringToken(this.pos - 1 - r.length, e ? `Octal literal in template string` : `Octal literal in strict mode`), String.fromCharCode(i);
			}
			return Sn$1(t) ? (this.options.locations && (this.lineStart = this.pos, ++this.curLine), ``) : String.fromCharCode(t);
	}
}, X$1.readHexChar = function(e) {
	var t = this.pos, n = this.readInt(16, e);
	return n === null && this.invalidStringToken(t, `Bad character escape sequence`), n;
}, X$1.readWord1 = function() {
	this.containsEsc = !1;
	for (var e = ``, t = !0, n = this.pos, r = this.options.ecmaVersion >= 6; this.pos < this.input.length;) {
		var i = this.fullCharCodeAtPos();
		if (D(i, r)) this.pos += i <= 65535 ? 1 : 2;
		else if (i === 92) {
			this.containsEsc = !0, e += this.input.slice(n, this.pos);
			var a = this.pos;
			this.input.charCodeAt(++this.pos) !== 117 && this.invalidStringToken(this.pos, `Expecting Unicode escape sequence \\uXXXX`), ++this.pos;
			var o = this.readCodePoint();
			(t ? E : D)(o, r) || this.invalidStringToken(a, `Invalid Unicode escape`), e += I(o), n = this.pos;
		} else break;
		t = !1;
	}
	return e + this.input.slice(n, this.pos);
}, X$1.readWord = function() {
	var e = this.readWord1(), t = N.name;
	return this.keywords.test(e) && (t = bn$1[e]), this.finishToken(t, e);
}, R.acorn = {
	Parser: R,
	version: `8.19.0`,
	defaultOptions: In$1,
	Position: Nn$1,
	SourceLocation: Pn$1,
	getLineInfo: Fn$1,
	Node: Sr$1,
	TokenType: O,
	tokTypes: N,
	keywordTypes: bn$1,
	TokContext: U,
	tokContexts: W,
	isIdentifierChar: D,
	isIdentifierStart: E,
	Token: ui$1,
	isNewLine: Sn$1,
	lineBreak: P,
	lineBreakG: xn$1,
	nonASCIIwhitespace: wn$1
};
function mi$1(e, t) {
	return R.parse(e, t);
}
function Z$1(e, t) {
	return Object.assign(new O$2(e, t), { fatal: !0 });
}
function hi$1(e) {
	return Z$1(e instanceof Error ? e.message : String(e), { cause: e });
}
const gi$1 = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/;
const _i$1 = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
const vi$1 = /^[ \t]*(?:import(?:\s+[\w$]|\s*(?:[*{(]|['"]))|export(?:\s+(?:async\s+)?(?:function|const|let|var|class|default)\b|\s*[{*]))/m;
function yi$1(e, t) {
	if (!gi$1.test(t)) throw Z$1(`Invalid dynamic workflow ${e} ${JSON.stringify(t)}. Use a valid JavaScript identifier: letters, digits, "_" and "$", not starting with a digit.`);
}
function bi$1(e) {
	return Array.isArray(e) ? `[${e.map(bi$1).join(`,`)}]` : e && typeof e == `object` ? `{${Object.entries(e).sort(([e], [t]) => e < t ? -1 : +(e > t)).map(([e, t]) => `${JSON.stringify(e)}:${bi$1(t)}`).join(`,`)}}` : JSON.stringify(e);
}
async function xi$1(e) {
	let t = await crypto.subtle.digest(`SHA-256`, new TextEncoder().encode(e));
	return Array.from(new Uint8Array(t)).map((e) => e.toString(16).padStart(2, `0`)).join(``);
}
const Si$1 = 2024;
function Ci$1(e, t) {
	try {
		return mi$1(e, {
			ecmaVersion: Si$1,
			sourceType: `script`
		});
	} catch (e) {
		throw Z$1(`Dynamic workflow source is not valid JavaScript: ${e instanceof Error ? e.message : String(e)}. The source is evaluated as-is, so it cannot contain TypeScript syntax or module declarations. If the error is at an \`await\`, declare the function as \`async function ${t}(...)\`.`);
	}
}
function wi$1(e) {
	try {
		mi$1(e, {
			ecmaVersion: Si$1,
			sourceType: `script`
		});
	} catch (e) {
		throw Z$1(`Generated dynamic workflow code is not valid JavaScript: ${e instanceof Error ? e.message : String(e)}.`);
	}
}
function Ti$1(e, t) {
	let n = new TextEncoder().encode(e).byteLength;
	if (n > 131072) throw Z$1(`Dynamic workflow source is ${n} bytes, over the 131072-byte limit.`);
	if (vi$1.test(e)) throw Z$1("Dynamic workflow source cannot use `import` or `export`. Reach registered steps through the injected `steps` object instead.");
	let r = Ci$1(e, t), i = Ei$1(r, t).body.body[0];
	if (i?.type !== `ExpressionStatement` || i.directive !== `use workflow`) throw Z$1(`Dynamic workflow function ${JSON.stringify(t)} must open with a "use workflow" directive.`);
	if (Di$1(r, `use step`)) throw Z$1("Dynamic workflow source cannot declare \"use step\" functions. Register the step with the deployment and expose it through `experimental_dynamic.steps` instead.");
}
function Ei$1(e, t) {
	let n = `Dynamic workflow source must declare \`async function ${t}(...)\` at top level`, r = e.body.filter((e) => e.type === `FunctionDeclaration` && e.id.name === t), [i] = r, a = ``;
	if (r.length > 1 ? a = ` exactly once, but declares \`function ${t}\` ${r.length} times` : i?.generator ? a = `, but \`${t}\` is a generator function` : i && !i.async && (a = `, but \`${t}\` is not async`), !i || a) throw Z$1(`${n}${a}.`);
	return i;
}
function Di$1(e, t) {
	let n = [e];
	for (; n.length > 0;) {
		let e = n.pop();
		if (e.directive === t) return !0;
		for (let t of Oi$1(e)) n.push(t);
	}
	return !1;
}
function Oi$1(e) {
	let t = [];
	for (let n of Object.values(e)) for (let e of Array.isArray(n) ? n : [n]) e && typeof e == `object` && `type` in e && t.push(e);
	return t;
}
function ki$1(e, t) {
	let n = t && typeof t == `object` || typeof t == `function` ? t.stepId : void 0;
	if (typeof n != `string` || n.length === 0) throw Z$1(`Dynamic workflow step ${JSON.stringify(e)} must be an imported step function or an object with a non-empty \`stepId\`.`);
	return n;
}
function Ai$1(e) {
	return `workflow//dynamic/${e.sourceHash.slice(0, 32)}//${e.exportName}`;
}
async function ji$1(e, t) {
	let n = t.exportName ?? `workflow`;
	if (n.length > 64) throw Z$1(`Dynamic workflow exportName is ${n.length} characters, over the 64-character limit. It becomes part of the workflow id and queue name.`);
	if (yi$1(`exportName`, n), !_i$1.test(n)) throw Z$1(`Invalid dynamic workflow exportName ${JSON.stringify(n)}. Use letters, digits, and "_", not starting with a digit; "$" cannot appear in workflow queue names.`);
	if (Ti$1(e, n), !t.steps || Object.keys(t.steps).length === 0) throw Z$1("Dynamic workflow options must expose at least one registered step through `experimental_dynamic.steps`.");
	let r = Object.entries(t.steps).sort(([e], [t]) => e < t ? -1 : +(e > t)).map(([e, t]) => (yi$1(`step alias`, e), [e, ki$1(e, t)])), i = Object.fromEntries(r), a = await xi$1(`${e}\n${bi$1(i)}`), o = Ai$1({
		sourceHash: a,
		exportName: n
	}), s = `const __dynamicGlobalThis = globalThis;
__dynamicGlobalThis.__private_workflows ??= new Map();
const __dynamicUseStep = __dynamicGlobalThis[Symbol.for("WORKFLOW_USE_STEP")];
if (typeof __dynamicUseStep !== "function") {
  throw new Error("Dynamic workflows require a workflow VM that provides WORKFLOW_USE_STEP.");
}
const __dynamicSteps = Object.freeze({
${r.map(([e, t]) => `  [${JSON.stringify(e)}]: __dynamicUseStep(${JSON.stringify(t)})`).join(`,
`)}
});
const __dynamicSleep = __dynamicGlobalThis[Symbol.for("WORKFLOW_SLEEP")];
const __dynamicCreateHook = __dynamicGlobalThis[Symbol.for("WORKFLOW_CREATE_HOOK")];
const __dynamicWorkflow = ((steps, sleep, createHook) => (() => {
${e}
return ${n};
})())(__dynamicSteps, __dynamicSleep, __dynamicCreateHook);
Object.defineProperty(__dynamicWorkflow, "workflowId", {
  value: ${JSON.stringify(o)},
  writable: false,
  enumerable: false,
  configurable: false
});
__dynamicGlobalThis.__private_workflows.set(${JSON.stringify(o)}, __dynamicWorkflow);
`;
	return wi$1(s), {
		workflowName: o,
		workflowCode: s,
		metadata: {
			version: 1,
			sourceHash: a,
			exportName: n,
			steps: i
		}
	};
}
function Mi$1(e) {
	if (!e || typeof e != `object`) return;
	let t = e.dynamicWorkflow;
	if (!t || typeof t != `object`) return;
	let n = t;
	if (n.version === 1 && typeof n.exportName == `string` && typeof n.sourceHash == `string`) return {
		version: 1,
		sourceHash: n.sourceHash,
		exportName: n.exportName,
		steps: n.steps && typeof n.steps == `object` ? n.steps : {}
	};
}
function Ni$1(e, t) {
	if (e === t) return !0;
	let n = (e) => e instanceof Date || typeof e == `object` && e && typeof e.getTime == `function` ? e.getTime() : void 0, r = n(e);
	return r !== void 0 && r === n(t);
}
function Pi$1(e) {
	return e.minRetention === void 0 && e.experimental_minRetention !== void 0 ? `experimental_minRetention` : `minRetention`;
}
function Fi$1(e, t) {
	let { minRetention: n, experimental_minRetention: r } = e;
	if (n !== void 0 && r !== void 0 && !Ni$1(n, r)) throw Error(`\`${t}\` was called with both \`minRetention\` and \`experimental_minRetention\` set to different values. \`experimental_minRetention\` is a deprecated alias for \`minRetention\`; pass only \`minRetention\`.`);
	return n ?? r;
}
function Ii$1(e) {
	return Math.floor(e / 6e4);
}
const Li$1 = e$3(`@workflow/core//startHookHolderWakes`, 1, () => ({ byRunId: /* @__PURE__ */ new Map() }));
function Ri$1(e, t) {
	let { byRunId: n } = Li$1, r = Ii$1(t);
	if (n.get(e) === r) return !1;
	if (n.size >= 1e3) for (let [e, t] of n) t < r && n.delete(e);
	return n.set(e, r), !0;
}
function zi$1(e, t) {
	let { byRunId: n } = Li$1;
	n.get(e) === Ii$1(t) && n.delete(e);
}
function Bi$1(e, t) {
	return `start-hook-wake-${e}-${Ii$1(t)}`;
}
async function Vi$1(e, t, n) {
	let r = (e) => (Xa.debug(`Start Hook holder not woken`, {
		workflowRunId: t,
		reason: e
	}), e);
	try {
		let i = await e.runs.get(t, { resolveData: `none` }), a = Date.now();
		if (i.status !== `pending`) return r(`not_pending`);
		if (a - new Date(i.createdAt).getTime() < 6e4) return r(`too_young`);
		let o = (i.specVersion ?? 1) >= 9;
		return o && !Ri$1(i.runId, a) ? r(`throttled`) : (await e.queue(Xt$1(i.workflowName, Ut$1(i.executionContext)), {
			runId: i.runId,
			traceCarrier: n,
			...o ? {
				requestedAt: new Date(a),
				runSpecVersion: i.specVersion
			} : {}
		}, {
			deploymentId: i.deploymentId,
			...i.specVersion === void 0 ? {} : { specVersion: i.specVersion },
			...o ? {} : { idempotencyKey: Bi$1(i.runId, a) }
		}).catch((e) => {
			throw o && zi$1(i.runId, a), e;
		}), Xa.info(`Re-published the orchestrator message of a start Hook holder stuck pending`, {
			workflowRunId: i.runId,
			reason: `woken`
		}), `woken`);
	} catch (e) {
		return A$1.is(e) ? r(`not_found`) : (Xa.warn(`Could not check or wake the holder of a refused start Hook`, {
			workflowRunId: t,
			reason: `error`,
			error: e instanceof Error ? e.message : String(e)
		}), `error`);
	}
}
const Hi$1 = [`node`, `quickjs`];
function Ui$1(e = process.env) {
	let t = e.WORKFLOW_VM;
	if (t !== void 0 && t !== ``) {
		if (Hi$1.includes(t)) return t;
		throw new O$2(`Invalid WORKFLOW_VM value: "${t}". Expected one of: ${Hi$1.join(`, `)}.`);
	}
}
function Wi$1(e, t = process.env) {
	if (e === void 0) return Ui$1(t);
	if (typeof e == `string` && Hi$1.includes(e)) return e;
	throw new O$2(`Invalid start() runtime option: ${At(e)}. Expected one of: ${Hi$1.join(`, `)}.`);
}
function Gi$1(e) {
	let t = e.executionContext?.workflowVm;
	if (t !== void 0) {
		if (!Hi$1.includes(t)) throw new O$2(`Invalid executionContext.workflowVm value: "${t}". Expected one of: ${Hi$1.join(`, `)}.`);
		return t === `quickjs`;
	}
	return Ui$1() === `quickjs`;
}
function Ki$1(e = process.env) {
	let t = e.WORKFLOW_SNAPSHOT_THRESHOLD;
	if (t === void 0 || t === ``) return;
	let n = /^\d+$/.test(t) ? Number(t) : NaN;
	if (!Number.isSafeInteger(n)) throw new O$2(`Invalid WORKFLOW_SNAPSHOT_THRESHOLD value: "${t}". Expected a non-negative integer (0 disables snapshotting).`);
	return n;
}
function qi$1(e, t = process.env) {
	let n = Ki$1(t);
	return n === void 0 ? e === `quickjs` ? 1e3 : void 0 : n;
}
function Ji$1(e, t) {
	let n, r;
	return typeof e?.specVersion == `number` && Number.isInteger(e.specVersion) && e.specVersion >= 1 ? (n = e.specVersion, r = `probe`) : e?.format === `json` ? (n = 3, r = `probe-malformed`) : e?.healthy ? (n = 2, r = `probe-unversioned`) : (n = 6, r = e ? `probe-miss` : `no-probe-channel`), {
		specVersion: Math.min(n, t),
		source: r
	};
}
const Yi$1 = ae();
function Xi$1() {
	let e = $l.getStore(), n = e?.workflowMetadata?.workflowRunId;
	if (n) return {
		["$rootRunId"]: e.rootRunId ?? n,
		["$parentRunId"]: n
	};
}
function Zi$1() {
	if (Dt()) return $l.getStore()?.workflowMetadata?.workflowRunId;
}
const Qi$1 = e$3(`@workflow/core//latestNoOpWarning`, 1, () => ({ warned: !1 }));
const $i$1 = e$3(`@workflow/core//crossDeploymentProbeMissWarning`, 1, () => ({ warned: !1 }));
const ea$1 = e$3(`@workflow/core//crossDeploymentProbeCache`, 1, () => /* @__PURE__ */ new WeakMap());
async function ta$1(e, t) {
	let n = ea$1.get(e);
	n || (n = /* @__PURE__ */ new Map(), ea$1.set(e, n));
	let r = `${t.namespace ?? ``}\0${t.deploymentId}`, i = Date.now(), a = n.get(r);
	if (a?.probe !== void 0 && i - a.at < 6e5) return {
		probe: a.probe,
		cached: !0
	};
	let o = a !== void 0 && a.probe === void 0 && i - a.at < 6e4, s = await sn$2(e, {
		deploymentId: t.deploymentId,
		runId: t.runId,
		timeout: o ? 2e3 : 1e4,
		namespace: t.namespace
	}).catch(() => void 0), c = s?.format !== void 0;
	if (n.delete(r), n.set(r, {
		at: !c && o ? a.at : Date.now(),
		probe: c ? {
			...s,
			encryptionPublicKey: void 0
		} : void 0
	}), n.size > 256) {
		let e = n.keys().next().value;
		e !== void 0 && n.delete(e);
	}
	return {
		probe: s,
		cached: !1
	};
}
function na$1(e) {
	let { hook: t, experimental_hook: n } = e;
	if (t !== void 0 && n !== void 0 && t !== n) throw new O$2("`start()` was called with both `hook` and `experimental_hook`. `experimental_hook` is a deprecated alias for `hook`; pass only `hook`.");
	return t ?? n;
}
function ra$1(e) {
	if (typeof e?.token != `string` || e.token.length === 0) throw new O$2(`start({ hook }) requires hook.token to be a non-empty string.`);
	let t;
	try {
		t = Fi$1(e, `start({ hook })`);
	} catch (e) {
		throw new O$2(e.message);
	}
	if (t === void 0 || t === 0) return { token: e.token };
	let n = wt(t);
	if (!Number.isFinite(n.getTime()) || n.getTime() <= Date.now()) throw new O$2(`start({ hook }) requires hook.${Pi$1(e)} to resolve to a future time.`);
	return {
		token: e.token,
		tokenRetentionUntil: n
	};
}
function ia$1(e) {
	if (C.is(e)) return `WorkflowStartError:${e.stage}`;
	let t = e?.code;
	return typeof t == `string` ? t : e instanceof Error ? e.name : typeof e;
}
function aa$1(e) {
	let t = C.is(e) ? e.cause : e;
	return x$1.is(t) && typeof t.reason == `string` ? t.reason : void 0;
}
function Q$1(e) {
	return new x$1(`${e} No run was created.`, { code: p$1.WORLD_CONTRACT_ERROR });
}
function oa$1(e, t, n) {
	if (n?.format === void 0) throw new x$1(`start({ hook }) could not verify that the target deployment (${t}) supports atomic start Hooks: it did not answer the capability probe${n?.error ? ` (${n.error})` : ``}. No run was created; retry the start.`, { code: `TIMEOUT` });
	if (n.capabilities?.atomicStartHook?.active !== !0) throw Q$1(`start({ hook }) requires the target deployment (${t}) to support atomic start Hooks, and it does not.`);
	if (e.tokenRetentionUntil !== void 0 && n.capabilities.hookRetention?.active !== !0) throw Q$1(`start({ hook: { minRetention } }) requires the target deployment (${t}) to support Hook retention, and it does not.`);
}
const sa$1 = [
	100,
	300,
	900
];
const ca$1 = (e) => new Promise((t) => setTimeout(t, e));
function la$1(e) {
	return $l.getStore()?.workflowMetadata !== void 0 && e instanceof Error && Object.defineProperty(e, "fatal", {
		value: !0,
		enumerable: !1,
		configurable: !0,
		writable: !0
	}), e;
}
function ua(e) {
	return x$1.is(e) && !xt(e);
}
function da() {
	if (!At$2()) throw new T$1(`Dynamic workflows are not enabled for this project, so start() did not create a run for the given workflow source.`);
}
async function fa(e, t, i) {
	"use step";
	return await q$2(async () => {
		let s = [], u = i ?? {};
		Array.isArray(t) ? s = t : typeof t == `object` && t && (u = t);
		let p = na$1(u), m = p === void 0 ? void 0 : ra$1(p);
		if (m && typeof e == `string`) throw Z$1(`start({ hook }) is not supported for dynamic workflows, so no run was created.`);
		let g, _;
		if (typeof e == `string`) {
			let t = u.experimental_dynamic;
			if (!t) throw Z$1("'start' was given workflow source but no `experimental_dynamic` options. Pass `{ experimental_dynamic: { steps } }` to declare which registered steps the source may call.");
			let n = await ji$1(e, t);
			da(), _ = n.workflowName, g = {
				code: n.workflowCode,
				metadata: n.metadata
			};
		} else _ = e?.workflowId;
		if (!_) throw new O$2(`'start' received an invalid workflow function. Ensure the Workflow SDK is configured correctly and the function includes a 'use workflow' directive.`, { slug: `start-invalid-workflow-function` });
		let de = Xt$1(_, u.namespace), fe = Wi$1(u.runtime), ge = `workflow.start ${xe(_)}`, _e, Pe = (e, t, n = {}) => {
			_e === void 0 && (_e = t, e?.setAttributes({
				...En$2(t),
				...n
			}));
		}, y = async (e) => {
			e?.setAttributes({
				...gn$2(_),
				..._n$2(`start`)
			}), e?.setAttributes({ ...Hn$2(s.length) });
			let t = u.world ?? await io();
			if (Qa(t), t.specVersion >= 9 && $a(t), t.specVersion >= 10 && eo(t), m) {
				if (e?.setAttributes(wn$2(!0)), t.capabilities?.atomicStartHook?.active !== !0) throw Q$1(`start({ hook }) requires a World that supports atomic start Hooks, and the configured World does not.`);
				if (m.tokenRetentionUntil !== void 0 && t.capabilities?.hookRetention?.active !== !0) throw Q$1(`start({ hook: { minRetention } }) requires a World that supports Hook retention, and the configured World does not.`);
			}
			let i, d;
			if (u.deploymentId === void 0 || u.deploymentId === `latest`) {
				let e = await t.getDeploymentId();
				i = e, d = u.deploymentId ?? e, d === `latest` && (t.resolveLatestDeploymentId ? d = await t.resolveLatestDeploymentId() : (Qi$1.warned || (Qi$1.warned = !0, Xa.warn(`deploymentId: 'latest' has no effect in this world and was ignored. It is only supported by worlds with atomic deployments, such as Vercel. The run will target the current deployment.`, { currentDeploymentId: i })), d = e));
			} else {
				d = u.deploymentId;
				try {
					i = await t.getDeploymentId();
				} catch (e) {
					Xa.debug(`Current deployment is unavailable; starting as a cross-deployment run`, {
						deploymentId: d,
						error: String(e)
					});
				}
			}
			let te = d !== i;
			if (g && te) {
				let e = `Dynamic workflows can only start on the current deployment. This start targets ${JSON.stringify(d)} from ${i === void 0 ? `an unknown current deployment` : JSON.stringify(i)}, so no run was created.`;
				throw i === void 0 ? new O$2(e) : Z$1(e);
			}
			let h = `wrun_${t.createRunId ? t.createRunId(u) : Yi$1()}`;
			if (e?.setAttributes(vn$2(h)), g && !t.capabilities?.dynamicWorkflowCode) throw Z$1("Dynamic workflows require a World that declares `capabilities.dynamicWorkflowCode`. This World does not, so no run was created.");
			let he, ge, _e, ke, y, Le, Re, Be, He;
			if (!te) he = !0, ge = !0, _e = !0, ke = et(), y = 1, Re = !0, Be = t.specVersion, He = `same-deployment`;
			else if (typeof t.streams?.get != `function`) {
				if (m) throw Q$1(`start({ hook }) cannot verify that the target deployment (${d}) supports atomic start Hooks: the configured World has no stream channel for the capability probe.`);
				he = !1, ge = !1, _e = !1, ke = void 0, y = void 0, Re = !1, {specVersion: Be, source: He} = Ji$1(void 0, t.specVersion);
			} else {
				let { probe: n, cached: r } = await ta$1(t, {
					deploymentId: d,
					runId: h,
					namespace: u.namespace
				});
				m && oa$1(m, d, n), Le = n?.encryptionPublicKey;
				let i = tt(n?.workflowCoreVersion, n?.nodeVersion);
				he = i.framedByteStreams, ge = i.framedAbortStreams, _e = nt(i), ke = n?.nodeVersion, y = n?.hookResumeInputVersion, Re = (n?.childRunCompletionVersion ?? 0) >= 1, {specVersion: Be, source: He} = Ji$1(n, t.specVersion), e?.setAttributes({
					...mi$2(r),
					...!r && n?.latencyMs !== void 0 ? pi$2(n.latencyMs) : {},
					...!r && n?.error ? hi$2(n.error) : {}
				}), He === `probe-miss` && u.specVersion === void 0 && !$i$1.warned && ($i$1.warned = !0, Xa.warn(`The target deployment did not answer the capability probe, so the run was stamped with a fallback spec version instead of the target's own. A target on an older major version may not be able to execute it.`, {
					deploymentId: d,
					specVersion: Be,
					error: n?.error
				}));
			}
			let Ue = [], Ke = await ba$1(), b = u.specVersion ?? Be;
			u.specVersion !== void 0 && (He = `explicit`), b >= 9 && $a(t), b >= 10 && eo(t), e?.setAttributes({
				...di$2(b),
				...fi$2(He)
			});
			let Ye = (e) => new O$2(te && u.specVersion === void 0 ? `${e} spec version 4 or later, but the target deployment (${d}) runs spec version ${b}.` : `${e} a World that supports spec version 4 or later.`), x = Ft$1(b);
			if (m && b < 3) throw Q$1(`start({ hook }) requires spec version 3 or later, but this run would be stamped ${b}.`);
			m && e?.setAttributes(m.tokenRetentionUntil ? Tn$2(m.tokenRetentionUntil.toISOString()) : {});
			let Qe = u.allowReservedAttributes === !0, $e;
			if (u.attributes && Object.keys(u.attributes).length > 0) {
				if (b < 4) throw Ye(`Initial workflow attributes require`);
				for (let [e, t] of Object.entries(u.attributes)) if (typeof t != `string`) throw new O$2(`Initial workflow attribute ${JSON.stringify(e)} must be a string value.`);
				let e = w(u.attributes, { allowReservedAttributes: Qe });
				$e = Object.fromEntries(e.map(({ key: e, value: t }) => [e, t]));
			}
			let et$1;
			if (u.experimental_retention !== void 0 && u.experimental_retention !== "default") {
				if (u.experimental_retention !== 0) throw new O$2(`start({ experimental_retention }) must be 0 or 'default'; received ${JSON.stringify(u.experimental_retention)}.`);
				if (b < 4) throw Ye(`start({ experimental_retention }) requires`);
				et$1 = { ["$retention"]: `0` };
			}
			let tt$1 = b >= 4 ? Xi$1() : void 0, nt$1 = tt$1 || et$1 ? {
				...tt$1,
				...$e,
				...et$1
			} : $e, at = nt$1 ? {
				attributes: nt$1,
				...Qe || tt$1 != null || et$1 != null ? { allowReservedAttributes: !0 } : {}
			} : {};
			if (u.replayedFromRunId !== void 0 && !Nn$2.safeParse(u.replayedFromRunId).success) throw new O$2(`replayedFromRunId must be a run ID (wrun_<ulid>); received ${JSON.stringify(String(u.replayedFromRunId).slice(0, 64))}.`);
			let ot = Eo(Le), st, S;
			if (ot) st = jl(ot), S = Le;
			else {
				let e = await t.getEncryptionKeyForRun?.(h, {
					...u,
					deploymentId: d
				});
				st = e ? await Ct$1(e) : void 0, S = e ? ho((await lo(e)).publicKey) : void 0;
			}
			let ut = qi$1(fe), ft = Bt$1(u.namespace), pt = Re ? Zi$1() : void 0, ht = {
				traceCarrier: Ke,
				workflowCoreVersion: "5.9.0",
				...ft ? { queueNamespace: ft } : {},
				...ke ? { nodeVersion: ke } : {},
				features: { encryption: !!st },
				...y === void 0 ? {} : { hookResumeInputVersion: y },
				...fe ? { workflowVm: fe } : {},
				...ut === void 0 ? {} : { snapshotThreshold: ut },
				...u.replayedFromRunId ? { replayedFromRunId: u.replayedFromRunId } : {},
				...g ? { dynamicWorkflow: g.metadata } : {},
				...pt ? { ["completionParentRunId"]: pt } : {}
			};
			if (g) try {
				t.validateRunExecutionContext?.(ht);
			} catch (e) {
				throw hi$1(e);
			}
			let gt = b >= 5 && _e, _t = u.compressArguments !== !1 && gt, vt = m ? n$4() : void 0, yt = await Sd(s, h, st, Ue, globalThis, x, he, _t, Ue, ge, vt?.promise);
			m && p?.metadata !== void 0 && (m.metadata = await Ed(p.metadata, h, st, globalThis, x, gt));
			let bt, xt$1;
			if (g) {
				let n = await Md(g.code, st, gt);
				n.byteLength > 24576 && t.uploadDynamicWorkflowCode ? xt$1 = await t.uploadDynamicWorkflowCode(h, {
					workflowName: _,
					code: n
				}) : bt = n, e?.setAttributes({
					...Cn$2(!0),
					...Nn$3(g.metadata.sourceHash),
					...Pn$2(n.byteLength),
					...Fn$2(xt$1 ? `ref` : `inline`)
				});
			}
			let C$1 = g ? {
				...bt ? { dynamicWorkflowCode: bt } : {},
				...xt$1 ? { dynamicWorkflowCodeRef: xt$1 } : {}
			} : {}, Ct = t.getEnvironment?.(), wt = {
				deploymentId: d,
				workflowName: _,
				input: yt,
				executionContext: ht,
				...S ? { encryptionPublicKey: S } : {},
				...at,
				...C$1,
				...m ? { startHook: m } : {}
			}, Tt = () => t.events.create(h, {
				eventType: `run_created`,
				specVersion: b,
				eventData: wt
			}, {
				v1Compat: x,
				inBand: !1
			}), Et = () => t.queue(de, {
				runId: h,
				traceCarrier: Ke,
				...b >= 3 ? { runInput: {
					...wt,
					specVersion: b,
					...Ct === void 0 ? {} : { environment: Ct }
				} } : {}
			}, {
				deploymentId: d,
				specVersion: b,
				...u.region === void 0 ? {} : { region: u.region }
			}), Dt = () => K$1(Promise.all(Ue), (e) => {
				Xa.warn(`Background flush of workflow argument streams failed`, {
					workflowRunId: h,
					error: e instanceof Error ? e.message : String(e)
				});
			});
			if (m) {
				let r = vt;
				Dt(), e?.setAttributes(si$2(d));
				let i;
				try {
					let a;
					try {
						await Et();
					} catch (t) {
						if (ua(t)) throw t;
						e?.setAttributes(jn$2(!0)), a = { error: t };
					}
					let o, s = 0, c = () => e?.setAttributes(An$2(s));
					for (; o === void 0; s++) try {
						o = await Tt(), c();
					} catch (r) {
						if (j$1.is(r)) throw c(), r.conflictingRunId ? (Pe(e, `rejected`, Dn$2(r.conflictingRunId)), K$1(Vi$1(t, r.conflictingRunId, Ke), () => {}), new j$1(r.token, r.conflictingRunId, { kind: `start` })) : Q$1(`The World refused start Hook candidate "${h}" without naming the run that owns the token.`);
						if (F$2.is(r)) throw c(), Q$1(`The World answered start Hook candidate "${h}" with EntityConflictError instead of its admission decision.`);
						if (ua(r) && r.code !== "START_HOOK_ADMISSION_DISABLED") throw c(), r;
						if (s < sa$1.length) {
							await ca$1(sa$1[s]);
							continue;
						}
						throw c(), Pe(e, `uncertain`), new C(h, a ? `queue` : `admission`, a?.error ?? r);
					}
					if (o.run?.runId !== h) throw Q$1(`The World admitted run "${o.run?.runId}" for start Hook candidate "${h}".`);
					if (o.run.startHook?.token !== m.token) throw new x$1(`Workflow run "${h}" was created, but the World did not confirm reserving its start Hook token, so the start was not idempotent. The run is queued and may execute.`, { code: p$1.WORLD_CONTRACT_ERROR });
					if (a) for (let t = 0;; t++) try {
						await Et();
						break;
					} catch (n) {
						if (!ua(n) && t < sa$1.length) {
							await ca$1(sa$1[t]);
							continue;
						}
						throw Pe(e, `uncertain`), new C(h, `queue`, n);
					}
					i = o.run.status, r.resolve(!0);
				} finally {
					r.resolve(!1);
				}
				return Pe(e, `accepted`, yn$2(i)), new za(h, { resilientStart: !1 });
			}
			let Ot = Tt();
			if (g) {
				let { run: e } = await Ot;
				if (e.dynamicWorkflowCode === void 0) throw new O$2(`Workflow run ${h} was created, but this deployment's Workflow backend did not store its dynamic workflow code, so the run can never be replayed. It was not queued, so it will not execute. Dynamic workflows require a backend with encrypted dynamic-source storage; upgrade it, or start a workflow function from the build-time manifest instead.`);
			}
			let [kt, At] = await Promise.allSettled([Ot, Et()]);
			if (At.status === `rejected`) throw At.reason;
			let jt = !1;
			if (kt.status === `rejected`) {
				let e = kt.reason;
				if (!F$2.is(e)) {
					if (xt(e)) jt = !0, Xa.warn(`Run creation event failed, but the run was accepted via the queue. The run_created event will be re-tried async by the runtime.`, {
						workflowRunId: h,
						error: e.message
					});
					else throw e;
				}
			} else {
				let e = kt.value;
				if (!x && e.run.runId !== h) throw new O$2(`Server returned different runId than requested: expected ${h}, got ${e.run.runId}`);
			}
			return Dt(), e?.setAttributes({
				...vn$2(h),
				...si$2(d),
				...kt.status === `fulfilled` ? yn$2(kt.value.run.status) : {}
			}), new za(h, {
				resilientStart: jt,
				parentRunId: pt
			});
		}, Le = ka$1(ge, async (e) => {
			if (!m) return y(e);
			try {
				return await y(e);
			} catch (t) {
				Pe(e, `failed`), _e !== `rejected` && e?.setAttributes(kn$2(ia$1(t)));
				let n = aa$1(t);
				throw n && e?.setAttributes(On$2(n)), C.is(t) && Xa.warn(`start({ hook }) could not confirm its candidate; retrying with the same hook token is safe`, {
					workflowRunId: t.runId,
					stage: t.stage,
					...n ? { reason: n } : {},
					error: t.cause instanceof Error ? t.cause.message : String(t.cause)
				}), t;
			}
		});
		if (!m) return Le;
		try {
			return await Le;
		} catch (e) {
			throw (j$1.is(e) || x$1.is(e) && (e.code === "START_HOOK_ADMISSION_REJECTED" || e.code === p$1.WORLD_CONTRACT_ERROR)) && la$1(e), e;
		}
	});
}
function ha(e) {
	return (e.specVersion ?? 1) >= 9;
}
async function ga(e, t) {
	if (ha(t)) try {
		await e.queue(Xt$1(t.workflowName), {
			runId: t.runId,
			requestedAt: /* @__PURE__ */ new Date(),
			runSpecVersion: t.specVersion ?? 1
		}, {
			deploymentId: t.deploymentId,
			...t.specVersion === void 0 ? {} : { specVersion: t.specVersion }
		});
	} catch (e) {
		Xa.warn(`Failed to wake the run after an out-of-band write`, {
			workflowRunId: t.runId,
			error: e instanceof Error ? e.message : String(e)
		});
	}
}
async function _a(e, t, n) {
	let r = !1;
	try {
		let i = await e.runs.get(t, { resolveData: `none` }).catch((t) => {
			if (!A$1.is(t) || e.capabilities?.atomicStartHook?.active !== !0) throw t;
			r = !0;
		}), a = i ? R$1(i.specVersion, 1) : 8, o = Ft$1(a), s = {
			eventType: `run_cancelled`,
			specVersion: a,
			...n?.cancelReason === void 0 ? {} : { eventData: { cancelReason: n.cancelReason } }
		};
		await e.events.create(t, s, {
			v1Compat: o,
			...i && ha(i) ? { inBand: !1 } : {}
		}), i && (await ga(e, i), await cn$1(e, i));
	} catch (e) {
		if (x$1.is(e) && e.code === "START_HOOK_CANDIDATE_CANCELLED") return;
		throw r && A$1.is(e) ? e : Error(`Failed to cancel run ${t}: ${e instanceof Error ? e.message : String(e)}`, { cause: e });
	}
}
async function ya(e, n) {
	if (n.length === 0) throw new W$1(`deleteRuns requires at least one run ID.`);
	if (n.length > 100) throw new W$1(`deleteRuns accepts at most 100 run IDs (received ${n.length}).`);
	if (new Set(n).size !== n.length) throw new W$1(`deleteRuns requires unique run IDs (duplicates found).`);
	if (!e.runs.deleteDataMany) throw new W$1(`The configured World does not support deleting run data.`);
	let { deleteDataMany: r } = e.runs, i = (t) => r.call(e.runs, { runIds: t }), a = $l.getStore() !== void 0, o = await Sa(i, n, a);
	if (a) {
		let e = Ca(o);
		if (e.length > 0) {
			await new Promise((e) => setTimeout(e, ba));
			let t = await Sa(i, e.map((e) => e.runId), a), n = new Map(t.map((e) => [e.runId, e]));
			o = o.map((e) => n.get(e.runId) ?? e), e = Ca(o);
		}
		if (e.length > 0) {
			let t = [...new Set(e.map((e) => e.code))];
			throw new G$1(`Deleting the data of ${Ta(e.map((e) => e.runId))} failed (${t.join(`, `)}) and will be retried.`, { retryAfter: xa });
		}
	}
	return {
		summary: wa(o),
		results: o
	};
}
const ba = 1e3;
const xa = 1e4;
async function Sa(e, t, n) {
	let r;
	try {
		r = await e(t);
	} catch (e) {
		throw n && H$1.is(e) ? new G$1(`The World rate-limited deleting the data of ${Ta(t)}.`, { retryAfter: typeof e.retryAfter == `number` ? e.retryAfter * 1e3 : xa }) : e;
	}
	let i = new Map(r.results.map((e) => [e.runId, e]));
	if (i.size !== r.results.length || r.results.length !== t.length || !t.every((e) => i.has(e))) {
		let e = t.filter((e) => !i.has(e));
		throw Error(`The World did not answer the deletion of the data of ${Ta(e.length > 0 ? e : t)} with exactly one result per run (requested ${t.length}, received ${r.results.length}).`);
	}
	return t.map((e) => i.get(e));
}
function Ca(e) {
	return e.filter((e) => e.outcome === `failed` && e.retryable);
}
function wa(e) {
	let t = (t) => e.filter((e) => e.outcome === t).length;
	return {
		requested: e.length,
		deleted: t(`deleted`),
		alreadyDeleted: t(`already_deleted`),
		skipped: t(`skipped`),
		notCreated: t(`not_created`),
		notFound: t(`not_found`),
		failed: t(`failed`)
	};
}
function Ta(e) {
	let t = e.slice(0, 3).join(`, `), n = e.length > 3 ? ` and ${e.length - 3} more` : ``;
	return `${e.length === 1 ? `run` : `runs`} ${t}${n}`;
}
const $$1 = e$3(`@workflow/core//pendingWakeUpWaits`, 1, () => ({ byRun: /* @__PURE__ */ new Map() }));
function ka(e, t) {
	let n = $$1.byRun.get(e) ?? /* @__PURE__ */ new Set(), r = t.filter((e) => !n.has(e));
	for (let e of r) n.add(e);
	for ($$1.byRun.delete(e), $$1.byRun.set(e, n); $$1.byRun.size > 1e3;) {
		let e = $$1.byRun.keys().next().value;
		if (e === void 0) break;
		$$1.byRun.delete(e);
	}
	return () => {
		let t = $$1.byRun.get(e);
		if (t) {
			for (let e of r) t.delete(e);
			t.size === 0 && $$1.byRun.delete(e);
		}
	};
}
async function Aa(e, t, n) {
	try {
		let r = await e.runs.get(t, { resolveData: `none` }), i = Ft$1(r.specVersion), a = [], o = null;
		do {
			let n = await e.events.list({
				runId: t,
				pagination: {
					sortOrder: `asc`,
					...o ? { cursor: o } : {}
				},
				resolveData: `none`,
				...r.specVersion !== void 0 && { specVersion: r.specVersion }
			});
			a.push(...n.data), o = n.hasMore ? n.cursor : null;
		} while (o);
		let s = a.filter((e) => e.eventType === `wait_created`), c = new Set(a.filter((e) => e.eventType === `wait_completed`).map((e) => e.correlationId)), l = s.filter((e) => !c.has(e.correlationId));
		if (n?.correlationIds && n.correlationIds.length > 0) {
			let e = new Set(n.correlationIds);
			l = l.filter((t) => t.correlationId && e.has(t.correlationId));
		}
		if ((r.specVersion ?? 0) >= 9) {
			let i = l.flatMap((e) => e.correlationId ? [e.correlationId] : []);
			if (i.length > 0) {
				let a = ka(t, i);
				try {
					await e.queue(Xt$1(r.workflowName, n?.namespace), {
						runId: t,
						runSpecVersion: r.specVersion ?? 1,
						completeWaits: i
					}, {
						deploymentId: r.deploymentId,
						specVersion: R$1(r.specVersion, 1)
					});
				} catch (e) {
					throw a(), e;
				}
			}
			return { stoppedCount: i.length };
		}
		let u = [], d = 0;
		for (let n of l) {
			if (!n.correlationId) continue;
			let a = i ? {
				eventType: `wait_completed`,
				correlationId: n.correlationId
			} : {
				eventType: `wait_completed`,
				correlationId: n.correlationId,
				specVersion: R$1(r.specVersion),
				eventData: { resumeAt: n.eventData.resumeAt }
			};
			try {
				await e.events.create(t, a, {
					v1Compat: i,
					inBand: !1
				}), d++;
			} catch (e) {
				F$2.is(e) ? d++ : u.push(e instanceof Error ? e : Error(String(e)));
			}
		}
		if (d > 0 && await e.queue(Xt$1(r.workflowName, n?.namespace), {
			runId: t,
			runSpecVersion: r.specVersion ?? 1
		}, {
			deploymentId: r.deploymentId,
			specVersion: R$1(r.specVersion, 1)
		}), u.length > 0) throw AggregateError(u, `Failed to complete ${u.length}/${l.length} pending wait(s) for run ${t}`);
		return { stoppedCount: d };
	} catch (e) {
		throw e instanceof AggregateError ? e : Error(`Failed to wake up run ${t}: ${e instanceof Error ? e.message : String(e)}`, { cause: e });
	}
}
function Na(e, t, n) {
	if (t >= 10 || !xt(e)) return;
	let r = Math.min(n * 2 ** t, Math.max(3e4, n)), i = e.retryAfter, a = typeof i == `number` && Number.isFinite(i) ? i * 1e3 : 0;
	return Math.max(r, Math.min(a, 3e5));
}
const Pa = /* @__PURE__ */ new Set([`completed`, `failed`]);
const Fa = [
	1e3,
	3e3,
	6e3
];
function Ia() {
	return s$3(`WORKFLOW_RETURN_VALUE_POLL_INTERVAL_MS`, 1e3, {
		integer: !0,
		min: 1
	});
}
function La() {
	return s$3(`WORKFLOW_RETURN_VALUE_WAIT_MS`, 5e4, {
		integer: !0,
		min: 1
	});
}
function Ra() {
	return s$3(`WORKFLOW_RETURN_VALUE_MAX_LONG_POLLS`, 10, {
		integer: !0,
		min: 1
	});
}
var za = class e {
	static [Ls](e) {
		return {
			runId: e.runId,
			resilientStart: e.#r,
			...e.#i ? { parentRunId: e.#i } : {}
		};
	}
	static [Rs](t) {
		return new e(t.runId, {
			resilientStart: t.resilientStart,
			parentRunId: t.parentRunId
		});
	}
	runId;
	#e;
	get #t() {
		return this.#e ||= io(), this.#e;
	}
	#n = null;
	#r = !1;
	#i;
	constructor(e, t) {
		this.runId = e, this.#r = t?.resilientStart ?? !1, this.#i = t?.parentRunId;
	}
	#a(e) {
		return this.#n ||= (async () => {
			let t = await this.#t;
			if (!t.getEncryptionKeyForRun) return;
			let n;
			if (e) n = await t.getEncryptionKeyForRun(e);
			else {
				let { deploymentId: e } = await t.runs.get(this.runId, { resolveData: `none` });
				n = await t.getEncryptionKeyForRun(this.runId, { deploymentId: e });
			}
			return n ? await Nl(n) : void 0;
		})(), this.#n;
	}
	#o() {
		return () => this.#a();
	}
	async wakeUp(e) {
		"use step";
		return Aa(await this.#t, this.runId, e);
	}
	async cancel(e) {
		"use step";
		let t = await this.#t, n = await t.runs.get(this.runId, { resolveData: `none` }).catch((e) => {
			if (!A$1.is(e) || t.capabilities?.atomicStartHook?.active !== !0) throw e;
		}), r = {
			eventType: `run_cancelled`,
			specVersion: n ? R$1(n.specVersion) : 8,
			...e?.cancelReason === void 0 ? {} : { eventData: { cancelReason: e.cancelReason } }
		};
		if (n) ha(n) ? await t.events.create(this.runId, r, { inBand: !1 }) : await t.events.create(this.runId, r), await ga(t, n), await cn$1(t, n);
		else try {
			await t.events.create(this.runId, r);
		} catch (e) {
			if (x$1.is(e) && e.code === "START_HOOK_CANDIDATE_CANCELLED") return;
			throw e;
		}
	}
	async delete() {
		"use step";
		let { results: e } = await ya(await this.#t, [this.runId]);
		return e[0];
	}
	get exists() {
		"use step";
		return this.#t.then((e) => e.runs.get(this.runId, { resolveData: `none` }).then(() => !0).catch((e) => {
			if (A$1.is(e)) return !1;
			throw e;
		}));
	}
	get status() {
		"use step";
		return this.#t.then((e) => e.runs.get(this.runId, { resolveData: `none` }).then((e) => e.status));
	}
	get returnValue() {
		return ft(this.runId, this.#i, () => this.readReturnValue(), (t) => e.readFinishedRunIds(t)) ?? this.readReturnValue();
	}
	async readReturnValue() {
		"use step";
		return this.#l();
	}
	static async readFinishedRunIds(e) {
		"use step";
		let t = await io(), n = /* @__PURE__ */ new Set(), r = 0;
		return await Promise.all(Array.from({ length: Math.min(20, e.length) }, async () => {
			for (let i = e[r++]; i !== void 0; i = e[r++]) try {
				let e = await t.runs.get(i, { resolveData: `none` });
				dt(e.status) && n.add(i);
			} catch (e) {
				if (!A$1.is(e)) throw e;
				n.add(i);
			}
		})), e.filter((e) => n.has(e));
	}
	get workflowName() {
		"use step";
		return this.#t.then((e) => e.runs.get(this.runId, { resolveData: `none` }).then((e) => e.workflowName));
	}
	get createdAt() {
		"use step";
		return this.#t.then((e) => e.runs.get(this.runId, { resolveData: `none` }).then((e) => e.createdAt));
	}
	get startedAt() {
		"use step";
		return this.#t.then((e) => e.runs.get(this.runId, { resolveData: `none` }).then((e) => e.startedAt));
	}
	get completedAt() {
		"use step";
		return this.#t.then((e) => e.runs.get(this.runId, { resolveData: `none` }).then((e) => e.completedAt));
	}
	get readable() {
		return this.getReadable();
	}
	getReadable(e = {}) {
		"use step";
		let { ops: t = [], global: n = globalThis, startIndex: r, namespace: a } = e, o = tu(this.runId, a), s = this.#o(), c = fd(n, t, this.runId, o, r, s), l = this.#t, u = this.runId;
		return Object.assign(c, { getTailIndex: async () => (await (await l).streams.getInfo(u, o)).tailIndex });
	}
	get writable() {
		return this.getWritable();
	}
	getWritable(e = {}) {
		"use step";
		let { ops: t = [], global: n = globalThis, namespace: r } = e, i = tu(this.runId, r), a, o, s = () => (a ??= this.#s().then(async (e) => {
			let t = {
				key: await cd(this.runId, e.deploymentId, e.encryptionPublicKey),
				deploymentId: e.deploymentId,
				encryptionPublicKey: e.encryptionPublicKey
			};
			return ud(o, t), t;
		}), a);
		return o = dd({
			global: n,
			ops: t,
			runId: this.runId,
			name: i,
			key: () => s().then(({ key: e }) => e)
		}), o;
	}
	async #s() {
		let e = await this.#t, t = this.#r ? Fa.length : 0, n = 0;
		for (;;) try {
			return await e.runs.get(this.runId, { resolveData: `none` });
		} catch (e) {
			if (!A$1.is(e) || n >= t) throw e;
			let r = Fa[n];
			n++, await new Promise((e) => setTimeout(e, r));
		}
	}
	async #c(e) {
		let t = e.expiredAt;
		if (t != null && t <= /* @__PURE__ */ new Date()) throw new R$2(`Run "${this.runId}" ${e.status === `completed` ? `completed` : `is ${e.status}`}, but its data expired at ${t.toISOString()} and is no longer readable.`, this.runId, e.status, t);
		if (e.status === `completed`) {
			let t = await this.#a(e);
			return await Td(e.output, this.runId, t);
		}
		if (e.status === `cancelled`) throw new pe$1(this.runId);
		if (e.status === `failed`) {
			let t = await this.#a(e), n;
			try {
				n = await Fd(e.error, this.runId, t);
			} catch {
				n = Error(`Failed to hydrate workflow run error`);
			}
			throw new E$2(this.runId, n, { errorCode: e.errorCode });
		}
		throw new D$1(this.runId, e.status);
	}
	async #l() {
		let e = await this.#t, t = 0, n = this.#r ? Fa.length : 0, r = e.runs.waitForTerminalStatus?.bind(e.runs), i = 0, a = Ra(), o = 0;
		for (;;) {
			let s = Date.now();
			try {
				let t = r && i < a, n = t ? await r(this.runId, {
					timeoutMs: La(),
					resolveData: `none`
				}) : await e.runs.get(this.runId, { resolveData: `none` });
				if (t && i++, n.status === `cancelled`) throw new pe$1(this.runId);
				if (Pa.has(n.status)) {
					let t = await e.runs.get(this.runId, { resolveData: `all` });
					return await this.#c(t);
				}
				throw new D$1(this.runId, n.status);
			} catch (e) {
				if (D$1.is(e)) {
					o = 0;
					let e = Ia() - (Date.now() - s);
					e > 0 && await new Promise((t) => setTimeout(t, e));
					continue;
				}
				if (A$1.is(e) && t < n) {
					let e = Fa[t];
					t++, await new Promise((t) => setTimeout(t, e));
					continue;
				}
				let r = Na(e, o, Ia());
				if (r !== void 0) {
					o++, Xa.warn(`Transient World error while awaiting returnValue; retrying`, {
						workflowRunId: this.runId,
						attempt: o,
						retryDelayMs: r,
						errorName: e instanceof Error ? e.name : void 0,
						errorMessage: e instanceof Error ? e.message : String(e)
					}), await new Promise((e) => setTimeout(e, r));
					continue;
				}
				throw e;
			}
		}
	}
};
function Ba(e) {
	return new za(e);
}
const t$2 = Symbol.for(`@workflow/core/basePath`);
const n$2 = globalThis;
function r$2(e) {
	n$2[t$2] = e ?? ``;
}
function i$2() {
	return n$2[t$2] ?? ``;
}
function a(e) {
	return new URL(e), `${e.replace(/[?#].*$/, ``).replace(/\/+$/, ``)}${i$2()}`;
}
function o$2(t, n) {
	let r = new URL(t);
	return r.pathname = `${r.pathname.replace(/\/+$/, ``)}/.well-known/workflow/v1/${c$1(n)}`, r.search = n.type === `health` ? `__health` : ``, r.hash = ``, r.toString();
}
function s$2(e, t) {
	if (!t.startsWith(`/`)) throw TypeError(`App route "${t}" must start with "/"`);
	let n = new URL(e);
	return n.pathname = `${n.pathname.replace(/\/+$/, ``)}${t}`, n.search = ``, n.hash = ``, n.toString();
}
function c$1(e) {
	switch (e.type) {
		case `flow`:
		case `health`: return `flow`;
		case `manifest`: return `manifest.json`;
		case `webhook`: return `webhook/${encodeURIComponent(e.token)}`;
	}
	throw Error(`Unsupported workflow route: ${String(e.type)}`);
}
function l$1() {
	return `${i$2()}/.well-known/workflow/v1/flow?__health`;
}
function e$1(e, t) {
	if (t !== !0 && typeof e == `string` && e.startsWith(`$`)) throw RangeError(`rate limit key ${JSON.stringify(e.slice(0, 64))} starts with the reserved prefix "$": that namespace is reserved for Workflow SDK libraries. Set { allowReservedKey: true } only if your caller is one.`);
}
const t$1 = Math.log2(4);
function n$1(e, t = 0) {
	let n = Math.min(Math.max(5e3, e * .1), 6e4);
	return Math.min(n * 2 ** t, n * 4);
}
function r$1(e) {
	return n$1(e, t$1) + e;
}
function i$1(e) {
	let i = e.nowMs - e.acquireAt.getTime();
	return i <= n$1(e.periodMs, e.lateWakes) ? `acquire` : e.lateWakes < t$1 || i > r$1(e.periodMs) ? `reserve_again` : e.nowMs > e.expiresAt.getTime() ? `fail` : `acquire_late`;
}
function o$1(e) {
	if (typeof e.key != `string` || e.key.length === 0) throw RangeError(`rate limit key must be a non-empty string`);
	let t = new TextEncoder().encode(e.key).byteLength;
	if (t > 512) throw RangeError(`rate limit key is ${t} bytes, more than the 512 allowed`);
	if (!Number.isSafeInteger(e.limit) || e.limit < 1) throw RangeError(`rate limit must be a positive integer, got ${e.limit}`);
	if (!Number.isSafeInteger(e.periodMs) || e.periodMs < 1) throw RangeError(`rate limit period must be a positive whole number of milliseconds, got ${e.periodMs}`);
	if (e.periodMs > 864e5) throw RangeError(`rate limit period of ${e.periodMs}ms is longer than the 24 hours allowed`);
	if (e.burst !== void 0 && (!Number.isSafeInteger(e.burst) || e.burst < 1)) throw RangeError(`rate limit burst must be a whole number of at least 1, got ${e.burst}`);
	if (e.burst !== void 0 && (e.burst - 1) * e.periodMs > 864e5 * e.limit) throw RangeError(`rate limit burst of ${e.burst} saves up more than 24 hours of a limit of ${e.limit} per ${e.periodMs}ms`);
}
function s$1(e) {
	return Math.max(1, Math.ceil(e.periodMs * 1e3 / e.limit));
}
function c(e) {
	let t = e.burst ?? 1, n = Math.ceil((t - 1) * e.periodMs * 1e3 / e.limit);
	return Math.min((t - 1) * s$1(e), Math.max(e.periodMs * 1e3, n));
}
function l(e) {
	let { intervalUs: t, nowUs: n } = e, r = e.toleranceUs ?? 0, i = e.tatUs === void 0 ? n : Math.max(n, e.tatUs - r);
	return i > Math.min(e.deadlineUs, 2 ** 53 - 1 - t - r) ? {
		status: `deadline_exceeded`,
		wouldAcquireAtUs: i
	} : {
		status: `reserved`,
		acquireAtUs: i,
		tatUs: Math.max(e.tatUs ?? n, n) + t
	};
}
const e = `0123456789ABCDEFGHJKMNPQRSTVWXYZ`;
const t = (() => {
	let t = (/* @__PURE__ */ new Int8Array(128)).fill(-1);
	for (let n = 0; n < 32; n++) t[e.charCodeAt(n)] = n;
	for (let n = 0; n < 32; n++) {
		let r = e[n].toLowerCase();
		r !== e[n] && (t[r.charCodeAt(0)] = n);
	}
	return t;
})();
function n(e) {
	if (typeof e != `string`) throw TypeError(`Expected ULID string, got ${typeof e}`);
	if (e.length !== 26) throw Error(`Invalid ULID length: expected 26, got ${e.length}`);
	let n = /* @__PURE__ */ new Uint8Array(26);
	for (let r = 0; r < 26; r++) {
		let i = e.charCodeAt(r), a = i < 128 ? t[i] : -1;
		if (a < 0) throw Error(`Invalid Crockford-Base32 character at index ${r}: ${JSON.stringify(e[r])}`);
		n[r] = a;
	}
	if (n[0] & 24) throw Error(`Invalid ULID: top 2 bits must be zero (first char > '7'): ${JSON.stringify(e[0])}`);
	let r = /* @__PURE__ */ new Uint8Array(16), i = n[0] & 7, a = 3, o = 0;
	for (let e = 1; e < 26; e++) for (i = i << 5 | n[e], a += 5; a >= 8;) a -= 8, r[o++] = i >> a & 255;
	if (o !== 16 || a !== 0) throw Error(`Internal error: ULID bit packing did not consume cleanly`);
	return r;
}
function r(t) {
	if (t.length !== 16) throw Error(`Invalid byte length: expected 16, got ${t.length}`);
	let n = 0, r = 0;
	n = 0, r = 2;
	let i = ``;
	for (let a = 0; a < 16; a++) for (n = n << 8 | t[a], r += 8; r >= 5;) r -= 5, i += e[n >> r & 31];
	if (i.length !== 26 || r !== 0) throw Error(`Internal error: ULID bit packing did not flush cleanly`);
	return i;
}
const o = new Map(Object.entries({
	unknown: 0,
	iad1: 1,
	sfo1: 2,
	pdx1: 3,
	cle1: 4,
	yul1: 5,
	gru1: 6,
	dub1: 7,
	lhr1: 8,
	cdg1: 9,
	fra1: 10,
	bru1: 11,
	arn1: 12,
	hel1: 13,
	zrh1: 14,
	cpt1: 15,
	dxb1: 16,
	bom1: 17,
	sin1: 18,
	hkg1: 19,
	hnd1: 20,
	icn1: 21,
	kix1: 22,
	syd1: 23
}).filter((e) => e[0] !== `unknown`).map(([e, t]) => [t, e]));
function s(e) {
	return o.get(e) ?? null;
}
function d(e) {
	let t = n(e), i = !!(t[0] & 128);
	t[0] &= -129;
	let a = r(t);
	if (!i) return {
		tagged: !1,
		ulid: a,
		version: null,
		regionId: null,
		region: null
	};
	let o = (t[6] & 252) >> 2;
	return {
		tagged: !0,
		ulid: a,
		version: (t[6] & 3) << 3 | (t[7] & 224) >> 5,
		regionId: o,
		region: s(o)
	};
}
function Qt(e) {
	return e instanceof m || e instanceof h || e instanceof g$1 || e instanceof y;
}
const $t = `The workflow event log contains orphaned or mismatched events and cannot be replayed. This is an internal workflow SDK error; please report it with the runId.`;
const en = `The workflow replay between step boundaries took too long. This bounds workflow-VM and event-log replay time only — step bodies (\`"use step"\` functions) are excluded. This usually means the event log is unusually large or the workflow function is doing heavy synchronous work in workflow code outside of step bodies. Run long-running workflows on the QuickJS VM with snapshotting by setting WORKFLOW_VM=quickjs in the environment that starts runs. Snapshotted QuickJS runs resume without replaying the full event log and are exempt from the default per-run event limit. Runs keep the VM they started with. You can also override the default budget via the WORKFLOW_REPLAY_TIMEOUT_MS env var.`;
const tn = `The workflow exceeded the maximum number of events per run. If the run is expected to be long-running: Run long-running workflows on the QuickJS VM with snapshotting by setting WORKFLOW_VM=quickjs in the environment that starts runs. Snapshotted QuickJS runs resume without replaying the full event log and are exempt from the default per-run event limit. Runs keep the VM they started with. Otherwise, check for unbounded work in the workflow function (e.g. a loop that keeps creating steps without terminating), or split the work into child workflows.`;
const nn = `Dynamic workflows are not enabled for this project. Set the WORKFLOW_EXPERIMENTAL_DYNAMIC_WORKFLOWS=1 environment variable on your project, then redeploy (or restart your dev server) so the new value takes effect.`;
p$1.REPLAY_TIMEOUT, p$1.MAX_DELIVERIES_EXCEEDED, p$1.MAX_EVENTS_EXCEEDED, p$1.CORRUPTED_EVENT_LOG, p$1.STREAM_ERROR, p$1.WORLD_CONTRACT_ERROR, p$1.DEPLOYMENT_MISMATCH, p$1.WORKFLOW_NOT_REGISTERED, p$1.RUNTIME_ERROR;
function rn(e, t) {
	let n = t ?? St(e);
	return se.is(e) ? {
		attribution: `user`,
		errorCode: n,
		hint: `A value passed across a workflow/step boundary could not be serialized. See the error message for the offending path and the Learn More link for details.`
	} : Qt(e) ? {
		attribution: `user`,
		errorCode: n,
		hint: `A workflow-only or step-only API was called from the wrong context. The error message includes the exact API and how to move the call.`
	} : T$1.is(e) ? {
		attribution: `user`,
		errorCode: n,
		hint: nn
	} : ne.is(e) ? {
		attribution: `sdk`,
		errorCode: n,
		hint: $t
	} : n === p$1.DEPLOYMENT_MISMATCH ? {
		attribution: `sdk`,
		errorCode: n,
		hint: `The run was delivered to a deployment other than the deployment it is pinned to, and was stopped to protect against code-skew errors after the runtime failed to re-route it there. Verify that the run's deployment is still available and that queue callbacks route to it.`
	} : n === p$1.WORKFLOW_NOT_REGISTERED ? {
		attribution: `sdk`,
		errorCode: n,
		hint: `The deployment that executed this run does not have its workflow registered. Usually the run was started or replayed against a deployment where the workflow was renamed, moved, or removed, or the build did not bundle it. Check the workflowId and the deployment the run is pinned to.`
	} : e instanceof O$2 ? {
		attribution: `sdk`,
		errorCode: n,
		hint: `This is an internal workflow SDK error, not a bug in your code. If it keeps happening, please report it with the stack trace and the runId.`
	} : n === p$1.REPLAY_TIMEOUT ? {
		attribution: `sdk`,
		errorCode: n,
		hint: en
	} : n === p$1.MAX_DELIVERIES_EXCEEDED ? {
		attribution: `sdk`,
		errorCode: n,
		hint: `The workflow queue exceeded its max-delivery budget. This usually indicates a persistent runtime failure — check the most recent stack traces for the underlying cause.`
	} : n === p$1.MAX_EVENTS_EXCEEDED ? {
		attribution: `user`,
		errorCode: n,
		hint: tn
	} : n === p$1.CORRUPTED_EVENT_LOG ? {
		attribution: `sdk`,
		errorCode: n,
		hint: $t
	} : n === p$1.STREAM_ERROR ? {
		attribution: `sdk`,
		errorCode: n,
		hint: `Workflow stream infrastructure failed while reading or writing data. This is an SDK or backend failure, not an error in your workflow code; please retry the run and report persistent failures with the runId.`
	} : n === p$1.WORLD_CONTRACT_ERROR ? {
		attribution: `sdk`,
		errorCode: n,
		hint: `The workflow backend returned data that violated the SDK contract. This is not retryable; please report it with the stack trace and runId.`
	} : {
		attribution: `user`,
		errorCode: n
	};
}
const an = e$3(`@workflow/core//computeInstanceId`, 1, () => ({ id: void 0 }));
function on() {
	return an.id ??= `cinst_${oe()}`, an.id;
}
var sn = class {
	limitMs;
	elapsedMs = 0;
	intervalStart;
	constructor(e = yt()) {
		this.limitMs = e, this.intervalStart = Date.now();
	}
	get configuredLimitMs() {
		return this.limitMs;
	}
	elapsed() {
		let e = this.intervalStart === null ? 0 : Date.now() - this.intervalStart;
		return this.elapsedMs + e;
	}
	pause() {
		this.intervalStart !== null && (this.elapsedMs += Date.now() - this.intervalStart, this.intervalStart = null);
	}
	resume() {
		this.intervalStart = Date.now();
	}
	isExhausted() {
		return this.elapsed() >= this.limitMs;
	}
};
var cn = class extends Error {
	name = `ReplayTimeoutRetryError`;
};
async function ln(e) {
	let { runId: t, workflowName: n, requestId: r, attempt: i, limitMs: a, slotSnapshot: o } = e, s = Xa.forRun(t, n), c = bt$1();
	if (i <= c) throw s.warn(`Workflow replay exceeded timeout; retrying delivery`, {
		timeoutMs: a,
		attempt: i,
		maxRetries: c
	}), new cn(`Workflow replay exceeded maximum duration (${a / 1e3}s)`);
	let l = await Wt$1(), u = rn(void 0, p$1.REPLAY_TIMEOUT);
	s.error(`Workflow replay exceeded timeout and max retries exceeded. Failing the run`, {
		timeoutMs: a,
		attempt: i,
		maxRetries: c,
		errorCode: u.errorCode,
		errorAttribution: u.attribution
	});
	let d = Vn$3(l, t), f = new W$1(_$1(`Workflow replay exceeded maximum duration (${a / 1e3}s) after ${i} attempts`, {
		hint: `Replay time grows with the size of the event log. Run long-running workflows on the QuickJS VM with snapshotting by setting WORKFLOW_VM=quickjs in the environment that starts runs. Snapshotted QuickJS runs resume without replaying the full event log and are exempt from the default per-run event limit. Runs keep the VM they started with.`,
		slug: y$1.REPLAY_TIMEOUT
	})), p = await d(), m = await Pd(f, t, p), h = {
		eventType: `run_failed`,
		specVersion: R$1(e.runSpecVersion),
		eventData: {
			error: m,
			errorCode: p$1.REPLAY_TIMEOUT
		}
	}, g = {
		requestId: r,
		...o
	};
	await sn$1(l, (await (e.writeEvent ? e.writeEvent(h, g) : l.events.create(t, h, g)))?.run ?? t, n, m, p, p$1.REPLAY_TIMEOUT);
}
function un(e, t) {
	if (e && Number.isFinite(e.resumeRequestedAtMs) && Number.isFinite(e.queuePublishRequestedAtMs)) return {
		trigger: `hook`,
		...e.strategy === `lazy` || e.strategy === `parallel` || e.strategy === `sequential` ? { strategy: e.strategy } : {},
		resumeRequestedAtMs: e.resumeRequestedAtMs,
		queuePublishRequestedAtMs: e.queuePublishRequestedAtMs,
		consumerStartedAtMs: e.consumerStartedAtMs ?? NaN,
		...e.replayStartedAtMs === void 0 ? {} : { replayStartedAtMs: e.replayStartedAtMs },
		...e.nextStepEncounteredAtMs === void 0 ? {} : { nextStepEncounteredAtMs: e.nextStepEncounteredAtMs },
		...e.setupSource === `hook_preload` || e.setupSource === `run_started` || e.setupSource === `event_load` ? { setupSource: e.setupSource } : {},
		stepExecution: t
	};
}
function dn(e) {
	if (e && Number.isFinite(e.consumerStartedAtMs)) return {
		resumeRequestedAtMs: e.resumeRequestedAtMs,
		queuePublishRequestedAtMs: e.queuePublishRequestedAtMs,
		...e.strategy === void 0 ? {} : { strategy: e.strategy },
		consumerStartedAtMs: e.consumerStartedAtMs,
		...e.replayStartedAtMs === void 0 ? {} : { replayStartedAtMs: e.replayStartedAtMs },
		...e.nextStepEncounteredAtMs === void 0 ? {} : { nextStepEncounteredAtMs: e.nextStepEncounteredAtMs },
		...e.setupSource === void 0 ? {} : { setupSource: e.setupSource }
	};
}
function fn(e) {
	let t = [
		e.resumeRequestedAtMs,
		e.queuePublishRequestedAtMs,
		e.consumerStartedAtMs,
		e.replayStartedAtMs,
		e.nextStepEncounteredAtMs,
		e.stepClaimStartedAtMs,
		...e.stepClaimCompletedAtMs === void 0 ? [] : [e.stepClaimCompletedAtMs],
		e.stepCodeStartedAtMs
	];
	for (let e of t) if (typeof e != `number` || !Number.isFinite(e)) return;
	for (let e = 1; e < t.length; e++) if (t[e] < t[e - 1]) return;
	return t;
}
function pn(e) {
	let { tracking: t } = e;
	if (!t || e.attempt !== 1 || t.replayStartedAtMs === void 0 || t.nextStepEncounteredAtMs === void 0 || e.stepClaimStartedAtMs === void 0) return;
	let n = {
		resumeRequestedAtMs: t.resumeRequestedAtMs,
		queuePublishRequestedAtMs: t.queuePublishRequestedAtMs,
		consumerStartedAtMs: t.consumerStartedAtMs,
		replayStartedAtMs: t.replayStartedAtMs,
		nextStepEncounteredAtMs: t.nextStepEncounteredAtMs,
		stepClaimStartedAtMs: e.stepClaimStartedAtMs,
		stepClaimCompletedAtMs: e.stepClaimCompletedAtMs,
		stepCodeStartedAtMs: e.stepCodeStartedAtMs
	};
	if (!fn(n)) return;
	let { resumeRequestedAtMs: r, queuePublishRequestedAtMs: i, consumerStartedAtMs: a, replayStartedAtMs: o, nextStepEncounteredAtMs: c, stepClaimStartedAtMs: l, stepClaimCompletedAtMs: u, stepCodeStartedAtMs: d } = n;
	return {
		...ki$2(d - r),
		...Ai$2(i - r),
		...ji$2(a - i),
		...Mi$2(o - a),
		...Ni$2(c - o),
		...Pi$2(l - c),
		...u === void 0 ? {} : Fi$2(u - l),
		...Ii$2(d - (u ?? l)),
		...Li$2(t.trigger),
		...t.strategy === void 0 ? {} : Ri$2(t.strategy),
		...t.setupSource === void 0 ? {} : zi$2(t.setupSource),
		...Bi$2(t.stepExecution)
	};
}
function mn(e, t) {
	try {
		e.stack = t;
		return;
	} catch {}
	try {
		Object.defineProperty(e, "stack", {
			value: t,
			writable: !0,
			configurable: !0
		});
	} catch {}
}
var hn = 44;
var gn = `ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/`;
var _n = /* @__PURE__ */ new Uint8Array(64);
var vn = /* @__PURE__ */ new Uint8Array(128);
for (let e = 0; e < gn.length; e++) {
	let t = gn.charCodeAt(e);
	_n[e] = t, vn[t] = e;
}
function q(e) {
	let t = 0, n = 0, r = 0;
	do
		r = vn[e.next()], t |= (r & 31) << n, n += 5;
	while (r & 32);
	return t;
}
function yn(e) {
	return e & 1 ? -2147483648 | -(e >>> 1) : e >>> 1;
}
function bn(e, t) {
	return e.pos >= t ? !1 : e.peek() !== hn;
}
var xn = class {
	constructor(e) {
		this.pos = 0, this.buffer = e;
	}
	next() {
		return this.buffer.charCodeAt(this.pos++);
	}
	peek() {
		return this.buffer.charCodeAt(this.pos);
	}
	indexOf(e) {
		let { buffer: t, pos: n } = this, r = t.indexOf(e, n);
		return r === -1 ? t.length : r;
	}
};
function Sn(e) {
	let { length: t } = e, n = new xn(e), r = [], i = 0, a = 0, o = 0, s = 0, c = 0;
	do {
		let e = n.indexOf(`;`), t = [], l = !0, u = 0;
		for (i = 0; n.pos < e;) {
			let r;
			i += yn(q(n)), i < u && (l = !1), u = i, bn(n, e) ? (a += yn(q(n)), o += yn(q(n)), s += yn(q(n)), bn(n, e) ? (c += yn(q(n)), r = [
				i,
				a,
				o,
				s,
				c
			]) : r = [
				i,
				a,
				o,
				s
			]) : r = [i], t.push(r), n.pos++;
		}
		l || Cn(t), r.push(t), n.pos = e + 1;
	} while (n.pos <= t);
	return r;
}
function Cn(e) {
	e.sort(wn);
}
function wn(e, t) {
	return e[0] - t[0];
}
const Tn = /^[\w+.-]+:\/\//;
const En = /^([\w+.-]+:)\/\/([^@/#?]*@)?([^:/#?]*)(:\d+)?(\/[^#?]*)?(\?[^#]*)?(#.*)?/;
const Dn = /^file:(?:\/\/((?![a-z]:)[^/#?]*)?)?(\/?[^#?]*)(\?[^#]*)?(#.*)?/i;
function On(e) {
	return Tn.test(e);
}
function kn(e) {
	return e.startsWith(`//`);
}
function An(e) {
	return e.startsWith(`/`);
}
function jn(e) {
	return e.startsWith(`file:`);
}
function Mn(e) {
	return /^[.?#]/.test(e);
}
function Nn(e) {
	let t = En.exec(e);
	return Fn(t[1], t[2] || ``, t[3], t[4] || ``, t[5] || `/`, t[6] || ``, t[7] || ``);
}
function Pn(e) {
	let t = Dn.exec(e), n = t[2];
	return Fn(`file:`, ``, t[1] || ``, ``, An(n) ? n : `/` + n, t[3] || ``, t[4] || ``);
}
function Fn(e, t, n, r, i, a, o) {
	return {
		scheme: e,
		user: t,
		host: n,
		port: r,
		path: i,
		query: a,
		hash: o,
		type: 7
	};
}
function In(e) {
	if (kn(e)) {
		let t = Nn(`http:` + e);
		return t.scheme = ``, t.type = 6, t;
	}
	if (An(e)) {
		let t = Nn(`http://foo.com` + e);
		return t.scheme = ``, t.host = ``, t.type = 5, t;
	}
	if (jn(e)) return Pn(e);
	if (On(e)) return Nn(e);
	let t = Nn(`http://foo.com/` + e);
	return t.scheme = ``, t.host = ``, t.type = e ? e.startsWith(`?`) ? 3 : e.startsWith(`#`) ? 2 : 4 : 1, t;
}
function Ln(e) {
	if (e.endsWith(`/..`)) return e;
	let t = e.lastIndexOf(`/`);
	return e.slice(0, t + 1);
}
function Rn(e, t) {
	zn(t, t.type), e.path = e.path === `/` ? t.path : Ln(t.path) + e.path;
}
function zn(e, t) {
	let n = t <= 4, r = e.path.split(`/`), i = 1, a = 0, o = !1;
	for (let e = 1; e < r.length; e++) {
		let t = r[e];
		t ? (o = !1, t !== `.` && (t === `..` ? a ? (o = !0, a--, i--) : n && (r[i++] = t) : (r[i++] = t, a++))) : o = !0;
	}
	let s = ``;
	for (let e = 1; e < i; e++) s += `/` + r[e];
	(!s || o && !s.endsWith(`/..`)) && (s += `/`), e.path = s;
}
function Bn(e, t) {
	if (!e && !t) return ``;
	let n = In(e), r = n.type;
	if (t && r !== 7) {
		let e = In(t), i = e.type;
		switch (r) {
			case 1: n.hash = e.hash;
			case 2: n.query = e.query;
			case 3:
			case 4: Rn(n, e);
			case 5: n.user = e.user, n.host = e.host, n.port = e.port;
			case 6: n.scheme = e.scheme;
		}
		i > r && (r = i);
	}
	zn(n, r);
	let i = n.query + n.hash;
	switch (r) {
		case 2:
		case 3: return i;
		case 4: {
			let r = n.path.slice(1);
			return r ? Mn(t || e) && !Mn(r) ? `./` + r + i : r + i : i || `.`;
		}
		case 5: return n.path + i;
		default: return n.scheme + `//` + n.user + n.host + n.port + n.path + i;
	}
}
function Vn(e) {
	if (!e) return ``;
	let t = e.lastIndexOf(`/`);
	return e.slice(0, t + 1);
}
function Hn(e, t) {
	let n = Vn(e), r = t ? t + `/` : ``;
	return (e) => Bn(r + (e || ``), n);
}
var J = 0;
var Un = 1;
var Wn = 2;
var Gn = 3;
var Kn = 4;
function qn(e, t) {
	let n = Jn(e, 0);
	if (n === e.length) return e;
	t || (e = e.slice());
	for (let r = n; r < e.length; r = Jn(e, r + 1)) e[r] = Xn(e[r], t);
	return e;
}
function Jn(e, t) {
	for (let n = t; n < e.length; n++) if (!Yn(e[n])) return n;
	return e.length;
}
function Yn(e) {
	for (let t = 1; t < e.length; t++) if (e[t][J] < e[t - 1][J]) return !1;
	return !0;
}
function Xn(e, t) {
	return t || (e = e.slice()), e.sort(Zn);
}
function Zn(e, t) {
	return e[J] - t[J];
}
var Qn = !1;
function $n(e, t, n, r) {
	for (; n <= r;) {
		let i = n + (r - n >> 1), a = e[i][J] - t;
		if (a === 0) return Qn = !0, i;
		a < 0 ? n = i + 1 : r = i - 1;
	}
	return Qn = !1, n - 1;
}
function er(e, t, n) {
	for (let r = n + 1; r < e.length && e[r][J] === t; n = r++);
	return n;
}
function tr(e, t, n) {
	for (let r = n - 1; r >= 0 && e[r][J] === t; n = r--);
	return n;
}
function nr() {
	return {
		lastKey: -1,
		lastNeedle: -1,
		lastIndex: -1
	};
}
function rr(e, t, n, r) {
	let { lastKey: i, lastNeedle: a, lastIndex: o } = n, s = 0, c = e.length - 1;
	if (r === i) {
		if (t === a) return Qn = o !== -1 && e[o][J] === t, o;
		t >= a ? s = o === -1 ? 0 : o : c = o;
	}
	return n.lastKey = r, n.lastNeedle = t, n.lastIndex = $n(e, t, s, c);
}
function ir(e) {
	return typeof e == `string` ? JSON.parse(e) : e;
}
var ar = "`line` must be greater than 0 (lines start at line 1)";
var or = "`column` must be greater than or equal to 0 (columns start at column 0)";
var sr = class {
	constructor(e, t) {
		let n = typeof e == `string`;
		if (!n && e._decodedMemo) return e;
		let r = ir(e), { version: i, file: a, names: o, sourceRoot: s, sources: c, sourcesContent: l } = r;
		this.version = i, this.file = a, this.names = o || [], this.sourceRoot = s, this.sources = c, this.sourcesContent = l, this.ignoreList = r.ignoreList || r.x_google_ignoreList || void 0;
		let u = Hn(t, s);
		this.resolvedSources = c.map(u);
		let { mappings: d } = r;
		if (typeof d == `string`) this._encoded = d, this._decoded = void 0;
		else if (Array.isArray(d)) this._encoded = void 0, this._decoded = qn(d, n);
		else if (r.sections) throw Error(`TraceMap passed sectioned source map, please use FlattenMap export instead`);
		else throw Error(`invalid source map: ${JSON.stringify(r)}`);
		this._decodedMemo = nr(), this._bySources = void 0, this._bySourceMemos = void 0;
	}
};
function cr(e) {
	return e;
}
function lr(e) {
	var t;
	return (t = cr(e))._decoded || (t._decoded = Sn(cr(e)._encoded));
}
function ur(e, t) {
	let { line: n, column: r, bias: i } = t;
	if (n--, n < 0) throw Error(ar);
	if (r < 0) throw Error(or);
	let a = lr(e);
	if (n >= a.length) return dr(null, null, null, null);
	let o = a[n], s = fr(o, cr(e)._decodedMemo, n, r, i || 1);
	if (s === -1) return dr(null, null, null, null);
	let c = o[s];
	if (c.length === 1) return dr(null, null, null, null);
	let { names: l, resolvedSources: u } = e;
	return dr(u[c[Un]], c[Wn] + 1, c[Gn], c.length === 5 ? l[c[Kn]] : null);
}
function dr(e, t, n, r) {
	return {
		source: e,
		line: t,
		column: n,
		name: r
	};
}
function fr(e, t, n, r, i) {
	let a = rr(e, r, t, n);
	return Qn ? a = (i === -1 ? er : tr)(e, r, a) : i === -1 && a++, a === -1 || a === e.length ? -1 : a;
}
function pr(e) {
	return e >= 65 && e <= 90 || e >= 97 && e <= 122 || e >= 48 && e <= 57 || e === 43 || e === 47 || e === 61;
}
function mr(e) {
	let t = 0;
	for (; t < e.length;) {
		let n = e.indexOf(`//# sourceMappingURL=data:application/json`, t);
		if (n === -1) return;
		let r = e.indexOf(`;base64,`, n + 42);
		if (r === -1) {
			t = n + 42;
			continue;
		}
		let i = e.indexOf(`,`, n);
		if (i !== -1 && i < r) {
			t = r + 8;
			continue;
		}
		let a = r + 8, o = a;
		for (; o < e.length && pr(e.charCodeAt(o));) o++;
		if (o > a) return e.slice(a, o);
		t = o;
	}
}
const Y = e$3(`@workflow/core//sourceMapTracers`, 1, () => ({ byCode: /* @__PURE__ */ new Map() }));
function hr(e) {
	let t = Y.byCode.get(e);
	if (t !== void 0) return Y.byCode.delete(e), Y.byCode.set(e, t), t;
	let n = null, r = mr(e);
	if (r) try {
		let e = Buffer.from(r, `base64`).toString(`utf-8`);
		n = new sr(JSON.parse(e));
	} catch {
		n = null;
	}
	for (Y.byCode.set(e, n); Y.byCode.size > 8;) {
		let e = Y.byCode.keys().next().value;
		if (e === void 0) break;
		Y.byCode.delete(e);
	}
	return n;
}
function gr(e, t, n) {
	if (!e.includes(t)) return e;
	let r = hr(n);
	if (!r) return e;
	try {
		return e.split(`
`).map((e) => {
			let n = e.match(/^\s*at\s+(?:(.+?)\s+\()?(.+?):(\d+):(\d+)\)?$/);
			if (!n) return e;
			let [, i, a, o, s] = n;
			if (!a.includes(t)) return e;
			let c = parseInt(o, 10), l = parseInt(s, 10), u = ur(r, {
				line: c,
				column: l
			});
			if (u.source && u.line !== null) {
				let e = i || u.name || `anonymous`, t = u.column === null ? l : u.column;
				return `    at ${e} (${u.source}:${u.line}:${t})`;
			}
			return e;
		}).join(`
`);
	} catch {
		return e;
	}
}
function _r(e, t) {
	let n = e.get(t);
	if (n) return n;
	let r = vr(t);
	if (r) {
		for (let [t, n] of e) if (vr(t) === r) return n;
	}
}
function vr(e) {
	let t = e.indexOf(`_`);
	return t === -1 ? void 0 : e.slice(t + 1);
}
function yr(e) {
	switch (e.type) {
		case `step`: return `step ${e.stepName} (${e.correlationId})`;
		case `hook`: return `hook (${e.correlationId})`;
		case `wait`: return `wait (${e.correlationId})`;
		case `rate`: return `rate limit ${JSON.stringify(e.key)} (${e.correlationId})`;
		case `attribute`: return `attribute (${e.correlationId})`;
	}
	return `unknown`;
}
function br(e, t, n) {
	let r = e.correlationId ? _r(t, e.correlationId) : void 0, i = n.describe();
	return [`pending at this id: ${r ? yr(r) : `none`}.`, `consumer: index=${i.index}, length=${i.length}, parked=${i.parked}, lastConsumed=${i.lastConsumedEventId ?? `none`}`].join(` `);
}
const X = e$3(`@workflow/core//devServerPort`, 1, () => ({
	getPort: void 0,
	cachedPort: void 0,
	inFlight: void 0
}));
async function xr() {
	if (X.cachedPort !== void 0) return X.cachedPort;
	if (X.inFlight) return X.inFlight;
	let e = Sr(process.env.PORT);
	if (e !== void 0) return e;
	X.getPort ||= Cr();
	let t = X.getPort ?? (async () => void 0);
	return X.inFlight = t().then((e) => (typeof e == `number` && (X.cachedPort = e), e)).finally(() => {
		X.inFlight = void 0;
	}), X.inFlight;
}
function Sr(e) {
	if (!e || !/^\d+$/.test(e)) return;
	let t = Number(e);
	return t > 0 && t <= 65535 ? t : void 0;
}
function Cr() {
	let e = `@workflow/utils/get-port`, t = [], n = (e) => t.push(e instanceof Error ? e.message : String(e)), r;
	try {
		r = createRequire(pathToFileURL(`${process.cwd()}/package.json`).href);
	} catch (e) {
		return n(e), wr(t);
	}
	let i = [`workflow`, `@workflow/core`];
	for (let a = 0;; a++) {
		try {
			let t = r(e);
			if (typeof t?.getPort == `function`) return t.getPort;
			n(`${e} has no getPort export`);
		} catch (e) {
			n(e);
		}
		let o = !1;
		for (; !o && a < i.length;) try {
			r = createRequire(r.resolve(i[a])), o = !0;
		} catch (e) {
			n(e), a++;
		}
		if (!o) return wr(t);
	}
}
function wr(e) {
	return Xa.warn(`Could not detect the port this server listens on, so webhook and workflow URLs fall back to port 3000. Set the PORT environment variable to the port your server listens on.`, { errors: e }), async () => void 0;
}
function Tr(e) {
	let t = e.startsWith(`wrun_`) ? e.slice(5) : e;
	try {
		return g(d(t).ulid);
	} catch {
		return;
	}
}
function Er(e) {
	return () => {
		let t = (/* @__PURE__ */ new Uint8Array(34)).map(() => 256 * e()), n = ``;
		for (let e = 33; n.length < 21; e--) n += `useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict`[t[e] & 63];
		return n;
	};
}
function Dr(e) {
	let t, n;
	for (let r = 0; r < e.length; r++) {
		let i = e[r];
		if (typeof i != `object` || !i) continue;
		t ??= /* @__PURE__ */ new Map();
		let a = t.get(i);
		a === void 0 && (a = Ks(i), t.set(i, a)), a !== i && (n ??= [...e], n[r] = a);
	}
	return n ?? e;
}
function Or(e) {
	return function(t, n) {
		let r = function(...r) {
			let { promise: i, resolve: a, reject: o } = n$4(), s = `step_${e.generateUlid()}`, c = {
				type: `step`,
				correlationId: s,
				stepName: t,
				args: Dr(r)
			};
			this !== void 0 && this !== null && this !== globalThis && this !== e.globalThis && (c.thisVal = this);
			let l = n?.();
			return l && (c.closureVars = l), e.invocationsQueue.set(s, c), Ya.debug(`Step consumer setup`, {
				correlationId: s,
				stepName: t,
				args: r
			}), e.eventsConsumer.subscribeFor(s, (n) => {
				if (!n) return O$1(e), Q$2.NotConsumed;
				if (n.correlationId !== s) return Q$2.NotConsumed;
				Ya.debug(`Step consumer event processing`, {
					correlationId: s,
					stepName: t,
					eventType: n.eventType
				});
				let r = `eventData` in n && n.eventData && `stepName` in n.eventData ? n.eventData.stepName : void 0;
				if (typeof r == `string` && r !== t) return e.promiseQueue = e.promiseQueue.then(() => {
					e.onWorkflowError(new re(`Replay divergence: step event ${n.eventType} for ${s} belongs to "${r}", but the current step consumer is "${t}"`, { eventId: n.eventId }));
				}), Q$2.Finished;
				if (n.eventType === `step_created`) {
					let r = e.invocationsQueue.get(s);
					return !r || r.type !== `step` ? (e.promiseQueue = e.promiseQueue.then(() => {
						o(new re(`Replay divergence: step ${s} (${t}) created but not found in invocation queue`, { eventId: n.eventId }));
					}), Q$2.Finished) : (r.hasCreatedEvent = !0, Q$2.Consumed);
				}
				if (n.eventType === `step_started`) {
					let t = e.invocationsQueue.get(s);
					return t && t.type === `step` && (t.hasCreatedEvent = !0, t.ownerMessageId = `eventData` in n && n.eventData && `ownerMessageId` in n.eventData && typeof n.eventData.ownerMessageId == `string` ? n.eventData.ownerMessageId : void 0, t.lastStartedAt = +n.createdAt), Q$2.Consumed;
				}
				if (n.eventType === `step_retrying`) {
					let t = e.invocationsQueue.get(s);
					return t && t.type === `step` && (t.sawRetrying = !0, t.ownerMessageId = void 0), Q$2.Consumed;
				}
				if (n.eventType === `step_failed`) {
					e.invocationsQueue.delete(n.correlationId);
					let t = e.eventsConsumer.eventIndex, r = x(e, t, `step`, { deliveredAt: +n.createdAt }), i, a = b$1(e, t, `step`);
					return e.pendingDeliveries++, e.promiseQueue = e.promiseQueue.then(async () => {
						try {
							let t = await e.replayPayloadCache.prepareEventPayload(du(n), `error`, n.eventData.error);
							i = await jd(n.eventData.error, e.runId, e.encryptionKey, e.globalThis, {}, t);
						} catch (e) {
							Ya.error(`Failed to hydrate step_failed error`, {
								correlationId: n.correlationId,
								error: e instanceof Error ? e.message : String(e)
							}), i = new W$1(`Failed to hydrate step error: ${e instanceof Error ? e.message : String(e)}`);
						} finally {
							e.pendingDeliveries--;
						}
						a.then(() => {
							r.markDelivered(), o(i);
						});
					}), Q$2.Finished;
				}
				if (n.eventType === `step_completed`) {
					e.invocationsQueue.delete(n.correlationId);
					let t = du(n), r = n.eventData.result, i = e.eventsConsumer.eventIndex, s = x(e, i, `step`, { deliveredAt: +n.createdAt }), c, l = b$1(e, i, `step`);
					return e.pendingDeliveries++, e.promiseQueue = e.promiseQueue.then(async () => {
						try {
							c = {
								ok: !0,
								value: await e.replayPayloadCache.getStepResult(t, async () => {
									let n = await e.replayPayloadCache.prepareEventPayload(t, `result`, r);
									return await Id(r, e.runId, e.encryptionKey, e.globalThis, {}, n);
								})
							};
						} catch (e) {
							c = {
								ok: !1,
								error: e
							};
						} finally {
							e.pendingDeliveries--;
						}
						l.then(() => {
							s.markDelivered(), c.ok ? a(c.value) : o(c.error);
						});
					}), Q$2.Finished;
				}
				return e.promiseQueue = e.promiseQueue.then(() => {
					e.onWorkflowError(new re(`Replay divergence: Unexpected event type for step ${s} (name: ${t}) "${n.eventType}"`, { eventId: n.eventId }));
				}), Q$2.Finished;
			}), i;
		}, i = t.split(`//`).pop();
		return Object.defineProperty(r, "name", { value: i }), Object.defineProperty(r, "stepId", {
			value: t,
			writable: !1,
			enumerable: !1,
			configurable: !1
		}), n && (Ko(n), Object.defineProperty(r, "__closureVarsFn", {
			value: n,
			writable: !1,
			enumerable: !1,
			configurable: !1
		})), Object.defineProperty(r, "bind", {
			value: function(e, ...r) {
				let i = Function.prototype.bind.call(this, e, ...r);
				return Object.defineProperty(i, "stepId", {
					value: t,
					writable: !1,
					enumerable: !1,
					configurable: !1
				}), n && Object.defineProperty(i, "__closureVarsFn", {
					value: n,
					writable: !1,
					enumerable: !1,
					configurable: !1
				}), Object.defineProperty(i, "__boundThis", {
					value: e,
					writable: !1,
					enumerable: !1,
					configurable: !1
				}), r.length > 0 && Object.defineProperty(i, "__boundArgs", {
					value: r,
					writable: !1,
					enumerable: !1,
					configurable: !1
				}), i;
			},
			writable: !1,
			enumerable: !1,
			configurable: !1
		}), r;
	};
}
var kr = c$2(((e, t, n) => {
	(function(e, t, n) {
		function r(e) {
			var t = this, n = o();
			t.next = function() {
				var e = 2091639 * t.s0 + t.c * 23283064365386963e-26;
				return t.s0 = t.s1, t.s1 = t.s2, t.s2 = e - (t.c = e | 0);
			}, t.c = 1, t.s0 = n(` `), t.s1 = n(` `), t.s2 = n(` `), t.s0 -= n(e), t.s0 < 0 && (t.s0 += 1), t.s1 -= n(e), t.s1 < 0 && (t.s1 += 1), t.s2 -= n(e), t.s2 < 0 && (t.s2 += 1), n = null;
		}
		function i(e, t) {
			return t.c = e.c, t.s0 = e.s0, t.s1 = e.s1, t.s2 = e.s2, t;
		}
		function a(e, t) {
			var n = new r(e), a = t && t.state, o = n.next;
			return o.int32 = function() {
				return n.next() * 4294967296 | 0;
			}, o.double = function() {
				return o() + (o() * 2097152 | 0) * 11102230246251565e-32;
			}, o.quick = o, a && (typeof a == `object` && i(a, n), o.state = function() {
				return i(n, {});
			}), o;
		}
		function o() {
			var e = 4022871197;
			return function(t) {
				t = String(t);
				for (var n = 0; n < t.length; n++) {
					e += t.charCodeAt(n);
					var r = .02519603282416938 * e;
					e = r >>> 0, r -= e, r *= e, e = r >>> 0, r -= e, e += r * 4294967296;
				}
				return (e >>> 0) * 23283064365386963e-26;
			};
		}
		t && t.exports ? t.exports = a : n && n.amd ? n(function() {
			return a;
		}) : this.alea = a;
	})(n, typeof t == `object` && t, typeof define == `function` && define);
}));
var Ar = c$2(((e, t, n) => {
	(function(e, t, n) {
		function r(e) {
			var t = this, n = ``;
			t.x = 0, t.y = 0, t.z = 0, t.w = 0, t.next = function() {
				var e = t.x ^ t.x << 11;
				return t.x = t.y, t.y = t.z, t.z = t.w, t.w ^= t.w >>> 19 ^ e ^ e >>> 8;
			}, e === (e | 0) ? t.x = e : n += e;
			for (var r = 0; r < n.length + 64; r++) t.x ^= n.charCodeAt(r) | 0, t.next();
		}
		function i(e, t) {
			return t.x = e.x, t.y = e.y, t.z = e.z, t.w = e.w, t;
		}
		function a(e, t) {
			var n = new r(e), a = t && t.state, o = function() {
				return (n.next() >>> 0) / 4294967296;
			};
			return o.double = function() {
				do
					var e = ((n.next() >>> 11) + (n.next() >>> 0) / 4294967296) / (1 << 21);
				while (e === 0);
				return e;
			}, o.int32 = n.next, o.quick = o, a && (typeof a == `object` && i(a, n), o.state = function() {
				return i(n, {});
			}), o;
		}
		t && t.exports ? t.exports = a : n && n.amd ? n(function() {
			return a;
		}) : this.xor128 = a;
	})(n, typeof t == `object` && t, typeof define == `function` && define);
}));
var jr = c$2(((e, t, n) => {
	(function(e, t, n) {
		function r(e) {
			var t = this, n = ``;
			t.next = function() {
				var e = t.x ^ t.x >>> 2;
				return t.x = t.y, t.y = t.z, t.z = t.w, t.w = t.v, (t.d = t.d + 362437 | 0) + (t.v = t.v ^ t.v << 4 ^ (e ^ e << 1)) | 0;
			}, t.x = 0, t.y = 0, t.z = 0, t.w = 0, t.v = 0, e === (e | 0) ? t.x = e : n += e;
			for (var r = 0; r < n.length + 64; r++) t.x ^= n.charCodeAt(r) | 0, r == n.length && (t.d = t.x << 10 ^ t.x >>> 4), t.next();
		}
		function i(e, t) {
			return t.x = e.x, t.y = e.y, t.z = e.z, t.w = e.w, t.v = e.v, t.d = e.d, t;
		}
		function a(e, t) {
			var n = new r(e), a = t && t.state, o = function() {
				return (n.next() >>> 0) / 4294967296;
			};
			return o.double = function() {
				do
					var e = ((n.next() >>> 11) + (n.next() >>> 0) / 4294967296) / (1 << 21);
				while (e === 0);
				return e;
			}, o.int32 = n.next, o.quick = o, a && (typeof a == `object` && i(a, n), o.state = function() {
				return i(n, {});
			}), o;
		}
		t && t.exports ? t.exports = a : n && n.amd ? n(function() {
			return a;
		}) : this.xorwow = a;
	})(n, typeof t == `object` && t, typeof define == `function` && define);
}));
var Mr = c$2(((e, t, n) => {
	(function(e, t, n) {
		function r(e) {
			var t = this;
			t.next = function() {
				var e = t.x, n = t.i, r = e[n], i;
				return r ^= r >>> 7, i = r ^ r << 24, r = e[n + 1 & 7], i ^= r ^ r >>> 10, r = e[n + 3 & 7], i ^= r ^ r >>> 3, r = e[n + 4 & 7], i ^= r ^ r << 7, r = e[n + 7 & 7], r ^= r << 13, i ^= r ^ r << 9, e[n] = i, t.i = n + 1 & 7, i;
			};
			function n(e, t) {
				var n, r = [];
				if (t === (t | 0)) r[0] = t;
				else for (t = `` + t, n = 0; n < t.length; ++n) r[n & 7] = r[n & 7] << 15 ^ t.charCodeAt(n) + r[n + 1 & 7] << 13;
				for (; r.length < 8;) r.push(0);
				for (n = 0; n < 8 && r[n] === 0; ++n);
				for (n == 8 ? r[7] = -1 : r[n], e.x = r, e.i = 0, n = 256; n > 0; --n) e.next();
			}
			n(t, e);
		}
		function i(e, t) {
			return t.x = e.x.slice(), t.i = e.i, t;
		}
		function a(e, t) {
			e ??= +/* @__PURE__ */ new Date();
			var n = new r(e), a = t && t.state, o = function() {
				return (n.next() >>> 0) / 4294967296;
			};
			return o.double = function() {
				do
					var e = ((n.next() >>> 11) + (n.next() >>> 0) / 4294967296) / (1 << 21);
				while (e === 0);
				return e;
			}, o.int32 = n.next, o.quick = o, a && (a.x && i(a, n), o.state = function() {
				return i(n, {});
			}), o;
		}
		t && t.exports ? t.exports = a : n && n.amd ? n(function() {
			return a;
		}) : this.xorshift7 = a;
	})(n, typeof t == `object` && t, typeof define == `function` && define);
}));
var Nr = c$2(((e, t, n) => {
	(function(e, t, n) {
		function r(e) {
			var t = this;
			t.next = function() {
				var e = t.w, n = t.X, r = t.i, i, a;
				return t.w = e = e + 1640531527 | 0, a = n[r + 34 & 127], i = n[r = r + 1 & 127], a ^= a << 13, i ^= i << 17, a ^= a >>> 15, i ^= i >>> 12, a = n[r] = a ^ i, t.i = r, a + (e ^ e >>> 16) | 0;
			};
			function n(e, t) {
				var n, r, i, a, o, s = [], c = 128;
				for (t === (t | 0) ? (r = t, t = null) : (t += `\0`, r = 0, c = Math.max(c, t.length)), i = 0, a = -32; a < c; ++a) t && (r ^= t.charCodeAt((a + 32) % t.length)), a === 0 && (o = r), r ^= r << 10, r ^= r >>> 15, r ^= r << 4, r ^= r >>> 13, a >= 0 && (o = o + 1640531527 | 0, n = s[a & 127] ^= r + o, i = n == 0 ? i + 1 : 0);
				for (i >= 128 && (s[(t && t.length || 0) & 127] = -1), i = 127, a = 512; a > 0; --a) r = s[i + 34 & 127], n = s[i = i + 1 & 127], r ^= r << 13, n ^= n << 17, r ^= r >>> 15, n ^= n >>> 12, s[i] = r ^ n;
				e.w = o, e.X = s, e.i = i;
			}
			n(t, e);
		}
		function i(e, t) {
			return t.i = e.i, t.w = e.w, t.X = e.X.slice(), t;
		}
		function a(e, t) {
			e ??= +/* @__PURE__ */ new Date();
			var n = new r(e), a = t && t.state, o = function() {
				return (n.next() >>> 0) / 4294967296;
			};
			return o.double = function() {
				do
					var e = ((n.next() >>> 11) + (n.next() >>> 0) / 4294967296) / (1 << 21);
				while (e === 0);
				return e;
			}, o.int32 = n.next, o.quick = o, a && (a.X && i(a, n), o.state = function() {
				return i(n, {});
			}), o;
		}
		t && t.exports ? t.exports = a : n && n.amd ? n(function() {
			return a;
		}) : this.xor4096 = a;
	})(n, typeof t == `object` && t, typeof define == `function` && define);
}));
var Pr = c$2(((e, t, n) => {
	(function(e, t, n) {
		function r(e) {
			var t = this, n = ``;
			t.next = function() {
				var e = t.b, n = t.c, r = t.d, i = t.a;
				return e = e << 25 ^ e >>> 7 ^ n, n = n - r | 0, r = r << 24 ^ r >>> 8 ^ i, i = i - e | 0, t.b = e = e << 20 ^ e >>> 12 ^ n, t.c = n = n - r | 0, t.d = r << 16 ^ n >>> 16 ^ i, t.a = i - e | 0;
			}, t.a = 0, t.b = 0, t.c = -1640531527, t.d = 1367130551, e === Math.floor(e) ? (t.a = e / 4294967296 | 0, t.b = e | 0) : n += e;
			for (var r = 0; r < n.length + 20; r++) t.b ^= n.charCodeAt(r) | 0, t.next();
		}
		function i(e, t) {
			return t.a = e.a, t.b = e.b, t.c = e.c, t.d = e.d, t;
		}
		function a(e, t) {
			var n = new r(e), a = t && t.state, o = function() {
				return (n.next() >>> 0) / 4294967296;
			};
			return o.double = function() {
				do
					var e = ((n.next() >>> 11) + (n.next() >>> 0) / 4294967296) / (1 << 21);
				while (e === 0);
				return e;
			}, o.int32 = n.next, o.quick = o, a && (typeof a == `object` && i(a, n), o.state = function() {
				return i(n, {});
			}), o;
		}
		t && t.exports ? t.exports = a : n && n.amd ? n(function() {
			return a;
		}) : this.tychei = a;
	})(n, typeof t == `object` && t, typeof define == `function` && define);
}));
var Fr = c$2(((t, n, r) => {
	(function(t, r, i) {
		var a = 256, o = 6, s = 52, c = `random`, l = i.pow(a, o), u = i.pow(2, s), d = u * 2, f = a - 1, p$2;
		function m(e, t, n) {
			var s = [];
			t = t == 1 ? { entropy: !0 } : t || {};
			var f = v(_(t.entropy ? [e, b(r)] : e ?? y(), 3), s), p = new h(s), m = function() {
				for (var e = p.g(o), t = l, n = 0; e < u;) e = (e + n) * a, t *= a, n = p.g(1);
				for (; e >= d;) e /= 2, t /= 2, n >>>= 1;
				return (e + n) / t;
			};
			return m.int32 = function() {
				return p.g(4) | 0;
			}, m.quick = function() {
				return p.g(4) / 4294967296;
			}, m.double = m, v(b(p.S), r), (t.pass || n || function(e, t, n, r) {
				return r && (r.S && g(r, p), e.state = function() {
					return g(p, {});
				}), n ? (i[c] = e, t) : e;
			})(m, f, `global` in t ? t.global : this == i, t.state);
		}
		function h(e) {
			var t, n = e.length, r = this, i = 0, o = r.i = r.j = 0, s = r.S = [];
			for (n || (e = [n++]); i < a;) s[i] = i++;
			for (i = 0; i < a; i++) s[i] = s[o = f & o + e[i % n] + (t = s[i])], s[o] = t;
			(r.g = function(e) {
				for (var t, n = 0, i = r.i, o = r.j, s = r.S; e--;) t = s[i = f & i + 1], n = n * a + s[f & (s[i] = s[o = f & o + t]) + (s[o] = t)];
				return r.i = i, r.j = o, n;
			})(a);
		}
		function g(e, t) {
			return t.i = e.i, t.j = e.j, t.S = e.S.slice(), t;
		}
		function _(e, t) {
			var n = [], r = typeof e, i;
			if (t && r == `object`) for (i in e) try {
				n.push(_(e[i], t - 1));
			} catch {}
			return n.length ? n : r == `string` ? e : e + `\0`;
		}
		function v(e, t) {
			for (var n = e + ``, r, i = 0; i < n.length;) t[f & i] = f & (r ^= t[f & i] * 19) + n.charCodeAt(i++);
			return b(t);
		}
		function y() {
			try {
				var e;
				return p$2 && (e = p$2.randomBytes) ? e = e(a) : (e = new Uint8Array(a), (t.crypto || t.msCrypto).getRandomValues(e)), b(e);
			} catch {
				var n = t.navigator, i = n && n.plugins;
				return [
					+/* @__PURE__ */ new Date(),
					t,
					i,
					t.screen,
					b(r)
				];
			}
		}
		function b(e) {
			return String.fromCharCode.apply(0, e);
		}
		if (v(i.random(), r), typeof n == `object` && n.exports) {
			n.exports = m;
			try {
				p$2 = p(`crypto`);
			} catch {}
		} else typeof define == `function` && define.amd ? define(function() {
			return m;
		}) : i[`seed` + c] = m;
	})(typeof self < `u` ? self : r, [], Math);
}));
var Ir = d$1(c$2(((e, t) => {
	var n = kr(), r = Ar(), i = jr(), a = Mr(), o = Nr(), s = Pr(), c = Fr();
	c.alea = n, c.xor128 = r, c.xorwow = i, c.xorshift7 = a, c.xor4096 = o, c.tychei = s, t.exports = c;
}))(), 1);
const Lr = `ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/`;
const Z = (/* @__PURE__ */ new Uint8Array(128)).fill(255);
for (let e = 0; e < 64; e++) Z[Lr.charCodeAt(e)] = e;
function Rr(e) {
	return e === 9 || e === 10 || e === 12 || e === 13 || e === 32;
}
function zr(e, t) {
	for (; t < e.length && Rr(e.charCodeAt(t));) t++;
	return t;
}
function Br(e, t) {
	let n = e.length, r = e;
	n === 2 ? r = e + `AA` : n === 3 && (r = e + `A`);
	let i = Z[r.charCodeAt(0)], a = Z[r.charCodeAt(1)], o = Z[r.charCodeAt(2)], s = Z[r.charCodeAt(3)], c = i << 2 | a >> 4, l = (a & 15) << 4 | o >> 2, u = (o & 3) << 6 | s;
	if (n === 2) {
		if (t && l !== 0) throw SyntaxError(`Extra bits in base64 chunk`);
		return [c];
	}
	if (n === 3) {
		if (t && u !== 0) throw SyntaxError(`Extra bits in base64 chunk`);
		return [c, l];
	}
	return [
		c,
		l,
		u
	];
}
function Vr(e, t, n, r) {
	if (r === void 0 && (r = 2 ** 53 - 1), r === 0) return {
		read: 0,
		bytes: [],
		error: null
	};
	let i = 0, a = [], o = ``, s = 0, c = 0, l = e.length;
	for (;;) {
		if (c = zr(e, c), c === l) {
			if (s > 0) {
				if (n === `stop-before-partial`) return {
					read: i,
					bytes: a,
					error: null
				};
				if (n === `loose`) {
					if (s === 1) return {
						read: i,
						bytes: a,
						error: SyntaxError(`Invalid base64: lone character in final chunk`)
					};
					a.push(...Br(o, !1));
				} else return {
					read: i,
					bytes: a,
					error: SyntaxError(`Invalid base64: incomplete chunk in strict mode`)
				};
			}
			return {
				read: l,
				bytes: a,
				error: null
			};
		}
		let u = e[c];
		if (c++, u === `=`) {
			if (s < 2) return {
				read: i,
				bytes: a,
				error: SyntaxError(`Invalid base64: padding in unexpected place`)
			};
			if (c = zr(e, c), s === 2) {
				if (c === l) return n === `stop-before-partial` ? {
					read: i,
					bytes: a,
					error: null
				} : {
					read: i,
					bytes: a,
					error: SyntaxError(`Invalid base64: missing second padding character`)
				};
				u = e[c], u === `=` && (c = zr(e, c + 1));
			}
			if (c < l) return {
				read: i,
				bytes: a,
				error: SyntaxError(`Invalid base64: unexpected characters after padding`)
			};
			let t = n === `strict`;
			try {
				a.push(...Br(o, t));
			} catch (e) {
				return {
					read: i,
					bytes: a,
					error: e
				};
			}
			return {
				read: l,
				bytes: a,
				error: null
			};
		}
		if (t === `base64url`) {
			if (u === `+` || u === `/`) return {
				read: i,
				bytes: a,
				error: SyntaxError(`Invalid base64url: unexpected character '${u}'`)
			};
			u === `-` ? u = `+` : u === `_` && (u = `/`);
		}
		let d = u.charCodeAt(0);
		if (d >= 128 || Z[d] === 255) return {
			read: i,
			bytes: a,
			error: SyntaxError(`Invalid base64: unexpected character '${e[c - 1]}'`)
		};
		let f = r - a.length;
		if (f === 1 && s === 2 || f === 2 && s === 3 || (o += u, s = o.length, s === 4 && (a.push(...Br(o)), o = ``, s = 0, i = c, a.length === r))) return {
			read: i,
			bytes: a,
			error: null
		};
	}
}
function Hr(e, t) {
	t === void 0 && (t = 2 ** 53 - 1);
	let n = e.length, r = [], i = 0;
	if (n % 2 != 0) return {
		read: 0,
		bytes: [],
		error: SyntaxError(`Invalid hex: string length must be even`)
	};
	for (; i < n && r.length < t;) {
		let t = e.substring(i, i + 2);
		if (!/^[0-9a-fA-F]{2}$/.test(t)) return {
			read: i,
			bytes: r,
			error: SyntaxError(`Invalid hex: unexpected character at position ${i}`)
		};
		i += 2, r.push(Number.parseInt(t, 16));
	}
	return {
		read: i,
		bytes: r,
		error: null
	};
}
function Ur(e, t) {
	let n = t?.alphabet ?? `base64`;
	if (n !== `base64` && n !== `base64url`) throw TypeError(`Invalid alphabet: expected "base64" or "base64url", got "${n}"`);
	let r = !!t?.omitPadding, i = ``, a = e.length;
	for (let t = 0; t < a; t += 3) {
		let n = e[t], o = t + 1 < a ? e[t + 1] : 0, s = t + 2 < a ? e[t + 2] : 0;
		i += Lr[n >> 2 & 63], i += Lr[(n & 3) << 4 | o >> 4 & 15], t + 1 < a ? i += Lr[(o & 15) << 2 | s >> 6 & 3] : r || (i += `=`), t + 2 < a ? i += Lr[s & 63] : r || (i += `=`);
	}
	return n === `base64url` && (i = i.replace(/\+/g, `-`).replace(/\//g, `_`)), i;
}
function Wr(e) {
	let t = ``;
	for (let n = 0; n < e.length; n++) t += e[n].toString(16).padStart(2, `0`);
	return t;
}
function Gr(e) {
	let t = e.prototype, n = e;
	t.toBase64 || Object.defineProperty(t, "toBase64", {
		value: function(t) {
			if (!(this instanceof e)) throw TypeError(`this is not a Uint8Array`);
			return Ur(this, t);
		},
		writable: !0,
		enumerable: !1,
		configurable: !0
	}), t.toHex || Object.defineProperty(t, "toHex", {
		value: function() {
			if (!(this instanceof e)) throw TypeError(`this is not a Uint8Array`);
			return Wr(this);
		},
		writable: !0,
		enumerable: !1,
		configurable: !0
	}), t.setFromBase64 || Object.defineProperty(t, "setFromBase64", {
		value: function(t, n) {
			if (!(this instanceof e)) throw TypeError(`this is not a Uint8Array`);
			if (typeof t != `string`) throw TypeError(`expected a string`);
			let r = n?.alphabet ?? `base64`;
			if (r !== `base64` && r !== `base64url`) throw TypeError(`Invalid alphabet: expected "base64" or "base64url", got "${r}"`);
			let i = n?.lastChunkHandling ?? `loose`;
			if (i !== `loose` && i !== `strict` && i !== `stop-before-partial`) throw TypeError(`Invalid lastChunkHandling: expected "loose", "strict", or "stop-before-partial", got "${i}"`);
			let a = Vr(t, r, i, this.length), o = a.bytes, s = o.length;
			for (let e = 0; e < s; e++) this[e] = o[e];
			if (a.error) throw a.error;
			return {
				read: a.read,
				written: s
			};
		},
		writable: !0,
		enumerable: !1,
		configurable: !0
	}), t.setFromHex || Object.defineProperty(t, "setFromHex", {
		value: function(t) {
			if (!(this instanceof e)) throw TypeError(`this is not a Uint8Array`);
			if (typeof t != `string`) throw TypeError(`expected a string`);
			let n = Hr(t, this.length), r = n.bytes, i = r.length;
			for (let e = 0; e < i; e++) this[e] = r[e];
			if (n.error) throw n.error;
			return {
				read: n.read,
				written: i
			};
		},
		writable: !0,
		enumerable: !1,
		configurable: !0
	}), n.fromBase64 || Object.defineProperty(e, "fromBase64", {
		value: function(t, n) {
			if (typeof t != `string`) throw TypeError(`expected a string`);
			let r = n?.alphabet ?? `base64`;
			if (r !== `base64` && r !== `base64url`) throw TypeError(`Invalid alphabet: expected "base64" or "base64url", got "${r}"`);
			let i = n?.lastChunkHandling ?? `loose`;
			if (i !== `loose` && i !== `strict` && i !== `stop-before-partial`) throw TypeError(`Invalid lastChunkHandling: expected "loose", "strict", or "stop-before-partial", got "${i}"`);
			let a = Vr(t, r, i);
			if (a.error) throw a.error;
			return new e(a.bytes);
		},
		writable: !0,
		enumerable: !1,
		configurable: !0
	}), n.fromHex || Object.defineProperty(e, "fromHex", {
		value: function(t) {
			if (typeof t != `string`) throw TypeError(`expected a string`);
			let n = Hr(t);
			if (n.error) throw n.error;
			return new e(n.bytes);
		},
		writable: !0,
		enumerable: !1,
		configurable: !0
	});
}
function Kr(e) {
	return function() {
		let t = `0123456789abcdef`, n = ``;
		for (let r = 0; r < 36; r++) n += r === 8 || r === 13 || r === 18 || r === 23 ? `-` : r === 14 ? `4` : r === 19 ? t[Math.floor(e() * 4) + 8] : t[Math.floor(e() * 16)];
		return n;
	};
}
const qr = {
	"SHA-1": `sha1`,
	"SHA-256": `sha256`,
	"SHA-384": `sha384`,
	"SHA-512": `sha512`
};
function Jr(e) {
	if (types.isTypedArray(e) || types.isDataView(e)) {
		if (types.isSharedArrayBuffer(e.buffer)) throw TypeError(`crypto.subtle.digest does not accept SharedArrayBuffer-backed views`);
		return e;
	}
	if (!types.isArrayBuffer(e)) throw TypeError(`data must be an ArrayBuffer or ArrayBufferView`);
	return new Uint8Array(e);
}
function Yr(e) {
	let { fixedTimestamp: t } = e, { seed: n } = e, r = (0, Ir.default)(n), i = createContext(), a = runInContext(`globalThis`, i);
	a.Math.random = r;
	let o = a.Date;
	a.Date = function(...e) {
		return new.target === void 0 ? new o(t).toString() : Reflect.construct(o, e.length === 0 ? [t] : e, new.target);
	}, a.Date.prototype = o.prototype, Object.setPrototypeOf(a.Date, o), a.Date.now = () => t;
	let s = globalThis.crypto, c = s.subtle;
	function l(e) {
		for (let t = 0; t < e.length; t++) e[t] = Math.floor(r() * 256);
		return e;
	}
	let u = Kr(r), d = a;
	delete d.Atomics.waitAsync, delete d.WebAssembly.compile, delete d.WebAssembly.instantiate, delete d.WebAssembly.compileStreaming, delete d.WebAssembly.instantiateStreaming, delete d.WeakRef, delete d.FinalizationRegistry;
	let f = async (e, t) => {
		let n = typeof e == `string` ? e : e.name, r = qr[n.toUpperCase()];
		if (!r) throw new DOMException(`Unrecognized algorithm name: ${n}`, `NotSupportedError`);
		let i = createHash(r).update(Jr(t)).digest(), a = new ArrayBuffer(i.byteLength);
		return new Uint8Array(a).set(i), a;
	};
	return a.crypto = new Proxy(s, { get(e, t) {
		return t === `getRandomValues` ? l : t === `randomUUID` ? u : t === `subtle` ? new Proxy(c, { get(e, t) {
			if (t === `digest`) return f;
			let n = e[t];
			return typeof n == `function` ? () => {
				throw new O$2(`\`crypto.subtle.${String(t)}()\` is not available inside a workflow function. Move it to a step function where full Node.js crypto is available.`);
			} : n;
		} }) : e[t];
	} }), a.process = { env: Object.freeze({ ...process.env }) }, a.DOMException = globalThis.DOMException, a.Headers = globalThis.Headers, a.TextEncoder = globalThis.TextEncoder, a.TextDecoder = globalThis.TextDecoder, a.console = globalThis.console, a.URL = globalThis.URL, a.URLSearchParams = globalThis.URLSearchParams, a.structuredClone = globalThis.structuredClone, a.atob = globalThis.atob, a.btoa = globalThis.btoa, Gr(a.Uint8Array), a.Symbol.dispose ??= Symbol.for(`Symbol.dispose`), a.Symbol.asyncDispose ??= Symbol.for(`Symbol.asyncDispose`), a.exports = {}, a.module = { exports: a.exports }, {
		context: i,
		globalThis: a,
		updateTimestamp: (e) => {
			t = e;
		}
	};
}
const Q = e$3(`@workflow/core//vmScriptCache`, 1, () => ({ byCode: /* @__PURE__ */ new Map() }));
function Xr(e) {
	let t = Q.byCode.get(e);
	if (t !== void 0) return Q.byCode.delete(e), Q.byCode.set(e, t), t;
}
function Zr(e, t) {
	let n = Xr(e);
	if (n === void 0) for (n = /* @__PURE__ */ new Map(), Q.byCode.set(e, n); Q.byCode.size > 8;) {
		let e = Q.byCode.keys().next().value;
		if (e === void 0) break;
		Q.byCode.delete(e);
	}
	let r = n.get(t), i = r !== void 0;
	return r === void 0 && (r = new Script(e, { filename: t }), n.set(t, r)), {
		script: r,
		cacheHit: i
	};
}
function Qr(e) {
	return async function(t, n = {}) {
		let { promise: r, resolve: i } = n$4(), a = `attr_${e.generateUlid()}`;
		try {
			pe({
				changes: t,
				writer: { type: `workflow` },
				...n.allowReservedAttributes === !0 ? { allowReservedAttributes: !0 } : {}
			});
		} catch (t) {
			if (!(t instanceof b)) throw t;
			if (!e.eventsConsumer.events.some((e) => e.eventType === `attr_set` && e.correlationId === a)) throw new W$1(t.message);
		}
		let o = {
			type: `attribute`,
			correlationId: a,
			changes: t,
			...n.allowReservedAttributes === !0 ? { allowReservedAttributes: !0 } : {}
		};
		return e.invocationsQueue.set(a, o), e.eventsConsumer.subscribe((r) => {
			if (!r) return O$1(e), Q$2.NotConsumed;
			if (r.correlationId !== a) return Q$2.NotConsumed;
			if (r.eventType !== `attr_set` || r.eventData.writer.type !== `workflow` || JSON.stringify(r.eventData.changes) !== JSON.stringify(t) || r.eventData.allowReservedAttributes === !0 != (n.allowReservedAttributes === !0)) return e.promiseQueue = e.promiseQueue.then(() => {
				e.onWorkflowError(new re(`Replay divergence: Unexpected attribute event for ${a}`, { eventId: r.eventId }));
			}), Q$2.Finished;
			e.invocationsQueue.delete(a);
			let o = e.eventsConsumer.eventIndex, s = x(e, o, `attribute`, { deliveredAt: null }), c = b$1(e, o, `attribute`);
			return e.promiseQueue.then(() => c).then(() => {
				s.markDelivered(), i();
			}), Q$2.Finished;
		}), r;
	};
}
function $r(e, t) {
	if (typeof t != `string`) return null;
	let n = Hs("class//workflow//Run", e.globalThis), r = n?.[Rs];
	return typeof r == `function` ? r.call(n, { runId: t }) : null;
}
function ei(e) {
	return `\`createHook()\` was called with this run's start token and ${e.map((e) => `\`${e}\``).join(`, `)}, but the start Hook was already created by \`start()\`, so they cannot apply. Set \`metadata\` and \`minRetention\` on \`start(workflow, args, { hook })\` instead; \`isWebhook\` and \`experimental_force\` are not available for a start Hook.`;
}
const ti = Symbol.for(`WORKFLOW_HOOK_RELEASE_AWAITER`);
function ni(e) {
	return function(t = {}) {
		if (t.token === ``) throw Error("`createHook()` was called with an empty string token. Pass a non-empty token, or omit the `token` option to use a generated one.");
		let n = e.startHook, r = n !== void 0 && !n.bound && typeof t.token == `string` && t.token === n.token;
		if (r) {
			let e = [
				t.metadata !== void 0 && `metadata`,
				t.minRetention !== void 0 && `minRetention`,
				t.experimental_minRetention !== void 0 && `experimental_minRetention`,
				t.isWebhook === !0 && `isWebhook`,
				t.experimental_force === !0 && `experimental_force`
			].filter((e) => typeof e == `string`);
			if (e.length > 0) throw Error(ei(e));
		}
		let i = Fi$1(t, `createHook()`), a = Pi$1(t);
		if (t.isWebhook === !0 && i !== void 0) throw Error(`Webhook hooks do not support \`${a}\`. Use a non-webhook \`createHook()\` with \`resumeHook()\`.`);
		if (i !== void 0 && e.worldCapabilities?.hookRetention?.active !== !0) throw new W$1(`The configured World does not support \`${a}\` for Hooks.`);
		if (t.experimental_force === !0) {
			if (t.token === void 0 || t.token === null) throw Error("`createHook()` was called with `experimental_force: true` but no `token`. Force-claiming only applies to an explicit token another run may hold.");
			if (t.isWebhook === !0) throw Error("Webhook hooks do not support `experimental_force`. Use a non-webhook `createHook()` with an explicit token.");
			if (e.worldCapabilities?.hookForceClaim !== !0) throw new W$1("The configured World does not support `experimental_force` for Hooks.");
		}
		let o;
		r ? (e.generateUlid(), o = n.hookId, n.bound = !0, e.eventsConsumer.startHookOpened()) : o = gu(e.generateUlid, n);
		let s = t.token ?? e.generateNanoid(), c = r ? n.tokenRetentionUntil : i === void 0 ? void 0 : wt(i), l = t.isWebhook ?? !1, u = t.isSystem === !0 && !l;
		e.invocationsQueue.set(o, r ? {
			type: `hook`,
			correlationId: o,
			token: s,
			tokenRetentionUntil: c,
			isWebhook: !1,
			hasCreatedEvent: !0,
			startHook: !0
		} : {
			type: `hook`,
			correlationId: o,
			token: s,
			tokenRetentionUntil: c,
			...t.experimental_force === !0 && { force: !0 },
			metadata: t.metadata,
			isWebhook: l,
			...u && { isSystem: !0 }
		});
		let d = [], p;
		e.hookPayloadAwaiters?.set(o, () => p !== void 0);
		let m, h = [], _ = !1, v = r, y = !1, b = !1, x$2 = null, S = null, ee = Promise.resolve(), w, T = null, E = Promise.resolve();
		function D(t, n) {
			let r = e.eventsConsumer.eventIndex, i = x(e, r, `hook`, { deliveredAt: t }), a = b$1(e, r, `hook`);
			E = e.promiseQueue.then(() => a).then(() => {
				i.markDelivered(), n();
			});
		}
		function O(t) {
			let n = E;
			e.promiseQueue = e.promiseQueue.then(() => {
				n.then(t);
			});
		}
		let te = /* @__PURE__ */ new Set();
		Za.debug(`Hook consumer setup`, {
			correlationId: o,
			token: s
		}), e.eventsConsumer.subscribe((n) => {
			if (!n) return _ = !0, (p !== void 0 && d.length === 0 || h.length > 0 && !v && !b) && O$1(e), Q$2.NotConsumed;
			if (n.correlationId !== o) return Q$2.NotConsumed;
			let r = `eventData` in n && n.eventData && `token` in n.eventData ? n.eventData.token : void 0;
			if (typeof r == `string` && r !== s) return e.promiseQueue = e.promiseQueue.then(() => {
				e.onWorkflowError(new re(`Replay divergence: hook event ${n.eventType} for ${o} belongs to token "${r}", but the current hook consumer expects "${s}"`, { eventId: n.eventId }));
			}), Q$2.Finished;
			if (n.eventType === `hook_created`) {
				let t = e.invocationsQueue.get(o);
				t && t.type === `hook` && (t.hasCreatedEvent = !0, t.tokenRetentionUntil = n.eventData.tokenRetentionUntil), v = !0;
				let r = h.slice();
				return h.length = 0, D(+n.createdAt, () => {
					for (let e of r) e.resolve(null);
				}), Q$2.Consumed;
			}
			if (n.eventType === `hook_conflict`) {
				e.invocationsQueue.delete(o), e.hookPayloadAwaiters?.delete(o);
				let r = n, i = t.experimental_force === !0 && r.eventData.forceRefusedReason === void 0, a = i ? new W$1(`createHook({ experimental_force: true }) for token "${r.eventData.token}" was answered with a hook_conflict: the configured World does not support force-claiming hook tokens${r.eventData.conflictingRunId ? ` (run "${r.eventData.conflictingRunId}" holds it)` : ``}.`) : new j$1(r.eventData.token, r.eventData.conflictingRunId);
				b = !0, x$2 = a, T = i ? null : $r(e, r.eventData.conflictingRunId);
				let s = p;
				p = void 0;
				let c = h.slice();
				return h.length = 0, D(+n.createdAt, () => {
					s?.reject(a);
					for (let e of c) T ? e.resolve(T) : e.reject(a);
				}), Q$2.Consumed;
			}
			if (n.eventType === `hook_received`) {
				let t = n.resumeId;
				if (typeof t == `string`) {
					if (te.has(t)) return Q$2.Consumed;
					te.add(t);
				}
				let r = e.eventsConsumer.eventIndex, i = p !== void 0, a = x(e, r, `hook`, {
					armed: i,
					deliveredAt: +n.createdAt
				});
				if (i) {
					let t = b$1(e, r, `hook`), i = p;
					if (p = void 0, i) {
						m = i, e.pendingDeliveries++;
						let r;
						e.promiseQueue = e.promiseQueue.then(async () => {
							try {
								let t = await e.replayPayloadCache.prepareEventPayload(du(n), `payload`, n.eventData.payload), i = await Id(n.eventData.payload, e.runId, e.encryptionKey, e.globalThis, {}, t);
								Zc(e.globalThis, Dc(n), i), r = {
									ok: !0,
									value: i
								};
							} catch (e) {
								r = {
									ok: !1,
									error: e
								};
							} finally {
								e.pendingDeliveries--;
							}
							t.then(() => {
								a.markDelivered(), m === i && (m = void 0), r.ok ? i.resolve(r.value) : i.reject(r.error);
							});
						});
					}
				} else {
					let t, i = n$4();
					e.pendingDeliveries++, e.promiseQueue = e.promiseQueue.then(async () => {
						try {
							let r = await e.replayPayloadCache.prepareEventPayload(du(n), `payload`, n.eventData.payload), i = await Id(n.eventData.payload, e.runId, e.encryptionKey, e.globalThis, {}, r);
							Zc(e.globalThis, Dc(n), i), t = {
								ok: !0,
								value: i
							};
						} catch (e) {
							t = {
								ok: !1,
								error: e
							};
						} finally {
							e.pendingDeliveries--, i.resolve();
						}
					}), d.push({ claim: () => (a.arm(), i.promise.then(() => b$1(e, r, `hook`)).then(() => {
						if (a.markDelivered(), t && !t.ok) throw t.error;
						return t.value;
					})) });
				}
				return Q$2.Consumed;
			}
			if (n.eventType === `hook_disposed`) {
				e.invocationsQueue.delete(o), e.hookPayloadAwaiters?.delete(o), y = !0;
				let t = n.eventData?.forceClaimedBy;
				if (t) {
					let n = new M$1(s, t.runId, t.hookId);
					S = n;
					let r = p;
					p = void 0;
					let i = h.slice();
					h.length = 0;
					let a = e.eventsConsumer.eventIndex, c = x(e, a, `hook`, {
						armed: r !== void 0 || i.length > 0,
						deliveredAt: null
					});
					w = c;
					let l = b$1(e, a, `hook`);
					ee = e.promiseQueue.then(() => l).then(() => {
						c.markDelivered(), r?.reject(n);
						for (let e of i) e.resolve(null);
					}), Za.debug(`Hook force-claimed by another run`, {
						correlationId: o,
						token: s,
						claimedByRunId: t.runId
					});
				}
				return Q$2.Finished;
			}
			return e.promiseQueue = e.promiseQueue.then(() => {
				e.onWorkflowError(new re(`Replay divergence: Unexpected event type for hook ${o} (token: ${s}) "${n.eventType}"`, { eventId: n.eventId }));
			}), Q$2.Finished;
		});
		let ne = !1;
		function k() {
			if (b && x$2) {
				let e = n$4();
				return O(() => {
					e.reject(x$2);
				}), e.promise;
			}
			if (m) return Za.debug(`Hook await joined an in-flight payload`, {
				correlationId: o,
				token: s
			}), m.promise;
			if (d.length > 0) {
				let e = d.shift();
				if (e) return e.claim();
			}
			if (S) {
				let t = S;
				w?.arm();
				let n = ee, r = n$4();
				return e.promiseQueue = e.promiseQueue.then(() => {
					n.then(() => r.reject(t));
				}), r.promise;
			}
			return _ && O$1(e), p ? (Za.debug(`Hook await joined the pending awaiter`, {
				correlationId: o,
				token: s
			}), p.promise) : (p = n$4(), p.promise);
		}
		function A() {
			let t = n$4();
			if (v) return O(() => {
				t.resolve(null);
			}), t.promise;
			if (b) return O(() => {
				T ? t.resolve(T) : t.reject(x$2);
			}), t.promise;
			let n = e.invocationsQueue.get(o);
			return n && n.type === `hook` && (n.hasConflictAwaiter = !0), _ && O$1(e), h.push(t), t.promise;
		}
		function j() {
			if (ne || (ne = !0, e.hookPayloadAwaiters?.delete(o), y)) return;
			let t = e.invocationsQueue.get(o);
			t && t.type === `hook` && (t.disposed = !0), p && (p = void 0, O$1(e)), Za.debug(`Hook disposed`, {
				correlationId: o,
				token: s
			});
		}
		let re$1 = {
			token: s,
			getConflict() {
				return A();
			},
			then(e, t) {
				return k().then(e, t);
			},
			async *[Symbol.asyncIterator]() {
				for (; !ne;) yield await this;
			},
			dispose: j,
			[Symbol.dispose]: j,
			[ti]: () => {
				p = void 0;
			}
		}, M = e.globalThis.Symbol.dispose;
		return M && M !== Symbol.dispose && (re$1[M] = j), re$1;
	};
}
var $ = d$1(t$3(), 1);
function ri(e, t) {
	let n = typeof e == `number` ? e : (0, $.default)(e);
	if (typeof n != `number` || !Number.isFinite(n) || n < 0) throw RangeError(`experimental_rateLimit(): invalid ${t} ${JSON.stringify(e)}. Expected a duration like "1s", "1m" or "1h", or milliseconds.`);
	return n;
}
function ii(e, t) {
	if (!e || typeof e != `object`) throw TypeError(`experimental_rateLimit() expects an options object: { key, limit, period }`);
	if (e.burst !== void 0 && (typeof e.burst != `number` || !Number.isSafeInteger(e.burst) || e.burst < 1)) throw RangeError(`experimental_rateLimit(): burst must be a whole number of at least 1, got ${JSON.stringify(e.burst)}`);
	let n = {
		key: e.key,
		limit: e.limit,
		periodMs: ri(e.period, `period`),
		...e.burst !== void 0 && e.burst > 1 && { burst: e.burst }
	};
	if (e.allowReservedKey !== void 0 && typeof e.allowReservedKey != `boolean`) throw TypeError(`experimental_rateLimit(): allowReservedKey must be true or false, got ${JSON.stringify(e.allowReservedKey)}`);
	try {
		o$1(n), e$1(n.key, e.allowReservedKey);
	} catch (e) {
		throw RangeError(`experimental_rateLimit(): ${e.message}`);
	}
	let r = e.maxWait === void 0 ? 2592e6 : Math.min(ri(e.maxWait, `maxWait`), 2592e6);
	return {
		...n,
		expiresAt: new Date(t + r),
		...e.allowReservedKey === !0 && { allowReservedKey: !0 }
	};
}
function ai(e) {
	return `experimental_rateLimit() needs a run at spec version 10 or later, and this run is at ${e ?? `an unknown version`}. A World that supports rate limits creates spec 10 runs by default, unless WORKFLOW_SPEC_VERSION selects an earlier version.`;
}
function oi(e, t) {
	return async function(n) {
		if ((t ?? 0) < 9) throw Error(ai(t));
		let r = ii(n, e.globalThis.Date.now()), { promise: i, resolve: a, reject: o } = n$4(), s = `rate_${e.generateUlid()}`, c = {
			type: `rate`,
			correlationId: s,
			...r
		};
		e.invocationsQueue.set(s, c);
		let l = (t, n) => (e.promiseQueue = e.promiseQueue.then(() => {
			e.onWorkflowError(new re(`Replay divergence: ${n}`, { eventId: t.eventId }));
		}), Q$2.Finished);
		return e.eventsConsumer.subscribe((t) => {
			if (!t) return O$1(e), Q$2.NotConsumed;
			if (t.correlationId !== s) return Q$2.NotConsumed;
			if ((t.eventType === `rate_created` || t.eventType === `rate_acquired` || t.eventType === `rate_failed`) && t.eventData?.key !== void 0 && t.eventData.key !== r.key) return l(t, `${t.eventType} for ${s} is for rate limit key ${JSON.stringify(t.eventData.key)}, but the current call is for ${JSON.stringify(r.key)}`);
			if (t.eventType === `rate_created`) return c.hasCreatedEvent = !0, Q$2.Consumed;
			if (t.eventType !== `rate_acquired` && t.eventType !== `rate_failed`) return l(t, `Unexpected event type for rate limit call ${s} "${t.eventType}"`);
			e.invocationsQueue.delete(s);
			let n = t.eventType === `rate_acquired` ? () => a() : () => o(new N$1(r.key, t.eventData.acquireAt === void 0 ? void 0 : new Date(t.eventData.acquireAt))), i = e.eventsConsumer.eventIndex, u = x(e, i, `step`, { deliveredAt: +t.createdAt }), d = b$1(e, i, `step`);
			return e.promiseQueue.then(() => d).then(() => {
				u.markDelivered(), n();
			}), Q$2.Finished;
		}), i;
	};
}
function si(e) {
	return async function(t) {
		let { promise: n, resolve: r } = n$4(), i = `wait_${e.generateUlid()}`, a = wt(t), o = {
			type: `wait`,
			correlationId: i,
			resumeAt: a
		};
		return e.invocationsQueue.set(i, o), e.eventsConsumer.subscribe((t) => {
			if (!t) return O$1(e), Q$2.NotConsumed;
			if (t.correlationId !== i) return Q$2.NotConsumed;
			if (t.eventType === `wait_created`) {
				let n = e.invocationsQueue.get(i);
				return n && n.type === `wait` && (n.hasCreatedEvent = !0, n.resumeAt = t.eventData.resumeAt), Q$2.Consumed;
			}
			if (t.eventType === `wait_completed`) {
				let n = t.eventData?.resumeAt;
				if (n !== void 0) {
					let r = e.invocationsQueue.get(i), o = r && r.type === `wait` ? r.resumeAt : a, s = new Date(n), c = s.getTime(), l = o.getTime(), u = Number.isFinite(c) ? s.toISOString() : String(n);
					if (c !== l) return e.promiseQueue = e.promiseQueue.then(() => {
						e.onWorkflowError(new re(`Replay divergence: wait_completed event for ${i} has resumeAt "${u}", but the current wait consumer expects "${o.toISOString()}"`, { eventId: t.eventId }));
					}), Q$2.Finished;
				}
				e.invocationsQueue.delete(i);
				let o = e.eventsConsumer.eventIndex, s = x(e, o, `wait`, { deliveredAt: +t.createdAt }), c = b$1(e, o, `wait`);
				return e.promiseQueue.then(() => c).then(() => {
					s.markDelivered(), r();
				}), Q$2.Finished;
			}
			return e.promiseQueue = e.promiseQueue.then(() => {
				e.onWorkflowError(new re(`Replay divergence: Unexpected event type for wait ${i} "${t.eventType}"`, { eventId: t.eventId }));
			}), Q$2.Finished;
		}), n;
	};
}
async function ci(e, t, n, r, i, a) {
	if (t.size !== 0 && a) try {
		await a(new i$3(t, n), r);
	} catch (t) {
		Xa.warn(`Failed to drain pending queue items for ${i} workflow run`, {
			workflowRunId: e,
			message: t instanceof Error ? t.message : String(t)
		});
	}
}
function li(e, t, n) {
	let r = _e(t)?.moduleSpecifier || t, i = `globalThis.__private_workflows?.get(${JSON.stringify(t)})`;
	return ka$1(`workflow.bundle.compile`, async (t) => {
		let a = n === `shared` ? Zr(e, r) : {
			script: new Script(e, { filename: r }),
			cacheHit: !1
		}, o = n === `shared` ? Zr(i, r) : {
			script: new Script(i, { filename: r }),
			cacheHit: !1
		};
		return t?.setAttributes({ ...In$2(a.cacheHit) }), {
			bundleScript: a.script,
			workflowLookupScript: o.script
		};
	});
}
function ui(e, t) {
	return li(e, t, `shared`);
}
function di(e, t) {
	return li(e, t, `none`);
}
function fi(e) {
	return mi(`replay`, e.workflowRun, e.events, async (t) => {
		let { session: n, execution: r } = await gi(e);
		return t?.setAttributes({ ...Hn$2(n.argumentCount) }), hi(await r, t);
	});
}
function pi(e, t, n) {
	return mi(`retained`, e.workflowRun, t, async (r) => {
		r?.setAttributes({ ...Hn$2(e.argumentCount) });
		let i = await e.resume(t, n);
		return i.type === `replay` ? i : hi(i, r);
	});
}
function mi(e, t, n, r) {
	return ka$1(`workflow.run ${t.workflowName}`, (i) => (i?.setAttributes({
		...gn$2(t.workflowName),
		...vn$2(t.runId),
		...yn$2(t.status),
		...xn$2(n.length),
		...Sn$2(e)
	}), r(i)));
}
function hi(e, t) {
	return e.type === `completed` ? t?.setAttributes({ ...Un$2(e.resultType) }) : t && (Ia$1(e.suspension, t), e.parked?.eventId !== void 0 && t.setAttributes({
		...Rn$2(e.parked.count),
		...zn$2(e.parked.eventId),
		...e.parked.eventType === void 0 ? {} : Bn$2(e.parked.eventType)
	}), e.parked?.unclaimedStartHook !== void 0 && t.setAttributes({ ...Vn$2(e.parked.unclaimedStartHook) })), e;
}
async function gi(e) {
	let t = await Aa$1(`workflow.vm.create_context`);
	return _i(e, t.end).catch((e) => {
		throw t.fail(e), e;
	});
}
async function _i({ workflowCode: e, workflowRun: t, events: n, encryptionKey: r, replayPayloadCache: i, compiledWorkflowScripts: o, drainPendingQueue: s, worldCapabilities: c, startHook: l }, u) {
	let d = t.startedAt;
	if (!d) throw new O$2(`Workflow run "${t.runId}" has no "startedAt" timestamp (should not happen)`);
	let f = Tr(t.runId) ?? +t.createdAt, m = a(!!process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : `http://localhost:${await xr() ?? 3e3}`), { context: h, globalThis: g, updateTimestamp: v } = Yr({
		seed: `${t.runId}:${t.workflowName}:${t.deploymentId}`,
		fixedTimestamp: f
	});
	i.stateContext = new J$2(), Yc(g, i.stateContext);
	let y = n$4(), x = {
		type: `running`,
		interruption: y
	}, S = (e) => {
		switch (x.type) {
			case `running`: {
				let { interruption: t } = x;
				x = i$3.is(e) ? {
					type: `suspended`,
					suspension: e
				} : { type: `replay` }, A.suspensionGeneration++, t.reject(e);
				return;
			}
			case `suspended`:
				x = { type: `replay` };
				return;
			case `replay`:
			case `completed`: return;
		}
	}, ee = ae(() => g.Math.random()), w = 0, T$2 = () => (w += 1, ee(f)), E = Er(() => g.Math.random()), D = { current: Promise.resolve() }, O = { current: () => !0 }, te = f, ne = (e) => {
		e > te && (te = e, v(e));
	}, k = new lu(n, {
		onUnconsumedEvent: (e) => {
			S(new re(`Replay could not consume event: eventType=${e.eventType}, correlationId=${e.correlationId}, eventId=${e.eventId}. ${br(e, A.invocationsQueue, k)}`, { eventId: e.eventId }));
		},
		onDuplicateEvent: (e, n) => {
			let r = {
				workflowRunId: t.runId,
				eventId: e.eventId,
				eventType: e.eventType,
				firstEventType: n,
				correlationId: e.correlationId
			};
			n !== e.eventType && T(n) === T(e.eventType) ? Xa.debug(`Ignoring inert event that decides an already-decided outcome differently`, r) : n === e.eventType ? Xa.debug(`Ignoring inert event that repeats a class already in the event log`, r) : Xa.debug(`Ignoring inert event for an entity whose terminal event is already in the event log`, r);
		},
		getPromiseQueue: () => D.current,
		isDeliveryIdle: () => O.current(),
		...l ? { eagerParkCorrelationId: l.hookId } : {}
	}), A = {
		runId: t.runId,
		encryptionKey: r,
		worldCapabilities: c,
		...l ? { startHook: {
			token: l.token,
			hookId: l.hookId,
			tokenRetentionUntil: l.tokenRetentionUntil,
			bound: !1
		} } : {},
		globalThis: g,
		onWorkflowError: S,
		eventsConsumer: k,
		generateUlid: T$2,
		generateNanoid: E,
		get mintCount() {
			return w;
		},
		invocationsQueue: /* @__PURE__ */ new Map(),
		get promiseQueue() {
			return D.current;
		},
		set promiseQueue(e) {
			D.current = e;
		},
		pendingDeliveries: 0,
		suspensionGeneration: 0,
		pendingDeliveryBarriers: /* @__PURE__ */ new Map(),
		hookPayloadAwaiters: /* @__PURE__ */ new Map(),
		advanceClock: ne,
		replayPayloadCache: i
	};
	O.current = () => E$1(A);
	let j = !1;
	A.eventsConsumer.subscribe((e) => e ? e.eventType === `run_created` ? Q$2.Consumed : e.eventType === `run_started` ? j ? Q$2.NotConsumed : (j = !0, Q$2.Consumed) : e.eventType === `attr_set` && e.eventData.writer.type === `step` ? Q$2.Consumed : Q$2.NotConsumed : Q$2.NotConsumed);
	let M = Or(A), ie = ni(A), ae$1 = si(A), oe = oi(A, t.specVersion), ce = Qr(A);
	g[Et$1] = M, g[Dt$1] = ce, g[Ot$1] = ie, g[kt$1] = ae$1, g[At$1] = oe, g[jt$1] = (e) => tu(t.runId, e);
	let le$1 = {
		workflowName: t.workflowName,
		workflowRunId: t.runId,
		workflowStartedAt: new g.Date(+d),
		url: m,
		features: { encryption: !!r }
	};
	g[_] = le$1, g[Mt$1] = T$2, g.fetch = () => {
		throw new g.Error(`Global "fetch" is unavailable in workflow functions. Use the "fetch" step function from "workflow" to make HTTP requests.\n\nLearn more: https://workflow-sdk.dev/err/${y$1.FETCH_IN_WORKFLOW_FUNCTION}`);
	};
	let P = `Timeout functions like "setTimeout" and "setInterval" are not supported in workflow functions. Use the "sleep" function from "workflow" for time-based delays.`;
	g.setTimeout = () => {
		throw new O$2(P, { slug: y$1.TIMEOUT_FUNCTIONS_IN_WORKFLOW });
	}, g.setInterval = () => {
		throw new O$2(P, { slug: y$1.TIMEOUT_FUNCTIONS_IN_WORKFLOW });
	}, g.clearTimeout = () => {
		throw new O$2(P, { slug: y$1.TIMEOUT_FUNCTIONS_IN_WORKFLOW });
	}, g.clearInterval = () => {
		throw new O$2(P, { slug: y$1.TIMEOUT_FUNCTIONS_IN_WORKFLOW });
	}, g.setImmediate = () => {
		throw new O$2(P, { slug: y$1.TIMEOUT_FUNCTIONS_IN_WORKFLOW });
	}, g.clearImmediate = () => {
		throw new O$2(P, { slug: y$1.TIMEOUT_FUNCTIONS_IN_WORKFLOW });
	}, g.AbortController = vu(A);
	let ue = yu();
	g.AbortSignal = {
		abort: ue.abort,
		any: ue.any,
		timeout: ue.timeout
	};
	class de {
		cache;
		credentials;
		destination;
		headers;
		integrity;
		method;
		mode;
		redirect;
		referrer;
		referrerPolicy;
		url;
		keepalive;
		signal;
		duplex;
		body;
		constructor(e, t) {
			if (typeof e == `string` || e instanceof g.URL) {
				let t = String(e);
				try {
					new g.URL(t), this.url = t;
				} catch (e) {
					throw TypeError(`Failed to parse URL from ${t}`, { cause: e });
				}
			} else {
				if (this.url = e.url, !t) {
					this.method = e.method, this.headers = new g.Headers(e.headers), this.body = e.body, this.mode = e.mode, this.credentials = e.credentials, this.cache = e.cache, this.redirect = e.redirect, this.referrer = e.referrer, this.referrerPolicy = e.referrerPolicy, this.integrity = e.integrity, this.keepalive = e.keepalive, this.signal = e.signal, this.duplex = e.duplex, this.destination = e.destination;
					return;
				}
				this.method = e.method, this.headers = new g.Headers(e.headers), this.body = e.body, this.mode = e.mode, this.credentials = e.credentials, this.cache = e.cache, this.redirect = e.redirect, this.referrer = e.referrer, this.referrerPolicy = e.referrerPolicy, this.integrity = e.integrity, this.keepalive = e.keepalive, this.signal = e.signal, this.duplex = e.duplex, this.destination = e.destination;
			}
			t?.method ? this.method = t.method.toUpperCase() : typeof this.method != `string` && (this.method = `GET`), t?.headers ? this.headers = new g.Headers(t.headers) : (typeof e == `string` || e instanceof g.URL) && (this.headers = new g.Headers()), t?.mode === void 0 ? typeof this.mode != `string` && (this.mode = `cors`) : this.mode = t.mode, t?.credentials === void 0 ? typeof this.credentials != `string` && (this.credentials = `same-origin`) : this.credentials = t.credentials, t?.cache === void 0 ? typeof this.cache != `string` && (this.cache = `default`) : this.cache = t.cache, t?.redirect === void 0 ? typeof this.redirect != `string` && (this.redirect = `follow`) : this.redirect = t.redirect, t?.referrer === void 0 ? typeof this.referrer != `string` && (this.referrer = `about:client`) : this.referrer = t.referrer, t?.referrerPolicy === void 0 ? typeof this.referrerPolicy != `string` && (this.referrerPolicy = ``) : this.referrerPolicy = t.referrerPolicy, t?.integrity === void 0 ? typeof this.integrity != `string` && (this.integrity = ``) : this.integrity = t.integrity, t?.keepalive === void 0 ? typeof this.keepalive != `boolean` && (this.keepalive = !1) : this.keepalive = t.keepalive, t?.signal === void 0 ? this.signal ||= { aborted: !1 } : this.signal = t.signal, this.duplex ||= `half`, this.destination ||= `document`;
			let n = t?.body;
			if (n != null && (this.method === `GET` || this.method === `HEAD`)) throw TypeError(`Request with GET/HEAD method cannot have body.`);
			this.body = n == null ? null : Object.create(g.ReadableStream.prototype, { [Bt$2]: {
				value: n,
				writable: !1
			} });
		}
		clone() {
			a$1();
		}
		get bodyUsed() {
			return !1;
		}
		blob;
		formData;
		arrayBuffer;
		json;
		text;
		async bytes() {
			return new Uint8Array(await this.arrayBuffer());
		}
	}
	g.Request = de, Object.defineProperties(de.prototype, {
		arrayBuffer: {
			value: M(`__builtin_response_array_buffer`),
			writable: !0,
			configurable: !0
		},
		json: {
			value: M(`__builtin_response_json`),
			writable: !0,
			configurable: !0
		},
		text: {
			value: M(`__builtin_response_text`),
			writable: !0,
			configurable: !0
		}
	});
	class me {
		type;
		url;
		status;
		statusText;
		body;
		headers;
		redirected;
		constructor(e, t) {
			if (this.status = t?.status ?? 200, this.statusText = t?.statusText ?? ``, this.headers = new g.Headers(t?.headers), this.type = `default`, this.url = ``, this.redirected = !1, e != null && (this.status === 204 || this.status === 205 || this.status === 304)) throw TypeError(`Response constructor: Invalid response status code ${this.status}`);
			this.body = e == null ? null : Object.create(g.ReadableStream.prototype, { [Bt$2]: {
				value: e,
				writable: !1
			} });
		}
		clone;
		blob;
		formData;
		get ok() {
			return this.status >= 200 && this.status < 300;
		}
		get bodyUsed() {
			return !1;
		}
		arrayBuffer;
		json;
		text;
		async bytes() {
			return new Uint8Array(await this.arrayBuffer());
		}
		static json(e, t) {
			let n = JSON.stringify(e), r = new g.Headers(t?.headers);
			return r.has(`content-type`) || r.set(`content-type`, `application/json`), new me(n, {
				...t,
				headers: r
			});
		}
		static error() {
			a$1();
		}
		static redirect(e, t = 302) {
			if (![
				301,
				302,
				303,
				307,
				308
			].includes(t)) throw RangeError(`Invalid redirect status code: ${t}. Must be one of: 301, 302, 303, 307, 308`);
			let n = new g.Headers();
			n.set(`Location`, String(e));
			let r = Object.create(me.prototype);
			return r.status = t, r.statusText = ``, r.headers = n, r.body = null, r.type = `default`, r.url = ``, r.redirected = !1, r;
		}
	}
	g.Response = me, Object.defineProperties(me.prototype, {
		arrayBuffer: {
			value: M(`__builtin_response_array_buffer`),
			writable: !0,
			configurable: !0
		},
		json: {
			value: M(`__builtin_response_json`),
			writable: !0,
			configurable: !0
		},
		text: {
			value: M(`__builtin_response_text`),
			writable: !0,
			configurable: !0
		}
	});
	class _e {
		constructor() {
			a$1();
		}
		get locked() {
			return !1;
		}
		cancel() {
			a$1();
		}
		getReader() {
			a$1();
		}
		pipeThrough() {
			a$1();
		}
		pipeTo() {
			a$1();
		}
		tee() {
			a$1();
		}
		values() {
			a$1();
		}
		static from() {
			a$1();
		}
		[Symbol.asyncIterator]() {
			a$1();
		}
	}
	g.ReadableStream = _e;
	class ve {
		constructor() {
			a$1();
		}
		get locked() {
			return !1;
		}
		abort() {
			a$1();
		}
		close() {
			a$1();
		}
		getWriter() {
			a$1();
		}
	}
	g.WritableStream = ve;
	class xe {
		readable;
		writable;
		constructor() {
			a$1();
		}
	}
	g.TransformStream = xe, g.console = globalThis.console;
	let Se = Symbol.for(`@vercel/request-context`);
	g[Se] = globalThis[Se], u();
	let { bundleScript: we, workflowLookupScript: Te } = o ?? await ui(e, t.workflowName), Ee = await ka$1(`workflow.bundle.evaluate`, async () => (we.runInContext(h), Te.runInContext(h)));
	if (typeof Ee != `function`) throw new le(t.workflowName);
	let ke = [];
	A.promiseQueue = A.promiseQueue.then(async () => {
		ke = await ka$1(`workflow.input.hydrate`, async () => {
			let e = await i.prepareWorkflowInput(t), n = await Cd(t.input, t.runId, r, g, {}, e);
			return Zc(g, Dc(`run-input`), n), n;
		});
	}), await A.promiseQueue;
	let je = async (e) => {
		throw i$3.is(e) || re.is(e) ? (x.type === `running` && (x = { type: `replay` }), e) : (x = { type: `completed` }, await ci(t.runId, A.invocationsQueue, g, t, `failed`, s), e);
	}, Pe = async (e, n) => {
		let i;
		try {
			i = await Promise.race([e, n.promise]);
		} catch (e) {
			return x.type === `suspended` && e === x.suspension ? {
				type: `suspended`,
				suspension: x.suspension,
				session: Ge,
				parked: k.parkedSummary
			} : je(e);
		}
		x = { type: `completed` };
		let a = k.strandedEvent;
		if (a) return je(new re(`Replay finished without consuming event: eventType=${a.eventType}, correlationId=${a.correlationId}, eventId=${a.eventId}. ${br(a, A.invocationsQueue, k)}`, { eventId: a.eventId }));
		try {
			let e = await wd(i, t.runId, r, g, !1, (t.specVersion ?? 0) >= 5);
			return await ci(t.runId, A.invocationsQueue, g, t, `completed`, s), {
				type: `completed`,
				output: e,
				resultType: typeof i
			};
		} catch (e) {
			return je(e);
		}
	}, F = await Ma(), Le = await Aa$1(`workflow.replay.execute`), Re = F.run(async () => Ee(...ke)), Be = /* @__PURE__ */ new Map(), Ve = /* @__PURE__ */ new Set(), He = (e) => {
		let t = e;
		for (let e = 0; e < 16 && Be.has(t); e++) t = Be.get(t);
		return t;
	}, Ue = (e, t) => {
		let n = /* @__PURE__ */ new Map();
		for (let [t, r] of e.entries()) n.set(r.eventId, t);
		let r = /* @__PURE__ */ new Set(), i = -1;
		for (let e of k.events) {
			let t = He(e.eventId), a = n.get(t);
			if (a === void 0) return;
			if (r.add(t), !Ve.has(t)) {
				if (a < i) return;
				i = a;
			}
		}
		let a = [];
		for (let [n, o] of e.entries()) if (!r.has(o.eventId)) {
			if (n < i) {
				if (!t?.admitBelow(o)) return;
				Ve.add(o.eventId);
			}
			a.push(o);
		}
		return a.length > 0 ? a : void 0;
	}, Ge = {
		workflowRun: t,
		argumentCount: ke.length,
		async resume(e, n) {
			switch (x.type) {
				case `suspended`: {
					if (n || Be.size > 0 || Ve.size > 0) {
						for (let [e, t] of n?.aliases ?? []) Be.set(e, t);
						let t = Ue(e, n);
						if (!t) return x = { type: `replay` }, { type: `replay` };
						let r = n$4();
						return x = {
							type: `running`,
							interruption: r
						}, A.suspensionGeneration++, F.refresh(), k.append(t), Pe(Re, r);
					}
					let t = k.events;
					if (!(e.length > t.length && t.every((t, n) => t.eventId === e[n].eventId))) return x = { type: `replay` }, { type: `replay` };
					let r = n$4();
					return x = {
						type: `running`,
						interruption: r
					}, A.suspensionGeneration++, F.refresh(), k.append(e.slice(t.length)), Pe(Re, r);
				}
				case `replay`: return { type: `replay` };
				case `completed`:
				case `running`: throw new O$2(`Cannot resume ${x.type} workflow "${t.runId}"`);
			}
		}
	}, Ke = Pe(Re, y);
	return Ke.then(Le.end, Le.fail), {
		session: Ge,
		execution: Ke
	};
}
async function vi(e) {
	let { world: t, message: n, metadata: r, run: i, singleOrchestrator: a } = e;
	if (n.runInput || typeof i.specVersion != `number`) return !1;
	let o = i.specVersion;
	return o >= 9 !== a && (Xa.warn(`Delivery reached the orchestrator of another spec version than its run's; handing it on`, {
		workflowRunId: i.runId,
		runSpecVersion: o,
		messageRunSpecVersion: n.runSpecVersion
	}), await Fn$3(t, r.queueName, {
		...n,
		runSpecVersion: o
	}, {
		deploymentId: i.deploymentId,
		specVersion: o
	}), !0);
}
function yi({ suspension: e, serializationBlockerCount: t, hookContinuation: n = !1, invocationContinuation: r = !1 }) {
	return Tt$1() ? t > 0 ? {
		retain: !1,
		reason: `serialization_executed_workflow_code`
	} : n ? { retain: !0 } : !r && e.stepCount === 0 && e.attributeCount === 0 ? {
		retain: !1,
		reason: `no_replay_driver`
	} : { retain: !0 } : {
		retain: !1,
		reason: `disabled`
	};
}
function bi(e, t) {
	return {
		serializationBlockerCount: t,
		serializationBlockers: e.map(({ source: e, correlationId: t, kind: n, detail: r }) => ({
			source: e,
			correlationId: t,
			kind: n,
			detail: r && r.length > 160 ? `${r.slice(0, 160)}…` : r
		})),
		serializationBlockersTruncated: t > e.length
	};
}
function xi(e) {
	let t = wt$1();
	return t === void 0 ? e : e === void 0 ? t : Math.min(e, t);
}
function Si(e, t) {
	return e.find((e) => e.runId === t && (e.eventType === `run_completed` || e.eventType === `run_failed` || e.eventType === `run_cancelled`));
}
function Ci(e, t) {
	let n = Si(e, t);
	return n ? (Xa.debug(`Run reached terminal event, exiting`, {
		workflowRunId: t,
		eventType: n.eventType,
		eventId: n.eventId
	}), !0) : !1;
}
async function wi(e, t) {
	let n = process.env.WORKFLOW_V2_TIMEOUT_MS;
	if (n !== void 0 && n !== ``) {
		let e = Number(n);
		if (Number.isFinite(e) && e > 0) return e;
	}
	let r = await e.getRuntimeDeadline?.();
	if (r !== void 0) {
		let e = r.getTime();
		if (!Number.isNaN(e)) {
			let n = Math.floor(e - t);
			if (n >= (0, $.default)(`25m`)) return (0, $.default)(`10m`);
			if (n >= (0, $.default)(`10m`)) return (0, $.default)(`5m`);
		}
	}
	return (0, $.default)(`2m`);
}
function Ti(e) {
	return T$1.is(e) ? p$1.USER_ERROR : O$2.is(e) ? p$1.RUNTIME_ERROR : bt(e) ? p$1.WORLD_CONTRACT_ERROR : null;
}
async function Ei({ world: e, workflowRun: t, runId: n, workflowName: r, requestId: i, err: a, errorCode: o, logMessage: s }) {
	Xa.error(s, {
		workflowRunId: n,
		errorCode: o,
		error: a instanceof Error ? a.message : String(a)
	});
	let c, l, u;
	try {
		c = await Vn$3(e, t ?? n)(), l = await Pd(a, n, c, globalThis, (t?.specVersion ?? 0) >= 5), u = (await e.events.create(n, {
			eventType: `run_failed`,
			specVersion: R$1(t?.specVersion),
			eventData: {
				error: l,
				errorCode: o
			}
		}, {
			requestId: i,
			inBand: !1
		}))?.run;
	} catch (e) {
		if (F$2.is(e) || R$2.is(e)) return;
		if (bt(e)) {
			Xa.error(`Fatal world contract error while recording workflow failure`, {
				workflowRunId: n,
				errorCode: p$1.WORLD_CONTRACT_ERROR,
				error: e instanceof Error ? e.message : String(e)
			});
			return;
		}
		throw e;
	}
	await sn$1(e, t ?? u ?? n, r, l, c, o);
}
async function Di(e, t, n, r, i) {
	let a = Mi$1(t.executionContext);
	if (!a) return { code: e };
	let o = `Workflow run "${t.runId}" is a dynamic workflow run (source ${a.sourceHash.slice(0, 12)})`;
	if (!At$2()) throw new T$1(`${o}, but dynamic workflows are not enabled for this project on the deployment that received it, so its stored code was not executed.`);
	let s = Ai$1(a);
	if (t.workflowName !== s) throw new O$2(`${o}, but its workflow name ${JSON.stringify(t.workflowName)} does not match the dynamic id ${JSON.stringify(s)} its marker derives, so its stored code was not executed.`);
	let c = t.dynamicWorkflowCode;
	if (c === void 0 && (await i(), c = (await r.runs.get(t.runId, { resolveData: `all` })).dynamicWorkflowCode), c === void 0) throw new O$2(`${o}, but its stored workflow code is missing, so it cannot be replayed. This means the code was never persisted or its storage has expired.`);
	let l = await n(), u = t.executionContext?.features;
	try {
		return {
			code: await Nd(c, l, { encryptionRequired: u?.encryption === !0 }),
			dynamicWorkflow: a
		};
	} catch (e) {
		throw new O$2(`${o}, but its stored workflow code could not be decoded, so it was not executed: ${e instanceof Error ? e.message : String(e)}`, { cause: e });
	}
}
const Oi = { outcome: `continue` };
function ki(e, t, n) {
	return {
		outcome: e,
		spanAttributes: {
			...ci$2(t),
			...li$2(n),
			...ui$2(e === `rerouted`)
		}
	};
}
async function Ai({ world: e, run: t, workflowName: n, requestId: r, retryCount: i = 0, reenqueue: a, isDeploymentUnavailableError: o, beforeStop: s, writeEvent: c }) {
	if (e.capabilities?.deploymentAffinity !== !0) return Oi;
	let l = await e.getDeploymentId();
	if (t.deploymentId === l) return Oi;
	await s?.();
	let u = Mt$2(), d = {
		workflowRunId: t.runId,
		pinnedDeploymentId: t.deploymentId,
		actualDeploymentId: l,
		retryCount: i,
		maxRetries: u
	}, f = async (i, a) => {
		let o = new ue(t.runId, t.deploymentId, l, {
			recoveryAttempts: i,
			cause: a
		}), s;
		try {
			s = await Pd(o, t.runId, void 0, void 0, (t.specVersion ?? 0) >= 5);
			let n = {
				eventType: `run_failed`,
				specVersion: R$1(t.specVersion),
				eventData: {
					error: s,
					errorCode: p$1.DEPLOYMENT_MISMATCH
				}
			};
			await (c ? c(n, { requestId: r }) : e.events.create(t.runId, n, {
				requestId: r,
				inBand: !1
			}));
		} catch (e) {
			if (!F$2.is(e) && !R$2.is(e)) throw e;
			return ki(`failed`, t.deploymentId, i);
		}
		return await sn$1(e, t, n, s, void 0, p$1.DEPLOYMENT_MISMATCH), ki(`failed`, t.deploymentId, i);
	};
	if (a && i < u) {
		let e = i + 1, n = Math.min(2 ** i, 8);
		try {
			return await a({
				deploymentId: t.deploymentId,
				specVersion: t.specVersion,
				deploymentMismatchRetryCount: e,
				delaySeconds: n
			}), Xa.warn(`Workflow run received by a deployment it is not pinned to; re-routing to its own deployment`, {
				...d,
				attempt: e,
				delaySeconds: n
			}), ki(`rerouted`, t.deploymentId, e);
		} catch (t) {
			if (!o?.(t)) throw t;
			return Xa.error(`Cannot re-route a misrouted workflow run to its own deployment; failing the run`, {
				...d,
				attempt: e,
				errorMessage: t instanceof Error ? t.message : String(t)
			}), f(0, t);
		}
	}
	return Xa.error(i > 0 ? `Workflow run kept arriving at a deployment it is not pinned to after re-routing; failing the run` : `Workflow run received by a deployment it is not pinned to; failing the run`, d), f(i);
}
const ji = [
	.5,
	.8,
	.95
];
const Mi = e$3(`@workflow/core//eventLimitWarnings`, 1, () => /* @__PURE__ */ new Set());
function Ni(e, t) {
	if (t === void 0 || t <= 0 || t >= 2 ** 53 - 1) return;
	let n;
	for (let r of ji) e >= Math.ceil(t * r) && (n = r);
	return n;
}
function Pi(e) {
	let { runId: t, workflowName: n, eventCount: r, limit: i, isQuickJS: a } = e, o = Ni(r, i);
	if (o === void 0) return;
	let s = `${t}:${o}`;
	if (Mi.has(s)) return;
	Mi.size >= 1e4 && Mi.clear(), Mi.add(s);
	let c = a ? `This QuickJS run is still subject to the limit because it was not started with a positive snapshot threshold (WORKFLOW_SNAPSHOT_THRESHOLD=0, or WORKFLOW_VM=quickjs was not set where the run was started). Runs started with WORKFLOW_VM=quickjs and snapshotting enabled are exempt.` : "Run long-running workflows on the QuickJS VM with snapshotting by setting WORKFLOW_VM=quickjs in the environment that starts runs. Snapshotted QuickJS runs resume without replaying the full event log and are exempt from the default per-run event limit. Runs keep the VM they started with.";
	Xa.forRun(t, n).warn(`Workflow run is approaching the per-run event limit (${r} of ${i} events, ${Math.round(o * 100)}%). The run will fail with MAX_EVENTS_EXCEEDED when it reaches the limit. ${c}`, {
		eventCount: r,
		maxEvents: i,
		milestone: o,
		docs: `https://workflow-sdk.dev/err/max-events-exceeded`
	});
}
function Fi(e) {
	return e.isSystem === !0 && !e.token.startsWith(`wkf_child_run_completion:`);
}
function Ii(e) {
	let t = 0, n = 0, r = 0, i = 0, a = 0, o = 0;
	for (let s of e.items) s.type === `step` ? e.selfExecutedStepIds.has(s.correlationId) || o++ : s.type !== `hook` || s.disposed || (s.isSystem && a++, Fi(s) ? i++ : e.observedHookIds === void 0 ? r++ : e.observedHookIds.has(s.correlationId) ? t++ : n++);
	return {
		observedHookCount: t,
		unobservedHookCount: n,
		unknownHookCount: r,
		abortSignalHookCount: i,
		systemHookCount: a,
		externalStepCount: o,
		waitDue: e.waitDue,
		inert: t === 0 && r === 0 && i === 0 && o === 0 && !e.waitDue
	};
}
function Li(e) {
	return !e || e.length === 0 ? {} : { replayDivergenceEventIds: e.slice(-8) };
}
var Ri = class {
	divergenceCount;
	divergenceEventIds;
	active = !1;
	reported = !1;
	constructor(e, t = []) {
		this.divergenceCount = e, this.divergenceEventIds = t;
	}
	static inert() {
		return new zi();
	}
	activate() {
		this.active = !0;
	}
	async withEventCreate(e, t) {
		if (!this.active || this.reported) return t(e);
		this.reported = !0;
		try {
			return await t({
				...e,
				replayDivergenceCount: this.divergenceCount,
				...Li(this.divergenceEventIds)
			});
		} catch (e) {
			throw this.reported = !1, e;
		}
	}
};
var zi = class extends Ri {
	constructor() {
		super(0);
	}
	activate() {}
};
function Bi(e) {
	return e?.startHook === void 0;
}
function Vi(e, t, n, r) {
	return t?.startHook === void 0 ? !1 : j$1.is(e) ? (r?.setAttributes({
		...Ui(`rejected`),
		...e.conflictingRunId ? Dn$2(e.conflictingRunId) : {}
	}), Xa.info(`Start Hook candidate refused: another run owns the token, skipping`, {
		workflowRunId: n,
		conflictingRunId: e.conflictingRunId
	}), !0) : x$1.is(e) && e.code === "START_HOOK_ADMISSION_REJECTED" ? (r?.setAttributes({
		...Ui(`failed`),
		...kn$2("START_HOOK_ADMISSION_REJECTED"),
		...e.reason ? On$2(e.reason) : {}
	}), (e.reason === `disabled` ? Xa.warn : Xa.error)(`Start Hook candidate permanently rejected by the World, skipping`, {
		workflowRunId: n,
		...e.reason ? { reason: e.reason } : {},
		error: e.message
	}), !0) : !1;
}
function Hi(e, t, n, r = `run_started`) {
	if (e?.startHook !== void 0) {
		if (t.startHook?.token !== e.startHook.token) throw n?.setAttributes({
			...Ui(`failed`, r),
			...kn$2(p$1.WORLD_CONTRACT_ERROR)
		}), new x$1(`Workflow run "${t.runId}" was started, but the World did not confirm reserving its start Hook token, so the start would not be idempotent. Its code was not run.`, { code: p$1.WORLD_CONTRACT_ERROR });
		n?.setAttributes(Ui(`accepted`, r));
	}
}
function Ui(e, t = `run_started`) {
	return {
		...wn$2(!0),
		...En$2(e),
		...Mn$2(t)
	};
}
const Wi = /* @__PURE__ */ new Set([
	`step_created`,
	`step_started`,
	`step_completed`,
	`step_failed`,
	`step_retrying`,
	`hook_received`,
	`wait_created`,
	`wait_completed`
]);
function Gi(e) {
	let { events: t } = e, n = e.invocationStartedClean && e.runCreatedAtMs !== void 0 && !e.suspensionHasWaits, r;
	if (n) for (let e of t) {
		if (Wi.has(e.eventType)) {
			n = !1;
			break;
		}
		if (e.eventType === `attr_set`) {
			let t = +(e.occurredAt ?? e.createdAt);
			r = r === void 0 ? t : Math.min(r, t);
		}
	}
	let i, a, o, s = t[t.length - 1];
	if (!e.suspensionHasWaits && !e.suspensionCreatedHooks && s && (s.eventType === `step_completed` || s.eventType === `step_failed`)) {
		i = +(s.occurredAt ?? s.createdAt);
		let e = /* @__PURE__ */ new Set();
		for (let n of t) (n.eventType === `step_completed` || n.eventType === `step_failed`) && n.correlationId !== void 0 && e.add(n.correlationId);
		a = e.size, o = t.length;
	}
	let c = n && e.runStartedReceivedAtMs !== void 0;
	if (n || i !== void 0) return {
		...n ? {
			ttfsAnchorMs: e.runCreatedAtMs,
			preStepBlockingMs: r === void 0 ? e.preStepBlockingMs : e.preStepBlockingBeforeAttrMs ?? 0,
			...r === void 0 ? {} : { preStepAttrStartMs: r }
		} : {},
		...c ? { rsfsAnchorMs: e.runStartedReceivedAtMs } : {},
		...i === void 0 ? {} : {
			prevStepEndMs: i,
			stepCount: a,
			eventCount: o
		},
		replayMs: e.replayMs,
		turbo: e.turbo,
		retained: e.retained
	};
}
function Ki(e) {
	let { tracking: t } = e;
	if (!t || e.attempt !== 1) return;
	let n = t.preStepAttrStartMs ?? e.stepCodeStartedAtMs, r = t.ttfsAnchorMs === void 0 ? void 0 : n - t.ttfsAnchorMs - (t.preStepBlockingMs ?? 0), i = r !== void 0 && r >= -6e4 ? Math.max(0, r) : void 0, a = t.prevStepEndMs === void 0 ? void 0 : e.stepCodeStartedAtMs - t.prevStepEndMs, o = a !== void 0 && a >= -6e4 ? Math.max(0, a) : void 0, s = t.rsfsAnchorMs !== void 0 && e.stepStartPostSentAtMs !== void 0 ? Math.max(0, e.stepStartPostSentAtMs - t.rsfsAnchorMs) : void 0, c = t.replayMs === void 0 ? void 0 : Math.max(0, t.replayMs);
	if (i === void 0 && o === void 0) return;
	let l = [];
	return t.turbo && l.push(`turbo`), e.lazyStepStart && l.push(`lazyStepStart`), e.optimisticStart && l.push(`optimisticStart`), e.preclaimedStart && l.push(`preclaimedStart`), t.retained && l.push(`retained`), {
		...i === void 0 ? {} : { ttfs: i },
		...o === void 0 ? {} : { stso: o },
		...o !== void 0 && t.stepCount !== void 0 ? { stepCount: t.stepCount } : {},
		...o !== void 0 && t.eventCount !== void 0 ? { eventCount: t.eventCount } : {},
		...s === void 0 ? {} : { rsfs: s },
		...c === void 0 ? {} : { finalSchedulingReplay: c },
		optimizations: l
	};
}
const qi = () => s$3(`WORKFLOW_WAIT_CONTINUATION_MAX_DELAY_SECONDS`, 82800, {
	integer: !0,
	min: 1
});
const Ji = () => s$3(`WORKFLOW_NEAR_ELAPSED_WAIT_THRESHOLD_SECONDS`, 2);
const Yi = () => Math.max(Ji(), 5);
function Xi(e, t, n = Date.now(), r = 0) {
	let i = Zi(e, t, n);
	return r <= 0 ? i : {
		delaySeconds: i.delaySeconds,
		idempotencyKey: `${i.idempotencyKey}:a${r}`
	};
}
function Zi(e, t, n) {
	let r = qi();
	if (e <= Math.min(Ji(), r)) return {
		delaySeconds: e,
		idempotencyKey: `${t}:${Math.floor(n / 1e3)}`
	};
	let i = Math.ceil(e / r);
	return {
		delaySeconds: Math.min(e, r),
		idempotencyKey: i === 1 ? t : `${t}:hop-${i}`
	};
}
function Qi() {
	return s$3(`WORKFLOW_STEP_STREAM_DRAIN_TIMEOUT_MS`, 3e4, {
		integer: !0,
		min: 1
	});
}
function $i(e) {
	let t = e?.name;
	return t === `AbortError` || t === `ResponseAborted`;
}
async function ea(e) {
	if (e.length === 0) return;
	let t = Qi(), n;
	try {
		await Promise.race([Promise.all(e.map((e) => (e.settleReleasedWrites?.() ?? Promise.resolve(!1)).catch((e) => {
			if (!$i(e)) throw e;
			return !1;
		}))), new Promise((e, r) => {
			n = setTimeout(() => r(new O$2(`Timed out draining step stream writes after ${t}ms`)), t);
		})]);
	} catch (e) {
		if (!$i(e)) throw e;
	} finally {
		n !== void 0 && clearTimeout(n);
	}
}
const ta = `__workflowUnserializableStepInput`;
function na() {
	return {
		args: [`[input unavailable: step argument serialization failed]`],
		closureVars: [],
		thisVal: void 0,
		[ta]: !0
	};
}
function ra(e) {
	return typeof e == `object` && !!e && e[ta] === !0;
}
const ia = e$3(`@workflow/core//stepSingleFlight`, 2, () => ({ inFlight: /* @__PURE__ */ new Map() }));
async function aa(e, t, n, r, i = `warn`, a, o) {
	let s = `${e}:${t}`, c = ia.inFlight.get(s);
	if (c) {
		let s = c.quiet ? `debug` : i;
		Xa[s](`Step execution already in flight in this process; awaiting its settlement instead of executing again`, {
			workflowRunId: e,
			stepId: t
		});
		let l;
		try {
			l = {
				settled: await c.settlement,
				state: c.state
			};
		} catch {}
		return l && a?.(l.settled) ? aa(e, t, n, r, i, a, o) : r(l);
	}
	let l = n();
	ia.inFlight.set(s, {
		settlement: l,
		state: o,
		quiet: i === `debug`
	});
	try {
		return await l;
	} finally {
		ia.inFlight.delete(s);
	}
}
async function oa({ runId: e, hookEvent: t, queueItem: n, requestId: r, sinceCursor: i, createEvent: a, world: o, forceClaimVictimWakes: s }) {
	try {
		let c = await a(t, {
			requestId: r,
			...i === void 0 ? {} : { sinceCursor: i }
		});
		if (c.event?.eventType === `hook_conflict`) return {
			hasHookConflict: !0,
			hasAwaitedHookCreation: !1
		};
		if (c.hook?.claimedFrom) {
			s?.add(c.hook.hookId);
			let t = await F$1(o, e, c.hook);
			Xa.info(`Hook token force-claimed from another run`, {
				workflowRunId: e,
				hookId: n.correlationId,
				victimRunId: c.hook.claimedFrom.runId,
				victimWake: t
			});
		}
		return {
			hasHookConflict: !1,
			hasAwaitedHookCreation: n.hasConflictAwaiter === !0
		};
	} catch (t) {
		if (F$2.is(t)) return Xa.info(`Hook already exists, continuing`, {
			workflowRunId: e,
			message: t.message
		}), {
			hasHookConflict: !1,
			hasAwaitedHookCreation: n.hasConflictAwaiter === !0
		};
		if (R$2.is(t)) return Xa.info(`Workflow run already completed, skipping hook`, {
			workflowRunId: e,
			message: t.message
		}), {
			hasHookConflict: !1,
			hasAwaitedHookCreation: !1
		};
		if (sa(t)) {
			let e = new W$1(`createHook failed World validation: ${t instanceof Error ? t.message : String(t)}`);
			throw e.cause = t, e;
		}
		throw t;
	}
}
function sa(e) {
	return e instanceof b || e instanceof Error && e.name === `AttributeValidationError` || x$1.is(e) && e.status === 400;
}
async function ca(e) {
	let t = (await Promise.allSettled(e)).filter((e) => e.status === `rejected`).map((e) => e.reason);
	if (t.length !== 0) throw t.find((e) => de.is(e)) ?? t[0];
}
async function la({ suspension: e, world: t, run: n, runId: r, requestId: i, allHookItems: a, hooksNeedingCreation: o, eventLog: s, forceClaimVictimWakes: c, createGuarded: l, hookCreateEvent: u, eventSpecVersion: d, beforeWrites: f, terminalDrain: p }) {
	let h = /* @__PURE__ */ new Map();
	for (let e of a) {
		if (e.hasCreatedEvent && !e.disposed) continue;
		let t = h.get(e.token);
		t ? t.push(e) : h.set(e.token, [e]);
	}
	let g = await t.getEncryptionKeyForRun?.(n), _ = g ? await Ct$1(g) : void 0, v = (n.specVersion ?? 0) >= 5, y = {
		count: 0,
		sample: []
	};
	async function b(t, n) {
		let i = { executions: [] };
		try {
			return await Ed(t, r, _, e.globalThis, !1, v, i);
		} finally {
			y.count += i.totalExecutions ?? i.executions.length, y.sample.push(...i.executions.slice(0, 5 - y.sample.length).map((e) => ({
				...n,
				...e
			})));
		}
	}
	async function x(e) {
		let t = {
			eventType: `hook_disposed`,
			specVersion: d,
			correlationId: e.correlationId,
			eventData: { token: e.token }
		};
		try {
			await l(t, { requestId: i });
		} catch (t) {
			if (F$2.is(t)) Xa.info(`Hook already disposed, skipping duplicate disposal`, {
				workflowRunId: r,
				correlationId: e.correlationId,
				message: t.message
			});
			else if (R$2.is(t)) Xa.info(`Workflow run already completed, skipping hook disposal`, {
				workflowRunId: r,
				correlationId: e.correlationId,
				message: t.message
			});
			else if (P$1.is(t)) Xa.info(`Hook not found for disposal, continuing`, {
				workflowRunId: r,
				correlationId: e.correlationId,
				message: t.message
			});
			else throw t;
		}
	}
	let S = [], C = [], ee = o.length === 1 && typeof s?.cursor == `string` ? s.cursor : void 0, w = async (e) => {
		let n = p ? e.reduce((e, t, n) => t.hasCreatedEvent ? e : n, -1) : -1;
		for (let [a, o] of e.entries()) {
			let e = !1;
			if (!o.hasCreatedEvent) {
				let n = o.metadata === void 0 ? void 0 : await b(o.metadata, {
					source: `hook_metadata`,
					correlationId: o.correlationId
				}), a = await oa({
					runId: r,
					hookEvent: {
						eventType: `hook_created`,
						specVersion: d,
						correlationId: o.correlationId,
						eventData: {
							token: o.token,
							tokenRetentionUntil: o.tokenRetentionUntil,
							metadata: n,
							isWebhook: o.isWebhook ?? !1,
							...o.isSystem && { isSystem: !0 },
							...o.force && { force: !0 }
						}
					},
					queueItem: o,
					requestId: i,
					sinceCursor: ee,
					createEvent: u?.(o) ?? l,
					world: t,
					forceClaimVictimWakes: c
				});
				a.hasHookConflict && S.push(o.correlationId), a.hasAwaitedHookCreation && C.push(o.correlationId), e = a.hasHookConflict;
			}
			o.disposed && !e && (!p || a < n || o.tokenRetentionUntil !== void 0) && await x(o);
		}
	}, T = async (e) => {
		try {
			let n = await b({
				aborted: !0,
				reason: e.abortReason
			}, {
				source: `hook_abort`,
				correlationId: e.correlationId
			});
			await l({
				eventType: `hook_received`,
				specVersion: d,
				correlationId: e.correlationId,
				eventData: {
					token: e.token,
					payload: n
				}
			});
			try {
				let i = ru(e.token);
				jo(r, i, n), await t.streams.write(r, i, Ro(n)), await t.streams.close(r, i);
			} catch {
				Xa.debug(`Failed to write abort stream packet, hook event will provide fallback`, {
					workflowRunId: r,
					correlationId: e.correlationId
				});
			}
		} catch (t) {
			if (F$2.is(t) || R$2.is(t)) Xa.info(`Workflow run already completed, skipping abort`, {
				workflowRunId: r,
				correlationId: e.correlationId,
				message: t.message
			});
			else throw t;
		}
	}, E = [...h.values()], D = a.filter((e) => e.abortRequested && !e.disposed), O;
	return {
		encryptionKey: _,
		compression: v,
		dehydrateInput: b,
		blockers: y,
		hookConflictCorrelationIds: S,
		awaitedHookCorrelationIds: C,
		hookOp: E.length > 0 || D.length > 0 ? (async () => {
			if (await f?.(), E.length > 0) {
				let e = { startMs: Date.now() };
				O = e, await ca(E.map(w)), e.endMs = Date.now();
			}
			D.length > 0 && await ca(D.map(T));
		})() : void 0,
		hookGroupsWindow: () => O
	};
}
export { $i, Ai, Ba, Bi, Ci, Di, Ei, Fi, Ft, Gi, Gi$1, Hi, Ii, Jt, Ki, Li, Mi$1 as Mi, Mt, Nt, Pi, Ri, Ti, Tr, Vi, Wt, Xi, Xt, Yi, Zt, _a, a, aa, ai, bi, c, ca, di, dn, e$1 as e, ea, fa, fi, gr, i$1 as i, jt, l, l$1, la, ln, mn, na, o$1 as o, o$2 as o$1, on, on$1, pi, pn, qi, r$2 as r, ra, rn, s$1 as s, s$2 as s$1, sa, sn, sn$1, t$1 as t, ui, un, vi, wi, xi, xr, yi, zt };
