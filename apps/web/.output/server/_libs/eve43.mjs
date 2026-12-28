import { openRequests } from "./eve18.mjs";
import { FACT_CATALOG, activeTurn, copyView, emptySessionView, foldLine, foldReceivedEvent, interactionOwner, isFactType, isKnownOutcome, isOpen, isProgressType, isTerminalType, openUnder, refOf, rowOf, subjectTurn, waiting } from "./eve17.mjs";
import { activeTurnIdOf, foldSession, initialSessionProjection, openRunOf, turnCoordinates } from "./eve44.mjs";
import "./eve38.mjs";
const TURN_STATE_KEY = `eve.harness.turnState`;
const EMPTY_TURN_STATE = {
	remembered: {},
	suspended: []
};
function readTurnState(e) {
	let t = e?.[TURN_STATE_KEY];
	if (t === void 0) return EMPTY_TURN_STATE;
	if (t.programs === void 0) return t;
	let { programs: n, ...r } = t;
	if (n.length === 0) return r;
	let i = n.map((e) => ({
		callId: e.callId,
		kind: `code-mode`,
		onSteer: `cancel`,
		state: e,
		version: 1
	}));
	let a = r.continuations ?? [];
	let o = new Set(a.map((e) => e.callId));
	return {
		...r,
		continuations: [...a, ...i.filter((e) => !o.has(e.callId))]
	};
}
function writeTurnState(e, t) {
	let n = { ...e.state };
	return t.suspended.length === 0 && t.queued === void 0 && (t.continuations?.length ?? 0) === 0 && t.missingFinalOutputRetries === void 0 && Object.keys(t.remembered).length === 0 ? delete n[TURN_STATE_KEY] : n[TURN_STATE_KEY] = t, {
		...e,
		state: Object.keys(n).length === 0 ? void 0 : n
	};
}
function pendingTaskToolCalls(e) {
	let t = /* @__PURE__ */ new Set();
	for (let n of e) if (typeof n.content != `string`) for (let e of n.content) e.type === `tool-result` && t.add(e.toolCallId);
	let n = [];
	for (let r of e) if (r.role === `assistant` && typeof r.content != `string`) for (let e of r.content) {
		if (e.type !== `tool-call` || t.has(e.toolCallId)) continue;
		let r = typeof e.input == `object` && e.input !== null ? e.input : {};
		if (e.toolName === "eve__task_cancel") {
			let t = String(Reflect.get(r, `taskId`));
			n.push({
				callId: e.toolCallId,
				kind: "eve__task_cancel",
				taskId: t
			});
		} else if (e.toolName === "eve__task_wait") {
			let t = Reflect.get(r, `timeoutSeconds`);
			n.push({
				callId: e.toolCallId,
				kind: "eve__task_wait",
				timeoutMs: typeof t == `number` ? t * 1e3 : 18e5
			});
		}
	}
	return n;
}
function isKnownRecordType(e) {
	return isFactType(e) || isProgressType(e);
}
function linesOf(e, t) {
	let n = [];
	let r = [];
	let flush = () => {
		r.length !== 0 && (n.push({
			at: t,
			facts: r
		}), r = []);
	};
	for (let t of e) isProgressType(t.type) ? (flush(), n.push({ progress: t })) : r.push(t);
	return flush(), n;
}
function eventsOfLine(e, t, n) {
	let r = `facts` in e ? e.facts : [e.progress];
	let i = `facts` in e ? e.at : n;
	let a = [];
	r.forEach((e, n) => {
		if (typeof e != `object` || !e) return;
		let r = e;
		isKnownRecordType(r.type) && a.push({
			...r,
			meta: {
				at: i,
				endOfLine: !1,
				position: {
					index: n,
					line: t
				}
			}
		});
	});
	let o = a.at(-1);
	return o !== void 0 && (a[a.length - 1] = {
		...o,
		meta: {
			...o.meta,
			endOfLine: !0
		}
	}), a;
}
function createEventReader(e = (/* @__PURE__ */ new Date(0)).toISOString()) {
	let t = e;
	return { read(e, n) {
		return `facts` in e && (t = e.at), eventsOfLine(e, n, t);
	} };
}
function checksSessionEvents() {
	let e = process.env.EVE_CHECK_SESSION_EVENTS;
	return e === `1` || e !== `0` && process.env.EVE_DEV === `1`;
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
const ID_FIELDS = {
	callId: `call`,
	changeId: `change`,
	deliveryId: `delivery`,
	interactionId: `interaction`,
	responseId: `response`,
	runId: `run`,
	taskId: `task`,
	turnId: `turn`
};
function referencesOf(e, t) {
	let n = [];
	for (let [r, i] of Object.entries(e)) {
		if (r === t) continue;
		let e = ID_FIELDS[r];
		if (e !== void 0 && typeof i == `string` && n.push({
			family: e,
			id: i
		}), r === `owner` || r === `subject` || r === `startedBy`) {
			let e = refOf(i);
			e !== void 0 && n.push(e);
		}
	}
	return n;
}
function createStreamChecker(e = {}) {
	let t = e.seed === void 0 ? emptySessionView() : copyView(e.seed);
	let n = /* @__PURE__ */ new Set();
	let r = /* @__PURE__ */ new Set();
	let i = t.position - 1;
	return { check(n, r) {
		let a = [];
		if (r <= i) return a;
		i = r;
		let report = (e, t, n = {}) => a.push({
			message: t,
			position: r,
			rule: e,
			...n
		});
		if (`progress` in n) return checkProgress(n.progress, report), foldReceivedEvent(t, {
			meta: { position: {
				index: 0,
				line: r
			} },
			type: ``
		}), a;
		if (!Array.isArray(n.facts) || n.facts.length === 0) return report(`envelope`, `A commit holds at least one fact.`), a;
		let o = [];
		n.facts.forEach((i, a) => {
			let s = i;
			let c = {
				index: a,
				type: s?.type
			};
			let fail = (e, t) => report(e, t, c);
			if (typeof s != `object` || !s || typeof s.type != `string`) fail(`envelope`, `A fact has no type.`);
			else {
				if (s.type.split(`.`).length !== 2 && fail(`envelope`, `"${s.type}" isn't family.verb.`), isFactType(s.type)) {
					let n = e.validate?.(s, `fact`);
					if (n !== void 0) {
						fail(`schema`, n);
						return;
					}
					if (t.session.status === `ended`) {
						fail(`after-session-end`, `${s.type} follows session.ended.`);
						return;
					}
					let r = checkFact(s, fail);
					r !== void 0 && o.push({
						index: a,
						ref: r
					});
				}
				foldReceivedEvent(t, {
					...s,
					meta: {
						at: n.at,
						endOfLine: a === n.facts.length - 1,
						position: {
							index: a,
							line: r
						}
					}
				});
			}
		}), checkWaitPromises(n.facts, report);
		for (let { index: e, ref: n } of o) {
			let r = n === `session` ? `the session` : `${n.family} "${n.id}"`;
			for (let i of openUnder(t, n)) report(`closure`, `${i.family} "${i.id}" is still open when ${r} ends.`, { index: e });
		}
		return a;
	} };
	function checkFact(e, n) {
		let r = FACT_CATALOG[e.type];
		let i = e.data;
		if (isTerminalType(e.type) && !isKnownOutcome(e.type, i.outcome) && n(`closed-outcome`, `${e.type} has outcome "${String(i.outcome)}", outside its closed set.`), e.type === `session.started`) {
			t.session.status !== `new` && n(`introduced-twice`, `session.started appears twice.`);
			return;
		}
		if (t.session.status === `new` && n(`introduce-before-reference`, `${e.type} precedes session.started.`), e.type === `session.ended`) return `session`;
		for (let a of referencesOf(i, r.idField)) rowOf(t, a.family, a.id) === void 0 && n(`introduce-before-reference`, `${e.type} names ${a.family} "${a.id}" before it was introduced.`);
		if (e.type === `turn.started`) {
			let e = activeTurn(t);
			e !== void 0 && n(`one-open-turn`, `turn ${String(i.turnId)} started while turn ${e.turnId} is open.`);
		}
		if (e.type === `turn.paused`) for (let { interactionId: r } of e.data.awaiting) {
			let i = t.interactions[r];
			let a = i !== void 0 && (interactionOwner(t, i).turnId === e.data.turnId || subjectTurn(t, i) === e.data.turnId);
			i?.status === `open` && a || n(`paused-on-person`, `turn.paused awaits "${r}", not open under its turn.`);
		}
		e.type === `call.started` && checkCleared(e.data, n), e.type === `call.started` && e.data.taskId !== void 0 && t.tasks[e.data.taskId]?.status === `ended` && n(`serves-running-task`, `call.started names task "${e.data.taskId}" after it ended.`);
		let a = TREE_FAMILY[r.family];
		let o = i[r.idField];
		if (a === void 0 || typeof o != `string`) return;
		let s = {
			family: a,
			id: o
		};
		let c = rowOf(t, a, o);
		switch (r.role) {
			case `introduces`:
				c !== void 0 && n(`introduced-twice`, `${e.type} introduces ${a} "${o}" again.`);
				return;
			case `complete`: {
				c !== void 0 && n(`one-terminal`, `${a} "${o}" completes twice.`);
				let r = i.runId === void 0 ? refOf(e.scope?.turnId === void 0 ? void 0 : { turnId: e.scope.turnId }) : refOf({ runId: String(i.runId) });
				if (r === void 0) {
					n(`schema`, `${a} "${o}" names no run, and its scope names no turn.`);
					return;
				}
				rowOf(t, r.family, r.id) === void 0 ? i.runId === void 0 && n(`introduce-before-reference`, `${a} "${o}" names turn "${r.id}" before it was introduced.`) : isOpen(t, r) || n(`closure`, `${a} "${o}" completes after its ${r.family} settled.`);
				return;
			}
			case `updates`:
				c === void 0 ? n(`introduce-before-reference`, `${e.type} names ${a} "${o}" before it was introduced.`) : isOpen(t, s) ? checkAttempt(e, n) : n(`one-terminal`, `${e.type} updates ${a} "${o}" after it ended.`);
				return;
			case `terminal`:
				if (c === void 0) {
					n(`introduce-before-reference`, `${e.type} ends ${a} "${o}" before it was introduced.`);
					return;
				}
				if (!isOpen(t, s)) {
					n(`one-terminal`, `${e.type} ends ${a} "${o}" a second time.`);
					return;
				}
				return s;
			default: return;
		}
	}
	function checkWaitPromises(e, n) {
		e.forEach((e, r) => {
			let i = e?.type === `turn.paused` || e?.type === `delivery.settled` && e.data.outcome === `awaiting-input` ? e.data.turnId : void 0;
			if (i !== void 0 && waiting(t, i)?.on !== `interaction` && n(`paused-on-person`, `${e.type} announces a wait turn ${i} doesn't have.`, { index: r }), e?.type !== `interaction.settled` || e.data.outcome !== `accepted` && e.data.outcome !== `declined`) return;
			let own = (e) => e?.request.kind === `approval` && e.origin === void 0;
			let a = t.interactions[e.data.interactionId];
			own(a) && Object.values(t.interactions).filter((e) => own(e) && e.introducedAt === a.introducedAt && e.status === `open`).length > 0 && n(`batch-settles-together`, `"${a.interactionId}" settled apart from its batch.`, { index: r });
		});
	}
	function checkCleared(e, n) {
		let { callId: r, clearedBy: i } = e;
		let a = Object.values(t.interactions).filter((e) => e.request.kind === `approval` && e.origin === void 0 && `callId` in e.subject && e.subject.callId === r).sort((e, t) => e.introducedAt - t.introducedAt);
		let o = i !== void 0 && `interactionId` in i ? i.interactionId : void 0;
		let s = a.at(-1);
		s === void 0 ? o !== void 0 && n(`cleared-before-start`, `call "${r}" names "${o}", not an approval of it.`) : a.some((e) => e.status === `open`) ? n(`cleared-before-start`, `call "${r}" starts while its approval is open.`) : s.outcome === `accepted` ? o !== s.interactionId && n(`cleared-before-start`, `call "${r}" starts cleared by ${JSON.stringify(i ?? null)}, not by its approval "${s.interactionId}".`) : n(`cleared-before-start`, `call "${r}" starts after its approval settled "${String(s.outcome)}".`);
	}
	function checkAttempt(e, n) {
		if (e.type !== `model.started` && e.type !== `model.retried`) return;
		let { attempt: r, runId: i } = e.data;
		let a = t.runs[i]?.attempt;
		e.type === `model.started` && a !== void 0 && r <= a && n(`attempts`, `run "${i}" starts attempt ${r} after attempt ${a}.`), e.type === `model.retried` && r !== a && n(`attempts`, `run "${i}" retries attempt ${r}, but its current is ${a}.`);
	}
	function checkProgress(i, a) {
		let o = i;
		if (typeof o != `object` || !o || !isProgressType(o.type)) return;
		let s = { type: o.type };
		let c = e.validate?.(o, `progress`);
		if (c !== void 0) a(`schema`, c, s);
		else if (t.session.status === `ended`) a(`after-session-end`, `${o.type} follows session.ended.`, s);
		else switch (o.type) {
			case `content.delta`: {
				let { partId: e, kind: r } = o.data;
				if (t.parts[e] !== void 0) a(`progress`, `content.delta for part "${e}" after it completed.`, s);
				else if (!n.has(e)) {
					r === void 0 && a(`progress`, `content.delta for unannounced part "${e}" has no kind.`, s);
					let i = o.scope?.runId;
					i !== void 0 && isOpen(t, {
						family: `run`,
						id: i
					}) || a(`progress`, `content.delta announces part "${e}" outside an open run.`, s), n.add(e);
				}
				return;
			}
			case `call.input`: {
				let { callId: e, name: n } = o.data;
				let i = t.calls[e];
				i !== void 0 && i.status === `settled` ? a(`progress`, `call.input for call "${e}" after it settled.`, s) : i === void 0 && !r.has(e) && (n === void 0 && a(`progress`, `call.input for unannounced call "${e}" has no name.`, s), r.add(e));
				return;
			}
			case `call.progress`:
				isOpen(t, {
					family: `call`,
					id: o.data.callId
				}) || a(`progress`, `call.progress for call "${o.data.callId}" that isn't running.`, s);
				return;
		}
	}
}
function checkFoldedLine(e, t, n) {
	if (!checksSessionEvents() || !(`facts` in t)) return;
	let r = t.facts[0]?.type === `session.started`;
	let a = createStreamChecker({ seed: e.session.status === `new` && !r ? {
		...e,
		session: {
			...e.session,
			status: `open`
		}
	} : e }).check(t, n);
	if (a.length !== 0) throw Error(`Session event contract: ${a.map((e) => `${e.rule} at ${e.position}:${e.index ?? `progress`}: ${e.message}`).join(`; `)}`);
}
function advanceProjection(e, t, n, r) {
	if (n < e.view.position) return e;
	let i = `facts` in t ? (() => {
		let r = copyView(e.view);
		return foldLine(r, t, n, { retention: `operational` }), r;
	})() : {
		...e.view,
		position: Math.max(e.view.position, n + 1)
	};
	return foldSession({
		...e,
		view: i
	}, r);
}
function foldEvents(e, t, n = (/* @__PURE__ */ new Date()).toISOString()) {
	let r = e;
	for (let e of linesOf(t, n)) {
		let t = `facts` in e ? e.facts : [e.progress];
		let n = r.view.position;
		checkFoldedLine(r.view, e, n), r = advanceProjection(r, e, n, t);
	}
	return r;
}
function saveProjection(e, t) {
	return {
		...e,
		state: {
			...e.state,
			["eve.harness.sessionProjection"]: t
		}
	};
}
function storedProjection(e) {
	let t = e?.["eve.harness.sessionProjection"];
	if (t === void 0) return initialSessionProjection();
	let n = initialSessionProjection();
	let r = {
		counters: t.counters ?? n.counters,
		view: t.view ?? n.view,
		usageWindow: t.usageWindow
	};
	return t.outputStarted === void 0 ? r : {
		...r,
		outputStarted: t.outputStarted
	};
}
function turnPosition(e) {
	let { sequence: t, stepIndex: n } = turnCoordinates(e);
	let r = activeTurnIdOf(e);
	let i = {
		sessionStarted: e.view.session.status !== `new`,
		sequence: t,
		stepIndex: n,
		turnId: r ?? ``
	};
	if (r === void 0) return i;
	e.outputStarted === r && (i.assistantOutputStarted = !0);
	let a = openRunOf(e, r);
	return a !== void 0 && (i.runId = a), i;
}
function activeTurnId(e) {
	return e.turnId === `` ? `turn_${e.sequence}` : e.turnId;
}
function isBetweenTurns(e) {
	return activeTurnIdOf(e) === void 0;
}
function queuedInput(e) {
	return readTurnState(e).queued;
}
function suspendedSteps(e) {
	return readTurnState(e).suspended;
}
function answeredCallIds(e) {
	let t = /* @__PURE__ */ new Set();
	for (let n of e) if ((n.role === `tool` || n.role === `assistant`) && typeof n.content != `string`) for (let e of n.content) e.type === `tool-result` && t.add(e.toolCallId);
	return t;
}
function runningTasks(e) {
	let t = answeredCallIds(e.messages);
	return e.tasks.filter((e) => !t.has(e.callId));
}
function runtimeWait(e) {
	let t = suspendedSteps(e).flatMap((e) => {
		let t = runningTasks(e);
		let n = pendingTaskToolCalls(e.messages);
		return t.length === 0 && n.length === 0 ? [] : [{
			step: e,
			tasks: t,
			taskToolCalls: n
		}];
	});
	let n = t[0];
	if (n === void 0) return;
	let r = t.flatMap((e) => e.tasks);
	let i = t.flatMap((e) => e.taskToolCalls);
	return {
		callIds: [...r.map((e) => e.callId), ...i.map((e) => e.callId)],
		event: n.step.event,
		taskToolCalls: i,
		tasks: r
	};
}
function stepForRequest(e, t) {
	return e.turn.suspended.find((e) => e.requests.some((e) => e.interactionId === t));
}
function ownOpenRequestIds(e) {
	return new Set(openRequests(e.projection.view).filter((t) => t.origin === void 0 && interactionOwner(e.projection.view, t).taskId === void 0 && !e.relayedRequestIds.has(t.interactionId)).map((e) => e.interactionId));
}
function endingStepKeys(e) {
	return new Set(e.turn.suspended.flatMap((e) => e.endsTurn === !0 ? [stepCoordinatesKey(e.event)] : []));
}
function committedEndingStep(e, t) {
	if (t.size === 0) return !1;
	let n = new Set(e.turn.suspended.map((e) => stepCoordinatesKey(e.event)));
	return [...t].some((e) => !n.has(e));
}
function parkedCallsAnswered(e, t) {
	return e.every((e) => {
		let n = answeredCallIds(e.messages);
		return e.messages.every(({ content: e, role: r }) => r !== `assistant` || typeof e == `string` || e.every((e) => e.type !== `tool-call` || n.has(e.toolCallId) || e.providerExecuted !== !0 && t.has(e.toolCallId)));
	});
}
function stepCoordinatesKey(e) {
	return `${e.turnId}:${e.sequence}:${e.stepIndex}`;
}
export { activeTurnId, advanceProjection, answeredCallIds, checkFoldedLine, checksSessionEvents, committedEndingStep, createEventReader, createStreamChecker, endingStepKeys, eventsOfLine, foldEvents, isBetweenTurns, linesOf, ownOpenRequestIds, parkedCallsAnswered, queuedInput, readTurnState, runningTasks, runtimeWait, saveProjection, stepForRequest, storedProjection, suspendedSteps, turnPosition, writeTurnState };
