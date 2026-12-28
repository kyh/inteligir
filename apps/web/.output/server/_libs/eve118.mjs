import { ChannelKey, SessionAgentKey, compiledSessionAgent, controlAdmitted, controlSettled, createChannelDeliveryMetadata, createCrossChannelToFn, defined, deliveryApplied, deliveryIdForIdempotencyKey, describeFilePart, fact, formatCapabilityError, internalSession, isAnswer, loadCompiledSessionAgent, owningSandboxDefinition, prepareSessionHistory, readAgentReference, relayEvent, resolveSessionAgent, runtimeNodeId, scheduleCollectionToolSlot, sessionEndedFacts, storedTurnPolicy, toCrossChannelTargets, toImportedHistoryMessages, validateDeliveryIdempotencyKey, writeAgentReference } from "./eve19.mjs";
import { ConversationContextKey, DELETE, EveError, FAIL_CLOSED_FORWARDED_TRACE_ASSERTION, GET, HEAD, PATCH, POST, PUT, SessionNotActiveError, SessionStrandedError, attachClientContext, describeStrandedSession, formatTraceContentCeiling, getAdapterKind, hasInternalRefScheme, intersectInstrumentationDecisions, isInstrumentationChannelKind, isSampledTrace, normalizeChannelAudience, normalizeConversationContext, normalizeConversationSpace, normalizeInstrumentationChannelKind, readForwardedTraceAssertion, resolveConversationContext, resolveForwardedTraceSeed, shouldCaptureInstrumentationContent, snapshotValue } from "./eve15.mjs";
import { a as a$2, createLogger, i as i$2, logError } from "./eve11.mjs";
import { collectUploadPolicyViolations, defineChannel, formatUploadPolicyViolation, mergeUploadPolicy, readAgentInfoRouteResponse, readRemoteAgentStreamHeadersResolver, readRouteSessionCreator } from "./eve120.mjs";
import { $ as $$1, G } from "./eve8.mjs";
import { createEveCallbackRoutePath, createEveDescendantStreamRoutePath, createEveSessionStreamRoutePath, createEveSubagentStreamRoutePath } from "./eve32.mjs";
import { deliverToHostedHook, durableRunEnded, installDurableHost, installedInProcessRuntime, isRunExpired, isRunInactive, isRunMissing, readInProcessRemoteBinding, readInProcessRun, sessionLineStore } from "./eve97.mjs";
import { br, fr, hn } from "./eve119.mjs";
import { isEveDevEnvironment, isLocalDevelopmentServer, resolveInstrumentationEnvironment } from "./eve2.mjs";
import { isBlockedDestinationHost, isLoopbackHostname } from "./eve33.mjs";
import { getRuntimeCompiledArtifactsSandboxAppRoot, loadCompiledManifest, readBundledCompiledArtifacts, resolveRuntimeCompilerArtifactPaths } from "./eve29.mjs";
import { isVercelOidcIssuer } from "./eve106.mjs";
import { Fc } from "./eve21.mjs";
import { agentLimits, assertDynamicSubagentConfigSelected, buildBaseToolContext, completeScopedAuthorization, createAuthorizationContext, declared, ownerFieldsOf, ownerReference, resolveForwardedPrincipal, sourceRef, subscriptionHookToken, subscriptionKeyHookToken } from "./eve101.mjs";
import { checkJsonBounds, parseJsonObject, parseJsonValue } from "./eve16.mjs";
import { FACT_CATALOG, emptySessionView, foldLine, foldReceivedEvent } from "./eve17.mjs";
import { checksSessionEvents, createEventReader, createStreamChecker, eventsOfLine, linesOf } from "./eve43.mjs";
import { cascade, eventsOf } from "./eve45.mjs";
import { interactionSchemas, traceContext } from "./eve121.mjs";
import { SandboxSessionGoneError, SandboxTemplateNotProvisionedError, ToolSessionSandboxUnsupportedError, createConnectionSession, evictCachedRefs, recordedSandboxStopsIdle, resolvePersistedSandboxSessionState, resolveRecordedSandboxProvider, resolveSandboxCacheDirectory, sandboxConnectionDisposal, sandboxConnectionPooling, subscriptionWorkflowReference, workflowEntryReference } from "./eve122.mjs";
import { B } from "./eve27.mjs";
import { AuthorizationHookKey, CallbackBaseUrlKey, PendingAuthorizationResultKey, consumeAuthorizationResult, createUlid, getAuthorizationResults, isAuthorizationSignal, joinEveRoutePath, normalizePublicEveRoutePath, resolveWorkflowCallbackBaseUrl } from "./eve103.mjs";
import { AgentSessionRuntimeOverridesKey, AuthKey, CapabilitiesKey, ChannelDeliveryKey, ChannelInstrumentationKey, ChannelRequestIdKey, ContextContainer, ContinuationHookTokensKey, ContinuationTokenKey, ConversationIdKey, DynamicSubagentAgentConfigKey, EarlierRemoteCallerKey, InitiatorAuthKey, OccurrenceIdKey, OtelTraceEnabledKey, ParentSessionKey, ParentTraceContextKey, SandboxKey, ScheduleIdKey, ScheduleInstanceKey, SessionCallbackKey, SessionIdKey, SessionKey, SessionPredecessorKey, SessionTitleKey, SessionTraceSeedKey, SteeredByKey, ToolStubsKey, TraceRootKey, contextScopeValue, contextStorage, resolveKey, stubResponseNamespace, withContextScopeValue } from "./eve14.mjs";
import { At, Bn, Cn, Ct, Dn, Et, Fn, Gt, K, L, Ln, On, Ot, Pt, Tn, U, Vn, Wt, Xt, _e, _n, be, bn, en, he, hn as hn$1, jn, jt, kn, me, mn, nn, pn, qt, un, vn, vt, wn, yn, zn } from "./eve60.mjs";
import { $i, Ai as Ai$1, Ba, Bi as Bi$1, Ci as Ci$1, Di as Di$1, Ei as Ei$1, Ft, Gi as Gi$1, Gi$1 as Gi, Hi, Ii as Ii$1, Jt, Ki, Li as Li$1, Mi as Mi$1, Mt, Nt, Pi as Pi$1, Ri as Ri$1, Ti as Ti$1, Tr, Vi, Wt as Wt$1, Xi, Xt as Xt$1, Zt, _a, a as a$3, aa, bi as bi$1, ca, di as di$1, dn, ea, fa, fi as fi$1, gr, jt as jt$1, la, ln, mn as mn$1, na, on, on$1, pi as pi$1, pn as pn$1, r as r$2, ra, rn, sa, sn as sn$1, sn$1 as sn, ui as ui$1, un as un$1, vi as vi$1, wi as wi$1, xi as xi$1, xr, yi as yi$1, zt } from "./eve65.mjs";
import { $i as $i$1, $l, $r as $r$1, Ad, Ar, Br, Bt$1 as Bt, Ci as Ci$2, Cn as Cn$1, Cr, Dr, Ed, Er, Fa, Fe, Fr, Ft$1, Gi as Gi$2, Gn, Gr, Hr, Ir, J$1 as J, Ji, Jr as Jr$1, Ki as Ki$1, Kn, Kr, Ln as Ln$1, Lr, Mr, Nn, Nr, Od, Or, Pa, Pd, Pr, Qi, Qr as Qr$1, Qt, Rr, Sa, Se, Si as Si$1, Sr, St, Tr as Tr$1, Ua, Ur, Vr, Wl, Wn, Wr, X, Xa, Xr as Xr$1, Ya, Yr as Yr$1, Z, Zr as Zr$1, _a as _a$1, _e as _e$1, _n as _n$1, _r, bn as bn$1, br as br$1, bt, di as di$2, dt, e, ea as ea$1, ei as ei$1, eu, g, ga, gn, gr as gr$1, hr, hu, ii as ii$1, il, ja, jd, jr, k, ka, kd, kr, ma, mr, ni as ni$1, nl, or, pa, pn as pn$2, pu, qi, qr, ri as ri$1, rl, s$1 as s$2, sr, td, ti as ti$1, tl, va, vn as vn$1, vr, w, wi as wi$2, wr, xe, xn, xr as xr$1, xt, ya, yn as yn$1, yr, za, zr } from "./eve58.mjs";
import { f as f$1, i as i$3, n as n$4, p as p$1, r as r$3, t } from "./eve25.mjs";
import { A, F, G as G$1, H, O, P, R, V, W, de, ie, j, ne, p as p$2, re, se, x } from "./eve24.mjs";
import { D, M, N, j as j$1 } from "./eve61.mjs";
import { isNonEmptyString, isObject, isThenable } from "./eve6.mjs";
import { isSessionCommandHookToken, isSessionInboxHookToken, logicalSessionInboxToken, logicalSessionToken, sessionCommandHookToken, sessionInboxHookToken } from "./eve13.mjs";
import { toErrorMessage, walkCauseChain } from "./eve26.mjs";
import { resolveInstalledPackageInfo } from "./eve4.mjs";
import { coalesceTurnInputs, isConnectionAuthorizationFailedError, readConversationBaggage, readConversationId, readForwardedAudienceBaggage, readForwardedParentSessionBaggage, resolveConversationId } from "./eve12.mjs";
import { eveGlobal } from "./eve5.mjs";
import { jsonObjectSchema, jsonValueSchema as jsonValueSchema$1 } from "./eve93.mjs";
import { known } from "./eve22.mjs";
import { commitOf, signInInteractionId, signInRequest, withModelCall } from "./eve95.mjs";
import "./eve23.mjs";
import { getSandboxEnvironmentRuntime, runWithSandboxConstructorRuntime } from "./eve39.mjs";
import { buildCallbackContext, withRuntimeSandboxLifecycle } from "./eve105.mjs";
import { initializeSessionInstrumentation, resolveInstrumentationProjection } from "./eve41.mjs";
import "./eve9.mjs";
import { isAgentTraceContext, parseTraceparent, readAgentDispatchTraceContext } from "./eve107.mjs";
import { resolve } from "node:path";
import { types } from "node:util";
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import { networkInterfaces } from "node:os";
import Q from "node:assert/strict";
var HttpError = class extends EveError {
	static errorName = `HttpError`;
	status;
	#e;
	constructor(e, t = {}) {
		if (super(t.code ?? `request_rejected`, t.message ?? `The request was rejected.`), !Number.isInteger(e) || e < 400 || e > 599) throw RangeError(`HttpError status must be an integer from 400 to 599, got ${e}.`);
		this.status = e, this.#e = new Headers(t.headers), this.#e.set(`cache-control`, `no-store`);
	}
	get response() {
		return Response.json({
			code: this.code,
			error: this.message,
			ok: !1
		}, {
			headers: new Headers(this.#e),
			status: this.status
		});
	}
};
function principalIdentity(e) {
	return [
		e.authenticator,
		e.issuer ?? ``,
		e.principalType,
		e.principalId,
		e.subject ?? ``
	];
}
function isAnonymousPrincipal(e) {
	return e.principalType === `anonymous`;
}
function readTrustedDevelopmentClientAddress(e, t) {
	let n = e.get("x-eve-dev-client-address");
	let r = e.get("x-eve-dev-client-address-signature");
	return n !== null && r !== null && isTrustedDevelopmentClientAddress(n, r, t) ? n : void 0;
}
function readTrustedDevelopmentPeer(e) {
	let t = readTrustedDevelopmentClientAddress(e, process.env["EVE_DEV_WORKFLOW_TRANSPORT_SECRET"]);
	if (t !== void 0) return isLocalMachineAddress(t) ? `local` : `remote`;
}
function isLocalMachineAddress(e) {
	if (isLoopbackHostname(e)) return !0;
	let t = e.toLowerCase().replace(/^\[(.*)\]$/u, `$1`).replace(/^::ffff:/u, ``);
	return Object.values(networkInterfaces()).some((e) => e?.some((e) => e.address.toLowerCase() === t));
}
function isTrustedDevelopmentClientAddress(e, t, n) {
	return e.length > 0 && t.length > 0 && n !== void 0 && n.length > 0 && timingSafeEqualStrings(t, signClientAddress(e, n));
}
function timingSafeEqualStrings(e, t) {
	let n = createHash(`sha256`).update(e).digest();
	let r = createHash(`sha256`).update(t).digest();
	return timingSafeEqual(n, r);
}
function signClientAddress(e, t) {
	return createHmac(`sha256`, t).update(e).digest(`base64url`);
}
const STANDARD_PROJECTED_CLAIM_KEYS = /* @__PURE__ */ new Set([
	`aud`,
	`exp`,
	`iat`,
	`iss`,
	`jti`,
	`nbf`,
	`sub`
]);
function normalizeJwtClaims(e) {
	let t = {};
	for (let [n, r] of Object.entries(e)) typeof r == `string` ? t[n] = r : Array.isArray(r) && r.every((e) => typeof e == `string`) && (t[n] = Object.freeze([...r]));
	return Object.freeze(t);
}
function createJwtAttributeProjection(e) {
	let t = normalizeJwtClaims(e);
	return Object.freeze(Object.fromEntries(Object.entries(t).filter(([e]) => !STANDARD_PROJECTED_CLAIM_KEYS.has(e))));
}
function areTokenClaimMatchersSatisfied(e, t) {
	let n = normalizeJwtClaims(e);
	if (t.subjects !== void 0) {
		let n = typeof e.sub == `string` ? e.sub : null;
		if (n === null || !t.subjects.some((e) => matchesWildcardPattern(e, n))) return !1;
	}
	return t.claims === void 0 || Object.entries(t.claims).every(([e, t]) => {
		let r = n[e];
		return r === void 0 ? !1 : typeof r == `string` ? t.includes(r) : r.some((e) => t.includes(e));
	});
}
function createJwtAuthenticatedCallerPrincipal(e) {
	let t = readFirstStringClaim(e.payload, [...e.issuerClaims ?? [], `iss`]);
	let n = e.subjectClaim ?? `sub`;
	let r = readFirstStringClaim(e.payload, [n]);
	if (t === void 0 || r === void 0) throw Error(`Expected verified JWT payloads to include string iss and ${n} claims.`);
	let i = normalizeJwtClaims(e.payload);
	return {
		attributes: createJwtAttributeProjection(e.payload),
		authenticator: e.authenticator,
		claims: i,
		issuer: t,
		principalId: `${t}:${r}`,
		principalType: e.principalType,
		subject: r
	};
}
function readFirstStringClaim(e, t) {
	for (let n of t) {
		let t = e[n];
		if (typeof t == `string` && t.length > 0) return t;
	}
}
function matchesWildcardPattern(e, t) {
	if (!e.includes(`*`)) return e === t;
	let n = e.replaceAll(/[.+?^${}()|[\]\\]/g, `\\$&`).replaceAll(`*`, `.*`);
	return RegExp(`^${n}$`).test(t);
}
const oidcDiscoveryDocumentSchema = Fc.object({
	issuer: Fc.string().optional(),
	jwks_uri: Fc.string().url()
}).passthrough();
const oidcDiscoveryDocumentCache = /* @__PURE__ */ new Map();
const oidcJwksCache = /* @__PURE__ */ new Map();
async function authenticateOidcStrategy(e) {
	if (unverifiedIssuer(e.token) !== e.strategy.issuer) return { kind: `not-authenticated` };
	let t;
	try {
		t = await getOidcRemoteJwks(e.strategy);
	} catch (e) {
		return {
			kind: `misconfigured`,
			message: `Failed to load OIDC discovery metadata. ${e instanceof Error ? e.message : `Unknown discovery failure.`}`
		};
	}
	try {
		let n = await hn(e.token, t, {
			audience: [...e.strategy.audiences],
			clockTolerance: e.strategy.clockSkewSeconds,
			issuer: e.strategy.issuer
		});
		if (e.strategy.acceptCurrentVercelProject && isVercelOidcIssuer(e.strategy.issuer) && n.payload.external_sub !== void 0) return typeof n.payload.external_sub != `string` || n.payload.external_sub.length === 0 || !currentVercelProjectMatches({
			payload: n.payload,
			strategy: e.strategy
		}) || !currentVercelEnvironmentMatches({
			payload: n.payload,
			strategy: e.strategy
		}) ? { kind: `caller-not-allowed` } : {
			kind: `authenticated`,
			principal: createJwtAuthenticatedCallerPrincipal({
				authenticator: `oidc`,
				issuerClaims: [`external_iss`, `connector_id`],
				payload: n.payload,
				principalType: `user`,
				subjectClaim: `external_sub`
			})
		};
		if (e.strategy.acceptCurrentVercelProject && isVercelOidcIssuer(e.strategy.issuer) && n.payload.user_id !== void 0) {
			if (typeof n.payload.user_id != `string` || n.payload.user_id.length === 0 || n.payload.environment !== `development` || !currentVercelProjectMatches({
				payload: n.payload,
				strategy: e.strategy
			})) return { kind: `caller-not-allowed` };
			if (currentVercelEnvironmentMatches({
				payload: n.payload,
				strategy: e.strategy
			})) return {
				kind: `authenticated`,
				principal: createJwtAuthenticatedCallerPrincipal({
					authenticator: `oidc`,
					payload: n.payload,
					principalType: `user`,
					subjectClaim: `user_id`
				})
			};
		}
		if (typeof n.payload.sub != `string` || n.payload.sub.length === 0) return { kind: `not-authenticated` };
		let r = e.strategy.acceptCurrentVercelProject && isCurrentVercelProjectToken({
			issuer: e.strategy.issuer,
			payload: n.payload,
			strategy: e.strategy
		});
		let i = r && isCurrentVercelEnvironmentToken({
			payload: n.payload,
			strategy: e.strategy
		});
		return !r && !areTokenClaimMatchersSatisfied(n.payload, e.strategy) ? { kind: `caller-not-allowed` } : {
			kind: `authenticated`,
			principal: createJwtAuthenticatedCallerPrincipal({
				authenticator: `oidc`,
				payload: n.payload,
				principalType: i ? `runtime` : `service`
			})
		};
	} catch {
		return { kind: `not-authenticated` };
	}
}
function unverifiedIssuer(e) {
	try {
		return br(e).iss;
	} catch {
		return;
	}
}
async function getOidcRemoteJwks(e) {
	let t = await getOidcDiscoveryDocument(e.discoveryUrl);
	let n = oidcJwksCache.get(t.jwks_uri);
	if (n !== void 0) return n;
	let r = fr(new URL(t.jwks_uri));
	return oidcJwksCache.set(t.jwks_uri, r), r;
}
async function getOidcDiscoveryDocument(e) {
	let t = oidcDiscoveryDocumentCache.get(e);
	if (t !== void 0) return await t;
	let n = fetch(e, { headers: { accept: `application/json` } }).then(async (e) => {
		if (!e.ok) throw Error(`Discovery route returned HTTP ${e.status}.`);
		return oidcDiscoveryDocumentSchema.parse(await e.json());
	}).catch((t) => {
		throw oidcDiscoveryDocumentCache.delete(e), t;
	});
	return oidcDiscoveryDocumentCache.set(e, n), await n;
}
function isCurrentVercelProjectToken(e) {
	if (!isVercelOidcIssuer(e.issuer)) return !1;
	let t = e.strategy.currentVercelProject;
	return t !== void 0 && typeof e.payload.project_id == `string` && e.payload.project_id === t.projectId;
}
function currentVercelProjectMatches(e) {
	let t = e.strategy.currentVercelProject;
	return t !== void 0 && typeof e.payload.project_id == `string` && e.payload.project_id === t.projectId;
}
function isCurrentVercelEnvironmentToken(e) {
	let t = e.strategy.currentVercelProject?.environment;
	return t === void 0 || t.length === 0 ? !1 : typeof e.payload.environment == `string` && e.payload.environment === t;
}
function currentVercelEnvironmentMatches(e) {
	let t = e.strategy.currentVercelProject?.environment;
	return t === void 0 || t.length === 0 ? !1 : typeof e.payload.environment == `string` && e.payload.environment === t;
}
const projectResolvers = /* @__PURE__ */ new WeakMap();
async function withVercelOidcProjectResolver(e, t) {
	let n = projectResolvers.get(e.request);
	projectResolvers.set(e.request, e.resolveCurrentProject);
	try {
		return await t();
	} finally {
		n === void 0 ? projectResolvers.delete(e.request) : projectResolvers.set(e.request, n);
	}
}
async function resolveVercelOidcCurrentProject(e) {
	let t = projectResolvers.get(e);
	return t === void 0 ? void 0 : await t();
}
function createRuntimeSessionAuthContext(e) {
	return {
		attributes: e.attributes,
		authenticator: e.authenticator,
		issuer: e.issuer,
		principalId: e.principalId,
		principalType: e.principalType,
		subject: e.subject
	};
}
const vercelOidcLog = createLogger(`auth.vercel-oidc`);
createLogger(`auth.http-basic`);
async function runOidcVerification(e, t) {
	if (e === null || e.length === 0) return { kind: `not-authenticated` };
	let n = {
		acceptCurrentVercelProject: t.acceptCurrentVercelProject,
		audiences: [...t.audiences],
		clockSkewSeconds: t.clockSkewSeconds ?? 30,
		discoveryUrl: t.discoveryUrl ?? `${t.issuer.replace(/\/$/, ``)}/.well-known/openid-configuration`,
		issuer: t.issuer,
		kind: `oidc`,
		claims: t.claims,
		subjects: t.subjects
	};
	return await authenticateOidcStrategy({
		strategy: t.currentVercelProject === void 0 ? n : {
			...n,
			currentVercelProject: t.currentVercelProject
		},
		token: e
	});
}
function extractBearerToken(e) {
	if (e === null) return null;
	let t = /^Bearer\s+(.+)$/i.exec(e)?.[1]?.trim();
	return t === void 0 || t.length === 0 ? null : t;
}
function createUnauthorizedResponse(e = {}) {
	let { status: t, ...n } = e;
	return (t === 403 ? new ForbiddenError(n) : new UnauthenticatedError(n)).response;
}
function challengeHeaders(e = []) {
	let t = new Headers();
	for (let n of e) t.append(`www-authenticate`, formatChallenge(n));
	return t;
}
function formatChallenge(e) {
	if (e.parameters === void 0 || Object.keys(e.parameters).length === 0) return e.scheme;
	let t = Object.entries(e.parameters).map(([e, t]) => `${e}="${escapeAuthChallengeParameter(t)}"`).join(`, `);
	return `${e.scheme} ${t}`;
}
function escapeAuthChallengeParameter(e) {
	return e.replaceAll(`\\`, `\\\\`).replaceAll(`"`, `\\"`);
}
var UnauthenticatedError = class extends HttpError {
	static errorName = `UnauthenticatedError`;
	constructor(e = {}) {
		super(401, {
			code: e.code ?? `unauthorized`,
			message: e.message ?? `Authorization is required for this route.`,
			headers: challengeHeaders(e.challenges)
		});
	}
};
var ForbiddenError = class extends HttpError {
	static errorName = `ForbiddenError`;
	constructor(e = {}) {
		super(403, {
			code: e.code ?? `forbidden`,
			message: e.message ?? `Forbidden.`,
			headers: challengeHeaders(e.challenges)
		});
	}
};
const AUTH_CHALLENGES_SYMBOL = Symbol.for(`eve.channels.auth.challenges`);
function withAuthChallenges(e, t) {
	let wrapped = (t) => e(t);
	return Object.defineProperty(wrapped, AUTH_CHALLENGES_SYMBOL, { value: t }), wrapped;
}
function getDeclaredChallenges(e) {
	return e[AUTH_CHALLENGES_SYMBOL];
}
function collectDeclaredChallenges(e) {
	let t = /* @__PURE__ */ new Set();
	let n = [];
	for (let r of e) for (let e of getDeclaredChallenges(r) ?? []) {
		let r = formatChallenge(e);
		t.has(r) || (t.add(r), n.push(e));
	}
	return n;
}
async function routeAuth(e, t) {
	let n = Array.isArray(t) ? t : [t];
	try {
		for (let t of n) {
			let n = await t(e);
			if (n) return n;
		}
	} catch (e) {
		if (HttpError.is(e)) return e.response;
		throw e;
	}
	let r = collectDeclaredChallenges(n);
	return createUnauthorizedResponse({ challenges: r.length > 0 ? addInvalidBearerTokenError(e, r) : [{ scheme: `Bearer` }] });
}
function addInvalidBearerTokenError(e, t) {
	let n = e.headers.get(`authorization`);
	return n === null || !/^Bearer(?:\s|$)/i.test(n.trim()) || !t.some((e) => e.scheme === `Bearer`) ? t : t.map((e) => e.scheme !== `Bearer` || e.parameters?.error !== void 0 ? e : {
		...e,
		parameters: {
			...e.parameters,
			error: `invalid_token`
		}
	});
}
function placeholderAuth() {
	return () => {
		if (process.env.VERCEL_ENV !== `production`) return null;
		throw new UnauthenticatedError({
			code: `eve_production_auth_not_configured`,
			message: `Production auth is not configured. Replace placeholderAuth() in agent/channels/eve.ts with your app's auth provider.`
		});
	};
}
const LOCAL_DEV_AUTH_SYMBOL = Symbol.for(`eve.channels.auth.localDev`);
function localDev() {
	let authenticate = (e) => isLocalDevelopmentServer() && !isCrossSiteBrowserRequest(e) && !isFromRemotePeer(e) ? LOCAL_DEV_SESSION_AUTH_CONTEXT : null;
	return Object.defineProperty(authenticate, LOCAL_DEV_AUTH_SYMBOL, { value: !0 }), authenticate;
}
function isLocalDevAuth(e) {
	return e[LOCAL_DEV_AUTH_SYMBOL] === !0;
}
function isCrossSiteBrowserRequest(e) {
	if (!isLocalMachineAddress(new URL(e.url).hostname)) return !0;
	let t = e.headers.get(`origin`);
	if (t === null) return !1;
	let n = URL.parse(t)?.hostname;
	return n === void 0 || !isLocalMachineAddress(n);
}
function isFromRemotePeer(e) {
	return readTrustedDevelopmentPeer(e.headers) === `remote`;
}
const LOCAL_DEV_SESSION_AUTH_CONTEXT = {
	attributes: {},
	authenticator: `local-dev`,
	principalId: `local-dev`,
	principalType: `local-dev`
};
async function verifyVercelOidc(e, t = {}) {
	if (e === null || e.length === 0) return { ok: !1 };
	let n = decodeUnverifiedJwtClaims(e);
	if (n === null) return vercelOidcLog.debug(`Rejected token that failed to decode as a JWT.`), { ok: !1 };
	if (!isVercelOidcIssuer(n.issuer)) return vercelOidcLog.debug(`Rejected token whose issuer is not a Vercel OIDC issuer.`, { issuer: n.issuer }), { ok: !1 };
	if (n.audiences.length === 0) return vercelOidcLog.debug(`Rejected token with no audience claim.`, { issuer: n.issuer }), { ok: !1 };
	if (!n.audiences.some((e) => e.startsWith(`https://vercel.com/`))) return vercelOidcLog.debug(`Rejected token whose audience is not a Vercel audience.`, {
		audiences: n.audiences,
		issuer: n.issuer
	}), { ok: !1 };
	let r = resolveCurrentVercelProject(t);
	let i = await runOidcVerification(e, {
		acceptCurrentVercelProject: !0,
		audiences: n.audiences,
		currentVercelProject: r,
		issuer: n.issuer,
		subjects: t.subjects ?? []
	});
	return i.kind === `authenticated` ? (vercelOidcLog.debug(`Accepted Vercel OIDC token.`, {
		issuer: n.issuer,
		principalType: i.principal.principalType,
		subject: i.principal.subject
	}), {
		ok: !0,
		sessionAuth: createRuntimeSessionAuthContext(i.principal)
	}) : (vercelOidcLog.debug(`Rejected Vercel OIDC token after verification.`, {
		audiences: n.audiences,
		issuer: n.issuer,
		reason: i.kind,
		subjectsConfigured: (t.subjects ?? []).length > 0,
		detail: i.kind === `misconfigured` ? i.message : void 0
	}), { ok: !1 });
}
function resolveCurrentVercelProject(e) {
	if (e.currentVercelProject !== void 0) return e.currentVercelProject;
	let t = process.env.VERCEL_PROJECT_ID?.trim();
	if (t === void 0 || t.length === 0) return;
	let n = process.env.VERCEL_TARGET_ENV?.trim() || process.env.VERCEL_ENV?.trim();
	return n === void 0 || n.length === 0 ? { projectId: t } : {
		environment: n,
		projectId: t
	};
}
function vercelOidc(e = {}) {
	if (e.subjects?.some((e) => typeof e != `string`)) throw TypeError(`vercelOidc: every subjects entry must be a string. For entries such as { subject, allowToolStubs: true }, use eveVercelOidc from "eve/channels/eve".`);
	return withAuthChallenges(async (t) => {
		let n = extractBearerToken(t.headers.get(`authorization`));
		let r = e.currentVercelProject ?? (n !== null && isLocalDevelopmentVercelOidc() ? await resolveVercelOidcCurrentProject(t) : void 0);
		let i = await verifyVercelOidc(n, r === void 0 ? e : {
			...e,
			currentVercelProject: r
		});
		return i.ok ? i.sessionAuth : null;
	}, [{ scheme: `Bearer` }]);
}
function isLocalDevelopmentVercelOidc() {
	return process.env.VERCEL_ENV === `development` ? !0 : process.env.VERCEL_ENV === `preview` || process.env.VERCEL_ENV === `production` ? !1 : isEveDevEnvironment();
}
function decodeUnverifiedJwtClaims(e) {
	let t;
	try {
		t = br(e);
	} catch {
		return null;
	}
	return typeof t.iss != `string` || t.iss.length === 0 ? null : {
		audiences: typeof t.aud == `string` ? [t.aud] : Array.isArray(t.aud) ? t.aud.filter((e) => typeof e == `string`) : [],
		issuer: t.iss
	};
}
const HEARTBEAT_RECORD = { $eve: `heartbeat` };
const LEASE_ENDED_RECORD = { $eve: `stream.lease-ended` };
const STREAM_ENDED_RECORD = { $eve: `stream.ended` };
function classifyRecord(e) {
	if (typeof e != `object` || !e || Array.isArray(e)) return {
		kind: `invalid`,
		value: e
	};
	let t = e;
	if (typeof t.$eve == `string`) switch (t.$eve) {
		case `position`: return typeof t.next == `number` && Number.isSafeInteger(t.next) ? {
			kind: `transport`,
			record: {
				$eve: `position`,
				next: t.next
			}
		} : {
			kind: `unknown-transport`,
			name: t.$eve
		};
		case `heartbeat`:
		case `stream.lease-ended`:
		case `stream.ended`: return {
			kind: `transport`,
			record: { $eve: t.$eve }
		};
		default: return {
			kind: `unknown-transport`,
			name: t.$eve
		};
	}
	return Array.isArray(t.facts) && typeof t.at == `string` ? {
		kind: `commit`,
		line: e
	} : t.progress !== null && typeof t.progress == `object` ? {
		kind: `progress`,
		line: e
	} : {
		kind: `invalid`,
		value: e
	};
}
function isStoredLine(e) {
	let { kind: t } = classifyRecord(e);
	return t === `commit` || t === `progress`;
}
function encodeLine(e) {
	return `${JSON.stringify(e)}\n`;
}
var SessionLineTooLargeError = class extends Error {
	bytes;
	constructor(e) {
		super(`Session commit is ${e} bytes; the limit is 8388608. A commit cannot be split. Reduce inline content or use a supported value reference.`), this.name = `SessionLineTooLargeError`, this.bytes = e;
	}
};
const lineEncoder = new TextEncoder();
function encodeLineBytes(e) {
	let t = lineEncoder.encode(encodeLine(e));
	if (t.byteLength > 8388608) throw new SessionLineTooLargeError(t.byteLength);
	return t;
}
function isV26Line(e) {
	return typeof e == `object` && !!e && !Array.isArray(e) && typeof e.type == `string` && !isStoredLine(e);
}
function v26InteractionRequest(e) {
	let t = e.kind === `tool-approval` ? `approval` : e.kind === `session-limit` ? `budget` : `question`;
	let n = Array.isArray(e.options) ? e.options.flatMap((e) => isRecord$1(e) && typeof e.id == `string` && typeof e.label == `string` ? [{
		id: e.id,
		label: e.label,
		description: str$1(e.description),
		style: e.style === `primary` || e.style === `danger` || e.style === "default" ? e.style : void 0
	}] : []) : void 0;
	let r = e.display;
	return {
		allowFreeform: typeof e.allowFreeform == `boolean` ? e.allowFreeform : void 0,
		display: r === `confirmation` || r === `select` || r === `text` ? r : void 0,
		kind: t,
		options: n,
		prompt: str$1(e.prompt) ?? ``
	};
}
function v26InteractionOutcome(e) {
	switch (e) {
		case `answered`:
		case `approved`: return `accepted`;
		case `denied`: return `declined`;
		case `invalid`: return `invalid`;
		default: return `withdrawn`;
	}
}
function v26SignInRequest(e) {
	let t = isRecord$1(e.authorization) ? e.authorization : {};
	let n = str$1(e.name) ?? `sign-in`;
	let r = str$1(t.url);
	return {
		kind: `sign-in`,
		link: r === void 0 ? void 0 : { url: r },
		prompt: str$1(e.description) ?? `Sign in to ${n}.`,
		signIn: {
			callbackUrl: str$1(e.webhookUrl),
			displayName: str$1(t.displayName),
			expiresAt: str$1(t.expiresAt),
			grant: str$1(e.grant),
			instructions: str$1(t.instructions),
			name: n,
			principal: isRecord$1(e.principal) && typeof e.principal.type == `string` ? {
				id: str$1(e.principal.id),
				issuer: str$1(e.principal.issuer),
				type: e.principal.type
			} : void 0,
			url: r,
			userCode: str$1(t.userCode)
		}
	};
}
function v26SignInOutcome(e) {
	return e === `authorized` ? `accepted` : e === `declined` ? `declined` : e === `timed-out` ? `expired` : `failed`;
}
function str$1(e) {
	return typeof e == `string` ? e : void 0;
}
function isRecord$1(e) {
	return typeof e == `object` && !!e && !Array.isArray(e);
}
function createV26HistoryReader() {
	let e = emptySessionView();
	let t = new Translator(e);
	return { read(n, r) {
		if (isStoredLine(n)) {
			let i = n;
			return `facts` in i && t.noteIntroduced(i.facts), foldLine(e, i, r, { retention: `operational` }), i;
		}
		if (!isV26Line(n)) return;
		let i = n;
		let a = isRecord(i.data) ? i.data : {};
		let o = isRecord(i.meta) ? i.meta : {};
		let s = typeof o.at == `string` ? o.at : (/* @__PURE__ */ new Date(0)).toISOString();
		let c = Array.isArray(o.deliveryIds) ? o.deliveryIds.filter((e) => typeof e == `string`) : [];
		let l = t.factsOf(i.type, a, {
			deliveryIds: c,
			position: r
		});
		if (l.length === 0) return;
		let u = JSON.parse(JSON.stringify(l));
		let d = cascade(e, u);
		let f = {
			at: s,
			facts: d
		};
		return t.noteIntroduced(d), foldLine(e, f, r, { retention: `operational` }), f;
	} };
}
function v26LineStream(e, t) {
	let n = createV26HistoryReader();
	let r = 0;
	return e.pipeThrough(new TransformStream({ transform(e, i) {
		let a = r;
		r += 1;
		let o = n.read(e, a);
		a < t || i.enqueue(o ?? {
			$eve: `position`,
			next: a + 1
		});
	} }));
}
var Translator = class {
	turnId;
	follows = null;
	runs = /* @__PURE__ */ new Map();
	partCounts = /* @__PURE__ */ new Map();
	reply;
	taskCalls = /* @__PURE__ */ new Set();
	approvals = /* @__PURE__ */ new Map();
	interactionCalls = /* @__PURE__ */ new Map();
	children = /* @__PURE__ */ new Map();
	compaction;
	pendingHistory;
	startingDelivery;
	introduced = /* @__PURE__ */ new Set();
	view;
	constructor(e) {
		this.view = e;
	}
	noteIntroduced(e) {
		for (let t of e) {
			let e = FACT_CATALOG[t.type];
			if (e?.role !== `introduces`) continue;
			let n = t.data[e.idField];
			typeof n == `string` && this.introduced.add(`${e.family}:${n}`);
		}
	}
	isIntroduced(e, t) {
		return this.introduced.has(`${e}:${t}`);
	}
	factsOf(e, t, n) {
		let r = `v26_${String(n.position)}`;
		switch (e) {
			case `session.started`: return [{
				data: sessionStarted(t),
				type: `session.started`
			}];
			case `turn.started`: return this.startTurn(str(t.turnId), n, t);
			case `history.imported`: return this.pendingHistory = Array.isArray(t.messages) ? t.messages.flatMap((e) => isRecord(e) && (e.role === `user` || e.role === `assistant`) && typeof e.text == `string` ? [{
				id: str(e.id),
				role: e.role,
				text: e.text
			}] : []) : void 0, [];
			case `message.received`: return this.received(t, n, r);
			case `step.started`: return this.stepStarted(t, r);
			case `reasoning.completed`: return this.content(t, `reasoning`, `narration`, str(t.reasoning), r);
			case `message.completed`: return this.content(t, `text`, t.finishReason === `tool-calls` ? `narration` : `reply`, str(t.message), r);
			case `result.completed`: return this.content(t, `result`, `reply`, json(t.result), r);
			case `step.completed`: return this.stepSettled(t, `completed`);
			case `step.failed`: return this.stepSettled(t, `failed`);
			case `actions.requested`: return this.actionsRequested(t);
			case `action.result`: return this.actionResult(t);
			case `task.started`: return this.taskStarted(t);
			case `task.settled`: return this.taskSettled(t);
			case `agent.started`: return this.agentStarted(t);
			case `input.requested`: return this.inputRequested(t);
			case `turn.waiting`: return this.turnWaiting(t);
			case `input.resolved`: return this.inputResolved(t, n, r);
			case `authorization.required`: return this.authorizationRequired(t, r);
			case `authorization.completed`: return this.authorizationCompleted(t);
			case `turn.completed`: return this.endTurn(str(t.turnId), { outcome: `completed` });
			case `turn.cancelled`: return this.endTurn(str(t.turnId), { outcome: `cancelled` });
			case `turn.failed`: return this.endTurn(str(t.turnId), {
				error: errorOf(t),
				outcome: `failed`
			});
			case `context.cleared`: return this.follows = null, [{
				data: {
					changeId: r,
					kind: `clear`
				},
				type: `context.started`
			}, {
				data: {
					changeId: r,
					kind: `clear`,
					outcome: `completed`,
					selects: null
				},
				type: `context.settled`
			}];
			case `compaction.requested`: return this.compactionRequested(t, r);
			case `compaction.completed`: return this.compactionSettled(`completed`);
			case `session.waiting`: return this.compaction === void 0 ? [] : this.compactionSettled(`failed`);
			case `session.completed`: return [{
				data: { outcome: `completed` },
				type: `session.ended`
			}];
			case `session.failed`: return sessionFailed(t, r);
			default: return [];
		}
	}
	startTurn(e, t, n = {}) {
		if (e === void 0 || this.isIntroduced(`turn`, e)) return [];
		let r = [];
		let i = this.unadmitted(t, `v26_${String(t.position)}`);
		return r.push(...this.admit(i)), r.push({
			data: {
				cause: { deliveryId: i },
				follows: this.follows,
				trace: traceContext.safeParse(n.trace).data,
				turnId: e
			},
			type: `turn.started`
		}), this.turnId = e, this.follows = e, this.reply = void 0, this.startingDelivery = i, r;
	}
	received(e, t, n) {
		let r = str(e.turnId);
		if (r === void 0) return [];
		let i = this.isIntroduced(`turn`, r) ? [] : this.startTurn(r, t);
		let a = this.startingDelivery !== void 0 && this.view.deliveries[this.startingDelivery]?.status === `admitted` ? this.startingDelivery : this.unadmitted(t, n);
		this.startingDelivery = void 0, i.some((e) => e.type === `delivery.admitted` && e.data.deliveryId === a) || i.push(...this.admit(a));
		let o = this.pendingHistory;
		return this.pendingHistory = void 0, i.push({
			data: {
				deliveryId: a,
				history: o !== void 0 && o.length > 0 ? o : void 0,
				parts: userParts(e),
				turnId: r
			},
			type: `delivery.consumed`
		}), i;
	}
	unadmitted(e, t) {
		return e.deliveryIds.find((e) => !this.isIntroduced(`delivery`, e) || this.view.deliveries[e]?.status === `admitted`) ?? t;
	}
	admit(e) {
		return this.isIntroduced(`delivery`, e) ? [] : [{
			data: { deliveryId: e },
			type: `delivery.admitted`
		}];
	}
	runOf(e) {
		let t = str(e.turnId);
		if (t !== void 0 && typeof e.stepIndex == `number`) return this.runs.get(`${t}:${String(e.stepIndex)}`);
	}
	stepStarted(e, t) {
		let n = str(e.turnId);
		if (n === void 0 || this.view.turns[n]?.status !== `running` || typeof e.stepIndex != `number`) return [];
		let r = `${n}:${String(e.stepIndex)}`;
		if (this.runs.has(r)) return [];
		let i = t;
		return this.runs.set(r, i), [{
			data: {
				owner: { turnId: n },
				runId: i
			},
			type: `model.requested`
		}, {
			data: {
				attempt: 0,
				modelId: str(e.modelId) ?? `unknown`,
				runId: i
			},
			type: `model.started`
		}];
	}
	content(e, t, n, r, i) {
		if (r === void 0) return [];
		let a = this.runOf(e) === void 0 ? this.stepStarted(e, i) : [];
		let o = this.runOf(e);
		if (o === void 0 || !(this.isOpenRun(o) || a.length > 0)) return [];
		let s = this.partCounts.get(o) ?? 0;
		this.partCounts.set(o, s + 1);
		let c = `${o}.${String(s)}`;
		return n === `reply` && (this.reply?.runId !== o && (this.reply = {
			parts: [],
			runId: o
		}), this.reply.parts.push(c)), [...a, {
			data: {
				kind: t,
				partId: c,
				phase: n,
				runId: o,
				value: r
			},
			type: `content.completed`
		}];
	}
	stepSettled(e, t) {
		let n = this.runOf(e);
		if (n === void 0 || !this.isOpenRun(n)) return [];
		let r = [{
			data: {
				error: t === `failed` ? errorOf(e) : void 0,
				finishReason: typeof e.finishReason == `string` ? e.finishReason : void 0,
				outcome: t,
				runId: n
			},
			type: `model.settled`
		}];
		let i = isRecord(e.usage) ? e.usage : void 0;
		return i !== void 0 && r.push({
			data: {
				kind: `model`,
				owner: { runId: n },
				usage: {
					cacheReadTokens: num(i.cacheReadTokens),
					cacheWriteTokens: num(i.cacheWriteTokens),
					costUsd: typeof i.costUsd == `number` ? i.costUsd : void 0,
					inputTokens: num(i.inputTokens),
					outputTokens: num(i.outputTokens)
				}
			},
			type: `usage.recorded`
		}), r;
	}
	isOpenRun(e) {
		let t = this.view.runs[e]?.status;
		return t !== void 0 && t !== `settled`;
	}
	actionsRequested(e) {
		let t = this.runOf(e);
		if (t === void 0 || !Array.isArray(e.actions)) return [];
		let n = isRecord(e.presentation) ? e.presentation : {};
		return e.actions.flatMap((e) => {
			if (!isRecord(e)) return [];
			let r = str(e.callId);
			return r === void 0 || this.isIntroduced(`call`, r) ? [] : [{
				data: {
					callId: r,
					capability: capabilityOf(e, str((isRecord(n[r]) ? n[r] : {}).label)),
					input: e.input === void 0 ? void 0 : e.input,
					owner: { runId: t }
				},
				type: `call.requested`
			}];
		});
	}
	startCall(e, t) {
		if (this.view.calls[e]?.status !== `requested`) return [];
		let n = this.approvals.get(e);
		return [{
			data: {
				callId: e,
				clearedBy: n === void 0 ? void 0 : { interactionId: n },
				taskId: t
			},
			type: `call.started`
		}];
	}
	actionResult(e) {
		let t = isRecord(e.result) ? e.result : {};
		let n = str(t.callId);
		let r = n === void 0 ? void 0 : this.view.calls[n];
		if (n === void 0 || r === void 0 || r.status === `settled` || this.taskCalls.has(n)) return [];
		let i = isRecord(e.error) ? errorOf(e.error) : void 0;
		if (e.status === `rejected`) {
			let e = this.approvals.get(n);
			return [{
				data: {
					callId: n,
					cause: e === void 0 ? void 0 : { interactionId: e },
					error: i,
					outcome: `rejected`,
					output: t.output === void 0 ? void 0 : t.output
				},
				type: `call.settled`
			}];
		}
		let a = e.status === `failed` ? `failed` : `completed`;
		return [...this.startCall(n), {
			data: {
				callId: n,
				error: a === `failed` && i !== void 0 ? i : void 0,
				outcome: a,
				output: t.output === void 0 ? void 0 : t.output
			},
			type: `call.settled`
		}];
	}
	taskStarted(e) {
		let t = str(e.taskId);
		let n = str(e.callId);
		if (t === void 0 || n === void 0 || this.view.calls[n] === void 0) return [];
		this.taskCalls.add(n);
		let r = [];
		return this.isIntroduced(`task`, t) || r.push({
			data: {
				kind: str(e.kind) ?? `tool`,
				name: str(e.name) ?? this.view.calls[n].capability.name,
				startedBy: { callId: n },
				taskId: t
			},
			type: `task.started`
		}), r.push(...this.startCall(n, t)), r;
	}
	taskSettled(e) {
		let t = str(e.callId);
		let n = t === void 0 ? void 0 : this.view.calls[t];
		if (t === void 0 || n === void 0 || n.status === `settled`) return [];
		let r = this.startCall(t, str(e.taskId));
		let i = e.status;
		let a = i === `completed` ? `completed` : i === `failed` ? `failed` : `interrupted`;
		let o = isRecord(e.cancel) ? str(e.cancel.reason) : void 0;
		return r.push({
			data: {
				callId: t,
				error: isRecord(e.error) && typeof e.error.message == `string` ? {
					code: `task_failed`,
					message: e.error.message
				} : void 0,
				outcome: a,
				output: e.output === void 0 ? void 0 : e.output,
				reason: o === void 0 ? void 0 : o.replaceAll(`_`, `-`)
			},
			type: `call.settled`
		}), r;
	}
	agentStarted(e) {
		let t = childStarted(e);
		let n = t === void 0 ? void 0 : this.view.calls[t.callId];
		if (t === void 0 || n === void 0) return [];
		let { callId: r, name: i, sessionId: a, stream: o } = t;
		this.children.set(`call:${r}`, a);
		let s = str(e.taskId);
		return s !== void 0 && this.children.set(`task:${s}`, a), this.isIntroduced(`child`, a) ? [] : [{
			data: {
				name: i ?? n.capability.name,
				owner: { callId: r },
				sessionId: a,
				stream: o
			},
			type: `child.opened`
		}];
	}
	inputRequested(e) {
		if (!Array.isArray(e.requests)) return [];
		let t = str(e.callId);
		let n = str(e.taskId);
		let r = str(e.turnId);
		return e.requests.flatMap((e) => {
			if (!isRecord(e)) return [];
			let i = str(e.requestId);
			if (i === void 0 || this.isIntroduced(`interaction`, i)) return [];
			let a = isRecord(e.action) ? e.action : {};
			let o = t ?? str(a.callId);
			let s = o !== void 0 && this.view.calls[o] !== void 0 ? { callId: o } : n !== void 0 && this.view.tasks[n] !== void 0 ? { taskId: n } : r === void 0 ? void 0 : { turnId: r };
			if (s === void 0) return [];
			let c = this.originOf(i, a, t, n);
			return o !== void 0 && e.kind === `tool-approval` && c === void 0 && this.interactionCalls.set(i, o), [{
				data: {
					interactionId: i,
					origin: c,
					request: v26InteractionRequest(e),
					subject: s
				},
				type: `interaction.opened`
			}];
		});
	}
	originOf(e, t, n, r) {
		let i = str(t.callId);
		let a = n ?? (r === void 0 ? void 0 : this.view.tasks[r]?.startedBy.callId);
		if (i === void 0 || a === void 0 || i === a) return;
		let o = r ?? this.view.calls[a]?.taskId;
		let s = this.children.get(`call:${a}`) ?? (o === void 0 ? void 0 : this.children.get(`task:${o}`));
		if (s !== void 0) return {
			call: {
				callId: i,
				input: t.input === void 0 ? void 0 : t.input,
				name: str(t.toolName) ?? str(t.name) ?? `tool`
			},
			interactionId: e,
			sessionId: s
		};
	}
	turnWaiting(e) {
		let t = str(e.turnId);
		if (e.on !== `input` || t === void 0) return [];
		let n = Object.values(this.view.interactions).filter((e) => e.status === `open`).map((e) => ({ interactionId: e.interactionId }));
		if (n.length === 0 || this.view.turns[t]?.status !== `running`) return [];
		let r = [{
			data: {
				awaiting: n,
				turnId: t
			},
			type: `turn.paused`
		}];
		for (let e of Object.values(this.view.deliveries)) e.status === `consumed` && e.turnId === t && r.push({
			data: {
				deliveryId: e.deliveryId,
				outcome: `awaiting-input`,
				turnId: t
			},
			type: `delivery.settled`
		});
		return r;
	}
	inputResolved(e, t, n) {
		if (!Array.isArray(e.resolutions)) return [];
		let r = str(e.turnId) ?? this.turnId;
		let i = this.unadmitted(t, `${n}_answers`);
		let a = [...this.admit(i)];
		let o = !1;
		return e.resolutions.forEach((e, t) => {
			if (!isRecord(e)) return;
			let n = str(e.requestId);
			if (n === void 0 || this.view.interactions[n]?.status !== `open`) return;
			let r = isRecord(e.response) ? e.response : {};
			let s = {};
			typeof r.optionId == `string` && (s.optionId = r.optionId), typeof r.text == `string` && (s.text = r.text);
			let c = v26InteractionOutcome(e.outcome);
			let l = `response_${i}_${String(t)}`;
			o = !0, a.push({
				data: {
					deliveryId: i,
					interactionId: n,
					responseId: l,
					value: s
				},
				type: `response.submitted`
			}, {
				data: { responseId: l },
				type: `response.admitted`
			}, {
				data: {
					outcome: `applied`,
					responseId: l
				},
				type: `response.settled`
			}, {
				data: {
					cause: { responseId: l },
					interactionId: n,
					outcome: c,
					response: Object.keys(s).length === 0 ? void 0 : s
				},
				type: `interaction.settled`
			});
			let u = this.interactionCalls.get(n);
			u !== void 0 && this.approvals.set(u, n);
		}), o ? (r !== void 0 && this.view.turns[r]?.status === `running` && a.push({
			data: {
				deliveryId: i,
				parts: [],
				turnId: r
			},
			type: `delivery.consumed`
		}), a) : [];
	}
	authorizationRequired(e, t) {
		let n = str(e.attemptId) ?? t;
		if (this.isIntroduced(`interaction`, n)) return [];
		let r = str(e.taskId);
		let i = str(e.turnId);
		let a = r !== void 0 && this.view.tasks[r] !== void 0 ? { taskId: r } : i === void 0 ? void 0 : { turnId: i };
		if (a === void 0) return [];
		let o = v26SignInRequest(e);
		let s = str(e.principalId);
		return [{
			data: {
				audience: s === void 0 ? void 0 : { principalIds: [s] },
				interactionId: n,
				request: o,
				subject: a
			},
			type: `interaction.opened`
		}];
	}
	authorizationCompleted(e) {
		let t = str(e.attemptId);
		return t === void 0 || this.view.interactions[t]?.status !== `open` ? [] : [{
			data: {
				interactionId: t,
				outcome: v26SignInOutcome(e.outcome),
				reason: str(e.reason)
			},
			type: `interaction.settled`
		}];
	}
	endTurn(e, t) {
		if (e === void 0 || this.view.turns[e]?.status !== `running`) return [];
		let n = t.outcome === `completed` ? this.reply?.parts : void 0;
		return this.turnId = void 0, this.reply = void 0, [{
			data: {
				error: t.error === void 0 ? void 0 : t.error,
				outcome: t.outcome,
				reply: n === void 0 || n.length === 0 ? void 0 : n,
				turnId: e
			},
			type: `turn.settled`
		}];
	}
	compactionRequested(e, t) {
		if (this.compaction !== void 0) return [];
		this.compaction = t;
		let n = str(e.turnId);
		let r = n !== void 0 && this.view.turns[n]?.status === `running`;
		let i = typeof e.usageInputTokens == `number` ? e.usageInputTokens : void 0;
		return [{
			data: {
				changeId: t,
				kind: `compaction`,
				trigger: i === void 0 ? void 0 : { inputTokens: i },
				turnId: r ? n : void 0
			},
			type: `context.started`
		}];
	}
	compactionSettled(e) {
		let t = this.compaction;
		return this.compaction = void 0, t === void 0 || this.view.changes[t]?.status !== `running` ? [] : [{
			data: {
				changeId: t,
				error: e === `failed` ? {
					code: `COMPACTION_FAILED`,
					message: `The compaction did not complete.`
				} : void 0,
				kind: `compaction`,
				outcome: e
			},
			type: `context.settled`
		}];
	}
};
function v26ChildStarted(e) {
	if (!isV26Line(e)) return;
	let t = e;
	if (t.type === `agent.started` && isRecord(t.data)) return childStarted(t.data);
}
function childStarted(e) {
	let t = str(e.sessionId);
	let n = str(e.callId);
	if (t !== void 0 && n !== void 0) return {
		callId: n,
		name: str(e.name),
		sessionId: t,
		stream: str(e.streamPath) ?? `/eve/v1/session/${t}/stream`
	};
}
function sessionStarted(e) {
	let t = isRecord(e.invocation) ? e.invocation : void 0;
	let n = str(t?.parentSessionId);
	let r = str(t?.parentCallId);
	let i = isRecord(e.predecessor) ? str(e.predecessor.sessionId) : void 0;
	return {
		parent: n !== void 0 && r !== void 0 ? {
			callId: r,
			sessionId: n
		} : void 0,
		predecessor: i === void 0 ? void 0 : { sessionId: i },
		runtime: isRecord(e.runtime) && typeof e.runtime.agentId == `string` ? e.runtime : void 0,
		trace: traceContext.safeParse(e.trace).data
	};
}
function sessionFailed(e, t) {
	let n = errorOf(e);
	let r = isRecord(e.details) ? e.details : {};
	return n.code !== `session_stranded` || typeof r.trigger != `string` ? [{
		data: {
			error: n,
			outcome: `failed`
		},
		type: `session.ended`
	}] : r.trigger === `reset` ? [{
		data: {
			deliveryId: t,
			source: { control: `reset` }
		},
		type: `delivery.admitted`
	}, {
		data: {
			cause: { deliveryId: t },
			error: n,
			outcome: `failed`
		},
		type: `session.ended`
	}] : [{
		data: {
			cause: { policy: `stranded-${r.trigger}` },
			error: n,
			outcome: `failed`
		},
		type: `session.ended`
	}];
}
function capabilityOf(e, t) {
	let n = t === void 0 ? {} : { label: t };
	switch (e.kind) {
		case `subagent-call`: return {
			kind: `agent`,
			name: str(e.name) ?? str(e.subagentName) ?? `agent`,
			...n
		};
		case `remote-agent-call`: return {
			kind: `agent`,
			name: str(e.name) ?? str(e.remoteAgentName) ?? `agent`,
			remote: !0,
			...n
		};
		case `load-skill`: return {
			kind: `skill`,
			name: str(e.name) ?? `skill`,
			...n
		};
		default: {
			let t = str(e.toolName) ?? str(e.name) ?? `tool`;
			return {
				kind: t.startsWith(`eve__task_`) ? `control` : `tool`,
				name: t,
				...n
			};
		}
	}
}
function userParts(e) {
	return Array.isArray(e.parts) ? e.parts.flatMap((e) => {
		if (!isRecord(e)) return [];
		if (e.type === `text` && typeof e.text == `string`) return [{
			kind: `text`,
			text: e.text
		}];
		if (e.type === `file` && typeof e.mediaType == `string`) {
			let t = str(e.url);
			return [{
				filename: str(e.filename),
				kind: `file`,
				mediaType: e.mediaType,
				size: typeof e.size == `number` ? e.size : void 0,
				unavailable: t === void 0 || void 0,
				url: t
			}];
		}
		return [];
	}) : typeof e.message == `string` ? [{
		kind: `text`,
		text: e.message
	}] : [];
}
function errorOf(e) {
	return {
		code: str(e.code) ?? `unknown`,
		message: str(e.message) ?? `Unknown error.`,
		name: str(e.name)
	};
}
function str(e) {
	return typeof e == `string` ? e : void 0;
}
function num(e) {
	return typeof e == `number` && Number.isFinite(e) ? e : 0;
}
function json(e) {
	return e === void 0 ? void 0 : e;
}
function isRecord(e) {
	return typeof e == `object` && !!e && !Array.isArray(e);
}
function defaultEveAuth(e) {
	return e.eve.caller;
}
const log$8 = createLogger(`eve.channel`);
const EVE_CHANNEL_AUTH = Symbol.for(`eve.channel.eveAuth`);
function setEveChannelAuth(e, t) {
	Object.defineProperty(e, EVE_CHANNEL_AUTH, {
		configurable: !0,
		enumerable: !1,
		value: t
	});
}
function healthResponse() {
	return Response.json({
		ok: !0,
		status: `ready`,
		workflowId: workflowEntryReference.workflowId
	});
}
function sessionCommandErrorResponse(e) {
	if (SessionNotActiveError.is(e)) return Response.json({
		ok: !1,
		code: e.code,
		error: e.retryable ? `The session is not ready to accept messages yet.` : `The session is no longer active.`
	}, {
		headers: { "cache-control": `no-store` },
		status: 409
	});
	if (!SessionStrandedError.is(e)) return;
	let t = {
		code: `session_stranded`,
		error: `This session is no longer available.`,
		ok: !1
	};
	return e.owner.eveVersion !== void 0 && (t.eveVersion = e.owner.eveVersion), Response.json(t, {
		headers: { "cache-control": `no-store` },
		status: 409
	});
}
function deliveryResponse(e) {
	return Response.json({
		ok: !0,
		sessionId: e.sessionId,
		deliveryId: e.deliveryId,
		inbox: e.inbox
	}, {
		headers: {
			"cache-control": `no-store`,
			["x-eve-session-id"]: e.sessionId
		},
		status: 202
	});
}
async function findRemoteAgentBinding(e) {
	let t = await e.parent.getChildBinding?.(e.childSessionId);
	if (t === void 0 || t.callId !== e.callId || t.streamPath !== e.childStreamPath) return;
	let n = {
		name: t.name,
		url: t.url
	};
	return t.resolverId !== void 0 && (n.resolverId = t.resolverId), t.dynamicBinding !== void 0 && (n.dynamicBinding = t.dynamicBinding), t.earlierProtocol !== void 0 && (n.earlierProtocol = t.earlierProtocol), n;
}
async function resolveOnMessage(e) {
	let t = e.config.onMessage ?? defaultOnMessage;
	let n;
	try {
		let r = {
			caller: e.auth,
			clientContext: e.clientContext,
			request: e.request,
			...e.turnPolicy !== void 0 && { turnPolicy: e.turnPolicy }
		};
		if (n = await t({ eve: e.sessionId === void 0 ? e.invocation === void 0 ? r : {
			...r,
			invocation: e.invocation
		} : {
			...r,
			sessionId: e.sessionId
		} }, e.message), n == null) throw TypeError(`eveChannel onMessage must return an auth result.`);
	} catch (t) {
		if (HttpError.is(t)) return t.response;
		let n = logError(log$8, `onMessage handler failed`, t, { sessionId: e.sessionId });
		return Response.json({
			error: `onMessage handler failed.`,
			errorId: n,
			ok: !1
		}, { status: 500 });
	}
	return {
		auth: n.auth,
		clientContext: resolveTurnClientContext(n.clientContext, e.clientContext),
		context: n.context,
		history: n.history,
		title: n.title,
		turnPolicy: n.turnPolicy
	};
}
function resolveTurnClientContext(e, t) {
	let n = e === void 0 ? toContextEntries(t).map((e) => `Client context:
${e}`) : toContextEntries(e);
	return n.length === 0 ? void 0 : n;
}
function toContextEntries(e) {
	return e === void 0 || e === `` ? [] : typeof e == `string` ? [e] : Array.isArray(e) ? e : [JSON.stringify(e)];
}
function defaultOnMessage(e) {
	return { auth: defaultEveAuth(e) };
}
function parseTurnPolicyField(e) {
	if (e !== void 0) return e === `queue` || e === `steer` ? e : Response.json({
		error: `Expected 'turnPolicy' to be either 'queue' or 'steer'.`,
		ok: !1
	}, { status: 400 });
}
function turnPolicyForRequest(e, t) {
	return e !== `steer` || t === void 0 ? e : storedTurnPolicy(t).turnPolicy === `steer` ? t : e;
}
const CALLBACK_PROTOCOL_QUERY = `eveRemoteProtocol`;
function callbackUrlForProtocol(e, t) {
	let n = new URL(e);
	return n.searchParams.set(CALLBACK_PROTOCOL_QUERY, String(t)), n.toString();
}
function readCallbackProtocol(e) {
	let t = URL.parse(e)?.searchParams.get(CALLBACK_PROTOCOL_QUERY);
	if (t != null && /^[1-9]\d*$/.test(t)) return Number(t);
}
function servesRemoteAgentCaller(e) {
	return Number.isSafeInteger(e) && e >= 2 && e <= 3;
}
function formatEarlierRemoteChildStreamError(e) {
	return `Remote agent "${e.name}" speaks eve remote agent protocol ${String(e.childVersion)}, so this deployment can't follow its stream. Its result still arrives. Upgrade both deployments to the same eve release to follow it.`;
}
function readRemoteAgentProtocolVersion(e) {
	return typeof e == `number` ? e : 1;
}
function formatRemoteAgentProtocolMismatch(e) {
	return `Remote agent "${e.name}" speaks eve remote agent protocol ${String(e.receiverVersion)}, but this deployment speaks protocol 3. Upgrade both deployments to the same eve release.`;
}
const schema = { $ref: `#` };
const schemaList = {
	type: `array`,
	minItems: 1,
	items: schema
};
const propertyName = {
	type: `string`,
	not: { enum: Object.getOwnPropertyNames(Object.prototype) }
};
const schemaMap = {
	type: `object`,
	propertyNames: propertyName,
	additionalProperties: schema
};
const strings = {
	type: `array`,
	uniqueItems: !0,
	items: propertyName
};
const nonnegativeInteger = {
	type: `integer`,
	minimum: 0
};
const jsonType = { enum: [
	`array`,
	`boolean`,
	`integer`,
	`null`,
	`number`,
	`object`,
	`string`
] };
const constraintSchema = new B({ anyOf: [{ type: `boolean` }, {
	type: `object`,
	additionalProperties: !1,
	properties: {
		type: { anyOf: [jsonType, {
			type: `array`,
			minItems: 1,
			uniqueItems: !0,
			items: jsonType
		}] },
		const: { type: [
			`string`,
			`number`,
			`boolean`,
			`null`
		] },
		enum: {
			type: `array`,
			minItems: 1,
			uniqueItems: !0,
			items: { type: [
				`string`,
				`number`,
				`boolean`,
				`null`
			] }
		},
		title: { type: `string` },
		description: { type: `string` },
		default: !0,
		minimum: { type: `number` },
		maximum: { type: `number` },
		exclusiveMinimum: { type: `number` },
		exclusiveMaximum: { type: `number` },
		minLength: nonnegativeInteger,
		maxLength: nonnegativeInteger,
		pattern: {
			type: `string`,
			format: `regex`
		},
		minItems: nonnegativeInteger,
		maxItems: nonnegativeInteger,
		items: schema,
		prefixItems: schemaList,
		contains: schema,
		minProperties: nonnegativeInteger,
		maxProperties: nonnegativeInteger,
		properties: schemaMap,
		propertyNames: schema,
		required: strings,
		additionalProperties: schema,
		allOf: schemaList,
		anyOf: schemaList,
		oneOf: schemaList,
		not: schema,
		if: schema,
		then: schema,
		else: schema
	}
}] }, `2020-12`);
function validateStubConstraint(e, t, n) {
	let r = constraintSchema.validate(e);
	if (!r.valid) {
		let e = r.errors.at(-1);
		let i = e.keyword === `false` ? `Unsupported JSON Schema keyword.` : e.error;
		throw Error(`Invalid matcher "${n}" in tool stub "${t}" at ${e.instanceLocation}: ${i}`);
	}
}
function createStubValidator(e) {
	return new B(structuredClone(e), `2020-12`);
}
const ruleSchema = Fc.strictObject({
	id: Fc.string().min(1),
	tool: Fc.string().min(1),
	match: Fc.record(Fc.string(), Fc.union([Fc.boolean(), Fc.record(Fc.string(), Fc.json())])).optional()
});
const outcomeSchema = Fc.union([Fc.strictObject({ response: Fc.json() }), Fc.strictObject({ throw: Fc.strictObject({
	message: Fc.string(),
	name: Fc.string().min(1).optional()
}) })]);
const toolStubsSchema = Fc.array(Fc.union([ruleSchema.extend({ outcome: outcomeSchema }), ruleSchema.extend({ outcomes: Fc.tuple([outcomeSchema]).rest(outcomeSchema) })])).max(100);
function parseToolStubs(e) {
	boundStubConfiguration(e);
	let t = toolStubsSchema.parse(parseJsonValue(e));
	let n = /* @__PURE__ */ new Set();
	for (let e of t) {
		if (n.has(e.id)) throw Error(`Duplicate tool stub id "${e.id}".`);
		if (n.add(e.id), [
			"eve__search",
			"eve__tool",
			"eve__skill"
		].includes(e.tool.split(`/`).at(-1))) throw Error(`Cannot stub eve__search, eve__tool, or eve__skill. Stub the tool an eve__tool call reaches, such as linear__list_issues.`);
		for (let [t, n] of Object.entries(e.match ?? {})) {
			validateStubConstraint(n, e.id, t);
			try {
				createStubValidator(n);
			} catch (n) {
				throw Error(`Could not create matcher "${t}" in tool stub "${e.id}".`, { cause: n });
			}
		}
	}
	return t;
}
function boundStubConfiguration(e) {
	let t = checkJsonBounds(e, {
		maxBytes: 1e6,
		maxDepth: 32,
		maxNodes: 2e4
	});
	if (t === `prototype`) throw Error(`Tool stubs cannot contain prototype keys.`);
	if (t !== void 0) throw Error(`Tool stubs exceed the size or nesting limit.`);
}
const sessionCallbackSchema = Fc.object({
	callId: Fc.string().min(1),
	subagentName: Fc.string().min(1),
	token: Fc.string().min(1),
	url: Fc.string().min(1)
}).strict().superRefine((e, t) => {
	let n;
	try {
		n = new URL(e.url);
	} catch {
		t.addIssue({
			code: `custom`,
			message: `Callback url must be absolute.`,
			path: [`url`]
		});
		return;
	}
	readCallbackUrlToken(n) !== e.token && t.addIssue({
		code: `custom`,
		message: `Callback url token must match callback token.`,
		path: [`url`]
	}), n.protocol !== `http:` && n.protocol !== `https:` && t.addIssue({
		code: `custom`,
		message: `Callback url must use http or https.`,
		path: [`url`]
	}), isBlockedDestinationHost(n.hostname, { allowLoopback: isLocalDevelopmentServer() }) && t.addIssue({
		code: `custom`,
		message: `Callback url host must not be a loopback, private, link-local, or reserved address. Loopback is allowed only on local development servers.`,
		path: [`url`]
	});
});
function parseSessionCallback(e) {
	let t = sessionCallbackSchema.safeParse(e);
	return t.success ? {
		callback: t.data,
		ok: !0
	} : {
		cause: t.error,
		message: formatSessionCallbackParseError(t.error),
		ok: !1
	};
}
function readCallbackUrlToken(e) {
	let t = createEveCallbackRoutePath(``);
	let n = normalizePublicEveRoutePath(e.pathname);
	let r = n.lastIndexOf(t);
	if (r === -1) return null;
	let i = n.slice(r + t.length);
	if (i.length === 0 || i.includes(`/`)) return null;
	try {
		return decodeURIComponent(i);
	} catch {
		return null;
	}
}
function formatSessionCallbackParseError(e) {
	return `Invalid callback metadata: ${e.issues.map((e) => `${e.path.length === 0 ? `callback` : `callback.${e.path.join(`.`)}`}: ${e.message}`).join(`; `)}`;
}
function validateMessageFreeCreate(e) {
	if (e.hasMessageField && e.message === void 0) return Response.json({
		error: `Expected 'message' to be non-empty when provided.`,
		ok: !1
	}, { status: 400 });
	if (e.message === void 0 && (e.hasClientContext || e.callback !== void 0 || e.outputSchema !== void 0)) return Response.json({
		error: `Creating a session without a message does not accept 'clientContext', 'callback', or 'outputSchema'.`,
		ok: !1
	}, { status: 400 });
}
const SESSION_VERSION_CHECK_TIMEOUT_MS = 5e3;
function rejectUnknownFields(e, t) {
	let n = [];
	for (let r in e) if (Object.hasOwn(e, r) && !t.includes(r) && (n.push(r.length > 128 ? `${r.slice(0, 128)}…` : r), n.length === 9)) break;
	if (n.length === 0) return;
	let r = n.slice(0, 8).sort().map((e) => `'${JSON.stringify(e).slice(1, -1).replaceAll(`'`, `\\'`)}'`);
	let i = n.length > 8 ? ` (additional unknown fields omitted)` : ``;
	return Response.json({
		ok: !1,
		error: `Unknown field${n.length === 1 ? `` : `s`} ${r.join(`, `)}${i}. Accepted fields: ${t.length === 0 ? `(none)` : t.join(`, `)}.`
	}, { status: 400 });
}
async function deriveOperationContinuationToken(e) {
	let t = JSON.stringify([
		`eve:create-session:v1`,
		e.auth.authenticator,
		e.auth.issuer ?? null,
		e.auth.principalType,
		e.auth.principalId,
		e.operationId
	]);
	let n = await crypto.subtle.digest(`SHA-256`, new TextEncoder().encode(t));
	return `eve:op:${Array.from(new Uint8Array(n), (e) => e.toString(16).padStart(2, `0`)).join(``).slice(0, 32)}`;
}
function parseCreateBody(e) {
	let t = e.callback === void 0 ? void 0 : parseProtocolVersionField(e.protocolVersion);
	if (t instanceof Response) return t;
	let n = [
		`message`,
		`clientContext`,
		`outputSchema`,
		`operationId`,
		`callback`,
		`protocolVersion`,
		`capabilities`,
		`stubs`,
		`forwardedPrincipal`
	];
	e.callback !== void 0 && n.push(`activityObserver`);
	let r = rejectUnknownFields(e, n);
	if (r !== void 0) return r;
	let i = e;
	let a = parseMessageField(i.message);
	if (a instanceof Response) return a;
	let o = parseClientContextField(i.clientContext);
	if (o instanceof Response) return o;
	let s = parseCallbackField(i.callback);
	if (s instanceof Response) return s;
	let c = parseCapabilitiesField(i.capabilities);
	if (c instanceof Response) return c;
	let l = parseOutputSchemaField(i.outputSchema);
	if (l instanceof Response) return l;
	let u = validateMessageFreeCreate({
		callback: s,
		hasClientContext: i.clientContext !== void 0,
		hasMessageField: `message` in i,
		message: a,
		outputSchema: l
	});
	if (u !== void 0) return u;
	let d = i.operationId;
	if (d !== void 0 && (typeof d != `string` || !d)) return Response.json({
		error: `Expected 'operationId' to be a non-empty string.`,
		ok: !1
	}, { status: 400 });
	let f = {
		callback: s,
		capabilities: c,
		context: o,
		outputSchema: l
	};
	if (i.stubs !== void 0) try {
		f.stubs = parseToolStubs(i.stubs);
	} catch (e) {
		return Response.json({
			ok: !1,
			error: e instanceof Error ? e.message : `Invalid tool stubs.`
		}, { status: 400 });
	}
	return a !== void 0 && (f.message = a), typeof d == `string` && (f.operationId = d), t !== void 0 && (f.protocolVersion = t), f;
}
function parseSessionMessageBody(e) {
	let t = [
		`inbox`,
		`message`,
		`answers`,
		`clientContext`,
		`outputSchema`,
		`turnPolicy`,
		`callback`,
		`forwardedPrincipal`,
		`idempotencyKey`
	];
	e.callback !== void 0 && t.push(`activityObserver`);
	let n = rejectUnknownFields(e, t);
	if (n !== void 0) return n;
	let r = e;
	let i = parseIdempotencyKeyField(r.idempotencyKey);
	if (i instanceof Response) return i;
	let a = parseMessageField(r.message);
	if (a instanceof Response) return a;
	let o = parseCallbackField(r.callback);
	if (o instanceof Response) return o;
	let s = parseAnswers(r.answers);
	if (s instanceof Response) return s;
	let c = parseClientContextField(r.clientContext);
	if (c instanceof Response) return c;
	let l = parseOutputSchemaField(r.outputSchema);
	if (l instanceof Response) return l;
	let u = parseTurnPolicyField(r.turnPolicy);
	return u instanceof Response ? u : a === void 0 && s === void 0 ? Response.json({
		error: `Expected a non-empty 'message' or a non-empty 'answers' array.`,
		ok: !1
	}, { status: 400 }) : a !== void 0 && s !== void 0 ? Response.json({
		error: `'message' and 'answers' are mutually exclusive.`,
		ok: !1
	}, { status: 400 }) : {
		inbox: typeof r.inbox == `string` ? r.inbox : void 0,
		callback: o,
		message: a,
		answers: s,
		context: c,
		outputSchema: l,
		turnPolicy: u,
		...i !== void 0 && { idempotencyKey: i }
	};
}
function parseIdempotencyKeyField(e) {
	if (e !== void 0) return typeof e != `string` || e.length === 0 || e.length > 256 ? Response.json({
		error: `Expected 'idempotencyKey' to be a nonempty string of at most ${String(256)} characters.`,
		ok: !1
	}, { status: 400 }) : e;
}
async function parseCancelTurnBody(e) {
	let t = await parseOptionalJsonRequest(e);
	if (t instanceof Response) return t;
	let n = rejectUnknownFields(t, [`turnId`]);
	if (n !== void 0) return n;
	let r = t.turnId;
	return r != null && (typeof r != `string` || r.length === 0) ? Response.json({
		error: `Expected 'turnId' to be a non-empty string or null.`,
		ok: !1
	}, { status: 400 }) : r === null || typeof r == `string` ? { turnId: r } : {};
}
async function parseResetBody(e) {
	let t = await parseOptionalJsonRequest(e);
	if (t instanceof Response) return t;
	let n = rejectUnknownFields(t, [`reason`]);
	if (n !== void 0) return n;
	let r = t.reason;
	return r !== void 0 && (typeof r != `string` || r.length === 0) ? Response.json({
		error: `Expected 'reason' to be a non-empty string.`,
		ok: !1
	}, { status: 400 }) : r === void 0 ? {} : { reason: r };
}
async function parseSessionControlBody(e) {
	let t = await parseOptionalJsonRequest(e);
	return t instanceof Response ? t : rejectUnknownFields(t, []) ?? t;
}
async function parseOptionalJsonRequest(e) {
	let t;
	try {
		t = await e.text();
	} catch {
		return Response.json({
			error: `Unreadable request body.`,
			ok: !1
		}, { status: 400 });
	}
	if (t.trim().length === 0) return {};
	let n;
	try {
		n = JSON.parse(t);
	} catch {
		return Response.json({
			error: `Invalid JSON body.`,
			ok: !1
		}, { status: 400 });
	}
	return typeof n != `object` || !n || Array.isArray(n) ? Response.json({
		error: `Expected a JSON object.`,
		ok: !1
	}, { status: 400 }) : n;
}
function requireSessionId$1(e) {
	return e.sessionId || Response.json({
		error: `Missing session id.`,
		ok: !1
	}, { status: 400 });
}
async function createSessionStreamResponse(e, t) {
	let n = parseStartIndex(e);
	if (n instanceof Response) return n;
	let r = parseFollow(e);
	let i = !r || parseIncludeTailIndex(e);
	let a = i || n !== void 0 && n < 0;
	let o = n === void 0 || n >= 0;
	let s = o ? n ?? 0 : void 0;
	let c = !r && o && s === 0 && a;
	try {
		let l = a ? readStreamTailInfo(t) : void 0;
		let u = l?.then((e) => e.tailIndex);
		let d = l?.then((e) => e.streamVersion);
		l?.catch(() => {}), u?.catch(() => {}), d?.catch(() => {});
		let f = o ? internalSession(t).getLineStream({
			follow: r,
			startIndex: s,
			...u !== void 0 && { tailIndex: u }
		}) : void 0;
		f?.catch(() => {});
		let p = c ? void 0 : startedOnEarlierEve(t, r && (n ?? 0) > 0, d);
		p?.catch(() => {});
		let m;
		let h;
		let g;
		let _;
		try {
			if (l !== void 0) {
				let e = await l;
				m = e.tailIndex, h = e.streamVersion;
			}
			if (c) {
				if (currentSessions.has(t.id)) g = !1;
				else if (h === "27") rememberCurrentSession(t.id), g = !1;
				else if (m !== void 0 && m < 0) g = !1;
				else {
					let n = await peekFirstLine(await f, e.signal);
					_ = prependLine(n, n.reader), n.done ? g = !1 : isV26Line(n.value) ? g = !0 : (rememberCurrentSession(t.id), g = !1);
				}
			} else g = await p;
		} catch (e) {
			throw _ === void 0 ? f?.then((e) => e.cancel()).catch(() => {}) : _.cancel().catch(() => {}), e;
		}
		let v = f === void 0 ? Math.max(0, (m ?? -1) + 1 + (n ?? 0)) : n ?? 0;
		let y = i && m !== void 0 ? Math.max(0, m - v + 1) : void 0;
		if (g) {
			if (_ !== void 0) _ = v26LineStream(_, v);
			else {
				f?.then((e) => e.cancel()).catch(() => {});
				let e = r && await internalSession(t).hasRunnableOwner();
				r && !e && (y = void 0), _ = v26LineStream(await internalSession(t).getLineStream({
					follow: e,
					startIndex: 0,
					...u !== void 0 && !e && { tailIndex: u }
				}), v);
			}
		} else _ === void 0 && (_ = await (f ?? internalSession(t).getLineStream({
			follow: r,
			startIndex: v,
			...u !== void 0 && { tailIndex: u }
		})));
		let b = new Headers({
			"cache-control": `no-store, no-transform`,
			"content-type": "application/x-ndjson; charset=utf-8",
			"x-accel-buffering": `no`,
			["x-eve-session-id"]: t.id,
			["x-eve-stream-format"]: "ndjson",
			["x-eve-stream-version"]: "27"
		});
		return i && m !== void 0 && b.set("x-eve-stream-tail-index", String(m)), new Response(serializeLines(_, e.signal, y), { headers: b });
	} catch (e) {
		let t = sessionCommandErrorResponse(e);
		if (t !== void 0) return t;
		if (isRunExpired(e)) return Response.json({
			code: `session_expired`,
			error: `Session history is no longer available.`,
			ok: !1
		}, {
			headers: { "cache-control": `no-store` },
			status: 410
		});
		let n = isRunMissing(e);
		return Response.json({
			error: n ? `Session not found.` : `Session stream unavailable.`,
			ok: !1
		}, { status: n ? 404 : 503 });
	}
}
const currentSessions = /* @__PURE__ */ new Set();
function rememberCurrentSession(e) {
	if (!currentSessions.has(e)) {
		if (currentSessions.size >= 1e4) {
			let e = currentSessions.values().next();
			e.done !== !0 && currentSessions.delete(e.value);
		}
		currentSessions.add(e);
	}
}
async function readStreamTailInfo(e) {
	let t = internalSession(e);
	if (t.getStreamTailInfo !== void 0) return await t.getStreamTailInfo();
	if (currentSessions.has(e.id) || t.getStreamVersion === void 0) return { tailIndex: await t.getStreamTailIndex() };
	let [n, r] = await Promise.all([t.getStreamTailIndex(), readStoredStreamVersion(e)]);
	return {
		streamVersion: r,
		tailIndex: n
	};
}
async function peekFirstLine(e, t) {
	if (t?.aborted) throw e.cancel().catch(() => {}), Error(`Session stream read was aborted.`);
	let n = e.getReader();
	let r;
	let i = n.read();
	i.catch(() => {});
	let onAbort;
	let a = new Promise((e, n) => {
		onAbort = () => n(Error(`Session stream read was aborted.`)), t?.addEventListener(`abort`, onAbort, { once: !0 }), r = setTimeout(() => n(Error(`Timed out reading the session's first line.`)), SESSION_VERSION_CHECK_TIMEOUT_MS);
	});
	try {
		let e = await Promise.race([a, i]);
		return {
			done: e.done,
			reader: n,
			value: e.value
		};
	} catch (e) {
		throw n.cancel().catch(() => {}), e;
	} finally {
		clearTimeout(r), onAbort !== void 0 && t?.removeEventListener(`abort`, onAbort);
	}
}
function prependLine(e, t) {
	let n = e.done;
	return new ReadableStream({
		async pull(r) {
			if (!n) {
				n = !0, r.enqueue(e.value);
				return;
			}
			if (e.done) {
				r.close();
				return;
			}
			let i = await t.read();
			i.done ? r.close() : r.enqueue(i.value);
		},
		async cancel(e) {
			await t.cancel(e).catch(() => {});
		}
	});
}
async function readStoredStreamVersion(e) {
	let t = internalSession(e).getStreamVersion;
	if (t !== void 0) try {
		return await t();
	} catch (e) {
		if (isRunMissing(e) || isRunExpired(e)) throw e;
		return;
	}
}
async function startedOnEarlierEve(e, t, n) {
	if (currentSessions.has(e.id)) return !1;
	if ((n === void 0 ? await readStoredStreamVersion(e) : await n) === "27") return rememberCurrentSession(e.id), !1;
	let r;
	let i;
	let a = !1;
	let o = (async () => {
		let open = (t) => internalSession(e).getLineStream({
			follow: t,
			startIndex: 0
		});
		if (i = (await (t ? open(!0).catch((e) => {
			if (a || isRunMissing(e) || isRunExpired(e)) throw e;
			return open(!1);
		}) : open(!1))).getReader(), a) return i.cancel().catch(() => {}), !1;
		let { done: n, value: r } = await i.read();
		return n ? !1 : isV26Line(r) ? !0 : (rememberCurrentSession(e.id), !1);
	})();
	o.catch(() => {});
	let s = new Promise((e, t) => {
		r = setTimeout(() => t(Error(`Timed out reading the session's first line.`)), SESSION_VERSION_CHECK_TIMEOUT_MS);
	});
	try {
		return await Promise.race([o, s]);
	} finally {
		a = !0, clearTimeout(r), i?.cancel().catch(() => {});
	}
}
function parseOutputSchemaField(e) {
	if (e !== void 0) try {
		return parseJsonObject(e);
	} catch {
		return Response.json({
			error: `Expected 'outputSchema' to be a JSON-serializable object.`,
			ok: !1
		}, { status: 400 });
	}
}
function parseCallbackField(e) {
	if (e === void 0) return;
	let t = parseSessionCallback(e);
	return t.ok ? t.callback : Response.json({
		error: t.message,
		ok: !1
	}, { status: 400 });
}
function parseProtocolVersionField(e) {
	if (e !== void 0 && typeof e != `number`) return Response.json({
		error: `Expected 'protocolVersion' to be a number.`,
		ok: !1
	}, { status: 400 });
	let t = readRemoteAgentProtocolVersion(e);
	return servesRemoteAgentCaller(t) ? t : Response.json({
		code: "REMOTE_AGENT_PROTOCOL_MISMATCH",
		error: `This deployment speaks eve remote agent protocol ${String(3)}, but the caller speaks protocol ${String(t)}. Upgrade both deployments to the same eve release.`,
		ok: !1,
		protocolVersion: 3
	}, { status: 409 });
}
function parseCapabilitiesField(e) {
	if (e === void 0) return;
	if (typeof e != `object` || !e || Array.isArray(e)) return Response.json({
		error: `Expected 'capabilities' to be an object.`,
		ok: !1
	}, { status: 400 });
	let t = Object.keys(e);
	let n = Reflect.get(e, `requestInput`);
	return t.some((e) => e !== `requestInput`) || n !== void 0 && typeof n != `boolean` ? Response.json({
		error: `Expected 'capabilities.requestInput' to be a boolean when provided.`,
		ok: !1
	}, { status: 400 }) : n === void 0 ? {} : { requestInput: n };
}
function parseMessageField(e) {
	if (e === void 0) return;
	if (typeof e == `string`) return e.length > 0 ? e : void 0;
	if (!Array.isArray(e)) return Response.json({
		error: `Expected 'message' to be a string or an array of text/file parts.`,
		ok: !1
	}, { status: 400 });
	if (e.length === 0) return;
	if (e.length > 64) return Response.json({
		ok: !1,
		error: `Expected at most 64 message parts. Combine text or reduce attachments.`
	}, { status: 400 });
	let t = [];
	for (let n of e) {
		let e = parseMessagePart(n);
		if (e instanceof Response) return e;
		t.push(e);
	}
	return t;
}
function parseMessagePart(e) {
	if (typeof e != `object` || !e) return Response.json({
		error: `Expected each message part to be an object.`,
		ok: !1
	}, { status: 400 });
	let t = e;
	if (t.type === `text`) return typeof t.text != `string` || t.text.length === 0 ? Response.json({
		error: `Text parts require a non-empty 'text' string.`,
		ok: !1
	}, { status: 400 }) : {
		type: `text`,
		text: t.text
	};
	if (t.type === `file`) {
		if (typeof t.mediaType != `string` || t.mediaType.length === 0) return Response.json({
			error: `File parts require a non-empty 'mediaType' string.`,
			ok: !1
		}, { status: 400 });
		if (typeof t.data != `string`) return Response.json({
			error: `File parts require a 'data' string (base64, data URL, or URL).`,
			ok: !1
		}, { status: 400 });
		if (hasInternalRefScheme(t.data)) return Response.json({
			error: `File part 'data' must not use a framework-internal ref scheme.`,
			ok: !1
		}, { status: 400 });
		let e = {
			type: `file`,
			mediaType: t.mediaType,
			data: t.data
		};
		return typeof t.filename == `string` && t.filename.length > 0 ? {
			...e,
			filename: t.filename
		} : e;
	}
	return Response.json({
		error: `Unsupported message part type "${String(t.type)}". Use 'text' or 'file'.`,
		ok: !1
	}, { status: 400 });
}
function checkUploadPolicy(e, t) {
	if (!e.message) return null;
	let n = collectUploadPolicyViolations(e.message, t);
	if (n.length === 0) return null;
	let [r] = n;
	if (!r) return null;
	let i = r.kind === `too-large` ? 413 : 415;
	return Response.json({
		error: formatUploadPolicyViolation(r),
		ok: !1,
		violations: n.map((e) => e.kind === `too-large` ? {
			byteLength: e.byteLength,
			filename: e.filename,
			kind: e.kind,
			limit: e.limit,
			mediaType: e.mediaType
		} : {
			allowedMediaTypes: e.allowedMediaTypes,
			filename: e.filename,
			kind: e.kind,
			mediaType: e.mediaType
		})
	}, { status: i });
}
function parseAnswers(e) {
	if (e === void 0) return;
	if (!Array.isArray(e) || e.length === 0) return Response.json({
		error: `Expected 'answers' to be a non-empty array.`,
		ok: !1
	}, { status: 400 });
	let t = e.filter(isAnswer);
	return t.length === e.length ? t : Response.json({
		error: `Expected every 'answers' entry to match the HITL response schema.`,
		ok: !1
	}, { status: 400 });
}
function parseClientContextField(e) {
	if (e !== void 0) {
		if (typeof e == `string`) return e.length > 0 ? e : void 0;
		if (Array.isArray(e)) return e.length === 0 ? void 0 : e.every((e) => typeof e == `string` && e.length > 0) ? e : Response.json({
			error: `Expected 'clientContext' array entries to be non-empty strings.`,
			ok: !1
		}, { status: 400 });
		if (typeof e != `object` || !e) return Response.json({
			error: `Expected 'clientContext' to be a string, string array, or JSON object.`,
			ok: !1
		}, { status: 400 });
		try {
			return parseJsonObject(e);
		} catch {
			return Response.json({
				error: `Expected 'clientContext' to be a JSON-serializable object.`,
				ok: !1
			}, { status: 400 });
		}
	}
}
function parseIncludeTailIndex(e) {
	let t = new URL(e.url).searchParams.get(`includeTailIndex`);
	return t === `1` || t === `true`;
}
function parseFollow(e) {
	let t = new URL(e.url).searchParams.get(`follow`);
	return t !== `0` && t !== `false`;
}
function parseStartIndex(e) {
	let t = new URL(e.url).searchParams.get(`startIndex`);
	if (t === null) return;
	let n = Number(t);
	return !/^-?\d+$/.test(t) || !Number.isSafeInteger(n) ? Response.json({
		error: `Expected startIndex to be an integer.`,
		ok: !1
	}, { status: 400 }) : n;
}
function serializeLines(e, t, n) {
	let r = new TextEncoder();
	let record = (e) => r.encode(`${JSON.stringify(e)}\n`);
	let i = 0;
	let a;
	let o;
	let clearTimers = () => {
		clearTimeout(a), clearTimeout(o), a = void 0, o = void 0;
	};
	let scheduleHeartbeat = (e) => {
		clearTimeout(a), a = setTimeout(() => {
			try {
				e.enqueue(record(HEARTBEAT_RECORD)), scheduleHeartbeat(e);
			} catch {
				clearTimers();
			}
		}, 1e4);
	};
	let s = new TransformStream({
		start(e) {
			e.enqueue(record(HEARTBEAT_RECORD)), n === 0 ? e.terminate() : (scheduleHeartbeat(e), o = setTimeout(() => {
				clearTimers();
				try {
					e.enqueue(record(LEASE_ENDED_RECORD)), e.terminate();
				} catch {}
			}, 6e4));
		},
		transform(e, t) {
			t.enqueue(record(e)), i += 1, i === n ? (clearTimers(), t.terminate()) : scheduleHeartbeat(t);
		},
		flush(e) {
			clearTimers(), e.enqueue(record(STREAM_ENDED_RECORD));
		}
	});
	return e.pipeTo(s.writable, { signal: t }).catch(() => {}).finally(clearTimers), s.readable;
}
function proxyStreamResponse(e) {
	let t = [
		`x-accel-buffering`,
		"x-eve-session-id",
		"x-eve-stream-format",
		"x-eve-stream-tail-index",
		"x-eve-stream-version"
	];
	let n = new Headers([...e.headers].filter(([e]) => t.includes(e)));
	let r = e.ok ? "application/x-ndjson; charset=utf-8" : `application/json`;
	return n.set(`content-type`, r), n.set(`x-content-type-options`, `nosniff`), n.set(`cache-control`, `no-store`), e.headers.get(`content-type`)?.split(`;`)[0]?.trim().toLowerCase() !== r.split(`;`)[0] || !e.ok && e.status < 400 ? (e.body?.cancel().catch(() => {}), n.set(`content-type`, `application/json`), Response.json({
		ok: !1,
		code: `invalid_stream_response`,
		error: `Remote session stream returned an unexpected response type.`
	}, {
		status: e.status >= 400 ? e.status : 502,
		headers: n
	})) : new Response(e.body, {
		headers: n,
		status: e.status,
		statusText: e.statusText
	});
}
function createRemoteAgentRouteUrl(e, t) {
	let n = new URL(t, `http://eve.local`);
	let r = new URL(e);
	return r.pathname = joinEveRoutePath(r.pathname, n.pathname), r.search = n.search, r.hash = n.hash, r.toString();
}
var InvalidToolStubTargetError = class extends Error {};
function validateToolStubTargets(e, t) {
	for (let n of e) if (!hasToolPath(t, n.tool.split(`/`))) throw new InvalidToolStubTargetError(`Tool stub "${n.id}" names an unknown or unsupported tool path "${n.tool}".`);
}
function hasToolPath(e, t) {
	if (t.some((e) => e.length === 0)) return !1;
	let n = e.root;
	for (let [r, i] of t.entries()) {
		let a = n.turnAgent.tools.find((e) => e.name === i);
		if (r === t.length - 1) return a === void 0 ? declared(n.agent, `tool`).some((e) => e.extensionNamespace === void 0 || i.startsWith(`${e.extensionNamespace}__`)) || n.subagentRegistry.dynamicResolvers.some((e) => e.name === i) || declared(n.agent, `memory`).some((e) => e.offersTools === !0 && i.startsWith(`${e.slot}__`)) || declared(n.agent, `schedules`).some((e) => e.offersTools === !0 && i.startsWith(`${scheduleCollectionToolSlot(e)}__`)) || i.includes(`__`) && (declared(n.agent, `connection`).length > 0 || n.agent.connections.some((e) => i.startsWith(`${e.connectionName}__`))) : a.behavior?.handling?.kind !== `provider-tool`;
		if (a === void 0) return n.subagentRegistry.dynamicResolvers.some((e) => e.name === i);
		let o = a.behavior?.handling;
		if (o?.kind !== `dispatch` || o.target.kind !== `subagent-call` && o.target.kind !== `self-agent-call`) return !1;
		n = e.nodesByNodeId.get(o.target.nodeId);
	}
	return !1;
}
const WORKFLOW_SHIM_SYMBOL = Symbol.for(`eve.in-process-workflow-shim`);
function getInProcessWorkflowShim() {
	return globalThis[WORKFLOW_SHIM_SYMBOL];
}
function activeInProcessWorkflowShim() {
	let e = getInProcessWorkflowShim();
	return e?.hasHost() ? e : void 0;
}
function setInProcessWorkflowShim(e) {
	globalThis[WORKFLOW_SHIM_SYMBOL] = e;
}
const n$1 = /^[A-Za-z0-9_-]{43}$/;
function r$1() {
	let e = /* @__PURE__ */ new Uint8Array(32);
	globalThis.crypto.getRandomValues(e);
	let t = ``;
	for (let n of e) t += String.fromCharCode(n);
	return btoa(t).replace(/\+/g, `-`).replace(/\//g, `_`).replace(/=+$/, ``);
}
function i$1(e) {
	return typeof e == `string` && n$1.test(e);
}
function a$1() {
	return e(`@workflow/utils//queueAuthKey`, 1, () => ({ key: r$1() })).key;
}
function o$1(e, t = a$1()) {
	if (typeof e != `string` || typeof t != `string` || e.length !== t.length) return !1;
	let n = 0;
	for (let r = 0; r < t.length; r++) n |= e.charCodeAt(r) ^ t.charCodeAt(r);
	return n === 0;
}
const s$1 = () => e(`@workflow/utils//queueAuthKeySources`, 1, () => ({ sources: /* @__PURE__ */ new Map() }));
function c(e, t) {
	let { sources: n } = s$1();
	t ? n.set(e, t) : n.delete(e);
}
async function l(e) {
	let { sources: t } = s$1();
	if (t.size === 0) return o$1(e);
	for (let n of t.values()) if (o$1(e, n.current())) return !0;
	let n = await Promise.all([...t.values()].map((e) => e.reload()));
	return i$1(e) && n.some((t) => o$1(e, t));
}
function f(e) {
	return e.status === 401 && e.headers.get(`x-workflow-auth-refused`) === `1`;
}
function p(e = 6e4) {
	let t = -1 / 0, n = 0;
	return (r) => {
		let i = Date.now();
		if (i - t < e) {
			n++;
			return;
		}
		t = i;
		let a = n + 1;
		n = 0, r(a);
	};
}
const Jr = `WORKFLOW_QUEUE_AUTH`;
function Yr(e) {
	return e.queueAuthMode === `loopback`;
}
function Xr() {
	return process.env[Jr]?.trim().toLowerCase() === `off`;
}
function Zr(e) {
	return Yr(e) ? !Xr() || At() : !1;
}
const Qr = () => e(`@workflow/core//queueAuthSettingLogs`, 1, () => ({
	off: p(),
	refusedOff: p(),
	unrecognized: p()
}));
const $r = () => e(`@workflow/core//queueAuthRefusalLog`, 1, () => ({ limit: p() }));
const ei = () => e(`@workflow/core//undeclaredQueueAuthModeWarning`, 1, () => ({ limit: p() }));
function ti() {
	ei().limit((e) => {
		Xa.warn(`This World declares no queueAuthMode, so the runtime does not authenticate deliveries to the flow route (POST /.well-known/workflow/v1/flow): a request from outside the app can start runs, fail a running one, or re-trigger its steps. Protect that route at the network edge. Declaring a queueAuthMode becomes required in Workflow SDK v6.`, { routesSinceLastLog: e });
	});
}
function ni(e) {
	if (e.queueAuthMode === void 0) {
		ti();
		return;
	}
	if (!Yr(e)) return;
	let t = process.env[Jr], n = Qr();
	if (Xr()) {
		if (At()) {
			n.refusedOff((e) => Xa.error(`${Jr}=off is refused because dynamic workflows are enabled (WORKFLOW_EXPERIMENTAL_DYNAMIC_WORKFLOWS). Queue deliveries are still authenticated: a delivery that does not carry the app’s queue key is refused with a 401.`, { routesSinceLastLog: e }));
			return;
		}
		n.off((e) => Xa.warn(`QUEUE DELIVERY AUTHENTICATION IS OFF (${Jr}=off). The workflow queue routes accept unauthenticated requests: anyone who can reach this server can start runs, fail a running one, or re-trigger its steps. Only use this for local development or on a trusted network.`, { routesSinceLastLog: e }));
	} else t !== void 0 && t.trim() !== `` && t.trim().toLowerCase() !== `on` && n.unrecognized((e) => Xa.warn(`Unrecognized ${Jr} value "${t}"; expected "on" or "off". Queue deliveries stay authenticated.`, { routesSinceLastLog: e }));
}
async function ri(e, t) {
	if (!Zr(e)) return;
	let n = t.headers.get("x-workflow-auth");
	if (!await l(n)) return {
		reason: n ? `wrong-key` : `no-key`,
		response: Response.json({
			error: `Unauthorized queue delivery`,
			code: "QUEUE_AUTH_REFUSED"
		}, {
			status: 401,
			headers: { ["x-workflow-auth-refused"]: `1` }
		})
	};
}
function ii() {
	return () => $r().limit((e) => {
		Xa.warn(`Refused a queue delivery with a 401: it did not carry the app’s current queue key. No run was touched. Right after the app, the CLI or a script starts, this is expected: it wrote a new key, and the sender reloads it and retries on its own. If refusals persist, the sender cannot get the app’s key (another data directory, user or release); only then, and on a trusted network only, set ${Jr}=off on this app.`, { refusedSinceLastLog: e });
	});
}
function ai() {
	let e = process.env.WORKFLOW_OPTIMISTIC_INLINE_START;
	return e === void 0 || e === `` ? !1 : e === `1` || e.toLowerCase() === `true`;
}
function oi() {
	return s$2(`WORKFLOW_INLINE_OWNERSHIP_LEASE_SECONDS`, 860, {
		integer: !0,
		min: 1,
		max: 900
	});
}
function si() {
	return s$2(`WORKFLOW_PRECONDITION_MAX_INPROCESS_RESTARTS`, 3, { integer: !0 });
}
function ci() {
	return s$2(`WORKFLOW_PRECONDITION_MAX_REINVOCATIONS`, 5, { integer: !0 });
}
function li() {
	return s$2(`WORKFLOW_PRECONDITION_REINVOKE_DELAY_SECONDS`, 2, { integer: !0 });
}
function ui() {
	let e = Ct();
	return e === 0 ? 3 : e;
}
const di = (e) => `eventData` in e && e.eventData && `ownerMessageId` in e.eventData && typeof e.eventData.ownerMessageId == `string` ? e.eventData.ownerMessageId : void 0;
function fi(e, t, n) {
	if (!e) return 0;
	let r = 0, i = /* @__PURE__ */ new Map();
	for (let n of e) {
		if (n.eventType !== `step_started` || n.correlationId !== t) continue;
		let e = di(n);
		e === void 0 ? r++ : i.set(e, (i.get(e) ?? 0) + 1);
	}
	if (n === void 0) {
		let e = r;
		for (let t of i.values()) e += t;
		return e;
	}
	if (n.type === `ownedBy`) return i.get(n.messageId) ?? 0;
	let a = 0;
	for (let e of i.values()) e > a && (a = e);
	return r + a;
}
var pi = class {
	#e = /* @__PURE__ */ new Map();
	#t = /* @__PURE__ */ new Set();
	get ids() {
		return this.#t;
	}
	get size() {
		return this.#e.size;
	}
	get running() {
		let e = 0;
		for (let t of this.#e.values()) t.outcome || e++;
		return e;
	}
	track(e, t, n) {
		let r = {
			step: e,
			done: t.then((e) => {
				r.outcome = {
					status: `fulfilled`,
					value: e
				};
			}, (e) => {
				r.outcome = {
					status: `rejected`,
					reason: e
				};
			}),
			startSettled: Promise.race([n, t]).then(() => {}, () => {})
		};
		this.#e.set(e.correlationId, r), this.#t.add(e.correlationId);
	}
	async settle(e) {
		return this.#e.size === 0 ? {
			early: !1,
			settled: []
		} : (await Promise.race([...this.#e.values()].map((e) => e.done)), this.#n(e) && (await Promise.all([...this.#e.values()].map((e) => e.startSettled)), this.#n(e)) ? {
			early: !0,
			settled: this.#r((e) => !!e.outcome)
		} : {
			early: !1,
			settled: await this.settleAll()
		});
	}
	async settleAll() {
		return await Promise.all([...this.#e.values()].map((e) => e.done)), this.#r(() => !0);
	}
	#n(e) {
		let t = 0;
		for (let n of this.#e.values()) if (n.outcome) {
			if (!e(n.outcome)) return !1;
			t++;
		}
		return t > 0 && t < this.#e.size;
	}
	#r(e) {
		let t = [];
		for (let [n, r] of this.#e) e(r) && r.outcome && (t.push({
			step: r.step,
			outcome: r.outcome
		}), this.#e.delete(n), this.#t.delete(n));
		return t;
	}
};
function mi(e) {
	let t = /* @__PURE__ */ new Set(), n = /* @__PURE__ */ new Map();
	for (let r of e) switch (r.eventType) {
		case `hook_created`:
			t.add(r.correlationId);
			break;
		case `hook_disposed`:
			t.delete(r.correlationId);
			break;
		case `wait_created`:
			n.set(r.correlationId, hi(r.eventData?.resumeAt));
			break;
		case `wait_completed`: n.delete(r.correlationId);
	}
	let r;
	for (let e of n.values()) (r === void 0 || e < r) && (r = e);
	return {
		openHook: t.size > 0,
		openWait: n.size > 0,
		earliestOpenWaitResumeAtMs: r
	};
}
function hi(e) {
	let t;
	if (e instanceof Date) t = e.getTime();
	else if (typeof e == `number`) t = e;
	else if (typeof e == `string`) t = new Date(e).getTime();
	else return -1 / 0;
	return Number.isFinite(t) ? t : -1 / 0;
}
function gi(e, t) {
	return e.earliestOpenWaitResumeAtMs !== void 0 && e.earliestOpenWaitResumeAtMs <= t;
}
function _i(e, t) {
	if (t && e.events && e.cursor !== void 0) return {
		events: e.events,
		cursor: e.cursor,
		hasMore: e.hasMore ?? !1
	};
}
async function vi(e) {
	let { world: t$2, workflowRunId: n, workflowName: r, workflowStartedAt: i, stepId: a, stepName: o } = e, s = !!process.env.VERCEL_URL, c = (e.runSpecVersion ?? 0) >= 5, l = e.replayRecoveryReporter ?? Ri$1.inert(), u = async (e, r) => l.withEventCreate(pn(r), (r) => t$2.events.create(n, e, r)), d = {
		computeInstanceId: on(),
		...e.requestId ? { requestId: e.requestId } : {}
	}, f = `step.execute ${Se(o)}`;
	return ka(f, {}, async (l) => {
		if (l?.setAttributes({
			...Pr(o),
			...gn(r),
			...vn$1(n),
			...Fr(a)
		}), Q(!(e.lazyStepInput !== void 0 && e.preclaimedStart), `executeStep: lazyStepInput and preclaimedStart are mutually exclusive`), e.preclaimedStart && e.preclaimedStart.owned === !1) return Xa.debug(`Pre-claimed step start lost, skipping`, {
			stepName: o,
			stepId: a,
			workflowRunId: n
		}), l?.setAttributes({
			...Gr(!0),
			...Kr(`running`)
		}), { type: `skipped` };
		let f = Vn(t$2, n), p = p$1(o);
		if (!p || typeof p != `function`) {
			let t = `Step "${o}" is not registered in the current deployment. This usually indicates a build or bundling issue that caused the step to not be included in the deployment.`;
			if (Xa.error(`Step function not registered, failing step`, {
				workflowRunId: n,
				stepName: o,
				stepId: a
			}), e.lazyStepInput !== void 0) try {
				e.runReadyBarrier && await e.runReadyBarrier.catch(() => {}), await u({
					eventType: `step_started`,
					specVersion: 8,
					correlationId: a,
					eventData: {
						stepName: o,
						workflowName: r,
						input: e.lazyStepInput,
						...e.ownerMessageId === void 0 ? {} : { ownerMessageId: e.ownerMessageId }
					}
				}, d);
			} catch (e) {
				if (F.is(e)) return { type: `skipped` };
				if (R.is(e)) return { type: `gone` };
				throw e;
			}
			try {
				await u({
					eventType: `step_failed`,
					specVersion: 8,
					correlationId: a,
					eventData: {
						stepName: o,
						error: await Ad(new W(t), n, await f(), [], globalThis, c)
					}
				});
			} catch (e) {
				if (F.is(e)) return { type: `skipped` };
				throw e;
			}
			return l?.setAttributes({
				...Lr(`failed`),
				...Zr$1(!0)
			}), { type: `failed` };
		}
		let m = p.maxRetries ?? 3;
		if (l?.setAttributes({ ...Rr(m) }), e.authoritativeAttempt !== void 0 && e.authoritativeAttempt > m + 1) {
			let t$1 = m, r = `Step "${o}" exceeded max retries (${t$1} ${t(`retry`, `retries`, t$1)})`;
			Ya.error(`Step exceeded max retries`, {
				workflowRunId: n,
				stepName: o,
				stepId: a,
				attempt: e.authoritativeAttempt,
				maxRetries: m
			});
			try {
				await u({
					eventType: `step_failed`,
					specVersion: 8,
					correlationId: a,
					eventData: {
						stepName: o,
						error: await Ad(new W(r), n, await f(), [], globalThis, c)
					}
				});
			} catch (e) {
				if (F.is(e)) return Xa.info(`Tried failing step for exceeded retries, but step has already finished.`, {
					workflowRunId: n,
					stepId: a,
					stepName: o,
					message: e instanceof Error ? e.message : String(e)
				}), { type: `skipped` };
				if (R.is(e)) return { type: `gone` };
				throw e;
			}
			return l?.setAttributes({
				...Lr(`failed`),
				...Qr$1(!0)
			}), { type: `failed` };
		}
		let h = (e) => {
			if (H.is(e)) {
				let t = Math.max(1, typeof e.retryAfter == `number` ? e.retryAfter : 1);
				return Xa.info(`Throttled on step_started, deferring`, { retryAfterSeconds: t }), {
					type: `throttled`,
					timeoutSeconds: t
				};
			}
			if (R.is(e)) return Xa.info(`Workflow run "${n}" has already completed, skipping step "${a}": ${e.message}`), { type: `gone` };
			if (F.is(e)) return Xa.debug(`Step in terminal state, skipping`, {
				stepName: o,
				stepId: a,
				workflowRunId: n,
				error: e instanceof Error ? e.message : String(e)
			}), l?.setAttributes({
				...Gr(!0),
				...Kr(`completed`)
			}), { type: `skipped` };
			if (V.is(e)) {
				let t = Math.max(1, e.retryAfter ?? 1);
				return Xa.debug(`Step retryAfter timestamp not yet reached`, {
					stepName: o,
					stepId: a,
					timeoutSeconds: t
				}), {
					type: `retry`,
					timeoutSeconds: t
				};
			}
		}, g = e.preclaimedStart === void 0 && e.lazyStepInput !== void 0 && e.suppressOptimisticStart !== !0 && (ai() || e.forceOptimisticStart === !0 && !Et());
		e.preclaimedStart ? l?.setAttributes(Wr(`batch_preclaimed`)) : e.lazyStepInput !== void 0 && l?.setAttributes(Wr(g ? `optimistic` : `awaited`));
		let _, v = d, y, b, x, C = async () => {
			if (!x) return;
			let e = await x;
			if (e.ok) return;
			let t = h(e.err);
			if (!t) throw e.err;
			return t;
		};
		if (e.preclaimedStart?.owned) _ = e.preclaimedStart.step, y = e.preclaimedStart.batchPostSentAtMs, b = e.preclaimedStart.claimCompletedAtMs, e.onStartSettled?.();
		else if (g) {
			x = (e.runReadyBarrier ?? Promise.resolve()).then(() => (y = Date.now(), u({
				eventType: `step_started`,
				specVersion: 8,
				correlationId: a,
				eventData: {
					stepName: o,
					workflowName: r,
					input: e.lazyStepInput,
					...e.ownerMessageId === void 0 ? {} : { ownerMessageId: e.ownerMessageId }
				}
			}, v))).then(() => ({ ok: !0 }), (e) => ({
				ok: !1,
				err: e
			})), e.onStartSettled && x.then(e.onStartSettled);
			let t = /* @__PURE__ */ new Date();
			_ = {
				runId: n,
				stepId: a,
				stepName: o,
				status: `running`,
				input: e.lazyStepInput,
				attempt: 1,
				startedAt: t,
				createdAt: t,
				updatedAt: t
			};
		} else try {
			let t = e.ownerMessageId === void 0 ? {} : { ownerMessageId: e.ownerMessageId };
			e.runReadyBarrier && await e.runReadyBarrier.catch(() => {}), y = Date.now();
			let i = await u({
				eventType: `step_started`,
				specVersion: 8,
				correlationId: a,
				eventData: e.lazyStepInput === void 0 ? {
					stepName: o,
					...t
				} : {
					stepName: o,
					workflowName: r,
					input: e.lazyStepInput,
					...t
				}
			}, v);
			if (b = Date.now(), e.onStartSettled?.(), !i.step) throw new O(`step_started for step "${a}" of run "${n}" returned no step entity`);
			_ = i.step;
		} catch (t) {
			e.onStartSettled?.();
			let n = h(t);
			if (n) return n;
			throw t;
		}
		Xa.debug(`Step execution details`, {
			stepName: o,
			stepId: _.stepId,
			status: _.status,
			attempt: _.attempt
		}), l?.setAttributes({ ...Lr(_.status) });
		let w;
		if (_.attempt > m + 1 && _.error) {
			let e = _.attempt - 1, t$3 = `Step "${o}" exceeded max retries (${e} ${t(`retry`, `retries`, e)})`;
			Ya.error(`Step exceeded max retries`, {
				workflowRunId: n,
				stepName: o,
				retryCount: e
			});
			let r = new W(t$3);
			if (_.error != null) try {
				r.cause = await jd(_.error, n, await f());
			} catch {}
			try {
				await u({
					eventType: `step_failed`,
					specVersion: 8,
					correlationId: a,
					eventData: {
						stepName: o,
						error: await Ad(r, n, await f(), [], globalThis, c)
					}
				});
			} catch (e) {
				if (F.is(e)) return Xa.info(`Tried failing step, but step has already finished.`, {
					workflowRunId: n,
					stepId: a,
					stepName: o,
					message: e.message
				}), { type: `skipped` };
				throw e;
			}
			return l?.setAttributes({
				...Lr(`failed`),
				...Qr$1(!0)
			}), { type: `failed` };
		}
		let T = [], E = [], D = [], O$1 = !0, k, A = () => {
			if (!k || k.rsfs !== void 0) return;
			let t = e.latencyTracking?.rsfsAnchorMs;
			t !== void 0 && y !== void 0 && (k.rsfs = Math.max(0, y - t), l && l.setAttributes({ ...Vr(k.rsfs) }));
		};
		try {
			let u = _.attempt;
			if (!_.startedAt) throw new O(`Step "${a}" has no "startedAt" timestamp`);
			let d = _.startedAt, h = e.encryptionKey ?? await f(), v = e.stateContext ?? tl(_.input), x = await ka(`step.hydrate`, {}, async (t) => {
				let r = Date.now(), i = await Od(_.input, n, h, E, globalThis, {}, e.workflowDeploymentId, D, g ? e.runReadyBarrier : void 0, v);
				v = tl(i) ?? v;
				let a = Date.now() - r;
				return t?.setAttributes({
					...nl(v),
					...qr(i.args.length),
					...Qi(a)
				}), i;
			});
			if (ra(x)) {
				let { message: e, hint: t } = Z(`step arguments`, void 0);
				throw new se(e, { hint: t });
			}
			let S = x.args, j = x.thisVal ?? null, M = a$3(s ? `https://${process.env.VERCEL_URL}` : `http://localhost:${await xr() ?? 3e3}`), ee, N = !1, P = Date.now();
			k = Ki({
				tracking: e.latencyTracking,
				stepCodeStartedAtMs: P,
				attempt: u,
				lazyStepStart: e.lazyStepInput !== void 0,
				optimisticStart: g,
				preclaimedStart: e.preclaimedStart !== void 0,
				stepStartPostSentAtMs: y
			}), k && l?.setAttributes({
				...k.ttfs === void 0 ? {} : zr(k.ttfs),
				...k.stso === void 0 ? {} : Br(k.stso),
				...k.rsfs === void 0 ? {} : Vr(k.rsfs),
				...k.finalSchedulingReplay === void 0 ? {} : Hr(k.finalSchedulingReplay),
				...Ur(k.optimizations ?? [])
			});
			let te = () => {
				let t = e.resumeTracking;
				if (!t || t.reported) return;
				let n = pn$1({
					tracking: t,
					attempt: u,
					stepClaimStartedAtMs: y,
					stepClaimCompletedAtMs: b,
					stepCodeStartedAtMs: Date.now()
				});
				n && (t.reported = !0, l?.setAttributes(n));
			}, ne = `ok`, F = performance.now();
			try {
				w = await ka(`step.execute`, {}, async () => await $l.run({
					stepMetadata: {
						stepName: o,
						stepId: a,
						stepStartedAt: /* @__PURE__ */ new Date(+d),
						attempt: u,
						maxAttempts: m + 1
					},
					workflowMetadata: {
						workflowName: r,
						workflowRunId: n,
						workflowStartedAt: /* @__PURE__ */ new Date(+i),
						url: M,
						features: { encryption: !!h }
					},
					workflowDeploymentId: e.workflowDeploymentId,
					rootRunId: e.rootRunId,
					ops: E,
					preCompletionOps: T,
					streamStates: D,
					closureVars: x.closureVars,
					encryptionKey: h,
					runReadyBarrier: g ? e.runReadyBarrier?.then(() => {}, () => {}) : void 0,
					runSpecVersion: e.runSpecVersion
				}, () => (te(), t$2.telemetry?.recordStepExecution?.(a), p.apply(j, S))));
			} catch (e) {
				ne = `error`, ee = e, N = !0;
			} finally {
				Pa(performance.now() - F, ne);
			}
			let re = Date.now() - P;
			if (td(...S, j, x.closureVars), N) throw await ea(D).catch((e) => {
				Xa.warn(`Failed to drain released streams after step error`, {
					workflowRunId: n,
					stepId: a,
					error: e instanceof Error ? e.message : String(e)
				});
			}), ee;
			if (l?.setAttributes({ ...$i$1(re) }), w = await ka(`step.dehydrate`, {}, async (t) => {
				let r = Date.now(), i = rl(v), a = await kd(w, n, h, E, globalThis, !1, !1, c, g ? e.runReadyBarrier : void 0, E, !0, v), o = Date.now() - r;
				return t?.setAttributes({
					...il(v, i),
					...ea$1(o),
					...Jr$1(typeof a)
				}), a;
			}), E.length > 0) {
				let e = Promise.all(E);
				K(e, (e) => {
					Xa.warn(`Background flush of step stream ops failed`, {
						workflowRunId: n,
						stepId: a,
						error: e instanceof Error ? e.message : String(e)
					});
				}), O$1 = !1;
				let t = Promise.race([e.then(() => {
					O$1 = !0;
				}, (e) => {
					if ($i(e)) O$1 = !0;
					else throw e;
				}), new Promise((e) => setTimeout(e, 500))]);
				t.catch(() => {}), await ea(D), await t;
			}
			if (g) {
				let e = await C();
				if (e) return e;
				A();
			}
			T.length > 0 && await Promise.all(T).catch(() => {});
		} catch (e) {
			if (Xt$1(e), Wl.is(e)) throw e;
			if (g) {
				let e = await C();
				if (e) return e;
				A();
			}
			T.length > 0 && await Promise.all(T).catch(() => {});
			let t$5 = zt(e), r = await Zt(t$5), i = r.stack || Nt(t$5) || ``, s = `unwrapped` in r ? zt(r.unwrapped) : t$5, d = {
				...Wt$1(s),
				stack: i
			}, p = async (e, t) => {
				let r = await f();
				return Jt(e, t, (e) => Ad(e, n, r, [], globalThis, c), (e) => Ya.warn(`Step error could not be serialized, recording it as plain errors`, {
					workflowRunId: n,
					stepName: o,
					message: Mt(e)
				}));
			};
			s instanceof Error && l?.recordException?.(s);
			let h = W.is(s);
			if (l?.setAttributes({
				...Yr$1(jt$1(s)),
				...Xr$1(r.message),
				...Ji(jt$1(s)),
				...ma(h ? `fatal` : G$1.is(s) ? `retryable` : `transient`),
				...pa(!h)
			}), R.is(e)) return Ya.info(`Workflow run already completed, skipping step`, {
				workflowRunId: n,
				stepId: a,
				message: e.message
			}), { type: `gone` };
			if (h) {
				Ya.error(`Encountered FatalError while executing step, bubbling up to parent workflow`, {
					workflowRunId: n,
					stepName: o,
					errorStack: i
				}), types.isNativeError(s) && i && mn$1(s, i);
				try {
					await u({
						eventType: `step_failed`,
						specVersion: 8,
						correlationId: a,
						eventData: {
							stepName: o,
							error: await p(s, d),
							...k
						}
					}, { afterStepBody: !0 });
				} catch (e) {
					if (F.is(e)) return Xa.info(`Tried failing step, but step has already finished.`, {
						workflowRunId: n,
						stepId: a,
						stepName: o,
						message: e.message
					}), { type: `skipped` };
					throw e;
				}
				return l?.setAttributes({
					...Lr(`failed`),
					...Zr$1(!0)
				}), { type: `failed` };
			}
			let v = _.attempt;
			if (l?.setAttributes({
				...Ir(v),
				...Rr(m)
			}), v >= m + 1) {
				let e = _.attempt - 1;
				Ya.error(`Max retries reached, bubbling error to parent workflow`, {
					workflowRunId: n,
					stepName: o,
					attempt: _.attempt,
					retryCount: e,
					errorStack: i
				});
				let t$4 = `Step "${o}" failed after ${m} ${t(`retry`, `retries`, m)}: ${r.message}`, c = new W(t$4);
				c.cause = s, i && (c.stack = i);
				try {
					await u({
						eventType: `step_failed`,
						specVersion: 8,
						correlationId: a,
						eventData: {
							stepName: o,
							error: await p(c, {
								name: c.name,
								message: t$4,
								stack: i
							}),
							...k
						}
					}, { afterStepBody: !0 });
				} catch (e) {
					if (F.is(e)) return Xa.info(`Tried failing step, but step has already finished.`, {
						workflowRunId: n,
						stepId: a,
						stepName: o,
						message: e.message
					}), { type: `skipped` };
					throw e;
				}
				return l?.setAttributes({
					...Lr(`failed`),
					...Qr$1(!0)
				}), { type: `failed` };
			}
			G$1.is(s) ? Ya.info(`Encountered RetryableError, step will be retried`, {
				workflowRunId: n,
				stepName: o,
				attempt: v,
				message: s.message
			}) : Ya.info(`Encountered Error, step will be retried`, {
				workflowRunId: n,
				stepName: o,
				attempt: v,
				errorStack: i
			}), types.isNativeError(s) && i && mn$1(s, i);
			try {
				await u({
					eventType: `step_retrying`,
					specVersion: 8,
					correlationId: a,
					eventData: {
						stepName: o,
						error: await p(s, d),
						...G$1.is(s) && { retryAfter: s.retryAfter }
					}
				});
			} catch (e) {
				if (F.is(e)) return Xa.info(`Tried retrying step, but step has already finished.`, {
					workflowRunId: n,
					stepId: a,
					stepName: o,
					message: e.message
				}), { type: `skipped` };
				throw e;
			}
			let y = Math.max(1, G$1.is(s) ? Math.ceil((+s.retryAfter.getTime() - Date.now()) / 1e3) : 1);
			return l?.setAttributes({
				...$r$1(y),
				...ei$1(!0)
			}), {
				type: `retry`,
				timeoutSeconds: y
			};
		}
		let j;
		try {
			j = await u({
				eventType: `step_completed`,
				specVersion: 8,
				correlationId: a,
				eventData: {
					stepName: o,
					workflowName: r,
					result: w,
					...k
				}
			}, e.inlineDeltaSinceCursor === void 0 ? void 0 : { sinceCursor: e.inlineDeltaSinceCursor });
		} catch (e) {
			if (F.is(e)) return Xa.info(`Tried completing step, but step has already finished.`, {
				workflowRunId: n,
				stepId: a,
				stepName: o,
				message: e.message
			}), { type: `skipped` };
			if (R.is(e)) return Ya.info(`Workflow run already completed, skipping step`, {
				workflowRunId: n,
				stepId: a,
				message: e.message
			}), { type: `gone` };
			throw e;
		}
		let M = _i(j, e.inlineDeltaSinceCursor !== void 0);
		return l?.setAttributes({
			...Lr(`completed`),
			...Jr$1(typeof w)
		}), E.length > 0 && Ya.debug(`Step has pending ops`, {
			workflowRunId: n,
			stepName: o,
			opsCount: E.length
		}), {
			type: `completed`,
			hasPendingOps: !O$1,
			inlineDelta: M
		};
	});
}
function yi(e) {
	return e.hasCreatedEvent === !0 && e.ownerMessageId !== void 0 && e.sawRetrying !== !0;
}
function bi(e, t) {
	if (e.lastStartedAt === void 0) return 0;
	let n = oi(), r = e.lastStartedAt + n * 1e3 - t;
	return Math.min(n, Math.max(0, Math.ceil(r / 1e3)));
}
function xi(e) {
	return `${e.correlationId}:backstop:${e.lastStartedAt}`;
}
function Si(e, t, n) {
	let r = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Set();
	for (let t of e) if (t.correlationId !== void 0) {
		if (t.eventType === `step_started`) {
			let e = `eventData` in t && t.eventData && `ownerMessageId` in t.eventData && typeof t.eventData.ownerMessageId == `string` ? t.eventData.ownerMessageId : void 0;
			r.set(t.correlationId, e);
		} else t.eventType === `step_retrying` && i.add(t.correlationId);
	}
	for (let e of t) if (e !== void 0 && !i.has(e) && r.get(e) === n) return !0;
	return !1;
}
function Ci(e, t, n, r = {}) {
	return aa(e, t, n, async (e) => e?.settled.type === `retry` && r.carryFoldedRetry && e.state.publishedAfter && !e.state.carried ? (e.state.carried = !0, await e.state.publishedAfter, e.settled) : { type: `skipped` }, r.logLevel, (e) => e.type === `skipped`, {
		publishedAfter: r.retryPublishedUnderDispatchKeyAfter,
		carried: !1
	});
}
async function wi({ suspension: e, world: n, run: i, span: a, requestId: o, eventLog: s, terminalDrain: c, runReadyBarrier: l, replayRecoveryReporter: u, stepDispatch: f, ownerMessageId: p, allowDeferredBatchWork: m, forceClaimVictimWakes: h, inFlightStepCorrelationIds: g }) {
	let y = i.runId, x$2 = L(n, y, s?.events, { alreadyWoken: h }), S = async () => {
		if (l) try {
			await l;
		} catch {}
	}, C = u ?? Ri$1.inert(), w = (e, t) => C.withEventCreate(t, (t) => n.events.create(y, e, t)), T = 0, E = 0, O = !1, k = async (e, t) => {
		if (E++, !s) return w(e, t);
		let n = s, r = await w(e, {
			...t,
			...wn(n.events)
		});
		if (typeof t?.sinceCursor == `string`) return n.cursor === t.sinceCursor && r.events !== void 0 && r.hasMore !== !0 && (_n(n.events, r.events), n.cursor = r.cursor ?? n.cursor, O = !0), r;
		let i = vn(n.events, r);
		return T += i.added, i.truncated ? Xa.debug(`Dropped a truncated skipped-slot report`, {
			workflowRunId: y,
			eventType: e.eventType,
			eventId: r.event?.eventId,
			offered: i.offered
		}) : i.added > 0 && Xa.debug(`Suspension write skipped occupied slots`, {
			workflowRunId: y,
			eventType: e.eventType,
			eventId: r.event?.eventId,
			reported: i.added
		}), r;
	}, A = e.items.filter((e) => e.type === `step` && !g?.has(e.correlationId)), j = e.items.filter((e) => e.type === `hook` && !(c && e.isSystem && !e.hasCreatedEvent && !e.abortRequested)), M = e.items.filter((e) => e.type === `wait`), ee = e.items.filter((e) => e.type === `attribute`), N = j.filter((e) => !e.hasCreatedEvent), P = /* @__PURE__ */ new Map();
	for (let e of j) (!e.hasCreatedEvent || e.disposed) && P.set(e.token, (P.get(e.token) ?? 0) + 1);
	let te = A.some((e) => !e.hasCreatedEvent) || M.some((e) => !e.hasCreatedEvent) || ee.length > 0 || j.some((e) => e.disposed || e.abortRequested), ne = s ? (i.specVersion ?? 0) < 6 ? `unsupported_spec` : te ? `other_suspension_writes` : N.some((e) => e.force || P.get(e.token) !== 1) ? `dependent_hooks` : void 0 : `no_event_log`, re = ne ? [] : N, I = re.length > 1 && s ? yn(s.events) : void 0, L$1 = new Set(I === void 0 ? [] : re.map((e) => e.correlationId)), R$1 = /* @__PURE__ */ new Map(), ie = async (e, t) => {
		E++;
		let n = await w(e, {
			...t,
			resolveData: `all`
		});
		return e.correlationId && R$1.set(e.correlationId, n), n;
	}, ae = await la({
		suspension: e,
		world: n,
		run: i,
		runId: y,
		requestId: o,
		allHookItems: j,
		hooksNeedingCreation: N,
		eventLog: s,
		forceClaimVictimWakes: h,
		createGuarded: k,
		hookCreateEvent: (e) => L$1.has(e.correlationId) ? ie : void 0,
		eventSpecVersion: 8,
		beforeWrites: S,
		terminalDrain: c
	}), { encryptionKey: oe, compression: se$1, dehydrateInput: ce, blockers: ue, hookConflictCorrelationIds: de, awaitedHookCorrelationIds: fe, hookOp: pe } = ae, z = 0, he = new Set(A.filter((e) => !e.hasCreatedEvent).map((e) => e.correlationId)), V = /* @__PURE__ */ new Set(), ge = /* @__PURE__ */ new Set(), _e = async (t, n) => {
		Xa.warn(`Step arguments failed to serialize; failing the step so the workflow can observe the error`, {
			workflowRunId: y,
			correlationId: t.correlationId,
			stepName: t.stepName,
			error: n.message
		}), await S();
		let r = await Ed(na(), y, oe, e.globalThis, !1, se$1);
		try {
			await k({
				eventType: `step_created`,
				specVersion: 8,
				correlationId: t.correlationId,
				eventData: {
					stepName: t.stepName,
					workflowName: i.workflowName,
					input: r
				}
			}, { requestId: o });
		} catch (e) {
			if (F.is(e)) Xa.info(`Step already exists, continuing`, {
				workflowRunId: y,
				correlationId: t.correlationId,
				message: e.message
			});
			else if (R.is(e)) return;
			else throw e;
		}
		try {
			await k({
				eventType: `step_failed`,
				specVersion: 8,
				correlationId: t.correlationId,
				eventData: {
					stepName: t.stepName,
					error: await Ad(n, y, oe, [], e.globalThis, se$1)
				}
			}, { requestId: o });
		} catch (e) {
			if (F.is(e) || R.is(e)) Xa.info(`Tried failing step, but step or run has already finished.`, {
				workflowRunId: y,
				correlationId: t.correlationId,
				message: e.message
			});
			else throw e;
		}
		ge.add(t.correlationId), H.delete(t.correlationId);
	}, ve = N.some((e) => e.hasConflictAwaiter === !0), ye = A.filter((e) => he.has(e.correlationId)), be = Math.max(0, ui() - (g?.size ?? 0)), H = new Set(ye.slice(0, be).map((e) => e.correlationId)), U = Math.min(ye.length, ui()) - H.size, xe = /* @__PURE__ */ new Map(), W$1 = [];
	pe && W$1.push(pe);
	let Se = /* @__PURE__ */ new Set(), Ce = typeof n.events.createBatch == `function` && (i.specVersion ?? 0) >= 6 && ee.length === 0, G = [], we = [], Te = Ce && p !== void 0 && !ve && (H.size >= 2 || H.size === 1 && N.length > 0), De = /* @__PURE__ */ new Map(), Oe, q = () => (Oe ??= f?.getTraceCarrier() ?? Promise.resolve({}), Oe), ke = 0;
	for (let e of A) if (he.has(e.correlationId)) {
		let t = Te && H.has(e.correlationId), n = ke;
		ke += t ? 2 : 1;
		let r = (async () => {
			let r;
			try {
				r = await ce({
					args: e.args,
					closureVars: e.closureVars,
					thisVal: e.thisVal
				}, {
					source: `step_input`,
					correlationId: e.correlationId
				});
			} catch (t) {
				if (!se.is(t) || !f) throw t;
				await _e(e, t);
				return;
			}
			if (H.has(e.correlationId)) {
				xe.set(e.correlationId, {
					correlationId: e.correlationId,
					stepName: e.stepName,
					dehydratedInput: r
				}), t && (G.push({
					order: n,
					kind: `inline-created`,
					correlationId: e.correlationId,
					event: {
						eventType: `step_created`,
						specVersion: 8,
						correlationId: e.correlationId,
						eventData: {
							stepName: e.stepName,
							workflowName: i.workflowName,
							input: r
						}
					}
				}), G.push({
					order: n + 1,
					kind: `inline-started`,
					correlationId: e.correlationId,
					event: {
						eventType: `step_started`,
						specVersion: 8,
						correlationId: e.correlationId,
						eventData: {
							stepName: e.stepName,
							...p === void 0 ? {} : { ownerMessageId: p }
						}
					}
				}));
				return;
			}
			let a = {
				eventType: `step_created`,
				specVersion: 8,
				correlationId: e.correlationId,
				eventData: {
					stepName: e.stepName,
					workflowName: i.workflowName,
					input: r
				}
			};
			if (Ce) G.push({
				order: n,
				kind: `step`,
				correlationId: e.correlationId,
				stepName: e.stepName,
				event: a
			});
			else try {
				await S(), await k(a, { requestId: o }), V.add(e.correlationId);
			} catch (t) {
				if (F.is(t)) Xa.info(`Step already exists, continuing`, {
					workflowRunId: y,
					correlationId: e.correlationId,
					message: t.message
				});
				else throw t;
			}
		})();
		W$1.push(r), Ce && we.push(r.catch(() => {}));
	}
	for (let e of M) if (!e.hasCreatedEvent) {
		let t = {
			eventType: `wait_created`,
			specVersion: 8,
			correlationId: e.correlationId,
			eventData: { resumeAt: e.resumeAt }
		};
		if (Ce) {
			G.push({
				order: ke++,
				kind: `wait`,
				correlationId: e.correlationId,
				event: t
			});
			continue;
		}
		W$1.push((async () => {
			try {
				await S(), await k(t, { requestId: o });
			} catch (t) {
				if (F.is(t)) Xa.info(`Wait already exists, continuing`, {
					workflowRunId: y,
					correlationId: e.correlationId,
					message: t.message
				});
				else throw t;
			}
		})());
	}
	let Ae;
	Ce && W$1.push((async () => {
		if (await Promise.all(we), G.length === 0) return;
		let e = [...G].sort((e, t) => e.order - t.order);
		await S();
		let a = async (e) => {
			try {
				await k(e.event, { requestId: o }), e.kind === `step` && V.add(e.correlationId);
			} catch (t) {
				if (F.is(t)) Xa.info(e.kind === `step` ? `Step already exists, continuing` : `Wait already exists, continuing`, {
					workflowRunId: y,
					correlationId: e.correlationId,
					message: t.message
				});
				else throw t;
			}
		};
		if (e.length === 1) {
			await a(e[0]);
			return;
		}
		let c = s ? (yn(s.events) ?? 0) + 1 : void 0, l = (e) => {
			let t = [], n = [];
			for (let r = 0; r < e.length; r++) {
				let i = e[r], a = e[r + 1], o = i.kind === `inline-created` && a?.kind === `inline-started` && a.correlationId === i.correlationId, s = o ? 2 : 1;
				n.length > 0 && n.length + s > 16 && (t.push(n), n = []), n.push(i), o && (n.push(a), r++);
			}
			return n.length > 0 && t.push(n), t;
		}, u = (e) => e.kind === `inline-created` || e.kind === `inline-started`, d = l(e.filter((e) => u(e))), p = e.filter((e) => !u(e)), h = p.length === 1 ? [p] : l(p), g = p.length === 1 ? h[0] : void 0, v = [...d, ...h], b = f !== void 0;
		if (b) for (let t of e) t.kind === `step` && Se.add(t.correlationId);
		let x$1 = 0, C, w = async (e) => {
			let t = Date.now();
			E++;
			let { results: r } = await n.events.createBatch(y, e.map((e) => ({
				event: e.event,
				...e.kind === `inline-started` ? { computeInstanceId: on() } : {}
			})), { requestId: o }), i = Date.now();
			for (let [n, a] of r.entries()) {
				let r = e[n];
				if (a.error === void 0) {
					if (r.kind === `step`) V.add(r.correlationId);
					else if (r.kind === `inline-started`) {
						let e = xe.get(r.correlationId);
						if (e === void 0) throw new x(`no dehydrated input for pre-claimed step ${r.correlationId}`, { status: 500 });
						let n = /* @__PURE__ */ new Date(), o = a.step?.startedAt ? {
							...a.step,
							startedAt: a.step.startedAt
						} : {
							runId: y,
							stepId: r.correlationId,
							stepName: e.stepName,
							status: `running`,
							attempt: 1,
							createdAt: n,
							updatedAt: n,
							startedAt: n
						};
						De.set(r.correlationId, {
							owned: !0,
							step: {
								...o,
								input: e.dehydratedInput
							},
							batchPostSentAtMs: t,
							claimCompletedAtMs: i
						});
					}
				} else if (a.status === 409) {
					if (r.kind === `inline-created` || r.kind === `inline-started`) {
						De.set(r.correlationId, { owned: !1 }), Xa.info(`Inline step pre-claim lost, continuing`, {
							workflowRunId: y,
							correlationId: r.correlationId,
							message: a.message
						});
						continue;
					}
					Xa.info(r.kind === `step` ? `Step already exists, continuing` : `Wait already exists, continuing`, {
						workflowRunId: y,
						correlationId: r.correlationId,
						message: a.message
					});
				} else throw new x(`batched ${r.event.eventType} for ${r.correlationId} failed: ${a.error}: ${a.message}`, { status: a.status });
			}
			let a = yn(r.flatMap((e) => e.error === void 0 && e.event ? [e.event] : []));
			x$1 += r.filter((e) => e.error === void 0).length, a !== void 0 && (C === void 0 || a > C) && (C = a);
		}, T = async (e) => {
			if (!b) return;
			let a = e.filter((e) => e.kind === `step`);
			if (a.length === 0) return;
			let o = await q();
			await Ln(n, f.queueName, a.map((e) => ({
				message: {
					runId: y,
					stepId: e.correlationId,
					stepName: e.stepName,
					traceCarrier: o,
					requestedAt: /* @__PURE__ */ new Date(),
					runContext: kn(i)
				},
				opts: { idempotencyKey: jn(e.correlationId, e.stepName) }
			})));
		}, O = v.map((e) => e === g ? a(e[0]) : w(e)), A = v.map(async (e, t) => {
			await O[t], await T(e);
		}), j = (async () => {
			let e = await Promise.allSettled([...O, ...A]);
			if (c !== void 0 && C !== void 0) {
				let e = C - c + 1 - x$1;
				e > 0 && Xa.debug(`Batched fan-out committed above snapshot`, {
					workflowRunId: y,
					expectedFirstSlot: c,
					maxCommittedSlot: C,
					committedCount: x$1,
					interleaved: e
				});
			}
			let t = e.find((e) => e.status === `rejected`);
			if (t) throw t.reason;
		})(), M = v.flatMap((e, t) => e.some((e) => e.kind === `inline-started`) ? [O[t]] : []);
		if (m) {
			if (j.catch(() => {}), Ae = j, M.length > 0) try {
				await Promise.all(M);
			} catch (e) {
				throw await j.catch(() => {}), e;
			}
		} else await j;
	})());
	for (let e of ee) W$1.push((async () => {
		try {
			await S(), await k({
				eventType: `attr_set`,
				specVersion: 8,
				correlationId: e.correlationId,
				eventData: {
					changes: e.changes,
					writer: { type: `workflow` },
					...e.allowReservedAttributes ? { allowReservedAttributes: !0 } : {}
				}
			}, { requestId: o });
		} catch (t) {
			if (F.is(t)) Xa.info(`Workflow attribute event already exists, continuing`, {
				workflowRunId: y,
				correlationId: e.correlationId,
				message: t.message
			});
			else if (sa(t)) {
				let e = new W(`setAttributes failed World validation: ${t instanceof Error ? t.message : String(t)}`);
				throw e.cause = t, e;
			} else throw t;
		}
	})());
	let je = Promise.allSettled(W$1.filter((e) => e !== pe)).then(() => Date.now());
	try {
		await ca(W$1);
	} finally {
		await x$2;
	}
	let Me = () => {
		if (ne) return ne;
		if (!s || I === void 0) return `missing_frontier`;
		if (R$1.size !== L$1.size) return `missing_response`;
		if (E !== R$1.size) return `other_suspension_writes`;
		if (yn(s.events) !== I) return `prefix_changed`;
		if (bn(s.events) !== void 0) return `prefix_gap`;
		let e = [];
		for (let t of re) {
			let n = R$1.get(t.correlationId), r = n.event;
			if (!r) return `missing_event`;
			if (n.hasMore === !0) return `incomplete_response`;
			if (r.runId !== y || r.correlationId !== t.correlationId || r.eventType !== `hook_created` && r.eventType !== `hook_conflict` || r.eventData.token !== t.token) return `event_mismatch`;
			if (r.eventType === `hook_created` && (r.eventData.metadata !== void 0 && !(r.eventData.metadata instanceof Uint8Array) || t.metadata !== void 0 && r.eventData.metadata === void 0)) return `unresolved_metadata`;
			let i = X(r.eventId);
			if (i === null) return `non_slot_event`;
			e.push({
				event: r,
				slot: i,
				cursor: n.eventCursor
			});
		}
		if (e.sort((e, t) => e.slot - t.slot), !e.every(({ slot: e }, t) => e === I + t + 1)) return `nonconsecutive_slots`;
		let t = e.at(-1);
		if (!t?.cursor) return `missing_event_cursor`;
		s.events.push(...e.map(({ event: e }) => e)), s.cursor = t.cursor;
	}, Ne = !1;
	if (N.length > 1) {
		let e = Me();
		Ne = e === void 0, a?.setAttributes({
			"workflow.concurrent_hooks.count": N.length,
			"workflow.concurrent_hooks.carried_forward": Ne,
			"workflow.concurrent_hooks.fallback_reason": e ?? `none`
		}), Xa.debug(`Reconciled concurrent hook registrations`, {
			workflowRunId: y,
			hookCount: N.length,
			carriedForward: Ne,
			...e ? { fallbackReason: e } : {}
		});
	}
	let Pe = ae.hookGroupsWindow();
	if (Pe?.endMs !== void 0) {
		let e = Math.max(Pe.startMs, await je);
		z += Math.max(0, Pe.endMs - e);
	}
	let Fe = [];
	for (let e of H) {
		let t = xe.get(e);
		t && Fe.push(t);
	}
	let J = Date.now(), Y;
	for (let e of M) {
		let t = e.resumeAt.getTime(), n = Math.max(1e3, t - J), r = Math.ceil(n / 1e3);
		(!Y || r < Y.seconds) && (Y = {
			seconds: r,
			correlationId: e.correlationId,
			resumeAtMs: t
		});
	}
	return a?.setAttributes({
		...yn$1(`workflow_suspended`),
		..._r(A.length),
		...vr(N.length),
		...yr(M.length),
		...ge.size > 0 ? br$1(ge.size) : {}
	}), {
		pendingSteps: A,
		createdStepCorrelationIds: V,
		failedStepCorrelationIds: ge,
		queuedStepCorrelationIds: Se,
		inlineSlotsHeldBack: U,
		lazyInlineSteps: Fe,
		inlineClaims: De,
		deferredBatchWork: Ae,
		waitTimeout: de.length > 0 ? void 0 : Y,
		hasHookConflict: de.length > 0,
		hookConflictCorrelationIds: de,
		hasAwaitedHookCreation: fe.length > 0,
		awaitedHookCorrelationIds: fe,
		eventLogCarriedForward: O && E === 1 || Ne,
		hasAttributeEvents: ee.length > 0,
		hasHookEvents: N.length > 0,
		hookCreationMs: z,
		serializationBlockerCount: ue.count,
		serializationBlockers: ue.sample,
		reportedEventCount: T
	};
}
function Ti(e, t, n) {
	return async (r, i) => {
		await wi({
			suspension: r,
			world: e,
			run: i,
			runReadyBarrier: t,
			terminalDrain: !0,
			inFlightStepCorrelationIds: n
		});
	};
}
function Ei(e, t) {
	let n = 0;
	for (let r of e) t.has(r) || n++;
	return n;
}
function $(e) {
	return e.cursor === null ? { type: `loadAll` } : {
		type: `loadAfter`,
		events: e.events,
		cursor: e.cursor
	};
}
function Di(e) {
	return e.flatMap(({ step: e, outcome: t }) => t.status === `fulfilled` && t.value.type === `retry` ? [{
		step: e,
		delaySeconds: t.value.timeoutSeconds
	}] : []);
}
function Oi(e) {
	let t = e.filter((e) => e.status === `rejected`);
	return t.find((e) => de.is(e.reason)) ?? t[0];
}
function ki(e) {
	if (e.status !== `fulfilled`) return !1;
	let t = e.value;
	return t.type === `completed` && !t.hasPendingOps || t.type === `failed` || t.type === `skipped`;
}
var Ai = class {
	#e = /* @__PURE__ */ new Map();
	track(e) {
		this.#e.get(e)?.();
		let { promise: t, resolve: n } = n$4();
		return this.#e.set(e, n), t;
	}
	published(e) {
		for (let t of e) this.#e.get(t)?.(), this.#e.delete(t);
	}
	releaseAll() {
		for (let e of this.#e.values()) e();
		this.#e.clear();
	}
};
async function ji(e) {
	let t = new pi(), n = new Ai();
	try {
		return await Mi(e, t, n);
	} finally {
		try {
			await t.settleAll();
		} finally {
			n.releaseAll();
		}
	}
}
async function Mi(e, t, i) {
	let { workflowCode: a, namespace: o, metadata: c, activity: l, world: u, span: f, runLogger: p, workflowName: g$1, requestId: _, nextTraceCarrier: y, replayBudget: b, prefetchedRun: x, runSpecVersion: S } = e, { resumeTracking: C } = e, { runId: w$1, stepId: E, stepName: O$2, replayDivergence: P$1, preconditionReinvocations: F$1, deploymentMismatchRetryCount: re$1, runInput: I, hookInput: L, runContext: R$2, hookResumeTiming: ie$1, waitContinuation: se } = e.message, ce = Date.now(), ue = await wi$1(u, ce), pe = ce + ue + Pt(), me = !1, B = {
		inert: 0,
		observedHook: 0,
		unknownHook: 0,
		abortSignal: 0,
		systemHook: 0,
		externalStep: 0,
		waitDue: 0
	}, V = 0, ve = /* @__PURE__ */ new Set(), ye = P$1 ? new Ri$1(P$1.count, P$1.eventIds ?? [P$1.eventId]) : Ri$1.inert(), be, H, U = await ja((e) => {
		if (e && !Gi(e) && !Mi$1(e.executionContext)) return H !== e.workflowName && (H = e.workflowName, be = ui$1(a, e.workflowName), be.catch(() => {})), be;
	}), W$2 = r$3(() => {
		let e = Bn(u, w$1);
		return e.catch(() => {}), e;
	}), G, Te = (e) => {
		if (e && !Gi(e)) return G ||= new pu(W$2.value), G;
	}, Ee = (e) => {
		e.eventType === `run_created` && (Te(e.eventData), U(e.eventData)), G?.prepareEvent(e);
	}, Oe = async (e, t) => {
		let n = Me(e, t), r = {
			...Ae(),
			resolveData: "skip-step-inputs",
			...t
		}, i = await ye.withEventCreate(n === void 0 ? r : {
			...r,
			sinceCursor: n
		}, (t) => u.events.create(w$1, e, t));
		return n !== void 0 && Ne(n, i), i;
	}, q = (e, t) => ka(`workflow.replay.load`, async (n) => {
		let r = 0;
		n?.setAttributes({
			...vn$1(w$1),
			...Ln$1(e)
		});
		try {
			let e = await t((e) => {
				r++, Ee(e);
			});
			return r = e.events?.length ?? r, e;
		} finally {
			n?.setAttributes(xn(r));
		}
	}), Ae = () => J.type === `loadAll` ? {} : wn(J.events), Me = (e, t) => {
		if (!(Ue || J.type !== `ready` || t?.sinceCursor !== void 0 || t?.preloadEvents === !0 || Fe(e.eventType))) return J.cursor ?? void 0;
	}, Ne = (e, t) => {
		J.type === `ready` && J.cursor === e && t.events !== void 0 && t.hasMore !== !0 && hn$1(J, {
			events: t.events,
			cursor: t.cursor
		});
	}, J = { type: `loadAll` }, Y, Ie, Le = -1, Re, ze, Ve = 0, He, Ue = Ot() && I !== void 0 && Bi$1(I) && c.attempt === 1 && E === void 0 && !P$1;
	f?.setAttributes(Kn(Ue));
	let We, Ge = async () => {
		if (We) try {
			await We;
		} catch {}
	}, Je = async (e) => {
		let t = Ti$1(e);
		return t ? (await Ei$1({
			world: u,
			workflowRun: Y,
			runId: w$1,
			workflowName: g$1,
			requestId: _,
			err: e,
			errorCode: t,
			logMessage: `Fatal runtime error during workflow setup`
		}), !0) : !1;
	}, Ye = /* @__PURE__ */ new Set(), Xe = (e) => {
		Ye.size > 0 && Xa.error(`Invariant violation: acking the workflow message while owned inline steps are still executing — crash recovery for these steps is broken`, {
			workflowRunId: w$1,
			ackPath: e,
			stepIds: [...Ye]
		});
	}, Ze = async (e) => {
		if (e.length === 0) return;
		let t = Y;
		Q(t, `Inline steps ran before the run was loaded`);
		let n = await y();
		await Promise.all(e.map(({ step: e, delaySeconds: i }) => Fn(u, Xt(g$1, o), {
			runId: w$1,
			stepId: e.correlationId,
			stepName: e.stepName,
			traceCarrier: n,
			requestedAt: /* @__PURE__ */ new Date(),
			runContext: kn(t)
		}, {
			delaySeconds: i,
			idempotencyKey: jn(e.correlationId, e.stepName)
		}))), i.published(e.map(({ step: e }) => e.correlationId));
	}, et = async () => ({
		runId: w$1,
		traceCarrier: await y(),
		requestedAt: /* @__PURE__ */ new Date(),
		runSpecVersion: S
	}), tt = async (e, n) => {
		let r = await t.settleAll();
		await Ze(Di(r));
		let i = e;
		for (let { outcome: e } of r) e.status === `fulfilled` && e.value.type === `throttled` && (i = Math.max(i, e.value.timeoutSeconds));
		if (Xe(`reinvoke`), !Ue) return { timeoutSeconds: i };
		await Fn(u, Xt(g$1, o), {
			...await et(),
			...n
		}, i > 0 ? { delaySeconds: i } : void 0);
	}, rt = 0, it = null, at = (e) => {
		let t = it;
		if (!t) return;
		it = null;
		let n = new Set(e.map((e) => e.eventId)), r = Ei(n, t.ids), i = Ei(t.ids, n), a = i > 0 ? `shrank` : r > 0 ? `grew` : `unchanged`;
		Xa.warn(`Restarted replay reloaded its event log after a stale-snapshot rejection`, {
			workflowRunId: w$1,
			outcome: a,
			added: r,
			dropped: i,
			eventsBefore: t.ids.size,
			eventsAfter: n.size,
			preconditionRestarts: t.restart,
			reason: t.reason,
			source: t.source,
			loopIteration: V
		});
	}, ot = (e, t, { allowDelta: n = !0 } = {}) => {
		if (rt >= si()) return !1;
		rt++, X = null;
		let r = n && rt === 1 ? Tn(t, w$1) : null, i = r !== null && J.type !== `loadAll`;
		return it = J.type === `loadAll` ? null : {
			ids: new Set(J.events.map((e) => e.eventId)),
			restart: rt,
			reason: e,
			source: i ? `inline-delta` : `full-reload`
		}, r && J.type !== `loadAll` ? (hn$1(J, r), J = {
			...J,
			type: `ready`
		}) : (J = { type: `loadAll` }, G?.resetScan()), Xa.warn(`Event creation rejected as stale; restarting replay in-process`, {
			workflowRunId: w$1,
			reason: e,
			loopIteration: V,
			preconditionRestarts: rt,
			source: i ? `inline-delta` : `full-reload`
		}), f?.setAttributes({ "workflow.precondition_restarts": rt }), !0;
	}, st = async (e, t) => {
		let n = (F$1 ?? 0) + 1, r = ci();
		return n > r ? {
			reinvoked: !1,
			error: new O(`Event creation was rejected as stale after ${r} re-invocations of ${si()} in-process replay restarts each: this run cannot observe its own event log completely enough to make progress. Last rejection (${e}): ${t instanceof Error ? t.message : String(t)}`, { cause: t })
		} : (Xa.warn(`Event creation rejected as stale after in-process restarts; re-invoking run for a fresh replay`, {
			workflowRunId: w$1,
			reason: e,
			loopIteration: V,
			preconditionReinvocations: n,
			maxReinvocations: r
		}), f?.setAttributes({ "workflow.precondition_reinvocations": n }), {
			reinvoked: !0,
			result: await tt(li(), { preconditionReinvocations: n })
		});
	}, ct = async (e, t, n) => {
		let { outcome: r, spanAttributes: i } = await Ai$1({
			world: u,
			run: e,
			workflowName: g$1,
			requestId: _,
			retryCount: re$1,
			beforeStop: n,
			isDeploymentUnavailableError: u.isDeploymentUnavailableError,
			reenqueue: async ({ deploymentId: e, specVersion: n, deploymentMismatchRetryCount: r, delaySeconds: i }) => {
				await Fn(u, Xt(g$1, o), {
					...await t(),
					deploymentMismatchRetryCount: r
				}, {
					deploymentId: e,
					specVersion: n ?? S,
					delaySeconds: i
				});
			}
		});
		return i && f?.setAttributes(i), r;
	};
	if (E && O$2) try {
		let e, t;
		if (f?.setAttributes(wi$2(R$2 ? `run_context` : `runs_get`)), R$2) t = R$2;
		else {
			let n = x ?? await u.runs.get(w$1, { resolveData: `none` });
			if (n.status !== `running`) {
				Xa.debug(`Run already finished, skipping background step`, {
					workflowRunId: w$1,
					status: n.status
				});
				return;
			}
			e = n, t = {
				deploymentId: n.deploymentId,
				specVersion: n.specVersion ?? 0,
				...n.startedAt ? { startedAt: +n.startedAt } : {},
				rootRunId: On(n.attributes, w$1)
			};
		}
		if (await ct({
			runId: w$1,
			deploymentId: t.deploymentId,
			specVersion: t.specVersion
		}, async () => ({
			...await et(),
			stepId: E,
			stepName: O$2,
			...R$2 ? { runContext: R$2 } : {},
			...ie$1 ? { hookResumeTiming: ie$1 } : {}
		})) !== `continue`) return;
		let n = t.startedAt ?? Date.now(), r = c.attempt, i = p$1(O$2)?.maxRetries ?? 3;
		c.attempt > i + 1 && (r = fi((await mn(w$1)).events, E, { type: `totalAttempts` }) + 1);
		let a = C;
		C = void 0, b.pause();
		let s;
		try {
			s = await Ci(w$1, E, () => vi({
				world: u,
				workflowRunId: w$1,
				workflowDeploymentId: t.deploymentId,
				workflowName: g$1,
				workflowStartedAt: n,
				rootRunId: t.rootRunId ?? w$1,
				requestId: _,
				stepId: E,
				stepName: O$2,
				runSpecVersion: t.specVersion,
				authoritativeAttempt: r,
				...a ? { resumeTracking: a } : {}
			}), { carryFoldedRetry: !0 });
		} finally {
			b.resume();
		}
		if (s.type === `retry` || s.type === `throttled`) return { timeoutSeconds: s.timeoutSeconds };
		if (u.capabilities?.invoke && s.type !== `gone` || s.type === `completed` && s.hasPendingOps) {
			await Fn(u, Xt(g$1, o), {
				runId: w$1,
				traceCarrier: await y(),
				requestedAt: /* @__PURE__ */ new Date(),
				runSpecVersion: S
			});
			return;
		}
		if (s.type === `completed` || s.type === `failed` || s.type === `skipped`) {
			let t = await mn(w$1);
			J = $(t);
			let r = /* @__PURE__ */ new Set(), i = /* @__PURE__ */ new Set();
			for (let e of t.events) e.eventType === `step_created` || e.eventType === `step_started` ? r.add(e.correlationId) : (e.eventType === `step_completed` || e.eventType === `step_failed`) && i.add(e.correlationId);
			let a = /* @__PURE__ */ new Set();
			for (let e of r) i.has(e) || a.add(e);
			if (a.size > 0) {
				if (Si(t.events, a, c.messageId)) Xa.debug(`Background step done; falling through to recover an inline step owned by this message`, { workflowRunId: w$1 });
				else {
					Xa.debug(`Background step done but other steps pending, returning`, { workflowRunId: w$1 });
					return;
				}
			}
			Xa.debug(`All parallel steps done, replaying inline after background step`, { workflowRunId: w$1 });
			let o = e ?? x ?? await u.runs.get(w$1, { resolveData: `none` });
			if (dt(o.status)) {
				Xa.debug(`Run already finished, skipping inline replay after background step`, {
					workflowRunId: w$1,
					status: o.status
				});
				return;
			}
			U(o);
			let s = t.events.find((e) => e.eventType === `run_created`), l;
			if (s) l = s.eventData.input;
			else {
				if (!Ft$1(o.specVersion)) throw new O(`Workflow run "${w$1}" has no "run_created" event`);
				let e = await u.runs.get(w$1, { resolveData: `all` });
				if (e.status !== `running`) return;
				l = e.input;
			}
			Y = {
				...o,
				input: l,
				status: `running`,
				output: void 0,
				error: void 0,
				completedAt: void 0
			}, Le = n;
		} else return;
	} catch (e) {
		let t = Ti$1(e);
		if (!t) throw e;
		await Ei$1({
			world: u,
			workflowRun: Y,
			runId: w$1,
			workflowName: g$1,
			requestId: _,
			err: e,
			errorCode: t,
			logMessage: `Fatal error while preparing background workflow step`
		});
		return;
	}
	if (!Y && L?.deploymentId !== void 0 && u.capabilities?.deploymentAffinity === !0) {
		let e = L.deploymentId, t;
		try {
			t = await u.getDeploymentId();
		} catch {
			t = void 0;
		}
		if (t !== void 0 && t !== e && await ct(await u.runs.get(w$1, { resolveData: `none` }), async () => ({
			...await et(),
			hookInput: L,
			...ie$1 ? { hookResumeTiming: ie$1 } : {}
		}), Ge) !== `continue`) return;
	}
	let lt = !1;
	if (!Y && L && L.resumeId !== void 0 && L.payloadDigest !== void 0) {
		let t = L, n;
		try {
			n = new Date(g(t.resumeId));
		} catch {
			n = void 0;
		}
		try {
			f?.addEvent(`workflow.hook_received.create.start`, { "workflow.hook_received.preload_events": !0 });
			let r = await q(`hook_preload`, (e) => Oe({
				eventType: `hook_received`,
				specVersion: 8,
				correlationId: t.hookId,
				eventData: {
					token: t.token,
					payload: t.payload
				}
			}, {
				requestId: _,
				occurredAt: n,
				resumeId: t.resumeId,
				resumePayloadDigest: t.payloadDigest,
				preloadEvents: !0,
				replayEventObserver: e
			}));
			if (lt = !0, r.run !== void 0 && r.run.startedAt !== void 0 && r.event !== void 0 && r.events !== void 0 && r.events.length > 0 && r.cursor != null && r.hasMore === !1 && typeof r.maxEvents == `number` && r.events.some((e) => e.eventType === `run_created`) && r.events.some((e) => e.eventType === `run_started`) && r.events.some((e) => e.eventType === `hook_received` && e.resumeId === t.resumeId) && r.run?.startedAt && r.events) {
				let t = r.events.find((e) => e.runId === w$1 && (e.eventType === `run_completed` || e.eventType === `run_failed` || e.eventType === `run_cancelled`));
				if (t) {
					f?.setAttributes({
						...yn$1(t.eventType === `run_completed` ? `completed` : t.eventType === `run_failed` ? `failed` : `cancelled`),
						...Ci$2(`hook_received_stream`)
					}), Xa.info(`Run already finished during lazy hook setup, skipping`, {
						workflowRunId: w$1,
						eventType: t.eventType
					});
					return;
				}
				if (await vi$1({
					world: u,
					message: e.message,
					metadata: c,
					run: r.run,
					singleOrchestrator: !1
				})) return;
				Y = r.run, U(Y), Ie = xi$1(r.maxEvents), ze = Date.now(), C && (C.setupSource = `hook_preload`), J = {
					type: `ready`,
					events: r.events,
					cursor: r.cursor
				}, Le = +r.run.startedAt, f?.setAttributes({
					...yn$1(r.run.status),
					...bn$1(Le),
					...Ci$2(`hook_received_stream`)
				});
			} else f?.setAttributes(Ci$2(`hook_received_fallback`));
		} catch (e) {
			if (P.is(e) || R.is(e)) {
				Xa.info(`Run already finished during lazy hook setup, skipping`, {
					workflowRunId: w$1,
					message: e.message
				});
				return;
			}
			if (await Je(e)) return;
			throw e;
		}
	}
	if (!Y) {
		let t = {
			eventType: `run_started`,
			specVersion: I?.specVersion ?? 8,
			...I ? { eventData: {
				input: I.input,
				deploymentId: I.deploymentId,
				workflowName: I.workflowName,
				executionContext: I.executionContext,
				attributes: I.attributes,
				allowReservedAttributes: I.allowReservedAttributes,
				dynamicWorkflowCode: I.dynamicWorkflowCode,
				dynamicWorkflowCodeRef: I.dynamicWorkflowCodeRef,
				encryptionPublicKey: I.encryptionPublicKey,
				startHook: I.startHook
			} } : {}
		};
		if (Ue && I) {
			f?.addEvent(`workflow.run_started.create.start`, { "workflow.run_started.skip_preload": !0 });
			let e = Oe(t, {
				requestId: _,
				skipPreload: !0
			});
			We = e;
			try {
				U(I), Te(I);
			} catch (e) {
				if (await Ge(), !await Je(e)) throw e;
				return;
			}
			e.then((e) => {
				let t = xi$1(e.maxEvents);
				t !== void 0 && (Ie = t);
			}).catch(() => {}), J = {
				type: `ready`,
				events: [],
				cursor: null
			};
			let n = /* @__PURE__ */ new Date();
			Y = {
				runId: w$1,
				status: `running`,
				deploymentId: I.deploymentId,
				workflowName: I.workflowName,
				specVersion: I.specVersion,
				executionContext: I.executionContext,
				input: I.input,
				...I.dynamicWorkflowCode ? { dynamicWorkflowCode: I.dynamicWorkflowCode } : {},
				attributes: I.attributes ?? {},
				startedAt: n,
				createdAt: n,
				updatedAt: n
			}, Le = +n, ze = +n, f?.setAttributes({
				...yn$1(`running`),
				...bn$1(Le)
			});
		} else try {
			f?.addEvent(`workflow.run_started.create.start`, { "workflow.run_started.skip_preload": !1 });
			let n = q(`run_started`, (e) => Oe(t, {
				requestId: _,
				replayEventObserver: e
			}));
			try {
				U(I), Te(I);
			} catch (e) {
				try {
					await n;
				} catch {}
				throw e;
			}
			let r = await n;
			if (Hi(I, r.run, f), await vi$1({
				world: u,
				message: e.message,
				metadata: c,
				run: r.run,
				singleOrchestrator: !1
			})) return;
			if (Y = r.run, Ie = xi$1(r.maxEvents), ze = Date.now(), C && (C.setupSource = `run_started`), r.events?.length) {
				let e = {
					events: [...r.events],
					cursor: r.cursor ?? null
				};
				J = r.hasMore ? $(e) : {
					...e,
					type: `ready`
				};
			}
			if (Le = +r.run.startedAt, f?.setAttributes({
				...yn$1(r.run.status),
				...bn$1(Le)
			}), r.run.status !== `running`) {
				Xa.info(`Workflow already completed or failed, skipping`, {
					workflowRunId: w$1,
					status: r.run.status
				});
				return;
			}
			U(Y);
		} catch (e) {
			if (Vi(e, I, w$1, f)) return;
			if (F.is(e) || R.is(e)) {
				Xa.info(`Run already finished during setup, skipping`, {
					workflowRunId: w$1,
					message: e.message
				});
				return;
			}
			if (!await Je(e)) throw e;
			return;
		}
	}
	if (Q(Y, `Workflow run must be loaded before replay`), C && C.setupSource === void 0 && (C.setupSource = `event_load`), await ct(Y, async () => ({
		...await et(),
		...L ? { hookInput: L } : {},
		...ie$1 ? { hookResumeTiming: ie$1 } : {}
	}), Ge) !== `continue`) return;
	if (L && !lt && !(L.resumeId !== void 0 && J.type !== `loadAll` && J.events.some((e) => e.eventType === `hook_received` && e.resumeId === L.resumeId))) {
		let e;
		try {
			e = L.resumeId === void 0 ? void 0 : new Date(g(L.resumeId));
		} catch {
			e = void 0;
		}
		let t;
		try {
			let n = await u.events.create(w$1, {
				eventType: `hook_received`,
				specVersion: 8,
				correlationId: L.hookId,
				eventData: {
					token: L.token,
					payload: L.payload
				}
			}, {
				requestId: _,
				occurredAt: e,
				resumeId: L.resumeId,
				resumePayloadDigest: L.payloadDigest
			});
			f?.setAttributes(Si$1(!0));
			let r = n.event;
			t = r ? {
				...r,
				eventData: {
					token: L.token,
					payload: L.payload
				}
			} : void 0;
		} catch (e) {
			if (P.is(e) || R.is(e)) return;
			throw e;
		}
		J.type !== `loadAll` && t ? (un(J.events, t), Ee(t)) : J = { type: `loadAll` };
	}
	let ft;
	try {
		ft = await Di$1(a, Y, () => W$2.value, u, Ge);
	} catch (e) {
		if (await Ge(), !await Je(e)) throw e;
		return;
	}
	let pt = ft.code, mt = ft.dynamicWorkflow;
	mt && (f?.setAttributes({
		...Cn$1(!0),
		...Nn(mt.sourceHash)
	}), p.info(`Executing stored dynamic workflow code`, { sourceHash: mt.sourceHash }));
	let ht = mt && !Gi(Y) ? di$1(pt, Y.workflowName) : void 0, X = null, _t = /* @__PURE__ */ new Set(), vt = /* @__PURE__ */ new Set(), bt$1 = async (e, t) => {
		let n = [], r = !1, i;
		for (let a = 0; a < e.length; a++) {
			let o = t[a], s = e[a];
			o.type === `retry` ? n.push({
				step: s,
				delaySeconds: o.timeoutSeconds
			}) : o.type === `throttled` ? i = Math.max(i ?? 0, o.timeoutSeconds) : o.type === `completed` && o.hasPendingOps && (r = !0);
		}
		return i === void 0 ? (await Ze(n), r ? (Xa.debug(`Breaking loop: inline step has pending ops`, {
			workflowRunId: w$1,
			loopIteration: V
		}), await Fn(u, Xt(g$1, o), {
			runId: w$1,
			traceCarrier: await y(),
			requestedAt: /* @__PURE__ */ new Date(),
			runSpecVersion: S
		}), {
			done: !0,
			value: void 0
		}) : n.length > 0 ? {
			done: !0,
			value: void 0
		} : { done: !1 }) : {
			done: !0,
			value: await tt(i)
		};
	}, xt$1 = async () => {
		b.pause();
		let e;
		try {
			e = await t.settleAll();
		} finally {
			b.resume();
		}
		let n = Oi(e.map(({ outcome: e }) => e));
		if (n) {
			if (!de.is(n.reason)) throw n.reason;
			if (await Ze(Di(e)), ot(`inline-claim`, n.reason, { allowDelta: !1 })) return { done: !1 };
			let t = await st(`inline-claim`, n.reason);
			if (t.reinvoked) return {
				done: !0,
				value: t.result
			};
			throw t.error;
		}
		let r = await bt$1(e.map(({ step: e }) => e), e.map(({ outcome: e }) => e.value));
		return !r.done && J.type === `ready` && (J = $(J)), r;
	}, Ct = async (e) => {
		let n = t.running;
		if (t.size === 0) return;
		n > 0 && f?.setAttributes(wr(n));
		let r = (await t.settleAll()).filter(({ outcome: e }) => e.status === `fulfilled` && (e.value.type === `retry` || e.value.type === `throttled`));
		r.length !== 0 && (f?.setAttributes(Tr$1(r.length)), Xa.info(`Inline step settled after ${e}; its remaining attempts will not run`, {
			workflowRunId: w$1,
			stepIds: r.map(({ step: e }) => e.correlationId),
			outcomes: r.map(({ outcome: e }) => e.status === `fulfilled` ? e.value.type : `rejected`)
		}));
	}, wt = 0, Tt = 0;
	for (;;) {
		let e = l?.revision ?? 0;
		if (V++, t.size > 0 && (b.isExhausted() || Date.now() - ce >= ue)) {
			Xa.info(`Handing off the run: waiting for every inline step still running`, {
				workflowRunId: w$1,
				loopIteration: V,
				running: t.running,
				reason: b.isExhausted() ? `replay-budget` : `inline-window`
			});
			let e = await xt$1();
			if (e.done) return e.value;
		}
		if (b.isExhausted()) {
			await ln({
				runId: w$1,
				workflowName: g$1,
				requestId: _,
				attempt: c.attempt,
				limitMs: b.configuredLimitMs,
				slotSnapshot: Ae(),
				runSpecVersion: Y?.specVersion
			});
			return;
		}
		if (Date.now() - ce >= ue) {
			Xa.info(`V2 timeout reached, re-scheduling workflow`, {
				workflowRunId: w$1,
				loopIteration: V,
				elapsedMs: Date.now() - ce
			}), await Fn(u, Xt(g$1, o), {
				runId: w$1,
				traceCarrier: await y(),
				requestedAt: /* @__PURE__ */ new Date(),
				runSpecVersion: S
			});
			return;
		}
		let a = 0, s = !1;
		try {
			if (Gi(Y)) {
				Xa.debug(`Using QuickJS VM engine`, {
					workflowRunId: w$1,
					loopIteration: V
				}), await Ge(), J.type === `loadAfter` && (hn$1(J, await mn(w$1, J.cursor)), J = {
					...J,
					type: `ready`
				});
				let { runWorkflowWithQuickJS: e } = await import("./_18.mjs"), t = await e({
					workflowCode: pt,
					workflowName: g$1,
					workflowRun: Y,
					preloadedEvents: J.type === `ready` ? J.events : void 0,
					preloadedEventsComplete: J.type === `ready`,
					preloadedCursor: J.type === `ready` ? J.cursor : void 0,
					runInput: I,
					parentSpan: f,
					maxEventsLimit: Ie,
					namespace: o,
					nextTraceCarrier: y,
					waitContinuation: se,
					deliveryAttempt: c.attempt,
					ownerMessageId: c.messageId,
					requestId: _
				});
				return t?.timeoutSeconds === void 0 ? void 0 : await tt(t.timeoutSeconds);
			}
			if (J.type !== `ready`) {
				me = !1;
				let e = await mn(w$1, J.type === `loadAfter` ? J.cursor : void 0);
				J.type === `loadAfter` ? (hn$1(J, e), J = {
					...J,
					type: `ready`
				}) : J = {
					...e,
					type: `ready`
				};
			}
			if (Q(J.type === `ready`), at(J.events), Ci$1(J.events, w$1)) return;
			let e = Date.now(), r = new Set(J.events.filter((e) => e.eventType === `wait_completed`).map((e) => e.correlationId)), i = J.events.filter((t) => t.eventType === `wait_created` && t.correlationId !== void 0 && !r.has(t.correlationId) && e >= t.eventData.resumeAt.getTime()).map((e) => ({
				eventType: `wait_completed`,
				specVersion: 8,
				correlationId: e.correlationId,
				eventData: { resumeAt: e.eventData.resumeAt }
			}));
			for (let e of i) try {
				let t = await Oe(e, { requestId: _ });
				vn(J.events, t);
			} catch (t) {
				if (F.is(t)) {
					Xa.info(`Wait already completed, skipping`, {
						workflowRunId: w$1,
						correlationId: e.correlationId
					});
					continue;
				}
				throw t;
			}
			Q(J.type === `ready`);
			let l = new Set(J.events.filter((e) => e.eventType === `wait_completed`).map((e) => e.correlationId)), d = i.filter((e) => !l.has(e.correlationId));
			if (d.length > 0) {
				if (me = !1, J.cursor) {
					let e = await mn(w$1, J.cursor), t = new Set(e.events.filter((e) => e.eventType === `wait_completed`).map((e) => e.correlationId));
					d.every((e) => t.has(e.correlationId)) ? hn$1(J, e) : J = {
						...await mn(w$1),
						type: `ready`
					};
				} else J = {
					...await mn(w$1),
					type: `ready`
				};
			}
			let p = await Cn(w$1, {
				events: J.events,
				cursor: J.cursor
			});
			if (J = {
				...p.log,
				type: `ready`
			}, p.gap !== void 0) throw new ne(`Event log for run ${w$1} has a hole at slot ${p.gap.firstMissingSlot}: ${p.gap.missingCount} of the ${p.gap.maxSlot} slots up to the log's maximum hold no event.`);
			if (Ci$1(J.events, w$1)) return;
			if (Ie !== void 0) {
				let e = J.events.reduce((e, t) => w(t) ? e : e + 1, 0);
				if (e >= Ie) throw new ie(e, Ie);
				Pi$1({
					runId: w$1,
					workflowName: g$1,
					eventCount: e,
					limit: Ie,
					isQuickJS: !1
				});
			}
			Re ??= J.events.every((e) => e.eventType === `run_created` || e.eventType === `run_started` || e.eventType === `attr_set` || w(e)), Xa.debug(`Starting workflow execution`, {
				workflowRunId: w$1,
				loopIteration: V,
				eventCount: J.events.length,
				executionMode: X ? `retained` : `replay`
			}), a = Date.now(), C && (C.replayStartedAtMs ??= a);
			let m = Te(Y);
			Q(m, `Node workflow replay requires payload preparation`);
			let h = m.prewarm(Y, J.events), b = X ? await pi$1(X, J.events) : { type: `replay` };
			if (s = X !== null && b.type !== `replay`, b.type === `replay`) {
				X = null;
				let e = U(Y);
				Q(e || ht, `Node workflow replay requires compiled scripts`), b = await fi$1({
					workflowCode: pt,
					workflowRun: Y,
					events: J.events,
					encryptionKey: await W$2.value,
					replayPayloadCache: m,
					...e ?? ht ? { compiledWorkflowScripts: await (e ?? ht) } : {},
					drainPendingQueue: Ti(u, We, t.ids),
					worldCapabilities: u.capabilities,
					startHook: hu({
						events: J.events,
						workflowRun: Y,
						runInput: I
					})
				});
			}
			if (await h, b.type === `suspended`) throw X = b.session, b.suspension;
			let x = b.output;
			Xa.debug(`Workflow execution completed`, {
				workflowRunId: w$1,
				loopIteration: V,
				replayMs: Date.now() - a,
				executionMode: X ? `retained` : `replay`
			}), ye.activate();
			try {
				await Ge(), await Oe({
					eventType: `run_completed`,
					specVersion: 8,
					eventData: { output: x }
				}, { requestId: _ });
			} catch (e) {
				if (F.is(e) || R.is(e)) {
					Xa.info(`Tried completing workflow run, but run has already finished.`, {
						workflowRunId: w$1,
						message: e.message
					});
					return;
				}
				throw e;
			}
			await on$1(u, Y ?? w$1, g$1), f?.setAttributes({ ...yn$1(`completed`) }), await Ct(`run_completed`);
			return;
		} catch (n) {
			if (i$3.is(n)) {
				ye.activate();
				let d = Date.now(), p = d - a;
				C && n.stepCount > 0 && (C.nextStepEncounteredAtMs ??= d), Xa.debug(`Workflow suspended`, {
					workflowRunId: w$1,
					loopIteration: V,
					replayMs: p,
					steps: n.stepCount,
					hooks: n.hookCount,
					waits: n.waitCount
				});
				let v = eu(n.stepCount, n.hookCount, n.waitCount);
				v && Xa.debug(v);
				let x = Date.now();
				Q(J.type === `ready`, `Workflow suspended before its event log was loaded`);
				let T;
				try {
					T = await wi({
						suspension: n,
						world: u,
						run: Y,
						span: f,
						requestId: _,
						eventLog: J,
						runReadyBarrier: We,
						replayRecoveryReporter: ye,
						forceClaimVictimWakes: ve,
						stepDispatch: {
							queueName: Xt(g$1, o),
							getTraceCarrier: y
						},
						ownerMessageId: c.messageId,
						allowDeferredBatchWork: !0,
						inFlightStepCorrelationIds: t.ids
					}), T.inlineSlotsHeldBack > 0 && (Tt += T.inlineSlotsHeldBack, f?.setAttributes(Er(Tt)));
				} catch (e) {
					if (de.is(e)) {
						if (ot(`suspension-create`, e)) continue;
						let t = await st(`suspension-create`, e);
						if (t.reinvoked) return t.result;
						throw t.error;
					}
					if (!W.is(e)) throw e;
					let t = St(e);
					Xa.error(`Non-retryable error while committing workflow suspension; failing run`, {
						workflowRunId: w$1,
						errorCode: t,
						errorName: e.name,
						errorMessage: e.message
					});
					let n, r;
					try {
						await Ge(), n = await W$2.value, r = await Pd(e, w$1, n, globalThis, (Y?.specVersion ?? 0) >= 5), await Oe({
							eventType: `run_failed`,
							specVersion: 8,
							eventData: {
								error: r,
								errorCode: t
							}
						}, { requestId: _ });
					} catch (e) {
						if (F.is(e) || R.is(e)) {
							Xa.info(`Tried failing workflow run, but run has already finished.`, {
								workflowRunId: w$1,
								message: e.message
							});
							return;
						}
						throw e;
					}
					await sn(u, Y ?? w$1, g$1, r, n, t), f?.setAttributes({
						...yn$1(`failed`),
						...gr$1(t),
						...mr(e.name),
						...hr(e.message),
						...Ji(e.name)
					}), await Ct(`run_failed`);
					return;
				}
				let E = r$3(() => (Q(J.type === `ready`), mi(J.events))), O = X ? yi$1({
					suspension: n,
					serializationBlockerCount: T.serializationBlockerCount,
					hookContinuation: T.hasAwaitedHookCreation || T.hasHookConflict,
					invocationContinuation: l !== void 0
				}) : void 0;
				O?.retain === !1 && (X = null), T.hasAttributeEvents && He === void 0 && (He = Ve), Ve += T.hookCreationMs, Xa.debug(`Suspension handled`, {
					workflowRunId: w$1,
					suspensionMs: Date.now() - x,
					pendingSteps: T.pendingSteps.length,
					timeoutSeconds: T.waitTimeout?.seconds,
					hasHookConflict: T.hasHookConflict,
					hasAwaitedHookCreation: T.hasAwaitedHookCreation,
					hasAttributeEvents: T.hasAttributeEvents,
					...O ? { workflowVmRetention: O.retain ? `retained` : `replay` } : {},
					...O?.retain === !1 ? { workflowVmRetentionReason: O.reason } : {},
					...T.serializationBlockerCount > 0 ? bi$1(T.serializationBlockers, T.serializationBlockerCount) : {}
				});
				let k = (e, t, n) => {
					let r = !X && n?.allowColdReplay === !0;
					if (!X && !r) return !1;
					let i = e.filter((e) => !_t.has(e));
					if (i.length === 0) return !1;
					for (let e of i) _t.add(e);
					let a = !r && T.eventLogCarriedForward && !E.value.openWait;
					return a || (Q(J.type === `ready`), J = $(J)), Xa.debug(`Continuing over a hook write in-process`, {
						workflowRunId: w$1,
						loopIteration: V,
						settles: t,
						hookIds: i,
						carriedForward: T.eventLogCarriedForward,
						readBeforeResume: !a,
						coldReplay: r
					}), f?.setAttributes({ "workflow.hook_write_continuations": _t.size }), !0;
				};
				if (T.hasHookConflict) {
					if (await T.deferredBatchWork, k(T.hookConflictCorrelationIds, `hook_conflict`)) continue;
					if ([...T.inlineClaims.values()].some((e) => e.owned)) {
						J = $(J);
						continue;
					}
					return await tt(0);
				}
				if (T.hasAttributeEvents) {
					J = $(J);
					continue;
				}
				if (T.failedStepCorrelationIds.size > 0) {
					await T.deferredBatchWork, X = null, J = $(J);
					continue;
				}
				let j = T.pendingSteps;
				if (me && T.waitTimeout !== void 0 && j.length === 0 && !T.hasAwaitedHookCreation && E.value.openWait) {
					Xa.debug(`Re-reading the event log before parking on a wait over an inline delta`, {
						workflowRunId: w$1,
						loopIteration: V,
						waitCorrelationId: T.waitTimeout.correlationId
					}), f?.setAttributes({ "workflow.wait_park_reread": !0 }), J = $(J);
					continue;
				}
				let M = T.lazyInlineSteps, ee = new Set(M.map((e) => e.correlationId)), P = await y(), te = [], ne = Date.now(), F$2 = [], re = 0, I = 0;
				for (let e of T.queuedStepCorrelationIds) vt.add(e);
				let L = C !== void 0 && M.length === 0 && !j.some((e) => !ee.has(e.correlationId) && yi(e) && e.ownerMessageId === c.messageId);
				for (let e of j) {
					if (ee.has(e.correlationId) || T.queuedStepCorrelationIds.has(e.correlationId)) continue;
					let t = yi(e);
					if (t && e.ownerMessageId === c.messageId) {
						F$2.push(e);
						continue;
					}
					let n = t ? bi(e, ne) : 0;
					if (n > 0) {
						re++, Xa.debug(`Pending step is inline-owned by a live invocation; ensuring delayed backstop wake instead of immediate requeue`, {
							workflowRunId: w$1,
							stepId: e.correlationId,
							ownerMessageId: e.ownerMessageId,
							backstopDelaySeconds: n
						}), te.push(Fn(u, Xt(g$1, o), {
							runId: w$1,
							traceCarrier: P,
							requestedAt: /* @__PURE__ */ new Date(),
							runSpecVersion: S
						}, {
							delaySeconds: n,
							idempotencyKey: xi(e)
						}));
						continue;
					}
					if (vt.has(e.correlationId) && e.sawRetrying !== !0) {
						I++;
						continue;
					}
					vt.add(e.correlationId);
					let i = L ? dn(C) : void 0;
					i && (L = !1, C = void 0), te.push(Fn(u, Xt(g$1, o), {
						runId: w$1,
						stepId: e.correlationId,
						stepName: e.stepName,
						traceCarrier: P,
						requestedAt: /* @__PURE__ */ new Date(),
						runContext: kn(Y),
						...i ? { hookResumeTiming: i } : {}
					}, { idempotencyKey: jn(e.correlationId, e.stepName) }));
				}
				if (T.waitTimeout) {
					let e = se?.correlationId === T.waitTimeout.correlationId ? se.attempt + 1 : 0;
					te.push(Fn(u, Xt(g$1, o), {
						runId: w$1,
						traceCarrier: P,
						requestedAt: /* @__PURE__ */ new Date(),
						runSpecVersion: S,
						waitContinuation: {
							correlationId: T.waitTimeout.correlationId,
							attempt: e
						}
					}, Xi(T.waitTimeout.seconds, T.waitTimeout.correlationId, Date.now(), e)));
				}
				let R$3 = Promise.all(te);
				R$3.catch(() => {});
				let ie = [...M.map((e) => {
					let t = T.inlineClaims.get(e.correlationId);
					return t ? {
						correlationId: e.correlationId,
						stepName: e.stepName,
						preclaimedStart: t
					} : {
						correlationId: e.correlationId,
						stepName: e.stepName,
						lazyStepInput: e.dehydratedInput
					};
				}), ...F$2.map((e) => ({
					correlationId: e.correlationId,
					stepName: e.stepName
				}))];
				if ((re > 0 || F$2.length > 0 || I > 0) && f?.setAttributes({
					...F$2.length > 0 ? xr$1(F$2.length) : {},
					...re > 0 ? Sr(re) : {},
					...I > 0 ? Dr(I) : {}
				}), I > 0 && Xa.debug(`Skipped re-publishing step messages this invocation already published on an earlier replay pass`, {
					workflowRunId: w$1,
					loopIteration: V,
					republishesSkipped: I
				}), F$2.length > 0 && Xa.warn(`Re-executing inline steps owned by this queue message — a previous delivery crashed mid-body and this redelivery is recovering them`, {
					workflowRunId: w$1,
					stepIds: F$2.map((e) => e.correlationId)
				}), T.hasAwaitedHookCreation) {
					if (await Promise.all([R$3, T.deferredBatchWork]), k(T.awaitedHookCorrelationIds, `hook_created`, { allowColdReplay: M.length > 0 })) continue;
					if (ie.length === 0 && t.size === 0) return await tt(0);
				}
				if (ie.length === 0 && t.size === 0) {
					if (await Promise.all([R$3, T.deferredBatchWork]), l && Date.now() - ce < ue && await l.waitForActivity(e)) {
						J = $(J);
						continue;
					}
					return;
				}
				let ae = E.value, de$1 = gi(ae, pe) || T.waitTimeout !== void 0 && !(T.waitTimeout.resumeAtMs > pe), fe = t.size === 0 && typeof J.cursor == `string` && n.stepCount === 1 && j.length === 1 && M.length === 1 && F$2.length === 0 && !de$1;
				fe && (ae.openWait || T.waitTimeout !== void 0) && f?.setAttributes({ "workflow.inline_delta_over_pending_wait": !0 });
				let z = M.length > 0 ? Ii$1({
					items: n.items,
					observedHookIds: n.observedHookIds,
					selfExecutedStepIds: /* @__PURE__ */ new Set([
						...t.ids,
						...ee,
						...F$2.map((e) => e.correlationId)
					]),
					waitDue: de$1
				}) : void 0;
				z && (z.inert ? B.inert++ : (z.observedHookCount > 0 && B.observedHook++, z.unknownHookCount > 0 && B.unknownHook++, z.abortSignalHookCount > 0 && B.abortSignal++, z.systemHookCount > 0 && B.systemHook++, z.externalStepCount > 0 && B.externalStep++, z.waitDue && B.waitDue++), f?.setAttributes({
					"workflow.out_of_band.inert_boundaries": B.inert,
					"workflow.out_of_band.observed_hook_boundaries": B.observedHook,
					"workflow.out_of_band.unknown_hook_boundaries": B.unknownHook,
					"workflow.out_of_band.abort_signal_boundaries": B.abortSignal,
					"workflow.out_of_band.system_hook_boundaries": B.systemHook,
					"workflow.out_of_band.external_step_boundaries": B.externalStep,
					"workflow.out_of_band.wait_due_boundaries": B.waitDue
				}));
				let he = ae.openHook || n.hookCount > 0 || T.hasHookEvents, ge = Ue && !T.hasAttributeEvents && !T.waitTimeout && !T.hasHookEvents && !T.hasAwaitedHookCreation && !ae.openHook && !ae.openWait, _e = Gi$1({
					events: J.events,
					invocationStartedClean: Re === !0,
					runCreatedAtMs: Tr(w$1) ?? (Ue ? void 0 : +Y.createdAt),
					runStartedReceivedAtMs: ze,
					replayMs: p,
					preStepBlockingMs: Ve,
					preStepBlockingBeforeAttrMs: He,
					suspensionHasWaits: n.waitCount > 0 || T.waitTimeout !== void 0,
					suspensionCreatedHooks: n.hookCount > 0 || T.hasHookEvents,
					turbo: Ue,
					retained: s
				}), be = C;
				C = void 0, b.pause();
				let H = [], U = [], Se = [], Ce = ie.map((e, n) => {
					let r, a = new Promise((e) => {
						r = e;
					}), o = () => (Q(J.type === `ready`), vi({
						world: u,
						workflowRunId: w$1,
						workflowDeploymentId: Y.deploymentId,
						workflowName: g$1,
						workflowStartedAt: Le,
						requestId: _,
						rootRunId: On(Y.attributes, w$1),
						stepId: e.correlationId,
						stepName: e.stepName,
						runSpecVersion: Y.specVersion,
						authoritativeAttempt: e.lazyStepInput !== void 0 || e.preclaimedStart !== void 0 ? 1 : fi(J.events, e.correlationId, {
							type: `ownedBy`,
							messageId: c.messageId
						}) + 1,
						stateContext: G?.stateContext,
						lazyStepInput: e.lazyStepInput,
						preclaimedStart: e.preclaimedStart,
						ownerMessageId: c.messageId,
						forceOptimisticStart: ge,
						suppressOptimisticStart: he,
						runReadyBarrier: We,
						...n === 0 && (e.lazyStepInput !== void 0 || e.preclaimedStart !== void 0) && _e ? { latencyTracking: _e } : {},
						...be ? { resumeTracking: be } : {},
						...fe && J.cursor ? { inlineDeltaSinceCursor: J.cursor } : {},
						replayRecoveryReporter: ye,
						onStartSettled: r
					}));
					Ye.add(e.correlationId);
					let s = e.lazyStepInput !== void 0 || e.preclaimedStart !== void 0, l = Ci(w$1, e.correlationId, o, {
						logLevel: s ? `debug` : `warn`,
						retryPublishedUnderDispatchKeyAfter: i.track(e.correlationId)
					}).finally(() => Ye.delete(e.correlationId));
					return t.track({
						correlationId: e.correlationId,
						stepName: e.stepName
					}, l, a), l;
				});
				for (let e of Ce) e.catch(() => {});
				try {
					try {
						await Promise.all([R$3, T.deferredBatchWork]);
					} catch (e) {
						throw Se = await t.settleAll(), e;
					}
					let e = await t.settle(ki);
					if (e.early) {
						Xa.debug(`Inline step settled; replaying while sibling inline steps run`, {
							workflowRunId: w$1,
							loopIteration: V,
							settled: e.settled.length,
							running: t.size
						}), f?.setAttributes(Cr(++wt)), J = $(J);
						continue;
					}
					Se = e.settled, H = e.settled.map((e) => e.step);
					let n = Oi(e.settled.map((e) => e.outcome));
					if (n) throw n.reason;
					for (let { outcome: t } of e.settled) U.push(t.value);
				} catch (e) {
					if (de.is(e)) {
						let t = Se.map((e) => e.outcome);
						if (await Ze(Di(Se)), ot(`inline-claim`, e, { allowDelta: !t.some((e) => e.status === `fulfilled` && (e.value.type === `completed` || e.value.type === `failed` || e.value.type === `retry`)) })) continue;
						let n = await st(`inline-claim`, e);
						if (n.reinvoked) return n.result;
						throw n.error;
					}
					throw e;
				} finally {
					b.resume();
				}
				let Te = await bt$1(H, U);
				if (Te.done) return Te.value;
				if (H.length === 1) {
					let e = U[0];
					if (e.type === `completed` && e.inlineDelta) {
						hn$1(J, e.inlineDelta), me = !e.inlineDelta.hasMore, J = e.inlineDelta.hasMore ? $(J) : {
							...J,
							type: `ready`
						};
						continue;
					}
				}
				J = $(J);
			} else {
				let e = n;
				if (de.is(n)) {
					if (ot(`replay-write`, n)) continue;
					let t = await st(`replay-write`, n);
					if (t.reinvoked) return t.result;
					e = t.error;
				}
				if (xt(n)) throw p.warn(`Transient world error during replay; redelivering via queue instead of failing the run`, {
					errorName: n instanceof Error ? n.name : `UnknownError`,
					errorMessage: n instanceof Error ? n.message : String(n),
					deliveryAttempt: c.attempt
				}), n;
				let t, r = {};
				if (re.is(n)) {
					let i = (P$1?.count ?? 0) + 1, a = jt(), l = [...P$1?.eventIds ?? (P$1 ? [P$1.eventId] : []), n.eventId].slice(-(a + 1));
					if (r = {
						errorCode: p$2.REPLAY_DIVERGENCE,
						divergenceEventId: n.eventId,
						priorDivergenceEventId: P$1?.eventId,
						divergenceEventIds: l,
						divergenceCount: i,
						deliveryAttempt: c.attempt,
						maxRecoveryReplays: a,
						loopIteration: V,
						servedByRetainedSession: s,
						eventLogState: J.type,
						eventLogLength: J.type === `loadAll` ? void 0 : J.events.length,
						eventLogLastEventId: J.type === `loadAll` ? void 0 : J.events.at(-1)?.eventId,
						cursor: J.type === `ready` ? J.cursor ?? void 0 : J.type === `loadAfter` ? J.cursor : void 0,
						hasHookInput: L !== void 0,
						hasWaitContinuation: se !== void 0,
						isRecoveryReplay: P$1 !== void 0,
						setupSource: C?.setupSource
					}, i <= a) {
						p.warn(`Workflow replay diverged; queueing a recovery replay before declaring the event log corrupted`, {
							...r,
							errorMessage: n.message
						}), await Fn(u, Xt(g$1, o), {
							runId: w$1,
							traceCarrier: await y(),
							requestedAt: /* @__PURE__ */ new Date(),
							runSpecVersion: S,
							replayDivergence: {
								eventId: n.eventId,
								count: i,
								eventIds: l
							}
						});
						return;
					}
					t = {
						count: i,
						eventIds: l
					}, e = new ne(`Workflow replay diverged ${i} times after ${a} recovery replays; latest divergent event was ${n.eventId}; divergent event ids: ${l.join(`, `)}. Last divergence: ${n.message}`, { cause: n });
				} else a > 0 && ye.activate();
				let i = await Zt(e), l = `unwrapped` in i ? i.unwrapped : e;
				l instanceof Error && f?.recordException?.(l);
				let d = i.name || jt$1(l), h = i.message, v = i.stack || Nt(l);
				if (v) {
					let e = _e$1(g$1)?.moduleSpecifier || g$1;
					v = gr(v, e, pt);
				}
				let b = St(l);
				Xa.error(`Error while running workflow`, {
					...r,
					workflowRunId: w$1,
					errorCode: b,
					errorName: d,
					errorMessage: h,
					errorStack: v,
					errorCause: Ft(l) || void 0
				}), types.isNativeError(l) && v && mn$1(l, v);
				let x, T;
				try {
					await Ge(), x = await W$2.value;
					let e = x;
					T = await Jt(l, {
						...Wt$1(l),
						stack: v
					}, (t) => Pd(t, w$1, e, globalThis, (Y?.specVersion ?? 0) >= 5), (e) => Xa.warn(`Run error could not be serialized, recording it as plain errors`, {
						workflowRunId: w$1,
						message: Mt(e)
					})), await Oe({
						eventType: `run_failed`,
						specVersion: 8,
						eventData: {
							error: T,
							errorCode: b
						}
					}, {
						requestId: _,
						...t === void 0 ? {} : {
							replayDivergenceCount: t.count,
							...Li$1(t.eventIds)
						}
					});
				} catch (e) {
					if (F.is(e) || R.is(e)) {
						Xa.info(`Tried failing workflow run, but run has already finished.`, {
							workflowRunId: w$1,
							message: e.message
						});
						return;
					}
					if (bt(e)) {
						Xa.error(`Fatal world contract error while recording workflow failure`, {
							workflowRunId: w$1,
							errorCode: p$2.WORLD_CONTRACT_ERROR,
							error: e instanceof Error ? e.message : String(e)
						});
						return;
					}
					throw e;
				}
				await sn(u, Y ?? w$1, g$1, T, x, b), f?.setAttributes({
					...yn$1(`failed`),
					...gr$1(b),
					...mr(d),
					...hr(h),
					...Ji(d)
				}), await Ct(`run_failed`);
				return;
			}
		}
	}
}
const Ni = {
	countsTowardMaxDeliveries: () => !0,
	async writeMaxDeliveriesFailure(e, t, n, r) {
		return { run: (await e.events.create(t, {
			eventType: `run_failed`,
			specVersion: 8,
			eventData: n
		}, { requestId: r }))?.run };
	},
	runDelivery: ji
};
e(`@workflow/core//quickjsPrecompiledModules`, 1, () => ({ modules: void 0 }));
let Ii;
async function Li(e) {
	return e < 9 ? Ni : (Ii ??= import("./_20.mjs").then((e) => e.spec9Orchestrator, (e) => {
		throw Ii = void 0, e;
	}), Ii);
}
function Ri({ world: e, runInput: t, runId: n, runLogger: r }) {
	let i = t?.environment;
	if (!i) return !1;
	let a = e.getEnvironment?.();
	return !a || a === i ? !1 : (r.error(`Refusing to run this workflow: it was created in the "${i}" environment but this deployment runs in "${a}". Executing it here would create a second copy of the same run id in both environments — one pending forever, one running — so the queue message is being discarded without executing and without retrying. The client that called start() wrote the run to its own environment but addressed the queue message to a deployment in another one. Check that the environment that client authenticates as (WORKFLOW_VERCEL_ENV for CLI and CI clients, or the OIDC token's environment inside a deployment) matches the environment of the deployment it targets. The run it created is still pending in "${i}" and will not run.`, {
		workflowRunId: n,
		creatorEnvironment: i,
		currentEnvironment: a,
		pinnedDeploymentId: t?.deploymentId
	}), !0);
}
async function zi({ world: e, runInput: t, runId: n, runLogger: r }) {
	let i = t?.deploymentId;
	if (!i) return;
	let a;
	try {
		a = await e.getDeploymentId();
	} catch {
		return;
	}
	a && a !== i && r.error(`Queue message was delivered to a deployment it was not pinned to. The run was created targeting a different deployment, so this invocation may be replaying against code the run was not started on. Continuing — this is expected if the Workflow SDK version changed mid-run in local development, where the deployment id is derived from that version.`, {
		workflowRunId: n,
		pinnedDeploymentId: i,
		currentDeploymentId: a
	});
}
function Bi(t, n) {
	r$2(n?.basePath);
	let r = `${n?.basePath ?? ``}/.well-known/workflow/v1/flow`, o = Bt(n?.namespace), s = J(`workflow`, o), c = (e) => e.createQueueHandler(s, U(e)(async (n, r, c) => {
		let u = Date.now(), d = en(n);
		if (d) {
			await nn(d, e.specVersion);
			return;
		}
		let f = Qt.parse(n), { runId: p, traceCarrier: m, requestedAt: h, stepId: g, runInput: _, hookResumeTiming: v } = f, b = un$1(v, g === void 0 ? `inline` : `dispatched`);
		b && g === void 0 && (b.consumerStartedAtMs = u), b && !Number.isFinite(b.consumerStartedAtMs) && (b = void 0);
		let S = _a$1(m) ? m : void 0, { requestId: C } = r, w = r.queueName.slice(s.length), T = Xa.forRun(p, w), E = await qt(f), D = vt(), k;
		try {
			k = await Li(E.specVersion);
		} catch (e) {
			let t = r.attempt > D;
			if (T.error(t ? `Failed to load the orchestrator for spec version ${E.specVersion} after ${r.attempt} delivery attempts. The message is being acknowledged, and the run will remain in its current state until manually resolved. This points to a broken deployment bundle.` : `Failed to load the orchestrator for spec version ${E.specVersion}; retrying via queue redelivery (${r.attempt}/${D})`, {
				attempt: r.attempt,
				specVersion: E.specVersion,
				errorName: e instanceof Error ? e.name : `UnknownError`,
				errorMessage: e instanceof Error ? e.message : String(e),
				errorStack: e instanceof Error ? e.stack : void 0
			}), t) return;
			throw e;
		}
		if (r.attempt > D && k.countsTowardMaxDeliveries(f)) {
			let e = rn(void 0, p$2.MAX_DELIVERIES_EXCEEDED);
			T.error(`Workflow handler exceeded max deliveries (${r.attempt}/${D})`, {
				attempt: r.attempt,
				errorCode: e.errorCode,
				errorAttribution: e.attribution
			});
			let t, n, a, o = Error(`Max-deliveries failure of run "${p}" was refused by the in-band fence; redelivering to retry it`);
			try {
				let e = await Wt(), s = Vn(e, p), c = new W(`Workflow exceeded maximum queue deliveries (${r.attempt}/${D})`);
				t = await s(), n = await Pd(c, p, t);
				let l = await k.writeMaxDeliveriesFailure(e, p, {
					error: n,
					errorCode: p$2.MAX_DELIVERIES_EXCEEDED
				}, C);
				if (l === `superseded`) throw T.warn(`Max-deliveries failure refused by the in-band fence; retrying via queue redelivery`, { attempt: r.attempt }), o;
				a = l.run;
			} catch (e) {
				if (e === o) throw e;
				if (F.is(e) || R.is(e)) return;
				if (xt(e)) throw T.warn(`Transient error marking run as failed after max deliveries, retrying via queue redelivery`, {
					attempt: r.attempt,
					errorName: e instanceof Error ? e.name : `UnknownError`,
					errorMessage: e instanceof Error ? e.message : String(e)
				}), e;
				T.error(`Failed to mark run as failed after ${r.attempt} delivery attempts. A persistent error is preventing the run from being terminated. The run will remain in its current state until manually resolved. This is most likely due to a persistent outage of the workflow backend or a bug in the workflow runtime and should be reported to the Workflow team.`, {
					attempt: r.attempt,
					errorName: e instanceof Error ? e.name : `UnknownError`,
					errorMessage: e instanceof Error ? e.message : String(e),
					errorStack: e instanceof Error ? e.stack : void 0
				});
				return;
			}
			await sn(await Wt(), a ?? p, w, n, t, p$2.MAX_DELIVERIES_EXCEEDED);
			return;
		}
		let A = ga(), j = () => va(A, S), M = await ya(A, S), ee = new sn$1(), N = A === `continuous` ? S : void 0, te = await za(`CONSUMER`);
		return await Sa(N, async () => await Ua({
			workflowRunId: p,
			workflowName: w
		}, async () => {
			let e = await ka(`workflow.route.get_world`, async () => Wt());
			if (!Ri({
				world: e,
				runInput: _,
				runId: p,
				runLogger: T
			})) return await zi({
				world: e,
				runInput: _,
				runId: p,
				runLogger: T
			}), ka(`workflow.execute ${xe(w)}`, {
				kind: te,
				links: M
			}, async (n) => (n?.setAttributes({
				...gn(w),
				..._n$1(`execute_v2`),
				...ti$1(`vercel-queue`),
				...ni$1(r.queueName),
				...ri$1(r.messageId),
				...ii$1(`process`),
				...zn({ requestedAt: h }),
				...vn$1(p),
				...Wn(!!S),
				...Gn(A),
				...di$2(E.specVersion),
				...or(r.attempt),
				...r.deliveryCount === void 0 ? {} : sr(r.deliveryCount)
			}), k.runDelivery({
				message: f,
				metadata: r,
				activity: c,
				workflowCode: t,
				namespace: o,
				world: e,
				span: n,
				runLogger: T,
				workflowName: w,
				requestId: C,
				resumeTracking: b,
				nextTraceCarrier: j,
				replayBudget: ee,
				prefetchedRun: E.run,
				runSpecVersion: E.specVersion
			})));
		}));
	})), u, d = 0, f = Date.now(), p = typeof n?.routeModuleBodyStartedAt == `number` ? f - n.routeModuleBodyStartedAt : void 0;
	return Dn(async (e) => {
		d += 1;
		let t = u !== void 0, n = await za(`SERVER`);
		return ka(`workflow.route.flow`, {
			kind: n,
			attributes: {
				...Or(`flow`),
				...Nr(on()),
				...kr(t),
				...Ar(d),
				...jr(Date.now() - f),
				...p === void 0 ? {} : Mr(p),
				...Gi$2(e.method),
				...Ki$1(r)
			}
		}, async (t) => {
			u ||= await ka(`workflow.route.init`, async () => {
				let e = await ka(`workflow.route.get_world_handlers`, async () => Wt());
				return ni(e), {
					handler: c(e),
					world: e,
					logQueueAuthRefusal: ii()
				};
			});
			let n = await ri(u.world, e);
			if (n) return u.logQueueAuthRefusal(), Fa({
				world: me(),
				route: "/.well-known/workflow/v1/flow",
				reason: n.reason
			}), t?.setAttributes(qi(n.response.status)), n.response;
			let r = await u.handler(e);
			return r instanceof Response && t?.setAttributes(qi(r.status)), r;
		});
	});
}
const start = (async (e, t, n) => {
	let r = activeInProcessWorkflowShim();
	return r === void 0 ? await fa(e, t, n) : await r.start(e, t);
});
function setWorld(e) {
	Gt(e);
}
function isOwnerDeploymentDeletedError(e) {
	for (let t of walkCauseChain(e)) if (t instanceof Error && t.name === `RunKeyFetchError` && t.status === 404 && t.message.includes(`Deployment not found`)) return !0;
	return !1;
}
const SEMVER_PREFIX$1 = /^(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/;
function resolveSessionStreamVersion(e) {
	let t = e?.["$eve.stream_version"];
	if (t !== void 0 && t.length > 0) return t;
	let n = e?.["$eve.version"];
	if (n === void 0) return;
	let r = SEMVER_PREFIX$1.exec(n.trim());
	if (r === null) return;
	let i = Number(r[1]);
	let a = Number(r[2]);
	return i > 0 || a >= 84 ? "27" : void 0;
}
function readChannelKind(e) {
	let t = e["eve.channel"]?.kind;
	return isNonEmptyString(t) ? t : void 0;
}
function isWorkflowTraceContentVisible(e) {
	let t = e[SessionTraceSeedKey.name];
	let n = t === void 0 ? void 0 : resolveForwardedTraceSeed(t);
	if (n !== void 0 && (n.forwardedTracePolicy !== void 0 || readParentSessionId(e) !== void 0)) return recordsAllContent(n.decision);
	let r = normalizeConversationContext(e[ConversationContextKey.name]);
	let i = {
		audience: r?.audience ?? `unknown`,
		environment: r?.environment ?? `production`
	};
	let a = shouldCaptureInstrumentationContent(i);
	return !a || n?.decision === void 0 || !isWorkflowOtelTraceEnabled(e) ? a : recordsAllContent(n.decision);
}
function recordsAllContent(e) {
	return e?.action === `record` && e.recordInputs && e.recordOutputs;
}
function isWorkflowOtelTraceEnabled(e) {
	return e[OtelTraceEnabledKey.name] === !0;
}
function readSessionTraceId(e) {
	let t = e[SessionTraceSeedKey.name];
	if (t === void 0) return;
	let n = resolveForwardedTraceSeed(t);
	if (isSampledTrace(n)) return isNonEmptyString(t.traceId) ? t.traceId : void 0;
}
function readParentLineage(e) {
	let t = e[`eve.parentSession`];
	let n = t?.callId;
	let r = t?.rootSessionId;
	let i = t?.sessionId;
	let a = t?.turn?.id;
	return {
		callId: isNonEmptyString(n) ? n : void 0,
		rootSessionId: isNonEmptyString(r) ? r : void 0,
		sessionId: isNonEmptyString(i) ? i : void 0,
		turnId: isNonEmptyString(a) ? a : void 0
	};
}
function readParentSessionId(e) {
	return readParentLineage(e).sessionId;
}
function readChannelRequestId(e) {
	let t = e[ChannelRequestIdKey.name];
	return isNonEmptyString(t) ? t : void 0;
}
function readScheduleId(e) {
	let t = e[ScheduleIdKey.name];
	return isNonEmptyString(t) ? t : void 0;
}
function readSessionTitle(e) {
	let t = e[SessionTitleKey.name];
	return isNonEmptyString(t) ? t : void 0;
}
function deriveSessionTitle(e) {
	let t = collectMessageText(e);
	if (t === void 0 || t.length === 0) return;
	let n = t.replace(/\s+/gu, ` `).trim();
	if (n.length === 0) return;
	let r = Array.from(n);
	return r.length <= 125 ? n : `${r.slice(0, 124).join(``)}…`;
}
function collectMessageText(e) {
	if (typeof e == `string`) return e;
	if (!Array.isArray(e)) return;
	let t = [];
	for (let n of e) n && typeof n == `object` && n.type === `text` && typeof n.text == `string` && t.push(n.text);
	return t.length > 0 ? t.join(` `) : void 0;
}
function buildSessionAttributes(e) {
	let t = isWorkflowTraceContentVisible(e.serializedContext);
	let n = isWorkflowOtelTraceEnabled(e.serializedContext);
	return {
		"$eve.channel_request_id": readChannelRequestId(e.serializedContext),
		"$eve.schedule": readScheduleId(e.serializedContext),
		"$eve.is_otel_trace_enabled": n,
		"$eve.is_trace_content_visible": t,
		"$eve.trace_id": readSessionTraceId(e.serializedContext),
		["$eve.type"]: `session`,
		"$eve.trigger": readChannelKind(e.serializedContext),
		"$eve.title": readSessionTitle(e.serializedContext)
	};
}
function buildSubagentRootAttributes(e) {
	return {
		"$eve.channel_request_id": readChannelRequestId(e.serializedContext),
		"$eve.is_otel_trace_enabled": isWorkflowOtelTraceEnabled(e.serializedContext),
		"$eve.is_trace_content_visible": isWorkflowTraceContentVisible(e.serializedContext),
		"$eve.trace_id": readSessionTraceId(e.serializedContext),
		["$eve.type"]: `subagent`,
		"$eve.parent": e.parentSessionId,
		"$eve.parent_call": e.parentCallId,
		"$eve.parent_turn": e.parentTurnId,
		["$eve.root"]: e.rootSessionId,
		"$eve.subagent": e.identity.nodeId,
		"$eve.trigger": readChannelKind(e.serializedContext)
	};
}
const MAX_HANDLE_LENGTH = 8192;
const InboxHookSchema = pn$2.omit({
	metadata: !0,
	resumeCapabilities: !0
});
function parseInboxHook(e) {
	let t = InboxHookSchema.safeParse(e);
	return t.success ? t.data : void 0;
}
function signingKey() {
	let e = process.env.EVE_INBOX_HANDLE_SECRET;
	return e !== void 0 && e.length >= 32 ? e : void 0;
}
function signature(e, t) {
	return createHmac(`sha256`, t).update(`eve:inbox:v1:`).update(e).digest();
}
function issueInboxHandle(e) {
	let t = signingKey();
	if (t === void 0) return;
	let n = parseInboxHook(e);
	if (n?.resumeContext?.encryptionPublicKey === void 0) return;
	let r = {
		...n,
		resumeContext: {
			...n.resumeContext,
			traceCarrier: void 0
		}
	};
	let i = Buffer.from(JSON.stringify(r)).toString(`base64url`);
	let a = `v1.${i}.${signature(i, t).toString(`base64url`)}`;
	return a.length <= MAX_HANDLE_LENGTH ? a : void 0;
}
function readInboxHandle(e) {
	let t = signingKey();
	if (t === void 0 || e.length > MAX_HANDLE_LENGTH) return;
	let [n, r, i, a] = e.split(`.`);
	if (n !== `v1` || r === void 0 || i === void 0 || a !== void 0) return;
	let o = signature(r, t);
	let s = Buffer.from(i, `base64url`);
	if (o.length === s.length && timingSafeEqual(o, s)) try {
		return parseInboxHook(JSON.parse(Buffer.from(r, `base64url`).toString(`utf8`)));
	} catch {
		return;
	}
}
const rememberedOwners = /* @__PURE__ */ new Map();
function rememberInboxOwner(e, t) {
	let n = parseInboxHook(e);
	if (n?.resumeContext?.encryptionPublicKey !== void 0) {
		if (rememberedOwners.delete(n.token), rememberedOwners.size >= 1e4) {
			let e = rememberedOwners.keys().next();
			e.done !== !0 && rememberedOwners.delete(e.value);
		}
		rememberedOwners.set(n.token, {
			hook: n,
			sessionId: t
		});
	}
}
function recallInboxOwner(e) {
	return rememberedOwners.get(e);
}
function forgetInboxOwner(e) {
	rememberedOwners.delete(e);
}
const runnableOwnerRunIds = /* @__PURE__ */ new Set();
function routesToOwnerDeployment(e) {
	return e.capabilities?.deploymentAffinity === !0;
}
function isRunnableOwnerRun(e) {
	return e.attributes["$eve.version"] === resolveInstalledPackageInfo().version;
}
async function findRetiredOwnerRun(e, t) {
	if (runnableOwnerRunIds.has(t)) return;
	let n = await e.runs.get(t, { resolveData: `none` });
	if (!isRunnableOwnerRun(n)) return n;
	runnableOwnerRunIds.size >= 1e4 && runnableOwnerRunIds.clear(), runnableOwnerRunIds.add(t);
}
var StrandedSessionOwnerError = class extends Error {
	hook;
	ownerRun;
	constructor(e, t) {
		super(`Session owner run "${e.runId}" is stranded.`), this.name = `StrandedSessionOwnerError`, this.hook = t, this.ownerRun = e;
	}
	get ownerRunId() {
		return this.ownerRun.runId;
	}
	get eveVersion() {
		return this.ownerRun.attributes["$eve.version"];
	}
};
async function resumeRunnableHook(e, t, n, r) {
	let i = n !== void 0 || r !== void 0 ? await Wt() : void 0;
	if (i !== void 0 && routesToOwnerDeployment(i) && i.capabilities !== void 0 && `resolvedHookResume` in i.capabilities && i.capabilities.resolvedHookResume === !0) {
		let i = n !== void 0 && n.length <= 8192 ? readInboxHandle(n) : void 0;
		let a = i?.token === e ? i : r?.token === e ? r : void 0;
		if (a !== void 0) try {
			return await _e(a, t);
		} catch (e) {
			if (!P.is(e)) throw e;
		}
	}
	return isSessionInboxHookToken(e) && await assertRunnableSessionInbox(e), await _e(e, t);
}
async function resumeSignInCallback(e, t) {
	try {
		await resumeRunnableHook(e, t);
	} catch (e) {
		if (!P.is(e)) throw e;
	}
}
async function assertRunnableSessionInbox(e) {
	let t = await Wt();
	if (routesToOwnerDeployment(t)) return;
	let n = await findSessionHookHolder(e);
	n !== void 0 && await assertRunnableOwner(t, n);
}
async function assertRunnableSessionOwner(e) {
	let t = await Wt();
	routesToOwnerDeployment(t) || await assertRunnableOwner(t, e);
}
async function findSessionHookHolder(e) {
	try {
		return await he(e);
	} catch (e) {
		if (P.is(e)) return;
		throw e;
	}
}
async function strandedIfDeploymentDeleted(e, t) {
	if (!isOwnerDeploymentDeletedError(e)) return e;
	let n = typeof t == `string` ? t : t.runId;
	let r = typeof t == `string` ? void 0 : t;
	try {
		return new StrandedSessionOwnerError(await (await Wt()).runs.get(n, { resolveData: `none` }), r);
	} catch {
		return e;
	}
}
async function assertRunnableOwner(e, t) {
	let n = typeof t == `string` ? t : t.runId;
	let r = typeof t == `string` ? void 0 : t;
	let i = await findRetiredOwnerRun(e, n);
	if (i !== void 0) throw new StrandedSessionOwnerError(i, r);
}
const PRE_V27_ANSWERS_KEY = `inputResponses`;
function withPreV27Answers(e) {
	let t = e;
	return t.kind === `send` && isPayload(t.payload) ? {
		...e,
		payload: withAnswersAlias(t.payload)
	} : t.kind === `deliver` && Array.isArray(t.payloads) ? {
		...e,
		payloads: t.payloads.map(withAnswersAlias)
	} : e;
}
function withAnswersAlias(e) {
	return e.answers === void 0 || e.answers.length === 0 ? e : {
		...e,
		[PRE_V27_ANSWERS_KEY]: e.answers.map((e) => {
			let t = { requestId: e.interactionId };
			return e.optionId !== void 0 && (t.optionId = e.optionId), e.text !== void 0 && (t.text = e.text), t;
		})
	};
}
function isPayload(e) {
	return typeof e == `object` && !!e;
}
const COALESCED_DELIVER_FIELDS = [
	`context`,
	`history`,
	`answers`,
	`message`,
	`outputSchema`
];
function coalesceDeliverPayloads(e) {
	if (e.length === 0) return {};
	if (e.length === 1) return e[0] ?? {};
	let t = {};
	let n = {};
	for (let r of e) {
		for (let [e, n] of Object.entries(r)) n !== void 0 && (t[e] = n);
		n = coalesceTurnInputs(n, r);
	}
	for (let e of COALESCED_DELIVER_FIELDS) delete t[e];
	return Object.assign(t, n);
}
var UnsupportedLegacySessionError = class extends Error {
	constructor() {
		super(`This session predates eve 0.45 and cannot be continued. Start a new session.`), this.name = `UnsupportedLegacySessionError`;
	}
};
async function resolveLegacyInbox(e) {
	let t = await he(e);
	let n = await t.metadata;
	let r = isObject(n) && typeof n.sessionId == `string` ? n.sessionId : t.runId;
	try {
		return {
			hook: await he(sessionInboxHookToken(sessionCommandHookToken(r))),
			sessionId: r,
			current: !0
		};
	} catch (e) {
		if (!P.is(e)) throw e;
		return {
			hook: t,
			sessionId: r,
			current: !1
		};
	}
}
async function resumeLegacyInbox(e, t) {
	let n = await resolveLegacyInbox(e);
	let r = t;
	if (!n.current) {
		let e = await n.hook.metadata;
		r = encodeLegacyCommand(t, isObject(e) ? e.sessionInboxWireVersion : void 0), await assertRunnableSessionOwner(n.hook);
	}
	return {
		ownerRunId: (await resumeRunnableHook(n.hook.token, r)).runId,
		sessionId: Promise.resolve(n.sessionId)
	};
}
function encodeLegacyCommand(e, t) {
	let n = t;
	if (typeof n != `number` || !Number.isInteger(n) || n < 1 || n > 7) throw new UnsupportedLegacySessionError();
	if (e.kind !== `send` && e.kind !== `deliver`) return {
		...e,
		version: n
	};
	let r = e.kind === `send` ? [e.payload] : e.payloads;
	let i = e.caller;
	let a = e.kind === `send` ? e.delivery === void 0 ? void 0 : [{
		...e.delivery,
		payloadIndex: 0
	}] : e.deliveryMetadata;
	return n < 3 && a !== void 0 && (a = a.map(({ acceptedDeploymentId: e, ...t }) => t)), {
		auth: e.auth,
		caller: i,
		deliveryMetadata: a,
		kind: `deliver`,
		payload: coalesceDeliverPayloads(r),
		payloads: r,
		requestId: e.requestId,
		turnPolicy: e.turnPolicy,
		version: n
	};
}
async function resumeSessionInbox(e, t) {
	t = withPreV27Answers(t);
	let n = logicalSessionToken(e);
	let r = typeof e == `string` ? void 0 : e.sessionId;
	let i = sessionInboxHookToken(n);
	let a = recallInboxOwner(i);
	let o;
	try {
		o = await resumeCurrentOwner(i, t, typeof e == `string` ? void 0 : e.inbox, a?.hook);
	} catch (e) {
		if (forgetInboxOwner(i), !P.is(e)) throw e;
		if (r !== void 0) {
			let e = await resumeSessionStartHook(r, t);
			if (e !== void 0) return {
				ownerRunId: e.runId,
				sessionId: Promise.resolve(r),
				startAddress: e.address
			};
		}
		if (t.kind === `session-failure` || t.kind === `session-prewarm`) throw e;
		return await resumeLegacyInbox(n, t).catch(rethrowUnsupportedAsNotFound);
	}
	a !== void 0 && a.hook.hookId !== o.hookId && forgetInboxOwner(i);
	let s;
	return {
		ownerRunId: o.runId,
		inbox: issueInboxHandle(o),
		get sessionId() {
			return s ??= (async () => {
				try {
					let e;
					return r === void 0 ? e = a !== void 0 && a.hook.hookId === o.hookId ? await liveSessionId(a) : requireSessionId(await o.metadata) : (t.kind === `reset` && await assertLiveResetOwner(o), e = r), rememberInboxOwner(o, e), e;
				} catch (e) {
					if (forgetInboxOwner(i), e instanceof StrandedSessionOwnerError) throw e;
					let t = await strandedIfDeploymentDeleted(e, o);
					throw t === e ? new AcceptedSessionIdentityError(e) : t;
				}
			})();
		}
	};
}
async function assertLiveResetOwner(e) {
	let t = await Wt();
	if (t.getEncryptionKeyForRun !== void 0) try {
		let n = e.resumeContext?.deploymentId ?? (await t.runs.get(e.runId, { resolveData: `none` })).deploymentId;
		await t.getEncryptionKeyForRun(e.runId, { deploymentId: n });
	} catch (t) {
		let n = await strandedIfDeploymentDeleted(t, e);
		if (n !== t) throw n;
	}
}
async function liveSessionId({ hook: e, sessionId: t }) {
	return await (await Wt()).getEncryptionKeyForRun?.(e.runId, { deploymentId: e.resumeContext?.deploymentId }), t;
}
async function resumeCurrentOwner(e, t, n, r) {
	try {
		return await resumeRunnableHook(e, t, n, r);
	} catch (n) {
		if (!isOwnerDeploymentDeletedError(n)) throw n;
		let r = await findSessionHookHolder(e);
		if (r === void 0) throw n;
		let i = await r.metadata.then(() => void 0, (e) => e ?? n);
		if (i === void 0) return await resumeRunnableHook(e, t);
		let a = await strandedIfDeploymentDeleted(i, r);
		throw a === i ? n : a;
	}
}
var AcceptedSessionIdentityError = class extends Error {
	constructor(e) {
		super(`Session command accepted, but its session identity could not be resolved.`, { cause: e }), this.name = `AcceptedSessionIdentityError`;
	}
};
function requireSessionId(e) {
	let t = isObject(e) ? e["sessionId"] : void 0;
	if (typeof t != `string` || t.length === 0) throw Error(`Session hook metadata is missing its session ID.`);
	return t;
}
async function resolveSessionInbox(e) {
	let t = sessionInboxHookToken(e);
	let n;
	try {
		n = await he(t);
		let e = requireSessionId(await n.metadata);
		return rememberInboxOwner(n, e), { sessionId: e };
	} catch (r) {
		if (n !== void 0) {
			let e = await strandedIfDeploymentDeleted(r, n);
			if (e !== r) throw e;
		}
		if (!P.is(r)) throw r;
		return forgetInboxOwner(t), { sessionId: (await resolveLegacyInbox(e)).sessionId };
	}
}
async function resumeSessionStartHook(e, t) {
	if (!e.startsWith(`wrun_`)) return;
	let n;
	try {
		n = await (await Wt()).hooks.get(k(e), { resolveData: `none` });
	} catch (e) {
		if (isMissingHook(e)) return;
		throw e;
	}
	let r = logicalSessionInboxToken(n.token);
	if (n.runId !== e || r === void 0) return;
	await assertRunnableSessionOwner(n.runId);
	let { metadata: i, ...a } = n;
	let o = isObject(t) && t.kind === `reset`;
	try {
		let e = await _e(a, t);
		return o && await assertLiveResetOwner(e), {
			address: r,
			runId: e.runId
		};
	} catch (e) {
		if (P.is(e)) return;
		if (o) {
			if (e instanceof StrandedSessionOwnerError) throw e;
			let t = await strandedIfDeploymentDeleted(e, n.runId);
			if (t !== e) throw t;
		}
		throw e;
	}
}
function isMissingHook(e) {
	return P.is(e) || x.is(e) && e.status === 404;
}
function rethrowUnsupportedAsNotFound(e) {
	throw e instanceof UnsupportedLegacySessionError ? new P(e.message) : e;
}
var StubPlayback = class {
	rules;
	results = /* @__PURE__ */ new Map();
	positions = /* @__PURE__ */ new Map();
	constructor(e) {
		this.rules = e.map((e) => ({
			...e,
			constraints: Object.entries(e.match ?? {}).map(([t, n]) => {
				try {
					return {
						property: t,
						validator: createStubValidator(n)
					};
				} catch (n) {
					throw Error(`Could not create validator for matcher "${t}" in tool stub "${e.id}".`, { cause: n });
				}
			})
		}));
	}
	get matchedRuleCount() {
		return this.positions.size;
	}
	call(e) {
		let t = this.results.get(e.callId);
		if (t !== void 0) return t;
		if (this.results.size >= 1e4) return {
			kind: `error`,
			error: `Tool stub session exceeded 10,000 calls. Start a new eval session.`
		};
		let n = this.rules.filter((t) => t.tool === e.tool);
		if (e.persistent && n.some((e) => e.constraints.length > 0)) return this.record(e, {
			kind: `error`,
			error: `Persistent tool "${e.tool}" requires an unconditional stub.`
		});
		let r = n.find((t) => t.constraints.every(({ property: t, validator: n }) => isObject(e.input) && Object.hasOwn(e.input, t) && n.validate(e.input[t]).valid));
		if (r === void 0) return this.record(e, { kind: `real` });
		let i = r.outcomes ?? [r.outcome];
		let a = Math.min(this.positions.get(r.id) ?? 0, i.length - 1);
		return this.positions.set(r.id, a + 1), this.record(e, {
			kind: `stub`,
			ruleId: r.id,
			position: a,
			outcome: i[a]
		});
	}
	record(e, t) {
		return this.results.set(e.callId, t), t;
	}
	fail(e, t) {
		return this.results.get(e)?.kind === `stub` ? {
			kind: `error`,
			error: t
		} : { kind: `real` };
	}
};
const sessions = eveGlobal(`eve.in-process.tool-stub-sessions`, () => /* @__PURE__ */ new Map());
function readInProcessMatchedStubRules(e) {
	let t = sessions.get(e);
	return t === void 0 ? void 0 : [...t.matched];
}
function readInProcessStubFailure(e) {
	return sessions.get(e)?.failure;
}
async function publishStubResultStep(e) {
	if (e.matchedRuleId !== void 0) {
		let t = N({ namespace: "eve.tool-stubs.matches" }).getWriter();
		try {
			await t.write(e.matchedRuleId);
		} finally {
			t.releaseLock();
		}
	}
	let t = N({ namespace: stubResponseNamespace(e.callId) }).getWriter();
	try {
		await t.write(e.result);
	} finally {
		t.releaseLock();
	}
}
async function publishStubFailureStep(e) {
	let t = N({ namespace: "eve.tool-stubs.failure" }).getWriter();
	try {
		await t.write(e);
	} finally {
		t.releaseLock();
	}
}
async function callToolStubStep(e, t) {
	return await requestStub(e, {
		kind: `call`,
		call: t
	});
}
async function reportStubFailureStep(e, t, n) {
	try {
		await requestStub(e, {
			kind: `failure`,
			callId: t,
			error: n
		});
	} catch (t) {
		if (e.rootSessionId === void 0) throw t;
		await Ba(e.rootSessionId).cancel({ cancelReason: `Could not record a tool stub output-processing failure.` });
	}
}
async function requestStub(e, t) {
	let n = e.rootSessionId;
	if (n === void 0) throw Error(`Tool stub session is missing its durable playback owner.`);
	let r = t.kind === `call` ? t.call.callId : `${t.callId}:failure`;
	await _e(e.token, t);
	let i = Ba(n).getReadable({ namespace: stubResponseNamespace(r) }).getReader();
	try {
		let { done: e, value: t } = await i.read();
		if (e) throw Error(`Tool stub session ended without a response.`);
		return t;
	} finally {
		await i.cancel(), i.releaseLock();
	}
}
function isMissingWorkflowWorld(e) {
	return e instanceof Error && (e.message.includes(`@workflow/core createWorld()`) || e.message.includes(`can only be called inside a workflow`));
}
async function readStubFailure(e) {
	try {
		let t = Ba(e);
		let n = t.getReadable({ namespace: "eve.tool-stubs.failure" });
		if (await n.getTailIndex() < 0) {
			await n.cancel();
			let e = await t.status;
			return e === `failed` || e === `cancelled` ? `Tool stub session failed before verification.` : void 0;
		}
		let r = n.getReader();
		try {
			return (await r.read()).value;
		} finally {
			await r.cancel(), r.releaseLock();
		}
	} catch (t) {
		if (isMissingWorkflowWorld(t)) return readInProcessStubFailure(e);
		throw t;
	}
}
async function failStubSessionStep(e) {
	await resumeSessionInbox({ sessionId: e }, {
		kind: `session-failure`,
		error: `Tool stub playback failed.`
	});
}
async function readMatchedStubRules(e) {
	let t = readInProcessMatchedStubRules(e);
	if (t !== void 0) return t;
	try {
		let t = Ba(e).getReadable({ namespace: "eve.tool-stubs.matches" });
		let n = await t.getTailIndex();
		let r = t.getReader();
		let i = /* @__PURE__ */ new Set();
		try {
			for (let e = 0; e <= n; e++) {
				let { done: e, value: t } = await r.read();
				if (e) throw Error(`Tool stub match records ended unexpectedly.`);
				i.add(t);
			}
			return [...i];
		} finally {
			await r.cancel(), r.releaseLock();
		}
	} catch (e) {
		if (isMissingWorkflowWorld(e)) return [];
		throw e;
	}
}
f$1("step//eve@1.10.0//publishStubResultStep", publishStubResultStep);
f$1("step//eve@1.10.0//publishStubFailureStep", publishStubFailureStep);
f$1("step//eve@1.10.0//callToolStubStep", callToolStubStep);
f$1("step//eve@1.10.0//reportStubFailureStep", reportStubFailureStep);
f$1("step//eve@1.10.0//failStubSessionStep", failStubSessionStep);
function localObservationKey(e) {
	return JSON.stringify([`local`, e]);
}
async function waitWithSignal(e, t) {
	if (t === void 0) return await e;
	let n = Promise.withResolvers();
	let onAbort = () => n.reject(t.reason);
	t.addEventListener(`abort`, onAbort, { once: !0 }), t.aborted && onAbort();
	try {
		return await Promise.race([n.promise, e]);
	} finally {
		t.removeEventListener(`abort`, onAbort);
	}
}
async function descendantStreamResponse(e) {
	let t = new URL(e.request.url);
	let n = t.searchParams.get(`children`);
	let r;
	try {
		if (n === null || n.length > 4096) throw Error();
		let e = parseDescendantPath(JSON.parse(n));
		if (e === void 0) throw Error();
		r = e;
	} catch {
		return Response.json({
			error: `Invalid descendant path.`,
			ok: !1
		}, { status: 400 });
	}
	let i = new AbortController();
	let a = setTimeout(() => i.abort(new DOMException(`Reader resolution timed out.`, `AbortError`)), 1e4);
	let o = AbortSignal.any([e.request.signal, i.signal]);
	let s = e.root;
	let c = /* @__PURE__ */ new Set([s.id]);
	try {
		for (let [n, i] of r.entries()) {
			let a = i.sessionId;
			let l = await recordedChild(s, i, o);
			if (l === void 0) return unavailable();
			let u = r.slice(n + 1);
			if (l.stream === createEveSessionStreamRoutePath(a)) {
				if (c.has(a)) return unavailable(`cycle`, 422);
				if (c.add(a), s = e.attachSession(a), u.length !== 0) continue;
				let t = await resolvedResponse(createSessionStreamResponse(e.request, s), o);
				return t.headers.set("x-eve-observation-key", localObservationKey(a)), t;
			}
			let d = await waitWithSignal(findRemoteAgentBinding({
				parent: internalSession(s),
				callId: l.callId ?? ``,
				childSessionId: a,
				childStreamPath: l.stream
			}), o);
			if (d === void 0 || d.earlierProtocol !== void 0 || e.resolveHeaders === void 0) return unavailable(`unsupported`, 422);
			let f = await waitWithSignal(e.resolveHeaders(d), o);
			let p = u.length === 0 ? createEveSessionStreamRoutePath(a) : createEveDescendantStreamRoutePath(a);
			let m = new URL(createRemoteAgentRouteUrl(d.url, p));
			for (let e of [
				`startIndex`,
				`includeTailIndex`,
				`follow`
			]) {
				let n = t.searchParams.get(e);
				n !== null && m.searchParams.set(e, n);
			}
			u.length !== 0 && m.searchParams.set(`children`, JSON.stringify(u));
			let h = await resolvedResponse(fetch(m, {
				cache: `no-store`,
				headers: f,
				redirect: `manual`,
				signal: o
			}), o);
			if (h.status >= 300 && h.status < 400) return h.body?.cancel().catch(() => {}), unavailable(`unsupported`, 422);
			let g = proxyStreamResponse(h);
			if (g.ok) {
				let e = u.length === 0 ? localObservationKey(a) : h.headers.get("x-eve-observation-key");
				if (e === null || e.length > 8192) return h.body?.cancel().catch(() => {}), unavailable(`unsupported`, 422);
				g.headers.set("x-eve-observation-key", JSON.stringify([
					`remote`,
					s.id,
					a,
					e
				]));
			}
			return g;
		}
	} catch (e) {
		return isRunExpired(e) ? unavailable(`session_expired`, 410) : unavailable();
	} finally {
		clearTimeout(a);
	}
	return unavailable();
}
function parseDescendantPath(e) {
	if (!Array.isArray(e) || e.length === 0 || e.length > 8) return;
	let t = e;
	let n = [];
	for (let e of t) {
		if (!isObject(e) || typeof e.sessionId != `string` || e.sessionId.length === 0 || e.sessionId.length > 256 || typeof e.position != `number` || !Number.isSafeInteger(e.position) || e.position < 0) return;
		n.push({
			sessionId: e.sessionId,
			position: e.position
		});
	}
	return n;
}
async function resolvedResponse(e, t) {
	return e.then((e) => {
		t.aborted && e.body?.cancel().catch(() => {});
	}, () => {}), await waitWithSignal(e, t);
}
function unavailable(e = `descendant_unavailable`, t = 404) {
	return Response.json({
		ok: !1,
		code: e,
		error: `Descendant history is unavailable.`
	}, { status: t });
}
async function recordedChild(e, t, n) {
	n.throwIfAborted();
	let r = (await waitWithSignal(internalSession(e).getLineStream({
		follow: !1,
		startIndex: t.position
	}), n)).getReader();
	try {
		let e = await waitWithSignal(r.read(), n);
		if (e.done) return;
		let i = e.value;
		if (!isStoredLine(i)) {
			let e = v26ChildStarted(i);
			return e?.sessionId === t.sessionId ? e : void 0;
		}
		for (let e of eventsOfLine(i, t.position, ``)) if (e.type === `child.opened` && e.data.sessionId === t.sessionId) return {
			...`callId` in e.data.owner && { callId: e.data.owner.callId },
			stream: e.data.stream
		};
		return;
	} finally {
		r.cancel().catch(() => {});
	}
}
function invocationOwnerKey(e) {
	let t = e === null ? [`anonymous`] : principalIdentity(e);
	return createHash(`sha256`).update(JSON.stringify(t), `utf8`).digest(`hex`);
}
function buildInvocationAttributes(e) {
	return {
		["$eve.invocation_owner"]: e.ownerKey,
		["$eve.invocation_token"]: e.continuationToken
	};
}
async function readWorldRun(e, t) {
	let n;
	try {
		n = await Wt();
	} catch (e) {
		if (e instanceof Error && e.message.includes(`@workflow/core createWorld()`)) return;
		throw e;
	}
	try {
		return await n.runs.get(e, t);
	} catch (e) {
		if (isMissingRun(e)) return;
		throw e;
	}
}
function isMissingRun(e) {
	return A.is(e) || R.is(e) || isUnsafeEntityIdError(e) || x.is(e) && e.status === 400;
}
function isUnsafeEntityIdError(e) {
	return e instanceof Error && e.name === `UnsafeEntityIdError`;
}
const FIRST_SESSION_MEMBERS_VERSION = [
	1,
	10,
	0
];
const SEMVER_PREFIX = /^(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/;
function isSessionOperator(e) {
	return e.principalType === `local-dev` && e.authenticator === `local-dev` || e.principalType === `runtime` && e.authenticator === `oidc`;
}
function sessionMembersAttribute(e) {
	let t = /* @__PURE__ */ new Set();
	for (let n of [
		e.auth,
		e.audienceAuth,
		e.initiatorAuth
	]) n != null && t.add(invocationOwnerKey(n));
	return t.size === 0 ? `-` : [...t].join(` `);
}
async function readSessionMembers(e) {
	let t = readInProcessRun(e);
	if (t !== void 0) {
		let e = t.attributes["$eve.session_readers"];
		return e === void 0 ? { kind: `denied` } : sessionMembers(e);
	}
	let n = await readWorldRun(e, { resolveData: `none` });
	if (n === void 0) return { kind: `denied` };
	let r = n.attributes?.["$eve.session_readers"];
	return r === void 0 ? isLegacySessionRun(n) ? { kind: `legacy` } : { kind: `denied` } : sessionMembers(r);
}
function sessionMembers(e) {
	let t = e === `-` || e.length === 0 ? /* @__PURE__ */ new Set() : new Set(e.split(` `));
	return {
		kind: `members`,
		includes: (e) => t.has(invocationOwnerKey(e))
	};
}
function isLegacySessionRun(e) {
	if (e.expiredAt !== void 0 && e.expiredAt.getTime() <= Date.now()) return !1;
	let t = e.attributes?.["$eve.type"];
	if (t !== `session` && t !== `subagent`) return !1;
	let n = e.attributes?.["$eve.version"];
	return n !== void 0 && isPreMembersVersion(n);
}
function isPreMembersVersion(e) {
	let t = parseVersionCore(e);
	if (t === void 0) return !1;
	let n = parseVersionCore(resolveInstalledPackageInfo().version);
	return compareVersionCore(t, n !== void 0 && compareVersionCore(n, FIRST_SESSION_MEMBERS_VERSION) < 0 ? n : FIRST_SESSION_MEMBERS_VERSION) < 0;
}
function parseVersionCore(e) {
	let t = SEMVER_PREFIX.exec(e.trim());
	if (t !== null) return [
		Number(t[1]),
		Number(t[2]),
		Number(t[3])
	];
}
function compareVersionCore(e, t) {
	return e[0] === t[0] ? e[1] === t[1] ? e[2] - t[2] : e[1] - t[1] : e[0] - t[0];
}
const log$7 = createLogger(`eve.channel.session-access`);
async function admitToSession(e) {
	let { caller: t, forwarded: n, sessionId: r } = e;
	if (isSessionOperator(t)) return;
	let i;
	try {
		i = await readSessionMembers(r);
	} catch (e) {
		let t = logError(log$7, `session access check failed`, e, { sessionId: r });
		return Response.json({
			error: `Session access could not be checked.`,
			errorId: t,
			ok: !1
		}, { status: 503 });
	}
	if (i.kind !== `legacy`) {
		if (i.kind === `denied`) return e.unavailable();
		if (!i.includes(t) && !(n !== void 0 && i.includes(n))) {
			if (e.sessionAccess === void 0) return e.unavailable();
			try {
				return await e.sessionAccess(t, {
					request: e.request,
					sessionId: r
				}) ? void 0 : e.unavailable();
			} catch (e) {
				let n = logError(log$7, `sessionAccess handler failed`, e, {
					caller: t.principalId,
					sessionId: r
				});
				return Response.json({
					error: `sessionAccess handler failed.`,
					errorId: n,
					ok: !1
				}, { status: 500 });
			}
		}
	}
}
async function handleExpiredLegacyAuthorization() {
	return Response.json({
		ok: !1,
		error: `This authorization link predates the session upgrade. Request authorization again.`
	}, { status: 410 });
}
const REMOTE_REPLY_PREFIX = `eve:reply:v1:`;
const SIGN_IN_PREFIX = `eve:sign-in:v1:`;
function remoteReplyHookToken(e) {
	return `${REMOTE_REPLY_PREFIX}${e}`;
}
function isRemoteReplyHookToken(e) {
	return e.startsWith(REMOTE_REPLY_PREFIX);
}
function signInHookToken(e) {
	return `${SIGN_IN_PREFIX}${e}`;
}
function isSignInCallbackToken(e) {
	let t = logicalSessionInboxToken(e);
	return t === void 0 ? e.startsWith(SIGN_IN_PREFIX) : isSessionCommandHookToken(t);
}
const PAGES = {
	received: {
		title: `Sign-in response received`,
		message: `Return to your app to check whether sign-in succeeded. You can close this tab.`,
		svg: `<circle cx="8" cy="8" r="7.25" stroke="currentColor" stroke-width="1.5" /><path d="M8 7v4" stroke="currentColor" stroke-width="1.5" /><circle cx="8" cy="4.5" r="0.75" fill="currentColor" />`
	},
	failed: {
		title: `Authorization not completed`,
		message: `You can close this tab and return to your app.`,
		svg: `<path fill="currentColor" fill-rule="evenodd" d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0M8 6.94l2.47-2.47 1.06 1.06L9.06 8l2.47 2.47-1.06 1.06L8 9.06l-2.47 2.47-1.06-1.06L6.94 8 4.47 5.53l1.06-1.06z" clip-rule="evenodd" />`
	}
};
function buildAuthorizationCallbackPage(e) {
	let t = PAGES[e];
	let n = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${t.title}</title>
    <style>
      :root {
        color-scheme: light dark;
        --background: oklch(0.984 0 0);
        --foreground: oklch(0.205 0 0);
        --secondary: oklch(0.42 0 0);
      }
      @media (prefers-color-scheme: dark) {
        :root {
          --background: oklch(0.027 0 0);
          --foreground: oklch(0.946 0 0);
          --secondary: oklch(0.706 0 0);
        }
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: "Geist Sans", "Helvetica Neue", Helvetica, Arial, sans-serif;
        -webkit-font-smoothing: antialiased;
        background: var(--background);
        color: var(--foreground);
      }
      .screen {
        min-height: 100vh;
        min-height: 100dvh;
        padding: 2rem 1rem;
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--background);
        color: var(--foreground);
      }
      .content {
        width: 100%;
        max-width: 27.5rem;
      }
      .header {
        padding: 1.5rem 1.5rem 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
      }
      .icon {
        width: 2rem;
        height: 2rem;
        margin-top: 1.5rem;
        color: var(--foreground);
      }
      .icon svg {
        display: block;
        width: 100%;
        height: 100%;
      }
      h1 {
        margin: 1.5rem 0 0;
        color: var(--foreground);
        font-size: 1.5rem;
        font-weight: 600;
        line-height: 2rem;
        letter-spacing: -0.06rem;
      }
      p {
        margin: 0;
        padding: 1rem 1.5rem;
        color: var(--secondary);
        font-size: 0.8125rem;
        line-height: 1.125rem;
        text-align: center;
      }
    </style>
  </head>
  <body>
    <main class="screen" aria-labelledby="authorization-title">
      <div class="content">
        <div class="header">
          <h1 id="authorization-title">${t.title}</h1>
          <div class="icon" aria-hidden="true">
            <svg viewBox="0 0 16 16" fill="none">
              ${t.svg}
            </svg>
          </div>
        </div>
        <div style="height: 0.5rem" aria-hidden="true"></div>
        <p>${t.message}</p>
      </div>
    </main>
  </body>
</html>`;
	return new Response(n, {
		headers: {
			"cache-control": `no-store`,
			"content-type": `text/html; charset=utf-8`
		},
		status: 200
	});
}
async function handleConnectionCallbackRequest(e, t) {
	let n = t.params.name;
	let r = t.params.attemptId;
	let i = t.params.token;
	if (typeof n != `string` || n.length === 0) return Response.json({
		error: `Missing connection name.`,
		ok: !1
	}, { status: 400 });
	if (typeof i != `string` || i.length === 0) return Response.json({
		error: `Missing callback token.`,
		ok: !1
	}, { status: 400 });
	if (typeof r != `string` || r.length === 0) return Response.json({
		error: `Missing authorization attempt ID.`,
		ok: !1
	}, { status: 400 });
	if (!isSignInCallbackToken(i)) return callbackNotPending$1();
	let a = await projectAuthorizationCallback(e);
	let o = {
		kind: `authorization-callback`,
		payloads: [{ authorizationCallback: {
			attemptId: r,
			callback: a,
			connectionName: n
		} }]
	};
	try {
		await deliverToHostedHook(i, o) || await resumeRunnableHook(i, o);
	} catch {
		return callbackNotPending$1();
	}
	return buildAuthorizationCallbackPage(a.params.error === void 0 ? `received` : `failed`);
}
function callbackNotPending$1() {
	return Response.json({
		error: `Connection callback not pending.`,
		ok: !1
	}, { status: 404 });
}
async function projectAuthorizationCallback(e) {
	let t = {};
	for (let [n, r] of new URL(e.url).searchParams) t[n] = r;
	let n;
	if (e.method !== `GET` && e.method !== `HEAD`) {
		try {
			n = await e.text();
		} catch {
			n = void 0;
		}
		let r = e.headers.get(`content-type`) ?? ``;
		if (n && r.includes(`application/x-www-form-urlencoded`)) for (let [e, r] of new URLSearchParams(n)) t[e] = r;
	}
	return n === void 0 ? {
		params: t,
		method: e.method
	} : {
		params: t,
		method: e.method,
		body: n
	};
}
const PROTOCOL_TWO_INPUT_CALLBACK_KINDS = /* @__PURE__ */ new Set([`subagent-input-request`, `subagent-authorization-event`]);
const position = {
	sequence: Fc.number(),
	stepIndex: Fc.number(),
	turnId: Fc.string()
};
const v26RequestSchema = Fc.object({
	action: Fc.object({
		callId: Fc.string().min(1),
		input: jsonObjectSchema,
		kind: Fc.literal(`tool-call`),
		toolName: Fc.string().min(1)
	}),
	allowFreeform: Fc.boolean().optional(),
	display: Fc.string().optional(),
	kind: Fc.enum([
		`question`,
		`session-limit`,
		`tool-approval`
	]),
	options: Fc.array(Fc.object({
		description: Fc.string().optional(),
		id: Fc.string(),
		label: Fc.string(),
		style: Fc.string().optional()
	})).optional(),
	prompt: Fc.string(),
	requestId: Fc.string().min(1)
});
const v26ResponseSchema = Fc.object({
	optionId: Fc.string().optional(),
	requestId: Fc.string(),
	text: Fc.string().optional()
});
const inputRequestCallbackSchema = Fc.object({
	callId: Fc.string().min(1),
	childContinuationToken: Fc.string().min(1),
	childSessionId: Fc.string().min(1),
	childSessionInbox: Fc.object({ sessionId: Fc.string().min(1) }).strict().optional(),
	inputSource: Fc.string().min(1).optional(),
	remote: Fc.object({
		forwardPrincipal: Fc.boolean().optional(),
		name: Fc.string().min(1),
		resolverId: Fc.string().min(1).optional(),
		sessionId: Fc.string().min(1),
		url: Fc.string().url()
	}).strict().optional(),
	kind: Fc.literal(`subagent-input-request`),
	subagentName: Fc.string().min(1),
	event: Fc.object({
		...position,
		requests: Fc.array(v26RequestSchema).min(1),
		taskId: Fc.string().optional()
	})
});
const signInFields = {
	...position,
	attemptId: Fc.string().min(1).optional(),
	name: Fc.string(),
	principalId: Fc.string().optional(),
	taskId: Fc.string().optional()
};
const authorizationCallbackSchema = Fc.object({
	callId: Fc.string().min(1),
	childSessionId: Fc.string().min(1),
	kind: Fc.literal(`subagent-authorization-event`),
	subagentName: Fc.string().min(1),
	event: Fc.discriminatedUnion(`type`, [
		Fc.object({
			type: Fc.literal(`approval.candidate`),
			data: Fc.object({
				...position,
				candidateId: Fc.string(),
				outcome: Fc.enum([
					`pending`,
					`rejected`,
					`failed`,
					`timed-out`,
					`stale`
				]),
				reason: Fc.string().optional(),
				requestId: Fc.string().min(1),
				responderPrincipalId: Fc.string()
			}).passthrough()
		}),
		Fc.object({
			type: Fc.literal(`approval.settled`),
			data: Fc.object({
				...position,
				outcome: Fc.enum([`approved`, `cancelled`]),
				requestId: Fc.string().min(1),
				responderPrincipalId: Fc.string()
			}).passthrough()
		}),
		Fc.object({
			type: Fc.literal(`input.resolved`),
			data: Fc.object({
				...position,
				resolutions: Fc.array(Fc.object({
					kind: Fc.enum([
						`question`,
						`session-limit`,
						`tool-approval`
					]),
					outcome: Fc.enum([
						`answered`,
						`approved`,
						`cancelled`,
						`denied`,
						`ignored`,
						`invalid`
					]),
					requestId: Fc.string().min(1),
					response: v26ResponseSchema.optional()
				}).passthrough())
			}).passthrough()
		}),
		Fc.object({
			type: Fc.literal(`authorization.required`),
			data: Fc.object({
				...signInFields,
				description: Fc.string(),
				webhookUrl: Fc.string().optional()
			}).passthrough()
		}),
		Fc.object({
			type: Fc.literal(`authorization.completed`),
			data: Fc.object({
				...signInFields,
				outcome: Fc.enum([
					`authorized`,
					`declined`,
					`failed`,
					`timed-out`
				])
			}).passthrough()
		})
	])
});
function protocolTwoAnswersSettledOnForward(e) {
	return e.answers.filter(({ interactionId: t }) => !e.decidedHere?.has(t) && e.kindOf(t) !== `approval`);
}
function parseProtocolTwoInputCallback(e) {
	let t = inputRequestCallbackSchema.safeParse(e);
	if (t.success) return t.data;
	let n = authorizationCallbackSchema.safeParse(e);
	return n.success ? n.data : void 0;
}
function readProtocolTwoInputCallback(e) {
	let t = inputRequestCallbackSchema.safeParse(e);
	if (t.success) {
		let { data: e } = t;
		return {
			callId: e.callId,
			childSessionId: e.childSessionId,
			events: e.event.requests.map((t) => {
				let n = {
					interactionId: t.requestId,
					sessionId: e.childSessionId
				};
				return relayEvent(`interaction.opened`, {
					interactionId: t.requestId,
					origin: t.kind === `session-limit` ? n : {
						...n,
						call: {
							callId: t.action.callId,
							input: t.action.input,
							name: t.action.toolName
						}
					},
					request: v26InteractionRequest(t),
					subject: { turnId: e.event.turnId }
				});
			}),
			kind: `subagent-interaction`,
			route: {
				childContinuationToken: e.childContinuationToken,
				...e.childSessionInbox !== void 0 && { childSessionInbox: e.childSessionInbox },
				...e.inputSource !== void 0 && { inputSource: e.inputSource }
			},
			subagentName: e.subagentName
		};
	}
	let n = authorizationCallbackSchema.safeParse(e);
	if (!n.success) return;
	let { data: r } = n;
	return {
		callId: r.callId,
		childSessionId: r.childSessionId,
		events: authorizationEvents(r.childSessionId, r.event),
		kind: `subagent-interaction`,
		subagentName: r.subagentName
	};
}
function authorizationEvents(e, t) {
	switch (t.type) {
		case `approval.candidate`: {
			let { outcome: e, reason: n, requestId: r } = t.data;
			return e === `pending` ? [relayEvent(`response.admitted`, { interactionId: r })] : [relayEvent(`response.settled`, {
				interactionId: r,
				outcome: CANDIDATE_OUTCOMES[e],
				...n !== void 0 && { reason: n }
			})];
		}
		case `approval.settled`: return [];
		case `input.resolved`: return t.data.resolutions.map((e) => {
			let t = {};
			return e.response?.optionId !== void 0 && (t.optionId = e.response.optionId), e.response?.text !== void 0 && (t.text = e.response.text), relayEvent(`interaction.settled`, {
				interactionId: e.requestId,
				outcome: v26InteractionOutcome(e.outcome),
				...Object.keys(t).length > 0 && { response: t }
			});
		});
		case `authorization.required`: {
			let n = t.data.principalId;
			let r = signInId(e, t.data);
			return [relayEvent(`interaction.opened`, {
				...n !== void 0 && { audience: { principalIds: [n] } },
				interactionId: r,
				origin: {
					interactionId: r,
					sessionId: e
				},
				request: v26SignInRequest(t.data),
				subject: { turnId: t.data.turnId }
			})];
		}
		case `authorization.completed`: return [relayEvent(`interaction.settled`, {
			interactionId: signInId(e, t.data),
			outcome: v26SignInOutcome(t.data.outcome)
		})];
	}
}
const CANDIDATE_OUTCOMES = {
	failed: `failed`,
	rejected: `refused`,
	stale: `withdrawn`,
	"timed-out": `expired`
};
function signInId(e, t) {
	return t.attemptId ?? `signin_${e}_${encodeURIComponent(t.name)}_${t.principalId ?? ``}`;
}
const tokenUsageWithCostSchema = Fc.object({
	cacheReadTokens: Fc.number().int().nonnegative(),
	cacheWriteTokens: Fc.number().int().nonnegative(),
	inputTokens: Fc.number().int().nonnegative(),
	outputTokens: Fc.number().int().nonnegative()
}).extend({ costUsd: Fc.number().finite().nonnegative().optional() });
const jsonValueSchema = Fc.lazy(() => Fc.union([
	Fc.null(),
	Fc.boolean(),
	Fc.number(),
	Fc.string(),
	Fc.array(jsonValueSchema),
	Fc.record(Fc.string(), jsonValueSchema)
]));
const agentTurnResultSchema = Fc.discriminatedUnion(`kind`, [
	Fc.strictObject({
		kind: Fc.literal(`succeeded`),
		output: jsonValueSchema
	}),
	Fc.strictObject({
		error: jsonValueSchema,
		kind: Fc.literal(`failed`)
	}),
	Fc.strictObject({ kind: Fc.literal(`cancelled`) })
]);
const agentTurnOutcomeWithCostSchema = Fc.discriminatedUnion(`kind`, [Fc.strictObject({
	kind: Fc.literal(`parked`),
	result: agentTurnResultSchema,
	usageDelta: tokenUsageWithCostSchema
}), Fc.strictObject({
	kind: Fc.literal(`terminal`),
	result: agentTurnResultSchema,
	usageDelta: tokenUsageWithCostSchema
})]);
const sessionInteractionCallbackSchema = Fc.object({
	callId: Fc.string().min(1),
	childSessionId: Fc.string().min(1),
	kind: Fc.literal(`subagent-interaction`),
	subagentName: Fc.string().min(1),
	route: Fc.object({
		childContinuationToken: Fc.string().min(1),
		childSessionInbox: Fc.object({ sessionId: Fc.string().min(1) }).strict().optional(),
		inputSource: Fc.string().min(1).optional(),
		remote: Fc.object({
			name: Fc.string().min(1),
			url: Fc.string().url(),
			forwardPrincipal: Fc.boolean().optional(),
			sessionId: Fc.string().min(1),
			resolverId: Fc.string().min(1).optional()
		}).strict().optional()
	}).optional(),
	events: Fc.array(Fc.discriminatedUnion(`type`, [
		interactionSchemas[`interaction.opened`],
		interactionSchemas[`interaction.settled`],
		Fc.object({
			type: Fc.literal(`response.admitted`),
			data: Fc.object({
				deliveryId: Fc.string().optional(),
				interactionId: Fc.string()
			})
		}),
		Fc.object({
			type: Fc.literal(`response.settled`),
			data: Fc.object({
				deliveryId: Fc.string().optional(),
				interactionId: Fc.string(),
				outcome: known(),
				reason: Fc.string().optional()
			})
		})
	]))
});
const sessionResultCallbackSchema = Fc.discriminatedUnion(`kind`, [Fc.object({
	callId: Fc.string().min(1),
	kind: Fc.literal(`turn.completed`),
	outcome: agentTurnOutcomeWithCostSchema,
	output: jsonValueSchema$1.optional(),
	subagentName: Fc.string().min(1)
}), Fc.object({
	callId: Fc.string().min(1),
	error: jsonValueSchema$1,
	kind: Fc.literal(`turn.failed`),
	outcome: agentTurnOutcomeWithCostSchema,
	subagentName: Fc.string().min(1)
})]);
async function handleSessionCallbackRequest(e, t) {
	let n = t.params.token;
	if (typeof n != `string` || n.length === 0) return Response.json({
		error: `Missing callback token.`,
		ok: !1
	}, { status: 400 });
	if (!isRemoteReplyHookToken(n)) return callbackNotPending();
	let r;
	try {
		r = await e.json();
	} catch {
		return Response.json({
			error: `Invalid JSON body.`,
			ok: !1
		}, { status: 400 });
	}
	let i = readInteractionCallback(r, readCallbackProtocol(e.url));
	if (i === null) return Response.json({
		error: `Invalid session input callback.`,
		ok: !1
	}, { status: 400 });
	if (isEmptyRelay(i)) return Response.json({ ok: !0 }, { status: 202 });
	let a = i === void 0 ? projectSessionCallbackResult(r) : void 0;
	if (a instanceof Response) return a;
	try {
		let e = i ?? {
			kind: `runtime-action-result`,
			results: [a]
		};
		await deliverToHostedHook(n, e) || await resumeRunnableHook(n, e);
	} catch {
		return callbackNotPending();
	}
	return Response.json({ ok: !0 }, { status: 202 });
}
function callbackNotPending() {
	return Response.json({
		code: "CALLBACK_NOT_PENDING",
		error: "Session callback not pending.",
		ok: !1
	}, { status: 404 });
}
function readInteractionCallback(e, t) {
	let n = callbackKind(e);
	if (n === `subagent-interaction`) {
		let t = sessionInteractionCallbackSchema.safeParse(e);
		return t.success ? t.data : null;
	}
	if (PROTOCOL_TWO_INPUT_CALLBACK_KINDS.has(n)) {
		if (t === 2) return readProtocolTwoInputCallback(e) ?? null;
		if (t === void 0) return parseProtocolTwoInputCallback(e) ?? null;
	}
}
function isEmptyRelay(e) {
	if (e == null || Reflect.get(e, `kind`) !== `subagent-interaction`) return !1;
	let t = Reflect.get(e, `events`);
	return Array.isArray(t) && t.length === 0;
}
function callbackKind(e) {
	if (typeof e == `object` && e) return Reflect.get(e, `kind`);
}
function projectSessionCallbackResult(e) {
	if (typeof e != `object` || !e) return Response.json({
		error: `Expected a JSON object.`,
		ok: !1
	}, { status: 400 });
	let t = callbackKind(e);
	if (t !== `turn.completed` && t !== `turn.failed`) return Response.json({
		error: `Unsupported callback kind.`,
		ok: !1
	}, { status: 400 });
	let n = sessionResultCallbackSchema.safeParse(e);
	if (!n.success) return Response.json({
		error: `Invalid session result callback.`,
		ok: !1
	}, { status: 400 });
	let r = n.data;
	return r.kind === `turn.completed` ? {
		callId: r.callId,
		kind: `subagent-result`,
		origin: `child`,
		outcome: r.outcome,
		output: r.output ?? ``,
		subagentName: r.subagentName,
		usage: r.outcome.usageDelta
	} : {
		callId: r.callId,
		isError: !0,
		kind: `subagent-result`,
		origin: `child`,
		outcome: r.outcome,
		output: r.error,
		subagentName: r.subagentName
	};
}
const WORKFLOW_TOOL_RUN_CONTEXT = Symbol.for(`eve.workflow-tool-run.context`);
function findWorkflowToolRunContext(e) {
	return typeof e == `object` && e ? e[WORKFLOW_TOOL_RUN_CONTEXT] : void 0;
}
async function claimHookOwnership(e) {
	let t;
	try {
		t = await e.getConflict();
	} catch (t) {
		return await disposeAndThrow(e, t);
	}
	if (t !== null) return await disposeAndThrow(e, createHookConflictError(e.token, t.runId));
}
async function disposeHook(e) {
	await e.dispose();
}
async function disposeAndThrow(e, t) {
	try {
		await disposeHook(e);
	} catch {}
	throw t;
}
function createHookConflictError(e, t) {
	let n = ` (run "${t}")`;
	return Object.assign(Error(`Hook token "${e}" is already in use${n}`), {
		conflictingRunId: t,
		name: `HookConflictError`,
		token: e
	});
}
function requireToolStubs(e) {
	if (e === void 0) throw Error(`This host can't serve tool stubs; run the stubbed eval on Workflow.`);
	return e;
}
function toolStubPlayback(e, t) {
	let n = requireToolStubs(e);
	return {
		call: (e) => n.call(t, e),
		fail: (e, r) => n.fail(t, e, r)
	};
}
const formatSubagentInputByType = {
	runtime(e) {
		return formatSubagentPrompt({
			descriptionLines: [],
			message: e.message,
			name: e.name
		});
	},
	local(e) {
		return formatSubagentPrompt({
			descriptionLines: formatDescriptionLines(e.description),
			message: e.message,
			name: e.name
		});
	},
	remote(e) {
		return formatSubagentPrompt({
			descriptionLines: formatDescriptionLines(e.description),
			message: e.message,
			name: e.name
		});
	}
};
function formatSubagentInput(e) {
	switch (e.type) {
		case `runtime`: return formatSubagentInputByType.runtime(e);
		case `local`: return formatSubagentInputByType.local(e);
		case `remote`: return formatSubagentInputByType.remote(e);
		default: return e;
	}
}
function formatSubagentPrompt(e) {
	let t = [
		`You are the subagent "${e.name}".`,
		...e.descriptionLines,
		``,
		`The caller delegated the following task to you. Complete it and return the result directly. The caller may send follow-up messages after you answer.`,
		``,
		`Caller message:`,
		...typeof e.message == `string` ? [e.message] : []
	].join(`
`);
	return { message: typeof e.message == `string` ? t : [{
		type: `text`,
		text: t
	}, ...e.message] };
}
function formatDescriptionLines(e) {
	return e.trim().length > 0 ? [`Description: ${e}`] : [];
}
function workflowToolChannel(e) {
	let t = e.channelMetadata;
	return {
		continuationToken: e.continuationToken,
		kind: normalizeInstrumentationChannelKind(t?.kind),
		metadata: t?.metadata ?? {}
	};
}
function createStepHook(e) {
	let t = activeInProcessWorkflowShim();
	return t === void 0 ? D(e) : t.createHook(e);
}
function stepWorkflowMetadata() {
	let e = activeInProcessWorkflowShim();
	return e === void 0 ? M() : e.getWorkflowMetadata();
}
function workflowToolStep(e, t) {
	return new Proxy(e, { apply(e, n, r) {
		let i = findWorkflowContextArgument(r);
		return i === void 0 ? Reflect.apply(e, n, r) : executeAuthorizedStep(t, n, r, i);
	} });
}
function findWorkflowContextArgument(e) {
	for (let t of e) {
		let e = findWorkflowToolRunContext(t);
		if (e !== void 0) return {
			ctx: t,
			run: e
		};
	}
}
async function executeAuthorizedStep(e, t, n, r) {
	let { ctx: i, run: a } = r;
	let o = [];
	let s = /* @__PURE__ */ new Map();
	for (;;) {
		let r = createStepHook({ token: signInHookToken(crypto.randomUUID()) });
		try {
			let c;
			try {
				c = await invokeAuthorizedStep({
					args: n,
					authorizationResults: o,
					callbackToken: r.token,
					ctx: i,
					execute: e,
					receiver: t,
					run: a
				});
			} catch (e) {
				throw i.abortSignal.aborted || await reportPendingAsFailed(a, i.abortSignal, s), e;
			}
			if (await reconcileCompletedAuthorizations(a, i.abortSignal, s, o, c.authorized), c.kind === `result`) return await reportPendingAsFailed(a, i.abortSignal, s), c.output;
			await collectAuthorizationCallbacks({
				authorizationResults: o,
				callback: r,
				challenges: c.challenges,
				ctx: i,
				pending: s,
				run: a
			});
		} finally {
			await disposeHook(r);
		}
	}
}
async function invokeAuthorizedStep(e) {
	let { args: t, authorizationResults: n, callbackToken: r, ctx: i, execute: a, receiver: o, run: s } = e;
	let c = {
		callId: i.callId,
		toolName: i.toolName,
		session: i.session,
		abortSignal: i.abortSignal,
		baseUrl: stepWorkflowMetadata().url,
		token: r,
		authorizationResults: n,
		delegated: s.agentContext.delegated === !0,
		channel: workflowToolChannel(s.agentContext),
		sandbox: {
			...ownerFieldsOf(s.agentContext),
			sessionId: s.agentContext.sandbox.sessionId,
			state: s.agentContext.sandbox.state
		}
	};
	let l = {
		args: t.map((e) => e === i ? null : e),
		context: c,
		contextIndexes: t.flatMap((e, t) => e === i ? [t] : [])
	};
	return await a.call(o, l);
}
async function reconcileCompletedAuthorizations(e, t, n, r, i) {
	let a = new Set(i);
	for (let r of a) {
		let i = n.get(r);
		i !== void 0 && await reportAuthorization(e, t, i, `accepted`), n.delete(r);
	}
	for (let e = r.length - 1; e >= 0; e--) {
		let t = r[e];
		t !== void 0 && a.has(t.attemptId) && r.splice(e, 1);
	}
}
async function collectAuthorizationCallbacks(e) {
	let { authorizationResults: t, callback: n, challenges: r, ctx: i, pending: a, run: o } = e;
	for (let e of r) {
		let r = requireAttemptId(e);
		a.set(r.attemptId, r), await reportAuthorization(o, i.abortSignal, r);
		try {
			let e = await waitForCallback(n, r, i.abortSignal);
			t.push({
				name: r.name,
				instanceId: r.instanceId,
				attemptId: r.attemptId,
				hookUrl: r.hookUrl,
				principal: r.principal,
				resume: r.resume,
				callback: e
			});
		} catch (e) {
			throw i.abortSignal.aborted || await reportAuthorization(o, i.abortSignal, r, `failed`), e;
		}
	}
}
function requireAttemptId(e) {
	if (e.attemptId === void 0) throw Error(`Workflow authorization challenge "${e.name}" has no attempt id.`);
	return e;
}
async function reportPendingAsFailed(e, t, n) {
	for (let r of n.values()) await reportAuthorization(e, t, r, `failed`);
}
async function reportAuthorization(e, t, n, r) {
	let i = runSignIn(e.from, n, r);
	let a = createStepHook();
	try {
		await a.getConflict(), await withAbort(e.owner.send({
			kind: `request`,
			from: e.from,
			replyTo: a.token,
			request: {
				kind: `relay`,
				event: {
					kind: `subagent-interaction`,
					callId: e.from.callId,
					childSessionId: e.from.runId,
					subagentName: e.from.toolName,
					events: [i]
				}
			}
		}), t), await withAbort(a, t);
	} finally {
		await disposeHook(a);
	}
}
async function waitForCallback(e, t, n) {
	let r = e[Symbol.asyncIterator]();
	for (;;) {
		let e = await withAbort(r.next(), n);
		if (e.done) throw Error(`Authorization callback closed before sign-in completed.`);
		let i = readCallback(e.value, t);
		if (i !== void 0) return i;
	}
}
async function withAbort(e, t) {
	let abort;
	let n = new Promise((e, n) => {
		abort = () => n(t.reason ?? Error(`Workflow authorization cancelled.`)), t.addEventListener(`abort`, abort, { once: !0 }), t.aborted && abort();
	});
	try {
		return await Promise.race([e, n]);
	} finally {
		t.removeEventListener(`abort`, abort);
	}
}
function readCallback(e, t) {
	if (typeof e == `object` && e && `payloads` in e && Array.isArray(e.payloads)) for (let n of e.payloads) {
		let e = n?.authorizationCallback;
		if (e?.attemptId !== t.attemptId || e?.connectionName !== t.name) continue;
		let r = e.callback;
		if (!(typeof r?.method != `string` || typeof r.params != `object` || r.params === null || Array.isArray(r.params)) && Object.values(r.params).every((e) => typeof e == `string`) && (r.body === void 0 || typeof r.body == `string`)) return r;
	}
}
function runSignIn(e, t, n) {
	return n === void 0 ? relayEvent(`interaction.opened`, signInRequest(t, {
		prompt: `Sign in to ${t.name} to continue.`,
		subject: e.taskId === void 0 ? { turnId: e.turnId } : { taskId: e.taskId }
	})) : relayEvent(`interaction.settled`, {
		interactionId: signInInteractionId(t),
		outcome: n
	});
}
var SandboxConnectionPool = class {
	#e = /* @__PURE__ */ new Map();
	#t;
	#n;
	#r;
	#i = /* @__PURE__ */ new WeakMap();
	#a = 0;
	constructor(e = {}) {
		this.#t = e.idleMs ?? 6e4, this.#n = e.maxIdleConnections ?? 64, this.#r = e.now ?? (() => Date.now());
	}
	get size() {
		return this.#e.size;
	}
	reopen(e) {
		let t = this.#s(e);
		let n = this.#e.get(t);
		if (n !== void 0) {
			if (n.expiresAt <= this.#r() || n.pooling.isReusable?.() === !1) this.#e.delete(t);
			else return this.#o(t, n.pooling), n.pooling.reopen();
		}
	}
	remember(e, t) {
		let n = sandboxConnectionPooling(t);
		n !== void 0 && n.isReusable?.() !== !1 && this.#o(this.#s(e), n);
	}
	touch(e) {
		let t = this.#s(e);
		let n = this.#e.get(t);
		n !== void 0 && (n.pooling.isReusable?.() === !1 ? this.#e.delete(t) : this.#o(t, n.pooling));
	}
	discardSession(e) {
		let t = this.#i.get(e.provider);
		if (t === void 0) return;
		let n = `${t}\0${e.ownerNodeId}\0${e.sessionId}\0`;
		for (let e of this.#e.keys()) e.startsWith(n) && this.#e.delete(e);
	}
	clear() {
		this.#e.clear();
	}
	#o(e, t) {
		for (this.#e.delete(e), this.#e.set(e, {
			expiresAt: this.#r() + this.#t,
			pooling: t
		}); this.#e.size > this.#n;) {
			let e = this.#e.keys().next().value;
			if (e === void 0) break;
			this.#e.delete(e);
		}
	}
	#s(e) {
		return [
			this.#c(e.provider),
			e.ownerNodeId,
			e.sessionId,
			e.authScope,
			e.persisted.providerName,
			String(e.persisted.stateProtocolVersion),
			e.persisted.generation,
			JSON.stringify(e.persisted.state)
		].join(`\0`);
	}
	#c(e) {
		let t = this.#i.get(e);
		return t === void 0 && (t = this.#a++, this.#i.set(e, t)), t;
	}
};
const sandboxConnectionPool = new SandboxConnectionPool();
const activeSandboxConnections = /* @__PURE__ */ new Map();
function createKey(e) {
	return `${e.providerName}\0${e.sessionId}`;
}
function trackActiveSandboxConnection(e) {
	activeSandboxConnections.set(createKey(e), e.connection);
}
function untrackActiveSandboxConnection(e) {
	let t = createKey(e);
	(e.connection === void 0 || activeSandboxConnections.get(t) === e.connection) && activeSandboxConnections.delete(t);
}
async function shutdownActiveSandboxConnections(e) {
	sandboxConnectionPool.clear();
	let t = [...activeSandboxConnections.entries()];
	activeSandboxConnections.clear();
	let n = await Promise.allSettled(t.map(([, e]) => e.stop()));
	for (let [r, i] of n.entries()) if (i.status === `rejected`) {
		let n = t[r];
		e?.log?.(`failed to shut down sandbox "${n?.[0] ?? `unknown`}": ${toErrorMessage(i.reason)}`);
	}
}
function isToolSessionId(e) {
	return e.startsWith("tool_session_");
}
function validateToolSessionKey(e) {
	if (e.length === 0) return `The tool session key must not be empty.`;
	if (e.length > 512) return `The tool session key must be at most 512 characters.`;
}
function deriveToolSessionId(e) {
	let t = [
		`eve.tool-session.v1`,
		principalIdentity(e.current),
		e.key
	];
	e.forwardedBy !== void 0 && t.push(principalIdentity(e.forwardedBy));
	let n = JSON.stringify(t);
	return `tool_session_${createHash(`sha256`).update(n, `utf8`).digest(`hex`)}`;
}
const sandboxPreparedArtifactSchema = Fc.lazy(() => Fc.union([
	Fc.null(),
	Fc.boolean(),
	Fc.number(),
	Fc.string(),
	Fc.array(sandboxPreparedArtifactSchema),
	Fc.record(Fc.string(), sandboxPreparedArtifactSchema)
]));
const sandboxPreparedArtifactsManifestSchema = Fc.object({
	entries: Fc.array(Fc.object({
		artifact: sandboxPreparedArtifactSchema,
		nodeId: Fc.string().min(1),
		providerName: Fc.string().min(1)
	}).strict()),
	kind: Fc.literal("eve-sandbox-prepared-artifacts"),
	version: Fc.literal(2)
}).strict();
async function loadSandboxPreparedArtifact(e) {
	let t = (e.preparedArtifacts === void 0 ? e.compiledArtifactsSource === void 0 ? null : await loadSandboxPreparedArtifactsManifest(e.compiledArtifactsSource) : e.preparedArtifacts())?.entries.find((t) => t.nodeId === e.nodeId);
	if (t !== void 0 && t.providerName !== e.providerName) throw Error(`The prepared sandbox artifact for agent node "${e.nodeId}" was created with provider "${t.providerName}", but this process selects provider "${e.providerName}". The sandbox file must select the same provider during the build and at runtime, so a selection that reads the host, such as \`process.env\` or Docker availability, can disagree. Select one provider explicitly, or use DefaultSandbox, which records its choice when the sandbox is prepared. Then rebuild with \`eve build\`, or restart \`eve dev\`.`);
	return t?.artifact;
}
async function loadSandboxPreparedArtifactsManifest(e) {
	if (e.kind === `bundled`) return readBundledCompiledArtifacts()?.sandboxPreparedArtifacts ?? null;
	if (e.kind === `memory`) return e.sandboxPreparedArtifacts ?? null;
	let t = resolveRuntimeCompilerArtifactPaths(e.appRoot).sandboxPreparedArtifactsPath;
	try {
		return sandboxPreparedArtifactsManifestSchema.parse(JSON.parse(await readFile(t, `utf8`)));
	} catch (e) {
		if (e instanceof Error && `code` in e && e.code === `ENOENT`) return null;
		throw e;
	}
}
async function ensureDevelopmentSandboxesPrepared() {}
function isSandboxPreparedArtifact(e) {
	return e === null || typeof e == `boolean` || typeof e == `number` || typeof e == `string` ? !0 : Array.isArray(e) ? e.every(isSandboxPreparedArtifact) : typeof e == `object` && !!e && Object.values(e).every(isSandboxPreparedArtifact);
}
const pendingSandboxStarts = /* @__PURE__ */ new Map();
const log$6 = createLogger(`execution.sandbox`);
function idleStop(e, t) {
	let n = e.sandbox;
	if (n === null || isToolSessionId(t)) return;
	let r = owningSandboxDefinition(n);
	if (r.kind !== `independent`) return;
	let i = getSandboxEnvironmentRuntime(r.environment);
	let { idleTimeoutMs: a } = i;
	if (i.implementation.onSessionIdle !== void 0 && a !== !1) return {
		idleTimeoutMs: a,
		provider: i
	};
}
function sandboxIdleTimeoutMs(e, t, n) {
	let r = idleStop(e, t);
	if (r !== void 0 && recordedSandboxStopsIdle(r.provider, n)) return r.idleTimeoutMs;
}
async function ensureSandboxAccess(e) {
	let t = e.registry.sandbox;
	let n = t === null ? void 0 : owningSandboxDefinition(t);
	let r = resolvePersistedSandboxSessionState(e.state?.session, n?.kind === `independent` ? getSandboxEnvironmentRuntime(n.environment) : void 0);
	let i = /* @__PURE__ */ new Set();
	let a;
	let o;
	let s;
	let c;
	let l;
	let u = e.shutdownTracking ?? `session`;
	let d = e.appRoot ?? (e.compiledArtifactsSource === void 0 ? void 0 : getRuntimeCompiledArtifactsSandboxAppRoot(e.compiledArtifactsSource)) ?? process.cwd();
	let f = e.ownsSandbox === !1 ? void 0 : idleStop(e.registry, e.sessionId);
	let p = f?.idleTimeoutMs;
	let m = e.state?.running !== void 0;
	let h = m;
	let g = !1;
	let captured = () => h && f !== void 0 && recordedSandboxStopsIdle(f.provider, r) ? {
		session: r,
		running: { idleTimeoutMs: f.idleTimeoutMs }
	} : { session: r };
	if (t === null) return {
		async captureState() {
			return captured();
		},
		currentGeneration: () => null,
		async end() {},
		idleTimeoutMs: p,
		async get() {
			return null;
		},
		async open() {
			return null;
		},
		prepare() {},
		async release() {},
		sessionId: e.sessionId,
		async settle() {},
		async stop() {},
		async stopIdle() {}
	};
	let _ = owningSandboxDefinition(t);
	let v = t.inheritance?.nodeId ?? e.nodeId;
	async function disposeConnections() {
		let e = [...i];
		i.clear(), await Promise.all(e.map((e) => e()));
	}
	function poolKey(t, n) {
		return {
			authScope: e.pool.authScope,
			ownerNodeId: v,
			persisted: n,
			provider: t,
			sessionId: e.sessionId
		};
	}
	function discardPooled(t) {
		e.pool?.pool.discardSession({
			ownerNodeId: v,
			provider: t,
			sessionId: e.sessionId
		});
	}
	function providerContext(t) {
		let n = contextStorage.getStore() === void 0 ? {
			auth: {
				current: null,
				initiator: null
			},
			id: e.sessionId,
			turn: {
				id: t,
				sequence: 0
			}
		} : buildCallbackContext().session;
		return {
			kind: isToolSessionId(e.sessionId) ? `tool-session` : `session`,
			resolveProjectPath: (e) => resolve(d, e),
			session: {
				...n,
				id: e.sessionId
			},
			storagePath: resolveSandboxCacheDirectory(d)
		};
	}
	function activeDefinition() {
		if (_.kind !== `independent`) throw Error(`Sandbox "${_.logicalPath}" uses defineParentSandbox(), but this agent has no parent sandbox to share. Only a declared subagent can share its parent's sandbox. Give this agent its own sandbox with defineSandbox() and an exported environment.`);
		return _;
	}
	async function loadArtifact(t) {
		let n = await loadSandboxPreparedArtifact({
			compiledArtifactsSource: e.compiledArtifactsSource,
			nodeId: v,
			preparedArtifacts: e.preparedArtifacts,
			providerName: t.providerName
		});
		if (n === void 0) throw new SandboxTemplateNotProvisionedError({
			nodeId: v,
			providerName: t.providerName
		});
		return n;
	}
	async function open(t, n, i, o) {
		if (s !== void 0) throw Error("A sandbox definition can open only one sandbox. Call `environment.open()` once in the defineSandbox() selector and return that sandbox.");
		let c = activeDefinition();
		if (i !== c.environment) throw Error(`Sandbox "${c.logicalPath}" opened an environment other than the one it exports as \`environment\`. Call \`open()\` on the exported environment. A selector cannot open an environment created inside the selector or exported by another sandbox file.`);
		if (t !== getSandboxEnvironmentRuntime(c.environment)) throw Error(`Sandbox "${c.logicalPath}" selected a different provider.`);
		if (r !== null) throw Error(`Sandbox "${c.logicalPath}" already opened this session's sandbox. Call \`environment.open()\` once in the defineSandbox() selector and return that sandbox.`);
		let l = await loadArtifact(t);
		return s = (async () => {
			let i = await t.implementation.start(o, n, l);
			if (!isSandboxPreparedArtifact(i.state)) throw Error(`Sandbox provider "${t.providerName}" returned non-serializable session state.`);
			let a = await openSandbox(t, o, i.connection, i.state);
			return r = {
				generation: randomUUID(),
				providerName: t.providerName,
				state: i.state,
				stateProtocolVersion: t.stateProtocolVersion
			}, e.pool?.pool.remember(poolKey(t, r), i.connection), a;
		})().catch((e) => {
			throw s = void 0, e;
		}), a = await s, a.sandbox;
	}
	async function resumePersisted(t, n = f === void 0 || m) {
		if (r === null) throw Error(`Sandbox session state is missing.`);
		let i = getSandboxEnvironmentRuntime(activeDefinition().environment);
		if (r.providerName !== i.providerName) throw new SandboxSessionGoneError(`This session's sandbox was created by provider "${r.providerName}", but the agent now selects provider "${i.providerName}". eve cannot move a sandbox between providers, so the session continues in a fresh sandbox without the old sandbox's files.`);
		if (r.stateProtocolVersion !== i.stateProtocolVersion) throw new SandboxSessionGoneError(`Sandbox session state protocol ${r.stateProtocolVersion} is incompatible with provider "${i.providerName}" protocol ${i.stateProtocolVersion}.`);
		let o = snapshotValue(r.state);
		let c = n ? e.pool?.pool.reopen(poolKey(i, r)) : void 0;
		if (c !== void 0) s = openSandbox(i, t, c, o).catch((e) => {
			throw s = void 0, e;
		});
		else {
			n || discardPooled(i);
			let a = await loadArtifact(i);
			let c = r;
			s = i.implementation.resume(t, a, o).then(async (n) => {
				let r = await openSandbox(i, t, n, o);
				return e.pool?.pool.remember(poolKey(i, c), n), r;
			}).catch((e) => {
				throw s = void 0, e;
			});
		}
		return a = await s, track(a), a;
	}
	async function resolveOpened() {
		let t = activeDefinition();
		let n = getSandboxEnvironmentRuntime(t.environment);
		let i = providerContext(`sandbox-initialization`);
		if (i.kind === `tool-session` && n.implementation.toolSessions !== !0) throw new ToolSessionSandboxUnsupportedError(n.providerName);
		if (isEveDevEnvironment() && e.compiledArtifactsSource?.kind === `disk` && await /* @__PURE__ */ ensureDevelopmentSandboxesPrepared({
			compiledArtifactsSource: e.compiledArtifactsSource,
			nodeId: v,
			providerName: n.providerName
		}), r !== null) try {
			return await resumePersisted(i);
		} catch (t) {
			if (!SandboxSessionGoneError.is(t)) throw t;
			log$6.warn(`session sandbox is gone, starting a fresh one`, {
				error: t,
				providerName: r.providerName,
				sessionId: e.sessionId
			}), evictCachedRefs(e.sessionId), r = null;
		}
		let a = [
			d,
			v,
			e.sessionId
		].join(`\0`);
		let o = pendingSandboxStarts.get(a);
		for (; o !== void 0;) {
			if (r = await o, r !== null) return await resumePersisted(i, !0);
			o = pendingSandboxStarts.get(a);
		}
		let s = startOpened(i);
		let c = s.then(() => r, () => null);
		pendingSandboxStarts.set(a, c);
		try {
			return await s;
		} finally {
			pendingSandboxStarts.get(a) === c && pendingSandboxStarts.delete(a);
		}
	}
	async function startOpened(e) {
		let t = activeDefinition();
		try {
			let n = await runWithSandboxConstructorRuntime({ open: ({ environment: t, options: n, provider: r }) => open(r, n, t, e) }, async () => t.selector({ session: e.session }));
			if (a === void 0 || n !== a.sandbox) throw Error(`Sandbox "${t.logicalPath}" must return the sandbox it opens.`);
		} catch (e) {
			throw discardPooled(getSandboxEnvironmentRuntime(t.environment)), await disposeConnections().catch(() => void 0), await a?.close().catch(() => void 0), a = void 0, s = void 0, r = null, e;
		}
		return track(a), a;
	}
	function requireOpened() {
		return c === void 0 && (h = !0, c = resolveOpened().catch((e) => {
			throw c = void 0, e;
		})), c;
	}
	async function openSession() {
		return (await requireOpened()).sandbox;
	}
	let y = Promise.resolve();
	function enqueue(t) {
		let report = (t) => {
			log$6.warn(`background sandbox preparation failed; it runs again when it is needed`, {
				error: t,
				sessionId: e.sessionId
			});
		};
		y = y.then(async () => {
			try {
				await t();
			} catch {
				await t().catch(report);
			}
		});
	}
	function track(t) {
		u !== `none` && trackActiveSandboxConnection({
			connection: t,
			providerName: t.providerName,
			sessionId: e.sessionId
		});
	}
	function forgetOpened() {
		let e = a;
		return a = void 0, s = void 0, c = void 0, l = void 0, e;
	}
	function forgetSandbox(t) {
		forgetOpened(), o = void 0, untrackActiveSandboxConnection({
			providerName: t,
			sessionId: e.sessionId
		}), r = null, h = !1;
	}
	async function recordedProvider(t) {
		let n = r?.providerName === t.providerName && r.stateProtocolVersion === t.stateProtocolVersion ? snapshotValue(r.state) : null;
		return await resolveRecordedSandboxProvider(t, n, () => loadSandboxPreparedArtifact({
			compiledArtifactsSource: e.compiledArtifactsSource,
			nodeId: v,
			preparedArtifacts: e.preparedArtifacts,
			providerName: t.providerName
		}));
	}
	return {
		environment: _.kind === `independent` ? _.environment : void 0,
		idleTimeoutMs: p,
		sessionId: e.sessionId,
		async captureState() {
			return s !== void 0 && await s, captured();
		},
		currentGeneration() {
			if (r === null || _.kind !== `independent`) return null;
			let e = getSandboxEnvironmentRuntime(_.environment);
			return r.providerName !== e.providerName || r.stateProtocolVersion !== e.stateProtocolVersion ? null : r.generation ?? ``;
		},
		async delete(t) {
			if (e.ownsSandbox === !1) throw Error(`Only the owning session can delete this sandbox.`);
			await y;
			let n = await requireOpened();
			await disposeConnections(), await n.delete(t), forgetSandbox(n.providerName);
		},
		async end(t) {
			if (e.ownsSandbox === !1) return;
			g = !0, await y, c !== void 0 && await c.catch(() => void 0), await disposeConnections(), await a?.close().catch((t) => {
				log$6.warn(`failed to close a sandbox connection at session end`, {
					error: t,
					sessionId: e.sessionId
				});
			});
			let n = getSandboxEnvironmentRuntime(activeDefinition().environment);
			discardPooled(n);
			let r = await recordedProvider(n);
			try {
				await r?.implementation.onSessionEnd(providerContext(`sandbox-cleanup`), r.state, { reason: t });
			} finally {
				evictCachedRefs(e.sessionId);
			}
			forgetSandbox(n.providerName);
		},
		async get() {
			await y;
			let e = c;
			try {
				return await openSession();
			} catch (t) {
				if (e !== void 0 && e === l) return await openSession();
				throw t;
			}
		},
		markUnhealthy() {
			g = !0;
		},
		async open() {
			let e = c === void 0;
			let t = requireOpened();
			return e && (l = t), (await t).sandbox;
		},
		prepare(e) {
			enqueue(e === void 0 ? requireOpened : () => e(openSession));
		},
		async settle() {
			await y;
		},
		async release() {
			await y, c !== void 0 && await c.catch(() => void 0), await disposeConnections();
			let t = forgetOpened();
			if (e.pool !== void 0 && _.kind === `independent`) {
				let n = getSandboxEnvironmentRuntime(_.environment);
				g ? discardPooled(n) : t !== void 0 && r !== null && e.pool.pool.touch(poolKey(n, r));
			}
			o !== void 0 && u !== `session` && (untrackActiveSandboxConnection({
				connection: o,
				providerName: o.providerName,
				sessionId: e.sessionId
			}), o = void 0), t === void 0 || u === `session` && !t.closable || (untrackActiveSandboxConnection({
				connection: t,
				providerName: t.providerName,
				sessionId: e.sessionId
			}), await t.close());
		},
		async stop() {
			g = !0, await y;
			let t = await requireOpened();
			await t.stop(), h = !1, forgetOpened(), t.closable ? untrackActiveSandboxConnection({
				connection: t,
				providerName: t.providerName,
				sessionId: e.sessionId
			}) : o = t;
		},
		async stopIdle({ signal: e }) {
			if (f !== void 0) {
				discardPooled(f.provider);
				try {
					let t = await recordedProvider(f.provider);
					await t?.implementation.onSessionIdle?.(providerContext(`sandbox-idle`), t.state, { signal: e });
				} finally {
					discardPooled(f.provider);
				}
			}
		}
	};
	async function openSandbox(t, n, r, a) {
		let o = sandboxConnectionDisposal(r);
		let s;
		try {
			s = createConnectionSession(r, e.sessionId);
		} catch (t) {
			throw await o?.().catch(() => void 0), await r.close?.().catch((t) => {
				log$6.warn(`failed to close a sandbox connection eve could not use`, {
					error: t,
					sessionId: e.sessionId
				});
			}), t;
		}
		o !== void 0 && i.add(o);
		let c = shared(() => r.stop());
		let l = once(async () => await r.close?.());
		let u = {
			closable: r.close !== void 0,
			close: l,
			async delete(r) {
				g = !0, discardPooled(t);
				try {
					await o?.(), await l();
				} finally {
					try {
						await t.implementation.onSessionEnd(n, a, {
							signal: r?.signal,
							reason: `deleted`
						});
					} finally {
						evictCachedRefs(e.sessionId);
					}
				}
			},
			providerName: t.providerName,
			sandbox: withRuntimeSandboxLifecycle(s, (e) => u.delete(e), () => u.stop()),
			async stop() {
				g = !0, discardPooled(t);
				try {
					await c();
				} finally {
					await l();
				}
			}
		};
		return u;
	}
}
function shared(e) {
	let t;
	return () => t ??= e().finally(() => {
		t = void 0;
	});
}
function once(e) {
	let t;
	return () => t ??= e().catch((e) => {
		throw t = void 0, e;
	});
}
function parseNdjsonStream(e, t = (e) => e) {
	let n = new TextDecoder();
	let r = ``;
	let i;
	let a = !1;
	return new ReadableStream({
		start() {
			i = e().getReader();
		},
		async pull(e) {
			try {
				for (;;) {
					let { value: o, done: s } = await i.read();
					if (a) return;
					if (s) {
						r += n.decode();
						let i = r.trim();
						i.length > 0 && e.enqueue(t(JSON.parse(i))), e.close();
						return;
					}
					r += n.decode(o, { stream: !0 });
					let c = !1;
					for (let n = r.indexOf(`
`); n !== -1; n = r.indexOf(`
`)) {
						let i = r.slice(0, n).trim();
						r = r.slice(n + 1), i.length > 0 && (e.enqueue(t(JSON.parse(i))), c = !0);
					}
					if (c) return;
				}
			} catch (t) {
				if (a) return;
				e.error(t), await i.cancel(t).catch(() => {});
			}
		},
		async cancel(e) {
			a = !0, await i?.cancel(e);
		}
	});
}
function readSessionRecords(e, t) {
	return parseNdjsonStream(() => sessionLineStore(e).readable(e, t));
}
function readSessionEventStream(e, t, n) {
	let r = new AbortController();
	let i = streamSessionLines(e, {
		startIndex: t,
		signal: n === void 0 ? r.signal : AbortSignal.any([n, r.signal])
	});
	let a = createEventReader();
	return new ReadableStream({
		async pull(e) {
			for (;;) {
				let t = await i.next();
				if (t.done === !0) {
					e.close();
					return;
				}
				let { line: n, position: r } = t.value;
				if (n === void 0) continue;
				let o = a.read(n, r);
				if (o.length !== 0) {
					for (let t of o) e.enqueue(t);
					return;
				}
			}
		},
		async cancel() {
			r.abort(), await i.return(void 0);
		}
	});
}
function readSessionEventHistory(e, t, n) {
	let r = streamSessionEvents(e, {
		follow: !1,
		startIndex: t,
		signal: n
	});
	return new ReadableStream({
		async pull(e) {
			let t = await r.next();
			t.done ? e.close() : e.enqueue(t.value);
		},
		async cancel() {
			await r.return(void 0);
		}
	});
}
function readSessionRecordHistory(e, t, n) {
	let r = t ?? 0;
	let i = r >= 0 ? readSessionRecords(e, r) : void 0;
	let a;
	let o = 0;
	let s = -1;
	let c = !1;
	let l = !1;
	return new ReadableStream({
		async start() {
			try {
				s = await (n ?? readSessionStreamTailIndex(e)), c = !0;
			} catch (e) {
				throw c = !0, i?.cancel().catch(() => {}), e;
			}
			l ? i?.cancel().catch(() => {}) : (o = r < 0 ? Math.max(0, s + 1 + r) : r, o <= s ? a = (i ?? readSessionRecords(e, o)).getReader() : i?.cancel().catch(() => {}));
		},
		async pull(e) {
			if (a === void 0 || o > s) {
				e.close(), await a?.cancel().catch(() => {});
				return;
			}
			let { done: t, value: n } = await a.read();
			t ? e.close() : (e.enqueue(n), o += 1);
		},
		async cancel() {
			l = !0, a === void 0 ? c || await i?.cancel().catch(() => {}) : await a.cancel().catch(() => {});
		}
	});
}
async function readSessionStreamTailIndex(e) {
	return await sessionLineStore(e).tail(e);
}
async function readSessionStreamTailInfo(e) {
	let t = sessionLineStore(e);
	if (t.tailInfo !== void 0) return await t.tailInfo(e);
	let [n, r] = await Promise.all([t.tail(e), t.streamVersion?.(e)]);
	return {
		streamVersion: r,
		tailIndex: n
	};
}
async function assertSessionHistoryReadable(e) {
	await sessionLineStore(e).assertReadable(e);
}
async function readSessionStreamVersion(e) {
	return await sessionLineStore(e).streamVersion?.(e);
}
async function* streamSessionLines(e, t = {}) {
	let { follow: n = !0, signal: r } = t;
	let i = t.startIndex ?? 0;
	if (r?.aborted) return;
	let a;
	let o = i;
	if (!n || i < 0) {
		if (a = await readSessionStreamTailIndex(e), r?.aborted) return;
		i < 0 && (o = Math.max(0, a + 1 + i));
	}
	if (!n && a !== void 0 && o > a) return;
	let s = readSessionRecords(e, o).getReader();
	let cancel = () => void s.cancel(r?.reason).catch(() => {});
	r?.addEventListener(`abort`, cancel, { once: !0 });
	try {
		let e = o;
		for (; !r?.aborted;) {
			let { done: t, value: r } = await s.read();
			if (t || (yield {
				line: isStoredLine(r) ? r : void 0,
				position: e,
				record: r
			}, !n && a !== void 0 && e >= a)) return;
			e += 1;
		}
	} finally {
		r?.removeEventListener(`abort`, cancel), await s.cancel().catch(() => {}), s.releaseLock();
	}
}
async function* streamSessionEvents(e, t = {}) {
	let n = createEventReader();
	let r;
	for await (let { line: i, position: a, record: o } of streamSessionLines(e, t)) {
		r === void 0 && isV26Line(o) && (r = createV26HistoryReader(), a > 0 && await readV26Prefix(r, e, a, t.signal));
		let s = r === void 0 ? i : r.read(o, a);
		s !== void 0 && (yield* n.read(s, a));
	}
}
async function readV26Prefix(e, t, n, r) {
	for await (let { position: i, record: a } of streamSessionLines(t, {
		follow: !1,
		signal: r,
		startIndex: 0
	})) {
		if (i >= n) return;
		e.read(a, i);
	}
}
function identifyCommand(e) {
	if (e.kind !== `send` || e.delivery !== void 0) return e;
	let t = e.caller === void 0 ? e.schedule === void 0 ? `http` : `schedule` : `subagent`;
	return {
		...e,
		delivery: createChannelDeliveryMetadata({
			channelKind: t,
			channelName: t,
			requestId: e.requestId
		})
	};
}
function activeCommandResult(e, t) {
	return e.kind === `reset` ? {
		previousSessionId: t,
		status: `reset`
	} : e.kind === `send` && e.delivery !== void 0 ? {
		sessionId: t,
		status: `accepted`,
		deliveryId: e.delivery.deliveryId
	} : {
		sessionId: t,
		status: `accepted`
	};
}
function inactiveCommandResult(e) {
	return e.kind === `send` ? { status: `session_not_active` } : e.kind === `cancel` ? { status: `no_active_turn` } : { status: `no_active_session` };
}
function namespaceOf(e) {
	return `eve.child.${e}`;
}
async function recordRemoteChildBinding(e, t) {
	let n = Ba(e).getWritable({ namespace: namespaceOf(t.childSessionId) }).getWriter();
	try {
		await n.write(t);
	} finally {
		n.releaseLock();
	}
}
async function readRemoteChildBinding(e, t) {
	let n = readInProcessRemoteBinding(e, t);
	if (n !== void 0) return n;
	let r = Ba(e).getReadable({ namespace: namespaceOf(t) });
	try {
		if (await r.getTailIndex() < 0) return;
		let e = r.getReader();
		let n = await e.read();
		return e.releaseLock(), n.done ? void 0 : parseBinding(n.value, t);
	} finally {
		await r.cancel().catch(() => {});
	}
}
function parseBinding(e, t) {
	if (!isObject(e)) return;
	let { callId: n, dynamicBinding: r, earlierProtocol: i, name: a, resolverId: o, streamPath: s, url: c } = e;
	if (typeof n != `string` || typeof a != `string` || typeof s != `string` || typeof c != `string`) return;
	let l = {
		callId: n,
		childSessionId: t,
		name: a,
		streamPath: s,
		url: c
	};
	return typeof o == `string` && (l.resolverId = o), r !== void 0 && (l.dynamicBinding = r), typeof i == `number` && (l.earlierProtocol = i), l;
}
const WORKFLOW_STEP = Symbol.for(`eve.workflowStep`);
function runInWorkflowStep(e) {
	return withContextScopeValue(WORKFLOW_STEP, !0, e);
}
function mountedStateKeyName(e, t) {
	return `eve:mount.v1:${encodeURIComponent(e)}:${encodeURIComponent(t)}`;
}
const log$5 = createLogger(`context.serialize`);
const STATE_LAYOUT_KEY = `eve.stateLayout`;
const AGENT_FIELDS = /* @__PURE__ */ new Set(["eve.bundle", "eve.sessionAgent"]);
function serializeContext(e) {
	let t = {};
	let n = !1;
	for (let [r, i] of e.entries()) try {
		if (r.name === SessionAgentKey.name) {
			let [e, r] = writeAgentReference(i.reference);
			t[e] = r, n = !0;
			continue;
		}
		t[r.name] = r.codec ? r.codec.serialize(i) : i;
	} catch (e) {
		throw logError(log$5, `failed to serialize context key`, e, { key: r.name }), e;
	}
	return (n || Object.keys(t).some((e) => e.startsWith(`eve:mount.`))) && (t[STATE_LAYOUT_KEY] = 1), t;
}
async function deserializeContext(e) {
	let t = e;
	let n = new ContextContainer();
	if (t[STATE_LAYOUT_KEY] !== void 0 && t[STATE_LAYOUT_KEY] !== 1 || t[STATE_LAYOUT_KEY] === void 0 && Object.keys(t).some((e) => t[e] !== void 0 && e.startsWith(`eve:mount.`))) throw new IncompatibleStateLayoutError();
	let r = readAgentReference(t);
	if (r !== void 0) {
		let e = await resolveSessionAgent(r);
		e.compiled !== void 0 && t[STATE_LAYOUT_KEY] === void 0 && (t = await adoptLegacyStateLayout(t, e.compiled)), n.set(SessionAgentKey, e);
	}
	for (let [e, r] of Object.entries(t)) {
		if (r === void 0 || AGENT_FIELDS.has(e) || e === STATE_LAYOUT_KEY) continue;
		let t = resolveKey(e);
		if (t === void 0) log$5.warn(`dropping unknown context key during deserialization`, { key: e });
		else try {
			n.set(t, t.codec ? await t.codec.deserialize(r, n) : r);
		} catch (t) {
			throw logError(log$5, `failed to deserialize context key`, t, { key: e }), t;
		}
	}
	return n;
}
async function adoptLegacyStateLayout(e, t) {
	let n = await loadCompiledManifest({ compiledArtifactsSource: t.compiledArtifactsSource });
	let r = [n, ...n.subagents.map((e) => e.agent)].flatMap((e) => e.extensionMounts);
	let i = {};
	for (let [t, n] of Object.entries(e)) {
		if (n === void 0) continue;
		if (AGENT_FIELDS.has(t) || resolveKey(t) !== void 0) {
			i[t] = n;
			continue;
		}
		let e = r.flatMap((e) => {
			let n = `${legacyPackageStateNamespace(e.packageName)}.`;
			if (!t.startsWith(n)) return [];
			let r = mountedStateKeyName(e.mountId, t.slice(n.length));
			return resolveKey(r) === void 0 ? [] : [r];
		});
		if (e.length > 1 || e.length === 0 && t.startsWith(`eve.`)) throw new IncompatibleStateLayoutError(t);
		i[e[0] ?? t] = n;
	}
	return i;
}
function legacyPackageStateNamespace(e) {
	return e.replace(/^@/, ``).replace(/[^a-zA-Z0-9._-]+/g, `-`).replace(/^-+|-+$/g, ``) || `extension`;
}
var IncompatibleStateLayoutError = class extends Error {
	constructor(e) {
		super(`Incompatible context state layout${e === void 0 ? `` : ` for key "${e}"`}. This deployment cannot read the saved state. Continue this session on its original deployment or start a new session.`), this.name = `IncompatibleStateLayoutError`;
	}
};
const log$4 = createLogger(`channel.instrumentation`);
function buildChannelInstrumentationProjection(e) {
	let { adapter: t, channelName: n, existingKind: r } = e;
	return {
		channelType: getAdapterKind(t),
		kind: resolveKind({
			adapter: t,
			channelName: n,
			existingKind: r
		}),
		metadata: resolveMetadata(t)
	};
}
function resolveKind(e) {
	let { adapter: t, channelName: n, existingKind: r } = e;
	if (r !== void 0) return r;
	if (n !== void 0 && n.length > 0) return `channel:${n}`;
	let i = getAdapterKind(t);
	return isInstrumentationChannelKind(i) ? i : `channel:${i}`;
}
function resolveMetadata(e) {
	let t = e.instrumentation?.metadata;
	if (t === void 0) return {};
	let { audience: n, ...r } = resolveInstrumentationProjection({
		invoke: () => t(e.state),
		log: log$4,
		source: getAdapterKind(e)
	}) ?? {};
	return r;
}
function setChannelContext(e, t, n = {}) {
	let r = e.get(ChannelInstrumentationKey);
	let i = buildChannelInstrumentationProjection({
		adapter: t,
		channelName: n.channelName,
		existingKind: r?.kind
	});
	e.set(ChannelKey, t), e.set(ChannelInstrumentationKey, {
		...i,
		metadata: t.instrumentation?.metadata === void 0 && r !== void 0 ? r.metadata : i.metadata
	});
}
function resolveAudience(e, t) {
	return normalize(e, t);
}
function normalize(e, t) {
	let n = e.instrumentation?.audience;
	if (n === void 0) return `unknown`;
	try {
		let e = n(t);
		return isThenable(e) ? (console.warn(`ignoring channel audience classifier because it returned a Promise`), Promise.resolve(e).catch(() => void 0), `unknown`) : normalizeChannelAudience(e);
	} catch {
		return console.warn(`ignoring channel audience classifier after failure`), `unknown`;
	}
}
function resolveSpace(e) {
	let t = e.instrumentation?.space;
	if (t !== void 0) try {
		let n = t({ state: e.state });
		if (isThenable(n)) {
			console.warn(`ignoring channel space projection because it returned a Promise`), Promise.resolve(n).catch(() => void 0);
			return;
		}
		return normalizeConversationSpace(n);
	} catch {
		console.warn(`ignoring channel space projection after failure`);
		return;
	}
}
function buildConversationContext(e, t) {
	let n = Object.hasOwn(e, `audienceAuth`) ? e.audienceAuth ?? null : e.auth;
	let r = buildChannelInstrumentationProjection({
		adapter: e.adapter,
		channelName: e.channelName
	});
	let i = {
		kind: normalizeInstrumentationChannelKind(r.kind),
		name: e.channelName
	};
	let a = e.inheritedConversation;
	let o = readForwardedTraceAssertion(e.parentTraceContext?.forwardedTracePolicy);
	let s = o?.originAudience ?? a?.audience ?? resolveAudience(e.adapter, {
		state: e.adapter.state,
		caller: toAudienceCaller(n),
		channel: i,
		environment: t
	});
	let c = a === void 0 ? resolveSpace(e.adapter) : a.space;
	return {
		...resolveConversationContext(void 0, {
			channelKind: r.kind,
			environment: t,
			forwardedTracePolicy: o,
			principalType: n?.principalType
		}),
		audience: s,
		channel: i,
		...c !== void 0 && { space: c }
	};
}
function toAudienceCaller(e) {
	return e == null || e.principalType === `anonymous` ? { type: `anonymous` } : {
		type: `principal`,
		principal: {
			attributes: e.attributes,
			authenticator: e.authenticator,
			kind: e.principalType
		}
	};
}
function buildRunContext(e) {
	let { agent: t, run: n } = e;
	let r = new ContextContainer();
	let i = n.auth;
	let a = readConversationId(n.conversationId);
	if (a !== void 0 && r.set(ConversationIdKey, a), r.set(SessionAgentKey, t), setChannelContext(r, n.adapter, { channelName: n.channelName }), r.set(ConversationContextKey, buildConversationContext(n, resolveInstrumentationEnvironment())), n.parent === void 0 || n.traceRoot?.kind === `own`) {
		let e = deriveSessionTitle(n.title ?? n.input.message);
		e !== void 0 && r.set(SessionTitleKey, e);
	}
	if (n.channelMetadata !== void 0) {
		let e = r.get(ChannelInstrumentationKey);
		r.set(ChannelInstrumentationKey, {
			channelType: e?.channelType ?? n.channelMetadata.channelType,
			kind: e?.kind ?? n.channelMetadata.kind,
			metadata: n.channelMetadata.metadata
		});
	}
	n.continuationToken !== void 0 && (r.set(ContinuationTokenKey, n.continuationToken), r.set(ContinuationHookTokensKey, [n.continuationToken]));
	let o = n.schedule?.occurrenceId ?? contextStorage.getStore()?.get(OccurrenceIdKey);
	o !== void 0 && r.set(OccurrenceIdKey, o), r.set(AuthKey, i), n.steeredBy !== void 0 && n.steeredBy.length > 0 && r.set(SteeredByKey, n.steeredBy), n.toolStubs !== void 0 && r.set(ToolStubsKey, n.toolStubs), (n.initiatorAuth !== void 0 || n.input.message !== void 0) && r.set(InitiatorAuthKey, n.initiatorAuth ?? i), e.dynamicSubagentAgentConfig !== void 0 && r.set(DynamicSubagentAgentConfigKey, e.dynamicSubagentAgentConfig), e.agentSessionRuntimeOverrides !== void 0 && r.set(AgentSessionRuntimeOverridesKey, e.agentSessionRuntimeOverrides), n.capabilities !== void 0 && r.set(CapabilitiesKey, n.capabilities), n.requestId !== void 0 && r.set(ChannelRequestIdKey, n.requestId);
	let s = n.schedule?.instance ?? contextStorage.getStore()?.get(ScheduleInstanceKey);
	s !== void 0 && r.set(ScheduleInstanceKey, s);
	let c = n.schedule?.definition ?? contextStorage.getStore()?.get(ScheduleIdKey);
	return c !== void 0 && r.set(ScheduleIdKey, c), n.delivery !== void 0 && r.set(ChannelDeliveryKey, n.delivery), n.callback !== void 0 && r.set(SessionCallbackKey, n.callback), n.callback !== void 0 && n.earlierCallerProtocol !== void 0 && r.set(EarlierRemoteCallerKey, n.earlierCallerProtocol), n.parent !== void 0 && r.set(ParentSessionKey, n.parent), n.traceRoot !== void 0 && r.set(TraceRootKey, n.traceRoot), n.parentTraceContext !== void 0 && r.set(ParentTraceContextKey, n.parentTraceContext), r;
}
async function prepareInitialEntry(e, t, n) {
	validateDeliveryIdempotencyKey(t.idempotencyKey), t.input.message !== void 0 && t.delivery === void 0 && (t = {
		...t,
		delivery: createChannelDeliveryMetadata({
			channelKind: t.adapter.kind,
			channelName: t.channelName ?? t.adapter.kind,
			requestId: t.requestId
		})
	});
	let r = t.continuationConflictCommand;
	r !== void 0 && r.delivery === void 0 && (t = {
		...t,
		continuationConflictCommand: {
			...r,
			delivery: t.delivery
		}
	});
	let i = e.agent ?? await loadCompiledSessionAgent({
		compiledArtifactsSource: e.compiledArtifactsSource,
		nodeId: e.nodeId
	});
	assertDynamicSubagentConfigSelected(i.compiled?.turnAgent.configResolver, e.dynamicSubagentAgentConfig);
	let a = i.compiled?.graph;
	a !== void 0 && t.toolStubs !== void 0 && t.toolStubs.rootSessionId === void 0 && validateToolStubTargets(t.toolStubs.rules, a);
	let o = buildRunContext({
		agent: i,
		agentSessionRuntimeOverrides: e.agentSessionRuntimeOverrides,
		dynamicSubagentAgentConfig: e.dynamicSubagentAgentConfig,
		run: t
	});
	n !== void 0 && o.set(SessionPredecessorKey, n);
	let s = initializeSessionInstrumentation({
		agentName: i.id,
		ctx: o
	});
	let c = agentLimits(i, o)?.sessionTimeoutMs;
	let l = i.settings.retention ?? (s.action === `record` && s.recordInputs && s.recordOutputs ? void 0 : 0);
	let u = serializeContext(o);
	let d = {
		idempotencyKey: t.idempotencyKey,
		kind: `initial`,
		input: t.input,
		serializedContext: u
	};
	return t.continuationConflictCommand !== void 0 && (d.continuationConflictCommand = t.continuationConflictCommand), c !== void 0 && (d.sessionTimeoutMs = c), l !== void 0 && (d.retention = l), {
		agent: i,
		entry: d,
		input: t,
		serializedContext: u
	};
}
function admitDeliveries(e, t = {}) {
	let { start: n } = t;
	return commitOf([...n === void 0 ? [] : [fact(`session.started`, n)], ...e.flatMap(({ ignored: e, recorded: t, ...n }) => [...t === !0 ? [] : [fact(`delivery.admitted`, n)], ...e === void 0 ? [] : [fact(`delivery.settled`, {
		deliveryId: n.deliveryId,
		outcome: `ignored`,
		reason: e.reason
	})]])]);
}
function admitControl(e, t, n = {}) {
	return commitOf([controlAdmitted(e, t), ...n.applied === !0 ? [deliveryApplied(e.deliveryId)] : []]);
}
function settleControl(e) {
	return commitOf(controlSettled(e));
}
function failInterruptedControl(e, t, n) {
	return commitOf([...n.recorded ? [] : [controlAdmitted(e, t)], fact(`delivery.settled`, {
		deliveryId: e.deliveryId,
		outcome: `failed`,
		reason: `${t}-interrupted`
	})]);
}
function settleDelivery(e, t, n) {
	return commitOf([fact(`delivery.settled`, {
		deliveryId: e,
		outcome: t,
		reason: n
	})]);
}
function endSession(e, t) {
	return commitOf(sessionEndedFacts(e, t));
}
function userPartsOf(e) {
	return typeof e == `string` ? [{
		kind: `text`,
		text: e
	}] : e.map((e) => e.type === `text` ? {
		kind: `text`,
		text: e.text
	} : {
		kind: `file`,
		...describeFilePart(e.data, e.mediaType, e.filename)
	});
}
function planAdmission(e) {
	let { delivery: t } = e;
	let n = [];
	let r = [];
	let i = principalOf(t.auth);
	for (let { input: a, payload: o } of e.payloads) {
		let s = t.payloads.indexOf(o);
		let c = t.deliveryMetadata?.find((e) => e.payloadIndex === s);
		if (c === void 0) throw Error(`Session delivery has no identity. Assign delivery metadata at dispatch before admission.`);
		let l = c.deliveryId;
		let u = defined({
			channel: c.channelKind ?? e.channelKind,
			hook: c.hook,
			scheduleId: t.schedule?.definition
		});
		let d = e.status?.(l);
		if (a === void 0) {
			d !== `settled` && n.push({
				deliveryId: l,
				ignored: {},
				principal: i,
				recorded: d !== void 0,
				source: u
			});
			continue;
		}
		d === void 0 && n.push({
			deliveryId: l,
			principal: i,
			source: u
		});
		let f = defined({
			deliveryId: l,
			history: (a.history?.length ?? 0) > 0 ? toImportedHistoryMessages(a.history) : void 0,
			parts: a.message === void 0 ? [] : userPartsOf(a.message)
		});
		let { answers: p, ...m } = a;
		r.push(p === void 0 || p.length === 0 ? {
			...m,
			deliveries: [f]
		} : {
			...m,
			answers: p.map((e, t) => defined({
				interactionId: e.interactionId,
				optionId: e.optionId,
				text: e.text,
				deliveryId: l,
				responseId: `response_${l}_${String(t)}`
			})),
			deliveries: [f]
		});
	}
	return {
		deliveries: n,
		inputs: r
	};
}
function principalOf(e) {
	if (e != null) return defined({
		id: e.principalId,
		issuer: e.issuer,
		type: e.principalType
	});
}
async function createLineCommitter() {
	let e = checksSessionEvents() ? (await import("./_51.mjs")).schemaViolation : void 0;
	let t;
	return {
		commit(n, r, i, a = (/* @__PURE__ */ new Date()).toISOString()) {
			e !== void 0 && (t ??= createStreamChecker({
				seed: n,
				validate: e
			}));
			let o = linesOf(cascade(n, eventsOf(r)), a).map((e, t) => ({
				bytes: encodeLineBytes(e),
				line: e,
				position: i + t
			}));
			for (let { line: e, position: n } of o) {
				let r = t?.check(e, n) ?? [];
				if (r.length !== 0) throw t = void 0, Error(`Session event contract: ${r.map((e) => `${e.rule} at ${e.position}:${e.index ?? `progress`}: ${e.message}`).join(`; `)}`);
			}
			return o;
		},
		reset() {
			t = void 0;
		}
	};
}
var SessionHooksReleaseTimeoutError = class extends Error {
	name = `SessionHooksReleaseTimeoutError`;
	constructor(e) {
		super(`Timed out waiting for session "${e}" to release its inboxes.`);
	}
};
async function waitForSessionHooksRelease(e, t) {
	await Promise.all([...new Set(e)].map((e) => waitForHookRelease(sessionInboxHookToken(e), t)));
}
async function waitForHookRelease(e, t) {
	let n = Date.now() + 3e4;
	for (;;) {
		if (!await servesSession(e, t)) return;
		if (Date.now() >= n) throw new SessionHooksReleaseTimeoutError(t.sessionId);
		await new Promise((e) => setTimeout(e, 20));
	}
}
async function servesSession(e, t) {
	let n = await findSessionHookHolder(e);
	if (n === void 0) return !1;
	try {
		return requireSessionId(await n.metadata) === t.sessionId;
	} catch {}
	return n.runId === t.ownerRunId;
}
const log$3 = createLogger(`execution.session-inbox`);
function strandedEndPolicy(e) {
	return `stranded-${e}`;
}
async function endStrandedSession(e, t, n, r) {
	if (n === `reset` && r === void 0) throw Error(`A stranded reset requires its control delivery identity.`);
	let i = typeof t == `string` ? await resolveStrandedSessionId(e) : t.sessionId;
	let { ownerRunId: a } = e;
	let o = await Wt();
	await assertStillServesSession(i, a);
	let s = await listOwnedSessionTokens(o, a);
	return await publishTerminalEvent(i, n, r), await cancelRuns(o, [a, i], `Session ended: its deployment was retired`), await waitForSessionHooksRelease([
		sessionCommandHookToken(i),
		logicalSessionToken(t),
		...s
	], {
		ownerRunId: a,
		sessionId: i
	}), log$3.warn(`Reset stranded session`, {
		currentEveVersion: resolveInstalledPackageInfo().version,
		previousEveVersion: e.eveVersion ?? `unknown`,
		previousSessionId: i,
		trigger: n
	}), i;
}
async function assertStillServesSession(e, t) {
	let n = await findSessionHookHolder(sessionInboxHookToken(sessionCommandHookToken(e)));
	if (n !== void 0 && n.runId !== t) throw Error(`Session "${e}" changed owners while it was being reset. Nothing was ended; retry the request.`);
}
async function publishTerminalEvent(e, t, n) {
	let r = await readRecordedView(e);
	if (r === void 0) return;
	let i = Ba(e).getWritable().getWriter();
	let a = (async () => {
		let e = endSession({ view: r }, {
			cause: n === void 0 ? { policy: strandedEndPolicy(t) } : void 0,
			control: n === void 0 ? void 0 : {
				deliveryId: n.deliveryId,
				principal: principalOf(n.auth)
			},
			error: {
				code: `session_stranded`,
				message: `This session is no longer available.`
			},
			outcome: `failed`
		});
		let a = (await createLineCommitter()).commit(r, e, r.position);
		for (let { bytes: e } of a) await i.write(e);
		return await i.close(), !0;
	})();
	a.catch(() => {});
	let o;
	let s = new Promise((e) => {
		o = setTimeout(() => e(!1), 5e3);
	});
	try {
		await Promise.race([a, s]) || log$3.warn(`Timed out finishing the stranded session stream`, { sessionId: e });
	} catch (t) {
		log$3.warn(`Could not finish the stranded session stream`, {
			error: t,
			sessionId: e
		});
	} finally {
		clearTimeout(o), i.releaseLock();
	}
}
async function readRecordedView(e) {
	let t = emptySessionView();
	let n = new AbortController();
	let r = (async () => {
		for await (let r of streamSessionEvents(e, {
			follow: !1,
			signal: n.signal
		})) foldReceivedEvent(t, r);
	})();
	r.catch(() => {});
	let i;
	let a = new Promise((e) => {
		i = setTimeout(() => e(!1), 3e4);
	});
	let o;
	try {
		o = !await Promise.race([r.then(() => !0), a]);
	} catch (t) {
		log$3.warn(`Could not read the stranded session history`, {
			error: t,
			sessionId: e
		});
		return;
	} finally {
		clearTimeout(i);
	}
	if (o) n.abort(), log$3.warn(`Timed out reading the stranded session history`, { sessionId: e });
	else return t;
}
async function cancelRuns(e, t, n) {
	for (let r of new Set(t)) try {
		await _a(e, r, { cancelReason: n });
	} catch (e) {
		if (!isRunInactive(e)) throw e;
	}
}
async function resolveStrandedSessionId(e) {
	let { attributes: t, runId: n } = e.ownerRun;
	let r = t["$eve.session"];
	if (r !== void 0) return r;
	if (e.hook !== void 0) try {
		return requireSessionId(await e.hook.metadata);
	} catch {}
	if (t["$eve.type"] !== void 0) return n;
	throw Error(`Cannot reset stranded session owner run "${n}": it does not record which session it serves. Cancel the run directly.`);
}
async function listOwnedSessionTokens(e, t) {
	let n = [];
	let r;
	for (let i = 0; i < 10; i++) {
		let i = await e.hooks.list({
			pagination: {
				cursor: r,
				limit: 100
			},
			resolveData: `none`,
			runId: t
		});
		for (let e of i.data) {
			let t = logicalSessionInboxToken(e.token);
			t !== void 0 && n.push(t);
		}
		if (!i.hasMore || i.cursor === null) break;
		r = i.cursor;
	}
	return n;
}
async function findOwnerHook(e) {
	try {
		return await he(subscriptionHookToken(e));
	} catch (e) {
		if (P.is(e)) return;
		throw e;
	}
}
async function resumeOwner(e, t) {
	try {
		return await _e(subscriptionHookToken(e), t), !0;
	} catch (e) {
		if (P.is(e)) return !1;
		throw e;
	}
}
async function resumeKey(e, t, n) {
	let r = subscriptionKeyHookToken(e, t);
	try {
		let { runId: e } = await he(r);
		return await _e(r, n), e;
	} catch (e) {
		if (P.is(e)) return;
		throw e;
	}
}
async function readFirstPublished(e, t, n) {
	let r = Ba(e).getReadable({ namespace: t }).getReader();
	let i = AbortSignal.any([AbortSignal.timeout(9e4), ...n === void 0 ? [] : [n]]);
	let a = new Promise((e) => {
		let abort = () => e({ abandoned: !0 });
		i.aborted ? abort() : i.addEventListener(`abort`, abort, { once: !0 });
	});
	try {
		let e = await Promise.race([r.read(), a]);
		return `abandoned` in e ? { kind: `abandoned` } : e.value === void 0 ? { kind: `ended` } : {
			kind: `value`,
			value: e.value
		};
	} finally {
		await r.cancel().catch(() => {});
	}
}
async function readPublishedOutcome(e, t, n) {
	let r = await readFirstPublished(e, t, n);
	if (r.kind === `ended`) throw Error(`Event handler ended before subscribing.`);
	return r.kind === `value` ? r.value : void 0;
}
async function readPublishedOutcomeNow(e, t) {
	let n = Ba(e).getReadable({ namespace: t });
	let r = await n.getTailIndex();
	return await n.cancel().catch(() => {}), r < 0 ? void 0 : readPublishedOutcome(e, t);
}
async function bindingContext(e, t) {
	let n = new ContextContainer({ localDevRequest: void 0 });
	return n.set(SessionAgentKey, await compiledSessionAgent(t)), n.set(AuthKey, e.auth), e.traceSeed !== void 0 && n.set(SessionTraceSeedKey, e.traceSeed), n.set(SessionIdKey, e.sessionId), serializeContext(n);
}
async function startSubscriptionOwner(e, t, n) {
	let i = await readPublishedOutcome((await startWorkflowOnCurrentDeployment(subscriptionWorkflowReference, [{
		binding: e,
		serializedContext: await bindingContext(e, t)
	}])).runId, "eve.subscription.outcome", n);
	if (i !== void 0 && `ownerRunId` in i && (i = await readPublishedOutcome(i.ownerRunId, "eve.subscription.outcome", n)), i !== void 0 && `ownerRunId` in i) throw Error(`Subscription ownership did not resolve.`);
	if (i !== void 0) {
		if (`error` in i) throw Object.assign(Error(i.error), { status: i.status });
		return i.opened;
	}
}
async function findSubscriptionOwner(e) {
	let t = await findOwnerHook(e);
	if (t === void 0) return;
	let n = await readPublishedOutcomeNow(t.runId, "eve.subscription.outcome");
	if (n === void 0 || `opened` in n) return {
		binding: await t.metadata,
		opened: n?.opened
	};
}
function retireSubscriptionOwner(e) {
	return resumeOwner(e, { kind: `retire` });
}
async function eventFrom(e, t) {
	return {
		...e,
		origin: {
			deploymentId: await resolveCurrentWorkflowDeploymentId(),
			compiledArtifactsSource: t
		}
	};
}
async function emitSubscriptionEvent(e, t, n, r) {
	return await resumeKey({
		kind: `channel`,
		name: e
	}, t, {
		kind: `emit`,
		event: await eventFrom(n, r)
	}) !== void 0;
}
async function deliverSubscriptionEvent(e, t, n, r) {
	let i = await findOwnerHook(e);
	if (i === void 0) return !1;
	let a = sourceRef((await i.metadata).source);
	return a.kind !== t.kind || a.name !== t.name ? !1 : resumeOwner(e, {
		kind: `delivery`,
		event: await eventFrom(n, r)
	});
}
const workflowLineStore = {
	readable: (e, t) => Ba(e).getReadable({ startIndex: t }),
	async tail(e) {
		return (await workflowLineStore.tailInfo(e)).tailIndex;
	},
	async tailInfo(e) {
		let t = Ba(e).getReadable();
		try {
			let [n, r] = await Promise.all([workflowLineStore.streamVersion(e), t.getTailIndex()]);
			return {
				streamVersion: n,
				tailIndex: r
			};
		} finally {
			await t.cancel().catch(() => {});
		}
	},
	async assertReadable(e) {
		let t = await (await Wt()).runs.get(e, { resolveData: `none` });
		if (t.expiredAt !== void 0 && t.expiredAt.getTime() <= Date.now()) throw new R(`Session history is no longer available.`, e, t.status, t.expiredAt);
	},
	async streamVersion(e) {
		let t = await (await Wt()).runs.get(e, { resolveData: `none` });
		if (t.expiredAt !== void 0 && t.expiredAt.getTime() <= Date.now()) throw new R(`Session history is no longer available.`, e, t.status, t.expiredAt);
		return resolveSessionStreamVersion(t.attributes);
	}
};
const workflowHost = {
	name: `workflow`,
	deliver: async (e, t) => {
		`hook` in e ? await _e(e.hook, t) : `session` in e ? await resumeSessionInbox(e.session, t) : await resumeSignInCallback(e.signIn, t);
	},
	runStatus: async (e) => await Ba(e).status,
	cancelRun: async (e, t) => {
		await _a(await Wt(), e, { cancelReason: t });
	},
	lineStore: workflowLineStore,
	createRuntime: (e) => createWorkflowRuntime(e),
	subscriptions: {
		start: (e, t, n) => startSubscriptionOwner(e, t, n),
		find: (e) => findSubscriptionOwner(e),
		retire: (e) => retireSubscriptionOwner(e),
		emit: (e, t, n, r) => emitSubscriptionEvent(e, t, n, r),
		deliver: (e, t, n, r) => deliverSubscriptionEvent(e, t, n, r)
	},
	callbackBaseUrl() {
		try {
			let { url: e } = M();
			return typeof e == `string` ? resolveWorkflowCallbackBaseUrl(e) : void 0;
		} catch (e) {
			if (e instanceof Error && e.name === `NotInWorkflowOrStepContextError`) return;
			throw e;
		}
	},
	stepAttempt() {
		try {
			return j$1().attempt;
		} catch (e) {
			if (e instanceof Error && e.name === `NotInStepContextError`) return;
			throw e;
		}
	}
};
function installWorkflowHost() {
	installDurableHost(workflowHost);
}
async function prewarmWorkflowSession(e, t) {
	if (t === void 0 || t.length === 0 || t === `latest`) return { status: `unsupported` };
	let n = await Wt();
	if (n.capabilities?.deploymentAffinity !== !0) return { status: `unsupported` };
	let r;
	try {
		r = await he(sessionInboxHookToken(sessionCommandHookToken(e)));
	} catch (e) {
		if (P.is(e)) return { status: `no_active_session` };
		throw e;
	}
	let i = await n.runs.get(r.runId, { resolveData: `none` });
	return i.status !== `running` && i.status !== `pending` ? { status: `no_active_session` } : i.deploymentId === t ? { status: `ready` } : i.attributes["$eve.prewarm"] === `1` ? (await resumeSessionInbox({ sessionId: e }, {
		kind: `session-prewarm`,
		expectedOwnerRunId: r.runId,
		targetDeploymentId: t
	}), { status: `accepted` }) : { status: `unsupported` };
}
function assertStartClaims(e) {
	if (e.capabilities?.atomicStartHook?.active !== !0) throw Error(`The configured Workflow world does not support atomic start hooks, which eve needs to start a session. Use the local world, Vercel Workflow, or @workflow/world-postgres 5.1.1 or later.`);
}
function pinRunId(e, t) {
	let n = e.createRunId?.(t) ?? monotonicUlid();
	let r = new Proxy(e, { get(e, t) {
		if (t === `createRunId`) return () => n;
		let r = Reflect.get(e, t, e);
		return typeof r == `function` ? r.bind(e) : r;
	} });
	return {
		runId: `wrun_${n}`,
		world: r
	};
}
const ULID_ALPHABET = `0123456789ABCDEFGHJKMNPQRSTVWXYZ`;
let lastTime = -1;
let lastRandom = [];
function monotonicUlid() {
	let e = Date.now();
	if (e > lastTime) lastTime = e, lastRandom = Array.from(crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(16)), (e) => e & 31);
	else for (let e = 15; e >= 0; e--) {
		if (lastRandom[e] < 31) {
			lastRandom[e] += 1;
			break;
		}
		lastRandom[e] = 0;
	}
	let t = ``;
	for (let e = lastTime, n = 0; n < 10; n++, e = Math.floor(e / 32)) t = ULID_ALPHABET[e % 32] + t;
	return t + lastRandom.map((e) => ULID_ALPHABET[e]).join(``);
}
function truncateForTag(e, t = 256) {
	if (t <= 0) return ``;
	let n = new TextEncoder();
	if (n.encode(e).length <= t) return e;
	let r = e.length;
	for (; r > 0;) {
		let i = e.charCodeAt(r - 1);
		if (i >= 55296 && i <= 56319) {
			--r;
			continue;
		}
		let a = e.slice(0, r);
		if (n.encode(a).length <= t) return a;
		--r;
	}
	return ``;
}
function normalizeEveAttributes(e) {
	let t = {};
	for (let [n, r] of Object.entries(e)) r !== void 0 && (t[n] = truncateForTag(typeof r == `string` ? r : String(r)));
	return t;
}
const EVE_PACKAGE_INFO = resolveInstalledPackageInfo();
const log$2 = createLogger(`execution.workflow-runtime`);
function sessionHandle(e, t, n) {
	let r;
	return {
		get events() {
			return r ??= readSessionEventStream(e), r;
		},
		sessionId: e,
		...t !== void 0 && { deliveryId: t },
		...n !== void 0 && { claimedContinuation: n }
	};
}
function createWorkflowRuntime(e) {
	installWorkflowHost();
	let startSession = async (t, n, r = 0) => {
		let i = await prepareInitialEntry(e, t, n);
		t = i.input;
		let { agent: a, serializedContext: o } = i;
		let s = i.entry.retention;
		let c = readParentLineage(o);
		let l = {
			...i.entry,
			ownerDeploymentId: await resolveCurrentWorkflowDeploymentId()
		};
		let u = {
			...c.sessionId === void 0 ? buildSessionAttributes({ serializedContext: o }) : buildSubagentRootAttributes({
				identity: { nodeId: runtimeNodeId(a) },
				parentCallId: c.callId,
				parentSessionId: c.sessionId,
				parentTurnId: c.turnId,
				rootSessionId: c.rootSessionId ?? c.sessionId,
				serializedContext: o
			}),
			["$eve.prewarm"]: `1`,
			["$eve.stream_version"]: "27",
			["$eve.session_readers"]: sessionMembersAttribute(t),
			...t.externalInvocation === void 0 ? {} : buildInvocationAttributes(t.externalInvocation)
		};
		let { continuationToken: d } = t;
		assertStartClaims(await Wt());
		let f = d !== void 0 && d !== ``;
		let p = {
			...l,
			startClaim: f ? `continuation` : `inbox`
		};
		let m;
		try {
			let e = {
				allowReservedAttributes: !0,
				attributes: normalizeEveAttributes(u)
			};
			s !== void 0 && (e.experimental_retention = s), m = await startWorkflowOnDeployment(workflowEntryReference, [p], p.ownerDeploymentId, e, (e) => ({
				token: sessionInboxHookToken(f ? d : sessionCommandHookToken(e)),
				metadata: { ["sessionId"]: e }
			}));
		} catch (e) {
			if (f && j.is(e)) return await joinContinuationOwner(t, n, r);
			throw log$2.error(`failed to start workflow run`, { error: formatCapabilityError(e, [t.continuationToken]) }), e;
		}
		return sessionHandle(m.runId, t.delivery?.deliveryId, f ? !0 : void 0);
	};
	let joinContinuationOwner = async (e, t, n) => {
		let r = e.continuationToken;
		let i = e.continuationConflictCommand;
		let a;
		if (i === void 0) a = (await resolveContinuation(r))?.sessionId;
		else {
			let t = await dispatchContinuation({
				command: i,
				continuationToken: r,
				successor: e
			});
			t.status === `accepted` && (a = t.sessionId);
		}
		if (a !== void 0) return sessionHandle(a, e.delivery?.deliveryId, !1);
		if (n + 1 >= 3) throw new SessionNotActiveError({ retryable: !0 });
		return await startSession(e, t, n + 1);
	};
	let dispatchContinuation = async (e) => {
		let { continuationToken: t, successor: n } = e;
		let r = identifyCommand(e.command);
		try {
			return await dispatchWorkflowCommand(t, r);
		} catch (e) {
			if (!(e instanceof StrandedSessionOwnerError)) throw e;
			if (r.kind !== `send` || n === void 0) return await settleStrandedCommand(t, r, e);
			if ((r.payload.answers?.length ?? 0) > 0) throw sessionStrandedError(e, `Its pending requests can no longer be answered; send a new message to start a fresh session.`);
			let i = await endStrandedSession(e, t, `message`);
			return {
				sessionId: (await startSession({
					...n,
					delivery: r.delivery
				}, { sessionId: i })).sessionId,
				deliveryId: r.delivery?.deliveryId,
				status: `accepted`
			};
		}
	};
	return {
		async createSession(e) {
			return await startSession(e);
		},
		dispatchContinuation,
		async dispatchSession(e) {
			return await dispatchWorkflowSessionCommand(e);
		},
		async getEventStream(e, t) {
			return t?.follow === !1 ? readSessionEventHistory(e, t.startIndex, t.signal) : (await assertFollowableSession(e), readSessionEventStream(e, t?.startIndex, t?.signal));
		},
		async getLineStream(e, t) {
			if (t?.follow === !1) return readSessionRecordHistory(e, t.startIndex, t.tailIndex);
			let n = readSessionRecords(e, t?.startIndex);
			try {
				await assertFollowableSession(e);
			} catch (e) {
				throw await n.cancel().catch(() => {}), e;
			}
			return n;
		},
		async getStreamTailIndex(e) {
			return await readSessionStreamTailIndex(e);
		},
		async getStreamTailInfo(e) {
			return await readSessionStreamTailInfo(e);
		},
		async getStreamVersion(e) {
			return await readSessionStreamVersion(e);
		},
		async readChildBinding(e, t) {
			return await readRemoteChildBinding(e, t);
		},
		async hasRunnableOwner(e) {
			let n = await findSessionHookHolder(sessionInboxHookToken(sessionCommandHookToken(e)));
			if (n === void 0) return !1;
			try {
				return await assertRunnableSessionOwner(n), !0;
			} catch (e) {
				if (e instanceof StrandedSessionOwnerError) return !1;
				throw e;
			}
		},
		resolveContinuation
	};
}
async function dispatchWorkflowCommand(e, t) {
	if (t.kind === `prewarm`) return typeof e == `string` ? { status: `unsupported` } : await prewarmWorkflowSession(e.sessionId, t.targetDeploymentId);
	let n;
	let r;
	let i;
	try {
		let a = await resumeSessionInbox(e, t);
		r = a.inbox, i = a.startAddress, n = {
			runId: a.ownerRunId,
			sessionId: await a.sessionId
		};
	} catch (n) {
		if (n instanceof StrandedSessionOwnerError) throw n;
		if (isInactiveCommandTarget(n)) return inactiveCommandResult(t);
		let r = logicalSessionToken(e);
		throw log$2.error(`failed to dispatch session command`, {
			command: t.kind,
			error: formatCapabilityError(n, [r, sessionInboxHookToken(r)])
		}), n;
	}
	t.kind === `reset` && await finishWorkflowReset(n, logicalSessionToken(e), i);
	let a = activeCommandResult(t, n.sessionId);
	return a.status === `accepted` ? {
		...a,
		inbox: r
	} : a;
}
async function finishWorkflowReset(e, t, n) {
	let r = sessionCommandHookToken(e.sessionId);
	let i = [r, t];
	n !== void 0 && i.push(n);
	let a = {
		ownerRunId: e.runId,
		sessionId: e.sessionId
	};
	try {
		await waitForSessionHooksRelease(i, a);
		return;
	} catch (t) {
		if (!(t instanceof SessionHooksReleaseTimeoutError)) throw t;
		let n = await findSessionHookHolder(sessionInboxHookToken(r));
		if (n !== void 0 && n.runId !== e.runId) throw t;
	}
	log$2.warn(`Session reset timed out; cancelling its workflow run`, a);
	try {
		await workflowHost.cancelRun(e.runId, `Session reset timed out waiting for command inbox release`);
	} catch (e) {
		if (!isRunInactive(e)) throw e;
	}
	await waitForSessionHooksRelease(i, a);
}
async function settleStrandedCommand(e, t, n) {
	switch (t.kind) {
		case `reset`: return {
			previousSessionId: await endStrandedSession(n, e, `reset`, t),
			status: `reset`
		};
		case `send`:
		case `clear`: throw sessionStrandedError(n);
		default: return inactiveCommandResult(t);
	}
}
async function assertFollowableSession(e) {
	try {
		await Promise.all([assertRunnableSessionInbox(sessionInboxHookToken(sessionCommandHookToken(e))), assertSessionHistoryReadable(e)]);
	} catch (e) {
		throw e instanceof StrandedSessionOwnerError ? sessionStrandedError(e) : e;
	}
}
function sessionStrandedError(e, t) {
	let n = e.eveVersion === void 0 ? {} : { eveVersion: e.eveVersion };
	return new SessionStrandedError(n, describeStrandedSession(n, t));
}
async function dispatchWorkflowSessionCommand(e) {
	let t = {
		sessionId: e.sessionId,
		inbox: e.inbox
	};
	let n = identifyCommand(e.command);
	try {
		return await dispatchWorkflowCommand(t, n);
	} catch (e) {
		if (!(e instanceof StrandedSessionOwnerError)) throw e;
		return await settleStrandedCommand(t, n, e);
	}
}
function isInactiveCommandTarget(e) {
	if (e instanceof AcceptedSessionIdentityError) return !1;
	if (P.is(e)) return !0;
	for (let t of walkCauseChain(e)) if (A.is(t) || R.is(t) || F.is(t)) return !0;
	return !1;
}
async function resolveContinuation(e, t) {
	let n;
	try {
		n = await resolveSessionInbox(e);
	} catch (n) {
		if (P.is(n)) return;
		let r = n;
		if (n instanceof StrandedSessionOwnerError) {
			if (t?.runnable === !0) throw sessionStrandedError(n);
			try {
				return { sessionId: await resolveStrandedSessionId(n) };
			} catch (e) {
				r = e;
			}
		}
		throw log$2.error(`failed to resolve session by continuation token`, { error: formatCapabilityError(r, [e]) }), r;
	}
	if (t?.runnable !== !0) return n;
	try {
		await assertRunnableSessionInbox(sessionInboxHookToken(sessionCommandHookToken(n.sessionId)));
	} catch (e) {
		throw e instanceof StrandedSessionOwnerError ? sessionStrandedError(e) : e;
	}
	return n;
}
async function hasRunEnded(e) {
	return await durableRunEnded(workflowHost, e);
}
async function startWorkflowOnCurrentDeployment(e, t, n) {
	return await startWorkflowOnDeployment(e, t, await resolveCurrentWorkflowDeploymentId(), n);
}
async function startWorkflowOnDeployment(e, t, n, r, i) {
	return await withWorkflowStartContext(async () => {
		if (n.length === 0 || n === `latest`) throw Error(`Workflow starts require an exact deployment id.`);
		let a = {
			...r,
			allowReservedAttributes: !0,
			attributes: {
				...r?.attributes,
				["$eve.version"]: EVE_PACKAGE_INFO.version
			},
			deploymentId: n
		};
		if (i === void 0) return await start(e, t, a);
		let o = pinRunId(await Wt(), a);
		let s = await start(e, t, {
			...a,
			hook: i(o.runId),
			world: o.world
		});
		if (s.runId !== o.runId) throw await s.cancel().catch(() => {}), Error(`Workflow started run "${s.runId}" instead of the pinned "${o.runId}", so its claimed hook names the wrong run.`);
		return s;
	});
}
async function resolveCurrentWorkflowDeploymentId() {
	let e = process.env.VERCEL_DEPLOYMENT_ID?.trim() || await (await Wt()).getDeploymentId();
	if (e.length === 0 || e === `latest`) throw Error(`Workflow runtime could not resolve an exact deployment id.`);
	return e;
}
async function withWorkflowStartContext(e) {
	let t = G.active();
	let n = isAgentTraceContext(t) ? $$1.deleteSpan(t) : t;
	return await G.with(n, e);
}
function createToolChannelTo(e) {
	return (t, n) => {
		if (e.delegated) throw Error(`ctx.to() isn't available in a delegated session (a subagent, a root copy, or a remote agent call): a session it started would outlive the delegation and act for the caller. Return the result to the caller, and send from a tool on the root agent.`);
		return { async send(r, i) {
			let { compiled: a } = await e.loadAgent();
			if (a === void 0) throw Error(`ctx.to() reaches the channels of an agent compiled from files; an agent this process holds has none.`);
			let o = installedInProcessRuntime() ?? e.createRuntime({ compiledArtifactsSource: a.compiledArtifactsSource });
			let s = createCrossChannelToFn(o, toCrossChannelTargets(a.graph.root.channels));
			return await contextStorage.run(new ContextContainer(), () => s(t, n).send(r, i));
		} };
	};
}
async function completeWorkflowStepAuthorization(e) {
	let t = getAuthorizationResults().find((t) => t.name === e.scope && t.instanceId === e.instanceId);
	if (t === void 0) return !1;
	if (activeInProcessWorkflowShim() !== void 0) return await completeScopedAuthorization(e);
	let { stepId: n, attempt: r } = j$1();
	let i = `eve.authorization.${n}.${t.attemptId}`;
	if (r > 1) {
		let t = Ba(M().workflowRunId).getReadable({ namespace: i });
		try {
			if (await t.getTailIndex() >= 0) return consumeAuthorizationResult(e.scope, e.instanceId), !0;
		} finally {
			await t.cancel().catch(() => {});
		}
	}
	if (!await completeScopedAuthorization(e)) return !1;
	let a = N({ namespace: i }).getWriter();
	try {
		await a.write(!0);
	} finally {
		a.releaseLock();
	}
	return !0;
}
const log$1 = createLogger(`workflow-step`);
function withWorkflowStepAuthorization(e) {
	let wrapped = async function(t) {
		let { args: n, context: r } = t;
		activeInProcessWorkflowShim() === void 0 && j$1();
		let i = new ContextContainer();
		let { steeredBy: a } = r.session.auth;
		i.set(AuthKey, r.session.auth.current), i.set(InitiatorAuthKey, r.session.auth.initiator), a !== void 0 && a.length > 0 && i.set(SteeredByKey, a), i.set(SessionIdKey, r.session.id), i.setVirtualContext(SessionKey, {
			...r.session,
			sessionId: r.session.id
		}), i.set(CallbackBaseUrlKey, resolveWorkflowCallbackBaseUrl(r.baseUrl)), i.setVirtualContext(AuthorizationHookKey, r.token), i.setVirtualContext(PendingAuthorizationResultKey, r.authorizationResults);
		let o = stepAgentLoader(r);
		let s = openStepSandbox(r, o);
		let run = async () => {
			let a = createAuthorizationContext({
				scope: r.toolName,
				completeAuthorization: completeWorkflowStepAuthorization
			});
			let c = buildBaseToolContext({
				toolName: r.toolName,
				options: {
					abortSignal: r.abortSignal,
					toolCallId: r.callId
				}
			});
			let l = {
				...c,
				agent: () => unavailableInStep(`ctx.agent()`, `Call ctx.agent() in the workflow body.`),
				ask: () => unavailableInStep(`ctx.ask()`, `Call ctx.ask() in the workflow body.`),
				getSandbox: (async (e) => {
					let t = await s.open();
					if (e !== void 0 && t.environment?.provider !== e.provider) throw fatal(`ctx.getSandbox() in a "use step" function received a sandbox environment the session's sandbox does not use. Pass the environment the agent's sandbox definition opens, or call ctx.getSandbox() without one.`);
					return i.setVirtualContext(SandboxKey, t), await c.getSandbox();
				}),
				getToken: a.getToken,
				requireAuth: a.requireAuth,
				channel: r.channel,
				to: createToolChannelTo({
					createRuntime: createWorkflowRuntime,
					delegated: r.delegated,
					loadAgent: o
				})
			};
			Object.defineProperty(l, "agents", { get: () => unavailableInStep(`ctx.agents`, `Read ctx.agents in the workflow body and pass the required serializable metadata into the step.`) });
			let u;
			try {
				u = await runInWorkflowStep(() => a.run(() => Reflect.apply(e, this, n.map((e, n) => t.contextIndexes.includes(n) ? l : e))));
			} catch (e) {
				throw isConnectionAuthorizationFailedError(e) && !e.retryable && Object.assign(e, { fatal: !0 }), e;
			} finally {
				await s.release();
			}
			let d = i.get(PendingAuthorizationResultKey) ?? [];
			let f = r.authorizationResults.filter((e) => !d.includes(e)).map((e) => e.attemptId);
			return isAuthorizationSignal(u) ? {
				kind: `authorization-required`,
				challenges: u.challenges,
				authorized: f
			} : {
				kind: `result`,
				output: u,
				authorized: f
			};
		};
		return contextStorage.run(i, () => withModelCall(run));
	};
	return Object.defineProperty(wrapped, "maxRetries", { get: () => Reflect.get(e, `maxRetries`) }), wrapped;
}
function stepAgentLoader(e) {
	let t = ownerReference(e.sandbox);
	let n = contextStorage.getStore();
	return async () => n === void 0 ? await resolveSessionAgent(t) : await contextStorage.run(n, () => resolveSessionAgent(t));
}
function openStepSandbox(e, t) {
	let { sessionId: n, state: r } = e.sandbox;
	let i;
	let a = !1;
	let open = async () => {
		let i = await t();
		let a = await i.sandbox();
		if (a === void 0) throw Error(`ctx.getSandbox() in tool "${e.toolName}": the session's agent has no sandbox.`);
		return await ensureSandboxAccess({
			...a.template,
			nodeId: runtimeNodeId(i),
			ownsSandbox: !1,
			registry: a.registry,
			sessionId: n,
			state: r ?? null,
			shutdownTracking: `none`
		});
	};
	let openOnce = () => (i ??= open().catch((e) => {
		throw i = void 0, e;
	}), i);
	return {
		async open() {
			if (a) throw fatal(`ctx.getSandbox() was called after the "use step" function of tool "${e.toolName}" returned. Call it inside the step, which lets go of the sandbox when it ends.`);
			return {
				...await openOnce(),
				delete: () => unavailableInStep(`sandbox.delete()`, `The step borrows the session's sandbox, and only the session can delete it.`),
				stop: () => unavailableInStep(`sandbox.stop()`, `The session's turns may be using the sandbox; eve closes the step's connection when the step ends.`)
			};
		},
		async release() {
			a = !0;
			let t = await i?.catch(() => void 0);
			try {
				await t?.release();
			} catch (t) {
				logError(log$1, `failed to release a workflow step's sandbox`, t, {
					sessionId: n,
					toolName: e.toolName
				});
			}
		}
	};
}
function unavailableInStep(e, t) {
	throw fatal(`${e} is unavailable inside a "use step" function. ${t}`);
}
function fatal(e) {
	return Object.assign(Error(e), { fatal: !0 });
}
const IN_PROCESS_WORKFLOW_HOST_KEY = Symbol.for(`eve.in-process-workflow-host`);
const webhooks = eveGlobal(`eve.in-process-webhooks`, () => /* @__PURE__ */ new Map());
const hostStartTimes = /* @__PURE__ */ new WeakMap();
function activeRunHost() {
	return contextScopeValue(IN_PROCESS_WORKFLOW_HOST_KEY);
}
function requireHost(e) {
	let t = activeRunHost();
	if (t === void 0) throw Error(`${e}() requires an active in-process workflow run.`);
	return t;
}
function parseDurationMs(e) {
	if (e instanceof Date) return Math.max(0, e.getTime() - Date.now());
	if (typeof e == `number`) return Math.max(0, e);
	let t = /^(\d+(?:\.\d+)?)\s*(ms|s|m|h|d)?$/i.exec(e.trim());
	if (t === null) throw Error(`Unsupported sleep duration "${e}".`);
	let n = Number(t[1]);
	let r = (t[2] ?? `ms`).toLowerCase();
	return Math.max(0, Math.round(n * (r === `ms` ? 1 : r === `s` ? 1e3 : r === `m` ? 6e4 : r === `h` ? 36e5 : 864e5)));
}
function hasInProcessWorkflowHost() {
	return activeRunHost() !== void 0;
}
function inProcessSleep(e) {
	return requireHost(`sleep`).sleep(parseDurationMs(e));
}
function inProcessCreateHook(e) {
	let t = requireHost(`createHook`).createHook(e?.token);
	let n = t[Symbol.asyncIterator]();
	let next = async () => (await n.next()).value;
	return {
		token: t.token,
		dispose: () => t.dispose(),
		async getConflict() {
			return null;
		},
		then(e, n) {
			return next().finally(() => t.dispose()).then(e, n);
		},
		[Symbol.asyncIterator]() {
			return n;
		},
		[Symbol.dispose]() {
			t.dispose();
		}
	};
}
function inProcessCreateWebhook(e) {
	let t = e?.token ?? `whk_${randomUUID()}`;
	let n = `${(process.env.WORKFLOW_LOCAL_BASE_URL ?? `http://127.0.0.1:3000`).replace(/\/+$/, ``)}/.well-known/workflow/v1/webhook/${encodeURIComponent(t)}`;
	let r = [];
	let i = [];
	let dispose = () => {
		webhooks.delete(t);
	};
	webhooks.set(t, {
		respondWith: e?.respondWith,
		resume(e) {
			let t = i.shift();
			t === void 0 ? r.push(e) : t(e);
		}
	});
	let next = () => {
		let e = r.shift();
		return e === void 0 ? new Promise((e) => i.push(e)) : Promise.resolve(e);
	};
	return {
		token: t,
		url: n,
		dispose,
		async getConflict() {
			return null;
		},
		then(e, t) {
			return next().finally(dispose).then(e, t);
		},
		async *[Symbol.asyncIterator]() {
			try {
				for (;;) yield await next();
			} finally {
				dispose();
			}
		},
		[Symbol.dispose]() {
			dispose();
		}
	};
}
function inProcessWorkflowMetadata() {
	let e = requireHost(`getWorkflowMetadata`);
	let t = hostStartTimes.get(e);
	return t === void 0 && (t = /* @__PURE__ */ new Date(), hostStartTimes.set(e, t)), {
		url: process.env.WORKFLOW_LOCAL_BASE_URL ?? `http://127.0.0.1:3000`,
		workflowName: `in-process`,
		workflowRunId: e.runId(),
		workflowStartedAt: t
	};
}
const runBodyStep = workflowToolStep(async () => void 0, withWorkflowStepAuthorization(async (e, t, n, r) => {
	let i = t.ctx;
	return i.getSandbox = e.getSandbox, i.getToken = e.getToken, i.requireAuth = e.requireAuth, i.to = e.to, await runWithInProcessWorkflowHost(n, r);
}));
const workflowShim = {
	createHook: inProcessCreateHook,
	createWebhook: inProcessCreateWebhook,
	getWorkflowMetadata: inProcessWorkflowMetadata,
	hasHost: hasInProcessWorkflowHost,
	resumeHook: (e, t) => deliverToHostedHook(e, t),
	resumeWebhook: dispatchInProcessWebhook,
	runBody: async (e, t) => await runBodyStep(e, { ctx: e }, requireHost(`runBody`), t),
	sleep: inProcessSleep,
	async start(e, t) {
		let n = `wrun_in_process_${createUlid()}`;
		let r = `running`;
		let i;
		let a = new Promise((e, t) => {
			i = t;
		});
		a.catch(() => void 0);
		let o = Promise.resolve().then(() => {
			if (r === `cancelled`) throw Error(`Workflow run "${n}" was cancelled.`);
			return e(...t ?? []);
		}).then((e) => (r !== `cancelled` && (r = `completed`), e), (e) => {
			throw r !== `cancelled` && (r = `failed`), e;
		});
		o.catch(() => void 0);
		let s = Promise.race([o, a]);
		return s.catch(() => void 0), {
			runId: n,
			get status() {
				return Promise.resolve(r);
			},
			returnValue: s,
			async cancel() {
				r !== `completed` && r !== `failed` && r !== `cancelled` && (r = `cancelled`, i(Error(`Workflow run "${n}" was cancelled.`)));
			}
		};
	}
};
function runWithInProcessWorkflowHost(e, t) {
	return setInProcessWorkflowShim(workflowShim), withContextScopeValue(IN_PROCESS_WORKFLOW_HOST_KEY, e, t);
}
async function dispatchInProcessWebhook(e, t) {
	let n = webhooks.get(e);
	if (n !== void 0) {
		if (n.respondWith === `manual`) {
			let e;
			let r = new Promise((t) => {
				e = t;
			});
			return n.resume(Object.assign(t, { async respondWith(t) {
				e(t);
			} })), await r;
		}
		return n.resume(Object.assign(t, { async respondWith() {} })), n.respondWith instanceof Response ? n.respondWith.clone() : new Response(null, { status: 202 });
	}
}
async function handleWorkflowWebhookRequest(e, t) {
	let n = t.params.token;
	if (typeof n != `string` || n.length === 0) return Response.json({
		error: `Missing webhook token.`,
		ok: !1
	}, { status: 400 });
	try {
		let t = new Request(e.url, {
			method: e.method,
			headers: new Headers(e.headers),
			body: e.body,
			signal: e.signal,
			duplex: `half`
		});
		let r = await dispatchInProcessWebhook(n, t);
		return r === void 0 ? await be(n, t) : r;
	} catch (e) {
		for (let t of walkCauseChain(e)) if (P.is(t)) return Response.json({
			error: `Webhook not pending.`,
			ok: !1
		}, { status: 404 });
		throw e;
	}
}
const n = `x-agent-tracing`;
const r = new TextEncoder();
function i(e, t) {
	return typeof e == `string` && e.length === t && /^[a-f0-9]+$/u.test(e) && !/^0+$/u.test(e);
}
function a(e, i) {
	return (a, o) => {
		let s = i$2();
		if (s === void 0) return e(a, o);
		let c = JSON.stringify(s);
		if (r.encode(c).length > i) return e(a, o);
		let l = new Headers(o?.headers ?? (a instanceof Request ? a.headers : void 0));
		return l.set(n, c), e(a, {
			...o,
			headers: l,
			redirect: `error`
		});
	};
}
function o(t, a, o, s) {
	let c = t.get(n);
	if (c === null || c.length > s || r.encode(c).length > s) return o();
	let l, u = (() => {
		try {
			return l = JSON.parse(c), typeof l != `object` || !l || ![
				l.conversationId,
				l.parentRunId,
				l.parentCallId,
				l.agentName
			].every((e) => typeof e == `string` && e.length > 0 && e.length <= 1024) || !i(l.caller.traceId, 32) || !i(l.caller.spanId, 16) || ![0, 1].includes(l.caller.traceFlags) || l.caller.tracestate !== void 0 && (typeof l.caller.tracestate != `string` || l.caller.tracestate.length > 512) || ![
				l.capture.emit,
				l.capture.recordInputs,
				l.capture.recordOutputs
			].every((e) => typeof e == `boolean`) || !a(l) ? void 0 : l;
		} catch {
			return;
		}
	})();
	if (u === void 0) return o();
	let d = {
		...u,
		remote: !0,
		capture: {
			emit: u.capture.emit && u.caller.traceFlags === 1,
			recordInputs: u.capture.emit && u.caller.traceFlags === 1 && u.capture.recordInputs,
			recordOutputs: u.capture.emit && u.caller.traceFlags === 1 && u.capture.recordOutputs
		}
	};
	return a$2(d, () => o(d));
}
function s(t = (e, t) => globalThis.fetch(e, t)) {
	let n = 8192;
	return {
		fetch: a(t, n),
		transport: (e) => a(e, n),
		receive(e, t, r) {
			return o(e, t, r, n);
		},
		resume(t, n) {
			return a$2(t, () => n(t));
		}
	};
}
const transport = s();
const agentDelegation = {
	fetch: transport.fetch,
	resume(e, t) {
		let { context: n } = e;
		let r = n.trace.parentTraceContext;
		if (r === void 0) return t();
		let i = r.decision;
		return transport.resume({
			caller: r,
			conversationId: n.trace.conversationId ?? resolveConversationId(n.parent.rootSessionId),
			parentRunId: n.parent.sessionId,
			parentCallId: n.parent.callId,
			agentName: e.agentName,
			capture: {
				emit: r.traceFlags === 1 && i?.action !== `drop`,
				recordInputs: i?.action === `record` && i.recordInputs,
				recordOutputs: i?.action === `record` && i.recordOutputs
			}
		}, t);
	},
	receive(e, t) {
		return transport.receive(e.headers, (t) => e.delegated && e.trusted && e.parent !== void 0 && t.parentRunId === e.parent.sessionId && t.parentCallId === e.parent.callId && e.callerTrace?.traceId === t.caller.traceId && e.callerTrace.spanId === t.caller.spanId, (n) => {
			let r = e.parentTraceContext;
			let i = n?.capture.emit ? {
				action: `record`,
				recordInputs: n.capture.recordInputs,
				recordOutputs: n.capture.recordOutputs
			} : { action: `drop` };
			let a = n === void 0 || r === void 0 ? r : {
				...r,
				decision: r.decision === void 0 ? i : intersectInstrumentationDecisions(r.decision, i),
				traceFlags: n.capture.emit ? r.traceFlags : 0
			};
			return t({
				conversationId: e.delegated ? n?.conversationId ?? readConversationBaggage(e.headers.get(`baggage`)) : void 0,
				parentTraceContext: a
			});
		});
	}
};
const IDENTITY_KEYS = Object.keys({
	attributes: !0,
	authenticator: !0,
	issuer: !0,
	principalId: !0,
	principalType: !0,
	subject: !0
});
function sessionAuthFromResult(e) {
	let t = {};
	for (let n of IDENTITY_KEYS) e[n] !== void 0 && (t[n] = e[n]);
	return t;
}
function defaultEveAudience(e) {
	return e.caller.type === `principal` && (e.caller.principal.kind === `user` || e.caller.principal.kind === `service` || e.caller.principal.kind === `runtime`) ? `private` : `unknown`;
}
const log = createLogger(`eve.channel`);
const AGENT_INFO_PRINCIPAL_TYPES = /* @__PURE__ */ new Set([
	`service`,
	`runtime`,
	`local-dev`
]);
const localDevelopmentCaller = localDev();
async function canReadAgentInfo(e, t, n) {
	return t.allowAgentInfo === !0 ? !0 : t.allowAgentInfo === !1 ? !1 : AGENT_INFO_PRINCIPAL_TYPES.has(t.principalType) ? !0 : n && !!await localDevelopmentCaller(e);
}
function sessionNotFoundResponse() {
	return Response.json({
		error: `Session not found.`,
		ok: !1
	}, { status: 404 });
}
function subagentStreamNotFoundResponse() {
	return Response.json({
		error: `Subagent stream not found.`,
		ok: !1
	}, { status: 404 });
}
function sessionNotActiveResponse() {
	return sessionCommandErrorResponse(new SessionNotActiveError());
}
function noActiveSessionResponse() {
	return Response.json({
		ok: !0,
		status: `no_active_session`
	}, {
		headers: { "cache-control": `no-store` },
		status: 200
	});
}
function createdSessionBody(e, t, n) {
	let r = {
		ok: !0,
		sessionId: e
	};
	return n !== void 0 && (r.deliveryId = n), t.callback !== void 0 && (r.status = `accepted`), t.protocolVersion !== void 0 && (r.protocolVersion = t.protocolVersion), r;
}
function eveChannel(e) {
	let t = mergeUploadPolicy(e.uploadPolicy);
	let n = (Array.isArray(e.auth) ? e.auth : [e.auth]).some(isLocalDevAuth);
	let admit = (t, n, r, i, a) => admitToSession({
		caller: sessionAuthFromResult(r),
		forwarded: a,
		request: t,
		sessionAccess: e.sessionAccess,
		sessionId: n,
		unavailable: i
	});
	let openSession = async (t, n, r) => {
		let i = await routeAuth(t, e.auth);
		if (i instanceof Response) return i;
		let a = requireSessionId$1(n);
		return a instanceof Response ? a : await admit(t, a, i, r) ?? {
			authResult: i,
			sessionId: a
		};
	};
	let r = defineChannel({
		cors: e.cors,
		turnPolicy: e.turnPolicy,
		audience: (t) => {
			let n = e.audience ?? defaultEveAudience;
			return typeof n == `function` ? n(t) : n;
		},
		routes: [
			GET("/eve/v1/health", async () => healthResponse()),
			HEAD("/eve/v1/health", async () => healthResponse()),
			GET("/eve/v1/info", async (t, r) => {
				let i = await routeAuth(t, e.auth);
				if (i instanceof Response) return i;
				if (!await canReadAgentInfo(t, i, n)) return Response.json({
					code: "info_forbidden",
					error: "Agent info is served only to operator credentials (principalType \"service\", \"runtime\", or \"local-dev\"). Authenticate as a service principal, for example with Vercel OIDC, or return allowAgentInfo: true from the eve channel's auth for this caller.",
					ok: !1
				}, { status: 403 });
				let a = readAgentInfoRouteResponse(r);
				return a === void 0 ? Response.json({
					error: `Agent info route requires internal channel dispatch context.`,
					ok: !1
				}, { status: 500 }) : await a();
			}),
			GET(`/eve/v1/connections/:name/callback/:token`, handleExpiredLegacyAuthorization),
			POST(`/eve/v1/connections/:name/callback/:token`, handleExpiredLegacyAuthorization),
			GET("/eve/v1/connections/:name/callback/:attemptId/:token", handleConnectionCallbackRequest),
			POST("/eve/v1/connections/:name/callback/:attemptId/:token", handleConnectionCallbackRequest),
			POST("/eve/v1/callback/:token", handleSessionCallbackRequest),
			GET("/.well-known/workflow/v1/webhook/:token", handleWorkflowWebhookRequest),
			POST("/.well-known/workflow/v1/webhook/:token", handleWorkflowWebhookRequest),
			PUT("/.well-known/workflow/v1/webhook/:token", handleWorkflowWebhookRequest),
			PATCH("/.well-known/workflow/v1/webhook/:token", handleWorkflowWebhookRequest),
			DELETE("/.well-known/workflow/v1/webhook/:token", handleWorkflowWebhookRequest),
			POST("/eve/v1/session", async (n, r) => {
				let i = await routeAuth(n, e.auth);
				if (i instanceof Response) return i;
				let a = sessionAuthFromResult(i);
				let o = await parseOptionalJsonRequest(n);
				if (o instanceof Response) return o;
				if (o.stubs !== void 0 && i.allowToolStubs !== !0) return Response.json({
					ok: !1,
					error: `Tool stubbing is not permitted for this caller.`
				}, { status: 403 });
				let s = await resolveForwardedPrincipal({
					trustedForwarders: e.trustedForwarders,
					forwarder: a,
					payload: o
				});
				if (s instanceof Response) return s;
				let c = parseCreateBody(o);
				if (c instanceof Response) return c;
				let l = c.callback === void 0 ? `absent` : readForwardedParentSessionBaggage(n.headers.get(`baggage`));
				let u;
				if (typeof l == `object`) {
					if (l.callId !== c.callback?.callId) log.warn(`ignoring remote parent lineage with a mismatched callback`, { forwarder: i.principalId });
					else {
						let t = s.accepted;
						if (!t && e.trustedForwarders !== void 0) try {
							t = await e.trustedForwarders(a, {});
						} catch (e) {
							let t = logError(log, `trustedForwarders handler failed`, e, { forwarder: i.principalId });
							return Response.json({
								error: `trustedForwarders handler failed.`,
								errorId: t,
								ok: !1
							}, { status: 500 });
						}
						t ? u = l : log.warn(`ignoring remote parent lineage from an untrusted forwarder`, { forwarder: i.principalId });
					}
				} else l === `malformed` && log.warn(`ignoring malformed remote parent lineage`, { forwarder: i.principalId });
				let d = c.callback === void 0 ? void 0 : parseTraceparent(n.headers.get(`traceparent`));
				let f = c.callback === void 0 ? void 0 : readAgentDispatchTraceContext(n.headers.get(`tracestate`), d) ?? d;
				let p = checkUploadPolicy(c, t);
				if (p !== null) return p;
				if (c.operationId !== void 0 && s.auth.principalType === `anonymous`) return Response.json({
					error: `operationId requires an authenticated principal.`,
					ok: !1
				}, { status: 400 });
				let m = c.operationId === void 0 ? void 0 : await deriveOperationContinuationToken({
					auth: s.auth,
					operationId: c.operationId
				});
				let h = m === void 0 ? void 0 : `delivery:${m}`;
				if (m !== void 0) {
					let e = await r.resolveSession(m);
					if (e !== void 0) return Response.json(createdSessionBody(e.id, c, h), {
						headers: {
							"cache-control": `no-store`,
							["x-eve-session-id"]: e.id
						},
						status: 202
					});
				}
				let g = d === void 0 ? `absent` : readForwardedAudienceBaggage(n.headers.get(`baggage`));
				let _ = s.accepted && d !== void 0 && (d.traceFlags & 1) == 1 ? typeof g == `object` ? g : g === `malformed` ? FAIL_CLOSED_FORWARDED_TRACE_ASSERTION : void 0 : void 0;
				let v = f;
				_ !== void 0 && f !== void 0 && (v = {
					...f,
					forwardedTracePolicy: _
				}), g === `malformed` ? log.warn(`using metadata-only policy for malformed forwarded audience baggage`, { forwarder: i.principalId }) : typeof g == `object` && (_ === void 0 ? log.warn(`ignoring forwarded trace policy without an accepted sampled principal`, { forwarder: i.principalId }) : log.info(`accepted forwarded trace policy`, {
					audience: g.originAudience,
					ceiling: formatTraceContentCeiling(g.ceiling),
					forwarder: i.principalId
				}));
				let y = c.message === void 0 ? {
					auth: s.auth,
					clientContext: resolveTurnClientContext(void 0, c.context)
				} : await resolveOnMessage({
					auth: s.auth,
					clientContext: c.context,
					config: e,
					invocation: u === void 0 || c.operationId === void 0 ? void 0 : { operationId: c.operationId },
					message: c.message,
					request: n
				});
				if (y instanceof Response) return y;
				let b = readRouteSessionCreator(r);
				if (b === void 0) return Response.json({
					error: `Session creation requires internal channel dispatch context.`,
					ok: !1
				}, { status: 500 });
				let x = c.protocolVersion === void 0 || c.protocolVersion === 3 ? void 0 : c.protocolVersion;
				let S;
				try {
					S = await agentDelegation.receive({
						headers: n.headers,
						delegated: c.callback !== void 0,
						trusted: s.accepted,
						parent: u,
						callerTrace: f,
						parentTraceContext: v
					}, ({ conversationId: e, parentTraceContext: t }) => b({
						deliveryId: h,
						audienceAuth: a,
						toolStubs: c.stubs === void 0 ? void 0 : {
							rules: c.stubs,
							token: crypto.randomUUID()
						},
						auth: y.auth,
						capabilities: x === void 0 ? c.capabilities ?? { requestInput: !0 } : { requestInput: !1 },
						callback: c.callback,
						earlierCallerProtocol: x,
						continuationToken: m,
						initiatorAuth: s.accepted ? s.initiatorAuth : void 0,
						input: attachClientContext({
							message: c.message,
							context: y.context,
							history: prepareSessionHistory(`history` in y ? y.history : void 0),
							outputSchema: c.outputSchema
						}, y.clientContext),
						conversationId: e,
						parent: u,
						parentTraceContext: t,
						traceRoot: u === void 0 ? void 0 : { kind: `own` },
						title: y.title
					}));
				} catch (e) {
					if (e instanceof InvalidToolStubTargetError) return Response.json({
						error: e.message,
						ok: !1
					}, { status: 400 });
					let t = logError(log, `session-create request failed`, e);
					return Response.json({
						error: `Failed to create the session.`,
						errorId: t,
						ok: !1
					}, { status: 500 });
				}
				return m === void 0 && rememberCurrentSession(S.sessionId), Response.json(createdSessionBody(S.sessionId, c, h ?? S.deliveryId), {
					headers: {
						"cache-control": `no-store`,
						["x-eve-session-id"]: S.sessionId
					},
					status: 202
				});
			}),
			POST("/eve/v1/session/:sessionId", async (n, { attachSession: r, params: i }) => {
				let a = await routeAuth(n, e.auth);
				if (a instanceof Response) return a;
				let o = requireSessionId$1(i);
				if (o instanceof Response) return o;
				let s = await parseOptionalJsonRequest(n);
				if (s instanceof Response) return s;
				if (Object.keys(s).length === 0) {
					let e = await admit(n, o, a, noActiveSessionResponse);
					if (e !== void 0) return e;
					try {
						let e = await r(o).prewarm();
						return Response.json({
							ok: !0,
							...e
						}, {
							headers: { "cache-control": `no-store` },
							status: e.status === `accepted` ? 202 : 200
						});
					} catch (e) {
						let t = logError(log, `session-prewarm request failed`, e, { sessionId: o });
						return Response.json({
							ok: !1,
							error: `Failed to prewarm the session.`,
							errorId: t
						}, { status: 500 });
					}
				}
				let c = await resolveForwardedPrincipal({
					trustedForwarders: e.trustedForwarders,
					forwarder: sessionAuthFromResult(a),
					payload: s
				});
				if (c instanceof Response) return c;
				let l = await admit(n, o, a, sessionNotActiveResponse, c.accepted ? c.auth : void 0);
				if (l !== void 0) return l;
				let u = parseSessionMessageBody(s);
				if (u instanceof Response) return u;
				let d = checkUploadPolicy(u, t);
				if (d !== null) return d;
				let f = resolveTurnClientContext(void 0, u.context);
				let p;
				let m;
				let h;
				let g;
				let _ = c.auth;
				if (u.message !== void 0) {
					let t = await resolveOnMessage({
						auth: c.auth,
						clientContext: u.context,
						config: e,
						message: u.message,
						request: n,
						sessionId: o,
						turnPolicy: u.turnPolicy
					});
					if (t instanceof Response) return t;
					f = t.clientContext, p = t.context, m = t.history, h = t.title, g = t.turnPolicy, _ = t.auth;
				}
				let v;
				try {
					let t = r(o);
					let n = attachClientContext({
						auth: _,
						inbox: u.inbox,
						callback: u.callback,
						context: p,
						history: m,
						outputSchema: u.outputSchema,
						turnPolicy: g ?? turnPolicyForRequest(u.turnPolicy, e.turnPolicy),
						title: h,
						...u.idempotencyKey !== void 0 && {
							deliveryId: await deliveryIdForIdempotencyKey(u.idempotencyKey),
							idempotencyKey: u.idempotencyKey
						}
					}, f);
					v = u.answers === void 0 ? await t.send(u.message, n) : await t.respond(u.answers, n);
				} catch (e) {
					let t = sessionCommandErrorResponse(e);
					if (t !== void 0) return t;
					let n = logError(log, `session-message request failed`, e, { sessionId: o });
					return Response.json({
						error: `Failed to send the session message.`,
						errorId: n,
						ok: !1
					}, { status: 500 });
				}
				return deliveryResponse(v);
			}),
			POST("/eve/v1/session/:sessionId/cancel", async (e, { attachSession: t, params: n }) => {
				let r = await openSession(e, n, sessionNotActiveResponse);
				if (r instanceof Response) return r;
				let { authResult: i, sessionId: a } = r;
				let o = await parseCancelTurnBody(e);
				if (o instanceof Response) return o;
				let s;
				try {
					s = await t(a).cancel({
						auth: sessionAuthFromResult(i),
						turnId: o.turnId
					});
				} catch (e) {
					let t = sessionCommandErrorResponse(e);
					if (t !== void 0) return t;
					let n = logError(log, `cancel-turn request failed`, e, { sessionId: a });
					return Response.json({
						error: `Failed to cancel the turn.`,
						errorId: n,
						ok: !1
					}, { status: 500 });
				}
				return deliveryResponse(s);
			}),
			POST("/eve/v1/session/:sessionId/compact", async (e, { attachSession: t, params: n }) => {
				let r = await openSession(e, n, sessionNotActiveResponse);
				if (r instanceof Response) return r;
				let { authResult: i, sessionId: a } = r;
				let o = await parseSessionControlBody(e);
				if (o instanceof Response) return o;
				let s;
				try {
					s = await t(a).compact({ auth: sessionAuthFromResult(i) });
				} catch (e) {
					let t = sessionCommandErrorResponse(e);
					if (t !== void 0) return t;
					let n = logError(log, `session-compaction request failed`, e, { sessionId: a });
					return Response.json({
						error: `Failed to compact the session.`,
						errorId: n,
						ok: !1
					}, { status: 500 });
				}
				return deliveryResponse(s);
			}),
			POST("/eve/v1/session/:sessionId/clear", async (e, { attachSession: t, params: n }) => {
				let r = await openSession(e, n, sessionNotActiveResponse);
				if (r instanceof Response) return r;
				let { authResult: i, sessionId: a } = r;
				let o = await parseSessionControlBody(e);
				if (o instanceof Response) return o;
				let s;
				try {
					s = await t(a).clear({ auth: sessionAuthFromResult(i) });
				} catch (e) {
					let t = sessionCommandErrorResponse(e);
					if (t !== void 0) return t;
					let n = logError(log, `session-clear request failed`, e, { sessionId: a });
					return Response.json({
						error: `Failed to clear the session context.`,
						errorId: n,
						ok: !1
					}, { status: 500 });
				}
				return deliveryResponse(s);
			}),
			...["/eve/v1/session/:sessionId/end", "/eve/v1/session/:sessionId/reset"].map((e) => POST(e, async (e, { attachSession: t, params: n }) => {
				let r = await openSession(e, n, sessionNotActiveResponse);
				if (r instanceof Response) return r;
				let { authResult: i, sessionId: a } = r;
				let o = await parseResetBody(e);
				if (o instanceof Response) return o;
				let s;
				try {
					s = await t(a).end({
						auth: sessionAuthFromResult(i),
						reason: o.reason
					});
				} catch (e) {
					let t = sessionCommandErrorResponse(e);
					if (t !== void 0) return t;
					let n = logError(log, `session-end request failed`, e, { sessionId: a });
					return Response.json({
						error: `Failed to end the session.`,
						errorId: n,
						ok: !1
					}, { status: 500 });
				}
				return deliveryResponse(s);
			})),
			GET("/eve/v1/session/:sessionId/stubs", async (t, { params: n }) => {
				let r = await routeAuth(t, e.auth);
				if (r instanceof Response) return r;
				if (r.allowToolStubs !== !0) return Response.json({
					error: `Tool stubbing is not permitted for this caller.`,
					ok: !1
				}, { status: 403 });
				let i = requireSessionId$1(n);
				if (i instanceof Response) return i;
				let a = await admit(t, i, r, sessionNotFoundResponse);
				if (a !== void 0) return a;
				try {
					return readInProcessRun(i) === void 0 && !await Ba(i).exists ? sessionNotFoundResponse() : Response.json({
						error: await readStubFailure(i) ?? null,
						matchedRuleIds: await readMatchedStubRules(i)
					}, { headers: { "cache-control": `no-store` } });
				} catch (e) {
					let t = logError(log, `tool-stub verification request failed`, e, { sessionId: i });
					return Response.json({
						error: `Failed to verify tool stubs.`,
						errorId: t,
						ok: !1
					}, { status: 500 });
				}
			}),
			GET("/eve/v1/session/:sessionId/stream", async (e, { attachSession: t, params: n }) => {
				let r = await openSession(e, n, sessionNotFoundResponse);
				return r instanceof Response ? r : await createSessionStreamResponse(e, t(r.sessionId));
			}),
			GET("/eve/v1/session/:sessionId/descendants/stream", async (e, t) => {
				let n = await openSession(e, t.params, unavailable);
				return n instanceof Response ? n : descendantStreamResponse({
					request: e,
					root: t.attachSession(n.sessionId),
					attachSession: t.attachSession,
					resolveHeaders: readRemoteAgentStreamHeadersResolver(t)
				});
			}),
			GET("/eve/v1/session/:parentSessionId/subagents/:callId/:childSessionId/stream", async (t, n) => {
				let r = await routeAuth(t, e.auth);
				if (r instanceof Response) return r;
				let i = n.params.parentSessionId;
				let a = n.params.callId;
				let o = n.params.childSessionId;
				if (!i || !a || !o) return Response.json({
					error: `Missing subagent stream coordinates.`,
					ok: !1
				}, { status: 400 });
				let s = await admit(t, i, r, subagentStreamNotFoundResponse);
				if (s !== void 0) return s;
				let c = parseStartIndex(t);
				if (c instanceof Response) return c;
				let l = parseIncludeTailIndex(t);
				let u = createEveSubagentStreamRoutePath({
					callId: a,
					childSessionId: o,
					parentSessionId: i
				});
				let d;
				try {
					let e = n.attachSession(i);
					let t = await findRemoteAgentBinding({
						callId: a,
						childSessionId: o,
						childStreamPath: u,
						parent: internalSession(e)
					});
					if (t === void 0) throw Error(`Remote subagent binding not found.`);
					d = t;
				} catch {
					return subagentStreamNotFoundResponse();
				}
				if (d.earlierProtocol !== void 0) return Response.json({
					code: "REMOTE_AGENT_PROTOCOL_MISMATCH",
					error: formatEarlierRemoteChildStreamError({
						childVersion: d.earlierProtocol,
						name: d.name
					}),
					ok: !1
				}, { status: 409 });
				let f = readRemoteAgentStreamHeadersResolver(n);
				if (f === void 0) return Response.json({
					error: `Subagent stream proxy requires internal channel dispatch context.`,
					ok: !1
				}, { status: 500 });
				let p;
				try {
					p = await f(d);
				} catch {
					return subagentStreamNotFoundResponse();
				}
				let m = new URL(createRemoteAgentRouteUrl(d.url, createEveSessionStreamRoutePath(o)));
				c !== void 0 && m.searchParams.set(`startIndex`, String(c)), l && m.searchParams.set(`includeTailIndex`, `1`);
				return proxyStreamResponse(await fetch(m, {
					cache: `no-store`,
					headers: p,
					redirect: `manual`,
					signal: t.signal
				}));
			})
		],
		events: e.events,
		fetchFile: e.fetchFile,
		uploadPolicy: e.uploadPolicy
	});
	return setEveChannelAuth(r, e.auth), r;
}
export { Bi, ForbiddenError, IncompatibleStateLayoutError, StrandedSessionOwnerError, StubPlayback, UnauthenticatedError, a$1 as a, admitControl, admitDeliveries, agentDelegation, bindingContext, buildConversationContext, c, callToolStubStep, callbackUrlForProtocol, claimHookOwnership, classifyRecord, coalesceDeliverPayloads, createLineCommitter, createRemoteAgentRouteUrl, createToolChannelTo, createWorkflowRuntime, deriveSessionTitle, deriveToolSessionId, deserializeContext, dispatchWorkflowSessionCommand, disposeHook, endSession, endStrandedSession, ensureSandboxAccess, eveChannel, extractBearerToken, f, failInterruptedControl, failStubSessionStep, findRetiredOwnerRun, findSessionHookHolder, formatRemoteAgentProtocolMismatch, formatSubagentInput, hasRunEnded, i$1 as i, installWorkflowHost, invocationOwnerKey, isAnonymousPrincipal, isLocalMachineAddress, isOwnerDeploymentDeletedError, isRemoteReplyHookToken, isV26Line, localDev, normalizeEveAttributes, p, parseSessionCallback, placeholderAuth, planAdmission, principalOf, protocolTwoAnswersSettledOnForward, publishStubFailureStep, publishStubResultStep, r$1 as r, readFirstPublished, readRemoteAgentProtocolVersion, readSessionStreamTailIndex, readTrustedDevelopmentClientAddress, recordRemoteChildBinding, remoteReplyHookToken, reportStubFailureStep, resolveContinuation, resumeKey, resumeOwner, resumeSessionInbox, resumeSessionStartHook, retireSubscriptionOwner, routesToOwnerDeployment, sandboxConnectionPool, sandboxIdleTimeoutMs, serializeContext, servesRemoteAgentCaller, sessionCommandErrorResponse, setChannelContext, setWorld, settleControl, settleDelivery, shutdownActiveSandboxConnections, startWorkflowOnCurrentDeployment, startWorkflowOnDeployment, streamSessionLines, toolStubPlayback, userPartsOf, validateToolSessionKey, vercelOidc, waitWithSignal, withAuthChallenges, withVercelOidcProjectResolver, workflowHost };
