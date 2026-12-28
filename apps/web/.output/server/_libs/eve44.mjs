import { activeTurn, emptySessionView } from "./eve17.mjs";
function initialSessionProjection() {
	return {
		counters: {
			changes: 0,
			runs: 0
		},
		view: emptySessionView()
	};
}
function foldSession(e, t) {
	let n = /* @__PURE__ */ new Set();
	for (let r of t) switch (r.type) {
		case `model.requested`:
			e = {
				...e,
				counters: {
					...e.counters,
					runs: e.counters.runs + 1
				}
			};
			break;
		case `context.started`:
			e = {
				...e,
				counters: {
					...e.counters,
					changes: e.counters.changes + 1
				}
			};
			break;
		case `interaction.settled`: {
			let t = e.view.interactions[r.data.interactionId];
			if (t?.request.kind !== `budget` || t.origin !== void 0 || !(`turnId` in t.subject) || t.outcome !== `accepted` || r.data.outcome !== `accepted` || t.closedAt !== e.view.position - 1 || n.has(t.interactionId)) break;
			n.add(t.interactionId), e = {
				...e,
				usageWindow: {
					interactionId: t.interactionId,
					index: (e.usageWindow?.index ?? 0) + 1,
					start: e.view.usage.total
				}
			};
			break;
		}
		case `content.delta`:
			r.data.kind === `text` && r.data.delta.length > 0 && (e = markOutputStarted(e, r.scope?.runId));
			break;
		case `content.completed`: {
			let { kind: t, runId: n, value: i } = r.data;
			(t === `result` || t === `text` && typeof i == `string` && i.length > 0) && (e = markOutputStarted(e, n));
			break;
		}
	}
	return e;
}
function markOutputStarted(e, t) {
	let n = t === void 0 ? activeTurnIdOf(e) : runTurnId(e, t);
	return n === void 0 || e.outputStarted === n ? e : {
		...e,
		outputStarted: n
	};
}
function activeTurnIdOf(e) {
	return activeTurn(e.view)?.turnId;
}
function latestTurnIdOf(e) {
	return e.view.session.latestTurnId;
}
function runTurnId(e, t) {
	let n = e.view.runs[t]?.owner;
	return n !== void 0 && `turnId` in n ? n.turnId : void 0;
}
function nextRunId(e) {
	return `run_${String(e.counters.runs)}`;
}
function nextChangeId(e) {
	return `change_${String(e.counters.changes)}`;
}
function openRunOf(e, t) {
	let n;
	for (let r of Object.values(e.view.runs)) {
		if (r.status === `settled` || !(`turnId` in r.owner) || r.owner.turnId !== t) continue;
		let e = r.step ?? 0;
		(n === void 0 || e >= n.step) && (n = {
			runId: r.runId,
			step: e
		});
	}
	return n?.runId;
}
function turnSequence(e) {
	let t = /^turn_(\d+)$/.exec(e);
	return t === null ? void 0 : Number(t[1]);
}
function turnCoordinates(e) {
	let t = activeTurnIdOf(e);
	if (t !== void 0) return turnCoordinatesOf(e, t);
	let n = e.view.session.turnCount;
	return {
		sequence: n,
		stepIndex: 0,
		turnId: `turn_${n}`
	};
}
function turnCoordinatesOf(e, t) {
	let n = e.view.turns[t]?.runs ?? 0;
	let { latestTurnId: r, turnCount: i } = e.view.session;
	return {
		sequence: (t === r ? Math.max(0, i - 1) : void 0) ?? turnSequence(t) ?? Math.max(0, i - 1),
		stepIndex: Math.max(0, n - 1),
		turnId: t
	};
}
export { activeTurnIdOf, foldSession, initialSessionProjection, latestTurnIdOf, nextChangeId, nextRunId, openRunOf, turnCoordinates, turnCoordinatesOf };
