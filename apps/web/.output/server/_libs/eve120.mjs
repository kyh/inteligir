import { createLogger } from "./eve11.mjs";
import { attachClientContext, attachInputText, defaultDeliverResult, getKnownByteLength, readClientContext, readInputText, removedEventKeyMessage } from "./eve15.mjs";
import { currentView } from "./eve45.mjs";
import { buildCallbackContext, snapshotOf } from "./eve105.mjs";
const agentInfoRouteResponseKey = `__eveAgentInfoRouteResponse`;
const homeRouteMetadataKey = `__eveHomeRouteMetadata`;
const routeChannelNameKey = `__eveRouteChannelName`;
const remoteAgentStreamHeadersResolverKey = `__eveRemoteAgentStreamHeadersResolver`;
const routeSessionCreatorKey = `__eveRouteSessionCreator`;
const skillFileSourceKey = `__eveSkillFileSource`;
function attachRouteChannelName(e, t) {
	let n = e;
	return n[routeChannelNameKey] = t, e;
}
function attachAgentInfoRouteResponse(e, t) {
	let n = e;
	return n[agentInfoRouteResponseKey] = t, e;
}
function readAgentInfoRouteResponse(e) {
	return e[agentInfoRouteResponseKey];
}
function attachHomeRouteMetadata(e, t) {
	let n = e;
	return n[homeRouteMetadataKey] = t, e;
}
function readHomeRouteMetadata(e) {
	return e[homeRouteMetadataKey];
}
function attachRouteSessionCreator(e, t) {
	let n = e;
	return n[routeSessionCreatorKey] = t, e;
}
function readRouteSessionCreator(e) {
	return e[routeSessionCreatorKey];
}
function attachRemoteAgentStreamHeadersResolver(e, t) {
	let n = e;
	return n[remoteAgentStreamHeadersResolverKey] = t, e;
}
function readRemoteAgentStreamHeadersResolver(e) {
	return e[remoteAgentStreamHeadersResolverKey];
}
function attachSkillFileSource(e, t) {
	let n = e;
	return n[skillFileSourceKey] = t, e;
}
const DEFAULT_UPLOAD_POLICY = Object.freeze({
	allowedMediaTypes: `*`,
	maxBytes: 26214400
});
function mergeUploadPolicy(e, t = DEFAULT_UPLOAD_POLICY) {
	if (e === `disabled`) return `disabled`;
	if (e === void 0) return t;
	let n = e.maxBytes ?? t.maxBytes;
	let r = e.allowedMediaTypes ?? t.allowedMediaTypes;
	if (n < 0 || !Number.isFinite(n)) throw RangeError(`UploadPolicy.maxBytes must be a non-negative finite number. Received: ${String(n)}.`);
	return {
		allowedMediaTypes: r,
		maxBytes: n
	};
}
function isMediaTypeAllowed(e, t) {
	if (t === `disabled`) return !1;
	if (t.allowedMediaTypes === `*`) return !0;
	let n = e.toLowerCase();
	for (let e of t.allowedMediaTypes) {
		let t = e.toLowerCase();
		if (t === n) return !0;
		if (t.endsWith(`/*`)) {
			let e = t.slice(0, -1);
			if (n.startsWith(e)) return !0;
		}
	}
	return !1;
}
function evaluateFilePart(e, t) {
	if (t === `disabled` || !isMediaTypeAllowed(e.mediaType, t)) {
		let n = {
			allowedMediaTypes: t === `disabled` || t.allowedMediaTypes === `*` ? [] : [...t.allowedMediaTypes],
			kind: `disallowed-media-type`,
			mediaType: e.mediaType
		};
		return e.filename === void 0 ? n : {
			...n,
			filename: e.filename
		};
	}
	let n = getKnownByteLength(e.data);
	if (n !== null && n > t.maxBytes) {
		let r = {
			byteLength: n,
			kind: `too-large`,
			limit: t.maxBytes,
			mediaType: e.mediaType
		};
		return e.filename === void 0 ? r : {
			...r,
			filename: e.filename
		};
	}
	return null;
}
function collectUploadPolicyViolations(e, t) {
	if (typeof e == `string`) return [];
	let n = [];
	for (let r of e) {
		if (r.type !== `file`) continue;
		let e = evaluateFilePart(r, t);
		e !== null && n.push(e);
	}
	return n;
}
function formatUploadPolicyViolation(e) {
	let t = e.filename ?? e.mediaType;
	if (e.kind === `too-large`) return `${t} (${e.byteLength} bytes) exceeds the ${e.limit}-byte upload limit.`;
	let n = e.allowedMediaTypes.length > 0 ? ` Allowed: ${e.allowedMediaTypes.join(`, `)}.` : ``;
	return `${t} has media type "${e.mediaType}" which is not allowed by this route.${n}`;
}
const log = createLogger(`channel.background-work`);
function createBackgroundWork(e = {}) {
	let t = [];
	let n = !1;
	return {
		waitUntilFor: (r) => (i) => {
			let a = {
				eventType: r,
				settled: !1
			};
			let o = Promise.resolve(i).then(() => {
				a.settled = !0;
			}, (t) => {
				a.settled = !0, log.error(`a channel event handler's waitUntil work failed`, {
					...e,
					eventType: r,
					error: t
				});
			});
			n ? log.warn(`a channel event handler called waitUntil after its step ended; eve won't wait for it`, {
				...e,
				eventType: r
			}) : t.push({
				work: a,
				done: o
			});
		},
		async settle(n = 3e4) {
			if (t.length === 0) return !1;
			let r;
			let i = new Promise((e) => {
				r = setTimeout(() => e(`expired`), n);
			});
			try {
				for (; t.length > 0;) {
					let r = t;
					if (t = [], await Promise.race([Promise.all(r.map(({ done: e }) => e)), i]) !== `expired`) continue;
					let a = [...r, ...t].filter(({ work: e }) => !e.settled);
					t = [], log.warn(`channel event handlers' waitUntil work didn't settle in time; the step goes on without it`, {
						...e,
						eventTypes: [...new Set(a.map(({ work: e }) => e.eventType))],
						timeoutMs: n
					});
					break;
				}
			} finally {
				clearTimeout(r);
			}
			return !0;
		},
		close() {
			n = !0;
		}
	};
}
const authoringEventTypes = `session.started,session.ended,delivery.admitted,delivery.consumed,delivery.settled,turn.started,turn.paused,turn.settled,model.requested,model.started,model.retried,model.settled,content.delta,content.completed,call.input,call.requested,call.started,call.progress,call.settled,usage.recorded,context.started,context.settled,interaction.opened,interaction.settled,response.submitted,response.admitted,response.settled,child.opened,task.ended,task.started`.split(`,`);
function normalizeChannelCors(e) {
	if (e === void 0 || e === !1) return;
	if (e === !0) return {};
	if (typeof e != `object` || !e || Array.isArray(e)) throw Error(`Expected channel cors to be a boolean or a serializable CORS options object.`);
	assertSupportedCorsKeys(e);
	let t = {};
	if (e.origin !== void 0 && (t.origin = normalizeOrigin(e.origin)), e.methods !== void 0 && (t.methods = normalizeWildcardOrStringList(e.methods, `methods`)), e.allowHeaders !== void 0 && (t.allowHeaders = normalizeWildcardOrStringList(e.allowHeaders, `allowHeaders`)), e.exposeHeaders !== void 0 && (t.exposeHeaders = normalizeWildcardOrStringList(e.exposeHeaders, `exposeHeaders`)), e.credentials !== void 0) {
		if (typeof e.credentials != `boolean`) throw Error(`Expected channel cors.credentials to be a boolean.`);
		t.credentials = e.credentials;
	}
	return e.maxAge !== void 0 && (t.maxAge = normalizeMaxAge(e.maxAge)), e.preflight !== void 0 && (t.preflight = normalizePreflight(e.preflight)), t;
}
const SUPPORTED_CORS_KEYS = /* @__PURE__ */ new Set([
	`origin`,
	`methods`,
	`allowHeaders`,
	`exposeHeaders`,
	`credentials`,
	`maxAge`,
	`preflight`
]);
const RENAMED_CORS_KEYS = {
	allowedHeaders: `allowHeaders`,
	exposedHeaders: `exposeHeaders`,
	preflightStatus: `preflight.statusCode`
};
function assertSupportedCorsKeys(e) {
	for (let t of Object.keys(e)) {
		if (SUPPORTED_CORS_KEYS.has(t)) continue;
		let e = Object.hasOwn(RENAMED_CORS_KEYS, t) ? RENAMED_CORS_KEYS[t] : void 0;
		throw Error(e === void 0 ? `Unknown channel cors option "${t}". Supported options: ${[...SUPPORTED_CORS_KEYS].join(`, `)}.` : `The channel cors option "${t}" is no longer supported. Use "${e}".`);
	}
}
function normalizeOrigin(e) {
	if (e === `*` || e === `null`) return e;
	if (typeof e == `string` && e.length > 0) return [e];
	if (!Array.isArray(e)) throw Error(`Expected channel cors.origin to be a non-empty origin string or an array of origins.`);
	return e.map((e) => {
		if (typeof e != `string` || e.length === 0) throw Error(`Expected channel cors.origin entries to be non-empty strings.`);
		return e;
	});
}
function normalizeWildcardOrStringList(e, t) {
	if (e === `*`) return e;
	if (!Array.isArray(e)) throw Error(`Expected channel cors.${t} to be "*" or an array of strings.`);
	return e.map((e) => {
		if (typeof e != `string` || e.length === 0) throw Error(`Expected channel cors.${t} entries to be non-empty strings.`);
		return e;
	});
}
function normalizeMaxAge(e) {
	if (e === !1) return !1;
	if (typeof e == `number`) {
		if (!Number.isFinite(e) || e < 0) throw Error(`Expected channel cors.maxAge to be a non-negative finite number.`);
		return String(e);
	}
	if (typeof e == `string` && e.length > 0) return e;
	throw Error(`Expected channel cors.maxAge to be false, a string, or a number.`);
}
function normalizePreflight(e) {
	if (typeof e != `object` || !e || Array.isArray(e)) throw Error(`Expected channel cors.preflight to be an object.`);
	let t = e.statusCode;
	if (t === void 0) return {};
	if (!Number.isInteger(t) || t < 100 || t > 599) throw Error(`Expected channel cors.preflight.statusCode to be an HTTP status code.`);
	return { statusCode: t };
}
function defineChannel(e) {
	let t = buildAdapter(e);
	let n = normalizeChannelCors(e.cors);
	let r = e.experimental?.subscriptions;
	if (r !== void 0 && typeof r.catalog != `function` && !Array.isArray(r.catalog)) throw Error("experimental.subscriptions requires `catalog`, a list of the events the channel emits or a function that returns it.");
	return {
		__kind: "eve:channel",
		routes: e.routes,
		adapter: t,
		cors: n,
		receive: e.receive,
		turnPolicy: e.turnPolicy,
		onEvent: e.experimental?.subscriptions?.onEvent,
		onSubscribe: e.experimental?.subscriptions?.onSubscribe,
		catalog: e.experimental?.subscriptions?.catalog
	};
}
const eventTypes = [...authoringEventTypes, `committed`];
function buildAdapter(e) {
	let t = e.state != null;
	let n = e.context != null;
	let r = e.fetchFile !== void 0;
	let i = e.metadata;
	let a = i !== void 0;
	let o = e.audience;
	let s = e.space;
	let c = e.uploadPolicy === void 0 ? void 0 : mergeUploadPolicy(e.uploadPolicy);
	let l = t || n || a || c !== void 0 || e.deliver !== void 0;
	let u = {};
	let d = !1;
	let f = e.events;
	for (let e of Object.keys(f ?? {})) {
		let t = removedEventKeyMessage(e);
		if (t !== void 0) throw Error(`A channel handles ${t}`);
	}
	for (let e of eventTypes) {
		let t = f?.[e];
		t && (d = !0, u[e] = (e, n) => {
			let { session: r, continuation: i, position: a, scope: o, view: s, waitUntil: c, ...l } = n;
			let u = {
				...l,
				get continuation() {
					return n.continuation;
				}
			};
			let d = createBackgroundWork();
			let f = {
				...buildCallbackContext(),
				channel: u,
				position: a ?? {
					index: 0,
					line: 0
				},
				view: snapshotOf(s ?? currentView()),
				waitUntil: c ?? d.waitUntilFor(e.type)
			};
			let p = t(e, f);
			return c === void 0 ? (async () => {
				try {
					await p;
				} finally {
					await d.settle(), d.close();
				}
			})() : p;
		});
	}
	let p = {};
	o !== void 0 && (p.audience = o), s !== void 0 && (p.space = s);
	let m = o !== void 0 || s !== void 0;
	return !l && !d && !r ? {
		kind: "http",
		...m && { instrumentation: p }
	} : {
		kind: `defineChannel`,
		state: t ? { ...e.state } : {},
		fetchFile: e.fetchFile,
		uploadPolicy: c,
		instrumentation: i === void 0 && !m ? void 0 : {
			...p,
			...i !== void 0 && { metadata(e) {
				let { audience: t, ...n } = i(e);
				return n;
			} }
		},
		createAdapterContext(t) {
			let r = t.state;
			let i = {
				session: t.session,
				get continuation() {
					return t.continuation;
				}
			};
			return {
				...n ? e.context(r, i) : {},
				state: r,
				ctx: t.ctx,
				session: i.session,
				get continuation() {
					return i.continuation;
				}
			};
		},
		async deliver(t, n) {
			let r = readInputText(t);
			let i = await e.deliver?.(r === void 0 ? t : {
				...t,
				answerText: r
			}, n);
			let a = defaultDeliverResult(i ?? t);
			if (a !== void 0) return attachClientContext(attachInputText(a, i?.answerText ?? r), readClientContext(t));
		},
		...u
	};
}
export { DEFAULT_UPLOAD_POLICY, attachAgentInfoRouteResponse, attachHomeRouteMetadata, attachRemoteAgentStreamHeadersResolver, attachRouteChannelName, attachRouteSessionCreator, attachSkillFileSource, collectUploadPolicyViolations, createBackgroundWork, defineChannel, formatUploadPolicyViolation, isMediaTypeAllowed, mergeUploadPolicy, readAgentInfoRouteResponse, readHomeRouteMetadata, readRemoteAgentStreamHeadersResolver, readRouteSessionCreator };
