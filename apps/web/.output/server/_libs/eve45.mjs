import { advanceProjection, foldEvents, saveProjection, storedProjection } from "./eve43.mjs";
import { contextStorage } from "./eve14.mjs";
import { FACT_CATALOG, copyView, foldReceivedEvent, isFactType, isOpen, isTerminalType, openUnder, refOf, rowOf, scopeOf } from "./eve17.mjs";
function eventsOf(e) {
	return Array.isArray(e) ? e : [e];
}
const TREE_FAMILY = {
	call: `call`,
	content: `part`,
	context: `change`,
	delivery: `delivery`,
	interaction: `interaction`,
	model: `run`,
	response: `response`,
	task: `task`,
	turn: `turn`
};
const ENDS_WITH = {
	call: {
		cut: `interrupted`,
		superseded: `abandoned`
	},
	change: {
		cut: `interrupted`,
		superseded: `interrupted`
	},
	delivery: {
		cut: `handled`,
		superseded: `handled`
	},
	interaction: {
		cut: `interrupted`,
		superseded: `abandoned`
	},
	response: {
		cut: `withdrawn`,
		superseded: `abandoned`
	},
	run: {
		cut: `interrupted`,
		superseded: `abandoned`
	},
	task: {
		cut: `cancelled`,
		superseded: `cancelled`
	},
	turn: {
		cut: `cancelled`,
		superseded: `cancelled`
	}
};
function cascade(e, t) {
	if (!t.some((e) => isFactType(e.type))) return [...t];
	let n = copyView(e);
	let r = [];
	let apply = (e) => {
		foldReceivedEvent(n, {
			...e,
			meta: { endOfLine: !1 }
		}), r.push(stamped(n, e));
	};
	let i = new Set(t.flatMap((t) => {
		let n = endedBy(e, t, !1);
		return n === void 0 || n === `session` ? [] : [`${n.family}:${n.id}`];
	}));
	let cascaded = (e) => e.filter((e) => !i.has(`${e.family}:${e.id}`));
	for (let e of t) {
		let t = endedBy(n, e);
		if (t === void 0) {
			apply(e);
			continue;
		}
		let { outcome: r, reason: i } = e.data;
		let a = {
			reason: reasonFor(t, r, i),
			superseded: r === `abandoned`
		};
		let o = copyView(n);
		foldReceivedEvent(o, {
			...e,
			meta: { endOfLine: !1 }
		});
		let s = cascaded(openUnder(o, t));
		let after = (e) => e.family === `delivery` && t !== `session`;
		for (let e of s.filter((e) => !after(e))) apply(closing(n, e, a, t === `session`));
		apply(e);
		for (let e of s.filter(after)) apply(closing(n, e, a, !1));
	}
	return r;
}
function stamped(e, t) {
	if (!isFactType(t.type)) return t;
	let n = FACT_CATALOG[t.type];
	let r = t.data;
	let i = TREE_FAMILY[n.family];
	let a = r[n.idField];
	let o = i !== void 0 && typeof a == `string` && rowOf(e, i, a) !== void 0 ? {
		family: i,
		id: a
	} : refOf(r.owner);
	if (o === void 0) return t;
	let s = scopeOf(e, o);
	return Object.keys(s).length === 0 ? t : {
		...t,
		scope: s
	};
}
function closeUnder(e, t, n) {
	let r = copyView(e);
	return openUnder(r, t).map((e) => {
		let t = closing(r, e, {
			reason: n,
			superseded: !1
		}, !1);
		return foldReceivedEvent(r, {
			...t,
			meta: { endOfLine: !1 }
		}), t;
	});
}
function supersede(e, t, n) {
	let r = copyView(e);
	let i = [];
	for (let e of openUnder(r, `session`)) {
		if (!isOpen(r, e) || !t(e)) continue;
		let a = closing(r, e, {
			reason: n,
			superseded: !0
		}, !1);
		foldReceivedEvent(r, {
			...a,
			meta: { endOfLine: !1 }
		}), i.push(a);
	}
	return i;
}
function reasonFor(e, t, n) {
	if (e === `session`) return `session-ended`;
	switch (e.family) {
		case `turn`: return t === `completed` ? `turn-ended` : `turn-${t}`;
		case `run`: return t === `abandoned` ? `model-call-retried` : `steered`;
		case `task`: return n ?? `task-ended`;
		case `interaction`: return n ?? `interaction-${t ?? `ended`}`;
		case `change`: return `context-change-failed`;
		default: return `${e.family}-${t ?? `ended`}`;
	}
}
function endedBy(e, t, n = !0) {
	if (!isFactType(t.type) || !isTerminalType(t.type)) return;
	if (t.type === `session.ended`) return `session`;
	let r = FACT_CATALOG[t.type];
	let i = TREE_FAMILY[r.family];
	let a = t.data[r.idField];
	if (i === void 0 || typeof a != `string`) return;
	let o = {
		family: i,
		id: a
	};
	return !n || isOpen(e, o) ? o : void 0;
}
function closing(e, t, n, r) {
	let { reason: i, superseded: a } = n;
	let o = ENDS_WITH[t.family];
	let s = a ? o.superseded : o.cut;
	let c = scopeOf(e, t);
	switch (t.family) {
		case `interaction`: return {
			data: {
				interactionId: t.id,
				outcome: s,
				reason: i
			},
			scope: c,
			type: `interaction.settled`
		};
		case `response`: return {
			data: {
				outcome: s,
				reason: i,
				responseId: t.id
			},
			type: `response.settled`
		};
		case `call`: return {
			data: {
				callId: t.id,
				outcome: s,
				reason: i
			},
			scope: c,
			type: `call.settled`
		};
		case `run`: return {
			data: {
				outcome: s,
				runId: t.id
			},
			scope: c,
			type: `model.settled`
		};
		case `task`: return {
			data: {
				outcome: s,
				reason: i,
				taskId: t.id
			},
			scope: c,
			type: `task.ended`
		};
		case `change`: return {
			data: {
				changeId: t.id,
				kind: rowOf(e, `change`, t.id).kind,
				outcome: s
			},
			scope: c,
			type: `context.settled`
		};
		case `delivery`: {
			let n = rowOf(e, `delivery`, t.id)?.turnId;
			return r || n === void 0 ? {
				data: {
					deliveryId: t.id,
					outcome: `failed`,
					reason: i
				},
				type: `delivery.settled`
			} : {
				data: {
					deliveryId: t.id,
					outcome: s,
					turnId: n
				},
				type: `delivery.settled`
			};
		}
		default: {
			let n = rowOf(e, `turn`, t.id)?.reply;
			return {
				data: {
					outcome: s,
					...n !== void 0 && n.length > 0 && { reply: n },
					turnId: t.id
				},
				scope: c,
				type: `turn.settled`
			};
		}
	}
}
const liveProjections = /* @__PURE__ */ new WeakMap();
const appliedSessions = /* @__PURE__ */ new WeakMap();
function enterSessionProjection(e, t) {
	liveProjections.set(e, { projection: storedProjection(t) });
}
function enterSessionProjectionAt(e, t) {
	liveProjections.set(e, { projection: t ?? storedProjection(void 0) });
}
function ensureSessionProjection(e, t) {
	liveProjections.has(e) || enterSessionProjection(e, t);
}
function liveProjection(e = contextStorage.getStore()) {
	return e === void 0 ? void 0 : liveProjections.get(e)?.projection;
}
function currentProjection(e = contextStorage.getStore()) {
	let t = e === void 0 ? void 0 : liveProjections.get(e);
	if (t === void 0) throw Error(`Session lifecycle requires an initialized projection.`);
	return t.projection;
}
function projectionFor(e, t) {
	return liveProjections.get(e)?.projection ?? storedProjection(t);
}
function nextLinePosition(e) {
	return currentProjection(e).view.position;
}
function recordPublishedLine(e, t, n, r) {
	let i = liveProjections.get(e);
	if (i === void 0) throw Error(`Session publication requires an initialized projection.`);
	i.projection = advanceProjection(i.projection, t, n, r);
}
function enteredView(e) {
	return liveProjections.get(e)?.projection.view;
}
function currentView(e = contextStorage.getStore()) {
	return currentProjection(e).view;
}
function recordAppliedSession(e, t) {
	appliedSessions.set(e, t);
}
function appliedSession(e) {
	return appliedSessions.get(e);
}
function saveSessionProjection(e, t) {
	return saveProjection(e, currentProjection(t));
}
function stepProjection(e, t) {
	return ensureSessionProjection(e, t), {
		read: () => currentProjection(e),
		record: (t) => foldPublication(e, t)
	};
}
function foldPublication(e, t) {
	let n = liveProjections.get(e);
	if (n === void 0) throw Error(`Session lifecycle requires an initialized projection.`);
	let r = cascade(n.projection.view, eventsOf(t));
	n.projection = foldEvents(n.projection, r);
}
export { appliedSession, cascade, closeUnder, currentProjection, currentView, ensureSessionProjection, enterSessionProjection, enterSessionProjectionAt, enteredView, eventsOf, foldPublication, liveProjection, nextLinePosition, projectionFor, recordAppliedSession, recordPublishedLine, saveSessionProjection, stepProjection, supersede };
