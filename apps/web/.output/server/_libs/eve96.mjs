import { interactionOwner } from "./eve17.mjs";
import { activeTurnIdOf } from "./eve44.mjs";
const SIGN_IN_DECLINED = `access_denied`;
function withSignIns(e, t) {
	let n = resolveActiveAuthorizationChallenges(t);
	let r = supersededChallenges(e, n);
	return [...e.filter((e) => !r.includes(e)), ...n];
}
function resolveActiveAuthorizationChallenges(e) {
	return e.filter((t, n) => !e.slice(n + 1).some((e) => sameSignIn(t, e)));
}
function supersededChallenges(e, t) {
	return e.filter((e) => t.some((t) => sameSignIn(e, t)));
}
function terminalSignInFailure(e, t) {
	let n = activeTurnIdOf(e);
	if (n === void 0) return;
	let r = e.view;
	return Object.values(r.interactions).find((e) => {
		let i = e.request.signIn;
		return i !== void 0 && interactionOwner(r, e).turnId === n && rulesOutReasking(e) && sameSignIn({
			candidateId: `responseId` in e.subject ? e.subject.responseId : void 0,
			grant: i.grant,
			name: i.name,
			principal: i.principal
		}, t);
	});
}
function rulesOutReasking(e) {
	let { outcome: t } = e;
	switch (t) {
		case void 0:
		case `accepted`:
		case `invalid`: return !1;
		case `failed`: return e.response?.retryable === !1;
		case `declined`:
		case `withdrawn`:
		case `interrupted`:
		case `abandoned`:
		case `expired`: return !0;
		default: return t;
	}
}
function sameSignIn(e, t) {
	let n = e.grant !== void 0 && e.grant === t.grant && e.candidateId === t.candidateId;
	return (e.name === t.name || n) && samePrincipal(e.principal, t.principal);
}
function sameRelayedSignIn(e, t) {
	return e.grant !== void 0 && e.grant === t.grant && samePrincipal(e.principal, t.principal) && callbackOrigin(e.callbackUrl) !== void 0 && callbackOrigin(e.callbackUrl) === callbackOrigin(t.callbackUrl);
}
function waitingSignIn(e, t, n, r = /* @__PURE__ */ new Set()) {
	let i = t.request.signIn;
	if (i === void 0 || i.waitsOn !== void 0 || `responseId` in t.subject || n === void 0 || !n(t)) return t;
	let a = Object.values(e.interactions).find((e) => e.status === `open` && !r.has(e.interactionId) && !(`responseId` in e.subject) && e.request.signIn !== void 0 && e.request.signIn.waitsOn === void 0 && sameRelayedSignIn(e.request.signIn, i));
	return a === void 0 ? t : {
		...t,
		request: {
			...t.request,
			signIn: {
				...i,
				waitsOn: a.interactionId
			}
		}
	};
}
function callbackOrigin(e) {
	if (e !== void 0 && URL.canParse(e)) return new URL(e).origin;
}
function samePrincipal(e, t) {
	return e === void 0 || t === void 0 ? e === t : e.type === t.type && e.id === t.id && e.issuer === t.issuer;
}
function signInAttemptKey(e) {
	return e.attemptId ?? e.candidateId ?? e.name;
}
export { SIGN_IN_DECLINED, resolveActiveAuthorizationChallenges, sameRelayedSignIn, signInAttemptKey, supersededChallenges, terminalSignInFailure, waitingSignIn, withSignIns };
