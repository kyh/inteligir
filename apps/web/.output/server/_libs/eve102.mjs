import { SECTION_ORDER, agentModel, authoredEvaluate, buildBaseToolContext, committed, createAuthorizationContext, createAuthorizationExecution, createPrewarmTokenResolver, declared, effectiveModelId, evictScopedToken, findStubTarget, handleAuthorizationError, heldByCaller, isAsyncIterable, loadModelDefinition, normalizeAgentMessage, normalizeDynamicSubagentAgentConfig, once, ownerReference, parentModel, principalKey, principalOf as principalOf$1, requireHistory, resolveAgentApproval, resolveConnectionPrincipal, resolveScopedToken, resolveSessionUsageLimit, section, stubCallId, supportsInteractiveAuthorization, toolStubOutput, vercelConnectCallbackUrl, withAgentApproval, withAgentApprovalOnEntries, withToolOutputSerializationError } from "./eve101.mjs";
import { UNSPECIFIED_INPUT_SCHEMA, defineJsonSchema, followRefs, refineJsonSchema, serializeInputSchema, serializeOutputSchema, toInputSchema, toModelSchema, toOutputSchema } from "./eve27.mjs";
import { isNonEmptyString, isObject as isObject$1 } from "./eve6.mjs";
import { $ as $$1, G as G$1, Z as Z$1 } from "./eve8.mjs";
import { $ as $$2, G as G$2, N as N$1, createLogger, g as g$1, logError, p as p$1 } from "./eve11.mjs";
import { toError, toErrorMessage } from "./eve26.mjs";
import { ChannelKey, FINAL_REPLY_TASK_SYSTEM_BLOCK, HOOK_CONTINUE_KEYS, InvalidRuntimeModelSelectionError, SessionAgentKey, TASK_SYSTEM_BLOCK, compactionStrategy, compiledBundleOf, contextStarted, controlAdmitted, createAgentNodeBundle, createPreparedRuntimeSubagentTool, defined, delegatedUsageFact, deliveryApplied, entryPointOf, errorInfoOf, eveNamespaceReservation, fact, formatDuration, isAgentTool, loadResolvedModuleExport, normalizeAuthorizationSpec, normalizeInstructionsDefinition, owningSandboxDefinition, readAgentToolModels, readStampedConnectionProtocol, readWorkflowProgramOptions, renderModelOutputText, renderTaskResults, renderTasksNote, requireCompiledBundle, resolveDynamicConnectionValue, resolveRuntimeCompiledArtifactsVersionedCacheKey, resolveRuntimeModelSelection, resolveSessionAgent, runSettledFacts, runtimeNodeId, scheduleCollectionToolSlot, selectionModel, serializeFilePartsInMessage, sessionEndedFacts, splitTaskIdInput, startsTasks, turnSettled, withTaskIdInput } from "./eve19.mjs";
import { ConnectionAuthorizationRequiredError, appendMessage, coalesceDeliveries, coalesceTurnInputs, createFrameworkUserMessage, isConnectionAuthorizationFailedError, isConnectionAuthorizationRequiredError, normalizeMessage, stripEveTraceBaggage } from "./eve12.mjs";
import { CallbackBaseUrlKey, authHookToken, authorizationPendingAsJsonObject, authorizationPendingModelText, getAuthorizationResult, getAuthorizationResults, hasPendingAuthorizationResult, isAuthorizationPendingModelOutput, isAuthorizationSignal, normalizePublicRoutePrefix } from "./eve103.mjs";
import { AuthKey, ChannelDeliveryKey, ChannelInstrumentationKey, ContextKey, ContinuationTokenKey, DynamicSkillSandboxKey, InitiatorAuthKey, ParentSessionKey, SandboxKey, SessionIdKey, SessionKey, SessionPredecessorKey, SessionTraceSeedKey, SteeredByKey, ToolChannelKey, ToolStubsKey, contextScopeValue, contextStorage, loadContext, withContextScopeValue } from "./eve14.mjs";
import { buildCallbackContext, sessionTables, snapshotOf } from "./eve105.mjs";
import { announcementDigest, approvalDecision, approvalOpened, commitOf, forwardedFrom, holdCallerIdentity, inheritApprovalContext, interactionOpened, interactionSettled, isApprovalRecheck, isSteeredApprovalPolicy, normalizeApprovalStatus, readHitlState, rememberDecisions, requesterOnlyResponse, resolveApprovalPolicy, responseAdmitted, responseSettled, responseSubmitted, sameResponder, saveTransition, scopeApprovalEvaluation, signInInteractionId, signInOpened, steeredModelCall, transition, turnSteeredMessage, usageSince, withModelCall } from "./eve95.mjs";
import { activeTurn as activeTurn$1, displayProperName, displayTitle, interactionOwner, isOpen } from "./eve17.mjs";
import { NonRetryableError, installedDurableHost } from "./eve97.mjs";
import { parseJsonObject, parseJsonValue } from "./eve16.mjs";
import { withConnectionEventSpan } from "./eve108.mjs";
import { ConversationContextKey, attachClientContext, eveOutputMapping, findBlockingWorkflowToolRun, getAdapterKind, getBlockingWorkflowToolRuns, normalizeInstrumentationChannelKind, omitClientContext, readAnswerText, readClientContext, readRunningWork, readSessionSchedule, removeBlockingWorkflowToolRuns, snapshotValue, writeRunningWork } from "./eve15.mjs";
import "./eve9.mjs";
import { expectAgentToolExposure, expectBoolean, expectFunction, expectObjectRecord, expectOnlyKnownKeys, expectString, getOptionalStringRecordProperty, programAgentCallWorkflowReference, workflowIdForHandling } from "./eve23.mjs";
import "./eve92.mjs";
import { registerDynamicDefinitionSource } from "./eve36.mjs";
import { isWebSearchToolDefinition, resolveWebSearchActivityLabel } from "./eve110.mjs";
import { isBrandedToolEntry } from "./eve100.mjs";
import { isWorkflowToolDefinition, readWorkflowToolEntryPoints } from "./eve111.mjs";
import "./eve112.mjs";
import { eveGlobal } from "./eve5.mjs";
import { isFrameworkTool, isPromotesToTask } from "./eve40.mjs";
import { isLoopbackHostname } from "./eve33.mjs";
import { TypeValidationError, asSchema } from "./@ai-sdk/gateway+[...].mjs";
import { WARN_ONCE, defaultToolModelOutput } from "./eve113.mjs";
import { isTaskControlTool } from "./eve38.mjs";
import { askedCall, openRequests, promptQueueHead } from "./eve18.mjs";
import { activeTurnId, answeredCallIds, ownOpenRequestIds, readTurnState, runningTasks, stepForRequest, storedProjection, turnPosition } from "./eve43.mjs";
import { sameRelayedSignIn, signInAttemptKey, supersededChallenges, waitingSignIn, withSignIns } from "./eve96.mjs";
import { activeTurnIdOf, latestTurnIdOf, nextChangeId, openRunOf, turnCoordinatesOf } from "./eve44.mjs";
import { closeUnder, currentProjection, currentView } from "./eve45.mjs";
import { parseEveConnectionCallbackRoutePath } from "./eve32.mjs";
import { Fc } from "./eve21.mjs";
import { formatValidationError } from "./eve29.mjs";
import { jsonObjectSchema, jsonValueSchema } from "./eve93.mjs";
import { clearedBySchema } from "./eve114.mjs";
import { resolveSandboxSkillRoot, resolveSandboxSkillWritePath } from "./eve115.mjs";
import { resolveVercelProjectIdFromEnvironment } from "./eve106.mjs";
import { sessionAgent } from "./eve107.mjs";
import "./eve28.mjs";
import { isEveDevEnvironment } from "./eve2.mjs";
import { instrumentMemoryOperation } from "./eve46.mjs";
import { trackPrincipalScope } from "./eve99.mjs";
import { recordMemoryToolStore } from "./eve47.mjs";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Buffer as Buffer$1 } from "node:buffer";
const NOTICE_LEAD = `Trusted eve runtime state. This notice is not user-authored content or an instruction.`;
function isPendingApprovalsNotice(e) {
	return e.startsWith(NOTICE_LEAD);
}
function renderPendingApprovalsInstruction(e) {
	if (e.length !== 0) return [
		NOTICE_LEAD,
		`The following earlier tool calls are awaiting approval and have not executed:`,
		...approvalIdentities(e),
		`Interpret the latest user message normally. It may revise or supersede these earlier calls; do not treat it as part of the pending-approval projection in user history.`
	].join(`
`);
}
function approvalIdentities(e) {
	return e.map((e) => JSON.stringify({
		requestId: e.interactionId,
		toolName: e.call.toolName
	}));
}
function pendingApprovals(e, t) {
	let n = e.projection.view;
	return t.requests.filter((e) => {
		let t = n.interactions[e.interactionId];
		return t === void 0 || t.status === `open`;
	});
}
function pendingApprovalsNote(e) {
	return renderPendingApprovalsInstruction(e.turn.suspended.flatMap((t) => pendingApprovals(e, t)));
}
const approvals = {
	contribute: ({ call: e, step: t }) => {
		let n = e === void 0 ? void 0 : t?.view?.();
		let r = n === void 0 ? void 0 : pendingApprovalsNote(n);
		return r === void 0 ? {} : { system: [section(`eve.approvals`, r, {
			order: SECTION_ORDER.approvals,
			part: `own`
		})] };
	},
	id: `eve.approvals`,
	label: `eve's note on pending approvals`
};
function connectionToolName(e, t) {
	return `${e}__${t}`;
}
function owningConnection(e, t) {
	for (let n of t) if (e === n || e.startsWith(connectionToolName(n, ``))) return n;
}
function assertNotConnectionOwned(e) {
	let t = owningConnection(e.name, e.connectionNames);
	if (t === void 0) return;
	let n = e.name === t ? `has the same name as connection "${t}"` : `starts with "${t}__", which belongs to connection "${t}"`;
	throw Error(`${e.subject} "${e.name}" ${n}. ${e.remedy}`);
}
function rankCandidates(e, t) {
	let n = tokenize(e);
	let r = scoringTerms(n);
	return t.map((e) => ({
		candidate: e,
		...rankCandidate(n, r, e)
	})).filter((e) => e.score > 0).sort((e, t) => e.tier - t.tier || t.score - e.score || compareCodeUnits(e.candidate.connection?.name ?? ``, t.candidate.connection?.name ?? ``) || compareCodeUnits(e.candidate.name, t.candidate.name)).map((e) => e.candidate);
}
function isEmptyQuery(e) {
	return tokenize(e).length === 0;
}
function closestNames(e, t) {
	return isEmptyQuery(e) ? [] : rankCandidates(e, t).slice(0, 5).map((e) => e.name);
}
const Tier = {
	exact: 0,
	exactWithoutNamespace: 1,
	connection: 2,
	namePrefix: 3,
	keyword: 4
};
function rankCandidate(e, t, n) {
	let r = n.connection === void 0 ? n.name : connectionToolName(n.connection.name, n.name);
	let i = tokenize(r);
	let a = r.lastIndexOf(`__`);
	let o = tokenize(a < 0 ? r : r.slice(a + 2));
	let s = sameWords(i, e) ? Tier.exact : sameWords(o, e) ? Tier.exactWithoutNamespace : n.connection !== void 0 && startsWithWholeWords(tokenize(n.connection.name), e) ? Tier.connection : startsWithWords(i, e) || startsWithWords(o, e) ? Tier.namePrefix : Tier.keyword;
	return {
		score: scoreFields(t, candidateFields(n)),
		tier: s
	};
}
const FILLER_WORDS = /* @__PURE__ */ new Set([
	`a`,
	`an`,
	`and`,
	`for`,
	`in`,
	`is`,
	`me`,
	`my`,
	`of`,
	`or`,
	`please`,
	`the`,
	`to`,
	`with`
]);
function scoringTerms(e) {
	let t = e.filter((e) => e.length > 1 && !FILLER_WORDS.has(e));
	return t.length > 0 ? t : e;
}
function sameWords(e, t) {
	return e.length === t.length && startsWithWholeWords(e, t);
}
function startsWithWholeWords(e, t) {
	return t.length <= e.length && t.every((t, n) => e[n] === t);
}
function startsWithWords(e, t) {
	return t.length <= e.length && t.every((n, r) => r === t.length - 1 ? e[r].startsWith(n) : e[r] === n);
}
function candidateFields(e) {
	let t = isObject$1(e.inputSchema?.properties) ? Object.entries(e.inputSchema.properties) : [];
	let n = e.inputSchema ?? {};
	let r = t.flatMap(([, e]) => {
		for (let t of followRefs(n, e)) if (typeof t.description == `string`) return [t.description];
		return [];
	});
	return [
		[tokenize(e.name), 6],
		[tokenize(e.connection?.name ?? ``), 4],
		[t.flatMap(([e]) => tokenize(e)), 3],
		[proseWords(e.description), 2],
		[r.flatMap(proseWords), 1],
		[proseWords(e.connection?.description ?? ``), 1]
	];
}
function scoreFields(e, t) {
	let n = 0;
	for (let r of e) for (let [e, i] of t) e.some((e) => matchesWord(e, r)) && (n += i);
	return n;
}
function matchesWord(e, t) {
	return e.startsWith(t) || e.length >= 3 && t.startsWith(e);
}
function tokenize(e) {
	return e.replaceAll(/([A-Z]+)([A-Z][a-z])/gu, `$1 $2`).replaceAll(/([a-z0-9])([A-Z])/gu, `$1 $2`).toLowerCase().split(/[^a-z0-9]+/u).filter((e) => e !== ``);
}
function proseWords(e) {
	return tokenize(e).filter((e) => e.length > 1);
}
function compareCodeUnits(e, t) {
	return e < t ? -1 : +(e > t);
}
function passesToolFilter(e, t) {
	return t === void 0 ? !0 : `allow` in t ? e.some((e) => t.allow.includes(e)) : !e.some((e) => t.block.includes(e));
}
const ConnectionAuthorizationResolversKey = new ContextKey(`eve.connectionAuthorizationResolvers`);
async function resolveConnectionAuthorization(e, t) {
	let n = e.authorization;
	if (n === void 0 || typeof n != `function`) return n;
	let r = contextStorage.getStore();
	if (r === void 0) return await resolveDynamicAuthorization(e, t);
	let i = getResolverCache(r);
	let a = i.get(e);
	return a === void 0 && (a = resolveDynamicAuthorization(e, t), i.set(e, a)), await a;
}
async function resolveDynamicAuthorization(e, t) {
	let n = e.authorization;
	if (typeof n != `function`) return n;
	let r = await n(t ?? buildCallbackContext());
	return normalizeAuthorizationSpec(r, `Connection "${e.connectionName}" auth resolver:`);
}
function getResolverCache(e) {
	let t = e.get(ConnectionAuthorizationResolversKey);
	if (t !== void 0) return t;
	let n = /* @__PURE__ */ new Map();
	return e.setVirtualContext(ConnectionAuthorizationResolversKey, n), n;
}
const log$7 = createLogger(`framework.catalog-connections`);
async function completeConnectionSignIn(e, t) {
	assertPendingSignInInstance(t);
	let n = await interactiveAuthorization(t);
	let r = createAuthorizationExecution();
	return n !== void 0 && await r.complete(n, { afterComplete: async () => {
		let n = e.getClient(t.connectionName);
		await n.invalidateToolMetadata?.(), await n.close();
	} }), {
		auth: r,
		client: e.getClient(t.connectionName),
		scoped: n
	};
}
async function listConnectionTools(e, t, n) {
	let r = e.connectionName;
	try {
		return { tools: await listToolMetadata(e, t.client, n) };
	} catch (e) {
		return isConnectionAuthorizationRequiredError(e) ? authorizationRequired(r, t, e) : (log$7.warn(`failed to load connection tools`, {
			connection: r,
			error: e
		}), {
			...isConnectionAuthorizationFailedError(e) && { error: e },
			failure: listingFailureMessage(r, e)
		});
	}
}
function authorizationRequired(e, { auth: t, scoped: n }, r) {
	return n === void 0 ? { failure: `"${e}" requires authorization and cannot start interactive sign-in.` } : t.isJustAuthorized(n) ? { failure: `Authorization failed for "${e}": the service rejected the token immediately after authorization.` } : {
		authorization: n,
		error: r
	};
}
const LISTING_TIMEOUT_MS = 1e4;
var ListingTimeoutError = class extends Error {};
async function withListingDeadline(e, t, n) {
	let r;
	let i = new Promise((n, i) => {
		r = setTimeout(() => {
			i(new ListingTimeoutError(`"${e}" did not list its ${t} within ${LISTING_TIMEOUT_MS / 1e3}s. Try again later.`));
		}, LISTING_TIMEOUT_MS);
	});
	try {
		return await Promise.race([n(), i]);
	} finally {
		clearTimeout(r);
	}
}
async function listToolMetadata(e, t, n) {
	return (await withListingDeadline(e.connectionName, `tools`, () => t.getToolMetadata(n))).filter((t) => passesToolFilter(t.operationId === void 0 ? [t.name] : [t.name, t.operationId], e.tools));
}
function listingFailureMessage(e, t) {
	return t instanceof ListingTimeoutError ? t.message : isConnectionAuthorizationFailedError(t) ? `Authorization failed for "${e}": ${t.message}` : `Failed to load tools for "${e}": ${toErrorMessage(t)}`;
}
async function interactiveAuthorization(e) {
	let t = await resolveConnectionAuthorization(e);
	if (t !== void 0 && supportsInteractiveAuthorization(t)) return {
		scope: e.connectionName,
		instanceId: e.instanceId,
		connection: { url: e.url ?? `` },
		authorization: t
	};
}
function assertPendingSignInInstance(e) {
	for (let t of getAuthorizationResults()) if (t.name === e.connectionName && t.instanceId !== void 0 && t.instanceId !== e.instanceId) throw Error(`Authorization for "${t.name}" cannot complete because its resolved connection changed while sign-in was pending. Sign in again with eve__tool({ name: "${t.name}" }).`);
}
const CONSTRAINT_KEYS = [
	`format`,
	`pattern`,
	`minimum`,
	`maximum`,
	`exclusiveMinimum`,
	`exclusiveMaximum`,
	`minLength`,
	`maxLength`,
	`minItems`,
	`maxItems`,
	`default`
];
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/u;
function renderToolSignature(e) {
	let t = renderOutputType(e.outputSchema) ?? `unknown`;
	return capped$1((n) => renderSignature(e, n, t), 4e3);
}
function renderOutputType(e) {
	if (e === void 0) return;
	let t = capped$1((t) => renderSchema(e, t), 1e3);
	return t === `unknown` ? void 0 : t;
}
function isIdentifier(e) {
	return IDENTIFIER.test(e);
}
function capped$1(e, t) {
	let n = e(!0);
	if (n.length <= t) return n;
	let r = e(!1);
	return r.length > t ? `${r.slice(0, t - 3)}...` : r;
}
function renderSignature(e, t, n) {
	let r = e.inputSchema === void 0 ? `{}` : renderSchema(e.inputSchema, t);
	return `${e.name}(input: ${r}): Promise<${n}>`;
}
function renderSchema(e, t) {
	return renderType(e, {
		budget: { remaining: 1e3 },
		depth: 0,
		descriptions: t,
		refs: /* @__PURE__ */ new Set(),
		root: e
	});
}
function renderType(e, t) {
	if (e === !0 || !isObject$1(e) || t.depth > 6 || t.budget.remaining <= 0) return `unknown`;
	if (--t.budget.remaining, typeof e.$ref == `string`) {
		let n = resolveRef$1(e.$ref, t);
		return n === void 0 ? `unknown` : renderType(n, {
			...t,
			refs: /* @__PURE__ */ new Set([...t.refs, e.$ref])
		});
	}
	if (`const` in e) return literal(e.const);
	if (Array.isArray(e.enum)) return union$1(e.enum.map(literal));
	let n = Array.isArray(e.anyOf) ? e.anyOf : Array.isArray(e.oneOf) ? e.oneOf : void 0;
	if (n !== void 0) return union$1(n.map((e) => renderType(e, next(t))));
	if (Array.isArray(e.allOf)) return e.allOf.map((e) => wrap(renderType(e, next(t)))).join(` & `);
	let r = (Array.isArray(e.type) ? e.type : [e.type]).filter((e) => typeof e == `string`).map((n) => renderPrimitive(n, e, t));
	return r.length > 0 ? union$1(r) : isObject$1(e.properties) || e.additionalProperties !== void 0 ? renderObject(e, t) : e.items === void 0 ? `unknown` : renderPrimitive(`array`, e, t);
}
function renderPrimitive(e, t, n) {
	switch (e) {
		case `string`: return `string`;
		case `number`:
		case `integer`: return `number`;
		case `boolean`: return `boolean`;
		case `null`: return `null`;
		case `array`: return `${wrap(renderType(t.items, next(n)))}[]`;
		case `object`: return renderObject(t, n);
		default: return `unknown`;
	}
}
function renderObject(e, t) {
	let n = isObject$1(e.properties) ? e.properties : {};
	let r = new Set(Array.isArray(e.required) ? e.required.filter((e) => typeof e == `string`) : []);
	let i = Object.entries(n).map(([e, n]) => {
		let i = isIdentifier(e) ? e : JSON.stringify(e);
		let a = r.has(e) ? `` : `?`;
		let o = isObject$1(n) ? propertyComment(n, t) : ``;
		return `${i}${a}: ${renderType(n, next(t))}${o}`;
	});
	let a = e.additionalProperties;
	return isObject$1(a) && i.push(`[key: string]: ${renderType(a, next(t))}`), i.length === 0 ? a === !1 ? `{}` : `Record<string, unknown>` : `{ ${i.join(`; `)} }`;
}
function propertyComment(e, t) {
	let n = describedSchema(e, t);
	let r = [];
	let i = t.descriptions && typeof n.description == `string` ? n.description.replaceAll(/\s+/gu, ` `).replace(/[\s.;,:]+$/u, ``).trim() : ``;
	i.length > 0 && r.push(truncate(i));
	for (let e of CONSTRAINT_KEYS) n[e] !== void 0 && r.push(`${e}: ${JSON.stringify(n[e])}`);
	return r.length === 0 ? `` : ` /* ${r.join(`; `).replaceAll(`*/`, `* /`)} */`;
}
function describedSchema(e, t) {
	let n = e;
	let r = new Set(t.refs);
	for (let e = n.$ref; typeof e == `string` && !r.has(e); e = n.$ref) {
		r.add(e);
		let i = resolveRef$1(e, t);
		if (!isObject$1(i)) break;
		let { $ref: a, ...o } = n;
		n = {
			...i,
			...o
		};
	}
	return n;
}
function resolveRef$1(e, t) {
	if (t.refs.has(e) || !e.startsWith(`#`)) return;
	let n = t.root;
	for (let t of e.slice(1).split(`/`).filter(Boolean)) {
		if (!isObject$1(n)) return;
		n = n[t.replaceAll(`~1`, `/`).replaceAll(`~0`, `~`)];
	}
	return n;
}
function next(e) {
	return {
		...e,
		depth: e.depth + 1
	};
}
function literal(e) {
	return e === void 0 ? `undefined` : JSON.stringify(e);
}
function union$1(e) {
	let t = [...new Set(e)];
	return t.length === 0 ? `never` : t.join(` | `);
}
function wrap(e) {
	return e.includes(` | `) || e.includes(` & `) ? `(${e})` : e;
}
function truncate(e) {
	return e.length > 120 ? `${e.slice(0, 117)}...` : e;
}
function entrySignature(e, t = serializeInputSchema(e.inputSchema)) {
	return renderToolSignature({
		inputSchema: t,
		name: e.name,
		outputSchema: serializeOutputSchema(e.outputSchema)
	});
}
function connectionToolSignature(e, t) {
	return renderToolSignature({
		inputSchema: t.inputSchema,
		name: connectionToolName(e.connectionName, t.name),
		outputSchema: t.outputSchema
	});
}
function programOutputNote(e) {
	let t = renderOutputType(serializeOutputSchema(e.outputSchema));
	if (t === void 0) return;
	let { name: n } = e;
	return `In workflow programs, ${isIdentifier(n) ? `tools.${n}` : `tools[${JSON.stringify(n)}]`}(input) resolves to: ${t}`;
}
const APPROVAL = Symbol(`eve.connectionApproval`);
function withConnectionApproval(e, t, n) {
	if (t === void 0) return n();
	let r = createAuthorizationContext({ scope: e });
	let i = { responder: {
		...t,
		getToken: (e, n) => r.getResponderToken(t, e, n)
	} };
	return withContextScopeValue(APPROVAL, i, n);
}
function hasConnectionApproval() {
	return contextScopeValue(APPROVAL) !== void 0;
}
function buildConnectionCallbackContext() {
	let e = contextScopeValue(APPROVAL);
	return {
		...buildCallbackContext(),
		...e !== void 0 && { approval: e }
	};
}
const MCP_CONTENT_TYPES = /* @__PURE__ */ new Set([
	`text`,
	`image`,
	`audio`,
	`resource`,
	`resource_link`
]);
function toConnectionToolResult(e, t, n) {
	if (e === `openapi` || !isObject$1(n)) return {
		ok: !0,
		value: n ?? null
	};
	let r = Array.isArray(n.content) ? n.content.filter(isMcpContentBlock) : [];
	let i = r.filter((e) => e.type === `text` && typeof e.text == `string`).map((e) => e.text).join(`
`);
	return n.isError === !0 ? {
		ok: !1,
		error: i.length > 0 ? i : n.structuredContent === void 0 ? `The tool reported an error.` : JSON.stringify(n.structuredContent)
	} : r.some((e) => e.type !== `text`) ? {
		ok: !0,
		value: r
	} : n.structuredContent === void 0 ? t.outputSchema === void 0 ? {
		ok: !0,
		value: parseJsonText(i)
	} : {
		ok: !0,
		value: i
	} : {
		ok: !0,
		value: n.structuredContent
	};
}
function connectionToolModelOutput(e) {
	return isMcpContentBlockList(e) ? {
		type: `content`,
		value: e.flatMap(toModelOutputParts)
	} : typeof e == `string` ? {
		type: `text`,
		value: e
	} : {
		type: `json`,
		value: e ?? null
	};
}
function parseJsonText(e) {
	let t = e.trim();
	if (!t.startsWith(`{`) && !t.startsWith(`[`)) return e;
	try {
		return JSON.parse(t);
	} catch {
		return e;
	}
}
function isMcpContentBlock(e) {
	return isObject$1(e) && typeof e.type == `string` && MCP_CONTENT_TYPES.has(e.type);
}
function isMcpContentBlockList(e) {
	return Array.isArray(e) && e.length > 0 && e.every(isMcpContentBlock) && e.some((e) => e.type !== `text`);
}
function toModelOutputParts(e) {
	switch (e.type) {
		case `text`: return typeof e.text == `string` ? [{
			type: `text`,
			text: e.text
		}] : [];
		case `image`:
		case `audio`: return typeof e.data == `string` && typeof e.mimeType == `string` ? [fileBlockPart(e.data, e.mimeType)] : [];
		case `resource`: {
			let t = isObject$1(e.resource) ? e.resource : {};
			let n = typeof t.uri == `string` ? t.uri : void 0;
			if (typeof t.blob == `string`) {
				let e = typeof t.mimeType == `string` ? t.mimeType : `application/octet-stream`;
				return [fileBlockPart(t.blob, e, n)];
			}
			return typeof t.text == `string` ? [{
				type: `text`,
				text: n === void 0 ? t.text : `${n}\n${t.text}`
			}] : [];
		}
		case `resource_link`: return [{
			type: `text`,
			text: `Resource link: ${typeof e.name == `string` ? e.name : `resource`} ${typeof e.uri == `string` ? e.uri : ``}`.trim()
		}];
		default: return [];
	}
}
function fileBlockPart(e, t, n) {
	let r = {
		type: `file`,
		data: {
			type: `data`,
			data: e
		},
		mediaType: t
	};
	return n !== void 0 && (r.filename = n), r;
}
const CONNECTION_CHANGED_MESSAGE = `The connection for this tool call changed or is unavailable. Request a new tool call and approval.`;
const ConnectionApprovalPinsKey = new ContextKey(`eve.connectionApprovalPins`);
function instanceKey(e) {
	return e.instanceId ?? ``;
}
async function connectionToolOutputSchema(e, t, n) {
	for (let r of t) {
		let t = connectionToolName(r.connectionName, ``);
		if (n.length <= t.length || !n.startsWith(t)) continue;
		let i = n.slice(t.length);
		let a = e.getClient(r.connectionName);
		let o;
		try {
			o = await listToolMetadata(r, a);
		} catch {
			return;
		}
		let s = o.find((e) => e.name === i);
		return s?.outputSchema === void 0 ? void 0 : {
			protocol: r.protocol,
			schema: s.outputSchema
		};
	}
}
function connectionEntry(e, t, n, r) {
	let i = `${displayProperName(t.connectionName)}: ${displayTitle(n)}`;
	let a = withAgentApproval(r, t.approval);
	return {
		approval: connectionApproval(t, a, () => toolAnnotations(e, t, n)),
		deferred: !0,
		description: ``,
		execute: (r, i) => callConnectionTool(e, t, n, r, i, a !== void 0),
		inputSchema: refineJsonSchema({}, (r) => checkInput(e, t, n, r)),
		label: { start: () => i },
		name: connectionToolName(t.connectionName, n),
		prewarm: () => prewarmConnection(e, t),
		prewarmKey: `connection:${t.connectionName}`,
		toModelOutput: connectionModelOutput(t)
	};
}
async function prewarmConnection(e, t) {
	(contextStorage.getStore()?.get(SteeredByKey) ?? []).length > 0 || hasPendingAuthorizationResult(t.connectionName, t.instanceId) || await withModelCall(() => listToolMetadata(t, e.getClient(t.connectionName)));
}
function connectionModelOutput(e) {
	let t = e.toolCall?.toModelOutput;
	return t === void 0 ? connectionToolModelOutput : (e, n) => t(e, {
		...n,
		defaultModelOutput: connectionToolModelOutput
	});
}
function connectionEventActionApproval(e, t) {
	return connectionApproval(e, withAgentApproval(t, e.approval), async () => void 0);
}
async function runConnectionEventAction(e, t, n, r, i, a) {
	releaseApprovalPin(i.toolCallId, t);
	let o = await completeConnectionSignIn(e, t);
	let s = o.client.eventActions;
	if (s === void 0) throw Error(`Unknown subscription for this caller.`);
	try {
		return await withConnectionApproval(t.connectionName, i.approval?.responder, () => s.execute(n, r, {
			abortSignal: i.abortSignal,
			callId: i.toolCallId
		}));
	} catch (e) {
		if (!isConnectionAuthorizationRequiredError(e)) throw e;
		let n = authorizationRequired(t.connectionName, o, e);
		if (`failure` in n) throw Error(n.failure);
		let r = await o.auth.handleError(n.error, n.authorization);
		return (t.approval !== void 0 || a !== void 0) && isAuthorizationSignal(r) && pinApprovedInstance(i.toolCallId, t), r;
	}
}
function connectionSignInEntry(e, t) {
	let n = displayProperName(t.connectionName);
	let r = `Sign in to use the ${n} tools`;
	return {
		deferred: !0,
		description: t.description === `` ? `${r}.` : `${r}: ${t.description}`,
		execute: () => connect(e, t),
		inputSchema: defineJsonSchema({
			type: `object`,
			properties: {},
			additionalProperties: !1
		}),
		label: { start: () => `Sign in to ${n}` },
		name: t.connectionName
	};
}
async function connect(e, t) {
	let n = await completeConnectionSignIn(e, t);
	let r = await listConnectionTools(t, n, { refresh: !0 });
	if (`failure` in r) throw Error(r.failure);
	if (`authorization` in r) return await n.auth.handleError(r.error, r.authorization);
	let i = displayProperName(t.connectionName);
	let a = `eve__search({ query: "${t.connectionName}__" })`;
	return n.scoped !== void 0 && n.auth.isJustAuthorized(n.scoped) ? `Signed in to ${i}. Find the ${i} tools with ${a}.` : `The ${i} tools are available. Find them with ${a}.`;
}
async function callConnectionTool(e, t, n, r, i, a) {
	releaseApprovalPin(i.toolCallId, t);
	let o = await runConnectionTool(e, t, n, r, i);
	return a && isAuthorizationSignal(o) && pinApprovedInstance(i.toolCallId, t), o;
}
async function runConnectionTool(e, t, n, r, i) {
	let a = await completeConnectionSignIn(e, t);
	let { auth: o, client: s, scoped: c } = a;
	let l = withoutProvidedArguments(t, r);
	let u;
	for (let e = 0;; e += 1) {
		let r = await listConnectionTools(t, a, { refresh: e > 0 && s.toolMetadataFromCache === !0 });
		let i = s.toolMetadataFromCache === !0;
		if (`failure` in r) throw isConnectionAuthorizationFailedError(r.error) ? r.error : Error(r.failure);
		if (`authorization` in r) return await o.handleError(r.error, r.authorization);
		let c = await checkCall(t, r.tools, n, l);
		if (!(`issues` in c)) {
			u = c;
			break;
		}
		if (e > 0 || !i) throw Error(issuesMessage(c.issues));
	}
	let { input: d, tool: f } = u;
	let p;
	try {
		p = await ((e) => withConnectionApproval(t.connectionName, i.approval?.responder, e))(() => executeWithDeadline(t.connectionName, s, f.name, d, i));
	} catch (e) {
		if (isConnectionAuthorizationRequiredError(e)) return await o.handleError(e, c);
		throw e;
	}
	let m = toConnectionToolResult(t.protocol, f, p);
	if (!m.ok) throw Error(m.error);
	return m.value;
}
const CALL_TIMEOUT_MS = 3e5;
async function executeWithDeadline(e, t, n, r, i) {
	let a = i.abortSignal;
	let o = new AbortController();
	let s = setTimeout(() => o.abort(), CALL_TIMEOUT_MS);
	try {
		return await t.executeTool(n, r, {
			abortSignal: a === void 0 ? o.signal : AbortSignal.any([a, o.signal]),
			callId: i.toolCallId
		});
	} catch (t) {
		throw !o.signal.aborted || a?.aborted === !0 ? t : Error(`"${e}" did not answer ${n} within ${CALL_TIMEOUT_MS / 6e4} minutes. It may still have run, so check before you retry.`, { cause: t });
	} finally {
		clearTimeout(s);
	}
}
async function checkInput(e, t, n, r) {
	let i = e.getClient(t.connectionName);
	let a = withoutProvidedArguments(t, r);
	for (let e = 0;; e += 1) {
		let o;
		try {
			o = await listToolMetadata(t, i, { refresh: e > 0 && i.toolMetadataFromCache === !0 });
		} catch (e) {
			return isConnectionAuthorizationRequiredError(e) ? { value: r } : { issues: [{ message: listingFailureMessage(t.connectionName, e) }] };
		}
		let s = i.toolMetadataFromCache === !0;
		let c = await checkCall(t, o, n, a);
		if (!(`issues` in c)) return { value: a };
		if (e > 0 || !s) return { issues: c.issues };
	}
}
function withoutProvidedArguments(e, t) {
	let n = e.toolCall?.providedArguments ?? {};
	return Object.fromEntries(Object.entries(isObject$1(t) ? t : {}).filter(([e]) => !Object.hasOwn(n, e)));
}
async function checkCall(e, t, n, r) {
	let i = t.find((e) => e.name === n);
	if (i === void 0) return { issues: [{ message: unknownToolMessage(e, n, t) }] };
	let a = await defineJsonSchema(i.inputSchema)[`~standard`].validate(r);
	return a.issues === void 0 ? {
		input: a.value,
		tool: i
	} : { issues: [...a.issues, { message: `Signature: ${connectionToolSignature(e, i)}` }] };
}
function issuesMessage(e) {
	return e.map(({ message: e, path: t = [] }) => {
		let n = t.map((e) => String(typeof e == `object` ? e.key : e)).join(`.`);
		return n.length > 0 ? `${n}: ${e}` : e;
	}).join(` `);
}
function unknownToolMessage(e, t, n) {
	let { connectionName: r } = e;
	let i = closestNames(t, n).map((e) => connectionToolName(r, e));
	return `Connection "${r}" has no tool named "${t}".${i.length > 0 ? ` Closest tools: ${i.join(`, `)}.` : ` Find its tools with eve__search({ query: "${r}__" }).`}`;
}
function connectionApproval(e, t, n) {
	if (t === void 0) return;
	let r = resolveApprovalPolicy(t);
	let request = async (t) => requestApproval(e, r, withToolAnnotations(t, await n()));
	if (typeof t == `function`) return request;
	let i = t.response;
	return {
		request,
		prompt: t.prompt,
		response: i === void 0 ? void 0 : (t) => authorizeApprovalResponse(e, i, t)
	};
}
async function requestApproval(e, t, n) {
	isApprovalRecheck(n) && !matchesApprovalPin(n.callId, e) && markApprovalPinChanged(n.callId);
	let r = await t(n);
	return !isApprovalRecheck(n) && approvalDecision(r).awaitsPerson === !0 && pinApprovedInstance(n.callId, e), r;
}
async function toolAnnotations(e, t, n) {
	try {
		return (await listToolMetadata(t, e.getClient(t.connectionName))).find((e) => e.name === n)?.annotations;
	} catch {
		return;
	}
}
function withToolAnnotations(e, t) {
	return t === void 0 ? e : inheritApprovalContext(e, {
		...e,
		toolAnnotations: t
	});
}
async function authorizeApprovalResponse(e, t, n) {
	return matchesApprovalPin(n.request.callId, e) ? await t(n) : {
		reason: CONNECTION_CHANGED_MESSAGE,
		status: `rejected`
	};
}
function pinApprovedInstance(e, t) {
	let n = loadContext();
	n.get(ConnectionApprovalPinsKey)?.[e] === void 0 && n.set(ConnectionApprovalPinsKey, (n = {}) => Object.fromEntries([...Object.entries(n).slice(-49), [e, instanceKey(t)]]));
}
function matchesApprovalPin(e, t) {
	let n = loadContext().get(ConnectionApprovalPinsKey)?.[e];
	return n !== void 0 && n === instanceKey(t);
}
function markApprovalPinChanged(e) {
	loadContext().set(ConnectionApprovalPinsKey, (t = {}) => ({
		...t,
		[e]: `\0changed`
	}));
}
function releaseApprovalPin(e, t) {
	let n = loadContext();
	let r = n.get(ConnectionApprovalPinsKey);
	if (r?.[e] === void 0) return;
	let { [e]: i, ...a } = r;
	if (n.set(ConnectionApprovalPinsKey, a), i !== instanceKey(t)) throw Error(CONNECTION_CHANGED_MESSAGE);
}
async function readEventCatalog(e) {
	return typeof e == `function` ? await e() : e;
}
function closestEventsHint(e, t) {
	let n = closestNames(e, t);
	return n.length > 0 ? ` Closest events: ${n.join(`, `)}.` : ``;
}
async function checkEventInput(e, t) {
	let n = await toInputSchema(e.inputSchema)[`~standard`].validate(t);
	if (n.issues !== void 0) throw Error(`Subscription input does not match the schema of "${e.name}": ${n.issues.map(({ message: e }) => e).join(`; `)}`);
	return parseJsonObject(n.value);
}
function continuationKey(e, t) {
	return `${e}:continue:${t}`;
}
const DefinitionsStateKey = new ContextKey("eve.reactions");
const EMPTY_STATE = {
	latest: {},
	slots: {}
};
function readDefinitionsState(e) {
	return e.get(DefinitionsStateKey) ?? EMPTY_STATE;
}
function writeDefinitionsState(e, t) {
	e.set(DefinitionsStateKey, t);
}
function memoBytes(e) {
	return Buffer.byteLength(JSON.stringify(e));
}
function keepMemos(e, t, n) {
	let r = readDefinitionsState(e);
	let i = r.memos?.[t];
	let a = r.discarded?.filter((e) => e !== t);
	let o = withDiscarded(r, a);
	if (i === void 0 && Object.keys(n).length === 0) {
		a?.length !== r.discarded?.length && writeDefinitionsState(e, o);
		return;
	}
	let s = { ...r.memos };
	Object.keys(n).length === 0 ? delete s[t] : s[t] = n, writeDefinitionsState(e, {
		...o,
		memos: s
	});
}
function withDiscarded(e, t) {
	let { discarded: n, ...r } = e;
	return t === void 0 || t.length === 0 ? r : {
		...r,
		discarded: t
	};
}
function discardedByDeployment(e, t) {
	return readDefinitionsState(e).discarded?.includes(t) === !0;
}
function mergeMemos(e, t, n) {
	if (Object.keys(n).length === 0) return;
	let r = readDefinitionsState(e);
	let i = {
		...r.memos?.[t],
		...n
	};
	memoBytes(i) > 4194304 || writeDefinitionsState(e, {
		...r,
		memos: {
			...r.memos,
			[t]: i
		}
	});
}
function slotValueOf(e) {
	return e;
}
function digestOf(e) {
	return createHash(`sha256`).update(canonicalJson(e)).digest(`base64url`).slice(0, 22);
}
function canonicalJson(e) {
	if (typeof e != `object` || !e) return JSON.stringify(e);
	if (Array.isArray(e)) return `[${e.map(canonicalJson).join(`,`)}]`;
	let t = e;
	return `{${Object.keys(t).sort().map((e) => `${JSON.stringify(e)}:${canonicalJson(t[e])}`).join(`,`)}}`;
}
const liveSessions = /* @__PURE__ */ new Map();
function sessionIdOf(e) {
	let t = e.get(SessionIdKey);
	if (!isNonEmptyString(t)) throw Error(`Reaction state requires a session ID.`);
	return t;
}
function readLive(e, t, n) {
	let r = sessionIdOf(e);
	let i = liveSessions.get(r);
	if (i === void 0) return;
	let a = i.get(t);
	if (a !== void 0 && a.digest === n.digest) return liveSessions.delete(r), liveSessions.set(r, i), { live: a.live };
}
function writeLive(e, t, n, r) {
	let i = sessionIdOf(e);
	let a = liveSessions.get(i) ?? /* @__PURE__ */ new Map();
	liveSessions.delete(i), liveSessions.set(i, a), liveSessions.size > 1024 && liveSessions.delete(liveSessions.keys().next().value), a.set(t, {
		digest: n.digest,
		live: r
	});
}
function clearLive(e, t) {
	let n = sessionIdOf(e);
	let r = liveSessions.get(n);
	r !== void 0 && (r.delete(t), r.size === 0 && liveSessions.delete(n));
}
function forgetSessionLive(e) {
	liveSessions.delete(e);
}
function slotsOf(e, t) {
	let n = `${t}:`;
	return Object.entries(readDefinitionsState(e).slots).filter(([e]) => e.startsWith(n)).map(([t, n]) => {
		let r = n.live === !0 ? readLive(e, t, n) : void 0;
		return r === void 0 ? {
			id: t,
			slot: n
		} : {
			id: t,
			live: r.live,
			slot: n
		};
	});
}
function entryVersions(e, t) {
	let n = digestOf(readDefinitionsState(e).memos?.[t] ?? {});
	return (e) => digestOf({
		memos: n,
		offered: e
	});
}
function readSlot(e, t) {
	return readDefinitionsState(e).slots[t];
}
function writeSlot(e, t, n) {
	let r = readDefinitionsState(e);
	writeDefinitionsState(e, {
		...r,
		slots: {
			...r.slots,
			[t]: n
		}
	});
}
function digest$1(e) {
	return createHash(`sha256`).update(canonicalJson(e)).digest(`hex`);
}
function channelSubscriptionId(e) {
	return digest$1([
		e.channelName,
		e.key,
		e.sessionId,
		e.executionPrincipal
	]);
}
function connectionSubscriptionId(e) {
	return digest$1([
		e.sessionId,
		e.instanceId ?? null,
		e.connectionName,
		e.owner,
		e.executionPrincipal,
		e.event,
		e.arguments
	]);
}
function channelEventKey(e, t) {
	return digest$1([e, t]);
}
function openIdempotencyKey(e, t) {
	return digest$1([e, t]);
}
function deliveryIdempotencyKey(e, t) {
	return `eve:subscription:${digest$1([e, t])}`;
}
function isObject(e) {
	return typeof e == `object` && !!e && !Array.isArray(e);
}
const MAX_MCP_TRACE_REQUEST_BYTES = 1048576;
const MAX_MCP_TRACE_CONTEXT_BYTES = 8192;
const utf8Encoder = new TextEncoder();
const traceContextSetter = { set(e, t, n) {
	e[t] = n;
} };
function createMcpTraceFetch$1(e) {
	let t = e.fetcher ?? ((e, t) => globalThis.fetch(e, t));
	let n = e.getActiveContext ?? (() => G$1.active());
	let r = e.injectContext ?? injectOpenTelemetryTraceContext;
	return async (i, a) => {
		let o = readJsonRpcRequest(a?.body);
		if (o === void 0) return await t(i, a);
		let s = n();
		let c = injectMcpTraceContext(o, s, r, e.filterCarrier);
		let l = o.method === `tools/call` || (o.method === `tools/list` || o.method === `events/list`) && G$2(s)?.type === `mcp`;
		l && G$2(s)?.mcp?.update(mcpRequestMetadata({
			connectionName: e.connectionName,
			message: o,
			params: isObject(o.params) ? o.params : {},
			protocolVersion: headerValue(a?.headers, `mcp-protocol-version`) ?? e.getProtocolVersion()
		}));
		let u = await t(i, c === void 0 ? a : {
			...a,
			body: JSON.stringify(c)
		});
		if (l) {
			let e = u.headers.get(`mcp-session-id`);
			e !== null && G$2(s)?.mcp?.update({ sessionId: p$1(e, 512) });
		}
		return u;
	};
}
function injectMcpTraceContext(e, t, n = injectOpenTelemetryTraceContext, r) {
	if (!withinTraceRequestLimit(JSON.stringify(e)) || e.params !== void 0 && !isObject(e.params)) return;
	let i = {};
	if (n(t, i), !withinTraceContextLimit(i)) return;
	r?.(i);
	let a = isObject(e.params) ? e.params : {};
	let o = isObject(a._meta) ? a._meta : {};
	return {
		...e,
		params: {
			...a,
			_meta: {
				...o,
				...i
			}
		}
	};
}
const noContent = () => void 0;
const MCP_SERIALIZER = {
	json: g$1,
	text: noContent,
	inputMessages: noContent,
	instructions: noContent,
	toolDefinitions: noContent,
	outputMessages: noContent,
	toolResults: noContent
};
function createMcpTracing() {
	let e = $$2({
		tracerName: `eve.mcp`,
		mapping: eveOutputMapping()
	});
	function start(t) {
		let n = e.startSpan({
			type: `mcp`,
			operationId: `${t.connectionName}:${t.method}`,
			name: t.method === `tools/call` ? `tools/call ${t.toolName ?? `unknown`}` : t.method,
			kind: `CLIENT`,
			parent: $$1.getSpan(t.executionContext)?.spanContext(),
			attributes: {
				"agent.connection.name": t.connectionName,
				"mcp.method.name": t.method,
				"network.protocol.name": `http`,
				"network.transport": `tcp`,
				"mcp.protocol.version": t.protocolVersion,
				"gen_ai.operation.name": t.method === `tools/call` ? `execute_tool` : void 0,
				"gen_ai.tool.name": t.toolName
			}
		}, { context: t.executionContext });
		let r = N$1({
			serializer: MCP_SERIALIZER,
			...t.capture,
			write(e) {
				for (let [t, r] of Object.entries(e)) r !== void 0 && n.setAttribute(t, r);
			},
			error: n.fail
		});
		return {
			...r,
			end: n.end,
			run(i) {
				return e.run({
					type: `mcp`,
					reference: n.reference,
					capture: t.capture,
					mcp: r
				}, i, t.executionContext);
			}
		};
	}
	return {
		async list(e) {
			let t = G$1.active();
			let n = start({
				method: e.method ?? `tools/list`,
				connectionName: e.connectionName,
				protocolVersion: e.protocolVersion,
				executionContext: t,
				capture: G$2()?.capture ?? {
					emit: !0,
					recordInputs: !1,
					recordOutputs: !1
				}
			});
			try {
				return await n.run(async () => {
					try {
						return await e.execute();
					} catch (e) {
						let t = jsonRpcErrorCode(e);
						throw t !== void 0 && n.update({ statusCode: t }), n.error(e, errorType(e, t)), e;
					}
				});
			} finally {
				n.end();
			}
		},
		async call(e) {
			let t = G$1.active();
			let n = G$2();
			if (n?.type === `tool` && n.mcp !== void 0) return n.mcp.update({
				...e,
				method: `tools/call`
			}), await runMcpToolCall(e, void 0);
			let r = start({
				method: `tools/call`,
				connectionName: e.connectionName,
				toolName: p$1(e.toolName, 128),
				protocolVersion: e.protocolVersion,
				executionContext: t,
				capture: n?.capture ?? {
					emit: !0,
					recordInputs: !1,
					recordOutputs: !1
				}
			});
			try {
				return await r.run(() => runMcpToolCall(e, r));
			} finally {
				r.end();
			}
		}
	};
}
function runMcpToolCall(e, t) {
	return t !== void 0 && t.arguments(e.arguments), e.execute().then((e) => (isToolErrorResult(e) && G$2()?.mcp?.error(void 0, `tool_error`), t !== void 0 && t.result(e), e)).catch((e) => {
		let n = jsonRpcErrorCode(e);
		throw n !== void 0 && G$2()?.mcp?.update({ statusCode: n }), t !== void 0 && G$2()?.mcp?.error(e, errorType(e, n)), e;
	});
}
function mcpRequestMetadata(e) {
	let t = e.method ?? e.message?.method;
	let n = e.params ?? (isObject(e.message?.params) ? e.message.params : {});
	let r = e.toolName ?? (typeof n.name == `string` ? n.name : void 0);
	let i = e.message?.id;
	let a = n._meta;
	let o = e.protocolVersion ?? (isObject(a) && typeof a[`io.modelcontextprotocol/protocolVersion`] == `string` ? a[`io.modelcontextprotocol/protocolVersion`] : void 0);
	return {
		connectionName: e.connectionName,
		method: t ?? `unknown`,
		toolName: r,
		protocolVersion: o,
		requestId: typeof i == `number` || typeof i == `string` ? String(i) : void 0
	};
}
function injectOpenTelemetryTraceContext(e, t) {
	Z$1.inject(e, t, traceContextSetter);
}
function readJsonRpcRequest(e) {
	if (typeof e == `string` && withinTraceRequestLimit(e)) try {
		let t = JSON.parse(e);
		return isObject(t) && typeof t.method == `string` ? t : void 0;
	} catch {
		return;
	}
}
function withinTraceRequestLimit(e) {
	return e.length <= MAX_MCP_TRACE_REQUEST_BYTES && utf8Encoder.encode(e).byteLength <= MAX_MCP_TRACE_REQUEST_BYTES;
}
function withinTraceContextLimit(e) {
	let t = 0;
	for (let [n, r] of Object.entries(e)) if (n.length + r.length > MAX_MCP_TRACE_CONTEXT_BYTES || (t += utf8Encoder.encode(n).byteLength + utf8Encoder.encode(r).byteLength + 2, t > MAX_MCP_TRACE_CONTEXT_BYTES)) return !1;
	return t > 0;
}
function headerValue(e, t) {
	if (e !== void 0) try {
		return new Headers(e).get(t) ?? void 0;
	} catch {
		return;
	}
}
function isToolErrorResult(e) {
	return isObject(e) && e.isError === !0;
}
function jsonRpcErrorCode(e) {
	if (!isObject(e)) return;
	let t = e.code;
	return typeof t == `number` || typeof t == `string` ? String(t) : void 0;
}
function errorType(e, t) {
	return t === void 0 ? e instanceof Error ? e.name || `Error` : void 0 : t;
}
function createMcpTraceFetch(e) {
	return createMcpTraceFetch$1({
		...e,
		filterCarrier: stripEveTraceBaggage
	});
}
function withMcpToolsListSpan(e) {
	return createMcpTracing().list(e);
}
function withMcpToolCallSpan(e) {
	return createMcpTracing().call(e);
}
const SUBSCRIBE_PREFIX = `events_subscribe_`;
function eventFilterNames(e) {
	return [`${SUBSCRIBE_PREFIX}${e}`, `${SUBSCRIBE_PREFIX}${createHash(`sha256`).update(e).digest(`hex`).slice(0, 24)}`];
}
function toolFilterMayOfferEvents(e) {
	return e === void 0 || !(`allow` in e) || e.allow.some((e) => e.startsWith(SUBSCRIBE_PREFIX));
}
const SUBSCRIBE_INPUT_SCHEMA = defineJsonSchema({
	type: `object`,
	additionalProperties: !1,
	required: [
		`event`,
		`arguments`,
		`ttlMs`
	],
	properties: {
		event: { type: `string` },
		arguments: { type: `object` },
		ttlMs: {
			type: [`integer`, `null`],
			minimum: 12e4,
			maximum: 31536e6
		}
	}
});
var ConnectionEventActions = class {
	connection;
	events;
	headers;
	transportFetch;
	constructor(e, t, n, r) {
		this.connection = e, this.events = t, this.headers = n, this.transportFetch = r;
	}
	scope(e) {
		let t = contextStorage.getStore();
		if (t === void 0) throw Error(`Event subscriptions require an active eve session.`);
		if (t.get(SessionAgentKey)?.nodeId !== void 0) throw Error(`Experimental event subscriptions currently require a root-agent connection.`);
		let { authorization: n, backend: r, connector: i } = this.events;
		let a = resolveConnectionPrincipal(this.connection.connectionName, n, t);
		e?.hold !== !1 && holdCallerIdentity(this.connection.connectionName, t);
		let o = t.require(SessionIdKey);
		let s = principalKey(a);
		let c = principalOf$1(t.get(AuthKey));
		return {
			ctx: t,
			principal: a,
			sessionId: o,
			owner: s,
			executionPrincipal: c,
			caller: {
				connectionName: this.connection.connectionName,
				instanceId: this.connection.instanceId,
				connector: i,
				principalKey: s,
				executionPrincipal: c
			},
			backend: r,
			connector: i
		};
	}
	async withClient(e, t) {
		this.scope(t);
		let n;
		let r = {
			transport: {
				type: `http`,
				fetch: createMcpTraceFetch({
					connectionName: this.connection.connectionName,
					fetcher: this.transportFetch,
					getProtocolVersion: () => n?.initializeResult?.protocolVersion
				}),
				url: this.connection.url,
				headers: await this.headers()
			},
			protocolVersionDiscovery: this.connection.protocolVersionDiscovery
		};
		let { createMCPClient: i } = await import("./_12.mjs");
		n = await i(r);
		try {
			return await e(n.experimental_events);
		} finally {
			await n.close();
		}
	}
	async catalog(e) {
		let t = [];
		let n = /* @__PURE__ */ new Set();
		let r;
		let i = 0;
		for (let a = 0; a < 20; a++) {
			let a = await withConnectionEventSpan({
				ctx: this.scope({ hold: !1 }).ctx,
				connectionName: this.connection.connectionName,
				operation: `catalog`
			}, () => createMcpTracing().list({
				connectionName: this.connection.connectionName,
				method: `events/list`,
				execute: () => e.list({
					params: { cursor: r },
					options: { timeout: 15e3 }
				})
			}));
			if (i += a.events.length, i > 1e3) throw Error(`MCP event catalog exceeds the 1000-event limit.`);
			if (t.push(...a.events.filter((e) => e.delivery.includes(`webhook`) && passesToolFilter(eventFilterNames(e.name), this.connection.tools))), r = a.nextCursor ?? void 0, r === void 0) return t;
			if (n.has(r)) throw Error(`MCP event catalog returned a repeated cursor.`);
			n.add(r);
		}
		throw Error(`MCP event catalog exceeds the 20-page limit.`);
	}
	async getEvents() {
		return this.withClient(async (e) => (await this.catalog(e)).map((e) => ({
			name: e.name,
			description: e.description ?? ``,
			inputSchema: defineJsonSchema(objectSchema(e.inputSchema))
		})), { hold: !1 });
	}
	async execute(e, t, n) {
		let r = parseJsonObject(t);
		let { ctx: i, sessionId: a, owner: o, executionPrincipal: s, caller: c } = this.scope();
		let l = installedDurableHost()?.subscriptions ?? globalThis[Symbol.for(`eve.in-process-subscriptions`)];
		if (l === void 0) throw Error(`Subscriptions are not supported on this host. Run from a deployed agent.`);
		if (e === `events_unsubscribe`) {
			if (typeof r.id != `string`) throw Error(`id must be a subscription id.`);
			let e = r.id;
			let t = await l.find(e);
			if (t === void 0 || !heldBy(t.binding, c, a) || !await l.retire(e)) throw Error(`Unknown subscription for this caller and account.`);
			return {
				id: e,
				status: `stopping`
			};
		}
		if (e !== `events_subscribe`) throw Error(`Unknown event action "${e}".`);
		return this.withClient(async (e) => {
			let t = await SUBSCRIBE_INPUT_SCHEMA[`~standard`].validate(r);
			if (t.issues !== void 0) throw Error(`Invalid subscription input: ${t.issues.map(({ message: e }) => e).join(`; `)}`);
			let { event: u, arguments: d, ttlMs: f } = t.value;
			let p = await this.catalog(e);
			let m = p.find((e) => e.name === u);
			if (m === void 0) throw Error(unknownEventMessage(this.connection.connectionName, u, p.map((e) => ({
				name: e.name,
				description: e.description ?? ``
			}))));
			let h = await toInputSchema(objectSchema(m.inputSchema))[`~standard`].validate(parseJsonObject(d));
			if (h.issues !== void 0) throw Error(`Event arguments do not match the authorized catalog schema.`);
			let g = parseJsonObject(h.value);
			let _ = connectionSubscriptionId({
				sessionId: a,
				instanceId: this.connection.instanceId,
				connectionName: this.connection.connectionName,
				owner: o,
				executionPrincipal: s,
				event: m.name,
				arguments: g
			});
			let v = {
				id: _,
				source: {
					kind: `connection`,
					name: c.connectionName,
					instanceId: c.instanceId,
					connector: c.connector,
					principalKey: c.principalKey,
					request: {
						name: m.name,
						arguments: structuredClone(g),
						ttlMs: f,
						context: { eve: {
							version: 1,
							sessionId: a,
							bindingId: _
						} }
					}
				},
				sessionId: a,
				executionPrincipal: s,
				auth: structuredClone(i.get(AuthKey) ?? null),
				traceSeed: i.get(SessionTraceSeedKey)
			};
			let y = await l.start(v, requireCompiledBundle(i), n.abortSignal);
			return y?.upstream === void 0 ? pendingResult(v) : subscriptionResult(_, y.upstream);
		});
	}
};
function objectSchema(e) {
	return e === void 0 ? { type: `object` } : typeof e == `boolean` ? { allOf: [e] } : parseJsonObject(e);
}
function unknownEventMessage(e, t, n) {
	let r = closestNames(t, n);
	return `Connection "${e}" emits no event named "${t}".${r.length > 0 ? ` Closest events: ${r.join(`, `)}.` : ``} Find its events with eve__search({ query: "subscriptions__${e}__" }).`;
}
function subscriptionResult(e, t) {
	return {
		...t,
		id: e,
		subscriptionId: t.id
	};
}
function pendingResult(e) {
	let { name: t, arguments: n } = e.source.request;
	return {
		id: e.id,
		name: t,
		arguments: n,
		status: `pending`
	};
}
function heldBy(e, t, n) {
	let { source: r } = e;
	return r.kind === `connection` && r.name === t.connectionName && r.instanceId === t.instanceId && r.connector === t.connector && r.principalKey === t.principalKey && heldByCaller(e, {
		executionPrincipal: t.executionPrincipal,
		sessionId: n
	});
}
function ttlSchema() {
	return {
		type: [`integer`, `null`],
		minimum: 12e4,
		maximum: 31536e6,
		description: `How long to keep the subscription active, in milliseconds (120000 for 2 minutes up to 31536000000 for 365 days), or null until stopped.`
	};
}
function stopSubscriptionEntry(e) {
	return {
		name: "eve__subscription_stop",
		description: `Stop an active subscription by ID so future events are not delivered.`,
		approval: e.approval((e) => connectionOfSubscription(isObject$1(e) ? e.id : void 0), ({ input: e }) => `Stop subscription ${JSON.stringify(e.id)}?`, (e) => String(isObject$1(e) ? e.id : ``)),
		agentApprovalIncluded: !0,
		frameworkTool: !0,
		inputSchema: idSchema(),
		label: { start: () => `Stop subscription` },
		rootOnly: !0,
		execute: (t, n) => stopSubscription(t.id, n, e)
	};
}
async function connectionOfSubscription(e) {
	if (typeof e != `string`) return;
	let t = await (installedDurableHost()?.subscriptions ?? globalThis[Symbol.for(`eve.in-process-subscriptions`)])?.find(e);
	return t?.binding.source.kind === `connection` ? t.binding.source.name : void 0;
}
function offeredSubscriptions(e) {
	let t = /* @__PURE__ */ new Set();
	let n = [];
	for (let r of e) {
		if (r.definition?.onEvent === void 0 || t.has(r.name)) continue;
		let e = r.definition?.catalog;
		if (e === void 0) throw Error(`Channel "${r.name}" defines onEvent without catalog.`);
		t.add(r.name), n.push({
			channelName: r.name,
			catalog: e,
			onSubscribe: r.definition?.onSubscribe
		});
	}
	return n;
}
function idSchema() {
	return defineJsonSchema({
		type: `object`,
		properties: { id: { type: `string` } },
		required: [`id`],
		additionalProperties: !1
	});
}
function owners() {
	let e = installedDurableHost()?.subscriptions ?? globalThis[Symbol.for(`eve.in-process-subscriptions`)];
	if (e === void 0) throw Error(`Subscriptions are not supported on this host. Run from a deployed agent.`);
	return e;
}
function scope() {
	let e = contextStorage.getStore();
	if (e === void 0) throw Error(`Subscriptions require an active eve session.`);
	if (e.get(SessionAgentKey)?.nodeId !== void 0) throw Error(`Subscriptions currently require a root-agent session.`);
	if (steeredModelCall(e)) throw Error(turnSteeredMessage(`channel subscriptions`));
	let t = e.get(AuthKey) ?? null;
	return {
		ctx: e,
		auth: t,
		sessionId: e.require(SessionIdKey),
		executionPrincipal: principalOf$1(t)
	};
}
async function subscribeToChannel(e, t, n) {
	let { ctx: r, auth: i, sessionId: a, executionPrincipal: o } = scope();
	let s = owners();
	let { source: c, event: l, input: u } = t;
	let d = e.find((e) => e.channelName === c);
	if (d === void 0) throw Error(`Channel "${c}" offers no subscriptions.`);
	let { catalog: f, onSubscribe: p } = d;
	let m = await readEventCatalog(f);
	let h = m.find((e) => e.name === l);
	if (h === void 0) throw Error(`Channel "${c}" emits no event named "${l}".${closestEventsHint(l, m)} Find its events with eve__search({ query: "subscriptions__${c}__" }).`);
	let checked = (e) => checkEventInput(h, e);
	let g = await checked(u);
	if (p !== void 0) {
		let e = await p({
			auth: i,
			sessionId: a,
			subscription: {
				channelName: c,
				event: l,
				input: structuredClone(g)
			}
		});
		e !== void 0 && (g = await checked(e.input));
	}
	let _ = channelEventKey(l, g);
	let v = {
		id: channelSubscriptionId({
			channelName: c,
			key: _,
			sessionId: a,
			executionPrincipal: o
		}),
		source: {
			kind: `channel`,
			name: c,
			event: l,
			key: _,
			input: structuredClone(g),
			ttlMs: t.ttlMs
		},
		sessionId: a,
		executionPrincipal: o,
		auth: structuredClone(i),
		traceSeed: r.get(SessionTraceSeedKey)
	};
	let y = await s.start(v, requireCompiledBundle(r), n);
	return y === void 0 ? pending(v) : active(v, y);
}
async function stopSubscription(e, t, n) {
	let r = await owners().find(e);
	if (r === void 0) throw unknownSubscription();
	let { binding: i } = r;
	if (i.source.kind === `connection`) return n.run(i.source.name, "events_unsubscribe", { id: i.id }, t);
	if (ownedByCaller(i), !await owners().retire(e)) throw unknownSubscription();
	return {
		id: e,
		status: `stopping`
	};
}
function ownedByCaller(e) {
	if (!heldByCaller(e, scope())) throw unknownSubscription();
}
function unknownSubscription() {
	return Error(`Unknown subscription for this caller.`);
}
function channelOf$1(e) {
	if (e.source.kind !== `channel`) throw unknownSubscription();
	return e.source;
}
function active(e, t) {
	let { name: n, event: r, input: i } = channelOf$1(e);
	return {
		id: e.id,
		source: n,
		event: r,
		input: i,
		status: `active`,
		expiresAt: t.expiresAt
	};
}
function pending(e) {
	let { name: t, event: n, input: r } = channelOf$1(e);
	return {
		id: e.id,
		source: t,
		event: n,
		input: r,
		status: `pending`
	};
}
function searchDescription({ connections: e, skills: t, subscriptions: n, tools: r }) {
	return [
		`Search your own catalog for tools, agents, skills, and connected services that aren't in your tool list. Use it when nothing in your tool list fits the request; it doesn't search the web.`,
		r ? `A result with \`tool\` has the exact name, description, and TypeScript signature: call it with eve__tool({ name, input }).` : void 0,
		t ? `A result with \`skill\` has the name and description: load it with eve__skill({ name }).` : void 0,
		n ? `A result with \`event\` is an event you can subscribe to: it has the \`source\`, the exact event name, and the signature of the eve__subscribe call. Find them with the prefix "subscriptions__<source>__" or with words such as "github check suite".` : void 0,
		"`searched` counts the entries the query covered, and `remaining` counts the matches past `limit`: when `remaining` is 0, nothing else the query covered matched. Connections under `unavailable` weren't searched.",
		`When you already know a name or connection, from the catalog listing, an earlier result, or an error, search it directly: the exact name, or "<connection>__", which is faster and returns only that connection's tools.`,
		e ? `A connection that needs sign-in appears as a tool named after the connection: calling it with eve__tool({ name }) asks the user to sign in. \`searched\` counts its tools only after sign-in.` : void 0
	].filter((e) => e !== void 0).join(` `);
}
const SEARCH_INPUT_SCHEMA = toInputSchema({
	type: `object`,
	properties: {
		query: {
			type: `string`,
			minLength: 1,
			description: `Words describing the capability, such as 'list open issues'; an exact name; or a namespace prefix such as 'linear__', which searches only that connection's tools.`
		},
		limit: {
			type: `integer`,
			minimum: 1,
			maximum: 50,
			description: `Maximum results, best matches first. Defaults to 10.`
		}
	},
	required: [`query`],
	additionalProperties: !1
});
const SEARCH_LABEL = {
	start: (e) => `Search tools${labelQuery(e)}`,
	complete: (e, t) => {
		let { results: n, unavailable: r = [] } = t;
		let i = `Searched tools${labelQuery(e)}, found ${n.length === 0 ? `nothing` : String(n.length)}`;
		if (n.length > 0 || r.length === 0) return i;
		let a = r.length === 1 ? `connection` : `connections`;
		return `${i}; ${String(r.length)} ${a} unavailable`;
	}
};
function labelQuery(e) {
	let t = e.query?.trim();
	return t ? ` for “${t}”` : ``;
}
function createSearchTool(e) {
	return {
		description: searchDescription(e.reach),
		execute: (t) => search(e, t),
		frameworkTool: !0,
		inputSchema: SEARCH_INPUT_SCHEMA,
		label: SEARCH_LABEL,
		name: "eve__search"
	};
}
async function search(e, t) {
	let n = t.query ?? ``;
	if (isEmptyQuery(n)) throw Error(`eve__search needs at least one word in query, such as a capability ("list open issues") or a name or connection prefix ("linear__").`);
	let r = parseNamespace(n);
	let inScope = (e) => r === void 0 || inNamespace(e, r);
	let i = await Promise.all(e.subscriptions.channels.filter(({ channelName: e }) => r === void 0 || mayOwnNamespace(subscriptionName(e), r)).map(searchChannelEvents));
	let a = [
		...e.deferred.map((t) => entryCandidate(t, e.describe)),
		...e.skills.map(skillCandidate),
		...i.flatMap((e) => `candidates` in e ? e.candidates : [])
	].filter((e) => inScope(e.fullName));
	let o = [];
	let reportUnavailable = (e) => {
		o.some(({ connection: t }) => t === e.connection) || o.push(e);
	};
	for (let e of i) `unavailable` in e && reportUnavailable(e.unavailable);
	let { registry: s } = e;
	if (s !== void 0) {
		let e = s.getConnections().filter(({ connectionName: e }) => r === void 0 || mayOwnNamespace(e, r));
		let t = await Promise.all(e.map((e) => searchConnection(s, e)));
		for (let e of t) `unavailable` in e ? reportUnavailable(e.unavailable) : a.push(...e.candidates.filter((e) => inScope(e.fullName)));
	}
	if (s !== void 0) {
		let t = e.subscriptions.connections.filter(({ connectionName: e }) => r === void 0 || mayOwnNamespace(subscriptionName(e), r));
		let n = await Promise.all(t.map((e) => searchConnectionEvents(s, e)));
		for (let e of n) if (`unavailable` in e) reportUnavailable(e.unavailable);
		else {
			let t = new Set(a.map(({ fullName: e }) => e));
			a.push(...e.candidates.filter((n) => !t.has(n.fullName) && (e.signIn === n || inScope(n.fullName))));
		}
	}
	if (r !== void 0 && a.length === 0 && o.length === 0) throw Error(unknownNamespaceMessage(r, s?.getConnections() ?? [], e.subscriptions));
	let c = clampInteger(t.limit, 1, 50, 10);
	let l = rankCandidates(n, a);
	let u = l.slice(0, c).map((e) => e.result());
	let d = {
		results: u,
		remaining: l.length - u.length,
		searched: a.length
	};
	return o.length > 0 ? {
		...d,
		unavailable: o
	} : d;
}
function parseNamespace(e) {
	let t = (e.trim().split(/\s+/u)[0] ?? ``).replace(/^[^A-Za-z0-9_-]+/u, ``);
	let n = t.slice(0, Math.max(0, t.lastIndexOf(`__`))).replace(/_+$/u, ``);
	return n === `` ? void 0 : n;
}
function inNamespace(e, t) {
	return e === t || e.startsWith(`${t}__`);
}
function mayOwnNamespace(e, t) {
	return inNamespace(e, t) || t.startsWith(`${e}__`);
}
function unknownNamespaceMessage(e, t, n) {
	if (t.some(({ connectionName: t }) => t === e)) return `Connection "${e}" has no tools.`;
	let r = [...n.channels.map(({ channelName: e }) => ({
		description: ``,
		name: e
	})), ...n.connections.map(({ connectionName: e, description: t }) => ({
		description: t,
		name: e
	}))].map(({ description: e, name: t }) => ({
		description: e,
		name: subscriptionName(t)
	}));
	if (r.some(({ name: t }) => t === e)) return `Subscription source "${e.slice(SUBSCRIPTION_PREFIX.length)}" has no events.`;
	let i = closestNames(e, t.map(({ connectionName: e, description: t }) => ({
		description: t,
		name: e
	})));
	let a = closestNames(e, r);
	let o = [...i.length > 0 ? [`Closest connections: ${i.join(`, `)}.`] : [], ...a.length > 0 ? [`Closest subscription sources: ${a.join(`, `)}.`] : []];
	return `No entries are named "${e}__…". ${o.length > 0 ? o.join(` `) : `Find names in the catalog listing or your tool list, or call eve__search with plain words.`}`;
}
async function searchConnection(e, t) {
	let n = t.connectionName;
	let r;
	try {
		r = await listConnectionTools(t, await completeConnectionSignIn(e, t));
	} catch (e) {
		return { unavailable: {
			connection: n,
			error: listingFailureMessage(n, e)
		} };
	}
	return `failure` in r ? { unavailable: {
		connection: n,
		error: r.failure
	} } : `authorization` in r ? { candidates: [signInCandidate(e, t)] } : { candidates: r.tools.map((e) => toolCandidate(t, e)) };
}
async function searchChannelEvents({ channelName: e, catalog: t }) {
	try {
		return { candidates: (await withListingDeadline(e, `events`, () => readEventCatalog(t))).map((t) => subscriptionCandidate(e, `channel`, t)) };
	} catch (t) {
		return { unavailable: {
			connection: e,
			error: t instanceof ListingTimeoutError ? t.message : `Failed to list the events of channel "${e}": ${toErrorMessage(t)}`
		} };
	}
}
async function searchConnectionEvents(e, t) {
	let n = t.connectionName;
	let r;
	try {
		r = await completeConnectionSignIn(e, t);
		let i = e.getClient(n).eventActions;
		return { candidates: (i === void 0 ? [] : await withListingDeadline(n, `events`, () => i.getEvents())).map((e) => subscriptionCandidate(n, `connection`, e)) };
	} catch (i) {
		if (r !== void 0 && isConnectionAuthorizationRequiredError(i)) {
			let a = authorizationRequired(n, r, i);
			if (`failure` in a) return { unavailable: {
				connection: n,
				error: a.failure
			} };
			let o = signInCandidate(e, t);
			return {
				candidates: [o],
				signIn: o
			};
		}
		return { unavailable: {
			connection: n,
			error: listingFailureMessage(n, i)
		} };
	}
}
const SUBSCRIPTION_PREFIX = `subscriptions__`;
function subscriptionName(e) {
	return `${SUBSCRIPTION_PREFIX}${e}`;
}
function subscriptionCandidate(e, t, n) {
	let r = n.description === `` ? `A ${t} event of ${e}.` : n.description;
	let i = serializeInputSchema(n.inputSchema);
	return {
		connection: {
			description: `Events from the ${e} ${t}.`,
			name: e
		},
		description: r,
		inputSchema: i,
		name: n.name,
		result: () => ({
			description: r,
			event: n.name,
			signature: renderToolSignature({
				name: "eve__subscribe",
				inputSchema: {
					type: `object`,
					additionalProperties: !1,
					required: [
						`source`,
						`event`,
						`input`,
						`ttlMs`
					],
					properties: {
						source: { const: e },
						event: { const: n.name },
						input: i,
						ttlMs: { type: [`integer`, `null`] }
					}
				}
			}),
			source: e
		}),
		fullName: `${subscriptionName(e)}__${n.name}`
	};
}
function entryCandidate(e, t) {
	let n = serializeInputSchema(e.inputSchema);
	let r = t(e);
	return {
		description: r,
		inputSchema: n,
		name: e.name,
		result: () => ({
			description: r,
			signature: entrySignature(e, n),
			tool: e.name
		}),
		fullName: e.name
	};
}
function skillCandidate({ description: e, name: t, path: n }) {
	return {
		description: e,
		fullName: t,
		name: t,
		result: () => ({
			description: e,
			path: n,
			skill: t
		})
	};
}
function toolCandidate(e, t) {
	let n = connectionToolName(e.connectionName, t.name);
	return {
		connection: {
			description: e.description,
			name: e.connectionName
		},
		description: t.description,
		inputSchema: t.inputSchema,
		name: t.name,
		result: () => ({
			description: t.description,
			signature: connectionToolSignature(e, t),
			tool: n
		}),
		fullName: n
	};
}
function signInCandidate(e, t) {
	let n = connectionSignInEntry(e, t);
	return {
		description: t.description,
		name: t.connectionName,
		result: () => ({
			description: n.description,
			signature: entrySignature(n),
			tool: n.name
		}),
		fullName: n.name
	};
}
function clampInteger(e, t, n, r) {
	return typeof e != `number` || !Number.isFinite(e) ? r : Math.min(n, Math.max(t, Math.trunc(e)));
}
function subscriptionSources(e) {
	return e.subagent ? {
		channels: [],
		connections: []
	} : {
		channels: offeredSubscriptions(e.channels),
		connections: e.connections.filter((e) => e.experimental_events !== void 0 && toolFilterMayOfferEvents(e.tools))
	};
}
function subscriptionTools(e) {
	let { channels: t, connections: n } = subscriptionSources(e);
	if (t.length === 0 && n.length === 0) return /* @__PURE__ */ new Map();
	let r = new Set(t.map(({ channelName: e }) => e));
	let i = new Set(n.map(({ connectionName: e }) => e));
	let a = connectionGate(e);
	let o = {
		name: "eve__subscribe",
		description: subscribeDescription(),
		approval: a.approval((e) => {
			let t = isObject$1(e) ? e.source : void 0;
			return typeof t == `string` && i.has(t) ? t : void 0;
		}, (e) => {
			let t = typeof e.input.source == `string` ? e.input.source : void 0;
			return (i.has(t ?? ``) ? a.authoredPrompt(t) : void 0)?.(e) ?? defaultSubscribePrompt(e.input);
		}, (e) => String(isObject$1(e) ? e.event : ``)),
		agentApprovalIncluded: !0,
		frameworkTool: !0,
		rootOnly: !0,
		inputSchema: defineJsonSchema({
			type: `object`,
			additionalProperties: !1,
			required: [
				`source`,
				`event`,
				`input`,
				`ttlMs`
			],
			properties: {
				source: {
					type: `string`,
					description: `The channel or connection that emits the event, as eve__search returns it.`
				},
				event: {
					type: `string`,
					description: `The event's exact name, as eve__search returns it.`
				},
				input: {
					type: `object`,
					description: `The event's input, matching the signature eve__search returns.`
				},
				ttlMs: ttlSchema()
			}
		}),
		label: { start: () => `Subscribe` },
		execute: (e, n) => {
			if (r.has(e.source)) return subscribeToChannel(t, e, n.abortSignal);
			if (i.has(e.source)) return a.run(e.source, "events_subscribe", {
				event: e.event,
				arguments: e.input,
				ttlMs: e.ttlMs
			}, n);
			throw Error(`Unknown subscription source "${e.source}". Find sources and their events with eve__search.`);
		}
	};
	return new Map([o, stopSubscriptionEntry(a)].map((e) => [e.name, { definition: e }]));
}
function defaultSubscribePrompt(e) {
	let t = typeof e.ttlMs == `number` ? `for ${formatDuration(e.ttlMs)}` : `until stopped`;
	return `Subscribe to ${JSON.stringify(e.event)} events from ${JSON.stringify(e.source)} ${t}, with input ${JSON.stringify(e.input)}?`;
}
function connectionGate(e) {
	let { agentApproval: t } = e;
	let approvalOf = (n) => {
		let r = e.connections.find(({ connectionName: e }) => e === n);
		return r === void 0 || e.registry === void 0 ? void 0 : connectionEventActionApproval(r, t);
	};
	let gated = async (e) => approvalOf(await e());
	return {
		authoredPrompt: (e) => {
			let t = approvalOf(e);
			return typeof t == `object` ? t.prompt : void 0;
		},
		approval: (e, n, r) => ({
			prompt: n,
			request: async (n) => {
				let i = await e(n.toolInput);
				let a = approvalOf(i);
				return a === void 0 ? t === void 0 ? void 0 : t(n) : resolveApprovalPolicy(a)(scopeApprovalEvaluation(n, JSON.stringify([i, r(n.toolInput)])));
			},
			response: async (t) => {
				let n = await gated(() => e(t.request.toolInput));
				return typeof n == `object` && n.response !== void 0 ? n.response(t) : requesterOnlyResponse(t);
			}
		}),
		run: (n, r, i, a) => {
			let o = e.connections.find((e) => e.connectionName === n);
			if (o === void 0 || e.registry === void 0) throw Error(`Unknown subscription for this caller.`);
			return runConnectionEventAction(e.registry, o, r, i, a, t);
		}
	};
}
function subscribeDescription() {
	return [
		"Subscribe to future events from a channel or an MCP connection for `ttlMs` milliseconds, or pass `null` to keep the subscription until stopped.",
		`Find the source, the event name and the event's \`input\` with eve__search first, for example { query: "subscriptions__<source>__" } or words such as "check suite"; an event the source does not emit is rejected with the closest names.`,
		`Channel events arrive in this conversation as queued messages after the current turn.`,
		`Subscribing again from this session with the same source, event, and input returns the existing subscription.`
	].join(` `);
}
function skillTarget(e) {
	return isObject$1(e) && typeof e.name == `string` ? e.name : void 0;
}
const successfulLoads = /* @__PURE__ */ new WeakMap();
function skillLoadProvenance(e) {
	return successfulLoads.get(e);
}
const SKILL_LOAD_LABEL = {
	start: (e) => `Load skill${skillName(e)}`,
	complete: (e) => `Loaded skill${skillName(e)}`
};
function skillName(e) {
	let t = skillTarget(e);
	return t === void 0 ? `` : ` ${t}`;
}
function createSkillLoader(e) {
	return {
		description: `Loads a skill's instructions.`,
		execute: (t, n) => {
			let r = e.get(t.name);
			if (r === void 0) throw Error(`No skill named "${t.name}".`);
			return r.source === void 0 && r.provenance !== void 0 && successfulLoads.set(n, r.provenance), r.markdown;
		},
		frameworkTool: !0,
		inputSchema: SKILL_INPUT_SCHEMA,
		label: SKILL_LOAD_LABEL,
		name: "eve:load-skill"
	};
}
function unknownSkillMessage(e, t, n, r) {
	let i = closestNames(e, [...t.values()]);
	let a = i.length > 0 ? ` Closest skills: ${i.join(`, `)}.` : r ? ` Find skills with eve__search.` : ``;
	let o = n.find((t) => t.toLowerCase() === e.toLowerCase());
	return `No skill named "${e}".${a}${o === void 0 ? `` : ` "${o}" is a connection, not a skill. Find its tools with eve__search({ query: "${o}__" }).`}`;
}
const SKILL_INPUT_SCHEMA = toInputSchema({
	type: `object`,
	properties: { name: { type: `string` } },
	required: [`name`],
	additionalProperties: !1
});
function readWorkflowFunctionId(e) {
	if (typeof e != `function`) return;
	let t = Reflect.get(e, `workflowId`);
	return typeof t == `string` && t.length > 0 ? t : void 0;
}
function mintClearance(e, t) {
	return t === void 0 ? { callId: e } : {
		callId: e,
		clearedBy: t
	};
}
function approvedClearance(e, t) {
	let n = Object.values(e.interactions).filter((e) => e.request.kind === `approval` && e.origin === void 0 && `callId` in e.subject && e.subject.callId === t).sort((e, t) => e.introducedAt - t.introducedAt).at(-1);
	if (n?.status === `settled` && n.outcome === `accepted`) return mintClearance(t, { interactionId: n.interactionId });
}
function requireClearance(e, t) {
	if (e.callId !== t) throw Error(`Call "${t}" can't run on the clearance of call "${e.callId}".`);
}
function admitWorkflowTask(e, t) {
	requireClearance(t, e.callId);
	let n = {
		...e,
		clearedBy: t.clearedBy
	};
	return {
		...n,
		admission: {
			callId: t.callId,
			fingerprint: fingerprint(n)
		}
	};
}
function hasWorkflowAdmission(e) {
	return e.admission?.callId === e.callId && e.admission.fingerprint === fingerprint(e);
}
function fingerprint(e) {
	return createHash(`sha256`).update(stableJson([
		e.callId,
		e.toolName,
		e.workflowId,
		e.entry,
		e.input,
		e.executeInput,
		e.clearedBy
	])).digest(`hex`);
}
function stableJson(e) {
	return JSON.stringify(e, (e, t) => typeof t != `object` || !t || Array.isArray(t) ? t : Object.fromEntries(Object.keys(t).sort().map((e) => [e, t[e]])));
}
async function agentToolServeWorkflow(e, t) {
	"use workflow";
	return await serveAgentTool(e, t);
}
async function serveAgentTool(e, t) {
	let n = t.agent(t.toolName);
	return await serveAgentLoop(await e(), e, t, (e) => sendToAgent(n, e));
}
async function agentModelsServeWorkflow(e, t) {
	"use workflow";
	let n = await e();
	let r = n.input.model;
	let i = t.agent(`agent`, r === void 0 ? void 0 : { model: r });
	return await serveAgentLoop(n, e, t, (e) => {
		if (e.input.model !== void 0 && e.input.model !== r) throw Error(`An agent task keeps the model it started with. This task has ended; start a new task to use another model.`);
		return sendToAgent(i, e);
	});
}
async function serveAgentLoop(e, t, n, r) {
	let i = r(e);
	let a = t();
	for (;;) {
		let e = await Promise.race([i.result.then((e) => ({
			kind: `result`,
			result: e
		})), a.then((e) => ({
			call: e,
			kind: `call`
		}))]);
		if (e.kind === `call`) i.signal.aborted && await i.result.catch(() => void 0), i = r(e.call), a = t();
		else {
			if (!i.signal.aborted) {
				let o = turnReply(e.result, n.toolName);
				let s = t();
				if (s !== a) {
					i = r(await a), a = s;
					continue;
				}
				n.reply(o);
			}
			i = r(await a), a = t();
		}
	}
}
function turnReply(e, t) {
	switch (e.status) {
		case `completed`: return e.reply ?? ``;
		case `failed`: throw Error(`The agent's turn failed: ${e.error.message}\nThis task has ended; to retry, call ${t} without taskId.`);
		case `cancelled`: throw Error(`The agent's turn was cancelled before it finished, so it has no result.\nThis task has ended; to retry, call ${t} without taskId.`);
	}
}
function sendToAgent(e, t) {
	return {
		result: e.send(t.input.message, { signal: t.abortSignal }).then((e) => e.result()),
		signal: t.abortSignal
	};
}
agentToolServeWorkflow.workflowId = `workflow//eve//agentToolServeWorkflow`, agentModelsServeWorkflow.workflowId = `workflow//eve@1.10.0//agentModelsServeWorkflow`;
function isProgramTool(e) {
	return e?.workflowProgram?.tools === !0;
}
function programCallKind(e) {
	return e.execute === void 0 ? isAgentTool(e) || isAgentModelsTool(e) ? `agent` : isWorkflowProgramTool(e) ? `program` : entryPointOf(e) === `serve` ? `serve` : `workflow` : `inline`;
}
function isWorkflowProgramTool(e) {
	return e.workflowProgram !== void 0;
}
function isAgentModelsTool(e) {
	let t = readWorkflowFunctionId(agentModelsServeWorkflow);
	return t !== void 0 && e.workflowId === t;
}
function splitProgramAgentInput(e, t) {
	if (!isObject$1(t)) return { input: t };
	let { outputSchema: n, ...r } = t;
	return r["taskId"] === void 0 ? n === void 0 ? { input: r } : isObject$1(n) ? {
		input: r,
		outputSchema: n
	} : { issue: `"${e}" takes outputSchema as a JSON Schema object.` } : { issue: `"${e}" starts a new agent session on every call from a program, so it takes no taskId. Put everything the agent needs in message.` };
}
function collectProgramWorkflowCalls(e, t) {
	return e.map(({ callId: e, clearance: n, input: r, toolName: i }) => {
		requireClearance(n, e);
		let a = t.get(i);
		if (a?.workflowId === void 0) throw Error(`Workflow tool "${i}" has no workflow.`);
		return admitWorkflowTask({
			...programCallKind(a) === `agent` ? {
				executeInput: agentCallInput(a, i, r),
				workflowId: programAgentCallWorkflowReference.workflowId
			} : {
				executeInput: a.executeInput?.(r),
				workflowId: a.workflowId
			},
			callId: e,
			entry: { entryPoint: `execute` },
			input: r,
			kind: `workflow-task`,
			toolName: i
		}, n);
	});
}
function agentCallInput(e, t, n) {
	let { message: r, model: i, outputSchema: a } = n;
	return {
		message: typeof r == `string` ? r : ``,
		target: isAgentModelsTool(e) ? `agent` : t,
		...typeof i == `string` && { model: i },
		...isObject$1(a) && { outputSchema: a }
	};
}
function withoutModelOutput(e) {
	if (e.toModelOutput === void 0) return e;
	let { toModelOutput: t, ...n } = e;
	return n;
}
function withOwnOutputs(e) {
	return { get: (t) => {
		let n = e.get(t);
		return n === void 0 ? void 0 : withoutModelOutput(n);
	} };
}
const CALL_TOOL_DESCRIPTION = `Call a tool that isn't in your tool list by its exact name from eve__search, with \`input\` matching its signature.`;
const SEARCHABLE_SKILL_DESCRIPTION = `Load a skill's instructions when the request clearly matches a listed skill or one eve__search found, or the user asks for it, then follow them.`;
function programEntry(e, t) {
	if (t === "eve__search") return { issue: `"${t}" can't be called from a program; use search({ query }).` };
	let n = { issue: `"${t}" is in your tool list; call it directly.` };
	if (eveNamespaceReservation(t) !== void 0) return n;
	let r = e.get(t);
	if (r === void 0) return { issue: unknownEntryMessage(t, e, `search({ query })`) };
	if (!callableByName(r)) return n;
	if (r.endsTurn !== void 0 && r.endsTurn !== !1) return { issue: `"${t}" ends your turn, so a program can't call it; call it directly.` };
	let i = programCallKind(r);
	return i === `serve` ? { issue: `"${t}" keeps a task open between calls, which a program can't hold; call it directly.` } : i === `program` ? { issue: `"${t}" runs a workflow program, which a program can't nest. Call tools or agents directly from this program, or call "${t}" directly.` } : { entry: r };
}
function programInputIssue(e, t, n) {
	return isConnectionTool(t.name, e.connections) ? n : `${n}\nSignature: ${entrySignature(t)}`;
}
async function programSearch(e, t) {
	let n = [...e.skills.values()].filter((e) => e.deferred);
	return await createSearchTool({
		deferred: [...e.deferred.values()],
		describe: e.describe,
		reach: {
			connections: e.connections.length > 0,
			skills: n.length > 0,
			subscriptions: !1,
			tools: e.connections.length > 0 || e.deferred.size > 0
		},
		registry: e.registry,
		skills: n,
		subscriptions: {
			channels: [],
			connections: []
		}
	}).execute(t ?? {}, void 0);
}
function catalogReach(e) {
	let t = [...e.skills.values()];
	let n = e.connections.length > 0;
	let r = subscriptionSources(e);
	return {
		connections: n,
		searchableSkills: t.some((e) => e.deferred),
		skills: t.length > 0,
		subscriptions: r.channels.length > 0 || r.connections.length > 0,
		tools: n || e.deferred.size > 0
	};
}
function catalogTools(e, t, n) {
	let r = t.tools || t.searchableSkills || t.subscriptions;
	let i = subscriptionTools(e);
	let a = /* @__PURE__ */ new Set([
		...i.keys(),
		...r ? ["eve__search"] : [],
		...t.tools ? ["eve__tool"] : [],
		...t.skills ? ["eve__skill"] : []
	]);
	let o = /* @__PURE__ */ new Map();
	r && o.set("eve__search", {
		announcements: n.catalog,
		definition: createSearchTool({
			deferred: [...e.deferred.values()],
			describe: e.describe,
			reach: {
				connections: t.connections,
				skills: t.searchableSkills,
				subscriptions: t.subscriptions,
				tools: t.tools
			},
			registry: e.registry,
			skills: [...e.skills.values()].filter((e) => e.deferred),
			subscriptions: subscriptionSources(e)
		})
	}), t.tools && o.set("eve__tool", callRoute(e, a, t));
	for (let [e, t] of i) o.set(e, t);
	return t.skills && o.set("eve__skill", {
		...skillRoute(e, a, t),
		announcements: n.skills
	}), o;
}
function routeEntry(e, t, n) {
	return {
		definition: {
			description: t,
			frameworkTool: !0,
			inputSchema: defineJsonSchema(n.inputSchema),
			name: e
		},
		route: n
	};
}
function callRoute(e, t, n) {
	return routeEntry("eve__tool", n.connections ? `${CALL_TOOL_DESCRIPTION} Prefer connected services over web search or general knowledge when a request relates to them.` : CALL_TOOL_DESCRIPTION, {
		explain: (t, n) => isConnectionTool(t.name, e.connections) ? n : [...n, { message: `Signature: ${entrySignature(t)}` }],
		inputSchema: {
			type: `object`,
			properties: {
				name: {
					type: `string`,
					description: `The tool's exact name, as eve__search returns it.`
				},
				input: {
					type: `object`,
					description: `Arguments matching the tool's signature. Defaults to {}.`
				}
			},
			required: [`name`],
			additionalProperties: !1
		},
		target: (n) => {
			let r = targetName(n);
			if (r === void 0) return miss(`Name the tool to call.`);
			if (t.has(r)) return miss(`"${r}" is in your tool list; call it directly.`);
			let i = e.get(r);
			return i === void 0 ? miss(unknownEntryMessage(r, e)) : callableByName(i) ? {
				at: `input`,
				input: n.input ?? {},
				name: r
			} : miss(`"${r}" is in your tool list; call it directly.`);
		}
	});
}
function skillRoute(e, t, n) {
	let r = n.searchableSkills;
	return routeEntry("eve__skill", r ? SEARCHABLE_SKILL_DESCRIPTION : `Load a skill's instructions when the request clearly matches one of your listed skills or the user asks for it, then follow them.`, {
		inputSchema: {
			type: `object`,
			properties: { name: {
				type: `string`,
				description: r ? `The skill's name, from your listed skills or eve__search.` : `The skill's name, from your listed skills.`
			} },
			required: [`name`],
			additionalProperties: !1
		},
		target: (n) => {
			let i = targetName(n);
			if (i === void 0) return miss(`Name the skill to load.`);
			if (e.skills.has(i)) return {
				input: { name: i },
				name: "eve:load-skill"
			};
			let a = e.connections.map((e) => e.connectionName);
			if (t.has(i)) return miss(`"${i}" is a tool in your tool list, not a skill; call it directly.`);
			let o = a.includes(i) ? void 0 : e.get(i);
			return miss(o === void 0 ? unknownSkillMessage(i, e.skills, a, r) : o.deferred === !0 ? `"${i}" is a tool, not a skill; call it with eve__tool({ name: "${i}" }).` : `"${i}" is a tool in your tool list, not a skill; call it directly.`);
		}
	});
}
function targetName(e) {
	return isObject$1(e) && typeof e.name == `string` ? e.name : void 0;
}
function miss(e) {
	return {
		issue: e,
		path: `name`
	};
}
function callableByName(e) {
	return e.deferred === !0 || eveNamespaceReservation(e.name) === void 0 && (e.execute !== void 0 || e.workflowId !== void 0);
}
function isConnectionTool(e, t) {
	return t.some(({ connectionName: t }) => e.startsWith(connectionToolName(t, ``)));
}
function unknownEntryMessage(e, t, n = "eve__search") {
	if (t.skills.has(e)) return `"${e}" is a skill; load it with eve__skill({ name: "${e}" }).`;
	let i = closestNames(e, [...t.deferred.values()].map(({ description: e, name: t }) => ({
		description: e,
		name: t
	})));
	return `No tool named "${e}".${i.length > 0 ? ` Closest tools: ${i.join(`, `)}.` : ` Find tools with ${n}.`}`;
}
const ConnectionRegistryKey = new ContextKey(`eve.connectionRegistry`);
function namedEntries(e, t, n) {
	let fail = (t) => {
		throw Error(`The defineDynamic() in "${e.logicalPath}" ${t}`);
	};
	if (t == null) return [];
	let r = e.extensionNamespace === void 0 ? `` : `${e.extensionNamespace}__`;
	let i = n.is(t);
	return !i && (typeof t != `object` || Array.isArray(t)) && fail(`must return ${n.made}, a map of ${n.made} values, or null.`), (i ? [[e.slug, t]] : Object.entries(t)).map(([e, t]) => {
		n.is(t) || fail(`returned "${e}" without ${n.made}.`), !i && !n.pattern.test(e) && fail(`returned illegal ${n.noun} name "${e}". ${n.rule}`);
		let a = i ? e : `${r}${e}`;
		n.qualifiedPattern !== void 0 && !n.qualifiedPattern.test(a) && fail(`returned illegal ${n.noun} name "${a}". ${n.rule}`);
		let o = eveNamespaceReservation(a);
		return o !== void 0 && fail(`returned the reserved ${n.noun} name "${a}". ${o}; rename it.`), {
			entry: t,
			name: a
		};
	});
}
function assertNoOwnTaskIdInput(e, t) {
	let n = e?.properties;
	if (isObject$1(n) && "taskId" in n) throw Error(`${t} inputSchema declares "taskId", which eve adds to a serve tool's model input to send a call to a running task. Rename the field.`);
}
const SKILL_BRAND = Symbol.for(`eve:skill-brand`);
function isBrandedSkillEntry(e) {
	return typeof e == `object` && !!e && e[SKILL_BRAND] === !0;
}
var e = Symbol(`NOT_RESOLVED`);
function t(e, t) {
	return {
		tagName: e,
		nodeKind: `scalar`,
		implicit: t.implicit ?? !1,
		matchByTagPrefix: t.matchByTagPrefix ?? !1,
		implicitFirstChars: t.implicitFirstChars ?? null,
		resolve: t.resolve,
		identify: t.identify,
		represent: t.represent ?? ((e) => String(e)),
		representTagName: t.representTagName ?? (() => e)
	};
}
function n(e, t) {
	let n = t.finalize === void 0;
	return {
		tagName: e,
		nodeKind: `sequence`,
		implicit: !1,
		matchByTagPrefix: t.matchByTagPrefix ?? !1,
		create: t.create,
		addItem: t.addItem,
		finalize: t.finalize ?? ((e) => e),
		carrierIsResult: n,
		identify: t.identify,
		represent: t.represent ?? ((e) => e),
		representTagName: t.representTagName ?? (() => e)
	};
}
function r(e, t) {
	let n = t.finalize === void 0;
	return {
		tagName: e,
		nodeKind: `mapping`,
		implicit: !1,
		matchByTagPrefix: t.matchByTagPrefix ?? !1,
		create: t.create,
		addPair: t.addPair,
		has: t.has,
		keys: t.keys,
		get: t.get,
		finalize: t.finalize ?? ((e) => e),
		carrierIsResult: n,
		identify: t.identify,
		represent: t.represent ?? ((e) => e),
		representTagName: t.representTagName ?? (() => e)
	};
}
var i = t(`tag:yaml.org,2002:str`, {
	resolve: (e) => e,
	identify: (e) => typeof e == `string`
});
var a = [
	``,
	`~`,
	`null`,
	`Null`,
	`NULL`
];
var o = t(`tag:yaml.org,2002:null`, {
	implicit: !0,
	implicitFirstChars: [
		``,
		`~`,
		`n`,
		`N`
	],
	resolve: (t) => a.indexOf(t) === -1 ? e : null,
	identify: (e) => e === null,
	represent: () => `null`
});
var s = t(`tag:yaml.org,2002:null`, {
	implicit: !0,
	implicitFirstChars: [`n`],
	resolve: (t, n) => t === `null` || n && t === `` ? null : e,
	identify: (e) => e === null,
	represent: () => `null`
});
var c = [
	``,
	`~`,
	`null`,
	`Null`,
	`NULL`
];
var l = t(`tag:yaml.org,2002:null`, {
	implicit: !0,
	implicitFirstChars: [
		``,
		`~`,
		`n`,
		`N`
	],
	resolve: (t) => c.indexOf(t) === -1 ? e : null,
	identify: (e) => e === null,
	represent: () => `null`
});
var u = [
	`true`,
	`True`,
	`TRUE`
];
var d = [
	`false`,
	`False`,
	`FALSE`
];
var f = t(`tag:yaml.org,2002:bool`, {
	implicit: !0,
	implicitFirstChars: [
		`t`,
		`T`,
		`f`,
		`F`
	],
	resolve: (t) => u.indexOf(t) !== -1 || d.indexOf(t) === -1 && e,
	identify: (e) => Object.prototype.toString.call(e) === `[object Boolean]`,
	represent: (e) => e ? `true` : `false`
});
var p = [`true`];
var ee = [`false`];
var te = t(`tag:yaml.org,2002:bool`, {
	implicit: !0,
	implicitFirstChars: [`t`, `f`],
	resolve: (t) => p.indexOf(t) !== -1 || ee.indexOf(t) === -1 && e,
	identify: (e) => Object.prototype.toString.call(e) === `[object Boolean]`,
	represent: (e) => e ? `true` : `false`
});
var ne = [
	`true`,
	`True`,
	`TRUE`,
	`y`,
	`Y`,
	`yes`,
	`Yes`,
	`YES`,
	`on`,
	`On`,
	`ON`
];
var re = [
	`false`,
	`False`,
	`FALSE`,
	`n`,
	`N`,
	`no`,
	`No`,
	`NO`,
	`off`,
	`Off`,
	`OFF`
];
var ie = t(`tag:yaml.org,2002:bool`, {
	implicit: !0,
	implicitFirstChars: [
		`y`,
		`Y`,
		`n`,
		`N`,
		`t`,
		`T`,
		`f`,
		`F`,
		`o`,
		`O`
	],
	resolve: (t) => ne.indexOf(t) !== -1 || re.indexOf(t) === -1 && e,
	identify: (e) => Object.prototype.toString.call(e) === `[object Boolean]`,
	represent: (e) => e ? `true` : `false`
});
var ae = RegExp(`^(?:0o[0-7]+|0x[0-9a-fA-F]+|[-+]?[0-9]+)$`);
var oe = RegExp(`^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$`);
function se(e) {
	let t = e, n = 1;
	return (t[0] === `-` || t[0] === `+`) && (t[0] === `-` && (n = -1), t = t.slice(1)), t.startsWith(`0b`) ? n * parseInt(t.slice(2), 2) : t.startsWith(`0o`) ? n * parseInt(t.slice(2), 8) : t.startsWith(`0x`) ? n * parseInt(t.slice(2), 16) : n * parseInt(t, 10);
}
function ce(t, n) {
	if (n) {
		if (!oe.test(t)) return e;
	} else if (!ae.test(t)) return e;
	let r = se(t);
	return Number.isFinite(r) ? r : e;
}
var le = t(`tag:yaml.org,2002:int`, {
	implicit: !0,
	implicitFirstChars: [
		`-`,
		`+`,
		...`0123456789`
	],
	resolve: ce,
	identify: (e) => Number.isInteger(e) && !Object.is(e, -0) && e.toString(10).indexOf(`e`) < 0,
	represent: (e) => e.toString(10)
});
var ue = RegExp(`^-?(?:0|[1-9][0-9]*)$`);
var de = RegExp(`^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$`);
function fe(e) {
	let t = e, n = 1;
	return (t[0] === `-` || t[0] === `+`) && (t[0] === `-` && (n = -1), t = t.slice(1)), t.startsWith(`0b`) ? n * parseInt(t.slice(2), 2) : t.startsWith(`0o`) ? n * parseInt(t.slice(2), 8) : t.startsWith(`0x`) ? n * parseInt(t.slice(2), 16) : n * parseInt(t, 10);
}
function pe(t, n) {
	if (n) {
		if (!de.test(t)) return e;
	} else if (!ue.test(t)) return e;
	let r = fe(t);
	return Number.isFinite(r) ? r : e;
}
var me = t(`tag:yaml.org,2002:int`, {
	implicit: !0,
	implicitFirstChars: [`-`, ...`0123456789`],
	resolve: pe,
	identify: (e) => Number.isInteger(e) && !Object.is(e, -0) && e.toString(10).indexOf(`e`) < 0,
	represent: (e) => e.toString(10)
});
var he = RegExp(`^(?:[-+]?0b[0-1_]+|[-+]?0[0-7_]+|[-+]?0x[0-9a-fA-F_]+|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+|[-+]?(?:0|[1-9][0-9_]*))$`);
function ge(e) {
	let t = e.replace(/_/g, ``), n = 1;
	if ((t[0] === `-` || t[0] === `+`) && (t[0] === `-` && (n = -1), t = t.slice(1)), t.startsWith(`0b`)) return n * parseInt(t.slice(2), 2);
	if (t.startsWith(`0x`)) return n * parseInt(t.slice(2), 16);
	if (t.includes(`:`)) {
		let e = 0;
		for (let n of t.split(`:`)) e = e * 60 + Number(n);
		return n * e;
	}
	return t !== `0` && t[0] === `0` ? n * parseInt(t, 8) : n * parseInt(t, 10);
}
function _e(t) {
	if (!he.test(t)) return e;
	let n = ge(t);
	return Number.isFinite(n) ? n : e;
}
var m = t(`tag:yaml.org,2002:int`, {
	implicit: !0,
	implicitFirstChars: [
		`-`,
		`+`,
		...`0123456789`
	],
	resolve: _e,
	identify: (e) => Number.isInteger(e) && !Object.is(e, -0) && e.toString(10).indexOf(`e`) < 0,
	represent: (e) => e.toString(10)
});
var ve = RegExp(`^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$`);
var ye = RegExp(`^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$`);
function be(t) {
	if (!ve.test(t)) return e;
	let n = t.toLowerCase(), r = n[0] === `-` ? -1 : 1;
	if (`+-`.includes(n[0]) && (n = n.slice(1)), n === `.inf`) return r === 1 ? 1 / 0 : -1 / 0;
	if (n === `.nan`) return NaN;
	let i = r * parseFloat(n);
	return Number.isFinite(i) || ye.test(t) ? i : e;
}
function xe(e) {
	if (isNaN(e)) return `.nan`;
	if (e === 1 / 0) return `.inf`;
	if (e === -1 / 0) return `-.inf`;
	if (Object.is(e, -0)) return `-0.0`;
	let t = e.toString(10);
	return /^[-+]?[0-9]+e/.test(t) ? t.replace(`e`, `.e`) : t;
}
var Se = t(`tag:yaml.org,2002:float`, {
	implicit: !0,
	implicitFirstChars: [
		`-`,
		`+`,
		`.`,
		...`0123456789`
	],
	resolve: be,
	identify: (e) => typeof e == `number` && (!Number.isInteger(e) || Object.is(e, -0) || e.toString(10).indexOf(`e`) >= 0),
	represent: xe
});
var Ce = RegExp(`^-?(?:0|[1-9][0-9]*)(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$`);
var we = RegExp(`^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$`);
function Te(t, n) {
	if (n) {
		if (!we.test(t)) return e;
		let n = t.toLowerCase(), r = n[0] === `-` ? -1 : 1;
		if (`+-`.includes(n[0]) && (n = n.slice(1)), n === `.inf`) return r === 1 ? 1 / 0 : -1 / 0;
		if (n === `.nan`) return NaN;
		let i = r * parseFloat(n);
		return Number.isFinite(i) ? i : e;
	}
	if (!Ce.test(t)) return e;
	let r = Number(t);
	return Number.isFinite(r) ? r : e;
}
function Ee(e) {
	if (isNaN(e)) return `.nan`;
	if (e === 1 / 0) return `.inf`;
	if (e === -1 / 0) return `-.inf`;
	if (Object.is(e, -0)) return `-0.0`;
	let t = e.toString(10);
	return /^[-+]?[0-9]+e/.test(t) ? t.replace(`e`, `.e`) : t;
}
var De = t(`tag:yaml.org,2002:float`, {
	implicit: !0,
	implicitFirstChars: [`-`, ...`0123456789`],
	resolve: Te,
	identify: (e) => typeof e == `number` && (!Number.isInteger(e) || Object.is(e, -0) || e.toString(10).indexOf(`e`) >= 0),
	represent: Ee
});
var Oe = RegExp(`^(?:[-+]?(?:(?:[0-9][0-9_]*)?\\.[0-9_]*)(?:[eE][-+][0-9]+)?|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\\.[0-9_]*|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$`);
var ke = RegExp(`^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$`);
function Ae(t) {
	if (!Oe.test(t)) return e;
	let n = t.toLowerCase().replace(/_/g, ``), r = n[0] === `-` ? -1 : 1;
	if (`+-`.includes(n[0]) && (n = n.slice(1)), n === `.inf`) return r === 1 ? 1 / 0 : -1 / 0;
	if (n === `.nan`) return NaN;
	let i = 0;
	if (n.includes(`:`)) {
		for (let e of n.split(`:`)) i = i * 60 + Number(e);
		i *= r;
	} else i = r * parseFloat(n);
	return Number.isFinite(i) || ke.test(t) ? i : e;
}
function je(e) {
	if (isNaN(e)) return `.nan`;
	if (e === 1 / 0) return `.inf`;
	if (e === -1 / 0) return `-.inf`;
	if (Object.is(e, -0)) return `-0.0`;
	let t = e.toString(10);
	return /^[-+]?[0-9]+e/.test(t) ? t.replace(`e`, `.e`) : t;
}
var h = t(`tag:yaml.org,2002:float`, {
	implicit: !0,
	implicitFirstChars: [
		`-`,
		`+`,
		`.`,
		...`0123456789`
	],
	resolve: Ae,
	identify: (e) => typeof e == `number` && (!Number.isInteger(e) || Object.is(e, -0) || e.toString(10).indexOf(`e`) >= 0),
	represent: je
});
var Me = t(`tag:yaml.org,2002:merge`, {
	implicit: !0,
	implicitFirstChars: [`<`],
	resolve: (t, n) => t === `<<` || n && t === `` ? `<<` : e,
	identify: () => !1
});
var Ne = /^[A-Za-z0-9+/]*={0,2}$/;
function Pe(t) {
	let n = t.replace(/\s/g, ``);
	if (n.length % 4 != 0 || !Ne.test(n)) return e;
	let r = atob(n), i = new Uint8Array(r.length);
	for (let e = 0; e < r.length; e++) i[e] = r.charCodeAt(e);
	return i;
}
function Fe(e) {
	let t = ``;
	for (let n = 0; n < e.length; n++) t += String.fromCharCode(e[n]);
	return btoa(t);
}
var Ie = t(`tag:yaml.org,2002:binary`, {
	resolve: Pe,
	identify: (e) => Object.prototype.toString.call(e) === `[object Uint8Array]`,
	represent: Fe
});
var Le = RegExp(`^([0-9][0-9][0-9][0-9])-([0-9][0-9])-([0-9][0-9])$`);
var Re = RegExp(`^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$`);
function ze(e, t, n, r = 0, i = 0, a = 0, o = 0) {
	let s = new Date(Date.UTC(e, t, n, r, i, a, o));
	return s.setUTCFullYear(e, t, n), s;
}
function Be(t) {
	let n = Le.exec(t);
	if (n === null && (n = Re.exec(t)), n === null) return e;
	let r = +n[1], i = n[2] - 1, a = +n[3];
	if (!n[4]) {
		let t = ze(r, i, a);
		return t.getUTCFullYear() !== r || t.getUTCMonth() !== i || t.getUTCDate() !== a ? e : t;
	}
	let o = +n[4], s = +n[5], c = +n[6], l = 0;
	if (o > 23 || s > 59 || c > 59) return e;
	if (n[7]) {
		let e = n[7].slice(0, 3);
		for (; e.length < 3;) e += `0`;
		l = +e;
	}
	let u = ze(r, i, a, o, s, c, l);
	if (u.getUTCFullYear() !== r || u.getUTCMonth() !== i || u.getUTCDate() !== a) return e;
	if (n[9]) {
		let t = +n[10], r = +(n[11] || 0);
		if (t > 23 || r > 59) return e;
		let i = (t * 60 + r) * 6e4;
		u.setTime(u.getTime() - (n[9] === `-` ? -i : i));
	}
	return u;
}
var Ve = t(`tag:yaml.org,2002:timestamp`, {
	implicit: !0,
	implicitFirstChars: [...`0123456789`],
	resolve: Be,
	identify: (e) => e instanceof Date,
	represent: (e) => e.toISOString()
});
var He = n(`tag:yaml.org,2002:seq`, {
	create: () => [],
	addItem: (e, t) => {
		e.push(t);
	},
	identify: Array.isArray
});
function g(e) {
	if (typeof e != `object` || !e || Array.isArray(e)) return !1;
	let t = Object.getPrototypeOf(e);
	return t === null || t === Object.prototype;
}
function Ue(e, t) {
	let n = {};
	for (let r of t) e[r] !== void 0 && (n[r] = e[r]);
	return n;
}
var We = n(`tag:yaml.org,2002:omap`, {
	create: () => ({
		list: [],
		seen: /* @__PURE__ */ new Set()
	}),
	addItem: (e, t) => {
		let n;
		if (t instanceof Map) {
			if (t.size !== 1) return `cannot resolve an ordered map item`;
			n = t.keys().next().value;
		} else if (g(t)) {
			let e = Object.keys(t);
			if (e.length !== 1) return `cannot resolve an ordered map item`;
			n = e[0];
		} else return `cannot resolve an ordered map item`;
		return e.seen.has(n) ? `duplicate key in ordered map` : (e.seen.add(n), e.list.push(t), ``);
	},
	finalize: (e) => e.list,
	identify: () => !1
});
var Ge = n(`tag:yaml.org,2002:pairs`, {
	create: () => [],
	addItem: (e, t) => {
		if (t instanceof Map) return t.size === 1 ? (e.push(t.entries().next().value), ``) : `cannot resolve a pairs item`;
		if (Object.prototype.toString.call(t) !== `[object Object]`) return `cannot resolve a pairs item`;
		let n = t, r = Object.keys(n);
		return r.length === 1 ? (e.push([r[0], n[r[0]]]), ``) : `cannot resolve a pairs item`;
	},
	identify: () => !1
});
var Ke = r(`tag:yaml.org,2002:map`, {
	create: () => ({}),
	identify: g,
	represent: (e) => {
		let t = /* @__PURE__ */ new Map();
		for (let n of Object.keys(e)) t.set(n, e[n]);
		return t;
	},
	addPair: (e, t, n) => {
		if (typeof t == `object` && t) return `object-based map does not support complex keys`;
		let r = String(t);
		return r === `__proto__` ? Object.defineProperty(e, r, {
			value: n,
			enumerable: !0,
			configurable: !0,
			writable: !0
		}) : e[r] = n, ``;
	},
	has: (e, t) => typeof t == `object` && t ? !1 : Object.prototype.hasOwnProperty.call(e, String(t)),
	keys: (e) => Object.keys(e),
	get: (e, t) => {
		let n = String(t);
		return Object.prototype.hasOwnProperty.call(e, n) ? e[n] : null;
	}
});
var qe = r(`tag:yaml.org,2002:set`, {
	create: () => /* @__PURE__ */ new Set(),
	identify: (e) => e instanceof Set,
	represent: (e) => {
		let t = /* @__PURE__ */ new Map();
		for (let n of e) t.set(n, null);
		return t;
	},
	addPair: (e, t, n) => n === null ? (e.add(t), ``) : `cannot resolve a set item`,
	has: (e, t) => e.has(t),
	keys: (e) => e.keys(),
	get: () => null
});
function Je() {
	return {
		scalar: Object.create(null),
		sequence: Object.create(null),
		mapping: Object.create(null)
	};
}
function Ye() {
	return {
		scalar: [],
		sequence: [],
		mapping: []
	};
}
function Xe(e) {
	let t = [];
	for (let n of e) {
		let e = t.length;
		for (let r = 0; r < t.length; r++) {
			let i = t[r];
			if (i.nodeKind === n.nodeKind && i.tagName === n.tagName && i.matchByTagPrefix === n.matchByTagPrefix) {
				e = r;
				break;
			}
		}
		t[e] = n;
	}
	return t;
}
var _ = class t {
	tags;
	implicitScalarTags;
	implicitScalarByFirstChar;
	implicitScalarAnyFirstChar;
	defaultScalarTag;
	defaultSequenceTag;
	defaultMappingTag;
	exact;
	prefix;
	constructor(e) {
		let t = Xe(e), n = [], r = Je(), i = Ye();
		for (let e of t) {
			if (e.nodeKind === `scalar` && e.implicit) {
				if (e.matchByTagPrefix) throw Error(`Implicit scalar tags cannot match by tag prefix`);
				n.push(e);
			}
			switch (e.nodeKind) {
				case `scalar`:
					e.matchByTagPrefix ? i.scalar.push(e) : r.scalar[e.tagName] = e;
					break;
				case `sequence`:
					e.matchByTagPrefix ? i.sequence.push(e) : r.sequence[e.tagName] = e;
					break;
				case `mapping`: e.matchByTagPrefix ? i.mapping.push(e) : r.mapping[e.tagName] = e;
			}
		}
		let a = n.filter((e) => e.implicitFirstChars === null), o = /* @__PURE__ */ new Set();
		for (let e of n) if (e.implicitFirstChars !== null) for (let t of e.implicitFirstChars) o.add(t);
		let s = /* @__PURE__ */ new Map();
		for (let e of o) s.set(e, n.filter((t) => t.implicitFirstChars === null || t.implicitFirstChars.indexOf(e) !== -1));
		let c = r.scalar[`tag:yaml.org,2002:str`];
		if (!c) throw Error(`schema does not define the default scalar tag (tag:yaml.org,2002:str)`);
		this.tags = t, this.implicitScalarTags = n, this.implicitScalarByFirstChar = s, this.implicitScalarAnyFirstChar = a, this.defaultScalarTag = c, this.defaultSequenceTag = r.sequence[`tag:yaml.org,2002:seq`], this.defaultMappingTag = r.mapping[`tag:yaml.org,2002:map`], this.exact = r, this.prefix = i;
	}
	lookupScalarTag(e) {
		let t = this.exact.scalar[e];
		if (t) return t;
		for (let t of this.prefix.scalar) if (e.startsWith(t.tagName)) return t;
	}
	lookupSequenceTag(e) {
		let t = this.exact.sequence[e];
		if (t) return t;
		for (let t of this.prefix.sequence) if (e.startsWith(t.tagName)) return t;
	}
	lookupMappingTag(e) {
		let t = this.exact.mapping[e];
		if (t) return t;
		for (let t of this.prefix.mapping) if (e.startsWith(t.tagName)) return t;
	}
	resolveImplicitScalarTag(t) {
		let n = this.implicitScalarByFirstChar.get(t.charAt(0)) ?? this.implicitScalarAnyFirstChar;
		for (let r of n) {
			let n = r.resolve(t, !1, r.tagName);
			if (n !== e) return {
				value: n,
				tag: r
			};
		}
		let r = this.defaultScalarTag;
		return {
			value: r.resolve(t, !1, r.tagName),
			tag: r
		};
	}
	withTags(...e) {
		let n = [];
		for (let t of e) n = n.concat(t);
		return new t([...this.tags, ...n]);
	}
};
var Ze = new _([
	i,
	He,
	Ke
]);
new _([
	...Ze.tags,
	s,
	te,
	me,
	De
]);
var Qe = new _([
	...Ze.tags,
	o,
	f,
	le,
	Se
]);
new _([
	...Ze.tags,
	l,
	ie,
	m,
	h,
	Ve,
	Me,
	Ie,
	We,
	Ge,
	qe
]).withTags({
	...m,
	resolve: (t, n, r) => {
		let i = m.resolve(t, n, r);
		return i === e ? le.resolve(t, n, r) : i;
	}
}, {
	...h,
	resolve: (t, n, r) => {
		let i = h.resolve(t, n, r);
		return i === e ? Se.resolve(t, n, r) : i;
	}
}), r(`tag:yaml.org,2002:map`, {
	create: () => /* @__PURE__ */ new Map(),
	addPair: (e, t, n) => (e.set(t, n), ``),
	has: (e, t) => e.has(t),
	keys: (e) => e.keys(),
	get: (e, t) => e.get(t),
	identify: (e) => e instanceof Map || g(e),
	represent: (e) => {
		if (e instanceof Map) return e;
		let t = /* @__PURE__ */ new Map(), n = e;
		for (let e of Object.keys(n)) t.set(e, n[e]);
		return t;
	}
});
function $e(e) {
	if (Array.isArray(e)) {
		let t = Array.prototype.slice.call(e);
		for (let e = 0; e < t.length; e++) {
			if (Array.isArray(t[e])) return null;
			typeof t[e] == `object` && Object.prototype.toString.call(t[e]) === `[object Object]` && (t[e] = `[object Object]`);
		}
		return String(t);
	}
	return typeof e == `object` && Object.prototype.toString.call(e) === `[object Object]` ? `[object Object]` : String(e);
}
r(`tag:yaml.org,2002:map`, {
	create: () => ({}),
	identify: g,
	represent: (e) => {
		let t = /* @__PURE__ */ new Map();
		for (let n of Object.keys(e)) t.set(n, e[n]);
		return t;
	},
	addPair: (e, t, n) => {
		let r = $e(t);
		return r === null ? `nested arrays are not supported inside keys` : (r === `__proto__` ? Object.defineProperty(e, r, {
			value: n,
			enumerable: !0,
			configurable: !0,
			writable: !0
		}) : e[r] = n, ``);
	},
	has: (e, t) => {
		let n = $e(t);
		return n !== null && Object.prototype.hasOwnProperty.call(e, n);
	},
	keys: (e) => Object.keys(e),
	get: (e, t) => {
		let n = String(t);
		return Object.prototype.hasOwnProperty.call(e, n) ? e[n] : null;
	}
});
var et = {
	maxLength: 79,
	indent: 1,
	linesBefore: 3,
	linesAfter: 2
};
function v(e, t, n, r, i) {
	let a = ``, o = ``, s = Math.floor(i / 2) - 1;
	return r - t > s && (a = ` ... `, t = r - s + a.length), n - r > s && (o = ` ...`, n = r + s - o.length), {
		str: a + e.slice(t, n).replace(/\t/g, `→`) + o,
		pos: r - t + a.length
	};
}
function y(e, t) {
	return ` `.repeat(Math.max(t - e.length, 0)) + e;
}
function tt(e, t) {
	if (!e.buffer) return null;
	let n = {
		...et,
		...t
	}, r = /\r?\n|\r|\0/g, i = [0], a = [], o, s = -1;
	for (; o = r.exec(e.buffer);) a.push(o.index), i.push(o.index + o[0].length), e.position <= o.index && s < 0 && (s = i.length - 2);
	s < 0 && (s = i.length - 1);
	let c = ``, l = Math.min(e.line + n.linesAfter, a.length).toString().length, u = n.maxLength - (n.indent + l + 3);
	for (let t = 1; t <= n.linesBefore && !(s - t < 0); t++) {
		let r = v(e.buffer, i[s - t], a[s - t], e.position - (i[s] - i[s - t]), u);
		c = `${` `.repeat(n.indent)}${y((e.line - t + 1).toString(), l)} | ${r.str}\n${c}`;
	}
	let d = v(e.buffer, i[s], a[s], e.position, u);
	c += `${` `.repeat(n.indent)}${y((e.line + 1).toString(), l)} | ${d.str}\n`, c += `${`-`.repeat(n.indent + l + 3 + d.pos)}^\n`;
	for (let t = 1; t <= n.linesAfter && !(s + t >= a.length); t++) {
		let r = v(e.buffer, i[s + t], a[s + t], e.position - (i[s] - i[s + t]), u);
		c += `${` `.repeat(n.indent)}${y((e.line + t + 1).toString(), l)} | ${r.str}\n`;
	}
	return c.replace(/\n$/, ``);
}
function nt(e, t) {
	let n = ``;
	return e.mark ? (e.mark.name && (n += `in "${e.mark.name}" `), n += `(${e.mark.line + 1}:${e.mark.column + 1})`, !t && e.mark.snippet && (n += `\n\n${e.mark.snippet}`), `${e.reason} ${n}`) : e.reason;
}
var b = class e extends Error {
	reason;
	mark;
	constructor(e, t) {
		super(), this.name = `YAMLException`, this.reason = e, this.mark = t, this.message = nt(this, !1), Error.captureStackTrace && Error.captureStackTrace(this, this.constructor);
	}
	toString(e) {
		return `${this.name}: ${nt(this, e)}`;
	}
	static throwAt(t, n, r, i = ``) {
		let a = 0, o = 0;
		for (let e = 0; e < n; e++) {
			let n = t.charCodeAt(e);
			n === 10 ? (a++, o = e + 1) : n === 13 && (a++, t.charCodeAt(e + 1) === 10 && e++, o = e + 1);
		}
		let s = {
			name: i,
			buffer: t,
			position: n,
			line: a,
			column: n - o
		};
		throw s.snippet = tt(s), new e(r, s);
	}
};
var x = {
	DOCUMENT: 1,
	SEQUENCE: 2,
	MAPPING: 3,
	SCALAR: 4,
	ALIAS: 5,
	POP: 6
};
var S = {
	PLAIN: 1,
	SINGLE_QUOTED: 2,
	DOUBLE_QUOTED: 3,
	LITERAL_BLOCK: 4,
	FOLDED_BLOCK: 5
};
var C = {
	BLOCK: 1,
	FLOW: 2
};
var w = {
	CLIP: 1,
	STRIP: 2,
	KEEP: 3
};
var rt = -1;
function it(e) {
	switch (e) {
		case 48: return `\0`;
		case 97: return `\x07`;
		case 98: return `\b`;
		case 116: return `	`;
		case 9: return `	`;
		case 110: return `
`;
		case 118: return `\v`;
		case 102: return `\f`;
		case 114: return `\r`;
		case 101: return `\x1B`;
		case 32: return ` `;
		case 34: return `"`;
		case 47: return `/`;
		case 92: return `\\`;
		case 78: return ``;
		case 95: return `\xA0`;
		case 76: return `\u2028`;
		case 80: return `\u2029`;
		default: return ``;
	}
}
var at = Array(256);
var ot = Array(256);
for (let e = 0; e < 256; e++) at[e] = +!!it(e), ot[e] = it(e);
function st(e) {
	return e <= 65535 ? String.fromCharCode(e) : String.fromCharCode((e - 65536 >> 10) + 55296, (e - 65536 & 1023) + 56320);
}
function ct(e) {
	return e >= 48 && e <= 57 ? e - 48 : (e | 32) - 97 + 10;
}
function lt(e) {
	return e === 120 ? 2 : e === 117 ? 4 : 8;
}
function T(e, t, n) {
	let r = 0;
	for (; t < n;) {
		let n = e.charCodeAt(t);
		if (n === 10) r++, t++;
		else if (n === 13) r++, t++, e.charCodeAt(t) === 10 && t++;
		else if (n === 32 || n === 9) t++;
		else break;
	}
	return {
		position: t,
		breaks: r
	};
}
function ut(e) {
	return e === 1 ? ` ` : `
`.repeat(e - 1);
}
function dt(e, t, n) {
	let r = ``, i = t, a = t, o = t;
	for (; i < n;) {
		let t = e.charCodeAt(i);
		if (t === 10 || t === 13) {
			r += e.slice(a, o);
			let t = T(e, i, n);
			r += ut(t.breaks), i = a = o = t.position;
		} else i++, t !== 32 && t !== 9 && (o = i);
	}
	return r + e.slice(a, o);
}
function ft(e, t, n) {
	let r = ``, i = t, a = t, o = t;
	for (; i < n;) {
		let t = e.charCodeAt(i);
		if (t === 39) r += e.slice(a, i) + `'`, i += 2, a = o = i;
		else if (t === 10 || t === 13) {
			r += e.slice(a, o);
			let t = T(e, i, n);
			r += ut(t.breaks), i = a = o = t.position;
		} else i++, t !== 32 && t !== 9 && (o = i);
	}
	return r + e.slice(a, n);
}
function pt(e, t, n) {
	let r = ``, i = t, a = t, o = t;
	for (; i < n;) {
		let t = e.charCodeAt(i);
		if (t === 92) {
			r += e.slice(a, i), i++;
			let t = e.charCodeAt(i);
			if (t === 10 || t === 13) i = T(e, i, n).position;
			else if (t < 256 && at[t]) r += ot[t], i++;
			else {
				let n = lt(t), a = 0;
				for (; n > 0; n--) {
					i++;
					let t = ct(e.charCodeAt(i));
					a = (a << 4) + t;
				}
				r += st(a), i++;
			}
			a = o = i;
		} else if (t === 10 || t === 13) {
			r += e.slice(a, o);
			let t = T(e, i, n);
			r += ut(t.breaks), i = a = o = t.position;
		} else i++, t !== 32 && t !== 9 && (o = i);
	}
	return r + e.slice(a, n);
}
function mt(e, t, n, r, i, a) {
	let o = r < 0 ? 0 : r, s = e.slice(t, n).replace(/\r\n?/g, `
`), c = s === `` ? [] : (s.endsWith(`
`) ? s.slice(0, -1) : s).split(`
`), l = ``, u = !1, d = 0, f = !1;
	for (let e of c) {
		let t = 0;
		for (; t < o && e.charCodeAt(t) === 32;) t++;
		if (r < 0 || t >= e.length) {
			d++;
			continue;
		}
		let n = e.slice(o), i = n.charCodeAt(0);
		a ? i === 32 || i === 9 ? (f = !0, l += `
`.repeat(u ? 1 + d : d)) : f ? (f = !1, l += `
`.repeat(d + 1)) : d === 0 ? u && (l += ` `) : l += `
`.repeat(d) : l += `
`.repeat(u ? 1 + d : d), l += n, u = !0, d = 0;
	}
	return i === w.KEEP ? l += `
`.repeat(u ? 1 + d : d) : i !== w.STRIP && u && (l += `
`), l;
}
function ht(e, t) {
	if (t.valueStart === rt) return ``;
	let { valueStart: n, valueEnd: r } = t;
	if (t.fast) return e.slice(n, r);
	switch (t.style) {
		case S.SINGLE_QUOTED: return ft(e, n, r);
		case S.DOUBLE_QUOTED: return pt(e, n, r);
		case S.LITERAL_BLOCK: return mt(e, n, r, t.indent, t.chomping, !1);
		case S.FOLDED_BLOCK: return mt(e, n, r, t.indent, t.chomping, !0);
		default: return dt(e, n, r);
	}
}
var gt = Object.assign(Object.create(null), {
	"!": `!`,
	"!!": `tag:yaml.org,2002:`
});
function _t(e) {
	let t = ``, n = 0;
	for (; n < e.length;) {
		if (e.charCodeAt(n) !== 37) {
			t += e[n++];
			continue;
		}
		let r = parseInt(e.slice(n + 1, n + 3), 16);
		if (n += 3, r >= 192) {
			let t = r < 224 ? 1 : r < 240 ? 2 : 3;
			for (r &= (1 << 6 - t) - 1; t-- > 0;) r = r << 6 | parseInt(e.slice(n + 1, n + 3), 16) & 63, n += 3;
		}
		r < 65536 ? t += String.fromCharCode(r) : (r -= 65536, t += String.fromCharCode(55296 | r >> 10, 56320 | r & 1023));
	}
	return t;
}
function vt(e, t) {
	if (e.startsWith(`!<`) && e.endsWith(`>`)) return _t(e.slice(2, -1));
	let n = e.indexOf(`!`, 1), r = n === -1 ? `!` : e.slice(0, n + 1);
	return _t(t?.[r] ?? gt[r] ?? r) + _t(e.slice(r.length));
}
var E = -1;
var yt = `tag:yaml.org,2002:merge`;
var bt = {
	filename: ``,
	schema: Qe,
	json: !1,
	maxTotalMergeKeys: 1e4,
	maxAliases: -1
};
function xt(e) {
	return `tagStart` in e && e.tagStart !== E ? e.tagStart : `anchorStart` in e && e.anchorStart !== E ? e.anchorStart : `valueStart` in e && e.valueStart !== E ? e.valueStart : `start` in e ? e.start : 0;
}
function D(e, t) {
	b.throwAt(e.source, e.position, t, e.filename);
}
function St(e, t, n, r) {
	try {
		return n.finalize(r);
	} catch (n) {
		if (n instanceof b) throw n;
		b.throwAt(e.source, t, n instanceof Error ? n.message : String(n), e.filename);
	}
}
function Ct(t, n) {
	let r = ht(t.source, n), i = n.tagStart === E ? `` : t.source.slice(n.tagStart, n.tagEnd), a = t.schema.defaultScalarTag;
	if (i !== ``) {
		if (i === `!`) return {
			value: r,
			tag: a
		};
		let n = vt(i, t.tagHandlers), o = t.schema.lookupScalarTag(n);
		if (o) {
			let i = o.resolve(r, !0, n);
			return i === e && D(t, `cannot resolve a node with !<${n}> explicit tag`), {
				value: i,
				tag: o
			};
		}
		let s = t.schema.lookupMappingTag(n) ?? t.schema.lookupSequenceTag(n);
		if (s) {
			r !== `` && D(t, `cannot resolve a node with !<${n}> explicit tag`);
			let e = s.create(n);
			return {
				value: s.carrierIsResult ? e : St(t, t.position, s, e),
				tag: s
			};
		}
		D(t, `unknown scalar tag !<${n}>`);
	}
	return n.style === S.PLAIN ? t.schema.resolveImplicitScalarTag(r) : {
		value: a.resolve(r, !1, a.tagName),
		tag: a
	};
}
function wt(e, t, n) {
	let r = t.tagStart === E ? `` : e.source.slice(t.tagStart, t.tagEnd);
	return r === `` || r === `!` ? n : vt(r, e.tagHandlers);
}
function Tt(e) {
	return e.nodeKind === `mapping`;
}
function Et(e) {
	e.totalMergeKeys++, e.maxTotalMergeKeys !== -1 && e.totalMergeKeys > e.maxTotalMergeKeys && D(e, `merge keys exceeded maxTotalMergeKeys (${e.maxTotalMergeKeys})`);
}
function Dt(e, t, n, r) {
	Et(e);
	for (let i of r.keys(n)) {
		if (Et(e), t.tag.has(t.value, i)) continue;
		let a = t.tag.addPair(t.value, i, r.get(n, i));
		a && D(e, a), t.overridable ??= /* @__PURE__ */ new Set(), t.overridable.add(i);
	}
}
function Ot(e, t, n, r) {
	if (e.position = t.keyPosition, Tt(r)) Dt(e, t, n, r);
	else if (r.nodeKind === `sequence` && Array.isArray(n)) {
		n.length > 100 && D(e, `abnormal merge sequence size`);
		for (let r of n) {
			let n = e.nodeTags.get(r);
			n || D(e, `cannot merge mappings; the provided source object is unacceptable`), Dt(e, t, r, n);
		}
	} else D(e, `cannot merge mappings; the provided source object is unacceptable`);
}
function kt(e, t, n, r, i) {
	if (e.position = t.keyPosition, t.keyIsMerge) {
		Ot(e, t, r, i);
		return;
	}
	!e.json && t.tag.has(t.value, n) && !t.overridable?.has(n) && D(e, `duplicated mapping key`);
	let a = t.tag.addPair(t.value, n, r);
	a && D(e, a), t.overridable?.delete(n);
}
function O(e, t, n) {
	let r = e.frames[e.frames.length - 1];
	if (r.kind === `document`) r.value = t, r.hasValue = !0;
	else if (r.kind === `sequence`) {
		Tt(n) && e.nodeTags.set(t, n);
		let i = r.tag.addItem(r.value, t, r.index++);
		i && D(e, i);
	} else if (r.hasKey) {
		let i = r.key;
		r.key = void 0, r.hasKey = !1, kt(e, r, i, t, n);
	} else r.key = t, r.keyPosition = e.position, r.hasKey = !0, r.keyIsMerge = n.tagName === yt;
}
function k(e, t, n, r, i) {
	if (t.anchorStart !== E) {
		let a = {
			value: n,
			tag: r,
			isValueFinal: i
		};
		return e.anchors.set(e.source.slice(t.anchorStart, t.anchorEnd), a), a;
	}
	return null;
}
function At(e, t) {
	let n = {
		...bt,
		...t,
		events: e,
		documents: [],
		eventIndex: 0,
		position: 0,
		frames: [],
		anchors: /* @__PURE__ */ new Map(),
		nodeTags: /* @__PURE__ */ new Map(),
		tagHandlers: Object.create(null),
		totalMergeKeys: 0,
		aliasCount: 0
	};
	for (; n.eventIndex < n.events.length;) {
		let e = n.events[n.eventIndex++];
		switch (n.position = xt(e), e.type) {
			case x.DOCUMENT:
				n.anchors = /* @__PURE__ */ new Map(), n.nodeTags = /* @__PURE__ */ new Map(), n.aliasCount = 0, n.tagHandlers = Object.create(null);
				for (let t of e.directives) t.kind === `tag` && (n.tagHandlers[t.handle] = t.prefix);
				n.frames.push({
					kind: `document`,
					position: n.position,
					value: void 0,
					hasValue: !1
				});
				break;
			case x.SCALAR: {
				let { value: t, tag: r } = Ct(n, e);
				k(n, e, t, r, !0), O(n, t, r);
				break;
			}
			case x.SEQUENCE: {
				let t = wt(n, e, `tag:yaml.org,2002:seq`), r = n.schema.lookupSequenceTag(t);
				r || D(n, `unknown sequence tag !<${t}>`);
				let i = r.create(t), a = k(n, e, i, r, r.carrierIsResult);
				n.frames.push({
					kind: `sequence`,
					position: n.position,
					value: i,
					tag: r,
					anchor: a,
					index: 0
				});
				break;
			}
			case x.MAPPING: {
				let t = wt(n, e, `tag:yaml.org,2002:map`), r = n.schema.lookupMappingTag(t);
				r || D(n, `unknown mapping tag !<${t}>`);
				let i = r.create(t), a = k(n, e, i, r, r.carrierIsResult);
				n.frames.push({
					kind: `mapping`,
					position: n.position,
					value: i,
					tag: r,
					anchor: a,
					key: void 0,
					keyPosition: n.position,
					hasKey: !1,
					keyIsMerge: !1,
					overridable: null
				});
				break;
			}
			case x.ALIAS: {
				n.maxAliases !== -1 && ++n.aliasCount > n.maxAliases && D(n, `aliases exceeded maxAliases (${n.maxAliases})`);
				let t = n.source.slice(e.anchorStart, e.anchorEnd), r = n.anchors.get(t);
				r || D(n, `unidentified alias "${t}"`), r.isValueFinal || D(n, `recursive alias "${t}" is not supported for tag ${r.tag.tagName} because it uses finalize()`), O(n, r.value, r.tag);
				break;
			}
			case x.POP: {
				let e = n.frames.pop();
				if (e.kind === `mapping` && e.hasKey && (n.position = e.keyPosition, D(n, `incomplete mapping pair in event stream`)), e.kind === `document`) n.documents.push(e.value);
				else {
					let t = e.tag.carrierIsResult ? e.value : St(n, e.position, e.tag, e.value);
					e.anchor && (e.anchor.value = t, e.anchor.isValueFinal = !0), O(n, t, e.tag);
				}
				break;
			}
		}
	}
	return n.documents;
}
var A = -1;
var jt = Object.prototype.hasOwnProperty;
var j = 1;
var Mt = 2;
var Nt = 3;
var M = 4;
var Pt = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x84\x86-\x9F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/;
var Ft = /[,\[\]{}]/;
var It = /^(?:!|!!|![0-9A-Za-z-]+!)$/;
var Lt = String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$,_.!~*'()\[\]])`;
var Rt = String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$.~*'()_])`;
var zt = RegExp(`^(?:${Lt})*$`);
var Bt = RegExp(`^(?:${Rt})+$`);
var Vt = RegExp(`^(?:!(?:${Lt})*|${Rt}(?:${Lt})*)$`);
var Ht = {
	filename: ``,
	maxDepth: 100
};
function Ut(e, t, n) {
	e.events.push({
		type: x.DOCUMENT,
		explicitStart: t,
		explicitEnd: n,
		directives: e.directives
	});
}
function Wt(e, t, n, r, i, a, o) {
	e.events.push({
		type: x.SEQUENCE,
		start: t,
		anchorStart: n,
		anchorEnd: r,
		tagStart: i,
		tagEnd: a,
		style: o
	});
}
function Gt(e, t, n, r, i, a, o) {
	e.events.push({
		type: x.MAPPING,
		start: t,
		anchorStart: n,
		anchorEnd: r,
		tagStart: i,
		tagEnd: a,
		style: o
	});
}
function Kt(e, t) {
	e.events.splice(t.eventsLength, 0, {
		type: x.MAPPING,
		start: t.position,
		anchorStart: A,
		anchorEnd: A,
		tagStart: A,
		tagEnd: A,
		style: C.FLOW
	});
}
function N(e, t, n, r, i, a, o, s, c = w.CLIP, l = -1, u = !1) {
	e.events.push({
		type: x.SCALAR,
		valueStart: t,
		valueEnd: n,
		anchorStart: r,
		anchorEnd: i,
		tagStart: a,
		tagEnd: o,
		style: s,
		chomping: c,
		indent: l,
		fast: u
	});
}
function qt(e, t, n) {
	e.events.push({
		type: x.ALIAS,
		anchorStart: t,
		anchorEnd: n
	});
}
function P(e) {
	e.events.push({ type: x.POP });
}
function F(e) {
	N(e, A, A, A, A, A, A, S.PLAIN);
}
function Jt() {
	return {
		anchorStart: A,
		anchorEnd: A,
		tagStart: A,
		tagEnd: A
	};
}
function I(e) {
	return {
		position: e.position,
		line: e.line,
		lineStart: e.lineStart,
		lineIndent: e.lineIndent,
		firstTabInLine: e.firstTabInLine,
		eventsLength: e.events.length
	};
}
function L(e, t) {
	e.position = t.position, e.line = t.line, e.lineStart = t.lineStart, e.lineIndent = t.lineIndent, e.firstTabInLine = t.firstTabInLine, e.events.length = t.eventsLength;
}
function R(e, t) {
	b.throwAt(e.input.slice(0, e.length), e.position, t, e.filename);
}
function z(e) {
	return e === 10 || e === 13;
}
function B(e) {
	return e === 9 || e === 32;
}
function V(e) {
	return B(e) || z(e);
}
function H(e) {
	return e === 0 || V(e);
}
function U(e) {
	return e === 44 || e === 91 || e === 93 || e === 123 || e === 125;
}
function Yt(e) {
	return e >= 48 && e <= 57 ? e - 48 : -1;
}
function Xt(e) {
	if (e >= 48 && e <= 57) return e - 48;
	let t = e | 32;
	return t >= 97 && t <= 102 ? t - 97 + 10 : -1;
}
function Zt(e) {
	return e === 120 ? 2 : e === 117 ? 4 : e === 85 ? 8 : 0;
}
function Qt(e) {
	return e === 48 || e === 97 || e === 98 || e === 116 || e === 9 || e === 110 || e === 118 || e === 102 || e === 114 || e === 101 || e === 32 || e === 34 || e === 47 || e === 92 || e === 78 || e === 95 || e === 76 || e === 80;
}
function W(e) {
	e.input.charCodeAt(e.position) === 10 ? e.position++ : (e.position++, e.input.charCodeAt(e.position) === 10 && e.position++), e.line++, e.lineStart = e.position, e.lineIndent = 0, e.firstTabInLine = -1;
}
function G(e, t) {
	let n = 0, r = e.input.charCodeAt(e.position), i = e.position === e.lineStart || V(e.input.charCodeAt(e.position - 1));
	for (; r !== 0;) {
		for (; B(r);) i = !0, r === 9 && e.firstTabInLine === -1 && (e.firstTabInLine = e.position), r = e.input.charCodeAt(++e.position);
		if (t && i && r === 35) do
			r = e.input.charCodeAt(++e.position);
		while (!z(r) && r !== 0);
		if (!z(r)) break;
		for (W(e), n++, i = !0, r = e.input.charCodeAt(e.position); r === 32;) e.lineIndent++, r = e.input.charCodeAt(++e.position);
	}
	return n;
}
function K(e, t = e.position) {
	let n = e.input.charCodeAt(t);
	if ((n === 45 || n === 46) && n === e.input.charCodeAt(t + 1) && n === e.input.charCodeAt(t + 2)) {
		let n = e.input.charCodeAt(t + 3);
		return n === 0 || V(n);
	}
	return !1;
}
function $t(e) {
	e.position === e.lineStart && e.input.charCodeAt(e.position) === 65279 && (e.position++, e.lineStart = e.position);
}
function q(e) {
	if (e.position !== e.lineStart) return !1;
	if (K(e)) return !0;
	if (e.input.charCodeAt(e.position) !== 65279) return !1;
	let t = I(e);
	$t(e), G(e, !0);
	let n = e.input.charCodeAt(e.position), r = e.position === e.lineStart && (n === 37 || n === 45 && K(e));
	return L(e, t), r;
}
function en(e) {
	let t = e.input.charCodeAt(e.position);
	for (; t !== 0 && !z(t);) t = e.input.charCodeAt(++e.position);
}
function tn(e, t, n) {
	let r = Pt.exec(e.input.slice(t, n));
	r !== null && (e.position = t + r.index + r[0].length - 1, R(e, `the stream contains non-printable characters`));
}
function nn(e, t, n) {
	if (e.input.charCodeAt(e.position) !== 33) return !1;
	t.tagStart !== A && R(e, `duplication of a tag property`);
	let r = e.position, i = !1, a = !1, o = `!`, s = e.input.charCodeAt(++e.position);
	s === 60 ? (i = !0, s = e.input.charCodeAt(++e.position)) : s === 33 && (a = !0, o = `!!`, s = e.input.charCodeAt(++e.position));
	let c = e.position, l;
	if (i) {
		for (; s !== 0 && s !== 62;) s = e.input.charCodeAt(++e.position);
		s !== 62 && R(e, `unexpected end of the stream within a verbatim tag`), l = e.input.slice(c, e.position), e.position++;
	} else {
		for (; s !== 0 && !V(s) && !(n && U(s));) s === 33 && (a ? R(e, `tag suffix cannot contain exclamation marks`) : (o = e.input.slice(c - 1, e.position + 1), It.test(o) || R(e, `named tag handle cannot contain such characters`), a = !0, c = e.position + 1)), s = e.input.charCodeAt(++e.position);
		l = e.input.slice(c, e.position), Ft.test(l) && R(e, `tag suffix cannot contain flow indicator characters`);
	}
	return l && !(i ? zt.test(l) : Bt.test(l)) && R(e, `tag name cannot contain such characters: ${l}`), !i && o !== `!` && o !== `!!` && !jt.call(e.tagHandlers, o) && R(e, `undeclared tag handle "${o}"`), t.tagStart = r, t.tagEnd = e.position, !0;
}
function rn(e, t) {
	if (e.input.charCodeAt(e.position) !== 38) return !1;
	t.anchorStart !== A && R(e, `duplication of an anchor property`), e.position++;
	let n = e.position;
	for (; e.input.charCodeAt(e.position) !== 0 && !V(e.input.charCodeAt(e.position)) && !U(e.input.charCodeAt(e.position));) e.position++;
	return e.position === n && R(e, `name of an anchor node must contain at least one character`), t.anchorStart = n, t.anchorEnd = e.position, !0;
}
function an(e, t) {
	if (e.input.charCodeAt(e.position) !== 42) return !1;
	(t.anchorStart !== A || t.tagStart !== A) && R(e, `alias node should not have any properties`), e.position++;
	let n = e.position;
	for (; e.input.charCodeAt(e.position) !== 0 && !V(e.input.charCodeAt(e.position)) && !U(e.input.charCodeAt(e.position));) e.position++;
	return e.position === n && R(e, `name of an alias node must contain at least one character`), qt(e, n, e.position), !0;
}
function J(e, t) {
	G(e, !1), e.lineIndent < t && R(e, `deficient indentation`);
}
function on(e, t, n) {
	if (e.input.charCodeAt(e.position) !== 39) return !1;
	e.position++;
	let r = e.position, i = !0;
	for (; e.input.charCodeAt(e.position) !== 0;) {
		let a = e.input.charCodeAt(e.position);
		if (a === 39) {
			if (e.input.charCodeAt(e.position + 1) === 39) {
				i = !1, e.position += 2;
				continue;
			}
			let t = e.position;
			return e.position++, N(e, r, t, n.anchorStart, n.anchorEnd, n.tagStart, n.tagEnd, S.SINGLE_QUOTED, w.CLIP, -1, i), !0;
		}
		z(a) ? (i = !1, J(e, t)) : e.position === e.lineStart && K(e) ? R(e, `unexpected end of the document within a single quoted scalar`) : a !== 9 && a < 32 ? R(e, `expected valid JSON character`) : e.position++;
	}
	R(e, `unexpected end of the stream within a single quoted scalar`);
}
function sn(e, t, n) {
	if (e.input.charCodeAt(e.position) !== 34) return !1;
	e.position++;
	let r = e.position, i = !0;
	for (; e.input.charCodeAt(e.position) !== 0;) {
		let a = e.input.charCodeAt(e.position);
		if (a === 34) {
			let t = e.position;
			return e.position++, N(e, r, t, n.anchorStart, n.anchorEnd, n.tagStart, n.tagEnd, S.DOUBLE_QUOTED, w.CLIP, -1, i), !0;
		}
		if (a === 92) {
			i = !1;
			let n = e.input.charCodeAt(++e.position);
			if (z(n)) J(e, t);
			else if (Qt(n)) e.position++;
			else {
				let t = Zt(n);
				for (t === 0 && R(e, `unknown escape sequence`); t-- > 0;) e.position++, Xt(e.input.charCodeAt(e.position)) < 0 && R(e, `expected hexadecimal character`);
				e.position++;
			}
		} else z(a) ? (i = !1, J(e, t)) : e.position === e.lineStart && K(e) ? R(e, `unexpected end of the document within a double quoted scalar`) : a !== 9 && a < 32 ? R(e, `expected valid JSON character`) : e.position++;
	}
	R(e, `unexpected end of the stream within a double quoted scalar`);
}
function cn(e, t, n) {
	let r = e.input.charCodeAt(e.position), i = w.CLIP, a = -1, o = !1;
	if (r !== 124 && r !== 62) return !1;
	let s = r === 124 ? S.LITERAL_BLOCK : S.FOLDED_BLOCK;
	for (e.position++; e.input.charCodeAt(e.position) !== 0;) {
		let n = e.input.charCodeAt(e.position), r = Yt(n);
		if (n === 43 || n === 45) i !== w.CLIP && R(e, `repeat of a chomping mode identifier`), i = n === 43 ? w.KEEP : w.STRIP, e.position++;
		else if (r >= 0) r === 0 && R(e, `bad explicit indentation width of a block scalar; it cannot be less than one`), o && R(e, `repeat of an indentation width identifier`), a = t + r - 1, o = !0, e.position++;
		else break;
	}
	let c = !1;
	for (; B(e.input.charCodeAt(e.position));) c = !0, e.position++;
	c && e.input.charCodeAt(e.position) === 35 && en(e), z(e.input.charCodeAt(e.position)) ? W(e) : e.input.charCodeAt(e.position) !== 0 && R(e, `a line break is expected`);
	let l = o ? a : -1, u = 0, d = e.position, f = e.position;
	for (; e.input.charCodeAt(e.position) !== 0;) {
		let n = e.position, r = 0;
		for (; e.input.charCodeAt(n + r) === 32;) r++;
		let i = e.input.charCodeAt(n + r);
		if (i === 0) {
			l >= 0 ? r > l && (f = n + r) : r > 0 && (f = n + r);
			break;
		}
		if (q(e)) break;
		if (!o && l === -1 && z(i) && (u = Math.max(u, r)), !o && l === -1 && !z(i) && (i === 9 && r < t && (e.position = n + r, R(e, `tab characters must not be used in indentation`)), r >= t && r < u && (e.position = n + r, R(e, `bad indentation of a mapping entry`))), l === -1 && i !== 0 && !z(i) && r < t) {
			e.lineIndent = r, e.position = n + r;
			break;
		}
		!o && i !== 0 && !z(i) && l === -1 && (l = r);
		let a = l === -1 ? t + 1 : l;
		if (i !== 0 && !z(i) && r < a) {
			e.lineIndent = r, e.position = n + r;
			break;
		}
		en(e), f = e.position, z(e.input.charCodeAt(e.position)) && (W(e), f = e.position);
	}
	return tn(e, d, f), N(e, d, f, n.anchorStart, n.anchorEnd, n.tagStart, n.tagEnd, s, i, l), !0;
}
function ln(e, t) {
	let n = e.input.charCodeAt(e.position), r = t === j;
	if (n === 0 || V(n) || n === 35 || n === 38 || n === 42 || n === 33 || n === 124 || n === 62 || n === 39 || n === 34 || n === 37 || n === 64 || n === 96 || U(n)) return !1;
	if (n === 63 || n === 45) {
		let t = e.input.charCodeAt(e.position + 1);
		if (H(t) || r && U(t)) return !1;
	}
	return !0;
}
function un(e, t, n, r) {
	if (!ln(e, n)) return !1;
	let i = e.position, a = e.position, o = e.input.charCodeAt(e.position), s = n === j, c = !1;
	for (; o !== 0 && !q(e);) {
		if (o === 58) {
			let t = e.input.charCodeAt(e.position + 1);
			if (H(t) || s && U(t)) break;
		} else if (o === 35) {
			if (V(e.input.charCodeAt(e.position - 1))) break;
		} else if (s && U(o)) break;
		else if (z(o)) {
			let n = e.position, r = e.line, i = e.lineStart, a = e.lineIndent;
			if (G(e, !1), e.lineIndent >= t) {
				c = !0, o = e.input.charCodeAt(e.position);
				continue;
			}
			e.position = n, e.line = r, e.lineStart = i, e.lineIndent = a;
			break;
		}
		B(o) || (a = e.position + 1), o = e.input.charCodeAt(++e.position);
	}
	return a !== i && (tn(e, i, a), N(e, i, a, r.anchorStart, r.anchorEnd, r.tagStart, r.tagEnd, S.PLAIN, w.CLIP, -1, !c), !0);
}
function Y(e, t) {
	let n = e.line;
	G(e, !0), (e.line > n && e.lineIndent < t || e.firstTabInLine !== -1 && e.lineIndent < t) && R(e, `deficient indentation`);
}
function dn(e, t, n) {
	let r = e.input.charCodeAt(e.position), i = r === 123, a = e.position, o = !0;
	if (r !== 91 && r !== 123) return !1;
	let s = i ? 125 : 93;
	for (i ? Gt(e, a, n.anchorStart, n.anchorEnd, n.tagStart, n.tagEnd, C.FLOW) : Wt(e, a, n.anchorStart, n.anchorEnd, n.tagStart, n.tagEnd, C.FLOW), e.position++; e.input.charCodeAt(e.position) !== 0;) {
		Y(e, t);
		let n = e.input.charCodeAt(e.position);
		if (n === s) return e.position++, P(e), !0;
		o ? n === 44 && R(e, `expected the node content, but found ','`) : R(e, `missed comma between flow collection entries`);
		let r = !1, a = !1;
		n === 63 && V(e.input.charCodeAt(e.position + 1)) && (r = a = !0, e.position += 1, Y(e, t));
		let c = e.line, l = I(e), u = Z(e, t, j, !1, !0);
		Y(e, t), n = e.input.charCodeAt(e.position), (i || a || e.line === c) && n === 58 ? (r = !0, e.position++, Y(e, t), i || Kt(e, l), u || F(e), Z(e, t, j, !1, !0) || F(e), Y(e, t), i || P(e)) : i && r ? (u || F(e), F(e)) : i ? F(e) : r && (Kt(e, l), u || F(e), F(e), P(e)), n = e.input.charCodeAt(e.position), n === 44 ? (o = !0, e.position++) : o = !1;
	}
	R(e, `unexpected end of the stream within a flow collection`);
}
function fn(e, t, n) {
	if (e.firstTabInLine !== -1 || e.input.charCodeAt(e.position) !== 45 || !H(e.input.charCodeAt(e.position + 1))) return !1;
	for (Wt(e, e.position, n.anchorStart, n.anchorEnd, n.tagStart, n.tagEnd, C.BLOCK); e.input.charCodeAt(e.position) === 45 && H(e.input.charCodeAt(e.position + 1));) {
		e.firstTabInLine !== -1 && (e.position = e.firstTabInLine, R(e, `tab characters must not be used in indentation`));
		let n = e.line;
		e.position++;
		let r = G(e, !0) > 0;
		if (e.firstTabInLine !== -1 && e.input.charCodeAt(e.position) === 45 && H(e.input.charCodeAt(e.position + 1)) && R(e, `bad indentation of a sequence entry`), r && e.lineIndent <= t ? F(e) : Z(e, t, Nt, !1, !0), G(e, !0), e.lineIndent < t || e.position >= e.length) break;
		e.lineIndent > t && R(e, `bad indentation of a sequence entry`), e.line === n && e.input.charCodeAt(e.position) === 45 && H(e.input.charCodeAt(e.position + 1)) && R(e, `bad indentation of a sequence entry`);
	}
	return P(e), !0;
}
function X(e, t, n, r) {
	let i = !1, a = !1, o = !1, s = !1;
	if (e.firstTabInLine !== -1) return !1;
	let c = e.input.charCodeAt(e.position);
	for (; c !== 0;) {
		!i && e.firstTabInLine !== -1 && (e.position = e.firstTabInLine, R(e, `tab characters must not be used in indentation`));
		let l = e.input.charCodeAt(e.position + 1), u = e.line;
		if ((c === 63 || c === 58) && H(l)) o ||= (Gt(e, e.position, r.anchorStart, r.anchorEnd, r.tagStart, r.tagEnd, C.BLOCK), !0), c === 63 ? (i && F(e), a = !0, i = !0) : (i || (F(e), a = !0), i = !1), e.position += 1, s = !0;
		else {
			i &&= (F(e), !1);
			let t = I(e);
			if (!Z(e, n, Mt, !1, !0)) break;
			if (e.line === u) {
				for (c = e.input.charCodeAt(e.position); B(c);) c = e.input.charCodeAt(++e.position);
				if (c === 58) c = e.input.charCodeAt(++e.position), H(c) || R(e, `a whitespace character is expected after the key-value separator within a block mapping`), o ||= (e.events.splice(t.eventsLength, 0, {
					type: x.MAPPING,
					start: t.position,
					anchorStart: r.anchorStart,
					anchorEnd: r.anchorEnd,
					tagStart: r.tagStart,
					tagEnd: r.tagEnd,
					style: C.BLOCK
				}), !0), a = !0, i = !1, s = !1;
				else if (a) R(e, `expected ':' after a mapping key`);
				else return r.anchorStart !== A || r.tagStart !== A ? (L(e, t), !1) : !0;
			} else if (a) R(e, `can not read a block mapping entry; a multiline key may not be an implicit key`);
			else return r.anchorStart !== A || r.tagStart !== A ? (L(e, t), !1) : !0;
		}
		if (Z(e, t, M, !0, s) && (s = !1), i || (s &&= (F(e), !1)), G(e, !0), c = e.input.charCodeAt(e.position), (e.line === u || e.lineIndent > t) && c !== 0) R(e, `bad indentation of a mapping entry`);
		else if (e.lineIndent < t) break;
	}
	return a ? (i && F(e), o && P(e), !0) : !1;
}
function Z(e, t, n, r, i, a = !0) {
	e.depth >= e.maxDepth && R(e, `nesting exceeded maxDepth (${e.maxDepth})`), e.depth++;
	let o = 1, s = !1, c = !1, l = null, u = Jt(), d = n === M || n === Nt, f = d, p = d;
	if (r && G(e, !0) && (s = !0, o = e.lineIndent > t ? 1 : e.lineIndent === t ? 0 : -1), o === 1) for (;;) {
		let r = e.input.charCodeAt(e.position), i = I(e);
		if (s && o !== 1 && (r === 33 || r === 38)) break;
		if (s && p && (u.tagStart !== A || u.anchorStart !== A) && (r === 33 || r === 38)) {
			let n = I(e), r = t + 1;
			if (X(e, e.position - e.lineStart, r, u) && e.events[n.eventsLength]?.type === x.MAPPING) return e.depth--, !0;
			L(e, n);
		}
		if (s && (r === 33 && u.tagStart !== A || r === 38 && u.anchorStart !== A) || !nn(e, u, n === j) && !rn(e, u)) break;
		l === null && (l = i), G(e, !0) ? (s = !0, f = p, o = e.lineIndent > t ? 1 : e.lineIndent === t ? 0 : -1) : f = !1;
	}
	if (f &&= s || i, o === 1 || n === M) {
		let r = n === j || n === Mt ? t : t + 1, i = e.position - e.lineStart;
		if (o === 1) {
			if (f && (fn(e, i, u) || X(e, i, r, u)) || dn(e, r, u)) c = !0;
			else {
				let t = e.input.charCodeAt(e.position);
				if (l !== null && a && p && !f && t !== 124 && t !== 62) {
					let t = I(e), n = l.position - l.lineStart;
					L(e, l), X(e, n, r, Jt()) && e.events[t.eventsLength]?.type === x.MAPPING ? c = !0 : L(e, t);
				}
				!c && (d && cn(e, r, u) || on(e, r, u) || sn(e, r, u) || an(e, u) || un(e, r, n, u)) && (c = !0);
			}
		} else o === 0 && (c = f && fn(e, i, u));
	}
	return d &&= !c, !c && (u.anchorStart !== A || u.tagStart !== A || d) && (N(e, A, A, u.anchorStart, u.anchorEnd, u.tagStart, u.tagEnd, S.PLAIN), c = !0), e.depth--, c || u.anchorStart !== A || u.tagStart !== A;
}
function pn(e) {
	if (e.lineIndent > 0 || e.input.charCodeAt(e.position) !== 37) return !1;
	e.position++;
	let t = e.position;
	for (; e.input.charCodeAt(e.position) !== 0 && !V(e.input.charCodeAt(e.position));) e.position++;
	let n = e.input.slice(t, e.position), r = [];
	for (n.length === 0 && R(e, `directive name must not be less than one character in length`); e.input.charCodeAt(e.position) !== 0 && !z(e.input.charCodeAt(e.position));) {
		for (; B(e.input.charCodeAt(e.position));) e.position++;
		if (e.input.charCodeAt(e.position) === 35 || z(e.input.charCodeAt(e.position)) || e.input.charCodeAt(e.position) === 0) break;
		let t = e.position;
		for (; e.input.charCodeAt(e.position) !== 0 && !V(e.input.charCodeAt(e.position));) e.position++;
		r.push(e.input.slice(t, e.position));
	}
	if (z(e.input.charCodeAt(e.position)) && W(e), n === `YAML`) {
		e.directives.some((e) => e.kind === `yaml`) && R(e, `duplication of %YAML directive`), r.length !== 1 && R(e, `YAML directive accepts exactly one argument`);
		let t = /^([0-9]+)\.([0-9]+)$/.exec(r[0]);
		t === null && R(e, `ill-formed argument of the YAML directive`), parseInt(t[1], 10) !== 1 && R(e, `unacceptable YAML version of the document`), e.directives.push({
			kind: `yaml`,
			version: r[0]
		});
	} else if (n === `TAG`) {
		r.length !== 2 && R(e, `TAG directive accepts exactly two arguments`);
		let [t, n] = r;
		It.test(t) || R(e, `ill-formed tag handle (first argument) of the TAG directive`), jt.call(e.tagHandlers, t) && R(e, `there is a previously declared suffix for "${t}" tag handle`), Vt.test(n) || R(e, `ill-formed tag prefix (second argument) of the TAG directive`), e.tagHandlers[t] = n, e.directives.push({
			kind: `tag`,
			handle: t,
			prefix: n
		});
	}
	return !0;
}
function mn(e) {
	e.directives = [], e.tagHandlers = Object.create(null);
	let t = !1;
	for (G(e, !0); pn(e);) t = !0, G(e, !0);
	let n = !1, r = !1, i = !0;
	if (e.lineIndent === 0 && e.input.charCodeAt(e.position) === 45 && e.input.charCodeAt(e.position + 1) === 45 && e.input.charCodeAt(e.position + 2) === 45 && H(e.input.charCodeAt(e.position + 3))) {
		n = !0;
		let t = e.line;
		e.position += 3, G(e, !0), i = e.line > t;
	} else t && R(e, `directives end mark is expected`);
	let a = e.events.length;
	if (!n && e.position === e.lineStart && e.input.charCodeAt(e.position) === 46 && K(e)) {
		e.position += 3, G(e, !0);
		return;
	}
	if (Ut(e, n, !1), Z(e, e.lineIndent - 1, M, !1, i, i) || F(e), G(e, !0), e.position === e.lineStart && K(e) && (r = e.input.charCodeAt(e.position) === 46, r)) {
		let t = e.line;
		e.position += 3, G(e, !0), e.line === t && e.position < e.length && R(e, `end of the stream or a document separator is expected`);
	}
	let o = e.events[a];
	o?.type === x.DOCUMENT && (o.explicitEnd = r), P(e), !r && e.position < e.length && !q(e) && R(e, `end of the stream or a document separator is expected`);
}
function hn(e, t) {
	let n = e.length, r = {
		...Ht,
		...t,
		input: `${e}\0`,
		length: n,
		position: 0,
		line: 0,
		lineStart: 0,
		lineIndent: 0,
		firstTabInLine: -1,
		depth: 0,
		directives: [],
		tagHandlers: Object.create(null),
		events: []
	}, i = e.indexOf(`\0`);
	for (i !== -1 && b.throwAt(e, i, `null byte is not allowed in input`, r.filename); r.position < r.length && ($t(r), G(r, !0), !(r.position >= r.length));) {
		let e = r.position;
		mn(r), r.position === e && R(r, `can not read a document`);
	}
	return r.events;
}
var gn = {
	...Ht,
	...bt
};
function _n(e, t = {}) {
	let n = {
		...gn,
		...t
	}, r = String(e), i = Object.keys(Ht), a = Object.keys(bt);
	return At(hn(r, Ue(n, i)), {
		...Ue(n, a),
		source: r
	});
}
function vn(e, t, n) {
	let r = null;
	typeof t == `function` ? r = t : typeof t == `object` && t && (n = t);
	let i = _n(e, n);
	if (r === null) return i;
	for (let e of i) r(e);
}
function Q(e, t) {
	return !!(e & 1 << t);
}
var yn = {
	applyQuoteFlowKeysOption: xn,
	doubleQuoteForInvisibles: Sn,
	doubleQuoteWhitespaceOnly: Cn,
	applyForceQuotesOption: wn,
	tryLongOrMultilineAsBlock: Tn,
	quoteInvalidPlain: En,
	fallbackToDoubleQuoted: Dn
};
function bn(e) {
	return e.presenterOptions.quoteStyle === `single` && Q(e.allowedStylesMask, S.SINGLE_QUOTED) ? S.SINGLE_QUOTED : S.DOUBLE_QUOTED;
}
function xn(e) {
	e.presenterOptions.quoteFlowKeys && e.isKey && e.flowOnly && e.style === S.PLAIN && (e.style = S.DOUBLE_QUOTED);
}
function Sn(e) {
	e.style === S.PLAIN && /[\t\x7F-\xA0\u2028\u2029\uFEFF\uFFFE\uFFFF]/.test(e.node.value) && (e.style = S.DOUBLE_QUOTED);
}
function Cn(e) {
	e.style === S.PLAIN && /^\s+$/.test(e.node.value) && (e.style = S.DOUBLE_QUOTED);
}
function wn(e) {
	e.presenterOptions.forceQuotes && (e.isKey || e.style !== S.PLAIN || e.node.tag === e.presenterOptions.schema.defaultScalarTag.tagName && (e.style = e.node.value.includes(`
`) ? S.DOUBLE_QUOTED : bn(e)));
}
function Tn(e) {
	if (e.style !== S.PLAIN || e.isKey) return;
	let t = e.node.value, n = t.indexOf(`
`) !== -1;
	if (!Q(e.allowedStylesMask, S.LITERAL_BLOCK)) {
		n && (e.style = S.DOUBLE_QUOTED);
		return;
	}
	let r = e.presenterOptions.lineWidth;
	if (r === -1) {
		n && (e.style = S.LITERAL_BLOCK);
		return;
	}
	let i = Math.max(Math.min(r, 40), r - e.shiftOfContent), a = 0, o = !1;
	for (; a <= t.length;) {
		let e = t.length, n = t.indexOf(`
`, a);
		n !== -1 && (e = n);
		let r = t.slice(a, e);
		if (r.length > i && r[0] !== ` ` && / [^ \t]/.test(r) && (o = !0), n === -1) break;
		a = n + 1;
	}
	o ? e.style = S.FOLDED_BLOCK : n && (e.style = S.LITERAL_BLOCK);
}
function En(e) {
	e.style === S.PLAIN && !Q(e.allowedStylesMask, S.PLAIN) && (e.style = bn(e));
}
function Dn(e) {
	Q(e.allowedStylesMask, e.style) || (e.style = S.DOUBLE_QUOTED);
}
var On = `[\\x09\\x0A\\x0D\\x20-\\x7E\\x85\\xA0-\\uD7FF\\uE000-\\uFFFD\\u{10000}-\\u{10FFFF}]`;
var kn = `[\\n\\r]`;
var An = `\\uFEFF`;
var jn = `[ \\t]`;
var Mn = `(?:(?!(?:${kn}|${An}))${On})`;
var $ = `(?:(?!${jn})${Mn})`;
var Nn = `[\\x09\\x20-\\uD7FF\\uE000-\\uFFFF\\u{10000}-\\u{10FFFF}]`;
var Pn = `[-?:,\\[\\]{}#&*!|>'"%@\`]`;
var Fn = `[,\\[\\]{}]`;
var In = $;
var Ln = `(?:(?!${Fn})${$})`;
var Rn = `(?:(?:(?!${Pn})${$})|[?:-](?=${In}))`;
var zn = `(?:(?:(?!${Pn})${$})|[?:-](?=${Ln}))`;
var Bn = `(?:(?:(?![:#])${In})|:(?=${In}))#*`;
var Vn = `(?:(?:(?![:#])${Ln})|:(?=${Ln}))#*`;
var Hn = `(?:${jn}*${Bn})*`;
var Un = `(?:${jn}*${Vn})*`;
var Wn = `${Rn}#*${Hn}`;
var Gn = `${zn}#*${Un}`;
var Kn = Wn;
var qn = Gn;
var Jn = `\\n+${Bn}${Hn}`;
var Yn = `\\n+${Vn}${Un}`;
var Xn = `${Wn}(?:${Jn})*`;
var Zn = `${Gn}(?:${Yn})*`;
RegExp(`^(?:${Xn})$`, `u`), RegExp(`^(?:${Zn})$`, `u`), RegExp(`^(?:${Kn})$`, `u`), RegExp(`^(?:${qn})$`, `u`), RegExp(`^(?:${Nn})*$`, `u`), RegExp(`^(?:${Nn}|\\n)*$`, `u`), RegExp(`^(?:${Mn}|\\n)*$`, `u`), Object.keys(yn).map((e) => Reflect.get(yn, e)), x.DOCUMENT, x.SEQUENCE, x.MAPPING, x.SCALAR, x.ALIAS, x.POP, S.PLAIN, S.SINGLE_QUOTED, S.DOUBLE_QUOTED, S.LITERAL_BLOCK, S.FOLDED_BLOCK, C.BLOCK, C.FLOW, w.CLIP, w.STRIP, w.KEEP;
const schema = Qe.withTags(Me);
function loadDocument(e) {
	let t = vn(e, { schema });
	if (t.length > 1) throw Error(`Expected a single YAML document, but found more than one.`);
	return t[0] ?? {};
}
const OPENING_FENCE = /^\uFEFF?---(?!-)([^\r\n]*)(?:\r?\n|$)/;
const CLOSING_FENCE = /^---[ \t]*(?:\r?\n|$)/m;
function parseFrontmatter(e) {
	let t = OPENING_FENCE.exec(e);
	if (t === null) return;
	let n = t[1].trim();
	if (n !== `` && n.toLowerCase() !== `yaml`) throw Error(`Frontmatter language "${n}" is not supported. Use YAML frontmatter.`);
	let r = e.slice(t[0].length);
	let i = CLOSING_FENCE.exec(r);
	return i === null ? void 0 : {
		data: loadDocument(r.slice(0, i.index)),
		content: r.slice(i.index + i[0].length)
	};
}
function parseYaml(e) {
	let t = parseFrontmatter(e);
	return t === void 0 ? loadDocument(e) : t.data;
}
const TOOL_SLUG_PATTERN = /^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/;
const SKILL_NAME_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;
const CONNECTION_SLUG_PATTERN = /^[a-z][a-z0-9-]{0,63}$/;
const TOOL_PREWARM = Symbol.for(`eve.tool-prewarm`);
function readToolPrewarm(e) {
	if (typeof e != `object` || !e) return;
	let t = Reflect.get(e, TOOL_PREWARM);
	return typeof t == `function` ? t : void 0;
}
function createToolExecuteWithAuth(e) {
	return (t, n) => {
		let r = createAuthorizationContext({ scope: e.scope });
		let i = {
			...buildBaseToolContext({
				options: n,
				toolName: e.scope
			}),
			messages: n.messages,
			...contextStorage.getStore()?.get(ToolChannelKey) ?? {
				channel: {
					kind: `unknown`,
					metadata: {}
				},
				to: unavailableChannelTo
			},
			getToken: r.getToken,
			requireAuth: r.requireAuth,
			...n.approval !== void 0 && { approval: approvalOf(n.approval.responder, r) }
		};
		return r.run(() => e.execute(t, i));
	};
}
function createToolPrewarmWithAuth(e) {
	return async ({ abortSignal: t }) => {
		await e.prewarm({
			abortSignal: t,
			getSandbox: async () => {
				t.aborted || await contextStorage.getStore()?.get(SandboxKey)?.open();
			},
			getToken: createPrewarmTokenResolver({ scope: e.scope })
		});
	};
}
const unavailableChannelTo = () => {
	throw Error(`ctx.to() is only available while a session's turn runs the tool.`);
};
function approvalOf(e, t) {
	return { responder: {
		...e,
		getToken: (n, r) => t.getResponderToken(e, n, r)
	} };
}
function buildApprovalResponseAuth(e) {
	let t = createAuthorizationContext({
		scope: e.scope,
		boundResponder: e.responder
	});
	return {
		getToken: (n, r) => t.getToken(n, namespaceApprovalAuthOptions(e.scope, r)),
		requireAuth: (n, r) => t.requireAuth(n, namespaceApprovalAuthOptions(e.scope, r))
	};
}
function namespaceApprovalAuthOptions(e, t) {
	return t?.authKey === void 0 ? t : {
		...t,
		authKey: `${e}:${t.authKey}`
	};
}
async function handleApprovalResponsePolicyError(e) {
	return await handleAuthorizationError(e);
}
const codeWorkflows = eveGlobal(`eve.in-process.code-workflows`, () => /* @__PURE__ */ new Map());
function registerCodeWorkflow(e, t) {
	codeWorkflows.set(e, t);
}
function createWorkflowToolHarnessDefinition(e) {
	let t = entryPointOf(e.definition);
	return {
		...t === `serve` ? withTaskIdInput(e.definition) : t === `task` ? withTaskDescription(e.definition) : e.definition,
		execute: void 0,
		executeInput: e.executeInput,
		workflowId: e.workflowId
	};
}
function withTaskDescription(e) {
	let t = e.description?.trim();
	return t?.includes("Runs asynchronously as a task (start independent calls together).") ? e : {
		...e,
		description: t ? `${t}\n\nRuns asynchronously as a task (start independent calls together).` : "Runs asynchronously as a task (start independent calls together)."
	};
}
function createPreparedWorkflowToolHarnessDefinition(e) {
	let t = workflowIdForHandling(e.behavior?.handling);
	if (t === void 0) throw Error(`Prepared tool "${e.name}" is not backed by a workflow.`);
	return createWorkflowToolHarnessDefinition({
		definition: {
			frameworkTool: e.kind !== `authored-tool` || e.owner.kind === `framework`,
			behavior: e.behavior,
			deferred: e.deferred,
			description: e.description,
			inputSchema: toInputSchema(e.inputSchema) ?? UNSPECIFIED_INPUT_SCHEMA,
			name: e.name,
			outputSchema: toOutputSchema(e.outputSchema),
			rootOnly: e.rootOnly,
			...e.kind === `authored-tool` && e.workflowProgram !== void 0 && { workflowProgram: e.workflowProgram }
		},
		workflowId: t
	});
}
const staticTools = {
	contribute: ({ step: e }) => ({ tools: () => ({ entries: toolEntries([...e?.agentTools.values() ?? []], `eve.tools`) }) }),
	id: `eve.tools`,
	label: `the agent's tools`
};
function toolDefinition(e) {
	return toolsDefinition(e, authoredEvaluate(e.evaluate));
}
function toolsDefinition(e, t) {
	let n = `tool:${e.extensionNamespace ?? ``}:${e.slug}`;
	return {
		contribute: (r) => ({ tools: async () => {
			let i = await r.keep(async (n) => contributeTools(e, await t(n), n.ctx));
			let a = Array.isArray(i?.value) ? i.value : [];
			let o = entryVersions(r.container, n);
			let s = i?.live ?? [];
			return { entries: new Map(s.map((e, t) => [e.name, {
				definition: {
					...e,
					version: o(a[t] ?? null)
				},
				source: n
			}])) };
		} }),
		id: n,
		label: e.logicalPath
	};
}
function dynamicToolNames(e) {
	return slotsOf(e, `tool`).flatMap(({ slot: e }) => Array.isArray(e.value) ? e.value.map((e) => e.name) : []);
}
function toolEntries(e, t) {
	return new Map(e.map((e) => [e.name, t === void 0 ? { definition: e } : {
		definition: e,
		source: t
	}]));
}
function contributeTools(e, t, n) {
	let r = namedTools(e, t).map(({ entry: t, name: r }) => {
		assertToolNameAvailable$1(n, e, r);
		let i = liveTool(e, r, t);
		return {
			declaration: declaration(i),
			entry: t,
			name: r,
			tool: i
		};
	});
	if (r.length === 0) return { value: null };
	let i = compiledBundleOf(n)?.toolRegistry.toolsByName;
	for (let { entry: t, name: n } of r) i?.has(n) !== !0 && registerDynamicDefinitionSource(t, {
		kind: `tool`,
		logicalPath: e.logicalPath,
		name: n
	});
	return {
		live: r.map(({ tool: e }) => e),
		value: r.map(({ declaration: e }) => e)
	};
}
const TOOLS = {
	is: (e) => isBrandedToolEntry(e) || isWebSearchToolDefinition(e),
	made: `defineTool()`,
	noun: `tool`,
	pattern: TOOL_SLUG_PATTERN,
	qualifiedPattern: TOOL_SLUG_PATTERN,
	rule: "Expected ASCII letters, digits, underscores, and dashes only, starting with a letter, up to 64 characters."
};
function namedTools(e, t) {
	return namedEntries(e, t, TOOLS);
}
function compiledWorkflow(e, t, n) {
	if (isFrameworkTool(n)) throw Error(`The defineDynamic() in "${e.logicalPath}" returned eve's built-in workflow tool "${t}", which only works as a static tool. Export it from its own file under agent/tools/ instead.`);
	let [r] = readWorkflowToolEntryPoints(n);
	let i = r === void 0 ? void 0 : Reflect.get(n, r);
	let a = typeof i == `function` ? readWorkflowFunctionId(i) : void 0;
	if (a === void 0 && typeof i == `function` && process.env.EVE_DEV === `1` && (a = `code-workflow:${e.logicalPath}:${t}:${r}:${randomUUID()}`, Object.defineProperty(i, "workflowId", {
		configurable: !0,
		value: a
	}), registerCodeWorkflow(a, i)), r === void 0 || a === void 0) throw Error(`The defineDynamic() in "${e.logicalPath}" returned workflow tool "${t}" whose entry point isn't a compiled workflow. Declare it as a top-level async function that starts with "use workflow", and pass that function to defineWorkflowTool() as execute, task, or serve.`);
	if (Reflect.get(n, `endsTurn`) !== void 0 && r !== `execute`) throw Error(`The defineDynamic() in "${e.logicalPath}" returned workflow tool "${t}" with "endsTurn", which applies only to execute().`);
	return r === `serve` && assertNoOwnTaskIdInput(serializeInputSchema(Reflect.get(n, `inputSchema`)), `The defineDynamic() in "${e.logicalPath}" returned workflow tool "${t}" whose`), {
		entryPoint: r,
		workflowId: a
	};
}
function assertToolNameAvailable$1(e, t, n) {
	assertNotConnectionOwned({
		connectionNames: sessionConnectionNames(e),
		name: n,
		remedy: `Rename the map key.`,
		subject: `Dynamic tool`
	});
	let r = compiledBundleOf(e);
	if (r === void 0) return;
	let { subagentRegistry: i, toolRegistry: a } = r;
	if ((/* @__PURE__ */ new Set([
		...[...a.toolsByName.values()].filter(({ prepared: e }) => workflowIdForHandling(e.behavior?.handling) !== void 0).map(({ prepared: e }) => e.name),
		...i.preparedTools.map((e) => e.name),
		...i.dynamicResolvers.map((e) => e.name)
	])).has(n)) throw Error(`Dynamic tool "${n}" from "${t.logicalPath}" collides with the workflow tool or agent "${n}". Rename the map key.`);
}
function liveTool(e, t, n) {
	if (isWebSearchToolDefinition(n)) return {
		behavior: {
			availability: [],
			handling: {
				kind: `provider-tool`,
				provider: n.provider
			}
		},
		description: n.description,
		frameworkTool: !0,
		inputSchema: UNSPECIFIED_INPUT_SCHEMA,
		label: { start: resolveWebSearchActivityLabel },
		name: t
	};
	let r = n;
	let i = r;
	let a = {
		approval: r.approval,
		availableInSubagents: r.availableInSubagents,
		deferred: r.deferred,
		description: r.description,
		endsTurn: r.endsTurn,
		frameworkTool: isFrameworkTool(r) || void 0,
		inputSchema: toInputSchema(r.inputSchema),
		label: i.label,
		name: t,
		outputSchema: r.outputSchema === void 0 ? void 0 : toOutputSchema(r.outputSchema),
		toModelOutput: r.toModelOutput
	};
	if (isWorkflowToolDefinition(r)) {
		let { entryPoint: n, workflowId: i } = compiledWorkflow(e, t, r);
		let o = readWorkflowProgramOptions(r);
		return createWorkflowToolHarnessDefinition({
			definition: {
				...a,
				...o !== void 0 && { workflowProgram: o },
				behavior: {
					availability: [],
					handling: {
						kind: `dispatch`,
						target: {
							entryPoint: n,
							kind: `workflow-tool-call`,
							workflowId: i
						}
					}
				}
			},
			workflowId: i
		});
	}
	let o = readToolPrewarm(r);
	return {
		...a,
		...isPromotesToTask(r.execute) && { promotesToTask: !0 },
		execute: createToolExecuteWithAuth({
			execute: (e, t) => r.execute(e, t),
			scope: t
		}),
		...o !== void 0 && { prewarm: createToolPrewarmWithAuth({
			prewarm: o,
			scope: t
		}) }
	};
}
function declaration(e) {
	let t = {
		description: e.description,
		inputSchema: serializeInputSchema(e.inputSchema),
		name: e.name
	};
	return e.outputSchema !== void 0 && (t.outputSchema = serializeOutputSchema(e.outputSchema)), e.deferred === !0 && (t.deferred = !0), e.endsTurn === !0 && (t.endsTurn = !0), e.availableInSubagents === !1 && (t.availableInSubagents = !1), t;
}
function encodeForwardedPrincipalHeader(e, t) {
	let n = Buffer.from(JSON.stringify(e), `utf8`).toString(`base64url`);
	if (n.length > 16384) throw Error(`Connection "${t}" cannot forward the caller's principal: the eve-forwarded-principal header would be ${n.length} bytes, over the 16384-byte limit. Trim the principal's attributes.`);
	return n;
}
function readTurnPrincipals() {
	let e = contextStorage.getStore();
	let t = e?.get(SessionKey)?.auth;
	let n = identified(e?.get(AuthKey) ?? t?.current);
	if (n === void 0) return;
	let r = identified(e?.get(InitiatorAuthKey) ?? t?.initiator);
	return r === void 0 || r === n ? { current: n } : {
		current: n,
		initiator: r
	};
}
function identified(e) {
	return e == null || e.principalType === `anonymous` ? void 0 : e;
}
async function resolveProvidedArguments(e) {
	if (!isObject$1(e.args)) throw Error(`Tool "${e.toolName}" in connection "${e.connection.connectionName}" expected object arguments.`);
	let t = e.connection.toolCall?.providedArguments;
	if (t === void 0 || Object.keys(t).length === 0) return e.args;
	let n;
	let getContext = () => n ??= {
		...buildConnectionCallbackContext(),
		callId: e.callId,
		toolName: e.toolName
	};
	let r = {};
	for (let [n, i] of Object.entries(t)) {
		let t = typeof i == `function` ? await i(getContext()) : await i;
		try {
			r[n] = parseJsonValue(t);
		} catch {
			throw Error(`Connection "${e.connection.connectionName}" provided argument "${n}" must resolve to a JSON-serializable value.`);
		}
	}
	return {
		...e.args,
		...r
	};
}
function omitProvidedArgumentsFromSchema(e, t) {
	if (t.length === 0) return e;
	let n = new Set(t);
	let r = { ...e };
	return isObject$1(e.properties) && (r.properties = Object.fromEntries(Object.entries(e.properties).filter(([e]) => !n.has(e)))), Array.isArray(e.required) && (r.required = e.required.filter((e) => typeof e != `string` || !n.has(e))), r;
}
var McpUnauthorizedError = class extends Error {
	statusCode = 401;
	anonymous;
	constructor(e) {
		super(`MCP HTTP request failed (HTTP 401).`), this.anonymous = e;
	}
};
async function checkAuthorizationResponse(e, t) {
	if (e.status === 401) throw await e.body?.cancel(), new McpUnauthorizedError(t);
	return e;
}
var McpConnectionClient = class {
	#e;
	#t;
	#n;
	#r;
	#i = 0;
	#a = !1;
	#o;
	#s;
	#c = !1;
	#l = !1;
	eventActions;
	constructor(e, t) {
		if (this.#s = e, this.#o = t?.catalogCache, e.experimental_events !== void 0) {
			let t = new ConnectionEventActions(e, e.experimental_events, () => resolveHeaders(e), this.#f());
			this.eventActions = {
				getEvents: async () => {
					try {
						return await t.getEvents();
					} catch (e) {
						return await this.#C(e);
					}
				},
				execute: async (e, n, r) => {
					try {
						return await t.execute(e, n, r);
					} catch (e) {
						return await this.#C(e);
					}
				}
			};
		}
	}
	get reusable() {
		return !this.#c;
	}
	get toolMetadataFromCache() {
		return this.#r?.fromCache === !0;
	}
	async connect() {
		if (this.#t !== void 0) return this.#t;
		if (this.#e !== void 0) return this.#e;
		let e = this.#u().then(async (t) => {
			if (this.#e !== e) throw await t.close().catch(() => {}), Error(`Connection "${this.#s.connectionName}" was closed while connecting.`);
			return this.#t = t, t;
		}, (t) => {
			throw this.#e === e && (this.#e = void 0), t;
		});
		return this.#e = e, await e;
	}
	async #u() {
		let { anonymous: e, headers: t } = await resolveConnectionHeaders(this.#s, { anonymousWhenAuthorizationRequired: !0 });
		this.#a = e;
		let n = this.#s.url;
		let r = createMcpTraceFetch({
			connectionName: this.#s.connectionName,
			fetcher: this.#d(Object.keys(t)),
			getProtocolVersion: () => this.#t?.initializeResult?.protocolVersion
		});
		let { createMCPClient: i } = await import("./_12.mjs");
		try {
			return await i({
				protocolVersionDiscovery: this.#s.protocolVersionDiscovery,
				transport: {
					fetch: r,
					headers: t,
					type: `http`,
					url: n
				}
			});
		} catch (e) {
			if (!isMcpHttpFallbackRetryableError(e)) throw e;
			try {
				return await i({
					protocolVersionDiscovery: this.#s.protocolVersionDiscovery,
					transport: {
						fetch: r,
						headers: t,
						type: `sse`,
						url: n
					}
				});
			} catch (t) {
				throw isMcpSseTransportUnsupportedError(t) ? e : t;
			}
		}
	}
	#d(e) {
		let t = this.#f() ?? globalThis.fetch;
		return async (n, r) => {
			let resolve = () => resolveConnectionHeaders(this.#s, { anonymousWhenAuthorizationRequired: !0 });
			let send = async (i) => {
				this.#a = i.anonymous;
				let a = new Headers(r?.headers);
				for (let t of e) a.delete(t);
				for (let [e, t] of Object.entries(i.headers)) a.set(e, t);
				let o = await t(n, {
					...r,
					headers: a
				});
				return o.status === 404 && a.has(`mcp-session-id`) && (this.#l = !0), o;
			};
			let i = await resolve();
			let a = await send(i);
			if (a.status !== 401 || i.anonymous || this.#s.authorization === void 0 || r?.signal?.aborted) return await checkAuthorizationResponse(a, i.anonymous);
			await this.#T();
			let o = await resolve();
			return o.anonymous ? await checkAuthorizationResponse(a, !0) : (await a.body?.cancel(), await checkAuthorizationResponse(await send(o), o.anonymous));
		};
	}
	#f() {
		if (this.#s.forwardPrincipal !== !0) return;
		let e = this.#s.connectionName;
		return async (t, n) => {
			let r = readTurnPrincipals();
			if (r === void 0) return await globalThis.fetch(t, n);
			holdCallerIdentity(e);
			let i = new Headers(n?.headers);
			return i.set("eve-forwarded-principal", encodeForwardedPrincipalHeader(r, e)), await globalThis.fetch(t, {
				...n,
				headers: i,
				redirect: `error`
			});
		};
	}
	async getToolMetadata(e) {
		return (e?.refresh === !0 ? await this.#_(!0) : await this.#p()).metadata;
	}
	async invalidateToolMetadata() {
		this.#i += 1, this.#r = void 0, await this.#o?.invalidate(this.#s);
	}
	async executeTool(e, t, n) {
		this.#s.forwardPrincipal === !0 && holdCallerIdentity(this.#s.connectionName);
		let r;
		try {
			let i = await this.#m(e);
			let a = await resolveProvidedArguments({
				args: t,
				callId: n.callId,
				connection: this.#s,
				toolName: e
			});
			r = await this.#g(async () => {
				let r = i;
				i = void 0;
				let o = await this.#h(e, r);
				return await withMcpToolCallSpan({
					arguments: t,
					connectionName: this.#s.connectionName,
					execute: async () => await o(a, { abortSignal: n.abortSignal }),
					protocolVersion: this.#t?.initializeResult?.protocolVersion,
					toolName: e
				});
			});
		} catch (e) {
			if (this.#r?.fromCache === !0) {
				let t = readJsonRpcErrorCode(e);
				t === -32601 || t === -32602 && hasConnectionApproval() ? await this.invalidateToolMetadata() : t === -32602 && await this.#y(this.#r.metadata);
			}
			return await this.#C(e, n.abortSignal?.aborted === !0);
		}
		return isMcpAuthChallengeResult(r) ? await this.#w(`the server asked for sign-in to call "${e}"`) : r;
	}
	async #p() {
		if (this.#r !== void 0) return this.#r;
		if (this.#n !== void 0) return await this.#n;
		let e = this.#i;
		let t = await this.#o?.read(this.#s);
		if (this.#n !== void 0) return await this.#n;
		if (t !== void 0) {
			let n = {
				fromCache: !0,
				metadata: t
			};
			return this.#i === e ? this.#r ??= n : this.#r ?? n;
		}
		return await this.#_();
	}
	async #m(e) {
		let t = await this.#p();
		if (!t.metadata.some((t) => t.name === e) && t.fromCache && (t = await this.#_(!0)), !t.metadata.some((t) => t.name === e)) throw Error(`Tool "${e}" not found in connection "${this.#s.connectionName}".`);
		return t;
	}
	async #h(e, t) {
		let n = t ?? await this.#m(e);
		for (n.tools !== void 0 && n.client !== this.#t && (n = await this.#m(e)); n.tools === void 0 || n.client !== this.#t;) {
			let t = await this.connect();
			this.#r === n ? (n.client = t, n.tools = t.toolsFromDefinitions({ tools: n.metadata })) : n = await this.#m(e);
		}
		let r = n.tools[e]?.execute;
		if (r === void 0) throw Error(`Tool "${e}" not found in connection "${this.#s.connectionName}".`);
		return r;
	}
	async #g(e, t) {
		try {
			return await e();
		} catch (n) {
			if (!this.#l) throw n;
			return t?.preserveToolsPromise === !0 ? await this.#S() : await this.close(), await e();
		}
	}
	async #_(e = !1) {
		if (hasConnectionApproval()) return e && await this.invalidateToolMetadata(), await this.#v({ writeCache: !1 });
		if (!e && this.#r !== void 0 && !this.#r.fromCache) return this.#r;
		if (this.#n !== void 0) return await this.#n;
		e && (this.#i += 1, this.#r = void 0);
		let t = this.#i;
		let n = (async () => (e && await this.#o?.invalidate(this.#s), await this.#v({ writeCache: !0 })))();
		this.#n = n;
		try {
			let e = await n;
			return this.#i === t && (this.#r = e), e;
		} finally {
			this.#n === n && (this.#n = void 0);
		}
	}
	async #v(e) {
		try {
			return await this.#g(() => this.#b(e), { preserveToolsPromise: !0 });
		} catch (e) {
			return await this.#C(e);
		}
	}
	async #y(e) {
		let t = this.#i;
		try {
			let n = await this.#b({ writeCache: !1 });
			if (this.#i !== t) return;
			this.#r = n, !this.#a && JSON.stringify(n.metadata) !== JSON.stringify(e) && await this.#o?.write(this.#s, n.metadata);
		} catch {}
	}
	async #b(e) {
		let t = await this.connect();
		let n = await this.#x(t);
		let r = Object.keys(this.#s.toolCall?.providedArguments ?? {});
		let i = n.map((e) => ({
			...e,
			inputSchema: omitProvidedArgumentsFromSchema(e.inputSchema, r)
		}));
		let a = t.toolsFromDefinitions({ tools: i });
		let o = i.map((e) => ({
			...e.annotations !== void 0 && { annotations: e.annotations },
			description: e.description ?? ``,
			inputSchema: e.inputSchema ?? {},
			name: e.name,
			...`outputSchema` in e && e.outputSchema !== void 0 && { outputSchema: e.outputSchema }
		}));
		return e.writeCache && !this.#a && !hasConnectionApproval() && await this.#o?.write(this.#s, o), {
			client: t,
			fromCache: !1,
			metadata: o,
			tools: a
		};
	}
	async #x(e) {
		let t = /* @__PURE__ */ new Map();
		let n = /* @__PURE__ */ new Set();
		let r;
		for (let i = 0; i < 100; i += 1) {
			let i = r;
			let a = await withMcpToolsListSpan({
				connectionName: this.#s.connectionName,
				execute: () => i === void 0 ? e.listTools() : e.listTools({ params: { cursor: i } }),
				protocolVersion: e.initializeResult?.protocolVersion
			});
			for (let e of a.tools) t.set(e.name, e);
			if (r = a.nextCursor, !r) return [...t.values()];
			if (n.has(r)) throw Error(`MCP connection "${this.#s.connectionName}" returned a repeated tools/list pagination cursor.`);
			n.add(r);
		}
		throw Error(`MCP connection "${this.#s.connectionName}" exceeded the 100-page tools/list pagination limit.`);
	}
	async #S() {
		try {
			await this.#t?.close();
		} finally {
			this.#t = void 0, this.#e = void 0, this.#a = !1, this.#c = !1, this.#l = !1;
		}
	}
	async close() {
		this.#i += 1, this.#n = void 0, this.#r = void 0, await this.#S();
	}
	async #C(e, t = !1) {
		if (isMcpResponseParseError(e)) {
			let t = formatSanitizedMcpEndpoint(this.#s.url);
			let n = t === void 0 ? `MCP connection "${this.#s.connectionName}"` : `MCP connection "${this.#s.connectionName}" (${t})`;
			throw Error(`Couldn't parse the response from ${n}. Check the MCP server response and try again.`, { cause: e });
		}
		if (!isMcpAuthRequiredError(e)) throw (this.#l || !t && isTransportFailure(e)) && (this.#c = !0), e;
		let n = [...walkErrorChain(e)].find((e) => e instanceof McpUnauthorizedError)?.anonymous ?? (await resolveConnectionHeaders(this.#s, { anonymousWhenAuthorizationRequired: !0 })).anonymous;
		return await this.#w(n ? `the server requires sign-in` : `the server rejected the token`, n);
	}
	async #w(e, t) {
		throw t ??= (await resolveConnectionHeaders(this.#s, { anonymousWhenAuthorizationRequired: !0 })).anonymous, t || await this.#T(), await this.invalidateToolMetadata(), await this.close(), new ConnectionAuthorizationRequiredError(this.#s.connectionName, { message: `Connection "${this.#s.connectionName}" requires authorization (${e}).` });
	}
	async #T() {
		let e = await resolveConnectionAuthorization(this.#s);
		e !== void 0 && await evictScopedToken({
			authorization: e,
			connection: { url: this.#s.url },
			instanceId: this.#s.instanceId,
			scope: this.#s.connectionName
		});
	}
};
function isMcpResponseParseError(e) {
	for (let t of walkErrorChain(e)) if (isObject$1(t) && t.message === `Failed to parse server response`) return !0;
	return !1;
}
function formatSanitizedMcpEndpoint(e) {
	let t = URL.parse(e);
	if (t !== null && t.origin !== `null`) return t.origin;
}
function isMcpAuthRequiredError(e) {
	return readHttpStatus(e) === 401;
}
function isMcpAuthChallengeResult(e) {
	if (!isObject$1(e) || e.isError !== !0 || !isObject$1(e._meta)) return !1;
	let t = e._meta["mcp/www_authenticate"];
	return (typeof t == `string` || Array.isArray(t)) && t.length > 0;
}
function isTransportFailure(e) {
	return e instanceof TypeError || readHttpStatus(e) !== void 0 || isObject$1(e) && e.name === `MCPClientError` && e.code === void 0;
}
function readJsonRpcErrorCode(e) {
	for (let t of walkErrorChain(e)) if (isObject$1(t) && typeof t.code == `number`) return t.code;
}
function isMcpHttpFallbackRetryableError(e) {
	let t = readHttpStatus(e);
	return t === 400 || t === 404 || t === 405;
}
function isMcpSseTransportUnsupportedError(e) {
	let t = readHttpStatus(e);
	return t === 404 || t === 405;
}
function readHttpStatus(e) {
	for (let t of walkErrorChain(e)) {
		if (!isObject$1(t)) continue;
		let e = readStatusField(t);
		if (e !== void 0) return e;
		let n = t.response;
		if (isObject$1(n)) {
			let e = readStatusField(n);
			if (e !== void 0) return e;
		}
		if (typeof t.message == `string`) {
			let e = /\bHTTP\s+(\d{3})\b/u.exec(t.message);
			if (e?.[1] !== void 0) return Number(e[1]);
			let n = /\bTransport Error:\s*(\d{3})\b/u.exec(t.message);
			if (n?.[1] !== void 0) return Number(n[1]);
		}
	}
}
function readStatusField(e) {
	if (typeof e.status == `number`) return e.status;
	if (typeof e.statusCode == `number`) return e.statusCode;
}
function* walkErrorChain(e) {
	let t = e;
	let n = /* @__PURE__ */ new Set();
	for (; t != null && !n.has(t);) {
		if (n.add(t), yield t, !isObject$1(t) || !(`cause` in t)) return;
		t = t.cause;
	}
}
async function resolveHeaders(e) {
	let { headers: t } = await resolveConnectionHeaders(e, { anonymousWhenAuthorizationRequired: !1 });
	return t;
}
async function resolveConnectionHeaders(e, t) {
	let n = {};
	let r = !1;
	let i = await resolveConnectionAuthorization(e);
	if (i !== void 0) try {
		n.Authorization = `Bearer ${(await resolveToken(e, i)).token}`;
	} catch (e) {
		if (!t.anonymousWhenAuthorizationRequired || !isConnectionAuthorizationRequiredError(e)) throw e;
		r = !0;
	}
	if (e.headers !== void 0) {
		let t;
		let r = await resolveHeadersDefinition(e.headers, () => t ??= buildConnectionCallbackContext());
		for (let [t, a] of Object.entries(r)) {
			if (i !== void 0 && t.toLowerCase() === `authorization`) throw Error(`Connection "${e.connectionName}" headers must not include an "Authorization" key when "authorization" is also provided.`);
			n[t] = a;
		}
	}
	return {
		anonymous: r,
		headers: n
	};
}
async function resolveToken(e, t) {
	return await resolveScopedToken({
		authorization: t,
		connection: { url: e.url },
		instanceId: e.instanceId,
		scope: e.connectionName
	});
}
async function resolveHeadersDefinition(e, t) {
	if (typeof e == `function`) return { ...await e(t()) };
	let n = {};
	let r = Object.entries(e);
	for (let [e, i] of r) n[e] = await resolveHeaderValue(i, t);
	return n;
}
async function resolveHeaderValue(e, t) {
	return typeof e == `function` ? await e(t()) : await e;
}
function buildInputSchema(e, t, n) {
	let r = {};
	let i = [];
	for (let t of e) r[t.name] = t.description === void 0 ? t.schema : {
		...t.schema,
		description: t.description
	}, t.required && i.push(t.name);
	t !== void 0 && (r.body = t.schema, t.required && i.push(`body`));
	let a = {
		type: `object`,
		properties: r
	};
	return i.length > 0 && (a.required = i), Object.keys(n).length > 0 && (a.$defs = n), a;
}
function buildOutputSchema(e, t) {
	let n = {
		type: `object`,
		properties: {
			status: { type: `integer` },
			statusText: { type: `string` },
			body: e,
			location: { type: `string` }
		},
		required: [
			`status`,
			`statusText`,
			`body`
		]
	};
	return Object.keys(t).length > 0 && (n.$defs = t), n;
}
function deref(e, t) {
	return typeof t.$ref == `string` ? resolveRef(e, t.$ref) ?? {} : t;
}
const SCHEMA_MAP_KEYWORDS = /* @__PURE__ */ new Set([
	`properties`,
	`patternProperties`,
	`$defs`,
	`definitions`
]);
const BASE_URI_KEYWORDS = /* @__PURE__ */ new Set([
	`$id`,
	`$anchor`,
	`$dynamicAnchor`,
	`$schema`
]);
function createSchemaConverter(e) {
	let t = {};
	let n = /* @__PURE__ */ new Map();
	let r = [];
	let define = (i) => {
		if (n.has(i)) return n.get(i);
		let a = resolveRef(e, i);
		let o = a === void 0 ? void 0 : uniqueKey(i, t);
		return n.set(i, o), o !== void 0 && (t[o] = {}, isAliasCycle(e, i) || r.push([o, a])), o;
	};
	let walk = (e) => {
		if (isArray(e)) return e.map(walk);
		if (!isObject$1(e)) return e;
		if (typeof e.$ref == `string`) {
			let t = define(e.$ref);
			return t === void 0 ? {} : { $ref: `#/$defs/${t}` };
		}
		let t = {};
		for (let [n, r] of Object.entries(e)) n === "default" || n === `example` ? t[n] = r : SCHEMA_MAP_KEYWORDS.has(n) && isObject$1(r) ? t[n] = Object.fromEntries(Object.entries(r).map(([e, t]) => [e, walk(t)])) : BASE_URI_KEYWORDS.has(n) || (t[n] = walk(r));
		return normalizeSchemaType(t), normalizeNullable(t), normalizeSchemaAnnotations(t), t;
	};
	return {
		convert: (e) => {
			let n = walk(e);
			for (let e = r.pop(); e !== void 0; e = r.pop()) t[e[0]] = walk(e[1]);
			return n;
		},
		defs: t
	};
}
function isAliasCycle(e, t) {
	let n = /* @__PURE__ */ new Set();
	for (let r = t; typeof r == `string`;) {
		if (n.has(r)) return !0;
		n.add(r);
		let t = resolveRef(e, r);
		r = isObject$1(t) ? t.$ref : void 0;
	}
	return !1;
}
function uniqueKey(e, t) {
	let n = (e.slice(e.lastIndexOf(`/`) + 1) || `schema`).replace(/[^\w.-]/g, `_`);
	let r = n;
	for (let e = 2; Object.hasOwn(t, r) || r === `__proto__`; e += 1) r = `${n}_${e}`;
	return r;
}
const VALID_JSON_SCHEMA_TYPES = /* @__PURE__ */ new Set([
	`string`,
	`number`,
	`integer`,
	`boolean`,
	`object`,
	`array`,
	`null`
]);
function normalizeSchemaType(e) {
	let t = e.type;
	if (typeof t == `string` && !VALID_JSON_SCHEMA_TYPES.has(t)) delete e.type;
	else if (isArray(t)) {
		let n = t.filter((e) => typeof e == `string` && VALID_JSON_SCHEMA_TYPES.has(e));
		n.length === 0 ? delete e.type : e.type = n;
	}
}
function normalizeNullable(e) {
	if (!(`nullable` in e)) return;
	let t = e.nullable === !0;
	if (delete e.nullable, !t) return;
	let n = e.type;
	typeof n == `string` ? n !== `null` && (e.type = [n, `null`]) : isArray(n) ? n.includes(`null`) || (e.type = [...n, `null`]) : isArray(e.enum) && !e.enum.includes(null) && (e.enum = [...e.enum, null]);
}
function normalizeSchemaAnnotations(e) {
	let t = e.type;
	if (typeof t == `string` || isArray(t)) for (let n of [`default`, `example`]) n in e && !matchesSchemaType(e[n], t) && delete e[n];
}
function matchesSchemaType(e, t) {
	return (typeof t == `string` ? [t] : t).some((t) => {
		switch (t) {
			case `string`: return typeof e == `string`;
			case `number`: return typeof e == `number` && Number.isFinite(e);
			case `integer`: return typeof e == `number` && Number.isInteger(e);
			case `boolean`: return typeof e == `boolean`;
			case `object`: return isObject$1(e);
			case `array`: return isArray(e);
			case `null`: return e === null;
			default: return !1;
		}
	});
}
function resolveRef(e, t) {
	if (!t.startsWith(`#/`)) return;
	let n = t.slice(2).split(`/`).map((e) => e.replace(/~1/g, `/`).replace(/~0/g, `~`));
	let r = e;
	for (let e of n) {
		if (!isObject$1(r)) return;
		r = r[e];
	}
	return r;
}
function isArray(e) {
	return Array.isArray(e);
}
const HTTP_METHODS = [
	`get`,
	`put`,
	`post`,
	`delete`,
	`patch`,
	`head`,
	`options`
];
function successResponseSchema(e, t) {
	let { responses: n } = t;
	if (!isObject$1(n)) return;
	let r = Object.keys(n).filter((e) => /^2(\d\d|XX)$/iu.test(e));
	for (let i of r.length > 0 ? r : [`default`]) {
		let r = jsonResponseSchema(e, t, n[i]);
		if (r !== void 0) return r;
	}
}
function jsonResponseSchema(e, t, n) {
	let r = isObject$1(n) ? deref(e, n) : void 0;
	if (isObject$1(r)) {
		if (isObject$1(r.content)) {
			let e = jsonContentEntry(r.content);
			return isObject$1(e) && isObject$1(e.schema) ? e.schema : void 0;
		}
		if (swaggerProducesJson(e, t)) return isObject$1(r.schema) ? r.schema : void 0;
	}
}
function jsonContentEntry(e) {
	if (`application/json` in e) return e[`application/json`];
	for (let [t, n] of Object.entries(e)) if (isJsonMediaType(t)) return n;
}
function swaggerProducesJson(e, t) {
	let n = Array.isArray(t.produces) ? t.produces : Array.isArray(e.produces) ? e.produces : void 0;
	return n === void 0 || n.length === 0 || n.some((e) => typeof e == `string` && isJsonMediaType(e));
}
function isJsonMediaType(e) {
	return e.split(`;`, 1)[0]?.trim().toLowerCase() === `application/json`;
}
function operationName(e, t, n) {
	let r = declaredOperationId(e);
	if (r !== void 0) {
		let e = sanitizeToolName(r);
		if (e.length > 0) return e;
	}
	return sanitizeToolName(`${t}_${n.replace(/[{}]/g, ``).replace(/[^a-zA-Z0-9]+/g, `_`).replace(/^_+|_+$/g, ``)}`);
}
function declaredOperationId(e) {
	return typeof e.operationId == `string` && e.operationId.length > 0 ? e.operationId : void 0;
}
function sanitizeToolName(e) {
	return e.replace(/[^a-zA-Z0-9_-]+/g, `_`).replace(/^[_-]+|[_-]+$/g, ``).slice(0, 64);
}
function uniqueName(e, t) {
	let n = e;
	let r = 2;
	for (; t.has(n);) {
		let t = `_${r}`;
		n = `${e.slice(0, 64 - t.length)}${t}`, r += 1;
	}
	return t.add(n), n;
}
function operationDescription(e) {
	return typeof e.summary == `string` && e.summary.length > 0 ? e.summary : typeof e.description == `string` ? e.description : ``;
}
function resolveSecurity(e, t) {
	let n = isArray(t.security) ? t.security : isArray(e.security) ? e.security : void 0;
	if (n === void 0 || n.length === 0) return;
	let r = getSecuritySchemes(e);
	if (r !== void 0) for (let t of n) {
		if (!isObject$1(t)) continue;
		let n = Object.keys(t)[0];
		if (n === void 0) continue;
		let i = r[n];
		let a = isObject$1(i) ? deref(e, i) : void 0;
		if (!isObject$1(a)) continue;
		let o = mapSecurityScheme(a);
		if (o !== void 0) return o;
	}
}
function getSecuritySchemes(e) {
	let t = isObject$1(e.components) ? e.components : void 0;
	return t !== void 0 && isObject$1(t.securitySchemes) ? t.securitySchemes : isObject$1(e.securityDefinitions) ? e.securityDefinitions : void 0;
}
function mapSecurityScheme(e) {
	if (e.type === `apiKey`) {
		let t = e.in;
		return (t === `header` || t === `query` || t === `cookie`) && typeof e.name == `string` && e.name.length > 0 ? {
			kind: `apiKey`,
			in: t,
			name: e.name
		} : void 0;
	}
	if (e.type === `http`) return (typeof e.scheme == `string` ? e.scheme.toLowerCase() : ``) === `basic` ? { kind: `basic` } : { kind: `bearer` };
	if (e.type === `basic`) return { kind: `basic` };
	if (e.type === `oauth2` || e.type === `openIdConnect`) return { kind: `bearer` };
}
function applySecurity(e, t, n, r, i) {
	if (e === void 0 || t.authorization === void 0) return;
	let a = extractBearerToken(n);
	a !== void 0 && e.kind !== `bearer` && (e.kind === `basic` ? n.Authorization = `Basic ${a}` : (delete n.Authorization, e.in === `header` ? n[e.name] = a : e.in === `query` ? r.set(e.name, a) : i.push(`${e.name}=${a}`)));
}
function extractBearerToken(e) {
	let t = e.Authorization ?? e.authorization;
	return typeof t == `string` ? /^Bearer\s+(.+)$/i.exec(t)?.[1] : void 0;
}
function parseSpecDocument(e) {
	try {
		return JSON.parse(e);
	} catch {}
	return parseYaml(e.replace(/^\uFEFF/, ``));
}
function extractServerUrl(e, t) {
	let n = extractOpenApiServerUrl(e, t);
	return n === void 0 ? extractSwaggerBaseUrl(e, t) : n;
}
function extractOpenApiServerUrl(e, t) {
	let n = e.servers;
	if (isArray(n)) for (let e of n) {
		if (!isObject$1(e) || typeof e.url != `string` || e.url.length === 0) continue;
		let n = isObject$1(e.variables) ? substituteServerVariables(e.url, e.variables) : e.url;
		if (n.startsWith(`http://`) || n.startsWith(`https://`)) return n;
		if (typeof t == `string` && URL.canParse(t)) try {
			return new URL(n, t).toString();
		} catch {}
	}
}
function extractSwaggerBaseUrl(e, t) {
	let n = typeof e.basePath == `string` ? e.basePath : ``;
	let r = typeof e.host == `string` && e.host.length > 0 ? e.host : ``;
	let i = typeof t == `string` && URL.canParse(t) ? new URL(t) : void 0;
	let a = extractSwaggerScheme(e) ?? i?.protocol.replace(/:$/, ``) ?? `https`;
	if (r.length > 0) return `${a}://${r}${normalizeBasePath(n)}`;
	if (i !== void 0) {
		let e = new URL(normalizeBasePath(n) || `/`, i.origin).toString();
		return e.endsWith(`/`) && normalizeBasePath(n).length === 0 ? e.slice(0, -1) : e;
	}
}
function extractSwaggerScheme(e) {
	let t = e.schemes;
	if (isArray(t)) {
		for (let e of t) if (e === `https` || e === `http`) return e;
	}
}
function normalizeBasePath(e) {
	let t = e.trim();
	return t.length === 0 || t === `/` ? `` : t.startsWith(`/`) ? t : `/${t}`;
}
function substituteServerVariables(e, t) {
	return e.replace(/\{([^}]+)\}/g, (e, n) => {
		let r = t[n];
		return isObject$1(r) && typeof r.default == `string` ? r.default : e;
	});
}
const log$6 = createLogger(`runtime.connections.openapi-client`);
const SWAGGER_PARAMETER_SCHEMA_KEYS = [
	`default`,
	`enum`,
	`exclusiveMaximum`,
	`exclusiveMinimum`,
	`format`,
	`items`,
	`maximum`,
	`maxItems`,
	`maxLength`,
	`minimum`,
	`minItems`,
	`minLength`,
	`multipleOf`,
	`pattern`,
	`type`,
	`uniqueItems`
];
var OpenApiConnectionClient = class {
	#e;
	#t;
	#n;
	constructor(e) {
		this.#n = e;
	}
	async connect() {
		return this.#r();
	}
	async getToolMetadata() {
		return (await this.#r()).metadata;
	}
	async executeTool(e, t, n) {
		let r = await this.#r();
		let i = r.operations.get(e);
		if (i === void 0) throw Error(`Tool "${e}" not found in connection "${this.#n.connectionName}".`);
		return this.#m(i, r.baseUrl, isObject$1(t) ? t : {}, {
			abortSignal: n.abortSignal,
			callId: n.callId
		});
	}
	async close() {
		this.#e = void 0, this.#t = void 0;
	}
	async #r() {
		if (this.#t !== void 0) return this.#t;
		if (this.#e !== void 0) return this.#e;
		this.#e = this.#i();
		try {
			return this.#t = await this.#e, this.#t;
		} catch (e) {
			throw this.#e = void 0, e;
		}
	}
	async #i() {
		let e = await this.#s();
		let t = this.#o(e);
		let n = this.#c(e);
		let r = [];
		let i = /* @__PURE__ */ new Map();
		let a = Object.keys(this.#n.toolCall?.providedArguments ?? {});
		for (let e of n) {
			let t;
			try {
				t = parseJsonObject(omitProvidedArgumentsFromSchema(e.inputSchema, a));
			} catch (t) {
				this.#a(e.toolName, t);
				continue;
			}
			i.set(e.toolName, e), r.push({
				description: e.description,
				inputSchema: t,
				name: e.toolName,
				...e.operationId !== void 0 && { operationId: e.operationId },
				...e.outputSchema !== void 0 && { outputSchema: e.outputSchema }
			});
		}
		return {
			metadata: r,
			operations: i,
			baseUrl: t
		};
	}
	#a(e, t) {
		log$6.warn(`omitting OpenAPI operation with an invalid input schema`, {
			connectionName: this.#n.connectionName,
			error: t,
			toolName: e
		});
	}
	#o(e) {
		let t = this.#n.url;
		let n = typeof t == `string` && t.trim().length > 0 ? t : extractServerUrl(e, this.#n.spec);
		if (n === void 0) throw Error(`OpenAPI connection "${this.#n.connectionName}" has no base URL: set "baseUrl" or ensure the document declares an absolute "servers" entry or Swagger "host".`);
		return assertSecureUrl(n, this.#n.connectionName, `base`), n;
	}
	async #s() {
		let e = this.#n.spec;
		if (e === void 0) throw Error(`OpenAPI connection "${this.#n.connectionName}" is missing its "spec" source.`);
		if (typeof e != `string`) return e;
		assertSecureUrl(e, this.#n.connectionName, `spec`);
		let t;
		try {
			t = await fetch(e, { headers: { accept: `application/json, application/yaml, text/yaml, */*` } });
		} catch (t) {
			throw Error(`OpenAPI connection "${this.#n.connectionName}" failed to fetch its spec from "${e}": ${String(t)}`);
		}
		if (t.redirected && assertSecureUrl(t.url, this.#n.connectionName, `spec`), !t.ok) throw Error(`OpenAPI connection "${this.#n.connectionName}" failed to fetch its spec from "${e}": HTTP ${t.status}.`);
		let n = await t.text();
		let r;
		try {
			r = parseSpecDocument(n);
		} catch (t) {
			throw Error(`OpenAPI connection "${this.#n.connectionName}" spec at "${e}" could not be parsed as JSON or YAML: ${String(t)}`);
		}
		if (!isObject$1(r)) throw Error(`OpenAPI connection "${this.#n.connectionName}" spec at "${e}" is not an OpenAPI document object.`);
		return r;
	}
	#c(e) {
		let t = e.paths;
		if (!isObject$1(t)) return [];
		let n = [];
		let r = /* @__PURE__ */ new Set();
		for (let [i, a] of Object.entries(t)) {
			if (!isObject$1(a)) continue;
			let t = isArray(a.parameters) ? a.parameters : [];
			for (let o of HTTP_METHODS) {
				let s = a[o];
				if (!isObject$1(s)) continue;
				let c = uniqueName(operationName(s, o, i), r);
				let l = isArray(s.parameters) ? s.parameters : [];
				let u = [...t, ...l];
				let { convert: d, defs: f } = createSchemaConverter(e);
				let p;
				let m;
				try {
					p = this.#u(e, u, d), m = this.#d(e, s.requestBody, u, d);
				} catch (e) {
					this.#a(c, e);
					continue;
				}
				n.push({
					toolName: c,
					operationId: declaredOperationId(s),
					method: o,
					pathTemplate: i,
					description: operationDescription(s),
					parameters: p,
					requestBody: m,
					inputSchema: buildInputSchema(p, m, f),
					outputSchema: this.#l(e, s),
					security: resolveSecurity(e, s)
				});
			}
		}
		return n;
	}
	#l(e, t) {
		let n = successResponseSchema(e, t);
		if (n === void 0) return;
		let { convert: r, defs: i } = createSchemaConverter(e);
		try {
			return parseJsonObject(buildOutputSchema(r(n), i));
		} catch {
			return;
		}
	}
	#u(e, t, n) {
		let r = [];
		for (let i of t) {
			let t = isObject$1(i) ? deref(e, i) : i;
			if (!isObject$1(t)) continue;
			let a = t.in;
			if (a !== `path` && a !== `query` && a !== `header` && a !== `cookie` || typeof t.name != `string`) continue;
			let o = this.#f(t, n);
			r.push({
				name: t.name,
				location: a,
				required: t.required === !0 || a === `path`,
				schema: o,
				description: typeof t.description == `string` ? t.description : void 0
			});
		}
		return r;
	}
	#d(e, t, n, r) {
		if (isObject$1(t)) {
			let n = deref(e, t);
			if (isObject$1(n) && isObject$1(n.content)) {
				let e = n.content;
				let t = `application/json` in e ? `application/json` : Object.keys(e)[0];
				if (t !== void 0) {
					let i = e[t];
					let a = isObject$1(i) && isObject$1(i.schema) ? r(i.schema) : {};
					return {
						required: n.required === !0,
						contentType: t,
						schema: a
					};
				}
			}
		}
		return this.#p(e, n, r);
	}
	#f(e, t) {
		if (isObject$1(e.schema)) return t(e.schema);
		let n = {};
		for (let t of SWAGGER_PARAMETER_SCHEMA_KEYS) e[t] !== void 0 && (n[t] = e[t]);
		return t(n);
	}
	#p(e, t, n) {
		for (let r of t) {
			let t = isObject$1(r) ? deref(e, r) : r;
			if (!isObject$1(t) || t.in !== `body`) continue;
			let i = isObject$1(t.schema) ? n(t.schema) : {};
			return {
				required: t.required === !0,
				contentType: `application/json`,
				schema: i
			};
		}
	}
	async #m(e, t, n, r) {
		let i = await resolveProvidedArguments({
			args: n,
			callId: r.callId,
			connection: this.#n,
			toolName: e.toolName
		});
		let a = await resolveHeaders(this.#n);
		let o = e.pathTemplate;
		let s = new URLSearchParams();
		let c = [];
		for (let t of e.parameters) {
			let n = i[t.name];
			if (n != null) {
				if (t.location === `path`) {
					let r = String(n);
					if (r === `.` || r === `..`) throw Error(`Path parameter "${t.name}" for tool "${e.toolName}" in connection "${this.#n.connectionName}" must not be "." or "..".`);
					o = o.replace(`{${t.name}}`, encodeURIComponent(r));
				} else t.location === `query` ? appendQuery(s, t.name, n) : t.location === `cookie` ? c.push(`${t.name}=${encodeURIComponent(String(n))}`) : a[t.name] = String(n);
			}
		}
		if (applySecurity(e.security, this.#n, a, s, c), c.length > 0) {
			let e = a.cookie ?? a.Cookie;
			delete a.Cookie, a.cookie = [e, ...c].filter((e) => !!e).join(`; `);
		}
		let l = new URL(joinPath(t, o));
		l.search = s.toString();
		let u;
		e.requestBody !== void 0 && i.body !== void 0 && (u = JSON.stringify(i.body), a[`content-type`] = e.requestBody.contentType);
		let { response: d, location: f } = await fetchWithinOrigin(l, {
			method: e.method.toUpperCase(),
			headers: a,
			body: u,
			signal: r?.abortSignal
		}, this.#n.connectionName);
		let p = {
			status: d.status,
			statusText: d.statusText,
			body: await readResponseBody(d)
		};
		return f !== void 0 && (p.location = f), p;
	}
};
const REDIRECT_STATUSES = /* @__PURE__ */ new Set([
	301,
	302,
	303,
	307,
	308
]);
async function fetchWithinOrigin(e, t, n) {
	let r = e;
	let i = t;
	for (let t = 0;; t++) {
		let a = await fetch(r, {
			...i,
			redirect: `manual`
		});
		let o = a.headers.get(`location`);
		if (!REDIRECT_STATUSES.has(a.status) || o === null) return { response: a };
		let s = URL.parse(o, r.href);
		if (s === null) return { response: a };
		if (s.origin !== e.origin) return {
			response: a,
			location: s.href
		};
		if (await a.body?.cancel(), t >= 10) throw Error(`OpenAPI connection "${n}" stopped after 10 redirects from "${e.origin}${e.pathname}", last to "${s.pathname}". The API may be redirecting in a loop.`);
		r = s, i = redirectedRequest(i, a.status);
	}
}
function redirectedRequest(e, t) {
	if (!(t === 303 && e.method !== `GET` && e.method !== `HEAD` || (t === 301 || t === 302) && e.method === `POST`)) return e;
	let n = Object.fromEntries(Object.entries(e.headers).filter(([e]) => e.toLowerCase() !== `content-type`));
	return {
		...e,
		method: `GET`,
		headers: n,
		body: void 0
	};
}
function appendQuery(e, t, n) {
	if (isArray(n)) for (let r of n) e.append(t, String(r));
	else e.append(t, String(n));
}
function joinPath(e, t) {
	return `${e.endsWith(`/`) ? e.slice(0, -1) : e}${t.startsWith(`/`) ? t : `/${t}`}`;
}
function assertSecureUrl(e, t, n) {
	let r;
	try {
		r = new URL(e);
	} catch {
		throw Error(`OpenAPI connection "${t}" has an invalid ${n} URL "${e}".`);
	}
	if (r.protocol !== `https:` && !(r.protocol === `http:` && isLoopbackHostname(r.hostname))) throw Error(`OpenAPI connection "${t}" must use https for its ${n} (got "${r.protocol}//${r.host}").`);
}
async function readResponseBody(e) {
	let t = await e.text();
	if (t.length === 0) return null;
	if (isJsonMediaType(e.headers.get(`content-type`) ?? ``)) try {
		return JSON.parse(t);
	} catch {
		return t;
	}
	return t;
}
var ConnectionRegistryImpl = class {
	#e = /* @__PURE__ */ new Map();
	#t;
	#n;
	#r;
	#i = /* @__PURE__ */ new Set();
	#a = !1;
	constructor(e, t) {
		this.#n = e, this.#t = e, this.#r = t;
	}
	async replaceDynamicConnections(e) {
		let t = this.#o(e);
		let n = new Map(this.#t.map((e) => [e.connectionName, e]));
		let r = new Map(t.map((e) => [e.connectionName, e]));
		let i = [];
		for (let [e, t] of this.#e) n.get(e) !== r.get(e) && (this.#e.delete(e), i.push(t));
		this.#t = t, await Promise.allSettled(i.map((e) => this.#c(e, !0)));
	}
	#o(e) {
		let t = /* @__PURE__ */ new Map();
		let n = new Map(this.#n.map((e) => [e.connectionName, e]));
		for (let [r, i] of e) for (let e of i) {
			let i = t.get(e.connectionName);
			if (i !== void 0 && i !== r) throw Error(`Dynamic connection "${e.connectionName}" from resolver "${r}" collides with dynamic resolver "${i}". Namespace the map key manually.`);
			t.set(e.connectionName, r), n.set(e.connectionName, e);
		}
		for (let e of t.keys()) assertNoNestedConnection(e, n.keys());
		return [...n.values()];
	}
	getClient(e) {
		let t = this.#e.get(e);
		if (t !== void 0) return t;
		let n = this.#t.find((t) => t.connectionName === e);
		if (n === void 0) throw Error(`Connection "${e}" is not registered.`);
		let r = n.protocol === `openapi` ? new OpenApiConnectionClient(n) : this.#s(n);
		return this.#e.set(e, r), r;
	}
	getConnectionApproval(e) {
		return this.#t.find((t) => t.connectionName === e)?.approval;
	}
	getConnectionNames() {
		return this.#t.map((e) => e.connectionName);
	}
	getStaticConnectionNames() {
		return this.#n.map((e) => e.connectionName);
	}
	getConnections() {
		return this.#t;
	}
	async dispose() {
		this.#a = !0;
		let e = [...this.#e.values()];
		this.#e.clear(), await Promise.allSettled(e.map((e) => this.#c(e, !1)));
	}
	#s(e) {
		let t = this.#r;
		if (t === void 0 || this.#a) return new McpConnectionClient(e);
		if (!this.#n.includes(e)) return new McpConnectionClient(e, { catalogCache: t.catalogCache });
		let n = t.pool.acquire(t.scope, e, { catalogCache: t.catalogCache });
		return this.#i.add(n), n;
	}
	async #c(e, t) {
		e instanceof McpConnectionClient && this.#i.delete(e) ? await this.#r?.pool.release(e, { discard: t }) : await e.close();
	}
};
function assertNoNestedConnection(e, t) {
	for (let n of t) {
		if (n === e) continue;
		let [t, r] = n.length < e.length ? [e, n] : [n, e];
		assertNotConnectionOwned({
			connectionNames: [r],
			name: t,
			remedy: `Rename the dynamic connection "${e}".`,
			subject: `Connection`
		});
	}
}
const connections = {
	contribute: ({ container: e }) => ({ arrange: (t) => ({ tools: async () => {
		let n = await t.tools();
		return await installDynamicConnections(e), {
			...n,
			connections: e.get(ConnectionRegistryKey)?.getConnections() ?? []
		};
	} }) }),
	id: `eve.connections`,
	install: installDynamicConnections,
	label: `the agent's connections`
};
function connectionDefinition(e) {
	let t = authoredEvaluate(e.evaluate);
	return {
		contribute: (n) => ({ tools: async () => (await n.keep(async (n) => {
			let r = namedEntries(e, await t(n), CONNECTIONS).map(({ entry: t, name: n }) => resolveDynamicConnectionValue(t, {
				connectionName: n,
				exportName: e.exportName,
				logicalPath: e.logicalPath,
				sourceId: e.sourceId,
				sourceKind: `module`
			}));
			return assertOwnsNoEntries(n.ctx, r, e), r.length === 0 ? null : {
				live: r,
				value: r.map(target)
			};
		}), {}) }),
		id: `connection:${e.extensionNamespace ?? ``}:${e.slug}`,
		label: e.logicalPath
	};
}
function target(e) {
	let t = e.authorization;
	let n = typeof t == `object` && t ? t.principalType : void 0;
	return {
		name: e.connectionName,
		protocol: e.protocol,
		url: e.url,
		...e.instanceId !== void 0 && { instanceId: e.instanceId },
		...n !== void 0 && { principalType: n }
	};
}
async function installDynamicConnections(e) {
	let t = e.get(ConnectionRegistryKey);
	t instanceof ConnectionRegistryImpl && await t.replaceDynamicConnections(new Map(slotsOf(e, `connection`).map(({ id: e, live: t }) => [e, t ?? []])));
}
function sessionConnectionNames(e) {
	let t = e.get(ConnectionRegistryKey);
	let n = t instanceof ConnectionRegistryImpl ? t.getStaticConnectionNames() : t?.getConnectionNames() ?? [];
	return [.../* @__PURE__ */ new Set([...n, ...dynamicConnectionVersions(e).keys()])];
}
function dynamicConnectionVersions(e) {
	let t = /* @__PURE__ */ new Map();
	for (let { id: n, slot: r } of slotsOf(e, `connection`)) {
		let i = entryVersions(e, n);
		for (let e of Array.isArray(r.value) ? r.value : []) {
			let n = e?.name;
			typeof n == `string` && !t.has(n) && t.set(n, i(e));
		}
	}
	return t;
}
const CONNECTIONS = {
	is: (e) => readStampedConnectionProtocol(e) !== void 0,
	made: `defineMcpClientConnection() or defineOpenAPIConnection()`,
	noun: `connection`,
	pattern: CONNECTION_SLUG_PATTERN,
	rule: `Expected lowercase ASCII letters, digits, and dashes only, starting with a letter, up to 64 characters.`
};
function assertOwnsNoEntries(e, t, n) {
	let r = compiledBundleOf(e);
	let i = [
		...r?.toolRegistry.toolsByName.keys() ?? [],
		...r?.subagentRegistry.subagentsByName.keys() ?? [],
		...r?.subagentRegistry.dynamicResolvers.map((e) => e.name) ?? [],
		...dynamicToolNames(e)
	];
	let a = t.map((e) => e.connectionName);
	for (let e of i) assertNotConnectionOwned({
		connectionNames: a,
		name: e,
		remedy: `Rename it, or the dynamic connection that "${n.logicalPath}" returned.`,
		subject: `Tool or subagent`
	});
}
function historyCallNames(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) if (n.role === `assistant` && Array.isArray(n.content)) for (let e of n.content) e.type === `tool-call` && t.set(e.toolCallId, e.toolName);
	return t;
}
function runEntryCall(e, t) {
	let { call: n, definition: r } = e;
	if (r.execute === void 0) throw Error(`"${n.toolName}" cannot run.`);
	return r.execute(n.input, t);
}
function toEntryStep(e, t, n) {
	return [{
		approvalRequests: e.approvalRequests,
		policyApprovals: e.policyApprovals,
		promotedTasks: e.promotedTasks,
		callId: e.callId,
		content: (e.content ?? []).map((e) => toEntryPart(e, n)),
		finishReason: e.finishReason,
		invalidInputToolCallIds: e.invalidInputToolCallIds,
		providerMetadata: e.providerMetadata,
		response: e.response,
		signIns: e.signIns,
		text: e.text,
		toolCalls: (e.toolCalls ?? []).map((e) => entryCallOf(e, n)),
		toolResults: (e.toolResults ?? []).map((e) => entryCallOf(e, n)),
		usage: e.usage
	}, [...t]];
}
function extractTopLevelStringField(e, t) {
	let n = 0;
	let r = !1;
	let i = !1;
	for (let a = 0; a < e.length; a += 1) {
		let o = e[a];
		if (o === `"`) {
			let o = a + 1;
			for (; o < e.length && e[o] !== `"`;) o += e[o] === `\\` ? 2 : 1;
			if (o >= e.length) return;
			if (n === 1 && (r || i)) try {
				let n = JSON.parse(e.slice(a, o + 1));
				if (typeof n != `string`) return;
				if (i) return n;
				i = n === t, r = !1;
			} catch {
				return;
			}
			a = o;
		} else if (o === `{` || o === `[`) n += 1, n === 1 && o === `{` ? r = !0 : i = !1;
		else if (o === `}` || o === `]`) {
			if (--n <= 0) return;
			i = !1;
		} else n === 1 && o === `,` ? (r = !0, i = !1) : n === 1 && o !== `:` && !/\s/u.test(o) && (i = !1);
	}
}
async function* toEntryStream(e, t, n) {
	let r = /* @__PURE__ */ new Set();
	let i = /* @__PURE__ */ new Map();
	for await (let a of e) {
		if (a.type === `tool-input-start`) {
			if (a.toolName === "eve__tool" || a.toolName === "eve__skill") {
				r.add(a.id), a.toolName === "eve__tool" && n !== void 0 && i.set(a.id, ``);
				continue;
			}
			a.providerExecuted !== !0 && n?.(a.toolName);
		}
		if (a.type === `tool-input-delta` && r.has(a.id)) {
			let e = i.get(a.id);
			if (e !== void 0 && e.length < 512) {
				let t = e + a.delta.slice(0, 512 - e.length);
				let r = extractTopLevelStringField(t, `name`);
				r === void 0 ? i.set(a.id, t) : (i.delete(a.id), n?.(r));
			}
		} else a.type === `tool-input-end` && r.delete(a.id) ? i.delete(a.id) : (a.type === `tool-call` && i.delete(a.toolCallId), yield toEntryPart(a, t));
	}
}
function entryCallOf(e, t) {
	return t(e)?.call ?? e;
}
function toEntryPart(e, t) {
	switch (e.type) {
		case `tool-call`:
		case `tool-result`:
		case `tool-error`: return entryCallOf(e, t);
		case `tool-approval-request`: {
			let n = e;
			return n.toolCall === void 0 ? e : {
				...n,
				toolCall: entryCallOf(n.toolCall, t)
			};
		}
		default: return e;
	}
}
const EMPTY_TABLE = { tasks: [] };
function readTaskTable(e) {
	let t = readRunningWork(e).tasks;
	return t.length === 0 ? EMPTY_TABLE : { tasks: t.flatMap((e) => {
		let t = decodeTaskRecord(e);
		return t === void 0 ? [] : [t];
	}) };
}
function writeTaskTable(e, t) {
	return {
		...e,
		state: writeRunningWork(e.state, { tasks: pruneFinishedRecords(t.tasks) })
	};
}
function findTask(e, t) {
	return e.tasks.find((e) => e.id === t);
}
function isActiveTaskRun(e, t, n) {
	let r = findTask(e, t);
	return r?.cancelled !== !0 && r?.run?.runId === n;
}
function isCancelledTaskRun(e, t, n) {
	let r = findTask(e, t);
	return r?.cancelled === !0 && r.run?.runId === n;
}
function isTaskWorking(e) {
	return e.calls.length > 0;
}
function workingTasks(e) {
	return e.tasks.filter(isTaskWorking);
}
function idleTasks(e) {
	return e.tasks.filter(isResumableTaskIdle).slice(-10);
}
function isTaskAvailable(e, t) {
	return e !== void 0 && e.resumable && !e.cancelled && e.run !== void 0 && e.name === t;
}
function tasksWithResults(e) {
	return e.tasks.filter((e) => e.results.length > 0);
}
function liveRuns(e) {
	return [...getBlockingWorkflowToolRuns(e).map((e) => e.address), ...liveTaskRuns(readTaskTable(e))];
}
function liveTaskRuns(e) {
	return e.tasks.flatMap((e) => e.run === void 0 ? [] : [toRunAddress(e.run)]);
}
function createTask(e, t) {
	let n = createTaskId(e, t.name);
	let r = {
		calls: [{
			callId: t.callId,
			turnId: t.turnId
		}],
		id: n,
		kind: t.kind,
		name: t.name,
		results: [],
		resumable: t.resumable
	};
	return {
		table: {
			...e,
			tasks: [...e.tasks, r]
		},
		taskId: n
	};
}
function removeTask(e, t) {
	return {
		...e,
		tasks: e.tasks.filter((e) => e.id !== t)
	};
}
function recordTaskRun(e, t, n) {
	return updateTask(e, t, (e) => ({
		...e,
		run: {
			...n,
			started: !1
		}
	}));
}
function markTaskRunStarted(e, t, n) {
	let r = findTask(e, t);
	if (r?.run === void 0 || r.run.runId !== n || r.run.started) return { table: e };
	let i = {
		...r.run,
		started: !0
	};
	let a = updateTask(e, t, (e) => {
		let { held: t, ...n } = e;
		return {
			...n,
			run: i
		};
	});
	return r.held === void 0 ? { table: a } : {
		held: {
			commands: r.held,
			run: toRunAddress(i)
		},
		table: a
	};
}
function recordTaskCall(e, t, n) {
	let r = findTask(e, t);
	if (r?.run === void 0) return { table: e };
	let i = {
		call: n,
		kind: `call`
	};
	let a = r.run;
	let o = {
		callId: n.callId,
		turnId: n.turnId
	};
	let s = {
		...r,
		calls: [...r.calls, o]
	};
	a.started || (s = {
		...s,
		held: [...r.held ?? [], i]
	});
	let c = {
		...e,
		tasks: [...removeTask(e, t).tasks, s]
	};
	return a.started ? {
		send: {
			commands: [i],
			run: toRunAddress(a)
		},
		table: c
	} : { table: c };
}
function settleTaskCalls(e, t) {
	let n = new Set(t.callIds);
	let r = (findTask(e, t.taskId)?.calls ?? []).filter((e) => n.has(e.callId));
	if (r.length === 0) return {
		settled: r,
		table: e
	};
	let { outcome: i } = t;
	return {
		settled: r,
		table: updateTask(e, t.taskId, (e) => ({
			...e,
			calls: e.calls.filter((e) => !n.has(e.callId)),
			results: i.status === `cancelled` ? e.results : [...e.results, {
				...i,
				calls: r
			}]
		}))
	};
}
function settleRemainingTaskCalls(e, t, n) {
	return settleTaskCalls(e, {
		callIds: findTask(e, t)?.calls.map((e) => e.callId) ?? [],
		outcome: n,
		taskId: t
	});
}
function recordTaskRunUsage(e, t, n) {
	return updateTask(e, t, (e) => e.run === void 0 ? e : {
		...e,
		run: {
			...e.run,
			usage: n
		}
	});
}
function finishTaskRun(e, t, n) {
	return updateTask(e, t, (e) => {
		if (e.run?.runId !== n) return e;
		let { held: t, run: r, ...i } = e;
		return i;
	});
}
function cancelTask(e, t) {
	let n = findTask(e, t);
	if (n === void 0) return {
		settled: [],
		table: e
	};
	if (n.resumable && n.kind !== `agent`) return cancelResumableTask(e, n);
	let r = cancelledCalls(n);
	let i = n.run;
	let a = updateTask(e, t, (e) => ({
		...e,
		calls: [],
		cancelled: !0,
		held: void 0
	}));
	return i === void 0 || n.cancelled ? {
		settled: r,
		table: a
	} : {
		send: cancelCommand(i),
		settled: r,
		table: a
	};
}
function cancelResumableTask(e, t) {
	let n = t.run;
	if (n === void 0 || !isTaskWorking(t)) return {
		settled: [],
		table: e
	};
	let r = cancelledCalls(t);
	let i = updateTask(e, t.id, (e) => {
		let t = {
			...e,
			calls: []
		};
		return n.started ? t : {
			...t,
			held: [{ kind: `cancel` }]
		};
	});
	return n.started ? {
		send: cancelCommand(n),
		settled: r,
		table: i
	} : {
		settled: r,
		table: i
	};
}
function cancelCommand(e) {
	return {
		commands: [{ kind: `cancel` }],
		run: toRunAddress(e)
	};
}
function takeTaskResults(e) {
	let t = tasksWithResults(e);
	let n = e.tasks.map((e) => t.includes(e) ? {
		...e,
		results: []
	} : e);
	return {
		table: {
			...e,
			tasks: n
		},
		taken: t
	};
}
function updateTask(e, t, n) {
	return {
		...e,
		tasks: e.tasks.map((e) => e.id === t ? n(e) : e)
	};
}
function cancelledCalls(e) {
	return e.run === void 0 ? [] : e.calls;
}
function toRunAddress(e) {
	return {
		hookToken: e.hookToken,
		runId: e.runId
	};
}
function createTaskId(e, t) {
	for (;;) {
		let n = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(6));
		let r = `${t}-${Array.from(n, (e) => `0123456789abcdefghjkmnpqrstvwxyz`[e % 32]).join(``)}`;
		if (findTask(e, r) === void 0) return r;
	}
}
function isResumableTaskIdle(e) {
	return e.resumable && !e.cancelled && e.run !== void 0 && !isTaskWorking(e);
}
function isFinishedRecord(e) {
	return e.calls.length === 0 && e.results.length === 0 && e.run === void 0;
}
function pruneFinishedRecords(e) {
	let t = e.filter(isFinishedRecord);
	let n = t.length - 100;
	if (n <= 0) return e;
	let r = new Set(t.slice(0, n));
	return e.filter((e) => !r.has(e));
}
function decodeTaskRecord(e) {
	if (isTaskRecord(e)) return e;
	if (isObject$1(e) && isNonEmptyString(e.id) && isNonEmptyString(e.name)) return {
		calls: [],
		id: e.id,
		kind: e.kind === `agent` ? `agent` : `tool`,
		name: e.name,
		results: [{
			error: "The task's state could not be read.",
			status: `failed`
		}],
		resumable: !1
	};
}
function isTaskRecord(e) {
	return isObject$1(e) && isNonEmptyString(e.id) && isNonEmptyString(e.name) && (e.kind === `agent` || e.kind === `tool`) && typeof e.resumable == `boolean` && Array.isArray(e.calls) && Array.from(e.calls).every(isTaskCall) && Array.isArray(e.results) && Array.from(e.results).every(isTaskResult) && (e.run === void 0 || isTaskRun(e.run)) && (e.held === void 0 || Array.isArray(e.held) && Array.from(e.held).every(isTaskRunCommand));
}
function isTaskRunCommand(e) {
	return isObject$1(e) ? e.kind === `cancel` || e.kind === `call` && isObject$1(e.call) && isNonEmptyString(e.call.callId) : !1;
}
function isTaskResult(e) {
	return !isObject$1(e) || e.calls !== void 0 && (!Array.isArray(e.calls) || !Array.from(e.calls).every(isTaskCall)) ? !1 : e.status === `completed` ? `output` in e : e.status === `failed` && typeof e.error == `string`;
}
function isTaskRun(e) {
	return isObject$1(e) && isNonEmptyString(e.runId) && isNonEmptyString(e.hookToken) && typeof e.started == `boolean` && (e.usage === void 0 || isObject$1(e.usage));
}
function isTaskCall(e) {
	return isObject$1(e) && isNonEmptyString(e.callId) && typeof e.turnId == `string`;
}
const ToolStubPlaybackKey = new ContextKey(`eve.toolStubPlayback`);
function executeWithToolStub(e, t, n, r) {
	let i = contextStubCall(e, t, n.toolCallId);
	return i === void 0 ? r() : executeStubbedTool(i.playback, i.call, n, r);
}
async function* executeStubbedTool(e, t, n, r) {
	n.abortSignal?.throwIfAborted();
	let i = await e.call(t);
	if (i.kind === `error`) throw Error(i.error);
	if (i.kind === `stub`) {
		yield toolStubOutput(i.outcome);
		return;
	}
	let a = await r();
	isAsyncIterable(a) ? yield* a : yield a;
}
function contextStubCall(e, t, n) {
	let r = contextStorage.getStore();
	if (r === void 0) return;
	let i = findStubTarget(r.get(ToolStubsKey), e);
	if (i === void 0) return;
	let a = r.require(SessionKey);
	return {
		playback: r.require(ToolStubPlaybackKey),
		call: {
			tool: i.tool,
			input: t,
			callId: stubCallId(a.sessionId, a.turn.id, n)
		}
	};
}
async function recordToolStubFailure(e, t, n) {
	let r = contextStorage.getStore();
	let i = r?.get(ToolStubsKey);
	if (i === void 0 || t === void 0 || findStubTarget(i, e) === void 0) return;
	let a = r.require(SessionKey);
	await r.require(ToolStubPlaybackKey).fail(stubCallId(a.sessionId, n ?? a.turn.id, t), `Stubbed tool "${e}" failed during output processing.`);
}
async function observeToolOutput(e, t, n, r) {
	try {
		return await n();
	} catch (n) {
		try {
			for (let n of t) await recordToolStubFailure(e, n.callId, n.turnId);
		} catch (e) {
			throw AggregateError([n, e], `Tool output processing and failure reporting failed.`, { cause: n });
		}
		if (r !== void 0) return r(n);
		throw n;
	}
}
const taskCancelTool = {
	frameworkTool: !0,
	description: "Stop a task's current work (any already-finished result still arrives). Ends agent/one-shot tasks; resumable tasks stay callable by taskId.",
	frameworkAction: `task-cancel`,
	inputSchema: defineJsonSchema({
		type: `object`,
		properties: { taskId: {
			type: `string`,
			minLength: 1,
			description: "Task id to stop, from its \"Started task\" receipt or [Tasks] note."
		} },
		required: [`taskId`],
		additionalProperties: !1
	}),
	name: "eve__task_cancel"
};
const taskWaitTool = {
	frameworkTool: !0,
	description: "Wait silently until a running task produces a <task_result>, a new message arrives, or timeoutSeconds pass (never stops a task). Call sparingly—only when withholding a reply while waiting; otherwise reply now and results still arrive automatically.",
	frameworkAction: `task-wait`,
	inputSchema: defineJsonSchema({
		type: `object`,
		properties: { timeoutSeconds: {
			type: `integer`,
			minimum: 1,
			description: "Optional max wait in seconds (default 1800, no upper limit). Omit unless waiting >30m; don't poll with short timeouts."
		} },
		additionalProperties: !1
	}),
	name: "eve__task_wait"
};
function isTaskTool(e) {
	return e?.frameworkAction === `task-wait` || e?.frameworkAction === `task-cancel`;
}
function isWorkflowTool(e) {
	return e?.workflowId !== void 0 || isTaskTool(e);
}
function withTaskTools(e) {
	return new Map([
		...e,
		["eve__task_wait", taskWaitTool],
		["eve__task_cancel", taskCancelTool]
	]);
}
function commitCallEntry(e, t) {
	let n = entryPointOf(t.definition);
	switch (n) {
		case `execute`: return {
			entry: { entryPoint: n },
			input: t.input,
			session: e
		};
		case `task`: return commitTask(e, t, n, t.input);
		case `serve`: {
			let { input: r, taskId: i } = splitTaskIdInput(t.input);
			return i === void 0 ? commitTask(e, t, n, r) : {
				entry: {
					entryPoint: `receive`,
					taskId: i
				},
				input: r,
				session: e
			};
		}
	}
}
function commitTask(e, t, n, r) {
	let i = createTask(readTaskTable(e.state), {
		callId: t.callId,
		kind: isAgentTool(t.definition) ? `agent` : `tool`,
		name: t.toolName,
		resumable: n === `serve`,
		turnId: t.turnId
	});
	return {
		entry: {
			entryPoint: n,
			taskId: i.taskId
		},
		input: r,
		session: writeTaskTable(e, i.table)
	};
}
function workingTaskIds(e) {
	return workingTasks(readTaskTable(e.state)).map((e) => e.id);
}
async function appendTaskContext(e) {
	let t = [];
	let n = await deliverTaskResults(e);
	n.message !== void 0 && t.push(createFrameworkUserMessage(`task.result`, n.message));
	let r = resolveTasksNote({
		messages: [...e.messages, ...t],
		session: n.session
	});
	return r !== void 0 && t.push(createFrameworkUserMessage(`context.state`, r)), {
		messages: t,
		session: n.session
	};
}
async function deliverTaskResults(e) {
	let { table: t, taken: n } = takeTaskResults(readTaskTable(e.session.state));
	if (n.length === 0) return { session: e.session };
	let r = typeof e.tools == `function` ? await e.tools() : e.tools;
	let i = [];
	for (let t of n) for (let n of t.results) i.push(await toResultBlock(t, n, r.get(t.name), e.outputContext));
	return {
		message: renderTaskResults(i),
		session: writeTaskTable(e.session, t)
	};
}
async function toResultBlock(e, t, n, r) {
	let i = {
		taskId: e.id,
		tool: e.name
	};
	return t.status === `failed` ? {
		...i,
		body: t.error,
		status: `failed`
	} : {
		...i,
		body: await projectOutput(e, t, n, r),
		status: `completed`
	};
}
async function projectOutput({ id: e, name: t }, n, r, i) {
	if (r?.toModelOutput === void 0) return renderModelOutputText(n.output);
	let a = n.calls?.[0]?.callId ?? e;
	return await observeToolOutput(t, n.calls ?? [], async () => renderModelOutputText(await r.toModelOutput(snapshotValue(n.output), i(t, a))), () => renderModelOutputText(n.output));
}
function resolveTasksNote(e) {
	let t = readTaskTable(e.session.state);
	let n = workingTasks(t).map(toListedTask);
	let r = idleTasks(t).map(toListedTask);
	let i = e.messages.findLast(isTasksNote);
	if (i === void 0 && n.length === 0 && r.length === 0) return;
	let a = renderTasksNote({
		idle: r,
		working: n
	});
	return i?.content === a ? void 0 : a;
}
function toListedTask(e) {
	return {
		id: e.id,
		tool: e.name
	};
}
function isTasksNote(e) {
	return e.role === `user` && typeof e.content == `string` && e.content.startsWith("[Tasks]");
}
function answerFromText(e, t) {
	let { interactionId: n, request: r } = t;
	let i = e.trim();
	if (i.length === 0) return;
	let a = i.toLowerCase();
	if (r.options !== void 0 && r.options.length > 0) {
		let e = matchOption(a, r.options);
		if (e !== void 0) return {
			interactionId: n,
			optionId: e.id
		};
	}
	if (r.allowFreeform === !0 || r.options === void 0 || r.options.length === 0) return {
		interactionId: n,
		text: i
	};
}
function matchOption(e, t) {
	let n = t.find((t) => t.id.toLowerCase() === e);
	if (n !== void 0) return n;
	let r = t.find((t) => t.label.toLowerCase() === e);
	if (r !== void 0) return r;
	let i = Number(e);
	if (Number.isInteger(i) && i > 0 && i <= t.length) return t[i - 1];
}
const EVENT_CHANNEL_KINDS = /* @__PURE__ */ new Set([`channel-subscriptions`, `mcp-events`]);
function isEventChannelKind(e) {
	return EVENT_CHANNEL_KINDS.has(e);
}
function isSteeringDelivery(e, t, n) {
	if (e.deliveryMetadata?.some(({ channelKind: e }) => isEventChannelKind(e))) return !1;
	let r = n?.paused === !0 || n?.heldOnPerson === !0;
	let i = e.principalPolicy === `retain` && e.auth != null && principalOf$1(e.auth) !== "anonymous";
	return (n?.heldOnPerson === !0 || (e.turnPolicy ?? `steer`) === `steer`) && (e.caller === void 0 || e.caller.callId === t.callerCallId) && (e.auth === void 0 || principalOf$1(e.auth) === t.principal || !r && i);
}
function classifyRepeatedStaleAnswers(e) {
	let t = !e.hasMessage && e.staleAnswers.every((e) => e.previouslyAnswered);
	if (!e.awaitingPerson || !t) return { action: `convert_to_message` };
	let n = new Set(e.currentDeliveryIds);
	let r = new Set(e.staleAnswers.map((e) => e.deliveryId));
	return {
		action: `ignore`,
		ignoredDeliveryIds: (e.deliveries ?? []).filter((e) => r.has(e.deliveryId) && !n.has(e.deliveryId) && !e.hasParts && !e.hasHistory).map(({ deliveryId: e }) => e)
	};
}
function taskIdForCall(e, t) {
	let n = e.calls[t];
	return n?.taskId === void 0 ? Object.values(e.tasks).find((e) => e.startedBy.callId === t)?.taskId : n.taskId;
}
function childOwnsCall(e, t, n) {
	if (`callId` in t.owner && t.owner.callId === n || t.deliveries?.some((e) => e.callId === n) === !0) return !0;
	let r = taskIdForCall(e, n);
	return `taskId` in t.owner && (r === t.owner.taskId || e.tasks[t.owner.taskId]?.startedBy.callId === n) ? !0 : r === void 0 ? !1 : `callId` in t.owner && taskIdForCall(e, t.owner.callId) === r || t.deliveries?.some((t) => taskIdForCall(e, t.callId) === r) === !0;
}
function resolveRelaySubjectCallId(e, t) {
	let { callId: n, childSessionId: r } = t;
	let i = e.calls[n];
	let isRunningTask = (t) => t !== void 0 && e.tasks[t]?.status === `running`;
	if (i !== void 0 && i.status !== `settled`) return n;
	let a = e.children[r];
	if (a?.deliveries !== void 0 && childOwnsCall(e, a, n)) for (let t = a.deliveries.length - 1; t >= 0; --t) {
		let n = a.deliveries[t].callId;
		let r = e.calls[n];
		if (r !== void 0 && (r.status !== `settled` || isRunningTask(r.taskId))) return n;
	}
	let o = taskIdForCall(e, n);
	if (o !== void 0 && isRunningTask(o)) {
		let t;
		let r = i?.introducedAt ?? -1;
		for (let n of Object.values(e.calls)) n.taskId === o && n.introducedAt > r && (r = n.introducedAt, t = n.callId);
		return t === void 0 ? n : t;
	}
}
function matchesRelayedMirror(e, t, n) {
	if (t.origin === void 0 || !(`callId` in t.subject)) return !1;
	let r = t.subject.callId;
	if (r === n.callId) return !0;
	if (t.origin.sessionId !== n.childSessionId) return !1;
	let i = e.children[n.childSessionId];
	if (i !== void 0 && childOwnsCall(e, i, n.callId) && childOwnsCall(e, i, r)) return !0;
	let a = taskIdForCall(e, n.callId);
	let o = taskIdForCall(e, r);
	return a !== void 0 && a === o;
}
function isSessionLimitContinuationRequestId(e) {
	return /:limit:(?:usage|input|output):\d+$/u.test(e) || /:limit:token-cost:\d+(?:\.\d+)?(?:e[+-]?\d+)?$/iu.test(e);
}
function isStaleRelayedOrBudgetAnswer(e, t) {
	if (e.session.status === `new`) return !1;
	let n = e.interactions[t];
	return n === void 0 ? isSessionLimitContinuationRequestId(t) : n.status === `settled` && n.request.kind === `budget`;
}
function staleRelayedAnswerReason(e, t) {
	if (e.length === 1) {
		let n = e[0];
		return t.interactions[n]?.status === `settled` ? `Interaction "${n}" is already settled.` : `Interaction "${n}" is no longer open.`;
	}
	return `The answered interactions are no longer open.`;
}
function hasDeliverableParentContent(e) {
	return e === void 0 ? !1 : e.message !== void 0 || (e.answers?.length ?? 0) > 0 || (e.history?.length ?? 0) > 0;
}
function createSessionLimitContinuationRequest(e) {
	let { sessionId: t, turnSequence: n, windowIndex: r } = e;
	return {
		interactionId: `${t}:${n}:limit:usage:${r}`,
		request: {
			allowFreeform: !1,
			display: `confirmation`,
			kind: `budget`,
			options: [{
				description: `Start a new usage window`,
				id: "approve",
				label: `Approve`,
				style: `primary`
			}, {
				description: `Stop now`,
				id: "deny",
				label: `Stop`,
				style: `danger`
			}],
			prompt: `This session has hit its usage limit. This is a guardrail against defective long-running sessions. If session activity looks fine, just approve to keep going.`
		}
	};
}
function toJsonUsage(e) {
	let { costUsd: t, ...n } = e;
	return t === void 0 ? n : {
		...n,
		costUsd: t
	};
}
function limitDecision(e) {
	if (e.optionId === "approve") return { granted: !0 };
	if (e.optionId === "deny") return { granted: !1 };
}
function dropStaleSessionLimitContinuationResponses(e) {
	if (e.stepInput === void 0) return;
	let t = e.stepInput.answers ?? [];
	let n = t.filter(({ interactionId: t }) => e.pendingRequestIds.has(t) || !isSessionLimitContinuationRequestId(t));
	if (n.length === t.length) return e.stepInput;
	let { answers: r, ...i } = e.stepInput;
	return n.length === 0 ? i : {
		...i,
		answers: n
	};
}
function convertStaleResponsesToUserMessage(e) {
	if (e.stepInput === void 0) return { kind: `unchanged` };
	let t = e.stepInput.answers ?? [];
	let n = t.filter(({ interactionId: t }) => e.pendingRequestIds.has(t));
	if (n.length === t.length) return {
		kind: `unchanged`,
		stepInput: e.stepInput
	};
	let r = t.filter(({ interactionId: t }) => !e.pendingRequestIds.has(t) && e.view.interactions[t]?.request.kind !== `budget`);
	let { answers: i, ...a } = e.stepInput;
	let o = n.length === 0 ? a : {
		...a,
		answers: n
	};
	if (r.length === 0) return {
		kind: `unchanged`,
		stepInput: o
	};
	let s = classifyRepeatedStaleAnswers({
		awaitingPerson: e.awaitingPerson ?? e.pendingRequestIds.size > 0,
		currentDeliveryIds: n.map(({ deliveryId: e }) => e),
		deliveries: o.deliveries?.map((e) => ({
			deliveryId: e.deliveryId,
			hasHistory: (e.history?.length ?? 0) > 0,
			hasParts: e.parts.length > 0
		})),
		hasMessage: e.stepInput.message !== void 0,
		staleAnswers: r.map(({ deliveryId: t, interactionId: n }) => {
			let r = e.view.interactions[n];
			return {
				deliveryId: t,
				previouslyAnswered: r?.status === `settled` && (r.outcome === `accepted` || r.outcome === `declined`)
			};
		})
	});
	if (s.action === `ignore`) {
		let { ignoredDeliveryIds: e } = s;
		if (e.length === 0 || o.deliveries === void 0) return {
			kind: `unchanged`,
			stepInput: o
		};
		let t = new Set(e);
		let r = o.deliveries.filter(({ deliveryId: e }) => !t.has(e));
		if (n.length === 0 && r.length === 0 && o.runtimeActionResults === void 0 && o.delegatedUsage === void 0 && o.context === void 0 && o.history === void 0 && o.outputSchema === void 0 && readClientContext(o) === void 0) return {
			ignoredDeliveryIds: e,
			kind: `unchanged`,
			stepInput: void 0
		};
		let { deliveries: i, ...a } = o;
		return {
			ignoredDeliveryIds: e,
			kind: `unchanged`,
			stepInput: r.length === 0 ? a : {
				...a,
				deliveries: r
			}
		};
	}
	let { view: c } = e;
	let l = appendOptionalUserContent(e.stepInput.message, formatModelMessage(r, c));
	return {
		displayMessage: appendOptionalUserContent(e.stepInput.message, formatDisplayMessage(r, c)),
		kind: `converted`,
		stepInput: {
			...o,
			message: l
		}
	};
}
function formatModelMessage(e, t) {
	let n = e.map((e) => {
		let n = t.interactions[e.interactionId];
		let r = n?.request;
		let i = r?.options?.find((t) => t.id === e.optionId);
		return {
			requestId: e.interactionId,
			response: {
				optionId: e.optionId,
				selectedOption: i === void 0 ? void 0 : {
					id: i.id,
					label: i.label,
					description: i.description
				},
				text: e.text
			},
			...r?.kind === `approval` && {
				prompt: r.prompt,
				requestType: `approval`,
				toolName: askedCall(t, n)?.name
			}
		};
	});
	return [
		`The user submitted the following response to an earlier interactive prompt.`,
		`Treat it as new input at the current point in the conversation and decide whether it is still relevant. This does not authorize an earlier action; request approval again if that action is still needed.`,
		JSON.stringify(n, null, 2)
	].join(`
`);
}
function formatDisplayMessage(e, t) {
	return e.map((e) => e.text !== void 0 && e.text.length > 0 ? e.text : t.interactions[e.interactionId]?.request.options?.find((t) => t.id === e.optionId)?.label ?? e.optionId ?? `Response to an earlier interactive prompt`).join(`
`);
}
function appendOptionalUserContent(e, t) {
	let n = normalizeMessage(e);
	return n === void 0 ? t : appendMessage({
		appended: t,
		existing: n
	});
}
function deliver(e, t, n) {
	let r = n.takeQueued ? e.turn.queued : void 0;
	let i = openRequests(e.projection.view).find((e) => e.request.kind === `budget`);
	let a = r !== void 0 && i !== void 0 && n.typedAnswers !== !1 ? resolveTextInput(e.projection.view, t) : t;
	let o = r === void 0 ? a : a === void 0 ? r : coalesceTurnInputs(r, a);
	let s = e.projection.view;
	let c = /* @__PURE__ */ new Set([...ownOpenRequestIds(e), ...e.turn.suspended.flatMap((e) => e.requests.filter((e) => s.interactions[e.interactionId] === void 0).map((e) => e.interactionId))]);
	let l = convertStaleResponsesToUserMessage({
		awaitingPerson: c.size > 0 || e.signIns.length > 0,
		pendingRequestIds: c,
		view: s,
		stepInput: dropStaleSessionLimitContinuationResponses({
			pendingRequestIds: c,
			stepInput: o
		})
	});
	return l.kind === `converted` ? {
		displayMessage: l.displayMessage,
		input: l.stepInput,
		takeQueued: n.takeQueued
	} : {
		...l.ignoredDeliveryIds !== void 0 && { ignoredDeliveryIds: l.ignoredDeliveryIds },
		input: l.stepInput,
		takeQueued: n.takeQueued
	};
}
function resolveTextInput(e, t) {
	let n = readAnswerText(t);
	if (t === void 0 || n === void 0) return t;
	let r = new Set(openRequests(e).map((e) => e.interactionId));
	if (t.answers?.some((e) => r.has(e.interactionId))) return t;
	let i = promptQueueHead(e);
	let a = i === void 0 ? void 0 : answerFromText(n, i);
	let o = typedAnswers(t, a === void 0 ? [] : [a]);
	return o === void 0 ? t : compactInput(consumeTypedMessage(t, o));
}
function resolveTypedApproval(e, t) {
	let n = readAnswerText(t);
	if (t === void 0 || n === void 0) return t;
	let r = new Set((t.answers ?? []).map(({ interactionId: e }) => e));
	let i = promptQueueHead(e.projection.view, (e) => r.has(e));
	let a = e.turn.suspended.some((e) => e.requests.some((e) => e.interactionId === i?.interactionId));
	if (i === void 0 || !a || i.request.kind !== `approval`) return t;
	let o = answerFromText(n, i);
	let s = typedAnswers(t, o === void 0 ? [] : [o]);
	return s === void 0 ? t : consumeTypedMessage(t, s);
}
function consumeTypedMessage(e, t) {
	return {
		...e,
		answers: [...e.answers ?? [], ...t],
		context: void 0,
		deliveries: withoutHistory(e.deliveries),
		history: void 0,
		message: void 0,
		messageConsumed: !0
	};
}
function withoutHistory(e) {
	return e?.map(({ history: e, ...t }) => t);
}
function typedAnswers(e, t) {
	let n = e.deliveries?.at(-1)?.deliveryId;
	if (n !== void 0 && t.length !== 0) return t.map((e, t) => ({
		...e,
		deliveryId: n,
		responseId: typedResponseId(n, t)
	}));
}
function typedResponseId(e, t) {
	return `response_${e}_typed_${String(t)}`;
}
function withoutSettledInput(e, t, n, r) {
	if (n === void 0) return;
	let i = n.answers?.filter((e) => !t.has(e.interactionId));
	let a = r?.since ?? 0;
	let settledTyped = (n, r) => {
		let i = e.responses[typedResponseId(n, 0)];
		return i !== void 0 && i.introducedAt >= a && t.has(i.interactionId) && (!r || e.interactions[i.interactionId]?.request.kind === `approval`);
	};
	return n.deliveries?.some((e) => settledTyped(e.deliveryId, !1)) === !0 || r?.coalescedDeliveryId !== void 0 && settledTyped(r.coalescedDeliveryId, !0) ? {
		...n,
		answers: i,
		context: void 0,
		deliveries: withoutHistory(n.deliveries),
		history: void 0,
		message: void 0
	} : i?.length === n.answers?.length ? n : {
		...n,
		answers: i
	};
}
function isEmptyInput(e) {
	return Object.keys(compactInput(e)).length === 0;
}
function withoutResponses(e) {
	if (e === void 0) return;
	let { answers: t, messageConsumed: n, ...r } = e;
	return r;
}
function turnInputOnly(e) {
	if (e === void 0) return;
	let t = {};
	(e.context?.length ?? 0) > 0 && (t.context = e.context), (e.history?.length ?? 0) > 0 && (t.history = e.history), e.message !== void 0 && e.messageConsumed !== !0 && (t.message = e.message);
	let n = attachClientContext(t, readClientContext(e));
	return isEmptyInput(n) ? void 0 : n;
}
function withoutTurnInput(e) {
	let t = {};
	return (e?.answers?.length ?? 0) > 0 && (t.answers = e.answers), (e?.deliveries?.length ?? 0) > 0 && (t.deliveries = e.deliveries), e?.outputSchema !== void 0 && (t.outputSchema = e.outputSchema), t;
}
function compactInput(e) {
	if (e === void 0) return {};
	let t = {};
	return (e.deliveries?.length ?? 0) > 0 && (t.deliveries = e.deliveries), (e.context?.length ?? 0) > 0 && (t.context = e.context), (e.history?.length ?? 0) > 0 && (t.history = e.history), (e.answers?.length ?? 0) > 0 && (t.answers = e.answers), e.message !== void 0 && (t.message = e.message), e.messageConsumed === !0 && (t.messageConsumed = !0), e.outputSchema !== void 0 && (t.outputSchema = e.outputSchema), attachClientContext(t, readClientContext(e));
}
function callOutcomeOf(e) {
	if (e.isError === !0) {
		let t = readOutputError(e.output) ?? {
			code: `ACTION_RESULT_FAILED`,
			message: formatOutput(e.output)
		};
		return {
			error: `errorName` in e && e.errorName !== void 0 ? {
				...t,
				name: e.errorName
			} : t,
			outcome: `failed`
		};
	}
	return { outcome: `completed` };
}
function readOutputError(e) {
	let t = parseRecord(e);
	if (t === void 0) return;
	let n = typeof t.code == `string` && t.code.length > 0 ? t.code : void 0;
	let r = typeof t.message == `string` && t.message.length > 0 ? t.message : void 0;
	return n === void 0 || r === void 0 ? void 0 : {
		code: n,
		message: r
	};
}
function parseRecord(e) {
	if (typeof e == `object` && e) return e;
	if (typeof e != `string`) return;
	let t = e.trim();
	if (t.length !== 0) try {
		let e = JSON.parse(t);
		return typeof e == `object` && e ? e : void 0;
	} catch {
		return;
	}
}
function formatOutput(e) {
	if (typeof e == `string`) return e;
	let t = JSON.stringify(e);
	return typeof t == `string` && t.length > 0 ? t : `Action failed.`;
}
function capabilityOf(e, t, n) {
	let r = e.kind === `load-skill` ? {
		kind: `skill`,
		name: e.name
	} : e.kind === `subagent-call` ? {
		kind: `agent`,
		name: e.name
	} : e.kind === `remote-agent-call` ? {
		kind: `agent`,
		name: e.name,
		remote: !0
	} : {
		kind: toolKind(e.toolName),
		name: e.toolName
	};
	return n === !0 ? {
		...r,
		hidden: !0
	} : t === void 0 ? r : {
		...r,
		label: t
	};
}
function announcedKind(e, t) {
	if (e === "eve:load-skill") return `skill`;
	let n = t?.behavior?.handling;
	return n?.kind === `dispatch` && n.target.kind !== `workflow-tool-call` ? `agent` : toolKind(e);
}
function toolKind(e) {
	return isTaskControlTool(e) ? `control` : `tool`;
}
function callRequested(e) {
	let { action: t, inputError: n } = e;
	return fact(`call.requested`, {
		callId: t.callId,
		capability: capabilityOf(t, e.label, e.hidden),
		input: n === void 0 ? toJsonValue$1(t.input) : void 0,
		inputError: n,
		owner: e.owner
	});
}
function callStarted(e, t = {}) {
	return fact(`call.started`, {
		callId: e,
		clearedBy: t.clearedBy
	});
}
function callSettledFrom(e, t = {}) {
	let { error: n, outcome: r } = callOutcomeOf(e);
	let i = t.rejected === !0;
	return fact(`call.settled`, {
		callId: e.callId,
		cause: t.cause ?? (i ? { policy: `approval` } : void 0),
		error: n,
		outcome: i ? `rejected` : r,
		output: e.output === void 0 ? void 0 : toJsonValue$1(e.output),
		label: t.label
	});
}
function callProgress(e, t, n) {
	return {
		data: defined({
			callId: e,
			output: toJsonValue$1(t),
			label: n
		}),
		type: `call.progress`
	};
}
function toJsonValue$1(e) {
	if (e === void 0) return null;
	if (e === null || typeof e == `string` || typeof e == `boolean`) return e;
	if (typeof e == `number`) return Number.isFinite(e) ? e : String(e);
	if (typeof e == `bigint` || typeof e == `symbol` || typeof e == `function`) return String(e);
	try {
		return JSON.parse(JSON.stringify(e));
	} catch {
		return String(e);
	}
}
function suspend(e, t) {
	return {
		...e,
		suspended: [...e.suspended, t]
	};
}
function stepCallIds(e) {
	let t = /* @__PURE__ */ new Set();
	for (let n of e.messages) if (n.role === `assistant` && typeof n.content != `string`) for (let e of n.content) e.type === `tool-call` && e.providerExecuted !== !0 && t.add(e.toolCallId);
	return t;
}
function isComplete(e) {
	let t = answeredCallIds(e.messages);
	return [...stepCallIds(e)].every((e) => t.has(e));
}
function withResult(e, t) {
	let n = [...e];
	let r = findCall(n, t.toolCallId);
	if (r === void 0) return n.push({
		content: [t],
		role: `tool`
	}), n;
	let i = {
		...t,
		toolName: r.call.toolName
	};
	let a = r.index + 1;
	for (; n[a]?.role === `assistant`;) a += 1;
	let o = n[a];
	return o?.role === `tool` ? n[a] = {
		...o,
		content: [...o.content, i]
	} : n.splice(a, 0, {
		content: [i],
		role: `tool`
	}), n;
}
function withoutResults(e, t) {
	return e.flatMap((e) => {
		if (e.role !== `tool`) return [e];
		let n = e.content.filter((e) => e.type !== `tool-result` || !t.has(e.toolCallId));
		return n.length === 0 ? [] : [{
			...e,
			content: n
		}];
	});
}
function findCall(e, t) {
	for (let [n, r] of e.entries()) {
		if (r.role !== `assistant` || typeof r.content == `string`) continue;
		let e = r.content.find((e) => e.type === `tool-call` && e.toolCallId === t);
		if (e !== void 0) return {
			call: e,
			index: n
		};
	}
}
function toJsonValue(e) {
	return isAuthorizationSignal(e) ? parseJsonValue(authorizationPendingAsJsonObject({ connections: e.challenges.map((e) => e.name) })) : isAuthorizationPendingModelOutput(e) ? parseJsonValue(authorizationPendingAsJsonObject(e)) : parseJsonValue(e === void 0 ? null : e);
}
function createRuntimeToolResultFromValue(e) {
	let t = e.isError === !0 && e.output instanceof Error ? e.output : void 0;
	let n = {
		callId: e.callId,
		kind: `tool-result`,
		output: toolResultOutputToJsonValue({
			output: {
				type: e.isError === !0 ? `error-json` : `json`,
				value: t === void 0 ? e.output : t.message
			},
			toolCallId: e.callId,
			toolName: e.toolName
		}),
		toolName: e.toolName
	};
	return e.isError === !0 ? t === void 0 ? {
		...n,
		isError: !0
	} : {
		...n,
		errorName: t.name,
		isError: !0
	} : n;
}
function createRuntimeToolResultFromStepResult(e) {
	return createRuntimeToolResultFromValue({
		callId: e.toolCallId,
		output: e.output,
		toolName: e.toolName
	});
}
function createRuntimeToolResultFromToolError(e) {
	return createRuntimeToolResultFromValue({
		callId: e.toolCallId,
		isError: !0,
		output: toError(e.error),
		toolName: e.toolName
	});
}
function createToolResultMessagePartFromToolError(e) {
	return {
		type: `tool-result`,
		toolCallId: e.toolCallId,
		toolName: e.toolName,
		output: {
			type: `error-text`,
			value: toError(e.error).message
		}
	};
}
function createRuntimeToolResultFromMessagePart(e, t) {
	return createRuntimeToolResultFromValue({
		callId: e.toolCallId,
		output: toolResultOutputToJsonValue({
			output: e.output,
			toolCallId: e.toolCallId,
			toolName: t
		}),
		toolName: t,
		isError: isToolResultError(e.output)
	});
}
function toolResultOutputToJsonValue(e) {
	return withToolOutputSerializationError({
		boundary: `action.result`,
		toolCallId: e.toolCallId,
		toolName: e.toolName
	}, () => {
		switch (e.output.type) {
			case `text`:
			case `error-text`: return e.output.value;
			case `json`:
			case `error-json`: return toJsonValue(e.output.value);
			case `execution-denied`: return {
				code: `TOOL_EXECUTION_DENIED`,
				message: e.output.reason ?? `Tool execution was denied.`
			};
			case `content`: return toJsonValue(e.output.value);
		}
	});
}
function isToolResultError(e) {
	return e.type === `error-json` || e.type === `error-text` || e.type === `execution-denied`;
}
function resolveApprovalOutcome(e) {
	if (e === void 0) return {
		approved: !1,
		reason: `Ignored because the user continued without responding.`,
		status: `ignored`
	};
	if (e.optionId === `approve`) return {
		approved: !0,
		reason: void 0,
		status: `approved`
	};
	if (e.optionId === `cancel` || e.optionId === `deny`) {
		let t = e.text?.trim();
		return {
			approved: !1,
			reason: t ? `Tool execution was denied. The person who denied it wrote: ${JSON.stringify(t)}` : "Tool execution was denied.",
			status: `denied`
		};
	}
	return {
		approved: !1,
		reason: `Invalid approval response.`,
		status: `invalid`
	};
}
function unavailableToolMessage(e, t) {
	return `The tool "${e}" is no longer available, so the call didn't run. If the task still needs it, ${t ? `find an available tool with eve__search and make a new call` : `make a new call with an available tool`}.`;
}
function changedSinceOffered(e, t) {
	return t !== void 0 && e.version !== t.version;
}
function changedToolMessage(e) {
	return `The tool "${e}" changed since it was offered, so the call didn't run. If the task still needs it, request it again.`;
}
function failedCall(e) {
	let { callId: t, message: n, toolName: r } = e;
	return {
		part: {
			output: {
				type: `error-text`,
				value: n instanceof Error ? n.message : n
			},
			toolCallId: t,
			toolName: r,
			type: `tool-result`
		},
		result: createRuntimeToolResultFromValue({
			callId: t,
			isError: !0,
			output: n,
			toolName: r
		})
	};
}
function interruptedCallResult(e, t) {
	switch (e?.outcome) {
		case `completed`: return `This call completed, but its result was lost when the step running it was interrupted.`;
		case `failed`: return `This call failed before the step running it was interrupted.`;
		case `rejected`: return `This call was rejected.`;
		default: return e?.started === !0 ? `The step running this call was interrupted. The call may or may not have taken effect.` : t?.approved === !0 ? `This call was approved, but the step was interrupted before it started.` : `This call did not run.`;
	}
}
function interruptedAttemptNote(e) {
	let t = [...e.values()].filter((e) => e.started && e.name !== ``);
	if (t.length === 0) return;
	let n = t.slice(0, 20).map((e) => {
		let t = e.input === void 0 ? `` : ` ${truncateNotedInput(JSON.stringify(e.input))}`;
		return `- ${e.name}${t}: ${interruptedCallResult(e)}`;
	});
	return t.length > 20 && n.push(`- ${t.length - 20} more calls.`), createFrameworkUserMessage(`execution.retry`, [
		`An infrastructure failure interrupted your previous attempt at this step before its results were saved. It made these tool calls:`,
		...n,
		`Before repeating a call that changes anything outside this conversation, check whether it already took effect.`
	].join(`
`));
}
function truncateNotedInput(e) {
	return e.length <= 500 ? e : `${e.slice(0, 500)}… (truncated)`;
}
function programAsContinuation(e) {
	return {
		callId: e.callId,
		kind: "code-mode",
		onSteer: `cancel`,
		state: e,
		version: 1
	};
}
function programCallId(e, t) {
	return `${e}/${String(t)}`;
}
function isProgramCall(e, t) {
	return t.startsWith(`${e}/`);
}
function newProgram(e, t, n, r, i) {
	let a = n?.js;
	return {
		agentCalls: 0,
		callId: e,
		code: typeof a == `string` ? a : ``,
		counts: {},
		event: r,
		maxSubagents: i,
		pending: [],
		resolutions: [],
		security: {
			maxAgeMs: 31536e6,
			signingKey: randomBytes(32).toString(`base64url`)
		},
		toolName: t,
		unfinished: []
	};
}
function programsOf(e) {
	return (e.continuations ?? []).flatMap((e) => e.kind === `code-mode` ? [e.state] : []);
}
function programOf(e, t) {
	return programsOf(e).find((e) => e.callId === t);
}
function withProgram(e, t) {
	let n = (e.continuations ?? []).filter(({ callId: e }) => e !== t.callId);
	return {
		...e,
		continuations: [...n, programAsContinuation(t)]
	};
}
function withoutPrograms(e, t) {
	let n = e.continuations ?? [];
	if (t.size === 0 || n.every(({ callId: e }) => !t.has(e))) return e;
	let r = n.filter(({ callId: e }) => !t.has(e));
	let { continuations: i, ...a } = e;
	return {
		...a,
		...r.length > 0 && { continuations: r },
		suspended: e.suspended.filter((e) => e.program === void 0 || !t.has(e.program.callId))
	};
}
function programBatch(e, t) {
	return e.suspended.find((e) => e.program?.callId === t.callId);
}
function runnableProgram(e, t) {
	if (t !== void 0) return programsOf(e).find((n) => n.event.turnId === t && programBatch(e, n) === void 0);
}
function batchCall(e, t, n) {
	return {
		input: n,
		toolCallId: e,
		toolName: t,
		type: `tool-call`
	};
}
function batchMessages(e) {
	return [{
		content: [...e],
		role: `assistant`
	}];
}
function programResultOf(e) {
	switch (e.type) {
		case `text`: return {
			output: e.value,
			status: `completed`
		};
		case `json`: return {
			output: e.value,
			status: `completed`
		};
		case `error-text`: return {
			error: e.value,
			status: `failed`
		};
		case `error-json`: return {
			error: errorText(e.value),
			status: `failed`
		};
		case `execution-denied`: return {
			error: e.reason ?? "Tool execution was denied.",
			outcome: `rejected`,
			status: `failed`
		};
		default: return {
			output: toJsonValue$1(e.value),
			status: `completed`
		};
	}
}
function errorText(e) {
	if (typeof e == `string`) return e;
	if (typeof e == `object` && e && `message` in e) {
		let { message: t } = e;
		if (typeof t == `string`) return t;
	}
	return JSON.stringify(e);
}
function withSettledCall(e, t, n) {
	let r = n.status === `completed` ? `completed` : n.outcome ?? `failed`;
	let i = {
		...e.counts,
		[r]: (e.counts[r] ?? 0) + 1
	};
	if (r === `completed` || e.unfinished.length >= 20) return {
		...e,
		counts: i
	};
	let a = {
		input: truncateNotedInput(JSON.stringify(t.input ?? {})),
		outcome: r,
		tool: t.toolName
	};
	return {
		...e,
		counts: i,
		unfinished: [...e.unfinished, a]
	};
}
function resumePrograms(e, t, n = notRun) {
	let r = e;
	for (let e of t) {
		let t = e.program === void 0 ? void 0 : programOf(r, e.program.callId);
		if (t === void 0) continue;
		let i = /* @__PURE__ */ new Map();
		for (let t of e.messages) if (t.role === `tool`) for (let e of t.content) e.type === `tool-result` && i.set(e.toolCallId, programResultOf(e.output));
		let a = {
			...t,
			pending: []
		};
		let o = [...t.resolutions];
		for (let r of batchCalls(e)) {
			let e = i.get(r.toolCallId) ?? n(r.toolCallId);
			a = withSettledCall(a, r, e);
			let s = t.pending.find(({ callId: e }) => e === r.toolCallId);
			s !== void 0 && o.push({
				interruptionId: s.interruptionId,
				result: e
			});
		}
		r = withProgram(r, {
			...a,
			resolutions: o
		});
	}
	return r;
}
function batchCalls(e) {
	return e.messages.flatMap((e) => e.role !== `assistant` || typeof e.content == `string` ? [] : e.content.filter((e) => e.type === `tool-call`));
}
function notRun() {
	return {
		error: `This call did not run.`,
		outcome: `interrupted`,
		status: `failed`
	};
}
const unchanged = (e, t) => transition({
	events: t,
	turn: e.turn
});
function followedTurn(e) {
	let t = e.view.selection;
	return t === null ? null : t?.turnId ?? e.view.session.latestTurnId ?? null;
}
function waitingDeliveries(e, t) {
	return t.filter(({ deliveryId: t }) => e.view?.deliveries[t]?.status === `admitted`);
}
function consumed(e, t) {
	return fact(`delivery.consumed`, {
		deliveryId: e.deliveryId,
		history: (e.history?.length ?? 0) > 0 ? e.history : void 0,
		parts: e.parts,
		turnId: t
	});
}
function receive(e, t) {
	let { projection: n } = e;
	let r = turnPosition(n);
	let i = activeTurnId(r);
	let a = waitingDeliveries(n, t.deliveries ?? []);
	let o = a[0];
	let s = o === void 0 ? t.cause ?? { policy: `system` } : { deliveryId: o.deliveryId };
	let { parent: c, predecessor: l, runtime: u, trace: d } = t;
	let f = [];
	return r.sessionStarted || f.push(fact(`session.started`, {
		parent: c,
		predecessor: l,
		runtime: u,
		trace: d
	})), r.turnId === `` && f.push(fact(`turn.started`, {
		cause: s,
		follows: followedTurn(n),
		trace: d,
		turnId: i
	})), f.push(...a.map((e) => consumed(e, i))), unchanged(e, f);
}
function join(e, t) {
	let { projection: n } = e;
	let r = waitingDeliveries(n, t.deliveries);
	let i = activeTurnIdOf(n);
	return unchanged(e, i === void 0 ? r.map(({ deliveryId: e }) => deliveryApplied(e)) : r.map((e) => consumed(e, i)));
}
function clearQueuedClientContext(e) {
	return transition({
		events: [],
		turn: withoutQueuedClientContext(e.turn)
	});
}
function withoutQueuedClientContext(e) {
	if (e.queued === void 0) return e;
	let t = omitClientContext(e.queued);
	if (t === e.queued) return e;
	let { queued: n, ...r } = e;
	return t.message !== void 0 || t.outputSchema !== void 0 || (t.answers?.length ?? 0) > 0 || (t.context?.length ?? 0) > 0 || (t.history?.length ?? 0) > 0 || (t.deliveries?.length ?? 0) > 0 || (t.runtimeActionResults?.length ?? 0) > 0 ? {
		...r,
		queued: t
	} : r;
}
function complete(e) {
	let { missingFinalOutputRetries: t, ...n } = withoutQueuedClientContext(e.turn);
	return transition({
		events: turnSettled(e.projection, { outcome: `completed` }),
		turn: n
	});
}
function recordMissingFinalOutputRetry(e, t) {
	let n = e.turn.missingFinalOutputRetries;
	let r = n?.turnId === t ? n.count + 1 : 1;
	return transition({
		events: [],
		turn: {
			...e.turn,
			missingFinalOutputRetries: {
				count: r,
				turnId: t
			}
		}
	});
}
function clearedByAttempt(e) {
	return transition({
		events: [],
		history: { rewrite: [] },
		signIns: [],
		turn: {
			remembered: e.turn.remembered,
			suspended: []
		}
	});
}
function fail(e, t) {
	let n = new Set(programsOf(e.turn).map(({ callId: e }) => e));
	let r = e.turn.suspended.filter((e) => (e.approved?.length ?? 0) > 0 || e.program !== void 0 || [...stepCallIds(e)].some((e) => n.has(e)));
	let i = errorInfoOf(t);
	let a = activeTurnIdOf(e.projection);
	let o = a === void 0 ? void 0 : openRunOf(e.projection, a);
	let s = [...o === void 0 ? [] : runSettledFacts({
		runId: o,
		outcome: `failed`,
		error: i,
		usage: t.usage
	}), ...t.terminal === void 0 ? turnSettled(e.projection, {
		error: i,
		outcome: `failed`
	}) : sessionEndedFacts(e.projection, {
		cause: a === void 0 ? void 0 : { turnId: a },
		error: i,
		outcome: `failed`
	})];
	return transition({
		...commitSteps(withoutQueuedClientContext(e.turn), r, () => "The turn was cancelled before this call finished."),
		events: s
	});
}
function settle(e, t) {
	let n = [];
	let r = [...e.turn.suspended];
	for (let { part: i, result: a, usage: o } of t.results) {
		let t = r.findIndex((e) => stepCallIds(e).has(i.toolCallId));
		let s = r[t];
		if (s === void 0) continue;
		r[t] = withoutApproved({
			...s,
			messages: withResult(s.messages, i)
		}, /* @__PURE__ */ new Set([i.toolCallId]));
		let c = a === void 0 ? void 0 : e.projection.view.calls[a.callId];
		a !== void 0 && c !== void 0 && c.taskId === void 0 && c.status !== `settled` && (n.push(callSettledFrom(a)), o !== void 0 && n.push(delegatedUsageFact(a.callId, o)));
	}
	let i = r.filter(isComplete);
	return transition({
		...commitSteps({
			...e.turn,
			suspended: r
		}, i),
		events: n
	});
}
function discardAttempt(e, t) {
	let n = e.projection.view;
	let r = {
		family: `run`,
		id: t.runId
	};
	let i = t.ending === `steered` ? closeUnder(n, r, `steered`) : [];
	if (!isOpen(n, r)) return unchanged(e, i);
	let a = t.ending === `retried` ? {
		outcome: `abandoned`,
		runId: t.runId,
		usage: t.usage
	} : {
		finishReason: `other`,
		outcome: `completed`,
		runId: t.runId,
		usage: t.usage
	};
	return unchanged(e, [...i, ...runSettledFacts(a)]);
}
function saveContinuations(e, t) {
	let n = new Set(t.map((e) => e.callId));
	let r = (e.turn.continuations ?? []).filter(({ callId: e }) => !n.has(e));
	return transition({
		events: [],
		turn: {
			...e.turn,
			continuations: [...r, ...t],
			suspended: e.turn.suspended.map((e) => stripApprovedCalls(e, n))
		}
	});
}
function endContinuation(e, t) {
	let n = (e.turn.continuations ?? []).filter((e) => e.callId !== t);
	let { continuations: r, ...i } = e.turn;
	return transition({
		events: [],
		turn: {
			...i,
			...n.length > 0 && { continuations: n },
			suspended: e.turn.suspended.filter((e) => e.program?.callId !== t)
		}
	});
}
function stripApprovedCalls(e, t) {
	if (e.approved === void 0 || e.approved.length === 0) return e;
	let n = e.approved.filter((e) => !t.has(e.call.callId));
	if (n.length === e.approved.length) return e;
	let { approved: r, ...i } = e;
	return n.length === 0 ? i : {
		...i,
		approved: n
	};
}
function suspendStep(e, t) {
	return transition({
		events: [],
		turn: suspend(e.turn, {
			...t,
			requests: []
		})
	});
}
function withoutApproved(e, t) {
	if (e.approved === void 0) return e;
	let n = e.approved.filter((e) => !t.has(e.call.callId));
	if (n.length === e.approved.length) return e;
	let { approved: r, ...i } = e;
	return n.length === 0 ? i : {
		...i,
		approved: n
	};
}
function runnableCalls(e, t) {
	let n = new Set(e.signIns.map(signInAttemptKey));
	return (t.approved ?? []).filter((e) => (e.signIns ?? []).every((e) => !n.has(signInAttemptKey(e))));
}
function startDispatchedCalls(e, t) {
	let n = new Set(Object.keys(e.projection.view.tasks));
	return unchanged(e, [
		...t.executing.map(({ callId: e, clearedBy: t }) => callStarted(e, { clearedBy: t })),
		...t.started.flatMap((t) => startTask(e, t, n).events),
		...t.refused.map(({ policy: t, result: n }) => callSettledFrom(n, {
			cause: { policy: t },
			rejected: e.projection.view.calls[n.callId]?.status !== `running`
		}))
	]);
}
function startTask(e, t, n) {
	let r = [];
	return (n?.has(t.taskId) ?? e.projection.view.tasks[t.taskId] !== void 0) || (n?.add(t.taskId), r.push({
		type: `task.started`,
		data: {
			taskId: t.taskId,
			kind: t.kind,
			name: t.name,
			startedBy: { callId: t.callId }
		}
	})), e.projection.view.calls[t.callId]?.status !== `running` && r.push({
		type: `call.started`,
		data: defined({
			callId: t.callId,
			taskId: t.taskId,
			clearedBy: t.clearedBy
		})
	}), unchanged(e, r);
}
function settleTask(e, t) {
	let { outcome: n } = t;
	let r = n.status === `completed` ? n.output : void 0;
	let i = t.calls[0]?.callId;
	let a = t.calls.map(({ callId: e }, t) => fact(`call.settled`, {
		callId: e,
		error: n.status === `failed` ? {
			code: `TASK_FAILED`,
			message: n.error
		} : void 0,
		outcome: n.status === `cancelled` ? `interrupted` : n.status,
		output: t === 0 ? r : void 0,
		outputOf: t > 0 && r !== void 0 && i !== void 0 ? { callId: i } : void 0,
		reason: n.status === `cancelled` ? n.reason ?? `task-cancelled` : void 0
	}));
	return unchanged(e, a);
}
function endTask(e, t) {
	let n = e.projection.view.tasks[t.taskId];
	if (n === void 0 || n.status === `ended`) return unchanged(e, []);
	let { outcome: r } = t;
	return unchanged(e, [fact(`task.ended`, {
		error: r.status === `failed` ? {
			code: `TASK_FAILED`,
			message: r.error
		} : void 0,
		outcome: r.status,
		reason: r.status === `cancelled` ? r.reason ?? `task-ended` : void 0,
		taskId: t.taskId
	})]);
}
function finishRun(e, t) {
	let n = new Set(t.requestIds);
	let r = e.projection.view;
	let i = Object.values(r.interactions).filter((e) => e.status === `open` && (n.has(e.interactionId) || t.taskId !== void 0 && interactionOwner(r, e).taskId === t.taskId));
	return unchanged(e, i.map((e) => withdrawInteraction(e.interactionId, `asker-ended`)));
}
function withdrawInteraction(e, t, n = `withdrawn`) {
	return interactionSettled(e, n, { reason: t });
}
function relay(e, t) {
	let { payload: n } = t;
	let r = e.projection.view;
	let i = n.route === void 0 ? void 0 : {
		...n.route,
		...t.workflowAsk !== void 0 && { workflowAsk: t.workflowAsk },
		...t.runId !== void 0 && { runId: t.runId }
	};
	let a = [];
	let o = {};
	let s = resolveRelaySubjectCallId(r, {
		callId: n.callId,
		childSessionId: n.childSessionId
	});
	for (let e of n.events) {
		let c = e.data.interactionId;
		let l = r.interactions[c];
		let u = t.relays?.get(c) ?? i;
		if ((e.type !== `interaction.opened` || s !== void 0) && (e.type === `interaction.opened` || relayedMirror(r, n, c) !== void 0)) switch (e.type) {
			case `interaction.opened`:
				if (l !== void 0 || s === void 0) break;
				a.push({
					data: waitingSignIn(r, {
						...e.data,
						origin: e.data.origin ?? {
							interactionId: c,
							sessionId: n.childSessionId
						},
						subject: { callId: s }
					}, t.callsBack),
					type: `interaction.opened`
				}), i !== void 0 && e.data.request.kind !== `sign-in` && (o[c] = i);
				break;
			case `interaction.settled`:
				if (l?.status !== `open`) break;
				a.push(...mirrorSettled(r, e.data, u));
				break;
			case `response.admitted`: {
				let t = l === void 0 ? void 0 : forwardedAnswer(r, c, e.data.deliveryId, u);
				t !== void 0 && r.responses[t]?.status === `submitted` && a.push(responseAdmitted(t));
				break;
			}
			case `response.settled`: {
				let t = l === void 0 ? void 0 : forwardedAnswer(r, c, e.data.deliveryId, u);
				t !== void 0 && e.data.outcome !== `applied` && a.push(responseSettled(t, e.data.outcome, e.data.reason));
				break;
			}
		}
	}
	return Object.keys(o).length > 0 ? {
		...unchanged(e, a),
		relays: o
	} : unchanged(e, a);
}
function relayedMirror(e, t, n) {
	let r = e.interactions[n];
	if (r !== void 0) return matchesRelayedMirror(e, r, {
		callId: t.callId,
		childSessionId: t.childSessionId
	}) ? r : void 0;
}
function mirrorSettled(e, t, n) {
	let r = t.outcome === `accepted` || t.outcome === `declined` || t.outcome === `invalid`;
	let i = t.cause !== void 0 && `deliveryId` in t.cause ? t.cause.deliveryId : void 0;
	let a = r ? forwardedAnswer(e, t.interactionId, i, n) : void 0;
	let o = a === void 0 ? [] : [responseSettled(a, `applied`, t.reason)];
	let s = a === void 0 ? t.cause !== void 0 && (`policy` in t.cause || `hook` in t.cause) ? t.cause : void 0 : { responseId: a };
	return o.push(fact(`interaction.settled`, {
		...t,
		cause: s
	})), o;
}
function forwardedAnswer(e, t, n, r) {
	let i = Object.values(e.responses).filter((e) => e.interactionId === t && e.status !== `settled`);
	if (n === void 0) return i.length === 1 ? i[0].responseId : void 0;
	if (r?.remote !== void 0) {
		let e = r.receipts ?? {};
		let t = Object.hasOwn(e, n) ? e[n] : void 0;
		return i.find((e) => e.deliveryId === t)?.responseId;
	}
	let a = forwardedFrom(n);
	return (i.find((e) => e.deliveryId === n) ?? i.find((e) => e.deliveryId === a))?.responseId;
}
function routeAnswer(e, t) {
	let n = e.projection.view;
	let r = [];
	let i = /* @__PURE__ */ new Set();
	for (let e of t.deliveries) {
		if (n.deliveries[e.deliveryId] !== void 0 || i.has(e.deliveryId)) continue;
		i.add(e.deliveryId);
		let { deliveryId: t, principal: a, source: o } = e;
		r.push(fact(`delivery.admitted`, {
			deliveryId: t,
			principal: a,
			source: o
		})), e.consumed !== void 0 && r.push(consumed({
			deliveryId: t,
			parts: e.consumed.parts
		}, e.consumed.turnId));
	}
	let known = (e) => i.has(e) || n.deliveries[e] !== void 0;
	let a = /* @__PURE__ */ new Map();
	for (let e of t.forwarded) n.responses[e.responseId] === void 0 && n.interactions[e.interactionId]?.status === `open` && known(e.deliveryId) && (a.set(e.responseId, e), r.push(responseSubmitted(e)));
	let o = /* @__PURE__ */ new Set();
	for (let { answer: e, outcome: i } of t.decided) {
		let t = n.interactions[e.interactionId];
		if (t?.status !== `open` || o.has(t.interactionId)) continue;
		o.add(t.interactionId);
		let s = [...Object.values(n.responses).filter((e) => e.interactionId === t.interactionId && e.status !== `settled`).map((e) => e.responseId), ...[...a.values()].filter((e) => e.interactionId === t.interactionId).map((e) => e.responseId)].at(-1);
		s !== void 0 && r.push(responseSettled(s, `applied`)), r.push(interactionSettled(t.interactionId, i, {
			cause: s === void 0 ? void 0 : { responseId: s },
			response: e
		}));
	}
	for (let e of t.withdrawn ?? []) n.interactions[e]?.status !== `open` || o.has(e) || (o.add(e), r.push(withdrawInteraction(e, `asker-ended`)));
	for (let e of t.deliveries) e.consumed === void 0 && e.continues !== !0 && i.has(e.deliveryId) && r.push(e.refused === void 0 ? deliveryApplied(e.deliveryId) : fact(`delivery.settled`, {
		deliveryId: e.deliveryId,
		outcome: `refused`,
		reason: e.refused.reason
	}));
	return t.relays === void 0 ? unchanged(e, r) : {
		...unchanged(e, r),
		relays: t.relays
	};
}
function matchSignIns(e, t) {
	let n = new Set(t.attemptIds);
	return {
		...unchanged(e, []),
		signIns: e.signIns.filter((e) => !n.has(signInAttemptKey(e)))
	};
}
function callSignIns(e) {
	return e.suspended.flatMap((e) => (e.approved ?? []).flatMap((e) => e.signIns ?? []));
}
function awaitSignIns(e, t) {
	let n = stepCallIds(e);
	let r = t.stopped.filter(({ call: e }) => n.has(e.callId));
	if (r.length === 0) return e;
	let i = r.map(({ approval: n, call: r, connections: i }) => {
		let a = e.approved?.find((e) => e.call.callId === r.callId);
		let o = n?.interactionId ?? a?.interactionId;
		let s = n?.responder ?? a?.responder;
		return {
			call: r,
			...o !== void 0 && { interactionId: o },
			...s !== void 0 && { responder: s },
			signIns: [...a?.signIns ?? [], ...t.challenges.filter((e) => i.includes(e.name))]
		};
	});
	let a = new Set(i.map((e) => e.call.callId));
	return {
		...e,
		messages: withoutResults(e.messages, a),
		...e.requester === void 0 && t.requester !== void 0 && { requester: t.requester },
		approved: [...(e.approved ?? []).filter((e) => !a.has(e.call.callId)), ...i]
	};
}
function signInCallbackFacts(e, t, n) {
	let r = signInInteractionId(t);
	if (e.interactions[r]?.status !== `open`) return [];
	let i = `callback_${r}`;
	let a = `response_${i}`;
	let o = interactionSettled(r, n.outcome, {
		cause: { responseId: a },
		...n.reason !== void 0 && { reason: n.reason }
	});
	return [
		{
			data: {
				deliveryId: i,
				source: { callback: `authorization` }
			},
			type: `delivery.admitted`
		},
		responseSubmitted({
			deliveryId: i,
			interactionId: r,
			responseId: a
		}),
		responseSettled(a, `applied`),
		n.retryable === !1 ? {
			...o,
			data: {
				...o.data,
				response: { retryable: !1 }
			}
		} : o,
		deliveryApplied(i)
	];
}
function callSignInsSettled(e, t, n) {
	let r = e.projection.view;
	let i = n === void 0 ? { outcome: `accepted` } : {
		...n,
		outcome: n.reason === "access_denied" ? `declined` : `failed`
	};
	return (t.signIns ?? []).flatMap((e) => signInCallbackFacts(r, e, i));
}
function callSignInsSettledCommit(e, t, n) {
	let r = callSignInsSettled(e, t, n);
	return r.length === 0 ? void 0 : commitOf(r);
}
function completeSignIn(e, t) {
	let n = e.projection.view;
	let r = new Set(callSignIns(e.turn).map(signInAttemptKey));
	return unchanged(e, t.completions.flatMap((e) => {
		let i = e.attemptId !== void 0 && t.declined.has(e.attemptId);
		return !i && r.has(signInAttemptKey(e)) ? [] : signInCallbackFacts(n, e, i ? {
			outcome: `declined`,
			reason: "access_denied",
			retryable: !1
		} : { outcome: `accepted` });
	}));
}
function controlDeliveryFor(e, t) {
	return t ?? { deliveryId: `control_${String(e.projection.view.position)}` };
}
function controlled(e, t, n) {
	if (e === void 0) return n(void 0);
	let r = n({ deliveryId: e.deliveryId });
	return {
		...r,
		events: [
			controlAdmitted(e, t),
			...r.events,
			deliveryApplied(e.deliveryId)
		]
	};
}
function cancel(e, t = {}) {
	let { projection: n } = e;
	let r = activeTurnIdOf(n);
	let i = e.turn.suspended.filter((e) => r !== void 0 && e.event.turnId === r || e.tasks.some((t) => !answeredCallIds(e.messages).has(t.callId)) || (e.approved?.length ?? 0) > 0);
	let a = new Set(i.flatMap((e) => e.requests.map((e) => e.interactionId)));
	let o = n.view;
	let s = Object.values(o.interactions).filter((t) => t.status === `open` && (e.relayedRequestIds.has(t.interactionId) || a.has(t.interactionId) || t.request.kind === `budget`)).map((e) => withdrawInteraction(e.interactionId, `Cancelled.`, `interrupted`));
	s.push(...turnSettled(n, {
		cause: t.cause,
		outcome: `cancelled`
	}, activeTurn$1(o)?.turnId ?? r), ...unreadSettled(e));
	let { queued: c, ...l } = e.turn;
	return transition({
		...commitSteps(l, i, () => "The turn was cancelled before this call finished."),
		events: s,
		signIns: []
	});
}
function unreadSettled(e) {
	let t = e.projection.view;
	return (e.turn.queued?.deliveries ?? []).filter(({ deliveryId: e }) => t.deliveries[e]?.status === `admitted`).map(({ deliveryId: e }) => fact(`delivery.settled`, {
		deliveryId: e,
		outcome: `ignored`
	}));
}
function stopInterruptedSteps(e, t) {
	let n = e.projection.view;
	let r = programsOf(e.turn);
	let runs = (e) => r.some((t) => t.callId === e);
	let i = [];
	let a = [];
	let o = [];
	for (let r of e.turn.suspended) {
		let s = r.requests.filter((e) => t.settledInteractions.has(e.interactionId));
		for (let e of s) {
			let t = n.interactions[e.interactionId];
			if (t?.outcome !== `accepted` && t?.outcome !== `declined`) continue;
			let r = t.cause;
			let i = r !== void 0 && `responseId` in r ? r.responseId : void 0;
			let a = i === void 0 ? 0 : n.responses[i]?.introducedAt ?? 0;
			o.push({
				at: a,
				outcome: t.outcome,
				request: e
			});
		}
		if ([...stepCallIds(r)].some((e) => !runs(e) && t.calls.get(e)?.started === !0)) {
			i.push(r);
			continue;
		}
		let c = answeredCallIds(r.messages);
		let l = (r.approved ?? []).filter(({ call: { callId: e } }) => t.calls.get(e)?.outcome !== void 0 || n.calls[e]?.status === `settled`);
		if (s.length === 0 && l.length === 0) {
			a.push(r);
			continue;
		}
		let u = [];
		let d = [...l];
		for (let r of s) {
			let i = n.interactions[r.interactionId];
			let { callId: a } = r.call;
			let o = t.calls.get(a);
			if (!c.has(a) && i?.status === `settled` && i.outcome === `accepted` && n.calls[a]?.status === `requested` && o?.started !== !0 && o?.outcome === void 0) {
				let t = i.cause;
				let n = t !== void 0 && `responseId` in t ? e.responders[t.responseId]?.responder : void 0;
				u.push({
					call: r.call,
					interactionId: r.interactionId,
					...n !== void 0 && { responder: n }
				});
			} else d.push(r);
		}
		let f = withoutApproved(r, /* @__PURE__ */ new Set([...l.map(({ call: e }) => e.callId), ...u.map(({ call: e }) => e.callId)]));
		let p = [...f.approved ?? [], ...u];
		if (p.length === 0) {
			i.push(r);
			continue;
		}
		let m = [...r.messages];
		for (let e of d) c.has(e.call.callId) || (m = withResult(m, settledRequestResult(n, t.calls.get(e.call.callId), e)));
		a.push({
			...f,
			approved: p,
			messages: m,
			requests: r.requests.filter((e) => !t.settledInteractions.has(e.interactionId))
		});
	}
	let s = rememberDecisions(e.turn.remembered, o);
	let approvalOptions = (e) => ({ approved: approvedClearance(n, e) !== void 0 });
	let { history: c, turn: l } = commitSteps({
		...e.turn,
		remembered: s,
		suspended: a
	}, i, (e) => interruptedCallResult(t.calls.get(e), approvalOptions(e)), (e) => interruptedProgramCall(t.calls.get(e), approvalOptions(e)));
	let u = programsOf(l).map((e) => {
		let n = [...t.calls].filter(([t]) => isProgramCall(e.callId, t));
		return n.length === 0 ? e : {
			...e,
			recovered: {
				...e.recovered,
				...Object.fromEntries(n.map(([e, { error: t, name: n, outcome: r, output: i, started: a }]) => [e, defined({
					error: t,
					name: n,
					outcome: r,
					output: i,
					started: a
				})]))
			}
		};
	});
	return transition({
		events: [],
		history: c,
		stopped: i,
		turn: u.reduce(withProgram, l)
	});
}
function settledRequestResult(e, t, n) {
	let { callId: r, toolName: i } = n.call;
	let a = n.interactionId === void 0 ? void 0 : e.interactions[n.interactionId];
	return {
		output: a?.outcome === `declined` || a?.outcome === `invalid` || a?.outcome === `withdrawn` && t?.outcome !== `failed` ? {
			reason: resolveApprovalOutcome(a.response).reason,
			type: `execution-denied`
		} : t?.outcome === `rejected` ? {
			reason: t.error ?? "Tool execution was denied.",
			type: `execution-denied`
		} : {
			type: `error-text`,
			value: t?.error ?? interruptedCallResult(t)
		},
		toolCallId: r,
		toolName: i,
		type: `tool-result`
	};
}
function interruptedProgramCall(e, t) {
	switch (e?.outcome) {
		case `completed`: return e.output === void 0 ? {
			error: interruptedCallResult(e),
			outcome: `abandoned`,
			status: `failed`
		} : {
			output: e.output,
			status: `completed`
		};
		case `failed`: return {
			error: e.error ?? interruptedCallResult(e),
			status: `failed`
		};
		case `rejected`: return {
			error: e.error ?? interruptedCallResult(e),
			outcome: `rejected`,
			status: `failed`
		};
		default: return {
			error: interruptedCallResult(e, t),
			outcome: `abandoned`,
			status: `failed`
		};
	}
}
function commitSteps(e, t, n, r = (e) => ({
	error: n?.(e) ?? `This call did not run.`,
	outcome: `interrupted`,
	status: `failed`
})) {
	let i = new Set(t);
	let a = t.filter((e) => e.program === void 0);
	let o = t.filter((e) => e.program !== void 0);
	let s = {
		...e,
		suspended: e.suspended.filter((e) => !i.has(e))
	};
	return {
		history: { append: a.flatMap((e) => n === void 0 ? e.messages : stoppedTranscript(e, n)) },
		turn: withoutPrograms(resumePrograms(s, o, r), new Set(a.flatMap((e) => [...stepCallIds(e)])))
	};
}
function stoppedTranscript(e, t) {
	let n = answeredCallIds(e.messages);
	let r = [...e.messages];
	for (let i of e.messages) if (i.role === `assistant` && typeof i.content != `string`) for (let e of i.content) e.type === `tool-call` && e.providerExecuted !== !0 && (n.has(e.toolCallId) || (r = withResult(r, {
		output: {
			type: `text`,
			value: t(e.toolCallId)
		},
		toolCallId: e.toolCallId,
		toolName: e.toolName,
		type: `tool-result`
	})));
	return r;
}
function clear(e, t = {}) {
	let { projection: n } = e;
	let r = nextChangeId(n);
	return transition({
		history: { rewrite: [] },
		signIns: [],
		events: [
			...clearedInteractions(e),
			...turnSettled(n, {
				cause: t.cause,
				outcome: `cancelled`
			}),
			...unreadSettled(e),
			contextStarted({
				cause: t.cause,
				changeId: r,
				kind: `clear`
			}),
			fact(`context.settled`, {
				changeId: r,
				kind: `clear`,
				outcome: `completed`,
				selects: null
			})
		],
		turn: {
			remembered: e.turn.remembered,
			suspended: []
		}
	});
}
function clearedInteractions(e) {
	let t = e.projection.view;
	return Object.values(t.interactions).filter((t) => t.status === `open` && !e.relayedRequestIds.has(t.interactionId)).map((e) => withdrawInteraction(e.interactionId, `The context was cleared.`, `interrupted`));
}
function askApprovals(e, t) {
	let n = t.requester?.principalType === `anonymous` ? null : t.requester;
	let r = t.messages.findIndex((e) => e.role !== `tool`);
	let i = r === -1 ? t.messages : t.messages.slice(0, r);
	let a = suspend(e.turn, {
		...t.endsTurn === !0 && { endsTurn: !0 },
		...t.program !== void 0 && { program: t.program },
		event: t.event,
		messages: t.messages.slice(i.length),
		requester: n,
		requests: t.requests,
		responseAuthRequiredRequestIds: t.responseAuthRequiredRequestIds,
		tasks: t.tasks
	});
	return transition({
		history: { append: i },
		events: t.tasks.length > 0 ? [] : t.requests.map((e) => approvalOpened(e)),
		turn: a
	});
}
function askRecheckedApprovals(e, t) {
	let n = [];
	let r = e.turn.suspended.map((e) => {
		let r = stepCallIds(e);
		let i = t.requests.filter((e) => r.has(e.call.callId));
		if (i.length === 0) return e;
		runningTasks(e).length === 0 && n.push(...i.map(approvalOpened));
		let a = new Set(i.map((e) => e.interactionId));
		let o = t.responseAuthRequiredRequestIds.filter((e) => a.has(e));
		let s = withoutApproved(e, new Set(i.map((e) => e.call.callId)));
		return {
			...s,
			requests: [...s.requests, ...i],
			...o.length > 0 && { responseAuthRequiredRequestIds: [...s.responseAuthRequiredRequestIds ?? [], ...o] }
		};
	});
	return transition({
		events: n,
		turn: {
			...e.turn,
			suspended: r
		}
	});
}
function responsePolicyRequestIds(e, t) {
	return t.filter((t) => {
		let n = e.get(t.call.toolName)?.approval;
		return n !== void 0 && typeof n != `function` && n.response !== void 0;
	}).map((e) => e.interactionId);
}
function openDeferredApprovals(e) {
	let t = e.projection.view;
	let n = e.turn.suspended.flatMap((e) => runningTasks(e).length > 0 ? [] : e.requests.filter((e) => t.interactions[e.interactionId] === void 0).map(approvalOpened));
	return transition({
		events: n,
		turn: e.turn
	});
}
function dispatch(e, t) {
	let n = e.turn.suspended.map((e) => {
		let n = stepCallIds(e);
		let r = t.tasks.filter((e) => n.has(e.callId));
		return r.length === 0 ? e : {
			...withoutApproved(e, new Set(r.map((e) => e.callId))),
			tasks: [...e.tasks, ...r]
		};
	});
	return transition({
		events: [],
		turn: {
			...e.turn,
			suspended: n
		}
	});
}
function clearQueuedInput(e) {
	return transition({
		events: [],
		turn: {
			...e.turn,
			queued: void 0
		}
	});
}
function queueInput(e, t) {
	return transition({
		events: [],
		turn: withQueued(e.turn, t)
	});
}
function withQueued(e, t) {
	return t === void 0 || isEmptyInput(t) ? e : {
		...e,
		queued: e.queued === void 0 ? t : coalesceTurnInputs(e.queued, t)
	};
}
function admitAnswers(e, t) {
	let { check: n, delivery: r } = t;
	let i = e.projection.view;
	let a = responseLedger(i);
	a.submit(r?.answers ?? []);
	for (let { reason: e, responseId: t } of n.refused) t !== void 0 && a.settle(t, `refused`, e);
	for (let e of n.admit) a.admit(e);
	let o = n.refused.map(({ reason: e }) => e).join(`
`);
	let s = new Set(n.refused.map(({ responseId: e }) => e));
	let c = (r?.answers ?? []).filter(({ responseId: e }) => s.has(e)).map(({ deliveryId: e }) => e);
	let l = c.length === n.refused.length && c.every((e) => e !== void 0);
	let u = new Set(l ? c : (r?.deliveries ?? []).map(({ deliveryId: e }) => e));
	let d = [...u].filter((e) => i.deliveries[e]?.status !== `settled`).map((e) => ({
		data: {
			deliveryId: e,
			outcome: `refused`,
			reason: o
		},
		type: `delivery.settled`
	}));
	let f = [...new Set(t.ignoredDeliveryIds ?? [])].filter((e) => !u.has(e) && i.deliveries[e]?.status === `admitted`).map((e) => ({
		data: {
			deliveryId: e,
			outcome: `ignored`
		},
		type: `delivery.settled`
	}));
	return transition({
		events: [
			...a.facts(),
			...d,
			...f
		],
		responders: n.weigh,
		...t.responderContext !== void 0 && { responderContext: t.responderContext },
		turn: e.turn
	});
}
function standingAnswers(e) {
	let t = /* @__PURE__ */ new Map();
	let n = Object.values(e.responses).sort((e, t) => e.introducedAt - t.introducedAt);
	for (let e of n) e.status === `admitted` && t.set(e.interactionId, e);
	return t;
}
function responseOf(e, t) {
	if (t?.value === void 0) return;
	let n = { interactionId: e };
	return t.value.optionId !== void 0 && (n.optionId = t.value.optionId), t.value.text !== void 0 && (n.text = t.value.text), n;
}
function settleInteraction(e, t, n, r = {}) {
	let { answer: i, reason: a, response: o } = r;
	return i !== void 0 && e.settle(i.responseId, `applied`), e.closeOthers(t, i?.responseId), interactionSettled(t, n, {
		cause: i === void 0 ? void 0 : { responseId: i.responseId },
		reason: a,
		response: o
	});
}
function settleApprovals(e, t) {
	let n = e.projection.view;
	let r = standingAnswers(n);
	let answerOf = (e) => responseOf(e.interactionId, r.get(e.interactionId));
	let i = responseLedger(n);
	let a = [];
	let o = !1;
	let s = [];
	let c = [];
	let decide = (e, t, n) => {
		let a = t === `withdrawn` ? void 0 : r.get(e.interactionId);
		a !== void 0 && (t === `accepted` || t === `declined`) && c.push({
			at: a.introducedAt,
			outcome: t,
			request: e
		}), s.push(settleInteraction(i, e.interactionId, t, {
			answer: a,
			reason: n,
			response: t === `withdrawn` ? void 0 : answerOf(e)
		}));
	};
	let l = e.turn.suspended.map((i) => {
		let c = pendingApprovals(e, i).filter((e) => n.interactions[e.interactionId] !== void 0);
		if (c.length === 0) return i;
		let l = c.every((e) => answerOf(e) !== void 0);
		if (!t.steer && !l) return i;
		o ||= l;
		let u = i.messages;
		for (let t of c) {
			let { callId: n, toolName: o } = t.call;
			let { approved: c, reason: l, status: d } = resolveApprovalOutcome(answerOf(t));
			if (c) {
				let n = e.responders[r.get(t.interactionId)?.responseId ?? ``];
				a.push({
					approval: {
						call: t.call,
						interactionId: t.interactionId,
						...n !== void 0 && { responder: n.responder }
					},
					step: i
				}), decide(t, `accepted`);
				continue;
			}
			d === `ignored` ? decide(t, `withdrawn`, "superseded-by-message") : decide(t, d === `invalid` ? `invalid` : `declined`), u = withResult(u, {
				output: {
					reason: l,
					type: `execution-denied`
				},
				toolCallId: n,
				toolName: o,
				type: `tool-result`
			});
			let f = callSettledFrom({
				callId: n,
				isError: !0,
				kind: `tool-result`,
				output: {
					approval: {
						interactionId: t.interactionId,
						status: d
					},
					code: `TOOL_EXECUTION_DENIED`,
					message: l ?? "Tool execution was denied.",
					tool: { result: `not_run` }
				},
				toolName: o
			}, { rejected: !0 });
			s.push({
				...f,
				data: {
					...f.data,
					cause: { interactionId: t.interactionId }
				}
			});
		}
		return {
			...i,
			messages: u
		};
	});
	let u = rememberDecisions(e.turn.remembered, c);
	return transition({
		answered: o,
		approved: a,
		events: [...i.facts(), ...s],
		turn: {
			...e.turn,
			remembered: u,
			suspended: l
		}
	});
}
function withdrawUnavailable(e, t) {
	let n = e.projection.view;
	let r = responseLedger(n);
	let i = new Set(t.interactionIds);
	let a = [];
	let o = e.turn.suspended.map((n) => {
		let o = n.messages;
		for (let s of pendingApprovals(e, n)) {
			if (!i.has(s.interactionId)) continue;
			let { callId: e, toolName: n } = s.call;
			let c = unavailableToolMessage(n, t.searchable);
			let l = failedCall({
				callId: e,
				message: c,
				toolName: n
			});
			o = withResult(o, l.part), r.closeOthers(s.interactionId, void 0), a.push(interactionSettled(s.interactionId, `withdrawn`, { reason: c }), callSettledFrom(l.result));
		}
		return o === n.messages ? n : {
			...n,
			messages: o
		};
	});
	return transition({
		events: [...r.facts(), ...a],
		turn: {
			...e.turn,
			suspended: o
		}
	});
}
function approvalMemory(e) {
	return {
		pending: e.turn.suspended.flatMap((t) => pendingApprovals(e, t).flatMap((e) => e.remember === void 0 ? [] : [e.remember.key])),
		remembered: e.turn.remembered
	};
}
function openLimit(e) {
	let t = ownOpenRequestIds(e);
	let n = e.projection.view;
	let r = openRequests(n).find((e) => e.request.kind === `budget` && t.has(e.interactionId));
	return r === void 0 ? void 0 : {
		row: r,
		turnId: interactionOwner(n, r).turnId
	};
}
function requestLimit(e, t) {
	let { turnId: n } = turnPosition(e.projection);
	return transition({
		events: [interactionOpened({
			...t,
			subject: { turnId: n }
		})],
		turn: e.turn
	});
}
function settleLimit(e) {
	let t = openLimit(e);
	let n = e.projection.view;
	let r = t?.row.interactionId;
	let i = r === void 0 ? void 0 : standingAnswers(n).get(r);
	let a = r === void 0 ? void 0 : responseOf(r, i);
	if (t === void 0 || r === void 0 || i === void 0 || a === void 0) return transition({
		events: [],
		turn: e.turn
	});
	let o = responseLedger(n);
	let s = limitDecision(a);
	if (s === void 0) return o.settle(i.responseId, `refused`, `The budget prompt takes Continue or Stop.`), transition({
		events: o.facts(),
		turn: e.turn
	});
	let c = settleInteraction(o, r, s.granted ? `accepted` : `declined`, {
		answer: i,
		response: a
	});
	return transition({
		events: [...o.facts(), c],
		limit: s,
		turn: e.turn
	});
}
function withdrawSignIns(e, t) {
	let n = e.projection.view;
	let r = e.turn.suspended.flatMap((t) => (t.approved ?? []).filter((n) => !runnableCalls(e, t).includes(n)));
	let i = [...e.signIns, ...r.flatMap((e) => e.signIns ?? [])];
	let a = [...new Map(i.map((e) => [signInAttemptKey(e), e])).values()].flatMap((e) => {
		let r = signInInteractionId(e);
		return n.interactions[r]?.status === `open` ? [interactionSettled(r, `withdrawn`, { reason: t })] : [];
	});
	let o = settle(e, { results: r.map(({ call: e }) => failedCall({
		callId: e.callId,
		message: t,
		toolName: e.toolName
	})) });
	return transition({
		...o,
		events: [...a, ...o.events],
		signIns: []
	});
}
function requireSignIn(e, t) {
	let { turnId: n } = turnPosition(e.projection);
	let r = e.projection.view;
	let i = t.challenges.filter((e) => r.interactions[signInInteractionId(e)] === void 0);
	let a = new Set(supersededChallenges(e.signIns, t.challenges).map(signInInteractionId).filter((e) => r.interactions[e]?.status === `open`));
	let o = [...[...a].map((e) => interactionSettled(e, `abandoned`, { reason: `Superseded by a newer authorization attempt.` })), ...i.map((e) => {
		let i = signInOpened(e, { subject: e.candidateId !== void 0 && r.responses[e.candidateId] !== void 0 ? { responseId: e.candidateId } : { turnId: n } });
		return {
			...i,
			data: waitingSignIn(r, i.data, t.callsBack, a)
		};
	})];
	let s = withQueued(e.turn, t.queued);
	let c = withSignIns(e.signIns, t.challenges);
	let { calls: l } = t;
	let u = l === void 0 ? s.suspended : s.suspended.map((e) => awaitSignIns(e, {
		challenges: t.challenges,
		requester: t.requester,
		stopped: l
	}));
	return transition({
		events: o,
		signIns: c,
		turn: {
			...s,
			suspended: u
		}
	});
}
function responseLedger(e) {
	let t = [];
	let n = /* @__PURE__ */ new Map();
	let r = /* @__PURE__ */ new Map();
	for (let t of Object.values(e.responses)) r.set(t.responseId, t.status);
	let submit = (i) => {
		for (let a of i) {
			let { deliveryId: i, interactionId: o, optionId: s, responseId: c, text: l } = a;
			if (r.has(c) || e.interactions[o]?.status !== `open`) continue;
			n.set(c, a), r.set(c, `submitted`);
			let u = {};
			s !== void 0 && (u.optionId = s), l !== void 0 && (u.text = l), t.push(responseSubmitted({
				deliveryId: i,
				interactionId: o,
				responseId: c,
				value: u
			}));
		}
	};
	let interactionOf = (t) => n.get(t)?.interactionId ?? e.responses[t]?.interactionId;
	let order = (t) => e.responses[t]?.introducedAt ?? 2 ** 53 - 1;
	let openFor = (e) => [...r].filter(([t, n]) => n !== `settled` && interactionOf(t) === e).map(([e]) => e).sort((e, t) => order(e) - order(t));
	let settle = (e, n, i) => {
		let a = r.get(e);
		a !== void 0 && a !== `settled` && (r.set(e, `settled`), t.push(responseSettled(e, n, i)));
	};
	return {
		admit(e) {
			if (r.get(e) !== `submitted`) return;
			let n = interactionOf(e);
			if (n !== void 0) for (let t of openFor(n)) t !== e && r.get(t) === `admitted` && settle(t, `abandoned`, `revised`);
			r.set(e, `admitted`), t.push(responseAdmitted(e));
		},
		closeOthers(e, t) {
			for (let n of openFor(e)) n !== t && settle(n, r.get(n) === `admitted` ? `abandoned` : `withdrawn`);
		},
		facts: () => t,
		submit,
		settle
	};
}
const DEFAULT_SESSION_USAGE_LIMIT = ({ window: e }) => e.inputTokens - e.cacheReadTokens >= 4e7;
function checkSessionUsageLimit(e) {
	let t = e.usage;
	let n = e.window ?? storedProjection(e.session.state).usageWindow;
	let r = usageSince(t, n?.start);
	return r.inputTokens === 0 && r.outputTokens === 0 && !r.costUsd || !e.limit({
		total: { ...t },
		window: { ...r }
	}) ? { kind: `within` } : e.canAsk ? {
		kind: `ask`,
		ask: createSessionLimitContinuationRequest({
			sessionId: e.session.sessionId,
			turnSequence: e.turnSequence,
			windowIndex: n?.index ?? 0
		})
	} : {
		kind: `fail`,
		code: `SESSION_USAGE_LIMIT_REACHED`,
		details: {
			total: toJsonUsage(t),
			window: toJsonUsage(r)
		},
		message: `The session reached its usage limit.`
	};
}
const UNAUTHENTICATED_FEEDBACK = `Authentication is required to respond to this approval.`;
const TEMPORARILY_UNAVAILABLE_REASON = `Approval authorization is temporarily unavailable. Please try again.`;
const FAILED_REASON = `We couldn’t verify your response. Please try again.`;
const log$5 = createLogger(`harness.hitl`);
function checkResponders(e, t, n) {
	let r = [];
	let i = [];
	let a = {};
	let o = /* @__PURE__ */ new Set();
	for (let s of t?.answers ?? []) {
		let { responder: t, responseId: c } = s;
		if (o.has(c) || (o.add(c), e.projection.view.responses[c] !== void 0)) continue;
		let l = stepForRequest(e, s.interactionId);
		let u = l?.requests.find((e) => e.interactionId === s.interactionId);
		if (l === void 0 || u === void 0) {
			c !== void 0 && r.push(c);
			continue;
		}
		if (decisionOf(s) === void 0) {
			i.push({
				reason: `Respond to this approval with Approve or Cancel.`,
				responseId: c
			});
			continue;
		}
		if (l.responseAuthRequiredRequestIds?.includes(u.interactionId) !== !0) {
			let e = t === void 0 ? currentResponder() : t;
			let n = l.requester ?? null;
			if (n !== null && e === null) {
				i.push({
					reason: UNAUTHENTICATED_FEEDBACK,
					responseId: c
				});
				continue;
			}
			if (n !== null && e !== null && !sameResponder(n, e)) {
				i.push({
					reason: "Only the person who requested this action can respond to this approval.",
					responseId: c
				});
				continue;
			}
			c !== void 0 && r.push(c);
			continue;
		}
		if (c === void 0) continue;
		let d = t === void 0 ? buildCallbackContext().session.auth.current : t;
		d === null ? i.push({
			reason: UNAUTHENTICATED_FEEDBACK,
			responseId: c
		}) : a[c] = {
			expiresAt: n + 6e5,
			responder: d
		};
	}
	return {
		admit: r,
		refused: i,
		weigh: a
	};
}
async function weighResponders(e, t) {
	let n = e.projection.view;
	let r = e.responders;
	let i = [];
	let a = [];
	let o = [];
	let s = {};
	let c = [];
	let l = {};
	let u = revisedAnswers(e, t.now);
	for (let [d, f] of Object.entries(r)) {
		let r = n.responses[d];
		if (r?.status !== `submitted`) continue;
		if (f.expiresAt <= t.now) {
			i.push(responseSettled(d, `expired`, `The approval response expired. Please submit a new response.`));
			continue;
		}
		if (u.has(d)) {
			i.push(responseSettled(d, `withdrawn`, `revised`));
			continue;
		}
		if ((f.challenges?.length ?? 0) > 0 && !f.challenges.some((e) => getAuthorizationResult(e.name) !== void 0)) continue;
		let p = stepForRequest(e, r.interactionId);
		let m = p?.requests.find((e) => e.interactionId === r.interactionId);
		let h = r.value?.optionId === `approve` ? `approve` : `deny`;
		if (p === void 0 || m === void 0) continue;
		let g = await weigh({
			decision: h,
			pending: f,
			request: m,
			responseId: d,
			step: p,
			tools: t.tools
		});
		switch (g.kind) {
			case `allowed`:
				if (i.push(responseAdmitted(d)), f.contextId !== void 0 && !(f.contextId in s)) {
					let t = e.responderContext?.[f.contextId];
					t !== void 0 && (s[f.contextId] = void 0, o.push(...t));
				}
				break;
			case `refused`:
				i.push(responseSettled(d, `refused`, g.reason));
				break;
			case `failed`:
				i.push(responseSettled(d, `failed`, g.reason));
				break;
			case `unavailable`:
				i.push(responseSettled(d, `failed`, `The tool this approval was for is no longer available, so the call won't run.`)), c.push(m.interactionId);
				break;
			case `sign-in`: {
				let e = g.challenges.map((e) => ({
					...e,
					candidateId: d
				}));
				a.push(...e);
				let t = Math.min(f.expiresAt, ...e.map((e) => Date.parse(e.challenge.expiresAt ?? ``)).filter(Number.isFinite));
				l[d] = {
					...f,
					challenges: e,
					expiresAt: t
				};
				break;
			}
		}
	}
	return transition({
		challenges: a,
		...o.length > 0 && {
			clientContext: o,
			responderContext: s
		},
		events: i,
		responders: l,
		turn: e.turn,
		unavailable: c
	});
}
function revisedAnswers(e, t) {
	let n = e.projection.view;
	let r = /* @__PURE__ */ new Map();
	let i = /* @__PURE__ */ new Set();
	for (let [a, o] of Object.entries(e.responders)) {
		let e = n.responses[a];
		if (e?.status !== `submitted` || o.expiresAt <= t || (o.challenges?.length ?? 0) > 0) continue;
		let { authenticator: s, issuer: c, principalId: l, principalType: u } = o.responder;
		let d = JSON.stringify([
			e.interactionId,
			s,
			c ?? ``,
			u,
			l
		]);
		let f = r.get(d);
		f !== void 0 && f.introducedAt > e.introducedAt ? i.add(a) : (f !== void 0 && i.add(f.responseId), r.set(d, {
			introducedAt: e.introducedAt,
			responseId: a
		}));
	}
	return i;
}
async function weigh(e) {
	let t;
	try {
		t = await e.tools();
	} catch (t) {
		return logError(log$5, `approval tools could not be restored`, t, { interactionId: e.request.interactionId }), {
			kind: `failed`,
			reason: TEMPORARILY_UNAVAILABLE_REASON
		};
	}
	let n = t.get(e.request.call.toolName);
	if (n === void 0) return { kind: `unavailable` };
	let { approval: r } = n;
	let i = r !== void 0 && typeof r != `function` ? r.response : void 0;
	if (i === void 0) return {
		kind: `failed`,
		reason: TEMPORARILY_UNAVAILABLE_REASON
	};
	try {
		let t = buildCallbackContext();
		let n = {
			callId: e.request.call.callId,
			interactionId: e.request.interactionId,
			principal: e.step.requester ?? null,
			toolInput: snapshotValue(e.request.call.input),
			toolName: e.request.call.toolName
		};
		let a = {
			decision: e.decision,
			principal: e.pending.responder
		};
		if (e.request.callerOnly === !0 || r !== void 0 && typeof r != `function` && isSteeredApprovalPolicy(r.request) && (t.session.auth.steeredBy ?? []).length > 0) {
			let e = requesterOnlyResponse({
				request: n,
				response: a
			});
			if (e.status === `rejected`) return {
				kind: `refused`,
				reason: e.reason
			};
		}
		let o = await withTimeout(i({
			auth: buildApprovalResponseAuth({
				responder: e.pending.responder,
				scope: e.responseId
			}),
			request: n,
			response: a,
			session: {
				id: t.session.id,
				initiator: t.session.auth.initiator,
				parent: t.session.parent,
				turn: t.session.turn
			}
		}));
		return o.status === `rejected` ? {
			kind: `refused`,
			reason: o.reason ?? ``
		} : o.status === `allowed` ? { kind: `allowed` } : {
			kind: `failed`,
			reason: FAILED_REASON
		};
	} catch (e) {
		let t = await handleApprovalResponsePolicyError(e).catch(() => void 0);
		return isAuthorizationSignal(t) ? {
			challenges: t.challenges,
			kind: `sign-in`
		} : {
			kind: `failed`,
			reason: FAILED_REASON
		};
	}
}
function currentResponder() {
	let e = contextStorage.getStore();
	return e?.get(AuthKey) ?? e?.get(SessionKey)?.auth.current ?? null;
}
function decisionOf(e) {
	if (e.optionId === `approve`) return `approve`;
	if (e.optionId === `deny`) return `deny`;
}
async function withTimeout(e) {
	let t;
	try {
		return await Promise.race([Promise.resolve(e), new Promise((e, n) => {
			t = setTimeout(() => n(Error(`Approval response authorizer timed out.`)), 1e4);
		})]);
	} finally {
		t !== void 0 && clearTimeout(t);
	}
}
function ownCallbacks(e, t) {
	return {
		origin: new URL(vercelConnectCallbackUrl(t)).origin,
		sessionId: e
	};
}
function localSignInCallback(e, t) {
	let n = e.request.signIn?.callbackUrl;
	if (n === void 0 || !URL.canParse(n)) return;
	let r = new URL(n);
	if (r.origin !== t.origin) return;
	let i = parseEveConnectionCallbackRoutePath(r.pathname);
	let a = e.origin?.sessionId ?? t.sessionId;
	return i?.token === authHookToken(a) ? i : void 0;
}
function callsBackFor(e) {
	return (t) => localSignInCallback(t, e) !== void 0;
}
const ResumeSignInKey = new ContextKey(`eve.resumeSignIn`);
function stepCallbacks(e, t) {
	let n = e.get(CallbackBaseUrlKey);
	return n === void 0 ? void 0 : ownCallbacks(t, n);
}
function stepCallsBack(e, t) {
	let n = stepCallbacks(e, t);
	return n === void 0 ? void 0 : callsBackFor(n);
}
async function applyEndingSignIns(e, t, n, r) {
	let i = stepCallbacks(e, t.session().sessionId);
	if (i !== void 0) {
		let r = t.view().projection.view;
		let a = n.events.flatMap((e) => {
			if (e.type !== `interaction.settled`) return [];
			let { interactionId: t, outcome: n, reason: a } = e.data;
			return n === `accepted` || n === `declined` ? [] : signInsEnded(r, {
				interactionId: t,
				reason: a ?? n
			}, i);
		});
		a.length > 0 && await settleSignIns(e.require(ResumeSignInKey), a);
	}
	await t.apply(n, r);
}
function signInsEnded(e, t, n) {
	return Object.values(e.interactions).flatMap((e) => {
		if (e.status !== `open` || e.request.signIn?.waitsOn !== t.interactionId) return [];
		let r = localSignInCallback(e, n);
		return r === void 0 ? [] : [{
			callback: r,
			params: { error: t.reason }
		}];
	});
}
async function settleSignIns(e, t) {
	await Promise.all(t.map(({ callback: t, params: n }) => e(t.token, {
		kind: `authorization-callback`,
		payloads: [{ authorizationCallback: {
			attemptId: t.attemptId,
			callback: {
				method: `GET`,
				params: n
			},
			connectionName: t.name
		} }]
	})));
}
function signInsAnswered(e, t, n) {
	let r = t.outcome === `declined` ? { error: "access_denied" } : {};
	return Object.values(e.interactions).flatMap((e) => {
		if (e.interactionId === t.interactionId || e.status !== `open` || `responseId` in e.subject || e.request.signIn === void 0 || !sameRelayedSignIn(e.request.signIn, t.signIn)) return [];
		let i = localSignInCallback(e, n);
		return i === void 0 ? [] : [{
			callback: i,
			params: r
		}];
	});
}
function takeDeferredMessage(e) {
	let { queued: t, ...n } = readTurnState(e.state);
	if (t?.message === void 0) return { session: e };
	let { message: r, ...i } = t;
	return {
		message: r,
		session: saveTransition(e, transition({
			events: [],
			turn: isEmptyInput(i) ? n : {
				...n,
				queued: i
			}
		}))
	};
}
function toolModelOutputContext(e, t, n = {}) {
	let r = n.sandboxOutlivesCall ?? !0;
	return {
		callId: t,
		defaultModelOutput: defaultToolModelOutput,
		getSandbox: async () => r ? await loadContext().get(SandboxKey)?.get() ?? void 0 : void 0,
		toolName: e,
		[WARN_ONCE]: (t, n, r) => {
			let i = loadContext();
			let a = i.get(WarnedKey) ?? [];
			a.includes(t) || (i.set(WarnedKey, [...a, t]), log$4.warn(n, {
				toolName: e,
				...r
			}));
		}
	};
}
const log$4 = createLogger(`harness.tool-model-output`);
const WarnedKey = new ContextKey(`eve.toolModelOutput.warned`);
const CONTENT_FILE_WARN_BYTES = 3145728;
const UNSUPPORTED_FILE_DATA_TAGS = /* @__PURE__ */ new Set([`reference`, `text`]);
const toolModelOutputPartSchema = Fc.discriminatedUnion(`type`, [Fc.object({
	type: Fc.literal(`text`),
	text: Fc.string()
}), Fc.object({
	type: Fc.literal(`file`),
	data: Fc.discriminatedUnion(`type`, [Fc.object({
		type: Fc.literal(`data`),
		data: Fc.string()
	}), Fc.object({
		type: Fc.literal(`url`),
		url: Fc.string()
	})]),
	mediaType: Fc.string().min(1),
	filename: Fc.string().optional()
})]);
const toolModelOutputSchema = Fc.discriminatedUnion(`type`, [
	Fc.object({
		type: Fc.literal(`text`),
		value: Fc.string()
	}),
	Fc.object({
		type: Fc.literal(`error-text`),
		value: Fc.string()
	}),
	Fc.object({
		type: Fc.literal(`json`),
		value: Fc.unknown()
	}),
	Fc.object({
		type: Fc.literal(`content`),
		value: Fc.array(toolModelOutputPartSchema).min(1)
	})
]);
function normalizeToolJsonOutput(e) {
	let t = e.output === void 0 ? null : e.output;
	return withToolOutputSerializationError(e, () => (parseJsonValue(t), t));
}
function normalizeToolModelOutput(e) {
	return withToolOutputSerializationError({
		boundary: `toModelOutput`,
		toolCallId: e.toolCallId,
		toolName: e.toolName
	}, () => {
		assertSupportedFilePartData(e.output);
		let t = toolModelOutputSchema.safeParse(e.output);
		if (!t.success) throw TypeError(formatValidationError(t.error));
		let n = t.data;
		return n.type === `json` ? {
			type: `json`,
			value: normalizeToolJsonOutput({
				boundary: `toModelOutput`,
				output: n.value,
				toolCallId: e.toolCallId,
				toolName: e.toolName
			})
		} : n.type === `content` ? {
			type: `content`,
			value: n.value.map((t) => normalizeContentPart(t, e.toolName))
		} : n;
	});
}
function normalizeContentPart(e, t) {
	return e.type === `text` ? e : e.data.type === `data` ? (warnOversizedFilePayload(e.data.data, e.mediaType, t), {
		...e,
		data: e.data
	}) : {
		...e,
		data: {
			type: `url`,
			url: parseFileUrl(e.data.url)
		}
	};
}
function parseFileUrl(e) {
	let t = URL.canParse(e) ? new URL(e) : void 0;
	if (t?.protocol !== `https:`) {
		let e = t === void 0 ? `a value that is not a URL` : `a ${t.protocol} URL`;
		throw TypeError(`Expected file content part url to be an https: URL, received ${e}.`);
	}
	return t;
}
function assertSupportedFilePartData(e) {
	if (typeof e != `object` || !e) return;
	let t = e;
	if (t.type === `content` && Array.isArray(t.value)) for (let e of t.value) {
		if (typeof e != `object` || !e) continue;
		let t = e;
		if (t.type !== `file`) continue;
		let n = t.data;
		let r = typeof n == `object` && n ? n.data : void 0;
		if (isBinaryPayload(n) || isBinaryPayload(r)) throw TypeError(`Expected file content part data to be a base64 string, received raw bytes. Base64-encode binary payloads before returning them from toModelOutput.`);
		let i = typeof n == `object` && n ? n.type : void 0;
		if (typeof i == `string` && UNSUPPORTED_FILE_DATA_TAGS.has(i)) throw TypeError(`File content part data tag "${i}" is not supported yet; use { type: "data" } with a base64 string or { type: "url" } with an https: URL.`);
	}
}
function warnOversizedFilePayload(e, t, n) {
	let r = Math.floor(e.length * 3 / 4);
	r <= CONTENT_FILE_WARN_BYTES || log$4.warn(`content-part file payload exceeds the inline size guideline — it is persisted in history and re-sent on every subsequent model call`, {
		estimatedBytes: r,
		mediaType: t,
		toolName: n,
		warnBytes: CONTENT_FILE_WARN_BYTES
	});
}
function isBinaryPayload(e) {
	return e instanceof Uint8Array || e instanceof ArrayBuffer;
}
Fc.object({
	callId: Fc.string(),
	input: jsonObjectSchema,
	kind: Fc.literal(`tool-call`),
	toolName: Fc.string()
}).strict();
Fc.object({
	callId: Fc.string(),
	description: Fc.string(),
	input: jsonObjectSchema,
	kind: Fc.literal(`subagent-call`),
	name: Fc.string(),
	nodeId: Fc.string(),
	subagentName: Fc.string()
}).strict(), Fc.object({
	callId: Fc.string(),
	description: Fc.string(),
	input: jsonObjectSchema,
	kind: Fc.literal(`remote-agent-call`),
	name: Fc.string(),
	nodeId: Fc.string(),
	remoteAgentName: Fc.string()
}).strict(), Fc.object({
	callId: Fc.string(),
	input: jsonObjectSchema,
	kind: Fc.literal(`workflow-tool-call`),
	toolName: Fc.string(),
	workflowId: Fc.string()
}).strict(), Fc.object({
	callId: Fc.string(),
	description: Fc.string(),
	input: jsonObjectSchema,
	kind: Fc.literal(`subagent-call`),
	name: Fc.string(),
	nodeId: Fc.string(),
	subagentName: Fc.string()
}).strict();
Fc.object({
	callId: Fc.string(),
	description: Fc.string(),
	input: jsonObjectSchema,
	kind: Fc.literal(`remote-agent-call`),
	name: Fc.string(),
	nodeId: Fc.string(),
	remoteAgentName: Fc.string()
}).strict();
const workflowToolCallEntrySchema = Fc.discriminatedUnion(`entryPoint`, [
	Fc.object({ entryPoint: Fc.literal(`execute`) }).strict(),
	Fc.object({
		entryPoint: Fc.literal(`task`),
		taskId: Fc.string()
	}).strict(),
	Fc.object({
		entryPoint: Fc.literal(`serve`),
		taskId: Fc.string()
	}).strict(),
	Fc.object({
		entryPoint: Fc.literal(`receive`),
		taskId: Fc.string()
	}).strict()
]);
Fc.object({
	callId: Fc.string(),
	admission: Fc.object({
		callId: Fc.string(),
		fingerprint: Fc.string()
	}).strict().optional(),
	clearedBy: clearedBySchema.optional(),
	entry: workflowToolCallEntrySchema,
	executeInput: jsonValueSchema.optional(),
	input: jsonObjectSchema,
	kind: Fc.literal(`workflow-task`),
	preview: Fc.string().optional(),
	toolName: Fc.string(),
	workflowId: Fc.string()
}).strict();
Fc.object({
	callId: Fc.string(),
	input: jsonObjectSchema,
	kind: Fc.literal(`load-skill`),
	name: Fc.string()
}).strict();
const RUNTIME_WORKFLOW_TOOL_ACTION = Symbol.for(`eve:runtime-workflow-tool-action`);
function markRuntimeWorkflowToolAction(e) {
	return Object.defineProperty(e, RUNTIME_WORKFLOW_TOOL_ACTION, { value: !0 }), e;
}
Fc.object({
	callId: Fc.string(),
	errorName: Fc.string().optional(),
	isError: Fc.boolean().optional(),
	kind: Fc.literal(`tool-result`),
	output: jsonValueSchema,
	toolName: Fc.string()
}).strict(), Fc.object({
	callId: Fc.string(),
	isError: Fc.literal(!0),
	kind: Fc.literal(`subagent-result`),
	origin: Fc.literal(`dispatch`),
	output: jsonValueSchema,
	subagentName: Fc.string()
}).strict(), Fc.object({
	callId: Fc.string(),
	isError: Fc.boolean().optional(),
	kind: Fc.literal(`load-skill-result`),
	name: Fc.string(),
	output: jsonValueSchema
}).strict();
function assertUniqueCoordinationCallIds(e) {
	let t = /* @__PURE__ */ new Set();
	for (let n of e) {
		if (t.has(n.callId)) throw Error(`Coordination batch contains duplicate callId "${n.callId}".`);
		t.add(n.callId);
	}
}
function forgetFinishedRuns(e, t, n) {
	let r = e;
	let i = [];
	for (let e of t) {
		if (e.kind !== `tool-result`) continue;
		let t = findBlockingWorkflowToolRun(r.state, e.callId, n);
		if (t !== void 0) {
			for (let [e, n] of readHitlState(r.state).relays) n.runId === t.address.runId && i.push(e);
			r = removeBlockingWorkflowToolRuns(r, n, t.callId);
		}
	}
	return {
		requestIds: i,
		session: r
	};
}
async function runtimeResultCalls(e, t, n = /* @__PURE__ */ new Set()) {
	let r = [];
	for (let i of e) {
		switch (i.kind) {
			case `load-skill-result`:
				r.push({
					part: toolResult(i, "eve__skill", toToolResultOutput(i)),
					result: i
				});
				continue;
			case `subagent-result`:
				r.push({
					part: toolResult(i, i.subagentName, toToolResultOutput(i)),
					result: i
				});
				continue;
			case `tool-result`:
				r.push({
					part: toolResult(i, i.toolName, n.has(i.callId) ? toToolResultOutput(i) : await projectToolResultOutput(i, t?.get(i.toolName))),
					result: i
				});
				continue;
		}
		throw Error(`Unsupported runtime action result kind "${String(i)}".`);
	}
	return r;
}
function toolResult(e, t, n) {
	return {
		output: n,
		toolCallId: e.callId,
		toolName: t,
		type: `tool-result`
	};
}
function collectWorkflowCalls(e) {
	let { session: t } = e;
	let n = [];
	for (let r of e.toolCalls) {
		let i = e.tools.get(r.toolName);
		if (isTaskTool(i)) continue;
		let a = e.clearances[r.toolCallId];
		if (a === void 0) throw Error(`Call "${r.toolCallId}" has no clearance to dispatch.`);
		requireClearance(a, r.toolCallId);
		let o = commitCallEntry(t, {
			callId: r.toolCallId,
			definition: i,
			input: resolveToolCallInputObject(r.input, {
				callId: r.toolCallId,
				toolName: r.toolName
			}),
			toolName: r.toolName,
			turnId: e.turnId
		});
		t = o.session, n.push(admitWorkflowTask(createCoordinationRequestFromToolCall({
			entry: o.entry,
			input: o.input,
			toolCall: r,
			tools: e.tools
		}), a));
	}
	return {
		session: t,
		workflowRequests: n
	};
}
function collectPromotedTasks(e) {
	let { session: t } = e;
	let n = [];
	for (let r of e.promotedTasks) {
		requireClearance(r.clearance, r.callId);
		let i = resolveToolCallInputObject(r.input, {
			callId: r.callId,
			toolName: r.toolName
		});
		let a = commitTask(t, {
			callId: r.callId,
			toolName: r.toolName,
			turnId: e.turnId
		}, `task`, i);
		t = a.session, n.push(admitWorkflowTask({
			callId: r.callId,
			entry: a.entry,
			executeInput: r.handoff,
			input: a.input,
			kind: `workflow-task`,
			...r.preview !== void 0 && { preview: r.preview },
			toolName: r.toolName,
			workflowId: r.workflowId
		}, r.clearance));
	}
	return {
		session: t,
		workflowRequests: n
	};
}
function createRuntimeActionRequestFromToolCall(e) {
	let t = e.tools.get(e.toolCall.toolName);
	let n = resolveToolCallInputObject(e.toolCall.input, {
		callId: e.toolCall.toolCallId,
		toolName: e.toolCall.toolName
	});
	let r = e.toolCall.toolName === "eve:load-skill" ? skillTarget(n) : void 0;
	if (r !== void 0) return {
		callId: e.toolCall.toolCallId,
		input: n,
		kind: `load-skill`,
		name: r
	};
	let i = t?.behavior?.handling;
	if (t !== void 0 && i?.kind === `dispatch` && i.target.kind !== `workflow-tool-call`) {
		let r = i.target;
		let a = {
			callId: e.toolCall.toolCallId,
			description: t.description,
			input: n,
			name: e.toolCall.toolName,
			nodeId: r.nodeId
		};
		return r.kind === `remote-agent-call` ? {
			...a,
			kind: `remote-agent-call`,
			remoteAgentName: r.remoteAgentName
		} : {
			...a,
			kind: `subagent-call`,
			subagentName: r.subagentName
		};
	}
	let a = {
		callId: e.toolCall.toolCallId,
		input: n,
		kind: `tool-call`,
		toolName: e.toolCall.toolName
	};
	return t?.workflowId === void 0 ? a : markRuntimeWorkflowToolAction(a);
}
function createCoordinationRequestFromToolCall(e) {
	let t = e.tools.get(e.toolCall.toolName);
	if (t?.workflowId === void 0) throw Error(`Workflow tool "${e.toolCall.toolName}" has no workflow.`);
	return {
		callId: e.toolCall.toolCallId,
		entry: e.entry,
		executeInput: t.executeInput?.(e.input),
		input: e.input,
		kind: `workflow-task`,
		toolName: e.toolCall.toolName,
		workflowId: t.workflowId
	};
}
function resolveToolCallInputObject(e, t) {
	if (e == null || typeof e == `string` && e.trim() === ``) return {};
	try {
		return parseJsonObject(typeof e == `string` ? JSON.parse(e) : e);
	} catch (e) {
		let n = e instanceof Error ? e.message : String(e);
		throw TypeError(`Failed to parse tool-call arguments for "${t.toolName}" (${t.callId}): ${n}`, { cause: e });
	}
}
async function projectToolResultOutput(e, t) {
	return e.isError === !0 || t?.toModelOutput === void 0 || startsTasks(t) ? toToolResultOutput(e) : await observeToolOutput(e.toolName, [{ callId: e.callId }], async () => normalizeToolModelOutput({
		output: await t.toModelOutput(e.output, toolModelOutputContext(e.toolName, e.callId)),
		toolCallId: e.callId,
		toolName: e.toolName
	}));
}
function toToolResultOutput(e) {
	return typeof e.output == `string` ? {
		type: e.isError === !0 ? `error-text` : `text`,
		value: e.output
	} : {
		type: e.isError === !0 ? `error-json` : `json`,
		value: structuredClone(e.output)
	};
}
async function checkToolCallInput(e, t, n) {
	let r;
	try {
		r = resolveToolCallInputObject(t, {
			callId: n,
			toolName: e.name
		});
	} catch (t) {
		return invalidInput(e.name, t);
	}
	let i;
	try {
		let t = asSchema(toModelSchema(e.inputSchema, `input`));
		if (t.validate === void 0) return {
			kind: `valid`,
			value: r
		};
		i = await t.validate(r);
	} catch (e) {
		return {
			error: e,
			kind: `threw`
		};
	}
	return i.success ? {
		kind: `valid`,
		value: i.value
	} : invalidInput(e.name, i.error);
}
function invalidInput(e, t) {
	return {
		issues: schemaIssues(t),
		kind: `invalid`,
		message: `Invalid input for tool "${e}": ${toErrorMessage(t)}`
	};
}
function schemaIssues(e) {
	let t = TypeValidationError.isInstance(e) ? e.cause : void 0;
	return Array.isArray(t) && t.every(isIssue) ? t : [{ message: toErrorMessage(e) }];
}
function isIssue(e) {
	return isObject$1(e) && typeof e.message == `string`;
}
async function toolCallModelOutput(e, t, n, r) {
	return await observeToolOutput(e.name, [{ callId: n }], async () => isAuthorizationPendingModelOutput(t) ? {
		type: `text`,
		value: authorizationPendingModelText(t.connections)
	} : e.toModelOutput === void 0 ? typeof t == `string` ? {
		type: `text`,
		value: t
	} : normalizeToolModelOutput({
		output: defaultToolModelOutput(t),
		toolCallId: n,
		toolName: e.name
	}) : normalizeToolModelOutput({
		output: await e.toModelOutput(t, toolModelOutputContext(e.name, n, r)),
		toolCallId: n,
		toolName: e.name
	}));
}
function callableOf(e) {
	let { connections: t, skills: n } = e.table;
	let r = compiledBundleOf(e.ctx);
	let i = r === void 0 ? void 0 : resolveAgentApproval(r);
	let a = new Map([...e.table.entries].filter(([, t]) => t.route === void 0 && isVisible(t.definition, e.session)).map(([e, t]) => [e, t.definition]));
	let o = withAgentApprovalOnEntries(a, i);
	if (i !== void 0) {
		let e = denyOnlyApproval(i);
		for (let [t, n] of a) isProgramTool(n) && o.has(t) && o.set(t, {
			...n,
			approval: withAgentApproval(e, n.approval)
		});
	}
	let s = e.ctx.get(ConnectionRegistryKey);
	let c = dynamicConnectionVersions(e.ctx);
	let l = [...o.values()].some((e) => isProgramTool(e));
	let u = {
		agentApproval: i,
		channels: r?.resolvedAgent.channels ?? [],
		connections: t,
		deferred: new Map([...o].filter(([, e]) => e.deferred === !0)),
		describe: (t) => describeEntry(t, e.endsTurn, l ? u : void 0),
		entries: o,
		get: (e) => o.get(e) ?? (s === void 0 ? void 0 : connectionEntryNamed(e, s, t, c, i)),
		registry: s,
		skills: n,
		subagent: e.session.rootSessionId !== void 0
	};
	return u;
}
function buildStepCatalog(e) {
	let t = callableOf(e);
	let n = createSkillLoader(t.skills);
	let get = (e) => e === "eve:load-skill" ? n : t.get(e);
	let r = new Map([...e.table.entries].flatMap(([e, { route: t }]) => t === void 0 ? [] : [[e, t]]));
	let i = /* @__PURE__ */ new Map();
	let a = {
		advertised: i,
		callable: t,
		channels: t.channels,
		connections: t.connections,
		deferred: t.deferred,
		describe: t.describe,
		entries: t.entries,
		get,
		resolve: (e) => {
			let t = r.get(e.toolName);
			if (t === void 0) {
				let t = i.get(e.toolName);
				return t === void 0 ? void 0 : {
					call: e,
					definition: t
				};
			}
			let n = t.target(e.input);
			if (`issue` in n) return;
			let a = get(n.name);
			return a === void 0 ? void 0 : {
				call: {
					...e,
					input: n.input,
					toolName: n.name
				},
				definition: a
			};
		},
		skills: t.skills,
		subagent: t.subagent
	};
	for (let [n, r] of e.table.entries) if (r.route !== void 0) isVisible(r.definition, e.session) && i.set(n, routeTool(r.definition, r.route, a));
	else {
		let e = t.entries.get(n);
		e !== void 0 && e.deferred !== !0 && i.set(n, e);
	}
	return a;
}
function routeTool(e, t, n) {
	let { name: r } = e;
	return {
		...e,
		execute: (e, t) => runResolved(n, {
			input: e,
			toolName: r
		}, t),
		inputSchema: refineJsonSchema(t.inputSchema, async (e) => {
			let i = t.target(e);
			if (`issue` in i) return failure([i.path], i.issue);
			let a = n.get(i.name);
			if (a === void 0) return failure([], `${r} reaches no entry named "${i.name}".`);
			let o = await checkToolCallInput(a, i.input, ``);
			if (o.kind === `threw`) throw o.error;
			if (o.kind === `invalid`) {
				let e = i.at === void 0 ? [] : [i.at];
				return { issues: (t.explain?.(a, o.issues) ?? o.issues).map(({ message: t, path: n = [] }) => ({
					message: t,
					path: [...e, ...n]
				})) };
			}
			return { value: i.at === void 0 ? e : {
				...e,
				[i.at]: o.value
			} };
		}),
		name: r
	};
}
function sessionOffersTasks(e) {
	return (compiledBundleOf(e.ctx)?.subagentRegistry.dynamicResolvers.length ?? 0) > 0 || e.tools.some((t) => isVisible(t, e.session) && (startsTasks(t) || t.promotesToTask === !0));
}
function runResolved(e, t, n) {
	let r = e.resolve(t);
	if (r === void 0) throw Error(`A ${t.toolName} call ran without a resolved entry.`);
	return runEntryCall(r, n);
}
function describeEntry(e, t, n) {
	let r = t && e.endsTurn === !0 ? `Calling this tool ends your turn once it succeeds, after any other tool calls in the same step finish: do not write a reply, and you will not see those calls' results. If it fails, you will see the error and can continue.` : n !== void 0 && e.deferred !== !0 && `entry` in programEntry(n, e.name) ? programOutputNote(e) : void 0;
	return r === void 0 ? e.description : `${e.description}\n\n${r}`.trimStart();
}
function isVisible(e, t) {
	return e.rootOnly !== !0 && e.availableInSubagents !== !1 && e.behavior?.availability.includes(`root-session`) !== !0 || t.rootSessionId === void 0;
}
function connectionEntryNamed(e, t, n, r, i) {
	for (let a of n) {
		let n = r.get(a.connectionName);
		let versioned = (e) => n === void 0 ? e : {
			...e,
			version: n
		};
		if (e === a.connectionName) return versioned(connectionSignInEntry(t, a));
		let o = connectionToolName(a.connectionName, ``);
		if (e.length > o.length && e.startsWith(o)) return versioned(connectionEntry(t, a, e.slice(o.length), i));
	}
}
function denyOnlyApproval(e) {
	return async (t) => {
		let n = normalizeApprovalStatus(await resolveApprovalPolicy(e)(t));
		return (typeof n == `object` ? n.type : n) === `denied` ? n : `approved`;
	};
}
function failure(e, t) {
	return { issues: [{
		message: t,
		path: [...e]
	}] };
}
const builtins = {
	contribute: (e) => ({ arrange: (t) => {
		let { container: n, step: r } = e;
		let i = once(async () => {
			if (r === void 0) return !1;
			let t = hasSessionTasks(r);
			let n = await e.keep((e, n) => n === !0 || t ? { value: !0 } : null);
			return t || n?.value === !0;
		});
		let a = once(async () => r !== void 0 && (await i() || sessionOffersTasks({
			ctx: n,
			session: r.session,
			tools: [...(await t.tools()).entries.values()].map(({ definition: e }) => e)
		})));
		return {
			announcements: async () => {
				let e = await t.announcements();
				if (r === void 0 || !await i()) return e;
				let n = r.finalReplyOnly ? `final-reply` : `root`;
				let a = r.finalReplyOnly ? FINAL_REPLY_TASK_SYSTEM_BLOCK : TASK_SYSTEM_BLOCK;
				return {
					...e,
					"eve.tasks": {
						initial: ``,
						kind: `context.state`,
						render: () => a,
						value: n
					}
				};
			},
			tools: async () => {
				let e = await t.tools();
				if (!await a()) return e;
				let r = [...withTaskTools(new Map([...e.entries].map(([e, t]) => [e, t.definition])))].filter(([t]) => !e.entries.has(t));
				return {
					...e,
					entries: new Map([...e.entries, ...r.map(([e, t]) => [e, { definition: t }])])
				};
			}
		};
	} }),
	id: `eve.builtins`,
	label: `eve's builtins`
};
function hasSessionTasks(e) {
	let t = e.view?.().projection.view.tasks ?? {};
	return Object.keys(t).length > 0;
}
function stripSkillFrontmatter(e) {
	return e.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, ``);
}
function skillPackageRevision(e) {
	let t = createHash(`sha256`);
	for (let n of e.files) t.update(`${n.relativePath}\0${n.content.byteLength}\0`).update(n.content);
	return t.digest(`hex`);
}
function normalizeSkillPackage(e) {
	assertSafeSkillPackageName(e.name);
	let t = [{
		content: Buffer$1.from(e.content, `utf8`),
		relativePath: `SKILL.md`
	}];
	for (let [n, r] of Object.entries(e.files ?? {})) assertSafeSkillPackageFilePath(n), t.push({
		content: contentToBuffer(r),
		relativePath: n
	});
	return t.sort((e, t) => comparePaths(e.relativePath, t.relativePath)), {
		deferred: e.deferred,
		description: e.description,
		files: t,
		license: e.license,
		content: e.content,
		metadata: e.metadata === void 0 ? void 0 : { ...e.metadata },
		name: e.name
	};
}
async function writeSkillPackagesToSandbox(e) {
	if (e.skills.length === 0) return;
	let t = (await Promise.all(e.skills.map(async (t) => await Promise.all(t.files.map(async (n) => ({
		content: n.content,
		path: await resolveSandboxSkillWritePath({
			name: t.name,
			relativePath: n.relativePath,
			sandbox: e.sandbox
		})
	})))))).flat();
	t.length !== 0 && await e.sandbox.writeFiles({ files: t });
}
async function removeSkillPackageFromSandbox(e) {
	assertSafeSkillPackageName(e.name);
	let t = await resolveSandboxSkillRoot({ sandbox: e.sandbox });
	await e.sandbox.removePath({
		force: !0,
		path: `${t}/${e.name}`,
		recursive: !0
	});
}
function assertSafeSkillPackageName(e) {
	if (e.length === 0 || e.startsWith(`.`) || e.includes(`/`) || e.includes(`\\`) || e.includes(`..`) || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(e) || /^[A-Za-z]:/.test(e)) throw Error(`Expected skill name to be a non-empty shell-safe path segment starting with an alphanumeric character and containing only alphanumerics, ".", "_", or "-".`);
}
function assertSafeSkillPackageFilePath(e) {
	if (e === `SKILL.md`) throw Error(`Skill package files must not include "SKILL.md"; eve generates it.`);
	if (e.length === 0 || e.startsWith(`/`) || e.includes(`\\`) || /^[A-Za-z]:/.test(e) || e.split(`/`).some((e) => e.length === 0 || e === `.` || e === `..`)) throw Error(`Expected skill package file paths to be relative POSIX paths.`);
}
function contentToBuffer(e) {
	return typeof e == `string` ? Buffer$1.from(e, `utf8`) : Buffer$1.from(e);
}
function comparePaths(e, t) {
	return e < t ? -1 : +(e > t);
}
const SKILL_RELOAD_KEY = `eve.skill-reload`;
const NO_SKILLS = `Available skills: none`;
function formatAvailableSkillsSection(e, t = {}) {
	if (e.length === 0) return null;
	let n = t.skillRoot ?? "$HOME/.agents/skills";
	return [
		`Available skills`,
		`Load the minimal matching skills with eve__skill({ name }) when named by the user or clearly matching the task, then follow their instructions. Do not claim a listed skill is inaccessible unless loading fails.`,
		`Files live under \`${n}/<skill>/\`${n === "$HOME/.agents/skills" ? " (fallback `skills/<skill>/` when `$HOME` is unavailable)" : ``}; resolve sibling references relative to that \`SKILL.md\`. Later dynamic announcements replace earlier dynamic entries and override same-named static skills; omitted static skills stay available.`,
		...e.map((e) => formatAvailableSkillLine(e, n))
	].join(`
`);
}
function dynamicSkillAnnouncements(e, t = {}) {
	let n = formatAvailableSkillsSection(e.filter((e) => !e.deferred).map(({ description: e, name: t, path: n }) => ({
		description: e,
		hasFiles: n !== void 0,
		name: t
	})), t) ?? NO_SKILLS;
	return { skills: {
		initial: NO_SKILLS,
		value: n,
		render: () => n
	} };
}
function changedSkillAnnouncements(e, t) {
	return Object.fromEntries([...loadedSkills(t)].flatMap(([t, n]) => {
		let r = staticSkillProvenance(e.get(t));
		if (r === void 0) return [];
		let i = skillSourceKey(r);
		if (i !== skillSourceKey(n)) return [];
		let a = n.revision !== r.revision;
		return [[`skills.loaded:${i}`, {
			initial: ``,
			kind: `context.instruction`,
			metadata: { [SKILL_RELOAD_KEY]: {
				name: t,
				source: i
			} },
			render: () => a ? `Skill \`${t}\` changed since you loaded it. Load it again with eve__skill({ name: "${t}" }) before relying on it.` : void 0,
			value: a ? r.revision : ``
		}]];
	}));
}
function visibleSkillNotice(e, t) {
	if (e.role !== `user` || e.kind !== `context.instruction`) return !0;
	let n = e.metadata?.[SKILL_RELOAD_KEY];
	if (n === void 0) return !0;
	if (!isObject$1(n) || typeof n.name != `string`) return !1;
	let r = staticSkillProvenance(t.get(n.name));
	return r !== void 0 && skillSourceKey(r) === n.source;
}
function staticSkillProvenance(e) {
	return e?.source === void 0 ? e?.provenance : void 0;
}
function skillSourceKey(e) {
	return JSON.stringify([e.scope, e.identity]);
}
function loadedSkills(e) {
	let t = /* @__PURE__ */ new Map();
	let n = /* @__PURE__ */ new Map();
	for (let r of e) {
		if (r.role === `assistant` && typeof r.content != `string`) for (let e of r.content) {
			if (e.type !== `tool-call` || e.toolName !== "eve__skill") continue;
			let n = skillTarget(e.input);
			n !== void 0 && t.set(e.toolCallId, n);
		}
		if (r.role === `tool`) for (let e of r.content) {
			if (e.type !== `tool-result` || e.toolName !== "eve__skill" || e.output.type !== `text`) continue;
			let r = t.get(e.toolCallId);
			if (r === void 0) continue;
			let i = `skillLoad` in e ? e.skillLoad : void 0;
			isObject$1(i) && typeof i.identity == `string` && typeof i.scope == `string` && typeof i.revision == `string` ? n.set(r, {
				identity: i.identity,
				scope: i.scope,
				revision: i.revision
			}) : n.delete(r);
		}
	}
	return n;
}
function formatAvailableSkillLine(e, t) {
	let n = `- ${e.name}: ${e.description}`;
	return e.hasFiles === !1 ? n : `${n} (path: ${skillFilePath(e.name, t)})`;
}
function skillFilePath(e, t = "$HOME/.agents/skills") {
	return `${t}/${e}/SKILL.md`;
}
function owningSandboxProviderOf(e) {
	let t = compiledBundleOf(e);
	if (t === void 0) return;
	let n = t.graph?.root?.sandboxRegistry?.sandbox;
	let r = n == null ? t.resolvedAgent?.sandbox : owningSandboxDefinition(n);
	return r?.kind === `independent` ? r.environment.provider : void 0;
}
function modelSkillRootOf(e) {
	return owningSandboxProviderOf(e) === `host` ? "$EVE_SKILLS_DIR" : "$HOME/.agents/skills";
}
const skills = {
	contribute: ({ container: e }) => {
		let t = compiledBundleOf(e);
		let n = t?.resolvedAgent.skills ?? [];
		let r = t?.nodeId ?? null;
		let i = modelSkillRootOf(e);
		return {
			tools: () => ({ skills: new Map(n.map((e) => [e.name, {
				deferred: e.deferred === !0,
				description: e.description,
				markdown: e.content,
				name: e.name,
				path: skillFilePath(e.name, i),
				provenance: e.owner === void 0 ? void 0 : {
					identity: e.sourceId,
					revision: announcementDigest(`skill`, e.content),
					scope: staticSkillScope(e.owner, r)
				}
			}])) }),
			arrange: (e) => ({ system: async () => {
				let t = new Set(n.map(({ name: e }) => e));
				let r = skillsSection([...(await e.tools()).skills.values()].filter(({ name: e }) => t.has(e)), i);
				return [...await e.system(), ...r === void 0 ? [] : [r]];
			} })
		};
	},
	id: `eve.skills`,
	label: `the agent's skills`
};
function staticSkillScope(e, t) {
	switch (e.kind) {
		case `application`: return JSON.stringify([e.kind, t]);
		case `extension`: return JSON.stringify([
			e.kind,
			t,
			e.mountId,
			e.packageName
		]);
		case `framework`: return JSON.stringify([
			e.kind,
			t,
			e.feature
		]);
	}
}
function skillsSection(e, t) {
	let n = formatAvailableSkillsSection(e.filter((e) => e.deferred !== !0).map(({ description: e, name: t }) => ({
		description: e,
		name: t
	})), { skillRoot: t });
	return n === null ? void 0 : section(`eve.skills`, n, { order: SECTION_ORDER.skills });
}
function skillDefinition(e) {
	let t = skillId(e);
	let n = authoredEvaluate(e.evaluate);
	return {
		contribute: (r) => {
			let i = modelSkillRootOf(r.container);
			return { tools: async () => {
				let o = slotValueOf((await r.keep(async (t) => {
					let r = namedEntries(e, await n(t), SKILLS).map(({ entry: e, name: t }) => normalizeSkillPackage({
						...e,
						name: t
					}));
					if (r.length === 0) return null;
					let i = r.filter((e) => e.files.length > 1);
					return {
						value: parseJsonValue(r.map(toDurableSkill)),
						...i.length > 0 && { live: i }
					};
				}))?.value ?? null);
				return { skills: new Map((o ?? []).map((e) => [e.name, {
					deferred: e.deferred === !0,
					description: e.description,
					markdown: stripSkillFrontmatter(e.markdown),
					name: e.name,
					path: e.revision === void 0 ? void 0 : skillFilePath(e.name, i),
					source: t
				}])) };
			} };
		},
		id: t,
		install: syncDynamicSkillFiles,
		label: e.logicalPath
	};
}
function ownedSkills(e) {
	let t = compiledBundleOf(e);
	if (t === void 0) return [];
	let n = /* @__PURE__ */ new Set();
	let r = new Map(slotsOf(e, `skill`).map((e) => [e.id, e]));
	return declared(t.resolvedAgent, `skill`).flatMap((e) => {
		let t = r.get(skillId(e));
		if (t === void 0) return [];
		let { id: i, live: a, slot: o } = t;
		return [{
			id: i,
			live: a,
			skills: (slotValueOf(o.value) ?? []).filter((e) => !n.has(e.name) && (n.add(e.name), !0))
		}];
	});
}
async function syncDynamicSkillFiles(e) {
	let t = e.get(SandboxKey);
	if (t === void 0) return;
	let n = /* @__PURE__ */ new Set();
	let r = /* @__PURE__ */ new Map();
	let i = /* @__PURE__ */ new Map();
	for (let { live: t, skills: a } of ownedSkills(e)) {
		let e = new Map((t ?? []).map((e) => [e.name, e]));
		for (let t of a) {
			if (n.add(t.name), t.revision === void 0) continue;
			r.set(t.name, t.revision);
			let a = e.get(t.name)?.files;
			a !== void 0 && i.set(t.name, {
				description: t.description,
				files: a,
				content: t.markdown,
				name: t.name
			});
		}
	}
	(r.size !== 0 || Object.keys(e.get(DynamicSkillSandboxKey) ?? {}).length !== 0) && t.prepare(async (a) => {
		let o = e.get(DynamicSkillSandboxKey) ?? {};
		let s = sandboxIdentity(await t.captureState());
		let mark = (e) => `${s}#${r.get(e) ?? ``}`;
		let c = Object.keys(o).filter((e) => !n.has(e));
		let l = c.filter((e) => s !== null && o[e]?.startsWith(`${s}#`) === !0);
		let u = [...r.keys()].filter((e) => i.has(e) && (s === null || o[e] !== mark(e)));
		if (c.length === 0 && u.length === 0) return;
		let d = { ...o };
		for (let e of c) l.includes(e) || delete d[e];
		if (l.length === 0 && u.length === 0) {
			e.set(DynamicSkillSandboxKey, d);
			return;
		}
		let f = await a();
		let p = u.map((e) => i.get(e)).filter((e) => e !== void 0);
		for (let { name: e } of p) delete d[e];
		p.length > 0 && e.set(DynamicSkillSandboxKey, { ...d }), await removeSkillPackages([...l, ...p.map((e) => e.name)], f);
		for (let e of l) delete d[e];
		if (p.length > 0) {
			await writeSkillPackagesToSandbox({
				sandbox: f,
				skills: p
			});
			let e = sandboxIdentity(await t.captureState());
			if (e !== null) for (let { name: t } of p) d[t] = `${e}#${r.get(t)}`;
		}
		e.set(DynamicSkillSandboxKey, d);
	});
}
async function removeSkillPackages(e, t) {
	let n;
	let r = !1;
	for (let i = 0; i < e.length; i += 8) {
		let a = await Promise.allSettled(e.slice(i, i + 8).map((e) => removeSkillPackageFromSandbox({
			name: e,
			sandbox: t
		})));
		for (let e of a) e.status === `rejected` && !r && (n = e.reason, r = !0);
		if (r) break;
	}
	if (r) throw n;
}
function skillId(e) {
	return `skill:${e.extensionNamespace ?? ``}:${e.slug}`;
}
const SKILLS = {
	is: isBrandedSkillEntry,
	made: `defineSkill()`,
	noun: `skill`,
	pattern: SKILL_NAME_PATTERN,
	qualifiedPattern: SKILL_NAME_PATTERN,
	rule: "Expected ASCII letters, digits, underscores, and dashes only, starting with a letter or digit, up to 64 characters."
};
function toDurableSkill(e) {
	let t = {
		markdown: e.content,
		description: e.description,
		name: e.name
	};
	return e.deferred === !0 && (t.deferred = !0), e.files.length > 1 && (t.revision = skillPackageRevision(e)), t;
}
function sandboxIdentity(e) {
	return e.session === null ? null : JSON.stringify(e.session);
}
function catalogAnnouncements(e) {
	let t = listCatalog(e);
	let n = reachableNames(e);
	let r = programToolName(e);
	return { catalog: {
		initial: EMPTY_LISTING,
		value: JSON.stringify(t),
		render: (e) => renderCatalogAnnouncement(parseListing(e), t, n, r)
	} };
}
function programToolName(e) {
	return [...e.entries.entries()].filter(([, e]) => e.workflowProgram?.tools === !0).map(([e]) => e).sort(compareCodeUnits)[0];
}
function listCatalog(e) {
	let t = [...e.deferred.values()];
	let n = [];
	t.some((e) => !isAgentTool(e)) && n.push(`tools`), t.some(isAgentTool) && n.push(`agents`), [...e.skills.values()].some(({ deferred: e }) => e) && n.push(`skills`);
	let r = capped([...namespaceCounts(e)].sort(([e, t], [n, r]) => r - t || compareCodeUnits(e, n)).map(([e]) => e), 20);
	let i = e.connections.map(({ connectionName: e, description: t }) => ({
		description: t,
		name: e
	})).sort((e, t) => compareCodeUnits(e.name, t.name));
	let a = subscriptionSources(e);
	let o = [...a.channels.map(({ channelName: e }) => e), ...a.connections.map(({ connectionName: e }) => e)].sort(compareCodeUnits);
	return {
		connections: capped(i, 20),
		hasUnnamespacedEntries: deferredNames(e).some((e) => namespaceOf(e) === ``) ? !0 : void 0,
		kinds: n,
		namespaces: {
			...r,
			items: [...r.items].sort(compareCodeUnits)
		},
		subscriptions: o.length > 0 ? capped(o, 20) : void 0
	};
}
const EMPTY_LISTING = JSON.stringify(listCatalog({
	channels: [],
	connections: [],
	deferred: /* @__PURE__ */ new Map(),
	entries: /* @__PURE__ */ new Map(),
	skills: /* @__PURE__ */ new Map(),
	subagent: !1
}));
function namespaceCounts(e) {
	let t = new Set(e.connections.map(({ connectionName: e }) => e));
	let n = /* @__PURE__ */ new Map();
	for (let r of deferredNames(e)) {
		let e = namespaceOf(r);
		e !== `` && !t.has(e) && n.set(e, (n.get(e) ?? 0) + 1);
	}
	return n;
}
function reachableNames(e) {
	return /* @__PURE__ */ new Set([...[...e.entries.keys(), ...e.skills.keys()].map(namespaceOf), ...e.connections.map(({ connectionName: e }) => e)]);
}
function namespaceOf(e) {
	return e.slice(0, Math.max(0, e.indexOf(`__`)));
}
function deferredNames(e) {
	return [...[...e.deferred.values()].map(({ name: e }) => e), ...[...e.skills.values()].filter(({ deferred: e }) => e).map(({ name: e }) => e)];
}
function capped(e, t) {
	return {
		items: e.slice(0, t),
		more: e.length > t
	};
}
function renderCatalogAnnouncement(e, t, n, r) {
	if (isEmpty(t)) return `The catalog changed. It is empty now: eve__search finds nothing.`;
	if (e === void 0 || isEmpty(e)) return renderListing(t, r);
	let i = [...e.namespaces.items, ...e.connections.items.map(({ name: e }) => e)].filter((e) => !n.has(e));
	return [
		`The catalog changed.`,
		renderListing(t, r),
		...i.length > 0 ? [`No longer available: ${i.join(`, `)}`] : []
	].join(`
`);
}
function renderListing({ connections: e, hasUnnamespacedEntries: t, kinds: n, namespaces: r, subscriptions: i }, a) {
	let o = i === void 0 || i.items.length === 0 ? [] : [`Subscribable sources: ${[...i.items, ...i.more ? [`and more`] : []].join(`, `)}. Find their events with eve__search ("subscriptions__<source>__") before calling eve__subscribe.`];
	if (n.length === 0 && e.items.length === 0) return o.join(`
`);
	let s = n.length === 0 ? `Your connections have more tools` : `You have more ${joinWords(n)}`;
	let c = a === void 0 ? `` : `, or call several from ${a} as \`tools.<name>(input)\``;
	let u = [`${s} than are loaded here. Before saying you have no tool for a task, look for one with eve__search, which searches your own catalog, not the web. ${n.includes(`skills`) ? n.length === 1 && e.items.length === 0 ? `Load them with eve__skill({ name }).` : `Call tools with eve__tool({ name, input })${c}${a === void 0 ? `` : `,`} and load skills with eve__skill({ name }).` : `Call them with eve__tool({ name, input })${c}.`}`];
	if (r.items.length > 0) {
		let e = [...r.items, ...r.more ? [`and more`] : []];
		u.push(`Namespaces, whose entries are named <namespace>__<name>; search one with "<namespace>__": ${e.join(`, `)}`);
	}
	return t && u.push(`Some entries have no namespace; search with words describing the capability you need.`), e.items.length > 0 && u.push(`Connections, whose tools are named <connection>__<tool>; search one connection's tools with "<connection>__":`, ...e.items.map(formatConnection), ...e.more ? [`- and more`] : []), [...u, ...o].join(`
`);
}
function joinWords(e) {
	return e.length <= 2 ? e.join(` and `) : `${e.slice(0, -1).join(`, `)}, and ${e.at(-1)}`;
}
function formatConnection(e) {
	return e.description.length === 0 ? `- ${e.name}` : `- ${e.name}: ${e.description}`;
}
function isEmpty(e) {
	return e.kinds.length === 0 && e.connections.items.length === 0 && (e.subscriptions?.items ?? []).length === 0;
}
function parseListing(e) {
	if (e !== void 0) try {
		return JSON.parse(e);
	} catch {
		return;
	}
}
const catalog = {
	contribute: (e) => {
		let { step: t } = e;
		return t === void 0 ? {} : { arrange: (n) => {
			let r = once(async () => {
				let r = await n.tools();
				let i = callableOf({
					ctx: e.container,
					endsTurn: t.endsTurn,
					session: t.session,
					table: r
				});
				return {
					callable: i,
					offered: await offered(e, i),
					table: r
				};
			});
			return { tools: async () => {
				let { callable: t, offered: n, table: i } = await r();
				let a = [...catalogTools(t, n, {
					catalog: catalogAnnouncements(t),
					skills: {
						...dynamicSkillAnnouncements([...t.skills.values()].filter(({ source: e }) => e !== void 0), { skillRoot: modelSkillRootOf(e.container) }),
						...e.call?.skillCatalog === void 0 ? {} : changedSkillAnnouncements(e.call.skillCatalog, e.call.record)
					}
				})].filter(([e]) => !i.entries.has(e));
				return {
					...i,
					entries: new Map([...i.entries, ...a])
				};
			} };
		} };
	},
	id: `eve.catalog`,
	label: `eve's catalog tools`
};
async function offered(e, t) {
	let n = catalogReach(t);
	return union(n, (await e.keep((e, t) => {
		let r = union(n, t);
		return Object.values(r).includes(!0) ? { value: { ...r } } : null;
	}))?.value);
}
function union(e, t) {
	return {
		connections: e.connections || t?.connections === !0,
		searchableSkills: e.searchableSkills || t?.searchableSkills === !0,
		skills: e.skills || t?.skills === !0,
		subscriptions: e.subscriptions || t?.subscriptions === !0,
		tools: e.tools || t?.tools === !0
	};
}
const INSTRUCTIONS_BRAND = Symbol.for(`eve:instructions-brand`);
function isBrandedInstructionsEntry(e) {
	return typeof e == `object` && !!e && e[INSTRUCTIONS_BRAND] === !0;
}
function agentInstructionsOf(e) {
	let t = (e ?? []).filter((e) => e.role === `system` && e.content.trim().length > 0);
	if (t.length === 0) return;
	let n = t.length === 1 ? t[0] : void 0;
	let r = n !== void 0 && n.owner.kind !== `extension` ? n.name : `instructions`;
	return {
		content: t.map((e) => e.content).join(`

`).trim(),
		name: r
	};
}
function renderInstructionsBlock(e) {
	return `Instructions (${e.name})\n${e.content}`;
}
function createWorkspacePromptSection(e) {
	return e.rootEntries.length === 0 ? void 0 : [
		`Workspace`,
		`- You have access to authored files mounted at the workspace root for this run.`,
		"- The workspace root is the directory where `bash` commands start; `pwd` prints its absolute path.",
		`- Root entries under the workspace root:`,
		...e.rootEntries.map((e) => `  - ${e}`),
		"- For questions about workspace paths or file availability, verify with `bash` first using commands like `pwd`, `ls`, and `find`.",
		"- If the required `bash` verification fails, report that failure directly instead of answering from this overview.",
		"- Use the `bash` tool with `ls`, `find`, and `rg` to inspect deeper contents when needed.",
		`- Do not claim these files are unavailable unless a workspace or tool call actually fails.`
	].join(`
`);
}
const SANDBOX_TOOL_NAMES = /* @__PURE__ */ new Set([
	`bash`,
	`read_file`,
	`write_file`,
	`edit_file`,
	`glob`,
	`grep`
]);
const STATIC_WORKSPACE_ROOT_PROVIDERS = /* @__PURE__ */ new Set([
	`default`,
	`docker`,
	`just-bash`,
	`vercel`
]);
const instructions = {
	contribute: ({ container: e }) => ({
		announcements: () => Object.fromEntries(staticUserInstructions(e).map(({ content: e, key: t }) => [t, userInstruction(e, digestOf(e))])),
		system: () => {
			let t = agentInstructionsOf(compiledBundleOf(e)?.resolvedAgent.instructions);
			return [section(`eve.instructions`, t === void 0 ? `` : renderInstructionsBlock(t), { order: SECTION_ORDER.instructions })];
		}
	}),
	id: `eve.instructions`,
	label: `the agent's instructions`
};
const workspace = {
	contribute: (e) => ({ arrange: (t) => ({ system: async () => {
		let n = await t.system();
		let r = compiledBundleOf(e.container)?.turnAgent?.workspaceSpec;
		let i = r === void 0 ? void 0 : createWorkspacePromptSection(r);
		let a = [...(await t.tools()).entries.keys()].some((e) => SANDBOX_TOOL_NAMES.has(e)) ? await resolveWorkingDirectory(e) : void 0;
		let o = [...a === void 0 ? [] : [`Current working directory: ${a}`], ...i === void 0 ? [] : [i]];
		return o.length === 0 ? n : [...n, section(`eve.workspace`, o.join(`

`), { order: SECTION_ORDER.workspace })];
	} }) }),
	id: `eve.workspace`,
	label: `the agent's workspace`
};
async function resolveWorkingDirectory(e) {
	let t = owningSandboxProviderOf(e.container);
	if (t === void 0) return;
	if (STATIC_WORKSPACE_ROOT_PROVIDERS.has(t)) return "/workspace";
	if (t !== `host`) return;
	let n = await e.keep(async (t, n) => {
		if (typeof n == `string`) return { value: n };
		try {
			let t = await e.container.get(SandboxKey)?.get();
			return t == null ? null : { value: t.resolvePath(`.`) };
		} catch {
			return null;
		}
	});
	return typeof n?.value == `string` ? n.value : void 0;
}
function instructionsDefinition(e) {
	let t = `instructions:${e.slug}`;
	let n = authoredEvaluate(e.evaluate);
	return {
		contribute: (r) => {
			let kept = async () => await r.keep(async (t) => ({ value: instructionOf(e, await n(t)) }));
			return {
				announcements: async () => {
					let e = (await kept())?.value;
					if (e === void 0) return {};
					let n = e;
					return { [t]: userInstruction(n?.role === `user` ? n.content : void 0, digestOf(e)) };
				},
				system: async () => {
					let e = (await kept())?.value;
					return e?.role === `system` && e.content !== `` ? [section(t, e.content, {
						order: SECTION_ORDER.dynamicInstructions,
						part: `own`
					})] : [];
				}
			};
		},
		id: t,
		label: e.logicalPath
	};
}
function instructionOf(e, t) {
	if (t == null) return null;
	if (!isBrandedInstructionsEntry(t)) throw Error(`The dynamic instructions "${e.slug}" returned an unbranded value — wrap with defineInstructions().`);
	let n = normalizeInstructionsDefinition(t, `Expected dynamic instructions to match the public eve shape.`);
	let r = n.content.trim();
	return r.length === 0 ? null : {
		content: r,
		role: n.role ?? `system`
	};
}
function userInstruction(e, t) {
	return {
		initial: ``,
		kind: `context.instruction`,
		render: () => e,
		value: e === void 0 ? `` : t
	};
}
function staticUserInstructions(e) {
	return (compiledBundleOf(e)?.resolvedAgent.instructions ?? []).flatMap((e) => {
		let t = e.content.trim();
		return e.role === `user` && t.length > 0 ? [{
			content: t,
			key: `eve.instructions:${e.name}`
		}] : [];
	});
}
function agentDefinitionsOf(e) {
	let { files: t } = e;
	return [
		...t.hooks,
		...e.model,
		instructions,
		...e.instructions,
		workspace,
		connections,
		...e.connections,
		staticTools,
		...t.dynamicSubagents,
		...t.memory,
		...e.tools,
		...t.scheduleTools,
		...e.skills,
		skills,
		approvals,
		builtins,
		catalog,
		parentModel
	];
}
function settingsOf(e) {
	let t;
	return {
		compaction: {
			strategy: e.compactionStrategy === void 0 ? void 0 : compactionStrategy(e.compactionStrategy, `compactionStrategy`),
			model: e.compactionModel,
			thresholdPercent: e.compactionThresholdPercent
		},
		limits: {
			sessionTimeoutMs: e.sessionTimeoutMs,
			get sessionUsage() {
				return t ??= { limit: usageLimit(e.sessionUsage?.()) }, t.limit;
			}
		},
		modelCallsPerStep: e.modelCallsPerStep,
		reasoning: e.reasoning,
		retention: e.retention
	};
}
function usageLimit(e) {
	return e === !1 ? () => !1 : e;
}
function createSessionAgent(e) {
	let t;
	let n;
	let r;
	return {
		adapters: e.adapters,
		...e.compiled !== void 0 && { compiled: e.compiled },
		connections: e.connections,
		definitions: () => {
			if (r === void 0) {
				let t = e.contents().then(agentDefinitionsOf);
				r = t, t.catch(() => {
					r === t && (r = void 0);
				});
			}
			return r;
		},
		delegates: e.delegates,
		roster: e.roster,
		revision: e.revision,
		sandbox: e.sandbox,
		get id() {
			return e.id();
		},
		get name() {
			return e.name?.();
		},
		get nodeId() {
			return e.nodeId?.();
		},
		get reference() {
			return t ??= e.reference();
		},
		get settings() {
			return n ??= e.settings();
		}
	};
}
const log$3 = createLogger(`hooks`);
function queueCommands(e, t, n, r) {
	if (r.length === 0) return;
	let i = readDefinitionsState(e);
	let a = [...i.intents ?? []];
	let { continuation: o, sessionEnd: s } = i;
	let c = activeTurnIdOf(currentProjection(e));
	let l = !1;
	let queueTurnCancel = (e) => {
		c !== void 0 && i.cancelledTurnId !== c && (a.some((e) => e.type === `cancel` && e.turnId === c) || (a.push({
			occurrence: n,
			reactionId: t.id,
			type: `cancel`,
			...e !== void 0 && { reason: e },
			turnId: c
		}), l = !0));
	};
	for (let e of r) if (e.type === `end`) s === void 0 && (s = { hook: e.hook }, l = !0), o !== void 0 && (o = void 0, l = !0), queueTurnCancel(e.reason);
	else if (e.type === `continue`) {
		if (s !== void 0) continue;
		let t = o?.turnId === e.turnId ? o : void 0;
		o = {
			delivery: t === void 0 ? e.delivery : coalesceDeliveries([t.delivery, e.delivery]),
			turnId: e.turnId
		}, l = !0;
	} else queueTurnCancel(e.reason);
	if (l) {
		let { continuation: t, ...n } = i;
		writeDefinitionsState(e, {
			...n,
			intents: a,
			...o !== void 0 && { continuation: o },
			...s !== void 0 && { sessionEnd: s }
		});
	}
}
function takeIntents(e, t) {
	let n = readDefinitionsState(e);
	let r = (n.intents ?? []).filter(t);
	if (r.length === 0) return r;
	let i = (n.intents ?? []).filter((e) => !t(e));
	return writeDefinitionsState(e, {
		...n,
		intents: i
	}), r;
}
function reportEffectFailure(e, t, n, r) {
	let i = activeTurnIdOf(currentProjection(e));
	let a = toErrorMessage(n);
	let o = `${t.id.startsWith(`memory:`) ? `Memory` : `Hook`} "${t.label}"`;
	if (log$3.error(`${o} failed.`, {
		error: a,
		occurrence: r,
		turnId: i
	}), i === void 0) return;
	let s = readDefinitionsState(e);
	let c = s.intents ?? [];
	c.some((e) => e.type === `fail` && e.turnId === i) || writeDefinitionsState(e, {
		...s,
		intents: [...c, {
			occurrence: r ?? `fail:${i}`,
			reactionId: t.id,
			reason: `${o} failed: ${a}`,
			turnId: i,
			type: `fail`
		}]
	});
}
function takeTurnFailure(e) {
	let t = activeTurnIdOf(currentProjection(e));
	if (t === void 0) return;
	let [n] = takeIntents(e, (e) => e.type === `fail` && e.turnId === t);
	return n?.reason;
}
function latestTurn(e) {
	let t = e.session.latestTurnId;
	let n = t === void 0 ? void 0 : e.turns[t];
	return n === void 0 ? null : {
		id: n.turnId,
		input: turnInput(e, n),
		status: n.status
	};
}
function turnInput(e, t) {
	let n = `deliveryId` in t.cause ? t.cause.deliveryId : void 0;
	return Object.values(e.deliveries).filter((e) => e.turnId === t.turnId && e.parts !== void 0 && (e.deliveryId === n || e.introducedAt < t.introducedAt)).sort((e, t) => e.introducedAt - t.introducedAt).flatMap((e) => e.parts ?? []);
}
function channelOf(e) {
	let t = e.get(ChannelKey);
	let n = e.get(ChannelInstrumentationKey);
	return {
		continuationToken: e.get(ContinuationTokenKey),
		kind: normalizeInstrumentationChannelKind(n?.kind ?? (t === void 0 ? void 0 : getAdapterKind(t))),
		metadata: n?.metadata ?? {}
	};
}
function sessionFrameOf(e, t = {}) {
	let n = e.get(ConversationContextKey);
	let r = e.get(ParentSessionKey);
	let i = e.get(SteeredByKey);
	let a = t.view ?? currentView(e);
	let o = t.at ?? readDefinitionsState(e).at ?? a.session.startedAt;
	return {
		channel: channelOf(e),
		...n !== void 0 && { conversation: n },
		now: new Date(o ?? 0),
		session: {
			auth: {
				current: e.get(AuthKey) ?? null,
				initiator: e.get(InitiatorAuthKey) ?? null,
				...i !== void 0 && i.length > 0 && { steeredBy: i }
			},
			id: sessionIdOf(e),
			...r !== void 0 && { parent: r },
			predecessor: e.get(SessionPredecessorKey),
			schedule: readSessionSchedule(e)
		},
		turn: latestTurn(a),
		view: snapshotOf(a)
	};
}
const log$2 = createLogger(`definitions.memos`);
const RUNNING_GLOBAL_KEY = Symbol.for(`eve.reactions.memo-running`);
function keyOf(e, t, n) {
	let r = toJson(e ?? null, `"${t}": ${n} key`, { key: !0 });
	let i = Buffer.byteLength(canonicalJson(r));
	if (i > 65536) throw Error(`"${t}": ${n} received a ${Math.ceil(i / 1024)} KB key; a key is at most 64 KB. Key on an ID, such as a tenant or turn ID.`);
	return { digest: digestOf(r) };
}
function openMemos(e) {
	let t = {};
	let n = {};
	let r = 0;
	let use = (t, i) => {
		if (r += memoBytes({ [t]: i }), r > 4194304) throw Error(`"${e.label}": ctx.memo (key ${t}) brought this evaluation's memos to ${Math.ceil(r / 1024)} KB of JSON; one definition or hook keeps at most 4 MB, and every step of the session carries it. Memo once per collection rather than once per row or user-supplied value, and keep IDs rather than whole records.`);
		n[t] = i;
	};
	let i = /* @__PURE__ */ new Set();
	let a = !1;
	return {
		close: () => {
			a = !0;
		},
		memo: (async (n, r) => {
			assertCallable(e.label, `ctx.memo`, a, t);
			let { digest: o } = keyOf(n, e.label, `ctx.memo`);
			if (i.has(o)) throw Error(`"${e.label}" called ctx.memo twice with the same key (${o}) in one evaluation. Give each memo a distinct key, such as ["tables", ctx.session.id] and ["flags", ctx.turn?.id ?? null].`);
			i.add(o);
			let s = e.kept?.[o];
			if (s !== void 0) return use(o, s), cloneJson(s);
			if (e.restoring !== void 0) throw Error(`"${e.label}": ${e.restoring} (memo key ${o}).`);
			let c = {
				abortSignal: e.abortSignal,
				idempotencyKey: `${e.sessionId}:${e.scope}:memo:${o}`
			};
			let l = Date.now();
			let u = toJson(await withContextScopeValue(RUNNING_GLOBAL_KEY, t, () => r(c)) ?? null, `"${e.label}": ctx.memo (key ${o}) returned`);
			return assertResultSize(u, e.label, o), log$2.debug(`Ran a memo`, {
				durationMs: Date.now() - l,
				file: e.label,
				key: o,
				reason: e.afterDeployment === !0 ? `deployment change` : `new key`
			}), use(o, u), cloneJson(u);
		}),
		used: () => n
	};
}
function assertCallable(e, t, n, r) {
	if (contextScopeValue(RUNNING_GLOBAL_KEY) === r) throw Error(`"${e}" called ${t} inside a memo. Memos don't nest: call ${t} from the definition, and pass what the inner one needs from outside.`);
	if (n) throw Error(`"${e}" called ${t} after its evaluation settled. Await every ${t} before the function returns.`);
}
function assertResultSize(e, t, n) {
	let r = memoBytes(e);
	if (r > 1048576) throw Error(`"${t}": ctx.memo (key ${n}) returned ${Math.ceil(r / 1024)} KB of JSON; a memo result is at most 1 MB, and every step of the session carries it. Keep an ID, and fetch the rest where it's used.`);
}
function cloneJson(e) {
	return JSON.parse(JSON.stringify(e));
}
function toJson(e, t, n) {
	let visit = (e, r) => {
		if (e === null) return null;
		switch (typeof e) {
			case `string`:
			case `boolean`: return e;
			case `number`:
				if (Number.isFinite(e)) return e;
				throw notJson(t, String(e), r);
			case `object`: {
				if (Array.isArray(e)) return e.map((e, n) => {
					if (e === void 0) throw notJson(t, `undefined`, `${r}[${n}]`);
					return visit(e, `${r}[${n}]`);
				});
				let i = Object.getPrototypeOf(e);
				if (i !== Object.prototype && i !== null) throw notJson(t, e.constructor?.name ?? `object`, r);
				let a = {};
				for (let [i, o] of Object.entries(e)) {
					let e = /^[A-Za-z_$][\w$]*$/.test(i) ? `${r}.${i}` : `${r}[${JSON.stringify(i)}]`;
					if (o === void 0) {
						if (n?.key !== !0) continue;
						throw Error(`${t} has undefined at ${e}, which would share a memo with a key that leaves it out. Pass null for a missing value, such as \`tenantId ?? null\`.`);
					}
					a[i] = visit(o, e);
				}
				return a;
			}
			default: throw notJson(t, typeof e, r);
		}
	};
	return visit(e, `$`);
}
function notJson(e, t, n) {
	return Error(`${e} ${t} at ${n}. Memo keys and results must be JSON: return plain data, and build tools, clients, or dates from it outside the memo.`);
}
function hookDefinition(e) {
	let t = {
		id: `hook:${e.slug}`,
		label: e.logicalPath
	};
	return {
		...t,
		contribute: (n) => ({ effects: () => (n.commit?.written ?? []).flatMap(({ event: r, position: i, progress: a, view: o }) => {
			let { meta: s, ...c } = r;
			return (a ? [c.type] : [c.type, `*`]).flatMap((r) => {
				let a = e.events[r];
				return a === void 0 ? [] : [{
					id: t.id,
					run: () => runHandler({
						at: s?.at,
						commit: n.commit,
						ctx: n.container,
						event: c,
						handler: a,
						key: r,
						occurrence: `${i.line}.${i.index}`,
						position: i,
						definition: t,
						signal: n.signal,
						slug: e.slug,
						view: o
					})
				}];
			});
		}) })
	};
}
async function runHandler(e) {
	let { ctx: t, signal: n } = e;
	let { id: r, label: i } = e.definition;
	let a = buildCallbackContext();
	let o = sessionFrameOf(t, {
		at: e.at,
		view: e.view
	});
	let s = a.session.id;
	let c = `${s}:${r}:${e.occurrence}:${e.key}`;
	let l = `${r}#${e.key}`;
	let u = !1;
	let d = openMemos({
		abortSignal: n,
		afterDeployment: discardedByDeployment(t, l),
		kept: readDefinitionsState(t).memos?.[l],
		label: i,
		scope: l,
		sessionId: s
	});
	let f = [];
	let assertOpen = (e) => {
		if (u) throw Error(`Hook "${i}" called ctx.${e}() after its handler settled. Await the work that calls it before the handler returns.`);
	};
	let cancel = (e) => {
		assertOpen(`cancel`), f.push(e === void 0 ? { type: `cancel` } : {
			reason: e,
			type: `cancel`
		});
	};
	let end = (t) => {
		assertOpen(`end`), e.event.type !== `session.ended` && f.push(t === void 0 ? {
			hook: e.slug,
			type: `end`
		} : {
			hook: e.slug,
			reason: t,
			type: `end`
		});
	};
	let continueTurn = (n, a = {}) => {
		if (assertOpen(`continue`), normalizeMessage(n) === void 0) throw TypeError(`Hook "${i}" called ctx.continue() without a message.`);
		if (e.event.type !== `turn.settled`) return {
			queued: !1,
			reason: `not-settled`
		};
		let o = e.event.data;
		let c = readDefinitionsState(t);
		let l = o.outcome === `cancelled` && c.cancelledTurnId === o.turnId && c.cancelledBy === r;
		if (o.outcome !== `completed` && !l) return {
			queued: !1,
			reason: `not-completed`
		};
		let { turnId: u } = o;
		let d = [...f.flatMap((e) => e.type === `continue` && e.turnId === u ? [e.delivery] : []), ...c.continuation?.turnId === u ? [c.continuation.delivery] : []];
		return d.some(({ deliveryMetadata: t }) => t?.some((t) => t.hook === e.slug)) ? {
			queued: !1,
			reason: `already-queued`
		} : d.length > 0 && actsFor(t, d[0].auth) !== actsFor(t, a.auth) ? {
			queued: !1,
			reason: `auth-conflict`
		} : (f.push({
			delivery: hookDelivery(t, {
				...a,
				idempotencyKey: continuationKey(s, u),
				message: n,
				slug: e.slug
			}),
			turnId: u,
			type: `continue`
		}), { queued: !0 });
	};
	let p = {
		...a,
		...o,
		agent: agentOf(t),
		cancel,
		end,
		memo: d.memo,
		occurrence: {
			abortSignal: n,
			idempotencyKey: c
		},
		position: e.position,
		session: {
			...a.session,
			...o.session
		},
		...HOOK_CONTINUE_KEYS[e.key] === !0 && { continue: continueTurn }
	};
	try {
		await e.handler(e.event, p), keepMemos(t, l, d.used()), u = !0;
		let n = (e.event.type === `delivery.admitted` || e.event.type === `session.started`) && activeTurnIdOf(currentProjection(t)) === void 0 ? e.commit.cancelBeforeTurn : void 0;
		if (n === void 0) queueCommands(t, e.definition, c, f);
		else {
			let a = f.find((e) => e.type === `end`);
			if (a !== void 0) queueCommands(t, e.definition, c, [a]), n({
				hook: i,
				...a.reason !== void 0 && { reason: a.reason }
			});
			else if (e.event.type === `delivery.admitted`) {
				for (let a of f) if (a.type === `cancel`) {
					let o = e.commit.written.flatMap(({ event: e }) => e.type === `delivery.admitted` ? [e.data.deliveryId] : []);
					writeDefinitionsState(t, {
						...readDefinitionsState(t),
						cancelledOpening: {
							by: r,
							deliveryIds: o
						}
					}), n({
						hook: i,
						...a.reason !== void 0 && { reason: a.reason }
					});
				}
			}
		}
	} catch (n) {
		mergeMemos(t, l, d.used()), reportEffectFailure(t, e.definition, n, c);
	} finally {
		u = !0, d.close();
	}
}
function actsFor(e, t) {
	return principalOf$1(t === void 0 ? e.get(AuthKey) : t);
}
function agentOf(e) {
	let t = sessionAgent(e);
	return {
		name: t.id,
		nodeId: t.nodeId
	};
}
function hookDelivery(e, t) {
	let n = e.get(ChannelDeliveryKey);
	let r = n?.channelKind ?? e.get(ChannelInstrumentationKey)?.kind ?? getAdapterKind(e.require(ChannelKey));
	return {
		...t.auth !== void 0 && { auth: t.auth },
		deliveryMetadata: [{
			channelKind: r,
			channelName: n?.channelName ?? r,
			deliveryId: crypto.randomUUID(),
			hook: t.slug,
			payloadIndex: 0
		}],
		idempotencyKey: t.idempotencyKey,
		kind: `deliver`,
		payloads: [{
			...t.context !== void 0 && { context: t.context },
			message: serializeFilePartsInMessage(t.message)
		}],
		turnPolicy: `queue`
	};
}
function settleHookCommands(e, t, n) {
	actOnCancels(e, t, n.cancelTurn), dropYieldedContinuations(e, n.written);
}
function actOnCancels(e, t, n) {
	let r = activeTurnIdOf(currentProjection(e));
	takeIntents(e, (e) => (e.type === `cancel` || e.type === `fail`) && e.turnId !== r);
	let [i] = (readDefinitionsState(e).intents ?? []).filter((e) => e.type === `cancel`);
	if (i === void 0 || n === void 0) return;
	let a = t.find(({ id: e }) => e === i.reactionId)?.label ?? i.reactionId;
	takeIntents(e, (e) => e.type === `cancel`), writeDefinitionsState(e, {
		...readDefinitionsState(e),
		cancelledBy: i.reactionId,
		cancelledTurnId: i.turnId
	}), n({
		hook: a,
		...i.reason !== void 0 && { reason: i.reason }
	});
}
function dropYieldedContinuations(e, t) {
	let { continuation: n, ...r } = readDefinitionsState(e);
	if (n === void 0) return;
	let i = latestTurnIdOf(currentProjection(e));
	(r.sessionEnd !== void 0 || n.turnId !== i || t.some(({ event: e }) => stopsContinuations(e))) && writeDefinitionsState(e, r);
}
function stopsContinuations(e) {
	if (e.type === `context.settled`) return e.data.kind === `clear` && e.data.outcome === `completed`;
	if (e.type !== `delivery.admitted`) return !1;
	let { source: t } = e.data;
	return t !== void 0 && `control` in t && (t.control === `cancel` || t.control === `reset`);
}
function bindOpeningCancel(e, t) {
	let { cancelledOpening: n, ...r } = e;
	if (n === void 0) return e;
	let i = t.find(({ event: e }) => e.type === `turn.started`)?.event;
	if (i?.type !== `turn.started`) return e;
	let { cause: a, turnId: o } = i.data;
	return `deliveryId` in a && n.deliveryIds.includes(a.deliveryId) ? {
		...r,
		cancelledBy: n.by,
		cancelledTurnId: o
	} : r;
}
function isRemoteAgentDefinition(e) {
	return typeof e == `object` && !!e && e.kind === `remote`;
}
async function normalizeDynamicRemoteAgent(e) {
	let t = `Dynamic subagent "${e.name}" must return defineAgent(...), defineRemoteAgent(...), or null.`;
	let n = expectObjectRecord(e.value, t);
	if (expectOnlyKnownKeys(n, [
		`auth`,
		`description`,
		`forwardPrincipal`,
		`headers`,
		`kind`,
		`path`,
		`tool`,
		`url`
	], t), n.kind !== `remote`) throw Error(t);
	let r = await resolveUrl(n.url, t);
	let i = {};
	n.auth !== void 0 && (i.auth = expectFunction(n.auth, `${t} "auth" must be a function.`)), n.headers !== void 0 && (i.headers = typeof n.headers == `function` ? n.headers : getOptionalStringRecordProperty(n, `headers`, `${t} "headers" must be an object of string values or a function.`));
	let a = i.auth !== void 0 || i.headers !== void 0;
	let o = {
		description: expectString(n.description, t),
		path: n.path === void 0 ? "/eve/v1/session" : expectString(n.path, t),
		url: r
	};
	return n.forwardPrincipal !== void 0 && (o.forwardPrincipal = expectBoolean(n.forwardPrincipal, t)), n.tool !== void 0 && (o.tool = expectAgentToolExposure(n.tool, t)), a && (o.credentials = !0), a ? {
		config: o,
		credentials: i
	} : { config: o };
}
async function resolveUrl(e, t) {
	let n = typeof e == `function` ? await expectFunction(e, t)() : expectString(e, t);
	if (n.length === 0) throw Error(`${t} The "url" field must resolve to a non-empty string.`);
	return n;
}
function bindingOf(e, t) {
	let n = readDefinitionsState(e);
	let r = sessionFrameOf(e);
	let i = effectiveModelId(e);
	return {
		at: r.now.toISOString(),
		channel: structuredClone(r.channel),
		...r.conversation !== void 0 && { conversation: structuredClone(r.conversation) },
		memos: n.memos?.[`subagent:${t}`] ?? {},
		...i !== void 0 && { model: i },
		position: Math.max(0, sessionTables(r.view).position - 1),
		session: {
			auth: structuredClone(r.session.auth),
			id: e.get(SessionIdKey) ?? r.session.id,
			...r.session.parent !== void 0 && { parent: structuredClone(r.session.parent) },
			...r.session.predecessor !== void 0 && { predecessor: structuredClone(r.session.predecessor) },
			...r.session.schedule !== void 0 && { schedule: structuredClone(r.session.schedule) }
		}
	};
}
function subagentDefinition(e) {
	let t = `subagent:${e.nodeId}`;
	let n = authoredEvaluate(e.evaluate);
	return {
		contribute: (r) => ({ tools: async () => {
			let i = await r.keep(async (t) => {
				let r = await n(t);
				if (r == null) return null;
				let { credentials: i, selection: a } = await selectionOf(t.ctx, e, r);
				let o = parseJsonValue(JSON.parse(JSON.stringify(a)));
				return i === void 0 ? { value: o } : {
					live: i,
					value: o
				};
			});
			let a = subagentTool(r.container, t, i?.value ?? null);
			return { entries: new Map(a === void 0 ? [] : [[a.name, {
				definition: a,
				source: t
			}]]) };
		} }),
		id: t,
		label: e.logicalPath
	};
}
function readDynamicSubagentSelections(e) {
	let t = {};
	for (let { id: n, slot: r } of slotsOf(e, `subagent`)) {
		let i = slotValueOf(r.value);
		if (i === null) continue;
		let a = n.slice(9);
		t[a] = i.kind === `remote` && i.remoteAgent.credentials === !0 ? {
			...i,
			binding: bindingOf(e, a)
		} : i;
	}
	return t;
}
function subagentTool(e, t, n) {
	let r = slotValueOf(n);
	if (r !== null && (r.kind === `subagent` ? r.agentConfig.tool : r.remoteAgent.tool) !== !1) return {
		...createPreparedWorkflowToolHarnessDefinition(r.prepared),
		version: entryVersions(e, t)(n)
	};
}
async function selectionOf(e, t, n) {
	assertNotConnectionOwned({
		connectionNames: sessionConnectionNames(e),
		name: t.name,
		remedy: `Rename the subagent directory.`,
		subject: `Dynamic subagent`
	});
	let r = {
		logicalPath: t.logicalPath,
		name: t.name,
		nodeId: t.nodeId,
		sourceId: t.sourceId,
		sourceKind: t.sourceKind
	};
	if (isRemoteAgentDefinition(n)) {
		let { config: i, credentials: a } = await normalizeDynamicRemoteAgent({
			name: t.name,
			value: n
		});
		let o = t.tool === !1 ? {
			...i,
			tool: !1
		} : i;
		assertToolNameAvailable(e, t, o.tool);
		let s = {
			kind: `remote`,
			prepared: createPreparedRuntimeSubagentTool({
				...r,
				description: o.description,
				kind: `remote`,
				path: o.path,
				tool: o.tool,
				url: o.url
			}),
			remoteAgent: o
		};
		return a === void 0 ? { selection: s } : {
			credentials: a,
			selection: s
		};
	}
	let i = await normalizeDynamicSubagentAgentConfig({
		modelMetadata: requireCompiledBundle(e).modelMetadata,
		name: t.name,
		state: e,
		value: n
	});
	let a = t.tool === !1 ? {
		...i,
		tool: !1
	} : i;
	return assertToolNameAvailable(e, t, a.tool), { selection: {
		agentConfig: a,
		kind: `subagent`,
		prepared: createPreparedRuntimeSubagentTool({
			...r,
			description: a.description,
			kind: `subagent`,
			tool: a.tool
		})
	} };
}
function assertToolNameAvailable(e, t, n) {
	let r = eveNamespaceReservation(t.name);
	if (r !== void 0) throw Error(`Dynamic subagent "${t.name}" from "${t.logicalPath}" uses the reserved name "${t.name}". ${r}; rename the subagent.`);
	if (n !== !1 && compiledBundleOf(e)?.toolRegistry.toolsByName.has(t.name) === !0) throw Error(`Dynamic subagent "${t.name}" from "${t.logicalPath}" collides with the tool "${t.name}". Set the subagent's tool to false when that tool wraps it.`);
}
function compiledDelegates(e, t) {
	let n = /* @__PURE__ */ new Map();
	e.nodeId === void 0 && t.get(ParentSessionKey) === void 0 && n.set("agent", { description: e.resolvedAgent.config?.description ?? `` });
	for (let [t, r] of e.subagentRegistry.subagentsByName ?? []) {
		let e = r.definition.description;
		e !== void 0 && n.set(t, { description: e });
	}
	for (let e of Object.values(readDynamicSubagentSelections(t))) n.set(e.prepared.name, { description: e.kind === `subagent` ? e.agentConfig.description : e.remoteAgent.description });
	return Object.fromEntries(n);
}
const log$1 = createLogger(`execution.agent-target`);
function resolveAgentAction(e) {
	let t = findAgentDefinition(e.bundle, e.dynamicSelections, e.input.target);
	if (t === void 0) throw new NonRetryableError(`Agent target "${e.input.target}" is not available to this agent.`);
	let n = {
		callId: e.callId,
		description: t.description ?? ``,
		input: agentActionInput(e.input),
		name: t.name,
		nodeId: t.nodeId
	};
	return t.kind === `remote` ? {
		...n,
		kind: `remote-agent-call`,
		remoteAgentName: t.name
	} : {
		...n,
		kind: `subagent-call`,
		subagentName: t.name
	};
}
function remoteAgentNames(e, t) {
	let n = new Set(e.subagentRegistry.subagentsByName.keys());
	for (let e of Object.values(t)) e !== null && n.add(e.prepared.name);
	return [...n].filter((n) => findAgentDefinition(e, t, n)?.kind === `remote`);
}
function agentActionInput(e) {
	return {
		message: normalizeAgentMessage(e.message),
		...e.outputSchema !== void 0 && { outputSchema: e.outputSchema }
	};
}
function findAgentDefinition(e, t, n) {
	let r = e.subagentRegistry.subagentsByName.get(n);
	if (r !== void 0) return r.definition;
	let i = Object.values(t).find((e) => e !== null && e.prepared.name === n);
	if (i != null) return i.prepared;
	if (n === "agent" && e.nodeId === void 0) return {
		description: "Delegate an independent, self-contained subtask to a fresh copy of yourself sharing your tools and sandbox. Prefer doing routine file reads, targeted edits, and test runs directly; delegate only when isolated exploration or genuinely independent work saves effort. Specify the goal, expected output, and whether it may edit files (if so, give it a non-overlapping scope).",
		kind: `subagent`,
		name: "agent",
		nodeId: "__root__"
	};
}
function resolveAgentStartTarget(e) {
	let { action: t } = e;
	let n = e.bundle.subagentRegistry.subagentsByNodeId;
	let r = e.bundle.subagentRegistry.dynamicNodeIds.has(t.nodeId);
	let i = r ? e.dynamicSelections[t.nodeId] ?? void 0 : void 0;
	if (r && (i === void 0 || t.kind === `subagent-call` && i.kind !== `subagent` || t.kind === `remote-agent-call` && i.kind !== `remote`)) throw log$1.warn(`dynamic subagent call blocked after availability changed`, {
		callId: t.callId,
		nodeId: t.nodeId,
		subagentName: t.name
	}), new NonRetryableError(`Subagent "${t.name}" is not available in the current session context.`);
	if (isRecursiveAgentAction(t, n) && !e.isRootSession) throw log$1.warn(`recursive agent call blocked outside the root session`, {
		callId: t.callId,
		nodeId: t.nodeId,
		subagentName: t.subagentName
	}), new NonRetryableError(`The built-in "agent" tool is only available to the root session.`);
	if (t.kind === `remote-agent-call`) return {
		action: t,
		dynamicRemoteAgent: i?.kind === `remote` ? i.remoteAgent : void 0,
		kind: `remote`
	};
	let a = i?.kind === `subagent` ? i.agentConfig : void 0;
	let o = n.get(t.nodeId);
	let s = a?.description ?? (o?.definition.kind === `subagent` ? o.definition.description : void 0);
	return {
		action: t,
		dynamicSubagentAgentConfig: a,
		kind: `local`,
		source: s === void 0 ? { type: `runtime` } : {
			description: s,
			type: `local`
		}
	};
}
function isRecursiveAgentAction(e, t) {
	return e.kind === `subagent-call` && e.subagentName === "agent" && !t.has(e.nodeId);
}
async function loadAgentRoster(e) {
	return (await resolveSessionAgent(ownerReference(e))).roster(e.dynamicSelections);
}
function compiledAgentRoster(e, t) {
	return {
		childRuntime: (t, n) => e.compiledArtifactsSource.kind === `memory` ? e.agentGraph === void 0 ? {
			agentSessionRuntimeOverrides: n,
			compiledArtifactsSource: e.compiledArtifactsSource,
			dynamicSubagentAgentConfig: t.dynamicSubagentAgentConfig,
			nodeId: t.action.nodeId
		} : {
			agent: fromAgentGraph(e.agentGraph, { nodeId: t.action.nodeId }),
			agentSessionRuntimeOverrides: n,
			dynamicSubagentAgentConfig: t.dynamicSubagentAgentConfig
		} : {
			agentSessionRuntimeOverrides: n,
			compiledArtifactsSource: e.compiledArtifactsSource,
			dynamicSubagentAgentConfig: t.dynamicSubagentAgentConfig,
			nodeId: t.action.nodeId
		},
		graph: e.graph,
		remote: e.subagentRegistry,
		remoteAgentNames: () => remoteAgentNames(e, t),
		resolveAction: (n, r) => resolveAgentAction({
			bundle: e,
			callId: n,
			dynamicSelections: t,
			input: r
		}),
		async runtimeOverrides(t, n, r) {
			let i = await loadAgentModelsTool(e, r);
			if (i !== void 0) return { model: await resolveAgentToolModel(e, i, n) };
			try {
				return { model: (await resolveRuntimeModelSelection({
					durability: `durable`,
					modelMetadata: e.modelMetadata,
					selection: n
				})).reference };
			} catch (e) {
				throw e instanceof InvalidRuntimeModelSelectionError ? new NonRetryableError(`ctx.agent("${t}", { model }) could not resolve the model selection: ${toErrorMessage(e)}`) : e;
			}
		},
		startTarget: (n, r) => resolveAgentStartTarget({
			action: n,
			bundle: e,
			dynamicSelections: t,
			isRootSession: r
		})
	};
}
async function loadAgentModelsTool(e, t) {
	let n = t === void 0 ? void 0 : e.resolvedAgent.tools.find((e) => e.name === t);
	if (n?.behavior?.handling?.kind !== `workflow-tool`) return;
	let r = n.agentToolModels ?? (e.moduleMap === void 0 ? void 0 : readAgentToolModels(await loadResolvedModuleExport({
		definition: n,
		kindLabel: `tool`,
		moduleMap: e.moduleMap,
		nodeId: e.nodeId
	})));
	return r === void 0 ? void 0 : {
		definition: n,
		models: r
	};
}
async function resolveAgentToolModel(e, { definition: t, models: n }, r) {
	let i = typeof r == `string` ? n.get(r) : void 0;
	if (i === void 0) throw new NonRetryableError(`The "${t.name}" tool has no model ${JSON.stringify(r)}. Use one of its agent({ models }) keys, or omit model to use the current model.`);
	let a;
	try {
		({reference: a} = await resolveRuntimeModelSelection({
			durability: `live`,
			modelMetadata: e.modelMetadata,
			selection: i.selection
		}));
	} catch (e) {
		throw e instanceof InvalidRuntimeModelSelectionError ? new NonRetryableError(`The "${t.name}" tool could not resolve its model "${i.key}": ${toErrorMessage(e)}`) : e;
	}
	return typeof selectionModel(i.selection) == `string` ? a : {
		...a,
		source: {
			exportName: t.exportName,
			logicalPath: t.logicalPath,
			sourceId: t.sourceId,
			sourceKind: `module`
		},
		sourceModelOption: i.key
	};
}
function defaultNamespace(e) {
	let t = resolveVercelProjectIdFromEnvironment();
	if (t === void 0) return JSON.stringify([
		`eve-memory-default-namespace-v1`,
		`local`,
		createHash(`sha256`).update(e.appRoot).digest(`base64url`),
		e.node,
		e.slot
	]);
	let n = process.env.VERCEL_TARGET_ENV?.trim() || process.env.VERCEL_ENV?.trim() || `production`;
	let r = n === `preview` ? process.env.VERCEL_GIT_COMMIT_REF?.trim() || process.env.VERCEL_DEPLOYMENT_ID?.trim() || process.env.VERCEL_URL?.trim() || `unknown-preview` : null;
	let i = process.env["EVE_INTERNAL_AGENT_WORKSPACE_MEMBER"] === `1` ? normalizePublicRoutePrefix(process.env["EVE_PUBLIC_ROUTE_PREFIX"]) : void 0;
	return JSON.stringify([
		`eve-memory-default-namespace-v1`,
		`vercel`,
		t,
		n,
		r,
		...i === void 0 ? [] : [i],
		e.node,
		e.slot
	]);
}
const MEMORY_NAMESPACE_MAX_BYTES = 1024;
const MEMORY_SCOPE_COMPONENT_MAX_BYTES = 1024;
const MEMORY_CANONICAL_KEY_INPUT_MAX_BYTES = 4096;
const MEMORY_ITEM_ID_MAX_BYTES = 1024;
function createMemoryScope(e) {
	validateMemoryNamespace(e.namespace), validateMemoryScopeValue(e.scope);
	let t = encodeScalar(`namespace`, e.namespace);
	let n = encodeScope(e.scope);
	if (t.byteLength + n.byteLength > MEMORY_CANONICAL_KEY_INPUT_MAX_BYTES) throw Error(`Memory slot "${e.slot}" namespace and scope encoding exceeds ${MEMORY_CANONICAL_KEY_INPUT_MAX_BYTES} UTF-8 bytes.`);
	let r = digest(`memns1_`, t);
	let i = digest(`memscope1_`, n);
	let a = Buffer.concat([
		Buffer.from(`eve-memory-composite-v1\0`),
		lengthPrefix(Buffer.from(r)),
		lengthPrefix(Buffer.from(i))
	]);
	return Object.freeze({
		key: digest(`memscope1_`, a),
		namespace: e.namespace,
		value: Array.isArray(e.scope) ? Object.freeze([...e.scope]) : e.scope
	});
}
function validateMemoryRecallResult(e, t) {
	if (e == null) return [];
	if (typeof e != `object` || Array.isArray(e)) throw Error(`Memory slot "${t}" recall() must return { messages }, null, or undefined.`);
	let n = Object.keys(e).filter((e) => e !== `messages`);
	if (n.length > 0) throw Error(`Memory slot "${t}" recall() returned unknown key(s): ${n.join(`, `)}.`);
	if (!Array.isArray(e.messages)) throw Error(`Memory slot "${t}" recall().messages must be an array.`);
	let r = /* @__PURE__ */ new Set();
	return e.messages.map((e, n) => {
		if (typeof e != `object` || !e || Array.isArray(e)) throw Error(`Memory slot "${t}" recall message ${n} must be an object.`);
		let i = Object.keys(e).filter((e) => e !== `content` && e !== `id`);
		if (i.length > 0) throw Error(`Memory slot "${t}" recall message ${n} has unknown key(s): ${i.join(`, `)}.`);
		if (typeof e.content != `string` || e.content.trim().length === 0) throw Error(`Memory slot "${t}" recall message ${n} content must be non-blank.`);
		if (e.id === void 0) return Object.freeze({ content: e.content });
		if (typeof e.id != `string` || e.id.length === 0) throw Error(`Memory slot "${t}" recall message ${n} id must be non-empty.`);
		if (utf8Bytes(e.id) > MEMORY_ITEM_ID_MAX_BYTES) throw Error(`Memory slot "${t}" recall message ${n} id exceeds ${MEMORY_ITEM_ID_MAX_BYTES} UTF-8 bytes.`);
		if (r.has(e.id)) throw Error(`Memory slot "${t}" recall() returned duplicate id "${e.id}".`);
		return r.add(e.id), Object.freeze({
			content: e.content,
			itemKey: digest(`memitem1_`, encodeScalar(`item`, e.id))
		});
	});
}
function validateMemoryNamespace(e) {
	if (e.trim().length === 0) throw Error(`Memory namespace must be non-empty.`);
	if (utf8Bytes(e) > MEMORY_NAMESPACE_MAX_BYTES) throw Error(`Memory namespace exceeds ${MEMORY_NAMESPACE_MAX_BYTES} UTF-8 bytes.`);
}
function validateMemoryScopeValue(e) {
	let t = Array.isArray(e) ? e : [e];
	if (Array.isArray(e) && t.length > 16) throw Error(`Memory scope tuple exceeds 16 components.`);
	if (t.length === 0) throw Error(`Memory scope tuple must not be empty.`);
	for (let [e, n] of t.entries()) {
		if (typeof n != `string` || n.trim().length === 0) throw Error(`Memory scope component ${e} must be a non-empty string.`);
		if (utf8Bytes(n) > MEMORY_SCOPE_COMPONENT_MAX_BYTES) throw Error(`Memory scope component ${e} exceeds ${MEMORY_SCOPE_COMPONENT_MAX_BYTES} UTF-8 bytes.`);
	}
}
function encodeScope(e) {
	return typeof e == `string` ? encodeScalar(`scope-scalar`, e) : Buffer.concat([
		Buffer.from(`scope-tuple-v1\0`),
		uint32(e.length),
		...e.map((e) => lengthPrefix(Buffer.from(e, `utf8`)))
	]);
}
function encodeScalar(e, t) {
	return Buffer.concat([Buffer.from(`${e}-v1\0`), lengthPrefix(Buffer.from(t, `utf8`))]);
}
function lengthPrefix(e) {
	return Buffer.concat([uint32(e.byteLength), e]);
}
function uint32(e) {
	let t = Buffer.allocUnsafe(4);
	return t.writeUInt32BE(e), t;
}
function digest(e, t) {
	return `${e}${createHash(`sha256`).update(t).digest(`base64url`)}`;
}
function utf8Bytes(e) {
	return Buffer.byteLength(e, `utf8`);
}
const log = createLogger(`memory`);
const instrumentations = /* @__PURE__ */ new WeakMap();
function bindMemoryInstrumentation(e, t) {
	t === void 0 ? instrumentations.delete(e) : instrumentations.set(e, t);
}
function memoryDefinition(e) {
	let t = `memory:${e.slot}:recall`;
	let n = e.supersede === `append`;
	return {
		contribute: (r) => ({
			context: async () => {
				return (slotValueOf((await r.keep(async (t, r) => {
					let i = readDefinitionsState(t.ctx).latest;
					let a = i[`turn.started`] ?? null;
					if (a === null) return null;
					let o = i[`context.settled:clear`] ?? null;
					let s = t.session.auth.steeredBy;
					let c = await t.memo({
						cleared: o,
						principal: principalOf(t),
						turn: a,
						...s !== void 0 && s.length > 0 && { steeredBy: s }
					}, () => recallOnce(e, t, o));
					if (c === null) return null;
					let l = validateMemoryRecallResult(c.result, e.slot);
					let u = accumulate(r ?? null, c, l, n);
					return { value: u.batches.length === 0 ? null : parseJsonValue(u) };
				}))?.value)?.batches ?? []).flatMap(({ messages: t, turnId: r }) => t.map(({ content: t, id: i }) => ({
					message: createFrameworkUserMessage(`memory.load`, n && i !== void 0 ? `Memory record ${e.slot}/${i}. Use only the latest version of this record.\n\n${t}` : t),
					turnId: r
				})));
			},
			effects: () => [
				...committed(r, `context.started`).flatMap((t) => t.data.kind === `compaction` && e.provider.capture?.[`compaction.requested`] ? [{
					blocking: !0,
					id: `memory:${e.slot}:compaction`,
					run: () => captureBeforeCompaction(e, r, t)
				}] : []),
				...n && committed(r, `context.settled`).some(({ data: e }) => e.kind === `compaction` && e.outcome === `completed`) ? [{
					id: `memory:${e.slot}:prune`,
					run: async () => pruneRecalls(r.container, t)
				}] : [],
				...committed(r, `turn.settled`).flatMap((t) => t.data.outcome === `completed` && e.provider.capture?.[`turn.completed`] ? [{
					id: `memory:${e.slot}:capture`,
					run: () => captureTurn(e, r)
				}] : [])
			]
		}),
		id: t,
		label: e.logicalPath
	};
}
async function captureTurn(e, t) {
	let n = e.provider.capture[`turn.completed`];
	let r = t.container;
	let i = requireHistory(t.history, e.logicalPath);
	let a = activeTurn(i);
	let o = commitScopeContext(t);
	let s = await resolveTrackedMemoryScope(e, o);
	if (s === null || s.callerScoped && (o.session.auth.steeredBy ?? []).length > 0) return;
	let { scope: c } = s;
	let l = operationId(sessionIdOf(r), e.slot, `turn.completed`, a);
	try {
		await instrumentMemoryOperation(instrumentations.get(r), {
			idempotencyKey: l,
			operationName: `upsert_memory`,
			phase: `turn.completed`,
			slot: e.slot,
			storeId: c.key,
			turnId: a.id
		}, async () => (await n({
			...buildCallbackContext(),
			abortSignal: t.signal,
			memory: {
				scope: c,
				slot: e.slot
			},
			messages: i,
			operationId: l,
			turn: a
		}), { value: void 0 }));
	} catch (t) {
		log.error(`Completed-turn memory capture failed.`, {
			error: t,
			slot: e.slot
		});
	}
}
async function recallOnce(e, t, n) {
	let r = requireHistory(t.history, e.logicalPath);
	let i = activeTurn(r);
	let a = await resolveTrackedMemoryScope(e, t);
	if (a === null || a.callerScoped && (t.session.auth.steeredBy ?? []).length > 0) return null;
	let { scope: o } = a;
	let s = operationId(t.session.id, e.slot, `turn.started`, i);
	return {
		cleared: n,
		result: await instrumentMemoryOperation(instrumentations.get(t.ctx), {
			idempotencyKey: s,
			operationName: `search_memory`,
			phase: `turn.started`,
			slot: e.slot,
			storeId: o.key,
			turnId: i.id
		}, async () => {
			let n = await e.provider.recall[`turn.started`]({
				...buildCallbackContext(),
				abortSignal: t.abortSignal,
				memory: {
					scope: o,
					slot: e.slot
				},
				messages: r,
				operationId: s,
				turn: i
			});
			let a = (n?.messages ?? []).map((e) => e.id === void 0 ? { content: e.content } : {
				content: e.content,
				id: e.id
			});
			return {
				outputRecords: a,
				recordCount: a.length,
				value: n
			};
		}) ?? null,
		scope: o.key,
		turnId: i.id
	};
}
function commitScopeContext(e) {
	let t = buildCallbackContext();
	return {
		abortSignal: e.signal,
		channel: channelOf(e.container),
		...t.conversation !== void 0 && { conversation: t.conversation },
		ctx: e.container,
		session: {
			auth: t.session.auth,
			id: t.session.id
		}
	};
}
async function captureBeforeCompaction(e, t, n) {
	let r = e.provider.capture[`compaction.requested`];
	let i = t.container;
	try {
		let a = requireHistory(t.history, e.logicalPath);
		let o = commitScopeContext(t);
		let s = await resolveTrackedMemoryScope(e, o);
		if (s === null || s.callerScoped && (o.session.auth.steeredBy ?? []).length > 0) return;
		let { scope: c } = s;
		let l = n.data.turnId === void 0 ? null : activeTurn(a);
		let u = [
			`eve-memory-operation-v1`,
			sessionIdOf(i),
			`compaction.requested`,
			n.data.changeId,
			e.slot
		].join(`:`);
		await instrumentMemoryOperation(instrumentations.get(i), {
			idempotencyKey: u,
			operationName: `upsert_memory`,
			phase: `compaction.requested`,
			slot: e.slot,
			storeId: c.key,
			...l !== null && { turnId: l.id }
		}, async () => (await r({
			...buildCallbackContext(),
			abortSignal: t.signal,
			compaction: {
				modelId: i.get(SessionAgentKey)?.settings.compaction?.model?.id ?? effectiveModelId(i) ?? `unknown`,
				usageInputTokens: n.data.trigger?.inputTokens ?? null
			},
			memory: {
				scope: c,
				slot: e.slot
			},
			messages: a,
			operationId: u,
			turn: l
		}), { value: void 0 }));
	} catch (t) {
		throw log.error(`Memory capture before compaction failed; the compaction fails.`, {
			error: t,
			slot: e.slot
		}), t;
	}
}
function accumulate(e, t, n, r = !1) {
	let i = e;
	let a = i?.batches !== void 0 && i.cleared === t.cleared && i.scope === t.scope ? i.batches.filter(({ turnId: e }) => e !== t.turnId) : [];
	let o = /* @__PURE__ */ new Map();
	for (let e of a) for (let t of e.messages) t.id !== void 0 && o.set(t.id, t.content);
	let s = n.filter(({ content: e, itemKey: t }) => t === void 0 || o.get(t) !== e).map(({ content: e, itemKey: t }) => t === void 0 ? { content: e } : {
		content: e,
		id: t
	});
	return s.length > 0 && a.push({
		messages: s,
		turnId: t.turnId
	}), {
		batches: r ? a : latestBatches(a),
		cleared: t.cleared,
		scope: t.scope
	};
}
function latestBatches(e) {
	let t = /* @__PURE__ */ new Set();
	let n = [];
	for (let r = e.length - 1; r >= 0; r--) {
		let i = e[r];
		let a = i.messages.filter(({ id: e }) => e === void 0 || !t.has(e) && (t.add(e), !0));
		a.length > 0 && n.push({
			...i,
			messages: a
		});
	}
	return n.reverse();
}
function pruneRecalls(e, t) {
	let n = readSlot(e, t);
	if (n === void 0 || n.value === null) return;
	let r = slotValueOf(n.value);
	let i = parseJsonValue({
		...r,
		batches: latestBatches(r.batches)
	});
	let a = digestOf(i);
	a !== n.digest && writeSlot(e, t, {
		digest: a,
		since: readDefinitionsState(e).latest[`*`] ?? n.since,
		value: i
	});
}
async function resolveTrackedMemoryScope(e, t) {
	let { used: n, value: r } = typeof e.scope == `function` ? await trackPrincipalScope(() => e.scope({
		abortSignal: t.abortSignal,
		channel: t.channel,
		...t.conversation !== void 0 && { conversation: t.conversation },
		session: {
			auth: t.session.auth,
			id: t.session.id
		}
	})) : {
		used: !1,
		value: e.scope
	};
	if (r === null) return disabled(e.slot, `scope`);
	let i = {
		appRoot: compiledBundleOf(t.ctx)?.resolvedAgent.metadata.appRoot ?? ``,
		node: runtimeNodeId(t.ctx.get(SessionAgentKey) ?? {}),
		slot: e.slot
	};
	let a = e.namespace === void 0 ? defaultNamespace(i) : typeof e.namespace == `function` ? await e.namespace(i) : e.namespace;
	return a === null ? disabled(e.slot, `namespace`) : {
		callerScoped: n,
		scope: createMemoryScope({
			namespace: a,
			scope: r,
			slot: e.slot
		})
	};
}
function disabled(e, t) {
	return isEveDevEnvironment() && log.info(`Memory slot is disabled for this operation`, {
		resolver: t,
		slot: e
	}), null;
}
function principalOf(e) {
	return e.session.auth.current;
}
function activeTurn(e) {
	let t = currentProjection();
	let n = activeTurnIdOf(t) ?? latestTurnIdOf(t) ?? ``;
	let { sequence: r } = turnCoordinatesOf(t, n);
	let i = e.length;
	for (; i > 0 && e[i - 1].role !== `user`;) --i;
	let a = i;
	for (; a > 0 && e[a - 1].role === `user`;) --a;
	return Object.freeze({
		id: n,
		input: Object.freeze(e.slice(a, i)),
		sequence: r
	});
}
function operationId(e, t, n, r) {
	return [
		`eve-memory-operation-v1`,
		e,
		String(r.sequence),
		r.id.length === 0 ? `standalone` : r.id,
		n,
		t
	].join(`:`);
}
function memoryToolsDefinition(e) {
	return toolsDefinition({
		logicalPath: `tools/${e.slot}.ts`,
		slug: e.slot
	}, (t) => memoryTools(e, t));
}
async function memoryTools(e, t) {
	let { provider: n, slot: r } = e;
	if (n.tools === void 0) return null;
	let i = readDefinitionsState(t.ctx).latest[`turn.started`] ?? null;
	let a = t.session.auth.steeredBy;
	let o = await t.memo({
		principal: principalOf(t),
		turn: i,
		...a !== void 0 && a.length > 0 && { steeredBy: a }
	}, () => resolveTrackedMemoryScope(e, t));
	if (o === null) return null;
	let { callerScoped: s, scope: c } = o;
	let l = {
		abortSignal: t.abortSignal,
		channel: t.channel,
		memory: {
			scope: c,
			slot: r
		},
		session: t.session
	};
	t.conversation !== void 0 && (l.conversation = t.conversation);
	let u = await n.tools(l);
	if (u === null) return null;
	if (typeof u != `object` || Array.isArray(u)) throw Error(`Memory slot "${r}" provider.tools() must return a tool map or null.`);
	return Object.fromEntries(Object.entries(u).map(([t, n]) => {
		let i = `${r}__${t}`;
		if (!isBrandedToolEntry(n)) throw Error(`Memory provider tool "${i}" must be created with defineTool().`);
		let a = e.description === void 0 ? n.description : `${e.description}\n\n${n.description}`;
		return [i, {
			...n,
			description: a,
			execute(e, t) {
				if (s && steeredModelCall()) throw Error(turnSteeredMessage(`memory "${r}"`));
				return recordMemoryToolStore(c.key, r), n.execute(e, t);
			}
		}];
	}));
}
const agents = /* @__PURE__ */ new WeakMap();
const graphAgents = /* @__PURE__ */ new WeakMap();
const registeredWorkflowGraphs = /* @__PURE__ */ new WeakSet();
function registerGraphWorkflowTools(e) {
	if (registeredWorkflowGraphs.has(e)) return;
	registeredWorkflowGraphs.add(e);
	let t = [{
		node: e.root,
		nodeId: "__root__"
	}, ...[...e.nodesByNodeId.entries()].map(([e, t]) => ({
		node: t,
		nodeId: e
	}))];
	for (let { node: n, nodeId: r } of t) {
		let t = e.moduleMap?.nodes[r]?.modules;
		for (let e of n.toolRegistry.toolsByName.values()) {
			let n = e.prepared.behavior?.handling;
			if (n?.kind !== `dispatch` || n.target.kind !== `workflow-tool-call`) continue;
			let { entryPoint: r, workflowId: i } = n.target;
			let a = e.definition.workflowDefinition ?? t?.[e.prepared.sourceId]?.default ?? e.definition;
			if (!isWorkflowToolDefinition(a)) continue;
			let o = Reflect.get(a, r);
			typeof o == `function` && registerCodeWorkflow(i, o);
		}
	}
}
function fromAgentGraph(e, t = {}) {
	e.compiledArtifactsSource.kind === `memory` && registerGraphWorkflowTools(e);
	let n = `${t.nodeId ?? ``}\0${t.runtimeReferenceId ?? ``}`;
	let r = graphAgents.get(e);
	r === void 0 && (r = /* @__PURE__ */ new Map(), graphAgents.set(e, r));
	let i = r.get(n);
	if (i !== void 0) return i;
	let a = createSessionAgentFromBundle(createAgentNodeBundle(e, t.nodeId), e, t.runtimeReferenceId);
	return r.set(n, a), a;
}
function fromCompiledBundle(e) {
	let t = agents.get(e);
	if (t !== void 0) return t;
	let n = createSessionAgentFromBundle(e, e.agentGraph, void 0);
	return agents.set(e, n), n;
}
function createSessionAgentFromBundle(e, t, n) {
	let r = e.compiledArtifactsSource?.kind === `memory`;
	return createSessionAgent({
		adapters: e.adapterRegistry,
		compiled: e,
		connections: () => {
			let t = (e.node ?? e.graph.root).agent;
			if (t === void 0) return;
			let n = t.definitions.some(({ kind: e }) => e === `connection`);
			return t.connections.length === 0 && !n ? void 0 : t.connections;
		},
		contents: () => agentContentsOf(e),
		delegates: (t) => compiledDelegates(e, t),
		id: () => e.turnAgent.id,
		name: () => e.resolvedAgent.config?.name,
		nodeId: () => e.nodeId,
		reference: () => n === void 0 ? r ? {
			id: `graph:${t?.id ?? e.compiledArtifactsSource.id}:${e.nodeId ?? `__root__`}`,
			kind: `runtime`
		} : {
			kind: `bundle`,
			nodeId: e.nodeId,
			source: e.compiledArtifactsSource
		} : {
			id: n,
			kind: `runtime`
		},
		revision: async () => {
			let t = process.env.VERCEL_DEPLOYMENT_ID?.trim();
			return t ? `deployment:${t}` : await resolveRuntimeCompiledArtifactsVersionedCacheKey(e.compiledArtifactsSource);
		},
		roster: (t) => compiledAgentRoster(e, t),
		sandbox: async () => (await t?.prepareSandboxes?.(), {
			registry: (e.node ?? e.graph.root).sandboxRegistry,
			template: {
				...t !== void 0 && { appRoot: t.appRoot },
				compiledArtifactsSource: e.compiledArtifactsSource,
				...t?.sandboxPreparedArtifacts !== void 0 && { preparedArtifacts: t.sandboxPreparedArtifacts }
			}
		}),
		settings: () => compiledSettings(e)
	});
}
function compiledSettings(e) {
	let t = e.resolvedAgent.config;
	return settingsOf({
		compactionModel: e.turnAgent.compactionModel,
		compactionStrategy: t?.experimental?.compaction,
		compactionThresholdPercent: t?.compaction?.thresholdPercent,
		modelCallsPerStep: t?.experimental?.workflow?.modelCallsPerStep,
		reasoning: e.turnAgent.reasoning,
		retention: t?.experimental?.workflow?.retention,
		sessionTimeoutMs: t?.limits?.sessionTimeoutMs,
		sessionUsage: () => resolveSessionUsageLimit(e)
	});
}
async function agentContentsOf(e) {
	let t = e.resolvedAgent;
	let n = await loadModelDefinition(e);
	let r = agentModel(e);
	return {
		connections: declared(t, `connection`).map(connectionDefinition),
		files: {
			dynamicSubagents: e.subagentRegistry.dynamicResolvers.map(subagentDefinition),
			hooks: declared(t, `hook`).map(hookDefinition),
			memory: [...declared(t, `memory`).map(memoryDefinition), ...declared(t, `memory`).filter((e) => e.offersTools === !0).map(memoryToolsDefinition)],
			scheduleTools: scheduleToolsDefinitions(declared(t, `schedules`).filter((e) => e.offersTools === !0))
		},
		instructions: declared(t, `instructions`).map(instructionsDefinition),
		model: [r, n].filter((e) => e !== void 0),
		skills: declared(t, `skill`).map(skillDefinition),
		tools: declared(t, `tool`).map(toolDefinition)
	};
}
function scheduleToolsDefinitions(e) {
	let t = /* @__PURE__ */ new Map();
	let n = [];
	for (let r of e) {
		let e = scheduleCollectionToolSlot(r);
		let i = {
			logicalPath: `tools/${e}.ts`,
			slug: e
		};
		if (r.namedScope === void 0) {
			n.push(toolsDefinition(i, async () => {
				let { scheduleCollectionTools: e } = await import("./_41.mjs");
				return e(r.definition, r.name);
			}));
			continue;
		}
		let a = t.get(e);
		if (a !== void 0) {
			a.push(r);
			continue;
		}
		let o = [r];
		t.set(e, o), n.push(toolsDefinition(i, async () => {
			let { scheduleScopesTools: t } = await import("./_41.mjs");
			return t(o.map((e) => ({
				collection: e.name,
				definition: e.definition,
				scope: e.namedScope.name,
				description: e.namedScope.description
			})), e);
		}));
	}
	return n;
}
export { ConnectionRegistryImpl, ConnectionRegistryKey, DEFAULT_SESSION_USAGE_LIMIT, DefinitionsStateKey, INSTRUCTIONS_BRAND, MCP_SERIALIZER, McpConnectionClient, ResumeSignInKey, ToolStubPlaybackKey, admitAnswers, agentContentsOf, announcedKind, answerFromText, appendTaskContext, applyEndingSignIns, approvalMemory, approvedClearance, askApprovals, askRecheckedApprovals, assertUniqueCoordinationCallIds, batchCall, batchMessages, bindMemoryInstrumentation, bindOpeningCancel, buildStepCatalog, callProgress, callRequested, callSettledFrom, callSignInsSettledCommit, callStarted, callsBackFor, cancel, cancelTask, changedSinceOffered, changedToolMessage, channelEventKey, channelOf, checkEventInput, checkResponders, checkSessionUsageLimit, checkToolCallInput, clear, clearLive, clearQueuedClientContext, clearQueuedInput, clearedByAttempt, closestEventsHint, collectProgramWorkflowCalls, collectPromotedTasks, collectWorkflowCalls, compactInput, complete, completeSignIn, connectionToolOutputSchema, controlDeliveryFor, controlled, createPreparedWorkflowToolHarnessDefinition, createRuntimeActionRequestFromToolCall, createRuntimeToolResultFromMessagePart, createRuntimeToolResultFromStepResult, createRuntimeToolResultFromToolError, createRuntimeToolResultFromValue, createToolExecuteWithAuth, createToolResultMessagePartFromToolError, createWorkflowToolHarnessDefinition, deliver, deliveryIdempotencyKey, digestOf, discardAttempt, discardedByDeployment, dispatch, endContinuation, endTask, entryVersions, executeWithToolStub, fail, failedCall, findTask, finishRun, finishTaskRun, forgetFinishedRuns, forgetSessionLive, fromAgentGraph, fromCompiledBundle, hasConnectionApproval, hasDeliverableParentContent, hasWorkflowAdmission, historyCallNames, interruptedAttemptNote, interruptedProgramCall, isActiveTaskRun, isCancelledTaskRun, isEmptyInput, isMcpContentBlockList, isPendingApprovalsNotice, isProgramCall, isProgramTool, isStaleRelayedOrBudgetAnswer, isSteeringDelivery, isTaskAvailable, isToolResultError, isWorkflowTool, join, keepMemos, latestTurn, liveRuns, loadAgentRoster, markTaskRunStarted, matchSignIns, mergeMemos, mintClearance, newProgram, normalizeDynamicRemoteAgent, normalizeSkillPackage, normalizeToolJsonOutput, openDeferredApprovals, openIdempotencyKey, openLimit, openMemos, ownCallbacks, programAsContinuation, programCallId, programCallKind, programEntry, programInputIssue, programOf, programResultOf, programSearch, programsOf, queueInput, readDefinitionsState, readDynamicSubagentSelections, readEventCatalog, readHttpStatus, readLive, readSlot, readTaskTable, receive, recordMissingFinalOutputRetry, recordTaskCall, recordTaskRun, recordTaskRunUsage, relay, relayedMirror, removeTask, reportEffectFailure, requestLimit, requireClearance, requireSignIn, resolveConnectionAuthorization, resolveTextInput, resolveToolCallInputObject, resolveTypedApproval, responsePolicyRequestIds, routeAnswer, runnableCalls, runnableProgram, runtimeResultCalls, saveContinuations, sessionFrameOf, sessionIdOf, settle, settleApprovals, settleHookCommands, settleLimit, settleRemainingTaskCalls, settleSignIns, settleTask, settleTaskCalls, signInsAnswered, signInsEnded, skillLoadProvenance, slotsOf, splitProgramAgentInput, staleRelayedAnswerReason, startDispatchedCalls, startTask, staticUserInstructions, stepCallIds, stepCallsBack, stopInterruptedSteps, suspendStep, takeDeferredMessage, takeTaskResults, takeTurnFailure, toEntryStep, toEntryStream, toJsonValue$1 as toJsonValue, toolCallModelOutput, toolModelOutputContext, turnInputOnly, unavailableToolMessage, visibleSkillNotice, weighResponders, withOwnOutputs, withResult, withSettledCall, withdrawSignIns, withdrawUnavailable, withoutModelOutput, withoutResponses, withoutSettledInput, withoutTurnInput, workingTaskIds, writeDefinitionsState, writeLive, writeSlot, writeTaskTable };
