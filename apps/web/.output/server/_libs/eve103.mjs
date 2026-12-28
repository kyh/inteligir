import { ContextKey, SessionIdKey, contextStorage, loadContext } from "./eve14.mjs";
import { sessionCommandHookToken, sessionInboxHookToken } from "./eve13.mjs";
import { createEveConnectionCallbackRoutePath } from "./eve32.mjs";
const EVE_NAMED_AGENT_MOUNT_PATTERN = /^\/eve\/[a-z0-9][a-z0-9_-]*$/;
const EVE_NAMED_AGENT_PROTOCOL_PATTERN = /^\/eve\/[a-z0-9][a-z0-9_-]*\/v1$/;
function joinEveRoutePath(e, t) {
	let n = trimTrailingSlash(e);
	let r = t.startsWith(`/`) ? t : `/${t}`;
	if (r === "/eve/v1" || r.startsWith(`/eve/v1/`)) {
		if (n === "/eve/v1") return r;
		if (EVE_NAMED_AGENT_MOUNT_PATTERN.test(n)) return `${n}${r.slice(4)}`;
		if (EVE_NAMED_AGENT_PROTOCOL_PATTERN.test(n)) return `${n}${r.slice(7)}`;
	}
	return `${n}${r}`;
}
function normalizePublicEveRoutePath(e) {
	return e.replace(/^\/eve\/[a-z0-9][a-z0-9_-]*\/v1(?=\/|$)/, "/eve/v1");
}
function trimTrailingSlash(e) {
	return e === `/` ? `` : e.endsWith(`/`) ? e.slice(0, -1) : e;
}
function normalizePublicRoutePrefix(e) {
	let t = e?.trim();
	if (t === void 0 || t.length === 0) return;
	let n = (t.startsWith(`/`) ? t : `/${t}`).replace(/\/+$/, ``);
	return n.length === 0 ? void 0 : n;
}
function resolveVercelProductionCallbackBaseUrl() {
	return process.env.VERCEL_ENV === `production` && process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : null;
}
function resolveWorkflowCallbackBaseUrl(e) {
	let t = process.env.WORKFLOW_LOCAL_BASE_URL?.trim() || void 0;
	let n = (resolveVercelProductionCallbackBaseUrl() ?? t ?? e).replace(/\/$/, ``);
	let r = normalizePublicRoutePrefix(process.env["EVE_PUBLIC_ROUTE_PREFIX"]);
	return r === void 0 ? n : `${n}${r}`;
}
function createBrowserCallbackUrl(e, t) {
	let n = new URL(t, `http://eve.local`);
	let r = new URL(e);
	return r.pathname = joinEveRoutePath(r.pathname, n.pathname), r.search = n.search, r.toString();
}
function createWorkflowCallbackUrl(e, t) {
	return createBrowserCallbackUrl(e, t);
}
const ENCODING = `0123456789ABCDEFGHJKMNPQRSTVWXYZ`;
const TIME_MAX = 2 ** 48 - 1;
function createUlidFactory() {
	let e = -1;
	let t = /* @__PURE__ */ new Uint8Array(10);
	return function() {
		let n = Date.now();
		if (!Number.isInteger(n) || n < 0 || n > TIME_MAX) throw Error(`Cannot mint a ULID: timestamp must be an integer from 0 to ${TIME_MAX}.`);
		if (n > e) e = n, randomFill(t);
		else if (!incrementRandom(t)) {
			if (e === TIME_MAX) throw Error(`Cannot mint a ULID: random component overflowed at the maximum timestamp.`);
			e += 1, randomFill(t);
		}
		return `${encodeTime(e)}${encodeRandom(t)}`;
	};
}
const createUlid = createUlidFactory();
function randomFill(e) {
	let t = globalThis.crypto;
	if (typeof t?.getRandomValues != `function`) throw Error(`Cannot mint a ULID: globalThis.crypto.getRandomValues is unavailable.`);
	t.getRandomValues(e);
}
function encodeTime(e) {
	let t = e;
	let n = ``;
	for (let e = 0; e < 10; e += 1) n = ENCODING[t % 32] + n, t = Math.floor(t / 32);
	return n;
}
function encodeRandom(e) {
	let t = 0;
	let n = 0;
	let r = ``;
	for (let i of e) {
		for (t = t << 8 | i, n += 8; n >= 5;) n -= 5, r += ENCODING[t >>> n & 31];
		t &= (1 << n) - 1;
	}
	return r;
}
function incrementRandom(e) {
	for (let t = e.length - 1; t >= 0; --t) {
		let n = e[t] ?? 0;
		if (n < 255) return e[t] = n + 1, e.fill(0, t + 1), !0;
	}
	return !1;
}
const AUTHORIZATION_PENDING_BRAND = `__eveAuthorizationPending`;
const AUTHORIZATION_SIGNAL = Symbol.for(`eve.authorizationSignal`);
function requestAuthorization(e) {
	return {
		[AUTHORIZATION_SIGNAL]: !0,
		challenges: e
	};
}
function getAuthorizationResult(e) {
	let t = loadContext().get(PendingAuthorizationResultKey);
	if (t && t.length !== 0) return e === void 0 ? t[0] : t.find((t) => t.name === e);
}
function getAuthorizationResults() {
	return loadContext().get(PendingAuthorizationResultKey) ?? [];
}
function hasPendingAuthorizationResult(e, t) {
	let n = contextStorage.getStore()?.get(PendingAuthorizationResultKey);
	return n === void 0 || n.length === 0 ? !1 : n.some((n) => n.name === e && (t === void 0 || n.instanceId === void 0 || n.instanceId === t));
}
function consumeAuthorizationResult(e, t) {
	let n = loadContext();
	let r = n.get(PendingAuthorizationResultKey);
	if (!r || r.length === 0) return;
	let i = r.findIndex((n) => n.name === e && n.instanceId === t);
	if (i === -1 && t !== void 0 && r.some((t) => t.name === e && t.instanceId !== void 0)) throw Error(`Authorization for "${e}" cannot complete because its resolved connection changed while sign-in was pending. Start sign-in again.`);
	if (i === -1) return;
	let a = r[i];
	let o = r.filter((e, t) => t !== i);
	return n.delete(PendingAuthorizationResultKey), o.length > 0 && n.set(PendingAuthorizationResultKey, o), a;
}
function getHookUrl(e, t) {
	let n = loadContext();
	let r = n.get(SessionIdKey);
	let i = n.get(CallbackBaseUrlKey);
	let a = n.get(AuthorizationHookKey) ?? (r ? authHookToken(r) : void 0);
	if (a && i) return createBrowserCallbackUrl(i, createEveConnectionCallbackRoutePath(e, t, a));
}
function createAuthorizationAttempt(e) {
	let t = createUlid();
	let n = getHookUrl(e, t);
	return n === void 0 ? void 0 : {
		attemptId: t,
		hookUrl: n
	};
}
function isAuthorizationSignal(e) {
	return typeof e != `object` || !e ? !1 : e[AUTHORIZATION_SIGNAL] === !0;
}
function isAuthorizationPendingModelOutput(e) {
	return typeof e != `object` || !e ? !1 : e[AUTHORIZATION_PENDING_BRAND] === !0;
}
function authorizationPendingAsJsonObject(e) {
	return {
		[AUTHORIZATION_PENDING_BRAND]: !0,
		connections: [...e.connections]
	};
}
function modelFacingAuthorizationOutput(e) {
	return authorizationPendingAsJsonObject({ connections: e.challenges.map((e) => e.name) });
}
function authorizationPendingModelText(e) {
	return e.length === 0 ? `Authorization required. Waiting for the user to sign in.` : e.length === 1 ? `Authorization required for ${e[0]}. Waiting for the user to sign in.` : `Authorization required for ${e.join(`, `)}. Waiting for the user to sign in.`;
}
function authHookToken(e) {
	return sessionInboxHookToken(sessionCommandHookToken(e));
}
const PendingAuthorizationResultKey = new ContextKey(`eve.pendingAuthorizationResult`);
const SignInCompletedKey = new ContextKey(`eve.signInCompleted`);
const CallbackBaseUrlKey = new ContextKey(`eve.callbackBaseUrl`);
const AuthorizationHookKey = new ContextKey(`eve.authorizationHook`);
export { AuthorizationHookKey, CallbackBaseUrlKey, PendingAuthorizationResultKey, SignInCompletedKey, authHookToken, authorizationPendingAsJsonObject, authorizationPendingModelText, consumeAuthorizationResult, createAuthorizationAttempt, createUlid, createWorkflowCallbackUrl, getAuthorizationResult, getAuthorizationResults, getHookUrl, hasPendingAuthorizationResult, isAuthorizationPendingModelOutput, isAuthorizationSignal, joinEveRoutePath, modelFacingAuthorizationOutput, normalizePublicEveRoutePath, normalizePublicRoutePrefix, requestAuthorization, resolveWorkflowCallbackBaseUrl };
