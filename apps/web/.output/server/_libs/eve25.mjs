import { O as O$1 } from "./eve24.mjs";
function t(e, t, n) {
	return n === 1 ? e : t;
}
function n() {
	let e, t;
	return {
		promise: new Promise((n, r) => {
			e = n, t = r;
		}),
		resolve: e,
		reject: t
	};
}
function r(e) {
	let t = { get value() {
		let n = e();
		return Object.defineProperty(t, "value", { value: n }), n;
	} };
	return t;
}
var i = class e extends Error {
	items;
	steps;
	globalThis;
	stepCount;
	hookCount;
	waitCount;
	rateCount;
	attributeCount;
	hookDisposedCount;
	abortCount;
	observedHookIds;
	constructor(e, n) {
		let r = [...e.values()], i = 0, a = 0, o = 0, s = 0, c = 0, l = 0, u = 0;
		for (let e of r) e.type === `step` ? i++ : e.type === `hook` ? e.disposed ? l++ : e.abortRequested ? u++ : a++ : e.type === `wait` ? o++ : e.type === `rate` ? s++ : e.type === `attribute` && c++;
		let d = [];
		i > 0 && d.push(`${i} ${t(`step`, `steps`, i)}`), a > 0 && d.push(`${a} ${t(`hook`, `hooks`, a)}`), o > 0 && d.push(`${o} ${t(`wait`, `waits`, o)}`), s > 0 && d.push(`${s} ${t(`rate limit call`, `rate limit calls`, s)}`), c > 0 && d.push(`${c} ${t(`attribute write`, `attribute writes`, c)}`), l > 0 && d.push(`${l} hook ${t(`disposal`, `disposals`, l)}`);
		let f = t(`has`, `have`, i + a + o + s + c + l), p = +(i > 0) + +(a > 0) + +(o > 0) + +(s > 0) + +(c > 0) + +(l > 0), m;
		m = p > 1 ? `processed` : i > 0 ? `run` : a > 0 || o > 0 ? `created` : s > 0 ? `made` : c > 0 ? `written` : l > 0 ? `processed` : `received`;
		let h = d.length > 0 ? `${d.join(` and `)} ${f} not been ${m} yet` : `0 steps have not been run yet`;
		super(h), this.name = `WorkflowSuspension`, this.items = r, this.steps = r, this.globalThis = n, this.stepCount = i, this.hookCount = a, this.waitCount = o, this.rateCount = s, this.attributeCount = c, this.hookDisposedCount = l, this.abortCount = u;
	}
	static is(t) {
		return t instanceof e;
	}
};
function a() {
	throw new O$1(`This API is not available inside a workflow function. Workflow functions run in a deterministic VM; move the call to a step function for full Node.js access.`);
}
const o = Symbol.for(`@workflow/core//registeredSteps`);
const s = globalThis;
const c = s[o] ??= /* @__PURE__ */ new Map();
const l = /* @__PURE__ */ new Set([
	`__builtin_response_array_buffer`,
	`__builtin_response_json`,
	`__builtin_response_text`
]);
function u(e) {
	let t = e.split(`//`);
	if (t.length !== 3 || t[0] !== `step`) return [];
	let n = t[1], r = t[2], i = /* @__PURE__ */ new Set(), a = (e) => {
		e !== n && i.add(e);
	};
	if (n.startsWith(`./workflows/`)) {
		let e = n.slice(2);
		a(`./example/${e}`), a(`./src/${e}`);
	} else if (n.startsWith(`./example/workflows/`)) {
		let e = n.slice(10);
		a(`./${e}`), a(`./src/${e}`);
	} else if (n.startsWith(`./src/workflows/`)) {
		let e = n.slice(6);
		a(`./${e}`), a(`./example/${e}`);
	}
	return Array.from(i, (e) => `step//${e}//${r}`);
}
function d(e) {
	if (l.has(e)) {
		for (let [t, n] of c.entries()) if (t.endsWith(`//${e}`)) return n;
	}
}
function f(e, t) {
	c.set(e, t), t.stepId = e;
}
function p(e) {
	let t = c.get(e);
	if (t) return t;
	for (let t of u(e)) {
		let e = c.get(t);
		if (e) return e;
	}
	let n = d(e);
	if (n) return n;
}
const m = {
	hook: [
		`hook`,
		`wait`,
		`step`,
		`attribute`
	],
	wait: [
		`hook`,
		`step`,
		`attribute`
	],
	step: [
		`wait`,
		`hook`,
		`step`,
		`attribute`
	],
	attribute: [
		`hook`,
		`wait`,
		`step`,
		`attribute`
	]
};
function h(e, t, n, r) {
	return n >= t || !m[e].includes(r.kind) ? !1 : e !== `step` && e !== `attribute` || !!r.armed;
}
function g(e, t, n, r) {
	let i = r.get(t);
	if (i !== void 0) return i;
	let a = _(e, t, n, r);
	return r.set(t, a), a;
}
function _(e, t, n, r) {
	if (!n.armed) return !1;
	for (let [i, a] of e) if (h(n.kind, t, i, a) && !g(e, i, a, r)) return !1;
	return !0;
}
function v(e) {
	return e === 0 && typeof setImmediate == `function` ? new Promise((e) => setImmediate(e)) : new Promise((t) => setTimeout(t, e));
}
async function y(e, t) {
	for (;;) {
		let n = e.mintCount ?? 0, r = e.pendingDeliveries;
		if (await v(await e.promiseQueue.then(() => !1, () => !0) ? 50 : 0), (e.mintCount ?? 0) !== n || r !== 0 || e.pendingDeliveries !== 0) continue;
		let i = !1;
		for (let [n, r] of e.pendingDeliveryBarriers ?? []) if (n < t && r.armed) {
			i = !0;
			break;
		}
		if (!i) return;
	}
}
async function b(e, t, n) {
	if (t === void 0 || !e.pendingDeliveryBarriers) return;
	let r = e.pendingDeliveryBarriers, i = [];
	for (let [e, a] of r) h(n, t, e, a) && i.push(a.released);
	i.length > 0 && await Promise.all(i), await y(e, t);
}
function x(t, r, i, a) {
	let o = !1, s = () => !o && (o = !0, a.deliveredAt !== null && t.advanceClock?.(a.deliveredAt), !0), c = t.pendingDeliveryBarriers;
	if (!c || r === void 0) return {
		markDelivered: () => {
			s();
		},
		arm: () => {}
	};
	let l = (a) => {
		if (c.has(r)) throw new O$1(`Delivery barrier already registered at event index ${r}`);
		let { promise: o, resolve: s } = n(), l = {
			kind: i,
			released: o,
			armed: a,
			retired: !1,
			retire: () => {
				l.retired || (l.retired = !0, c.get(r) === l && c.delete(r), s());
			}
		};
		return c.set(r, l), C(t), l;
	}, u = l(a.armed ?? !0);
	return {
		markDelivered: () => {
			s() && u.retire();
		},
		arm: () => {
			if (!o) {
				if (u.retired) u = l(!0);
				else {
					if (c.get(r) !== u) throw new O$1(`Delivery barrier lost ownership of event index ${r}`);
					u.armed = !0;
				}
			}
		}
	};
}
const S = /* @__PURE__ */ new WeakSet();
function C(e) {
	let t = e.pendingDeliveryBarriers;
	if (!t || S.has(e)) return;
	S.add(e);
	let n = () => {
		setTimeout(i, 0);
	}, r = () => {
		setTimeout(i, 50);
	}, i = () => {
		if (t.size === 0) S.delete(e);
		else if (!w(e)) e.promiseQueue.then(n, r);
		else {
			for (; t.size > 0 && w(e);) {
				let e, n;
				for (let [r, i] of t) (e === void 0 || r < e) && (e = r, n = i);
				n?.retire();
			}
			setTimeout(i, 0);
		}
	};
	setTimeout(i, 0);
}
function w(e) {
	return e.pendingDeliveries === 0 && !T(e);
}
function T(e) {
	let t = e.pendingDeliveryBarriers;
	if (!t || t.size === 0) return !1;
	let n = /* @__PURE__ */ new Map();
	for (let [e, r] of t) if (g(t, e, r, n)) return !0;
	return !1;
}
function E(e) {
	return e.pendingDeliveries === 0 && (!e.pendingDeliveryBarriers || e.pendingDeliveryBarriers.size === 0);
}
function D(e, t, n) {
	let r = () => {
		n?.() || (E(e) ? t() : e.promiseQueue.then(() => {
			setTimeout(r, 0);
		}));
	};
	setTimeout(r, 0);
}
function O(e) {
	let t = e.suspensionGeneration;
	if (t !== void 0 && e.suspensionPollGeneration === t) return;
	e.suspensionPollGeneration = t;
	let n = () => {
		e.suspensionPollGeneration === t && (e.suspensionPollGeneration = void 0);
	};
	D(e, () => {
		if (n(), t !== e.suspensionGeneration) return;
		let r = new i(e.invocationsQueue, e.globalThis);
		if (e.hookPayloadAwaiters) {
			let t = /* @__PURE__ */ new Set();
			for (let [n, r] of e.hookPayloadAwaiters) r() && t.add(n);
			r.observedHookIds = t;
		}
		e.onWorkflowError(r);
	}, () => t !== e.suspensionGeneration && (n(), !0));
}
export { E, O, a, b, f, i, n, p, r, t, x };
