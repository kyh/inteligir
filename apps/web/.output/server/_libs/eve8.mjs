import { l as l$1, s as s$1 } from "./eve7.mjs";
var n;
var r = s$1((() => {
	n = `1.9.1`;
}));
function i(e) {
	let t = /* @__PURE__ */ new Set([e]), n = /* @__PURE__ */ new Set(), r = e.match(a);
	if (!r) return () => !1;
	let i = {
		major: +r[1],
		minor: +r[2],
		patch: +r[3],
		prerelease: r[4]
	};
	if (i.prerelease != null) return function(t) {
		return t === e;
	};
	function o(e) {
		return n.add(e), !1;
	}
	function s(e) {
		return t.add(e), !0;
	}
	return function(e) {
		if (t.has(e)) return !0;
		if (n.has(e)) return !1;
		let r = e.match(a);
		if (!r) return o(e);
		let c = {
			major: +r[1],
			minor: +r[2],
			patch: +r[3],
			prerelease: r[4]
		};
		return c.prerelease != null || i.major !== c.major ? o(e) : i.major === 0 ? i.minor === c.minor && i.patch <= c.patch ? s(e) : o(e) : i.minor <= c.minor ? s(e) : o(e);
	};
}
var a;
var o;
var s = s$1((() => {
	r(), a = /^(\d+)\.(\d+)\.(\d+)(-(.+))?$/, o = i(n);
}));
function c(e, t, r, i = !1) {
	let a = f[d] = f[d] ?? { version: n };
	if (!i && a[e]) {
		let t = Error(`@opentelemetry/api: Attempted duplicate registration of API: ${e}`);
		return r.error(t.stack || t.message), !1;
	}
	if (a.version !== `1.9.1`) {
		let t = Error(`@opentelemetry/api: Registration of version v${a.version} for ${e} does not match previously registered API v${n}`);
		return r.error(t.stack || t.message), !1;
	}
	return a[e] = t, r.debug(`@opentelemetry/api: Registered a global for ${e} v${n}.`), !0;
}
function l(e) {
	let t = f[d]?.version;
	if (t && o(t)) return f[d]?.[e];
}
function u(e, t) {
	t.debug(`@opentelemetry/api: Unregistering a global for ${e} v${n}.`);
	let r = f[d];
	r && delete r[e];
}
var ee;
var d;
var f;
var p = s$1((() => {
	r(), s(), ee = n.split(`.`)[0], d = Symbol.for(`opentelemetry.js.api.${ee}`), f = typeof globalThis == `object` ? globalThis : typeof self == `object` ? self : typeof window == `object` ? window : typeof global == `object` ? global : {};
}));
function m(e, t, n) {
	let r = l(`diag`);
	if (r) return r[e](t, ...n);
}
var te;
var ne = s$1((() => {
	p(), te = class {
		constructor(e) {
			this._namespace = e.namespace || `DiagComponentLogger`;
		}
		debug(...e) {
			return m(`debug`, this._namespace, e);
		}
		error(...e) {
			return m(`error`, this._namespace, e);
		}
		info(...e) {
			return m(`info`, this._namespace, e);
		}
		warn(...e) {
			return m(`warn`, this._namespace, e);
		}
		verbose(...e) {
			return m(`verbose`, this._namespace, e);
		}
	};
}));
var h;
var g = s$1((() => {
	(function(e) {
		e[e.NONE = 0] = `NONE`, e[e.ERROR = 30] = `ERROR`, e[e.WARN = 50] = `WARN`, e[e.INFO = 60] = `INFO`, e[e.DEBUG = 70] = `DEBUG`, e[e.VERBOSE = 80] = `VERBOSE`, e[e.ALL = 9999] = `ALL`;
	})(h ||= {});
}));
function re(e, t) {
	e < h.NONE ? e = h.NONE : e > h.ALL && (e = h.ALL), t ||= {};
	function n(n, r) {
		let i = t[n];
		return typeof i == `function` && e >= r ? i.bind(t) : function() {};
	}
	return {
		error: n(`error`, h.ERROR),
		warn: n(`warn`, h.WARN),
		info: n(`info`, h.INFO),
		debug: n(`debug`, h.DEBUG),
		verbose: n(`verbose`, h.VERBOSE)
	};
}
var ie = s$1((() => {
	g();
}));
var ae;
var _;
var v = s$1((() => {
	ne(), ie(), g(), p(), ae = `diag`, _ = class e {
		static instance() {
			return this._instance ||= new e(), this._instance;
		}
		constructor() {
			function e(e) {
				return function(...t) {
					let n = l(`diag`);
					if (n) return n[e](...t);
				};
			}
			let t = this;
			t.setLogger = (e, n = { logLevel: h.INFO }) => {
				if (e === t) {
					let e = Error(`Cannot use diag as the logger for itself. Please use a DiagLogger implementation like ConsoleDiagLogger or a custom implementation`);
					return t.error(e.stack ?? e.message), !1;
				}
				typeof n == `number` && (n = { logLevel: n });
				let r = l(`diag`), i = re(n.logLevel ?? h.INFO, e);
				if (r && !n.suppressOverrideMessage) {
					let e = Error().stack ?? `<failed to generate stacktrace>`;
					r.warn(`Current logger will be overwritten from ${e}`), i.warn(`Current logger will overwrite one already registered from ${e}`);
				}
				return c(`diag`, i, t, !0);
			}, t.disable = () => {
				u(ae, t);
			}, t.createComponentLogger = (e) => new te(e), t.verbose = e(`verbose`), t.debug = e(`debug`), t.info = e(`info`), t.warn = e(`warn`), t.error = e(`error`);
		}
	};
}));
var oe;
var se = s$1((() => {
	oe = class e {
		constructor(e) {
			this._entries = e ? new Map(e) : /* @__PURE__ */ new Map();
		}
		getEntry(e) {
			let t = this._entries.get(e);
			if (t) return Object.assign({}, t);
		}
		getAllEntries() {
			return Array.from(this._entries.entries());
		}
		setEntry(t, n) {
			let r = new e(this._entries);
			return r._entries.set(t, n), r;
		}
		removeEntry(t) {
			let n = new e(this._entries);
			return n._entries.delete(t), n;
		}
		removeEntries(...t) {
			let n = new e(this._entries);
			for (let e of t) n._entries.delete(e);
			return n;
		}
		clear() {
			return new e();
		}
	};
}));
var ce;
var le = s$1((() => {
	ce = Symbol(`BaggageEntryMetadata`);
}));
function ue(e = {}) {
	return new oe(new Map(Object.entries(e)));
}
function de(e) {
	return typeof e != `string` && (fe.error(`Cannot create baggage metadata from unknown type: ${typeof e}`), e = ``), {
		__TYPE__: ce,
		toString() {
			return e;
		}
	};
}
var fe;
var pe = s$1((() => {
	v(), se(), le(), fe = _.instance();
}));
function y(e) {
	return Symbol.for(e);
}
var me;
var b;
var x = s$1((() => {
	me = class e {
		constructor(t) {
			let n = this;
			n._currentContext = t ? new Map(t) : /* @__PURE__ */ new Map(), n.getValue = (e) => n._currentContext.get(e), n.setValue = (t, r) => {
				let i = new e(n._currentContext);
				return i._currentContext.set(t, r), i;
			}, n.deleteValue = (t) => {
				let r = new e(n._currentContext);
				return r._currentContext.delete(t), r;
			};
		}
	}, b = new me();
}));
var S;
var C;
var he;
var ge = s$1((() => {
	if (S = [
		{
			n: `error`,
			c: `error`
		},
		{
			n: `warn`,
			c: `warn`
		},
		{
			n: `info`,
			c: `info`
		},
		{
			n: `debug`,
			c: `debug`
		},
		{
			n: `verbose`,
			c: `trace`
		}
	], C = {}, typeof console < `u`) for (let e of [
		`error`,
		`warn`,
		`info`,
		`debug`,
		`trace`,
		`log`
	]) typeof console[e] == `function` && (C[e] = console[e]);
	he = class {
		constructor() {
			function e(e) {
				return function(...t) {
					let n = C[e];
					if (typeof n != `function` && (n = C.log), typeof n != `function` && console && (n = console[e], typeof n != `function` && (n = console.log)), typeof n == `function`) return n.apply(console, t);
				};
			}
			for (let t = 0; t < S.length; t++) this[S[t].n] = e(S[t].c);
		}
	};
}));
function _e() {
	return Ee;
}
var ve;
var w;
var ye;
var be;
var xe;
var Se;
var T;
var Ce;
var we;
var Te;
var Ee;
var De;
var Oe;
var ke;
var Ae;
var je;
var Me;
var Ne;
var Pe = s$1((() => {
	ve = class {
		constructor() {}
		createGauge(e, t) {
			return Oe;
		}
		createHistogram(e, t) {
			return ke;
		}
		createCounter(e, t) {
			return De;
		}
		createUpDownCounter(e, t) {
			return Ae;
		}
		createObservableGauge(e, t) {
			return Me;
		}
		createObservableCounter(e, t) {
			return je;
		}
		createObservableUpDownCounter(e, t) {
			return Ne;
		}
		addBatchObservableCallback(e, t) {}
		removeBatchObservableCallback(e) {}
	}, w = class {}, ye = class extends w {
		add(e, t) {}
	}, be = class extends w {
		add(e, t) {}
	}, xe = class extends w {
		record(e, t) {}
	}, Se = class extends w {
		record(e, t) {}
	}, T = class {
		addCallback(e) {}
		removeCallback(e) {}
	}, Ce = class extends T {}, we = class extends T {}, Te = class extends T {}, Ee = new ve(), De = new ye(), Oe = new xe(), ke = new Se(), Ae = new be(), je = new Ce(), Me = new we(), Ne = new Te();
}));
var Fe;
var Ie = s$1((() => {
	(function(e) {
		e[e.INT = 0] = `INT`, e[e.DOUBLE = 1] = `DOUBLE`;
	})(Fe ||= {});
}));
var E;
var D;
var Le = s$1((() => {
	E = {
		get(e, t) {
			if (e != null) return e[t];
		},
		keys(e) {
			return e == null ? [] : Object.keys(e);
		}
	}, D = { set(e, t, n) {
		e != null && (e[t] = n);
	} };
}));
var Re;
var ze = s$1((() => {
	x(), Re = class {
		active() {
			return b;
		}
		with(e, t, n, ...r) {
			return t.call(n, ...r);
		}
		bind(e, t) {
			return t;
		}
		enable() {
			return this;
		}
		disable() {
			return this;
		}
	};
}));
var O;
var Be;
var k;
var A = s$1((() => {
	ze(), p(), v(), O = `context`, Be = new Re(), k = class e {
		constructor() {}
		static getInstance() {
			return this._instance ||= new e(), this._instance;
		}
		setGlobalContextManager(e) {
			return c(O, e, _.instance());
		}
		active() {
			return this._getContextManager().active();
		}
		with(e, t, n, ...r) {
			return this._getContextManager().with(e, t, n, ...r);
		}
		bind(e, t) {
			return this._getContextManager().bind(e, t);
		}
		_getContextManager() {
			return l(O) || Be;
		}
		disable() {
			this._getContextManager().disable(), u(O, _.instance());
		}
	};
}));
var j;
var Ve = s$1((() => {
	(function(e) {
		e[e.NONE = 0] = `NONE`, e[e.SAMPLED = 1] = `SAMPLED`;
	})(j ||= {});
}));
var M;
var N;
var P;
var F = s$1((() => {
	Ve(), M = `0000000000000000`, N = `00000000000000000000000000000000`, P = {
		traceId: N,
		spanId: M,
		traceFlags: j.NONE
	};
}));
var I;
var He = s$1((() => {
	F(), I = class {
		constructor(e = P) {
			this._spanContext = e;
		}
		spanContext() {
			return this._spanContext;
		}
		setAttribute(e, t) {
			return this;
		}
		setAttributes(e) {
			return this;
		}
		addEvent(e, t) {
			return this;
		}
		addLink(e) {
			return this;
		}
		addLinks(e) {
			return this;
		}
		setStatus(e) {
			return this;
		}
		updateName(e) {
			return this;
		}
		end(e) {}
		isRecording() {
			return !1;
		}
		recordException(e, t) {}
	};
}));
function Ue(e) {
	return e.getValue(L) || void 0;
}
function We() {
	return Ue(k.getInstance().active());
}
function Ge(e, t) {
	return e.setValue(L, t);
}
function Ke(e) {
	return e.deleteValue(L);
}
function qe(e, t) {
	return Ge(e, new I(t));
}
function Je(e) {
	return Ue(e)?.spanContext();
}
var L;
var Ye = s$1((() => {
	x(), He(), A(), L = y(`OpenTelemetry Context Key SPAN`);
}));
function Xe(e, t) {
	if (typeof e != `string` || e.length !== t) return !1;
	let n = 0;
	for (let t = 0; t < e.length; t += 4) n += (z[e.charCodeAt(t)] | 0) + (z[e.charCodeAt(t + 1)] | 0) + (z[e.charCodeAt(t + 2)] | 0) + (z[e.charCodeAt(t + 3)] | 0);
	return n === t;
}
function Ze(e) {
	return Xe(e, 32) && e !== `00000000000000000000000000000000`;
}
function Qe(e) {
	return Xe(e, 16) && e !== `0000000000000000`;
}
function R(e) {
	return Ze(e.traceId) && Qe(e.spanId);
}
function $e(e) {
	return new I(e);
}
var z;
var B = s$1((() => {
	F(), He(), z = new Uint8Array([
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		1,
		1,
		1,
		1,
		1,
		1,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		1,
		1,
		1,
		1,
		1,
		1
	]);
}));
function et(e) {
	return typeof e == `object` && !!e && `spanId` in e && typeof e.spanId == `string` && `traceId` in e && typeof e.traceId == `string` && `traceFlags` in e && typeof e.traceFlags == `number`;
}
var V;
var tt;
var nt = s$1((() => {
	A(), Ye(), He(), B(), V = k.getInstance(), tt = class {
		startSpan(e, t, n = V.active()) {
			if (t?.root) return new I();
			let r = n && Je(n);
			return et(r) && R(r) ? new I(r) : new I();
		}
		startActiveSpan(e, t, n, r) {
			let i, a, o;
			if (arguments.length < 2) return;
			arguments.length === 2 ? o = t : arguments.length === 3 ? (i = t, o = n) : (i = t, a = n, o = r);
			let s = a ?? V.active(), c = this.startSpan(e, i, s), l = Ge(s, c);
			return V.with(l, o, void 0, c);
		}
	};
}));
var rt;
var H;
var it = s$1((() => {
	nt(), rt = new tt(), H = class {
		constructor(e, t, n, r) {
			this._provider = e, this.name = t, this.version = n, this.options = r;
		}
		startSpan(e, t, n) {
			return this._getTracer().startSpan(e, t, n);
		}
		startActiveSpan(e, t, n, r) {
			let i = this._getTracer();
			return Reflect.apply(i.startActiveSpan, i, arguments);
		}
		_getTracer() {
			if (this._delegate) return this._delegate;
			let e = this._provider.getDelegateTracer(this.name, this.version, this.options);
			return e ? (this._delegate = e, this._delegate) : rt;
		}
	};
}));
var at;
var ot = s$1((() => {
	nt(), at = class {
		getTracer(e, t, n) {
			return new tt();
		}
	};
}));
var st;
var U;
var ct = s$1((() => {
	it(), ot(), st = new at(), U = class {
		getTracer(e, t, n) {
			return this.getDelegateTracer(e, t, n) ?? new H(this, e, t, n);
		}
		getDelegate() {
			return this._delegate ?? st;
		}
		setDelegate(e) {
			this._delegate = e;
		}
		getDelegateTracer(e, t, n) {
			return this._delegate?.getTracer(e, t, n);
		}
	};
}));
var lt;
var ut = s$1((() => {
	(function(e) {
		e[e.NOT_RECORD = 0] = `NOT_RECORD`, e[e.RECORD = 1] = `RECORD`, e[e.RECORD_AND_SAMPLED = 2] = `RECORD_AND_SAMPLED`;
	})(lt ||= {});
}));
var dt;
var ft = s$1((() => {
	(function(e) {
		e[e.INTERNAL = 0] = `INTERNAL`, e[e.SERVER = 1] = `SERVER`, e[e.CLIENT = 2] = `CLIENT`, e[e.PRODUCER = 3] = `PRODUCER`, e[e.CONSUMER = 4] = `CONSUMER`;
	})(dt ||= {});
}));
var pt;
var mt = s$1((() => {
	(function(e) {
		e[e.UNSET = 0] = `UNSET`, e[e.OK = 1] = `OK`, e[e.ERROR = 2] = `ERROR`;
	})(pt ||= {});
}));
function ht(e) {
	return _t.test(e);
}
function gt(e) {
	return vt.test(e) && !yt.test(e);
}
var W;
var _t;
var vt;
var yt;
var bt = s$1((() => {
	W = `[_0-9a-z-*/]`, _t = RegExp(`^(?:${`[a-z]${W}{0,255}`}|${`[a-z0-9]${W}{0,240}@[a-z]${W}{0,13}`})$`), vt = /^[ -~]{0,255}[!-~]$/, yt = /,|=/;
}));
var xt;
var St;
var Ct;
var wt;
var Tt;
var Et = s$1((() => {
	bt(), xt = 32, St = 512, Ct = `,`, wt = `=`, Tt = class e {
		constructor(e) {
			this._internalState = /* @__PURE__ */ new Map(), e && this._parse(e);
		}
		set(e, t) {
			let n = this._clone();
			return n._internalState.has(e) && n._internalState.delete(e), n._internalState.set(e, t), n;
		}
		unset(e) {
			let t = this._clone();
			return t._internalState.delete(e), t;
		}
		get(e) {
			return this._internalState.get(e);
		}
		serialize() {
			return Array.from(this._internalState.keys()).reduceRight((e, t) => (e.push(t + wt + this.get(t)), e), []).join(Ct);
		}
		_parse(e) {
			e.length > St || (this._internalState = e.split(Ct).reduceRight((e, t) => {
				let n = t.trim(), r = n.indexOf(wt);
				if (r !== -1) {
					let i = n.slice(0, r), a = n.slice(r + 1, t.length);
					ht(i) && gt(a) && e.set(i, a);
				}
				return e;
			}, /* @__PURE__ */ new Map()), this._internalState.size > xt && (this._internalState = new Map(Array.from(this._internalState.entries()).reverse().slice(0, xt))));
		}
		_keys() {
			return Array.from(this._internalState.keys()).reverse();
		}
		_clone() {
			let t = new e();
			return t._internalState = new Map(this._internalState), t;
		}
	};
}));
function Dt(e) {
	return new Tt(e);
}
var Ot = s$1((() => {
	Et();
}));
var G;
var kt = s$1((() => {
	A(), G = k.getInstance();
}));
var K;
var At = s$1((() => {
	v(), K = _.instance();
}));
var jt;
var Mt;
var Nt = s$1((() => {
	Pe(), jt = class {
		getMeter(e, t, n) {
			return Ee;
		}
	}, Mt = new jt();
}));
var q;
var Pt;
var Ft = s$1((() => {
	Nt(), p(), v(), q = `metrics`, Pt = class e {
		constructor() {}
		static getInstance() {
			return this._instance ||= new e(), this._instance;
		}
		setGlobalMeterProvider(e) {
			return c(q, e, _.instance());
		}
		getMeterProvider() {
			return l(q) || Mt;
		}
		getMeter(e, t, n) {
			return this.getMeterProvider().getMeter(e, t, n);
		}
		disable() {
			u(q, _.instance());
		}
	};
}));
var J;
var It = s$1((() => {
	Ft(), J = Pt.getInstance();
}));
var Lt;
var Rt = s$1((() => {
	Lt = class {
		inject(e, t) {}
		extract(e, t) {
			return e;
		}
		fields() {
			return [];
		}
	};
}));
function zt(e) {
	return e.getValue(Y) || void 0;
}
function Bt() {
	return zt(k.getInstance().active());
}
function Vt(e, t) {
	return e.setValue(Y, t);
}
function Ht(e) {
	return e.deleteValue(Y);
}
var Y;
var Ut = s$1((() => {
	A(), x(), Y = y(`OpenTelemetry Baggage Key`);
}));
var X;
var Wt;
var Gt;
var Kt = s$1((() => {
	p(), Rt(), Le(), Ut(), pe(), v(), X = `propagation`, Wt = new Lt(), Gt = class e {
		constructor() {
			this.createBaggage = ue, this.getBaggage = zt, this.getActiveBaggage = Bt, this.setBaggage = Vt, this.deleteBaggage = Ht;
		}
		static getInstance() {
			return this._instance ||= new e(), this._instance;
		}
		setGlobalPropagator(e) {
			return c(X, e, _.instance());
		}
		inject(e, t, n = D) {
			return this._getGlobalPropagator().inject(e, t, n);
		}
		extract(e, t, n = E) {
			return this._getGlobalPropagator().extract(e, t, n);
		}
		fields() {
			return this._getGlobalPropagator().fields();
		}
		disable() {
			u(X, _.instance());
		}
		_getGlobalPropagator() {
			return l(X) || Wt;
		}
	};
}));
var Z;
var qt = s$1((() => {
	Kt(), Z = Gt.getInstance();
}));
var Q;
var Jt;
var Yt = s$1((() => {
	p(), ct(), B(), Ye(), v(), Q = `trace`, Jt = class e {
		constructor() {
			this._proxyTracerProvider = new U(), this.wrapSpanContext = $e, this.isSpanContextValid = R, this.deleteSpan = Ke, this.getSpan = Ue, this.getActiveSpan = We, this.getSpanContext = Je, this.setSpan = Ge, this.setSpanContext = qe;
		}
		static getInstance() {
			return this._instance ||= new e(), this._instance;
		}
		setGlobalTracerProvider(e) {
			let t = c(Q, this._proxyTracerProvider, _.instance());
			return t && this._proxyTracerProvider.setDelegate(e), t;
		}
		getTracerProvider() {
			return l(Q) || this._proxyTracerProvider;
		}
		getTracer(e, t) {
			return this.getTracerProvider().getTracer(e, t);
		}
		disable() {
			u(Q, _.instance()), this._proxyTracerProvider = new U();
		}
	};
}));
var $;
var Xt = s$1((() => {
	Yt(), $ = Jt.getInstance();
}));
var Zt = l$1({
	DiagConsoleLogger: () => he,
	DiagLogLevel: () => h,
	INVALID_SPANID: () => M,
	INVALID_SPAN_CONTEXT: () => P,
	INVALID_TRACEID: () => N,
	ProxyTracer: () => H,
	ProxyTracerProvider: () => U,
	ROOT_CONTEXT: () => b,
	SamplingDecision: () => lt,
	SpanKind: () => dt,
	SpanStatusCode: () => pt,
	TraceFlags: () => j,
	ValueType: () => Fe,
	baggageEntryMetadataFromString: () => de,
	context: () => G,
	createContextKey: () => y,
	createNoopMeter: () => _e,
	createTraceState: () => Dt,
	default: () => Qt,
	defaultTextMapGetter: () => E,
	defaultTextMapSetter: () => D,
	diag: () => K,
	isSpanContextValid: () => R,
	isValidSpanId: () => Qe,
	isValidTraceId: () => Ze,
	metrics: () => J,
	propagation: () => Z,
	trace: () => $
});
var Qt;
var $t = s$1((() => {
	pe(), x(), ge(), g(), Pe(), Ie(), Le(), it(), ct(), ut(), ft(), mt(), Ve(), Ot(), B(), F(), kt(), At(), It(), qt(), Xt(), Qt = {
		context: G,
		diag: K,
		metrics: J,
		propagation: Z,
		trace: $
	};
}));
export { $, $t, At, B, D, Dt, E, F, Fe, G, H, Ie, It, J, K, Le, M, N, Ot, P, Pe, Qe, Qt, R, U, Ve, Xt, Z, Ze, Zt, _e, b, ct, de, dt, ft, g, ge, h, he, it, j, kt, lt, mt, pe, pt, qt, ut, x, y };
