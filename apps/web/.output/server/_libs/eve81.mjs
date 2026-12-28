import { c as c$1, p } from "./eve7.mjs";
import { U } from "./eve76.mjs";
import { n, t } from "./eve34.mjs";
var a = c$1(((t, n) => {
	var r = Object.create, i = Object.defineProperty, a = Object.getOwnPropertyDescriptor, o = Object.getOwnPropertyNames, s = Object.getPrototypeOf, c = Object.prototype.hasOwnProperty, l = (e, t) => function() {
		return t || (0, e[o(e)[0]])((t = { exports: {} }).exports, t), t.exports;
	}, u = (e, t) => {
		for (var n in t) i(e, n, {
			get: t[n],
			enumerable: !0
		});
	}, d = (e, t, n, r) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let s of o(t)) !c.call(e, s) && s !== n && i(e, s, {
			get: () => t[s],
			enumerable: !(r = a(t, s)) || r.enumerable
		});
		return e;
	}, f = (e, t, n) => (n = e == null ? {} : r(s(e)), d(t || !e || !e.__esModule ? i(n, `default`, {
		value: e,
		enumerable: !0
	}) : n, e)), p$1 = (e) => d(i({}, `__esModule`, { value: !0 }), e), m = l({ "../../node_modules/.pnpm/os-paths@4.4.0/node_modules/os-paths/src/lib/index.js"(t, n) {
		var r = p(`os`), i = p(`path`), a = /^win/i.test(process.platform);
		function o(e) {
			return i.normalize(i.join(e, `.`));
		}
		var s = () => {
			let { env: e } = process, t = {};
			return t.home = () => o(r.homedir ? r.homedir() : e.HOME), t.temp = () => o(r.tmpdir ? r.tmpdir() : e.TMPDIR || e.TEMP || e.TMP), t;
		}, c = () => {
			let { env: e } = process, t = {};
			return t.home = () => o(r.homedir ? r.homedir() : e.USERPROFILE || i.join(e.HOMEDRIVE, e.HOMEPATH) || e.HOME), t.temp = () => o(r.tmpdir ? r.tmpdir() : e.TEMP || e.TMP || i.join(e.LOCALAPPDATA || e.SystemRoot || e.windir, `Temp`)), t;
		};
		n.exports = new class e {
			constructor() {
				let t = function() {
					return new e();
				};
				this._fn = t;
				let n = a ? c() : s();
				return Object.keys(n).forEach((e) => {
					this._fn[e] = n[e];
				}), this._fn;
			}
		}();
	} }), h = l({ "../../node_modules/.pnpm/xdg-portable@7.3.0/node_modules/xdg-portable/src/lib/index.js"(t, n) {
		var r = p(`path`), i = m(), a = () => {
			let e = {};
			return e.cache = () => process.env.XDG_CACHE_HOME || r.join(i.home() || i.temp(), `.cache`), e.config = () => process.env.XDG_CONFIG_HOME || r.join(i.home() || i.temp(), `.config`), e.data = () => process.env.XDG_DATA_HOME || r.join(i.home() || i.temp(), `.local`, `share`), e.runtime = () => process.env.XDG_RUNTIME_DIR || void 0, e.state = () => process.env.XDG_STATE_HOME || r.join(i.home() || i.temp(), `.local`, `state`), e;
		}, o = () => {
			let e = {};
			return e.cache = () => process.env.XDG_CACHE_HOME || r.join(r.join(i.home() || i.temp(), `Library`), `Caches`), e.config = () => process.env.XDG_CONFIG_HOME || r.join(r.join(i.home() || i.temp(), `Library`), `Preferences`), e.data = () => process.env.XDG_DATA_HOME || r.join(r.join(i.home() || i.temp(), `Library`), `Application Support`), e.runtime = () => process.env.XDG_RUNTIME_DIR || void 0, e.state = () => process.env.XDG_STATE_HOME || r.join(r.join(i.home() || i.temp(), `Library`), `State`), e;
		}, s = () => {
			let e = {};
			return e.cache = () => {
				let e = process.env.LOCALAPPDATA || r.join(i.home() || i.temp(), `AppData`, `Local`);
				return process.env.XDG_CACHE_HOME || r.join(e, `xdg.cache`);
			}, e.config = () => {
				let e = process.env.APPDATA || r.join(i.home() || i.temp(), `AppData`, `Roaming`);
				return process.env.XDG_CONFIG_HOME || r.join(e, `xdg.config`);
			}, e.data = () => {
				let e = process.env.APPDATA || r.join(i.home() || i.temp(), `AppData`, `Roaming`);
				return process.env.XDG_DATA_HOME || r.join(e, `xdg.data`);
			}, e.runtime = () => process.env.XDG_RUNTIME_DIR || void 0, e.state = () => {
				let e = process.env.LOCALAPPDATA || r.join(i.home() || i.temp(), `AppData`, `Local`);
				return process.env.XDG_STATE_HOME || r.join(e, `xdg.state`);
			}, e;
		}, c = () => {
			let e = function() {
				return c();
			}, t = {};
			return t = /^darwin$/i.test(process.platform) ? o() : /^win/i.test(process.platform) ? s() : a(), t.configDirs = () => {
				let e = [];
				return e.push(t.config()), process.env.XDG_CONFIG_DIRS && e.push(...process.env.XDG_CONFIG_DIRS.split(r.delimiter)), e;
			}, t.dataDirs = () => {
				let e = [];
				return e.push(t.data()), process.env.XDG_DATA_DIRS && e.push(...process.env.XDG_DATA_DIRS.split(r.delimiter)), e;
			}, Object.keys(t).forEach((n) => {
				e[n] = t[n];
			}), e;
		};
		n.exports = c();
	} }), ee = l({ "../../node_modules/.pnpm/xdg-app-paths@5.1.0/node_modules/xdg-app-paths/index.js"(t, n) {
		var r = p(`path`), i = p(`os`), a = h(), o = /^win/i.test(process.platform);
		function s(e, t) {
			if (e ||= {}, typeof e != `object` && (e = { isolated: e }), e.isolated = e.isolated === void 0 || e.isolated === null ? t : e.isolated, typeof e.isolated != `boolean`) throw TypeError(`Expected boolean for "isolated" argument, got ${typeof e.isolated}`);
			return e;
		}
		var c = (e, t) => {
			let n = {};
			return n.cache = (n = { isolated: null }) => (n = s(n, t), r.join(a.cache(), n.isolated ? e : ``)), n.config = (n = { isolated: null }) => (n = s(n, t), r.join(a.config(), n.isolated ? e : ``)), n.data = (n = { isolated: null }) => (n = s(n, t), r.join(a.data(), n.isolated ? e : ``)), n.runtime = (n = { isolated: null }) => (n = s(n, t), a.runtime() ? r.join(a.runtime(), n.isolated ? e : ``) : void 0), n.state = (n = { isolated: null }) => (n = s(n, t), r.join(a.state(), n.isolated ? e : ``)), n.configDirs = (n = { isolated: null }) => (n = s(n, t), a.configDirs().map((t) => r.join(t, n.isolated ? e : ``))), n.dataDirs = (n = { isolated: null }) => (n = s(n, t), a.dataDirs().map((t) => r.join(t, n.isolated ? e : ``))), n;
		}, l = (e, t) => {
			let { env: n } = process, o = i.homedir(), c = i.tmpdir(), l = n.APPDATA || r.join(o || c, `AppData`, `Roaming`), u = n.LOCALAPPDATA || r.join(o || c, `AppData`, `Local`), d = {};
			return d.cache = (i = { isolated: null }) => (i = s(i, t), !i.isolated || n.XDG_CACHE_HOME ? r.join(a.cache(), i.isolated ? e : ``) : r.join(u, i.isolated ? e : ``, `Cache`)), d.config = (i = { isolated: null }) => (i = s(i, t), !i.isolated || n.XDG_CONFIG_HOME ? r.join(a.config(), i.isolated ? e : ``) : r.join(l, i.isolated ? e : ``, `Config`)), d.data = (i = { isolated: null }) => (i = s(i, t), !i.isolated || n.XDG_DATA_HOME ? r.join(a.data(), i.isolated ? e : ``) : r.join(l, i.isolated ? e : ``, `Data`)), d.runtime = (n = { isolated: null }) => (n = s(n, t), a.runtime() ? r.join(a.runtime(), n.isolated ? e : ``) : void 0), d.state = (i = { isolated: null }) => (i = s(i, t), !i.isolated || n.XDG_STATE_HOME ? r.join(a.state(), i.isolated ? e : ``) : r.join(u, i.isolated ? e : ``, `State`)), d.configDirs = (i = { isolated: null }) => {
				i = s(i, t);
				let a = [d.config(i)];
				return n.XDG_CONFIG_DIRS && a.push(...n.XDG_CONFIG_DIRS.split(r.delimiter).map((t) => r.join(t, i.isolated ? e : ``))), a;
			}, d.dataDirs = (i = { isolated: null }) => {
				i = s(i, t);
				let a = [d.data(i)];
				return n.XDG_DATA_DIRS && a.push(...n.XDG_DATA_DIRS.split(r.delimiter).map((t) => r.join(t, i.isolated ? e : ``))), a;
			}, d;
		};
		n.exports = new class t {
			constructor(n = {
				name: null,
				suffix: null,
				isolated: !0
			}) {
				let i = function(e = {
					name: null,
					suffix: null,
					isolated: !0
				}) {
					return new t(e);
				};
				this._fn = i, n ||= {}, typeof n != `object` && (n = { name: n });
				let a = n.name || ``;
				if (typeof a != `string`) throw TypeError(`Expected string for "name" argument, got ${typeof a}`);
				let s = n.suffix || ``;
				if (typeof s != `string`) throw TypeError(`Expected string for "suffix" argument, got ${typeof s}`);
				let u = n.isolated === void 0 || n.isolated === null || n.isolated;
				if (typeof u != `boolean`) throw TypeError(`Expected boolean for "isolated" argument, got ${typeof u}`);
				a ||= r.parse(process.pkg ? process.execPath : p.main ? p.main.filename : process.argv[0]).name, s && (a += s), this._fn.$name = () => a, this._fn.$isolated = () => u;
				let d = o ? l(a, u) : c(a, u);
				return Object.keys(d).forEach((e) => {
					this._fn[e] = d[e];
				}), this._fn;
			}
		}();
	} }), g = {};
	u(g, {
		CRED_STORAGE_CONFIG_VALUES: () => _,
		CRED_STORAGE_VALUES: () => te,
		DEFAULT_CRED_STORAGE: () => v,
		authConfigHasUsableTokenData: () => Nl,
		authConfigSchema: () => Gc,
		credStorageSchema: () => Uc,
		defaultAuthConfig: () => ll,
		defaultGlobalConfig: () => sl,
		deleteAuthConfig: () => Dl,
		deleteAuthConfigFile: () => El,
		getAuthConfigFilePath: () => il,
		getCachePath: () => el,
		getConfigFilePath: () => rl,
		getDataPath: () => $c,
		getDefaultAuthConfig: () => cl,
		getDpopAuthConfigFilePath: () => al,
		getGlobalPathConfig: () => nl,
		getLikelyEffectiveCredStorage: () => Il,
		globalConfigSchema: () => Wc,
		guidanceConfigSchema: () => Vc,
		parseAuthConfig: () => fl,
		parseAuthFileConfig: () => pl,
		parseGlobalConfig: () => dl,
		readAuthConfig: () => Sl,
		readAuthConfigFile: () => bl,
		readAuthFileConfig: () => xl,
		readConfigFile: () => gl,
		readGlobalConfigFile: () => vl,
		telemetryConfigSchema: () => Bc,
		tryReadAuthConfig: () => Cl,
		updatesConfigSchema: () => Hc,
		writeAuthConfig: () => Tl,
		writeAuthConfigFile: () => wl,
		writeConfigFile: () => _l,
		writeGlobalConfigFile: () => yl
	}), n.exports = p$1(g);
	var _ = [
		`auto`,
		`file`,
		`keyring`
	], te = _.filter((e) => e !== `auto`), v = `file`, y = {};
	u(y, {
		BIGINT_FORMAT_RANGES: () => Re,
		CONSTANT_CATCH: () => St,
		Class: () => ft,
		NUMBER_FORMAT_RANGES: () => Le,
		aborted: () => j,
		allowsEval: () => De,
		assert: () => S,
		assertEqual: () => ne,
		assertIs: () => re,
		assertNever: () => ie,
		assertNotEqual: () => b,
		assignProp: () => w,
		attachSchema: () => Qe,
		base64ToUint8Array: () => ot,
		base64urlToUint8Array: () => ct,
		cached: () => le,
		captureStackTrace: () => Te,
		cleanEnum: () => at,
		cleanRegex: () => C,
		clone: () => k,
		cloneDef: () => ye,
		codePointLength: () => tt,
		constantCatch: () => Ct,
		createTransparentProxy: () => Pe,
		defineLazy: () => pe,
		defineLazyInternal: () => P,
		derived: () => ht,
		esc: () => Ce,
		escapeRegex: () => O,
		explicitlyAborted: () => Je,
		extend: () => He,
		finalizeIssue: () => M,
		floatSafeRemainder: () => de,
		getElementAtPath: () => be,
		getEnumValues: () => ae,
		getLengthableOrigin: () => nt,
		getParsedType: () => je,
		getSizableOrigin: () => $e,
		hexToUint8Array: () => ut,
		hide: () => mt,
		installLazyProp: () => xt,
		isObject: () => Ee,
		isPlainObject: () => Oe,
		issue: () => it,
		joinValues: () => oe,
		jsonStringifyReplacer: () => se,
		members: () => pt,
		merge: () => Ge,
		mergeDefs: () => D,
		normalizeParams: () => A,
		nullish: () => ue,
		numKeys: () => Ae,
		objectClone: () => me,
		omit: () => Ve,
		optionalKeys: () => Ie,
		own: () => N,
		parsedType: () => rt,
		partial: () => Ke,
		pick: () => ze,
		prefixIssues: () => Ye,
		primitiveTypes: () => Ne,
		promiseAllObject: () => xe,
		propertyKeyTypes: () => Me,
		randomString: () => Se,
		rawShape: () => he,
		required: () => qe,
		safeExtend: () => We,
		shallowClone: () => ke,
		sizeCaps: () => Ze,
		slugify: () => we,
		stringifyPrimitive: () => Fe,
		toZod: () => x,
		uint8ArrayToBase64: () => st,
		uint8ArrayToBase64url: () => lt,
		uint8ArrayToHex: () => dt,
		unwrapMessage: () => Xe
	});
	function ne(e) {
		return e;
	}
	function b(e) {
		return e;
	}
	function x() {
		return (e) => e;
	}
	function re(e) {}
	function ie(e) {
		throw Error(`Unexpected value in exhaustive check`);
	}
	function S(e) {}
	function ae(e) {
		let t = Object.values(e).filter((e) => typeof e == `number`);
		return Object.entries(e).filter(([e, n]) => t.indexOf(+e) === -1).map(([e, t]) => t);
	}
	function oe(e, t = `|`) {
		return e.map((e) => Fe(e)).join(t);
	}
	function se(e, t) {
		return typeof t == `bigint` ? t.toString() : t;
	}
	var ce = class {
		constructor(e) {
			this._getter = e, this._value = void 0;
		}
		get value() {
			let e = this._getter;
			return e !== void 0 && (this._value = e(), this._getter = void 0), this._value;
		}
	};
	function le(e) {
		return new ce(e);
	}
	function ue(e) {
		return e == null;
	}
	function C(e) {
		let t = +!!e.startsWith(`^`), n = e.endsWith(`$`) ? e.length - 1 : e.length;
		return e.slice(t, n);
	}
	function de(e, t) {
		let n = e / t, r = Math.round(n), i = 4 * 2 ** -52 * Math.max(Math.abs(n), 1);
		return Math.abs(n - r) < i ? 0 : n - r;
	}
	var fe = Symbol(`evaluating`);
	function pe(e, t, n) {
		let r;
		Object.defineProperty(e, t, {
			get() {
				if (r !== fe) return r === void 0 && (r = fe, r = n()), r;
			},
			set(n) {
				Object.defineProperty(e, t, { value: n });
			},
			configurable: !0
		});
	}
	function me(e) {
		return Object.create(Object.getPrototypeOf(e), Object.getOwnPropertyDescriptors(e));
	}
	function w(e, t, n) {
		Object.defineProperty(e, t, {
			value: n,
			writable: !0,
			enumerable: !0,
			configurable: !0
		});
	}
	function he(e) {
		let t = Object.getOwnPropertyDescriptor(e, `shape`);
		return t?.get ? t.get.raw : t?.value;
	}
	function T(e) {
		return he(e._zod.def) ?? e._zod.def.shape;
	}
	function ge(e, t, n) {
		Object.defineProperty(e, t, {
			get() {
				let e = n();
				return w(this, t, e), e;
			},
			enumerable: !0,
			configurable: !0
		});
	}
	function _e(e, t, n) {
		t in e ? w(e, t, n) : e[t] = n;
	}
	function E(e, t, n, r) {
		let i = T(t);
		for (let a of n) {
			let n = Object.getOwnPropertyDescriptor(i, a);
			n.enumerable && (n.get ? ge(e, a, () => {
				let e = t._zod.def.shape[a];
				return r ? r(e, a) : e;
			}) : _e(e, a, r ? r(n.value, a) : n.value));
		}
	}
	function ve(e, t) {
		for (let n of Reflect.ownKeys(t)) {
			let r = Object.getOwnPropertyDescriptor(t, n);
			r.enumerable && (r.get ? ge(e, n, () => t[n]) : _e(e, n, r.value));
		}
	}
	function D(...e) {
		let t = {};
		for (let n of e) {
			let e = Object.getOwnPropertyDescriptors(n);
			Object.assign(t, e);
		}
		return Object.defineProperties({}, t);
	}
	function ye(e) {
		return D(e._zod.def);
	}
	function be(e, t) {
		return t ? t.reduce((e, t) => e?.[t], e) : e;
	}
	function xe(e) {
		let t = Object.keys(e), n = t.map((t) => e[t]);
		return Promise.all(n).then((e) => {
			let n = {};
			for (let r = 0; r < t.length; r++) n[t[r]] = e[r];
			return n;
		});
	}
	function Se(e = 10) {
		let t = ``;
		for (let n = 0; n < e; n++) t += `abcdefghijklmnopqrstuvwxyz`[Math.floor(Math.random() * 26)];
		return t;
	}
	function Ce(e) {
		return JSON.stringify(e);
	}
	function we(e) {
		return e.toLowerCase().trim().replace(/[^\w\s-]/g, ``).replace(/[\s_-]+/g, `-`).replace(/^-+|-+$/g, ``);
	}
	var Te = `captureStackTrace` in Error ? Error.captureStackTrace : (...e) => {};
	function Ee(e) {
		return typeof e == `object` && !!e && !Array.isArray(e);
	}
	var De = le(() => {
		if (L.jitless || typeof navigator < `u` && navigator?.userAgent?.includes(`Cloudflare`)) return !1;
		try {
			return Function(``), !0;
		} catch {
			return !1;
		}
	});
	function Oe(e) {
		if (Ee(e) === !1) return !1;
		let t = e.constructor;
		if (t === void 0 || typeof t != `function`) return !0;
		let n = t.prototype;
		return Ee(n) !== !1 && Object.prototype.hasOwnProperty.call(n, `isPrototypeOf`) !== !1;
	}
	function ke(e) {
		return Oe(e) ? { ...e } : Array.isArray(e) ? [...e] : e instanceof Map ? new Map(e) : e instanceof Set ? new Set(e) : e;
	}
	function Ae(e) {
		let t = 0;
		for (let n in e) Object.prototype.hasOwnProperty.call(e, n) && t++;
		return t;
	}
	var je = (e) => {
		let t = typeof e;
		switch (t) {
			case `undefined`: return `undefined`;
			case `string`: return `string`;
			case `number`: return Number.isNaN(e) ? `nan` : `number`;
			case `boolean`: return `boolean`;
			case `function`: return `function`;
			case `bigint`: return `bigint`;
			case `symbol`: return `symbol`;
			case `object`: return Array.isArray(e) ? `array` : e === null ? `null` : e.then && typeof e.then == `function` && e.catch && typeof e.catch == `function` ? `promise` : typeof Map < `u` && e instanceof Map ? `map` : typeof Set < `u` && e instanceof Set ? `set` : typeof Date < `u` && e instanceof Date ? `date` : typeof File < `u` && e instanceof File ? `file` : `object`;
			default: throw Error(`Unknown data type: ${t}`);
		}
	}, Me = /* @__PURE__ */ new Set([
		`string`,
		`number`,
		`symbol`
	]), Ne = /* @__PURE__ */ new Set([
		`string`,
		`number`,
		`bigint`,
		`boolean`,
		`symbol`,
		`undefined`
	]);
	function O(e) {
		return e.replace(/[.*+?^${}()|[\]\\]/g, `\\$&`);
	}
	function k(e, t, n) {
		let r = new e._zod.constr(t ?? e._zod.def);
		return (!t || n?.parent) && (r._zod.parent = e), r;
	}
	function A(e) {
		let t = e;
		if (!t) return {};
		if (typeof t == `string`) return { error: () => t };
		if (t?.message !== void 0) {
			if (t?.error !== void 0) throw Error("Cannot specify both `message` and `error` params");
			t.error = t.message;
		}
		return delete t.message, typeof t.error == `string` ? {
			...t,
			error: () => t.error
		} : t;
	}
	function Pe(e) {
		let t;
		return new Proxy({}, {
			get(n, r, i) {
				return t ??= e(), Reflect.get(t, r, i);
			},
			set(n, r, i, a) {
				return t ??= e(), Reflect.set(t, r, i, a);
			},
			has(n, r) {
				return t ??= e(), Reflect.has(t, r);
			},
			deleteProperty(n, r) {
				return t ??= e(), Reflect.deleteProperty(t, r);
			},
			ownKeys(n) {
				return t ??= e(), Reflect.ownKeys(t);
			},
			getOwnPropertyDescriptor(n, r) {
				return t ??= e(), Reflect.getOwnPropertyDescriptor(t, r);
			},
			defineProperty(n, r, i) {
				return t ??= e(), Reflect.defineProperty(t, r, i);
			}
		});
	}
	function Fe(e) {
		return typeof e == `bigint` ? e.toString() + `n` : typeof e == `string` ? `"${e}"` : `${e}`;
	}
	function Ie(e) {
		return Object.keys(e).filter((t) => e[t]._zod.optin !== void 0 && e[t]._zod.optout === `optional`);
	}
	var Le = {
		safeint: [-(2 ** 53 - 1), 2 ** 53 - 1],
		int32: [-2147483648, 2147483647],
		uint32: [0, 4294967295],
		float32: [-34028234663852886e22, 34028234663852886e22],
		float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
	}, Re = {
		int64: [BigInt(`-9223372036854775808`), BigInt(`9223372036854775807`)],
		uint64: [BigInt(0), BigInt(`18446744073709551615`)]
	};
	function ze(e, t) {
		let n = e._zod.def, r = n.checks;
		if (r && r.length > 0) throw Error(`.pick() cannot be used on object schemas containing refinements`);
		let i = {};
		return E(i, e, Be(e, t)), k(e, D(n, {
			shape: i,
			checks: []
		}));
	}
	function Be(e, t) {
		let n = T(e), r = [];
		for (let e of Reflect.ownKeys(t)) {
			if (!Object.getOwnPropertyDescriptor(n, e)?.enumerable) throw Error(`Unrecognized key: "${String(e)}"`);
			t[e] && r.push(e);
		}
		return r;
	}
	function Ve(e, t) {
		let n = e._zod.def, r = n.checks;
		if (r && r.length > 0) throw Error(`.omit() cannot be used on object schemas containing refinements`);
		let i = new Set(Be(e, t)), a = {};
		return E(a, e, Reflect.ownKeys(T(e)).filter((e) => !i.has(e))), k(e, D(n, {
			shape: a,
			checks: []
		}));
	}
	function He(e, t) {
		if (!Oe(t)) throw Error(`Invalid input to extend: expected a plain object`);
		let n = e._zod.def.checks;
		if (n && n.length > 0) {
			let n = T(e);
			for (let e of Reflect.ownKeys(t)) if (Object.getOwnPropertyDescriptor(n, e) !== void 0) throw Error("Cannot overwrite keys on object schemas containing refinements. Use `.safeExtend()` instead.");
		}
		return k(e, D(e._zod.def, { shape: Ue(e, t) }));
	}
	function Ue(e, t) {
		let n = {};
		return E(n, e, Reflect.ownKeys(T(e))), ve(n, t), n;
	}
	function We(e, t) {
		if (!Oe(t)) throw Error(`Invalid input to safeExtend: expected a plain object`);
		return k(e, D(e._zod.def, { shape: Ue(e, t) }));
	}
	function Ge(e, t) {
		if (!t?._zod?.def) throw Error("Invalid input to merge: expected an object schema. To merge a plain shape, use `.extend()`.");
		if (e._zod.def.checks?.length) throw Error(`.merge() cannot be used on object schemas containing refinements. Use .safeExtend() instead.`);
		let n = {};
		return E(n, e, Reflect.ownKeys(T(e))), E(n, t, Reflect.ownKeys(T(t))), k(e, D(e._zod.def, {
			shape: n,
			get catchall() {
				return t._zod.def.catchall;
			},
			checks: t._zod.def.checks ?? []
		}));
	}
	function Ke(e, t, n, r = `partial`) {
		let i = t._zod.def.checks;
		if (i && i.length > 0) throw Error(`.${r}() cannot be used on object schemas containing refinements`);
		let a = n ? new Set(Be(t, n)) : void 0, o = {};
		return E(o, t, Reflect.ownKeys(T(t)), e && ((t, n) => a && !a.has(n) ? t : new e({
			type: `optional`,
			innerType: t
		}))), k(t, D(t._zod.def, {
			shape: o,
			checks: []
		}));
	}
	function qe(e, t, n) {
		let r = n ? new Set(Be(t, n)) : void 0, i = {};
		return E(i, t, Reflect.ownKeys(T(t)), (t, n) => r && !r.has(n) ? t : new e({
			type: `nonoptional`,
			innerType: t
		})), k(t, D(t._zod.def, { shape: i }));
	}
	function j(e, t = 0) {
		if (e.aborted === !0) return !0;
		for (let n = t; n < e.issues.length; n++) if (e.issues[n]?.continue !== !0) return !0;
		return !1;
	}
	function Je(e, t = 0) {
		if (e.aborted === !0) return !0;
		for (let n = t; n < e.issues.length; n++) if (e.issues[n]?.continue === !1) return !0;
		return !1;
	}
	function Ye(e, t) {
		return t.map((t) => {
			var n;
			return (n = t).path ?? (n.path = []), t.path.unshift(e), t;
		});
	}
	function Xe(e) {
		return typeof e == `string` ? e : e?.message;
	}
	function Ze(e) {
		let t = [];
		for (let n of e ?? []) {
			let e = n._zod.def;
			if (!/_(length|size)$|_equals$/.test(e.check)) break;
			let r = e.maximum ?? e.length ?? e.size;
			r >= 0 && t.push([r, n]);
		}
		return t;
	}
	function Qe(e, t, n) {
		var r;
		for (let i = t; i < e.length; i++) (r = e[i]).schema ?? (r.schema = n);
	}
	function M(e, t, n) {
		var r;
		let i = e.inst?._zod?.traits;
		i?.has(`$ZodType`) && (i.has(`$ZodCheck`) ? (r = e).schema ?? (r.schema = e.inst) : e.schema = e.inst);
		let a = e.schema === e.inst ? void 0 : e.schema?._zod.def?.error, o = e.message ? e.message : Xe(e.inst?._zod.def?.error?.(e)) ?? Xe(a?.(e)) ?? Xe(t?.error?.(e)) ?? Xe(n.customError?.(e)) ?? Xe(n.localeError?.(e)) ?? `Invalid input`, s = {};
		for (let t of Object.keys(e)) t === `inst` || t === `schema` || t === `continue` || t === `input` || t === `__proto__` || (s[t] = e[t]);
		return s.path ??= [], s.message = o, t?.reportInput && (s.input = e.input), s;
	}
	function $e(e) {
		return e instanceof Set ? `set` : e instanceof Map ? `map` : e instanceof File ? `file` : `unknown`;
	}
	var et = /[\uD800-\uDBFF]/;
	function tt(e) {
		let t = e.length;
		if (!et.test(e)) return t;
		let n = t;
		for (let r = 0; r < t - 1; r++) (e.charCodeAt(r) & 64512) == 55296 && (e.charCodeAt(r + 1) & 64512) == 56320 && (n--, r++);
		return n;
	}
	function nt(e) {
		return Array.isArray(e) ? `array` : typeof e == `string` ? `string` : `unknown`;
	}
	function rt(e) {
		let t = typeof e;
		switch (t) {
			case `number`: return Number.isNaN(e) ? `nan` : `number`;
			case `object`: {
				if (e === null) return `null`;
				if (Array.isArray(e)) return `array`;
				let t = e;
				if (t && Object.getPrototypeOf(t) !== Object.prototype && `constructor` in t && t.constructor) return t.constructor.name;
			}
		}
		return t;
	}
	function it(...e) {
		let [t, n, r] = e;
		return typeof t == `string` ? {
			message: t,
			code: `custom`,
			input: n,
			inst: r
		} : { ...t };
	}
	function at(e) {
		return Object.entries(e).filter(([e, t]) => Number.isNaN(Number.parseInt(e, 10))).map((e) => e[1]);
	}
	function ot(e) {
		let t = atob(e), n = new Uint8Array(t.length);
		for (let e = 0; e < t.length; e++) n[e] = t.charCodeAt(e);
		return n;
	}
	function st(e) {
		let t = ``;
		for (let n = 0; n < e.length; n++) t += String.fromCharCode(e[n]);
		return btoa(t);
	}
	function ct(e) {
		let t = e.replace(/-/g, `+`).replace(/_/g, `/`);
		return ot(t + `=`.repeat((4 - t.length % 4) % 4));
	}
	function lt(e) {
		return st(e).replace(/\+/g, `-`).replace(/\//g, `_`).replace(/=/g, ``);
	}
	function ut(e) {
		let t = e.replace(/^0x/, ``);
		if (t.length % 2 != 0) throw Error(`Invalid hex string length`);
		let n = new Uint8Array(t.length / 2);
		for (let e = 0; e < t.length; e += 2) n[e / 2] = Number.parseInt(t.slice(e, e + 2), 16);
		return n;
	}
	function dt(e) {
		return Array.from(e).map((e) => e.toString(16).padStart(2, `0`)).join(``);
	}
	var ft = class {
		constructor(...e) {}
	};
	function pt(e, t) {
		for (let n in t) {
			let r = Object.getOwnPropertyDescriptor(t, n);
			r.get ? Object.defineProperty(e, n, {
				...r,
				enumerable: !1
			}) : gt(e, n, r.value);
		}
	}
	function N(e, t, n, r = !0) {
		return Object.defineProperty(e, t, {
			configurable: !0,
			writable: !0,
			enumerable: r,
			value: n
		}), n;
	}
	function mt(e, t, n) {
		return N(e, t, n, !1);
	}
	function ht(e, t) {
		for (let n in e) {
			let r = e[n];
			Object.defineProperty(t, n, {
				configurable: !0,
				enumerable: !0,
				get() {
					return N(this, n, r(this));
				},
				set(e) {
					N(this, n, e);
				}
			});
		}
		return t;
	}
	function gt(e, t, n) {
		Object.defineProperty(e, t, {
			configurable: !0,
			get() {
				return this == null ? n : N(this, t, n.bind(this));
			},
			set(e) {
				N(this, t, e);
			}
		});
	}
	function _t(e, t) {
		let n = Object.getPrototypeOf(e);
		return t in n ? void 0 : n;
	}
	var vt, yt = !1, bt = {
		configurable: !0,
		get() {
			yt = !0;
		}
	};
	function P(e, t, n) {
		let r = Object.getPrototypeOf(e._zod);
		t in r && vt !== e._zod ? vt = void 0 : (vt = e._zod, Object.defineProperty(r, t, {
			configurable: !0,
			get() {
				Object.defineProperty(this, t, bt);
				let e = yt;
				yt = !1;
				try {
					let r = n(this);
					return yt ? delete this[t] : Object.defineProperty(this, t, {
						configurable: !0,
						writable: !0,
						value: r
					}), yt ||= e, r;
				} catch (n) {
					throw delete this[t], yt ||= e, n;
				}
			},
			set(e) {
				Object.defineProperty(this, t, {
					configurable: !0,
					writable: !0,
					value: e
				});
			}
		}));
	}
	function xt(e, t, n, r) {
		let i = _t(e, t);
		i && Object.defineProperty(i, t, {
			configurable: !0,
			get() {
				let e = {
					configurable: !0,
					writable: !0,
					enumerable: r,
					value: void 0
				};
				return Object.defineProperty(this, t, e), e.value = n(this), Object.defineProperty(this, t, e), e.value;
			},
			set(e) {
				Object.defineProperty(this, t, {
					configurable: !0,
					writable: !0,
					enumerable: r,
					value: e
				});
			}
		});
	}
	var St = `~constantCatch`;
	function Ct(e) {
		let t = () => e;
		return t[St] = !0, t;
	}
	var wt, Tt = {
		value: void 0,
		enumerable: !1
	}, Et = `captureStackTrace` in Error ? Error : null;
	function Dt(e) {
		let t = Et;
		if (t) {
			let n = t.stackTraceLimit;
			if (typeof n == `number`) {
				try {
					t.stackTraceLimit = 0;
				} catch {
					return Et = null, new e();
				}
				try {
					return new e();
				} finally {
					t.stackTraceLimit = n;
				}
			}
		}
		return new e();
	}
	function F(e, t, n, r) {
		let i = {};
		function a(e) {
			this.def = e, this.constr = d, this.traits = /* @__PURE__ */ new Set();
		}
		a.prototype = i;
		let o = n, s = o && /* @__PURE__ */ new WeakSet();
		function c(n, r) {
			if (n._zod) {
				if (n._zod.traits.has(e)) return;
			} else {
				Tt.value = new a(r);
				try {
					Object.defineProperty(n, "_zod", Tt);
				} finally {
					Tt.value = void 0;
				}
			}
			if (n._zod.traits.add(e), t(n, r), s) {
				let e = Object.getPrototypeOf(n), t = n._zod.constr.prototype, r = e;
				for (; r && r !== t;) r = Object.getPrototypeOf(r);
				let i = r ?? e;
				s.has(i) || (s.add(i), pt(i, o));
			}
			let i = d.prototype;
			for (let e in i) Object.prototype.hasOwnProperty.call(i, e) && (e in n || (n[e] = i[e].bind(n)));
		}
		let l = r?.Parent ?? Object;
		class u extends l {}
		Object.defineProperty(u, "name", { value: e });
		function d(e) {
			let t = r?.Parent ? Dt(u) : this;
			c(t, e);
			let n = t._zod.deferred;
			if (n) {
				for (let e of n) e();
				t._zod.deferred = void 0;
			}
			let i = globalThis.__zod_globalConfig?.postProcessor;
			return i && i(t), t;
		}
		return Object.defineProperty(d, "init", { value: c }), Object.defineProperty(d, Symbol.hasInstance, { value: (t) => r?.Parent && t instanceof r.Parent ? !0 : t?._zod?.traits?.has(e) }), Object.defineProperty(d, "name", { value: e }), d;
	}
	var I = class extends Error {
		constructor() {
			super(`Encountered Promise during synchronous parse. Use .parseAsync() instead.`);
		}
	}, Ot = class extends Error {
		constructor(e) {
			super(`Encountered unidirectional transform during encode: ${e}`), this.name = `ZodEncodeError`;
		}
	};
	(wt = globalThis).__zod_globalConfig ?? (wt.__zod_globalConfig = {});
	var L = globalThis.__zod_globalConfig;
	function R(e) {
		return e && Object.assign(L, e), L;
	}
	function kt() {
		let e = this._zod;
		return e.message ??= JSON.stringify(e.def, se, 2), e.message;
	}
	function At(e) {
		this._zod.message = e;
	}
	var jt = {
		get: kt,
		set: At,
		enumerable: !0,
		configurable: !0
	}, Mt = {
		value: void 0,
		enumerable: !1
	}, Nt = new WeakSet([Object.prototype, Error.prototype]), Pt = (e, t) => {
		e.name = `$ZodError`, Mt.value = t, Object.defineProperty(e, "issues", Mt), Mt.value = void 0, Object.defineProperty(e, "message", jt);
		let n = Object.getPrototypeOf(e);
		Nt.has(n) || (Nt.add(n), Object.defineProperty(n, "toString", {
			configurable: !0,
			enumerable: !1,
			get() {
				let e = () => this.message;
				return Object.defineProperty(this, "toString", {
					value: e,
					configurable: !0,
					writable: !0
				}), e;
			},
			set(e) {
				Object.defineProperty(this, "toString", {
					value: e,
					configurable: !0,
					writable: !0
				});
			}
		}));
	}, Ft = F(`$ZodError`, Pt);
	F(`$ZodError`, Pt, void 0, { Parent: Error });
	function It(e, t, n) {
		return Object.prototype.hasOwnProperty.call(e, t) || (t === `__proto__` ? Object.defineProperty(e, t, {
			value: n(),
			writable: !0,
			enumerable: !0,
			configurable: !0
		}) : e[t] = n()), e[t];
	}
	function Lt(e, t = (e) => e.message) {
		let n = {}, r = [];
		for (let i of e.issues) i.path.length > 0 ? It(n, i.path[0], () => []).push(t(i)) : r.push(t(i));
		return {
			formErrors: r,
			fieldErrors: n
		};
	}
	function Rt(e, t = (e) => e.message) {
		let n = { _errors: [] }, r = (e, i = []) => {
			for (let a of e.issues) if (a.code === `invalid_union` && a.errors.length) a.errors.map((e) => r({ issues: e }, [...i, ...a.path]));
			else if (a.code === `invalid_key`) r({ issues: a.issues }, [...i, ...a.path]);
			else if (a.code === `invalid_element`) r({ issues: a.issues }, [...i, ...a.path]);
			else {
				let e = [...i, ...a.path];
				if (e.length === 0) n._errors.push(t(a));
				else {
					let r = n, i = 0;
					for (; i < e.length;) {
						let n = e[i], o = i === e.length - 1;
						if (n === `_errors`) {
							o && r._errors.push(t(a)), i++;
							continue;
						}
						Object.prototype.hasOwnProperty.call(r, n) || Object.defineProperty(r, n, {
							value: { _errors: [] },
							enumerable: !0,
							writable: !0,
							configurable: !0
						});
						let s = r[n];
						o && s._errors.push(t(a)), r = s, i++;
					}
				}
			}
		};
		return r(e), n;
	}
	function zt(e, t) {
		return {
			callee: t?.callee ?? e,
			Err: t?.Err
		};
	}
	var Bt = (e) => {
		let t = (n, r, i, a) => {
			let o = i ? {
				...i,
				async: !1
			} : { async: !1 }, s = n._zod.run({
				value: r,
				issues: []
			}, o);
			if (s instanceof Promise) throw new I();
			if (s.issues.length) {
				let n = new ((a?.Err) ?? e)(s.issues.map((e) => M(e, o, R())));
				throw Te(n, a?.callee ?? t), n;
			}
			return s.value;
		};
		return t;
	}, Vt = (e) => {
		let t = async (n, r, i, a) => {
			let o = i ? {
				...i,
				async: !0
			} : { async: !0 }, s = n._zod.run({
				value: r,
				issues: []
			}, o);
			if (s instanceof Promise && (s = await s), s.issues.length) {
				let n = new ((a?.Err) ?? e)(s.issues.map((e) => M(e, o, R())));
				throw Te(n, a?.callee ?? t), n;
			}
			return s.value;
		};
		return t;
	}, Ht = (e) => (t, n, r) => {
		let i = r ? {
			...r,
			async: !1
		} : { async: !1 }, a = t._zod.run({
			value: n,
			issues: []
		}, i);
		if (a instanceof Promise) throw new I();
		return a.issues.length ? Ut(e, a.issues, i) : {
			success: !0,
			data: a.value
		};
	};
	function Ut(e, t, n) {
		let r;
		return {
			success: !1,
			get error() {
				return r || (r = new e(t.map((e) => M(e, n, R()))), t = void 0, n = void 0), r;
			},
			set error(e) {
				r = e, t = void 0, n = void 0;
			}
		};
	}
	var Wt = (e) => async (t, n, r) => {
		let i = r ? {
			...r,
			async: !0
		} : { async: !0 }, a = t._zod.run({
			value: n,
			issues: []
		}, i);
		return a instanceof Promise && (a = await a), a.issues.length ? Ut(e, a.issues, i) : {
			success: !0,
			data: a.value
		};
	}, Gt = Symbol.for(`zod.compile.invalid`), Kt = Symbol.for(`zod.compile.fallback`), qt = (e, t, n) => {
		let r = e._zod.bag.validator;
		if (r !== void 0) {
			if (r(t) !== Gt) return !0;
			if (r.definite === !0 && n === void 0) return !1;
		}
		return Jt(e, t, n);
	};
	function Jt(e, t, n) {
		let r = n ? {
			...n,
			async: !1,
			abortEarly: !0
		} : {
			async: !1,
			abortEarly: !0
		}, i = e._zod.bag.fallbackRun, a;
		if (i ? (r[Kt] = !0, a = i({
			value: t,
			issues: []
		}, r)) : a = e._zod.run({
			value: t,
			issues: []
		}, r), a instanceof Promise) throw new I();
		return a.issues.length === 0;
	}
	var Yt = async (e, t, n) => {
		let r = n ? {
			...n,
			async: !0,
			abortEarly: !0
		} : {
			async: !0,
			abortEarly: !0
		}, i = e._zod.run({
			value: t,
			issues: []
		}, r);
		return i instanceof Promise && (i = await i), i.issues.length === 0;
	}, Xt = (e) => {
		let t = Bt(e), n = (e, r, i, a) => {
			let o = i ? {
				...i,
				direction: `backward`
			} : { direction: `backward` };
			return t(e, r, o, zt(n, a));
		};
		return n;
	}, Zt = (e) => {
		let t = Bt(e), n = (e, r, i, a) => t(e, r, i, zt(n, a));
		return n;
	}, Qt = (e) => {
		let t = Vt(e), n = async (e, r, i, a) => {
			let o = i ? {
				...i,
				direction: `backward`
			} : { direction: `backward` };
			return await t(e, r, o, zt(n, a));
		};
		return n;
	}, $t = (e) => {
		let t = Vt(e), n = async (e, r, i, a) => await t(e, r, i, zt(n, a));
		return n;
	}, en = (e) => (t, n, r) => {
		let i = r ? {
			...r,
			direction: `backward`
		} : { direction: `backward` };
		return Ht(e)(t, n, i);
	}, tn = (e) => (t, n, r) => Ht(e)(t, n, r), nn = (e) => async (t, n, r) => {
		let i = r ? {
			...r,
			direction: `backward`
		} : { direction: `backward` };
		return Wt(e)(t, n, i);
	}, rn = (e) => async (t, n, r) => Wt(e)(t, n, r), an = /^[cC][0-9a-z]{6,}$/, on = /^[0-9a-z]+$/, sn = /^[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}$/, cn = /^[0-9a-vA-V]{20}$/, ln = /^[A-Za-z0-9]{27}$/, un = /^[a-zA-Z0-9_-]{21}$/;
	function dn(e) {
		return RegExp(`^[a-zA-Z0-9_-]{${e}}$`);
	}
	var fn = /^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/, pn = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/, mn = (e) => e ? RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${e}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`) : /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/, hn = /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/, gn = `^(?=[\\s\\S]*[\\p{Extended_Pictographic}\\p{Regional_Indicator}\\u20E3])[\\p{Extended_Pictographic}\\p{Emoji_Component}]+$`;
	function _n() {
		return new RegExp(gn, `u`);
	}
	var vn = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/, yn = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/, bn = /^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/, xn = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/, Sn = /^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/, Cn = /^(?:[A-Za-z0-9_-]{4})*(?:[A-Za-z0-9_-]{2,3})?$/, wn = /^https?$/, Tn = /^\+[1-9]\d{6,14}$/, En = `(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))`;
	function Dn(e) {
		return RegExp(`^${e}$`);
	}
	var On = Dn(En);
	function kn(e) {
		let t = `(?:[01]\\d|2[0-3]):[0-5]\\d`;
		return typeof e.precision == `number` ? e.precision === -1 ? `${t}` : e.precision === 0 ? `${t}:[0-5]\\d` : `${t}:[0-5]\\d\\.\\d{${e.precision}}` : e.seconds ? `${t}:[0-5]\\d(?:\\.\\d+)?` : `${t}(?::[0-5]\\d(?:\\.\\d+)?)?`;
	}
	function An(e) {
		return RegExp(`^${kn(e)}$`);
	}
	function jn(e) {
		let t = [`Z`];
		e.offset && t.push(`([+-](?:[01]\\d|2[0-3]):[0-5]\\d)`);
		let n = `${kn({
			precision: e.precision,
			seconds: !0
		})}(?:${t.join(`|`)})`, r = e.local ? `${n}|${kn({ precision: e.precision })}` : n;
		return RegExp(`^${En}T(?:${r})$`);
	}
	var Mn = /^[\s\S]{0,}$/, Nn = /^-?\d+(?:\.\d+)?$/, Pn = /^(?:true|false)$/i, Fn = /^[^A-Z]*$/, In = /^[^a-z]*$/, z = F(`$ZodCheck`, (e, t) => {
		var n;
		e._zod ??= {}, e._zod.def = t, (n = e._zod).onattach ?? (n.onattach = []);
	}), Ln = (e) => {
		let t = e.value;
		return !ue(t) && t.length !== void 0;
	}, Rn = {
		number: `number`,
		bigint: `bigint`,
		object: `date`
	}, zn = F(`$ZodCheckLessThan`, (e, t) => {
		z.init(e, t);
		let n = Rn[typeof t.value];
		e._zod.check = (r) => {
			(t.inclusive ? r.value <= t.value : r.value < t.value) || r.issues.push({
				origin: Rn[typeof r.value] ?? n,
				code: `too_big`,
				maximum: typeof t.value == `object` ? t.value.getTime() : t.value,
				input: r.value,
				inclusive: t.inclusive,
				inst: e,
				continue: !t.abort
			});
		};
	}), Bn = F(`$ZodCheckGreaterThan`, (e, t) => {
		z.init(e, t);
		let n = Rn[typeof t.value];
		e._zod.check = (r) => {
			(t.inclusive ? r.value >= t.value : r.value > t.value) || r.issues.push({
				origin: Rn[typeof r.value] ?? n,
				code: `too_small`,
				minimum: typeof t.value == `object` ? t.value.getTime() : t.value,
				input: r.value,
				inclusive: t.inclusive,
				inst: e,
				continue: !t.abort
			});
		};
	}), Vn = F(`$ZodCheckMultipleOf`, (e, t) => {
		z.init(e, t), e._zod.check = (n) => {
			if (typeof n.value != typeof t.value) throw Error(`Cannot mix number and bigint in multiple_of check.`);
			(typeof n.value == `bigint` ? t.value !== BigInt(0) && n.value % t.value === BigInt(0) : de(n.value, t.value) === 0) || n.issues.push({
				origin: typeof n.value,
				code: `not_multiple_of`,
				divisor: t.value,
				input: n.value,
				inst: e,
				continue: !t.abort
			});
		};
	}), Hn = F(`$ZodCheckNumberFormat`, (e, t) => {
		z.init(e, t), t.format = t.format || `float64`;
		let n = t.format?.includes(`int`), r = n ? `int` : `number`, [i, a] = Le[t.format];
		e._zod.check = (o) => {
			let s = o.value;
			if (n) {
				if (!Number.isInteger(s)) {
					o.issues.push({
						expected: r,
						format: t.format,
						code: `invalid_type`,
						continue: !1,
						input: s,
						inst: e
					});
					return;
				}
				if (!Number.isSafeInteger(s)) {
					s > 0 ? o.issues.push({
						input: s,
						code: `too_big`,
						maximum: 2 ** 53 - 1,
						note: `Integers must be within the safe integer range.`,
						inst: e,
						origin: r,
						inclusive: !0,
						continue: !t.abort
					}) : o.issues.push({
						input: s,
						code: `too_small`,
						minimum: -(2 ** 53 - 1),
						note: `Integers must be within the safe integer range.`,
						inst: e,
						origin: r,
						inclusive: !0,
						continue: !t.abort
					});
					return;
				}
			}
			s < i && o.issues.push({
				origin: `number`,
				input: s,
				code: `too_small`,
				minimum: i,
				inclusive: !0,
				inst: e,
				continue: !t.abort
			}), s > a && o.issues.push({
				origin: `number`,
				input: s,
				code: `too_big`,
				maximum: a,
				inclusive: !0,
				inst: e,
				continue: !t.abort
			});
		};
	}), Un = F(`$ZodCheckMaxLength`, (e, t) => {
		var n;
		z.init(e, t), (n = e._zod.def).when ?? (n.when = Ln), e._zod.check = (n) => {
			let r = n.value, i = r.length;
			if ((typeof r == `string` && i > t.maximum ? tt(r) : i) <= t.maximum) return;
			let a = nt(r);
			n.issues.push({
				origin: a,
				code: `too_big`,
				maximum: t.maximum,
				inclusive: !0,
				input: r,
				inst: e,
				continue: !t.abort
			});
		};
	}), Wn = F(`$ZodCheckMinLength`, (e, t) => {
		var n;
		z.init(e, t), (n = e._zod.def).when ?? (n.when = Ln), e._zod.check = (n) => {
			let r = n.value, i = r.length;
			if ((typeof r == `string` && i >= t.minimum && i < t.minimum * 2 ? tt(r) : i) >= t.minimum) return;
			let a = nt(r);
			n.issues.push({
				origin: a,
				code: `too_small`,
				minimum: t.minimum,
				inclusive: !0,
				input: r,
				inst: e,
				continue: !t.abort
			});
		};
	}), Gn = F(`$ZodCheckLengthEquals`, (e, t) => {
		var n;
		z.init(e, t), (n = e._zod.def).when ?? (n.when = Ln), e._zod.check = (n) => {
			let r = n.value, i = r.length, a = typeof r == `string` && i >= t.length && i <= t.length * 2 ? tt(r) : i;
			if (a === t.length) return;
			let o = nt(r), s = a > t.length;
			n.issues.push({
				origin: o,
				...s ? {
					code: `too_big`,
					maximum: t.length
				} : {
					code: `too_small`,
					minimum: t.length
				},
				inclusive: !0,
				exact: !0,
				input: n.value,
				inst: e,
				continue: !t.abort
			});
		};
	}), Kn = F(`$ZodCheckStringFormat`, (e, t) => {
		var n, r;
		z.init(e, t), t.pattern ? (n = e._zod).check ?? (n.check = (n) => {
			t.pattern.lastIndex = 0, !t.pattern.test(n.value) && n.issues.push({
				origin: `string`,
				code: `invalid_format`,
				format: t.format,
				input: n.value,
				...t.pattern ? { pattern: t.pattern.toString() } : {},
				inst: e,
				continue: !t.abort
			});
		}) : (r = e._zod).check ?? (r.check = () => {});
	}), qn = F(`$ZodCheckRegex`, (e, t) => {
		Kn.init(e, t), e._zod.check = (n) => {
			t.pattern.lastIndex = 0, !t.pattern.test(n.value) && n.issues.push({
				origin: `string`,
				code: `invalid_format`,
				format: `regex`,
				input: n.value,
				pattern: t.pattern.toString(),
				inst: e,
				continue: !t.abort
			});
		};
	}), Jn = F(`$ZodCheckLowerCase`, (e, t) => {
		t.pattern ??= Fn, Kn.init(e, t);
	}), Yn = F(`$ZodCheckUpperCase`, (e, t) => {
		t.pattern ??= In, Kn.init(e, t);
	}), Xn = F(`$ZodCheckIncludes`, (e, t) => {
		z.init(e, t);
		let n = O(t.includes);
		t.pattern = new RegExp(typeof t.position == `number` ? `^.{${t.position},}${n}` : n), e._zod.check = (n) => {
			n.value.includes(t.includes, t.position) || n.issues.push({
				origin: `string`,
				code: `invalid_format`,
				format: `includes`,
				includes: t.includes,
				input: n.value,
				inst: e,
				continue: !t.abort
			});
		};
	}), Zn = F(`$ZodCheckStartsWith`, (e, t) => {
		z.init(e, t);
		let n = RegExp(`^${O(t.prefix)}.*`);
		t.pattern ??= n, e._zod.check = (n) => {
			n.value.startsWith(t.prefix) || n.issues.push({
				origin: `string`,
				code: `invalid_format`,
				format: `starts_with`,
				prefix: t.prefix,
				input: n.value,
				inst: e,
				continue: !t.abort
			});
		};
	}), Qn = F(`$ZodCheckEndsWith`, (e, t) => {
		z.init(e, t);
		let n = RegExp(`.*${O(t.suffix)}$`);
		t.pattern ??= n, e._zod.check = (n) => {
			n.value.endsWith(t.suffix) || n.issues.push({
				origin: `string`,
				code: `invalid_format`,
				format: `ends_with`,
				suffix: t.suffix,
				input: n.value,
				inst: e,
				continue: !t.abort
			});
		};
	}), $n = F(`$ZodCheckOverwrite`, (e, t) => {
		z.init(e, t), e._zod.check = (e) => {
			e.value = t.tx(e.value);
		};
	}), er = class {
		constructor(e = [], t = {}) {
			this.content = [], this.indent = 0, this.args = e, this.closed = t;
		}
		indented(e) {
			this.indent += 1;
			try {
				e(this);
			} finally {
				--this.indent;
			}
		}
		write(e) {
			if (typeof e == `function`) {
				e(this, { execution: `sync` }), e(this, { execution: `async` });
				return;
			}
			let t = e.split(`
`).filter((e) => e), n = Math.min(...t.map((e) => e.length - e.trimStart().length)), r = t.map((e) => e.slice(n)).map((e) => ` `.repeat(this.indent * 2) + e);
			for (let e of r) this.content.push(e);
		}
		compile() {
			let e = Function, t = this?.content ?? [``];
			return new e(...Object.keys(this.closed), `return function (${this.args.join(`, `)}) {
${t.join(`
`)}
};`)(...Object.values(this.closed));
		}
	}, tr = {
		major: 4,
		minor: 6,
		patch: 7
	}, B = F(`$ZodType`, (e, t) => {
		var n;
		e ??= {}, e._zod.def = t, e._zod.bag = e._zod.bag || {}, e._zod.version = tr;
		let r = e._zod.def.checks, i = e._zod.traits.has(`$ZodCheck`) ? [e, ...r ?? []] : r?.length ? [...r] : [];
		for (let t of i) for (let n of t._zod.onattach) n(e);
		if (i.length === 0) (n = e._zod).deferred ?? (n.deferred = []), e._zod.deferred?.push(() => {
			e._zod.run = e._zod.parse;
		});
		else {
			let t = (t, n, r) => {
				if (t.memo) return t;
				let i = j(t), a;
				for (let o of n) {
					if (o._zod.def.when) {
						if (Je(t) || !o._zod.def.when(t)) continue;
					} else if (i) continue;
					let n = t.issues.length, s = o._zod.check(t);
					if (s instanceof Promise && r?.async === !1) throw new I();
					if (a || s instanceof Promise) a = (a ?? Promise.resolve()).then(async () => {
						await s, t.issues.length !== n && (Qe(t.issues, n, e), i ||= j(t, n));
					});
					else {
						if (t.issues.length === n) continue;
						Qe(t.issues, n, e), i ||= j(t, n);
					}
				}
				return a ? a.then(() => t) : t;
			}, n = (n, r, a) => {
				if (j(n)) return n.aborted = !0, n;
				let o = t(r, i, a);
				if (o instanceof Promise) {
					if (a.async === !1) throw new I();
					return o.then((t) => e._zod.parse(t, a));
				}
				return e._zod.parse(o, a);
			};
			e._zod.run = (r, a) => {
				if (a.skipChecks) return e._zod.parse(r, a);
				if (a.direction === `backward`) {
					let t = e._zod.parse({
						value: r.value,
						issues: []
					}, {
						...a,
						skipChecks: !0
					});
					return t instanceof Promise ? t.then((e) => n(e, r, a)) : n(t, r, a);
				}
				let o = e._zod.parse(r, a);
				if (o instanceof Promise) {
					if (a.async === !1) throw new I();
					return o.then((e) => t(e, i, a));
				}
				return t(o, i, a);
			};
		}
	}, {
		get "~standard"() {
			return mt(this, `~standard`, ir(this));
		},
		set "~standard"(e) {
			N(this, `~standard`, e);
		}
	}), nr = (e, t) => e.issues.length ? { issues: e.issues.map((e) => M(e, t, R())) } : { value: e.value };
	async function rr(e, t) {
		let n = { async: !0 };
		return nr(await e._zod.run({
			value: t,
			issues: []
		}, n), n);
	}
	function ir(e) {
		return {
			validate: (t) => {
				let n = { async: !1 };
				try {
					let r = e._zod.run({
						value: t,
						issues: []
					}, n);
					if (!(r instanceof Promise)) return nr(r, n);
				} catch {}
				return rr(e, t);
			},
			vendor: `zod`,
			version: 1
		};
	}
	var ar = F(`$ZodString`, (e, t) => {
		B.init(e, t), e._zod.pattern = t.pattern ?? Mn, e._zod.parse = (n, r) => {
			if (t.coerce) try {
				n.value = String(n.value);
			} catch {}
			return typeof n.value == `string` || n.issues.push({
				expected: `string`,
				code: `invalid_type`,
				input: n.value,
				inst: e
			}), n;
		};
	}), V = F(`$ZodStringFormat`, (e, t) => {
		Kn.init(e, t), ar.init(e, t);
	}), or = F(`$ZodGUID`, (e, t) => {
		t.pattern ??= pn, V.init(e, t);
	}), sr = F(`$ZodUUID`, (e, t) => {
		if (t.version) {
			let e = {
				v1: 1,
				v2: 2,
				v3: 3,
				v4: 4,
				v5: 5,
				v6: 6,
				v7: 7,
				v8: 8
			}[t.version];
			if (e === void 0) throw Error(`Invalid UUID version: "${t.version}"`);
			t.pattern ??= mn(e);
		} else t.pattern ??= mn();
		V.init(e, t);
	}), cr = F(`$ZodEmail`, (e, t) => {
		t.pattern ??= hn, V.init(e, t);
	}), lr = 1, ur = 2;
	function dr(e) {
		try {
			return typeof URL < `u` && typeof URL.canParse == `function` ? URL.canParse(e) : (new URL(e), !0);
		} catch {
			return !1;
		}
	}
	function fr(e, t) {
		return !(`normalize` in t) && !(`hostname` in t) && !(`protocol` in t) ? dr(e) || ur : pr(e, t);
	}
	function pr(e, t) {
		if (!t.normalize && t.protocol?.source === wn.source && !/^https?:\/\//i.test(e)) return lr;
		try {
			if (typeof URL < `u`) {
				let t = URL;
				if (typeof t.parse == `function`) return t.parse(e) ?? ur;
			}
			return new URL(e);
		} catch {
			return ur;
		}
	}
	var mr = /[\t\n\r]/g;
	function hr(e) {
		return e.replace(mr, ``);
	}
	function gr(e, t) {
		return t.lastIndex = 0, t.test(e.hostname);
	}
	function _r(e, t) {
		return t.lastIndex = 0, t.test(e.protocol.endsWith(`:`) ? e.protocol.slice(0, -1) : e.protocol);
	}
	var vr = F(`$ZodURL`, (e, t) => {
		V.init(e, t), e._zod.check = (n) => {
			try {
				let r = n.value.trim(), i = fr(r, t);
				if (i === lr) {
					n.issues.push({
						code: `invalid_format`,
						format: `url`,
						note: `Invalid URL format`,
						input: n.value,
						inst: e,
						continue: !t.abort
					});
					return;
				}
				if (i === ur) {
					n.issues.push({
						code: `invalid_format`,
						format: `url`,
						input: n.value,
						inst: e,
						continue: !t.abort
					});
					return;
				}
				if (i === !0) {
					n.value = hr(r);
					return;
				}
				t.hostname && !gr(i, t.hostname) && n.issues.push({
					code: `invalid_format`,
					format: `url`,
					note: `Invalid hostname`,
					pattern: t.hostname.source,
					input: n.value,
					inst: e,
					continue: !t.abort
				}), t.protocol && !_r(i, t.protocol) && n.issues.push({
					code: `invalid_format`,
					format: `url`,
					note: `Invalid protocol`,
					pattern: t.protocol.source,
					input: n.value,
					inst: e,
					continue: !t.abort
				}), n.value = t.normalize ? i.href : hr(r);
				return;
			} catch {
				n.issues.push({
					code: `invalid_format`,
					format: `url`,
					input: n.value,
					inst: e,
					continue: !t.abort
				});
			}
		};
	}), yr = F(`$ZodEmoji`, (e, t) => {
		t.pattern ??= _n(), V.init(e, t);
	}), br = F(`$ZodNanoID`, (e, t) => {
		if (t.length !== void 0 && (!Number.isInteger(t.length) || t.length < 1)) throw Error(`Invalid nanoid length: ${t.length}`);
		t.pattern ??= t.length === void 0 ? un : dn(t.length), V.init(e, t);
	}), xr = F(`$ZodCUID`, (e, t) => {
		t.pattern ??= an, V.init(e, t);
	}), Sr = F(`$ZodCUID2`, (e, t) => {
		t.pattern ??= on, V.init(e, t);
	}), Cr = F(`$ZodULID`, (e, t) => {
		t.pattern ??= sn, V.init(e, t);
	}), wr = F(`$ZodXID`, (e, t) => {
		t.pattern ??= cn, V.init(e, t);
	}), Tr = F(`$ZodKSUID`, (e, t) => {
		t.pattern ??= ln, V.init(e, t);
	}), Er = F(`$ZodISODateTime`, (e, t) => {
		t.pattern ??= jn(t), V.init(e, t);
	}), Dr = F(`$ZodISODate`, (e, t) => {
		t.pattern ??= On, V.init(e, t);
	}), Or = F(`$ZodISOTime`, (e, t) => {
		t.pattern ??= An(t), V.init(e, t);
	}), kr = F(`$ZodISODuration`, (e, t) => {
		t.pattern ??= fn, V.init(e, t);
	}), Ar = F(`$ZodIPv4`, (e, t) => {
		t.pattern ??= vn, V.init(e, t);
	}), jr = /^[0-9a-fA-F:.]+$/;
	function Mr(e) {
		return jr.test(e) ? dr(`http://[${e}]`) : !1;
	}
	var Nr = F(`$ZodIPv6`, (e, t) => {
		t.pattern ??= yn, V.init(e, t), e._zod.check = (n) => {
			Mr(n.value) || n.issues.push({
				code: `invalid_format`,
				format: `ipv6`,
				input: n.value,
				inst: e,
				continue: !t.abort
			});
		};
	}), Pr = F(`$ZodCIDRv4`, (e, t) => {
		t.pattern ??= bn, V.init(e, t);
	});
	function Fr(e) {
		let t = e.split(`/`);
		if (t.length !== 2) return !1;
		let [n, r] = t;
		if (!r) return !1;
		let i = Number(r);
		return `${i}` !== r || i < 0 || i > 128 ? !1 : Mr(n);
	}
	var Ir = F(`$ZodCIDRv6`, (e, t) => {
		t.pattern ??= xn, V.init(e, t), e._zod.check = (n) => {
			Fr(n.value) || n.issues.push({
				code: `invalid_format`,
				format: `cidrv6`,
				input: n.value,
				inst: e,
				continue: !t.abort
			});
		};
	});
	function Lr(e) {
		if (e === ``) return !0;
		if (/\s/.test(e) || e.length % 4 != 0) return !1;
		try {
			return atob(e), !0;
		} catch {
			return !1;
		}
	}
	var Rr = /^[0-9a-zA-Z+/]*={0,2}$/, zr = F(`$ZodBase64`, (e, t) => {
		t.pattern ??= Rr, V.init(e, t), e._zod.check = (n) => {
			Lr(n.value) || n.issues.push({
				code: `invalid_format`,
				format: `base64`,
				input: n.value,
				inst: e,
				continue: !t.abort
			});
		};
	}), Br = /^[A-Za-z0-9_-]*$/;
	function Vr(e) {
		if (!Br.test(e)) return !1;
		let t = e.replace(/[-_]/g, (e) => e === `-` ? `+` : `/`);
		return Lr(t.padEnd(Math.ceil(t.length / 4) * 4, `=`));
	}
	var Hr = F(`$ZodBase64URL`, (e, t) => {
		t.pattern ??= Br, V.init(e, t), e._zod.check = (n) => {
			Vr(n.value) || n.issues.push({
				code: `invalid_format`,
				format: `base64url`,
				input: n.value,
				inst: e,
				continue: !t.abort
			});
		};
	}), Ur = F(`$ZodE164`, (e, t) => {
		t.pattern ??= Tn, V.init(e, t);
	});
	function Wr(e, t = null) {
		try {
			let n = e.split(`.`);
			if (n.length !== 3) return !1;
			let [r] = n;
			if (!r) return !1;
			let i = JSON.parse(atob(r));
			return !(`typ` in i && i?.typ !== `JWT` || !i.alg || t && (!(`alg` in i) || i.alg !== t));
		} catch {
			return !1;
		}
	}
	var Gr = F(`$ZodJWT`, (e, t) => {
		V.init(e, t), e._zod.check = (n) => {
			Wr(n.value, t.alg) || n.issues.push({
				code: `invalid_format`,
				format: `jwt`,
				input: n.value,
				inst: e,
				continue: !t.abort
			});
		};
	}), Kr = F(`$ZodNumber`, (e, t) => {
		B.init(e, t), e._zod.pattern = Nn, e._zod.parse = (n, r) => {
			if (t.coerce) try {
				n.value = Number(n.value);
			} catch {}
			let i = n.value;
			if (typeof i == `number` && !Number.isNaN(i) && Number.isFinite(i)) return n;
			let a = typeof i == `number` ? Number.isNaN(i) ? `NaN` : Number.isFinite(i) ? void 0 : String(i) : void 0;
			return n.issues.push({
				expected: `number`,
				code: `invalid_type`,
				input: i,
				inst: e,
				...a ? { received: a } : {}
			}), n;
		};
	}), qr = F(`$ZodNumberFormat`, (e, t) => {
		Hn.init(e, t), Kr.init(e, t);
	}), Jr = F(`$ZodBoolean`, (e, t) => {
		B.init(e, t), e._zod.pattern = Pn, e._zod.parse = (n, r) => {
			if (t.coerce) try {
				n.value = !!n.value;
			} catch {}
			let i = n.value;
			return typeof i == `boolean` || n.issues.push({
				expected: `boolean`,
				code: `invalid_type`,
				input: i,
				inst: e
			}), n;
		};
	}), Yr = F(`$ZodUnknown`, (e, t) => {
		B.init(e, t), e._zod.parse = (e) => e;
	}), Xr = F(`$ZodNever`, (e, t) => {
		B.init(e, t), e._zod.parse = (t, n) => (t.issues.push({
			expected: `never`,
			code: `invalid_type`,
			input: t.value,
			inst: e
		}), t);
	});
	function Zr(e, t) {
		let n = Ze(e._zod.def.checks);
		if (!n.length) return;
		let r = Math.min(...n.map((e) => e[0])), i = e._zod.parse;
		e._zod.parse = (n, a) => {
			let o = t(n.value);
			if (o > r && !a?.skipChecks && a?.direction !== `backward`) {
				for (let [t, r] of Ze(e._zod.def.checks)) if (o > t && r._zod.def.when(n)) {
					let t = n.issues.length;
					return r._zod.check(n), n.issues[t].continue = !1, Qe(n.issues, t, e), n;
				}
			}
			return i(n, a);
		};
	}
	var Qr = (e) => Array.isArray(e) ? e.length : -1;
	function $r(e, t, n) {
		e.issues.length && t.issues.push(...Ye(n, e.issues)), t.value[n] = e.value;
	}
	var ei = F(`$ZodArray`, (e, t) => {
		B.init(e, t);
		let n = L.memoizer;
		n?.attach(e), e._zod.parse = (r, i) => {
			let a = r.value;
			if (!Array.isArray(a)) return r.issues.push({
				expected: `array`,
				code: `invalid_type`,
				input: a,
				inst: e
			}), r;
			r.value = n ? n.alloc(e, r, Array(a.length), i) : Array(a.length);
			let o = [], s = i?.abortEarly;
			for (let e = 0; e < a.length; e++) {
				let n = a[e], c = t.element._zod.run({
					value: n,
					issues: []
				}, i);
				if (c instanceof Promise) o.push(c.then((t) => $r(t, r, e)));
				else if ($r(c, r, e), s && c.issues.length !== 0 && j(c)) break;
			}
			return o.length ? Promise.all(o).then(() => r) : r;
		}, Zr(e, Qr);
	});
	function ti(e, t, n, r, i, a) {
		let o = n in r, s = a === `optional`;
		if (o || !s || i !== `optional`) {
			if (e.issues.length) {
				if (i !== void 0 && s && !o) return;
				t.issues.push(...Ye(n, e.issues));
			}
			if (!o && i === void 0) {
				e.issues.length || t.issues.push({
					code: `invalid_type`,
					expected: `nonoptional`,
					input: void 0,
					path: [n]
				});
				return;
			}
			e.value === void 0 ? (o || i === `defaulted` && !s) && (t.value[n] = void 0) : t.value[n] = e.value;
		}
	}
	var ni = [];
	function ri(e) {
		let t = Object.keys(e.shape), n = Object.getOwnPropertySymbols(e.shape), r = n.length ? n : ni, i = r.length ? [...t, ...r] : t;
		for (let t of i) if (!e.shape?.[t]?._zod?.traits?.has(`$ZodType`)) throw Error(`Invalid element at key "${String(t)}": expected a Zod schema`);
		let a = Ie(e.shape);
		return {
			...e,
			allKeys: i,
			symbolKeys: r,
			keySet: new Set(t),
			numKeys: t.length,
			optionalKeys: new Set(a)
		};
	}
	function ii(e, t, n, r, i, a, o) {
		let s = [], c = i.keySet, l = i.catchall._zod, u = l.def.type, d = l.optin, f = l.optout, p = 0;
		for (let i in t) {
			if (o && n.issues.length !== p) {
				if (j(n, p)) break;
				p = n.issues.length;
			}
			if (c.has(i)) continue;
			if (i === `__proto__`) {
				u === `never` && s.push(i);
				continue;
			}
			if (u === `never`) {
				s.push(i);
				continue;
			}
			let a = l.run({
				value: t[i],
				issues: []
			}, r);
			a instanceof Promise ? e.push(a.then((e) => ti(e, n, i, t, d, f))) : ti(a, n, i, t, d, f);
		}
		return s.length && n.issues.push({
			code: `unrecognized_keys`,
			keys: s,
			input: t,
			inst: a,
			continue: !0
		}), e.length ? Promise.all(e).then(() => n) : n;
	}
	var ai = F(`$ZodObject`, (e, t) => {
		B.init(e, t);
		let n = Object.getOwnPropertyDescriptor(t, `shape`), r = n?.get ? n.get.raw : t.shape ?? {};
		if (r) {
			let e = () => {
				let n = { ...r };
				return Object.defineProperty(t, "shape", { value: n }), e.raw = n, n;
			};
			e.raw = r, Object.defineProperty(t, "shape", { get: e });
		}
		let i = le(() => ri(t));
		P(e, `propValues`, (e) => {
			let t = e.def.shape, n = {};
			for (let e in t) {
				let r = t[e]._zod;
				if (r.values) {
					Object.prototype.hasOwnProperty.call(n, e) || w(n, e, /* @__PURE__ */ new Set());
					for (let t of r.values) n[e].add(t);
					r.optin !== void 0 && n[e].add(void 0);
				}
			}
			return n;
		});
		let a = Ee, o = t.catchall, s, c = L.memoizer;
		c?.attach(e), e._zod.parse = (t, n) => {
			s ??= i.value;
			let r = t.value;
			if (!a(r)) return t.issues.push({
				expected: `object`,
				code: `invalid_type`,
				input: r,
				inst: e
			}), t;
			t.value = c ? c.alloc(e, t, {}, n) : {};
			let l = [], u = s.shape, d = n?.abortEarly, f = t.issues.length;
			for (let e of s.allKeys) {
				if (d && t.issues.length !== f) {
					if (j(t, f)) break;
					f = t.issues.length;
				}
				if (e === `__proto__`) continue;
				let i = u[e], a = i._zod.optin, o = i._zod.optout, s = i._zod.run({
					value: r[e],
					issues: []
				}, n);
				s instanceof Promise ? l.push(s.then((n) => ti(n, t, e, r, a, o))) : ti(s, t, e, r, a, o);
			}
			return o ? ii(l, r, t, n, i.value, e, d === !0) : l.length ? Promise.all(l).then(() => t) : t;
		};
	}), oi = F(`$ZodObjectJIT`, (e, t) => {
		ai.init(e, t);
		let n = e._zod.parse, r = le(() => ri(t)), i = L.memoizer, a = (t) => {
			let n = r.value, a = n.symbolKeys, o = new er([`payload`, `ctx`], {
				shape: t,
				inst: e,
				memo: i,
				syms: a
			}), s = (e) => `shape[${e}]._zod.run({ value: input[${e}], issues: [] }, ctx)`, c = (e, t) => `
          let ${e}_ab = false;
          for (let i = 0; i < ${e}.issues.length; i++) {
            const iss = ${e}.issues[i];
            iss.path = iss.path ? [${t}, ...iss.path] : [${t}];
            payload.issues.push(iss);
            if (iss.continue !== true) ${e}_ab = true;
          }
          if (${e}_ab && ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }`;
			o.write(`const input = payload.value;`);
			let l = Object.create(null), u = 0;
			for (let e of n.allKeys) l[e] = `key_${u++}`;
			o.write(i ? `const newResult = memo.alloc(inst, payload, {}, ctx);` : `const newResult = {};`);
			for (let e of n.allKeys) {
				if (e === `__proto__`) continue;
				let n = l[e], r = typeof e == `symbol` ? `syms[${a.indexOf(e)}]` : Ce(e), i = `${r} in input`, u = t[e], d = u?._zod?.optin, f = d !== void 0, p = u?._zod?.optout === `optional`;
				if (o.write(`const ${n} = ${s(r)};`), f && p) {
					let e = d === `optional` ? `${n}_present` : `${n}.value !== undefined || ${n}_present`;
					o.write(`
        const ${n}_present = ${i};
        if (!${n}.issues.length || ${n}_present) {
          if (${n}.issues.length) {${c(n, r)}
          }

          if (${e}) {
            newResult[${r}] = ${n}.value;
          }
        }

      `);
				} else f ? (o.write(`
        if (${n}.issues.length) {${c(n, r)}
        }
      `), d === `defaulted` ? o.write(`newResult[${r}] = ${n}.value;`) : o.write(`
        if (${n}.value !== undefined || ${i}) {
          newResult[${r}] = ${n}.value;
        }
      `)) : o.write(`
        const ${n}_present = ${i};
        if (${n}.issues.length) {${c(n, r)}
        }
        if (!${n}_present && !${n}.issues.length) {
          payload.issues.push({
            code: "invalid_type",
            expected: "nonoptional",
            input: undefined,
            path: [${r}]
          });
          if (ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }
        }

        if (${n}_present) {
          newResult[${r}] = ${n}.value;
        }

      `);
			}
			return o.write(`payload.value = newResult;`), o.write(`return payload;`), o.compile();
		}, o, s = Ee, c = !L.jitless, l = c && De.value, u = t.catchall, d;
		e._zod.parse = (i, f) => {
			d ??= r.value;
			let p = i.value;
			return s(p) ? c && l && f?.async === !1 && f.jitless !== !0 ? (o ||= a(t.shape), i = o(i, f), u ? ii([], p, i, f, d, e, f?.abortEarly === !0) : i) : n(i, f) : (i.issues.push({
				expected: `object`,
				code: `invalid_type`,
				input: p,
				inst: e
			}), i);
		};
	});
	function si(e, t, n, r) {
		for (let n of e) if (n.issues.length === 0) return t.value = n.value, t;
		let i = e.filter((e) => !j(e));
		return i.length === 1 ? (t.value = i[0].value, i[0]) : (t.issues.push({
			code: `invalid_union`,
			input: t.value,
			inst: n,
			errors: e.map((e) => e.issues.map((e) => M(e, r, R())))
		}), t);
	}
	var ci = F(`$ZodUnion`, (e, t) => {
		B.init(e, t), P(e, `optin`, (e) => e.def.options.some((e) => e._zod.optin === `defaulted`) ? `defaulted` : e.def.options.some((e) => e._zod.optin !== void 0) ? `optional` : void 0), P(e, `optout`, (e) => e.def.options.some((e) => e._zod.optout === `optional`) ? `optional` : void 0), P(e, `values`, (e) => {
			if (e.def.options.every((e) => e._zod.values)) return new Set(e.def.options.flatMap((e) => Array.from(e._zod.values)));
		}), P(e, `pattern`, (e) => {
			if (e.def.options.every((e) => e._zod.pattern)) {
				let t = e.def.options.map((e) => e._zod.pattern);
				return RegExp(`^(${t.map((e) => C(e.source)).join(`|`)})$`);
			}
		});
		let n = t.options.length === 1 ? t.options[0]._zod.run : null;
		e._zod.parse = (r, i) => {
			if (n) return n(r, i);
			let a = !1, o = [];
			for (let e of t.options) {
				let t = e._zod.run({
					value: r.value,
					issues: []
				}, i);
				if (t instanceof Promise) o.push(t), a = !0;
				else {
					if (t.issues.length === 0) return t;
					o.push(t);
				}
			}
			return a ? Promise.all(o).then((t) => si(t, r, e, i)) : si(o, r, e, i);
		};
	}), li = F(`$ZodIntersection`, (e, t) => {
		B.init(e, t), e._zod.parse = (e, n) => {
			let r = e.value, i = t.left._zod.run({
				value: r,
				issues: []
			}, n), a = t.right._zod.run({
				value: r,
				issues: []
			}, n);
			return i instanceof Promise || a instanceof Promise ? Promise.all([i, a]).then(([t, n]) => di(e, t, n)) : di(e, i, a);
		};
	});
	function ui(e, t) {
		if (e === t || e instanceof Date && t instanceof Date && +e == +t) return {
			valid: !0,
			data: e
		};
		if (Oe(e) && Oe(t)) {
			let n = Object.keys(t), r = Object.keys(e).filter((e) => n.indexOf(e) !== -1), i = {
				...e,
				...t
			};
			Object.prototype.hasOwnProperty.call(i, `__proto__`) && delete i.__proto__;
			for (let n of r) {
				if (n === `__proto__`) continue;
				let r = ui(e[n], t[n]);
				if (!r.valid) return {
					valid: !1,
					mergeErrorPath: [n, ...r.mergeErrorPath]
				};
				i[n] = r.data;
			}
			return {
				valid: !0,
				data: i
			};
		}
		if (Array.isArray(e) && Array.isArray(t)) {
			if (e.length !== t.length) return {
				valid: !1,
				mergeErrorPath: []
			};
			let n = [];
			for (let r = 0; r < e.length; r++) {
				let i = e[r], a = t[r], o = ui(i, a);
				if (!o.valid) return {
					valid: !1,
					mergeErrorPath: [r, ...o.mergeErrorPath]
				};
				n.push(o.data);
			}
			return {
				valid: !0,
				data: n
			};
		}
		return {
			valid: !1,
			mergeErrorPath: []
		};
	}
	function di(e, t, n) {
		let r = /* @__PURE__ */ new Map(), i, a = /* @__PURE__ */ new Map(), o = (e, t) => {
			let n;
			if (e.code === `unrecognized_keys` && !e.path?.length) i ??= e, n = e.keys;
			else if (e.code === `invalid_key` && e.origin === `record` && e.path?.length === 1) {
				let t = String(e.path[0]);
				a.has(t) || a.set(t, e), n = [t];
			} else return !1;
			for (let e of n) r.has(e) || r.set(e, {}), r.get(e)[t] = !0;
			return !0;
		};
		for (let n of t.issues) o(n, `l`) || e.issues.push(n);
		for (let t of n.issues) o(t, `r`) || e.issues.push(t);
		let s = [...r].filter(([, e]) => e.l && e.r).map(([e]) => e);
		if (s.length) {
			let t = i ? s.filter((e) => i.keys.includes(e)) : [];
			t.length && e.issues.push({
				...i,
				keys: t
			});
			for (let n of s) !t.includes(n) && a.has(n) && e.issues.push(a.get(n));
		}
		let c = ui(t.value, n.value);
		if (!c.valid) {
			if (j(e)) return e;
			throw Error(`Unmergable intersection. Error path: ${JSON.stringify(c.mergeErrorPath)}`);
		}
		return e.value = c.data, e;
	}
	var fi = F(`$ZodEnum`, (e, t) => {
		B.init(e, t);
		let n = ae(t.entries), r = new Set(n);
		e._zod.values = r, P(e, `pattern`, (e) => {
			let t = ae(e.def.entries).filter((e) => Me.has(typeof e));
			return RegExp(t.length ? `^(${t.map((e) => O(e.toString())).join(`|`)})$` : `^[^\\s\\S]$`);
		}), e._zod.parse = (t, i) => {
			let a = t.value;
			return r.has(a) || t.issues.push({
				code: `invalid_value`,
				values: n,
				input: a,
				inst: e
			}), t;
		};
	}), pi = F(`$ZodLiteral`, (e, t) => {
		B.init(e, t);
		let n = new Set(t.values);
		e._zod.values = n, P(e, `pattern`, (e) => {
			let t = e.def.values;
			return RegExp(t.length ? `^(${t.map((e) => typeof e == `string` ? O(e) : e ? O(e.toString()) : String(e)).join(`|`)})$` : `^[^\\s\\S]$`);
		}), e._zod.parse = (r, i) => {
			let a = r.value;
			return n.has(a) || r.issues.push({
				code: `invalid_value`,
				values: t.values,
				input: a,
				inst: e
			}), r;
		};
	}), mi = F(`$ZodTransform`, (e, t) => {
		B.init(e, t), e._zod.optin = `optional`, L.memoizer?.guard(e), e._zod.parse = (n, r) => {
			if (r.direction === `backward`) throw new Ot(e.constructor.name);
			let i = t.transform(n.value, n);
			if (r.async) return (i instanceof Promise ? i : Promise.resolve(i)).then((e) => (n.value = e, n));
			if (i instanceof Promise) throw new I();
			return n.value = i, n;
		};
	});
	function hi(e, t) {
		return e.value = t.issues.length ? void 0 : t.value, e;
	}
	var gi = F(`$ZodOptional`, (e, t) => {
		B.init(e, t), P(e, `optin`, (e) => e.def.innerType._zod.optin === `defaulted` ? `defaulted` : `optional`), e._zod.optout = `optional`, P(e, `values`, (e) => {
			let t = e.def.innerType._zod.values;
			return t ? /* @__PURE__ */ new Set([...t, void 0]) : void 0;
		}), P(e, `pattern`, (e) => {
			let t = e.def.innerType._zod.pattern;
			return t ? RegExp(`^(${C(t.source)})?$`) : void 0;
		}), e._zod.parse = (e, n) => {
			if (e.value === void 0) {
				if (t.innerType._zod.optin !== `defaulted`) return e;
				let r = t.innerType._zod.run({
					value: e.value,
					issues: []
				}, n);
				return r instanceof Promise ? r.then((t) => hi(e, t)) : hi(e, r);
			}
			return t.innerType._zod.run(e, n);
		};
	}), _i = F(`$ZodExactOptional`, (e, t) => {
		gi.init(e, t), P(e, `values`, (e) => e.def.innerType._zod.values), P(e, `pattern`, (e) => e.def.innerType._zod.pattern), e._zod.parse = (e, n) => t.innerType._zod.run(e, n);
	}), vi = F(`$ZodNullable`, (e, t) => {
		B.init(e, t), P(e, `optin`, (e) => e.def.innerType._zod.optin), P(e, `optout`, (e) => e.def.innerType._zod.optout), P(e, `pattern`, (e) => {
			let t = e.def.innerType._zod.pattern;
			return t ? RegExp(`^(${C(t.source)}|null)$`) : void 0;
		}), P(e, `values`, (e) => e.def.innerType._zod.values ? /* @__PURE__ */ new Set([...e.def.innerType._zod.values, null]) : void 0), e._zod.parse = (e, n) => e.value === null ? e : t.innerType._zod.run(e, n);
	}), yi = F(`$ZodDefault`, (e, t) => {
		B.init(e, t), e._zod.optin = `defaulted`, P(e, `values`, (e) => e.def.innerType._zod.values), e._zod.parse = (e, n) => {
			if (n.direction === `backward`) return t.innerType._zod.run(e, n);
			if (e.value === void 0) return e.value = t.defaultValue, e;
			let r = t.innerType._zod.run(e, n);
			return r instanceof Promise ? r.then((e) => bi(e, t)) : bi(r, t);
		};
	});
	function bi(e, t) {
		return e.value === void 0 && (e.value = t.defaultValue), e;
	}
	var xi = F(`$ZodPrefault`, (e, t) => {
		B.init(e, t), e._zod.optin = `defaulted`, P(e, `values`, (e) => e.def.innerType._zod.values), e._zod.parse = (e, n) => (n.direction === `backward` || e.value === void 0 && (e.value = t.defaultValue), t.innerType._zod.run(e, n));
	}), Si = F(`$ZodNonOptional`, (e, t) => {
		B.init(e, t), P(e, `values`, (e) => {
			let t = e.def.innerType._zod.values;
			return t ? new Set([...t].filter((e) => e !== void 0)) : void 0;
		}), e._zod.parse = (n, r) => {
			let i = t.innerType._zod.run(n, r);
			return i instanceof Promise ? i.then((t) => Ci(t, e)) : Ci(i, e);
		};
	});
	function Ci(e, t) {
		return !e.issues.length && e.value === void 0 && e.issues.push({
			code: `invalid_type`,
			expected: `nonoptional`,
			input: e.value,
			inst: t
		}), e;
	}
	function wi(e, t, n, r) {
		return t.issues.length ? (e.value = n.catchValue({
			...t,
			value: e.value,
			error: { issues: t.issues.map((e) => M(e, r, R())) },
			input: e.value
		}), e) : (e.value = t.value, t.memo && (e.memo = !0), e);
	}
	var Ti = F(`$ZodCatch`, (e, t) => {
		B.init(e, t), P(e, `optin`, (e) => e.def.innerType._zod.optin === `defaulted` ? `defaulted` : `optional`), P(e, `optout`, (e) => e.def.innerType._zod.optout), P(e, `values`, (e) => e.def.innerType._zod.values), e._zod.parse = (e, n) => {
			if (n.direction === `backward`) return t.innerType._zod.run(e, n);
			let r = t.innerType._zod.run({
				value: e.value,
				issues: []
			}, n);
			return r instanceof Promise ? r.then((r) => wi(e, r, t, n)) : wi(e, r, t, n);
		};
	}), Ei = F(`$ZodPipe`, (e, t) => {
		B.init(e, t), P(e, `values`, (e) => e.def.in._zod.values), P(e, `optin`, (e) => e.def.in._zod.optin), P(e, `optout`, (e) => e.def.out._zod.optout), P(e, `propValues`, (e) => e.def.in._zod.propValues), e._zod.parse = (e, n) => {
			if (n.direction === `backward`) {
				let r = t.out._zod.run(e, n);
				return r instanceof Promise ? r.then((e) => Di(e, t.in, n)) : Di(r, t.in, n);
			}
			let r = t.in._zod.run(e, n);
			return r instanceof Promise ? r.then((e) => Di(e, t.out, n)) : Di(r, t.out, n);
		};
	});
	function Di(e, t, n) {
		return e.issues.some((e) => e.code !== `unrecognized_keys`) ? (e.aborted = !0, e) : t._zod.run({
			value: e.value,
			issues: e.issues
		}, n);
	}
	var Oi = F(`$ZodReadonly`, (e, t) => {
		B.init(e, t), P(e, `propValues`, (e) => e.def.innerType._zod.propValues), P(e, `values`, (e) => e.def.innerType._zod.values), P(e, `optin`, (e) => e.def.innerType?._zod?.optin), P(e, `optout`, (e) => e.def.innerType?._zod?.optout), e._zod.parse = (e, n) => {
			if (n.direction === `backward`) return t.innerType._zod.run(e, n);
			let r = t.innerType._zod.run(e, n);
			return r instanceof Promise ? r.then(ki) : ki(r);
		};
	});
	function ki(e) {
		return e.memo || (e.value = Object.freeze(e.value)), e;
	}
	var Ai = F(`$ZodCustom`, (e, t) => {
		z.init(e, t), B.init(e, t), e._zod.parse = (e, t) => e, e._zod.check = (n) => {
			let r = n.value, i = t.fn(r);
			if (i instanceof Promise) return i.then((t) => ji(t, n, r, e));
			ji(i, n, r, e);
		};
	});
	function ji(e, t, n, r) {
		if (!e) {
			let e = {
				code: `custom`,
				input: n,
				inst: r,
				path: [...r._zod.def.path ?? []],
				continue: !r._zod.def.abort
			};
			r._zod.def.params && (e.params = r._zod.def.params), t.issues.push(it(e));
		}
	}
	var Mi = class extends Error {
		constructor() {
			super(`Cannot parse a reference cycle that closes through a transform`), this.name = `ZodCyclicError`;
		}
	}, Ni = `~memo`, Pi = [];
	function Fi(e) {
		return typeof e == `object` && !!e;
	}
	function Ii(e) {
		return e.map((e) => e.path ? {
			...e,
			path: e.path.slice()
		} : { ...e });
	}
	var Li = /* @__PURE__ */ new WeakMap(), Ri = 0, zi = 1, Bi = 2;
	function Vi(e, t, n) {
		let r = Li.get(e);
		if (r !== void 0) return r ? Bi : Ri;
		if (t.has(e)) return Bi;
		t.add(e);
		let i = Ri, a = (e) => {
			if (i !== Bi && e?._zod) {
				let r = Vi(e, t, n);
				r > i && (i = r);
			}
		}, o = (e, r) => {
			let i = Ri;
			for (let a of Reflect.ownKeys(e)) {
				let o = Object.getOwnPropertyDescriptor(e, a);
				if (r && !o.enumerable) continue;
				let s = o.get ? zi : o.value?._zod ? Vi(o.value, t, n) : Ri;
				s > i && (i = s);
			}
			return i;
		}, s = (e) => {
			e > i && (i = e);
		}, c = e._zod.def;
		switch (c.type) {
			case `object`: {
				let e = he(c);
				s(e ? o(e, !0) : zi), a(c.catchall);
				break;
			}
			case `array`:
				a(c.element);
				break;
			case `tuple`:
				for (let e of c.items) a(e);
				a(c.rest);
				break;
			case `record`:
			case `map`:
				a(c.keyType), a(c.valueType);
				break;
			case `set`:
				a(c.valueType);
				break;
			case `union`:
				for (let e of c.options) a(e);
				break;
			case `intersection`:
				a(c.left), a(c.right);
				break;
			case `optional`:
			case `nullable`:
			case `default`:
			case `prefault`:
			case `catch`:
			case `readonly`:
			case `nonoptional`:
			case `promise`:
			case `success`:
				a(c.innerType);
				break;
			case `pipe`:
				a(c.in), a(c.out);
				break;
			case `function`:
				a(c.input), a(c.output);
				break;
			case `lazy`: {
				let r = c._cachedInner ?? (n ? e._zod.innerType : void 0);
				s(r ? Vi(r, t, !1) : zi);
				break;
			}
			case `template_literal`:
			case `string`:
			case `number`:
			case `int`:
			case `boolean`:
			case `bigint`:
			case `symbol`:
			case `undefined`:
			case `null`:
			case `void`:
			case `never`:
			case `any`:
			case `unknown`:
			case `date`:
			case `nan`:
			case `enum`:
			case `literal`:
			case `file`:
			case `transform`:
			case `custom`: break;
			default: for (let e in c) {
				let t = Object.getOwnPropertyDescriptor(c, e);
				if (!t || t.get) continue;
				let n = t.value;
				if (n && typeof n == `object`) {
					if (n._zod) a(n);
					else if (Array.isArray(n)) for (let e of n) a(e);
				}
			}
		}
		return t.delete(e), Hi(e, i);
	}
	function Hi(e, t) {
		return t !== zi && Li.set(e, t === Bi), t;
	}
	function Ui(e, t) {
		let n = e.buckets.get(t);
		return n || (n = /* @__PURE__ */ new WeakMap(), e.buckets.set(t, n)), n;
	}
	var Wi, Gi = [], Ki = {
		alloc(e, t, n) {
			let r = Wi;
			if (!r) return n;
			Wi = void 0;
			let i = {
				value: n,
				issues: null
			};
			return r.set(t.value, i), Gi.push(i), n;
		},
		guard(e) {
			var t;
			(t = e._zod).deferred ?? (t.deferred = []), e._zod.deferred.push(() => {
				let t = e._zod.parse, n = (e, n) => {
					if (n.direction !== `backward` && Ji(n, e.value)) throw new Mi();
					return t(e, n);
				};
				e._zod.parse = n, e._zod.run === t && (e._zod.run = n);
			});
		},
		attach(e) {
			var t;
			let n, r = !1, i, a;
			(t = e._zod).deferred ?? (t.deferred = []), e._zod.deferred.push(() => {
				let t = e._zod.parse, o = (s, c) => {
					if (n === void 0) {
						let i = Vi(e, /* @__PURE__ */ new Set(), !1);
						if (i === Ri) return e._zod.parse = t, e._zod.run === o && (e._zod.run = t), t(s, c);
						i === Bi || r ? n = !0 : r = !0;
					}
					let l = s.value;
					if (!Fi(l)) return t(s, c);
					let u = c[Ni];
					u || (u = {
						buckets: /* @__PURE__ */ new WeakMap(),
						backEdges: void 0
					}, c[Ni] = u);
					let d;
					i === c ? d = a : (d = Ui(u, e), i = c, a = d);
					let f = d.get(l);
					if (f) return s.value = f.value, f.issues ? f.issues.length && s.issues.push(...Ii(f.issues)) : (s.memo = !0, u.backEdges ?? (u.backEdges = /* @__PURE__ */ new WeakSet()), u.backEdges.add(f.value)), s;
					Wi = d;
					let p = Gi.length, m = t(s, c);
					Wi = void 0;
					let h = Gi.length > p ? Gi.pop() : void 0;
					return m instanceof Promise ? m.then((e) => (h && (h.issues = e.issues.length ? Ii(e.issues) : Pi), e)) : (h && (h.issues = m.issues.length ? Ii(m.issues) : Pi), m);
				};
				e._zod.parse = o, e._zod.run === t && (e._zod.run = o);
			});
		}
	};
	function qi() {
		return Ki;
	}
	function Ji(e, t) {
		let n = e[Ni]?.backEdges;
		return n !== void 0 && Fi(t) && n.has(t);
	}
	var Yi = () => {
		let e = {
			string: {
				unit: `characters`,
				verb: `to have`
			},
			file: {
				unit: `bytes`,
				verb: `to have`
			},
			array: {
				unit: `items`,
				verb: `to have`
			},
			set: {
				unit: `items`,
				verb: `to have`
			},
			map: {
				unit: `entries`,
				verb: `to have`
			}
		};
		function t(t) {
			return e[t] ?? null;
		}
		let n = {
			regex: `input`,
			email: `email address`,
			url: `URL`,
			emoji: `emoji`,
			uuid: `UUID`,
			uuidv4: `UUIDv4`,
			uuidv6: `UUIDv6`,
			nanoid: `nanoid`,
			guid: `GUID`,
			cuid: `cuid`,
			cuid2: `cuid2`,
			ulid: `ULID`,
			xid: `XID`,
			ksuid: `KSUID`,
			datetime: `ISO datetime`,
			date: `ISO date`,
			time: `ISO time`,
			duration: `ISO duration`,
			ipv4: `IPv4 address`,
			ipv6: `IPv6 address`,
			mac: `MAC address`,
			cidrv4: `IPv4 range`,
			cidrv6: `IPv6 range`,
			base64: `base64-encoded string`,
			base64url: `base64url-encoded string`,
			json_string: `JSON string`,
			e164: `E.164 number`,
			currency_code: `currency code`,
			credit_card: `credit card number`,
			iban: `IBAN`,
			jwt: `JWT`,
			template_literal: `input`
		}, r = { nan: `NaN` };
		function i(e, t) {
			return e === `number` && typeof t == `number` && !Number.isFinite(t) ? String(t) : r[e] ?? e;
		}
		return (e) => {
			switch (e.code) {
				case `invalid_type`: return `Invalid input: expected ${i(e.expected)}, received ${i(rt(e.input), e.input)}`;
				case `invalid_value`: return e.values.length === 1 ? `Invalid input: expected ${Fe(e.values[0])}` : `Invalid option: expected one of ${oe(e.values, `|`)}`;
				case `too_big`: {
					let n = e.exact ? `exactly ` : e.inclusive ? `<=` : `<`, r = t(e.origin);
					return r ? `Too big: expected ${e.origin ?? `value`} to have ${n}${e.maximum.toString()} ${r.unit ?? `elements`}` : `Too big: expected ${e.origin ?? `value`} to be ${n}${e.maximum.toString()}`;
				}
				case `too_small`: {
					let n = e.exact ? `exactly ` : e.inclusive ? `>=` : `>`, r = t(e.origin);
					return r ? `Too small: expected ${e.origin} to have ${n}${e.minimum.toString()} ${r.unit}` : `Too small: expected ${e.origin} to be ${n}${e.minimum.toString()}`;
				}
				case `invalid_format`: {
					let t = e;
					return t.format === `starts_with` ? `Invalid string: must start with "${t.prefix}"` : t.format === `ends_with` ? `Invalid string: must end with "${t.suffix}"` : t.format === `includes` ? `Invalid string: must include "${t.includes}"` : t.format === `regex` ? `Invalid string: must match pattern ${t.pattern}` : `Invalid ${n[t.format] ?? e.format}`;
				}
				case `not_multiple_of`: return `Invalid number: must be a multiple of ${e.divisor}`;
				case `unrecognized_keys`: return `Unrecognized key${e.keys.length > 1 ? `s` : ``}: ${oe(e.keys, `, `)}`;
				case `invalid_key`: return `Invalid key in ${e.origin}`;
				case `invalid_union`: return e.options && Array.isArray(e.options) && e.options.length > 0 ? `Invalid discriminator value. Expected ${e.options.map((e) => `'${e}'`).join(` | `)}` : e.inclusive === !1 ? `Invalid input: more than one option matched` : `Invalid input`;
				case `invalid_element`: return `Invalid value in ${e.origin}`;
				default: return `Invalid input`;
			}
		};
	};
	function Xi() {
		return { localeError: Yi() };
	}
	var Zi, Qi = class {
		constructor() {
			this._map = /* @__PURE__ */ new WeakMap(), this._idmap = /* @__PURE__ */ new Map();
		}
		add(e, ...t) {
			let n = t[0];
			return this._map.set(e, n), n && typeof n == `object` && `id` in n && this._idmap.set(n.id, e), this;
		}
		clear() {
			return this._map = /* @__PURE__ */ new WeakMap(), this._idmap = /* @__PURE__ */ new Map(), this;
		}
		remove(e) {
			let t = this._map.get(e);
			return t && typeof t == `object` && `id` in t && this._idmap.delete(t.id), this._map.delete(e), this;
		}
		get(e) {
			let t = e._zod.parent;
			if (t) {
				let n = { ...this.get(t) ?? {} };
				delete n.id;
				let r = {
					...n,
					...this._map.get(e)
				};
				return Object.keys(r).length ? r : void 0;
			}
			return this._map.get(e);
		}
		has(e) {
			return this._map.has(e);
		}
	};
	function $i() {
		return new Qi();
	}
	(Zi = globalThis).__zod_globalRegistry ?? (Zi.__zod_globalRegistry = $i());
	var ea = globalThis.__zod_globalRegistry;
	function ta(e) {
		return e.checks &&= [...e.checks], e;
	}
	function na(e, t) {
		return new e(ta({
			type: `string`,
			...A(t)
		}));
	}
	function ra(e, t) {
		return new e({
			type: `string`,
			format: `email`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function ia(e, t) {
		return new e({
			type: `string`,
			format: `guid`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function aa(e, t) {
		return new e({
			type: `string`,
			format: `uuid`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function oa(e, t) {
		return new e({
			type: `string`,
			format: `uuid`,
			check: `string_format`,
			abort: !1,
			version: `v4`,
			...A(t)
		});
	}
	function sa(e, t) {
		return new e({
			type: `string`,
			format: `uuid`,
			check: `string_format`,
			abort: !1,
			version: `v6`,
			...A(t)
		});
	}
	function ca(e, t) {
		return new e({
			type: `string`,
			format: `uuid`,
			check: `string_format`,
			abort: !1,
			version: `v7`,
			...A(t)
		});
	}
	function la(e, t) {
		return new e({
			type: `string`,
			format: `url`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function ua(e, t) {
		return new e({
			type: `string`,
			format: `emoji`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function da(e, t) {
		return new e({
			type: `string`,
			format: `nanoid`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function fa(e, t) {
		return new e({
			type: `string`,
			format: `cuid`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function pa(e, t) {
		return new e({
			type: `string`,
			format: `cuid2`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function ma(e, t) {
		return new e({
			type: `string`,
			format: `ulid`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function ha(e, t) {
		return new e({
			type: `string`,
			format: `xid`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function ga(e, t) {
		return new e({
			type: `string`,
			format: `ksuid`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function _a(e, t) {
		return new e({
			type: `string`,
			format: `ipv4`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function va(e, t) {
		return new e({
			type: `string`,
			format: `ipv6`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function ya(e, t) {
		return new e({
			type: `string`,
			format: `cidrv4`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function ba(e, t) {
		return new e({
			type: `string`,
			format: `cidrv6`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function xa(e, t) {
		return new e({
			type: `string`,
			format: `base64`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function Sa(e, t) {
		return new e({
			type: `string`,
			format: `base64url`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function Ca(e, t) {
		return new e({
			type: `string`,
			format: `e164`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function wa(e, t) {
		return new e({
			type: `string`,
			format: `jwt`,
			check: `string_format`,
			abort: !1,
			...A(t)
		});
	}
	function Ta(e, t) {
		return new e({
			type: `string`,
			format: `datetime`,
			check: `string_format`,
			offset: !1,
			local: !1,
			precision: null,
			...A(t)
		});
	}
	function Ea(e, t) {
		return new e({
			type: `string`,
			format: `date`,
			check: `string_format`,
			...A(t)
		});
	}
	function Da(e, t) {
		return new e({
			type: `string`,
			format: `time`,
			check: `string_format`,
			precision: null,
			...A(t)
		});
	}
	function Oa(e, t) {
		return new e({
			type: `string`,
			format: `duration`,
			check: `string_format`,
			...A(t)
		});
	}
	function ka(e, t) {
		return new e(ta({
			type: `number`,
			checks: [],
			...A(t)
		}));
	}
	function Aa(e, t) {
		return new e({
			type: `number`,
			check: `number_format`,
			abort: !1,
			format: `safeint`,
			...A(t)
		});
	}
	function ja(e, t) {
		return new e({
			type: `boolean`,
			...A(t)
		});
	}
	function Ma(e) {
		return new e({ type: `unknown` });
	}
	function Na(e, t) {
		return new e({
			type: `never`,
			...A(t)
		});
	}
	function Pa(e, t) {
		return new zn({
			check: `less_than`,
			...A(t),
			value: e,
			inclusive: !1
		});
	}
	function Fa(e, t) {
		return new zn({
			check: `less_than`,
			...A(t),
			value: e,
			inclusive: !0
		});
	}
	function Ia(e, t) {
		return new Bn({
			check: `greater_than`,
			...A(t),
			value: e,
			inclusive: !1
		});
	}
	function La(e, t) {
		return new Bn({
			check: `greater_than`,
			...A(t),
			value: e,
			inclusive: !0
		});
	}
	function Ra(e, t) {
		return new Vn({
			check: `multiple_of`,
			...A(t),
			value: e
		});
	}
	function za(e, t) {
		return new Un({
			check: `max_length`,
			...A(t),
			maximum: e
		});
	}
	function Ba(e, t) {
		return new Wn({
			check: `min_length`,
			...A(t),
			minimum: e
		});
	}
	function Va(e, t) {
		return new Gn({
			check: `length_equals`,
			...A(t),
			length: e
		});
	}
	function Ha(e, t) {
		return new qn({
			check: `string_format`,
			format: `regex`,
			...A(t),
			pattern: e
		});
	}
	function Ua(e) {
		return new Jn({
			check: `string_format`,
			format: `lowercase`,
			...A(e)
		});
	}
	function Wa(e) {
		return new Yn({
			check: `string_format`,
			format: `uppercase`,
			...A(e)
		});
	}
	function Ga(e, t) {
		return new Xn({
			check: `string_format`,
			format: `includes`,
			...A(t),
			includes: e
		});
	}
	function Ka(e, t) {
		return new Zn({
			check: `string_format`,
			format: `starts_with`,
			...A(t),
			prefix: e
		});
	}
	function qa(e, t) {
		return new Qn({
			check: `string_format`,
			format: `ends_with`,
			...A(t),
			suffix: e
		});
	}
	function Ja(e) {
		return new $n({
			check: `overwrite`,
			tx: e
		});
	}
	function Ya(e) {
		return Ja((t) => t.normalize(e));
	}
	function Xa() {
		return Ja((e) => e.trim());
	}
	function Za() {
		return Ja((e) => e.toLowerCase());
	}
	function Qa() {
		return Ja((e) => e.toUpperCase());
	}
	function $a() {
		return Ja((e) => we(e));
	}
	function eo(e, t, n) {
		return new e({
			type: `array`,
			element: t,
			...A(n)
		});
	}
	function to(e, t, n) {
		return new e({
			type: `custom`,
			check: `custom`,
			fn: t,
			...A(n)
		});
	}
	function no(e, t) {
		let n = ro((t) => (t.addIssue = (e) => {
			if (typeof e == `string`) t.issues.push(it(e, t.value, n._zod.def));
			else {
				let r = e;
				r.fatal && (r.continue = !1), r.code ??= `custom`, `input` in r || (r.input = t.value), r.inst ??= n, r.continue ??= !n._zod.def.abort, t.issues.push(it(r));
			}
		}, e(t.value, t)), t);
		return n;
	}
	function ro(e, t) {
		let n = new z({
			check: `custom`,
			...A(t)
		});
		return n._zod.check = e, n;
	}
	function io(e, ...t) {
		for (let n of t) for (let t of Reflect.ownKeys(n)) Object.prototype.propertyIsEnumerable.call(n, t) && w(e, t, n[t]);
		return e;
	}
	function ao(e) {
		let t = e?.target ?? `draft-2020-12`;
		return t === `draft-4` && (t = `draft-04`), t === `draft-7` && (t = `draft-07`), {
			processors: e.processors ?? {},
			metadataRegistry: e?.metadata ?? ea,
			target: t,
			unrepresentable: e?.unrepresentable ?? `throw`,
			override: e?.override ?? (() => {}),
			io: e?.io ?? `output`,
			counter: 0,
			seen: /* @__PURE__ */ new Map(),
			sharedDefsExtractedFor: void 0,
			sharedEmitDoneFor: void 0,
			cycles: e?.cycles ?? `ref`,
			reused: e?.reused ?? `inline`,
			intersections: [],
			deferred: [],
			external: e?.external ?? void 0
		};
	}
	function H(e, t, n, r, i) {
		let a = typeof t.unrepresentable == `function` ? t.unrepresentable({
			zodSchema: e,
			path: r.path,
			message: i
		}) : t.unrepresentable;
		if (a === `any`) return !1;
		if (a === void 0 || a === `throw`) throw Error(i);
		return Object.assign(n, a), !0;
	}
	function U(e, t, n = {
		path: [],
		schemaPath: []
	}) {
		var r;
		let i = e._zod.def, a = t.seen.get(e);
		if (a) return a.count++, n.schemaPath.includes(e) && (a.cycle = n.path), a.schema;
		let o = {
			schema: {},
			count: 1,
			cycle: void 0,
			path: n.path
		};
		t.seen.set(e, o), t.sharedDefsExtractedFor = void 0, t.sharedEmitDoneFor = void 0;
		let s = e._zod.toJSONSchema?.();
		if (s) o.schema = s;
		else {
			let r = {
				...n,
				schemaPath: [...n.schemaPath, e],
				path: n.path
			};
			if (e._zod.processJSONSchema) e._zod.processJSONSchema(t, o.schema, r);
			else {
				let n = o.schema, a = t.processors[i.type];
				if (!a) throw Error(`[toJSONSchema]: Non-representable type encountered: ${i.type}`);
				a(e, t, n, r);
			}
			let a = e._zod.parent;
			a && (o.ref ||= a, U(a, t, r), t.seen.get(a).isParent = !0);
		}
		let c = t.metadataRegistry.get(e);
		return c && io(o.schema, c), t.io === `input` && W(e) && (delete o.schema.examples, delete o.schema.default), t.io === `input` && `_prefault` in o.schema && ((r = o.schema).default ?? (r.default = o.schema._prefault)), delete o.schema._prefault, t.seen.get(e).schema;
	}
	function oo(e) {
		return e.replace(/~/g, `~0`).replace(/\//g, `~1`);
	}
	function so(e, t) {
		let n = e.seen.get(t);
		if (!n) throw Error(`Unprocessed schema. This is a bug in Zod.`);
		if (e.external && e.sharedDefsExtractedFor === e.external) return;
		let r = /* @__PURE__ */ new Map();
		for (let t of e.seen.entries()) {
			let n = e.metadataRegistry.get(t[0])?.id;
			if (n) {
				let e = r.get(n);
				if (e && e !== t[0]) throw Error(`Duplicate schema id "${n}" detected during JSON Schema conversion. Two different schemas cannot share the same id when converted together.`);
				r.set(n, t[0]);
			}
		}
		let i = (t) => {
			let r = e.target === `draft-2020-12` ? `$defs` : `definitions`;
			if (e.external) {
				let n = e.external.registry.get(t[0])?.id, i = e.external.uri ?? ((e) => e);
				if (n) return { ref: i(n) };
				let a = t[1].defId ?? t[1].schema.id ?? `schema${e.counter++}`;
				return t[1].defId = a, {
					defId: a,
					ref: `${i(`__shared`)}#/${r}/${oo(a)}`
				};
			}
			let i = `#/${r}/`;
			if (t[1] === n && !t[1].schema.id) return { ref: `#` };
			let a = t[1].schema.id ?? `__schema${e.counter++}`;
			return {
				defId: a,
				ref: i + oo(a)
			};
		}, a = (e) => {
			if (e[1].schema.$ref) return;
			let t = e[1], { ref: n, defId: r } = i(e);
			t.def = { ...t.schema }, r && (t.defId = r);
			let a = t.schema;
			for (let e in a) delete a[e];
			a.$ref = n;
		};
		if (e.cycles === `throw`) for (let t of e.seen.entries()) {
			let e = t[1];
			if (e.cycle) throw Error(`Cycle detected: #/${e.cycle?.join(`/`)}/<root>

Set the \`cycles\` parameter to \`"ref"\` to resolve cyclical schemas with defs.`);
		}
		for (let n of e.seen.entries()) {
			let r = n[1];
			if (t === n[0]) a(n);
			else {
				if (e.external) {
					let r = e.external.registry.get(n[0])?.id;
					if (t !== n[0] && r) {
						a(n);
						continue;
					}
				}
				(e.metadataRegistry.get(n[0])?.id || r.cycle || r.count > 1 && e.reused === `ref`) && a(n);
			}
		}
		e.external && (e.sharedDefsExtractedFor = e.external);
	}
	function co(e) {
		let t = e.anyOf;
		if (!Array.isArray(t) || t.length === 0 || e.type !== void 0) return;
		let n = [];
		for (let e of t) {
			if (!e || typeof e != `object`) return;
			co(e);
			let t = Object.keys(e);
			if (t.length !== 1 || t[0] !== `type`) return;
			let r = e.type;
			for (let e of Array.isArray(r) ? r : [r]) {
				if (typeof e != `string`) return;
				n.includes(e) || n.push(e);
			}
		}
		delete e.anyOf, e.type = n.length === 1 ? n[0] : n;
	}
	var lo = /* @__PURE__ */ new Set([
		`type`,
		`properties`,
		`required`,
		`additionalProperties`
	]), uo = [`oneOf`, `anyOf`];
	function fo(e) {
		let t = e.additionalProperties;
		return t === void 0 || t === !1 || typeof t != `object` || !t ? null : Object.keys(t).length ? t : null;
	}
	function po(e) {
		let t = [];
		for (let n of e) {
			if (typeof n != `object` || n.type !== `object`) return null;
			for (let e in n) if (!lo.has(e)) return null;
			t.push(n);
		}
		let n = {}, r = /* @__PURE__ */ new Set();
		for (let e of t) {
			for (let r in e.properties) {
				if (Object.prototype.hasOwnProperty.call(n, r)) continue;
				let e = [];
				for (let n of t) {
					let t = n.properties?.[r] ?? fo(n);
					t != null && (e.some((e) => JSON.stringify(e) === JSON.stringify(t)) || e.push(t));
				}
				w(n, r, e.length === 1 ? e[0] : po(e) ?? { allOf: e });
			}
			for (let t of e.required ?? []) r.add(t);
		}
		let i = {
			type: `object`,
			properties: n
		};
		if (r.size && (i.required = [...r]), t.every((e) => e.additionalProperties === !1)) i.additionalProperties = !1;
		else {
			let e = [];
			for (let n of t) {
				let t = fo(n);
				t && !e.some((e) => JSON.stringify(e) === JSON.stringify(t)) && e.push(t);
			}
			e.length === 1 ? i.additionalProperties = e[0] : e.length > 1 && (i.additionalProperties = { allOf: e });
		}
		return i;
	}
	function mo(e) {
		let t = e.allOf;
		if (!Array.isArray(t) || t.length < 2) return;
		for (let t of lo) if (t in e) return;
		let n = t.filter((e) => uo.some((t) => Array.isArray(e[t]))), r = null;
		if (!n.length) r = po(t);
		else {
			let e = n[0], i = uo.find((t) => Array.isArray(e[t]));
			if (Object.keys(e).length !== 1) return;
			let a = t.filter((t) => t !== e), o = e[i].map((e) => po([...a, e]));
			if (o.some((e) => !e)) return;
			r = { [i]: o };
		}
		r && (delete e.allOf, io(e, r));
	}
	function ho(e, t) {
		let n = e.seen.get(t);
		if (!n) throw Error(`Unprocessed schema. This is a bug in Zod.`);
		let r = (t) => {
			let n = e.seen.get(t);
			if (n.ref === null) return;
			let i = n.def ?? n.schema, a = { ...i }, o = n.ref;
			if (n.ref = null, o) {
				r(o);
				let n = e.seen.get(o), s = n.schema;
				if (s.$ref && (e.target === `draft-07` || e.target === `draft-04` || e.target === `openapi-3.0`) ? (i.allOf = i.allOf ?? [], i.allOf.push(s)) : io(i, s), io(i, a), t._zod.parent === o) for (let e in i) e === `$ref` || e === `allOf` || e in a || delete i[e];
				if (s.$ref && n.def) for (let e in i) e === `$ref` || e === `allOf` || e in n.def && JSON.stringify(i[e]) === JSON.stringify(n.def[e]) && delete i[e];
			}
			let s = t._zod.parent;
			if (s && s !== o) {
				r(s);
				let t = e.seen.get(s);
				if (t?.schema.$ref && (i.$ref = t.schema.$ref, t.def)) for (let e in i) e === `$ref` || e === `allOf` || e in t.def && JSON.stringify(i[e]) === JSON.stringify(t.def[e]) && delete i[e];
			}
			e.override({
				zodSchema: t,
				jsonSchema: i,
				path: n.path ?? []
			});
		};
		if (!e.external || e.sharedEmitDoneFor !== e.external) {
			for (let t of [...e.seen.entries()].reverse()) r(t[0]);
			if (e.target !== `openapi-3.0`) for (let t of e.seen.entries()) co(t[1].def ?? t[1].schema);
			for (let t of e.deferred) t();
			if (e.intersections.length) {
				let t = /* @__PURE__ */ new Map();
				for (let n of e.seen.values()) for (let e of [n.schema, n.def]) {
					let n = e?.allOf;
					if (!Array.isArray(n)) continue;
					let r = t.get(n);
					r ? r.push(e) : t.set(n, [e]);
				}
				for (let n of e.intersections) for (let e of t.get(n) ?? []) mo(e);
			}
		}
		let i = {};
		if (e.target === `draft-2020-12` ? i.$schema = `https://json-schema.org/draft/2020-12/schema` : e.target === `draft-07` ? i.$schema = `http://json-schema.org/draft-07/schema#` : e.target === `draft-04` ? i.$schema = `http://json-schema.org/draft-04/schema#` : e.target, e.external?.uri) {
			let n = e.external.registry.get(t)?.id;
			if (!n) throw Error("Schema is missing an `id` property");
			i.$id = e.external.uri(n);
		}
		io(i, n.defId ? n.schema : n.def ?? n.schema);
		let a = e.metadataRegistry.get(t)?.id;
		a !== void 0 && i.id === a && delete i.id;
		let o = e.external?.defs ?? {};
		if (!e.external || e.sharedEmitDoneFor !== e.external) for (let t of e.seen.entries()) {
			let e = t[1];
			e.def && e.defId && (e.def.id === e.defId && delete e.def.id, w(o, e.defId, e.def));
		}
		e.external && (e.sharedEmitDoneFor = e.external), e.external || Object.keys(o).length > 0 && (e.target === `draft-2020-12` ? i.$defs = o : i.definitions = o);
		try {
			let n = JSON.parse(JSON.stringify(i));
			return Object.defineProperty(n, "~standard", {
				value: {
					...t[`~standard`],
					jsonSchema: {
						input: _o(t, `input`, e.processors),
						output: _o(t, `output`, e.processors)
					}
				},
				enumerable: !1,
				writable: !1
			}), n;
		} catch {
			throw Error(`Error converting schema to JSON.`);
		}
	}
	function W(e, t) {
		let n = t ?? { seen: /* @__PURE__ */ new Set() };
		if (n.seen.has(e)) return !1;
		n.seen.add(e);
		let r = e._zod.def;
		if (r.type === `transform`) return !0;
		if (r.type === `array`) return W(r.element, n);
		if (r.type === `set`) return W(r.valueType, n);
		if (r.type === `lazy`) return W(r.getter(), n);
		if (r.type === `promise` || r.type === `optional` || r.type === `nonoptional` || r.type === `nullable` || r.type === `readonly` || r.type === "default" || r.type === `prefault` || r.type === `catch`) return W(r.innerType, n);
		if (r.type === `intersection`) return W(r.left, n) || W(r.right, n);
		if (r.type === `record` || r.type === `map`) return W(r.keyType, n) || W(r.valueType, n);
		if (r.type === `pipe`) return e._zod.traits.has(`$ZodCodec`) ? !0 : W(r.in, n) || W(r.out, n);
		if (r.type === `object`) {
			for (let e in r.shape) if (W(r.shape[e], n)) return !0;
			return !1;
		}
		if (r.type === `union`) {
			for (let e of r.options) if (W(e, n)) return !0;
			return !1;
		}
		if (r.type === `tuple`) {
			for (let e of r.items) if (W(e, n)) return !0;
			return !!(r.rest && W(r.rest, n));
		}
		return !1;
	}
	var go = (e, t = {}) => (n) => {
		let r = ao({
			...n,
			processors: t
		});
		return U(e, r), so(r, e), ho(r, e);
	}, _o = (e, t, n = {}) => (r) => {
		let { libraryOptions: i, target: a } = r ?? {}, o = ao({
			...i ?? {},
			target: a,
			io: t,
			processors: n
		});
		return U(e, o), so(o, e), ho(o, e);
	}, vo = (e, t, n) => {
		(e[t] === void 0 || n > e[t]) && (e[t] = n);
	}, yo = (e, t, n) => {
		(e[t] === void 0 || n < e[t]) && (e[t] = n);
	}, bo = (e, t) => {
		vo(e, `minimum`, t), yo(e, `maximum`, t);
	}, xo = (e, t) => {
		e.multipleOf ??= [], e.multipleOf.includes(t) || e.multipleOf.push(t);
	}, So = (e, t) => {
		e.patterns ??= /* @__PURE__ */ new Set(), e.patterns.add(t);
	}, Co = (e, t) => {
		e.mime = e.mime ? e.mime.filter((e) => t.includes(e)) : [...t];
	}, wo = (e, t) => {
		e.format = t, t.includes(`int`) && (e.isInt = !0);
	}, To = (e, t) => vo(e, `minimum`, t.minimum), Eo = (e, t) => yo(e, `maximum`, t.maximum), Do = (e) => (t, n) => {
		wo(t, n.format);
		let [r, i] = e[n.format];
		vo(t, `minimum`, r), yo(t, `maximum`, i);
	}, Oo = {
		greater_than: (e, t) => vo(e, t.inclusive ? `minimum` : `exclusiveMinimum`, t.value),
		less_than: (e, t) => yo(e, t.inclusive ? `maximum` : `exclusiveMaximum`, t.value),
		multiple_of: (e, t) => xo(e, t.value),
		number_format: Do(Le),
		bigint_format: Do(Re),
		min_length: To,
		max_length: Eo,
		length_equals: (e, t) => bo(e, t.length),
		min_size: To,
		max_size: Eo,
		size_equals: (e, t) => bo(e, t.size),
		string_format: (e, t) => {
			wo(e, t.format), t.pattern && So(e, t.pattern), (t.format === `base64` || t.format === `base64url`) && (e.contentEncoding = t.format), (t.local || t.precision === -1) && (e.laxFormat = !0);
		},
		mime_type: (e, t) => Co(e, t.mime)
	};
	function G(e) {
		let t = {}, n = e._zod.def, r = e._zod.traits.has(`$ZodCheck`) ? [e, ...n.checks ?? []] : n.checks ?? [];
		for (let e of r) Oo[e._zod.def.check]?.(t, e._zod.def);
		let i = e._zod.bag;
		i.minimum !== void 0 && vo(t, `minimum`, i.minimum), i.exclusiveMinimum !== void 0 && vo(t, `exclusiveMinimum`, i.exclusiveMinimum), i.maximum !== void 0 && yo(t, `maximum`, i.maximum), i.exclusiveMaximum !== void 0 && yo(t, `exclusiveMaximum`, i.exclusiveMaximum), i.multipleOf !== void 0 && xo(t, i.multipleOf), i.format !== void 0 && (t.format ??= i.format, i.format.includes(`int`) && (t.isInt = !0)), i.mime && Co(t, i.mime);
		for (let e of i.patterns ?? []) So(t, e);
		return t;
	}
	var ko = {
		guid: `uuid`,
		url: `uri`,
		datetime: `date-time`,
		json_string: `json-string`,
		regex: ``
	}, Ao = /* @__PURE__ */ new Map([[Rr, Sn], [Br, Cn]]), jo = (e) => Ao.get(e) ?? e, Mo = (e, t, n, r) => {
		let i = n;
		i.type = `string`;
		let { minimum: a, maximum: o, format: s, patterns: c, contentEncoding: l, laxFormat: u } = G(e);
		if (typeof a == `number` && (i.minLength = a), typeof o == `number` && (i.maxLength = o), s && (i.format = ko[s] ?? s, i.format === `` && delete i.format, (s === `time` || u) && delete i.format), l && (i.contentEncoding = l), c && c.size > 0) {
			let e = [...c].map(jo);
			e.length === 1 ? i.pattern = e[0].source : e.length > 1 && (i.allOf = [...e.map((e) => ({
				...t.target === `draft-07` || t.target === `draft-04` || t.target === `openapi-3.0` ? { type: `string` } : {},
				pattern: e.source
			}))]);
		}
	}, No = (e, t, n, r) => {
		let i = n, { minimum: a, maximum: o, multipleOf: s, exclusiveMaximum: c, exclusiveMinimum: l, isInt: u } = G(e);
		i.type = u ? `integer` : `number`;
		let d = typeof l == `number` && l >= (a ?? -1 / 0), f = typeof c == `number` && c <= (o ?? 1 / 0), p = t.target === `draft-04` || t.target === `openapi-3.0`;
		if (d ? p ? (i.minimum = l, i.exclusiveMinimum = !0) : i.exclusiveMinimum = l : typeof a == `number` && (i.minimum = a), f ? p ? (i.maximum = c, i.exclusiveMaximum = !0) : i.exclusiveMaximum = c : typeof o == `number` && (i.maximum = o), s) {
			let n = /* @__PURE__ */ new Set();
			for (let a of s) Number.isFinite(a) && a !== 0 ? n.add(Math.abs(a)) : H(e, t, i, r, `A multipleOf divisor of ${a} cannot be represented in JSON Schema`);
			let [a, ...o] = n;
			a !== void 0 && (i.multipleOf = a), o.length && (i.allOf = [...i.allOf ?? [], ...o.map((e) => ({ multipleOf: e }))]);
		}
	}, Po = (e, t, n, r) => {
		n.type = `boolean`;
	}, Fo = (e, t, n, r) => {
		n.not = {};
	}, Io = (e, t, n, r) => {
		let i = e._zod.def, a = ae(i.entries);
		a.length === 0 ? n.not = {} : (a.every((e) => typeof e == `number`) && (n.type = `number`), a.every((e) => typeof e == `string`) && (n.type = `string`), n.enum = a);
	}, Lo = (e, t, n, r) => {
		let i = e._zod.def;
		if (i.values.length === 0) {
			n.not = {};
			return;
		}
		let a = [];
		for (let o of i.values) if (o === void 0) {
			if (H(e, t, n, r, "Literal `undefined` cannot be represented in JSON Schema")) return;
		} else if (typeof o == `bigint`) {
			if (H(e, t, n, r, `BigInt literals cannot be represented in JSON Schema`)) return;
			a.push(Number(o));
		} else a.push(o);
		if (a.length !== 0) {
			if (a.length === 1) {
				let e = a[0];
				n.type = e === null ? `null` : typeof e, t.target === `draft-04` || t.target === `openapi-3.0` ? n.enum = [e] : n.const = e;
			} else a.every((e) => typeof e == `number`) && (n.type = `number`), a.every((e) => typeof e == `string`) && (n.type = `string`), a.every((e) => typeof e == `boolean`) && (n.type = `boolean`), a.every((e) => e === null) && (n.type = `null`), n.enum = a;
		}
	}, Ro = (e, t, n, r) => {
		H(e, t, n, r, `Custom types cannot be represented in JSON Schema`);
	}, zo = (e, t, n, r) => {
		H(e, t, n, r, `Transforms cannot be represented in JSON Schema`);
	}, Bo = (e, t, n, r) => {
		let i = n, a = e._zod.def, { minimum: o, maximum: s } = G(e);
		typeof o == `number` && (i.minItems = o), typeof s == `number` && (i.maxItems = s), i.type = `array`, i.items = U(a.element, t, {
			...r,
			path: [...r.path, `items`]
		});
	};
	function Vo(e) {
		let t = e._zod.def;
		return t.type === `pipe` && t.in._zod.traits.has(`$ZodTransform`) ? Vo(t.out) : t.type === `catch` ? Vo(t.innerType) : e._zod.optin;
	}
	var Ho = (e, t, n, r) => {
		let i = n, a = e._zod.def, o = a.shape;
		if (Object.getOwnPropertySymbols(o).length && H(e, t, i, r, `Symbol keys cannot be represented in JSON Schema`)) return;
		i.type = `object`, i.properties = {};
		for (let e in o) w(i.properties, e, U(o[e], t, {
			...r,
			path: [
				...r.path,
				`properties`,
				e
			]
		}));
		let s = [];
		for (let e of Object.keys(o)) {
			let n = a.shape[e];
			(t.io === `input` ? Vo(n) === void 0 : n._zod.optout === void 0) && s.push(e);
		}
		s.length > 0 && (i.required = s), a.catchall?._zod.def.type === `never` ? i.additionalProperties = !1 : a.catchall ? a.catchall && (i.additionalProperties = U(a.catchall, t, {
			...r,
			path: [...r.path, `additionalProperties`]
		})) : t.io === `output` && (i.additionalProperties = !1);
	}, Uo = (e, t, n, r) => {
		let i = e._zod.def, a = i.inclusive === !1, o = i.options.map((e, n) => U(e, t, {
			...r,
			path: [
				...r.path,
				a ? `oneOf` : `anyOf`,
				n
			]
		}));
		a ? n.oneOf = o : n.anyOf = o;
	}, Wo = (e, t, n, r) => {
		let i = e._zod.def, a = U(i.left, t, {
			...r,
			path: [
				...r.path,
				`allOf`,
				0
			]
		}), o = U(i.right, t, {
			...r,
			path: [
				...r.path,
				`allOf`,
				1
			]
		}), s = (e) => `allOf` in e && Object.keys(e).length === 1, c = [...s(a) ? a.allOf : [a], ...s(o) ? o.allOf : [o]];
		n.allOf = c, t.intersections.push(c);
	}, Go = (e, t, n, r) => {
		let i = e._zod.def, a = U(i.innerType, t, r), o = t.seen.get(e);
		t.target === `openapi-3.0` ? (o.ref = i.innerType, n.nullable = !0) : n.anyOf = [a, { type: `null` }];
	}, Ko = (e, t, n, r) => {
		let i = e._zod.def;
		U(i.innerType, t, r);
		let a = t.seen.get(e);
		a.ref = i.innerType;
	}, qo = Symbol();
	function Jo(e, t, n, r, i) {
		let a = !1, o = JSON.stringify(e, (e, t) => typeof t == `bigint` ? (a = !0, null) : t);
		return a ? (H(t, n, r, i, `BigInt defaults cannot be represented in JSON Schema`), qo) : JSON.parse(o);
	}
	var Yo = (e, t, n, r) => {
		let i = e._zod.def;
		U(i.innerType, t, r);
		let a = t.seen.get(e);
		a.ref = i.innerType;
		let o = Jo(i.defaultValue, e, t, n, r);
		o !== qo && (n.default = o);
	}, Xo = (e, t, n, r) => {
		let i = e._zod.def;
		U(i.innerType, t, r);
		let a = t.seen.get(e);
		if (a.ref = i.innerType, t.io !== `input`) return;
		let o = Jo(i.defaultValue, e, t, n, r);
		o !== qo && (n._prefault = o);
	}, Zo = (e, t, n, r) => {
		let i = e._zod.def;
		U(i.innerType, t, r);
		let a = t.seen.get(e);
		a.ref = i.innerType;
		let o;
		try {
			o = i.catchValue(void 0);
		} catch {
			H(e, t, n, r, `Dynamic catch values are not supported in JSON Schema`);
			return;
		}
		n.default = o;
	}, Qo = (e, t, n, r) => {
		let i = e._zod.def, a = i.in._zod.traits.has(`$ZodTransform`), o = t.io === `input` ? a ? i.out : i.in : i.out;
		U(o, t, r);
		let s = t.seen.get(e);
		s.ref = o;
	}, $o = (e, t, n, r) => {
		let i = e._zod.def;
		U(i.innerType, t, r);
		let a = t.seen.get(e);
		a.ref = i.innerType, n.readOnly = !0;
	}, es = (e, t, n, r) => {
		let i = e._zod.def;
		U(i.innerType, t, r);
		let a = t.seen.get(e);
		a.ref = i.innerType;
	}, ts = new WeakSet([Object.prototype, Error.prototype]);
	function ns(e, t, n) {
		Object.defineProperty(e, t, {
			configurable: !0,
			enumerable: !1,
			get() {
				let e = n(this);
				return Object.defineProperty(this, t, {
					value: e,
					configurable: !0,
					writable: !0
				}), e;
			},
			set(e) {
				Object.defineProperty(this, t, {
					value: e,
					configurable: !0,
					writable: !0
				});
			}
		});
	}
	var rs = (e, t) => {
		Ft.init(e, t), e.name = `ZodError`;
		let n = Object.getPrototypeOf(e);
		ts.has(n) || (ts.add(n), ns(n, `format`, (e) => (t) => Rt(e, t)), ns(n, `flatten`, (e) => (t) => Lt(e, t)), ns(n, `addIssue`, (e) => (t) => {
			e.issues.push(t), e.message = JSON.stringify(e.issues, se, 2);
		}), ns(n, `addIssues`, (e) => (t) => {
			e.issues.push(...t), e.message = JSON.stringify(e.issues, se, 2);
		}), Object.defineProperty(n, "isEmpty", {
			configurable: !0,
			enumerable: !1,
			get() {
				return this.issues.length === 0;
			}
		}));
	}, is = F(`ZodError`, rs), K = F(`ZodError`, rs, void 0, { Parent: Error }), as = Bt(K), os = Vt(K), ss = Ht(K), cs = Wt(K), ls = Xt(K), us = Zt(K), ds = Qt(K), fs = $t(K), ps = en(K), ms = tn(K), hs = nn(K), gs = rn(K);
	function _s() {
		L.localeError || R(Xi());
	}
	function vs() {
		L.memoizer || R({ memoizer: qi() });
	}
	var q = F(`ZodType`, (e, t) => (_s(), B.init(e, t), e.def = t, e.type = t.type, e), {
		check(...e) {
			let t = this.def;
			return this.clone(y.mergeDefs(t, { checks: [...t.checks ?? [], ...e.map((e) => typeof e == `function` ? { _zod: {
				check: e,
				def: { check: `custom` },
				onattach: []
			} } : e)] }), { parent: !0 });
		},
		with(...e) {
			return this.check(...e);
		},
		clone(e, t) {
			return k(this, e, t);
		},
		brand() {
			return this;
		},
		register(e, t) {
			return e.add(this, t), this;
		},
		refine(e, t) {
			return this.check(Ac(e, t));
		},
		superRefine(e, t) {
			return this.check(jc(e, t));
		},
		overwrite(e) {
			return this.check(Ja(e));
		},
		optional() {
			return fc(this);
		},
		exactOptional() {
			return mc(this);
		},
		nullable() {
			return gc(this);
		},
		nullish() {
			return fc(gc(this));
		},
		nonoptional(e) {
			return Sc(this, e);
		},
		array() {
			return ec(this);
		},
		or(e) {
			return rc([this, e]);
		},
		and(e) {
			return ac(this, e);
		},
		transform(e) {
			return Ec(this, uc(e));
		},
		default(e) {
			return vc(this, e);
		},
		prefault(e) {
			return bc(this, e);
		},
		catch(e) {
			return wc(this, e);
		},
		pipe(e) {
			return Ec(this, e);
		},
		readonly() {
			return Oc(this);
		},
		describe(e) {
			let t = this.clone();
			return ea.add(t, { description: e }), t;
		},
		meta(...e) {
			if (e.length === 0) return ea.get(this);
			let t = this.clone();
			return ea.add(t, e[0]), t;
		},
		isOptional() {
			return this.safeParse(void 0).success;
		},
		isNullable() {
			return this.safeParse(null).success;
		},
		apply(e, ...t) {
			return t.length === 0 ? e(this) : e(this, ...t);
		},
		get "~standard"() {
			return y.hide(this, `~standard`, {
				...ir(this),
				jsonSchema: {
					input: _o(this, `input`),
					output: _o(this, `output`)
				}
			});
		},
		set "~standard"(e) {
			y.own(this, `~standard`, e);
		},
		parse: function e(t, n) {
			return as(this, t, n, { callee: e });
		},
		parseAsync: async function e(t, n) {
			return await os(this, t, n, { callee: e });
		},
		safeParse(e, t) {
			return ss(this, e, t);
		},
		async safeParseAsync(e, t) {
			return cs(this, e, t);
		},
		get spa() {
			return this?.safeParseAsync;
		},
		set spa(e) {
			y.own(this, `spa`, e);
		},
		validate(e, t) {
			return qt(this, e, t);
		},
		validateAsync(e, t) {
			return Yt(this, e, t);
		},
		encode: function e(t, n) {
			return ls(this, t, n, { callee: e });
		},
		decode: function e(t, n) {
			return us(this, t, n, { callee: e });
		},
		encodeAsync: async function e(t, n) {
			return await ds(this, t, n, { callee: e });
		},
		decodeAsync: async function e(t, n) {
			return await fs(this, t, n, { callee: e });
		},
		safeEncode(e, t) {
			return ps(this, e, t);
		},
		safeDecode(e, t) {
			return ms(this, e, t);
		},
		async safeEncodeAsync(e, t) {
			return hs(this, e, t);
		},
		async safeDecodeAsync(e, t) {
			return gs(this, e, t);
		},
		toJSONSchema(e) {
			return go(this, {})(e);
		},
		get description() {
			return ea.get(this)?.description;
		},
		get _def() {
			return this._zod.def;
		}
	}), ys = F(`_ZodString`, (e, t) => {
		ar.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => Mo(e, t, n, r);
	}, y.derived({
		format: (e) => G(e).format ?? null,
		minLength: (e) => G(e).minimum ?? null,
		maxLength: (e) => G(e).maximum ?? null
	}, {
		regex(...e) {
			return this.check(Ha(...e));
		},
		includes(...e) {
			return this.check(Ga(...e));
		},
		startsWith(...e) {
			return this.check(Ka(...e));
		},
		endsWith(...e) {
			return this.check(qa(...e));
		},
		min(...e) {
			return this.check(Ba(...e));
		},
		max(...e) {
			return this.check(za(...e));
		},
		length(...e) {
			return this.check(Va(...e));
		},
		nonempty(...e) {
			return this.check(Ba(1, ...e));
		},
		lowercase(e) {
			return this.check(Ua(e));
		},
		uppercase(e) {
			return this.check(Wa(e));
		},
		trim() {
			return this.check(Xa());
		},
		normalize(...e) {
			return this.check(Ya(...e));
		},
		toLowerCase() {
			return this.check(Za());
		},
		toUpperCase() {
			return this.check(Qa());
		},
		slugify() {
			return this.check($a());
		}
	})), bs = F(`ZodString`, (e, t) => {
		ar.init(e, t), ys.init(e, t);
	}, {
		email(e) {
			return this.check(ra(Ts, e));
		},
		url(e) {
			return this.check(la(Os, e));
		},
		jwt(e) {
			return this.check(wa(Us, e));
		},
		emoji(e) {
			return this.check(ua(ks, e));
		},
		guid(e) {
			return this.check(ia(Es, e));
		},
		uuid(e) {
			return this.check(aa(Ds, e));
		},
		uuidv4(e) {
			return this.check(oa(Ds, e));
		},
		uuidv6(e) {
			return this.check(sa(Ds, e));
		},
		uuidv7(e) {
			return this.check(ca(Ds, e));
		},
		nanoid(e) {
			return this.check(da(As, e));
		},
		cuid(e) {
			return this.check(fa(js, e));
		},
		cuid2(e) {
			return this.check(pa(Ms, e));
		},
		ulid(e) {
			return this.check(ma(Ns, e));
		},
		base64(e) {
			return this.check(xa(Bs, e));
		},
		base64url(e) {
			return this.check(Sa(Vs, e));
		},
		xid(e) {
			return this.check(ha(Ps, e));
		},
		ksuid(e) {
			return this.check(ga(Fs, e));
		},
		ipv4(e) {
			return this.check(_a(Is, e));
		},
		ipv6(e) {
			return this.check(va(Ls, e));
		},
		cidrv4(e) {
			return this.check(ya(Rs, e));
		},
		cidrv6(e) {
			return this.check(ba(zs, e));
		},
		e164(e) {
			return this.check(Ca(Hs, e));
		},
		datetime(e) {
			return this.check(Ta(xs, e));
		},
		date(e) {
			return this.check(Ea(Ss, e));
		},
		time(e) {
			return this.check(Da(Cs, e));
		},
		duration(e) {
			return this.check(Oa(ws, e));
		}
	});
	function J(e) {
		return na(bs, e);
	}
	var Y = F(`ZodStringFormat`, (e, t) => {
		V.init(e, t), ys.init(e, t);
	}), xs = F(`ZodISODateTime`, (e, t) => {
		Er.init(e, t), Y.init(e, t);
	}), Ss = F(`ZodISODate`, (e, t) => {
		Dr.init(e, t), Y.init(e, t);
	}), Cs = F(`ZodISOTime`, (e, t) => {
		Or.init(e, t), Y.init(e, t);
	}), ws = F(`ZodISODuration`, (e, t) => {
		kr.init(e, t), Y.init(e, t);
	}), Ts = F(`ZodEmail`, (e, t) => {
		cr.init(e, t), Y.init(e, t);
	}), Es = F(`ZodGUID`, (e, t) => {
		or.init(e, t), Y.init(e, t);
	}), Ds = F(`ZodUUID`, (e, t) => {
		sr.init(e, t), Y.init(e, t);
	}), Os = F(`ZodURL`, (e, t) => {
		vr.init(e, t), Y.init(e, t);
	}), ks = F(`ZodEmoji`, (e, t) => {
		yr.init(e, t), Y.init(e, t);
	}), As = F(`ZodNanoID`, (e, t) => {
		br.init(e, t), Y.init(e, t);
	}), js = F(`ZodCUID`, (e, t) => {
		xr.init(e, t), Y.init(e, t);
	}), Ms = F(`ZodCUID2`, (e, t) => {
		Sr.init(e, t), Y.init(e, t);
	}), Ns = F(`ZodULID`, (e, t) => {
		Cr.init(e, t), Y.init(e, t);
	}), Ps = F(`ZodXID`, (e, t) => {
		wr.init(e, t), Y.init(e, t);
	}), Fs = F(`ZodKSUID`, (e, t) => {
		Tr.init(e, t), Y.init(e, t);
	}), Is = F(`ZodIPv4`, (e, t) => {
		Ar.init(e, t), Y.init(e, t);
	}), Ls = F(`ZodIPv6`, (e, t) => {
		Nr.init(e, t), Y.init(e, t);
	}), Rs = F(`ZodCIDRv4`, (e, t) => {
		Pr.init(e, t), Y.init(e, t);
	}), zs = F(`ZodCIDRv6`, (e, t) => {
		Ir.init(e, t), Y.init(e, t);
	}), Bs = F(`ZodBase64`, (e, t) => {
		zr.init(e, t), Y.init(e, t);
	}), Vs = F(`ZodBase64URL`, (e, t) => {
		Hr.init(e, t), Y.init(e, t);
	}), Hs = F(`ZodE164`, (e, t) => {
		Ur.init(e, t), Y.init(e, t);
	}), Us = F(`ZodJWT`, (e, t) => {
		Gr.init(e, t), Y.init(e, t);
	}), Ws = F(`ZodNumber`, (e, t) => {
		Kr.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => No(e, t, n, r), e.isFinite = !0;
	}, y.derived({
		minValue: (e) => {
			let { minimum: t, exclusiveMinimum: n } = G(e);
			return Math.max(t ?? -1 / 0, n ?? -1 / 0);
		},
		maxValue: (e) => {
			let { maximum: t, exclusiveMaximum: n } = G(e);
			return Math.min(t ?? 1 / 0, n ?? 1 / 0);
		},
		isInt: (e) => {
			let { isInt: t, multipleOf: n } = G(e);
			return !!t || !!n?.some(Number.isSafeInteger);
		},
		format: (e) => G(e).format ?? null
	}, {
		gt(e, t) {
			return this.check(Ia(e, t));
		},
		gte(e, t) {
			return this.check(La(e, t));
		},
		min(e, t) {
			return this.check(La(e, t));
		},
		lt(e, t) {
			return this.check(Pa(e, t));
		},
		lte(e, t) {
			return this.check(Fa(e, t));
		},
		max(e, t) {
			return this.check(Fa(e, t));
		},
		int(e) {
			return this.check(qs(e));
		},
		safe(e) {
			return this.check(qs(e));
		},
		positive(e) {
			return this.check(Ia(0, e));
		},
		nonnegative(e) {
			return this.check(La(0, e));
		},
		negative(e) {
			return this.check(Pa(0, e));
		},
		nonpositive(e) {
			return this.check(Fa(0, e));
		},
		multipleOf(e, t) {
			return this.check(Ra(e, t));
		},
		step(e, t) {
			return this.check(Ra(e, t));
		},
		finite() {
			return this;
		}
	}));
	function Gs(e) {
		return ka(Ws, e);
	}
	var Ks = F(`ZodNumberFormat`, (e, t) => {
		qr.init(e, t), Ws.init(e, t);
	});
	function qs(e) {
		return Aa(Ks, e);
	}
	var Js = F(`ZodBoolean`, (e, t) => {
		Jr.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => Po(e, t, n, r);
	});
	function X(e) {
		return ja(Js, e);
	}
	var Ys = F(`ZodUnknown`, (e, t) => {
		Yr.init(e, t), q.init(e, t), e._zod.processJSONSchema = (e, t, n) => void 0;
	});
	function Xs() {
		return Ma(Ys);
	}
	var Zs = F(`ZodNever`, (e, t) => {
		Xr.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => Fo(e, t, n, r);
	});
	function Qs(e) {
		return Na(Zs, e);
	}
	var $s = F(`ZodArray`, (e, t) => {
		vs(), ei.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => Bo(e, t, n, r), e.element = t.element;
	}, {
		min(e, t) {
			return this.check(Ba(e, t));
		},
		nonempty(e) {
			return this.check(Ba(1, e));
		},
		max(e, t) {
			return this.check(za(e, t));
		},
		length(e, t) {
			return this.check(Va(e, t));
		},
		unwrap() {
			return this.element;
		}
	});
	function ec(e, t) {
		return eo($s, e, t);
	}
	var tc = F(`ZodObject`, (e, t) => {
		vs(), oi.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => Ho(e, t, n, r), y.installLazyProp(e, `shape`, (e) => e._zod.def.shape, !1);
	}, {
		keyof() {
			return sc(Object.keys(this._zod.def.shape));
		},
		catchall(e) {
			return this.clone(y.mergeDefs(this._zod.def, { catchall: e }));
		},
		passthrough() {
			return this.clone(y.mergeDefs(this._zod.def, { catchall: Xs() }));
		},
		loose() {
			return this.clone(y.mergeDefs(this._zod.def, { catchall: Xs() }));
		},
		strict() {
			return this.clone(y.mergeDefs(this._zod.def, { catchall: Qs() }));
		},
		strip() {
			return this.clone(y.mergeDefs(this._zod.def, { catchall: void 0 }));
		},
		extend(e) {
			return y.extend(this, e);
		},
		safeExtend(e) {
			return y.safeExtend(this, e);
		},
		merge(e) {
			return y.merge(this, e);
		},
		pick(e) {
			return y.pick(this, e);
		},
		omit(e) {
			return y.omit(this, e);
		},
		partial(...e) {
			return y.partial(dc, this, e[0]);
		},
		exactPartial(...e) {
			return y.partial(pc, this, e[0], `exactPartial`);
		},
		required(...e) {
			return y.required(xc, this, e[0]);
		}
	});
	function Z(e, t) {
		return new tc({
			type: `object`,
			shape: e ?? {},
			...y.normalizeParams(t)
		});
	}
	var nc = F(`ZodUnion`, (e, t) => {
		ci.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => Uo(e, t, n, r), e.options = t.options;
	});
	function rc(e, t) {
		return new nc({
			type: `union`,
			options: e,
			...y.normalizeParams(t)
		});
	}
	var ic = F(`ZodIntersection`, (e, t) => {
		li.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => Wo(e, t, n, r);
	});
	function ac(e, t) {
		return new ic({
			type: `intersection`,
			left: e,
			right: t
		});
	}
	var oc = F(`ZodEnum`, (e, t) => {
		fi.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => Io(e, t, n, r), e.enum = t.entries, e.options = [...e._zod.values];
		let n = new Set(Object.keys(t.entries));
		e.extract = (e, r) => {
			let i = {};
			for (let r of e) if (n.has(r)) i[r] = t.entries[r];
			else throw Error(`Key ${r} not found in enum`);
			return new oc({
				...t,
				checks: [],
				...y.normalizeParams(r),
				entries: i
			});
		}, e.exclude = (e, r) => {
			let i = { ...t.entries };
			for (let t of e) if (n.has(t)) delete i[t];
			else throw Error(`Key ${t} not found in enum`);
			return new oc({
				...t,
				checks: [],
				...y.normalizeParams(r),
				entries: i
			});
		};
	});
	function sc(e, t) {
		return new oc({
			type: `enum`,
			entries: Array.isArray(e) ? Object.fromEntries(e.map((e) => [e, e])) : e,
			...y.normalizeParams(t)
		});
	}
	var cc = F(`ZodLiteral`, (e, t) => {
		pi.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => Lo(e, t, n, r), e.values = new Set(t.values), Object.defineProperty(e, "value", { get() {
			if (t.values.length > 1) throw Error("This schema contains multiple valid literal values. Use `.values` instead.");
			return t.values[0];
		} });
	});
	function Q(e, t) {
		return new cc({
			type: `literal`,
			values: Array.isArray(e) ? e : [e],
			...y.normalizeParams(t)
		});
	}
	var lc = F(`ZodTransform`, (e, t) => {
		vs(), mi.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => zo(e, t, n, r), e._zod.parse = (n, r) => {
			if (r.direction === `backward`) throw new Ot(e.constructor.name);
			n.addIssue = (r) => {
				if (typeof r == `string`) n.issues.push(y.issue(r, n.value, t));
				else {
					let t = r;
					t.fatal && (t.continue = !1), t.code ??= `custom`, `input` in t || (t.input = n.value), t.inst ??= e, n.issues.push(y.issue(t));
				}
			};
			let i = t.transform(n.value, n);
			return i instanceof Promise ? i.then((e) => (n.value = e, n)) : (n.value = i, n);
		};
	});
	function uc(e) {
		return new lc({
			type: `transform`,
			transform: e
		});
	}
	var dc = F(`ZodOptional`, (e, t) => {
		gi.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => es(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
	});
	function fc(e) {
		return new dc({
			type: `optional`,
			innerType: e
		});
	}
	var pc = F(`ZodExactOptional`, (e, t) => {
		_i.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => es(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
	});
	function mc(e) {
		return new pc({
			type: `optional`,
			innerType: e
		});
	}
	var hc = F(`ZodNullable`, (e, t) => {
		vi.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => Go(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
	});
	function gc(e) {
		return new hc({
			type: `nullable`,
			innerType: e
		});
	}
	var _c = F(`ZodDefault`, (e, t) => {
		yi.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => Yo(e, t, n, r), e.unwrap = () => e._zod.def.innerType, e.removeDefault = e.unwrap;
	});
	function vc(e, t) {
		return new _c({
			type: `default`,
			innerType: e,
			get defaultValue() {
				return typeof t == `function` ? t() : y.shallowClone(t);
			}
		});
	}
	var yc = F(`ZodPrefault`, (e, t) => {
		xi.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => Xo(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
	});
	function bc(e, t) {
		return new yc({
			type: `prefault`,
			innerType: e,
			get defaultValue() {
				return typeof t == `function` ? t() : y.shallowClone(t);
			}
		});
	}
	var xc = F(`ZodNonOptional`, (e, t) => {
		Si.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => Ko(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
	});
	function Sc(e, t) {
		return new xc({
			type: `nonoptional`,
			innerType: e,
			...y.normalizeParams(t)
		});
	}
	var Cc = F(`ZodCatch`, (e, t) => {
		Ti.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => Zo(e, t, n, r), e.unwrap = () => e._zod.def.innerType, e.removeCatch = e.unwrap;
	});
	function wc(e, t) {
		return new Cc({
			type: `catch`,
			innerType: e,
			catchValue: typeof t == `function` ? t : y.constantCatch(t)
		});
	}
	var Tc = F(`ZodPipe`, (e, t) => {
		Ei.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => Qo(e, t, n, r), e.in = t.in, e.out = t.out;
	});
	function Ec(e, t) {
		return new Tc({
			type: `pipe`,
			in: e,
			out: t
		});
	}
	var Dc = F(`ZodReadonly`, (e, t) => {
		Oi.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => $o(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
	});
	function Oc(e) {
		return new Dc({
			type: `readonly`,
			innerType: e
		});
	}
	var kc = F(`ZodCustom`, (e, t) => {
		Ai.init(e, t), q.init(e, t), e._zod.processJSONSchema = (t, n, r) => Ro(e, t, n, r);
	});
	function Ac(e, t = {}) {
		return to(kc, e, t);
	}
	function jc(e, t) {
		return no(e, t);
	}
	var Mc = Z({ enabled: X().optional() }), Nc = Z({ enabled: X().optional() }), Pc = Z({
		auto: X().optional(),
		bypassMinReleaseAge: X().optional()
	}), Fc = rc([
		Q(`auto`),
		Q(`file`),
		Q(`keyring`)
	]), Ic = Z({
		kty: Q(`EC`),
		crv: Q(`P-256`),
		x: J(),
		y: J()
	}).and(rc([
		Z({ d: J() }),
		Z({
			secureEnclave: J(),
			sealed: J()
		}),
		Z({
			tpm: J(),
			sealed: J()
		}),
		Z({
			tpmPublic: J(),
			sealed: J()
		})
	])), Lc = Z({
		"// Note": J().optional(),
		"// Docs": J().optional(),
		skipWrite: X().optional(),
		token: J().optional(),
		userId: J().optional(),
		cachedUser: Z({
			id: J(),
			username: J()
		}).optional(),
		refreshToken: J().optional(),
		expiresAt: Gs().optional(),
		tokenSource: rc([Q(`flag`), Q(`env`)]).optional(),
		dpop: Z({ key: Ic }).optional()
	});
	Lc.omit({ tokenSource: !0 });
	var Rc = Z({
		"// Note": J().optional(),
		"// Docs": J().optional(),
		credStorage: Fc.optional(),
		currentTeam: J().optional(),
		api: J().optional(),
		telemetry: Mc.optional(),
		guidance: Nc.optional(),
		updates: Pc.optional(),
		useNativeBinary: X().optional(),
		nativeBinaryAutoOptIn: X().optional(),
		usedBefore: X().optional(),
		loginWelcomeSeen: X().optional(),
		loginIntroductionSeen: X().optional(),
		mfaReminderCheckedAt: Gs().optional()
	});
	function zc(e) {
		return `Invalid value for \`credStorage\`: ${JSON.stringify(e)}. Expected one of: ${_.map((e) => JSON.stringify(e)).join(`, `)}.`;
	}
	var Bc = Mc.passthrough(), Vc = Nc.passthrough(), Hc = Pc.passthrough(), Uc = sc(_, { error: (e) => zc(e.input) }).optional(), Wc = Rc.extend({
		credStorage: Uc,
		telemetry: Bc.optional(),
		guidance: Vc.optional(),
		updates: Hc.optional()
	}).passthrough(), Gc = Lc.passthrough(), Kc = f(p(`fs`)), qc = f(p(`path`)), Jc = f(p(`fs`)), $ = f(p(`path`)), Yc = p(`os`);
	function Xc(e) {
		try {
			return Jc.default.lstatSync(e).isDirectory();
		} catch {
			return !1;
		}
	}
	function Zc(e) {
		return ee()(e);
	}
	function Qc(e) {
		return Zc(e).dataDirs();
	}
	function $c() {
		return Qc(`com.vercel.cli`)[0];
	}
	function el() {
		let e = process.env.XDG_CACHE_HOME;
		return e ? $.default.join(e, `com.vercel.cli`) : Zc(`com.vercel.cli`).cache();
	}
	function tl() {
		if (process.platform !== `win32` || process.env.XDG_DATA_HOME) return;
		let e = process.env.APPDATA || $.default.join((0, Yc.homedir)(), `AppData`, `Roaming`);
		return $.default.join(e, `xdg.data`, `com.vercel.cli`);
	}
	function nl() {
		let e = Qc(`com.vercel.cli`), t = tl();
		return [
			...e,
			...t ? [t] : [],
			$.default.join((0, Yc.homedir)(), `.now`),
			...Qc(`now`)
		].find((e) => Xc(e)) || e[0];
	}
	function rl(e) {
		return $.default.join(e, `config.json`);
	}
	function il(e) {
		return $.default.join(e, `auth.json`);
	}
	function al(e) {
		return $.default.join(e, `credentials.json`);
	}
	var ol = `https://vercel.com/docs/projects/project-configuration/global-configuration`, sl = {
		"// Note": `This is your Vercel config file. For more information see the global configuration documentation.`,
		"// Docs": `${ol}#config.json`,
		usedBefore: !1
	};
	function cl() {
		return {
			"// Note": `This is your Vercel credentials file. DO NOT SHARE!`,
			"// Docs": `${ol}#auth.json`
		};
	}
	var ll = cl();
	function ul(e) {
		if (e instanceof is) {
			let t = e.issues.find((e) => e.path[0] === `credStorage`);
			if (t) throw Error(t.message);
		}
		throw e;
	}
	function dl(e) {
		try {
			return Wc.parse(e);
		} catch (e) {
			ul(e);
		}
	}
	function fl(e) {
		return Gc.parse(e);
	}
	function pl(e) {
		let { tokenSource: t, ...n } = fl(e);
		return n;
	}
	function ml(e) {
		let t = Kc.default.readFileSync(e, `utf8`).replace(/^\uFEFF/, ``);
		return JSON.parse(t);
	}
	function hl(e, t, n = {}) {
		let r = qc.default.dirname(e), i = qc.default.join(r, `.${qc.default.basename(e)}.${process.pid}.${Date.now()}.tmp`), a = `${JSON.stringify(t, null, n.indent ?? 2)}
`;
		Kc.default.mkdirSync(r, { recursive: !0 });
		try {
			Kc.default.writeFileSync(i, a, {
				encoding: `utf8`,
				mode: n.mode
			}), Kc.default.renameSync(i, e);
		} catch (e) {
			try {
				Kc.default.rmSync(i, { force: !0 });
			} catch {}
			throw e;
		}
	}
	function gl(e, t) {
		return t.parse(ml(e));
	}
	function _l(e, t, n, r) {
		hl(e, ls(t, n), {
			indent: 2,
			...r
		});
	}
	function vl(e) {
		try {
			return gl(e, Wc);
		} catch (e) {
			ul(e);
		}
	}
	function yl(e, t) {
		_l(e, Wc, t);
	}
	function bl(e) {
		return gl(e, Gc);
	}
	function xl(e) {
		return pl(ml(e));
	}
	function Sl(e) {
		return bl(il(e));
	}
	function Cl(e) {
		try {
			return Sl(e);
		} catch {
			return null;
		}
	}
	function wl(e, t) {
		t.skipWrite || _l(e, Gc, t, { mode: 384 });
	}
	function Tl(e, t) {
		wl(il(e), t);
	}
	function El(e) {
		Kc.default.rmSync(e, { force: !0 });
	}
	function Dl(e) {
		El(il(e));
	}
	var Ol = `VERCEL_TOKEN_STORAGE`;
	function kl(e) {
		return typeof e == `object` && !!e && `code` in e;
	}
	function Al(e) {
		return _.includes(e);
	}
	function jl(e, t) {
		return `Invalid value for \`${t}\`: ${JSON.stringify(e)}. Expected one of: ${_.map((e) => JSON.stringify(e)).join(`, `)}.`;
	}
	function Ml(e, t = `credStorage`) {
		if (typeof e < `u`) {
			if (Al(e)) return e;
			throw Error(jl(e, t));
		}
	}
	function Nl(e) {
		if (!e || typeof e != `object`) return !1;
		let t = e;
		return typeof t.token == `string` && t.token.length > 0 || typeof t.refreshToken == `string` && t.refreshToken.length > 0;
	}
	function Pl(e) {
		try {
			return Nl(bl(il(e))) ? `file` : `keyring`;
		} catch {
			return `keyring`;
		}
	}
	function Fl(e, t) {
		return t === `keyring` ? `keyring` : t === `auto` ? Pl(e) : v;
	}
	function Il(e) {
		let t = {}, n = process.env[Ol];
		if (typeof n < `u`) return Fl(e, Ml(n, Ol));
		try {
			let n = vl(rl(e));
			t = {
				...n,
				credStorage: Ml(n.credStorage)
			};
		} catch (e) {
			if (!(kl(e) && e.code === `ENOENT`)) throw e;
		}
		return Fl(e, t.credStorage);
	}
}));
var o = c$1(((t$1, n) => {
	var i = Object.create, a = Object.defineProperty, o = Object.getOwnPropertyDescriptor, s = Object.getOwnPropertyNames, c = Object.getPrototypeOf, l = Object.prototype.hasOwnProperty, u = (e, t) => {
		for (var n in t) a(e, n, {
			get: t[n],
			enumerable: !0
		});
	}, d = (e, t, n, r) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let i of s(t)) !l.call(e, i) && i !== n && a(e, i, {
			get: () => t[i],
			enumerable: !(r = o(t, i)) || r.enumerable
		});
		return e;
	}, f = (e, t, n) => (n = e == null ? {} : i(c(e)), d(t || !e || !e.__esModule ? a(n, `default`, {
		value: e,
		enumerable: !0
	}) : n, e)), p$2 = (e) => d(a({}, `__esModule`, { value: !0 }), e), m = {};
	u(m, {
		findRootDir: () => te,
		getUserDataDir: () => v
	}), n.exports = p$2(m);
	var h = f(p(`path`)), ee = f(p(`fs`)), g = f(p(`os`)), _ = t();
	function te() {
		try {
			let e = process.cwd();
			for (; e !== h.default.dirname(e);) {
				let t = h.default.join(e, `.vercel`);
				if (ee.default.existsSync(t)) return e;
				e = h.default.dirname(e);
			}
		} catch {
			throw new _.VercelOidcTokenError(`Token refresh only supported in node server environments`);
		}
		return null;
	}
	function v() {
		if (process.env.XDG_DATA_HOME) return process.env.XDG_DATA_HOME;
		switch (g.default.platform()) {
			case `darwin`: return h.default.join(g.default.homedir(), `Library/Application Support`);
			case `linux`: return h.default.join(g.default.homedir(), `.local/share`);
			case `win32`: return process.env.LOCALAPPDATA ? process.env.LOCALAPPDATA : null;
			default: return null;
		}
	}
}));
var s = c$1(((t, n) => {
	var r = Object.defineProperty, i = Object.getOwnPropertyDescriptor, a = Object.getOwnPropertyNames, o = Object.prototype.hasOwnProperty, s = (e, t) => {
		for (var n in t) r(e, n, {
			get: t[n],
			enumerable: !0
		});
	}, c = (e, t, n, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of a(t)) !o.call(e, c) && c !== n && r(e, c, {
			get: () => t[c],
			enumerable: !(s = i(t, c)) || s.enumerable
		});
		return e;
	}, l = (e) => c(r({}, `__esModule`, { value: !0 }), e), u = {};
	s(u, {
		processTokenResponse: () => ee,
		refreshTokenRequest: () => h
	}), n.exports = l(u);
	var d = p(`os`);
	let f = `@vercel/oidc node-${process.version} ${(0, d.platform)()} (${(0, d.arch)()}) ${(0, d.hostname)()}`, p$3 = null;
	async function m() {
		if (p$3) return p$3;
		let e = await fetch(`https://vercel.com/.well-known/openid-configuration`, { headers: { "user-agent": f } });
		if (!e.ok) throw Error(`Failed to discover OAuth endpoints`);
		let t = await e.json();
		if (!t || typeof t.token_endpoint != `string`) throw Error(`Invalid OAuth discovery response`);
		let n = t.token_endpoint;
		return p$3 = n, n;
	}
	async function h(e) {
		let t = await m();
		return await fetch(t, {
			method: `POST`,
			headers: {
				"Content-Type": `application/x-www-form-urlencoded`,
				"user-agent": f
			},
			body: new URLSearchParams({
				client_id: `cl_HYyOPBNtFMfHhaUn9L4QPfTZz6TP47bp`,
				grant_type: `refresh_token`,
				...e
			})
		});
	}
	async function ee(e) {
		let t = await e.json();
		if (!e.ok) {
			let e = typeof t == `object` && t && `error` in t ? String(t.error) : `Token refresh failed`;
			return [Error(e)];
		}
		return typeof t != `object` || !t ? [Error(`Invalid token response`)] : typeof t.access_token == `string` ? t.token_type === `Bearer` ? typeof t.expires_in == `number` ? [null, t] : [Error(`Missing expires_in in response`)] : [Error(`Invalid token_type in response`)] : [Error(`Missing access_token in response`)];
	}
}));
var c = c$1(((t$2, c) => {
	var l = Object.create, u = Object.defineProperty, d = Object.getOwnPropertyDescriptor, f = Object.getOwnPropertyNames, p$4 = Object.getPrototypeOf, m = Object.prototype.hasOwnProperty, h = (e, t) => {
		for (var n in t) u(e, n, {
			get: t[n],
			enumerable: !0
		});
	}, ee = (e, t, n, r) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let i of f(t)) !m.call(e, i) && i !== n && u(e, i, {
			get: () => t[i],
			enumerable: !(r = d(t, i)) || r.enumerable
		});
		return e;
	}, g = (e, t, n) => (n = e == null ? {} : l(p$4(e)), ee(t || !e || !e.__esModule ? u(n, `default`, {
		value: e,
		enumerable: !0
	}) : n, e)), _ = (e) => ee(u({}, `__esModule`, { value: !0 }), e), te = {};
	h(te, {
		assertVercelOidcTokenResponse: () => C,
		findProjectInfo: () => de,
		getTokenPayload: () => me,
		getVercelOidcToken: () => ue,
		getVercelOidcTokenFromCli: () => le,
		getVercelToken: () => ae,
		isExpired: () => w,
		loadToken: () => pe,
		saveToken: () => fe
	}), c.exports = _(te);
	var v = g(p(`path`)), y = g(p(`fs`)), ne = U(), b = a(), x = t(), re = o(), ie = s(), S = n();
	async function ae(e) {
		let t = (0, b.getGlobalPathConfig)(), n = (0, b.tryReadAuthConfig)(t);
		if (!n || !n.token && !n.refreshToken) throw new S.AccessTokenMissingError();
		if (oe(n, e?.expirationBufferMs)) return n.token;
		if (!n.refreshToken) throw (0, b.writeAuthConfig)(t, {}), new S.RefreshAccessTokenFailedError(`No refresh token available`);
		try {
			let e = await (0, ie.refreshTokenRequest)({ refresh_token: n.refreshToken }), [r, i] = await (0, ie.processTokenResponse)(e);
			if (r || !i) throw (0, b.writeAuthConfig)(t, {}), new S.RefreshAccessTokenFailedError(r);
			let a = {
				token: i.access_token,
				expiresAt: Math.floor(Date.now() / 1e3) + i.expires_in,
				refreshToken: i.refresh_token
			};
			return (0, b.writeAuthConfig)(t, a), a.token;
		} catch (e) {
			throw (0, b.writeAuthConfig)(t, {}), e instanceof S.AccessTokenMissingError || e instanceof S.RefreshAccessTokenFailedError ? e : new S.RefreshAccessTokenFailedError(e);
		}
	}
	function oe(e, t = 0) {
		if (!e.token) return !1;
		if (typeof e.expiresAt != `number`) return !0;
		let n = Math.floor(Date.now() / 1e3), r = t / 1e3;
		return e.expiresAt >= n + r;
	}
	let se = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
	function ce(e, t) {
		if (!se.test(e)) throw new x.VercelOidcTokenError(`Failed to refresh OIDC token: ${JSON.stringify(e)} is not a valid ${t} ID or name. Try re-linking your project with \`vc link\``);
	}
	async function le(e, t) {
		ce(e, `project`), t && ce(t, `team`);
		let n = [
			`project`,
			`token`,
			e,
			`--format=json`
		];
		t && n.push(`--scope`, t);
		try {
			let { stdout: e } = await (0, ne.execVercelCli)(n), t;
			if (typeof e != `string`) throw new x.VercelOidcTokenError("Failed to refresh OIDC token: `vercel project token` did not return stdout");
			try {
				t = JSON.parse(e);
			} catch {
				throw new x.VercelOidcTokenError("Failed to refresh OIDC token: `vercel project token` returned invalid JSON: " + e);
			}
			return C(t), t;
		} catch (e) {
			if (e instanceof x.VercelOidcTokenError) throw e;
			let t = e instanceof Error ? e.message : ``, n = e instanceof ne.VercelCliError ? e.stderr?.trim() : void 0;
			throw n && !t.includes(n) && (t = `${t}
${n}`.trim()), new x.VercelOidcTokenError(t ? `Failed to refresh OIDC token with the Vercel CLI: ${t}` : `Failed to refresh OIDC token with the Vercel CLI`);
		}
	}
	async function ue(e, t, n) {
		let r = `https://api.vercel.com/v1/projects/${t}/token?source=vercel-oidc-refresh${n ? `&teamId=${n}` : ``}`, i = await fetch(r, {
			method: `POST`,
			headers: { Authorization: `Bearer ${e}` }
		});
		if (!i.ok) throw new x.VercelOidcTokenError(`Failed to refresh OIDC token: ${i.statusText}`);
		let a = await i.json();
		return C(a), a;
	}
	function C(e) {
		if (!e || typeof e != `object`) throw TypeError(`Vercel OIDC token is malformed. Expected an object.`);
		if (!(`token` in e) || typeof e.token != `string`) throw TypeError(`Vercel OIDC token is malformed. Expected a string-valued token property.`);
	}
	function de() {
		let e = (0, re.findRootDir)();
		if (!e) throw new x.VercelOidcTokenError("Unable to find project root directory. Have you linked your project with `vc link?`");
		let t = v.join(e, `.vercel`, `project.json`);
		if (!y.existsSync(t)) throw new x.VercelOidcTokenError("project.json not found, have you linked your project with `vc link?`");
		let n = JSON.parse(y.readFileSync(t, `utf8`));
		if (typeof n.projectId != `string` && typeof n.orgId != `string`) throw TypeError("Expected a string-valued projectId property. Try running `vc link` to re-link your project.");
		return {
			projectId: n.projectId,
			teamId: n.orgId
		};
	}
	function fe(e, t) {
		let n = (0, re.getUserDataDir)();
		if (!n) throw new x.VercelOidcTokenError(`Unable to find user data directory. Please reach out to Vercel support.`);
		let r = v.join(n, `com.vercel.token`, `${t}.json`), i = JSON.stringify(e);
		y.mkdirSync(v.dirname(r), {
			mode: 504,
			recursive: !0
		}), y.writeFileSync(r, i), y.chmodSync(r, 432);
	}
	function pe(e) {
		let t = (0, re.getUserDataDir)();
		if (!t) throw new x.VercelOidcTokenError(`Unable to find user data directory. Please reach out to Vercel support.`);
		let n = v.join(t, `com.vercel.token`, `${e}.json`);
		if (!y.existsSync(n)) return null;
		let r = JSON.parse(y.readFileSync(n, `utf8`));
		return C(r), r;
	}
	function me(e) {
		let t = e.split(`.`);
		if (t.length !== 3) throw new x.VercelOidcTokenError(`Invalid token.`);
		let n = t[1].replace(/-/g, `+`).replace(/_/g, `/`), r = n.padEnd(n.length + (4 - n.length % 4) % 4, `=`);
		return JSON.parse(Buffer.from(r, `base64`).toString(`utf8`));
	}
	function w(e, t = 0) {
		return e.exp * 1e3 < Date.now() + t;
	}
}));
export { a, c };
