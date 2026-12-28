import { answeredInteractionIds, interactionOwner, openInteractions } from "./eve17.mjs";
function turnStepAt(e, t, n = 1 / 0) {
	let r = 0;
	for (let i of Object.values(e.runs)) i.step === void 0 || i.introducedAt > n || `turnId` in i.owner && i.owner.turnId === t && (r = Math.max(r, i.step));
	return r;
}
function askedCall(e, t) {
	if (t.origin !== void 0) return t.origin.call;
	if (!(`callId` in t.subject)) return;
	let n = e.calls[t.subject.callId];
	if (n !== void 0) return n.input === void 0 ? {
		callId: n.callId,
		name: n.capability.name
	} : {
		callId: n.callId,
		input: n.input,
		name: n.capability.name
	};
}
function interactionPlace(e, t) {
	let n = interactionOwner(e, t);
	let r = n.turnId ?? e.session.latestTurnId ?? `turn_0`;
	let i = {
		stepIndex: turnStepAt(e, r, t.introducedAt),
		turnId: r
	};
	let a = n.taskId ?? (`taskId` in t.subject ? t.subject.taskId : void 0);
	return a !== void 0 && (i.taskId = a), i;
}
function interaction(e, t) {
	let n = e.interactions[t];
	if (n === void 0) return;
	let r = n.request;
	if (n.request.signIn !== void 0) {
		let { callbackUrl: e, ...t } = n.request.signIn;
		r = {
			...n.request,
			signIn: t
		};
	}
	let i = {
		...interactionPlace(e, n),
		interactionId: t,
		request: r,
		status: n.status
	};
	let a = askedCall(e, n);
	a !== void 0 && (i.call = a), n.outcome !== void 0 && (i.outcome = n.outcome), n.reason !== void 0 && (i.reason = n.reason);
	let o = decidingAnswer(n);
	if (n.status === `open`) for (let n of Object.values(e.responses)) n.interactionId === t && n.status !== `settled` && n.value !== void 0 && (o = {
		...n.value,
		interactionId: t
	});
	return o !== void 0 && (i.answer = o), i;
}
function decidingAnswer(e) {
	let t = e.response;
	if (t === void 0) return;
	let n = { interactionId: e.interactionId };
	return typeof t.optionId == `string` && (n.optionId = t.optionId), typeof t.text == `string` && (n.text = t.text), n.optionId === void 0 && n.text === void 0 ? void 0 : n;
}
function responderOf(e, t) {
	let n = e.responses[t];
	return n === void 0 ? void 0 : e.deliveries[n.deliveryId]?.principal;
}
function openRequests(e) {
	return e === void 0 ? [] : openInteractions(e).filter((e) => e.request.kind !== `sign-in`);
}
function openSignIns(e) {
	return e === void 0 ? [] : openInteractions(e, { kind: `sign-in` });
}
function promptQueueHead(e, t = () => !1) {
	let n = answeredInteractionIds(e);
	let r = openRequests(e).filter((e) => !t(e.interactionId) && !n.has(e.interactionId));
	return r.find((e) => e.request.kind === `budget`) ?? r[0];
}
export { askedCall, decidingAnswer, interaction, openRequests, openSignIns, promptQueueHead, responderOf };
