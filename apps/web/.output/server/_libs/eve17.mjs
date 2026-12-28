const TERMINAL_OUTCOMES = {
	"call.settled": [
		`completed`,
		`failed`,
		`rejected`,
		`interrupted`,
		`abandoned`
	],
	"context.settled": [
		`completed`,
		`failed`,
		`cancelled`,
		`interrupted`
	],
	"delivery.settled": [
		`handled`,
		`awaiting-input`,
		`applied`,
		`ignored`,
		`refused`,
		`failed`
	],
	"interaction.settled": [
		`accepted`,
		`declined`,
		`invalid`,
		`failed`,
		`withdrawn`,
		`interrupted`,
		`abandoned`,
		`expired`
	],
	"model.settled": [
		`completed`,
		`failed`,
		`interrupted`,
		`abandoned`
	],
	"response.settled": [
		`applied`,
		`refused`,
		`failed`,
		`withdrawn`,
		`abandoned`,
		`expired`
	],
	"session.ended": [`completed`, `failed`],
	"task.ended": [
		`completed`,
		`failed`,
		`cancelled`
	],
	"turn.settled": [
		`completed`,
		`failed`,
		`cancelled`
	]
};
const FACT_CATALOG = {
	"call.requested": {
		family: `call`,
		idField: `callId`,
		role: `introduces`
	},
	"call.settled": {
		family: `call`,
		idField: `callId`,
		role: `terminal`
	},
	"call.started": {
		family: `call`,
		idField: `callId`,
		role: `updates`
	},
	"child.opened": {
		family: `child`,
		idField: `sessionId`,
		role: `introduces`
	},
	"child.sent": {
		family: `child`,
		idField: `sessionId`,
		role: `record`
	},
	"content.completed": {
		family: `content`,
		idField: `partId`,
		role: `complete`
	},
	"context.settled": {
		family: `context`,
		idField: `changeId`,
		role: `terminal`
	},
	"context.started": {
		family: `context`,
		idField: `changeId`,
		role: `introduces`
	},
	"delivery.admitted": {
		family: `delivery`,
		idField: `deliveryId`,
		role: `introduces`
	},
	"delivery.consumed": {
		family: `delivery`,
		idField: `deliveryId`,
		role: `updates`
	},
	"delivery.settled": {
		family: `delivery`,
		idField: `deliveryId`,
		role: `terminal`
	},
	"interaction.opened": {
		family: `interaction`,
		idField: `interactionId`,
		role: `introduces`
	},
	"interaction.settled": {
		family: `interaction`,
		idField: `interactionId`,
		role: `terminal`
	},
	"model.requested": {
		family: `model`,
		idField: `runId`,
		role: `introduces`
	},
	"model.retried": {
		family: `model`,
		idField: `runId`,
		role: `updates`
	},
	"model.settled": {
		family: `model`,
		idField: `runId`,
		role: `terminal`
	},
	"model.started": {
		family: `model`,
		idField: `runId`,
		role: `updates`
	},
	"response.admitted": {
		family: `response`,
		idField: `responseId`,
		role: `updates`
	},
	"response.settled": {
		family: `response`,
		idField: `responseId`,
		role: `terminal`
	},
	"response.submitted": {
		family: `response`,
		idField: `responseId`,
		role: `introduces`
	},
	"session.ended": {
		family: `session`,
		idField: ``,
		role: `terminal`
	},
	"session.started": {
		family: `session`,
		idField: ``,
		role: `introduces`
	},
	"task.ended": {
		family: `task`,
		idField: `taskId`,
		role: `terminal`
	},
	"task.started": {
		family: `task`,
		idField: `taskId`,
		role: `introduces`
	},
	"turn.paused": {
		family: `turn`,
		idField: `turnId`,
		role: `updates`
	},
	"turn.settled": {
		family: `turn`,
		idField: `turnId`,
		role: `terminal`
	},
	"turn.started": {
		family: `turn`,
		idField: `turnId`,
		role: `introduces`
	},
	"usage.recorded": {
		family: `usage`,
		idField: ``,
		role: `record`
	}
};
const PROGRESS_CATALOG = {
	"call.input": {
		family: `call`,
		idField: `callId`
	},
	"call.progress": {
		family: `call`,
		idField: `callId`
	},
	"content.delta": {
		family: `content`,
		idField: `partId`
	}
};
function isFactType(e) {
	return typeof e == `string` && Object.hasOwn(FACT_CATALOG, e);
}
function isProgressType(e) {
	return typeof e == `string` && Object.hasOwn(PROGRESS_CATALOG, e);
}
function isTerminalType(e) {
	return typeof e == `string` && Object.hasOwn(TERMINAL_OUTCOMES, e);
}
function isKnownOutcome(e, t) {
	return typeof t == `string` && TERMINAL_OUTCOMES[e].includes(t);
}
function contentPhase(e) {
	return e === `reply` ? `reply` : `narration`;
}
function isObject(e) {
	return typeof e == `object` && !!e && !Array.isArray(e);
}
const TABLES = {
	call: `calls`,
	change: `changes`,
	child: `children`,
	delivery: `deliveries`,
	interaction: `interactions`,
	part: `parts`,
	response: `responses`,
	run: `runs`,
	task: `tasks`,
	turn: `turns`
};
const CLOSABLE = [
	`interaction`,
	`response`,
	`call`,
	`run`,
	`task`,
	`change`,
	`delivery`,
	`turn`
];
function tableOf(e) {
	return TABLES[e];
}
function rowOf(e, t, n) {
	return e[TABLES[t]][n];
}
function refOf(e) {
	if (isObject(e)) {
		if (`turnId` in e) return {
			family: `turn`,
			id: e.turnId
		};
		if (`runId` in e) return {
			family: `run`,
			id: e.runId
		};
		if (`changeId` in e) return {
			family: `change`,
			id: e.changeId
		};
		if (`callId` in e) return {
			family: `call`,
			id: e.callId
		};
		if (`taskId` in e) return {
			family: `task`,
			id: e.taskId
		};
		if (`responseId` in e) return {
			family: `response`,
			id: e.responseId
		};
		if (`interactionId` in e) return {
			family: `interaction`,
			id: e.interactionId
		};
	}
}
function parentOf(e, t) {
	switch (t.family) {
		case `run`: return refOf(rowOf(e, `run`, t.id)?.owner);
		case `change`: {
			let n = rowOf(e, `change`, t.id)?.turnId;
			return n === void 0 ? void 0 : {
				family: `turn`,
				id: n
			};
		}
		case `call`: {
			let n = rowOf(e, `call`, t.id);
			if (n === void 0) return;
			if (n.taskId !== void 0) return {
				family: `task`,
				id: n.taskId
			};
			let r = refOf(n.owner);
			if (r?.family !== `run`) return r;
			let i = rowOf(e, `run`, r.id);
			return i?.status === `settled` && i.outcome === `completed` ? refOf(i.owner) : r;
		}
		case `interaction`: return refOf(rowOf(e, `interaction`, t.id)?.subject);
		case `response`: {
			let n = rowOf(e, `response`, t.id)?.interactionId;
			return n === void 0 ? void 0 : {
				family: `interaction`,
				id: n
			};
		}
		case `delivery`: {
			let n = rowOf(e, `delivery`, t.id);
			return n?.status === `consumed` && n.turnId !== void 0 ? {
				family: `turn`,
				id: n.turnId
			} : void 0;
		}
		case `child`: return refOf(rowOf(e, `child`, t.id)?.owner);
		case `part`: {
			let n = rowOf(e, `part`, t.id);
			return n?.runId === void 0 ? n?.turnId === void 0 ? void 0 : {
				family: `turn`,
				id: n.turnId
			} : {
				family: `run`,
				id: n.runId
			};
		}
		case `turn`:
		case `task`: return;
	}
}
function ancestors(e, t) {
	let n = [];
	let r = /* @__PURE__ */ new Set([`${t.family}:${t.id}`]);
	let i = parentOf(e, t);
	for (; i !== void 0 && !r.has(`${i.family}:${i.id}`);) r.add(`${i.family}:${i.id}`), n.push(i), i = parentOf(e, i);
	return n;
}
function ownerOf(e, t, n) {
	return t.family === n ? t.id : ancestors(e, t).find((e) => e.family === n)?.id;
}
function isOpen(e, t) {
	let n = rowOf(e, t.family, t.id);
	return n?.status !== void 0 && n.status !== `settled` && n.status !== `ended`;
}
function openUnder(e, t) {
	let n = [];
	for (let r of CLOSABLE) for (let [i, a] of Object.entries(e[TABLES[r]])) {
		let o = {
			family: r,
			id: i
		};
		if (!isOpen(e, o)) continue;
		let s = ancestors(e, o);
		(t === `session` || s.some((e) => e.family === t.family && e.id === t.id)) && n.push({
			at: a.introducedAt,
			depth: s.length,
			ref: o
		});
	}
	return n.sort((e, t) => t.depth - e.depth || t.at - e.at).map((e) => e.ref);
}
function scopeOf(e, t) {
	let n = {};
	for (let r of [t, ...ancestors(e, t)]) r.family === `turn` ? n.turnId ??= r.id : r.family === `task` ? n.taskId ??= r.id : r.family === `run` ? n.runId ??= r.id : r.family === `change` && (n.changeId ??= r.id);
	let r = t.family === `call` ? refOf(rowOf(e, `call`, t.id)?.owner) : void 0;
	return r !== void 0 && (r.family === `run` && (n.runId ??= r.id), n.turnId ??= ownerOf(e, r, `turn`), n.turnId === void 0 && delete n.turnId), n;
}
function turnOf(e, t) {
	let n = scopeOf(e, t);
	if (n.turnId !== void 0 || n.taskId === void 0) return n.turnId;
	let r = rowOf(e, `task`, n.taskId)?.startedBy.callId;
	return r === void 0 ? void 0 : scopeOf(e, {
		family: `call`,
		id: r
	}).turnId;
}
const ZERO = {
	cacheReadTokens: 0,
	cacheWriteTokens: 0,
	inputTokens: 0,
	outputTokens: 0
};
function dictionary(e) {
	return Object.assign(Object.create(null), e);
}
function emptySessionView() {
	return {
		calls: dictionary(),
		changes: dictionary(),
		children: dictionary(),
		deliveries: dictionary(),
		interactions: dictionary(),
		parts: dictionary(),
		position: 0,
		responses: dictionary(),
		runs: dictionary(),
		session: {
			status: `new`,
			turnCount: 0
		},
		tasks: dictionary(),
		turns: dictionary(),
		usage: {
			byKind: dictionary(),
			total: ZERO
		}
	};
}
function emptyPreviews() {
	return {
		calls: dictionary(),
		parts: dictionary()
	};
}
function foldLine(e, t, n, r = {}) {
	let i = e;
	if (n < i.position) return;
	r.retention === `operational` && prune(i, r.keep), i.position = n + 1;
	let a = r.previews;
	if (`progress` in t) a !== void 0 && foldProgress(i, a, t.progress);
	else if (Array.isArray(t.facts)) for (let e of t.facts) foldFact(i, a, e, {
		at: t.at,
		position: n
	});
}
function copyView(e) {
	return {
		...e,
		calls: dictionary(e.calls),
		changes: dictionary(e.changes),
		children: dictionary(e.children),
		deliveries: dictionary(e.deliveries),
		interactions: dictionary(e.interactions),
		parts: dictionary(e.parts),
		responses: dictionary(e.responses),
		runs: dictionary(e.runs),
		tasks: dictionary(e.tasks),
		turns: dictionary(e.turns)
	};
}
function foldReceivedEvent(e, t, n) {
	let r = e;
	let i = t.meta?.position?.line ?? r.position;
	if (i < r.position) return;
	let a = n;
	isFactType(t.type) ? foldFact(r, a, t, {
		at: t.meta?.at ?? ``,
		position: i
	}) : a !== void 0 && isProgressType(t.type) && foldProgress(r, a, t), t.meta?.endOfLine !== !1 && (r.position = i + 1);
}
function foldFact(e, t, n, r) {
	if (typeof n != `object` || !n) return;
	let i = n;
	if (isFactType(i.type) && i.data !== null && typeof i.data == `object` && e.session.status !== `ended` && (i.type !== `model.requested` && i.type !== `call.requested` && i.type !== `child.opened` || isObject(i.data.owner))) {
		if (foldLifecycle(e, i, {
			introducedAt: r.position,
			startedAt: r.at
		}, r)) foldSpecifics(e, t, i, r);
		else switch (i.type) {
			case `session.started`: {
				if (e.session.status !== `new`) return;
				let { parent: t, runtime: n } = i.data;
				e.session = {
					...e.session,
					parent: t,
					runtime: n,
					startedAt: r.at,
					status: `open`
				};
				return;
			}
			case `session.ended`: {
				let { cause: t, error: n, outcome: a } = i.data;
				if (typeof a != `string`) return;
				e.session = {
					...e.session,
					cause: t,
					closedAt: r.position,
					endedAt: r.at,
					error: n,
					outcome: a,
					status: `ended`
				};
				return;
			}
			case `child.sent`: {
				let { callId: t, childDeliveryId: n, sessionId: r } = i.data;
				let a = e.children[r];
				if (a === void 0 || a.deliveries?.some((e) => e.deliveryId === n)) return;
				e.children[r] = {
					...a,
					deliveries: [...a.deliveries ?? [], {
						callId: t,
						deliveryId: n
					}]
				};
				return;
			}
			case `usage.recorded`: {
				let { kind: t, owner: n, usage: r } = i.data;
				if (typeof r != `object` || !r || (e.usage = addToTotals(e.usage, t, r), !isObject(n))) return;
				if (`runId` in n) {
					let t = e.runs[n.runId];
					t !== void 0 && (e.runs[t.runId] = {
						...t,
						usage: addUsage(t.usage, r)
					});
				} else if (`callId` in n) {
					let t = e.calls[n.callId];
					t !== void 0 && (e.calls[t.callId] = {
						...t,
						usage: addUsage(t.usage, r)
					});
				}
				return;
			}
		}
	}
}
const LIFECYCLE = {
	"call.requested": {
		status: `requested`,
		table: `calls`
	},
	"call.settled": {
		status: `settled`,
		table: `calls`
	},
	"call.started": {
		from: `requested`,
		status: `running`,
		table: `calls`
	},
	"child.opened": { table: `children` },
	"content.completed": { table: `parts` },
	"context.settled": {
		status: `settled`,
		table: `changes`
	},
	"context.started": {
		status: `running`,
		table: `changes`
	},
	"delivery.admitted": {
		status: `admitted`,
		table: `deliveries`
	},
	"delivery.consumed": {
		from: `admitted`,
		omit: [`history`],
		status: `consumed`,
		table: `deliveries`
	},
	"delivery.settled": {
		status: `settled`,
		table: `deliveries`
	},
	"interaction.opened": {
		status: `open`,
		table: `interactions`
	},
	"interaction.settled": {
		status: `settled`,
		table: `interactions`
	},
	"model.requested": {
		status: `requested`,
		table: `runs`
	},
	"model.settled": {
		status: `settled`,
		table: `runs`
	},
	"model.started": {
		status: `running`,
		table: `runs`
	},
	"response.admitted": {
		from: `submitted`,
		status: `admitted`,
		table: `responses`
	},
	"response.settled": {
		status: `settled`,
		table: `responses`
	},
	"response.submitted": {
		status: `submitted`,
		table: `responses`
	},
	"task.ended": {
		status: `ended`,
		table: `tasks`
	},
	"task.started": {
		status: `running`,
		table: `tasks`
	},
	"turn.settled": {
		rename: { cause: `endedBy` },
		status: `settled`,
		table: `turns`
	},
	"turn.started": {
		omit: [`trace`],
		status: `running`,
		table: `turns`
	}
};
const FOLD_FIELDS = /* @__PURE__ */ new Set([
	`introducedAt`,
	`startedAt`,
	`closedAt`,
	`endedAt`,
	`consumedAt`,
	`step`,
	`runs`,
	`status`
]);
function foldLifecycle(e, t, n, r) {
	let i = LIFECYCLE[t.type];
	if (i === void 0) return !1;
	let { idField: a, role: o } = FACT_CATALOG[t.type];
	let s = Object.fromEntries(Object.entries(t.data).flatMap(([e, t]) => i.omit?.includes(e) === !0 || FOLD_FIELDS.has(e) ? [] : [[i.rename?.[e] ?? e, t]]));
	let c = s[a];
	if (typeof c != `string`) return !1;
	let l = e[i.table];
	let u = l[c];
	let d = i.status === void 0 ? {} : { status: i.status };
	let closed = (e) => e.status === `settled` || e.status === `ended`;
	switch (o) {
		case `introduces`:
		case `complete`: return u === void 0 && (l[c] = {
			...n,
			...s,
			...d
		}, !0);
		case `updates`: return u === void 0 || (i.from === void 0 ? closed(u) : u.status !== i.from) ? !1 : (l[c] = {
			...u,
			...s,
			...d
		}, !0);
		case `terminal`: return u === void 0 || closed(u) || typeof s.outcome != `string` ? !1 : (l[c] = {
			...u,
			...s,
			closedAt: r.position,
			endedAt: r.at,
			...d
		}, !0);
		default: return !1;
	}
}
function foldSpecifics(e, t, n, r) {
	switch (n.type) {
		case `delivery.consumed`: {
			let t = e.deliveries[n.data.deliveryId];
			e.deliveries[t.deliveryId] = {
				...t,
				consumedAt: r.position
			};
			return;
		}
		case `turn.started`:
			e.session = {
				...e.session,
				latestTurnId: n.data.turnId,
				turnCount: e.session.turnCount + 1
			}, delete e.selection;
			return;
		case `model.requested`: {
			let { owner: t, runId: r } = n.data;
			let i = `turnId` in t ? e.turns[t.turnId] : void 0;
			if (i === void 0) return;
			let a = i.runs ?? 0;
			e.turns[i.turnId] = {
				...i,
				runs: a + 1
			}, e.runs[r] = {
				...e.runs[r],
				step: a
			};
			return;
		}
		case `model.settled`: {
			let { outcome: r, runId: i } = n.data;
			if (t !== void 0 && dropRunPreviews(e, t, i), r !== `abandoned`) return;
			let a = e.runs[i]?.owner;
			let o = a !== void 0 && `turnId` in a ? e.turns[a.turnId] : void 0;
			if (o === void 0 || o.status === `settled`) return;
			if (o.reply?.some((t) => e.parts[t]?.runId === i)) {
				let { reply: t, ...n } = o;
				e.turns[o.turnId] = n;
			}
			return;
		}
		case `call.requested`:
		case `call.settled`:
			t !== void 0 && delete t.calls[n.data.callId];
			return;
		case `content.completed`: {
			let { partId: r, phase: i, runId: a } = n.data;
			t !== void 0 && delete t.parts[r];
			let o = a === void 0 ? void 0 : e.runs[a]?.owner;
			let s = a === void 0 ? n.scope?.turnId : o !== void 0 && `turnId` in o ? o.turnId : void 0;
			a === void 0 && s !== void 0 && (e.parts[r] = {
				...e.parts[r],
				turnId: s
			});
			let c = s === void 0 ? void 0 : e.turns[s];
			if (i === `reply` && c !== void 0 && c.status !== `settled`) {
				let t = (c.reply ?? []).filter((t) => {
					let n = e.parts[t];
					return n !== void 0 && n.runId === a;
				});
				e.turns[c.turnId] = {
					...c,
					reply: [...t, r]
				};
			}
			return;
		}
		case `task.started`: {
			let t = n.data.startedBy.callId;
			let r = e.calls[t];
			r !== void 0 && r.status === `running` && r.taskId === void 0 && (e.calls[t] = {
				...r,
				taskId: n.data.taskId
			});
			return;
		}
		case `context.settled`: {
			let { outcome: t, selects: r } = n.data;
			t === `completed` && `selects` in n.data && r !== void 0 && (e.selection = r);
			return;
		}
	}
}
function foldProgress(e, t, n) {
	if (typeof n != `object` || !n) return;
	let r = n;
	if (isProgressType(r.type) && r.data !== null && typeof r.data == `object` && e.session.status !== `ended`) switch (r.type) {
		case `content.delta`: {
			let { delta: n, kind: i, partId: a } = r.data;
			if (e.parts[a] !== void 0 || typeof n != `string`) return;
			let o = t.parts[a];
			if (o !== void 0) t.parts[a] = {
				...o,
				text: o.text + n
			};
			else if (i !== void 0) {
				let o = r.scope?.runId;
				if (o !== void 0 && e.runs[o]?.status === `settled`) return;
				t.parts[a] = {
					kind: i,
					partId: a,
					runId: o,
					text: n
				};
			}
			return;
		}
		case `call.input`: {
			let { callId: n, delta: i, kind: a, name: o } = r.data;
			if (e.calls[n] !== void 0 || typeof i != `string`) return;
			let s = t.calls[n];
			if (s !== void 0) t.calls[n] = {
				...s,
				input: s.input + i
			};
			else if (o !== void 0) {
				let s = r.scope?.runId;
				if (s !== void 0 && e.runs[s]?.status === `settled`) return;
				let c = {
					callId: n,
					input: i,
					name: o,
					runId: s
				};
				t.calls[n] = a === void 0 ? c : {
					...c,
					kind: a
				};
			}
			return;
		}
		case `call.progress`: {
			let { callId: n, output: i, label: a } = r.data;
			let o = e.calls[n];
			if (o === void 0 || o.status === `settled`) return;
			let s = t.calls[n];
			t.calls[n] = {
				callId: n,
				input: s?.input ?? ``,
				name: o.capability.name,
				output: i,
				runId: `runId` in o.owner ? o.owner.runId : void 0,
				...a !== void 0 && { label: a }
			};
			return;
		}
	}
}
function dropRunPreviews(e, t, n) {
	for (let [e, r] of Object.entries(t.parts)) r.runId === n && delete t.parts[e];
	for (let [r, i] of Object.entries(t.calls)) i.runId === n && e.calls[r] === void 0 && delete t.calls[r];
}
function prune(e, t) {
	let n = /* @__PURE__ */ new Set();
	let pinPath = (t) => {
		let r = t === void 0 ? [] : [t];
		for (; r.length > 0;) {
			let t = r.pop();
			let i = `${tableOf(t.family)}:${t.id}`;
			if (n.has(i)) continue;
			n.add(i);
			let a = parentOf(e, t);
			a !== void 0 && r.push(a);
			let o = t.family === `call` ? refOf(e.calls[t.id]?.owner) : void 0;
			o !== void 0 && r.push(o);
		}
	};
	for (let t of [
		`call`,
		`run`,
		`change`,
		`interaction`,
		`delivery`
	]) for (let n of Object.keys(e[tableOf(t)])) isOpen(e, {
		family: t,
		id: n
	}) && pinPath({
		family: t,
		id: n
	});
	for (let t of Object.values(e.responses)) t.status !== `settled` && (pinPath({
		family: `response`,
		id: t.responseId
	}), pinPath({
		family: `delivery`,
		id: t.deliveryId
	}));
	let r = liveTurns(e);
	let i = e.session.latestTurnId;
	for (let t of (i === void 0 ? void 0 : e.turns[i]?.reply) ?? []) n.add(`parts:${t}`);
	let retained = (i, a) => {
		if (n.has(`${tableOf(i)}:${a}`) || t?.(tableOf(i), a) === !0) return !0;
		let o = i === `part` ? void 0 : i === `delivery` ? e.deliveries[a]?.turnId : turnOf(e, {
			family: i,
			id: a
		});
		return o !== void 0 && r.has(o);
	};
	let dropWhere = (e, t, n) => {
		for (let [r, i] of Object.entries(t)) n(i) && !retained(e, r) && delete t[r];
	};
	dropWhere(`delivery`, e.deliveries, (e) => e.status === `settled`), dropWhere(`turn`, e.turns, (e) => e.status === `settled`), dropWhere(`run`, e.runs, (e) => e.status === `settled`), dropWhere(`part`, e.parts, () => !0), dropWhere(`call`, e.calls, (e) => e.status === `settled`), dropWhere(`task`, e.tasks, (e) => e.status === `ended`), dropWhere(`interaction`, e.interactions, (e) => e.status === `settled`), dropWhere(`response`, e.responses, (e) => e.status === `settled`), dropWhere(`change`, e.changes, (e) => e.status === `settled`);
	for (let [t, n] of Object.entries(e.children)) (`callId` in n.owner ? e.calls[n.owner.callId] : e.tasks[n.owner.taskId]) === void 0 ? delete e.children[t] : n.deliveries !== void 0 && (e.children[t] = {
		...n,
		deliveries: void 0
	});
	for (let t of Object.values(e.calls)) t.status === `settled` && !n.has(`calls:${t.callId}`) && withholdLarge(e, t);
}
function liveTurns(e) {
	let t = /* @__PURE__ */ new Set();
	e.session.latestTurnId !== void 0 && t.add(e.session.latestTurnId);
	for (let n of Object.values(e.calls)) {
		if (n.status === `settled`) continue;
		let r = turnOf(e, {
			family: `call`,
			id: n.callId
		});
		r !== void 0 && t.add(r);
	}
	return t;
}
const MAX_KEPT_VALUE_LENGTH = 16384;
function withholdLarge(e, t) {
	let size = (e) => e === void 0 ? 0 : JSON.stringify(e)?.length ?? 0;
	let n = size(t.input);
	let r = size(t.output);
	if (n <= MAX_KEPT_VALUE_LENGTH && r <= MAX_KEPT_VALUE_LENGTH) return;
	let { input: i, output: a, ...o } = t;
	let s = { ...o };
	n <= MAX_KEPT_VALUE_LENGTH ? s.input = i : s.inputRef = {
		size: n,
		mediaType: `application/json`
	}, r <= MAX_KEPT_VALUE_LENGTH ? a !== void 0 && (s.output = a) : s.outputRef = {
		size: r,
		mediaType: `application/json`
	}, e.calls[t.callId] = s;
}
function addUsage(e, t) {
	if (e === void 0) return t;
	let n = {
		cacheReadTokens: e.cacheReadTokens + t.cacheReadTokens,
		cacheWriteTokens: e.cacheWriteTokens + t.cacheWriteTokens,
		inputTokens: e.inputTokens + t.inputTokens,
		outputTokens: e.outputTokens + t.outputTokens
	};
	return (e.costUsd !== void 0 || t.costUsd !== void 0) && (n.costUsd = (e.costUsd ?? 0) + (t.costUsd ?? 0)), n;
}
function addToTotals(e, t, n) {
	return {
		byKind: dictionary({
			...e.byKind,
			[t]: addUsage(e.byKind[t], n)
		}),
		total: addUsage(e.total, n)
	};
}
function displayName(e) {
	let t = lastSegment(e).replace(/([a-z0-9])([A-Z])/gu, `$1 $2`).replace(/([A-Z]+)([A-Z][a-z])/gu, `$1 $2`).split(SEPARATORS).filter((e) => e !== ``).map((e) => e.length > 1 && e === e.toUpperCase() ? e : e.toLowerCase());
	return t.length === 0 ? e : t.join(` `);
}
function displayTitle(e) {
	return capitalize(displayName(e));
}
function displayProperName(e) {
	let t = lastSegment(e).split(SEPARATORS).filter((e) => e !== ``).join(` `);
	return t === `` ? e : capitalize(t);
}
const SEPARATORS = /[\s_-]+/u;
function lastSegment(e) {
	return e.split(`__`).findLast((e) => e !== ``) ?? e;
}
function capitalize(e) {
	return e.charAt(0).toUpperCase() + e.slice(1);
}
function activeTurn(e) {
	if (e.session.status === `ended`) return;
	let t = e.session.latestTurnId;
	let n = t === void 0 ? void 0 : e.turns[t];
	return n !== void 0 && n.status !== `settled` ? n : void 0;
}
function interactionBatches(e, t = {}) {
	let n = /* @__PURE__ */ new Map();
	let r = Object.values(e.interactions).sort((e, t) => e.introducedAt - t.introducedAt);
	for (let e of r) {
		if (e.request.kind === `sign-in` && t.signIns !== !0) continue;
		let r = n.get(e.introducedAt);
		r === void 0 ? n.set(e.introducedAt, [e]) : r.push(e);
	}
	return [...n.values()];
}
function callOutputSource(e, t) {
	let n = /* @__PURE__ */ new Set();
	let r = e.calls[t];
	for (; r !== void 0 && !n.has(r.callId);) {
		if (n.add(r.callId), r.outcome !== `completed` || r.outputOf === void 0) return r;
		r = e.calls[r.outputOf.callId];
	}
}
function isWorking(e, t) {
	return e.session.status === `ended` || e.tasks[t]?.status !== `running` ? !1 : Object.values(e.calls).some((n) => n.status !== `settled` && callTask(e, n) === t);
}
function tasks(e, t = {}) {
	return Object.values(e.tasks).filter((n) => {
		switch (t.status) {
			case void 0: return !0;
			case `ended`: return n.status === `ended`;
			case `working`: return isWorking(e, n.taskId);
			case `idle`: return n.status === `running` && !isWorking(e, n.taskId);
		}
	});
}
function openInteractions(e, t = {}) {
	return e.session.status === `ended` ? [] : Object.values(e.interactions).filter((n) => {
		if (n.status !== `open` || t.kind !== void 0 && n.request.kind !== t.kind) return !1;
		let r = t.about;
		if (r === void 0) return !0;
		if (`callId` in r) {
			let t = e.calls[r.callId];
			return `callId` in n.subject && n.subject.callId === r.callId || n.origin?.call?.callId === r.callId || t?.taskId !== void 0 && interactionOwner(e, n).taskId === t.taskId;
		}
		return `taskId` in r ? interactionOwner(e, n).taskId === r.taskId : `turnId` in r ? interactionOwner(e, n).turnId === r.turnId : sameSubject(n.subject, r);
	}).sort((e, t) => e.introducedAt - t.introducedAt);
}
function answeredInteractionIds(e) {
	return new Set(Object.values(e.responses).filter((e) => e.status === `admitted`).map((e) => e.interactionId));
}
function waiting(e, t) {
	if (e.session.status === `ended`) return;
	let n = e.turns[t];
	if (n === void 0 || n.status === `settled`) return;
	let r = openWork(e, { turnId: t });
	if (r.runs.length > 0 || r.changes.length > 0) return { on: `session` };
	let i = new Set(openInteractions(e).flatMap((e) => `responseId` in e.subject ? [e.subject.responseId] : []));
	let responseTurn = (t) => {
		let n = ownerOf(e, {
			family: `response`,
			id: t.responseId
		}, `turn`);
		if (n !== void 0) return n;
		let r = e.deliveries[t.deliveryId]?.turnId;
		if (r !== void 0) return r;
		let i = e.interactions[t.interactionId];
		return i === void 0 ? void 0 : subjectTurn(e, i);
	};
	if (Object.values(e.responses).some((n) => n.status === `submitted` && e.interactions[n.interactionId]?.status === `open` && !i.has(n.responseId) && responseTurn(n) === t)) return { on: `session` };
	let a = Math.max(-1, ...Object.values(e.runs).filter((n) => runTurn(e, n.runId) === t).map((e) => e.introducedAt), ...Object.values(e.interactions).filter((n) => interactionOwner(e, n).turnId === t || subjectTurn(e, n) === t).map((e) => e.introducedAt), ...Object.values(e.responses).filter((n) => n.status !== `submitted` && e.deliveries[n.deliveryId]?.turnId === t).map((e) => e.introducedAt));
	if (Object.values(e.deliveries).some((e) => e.status === `consumed` && e.turnId === t && (e.consumedAt ?? -1) > a)) return { on: `session` };
	let o = Object.values(e.interactions);
	let about = (e) => new Set(o.flatMap((t) => e(t) ? [...`callId` in t.subject ? [t.subject.callId] : [], ...t.origin?.call === void 0 ? [] : [t.origin.call.callId]] : []));
	let s = about((e) => e.status === `open`);
	for (let t of s) {
		let n = e.calls[t]?.owner;
		for (; n !== void 0 && `callId` in n && !s.has(n.callId);) s.add(n.callId), n = e.calls[n.callId]?.owner;
	}
	let c = about((e) => e.status === `settled` && e.outcome === `accepted`);
	let l = Object.values(e.calls).filter((n) => n.status !== `settled` && callTurn(e, n) === t);
	let u = l.filter((e) => e.status === `running`);
	let d = answeredInteractionIds(e);
	if (!o.some((e) => e.status === `open` && e.request.kind === `sign-in` && `turnId` in e.subject && e.subject.turnId === t && !d.has(e.interactionId)) && u.some((e) => e.taskId === void 0 && e.capability.name !== `eve__task_wait` && !s.has(e.callId))) return { on: `session` };
	let f = l.filter((e) => e.status === `requested` && !s.has(e.callId));
	if (f.some((e) => c.has(e.callId)) || f.some((e) => e.capability.kind === `control` && e.capability.name === `eve__task_cancel`) || f.length > 0 && u.length === 0) return { on: `session` };
	let p = openInteractions(e).filter((n) => !d.has(n.interactionId) && !heardBack(e, n) && !(`callId` in n.subject && e.calls[n.subject.callId]?.status === `settled`) && (interactionOwner(e, n).turnId === t || subjectTurn(e, n) === t));
	if (p.length > 0) return {
		interactions: p,
		on: `interaction`
	};
	if (u.length > 0) {
		let t = new Set(u.flatMap((e) => e.taskId ?? []));
		if (u.some((e) => e.capability.name === `eve__task_wait`)) for (let n of tasks(e, { status: `working` })) t.add(n.taskId);
		return {
			on: `work`,
			calls: u,
			tasks: [...t].flatMap((t) => e.tasks[t] ?? [])
		};
	}
	return { on: `session` };
}
function heardBack(e, t) {
	let n = t.request.signIn?.waitsOn;
	return n !== void 0 && e.interactions[n]?.status === `settled`;
}
function ownApproval(e, t) {
	let n;
	for (let r of Object.values(e.interactions)) r.request.kind === `approval` && r.origin === void 0 && `callId` in r.subject && r.subject.callId === t && (n = r);
	return n;
}
function callState(e, t) {
	let n = e.calls[t];
	if (n === void 0) return;
	if (n.status === `settled`) switch (n.outcome) {
		case `completed`:
		case `failed`:
		case `rejected`: return n.outcome;
		case `interrupted`:
		case `abandoned`: return `cancelled`;
		default: return `failed`;
	}
	let r = answeredInteractionIds(e);
	let i = openInteractions(e, { about: { callId: t } }).filter((e) => !r.has(e.interactionId));
	if (i.length > 0) {
		let n = ownApproval(e, t);
		return i.some((e) => e === n) ? `approval` : `blocked`;
	}
	return n.status === `requested` ? `requested` : `running`;
}
function callLabel(e, t) {
	return e.label ?? (e.status === `settled` ? void 0 : t?.label) ?? e.capability.label ?? displayTitle(e.capability.name);
}
function callRun(e, t) {
	let n = callOwnerRoot(e, t);
	return n !== void 0 && `runId` in n ? n.runId : void 0;
}
function callOwnerRoot(e, t) {
	let n = /* @__PURE__ */ new Set();
	let r = t;
	for (; r !== void 0 && !n.has(r.callId);) {
		if (n.add(r.callId), !(`callId` in r.owner)) return r.owner;
		r = e.calls[r.owner.callId];
	}
}
function callTurn(e, t) {
	let n = callOwnerRoot(e, t);
	if (n !== void 0) {
		if (`turnId` in n) return n.turnId;
		if (`runId` in n) return e.runs[n.runId] === void 0 ? void 0 : runTurn(e, n.runId);
	}
}
function callTask(e, t) {
	return ownerOf(e, {
		family: `call`,
		id: t.callId
	}, `task`);
}
function runTurn(e, t) {
	return ownerOf(e, {
		family: `run`,
		id: t
	}, `turn`);
}
function interactionOwner(e, t) {
	let n = {
		family: `interaction`,
		id: t.interactionId
	};
	let r = {};
	for (let t of [
		`turn`,
		`task`,
		`run`,
		`change`
	]) {
		let i = ownerOf(e, n, t);
		i !== void 0 && (r[`${t}Id`] = i);
	}
	return r;
}
function openWork(e, t) {
	if (e.session.status === `ended`) return {
		calls: [],
		changes: [],
		deliveries: [],
		interactions: [],
		responses: [],
		runs: [],
		tasks: []
	};
	let n = `session` in t ? `session` : refOf(t);
	let r = openUnder(e, n);
	n !== `session` && n.family !== `turn` && isOpen(e, n) && r.push(n);
	let rows = (t) => r.flatMap((n) => {
		let r = n.family === t ? rowOf(e, t, n.id) : void 0;
		return r === void 0 ? [] : [r];
	});
	let i = new Set(n !== `session` && n.family === `turn` ? Object.values(e.responses).flatMap((t) => {
		let r = ownerOf(e, {
			family: `response`,
			id: t.responseId
		}, `turn`);
		let i = e.interactions[t.interactionId];
		return r === n.id || i !== void 0 && subjectTurn(e, i) === n.id ? [t.deliveryId] : [];
	}) : []);
	let a = [...rows(`delivery`), ...Object.values(e.deliveries).filter((e) => e.status === `admitted` && i.has(e.deliveryId))];
	return {
		calls: rows(`call`),
		changes: rows(`change`),
		deliveries: a,
		interactions: rows(`interaction`),
		responses: rows(`response`),
		runs: rows(`run`),
		tasks: rows(`task`)
	};
}
function subjectTurn(e, t) {
	let { subject: n } = t;
	if (`turnId` in n) return n.turnId;
	if (`callId` in n) {
		let t = e.calls[n.callId];
		return t === void 0 ? void 0 : callTurn(e, t);
	}
}
function sameSubject(e, t) {
	let [n, r] = Object.entries(e)[0] ?? [];
	let [i, a] = Object.entries(t)[0] ?? [];
	return n === i && r === a;
}
export { FACT_CATALOG, activeTurn, answeredInteractionIds, callLabel, callOutputSource, callRun, callState, callTask, callTurn, contentPhase, copyView, displayProperName, displayTitle, emptyPreviews, emptySessionView, foldLine, foldReceivedEvent, interactionBatches, interactionOwner, isFactType, isKnownOutcome, isOpen, isProgressType, isTerminalType, isWorking, openInteractions, openUnder, openWork, refOf, rowOf, runTurn, scopeOf, subjectTurn, tasks, waiting };
