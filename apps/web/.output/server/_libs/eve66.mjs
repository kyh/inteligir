import { p, r, t } from "./eve25.mjs";
import { $a, $i as $i$1, $l, $n as $n$1, $r as $r$1, Ad, Br as Br$1, Cn, Di as Di$1, Dn$1 as Dn, Ed, Ei as Ei$1, En$1 as En, Fe, Fr as Fr$1, Hr as Hr$1, Ir as Ir$1, Ji as Ji$1, Jn, Jr as Jr$1, Kn, Lr as Lr$1, Nn, Od, Oi as Oi$1, On$1 as On, Pa as Pa$1, Pd, Pr as Pr$1, Qi as Qi$1, Qn as Qn$1, Qr as Qr$1, Rr as Rr$1, Se, Si as Si$1, St, Ti as Ti$1, Ur as Ur$1, Vr as Vr$1, Wl, Wr as Wr$1, X, Xa, Xn, Xr as Xr$1, Ya, Yn, Yr as Yr$1, Z, Zn as Zn$1, Zr as Zr$1, _e, _r as _r$1, ar as ar$1, bn, bt, cr as cr$1, dr as dr$1, dt, e, ea as ea$1, ei as ei$1, er as er$1, eu, fr as fr$1, g, gn, gr as gr$1, hr as hr$1, hu, il, ir as ir$1, ja as ja$1, ka as ka$1, kd, lr as lr$1, ma as ma$1, mr as mr$1, nl, nr as nr$1, pa as pa$1, pr as pr$1, pu, qn, qr as qr$1, rl, rr as rr$1, td, tl, tr as tr$1, ur as ur$1, vn, vr as vr$1, w, wi as wi$1, xt, yn, yr as yr$1, zr as zr$1 } from "./eve58.mjs";
import { $i as $i$2, Ai as Ai$1, Bi as Bi$1, Ci as Ci$1, Di as Di$2, Ei as Ei$2, Fi as Fi$1, Ft, Gi as Gi$2, Gi$1, Hi as Hi$1, Ii as Ii$1, Jt, Ki as Ki$1, Li as Li$1, Mi as Mi$1, Mt, Nt, Pi as Pi$1, Ri as Ri$1, Ti as Ti$2, Tr as Tr$1, Vi as Vi$1, Wt, Xt, Yi as Yi$1, Zt, a, aa as aa$1, ai as ai$1, bi as bi$1, ca as ca$1, di as di$1, dn, ea as ea$2, fi as fi$1, gr as gr$2, jt, la as la$1, ln, mn, na as na$1, on, on$1, pi as pi$1, pn, qi as qi$1, ra as ra$1, sa as sa$1, sn$1 as sn, ui as ui$1, vi as vi$1, wi as wi$2, xi as xi$1, xr as xr$1, yi as yi$1, zt } from "./eve65.mjs";
import { Bn, Cn as Cn$1, Ct, Dt, Et, Fn, Ft as Ft$1, K, L, Ln, Nn as Nn$1, Nt as Nt$1, On as On$1, Ot, Vn, Xt as Xt$1, _n, bn as bn$1, jn, jt as jt$1, kn, kt, mn as mn$1, vn as vn$1, vt, wn, yn as yn$1 } from "./eve60.mjs";
import { A, F, G, H, L as L$1, O, P, R, V, W, fe, ie, ne, p as p$1, re, se, x } from "./eve24.mjs";
import { types } from "node:util";
import Q from "node:assert/strict";
async function Zn(e) {
	if (e.length === 0) return;
	let t = (await Promise.allSettled(e)).find((e) => e.status === `rejected`);
	if (t) throw t.reason;
}
async function Qn(e, t) {
	if (e.length === 0) return;
	let n = [], r = 0;
	if (await Promise.all(Array.from({ length: Math.max(1, Math.min(t, e.length)) }, async () => {
		for (; r < e.length;) {
			let t = r++;
			try {
				await e[t]();
			} catch (e) {
				n.push({
					index: t,
					reason: e
				});
			}
		}
	})), n.length > 0) throw n.reduce((e, t) => t.index < e.index ? t : e).reason;
}
function $n(e, t) {
	if (t.hasMore === !0) return { type: `reload` };
	let n = t.event;
	if (!n) return { type: `reload` };
	let r = [...(t.events ?? []).filter((e) => e.eventId !== n.eventId), n];
	return {
		type: `merged`,
		added: Array.isArray(e) ? _n(e, r) : e.merge(r)
	};
}
const er = 1e4;
const tr = /* @__PURE__ */ new WeakMap();
function nr(e) {
	let t = tr.get(e);
	return t || (t = /* @__PURE__ */ new Map(), tr.set(e, t)), t;
}
function rr(e, t, n) {
	let r = nr(e);
	if (r.delete(t), r.set(t, n), r.size > er) {
		let e = r.keys().next().value;
		e !== void 0 && r.delete(e);
	}
}
function ir(e, t) {
	rr(e, t, {
		slot: 0,
		terminal: !0
	});
}
function ar(e, t) {
	return nr(e).get(t)?.terminal === !0;
}
function or(e, t) {
	return nr(e).has(t);
}
function sr(e, t) {
	nr(e).delete(t);
}
function cr(e) {
	let t = nr(e.world).get(e.runId);
	return t?.terminal ? !0 : !t || e.tailSlot === void 0 || e.tailSlot !== t.slot ? !1 : t.nextTimerAtMs === void 0 || t.nextTimerAtMs > e.nowMs;
}
const lr = /* @__PURE__ */ new WeakMap();
const ur = (e, t) => `${e}\u0000${t}`;
function dr(e, t, n) {
	let r = lr.get(e);
	r || (r = /* @__PURE__ */ new Set(), lr.set(e, r));
	let i = ur(t, n);
	if (r.delete(i), r.add(i), r.size > er) {
		let e = r.values().next().value;
		e !== void 0 && r.delete(e);
	}
}
function fr(e, t, n) {
	return n.resumeAtMs === void 0 ? lr.get(e)?.has(ur(t, n.correlationId)) ?? !1 : !1;
}
function pr(e, t, n) {
	let r = nr(e).get(t);
	return r !== void 0 && n > r.slot;
}
function mr(e) {
	if (e.eventType === `step_created`) return {
		stepName: e.eventData.stepName,
		inline: e.eventData.inline === !0,
		creatorMessageId: e.eventData.creatorMessageId
	};
	if (e.eventType === `step_started` && e.eventData?.inline === !0 && e.eventData.stepName !== void 0) return {
		stepName: e.eventData.stepName,
		inline: !0
	};
}
function hr(e) {
	let t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Set();
	for (let r of e) {
		let e = r.correlationId;
		if (!e) continue;
		if (!t.has(e)) {
			let n = mr(r);
			n && t.set(e, {
				correlationId: e,
				stepName: n.stepName,
				createdEventId: r.eventId,
				...r.eventType === `step_created` ? { createdAt: new Date(r.createdAt) } : {},
				inline: n.inline,
				starts: 0,
				terminal: !1,
				lastIsRetrying: !1,
				runnableInline: !1
			});
		}
		if (r.eventType === `step_created`) continue;
		let i = t.get(e);
		if (i && !i.terminal) switch (r.eventType) {
			case `step_started`:
				i.starts++, i.firstStartedAt ??= new Date(r.createdAt), i.lastStartedAt = new Date(r.createdAt), i.lastIsRetrying = !1;
				break;
			case `step_retrying`:
				i.lastIsRetrying = !0, n.add(e);
				break;
			case `step_completed`:
			case `step_failed`: i.terminal = !0;
		}
	}
	let r = [...t.values()];
	for (let e of r) e.runnableInline = e.inline && !e.terminal && !n.has(e.correlationId);
	return r;
}
function gr(e, t) {
	let n = /* @__PURE__ */ new Set(), r = /* @__PURE__ */ new Set();
	for (let i of e) if (i.correlationId) {
		if (i.eventType === `hook_created`) {
			let e = i.eventData?.token;
			(t === void 0 || typeof e != `string` || !e.startsWith(`wkf_child_run_completion:`) || t.has(i.correlationId)) && n.add(i.correlationId);
		} else i.eventType === `hook_disposed` ? n.delete(i.correlationId) : i.eventType === `step_retrying` && r.add(i.correlationId);
	}
	return hr(e).some((e) => !e.terminal && (!e.inline || r.has(e.correlationId))) ? `step` : n.size > 0 ? `hook` : void 0;
}
function _r(e) {
	let t = /* @__PURE__ */ new Set();
	for (let n of e) n.correlationId && (n.eventType === `wait_completed` || n.eventType === `rate_acquired` || n.eventType === `rate_failed`) && t.add(n.correlationId);
	let n = /* @__PURE__ */ new Set(), r = [];
	for (let i of e) {
		if (!i.correlationId) continue;
		let e, a;
		if (i.eventType === `wait_created`) e = `wait`, a = new Date(i.eventData.resumeAt);
		else if (i.eventType === `rate_created` && i.eventData.acquireAt !== void 0) e = `rate`, a = new Date(i.eventData.acquireAt);
		else continue;
		if (t.has(i.correlationId)) continue;
		let o = {
			kind: e,
			correlationId: i.correlationId,
			resumeAt: a,
			resumeAtMs: a.getTime(),
			event: i
		};
		if (n.has(i.correlationId)) {
			if (e === `rate`) {
				let e = r.findIndex((e) => e.correlationId === i.correlationId);
				r[e] = o;
			}
		} else n.add(i.correlationId), r.push(o);
	}
	return r;
}
function vr(e, t, n) {
	return _r(e).filter((e) => e.resumeAtMs <= t || e.kind === `wait` && n?.has(e.correlationId));
}
function yr(e) {
	let t;
	for (let n of _r(e)) (t === void 0 || n.resumeAtMs < t) && (t = n.resumeAtMs);
	return t === void 0 ? {} : { nextTimerAtMs: t };
}
function br(e) {
	if (e.stepAttempt !== void 0 && e.stepAttempt > 1) return {};
	let t = e.stepCreatedAt?.getTime();
	return t !== void 0 && Number.isFinite(t) ? { stepCreatedAt: t } : {};
}
const xr = 828e5;
function Sr(e) {
	let { events: t, deliveryCount: n, nowMs: r, exclude: i } = e, a = e.recovery === !0, o = {
		resend: [],
		tooOld: []
	};
	if (!a && n === 1) return o;
	let s = /* @__PURE__ */ new Map();
	for (let e of t) {
		let t = e.correlationId;
		if (t) {
			if (!s.has(t)) {
				let n = mr(e);
				n && s.set(t, {
					inline: n.inline,
					createdAtMs: $(e),
					started: !1,
					terminal: !1,
					retried: !1,
					lastIsRetrying: !1
				});
			}
			switch (e.eventType) {
				case `step_started`: {
					let e = s.get(t);
					e && (e.started = !0, e.lastIsRetrying = !1, e.retryCreator = void 0);
					break;
				}
				case `step_retrying`: {
					let n = s.get(t);
					n && (n.retried = !0, n.lastIsRetrying = !0, n.retryCreator = Dr(e), n.retriedAtMs = $(e));
					break;
				}
				case `step_completed`:
				case `step_failed`: {
					let e = s.get(t);
					e && (e.terminal = !0);
					break;
				}
			}
		}
	}
	for (let [e, t] of s) {
		if (t.terminal || i?.has(e)) continue;
		if (a) {
			(!t.inline || t.retried) && o.resend.push(e);
			continue;
		}
		let n;
		t.inline ? t.lastIsRetrying && t.retryCreator !== void 0 && (n = t.retriedAtMs) : t.started || (n = t.createdAtMs), n !== void 0 && (r - n < xr ? o.resend.push(e) : o.tooOld.push(e));
	}
	return o;
}
function Cr(e) {
	return e.recovery === !0 || e.deliveryCount !== 1;
}
const wr = /* @__PURE__ */ new Map();
function Tr(e) {
	let t = () => ({
		sent: /* @__PURE__ */ new Set(),
		tooOld: /* @__PURE__ */ new Set(),
		swept: !1
	});
	if (e.invocationStartedAt === void 0) return t();
	let n = `${e.runId}|${e.messageId}|${e.invocationStartedAt}`, r = wr.get(n);
	if (!r && (r = t(), wr.set(n, r), wr.size > 1e3)) {
		let e = wr.keys().next().value;
		e !== void 0 && wr.delete(e);
	}
	return r;
}
function $(e) {
	let t = +new Date(e.createdAt);
	return Number.isFinite(t) ? t : -1 / 0;
}
function Er(e, t) {
	return e.eventType !== `step_retrying` || t === void 0 ? e : {
		...e,
		eventData: {
			...e.eventData,
			creatorMessageId: t
		}
	};
}
function Dr(e) {
	let t = e.eventData?.creatorMessageId;
	return typeof t == `string` ? t : void 0;
}
function Or(e) {
	let { events: t, messageId: n, completedWaits: r, timerFor: i, redelivery: a } = e, o = /* @__PURE__ */ new Set([n]), s = (e) => Mr(t.find((t) => (t.eventType === `wait_created` || t.eventType === `rate_created`) && t.correlationId === e));
	for (let e of r) {
		let t = s(e);
		t !== void 0 && o.add(t);
	}
	if (a && i !== void 0) {
		let e = s(i);
		e !== void 0 && o.add(e);
	}
	return o;
}
function kr(e) {
	let { wait: t, correlationId: n, timerFor: r, ownedChains: i } = e;
	if (r === n || t === void 0 || t.eventType === `rate_created`) return !0;
	let a = Mr(t);
	return a !== void 0 && i.has(a);
}
function Ar(e) {
	let { openWaits: t } = e, n = new Set(e.completing), r = /* @__PURE__ */ new Map();
	for (let e of n) {
		let i = Mr(t.find((t) => t.correlationId === e)?.event);
		if (i === void 0 || r.has(i)) continue;
		let a;
		for (let e of t) n.has(e.correlationId) || Mr(e.event) === i && (!a || e.resumeAtMs < a.resumeAtMs) && (a = e);
		a && r.set(i, a);
	}
	return [...r.values()];
}
function jr(e, t, n) {
	let r = /* @__PURE__ */ new Map(), i = [];
	for (let a of e) {
		a.correlationId === n && i.push(a);
		let e = a.event?.eventType === `rate_created` ? `rate:${a.correlationId}` : Mr(a.event) ?? t, o = r.get(e);
		(!o || a.resumeAtMs < o.resumeAtMs) && r.set(e, a);
	}
	for (let e of r.values()) i.includes(e) || i.push(e);
	return i;
}
function Mr(e) {
	if (e?.eventType === `wait_created` || e?.eventType === `rate_created`) return e.eventData.creatorMessageId;
}
const Nr = 6e4;
function Pr(e = process.env) {
	let t = e.WORKFLOW_INLINE_STEP_DEADLINE_MARGIN_MS;
	if (t === void 0 || t === ``) return Nr;
	let n = Number(t);
	return Number.isFinite(n) && n >= 0 ? n : Nr;
}
function Fr(e) {
	return e.deadlineMs === void 0 || e.nowMs < e.deadlineMs - e.marginMs;
}
const Ir = /* @__PURE__ */ new Map();
function Lr(e) {
	let t = (Ir.get(e) ?? 0) + 1;
	if (Ir.delete(e), Ir.set(e, t), Ir.size > 1e3) {
		let e = Ir.keys().next().value;
		e !== void 0 && Ir.delete(e);
	}
	return t;
}
function Rr(e) {
	Ir.delete(e);
}
function zr(e) {
	return e < 3 ? !1 : e === 3 || !(e & e - 1);
}
async function Br(e) {
	let { suspension: t, run: n, encryptionKey: r, compression: i } = e, a = n.runId, o = t.items.filter((e) => e.type === `step` && !e.hasCreatedEvent), s = t.items.filter((e) => e.type === `wait` && !e.hasCreatedEvent), c = 0, l = [], u = await Promise.all(o.map(async (e) => {
		let n = { executions: [] };
		try {
			return {
				item: e,
				input: await Ed({
					args: e.args,
					closureVars: e.closureVars,
					thisVal: e.thisVal
				}, a, r, t.globalThis, !1, i, n)
			};
		} catch (t) {
			if (!se.is(t)) throw t;
			return {
				item: e,
				error: t
			};
		} finally {
			c += n.totalExecutions ?? n.executions.length, l.push(...n.executions.slice(0, 5 - l.length).map((t) => ({
				source: `step_input`,
				correlationId: e.correlationId,
				...t
			})));
		}
	})), d = [], f = [], p = e.inlineSlots;
	for (let t of u) {
		if (`error` in t) continue;
		let r = p > 0;
		r && p--, f.push({
			correlationId: t.item.correlationId,
			stepName: t.item.stepName,
			inline: r,
			input: t.input
		}), r ? d.push({
			eventType: `step_started`,
			specVersion: 9,
			correlationId: t.item.correlationId,
			eventData: {
				stepName: t.item.stepName,
				workflowName: n.workflowName,
				input: t.input,
				inline: !0,
				attempt: 1
			}
		}) : d.push({
			eventType: `step_created`,
			specVersion: 9,
			correlationId: t.item.correlationId,
			eventData: {
				stepName: t.item.stepName,
				workflowName: n.workflowName,
				input: t.input,
				inline: !1,
				creatorMessageId: e.creatorMessageId
			}
		});
	}
	for (let t of s) d.push({
		eventType: `wait_created`,
		specVersion: 9,
		correlationId: t.correlationId,
		eventData: {
			resumeAt: t.resumeAt,
			creatorMessageId: e.creatorMessageId
		}
	});
	return {
		steps: f,
		waitCount: s.length,
		failedCount: u.length - f.length,
		serializationBlockerCount: c,
		serializationBlockers: l,
		events: d,
		commit: () => Ur(e, u, d, f, {
			serializationBlockerCount: c,
			serializationBlockers: l
		}),
		commitInChunks: (t) => Vr(e, d, f, {
			serializationBlockerCount: c,
			serializationBlockers: l
		}, t)
	};
}
function Vr(e, t, n, r, i) {
	let a = Date.now(), o = (e, t) => ({
		...Hr(t, e, a, Date.now()),
		failedStepCorrelationIds: /* @__PURE__ */ new Set(),
		...r
	}), s, c = new Promise((e) => {
		s = e;
	}), l, u = new Promise((e) => {
		l = e;
	}), d = Wr(e, t, (e) => s(o(e, n)), l, i && ((e) => i(o(e, n)))).then(async (e) => {
		s(o(e, n));
		let t = new Set((await c).createdSteps.map((e) => e.correlationId));
		return o(e, n.filter((e) => !t.has(e.correlationId)));
	}), f = Promise.race([c, d.then(() => c)]);
	return f.catch(() => {}), d.catch(() => {}), d.then(l, l), {
		first: f,
		rest: d,
		queued: u
	};
}
function Hr(e, t, n, r) {
	let i = /* @__PURE__ */ new Map(), a = [];
	for (let e of t.committed) (e.eventType === `step_created` || e.eventType === `step_started`) && e.correlationId ? i.set(e.correlationId, e) : e.eventType === `wait_created` && a.push(e);
	return {
		createdSteps: e.flatMap((e) => {
			let a = i.get(e.correlationId);
			if (!a) {
				let n = t.refusedStarts.get(e.correlationId);
				return n ? [{
					...e,
					startRefusal: n
				}] : [];
			}
			return [{
				...e,
				event: a,
				...a.eventType === `step_started` ? { started: {
					event: a,
					postSentAtMs: n,
					completedAtMs: r
				} } : {}
			}];
		}),
		createdWaits: a
	};
}
async function Ur(e, t, n, r, i) {
	let a = /* @__PURE__ */ new Set(), o = Date.now(), s = await Wr(e, n), c = Date.now();
	for (let n of t) `error` in n && (await Gr(e, n.item, n.error), a.add(n.item.correlationId));
	return {
		...Hr(r, s, o, c),
		failedStepCorrelationIds: a,
		serializationBlockerCount: i.serializationBlockerCount,
		serializationBlockers: i.serializationBlockers
	};
}
async function Wr(e, t, n, r, i) {
	let a = /* @__PURE__ */ new Map();
	if (t.length === 0) return {
		committed: [],
		refusedStarts: a
	};
	let { writer: o } = e;
	if (t.length > 1 && o.supportsBatch) {
		let s = [], c = t.filter((e) => e.eventType === `step_started`).length, l = Kr(t);
		for (let [t, u] of l.entries()) {
			let d = u.map((e) => e.eventType === `step_started` ? {
				event: e,
				computeInstanceId: on()
			} : { event: e }), f = e.eventCount(), p = o.createBatch(d, {
				...e.requestId ? { requestId: e.requestId } : {},
				...f === void 0 ? {} : { eventCount: f }
			});
			t === l.length - 1 && r?.();
			let m = await p, { results: h } = m, g = n === void 0, _ = s.length, v = !0;
			for (let t of h) t.error === void 0 && (e.onCommitted?.({
				event: t.event,
				...v ? {
					events: m.events,
					hasMore: m.hasMore
				} : {}
			}), v = !1);
			h.forEach((t, n) => {
				if (t.error === void 0) {
					s.push(t.event);
					return;
				}
				Xa.warn(`Suspension batch item was not committed`, {
					workflowRunId: e.run.runId,
					eventType: u[n]?.eventType,
					correlationId: u[n]?.correlationId,
					status: t.status,
					error: t.error
				});
				let r = `Suspension batch item failed with ${t.status}: ${t.message}`, i = u[n];
				if (i?.eventType === `step_started` && i.correlationId && (t.status === 429 || t.status === 410)) a.set(i.correlationId, t.status === 429 ? new H(r) : new R(r));
				else {
					if (t.status === 429) throw new H(r);
					if (t.status >= 500) throw new x(r, { status: t.status });
				}
			}), c -= u.filter((e) => e.eventType === `step_started`).length, g ? i?.({
				committed: s.slice(_),
				refusedStarts: /* @__PURE__ */ new Map()
			}) : n && c === 0 && (n({
				committed: [...s],
				refusedStarts: new Map(a)
			}), n = void 0);
		}
		return {
			committed: s,
			refusedStarts: a
		};
	}
	let s = [];
	for (let n of t) {
		let t = e.eventCount(), r;
		try {
			r = await o.create(n, {
				...n.eventType === `step_started` ? { computeInstanceId: on() } : {},
				...e.requestId ? { requestId: e.requestId } : {},
				...t === void 0 ? {} : { eventCount: t }
			});
		} catch (e) {
			if (n.eventType === `step_started` && n.correlationId && (H.is(e) || R.is(e))) {
				a.set(n.correlationId, e);
				continue;
			}
			throw e;
		}
		e.onCommitted?.(r), r.event && s.push(r.event);
	}
	return {
		committed: s,
		refusedStarts: a
	};
}
async function Gr(e, t, n) {
	let { run: r, writer: i, encryptionKey: a, compression: o, suspension: s } = e;
	Xa.warn(`Step arguments failed to serialize; failing the step so the workflow can observe the error`, {
		workflowRunId: r.runId,
		correlationId: t.correlationId,
		stepName: t.stepName,
		error: n.message
	});
	let c = await Ed(na$1(), r.runId, a, s.globalThis, !1, o);
	await i.create({
		eventType: `step_created`,
		specVersion: 9,
		correlationId: t.correlationId,
		eventData: {
			stepName: t.stepName,
			workflowName: r.workflowName,
			input: c,
			inline: !0,
			creatorMessageId: e.creatorMessageId
		}
	}), await i.create({
		eventType: `step_failed`,
		specVersion: 9,
		correlationId: t.correlationId,
		eventData: {
			stepName: t.stepName,
			attempt: 1,
			error: await Ad(n, r.runId, a, [], s.globalThis, o)
		}
	});
}
function Kr(e) {
	let t = [], n = [], r = 0;
	for (let i of e) {
		let e = qr(i);
		n.length > 0 && (n.length + 1 > 64 || r + e > 524288) && (t.push(n), n = [], r = 0), n.push(i), r += e;
	}
	return n.length > 0 && t.push(n), t;
}
function qr(e) {
	let t = 1024, n = e.eventData;
	if (n) for (let e of Object.values(n)) ArrayBuffer.isView(e) && (t += e.byteLength);
	return t;
}
var Jr = class extends Error {
	cause;
	constructor(e) {
		super(`This orchestrator invocation was superseded by another invocation of the same run`), this.cause = e, this.name = `OrchestratorSupersededError`;
	}
	static is(e) {
		return e instanceof Error && e.name === `OrchestratorSupersededError`;
	}
};
const Yr = /* @__PURE__ */ new Set([
	`EntityConflictError`,
	`RunExpiredError`,
	`HookNotFoundError`,
	`TooEarlyError`,
	`ThrottleError`,
	`WorkflowRunNotFoundError`,
	`AttributeValidationError`
]);
function Xr(e) {
	if (typeof e != `object` || !e) return !1;
	let t = e.name;
	if (t === `EntityConflictError` || t === `HookConflictError` || t === `TooEarlyError`) return !0;
	let n = e.status;
	return n === 409 || n === 425;
}
function Zr(e) {
	if (typeof e != `object` || !e) return !1;
	let t = e.name;
	if (typeof t == `string` && Yr.has(t)) return !0;
	let n = e.status;
	return typeof n == `number` && n >= 400 && n < 500;
}
function Qr() {
	return {
		errors: 0,
		resends: 0,
		recovered: 0,
		drains: 0,
		drainMs: 0
	};
}
function $r(e) {
	return {
		"workflow.world_errors": e.errors,
		"workflow.world_errors.write_resends": e.resends,
		"workflow.world_errors.writes_recovered": e.recovered,
		"workflow.world_errors.drains": e.drains,
		"workflow.world_errors.drain_ms": e.drainMs
	};
}
function ei(e, t) {
	if (t.snapshot) return t.snapshot;
	if (t.events.length === 0) return ti;
	throw new x(`The World returned no in-band fence snapshot (\`snapshot: { seq, seqInBand }\`) with the event log of run "${e}". A World that drives spec 9 runs must return it on their logs; see \`WorldCapabilities.inBandFence\`.`, { code: p$1.WORLD_CONTRACT_ERROR });
}
const ti = Object.freeze({
	seq: 0,
	seqInBand: 1
});
var ni = class {
	world;
	runId;
	options;
	expected;
	knownMaxSlot = 0;
	loadedSlot;
	completeThrough = 0;
	stoppedBy;
	stopped = !1;
	decisionsStop;
	openGroup;
	tail = Promise.resolve();
	onAccepted;
	commitListeners = /* @__PURE__ */ new Set();
	addCommitListener(e) {
		return this.commitListeners.add(e), () => {
			this.commitListeners.delete(e);
		};
	}
	constructor(e, t, n = {}) {
		this.world = e, this.runId = t, this.options = n, $a(e), this.worldErrorStats = n.stats ?? Qr();
	}
	worldErrorStats;
	worldErrorSeen = !1;
	queuedOperations = 0;
	get drainDue() {
		return this.worldErrorSeen;
	}
	get hasQueuedWork() {
		return this.queuedOperations > 0;
	}
	noteWorldError(e) {
		this.worldErrorStats.errors++, this.worldErrorSeen = !0;
	}
	noteFailedAttempt(e) {
		Xr(e) || this.noteWorldError(e);
	}
	async drain(e) {
		let t = Date.now();
		this.worldErrorStats.drains++;
		do
			this.worldErrorSeen = !1, await e?.(), await this.idle();
		while (this.worldErrorSeen || this.queuedOperations > 0);
		this.worldErrorStats.drainMs += Date.now() - t;
	}
	afterFailedSend(e, t) {
		this.noteFailedAttempt(e);
		let n = Date.now(), r = this.resendDelayMs(e, 1, n);
		if (r === void 0) throw e;
		return this.resend(t, e, r, n);
	}
	async resend(e, t, n, r) {
		let i = t, a = n;
		for (let t = 1; a !== void 0 && (this.worldErrorStats.resends++, Xa.warn(`In-band write failed; sending it again`, {
			workflowRunId: this.runId,
			attempt: t,
			delayMs: a,
			errorName: i instanceof Error ? i.name : void 0,
			errorMessage: i instanceof Error ? i.message : String(i),
			status: i.status
		}), await new Promise((e) => setTimeout(e, a)), !this.stopped && this.mayResendAt(Date.now(), r)); t++) try {
			let n = await e();
			return this.worldErrorStats.recovered++, Xa.info(`In-band write committed after sending it again`, {
				workflowRunId: this.runId,
				attempts: t + 1,
				failingMs: Date.now() - r
			}), n;
		} catch (e) {
			this.noteFailedAttempt(e), i = e, a = this.resendDelayMs(e, t + 1, r);
		}
		throw i;
	}
	resendDelayMs(e, t, n) {
		if (!this.options.resend || this.stopped || Zr(e) || !xt(e)) return;
		let r = Math.min(250 * 2 ** (t - 1), 4e3), i = e.retryAfter, a = typeof i == `number` && i > 0 ? Math.max(r, i * 1e3) : r;
		return this.mayResendAt(Date.now() + a, n) ? a : void 0;
	}
	mayResendAt(e, t) {
		let n = this.options.resend;
		return !n || e > t + n.windowMs ? !1 : n.deadlineMs === void 0 || e < n.deadlineMs;
	}
	accepted(e) {
		if (e) {
			this.onAccepted?.(e);
			for (let e of this.commitListeners) e();
		}
	}
	adoptSnapshot(e) {
		this.stopped || (this.expected = e.seqInBand, this.loadedSlot = e.seq, this.completeThrough = e.seq, this.knownMaxSlot = Math.max(this.knownMaxSlot, e.seq));
	}
	get hasSnapshot() {
		return this.expected !== void 0;
	}
	get isStopped() {
		return this.stopped;
	}
	stopDecisions(e, t) {
		this.stopped || this.decisionsStop || (this.decisionsStop = {
			error: e,
			mayStillWrite: t
		});
	}
	assertMayWrite(e) {
		if (this.stopped && this.assertActive(), this.decisionsStop && !this.decisionsStop.mayStillWrite(e)) throw this.decisionsStop.error;
	}
	get isSuperseded() {
		return this.stopped && fe.is(this.stoppedBy);
	}
	get supportsBatch() {
		return typeof this.world.events.createBatch == `function`;
	}
	get expectedSeqInBand() {
		return this.expected;
	}
	assertActive() {
		if (this.stopped) throw fe.is(this.stoppedBy) ? new Jr(this.stoppedBy) : this.stoppedBy;
		if (this.decisionsStop) throw this.decisionsStop.error;
	}
	create(e, t) {
		return this.batchesRateWrite(e) ? this.writeRate(e, t ?? {}, 0) : this.write(e, t, !1);
	}
	batchesRateWrite(e) {
		return (e.eventType === `rate_created` || e.eventType === `rate_acquired`) && this.world.capabilities?.rateEventsInBatch === !0 && this.supportsBatch;
	}
	writeRate(e, t, n) {
		return new Promise((r, i) => {
			let a = {
				kind: `single`,
				events: [{
					event: e,
					...t.occurredAt === void 0 ? {} : { occurredAt: new Date(t.occurredAt) },
					...t.computeInstanceId === void 0 ? {} : { computeInstanceId: t.computeInstanceId }
				}],
				params: t,
				verify: () => {},
				own: !0,
				resends: n,
				resolve: r,
				reject: i
			};
			this.pendingPositions += 1;
			let o = this.openGroup;
			if (o && ri(o) + 1 <= 16 && ii(o) + qr(e) <= 524288) {
				o.push(a);
				return;
			}
			let s = [a];
			this.serialize(0, () => this.sendGroup(s)).catch(() => {}), this.openGroup = s;
		});
	}
	createRequired(e, t, n) {
		return this.write(e, t, !0, n);
	}
	predictNextSlot() {
		return this.knownMaxSlot + this.pendingPositions - (this.sending?.covered ?? 0) + 1;
	}
	observeSlot(e) {
		e > this.knownMaxSlot && (this.knownMaxSlot = e);
	}
	observeEvent(e) {
		let t = X(e.eventId);
		if (t === null || t <= this.knownMaxSlot) return;
		this.knownMaxSlot = t;
		let n = this.sending;
		if (!n || n.covered >= n.positions) return;
		let r = n.unechoed.findIndex((t) => t.eventType === e.eventType && t.correlationId === e.correlationId);
		r !== -1 && (n.unechoed.splice(r, 1), n.covered++);
	}
	sending;
	beginSend(e) {
		this.sending = {
			positions: e.length,
			covered: 0,
			unechoed: e.map((e) => ({
				eventType: e.eventType,
				correlationId: e.correlationId
			}))
		};
	}
	answerSend() {
		let e = this.sending;
		e && (e.covered = e.positions, e.unechoed = []);
	}
	halt(e) {
		this.stopped || (this.stopped = !0, this.stoppedBy = e);
	}
	get stopCause() {
		return this.stoppedBy;
	}
	exclusive(e) {
		return this.serialize(0, e);
	}
	idle() {
		return this.tail.then(() => {});
	}
	write(e, t, n, r) {
		return this.serialize(1, () => this.sendSingle(e, t, n, r));
	}
	async sendSingle(e, t, n, r) {
		{
			this.assertMayWrite([e]);
			let i = this.knownMaxSlot, a;
			try {
				let n = this.sendPosition(t?.eventCount), r = this.fenceParams();
				this.beginSend([e]);
				let o = {
					...t,
					...n,
					...r
				}, s = () => this.world.events.create(this.runId, e, o), c;
				try {
					c = await s();
				} catch (e) {
					c = await this.afterFailedSend(e, s);
				}
				this.noteComplete(n, c, [c.event]);
				let l = this.allocatedBy([c.event], i);
				this.answerSend();
				let u = c.allocated ?? l;
				this.advance(u), a = c.event ? {
					...c,
					event: oi(c.event, e, u > 0)
				} : c;
			} catch (e) {
				throw this.answerSend(), this.stop(e, n);
			}
			if (this.accepted(a.event), r) try {
				r(a);
			} catch (e) {
				throw this.stop(e, !0);
			}
			return a;
		}
	}
	createBatch(e, t) {
		return this.writeBatch(e, t, !1);
	}
	createBatchRequired(e, t, n) {
		return this.writeBatch(e, t, !0, n);
	}
	createAhead(e, t, n) {
		return this.supportsBatch ? this.enqueueAhead({
			kind: `single`,
			events: [{
				event: e,
				...t.occurredAt === void 0 ? {} : { occurredAt: new Date(t.occurredAt) },
				...t.computeInstanceId === void 0 ? {} : { computeInstanceId: t.computeInstanceId }
			}],
			params: t,
			verify: n
		}) : this.createRequired(e, t, n);
	}
	createBatchAhead(e, t, n) {
		return this.supportsBatch ? this.enqueueAhead({
			kind: `batch`,
			events: e,
			params: t,
			verify: n
		}) : this.createBatchRequired(e, t, n);
	}
	enqueueAhead(e) {
		return new Promise((t, n) => {
			let r = {
				...e,
				resolve: t,
				reject: n
			};
			if (this.pendingPositions += r.events.length, this.openGroup && this.openGroup.at(-1)?.own !== !0 && ri(this.openGroup) + r.events.length <= 16 && ii(this.openGroup) + ii([r]) <= 524288) {
				this.openGroup.push(r);
				return;
			}
			let i = [r];
			this.serialize(0, () => this.sendGroup(i)).catch(() => {}), this.openGroup = i;
		});
	}
	async sendGroup(e) {
		this.openGroup === e && (this.openGroup = void 0);
		let t = e.reduce((e, t) => e + t.events.length, 0);
		try {
			let t = [];
			for (let n of e) try {
				this.assertMayWrite(n.events.map(({ event: e }) => e)), t.push(n);
			} catch (e) {
				n.reject(e);
			}
			if (t.length === 0) return;
			let n = t[0];
			if (t.length === 1 && n.kind === `single`) {
				try {
					n.resolve(await this.sendSingle(n.events[0].event, n.params, n.own !== !0, n.verify));
				} catch (e) {
					n.reject(e);
				}
				return;
			}
			if (t.length === 1 && n.events.length === 1) {
				await this.sendBatchOfOne(n);
				return;
			}
			let r = t.flatMap((e) => e.events), i = t.some((e) => e.params.resolveData === `all`) ? `all` : void 0, a = this.knownMaxSlot, o = this.sendPosition(n.params.eventCount), s;
			this.beginSend(r.map(({ event: e }) => e));
			try {
				let e = {
					...o,
					...n.params.requestId === void 0 ? {} : { requestId: n.params.requestId },
					...i === void 0 ? {} : { resolveData: i },
					...this.fenceParams()
				}, t = () => this.world.events.createBatch.call(this.world.events, this.runId, r, e);
				try {
					s = await t();
				} catch (e) {
					s = await this.afterFailedSend(e, t);
				}
			} catch (e) {
				this.answerSend();
				let n = this.stop(e, !0);
				for (let e of t) e.reject(n);
				return;
			}
			this.noteComplete(o, s, s.results.map((e) => e.error === void 0 ? e.event : void 0));
			let c = s.results.map((e) => e.error === void 0 && ai(e.event.eventId, a)), l = s.results.filter((e, t) => e.error === void 0 && !c[t]).length;
			for (let e of s.results) e.error === void 0 && this.noteSlot(e.event.eventId);
			this.answerSend(), this.advance(s.allocated ?? r.length - l);
			let u = 0, d, f = !0;
			for (let e of t) {
				let t = e.events.length, n = s.results.slice(u, u + t).map((e, t) => {
					let n = r[u + t]?.event;
					return e.error === void 0 && n ? {
						...e,
						event: oi(e.event, n, c[u + t] === !0)
					} : e;
				});
				u += t;
				for (let e of n) e.error === void 0 && this.accepted(e.event);
				if (d !== void 0) {
					e.reject(d);
					continue;
				}
				let i = f ? {
					...s.events === void 0 ? {} : { events: s.events },
					...s.hasMore ? { hasMore: !0 } : {}
				} : {};
				try {
					let r;
					if (e.kind === `single`) {
						let t = n[0];
						if (e.own === !0 && t && t.error !== void 0) {
							let n = e.resends ?? 0, r = t.error === ci, i = si.has(t.error), a = {
								workflowRunId: this.runId,
								eventType: e.events[0]?.event.eventType,
								correlationId: e.events[0]?.event.correlationId,
								status: t.status,
								error: t.error,
								resends: n
							};
							if (i && (r || n < li)) {
								Xa.debug(`Rate limit write refused before it was decided, sending it again`, a), this.writeRate(e.events[0].event, e.params, r ? n : n + 1).then(e.resolve, e.reject);
								continue;
							}
							i && Xa.debug(`Rate limit write refused before it was decided, out of resends`, a), e.reject(ui(t, e.events[0]?.event.eventType));
							continue;
						}
						if (!t || t.error !== void 0) throw new x(`A run-ahead ${e.events[0]?.event.eventType} was refused` + (t ? ` (${t.status}: ${t.message})` : ``), { status: t?.status });
						r = {
							event: t.event,
							...i
						};
					} else r = {
						results: n,
						...i,
						allocated: t
					};
					f = !1, e.verify(r), e.resolve(r);
				} catch (t) {
					d = this.stop(t, !0), e.reject(d);
				}
			}
		} finally {
			this.pendingPositions -= t, this.sending = void 0;
		}
	}
	async sendBatchOfOne(e) {
		let t = e.events[0], n = e.params, r;
		try {
			let e = await this.sendSingle(t.event, {
				...n.eventCount === void 0 ? {} : { eventCount: n.eventCount },
				...n.requestId === void 0 ? {} : { requestId: n.requestId },
				...t.occurredAt === void 0 ? {} : { occurredAt: t.occurredAt },
				...t.computeInstanceId === void 0 ? {} : { computeInstanceId: t.computeInstanceId }
			}, !1);
			r = {
				results: e.event ? [{
					status: 200,
					event: e.event
				}] : [],
				...e.events === void 0 ? {} : { events: e.events },
				...e.hasMore ? { hasMore: !0 } : {},
				allocated: e.allocated ?? 1
			};
		} catch (t) {
			if (this.stopped || !Zr(t)) {
				e.reject(t);
				return;
			}
			let n = t.status;
			r = {
				results: [{
					status: typeof n == `number` ? n : 400,
					error: t.name ?? `refused`,
					message: t.message
				}],
				allocated: 0
			};
		}
		try {
			e.verify(r), e.resolve(r);
		} catch (t) {
			e.reject(this.stop(t, !0));
		}
	}
	writeBatch(e, t, n, r) {
		let i = this.world.events.createBatch;
		return i ? this.serialize(e.length, async () => {
			this.assertMayWrite(e.map(({ event: e }) => e));
			let a = this.knownMaxSlot, o = this.sendPosition(t?.eventCount);
			try {
				this.beginSend(e.map(({ event: e }) => e));
				let n = {
					...t,
					...o,
					...this.fenceParams()
				}, s = () => i.call(this.world.events, this.runId, e, n), c;
				try {
					c = await s();
				} catch (e) {
					c = await this.afterFailedSend(e, s);
				}
				this.noteComplete(o, c, c.results.map((e) => e.error === void 0 ? e.event : void 0));
				let l = c.results.map((e) => e.error === void 0 && ai(e.event.eventId, a)), u = c.results.filter((e, t) => e.error === void 0 && !l[t]).length;
				for (let e of c.results) e.error === void 0 && this.noteSlot(e.event.eventId);
				this.answerSend(), this.advance(c.allocated ?? e.length - u);
				let d = {
					...c,
					results: c.results.map((t, n) => {
						let r = e[n]?.event;
						return t.error === void 0 && r ? {
							...t,
							event: oi(t.event, r, l[n] === !0)
						} : t;
					})
				};
				for (let e of d.results) e.error === void 0 && this.accepted(e.event);
				if (r) try {
					r(d);
				} catch (e) {
					throw this.stop(e, !0);
				}
				return d;
			} catch (e) {
				throw this.answerSend(), this.stop(e, n);
			}
		}) : Promise.reject(Error(`InBandWriter.createBatch: the World has no createBatch`));
	}
	fenceParams() {
		if (this.expected === void 0) throw new O(`InBandWriter for run "${this.runId}" wrote before adopting a log snapshot`);
		return {
			inBand: !0,
			expectedSeqInBand: this.expected
		};
	}
	advance(e) {
		this.expected !== void 0 && (this.expected += e);
	}
	allocatedBy(e, t) {
		let n = 0;
		for (let r of e) (!r || ai(r.eventId, t)) && n++, r && this.noteSlot(r.eventId);
		return n;
	}
	noteSlot(e) {
		let t = X(e);
		t !== null && t > this.knownMaxSlot && (this.knownMaxSlot = t);
	}
	sendPosition(e) {
		let t = e ?? this.loadedSlot;
		return t === void 0 ? {} : { eventCount: Math.max(t, this.completeThrough) };
	}
	noteComplete(e, t, n) {
		if (e.eventCount !== void 0 && !t.hasMore) for (let e of n) {
			let t = e ? X(e.eventId) : null;
			t !== null && t > this.completeThrough && (this.completeThrough = t);
		}
	}
	stop(e, t = !1) {
		return !t && !fe.is(e) && Zr(e) ? e : (this.stopped || (this.stopped = !0, this.stoppedBy = e), fe.is(e) ? new Jr(e) : e);
	}
	pendingPositions = 0;
	serialize(e, t) {
		this.openGroup = void 0, this.pendingPositions += e, this.queuedOperations++;
		let n = () => {
			this.queuedOperations--, this.pendingPositions -= e, e > 0 && (this.sending = void 0);
		}, r = async () => {
			try {
				return await t();
			} finally {
				n();
			}
		}, i = this.tail.then(r, r);
		return this.tail = i.catch(() => {}), i;
	}
};
function ri(e) {
	return e.reduce((e, t) => e + t.events.length, 0);
}
function ii(e) {
	let t = 0;
	for (let n of e) for (let e of n.events) t += qr(e.event);
	return t;
}
function ai(e, t) {
	let n = X(e);
	return n === null || n > t;
}
function oi(e, t, n) {
	if (e.eventType !== t.eventType) return e;
	let r = t.eventData;
	if (!r) return e;
	let i = e.eventData ?? {};
	return {
		...e,
		eventData: n ? {
			...i,
			...r
		} : {
			...r,
			...i
		}
	};
}
const si = /* @__PURE__ */ new Set([
	`rate-batch-deferred`,
	`rate-decision-failed`,
	`batch-earlier-position-failed`
]);
const ci = `batch-earlier-position-failed`;
const li = 2;
function ui(e, t) {
	let n = `${t ?? `Event`} refused in a batch (${e.status} ${e.error}): ${e.message}`;
	return e.status === 409 ? new F(n) : e.status === 425 ? new V(n, { retryAfter: 1 }) : new x(n, { status: e.status });
}
const di = 5e3;
function fi(e = process.env) {
	let t = e.WORKFLOW_ORCHESTRATOR_READ_TIMEOUT_MS;
	if (t === void 0 || t === ``) return di;
	let n = Number(t);
	return Number.isFinite(n) && n >= 0 ? n : di;
}
const pi = Symbol(`timed out`);
async function mi(e, t) {
	let { timeoutMs: n, label: r, runId: i } = t;
	if (n <= 0) return e(void 0);
	let a = Math.max(1, t.attempts ?? 3);
	for (let o = 1;; o++) {
		let s = n * 2 ** (o - 1), c = new AbortController(), l, u = new Promise((e) => {
			l = setTimeout(() => e(pi), s);
		}), d = e(c.signal), f;
		try {
			f = await Promise.race([d, u]);
		} finally {
			clearTimeout(l);
		}
		if (f !== pi) return f;
		let p = new x(`${r} did not answer within ${s}ms (attempt ${o} of ${a})`, { code: `TIMEOUT` });
		if (c.abort(p), t.onTimeout?.(p), d.catch(() => void 0), Xa.warn(`Event log read timed out`, {
			workflowRunId: i,
			read: r,
			timeoutMs: s,
			attempt: o,
			attempts: a
		}), o >= a) throw p;
	}
}
const hi = 2e3;
function gi(e = process.env) {
	let t = e.WORKFLOW_ORCHESTRATOR_POLL_INTERVAL_MS;
	if (t === void 0 || t === ``) return hi;
	let n = Number(t);
	return Number.isFinite(n) && n >= 0 ? n : hi;
}
const _i = 1e4;
function vi(e = process.env) {
	let t = e.WORKFLOW_ORCHESTRATOR_FEED_POLL_INTERVAL_MS;
	if (t === void 0 || t === ``) return _i;
	let n = Number(t);
	return Number.isFinite(n) && n >= 0 ? n : _i;
}
const yi = 5e3;
const bi = 5e3;
const xi = 5e3;
const Si = [
	10,
	20,
	40,
	80
];
function Ci(e = process.env) {
	let t = e.WORKFLOW_ORCHESTRATOR_RATE_WAIT_MS;
	if (t === void 0 || t === ``) return xi;
	let n = Number(t);
	return Number.isFinite(n) && n >= 0 ? n : xi;
}
function wi(e = process.env) {
	let t = e.WORKFLOW_ORCHESTRATOR_LINGER_MS;
	if (t === void 0 || t === ``) return yi;
	let n = Number(t);
	return Number.isFinite(n) && n >= 0 ? n : yi;
}
function Ti(e = process.env) {
	let t = wi(e), n = e.WORKFLOW_ORCHESTRATOR_HOOK_LINGER_MS;
	if (n === void 0 || n === ``) return Math.min(bi, t);
	let r = Number(n);
	return Math.min(Number.isFinite(r) && r >= 0 ? r : bi, t);
}
function Ei(e, t = process.env) {
	return e === `step` ? wi(t) : e === `hook` ? Ti(t) : 0;
}
function Di(e = process.env) {
	let t = wi(e), n = e.WORKFLOW_ORCHESTRATOR_WAIT_LINGER_MS;
	if (n === void 0 || n === ``) return t;
	let r = Number(n);
	return Math.min(Number.isFinite(r) && r >= 0 ? r : t, t);
}
function Oi(e, t = process.env) {
	let { work: n, nextWaitAtMs: r, nowMs: i, capMs: a } = e, o = Ei(n, t), s = Di(t), c = o > 0 ? i + o : i, l = !1;
	if (r !== void 0 && s > 0 && r <= a && r - 1e3 - i <= s) {
		let e = r + 1e3;
		e > c && (c = e, l = !0);
	}
	return c = Math.min(c, a), c > i ? {
		untilMs: c,
		forWait: l
	} : void 0;
}
function ki(e, t) {
	return e.forWait || t === void 0 ? `wait` : t;
}
var Ai = class {
	totals = {
		wait: 0,
		step: 0,
		hook: 0
	};
	add(e, t) {
		return this.totals[e] += t, {
			...Qn$1(this.totals.wait),
			...$n$1(this.totals.step),
			...er$1(this.totals.hook)
		};
	}
};
var ji = class {
	world;
	runId;
	nextSlot;
	unsubscribe;
	timer;
	polling = !1;
	stopped = !1;
	cursor;
	pending = /* @__PURE__ */ new Map();
	feedLive = !1;
	currentIntervalMs;
	timerDueAtMs;
	constructor(e, t, n) {
		this.world = e, this.runId = t, this.nextSlot = n.afterSlot + 1, this.cursor = n.cursor, this.pollIntervalMs = n.pollIntervalMs, this.feedPollIntervalMs = Math.max(n.feedPollIntervalMs ?? 0, n.pollIntervalMs), this.currentIntervalMs = n.pollIntervalMs, this.onEvents = n.onEvents, this.onFeedDown = n.onFeedDown, this.onWorldError = n.onWorldError;
	}
	get isLive() {
		return this.feedLive && !this.stopped;
	}
	get nextPollIntervalMs() {
		return this.currentIntervalMs;
	}
	pollIntervalMs;
	feedPollIntervalMs;
	onEvents;
	onFeedDown;
	onWorldError;
	worldError(e) {
		this.stopped || this.onWorldError?.(e);
	}
	start() {
		let e = this.world.events.subscribe;
		if (e) {
			this.feedLive = !0;
			try {
				this.unsubscribe = e.call(this.world.events, this.runId, this.nextSlot - 1, (e) => this.offer([e], `push`), { onError: (e) => {
					let t = this.feedLive;
					this.feedLive = !1, this.resetInterval(), Xa.debug(`Live event feed stopped; polling only`, {
						workflowRunId: this.runId,
						error: e instanceof Error ? e.message : String(e)
					}), t && this.feedDown(), this.worldError(e);
				} });
			} catch (e) {
				let t = this.feedLive;
				this.feedLive = !1, Xa.debug(`Live event feed unavailable; polling only`, {
					workflowRunId: this.runId,
					error: e instanceof Error ? e.message : String(e)
				}), t && this.feedDown(), this.worldError(e);
			}
		}
		this.feedLive && (this.currentIntervalMs = this.feedPollIntervalMs), this.schedulePoll();
	}
	feedDown() {
		this.stopped || this.onFeedDown?.();
	}
	stop() {
		this.stopped = !0, this.feedLive = !1, this.unsubscribe?.(), this.unsubscribe = void 0, this.timer && clearTimeout(this.timer), this.timer = void 0, this.timerDueAtMs = void 0;
	}
	async pollNow() {
		if (this.polling || this.stopped) return;
		this.polling = !0;
		let e = this.feedLive, t = !1, n = 0;
		try {
			let t = !0;
			for (; t && !this.stopped;) {
				let r = this.cursor ?? void 0, i = await mi((e) => this.world.events.list({
					runId: this.runId,
					pagination: {
						sortOrder: `asc`,
						cursor: r
					},
					resolveData: "skip-step-inputs",
					specVersion: 9,
					...e ? { signal: e } : {}
				}), {
					timeoutMs: fi(),
					attempts: 1,
					label: `Live event feed poll`,
					runId: this.runId
				});
				this.cursor = i.cursor ?? this.cursor, t = i.hasMore;
				let a = this.offer(i.data, `poll`);
				n += a, a > 0 && (e = !1);
			}
		} catch (n) {
			e = !1, t = !0, Xa.debug(`Live event feed poll failed`, {
				workflowRunId: this.runId,
				error: n instanceof Error ? n.message : String(n)
			}), this.worldError(n);
		} finally {
			this.polling = !1;
		}
		this.currentIntervalMs = e && this.feedLive && this.pending.size === 0 ? Math.min(this.currentIntervalMs * 2, this.feedPollIntervalMs * 2) : !this.feedLive && !t && n === 0 && this.pending.size === 0 ? Math.min(Math.max(this.currentIntervalMs, this.pollIntervalMs) * 2, Math.max(this.pollIntervalMs, 1e4)) : this.pollIntervalMs;
	}
	schedulePoll(e = this.currentIntervalMs) {
		this.stopped || this.pollIntervalMs <= 0 || (this.timerDueAtMs = Date.now() + e, this.timer = setTimeout(async () => {
			this.timer = void 0, this.timerDueAtMs = void 0, await this.pollNow(), this.schedulePoll();
		}, e), this.timer.unref?.());
	}
	noteActivity() {
		this.stopped || this.feedLive || this.resetInterval();
	}
	resetInterval() {
		this.currentIntervalMs = this.pollIntervalMs, this.timer === void 0 || this.timerDueAtMs === void 0 || this.timerDueAtMs <= Date.now() + this.pollIntervalMs || (clearTimeout(this.timer), this.schedulePoll(this.pollIntervalMs));
	}
	offer(e, t) {
		if (this.stopped) return 0;
		for (let t of e) {
			let e = X(t.eventId);
			e === null || e < this.nextSlot || this.pending.set(e, t);
		}
		let n = [], r = this.pending.get(this.nextSlot);
		for (; r !== void 0;) n.push(r), this.pending.delete(this.nextSlot), this.nextSlot++, r = this.pending.get(this.nextSlot);
		return t === `push` && this.pending.size > 0 && this.resetInterval(), n.length > 0 && this.onEvents(n), n.length;
	}
};
const Mi = (e, t) => e.eventId < t.eventId ? -1 : +(e.eventId > t.eventId);
var Ni = class {
	events;
	ids = /* @__PURE__ */ new Set();
	slots = /* @__PURE__ */ new Set();
	unslotted;
	max;
	denseThrough = 1;
	sorted = !0;
	trackedLength = 0;
	trackedTail;
	constructor(e) {
		this.events = e;
		let t;
		for (let n of e) t !== void 0 && n.eventId < t && (this.sorted = !1), t = n.eventId, this.track(n);
		this.advanceWatermark(), this.trackedLength = e.length, this.trackedTail = e[e.length - 1];
	}
	covers(e) {
		return e === this.events && e.length === this.trackedLength && e[e.length - 1] === this.trackedTail;
	}
	has(e) {
		return this.ids.has(e);
	}
	maxSlot() {
		return this.unslotted !== void 0 && Dn(this.unslotted), this.max;
	}
	maxSlotExcept(e) {
		this.unslotted !== void 0 && Dn(this.unslotted);
		let t = this.events;
		if (this.sorted) {
			for (let n = t.length - 1; n >= 0; n--) {
				let r = t[n];
				if (!e(r)) return Dn(r.eventId);
			}
			return;
		}
		let n;
		for (let r of t) {
			if (e(r)) continue;
			let t = Dn(r.eventId);
			(n === void 0 || t > n) && (n = t);
		}
		return n;
	}
	slotGap() {
		if (this.unslotted !== void 0 && Dn(this.unslotted), !(this.max === void 0 || this.denseThrough >= this.max)) return bn$1(this.events);
	}
	merge(e) {
		if (e.length === 0) return 0;
		let t = [];
		for (let n of e) this.ids.has(n.eventId) || (this.track(n), t.push(n));
		if (t.length === 0) return 0;
		let n = this.events, r = n.length > 0 ? n[n.length - 1].eventId : ``, i = this.sorted;
		if (i) for (let e of t) {
			if (e.eventId < r) {
				i = !1;
				break;
			}
			r = e.eventId;
		}
		if (i) for (let e of t) n.push(e);
		else if (this.sorted && t.length <= 32) for (let e of t) Pi(n, e);
		else {
			for (let e of t) n.push(e);
			n.sort(Mi), this.sorted = !0;
		}
		return this.advanceWatermark(), this.trackedLength = n.length, this.trackedTail = n[n.length - 1], t.length;
	}
	track(e) {
		this.ids.add(e.eventId);
		let t = X(e.eventId);
		t === null ? this.unslotted ??= e.eventId : (this.slots.add(t), (this.max === void 0 || t > this.max) && (this.max = t));
	}
	advanceWatermark() {
		for (; this.slots.has(this.denseThrough + 1);) this.denseThrough++;
	}
};
function Pi(e, t) {
	let n = 0, r = e.length;
	for (; n < r;) {
		let i = n + r >>> 1;
		e[i].eventId < t.eventId ? n = i + 1 : r = i;
	}
	e.splice(n, 0, t);
}
var Fi = class extends Error {
	reason;
	constructor(e) {
		super(`Run-ahead stopped: ${e}`), this.reason = e, this.name = `RunAheadStopError`;
	}
	static is(e) {
		return e instanceof Error && e.name === `RunAheadStopError`;
	}
};
function Ii(e, t, n) {
	if (n(e)) return;
	let r = e.correlationId;
	switch (e.eventType) {
		case `hook_received`:
		case `hook_disposed`:
		case `hook_conflict`: return r !== void 0 && t.sensitiveHookIds.has(r) ? `${e.eventType} for a hook the workflow may be waiting on` : void 0;
		case `step_started`:
		case `step_completed`:
		case `step_failed`:
		case `step_retrying`: return r !== void 0 && t.selfStepIds.has(r) ? void 0 : `${e.eventType} of a step this delivery does not run`;
		case `wait_completed`: return `wait_completed written by another writer`;
		default: return;
	}
}
function Li(e, t) {
	switch (e.eventType) {
		case `hook_received`:
		case `hook_disposed`:
		case `hook_conflict`: return e.correlationId !== void 0 && !t.has(e.correlationId);
		case `attr_set`:
		case `noop`: return !0;
		default: return !1;
	}
}
function Ri(e) {
	let t = /* @__PURE__ */ new Set();
	for (let n of e.hookItems) n.disposed || (Fi$1(n) || e.observedHookIds === void 0 || e.observedHookIds.has(n.correlationId)) && t.add(n.correlationId);
	return {
		sensitiveHookIds: t,
		selfStepIds: e.selfStepIds
	};
}
const zi = e(`@workflow/core//runAheadDisabledWorlds`, 1, () => ({ worlds: /* @__PURE__ */ new WeakSet() }));
function Bi(e) {
	return zi.worlds.has(e);
}
function Vi(e) {
	zi.worlds.add(e);
}
function Hi(e, t) {
	return e.eventType === t.eventType && e.correlationId === t.correlationId;
}
function Ui(e) {
	let t = e.heldMaxSlot ?? 0;
	for (let n of e.unconfirmedSlots) n > t && (t = n);
	return Math.max(e.predicted, t + 1);
}
function Wi(e, t) {
	let n = t(e.eventId);
	return n !== void 0 && !Hi(n, e);
}
function Gi(e, t) {
	let n = [], r = !1;
	for (let i of e) {
		let e = t(i.eventId);
		e === void 0 ? r || n.push(i) : Hi(e, i) || (r = !0);
	}
	return {
		fold: n,
		displaced: r,
		complete: n.length === e.length
	};
}
function Ki(e) {
	return e.writtenAhead ? e.unconfirmed ? e.slotHeld ? `displaced` : `fold` : `committed` : `fold`;
}
function qi(e) {
	for (let [t, n] of e) {
		let e = X(t), r = X(n);
		if (e !== null && r !== null && r < e) return !0;
	}
	return !1;
}
function Ji(e) {
	return (p(e)?.maxRetries ?? 3) > 0;
}
function Yi(e, t$1, r) {
	let i = `Step "${e}" exceeded max retries (${t$1} ${t(`retry`, `retries`, t$1)})`;
	return r ? `${i}: attempt ${r.attempt} started at ${r.startedAt.toISOString()} and never recorded a result. The invocation running it likely crashed, ran out of memory, hit its timeout, or was stopped before it could record the result. Check that invocation's logs for the cause.` : i;
}
async function Xi(e) {
	let t = Yi(e.stepName, e.maxRetries, e.lastStartedAt ? {
		attempt: e.attempt - 1,
		startedAt: e.lastStartedAt
	} : void 0);
	Ya.error(`Step exceeded max retries`, {
		workflowRunId: e.workflowRunId,
		stepName: e.stepName,
		stepId: e.stepId,
		attempt: e.attempt,
		maxRetries: e.maxRetries,
		...e.lastStartedAt ? { lastStartedAt: e.lastStartedAt.toISOString() } : {}
	});
	try {
		return {
			type: `failed`,
			result: await e.createEvent({
				eventType: `step_failed`,
				specVersion: 9,
				correlationId: e.stepId,
				eventData: {
					stepName: e.stepName,
					attempt: e.attempt,
					error: await Ad(new W(t), e.workflowRunId, e.encryptionKey, [], globalThis, (e.runSpecVersion ?? 0) >= 5)
				}
			})
		};
	} catch (e) {
		if (R.is(e)) return { type: `gone` };
		throw e;
	}
}
async function Zi(e) {
	let t = Qi(e.stepName, e.deliveries, e.maxDeliveries), n = {
		workflowRunId: e.workflowRunId,
		stepName: e.stepName,
		stepId: e.stepId,
		deliveries: e.deliveries,
		maxDeliveries: e.maxDeliveries,
		errorCode: p$1.MAX_DELIVERIES_EXCEEDED
	};
	Ya.error(`Step message exceeded max deliveries without starting`, n);
	try {
		return {
			type: `failed`,
			result: await e.createEvent({
				eventType: `step_failed`,
				specVersion: 9,
				correlationId: e.stepId,
				eventData: {
					stepName: e.stepName,
					attempt: e.attempt,
					error: await Ad(new W(t), e.workflowRunId, e.encryptionKey, [], globalThis, (e.runSpecVersion ?? 0) >= 5)
				}
			})
		};
	} catch (e) {
		if (R.is(e)) return { type: `gone` };
		throw Ya.error(`Failed to write step_failed for a step message past max deliveries; the queue redelivers it`, {
			...n,
			errorName: e instanceof Error ? e.name : `UnknownError`,
			errorMessage: e instanceof Error ? e.message : String(e)
		}), e;
	}
}
function Qi(e, t, n) {
	return `Step "${e}" failed with ${p$1.MAX_DELIVERIES_EXCEEDED}: its queue message was delivered ${t} times (more than ${n}) without the step starting`;
}
async function $i(e) {
	let { world: i, workflowRunId: a$1, workflowName: s, workflowStartedAt: c, stepId: l, stepName: u, attempt: d } = e, f = !!process.env.VERCEL_URL, p$2 = (e.runSpecVersion ?? 0) >= 5, m = e.createEvent, h = {
		computeInstanceId: on(),
		...e.requestId ? { requestId: e.requestId } : {},
		...e.stepCreatedAt !== void 0 && e.attempt === 1 && e.started === void 0 ? { stepCreatedAt: e.stepCreatedAt } : {}
	}, g = `step.execute ${Se(u)}`;
	return ka$1(g, {}, async (g) => {
		g?.setAttributes({
			...Pr$1(u),
			...gn(s),
			...vn(a$1),
			...Fr$1(l),
			...Ir$1(d)
		});
		let _ = Vn(i, a$1), v = p(u);
		if (!v || typeof v != `function`) {
			let t = `Step "${u}" is not registered in the current deployment. This usually indicates a build or bundling issue that caused the step to not be included in the deployment.`;
			Xa.error(`Step function not registered, failing step`, {
				workflowRunId: a$1,
				stepName: u,
				stepId: l
			});
			try {
				e.runReadyBarrier && await e.runReadyBarrier, e.startAfter && await e.startAfter;
				let n = await m({
					eventType: `step_failed`,
					specVersion: 9,
					correlationId: l,
					eventData: {
						stepName: u,
						attempt: d,
						error: await Ad(new W(t), a$1, await _(), [], globalThis, p$2)
					}
				}, e.terminalEventParams);
				return g?.setAttributes({
					...Lr$1(`failed`),
					...Zr$1(!0)
				}), {
					type: `failed`,
					result: n
				};
			} catch (e) {
				if (R.is(e)) return { type: `gone` };
				throw e;
			}
		}
		let y = v.maxRetries ?? 3;
		if (g?.setAttributes({ ...Rr$1(y) }), d > y + 1) return await Xi({
			createEvent: m,
			workflowRunId: a$1,
			stepId: l,
			stepName: u,
			attempt: d,
			maxRetries: y,
			...e.lastStartedAt ? { lastStartedAt: e.lastStartedAt } : {},
			encryptionKey: e.encryptionKey ?? await _(),
			runSpecVersion: e.runSpecVersion
		});
		let x = e.started?.postSentAtMs, C = e.started?.completedAtMs, w, T = {
			eventType: `step_started`,
			specVersion: 9,
			correlationId: l,
			eventData: {
				stepName: u,
				attempt: d
			}
		}, ee = (e) => {
			if (H.is(e)) {
				let t = Math.max(1, typeof e.retryAfter == `number` ? e.retryAfter : 1);
				return Xa.info(`Throttled on step_started, deferring`, { retryAfterSeconds: t }), {
					type: `throttled`,
					timeoutSeconds: t
				};
			}
			if (V.is(e)) return {
				type: `throttled`,
				timeoutSeconds: Math.max(1, e.retryAfter ?? 1)
			};
			if (R.is(e)) return Xa.info(`Workflow run "${a$1}" has already completed, skipping step "${l}": ${e.message}`), { type: `gone` };
		};
		if (e.startRefusal !== void 0) {
			let t = ee(e.startRefusal);
			if (t) return t;
		}
		let te = e.forceOptimisticStart === !0 && e.started === void 0 && !Et() && Ji(u);
		g?.setAttributes(Wr$1(e.started ? `batch_preclaimed` : te ? `optimistic` : `awaited`));
		let ne;
		if (e.started) w = e.started.startedAt;
		else if (te) ne = Promise.all([e.runReadyBarrier, e.startAfter]).then(async ([, e]) => {
			e ? (x = e.postSentAtMs, C = e.completedAtMs) : (x = Date.now(), await m(T, h), C = Date.now());
		}).then(() => ({ ok: !0 }), (e) => ({
			ok: !1,
			err: e
		})), w = /* @__PURE__ */ new Date();
		else try {
			e.runReadyBarrier && await e.runReadyBarrier;
			let t = e.startAfter ? await e.startAfter : void 0;
			if (t) x = t.postSentAtMs, C = t.completedAtMs, w = t.startedAt;
			else {
				x = Date.now();
				let e = await m(T, h);
				C = Date.now(), w = e.event?.createdAt ?? /* @__PURE__ */ new Date();
			}
		} catch (e) {
			let t = ee(e);
			if (t) return t;
			throw e;
		}
		let re = async () => {
			if (!ne) return;
			let t = await ne;
			if (t.ok) {
				let t = e.latencyTracking?.rsfsAnchorMs;
				R$1 && R$1.rsfs === void 0 && t !== void 0 && x !== void 0 && (R$1.rsfs = Math.max(0, x - t), g?.setAttributes(Vr$1(R$1.rsfs)));
				return;
			}
			let n = ee(t.err);
			if (!n) throw t.err;
			return n;
		};
		g?.setAttributes({ ...Lr$1(`running`) });
		let k, M = [], N = [], ce = [], L = !0, R$1;
		e.beforeBody?.();
		try {
			let t = e.encryptionKey ?? await _(), n = e.stateContext ?? tl(e.input), m = await ka$1(`step.hydrate`, {}, async (r) => {
				let i = Date.now(), s = await Od(e.input, a$1, t, N, globalThis, {}, e.workflowDeploymentId, ce, te ? e.runReadyBarrier : void 0, n);
				n = tl(s) ?? n;
				let c = Date.now() - i;
				return r?.setAttributes({
					...nl(n),
					...qr$1(s.args.length),
					...Qi$1(c)
				}), s;
			});
			if (ra$1(m)) {
				let { message: e, hint: t } = Z(`step arguments`, void 0);
				throw new se(e, { hint: t });
			}
			let h = m.args, T = m.thisVal ?? null, ee = a(f ? `https://${process.env.VERCEL_URL}` : `http://localhost:${await xr$1() ?? 3e3}`), E, ne = !1, re = Date.now();
			R$1 = Ki$1({
				tracking: e.latencyTracking,
				stepCodeStartedAtMs: re,
				attempt: d,
				lazyStepStart: !1,
				optimisticStart: te,
				preclaimedStart: e.started !== void 0,
				stepStartPostSentAtMs: x
			}), R$1 && g?.setAttributes({
				...R$1.ttfs === void 0 ? {} : zr$1(R$1.ttfs),
				...R$1.stso === void 0 ? {} : Br$1(R$1.stso),
				...R$1.rsfs === void 0 ? {} : Vr$1(R$1.rsfs),
				...R$1.finalSchedulingReplay === void 0 ? {} : Hr$1(R$1.finalSchedulingReplay),
				...Ur$1(R$1.optimizations ?? [])
			});
			let O = () => {
				let t = e.resumeTracking;
				if (!t || t.reported) return;
				let n = pn({
					tracking: t,
					attempt: d,
					stepClaimStartedAtMs: x,
					stepClaimCompletedAtMs: C,
					stepCodeStartedAtMs: Date.now()
				});
				n && (t.reported = !0, g?.setAttributes(n));
			}, A = `ok`, P = performance.now();
			try {
				k = await ka$1(`step.execute`, {}, async () => await $l.run({
					stepMetadata: {
						stepName: u,
						stepId: l,
						stepStartedAt: /* @__PURE__ */ new Date(+(e.firstStartedAt ?? w)),
						attempt: d,
						maxAttempts: y + 1
					},
					workflowMetadata: {
						workflowName: s,
						workflowRunId: a$1,
						workflowStartedAt: /* @__PURE__ */ new Date(+c),
						url: ee,
						features: { encryption: !!t }
					},
					workflowDeploymentId: e.workflowDeploymentId,
					rootRunId: e.rootRunId,
					ops: N,
					preCompletionOps: M,
					streamStates: ce,
					closureVars: m.closureVars,
					encryptionKey: t,
					runReadyBarrier: e.runReadyBarrier,
					runSpecVersion: e.runSpecVersion
				}, () => (O(), i.telemetry?.recordStepExecution?.(l), v.apply(T, h))));
			} catch (e) {
				A = `error`, E = e, ne = !0;
			} finally {
				Pa$1(performance.now() - P, A);
			}
			let I = Date.now() - re;
			if (td(...h, T, m.closureVars), ne) throw await ea$2(ce).catch((e) => {
				Xa.warn(`Failed to drain released streams after step error`, {
					workflowRunId: a$1,
					stepId: l,
					error: e instanceof Error ? e.message : String(e)
				});
			}), E;
			if (g?.setAttributes({ ...$i$1(I) }), k = await ka$1(`step.dehydrate`, {}, async (r) => {
				let i = Date.now(), o = rl(n), s = await kd(k, a$1, t, N, globalThis, !1, !1, p$2, te ? e.runReadyBarrier : void 0, N, !0, n), c = Date.now() - i;
				return r?.setAttributes({
					...il(n, o),
					...ea$1(c),
					...Jr$1(typeof s)
				}), s;
			}), N.length > 0) {
				let e = Promise.all(N);
				K(e, (e) => {
					Xa.warn(`Background flush of step stream ops failed`, {
						workflowRunId: a$1,
						stepId: l,
						error: e instanceof Error ? e.message : String(e)
					});
				}), L = !1;
				let t = Promise.race([e.then(() => {
					L = !0;
				}, (e) => {
					if ($i$2(e)) L = !0;
					else throw e;
				}), new Promise((e) => setTimeout(e, 500))]);
				t.catch(() => {}), await ea$2(ce), await t;
			}
			M.length > 0 && await Promise.all(M).catch(() => {});
		} catch (t$2) {
			if (Xt(t$2), Wl.is(t$2)) throw t$2;
			M.length > 0 && await Promise.all(M).catch(() => {});
			let r = zt(t$2), i = await Zt(r), o = i.stack || Nt(r) || ``, s = `unwrapped` in i ? zt(i.unwrapped) : r, c = {
				...Wt(s),
				stack: o
			}, f = async (e, t) => {
				let n = await _();
				return Jt(e, t, (e) => Ad(e, a$1, n, [], globalThis, p$2), (e) => Ya.warn(`Step error could not be serialized, recording it as plain errors`, {
					workflowRunId: a$1,
					stepName: u,
					message: Mt(e)
				}));
			};
			s instanceof Error && g?.recordException?.(s);
			let h = W.is(s);
			if (g?.setAttributes({
				...Yr$1(jt(s)),
				...Xr$1(i.message),
				...Ji$1(jt(s)),
				...ma$1(h ? `fatal` : G.is(s) ? `retryable` : `transient`),
				...pa$1(!h)
			}), R.is(t$2)) return Ya.warn(`Workflow run gone, skipping step`, {
				workflowRunId: a$1,
				stepId: l,
				during: `body`,
				message: t$2.message,
				status: t$2.status
			}), { type: `gone` };
			let v = await re();
			if (v) return v;
			let b = async (t, n, r) => {
				try {
					let i = await m({
						eventType: `step_failed`,
						specVersion: 9,
						correlationId: l,
						eventData: {
							stepName: u,
							attempt: d,
							error: await f(t, n),
							...R$1
						}
					}, {
						...e.terminalEventParams,
						afterStepBody: !0
					});
					return g?.setAttributes({
						...Lr$1(`failed`),
						...r
					}), {
						type: `failed`,
						result: i
					};
				} catch (e) {
					if (R.is(e)) return { type: `gone` };
					throw e;
				}
			};
			if (h) return Ya.error(`Encountered FatalError while executing step, bubbling up to parent workflow`, {
				workflowRunId: a$1,
				stepName: u,
				errorStack: o
			}), types.isNativeError(s) && o && mn(s, o), b(s, c, Zr$1(!0));
			g?.setAttributes({
				...Ir$1(d),
				...Rr$1(y)
			});
			let x = (e) => {
				let t = new W(e);
				return t.cause = s, o && (t.stack = o), b(t, {
					name: t.name,
					message: e,
					stack: o
				}, Qr$1(!0));
			};
			if (d >= y + 1) return Ya.error(`Max retries reached, bubbling error to parent workflow`, {
				workflowRunId: a$1,
				stepName: u,
				attempt: d,
				retryCount: d - 1,
				errorStack: o
			}), x(`Step "${u}" failed after ${y} ${t(`retry`, `retries`, y)}: ${i.message}`);
			let S = G.is(s) ? new Date(s.retryAfter) : new Date(Date.now() + 1e3);
			if (e.retryOutlivesMessage?.(S.getTime())) return Ya.error(`Step retry would outlive its queue message, failing the step`, {
				workflowRunId: a$1,
				stepName: u,
				attempt: d,
				retryAt: S.toISOString()
			}), x(`Step "${u}" could not be retried: its next attempt at ${S.toISOString()} is past the retention of its queue message: ${i.message}`);
			G.is(s) ? Ya.info(`Encountered RetryableError, step will be retried`, {
				workflowRunId: a$1,
				stepName: u,
				attempt: d,
				message: s.message
			}) : Ya.info(`Encountered Error, step will be retried`, {
				workflowRunId: a$1,
				stepName: u,
				attempt: d,
				errorStack: o
			}), types.isNativeError(s) && o && mn(s, o);
			let C;
			try {
				C = await m({
					eventType: `step_retrying`,
					specVersion: 9,
					correlationId: l,
					eventData: {
						stepName: u,
						attempt: d,
						error: await f(s, c),
						retryAfter: S
					}
				});
			} catch (e) {
				if (R.is(e)) return { type: `gone` };
				throw e;
			}
			let w = Math.max(1, Math.ceil((S.getTime() - Date.now()) / 1e3));
			return g?.setAttributes({
				...$r$1(w),
				...ei$1(!0)
			}), {
				type: `retry`,
				timeoutSeconds: w,
				retryAt: S,
				result: C
			};
		}
		let de = await re();
		if (de) return de;
		let z;
		try {
			z = await m({
				eventType: `step_completed`,
				specVersion: 9,
				correlationId: l,
				eventData: {
					stepName: u,
					workflowName: s,
					result: k,
					...R$1
				}
			}, e.terminalEventParams);
		} catch (e) {
			if (R.is(e)) return Ya.warn(`Workflow run gone, skipping step`, {
				workflowRunId: a$1,
				stepId: l,
				during: `outcome`,
				message: e.message,
				status: e.status
			}), { type: `gone` };
			throw e;
		}
		return g?.setAttributes({
			...Lr$1(`completed`),
			...Jr$1(typeof k)
		}), N.length > 0 && Ya.debug(`Step has pending ops`, {
			workflowRunId: a$1,
			stepName: u,
			opsCount: N.length
		}), {
			type: `completed`,
			hasPendingOps: !L,
			result: z
		};
	});
}
function ea(e) {
	return e.deliveryCount !== 1 || (e.stepAttempt ?? 1) > 1 || e.stepResent === !0;
}
function ta(e) {
	return {
		action: `run`,
		attempt: e ?? 1
	};
}
function na(e, t) {
	if (e?.eventType !== `step_retrying`) return;
	let n = e.eventData?.retryAfter, r = n ? new Date(n).getTime() : NaN;
	if (!(!Number.isFinite(r) || r <= t)) return {
		action: `redeliver`,
		timeoutSeconds: Math.max(1, Math.ceil((r - t) / 1e3)),
		reason: `retry-after`
	};
}
function ra(e) {
	return e.deliveryCount !== 1 || (e.stepAttempt ?? 1) > 1;
}
function ia(e) {
	let { events: t, stepId: n, maxRetries: r, nowMs: i } = e, a = 0, o, s, c, l;
	for (let e of t) {
		if (Fe(e.eventType)) return {
			action: `ack`,
			reason: `run-terminal`
		};
		if (e.correlationId === n) switch (e.eventType) {
			case `step_completed`:
			case `step_failed`: return {
				action: `ack`,
				reason: `step-terminal`
			};
			case `step_started`:
				a++, o ??= new Date(e.createdAt), s = new Date(e.createdAt), c = e;
				break;
			case `step_retrying`: l = e, c = e;
		}
	}
	if (c !== void 0 && c === l) {
		let e = l.eventType === `step_retrying` ? l.eventData.retryAfter : void 0, t = e ? new Date(e).getTime() : void 0;
		if (t !== void 0 && t > i) return {
			action: `redeliver`,
			timeoutSeconds: Math.max(1, Math.ceil((t - i) / 1e3)),
			reason: `retry-after`
		};
	}
	let u = a + 1;
	return u > r + 1 ? s ? {
		action: `fail`,
		attempt: u,
		reason: `max-retries`,
		lastStartedAt: s
	} : {
		action: `fail`,
		attempt: u,
		reason: `max-retries`
	} : o ? {
		action: `run`,
		attempt: u,
		firstStartedAt: o
	} : {
		action: `run`,
		attempt: u
	};
}
const aa = 36e5;
function oa(e) {
	let { events: t, stepId: n, nowMs: r } = e, i = r - (e.windowMs ?? aa), a, o = (e) => {
		Number.isFinite(e) && (a === void 0 || e > a) && (a = e);
	};
	for (let e of t) if (e.correlationId === n) switch (e.eventType) {
		case `step_created`:
		case `step_started`:
			o(new Date(e.createdAt).getTime());
			break;
		case `step_retrying`: {
			o(new Date(e.createdAt).getTime());
			let t = e.eventData.retryAfter;
			t && o(new Date(t).getTime());
			break;
		}
	}
	return a === void 0 || a < i;
}
function sa(e) {
	return e > 0 ? 604800 : 86400;
}
function ca(e) {
	let { messageCreatedAt: t, retentionSeconds: n, retryAtMs: r } = e;
	return t ? r > t.getTime() + (n - 1800) * 1e3 : !1;
}
function la(e, t, n, r = `warn`) {
	return aa$1(e, t, n, () => ({
		type: `throttled`,
		timeoutSeconds: 1
	}), r);
}
async function ua(e) {
	let { world: n, runId: r, workflowName: a, payload: o, meta: s, span: c } = e, { stepId: l, stepName: u } = o, d = await ga(e);
	if (d === `terminal`) return;
	let f = {
		...e,
		specVersion: d.specVersion
	};
	if (c?.setAttributes(wi$1(o.runContext ? `run_context` : `runs_get`)), !await e.guardDeployment({
		runId: r,
		deploymentId: d.deploymentId,
		specVersion: d.specVersion
	})) return;
	let p$3 = p(u)?.maxRetries ?? 3, { log: m, decision: h, pastCap: g, logRead: _ } = await da(e, p$3);
	if (g) return pa({
		ctx: e,
		wakeCtx: f,
		attempt: g.attempt,
		deliveries: g.deliveries,
		maxDeliveries: g.maxDeliveries,
		runSpecVersion: d.specVersion
	});
	c?.setAttributes({
		...Fr$1(l),
		...Pr$1(u),
		...Ti$1(h.action),
		...Di$1(_),
		...`reason` in h ? Ei$1(h.reason) : {},
		...h.action === `redeliver` ? Oi$1(h.timeoutSeconds) : {}
	}), Xa.debug(`Step delivery decision`, {
		workflowRunId: r,
		stepId: l,
		deliveryCount: s.deliveryCount,
		decision: h.action,
		...`reason` in h ? { reason: h.reason } : {}
	});
	let v = (t, i) => n.events.create(r, t, {
		...i,
		inBand: !1,
		...e.requestId ? { requestId: e.requestId } : {}
	}), y = Vn(n, r);
	switch (h.action) {
		case `ack`:
			h.reason === `step-terminal` && await ha(f);
			return;
		case `redeliver`: return { timeoutSeconds: h.timeoutSeconds };
		case `fail`:
			(await Xi({
				createEvent: v,
				workflowRunId: r,
				stepId: l,
				stepName: u,
				attempt: h.attempt,
				maxRetries: p$3,
				...h.lastStartedAt ? { lastStartedAt: h.lastStartedAt } : {},
				encryptionKey: await y(),
				runSpecVersion: d.specVersion
			})).type !== `gone` && await ha(f);
			return;
	}
	let b = await va(e, m), x = _a(e, m), S = sa(p$3), C = await la(r, l, () => $i({
		world: n,
		createEvent: v,
		workflowRunId: r,
		workflowDeploymentId: d.deploymentId,
		workflowName: a,
		workflowStartedAt: d.startedAt ?? Date.now(),
		rootRunId: d.rootRunId ?? r,
		requestId: e.requestId,
		stepId: l,
		stepName: u,
		runSpecVersion: d.specVersion,
		attempt: h.attempt,
		...h.firstStartedAt ? { firstStartedAt: h.firstStartedAt } : {},
		input: b,
		...x === void 0 ? {} : { stepCreatedAt: x },
		forceOptimisticStart: m === void 0 && Dt(),
		retryOutlivesMessage: (e) => ca({
			messageCreatedAt: s.createdAt,
			retentionSeconds: S,
			retryAtMs: e
		}),
		...e.resumeTracking ? { resumeTracking: e.resumeTracking } : {}
	}));
	switch (C.type) {
		case `gone`: return;
		case `throttled`: return { timeoutSeconds: C.timeoutSeconds };
		case `retry`: return await ha(f), { timeoutSeconds: C.timeoutSeconds };
		case `completed`:
		case `failed`:
			await ha(f);
			return;
	}
}
async function da(e, t) {
	let { runId: n, payload: r, meta: i } = e, { stepId: a, stepName: o } = r, s = vt(), c = i.attempt, l = c !== void 0 && c > s;
	if (l && ma({
		runId: n,
		stepId: a,
		stepName: o,
		attempt: c,
		maxDeliveries: s
	}), !l && !ea({
		deliveryCount: i.deliveryCount,
		stepAttempt: r.stepAttempt,
		stepResent: r.stepResent
	})) return {
		log: void 0,
		decision: ta(r.stepAttempt),
		logRead: `none`
	};
	if (ra({
		deliveryCount: i.deliveryCount,
		stepAttempt: r.stepAttempt
	})) {
		let t = await fa(e);
		if (t) return {
			log: void 0,
			decision: t,
			logRead: `step_tail`
		};
	}
	let u = (await mn$1(n, void 0, { specVersion: 9 })).events, d = Date.now(), f = ia({
		events: u,
		stepId: a,
		maxRetries: t,
		nowMs: d
	});
	return l && f.action === `run` && oa({
		events: u,
		stepId: a,
		nowMs: d
	}) ? {
		log: u,
		decision: f,
		pastCap: {
			attempt: f.attempt,
			deliveries: c,
			maxDeliveries: s
		},
		logRead: `full_log`
	} : {
		log: u,
		decision: f,
		logRead: `full_log`
	};
}
async function fa(e) {
	let { world: t, runId: n, payload: r } = e;
	try {
		return na((await t.events.listByCorrelationId({
			correlationId: r.stepId,
			runId: n,
			pagination: {
				sortOrder: `desc`,
				limit: 1
			},
			resolveData: `none`
		})).data[0], Date.now());
	} catch (e) {
		Xa.debug(`Pending-retry read failed; reading the full log`, {
			workflowRunId: n,
			stepId: r.stepId,
			error: e instanceof Error ? e.message : String(e)
		});
		return;
	}
}
async function pa(e) {
	let { ctx: t, wakeCtx: n } = e, { world: r, runId: a, span: o } = t, { stepId: s, stepName: c } = t.payload;
	o?.setAttributes({
		...Fr$1(s),
		...Pr$1(c),
		...Ti$1(`fail`),
		...Ei$1(`max-deliveries`)
	}), (await Zi({
		createEvent: (e, n) => r.events.create(a, e, {
			...n,
			inBand: !1,
			...t.requestId ? { requestId: t.requestId } : {}
		}),
		workflowRunId: a,
		stepId: s,
		stepName: c,
		attempt: e.attempt,
		deliveries: e.deliveries,
		maxDeliveries: e.maxDeliveries,
		encryptionKey: await Vn(r, a)(),
		runSpecVersion: e.runSpecVersion
	})).type !== `gone` && await ha(n);
}
function ma(e) {
	let t = e.attempt - e.maxDeliveries;
	t & t - 1 || Xa.warn(`Step message delivered past max deliveries`, {
		workflowRunId: e.runId,
		stepId: e.stepId,
		stepName: e.stepName,
		attempt: e.attempt,
		maxDeliveries: e.maxDeliveries
	});
}
async function ha(e) {
	await Fn(e.world, Xt$1(e.workflowName, e.namespace), {
		runId: e.runId,
		traceCarrier: await e.nextTraceCarrier(),
		requestedAt: /* @__PURE__ */ new Date()
	}, { specVersion: e.specVersion });
}
async function ga(e) {
	if (e.payload.runContext) return e.payload.runContext;
	let t = e.prefetchedRun ?? await e.world.runs.get(e.runId, { resolveData: `none` });
	return t.status === `running` ? {
		deploymentId: t.deploymentId,
		specVersion: t.specVersion ?? 1,
		...t.startedAt ? { startedAt: +t.startedAt } : {},
		rootRunId: On$1(t.attributes, e.runId)
	} : (Xa.debug(`Run already finished, skipping background step`, {
		workflowRunId: e.runId,
		status: t.status
	}), `terminal`);
}
function _a(e, t) {
	if (e.payload.stepCreatedAt !== void 0) return e.payload.stepCreatedAt;
	let n = t?.find((t) => t.correlationId === e.payload.stepId && t.eventType === `step_created`), r = n ? new Date(n.createdAt).getTime() : void 0;
	return r !== void 0 && Number.isFinite(r) ? r : void 0;
}
async function va(e, t) {
	if (e.payload.stepInput) return e.payload.stepInput.input;
	let n = e.payload.stepCreatedEventId;
	if (n === void 0 && (n = (t ?? (await mn$1(e.runId, void 0, { specVersion: 9 })).events).find((t) => t.correlationId === e.payload.stepId && mr(t) !== void 0)?.eventId), n === void 0) throw Error(`Step "${e.payload.stepId}" of run "${e.runId}" has no creation event`);
	let r = await e.world.events.get(e.runId, n, {
		resolveData: `all`,
		specVersion: 9
	}), i = r.eventType === `step_created` || r.eventType === `step_started` && mr(r) !== void 0 ? r.eventData?.input : void 0;
	if (i === void 0) throw Error(`Event "${n}" of run "${e.runId}" is not the creation of "${e.payload.stepId}"`);
	return i;
}
function ya(e) {
	let { run: n, step: r, traceCarrier: i, delaySeconds: a, hookResumeTiming: o } = e, s = (n.specVersion ?? 0) >= 3 && r.input instanceof Uint8Array && r.input.byteLength <= 131072;
	return {
		message: {
			runId: n.runId,
			stepId: r.correlationId,
			stepName: r.stepName,
			traceCarrier: i,
			requestedAt: /* @__PURE__ */ new Date(),
			runContext: kn(n),
			...r.stepCreatedEventId ? { stepCreatedEventId: r.stepCreatedEventId } : {},
			...br(r),
			...s ? { stepInput: { input: r.input } } : {},
			...r.stepAttempt !== void 0 && r.stepAttempt > 1 ? { stepAttempt: r.stepAttempt } : {},
			...r.resent ? { stepResent: !0 } : {},
			...o ? { hookResumeTiming: o } : {}
		},
		opts: {
			idempotencyKey: jn(r.correlationId, r.stepName),
			retentionSeconds: sa(p(r.stepName)?.maxRetries ?? 3),
			...a !== void 0 && a > 0 ? { delaySeconds: a } : {}
		}
	};
}
async function ba(e, t, n, r, i) {
	if (n.length === 0) return;
	let a = n.map(r), o = [];
	for (let r = 0; r < n.length; r += 16) {
		let s = r + 16;
		o.push(Ln(e, t, a.slice(r, s)).then(() => i?.(n.slice(r, s))));
	}
	await Zn(o);
}
async function xa({ suspension: e, world: t, run: n, span: r, requestId: i, creatorMessageId: a, eventLog: o, replayRecoveryReporter: s, forceClaimVictimWakes: c, writeEvent: l, terminalDrain: u }) {
	let d = n.runId, f = L(t, d, o?.events, { alreadyWoken: c }), m = s ?? Ri$1.inert(), h = (e, n) => m.withEventCreate(n, (n) => l ? l(e, n) : t.events.create(d, e, n)), g = async (e, t) => {
		if (!o) return h(e, t);
		let n = o, r = await h(e, {
			...t,
			...wn(n.events)
		});
		if (typeof t?.sinceCursor == `string`) return n.cursor === t.sinceCursor && r.events !== void 0 && r.hasMore !== !0 && (_n(n.events, r.events), n.cursor = r.cursor ?? n.cursor), r;
		let i = vn$1(n.events, r);
		return i.truncated ? Xa.debug(`Dropped a truncated skipped-slot report`, {
			workflowRunId: d,
			eventType: e.eventType,
			eventId: r.event?.eventId,
			offered: i.offered
		}) : i.added > 0 && Xa.debug(`Suspension write skipped occupied slots`, {
			workflowRunId: d,
			eventType: e.eventType,
			eventId: r.event?.eventId,
			reported: i.added
		}), r;
	}, v = e.items.filter((e) => e.type === `step`), y = e.items.filter((e) => e.type === `hook` && !(u && e.isSystem && !e.hasCreatedEvent && !e.abortRequested)), b = e.items.filter((e) => e.type === `wait`), x = e.items.filter((e) => e.type === `attribute`), S = u ? [] : e.items.filter((e) => e.type === `rate` && !e.hasCreatedEvent), C = [], w = y.filter((e) => !e.hasCreatedEvent), T = await la$1({
		suspension: e,
		world: t,
		run: n,
		runId: d,
		requestId: i,
		allHookItems: y,
		hooksNeedingCreation: w,
		eventLog: o,
		forceClaimVictimWakes: c,
		createGuarded: g,
		eventSpecVersion: 9,
		terminalDrain: u
	}), { dehydrateInput: ee, blockers: E, hookConflictCorrelationIds: te, awaitedHookCorrelationIds: re, hookOp: O } = T, k = 0, A = new Set(v.filter((e) => !e.hasCreatedEvent).map((e) => e.correlationId)), j = [];
	O && j.push(O);
	for (let e of v) A.has(e.correlationId) && j.push((async () => {
		let t;
		try {
			t = await ee({
				args: e.args,
				closureVars: e.closureVars,
				thisVal: e.thisVal
			}, {
				source: `step_input`,
				correlationId: e.correlationId
			});
		} catch (e) {
			throw e;
		}
		try {
			await g({
				eventType: `step_created`,
				specVersion: 9,
				correlationId: e.correlationId,
				eventData: {
					stepName: e.stepName,
					workflowName: n.workflowName,
					input: t,
					inline: !1
				}
			}, { requestId: i });
		} catch (t) {
			if (F.is(t) || R.is(t)) Xa.info(`Step not recorded by the drain, continuing`, {
				workflowRunId: d,
				correlationId: e.correlationId,
				message: t.message
			});
			else throw t;
		}
	})());
	for (let e of b) e.hasCreatedEvent || j.push((async () => {
		try {
			await g({
				eventType: `wait_created`,
				specVersion: 9,
				correlationId: e.correlationId,
				eventData: { resumeAt: e.resumeAt }
			}, { requestId: i });
		} catch (t) {
			if (F.is(t) || R.is(t)) Xa.info(`Wait not recorded by the drain, continuing`, {
				workflowRunId: d,
				correlationId: e.correlationId,
				message: t.message
			});
			else throw t;
		}
	})());
	for (let e of x) j.push((async () => {
		try {
			await g({
				eventType: `attr_set`,
				specVersion: 9,
				correlationId: e.correlationId,
				eventData: {
					changes: e.changes,
					writer: { type: `workflow` },
					...e.allowReservedAttributes ? { allowReservedAttributes: !0 } : {}
				}
			}, { requestId: i });
		} catch (t) {
			if (F.is(t)) Xa.info(`Workflow attribute event already exists, continuing`, {
				workflowRunId: d,
				correlationId: e.correlationId,
				message: t.message
			});
			else if (sa$1(t)) {
				let e = new W(`setAttributes failed World validation: ${t instanceof Error ? t.message : String(t)}`);
				throw e.cause = t, e;
			} else throw t;
		}
	})());
	for (let e of S) j.push((async () => {
		try {
			let t = (await g({
				eventType: `rate_created`,
				specVersion: 10,
				correlationId: e.correlationId,
				eventData: {
					key: e.key,
					limit: e.limit,
					periodMs: e.periodMs,
					...e.burst !== void 0 && { burst: e.burst },
					expiresAt: e.expiresAt,
					...e.allowReservedKey === !0 && { allowReservedKey: !0 },
					...a !== void 0 && { creatorMessageId: a }
				}
			}, { requestId: i })).event?.eventType;
			(t === `rate_acquired` || t === `rate_failed`) && C.push(e.correlationId);
		} catch (t) {
			if (F.is(t)) Xa.info(`Rate limit call already recorded, continuing`, {
				workflowRunId: d,
				correlationId: e.correlationId,
				message: t.message
			});
			else if (sa$1(t)) {
				let e = t instanceof Error ? t.message : String(t), r = new W(/spec[ -]?(version )?10/i.test(e) ? `${ai$1(n.specVersion)} (The World refused it: ${e})` : `experimental_rateLimit() failed World validation: ${e}`);
				throw r.cause = t, r;
			} else throw t;
		}
	})());
	let M = Promise.allSettled(j.filter((e) => e !== O)).then(() => Date.now());
	try {
		await ca$1(j);
	} finally {
		await f;
	}
	let N = T.hookGroupsWindow();
	if (N?.endMs !== void 0) {
		let e = Math.max(N.startMs, await M);
		k += Math.max(0, N.endMs - e);
	}
	return r?.setAttributes({
		...yn(`workflow_suspended`),
		..._r$1(v.length),
		...vr$1(w.length),
		...yr$1(b.length)
	}), {
		hookConflictCorrelationIds: te,
		awaitedHookCorrelationIds: re,
		resolvedRateCorrelationIds: C,
		hookCreationMs: k,
		serializationBlockerCount: E.count,
		serializationBlockers: E.sample
	};
}
function Sa(e, t) {
	return async (n, r) => {
		await xa({
			suspension: n,
			world: e,
			run: r,
			writeEvent: t,
			terminalDrain: !0
		});
	};
}
function Ca(e) {
	let { resumeAtMs: t, nowMs: n, afterHopAtMs: r } = e, i = qi$1() * 1e3, a = t - n, o = a <= i ? t : t - (Math.ceil(a / i) - 1) * i;
	return r !== void 0 && (o = Math.max(o, Math.min(t, r + i))), o;
}
function wa(e) {
	let { kind: t, remainingMs: n, windowMs: r } = e;
	return t === `rate` && r > 0 && n > r ? Math.max(1, Math.ceil((n - r) / 1e3)) : Math.max(0, Math.ceil(n / 1e3));
}
function Ta(e) {
	let { correlationId: t, resumeAtMs: n, seconds: r, nowMs: i, attempt: a = 0, afterHopAtMs: o } = e, s = qi$1(), c = Ca({
		resumeAtMs: n,
		nowMs: i,
		afterHopAtMs: o
	}), l = c < n;
	return {
		delaySeconds: Math.min(s, l ? Math.max(1, Math.ceil((c - i) / 1e3)) : r),
		hopAtMs: c,
		idempotencyKey: Ea({
			correlationId: t,
			resumeAtMs: n,
			hopAtMs: c,
			attempt: a
		}),
		waitContinuation: {
			correlationId: t,
			attempt: a,
			...l ? {
				resumeAtMs: n,
				hopAtMs: c
			} : {}
		}
	};
}
function Ea(e) {
	let { correlationId: t, resumeAtMs: n, hopAtMs: r, attempt: i = 0 } = e;
	return `wait:${t}:${n}:${r}${i > 0 ? `:a${i}` : ``}`;
}
function Da(e) {
	return e.mayHoldCoalescedTimer && !e.intermediate && e.attempt === 0;
}
function Oa(e) {
	let { correlationId: t, resumeAtMs: n, nowMs: r } = e;
	return `wait:${t}:${n}:s${Math.floor(r / 1e3)}`;
}
const ka = e(`@workflow/core//sentNearDueTimerKeys`, 1, () => ({ keys: /* @__PURE__ */ new Set() }));
async function Aa(e, t) {
	let { keys: n } = ka;
	if (n.has(e)) return !1;
	n.add(e);
	try {
		await t();
	} catch (t) {
		throw n.delete(e), t;
	}
	for (; n.size > 1e4;) {
		let e = n.values().next().value;
		if (e === void 0) break;
		n.delete(e);
	}
	return !0;
}
function ja(e) {
	return e.catch(() => {}), e;
}
function Ma(e, t) {
	return {
		eventId: En(1),
		runId: e,
		eventType: `run_created`,
		specVersion: t.specVersion ?? 9,
		createdAt: new Date(Tr$1(e) ?? Date.now()),
		eventData: {
			deploymentId: t.deploymentId,
			workflowName: t.workflowName,
			input: t.input,
			...t.executionContext ? { executionContext: t.executionContext } : {},
			...t.attributes ? { attributes: t.attributes } : {}
		}
	};
}
function Na(e) {
	return e ? {
		startedAt: new Date(e.event.createdAt),
		postSentAtMs: e.postSentAtMs,
		completedAtMs: e.completedAtMs
	} : void 0;
}
async function Pa(e) {
	let t = { handoff: !1 }, n = await Ia(e, t);
	return (t.exit !== void 0 || t.handoff) && (e.span?.setAttributes({
		...t.exit === void 0 ? {} : cr$1(t.exit.split(`:`, 1)[0] ?? t.exit),
		...lr$1(t.handoff)
	}), Xa.debug(`Spec 9 delivery ended early`, {
		workflowRunId: e.message.runId,
		exit: t.exit,
		handoff: t.handoff,
		deliveryCount: e.metadata.deliveryCount,
		attempt: e.metadata.attempt,
		messageId: e.metadata.messageId,
		requestId: e.requestId
	})), t.handoff && n === void 0 ? { timeoutSeconds: 0 } : n;
}
function Fa(e) {
	return e.reduce((e, t) => w(t) ? e : e + 1, 0);
}
async function Ia(n, r$1) {
	let { workflowCode: i, namespace: a, metadata: o, world: s, span: u, runLogger: _, workflowName: b, requestId: S, nextTraceCarrier: w$1, replayBudget: T, prefetchedRun: E, runSpecVersion: ne$2 } = n, { resumeTracking: O$1 } = n, { runId: A$1, stepId: j, stepName: M, deploymentMismatchRetryCount: N, runInput: P$1, hookInput: F$1, stepInput: ie$1, stepAttempt: ae, stepResent: oe, stepCreatedEventId: se, stepCreatedAt: I, runContext: ue, hookResumeTiming: R$2, wakeEventId: de, waitContinuation: z, completeWaits: pe, recovery: ge } = n.message, B = new Set(pe ?? []), be = o.messageId, xe = o.deliveryCount === void 0 ? void 0 : Math.min(o.deliveryCount, o.attempt), Se = o.deliveryCount !== 1, Ce = ge === !0 && !j, we = Cr({
		deliveryCount: o.deliveryCount,
		recovery: Ce
	}), Ee = o.deliveryCount, Oe = Tr({
		runId: A$1,
		messageId: be,
		invocationStartedAt: o.invocationStartedAt
	}), ke = {
		sent: 0,
		tooOld: 0
	}, Ae = () => u?.setAttributes({
		...dr$1(ke.sent),
		...fr$1(ke.tooOld),
		...Ce ? pr$1(!0) : {}
	}), je = (e) => {
		if (!we) return /* @__PURE__ */ new Set();
		let t = Sr({
			events: e,
			deliveryCount: Ee,
			nowMs: Date.now(),
			recovery: Ce,
			exclude: { has: (e) => Oe.sent.has(e) || Oe.tooOld.has(e) }
		});
		for (let e of t.tooOld) Oe.tooOld.add(e);
		return ke.tooOld += t.tooOld.length, t.tooOld.length > 0 && Xa.info(`Not re-sending step messages whose last send is past the re-send age bound`, {
			workflowRunId: A$1,
			correlationIds: t.tooOld.slice(0, 10),
			count: t.tooOld.length
		}), Oe.swept = !0, Ae(), new Set(t.resend);
	}, Me = (e) => {
		Oe.sent.add(e), ke.sent++, Ae();
	}, Fe = o.invocationStartedAt ?? Date.now(), Le = await wi$2(s, Fe), V$2 = (await s.getRuntimeDeadline?.())?.getTime(), H = V$2 === void 0 || Number.isNaN(V$2) ? void 0 : V$2 - Pr(), Be = 0, Ve = /* @__PURE__ */ new Set(), He = [], Ue = Ri$1.inert(), We = 0, Ge = !1, Ke = !1, qe = !1, Je, Ze, et = await ja$1((e) => {
		if (e && !Gi$1(e) && !Mi$1(e.executionContext)) return Ze !== e.workflowName && (Ze = e.workflowName, Je = ui$1(i, e.workflowName), Je.catch(() => {})), Je;
	}), nt = r(() => {
		let e = Bn(s, A$1);
		return e.catch(() => {}), e;
	}), rt, ft = (e) => {
		if (e && !Gi$1(e)) return rt ||= new pu(nt.value), rt;
	}, yt = (e) => {
		if (On(e) && `eventData` in e && e.eventData) {
			let t = e.eventData;
			ft(t), et(t);
		}
		rt?.prepareEvent(e);
	}, St$1 = /* @__PURE__ */ new Map(), wt = /* @__PURE__ */ new Set(), Et$1 = /* @__PURE__ */ new Map(), Dt = /* @__PURE__ */ new Map(), Ot$1 = /* @__PURE__ */ new Set(), At = /* @__PURE__ */ new Set(), Ft$2 = (e) => {
		(e.eventType === `run_completed` || e.eventType === `run_failed`) && ir(s, A$1);
		let t = e.correlationId;
		if (!t) return;
		let n = mr(e);
		if (n && !Dt.has(t) && Dt.set(t, e.eventId), e.eventType === `step_created` && n && !n.inline) St$1.set(t, {
			correlationId: t,
			stepName: n.stepName,
			stepCreatedEventId: e.eventId,
			stepCreatedAt: new Date(e.createdAt),
			input: e.eventData.input
		});
		else if (e.eventType === `step_retrying`) {
			let n = e.eventData;
			if (n.stepName === void 0) return;
			St$1.set(t, {
				correlationId: t,
				stepName: n.stepName,
				stepAttempt: (n.attempt ?? 1) + 1,
				...n.retryAfter === void 0 ? {} : { retryAfter: new Date(n.retryAfter) }
			});
		} else e.eventType === `step_completed` || e.eventType === `step_failed` ? St$1.delete(t) : e.eventType === `wait_created` || e.eventType === `rate_created` && e.eventData.acquireAt !== void 0 ? Et$1.set(t, e) : e.eventType === `wait_completed` || e.eventType === `rate_acquired` ? (Et$1.delete(t), At.add(t), dr(s, A$1, t)) : e.eventType === `rate_failed` && Et$1.delete(t);
	}, It = (e) => {
		St$1.delete(e), wt.add(e);
	}, Rt = Qr(), zt = () => {
		let e = new ni(s, A$1, {
			resend: {
				windowMs: 6e4,
				...H === void 0 ? {} : { deadlineMs: H }
			},
			stats: Rt
		});
		return e.onAccepted = Ft$2, e;
	}, K = zt(), Ut, Jt$1, Xt = kt(o.createdAt), an = Ot() && P$1 !== void 0 && Bi$1(P$1) && o.attempt === 1 && (o.deliveryCount ?? 1) === 1 && Xt && !j && !F$1 && !z;
	if (!Xt && P$1 !== void 0 && (o.deliveryCount ?? 1) === 1) {
		let e = o.createdAt === void 0 ? void 0 : Date.now() - o.createdAt.getTime();
		e !== void 0 && u?.setAttributes(ir$1(e)), Xa.info(`First orchestrator message is older than a first delivery can be; loading the log instead of taking the turbo path`, {
			workflowRunId: A$1,
			messageAgeMs: e,
			requestId: S
		});
	}
	u?.setAttributes(Kn(an));
	let sn$1 = Ot() && !an && P$1?.startHook !== void 0 && !E && o.attempt === 1 && (o.deliveryCount ?? 1) === 1 && Xt && !j && !F$1 && !z;
	sn$1 && u?.setAttributes(qn(!0));
	let ln$1, un, dn$1, fn, yn$2 = an && !Et(), bn$2 = async () => {
		await ln$1?.catch(() => {});
	}, q, kn, J = (e) => (kn?.covers(e) || (kn = new Ni(e)), kn), jn = () => {
		if (!q) return {};
		let e = J(q.events), t = Nn$2.size === 0 && Y.size === 0 ? e.maxSlot() : e.maxSlotExcept((e) => {
			if (Y.has(e)) return !0;
			let t = X(e.eventId);
			return t !== null && Nn$2.has(t);
		});
		return t === void 0 ? {} : { eventCount: t };
	}, Y = /* @__PURE__ */ new Set(), Mn = [], Nn$2 = /* @__PURE__ */ new Set(), X$1 = !1, zn = /* @__PURE__ */ new WeakSet(), Un = (e) => {
		for (let t of Y) if (t.eventId === e) return t;
	}, Wn = (e) => {
		X$1 = !0;
	}, Gn = (e, t) => {
		Q(q, `The event log is loaded to fold read events`);
		let { fold: n, displaced: r, complete: i } = Gi(e, Un);
		r && Wn(t);
		for (let e of n) yt(e);
		return J(q.events).merge(n), i;
	}, Zn = !1, er = /* @__PURE__ */ new Set(), tr = 0, nr = (e) => {
		let t = dn$1;
		if (t && t !== e ? (dn$1 = void 0, nr(t)) : t && (dn$1 = void 0), !q || !e.event) return;
		if (X$1) {
			Mn.push(e);
			return;
		}
		if (e.hasMore) {
			Zn = !0;
			return;
		}
		let n = e.event, r = (e.events ?? []).filter((e) => e.eventId !== n.eventId);
		if ([n, ...r].some((e) => Wi(e, Un))) {
			Wn(`response`), Mn.push(e);
			return;
		}
		let i = Math.max(J(q.events).maxSlot() ?? 0, yn$1(r) ?? 0), a = X(n.eventId);
		if (a !== null && a > i + 1) Zn = !0;
		else {
			a !== null && er.add(a);
			for (let e of r) yt(e);
			yt(n), J(q.events).merge([...r, n]);
		}
	}, lr = (e) => {
		for (let t of e.events ?? []) yt(t);
		return e.event && yt(e.event), e;
	}, ur = async (e, t) => {
		let n = await K.create(e, t?.eventCount === void 0 ? {
			...jn(),
			...t
		} : t);
		return nr(n), n;
	}, br = async (e, t) => Ue.withEventCreate({
		...jn(),
		resolveData: "skip-step-inputs",
		...t
	}, (t) => ur(e, t)), xr = async () => {
		let e = await K.exclusive(async () => {
			let e = await mn$1(A$1, void 0, {
				specVersion: 9,
				eventLimit: xi$1
			});
			return K.adoptSnapshot(ei(A$1, e)), e;
		});
		e.maxEvents !== void 0 && (Dr = xi$1(e.maxEvents)), Nr = e.stoppedAtEventLimit !== void 0;
		for (let t of e.events) yt(t);
		return Zn = !1, q = {
			events: e.events,
			cursor: e.cursor
		}, K.observeSlot(J(q.events).maxSlot() ?? 0), q;
	}, wr = async () => {
		if (Zn = !1, !q || q.cursor === null) return xr();
		Nr = !1;
		let e = q.cursor, t = await mi((t) => mn$1(A$1, e, {
			signal: t,
			specVersion: 9
		}), {
			timeoutMs: fi(),
			label: `Incremental event log read`,
			runId: A$1,
			onTimeout: (e) => K.noteWorldError(e)
		});
		for (let e of t.events) K.observeEvent(e);
		return Gn(t.events, `read`) && (q.cursor = t.cursor ?? q.cursor), q;
	}, $, Dr = xi$1(void 0), Nr = !1, Ir = -1, Vr, Hr, Ur = 0, Wr = async (e) => {
		let t = Ti$2(e);
		return t ? (ln$1 && await ln$1, await Ei$2({
			world: s,
			workflowRun: $,
			runId: A$1,
			workflowName: b,
			requestId: S,
			err: e,
			errorCode: t,
			logMessage: `Fatal runtime error during workflow setup`
		}), !0) : !1;
	}, Gr = async () => ({
		runId: A$1,
		traceCarrier: await w$1(),
		requestedAt: /* @__PURE__ */ new Date()
	}), Kr = async (e, t, n) => {
		let i = t !== void 0 && t > 0;
		!i && e === void 0 ? (await Jt$1?.(), r$1.handoff = !0) : await Fn(s, Xt$1(b, a), {
			...await Gr(),
			...e
		}, {
			specVersion: ne$2,
			...i ? { delaySeconds: t } : {},
			...n === void 0 ? {} : { idempotencyKey: n }
		});
	}, Yr = async (e, n, r, i) => {
		let { outcome: o, spanAttributes: c } = await Ai$1({
			world: s,
			run: e,
			workflowName: b,
			requestId: S,
			retryCount: N,
			beforeStop: r,
			writeEvent: i,
			isDeploymentUnavailableError: s.isDeploymentUnavailableError,
			reenqueue: async ({ deploymentId: e, specVersion: r, deploymentMismatchRetryCount: i, delaySeconds: o }) => {
				let c = await n();
				await Fn(s, Xt$1(b, a), {
					...c,
					deploymentMismatchRetryCount: i
				}, {
					deploymentId: e,
					specVersion: r ?? ne$2,
					delaySeconds: o,
					...c.stepId !== void 0 && c.stepName !== void 0 ? { retentionSeconds: sa(p(c.stepName)?.maxRetries ?? 3) } : {}
				});
			}
		});
		return c && u?.setAttributes(c), o;
	}, Xr = z?.resumeAtMs;
	if (z && Xr !== void 0) {
		let e = E;
		try {
			e ??= await s.runs.get(A$1, { resolveData: `none` });
		} catch (e) {
			if (!A.is(e)) throw e;
		}
		if (!e || dt(e.status)) return;
		let t = Date.now(), n = Ta({
			correlationId: z.correlationId,
			resumeAtMs: Xr,
			seconds: Math.max(0, Math.ceil((Xr - t) / 1e3)),
			nowMs: t,
			attempt: z.attempt,
			afterHopAtMs: z.hopAtMs
		});
		Xa.debug(`Wait timer hop; sending the next hop`, {
			workflowRunId: A$1,
			correlationId: z.correlationId,
			delaySeconds: n.delaySeconds,
			intermediate: n.waitContinuation.resumeAtMs !== void 0
		}), u?.setAttributes({
			...Xn(!0),
			...Zn$1(`hop`)
		}), await Kr({ waitContinuation: n.waitContinuation }, n.delaySeconds, n.idempotencyKey);
		return;
	}
	if (j && M) {
		let e = O$1;
		O$1 = void 0;
		try {
			return await ua({
				world: s,
				runId: A$1,
				workflowName: b,
				namespace: a,
				requestId: S,
				payload: {
					stepId: j,
					stepName: M,
					stepAttempt: ae,
					stepResent: oe,
					stepInput: ie$1,
					stepCreatedEventId: se,
					stepCreatedAt: I,
					runContext: ue
				},
				prefetchedRun: E,
				meta: o,
				resumeTracking: e,
				span: u,
				nextTraceCarrier: w$1,
				guardDeployment: async (e) => await Yr(e, async () => ({
					...await Gr(),
					stepId: j,
					stepName: M,
					...ae ? { stepAttempt: ae } : {},
					...oe ? { stepResent: oe } : {},
					...ie$1 ? { stepInput: ie$1 } : {},
					...se ? { stepCreatedEventId: se } : {},
					...I === void 0 ? {} : { stepCreatedAt: I },
					...ue ? { runContext: ue } : {},
					...R$2 ? { hookResumeTiming: R$2 } : {}
				})) === `continue`
			});
		} catch (e) {
			let t = Ti$2(e);
			if (!t) throw e;
			await Ei$2({
				world: s,
				workflowRun: $,
				runId: A$1,
				workflowName: b,
				requestId: S,
				err: e,
				errorCode: t,
				logMessage: `Fatal error while preparing background workflow step`
			});
			return;
		}
	}
	let Zr = () => {
		let e = de ? X(de) : null, t = e !== null && pr(s, A$1, e);
		return t && u?.setAttributes(tr$1(!0)), t;
	};
	if (!P$1 && !F$1 && ar(s, A$1)) {
		u?.setAttributes({
			...Xn(!0),
			...Zn$1(`terminal`)
		}), Xa.debug(`Run already ended in this process; acknowledging without a read`, { workflowRunId: A$1 });
		return;
	}
	if ((!we || Oe.swept) && !P$1 && !F$1 && (!z || fr(s, A$1, z)) && B.size === 0 && or(s, A$1) && !Zr()) {
		let e = (await s.events.list({
			runId: A$1,
			pagination: {
				sortOrder: `desc`,
				limit: 1
			},
			resolveData: `none`,
			specVersion: 9
		})).data[0]?.eventId, t = e === void 0 ? void 0 : X(e) ?? void 0;
		if (cr({
			world: s,
			runId: A$1,
			tailSlot: t,
			nowMs: Date.now()
		})) {
			u?.setAttributes({
				...Xn(!0),
				...Zn$1(`tail`)
			}), Xa.debug(`Nothing new since the last consumed position; acknowledging without a replay`, {
				workflowRunId: A$1,
				tailSlot: t
			});
			return;
		}
	}
	for (;;) try {
		let e = await ui();
		if (await ln$1?.catch(() => {}), fn) throw fn.error;
		return Rr(A$1), e;
	} catch (e) {
		let t = fn ? fn.error : e;
		if (Jr.is(t) || K.isSuperseded) {
			sr(s, A$1), Xa.info(`Orchestrator write refused by the in-band fence; sending the messages its own writes owe and redelivering the message`, {
				workflowRunId: A$1,
				loopIteration: Be,
				unsentStepMessages: St$1.size,
				expectedSeqInBand: K.expectedSeqInBand
			}), u?.setAttributes(nr$1(!0));
			let e = Lr(A$1);
			if (zr(e)) {
				let t = K.stopCause;
				Xa.warn(`Orchestrator writes of this run keep being refused by the in-band fence`, {
					workflowRunId: A$1,
					consecutiveRefusals: e,
					deliveryCount: xe,
					expectedSeqInBand: K.expectedSeqInBand,
					refusalSeq: t?.seq,
					refusalSeqInBand: t?.seqInBand
				}), u?.setAttributes(ur$1(e));
			}
			return r$1.exit = `superseded:${t?.message?.slice(0, 200)}`, await Ut?.(), r$1.handoff = !1, { timeoutSeconds: 1 };
		}
		if (!fn && (Fi.is(t) || Fi.is(K.stopCause))) {
			sr(s, A$1), await K.idle();
			let e = Fi.is(t) ? t.reason : K.stopCause.reason;
			if (await Ut?.(), We >= 1) {
				Xa.info(`Run-ahead stopped again after a restart in place; handing the run to the next delivery`, {
					workflowRunId: A$1,
					reason: e,
					runAheadRestarts: We
				}), r$1.exit = `run-ahead-stop-handoff:${e}`, r$1.handoff = !0;
				return;
			}
			We++, Xa.info(`Run-ahead stopped before writing from a speculative state; continuing in place from a fresh load`, {
				workflowRunId: A$1,
				reason: e,
				runAheadRestarts: We
			}), r$1.exit = `run-ahead-restart:${e}`, ai();
			continue;
		}
		if (ii(t)) {
			sr(s, A$1), await Ut?.(), Xa.info(`run_started conflicted with an earlier start of the run; continuing in place from a full load`, {
				workflowRunId: A$1,
				turbo: an,
				code: t.code,
				deliveryCount: o.deliveryCount,
				requestId: S
			}), u?.setAttributes(rr$1(!0)), r$1.exit = `start-conflict-restart`, Ge = !0, ai();
			continue;
		}
		if (fn) {
			if (Vi$1(t, P$1, A$1, u)) return;
			if (R.is(t)) {
				Xa.info(`Run already finished during setup, skipping`, {
					workflowRunId: A$1,
					message: t.message
				});
				return;
			}
			if (ln$1 = void 0, await Wr(t)) return;
		}
		throw t;
	}
	function ri() {
		we || Ke || P$1 === void 0 || o.deliveryCount !== 1 || (we = !0, Ee = void 0, u?.setAttributes(ar$1(!0)), Xa.info(`First delivery found the run already started by an earlier delivery of its message; re-sending what that delivery may have left unsent`, {
			workflowRunId: A$1,
			requestId: S
		}));
	}
	function ii(e) {
		return Ge ? !1 : fn ? F.is(fn.error) : qe ? F.is(e) : L$1(e);
	}
	function ai() {
		K = zt(), q = void 0, Y.clear(), Nn$2.clear(), Mn.length = 0, X$1 = !1, Zn = !1, tr = 0, an = !1, sn$1 = !1, qe = !1, yn$2 = !1, dn$1 = void 0, fn = void 0, un = void 0, ln$1 = void 0, Ut = void 0, Jt$1 = void 0;
	}
	function oi() {
		return {
			eventType: `run_started`,
			specVersion: P$1?.specVersion ?? 9,
			...P$1 ? { eventData: {
				input: P$1.input,
				deploymentId: P$1.deploymentId,
				workflowName: P$1.workflowName,
				executionContext: P$1.executionContext,
				attributes: P$1.attributes,
				allowReservedAttributes: P$1.allowReservedAttributes,
				dynamicWorkflowCode: P$1.dynamicWorkflowCode,
				dynamicWorkflowCodeRef: P$1.dynamicWorkflowCodeRef,
				encryptionPublicKey: P$1.encryptionPublicKey,
				startHook: P$1.startHook
			} } : {}
		};
	}
	function si(e) {
		K.adoptSnapshot({
			seq: 1,
			seqInBand: 1
		}), q = {
			events: [Ma(A$1, e)],
			cursor: null
		}, u?.addEvent(`workflow.run_started.create.start`, { "workflow.run_started.skip_preload": !0 });
		let t = K.createRequired(oi(), {
			requestId: S,
			skipPreload: !0,
			resolveData: "skip-step-inputs"
		});
		return un = t, ln$1 = t.then((e) => {
			dn$1 = e, Ke = !0;
			let t = xi$1(e.maxEvents);
			t !== void 0 && (Dr = t);
		}, (e) => {
			throw fn = { error: e }, e;
		}), ln$1.catch(() => {}), ci(e);
	}
	function ci(e) {
		let t = /* @__PURE__ */ new Date();
		return {
			runId: A$1,
			status: `running`,
			deploymentId: e.deploymentId,
			workflowName: e.workflowName,
			specVersion: e.specVersion,
			executionContext: e.executionContext,
			input: e.input,
			...e.dynamicWorkflowCode ? { dynamicWorkflowCode: e.dynamicWorkflowCode } : {},
			attributes: e.attributes ?? {},
			startedAt: t,
			createdAt: t,
			updatedAt: t
		};
	}
	function li(e) {
		return Yr(e, async () => ({
			...await Gr(),
			...F$1 ? { hookInput: F$1 } : {},
			...R$2 ? { hookResumeTiming: R$2 } : {}
		}), void 0, ur);
	}
	async function ui() {
		let e;
		if (an && P$1) {
			e = si(P$1);
			try {
				et(P$1), ft(P$1);
				for (let e of q?.events ?? []) yt(e);
			} catch (e) {
				if (!await Wr(e)) throw e;
				return;
			}
			if (Hr = +e.startedAt, O$1 && (O$1.setupSource = `run_started`), await Yr(e, Gr, bn$2, ur) !== `continue`) return;
		} else {
			if (sn$1 && P$1) K.adoptSnapshot({
				seq: 1,
				seqInBand: 1
			}), q = {
				events: [Ma(A$1, P$1)],
				cursor: null
			}, e = ci(P$1);
			else {
				let [t, n] = await Promise.allSettled([xr(), E ?? s.runs.get(A$1, { resolveData: `none` })]);
				if (e = n.status === `fulfilled` ? n.value : void 0, !e) {
					if (!P$1) throw n.status === `rejected` ? n.reason : new O(`Workflow run "${A$1}" not found`);
					q = {
						events: [],
						cursor: null
					}, K.hasSnapshot || K.adoptSnapshot(ti);
				} else if (t.status === `rejected`) try {
					let e = t.reason;
					if (!A.is(e) && !(x.is(e) && e.status === 404)) throw e;
					u?.addEvent(`workflow.replay.load.not_found_retry`), await xr();
				} catch (t) {
					if ($ ??= e, await Wr(t)) return;
					throw t;
				}
			}
			if (e && dt(e.status)) {
				Xa.info(`Workflow already completed or failed, skipping`, {
					workflowRunId: A$1,
					status: e.status
				});
				return;
			}
			if (e && await vi$1({
				world: s,
				message: n.message,
				metadata: o,
				run: e,
				singleOrchestrator: !0
			}) || (Q(q, `The event log is loaded before setup`), e && !sn$1 && await li(e) !== `continue`)) return;
			if (Nr) return $ ??= e, await pi(di(q.events), ``);
			if (q.events.some((e) => e.eventType === `run_started`)) {
				ri();
				try {
					Hi$1(P$1, e ?? { runId: A$1 }, u, `run_load`);
				} catch (e) {
					if (!await Wr(e)) throw e;
					return;
				}
				O$1 && (O$1.setupSource = `event_load`);
			} else {
				try {
					et(P$1), ft(P$1), u?.addEvent(`workflow.run_started.create.start`, { "workflow.run_started.skip_preload": sn$1 });
					let t = await br(oi(), {
						requestId: S,
						...sn$1 ? { skipPreload: !0 } : {}
					});
					Hi$1(P$1, t.run ?? { runId: A$1 }, u), Ke = !0, e = t.run ?? e, Dr = xi$1(t.maxEvents), Hr = Date.now(), O$1 && (O$1.setupSource = `run_started`);
				} catch (e) {
					if (Vi$1(e, P$1, A$1, u)) return;
					if (sn$1 && (Jr.is(e) || K.isSuperseded)) return u?.setAttributes(Jn(`fence`)), Xa.info(`Start Hook first delivery: run_started refused, setting up again from a full load`, {
						workflowRunId: A$1,
						reason: `fence`,
						message: e instanceof Error ? e.message : String(e)
					}), ai(), await ui();
					if (sn$1 && F.is(e)) throw qe = !0, u?.setAttributes(Jn(`conflict`)), e;
					if (L$1(e)) throw e;
					if (F.is(e) || R.is(e)) {
						sn$1 && u?.setAttributes(Yn(!0)), Xa.info(`Run already finished during setup, skipping`, {
							workflowRunId: A$1,
							message: e.message
						});
						return;
					}
					if (!await Wr(e)) throw e;
					return;
				}
				if (sn$1 && Zn && (u?.setAttributes(Jn(`report`)), Xa.info(`Start Hook first delivery: run_started report incomplete, loading the log`, {
					workflowRunId: A$1,
					reason: `report`
				})), (!sn$1 || Zn) && await xr(), sn$1 && e && await li(e) !== `continue`) return;
			}
		}
		Q(e, `Workflow run must be loaded before replay`), Q(q, `The event log is loaded before replay`), Vr = q.events.every((e) => e.eventType === `run_created` || e.eventType === `run_started` || e.eventType === `attr_set` || w(e));
		let l = q.events.find(On), d = l && `eventData` in l ? l.eventData?.input : void 0, f;
		try {
			f = d === void 0 ? an && P$1 ? P$1.input : (await s.runs.get(A$1, { resolveData: `all` })).input : d;
		} catch (e) {
			if (!await Wr(e)) throw e;
			return;
		}
		let v = q.events.find((e) => e.eventType === `run_started`);
		$ = {
			...e,
			input: f,
			status: `running`,
			output: void 0,
			error: void 0,
			completedAt: void 0,
			startedAt: e.startedAt ?? v?.createdAt ?? /* @__PURE__ */ new Date()
		}, Ir = +$.startedAt, et($);
		let y = $;
		if (Ut = () => pr(y), Jt$1 = Un, u?.setAttributes({
			...yn(`running`),
			...bn(Ir)
		}), F$1 && !q.events.some((e) => e.eventType === `hook_received` && e.resumeId === F$1.resumeId)) {
			let e;
			try {
				e = new Date(g(F$1.resumeId));
			} catch {
				e = void 0;
			}
			try {
				await br({
					eventType: `hook_received`,
					specVersion: 9,
					correlationId: F$1.hookId,
					eventData: {
						token: F$1.token,
						payload: F$1.payload
					}
				}, {
					requestId: S,
					occurredAt: e,
					resumeId: F$1.resumeId,
					resumePayloadDigest: F$1.payloadDigest
				}), u?.setAttributes(Si$1(!0));
			} catch (e) {
				if (P.is(e) || R.is(e)) return;
				throw e;
			}
			await wr();
		}
		let x$1;
		try {
			x$1 = await Di$2(i, $, () => nt.value, s, async () => {});
		} catch (e) {
			if (!await Wr(e)) throw e;
			return;
		}
		let te = x$1.code, ne$1 = x$1.dynamicWorkflow;
		ne$1 && (u?.setAttributes({
			...Cn(!0),
			...Nn(ne$1.sourceHash)
		}), _.info(`Executing stored dynamic workflow code`, { sourceHash: ne$1.sourceHash }));
		let re$1 = ne$1 && !Gi$1($) ? di$1(te, $.workflowName) : void 0;
		if (Gi$1($)) {
			let { runWorkflowWithQuickJS: e } = await import("./_18.mjs");
			try {
				let t = await e({
					workflowCode: te,
					workflowName: b,
					workflowRun: $,
					preloadedEvents: q.events,
					preloadedEventsComplete: !0,
					preloadedCursor: q.cursor,
					runInput: P$1,
					parentSpan: u,
					maxEventsLimit: Dr,
					namespace: a,
					nextTraceCarrier: w$1,
					waitContinuation: z,
					deliveryAttempt: xe,
					armsNearDueWaits: Se,
					ownerMessageId: be,
					stepResends: je,
					onStepResent: Me,
					recovery: Ce,
					inlineDeadlineMs: Fe + Le,
					continueInNextDelivery: () => (r$1.exit = `quickjs-continue`, Kr()),
					requestId: S,
					writer: K,
					runAheadDepth: Bi(s) || We > 0 ? 0 : Nt$1(),
					onStepMessageSent: It,
					onWaitTimerSent: (e) => Ot$1.add(e),
					completedWaits: At,
					...B.size > 0 ? { wakeUpWaits: B } : {},
					...un && ln$1 ? { turbo: {
						runStarted: un,
						runReadyBarrier: ln$1,
						optimistic: yn$2
					} } : {}
				});
				t?.timeoutSeconds !== void 0 && await Kr(void 0, t.timeoutSeconds);
				return;
			} catch (e) {
				if (Jr.is(e) || fn || xt(e) || Nn$1(e) || Fi.is(e) || Fi.is(K.stopCause)) throw e;
				return await pi(e, te);
			}
		}
		let j = null, M = /* @__PURE__ */ new Set(), N = /* @__PURE__ */ new Map(), ie = /* @__PURE__ */ new Set(), ae = /* @__PURE__ */ new Map(), oe = (e, t) => {
			if (!ie.has(e)) return !1;
			let n = ae.get(e);
			if (n === void 0) return !0;
			let r = t?.eventData?.attempt;
			return typeof r == `number` && r <= n;
		}, se = () => [...ie].filter((e) => oe(e)), I = (e) => {
			let t = X(e.eventId);
			return t !== null && er.has(t) || an && (e.eventType === `run_created` || e.eventType === `run_started`) || e.eventType.startsWith(`step_`) && e.correlationId !== void 0 && oe(e.correlationId, e) ? !0 : q?.events.some((t) => t.eventId === e.eventId) ?? !1;
		}, ce = [], L = 0, le = /* @__PURE__ */ new Set(), ue = /* @__PURE__ */ new Set(), R$3, de = (e) => {
			let t = e.then(() => {}, (e) => {
				R$3 ??= e, Ee();
			});
			le.add(t), t.then(() => le.delete(t));
		}, fe, pe = [], me = [], ge, _e, ve = !1, ye = !1, we, Ee = () => {
			ye = !0;
			let e = we;
			we = void 0, e?.();
		}, De = () => {
			if (me.length === 0) return;
			let e = me.splice(0);
			for (let t of e) K.observeEvent(t), Ft(t, `live feed`);
			X$1 || Gn(e, `feed`);
		}, Oe = () => {
			if (q && (dn$1 && nr(dn$1), De(), pe.length > 0)) {
				let e = pe.splice(0);
				e.sort((e, t) => (X(e.event?.eventId ?? ``) ?? 0) - (X(t.event?.eventId ?? ``) ?? 0));
				for (let t of e) nr(t);
			}
		}, ke = async () => {
			if (ye) {
				ye = !1;
				return;
			}
			let e = q ? yr(q.events) : {}, t = e.nextTimerAtMs === void 0 ? void 0 : Math.max(0, e.nextTimerAtMs - Date.now()), n;
			await new Promise((e) => {
				we = e, t !== void 0 && (n = setTimeout(e, t));
			}), n && clearTimeout(n), we = void 0, ye = !1;
		}, Ae = () => {
			if (ge || !q) return;
			ge = new ji(s, A$1, {
				afterSlot: jn().eventCount ?? 0,
				cursor: q.cursor,
				pollIntervalMs: gi(),
				feedPollIntervalMs: vi(),
				onEvents: (e) => {
					me.push(...e), Ee();
				},
				onFeedDown: Ee,
				onWorldError: (e) => K.noteWorldError(e)
			}), ge.start();
			let e = ge;
			_e = K.addCommitListener(() => e.noteActivity());
		}, Ne = async () => {
			for (; N.size > 0;) await Promise.allSettled([...N.values()]);
			for (; le.size > 0;) await Promise.allSettled([...le]);
			if (await Wt(), _e?.(), _e = void 0, ge?.stop(), ge = void 0, R$3 !== void 0) throw R$3;
		}, Pe = (e) => e.some((e) => {
			let t = X(e.eventId);
			return t !== null && t > tr && !er.has(t) && !Nn$2.has(t) && e.eventType !== `noop`;
		}), Ie = Bi(s) || We > 0 ? 0 : Nt$1(), Re = () => new Set([...V$1.values()].flatMap((e) => (e.event.eventType === `step_completed` || e.event.eventType === `step_failed`) && e.event.correlationId ? [e.event.correlationId] : [])), ze = (e = []) => {
			if (X$1 || H !== void 0 || K.isStopped) return !1;
			let t = Re();
			for (let n of e) t.add(n);
			return t.size <= Ie;
		}, V$1 = /* @__PURE__ */ new Map(), H, Ge = /* @__PURE__ */ new Map(), Je = /* @__PURE__ */ new Map(), Ye = /* @__PURE__ */ new Set(), Ze, ot = (e) => {
			Ge.set(e, (Ge.get(e) ?? 0) + 1), W$1.contextsMax = Math.max(W$1.contextsMax, Ge.size);
			for (let t of e.sensitiveHookIds) Ye.add(t);
			let t = !1;
			return () => {
				if (t) return;
				t = !0;
				let n = (Ge.get(e) ?? 0) - 1;
				n > 0 ? Ge.set(e, n) : Ge.delete(e);
			};
		}, W$1 = {
			runAhead: 0,
			drained: 0,
			depthCap: 0,
			failureStops: 0,
			hazardStops: 0,
			repairs: 0,
			repairsByCause: {
				feed: 0,
				outcome: 0,
				creation: 0,
				response: 0,
				read: 0
			},
			repairMs: 0,
			repairsRetained: 0,
			repairReads: 0,
			contextsMax: 0
		}, gt = (e) => {
			X$1 || (X$1 = !0, W$1.repairs++, W$1.repairsByCause[e]++, Mt());
		};
		Wn = gt;
		let bt = () => Ui({
			predicted: K.predictNextSlot(),
			heldMaxSlot: q ? J(q.events).maxSlot() : void 0,
			unconfirmedSlots: Nn$2
		}), G = {
			inert: 0,
			observedHook: 0,
			unknownHook: 0,
			abortSignal: 0,
			systemHook: 0,
			externalStep: 0,
			waitDue: 0
		}, Mt = () => {
			u?.setAttributes({
				"workflow.out_of_band.inert_boundaries": G.inert,
				"workflow.out_of_band.observed_hook_boundaries": G.observedHook,
				"workflow.out_of_band.unknown_hook_boundaries": G.unknownHook,
				"workflow.out_of_band.abort_signal_boundaries": G.abortSignal,
				"workflow.out_of_band.system_hook_boundaries": G.systemHook,
				"workflow.out_of_band.external_step_boundaries": G.externalStep,
				"workflow.out_of_band.wait_due_boundaries": G.waitDue,
				"workflow.run_ahead.depth": Ie,
				"workflow.run_ahead.boundaries": W$1.runAhead,
				"workflow.run_ahead.drained_boundaries": W$1.drained,
				"workflow.run_ahead.depth_cap_steps": W$1.depthCap,
				"workflow.run_ahead.failure_stops": W$1.failureStops,
				"workflow.run_ahead.hazard_stops": W$1.hazardStops,
				"workflow.run_ahead.repairs": W$1.repairs,
				"workflow.run_ahead.repairs.feed": W$1.repairsByCause.feed,
				"workflow.run_ahead.repairs.outcome": W$1.repairsByCause.outcome,
				"workflow.run_ahead.repairs.creation": W$1.repairsByCause.creation,
				"workflow.run_ahead.repairs.response": W$1.repairsByCause.response,
				"workflow.run_ahead.repairs.read": W$1.repairsByCause.read,
				"workflow.run_ahead.repair_ms": W$1.repairMs,
				"workflow.run_ahead.repairs_retained": W$1.repairsRetained,
				"workflow.run_ahead.repair_reads": W$1.repairReads,
				"workflow.run_ahead.contexts_max": W$1.contextsMax
			});
		};
		function Ft(e, t) {
			if (V$1.size === 0) return;
			let n = [...Ge.keys()], r = Ii(e, {
				sensitiveHookIds: { has: (e) => n.some((t) => t.sensitiveHookIds.has(e)) },
				selfStepIds: { has: (e) => oe(e) || !ae.has(e) && n.some((t) => t.selfStepIds.has(e)) }
			}, (e) => Vt(e) || e.eventType.startsWith(`step_`) && e.correlationId !== void 0 && oe(e.correlationId, e));
			if (!r) return;
			W$1.hazardStops++, Mt(), _.error(`Run-ahead stopped: an event that could change the workflow landed below a speculative write`, {
				possibleLogCorruption: !0,
				reason: r,
				source: t,
				eventType: e.eventType,
				eventId: e.eventId,
				correlationId: e.correlationId,
				speculativeSlots: [...Nn$2]
			});
			let i = new Fi(r);
			K.stopDecisions(i, Bt), H ??= i, Ee();
		}
		let zt = /* @__PURE__ */ new Set();
		function Bt(e) {
			return e.every((e) => {
				if (e.eventType !== `step_completed` && e.eventType !== `step_failed` && e.eventType !== `step_retrying`) return !1;
				let t = e.correlationId;
				if (t === void 0) return !1;
				if (zt.has(t)) return !0;
				let n = (e) => e?.eventType === `step_started` && e.correlationId === t && !Y.has(e);
				return (q?.events.some(n) ?? !1) || pe.some((e) => n(e.event)) || Mn.some((e) => n(e.event));
			});
		}
		function Vt(e) {
			let t = X(e.eventId);
			if (t !== null && Nn$2.has(t)) {
				let n = V$1.get(t)?.event;
				return n !== void 0 && n.eventType === e.eventType && n.correlationId === e.correlationId;
			}
			return t !== null && er.has(t) ? !0 : q?.events.some((t) => t.eventId === e.eventId) ?? !1;
		}
		async function Wt() {
			for (; V$1.size > 0;) await Promise.allSettled([...V$1.values()].map((e) => e.settled));
		}
		async function Gt() {
			let e = K.hasQueuedWork || V$1.size > 0;
			Xa.debug(`World error; draining queued in-band writes before deciding more`, {
				workflowRunId: A$1,
				queuedWrites: K.hasQueuedWork,
				speculativeWrites: V$1.size,
				inlineStepsRunning: N.size
			}), T.pause();
			try {
				await K.drain(Wt);
			} finally {
				T.resume();
			}
			return u?.setAttributes($r(Rt)), e;
		}
		async function Kt() {
			if (await Wt(), H !== void 0) throw H;
			return K.assertActive(), Ge.clear(), X$1 ? `repair` : `clean`;
		}
		async function qt() {
			if (X$1) {
				if (await Wt(), H !== void 0) throw H;
				await Yt();
			}
		}
		async function Yt() {
			let e = Date.now();
			if (await K.idle(), await Wt(), X$1 = !1, Nn$2.clear(), Q(q, `The event log is loaded to repair run-ahead`), Y.size > 0) for (let e = q.events.length - 1; e >= 0; e--) Y.has(q.events[e]) && q.events.splice(e, 1);
			Y.clear();
			let t = [...Mn.splice(0), ...pe.splice(0)], n = !0;
			for (let e of t) {
				if (e.hasMore) {
					n = !1;
					continue;
				}
				let t = [...e.events ?? [], ...e.event ? [e.event] : []];
				for (let e of t) yt(e);
				if (e.event) {
					let t = X(e.event.eventId);
					t !== null && er.add(t);
				}
				J(q.events).merge(t);
			}
			let r = !n || J(q.events).slotGap() !== void 0;
			if (r && (W$1.repairReads++, await wr()), qi(Je) && (j = null), j) {
				let e = new Set(Ye);
				Ze = {
					aliases: new Map(Je),
					admitBelow: (t) => Li(t, e)
				};
			}
			Xa.debug(`Run-ahead repaired`, {
				workflowRunId: A$1,
				writes: t.length,
				readLog: r,
				rebased: Ze !== void 0
			}), Je.clear(), Ye.clear(), W$1.repairMs += Date.now() - e, Mt();
		}
		function Xt(e, t, n) {
			let r = /* @__PURE__ */ new Date(), i = bt(), a = {
				...e,
				runId: A$1,
				eventId: En(i),
				createdAt: r
			};
			Nn$2.add(i), Y.add(a), zn.add(a);
			let o = ot(n), c = K.createAhead(e, {
				...t,
				...jn(),
				resolveData: "skip-step-inputs",
				occurredAt: r
			}, (e) => {
				let t = e.event;
				for (let t of e.events ?? []) Ft(t, `skipped-slot report`);
				if (!t || +new Date(t.createdAt) != +r) throw Vi(s), new Fi(`the World does not record an in-band write at its occurredAt`);
				X(t.eventId) !== i && (Je.set(a.eventId, t.eventId), gt(`outcome`));
			}).then((e) => {
				o(), Nn$2.delete(i), V$1.delete(i), X$1 ? Mn.push(e) : (Y.delete(a), pe.push(e)), Ee();
			}, (e) => {
				o(), V$1.delete(i), H === void 0 && (W$1.failureStops++, Mt()), H ??= e, Ee();
			});
			return V$1.set(i, {
				event: a,
				settled: c
			}), { event: a };
		}
		function Zt(e, t) {
			Q(q, `The event log is loaded to run ahead`);
			let n = /* @__PURE__ */ new Date(), r = bt(), i = e.map((e, t) => ({
				...e,
				runId: A$1,
				eventId: En(r + t),
				createdAt: n
			})), a = ot(t), o = Date.now(), c = (t) => {
				for (let e of t.events ?? []) Ft(e, `skipped-slot report`);
				t.results.forEach((t, a) => {
					if (t.error === void 0 && t.event.eventType === `step_started` && t.event.correlationId && zt.add(t.event.correlationId), t.error !== void 0) throw new Fi(`a speculative ${e[a]?.eventType} was refused (${t.status}: ${t.message})`);
					if (+new Date(t.event.createdAt) != +n) throw Vi(s), new Fi(`the World does not record an in-band write at its occurredAt`);
					if (X(t.event.eventId) !== r + a) {
						let e = i[a];
						e && Je.set(e.eventId, t.event.eventId), gt(`creation`);
					}
				});
			}, l = K.createBatchAhead(e.map((e) => ({
				event: e,
				occurredAt: n,
				...e.eventType === `step_started` ? { computeInstanceId: on() } : {}
			})), {
				...jn(),
				...S ? { requestId: S } : {}
			}, c).then((e) => {
				a(), i.forEach((e, t) => {
					Nn$2.delete(r + t), V$1.delete(r + t);
				});
				{
					let t = [], n = !0;
					for (let r of e.results) r.error === void 0 && (t.push({
						event: r.event,
						...n ? {
							events: e.events,
							hasMore: e.hasMore
						} : {}
					}), n = !1);
					if (X$1) Mn.push(...t);
					else {
						for (let e of i) Y.delete(e);
						pe.push(...t);
					}
				}
				Ee();
			}, (e) => {
				a(), i.forEach((e, t) => {
					V$1.delete(r + t);
				}), H === void 0 && (W$1.failureStops++, Mt()), H ??= e, Ee();
			}), u = /* @__PURE__ */ new Map();
			return i.forEach((e, t) => {
				Nn$2.add(r + t), Y.add(e), zn.add(e), V$1.set(r + t, {
					event: e,
					settled: l
				}), yt(e), e.eventType === `step_started` && e.correlationId && u.set(e.correlationId, {
					event: e,
					postSentAtMs: o,
					completedAtMs: o
				});
			}), J(q.events).merge(i), u;
		}
		let Qt = Fe + Le, tn = Pr(), nn = new Ai(), rn = async (e) => {
			if (!s.events.subscribe || !q) return !1;
			let t = gr(q.events, e), n = Oi({
				work: t,
				nextWaitAtMs: yr(q.events).nextTimerAtMs,
				nowMs: Date.now(),
				capMs: Qt - tn
			});
			if (!n) return !1;
			let { untilMs: r } = n;
			if (Ae(), !ge?.isLive) return Xa.debug(`Not lingering: live event feed is down`, { workflowRunId: A$1 }), !1;
			n.forWait && (await ar(q.events), await An(q.events));
			let i = ki(n, t), a = Date.now(), o = () => {
				let e = Date.now() - a;
				return u?.setAttributes(nn.add(i, e)), e;
			};
			T.pause();
			try {
				for (;;) {
					let e = r - Date.now();
					if (e <= 0) break;
					let t;
					if (await Promise.race([ke(), new Promise((n) => {
						t = setTimeout(n, e);
					})]), clearTimeout(t), we = void 0, me.some((e) => !I(e)) || vr(q.events, Date.now(), B).length > 0) return Xa.debug(`Lingering delivery resumed`, {
						workflowRunId: A$1,
						kind: i,
						lingeredMs: o()
					}), !0;
					if (!ge?.isLive) return Xa.debug(`Lingering delivery ended: live event feed went down`, {
						workflowRunId: A$1,
						kind: i,
						lingeredMs: o()
					}), !1;
				}
			} finally {
				T.resume();
			}
			return Xa.debug(`Lingering delivery found no new work`, {
				workflowRunId: A$1,
				kind: i,
				lingeredMs: o()
			}), !1;
		}, on$2 = async () => {
			if (!q) return !1;
			let e = Ci();
			if (e <= 0) return !1;
			let t = Date.now(), n = Math.min(t + e, Qt - tn), r = _r(q.events).filter((e) => e.kind === `rate` && e.resumeAtMs > t && e.resumeAtMs + 15 <= n).map((e) => e.resumeAtMs);
			if (r.length === 0) return !1;
			let i = Math.min(...r) + 15;
			await ar(q.events), await An(q.events), s.events.subscribe && Ae(), Xa.debug(`Waiting in process for a rate limit slot`, {
				workflowRunId: A$1,
				waitMs: i - t
			}), T.pause();
			try {
				for (;;) {
					let e = i - Date.now();
					if (e <= 0) break;
					let n;
					await Promise.race([ke(), new Promise((t) => {
						n = setTimeout(t, e);
					})]), clearTimeout(n), we = void 0;
					let r = Date.now();
					if (me.some((e) => !I(e)) || vr(q.events, r, B).some((e) => e.kind !== `rate`)) {
						Xa.debug(`In-process rate limit wait ended early`, {
							workflowRunId: A$1,
							waitedMs: r - t
						});
						break;
					}
				}
			} finally {
				T.resume();
			}
			return !0;
		}, pn = (e) => {
			if (Dr === void 0) return;
			let t = Fa(e);
			if (t >= Dr) throw di(e);
			Pi$1({
				runId: A$1,
				workflowName: b,
				eventCount: t,
				limit: Dr,
				isQuickJS: !1
			});
		};
		try {
			for (;;) {
				if (Be++, Q(q, `The event log is loaded in the loop`), T.isExhausted()) {
					await ln({
						runId: A$1,
						workflowName: b,
						requestId: S,
						attempt: o.attempt,
						limitMs: T.configuredLimitMs,
						slotSnapshot: jn(),
						runSpecVersion: e.specVersion,
						writeEvent: (e, t) => ur(e, t)
					});
					return;
				}
				if (Date.now() >= Qt && N.size === 0) {
					Xa.info(`Invocation deadline reached, handing the run to the next delivery`, {
						workflowRunId: A$1,
						loopIteration: Be,
						elapsedMs: Date.now() - Fe
					}), r$1.exit = `deadline`, await Kr();
					return;
				}
				let t = 0;
				try {
					if (K.drainDue && await Gt(), await qt(), Oe(), await qt(), Zn && (await wr(), await qt()), Q(q, `The event log is loaded in the loop`), Ci$1(q.events, A$1)) {
						ir(s, A$1);
						return;
					}
					let e = vr(q.events, Date.now(), B);
					e.length > 0 && await or(Ar({
						openWaits: _r(q.events),
						completing: e.map((e) => e.correlationId)
					}).filter((e) => !Ot$1.has(e.correlationId)));
					let n = /* @__PURE__ */ new Map();
					for (let [t, r] of e.entries()) {
						if (r.kind === `rate` && !n.has(r)) for (let r of e.slice(t)) {
							if (r.kind !== `rate`) break;
							B.delete(r.correlationId);
							let e = cr(r);
							e.catch(() => {}), n.set(r, e);
						}
						B.delete(r.correlationId);
						let i = r.kind === `rate` ? await n.get(r) : await br({
							eventType: `wait_completed`,
							specVersion: 9,
							correlationId: r.correlationId,
							eventData: { resumeAt: r.resumeAt }
						}, { requestId: S });
						i !== void 0 && $n(J(q.events), lr(i)).type === `reload` && (j = null, await xr());
					}
					if (Q(q, `The event log is loaded in the loop`), e.length > 0 && await An(q.events, `other-chains`), V$1.size > 0 && (L > 0 || J(q.events).slotGap() !== void 0) && (await Kt() === `repair` && await Yt(), await K.idle(), Oe(), await qt()), J(q.events).slotGap() !== void 0) {
						let e = await Cn$1(A$1, {
							events: q.events,
							cursor: q.cursor
						}, { specVersion: 9 });
						if (e.log.events !== q.events && (j = null), q = {
							events: e.log.events,
							cursor: e.log.cursor
						}, e.gap !== void 0) throw new ne(`Event log for run ${A$1} has a hole at slot ${e.gap.firstMissingSlot}: ${e.gap.missingCount} of the ${e.gap.maxSlot} slots up to the log's maximum hold no event.`);
					}
					if (Ci$1(q.events, A$1)) {
						ir(s, A$1);
						return;
					}
					pn(q.events), Xa.debug(`Starting workflow execution`, {
						workflowRunId: A$1,
						loopIteration: Be,
						eventCount: q.events.length,
						executionMode: j ? `retained` : `replay`
					}), t = Date.now(), O$1 && (O$1.replayStartedAtMs ??= t);
					let r = ft($);
					Q(r, `Node workflow replay requires payload preparation`);
					let i = r.prewarm($, q.events);
					tr = J(q.events).maxSlot() ?? 0;
					let a = Ze;
					Ze = void 0;
					let o = j ? await pi$1(j, q.events, a) : { type: `replay` };
					a && o.type !== `replay` && (W$1.repairsRetained++, Mt());
					let c = j !== null && o.type !== `replay`;
					if (o.type === `replay`) {
						j = null;
						let e = et($);
						Q(e || re$1, `Node workflow replay requires compiled scripts`), o = await fi$1({
							workflowCode: te,
							workflowRun: $,
							events: q.events,
							encryptionKey: await nt.value,
							replayPayloadCache: r,
							...e ?? re$1 ? { compiledWorkflowScripts: await (e ?? re$1) } : {},
							worldCapabilities: s.capabilities,
							drainPendingQueue: Sa(s, (e, t) => ur(e, t)),
							startHook: hu({
								events: q.events,
								workflowRun: $,
								runInput: P$1
							})
						});
					}
					if (await i, o.type === `completed`) {
						Ue.activate();
						let e;
						try {
							e = await br({
								eventType: `run_completed`,
								specVersion: 9,
								eventData: { output: o.output }
							}, { requestId: S });
						} catch (e) {
							if (F.is(e) || R.is(e)) {
								Xa.info(`Tried completing workflow run, but run has already finished.`, {
									workflowRunId: A$1,
									message: e.message
								});
								return;
							}
							throw e;
						}
						ir(s, A$1);
						let t = e.run?.status;
						if (t !== void 0 && t !== `completed`) {
							Xa.info(`Run reached another terminal state first; not dispatching completion hooks`, {
								workflowRunId: A$1,
								status: t
							});
							return;
						}
						await on$1(s, e.run ?? $ ?? A$1, b), u?.setAttributes({ ...yn(`completed`) });
						return;
					}
					Ue.activate();
					let l = o.suspension;
					j = o.session, O$1 && l.stepCount > 0 && (O$1.nextStepEncounteredAtMs ??= Date.now());
					let d = eu(l.stepCount, l.hookCount, l.waitCount);
					if (d && Xa.debug(d), K.drainDue && await Gt()) {
						j = null, Ze = void 0;
						continue;
					}
					let f = await vn(l, $, q, Date.now() - t, c);
					if (f.type === `return`) return f.result;
					if (f.type === `reload-full`) {
						if (await Wt(), H !== void 0) throw H;
						X$1 ? await Yt() : (j = null, await xr());
					} else f.type === `reload` ? (f.retainSession || (j = null), await wr()) : f.retainSession || (j = null);
				} catch (e) {
					if (Jr.is(e) || K.isSuperseded || fn || Fi.is(e) || Fi.is(K.stopCause) || H !== void 0) throw e;
					if (xt(e) || Nn$1(e)) throw _.warn(`Transient world error during replay; redelivering via queue instead of failing the run`, {
						errorName: e instanceof Error ? e.name : `UnknownError`,
						errorMessage: e instanceof Error ? e.message : String(e),
						deliveryAttempt: o.attempt
					}), e;
					if (re.is(e)) {
						let t = Sr(e);
						if (t.type === `fail`) return await pi(t.error, te, {
							count: t.divergenceCount,
							eventIds: t.divergenceEventIds
						}, t.logFields);
						if (await Wt(), H !== void 0) throw H;
						X$1 && await Yt(), j = null, Ze = void 0, await xr();
						continue;
					}
					return t > 0 && Ue.activate(), await pi(e, te);
				}
			}
		} finally {
			await Ne();
		}
		async function vn(e, t, n, i, a) {
			let c = (t.specVersion ?? 0) >= 5, l = e.attributeCount > 0, d = n.events.slice(), f = e.items.filter((e) => e.type !== `step` && e.type !== `wait`), p = e.items.some((e) => e.type === `hook` && !e.hasCreatedEvent && e.hasConflictAwaiter === !0);
			if (H !== void 0) throw H;
			K.assertActive();
			let m = hr(d).filter((e) => e.runnableInline && !ie.has(e.correlationId)), h = !p && Fr({
				nowMs: Date.now(),
				deadlineMs: Qt,
				marginMs: tn
			}), g = h ? Math.max(0, Ct() - m.length - N.size) : 0, _ = e.items.flatMap((e) => e.type === `step` && !e.hasCreatedEvent ? [e.correlationId] : []), v = /* @__PURE__ */ new Set([
				...se(),
				...m.map((e) => e.correlationId),
				..._.slice(0, g)
			]), y = h && (m.length > 0 || g > 0 && _.length > 0), b = Ft$1(Date.now(), Qt), x$2 = Ii$1({
				items: e.items,
				observedHookIds: e.observedHookIds,
				selfExecutedStepIds: v,
				waitDue: _r(d).some((e) => e.resumeAtMs <= b) || e.items.some((e) => e.type === `wait` && +new Date(e.resumeAt) <= b)
			}), C;
			if (y && (x$2.inert ? G.inert++ : (x$2.observedHookCount > 0 && G.observedHook++, x$2.unknownHookCount > 0 && G.unknownHook++, x$2.abortSignalHookCount > 0 && G.abortSignal++, x$2.systemHookCount > 0 && G.systemHook++, x$2.externalStepCount > 0 && G.externalStep++, x$2.waitDue && G.waitDue++), Ie > 0 && x$2.inert ? (W$1.runAhead++, C = Ri({
				observation: x$2,
				hookItems: e.items.flatMap((e) => e.type === `hook` ? [e] : []),
				observedHookIds: e.observedHookIds,
				selfStepIds: v
			})) : Ie > 0 && W$1.drained++, Mt()), !x$2.inert && (V$1.size > 0 || X$1)) {
				if (await Kt() === `repair`) return await Yt(), {
					type: `continue`,
					retainSession: !1
				};
				if (Oe(), q && Pe(q.events)) return {
					type: `continue`,
					retainSession: !0
				};
			}
			let w;
			if (f.length > 0) try {
				w = await xa({
					suspension: Object.assign(Object.create(Object.getPrototypeOf(e)), e, {
						items: f,
						steps: f
					}),
					world: s,
					run: t,
					span: u,
					requestId: S,
					creatorMessageId: be,
					eventLog: n,
					replayRecoveryReporter: Ue,
					forceClaimVictimWakes: Ve,
					writeEvent: (e, t) => ur(e, t)
				});
			} catch (e) {
				if (Jr.is(e) || !W.is(e)) throw e;
				return {
					type: `return`,
					result: await pi(e, te)
				};
			}
			if (w && w.hookConflictCorrelationIds.length > 0) {
				let e = w.hookConflictCorrelationIds.filter((e) => !M.has(e));
				if (e.length > 0) {
					for (let t of e) M.add(t);
					return {
						type: `continue`,
						retainSession: !0
					};
				}
				return r$1.exit = `hook-conflict`, await Kr(), {
					type: `return`,
					result: void 0
				};
			}
			if (w && w.resolvedRateCorrelationIds.length > 0) {
				let e = w.resolvedRateCorrelationIds.filter((e) => !M.has(e));
				if (e.length > 0) {
					for (let t of e) M.add(t);
					return {
						type: `continue`,
						retainSession: !0
					};
				}
			}
			if (l) return {
				type: `reload`,
				retainSession: !0
			};
			if (w && w.awaitedHookCorrelationIds.length > 0) {
				let e = w.awaitedHookCorrelationIds.filter((e) => !M.has(e));
				if (e.length > 0) {
					for (let t of e) M.add(t);
					return {
						type: `continue`,
						retainSession: !0
					};
				}
			}
			let T = hr(d), ee = T.filter((e) => e.runnableInline && !ie.has(e.correlationId)), E = !p && Fr({
				nowMs: Date.now(),
				deadlineMs: Qt,
				marginMs: tn
			}), ne = E ? Math.max(0, Ct() - ee.length - N.size) : 0;
			yn$2 && e.items.some((e) => e.type !== `step` && e.type !== `attribute`) && (yn$2 = !1);
			let re = !1, k = await Br({
				suspension: e,
				run: t,
				writer: K,
				onCommitted: (e) => {
					re ? pe.push(e) : nr(e);
				},
				eventCount: () => jn().eventCount,
				encryptionKey: await nt.value,
				compression: c,
				creatorMessageId: be,
				inlineSlots: ne,
				requestId: S
			}), j = k.steps.every((e) => Ji(e.stepName)), P = yn$2 && E && j && k.steps.length > 0 && k.failedCount === 0 && k.waitCount === 0 && k.steps.every((e) => e.inline), F = k.steps.filter((e) => e.inline), ae = !P && yn$2 && E && k.failedCount === 0 && k.waitCount === 0 && F.length > 0 && F.length < k.steps.length && F.every((e) => Ji(e.stepName)), oe = (e) => e.createdSteps.flatMap((e) => e.inline ? [] : [{
				correlationId: e.correlationId,
				stepName: e.stepName,
				stepCreatedEventId: e.event?.eventId,
				...e.event ? { stepCreatedAt: new Date(e.event.createdAt) } : {},
				input: e.input
			}]), I, L, z;
			if (C !== void 0 && E && j && K.supportsBatch && k.steps.length > 0 && k.failedCount === 0 && k.waitCount === 0 && k.steps.every((e) => e.inline) && k.events.length <= 16 && k.events.reduce((e, t) => e + qr(t), 0) <= 524288 && ze(k.steps.slice(1).map((e) => e.correlationId)) && C) {
				let e = Zt(k.events, C);
				I = {
					createdSteps: [],
					failedStepCorrelationIds: /* @__PURE__ */ new Set(),
					createdWaits: [],
					serializationBlockerCount: k.serializationBlockerCount,
					serializationBlockers: k.serializationBlockers
				}, L = k.steps.map((t) => {
					let n = e.get(t.correlationId);
					return n ? {
						...t,
						started: n
					} : t;
				});
			} else if (P) {
				re = !0, z = k.commit().then((e) => {
					if (e.createdSteps.length < k.steps.length) throw new x(`A step_created of an inline step started ahead of its commit was not committed`, { status: 503 });
					return new Map(e.createdSteps.map((e) => [e.correlationId, e]));
				}), z.catch(() => {});
				let e = z.then(() => {}, () => {});
				le.add(e), e.then(() => le.delete(e)), I = {
					createdSteps: [],
					failedStepCorrelationIds: /* @__PURE__ */ new Set(),
					createdWaits: [],
					serializationBlockerCount: k.serializationBlockerCount,
					serializationBlockers: k.serializationBlockers
				}, L = k.steps;
			} else if (ae) {
				re = !0;
				let e = k.commitInChunks((e) => de(Dn(t, oe(e))));
				ue.add(e.queued), e.queued.then(() => ue.delete(e.queued)), de(e.first.then((e) => Dn(t, oe(e)))), de(e.rest), z = e.first.then((e) => {
					let t = new Map(e.createdSteps.flatMap((e) => e.inline ? [[e.correlationId, e]] : []));
					if (F.some((e) => !t.has(e.correlationId))) throw new x(`A step_started of an inline step started ahead of its commit was not committed`, { status: 503 });
					return t;
				}), z.catch(() => {}), I = {
					createdSteps: [],
					failedStepCorrelationIds: /* @__PURE__ */ new Set(),
					createdWaits: [],
					serializationBlockerCount: k.serializationBlockerCount,
					serializationBlockers: k.serializationBlockers
				}, L = F;
			} else if (K.supportsBatch && k.events.length > 16 && k.failedCount === 0 && k.waitCount === 0) {
				let e = k.commitInChunks((e) => de(Dn(t, oe(e))));
				ue.add(e.queued), e.queued.then(() => ue.delete(e.queued)), I = await e.first, re = !0, L = I.createdSteps.filter((e) => e.inline), de(e.rest);
			} else await Pn(k.events), I = await k.commit(), L = I.createdSteps.filter((e) => e.inline);
			if (I.failedStepCorrelationIds.size > 0) return {
				type: `reload`,
				retainSession: !1
			};
			let fe = I.serializationBlockerCount + (w?.serializationBlockerCount ?? 0), me = yi$1({
				suspension: e,
				serializationBlockerCount: fe,
				invocationContinuation: !0
			}), he = me.retain;
			me.retain || Xa.debug(`Retained VM not kept`, {
				workflowRunId: A$1,
				workflowVmRetentionReason: me.reason,
				...fe > 0 ? bi$1([...I.serializationBlockers, ...w?.serializationBlockers ?? []].slice(0, 5), fe) : {}
			});
			let ge = je(d), _e = [];
			for (let e of I.createdSteps) e.inline || _e.push({
				correlationId: e.correlationId,
				stepName: e.stepName,
				stepCreatedEventId: e.event?.eventId,
				...e.event ? { stepCreatedAt: new Date(e.event.createdAt) } : {},
				input: e.input
			});
			for (let e of T) ge.has(e.correlationId) && (wt.has(e.correlationId) || (Me(e.correlationId), _e.push({
				correlationId: e.correlationId,
				stepName: e.stepName,
				resent: !0,
				stepCreatedEventId: e.createdEventId,
				...e.createdAt ? { stepCreatedAt: e.createdAt } : {},
				...e.inline || e.starts > 0 ? { stepAttempt: e.starts + 1 } : {}
			})));
			let ve = E && (L.length > 0 || ee.length > 0), ye;
			!ve && _e.length > 0 && (ye = dn(O$1), ye && (O$1 = void 0));
			let B = [];
			if (E) {
				for (let e of L) {
					let t = Na(e.started), n = z;
					B.push({
						correlationId: e.correlationId,
						stepName: e.stepName,
						input: e.input,
						attempt: 1,
						...t ? { started: t } : {},
						...e.startRefusal ? { startRefusal: e.startRefusal } : {},
						...n ? { startAfter: ja(n.then((t) => {
							let n = t.get(e.correlationId);
							if (n?.startRefusal) throw n.startRefusal;
							return Na(n?.started);
						})) } : {}
					});
				}
				for (let e of ee) {
					e.starts > 0 && Xa.debug(`Re-running an open inline step`, {
						workflowRunId: A$1,
						correlationId: e.correlationId,
						starts: e.starts,
						messageId: o.messageId,
						deliveryCount: o.deliveryCount,
						attempt: o.attempt,
						requestId: S,
						loopIteration: Be
					});
					let t = d.find((t) => t.eventId === e.createdEventId), n = t?.eventType === `step_created` || t?.eventType === `step_started` ? t.eventData?.input : void 0;
					B.push({
						correlationId: e.correlationId,
						stepName: e.stepName,
						createdEventId: e.createdEventId,
						...n === void 0 ? {} : { input: n },
						attempt: e.starts + 1,
						...e.firstStartedAt ? { firstStartedAt: e.firstStartedAt } : {},
						...e.lastStartedAt ? { lastStartedAt: e.lastStartedAt } : {}
					});
				}
			}
			let xe = Dn(t, _e, void 0, ye);
			if (B.length > 0 && _e.length > 0 ? de(xe) : await xe, B.length > 0) {
				let n = Gi$2({
					events: d,
					invocationStartedClean: Vr === !0,
					runCreatedAtMs: Tr$1(A$1) ?? (an ? void 0 : +t.createdAt),
					runStartedReceivedAtMs: Hr,
					replayMs: i,
					preStepBlockingMs: Ur,
					preStepBlockingBeforeAttrMs: void 0,
					suspensionHasWaits: e.waitCount > 0,
					suspensionCreatedHooks: e.hookCount > 0,
					turbo: an,
					retained: a
				});
				Ur += w?.hookCreationMs ?? 0;
				let r = await xn(t, B, n, C);
				return r.type === `continue` ? {
					type: `continue`,
					retainSession: he
				} : r;
			}
			if (N.size > 0 || ce.length > 0) {
				let e = await Sn(t);
				return e.type === `continue` ? {
					type: `continue`,
					retainSession: he
				} : e;
			}
			for (; le.size > 0;) await Promise.allSettled([...le]);
			if (R$3 !== void 0) throw R$3;
			Oe();
			let Se = I.createdSteps.length > 0 || I.createdWaits.length > 0 || w !== void 0 && f.length > 0;
			if (V$1.size > 0 || X$1) {
				if (await Kt() === `repair`) return await Yt(), {
					type: `continue`,
					retainSession: !1
				};
				Oe();
			}
			return Se && await wr(), Q(q, `The event log is loaded on suspend`), q.events.some((e) => {
				let t = X(e.eventId);
				return t !== null && t > tr && !er.has(t) && e.eventType !== `noop`;
			}) ? {
				type: `continue`,
				retainSession: !1
			} : await on$2() || await rn(e.observedHookIds) ? {
				type: `continue`,
				retainSession: he
			} : (await ar(q.events), await An(q.events), rr(s, A$1, {
				slot: J(q.events).maxSlot() ?? 0,
				...yr(q.events)
			}), {
				type: `return`,
				result: void 0
			});
		}
		async function xn(e, n, r, i) {
			Q(q, `The event log is loaded for inline steps`);
			let a = yn$2 || i !== void 0;
			Ae();
			let o = O$1;
			O$1 = void 0;
			let c = await nt.value, l = !0;
			for (let u of n) {
				if (ie.has(u.correlationId)) continue;
				ie.add(u.correlationId);
				let n = l;
				l = !1;
				let d = (async () => {
					let l = u.input ?? await Tn(u.createdEventId);
					return la(A$1, u.correlationId, () => $i({
						stateContext: rt?.stateContext,
						world: s,
						createEvent: async (e, t) => {
							if (e.eventType === `step_retrying` && ae.set(u.correlationId, e.eventData.attempt ?? u.attempt), e.eventType === `step_completed` || e.eventType === `step_failed` || e.eventType === `step_retrying`) for (; ue.size > 0;) await Promise.all([...ue]);
							if (i && (e.eventType === `step_completed` || e.eventType === `step_failed`)) {
								if (!ze([u.correlationId])) for (W$1.depthCap++, Mt(); !ze([u.correlationId]) && !X$1 && H === void 0 && !K.isStopped && V$1.size > 0;) await Promise.race([...V$1.values()].map((e) => e.settled));
								if (ze([u.correlationId])) return Xt(e, t, i);
							}
							L++;
							let n;
							try {
								n = await K.create(Er(e, be), {
									...t,
									...jn(),
									resolveData: "skip-step-inputs"
								});
							} finally {
								L--;
							}
							return pe.push(n), n;
						},
						workflowRunId: A$1,
						workflowDeploymentId: e.deploymentId,
						workflowName: b,
						workflowStartedAt: Ir,
						rootRunId: On$1(e.attributes, A$1),
						requestId: S,
						stepId: u.correlationId,
						stepName: u.stepName,
						encryptionKey: c,
						runSpecVersion: e.specVersion,
						attempt: u.attempt,
						...u.firstStartedAt ? { firstStartedAt: u.firstStartedAt } : {},
						...u.lastStartedAt ? { lastStartedAt: u.lastStartedAt } : {},
						input: l,
						...u.started ? { started: u.started } : {},
						...u.startRefusal ? { startRefusal: u.startRefusal } : {},
						forceOptimisticStart: a && u.attempt === 1 && !K.drainDue,
						...ln$1 ? { runReadyBarrier: ln$1 } : {},
						...u.startAfter ? { startAfter: u.startAfter } : {},
						beforeBody: () => K.assertActive(),
						retryOutlivesMessage: (e) => ca({
							messageCreatedAt: /* @__PURE__ */ new Date(),
							retentionSeconds: sa(p(u.stepName)?.maxRetries ?? 3),
							retryAtMs: e
						}),
						...o ? { resumeTracking: o } : {},
						...n && r ? { latencyTracking: r } : {}
					}), `debug`);
				})().then((e) => {
					ce.push({
						spec: u,
						outcome: {
							status: `fulfilled`,
							value: e
						}
					});
				}, (e) => {
					ce.push({
						spec: u,
						outcome: {
							status: `rejected`,
							reason: e
						}
					});
				});
				N.set(u.correlationId, d.finally(() => {
					N.delete(u.correlationId), Ee();
				}));
			}
			return Sn(e);
		}
		async function Sn(e) {
			q && await An(q.events), T.pause();
			try {
				for (; await ke(), !(ce.length > 0 || H !== void 0 || me.some((e) => !I(e)) || q && vr(q.events, Date.now()).length > 0 || N.size === 0););
				for (; le.size > 0;) await Promise.allSettled([...le]);
				if (R$3 !== void 0) throw R$3;
			} finally {
				T.resume();
			}
			if (Oe(), H !== void 0) throw H;
			let t = ce.splice(0), n = t.flatMap((e) => e.outcome.status === `rejected` ? [e.outcome.reason] : []);
			if (n.length > 0) throw n.find((e) => Jr.is(e)) ?? n[0];
			let i = !1;
			for (let n of t) {
				let t = n.spec, r = n.outcome.value;
				if (r.type === `gone`) return sr(s, A$1), {
					type: `return`,
					result: void 0
				};
				if (r.type === `throttled`) {
					fe = Math.max(fe ?? 0, r.timeoutSeconds);
					continue;
				}
				if (r.type === `retry`) {
					ae.has(t.correlationId) || ae.set(t.correlationId, t.attempt), await Dn(e, [{
						correlationId: t.correlationId,
						stepName: t.stepName,
						stepAttempt: t.attempt + 1,
						...t.createdEventId ? { stepCreatedEventId: t.createdEventId } : {},
						...t.input ? { input: t.input } : {}
					}], r.timeoutSeconds);
					continue;
				}
				r.type === `completed` && r.hasPendingOps && (ve = !0), Q(q, `The event log is loaded after inline steps`);
				let a = r.result.event, o = Ki({
					writtenAhead: a !== void 0 && zn.has(a),
					unconfirmed: a !== void 0 && Y.has(a),
					slotHeld: a !== void 0 && J(q.events).has(a.eventId)
				});
				X$1 ? i = !0 : o === `committed` || (o === `displaced` ? (gt(`outcome`), i = !0) : $n(J(q.events), lr(r.result)).type === `reload` && (i = !0));
			}
			return fe === void 0 ? ve && N.size === 0 ? (r$1.exit = `pending-stream-ops`, await Kr(), {
				type: `return`,
				result: void 0
			}) : i ? { type: `reload-full` } : {
				type: `continue`,
				retainSession: !0
			} : N.size > 0 ? Sn(e) : {
				type: `return`,
				result: { timeoutSeconds: fe }
			};
		}
		async function Tn(e) {
			if (e === void 0) throw new O(`An inline step has neither an input nor a creation event`);
			let t = await s.events.get(A$1, e, {
				resolveData: `all`,
				specVersion: 9
			}), n = t.eventType === `step_created` || t.eventType === `step_started` && mr(t) !== void 0 ? t.eventData?.input : void 0;
			if (n === void 0) throw new O(`Event "${e}" is not a step's creation`);
			return n;
		}
		async function Dn(e, t, n, r) {
			if (t.length === 0) return;
			let i = await w$1();
			await ba(s, Xt$1(b, a), t, (t, a) => ya({
				run: e,
				step: t,
				traceCarrier: i,
				delaySeconds: n,
				...a === 0 && r ? { hookResumeTiming: r } : {}
			}));
			for (let e of t) It(e.correlationId);
		}
		function kn(e) {
			if (Ce) return _r(e);
			let t = z?.correlationId, n = Or({
				events: e,
				messageId: be,
				completedWaits: At,
				timerFor: t,
				redelivery: xe !== 1
			});
			return _r(e).filter((e) => kr({
				wait: e.event,
				correlationId: e.correlationId,
				timerFor: t,
				ownedChains: n
			}));
		}
		async function An(e, t = `all`) {
			await or(jr(kn(e).filter((e) => t === `all` || e.event !== void 0 && Mr(e.event) !== be), be, z?.correlationId).filter((e) => !Ot$1.has(e.correlationId)));
		}
		async function Pn(e) {
			let t = Date.now(), n = e.flatMap((e) => {
				if (e.eventType !== `wait_created` || !e.correlationId) return [];
				let n = +new Date(e.eventData.resumeAt);
				return n > t ? [{
					correlationId: e.correlationId,
					resumeAtMs: n
				}] : [];
			});
			n.length !== 0 && await or(jr([..._r(Bn()).filter((e) => Mr(e.event) === be), ...n], be, void 0).filter((e) => !(`event` in e) && !Ot$1.has(e.correlationId)));
		}
		function Bn() {
			return [...q?.events ?? [], ...[...Et$1.values()].filter((e) => !q?.events.some((t) => t.eventId === e.eventId))];
		}
		async function Un() {
			Et$1.size !== 0 && await or(jr(_r([...q?.events ?? [], ...[...Et$1.values()].filter((e) => !q?.events.some((t) => t.eventId === e.eventId))]).filter((e) => (Mr(e.event) ?? be) === be), be, void 0).filter((e) => Et$1.has(e.correlationId) && !Ot$1.has(e.correlationId)));
		}
		async function ar(e) {
			if (!Se) return;
			let t = Date.now() + Yi$1() * 1e3;
			await or(_r(e).filter((e) => e.resumeAtMs <= t && !Ot$1.has(e.correlationId)), { nearDue: !0 });
		}
		async function or(e, t) {
			let n = /* @__PURE__ */ new Map();
			for (let t of e) n.has(t.correlationId) || n.set(t.correlationId, t);
			for (let e of n.keys()) Ot$1.add(e);
			await Qn([...n.values()].map((e) => () => fr(e, t)), 16);
		}
		async function cr(e) {
			let t = X(e.event.eventId);
			Q(t !== null, `A rate_created has a slot id`);
			for (let n = 0;; n++) try {
				return await br({
					eventType: `rate_acquired`,
					specVersion: 10,
					correlationId: e.correlationId,
					eventData: { createdSlot: t }
				}, { requestId: S });
			} catch (t) {
				let r = Si[n];
				if (V.is(t) && r !== void 0 && Ci() > 0 && Date.now() + r <= Qt - tn) {
					Xa.debug(`Rate limit slot not due yet by the World clock, retrying`, {
						workflowRunId: A$1,
						correlationId: e.correlationId,
						attempt: n + 1,
						backoffMs: r
					}), await new Promise((e) => setTimeout(e, r));
					continue;
				}
				return await dr(e, t);
			}
		}
		async function dr(e, t) {
			if (V.is(t)) {
				let n = Math.max(1, t.retryAfter ?? 1) * 1e3;
				await fr({
					correlationId: e.correlationId,
					resumeAtMs: Math.max(e.resumeAtMs, Date.now() + n)
				});
			} else if (F.is(t)) j = null, await xr();
			else throw t;
		}
		async function fr(e, t = {}) {
			Ot$1.add(e.correlationId);
			let n = Date.now(), r = z?.correlationId === e.correlationId ? z.attempt + 1 : 0, i = Ta({
				correlationId: e.correlationId,
				resumeAtMs: e.resumeAtMs,
				seconds: wa({
					kind: e.kind,
					remainingMs: e.resumeAtMs - n,
					windowMs: Ci()
				}),
				nowMs: n,
				attempt: r
			});
			try {
				let a = (e) => Kr({ waitContinuation: i.waitContinuation }, i.delaySeconds, e);
				if (t.nearDue || Da({
					mayHoldCoalescedTimer: Se,
					intermediate: i.waitContinuation.resumeAtMs !== void 0,
					attempt: r
				})) {
					let t = Oa({
						correlationId: e.correlationId,
						resumeAtMs: e.resumeAtMs,
						nowMs: n
					});
					await Aa(t, () => a(t));
				} else await a(i.idempotencyKey);
			} catch (t) {
				throw Ot$1.delete(e.correlationId), t;
			}
		}
		async function pr(e) {
			let t = new Map(St$1);
			if (q) {
				let e = je(q.events);
				for (let n of hr(q.events)) {
					let r = n.correlationId;
					!e.has(r) || t.has(r) || wt.has(r) || (Me(r), t.set(r, {
						correlationId: r,
						stepName: n.stepName,
						resent: !0,
						stepCreatedEventId: n.createdEventId,
						...n.createdAt ? { stepCreatedAt: n.createdAt } : {},
						...n.inline || n.starts > 0 ? { stepAttempt: n.starts + 1 } : {}
					}));
				}
			}
			let n = Date.now(), r = [];
			for (let { retryAfter: i, ...a } of t.values()) {
				let t = {
					...a,
					stepCreatedEventId: a.stepCreatedEventId ?? Dt.get(a.correlationId) ?? q?.events.find((e) => e.correlationId === a.correlationId && mr(e) !== void 0)?.eventId
				}, o = i === void 0 ? 0 : Math.max(0, Math.ceil((+i - n) / 1e3));
				o > 0 ? await Dn(e, [t], o) : r.push(t);
			}
			await Dn(e, r), await An([...q?.events ?? [], ...[...Et$1.values()].filter((e) => !q?.events.some((t) => t.eventId === e.eventId))]);
		}
		function Sr(e) {
			let t = He.at(-1), n = He.length > 0;
			He.push(e.eventId);
			let r = He.length, i = jt$1(), a = He.slice(-(i + 1)), s = {
				errorCode: p$1.REPLAY_DIVERGENCE,
				divergenceEventId: e.eventId,
				priorDivergenceEventId: t,
				divergenceEventIds: a,
				divergenceCount: r,
				maxRecoveryReplays: i,
				loopIteration: Be,
				deliveryAttempt: o.attempt,
				eventLogLength: q?.events.length,
				eventLogLastEventId: q?.events.at(-1)?.eventId,
				isRecoveryReplay: n,
				hasHookInput: F$1 !== void 0,
				hasWaitContinuation: z !== void 0
			};
			return r <= i ? (_.warn(`Workflow replay diverged; replaying again from a fresh load before declaring the event log corrupted`, {
				...s,
				errorMessage: e.message
			}), Ue = new Ri$1(r, a), { type: `recover` }) : {
				type: `fail`,
				divergenceCount: r,
				divergenceEventIds: a,
				logFields: s,
				error: new ne(`Workflow replay diverged ${r} times after ${i} recovery replays; latest divergent event was ${e.eventId}; divergent event ids: ${a.join(`, `)}. Last divergence: ${e.message}`, { cause: e })
			};
		}
	}
	function di(e) {
		return Q(Dr !== void 0, `The ceiling is known`), new ie(Fa(e), Dr, { eventCountIsLowerBound: Nr });
	}
	async function pi(e, t, n, r = {}) {
		let i = await Zt(e), a = `unwrapped` in i ? i.unwrapped : e;
		a instanceof Error && u?.recordException?.(a);
		let o = i.name || jt(a), c = i.message, d = i.stack || Nt(a);
		if (d) {
			let e = _e(b)?.moduleSpecifier || b;
			d = gr$2(d, e, t);
		}
		let f = St(a);
		Xa.error(`Error while running workflow`, {
			...r,
			workflowRunId: A$1,
			errorCode: f,
			errorName: o,
			errorMessage: c,
			errorStack: d,
			errorCause: Ft(a) || void 0
		}), types.isNativeError(a) && d && mn(a, d);
		let m, h, g;
		try {
			m = await nt.value;
			let e = m;
			h = await Jt(a, {
				...Wt(a),
				stack: d
			}, (t) => Pd(t, A$1, e, globalThis, ($?.specVersion ?? 0) >= 5), (e) => Xa.warn(`Run error could not be serialized, recording it as plain errors`, {
				workflowRunId: A$1,
				message: Mt(e)
			})), g = await br({
				eventType: `run_failed`,
				specVersion: 9,
				eventData: {
					error: h,
					errorCode: f
				}
			}, {
				requestId: S,
				...n === void 0 ? {} : {
					replayDivergenceCount: n.count,
					...Li$1(n.eventIds)
				}
			});
		} catch (e) {
			if (F.is(e) || R.is(e)) {
				Xa.info(`Tried failing workflow run, but run has already finished.`, {
					workflowRunId: A$1,
					message: e instanceof Error ? e.message : String(e)
				});
				return;
			}
			if (bt(e)) {
				Xa.error(`Fatal world contract error while recording workflow failure`, {
					workflowRunId: A$1,
					errorCode: p$1.WORLD_CONTRACT_ERROR,
					error: e instanceof Error ? e.message : String(e)
				});
				return;
			}
			throw e;
		}
		ir(s, A$1);
		let _ = g?.run?.status;
		(_ === void 0 || _ === `failed`) && (await sn(s, g?.run ?? $ ?? A$1, b, h, m, f), u?.setAttributes({
			...yn(`failed`),
			...gr$1(f),
			...mr$1(o),
			...hr$1(c),
			...Ji$1(o)
		}));
	}
}
const La = {
	countsTowardMaxDeliveries: (e) => e.stepId === void 0,
	async writeMaxDeliveriesFailure(e, t, n, r) {
		let i = await mn$1(t, void 0, { specVersion: 9 }), a = new ni(e, t);
		a.adoptSnapshot(ei(t, i));
		try {
			return { run: (await a.create({
				eventType: `run_failed`,
				specVersion: 9,
				eventData: n
			}, {
				requestId: r,
				...wn(i.events)
			}))?.run };
		} catch (e) {
			if (Jr.is(e)) return `superseded`;
			throw e;
		}
	},
	runDelivery: Pa
};
export { La };
