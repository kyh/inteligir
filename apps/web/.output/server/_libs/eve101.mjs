import { createLogger, logError } from "./eve11.mjs";
import { ConnectionAuthorizationFailedError, ConnectionAuthorizationRequiredError, isConnectionAuthorizationRequiredError } from "./eve12.mjs";
import { AgentSessionRuntimeOverridesKey, AuthKey, ContextKey, DynamicSubagentAgentConfigKey, SteeredByKey, contextStorage, loadContext } from "./eve14.mjs";
import { readSessionSchedule } from "./eve15.mjs";
import { parseJsonValue } from "./eve16.mjs";
import { assertAuthKey, compiledBundleOf, loadDynamicRuntimeModelDefinition, normalizeAgentDefinition, normalizeAuthorizationSpec, resolveRuntimeModelSelection, sanitizeScopeSegment, shouldMockAuthoredRuntimeModels } from "./eve19.mjs";
import { Fc } from "./eve21.mjs";
import "./eve23.mjs";
import { toError, toErrorMessage } from "./eve26.mjs";
import { dynamicEvaluate } from "./eve36.mjs";
import { isDynamicModelDefinition } from "./eve37.mjs";
import { holdCallerIdentity, isSteeredApprovalPolicy, markSteeredApprovalPolicy, normalizeApprovalStatus, requesterOnlyResponse, resolveApprovalPolicy, withModelCall } from "./eve95.mjs";
import { hasPendingAuthorizationResult } from "./eve103.mjs";
import { forwardSessionFastPaths } from "./eve104.mjs";
import { buildCallbackContext } from "./eve105.mjs";
import { isVercelOidcIssuer } from "./eve106.mjs";
import { sessionAgent } from "./eve107.mjs";
import { isDefinedAgent } from "./eve116.mjs";
async function force(e) {
	return typeof e == `function` ? await e() : e;
}
function once(e) {
	let t;
	return () => t ??= Promise.resolve().then(e);
}
const SECTION_ORDER = {
	instructions: 10,
	workspace: 20,
	skills: 40,
	dynamicInstructions: 100,
	approvals: 300
};
function section(e, t, n) {
	return {
		key: e,
		order: n.order,
		part: n.part ?? `base`,
		text: t
	};
}
function renderSystem(e) {
	let t = e.map((e, t) => ({
		index: t,
		section: e
	})).sort((e, t) => e.section.order - t.section.order || e.index - t.index).map(({ section: e }) => e);
	let n = t.filter((e) => e.part === `base`);
	let r = t.filter((e) => e.part === `own`).map((e) => e.text);
	let i = n.map((e) => e.text).filter((e) => e !== ``).join(`

`);
	return r.length === 0 ? i : [i, ...r];
}
function authoredEvaluate(e) {
	let t = e;
	return (e) => t(publicContext(e));
}
function publicContext(e) {
	let t = Object.getOwnPropertyDescriptors(e);
	return delete t.abortSignal, delete t.ctx, delete t.history, Object.defineProperties({}, t);
}
function requireHistory(e, t) {
	if (e !== void 0) return e;
	throw Error(`"${t}" read the conversation where the step doesn't hold it: steps that settle background work between turns don't carry it. Read it in a turn, or keep what a turn read in a memo.`);
}
function committed(e, t) {
	return (e.commit?.written ?? []).flatMap(({ event: e }) => e.type === t ? [e] : []);
}
function supportsInteractiveAuthorization(e) {
	return e?.startAuthorization !== void 0;
}
function isAsyncIterable(e) {
	return typeof e == `object` && !!e && Symbol.asyncIterator in e && typeof e[Symbol.asyncIterator] == `function`;
}
function principalKey(e) {
	return e.type === `app` ? `app` : JSON.stringify([
		`user`,
		e.issuer ?? null,
		e.id
	]);
}
function resolveConnectionPrincipal(e, t, n = contextStorage.getStore()) {
	return t.principalType === `user` && holdCallerIdentity(e, n), resolveConnectionPrincipalFromAuth(e, t, n?.get(AuthKey), n);
}
function resolveConnectionPrincipalFromAuth(e, t, n, r) {
	if (t.principalType === `app`) return { type: `app` };
	if (n == null || n.principalType !== `user`) throw new ConnectionAuthorizationFailedError(e, {
		message: buildUserPrincipalRequiredMessage(e, t, r, n),
		reason: `principal_required`,
		retryable: !1
	});
	return t.vercelConnect !== void 0 && isVercelDevelopmentUser(n) ? {
		attributes: n.attributes,
		id: n.subject ?? n.principalId,
		type: `user`
	} : {
		attributes: n.attributes,
		id: n.principalId,
		issuer: n.issuer ?? n.authenticator,
		type: `user`
	};
}
function isVercelDevelopmentUser(e) {
	return e.authenticator === `oidc` && isVercelOidcIssuer(e.issuer) && e.attributes.environment === `development` && e.subject === e.attributes.user_id;
}
function buildUserPrincipalRequiredMessage(e, t, n, r) {
	let i;
	return i = n === void 0 ? `it was invoked outside an eve context, so no authenticated user can be resolved.` : r == null ? `the active session has no authenticated user.` : t.vercelConnect !== void 0 && r.authenticator === `local-dev` ? `the local request fell back to local development access instead of authenticating a Vercel user. Ensure this directory is linked and the Vercel CLI can mint a Vercel OIDC token, then retry.` : `the active session is scoped to "${r.principalType}", not an authenticated user.`, `Connection "${e}" is user-scoped, but ${i} User-scoped connections require route auth that resolves an authenticated user. If this connection should use credentials shared by the agent instead, configure it as an app-scoped connection.`;
}
const ConnectionAuthorizationTokensKey = new ContextKey(`eve.connectionAuthorizationTokens`);
function readCachedToken(e, t, n) {
	let r = e.get(ConnectionAuthorizationTokensKey)?.[t]?.[n];
	if (r !== void 0 && !(r.expiresAt !== void 0 && r.expiresAt <= Date.now())) return r;
}
function writeCachedToken(e, t, n, r) {
	let i = e.get(ConnectionAuthorizationTokensKey) ?? {};
	let a = i[t] ?? {};
	asContainer(e).setVirtualContext(ConnectionAuthorizationTokensKey, {
		...i,
		[t]: {
			...a,
			[n]: r
		}
	});
}
function evictCachedToken(e, t, n) {
	let r = e.get(ConnectionAuthorizationTokensKey);
	let i = r?.[t];
	if (r === void 0 || i === void 0 || i[n] === void 0) return;
	let { [n]: a, ...o } = i;
	asContainer(e).setVirtualContext(ConnectionAuthorizationTokensKey, {
		...r,
		[t]: o
	});
}
function asContainer(e) {
	return e;
}
const LOCAL_HTTP_VERCEL_CONNECT_HOSTNAMES = /* @__PURE__ */ new Set([`127.0.0.1`, `[::1]`]);
const ConnectionAuthorizationInFlightTokensKey = new ContextKey(`eve.connectionAuthorizationInFlightTokens`);
function inFlightTokenMap(e) {
	let t = e.get(ConnectionAuthorizationInFlightTokensKey);
	if (t !== void 0) return t;
	let n = /* @__PURE__ */ new Map();
	return e.setVirtualContext(ConnectionAuthorizationInFlightTokensKey, n), n;
}
function inFlightTokenKey(e, t) {
	return `${e}\0${t}`;
}
const scopedCompletions = /* @__PURE__ */ new WeakMap();
function createAuthorizationExecution(e = {}) {
	let t = /* @__PURE__ */ new Set();
	async function complete(n, r) {
		let i = n.instanceId ?? n.scope;
		!t.has(i) && await (e.completeAuthorization ?? completeScopedAuthorization)(n, r) && t.add(i);
	}
	function requireAuth(e, n) {
		throw new ScopedAuthorizationRequiredError(e, t.has(e.instanceId ?? e.scope), n);
	}
	return {
		complete,
		isJustAuthorized(e) {
			return t.has(e.instanceId ?? e.scope);
		},
		async getToken(e) {
			await complete(e);
			try {
				return await resolveScopedToken(e);
			} catch (t) {
				if (!isConnectionAuthorizationRequiredError(t)) throw t;
				return requireAuth(e, t);
			}
		},
		async getResponderToken(e) {
			try {
				return await resolveScopedToken(e);
			} catch (t) {
				throw isConnectionAuthorizationRequiredError(t) ? new ConnectionAuthorizationFailedError(e.scope, {
					message: `The approver of "${e.scope}" has no token for this provider, and an approved call doesn't start a sign-in.`,
					reason: `approver_authorization_required`,
					retryable: !1
				}) : t;
			}
		},
		requireAuth,
		async handleError(e, n) {
			return n !== void 0 && isConnectionAuthorizationRequiredError(e) ? await handleAuthorizationError(new ScopedAuthorizationRequiredError(n, t.has(n.instanceId ?? n.scope), e), { evictToken: !1 }) : await handleAuthorizationError(e);
		},
		run: executeWithAuthorization
	};
}
var ScopedAuthorizationRequiredError = class extends Error {
	scoped;
	justAuthorized;
	constructor(e, t, n) {
		super(`Authorization required.`, { cause: n }), this.name = `ScopedAuthorizationRequiredError`, this.scoped = e, this.justAuthorized = t;
	}
};
function isScopedAuthorizationRequiredError(e) {
	return e instanceof Error && e.name === `ScopedAuthorizationRequiredError`;
}
async function handleAuthorizationError(e, t = { evictToken: !0 }) {
	if (!isScopedAuthorizationRequiredError(e)) throw e;
	let { scoped: n } = e;
	if (e.justAuthorized) throw new ConnectionAuthorizationFailedError(n.scope, {
		message: `Authorization for "${n.scope}" failed: the service rejected the token immediately after authorization.`,
		reason: `token_rejected_after_authorization`,
		retryable: !1
	});
	let r = contextStorage.getStore();
	if (r !== void 0 && readSessionSchedule(r) !== void 0 && supportsInteractiveAuthorization(n.authorization)) throw new ConnectionAuthorizationFailedError(n.scope, {
		message: `Sign-in to "${n.scope}" isn't asked for in a scheduled run. Tell the user this action needs ${n.scope} access, and that they can sign in by asking for it in a conversation.`,
		reason: `sign_in_unavailable`,
		retryable: !1
	});
	let [{ liveProjection: i }, { terminalSignInFailure: a }] = await Promise.all([import("./_3.mjs"), import("./_39.mjs")]);
	let o = i();
	let s = o === void 0 ? void 0 : a(o, {
		grant: n.authorization.vercelConnect?.connector,
		name: n.scope,
		principal: resolveScopedPrincipal(n)
	});
	if (s !== void 0 && s.outcome !== `failed`) throw new ConnectionAuthorizationFailedError(n.scope, {
		message: `Sign-in to "${n.scope}" ended without being completed in this turn, so it won't be asked for again. Tell the user this action needs ${n.scope} access, and that they can ask for it again to sign in.`,
		reason: `sign_in_cancelled`,
		retryable: !1
	});
	if (s !== void 0) throw new ConnectionAuthorizationFailedError(n.scope, {
		message: `Authorization for "${n.scope}" already failed in this turn and can't be retried${s.reason === void 0 ? `.` : `: ${s.reason}`}`,
		...s.reason !== void 0 && { reason: s.reason },
		retryable: !1
	});
	t.evictToken && await evictScopedToken(n);
	let c = await startScopedAuthorization(n);
	if (c !== void 0) return c;
	throw supportsInteractiveAuthorization(n.authorization) ? new ConnectionAuthorizationFailedError(n.scope, {
		message: `Authorization for "${n.scope}" requires sign-in, but no authorization callback URL could be minted for this run (missing session context).`,
		reason: `authorization_callback_unavailable`,
		retryable: !1
	}) : e.cause ?? new ConnectionAuthorizationRequiredError(n.scope);
}
function executeWithAuthorization(e) {
	try {
		let t = e();
		return isAsyncIterable(t) ? handleIterable(t) : Promise.resolve(t).catch(handleAuthorizationError);
	} catch (e) {
		return handleAuthorizationError(e);
	}
}
async function* handleIterable(e) {
	try {
		for await (let t of e) yield t;
	} catch (e) {
		yield await handleAuthorizationError(e);
	}
}
async function resolveScopedToken(e) {
	let { scope: t, authorization: n, connection: r } = e;
	let i = e.instanceId ?? t;
	let a = contextStorage.getStore();
	let o = resolveScopedPrincipal(e, a);
	if (a === void 0) return await n.getToken({
		connection: r,
		principal: o
	});
	let s = principalKey(o);
	let c = readCachedToken(a, i, s);
	if (c !== void 0) return c;
	let l = inFlightTokenMap(a);
	let u = inFlightTokenKey(i, s);
	let d = l.get(u);
	if (d !== void 0) return await d;
	let f = Promise.withResolvers();
	l.set(u, f.promise);
	try {
		let e = await n.getToken({
			connection: r,
			principal: o
		});
		return a.get(ConnectionAuthorizationInFlightTokensKey) === l && l.get(u) === f.promise && writeCachedToken(a, i, s, e), f.resolve(e), e;
	} catch (e) {
		throw f.reject(e), f.promise.catch(() => {}), e;
	} finally {
		a.get(ConnectionAuthorizationInFlightTokensKey) === l && l.get(u) === f.promise && l.delete(u);
	}
}
async function evictScopedToken(e) {
	let { scope: t, authorization: n, connection: r } = e;
	let i = e.instanceId ?? t;
	let a = contextStorage.getStore();
	if (a === void 0) return;
	let o;
	try {
		o = resolveScopedPrincipal(e, a);
		let t = principalKey(o);
		a.get(ConnectionAuthorizationInFlightTokensKey)?.delete(inFlightTokenKey(i, t)), evictCachedToken(a, i, t);
	} catch {
		return;
	}
	try {
		await n.evict?.({
			connection: r,
			principal: o
		});
	} catch {}
}
async function completeScopedAuthorization(e, t) {
	let { scope: n, authorization: r, connection: i } = e;
	if (!supportsInteractiveAuthorization(r)) return !1;
	let a = loadContext();
	let { SignInCompletedKey: o, consumeAuthorizationResult: s } = await import("./_42.mjs");
	let c = a.get(o);
	let l = c ?? a;
	let u = s(n, e.instanceId);
	if (u === void 0) {
		let t = scopedCompletions.get(l);
		if (t === void 0 || t.size === 0) return !1;
		let n = tryCompletionKey(e, a);
		let r = n === void 0 ? void 0 : t.get(n);
		return r !== void 0 && (await r, !0);
	}
	let d = tryCompletionKey(e, a, u.principal);
	let run = async () => {
		try {
			if (u.callback.params.error !== void 0) {
				let { SIGN_IN_DECLINED: e } = await import("./_39.mjs");
				if (u.callback.params.error === e) throw new ConnectionAuthorizationFailedError(n, {
					message: `Sign-in to "${n}" was declined.`,
					reason: e,
					retryable: !1
				});
			}
			let t = r;
			let o = u.principal ?? resolveScopedPrincipal(e, a);
			let s = await t.completeAuthorization({
				callbackUrl: u.hookUrl,
				connection: i,
				principal: o,
				resume: u.resume,
				callback: u.callback
			});
			let c = e.instanceId ?? n;
			let l = principalKey(o);
			a.get(ConnectionAuthorizationInFlightTokensKey)?.delete(inFlightTokenKey(c, l)), writeCachedToken(a, c, l, s);
		} catch (e) {
			throw await c?.(u, toError(e)), e;
		}
		await c?.(u), await t?.afterComplete?.();
	};
	if (d === void 0) return await run(), !0;
	let f = scopedCompletions.get(l);
	f === void 0 && (f = /* @__PURE__ */ new Map(), scopedCompletions.set(l, f));
	let p = run();
	p.catch(() => {}), f.set(d, p);
	try {
		return await p, !0;
	} finally {
		c === void 0 && f.get(d) === p && f.delete(d);
	}
}
function tryCompletionKey(e, t, n) {
	let r = n;
	if (r === void 0) try {
		r = resolveConnectionPrincipalFromAuth(e.scope, e.authorization, e.boundResponder ?? t.get(AuthKey), t);
	} catch {
		return;
	}
	return JSON.stringify([
		e.scope,
		e.instanceId ?? null,
		principalKey(r)
	]);
}
async function startScopedAuthorization(e) {
	let { scope: t, authorization: n, connection: r } = e;
	if (!supportsInteractiveAuthorization(n)) return;
	let { createAuthorizationAttempt: i, requestAuthorization: a } = await import("./_42.mjs");
	let o = i(t);
	if (o === void 0) return;
	let s = n;
	let c = resolveScopedPrincipal(e);
	let l = e.boundResponder ?? contextStorage.getStore()?.get(AuthKey) ?? void 0;
	let u = resolveAuthorizationCallbackUrl({
		authorization: n,
		callbackUrl: o.hookUrl
	});
	let { challenge: d, resume: f } = await s.startAuthorization({
		callbackUrl: u,
		connection: r,
		principal: c
	});
	return a([{
		attemptId: o.attemptId,
		challenge: stampChallengeDisplayName(d, n),
		grant: n.vercelConnect?.connector,
		hookUrl: u,
		instanceId: e.instanceId,
		name: t,
		principal: c,
		principalId: l?.principalId,
		requester: l,
		resume: f
	}]);
}
function resolveScopedPrincipal(e, t) {
	return e.boundResponder === void 0 ? resolveConnectionPrincipal(e.scope, e.authorization, t) : resolveConnectionPrincipalFromAuth(e.scope, e.authorization, e.boundResponder, t);
}
function resolveAuthorizationCallbackUrl(e) {
	return e.authorization.vercelConnect === void 0 ? e.callbackUrl : vercelConnectCallbackUrl(e.callbackUrl);
}
function vercelConnectCallbackUrl(e) {
	let t;
	try {
		t = new URL(e);
	} catch {
		return e;
	}
	return t.protocol !== `http:` || !LOCAL_HTTP_VERCEL_CONNECT_HOSTNAMES.has(t.hostname) ? e : (t.hostname = `localhost`, t.toString());
}
function stampChallengeDisplayName(e, t) {
	let n = t.displayName ?? e.displayName;
	return n === e.displayName ? e : {
		...e,
		displayName: n
	};
}
function rank(e) {
	let t = normalizeApprovalStatus(e);
	let n = typeof t == `object` ? t.type : t;
	return n === `denied` ? 3 : n === `user-approval` ? 2 : +(n === `approved`);
}
function strictestApproval(e) {
	let combined = async (t) => {
		let n;
		for (let r of e) {
			let e = await r(t);
			if (rank(e) >= rank(n) && (n = e), rank(n) === 3) break;
		}
		return n;
	};
	return e.some(isSteeredApprovalPolicy) ? markSteeredApprovalPolicy(combined) : combined;
}
function withSteeredResponseGuard(e) {
	return (t) => {
		if ((contextStorage.getStore()?.get(SteeredByKey) ?? []).length > 0) {
			let e = requesterOnlyResponse(t);
			if (e.status === `rejected`) return e;
		}
		return e(t);
	};
}
function withAgentApproval(e, t) {
	if (e === void 0) return t;
	if (t === void 0) return e;
	let n = resolveApprovalPolicy(t);
	let r = strictestApproval([e, n]);
	if (typeof t == `function`) return r;
	let i = isSteeredApprovalPolicy(e) || isSteeredApprovalPolicy(n);
	return t.response === void 0 || !i ? {
		...t,
		request: r
	} : {
		...t,
		request: r,
		response: withSteeredResponseGuard(t.response)
	};
}
function withAgentApprovalOnEntries(e, t) {
	return t === void 0 ? new Map(e) : new Map([...e].map(([e, n]) => [e, n.agentApprovalIncluded === !0 || n.frameworkAction !== void 0 || n.interactionOnly === !0 ? n : {
		...n,
		approval: withAgentApproval(t, n.approval)
	}]));
}
function createAuthorizationContext(e) {
	let t = createAuthorizationExecution(e);
	let n = {};
	let resolve = (t, r) => buildInlineScopedAuthorization({
		...e,
		inlineAuthState: n,
		provider: t,
		options: r
	});
	let hold = (t) => {
		e.boundResponder === void 0 && t.authorization.principalType === `user` && holdCallerIdentity(t.scope, void 0, `tool "${e.scope}"`);
	};
	return {
		async getToken(e, n) {
			if (e === void 0) throw missingProviderError(`ctx.getToken`);
			let r = resolve(e, n);
			return hold(r), await t.getToken(r);
		},
		async getResponderToken(e, n, r) {
			return await t.getResponderToken({
				...resolve(n, r),
				boundResponder: e
			});
		},
		requireAuth(e, n) {
			if (e === void 0) throw missingProviderError(`ctx.requireAuth`);
			let r = resolve(e, n);
			return hold(r), t.requireAuth(r);
		},
		run: t.run
	};
}
function createPrewarmTokenResolver(e) {
	let t = {};
	return async (n, r) => {
		if (n === void 0) return;
		let i = buildInlineScopedAuthorization({
			inlineAuthState: t,
			options: r,
			provider: n,
			scope: e.scope
		});
		hasPendingAuthorizationResult(i.scope, i.instanceId) || i.authorization.principalType === `user` && (contextStorage.getStore()?.get(SteeredByKey) ?? []).length > 0 || await withModelCall(() => resolveScopedToken(i));
	};
}
function buildInlineScopedAuthorization(e) {
	let t = normalizeInlineProvider(e.provider, e.options);
	return {
		authorization: t,
		boundResponder: e.boundResponder,
		connection: e.options?.connection ?? { url: `` },
		scope: e.options?.authKey === void 0 ? deriveInlineScope({
			authorization: t,
			inlineAuthState: e.inlineAuthState,
			provider: e.provider,
			scope: e.scope
		}) : assertAuthKey(e.options.authKey, `ctx.getToken: The "options.authKey" field`)
	};
}
function normalizeInlineProvider(e, t) {
	let n = normalizeAuthorizationSpec(e, `ctx.getToken:`, `provider`);
	if (t?.displayName === void 0) return n;
	if (t.displayName.length === 0) throw Error(`ctx.getToken: The "options.displayName" field must be a non-empty string.`);
	return {
		...n,
		displayName: t.displayName
	};
}
function deriveInlineScope(e) {
	let t = e.authorization.vercelConnect?.connector;
	if (t !== void 0) return `${e.scope}__${sanitizeScopeSegment(t)}`;
	if (e.inlineAuthState.anonymousProvider === void 0) e.inlineAuthState.anonymousProvider = e.provider;
	else if (e.inlineAuthState.anonymousProvider !== e.provider) throw Error(`ctx.getToken: Multiple inline auth providers without provider metadata need explicit auth keys. Pass options.authKey for each provider, for example ctx.getToken(auth, { authKey: "github" }).`);
	return `${e.scope}__inline_auth`;
}
function missingProviderError(e) {
	return Error(`${e}: Pass an auth provider, for example ${e}(connect("github/myagent")).`);
}
function principalOf(e) {
	return e == null || e.principalType === `anonymous` ? "anonymous" : JSON.stringify([
		e.authenticator,
		e.issuer ?? null,
		e.principalType,
		e.principalId
	]);
}
function continueTurnAuth(e, t, n) {
	if (t === void 0) return e;
	if (principalOf(t) !== principalOf(e)) {
		if (n === `retain`) return e;
		throw Error(`A message from another principal cannot join a running turn. Gate it with isSteeringDelivery so it waits for the turn to end.`);
	}
	return t;
}
function steeredByAfter(e, t, n) {
	return n == null || principalOf(n) === `anonymous` ? e : principalOf(n) === principalOf(t) ? [] : e.some((e) => principalOf(e) === principalOf(n)) ? e : [...e, n];
}
function resolvePreDeliverPrincipal(e) {
	let t = principalOf(e.deliveryAuth) === principalOf(e.previousAuth);
	let n = e.hasOpenApproval && e.hasMessagePayload && (e.previousSteeredBy?.length ?? 0) > 0 && e.deliverySteeredBy === void 0 && e.deliveryAuth != null && principalOf(e.deliveryAuth) !== `anonymous` && t;
	let r = e.previousAuth;
	let i;
	e.deliveryAuth !== void 0 && (e.startedBetweenTurns ? (r = e.deliveryAuth ?? null, i = e.deliveryAuth ?? null) : e.hasMessagePayload && t && (r = e.deliveryAuth ?? null));
	let a = e.startedBetweenTurns && e.sessionStarted ? [] : e.previousSteeredBy;
	return e.hasDelivery && e.hasMessagePayload && (e.deliverySteeredBy === void 0 ? !e.startedBetweenTurns && !n && (e.principalPolicy === `retain` || e.deliveryAuth !== void 0 && t) && (a = steeredByAfter(e.previousSteeredBy ?? [], e.previousAuth, e.deliveryAuth)) : a = e.deliverySteeredBy), {
		deferCallerSteeredClear: n,
		setInitiator: i,
		steeredBy: a,
		turnAuth: r
	};
}
function resolvePostDeliverPrincipal(e) {
	let t = e.hasAnswers && !e.hadInitiator;
	let n = e.hasAnswers || e.ignoredActiveDelivery ? e.previousAuth : e.hasDelivery && !e.startedBetweenTurns ? e.resolvedHasMessage ? continueTurnAuth(e.previousAuth, e.deliveryAuth, e.principalPolicy) : e.previousAuth : e.currentAuth;
	let r = e.hasDelivery && !e.hasAnswers && !e.ignoredActiveDelivery && e.resolvedHasMessage;
	let i = e.deferCallerSteeredClear && r;
	let a = e.startedBetweenTurns && e.sessionStarted ? [] : e.previousSteeredBy;
	return r ? e.deliverySteeredBy === void 0 ? !e.startedBetweenTurns && !i && (a = steeredByAfter(e.previousSteeredBy ?? [], n, e.deliveryAuth)) : a = e.deliverySteeredBy : e.startedBetweenTurns || (a = e.previousSteeredBy ?? []), {
		clearInitiator: t,
		shouldDeferCallerClear: i,
		steeredBy: a,
		turnAuth: n
	};
}
function resolveTurnPrincipal(e, t) {
	let n = e?.delivery?.auth;
	return principalOf(n === void 0 ? t[AuthKey.name] : n);
}
const SESSION_KEY_SOURCE = {
	kind: `session`,
	name: `session`
};
function heldByCaller(e, t) {
	return e.executionPrincipal === t.executionPrincipal && (e.executionPrincipal !== "anonymous" || e.sessionId === t.sessionId);
}
function joinAckNamespace(e) {
	return `eve.subscription.join.${e}`;
}
function subscriptionHookToken(e) {
	return `eve:subscription:${e}`;
}
function subscriptionKeyHookToken(e, t) {
	return `eve:subscription-key:${e.kind}:${encodeURIComponent(e.name)}:${encodeURIComponent(t)}`;
}
function sourceRef(e) {
	return {
		kind: e.kind,
		name: e.name
	};
}
function agentSettings(e) {
	let t = e.ctx.get(DynamicSubagentAgentConfigKey);
	if (t !== void 0) return {
		compactionModel: t.compaction?.model,
		reasoning: t.reasoning,
		thresholdPercent: t.compaction?.thresholdPercent
	};
	let { settings: n } = sessionAgent(e.ctx);
	return {
		compactionStrategy: n.compaction?.strategy,
		compactionModel: n.compaction?.model,
		reasoning: n.reasoning,
		thresholdPercent: n.compaction?.thresholdPercent
	};
}
function agentLimits(e, t) {
	let n = t.get(DynamicSubagentAgentConfigKey);
	return n === void 0 ? e.settings.limits : n.limits;
}
function resolveSessionUsageLimit(e) {
	let t = e.resolvedAgent.config?.limits?.sessionUsage ?? e.graph.nodesByNodeId.get("__root__")?.agent.config?.limits?.sessionUsage;
	return t === !1 ? () => !1 : t;
}
function resolveAgentApproval(e) {
	let t = e.graph.nodesByNodeId.get("__root__")?.agent.config?.approval;
	if (e.nodeId === void 0 || e.nodeId === "__root__") return t;
	let n = e.resolvedAgent.config?.approval;
	return n === void 0 ? t : t === void 0 ? n : strictestApproval([t, n]);
}
function bindSandboxAbortSignal(e, t) {
	let compose = (e) => AbortSignal.any(e === void 0 ? [t] : [t, e]);
	let n = {
		...e,
		run: (t) => e.run({
			...t,
			signal: compose(t.signal)
		}),
		spawn: (t) => e.spawn({
			...t,
			signal: compose(t.signal)
		}),
		readFile: (t) => e.readFile({
			...t,
			signal: compose(t.signal)
		}),
		readBinaryFile: (t) => e.readBinaryFile({
			...t,
			signal: compose(t.signal)
		}),
		readTextFile: (t) => e.readTextFile({
			...t,
			signal: compose(t.signal)
		}),
		writeFile: (t) => e.writeFile({
			...t,
			signal: compose(t.signal)
		}),
		writeBinaryFile: (t) => e.writeBinaryFile({
			...t,
			signal: compose(t.signal)
		}),
		writeTextFile: (t) => e.writeTextFile({
			...t,
			signal: compose(t.signal)
		}),
		writeFiles: (t) => e.writeFiles({
			...t,
			signal: compose(t.signal)
		}),
		removePath: (t) => e.removePath({
			...t,
			signal: compose(t.signal)
		})
	};
	return forwardSessionFastPaths(e, n, compose);
}
function buildBaseToolContext(e) {
	let t = buildCallbackContext();
	let n = e.options.abortSignal ?? new AbortController().signal;
	let getSandbox = (async (e) => bindSandboxAbortSignal(await (e === void 0 ? t.getSandbox() : t.getSandbox(e)), n));
	return {
		...t,
		abortSignal: n,
		callId: e.options.toolCallId,
		getSandbox,
		toolName: e.toolName
	};
}
const log$1 = createLogger(`channel.forwarded-principal`);
const attributeValueSchema = Fc.union([Fc.string(), Fc.array(Fc.string()).readonly()]);
const forwardedPrincipalContextSchema = Fc.object({
	attributes: Fc.record(Fc.string(), attributeValueSchema).readonly(),
	authenticator: Fc.string().min(1),
	issuer: Fc.string().min(1).optional(),
	principalId: Fc.string().min(1),
	principalType: Fc.string().min(1),
	subject: Fc.string().min(1).optional()
}).strict();
const forwardedPrincipalSchema = Fc.object({
	current: forwardedPrincipalContextSchema,
	initiator: forwardedPrincipalContextSchema.optional()
}).strict();
async function resolveForwardedPrincipal(e) {
	let t = e.payload.forwardedPrincipal;
	if (t === void 0) return {
		accepted: !1,
		auth: e.forwarder
	};
	if (e.trustedForwarders === void 0) return Response.json({
		error: `This deployment does not accept a forwarded principal.`,
		ok: !1
	}, { status: 403 });
	let n = parseForwardedPrincipal(t);
	if (!n.ok) return Response.json({
		error: n.message,
		ok: !1
	}, { status: 400 });
	let r = stampForwardedBy(n.forwardedPrincipal.current, e.forwarder.principalId);
	let i = n.forwardedPrincipal.initiator === void 0 ? r : stampForwardedBy(n.forwardedPrincipal.initiator, e.forwarder.principalId);
	let a;
	try {
		a = await e.trustedForwarders(e.forwarder, { principal: {
			current: r,
			initiator: i
		} });
	} catch (t) {
		let n = logError(log$1, `trustedForwarders handler failed`, t, { forwarder: e.forwarder.principalId });
		return Response.json({
			error: `trustedForwarders handler failed.`,
			errorId: n,
			ok: !1
		}, { status: 500 });
	}
	return a ? {
		accepted: !0,
		auth: r,
		initiatorAuth: i
	} : Response.json({
		error: `Caller is not authorized to assert a forwarded principal.`,
		ok: !1
	}, { status: 403 });
}
function parseForwardedPrincipal(e) {
	let t = forwardedPrincipalSchema.safeParse(e);
	if (t.success) {
		let e = toSessionAuthContext(t.data.current);
		return {
			forwardedPrincipal: t.data.initiator === void 0 ? { current: e } : {
				current: e,
				initiator: toSessionAuthContext(t.data.initiator)
			},
			ok: !0
		};
	}
	return {
		cause: t.error,
		message: formatForwardedPrincipalParseError(t.error),
		ok: !1
	};
}
function stampForwardedBy(e, t) {
	return {
		...e,
		attributes: {
			...e.attributes,
			["eve:forwarded-by"]: t
		}
	};
}
function toSessionAuthContext(e) {
	let t = {
		attributes: e.attributes,
		authenticator: e.authenticator,
		principalId: e.principalId,
		principalType: e.principalType
	};
	return e.issuer !== void 0 && (t.issuer = e.issuer), e.subject !== void 0 && (t.subject = e.subject), t;
}
function formatForwardedPrincipalParseError(e) {
	return `Invalid forwardedPrincipal metadata: ${e.issues.map((e) => `${e.path.length === 0 ? `forwardedPrincipal` : `forwardedPrincipal.${e.path.join(`.`)}`}: ${e.message}`).join(`; `)}`;
}
function stubToolPath(e, t) {
	return e?.agentPath === void 0 ? t : `${e.agentPath}/${t}`;
}
function findStubTarget(e, t) {
	if (e !== void 0) return t = stubToolPath(e, t), e.rules.some((e) => e.tool === t) ? {
		scope: e,
		tool: t
	} : void 0;
}
function stubCallId(e, t, n) {
	return `${e}:${t}:${n}`;
}
function toolStubOutput(e) {
	if (e.throw !== void 0) {
		let t = Error(e.throw.message);
		throw t.name = e.throw.name ?? `Error`, t;
	}
	return e.response;
}
var ToolOutputSerializationError = class extends TypeError {
	toolCallId;
	toolName;
	constructor(e) {
		super(formatToolOutputSerializationMessage(e)), this.name = `ToolOutputSerializationError`, this.toolCallId = e.toolCallId, this.toolName = e.toolName, e.cause !== void 0 && (this.cause = e.cause);
	}
};
function formatToolOutputSerializationMessage(e) {
	return `${e.toolCallId === void 0 ? `Tool "${e.toolName}"` : `Tool "${e.toolName}" call "${e.toolCallId}"`} ${e.boundary === `execute` ? `returned a non-JSON-serializable result` : e.boundary === `toModelOutput` ? `returned a non-JSON-serializable model output` : `produced a non-JSON-serializable action result`}.${e.cause instanceof Error && e.cause.message.length > 0 ? ` ${e.cause.message}` : ``}`;
}
function withToolOutputSerializationError(e, t) {
	try {
		return t();
	} catch (t) {
		throw t instanceof ToolOutputSerializationError ? t : new ToolOutputSerializationError({
			boundary: e.boundary,
			cause: t,
			toolCallId: e.toolCallId,
			toolName: e.toolName
		});
	}
}
function declared(e, t) {
	return e.definitions.filter((e) => e.kind === t);
}
const log = createLogger(`definitions`);
function draftOf(e) {
	let t = {
		announcements: once(async () => announcementsOf(await collect(e, `announcements`))),
		context: once(async () => (await collect(e, `context`)).flat()),
		system: once(async () => (await collect(e, `system`)).flat()),
		tools: once(async () => mergeTools(await collect(e, `tools`)))
	};
	for (let { arrange: n } of e) {
		if (n === void 0) continue;
		let { announcements: e, context: r, system: i, tools: a } = n(t);
		t = {
			announcements: e === void 0 ? t.announcements : once(e),
			context: r === void 0 ? t.context : once(r),
			system: i === void 0 ? t.system : once(i),
			tools: a === void 0 ? t.tools : once(a)
		};
	}
	return t;
}
async function decideModel(e) {
	for (let t = e.length - 1; t >= 0; --t) {
		let n = await force(e[t].model);
		if (n !== void 0) return n;
	}
}
async function collect(e, t) {
	if (t === `tools`) {
		let n = [];
		for (let r of e) {
			let e = await force(r[t]);
			e !== void 0 && n.push(e);
		}
		return n;
	}
	let n = await Promise.allSettled(e.map((e) => force(e[t])));
	let r = [];
	for (let e of n) {
		if (e.status === `rejected`) throw e.reason;
		e.value !== void 0 && r.push(e.value);
	}
	return r;
}
async function collectEffects(e) {
	return (await collect(e, `effects`)).flat();
}
function mergeTools(e) {
	let t = /* @__PURE__ */ new Map();
	for (let { entries: n } of e) for (let [e, r] of n ?? []) {
		let n = t.get(e);
		n === void 0 ? t.set(e, r) : log.error(`Tool "${e}" from "${r.source ?? ``}" collides with the one from "${n.source ?? ``}"; the first keeps it.`);
	}
	let n = /* @__PURE__ */ new Map();
	for (let { skills: t } of e) for (let [e, r] of t ?? []) {
		let t = n.get(e);
		t === void 0 ? n.set(e, r) : r.source !== void 0 && log.error(`Skill "${e}" from "${r.source}" collides with the one from "${t.source ?? ``}"; the first keeps it.`);
	}
	return {
		connections: e.flatMap(({ connections: e }) => e ?? []),
		entries: t,
		skills: n
	};
}
function announcementsOf(e) {
	let t = /* @__PURE__ */ new Set();
	return Object.fromEntries(e.flatMap((e) => Object.entries(e).filter(([e]) => claim(t, e, `announcement`))));
}
function claim(e, t, n) {
	return e.has(t) ? (log.error(`Two definitions make the ${n} "${t}"; the first keeps it.`), !1) : (e.add(t), !0);
}
const MOCK_MODEL = Symbol.for(`eve:mock-model`);
function markMockModel(e) {
	return Object.defineProperty(e, MOCK_MODEL, { value: !0 }), e;
}
function isMockModel(e) {
	return typeof e == `object` && !!e && Reflect.get(e, MOCK_MODEL) === !0;
}
const DYNAMIC_MODEL_SELECTION_ERROR_CODE = `EVE_DYNAMIC_MODEL_SELECTION_FAILED`;
var DynamicModelSelectionError = class extends Error {
	code = DYNAMIC_MODEL_SELECTION_ERROR_CODE;
	name = `DynamicModelSelectionError`;
	constructor(e) {
		super(toErrorMessage(e), { cause: e });
	}
};
function isDynamicModelSelectionError(e) {
	return e instanceof DynamicModelSelectionError || typeof e == `object` && !!e && e.code === DYNAMIC_MODEL_SELECTION_ERROR_CODE;
}
async function loadModelDefinition(e) {
	let t = e.turnAgent.dynamicModel;
	if (t === void 0) return;
	let n = await loadDynamicRuntimeModelDefinition({
		dynamicModel: t,
		scope: {
			moduleMap: e.moduleMap,
			nodeId: e.nodeId
		}
	});
	return modelDefinition(e.modelMetadata, {
		choose: authoredEvaluate(dynamicEvaluate(n)),
		id: `model:agent`,
		label: `${t.logicalPath}#model`
	});
}
function modelDefinition(e, t) {
	return {
		contribute: (n) => ({ model: async () => {
			let r = await n.keep(async (n) => {
				let r = await t.choose(n);
				try {
					return await keptModel(r, e);
				} catch (e) {
					throw new DynamicModelSelectionError(e);
				}
			}, { choosesModel: !0 });
			let i = r?.value;
			if (i != null) return r?.live ?? { reference: i.reference };
		} }),
		id: t.id,
		label: t.label
	};
}
async function keptModel(e, t) {
	let n = await resolveRuntimeModelSelection({
		durability: `live`,
		modelMetadata: t,
		selection: e
	});
	let r = n.model === void 0 || !isMockModel(n.model) && shouldMockAuthoredRuntimeModels() ? void 0 : n;
	let i = { reference: n.reference };
	return {
		live: r,
		value: parseJsonValue(i)
	};
}
const ChosenModelKey = new ContextKey(`eve.model`);
async function chooseModel(e, t) {
	let n = await decideModel(e);
	return n !== void 0 && t.set(ChosenModelKey, { reference: n.reference }), n;
}
function currentModel(e) {
	return e.get(ChosenModelKey)?.reference ?? givenModel(e) ?? compiledBundleOf(e)?.turnAgent.model;
}
function effectiveModelId(e) {
	return currentModel(e)?.id;
}
function givenModel(e) {
	return e.get(AgentSessionRuntimeOverridesKey)?.model ?? e.get(DynamicSubagentAgentConfigKey)?.model;
}
function agentModel(e) {
	let t = e.turnAgent.model;
	if (t !== void 0) return {
		contribute: () => ({ model: () => ({ reference: t }) }),
		id: `eve.model`,
		label: `agent.ts#model`
	};
}
const parentModel = {
	contribute: ({ container: e }) => ({ model: () => {
		let t = givenModel(e);
		return t === void 0 ? void 0 : { reference: t };
	} }),
	id: `eve.model.parent`,
	label: `the model the session was given`
};
const INHERIT_PARENT_MODEL = Symbol.for(`eve.inherit-parent-model`);
function inheritsParentModel(e) {
	return typeof e == `object` && !!e && Reflect.get(e, INHERIT_PARENT_MODEL) === !0;
}
function assertDynamicSubagentConfigSelected(e, t) {
	if (e === !0 && t === void 0) throw Error(`Dynamic subagent execution requires a selected concrete agent config.`);
}
async function normalizeDynamicSubagentAgentConfig(e) {
	let t = `Dynamic subagent "${e.name}" must return defineAgent(...), defineRemoteAgent(...), or null.`;
	if (!isDefinedAgent(e.value)) throw Error(`${t} Wrap a returned agent object in defineAgent({...}) from "eve".`);
	let n = normalizeAgentDefinition(e.value, t);
	if (!n.description) throw Error(`${t} The "description" field is required.`);
	if (n.build !== void 0) throw Error(`${t} The "build" field cannot be selected at runtime. Declare packaging configuration such as build.externalDependencies on the root agent in agent/agent.ts.`);
	if (n.defaultTools !== void 0) throw Error(`${t} The "defaultTools" field cannot be selected at runtime.`);
	if (n.experimental !== void 0) throw Error(`${t} The "experimental" field cannot be selected at runtime.`);
	if (isDynamicModelDefinition(n.model)) throw Error(`${t} The returned "model" must be static.`);
	if (n.limits?.sessionUsage !== void 0) throw Error(`${t} The "limits.sessionUsage" field cannot be selected at runtime; the root agent's \`sessionUsage\` applies.`);
	if (n.approval !== void 0) throw Error(`${t} The "approval" field cannot be selected at runtime; the root agent's \`approval\` applies.`);
	let r = {
		description: n.description,
		model: parentProviderModel(e.state, e.value) ?? await normalizeDurableModelSelection({
			modelMetadata: e.modelMetadata,
			selection: {
				model: n.model,
				modelContextWindowTokens: n.modelContextWindowTokens ?? parentContextWindow(e.state, n.model),
				modelOptions: n.modelOptions
			}
		})
	};
	if (n.compaction !== void 0) {
		let t = {};
		n.compaction.model !== void 0 && (t.model = await normalizeDurableModelSelection({
			modelMetadata: e.modelMetadata,
			selection: {
				model: n.compaction.model,
				modelContextWindowTokens: n.compaction.modelContextWindowTokens,
				modelOptions: n.modelOptions
			}
		})), n.compaction.threshold !== void 0 && (t.thresholdPercent = n.compaction.threshold), r.compaction = t;
	}
	return n.limits !== void 0 && (r.limits = n.limits), n.reasoning !== void 0 && (r.reasoning = n.reasoning), n.tool !== void 0 && (r.tool = n.tool), r;
}
async function normalizeDurableModelSelection(e) {
	return (await resolveRuntimeModelSelection({
		durability: `durable`,
		modelMetadata: e.modelMetadata,
		selection: e.selection
	})).reference;
}
function parentProviderModel(e, t) {
	if (!inheritsParentModel(t)) return;
	let n = currentModel(e);
	if (n?.source === void 0) return;
	let { reasoning: r, ...i } = n;
	return {
		...i,
		sourceNodeId: i.sourceNodeId ?? compiledBundleOf(e)?.nodeId ?? "__root__"
	};
}
function parentContextWindow(e, t) {
	if (typeof t != `string`) return;
	let n = currentModel(e);
	return n?.id === t ? n.contextWindowTokens : void 0;
}
function agentSessionOwner(e) {
	switch (e.kind) {
		case `bundle`: return { bundle: {
			nodeId: e.nodeId,
			source: e.source
		} };
		case `runtime`: return { agent: e };
	}
}
function ownerFieldsOf(e) {
	return e.bundle === void 0 ? { agent: e.agent } : { bundle: e.bundle };
}
function ownerReference(e) {
	return e.bundle === void 0 ? e.agent : {
		kind: `bundle`,
		nodeId: e.bundle.nodeId,
		source: e.bundle.source
	};
}
function normalizeAgentMessage(e) {
	if (typeof e == `string`) {
		if (e.trim() === ``) throw TypeError(`ctx.agent().send() requires a non-empty message.`);
		return e;
	}
	if (!Array.isArray(e) || e.length === 0 || e.length > 64) throw TypeError(`ctx.agent().send() requires text or between 1 and 64 text/file parts.`);
	let t = e.map((e) => {
		if (e.type === `text` && typeof e.text == `string`) return {
			type: `text`,
			text: e.text
		};
		let invalidFile = () => TypeError(`ctx.agent().send() file parts require an HTTP(S) URL, not inline bytes or base64.`);
		if (e.type !== `file` || typeof e.data != `string` && !(e.data instanceof URL)) throw invalidFile();
		let t;
		try {
			t = new URL(String(e.data));
		} catch {
			throw invalidFile();
		}
		if (t.protocol !== `http:` && t.protocol !== `https:`) throw invalidFile();
		let n = {
			type: `file`,
			data: t.href,
			mediaType: e.mediaType
		};
		return e.filename !== void 0 && (n.filename = e.filename), n;
	});
	if (!t.some((e) => e.type === `file` || e.text.trim() !== ``)) throw TypeError(`ctx.agent().send() requires a non-empty message.`);
	return t;
}
export { SECTION_ORDER, SESSION_KEY_SOURCE, agentLimits, agentModel, agentSessionOwner, agentSettings, assertDynamicSubagentConfigSelected, authoredEvaluate, buildBaseToolContext, chooseModel, collectEffects, committed, completeScopedAuthorization, continueTurnAuth, createAuthorizationContext, createAuthorizationExecution, createPrewarmTokenResolver, declared, draftOf, effectiveModelId, evictScopedToken, findStubTarget, handleAuthorizationError, heldByCaller, isAsyncIterable, isDynamicModelSelectionError, isScopedAuthorizationRequiredError, joinAckNamespace, loadModelDefinition, markMockModel, normalizeAgentMessage, normalizeDynamicSubagentAgentConfig, once, ownerFieldsOf, ownerReference, parentModel, principalKey, principalOf, renderSystem, requireHistory, resolveAgentApproval, resolveConnectionPrincipal, resolveConnectionPrincipalFromAuth, resolveForwardedPrincipal, resolvePostDeliverPrincipal, resolvePreDeliverPrincipal, resolveScopedToken, resolveSessionUsageLimit, resolveTurnPrincipal, section, sourceRef, stubCallId, stubToolPath, subscriptionHookToken, subscriptionKeyHookToken, supportsInteractiveAuthorization, toolStubOutput, vercelConnectCallbackUrl, withAgentApproval, withAgentApprovalOnEntries, withToolOutputSerializationError };
