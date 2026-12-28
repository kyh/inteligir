import { aiSdkCapture, createGatewayTraceContextHeaders, ensureAiSdkWarningLogger, ensureOtelIntegration, getRegisteredTelemetryIntegrations, isConnectionAuthorizationFailedError, readConversationId, resolveInstrumentationTraceDecision, resolveTraceRootSessionId } from "./eve12.mjs";
import { AuthKey, ChannelDeliveryKey, ChannelInstrumentationKey, ContextKey, ConversationIdKey, InitiatorAuthKey, OtelTraceEnabledKey, ParentSessionKey, ParentTraceContextKey, SessionTraceSeedKey, contextStorage } from "./eve14.mjs";
import { B, b, createLogger, formatError, p, recordErrorOnSpan } from "./eve11.mjs";
import { ConversationContextKey, actionIdempotencyKey, applyLiveDeliveryAudienceCeiling, attemptIdempotencyKey, channelDeliveryIdempotencyKey, defaultContentCapture, formatTraceContentCeiling, getInstrumentationRuntime, inputIdempotencyKey, instrumentationPrincipal, instrumentationScope, intersectInstrumentationDecisions, isSampledTrace, modelCallIdempotencyKey, normalizeChannelAudience, normalizeInstrumentationChannelKind, readForwardedTraceAssertion, readInstrumentationDecision, readSessionTraceDecision, resolveConversationContext, resolveTracePolicy, resolveTracePolicyDecision, sessionIdempotencyKey, shouldCaptureInstrumentationContent, structuralProviderMetadata, toolCallIdempotencyKey, traceContentCeilingToDecision, turnIdempotencyKey, turnScope } from "./eve15.mjs";
import "./eve9.mjs";
import { readInstrumentationSessionContext } from "./eve19.mjs";
import { isPlainRecord, isThenable } from "./eve6.mjs";
import { parseJsonObject, parseJsonValue } from "./eve16.mjs";
import { $, $t, G, y } from "./eve8.mjs";
import { l } from "./eve7.mjs";
import { S, b as b$1, g as g$1, h, m, p as p$1, v as v$1, x, y as y$1 } from "./eve42.mjs";
import { callRun, copyView, foldReceivedEvent, isTerminalType, runTurn } from "./eve17.mjs";
import { askedCall, decidingAnswer, responderOf } from "./eve18.mjs";
import { cascade, currentView, enteredView, eventsOf } from "./eve45.mjs";
import { createMemoryInstrumentation } from "./eve46.mjs";
import { resolveInstrumentationEnvironment } from "./eve2.mjs";
import n from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
function resolveInstrumentationProjection(e) {
	let { invoke: t, log: n, source: r } = e;
	let i;
	try {
		i = t();
	} catch (e) {
		n.warn(`ignoring instrumentation projection after projector failure`, {
			error: formatError(e),
			source: r
		});
		return;
	}
	if (isThenable(i)) n.warn(`ignoring instrumentation projection because it returned a Promise`, { source: r }), Promise.resolve(i).catch((e) => {
		n.warn(`ignored instrumentation projection Promise rejected`, {
			error: formatError(e),
			source: r
		});
	});
	else if (i !== void 0) {
		if (!isPlainRecord(i)) n.warn(`ignoring instrumentation projection because it is not a record`, { source: r });
		else try {
			return parseJsonObject(i);
		} catch (e) {
			n.warn(`ignoring instrumentation projection because it is outside the JSON contract`, {
				error: formatError(e),
				source: r
			});
			return;
		}
	}
}
const log$2 = createLogger(`harness.instrumentation-runtime-context`);
function snapshotInstrumentationRuntimeContext(e) {
	let t = e?.get(AuthKey) ?? null;
	return {
		channel: snapshotForInstrumentation(e?.get(ChannelInstrumentationKey), `channel.instrumentation`),
		currentAuth: snapshotForInstrumentation(t, `session.auth.current`) ?? null,
		initiatorAuth: snapshotForInstrumentation(e?.get(InitiatorAuthKey) ?? t, `session.auth.initiator`) ?? null,
		parent: snapshotForInstrumentation(e?.get(ParentSessionKey), `session.parent`)
	};
}
function buildTelemetryRuntimeContext(e) {
	if (e.providerResolvers !== void 0 && e.providerResolvers.length > 0) {
		if (e.emissionState.runId === void 0) log$2.warn(`cannot resolve instrumentation context without a model run`);
		else return {
			...resolveProviderRuntimeContext(e),
			"eve.environment": e.environment
		};
	}
}
function buildInstrumentationModelStartedInput(e) {
	let t = e.context ?? snapshotInstrumentationRuntimeContext(contextStorage.getStore());
	let n = t.channel;
	return {
		channel: {
			kind: normalizeInstrumentationChannelKind(n?.kind),
			metadata: snapshotForInstrumentation(n?.metadata, `channel.metadata`) ?? {}
		},
		modelInput: e.capturesContent ? snapshotForInstrumentation(e.modelInput, `modelInput`) ?? {
			instructions: void 0,
			messages: []
		} : {
			instructions: void 0,
			messages: []
		},
		session: {
			auth: projectSessionAuth(t),
			id: e.session.sessionId,
			parent: t.parent
		},
		run: {
			id: e.emissionState.runId,
			attempt: e.attempt
		},
		turn: e.emissionState.turnId === void 0 ? void 0 : {
			id: e.emissionState.turnId,
			sequence: e.emissionState.sequence
		}
	};
}
function filterAuthoredRuntimeContext(e, t) {
	let n = {};
	for (let [r, i] of Object.entries(e)) r.startsWith(`eve.`) ? log$2.warn(`ignoring reserved instrumentation runtime context key`, {
		key: r,
		source: t
	}) : n[r] = i;
	return Object.keys(n).length > 0 ? n : void 0;
}
function resolveProviderRuntimeContext(e) {
	let t = e.providerResolvers;
	if (t === void 0 || t.length === 0) return;
	let n = {};
	let r = !1;
	for (let i of t) {
		let t = `provider.runtimeContext`;
		let a = resolveInstrumentationProjection({
			invoke: () => {
				let t = buildInstrumentationModelStartedInput(e);
				return i(t);
			},
			log: log$2,
			source: t
		});
		if (a === void 0) continue;
		let o = filterAuthoredRuntimeContext(a, t);
		o !== void 0 && (Object.assign(n, o), r = !0);
	}
	return r ? n : void 0;
}
function projectSessionAuth(e) {
	return {
		current: e.currentAuth,
		initiator: e.initiatorAuth
	};
}
function snapshotForInstrumentation(e, t) {
	if (e !== void 0) try {
		return parseJsonValue(e);
	} catch (e) {
		log$2.warn(`dropping non-serializable instrumentation snapshot`, {
			error: formatError(e),
			source: t
		});
		return;
	}
}
var SeverityNumber;
(function(e) {
	e[e.UNSPECIFIED = 0] = `UNSPECIFIED`, e[e.TRACE = 1] = `TRACE`, e[e.TRACE2 = 2] = `TRACE2`, e[e.TRACE3 = 3] = `TRACE3`, e[e.TRACE4 = 4] = `TRACE4`, e[e.DEBUG = 5] = `DEBUG`, e[e.DEBUG2 = 6] = `DEBUG2`, e[e.DEBUG3 = 7] = `DEBUG3`, e[e.DEBUG4 = 8] = `DEBUG4`, e[e.INFO = 9] = `INFO`, e[e.INFO2 = 10] = `INFO2`, e[e.INFO3 = 11] = `INFO3`, e[e.INFO4 = 12] = `INFO4`, e[e.WARN = 13] = `WARN`, e[e.WARN2 = 14] = `WARN2`, e[e.WARN3 = 15] = `WARN3`, e[e.WARN4 = 16] = `WARN4`, e[e.ERROR = 17] = `ERROR`, e[e.ERROR2 = 18] = `ERROR2`, e[e.ERROR3 = 19] = `ERROR3`, e[e.ERROR4 = 20] = `ERROR4`, e[e.FATAL = 21] = `FATAL`, e[e.FATAL2 = 22] = `FATAL2`, e[e.FATAL3 = 23] = `FATAL3`, e[e.FATAL4 = 24] = `FATAL4`;
})(SeverityNumber ||= {});
var NoopLogger = class {
	emit(e) {}
	enabled() {
		return !1;
	}
};
const NOOP_LOGGER = new NoopLogger();
function createNoopLogger() {
	return NOOP_LOGGER;
}
const GLOBAL_LOGS_API_KEY = Symbol.for(`io.opentelemetry.js.api.logs`);
const _global = globalThis;
function makeGetter(e, r, a) {
	return (o) => o === e ? r : a;
}
var NoopLoggerProvider = class {
	getLogger(e, r, a) {
		return new NoopLogger();
	}
};
const NOOP_LOGGER_PROVIDER = new NoopLoggerProvider();
var ProxyLogger = class {
	constructor(e, r, a, o) {
		this._provider = e, this.name = r, this.version = a, this.options = o;
	}
	emit(e) {
		this._getLogger().emit(e);
	}
	enabled(e) {
		return this._getLogger().enabled(e);
	}
	_getLogger() {
		if (this._delegate) return this._delegate;
		let e = this._provider._getDelegateLogger(this.name, this.version, this.options);
		return e ? (this._delegate = e, this._delegate) : NOOP_LOGGER;
	}
};
var ProxyLoggerProvider = class {
	getLogger(e, r, a) {
		var o;
		return this._getDelegateLogger(e, r, a) ?? new ProxyLogger(this, e, r, a);
	}
	_getDelegate() {
		var e;
		return this._delegate ?? NOOP_LOGGER_PROVIDER;
	}
	_setDelegate(e) {
		this._delegate = e;
	}
	_getDelegateLogger(e, r, a) {
		var o;
		return this._delegate?.getLogger(e, r, a);
	}
};
var LogsAPI = class e {
	constructor() {
		this._proxyLoggerProvider = new ProxyLoggerProvider();
	}
	static getInstance() {
		return this._instance ||= new e(), this._instance;
	}
	setGlobalLoggerProvider(e) {
		return _global[GLOBAL_LOGS_API_KEY] ? this.getLoggerProvider() : (_global[GLOBAL_LOGS_API_KEY] = makeGetter(1, e, NOOP_LOGGER_PROVIDER), this._proxyLoggerProvider._setDelegate(e), e);
	}
	getLoggerProvider() {
		var e, r;
		return _global[GLOBAL_LOGS_API_KEY]?.call(_global, 1) ?? this._proxyLoggerProvider;
	}
	getLogger(e, r, a) {
		return this.getLoggerProvider().getLogger(e, r, a);
	}
	disable() {
		delete _global[GLOBAL_LOGS_API_KEY], this._proxyLoggerProvider = new ProxyLoggerProvider();
	}
};
var esm_exports = l({
	SeverityNumber: () => SeverityNumber,
	createNoopLogger: () => createNoopLogger,
	logs: () => logs
});
const logs = LogsAPI.getInstance();
const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = n.dirname(__filename);
var Mr = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.isTracingSuppressed = e.unsuppressTracing = e.suppressTracing = void 0;
	var r = (0, (S(), b$1(x)).createContextKey)(`OpenTelemetry SDK Context Key SUPPRESS_TRACING`);
	function a(e) {
		return e.setValue(r, !0);
	}
	e.suppressTracing = a;
	function o(e) {
		return e.deleteValue(r);
	}
	e.unsuppressTracing = o;
	function c(e) {
		return e.getValue(r) === !0;
	}
	e.isTracingSuppressed = c;
});
var Ei = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.BAGGAGE_MAX_TOTAL_LENGTH = e.BAGGAGE_MAX_PER_NAME_VALUE_PAIRS = e.BAGGAGE_MAX_NAME_VALUE_PAIRS = e.BAGGAGE_HEADER = e.BAGGAGE_ITEMS_SEPARATOR = e.BAGGAGE_PROPERTIES_SEPARATOR = e.BAGGAGE_KEY_PAIR_SEPARATOR = void 0, e.BAGGAGE_KEY_PAIR_SEPARATOR = `=`, e.BAGGAGE_PROPERTIES_SEPARATOR = `;`, e.BAGGAGE_ITEMS_SEPARATOR = `,`, e.BAGGAGE_HEADER = `baggage`, e.BAGGAGE_MAX_NAME_VALUE_PAIRS = 180, e.BAGGAGE_MAX_PER_NAME_VALUE_PAIRS = 4096, e.BAGGAGE_MAX_TOTAL_LENGTH = 8192;
});
var Ti = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.parseKeyPairsIntoRecord = e.parsePairKeyValue = e.getKeyPairs = e.serializeKeyPairs = void 0;
	var r = (S(), b$1(x)), a = Ei();
	function o(e) {
		return e.reduce((e, r) => {
			let o = `${e}${e === `` ? `` : a.BAGGAGE_ITEMS_SEPARATOR}${r}`;
			return o.length > a.BAGGAGE_MAX_TOTAL_LENGTH ? e : o;
		}, ``);
	}
	e.serializeKeyPairs = o;
	function c(e) {
		return e.getAllEntries().map(([e, r]) => {
			let o = `${encodeURIComponent(e)}=${encodeURIComponent(r.value)}`;
			return r.metadata !== void 0 && (o += a.BAGGAGE_PROPERTIES_SEPARATOR + r.metadata.toString()), o;
		});
	}
	e.getKeyPairs = c;
	function u(e) {
		if (!e) return;
		let o = e.indexOf(a.BAGGAGE_PROPERTIES_SEPARATOR), c = o === -1 ? e : e.substring(0, o), u = c.indexOf(a.BAGGAGE_KEY_PAIR_SEPARATOR);
		if (u <= 0) return;
		let d = c.substring(0, u).trim(), f = c.substring(u + 1).trim();
		if (!d || !f) return;
		let p, m;
		try {
			p = decodeURIComponent(d), m = decodeURIComponent(f);
		} catch {
			return;
		}
		let h;
		if (o !== -1 && o < e.length - 1) {
			let a = e.substring(o + 1);
			h = (0, r.baggageEntryMetadataFromString)(a);
		}
		return {
			key: p,
			value: m,
			metadata: h
		};
	}
	e.parsePairKeyValue = u;
	function d(e) {
		let r = {};
		return typeof e == `string` && e.length > 0 && e.split(a.BAGGAGE_ITEMS_SEPARATOR).forEach((e) => {
			let a = u(e);
			a !== void 0 && a.value.length > 0 && (r[a.key] = a.value);
		}), r;
	}
	e.parseKeyPairsIntoRecord = d;
});
var Hu = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.W3CBaggagePropagator = void 0;
	var r = (S(), b$1(x)), a = Mr(), o = Ei(), c = Ti();
	e.W3CBaggagePropagator = class {
		inject(e, u, d) {
			let f = r.propagation.getBaggage(e);
			if (!f || (0, a.isTracingSuppressed)(e)) return;
			let p = (0, c.getKeyPairs)(f).filter((e) => e.length <= o.BAGGAGE_MAX_PER_NAME_VALUE_PAIRS).slice(0, o.BAGGAGE_MAX_NAME_VALUE_PAIRS), m = (0, c.serializeKeyPairs)(p);
			m.length > 0 && d.set(u, o.BAGGAGE_HEADER, m);
		}
		extract(e, a, u) {
			let d = u.get(a, o.BAGGAGE_HEADER), f = Array.isArray(d) ? d.join(o.BAGGAGE_ITEMS_SEPARATOR) : d;
			if (!f) return e;
			let p = {};
			return f.length === 0 || (f.split(o.BAGGAGE_ITEMS_SEPARATOR).forEach((e) => {
				let r = (0, c.parsePairKeyValue)(e);
				if (r) {
					let e = { value: r.value };
					r.metadata && (e.metadata = r.metadata), p[r.key] = e;
				}
			}), Object.entries(p).length === 0) ? e : r.propagation.setBaggage(e, r.propagation.createBaggage(p));
		}
		fields() {
			return [o.BAGGAGE_HEADER];
		}
	};
});
var Fu = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.AnchoredClock = void 0, e.AnchoredClock = class {
		_monotonicClock;
		_epochMillis;
		_performanceMillis;
		constructor(e, r) {
			this._monotonicClock = r, this._epochMillis = e.now(), this._performanceMillis = r.now();
		}
		now() {
			let e = this._monotonicClock.now() - this._performanceMillis;
			return this._epochMillis + e;
		}
	};
});
var $u = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.isAttributeValue = e.isAttributeKey = e.sanitizeAttributes = void 0;
	var r = (S(), b$1(x));
	function a(e) {
		let a = {};
		if (typeof e != `object` || !e) return a;
		for (let u in e) {
			if (!Object.prototype.hasOwnProperty.call(e, u)) continue;
			if (!o(u)) {
				r.diag.warn(`Invalid attribute key: ${u}`);
				continue;
			}
			let d = e[u];
			c(d) ? a[u] = Array.isArray(d) ? d.slice() : d : r.diag.warn(`Invalid attribute value set for key: ${u}`);
		}
		return a;
	}
	e.sanitizeAttributes = a;
	function o(e) {
		return typeof e == `string` && e !== ``;
	}
	e.isAttributeKey = o;
	function c(e) {
		return e == null ? !0 : Array.isArray(e) ? u(e) : d(typeof e);
	}
	e.isAttributeValue = c;
	function u(e) {
		let r;
		for (let a of e) {
			if (a == null) continue;
			let e = typeof a;
			if (e !== r) {
				if (!r) {
					if (d(e)) {
						r = e;
						continue;
					}
					return !1;
				}
				return !1;
			}
		}
		return !0;
	}
	function d(e) {
		switch (e) {
			case `number`:
			case `boolean`:
			case `string`: return !0;
		}
		return !1;
	}
});
var fi = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.loggingErrorHandler = void 0;
	var r = (S(), b$1(x));
	function a() {
		return (e) => {
			r.diag.error(o(e));
		};
	}
	e.loggingErrorHandler = a;
	function o(e) {
		return typeof e == `string` ? e : JSON.stringify(c(e));
	}
	function c(e) {
		let r = {}, a = e;
		for (; a !== null;) Object.getOwnPropertyNames(a).forEach((e) => {
			if (r[e]) return;
			let o = a[e];
			o && (r[e] = String(o));
		}), a = Object.getPrototypeOf(a);
		return r;
	}
});
var Wu = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.globalErrorHandler = e.setGlobalErrorHandler = void 0;
	var r = (0, fi().loggingErrorHandler)();
	function a(e) {
		r = e;
	}
	e.setGlobalErrorHandler = a;
	function o(e) {
		try {
			r(e);
		} catch {}
	}
	e.globalErrorHandler = o;
});
var Ju = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.getStringListFromEnv = e.getBooleanFromEnv = e.getStringFromEnv = e.getNumberFromEnv = void 0;
	var r = (S(), b$1(x)), a = p$1(`util`);
	function o(e) {
		let o = process.env[e];
		if (o == null || o.trim() === ``) return;
		let c = Number(o);
		if (isNaN(c)) r.diag.warn(`Unknown value ${(0, a.inspect)(o)} for ${e}, expected a number, using defaults`);
		else return c;
	}
	e.getNumberFromEnv = o;
	function c(e) {
		let r = process.env[e];
		if (r != null && r.trim() !== ``) return r;
	}
	e.getStringFromEnv = c;
	function u(e) {
		let o = process.env[e]?.trim().toLowerCase();
		return o == null || o === `` ? !1 : o === `true` || (o === `false` || r.diag.warn(`Unknown value ${(0, a.inspect)(o)} for ${e}, expected 'true' or 'false', falling back to 'false' (default)`), !1);
	}
	e.getBooleanFromEnv = u;
	function d(e) {
		return c(e)?.split(`,`).map((e) => e.trim()).filter((e) => e !== ``);
	}
	e.getStringListFromEnv = d;
});
var Zu = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e._globalThis = void 0, e._globalThis = globalThis;
});
var e_ = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.VERSION = void 0, e.VERSION = `2.3.0`;
});
function V(e) {
	let r = {}, a = e.length;
	for (let o = 0; o < a; o++) {
		let a = e[o];
		a && (r[String(a).toUpperCase().replace(/[-.]/g, `_`)] = a);
	}
	return r;
}
var hi = m(() => {});
var t_;
var r_;
var n_;
var o_;
var s_;
var i_;
var a_;
var c_;
var u_;
var __;
var l_;
var E_;
var T_;
var p_;
var d_;
var S_;
var A_;
var f_;
var h_;
var m_;
var g_;
var R_;
var O_;
var P_;
var M_;
var N_;
var C_;
var L_;
var I_;
var b_;
var y_;
var x_;
var D_;
var v_;
var U_;
var w_;
var V_;
var B_;
var G_;
var H_;
var F_;
var q_;
var j_;
var k_;
var Y_;
var $_;
var K_;
var W_;
var z_;
var X_;
var Q_;
var J_;
var Z_;
var el;
var tl;
var rl;
var nl;
var ol;
var sl;
var il;
var al;
var cl;
var ul;
var _l;
var ll;
var El;
var Tl;
var pl;
var dl;
var Sl;
var Al;
var fl;
var hl;
var ml;
var gl;
var Rl;
var Ol;
var Pl;
var Ml;
var Nl;
var Cl;
var Ll;
var Il;
var bl;
var yl;
var xl;
var Dl;
var vl;
var Ul;
var wl;
var Vl;
var Bl;
var Gl;
var Hl;
var Fl;
var ql;
var jl;
var kl;
var Yl;
var $l;
var Kl;
var Wl;
var zl;
var Xl;
var Ql;
var Jl;
var Zl;
var eE;
var tE;
var rE;
var nE;
var oE;
var sE;
var iE;
var aE;
var cE;
var uE;
var _E;
var lE;
var EE;
var TE;
var pE;
var dE;
var SE;
var AE;
var fE;
var hE;
var mE;
var rP;
var nP;
var oP;
var sP;
var iP;
var aP;
var cP;
var uP;
var _P;
var lP;
var EP;
var TP;
var pP;
var dP;
var SP;
var AP;
var fP;
var hP;
var mP;
var gP;
var RP;
var OP;
var PP;
var MP;
var NP;
var CP;
var LP;
var IP;
var bP;
var yP;
var xP;
var DP;
var vP;
var UP;
var wP;
var VP;
var BP;
var GP;
var HP;
var FP;
var qP;
var jP;
var kP;
var YP;
var $P;
var KP;
var WP;
var zP;
var XP;
var QP;
var JP;
var ZP;
var eM;
var tM;
var rM;
var nM;
var oM;
var sM;
var iM;
var aM;
var cM;
var uM;
var _M;
var lM;
var EM;
var TM;
var pM;
var dM;
var SM;
var AM;
var fM;
var hM;
var mM;
var gM;
var RM;
var OM;
var PM;
var MM;
var NM;
var CM;
var LM;
var IM;
var bM;
var yM;
var xM;
var DM;
var vM;
var UM;
var wM;
var VM;
var BM;
var GM;
var HM;
var FM;
var qM;
var jM;
var kM;
var YM;
var $M;
var KM;
var WM;
var zM;
var XM;
var QM;
var JM;
var ZM;
var eN;
var tN;
var rN;
var nN;
var oN;
var sN;
var iN;
var aN;
var cN;
var uN;
var _N;
var lN;
var EN;
var TN;
var pN;
var dN;
var SN;
var AN;
var fN;
var hN;
var mN;
var gN;
var RN;
var gE;
var RE;
var OE;
var PE;
var ME;
var NE;
var CE;
var LE;
var IE;
var bE;
var yE;
var xE;
var DE;
var vE;
var UE;
var wE;
var VE;
var BE;
var GE;
var HE;
var FE;
var qE;
var jE;
var kE;
var YE;
var $E;
var KE;
var WE;
var zE;
var XE;
var QE;
var JE;
var ZE;
var eT;
var tT;
var rT;
var nT;
var oT;
var sT;
var iT;
var aT;
var cT;
var uT;
var _T;
var lT;
var ET;
var TT;
var ON;
var PN;
var MN;
var NN;
var CN;
var LN;
var IN;
var bN;
var yN;
var xN;
var DN;
var vN;
var UN;
var wN;
var VN;
var BN;
var GN;
var HN;
var FN;
var qN;
var jN;
var kN;
var YN;
var $N;
var KN;
var WN;
var zN;
var XN;
var QN;
var JN;
var ZN;
var eC;
var tC;
var rC;
var nC;
var oC;
var sC;
var iC;
var aC;
var cC;
var uC;
var _C;
var lC;
var EC;
var TC;
var pC;
var dC;
var SC;
var pT;
var dT;
var ST;
var AT;
var fT;
var hT;
var mT;
var gT;
var RT;
var OT;
var PT;
var AC;
var fC;
var hC;
var mC;
var gC;
var RC;
var OC;
var PC;
var MC;
var NC;
var CC;
var LC;
var MT;
var NT;
var CT;
var LT;
var IT;
var IC;
var bC;
var yC;
var xC;
var DC;
var vC;
var bT;
var yT;
var xT;
var UC;
var wC;
var VC;
var BC;
var DT;
var vT;
var UT;
var wT;
var GC;
var HC;
var FC;
var qC;
var jC;
var VT;
var BT;
var GT;
var HT;
var FT;
var qT;
var jT;
var kC;
var YC;
var $C;
var KC;
var WC;
var zC;
var XC;
var QC;
var kT;
var YT;
var $T;
var KT;
var WT;
var JC;
var ZC;
var eL;
var tL;
var rL;
var nL;
var zT;
var XT;
var QT;
var JT;
var ZT;
var ep;
var tp;
var rp;
var np;
var op;
var sp;
var ip;
var ap;
var cp;
var up;
var _p;
var lp;
var Ep;
var Tp;
var pp;
var dp;
var oL;
var sL;
var iL;
var aL;
var cL;
var uL;
var _L;
var lL;
var EL;
var TL;
var pL;
var dL;
var SL;
var AL;
var fL;
var hL;
var mL;
var gL;
var RL;
var OL;
var PL;
var ML;
var Sp;
var Ap;
var fp;
var hp;
var mp;
var NL;
var CL;
var LL;
var IL;
var bL;
var yL;
var gp;
var Rp;
var xL;
var DL;
var vL;
var Op;
var Pp;
var UL;
var wL;
var VL;
var Mp;
var Np;
var Cp;
var Lp;
var Ip;
var bp;
var yp;
var xp;
var Dp;
var vp;
var Up;
var wp;
var Vp;
var Bp;
var Gp;
var Hp;
var Fp;
var BL;
var GL;
var HL;
var FL;
var qL;
var jL;
var kL;
var YL;
var $L;
var KL;
var WL;
var zL;
var XL;
var QL;
var JL;
var ZL;
var eI;
var tI;
var qp;
var jp;
var rI;
var nI;
var oI;
var kp = m(() => {
	hi(), t_ = `aws.lambda.invoked_arn`, r_ = `db.system`, n_ = `db.connection_string`, o_ = `db.user`, s_ = `db.jdbc.driver_classname`, i_ = `db.name`, a_ = `db.statement`, c_ = `db.operation`, u_ = `db.mssql.instance_name`, __ = `db.cassandra.keyspace`, l_ = `db.cassandra.page_size`, E_ = `db.cassandra.consistency_level`, T_ = `db.cassandra.table`, p_ = `db.cassandra.idempotence`, d_ = `db.cassandra.speculative_execution_count`, S_ = `db.cassandra.coordinator.id`, A_ = `db.cassandra.coordinator.dc`, f_ = `db.hbase.namespace`, h_ = `db.redis.database_index`, m_ = `db.mongodb.collection`, g_ = `db.sql.table`, R_ = `exception.type`, O_ = `exception.message`, P_ = `exception.stacktrace`, M_ = `exception.escaped`, N_ = `faas.trigger`, C_ = `faas.execution`, L_ = `faas.document.collection`, I_ = `faas.document.operation`, b_ = `faas.document.time`, y_ = `faas.document.name`, x_ = `faas.time`, D_ = `faas.cron`, v_ = `faas.coldstart`, U_ = `faas.invoked_name`, w_ = `faas.invoked_provider`, V_ = `faas.invoked_region`, B_ = `net.transport`, G_ = `net.peer.ip`, H_ = `net.peer.port`, F_ = `net.peer.name`, q_ = `net.host.ip`, j_ = `net.host.port`, k_ = `net.host.name`, Y_ = `net.host.connection.type`, $_ = `net.host.connection.subtype`, K_ = `net.host.carrier.name`, W_ = `net.host.carrier.mcc`, z_ = `net.host.carrier.mnc`, X_ = `net.host.carrier.icc`, Q_ = `peer.service`, J_ = `enduser.id`, Z_ = `enduser.role`, el = `enduser.scope`, tl = `thread.id`, rl = `thread.name`, nl = `code.function`, ol = `code.namespace`, sl = `code.filepath`, il = `code.lineno`, al = `http.method`, cl = `http.url`, ul = `http.target`, _l = `http.host`, ll = `http.scheme`, El = `http.status_code`, Tl = `http.flavor`, pl = `http.user_agent`, dl = `http.request_content_length`, Sl = `http.request_content_length_uncompressed`, Al = `http.response_content_length`, fl = `http.response_content_length_uncompressed`, hl = `http.server_name`, ml = `http.route`, gl = `http.client_ip`, Rl = `aws.dynamodb.table_names`, Ol = `aws.dynamodb.consumed_capacity`, Pl = `aws.dynamodb.item_collection_metrics`, Ml = `aws.dynamodb.provisioned_read_capacity`, Nl = `aws.dynamodb.provisioned_write_capacity`, Cl = `aws.dynamodb.consistent_read`, Ll = `aws.dynamodb.projection`, Il = `aws.dynamodb.limit`, bl = `aws.dynamodb.attributes_to_get`, yl = `aws.dynamodb.index_name`, xl = `aws.dynamodb.select`, Dl = `aws.dynamodb.global_secondary_indexes`, vl = `aws.dynamodb.local_secondary_indexes`, Ul = `aws.dynamodb.exclusive_start_table`, wl = `aws.dynamodb.table_count`, Vl = `aws.dynamodb.scan_forward`, Bl = `aws.dynamodb.segment`, Gl = `aws.dynamodb.total_segments`, Hl = `aws.dynamodb.count`, Fl = `aws.dynamodb.scanned_count`, ql = `aws.dynamodb.attribute_definitions`, jl = `aws.dynamodb.global_secondary_index_updates`, kl = `messaging.system`, Yl = `messaging.destination`, $l = `messaging.destination_kind`, Kl = `messaging.temp_destination`, Wl = `messaging.protocol`, zl = `messaging.protocol_version`, Xl = `messaging.url`, Ql = `messaging.message_id`, Jl = `messaging.conversation_id`, Zl = `messaging.message_payload_size_bytes`, eE = `messaging.message_payload_compressed_size_bytes`, tE = `messaging.operation`, rE = `messaging.consumer_id`, nE = `messaging.rabbitmq.routing_key`, oE = `messaging.kafka.message_key`, sE = `messaging.kafka.consumer_group`, iE = `messaging.kafka.client_id`, aE = `messaging.kafka.partition`, cE = `messaging.kafka.tombstone`, uE = `rpc.system`, _E = `rpc.service`, lE = `rpc.method`, EE = `rpc.grpc.status_code`, TE = `rpc.jsonrpc.version`, pE = `rpc.jsonrpc.request_id`, dE = `rpc.jsonrpc.error_code`, SE = `rpc.jsonrpc.error_message`, AE = `message.type`, fE = `message.id`, hE = `message.compressed_size`, mE = `message.uncompressed_size`, rP = t_, nP = r_, oP = n_, sP = o_, iP = s_, aP = i_, cP = a_, uP = c_, _P = u_, lP = __, EP = l_, TP = E_, pP = T_, dP = p_, SP = d_, AP = S_, fP = A_, hP = f_, mP = h_, gP = m_, RP = g_, OP = R_, PP = O_, MP = P_, NP = M_, CP = N_, LP = C_, IP = L_, bP = I_, yP = b_, xP = y_, DP = x_, vP = D_, UP = v_, wP = U_, VP = w_, BP = V_, GP = B_, HP = G_, FP = H_, qP = F_, jP = q_, kP = j_, YP = k_, $P = Y_, KP = $_, WP = K_, zP = W_, XP = z_, QP = X_, JP = Q_, ZP = J_, eM = Z_, tM = el, rM = tl, nM = rl, oM = nl, sM = ol, iM = sl, aM = il, cM = al, uM = cl, _M = ul, lM = _l, EM = ll, TM = El, pM = Tl, dM = pl, SM = dl, AM = Sl, fM = Al, hM = fl, mM = hl, gM = ml, RM = gl, OM = Rl, PM = Ol, MM = Pl, NM = Ml, CM = Nl, LM = Cl, IM = Ll, bM = Il, yM = bl, xM = yl, DM = xl, vM = Dl, UM = vl, wM = Ul, VM = wl, BM = Vl, GM = Bl, HM = Gl, FM = Hl, qM = Fl, jM = ql, kM = jl, YM = kl, $M = Yl, KM = $l, WM = Kl, zM = Wl, XM = zl, QM = Xl, JM = Ql, ZM = Jl, eN = Zl, tN = eE, rN = tE, nN = rE, oN = nE, sN = oE, iN = sE, aN = iE, cN = aE, uN = cE, _N = uE, lN = _E, EN = lE, TN = EE, pN = TE, dN = pE, SN = dE, AN = SE, fN = AE, hN = fE, mN = hE, gN = mE, RN = V([
		t_,
		r_,
		n_,
		o_,
		s_,
		i_,
		a_,
		c_,
		u_,
		__,
		l_,
		E_,
		T_,
		p_,
		d_,
		S_,
		A_,
		f_,
		h_,
		m_,
		g_,
		R_,
		O_,
		P_,
		M_,
		N_,
		C_,
		L_,
		I_,
		b_,
		y_,
		x_,
		D_,
		v_,
		U_,
		w_,
		V_,
		B_,
		G_,
		H_,
		F_,
		q_,
		j_,
		k_,
		Y_,
		$_,
		K_,
		W_,
		z_,
		X_,
		Q_,
		J_,
		Z_,
		el,
		tl,
		rl,
		nl,
		ol,
		sl,
		il,
		al,
		cl,
		ul,
		_l,
		ll,
		El,
		Tl,
		pl,
		dl,
		Sl,
		Al,
		fl,
		hl,
		ml,
		gl,
		Rl,
		Ol,
		Pl,
		Ml,
		Nl,
		Cl,
		Ll,
		Il,
		bl,
		yl,
		xl,
		Dl,
		vl,
		Ul,
		wl,
		Vl,
		Bl,
		Gl,
		Hl,
		Fl,
		ql,
		jl,
		kl,
		Yl,
		$l,
		Kl,
		Wl,
		zl,
		Xl,
		Ql,
		Jl,
		Zl,
		eE,
		tE,
		rE,
		nE,
		oE,
		sE,
		iE,
		aE,
		cE,
		uE,
		_E,
		lE,
		EE,
		TE,
		pE,
		dE,
		SE,
		AE,
		fE,
		hE,
		mE
	]), gE = `other_sql`, RE = `mssql`, OE = `mysql`, PE = `oracle`, ME = `db2`, NE = `postgresql`, CE = `redshift`, LE = `hive`, IE = `cloudscape`, bE = `hsqldb`, yE = `progress`, xE = `maxdb`, DE = `hanadb`, vE = `ingres`, UE = `firstsql`, wE = `edb`, VE = `cache`, BE = `adabas`, GE = `firebird`, HE = `derby`, FE = `filemaker`, qE = `informix`, jE = `instantdb`, kE = `interbase`, YE = `mariadb`, $E = `netezza`, KE = `pervasive`, WE = `pointbase`, zE = `sqlite`, XE = `sybase`, QE = `teradata`, JE = `vertica`, ZE = `h2`, eT = `coldfusion`, tT = `cassandra`, rT = `hbase`, nT = `mongodb`, oT = `redis`, sT = `couchbase`, iT = `couchdb`, aT = `cosmosdb`, cT = `dynamodb`, uT = `neo4j`, _T = `geode`, lT = `elasticsearch`, ET = `memcached`, TT = `cockroachdb`, ON = gE, PN = RE, MN = OE, NN = PE, CN = ME, LN = NE, IN = CE, bN = LE, yN = IE, xN = bE, DN = yE, vN = xE, UN = DE, wN = vE, VN = UE, BN = wE, GN = VE, HN = BE, FN = GE, qN = HE, jN = FE, kN = qE, YN = jE, $N = kE, KN = YE, WN = $E, zN = KE, XN = WE, QN = zE, JN = XE, ZN = QE, eC = JE, tC = ZE, rC = eT, nC = tT, oC = rT, sC = nT, iC = oT, aC = sT, cC = iT, uC = aT, _C = cT, lC = uT, EC = _T, TC = lT, pC = ET, dC = TT, SC = V([
		gE,
		RE,
		OE,
		PE,
		ME,
		NE,
		CE,
		LE,
		IE,
		bE,
		yE,
		xE,
		DE,
		vE,
		UE,
		wE,
		VE,
		BE,
		GE,
		HE,
		FE,
		qE,
		jE,
		kE,
		YE,
		$E,
		KE,
		WE,
		zE,
		XE,
		QE,
		JE,
		ZE,
		eT,
		tT,
		rT,
		nT,
		oT,
		sT,
		iT,
		aT,
		cT,
		uT,
		_T,
		lT,
		ET,
		TT
	]), pT = `all`, dT = `each_quorum`, ST = `quorum`, AT = `local_quorum`, fT = `one`, hT = `two`, mT = `three`, gT = `local_one`, RT = `any`, OT = `serial`, PT = `local_serial`, AC = pT, fC = dT, hC = ST, mC = AT, gC = fT, RC = hT, OC = mT, PC = gT, MC = RT, NC = OT, CC = PT, LC = V([
		pT,
		dT,
		ST,
		AT,
		fT,
		hT,
		mT,
		gT,
		RT,
		OT,
		PT
	]), MT = `datasource`, NT = `http`, CT = `pubsub`, LT = `timer`, IT = `other`, IC = MT, bC = NT, yC = CT, xC = LT, DC = IT, vC = V([
		MT,
		NT,
		CT,
		LT,
		IT
	]), bT = `insert`, yT = `edit`, xT = `delete`, UC = bT, wC = yT, VC = xT, BC = V([
		bT,
		yT,
		xT
	]), DT = `alibaba_cloud`, vT = `aws`, UT = `azure`, wT = `gcp`, GC = DT, HC = vT, FC = UT, qC = wT, jC = V([
		DT,
		vT,
		UT,
		wT
	]), VT = `ip_tcp`, BT = `ip_udp`, GT = `ip`, HT = `unix`, FT = `pipe`, qT = `inproc`, jT = `other`, kC = VT, YC = BT, $C = GT, KC = HT, WC = FT, zC = qT, XC = jT, QC = V([
		VT,
		BT,
		GT,
		HT,
		FT,
		qT,
		jT
	]), kT = `wifi`, YT = `wired`, $T = `cell`, KT = `unavailable`, WT = `unknown`, JC = kT, ZC = YT, eL = $T, tL = KT, rL = WT, nL = V([
		kT,
		YT,
		$T,
		KT,
		WT
	]), zT = `gprs`, XT = `edge`, QT = `umts`, JT = `cdma`, ZT = `evdo_0`, ep = `evdo_a`, tp = `cdma2000_1xrtt`, rp = `hsdpa`, np = `hsupa`, op = `hspa`, sp = `iden`, ip = `evdo_b`, ap = `lte`, cp = `ehrpd`, up = `hspap`, _p = `gsm`, lp = `td_scdma`, Ep = `iwlan`, Tp = `nr`, pp = `nrnsa`, dp = `lte_ca`, oL = zT, sL = XT, iL = QT, aL = JT, cL = ZT, uL = ep, _L = tp, lL = rp, EL = np, TL = op, pL = sp, dL = ip, SL = ap, AL = cp, fL = up, hL = _p, mL = lp, gL = Ep, RL = Tp, OL = pp, PL = dp, ML = V([
		zT,
		XT,
		QT,
		JT,
		ZT,
		ep,
		tp,
		rp,
		np,
		op,
		sp,
		ip,
		ap,
		cp,
		up,
		_p,
		lp,
		Ep,
		Tp,
		pp,
		dp
	]), Sp = `1.0`, Ap = `1.1`, fp = `2.0`, hp = `SPDY`, mp = `QUIC`, NL = Sp, CL = Ap, LL = fp, IL = hp, bL = mp, yL = {
		HTTP_1_0: Sp,
		HTTP_1_1: Ap,
		HTTP_2_0: fp,
		SPDY: hp,
		QUIC: mp
	}, gp = `queue`, Rp = `topic`, xL = gp, DL = Rp, vL = V([gp, Rp]), Op = `receive`, Pp = `process`, UL = Op, wL = Pp, VL = V([Op, Pp]), Mp = 0, Np = 1, Cp = 2, Lp = 3, Ip = 4, bp = 5, yp = 6, xp = 7, Dp = 8, vp = 9, Up = 10, wp = 11, Vp = 12, Bp = 13, Gp = 14, Hp = 15, Fp = 16, BL = Mp, GL = Np, HL = Cp, FL = Lp, qL = Ip, jL = bp, kL = yp, YL = xp, $L = Dp, KL = vp, WL = Up, zL = wp, XL = Vp, QL = Bp, JL = Gp, ZL = Hp, eI = Fp, tI = {
		OK: Mp,
		CANCELLED: Np,
		UNKNOWN: Cp,
		INVALID_ARGUMENT: Lp,
		DEADLINE_EXCEEDED: Ip,
		NOT_FOUND: bp,
		ALREADY_EXISTS: yp,
		PERMISSION_DENIED: xp,
		RESOURCE_EXHAUSTED: Dp,
		FAILED_PRECONDITION: vp,
		ABORTED: Up,
		OUT_OF_RANGE: wp,
		UNIMPLEMENTED: Vp,
		INTERNAL: Bp,
		UNAVAILABLE: Gp,
		DATA_LOSS: Hp,
		UNAUTHENTICATED: Fp
	}, qp = `SENT`, jp = `RECEIVED`, rI = qp, nI = jp, oI = V([qp, jp]);
});
var Yp = m(() => {
	kp();
});
var $p;
var Kp;
var Wp;
var zp;
var Xp;
var Qp;
var Jp;
var Zp;
var ed;
var td;
var rd;
var nd;
var od;
var sd;
var id;
var ad;
var cd;
var ud;
var _d;
var ld;
var Ed;
var Td;
var pd;
var dd;
var Sd;
var Ad;
var fd;
var hd;
var md;
var gd;
var Rd;
var Od;
var Pd;
var Md;
var Nd;
var Cd;
var Ld;
var Id;
var bd;
var yd;
var xd;
var Dd;
var vd;
var Ud;
var wd;
var Vd;
var Bd;
var Gd;
var Hd;
var Fd;
var qd;
var jd;
var kd;
var Yd;
var $d;
var Kd;
var Wd;
var zd;
var Xd;
var Qd;
var Jd;
var Zd;
var eS;
var tS;
var rS;
var nS;
var oS;
var sS;
var iS;
var aS;
var cS;
var uS;
var _S;
var lS;
var ES;
var TS;
var pS;
var dS;
var SS;
var AS;
var fS;
var sI;
var iI;
var aI;
var cI;
var uI;
var _I;
var lI;
var EI;
var TI;
var pI;
var dI;
var SI;
var AI;
var fI;
var hI;
var mI;
var gI;
var RI;
var OI;
var PI;
var MI;
var NI;
var CI;
var LI;
var II;
var bI;
var yI;
var xI;
var DI;
var vI;
var UI;
var wI;
var VI;
var BI;
var GI;
var HI;
var FI;
var qI;
var jI;
var kI;
var YI;
var $I;
var KI;
var WI;
var zI;
var XI;
var QI;
var JI;
var ZI;
var eb;
var tb;
var rb;
var nb;
var ob;
var sb;
var ib;
var ab;
var cb;
var ub;
var _b;
var lb;
var Eb;
var Tb;
var pb;
var db;
var Sb;
var Ab;
var fb;
var hb;
var mb;
var gb;
var Rb;
var Ob;
var Pb;
var Mb;
var Nb;
var Cb;
var Lb;
var Ib;
var bb;
var yb;
var xb;
var hS;
var mS;
var gS;
var RS;
var Db;
var vb;
var Ub;
var wb;
var Vb;
var OS;
var PS;
var MS;
var NS;
var CS;
var LS;
var IS;
var bS;
var yS;
var xS;
var DS;
var vS;
var US;
var wS;
var VS;
var BS;
var GS;
var Bb;
var Gb;
var Hb;
var Fb;
var qb;
var jb;
var kb;
var Yb;
var $b;
var Kb;
var Wb;
var zb;
var Xb;
var Qb;
var Jb;
var Zb;
var ey;
var ty;
var HS;
var FS;
var ry;
var ny;
var oy;
var qS;
var jS;
var kS;
var YS;
var $S;
var KS;
var WS;
var sy;
var iy;
var ay;
var cy;
var uy;
var _y;
var ly;
var Ey;
var zS;
var XS;
var QS;
var JS;
var ZS;
var eA;
var tA;
var rA;
var nA;
var oA;
var sA;
var Ty;
var py;
var dy;
var Sy;
var Ay;
var fy;
var hy;
var my;
var gy;
var Ry;
var Oy;
var Py;
var iA;
var aA;
var cA;
var uA;
var _A;
var lA;
var EA;
var TA;
var pA;
var dA;
var My;
var Ny;
var Cy;
var Ly;
var Iy;
var by;
var yy;
var xy;
var Dy;
var vy;
var Uy;
var SA = m(() => {
	hi(), $p = `cloud.provider`, Kp = `cloud.account.id`, Wp = `cloud.region`, zp = `cloud.availability_zone`, Xp = `cloud.platform`, Qp = `aws.ecs.container.arn`, Jp = `aws.ecs.cluster.arn`, Zp = `aws.ecs.launchtype`, ed = `aws.ecs.task.arn`, td = `aws.ecs.task.family`, rd = `aws.ecs.task.revision`, nd = `aws.eks.cluster.arn`, od = `aws.log.group.names`, sd = `aws.log.group.arns`, id = `aws.log.stream.names`, ad = `aws.log.stream.arns`, cd = `container.name`, ud = `container.id`, _d = `container.runtime`, ld = `container.image.name`, Ed = `container.image.tag`, Td = `deployment.environment`, pd = `device.id`, dd = `device.model.identifier`, Sd = `device.model.name`, Ad = `faas.name`, fd = `faas.id`, hd = `faas.version`, md = `faas.instance`, gd = `faas.max_memory`, Rd = `host.id`, Od = `host.name`, Pd = `host.type`, Md = `host.arch`, Nd = `host.image.name`, Cd = `host.image.id`, Ld = `host.image.version`, Id = `k8s.cluster.name`, bd = `k8s.node.name`, yd = `k8s.node.uid`, xd = `k8s.namespace.name`, Dd = `k8s.pod.uid`, vd = `k8s.pod.name`, Ud = `k8s.container.name`, wd = `k8s.replicaset.uid`, Vd = `k8s.replicaset.name`, Bd = `k8s.deployment.uid`, Gd = `k8s.deployment.name`, Hd = `k8s.statefulset.uid`, Fd = `k8s.statefulset.name`, qd = `k8s.daemonset.uid`, jd = `k8s.daemonset.name`, kd = `k8s.job.uid`, Yd = `k8s.job.name`, $d = `k8s.cronjob.uid`, Kd = `k8s.cronjob.name`, Wd = `os.type`, zd = `os.description`, Xd = `os.name`, Qd = `os.version`, Jd = `process.pid`, Zd = `process.executable.name`, eS = `process.executable.path`, tS = `process.command`, rS = `process.command_line`, nS = `process.command_args`, oS = `process.owner`, sS = `process.runtime.name`, iS = `process.runtime.version`, aS = `process.runtime.description`, cS = `service.name`, uS = `service.namespace`, _S = `service.instance.id`, lS = `service.version`, ES = `telemetry.sdk.name`, TS = `telemetry.sdk.language`, pS = `telemetry.sdk.version`, dS = `telemetry.auto.version`, SS = `webengine.name`, AS = `webengine.version`, fS = `webengine.description`, sI = $p, iI = Kp, aI = Wp, cI = zp, uI = Xp, _I = Qp, lI = Jp, EI = Zp, TI = ed, pI = td, dI = rd, SI = nd, AI = od, fI = sd, hI = id, mI = ad, gI = cd, RI = ud, OI = _d, PI = ld, MI = Ed, NI = Td, CI = pd, LI = dd, II = Sd, bI = Ad, yI = fd, xI = hd, DI = md, vI = gd, UI = Rd, wI = Od, VI = Pd, BI = Md, GI = Nd, HI = Cd, FI = Ld, qI = Id, jI = bd, kI = yd, YI = xd, $I = Dd, KI = vd, WI = Ud, zI = wd, XI = Vd, QI = Bd, JI = Gd, ZI = Hd, eb = Fd, tb = qd, rb = jd, nb = kd, ob = Yd, sb = $d, ib = Kd, ab = Wd, cb = zd, ub = Xd, _b = Qd, lb = Jd, Eb = Zd, Tb = eS, pb = tS, db = rS, Sb = nS, Ab = oS, fb = sS, hb = iS, mb = aS, gb = cS, Rb = uS, Ob = _S, Pb = lS, Mb = ES, Nb = TS, Cb = pS, Lb = dS, Ib = SS, bb = AS, yb = fS, xb = V([
		$p,
		Kp,
		Wp,
		zp,
		Xp,
		Qp,
		Jp,
		Zp,
		ed,
		td,
		rd,
		nd,
		od,
		sd,
		id,
		ad,
		cd,
		ud,
		_d,
		ld,
		Ed,
		Td,
		pd,
		dd,
		Sd,
		Ad,
		fd,
		hd,
		md,
		gd,
		Rd,
		Od,
		Pd,
		Md,
		Nd,
		Cd,
		Ld,
		Id,
		bd,
		yd,
		xd,
		Dd,
		vd,
		Ud,
		wd,
		Vd,
		Bd,
		Gd,
		Hd,
		Fd,
		qd,
		jd,
		kd,
		Yd,
		$d,
		Kd,
		Wd,
		zd,
		Xd,
		Qd,
		Jd,
		Zd,
		eS,
		tS,
		rS,
		nS,
		oS,
		sS,
		iS,
		aS,
		cS,
		uS,
		_S,
		lS,
		ES,
		TS,
		pS,
		dS,
		SS,
		AS,
		fS
	]), hS = `alibaba_cloud`, mS = `aws`, gS = `azure`, RS = `gcp`, Db = hS, vb = mS, Ub = gS, wb = RS, Vb = V([
		hS,
		mS,
		gS,
		RS
	]), OS = `alibaba_cloud_ecs`, PS = `alibaba_cloud_fc`, MS = `aws_ec2`, NS = `aws_ecs`, CS = `aws_eks`, LS = `aws_lambda`, IS = `aws_elastic_beanstalk`, bS = `azure_vm`, yS = `azure_container_instances`, xS = `azure_aks`, DS = `azure_functions`, vS = `azure_app_service`, US = `gcp_compute_engine`, wS = `gcp_cloud_run`, VS = `gcp_kubernetes_engine`, BS = `gcp_cloud_functions`, GS = `gcp_app_engine`, Bb = OS, Gb = PS, Hb = MS, Fb = NS, qb = CS, jb = LS, kb = IS, Yb = bS, $b = yS, Kb = xS, Wb = DS, zb = vS, Xb = US, Qb = wS, Jb = VS, Zb = BS, ey = GS, ty = V([
		OS,
		PS,
		MS,
		NS,
		CS,
		LS,
		IS,
		bS,
		yS,
		xS,
		DS,
		vS,
		US,
		wS,
		VS,
		BS,
		GS
	]), HS = `ec2`, FS = `fargate`, ry = HS, ny = FS, oy = V([HS, FS]), qS = `amd64`, jS = `arm32`, kS = `arm64`, YS = `ia64`, $S = `ppc32`, KS = `ppc64`, WS = `x86`, sy = qS, iy = jS, ay = kS, cy = YS, uy = $S, _y = KS, ly = WS, Ey = V([
		qS,
		jS,
		kS,
		YS,
		$S,
		KS,
		WS
	]), zS = `windows`, XS = `linux`, QS = `darwin`, JS = `freebsd`, ZS = `netbsd`, eA = `openbsd`, tA = `dragonflybsd`, rA = `hpux`, nA = `aix`, oA = `solaris`, sA = `z_os`, Ty = zS, py = XS, dy = QS, Sy = JS, Ay = ZS, fy = eA, hy = tA, my = rA, gy = nA, Ry = oA, Oy = sA, Py = V([
		zS,
		XS,
		QS,
		JS,
		ZS,
		eA,
		tA,
		rA,
		nA,
		oA,
		sA
	]), iA = `cpp`, aA = `dotnet`, cA = `erlang`, uA = `go`, _A = `java`, lA = `nodejs`, EA = `php`, TA = `python`, pA = `ruby`, dA = `webjs`, My = iA, Ny = aA, Cy = cA, Ly = uA, Iy = _A, by = lA, yy = EA, xy = TA, Dy = pA, vy = dA, Uy = V([
		iA,
		aA,
		cA,
		uA,
		_A,
		lA,
		EA,
		TA,
		pA,
		dA
	]);
});
var AA = m(() => {
	SA();
});
var wy;
var Vy;
var By;
var Gy;
var Hy;
var Fy;
var qy;
var jy;
var ky;
var Yy;
var $y;
var Ky;
var Wy;
var zy;
var Xy;
var Qy;
var Jy;
var Zy;
var ex;
var tx;
var rx;
var nx;
var ox;
var sx;
var ix;
var ax;
var cx;
var ux;
var _x;
var lx;
var Ex;
var Tx;
var px;
var dx;
var Sx;
var Ax;
var fx;
var hx;
var mx;
var gx;
var Rx;
var Ox;
var Px;
var Mx;
var Nx;
var Cx;
var Lx;
var Ix;
var bx;
var yx;
var xx;
var Dx;
var vx;
var Ux;
var wx;
var Vx;
var Bx;
var Gx;
var Hx;
var Fx;
var qx;
var jx;
var kx;
var Yx;
var $x;
var Kx;
var Wx;
var zx;
var Xx;
var Qx;
var Jx;
var Zx;
var eD;
var tD;
var rD;
var nD;
var oD;
var sD;
var iD;
var aD;
var cD;
var uD;
var _D;
var lD;
var ED;
var TD;
var pD;
var dD;
var SD;
var AD;
var fD;
var hD;
var mD;
var gD;
var RD;
var OD;
var PD;
var MD;
var ND;
var CD;
var LD;
var ID;
var bD;
var yD;
var xD;
var DD;
var vD;
var UD;
var wD;
var VD;
var BD;
var GD;
var HD;
var FD;
var qD;
var jD;
var kD;
var YD;
var $D;
var KD;
var WD;
var zD;
var XD;
var QD;
var JD;
var ZD;
var ev;
var tv;
var rv;
var nv;
var ov;
var sv;
var iv;
var av;
var cv;
var fA = m(() => {
	wy = `aspnetcore.diagnostics.exception.result`, Vy = `aborted`, By = `handled`, Gy = `skipped`, Hy = `unhandled`, Fy = `aspnetcore.diagnostics.handler.type`, qy = `aspnetcore.rate_limiting.policy`, jy = `aspnetcore.rate_limiting.result`, ky = `acquired`, Yy = `endpoint_limiter`, $y = `global_limiter`, Ky = `request_canceled`, Wy = `aspnetcore.request.is_unhandled`, zy = `aspnetcore.routing.is_fallback`, Xy = `aspnetcore.routing.match_status`, Qy = `failure`, Jy = `success`, Zy = `aspnetcore.user.is_authenticated`, ex = `client.address`, tx = `client.port`, rx = `code.column.number`, nx = `code.file.path`, ox = `code.function.name`, sx = `code.line.number`, ix = `code.stacktrace`, ax = `db.collection.name`, cx = `db.namespace`, ux = `db.operation.batch.size`, _x = `db.operation.name`, lx = `db.query.summary`, Ex = `db.query.text`, Tx = `db.response.status_code`, px = `db.stored_procedure.name`, dx = `db.system.name`, Sx = `mariadb`, Ax = `microsoft.sql_server`, fx = `mysql`, hx = `postgresql`, mx = `dotnet.gc.heap.generation`, gx = `gen0`, Rx = `gen1`, Ox = `gen2`, Px = `loh`, Mx = `poh`, Nx = `error.type`, Cx = `_OTHER`, Lx = `exception.escaped`, Ix = `exception.message`, bx = `exception.stacktrace`, yx = `exception.type`, xx = (e) => `http.request.header.${e}`, Dx = `http.request.method`, vx = `_OTHER`, Ux = `CONNECT`, wx = `DELETE`, Vx = `GET`, Bx = `HEAD`, Gx = `OPTIONS`, Hx = `PATCH`, Fx = `POST`, qx = `PUT`, jx = `TRACE`, kx = `http.request.method_original`, Yx = `http.request.resend_count`, $x = (e) => `http.response.header.${e}`, Kx = `http.response.status_code`, Wx = `http.route`, zx = `jvm.gc.action`, Xx = `jvm.gc.name`, Qx = `jvm.memory.pool.name`, Jx = `jvm.memory.type`, Zx = `heap`, eD = `non_heap`, tD = `jvm.thread.daemon`, rD = `jvm.thread.state`, nD = `blocked`, oD = `new`, sD = `runnable`, iD = `terminated`, aD = `timed_waiting`, cD = `waiting`, uD = `network.local.address`, _D = `network.local.port`, lD = `network.peer.address`, ED = `network.peer.port`, TD = `network.protocol.name`, pD = `network.protocol.version`, dD = `network.transport`, SD = `pipe`, AD = `quic`, fD = `tcp`, hD = `udp`, mD = `unix`, gD = `network.type`, RD = `ipv4`, OD = `ipv6`, PD = `otel.scope.name`, MD = `otel.scope.version`, ND = `otel.status_code`, CD = `ERROR`, LD = `OK`, ID = `otel.status_description`, bD = `server.address`, yD = `server.port`, xD = `service.name`, DD = `service.version`, vD = `signalr.connection.status`, UD = `app_shutdown`, wD = `normal_closure`, VD = `timeout`, BD = `signalr.transport`, GD = `long_polling`, HD = `server_sent_events`, FD = `web_sockets`, qD = `telemetry.sdk.language`, jD = `cpp`, kD = `dotnet`, YD = `erlang`, $D = `go`, KD = `java`, WD = `nodejs`, zD = `php`, XD = `python`, QD = `ruby`, JD = `rust`, ZD = `swift`, ev = `webjs`, tv = `telemetry.sdk.name`, rv = `telemetry.sdk.version`, nv = `url.fragment`, ov = `url.full`, sv = `url.path`, iv = `url.query`, av = `url.scheme`, cv = `user_agent.original`;
});
var uv;
var _v;
var lv;
var Ev;
var Tv;
var pv;
var dv;
var Sv;
var Av;
var fv;
var hv;
var mv;
var gv;
var Rv;
var Ov;
var Pv;
var Mv;
var Nv;
var Cv;
var Lv;
var Iv;
var bv;
var yv;
var xv;
var Dv;
var vv;
var Uv;
var wv;
var Vv;
var Bv;
var Gv;
var Hv;
var Fv;
var qv;
var jv;
var kv;
var Yv;
var $v;
var Kv;
var Wv;
var zv;
var Xv;
var Qv;
var Jv;
var Zv;
var eU;
var tU;
var rU;
var nU;
var oU;
var sU;
var hA = m(() => {
	uv = `aspnetcore.diagnostics.exceptions`, _v = `aspnetcore.rate_limiting.active_request_leases`, lv = `aspnetcore.rate_limiting.queued_requests`, Ev = `aspnetcore.rate_limiting.request.time_in_queue`, Tv = `aspnetcore.rate_limiting.request_lease.duration`, pv = `aspnetcore.rate_limiting.requests`, dv = `aspnetcore.routing.match_attempts`, Sv = `db.client.operation.duration`, Av = `dotnet.assembly.count`, fv = `dotnet.exceptions`, hv = `dotnet.gc.collections`, mv = `dotnet.gc.heap.total_allocated`, gv = `dotnet.gc.last_collection.heap.fragmentation.size`, Rv = `dotnet.gc.last_collection.heap.size`, Ov = `dotnet.gc.last_collection.memory.committed_size`, Pv = `dotnet.gc.pause.time`, Mv = `dotnet.jit.compilation.time`, Nv = `dotnet.jit.compiled_il.size`, Cv = `dotnet.jit.compiled_methods`, Lv = `dotnet.monitor.lock_contentions`, Iv = `dotnet.process.cpu.count`, bv = `dotnet.process.cpu.time`, yv = `dotnet.process.memory.working_set`, xv = `dotnet.thread_pool.queue.length`, Dv = `dotnet.thread_pool.thread.count`, vv = `dotnet.thread_pool.work_item.count`, Uv = `dotnet.timer.count`, wv = `http.client.request.duration`, Vv = `http.server.request.duration`, Bv = `jvm.class.count`, Gv = `jvm.class.loaded`, Hv = `jvm.class.unloaded`, Fv = `jvm.cpu.count`, qv = `jvm.cpu.recent_utilization`, jv = `jvm.cpu.time`, kv = `jvm.gc.duration`, Yv = `jvm.memory.committed`, $v = `jvm.memory.limit`, Kv = `jvm.memory.used`, Wv = `jvm.memory.used_after_last_gc`, zv = `jvm.thread.count`, Xv = `kestrel.active_connections`, Qv = `kestrel.active_tls_handshakes`, Jv = `kestrel.connection.duration`, Zv = `kestrel.queued_connections`, eU = `kestrel.queued_requests`, tU = `kestrel.rejected_connections`, rU = `kestrel.tls_handshake.duration`, nU = `kestrel.upgraded_connections`, oU = `signalr.server.active_connections`, sU = `signalr.server.connection.duration`;
});
var iU;
var mA = m(() => {
	iU = `exception`;
});
var Nr = {};
g$1(Nr, {
	ASPNETCORE_DIAGNOSTICS_EXCEPTION_RESULT_VALUE_ABORTED: () => Vy,
	ASPNETCORE_DIAGNOSTICS_EXCEPTION_RESULT_VALUE_HANDLED: () => By,
	ASPNETCORE_DIAGNOSTICS_EXCEPTION_RESULT_VALUE_SKIPPED: () => Gy,
	ASPNETCORE_DIAGNOSTICS_EXCEPTION_RESULT_VALUE_UNHANDLED: () => Hy,
	ASPNETCORE_RATE_LIMITING_RESULT_VALUE_ACQUIRED: () => ky,
	ASPNETCORE_RATE_LIMITING_RESULT_VALUE_ENDPOINT_LIMITER: () => Yy,
	ASPNETCORE_RATE_LIMITING_RESULT_VALUE_GLOBAL_LIMITER: () => $y,
	ASPNETCORE_RATE_LIMITING_RESULT_VALUE_REQUEST_CANCELED: () => Ky,
	ASPNETCORE_ROUTING_MATCH_STATUS_VALUE_FAILURE: () => Qy,
	ASPNETCORE_ROUTING_MATCH_STATUS_VALUE_SUCCESS: () => Jy,
	ATTR_ASPNETCORE_DIAGNOSTICS_EXCEPTION_RESULT: () => wy,
	ATTR_ASPNETCORE_DIAGNOSTICS_HANDLER_TYPE: () => Fy,
	ATTR_ASPNETCORE_RATE_LIMITING_POLICY: () => qy,
	ATTR_ASPNETCORE_RATE_LIMITING_RESULT: () => jy,
	ATTR_ASPNETCORE_REQUEST_IS_UNHANDLED: () => Wy,
	ATTR_ASPNETCORE_ROUTING_IS_FALLBACK: () => zy,
	ATTR_ASPNETCORE_ROUTING_MATCH_STATUS: () => Xy,
	ATTR_ASPNETCORE_USER_IS_AUTHENTICATED: () => Zy,
	ATTR_CLIENT_ADDRESS: () => ex,
	ATTR_CLIENT_PORT: () => tx,
	ATTR_CODE_COLUMN_NUMBER: () => rx,
	ATTR_CODE_FILE_PATH: () => nx,
	ATTR_CODE_FUNCTION_NAME: () => ox,
	ATTR_CODE_LINE_NUMBER: () => sx,
	ATTR_CODE_STACKTRACE: () => ix,
	ATTR_DB_COLLECTION_NAME: () => ax,
	ATTR_DB_NAMESPACE: () => cx,
	ATTR_DB_OPERATION_BATCH_SIZE: () => ux,
	ATTR_DB_OPERATION_NAME: () => _x,
	ATTR_DB_QUERY_SUMMARY: () => lx,
	ATTR_DB_QUERY_TEXT: () => Ex,
	ATTR_DB_RESPONSE_STATUS_CODE: () => Tx,
	ATTR_DB_STORED_PROCEDURE_NAME: () => px,
	ATTR_DB_SYSTEM_NAME: () => dx,
	ATTR_DOTNET_GC_HEAP_GENERATION: () => mx,
	ATTR_ERROR_TYPE: () => Nx,
	ATTR_EXCEPTION_ESCAPED: () => Lx,
	ATTR_EXCEPTION_MESSAGE: () => Ix,
	ATTR_EXCEPTION_STACKTRACE: () => bx,
	ATTR_EXCEPTION_TYPE: () => yx,
	ATTR_HTTP_REQUEST_HEADER: () => xx,
	ATTR_HTTP_REQUEST_METHOD: () => Dx,
	ATTR_HTTP_REQUEST_METHOD_ORIGINAL: () => kx,
	ATTR_HTTP_REQUEST_RESEND_COUNT: () => Yx,
	ATTR_HTTP_RESPONSE_HEADER: () => $x,
	ATTR_HTTP_RESPONSE_STATUS_CODE: () => Kx,
	ATTR_HTTP_ROUTE: () => Wx,
	ATTR_JVM_GC_ACTION: () => zx,
	ATTR_JVM_GC_NAME: () => Xx,
	ATTR_JVM_MEMORY_POOL_NAME: () => Qx,
	ATTR_JVM_MEMORY_TYPE: () => Jx,
	ATTR_JVM_THREAD_DAEMON: () => tD,
	ATTR_JVM_THREAD_STATE: () => rD,
	ATTR_NETWORK_LOCAL_ADDRESS: () => uD,
	ATTR_NETWORK_LOCAL_PORT: () => _D,
	ATTR_NETWORK_PEER_ADDRESS: () => lD,
	ATTR_NETWORK_PEER_PORT: () => ED,
	ATTR_NETWORK_PROTOCOL_NAME: () => TD,
	ATTR_NETWORK_PROTOCOL_VERSION: () => pD,
	ATTR_NETWORK_TRANSPORT: () => dD,
	ATTR_NETWORK_TYPE: () => gD,
	ATTR_OTEL_SCOPE_NAME: () => PD,
	ATTR_OTEL_SCOPE_VERSION: () => MD,
	ATTR_OTEL_STATUS_CODE: () => ND,
	ATTR_OTEL_STATUS_DESCRIPTION: () => ID,
	ATTR_SERVER_ADDRESS: () => bD,
	ATTR_SERVER_PORT: () => yD,
	ATTR_SERVICE_NAME: () => xD,
	ATTR_SERVICE_VERSION: () => DD,
	ATTR_SIGNALR_CONNECTION_STATUS: () => vD,
	ATTR_SIGNALR_TRANSPORT: () => BD,
	ATTR_TELEMETRY_SDK_LANGUAGE: () => qD,
	ATTR_TELEMETRY_SDK_NAME: () => tv,
	ATTR_TELEMETRY_SDK_VERSION: () => rv,
	ATTR_URL_FRAGMENT: () => nv,
	ATTR_URL_FULL: () => ov,
	ATTR_URL_PATH: () => sv,
	ATTR_URL_QUERY: () => iv,
	ATTR_URL_SCHEME: () => av,
	ATTR_USER_AGENT_ORIGINAL: () => cv,
	AWSECSLAUNCHTYPEVALUES_EC2: () => ry,
	AWSECSLAUNCHTYPEVALUES_FARGATE: () => ny,
	AwsEcsLaunchtypeValues: () => oy,
	CLOUDPLATFORMVALUES_ALIBABA_CLOUD_ECS: () => Bb,
	CLOUDPLATFORMVALUES_ALIBABA_CLOUD_FC: () => Gb,
	CLOUDPLATFORMVALUES_AWS_EC2: () => Hb,
	CLOUDPLATFORMVALUES_AWS_ECS: () => Fb,
	CLOUDPLATFORMVALUES_AWS_EKS: () => qb,
	CLOUDPLATFORMVALUES_AWS_ELASTIC_BEANSTALK: () => kb,
	CLOUDPLATFORMVALUES_AWS_LAMBDA: () => jb,
	CLOUDPLATFORMVALUES_AZURE_AKS: () => Kb,
	CLOUDPLATFORMVALUES_AZURE_APP_SERVICE: () => zb,
	CLOUDPLATFORMVALUES_AZURE_CONTAINER_INSTANCES: () => $b,
	CLOUDPLATFORMVALUES_AZURE_FUNCTIONS: () => Wb,
	CLOUDPLATFORMVALUES_AZURE_VM: () => Yb,
	CLOUDPLATFORMVALUES_GCP_APP_ENGINE: () => ey,
	CLOUDPLATFORMVALUES_GCP_CLOUD_FUNCTIONS: () => Zb,
	CLOUDPLATFORMVALUES_GCP_CLOUD_RUN: () => Qb,
	CLOUDPLATFORMVALUES_GCP_COMPUTE_ENGINE: () => Xb,
	CLOUDPLATFORMVALUES_GCP_KUBERNETES_ENGINE: () => Jb,
	CLOUDPROVIDERVALUES_ALIBABA_CLOUD: () => Db,
	CLOUDPROVIDERVALUES_AWS: () => vb,
	CLOUDPROVIDERVALUES_AZURE: () => Ub,
	CLOUDPROVIDERVALUES_GCP: () => wb,
	CloudPlatformValues: () => ty,
	CloudProviderValues: () => Vb,
	DBCASSANDRACONSISTENCYLEVELVALUES_ALL: () => AC,
	DBCASSANDRACONSISTENCYLEVELVALUES_ANY: () => MC,
	DBCASSANDRACONSISTENCYLEVELVALUES_EACH_QUORUM: () => fC,
	DBCASSANDRACONSISTENCYLEVELVALUES_LOCAL_ONE: () => PC,
	DBCASSANDRACONSISTENCYLEVELVALUES_LOCAL_QUORUM: () => mC,
	DBCASSANDRACONSISTENCYLEVELVALUES_LOCAL_SERIAL: () => CC,
	DBCASSANDRACONSISTENCYLEVELVALUES_ONE: () => gC,
	DBCASSANDRACONSISTENCYLEVELVALUES_QUORUM: () => hC,
	DBCASSANDRACONSISTENCYLEVELVALUES_SERIAL: () => NC,
	DBCASSANDRACONSISTENCYLEVELVALUES_THREE: () => OC,
	DBCASSANDRACONSISTENCYLEVELVALUES_TWO: () => RC,
	DBSYSTEMVALUES_ADABAS: () => HN,
	DBSYSTEMVALUES_CACHE: () => GN,
	DBSYSTEMVALUES_CASSANDRA: () => nC,
	DBSYSTEMVALUES_CLOUDSCAPE: () => yN,
	DBSYSTEMVALUES_COCKROACHDB: () => dC,
	DBSYSTEMVALUES_COLDFUSION: () => rC,
	DBSYSTEMVALUES_COSMOSDB: () => uC,
	DBSYSTEMVALUES_COUCHBASE: () => aC,
	DBSYSTEMVALUES_COUCHDB: () => cC,
	DBSYSTEMVALUES_DB2: () => CN,
	DBSYSTEMVALUES_DERBY: () => qN,
	DBSYSTEMVALUES_DYNAMODB: () => _C,
	DBSYSTEMVALUES_EDB: () => BN,
	DBSYSTEMVALUES_ELASTICSEARCH: () => TC,
	DBSYSTEMVALUES_FILEMAKER: () => jN,
	DBSYSTEMVALUES_FIREBIRD: () => FN,
	DBSYSTEMVALUES_FIRSTSQL: () => VN,
	DBSYSTEMVALUES_GEODE: () => EC,
	DBSYSTEMVALUES_H2: () => tC,
	DBSYSTEMVALUES_HANADB: () => UN,
	DBSYSTEMVALUES_HBASE: () => oC,
	DBSYSTEMVALUES_HIVE: () => bN,
	DBSYSTEMVALUES_HSQLDB: () => xN,
	DBSYSTEMVALUES_INFORMIX: () => kN,
	DBSYSTEMVALUES_INGRES: () => wN,
	DBSYSTEMVALUES_INSTANTDB: () => YN,
	DBSYSTEMVALUES_INTERBASE: () => $N,
	DBSYSTEMVALUES_MARIADB: () => KN,
	DBSYSTEMVALUES_MAXDB: () => vN,
	DBSYSTEMVALUES_MEMCACHED: () => pC,
	DBSYSTEMVALUES_MONGODB: () => sC,
	DBSYSTEMVALUES_MSSQL: () => PN,
	DBSYSTEMVALUES_MYSQL: () => MN,
	DBSYSTEMVALUES_NEO4J: () => lC,
	DBSYSTEMVALUES_NETEZZA: () => WN,
	DBSYSTEMVALUES_ORACLE: () => NN,
	DBSYSTEMVALUES_OTHER_SQL: () => ON,
	DBSYSTEMVALUES_PERVASIVE: () => zN,
	DBSYSTEMVALUES_POINTBASE: () => XN,
	DBSYSTEMVALUES_POSTGRESQL: () => LN,
	DBSYSTEMVALUES_PROGRESS: () => DN,
	DBSYSTEMVALUES_REDIS: () => iC,
	DBSYSTEMVALUES_REDSHIFT: () => IN,
	DBSYSTEMVALUES_SQLITE: () => QN,
	DBSYSTEMVALUES_SYBASE: () => JN,
	DBSYSTEMVALUES_TERADATA: () => ZN,
	DBSYSTEMVALUES_VERTICA: () => eC,
	DB_SYSTEM_NAME_VALUE_MARIADB: () => Sx,
	DB_SYSTEM_NAME_VALUE_MICROSOFT_SQL_SERVER: () => Ax,
	DB_SYSTEM_NAME_VALUE_MYSQL: () => fx,
	DB_SYSTEM_NAME_VALUE_POSTGRESQL: () => hx,
	DOTNET_GC_HEAP_GENERATION_VALUE_GEN0: () => gx,
	DOTNET_GC_HEAP_GENERATION_VALUE_GEN1: () => Rx,
	DOTNET_GC_HEAP_GENERATION_VALUE_GEN2: () => Ox,
	DOTNET_GC_HEAP_GENERATION_VALUE_LOH: () => Px,
	DOTNET_GC_HEAP_GENERATION_VALUE_POH: () => Mx,
	DbCassandraConsistencyLevelValues: () => LC,
	DbSystemValues: () => SC,
	ERROR_TYPE_VALUE_OTHER: () => Cx,
	EVENT_EXCEPTION: () => iU,
	FAASDOCUMENTOPERATIONVALUES_DELETE: () => VC,
	FAASDOCUMENTOPERATIONVALUES_EDIT: () => wC,
	FAASDOCUMENTOPERATIONVALUES_INSERT: () => UC,
	FAASINVOKEDPROVIDERVALUES_ALIBABA_CLOUD: () => GC,
	FAASINVOKEDPROVIDERVALUES_AWS: () => HC,
	FAASINVOKEDPROVIDERVALUES_AZURE: () => FC,
	FAASINVOKEDPROVIDERVALUES_GCP: () => qC,
	FAASTRIGGERVALUES_DATASOURCE: () => IC,
	FAASTRIGGERVALUES_HTTP: () => bC,
	FAASTRIGGERVALUES_OTHER: () => DC,
	FAASTRIGGERVALUES_PUBSUB: () => yC,
	FAASTRIGGERVALUES_TIMER: () => xC,
	FaasDocumentOperationValues: () => BC,
	FaasInvokedProviderValues: () => jC,
	FaasTriggerValues: () => vC,
	HOSTARCHVALUES_AMD64: () => sy,
	HOSTARCHVALUES_ARM32: () => iy,
	HOSTARCHVALUES_ARM64: () => ay,
	HOSTARCHVALUES_IA64: () => cy,
	HOSTARCHVALUES_PPC32: () => uy,
	HOSTARCHVALUES_PPC64: () => _y,
	HOSTARCHVALUES_X86: () => ly,
	HTTPFLAVORVALUES_HTTP_1_0: () => NL,
	HTTPFLAVORVALUES_HTTP_1_1: () => CL,
	HTTPFLAVORVALUES_HTTP_2_0: () => LL,
	HTTPFLAVORVALUES_QUIC: () => bL,
	HTTPFLAVORVALUES_SPDY: () => IL,
	HTTP_REQUEST_METHOD_VALUE_CONNECT: () => Ux,
	HTTP_REQUEST_METHOD_VALUE_DELETE: () => wx,
	HTTP_REQUEST_METHOD_VALUE_GET: () => Vx,
	HTTP_REQUEST_METHOD_VALUE_HEAD: () => Bx,
	HTTP_REQUEST_METHOD_VALUE_OPTIONS: () => Gx,
	HTTP_REQUEST_METHOD_VALUE_OTHER: () => vx,
	HTTP_REQUEST_METHOD_VALUE_PATCH: () => Hx,
	HTTP_REQUEST_METHOD_VALUE_POST: () => Fx,
	HTTP_REQUEST_METHOD_VALUE_PUT: () => qx,
	HTTP_REQUEST_METHOD_VALUE_TRACE: () => jx,
	HostArchValues: () => Ey,
	HttpFlavorValues: () => yL,
	JVM_MEMORY_TYPE_VALUE_HEAP: () => Zx,
	JVM_MEMORY_TYPE_VALUE_NON_HEAP: () => eD,
	JVM_THREAD_STATE_VALUE_BLOCKED: () => nD,
	JVM_THREAD_STATE_VALUE_NEW: () => oD,
	JVM_THREAD_STATE_VALUE_RUNNABLE: () => sD,
	JVM_THREAD_STATE_VALUE_TERMINATED: () => iD,
	JVM_THREAD_STATE_VALUE_TIMED_WAITING: () => aD,
	JVM_THREAD_STATE_VALUE_WAITING: () => cD,
	MESSAGETYPEVALUES_RECEIVED: () => nI,
	MESSAGETYPEVALUES_SENT: () => rI,
	MESSAGINGDESTINATIONKINDVALUES_QUEUE: () => xL,
	MESSAGINGDESTINATIONKINDVALUES_TOPIC: () => DL,
	MESSAGINGOPERATIONVALUES_PROCESS: () => wL,
	MESSAGINGOPERATIONVALUES_RECEIVE: () => UL,
	METRIC_ASPNETCORE_DIAGNOSTICS_EXCEPTIONS: () => uv,
	METRIC_ASPNETCORE_RATE_LIMITING_ACTIVE_REQUEST_LEASES: () => _v,
	METRIC_ASPNETCORE_RATE_LIMITING_QUEUED_REQUESTS: () => lv,
	METRIC_ASPNETCORE_RATE_LIMITING_REQUESTS: () => pv,
	METRIC_ASPNETCORE_RATE_LIMITING_REQUEST_LEASE_DURATION: () => Tv,
	METRIC_ASPNETCORE_RATE_LIMITING_REQUEST_TIME_IN_QUEUE: () => Ev,
	METRIC_ASPNETCORE_ROUTING_MATCH_ATTEMPTS: () => dv,
	METRIC_DB_CLIENT_OPERATION_DURATION: () => Sv,
	METRIC_DOTNET_ASSEMBLY_COUNT: () => Av,
	METRIC_DOTNET_EXCEPTIONS: () => fv,
	METRIC_DOTNET_GC_COLLECTIONS: () => hv,
	METRIC_DOTNET_GC_HEAP_TOTAL_ALLOCATED: () => mv,
	METRIC_DOTNET_GC_LAST_COLLECTION_HEAP_FRAGMENTATION_SIZE: () => gv,
	METRIC_DOTNET_GC_LAST_COLLECTION_HEAP_SIZE: () => Rv,
	METRIC_DOTNET_GC_LAST_COLLECTION_MEMORY_COMMITTED_SIZE: () => Ov,
	METRIC_DOTNET_GC_PAUSE_TIME: () => Pv,
	METRIC_DOTNET_JIT_COMPILATION_TIME: () => Mv,
	METRIC_DOTNET_JIT_COMPILED_IL_SIZE: () => Nv,
	METRIC_DOTNET_JIT_COMPILED_METHODS: () => Cv,
	METRIC_DOTNET_MONITOR_LOCK_CONTENTIONS: () => Lv,
	METRIC_DOTNET_PROCESS_CPU_COUNT: () => Iv,
	METRIC_DOTNET_PROCESS_CPU_TIME: () => bv,
	METRIC_DOTNET_PROCESS_MEMORY_WORKING_SET: () => yv,
	METRIC_DOTNET_THREAD_POOL_QUEUE_LENGTH: () => xv,
	METRIC_DOTNET_THREAD_POOL_THREAD_COUNT: () => Dv,
	METRIC_DOTNET_THREAD_POOL_WORK_ITEM_COUNT: () => vv,
	METRIC_DOTNET_TIMER_COUNT: () => Uv,
	METRIC_HTTP_CLIENT_REQUEST_DURATION: () => wv,
	METRIC_HTTP_SERVER_REQUEST_DURATION: () => Vv,
	METRIC_JVM_CLASS_COUNT: () => Bv,
	METRIC_JVM_CLASS_LOADED: () => Gv,
	METRIC_JVM_CLASS_UNLOADED: () => Hv,
	METRIC_JVM_CPU_COUNT: () => Fv,
	METRIC_JVM_CPU_RECENT_UTILIZATION: () => qv,
	METRIC_JVM_CPU_TIME: () => jv,
	METRIC_JVM_GC_DURATION: () => kv,
	METRIC_JVM_MEMORY_COMMITTED: () => Yv,
	METRIC_JVM_MEMORY_LIMIT: () => $v,
	METRIC_JVM_MEMORY_USED: () => Kv,
	METRIC_JVM_MEMORY_USED_AFTER_LAST_GC: () => Wv,
	METRIC_JVM_THREAD_COUNT: () => zv,
	METRIC_KESTREL_ACTIVE_CONNECTIONS: () => Xv,
	METRIC_KESTREL_ACTIVE_TLS_HANDSHAKES: () => Qv,
	METRIC_KESTREL_CONNECTION_DURATION: () => Jv,
	METRIC_KESTREL_QUEUED_CONNECTIONS: () => Zv,
	METRIC_KESTREL_QUEUED_REQUESTS: () => eU,
	METRIC_KESTREL_REJECTED_CONNECTIONS: () => tU,
	METRIC_KESTREL_TLS_HANDSHAKE_DURATION: () => rU,
	METRIC_KESTREL_UPGRADED_CONNECTIONS: () => nU,
	METRIC_SIGNALR_SERVER_ACTIVE_CONNECTIONS: () => oU,
	METRIC_SIGNALR_SERVER_CONNECTION_DURATION: () => sU,
	MessageTypeValues: () => oI,
	MessagingDestinationKindValues: () => vL,
	MessagingOperationValues: () => VL,
	NETHOSTCONNECTIONSUBTYPEVALUES_CDMA: () => aL,
	NETHOSTCONNECTIONSUBTYPEVALUES_CDMA2000_1XRTT: () => _L,
	NETHOSTCONNECTIONSUBTYPEVALUES_EDGE: () => sL,
	NETHOSTCONNECTIONSUBTYPEVALUES_EHRPD: () => AL,
	NETHOSTCONNECTIONSUBTYPEVALUES_EVDO_0: () => cL,
	NETHOSTCONNECTIONSUBTYPEVALUES_EVDO_A: () => uL,
	NETHOSTCONNECTIONSUBTYPEVALUES_EVDO_B: () => dL,
	NETHOSTCONNECTIONSUBTYPEVALUES_GPRS: () => oL,
	NETHOSTCONNECTIONSUBTYPEVALUES_GSM: () => hL,
	NETHOSTCONNECTIONSUBTYPEVALUES_HSDPA: () => lL,
	NETHOSTCONNECTIONSUBTYPEVALUES_HSPA: () => TL,
	NETHOSTCONNECTIONSUBTYPEVALUES_HSPAP: () => fL,
	NETHOSTCONNECTIONSUBTYPEVALUES_HSUPA: () => EL,
	NETHOSTCONNECTIONSUBTYPEVALUES_IDEN: () => pL,
	NETHOSTCONNECTIONSUBTYPEVALUES_IWLAN: () => gL,
	NETHOSTCONNECTIONSUBTYPEVALUES_LTE: () => SL,
	NETHOSTCONNECTIONSUBTYPEVALUES_LTE_CA: () => PL,
	NETHOSTCONNECTIONSUBTYPEVALUES_NR: () => RL,
	NETHOSTCONNECTIONSUBTYPEVALUES_NRNSA: () => OL,
	NETHOSTCONNECTIONSUBTYPEVALUES_TD_SCDMA: () => mL,
	NETHOSTCONNECTIONSUBTYPEVALUES_UMTS: () => iL,
	NETHOSTCONNECTIONTYPEVALUES_CELL: () => eL,
	NETHOSTCONNECTIONTYPEVALUES_UNAVAILABLE: () => tL,
	NETHOSTCONNECTIONTYPEVALUES_UNKNOWN: () => rL,
	NETHOSTCONNECTIONTYPEVALUES_WIFI: () => JC,
	NETHOSTCONNECTIONTYPEVALUES_WIRED: () => ZC,
	NETTRANSPORTVALUES_INPROC: () => zC,
	NETTRANSPORTVALUES_IP: () => $C,
	NETTRANSPORTVALUES_IP_TCP: () => kC,
	NETTRANSPORTVALUES_IP_UDP: () => YC,
	NETTRANSPORTVALUES_OTHER: () => XC,
	NETTRANSPORTVALUES_PIPE: () => WC,
	NETTRANSPORTVALUES_UNIX: () => KC,
	NETWORK_TRANSPORT_VALUE_PIPE: () => SD,
	NETWORK_TRANSPORT_VALUE_QUIC: () => AD,
	NETWORK_TRANSPORT_VALUE_TCP: () => fD,
	NETWORK_TRANSPORT_VALUE_UDP: () => hD,
	NETWORK_TRANSPORT_VALUE_UNIX: () => mD,
	NETWORK_TYPE_VALUE_IPV4: () => RD,
	NETWORK_TYPE_VALUE_IPV6: () => OD,
	NetHostConnectionSubtypeValues: () => ML,
	NetHostConnectionTypeValues: () => nL,
	NetTransportValues: () => QC,
	OSTYPEVALUES_AIX: () => gy,
	OSTYPEVALUES_DARWIN: () => dy,
	OSTYPEVALUES_DRAGONFLYBSD: () => hy,
	OSTYPEVALUES_FREEBSD: () => Sy,
	OSTYPEVALUES_HPUX: () => my,
	OSTYPEVALUES_LINUX: () => py,
	OSTYPEVALUES_NETBSD: () => Ay,
	OSTYPEVALUES_OPENBSD: () => fy,
	OSTYPEVALUES_SOLARIS: () => Ry,
	OSTYPEVALUES_WINDOWS: () => Ty,
	OSTYPEVALUES_Z_OS: () => Oy,
	OTEL_STATUS_CODE_VALUE_ERROR: () => CD,
	OTEL_STATUS_CODE_VALUE_OK: () => LD,
	OsTypeValues: () => Py,
	RPCGRPCSTATUSCODEVALUES_ABORTED: () => WL,
	RPCGRPCSTATUSCODEVALUES_ALREADY_EXISTS: () => kL,
	RPCGRPCSTATUSCODEVALUES_CANCELLED: () => GL,
	RPCGRPCSTATUSCODEVALUES_DATA_LOSS: () => ZL,
	RPCGRPCSTATUSCODEVALUES_DEADLINE_EXCEEDED: () => qL,
	RPCGRPCSTATUSCODEVALUES_FAILED_PRECONDITION: () => KL,
	RPCGRPCSTATUSCODEVALUES_INTERNAL: () => QL,
	RPCGRPCSTATUSCODEVALUES_INVALID_ARGUMENT: () => FL,
	RPCGRPCSTATUSCODEVALUES_NOT_FOUND: () => jL,
	RPCGRPCSTATUSCODEVALUES_OK: () => BL,
	RPCGRPCSTATUSCODEVALUES_OUT_OF_RANGE: () => zL,
	RPCGRPCSTATUSCODEVALUES_PERMISSION_DENIED: () => YL,
	RPCGRPCSTATUSCODEVALUES_RESOURCE_EXHAUSTED: () => $L,
	RPCGRPCSTATUSCODEVALUES_UNAUTHENTICATED: () => eI,
	RPCGRPCSTATUSCODEVALUES_UNAVAILABLE: () => JL,
	RPCGRPCSTATUSCODEVALUES_UNIMPLEMENTED: () => XL,
	RPCGRPCSTATUSCODEVALUES_UNKNOWN: () => HL,
	RpcGrpcStatusCodeValues: () => tI,
	SEMATTRS_AWS_DYNAMODB_ATTRIBUTES_TO_GET: () => yM,
	SEMATTRS_AWS_DYNAMODB_ATTRIBUTE_DEFINITIONS: () => jM,
	SEMATTRS_AWS_DYNAMODB_CONSISTENT_READ: () => LM,
	SEMATTRS_AWS_DYNAMODB_CONSUMED_CAPACITY: () => PM,
	SEMATTRS_AWS_DYNAMODB_COUNT: () => FM,
	SEMATTRS_AWS_DYNAMODB_EXCLUSIVE_START_TABLE: () => wM,
	SEMATTRS_AWS_DYNAMODB_GLOBAL_SECONDARY_INDEXES: () => vM,
	SEMATTRS_AWS_DYNAMODB_GLOBAL_SECONDARY_INDEX_UPDATES: () => kM,
	SEMATTRS_AWS_DYNAMODB_INDEX_NAME: () => xM,
	SEMATTRS_AWS_DYNAMODB_ITEM_COLLECTION_METRICS: () => MM,
	SEMATTRS_AWS_DYNAMODB_LIMIT: () => bM,
	SEMATTRS_AWS_DYNAMODB_LOCAL_SECONDARY_INDEXES: () => UM,
	SEMATTRS_AWS_DYNAMODB_PROJECTION: () => IM,
	SEMATTRS_AWS_DYNAMODB_PROVISIONED_READ_CAPACITY: () => NM,
	SEMATTRS_AWS_DYNAMODB_PROVISIONED_WRITE_CAPACITY: () => CM,
	SEMATTRS_AWS_DYNAMODB_SCANNED_COUNT: () => qM,
	SEMATTRS_AWS_DYNAMODB_SCAN_FORWARD: () => BM,
	SEMATTRS_AWS_DYNAMODB_SEGMENT: () => GM,
	SEMATTRS_AWS_DYNAMODB_SELECT: () => DM,
	SEMATTRS_AWS_DYNAMODB_TABLE_COUNT: () => VM,
	SEMATTRS_AWS_DYNAMODB_TABLE_NAMES: () => OM,
	SEMATTRS_AWS_DYNAMODB_TOTAL_SEGMENTS: () => HM,
	SEMATTRS_AWS_LAMBDA_INVOKED_ARN: () => rP,
	SEMATTRS_CODE_FILEPATH: () => iM,
	SEMATTRS_CODE_FUNCTION: () => oM,
	SEMATTRS_CODE_LINENO: () => aM,
	SEMATTRS_CODE_NAMESPACE: () => sM,
	SEMATTRS_DB_CASSANDRA_CONSISTENCY_LEVEL: () => TP,
	SEMATTRS_DB_CASSANDRA_COORDINATOR_DC: () => fP,
	SEMATTRS_DB_CASSANDRA_COORDINATOR_ID: () => AP,
	SEMATTRS_DB_CASSANDRA_IDEMPOTENCE: () => dP,
	SEMATTRS_DB_CASSANDRA_KEYSPACE: () => lP,
	SEMATTRS_DB_CASSANDRA_PAGE_SIZE: () => EP,
	SEMATTRS_DB_CASSANDRA_SPECULATIVE_EXECUTION_COUNT: () => SP,
	SEMATTRS_DB_CASSANDRA_TABLE: () => pP,
	SEMATTRS_DB_CONNECTION_STRING: () => oP,
	SEMATTRS_DB_HBASE_NAMESPACE: () => hP,
	SEMATTRS_DB_JDBC_DRIVER_CLASSNAME: () => iP,
	SEMATTRS_DB_MONGODB_COLLECTION: () => gP,
	SEMATTRS_DB_MSSQL_INSTANCE_NAME: () => _P,
	SEMATTRS_DB_NAME: () => aP,
	SEMATTRS_DB_OPERATION: () => uP,
	SEMATTRS_DB_REDIS_DATABASE_INDEX: () => mP,
	SEMATTRS_DB_SQL_TABLE: () => RP,
	SEMATTRS_DB_STATEMENT: () => cP,
	SEMATTRS_DB_SYSTEM: () => nP,
	SEMATTRS_DB_USER: () => sP,
	SEMATTRS_ENDUSER_ID: () => ZP,
	SEMATTRS_ENDUSER_ROLE: () => eM,
	SEMATTRS_ENDUSER_SCOPE: () => tM,
	SEMATTRS_EXCEPTION_ESCAPED: () => NP,
	SEMATTRS_EXCEPTION_MESSAGE: () => PP,
	SEMATTRS_EXCEPTION_STACKTRACE: () => MP,
	SEMATTRS_EXCEPTION_TYPE: () => OP,
	SEMATTRS_FAAS_COLDSTART: () => UP,
	SEMATTRS_FAAS_CRON: () => vP,
	SEMATTRS_FAAS_DOCUMENT_COLLECTION: () => IP,
	SEMATTRS_FAAS_DOCUMENT_NAME: () => xP,
	SEMATTRS_FAAS_DOCUMENT_OPERATION: () => bP,
	SEMATTRS_FAAS_DOCUMENT_TIME: () => yP,
	SEMATTRS_FAAS_EXECUTION: () => LP,
	SEMATTRS_FAAS_INVOKED_NAME: () => wP,
	SEMATTRS_FAAS_INVOKED_PROVIDER: () => VP,
	SEMATTRS_FAAS_INVOKED_REGION: () => BP,
	SEMATTRS_FAAS_TIME: () => DP,
	SEMATTRS_FAAS_TRIGGER: () => CP,
	SEMATTRS_HTTP_CLIENT_IP: () => RM,
	SEMATTRS_HTTP_FLAVOR: () => pM,
	SEMATTRS_HTTP_HOST: () => lM,
	SEMATTRS_HTTP_METHOD: () => cM,
	SEMATTRS_HTTP_REQUEST_CONTENT_LENGTH: () => SM,
	SEMATTRS_HTTP_REQUEST_CONTENT_LENGTH_UNCOMPRESSED: () => AM,
	SEMATTRS_HTTP_RESPONSE_CONTENT_LENGTH: () => fM,
	SEMATTRS_HTTP_RESPONSE_CONTENT_LENGTH_UNCOMPRESSED: () => hM,
	SEMATTRS_HTTP_ROUTE: () => gM,
	SEMATTRS_HTTP_SCHEME: () => EM,
	SEMATTRS_HTTP_SERVER_NAME: () => mM,
	SEMATTRS_HTTP_STATUS_CODE: () => TM,
	SEMATTRS_HTTP_TARGET: () => _M,
	SEMATTRS_HTTP_URL: () => uM,
	SEMATTRS_HTTP_USER_AGENT: () => dM,
	SEMATTRS_MESSAGE_COMPRESSED_SIZE: () => mN,
	SEMATTRS_MESSAGE_ID: () => hN,
	SEMATTRS_MESSAGE_TYPE: () => fN,
	SEMATTRS_MESSAGE_UNCOMPRESSED_SIZE: () => gN,
	SEMATTRS_MESSAGING_CONSUMER_ID: () => nN,
	SEMATTRS_MESSAGING_CONVERSATION_ID: () => ZM,
	SEMATTRS_MESSAGING_DESTINATION: () => $M,
	SEMATTRS_MESSAGING_DESTINATION_KIND: () => KM,
	SEMATTRS_MESSAGING_KAFKA_CLIENT_ID: () => aN,
	SEMATTRS_MESSAGING_KAFKA_CONSUMER_GROUP: () => iN,
	SEMATTRS_MESSAGING_KAFKA_MESSAGE_KEY: () => sN,
	SEMATTRS_MESSAGING_KAFKA_PARTITION: () => cN,
	SEMATTRS_MESSAGING_KAFKA_TOMBSTONE: () => uN,
	SEMATTRS_MESSAGING_MESSAGE_ID: () => JM,
	SEMATTRS_MESSAGING_MESSAGE_PAYLOAD_COMPRESSED_SIZE_BYTES: () => tN,
	SEMATTRS_MESSAGING_MESSAGE_PAYLOAD_SIZE_BYTES: () => eN,
	SEMATTRS_MESSAGING_OPERATION: () => rN,
	SEMATTRS_MESSAGING_PROTOCOL: () => zM,
	SEMATTRS_MESSAGING_PROTOCOL_VERSION: () => XM,
	SEMATTRS_MESSAGING_RABBITMQ_ROUTING_KEY: () => oN,
	SEMATTRS_MESSAGING_SYSTEM: () => YM,
	SEMATTRS_MESSAGING_TEMP_DESTINATION: () => WM,
	SEMATTRS_MESSAGING_URL: () => QM,
	SEMATTRS_NET_HOST_CARRIER_ICC: () => QP,
	SEMATTRS_NET_HOST_CARRIER_MCC: () => zP,
	SEMATTRS_NET_HOST_CARRIER_MNC: () => XP,
	SEMATTRS_NET_HOST_CARRIER_NAME: () => WP,
	SEMATTRS_NET_HOST_CONNECTION_SUBTYPE: () => KP,
	SEMATTRS_NET_HOST_CONNECTION_TYPE: () => $P,
	SEMATTRS_NET_HOST_IP: () => jP,
	SEMATTRS_NET_HOST_NAME: () => YP,
	SEMATTRS_NET_HOST_PORT: () => kP,
	SEMATTRS_NET_PEER_IP: () => HP,
	SEMATTRS_NET_PEER_NAME: () => qP,
	SEMATTRS_NET_PEER_PORT: () => FP,
	SEMATTRS_NET_TRANSPORT: () => GP,
	SEMATTRS_PEER_SERVICE: () => JP,
	SEMATTRS_RPC_GRPC_STATUS_CODE: () => TN,
	SEMATTRS_RPC_JSONRPC_ERROR_CODE: () => SN,
	SEMATTRS_RPC_JSONRPC_ERROR_MESSAGE: () => AN,
	SEMATTRS_RPC_JSONRPC_REQUEST_ID: () => dN,
	SEMATTRS_RPC_JSONRPC_VERSION: () => pN,
	SEMATTRS_RPC_METHOD: () => EN,
	SEMATTRS_RPC_SERVICE: () => lN,
	SEMATTRS_RPC_SYSTEM: () => _N,
	SEMATTRS_THREAD_ID: () => rM,
	SEMATTRS_THREAD_NAME: () => nM,
	SEMRESATTRS_AWS_ECS_CLUSTER_ARN: () => lI,
	SEMRESATTRS_AWS_ECS_CONTAINER_ARN: () => _I,
	SEMRESATTRS_AWS_ECS_LAUNCHTYPE: () => EI,
	SEMRESATTRS_AWS_ECS_TASK_ARN: () => TI,
	SEMRESATTRS_AWS_ECS_TASK_FAMILY: () => pI,
	SEMRESATTRS_AWS_ECS_TASK_REVISION: () => dI,
	SEMRESATTRS_AWS_EKS_CLUSTER_ARN: () => SI,
	SEMRESATTRS_AWS_LOG_GROUP_ARNS: () => fI,
	SEMRESATTRS_AWS_LOG_GROUP_NAMES: () => AI,
	SEMRESATTRS_AWS_LOG_STREAM_ARNS: () => mI,
	SEMRESATTRS_AWS_LOG_STREAM_NAMES: () => hI,
	SEMRESATTRS_CLOUD_ACCOUNT_ID: () => iI,
	SEMRESATTRS_CLOUD_AVAILABILITY_ZONE: () => cI,
	SEMRESATTRS_CLOUD_PLATFORM: () => uI,
	SEMRESATTRS_CLOUD_PROVIDER: () => sI,
	SEMRESATTRS_CLOUD_REGION: () => aI,
	SEMRESATTRS_CONTAINER_ID: () => RI,
	SEMRESATTRS_CONTAINER_IMAGE_NAME: () => PI,
	SEMRESATTRS_CONTAINER_IMAGE_TAG: () => MI,
	SEMRESATTRS_CONTAINER_NAME: () => gI,
	SEMRESATTRS_CONTAINER_RUNTIME: () => OI,
	SEMRESATTRS_DEPLOYMENT_ENVIRONMENT: () => NI,
	SEMRESATTRS_DEVICE_ID: () => CI,
	SEMRESATTRS_DEVICE_MODEL_IDENTIFIER: () => LI,
	SEMRESATTRS_DEVICE_MODEL_NAME: () => II,
	SEMRESATTRS_FAAS_ID: () => yI,
	SEMRESATTRS_FAAS_INSTANCE: () => DI,
	SEMRESATTRS_FAAS_MAX_MEMORY: () => vI,
	SEMRESATTRS_FAAS_NAME: () => bI,
	SEMRESATTRS_FAAS_VERSION: () => xI,
	SEMRESATTRS_HOST_ARCH: () => BI,
	SEMRESATTRS_HOST_ID: () => UI,
	SEMRESATTRS_HOST_IMAGE_ID: () => HI,
	SEMRESATTRS_HOST_IMAGE_NAME: () => GI,
	SEMRESATTRS_HOST_IMAGE_VERSION: () => FI,
	SEMRESATTRS_HOST_NAME: () => wI,
	SEMRESATTRS_HOST_TYPE: () => VI,
	SEMRESATTRS_K8S_CLUSTER_NAME: () => qI,
	SEMRESATTRS_K8S_CONTAINER_NAME: () => WI,
	SEMRESATTRS_K8S_CRONJOB_NAME: () => ib,
	SEMRESATTRS_K8S_CRONJOB_UID: () => sb,
	SEMRESATTRS_K8S_DAEMONSET_NAME: () => rb,
	SEMRESATTRS_K8S_DAEMONSET_UID: () => tb,
	SEMRESATTRS_K8S_DEPLOYMENT_NAME: () => JI,
	SEMRESATTRS_K8S_DEPLOYMENT_UID: () => QI,
	SEMRESATTRS_K8S_JOB_NAME: () => ob,
	SEMRESATTRS_K8S_JOB_UID: () => nb,
	SEMRESATTRS_K8S_NAMESPACE_NAME: () => YI,
	SEMRESATTRS_K8S_NODE_NAME: () => jI,
	SEMRESATTRS_K8S_NODE_UID: () => kI,
	SEMRESATTRS_K8S_POD_NAME: () => KI,
	SEMRESATTRS_K8S_POD_UID: () => $I,
	SEMRESATTRS_K8S_REPLICASET_NAME: () => XI,
	SEMRESATTRS_K8S_REPLICASET_UID: () => zI,
	SEMRESATTRS_K8S_STATEFULSET_NAME: () => eb,
	SEMRESATTRS_K8S_STATEFULSET_UID: () => ZI,
	SEMRESATTRS_OS_DESCRIPTION: () => cb,
	SEMRESATTRS_OS_NAME: () => ub,
	SEMRESATTRS_OS_TYPE: () => ab,
	SEMRESATTRS_OS_VERSION: () => _b,
	SEMRESATTRS_PROCESS_COMMAND: () => pb,
	SEMRESATTRS_PROCESS_COMMAND_ARGS: () => Sb,
	SEMRESATTRS_PROCESS_COMMAND_LINE: () => db,
	SEMRESATTRS_PROCESS_EXECUTABLE_NAME: () => Eb,
	SEMRESATTRS_PROCESS_EXECUTABLE_PATH: () => Tb,
	SEMRESATTRS_PROCESS_OWNER: () => Ab,
	SEMRESATTRS_PROCESS_PID: () => lb,
	SEMRESATTRS_PROCESS_RUNTIME_DESCRIPTION: () => mb,
	SEMRESATTRS_PROCESS_RUNTIME_NAME: () => fb,
	SEMRESATTRS_PROCESS_RUNTIME_VERSION: () => hb,
	SEMRESATTRS_SERVICE_INSTANCE_ID: () => Ob,
	SEMRESATTRS_SERVICE_NAME: () => gb,
	SEMRESATTRS_SERVICE_NAMESPACE: () => Rb,
	SEMRESATTRS_SERVICE_VERSION: () => Pb,
	SEMRESATTRS_TELEMETRY_AUTO_VERSION: () => Lb,
	SEMRESATTRS_TELEMETRY_SDK_LANGUAGE: () => Nb,
	SEMRESATTRS_TELEMETRY_SDK_NAME: () => Mb,
	SEMRESATTRS_TELEMETRY_SDK_VERSION: () => Cb,
	SEMRESATTRS_WEBENGINE_DESCRIPTION: () => yb,
	SEMRESATTRS_WEBENGINE_NAME: () => Ib,
	SEMRESATTRS_WEBENGINE_VERSION: () => bb,
	SIGNALR_CONNECTION_STATUS_VALUE_APP_SHUTDOWN: () => UD,
	SIGNALR_CONNECTION_STATUS_VALUE_NORMAL_CLOSURE: () => wD,
	SIGNALR_CONNECTION_STATUS_VALUE_TIMEOUT: () => VD,
	SIGNALR_TRANSPORT_VALUE_LONG_POLLING: () => GD,
	SIGNALR_TRANSPORT_VALUE_SERVER_SENT_EVENTS: () => HD,
	SIGNALR_TRANSPORT_VALUE_WEB_SOCKETS: () => FD,
	SemanticAttributes: () => RN,
	SemanticResourceAttributes: () => xb,
	TELEMETRYSDKLANGUAGEVALUES_CPP: () => My,
	TELEMETRYSDKLANGUAGEVALUES_DOTNET: () => Ny,
	TELEMETRYSDKLANGUAGEVALUES_ERLANG: () => Cy,
	TELEMETRYSDKLANGUAGEVALUES_GO: () => Ly,
	TELEMETRYSDKLANGUAGEVALUES_JAVA: () => Iy,
	TELEMETRYSDKLANGUAGEVALUES_NODEJS: () => by,
	TELEMETRYSDKLANGUAGEVALUES_PHP: () => yy,
	TELEMETRYSDKLANGUAGEVALUES_PYTHON: () => xy,
	TELEMETRYSDKLANGUAGEVALUES_RUBY: () => Dy,
	TELEMETRYSDKLANGUAGEVALUES_WEBJS: () => vy,
	TELEMETRY_SDK_LANGUAGE_VALUE_CPP: () => jD,
	TELEMETRY_SDK_LANGUAGE_VALUE_DOTNET: () => kD,
	TELEMETRY_SDK_LANGUAGE_VALUE_ERLANG: () => YD,
	TELEMETRY_SDK_LANGUAGE_VALUE_GO: () => $D,
	TELEMETRY_SDK_LANGUAGE_VALUE_JAVA: () => KD,
	TELEMETRY_SDK_LANGUAGE_VALUE_NODEJS: () => WD,
	TELEMETRY_SDK_LANGUAGE_VALUE_PHP: () => zD,
	TELEMETRY_SDK_LANGUAGE_VALUE_PYTHON: () => XD,
	TELEMETRY_SDK_LANGUAGE_VALUE_RUBY: () => QD,
	TELEMETRY_SDK_LANGUAGE_VALUE_RUST: () => JD,
	TELEMETRY_SDK_LANGUAGE_VALUE_SWIFT: () => ZD,
	TELEMETRY_SDK_LANGUAGE_VALUE_WEBJS: () => ev,
	TelemetrySdkLanguageValues: () => Uy
});
var Cr = m(() => {
	Yp(), AA(), fA(), hA(), mA();
});
var gA = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ATTR_PROCESS_RUNTIME_NAME = void 0, e.ATTR_PROCESS_RUNTIME_NAME = `process.runtime.name`;
});
var RA = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.SDK_INFO = void 0;
	var r = e_(), a = (Cr(), b$1(Nr)), o = gA();
	e.SDK_INFO = {
		[a.ATTR_TELEMETRY_SDK_NAME]: `opentelemetry`,
		[o.ATTR_PROCESS_RUNTIME_NAME]: `node`,
		[a.ATTR_TELEMETRY_SDK_LANGUAGE]: a.TELEMETRY_SDK_LANGUAGE_VALUE_NODEJS,
		[a.ATTR_TELEMETRY_SDK_VERSION]: r.VERSION
	};
});
var OA = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.otperformance = e.SDK_INFO = e._globalThis = e.getStringListFromEnv = e.getNumberFromEnv = e.getBooleanFromEnv = e.getStringFromEnv = void 0;
	var r = Ju();
	Object.defineProperty(e, "getStringFromEnv", {
		enumerable: !0,
		get: function() {
			return r.getStringFromEnv;
		}
	}), Object.defineProperty(e, "getBooleanFromEnv", {
		enumerable: !0,
		get: function() {
			return r.getBooleanFromEnv;
		}
	}), Object.defineProperty(e, "getNumberFromEnv", {
		enumerable: !0,
		get: function() {
			return r.getNumberFromEnv;
		}
	}), Object.defineProperty(e, "getStringListFromEnv", {
		enumerable: !0,
		get: function() {
			return r.getStringListFromEnv;
		}
	});
	var a = Zu();
	Object.defineProperty(e, "_globalThis", {
		enumerable: !0,
		get: function() {
			return a._globalThis;
		}
	});
	var o = RA();
	Object.defineProperty(e, "SDK_INFO", {
		enumerable: !0,
		get: function() {
			return o.SDK_INFO;
		}
	}), e.otperformance = performance;
});
var mi = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.getStringListFromEnv = e.getNumberFromEnv = e.getStringFromEnv = e.getBooleanFromEnv = e.otperformance = e._globalThis = e.SDK_INFO = void 0;
	var r = OA();
	Object.defineProperty(e, "SDK_INFO", {
		enumerable: !0,
		get: function() {
			return r.SDK_INFO;
		}
	}), Object.defineProperty(e, "_globalThis", {
		enumerable: !0,
		get: function() {
			return r._globalThis;
		}
	}), Object.defineProperty(e, "otperformance", {
		enumerable: !0,
		get: function() {
			return r.otperformance;
		}
	}), Object.defineProperty(e, "getBooleanFromEnv", {
		enumerable: !0,
		get: function() {
			return r.getBooleanFromEnv;
		}
	}), Object.defineProperty(e, "getStringFromEnv", {
		enumerable: !0,
		get: function() {
			return r.getStringFromEnv;
		}
	}), Object.defineProperty(e, "getNumberFromEnv", {
		enumerable: !0,
		get: function() {
			return r.getNumberFromEnv;
		}
	}), Object.defineProperty(e, "getStringListFromEnv", {
		enumerable: !0,
		get: function() {
			return r.getStringListFromEnv;
		}
	});
});
var CA = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.addHrTimes = e.isTimeInput = e.isTimeInputHrTime = e.hrTimeToMicroseconds = e.hrTimeToMilliseconds = e.hrTimeToNanoseconds = e.hrTimeToTimeStamp = e.hrTimeDuration = e.timeInputToHrTime = e.hrTime = e.getTimeOrigin = e.millisToHrTime = void 0;
	var r = mi(), a = 9, o = 10 ** 6, c = 10 ** a;
	function u(e) {
		let r = e / 1e3;
		return [Math.trunc(r), Math.round(e % 1e3 * o)];
	}
	e.millisToHrTime = u;
	function d() {
		return r.otperformance.timeOrigin;
	}
	e.getTimeOrigin = d;
	function f(e) {
		return S(u(r.otperformance.timeOrigin), u(typeof e == `number` ? e : r.otperformance.now()));
	}
	e.hrTime = f;
	function p(e) {
		if (y(e)) return e;
		if (typeof e == `number`) return e < r.otperformance.timeOrigin ? f(e) : u(e);
		if (e instanceof Date) return u(e.getTime());
		throw TypeError(`Invalid input type`);
	}
	e.timeInputToHrTime = p;
	function m(e, r) {
		let a = r[0] - e[0], o = r[1] - e[1];
		return o < 0 && (--a, o += c), [a, o];
	}
	e.hrTimeDuration = m;
	function h(e) {
		let r = a, o = `${`0`.repeat(r)}${e[1]}Z`, c = o.substring(o.length - r - 1);
		return (/* @__PURE__ */ new Date(e[0] * 1e3)).toISOString().replace(`000Z`, c);
	}
	e.hrTimeToTimeStamp = h;
	function g(e) {
		return e[0] * c + e[1];
	}
	e.hrTimeToNanoseconds = g;
	function _(e) {
		return e[0] * 1e3 + e[1] / 1e6;
	}
	e.hrTimeToMilliseconds = _;
	function v(e) {
		return e[0] * 1e6 + e[1] / 1e3;
	}
	e.hrTimeToMicroseconds = v;
	function y(e) {
		return Array.isArray(e) && e.length === 2 && typeof e[0] == `number` && typeof e[1] == `number`;
	}
	e.isTimeInputHrTime = y;
	function b(e) {
		return y(e) || typeof e == `number` || e instanceof Date;
	}
	e.isTimeInput = b;
	function S(e, r) {
		let a = [e[0] + r[0], e[1] + r[1]];
		return a[1] >= c && (a[1] -= c, a[0] += 1), a;
	}
	e.addHrTimes = S;
});
var LA = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.unrefTimer = void 0;
	function r(e) {
		typeof e != `number` && e.unref();
	}
	e.unrefTimer = r;
});
var IA = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ExportResultCode = void 0;
	var r;
	(function(e) {
		e[e.SUCCESS = 0] = `SUCCESS`, e[e.FAILED = 1] = `FAILED`;
	})(e.ExportResultCode ||= {});
});
var yA = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.CompositePropagator = void 0;
	var r = (S(), b$1(x));
	e.CompositePropagator = class {
		_propagators;
		_fields;
		constructor(e = {}) {
			this._propagators = e.propagators ?? [], this._fields = Array.from(new Set(this._propagators.map((e) => typeof e.fields == `function` ? e.fields() : []).reduce((e, r) => e.concat(r), [])));
		}
		inject(e, a, o) {
			for (let c of this._propagators) try {
				c.inject(e, a, o);
			} catch (e) {
				r.diag.warn(`Failed to inject with ${c.constructor.name}. Err: ${e.message}`);
			}
		}
		extract(e, a, o) {
			return this._propagators.reduce((e, c) => {
				try {
					return c.extract(e, a, o);
				} catch (e) {
					r.diag.warn(`Failed to extract with ${c.constructor.name}. Err: ${e.message}`);
				}
				return e;
			}, e);
		}
		fields() {
			return this._fields.slice();
		}
	};
});
var xA = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.validateValue = e.validateKey = void 0;
	var r = `[_0-9a-z-*/]`, a = `[a-z]${r}{0,255}`, o = `[a-z0-9]${r}{0,240}@[a-z]${r}{0,13}`, c = RegExp(`^(?:${a}|${o})$`), u = /^[ -~]{0,255}[!-~]$/, d = /,|=/;
	function f(e) {
		return c.test(e);
	}
	e.validateKey = f;
	function p(e) {
		return u.test(e) && !d.test(e);
	}
	e.validateValue = p;
});
var Mi = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.TraceState = void 0;
	var r = xA(), a = 32, o = 512, c = `,`, u = `=`;
	e.TraceState = class e {
		_internalState = /* @__PURE__ */ new Map();
		constructor(e) {
			e && this._parse(e);
		}
		set(e, r) {
			let a = this._clone();
			return a._internalState.has(e) && a._internalState.delete(e), a._internalState.set(e, r), a;
		}
		unset(e) {
			let r = this._clone();
			return r._internalState.delete(e), r;
		}
		get(e) {
			return this._internalState.get(e);
		}
		serialize() {
			return this._keys().reduce((e, r) => (e.push(r + u + this.get(r)), e), []).join(c);
		}
		_parse(e) {
			e.length > o || (this._internalState = e.split(c).reverse().reduce((e, a) => {
				let o = a.trim(), c = o.indexOf(u);
				if (c !== -1) {
					let u = o.slice(0, c), d = o.slice(c + 1, a.length);
					(0, r.validateKey)(u) && (0, r.validateValue)(d) && e.set(u, d);
				}
				return e;
			}, /* @__PURE__ */ new Map()), this._internalState.size > a && (this._internalState = new Map(Array.from(this._internalState.entries()).reverse().slice(0, a))));
		}
		_keys() {
			return Array.from(this._internalState.keys()).reverse();
		}
		_clone() {
			let r = new e();
			return r._internalState = new Map(this._internalState), r;
		}
	};
});
var BA = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.W3CTraceContextPropagator = e.parseTraceParent = e.TRACE_STATE_HEADER = e.TRACE_PARENT_HEADER = void 0;
	var r = (S(), b$1(x)), a = Mr(), o = Mi();
	e.TRACE_PARENT_HEADER = `traceparent`, e.TRACE_STATE_HEADER = `tracestate`;
	var c = `00`, u = RegExp(`^\\s?((?!ff)[\\da-f]{2})-((?![0]{32})[\\da-f]{32})-((?![0]{16})[\\da-f]{16})-([\\da-f]{2})(-.*)?\\s?$`);
	function d(e) {
		let r = u.exec(e);
		return !r || r[1] === `00` && r[5] ? null : {
			traceId: r[2],
			spanId: r[3],
			traceFlags: parseInt(r[4], 16)
		};
	}
	e.parseTraceParent = d, e.W3CTraceContextPropagator = class {
		inject(o, u, d) {
			let f = r.trace.getSpanContext(o);
			if (!f || (0, a.isTracingSuppressed)(o) || !(0, r.isSpanContextValid)(f)) return;
			let p = `${c}-${f.traceId}-${f.spanId}-0${Number(f.traceFlags || r.TraceFlags.NONE).toString(16)}`;
			d.set(u, e.TRACE_PARENT_HEADER, p), f.traceState && d.set(u, e.TRACE_STATE_HEADER, f.traceState.serialize());
		}
		extract(a, c, u) {
			let f = u.get(c, e.TRACE_PARENT_HEADER);
			if (!f) return a;
			let p = Array.isArray(f) ? f[0] : f;
			if (typeof p != `string`) return a;
			let m = d(p);
			if (!m) return a;
			m.isRemote = !0;
			let h = u.get(c, e.TRACE_STATE_HEADER);
			if (h) {
				let e = Array.isArray(h) ? h.join(`,`) : h;
				m.traceState = new o.TraceState(typeof e == `string` ? e : void 0);
			}
			return r.trace.setSpanContext(a, m);
		}
		fields() {
			return [e.TRACE_PARENT_HEADER, e.TRACE_STATE_HEADER];
		}
	};
});
var GA = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.getRPCMetadata = e.deleteRPCMetadata = e.setRPCMetadata = e.RPCType = void 0;
	var r = (0, (S(), b$1(x)).createContextKey)(`OpenTelemetry SDK Context Key RPC_METADATA`), a;
	(function(e) {
		e.HTTP = `http`;
	})(e.RPCType ||= {});
	function o(e, a) {
		return e.setValue(r, a);
	}
	e.setRPCMetadata = o;
	function c(e) {
		return e.deleteValue(r);
	}
	e.deleteRPCMetadata = c;
	function u(e) {
		return e.getValue(r);
	}
	e.getRPCMetadata = u;
});
var kA = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.isPlainObject = void 0;
	var r = `[object Object]`, a = `[object Null]`, o = `[object Undefined]`, c = Function.prototype.toString, u = c.call(Object), d = Object.getPrototypeOf, f = Object.prototype, p = f.hasOwnProperty, m = Symbol ? Symbol.toStringTag : void 0, h = f.toString;
	function g(e) {
		if (!_(e) || v(e) !== r) return !1;
		let a = d(e);
		if (a === null) return !0;
		let o = p.call(a, `constructor`) && a.constructor;
		return typeof o == `function` && o instanceof o && c.call(o) === u;
	}
	e.isPlainObject = g;
	function _(e) {
		return typeof e == `object` && !!e;
	}
	function v(e) {
		return e == null ? e === void 0 ? o : a : m && m in Object(e) ? y(e) : b(e);
	}
	function y(e) {
		let r = p.call(e, m), a = e[m], o = !1;
		try {
			e[m] = void 0, o = !0;
		} catch {}
		let c = h.call(e);
		return o && (r ? e[m] = a : delete e[m]), c;
	}
	function b(e) {
		return h.call(e);
	}
});
var zA = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.merge = void 0;
	var r = kA(), a = 20;
	function o(...e) {
		let r = e.shift(), a = /* @__PURE__ */ new WeakMap();
		for (; e.length > 0;) r = u(r, e.shift(), 0, a);
		return r;
	}
	e.merge = o;
	function c(e) {
		return f(e) ? e.slice() : e;
	}
	function u(e, r, o = 0, _) {
		let v;
		if (!(o > a)) {
			if (o++, h(e) || h(r) || p(r)) v = c(r);
			else if (f(e)) {
				if (v = e.slice(), f(r)) for (let e = 0, a = r.length; e < a; e++) v.push(c(r[e]));
				else if (m(r)) {
					let e = Object.keys(r);
					for (let a = 0, o = e.length; a < o; a++) {
						let o = e[a];
						v[o] = c(r[o]);
					}
				}
			} else if (m(e)) {
				if (m(r)) {
					if (!g(e, r)) return r;
					v = Object.assign({}, e);
					let a = Object.keys(r);
					for (let c = 0, f = a.length; c < f; c++) {
						let f = a[c], p = r[f];
						if (h(p)) typeof p > `u` ? delete v[f] : v[f] = p;
						else {
							let a = v[f], c = p;
							if (d(e, f, _) || d(r, f, _)) delete v[f];
							else {
								if (m(a) && m(c)) {
									let o = _.get(a) || [], u = _.get(c) || [];
									o.push({
										obj: e,
										key: f
									}), u.push({
										obj: r,
										key: f
									}), _.set(a, o), _.set(c, u);
								}
								v[f] = u(v[f], p, o, _);
							}
						}
					}
				} else v = r;
			}
			return v;
		}
	}
	function d(e, r, a) {
		let o = a.get(e[r]) || [];
		for (let a = 0, c = o.length; a < c; a++) {
			let c = o[a];
			if (c.key === r && c.obj === e) return !0;
		}
		return !1;
	}
	function f(e) {
		return Array.isArray(e);
	}
	function p(e) {
		return typeof e == `function`;
	}
	function m(e) {
		return !h(e) && !f(e) && !p(e) && typeof e == `object`;
	}
	function h(e) {
		return typeof e == `string` || typeof e == `number` || typeof e == `boolean` || typeof e > `u` || e instanceof Date || e instanceof RegExp || e === null;
	}
	function g(e, a) {
		return !(!(0, r.isPlainObject)(e) || !(0, r.isPlainObject)(a));
	}
});
var XA = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.callWithTimeout = e.TimeoutError = void 0;
	var r = class e extends Error {
		constructor(r) {
			super(r), Object.setPrototypeOf(this, e.prototype);
		}
	};
	e.TimeoutError = r;
	function a(e, a) {
		let o, c = new Promise(function(e, c) {
			o = setTimeout(function() {
				c(new r(`Operation timed out.`));
			}, a);
		});
		return Promise.race([e, c]).then((e) => (clearTimeout(o), e), (e) => {
			throw clearTimeout(o), e;
		});
	}
	e.callWithTimeout = a;
});
var JA = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.isUrlIgnored = e.urlMatches = void 0;
	function r(e, r) {
		return typeof r == `string` ? e === r : !!e.match(r);
	}
	e.urlMatches = r;
	function a(e, a) {
		if (!a) return !1;
		for (let o of a) if (r(e, o)) return !0;
		return !1;
	}
	e.isUrlIgnored = a;
});
var ZA = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.Deferred = void 0, e.Deferred = class {
		_promise;
		_resolve;
		_reject;
		constructor() {
			this._promise = new Promise((e, r) => {
				this._resolve = e, this._reject = r;
			});
		}
		get promise() {
			return this._promise;
		}
		resolve(e) {
			this._resolve(e);
		}
		reject(e) {
			this._reject(e);
		}
	};
});
var ef = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.BindOnceFuture = void 0;
	var r = ZA();
	e.BindOnceFuture = class {
		_isCalled = !1;
		_deferred = new r.Deferred();
		_callback;
		_that;
		constructor(e, r) {
			this._callback = e, this._that = r;
		}
		get isCalled() {
			return this._isCalled;
		}
		get promise() {
			return this._deferred.promise;
		}
		call(...e) {
			if (!this._isCalled) {
				this._isCalled = !0;
				try {
					Promise.resolve(this._callback.call(this._that, ...e)).then((e) => this._deferred.resolve(e), (e) => this._deferred.reject(e));
				} catch (e) {
					this._deferred.reject(e);
				}
			}
			return this._deferred.promise;
		}
	};
});
var rf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.diagLogLevelFromString = void 0;
	var r = (S(), b$1(x)), a = {
		ALL: r.DiagLogLevel.ALL,
		VERBOSE: r.DiagLogLevel.VERBOSE,
		DEBUG: r.DiagLogLevel.DEBUG,
		INFO: r.DiagLogLevel.INFO,
		WARN: r.DiagLogLevel.WARN,
		ERROR: r.DiagLogLevel.ERROR,
		NONE: r.DiagLogLevel.NONE
	};
	function o(e) {
		if (e != null) return a[e.toUpperCase()] ?? (r.diag.warn(`Unknown log level "${e}", expected one of ${Object.keys(a)}, using default`), r.DiagLogLevel.INFO);
	}
	e.diagLogLevelFromString = o;
});
var of = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e._export = void 0;
	var r = (S(), b$1(x)), a = Mr();
	function o(e, o) {
		return new Promise((c) => {
			r.context.with((0, a.suppressTracing)(r.context.active()), () => {
				e.export(o, (e) => {
					c(e);
				});
			});
		});
	}
	e._export = o;
});
var N = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.internal = e.diagLogLevelFromString = e.BindOnceFuture = e.urlMatches = e.isUrlIgnored = e.callWithTimeout = e.TimeoutError = e.merge = e.TraceState = e.unsuppressTracing = e.suppressTracing = e.isTracingSuppressed = e.setRPCMetadata = e.getRPCMetadata = e.deleteRPCMetadata = e.RPCType = e.parseTraceParent = e.W3CTraceContextPropagator = e.TRACE_STATE_HEADER = e.TRACE_PARENT_HEADER = e.CompositePropagator = e.otperformance = e.getStringListFromEnv = e.getNumberFromEnv = e.getBooleanFromEnv = e.getStringFromEnv = e._globalThis = e.SDK_INFO = e.parseKeyPairsIntoRecord = e.ExportResultCode = e.unrefTimer = e.timeInputToHrTime = e.millisToHrTime = e.isTimeInputHrTime = e.isTimeInput = e.hrTimeToTimeStamp = e.hrTimeToNanoseconds = e.hrTimeToMilliseconds = e.hrTimeToMicroseconds = e.hrTimeDuration = e.hrTime = e.getTimeOrigin = e.addHrTimes = e.loggingErrorHandler = e.setGlobalErrorHandler = e.globalErrorHandler = e.sanitizeAttributes = e.isAttributeValue = e.AnchoredClock = e.W3CBaggagePropagator = void 0;
	var r = Hu();
	Object.defineProperty(e, "W3CBaggagePropagator", {
		enumerable: !0,
		get: function() {
			return r.W3CBaggagePropagator;
		}
	});
	var a = Fu();
	Object.defineProperty(e, "AnchoredClock", {
		enumerable: !0,
		get: function() {
			return a.AnchoredClock;
		}
	});
	var o = $u();
	Object.defineProperty(e, "isAttributeValue", {
		enumerable: !0,
		get: function() {
			return o.isAttributeValue;
		}
	}), Object.defineProperty(e, "sanitizeAttributes", {
		enumerable: !0,
		get: function() {
			return o.sanitizeAttributes;
		}
	});
	var c = Wu();
	Object.defineProperty(e, "globalErrorHandler", {
		enumerable: !0,
		get: function() {
			return c.globalErrorHandler;
		}
	}), Object.defineProperty(e, "setGlobalErrorHandler", {
		enumerable: !0,
		get: function() {
			return c.setGlobalErrorHandler;
		}
	});
	var u = fi();
	Object.defineProperty(e, "loggingErrorHandler", {
		enumerable: !0,
		get: function() {
			return u.loggingErrorHandler;
		}
	});
	var d = CA();
	Object.defineProperty(e, "addHrTimes", {
		enumerable: !0,
		get: function() {
			return d.addHrTimes;
		}
	}), Object.defineProperty(e, "getTimeOrigin", {
		enumerable: !0,
		get: function() {
			return d.getTimeOrigin;
		}
	}), Object.defineProperty(e, "hrTime", {
		enumerable: !0,
		get: function() {
			return d.hrTime;
		}
	}), Object.defineProperty(e, "hrTimeDuration", {
		enumerable: !0,
		get: function() {
			return d.hrTimeDuration;
		}
	}), Object.defineProperty(e, "hrTimeToMicroseconds", {
		enumerable: !0,
		get: function() {
			return d.hrTimeToMicroseconds;
		}
	}), Object.defineProperty(e, "hrTimeToMilliseconds", {
		enumerable: !0,
		get: function() {
			return d.hrTimeToMilliseconds;
		}
	}), Object.defineProperty(e, "hrTimeToNanoseconds", {
		enumerable: !0,
		get: function() {
			return d.hrTimeToNanoseconds;
		}
	}), Object.defineProperty(e, "hrTimeToTimeStamp", {
		enumerable: !0,
		get: function() {
			return d.hrTimeToTimeStamp;
		}
	}), Object.defineProperty(e, "isTimeInput", {
		enumerable: !0,
		get: function() {
			return d.isTimeInput;
		}
	}), Object.defineProperty(e, "isTimeInputHrTime", {
		enumerable: !0,
		get: function() {
			return d.isTimeInputHrTime;
		}
	}), Object.defineProperty(e, "millisToHrTime", {
		enumerable: !0,
		get: function() {
			return d.millisToHrTime;
		}
	}), Object.defineProperty(e, "timeInputToHrTime", {
		enumerable: !0,
		get: function() {
			return d.timeInputToHrTime;
		}
	});
	var f = LA();
	Object.defineProperty(e, "unrefTimer", {
		enumerable: !0,
		get: function() {
			return f.unrefTimer;
		}
	});
	var p = IA();
	Object.defineProperty(e, "ExportResultCode", {
		enumerable: !0,
		get: function() {
			return p.ExportResultCode;
		}
	});
	var m = Ti();
	Object.defineProperty(e, "parseKeyPairsIntoRecord", {
		enumerable: !0,
		get: function() {
			return m.parseKeyPairsIntoRecord;
		}
	});
	var h = mi();
	Object.defineProperty(e, "SDK_INFO", {
		enumerable: !0,
		get: function() {
			return h.SDK_INFO;
		}
	}), Object.defineProperty(e, "_globalThis", {
		enumerable: !0,
		get: function() {
			return h._globalThis;
		}
	}), Object.defineProperty(e, "getStringFromEnv", {
		enumerable: !0,
		get: function() {
			return h.getStringFromEnv;
		}
	}), Object.defineProperty(e, "getBooleanFromEnv", {
		enumerable: !0,
		get: function() {
			return h.getBooleanFromEnv;
		}
	}), Object.defineProperty(e, "getNumberFromEnv", {
		enumerable: !0,
		get: function() {
			return h.getNumberFromEnv;
		}
	}), Object.defineProperty(e, "getStringListFromEnv", {
		enumerable: !0,
		get: function() {
			return h.getStringListFromEnv;
		}
	}), Object.defineProperty(e, "otperformance", {
		enumerable: !0,
		get: function() {
			return h.otperformance;
		}
	});
	var g = yA();
	Object.defineProperty(e, "CompositePropagator", {
		enumerable: !0,
		get: function() {
			return g.CompositePropagator;
		}
	});
	var _ = BA();
	Object.defineProperty(e, "TRACE_PARENT_HEADER", {
		enumerable: !0,
		get: function() {
			return _.TRACE_PARENT_HEADER;
		}
	}), Object.defineProperty(e, "TRACE_STATE_HEADER", {
		enumerable: !0,
		get: function() {
			return _.TRACE_STATE_HEADER;
		}
	}), Object.defineProperty(e, "W3CTraceContextPropagator", {
		enumerable: !0,
		get: function() {
			return _.W3CTraceContextPropagator;
		}
	}), Object.defineProperty(e, "parseTraceParent", {
		enumerable: !0,
		get: function() {
			return _.parseTraceParent;
		}
	});
	var v = GA();
	Object.defineProperty(e, "RPCType", {
		enumerable: !0,
		get: function() {
			return v.RPCType;
		}
	}), Object.defineProperty(e, "deleteRPCMetadata", {
		enumerable: !0,
		get: function() {
			return v.deleteRPCMetadata;
		}
	}), Object.defineProperty(e, "getRPCMetadata", {
		enumerable: !0,
		get: function() {
			return v.getRPCMetadata;
		}
	}), Object.defineProperty(e, "setRPCMetadata", {
		enumerable: !0,
		get: function() {
			return v.setRPCMetadata;
		}
	});
	var y = Mr();
	Object.defineProperty(e, "isTracingSuppressed", {
		enumerable: !0,
		get: function() {
			return y.isTracingSuppressed;
		}
	}), Object.defineProperty(e, "suppressTracing", {
		enumerable: !0,
		get: function() {
			return y.suppressTracing;
		}
	}), Object.defineProperty(e, "unsuppressTracing", {
		enumerable: !0,
		get: function() {
			return y.unsuppressTracing;
		}
	});
	var b = Mi();
	Object.defineProperty(e, "TraceState", {
		enumerable: !0,
		get: function() {
			return b.TraceState;
		}
	});
	var S = zA();
	Object.defineProperty(e, "merge", {
		enumerable: !0,
		get: function() {
			return S.merge;
		}
	});
	var C = XA();
	Object.defineProperty(e, "TimeoutError", {
		enumerable: !0,
		get: function() {
			return C.TimeoutError;
		}
	}), Object.defineProperty(e, "callWithTimeout", {
		enumerable: !0,
		get: function() {
			return C.callWithTimeout;
		}
	});
	var w = JA();
	Object.defineProperty(e, "isUrlIgnored", {
		enumerable: !0,
		get: function() {
			return w.isUrlIgnored;
		}
	}), Object.defineProperty(e, "urlMatches", {
		enumerable: !0,
		get: function() {
			return w.urlMatches;
		}
	});
	var T = ef();
	Object.defineProperty(e, "BindOnceFuture", {
		enumerable: !0,
		get: function() {
			return T.BindOnceFuture;
		}
	});
	var E = rf();
	Object.defineProperty(e, "diagLogLevelFromString", {
		enumerable: !0,
		get: function() {
			return E.diagLogLevelFromString;
		}
	}), e.internal = { _export: of()._export };
});
var xi = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.defaultServiceName = void 0;
	var r = typeof process == `object` && typeof process.argv0 == `string` && process.argv0.length > 0 ? `unknown_service:${process.argv0}` : `unknown_service`;
	function a() {
		return r;
	}
	e.defaultServiceName = a;
});
var _f = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.isPromiseLike = void 0, e.isPromiseLike = (e) => typeof e == `object` && !!e && typeof e.then == `function`;
});
var Ui = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.defaultResource = e.emptyResource = e.resourceFromDetectedResource = e.resourceFromAttributes = void 0;
	var r = (S(), b$1(x)), a = N(), o = (Cr(), b$1(Nr)), c = xi(), u = _f(), d = class e {
		_rawAttributes;
		_asyncAttributesPending = !1;
		_schemaUrl;
		_memoizedAttributes;
		static FromAttributeList(r, a) {
			let o = new e({}, a);
			return o._rawAttributes = g(r), o._asyncAttributesPending = r.filter(([e, r]) => (0, u.isPromiseLike)(r)).length > 0, o;
		}
		constructor(e, r) {
			let a = e.attributes ?? {};
			this._rawAttributes = Object.entries(a).map(([e, r]) => ((0, u.isPromiseLike)(r) && (this._asyncAttributesPending = !0), [e, r])), this._rawAttributes = g(this._rawAttributes), this._schemaUrl = _(r?.schemaUrl);
		}
		get asyncAttributesPending() {
			return this._asyncAttributesPending;
		}
		async waitForAsyncAttributes() {
			if (this.asyncAttributesPending) {
				for (let e = 0; e < this._rawAttributes.length; e++) {
					let [r, a] = this._rawAttributes[e];
					this._rawAttributes[e] = [r, (0, u.isPromiseLike)(a) ? await a : a];
				}
				this._asyncAttributesPending = !1;
			}
		}
		get attributes() {
			if (this.asyncAttributesPending && r.diag.error(`Accessing resource attributes before async attributes settled`), this._memoizedAttributes) return this._memoizedAttributes;
			let e = {};
			for (let [a, o] of this._rawAttributes) (0, u.isPromiseLike)(o) ? r.diag.debug(`Unsettled resource attribute ${a} skipped`) : o != null && (e[a] ??= o);
			return this._asyncAttributesPending || (this._memoizedAttributes = e), e;
		}
		getRawAttributes() {
			return this._rawAttributes;
		}
		get schemaUrl() {
			return this._schemaUrl;
		}
		merge(r) {
			if (r == null) return this;
			let a = v(this, r), o = a ? { schemaUrl: a } : void 0;
			return e.FromAttributeList([...r.getRawAttributes(), ...this.getRawAttributes()], o);
		}
	};
	function f(e, r) {
		return d.FromAttributeList(Object.entries(e), r);
	}
	e.resourceFromAttributes = f;
	function p(e, r) {
		return new d(e, r);
	}
	e.resourceFromDetectedResource = p;
	function m() {
		return f({});
	}
	e.emptyResource = m;
	function h() {
		return f({
			[o.ATTR_SERVICE_NAME]: (0, c.defaultServiceName)(),
			[o.ATTR_TELEMETRY_SDK_LANGUAGE]: a.SDK_INFO[o.ATTR_TELEMETRY_SDK_LANGUAGE],
			[o.ATTR_TELEMETRY_SDK_NAME]: a.SDK_INFO[o.ATTR_TELEMETRY_SDK_NAME],
			[o.ATTR_TELEMETRY_SDK_VERSION]: a.SDK_INFO[o.ATTR_TELEMETRY_SDK_VERSION]
		});
	}
	e.defaultResource = h;
	function g(e) {
		return e.map(([e, a]) => (0, u.isPromiseLike)(a) ? [e, a.catch((a) => {
			r.diag.debug(`promise rejection for resource attribute: %s - %s`, e, a);
		})] : [e, a]);
	}
	function _(e) {
		if (typeof e == `string` || e === void 0) return e;
		r.diag.warn(`Schema URL must be string or undefined, got %s. Schema URL will be ignored.`, e);
	}
	function v(e, a) {
		let o = e?.schemaUrl, c = a?.schemaUrl, u = o === void 0 || o === ``, d = c === void 0 || c === ``;
		if (u) return c;
		if (d || o === c) return o;
		r.diag.warn(`Schema URL merge conflict: old resource has "%s", updating resource has "%s". Resulting resource will have undefined Schema URL.`, o, c);
	}
});
var Tf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.detectResources = void 0;
	var r = (S(), b$1(x)), a = Ui();
	e.detectResources = (e = {}) => (e.detectors || []).map((o) => {
		try {
			let c = (0, a.resourceFromDetectedResource)(o.detect(e));
			return r.diag.debug(`${o.constructor.name} found resource.`, c), c;
		} catch (e) {
			return r.diag.debug(`${o.constructor.name} failed: ${e.message}`), (0, a.emptyResource)();
		}
	}).reduce((e, r) => e.merge(r), (0, a.emptyResource)());
});
var df = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.envDetector = void 0;
	var r = (S(), b$1(x)), a = (Cr(), b$1(Nr)), o = N();
	e.envDetector = new class {
		_MAX_LENGTH = 255;
		_COMMA_SEPARATOR = `,`;
		_LABEL_KEY_VALUE_SPLITTER = `=`;
		_ERROR_MESSAGE_INVALID_CHARS = `should be a ASCII string with a length greater than 0 and not exceed ` + this._MAX_LENGTH + ` characters.`;
		_ERROR_MESSAGE_INVALID_VALUE = `should be a ASCII string with a length not exceed ` + this._MAX_LENGTH + ` characters.`;
		detect(e) {
			let c = {}, u = (0, o.getStringFromEnv)(`OTEL_RESOURCE_ATTRIBUTES`), d = (0, o.getStringFromEnv)(`OTEL_SERVICE_NAME`);
			if (u) try {
				let e = this._parseResourceAttributes(u);
				Object.assign(c, e);
			} catch (e) {
				r.diag.debug(`EnvDetector failed: ${e.message}`);
			}
			return d && (c[a.ATTR_SERVICE_NAME] = d), { attributes: c };
		}
		_parseResourceAttributes(e) {
			if (!e) return {};
			let r = {}, a = e.split(this._COMMA_SEPARATOR, -1);
			for (let e of a) {
				let a = e.split(this._LABEL_KEY_VALUE_SPLITTER, -1);
				if (a.length !== 2) continue;
				let [o, c] = a;
				if (o = o.trim(), c = c.trim().split(/^"|"$/).join(``), !this._isValidAndNotEmpty(o)) throw Error(`Attribute key ${this._ERROR_MESSAGE_INVALID_CHARS}`);
				if (!this._isValid(c)) throw Error(`Attribute value ${this._ERROR_MESSAGE_INVALID_VALUE}`);
				r[o] = decodeURIComponent(c);
			}
			return r;
		}
		_isValid(e) {
			return e.length <= this._MAX_LENGTH && this._isBaggageOctetString(e);
		}
		_isBaggageOctetString(e) {
			for (let r = 0; r < e.length; r++) {
				let a = e.charCodeAt(r);
				if (a < 33 || a === 44 || a === 59 || a === 92 || a > 126) return !1;
			}
			return !0;
		}
		_isValidAndNotEmpty(e) {
			return e.length > 0 && this._isValid(e);
		}
	}();
});
var Dr = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ATTR_WEBENGINE_VERSION = e.ATTR_WEBENGINE_NAME = e.ATTR_WEBENGINE_DESCRIPTION = e.ATTR_SERVICE_NAMESPACE = e.ATTR_SERVICE_INSTANCE_ID = e.ATTR_PROCESS_RUNTIME_VERSION = e.ATTR_PROCESS_RUNTIME_NAME = e.ATTR_PROCESS_RUNTIME_DESCRIPTION = e.ATTR_PROCESS_PID = e.ATTR_PROCESS_OWNER = e.ATTR_PROCESS_EXECUTABLE_PATH = e.ATTR_PROCESS_EXECUTABLE_NAME = e.ATTR_PROCESS_COMMAND_ARGS = e.ATTR_PROCESS_COMMAND = e.ATTR_OS_VERSION = e.ATTR_OS_TYPE = e.ATTR_K8S_POD_NAME = e.ATTR_K8S_NAMESPACE_NAME = e.ATTR_K8S_DEPLOYMENT_NAME = e.ATTR_K8S_CLUSTER_NAME = e.ATTR_HOST_TYPE = e.ATTR_HOST_NAME = e.ATTR_HOST_IMAGE_VERSION = e.ATTR_HOST_IMAGE_NAME = e.ATTR_HOST_IMAGE_ID = e.ATTR_HOST_ID = e.ATTR_HOST_ARCH = e.ATTR_CONTAINER_NAME = e.ATTR_CONTAINER_IMAGE_TAGS = e.ATTR_CONTAINER_IMAGE_NAME = e.ATTR_CONTAINER_ID = e.ATTR_CLOUD_REGION = e.ATTR_CLOUD_PROVIDER = e.ATTR_CLOUD_AVAILABILITY_ZONE = e.ATTR_CLOUD_ACCOUNT_ID = void 0, e.ATTR_CLOUD_ACCOUNT_ID = `cloud.account.id`, e.ATTR_CLOUD_AVAILABILITY_ZONE = `cloud.availability_zone`, e.ATTR_CLOUD_PROVIDER = `cloud.provider`, e.ATTR_CLOUD_REGION = `cloud.region`, e.ATTR_CONTAINER_ID = `container.id`, e.ATTR_CONTAINER_IMAGE_NAME = `container.image.name`, e.ATTR_CONTAINER_IMAGE_TAGS = `container.image.tags`, e.ATTR_CONTAINER_NAME = `container.name`, e.ATTR_HOST_ARCH = `host.arch`, e.ATTR_HOST_ID = `host.id`, e.ATTR_HOST_IMAGE_ID = `host.image.id`, e.ATTR_HOST_IMAGE_NAME = `host.image.name`, e.ATTR_HOST_IMAGE_VERSION = `host.image.version`, e.ATTR_HOST_NAME = `host.name`, e.ATTR_HOST_TYPE = `host.type`, e.ATTR_K8S_CLUSTER_NAME = `k8s.cluster.name`, e.ATTR_K8S_DEPLOYMENT_NAME = `k8s.deployment.name`, e.ATTR_K8S_NAMESPACE_NAME = `k8s.namespace.name`, e.ATTR_K8S_POD_NAME = `k8s.pod.name`, e.ATTR_OS_TYPE = `os.type`, e.ATTR_OS_VERSION = `os.version`, e.ATTR_PROCESS_COMMAND = `process.command`, e.ATTR_PROCESS_COMMAND_ARGS = `process.command_args`, e.ATTR_PROCESS_EXECUTABLE_NAME = `process.executable.name`, e.ATTR_PROCESS_EXECUTABLE_PATH = `process.executable.path`, e.ATTR_PROCESS_OWNER = `process.owner`, e.ATTR_PROCESS_PID = `process.pid`, e.ATTR_PROCESS_RUNTIME_DESCRIPTION = `process.runtime.description`, e.ATTR_PROCESS_RUNTIME_NAME = `process.runtime.name`, e.ATTR_PROCESS_RUNTIME_VERSION = `process.runtime.version`, e.ATTR_SERVICE_INSTANCE_ID = `service.instance.id`, e.ATTR_SERVICE_NAMESPACE = `service.namespace`, e.ATTR_WEBENGINE_DESCRIPTION = `webengine.description`, e.ATTR_WEBENGINE_NAME = `webengine.name`, e.ATTR_WEBENGINE_VERSION = `webengine.version`;
});
var Sf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.getMachineId = void 0;
	var r = p$1(`process`), a;
	async function o() {
		if (!a) switch (r.platform) {
			case `darwin`:
				a = (await import("./_23.mjs")).getMachineId;
				break;
			case `linux`:
				a = (await import("./_24.mjs")).getMachineId;
				break;
			case `freebsd`:
				a = (await import("./_22.mjs")).getMachineId;
				break;
			case `win32`:
				a = (await import("./_26.mjs")).getMachineId;
				break;
			default: a = (await import("./_25.mjs")).getMachineId;
		}
		return a();
	}
	e.getMachineId = o;
});
var Bi = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.normalizeType = e.normalizeArch = void 0, e.normalizeArch = (e) => {
		switch (e) {
			case `arm`: return `arm32`;
			case `ppc`: return `ppc32`;
			case `x64`: return `amd64`;
			default: return e;
		}
	}, e.normalizeType = (e) => {
		switch (e) {
			case `sunos`: return `solaris`;
			case `win32`: return `windows`;
			default: return e;
		}
	};
});
var ff = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.hostDetector = void 0;
	var r = Dr(), a = p$1(`os`), o = Sf(), c = Bi();
	e.hostDetector = new class {
		detect(e) {
			return { attributes: {
				[r.ATTR_HOST_NAME]: (0, a.hostname)(),
				[r.ATTR_HOST_ARCH]: (0, c.normalizeArch)((0, a.arch)()),
				[r.ATTR_HOST_ID]: (0, o.getMachineId)()
			} };
		}
	}();
});
var gf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.osDetector = void 0;
	var r = Dr(), a = p$1(`os`), o = Bi();
	e.osDetector = new class {
		detect(e) {
			return { attributes: {
				[r.ATTR_OS_TYPE]: (0, o.normalizeType)((0, a.platform)()),
				[r.ATTR_OS_VERSION]: (0, a.release)()
			} };
		}
	}();
});
var Rf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.processDetector = void 0;
	var r = (S(), b$1(x)), a = Dr(), o = p$1(`os`);
	e.processDetector = new class {
		detect(e) {
			let c = {
				[a.ATTR_PROCESS_PID]: process.pid,
				[a.ATTR_PROCESS_EXECUTABLE_NAME]: process.title,
				[a.ATTR_PROCESS_EXECUTABLE_PATH]: process.execPath,
				[a.ATTR_PROCESS_COMMAND_ARGS]: [
					process.argv[0],
					...process.execArgv,
					...process.argv.slice(1)
				],
				[a.ATTR_PROCESS_RUNTIME_VERSION]: process.versions.node,
				[a.ATTR_PROCESS_RUNTIME_NAME]: `nodejs`,
				[a.ATTR_PROCESS_RUNTIME_DESCRIPTION]: `Node.js`
			};
			process.argv.length > 1 && (c[a.ATTR_PROCESS_COMMAND] = process.argv[1]);
			try {
				let e = o.userInfo();
				c[a.ATTR_PROCESS_OWNER] = e.username;
			} catch (e) {
				r.diag.debug(`error obtaining process owner: ${e}`);
			}
			return { attributes: c };
		}
	}();
});
var Of = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.serviceInstanceIdDetector = void 0;
	var r = Dr(), a = p$1(`crypto`);
	e.serviceInstanceIdDetector = new class {
		detect(e) {
			return { attributes: { [r.ATTR_SERVICE_INSTANCE_ID]: (0, a.randomUUID)() } };
		}
	}();
});
var Pf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.serviceInstanceIdDetector = e.processDetector = e.osDetector = e.hostDetector = void 0;
	var r = ff();
	Object.defineProperty(e, "hostDetector", {
		enumerable: !0,
		get: function() {
			return r.hostDetector;
		}
	});
	var a = gf();
	Object.defineProperty(e, "osDetector", {
		enumerable: !0,
		get: function() {
			return a.osDetector;
		}
	});
	var o = Rf();
	Object.defineProperty(e, "processDetector", {
		enumerable: !0,
		get: function() {
			return o.processDetector;
		}
	});
	var c = Of();
	Object.defineProperty(e, "serviceInstanceIdDetector", {
		enumerable: !0,
		get: function() {
			return c.serviceInstanceIdDetector;
		}
	});
});
var Mf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.serviceInstanceIdDetector = e.processDetector = e.osDetector = e.hostDetector = void 0;
	var r = Pf();
	Object.defineProperty(e, "hostDetector", {
		enumerable: !0,
		get: function() {
			return r.hostDetector;
		}
	}), Object.defineProperty(e, "osDetector", {
		enumerable: !0,
		get: function() {
			return r.osDetector;
		}
	}), Object.defineProperty(e, "processDetector", {
		enumerable: !0,
		get: function() {
			return r.processDetector;
		}
	}), Object.defineProperty(e, "serviceInstanceIdDetector", {
		enumerable: !0,
		get: function() {
			return r.serviceInstanceIdDetector;
		}
	});
});
var Nf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.noopDetector = e.NoopDetector = void 0;
	var r = class {
		detect() {
			return { attributes: {} };
		}
	};
	e.NoopDetector = r, e.noopDetector = new r();
});
var Cf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.noopDetector = e.serviceInstanceIdDetector = e.processDetector = e.osDetector = e.hostDetector = e.envDetector = void 0;
	var r = df();
	Object.defineProperty(e, "envDetector", {
		enumerable: !0,
		get: function() {
			return r.envDetector;
		}
	});
	var a = Mf();
	Object.defineProperty(e, "hostDetector", {
		enumerable: !0,
		get: function() {
			return a.hostDetector;
		}
	}), Object.defineProperty(e, "osDetector", {
		enumerable: !0,
		get: function() {
			return a.osDetector;
		}
	}), Object.defineProperty(e, "processDetector", {
		enumerable: !0,
		get: function() {
			return a.processDetector;
		}
	}), Object.defineProperty(e, "serviceInstanceIdDetector", {
		enumerable: !0,
		get: function() {
			return a.serviceInstanceIdDetector;
		}
	});
	var o = Nf();
	Object.defineProperty(e, "noopDetector", {
		enumerable: !0,
		get: function() {
			return o.noopDetector;
		}
	});
});
var Ur = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.defaultServiceName = e.emptyResource = e.defaultResource = e.resourceFromAttributes = e.serviceInstanceIdDetector = e.processDetector = e.osDetector = e.hostDetector = e.envDetector = e.detectResources = void 0;
	var r = Tf();
	Object.defineProperty(e, "detectResources", {
		enumerable: !0,
		get: function() {
			return r.detectResources;
		}
	});
	var a = Cf();
	Object.defineProperty(e, "envDetector", {
		enumerable: !0,
		get: function() {
			return a.envDetector;
		}
	}), Object.defineProperty(e, "hostDetector", {
		enumerable: !0,
		get: function() {
			return a.hostDetector;
		}
	}), Object.defineProperty(e, "osDetector", {
		enumerable: !0,
		get: function() {
			return a.osDetector;
		}
	}), Object.defineProperty(e, "processDetector", {
		enumerable: !0,
		get: function() {
			return a.processDetector;
		}
	}), Object.defineProperty(e, "serviceInstanceIdDetector", {
		enumerable: !0,
		get: function() {
			return a.serviceInstanceIdDetector;
		}
	});
	var o = Ui();
	Object.defineProperty(e, "resourceFromAttributes", {
		enumerable: !0,
		get: function() {
			return o.resourceFromAttributes;
		}
	}), Object.defineProperty(e, "defaultResource", {
		enumerable: !0,
		get: function() {
			return o.defaultResource;
		}
	}), Object.defineProperty(e, "emptyResource", {
		enumerable: !0,
		get: function() {
			return o.emptyResource;
		}
	});
	var c = xi();
	Object.defineProperty(e, "defaultServiceName", {
		enumerable: !0,
		get: function() {
			return c.defaultServiceName;
		}
	});
});
var Lf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ExceptionEventName = void 0, e.ExceptionEventName = `exception`;
});
var If = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.SpanImpl = void 0;
	var r = (S(), b$1(x)), a = N(), o = (Cr(), b$1(Nr)), c = Lf();
	e.SpanImpl = class {
		_spanContext;
		kind;
		parentSpanContext;
		attributes = {};
		links = [];
		events = [];
		startTime;
		resource;
		instrumentationScope;
		_droppedAttributesCount = 0;
		_droppedEventsCount = 0;
		_droppedLinksCount = 0;
		name;
		status = { code: r.SpanStatusCode.UNSET };
		endTime = [0, 0];
		_ended = !1;
		_duration = [-1, -1];
		_spanProcessor;
		_spanLimits;
		_attributeValueLengthLimit;
		_performanceStartTime;
		_performanceOffset;
		_startTimeProvided;
		constructor(e) {
			let r = Date.now();
			this._spanContext = e.spanContext, this._performanceStartTime = a.otperformance.now(), this._performanceOffset = r - (this._performanceStartTime + a.otperformance.timeOrigin), this._startTimeProvided = e.startTime != null, this._spanLimits = e.spanLimits, this._attributeValueLengthLimit = this._spanLimits.attributeValueLengthLimit || 0, this._spanProcessor = e.spanProcessor, this.name = e.name, this.parentSpanContext = e.parentSpanContext, this.kind = e.kind, this.links = e.links || [], this.startTime = this._getTime(e.startTime ?? r), this.resource = e.resource, this.instrumentationScope = e.scope, e.attributes != null && this.setAttributes(e.attributes), this._spanProcessor.onStart(this, e.context);
		}
		spanContext() {
			return this._spanContext;
		}
		setAttribute(e, o) {
			if (o == null || this._isSpanEnded()) return this;
			if (e.length === 0) return r.diag.warn(`Invalid attribute key: ${e}`), this;
			if (!(0, a.isAttributeValue)(o)) return r.diag.warn(`Invalid attribute value set for key: ${e}`), this;
			let { attributeCountLimit: c } = this._spanLimits;
			return c !== void 0 && Object.keys(this.attributes).length >= c && !Object.prototype.hasOwnProperty.call(this.attributes, e) ? (this._droppedAttributesCount++, this) : (this.attributes[e] = this._truncateToSize(o), this);
		}
		setAttributes(e) {
			for (let [r, a] of Object.entries(e)) this.setAttribute(r, a);
			return this;
		}
		addEvent(e, o, c) {
			if (this._isSpanEnded()) return this;
			let { eventCountLimit: u } = this._spanLimits;
			if (u === 0) return r.diag.warn(`No events allowed.`), this._droppedEventsCount++, this;
			u !== void 0 && this.events.length >= u && (this._droppedEventsCount === 0 && r.diag.debug(`Dropping extra events.`), this.events.shift(), this._droppedEventsCount++), (0, a.isTimeInput)(o) && ((0, a.isTimeInput)(c) || (c = o), o = void 0);
			let d = (0, a.sanitizeAttributes)(o);
			return this.events.push({
				name: e,
				attributes: d,
				time: this._getTime(c),
				droppedAttributesCount: 0
			}), this;
		}
		addLink(e) {
			return this.links.push(e), this;
		}
		addLinks(e) {
			return this.links.push(...e), this;
		}
		setStatus(e) {
			return this._isSpanEnded() || (this.status = { ...e }, this.status.message != null && typeof e.message != `string` && (r.diag.warn(`Dropping invalid status.message of type '${typeof e.message}', expected 'string'`), delete this.status.message)), this;
		}
		updateName(e) {
			return this._isSpanEnded() || (this.name = e), this;
		}
		end(e) {
			this._isSpanEnded() ? r.diag.error(`${this.name} ${this._spanContext.traceId}-${this._spanContext.spanId} - You can only call end() on a span once.`) : (this.endTime = this._getTime(e), this._duration = (0, a.hrTimeDuration)(this.startTime, this.endTime), this._duration[0] < 0 && (r.diag.warn(`Inconsistent start and end time, startTime > endTime. Setting span duration to 0ms.`, this.startTime, this.endTime), this.endTime = this.startTime.slice(), this._duration = [0, 0]), this._droppedEventsCount > 0 && r.diag.warn(`Dropped ${this._droppedEventsCount} events because eventCountLimit reached`), this._spanProcessor.onEnding && this._spanProcessor.onEnding(this), this._ended = !0, this._spanProcessor.onEnd(this));
		}
		_getTime(e) {
			if (typeof e == `number` && e <= a.otperformance.now()) return (0, a.hrTime)(e + this._performanceOffset);
			if (typeof e == `number`) return (0, a.millisToHrTime)(e);
			if (e instanceof Date) return (0, a.millisToHrTime)(e.getTime());
			if ((0, a.isTimeInputHrTime)(e)) return e;
			if (this._startTimeProvided) return (0, a.millisToHrTime)(Date.now());
			let r = a.otperformance.now() - this._performanceStartTime;
			return (0, a.addHrTimes)(this.startTime, (0, a.millisToHrTime)(r));
		}
		isRecording() {
			return this._ended === !1;
		}
		recordException(e, a) {
			let u = {};
			typeof e == `string` ? u[o.ATTR_EXCEPTION_MESSAGE] = e : e && (e.code ? u[o.ATTR_EXCEPTION_TYPE] = e.code.toString() : e.name && (u[o.ATTR_EXCEPTION_TYPE] = e.name), e.message && (u[o.ATTR_EXCEPTION_MESSAGE] = e.message), e.stack && (u[o.ATTR_EXCEPTION_STACKTRACE] = e.stack)), u[o.ATTR_EXCEPTION_TYPE] || u[o.ATTR_EXCEPTION_MESSAGE] ? this.addEvent(c.ExceptionEventName, u, a) : r.diag.warn(`Failed to record an exception ${e}`);
		}
		get duration() {
			return this._duration;
		}
		get ended() {
			return this._ended;
		}
		get droppedAttributesCount() {
			return this._droppedAttributesCount;
		}
		get droppedEventsCount() {
			return this._droppedEventsCount;
		}
		get droppedLinksCount() {
			return this._droppedLinksCount;
		}
		_isSpanEnded() {
			if (this._ended) {
				let e = Error(`Operation attempted on ended Span {traceId: ${this._spanContext.traceId}, spanId: ${this._spanContext.spanId}}`);
				r.diag.warn(`Cannot execute the operation on ended Span {traceId: ${this._spanContext.traceId}, spanId: ${this._spanContext.spanId}}`, e);
			}
			return this._ended;
		}
		_truncateToLimitUtil(e, r) {
			return e.length <= r ? e : e.substring(0, r);
		}
		_truncateToSize(e) {
			let a = this._attributeValueLengthLimit;
			return a <= 0 ? (r.diag.warn(`Attribute value limit must be positive, got ${a}`), e) : typeof e == `string` ? this._truncateToLimitUtil(e, a) : Array.isArray(e) ? e.map((e) => typeof e == `string` ? this._truncateToLimitUtil(e, a) : e) : e;
		}
	};
});
var Vr = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.SamplingDecision = void 0;
	var r;
	(function(e) {
		e[e.NOT_RECORD = 0] = `NOT_RECORD`, e[e.RECORD = 1] = `RECORD`, e[e.RECORD_AND_SAMPLED = 2] = `RECORD_AND_SAMPLED`;
	})(e.SamplingDecision ||= {});
});
var Zn = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.AlwaysOffSampler = void 0;
	var r = Vr();
	e.AlwaysOffSampler = class {
		shouldSample() {
			return { decision: r.SamplingDecision.NOT_RECORD };
		}
		toString() {
			return `AlwaysOffSampler`;
		}
	};
});
var to = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.AlwaysOnSampler = void 0;
	var r = Vr();
	e.AlwaysOnSampler = class {
		shouldSample() {
			return { decision: r.SamplingDecision.RECORD_AND_SAMPLED };
		}
		toString() {
			return `AlwaysOnSampler`;
		}
	};
});
var Xi = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ParentBasedSampler = void 0;
	var r = (S(), b$1(x)), a = N(), o = Zn(), c = to();
	e.ParentBasedSampler = class {
		_root;
		_remoteParentSampled;
		_remoteParentNotSampled;
		_localParentSampled;
		_localParentNotSampled;
		constructor(e) {
			this._root = e.root, this._root ||= ((0, a.globalErrorHandler)(Error(`ParentBasedSampler must have a root sampler configured`)), new c.AlwaysOnSampler()), this._remoteParentSampled = e.remoteParentSampled ?? new c.AlwaysOnSampler(), this._remoteParentNotSampled = e.remoteParentNotSampled ?? new o.AlwaysOffSampler(), this._localParentSampled = e.localParentSampled ?? new c.AlwaysOnSampler(), this._localParentNotSampled = e.localParentNotSampled ?? new o.AlwaysOffSampler();
		}
		shouldSample(e, a, o, c, u, d) {
			let f = r.trace.getSpanContext(e);
			return !f || !(0, r.isSpanContextValid)(f) ? this._root.shouldSample(e, a, o, c, u, d) : f.isRemote ? f.traceFlags & r.TraceFlags.SAMPLED ? this._remoteParentSampled.shouldSample(e, a, o, c, u, d) : this._remoteParentNotSampled.shouldSample(e, a, o, c, u, d) : f.traceFlags & r.TraceFlags.SAMPLED ? this._localParentSampled.shouldSample(e, a, o, c, u, d) : this._localParentNotSampled.shouldSample(e, a, o, c, u, d);
		}
		toString() {
			return `ParentBased{root=${this._root.toString()}, remoteParentSampled=${this._remoteParentSampled.toString()}, remoteParentNotSampled=${this._remoteParentNotSampled.toString()}, localParentSampled=${this._localParentSampled.toString()}, localParentNotSampled=${this._localParentNotSampled.toString()}}`;
		}
	};
});
var Ji = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.TraceIdRatioBasedSampler = void 0;
	var r = (S(), b$1(x)), a = Vr();
	e.TraceIdRatioBasedSampler = class {
		_ratio;
		_upperBound;
		constructor(e = 0) {
			this._ratio = this._normalize(e), this._upperBound = Math.floor(this._ratio * 4294967295);
		}
		shouldSample(e, o) {
			return { decision: (0, r.isValidTraceId)(o) && this._accumulate(o) < this._upperBound ? a.SamplingDecision.RECORD_AND_SAMPLED : a.SamplingDecision.NOT_RECORD };
		}
		toString() {
			return `TraceIdRatioBased{${this._ratio}}`;
		}
		_normalize(e) {
			return typeof e != `number` || isNaN(e) ? 0 : e >= 1 ? 1 : e <= 0 ? 0 : e;
		}
		_accumulate(e) {
			let r = 0;
			for (let a = 0; a < e.length / 8; a++) {
				let o = a * 8, c = parseInt(e.slice(o, o + 8), 16);
				r = (r ^ c) >>> 0;
			}
			return r;
		}
	};
});
var ta = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.buildSamplerFromEnv = e.loadDefaultConfig = void 0;
	var r = (S(), b$1(x)), a = N(), o = Zn(), c = to(), u = Xi(), d = Ji(), f;
	(function(e) {
		e.AlwaysOff = `always_off`, e.AlwaysOn = `always_on`, e.ParentBasedAlwaysOff = `parentbased_always_off`, e.ParentBasedAlwaysOn = `parentbased_always_on`, e.ParentBasedTraceIdRatio = `parentbased_traceidratio`, e.TraceIdRatio = `traceidratio`;
	})(f ||= {});
	var p = 1;
	function m() {
		return {
			sampler: h(),
			forceFlushTimeoutMillis: 3e4,
			generalLimits: {
				attributeValueLengthLimit: (0, a.getNumberFromEnv)(`OTEL_ATTRIBUTE_VALUE_LENGTH_LIMIT`) ?? 1 / 0,
				attributeCountLimit: (0, a.getNumberFromEnv)(`OTEL_ATTRIBUTE_COUNT_LIMIT`) ?? 128
			},
			spanLimits: {
				attributeValueLengthLimit: (0, a.getNumberFromEnv)(`OTEL_SPAN_ATTRIBUTE_VALUE_LENGTH_LIMIT`) ?? 1 / 0,
				attributeCountLimit: (0, a.getNumberFromEnv)(`OTEL_SPAN_ATTRIBUTE_COUNT_LIMIT`) ?? 128,
				linkCountLimit: (0, a.getNumberFromEnv)(`OTEL_SPAN_LINK_COUNT_LIMIT`) ?? 128,
				eventCountLimit: (0, a.getNumberFromEnv)(`OTEL_SPAN_EVENT_COUNT_LIMIT`) ?? 128,
				attributePerEventCountLimit: (0, a.getNumberFromEnv)(`OTEL_SPAN_ATTRIBUTE_PER_EVENT_COUNT_LIMIT`) ?? 128,
				attributePerLinkCountLimit: (0, a.getNumberFromEnv)(`OTEL_SPAN_ATTRIBUTE_PER_LINK_COUNT_LIMIT`) ?? 128
			}
		};
	}
	e.loadDefaultConfig = m;
	function h() {
		let e = (0, a.getStringFromEnv)(`OTEL_TRACES_SAMPLER`) ?? f.ParentBasedAlwaysOn;
		switch (e) {
			case f.AlwaysOn: return new c.AlwaysOnSampler();
			case f.AlwaysOff: return new o.AlwaysOffSampler();
			case f.ParentBasedAlwaysOn: return new u.ParentBasedSampler({ root: new c.AlwaysOnSampler() });
			case f.ParentBasedAlwaysOff: return new u.ParentBasedSampler({ root: new o.AlwaysOffSampler() });
			case f.TraceIdRatio: return new d.TraceIdRatioBasedSampler(g());
			case f.ParentBasedTraceIdRatio: return new u.ParentBasedSampler({ root: new d.TraceIdRatioBasedSampler(g()) });
			default: return r.diag.error(`OTEL_TRACES_SAMPLER value "${e}" invalid, defaulting to "${f.ParentBasedAlwaysOn}".`), new u.ParentBasedSampler({ root: new c.AlwaysOnSampler() });
		}
	}
	e.buildSamplerFromEnv = h;
	function g() {
		let e = (0, a.getNumberFromEnv)(`OTEL_TRACES_SAMPLER_ARG`);
		return e == null ? (r.diag.error(`OTEL_TRACES_SAMPLER_ARG is blank, defaulting to ${p}.`), p) : e < 0 || e > 1 ? (r.diag.error(`OTEL_TRACES_SAMPLER_ARG=${e} was given, but it is out of range ([0..1]), defaulting to ${p}.`), p) : e;
	}
});
var ra = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.reconfigureLimits = e.mergeConfig = e.DEFAULT_ATTRIBUTE_VALUE_LENGTH_LIMIT = e.DEFAULT_ATTRIBUTE_COUNT_LIMIT = void 0;
	var r = ta(), a = N();
	e.DEFAULT_ATTRIBUTE_COUNT_LIMIT = 128, e.DEFAULT_ATTRIBUTE_VALUE_LENGTH_LIMIT = 1 / 0;
	function o(e) {
		let a = { sampler: (0, r.buildSamplerFromEnv)() }, o = (0, r.loadDefaultConfig)(), c = Object.assign({}, o, a, e);
		return c.generalLimits = Object.assign({}, o.generalLimits, e.generalLimits || {}), c.spanLimits = Object.assign({}, o.spanLimits, e.spanLimits || {}), c;
	}
	e.mergeConfig = o;
	function c(r) {
		let o = Object.assign({}, r.spanLimits);
		return o.attributeCountLimit = r.spanLimits?.attributeCountLimit ?? r.generalLimits?.attributeCountLimit ?? (0, a.getNumberFromEnv)(`OTEL_SPAN_ATTRIBUTE_COUNT_LIMIT`) ?? (0, a.getNumberFromEnv)(`OTEL_ATTRIBUTE_COUNT_LIMIT`) ?? e.DEFAULT_ATTRIBUTE_COUNT_LIMIT, o.attributeValueLengthLimit = r.spanLimits?.attributeValueLengthLimit ?? r.generalLimits?.attributeValueLengthLimit ?? (0, a.getNumberFromEnv)(`OTEL_SPAN_ATTRIBUTE_VALUE_LENGTH_LIMIT`) ?? (0, a.getNumberFromEnv)(`OTEL_ATTRIBUTE_VALUE_LENGTH_LIMIT`) ?? e.DEFAULT_ATTRIBUTE_VALUE_LENGTH_LIMIT, Object.assign({}, r, { spanLimits: o });
	}
	e.reconfigureLimits = c;
});
var Vf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.BatchSpanProcessorBase = void 0;
	var r = (S(), b$1(x)), a = N();
	e.BatchSpanProcessorBase = class {
		_maxExportBatchSize;
		_maxQueueSize;
		_scheduledDelayMillis;
		_exportTimeoutMillis;
		_exporter;
		_isExporting = !1;
		_finishedSpans = [];
		_timer;
		_shutdownOnce;
		_droppedSpansCount = 0;
		constructor(e, o) {
			this._exporter = e, this._maxExportBatchSize = typeof o?.maxExportBatchSize == `number` ? o.maxExportBatchSize : (0, a.getNumberFromEnv)(`OTEL_BSP_MAX_EXPORT_BATCH_SIZE`) ?? 512, this._maxQueueSize = typeof o?.maxQueueSize == `number` ? o.maxQueueSize : (0, a.getNumberFromEnv)(`OTEL_BSP_MAX_QUEUE_SIZE`) ?? 2048, this._scheduledDelayMillis = typeof o?.scheduledDelayMillis == `number` ? o.scheduledDelayMillis : (0, a.getNumberFromEnv)(`OTEL_BSP_SCHEDULE_DELAY`) ?? 5e3, this._exportTimeoutMillis = typeof o?.exportTimeoutMillis == `number` ? o.exportTimeoutMillis : (0, a.getNumberFromEnv)(`OTEL_BSP_EXPORT_TIMEOUT`) ?? 3e4, this._shutdownOnce = new a.BindOnceFuture(this._shutdown, this), this._maxExportBatchSize > this._maxQueueSize && (r.diag.warn(`BatchSpanProcessor: maxExportBatchSize must be smaller or equal to maxQueueSize, setting maxExportBatchSize to match maxQueueSize`), this._maxExportBatchSize = this._maxQueueSize);
		}
		forceFlush() {
			return this._shutdownOnce.isCalled ? this._shutdownOnce.promise : this._flushAll();
		}
		onStart(e, r) {}
		onEnd(e) {
			this._shutdownOnce.isCalled || e.spanContext().traceFlags & r.TraceFlags.SAMPLED && this._addToBuffer(e);
		}
		shutdown() {
			return this._shutdownOnce.call();
		}
		_shutdown() {
			return Promise.resolve().then(() => this.onShutdown()).then(() => this._flushAll()).then(() => this._exporter.shutdown());
		}
		_addToBuffer(e) {
			this._finishedSpans.length >= this._maxQueueSize ? (this._droppedSpansCount === 0 && r.diag.debug(`maxQueueSize reached, dropping spans`), this._droppedSpansCount++) : (this._droppedSpansCount > 0 && (r.diag.warn(`Dropped ${this._droppedSpansCount} spans because maxQueueSize reached`), this._droppedSpansCount = 0), this._finishedSpans.push(e), this._maybeStartTimer());
		}
		_flushAll() {
			return new Promise((e, r) => {
				let a = [], o = Math.ceil(this._finishedSpans.length / this._maxExportBatchSize);
				for (let e = 0, r = o; e < r; e++) a.push(this._flushOneBatch());
				Promise.all(a).then(() => {
					e();
				}).catch(r);
			});
		}
		_flushOneBatch() {
			return this._clearTimer(), this._finishedSpans.length === 0 ? Promise.resolve() : new Promise((e, o) => {
				let c = setTimeout(() => {
					o(Error(`Timeout`));
				}, this._exportTimeoutMillis);
				r.context.with((0, a.suppressTracing)(r.context.active()), () => {
					let r;
					this._finishedSpans.length <= this._maxExportBatchSize ? (r = this._finishedSpans, this._finishedSpans = []) : r = this._finishedSpans.splice(0, this._maxExportBatchSize);
					let u = () => this._exporter.export(r, (r) => {
						clearTimeout(c), r.code === a.ExportResultCode.SUCCESS ? e() : o(r.error ?? Error(`BatchSpanProcessor: span export failed`));
					}), d = null;
					for (let e = 0, a = r.length; e < a; e++) {
						let a = r[e];
						a.resource.asyncAttributesPending && a.resource.waitForAsyncAttributes && (d ??= [], d.push(a.resource.waitForAsyncAttributes()));
					}
					d === null ? u() : Promise.all(d).then(u, (e) => {
						(0, a.globalErrorHandler)(e), o(e);
					});
				});
			});
		}
		_maybeStartTimer() {
			if (this._isExporting) return;
			let e = () => {
				this._isExporting = !0, this._flushOneBatch().finally(() => {
					this._isExporting = !1, this._finishedSpans.length > 0 && (this._clearTimer(), this._maybeStartTimer());
				}).catch((e) => {
					this._isExporting = !1, (0, a.globalErrorHandler)(e);
				});
			};
			if (this._finishedSpans.length >= this._maxExportBatchSize) return e();
			this._timer === void 0 && (this._timer = setTimeout(() => e(), this._scheduledDelayMillis), typeof this._timer != `number` && this._timer.unref());
		}
		_clearTimer() {
			this._timer !== void 0 && (clearTimeout(this._timer), this._timer = void 0);
		}
	};
});
var Bf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.BatchSpanProcessor = void 0;
	var r = Vf();
	e.BatchSpanProcessor = class extends r.BatchSpanProcessorBase {
		onShutdown() {}
	};
});
var Ff = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.RandomIdGenerator = void 0;
	var r = 8, a = 16;
	e.RandomIdGenerator = class {
		generateTraceId = c(a);
		generateSpanId = c(r);
	};
	var o = Buffer.allocUnsafe(a);
	function c(e) {
		return function() {
			for (let r = 0; r < e / 4; r++) o.writeUInt32BE(Math.random() * 2 ** 32 >>> 0, r * 4);
			for (let r = 0; r < e && !(o[r] > 0); r++) r === e - 1 && (o[e - 1] = 1);
			return o.toString(`hex`, 0, e);
		};
	}
});
var qf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.RandomIdGenerator = e.BatchSpanProcessor = void 0;
	var r = Bf();
	Object.defineProperty(e, "BatchSpanProcessor", {
		enumerable: !0,
		get: function() {
			return r.BatchSpanProcessor;
		}
	});
	var a = Ff();
	Object.defineProperty(e, "RandomIdGenerator", {
		enumerable: !0,
		get: function() {
			return a.RandomIdGenerator;
		}
	});
});
var ia = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.RandomIdGenerator = e.BatchSpanProcessor = void 0;
	var r = qf();
	Object.defineProperty(e, "BatchSpanProcessor", {
		enumerable: !0,
		get: function() {
			return r.BatchSpanProcessor;
		}
	}), Object.defineProperty(e, "RandomIdGenerator", {
		enumerable: !0,
		get: function() {
			return r.RandomIdGenerator;
		}
	});
});
var kf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.Tracer = void 0;
	var r = (S(), b$1(x)), a = N(), o = If(), c = ra(), u = ia();
	e.Tracer = class {
		_sampler;
		_generalLimits;
		_spanLimits;
		_idGenerator;
		instrumentationScope;
		_resource;
		_spanProcessor;
		constructor(e, r, a, o) {
			let d = (0, c.mergeConfig)(r);
			this._sampler = d.sampler, this._generalLimits = d.generalLimits, this._spanLimits = d.spanLimits, this._idGenerator = r.idGenerator || new u.RandomIdGenerator(), this._resource = a, this._spanProcessor = o, this.instrumentationScope = e;
		}
		startSpan(e, c = {}, u = r.context.active()) {
			c.root && (u = r.trace.deleteSpan(u));
			let d = r.trace.getSpan(u);
			if ((0, a.isTracingSuppressed)(u)) return r.diag.debug(`Instrumentation suppressed, returning Noop Span`), r.trace.wrapSpanContext(r.INVALID_SPAN_CONTEXT);
			let f = d?.spanContext(), p = this._idGenerator.generateSpanId(), m, h, g;
			!f || !r.trace.isSpanContextValid(f) ? h = this._idGenerator.generateTraceId() : (h = f.traceId, g = f.traceState, m = f);
			let _ = c.kind ?? r.SpanKind.INTERNAL, v = (c.links ?? []).map((e) => ({
				context: e.context,
				attributes: (0, a.sanitizeAttributes)(e.attributes)
			})), y = (0, a.sanitizeAttributes)(c.attributes), b = this._sampler.shouldSample(u, h, e, _, y, v);
			g = b.traceState ?? g;
			let S = b.decision === r.SamplingDecision.RECORD_AND_SAMPLED ? r.TraceFlags.SAMPLED : r.TraceFlags.NONE, C = {
				traceId: h,
				spanId: p,
				traceFlags: S,
				traceState: g
			};
			if (b.decision === r.SamplingDecision.NOT_RECORD) return r.diag.debug(`Recording is off, propagating context in a non-recording span`), r.trace.wrapSpanContext(C);
			let w = (0, a.sanitizeAttributes)(Object.assign(y, b.attributes));
			return new o.SpanImpl({
				resource: this._resource,
				scope: this.instrumentationScope,
				context: u,
				spanContext: C,
				name: e,
				kind: _,
				links: v,
				parentSpanContext: m,
				attributes: w,
				startTime: c.startTime,
				spanProcessor: this._spanProcessor,
				spanLimits: this._spanLimits
			});
		}
		startActiveSpan(e, a, o, c) {
			let u, d, f;
			if (arguments.length < 2) return;
			arguments.length === 2 ? f = a : arguments.length === 3 ? (u = a, f = o) : (u = a, d = o, f = c);
			let p = d ?? r.context.active(), m = this.startSpan(e, u, p), h = r.trace.setSpan(p, m);
			return r.context.with(h, f, void 0, m);
		}
		getGeneralLimits() {
			return this._generalLimits;
		}
		getSpanLimits() {
			return this._spanLimits;
		}
	};
});
var Yf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.MultiSpanProcessor = void 0;
	var r = N();
	e.MultiSpanProcessor = class {
		_spanProcessors;
		constructor(e) {
			this._spanProcessors = e;
		}
		forceFlush() {
			let e = [];
			for (let r of this._spanProcessors) e.push(r.forceFlush());
			return new Promise((a) => {
				Promise.all(e).then(() => {
					a();
				}).catch((e) => {
					(0, r.globalErrorHandler)(e || Error(`MultiSpanProcessor: forceFlush failed`)), a();
				});
			});
		}
		onStart(e, r) {
			for (let a of this._spanProcessors) a.onStart(e, r);
		}
		onEnding(e) {
			for (let r of this._spanProcessors) r.onEnding && r.onEnding(e);
		}
		onEnd(e) {
			for (let r of this._spanProcessors) r.onEnd(e);
		}
		shutdown() {
			let e = [];
			for (let r of this._spanProcessors) e.push(r.shutdown());
			return new Promise((r, a) => {
				Promise.all(e).then(() => {
					r();
				}, a);
			});
		}
	};
});
var $f = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.BasicTracerProvider = e.ForceFlushState = void 0;
	var r = N(), a = Ur(), o = kf(), c = ta(), u = Yf(), d = ra(), f;
	(function(e) {
		e[e.resolved = 0] = `resolved`, e[e.timeout = 1] = `timeout`, e[e.error = 2] = `error`, e[e.unresolved = 3] = `unresolved`;
	})(f = e.ForceFlushState ||= {}), e.BasicTracerProvider = class {
		_config;
		_tracers = /* @__PURE__ */ new Map();
		_resource;
		_activeSpanProcessor;
		constructor(e = {}) {
			let o = (0, r.merge)({}, (0, c.loadDefaultConfig)(), (0, d.reconfigureLimits)(e));
			this._resource = o.resource ?? (0, a.defaultResource)(), this._config = Object.assign({}, o, { resource: this._resource });
			let f = [];
			e.spanProcessors?.length && f.push(...e.spanProcessors), this._activeSpanProcessor = new u.MultiSpanProcessor(f);
		}
		getTracer(e, r, a) {
			let c = `${e}@${r || ``}:${a?.schemaUrl || ``}`;
			return this._tracers.has(c) || this._tracers.set(c, new o.Tracer({
				name: e,
				version: r,
				schemaUrl: a?.schemaUrl
			}, this._config, this._resource, this._activeSpanProcessor)), this._tracers.get(c);
		}
		forceFlush() {
			let e = this._config.forceFlushTimeoutMillis, r = this._activeSpanProcessor._spanProcessors.map((r) => new Promise((a) => {
				let o, c = setTimeout(() => {
					a(Error(`Span processor did not completed within timeout period of ${e} ms`)), o = f.timeout;
				}, e);
				r.forceFlush().then(() => {
					clearTimeout(c), o !== f.timeout && (o = f.resolved, a(o));
				}).catch((e) => {
					clearTimeout(c), o = f.error, a(e);
				});
			}));
			return new Promise((e, a) => {
				Promise.all(r).then((r) => {
					let o = r.filter((e) => e !== f.resolved);
					o.length > 0 ? a(o) : e();
				}).catch((e) => a([e]));
			});
		}
		shutdown() {
			return this._activeSpanProcessor.shutdown();
		}
	};
});
var Kf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ConsoleSpanExporter = void 0;
	var r = N();
	e.ConsoleSpanExporter = class {
		export(e, r) {
			return this._sendSpans(e, r);
		}
		shutdown() {
			return this._sendSpans([]), this.forceFlush();
		}
		forceFlush() {
			return Promise.resolve();
		}
		_exportInfo(e) {
			return {
				resource: { attributes: e.resource.attributes },
				instrumentationScope: e.instrumentationScope,
				traceId: e.spanContext().traceId,
				parentSpanContext: e.parentSpanContext,
				traceState: e.spanContext().traceState?.serialize(),
				name: e.name,
				id: e.spanContext().spanId,
				kind: e.kind,
				timestamp: (0, r.hrTimeToMicroseconds)(e.startTime),
				duration: (0, r.hrTimeToMicroseconds)(e.duration),
				attributes: e.attributes,
				status: e.status,
				events: e.events,
				links: e.links
			};
		}
		_sendSpans(e, a) {
			for (let r of e) console.dir(this._exportInfo(r), { depth: 3 });
			if (a) return a({ code: r.ExportResultCode.SUCCESS });
		}
	};
});
var zf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.InMemorySpanExporter = void 0;
	var r = N();
	e.InMemorySpanExporter = class {
		_finishedSpans = [];
		_stopped = !1;
		export(e, a) {
			if (this._stopped) return a({
				code: r.ExportResultCode.FAILED,
				error: Error(`Exporter has been stopped`)
			});
			this._finishedSpans.push(...e), setTimeout(() => a({ code: r.ExportResultCode.SUCCESS }), 0);
		}
		shutdown() {
			return this._stopped = !0, this._finishedSpans = [], this.forceFlush();
		}
		forceFlush() {
			return Promise.resolve();
		}
		reset() {
			this._finishedSpans = [];
		}
		getFinishedSpans() {
			return this._finishedSpans;
		}
	};
});
var Xf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.SimpleSpanProcessor = void 0;
	var r = (S(), b$1(x)), a = N();
	e.SimpleSpanProcessor = class {
		_exporter;
		_shutdownOnce;
		_pendingExports;
		constructor(e) {
			this._exporter = e, this._shutdownOnce = new a.BindOnceFuture(this._shutdown, this), this._pendingExports = /* @__PURE__ */ new Set();
		}
		async forceFlush() {
			await Promise.all(Array.from(this._pendingExports)), this._exporter.forceFlush && await this._exporter.forceFlush();
		}
		onStart(e, r) {}
		onEnd(e) {
			if (this._shutdownOnce.isCalled || !(e.spanContext().traceFlags & r.TraceFlags.SAMPLED)) return;
			let o = this._doExport(e).catch((e) => (0, a.globalErrorHandler)(e));
			this._pendingExports.add(o), o.finally(() => this._pendingExports.delete(o));
		}
		async _doExport(e) {
			e.resource.asyncAttributesPending && await e.resource.waitForAsyncAttributes?.();
			let r = await a.internal._export(this._exporter, [e]);
			if (r.code !== a.ExportResultCode.SUCCESS) throw r.error ?? Error(`SimpleSpanProcessor: span export failed (status ${r})`);
		}
		shutdown() {
			return this._shutdownOnce.call();
		}
		_shutdown() {
			return this._exporter.shutdown();
		}
	};
});
var Qf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.NoopSpanProcessor = void 0, e.NoopSpanProcessor = class {
		onStart(e, r) {}
		onEnd(e) {}
		shutdown() {
			return Promise.resolve();
		}
		forceFlush() {
			return Promise.resolve();
		}
	};
});
var Zf = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.SamplingDecision = e.TraceIdRatioBasedSampler = e.ParentBasedSampler = e.AlwaysOnSampler = e.AlwaysOffSampler = e.NoopSpanProcessor = e.SimpleSpanProcessor = e.InMemorySpanExporter = e.ConsoleSpanExporter = e.RandomIdGenerator = e.BatchSpanProcessor = e.BasicTracerProvider = void 0;
	var r = $f();
	Object.defineProperty(e, "BasicTracerProvider", {
		enumerable: !0,
		get: function() {
			return r.BasicTracerProvider;
		}
	});
	var a = ia();
	Object.defineProperty(e, "BatchSpanProcessor", {
		enumerable: !0,
		get: function() {
			return a.BatchSpanProcessor;
		}
	}), Object.defineProperty(e, "RandomIdGenerator", {
		enumerable: !0,
		get: function() {
			return a.RandomIdGenerator;
		}
	});
	var o = Kf();
	Object.defineProperty(e, "ConsoleSpanExporter", {
		enumerable: !0,
		get: function() {
			return o.ConsoleSpanExporter;
		}
	});
	var c = zf();
	Object.defineProperty(e, "InMemorySpanExporter", {
		enumerable: !0,
		get: function() {
			return c.InMemorySpanExporter;
		}
	});
	var u = Xf();
	Object.defineProperty(e, "SimpleSpanProcessor", {
		enumerable: !0,
		get: function() {
			return u.SimpleSpanProcessor;
		}
	});
	var d = Qf();
	Object.defineProperty(e, "NoopSpanProcessor", {
		enumerable: !0,
		get: function() {
			return d.NoopSpanProcessor;
		}
	});
	var f = Zn();
	Object.defineProperty(e, "AlwaysOffSampler", {
		enumerable: !0,
		get: function() {
			return f.AlwaysOffSampler;
		}
	});
	var p = to();
	Object.defineProperty(e, "AlwaysOnSampler", {
		enumerable: !0,
		get: function() {
			return p.AlwaysOnSampler;
		}
	});
	var m = Xi();
	Object.defineProperty(e, "ParentBasedSampler", {
		enumerable: !0,
		get: function() {
			return m.ParentBasedSampler;
		}
	});
	var h = Ji();
	Object.defineProperty(e, "TraceIdRatioBasedSampler", {
		enumerable: !0,
		get: function() {
			return h.TraceIdRatioBasedSampler;
		}
	});
	var g = Vr();
	Object.defineProperty(e, "SamplingDecision", {
		enumerable: !0,
		get: function() {
			return g.SamplingDecision;
		}
	});
});
var Te = {};
var Ye = m(() => {
	v$1(Te, esm_exports);
});
var eh = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.disableInstrumentations = e.enableInstrumentations = void 0;
	function r(e, r, a, o) {
		for (let c = 0, u = e.length; c < u; c++) {
			let u = e[c];
			r && u.setTracerProvider(r), a && u.setMeterProvider(a), o && u.setLoggerProvider && u.setLoggerProvider(o), u.getConfig().enabled || u.enable();
		}
	}
	e.enableInstrumentations = r;
	function a(e) {
		e.forEach((e) => e.disable());
	}
	e.disableInstrumentations = a;
});
var nh = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.registerInstrumentations = void 0;
	var r = (S(), b$1(x)), a = (Ye(), b$1(Te)), o = eh();
	function c(e) {
		let c = e.tracerProvider || r.trace.getTracerProvider(), u = e.meterProvider || r.metrics.getMeterProvider(), d = e.loggerProvider || a.logs.getLoggerProvider(), f = e.instrumentations?.flat() ?? [];
		return (0, o.enableInstrumentations)(f, c, u, d), () => {
			(0, o.disableInstrumentations)(f);
		};
	}
	e.registerInstrumentations = c;
});
var Eh = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.satisfies = void 0;
	var r = (S(), b$1(x)), a = /^(?:v)?(?<version>(?<major>0|[1-9]\d*)\.(?<minor>0|[1-9]\d*)\.(?<patch>0|[1-9]\d*))(?:-(?<prerelease>(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+(?<build>[0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/, o = /^(?<op><|>|=|==|<=|>=|~|\^|~>)?\s*(?:v)?(?<version>(?<major>x|X|\*|0|[1-9]\d*)(?:\.(?<minor>x|X|\*|0|[1-9]\d*))?(?:\.(?<patch>x|X|\*|0|[1-9]\d*))?)(?:-(?<prerelease>(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+(?<build>[0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/, c = {
		">": [1],
		">=": [0, 1],
		"=": [0],
		"<=": [-1, 0],
		"<": [-1],
		"!=": [-1, 1]
	};
	function u(e, a, o) {
		if (!d(e)) return r.diag.error(`Invalid version: ${e}`), !1;
		if (!a) return !0;
		a = a.replace(/([<>=~^]+)\s+/g, `$1`);
		let c = v(e);
		if (!c) return !1;
		let u = [], p = f(c, a, u, o);
		return p && !o?.includePrerelease ? h(c, u) : p;
	}
	e.satisfies = u;
	function d(e) {
		return typeof e == `string` && a.test(e);
	}
	function f(e, r, a, o) {
		if (r.includes(`||`)) {
			let c = r.trim().split(`||`);
			for (let r of c) if (p(e, r, a, o)) return !0;
			return !1;
		}
		if (r.includes(` - `)) r = $(r, o);
		else if (r.includes(` `)) {
			let c = r.trim().replace(/\s{2,}/g, ` `).split(` `);
			for (let r of c) if (!p(e, r, a, o)) return !1;
			return !0;
		}
		return p(e, r, a, o);
	}
	function p(e, r, a, o) {
		if (r = g(r, o), r.includes(` `)) return f(e, r, a, o);
		{
			let o = y(r);
			return a.push(o), m(e, o);
		}
	}
	function m(e, r) {
		if (r.invalid) return !1;
		if (!r.version || b(r.version)) return !0;
		let a = T(e.versionSegments || [], r.versionSegments || []);
		if (a === 0) {
			let o = e.prereleaseSegments || [], c = r.prereleaseSegments || [];
			a = !o.length && !c.length ? 0 : !o.length && c.length ? 1 : o.length && !c.length ? -1 : T(o, c);
		}
		return c[r.op]?.includes(a);
	}
	function h(e, r) {
		return !e.prerelease || r.some((r) => r.prerelease && r.version === e.version);
	}
	function g(e, r) {
		return e = e.trim(), e = Z(e, r), e = X(e), e = Q(e, r), e = e.trim(), e;
	}
	function _(e) {
		return !e || e.toLowerCase() === `x` || e === `*`;
	}
	function v(e) {
		let o = e.match(a);
		if (!o) {
			r.diag.error(`Invalid version: ${e}`);
			return;
		}
		let c = o.groups.version, u = o.groups.prerelease, d = o.groups.build, f = c.split(`.`), p = u?.split(`.`);
		return {
			op: void 0,
			version: c,
			versionSegments: f,
			versionSegmentCount: f.length,
			prerelease: u,
			prereleaseSegments: p,
			prereleaseSegmentCount: p ? p.length : 0,
			build: d
		};
	}
	function y(e) {
		if (!e) return {};
		let a = e.match(o);
		if (!a) return r.diag.error(`Invalid range: ${e}`), { invalid: !0 };
		let c = a.groups.op, u = a.groups.version, d = a.groups.prerelease, f = a.groups.build, p = u.split(`.`), m = d?.split(`.`);
		return c === `==` && (c = `=`), {
			op: c || `=`,
			version: u,
			versionSegments: p,
			versionSegmentCount: p.length,
			prerelease: d,
			prereleaseSegments: m,
			prereleaseSegmentCount: m ? m.length : 0,
			build: f
		};
	}
	function b(e) {
		return e === `*` || e === `x` || e === `X`;
	}
	function S$1(e) {
		let r = parseInt(e, 10);
		return isNaN(r) ? e : r;
	}
	function C(e, r) {
		if (typeof e == typeof r) {
			if (typeof e == `number` || typeof e == `string`) return [e, r];
			throw Error(`Version segments can only be strings or numbers`);
		}
		return [String(e), String(r)];
	}
	function w(e, r) {
		if (b(e) || b(r)) return 0;
		let [a, o] = C(S$1(e), S$1(r));
		return a > o ? 1 : a < o ? -1 : 0;
	}
	function T(e, r) {
		for (let a = 0; a < Math.max(e.length, r.length); a++) {
			let o = w(e[a] || `0`, r[a] || `0`);
			if (o !== 0) return o;
		}
		return 0;
	}
	var E = `[a-zA-Z0-9-]`, O = `0|[1-9]\\d*`, A = `\\d*[a-zA-Z-]${E}*`, M = `((?:<|>)?=?)`, P = `(?:${O}|${A})`, F = `(?:-(${P}(?:\\.${P})*))`, I = `${E}+`, L = `(?:\\+(${I}(?:\\.${I})*))`, R = `${O}|x|X|\\*`, z = `[v=\\s]*(${R})(?:\\.(${R})(?:\\.(${R})(?:${F})?${L}?)?)?`, B = `^${M}\\s*${z}$`, H = new RegExp(B), U = `^\\s*(${z})\\s+-\\s+(${z})\\s*$`, W = new RegExp(U), G = `^(?:~>?)${z}$`, K = new RegExp(G), J = `^(?:\\^)${z}$`, Y = new RegExp(J);
	function X(e) {
		let r = K;
		return e.replace(r, (e, r, a, o, c) => {
			let u;
			return u = _(r) ? `` : _(a) ? `>=${r}.0.0 <${+r + 1}.0.0-0` : _(o) ? `>=${r}.${a}.0 <${r}.${+a + 1}.0-0` : c ? `>=${r}.${a}.${o}-${c} <${r}.${+a + 1}.0-0` : `>=${r}.${a}.${o} <${r}.${+a + 1}.0-0`, u;
		});
	}
	function Z(e, r) {
		let a = Y, o = r?.includePrerelease ? `-0` : ``;
		return e.replace(a, (e, r, a, c, u) => {
			let d;
			return d = _(r) ? `` : _(a) ? `>=${r}.0.0${o} <${+r + 1}.0.0-0` : _(c) ? r === `0` ? `>=${r}.${a}.0${o} <${r}.${+a + 1}.0-0` : `>=${r}.${a}.0${o} <${+r + 1}.0.0-0` : u ? r === `0` ? a === `0` ? `>=${r}.${a}.${c}-${u} <${r}.${a}.${+c + 1}-0` : `>=${r}.${a}.${c}-${u} <${r}.${+a + 1}.0-0` : `>=${r}.${a}.${c}-${u} <${+r + 1}.0.0-0` : r === `0` ? a === `0` ? `>=${r}.${a}.${c}${o} <${r}.${a}.${+c + 1}-0` : `>=${r}.${a}.${c}${o} <${r}.${+a + 1}.0-0` : `>=${r}.${a}.${c} <${+r + 1}.0.0-0`, d;
		});
	}
	function Q(e, r) {
		let a = H;
		return e.replace(a, (e, a, o, c, u, d) => {
			let f = _(o), p = f || _(c), m = p || _(u), h = m;
			return a === `=` && h && (a = ``), d = r?.includePrerelease ? `-0` : ``, f ? e = a === `>` || a === `<` ? `<0.0.0-0` : `*` : a && h ? (p && (c = 0), u = 0, a === `>` ? (a = `>=`, p ? (o = +o + 1, c = 0, u = 0) : (c = +c + 1, u = 0)) : a === `<=` && (a = `<`, p ? o = +o + 1 : c = +c + 1), a === `<` && (d = `-0`), e = `${a + o}.${c}.${u}${d}`) : p ? e = `>=${o}.0.0${d} <${+o + 1}.0.0-0` : m && (e = `>=${o}.${c}.0${d} <${o}.${+c + 1}.0-0`), e;
		});
	}
	function $(e, r) {
		let a = W;
		return e.replace(a, (e, a, o, c, u, d, f, p, m, h, g, v) => (a = _(o) ? `` : _(c) ? `>=${o}.0.0${r?.includePrerelease ? `-0` : ``}` : _(u) ? `>=${o}.${c}.0${r?.includePrerelease ? `-0` : ``}` : d ? `>=${a}` : `>=${a}${r?.includePrerelease ? `-0` : ``}`, p = _(m) ? `` : _(h) ? `<${+m + 1}.0.0-0` : _(g) ? `<${m}.${+h + 1}.0-0` : v ? `<=${m}.${h}.${g}-${v}` : r?.includePrerelease ? `<${m}.${h}.${+g + 1}-0` : `<=${p}`, `${a} ${p}`.trim()));
	}
});
var ha = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.massUnwrap = e.unwrap = e.massWrap = e.wrap = void 0;
	var r = console.error.bind(console);
	function a(e, r, a) {
		let o = !!e[r] && Object.prototype.propertyIsEnumerable.call(e, r);
		Object.defineProperty(e, r, {
			configurable: !0,
			enumerable: o,
			writable: !0,
			value: a
		});
	}
	e.wrap = (e, o, c) => {
		if (!e || !e[o]) {
			r(`no original function ` + String(o) + ` to wrap`);
			return;
		}
		if (!c) {
			r(`no wrapper function`), r(Error().stack);
			return;
		}
		let u = e[o];
		if (typeof u != `function` || typeof c != `function`) {
			r(`original object and wrapper must be functions`);
			return;
		}
		let d = c(u, o);
		return a(d, `__original`, u), a(d, `__unwrap`, () => {
			e[o] === d && a(e, o, u);
		}), a(d, `__wrapped`, !0), a(e, o, d), d;
	}, e.massWrap = (a, o, c) => {
		if (a) Array.isArray(a) || (a = [a]);
		else {
			r(`must provide one or more modules to patch`), r(Error().stack);
			return;
		}
		o && Array.isArray(o) ? a.forEach((r) => {
			o.forEach((a) => {
				(0, e.wrap)(r, a, c);
			});
		}) : r(`must provide one or more functions to wrap on modules`);
	}, e.unwrap = (e, a) => {
		if (!e || !e[a]) {
			r(`no function to unwrap.`), r(Error().stack);
			return;
		}
		let o = e[a];
		if (!o.__unwrap) r(`no original to unwrap to -- has ` + String(a) + ` already been unwrapped?`);
		else {
			o.__unwrap();
			return;
		}
	}, e.massUnwrap = (a, o) => {
		if (a) Array.isArray(a) || (a = [a]);
		else {
			r(`must provide one or more modules to patch`), r(Error().stack);
			return;
		}
		o && Array.isArray(o) ? a.forEach((r) => {
			o.forEach((a) => {
				(0, e.unwrap)(r, a);
			});
		}) : r(`must provide one or more functions to unwrap on modules`);
	};
	function o(e) {
		e && e.logger && (typeof e.logger == `function` ? r = e.logger : r(`new logger isn't a function, not replacing`));
	}
	e.default = o, o.wrap = e.wrap, o.massWrap = e.massWrap, o.unwrap = e.unwrap, o.massUnwrap = e.massUnwrap;
});
var Th = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.InstrumentationAbstract = void 0;
	var r = (S(), b$1(x)), a = (Ye(), b$1(Te)), o = ha();
	e.InstrumentationAbstract = class {
		_config = {};
		_tracer;
		_meter;
		_logger;
		_diag;
		instrumentationName;
		instrumentationVersion;
		constructor(e, o, c) {
			this.instrumentationName = e, this.instrumentationVersion = o, this.setConfig(c), this._diag = r.diag.createComponentLogger({ namespace: e }), this._tracer = r.trace.getTracer(e, o), this._meter = r.metrics.getMeter(e, o), this._logger = a.logs.getLogger(e, o), this._updateMetricInstruments();
		}
		_wrap = o.wrap;
		_unwrap = o.unwrap;
		_massWrap = o.massWrap;
		_massUnwrap = o.massUnwrap;
		get meter() {
			return this._meter;
		}
		setMeterProvider(e) {
			this._meter = e.getMeter(this.instrumentationName, this.instrumentationVersion), this._updateMetricInstruments();
		}
		get logger() {
			return this._logger;
		}
		setLoggerProvider(e) {
			this._logger = e.getLogger(this.instrumentationName, this.instrumentationVersion);
		}
		getModuleDefinitions() {
			let e = this.init() ?? [];
			return Array.isArray(e) ? e : [e];
		}
		_updateMetricInstruments() {}
		getConfig() {
			return this._config;
		}
		setConfig(e) {
			this._config = {
				enabled: !0,
				...e
			};
		}
		setTracerProvider(e) {
			this._tracer = e.getTracer(this.instrumentationName, this.instrumentationVersion);
		}
		get tracer() {
			return this._tracer;
		}
		_runSpanCustomizationHook(e, r, a, o) {
			if (e) try {
				e(a, o);
			} catch (e) {
				this._diag.error(`Error running span customization hook due to exception in handler`, { triggerName: r }, e);
			}
		}
	};
});
var dh = h((e, r) => {
	var a = 1e3, o = a * 60, c = o * 60, u = c * 24, d = u * 7, f = u * 365.25;
	r.exports = function(e, r) {
		r ||= {};
		var a = typeof e;
		if (a === `string` && e.length > 0) return p(e);
		if (a === `number` && isFinite(e)) return r.long ? h(e) : m(e);
		throw Error(`val is not a non-empty string or a valid number. val=` + JSON.stringify(e));
	};
	function p(e) {
		if (e = String(e), !(e.length > 100)) {
			var r = /^(-?(?:\d+)?\.?\d+) *(milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/i.exec(e);
			if (r) {
				var p = parseFloat(r[1]);
				switch ((r[2] || `ms`).toLowerCase()) {
					case `years`:
					case `year`:
					case `yrs`:
					case `yr`:
					case `y`: return p * f;
					case `weeks`:
					case `week`:
					case `w`: return p * d;
					case `days`:
					case `day`:
					case `d`: return p * u;
					case `hours`:
					case `hour`:
					case `hrs`:
					case `hr`:
					case `h`: return p * c;
					case `minutes`:
					case `minute`:
					case `mins`:
					case `min`:
					case `m`: return p * o;
					case `seconds`:
					case `second`:
					case `secs`:
					case `sec`:
					case `s`: return p * a;
					case `milliseconds`:
					case `millisecond`:
					case `msecs`:
					case `msec`:
					case `ms`: return p;
					default: return;
				}
			}
		}
	}
	function m(e) {
		var r = Math.abs(e);
		return r >= u ? Math.round(e / u) + `d` : r >= c ? Math.round(e / c) + `h` : r >= o ? Math.round(e / o) + `m` : r >= a ? Math.round(e / a) + `s` : e + `ms`;
	}
	function h(e) {
		var r = Math.abs(e);
		return r >= u ? g(e, r, u, `day`) : r >= c ? g(e, r, c, `hour`) : r >= o ? g(e, r, o, `minute`) : r >= a ? g(e, r, a, `second`) : e + ` ms`;
	}
	function g(e, r, a, o) {
		var c = r >= a * 1.5;
		return Math.round(e / a) + ` ` + o + (c ? `s` : ``);
	}
});
var Ra = h((e, r) => {
	function a(e) {
		a.debug = a, a.default = a, a.coerce = p, a.disable = d, a.enable = c, a.enabled = f, a.humanize = dh(), a.destroy = m, Object.keys(e).forEach((r) => {
			a[r] = e[r];
		}), a.names = [], a.skips = [], a.formatters = {};
		function r(e) {
			let r = 0;
			for (let a = 0; a < e.length; a++) r = (r << 5) - r + e.charCodeAt(a), r |= 0;
			return a.colors[Math.abs(r) % a.colors.length];
		}
		a.selectColor = r;
		function a(e) {
			let r, c = null, u, d;
			function f(...e) {
				if (!f.enabled) return;
				let o = f, c = Number(/* @__PURE__ */ new Date());
				o.diff = c - (r || c), o.prev = r, o.curr = c, r = c, e[0] = a.coerce(e[0]), typeof e[0] != `string` && e.unshift(`%O`);
				let u = 0;
				e[0] = e[0].replace(/%([a-zA-Z%])/g, (r, c) => {
					if (r === `%%`) return `%`;
					u++;
					let d = a.formatters[c];
					if (typeof d == `function`) {
						let a = e[u];
						r = d.call(o, a), e.splice(u, 1), u--;
					}
					return r;
				}), a.formatArgs.call(o, e), (o.log || a.log).apply(o, e);
			}
			return f.namespace = e, f.useColors = a.useColors(), f.color = a.selectColor(e), f.extend = o, f.destroy = a.destroy, Object.defineProperty(f, "enabled", {
				enumerable: !0,
				configurable: !1,
				get: () => c === null ? (u !== a.namespaces && (u = a.namespaces, d = a.enabled(e)), d) : c,
				set: (e) => {
					c = e;
				}
			}), typeof a.init == `function` && a.init(f), f;
		}
		function o(e, r) {
			let o = a(this.namespace + (typeof r > `u` ? `:` : r) + e);
			return o.log = this.log, o;
		}
		function c(e) {
			a.save(e), a.namespaces = e, a.names = [], a.skips = [];
			let r = (typeof e == `string` ? e : ``).trim().replace(/\s+/g, `,`).split(`,`).filter(Boolean);
			for (let e of r) e[0] === `-` ? a.skips.push(e.slice(1)) : a.names.push(e);
		}
		function u(e, r) {
			let a = 0, o = 0, c = -1, u = 0;
			for (; a < e.length;) if (o < r.length && (r[o] === e[a] || r[o] === `*`)) r[o] === `*` ? (c = o, u = a, o++) : (a++, o++);
			else if (c !== -1) o = c + 1, u++, a = u;
			else return !1;
			for (; o < r.length && r[o] === `*`;) o++;
			return o === r.length;
		}
		function d() {
			let e = [...a.names, ...a.skips.map((e) => `-` + e)].join(`,`);
			return a.enable(``), e;
		}
		function f(e) {
			for (let r of a.skips) if (u(e, r)) return !1;
			for (let r of a.names) if (u(e, r)) return !0;
			return !1;
		}
		function p(e) {
			return e instanceof Error ? e.stack || e.message : e;
		}
		function m() {
			console.warn("Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.");
		}
		return a.enable(a.load()), a;
	}
	r.exports = a;
});
var Ah = h((e, r) => {
	e.formatArgs = o, e.save = c, e.load = u, e.useColors = a, e.storage = d(), e.destroy = (() => {
		let e = !1;
		return () => {
			e || (e = !0, console.warn("Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`."));
		};
	})(), e.colors = `#0000CC.#0000FF.#0033CC.#0033FF.#0066CC.#0066FF.#0099CC.#0099FF.#00CC00.#00CC33.#00CC66.#00CC99.#00CCCC.#00CCFF.#3300CC.#3300FF.#3333CC.#3333FF.#3366CC.#3366FF.#3399CC.#3399FF.#33CC00.#33CC33.#33CC66.#33CC99.#33CCCC.#33CCFF.#6600CC.#6600FF.#6633CC.#6633FF.#66CC00.#66CC33.#9900CC.#9900FF.#9933CC.#9933FF.#99CC00.#99CC33.#CC0000.#CC0033.#CC0066.#CC0099.#CC00CC.#CC00FF.#CC3300.#CC3333.#CC3366.#CC3399.#CC33CC.#CC33FF.#CC6600.#CC6633.#CC9900.#CC9933.#CCCC00.#CCCC33.#FF0000.#FF0033.#FF0066.#FF0099.#FF00CC.#FF00FF.#FF3300.#FF3333.#FF3366.#FF3399.#FF33CC.#FF33FF.#FF6600.#FF6633.#FF9900.#FF9933.#FFCC00.#FFCC33`.split(`.`);
	function a() {
		if (typeof window < `u` && window.process && (window.process.type === `renderer` || window.process.__nwjs)) return !0;
		if (typeof navigator < `u` && navigator.userAgent && navigator.userAgent.toLowerCase().match(/(edge|trident)\/(\d+)/)) return !1;
		let e;
		return typeof document < `u` && document.documentElement && document.documentElement.style && document.documentElement.style.WebkitAppearance || typeof window < `u` && window.console && (window.console.firebug || window.console.exception && window.console.table) || typeof navigator < `u` && navigator.userAgent && (e = navigator.userAgent.toLowerCase().match(/firefox\/(\d+)/)) && parseInt(e[1], 10) >= 31 || typeof navigator < `u` && navigator.userAgent && navigator.userAgent.toLowerCase().match(/applewebkit\/(\d+)/);
	}
	function o(e) {
		if (e[0] = (this.useColors ? `%c` : ``) + this.namespace + (this.useColors ? ` %c` : ` `) + e[0] + (this.useColors ? `%c ` : ` `) + `+` + r.exports.humanize(this.diff), !this.useColors) return;
		let a = `color: ` + this.color;
		e.splice(1, 0, a, `color: inherit`);
		let o = 0, c = 0;
		e[0].replace(/%[a-zA-Z%]/g, (e) => {
			e !== `%%` && (o++, e === `%c` && (c = o));
		}), e.splice(c, 0, a);
	}
	e.log = console.debug || console.log || (() => {});
	function c(r) {
		try {
			r ? e.storage.setItem(`debug`, r) : e.storage.removeItem(`debug`);
		} catch {}
	}
	function u() {
		let r;
		try {
			r = e.storage.getItem(`debug`) || e.storage.getItem(`DEBUG`);
		} catch {}
		return !r && typeof process < `u` && `env` in process && (r = process.env.DEBUG), r;
	}
	function d() {
		try {
			return localStorage;
		} catch {}
	}
	r.exports = Ra()(e);
	var { formatters: f } = r.exports;
	f.j = function(e) {
		try {
			return JSON.stringify(e);
		} catch (e) {
			return `[UnexpectedJSONParseError]: ` + e.message;
		}
	};
});
var hh = h((e, r) => {
	r.exports = (e, r = process.argv) => {
		let a = e.startsWith(`-`) ? `` : e.length === 1 ? `-` : `--`, o = r.indexOf(a + e), c = r.indexOf(`--`);
		return o !== -1 && (c === -1 || o < c);
	};
});
var Rh = h((e, r) => {
	var a = p$1(`os`), o = p$1(`tty`), c = hh(), { env: u } = process, d;
	c(`no-color`) || c(`no-colors`) || c(`color=false`) || c(`color=never`) ? d = 0 : (c(`color`) || c(`colors`) || c(`color=true`) || c(`color=always`)) && (d = 1), `FORCE_COLOR` in u && (d = u.FORCE_COLOR === `true` ? 1 : u.FORCE_COLOR === `false` ? 0 : u.FORCE_COLOR.length === 0 ? 1 : Math.min(parseInt(u.FORCE_COLOR, 10), 3));
	function f(e) {
		return e !== 0 && {
			level: e,
			hasBasic: !0,
			has256: e >= 2,
			has16m: e >= 3
		};
	}
	function p(e, r) {
		if (d === 0) return 0;
		if (c(`color=16m`) || c(`color=full`) || c(`color=truecolor`)) return 3;
		if (c(`color=256`)) return 2;
		if (e && !r && d === void 0) return 0;
		let o = d || 0;
		if (u.TERM === `dumb`) return o;
		if (process.platform === `win32`) {
			let e = a.release().split(`.`);
			return Number(e[0]) >= 10 && Number(e[2]) >= 10586 ? Number(e[2]) >= 14931 ? 3 : 2 : 1;
		}
		if (`CI` in u) return [
			`TRAVIS`,
			`CIRCLECI`,
			`APPVEYOR`,
			`GITLAB_CI`,
			`GITHUB_ACTIONS`,
			`BUILDKITE`
		].some((e) => e in u) || u.CI_NAME === `codeship` ? 1 : o;
		if (`TEAMCITY_VERSION` in u) return +!!/^(9\.(0*[1-9]\d*)\.|\d{2,}\.)/.test(u.TEAMCITY_VERSION);
		if (u.COLORTERM === `truecolor`) return 3;
		if (`TERM_PROGRAM` in u) {
			let e = parseInt((u.TERM_PROGRAM_VERSION || ``).split(`.`)[0], 10);
			switch (u.TERM_PROGRAM) {
				case `iTerm.app`: return e >= 3 ? 3 : 2;
				case `Apple_Terminal`: return 2;
			}
		}
		return /-256(color)?$/i.test(u.TERM) ? 2 : /^screen|^xterm|^vt100|^vt220|^rxvt|color|ansi|cygwin|linux/i.test(u.TERM) || `COLORTERM` in u ? 1 : o;
	}
	function m(e) {
		return f(p(e, e && e.isTTY));
	}
	r.exports = {
		supportsColor: m,
		stdout: f(p(!0, o.isatty(1))),
		stderr: f(p(!0, o.isatty(2)))
	};
});
var Ph = h((e, r) => {
	var a = p$1(`tty`), o = p$1(`util`);
	e.init = h, e.log = f, e.formatArgs = u, e.save = p, e.load = m, e.useColors = c, e.destroy = o.deprecate(() => {}, "Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`."), e.colors = [
		6,
		2,
		3,
		4,
		5,
		1
	];
	try {
		let r = Rh();
		r && (r.stderr || r).level >= 2 && (e.colors = [
			20,
			21,
			26,
			27,
			32,
			33,
			38,
			39,
			40,
			41,
			42,
			43,
			44,
			45,
			56,
			57,
			62,
			63,
			68,
			69,
			74,
			75,
			76,
			77,
			78,
			79,
			80,
			81,
			92,
			93,
			98,
			99,
			112,
			113,
			128,
			129,
			134,
			135,
			148,
			149,
			160,
			161,
			162,
			163,
			164,
			165,
			166,
			167,
			168,
			169,
			170,
			171,
			172,
			173,
			178,
			179,
			184,
			185,
			196,
			197,
			198,
			199,
			200,
			201,
			202,
			203,
			204,
			205,
			206,
			207,
			208,
			209,
			214,
			215,
			220,
			221
		]);
	} catch {}
	e.inspectOpts = Object.keys(process.env).filter((e) => /^debug_/i.test(e)).reduce((e, r) => {
		let a = r.substring(6).toLowerCase().replace(/_([a-z])/g, (e, r) => r.toUpperCase()), o = process.env[r];
		return o = /^(yes|on|true|enabled)$/i.test(o) ? !0 : /^(no|off|false|disabled)$/i.test(o) ? !1 : o === `null` ? null : Number(o), e[a] = o, e;
	}, {});
	function c() {
		return `colors` in e.inspectOpts ? !!e.inspectOpts.colors : a.isatty(process.stderr.fd);
	}
	function u(e) {
		let { namespace: a, useColors: o } = this;
		if (o) {
			let o = this.color, c = `\x1B[3` + (o < 8 ? o : `8;5;` + o), u = `  ${c};1m${a} \x1B[0m`;
			e[0] = u + e[0].split(`
`).join(`
` + u), e.push(c + `m+` + r.exports.humanize(this.diff) + `\x1B[0m`);
		} else e[0] = d() + a + ` ` + e[0];
	}
	function d() {
		return e.inspectOpts.hideDate ? `` : (/* @__PURE__ */ new Date()).toISOString() + ` `;
	}
	function f(...r) {
		return process.stderr.write(o.formatWithOptions(e.inspectOpts, ...r) + `
`);
	}
	function p(e) {
		e ? process.env.DEBUG = e : delete process.env.DEBUG;
	}
	function m() {
		return process.env.DEBUG;
	}
	function h(r) {
		r.inspectOpts = {};
		let a = Object.keys(e.inspectOpts);
		for (let o = 0; o < a.length; o++) r.inspectOpts[a[o]] = e.inspectOpts[a[o]];
	}
	r.exports = Ra()(e);
	var { formatters: g } = r.exports;
	g.o = function(e) {
		return this.inspectOpts.colors = this.useColors, o.inspect(e, this.inspectOpts).split(`
`).map((e) => e.trim()).join(` `);
	}, g.O = function(e) {
		return this.inspectOpts.colors = this.useColors, o.inspect(e, this.inspectOpts);
	};
});
var Mh = h((e, r) => {
	r.exports = typeof process > `u` || process.type === `renderer` || process.browser === !0 || process.__nwjs ? Ah() : Ph();
});
var Ch = h((e, r) => {
	var a = p$1(`path`);
	r.exports = function(e) {
		var r = e.split(a.sep), o = r.lastIndexOf(`node_modules`);
		if (o !== -1 && r[o + 1]) {
			var c = r[o + 1][0] === `@`, u = c ? r[o + 1] + `/` + r[o + 2] : r[o + 1], d = c ? 3 : 2;
			return {
				name: u,
				basedir: r.slice(0, o + d).join(a.sep),
				path: r.slice(o + d).join(a.sep)
			};
		}
	};
});
var ba = h((e, r) => {
	var a = p$1(`path`), o = p$1(`module`), c = Mh()(`require-in-the-middle`), u = Ch();
	r.exports = h, r.exports.Hook = h;
	var d, f;
	if (o.isBuiltin) f = o.isBuiltin;
	else if (o.builtinModules) f = (e) => e.startsWith(`node:`) ? !0 : (d === void 0 && (d = new Set(o.builtinModules)), d.has(e));
	else throw Error(`'require-in-the-middle' requires Node.js >=v9.3.0 or >=v8.10.0`);
	var p = /([/\\]index)?(\.js)?$/, m = class {
		constructor() {
			this._localCache = /* @__PURE__ */ new Map(), this._kRitmExports = Symbol(`RitmExports`);
		}
		has(e, r) {
			if (this._localCache.has(e)) return !0;
			if (r) return !1;
			{
				let r = p$1.cache[e];
				return !!(r && this._kRitmExports in r);
			}
		}
		get(e, r) {
			let a = this._localCache.get(e);
			if (a !== void 0) return a;
			if (!r) {
				let r = p$1.cache[e];
				return r && r[this._kRitmExports];
			}
		}
		set(e, r, a) {
			a ? this._localCache.set(e, r) : e in p$1.cache ? p$1.cache[e][this._kRitmExports] = r : (c(`non-core module is unexpectedly not in require.cache: "%s"`, e), this._localCache.set(e, r));
		}
	};
	function h(e, r, d) {
		if (!(this instanceof h)) return new h(e, r, d);
		if (typeof e == `function` ? (d = e, e = null, r = null) : typeof r == `function` && (d = r, r = null), typeof o._resolveFilename != `function`) {
			console.error(`Error: Expected Module._resolveFilename to be a function (was: %s) - aborting!`, typeof o._resolveFilename), console.error(`Please report this error as an issue related to Node.js %s at https://github.com/nodejs/require-in-the-middle/issues`, process.version);
			return;
		}
		this._cache = new m(), this._unhooked = !1, this._origRequire = o.prototype.require;
		let p = this, _ = /* @__PURE__ */ new Set(), v = r ? r.internals === !0 : !1, y = Array.isArray(e);
		c(`registering require hook`), this._require = o.prototype.require = function(e) {
			return p._unhooked === !0 ? (c(`ignoring require call - module is soft-unhooked`), p._origRequire.apply(this, arguments)) : b.call(this, arguments, !1);
		}, typeof process.getBuiltinModule == `function` && (this._origGetBuiltinModule = process.getBuiltinModule, this._getBuiltinModule = process.getBuiltinModule = function(e) {
			return p._unhooked === !0 ? (c(`ignoring process.getBuiltinModule call - module is soft-unhooked`), p._origGetBuiltinModule.apply(this, arguments)) : b.call(this, arguments, !0);
		});
		function b(r, m) {
			let h = r[0], b = f(h), S;
			if (b) {
				if (S = h, h.startsWith(`node:`)) {
					let e = h.slice(5);
					f(e) && (S = e);
				}
			} else {
				if (m) return c(`call to process.getBuiltinModule with unknown built-in id`), p._origGetBuiltinModule.apply(this, r);
				try {
					S = o._resolveFilename(h, this);
				} catch (e) {
					return c(`Module._resolveFilename("%s") threw %j, calling original Module.require`, h, e.message), p._origRequire.apply(this, r);
				}
			}
			let C, w;
			if (c(`processing %s module require('%s'): %s`, b === !0 ? `core` : `non-core`, h, S), p._cache.has(S, b) === !0) return c(`returning already patched cached module: %s`, S), p._cache.get(S, b);
			let T = _.has(S);
			T === !1 && _.add(S);
			let E = m ? p._origGetBuiltinModule.apply(this, r) : p._origRequire.apply(this, r);
			if (T === !0) return c(`module is in the process of being patched already - ignoring: %s`, S), E;
			if (_.delete(S), b === !0) {
				if (y === !0 && e.includes(S) === !1) return c(`ignoring core module not on whitelist: %s`, S), E;
				C = S;
			} else if (y === !0 && e.includes(S)) {
				let e = a.parse(S);
				C = e.name, w = e.dir;
			} else {
				let r = u(S);
				if (r === void 0) return c(`could not parse filename: %s`, S), E;
				C = r.name, w = r.basedir;
				let o = g(r);
				c(`resolved filename to module: %s (id: %s, resolved: %s, basedir: %s)`, C, h, o, w);
				let d = !1;
				if (y) {
					if (!h.startsWith(`.`) && e.includes(h) && (C = h, d = !0), !e.includes(C) && !e.includes(o)) return E;
					e.includes(o) && o !== C && (C = o, d = !0);
				}
				if (!d) {
					let e;
					try {
						e = p$1.resolve(C, { paths: [w] });
					} catch {
						return c(`could not resolve module: %s`, C), p._cache.set(S, E, b), E;
					}
					if (e !== S) {
						if (v === !0) C = C + a.sep + a.relative(w, S), c(`preparing to process require of internal file: %s`, C);
						else return c(`ignoring require of non-main module file: %s`, e), p._cache.set(S, E, b), E;
					}
				}
			}
			p._cache.set(S, E, b), c(`calling require hook: %s`, C);
			let O = d(E, C, w);
			return p._cache.set(S, O, b), c(`returning module: %s`, C), O;
		}
	}
	h.prototype.unhook = function() {
		this._unhooked = !0, this._require === o.prototype.require ? (o.prototype.require = this._origRequire, c(`require unhook successful`)) : c(`require unhook unsuccessful`), process.getBuiltinModule !== void 0 && (this._getBuiltinModule === process.getBuiltinModule ? (process.getBuiltinModule = this._origGetBuiltinModule, c(`process.getBuiltinModule unhook successful`)) : c(`process.getBuiltinModule unhook unsuccessful`));
	};
	function g(e) {
		let r = a.sep === `/` ? e.path : e.path.split(a.sep).join(`/`);
		return a.posix.join(e.name, r).replace(p, ``);
	}
});
var Lh = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ModuleNameTrie = e.ModuleNameSeparator = void 0, e.ModuleNameSeparator = `/`;
	var r = class {
		hooks = [];
		children = /* @__PURE__ */ new Map();
	};
	e.ModuleNameTrie = class {
		_trie = new r();
		_counter = 0;
		insert(a) {
			let o = this._trie;
			for (let c of a.moduleName.split(e.ModuleNameSeparator)) {
				let e = o.children.get(c);
				e || (e = new r(), o.children.set(c, e)), o = e;
			}
			o.hooks.push({
				hook: a,
				insertedId: this._counter++
			});
		}
		search(r, { maintainInsertionOrder: a, fullOnly: o } = {}) {
			let c = this._trie, u = [], d = !0;
			for (let a of r.split(e.ModuleNameSeparator)) {
				let e = c.children.get(a);
				if (!e) {
					d = !1;
					break;
				}
				o || u.push(...e.hooks), c = e;
			}
			return o && d && u.push(...c.hooks), u.length === 0 ? [] : u.length === 1 ? [u[0].hook] : (a && u.sort((e, r) => e.insertedId - r.insertedId), u.map(({ hook: e }) => e));
		}
	};
});
var bh = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.RequireInTheMiddleSingleton = void 0;
	var r = ba(), a = p$1(`path`), o = Lh(), c = [
		`afterEach`,
		`after`,
		`beforeEach`,
		`before`,
		`describe`,
		`it`
	].every((e) => typeof global[e] == `function`);
	e.RequireInTheMiddleSingleton = class e {
		_moduleNameTrie = new o.ModuleNameTrie();
		static _instance;
		constructor() {
			this._initialize();
		}
		_initialize() {
			new r.Hook(null, { internals: !0 }, (e, r, a) => {
				let o = u(r), c = this._moduleNameTrie.search(o, {
					maintainInsertionOrder: !0,
					fullOnly: a === void 0
				});
				for (let { onRequire: o } of c) e = o(e, r, a);
				return e;
			});
		}
		register(e, r) {
			let a = {
				moduleName: e,
				onRequire: r
			};
			return this._moduleNameTrie.insert(a), a;
		}
		static getInstance() {
			return c ? new e() : this._instance = this._instance ?? new e();
		}
	};
	function u(e) {
		return a.sep === o.ModuleNameSeparator ? e : e.split(a.sep).join(o.ModuleNameSeparator);
	}
});
var xh = h((e, r) => {
	var a = p$1(`path`).sep;
	r.exports = function(e) {
		var r = e.split(a), o = r.lastIndexOf(`node_modules`);
		if (o !== -1 && r[o + 1]) {
			for (var c = r[o + 1][0] === `@`, u = c ? r[o + 1] + `/` + r[o + 2] : r[o + 1], d = c ? 3 : 2, f = ``, p = o + d - 1, m = 0; m <= p; m++) f += m === p ? r[m] : r[m] + a;
			for (var h = ``, g = r.length - 1, _ = o + d; _ <= g; _++) h += _ === g ? r[_] : r[_] + a;
			return {
				name: u,
				basedir: f,
				path: h
			};
		}
	};
});
var Vh = h((e) => {
	var r = [], a = /* @__PURE__ */ new WeakMap(), o = /* @__PURE__ */ new WeakMap(), c = /* @__PURE__ */ new Map(), u = [], d = {
		set(e, r, o) {
			let c = a.get(e), u = c && c[r];
			return typeof u != `function` || u(o);
		},
		get(e, r) {
			if (r === Symbol.toStringTag) return `Module`;
			let a = o.get(e)[r];
			if (typeof a == `function`) return a();
		},
		defineProperty(e, r, o) {
			if (!(`value` in o)) throw Error(`Getters/setters are not supported for exports property descriptors.`);
			let c = a.get(e), u = c && c[r];
			return typeof u != `function` || u(o.value);
		}
	};
	function f(e, f, p, m, h) {
		c.set(e, h), a.set(f, p), o.set(f, m);
		let g = new Proxy(f, d);
		r.forEach((r) => r(e, g, h)), u.push([
			e,
			g,
			h
		]);
	}
	e.register = f, e.importHooks = r, e.specifiers = c, e.toHook = u;
});
var Fh = h((e, r) => {
	var a = p$1(`path`), o = xh(), { fileURLToPath: c } = p$1(`url`), { MessageChannel: u } = p$1(`worker_threads`), { isBuiltin: d } = p$1(`module`);
	d ||= () => !0;
	var { importHooks: f, specifiers: p, toHook: m } = Vh();
	function h(e) {
		f.push(e), m.forEach(([r, a, o]) => e(r, a, o));
	}
	function g(e) {
		let r = f.indexOf(e);
		r > -1 && f.splice(r, 1);
	}
	function _(e, r, a, o) {
		let c = e(r, a, o);
		c && c !== r && `default` in r && (r.default = c);
	}
	var v;
	function y() {
		let { port1: e, port2: r } = new u(), a = 0, o;
		v = (r) => {
			a++, e.postMessage(r);
		}, e.on(`message`, () => {
			a--, o && a <= 0 && o();
		}).unref();
		function c() {
			let e = setInterval(() => {}, 1e3), r = new Promise((e) => {
				o = e;
			}).then(() => {
				clearInterval(e);
			});
			return a === 0 && o(), r;
		}
		let d = r;
		return {
			registerOptions: {
				data: {
					addHookMessagePort: d,
					include: []
				},
				transferList: [d]
			},
			addHookMessagePort: d,
			waitForAllMessagesAcknowledged: c
		};
	}
	function b(e, r, u) {
		if (!(this instanceof b)) return new b(e, r, u);
		typeof e == `function` ? (u = e, e = null, r = null) : typeof r == `function` && (u = r, r = null);
		let f = r ? r.internals === !0 : !1;
		v && Array.isArray(e) && v(e), this._iitmHook = (r, m, h) => {
			let g = r, v = g.startsWith(`node:`), y, b;
			if (v) {
				let e = r.slice(5);
				d(e) && (r = e);
			} else if (g.startsWith(`file://`)) {
				let e = Error.stackTraceLimit;
				Error.stackTraceLimit = 0;
				try {
					y = c(r), r = y;
				} catch {}
				if (Error.stackTraceLimit = e, y) {
					let e = o(y);
					e && (r = e.name, b = e.basedir);
				}
			}
			if (e) for (let o of e) if (y && o === y) _(u, m, y, void 0);
			else if (o === r) {
				if (!b) _(u, m, r, b);
				else if (b.endsWith(p.get(g))) _(u, m, r, b);
				else if (f) {
					let e = r + a.sep + a.relative(b, y);
					_(u, m, e, b);
				}
			} else o === h && _(u, m, h, b);
			else _(u, m, r, b);
		}, h(this._iitmHook);
	}
	b.prototype.unhook = function() {
		g(this._iitmHook);
	}, r.exports = b, r.exports.Hook = b, r.exports.addHook = h, r.exports.removeHook = g, r.exports.createAddHookMessageChannel = y;
});
var Ga = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.isWrapped = e.safeExecuteInTheMiddleAsync = e.safeExecuteInTheMiddle = void 0;
	function r(e, r, a) {
		let o, c;
		try {
			c = e();
		} catch (e) {
			o = e;
		} finally {
			if (r(o, c), o && !a) throw o;
			return c;
		}
	}
	e.safeExecuteInTheMiddle = r;
	async function a(e, r, a) {
		let o, c;
		try {
			c = await e();
		} catch (e) {
			o = e;
		} finally {
			if (await r(o, c), o && !a) throw o;
			return c;
		}
	}
	e.safeExecuteInTheMiddleAsync = a;
	function o(e) {
		return typeof e == `function` && typeof e.__original == `function` && typeof e.__unwrap == `function` && e.__wrapped === !0;
	}
	e.isWrapped = o;
});
var kh = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.InstrumentationBase = void 0;
	var r = p$1(`path`), a = p$1(`util`), o = Eh(), c = ha(), u = Th(), d = bh(), f = Fh(), p = (S(), b$1(x)), m = ba(), h = p$1(`fs`), g = Ga();
	e.InstrumentationBase = class extends u.InstrumentationAbstract {
		_modules;
		_hooks = [];
		_requireInTheMiddleSingleton = d.RequireInTheMiddleSingleton.getInstance();
		_enabled = !1;
		constructor(e, r, a) {
			super(e, r, a);
			let o = this.init();
			o && !Array.isArray(o) && (o = [o]), this._modules = o || [], this._config.enabled && this.enable();
		}
		_wrap = (e, r, o) => {
			if ((0, g.isWrapped)(e[r]) && this._unwrap(e, r), a.types.isProxy(e)) {
				let a = (0, c.wrap)(Object.assign({}, e), r, o);
				return Object.defineProperty(e, r, { value: a }), a;
			}
			return (0, c.wrap)(e, r, o);
		};
		_unwrap = (e, r) => a.types.isProxy(e) ? Object.defineProperty(e, r, { value: e[r] }) : (0, c.unwrap)(e, r);
		_massWrap = (e, r, a) => {
			if (e) Array.isArray(e) || (e = [e]);
			else {
				p.diag.error(`must provide one or more modules to patch`);
				return;
			}
			r && Array.isArray(r) ? e.forEach((e) => {
				r.forEach((r) => {
					this._wrap(e, r, a);
				});
			}) : p.diag.error(`must provide one or more functions to wrap on modules`);
		};
		_massUnwrap = (e, r) => {
			if (e) Array.isArray(e) || (e = [e]);
			else {
				p.diag.error(`must provide one or more modules to patch`);
				return;
			}
			r && Array.isArray(r) ? e.forEach((e) => {
				r.forEach((r) => {
					this._unwrap(e, r);
				});
			}) : p.diag.error(`must provide one or more functions to wrap on modules`);
		};
		_warnOnPreloadedModules() {
			this._modules.forEach((e) => {
				let { name: r } = e;
				try {
					let e = p$1.resolve(r);
					p$1.cache[e] && this._diag.warn(`Module ${r} has been loaded before ${this.instrumentationName} so it might not work, please initialize it before requiring ${r}`);
				} catch {}
			});
		}
		_extractPackageVersion(e) {
			try {
				let a = (0, h.readFileSync)(r.join(e, `package.json`), { encoding: `utf8` }), o = JSON.parse(a).version;
				return typeof o == `string` ? o : void 0;
			} catch {
				p.diag.warn(`Failed extracting version`, e);
			}
		}
		_onRequire(e, a, o, c) {
			if (!c) return typeof e.patch == `function` && (e.moduleExports = a, this._enabled) ? (this._diag.debug(`Applying instrumentation patch for nodejs core module on require hook`, { module: e.name }), e.patch(a)) : a;
			let u = this._extractPackageVersion(c);
			if (e.moduleVersion = u, e.name === o) return _(e.supportedVersions, u, e.includePrerelease) && typeof e.patch == `function` && (e.moduleExports = a, this._enabled) ? (this._diag.debug(`Applying instrumentation patch for module on require hook`, {
				module: e.name,
				version: e.moduleVersion,
				baseDir: c
			}), e.patch(a, e.moduleVersion)) : a;
			let d = e.files ?? [], f = r.normalize(o);
			return d.filter((r) => r.name === f && _(r.supportedVersions, u, e.includePrerelease)).reduce((r, a) => (a.moduleExports = r, this._enabled ? (this._diag.debug(`Applying instrumentation patch for nodejs module file on require hook`, {
				module: e.name,
				version: e.moduleVersion,
				fileName: a.name,
				baseDir: c
			}), a.patch(r, e.moduleVersion)) : r), a);
		}
		enable() {
			if (!this._enabled) {
				if (this._enabled = !0, this._hooks.length > 0) {
					for (let e of this._modules) {
						typeof e.patch == `function` && e.moduleExports && (this._diag.debug(`Applying instrumentation patch for nodejs module on instrumentation enabled`, {
							module: e.name,
							version: e.moduleVersion
						}), e.patch(e.moduleExports, e.moduleVersion));
						for (let r of e.files) r.moduleExports && (this._diag.debug(`Applying instrumentation patch for nodejs module file on instrumentation enabled`, {
							module: e.name,
							version: e.moduleVersion,
							fileName: r.name
						}), r.patch(r.moduleExports, e.moduleVersion));
					}
					return;
				}
				this._warnOnPreloadedModules();
				for (let e of this._modules) {
					let a = (a, o, c) => {
						if (!c && r.isAbsolute(o)) {
							let e = r.parse(o);
							o = e.name, c = e.dir;
						}
						return this._onRequire(e, a, o, c);
					}, o = (r, a, o) => this._onRequire(e, r, a, o), c = r.isAbsolute(e.name) ? new m.Hook([e.name], { internals: !0 }, o) : this._requireInTheMiddleSingleton.register(e.name, o);
					this._hooks.push(c);
					let u = new f.Hook([e.name], { internals: !1 }, a);
					this._hooks.push(u);
				}
			}
		}
		disable() {
			if (this._enabled) {
				this._enabled = !1;
				for (let e of this._modules) {
					typeof e.unpatch == `function` && e.moduleExports && (this._diag.debug(`Removing instrumentation patch for nodejs module on instrumentation disabled`, {
						module: e.name,
						version: e.moduleVersion
					}), e.unpatch(e.moduleExports, e.moduleVersion));
					for (let r of e.files) r.moduleExports && (this._diag.debug(`Removing instrumentation patch for nodejs module file on instrumentation disabled`, {
						module: e.name,
						version: e.moduleVersion,
						fileName: r.name
					}), r.unpatch(r.moduleExports, e.moduleVersion));
				}
			}
		}
		isEnabled() {
			return this._enabled;
		}
	};
	function _(e, r, a) {
		return typeof r > `u` ? e.includes(`*`) : e.some((e) => (0, o.satisfies)(r, e, { includePrerelease: a }));
	}
});
var Yh = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.normalize = void 0;
	var r = p$1(`path`);
	Object.defineProperty(e, "normalize", {
		enumerable: !0,
		get: function() {
			return r.normalize;
		}
	});
});
var $h = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.normalize = e.InstrumentationBase = void 0;
	var r = kh();
	Object.defineProperty(e, "InstrumentationBase", {
		enumerable: !0,
		get: function() {
			return r.InstrumentationBase;
		}
	});
	var a = Yh();
	Object.defineProperty(e, "normalize", {
		enumerable: !0,
		get: function() {
			return a.normalize;
		}
	});
});
var qa = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.normalize = e.InstrumentationBase = void 0;
	var r = $h();
	Object.defineProperty(e, "InstrumentationBase", {
		enumerable: !0,
		get: function() {
			return r.InstrumentationBase;
		}
	}), Object.defineProperty(e, "normalize", {
		enumerable: !0,
		get: function() {
			return r.normalize;
		}
	});
});
var Wh = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.InstrumentationNodeModuleDefinition = void 0, e.InstrumentationNodeModuleDefinition = class {
		files;
		name;
		supportedVersions;
		patch;
		unpatch;
		constructor(e, r, a, o, c) {
			this.files = c || [], this.name = e, this.supportedVersions = r, this.patch = a, this.unpatch = o;
		}
	};
});
var zh = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.InstrumentationNodeModuleFile = void 0;
	var r = qa();
	e.InstrumentationNodeModuleFile = class {
		name;
		supportedVersions;
		patch;
		unpatch;
		constructor(e, a, o, c) {
			this.name = (0, r.normalize)(e), this.supportedVersions = a, this.patch = o, this.unpatch = c;
		}
	};
});
var Xh = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.semconvStabilityFromStr = e.SemconvStability = void 0;
	var r;
	(function(e) {
		e[e.STABLE = 1] = `STABLE`, e[e.OLD = 2] = `OLD`, e[e.DUPLICATE = 3] = `DUPLICATE`;
	})(r = e.SemconvStability ||= {});
	function a(e, a) {
		let o = r.OLD, c = a?.split(`,`).map((e) => e.trim()).filter((e) => e !== ``);
		for (let a of c ?? []) if (a.toLowerCase() === e + `/dup`) {
			o = r.DUPLICATE;
			break;
		} else a.toLowerCase() === e && (o = r.STABLE);
		return o;
	}
	e.semconvStabilityFromStr = a;
});
var Jh = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.semconvStabilityFromStr = e.SemconvStability = e.safeExecuteInTheMiddleAsync = e.safeExecuteInTheMiddle = e.isWrapped = e.InstrumentationNodeModuleFile = e.InstrumentationNodeModuleDefinition = e.InstrumentationBase = e.registerInstrumentations = void 0;
	var r = nh();
	Object.defineProperty(e, "registerInstrumentations", {
		enumerable: !0,
		get: function() {
			return r.registerInstrumentations;
		}
	});
	var a = qa();
	Object.defineProperty(e, "InstrumentationBase", {
		enumerable: !0,
		get: function() {
			return a.InstrumentationBase;
		}
	});
	var o = Wh();
	Object.defineProperty(e, "InstrumentationNodeModuleDefinition", {
		enumerable: !0,
		get: function() {
			return o.InstrumentationNodeModuleDefinition;
		}
	});
	var c = zh();
	Object.defineProperty(e, "InstrumentationNodeModuleFile", {
		enumerable: !0,
		get: function() {
			return c.InstrumentationNodeModuleFile;
		}
	});
	var u = Ga();
	Object.defineProperty(e, "isWrapped", {
		enumerable: !0,
		get: function() {
			return u.isWrapped;
		}
	}), Object.defineProperty(e, "safeExecuteInTheMiddle", {
		enumerable: !0,
		get: function() {
			return u.safeExecuteInTheMiddle;
		}
	}), Object.defineProperty(e, "safeExecuteInTheMiddleAsync", {
		enumerable: !0,
		get: function() {
			return u.safeExecuteInTheMiddleAsync;
		}
	});
	var d = Xh();
	Object.defineProperty(e, "SemconvStability", {
		enumerable: !0,
		get: function() {
			return d.SemconvStability;
		}
	}), Object.defineProperty(e, "semconvStabilityFromStr", {
		enumerable: !0,
		get: function() {
			return d.semconvStabilityFromStr;
		}
	});
});
var Zh = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.LogRecordImpl = void 0;
	var r = (S(), b$1(x)), a = N();
	e.LogRecordImpl = class {
		hrTime;
		hrTimeObserved;
		spanContext;
		resource;
		instrumentationScope;
		attributes = {};
		_severityText;
		_severityNumber;
		_body;
		_eventName;
		totalAttributesCount = 0;
		_isReadonly = !1;
		_logRecordLimits;
		set severityText(e) {
			this._isLogRecordReadonly() || (this._severityText = e);
		}
		get severityText() {
			return this._severityText;
		}
		set severityNumber(e) {
			this._isLogRecordReadonly() || (this._severityNumber = e);
		}
		get severityNumber() {
			return this._severityNumber;
		}
		set body(e) {
			this._isLogRecordReadonly() || (this._body = e);
		}
		get body() {
			return this._body;
		}
		get eventName() {
			return this._eventName;
		}
		set eventName(e) {
			this._isLogRecordReadonly() || (this._eventName = e);
		}
		get droppedAttributesCount() {
			return this.totalAttributesCount - Object.keys(this.attributes).length;
		}
		constructor(e, o, c) {
			let { timestamp: u, observedTimestamp: d, eventName: f, severityNumber: p, severityText: m, body: h, attributes: g = {}, context: _ } = c, v = Date.now();
			if (this.hrTime = (0, a.timeInputToHrTime)(u ?? v), this.hrTimeObserved = (0, a.timeInputToHrTime)(d ?? v), _) {
				let e = r.trace.getSpanContext(_);
				e && r.isSpanContextValid(e) && (this.spanContext = e);
			}
			this.severityNumber = p, this.severityText = m, this.body = h, this.resource = e.resource, this.instrumentationScope = o, this._logRecordLimits = e.logRecordLimits, this._eventName = f, this.setAttributes(g);
		}
		setAttribute(e, o) {
			return this._isLogRecordReadonly() || o === null ? this : e.length === 0 ? (r.diag.warn(`Invalid attribute key: ${e}`), this) : !(0, a.isAttributeValue)(o) && !(typeof o == `object` && !Array.isArray(o) && Object.keys(o).length > 0) ? (r.diag.warn(`Invalid attribute value set for key: ${e}`), this) : (this.totalAttributesCount += 1, Object.keys(this.attributes).length >= this._logRecordLimits.attributeCountLimit && !Object.prototype.hasOwnProperty.call(this.attributes, e) ? (this.droppedAttributesCount === 1 && r.diag.warn(`Dropping extra attributes.`), this) : ((0, a.isAttributeValue)(o) ? this.attributes[e] = this._truncateToSize(o) : this.attributes[e] = o, this));
		}
		setAttributes(e) {
			for (let [r, a] of Object.entries(e)) this.setAttribute(r, a);
			return this;
		}
		setBody(e) {
			return this.body = e, this;
		}
		setEventName(e) {
			return this.eventName = e, this;
		}
		setSeverityNumber(e) {
			return this.severityNumber = e, this;
		}
		setSeverityText(e) {
			return this.severityText = e, this;
		}
		_makeReadonly() {
			this._isReadonly = !0;
		}
		_truncateToSize(e) {
			let a = this._logRecordLimits.attributeValueLengthLimit;
			return a <= 0 ? (r.diag.warn(`Attribute value limit must be positive, got ${a}`), e) : typeof e == `string` ? this._truncateToLimitUtil(e, a) : Array.isArray(e) ? e.map((e) => typeof e == `string` ? this._truncateToLimitUtil(e, a) : e) : e;
		}
		_truncateToLimitUtil(e, r) {
			return e.length <= r ? e : e.substring(0, r);
		}
		_isLogRecordReadonly() {
			return this._isReadonly && r.diag.warn(`Can not execute the operation on emitted log record`), this._isReadonly;
		}
	};
});
var tm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.Logger = void 0;
	var r = (Ye(), b$1(Te)), a = (S(), b$1(x)), o = Zh();
	e.Logger = class {
		instrumentationScope;
		_sharedState;
		_loggerConfig;
		constructor(e, r) {
			this.instrumentationScope = e, this._sharedState = r, this._loggerConfig = this._sharedState.getLoggerConfig(this.instrumentationScope);
		}
		emit(e) {
			let c = this._loggerConfig, u = e.context || a.context.active(), d = e.severityNumber ?? r.SeverityNumber.UNSPECIFIED;
			if (d !== r.SeverityNumber.UNSPECIFIED && d < c.minimumSeverity) return;
			if (c.traceBased) {
				let e = a.trace.getSpanContext(u);
				if (e && (0, a.isSpanContextValid)(e) && (e.traceFlags & a.TraceFlags.SAMPLED) !== a.TraceFlags.SAMPLED) return;
			}
			let f = new o.LogRecordImpl(this._sharedState, this.instrumentationScope, {
				context: u,
				...e
			});
			this._sharedState.activeProcessor.onEmit(f, u), f._makeReadonly();
		}
	};
});
var rm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.reconfigureLimits = e.loadDefaultConfig = void 0;
	var r = N();
	function a() {
		return {
			forceFlushTimeoutMillis: 3e4,
			logRecordLimits: {
				attributeValueLengthLimit: (0, r.getNumberFromEnv)(`OTEL_LOGRECORD_ATTRIBUTE_VALUE_LENGTH_LIMIT`) ?? 1 / 0,
				attributeCountLimit: (0, r.getNumberFromEnv)(`OTEL_LOGRECORD_ATTRIBUTE_COUNT_LIMIT`) ?? 128
			},
			includeTraceContext: !0
		};
	}
	e.loadDefaultConfig = a;
	function o(e) {
		return {
			attributeCountLimit: e.attributeCountLimit ?? (0, r.getNumberFromEnv)(`OTEL_LOGRECORD_ATTRIBUTE_COUNT_LIMIT`) ?? (0, r.getNumberFromEnv)(`OTEL_ATTRIBUTE_COUNT_LIMIT`) ?? 128,
			attributeValueLengthLimit: e.attributeValueLengthLimit ?? (0, r.getNumberFromEnv)(`OTEL_LOGRECORD_ATTRIBUTE_VALUE_LENGTH_LIMIT`) ?? (0, r.getNumberFromEnv)(`OTEL_ATTRIBUTE_VALUE_LENGTH_LIMIT`) ?? 1 / 0
		};
	}
	e.reconfigureLimits = o;
});
var nm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.NoopLogRecordProcessor = void 0, e.NoopLogRecordProcessor = class {
		forceFlush() {
			return Promise.resolve();
		}
		onEmit(e, r) {}
		shutdown() {
			return Promise.resolve();
		}
	};
});
var om = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.MultiLogRecordProcessor = void 0;
	var r = N();
	e.MultiLogRecordProcessor = class {
		processors;
		forceFlushTimeoutMillis;
		constructor(e, r) {
			this.processors = e, this.forceFlushTimeoutMillis = r;
		}
		async forceFlush() {
			let e = this.forceFlushTimeoutMillis;
			await Promise.all(this.processors.map((a) => (0, r.callWithTimeout)(a.forceFlush(), e)));
		}
		onEmit(e, r) {
			this.processors.forEach((a) => a.onEmit(e, r));
		}
		async shutdown() {
			await Promise.all(this.processors.map((e) => e.shutdown()));
		}
	};
});
var sm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.getInstrumentationScopeKey = void 0;
	function r(e) {
		return `${e.name}@${e.version || ``}:${e.schemaUrl || ``}`;
	}
	e.getInstrumentationScopeKey = r;
});
var im = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.LoggerProviderSharedState = void 0;
	var r = (Ye(), b$1(Te)), a = nm(), o = om(), c = sm(), u = {
		disabled: !1,
		minimumSeverity: r.SeverityNumber.UNSPECIFIED,
		traceBased: !1
	}, d = () => ({ ...u });
	e.LoggerProviderSharedState = class {
		loggers = /* @__PURE__ */ new Map();
		activeProcessor;
		registeredLogRecordProcessors = [];
		resource;
		forceFlushTimeoutMillis;
		logRecordLimits;
		processors;
		_loggerConfigurator;
		_loggerConfigs = /* @__PURE__ */ new Map();
		constructor(e, r, c, u, f) {
			this.resource = e, this.forceFlushTimeoutMillis = r, this.logRecordLimits = c, this.processors = u, u.length > 0 ? (this.registeredLogRecordProcessors = u, this.activeProcessor = new o.MultiLogRecordProcessor(this.registeredLogRecordProcessors, this.forceFlushTimeoutMillis)) : this.activeProcessor = new a.NoopLogRecordProcessor(), this._loggerConfigurator = f ?? d;
		}
		getLoggerConfig(e) {
			let r = (0, c.getInstrumentationScopeKey)(e), a = this._loggerConfigs.get(r);
			return a || (a = this._loggerConfigurator(e), this._loggerConfigs.set(r, a), a);
		}
	};
});
var um = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.LoggerProvider = e.DEFAULT_LOGGER_NAME = void 0;
	var r = (S(), b$1(x)), a = (Ye(), b$1(Te)), o = Ur(), c = N(), u = tm(), d = rm(), f = im();
	e.DEFAULT_LOGGER_NAME = `unknown`, e.LoggerProvider = class {
		_shutdownOnce;
		_sharedState;
		constructor(e = {}) {
			let r = (0, c.merge)({}, (0, d.loadDefaultConfig)(), e), a = e.resource ?? (0, o.defaultResource)();
			this._sharedState = new f.LoggerProviderSharedState(a, r.forceFlushTimeoutMillis, (0, d.reconfigureLimits)(r.logRecordLimits), e?.processors ?? [], e?.loggerConfigurator), this._shutdownOnce = new c.BindOnceFuture(this._shutdown, this);
		}
		getLogger(o, c, d) {
			if (this._shutdownOnce.isCalled) return r.diag.warn(`A shutdown LoggerProvider cannot provide a Logger`), a.NOOP_LOGGER;
			o || r.diag.warn(`Logger requested without instrumentation scope name.`);
			let f = o || e.DEFAULT_LOGGER_NAME, p = `${f}@${c || ``}:${d?.schemaUrl || ``}`;
			return this._sharedState.loggers.has(p) || this._sharedState.loggers.set(p, new u.Logger({
				name: f,
				version: c,
				schemaUrl: d?.schemaUrl
			}, this._sharedState)), this._sharedState.loggers.get(p);
		}
		forceFlush() {
			return this._shutdownOnce.isCalled ? (r.diag.warn(`invalid attempt to force flush after LoggerProvider shutdown`), this._shutdownOnce.promise) : this._sharedState.activeProcessor.forceFlush();
		}
		shutdown() {
			return this._shutdownOnce.isCalled ? (r.diag.warn(`shutdown may only be called once per LoggerProvider`), this._shutdownOnce.promise) : this._shutdownOnce.call();
		}
		_shutdown() {
			return this._sharedState.activeProcessor.shutdown();
		}
	};
});
var lm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ConsoleLogRecordExporter = void 0;
	var r = N();
	e.ConsoleLogRecordExporter = class {
		export(e, r) {
			this._sendLogRecords(e, r);
		}
		shutdown() {
			return Promise.resolve();
		}
		_exportInfo(e) {
			return {
				resource: { attributes: e.resource.attributes },
				instrumentationScope: e.instrumentationScope,
				timestamp: (0, r.hrTimeToMicroseconds)(e.hrTime),
				traceId: e.spanContext?.traceId,
				spanId: e.spanContext?.spanId,
				traceFlags: e.spanContext?.traceFlags,
				severityText: e.severityText,
				severityNumber: e.severityNumber,
				body: e.body,
				attributes: e.attributes
			};
		}
		_sendLogRecords(e, a) {
			for (let r of e) console.dir(this._exportInfo(r), { depth: 3 });
			a?.({ code: r.ExportResultCode.SUCCESS });
		}
	};
});
var Em = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.SimpleLogRecordProcessor = void 0;
	var r = N();
	e.SimpleLogRecordProcessor = class {
		_exporter;
		_shutdownOnce;
		_unresolvedExports;
		constructor(e) {
			this._exporter = e, this._shutdownOnce = new r.BindOnceFuture(this._shutdown, this), this._unresolvedExports = /* @__PURE__ */ new Set();
		}
		onEmit(e) {
			if (this._shutdownOnce.isCalled) return;
			let a = () => r.internal._export(this._exporter, [e]).then((e) => {
				e.code !== r.ExportResultCode.SUCCESS && (0, r.globalErrorHandler)(e.error ?? Error(`SimpleLogRecordProcessor: log record export failed (status ${e})`));
			}).catch(r.globalErrorHandler);
			if (e.resource.asyncAttributesPending) {
				let o = e.resource.waitForAsyncAttributes?.().then(() => (this._unresolvedExports.delete(o), a()), r.globalErrorHandler);
				o != null && this._unresolvedExports.add(o);
			} else a();
		}
		async forceFlush() {
			await Promise.all(Array.from(this._unresolvedExports));
		}
		shutdown() {
			return this._shutdownOnce.call();
		}
		_shutdown() {
			return this._exporter.shutdown();
		}
	};
});
var pm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.InMemoryLogRecordExporter = void 0;
	var r = N();
	e.InMemoryLogRecordExporter = class {
		_finishedLogRecords = [];
		_stopped = !1;
		export(e, a) {
			if (this._stopped) return a({
				code: r.ExportResultCode.FAILED,
				error: Error(`Exporter has been stopped`)
			});
			this._finishedLogRecords.push(...e), a({ code: r.ExportResultCode.SUCCESS });
		}
		shutdown() {
			return this._stopped = !0, this.reset(), Promise.resolve();
		}
		getFinishedLogRecords() {
			return this._finishedLogRecords;
		}
		reset() {
			this._finishedLogRecords = [];
		}
	};
});
var dm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.BatchLogRecordProcessorBase = void 0;
	var r = (S(), b$1(x)), a = N();
	e.BatchLogRecordProcessorBase = class {
		_maxExportBatchSize;
		_maxQueueSize;
		_scheduledDelayMillis;
		_exportTimeoutMillis;
		_exporter;
		_isExporting = !1;
		_finishedLogRecords = [];
		_timer;
		_shutdownOnce;
		constructor(e, o) {
			this._exporter = e, this._maxExportBatchSize = o?.maxExportBatchSize ?? (0, a.getNumberFromEnv)(`OTEL_BLRP_MAX_EXPORT_BATCH_SIZE`) ?? 512, this._maxQueueSize = o?.maxQueueSize ?? (0, a.getNumberFromEnv)(`OTEL_BLRP_MAX_QUEUE_SIZE`) ?? 2048, this._scheduledDelayMillis = o?.scheduledDelayMillis ?? (0, a.getNumberFromEnv)(`OTEL_BLRP_SCHEDULE_DELAY`) ?? 5e3, this._exportTimeoutMillis = o?.exportTimeoutMillis ?? (0, a.getNumberFromEnv)(`OTEL_BLRP_EXPORT_TIMEOUT`) ?? 3e4, this._shutdownOnce = new a.BindOnceFuture(this._shutdown, this), this._maxExportBatchSize > this._maxQueueSize && (r.diag.warn(`BatchLogRecordProcessor: maxExportBatchSize must be smaller or equal to maxQueueSize, setting maxExportBatchSize to match maxQueueSize`), this._maxExportBatchSize = this._maxQueueSize);
		}
		onEmit(e) {
			this._shutdownOnce.isCalled || this._addToBuffer(e);
		}
		forceFlush() {
			return this._shutdownOnce.isCalled ? this._shutdownOnce.promise : this._flushAll();
		}
		shutdown() {
			return this._shutdownOnce.call();
		}
		async _shutdown() {
			this.onShutdown(), await this._flushAll(), await this._exporter.shutdown();
		}
		_addToBuffer(e) {
			this._finishedLogRecords.length >= this._maxQueueSize || (this._finishedLogRecords.push(e), this._maybeStartTimer());
		}
		_flushAll() {
			return new Promise((e, r) => {
				let a = [], o = Math.ceil(this._finishedLogRecords.length / this._maxExportBatchSize);
				for (let e = 0; e < o; e++) a.push(this._flushOneBatch());
				Promise.all(a).then(() => {
					e();
				}).catch(r);
			});
		}
		_flushOneBatch() {
			return this._clearTimer(), this._finishedLogRecords.length === 0 ? Promise.resolve() : (0, a.callWithTimeout)(this._export(this._finishedLogRecords.splice(0, this._maxExportBatchSize)), this._exportTimeoutMillis);
		}
		_maybeStartTimer() {
			if (this._isExporting) return;
			let e = () => {
				this._isExporting = !0, this._flushOneBatch().then(() => {
					this._isExporting = !1, this._finishedLogRecords.length > 0 && (this._clearTimer(), this._maybeStartTimer());
				}).catch((e) => {
					this._isExporting = !1, (0, a.globalErrorHandler)(e);
				});
			};
			if (this._finishedLogRecords.length >= this._maxExportBatchSize) return e();
			this._timer === void 0 && (this._timer = setTimeout(() => e(), this._scheduledDelayMillis), typeof this._timer != `number` && this._timer.unref());
		}
		_clearTimer() {
			this._timer !== void 0 && (clearTimeout(this._timer), this._timer = void 0);
		}
		_export(e) {
			let r = () => a.internal._export(this._exporter, e).then((e) => {
				e.code !== a.ExportResultCode.SUCCESS && (0, a.globalErrorHandler)(e.error ?? Error(`BatchLogRecordProcessor: log record export failed (status ${e})`));
			}).catch(a.globalErrorHandler), o = e.map((e) => e.resource).filter((e) => e.asyncAttributesPending);
			return o.length === 0 ? r() : Promise.all(o.map((e) => e.waitForAsyncAttributes?.())).then(r, a.globalErrorHandler);
		}
	};
});
var Sm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.BatchLogRecordProcessor = void 0;
	var r = dm();
	e.BatchLogRecordProcessor = class extends r.BatchLogRecordProcessorBase {
		onShutdown() {}
	};
});
var Am = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.BatchLogRecordProcessor = void 0;
	var r = Sm();
	Object.defineProperty(e, "BatchLogRecordProcessor", {
		enumerable: !0,
		get: function() {
			return r.BatchLogRecordProcessor;
		}
	});
});
var fm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.BatchLogRecordProcessor = void 0;
	var r = Am();
	Object.defineProperty(e, "BatchLogRecordProcessor", {
		enumerable: !0,
		get: function() {
			return r.BatchLogRecordProcessor;
		}
	});
});
var hm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.createLoggerConfigurator = void 0;
	var r = {
		disabled: !1,
		minimumSeverity: (Ye(), b$1(Te)).SeverityNumber.UNSPECIFIED,
		traceBased: !1
	};
	function a(e) {
		return (a) => {
			let c = a.name;
			for (let { pattern: a, config: u } of e) if (o(c, a)) return {
				disabled: u.disabled ?? r.disabled,
				minimumSeverity: u.minimumSeverity ?? r.minimumSeverity,
				traceBased: u.traceBased ?? r.traceBased
			};
			return { ...r };
		};
	}
	e.createLoggerConfigurator = a;
	function o(e, r) {
		if (r === e) return !0;
		if (r.includes(`*`)) {
			let a = r.split(`*`).map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, `\\$&`)).join(`.*`);
			return RegExp(`^${a}$`).test(e);
		}
		return !1;
	}
});
var mm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.createLoggerConfigurator = e.BatchLogRecordProcessor = e.InMemoryLogRecordExporter = e.SimpleLogRecordProcessor = e.ConsoleLogRecordExporter = e.LoggerProvider = void 0;
	var r = um();
	Object.defineProperty(e, "LoggerProvider", {
		enumerable: !0,
		get: function() {
			return r.LoggerProvider;
		}
	});
	var a = lm();
	Object.defineProperty(e, "ConsoleLogRecordExporter", {
		enumerable: !0,
		get: function() {
			return a.ConsoleLogRecordExporter;
		}
	});
	var o = Em();
	Object.defineProperty(e, "SimpleLogRecordProcessor", {
		enumerable: !0,
		get: function() {
			return o.SimpleLogRecordProcessor;
		}
	});
	var c = pm();
	Object.defineProperty(e, "InMemoryLogRecordExporter", {
		enumerable: !0,
		get: function() {
			return c.InMemoryLogRecordExporter;
		}
	});
	var u = fm();
	Object.defineProperty(e, "BatchLogRecordProcessor", {
		enumerable: !0,
		get: function() {
			return u.BatchLogRecordProcessor;
		}
	});
	var d = hm();
	Object.defineProperty(e, "createLoggerConfigurator", {
		enumerable: !0,
		get: function() {
			return d.createLoggerConfigurator;
		}
	});
});
var es = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.AggregationTemporality = void 0;
	var r;
	(function(e) {
		e[e.DELTA = 0] = `DELTA`, e[e.CUMULATIVE = 1] = `CUMULATIVE`;
	})(e.AggregationTemporality ||= {});
});
var Xe = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.DataPointType = e.InstrumentType = void 0;
	var r;
	(function(e) {
		e.COUNTER = `COUNTER`, e.GAUGE = `GAUGE`, e.HISTOGRAM = `HISTOGRAM`, e.UP_DOWN_COUNTER = `UP_DOWN_COUNTER`, e.OBSERVABLE_COUNTER = `OBSERVABLE_COUNTER`, e.OBSERVABLE_GAUGE = `OBSERVABLE_GAUGE`, e.OBSERVABLE_UP_DOWN_COUNTER = `OBSERVABLE_UP_DOWN_COUNTER`;
	})(e.InstrumentType ||= {});
	var a;
	(function(e) {
		e[e.HISTOGRAM = 0] = `HISTOGRAM`, e[e.EXPONENTIAL_HISTOGRAM = 1] = `EXPONENTIAL_HISTOGRAM`, e[e.GAUGE = 2] = `GAUGE`, e[e.SUM = 3] = `SUM`;
	})(e.DataPointType ||= {});
});
var De = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.equalsCaseInsensitive = e.binarySearchUB = e.setEquals = e.isPromiseAllSettledRejectionResult = e.PromiseAllSettled = e.callWithTimeout = e.TimeoutError = e.instrumentationScopeId = e.hashAttributes = void 0;
	function r(e) {
		let r = Object.keys(e);
		return r.length === 0 ? `` : (r = r.sort(), JSON.stringify(r.map((r) => [r, e[r]])));
	}
	e.hashAttributes = r;
	function a(e) {
		return `${e.name}:${e.version ?? ``}:${e.schemaUrl ?? ``}`;
	}
	e.instrumentationScopeId = a;
	var o = class e extends Error {
		constructor(r) {
			super(r), Object.setPrototypeOf(this, e.prototype);
		}
	};
	e.TimeoutError = o;
	function c(e, r) {
		let a, c = new Promise(function(e, c) {
			a = setTimeout(function() {
				c(new o(`Operation timed out.`));
			}, r);
		});
		return Promise.race([e, c]).then((e) => (clearTimeout(a), e), (e) => {
			throw clearTimeout(a), e;
		});
	}
	e.callWithTimeout = c;
	async function u(e) {
		return Promise.all(e.map(async (e) => {
			try {
				return {
					status: `fulfilled`,
					value: await e
				};
			} catch (e) {
				return {
					status: `rejected`,
					reason: e
				};
			}
		}));
	}
	e.PromiseAllSettled = u;
	function d(e) {
		return e.status === `rejected`;
	}
	e.isPromiseAllSettledRejectionResult = d;
	function f(e, r) {
		if (e.size !== r.size) return !1;
		for (let a of e) if (!r.has(a)) return !1;
		return !0;
	}
	e.setEquals = f;
	function p(e, r) {
		let a = 0, o = e.length - 1, c = e.length;
		for (; o >= a;) {
			let u = a + Math.trunc((o - a) / 2);
			e[u] < r ? a = u + 1 : (c = u, o = u - 1);
		}
		return c;
	}
	e.binarySearchUB = p;
	function m(e, r) {
		return e.toLowerCase() === r.toLowerCase();
	}
	e.equalsCaseInsensitive = m;
});
var Qt = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.AggregatorKind = void 0;
	var r;
	(function(e) {
		e[e.DROP = 0] = `DROP`, e[e.SUM = 1] = `SUM`, e[e.LAST_VALUE = 2] = `LAST_VALUE`, e[e.HISTOGRAM = 3] = `HISTOGRAM`, e[e.EXPONENTIAL_HISTOGRAM = 4] = `EXPONENTIAL_HISTOGRAM`;
	})(e.AggregatorKind ||= {});
});
var gm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.DropAggregator = void 0;
	var r = Qt();
	e.DropAggregator = class {
		kind = r.AggregatorKind.DROP;
		createAccumulation() {}
		merge(e, r) {}
		diff(e, r) {}
		toMetricData(e, r, a, o) {}
	};
});
var Rm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.HistogramAggregator = e.HistogramAccumulation = void 0;
	var r = Qt(), a = Xe(), o = De();
	function c(e) {
		let r = e.map(() => 0);
		return r.push(0), {
			buckets: {
				boundaries: e,
				counts: r
			},
			sum: 0,
			count: 0,
			hasMinMax: !1,
			min: 1 / 0,
			max: -1 / 0
		};
	}
	var u = class {
		startTime;
		_boundaries;
		_recordMinMax;
		_current;
		constructor(e, r, a = !0, o = c(r)) {
			this.startTime = e, this._boundaries = r, this._recordMinMax = a, this._current = o;
		}
		record(e) {
			if (Number.isNaN(e)) return;
			this._current.count += 1, this._current.sum += e, this._recordMinMax && (this._current.min = Math.min(e, this._current.min), this._current.max = Math.max(e, this._current.max), this._current.hasMinMax = !0);
			let r = (0, o.binarySearchUB)(this._boundaries, e);
			this._current.buckets.counts[r] += 1;
		}
		setStartTime(e) {
			this.startTime = e;
		}
		toPointValue() {
			return this._current;
		}
	};
	e.HistogramAccumulation = u, e.HistogramAggregator = class {
		kind = r.AggregatorKind.HISTOGRAM;
		_boundaries;
		_recordMinMax;
		constructor(e, r) {
			this._boundaries = e, this._recordMinMax = r;
		}
		createAccumulation(e) {
			return new u(e, this._boundaries, this._recordMinMax);
		}
		merge(e, r) {
			let a = e.toPointValue(), o = r.toPointValue(), c = a.buckets.counts, d = o.buckets.counts, f = Array(c.length);
			for (let e = 0; e < c.length; e++) f[e] = c[e] + d[e];
			let p = 1 / 0, m = -1 / 0;
			return this._recordMinMax && (a.hasMinMax && o.hasMinMax ? (p = Math.min(a.min, o.min), m = Math.max(a.max, o.max)) : a.hasMinMax ? (p = a.min, m = a.max) : o.hasMinMax && (p = o.min, m = o.max)), new u(e.startTime, a.buckets.boundaries, this._recordMinMax, {
				buckets: {
					boundaries: a.buckets.boundaries,
					counts: f
				},
				count: a.count + o.count,
				sum: a.sum + o.sum,
				hasMinMax: this._recordMinMax && (a.hasMinMax || o.hasMinMax),
				min: p,
				max: m
			});
		}
		diff(e, r) {
			let a = e.toPointValue(), o = r.toPointValue(), c = a.buckets.counts, d = o.buckets.counts, f = Array(c.length);
			for (let e = 0; e < c.length; e++) f[e] = d[e] - c[e];
			return new u(r.startTime, a.buckets.boundaries, this._recordMinMax, {
				buckets: {
					boundaries: a.buckets.boundaries,
					counts: f
				},
				count: o.count - a.count,
				sum: o.sum - a.sum,
				hasMinMax: !1,
				min: 1 / 0,
				max: -1 / 0
			});
		}
		toMetricData(e, r, o, c) {
			return {
				descriptor: e,
				aggregationTemporality: r,
				dataPointType: a.DataPointType.HISTOGRAM,
				dataPoints: o.map(([r, o]) => {
					let u = o.toPointValue(), d = e.type === a.InstrumentType.GAUGE || e.type === a.InstrumentType.UP_DOWN_COUNTER || e.type === a.InstrumentType.OBSERVABLE_GAUGE || e.type === a.InstrumentType.OBSERVABLE_UP_DOWN_COUNTER;
					return {
						attributes: r,
						startTime: o.startTime,
						endTime: c,
						value: {
							min: u.hasMinMax ? u.min : void 0,
							max: u.hasMinMax ? u.max : void 0,
							sum: d ? void 0 : u.sum,
							buckets: u.buckets,
							count: u.count
						}
					};
				})
			};
		}
	};
});
var Om = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.Buckets = void 0, e.Buckets = class e {
		backing;
		indexBase;
		indexStart;
		indexEnd;
		constructor(e = new r(), a = 0, o = 0, c = 0) {
			this.backing = e, this.indexBase = a, this.indexStart = o, this.indexEnd = c;
		}
		get offset() {
			return this.indexStart;
		}
		get length() {
			return this.backing.length === 0 || this.indexEnd === this.indexStart && this.at(0) === 0 ? 0 : this.indexEnd - this.indexStart + 1;
		}
		counts() {
			return Array.from({ length: this.length }, (e, r) => this.at(r));
		}
		at(e) {
			let r = this.indexBase - this.indexStart;
			return e < r && (e += this.backing.length), e -= r, this.backing.countAt(e);
		}
		incrementBucket(e, r) {
			this.backing.increment(e, r);
		}
		decrementBucket(e, r) {
			this.backing.decrement(e, r);
		}
		trim() {
			for (let e = 0; e < this.length; e++) if (this.at(e) !== 0) {
				this.indexStart += e;
				break;
			} else if (e === this.length - 1) {
				this.indexStart = this.indexEnd = this.indexBase = 0;
				return;
			}
			for (let e = this.length - 1; e >= 0; e--) if (this.at(e) !== 0) {
				this.indexEnd -= this.length - e - 1;
				break;
			}
			this._rotate();
		}
		downscale(e) {
			this._rotate();
			let r = 1 + this.indexEnd - this.indexStart, a = 1 << e, o = 0, c = 0;
			for (let e = this.indexStart; e <= this.indexEnd;) {
				let u = e % a;
				u < 0 && (u += a);
				for (let d = u; d < a && o < r; d++) this._relocateBucket(c, o), o++, e++;
				c++;
			}
			this.indexStart >>= e, this.indexEnd >>= e, this.indexBase = this.indexStart;
		}
		clone() {
			return new e(this.backing.clone(), this.indexBase, this.indexStart, this.indexEnd);
		}
		_rotate() {
			let e = this.indexBase - this.indexStart;
			e !== 0 && (e > 0 ? (this.backing.reverse(0, this.backing.length), this.backing.reverse(0, e), this.backing.reverse(e, this.backing.length)) : (this.backing.reverse(0, this.backing.length), this.backing.reverse(0, this.backing.length + e)), this.indexBase = this.indexStart);
		}
		_relocateBucket(e, r) {
			e !== r && this.incrementBucket(e, this.backing.emptyBucket(r));
		}
	};
	var r = class e {
		_counts;
		constructor(e = [0]) {
			this._counts = e;
		}
		get length() {
			return this._counts.length;
		}
		countAt(e) {
			return this._counts[e];
		}
		growTo(e, r, a) {
			let o = Array(e).fill(0);
			o.splice(a, this._counts.length - r, ...this._counts.slice(r)), o.splice(0, r, ...this._counts.slice(0, r)), this._counts = o;
		}
		reverse(e, r) {
			let a = Math.floor((e + r) / 2) - e;
			for (let o = 0; o < a; o++) {
				let a = this._counts[e + o];
				this._counts[e + o] = this._counts[r - o - 1], this._counts[r - o - 1] = a;
			}
		}
		emptyBucket(e) {
			let r = this._counts[e];
			return this._counts[e] = 0, r;
		}
		increment(e, r) {
			this._counts[e] += r;
		}
		decrement(e, r) {
			this._counts[e] >= r ? this._counts[e] -= r : this._counts[e] = 0;
		}
		clone() {
			return new e([...this._counts]);
		}
	};
});
var cc = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.getSignificand = e.getNormalBase2 = e.MIN_VALUE = e.MAX_NORMAL_EXPONENT = e.MIN_NORMAL_EXPONENT = e.SIGNIFICAND_WIDTH = void 0, e.SIGNIFICAND_WIDTH = 52;
	var r = 2146435072, a = 1048575, o = 1023;
	e.MIN_NORMAL_EXPONENT = -o + 1, e.MAX_NORMAL_EXPONENT = o, e.MIN_VALUE = 2 ** -1022;
	function c(e) {
		let a = /* @__PURE__ */ new DataView(/* @__PURE__ */ new ArrayBuffer(8));
		return a.setFloat64(0, e), ((a.getUint32(0) & r) >> 20) - o;
	}
	e.getNormalBase2 = c;
	function u(e) {
		let r = /* @__PURE__ */ new DataView(/* @__PURE__ */ new ArrayBuffer(8));
		r.setFloat64(0, e);
		let o = r.getUint32(0), c = r.getUint32(4);
		return (o & a) * 2 ** 32 + c;
	}
	e.getSignificand = u;
});
var os = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.nextGreaterSquare = e.ldexp = void 0;
	function r(e, r) {
		return e === 0 || e === 1 / 0 || e === -1 / 0 || Number.isNaN(e) ? e : e * 2 ** r;
	}
	e.ldexp = r;
	function a(e) {
		return e--, e |= e >> 1, e |= e >> 2, e |= e >> 4, e |= e >> 8, e |= e >> 16, e++, e;
	}
	e.nextGreaterSquare = a;
});
var is = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.MappingError = void 0, e.MappingError = class extends Error {};
});
var Mm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ExponentMapping = void 0;
	var r = cc(), a = os(), o = is();
	e.ExponentMapping = class {
		_shift;
		constructor(e) {
			this._shift = -e;
		}
		mapToIndex(e) {
			return e < r.MIN_VALUE ? this._minNormalLowerBoundaryIndex() : r.getNormalBase2(e) + this._rightShift(r.getSignificand(e) - 1, r.SIGNIFICAND_WIDTH) >> this._shift;
		}
		lowerBoundary(e) {
			let r = this._minNormalLowerBoundaryIndex();
			if (e < r) throw new o.MappingError(`underflow: ${e} is < minimum lower boundary: ${r}`);
			let c = this._maxNormalLowerBoundaryIndex();
			if (e > c) throw new o.MappingError(`overflow: ${e} is > maximum lower boundary: ${c}`);
			return a.ldexp(1, e << this._shift);
		}
		get scale() {
			return this._shift === 0 ? 0 : -this._shift;
		}
		_minNormalLowerBoundaryIndex() {
			let e = r.MIN_NORMAL_EXPONENT >> this._shift;
			return this._shift < 2 && e--, e;
		}
		_maxNormalLowerBoundaryIndex() {
			return r.MAX_NORMAL_EXPONENT >> this._shift;
		}
		_rightShift(e, r) {
			return Math.floor(e * 2 ** -r);
		}
	};
});
var Lm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.LogarithmMapping = void 0;
	var r = cc(), a = os(), o = is();
	e.LogarithmMapping = class {
		_scale;
		_scaleFactor;
		_inverseFactor;
		constructor(e) {
			this._scale = e, this._scaleFactor = a.ldexp(Math.LOG2E, e), this._inverseFactor = a.ldexp(Math.LN2, -e);
		}
		mapToIndex(e) {
			if (e <= r.MIN_VALUE) return this._minNormalLowerBoundaryIndex() - 1;
			if (r.getSignificand(e) === 0) return (r.getNormalBase2(e) << this._scale) - 1;
			let a = Math.floor(Math.log(e) * this._scaleFactor), o = this._maxNormalLowerBoundaryIndex();
			return a >= o ? o : a;
		}
		lowerBoundary(e) {
			let a = this._maxNormalLowerBoundaryIndex();
			if (e >= a) {
				if (e === a) return 2 * Math.exp((e - (1 << this._scale)) / this._scaleFactor);
				throw new o.MappingError(`overflow: ${e} is > maximum lower boundary: ${a}`);
			}
			let c = this._minNormalLowerBoundaryIndex();
			if (e <= c) {
				if (e === c) return r.MIN_VALUE;
				if (e === c - 1) return Math.exp((e + (1 << this._scale)) / this._scaleFactor) / 2;
				throw new o.MappingError(`overflow: ${e} is < minimum lower boundary: ${c}`);
			}
			return Math.exp(e * this._inverseFactor);
		}
		get scale() {
			return this._scale;
		}
		_minNormalLowerBoundaryIndex() {
			return r.MIN_NORMAL_EXPONENT << this._scale;
		}
		_maxNormalLowerBoundaryIndex() {
			return (r.MAX_NORMAL_EXPONENT + 1 << this._scale) - 1;
		}
	};
});
var ym = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.getMapping = void 0;
	var r = Mm(), a = Lm(), o = is(), c = -10, u = 20, d = Array.from({ length: 31 }, (e, o) => o > 10 ? new a.LogarithmMapping(o - 10) : new r.ExponentMapping(o - 10));
	function f(e) {
		if (e > u || e < c) throw new o.MappingError(`expected scale >= ${c} && <= ${u}, got: ${e}`);
		return d[e + 10];
	}
	e.getMapping = f;
});
var vm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ExponentialHistogramAggregator = e.ExponentialHistogramAccumulation = void 0;
	var r = Qt(), a = Xe(), o = (S(), b$1(x)), c = Om(), u = ym(), d = os(), f = class e {
		static combine(r, a) {
			return new e(Math.min(r.low, a.low), Math.max(r.high, a.high));
		}
		low;
		high;
		constructor(e, r) {
			this.low = e, this.high = r;
		}
	}, p = 20, m = 160, h = 2, g = class e {
		startTime;
		_maxSize;
		_recordMinMax;
		_sum;
		_count;
		_zeroCount;
		_min;
		_max;
		_positive;
		_negative;
		_mapping;
		constructor(e, r = m, a = !0, d = 0, f = 0, g = 0, _ = 1 / 0, v = -1 / 0, y = new c.Buckets(), b = new c.Buckets(), S = (0, u.getMapping)(p)) {
			this.startTime = e, this._maxSize = r, this._recordMinMax = a, this._sum = d, this._count = f, this._zeroCount = g, this._min = _, this._max = v, this._positive = y, this._negative = b, this._mapping = S, this._maxSize < h && (o.diag.warn(`Exponential Histogram Max Size set to ${this._maxSize},                 changing to the minimum size of: ${h}`), this._maxSize = h);
		}
		record(e) {
			this.updateByIncrement(e, 1);
		}
		setStartTime(e) {
			this.startTime = e;
		}
		toPointValue() {
			return {
				hasMinMax: this._recordMinMax,
				min: this.min,
				max: this.max,
				sum: this.sum,
				positive: {
					offset: this.positive.offset,
					bucketCounts: this.positive.counts()
				},
				negative: {
					offset: this.negative.offset,
					bucketCounts: this.negative.counts()
				},
				count: this.count,
				scale: this.scale,
				zeroCount: this.zeroCount
			};
		}
		get sum() {
			return this._sum;
		}
		get min() {
			return this._min;
		}
		get max() {
			return this._max;
		}
		get count() {
			return this._count;
		}
		get zeroCount() {
			return this._zeroCount;
		}
		get scale() {
			return this._count === this._zeroCount ? 0 : this._mapping.scale;
		}
		get positive() {
			return this._positive;
		}
		get negative() {
			return this._negative;
		}
		updateByIncrement(e, r) {
			if (!Number.isNaN(e)) {
				if (e > this._max && (this._max = e), e < this._min && (this._min = e), this._count += r, e === 0) {
					this._zeroCount += r;
					return;
				}
				this._sum += e * r, e > 0 ? this._updateBuckets(this._positive, e, r) : this._updateBuckets(this._negative, -e, r);
			}
		}
		merge(e) {
			this._count === 0 ? (this._min = e.min, this._max = e.max) : e.count !== 0 && (e.min < this.min && (this._min = e.min), e.max > this.max && (this._max = e.max)), this.startTime = e.startTime, this._sum += e.sum, this._count += e.count, this._zeroCount += e.zeroCount;
			let r = this._minScale(e);
			this._downscale(this.scale - r), this._mergeBuckets(this.positive, e, e.positive, r), this._mergeBuckets(this.negative, e, e.negative, r);
		}
		diff(e) {
			this._min = 1 / 0, this._max = -1 / 0, this._sum -= e.sum, this._count -= e.count, this._zeroCount -= e.zeroCount;
			let r = this._minScale(e);
			this._downscale(this.scale - r), this._diffBuckets(this.positive, e, e.positive, r), this._diffBuckets(this.negative, e, e.negative, r);
		}
		clone() {
			return new e(this.startTime, this._maxSize, this._recordMinMax, this._sum, this._count, this._zeroCount, this._min, this._max, this.positive.clone(), this.negative.clone(), this._mapping);
		}
		_updateBuckets(e, r, a) {
			let o = this._mapping.mapToIndex(r), c = !1, u = 0, d = 0;
			if (e.length === 0 ? (e.indexStart = o, e.indexEnd = e.indexStart, e.indexBase = e.indexStart) : o < e.indexStart && e.indexEnd - o >= this._maxSize ? (c = !0, d = o, u = e.indexEnd) : o > e.indexEnd && o - e.indexStart >= this._maxSize && (c = !0, d = e.indexStart, u = o), c) {
				let e = this._changeScale(u, d);
				this._downscale(e), o = this._mapping.mapToIndex(r);
			}
			this._incrementIndexBy(e, o, a);
		}
		_incrementIndexBy(e, r, a) {
			if (a === 0) return;
			if (e.length === 0 && (e.indexStart = e.indexEnd = e.indexBase = r), r < e.indexStart) {
				let a = e.indexEnd - r;
				a >= e.backing.length && this._grow(e, a + 1), e.indexStart = r;
			} else if (r > e.indexEnd) {
				let a = r - e.indexStart;
				a >= e.backing.length && this._grow(e, a + 1), e.indexEnd = r;
			}
			let o = r - e.indexBase;
			o < 0 && (o += e.backing.length), e.incrementBucket(o, a);
		}
		_grow(e, r) {
			let a = e.backing.length, o = e.indexBase - e.indexStart, c = a - o, u = (0, d.nextGreaterSquare)(r);
			u > this._maxSize && (u = this._maxSize);
			let f = u - o;
			e.backing.growTo(u, c, f);
		}
		_changeScale(e, r) {
			let a = 0;
			for (; e - r >= this._maxSize;) e >>= 1, r >>= 1, a++;
			return a;
		}
		_downscale(e) {
			if (e === 0) return;
			if (e < 0) throw Error(`impossible change of scale: ${this.scale}`);
			let r = this._mapping.scale - e;
			this._positive.downscale(e), this._negative.downscale(e), this._mapping = (0, u.getMapping)(r);
		}
		_minScale(e) {
			let r = Math.min(this.scale, e.scale), a = f.combine(this._highLowAtScale(this.positive, this.scale, r), this._highLowAtScale(e.positive, e.scale, r)), o = f.combine(this._highLowAtScale(this.negative, this.scale, r), this._highLowAtScale(e.negative, e.scale, r));
			return Math.min(r - this._changeScale(a.high, a.low), r - this._changeScale(o.high, o.low));
		}
		_highLowAtScale(e, r, a) {
			if (e.length === 0) return new f(0, -1);
			let o = r - a;
			return new f(e.indexStart >> o, e.indexEnd >> o);
		}
		_mergeBuckets(e, r, a, o) {
			let c = a.offset, u = r.scale - o;
			for (let r = 0; r < a.length; r++) this._incrementIndexBy(e, c + r >> u, a.at(r));
		}
		_diffBuckets(e, r, a, o) {
			let c = a.offset, u = r.scale - o;
			for (let r = 0; r < a.length; r++) {
				let o = (c + r >> u) - e.indexBase;
				o < 0 && (o += e.backing.length), e.decrementBucket(o, a.at(r));
			}
			e.trim();
		}
	};
	e.ExponentialHistogramAccumulation = g, e.ExponentialHistogramAggregator = class {
		kind = r.AggregatorKind.EXPONENTIAL_HISTOGRAM;
		_maxSize;
		_recordMinMax;
		constructor(e, r) {
			this._maxSize = e, this._recordMinMax = r;
		}
		createAccumulation(e) {
			return new g(e, this._maxSize, this._recordMinMax);
		}
		merge(e, r) {
			let a = r.clone();
			return a.merge(e), a;
		}
		diff(e, r) {
			let a = r.clone();
			return a.diff(e), a;
		}
		toMetricData(e, r, o, c) {
			return {
				descriptor: e,
				aggregationTemporality: r,
				dataPointType: a.DataPointType.EXPONENTIAL_HISTOGRAM,
				dataPoints: o.map(([r, o]) => {
					let u = o.toPointValue(), d = e.type === a.InstrumentType.GAUGE || e.type === a.InstrumentType.UP_DOWN_COUNTER || e.type === a.InstrumentType.OBSERVABLE_GAUGE || e.type === a.InstrumentType.OBSERVABLE_UP_DOWN_COUNTER;
					return {
						attributes: r,
						startTime: o.startTime,
						endTime: c,
						value: {
							min: u.hasMinMax ? u.min : void 0,
							max: u.hasMinMax ? u.max : void 0,
							sum: d ? void 0 : u.sum,
							positive: {
								offset: u.positive.offset,
								bucketCounts: u.positive.bucketCounts
							},
							negative: {
								offset: u.negative.offset,
								bucketCounts: u.negative.bucketCounts
							},
							count: u.count,
							scale: u.scale,
							zeroCount: u.zeroCount
						}
					};
				})
			};
		}
	};
});
var Um = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.LastValueAggregator = e.LastValueAccumulation = void 0;
	var r = Qt(), a = N(), o = Xe(), c = class {
		startTime;
		_current;
		sampleTime;
		constructor(e, r = 0, a = [0, 0]) {
			this.startTime = e, this._current = r, this.sampleTime = a;
		}
		record(e) {
			this._current = e, this.sampleTime = (0, a.millisToHrTime)(Date.now());
		}
		setStartTime(e) {
			this.startTime = e;
		}
		toPointValue() {
			return this._current;
		}
	};
	e.LastValueAccumulation = c, e.LastValueAggregator = class {
		kind = r.AggregatorKind.LAST_VALUE;
		createAccumulation(e) {
			return new c(e);
		}
		merge(e, r) {
			let o = (0, a.hrTimeToMicroseconds)(r.sampleTime) >= (0, a.hrTimeToMicroseconds)(e.sampleTime) ? r : e;
			return new c(e.startTime, o.toPointValue(), o.sampleTime);
		}
		diff(e, r) {
			let o = (0, a.hrTimeToMicroseconds)(r.sampleTime) >= (0, a.hrTimeToMicroseconds)(e.sampleTime) ? r : e;
			return new c(r.startTime, o.toPointValue(), o.sampleTime);
		}
		toMetricData(e, r, a, c) {
			return {
				descriptor: e,
				aggregationTemporality: r,
				dataPointType: o.DataPointType.GAUGE,
				dataPoints: a.map(([e, r]) => ({
					attributes: e,
					startTime: r.startTime,
					endTime: c,
					value: r.toPointValue()
				}))
			};
		}
	};
});
var wm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.SumAggregator = e.SumAccumulation = void 0;
	var r = Qt(), a = Xe(), o = class {
		startTime;
		monotonic;
		_current;
		reset;
		constructor(e, r, a = 0, o = !1) {
			this.startTime = e, this.monotonic = r, this._current = a, this.reset = o;
		}
		record(e) {
			this.monotonic && e < 0 || (this._current += e);
		}
		setStartTime(e) {
			this.startTime = e;
		}
		toPointValue() {
			return this._current;
		}
	};
	e.SumAccumulation = o, e.SumAggregator = class {
		kind = r.AggregatorKind.SUM;
		monotonic;
		constructor(e) {
			this.monotonic = e;
		}
		createAccumulation(e) {
			return new o(e, this.monotonic);
		}
		merge(e, r) {
			let a = e.toPointValue(), c = r.toPointValue();
			return r.reset ? new o(r.startTime, this.monotonic, c, r.reset) : new o(e.startTime, this.monotonic, a + c);
		}
		diff(e, r) {
			let a = e.toPointValue(), c = r.toPointValue();
			return this.monotonic && a > c ? new o(r.startTime, this.monotonic, c, !0) : new o(r.startTime, this.monotonic, c - a);
		}
		toMetricData(e, r, o, c) {
			return {
				descriptor: e,
				aggregationTemporality: r,
				dataPointType: a.DataPointType.SUM,
				dataPoints: o.map(([e, r]) => ({
					attributes: e,
					startTime: r.startTime,
					endTime: c,
					value: r.toPointValue()
				})),
				isMonotonic: this.monotonic
			};
		}
	};
});
var Fm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.SumAggregator = e.SumAccumulation = e.LastValueAggregator = e.LastValueAccumulation = e.ExponentialHistogramAggregator = e.ExponentialHistogramAccumulation = e.HistogramAggregator = e.HistogramAccumulation = e.DropAggregator = void 0;
	var r = gm();
	Object.defineProperty(e, "DropAggregator", {
		enumerable: !0,
		get: function() {
			return r.DropAggregator;
		}
	});
	var a = Rm();
	Object.defineProperty(e, "HistogramAccumulation", {
		enumerable: !0,
		get: function() {
			return a.HistogramAccumulation;
		}
	}), Object.defineProperty(e, "HistogramAggregator", {
		enumerable: !0,
		get: function() {
			return a.HistogramAggregator;
		}
	});
	var o = vm();
	Object.defineProperty(e, "ExponentialHistogramAccumulation", {
		enumerable: !0,
		get: function() {
			return o.ExponentialHistogramAccumulation;
		}
	}), Object.defineProperty(e, "ExponentialHistogramAggregator", {
		enumerable: !0,
		get: function() {
			return o.ExponentialHistogramAggregator;
		}
	});
	var c = Um();
	Object.defineProperty(e, "LastValueAccumulation", {
		enumerable: !0,
		get: function() {
			return c.LastValueAccumulation;
		}
	}), Object.defineProperty(e, "LastValueAggregator", {
		enumerable: !0,
		get: function() {
			return c.LastValueAggregator;
		}
	});
	var u = wm();
	Object.defineProperty(e, "SumAccumulation", {
		enumerable: !0,
		get: function() {
			return u.SumAccumulation;
		}
	}), Object.defineProperty(e, "SumAggregator", {
		enumerable: !0,
		get: function() {
			return u.SumAggregator;
		}
	});
});
var qm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.DEFAULT_AGGREGATION = e.EXPONENTIAL_HISTOGRAM_AGGREGATION = e.HISTOGRAM_AGGREGATION = e.LAST_VALUE_AGGREGATION = e.SUM_AGGREGATION = e.DROP_AGGREGATION = e.DefaultAggregation = e.ExponentialHistogramAggregation = e.ExplicitBucketHistogramAggregation = e.HistogramAggregation = e.LastValueAggregation = e.SumAggregation = e.DropAggregation = void 0;
	var r = (S(), b$1(x)), a = Fm(), o = Xe(), c = class e {
		static DEFAULT_INSTANCE = new a.DropAggregator();
		createAggregator(r) {
			return e.DEFAULT_INSTANCE;
		}
	};
	e.DropAggregation = c;
	var u = class e {
		static MONOTONIC_INSTANCE = new a.SumAggregator(!0);
		static NON_MONOTONIC_INSTANCE = new a.SumAggregator(!1);
		createAggregator(r) {
			switch (r.type) {
				case o.InstrumentType.COUNTER:
				case o.InstrumentType.OBSERVABLE_COUNTER:
				case o.InstrumentType.HISTOGRAM: return e.MONOTONIC_INSTANCE;
				default: return e.NON_MONOTONIC_INSTANCE;
			}
		}
	};
	e.SumAggregation = u;
	var d = class e {
		static DEFAULT_INSTANCE = new a.LastValueAggregator();
		createAggregator(r) {
			return e.DEFAULT_INSTANCE;
		}
	};
	e.LastValueAggregation = d;
	var f = class e {
		static DEFAULT_INSTANCE = new a.HistogramAggregator([
			0,
			5,
			10,
			25,
			50,
			75,
			100,
			250,
			500,
			750,
			1e3,
			2500,
			5e3,
			7500,
			1e4
		], !0);
		createAggregator(r) {
			return e.DEFAULT_INSTANCE;
		}
	};
	e.HistogramAggregation = f;
	var p = class {
		_boundaries;
		_recordMinMax;
		constructor(e, r = !0) {
			if (e == null) throw Error(`ExplicitBucketHistogramAggregation should be created with explicit boundaries, if a single bucket histogram is required, please pass an empty array`);
			e = e.concat(), e = e.sort((e, r) => e - r);
			let a = e.lastIndexOf(-1 / 0), o = e.indexOf(1 / 0);
			o === -1 && (o = void 0), this._boundaries = e.slice(a + 1, o), this._recordMinMax = r;
		}
		createAggregator(e) {
			return new a.HistogramAggregator(this._boundaries, this._recordMinMax);
		}
	};
	e.ExplicitBucketHistogramAggregation = p;
	var m = class {
		_maxSize;
		_recordMinMax;
		constructor(e = 160, r = !0) {
			this._maxSize = e, this._recordMinMax = r;
		}
		createAggregator(e) {
			return new a.ExponentialHistogramAggregator(this._maxSize, this._recordMinMax);
		}
	};
	e.ExponentialHistogramAggregation = m;
	var h = class {
		_resolve(a) {
			switch (a.type) {
				case o.InstrumentType.COUNTER:
				case o.InstrumentType.UP_DOWN_COUNTER:
				case o.InstrumentType.OBSERVABLE_COUNTER:
				case o.InstrumentType.OBSERVABLE_UP_DOWN_COUNTER: return e.SUM_AGGREGATION;
				case o.InstrumentType.GAUGE:
				case o.InstrumentType.OBSERVABLE_GAUGE: return e.LAST_VALUE_AGGREGATION;
				case o.InstrumentType.HISTOGRAM: return a.advice.explicitBucketBoundaries ? new p(a.advice.explicitBucketBoundaries) : e.HISTOGRAM_AGGREGATION;
			}
			return r.diag.warn(`Unable to recognize instrument type: ${a.type}`), e.DROP_AGGREGATION;
		}
		createAggregator(e) {
			return this._resolve(e).createAggregator(e);
		}
	};
	e.DefaultAggregation = h, e.DROP_AGGREGATION = new c(), e.SUM_AGGREGATION = new u(), e.LAST_VALUE_AGGREGATION = new d(), e.HISTOGRAM_AGGREGATION = new f(), e.EXPONENTIAL_HISTOGRAM_AGGREGATION = new m(), e.DEFAULT_AGGREGATION = new h();
});
var Jr = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.toAggregation = e.AggregationType = void 0;
	var r = qm(), a;
	(function(e) {
		e[e.DEFAULT = 0] = `DEFAULT`, e[e.DROP = 1] = `DROP`, e[e.SUM = 2] = `SUM`, e[e.LAST_VALUE = 3] = `LAST_VALUE`, e[e.EXPLICIT_BUCKET_HISTOGRAM = 4] = `EXPLICIT_BUCKET_HISTOGRAM`, e[e.EXPONENTIAL_HISTOGRAM = 5] = `EXPONENTIAL_HISTOGRAM`;
	})(a = e.AggregationType ||= {});
	function o(e) {
		switch (e.type) {
			case a.DEFAULT: return r.DEFAULT_AGGREGATION;
			case a.DROP: return r.DROP_AGGREGATION;
			case a.SUM: return r.SUM_AGGREGATION;
			case a.LAST_VALUE: return r.LAST_VALUE_AGGREGATION;
			case a.EXPONENTIAL_HISTOGRAM: {
				let a = e;
				return new r.ExponentialHistogramAggregation(a.options?.maxSize, a.options?.recordMinMax);
			}
			case a.EXPLICIT_BUCKET_HISTOGRAM: {
				let a = e;
				return a.options == null ? r.HISTOGRAM_AGGREGATION : new r.ExplicitBucketHistogramAggregation(a.options?.boundaries, a.options?.recordMinMax);
			}
			default: throw Error(`Unsupported Aggregation`);
		}
	}
	e.toAggregation = o;
});
var Sc = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.DEFAULT_AGGREGATION_TEMPORALITY_SELECTOR = e.DEFAULT_AGGREGATION_SELECTOR = void 0;
	var r = es(), a = Jr();
	e.DEFAULT_AGGREGATION_SELECTOR = (e) => ({ type: a.AggregationType.DEFAULT }), e.DEFAULT_AGGREGATION_TEMPORALITY_SELECTOR = (e) => r.AggregationTemporality.CUMULATIVE;
});
var fc = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.MetricReader = void 0;
	var r = (S(), b$1(x)), a = De(), o = Sc();
	e.MetricReader = class {
		_shutdown = !1;
		_metricProducers;
		_sdkMetricProducer;
		_aggregationTemporalitySelector;
		_aggregationSelector;
		_cardinalitySelector;
		constructor(e) {
			this._aggregationSelector = e?.aggregationSelector ?? o.DEFAULT_AGGREGATION_SELECTOR, this._aggregationTemporalitySelector = e?.aggregationTemporalitySelector ?? o.DEFAULT_AGGREGATION_TEMPORALITY_SELECTOR, this._metricProducers = e?.metricProducers ?? [], this._cardinalitySelector = e?.cardinalitySelector;
		}
		setMetricProducer(e) {
			if (this._sdkMetricProducer) throw Error(`MetricReader can not be bound to a MeterProvider again.`);
			this._sdkMetricProducer = e, this.onInitialized();
		}
		selectAggregation(e) {
			return this._aggregationSelector(e);
		}
		selectAggregationTemporality(e) {
			return this._aggregationTemporalitySelector(e);
		}
		selectCardinalityLimit(e) {
			return this._cardinalitySelector ? this._cardinalitySelector(e) : 2e3;
		}
		onInitialized() {}
		async collect(e) {
			if (this._sdkMetricProducer === void 0) throw Error(`MetricReader is not bound to a MetricProducer`);
			if (this._shutdown) throw Error(`MetricReader is shutdown`);
			let [r, ...a] = await Promise.all([this._sdkMetricProducer.collect({ timeoutMillis: e?.timeoutMillis }), ...this._metricProducers.map((r) => r.collect({ timeoutMillis: e?.timeoutMillis }))]), o = r.errors.concat(a.flatMap((e) => e.errors));
			return {
				resourceMetrics: {
					resource: r.resourceMetrics.resource,
					scopeMetrics: r.resourceMetrics.scopeMetrics.concat(a.flatMap((e) => e.resourceMetrics.scopeMetrics))
				},
				errors: o
			};
		}
		async shutdown(e) {
			this._shutdown ? r.diag.error(`Cannot call shutdown twice.`) : (e?.timeoutMillis == null ? await this.onShutdown() : await (0, a.callWithTimeout)(this.onShutdown(), e.timeoutMillis), this._shutdown = !0);
		}
		async forceFlush(e) {
			this._shutdown ? r.diag.warn(`Cannot forceFlush on already shutdown MetricReader.`) : e?.timeoutMillis == null ? await this.onForceFlush() : await (0, a.callWithTimeout)(this.onForceFlush(), e.timeoutMillis);
		}
	};
});
var Km = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.PeriodicExportingMetricReader = void 0;
	var r = (S(), b$1(x)), a = N(), o = fc(), c = De();
	e.PeriodicExportingMetricReader = class extends o.MetricReader {
		_interval;
		_exporter;
		_exportInterval;
		_exportTimeout;
		constructor(e) {
			if (super({
				aggregationSelector: e.exporter.selectAggregation?.bind(e.exporter),
				aggregationTemporalitySelector: e.exporter.selectAggregationTemporality?.bind(e.exporter),
				metricProducers: e.metricProducers
			}), e.exportIntervalMillis !== void 0 && e.exportIntervalMillis <= 0) throw Error(`exportIntervalMillis must be greater than 0`);
			if (e.exportTimeoutMillis !== void 0 && e.exportTimeoutMillis <= 0) throw Error(`exportTimeoutMillis must be greater than 0`);
			if (e.exportTimeoutMillis !== void 0 && e.exportIntervalMillis !== void 0 && e.exportIntervalMillis < e.exportTimeoutMillis) throw Error(`exportIntervalMillis must be greater than or equal to exportTimeoutMillis`);
			this._exportInterval = e.exportIntervalMillis ?? 6e4, this._exportTimeout = e.exportTimeoutMillis ?? 3e4, this._exporter = e.exporter;
		}
		async _runOnce() {
			try {
				await (0, c.callWithTimeout)(this._doRun(), this._exportTimeout);
			} catch (e) {
				if (e instanceof c.TimeoutError) {
					r.diag.error(`Export took longer than %s milliseconds and timed out.`, this._exportTimeout);
					return;
				}
				(0, a.globalErrorHandler)(e);
			}
		}
		async _doRun() {
			let { resourceMetrics: e, errors: o } = await this.collect({ timeoutMillis: this._exportTimeout });
			if (o.length > 0 && r.diag.error(`PeriodicExportingMetricReader: metrics collection errors`, ...o), e.resource.asyncAttributesPending) try {
				await e.resource.waitForAsyncAttributes?.();
			} catch (e) {
				r.diag.debug(`Error while resolving async portion of resource: `, e), (0, a.globalErrorHandler)(e);
			}
			if (e.scopeMetrics.length === 0) return;
			let c = await a.internal._export(this._exporter, e);
			if (c.code !== a.ExportResultCode.SUCCESS) throw Error(`PeriodicExportingMetricReader: metrics export failed (error ${c.error})`);
		}
		onInitialized() {
			this._interval = setInterval(() => {
				this._runOnce();
			}, this._exportInterval), typeof this._interval != `number` && this._interval.unref();
		}
		async onForceFlush() {
			await this._runOnce(), await this._exporter.forceFlush();
		}
		async onShutdown() {
			this._interval && clearInterval(this._interval), await this.onForceFlush(), await this._exporter.shutdown();
		}
	};
});
var zm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.InMemoryMetricExporter = void 0;
	var r = N();
	e.InMemoryMetricExporter = class {
		_shutdown = !1;
		_aggregationTemporality;
		_metrics = [];
		constructor(e) {
			this._aggregationTemporality = e;
		}
		export(e, a) {
			this._shutdown ? setTimeout(() => a({ code: r.ExportResultCode.FAILED }), 0) : (this._metrics.push(e), setTimeout(() => a({ code: r.ExportResultCode.SUCCESS }), 0));
		}
		getMetrics() {
			return this._metrics;
		}
		forceFlush() {
			return Promise.resolve();
		}
		reset() {
			this._metrics = [];
		}
		selectAggregationTemporality(e) {
			return this._aggregationTemporality;
		}
		shutdown() {
			return this._shutdown = !0, Promise.resolve();
		}
	};
});
var Qm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ConsoleMetricExporter = void 0;
	var r = N(), a = Sc();
	e.ConsoleMetricExporter = class e {
		_shutdown = !1;
		_temporalitySelector;
		constructor(e) {
			this._temporalitySelector = e?.temporalitySelector ?? a.DEFAULT_AGGREGATION_TEMPORALITY_SELECTOR;
		}
		export(a, o) {
			if (this._shutdown) o({ code: r.ExportResultCode.FAILED });
			else return e._sendMetrics(a, o);
		}
		forceFlush() {
			return Promise.resolve();
		}
		selectAggregationTemporality(e) {
			return this._temporalitySelector(e);
		}
		shutdown() {
			return this._shutdown = !0, Promise.resolve();
		}
		static _sendMetrics(e, a) {
			for (let r of e.scopeMetrics) for (let e of r.metrics) console.dir({
				descriptor: e.descriptor,
				dataPointType: e.dataPointType,
				dataPoints: e.dataPoints
			}, { depth: null });
			a({ code: r.ExportResultCode.SUCCESS });
		}
	};
});
var Jm = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ViewRegistry = void 0, e.ViewRegistry = class {
		_registeredViews = [];
		addView(e) {
			this._registeredViews.push(e);
		}
		findViews(e, r) {
			return this._registeredViews.filter((a) => this._matchInstrument(a.instrumentSelector, e) && this._matchMeter(a.meterSelector, r));
		}
		_matchInstrument(e, r) {
			return (e.getType() === void 0 || r.type === e.getType()) && e.getNameFilter().match(r.name) && e.getUnitFilter().match(r.unit);
		}
		_matchMeter(e, r) {
			return e.getNameFilter().match(r.name) && (r.version === void 0 || e.getVersionFilter().match(r.version)) && (r.schemaUrl === void 0 || e.getSchemaUrlFilter().match(r.schemaUrl));
		}
	};
});
var Zr = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.isValidName = e.isDescriptorCompatibleWith = e.createInstrumentDescriptorWithView = e.createInstrumentDescriptor = void 0;
	var r = (S(), b$1(x)), a = De();
	function o(e, a, o) {
		return f(e) || r.diag.warn(`Invalid metric name: "${e}". The metric name should be a ASCII string with a length no greater than 255 characters.`), {
			name: e,
			type: a,
			description: o?.description ?? ``,
			unit: o?.unit ?? ``,
			valueType: o?.valueType ?? r.ValueType.DOUBLE,
			advice: o?.advice ?? {}
		};
	}
	e.createInstrumentDescriptor = o;
	function c(e, r) {
		return {
			name: e.name ?? r.name,
			description: e.description ?? r.description,
			type: r.type,
			unit: r.unit,
			valueType: r.valueType,
			advice: r.advice
		};
	}
	e.createInstrumentDescriptorWithView = c;
	function u(e, r) {
		return (0, a.equalsCaseInsensitive)(e.name, r.name) && e.unit === r.unit && e.type === r.type && e.valueType === r.valueType;
	}
	e.isDescriptorCompatibleWith = u;
	var d = /^[a-z][a-z0-9_.\-/]{0,254}$/i;
	function f(e) {
		return d.test(e);
	}
	e.isValidName = f;
});
var Ps = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.isObservableInstrument = e.ObservableUpDownCounterInstrument = e.ObservableGaugeInstrument = e.ObservableCounterInstrument = e.ObservableInstrument = e.HistogramInstrument = e.GaugeInstrument = e.CounterInstrument = e.UpDownCounterInstrument = e.SyncInstrument = void 0;
	var r = (S(), b$1(x)), a = N(), o = class {
		_writableMetricStorage;
		_descriptor;
		constructor(e, r) {
			this._writableMetricStorage = e, this._descriptor = r;
		}
		_record(e, o = {}, c = r.context.active()) {
			typeof e == `number` ? this._descriptor.valueType === r.ValueType.INT && !Number.isInteger(e) && (r.diag.warn(`INT value type cannot accept a floating-point value for ${this._descriptor.name}, ignoring the fractional digits.`), e = Math.trunc(e), !Number.isInteger(e)) || this._writableMetricStorage.record(e, o, c, (0, a.millisToHrTime)(Date.now())) : r.diag.warn(`non-number value provided to metric ${this._descriptor.name}: ${e}`);
		}
	};
	e.SyncInstrument = o, e.UpDownCounterInstrument = class extends o {
		add(e, r, a) {
			this._record(e, r, a);
		}
	}, e.CounterInstrument = class extends o {
		add(e, a, o) {
			e < 0 ? r.diag.warn(`negative value provided to counter ${this._descriptor.name}: ${e}`) : this._record(e, a, o);
		}
	}, e.GaugeInstrument = class extends o {
		record(e, r, a) {
			this._record(e, r, a);
		}
	}, e.HistogramInstrument = class extends o {
		record(e, a, o) {
			e < 0 ? r.diag.warn(`negative value provided to histogram ${this._descriptor.name}: ${e}`) : this._record(e, a, o);
		}
	};
	var c = class {
		_metricStorages;
		_descriptor;
		_observableRegistry;
		constructor(e, r, a) {
			this._descriptor = e, this._metricStorages = r, this._observableRegistry = a;
		}
		addCallback(e) {
			this._observableRegistry.addCallback(e, this);
		}
		removeCallback(e) {
			this._observableRegistry.removeCallback(e, this);
		}
	};
	e.ObservableInstrument = c, e.ObservableCounterInstrument = class extends c {}, e.ObservableGaugeInstrument = class extends c {}, e.ObservableUpDownCounterInstrument = class extends c {};
	function u(e) {
		return e instanceof c;
	}
	e.isObservableInstrument = u;
});
var tg = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.Meter = void 0;
	var r = Zr(), a = Ps(), o = Xe();
	e.Meter = class {
		_meterSharedState;
		constructor(e) {
			this._meterSharedState = e;
		}
		createGauge(e, c) {
			let u = (0, r.createInstrumentDescriptor)(e, o.InstrumentType.GAUGE, c), d = this._meterSharedState.registerMetricStorage(u);
			return new a.GaugeInstrument(d, u);
		}
		createHistogram(e, c) {
			let u = (0, r.createInstrumentDescriptor)(e, o.InstrumentType.HISTOGRAM, c), d = this._meterSharedState.registerMetricStorage(u);
			return new a.HistogramInstrument(d, u);
		}
		createCounter(e, c) {
			let u = (0, r.createInstrumentDescriptor)(e, o.InstrumentType.COUNTER, c), d = this._meterSharedState.registerMetricStorage(u);
			return new a.CounterInstrument(d, u);
		}
		createUpDownCounter(e, c) {
			let u = (0, r.createInstrumentDescriptor)(e, o.InstrumentType.UP_DOWN_COUNTER, c), d = this._meterSharedState.registerMetricStorage(u);
			return new a.UpDownCounterInstrument(d, u);
		}
		createObservableGauge(e, c) {
			let u = (0, r.createInstrumentDescriptor)(e, o.InstrumentType.OBSERVABLE_GAUGE, c), d = this._meterSharedState.registerAsyncMetricStorage(u);
			return new a.ObservableGaugeInstrument(u, d, this._meterSharedState.observableRegistry);
		}
		createObservableCounter(e, c) {
			let u = (0, r.createInstrumentDescriptor)(e, o.InstrumentType.OBSERVABLE_COUNTER, c), d = this._meterSharedState.registerAsyncMetricStorage(u);
			return new a.ObservableCounterInstrument(u, d, this._meterSharedState.observableRegistry);
		}
		createObservableUpDownCounter(e, c) {
			let u = (0, r.createInstrumentDescriptor)(e, o.InstrumentType.OBSERVABLE_UP_DOWN_COUNTER, c), d = this._meterSharedState.registerAsyncMetricStorage(u);
			return new a.ObservableUpDownCounterInstrument(u, d, this._meterSharedState.observableRegistry);
		}
		addBatchObservableCallback(e, r) {
			this._meterSharedState.observableRegistry.addBatchCallback(e, r);
		}
		removeBatchObservableCallback(e, r) {
			this._meterSharedState.observableRegistry.removeBatchCallback(e, r);
		}
	};
});
var Dc = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.MetricStorage = void 0;
	var r = Zr();
	e.MetricStorage = class {
		_instrumentDescriptor;
		constructor(e) {
			this._instrumentDescriptor = e;
		}
		getInstrumentDescriptor() {
			return this._instrumentDescriptor;
		}
		updateDescription(e) {
			this._instrumentDescriptor = (0, r.createInstrumentDescriptor)(this._instrumentDescriptor.name, this._instrumentDescriptor.type, {
				description: e,
				valueType: this._instrumentDescriptor.valueType,
				unit: this._instrumentDescriptor.unit,
				advice: this._instrumentDescriptor.advice
			});
		}
	};
});
var en = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.AttributeHashMap = e.HashMap = void 0;
	var r = De(), a = class {
		_valueMap = /* @__PURE__ */ new Map();
		_keyMap = /* @__PURE__ */ new Map();
		_hash;
		constructor(e) {
			this._hash = e;
		}
		get(e, r) {
			return r ??= this._hash(e), this._valueMap.get(r);
		}
		getOrDefault(e, r) {
			let a = this._hash(e);
			if (this._valueMap.has(a)) return this._valueMap.get(a);
			let o = r();
			return this._keyMap.has(a) || this._keyMap.set(a, e), this._valueMap.set(a, o), o;
		}
		set(e, r, a) {
			a ??= this._hash(e), this._keyMap.has(a) || this._keyMap.set(a, e), this._valueMap.set(a, r);
		}
		has(e, r) {
			return r ??= this._hash(e), this._valueMap.has(r);
		}
		*keys() {
			let e = this._keyMap.entries(), r = e.next();
			for (; r.done !== !0;) yield [r.value[1], r.value[0]], r = e.next();
		}
		*entries() {
			let e = this._valueMap.entries(), r = e.next();
			for (; r.done !== !0;) yield [
				this._keyMap.get(r.value[0]),
				r.value[1],
				r.value[0]
			], r = e.next();
		}
		get size() {
			return this._valueMap.size;
		}
	};
	e.HashMap = a, e.AttributeHashMap = class extends a {
		constructor() {
			super(r.hashAttributes);
		}
	};
});
var Vc = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.DeltaMetricProcessor = void 0;
	var r = De(), a = en();
	e.DeltaMetricProcessor = class {
		_activeCollectionStorage = new a.AttributeHashMap();
		_cumulativeMemoStorage = new a.AttributeHashMap();
		_cardinalityLimit;
		_overflowAttributes = { "otel.metric.overflow": !0 };
		_overflowHashCode;
		_aggregator;
		constructor(e, a) {
			this._aggregator = e, this._cardinalityLimit = (a ?? 2e3) - 1, this._overflowHashCode = (0, r.hashAttributes)(this._overflowAttributes);
		}
		record(e, r, a, o) {
			let c = this._activeCollectionStorage.get(r);
			if (!c) {
				if (this._activeCollectionStorage.size >= this._cardinalityLimit) {
					this._activeCollectionStorage.getOrDefault(this._overflowAttributes, () => this._aggregator.createAccumulation(o))?.record(e);
					return;
				}
				c = this._aggregator.createAccumulation(o), this._activeCollectionStorage.set(r, c);
			}
			c?.record(e);
		}
		batchCumulate(e, r) {
			Array.from(e.entries()).forEach(([e, a, o]) => {
				let c = this._aggregator.createAccumulation(r);
				c?.record(a);
				let u = c;
				if (this._cumulativeMemoStorage.has(e, o)) {
					let r = this._cumulativeMemoStorage.get(e, o);
					u = this._aggregator.diff(r, c);
				} else if (this._cumulativeMemoStorage.size >= this._cardinalityLimit && (e = this._overflowAttributes, o = this._overflowHashCode, this._cumulativeMemoStorage.has(e, o))) {
					let r = this._cumulativeMemoStorage.get(e, o);
					u = this._aggregator.diff(r, c);
				}
				if (this._activeCollectionStorage.has(e, o)) {
					let r = this._activeCollectionStorage.get(e, o);
					u = this._aggregator.merge(r, u);
				}
				this._cumulativeMemoStorage.set(e, c, o), this._activeCollectionStorage.set(e, u, o);
			});
		}
		collect() {
			let e = this._activeCollectionStorage;
			return this._activeCollectionStorage = new a.AttributeHashMap(), e;
		}
	};
});
var Gc = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.TemporalMetricProcessor = void 0;
	var r = es(), a = en();
	e.TemporalMetricProcessor = class e {
		_aggregator;
		_unreportedAccumulations = /* @__PURE__ */ new Map();
		_reportHistory = /* @__PURE__ */ new Map();
		constructor(e, r) {
			this._aggregator = e, r.forEach((e) => {
				this._unreportedAccumulations.set(e, []);
			});
		}
		buildMetrics(a, c, u, d) {
			this._stashAccumulations(u);
			let f = this._getMergedUnreportedAccumulations(a), p = f, m;
			if (this._reportHistory.has(a)) {
				let o = this._reportHistory.get(a), c = o.collectionTime;
				m = o.aggregationTemporality, p = m === r.AggregationTemporality.CUMULATIVE ? e.merge(o.accumulations, f, this._aggregator) : e.calibrateStartTime(o.accumulations, f, c);
			} else m = a.selectAggregationTemporality(c.type);
			this._reportHistory.set(a, {
				accumulations: p,
				collectionTime: d,
				aggregationTemporality: m
			});
			let h = o(p);
			if (h.length !== 0) return this._aggregator.toMetricData(c, m, h, d);
		}
		_stashAccumulations(e) {
			let r = this._unreportedAccumulations.keys();
			for (let a of r) {
				let r = this._unreportedAccumulations.get(a);
				r === void 0 && (r = [], this._unreportedAccumulations.set(a, r)), r.push(e);
			}
		}
		_getMergedUnreportedAccumulations(r) {
			let o = new a.AttributeHashMap(), c = this._unreportedAccumulations.get(r);
			if (this._unreportedAccumulations.set(r, []), c === void 0) return o;
			for (let r of c) o = e.merge(o, r, this._aggregator);
			return o;
		}
		static merge(e, r, a) {
			let o = e, c = r.entries(), u = c.next();
			for (; u.done !== !0;) {
				let [r, d, f] = u.value;
				if (e.has(r, f)) {
					let c = e.get(r, f), u = a.merge(c, d);
					o.set(r, u, f);
				} else o.set(r, d, f);
				u = c.next();
			}
			return o;
		}
		static calibrateStartTime(e, r, a) {
			for (let [o, c] of e.keys()) r.get(o, c)?.setStartTime(a);
			return r;
		}
	};
	function o(e) {
		return Array.from(e.entries());
	}
});
var rg = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.AsyncMetricStorage = void 0;
	var r = Dc(), a = Vc(), o = Gc(), c = en();
	e.AsyncMetricStorage = class extends r.MetricStorage {
		_aggregationCardinalityLimit;
		_deltaMetricStorage;
		_temporalMetricStorage;
		_attributesProcessor;
		constructor(e, r, c, u, d) {
			super(e), this._aggregationCardinalityLimit = d, this._deltaMetricStorage = new a.DeltaMetricProcessor(r, this._aggregationCardinalityLimit), this._temporalMetricStorage = new o.TemporalMetricProcessor(r, u), this._attributesProcessor = c;
		}
		record(e, r) {
			let a = new c.AttributeHashMap();
			Array.from(e.entries()).forEach(([e, r]) => {
				a.set(this._attributesProcessor.process(e), r);
			}), this._deltaMetricStorage.batchCumulate(a, r);
		}
		collect(e, r) {
			let a = this._deltaMetricStorage.collect();
			return this._temporalMetricStorage.buildMetrics(e, this._instrumentDescriptor, a, r);
		}
	};
});
var ag = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.getConflictResolutionRecipe = e.getDescriptionResolutionRecipe = e.getTypeConflictResolutionRecipe = e.getUnitConflictResolutionRecipe = e.getValueTypeConflictResolutionRecipe = e.getIncompatibilityDetails = void 0;
	function r(e, r) {
		let a = ``;
		return e.unit !== r.unit && (a += `	- Unit '${e.unit}' does not match '${r.unit}'
`), e.type !== r.type && (a += `	- Type '${e.type}' does not match '${r.type}'
`), e.valueType !== r.valueType && (a += `	- Value Type '${e.valueType}' does not match '${r.valueType}'
`), e.description !== r.description && (a += `	- Description '${e.description}' does not match '${r.description}'
`), a;
	}
	e.getIncompatibilityDetails = r;
	function a(e, r) {
		return `	- use valueType '${e.valueType}' on instrument creation or use an instrument name other than '${r.name}'`;
	}
	e.getValueTypeConflictResolutionRecipe = a;
	function o(e, r) {
		return `	- use unit '${e.unit}' on instrument creation or use an instrument name other than '${r.name}'`;
	}
	e.getUnitConflictResolutionRecipe = o;
	function c(e, r) {
		let a = {
			name: r.name,
			type: r.type,
			unit: r.unit
		}, o = JSON.stringify(a);
		return `	- create a new view with a name other than '${e.name}' and InstrumentSelector '${o}'`;
	}
	e.getTypeConflictResolutionRecipe = c;
	function u(e, r) {
		let a = {
			name: r.name,
			type: r.type,
			unit: r.unit
		}, o = JSON.stringify(a);
		return `	- create a new view with a name other than '${e.name}' and InstrumentSelector '${o}'
    	- OR - create a new view with the name ${e.name} and description '${e.description}' and InstrumentSelector ${o}
    	- OR - create a new view with the name ${r.name} and description '${e.description}' and InstrumentSelector ${o}`;
	}
	e.getDescriptionResolutionRecipe = u;
	function d(e, r) {
		return e.valueType === r.valueType ? e.unit === r.unit ? e.type === r.type ? e.description === r.description ? `` : u(e, r) : c(e, r) : o(e, r) : a(e, r);
	}
	e.getConflictResolutionRecipe = d;
});
var ug = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.MetricStorageRegistry = void 0;
	var r = Zr(), a = (S(), b$1(x)), o = ag();
	e.MetricStorageRegistry = class e {
		_sharedRegistry = /* @__PURE__ */ new Map();
		_perCollectorRegistry = /* @__PURE__ */ new Map();
		static create() {
			return new e();
		}
		getStorages(e) {
			let r = [];
			for (let e of this._sharedRegistry.values()) r = r.concat(e);
			let a = this._perCollectorRegistry.get(e);
			if (a != null) for (let e of a.values()) r = r.concat(e);
			return r;
		}
		register(e) {
			this._registerStorage(e, this._sharedRegistry);
		}
		registerForCollector(e, r) {
			let a = this._perCollectorRegistry.get(e);
			a ?? (a = /* @__PURE__ */ new Map(), this._perCollectorRegistry.set(e, a)), this._registerStorage(r, a);
		}
		findOrUpdateCompatibleStorage(e) {
			let r = this._sharedRegistry.get(e.name);
			return r === void 0 ? null : this._findOrUpdateCompatibleStorage(e, r);
		}
		findOrUpdateCompatibleCollectorStorage(e, r) {
			let a = this._perCollectorRegistry.get(e);
			if (a === void 0) return null;
			let o = a.get(r.name);
			return o === void 0 ? null : this._findOrUpdateCompatibleStorage(r, o);
		}
		_registerStorage(e, r) {
			let a = e.getInstrumentDescriptor(), o = r.get(a.name);
			o === void 0 ? r.set(a.name, [e]) : o.push(e);
		}
		_findOrUpdateCompatibleStorage(e, c) {
			let u = null;
			for (let d of c) {
				let c = d.getInstrumentDescriptor();
				(0, r.isDescriptorCompatibleWith)(c, e) ? (c.description !== e.description && (e.description.length > c.description.length && d.updateDescription(e.description), a.diag.warn(`A view or instrument with the name `, e.name, ` has already been registered, but has a different description and is incompatible with another registered view.
`, `Details:
`, (0, o.getIncompatibilityDetails)(c, e), `The longer description will be used.
To resolve the conflict:`, (0, o.getConflictResolutionRecipe)(c, e))), u = d) : a.diag.warn(`A view or instrument with the name `, e.name, ` has already been registered and is incompatible with another registered view.
`, `Details:
`, (0, o.getIncompatibilityDetails)(c, e), `To resolve the conflict:
`, (0, o.getConflictResolutionRecipe)(c, e));
			}
			return u;
		}
	};
});
var _g = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.MultiMetricStorage = void 0, e.MultiMetricStorage = class {
		_backingStorages;
		constructor(e) {
			this._backingStorages = e;
		}
		record(e, r, a, o) {
			this._backingStorages.forEach((c) => {
				c.record(e, r, a, o);
			});
		}
	};
});
var Eg = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.BatchObservableResultImpl = e.ObservableResultImpl = void 0;
	var r = (S(), b$1(x)), a = en(), o = Ps();
	e.ObservableResultImpl = class {
		_buffer = new a.AttributeHashMap();
		_instrumentName;
		_valueType;
		constructor(e, r) {
			this._instrumentName = e, this._valueType = r;
		}
		observe(e, a = {}) {
			typeof e == `number` ? this._valueType === r.ValueType.INT && !Number.isInteger(e) && (r.diag.warn(`INT value type cannot accept a floating-point value for ${this._instrumentName}, ignoring the fractional digits.`), e = Math.trunc(e), !Number.isInteger(e)) || this._buffer.set(a, e) : r.diag.warn(`non-number value provided to metric ${this._instrumentName}: ${e}`);
		}
	}, e.BatchObservableResultImpl = class {
		_buffer = /* @__PURE__ */ new Map();
		observe(e, c, u = {}) {
			if (!(0, o.isObservableInstrument)(e)) return;
			let d = this._buffer.get(e);
			d ?? (d = new a.AttributeHashMap(), this._buffer.set(e, d)), typeof c == `number` ? e._descriptor.valueType === r.ValueType.INT && !Number.isInteger(c) && (r.diag.warn(`INT value type cannot accept a floating-point value for ${e._descriptor.name}, ignoring the fractional digits.`), c = Math.trunc(c), !Number.isInteger(c)) || d.set(u, c) : r.diag.warn(`non-number value provided to metric ${e._descriptor.name}: ${c}`);
		}
	};
});
var dg = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ObservableRegistry = void 0;
	var r = (S(), b$1(x)), a = Ps(), o = Eg(), c = De();
	e.ObservableRegistry = class {
		_callbacks = [];
		_batchCallbacks = [];
		addCallback(e, r) {
			this._findCallback(e, r) >= 0 || this._callbacks.push({
				callback: e,
				instrument: r
			});
		}
		removeCallback(e, r) {
			let a = this._findCallback(e, r);
			a < 0 || this._callbacks.splice(a, 1);
		}
		addBatchCallback(e, o) {
			let c = new Set(o.filter(a.isObservableInstrument));
			c.size === 0 ? r.diag.error(`BatchObservableCallback is not associated with valid instruments`, o) : this._findBatchCallback(e, c) >= 0 || this._batchCallbacks.push({
				callback: e,
				instruments: c
			});
		}
		removeBatchCallback(e, r) {
			let o = new Set(r.filter(a.isObservableInstrument)), c = this._findBatchCallback(e, o);
			c < 0 || this._batchCallbacks.splice(c, 1);
		}
		async observe(e, r) {
			let a = this._observeCallbacks(e, r), o = this._observeBatchCallbacks(e, r);
			return (await (0, c.PromiseAllSettled)([...a, ...o])).filter(c.isPromiseAllSettledRejectionResult).map((e) => e.reason);
		}
		_observeCallbacks(e, r) {
			return this._callbacks.map(async ({ callback: a, instrument: u }) => {
				let d = new o.ObservableResultImpl(u._descriptor.name, u._descriptor.valueType), f = Promise.resolve(a(d));
				r != null && (f = (0, c.callWithTimeout)(f, r)), await f, u._metricStorages.forEach((r) => {
					r.record(d._buffer, e);
				});
			});
		}
		_observeBatchCallbacks(e, r) {
			return this._batchCallbacks.map(async ({ callback: a, instruments: u }) => {
				let d = new o.BatchObservableResultImpl(), f = Promise.resolve(a(d));
				r != null && (f = (0, c.callWithTimeout)(f, r)), await f, u.forEach((r) => {
					let a = d._buffer.get(r);
					a != null && r._metricStorages.forEach((r) => {
						r.record(a, e);
					});
				});
			});
		}
		_findCallback(e, r) {
			return this._callbacks.findIndex((a) => a.callback === e && a.instrument === r);
		}
		_findBatchCallback(e, r) {
			return this._batchCallbacks.findIndex((a) => a.callback === e && (0, c.setEquals)(a.instruments, r));
		}
	};
});
var Sg = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.SyncMetricStorage = void 0;
	var r = Dc(), a = Vc(), o = Gc();
	e.SyncMetricStorage = class extends r.MetricStorage {
		_aggregationCardinalityLimit;
		_deltaMetricStorage;
		_temporalMetricStorage;
		_attributesProcessor;
		constructor(e, r, c, u, d) {
			super(e), this._aggregationCardinalityLimit = d, this._deltaMetricStorage = new a.DeltaMetricProcessor(r, this._aggregationCardinalityLimit), this._temporalMetricStorage = new o.TemporalMetricProcessor(r, u), this._attributesProcessor = c;
		}
		record(e, r, a, o) {
			r = this._attributesProcessor.process(r, a), this._deltaMetricStorage.record(e, r, a, o);
		}
		collect(e, r) {
			let a = this._deltaMetricStorage.collect();
			return this._temporalMetricStorage.buildMetrics(e, this._instrumentDescriptor, a, r);
		}
	};
});
var ws = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.createDenyListAttributesProcessor = e.createAllowListAttributesProcessor = e.createMultiAttributesProcessor = e.createNoopAttributesProcessor = void 0;
	var r = class {
		process(e, r) {
			return e;
		}
	}, a = class {
		_processors;
		constructor(e) {
			this._processors = e;
		}
		process(e, r) {
			let a = e;
			for (let e of this._processors) a = e.process(a, r);
			return a;
		}
	}, o = class {
		_allowedAttributeNames;
		constructor(e) {
			this._allowedAttributeNames = e;
		}
		process(e, r) {
			let a = {};
			return Object.keys(e).forEach((r) => {
				this._allowedAttributeNames.includes(r) && (a[r] = e[r]);
			}), a;
		}
	}, c = class {
		_deniedAttributeNames;
		constructor(e) {
			this._deniedAttributeNames = e;
		}
		process(e, r) {
			let a = {};
			return Object.keys(e).forEach((r) => {
				this._deniedAttributeNames.includes(r) || (a[r] = e[r]);
			}), a;
		}
	};
	function u() {
		return m;
	}
	e.createNoopAttributesProcessor = u;
	function d(e) {
		return new a(e);
	}
	e.createMultiAttributesProcessor = d;
	function f(e) {
		return new o(e);
	}
	e.createAllowListAttributesProcessor = f;
	function p(e) {
		return new c(e);
	}
	e.createDenyListAttributesProcessor = p;
	var m = new r();
});
var Ag = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.MeterSharedState = void 0;
	var r = Zr(), a = tg(), o = rg(), c = ug(), u = _g(), d = dg(), f = Sg(), p = ws();
	e.MeterSharedState = class {
		metricStorageRegistry = new c.MetricStorageRegistry();
		observableRegistry = new d.ObservableRegistry();
		meter;
		_meterProviderSharedState;
		_instrumentationScope;
		constructor(e, r) {
			this.meter = new a.Meter(this), this._meterProviderSharedState = e, this._instrumentationScope = r;
		}
		registerMetricStorage(e) {
			let r = this._registerMetricStorage(e, f.SyncMetricStorage);
			return r.length === 1 ? r[0] : new u.MultiMetricStorage(r);
		}
		registerAsyncMetricStorage(e) {
			return this._registerMetricStorage(e, o.AsyncMetricStorage);
		}
		async collect(e, r, a) {
			let o = await this.observableRegistry.observe(r, a?.timeoutMillis), c = this.metricStorageRegistry.getStorages(e);
			if (c.length === 0) return null;
			let u = [];
			return c.forEach((a) => {
				let o = a.collect(e, r);
				o != null && u.push(o);
			}), u.length === 0 ? { errors: o } : {
				scopeMetrics: {
					scope: this._instrumentationScope,
					metrics: u
				},
				errors: o
			};
		}
		_registerMetricStorage(e, a) {
			let o = this._meterProviderSharedState.viewRegistry.findViews(e, this._instrumentationScope).map((o) => {
				let c = (0, r.createInstrumentDescriptorWithView)(o, e), u = this.metricStorageRegistry.findOrUpdateCompatibleStorage(c);
				if (u != null) return u;
				let d = new a(c, o.aggregation.createAggregator(c), o.attributesProcessor, this._meterProviderSharedState.metricCollectors, o.aggregationCardinalityLimit);
				return this.metricStorageRegistry.register(d), d;
			});
			if (o.length === 0) {
				let r = this._meterProviderSharedState.selectAggregations(e.type).map(([r, o]) => {
					let c = this.metricStorageRegistry.findOrUpdateCompatibleCollectorStorage(r, e);
					if (c != null) return c;
					let u = o.createAggregator(e), d = r.selectCardinalityLimit(e.type), f = new a(e, u, (0, p.createNoopAttributesProcessor)(), [r], d);
					return this.metricStorageRegistry.registerForCollector(r, f), f;
				});
				o = o.concat(r);
			}
			return o;
		}
	};
});
var fg = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.MeterProviderSharedState = void 0;
	var r = De(), a = Jm(), o = Ag(), c = Jr();
	e.MeterProviderSharedState = class {
		viewRegistry = new a.ViewRegistry();
		metricCollectors = [];
		meterSharedStates = /* @__PURE__ */ new Map();
		resource;
		constructor(e) {
			this.resource = e;
		}
		getMeterSharedState(e) {
			let a = (0, r.instrumentationScopeId)(e), c = this.meterSharedStates.get(a);
			return c ?? (c = new o.MeterSharedState(this, e), this.meterSharedStates.set(a, c)), c;
		}
		selectAggregations(e) {
			let r = [];
			for (let a of this.metricCollectors) r.push([a, (0, c.toAggregation)(a.selectAggregation(e))]);
			return r;
		}
	};
});
var hg = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.MetricCollector = void 0;
	var r = N();
	e.MetricCollector = class {
		_sharedState;
		_metricReader;
		constructor(e, r) {
			this._sharedState = e, this._metricReader = r;
		}
		async collect(e) {
			let a = (0, r.millisToHrTime)(Date.now()), o = [], c = [], u = Array.from(this._sharedState.meterSharedStates.values()).map(async (r) => {
				let u = await r.collect(this, a, e);
				u?.scopeMetrics != null && o.push(u.scopeMetrics), u?.errors != null && c.push(...u.errors);
			});
			return await Promise.all(u), {
				resourceMetrics: {
					resource: this._sharedState.resource,
					scopeMetrics: o
				},
				errors: c
			};
		}
		async forceFlush(e) {
			await this._metricReader.forceFlush(e);
		}
		async shutdown(e) {
			await this._metricReader.shutdown(e);
		}
		selectAggregationTemporality(e) {
			return this._metricReader.selectAggregationTemporality(e);
		}
		selectAggregation(e) {
			return this._metricReader.selectAggregation(e);
		}
		selectCardinalityLimit(e) {
			return this._metricReader.selectCardinalityLimit?.(e) ?? 2e3;
		}
	};
});
var Hs = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ExactPredicate = e.PatternPredicate = void 0;
	var r = /[\^$\\.+?()[\]{}|]/g;
	e.PatternPredicate = class e {
		_matchAll;
		_regexp;
		constructor(r) {
			r === `*` ? (this._matchAll = !0, this._regexp = /.*/) : (this._matchAll = !1, this._regexp = new RegExp(e.escapePattern(r)));
		}
		match(e) {
			return this._matchAll ? !0 : this._regexp.test(e);
		}
		static escapePattern(e) {
			return `^${e.replace(r, `\\$&`).replace(`*`, `.*`)}$`;
		}
		static hasWildcard(e) {
			return e.includes(`*`);
		}
	}, e.ExactPredicate = class {
		_matchAll;
		_pattern;
		constructor(e) {
			this._matchAll = e === void 0, this._pattern = e;
		}
		match(e) {
			return !!(this._matchAll || e === this._pattern);
		}
	};
});
var gg = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.InstrumentSelector = void 0;
	var r = Hs();
	e.InstrumentSelector = class {
		_nameFilter;
		_type;
		_unitFilter;
		constructor(e) {
			this._nameFilter = new r.PatternPredicate(e?.name ?? `*`), this._type = e?.type, this._unitFilter = new r.ExactPredicate(e?.unit);
		}
		getType() {
			return this._type;
		}
		getNameFilter() {
			return this._nameFilter;
		}
		getUnitFilter() {
			return this._unitFilter;
		}
	};
});
var Rg = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.MeterSelector = void 0;
	var r = Hs();
	e.MeterSelector = class {
		_nameFilter;
		_versionFilter;
		_schemaUrlFilter;
		constructor(e) {
			this._nameFilter = new r.ExactPredicate(e?.name), this._versionFilter = new r.ExactPredicate(e?.version), this._schemaUrlFilter = new r.ExactPredicate(e?.schemaUrl);
		}
		getNameFilter() {
			return this._nameFilter;
		}
		getVersionFilter() {
			return this._versionFilter;
		}
		getSchemaUrlFilter() {
			return this._schemaUrlFilter;
		}
	};
});
var Mg = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.View = void 0;
	var r = Hs(), a = ws(), o = gg(), c = Rg(), u = Jr();
	function d(e) {
		return e.instrumentName == null && e.instrumentType == null && e.instrumentUnit == null && e.meterName == null && e.meterVersion == null && e.meterSchemaUrl == null;
	}
	function f(e) {
		if (d(e)) throw Error(`Cannot create view with no selector arguments supplied`);
		if (e.name != null && (e?.instrumentName == null || r.PatternPredicate.hasWildcard(e.instrumentName))) throw Error(`Views with a specified name must be declared with an instrument selector that selects at most one instrument per meter.`);
	}
	e.View = class {
		name;
		description;
		aggregation;
		attributesProcessor;
		instrumentSelector;
		meterSelector;
		aggregationCardinalityLimit;
		constructor(e) {
			f(e), this.attributesProcessor = e.attributesProcessors == null ? (0, a.createNoopAttributesProcessor)() : (0, a.createMultiAttributesProcessor)(e.attributesProcessors), this.name = e.name, this.description = e.description, this.aggregation = (0, u.toAggregation)(e.aggregation ?? { type: u.AggregationType.DEFAULT }), this.instrumentSelector = new o.InstrumentSelector({
				name: e.instrumentName,
				type: e.instrumentType,
				unit: e.instrumentUnit
			}), this.meterSelector = new c.MeterSelector({
				name: e.meterName,
				version: e.meterVersion,
				schemaUrl: e.meterSchemaUrl
			}), this.aggregationCardinalityLimit = e.aggregationCardinalityLimit;
		}
	};
});
var Ng = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.MeterProvider = void 0;
	var r = (S(), b$1(x)), a = Ur(), o = fg(), c = hg(), u = Mg();
	e.MeterProvider = class {
		_sharedState;
		_shutdown = !1;
		constructor(e) {
			if (this._sharedState = new o.MeterProviderSharedState(e?.resource ?? (0, a.defaultResource)()), e?.views != null && e.views.length > 0) for (let r of e.views) this._sharedState.viewRegistry.addView(new u.View(r));
			if (e?.readers != null && e.readers.length > 0) for (let r of e.readers) {
				let e = new c.MetricCollector(this._sharedState, r);
				r.setMetricProducer(e), this._sharedState.metricCollectors.push(e);
			}
		}
		getMeter(e, a = ``, o = {}) {
			return this._shutdown ? (r.diag.warn(`A shutdown MeterProvider cannot provide a Meter`), (0, r.createNoopMeter)()) : this._sharedState.getMeterSharedState({
				name: e,
				version: a,
				schemaUrl: o.schemaUrl
			}).meter;
		}
		async shutdown(e) {
			this._shutdown ? r.diag.warn(`shutdown may only be called once per MeterProvider`) : (this._shutdown = !0, await Promise.all(this._sharedState.metricCollectors.map((r) => r.shutdown(e))));
		}
		async forceFlush(e) {
			this._shutdown ? r.diag.warn(`invalid attempt to force flush after MeterProvider shutdown`) : await Promise.all(this._sharedState.metricCollectors.map((r) => r.forceFlush(e)));
		}
	};
});
var Ig = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.TimeoutError = e.createDenyListAttributesProcessor = e.createAllowListAttributesProcessor = e.AggregationType = e.MeterProvider = e.ConsoleMetricExporter = e.InMemoryMetricExporter = e.PeriodicExportingMetricReader = e.MetricReader = e.InstrumentType = e.DataPointType = e.AggregationTemporality = void 0;
	var r = es();
	Object.defineProperty(e, "AggregationTemporality", {
		enumerable: !0,
		get: function() {
			return r.AggregationTemporality;
		}
	});
	var a = Xe();
	Object.defineProperty(e, "DataPointType", {
		enumerable: !0,
		get: function() {
			return a.DataPointType;
		}
	}), Object.defineProperty(e, "InstrumentType", {
		enumerable: !0,
		get: function() {
			return a.InstrumentType;
		}
	});
	var o = fc();
	Object.defineProperty(e, "MetricReader", {
		enumerable: !0,
		get: function() {
			return o.MetricReader;
		}
	});
	var c = Km();
	Object.defineProperty(e, "PeriodicExportingMetricReader", {
		enumerable: !0,
		get: function() {
			return c.PeriodicExportingMetricReader;
		}
	});
	var u = zm();
	Object.defineProperty(e, "InMemoryMetricExporter", {
		enumerable: !0,
		get: function() {
			return u.InMemoryMetricExporter;
		}
	});
	var d = Qm();
	Object.defineProperty(e, "ConsoleMetricExporter", {
		enumerable: !0,
		get: function() {
			return d.ConsoleMetricExporter;
		}
	});
	var f = Ng();
	Object.defineProperty(e, "MeterProvider", {
		enumerable: !0,
		get: function() {
			return f.MeterProvider;
		}
	});
	var p = Jr();
	Object.defineProperty(e, "AggregationType", {
		enumerable: !0,
		get: function() {
			return p.AggregationType;
		}
	});
	var m = ws();
	Object.defineProperty(e, "createAllowListAttributesProcessor", {
		enumerable: !0,
		get: function() {
			return m.createAllowListAttributesProcessor;
		}
	}), Object.defineProperty(e, "createDenyListAttributesProcessor", {
		enumerable: !0,
		get: function() {
			return m.createDenyListAttributesProcessor;
		}
	});
	var h = De();
	Object.defineProperty(e, "TimeoutError", {
		enumerable: !0,
		get: function() {
			return h.TimeoutError;
		}
	});
});
var cu = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.AbstractAsyncHooksContextManager = void 0;
	var r = p$1(`events`), a = [
		`addListener`,
		`on`,
		`once`,
		`prependListener`,
		`prependOnceListener`
	];
	e.AbstractAsyncHooksContextManager = class {
		bind(e, a) {
			return a instanceof r.EventEmitter ? this._bindEventEmitter(e, a) : typeof a == `function` ? this._bindFunction(e, a) : a;
		}
		_bindFunction(e, r) {
			let a = this, o = function(...o) {
				return a.with(e, () => r.apply(this, o));
			};
			return Object.defineProperty(o, "length", {
				enumerable: !1,
				configurable: !0,
				writable: !1,
				value: r.length
			}), o;
		}
		_bindEventEmitter(e, r) {
			return this._getPatchMap(r) !== void 0 || (this._createPatchMap(r), a.forEach((a) => {
				r[a] !== void 0 && (r[a] = this._patchAddListener(r, r[a], e));
			}), typeof r.removeListener == `function` && (r.removeListener = this._patchRemoveListener(r, r.removeListener)), typeof r.off == `function` && (r.off = this._patchRemoveListener(r, r.off)), typeof r.removeAllListeners == `function` && (r.removeAllListeners = this._patchRemoveAllListeners(r, r.removeAllListeners))), r;
		}
		_patchRemoveListener(e, r) {
			let a = this;
			return function(o, c) {
				let u = a._getPatchMap(e)?.[o];
				if (u === void 0) return r.call(this, o, c);
				let d = u.get(c);
				return r.call(this, o, d || c);
			};
		}
		_patchRemoveAllListeners(e, r) {
			let a = this;
			return function(o) {
				let c = a._getPatchMap(e);
				return c !== void 0 && (arguments.length === 0 ? a._createPatchMap(e) : c[o] !== void 0 && delete c[o]), r.apply(this, arguments);
			};
		}
		_patchAddListener(e, r, a) {
			let o = this;
			return function(c, u) {
				if (o._wrapped) return r.call(this, c, u);
				let d = o._getPatchMap(e);
				d === void 0 && (d = o._createPatchMap(e));
				let f = d[c];
				f === void 0 && (f = /* @__PURE__ */ new WeakMap(), d[c] = f);
				let p = o.bind(a, u);
				f.set(u, p), o._wrapped = !0;
				try {
					return r.call(this, c, p);
				} finally {
					o._wrapped = !1;
				}
			};
		}
		_createPatchMap(e) {
			let r = Object.create(null);
			return e[this._kOtListeners] = r, r;
		}
		_getPatchMap(e) {
			return e[this._kOtListeners];
		}
		_kOtListeners = Symbol(`OtListeners`);
		_wrapped = !1;
	};
});
var bg = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.AsyncHooksContextManager = void 0;
	var r = (S(), b$1(x)), a = p$1(`async_hooks`), o = cu();
	e.AsyncHooksContextManager = class extends o.AbstractAsyncHooksContextManager {
		_asyncHook;
		_contexts = /* @__PURE__ */ new Map();
		_stack = [];
		constructor() {
			super(), this._asyncHook = a.createHook({
				init: this._init.bind(this),
				before: this._before.bind(this),
				after: this._after.bind(this),
				destroy: this._destroy.bind(this),
				promiseResolve: this._destroy.bind(this)
			});
		}
		active() {
			return this._stack[this._stack.length - 1] ?? r.ROOT_CONTEXT;
		}
		with(e, r, a, ...o) {
			this._enterContext(e);
			try {
				return r.call(a, ...o);
			} finally {
				this._exitContext();
			}
		}
		enable() {
			return this._asyncHook.enable(), this;
		}
		disable() {
			return this._asyncHook.disable(), this._contexts.clear(), this._stack = [], this;
		}
		_init(e, r) {
			if (r === `TIMERWRAP`) return;
			let a = this._stack[this._stack.length - 1];
			a !== void 0 && this._contexts.set(e, a);
		}
		_destroy(e) {
			this._contexts.delete(e);
		}
		_before(e) {
			let r = this._contexts.get(e);
			r !== void 0 && this._enterContext(r);
		}
		_after() {
			this._exitContext();
		}
		_enterContext(e) {
			this._stack.push(e);
		}
		_exitContext() {
			this._stack.pop();
		}
	};
});
var yg = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.AsyncLocalStorageContextManager = void 0;
	var r = (S(), b$1(x)), a = p$1(`async_hooks`), o = cu();
	e.AsyncLocalStorageContextManager = class extends o.AbstractAsyncHooksContextManager {
		_asyncLocalStorage;
		constructor() {
			super(), this._asyncLocalStorage = new a.AsyncLocalStorage();
		}
		active() {
			return this._asyncLocalStorage.getStore() ?? r.ROOT_CONTEXT;
		}
		with(e, r, a, ...o) {
			let c = a == null ? r : r.bind(a);
			return this._asyncLocalStorage.run(e, c, ...o);
		}
		enable() {
			return this;
		}
		disable() {
			return this._asyncLocalStorage.disable(), this;
		}
	};
});
var xg = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.AsyncLocalStorageContextManager = e.AsyncHooksContextManager = void 0;
	var r = bg();
	Object.defineProperty(e, "AsyncHooksContextManager", {
		enumerable: !0,
		get: function() {
			return r.AsyncHooksContextManager;
		}
	});
	var a = yg();
	Object.defineProperty(e, "AsyncLocalStorageContextManager", {
		enumerable: !0,
		get: function() {
			return a.AsyncLocalStorageContextManager;
		}
	});
});
var rR = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.toAnyValue = e.toKeyValue = e.toAttributes = e.createInstrumentationScope = e.createResource = void 0;
	function r(e) {
		let r = {
			attributes: o(e.attributes),
			droppedAttributesCount: 0
		}, a = e.schemaUrl;
		return a && a !== `` && (r.schemaUrl = a), r;
	}
	e.createResource = r;
	function a(e) {
		return {
			name: e.name,
			version: e.version
		};
	}
	e.createInstrumentationScope = a;
	function o(e) {
		return Object.keys(e).map((r) => c(r, e[r]));
	}
	e.toAttributes = o;
	function c(e, r) {
		return {
			key: e,
			value: u(r)
		};
	}
	e.toKeyValue = c;
	function u(e) {
		let r = typeof e;
		return r === `string` ? { stringValue: e } : r === `number` ? Number.isInteger(e) ? { intValue: e } : { doubleValue: e } : r === `boolean` ? { boolValue: e } : e instanceof Uint8Array ? { bytesValue: e } : Array.isArray(e) ? { arrayValue: { values: e.map(u) } } : r === `object` && e != null ? { kvlistValue: { values: Object.entries(e).map(([e, r]) => c(e, r)) } } : {};
	}
	e.toAnyValue = u;
});
var oR = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.hexToBinary = void 0;
	function r(e) {
		return e >= 48 && e <= 57 ? e - 48 : e >= 97 && e <= 102 ? e - 87 : e - 55;
	}
	function a(e) {
		let a = new Uint8Array(e.length / 2), o = 0;
		for (let c = 0; c < e.length; c += 2) {
			let u = r(e.charCodeAt(c)), d = r(e.charCodeAt(c + 1));
			a[o++] = u << 4 | d;
		}
		return a;
	}
	e.hexToBinary = a;
});
var uR = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.getOtlpEncoder = e.encodeAsString = e.encodeAsLongBits = e.toLongBits = e.hrTimeToNanos = void 0;
	var r = N(), a = oR();
	function o(e) {
		let r = BigInt(1e9);
		return BigInt(Math.trunc(e[0])) * r + BigInt(Math.trunc(e[1]));
	}
	e.hrTimeToNanos = o;
	function c(e) {
		return {
			low: Number(BigInt.asUintN(32, e)),
			high: Number(BigInt.asUintN(32, e >> BigInt(32)))
		};
	}
	e.toLongBits = c;
	function u(e) {
		return c(o(e));
	}
	e.encodeAsLongBits = u;
	function d(e) {
		return o(e).toString();
	}
	e.encodeAsString = d;
	var f = typeof BigInt < `u` ? d : r.hrTimeToNanoseconds;
	function p(e) {
		return e;
	}
	function m(e) {
		if (e !== void 0) return (0, a.hexToBinary)(e);
	}
	var h = {
		encodeHrTime: u,
		encodeSpanContext: a.hexToBinary,
		encodeOptionalSpanContext: m
	};
	function g(e) {
		if (e === void 0) return h;
		let r = e.useLongBits ?? !0, o = e.useHex ?? !1;
		return {
			encodeHrTime: r ? u : f,
			encodeSpanContext: o ? p : a.hexToBinary,
			encodeOptionalSpanContext: o ? p : m
		};
	}
	e.getOtlpEncoder = g;
});
var hu = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.createExportTraceServiceRequest = e.toOtlpSpanEvent = e.toOtlpLink = e.sdkSpanToOtlpSpan = void 0;
	var r = rR(), a = uR(), o = 256, c = 512;
	function u(e, r) {
		let a = e & 255 | o;
		return r && (a |= c), a;
	}
	function d(e, a) {
		let o = e.spanContext(), c = e.status, d = e.parentSpanContext?.spanId ? a.encodeSpanContext(e.parentSpanContext?.spanId) : void 0;
		return {
			traceId: a.encodeSpanContext(o.traceId),
			spanId: a.encodeSpanContext(o.spanId),
			parentSpanId: d,
			traceState: o.traceState?.serialize(),
			name: e.name,
			kind: e.kind == null ? 0 : e.kind + 1,
			startTimeUnixNano: a.encodeHrTime(e.startTime),
			endTimeUnixNano: a.encodeHrTime(e.endTime),
			attributes: (0, r.toAttributes)(e.attributes),
			droppedAttributesCount: e.droppedAttributesCount,
			events: e.events.map((e) => p(e, a)),
			droppedEventsCount: e.droppedEventsCount,
			status: {
				code: c.code,
				message: c.message
			},
			links: e.links.map((e) => f(e, a)),
			droppedLinksCount: e.droppedLinksCount,
			flags: u(o.traceFlags, e.parentSpanContext?.isRemote)
		};
	}
	e.sdkSpanToOtlpSpan = d;
	function f(e, a) {
		return {
			attributes: e.attributes ? (0, r.toAttributes)(e.attributes) : [],
			spanId: a.encodeSpanContext(e.context.spanId),
			traceId: a.encodeSpanContext(e.context.traceId),
			traceState: e.context.traceState?.serialize(),
			droppedAttributesCount: e.droppedAttributesCount || 0,
			flags: u(e.context.traceFlags, e.context.isRemote)
		};
	}
	e.toOtlpLink = f;
	function p(e, a) {
		return {
			attributes: e.attributes ? (0, r.toAttributes)(e.attributes) : [],
			name: e.name,
			timeUnixNano: a.encodeHrTime(e.time),
			droppedAttributesCount: e.droppedAttributesCount || 0
		};
	}
	e.toOtlpSpanEvent = p;
	function m(e, r) {
		return { resourceSpans: g(e, (0, a.getOtlpEncoder)(r)) };
	}
	e.createExportTraceServiceRequest = m;
	function h(e) {
		let r = /* @__PURE__ */ new Map();
		for (let a of e) {
			let e = r.get(a.resource);
			e || (e = /* @__PURE__ */ new Map(), r.set(a.resource, e));
			let o = `${a.instrumentationScope.name}@${a.instrumentationScope.version || ``}:${a.instrumentationScope.schemaUrl || ``}`, c = e.get(o);
			c || (c = [], e.set(o, c)), c.push(a);
		}
		return r;
	}
	function g(e, a) {
		let o = h(e), c = [], u = o.entries(), f = u.next();
		for (; !f.done;) {
			let [e, o] = f.value, p = [], m = o.values(), h = m.next();
			for (; !h.done;) {
				let e = h.value;
				if (e.length > 0) {
					let o = e.map((e) => d(e, a));
					p.push({
						scope: (0, r.createInstrumentationScope)(e[0].instrumentationScope),
						spans: o,
						schemaUrl: e[0].instrumentationScope.schemaUrl
					});
				}
				h = m.next();
			}
			let g = (0, r.createResource)(e), _ = {
				resource: g,
				scopeSpans: p,
				schemaUrl: g.schemaUrl
			};
			c.push(_), f = u.next();
		}
		return c;
	}
});
var mu = h((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.JsonTraceSerializer = void 0;
	var r = hu();
	e.JsonTraceSerializer = {
		serializeRequest: (e) => {
			let a = (0, r.createExportTraceServiceRequest)(e, {
				useHex: !0,
				useLongBits: !1
			});
			return new TextEncoder().encode(JSON.stringify(a));
		},
		deserializeResponse: (e) => {
			if (e.length === 0) return {};
			let r = new TextDecoder();
			return JSON.parse(r.decode(e));
		}
	};
});
var hR = h((e, r) => {
	r.exports = a;
	function a(e, r) {
		for (var a = Array(arguments.length - 1), o = 0, c = 2, u = !0; c < arguments.length;) a[o++] = arguments[c++];
		return new Promise(function(c, d) {
			a[o] = function(e) {
				if (u) {
					if (u = !1, e) d(e);
					else {
						for (var r = Array(arguments.length - 1), a = 0; a < r.length;) r[a++] = arguments[a];
						c.apply(null, r);
					}
				}
			};
			try {
				e.apply(r || null, a);
			} catch (e) {
				u && (u = !1, d(e));
			}
		});
	}
});
var OR = h((e) => {
	var r = e;
	r.length = function(e) {
		var r = e.length;
		if (!r) return 0;
		for (var a = 0; --r % 4 > 1 && e.charAt(r) === `=`;) ++a;
		return Math.ceil(e.length * 3) / 4 - a;
	};
	var a = Array(64), o = Array(123);
	for (c = 0; c < 64;) o[a[c] = c < 26 ? c + 65 : c < 52 ? c + 71 : c < 62 ? c - 4 : c - 59 | 43] = c++;
	var c;
	r.encode = function(e, r, o) {
		for (var c = null, u = [], d = 0, f = 0, p; r < o;) {
			var m = e[r++];
			switch (f) {
				case 0:
					u[d++] = a[m >> 2], p = (m & 3) << 4, f = 1;
					break;
				case 1:
					u[d++] = a[p | m >> 4], p = (m & 15) << 2, f = 2;
					break;
				case 2: u[d++] = a[p | m >> 6], u[d++] = a[m & 63], f = 0;
			}
			d > 8191 && ((c ||= []).push(String.fromCharCode.apply(String, u)), d = 0);
		}
		return f && (u[d++] = a[p], u[d++] = 61, f === 1 && (u[d++] = 61)), c ? (d && c.push(String.fromCharCode.apply(String, u.slice(0, d))), c.join(``)) : String.fromCharCode.apply(String, u.slice(0, d));
	};
	var u = `invalid encoding`;
	r.decode = function(e, r, a) {
		for (var c = a, d = 0, f, p = 0; p < e.length;) {
			var m = e.charCodeAt(p++);
			if (m === 61 && d > 1) break;
			if ((m = o[m]) === void 0) throw Error(u);
			switch (d) {
				case 0:
					f = m, d = 1;
					break;
				case 1:
					r[a++] = f << 2 | (m & 48) >> 4, f = m, d = 2;
					break;
				case 2:
					r[a++] = (f & 15) << 4 | (m & 60) >> 2, f = m, d = 3;
					break;
				case 3: r[a++] = (f & 3) << 6 | m, d = 0;
			}
		}
		if (d === 1) throw Error(u);
		return a - c;
	}, r.test = function(e) {
		return /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(e);
	};
});
var MR = h((e, r) => {
	r.exports = a;
	function a() {
		this._listeners = {};
	}
	a.prototype.on = function(e, r, a) {
		return (this._listeners[e] || (this._listeners[e] = [])).push({
			fn: r,
			ctx: a || this
		}), this;
	}, a.prototype.off = function(e, r) {
		if (e === void 0) this._listeners = {};
		else if (r === void 0) this._listeners[e] = [];
		else for (var a = this._listeners[e], o = 0; o < a.length;) a[o].fn === r ? a.splice(o, 1) : ++o;
		return this;
	}, a.prototype.emit = function(e) {
		var r = this._listeners[e];
		if (r) {
			for (var a = [], o = 1; o < arguments.length;) a.push(arguments[o++]);
			for (o = 0; o < r.length;) r[o].fn.apply(r[o++].ctx, a);
		}
		return this;
	};
});
var xR = h((e, r) => {
	r.exports = a(a);
	function a(e) {
		return typeof Float32Array < `u` ? function() {
			var r = new Float32Array([-0]), a = new Uint8Array(r.buffer), o = a[3] === 128;
			function c(e, o, c) {
				r[0] = e, o[c] = a[0], o[c + 1] = a[1], o[c + 2] = a[2], o[c + 3] = a[3];
			}
			function u(e, o, c) {
				r[0] = e, o[c] = a[3], o[c + 1] = a[2], o[c + 2] = a[1], o[c + 3] = a[0];
			}
			e.writeFloatLE = o ? c : u, e.writeFloatBE = o ? u : c;
			function d(e, o) {
				return a[0] = e[o], a[1] = e[o + 1], a[2] = e[o + 2], a[3] = e[o + 3], r[0];
			}
			function f(e, o) {
				return a[3] = e[o], a[2] = e[o + 1], a[1] = e[o + 2], a[0] = e[o + 3], r[0];
			}
			e.readFloatLE = o ? d : f, e.readFloatBE = o ? f : d;
		}() : function() {
			function r(e, r, a, o) {
				var c = +(r < 0);
				if (c && (r = -r), r === 0) e(1 / r > 0 ? 0 : 2147483648, a, o);
				else if (isNaN(r)) e(2143289344, a, o);
				else if (r > 34028234663852886e22) e((c << 31 | 2139095040) >>> 0, a, o);
				else if (r < 11754943508222875e-54) e((c << 31 | Math.round(r / 1401298464324817e-60)) >>> 0, a, o);
				else {
					var u = Math.floor(Math.log(r) / Math.LN2), d = Math.round(r * 2 ** -u * 8388608) & 8388607;
					e((c << 31 | u + 127 << 23 | d) >>> 0, a, o);
				}
			}
			e.writeFloatLE = r.bind(null, o), e.writeFloatBE = r.bind(null, c);
			function a(e, r, a) {
				var o = e(r, a), c = (o >> 31) * 2 + 1, u = o >>> 23 & 255, d = o & 8388607;
				return u === 255 ? d ? NaN : 1 / 0 * c : u === 0 ? c * 1401298464324817e-60 * d : c * 2 ** (u - 150) * (d + 8388608);
			}
			e.readFloatLE = a.bind(null, u), e.readFloatBE = a.bind(null, d);
		}(), typeof Float64Array < `u` ? function() {
			var r = new Float64Array([-0]), a = new Uint8Array(r.buffer), o = a[7] === 128;
			function c(e, o, c) {
				r[0] = e, o[c] = a[0], o[c + 1] = a[1], o[c + 2] = a[2], o[c + 3] = a[3], o[c + 4] = a[4], o[c + 5] = a[5], o[c + 6] = a[6], o[c + 7] = a[7];
			}
			function u(e, o, c) {
				r[0] = e, o[c] = a[7], o[c + 1] = a[6], o[c + 2] = a[5], o[c + 3] = a[4], o[c + 4] = a[3], o[c + 5] = a[2], o[c + 6] = a[1], o[c + 7] = a[0];
			}
			e.writeDoubleLE = o ? c : u, e.writeDoubleBE = o ? u : c;
			function d(e, o) {
				return a[0] = e[o], a[1] = e[o + 1], a[2] = e[o + 2], a[3] = e[o + 3], a[4] = e[o + 4], a[5] = e[o + 5], a[6] = e[o + 6], a[7] = e[o + 7], r[0];
			}
			function f(e, o) {
				return a[7] = e[o], a[6] = e[o + 1], a[5] = e[o + 2], a[4] = e[o + 3], a[3] = e[o + 4], a[2] = e[o + 5], a[1] = e[o + 6], a[0] = e[o + 7], r[0];
			}
			e.readDoubleLE = o ? d : f, e.readDoubleBE = o ? f : d;
		}() : function() {
			function r(e, r, a, o, c, u) {
				var d = +(o < 0);
				if (d && (o = -o), o === 0) e(0, c, u + r), e(1 / o > 0 ? 0 : 2147483648, c, u + a);
				else if (isNaN(o)) e(0, c, u + r), e(2146959360, c, u + a);
				else if (o > 17976931348623157e292) e(0, c, u + r), e((d << 31 | 2146435072) >>> 0, c, u + a);
				else {
					var f;
					if (o < 22250738585072014e-324) f = o / 5e-324, e(f >>> 0, c, u + r), e((d << 31 | f / 4294967296) >>> 0, c, u + a);
					else {
						var p = Math.floor(Math.log(o) / Math.LN2);
						p === 1024 && (p = 1023), f = o * 2 ** -p, e(f * 4503599627370496 >>> 0, c, u + r), e((d << 31 | p + 1023 << 20 | f * 1048576 & 1048575) >>> 0, c, u + a);
					}
				}
			}
			e.writeDoubleLE = r.bind(null, o, 0, 4), e.writeDoubleBE = r.bind(null, c, 4, 0);
			function a(e, r, a, o, c) {
				var u = e(o, c + r), d = e(o, c + a), f = (d >> 31) * 2 + 1, p = d >>> 20 & 2047, m = 4294967296 * (d & 1048575) + u;
				return p === 2047 ? m ? NaN : 1 / 0 * f : p === 0 ? f * 5e-324 * m : f * 2 ** (p - 1075) * (m + 4503599627370496);
			}
			e.readDoubleLE = a.bind(null, u, 0, 4), e.readDoubleBE = a.bind(null, d, 4, 0);
		}(), e;
	}
	function o(e, r, a) {
		r[a] = e & 255, r[a + 1] = e >>> 8 & 255, r[a + 2] = e >>> 16 & 255, r[a + 3] = e >>> 24;
	}
	function c(e, r, a) {
		r[a] = e >>> 24, r[a + 1] = e >>> 16 & 255, r[a + 2] = e >>> 8 & 255, r[a + 3] = e & 255;
	}
	function u(e, r) {
		return (e[r] | e[r + 1] << 8 | e[r + 2] << 16 | e[r + 3] << 24) >>> 0;
	}
	function d(e, r) {
		return (e[r] << 24 | e[r + 1] << 16 | e[r + 2] << 8 | e[r + 3]) >>> 0;
	}
});
var DR = h((exports, module) => {
	module.exports = inquire;
	function inquire(moduleName) {
		try {
			var mod = eval(`quire`.replace(/^/, `re`))(moduleName);
			if (mod && (mod.length || Object.keys(mod).length)) return mod;
		} catch {}
		return null;
	}
});
var UR = h((e) => {
	var r = e;
	r.length = function(e) {
		for (var r = 0, a = 0, o = 0; o < e.length; ++o) a = e.charCodeAt(o), a < 128 ? r += 1 : a < 2048 ? r += 2 : (a & 64512) == 55296 && (e.charCodeAt(o + 1) & 64512) == 56320 ? (++o, r += 4) : r += 3;
		return r;
	}, r.read = function(e, r, a) {
		if (a - r < 1) return ``;
		for (var o = null, c = [], u = 0, d; r < a;) d = e[r++], d < 128 ? c[u++] = d : d > 191 && d < 224 ? c[u++] = (d & 31) << 6 | e[r++] & 63 : d > 239 && d < 365 ? (d = ((d & 7) << 18 | (e[r++] & 63) << 12 | (e[r++] & 63) << 6 | e[r++] & 63) - 65536, c[u++] = 55296 + (d >> 10), c[u++] = 56320 + (d & 1023)) : c[u++] = (d & 15) << 12 | (e[r++] & 63) << 6 | e[r++] & 63, u > 8191 && ((o ||= []).push(String.fromCharCode.apply(String, c)), u = 0);
		return o ? (u && o.push(String.fromCharCode.apply(String, c.slice(0, u))), o.join(``)) : String.fromCharCode.apply(String, c.slice(0, u));
	}, r.write = function(e, r, a) {
		for (var o = a, c, u, d = 0; d < e.length; ++d) c = e.charCodeAt(d), c < 128 ? r[a++] = c : c < 2048 ? (r[a++] = c >> 6 | 192, r[a++] = c & 63 | 128) : (c & 64512) == 55296 && ((u = e.charCodeAt(d + 1)) & 64512) == 56320 ? (c = 65536 + ((c & 1023) << 10) + (u & 1023), ++d, r[a++] = c >> 18 | 240, r[a++] = c >> 12 & 63 | 128, r[a++] = c >> 6 & 63 | 128, r[a++] = c & 63 | 128) : (r[a++] = c >> 12 | 224, r[a++] = c >> 6 & 63 | 128, r[a++] = c & 63 | 128);
		return a - o;
	};
});
var VR = h((e, r) => {
	r.exports = a;
	function a(e, r, a) {
		var o = a || 8192, c = o >>> 1, u = null, d = o;
		return function(a) {
			if (a < 1 || a > c) return e(a);
			d + a > o && (u = e(o), d = 0);
			var f = r.call(u, d, d += a);
			return d & 7 && (d = (d | 7) + 1), f;
		};
	}
});
var GR = h((e, r) => {
	r.exports = o;
	var a = Ze();
	function o(e, r) {
		this.lo = e >>> 0, this.hi = r >>> 0;
	}
	var c = o.zero = new o(0, 0);
	c.toNumber = function() {
		return 0;
	}, c.zzEncode = c.zzDecode = function() {
		return this;
	}, c.length = function() {
		return 1;
	};
	var u = o.zeroHash = `\0\0\0\0\0\0\0\0`;
	o.fromNumber = function(e) {
		if (e === 0) return c;
		var r = e < 0;
		r && (e = -e);
		var a = e >>> 0, u = (e - a) / 4294967296 >>> 0;
		return r && (u = ~u >>> 0, a = ~a >>> 0, ++a > 4294967295 && (a = 0, ++u > 4294967295 && (u = 0))), new o(a, u);
	}, o.from = function(e) {
		if (typeof e == `number`) return o.fromNumber(e);
		if (a.isString(e)) {
			if (a.Long) e = a.Long.fromString(e);
			else return o.fromNumber(parseInt(e, 10));
		}
		return e.low || e.high ? new o(e.low >>> 0, e.high >>> 0) : c;
	}, o.prototype.toNumber = function(e) {
		if (!e && this.hi >>> 31) {
			var r = ~this.lo + 1 >>> 0, a = ~this.hi >>> 0;
			return r || (a = a + 1 >>> 0), -(r + a * 4294967296);
		}
		return this.lo + this.hi * 4294967296;
	}, o.prototype.toLong = function(e) {
		return a.Long ? new a.Long(this.lo | 0, this.hi | 0, !!e) : {
			low: this.lo | 0,
			high: this.hi | 0,
			unsigned: !!e
		};
	};
	var d = String.prototype.charCodeAt;
	o.fromHash = function(e) {
		return e === u ? c : new o((d.call(e, 0) | d.call(e, 1) << 8 | d.call(e, 2) << 16 | d.call(e, 3) << 24) >>> 0, (d.call(e, 4) | d.call(e, 5) << 8 | d.call(e, 6) << 16 | d.call(e, 7) << 24) >>> 0);
	}, o.prototype.toHash = function() {
		return String.fromCharCode(this.lo & 255, this.lo >>> 8 & 255, this.lo >>> 16 & 255, this.lo >>> 24, this.hi & 255, this.hi >>> 8 & 255, this.hi >>> 16 & 255, this.hi >>> 24);
	}, o.prototype.zzEncode = function() {
		var e = this.hi >> 31;
		return this.hi = ((this.hi << 1 | this.lo >>> 31) ^ e) >>> 0, this.lo = (this.lo << 1 ^ e) >>> 0, this;
	}, o.prototype.zzDecode = function() {
		var e = -(this.lo & 1);
		return this.lo = ((this.lo >>> 1 | this.hi << 31) ^ e) >>> 0, this.hi = (this.hi >>> 1 ^ e) >>> 0, this;
	}, o.prototype.length = function() {
		var e = this.lo, r = (this.lo >>> 28 | this.hi << 4) >>> 0, a = this.hi >>> 24;
		return a === 0 ? r === 0 ? e < 16384 ? e < 128 ? 1 : 2 : e < 2097152 ? 3 : 4 : r < 16384 ? r < 128 ? 5 : 6 : r < 2097152 ? 7 : 8 : a < 128 ? 9 : 10;
	};
});
var Ze = h((e) => {
	var r = e;
	r.asPromise = hR(), r.base64 = OR(), r.EventEmitter = MR(), r.float = xR(), r.inquire = DR(), r.utf8 = UR(), r.pool = VR(), r.LongBits = GR(), r.isNode = !!(typeof global < `u` && global && global.process && global.process.versions && global.process.versions.node), r.global = r.isNode && global || typeof window < `u` && window || typeof self < `u` && self || e, r.emptyArray = Object.freeze ? Object.freeze([]) : [], r.emptyObject = Object.freeze ? Object.freeze({}) : {}, r.isInteger = Number.isInteger || function(e) {
		return typeof e == `number` && isFinite(e) && Math.floor(e) === e;
	}, r.isString = function(e) {
		return typeof e == `string` || e instanceof String;
	}, r.isObject = function(e) {
		return e && typeof e == `object`;
	}, r.isset = r.isSet = function(e, r) {
		var a = e[r];
		return a != null && e.hasOwnProperty(r) ? typeof a != `object` || (Array.isArray(a) ? a.length : Object.keys(a).length) > 0 : !1;
	}, r.Buffer = function() {
		try {
			var e = r.inquire(`buffer`).Buffer;
			return e.prototype.utf8Write ? e : null;
		} catch {
			return null;
		}
	}(), r._Buffer_from = null, r._Buffer_allocUnsafe = null, r.newBuffer = function(e) {
		return typeof e == `number` ? r.Buffer ? r._Buffer_allocUnsafe(e) : new r.Array(e) : r.Buffer ? r._Buffer_from(e) : typeof Uint8Array > `u` ? e : new Uint8Array(e);
	}, r.Array = typeof Uint8Array < `u` ? Uint8Array : Array, r.Long = r.global.dcodeIO && r.global.dcodeIO.Long || r.global.Long || r.inquire(`long`), r.key2Re = /^true|false|0|1$/, r.key32Re = /^-?(?:0|[1-9][0-9]*)$/, r.key64Re = /^(?:[\\x00-\\xff]{8}|-?(?:0|[1-9][0-9]*))$/, r.longToHash = function(e) {
		return e ? r.LongBits.from(e).toHash() : r.LongBits.zeroHash;
	}, r.longFromHash = function(e, a) {
		var o = r.LongBits.fromHash(e);
		return r.Long ? r.Long.fromBits(o.lo, o.hi, a) : o.toNumber(!!a);
	};
	function a(e, r, a) {
		for (var o = Object.keys(r), c = 0; c < o.length; ++c) e[o[c]] !== void 0 && a || (e[o[c]] = r[o[c]]);
		return e;
	}
	r.merge = a, r.lcFirst = function(e) {
		return e.charAt(0).toLowerCase() + e.substring(1);
	};
	function o(e) {
		function r(e, o) {
			if (!(this instanceof r)) return new r(e, o);
			Object.defineProperty(this, "message", { get: function() {
				return e;
			} }), Error.captureStackTrace ? Error.captureStackTrace(this, r) : Object.defineProperty(this, "stack", { value: Error().stack || `` }), o && a(this, o);
		}
		return r.prototype = Object.create(Error.prototype, {
			constructor: {
				value: r,
				writable: !0,
				enumerable: !1,
				configurable: !0
			},
			name: {
				get: function() {
					return e;
				},
				set: void 0,
				enumerable: !1,
				configurable: !0
			},
			toString: {
				value: function() {
					return this.name + `: ` + this.message;
				},
				writable: !0,
				enumerable: !1,
				configurable: !0
			}
		}), r;
	}
	r.newError = o, r.ProtocolError = o(`ProtocolError`), r.oneOfGetter = function(e) {
		for (var r = {}, a = 0; a < e.length; ++a) r[e[a]] = 1;
		return function() {
			for (var e = Object.keys(this), a = e.length - 1; a > -1; --a) if (r[e[a]] === 1 && this[e[a]] !== void 0 && this[e[a]] !== null) return e[a];
		};
	}, r.oneOfSetter = function(e) {
		return function(r) {
			for (var a = 0; a < e.length; ++a) e[a] !== r && delete this[e[a]];
		};
	}, r.toJSONOptions = {
		longs: String,
		enums: String,
		bytes: String,
		json: !0
	}, r._configure = function() {
		var e = r.Buffer;
		e ? (r._Buffer_from = e.from !== Uint8Array.from && e.from || function(r, a) {
			return new e(r, a);
		}, r._Buffer_allocUnsafe = e.allocUnsafe || function(r) {
			return new e(r);
		}) : r._Buffer_from = r._Buffer_allocUnsafe = null;
	};
});
var bu = h((e, r) => {
	r.exports = h;
	var a = Ze(), o, c = a.LongBits, u = a.base64, d = a.utf8;
	function f(e, r, a) {
		this.fn = e, this.len = r, this.next = void 0, this.val = a;
	}
	function p() {}
	function m(e) {
		this.head = e.head, this.tail = e.tail, this.len = e.len, this.next = e.states;
	}
	function h() {
		this.len = 0, this.head = new f(p, 0, 0), this.tail = this.head, this.states = null;
	}
	var g = function() {
		return a.Buffer ? function() {
			return (h.create = function() {
				return new o();
			})();
		} : function() {
			return new h();
		};
	};
	h.create = g(), h.alloc = function(e) {
		return new a.Array(e);
	}, a.Array !== Array && (h.alloc = a.pool(h.alloc, a.Array.prototype.subarray)), h.prototype._push = function(e, r, a) {
		return this.tail = this.tail.next = new f(e, r, a), this.len += r, this;
	};
	function _(e, r, a) {
		r[a] = e & 255;
	}
	function v(e, r, a) {
		for (; e > 127;) r[a++] = e & 127 | 128, e >>>= 7;
		r[a] = e;
	}
	function y(e, r) {
		this.len = e, this.next = void 0, this.val = r;
	}
	y.prototype = Object.create(f.prototype), y.prototype.fn = v, h.prototype.uint32 = function(e) {
		return this.len += (this.tail = this.tail.next = new y((e >>>= 0) < 128 ? 1 : e < 16384 ? 2 : e < 2097152 ? 3 : e < 268435456 ? 4 : 5, e)).len, this;
	}, h.prototype.int32 = function(e) {
		return e < 0 ? this._push(b, 10, c.fromNumber(e)) : this.uint32(e);
	}, h.prototype.sint32 = function(e) {
		return this.uint32((e << 1 ^ e >> 31) >>> 0);
	};
	function b(e, r, a) {
		for (; e.hi;) r[a++] = e.lo & 127 | 128, e.lo = (e.lo >>> 7 | e.hi << 25) >>> 0, e.hi >>>= 7;
		for (; e.lo > 127;) r[a++] = e.lo & 127 | 128, e.lo >>>= 7;
		r[a++] = e.lo;
	}
	h.prototype.uint64 = function(e) {
		var r = c.from(e);
		return this._push(b, r.length(), r);
	}, h.prototype.int64 = h.prototype.uint64, h.prototype.sint64 = function(e) {
		var r = c.from(e).zzEncode();
		return this._push(b, r.length(), r);
	}, h.prototype.bool = function(e) {
		return this._push(_, 1, +!!e);
	};
	function S(e, r, a) {
		r[a] = e & 255, r[a + 1] = e >>> 8 & 255, r[a + 2] = e >>> 16 & 255, r[a + 3] = e >>> 24;
	}
	h.prototype.fixed32 = function(e) {
		return this._push(S, 4, e >>> 0);
	}, h.prototype.sfixed32 = h.prototype.fixed32, h.prototype.fixed64 = function(e) {
		var r = c.from(e);
		return this._push(S, 4, r.lo)._push(S, 4, r.hi);
	}, h.prototype.sfixed64 = h.prototype.fixed64, h.prototype.float = function(e) {
		return this._push(a.float.writeFloatLE, 4, e);
	}, h.prototype.double = function(e) {
		return this._push(a.float.writeDoubleLE, 8, e);
	};
	var C = a.Array.prototype.set ? function(e, r, a) {
		r.set(e, a);
	} : function(e, r, a) {
		for (var o = 0; o < e.length; ++o) r[a + o] = e[o];
	};
	h.prototype.bytes = function(e) {
		var r = e.length >>> 0;
		if (!r) return this._push(_, 1, 0);
		if (a.isString(e)) {
			var o = h.alloc(r = u.length(e));
			u.decode(e, o, 0), e = o;
		}
		return this.uint32(r)._push(C, r, e);
	}, h.prototype.string = function(e) {
		var r = d.length(e);
		return r ? this.uint32(r)._push(d.write, r, e) : this._push(_, 1, 0);
	}, h.prototype.fork = function() {
		return this.states = new m(this), this.head = this.tail = new f(p, 0, 0), this.len = 0, this;
	}, h.prototype.reset = function() {
		return this.states ? (this.head = this.states.head, this.tail = this.states.tail, this.len = this.states.len, this.states = this.states.next) : (this.head = this.tail = new f(p, 0, 0), this.len = 0), this;
	}, h.prototype.ldelim = function() {
		var e = this.head, r = this.tail, a = this.len;
		return this.reset().uint32(a), a && (this.tail.next = e.next, this.tail = r, this.len += a), this;
	}, h.prototype.finish = function() {
		for (var e = this.head.next, r = this.constructor.alloc(this.len), a = 0; e;) e.fn(e.val, r, a), a += e.len, e = e.next;
		return r;
	}, h._configure = function(e) {
		o = e, h.create = g(), o._configure();
	};
});
var WR = h((e, r) => {
	r.exports = c;
	var a = bu();
	(c.prototype = Object.create(a.prototype)).constructor = c;
	var o = Ze();
	function c() {
		a.call(this);
	}
	c._configure = function() {
		c.alloc = o._Buffer_allocUnsafe, c.writeBytesBuffer = o.Buffer && o.Buffer.prototype instanceof Uint8Array && o.Buffer.prototype.set.name === `set` ? function(e, r, a) {
			r.set(e, a);
		} : function(e, r, a) {
			if (e.copy) e.copy(r, a, 0, e.length);
			else for (var o = 0; o < e.length;) r[a++] = e[o++];
		};
	}, c.prototype.bytes = function(e) {
		o.isString(e) && (e = o._Buffer_from(e, `base64`));
		var r = e.length >>> 0;
		return this.uint32(r), r && this._push(c.writeBytesBuffer, r, e), this;
	};
	function u(e, r, a) {
		e.length < 40 ? o.utf8.write(e, r, a) : r.utf8Write ? r.utf8Write(e, a) : r.write(e, a);
	}
	c.prototype.string = function(e) {
		var r = o.Buffer.byteLength(e);
		return this.uint32(r), r && this._push(u, r, e), this;
	}, c._configure();
});
var Du = h((e, r) => {
	r.exports = f;
	var a = Ze(), o, c = a.LongBits, u = a.utf8;
	function d(e, r) {
		return RangeError(`index out of range: ` + e.pos + ` + ` + (r || 1) + ` > ` + e.len);
	}
	function f(e) {
		this.buf = e, this.pos = 0, this.len = e.length;
	}
	var p = typeof Uint8Array < `u` ? function(e) {
		if (e instanceof Uint8Array || Array.isArray(e)) return new f(e);
		throw Error(`illegal buffer`);
	} : function(e) {
		if (Array.isArray(e)) return new f(e);
		throw Error(`illegal buffer`);
	}, m = function() {
		return a.Buffer ? function(e) {
			return (f.create = function(e) {
				return a.Buffer.isBuffer(e) ? new o(e) : p(e);
			})(e);
		} : p;
	};
	f.create = m(), f.prototype._slice = a.Array.prototype.subarray || a.Array.prototype.slice, f.prototype.uint32 = function() {
		var e = 4294967295;
		return function() {
			if (e = (this.buf[this.pos] & 127) >>> 0, this.buf[this.pos++] < 128 || (e = (e | (this.buf[this.pos] & 127) << 7) >>> 0, this.buf[this.pos++] < 128) || (e = (e | (this.buf[this.pos] & 127) << 14) >>> 0, this.buf[this.pos++] < 128) || (e = (e | (this.buf[this.pos] & 127) << 21) >>> 0, this.buf[this.pos++] < 128) || (e = (e | (this.buf[this.pos] & 15) << 28) >>> 0, this.buf[this.pos++] < 128)) return e;
			if ((this.pos += 5) > this.len) throw this.pos = this.len, d(this, 10);
			return e;
		};
	}(), f.prototype.int32 = function() {
		return this.uint32() | 0;
	}, f.prototype.sint32 = function() {
		var e = this.uint32();
		return e >>> 1 ^ -(e & 1);
	};
	function h() {
		var e = new c(0, 0), r = 0;
		if (this.len - this.pos > 4) {
			for (; r < 4; ++r) if (e.lo = (e.lo | (this.buf[this.pos] & 127) << r * 7) >>> 0, this.buf[this.pos++] < 128) return e;
			if (e.lo = (e.lo | (this.buf[this.pos] & 127) << 28) >>> 0, e.hi = (e.hi | (this.buf[this.pos] & 127) >> 4) >>> 0, this.buf[this.pos++] < 128) return e;
			r = 0;
		} else {
			for (; r < 3; ++r) {
				if (this.pos >= this.len) throw d(this);
				if (e.lo = (e.lo | (this.buf[this.pos] & 127) << r * 7) >>> 0, this.buf[this.pos++] < 128) return e;
			}
			return e.lo = (e.lo | (this.buf[this.pos++] & 127) << r * 7) >>> 0, e;
		}
		if (this.len - this.pos > 4) {
			for (; r < 5; ++r) if (e.hi = (e.hi | (this.buf[this.pos] & 127) << r * 7 + 3) >>> 0, this.buf[this.pos++] < 128) return e;
		} else for (; r < 5; ++r) {
			if (this.pos >= this.len) throw d(this);
			if (e.hi = (e.hi | (this.buf[this.pos] & 127) << r * 7 + 3) >>> 0, this.buf[this.pos++] < 128) return e;
		}
		throw Error(`invalid varint encoding`);
	}
	f.prototype.bool = function() {
		return this.uint32() !== 0;
	};
	function g(e, r) {
		return (e[r - 4] | e[r - 3] << 8 | e[r - 2] << 16 | e[r - 1] << 24) >>> 0;
	}
	f.prototype.fixed32 = function() {
		if (this.pos + 4 > this.len) throw d(this, 4);
		return g(this.buf, this.pos += 4);
	}, f.prototype.sfixed32 = function() {
		if (this.pos + 4 > this.len) throw d(this, 4);
		return g(this.buf, this.pos += 4) | 0;
	};
	function _() {
		if (this.pos + 8 > this.len) throw d(this, 8);
		return new c(g(this.buf, this.pos += 4), g(this.buf, this.pos += 4));
	}
	f.prototype.float = function() {
		if (this.pos + 4 > this.len) throw d(this, 4);
		var e = a.float.readFloatLE(this.buf, this.pos);
		return this.pos += 4, e;
	}, f.prototype.double = function() {
		if (this.pos + 8 > this.len) throw d(this, 4);
		var e = a.float.readDoubleLE(this.buf, this.pos);
		return this.pos += 8, e;
	}, f.prototype.bytes = function() {
		var e = this.uint32(), r = this.pos, o = this.pos + e;
		if (o > this.len) throw d(this, e);
		if (this.pos += e, Array.isArray(this.buf)) return this.buf.slice(r, o);
		if (r === o) {
			var c = a.Buffer;
			return c ? c.alloc(0) : new this.buf.constructor(0);
		}
		return this._slice.call(this.buf, r, o);
	}, f.prototype.string = function() {
		var e = this.bytes();
		return u.read(e, 0, e.length);
	}, f.prototype.skip = function(e) {
		if (typeof e == `number`) {
			if (this.pos + e > this.len) throw d(this, e);
			this.pos += e;
		} else do
			if (this.pos >= this.len) throw d(this);
		while (this.buf[this.pos++] & 128);
		return this;
	}, f.prototype.skipType = function(e) {
		switch (e) {
			case 0:
				this.skip();
				break;
			case 1:
				this.skip(8);
				break;
			case 2:
				this.skip(this.uint32());
				break;
			case 3:
				for (; (e = this.uint32() & 7) != 4;) this.skipType(e);
				break;
			case 5:
				this.skip(4);
				break;
			default: throw Error(`invalid wire type ` + e + ` at offset ` + this.pos);
		}
		return this;
	}, f._configure = function(e) {
		o = e, f.create = m(), o._configure();
		var r = a.Long ? `toLong` : `toNumber`;
		a.merge(f.prototype, {
			int64: function() {
				return h.call(this)[r](!1);
			},
			uint64: function() {
				return h.call(this)[r](!0);
			},
			sint64: function() {
				return h.call(this).zzDecode()[r](!1);
			},
			fixed64: function() {
				return _.call(this)[r](!0);
			},
			sfixed64: function() {
				return _.call(this)[r](!1);
			}
		});
	};
});
var nO = h((e, r) => {
	r.exports = c;
	var a = Du();
	(c.prototype = Object.create(a.prototype)).constructor = c;
	var o = Ze();
	function c(e) {
		a.call(this, e);
	}
	c._configure = function() {
		o.Buffer && (c.prototype._slice = o.Buffer.prototype.slice);
	}, c.prototype.string = function() {
		var e = this.uint32();
		return this.buf.utf8Slice ? this.buf.utf8Slice(this.pos, this.pos = Math.min(this.pos + e, this.len)) : this.buf.toString(`utf-8`, this.pos, this.pos = Math.min(this.pos + e, this.len));
	}, c._configure();
});
var sO = h((e, r) => {
	r.exports = o;
	var a = Ze();
	(o.prototype = Object.create(a.EventEmitter.prototype)).constructor = o;
	function o(e, r, o) {
		if (typeof e != `function`) throw TypeError(`rpcImpl must be a function`);
		a.EventEmitter.call(this), this.rpcImpl = e, this.requestDelimited = !!r, this.responseDelimited = !!o;
	}
	o.prototype.rpcCall = function e(r, o, c, u, d) {
		if (!u) throw TypeError(`request must be specified`);
		var f = this;
		if (!d) return a.asPromise(e, f, r, o, c, u);
		if (!f.rpcImpl) setTimeout(function() {
			d(Error(`already ended`));
		}, 0);
		else try {
			return f.rpcImpl(r, o[f.requestDelimited ? `encodeDelimited` : `encode`](u).finish(), function(e, a) {
				if (e) return f.emit(`error`, e, r), d(e);
				if (a === null) f.end(!0);
				else {
					if (!(a instanceof c)) try {
						a = c[f.responseDelimited ? `decodeDelimited` : `decode`](a);
					} catch (e) {
						return f.emit(`error`, e, r), d(e);
					}
					return f.emit(`data`, a, r), d(null, a);
				}
			});
		} catch (e) {
			f.emit(`error`, e, r), setTimeout(function() {
				d(e);
			}, 0);
			return;
		}
	}, o.prototype.end = function(e) {
		return this.rpcImpl && (e || this.rpcImpl(null, null, null), this.rpcImpl = null, this.emit(`end`).off()), this;
	};
});
var aO = h((e) => {
	var r = e;
	r.Service = sO();
});
var uO = h((e, r) => {
	r.exports = {};
});
var EO = h((e) => {
	var r = e;
	r.build = `minimal`, r.Writer = bu(), r.BufferWriter = WR(), r.Reader = Du(), r.BufferReader = nO(), r.util = Ze(), r.rpc = aO(), r.roots = uO(), r.configure = a;
	function a() {
		r.util._configure(), r.Writer._configure(r.BufferWriter), r.Reader._configure(r.BufferReader);
	}
	a();
});
var pO = h((e, r) => {
	r.exports = EO();
});
var D = y$1(Zf(), 1);
S(), Ye();
var LO = y$1(Jh(), 1);
var Or = y$1(Ur(), 1);
var IO = y$1(mm(), 1);
var bO = y$1(Ig(), 1);
var yO = y$1(xg(), 1);
var _n = y$1(N(), 1);
S();
var tH = Symbol.for(`@vercel/request-context`);
function Se() {
	return globalThis[tH]?.get();
}
var Dg = `http.method`;
var vg = `http.url`;
var zs = `http.host`;
var Ug = `http.scheme`;
var lu = `http.status_code`;
var wg = `http.user_agent`;
var Eu = `http.response_content_length_uncompressed`;
var Vg = `net.peer.port`;
var Bg = `net.peer.name`;
var Gg = `cloud.region`;
var Hg = `deployment.environment.name`;
var Fg = `deployment.id`;
var qg = `cloud.provider`;
var jg = `process.runtime.name`;
var kg = `vcs.ref.head.name`;
var Yg = `vcs.ref.head.revision`;
var $g = `vcs.repository.name`;
var Kg = `vcs.repository.ref.revision`;
var Wg = `service.name`;
var zg = `service.version`;
function Tu(e) {
	return Object.fromEntries(Object.entries(e).filter(([e, r]) => r !== void 0));
}
function Qg({ attributes: e, env: r = process.env, runtime: a, serviceName: o }) {
	let c = r.VERCEL_ENV, u = r.VERCEL_DEPLOYMENT_ID, d = r.VERCEL_GIT_COMMIT_SHA, f = r.VERCEL_REGION, p = r.VERCEL_GIT_COMMIT_REF, m = r.VERCEL_GIT_REPO_SLUG;
	return Tu({
		[Wg]: o,
		"node.ci": r.CI ? !0 : void 0,
		"node.env": r.NODE_ENV,
		[Hg]: c,
		env: c,
		[qg]: `vercel`,
		[Gg]: f,
		"vercel.region": f,
		[jg]: a,
		"vercel.runtime": a,
		[kg]: p,
		[Yg]: d,
		[$g]: m,
		[Kg]: d,
		"vercel.sha": d,
		"vercel.host": r.VERCEL_URL || void 0,
		"vercel.branch_host": r.VERCEL_BRANCH_URL || void 0,
		[Fg]: u,
		"vercel.deployment_id": u,
		[zg]: u,
		"vercel.project_id": r.VERCEL_PROJECT_ID || void 0,
		...e
	});
}
function Jg(e) {
	return e ? e.split(`::`).at(-1) : void 0;
}
function Zg(e = Se(), r) {
	if (!e) return;
	let a = r ? nH(r, e.headers) : void 0;
	return Tu({
		[zs]: e.headers.host,
		[wg]: e.headers[`user-agent`],
		"http.referer": e.headers.referer,
		"vercel.request_id": Jg(e.headers[`x-vercel-id`]),
		"vercel.matched_path": e.headers[`x-matched-path`],
		"vercel.edge_region": process.env.VERCEL_REGION,
		...a
	});
}
var rH = {
	keys(e) {
		return [];
	},
	get(e, r) {
		return e[r.toLocaleLowerCase()];
	}
};
function nH(e, r) {
	if (typeof e == `function`) return e(r, rH);
	let a = {};
	for (let [o, c] of Object.entries(e)) {
		let e = r[c.toLocaleLowerCase()];
		e !== void 0 && (a[o] = e);
	}
	return a;
}
S();
function dr(e) {
	return (e & x.TraceFlags.SAMPLED) !== 0;
}
S();
var oH = 2 ** 31 - 1;
function rn(e, r) {
	if (e === void 0) return;
	let a = typeof e == `string` ? Number(e) : e;
	if (Number.isFinite(a) && a > 0) return Math.min(a, oH);
	x.diag.warn(`@vercel/otel: ignoring invalid ${r}: ${String(e)}`);
}
var sH = 1e4;
var Xs = class {
	constructor(e, r, a) {
		this.processors = e, this.attributesFromHeaders = r, this.rootSpanIds = /* @__PURE__ */ new Map(), this.waitSpanEnd = /* @__PURE__ */ new Map(), this.flushTimeoutMillis = rn(a, `flushTimeoutMillis`) ?? sH;
	}
	forceFlush() {
		return Promise.all(this.processors.map((e) => e.forceFlush().catch((e) => {
			x.diag.error(`@vercel/otel: forceFlush failed:`, e);
		}))).then(() => {});
	}
	forceFlushWithTimeout(e) {
		let r;
		return Promise.race([this.forceFlush(), new Promise((a) => {
			r = setTimeout(() => {
				x.diag.warn(`@vercel/otel: forceFlush did not complete within ${e}ms, giving up`), a();
			}, e);
		})]).finally(() => {
			clearTimeout(r);
		});
	}
	shutdown() {
		return Promise.all(this.processors.map((e) => e.shutdown().catch(() => {}))).then(() => {});
	}
	onStart(e, r) {
		let { traceId: a, spanId: o, traceFlags: c } = e.spanContext(), u = !e.parentSpanContext?.spanId || !this.rootSpanIds.has(a);
		if (u ? this.rootSpanIds.set(a, {
			rootSpanId: o,
			open: []
		}) : this.rootSpanIds.get(a)?.open.push(e), u && dr(c)) {
			let r = Se(), o = Zg(r, this.attributesFromHeaders);
			o && e.setAttributes(o), r && r.waitUntil(async () => {
				if (this.rootSpanIds.has(a)) {
					let e = new Promise((e) => {
						this.waitSpanEnd.set(a, e);
					}), r;
					await Promise.race([e, new Promise((e) => {
						r = setTimeout(() => {
							this.waitSpanEnd.delete(a), e(void 0);
						}, 50);
					})]), r && clearTimeout(r);
				}
				return this.forceFlushWithTimeout(this.flushTimeoutMillis);
			});
		}
		for (let a of this.processors) a.onStart(e, r);
	}
	onEnding(e) {
		for (let r of this.processors) r.onEnding?.(e);
	}
	onEnd(e) {
		let { traceId: r, spanId: a, traceFlags: o } = e.spanContext(), c = dr(o), u = this.rootSpanIds.get(r), d = u?.rootSpanId === a;
		if (c) {
			let r = aH(e);
			r && Object.assign(e.attributes, r);
		}
		if (d) {
			if (this.rootSpanIds.delete(r), u.open.length > 0) {
				for (let e of u.open) if (!e.ended && e.spanContext().spanId !== a) try {
					e.end();
				} catch (e) {
					x.diag.error(`@vercel/otel: onEnd failed:`, e);
				}
			}
		} else if (u) for (let e = 0; e < u.open.length; e++) u.open[e]?.spanContext().spanId === a && u.open.splice(e, 1);
		for (let r of this.processors) r.onEnd(e);
		if (d) {
			let e = this.waitSpanEnd.get(r);
			e && (this.waitSpanEnd.delete(r), e());
		}
	}
};
var iH = {
	[x.SpanKind.INTERNAL]: `internal`,
	[x.SpanKind.SERVER]: `server`,
	[x.SpanKind.CLIENT]: `client`,
	[x.SpanKind.PRODUCER]: `producer`,
	[x.SpanKind.CONSUMER]: `consumer`
};
function aH(e) {
	let { kind: r, attributes: a } = e, { "operation.name": o, "resource.name": c, "span.type": u, "next.span_type": d, "http.method": f, "http.route": p } = a;
	if (o) return;
	let m = c ?? (f && typeof f == `string` && p && typeof p == `string` ? `${f} ${p}` : p);
	if (e.kind === x.SpanKind.SERVER && f && p && typeof f == `string` && typeof p == `string`) return {
		"operation.name": `web.request`,
		"resource.name": m
	};
	let h = e.instrumentationScope.name, g = d ?? u;
	if (g && typeof g == `string`) {
		let e = eR(h, g);
		return p ? {
			"operation.name": e,
			"resource.name": m
		} : { "operation.name": e };
	}
	return { "operation.name": eR(h, r === x.SpanKind.INTERNAL ? `` : iH[r]) };
}
function eR(e, r) {
	if (!e) return r;
	let a = e.replace(/[ @./]/g, `_`);
	return a.startsWith(`_`) && (a = a.slice(1)), r ? `${a}.${r}` : a;
}
var AR = y$1(mu(), 1);
S();
function re(e) {
	let r = process.env[e];
	if (r && r.trim() !== ``) return r;
}
function pR(e) {
	return re(e)?.split(`,`).map((e) => e.trim()).filter((e) => e !== ``);
}
function dR(e, r, a, o, c) {
	let u;
	try {
		u = p$1(`node:http`);
	} catch (e) {
		return Promise.reject(e);
	}
	return new Promise((d, f) => {
		let p = (e) => {
			f(c.aborted ? c.reason : e);
		}, m = (e) => {
			let r = () => {
				clearTimeout(a), p(c.reason);
			}, a = setTimeout(() => {
				c.removeEventListener(`abort`, r), h();
			}, e * 1e3);
			c.addEventListener(`abort`, r, { once: !0 });
		}, h = () => {
			let f = u.request(r, {
				socketPath: e,
				method: `POST`,
				headers: o,
				signal: c,
				agent: !1
			}, (e) => {
				e.on(`error`, p), e.on(`end`, () => {
					let r = e.statusCode ?? 0;
					r === 429 && !c.aborted ? m(RH(e.headers[`retry-after`])) : r >= 200 && r < 300 ? d(r) : p(Error(`OTLP export failed with status ${r}`));
				}), e.resume();
			});
			f.on(`error`, p), f.end(a);
		};
		h();
	});
}
function RH(e) {
	let r = Number(e);
	return e && r >= 0 ? r : 1;
}
var OH = 1e4;
var Sr = class {
	constructor(e = {}) {
		this._shutdownOnce = { isCalled: !1 }, this._sendingPromises = [], this.url = e.url || this.getDefaultUrl(e), this.socketPath = e.socketPath, this.timeoutMillis = rn(e.timeoutMillis, `timeoutMillis`) ?? SR(`OTEL_EXPORTER_OTLP_TRACES_TIMEOUT`) ?? SR(`OTEL_EXPORTER_OTLP_TIMEOUT`) ?? OH, e.headers && (this._headers = e.headers), this.onInit();
	}
	onShutdown() {
		x.diag.debug(`@vercel/otel/otlp: onShutdown`);
	}
	onInit() {
		x.diag.debug(`@vercel/otel/otlp: onInit`);
	}
	export(e, r) {
		this.send(e, () => r({ code: 0 }), (e) => r({
			code: 1,
			error: e
		}));
	}
	async forceFlush() {
		await Promise.all(this._sendingPromises);
	}
	async shutdown() {
		this._shutdownOnce.isCalled = !0, this.onShutdown(), await this.forceFlush();
	}
	send(e, r, a) {
		if (this._shutdownOnce.isCalled) {
			x.diag.debug(`@vercel/otel/otlp: Shutdown already started. Cannot send objects`), a(Error(`Exporter has been shut down`));
			return;
		}
		let o, c, u;
		try {
			({body: o, contentType: c, headers: u} = this.toMessage(this.convert(e)));
		} catch (e) {
			x.diag.warn(`@vercel/otel/otlp: failed to serialize spans`, e), a(e instanceof Error ? e : Error(String(e)));
			return;
		}
		let d = new AbortController(), f = setTimeout(() => {
			d.abort(Error(`Export timed out after ${this.timeoutMillis}ms`));
		}, this.timeoutMillis), p = {
			...this._headers,
			...u,
			"Content-Type": c,
			"User-Agent": `OTel-OTLP-Exporter-JavaScript/0.46.0`
		}, m = (this.socketPath ? dR(this.socketPath, this.url, o, p, d.signal) : fetch(this.url, {
			method: `POST`,
			body: o,
			headers: p,
			signal: d.signal,
			next: { internal: !0 }
		}).then((e) => (e.arrayBuffer().catch(() => {}), e.status))).then((e) => {
			x.diag.debug(`@vercel/otel/otlp: onSuccess`, e), r();
		}).catch((e) => {
			x.diag.error(`@vercel/otel/otlp: onError`, e), a(e);
		}).finally(() => {
			clearTimeout(f);
			let e = this._sendingPromises.indexOf(m);
			this._sendingPromises.splice(e, 1);
		});
		this._sendingPromises.push(m);
	}
};
function SR(e) {
	return rn(re(e), e);
}
var PH = `v1/traces`;
var MH = `http://localhost:4318/${PH}`;
function Zs(e) {
	return typeof e.url == `string` ? e.url : MH;
}
var Ar = class {
	constructor(e = {}) {
		this.impl = new gu(e);
	}
	export(e, r) {
		this.impl.export(e, r);
	}
	shutdown() {
		return this.impl.shutdown();
	}
	forceFlush() {
		return this.impl.forceFlush();
	}
};
var gu = class extends Sr {
	convert(e) {
		return e;
	}
	toMessage(e) {
		let r = AR.JsonTraceSerializer.serializeRequest(e);
		return {
			body: new TextDecoder().decode(r),
			contentType: `application/json`
		};
	}
	getDefaultUrl(e) {
		return Zs(e);
	}
};
var fO = y$1(hu(), 1);
var dO = y$1(pO(), 1);
function SO(e) {
	let r = new dO.Writer();
	return UH(e, r), r.finish();
}
function UH(e, r) {
	if (e.resourceSpans != null && e.resourceSpans.length) for (let a = 0; a < e.resourceSpans.length; ++a) wH(e.resourceSpans[a], r.uint32(10).fork()).ldelim();
	return r;
}
function wH(e, r) {
	if (e.resource != null && VH(e.resource, r.uint32(10).fork()).ldelim(), e.scopeSpans != null && e.scopeSpans.length) for (let a = 0; a < e.scopeSpans.length; ++a) BH(e.scopeSpans[a], r.uint32(18).fork()).ldelim();
	return e.schemaUrl != null && r.uint32(26).string(e.schemaUrl), r;
}
function VH(e, r) {
	if (e.attributes != null && e.attributes.length) for (let a = 0; a < e.attributes.length; ++a) hr(e.attributes[a], r.uint32(10).fork()).ldelim();
	return e.droppedAttributesCount != null && r.uint32(16).uint32(e.droppedAttributesCount), r;
}
function BH(e, r) {
	if (e.scope != null && FH(e.scope, r.uint32(10).fork()).ldelim(), e.spans != null && e.spans.length) for (let a = 0; a < e.spans.length; ++a) qH(e.spans[a], r.uint32(18).fork()).ldelim();
	return e.schemaUrl != null && r.uint32(26).string(e.schemaUrl), r;
}
function hr(e, r) {
	return e.key != null && r.uint32(10).string(e.key), e.value != null && AO(e.value, r.uint32(18).fork()).ldelim(), r;
}
function AO(e, r) {
	return e.stringValue != null && r.uint32(10).string(e.stringValue), e.boolValue != null && r.uint32(16).bool(e.boolValue), e.intValue != null && r.uint32(24).int64(e.intValue), e.doubleValue != null && r.uint32(33).double(e.doubleValue), e.arrayValue != null && GH(e.arrayValue, r.uint32(42).fork()).ldelim(), e.kvlistValue != null && HH(e.kvlistValue, r.uint32(50).fork()).ldelim(), e.bytesValue != null && r.uint32(58).bytes(e.bytesValue), r;
}
function GH(e, r) {
	if (e.values != null && e.values.length) for (let a = 0; a < e.values.length; ++a) AO(e.values[a], r.uint32(10).fork()).ldelim();
	return r;
}
function HH(e, r) {
	if (e.values != null && e.values.length) for (let a = 0; a < e.values.length; ++a) hr(e.values[a], r.uint32(10).fork()).ldelim();
	return r;
}
function FH(e, r) {
	if (e.name != null && r.uint32(10).string(e.name), e.version != null && r.uint32(18).string(e.version), e.attributes != null && e.attributes.length) for (let a = 0; a < e.attributes.length; ++a) hr(e.attributes[a], r.uint32(26).fork()).ldelim();
	return e.droppedAttributesCount != null && r.uint32(32).uint32(e.droppedAttributesCount), r;
}
function qH(e, r) {
	if (e.traceId != null && r.uint32(10).bytes(e.traceId), e.spanId != null && r.uint32(18).bytes(e.spanId), e.traceState != null && r.uint32(26).string(e.traceState), e.parentSpanId != null && r.uint32(34).bytes(e.parentSpanId), e.name != null && r.uint32(42).string(e.name), e.kind != null && r.uint32(48).int32(e.kind), e.startTimeUnixNano != null && r.uint32(57).fixed64(e.startTimeUnixNano), e.endTimeUnixNano != null && r.uint32(65).fixed64(e.endTimeUnixNano), e.attributes != null && e.attributes.length) for (let a = 0; a < e.attributes.length; ++a) hr(e.attributes[a], r.uint32(74).fork()).ldelim();
	if (e.droppedAttributesCount != null && r.uint32(80).uint32(e.droppedAttributesCount), e.events != null && e.events.length) for (let a = 0; a < e.events.length; ++a) kH(e.events[a], r.uint32(90).fork()).ldelim();
	if (e.droppedEventsCount != null && r.uint32(96).uint32(e.droppedEventsCount), e.links != null && e.links.length) for (let a = 0; a < e.links.length; ++a) YH(e.links[a], r.uint32(106).fork()).ldelim();
	return e.droppedLinksCount != null && r.uint32(112).uint32(e.droppedLinksCount), e.status != null && jH(e.status, r.uint32(122).fork()).ldelim(), r;
}
function jH(e, r) {
	return e.message != null && r.uint32(18).string(e.message), e.code != null && r.uint32(24).int32(e.code), r;
}
function kH(e, r) {
	if (e.timeUnixNano != null && r.uint32(9).fixed64(e.timeUnixNano), e.name != null && r.uint32(18).string(e.name), e.attributes != null && e.attributes.length) for (let a = 0; a < e.attributes.length; ++a) hr(e.attributes[a], r.uint32(26).fork()).ldelim();
	return e.droppedAttributesCount != null && r.uint32(32).uint32(e.droppedAttributesCount), r;
}
function YH(e, r) {
	if (e.traceId != null && r.uint32(10).bytes(e.traceId), e.spanId != null && r.uint32(18).bytes(e.spanId), e.traceState != null && r.uint32(26).string(e.traceState), e.attributes != null && e.attributes.length) for (let a = 0; a < e.attributes.length; ++a) hr(e.attributes[a], r.uint32(34).fork()).ldelim();
	return e.droppedAttributesCount != null && r.uint32(40).uint32(e.droppedAttributesCount), r;
}
var tt = class {
	constructor(e = {}) {
		this.impl = new Uu(e);
	}
	export(e, r) {
		this.impl.export(e, r);
	}
	shutdown() {
		return this.impl.shutdown();
	}
	forceFlush() {
		return this.impl.forceFlush();
	}
};
var Uu = class extends Sr {
	convert(e) {
		return (0, fO.createExportTraceServiceRequest)(e);
	}
	toMessage(e) {
		return {
			body: SO(e),
			contentType: `application/x-protobuf`,
			headers: { accept: `application/x-protobuf` }
		};
	}
	getDefaultUrl(e) {
		return Zs(e);
	}
};
S();
function hO(e, r) {
	return e.replace(/\{(?<temp1>[^{}]+)\}/g, (e, a) => {
		let o = r[a];
		return o === void 0 ? e : String(o);
	});
}
var mr = class {
	constructor(e = {}) {
		this.instrumentationName = `@vercel/otel/fetch`, this.instrumentationVersion = `1.0.0`, this.config = e;
	}
	getConfig() {
		return this.config;
	}
	setConfig() {}
	setTracerProvider(e) {
		this.tracerProvider = e;
	}
	setMeterProvider() {}
	shouldIgnore(e, r) {
		let a = this.config.ignoreUrls ?? [];
		if (r?.opentelemetry?.ignore !== void 0) return r.opentelemetry.ignore;
		if (a.length === 0) return !1;
		let o = e.toString();
		return a.some((e) => typeof e == `string` ? e === `*` || o.startsWith(e) : e.test(o));
	}
	shouldPropagate(e, r) {
		let a = process.env.VERCEL_URL || null, o = process.env.VERCEL_BRANCH_URL || null, c = this.config.propagateContextUrls ?? [], u = this.config.dontPropagateContextUrls ?? [];
		if (r?.opentelemetry?.propagateContext) return r.opentelemetry.propagateContext;
		let d = e.toString();
		return u.length > 0 && u.some((e) => typeof e == `string` ? e === `*` || d.startsWith(e) : e.test(d)) ? !1 : a && e.protocol === `https:` && (e.host === a || e.host === o || e.host === Se()?.headers.host) || !a && e.protocol === `http:` && e.hostname === `localhost` ? !0 : c.some((e) => typeof e == `string` ? e === `*` || d.startsWith(e) : e.test(d));
	}
	startSpan({ tracer: e, url: r, fetchType: a, method: o = `GET`, name: c, attributes: u = {} }) {
		let d = this.config.resourceNameTemplate, f = {
			[Dg]: o,
			[vg]: r.toString(),
			[zs]: r.host,
			[Ug]: r.protocol.replace(`:`, ``),
			[Bg]: r.hostname,
			[Vg]: r.port
		}, p = d ? hO(d, f) : WH(r.toString()), m = c ?? `${a} ${o} ${r.toString()}`, h = x.context.active();
		return e.startSpan(m, {
			kind: x.SpanKind.CLIENT,
			attributes: {
				...f,
				"operation.name": `${a}.${o}`,
				"http.client.name": a,
				"resource.name": p,
				...u
			}
		}, h);
	}
	instrumentHttp(e, r) {
		let { tracerProvider: a } = this;
		if (!a) return;
		let o = a.getTracer(this.instrumentationName, this.instrumentationVersion), { attributesFromRequestHeaders: c, attributesFromResponseHeaders: u } = this.config, d = ((e) => (a, d, f) => {
			let p, m = {}, h;
			if (typeof a == `string` || a instanceof URL ? (p = new URL(a.toString()), typeof d == `function` ? h = d : d && typeof f == `function` ? (m = d, h = f) : d && (m = d)) : (m = a, typeof d == `function` && (h = d), p = XH(m, r)), this.shouldIgnore(p)) return e.apply(this, [
				p,
				m,
				h
			]);
			let g = this.startSpan({
				tracer: o,
				url: p,
				fetchType: `http`,
				method: m.method || `GET`
			});
			if (!g.isRecording() || !dr(g.spanContext().traceFlags)) return g.end(), e.apply(this, [
				p,
				m,
				h
			]);
			if (this.shouldPropagate(p)) {
				let e = x.context.active(), r = x.trace.setSpan(e, g);
				x.propagation.inject(r, m.headers || {}, KH);
			}
			c && oi(g, c, m.headers || {}, gO);
			try {
				let r = Date.now(), a = e.apply(this, [
					p,
					m,
					h
				]);
				return a.prependListener(`response`, (e) => {
					let o = Date.now() - r;
					g.setAttribute(`http.response_time`, o), e.statusCode === void 0 ? Mt(g, `Response status code is undefined`) : (g.setAttribute(lu, e.statusCode), e.statusCode >= 500 && Mt(g, `Status: ${e.statusCode}`)), u && oi(g, u, e.headers, gO), a.listenerCount(`response`) <= 1 && e.resume(), e.on(`end`, () => {
						let r, a = e.statusCode;
						r = e.aborted && !e.complete ? { code: x.SpanStatusCode.ERROR } : a && a >= 100 && a < 500 ? { code: x.SpanStatusCode.UNSET } : { code: x.SpanStatusCode.ERROR }, g.setStatus(r), g.isRecording() && (e.headers[`content-length`] && g.setAttribute(Eu, e.headers[`content-length`]), g.end());
					});
				}), a.on(`error`, (e) => {
					g.isRecording() && (Mt(g, e), g.end());
				}), a.on(`close`, () => {
					g.isRecording() && g.end();
				}), a;
			} catch (e) {
				throw Mt(g, e), g.end(), e;
			}
		})(e.request);
		e.request = d, e.get = (...e) => {
			let r = d(...e);
			return r.end(), r;
		};
	}
	instrumentFetch() {
		let { tracerProvider: e } = this;
		if (!e) return;
		let r = e.getTracer(this.instrumentationName, this.instrumentationVersion), { attributesFromRequestHeaders: a, attributesFromResponseHeaders: o } = this.config;
		process.env.NEXT_OTEL_FETCH_DISABLED = `1`;
		let c = globalThis.fetch;
		this.originalFetch = c, globalThis.fetch = async (e, u) => {
			let d = u;
			if (d?.next?.internal) return c(e, d);
			let f = new Request(e instanceof Request ? e.clone() : e, d), p = new URL(f.url);
			if (this.shouldIgnore(p, d)) return c(e, d);
			let m = this.startSpan({
				tracer: r,
				url: p,
				fetchType: `fetch`,
				method: f.method,
				name: d?.opentelemetry?.spanName,
				attributes: d?.opentelemetry?.attributes
			});
			if (!m.isRecording() || !dr(m.spanContext().traceFlags)) return m.end(), c(e, d);
			if (this.shouldPropagate(p, d)) {
				let e = x.context.active(), r = x.trace.setSpan(e, m);
				x.propagation.inject(r, f.headers, $H);
			}
			a && oi(m, a, f.headers, mO);
			try {
				let r = Date.now();
				d?.body && d.body instanceof FormData && f.headers.delete(`content-type`);
				let a = await c(e, {
					...d,
					headers: f.headers
				}), u = Date.now() - r;
				return m.setAttribute(lu, a.status), m.setAttribute(`http.response_time`, u), o && oi(m, o, a.headers, mO), a.status >= 500 && Mt(m, `Status: ${a.status} (${a.statusText})`), a.body ? zH(a).then((e) => {
					m.isRecording() && (m.setAttribute(Eu, e), m.end());
				}, (e) => {
					m.isRecording() && (Mt(m, e), m.end());
				}) : m.end(), a;
			} catch (e) {
				throw Mt(m, e), m.end(), e;
			}
		};
	}
	enable() {
		this.disable(), this.instrumentFetch();
		try {
			let e = p$1(`node:http`), r = p$1(`node:https`);
			this.instrumentHttp(e, `http:`), this.instrumentHttp(r, `https:`);
		} catch {}
	}
	disable() {
		this.originalFetch && (globalThis.fetch = this.originalFetch);
	}
};
var $H = { set(e, r, a) {
	e.set(r, a);
} };
var mO = {
	get(e, r) {
		let a = e.get(r);
		if (a !== null) return a.includes(`,`) ? a.split(`,`).map((e) => e.trimStart()) : a;
	},
	keys(e) {
		let r = [];
		return e.forEach((e, a) => {
			r.push(a);
		}), r;
	}
};
var KH = { set(e, r, a) {
	e[r.toLowerCase()] = a;
} };
var gO = {
	get(e, r) {
		return e[r.toLowerCase()];
	},
	keys(e) {
		return Object.keys(e);
	}
};
function WH(e) {
	let r = e.indexOf(`?`);
	return r === -1 ? e : e.substring(0, r);
}
function zH(e) {
	let r = 0, a = e.clone().body?.getReader();
	if (!a) return Promise.resolve(0);
	let o = () => a.read().then(({ done: e, value: a }) => {
		if (!e) return r += a.byteLength, o();
	});
	return o().then(() => r);
}
function Mt(e, r) {
	if (r instanceof Error) e.recordException(r), e.setStatus({
		code: x.SpanStatusCode.ERROR,
		message: r.message
	});
	else {
		let a = String(r);
		e.setStatus({
			code: x.SpanStatusCode.ERROR,
			message: a
		});
	}
}
function oi(e, r, a, o) {
	for (let [c, u] of Object.entries(r)) {
		let r = o.get(a, u);
		r !== void 0 && e.setAttribute(c, r);
	}
}
function XH(e, r) {
	if (e.socketPath) throw Error(`Cannot construct a network URL: options.socketPath is specified, indicating a Unix domain socket.`);
	let a = e.protocol ?? r;
	a && !a.endsWith(`:`) && (a += `:`);
	let o = e.hostname, c = e.port ?? e.defaultPort;
	if (!o && e.host) {
		let r = e.host.split(`:`);
		o = r[0];
		let a = r[1];
		if (r.length > 1 && a && c === void 0) {
			let e = parseInt(a, 10);
			isNaN(e) || (c = e);
		}
	}
	o ||= `localhost`;
	let u;
	if (c !== void 0 && c !== ``) {
		let e = parseInt(String(c), 10);
		u = isNaN(e) ? a === `https:` ? 443 : 80 : e;
	} else u = a === `https:` ? 443 : 80;
	let d = e.path || `/`, f = `${a}//${o}:${u}`, p = new URL(d, f);
	if (e.auth) {
		let r = e.auth.split(`:`);
		p.username = decodeURIComponent(r[0] || ``), r.length > 1 && (p.password = decodeURIComponent(r[1] || ``));
	}
	return p;
}
S();
var RO = y$1(N(), 1);
var QH = `00`;
var wu = `traceparent`;
var Vu = `tracestate`;
var cn = class {
	fields() {
		return [wu, Vu];
	}
	inject(e, r, a) {
		let o = x.trace.getSpanContext(e);
		if (!o || (0, RO.isTracingSuppressed)(e) || !(0, x.isSpanContextValid)(o)) return;
		let c = `${QH}-${o.traceId}-${o.spanId}-0${Number(o.traceFlags || 0).toString(16)}`;
		a.set(r, wu, c), o.traceState && a.set(r, Vu, o.traceState.serialize());
	}
	extract(e, r, a) {
		let o = a.get(r, wu);
		if (!o) return e;
		let c = Array.isArray(o) ? o[0] : o;
		if (typeof c != `string`) return e;
		let u = JH(c);
		if (!u) return e;
		u.isRemote = !0;
		let d = a.get(r, Vu);
		if (d) {
			let e = Array.isArray(d) ? d.join(`,`) : d;
			u.traceState = (0, x.createTraceState)(typeof e == `string` ? e : void 0);
		}
		return x.trace.setSpanContext(e, u);
	}
};
function JH(e) {
	let [r, a, o, c, u] = e.split(`-`);
	return !r || !a || !o || !c || r.length !== 2 || a.length !== 32 || o.length !== 16 || c.length !== 2 || r === `00` && u ? null : {
		traceId: a,
		spanId: o,
		traceFlags: parseInt(c, 16)
	};
}
S();
var OO = y$1(N(), 1);
var ZH = `baggage`;
var eF = `,`;
var tF = `;`;
var rF = `=`;
var nF = 180;
var oF = 4096;
var sF = 8192;
var un = class extends OO.W3CBaggagePropagator {
	extract(e, r, a) {
		let o = a.get(r, ZH);
		if (!o) return e;
		let c = {}, u = {
			count: 0,
			totalSize: 0
		}, d = Array.isArray(o) ? o : [o];
		for (let e of d) iF(e, c, u);
		return u.count === 0 ? e : x.propagation.setBaggage(e, x.propagation.createBaggage(c));
	}
};
function iF(e, r, a) {
	let o = 0;
	for (; o < e.length && a.count < nF;) {
		let c = e.indexOf(eF, o), u = c === -1 ? e.length : c, d = u - o;
		if (d <= oF) {
			let c = aF(e.substring(o, u));
			if (c) {
				let e = (a.count === 0 ? 0 : 1) + d;
				if (a.totalSize + e > sF) return;
				r[c.key] = c.metadata ? {
					value: c.value,
					metadata: c.metadata
				} : { value: c.value }, a.count++, a.totalSize += e;
			}
		}
		if (c === -1) return;
		o = c + 1;
	}
}
function aF(e) {
	if (!e) return;
	let r = e.indexOf(tF), a = r === -1 ? e : e.substring(0, r), o = a.indexOf(rF);
	if (o <= 0) return;
	let c = a.substring(0, o).trim(), u = a.substring(o + 1).trim();
	if (!c || !u) return;
	let d, f;
	try {
		d = decodeURIComponent(c), f = decodeURIComponent(u);
	} catch {
		return;
	}
	let p;
	return r !== -1 && r < e.length - 1 && (p = (0, x.baggageEntryMetadataFromString)(e.substring(r + 1))), {
		key: d,
		value: f,
		metadata: p
	};
}
S();
var si = class {
	fields() {
		return [];
	}
	inject() {}
	extract(e) {
		let r = Se();
		if (!r?.telemetry) return x.diag.warn(`@vercel/otel: Vercel telemetry extension not found.`), e;
		let { rootSpanContext: a } = r.telemetry;
		return a ? (x.diag.debug(`@vercel/otel: Extracted root SpanContext from Vercel request context.`, a), x.trace.setSpanContext(e, {
			...a,
			isRemote: !0,
			traceFlags: a.traceFlags || x.TraceFlags.SAMPLED
		})) : e;
	}
};
S();
var ii = y$1(N(), 1);
var PO = y$1(mu(), 1);
var ai = class {
	export(e, r) {
		let a = Se();
		if (!a?.telemetry) x.diag.warn(`@vercel/otel: no telemetry context found`), r({
			code: ii.ExportResultCode.SUCCESS,
			error: void 0
		});
		else try {
			let o = PO.JsonTraceSerializer.serializeRequest(e);
			if (!o) throw Error(`Failed to serialize spans`);
			let c = JSON.parse(new TextDecoder().decode(o));
			a.telemetry.reportSpans(c), r({
				code: ii.ExportResultCode.SUCCESS,
				error: void 0
			});
		} catch (e) {
			r({
				code: ii.ExportResultCode.FAILED,
				error: e instanceof Error ? e : Error(String(e))
			});
		}
	}
	shutdown() {
		return Promise.resolve();
	}
	forceFlush() {
		return Promise.resolve();
	}
};
S();
function ci() {
	return !!Se()?.telemetry?.traceDrains?.length;
}
var MO = !1;
var gr = class {
	constructor(e) {
		this.processor = e;
	}
	forceFlush() {
		return this.processor.forceFlush();
	}
	shutdown() {
		return this.processor.shutdown();
	}
	onStart(e, r) {
		ci() ? MO || (MO = !0, x.diag.debug(`@vercel/otel: skipping automatic exporter due to configured trace drains`)) : this.processor.onStart(e, r);
	}
	onEnding(e) {
		ci() || this.processor.onEnding?.(e);
	}
	onEnd(e) {
		ci() || this.processor.onEnd(e);
	}
};
var cF = {
	ALL: x.DiagLogLevel.ALL,
	VERBOSE: x.DiagLogLevel.VERBOSE,
	DEBUG: x.DiagLogLevel.DEBUG,
	INFO: x.DiagLogLevel.INFO,
	WARN: x.DiagLogLevel.WARN,
	ERROR: x.DiagLogLevel.ERROR,
	NONE: x.DiagLogLevel.NONE
};
var ui = class {
	constructor(e = {}) {
		this.configuration = e;
	}
	start() {
		let e = uF(), r = this.configuration, a = process.env.NEXT_RUNTIME || `nodejs`, o = !!e.OTEL_SDK_DISABLED;
		if (process.env.OTEL_LOG_LEVEL && x.diag.setLogger(new x.DiagConsoleLogger(), { logLevel: cF[process.env.OTEL_LOG_LEVEL.toUpperCase()] }), o) return;
		let c = r.idGenerator ?? new D.RandomIdGenerator();
		this.contextManager = fF(r.contextManager);
		let u = e.OTEL_SERVICE_NAME || r.serviceName || `app`, d = (0, Or.resourceFromAttributes)(Qg({
			attributes: r.attributes,
			runtime: a,
			serviceName: u
		})), f = r.resourceDetectors ?? [Or.envDetector];
		if (r.autoDetectResources ?? !0) {
			let e = (0, Or.detectResources)({ detectors: f });
			d = d.merge(e);
		}
		let p = lF(r.propagators, r, e), m = EF(r.traceSampler, e), h = TF(r.spanProcessors, r, e);
		h.length === 0 && x.diag.warn(`@vercel/otel: No span processors configured. No spans will be exported.`);
		let g = r.spanLimits, _ = new D.BasicTracerProvider({
			resource: d,
			idGenerator: c,
			sampler: m,
			spanLimits: g,
			spanProcessors: [new Xs(h, r.attributesFromHeaders, r.flushTimeoutMillis)]
		});
		if (x.trace.setGlobalTracerProvider(_), x.propagation.setGlobalPropagator(new _n.CompositePropagator({ propagators: p })), this.tracerProvider = _, r.logRecordProcessors) {
			let e = new IO.LoggerProvider({
				resource: d,
				processors: r.logRecordProcessors
			});
			this.loggerProvider = e, Te.logs.setGlobalLoggerProvider(e);
		}
		if (r.metricReaders || r.views) {
			let e = new bO.MeterProvider({
				resource: d,
				views: r.views ?? [],
				readers: r.metricReaders ?? []
			});
			x.metrics.setGlobalMeterProvider(e), this.meterProvider = e;
		}
		let v = _F(r.instrumentations, r.instrumentationConfig);
		this.disableInstrumentations = (0, LO.registerInstrumentations)({ instrumentations: v }), x.diag.info(`@vercel/otel: started`, u, a);
	}
	async shutdown() {
		let e = [];
		this.tracerProvider && e.push(this.tracerProvider.shutdown()), this.loggerProvider && e.push(this.loggerProvider.shutdown()), this.meterProvider && e.push(this.meterProvider.shutdown()), x.diag.info(`@vercel/otel: shutting down`, e.length, process.env.NEXT_RUNTIME), await Promise.all(e), this.contextManager && this.contextManager.disable();
		let { disableInstrumentations: r } = this;
		r && r();
	}
};
function uF() {
	return {
		OTEL_SDK_DISABLED: re(`OTEL_SDK_DISABLED`),
		OTEL_SERVICE_NAME: re(`OTEL_SERVICE_NAME`),
		OTEL_PROPAGATORS: pR(`OTEL_PROPAGATORS`),
		OTEL_TRACES_SAMPLER: re(`OTEL_TRACES_SAMPLER`),
		OTEL_TRACES_SAMPLER_ARG: re(`OTEL_TRACES_SAMPLER_ARG`),
		OTEL_EXPORTER_OTLP_TRACES_ENDPOINT: re(`OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`),
		OTEL_EXPORTER_OTLP_TRACES_PROTOCOL: re(`OTEL_EXPORTER_OTLP_TRACES_PROTOCOL`),
		OTEL_EXPORTER_OTLP_PROTOCOL: re(`OTEL_EXPORTER_OTLP_PROTOCOL`),
		OTEL_EXPORTER_OTLP_ENDPOINT: re(`OTEL_EXPORTER_OTLP_ENDPOINT`),
		OTEL_EXPORTER_OTLP_HEADERS: re(`OTEL_EXPORTER_OTLP_HEADERS`),
		OTEL_EXPORTER_OTLP_TRACES_HEADERS: re(`OTEL_EXPORTER_OTLP_TRACES_HEADERS`),
		VERCEL_OTEL_SOCKET_PATH: re(`VERCEL_OTEL_SOCKET_PATH`)
	};
}
function _F(e, r) {
	return (e ?? [`auto`]).map((e) => e === `auto` ? (x.diag.debug(`@vercel/otel: Configure instrumentations: fetch`, r?.fetch), [new mr(r?.fetch)]) : e === `fetch` ? (x.diag.debug(`@vercel/otel: Configure instrumentations: fetch`, r?.fetch), new mr(r?.fetch)) : e).flat();
}
function lF(e, r, a) {
	let o = process.env.OTEL_PROPAGATORS && a.OTEL_PROPAGATORS && a.OTEL_PROPAGATORS.length > 0 ? a.OTEL_PROPAGATORS : void 0;
	return (e ?? o ?? [`auto`]).map((e) => {
		if (e === `none`) return [];
		if (e === `auto`) {
			let e = [];
			return e.push({
				name: `tracecontext`,
				propagator: new cn()
			}), e.push({
				name: `baggage`,
				propagator: new un()
			}), e.push({
				name: `vercel-runtime`,
				propagator: new si()
			}), x.diag.debug(`@vercel/otel: Configure propagators: ${e.map((e) => e.name).join(`, `)}`), e.map((e) => e.propagator);
		}
		if (e === `tracecontext`) return x.diag.debug(`@vercel/otel: Configure propagator: tracecontext`), new cn();
		if (e === `baggage`) return x.diag.debug(`@vercel/otel: Configure propagator: baggage`), new un();
		if (typeof e == `string`) throw Error(`Unknown propagator: "${e}"`);
		return e;
	}).flat();
}
var NO = `always_on`;
var Rr = 1;
function EF(e, r) {
	if (e && typeof e != `string`) return e;
	let a = e && e !== `auto` ? e : r.OTEL_TRACES_SAMPLER || NO;
	switch (x.diag.debug(`@vercel/otel: Configure sampler: `, a), a) {
		case `always_on`: return new D.AlwaysOnSampler();
		case `always_off`: return new D.AlwaysOffSampler();
		case `parentbased_always_on`: return new D.ParentBasedSampler({ root: new D.AlwaysOnSampler() });
		case `parentbased_always_off`: return new D.ParentBasedSampler({ root: new D.AlwaysOffSampler() });
		case `traceidratio`: return new D.TraceIdRatioBasedSampler(CO(r));
		case `parentbased_traceidratio`: return new D.ParentBasedSampler({ root: new D.TraceIdRatioBasedSampler(CO(r)) });
		default: return x.diag.error(`@vercel/otel: OTEL_TRACES_SAMPLER value "${String(r.OTEL_TRACES_SAMPLER)} invalid, defaulting to ${NO}".`), new D.AlwaysOnSampler();
	}
}
function CO(e) {
	if (e.OTEL_TRACES_SAMPLER_ARG === void 0 || e.OTEL_TRACES_SAMPLER_ARG === ``) return x.diag.error(`@vercel/otel: OTEL_TRACES_SAMPLER_ARG is blank, defaulting to ${Rr}.`), Rr;
	x.diag.debug(`@vercel/otel: Configure sampler probability: `, e.OTEL_TRACES_SAMPLER_ARG);
	let r = Number(e.OTEL_TRACES_SAMPLER_ARG);
	return isNaN(r) ? (x.diag.error(`@vercel/otel: OTEL_TRACES_SAMPLER_ARG=${e.OTEL_TRACES_SAMPLER_ARG} was given, but it is invalid, defaulting to ${Rr}.`), Rr) : r < 0 || r > 1 ? (x.diag.error(`@vercel/otel: OTEL_TRACES_SAMPLER_ARG=${e.OTEL_TRACES_SAMPLER_ARG} was given, but it is out of range ([0..1]), defaulting to ${Rr}.`), Rr) : r;
}
function TF(e, r, a) {
	return [...(e ?? [`auto`]).flatMap((e) => {
		if (e === `auto`) {
			let e = [new D.BatchSpanProcessor(new ai())];
			if (a.VERCEL_OTEL_SOCKET_PATH && (!r.traceExporter || r.traceExporter === `auto`) && !a.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT && !a.OTEL_EXPORTER_OTLP_ENDPOINT) x.diag.debug(`@vercel/otel: Configure OTLP socket: `, a.VERCEL_OTEL_SOCKET_PATH), e.push(new gr(new D.BatchSpanProcessor(new tt({
				url: `http://localhost/v1/traces`,
				socketPath: a.VERCEL_OTEL_SOCKET_PATH
			}))));
			else if (process.env.VERCEL_OTEL_ENDPOINTS) {
				let r = process.env.VERCEL_OTEL_ENDPOINTS_PORT || `4318`, a = process.env.VERCEL_OTEL_ENDPOINTS_PROTOCOL || `http/protobuf`;
				x.diag.debug(`@vercel/otel: Configure vercel otel collector on port: `, r, a);
				let o = {
					url: `http://localhost:${r}/v1/traces`,
					headers: {}
				}, c = a === `http/protobuf` ? new tt(o) : new Ar(o);
				e.push(new gr(new D.BatchSpanProcessor(c)));
			} else (!r.traceExporter || r.traceExporter === `auto` || a.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT || a.OTEL_EXPORTER_OTLP_ENDPOINT) && e.push(new gr(new D.BatchSpanProcessor(pF(a))));
			return e;
		}
		return e;
	}).filter(AF), ...r.traceExporter && r.traceExporter !== `auto` ? [new D.BatchSpanProcessor(r.traceExporter)] : []];
}
function pF(e) {
	let r = e.OTEL_EXPORTER_OTLP_TRACES_PROTOCOL ?? e.OTEL_EXPORTER_OTLP_PROTOCOL ?? `http/protobuf`, a = SF(e), o = {
		...e.OTEL_EXPORTER_OTLP_HEADERS ? (0, _n.parseKeyPairsIntoRecord)(e.OTEL_EXPORTER_OTLP_HEADERS) : {},
		...e.OTEL_EXPORTER_OTLP_TRACES_HEADERS ? (0, _n.parseKeyPairsIntoRecord)(e.OTEL_EXPORTER_OTLP_TRACES_HEADERS) : {}
	};
	switch (x.diag.debug(`@vercel/otel: Configure trace exporter: `, r, a, `headers: ${Object.keys(o).join(`,`) || `<none>`}`), r) {
		case `http/json`: return new Ar({
			url: a,
			headers: o
		});
		case `http/protobuf`: return new tt({
			url: a,
			headers: o
		});
		default: return x.diag.warn(`@vercel/otel: Unsupported OTLP traces protocol: ${r}. Using http/protobuf.`), new tt();
	}
}
var xO = `v1/traces`;
var dF = `http://localhost:4318/${xO}`;
function SF(e) {
	let r = e.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT;
	if (r && typeof r == `string`) return r;
	let a = e.OTEL_EXPORTER_OTLP_ENDPOINT;
	return a && typeof a == `string` ? `${a}/${xO}` : dF;
}
function AF(e) {
	return e != null;
}
function fF(e) {
	if (e === void 0) {
		x.diag.debug(`@vercel/otel: Configure context manager: default`);
		let e = new yO.AsyncLocalStorageContextManager();
		return e.enable(), x.context.setGlobalContextManager(e), e;
	}
	return x.diag.debug(`@vercel/otel: Configure context manager: from configuration`), e.enable(), x.context.setGlobalContextManager(e), e;
}
function LY(e) {
	let r;
	r = e ? typeof e == `string` ? { serviceName: e } : e : {}, new ui(r).start();
}
$t();
function g(e) {
	return Object.freeze({
		inputTokens: e.inputTokens,
		outputTokens: e.outputTokens,
		inputTokenDetails: Object.freeze({
			cacheReadTokens: e.inputTokenDetails?.cacheReadTokens,
			cacheWriteTokens: e.inputTokenDetails?.cacheWriteTokens
		})
	});
}
function _(e) {
	return e.flatMap((e) => {
		if (typeof e != `object` || !e || !(`type` in e)) return [];
		let t = e;
		if ((t.type === `text` || t.type === `reasoning`) && typeof t.text == `string`) return [{
			type: t.type,
			text: t.text
		}];
		if (typeof t.toolCallId != `string` || typeof t.toolName != `string`) return [];
		let n = {
			callId: t.toolCallId,
			toolName: t.toolName,
			input: t.input
		};
		return t.type === `tool-call` ? [{
			type: t.type,
			...n
		}] : t.type === `tool-result` ? [{
			type: t.type,
			...n,
			output: t.output
		}] : t.type === `tool-error` ? [{
			type: t.type,
			...n,
			error: t.error
		}] : [];
	});
}
$t();
const v = y(`agent.tracing.ai-sdk.generation`);
function createAiSdkHookBridge(e, t, n = directRunInContext, r, i, a) {
	let o = {
		capturesInputs: t.capturesInputs ?? t.capturesContent,
		capturesOutputs: t.capturesOutputs ?? t.capturesContent,
		modelCallIndexes: /* @__PURE__ */ new Map(),
		modelCallStartEvents: /* @__PURE__ */ new Map(),
		modelKeys: /* @__PURE__ */ new Map(),
		runtimeContext: r !== void 0 && Object.keys(r).length > 0 ? Object.freeze({ ...r }) : void 0,
		scope: e,
		toolKeys: /* @__PURE__ */ new Map(),
		toolCalls: /* @__PURE__ */ new Map(),
		isFrameworkTool: i
	};
	let nextModelCallKey = (e) => {
		let t = o.modelCallIndexes.get(e) ?? 0;
		return o.modelCallIndexes.set(e, t + 1), modelCallIdempotencyKey(o.scope, e, t);
	};
	return {
		onStart(e) {
			o.operation = Object.freeze({
				modelId: e.modelId,
				operationId: e.operationId,
				provider: e.provider
			});
		},
		async onStepStart(e) {
			o.stepNumber = e.stepNumber;
			let n = o.started ? void 0 : toModelStarted(o);
			n !== void 0 && (o.started = !0, await t.publish(n));
		},
		async onLanguageModelCallStart(e) {
			let n = o.stepNumber ?? 0;
			let r = nextModelCallKey(n);
			o.modelKeys.set(e.callId, r);
			let i = toModelCallStarted(o, r, e);
			o.modelCallStartEvents.set(e.callId, {
				event: i,
				stepNumber: n
			}), await t.publish(i);
		},
		async executeLanguageModelCall({ callId: r, execute: i }) {
			let a = o.modelKeys.get(r);
			if (a === void 0) {
				let e = o.modelCallStartEvents.get(r);
				if (e === void 0) return i();
				a = nextModelCallKey(e.stepNumber), o.modelKeys.set(r, a), await t.publish(Object.freeze({
					...e.event,
					idempotencyKey: a
				}));
			}
			try {
				return await n({
					idempotencyKey: a,
					scope: e,
					type: `model.call`
				}, i);
			} catch (n) {
				throw o.modelKeys.get(r) === a && o.modelKeys.delete(r), await t.publish(Object.freeze({
					outcome: `failed`,
					error: n,
					idempotencyKey: a,
					scope: e,
					type: `model.call.settled`
				})), n;
			}
		},
		async onLanguageModelCallEnd(e) {
			let n = a?.(e.callId);
			let r = o.modelKeys.get(e.callId);
			if (r === void 0) return;
			o.modelKeys.delete(e.callId), o.modelCallStartEvents.delete(e.callId);
			let i = toModelCallCompleted(o, r, e, e.providerMetadata ?? n);
			await t.publish(i);
		},
		onToolExecutionStart(e) {
			let t = toolCallIdempotencyKey(o.scope, e.toolCall.toolCallId, o.stepNumber ?? 0);
			o.toolKeys.set(e.toolCall.toolCallId, t);
			let n = toToolCallStarted(o, t, e);
			o.toolCalls.set(e.toolCall.toolCallId, n);
		},
		executeTool({ toolCallId: e, execute: t }) {
			let r = o.toolCalls.get(e);
			return r === void 0 ? t() : n({
				...r,
				type: `tool.call`
			}, t);
		},
		onToolExecutionEnd(e) {
			let t = e.toolCall.toolCallId;
			o.toolKeys.get(t) !== void 0 && (o.toolKeys.delete(t), o.toolCalls.delete(t));
		},
		async onAbort(e) {
			await failOpenOperations(e.reason);
		},
		async onError(e) {
			await failOpenOperations(e.error);
		}
	};
	async function failOpenOperations(n) {
		let r = [];
		for (let i of o.modelKeys.values()) r.push(t.publish(Object.freeze({
			outcome: `failed`,
			error: n,
			idempotencyKey: i,
			scope: e,
			type: `model.call.settled`
		})));
		o.modelKeys.clear(), o.modelCallStartEvents.clear(), o.toolKeys.clear(), o.toolCalls.clear(), await Promise.all(r);
	}
}
const directRunInContext = (e, t) => t();
function toModelStarted(e) {
	if (e.operation !== void 0 && e.stepNumber !== void 0) return Object.freeze({
		idempotencyKey: attemptIdempotencyKey(e.scope),
		operation: e.operation,
		runtimeContext: e.runtimeContext,
		scope: e.scope,
		type: `model.started`
	});
}
function toModelCallStarted(e, t, n) {
	return Object.freeze({
		idempotencyKey: t,
		input: e.capturesInputs ? Object.freeze({
			instructions: n.instructions,
			messages: Object.freeze([...n.messages]),
			tools: n.tools === void 0 ? void 0 : Object.freeze([...n.tools])
		}) : void 0,
		model: Object.freeze({
			modelId: n.modelId,
			provider: n.provider
		}),
		runtimeContext: e.runtimeContext,
		scope: e.scope,
		type: `model.call.started`
	});
}
function toModelCallCompleted(e, t, n, r) {
	return Object.freeze({
		outcome: `completed`,
		content: e.capturesOutputs ? Object.freeze(_(n.content).map((e) => Object.freeze(e))) : void 0,
		providerMetadata: r === void 0 ? void 0 : e.capturesOutputs ? r : structuralProviderMetadata(r),
		finishReason: n.finishReason,
		idempotencyKey: t,
		responseModelId: n.modelId,
		responseId: n.responseId,
		scope: e.scope,
		type: `model.call.settled`,
		usage: Object.freeze(g(n.usage))
	});
}
function toToolCallStarted(e, t, n) {
	return Object.freeze({
		capability: {
			kind: `tool`,
			name: n.toolCall.toolName
		},
		callId: n.toolCall.toolCallId,
		frameworkTool: e.isFrameworkTool?.(n.toolCall.toolName) === !0,
		idempotencyKey: t,
		input: e.capturesInputs ? n.toolCall.input : void 0,
		scope: e.scope,
		toolName: n.toolCall.toolName,
		startedAtMs: Date.now(),
		type: `call.requested`
	});
}
const TURN_CANCELLED_ERROR_NAME = `TurnCancelledError`;
var TurnCancelledError = class extends Error {
	constructor(e = `The turn was cancelled.`) {
		super(e), this.name = TURN_CANCELLED_ERROR_NAME;
	}
};
var SessionLimitDeclinedError = class extends TurnCancelledError {
	constructor() {
		super(`The user declined a fresh session token budget.`);
	}
};
function isTurnCancellation(e) {
	let t = e;
	let n = /* @__PURE__ */ new Set();
	for (; typeof t == `object` && t && !n.has(t);) {
		if (n.add(t), t.name === TURN_CANCELLED_ERROR_NAME) return !0;
		t = t.cause;
	}
	return !1;
}
function throwIfTurnAborted(e) {
	if (e?.aborted === !0) throw isTurnCancellation(e.reason) ? e.reason : new TurnCancelledError();
}
const RuntimeActionSettlementTimesKey = new ContextKey(`eve.harness.runtimeActionSettlementTimes`);
function deliveryEvent(e, t, n) {
	if (e.type !== `delivery.consumed` && e.type !== `delivery.settled`) return;
	let { deliveryId: r, turnId: i } = e.data;
	let a = channelDeliveryIdempotencyKey(n.sessionId, r);
	if (e.type === `delivery.settled`) return {
		...e.data,
		idempotencyKey: a,
		sessionId: n.sessionId,
		type: e.type
	};
	let o = n.deliveryInput;
	let s = o?.deliveryMetadata?.find((e) => e.deliveryId === r);
	let c = t?.get(ChannelDeliveryKey);
	let l = s ?? (c?.deliveryId === r ? c : void 0);
	let u = s === void 0 ? void 0 : o?.payloads[s.payloadIndex];
	return {
		agentName: n.agentName,
		deliveryId: r,
		delivery: l === void 0 ? void 0 : {
			channelAudience: n.channelAudience,
			channelKind: l.channelKind,
			channelName: l.channelName,
			deliveryId: r,
			requestId: l.requestId,
			requestTraceContext: l.requestTraceContext
		},
		idempotencyKey: a,
		input: n.hooks?.capturesInputs || n.hooks?.capturesContent ? u === void 0 ? { message: e.data.parts } : projectDeliveryInput(u) : void 0,
		rootSessionId: n.rootSessionId ?? n.sessionId,
		sessionId: n.sessionId,
		traceSeed: t?.get(SessionTraceSeedKey),
		traceSessionId: n.traceSessionId,
		turnId: i,
		type: `delivery.consumed`
	};
}
function projectDeliveryInput(e) {
	return {
		context: e.context,
		message: e.message,
		outputSchema: e.outputSchema,
		answers: e.answers?.map(({ optionId: e, text: t }) => ({
			optionId: e,
			text: t
		}))
	};
}
function authorizationReasonCode(e) {
	return e !== void 0 && /^[A-Za-z][\w.-]{0,63}$/.test(e) ? e : void 0;
}
function connectionAuthorizationAttributes(e) {
	if (!isConnectionAuthorizationFailedError(e)) return;
	let { connectionName: t, reason: n } = e;
	return {
		"agent.connection.name": typeof t == `string` ? p(t, 256) : void 0,
		"agent.connection.authorization.reason": authorizationReasonCode(typeof n == `string` ? n : void 0)
	};
}
function attemptScopeOf(e, { runId: t, attempt: n, stepIndex: r, turnId: i }) {
	return instrumentationScope({
		runId: t,
		attempt: n,
		channelAudience: e.channelAudience,
		functionId: e.functionId,
		rootSessionId: e.rootSessionId,
		sessionId: e.sessionId,
		traceSessionId: e.traceSessionId,
		turnId: i
	}, r);
}
function createInstrumentationHandleEvent(e) {
	if (e.hooks === void 0) return e.handleEvent;
	if (e.handleEvent === void 0) return;
	let { handleEvent: t, hooks: n } = e;
	return async (r, i) => {
		let a = Date.now();
		let o = contextStorage.getStore();
		let s = o === void 0 ? void 0 : enteredView(o);
		let c;
		try {
			await t(r, i);
		} catch (e) {
			if (!isTurnCancellation(e) || s === void 0 || o === void 0 || currentView(o).position <= s.position) throw e;
			c = { error: e };
		}
		let l = eventsOf(r);
		let u = s !== void 0 && l.some((e) => isTerminalType(e.type)) ? cascade(s, l) : l;
		let d = s === void 0 ? void 0 : copyView(s);
		if (d !== void 0) for (let e of u) foldReceivedEvent(d, {
			...e,
			meta: { endOfLine: !1 }
		});
		let f = n.capturesInputs ?? n.capturesContent ?? !1;
		let p = n.capturesOutputs ?? n.capturesContent ?? !1;
		let m = {
			attemptScope: (t) => attemptScopeOf(e, t),
			turnScope: (t) => turnScope({
				channelAudience: e.channelAudience,
				functionId: e.functionId,
				rootSessionId: e.rootSessionId,
				sessionId: e.sessionId,
				traceSessionId: e.traceSessionId,
				turnId: t
			}),
			capturesInputs: f,
			capturesOutputs: p,
			capturesPrincipalIds: f && p && shouldCaptureInstrumentationContent({
				audience: normalizeChannelAudience(e.channelAudience),
				environment: e.environment ?? `production`
			}),
			settledAtMs: o?.get(RuntimeActionSettlementTimesKey),
			startedAtMs: a,
			view: d ?? (o === void 0 ? void 0 : currentView(o))
		};
		for (let t of u) {
			if (e.relayed === !0 && !t.type.startsWith(`interaction.`)) continue;
			let r = deliveryEvent(t, o, e);
			r !== void 0 && await n.publish(Object.freeze(r));
			for (let r of instrumentationEventsOf(t, m, e)) await n.publish(Object.freeze(r));
		}
		if (c !== void 0) throw c.error;
	};
}
function instrumentationEventsOf(e, t, n) {
	let { sessionId: r } = n;
	let i = sessionIdempotencyKey(r);
	switch (e.type) {
		case `session.started`: return [{
			agentName: n.agentName,
			channelAudience: n.channelAudience,
			channelKind: n.channelKind,
			idempotencyKey: i,
			parentLineage: n.parentLineage,
			parentTraceContext: n.parentTraceContext,
			rootSessionId: n.rootSessionId ?? r,
			traceSessionId: n.traceSessionId,
			scheduleId: n.scheduleId,
			sessionId: r,
			title: n.title,
			type: `session.started`
		}];
		case `session.ended`: {
			let { cause: n } = e.data;
			let a = n !== void 0 && `turnId` in n ? n.turnId : latestTurnId(t.view);
			let { outcome: o } = e.data;
			return [{
				error: o === `failed` ? Error(e.data.error?.message ?? `The session failed.`) : void 0,
				errorCode: o === `failed` ? e.data.error?.code : void 0,
				idempotencyKey: i,
				outcome: o,
				sessionId: r,
				turnId: a,
				type: `session.ended`
			}];
		}
		case `turn.started`: return [{
			idempotencyKey: turnIdempotencyKey(r, e.data.turnId),
			parentLineage: n.parentLineage,
			parentTraceContext: n.parentTraceContext,
			rootSessionId: n.rootSessionId ?? r,
			traceSessionId: n.traceSessionId,
			sequence: turnSequence(e.data.turnId),
			sessionId: r,
			turnId: e.data.turnId,
			type: `turn.started`
		}];
		case `turn.settled`: {
			let { outcome: t, turnId: n } = e.data;
			return [{
				error: t === `failed` ? Error(e.data.error?.message ?? `The turn failed.`) : void 0,
				errorCode: t === `failed` ? e.data.error?.code : void 0,
				idempotencyKey: turnIdempotencyKey(r, n),
				outcome: t,
				sessionId: r,
				turnId: n,
				type: `turn.settled`
			}];
		}
		case `model.retried`: {
			let n = runAttempt(t, e.data.runId);
			return n === void 0 ? [] : [{
				error: Error(e.data.error.message),
				errorCode: e.data.error.code,
				idempotencyKey: attemptIdempotencyKey(n),
				scope: n,
				type: `model.retried`
			}];
		}
		case `model.settled`: {
			let n = runAttempt(t, e.data.runId);
			if (n === void 0) return [];
			let { error: r, outcome: i } = e.data;
			let a = attemptIdempotencyKey(n);
			let o = i === `interrupted` && n.turnId !== void 0 && t.view?.turns[n.turnId]?.outcome === `cancelled`;
			return [{
				error: r === void 0 ? void 0 : Error(r.message),
				errorCode: r?.code ?? interruptedTurnErrorCode(t, n.turnId, i),
				idempotencyKey: a,
				scope: n,
				outcome: o ? `cancelled` : i,
				type: `model.settled`
			}];
		}
		case `call.requested`: {
			let i = t.view?.calls[e.data.callId];
			let a = i === void 0 ? void 0 : runAttempt(t, callRun(t.view, i));
			if (a === void 0) return [];
			let { callId: o, capability: s, owner: c } = e.data;
			let l = s.name;
			return [{
				callId: o,
				...`callId` in c && { ownerCallId: c.callId },
				frameworkTool: s.kind === `skill` || n.isFrameworkTool?.(l) === !0,
				idempotencyKey: actionIdempotencyKey(r, a.turnId, o),
				input: t.capturesInputs ? e.data.input : void 0,
				capability: s,
				scope: a,
				startedAtMs: t.startedAtMs,
				toolName: l,
				type: `call.requested`
			}];
		}
		case `call.settled`: {
			let { callId: n, outcome: i } = e.data;
			let a = t.view?.calls[n];
			let o = a === void 0 ? void 0 : runAttempt(t, callRun(t.view, a));
			if (o === void 0) return [];
			let s = actionIdempotencyKey(r, o.turnId, n);
			let c = i === `completed` ? e.data.output : void 0;
			let l = i === `completed` ? void 0 : e.data.error === void 0 ? e.data.output : Object.assign(Error(e.data.error.message), {
				code: e.data.error.code,
				name: e.data.error.name ?? `Error`
			});
			return [{
				acceptedAtMs: t.settledAtMs?.[n],
				cause: e.data.cause,
				error: t.capturesOutputs ? l : void 0,
				errorCode: e.data.error?.code ?? interruptedTurnErrorCode(t, o.turnId, i),
				idempotencyKey: s,
				outcome: i,
				reason: e.data.reason,
				output: t.capturesOutputs ? c : void 0,
				scope: o,
				type: `call.settled`,
				taskId: a?.taskId,
				usage: a?.usage
			}];
		}
		case `interaction.opened`: {
			let n = t.view?.interactions[e.data.interactionId];
			let i = n === void 0 ? void 0 : interactionAttempt(t, n);
			if (n === void 0 || i === void 0 || askedByChildSession(t.view, n)) return [];
			let { request: a } = n;
			let o = askedCall(t.view, n);
			return [{
				call: o === void 0 ? void 0 : {
					callId: o.callId,
					name: o.name
				},
				idempotencyKey: inputIdempotencyKey(r, i.turnId, n.interactionId),
				interactionId: n.interactionId,
				kind: a.kind,
				request: t.capturesOutputs ? {
					allowFreeform: a.allowFreeform,
					display: a.display,
					options: a.options,
					prompt: a.prompt,
					title: a.title
				} : void 0,
				scope: i,
				signIn: a.signIn === void 0 ? void 0 : { name: a.signIn.name },
				type: `interaction.opened`
			}];
		}
		case `interaction.settled`: {
			let n = t.view?.interactions[e.data.interactionId];
			let i = n === void 0 ? void 0 : interactionAttempt(t, n);
			if (n === void 0 || i === void 0 || askedByChildSession(t.view, n)) return [];
			let a = decidingAnswer(n);
			return [{
				answer: !t.capturesInputs || a === void 0 ? void 0 : {
					optionId: a.optionId,
					text: a.text
				},
				idempotencyKey: inputIdempotencyKey(r, i.turnId, n.interactionId),
				interactionId: n.interactionId,
				kind: n.request.kind,
				outcome: e.data.outcome,
				reason: authorizationReasonCode(e.data.reason),
				responder: responderSummary(t.view, e.data.cause, t.capturesPrincipalIds),
				scope: i,
				type: `interaction.settled`
			}];
		}
		default: return [];
	}
}
function responderSummary(e, t, n) {
	if (t === void 0 || !(`responseId` in t)) return;
	let r = responderOf(e, t.responseId);
	return r === void 0 ? void 0 : instrumentationPrincipal(r.type, n ? r.id : void 0);
}
function runAttempt(e, t) {
	let n = t === void 0 ? void 0 : e.view?.runs[t];
	if (n?.attempt === void 0) return;
	let r = runTurn(e.view, n.runId);
	return e.attemptScope({
		runId: n.runId,
		attempt: n.attempt,
		stepIndex: n.step,
		turnId: r
	});
}
function askedByChildSession(e, t) {
	let { origin: n, subject: r } = t;
	return n === void 0 ? !1 : (`callId` in r ? e.calls[r.callId] : void 0)?.capability.kind === `agent` || n.sessionId in e.children;
}
function interactionAttempt(e, t) {
	let n = e.view;
	let { subject: r } = t;
	if (`callId` in r) {
		let t = n.calls[r.callId];
		return t === void 0 ? void 0 : runAttempt(e, callRun(n, t));
	}
	if (`taskId` in r) {
		let t = n.tasks[r.taskId];
		let i = t === void 0 ? void 0 : n.calls[t.startedBy.callId];
		return i === void 0 ? void 0 : runAttempt(e, callRun(n, i));
	}
	if (!(`turnId` in r)) return;
	let i = Object.values(n.runs).filter((e) => e.attempt !== void 0 && runTurn(n, e.runId) === r.turnId);
	return i.length === 0 ? e.turnScope(r.turnId) : runAttempt(e, i.at(-1)?.runId);
}
function latestTurnId(e) {
	return (e === void 0 ? [] : Object.keys(e.turns)).at(-1);
}
function interruptedTurnErrorCode(e, t, n) {
	if (n !== `interrupted` || t === void 0) return;
	let r = e.view?.turns[t];
	return r?.outcome === `failed` ? r.error?.code : void 0;
}
function turnSequence(e) {
	let t = /^turn_(\d+)$/.exec(e);
	return t === null ? 0 : Number(t[1]);
}
const log$1 = createLogger(`harness.prepare-trace-context`);
async function prepareTurnTraceContext(e) {
	let t;
	let { channelAudience: n, channelKind: r, channelType: i, traceSeed: a, ...o } = e.session;
	if (!e.sessionStarted && e.instrumentation?.prepareSessionTrace !== void 0) try {
		t = await e.instrumentation.prepareSessionTrace({
			...o,
			channelAudience: n,
			channelKind: r,
			channelType: i,
			idempotencyKey: sessionIdempotencyKey(o.sessionId),
			traceSeed: a,
			type: `session.started`
		});
	} catch (e) {
		warn(`session.started`, e);
	}
	if (e.turnId !== void 0 && e.instrumentation?.prepareTurnTrace !== void 0) try {
		t = await e.instrumentation.prepareTurnTrace({
			...o,
			...e.principals,
			idempotencyKey: turnIdempotencyKey(o.sessionId, e.turnId),
			sequence: e.sequence,
			turnId: e.turnId,
			type: `turn.started`
		});
	} catch (e) {
		warn(`turn.started`, e);
	}
	return a === void 0 && t?.decision !== void 0 && contextStorage.getStore()?.set(SessionTraceSeedKey, t), e.traceContext ?? t;
}
function warn(e, t) {
	log$1.warn(`instrumentation trace preparation failed`, {
		boundary: e,
		error: formatError(t)
	});
}
const log = createLogger(`instrumentation.session-init`);
function initializeSessionInstrumentation(e) {
	let t = getInstrumentationRuntime();
	let n = e.ctx.get(ParentTraceContextKey);
	let r = readForwardedTraceAssertion(n?.forwardedTracePolicy);
	let i = e.ctx.get(ConversationContextKey);
	let a = resolveConversationContext(i, {
		channelKind: e.ctx.get(ChannelInstrumentationKey)?.kind,
		environment: resolveInstrumentationEnvironment(),
		forwardedTracePolicy: r,
		principalType: e.ctx.get(AuthKey)?.principalType
	}, { forwardedOverridesStored: !0 });
	let o = allocateSessionTraceSeed({
		agentName: e.agentName,
		conversation: a,
		channelType: e.ctx.get(ChannelInstrumentationKey)?.channelType,
		forwardedTracePolicy: r,
		parentTraceContext: n,
		runtime: t
	});
	if (o !== void 0 && (e.ctx.set(SessionTraceSeedKey, o), r !== void 0 && log.info(`resolved forwarded trace policy`, {
		ceilingEffective: o.decision?.action === `record` ? formatTraceContentCeiling(o.decision) : `drop`,
		ceilingIn: formatTraceContentCeiling(r.ceiling),
		originAudience: r.originAudience
	}), r !== void 0 && n !== void 0)) {
		let t = {
			...n,
			decision: o.decision,
			traceFlags: o.traceFlags
		};
		delete t.forwardedTracePolicy, e.ctx.set(ParentTraceContextKey, t);
	}
	return e.ctx.set(OtelTraceEnabledKey, t?.prepareSessionTrace !== void 0), o?.decision ?? resolveTracePolicy(t?.otelSettings?.tracePolicy, {
		agentName: e.agentName,
		...a
	});
}
function allocateSessionTraceSeed(e) {
	let localDecision = () => resolveTracePolicy(e.runtime?.otelSettings?.tracePolicy, {
		agentName: e.agentName,
		...e.conversation
	});
	if (e.parentTraceContext !== void 0) {
		let t = e.forwardedTracePolicy ? traceContentCeilingToDecision(e.forwardedTracePolicy.ceiling) : void 0;
		let n = readInstrumentationDecision(e.parentTraceContext.decision);
		let r = isSampledTrace(e.parentTraceContext) ? t ? n === void 0 ? t : intersectInstrumentationDecisions(t, n) : n ?? resolveTracePolicyDecision(isSampledTrace(e.parentTraceContext), e.conversation) : { action: `drop` };
		let i = `isRemote` in e.parentTraceContext && e.parentTraceContext.isRemote === !0;
		let a = e.forwardedTracePolicy || i ? intersectInstrumentationDecisions(r, localDecision()) : r;
		let o = e.runtime?.idGenerator ?? new b();
		return {
			decision: a,
			...e.forwardedTracePolicy === void 0 ? void 0 : { forwardedTracePolicy: e.forwardedTracePolicy },
			spanId: o.allocateSpanId(),
			traceFlags: a.action === `drop` ? 0 : e.parentTraceContext.traceFlags,
			traceId: i ? o.generateTraceId() : e.parentTraceContext.traceId
		};
	}
	if (e.runtime?.prepareSessionTrace === void 0 || e.runtime.idGenerator === void 0) return;
	let t = localDecision();
	let n = e.runtime.idGenerator.generateTraceId();
	let r = t.action === `record`;
	return {
		decision: t,
		spanId: e.runtime.idGenerator.allocateSpanId(),
		traceFlags: +!!r,
		traceId: n
	};
}
const TURN_TRACE_STATE_KEY = `eve.harness.turnTrace`;
function bindInstrumentationRuntime(e, t, n) {
	let r = {
		...n,
		traceSessionId: resolveTraceRootSessionId(t, n.sessionId)
	};
	if (readConversationId(t.get(ConversationIdKey)) === void 0 && t.set(ConversationIdKey, t.get(ParentSessionKey)?.rootSessionId ?? r.rootSessionId), e === void 0) return;
	let i;
	let a = e.hooks;
	let o = r.traceSessionId;
	let readSessionContext = () => {
		let e = readInstrumentationSessionContext(contextStorage.getStore() ?? t);
		return {
			...e,
			rootSessionId: e.parent?.rootSessionId ?? r.rootSessionId,
			traceSessionId: o
		};
	};
	let bindHooks = (e) => a.forTrace?.({
		agentName: r.agentName,
		...e.conversation
	}, { ceiling: e.forwardedTracePolicy?.ceiling }) ?? a;
	let captureExecutionRuntime = () => {
		let t = e.otelSettings;
		let n = e.ownsAgentSpans === !0;
		return t !== void 0 && !n && ensureOtelIntegration(), {
			ownsAgentSpans: n,
			otelSettings: t,
			runtimeContextResolvers: e.runtimeContextResolvers,
			tracer: t === void 0 ? void 0 : $.getTracer(`eve`)
		};
	};
	let preparePreamble = (t, n) => prepareTurnTraceContext({
		...t,
		instrumentation: e,
		principals: n.principals,
		session: {
			agentName: r.agentName,
			channelAudience: n.conversation.audience,
			channelKind: n.conversation.channel.kind,
			channelType: n.instrumentation?.channelType,
			parentLineage: n.parentLineage,
			parentTraceContext: n.parentTraceContext,
			rootSessionId: n.rootSessionId,
			traceSessionId: n.traceSessionId,
			scheduleId: n.scheduleId,
			sessionId: r.sessionId,
			title: n.title,
			traceSeed: n.traceSeed
		}
	});
	let s = e.memoryOperations === !0 ? createMemoryInstrumentation({
		resolveContext: () => {
			let e = readSessionContext();
			return {
				hooks: bindHooks(e),
				rootSessionId: e.rootSessionId,
				traceSessionId: e.traceSessionId
			};
		},
		runInContext: e.runInContext,
		sessionId: r.sessionId
	}) : void 0;
	return {
		prepareDelivery: (e) => {
			i = e;
		},
		createHandleEvent: (e) => {
			let t = readSessionContext();
			return createInstrumentationHandleEvent({
				agentName: r.agentName,
				channelAudience: t.conversation.audience,
				channelKind: t.conversation.channel.kind,
				environment: t.conversation.environment,
				functionId: captureExecutionRuntime().otelSettings?.functionId ?? r.agentName,
				handleEvent: e.handleEvent,
				deliveryInput: i,
				hooks: bindHooks(t),
				relayed: e.relayed,
				rootSessionId: t.rootSessionId,
				traceSessionId: t.traceSessionId,
				parentLineage: t.parentLineage,
				parentTraceContext: t.parentTraceContext,
				scheduleId: t.scheduleId,
				sessionId: r.sessionId,
				title: t.title
			});
		},
		flush: e.forceFlush,
		memory: s,
		prepareExecution: () => {
			let t = captureExecutionRuntime();
			return {
				installAiSdkWarningLogger: ensureAiSdkWarningLogger,
				runStep: async (n, a) => {
					let o = readSessionContext();
					let s = bindHooks(o);
					let c = t.otelSettings;
					let l = resolveInstrumentationTraceDecision(c, r.agentName, o.conversation, o.traceSeed, readSessionTraceDecision(o.context, r.sessionId));
					let u = t.tracer;
					let d = {
						"eve.environment": n.environment,
						"eve.session.id": n.session.sessionId,
						"eve.version": n.eveVersion
					};
					let f = c?.functionId ?? r.agentName;
					f && (d[`ai.telemetry.functionId`] = f);
					let p = u !== void 0 && !t.ownsAgentSpans && l?.action !== `drop` && n.hasInput ? u.startSpan(`ai.eve.turn`, { attributes: d }) : void 0;
					let m = p?.spanContext();
					let h = m === void 0 ? n.session : {
						...n.session,
						state: {
							...n.session.state,
							[TURN_TRACE_STATE_KEY]: {
								spanId: m.spanId,
								traceFlags: m.traceFlags,
								traceId: m.traceId
							}
						}
					};
					let g = p === void 0 ? void 0 : $.setSpan(G.active(), p);
					if (g === void 0 && u !== void 0) {
						let e = n.session.state?.[TURN_TRACE_STATE_KEY];
						e !== void 0 && (g = $.setSpan(G.active(), $.wrapSpanContext({
							...e,
							isRemote: !0
						})));
					}
					let _ = readSessionContext();
					let v = snapshotInstrumentationRuntimeContext(_.context);
					let y = _.conversation;
					let b = y.audience;
					let x = defaultContentCapture(y, _.forwardedTracePolicy?.ceiling);
					let S = l === void 0 ? l : applyLiveDeliveryAudienceCeiling(l, b, _.forwardedTracePolicy, y.environment);
					let C = S === void 0 ? x.recordInputs : S.action === `record` && S.recordInputs;
					let w = l?.action === `drop`;
					let T = {
						recordInputs: !w && (S?.action === `record` ? S.recordInputs : x.recordInputs),
						recordOutputs: !w && (S?.action === `record` ? S.recordOutputs : x.recordOutputs)
					};
					let E = c !== void 0 && !t.ownsAgentSpans ? T : aiSdkCapture(T, s);
					let telemetry = (e) => {
						if (c === void 0 && e.bridgeIntegration === void 0) return;
						let n = {};
						for (let t of Object.keys(e.runtimeContext ?? {})) n[t] = !0;
						let i = c !== void 0 && !(T.recordInputs && T.recordOutputs);
						let integrations = () => getRegisteredTelemetryIntegrations({
							...t.ownsAgentSpans ? { excludeEveOtelIntegration: !0 } : void 0,
							sanitizeEveOtelErrors: i
						});
						return {
							functionId: c?.functionId ?? r.agentName,
							includeRuntimeContext: n,
							integrations: e.bridgeIntegration === void 0 ? i ? [...integrations()] : void 0 : [e.bridgeIntegration, ...integrations()],
							isEnabled: !0,
							recordInputs: E.recordInputs,
							recordOutputs: E.recordOutputs
						};
					};
					let D = {
						channelAudience: b,
						functionId: c?.functionId ?? r.agentName,
						rootSessionId: _.rootSessionId,
						sessionId: r.sessionId,
						traceSessionId: _.traceSessionId
					};
					let run = () => a({
						gatewayTraceContextHeaders: createGatewayTraceContextHeaders,
						createHandleEvent: (e) => createInstrumentationHandleEvent({
							...e,
							...D,
							deliveryInput: i,
							agentName: r.agentName,
							channelKind: y.channel.kind,
							environment: y.environment,
							hooks: s,
							parentLineage: _.parentLineage,
							parentTraceContext: _.parentTraceContext,
							scheduleId: _.scheduleId,
							title: _.title
						}),
						prepareAttempt: (t) => {
							let n = attemptScopeOf(D, t);
							let r = /* @__PURE__ */ new Map();
							let i = createAiSdkHookBridge(n, s, e.runInContext, t.runtimeContext, t.isFrameworkTool, (e) => {
								let t = r.get(e);
								return r.delete(e), t;
							});
							return {
								onLanguageModelCallEnd: (e) => {
									e.providerMetadata !== void 0 && r.set(e.callId, e.providerMetadata);
								},
								scope: n,
								telemetry: telemetry({
									bridgeIntegration: i,
									runtimeContext: t.runtimeContext
								})
							};
						},
						preparePreamble: (e) => preparePreamble(e, _),
						recordError: (e) => {
							p !== void 0 && recordErrorOnSpan(p, e);
						},
						resolveRuntimeContext: (e) => buildTelemetryRuntimeContext({
							...e,
							capturesContent: C,
							context: v,
							providerResolvers: t.runtimeContextResolvers
						}),
						session: h,
						setTurnId: (e) => p?.setAttribute(`eve.turn.id`, e),
						telemetry: () => telemetry({}),
						traceContext: m === void 0 || !isValidSpanContext(m) ? void 0 : {
							spanId: m.spanId,
							traceFlags: m.traceFlags,
							traceId: m.traceId
						}
					});
					try {
						return await G.with(B(g ?? G.active(), {
							emit: !0,
							recordInputs: T.recordInputs,
							recordOutputs: T.recordOutputs
						}), run);
					} finally {
						p?.end(), p = void 0;
					}
				}
			};
		},
		preparePreamble: (e) => preparePreamble(e, readSessionContext())
	};
}
function bindSessionInstrumentation(e) {
	let t = {
		agentName: e.agentName,
		rootSessionId: e.rootSessionId,
		traceSessionId: resolveTraceRootSessionId(e.ctx, e.sessionId),
		sessionId: e.sessionId
	};
	return bindInstrumentationRuntime(getInstrumentationRuntime(), e.ctx, t);
}
function isValidSpanContext(e) {
	return /^[0-9a-f]{32}$/u.test(e.traceId) && e.traceId !== `00000000000000000000000000000000` && /^[0-9a-f]{16}$/u.test(e.spanId) && e.spanId !== `0000000000000000`;
}
export { LY, RuntimeActionSettlementTimesKey, SessionLimitDeclinedError, TurnCancelledError, bindSessionInstrumentation, connectionAuthorizationAttributes, initializeSessionInstrumentation, isTurnCancellation, resolveInstrumentationProjection, throwIfTurnAborted };
