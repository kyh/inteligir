import { c as c$1, p } from "./eve7.mjs";
import { U } from "./eve76.mjs";
import { n as n$1, t } from "./eve56.mjs";
var n = c$1(((t, n) => {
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
	}) : n, e)), ee = (e) => d(i({}, `__esModule`, { value: !0 }), e), te = l({ "../../node_modules/.pnpm/os-paths@4.4.0/node_modules/os-paths/src/lib/index.js"(t, n) {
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
	} }), ne = l({ "../../node_modules/.pnpm/xdg-portable@7.3.0/node_modules/xdg-portable/src/lib/index.js"(t, n) {
		var r = p(`path`), i = te(), a = () => {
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
	} }), re = l({ "../../node_modules/.pnpm/xdg-app-paths@5.1.0/node_modules/xdg-app-paths/index.js"(t, n) {
		var r = p(`path`), i = p(`os`), a = ne(), o = /^win/i.test(process.platform);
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
	} }), ie = {};
	u(ie, {
		CRED_STORAGE_CONFIG_VALUES: () => p$4,
		CRED_STORAGE_VALUES: () => ae,
		DEFAULT_CRED_STORAGE: () => oe,
		authConfigHasUsableTokenData: () => Ko,
		authConfigSchema: () => oo,
		credStorageSchema: () => io,
		defaultAuthConfig: () => So,
		defaultGlobalConfig: () => bo,
		deleteAuthConfig: () => Bo,
		deleteAuthConfigFile: () => zo,
		getAuthConfigFilePath: () => $,
		getCachePath: () => go,
		getConfigFilePath: () => vo,
		getDataPath: () => ho,
		getDefaultAuthConfig: () => xo,
		getGlobalPathConfig: () => _o,
		getLikelyEffectiveCredStorage: () => Yo,
		globalConfigSchema: () => ao,
		guidanceConfigSchema: () => no,
		parseAuthConfig: () => To,
		parseAuthFileConfig: () => Eo,
		parseGlobalConfig: () => wo,
		readAuthConfig: () => Fo,
		readAuthConfigFile: () => No,
		readAuthFileConfig: () => Po,
		readConfigFile: () => ko,
		readGlobalConfigFile: () => jo,
		telemetryConfigSchema: () => to,
		tryReadAuthConfig: () => Io,
		updatesConfigSchema: () => ro,
		writeAuthConfig: () => Ro,
		writeAuthConfigFile: () => Lo,
		writeConfigFile: () => Ao,
		writeGlobalConfigFile: () => Mo
	}), n.exports = ee(ie);
	var p$4 = [
		`auto`,
		`file`,
		`keyring`
	], ae = p$4.filter((e) => e !== `auto`), oe = `file`;
	Object.freeze({ status: `aborted` });
	function m(e, t, n) {
		function r(n, r) {
			var i;
			Object.defineProperty(n, "_zod", {
				value: n._zod ?? {},
				enumerable: !1
			}), (i = n._zod).traits ?? (i.traits = /* @__PURE__ */ new Set()), n._zod.traits.add(e), t(n, r);
			for (let e in o.prototype) e in n || Object.defineProperty(n, e, { value: o.prototype[e].bind(n) });
			n._zod.constr = o, n._zod.def = r;
		}
		let i = n?.Parent ?? Object;
		class a extends i {}
		Object.defineProperty(a, "name", { value: e });
		function o(e) {
			var t;
			let i = n?.Parent ? new a() : this;
			r(i, e), (t = i._zod).deferred ?? (t.deferred = []);
			for (let e of i._zod.deferred) e();
			return i;
		}
		return Object.defineProperty(o, "init", { value: r }), Object.defineProperty(o, Symbol.hasInstance, { value: (t) => n?.Parent && t instanceof n.Parent ? !0 : t?._zod?.traits?.has(e) }), Object.defineProperty(o, "name", { value: e }), o;
	}
	var h = class extends Error {
		constructor() {
			super(`Encountered Promise during synchronous parse. Use .parseAsync() instead.`);
		}
	}, se = class extends Error {
		constructor(e) {
			super(`Encountered unidirectional transform during encode: ${e}`), this.name = `ZodEncodeError`;
		}
	}, ce = {};
	function g(e) {
		return e && Object.assign(ce, e), ce;
	}
	var _ = {};
	u(_, {
		BIGINT_FORMAT_RANGES: () => Fe,
		Class: () => Qe,
		NUMBER_FORMAT_RANGES: () => Pe,
		aborted: () => A,
		allowsEval: () => Te,
		assert: () => pe,
		assertEqual: () => le,
		assertIs: () => de,
		assertNever: () => fe,
		assertNotEqual: () => ue,
		assignProp: () => C,
		base64ToUint8Array: () => Ke,
		base64urlToUint8Array: () => Je,
		cached: () => y,
		captureStackTrace: () => we,
		cleanEnum: () => Ge,
		cleanRegex: () => x,
		clone: () => O,
		cloneDef: () => ye,
		createTransparentProxy: () => je,
		defineLazy: () => S,
		esc: () => Ce,
		escapeRegex: () => D,
		extend: () => Re,
		finalizeIssue: () => M,
		floatSafeRemainder: () => ge,
		getElementAtPath: () => be,
		getEnumValues: () => me,
		getLengthableOrigin: () => N,
		getParsedType: () => Oe,
		getSizableOrigin: () => We,
		hexToUint8Array: () => Xe,
		isObject: () => T,
		isPlainObject: () => E,
		issue: () => P,
		joinValues: () => he,
		jsonStringifyReplacer: () => v,
		merge: () => Be,
		mergeDefs: () => w,
		normalizeParams: () => k,
		nullish: () => b,
		numKeys: () => De,
		objectClone: () => ve,
		omit: () => Le,
		optionalKeys: () => Ne,
		partial: () => Ve,
		pick: () => Ie,
		prefixIssues: () => Ue,
		primitiveTypes: () => Ae,
		promiseAllObject: () => xe,
		propertyKeyTypes: () => ke,
		randomString: () => Se,
		required: () => He,
		safeExtend: () => ze,
		shallowClone: () => Ee,
		stringifyPrimitive: () => Me,
		uint8ArrayToBase64: () => qe,
		uint8ArrayToBase64url: () => Ye,
		uint8ArrayToHex: () => Ze,
		unwrapMessage: () => j
	});
	function le(e) {
		return e;
	}
	function ue(e) {
		return e;
	}
	function de(e) {}
	function fe(e) {
		throw Error();
	}
	function pe(e) {}
	function me(e) {
		let t = Object.values(e).filter((e) => typeof e == `number`);
		return Object.entries(e).filter(([e, n]) => t.indexOf(+e) === -1).map(([e, t]) => t);
	}
	function he(e, t = `|`) {
		return e.map((e) => Me(e)).join(t);
	}
	function v(e, t) {
		return typeof t == `bigint` ? t.toString() : t;
	}
	function y(e) {
		return { get value() {
			{
				let t = e();
				return Object.defineProperty(this, "value", { value: t }), t;
			}
		} };
	}
	function b(e) {
		return e == null;
	}
	function x(e) {
		let t = +!!e.startsWith(`^`), n = e.endsWith(`$`) ? e.length - 1 : e.length;
		return e.slice(t, n);
	}
	function ge(e, t) {
		let n = (e.toString().split(`.`)[1] || ``).length, r = t.toString(), i = (r.split(`.`)[1] || ``).length;
		if (i === 0 && /\d?e-\d?/.test(r)) {
			let e = r.match(/\d?e-(\d?)/);
			e?.[1] && (i = Number.parseInt(e[1]));
		}
		let a = n > i ? n : i;
		return Number.parseInt(e.toFixed(a).replace(`.`, ``)) % Number.parseInt(t.toFixed(a).replace(`.`, ``)) / 10 ** a;
	}
	var _e = Symbol(`evaluating`);
	function S(e, t, n) {
		let r;
		Object.defineProperty(e, t, {
			get() {
				if (r !== _e) return r === void 0 && (r = _e, r = n()), r;
			},
			set(n) {
				Object.defineProperty(e, t, { value: n });
			},
			configurable: !0
		});
	}
	function ve(e) {
		return Object.create(Object.getPrototypeOf(e), Object.getOwnPropertyDescriptors(e));
	}
	function C(e, t, n) {
		Object.defineProperty(e, t, {
			value: n,
			writable: !0,
			enumerable: !0,
			configurable: !0
		});
	}
	function w(...e) {
		let t = {};
		for (let n of e) {
			let e = Object.getOwnPropertyDescriptors(n);
			Object.assign(t, e);
		}
		return Object.defineProperties({}, t);
	}
	function ye(e) {
		return w(e._zod.def);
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
	var we = `captureStackTrace` in Error ? Error.captureStackTrace : (...e) => {};
	function T(e) {
		return typeof e == `object` && !!e && !Array.isArray(e);
	}
	var Te = y(() => {
		if (typeof navigator < `u` && navigator?.userAgent?.includes(`Cloudflare`)) return !1;
		try {
			return Function(``), !0;
		} catch {
			return !1;
		}
	});
	function E(e) {
		if (T(e) === !1) return !1;
		let t = e.constructor;
		if (t === void 0) return !0;
		let n = t.prototype;
		return T(n) !== !1 && Object.prototype.hasOwnProperty.call(n, `isPrototypeOf`) !== !1;
	}
	function Ee(e) {
		return E(e) ? { ...e } : Array.isArray(e) ? [...e] : e;
	}
	function De(e) {
		let t = 0;
		for (let n in e) Object.prototype.hasOwnProperty.call(e, n) && t++;
		return t;
	}
	var Oe = (e) => {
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
	}, ke = /* @__PURE__ */ new Set([
		`string`,
		`number`,
		`symbol`
	]), Ae = /* @__PURE__ */ new Set([
		`string`,
		`number`,
		`bigint`,
		`boolean`,
		`symbol`,
		`undefined`
	]);
	function D(e) {
		return e.replace(/[.*+?^${}()|[\]\\]/g, `\\$&`);
	}
	function O(e, t, n) {
		let r = new e._zod.constr(t ?? e._zod.def);
		return (!t || n?.parent) && (r._zod.parent = e), r;
	}
	function k(e) {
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
	function je(e) {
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
	function Me(e) {
		return typeof e == `bigint` ? e.toString() + `n` : typeof e == `string` ? `"${e}"` : `${e}`;
	}
	function Ne(e) {
		return Object.keys(e).filter((t) => e[t]._zod.optin === `optional` && e[t]._zod.optout === `optional`);
	}
	var Pe = {
		safeint: [-(2 ** 53 - 1), 2 ** 53 - 1],
		int32: [-2147483648, 2147483647],
		uint32: [0, 4294967295],
		float32: [-34028234663852886e22, 34028234663852886e22],
		float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
	}, Fe = {
		int64: [BigInt(`-9223372036854775808`), BigInt(`9223372036854775807`)],
		uint64: [BigInt(0), BigInt(`18446744073709551615`)]
	};
	function Ie(e, t) {
		let n = e._zod.def;
		return O(e, w(e._zod.def, {
			get shape() {
				let e = {};
				for (let r in t) {
					if (!(r in n.shape)) throw Error(`Unrecognized key: "${r}"`);
					t[r] && (e[r] = n.shape[r]);
				}
				return C(this, `shape`, e), e;
			},
			checks: []
		}));
	}
	function Le(e, t) {
		let n = e._zod.def;
		return O(e, w(e._zod.def, {
			get shape() {
				let r = { ...e._zod.def.shape };
				for (let e in t) {
					if (!(e in n.shape)) throw Error(`Unrecognized key: "${e}"`);
					t[e] && delete r[e];
				}
				return C(this, `shape`, r), r;
			},
			checks: []
		}));
	}
	function Re(e, t) {
		if (!E(t)) throw Error(`Invalid input to extend: expected a plain object`);
		let n = e._zod.def.checks;
		if (n && n.length > 0) throw Error("Object schemas containing refinements cannot be extended. Use `.safeExtend()` instead.");
		return O(e, w(e._zod.def, {
			get shape() {
				let n = {
					...e._zod.def.shape,
					...t
				};
				return C(this, `shape`, n), n;
			},
			checks: []
		}));
	}
	function ze(e, t) {
		if (!E(t)) throw Error(`Invalid input to safeExtend: expected a plain object`);
		return O(e, {
			...e._zod.def,
			get shape() {
				let n = {
					...e._zod.def.shape,
					...t
				};
				return C(this, `shape`, n), n;
			},
			checks: e._zod.def.checks
		});
	}
	function Be(e, t) {
		return O(e, w(e._zod.def, {
			get shape() {
				let n = {
					...e._zod.def.shape,
					...t._zod.def.shape
				};
				return C(this, `shape`, n), n;
			},
			get catchall() {
				return t._zod.def.catchall;
			},
			checks: []
		}));
	}
	function Ve(e, t, n) {
		return O(t, w(t._zod.def, {
			get shape() {
				let r = t._zod.def.shape, i = { ...r };
				if (n) for (let t in n) {
					if (!(t in r)) throw Error(`Unrecognized key: "${t}"`);
					n[t] && (i[t] = e ? new e({
						type: `optional`,
						innerType: r[t]
					}) : r[t]);
				}
				else for (let t in r) i[t] = e ? new e({
					type: `optional`,
					innerType: r[t]
				}) : r[t];
				return C(this, `shape`, i), i;
			},
			checks: []
		}));
	}
	function He(e, t, n) {
		return O(t, w(t._zod.def, {
			get shape() {
				let r = t._zod.def.shape, i = { ...r };
				if (n) for (let t in n) {
					if (!(t in i)) throw Error(`Unrecognized key: "${t}"`);
					n[t] && (i[t] = new e({
						type: `nonoptional`,
						innerType: r[t]
					}));
				}
				else for (let t in r) i[t] = new e({
					type: `nonoptional`,
					innerType: r[t]
				});
				return C(this, `shape`, i), i;
			},
			checks: []
		}));
	}
	function A(e, t = 0) {
		if (e.aborted === !0) return !0;
		for (let n = t; n < e.issues.length; n++) if (e.issues[n]?.continue !== !0) return !0;
		return !1;
	}
	function Ue(e, t) {
		return t.map((t) => {
			var n;
			return (n = t).path ?? (n.path = []), t.path.unshift(e), t;
		});
	}
	function j(e) {
		return typeof e == `string` ? e : e?.message;
	}
	function M(e, t, n) {
		let r = {
			...e,
			path: e.path ?? []
		};
		return e.message || (r.message = j(e.inst?._zod.def?.error?.(e)) ?? j(t?.error?.(e)) ?? j(n.customError?.(e)) ?? j(n.localeError?.(e)) ?? `Invalid input`), delete r.inst, delete r.continue, t?.reportInput || delete r.input, r;
	}
	function We(e) {
		return e instanceof Set ? `set` : e instanceof Map ? `map` : e instanceof File ? `file` : `unknown`;
	}
	function N(e) {
		return Array.isArray(e) ? `array` : typeof e == `string` ? `string` : `unknown`;
	}
	function P(...e) {
		let [t, n, r] = e;
		return typeof t == `string` ? {
			message: t,
			code: `custom`,
			input: n,
			inst: r
		} : { ...t };
	}
	function Ge(e) {
		return Object.entries(e).filter(([e, t]) => Number.isNaN(Number.parseInt(e, 10))).map((e) => e[1]);
	}
	function Ke(e) {
		let t = atob(e), n = new Uint8Array(t.length);
		for (let e = 0; e < t.length; e++) n[e] = t.charCodeAt(e);
		return n;
	}
	function qe(e) {
		let t = ``;
		for (let n = 0; n < e.length; n++) t += String.fromCharCode(e[n]);
		return btoa(t);
	}
	function Je(e) {
		let t = e.replace(/-/g, `+`).replace(/_/g, `/`);
		return Ke(t + `=`.repeat((4 - t.length % 4) % 4));
	}
	function Ye(e) {
		return qe(e).replace(/\+/g, `-`).replace(/\//g, `_`).replace(/=/g, ``);
	}
	function Xe(e) {
		let t = e.replace(/^0x/, ``);
		if (t.length % 2 != 0) throw Error(`Invalid hex string length`);
		let n = new Uint8Array(t.length / 2);
		for (let e = 0; e < t.length; e += 2) n[e / 2] = Number.parseInt(t.slice(e, e + 2), 16);
		return n;
	}
	function Ze(e) {
		return Array.from(e).map((e) => e.toString(16).padStart(2, `0`)).join(``);
	}
	var Qe = class {
		constructor(...e) {}
	}, $e = (e, t) => {
		e.name = `$ZodError`, Object.defineProperty(e, "_zod", {
			value: e._zod,
			enumerable: !1
		}), Object.defineProperty(e, "issues", {
			value: t,
			enumerable: !1
		}), e.message = JSON.stringify(t, v, 2), Object.defineProperty(e, "toString", {
			value: () => e.message,
			enumerable: !1
		});
	}, et = m(`$ZodError`, $e), tt = m(`$ZodError`, $e, { Parent: Error });
	function nt(e, t = (e) => e.message) {
		let n = {}, r = [];
		for (let i of e.issues) i.path.length > 0 ? (n[i.path[0]] = n[i.path[0]] || [], n[i.path[0]].push(t(i))) : r.push(t(i));
		return {
			formErrors: r,
			fieldErrors: n
		};
	}
	function rt(e, t) {
		let n = t || function(e) {
			return e.message;
		}, r = { _errors: [] }, i = (e) => {
			for (let t of e.issues) if (t.code === `invalid_union` && t.errors.length) t.errors.map((e) => i({ issues: e }));
			else if (t.code === `invalid_key`) i({ issues: t.issues });
			else if (t.code === `invalid_element`) i({ issues: t.issues });
			else if (t.path.length === 0) r._errors.push(n(t));
			else {
				let e = r, i = 0;
				for (; i < t.path.length;) {
					let r = t.path[i];
					i === t.path.length - 1 ? (e[r] = e[r] || { _errors: [] }, e[r]._errors.push(n(t))) : e[r] = e[r] || { _errors: [] }, e = e[r], i++;
				}
			}
		};
		return i(e), r;
	}
	var it = (e) => (t, n, r, i) => {
		let a = r ? Object.assign(r, { async: !1 }) : { async: !1 }, o = t._zod.run({
			value: n,
			issues: []
		}, a);
		if (o instanceof Promise) throw new h();
		if (o.issues.length) {
			let t = new ((i?.Err) ?? e)(o.issues.map((e) => M(e, a, g())));
			throw we(t, i?.callee), t;
		}
		return o.value;
	}, at = (e) => async (t, n, r, i) => {
		let a = r ? Object.assign(r, { async: !0 }) : { async: !0 }, o = t._zod.run({
			value: n,
			issues: []
		}, a);
		if (o instanceof Promise && (o = await o), o.issues.length) {
			let t = new ((i?.Err) ?? e)(o.issues.map((e) => M(e, a, g())));
			throw we(t, i?.callee), t;
		}
		return o.value;
	}, ot = (e) => (t, n, r) => {
		let i = r ? {
			...r,
			async: !1
		} : { async: !1 }, a = t._zod.run({
			value: n,
			issues: []
		}, i);
		if (a instanceof Promise) throw new h();
		return a.issues.length ? {
			success: !1,
			error: new (e ?? et)(a.issues.map((e) => M(e, i, g())))
		} : {
			success: !0,
			data: a.value
		};
	}, st = ot(tt), ct = (e) => async (t, n, r) => {
		let i = r ? Object.assign(r, { async: !0 }) : { async: !0 }, a = t._zod.run({
			value: n,
			issues: []
		}, i);
		return a instanceof Promise && (a = await a), a.issues.length ? {
			success: !1,
			error: new e(a.issues.map((e) => M(e, i, g())))
		} : {
			success: !0,
			data: a.value
		};
	}, lt = ct(tt), ut = (e) => (t, n, r) => {
		let i = r ? Object.assign(r, { direction: `backward` }) : { direction: `backward` };
		return it(e)(t, n, i);
	}, dt = (e) => (t, n, r) => it(e)(t, n, r), ft = (e) => async (t, n, r) => {
		let i = r ? Object.assign(r, { direction: `backward` }) : { direction: `backward` };
		return at(e)(t, n, i);
	}, pt = (e) => async (t, n, r) => at(e)(t, n, r), mt = (e) => (t, n, r) => {
		let i = r ? Object.assign(r, { direction: `backward` }) : { direction: `backward` };
		return ot(e)(t, n, i);
	}, ht = (e) => (t, n, r) => ot(e)(t, n, r), gt = (e) => async (t, n, r) => {
		let i = r ? Object.assign(r, { direction: `backward` }) : { direction: `backward` };
		return ct(e)(t, n, i);
	}, _t = (e) => async (t, n, r) => ct(e)(t, n, r), vt = /^[cC][^\s-]{8,}$/, yt = /^[0-9a-z]+$/, bt = /^[0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{26}$/, xt = /^[0-9a-vA-V]{20}$/, St = /^[A-Za-z0-9]{27}$/, Ct = /^[a-zA-Z0-9_-]{21}$/, wt = /^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/, Tt = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/, Et = (e) => e ? RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${e}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`) : /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/, Dt = /^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-\.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/, Ot = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
	function kt() {
		return new RegExp(Ot, `u`);
	}
	var At = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/, jt = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/, Mt = /^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/, Nt = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|::|([0-9a-fA-F]{1,4})?::([0-9a-fA-F]{1,4}:?){0,6})\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/, Pt = /^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/, Ft = /^[A-Za-z0-9_-]*$/, It = /^(?=.{1,253}\.?$)[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[-0-9a-zA-Z]{0,61}[0-9a-zA-Z])?)*\.?$/, Lt = /^\+(?:[0-9]){6,14}[0-9]$/, Rt = `(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))`, zt = RegExp(`^${Rt}$`);
	function Bt(e) {
		let t = `(?:[01]\\d|2[0-3]):[0-5]\\d`;
		return typeof e.precision == `number` ? e.precision === -1 ? `${t}` : e.precision === 0 ? `${t}:[0-5]\\d` : `${t}:[0-5]\\d\\.\\d{${e.precision}}` : `${t}(?::[0-5]\\d(?:\\.\\d+)?)?`;
	}
	function Vt(e) {
		return RegExp(`^${Bt(e)}$`);
	}
	function Ht(e) {
		let t = Bt({ precision: e.precision }), n = [`Z`];
		e.local && n.push(``), e.offset && n.push(`([+-](?:[01]\\d|2[0-3]):[0-5]\\d)`);
		let r = `${t}(?:${n.join(`|`)})`;
		return RegExp(`^${Rt}T(?:${r})$`);
	}
	var Ut = (e) => {
		let t = e ? `[\\s\\S]{${e?.minimum ?? 0},${e?.maximum ?? ``}}` : `[\\s\\S]*`;
		return RegExp(`^${t}$`);
	}, Wt = /^-?\d+$/, Gt = /^-?\d+(?:\.\d+)?/, Kt = /^(?:true|false)$/i, qt = /^[^A-Z]*$/, Jt = /^[^a-z]*$/, F = m(`$ZodCheck`, (e, t) => {
		var n;
		e._zod ??= {}, e._zod.def = t, (n = e._zod).onattach ?? (n.onattach = []);
	}), Yt = {
		number: `number`,
		bigint: `bigint`,
		object: `date`
	}, Xt = m(`$ZodCheckLessThan`, (e, t) => {
		F.init(e, t);
		let n = Yt[typeof t.value];
		e._zod.onattach.push((e) => {
			let n = e._zod.bag, r = (t.inclusive ? n.maximum : n.exclusiveMaximum) ?? 1 / 0;
			t.value < r && (t.inclusive ? n.maximum = t.value : n.exclusiveMaximum = t.value);
		}), e._zod.check = (r) => {
			(t.inclusive ? r.value <= t.value : r.value < t.value) || r.issues.push({
				origin: n,
				code: `too_big`,
				maximum: t.value,
				input: r.value,
				inclusive: t.inclusive,
				inst: e,
				continue: !t.abort
			});
		};
	}), Zt = m(`$ZodCheckGreaterThan`, (e, t) => {
		F.init(e, t);
		let n = Yt[typeof t.value];
		e._zod.onattach.push((e) => {
			let n = e._zod.bag, r = (t.inclusive ? n.minimum : n.exclusiveMinimum) ?? -1 / 0;
			t.value > r && (t.inclusive ? n.minimum = t.value : n.exclusiveMinimum = t.value);
		}), e._zod.check = (r) => {
			(t.inclusive ? r.value >= t.value : r.value > t.value) || r.issues.push({
				origin: n,
				code: `too_small`,
				minimum: t.value,
				input: r.value,
				inclusive: t.inclusive,
				inst: e,
				continue: !t.abort
			});
		};
	}), Qt = m(`$ZodCheckMultipleOf`, (e, t) => {
		F.init(e, t), e._zod.onattach.push((e) => {
			var n;
			(n = e._zod.bag).multipleOf ?? (n.multipleOf = t.value);
		}), e._zod.check = (n) => {
			if (typeof n.value != typeof t.value) throw Error(`Cannot mix number and bigint in multiple_of check.`);
			(typeof n.value == `bigint` ? n.value % t.value === BigInt(0) : ge(n.value, t.value) === 0) || n.issues.push({
				origin: typeof n.value,
				code: `not_multiple_of`,
				divisor: t.value,
				input: n.value,
				inst: e,
				continue: !t.abort
			});
		};
	}), $t = m(`$ZodCheckNumberFormat`, (e, t) => {
		F.init(e, t), t.format = t.format || `float64`;
		let n = t.format?.includes(`int`), r = n ? `int` : `number`, [i, a] = Pe[t.format];
		e._zod.onattach.push((e) => {
			let r = e._zod.bag;
			r.format = t.format, r.minimum = i, r.maximum = a, n && (r.pattern = Wt);
		}), e._zod.check = (o) => {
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
						continue: !t.abort
					}) : o.issues.push({
						input: s,
						code: `too_small`,
						minimum: -(2 ** 53 - 1),
						note: `Integers must be within the safe integer range.`,
						inst: e,
						origin: r,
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
				inst: e
			});
		};
	}), en = m(`$ZodCheckMaxLength`, (e, t) => {
		var n;
		F.init(e, t), (n = e._zod.def).when ?? (n.when = (e) => {
			let t = e.value;
			return !b(t) && t.length !== void 0;
		}), e._zod.onattach.push((e) => {
			let n = e._zod.bag.maximum ?? 1 / 0;
			t.maximum < n && (e._zod.bag.maximum = t.maximum);
		}), e._zod.check = (n) => {
			let r = n.value;
			if (r.length <= t.maximum) return;
			let i = N(r);
			n.issues.push({
				origin: i,
				code: `too_big`,
				maximum: t.maximum,
				inclusive: !0,
				input: r,
				inst: e,
				continue: !t.abort
			});
		};
	}), tn = m(`$ZodCheckMinLength`, (e, t) => {
		var n;
		F.init(e, t), (n = e._zod.def).when ?? (n.when = (e) => {
			let t = e.value;
			return !b(t) && t.length !== void 0;
		}), e._zod.onattach.push((e) => {
			let n = e._zod.bag.minimum ?? -1 / 0;
			t.minimum > n && (e._zod.bag.minimum = t.minimum);
		}), e._zod.check = (n) => {
			let r = n.value;
			if (r.length >= t.minimum) return;
			let i = N(r);
			n.issues.push({
				origin: i,
				code: `too_small`,
				minimum: t.minimum,
				inclusive: !0,
				input: r,
				inst: e,
				continue: !t.abort
			});
		};
	}), nn = m(`$ZodCheckLengthEquals`, (e, t) => {
		var n;
		F.init(e, t), (n = e._zod.def).when ?? (n.when = (e) => {
			let t = e.value;
			return !b(t) && t.length !== void 0;
		}), e._zod.onattach.push((e) => {
			let n = e._zod.bag;
			n.minimum = t.length, n.maximum = t.length, n.length = t.length;
		}), e._zod.check = (n) => {
			let r = n.value, i = r.length;
			if (i === t.length) return;
			let a = N(r), o = i > t.length;
			n.issues.push({
				origin: a,
				...o ? {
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
	}), I = m(`$ZodCheckStringFormat`, (e, t) => {
		var n, r;
		F.init(e, t), e._zod.onattach.push((e) => {
			let n = e._zod.bag;
			n.format = t.format, t.pattern && (n.patterns ??= /* @__PURE__ */ new Set(), n.patterns.add(t.pattern));
		}), t.pattern ? (n = e._zod).check ?? (n.check = (n) => {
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
	}), rn = m(`$ZodCheckRegex`, (e, t) => {
		I.init(e, t), e._zod.check = (n) => {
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
	}), an = m(`$ZodCheckLowerCase`, (e, t) => {
		t.pattern ??= qt, I.init(e, t);
	}), on = m(`$ZodCheckUpperCase`, (e, t) => {
		t.pattern ??= Jt, I.init(e, t);
	}), sn = m(`$ZodCheckIncludes`, (e, t) => {
		F.init(e, t);
		let n = D(t.includes), r = new RegExp(typeof t.position == `number` ? `^.{${t.position}}${n}` : n);
		t.pattern = r, e._zod.onattach.push((e) => {
			let t = e._zod.bag;
			t.patterns ??= /* @__PURE__ */ new Set(), t.patterns.add(r);
		}), e._zod.check = (n) => {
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
	}), cn = m(`$ZodCheckStartsWith`, (e, t) => {
		F.init(e, t);
		let n = RegExp(`^${D(t.prefix)}.*`);
		t.pattern ??= n, e._zod.onattach.push((e) => {
			let t = e._zod.bag;
			t.patterns ??= /* @__PURE__ */ new Set(), t.patterns.add(n);
		}), e._zod.check = (n) => {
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
	}), ln = m(`$ZodCheckEndsWith`, (e, t) => {
		F.init(e, t);
		let n = RegExp(`.*${D(t.suffix)}$`);
		t.pattern ??= n, e._zod.onattach.push((e) => {
			let t = e._zod.bag;
			t.patterns ??= /* @__PURE__ */ new Set(), t.patterns.add(n);
		}), e._zod.check = (n) => {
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
	}), un = m(`$ZodCheckOverwrite`, (e, t) => {
		F.init(e, t), e._zod.check = (e) => {
			e.value = t.tx(e.value);
		};
	}), dn = class {
		constructor(e = []) {
			this.content = [], this.indent = 0, this && (this.args = e);
		}
		indented(e) {
			this.indent += 1, e(this), --this.indent;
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
			let e = Function, t = this?.args, n = [...(this?.content ?? [``]).map((e) => `  ${e}`)];
			return new e(...t, n.join(`
`));
		}
	}, fn = {
		major: 4,
		minor: 1,
		patch: 11
	}, L = m(`$ZodType`, (e, t) => {
		var n;
		e ??= {}, e._zod.def = t, e._zod.bag = e._zod.bag || {}, e._zod.version = fn;
		let r = [...e._zod.def.checks ?? []];
		e._zod.traits.has(`$ZodCheck`) && r.unshift(e);
		for (let t of r) for (let n of t._zod.onattach) n(e);
		if (r.length === 0) (n = e._zod).deferred ?? (n.deferred = []), e._zod.deferred?.push(() => {
			e._zod.run = e._zod.parse;
		});
		else {
			let t = (e, t, n) => {
				let r = A(e), i;
				for (let a of t) {
					if (a._zod.def.when) {
						if (!a._zod.def.when(e)) continue;
					} else if (r) continue;
					let t = e.issues.length, o = a._zod.check(e);
					if (o instanceof Promise && n?.async === !1) throw new h();
					if (i || o instanceof Promise) i = (i ?? Promise.resolve()).then(async () => {
						await o, e.issues.length !== t && (r ||= A(e, t));
					});
					else {
						if (e.issues.length === t) continue;
						r ||= A(e, t);
					}
				}
				return i ? i.then(() => e) : e;
			}, n = (n, i, a) => {
				if (A(n)) return n.aborted = !0, n;
				let o = t(i, r, a);
				if (o instanceof Promise) {
					if (a.async === !1) throw new h();
					return o.then((t) => e._zod.parse(t, a));
				}
				return e._zod.parse(o, a);
			};
			e._zod.run = (i, a) => {
				if (a.skipChecks) return e._zod.parse(i, a);
				if (a.direction === `backward`) {
					let t = e._zod.parse({
						value: i.value,
						issues: []
					}, {
						...a,
						skipChecks: !0
					});
					return t instanceof Promise ? t.then((e) => n(e, i, a)) : n(t, i, a);
				}
				let o = e._zod.parse(i, a);
				if (o instanceof Promise) {
					if (a.async === !1) throw new h();
					return o.then((e) => t(e, r, a));
				}
				return t(o, r, a);
			};
		}
		e[`~standard`] = {
			validate: (t) => {
				try {
					let n = st(e, t);
					return n.success ? { value: n.data } : { issues: n.error?.issues };
				} catch {
					return lt(e, t).then((e) => e.success ? { value: e.data } : { issues: e.error?.issues });
				}
			},
			vendor: `zod`,
			version: 1
		};
	}), pn = m(`$ZodString`, (e, t) => {
		L.init(e, t), e._zod.pattern = [...e?._zod.bag?.patterns ?? []].pop() ?? Ut(e._zod.bag), e._zod.parse = (n, r) => {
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
	}), R = m(`$ZodStringFormat`, (e, t) => {
		I.init(e, t), pn.init(e, t);
	}), mn = m(`$ZodGUID`, (e, t) => {
		t.pattern ??= Tt, R.init(e, t);
	}), hn = m(`$ZodUUID`, (e, t) => {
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
			t.pattern ??= Et(e);
		} else t.pattern ??= Et();
		R.init(e, t);
	}), gn = m(`$ZodEmail`, (e, t) => {
		t.pattern ??= Dt, R.init(e, t);
	}), _n = m(`$ZodURL`, (e, t) => {
		R.init(e, t), e._zod.check = (n) => {
			try {
				let r = n.value.trim(), i = new URL(r);
				t.hostname && (t.hostname.lastIndex = 0, t.hostname.test(i.hostname) || n.issues.push({
					code: `invalid_format`,
					format: `url`,
					note: `Invalid hostname`,
					pattern: It.source,
					input: n.value,
					inst: e,
					continue: !t.abort
				})), t.protocol && (t.protocol.lastIndex = 0, t.protocol.test(i.protocol.endsWith(`:`) ? i.protocol.slice(0, -1) : i.protocol) || n.issues.push({
					code: `invalid_format`,
					format: `url`,
					note: `Invalid protocol`,
					pattern: t.protocol.source,
					input: n.value,
					inst: e,
					continue: !t.abort
				})), n.value = t.normalize ? i.href : r;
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
	}), vn = m(`$ZodEmoji`, (e, t) => {
		t.pattern ??= kt(), R.init(e, t);
	}), yn = m(`$ZodNanoID`, (e, t) => {
		t.pattern ??= Ct, R.init(e, t);
	}), bn = m(`$ZodCUID`, (e, t) => {
		t.pattern ??= vt, R.init(e, t);
	}), xn = m(`$ZodCUID2`, (e, t) => {
		t.pattern ??= yt, R.init(e, t);
	}), Sn = m(`$ZodULID`, (e, t) => {
		t.pattern ??= bt, R.init(e, t);
	}), Cn = m(`$ZodXID`, (e, t) => {
		t.pattern ??= xt, R.init(e, t);
	}), wn = m(`$ZodKSUID`, (e, t) => {
		t.pattern ??= St, R.init(e, t);
	}), Tn = m(`$ZodISODateTime`, (e, t) => {
		t.pattern ??= Ht(t), R.init(e, t);
	}), En = m(`$ZodISODate`, (e, t) => {
		t.pattern ??= zt, R.init(e, t);
	}), Dn = m(`$ZodISOTime`, (e, t) => {
		t.pattern ??= Vt(t), R.init(e, t);
	}), On = m(`$ZodISODuration`, (e, t) => {
		t.pattern ??= wt, R.init(e, t);
	}), kn = m(`$ZodIPv4`, (e, t) => {
		t.pattern ??= At, R.init(e, t), e._zod.onattach.push((e) => {
			let t = e._zod.bag;
			t.format = `ipv4`;
		});
	}), An = m(`$ZodIPv6`, (e, t) => {
		t.pattern ??= jt, R.init(e, t), e._zod.onattach.push((e) => {
			let t = e._zod.bag;
			t.format = `ipv6`;
		}), e._zod.check = (n) => {
			try {
				new URL(`http://[${n.value}]`);
			} catch {
				n.issues.push({
					code: `invalid_format`,
					format: `ipv6`,
					input: n.value,
					inst: e,
					continue: !t.abort
				});
			}
		};
	}), jn = m(`$ZodCIDRv4`, (e, t) => {
		t.pattern ??= Mt, R.init(e, t);
	}), Mn = m(`$ZodCIDRv6`, (e, t) => {
		t.pattern ??= Nt, R.init(e, t), e._zod.check = (n) => {
			let r = n.value.split(`/`);
			try {
				if (r.length !== 2) throw Error();
				let [e, t] = r;
				if (!t) throw Error();
				let n = Number(t);
				if (`${n}` !== t || n < 0 || n > 128) throw Error();
				new URL(`http://[${e}]`);
			} catch {
				n.issues.push({
					code: `invalid_format`,
					format: `cidrv6`,
					input: n.value,
					inst: e,
					continue: !t.abort
				});
			}
		};
	});
	function Nn(e) {
		if (e === ``) return !0;
		if (e.length % 4 != 0) return !1;
		try {
			return atob(e), !0;
		} catch {
			return !1;
		}
	}
	var Pn = m(`$ZodBase64`, (e, t) => {
		t.pattern ??= Pt, R.init(e, t), e._zod.onattach.push((e) => {
			e._zod.bag.contentEncoding = `base64`;
		}), e._zod.check = (n) => {
			Nn(n.value) || n.issues.push({
				code: `invalid_format`,
				format: `base64`,
				input: n.value,
				inst: e,
				continue: !t.abort
			});
		};
	});
	function Fn(e) {
		if (!Ft.test(e)) return !1;
		let t = e.replace(/[-_]/g, (e) => e === `-` ? `+` : `/`);
		return Nn(t.padEnd(Math.ceil(t.length / 4) * 4, `=`));
	}
	var In = m(`$ZodBase64URL`, (e, t) => {
		t.pattern ??= Ft, R.init(e, t), e._zod.onattach.push((e) => {
			e._zod.bag.contentEncoding = `base64url`;
		}), e._zod.check = (n) => {
			Fn(n.value) || n.issues.push({
				code: `invalid_format`,
				format: `base64url`,
				input: n.value,
				inst: e,
				continue: !t.abort
			});
		};
	}), Ln = m(`$ZodE164`, (e, t) => {
		t.pattern ??= Lt, R.init(e, t);
	});
	function Rn(e, t = null) {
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
	var zn = m(`$ZodJWT`, (e, t) => {
		R.init(e, t), e._zod.check = (n) => {
			Rn(n.value, t.alg) || n.issues.push({
				code: `invalid_format`,
				format: `jwt`,
				input: n.value,
				inst: e,
				continue: !t.abort
			});
		};
	}), Bn = m(`$ZodNumber`, (e, t) => {
		L.init(e, t), e._zod.pattern = e._zod.bag.pattern ?? Gt, e._zod.parse = (n, r) => {
			if (t.coerce) try {
				n.value = Number(n.value);
			} catch {}
			let i = n.value;
			if (typeof i == `number` && !Number.isNaN(i) && Number.isFinite(i)) return n;
			let a = typeof i == `number` ? Number.isNaN(i) ? `NaN` : Number.isFinite(i) ? void 0 : `Infinity` : void 0;
			return n.issues.push({
				expected: `number`,
				code: `invalid_type`,
				input: i,
				inst: e,
				...a ? { received: a } : {}
			}), n;
		};
	}), Vn = m(`$ZodNumber`, (e, t) => {
		$t.init(e, t), Bn.init(e, t);
	}), Hn = m(`$ZodBoolean`, (e, t) => {
		L.init(e, t), e._zod.pattern = Kt, e._zod.parse = (n, r) => {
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
	}), Un = m(`$ZodUnknown`, (e, t) => {
		L.init(e, t), e._zod.parse = (e) => e;
	}), Wn = m(`$ZodNever`, (e, t) => {
		L.init(e, t), e._zod.parse = (t, n) => (t.issues.push({
			expected: `never`,
			code: `invalid_type`,
			input: t.value,
			inst: e
		}), t);
	});
	function Gn(e, t, n) {
		e.issues.length && t.issues.push(...Ue(n, e.issues)), t.value[n] = e.value;
	}
	var Kn = m(`$ZodArray`, (e, t) => {
		L.init(e, t), e._zod.parse = (n, r) => {
			let i = n.value;
			if (!Array.isArray(i)) return n.issues.push({
				expected: `array`,
				code: `invalid_type`,
				input: i,
				inst: e
			}), n;
			n.value = Array(i.length);
			let a = [];
			for (let e = 0; e < i.length; e++) {
				let o = i[e], s = t.element._zod.run({
					value: o,
					issues: []
				}, r);
				s instanceof Promise ? a.push(s.then((t) => Gn(t, n, e))) : Gn(s, n, e);
			}
			return a.length ? Promise.all(a).then(() => n) : n;
		};
	});
	function z(e, t, n, r) {
		e.issues.length && t.issues.push(...Ue(n, e.issues)), e.value === void 0 ? n in r && (t.value[n] = void 0) : t.value[n] = e.value;
	}
	function qn(e) {
		let t = Object.keys(e.shape);
		for (let n of t) if (!e.shape?.[n]?._zod?.traits?.has(`$ZodType`)) throw Error(`Invalid element at key "${n}": expected a Zod schema`);
		let n = Ne(e.shape);
		return {
			...e,
			keys: t,
			keySet: new Set(t),
			numKeys: t.length,
			optionalKeys: new Set(n)
		};
	}
	function Jn(e, t, n, r, i, a) {
		let o = [], s = i.keySet, c = i.catchall._zod, l = c.def.type;
		for (let i of Object.keys(t)) {
			if (s.has(i)) continue;
			if (l === `never`) {
				o.push(i);
				continue;
			}
			let a = c.run({
				value: t[i],
				issues: []
			}, r);
			a instanceof Promise ? e.push(a.then((e) => z(e, n, i, t))) : z(a, n, i, t);
		}
		return o.length && n.issues.push({
			code: `unrecognized_keys`,
			keys: o,
			input: t,
			inst: a
		}), e.length ? Promise.all(e).then(() => n) : n;
	}
	var Yn = m(`$ZodObject`, (e, t) => {
		if (L.init(e, t), !Object.getOwnPropertyDescriptor(t, `shape`)?.get) {
			let e = t.shape;
			Object.defineProperty(t, "shape", { get: () => {
				let n = { ...e };
				return Object.defineProperty(t, "shape", { value: n }), n;
			} });
		}
		let n = y(() => qn(t));
		S(e._zod, `propValues`, () => {
			let e = t.shape, n = {};
			for (let t in e) {
				let r = e[t]._zod;
				if (r.values) {
					n[t] ?? (n[t] = /* @__PURE__ */ new Set());
					for (let e of r.values) n[t].add(e);
				}
			}
			return n;
		});
		let r = T, i = t.catchall, a;
		e._zod.parse = (t, o) => {
			a ??= n.value;
			let s = t.value;
			if (!r(s)) return t.issues.push({
				expected: `object`,
				code: `invalid_type`,
				input: s,
				inst: e
			}), t;
			t.value = {};
			let c = [], l = a.shape;
			for (let e of a.keys) {
				let n = l[e]._zod.run({
					value: s[e],
					issues: []
				}, o);
				n instanceof Promise ? c.push(n.then((n) => z(n, t, e, s))) : z(n, t, e, s);
			}
			return i ? Jn(c, s, t, o, n.value, e) : c.length ? Promise.all(c).then(() => t) : t;
		};
	}), Xn = m(`$ZodObjectJIT`, (e, t) => {
		Yn.init(e, t);
		let n = e._zod.parse, r = y(() => qn(t)), i = (e) => {
			let t = new dn([
				`shape`,
				`payload`,
				`ctx`
			]), n = r.value, i = (e) => {
				let t = Ce(e);
				return `shape[${t}]._zod.run({ value: input[${t}], issues: [] }, ctx)`;
			};
			t.write(`const input = payload.value;`);
			let a = Object.create(null), o = 0;
			for (let e of n.keys) a[e] = `key_${o++}`;
			t.write(`const newResult = {};`);
			for (let e of n.keys) {
				let n = a[e], r = Ce(e);
				t.write(`const ${n} = ${i(e)};`), t.write(`
        if (${n}.issues.length) {
          payload.issues = payload.issues.concat(${n}.issues.map(iss => ({
            ...iss,
            path: iss.path ? [${r}, ...iss.path] : [${r}]
          })));
        }
        
        
        if (${n}.value === undefined) {
          if (${r} in input) {
            newResult[${r}] = undefined;
          }
        } else {
          newResult[${r}] = ${n}.value;
        }
        
      `);
			}
			t.write(`payload.value = newResult;`), t.write(`return payload;`);
			let s = t.compile();
			return (t, n) => s(e, t, n);
		}, a, o = T, s = !ce.jitless, c = s && Te.value, l = t.catchall, u;
		e._zod.parse = (d, f) => {
			u ??= r.value;
			let ee = d.value;
			return o(ee) ? s && c && f?.async === !1 && f.jitless !== !0 ? (a ||= i(t.shape), d = a(d, f), l ? Jn([], ee, d, f, u, e) : d) : n(d, f) : (d.issues.push({
				expected: `object`,
				code: `invalid_type`,
				input: ee,
				inst: e
			}), d);
		};
	});
	function Zn(e, t, n, r) {
		for (let n of e) if (n.issues.length === 0) return t.value = n.value, t;
		let i = e.filter((e) => !A(e));
		return i.length === 1 ? (t.value = i[0].value, i[0]) : (t.issues.push({
			code: `invalid_union`,
			input: t.value,
			inst: n,
			errors: e.map((e) => e.issues.map((e) => M(e, r, g())))
		}), t);
	}
	var Qn = m(`$ZodUnion`, (e, t) => {
		L.init(e, t), S(e._zod, `optin`, () => t.options.some((e) => e._zod.optin === `optional`) ? `optional` : void 0), S(e._zod, `optout`, () => t.options.some((e) => e._zod.optout === `optional`) ? `optional` : void 0), S(e._zod, `values`, () => {
			if (t.options.every((e) => e._zod.values)) return new Set(t.options.flatMap((e) => Array.from(e._zod.values)));
		}), S(e._zod, `pattern`, () => {
			if (t.options.every((e) => e._zod.pattern)) {
				let e = t.options.map((e) => e._zod.pattern);
				return RegExp(`^(${e.map((e) => x(e.source)).join(`|`)})$`);
			}
		});
		let n = t.options.length === 1, r = t.options[0]._zod.run;
		e._zod.parse = (i, a) => {
			if (n) return r(i, a);
			let o = !1, s = [];
			for (let e of t.options) {
				let t = e._zod.run({
					value: i.value,
					issues: []
				}, a);
				if (t instanceof Promise) s.push(t), o = !0;
				else {
					if (t.issues.length === 0) return t;
					s.push(t);
				}
			}
			return o ? Promise.all(s).then((t) => Zn(t, i, e, a)) : Zn(s, i, e, a);
		};
	}), $n = m(`$ZodIntersection`, (e, t) => {
		L.init(e, t), e._zod.parse = (e, n) => {
			let r = e.value, i = t.left._zod.run({
				value: r,
				issues: []
			}, n), a = t.right._zod.run({
				value: r,
				issues: []
			}, n);
			return i instanceof Promise || a instanceof Promise ? Promise.all([i, a]).then(([t, n]) => tr(e, t, n)) : tr(e, i, a);
		};
	});
	function er(e, t) {
		if (e === t || e instanceof Date && t instanceof Date && +e == +t) return {
			valid: !0,
			data: e
		};
		if (E(e) && E(t)) {
			let n = Object.keys(t), r = Object.keys(e).filter((e) => n.indexOf(e) !== -1), i = {
				...e,
				...t
			};
			for (let n of r) {
				let r = er(e[n], t[n]);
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
				let i = e[r], a = t[r], o = er(i, a);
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
	function tr(e, t, n) {
		if (t.issues.length && e.issues.push(...t.issues), n.issues.length && e.issues.push(...n.issues), A(e)) return e;
		let r = er(t.value, n.value);
		if (!r.valid) throw Error(`Unmergable intersection. Error path: ${JSON.stringify(r.mergeErrorPath)}`);
		return e.value = r.data, e;
	}
	var nr = m(`$ZodEnum`, (e, t) => {
		L.init(e, t);
		let n = me(t.entries), r = new Set(n);
		e._zod.values = r, e._zod.pattern = RegExp(`^(${n.filter((e) => ke.has(typeof e)).map((e) => typeof e == `string` ? D(e) : e.toString()).join(`|`)})$`), e._zod.parse = (t, i) => {
			let a = t.value;
			return r.has(a) || t.issues.push({
				code: `invalid_value`,
				values: n,
				input: a,
				inst: e
			}), t;
		};
	}), rr = m(`$ZodLiteral`, (e, t) => {
		if (L.init(e, t), t.values.length === 0) throw Error(`Cannot create literal schema with no valid values`);
		e._zod.values = new Set(t.values), e._zod.pattern = RegExp(`^(${t.values.map((e) => typeof e == `string` ? D(e) : e ? D(e.toString()) : String(e)).join(`|`)})$`), e._zod.parse = (n, r) => {
			let i = n.value;
			return e._zod.values.has(i) || n.issues.push({
				code: `invalid_value`,
				values: t.values,
				input: i,
				inst: e
			}), n;
		};
	}), ir = m(`$ZodTransform`, (e, t) => {
		L.init(e, t), e._zod.parse = (n, r) => {
			if (r.direction === `backward`) throw new se(e.constructor.name);
			let i = t.transform(n.value, n);
			if (r.async) return (i instanceof Promise ? i : Promise.resolve(i)).then((e) => (n.value = e, n));
			if (i instanceof Promise) throw new h();
			return n.value = i, n;
		};
	});
	function ar(e, t) {
		return e.issues.length && t === void 0 ? {
			issues: [],
			value: void 0
		} : e;
	}
	var or = m(`$ZodOptional`, (e, t) => {
		L.init(e, t), e._zod.optin = `optional`, e._zod.optout = `optional`, S(e._zod, `values`, () => t.innerType._zod.values ? /* @__PURE__ */ new Set([...t.innerType._zod.values, void 0]) : void 0), S(e._zod, `pattern`, () => {
			let e = t.innerType._zod.pattern;
			return e ? RegExp(`^(${x(e.source)})?$`) : void 0;
		}), e._zod.parse = (e, n) => {
			if (t.innerType._zod.optin === `optional`) {
				let r = t.innerType._zod.run(e, n);
				return r instanceof Promise ? r.then((t) => ar(t, e.value)) : ar(r, e.value);
			}
			return e.value === void 0 ? e : t.innerType._zod.run(e, n);
		};
	}), sr = m(`$ZodNullable`, (e, t) => {
		L.init(e, t), S(e._zod, `optin`, () => t.innerType._zod.optin), S(e._zod, `optout`, () => t.innerType._zod.optout), S(e._zod, `pattern`, () => {
			let e = t.innerType._zod.pattern;
			return e ? RegExp(`^(${x(e.source)}|null)$`) : void 0;
		}), S(e._zod, `values`, () => t.innerType._zod.values ? /* @__PURE__ */ new Set([...t.innerType._zod.values, null]) : void 0), e._zod.parse = (e, n) => e.value === null ? e : t.innerType._zod.run(e, n);
	}), cr = m(`$ZodDefault`, (e, t) => {
		L.init(e, t), e._zod.optin = `optional`, S(e._zod, `values`, () => t.innerType._zod.values), e._zod.parse = (e, n) => {
			if (n.direction === `backward`) return t.innerType._zod.run(e, n);
			if (e.value === void 0) return e.value = t.defaultValue, e;
			let r = t.innerType._zod.run(e, n);
			return r instanceof Promise ? r.then((e) => lr(e, t)) : lr(r, t);
		};
	});
	function lr(e, t) {
		return e.value === void 0 && (e.value = t.defaultValue), e;
	}
	var ur = m(`$ZodPrefault`, (e, t) => {
		L.init(e, t), e._zod.optin = `optional`, S(e._zod, `values`, () => t.innerType._zod.values), e._zod.parse = (e, n) => (n.direction === `backward` || e.value === void 0 && (e.value = t.defaultValue), t.innerType._zod.run(e, n));
	}), dr = m(`$ZodNonOptional`, (e, t) => {
		L.init(e, t), S(e._zod, `values`, () => {
			let e = t.innerType._zod.values;
			return e ? new Set([...e].filter((e) => e !== void 0)) : void 0;
		}), e._zod.parse = (n, r) => {
			let i = t.innerType._zod.run(n, r);
			return i instanceof Promise ? i.then((t) => fr(t, e)) : fr(i, e);
		};
	});
	function fr(e, t) {
		return !e.issues.length && e.value === void 0 && e.issues.push({
			code: `invalid_type`,
			expected: `nonoptional`,
			input: e.value,
			inst: t
		}), e;
	}
	var pr = m(`$ZodCatch`, (e, t) => {
		L.init(e, t), S(e._zod, `optin`, () => t.innerType._zod.optin), S(e._zod, `optout`, () => t.innerType._zod.optout), S(e._zod, `values`, () => t.innerType._zod.values), e._zod.parse = (e, n) => {
			if (n.direction === `backward`) return t.innerType._zod.run(e, n);
			let r = t.innerType._zod.run(e, n);
			return r instanceof Promise ? r.then((r) => (e.value = r.value, r.issues.length && (e.value = t.catchValue({
				...e,
				error: { issues: r.issues.map((e) => M(e, n, g())) },
				input: e.value
			}), e.issues = []), e)) : (e.value = r.value, r.issues.length && (e.value = t.catchValue({
				...e,
				error: { issues: r.issues.map((e) => M(e, n, g())) },
				input: e.value
			}), e.issues = []), e);
		};
	}), mr = m(`$ZodPipe`, (e, t) => {
		L.init(e, t), S(e._zod, `values`, () => t.in._zod.values), S(e._zod, `optin`, () => t.in._zod.optin), S(e._zod, `optout`, () => t.out._zod.optout), S(e._zod, `propValues`, () => t.in._zod.propValues), e._zod.parse = (e, n) => {
			if (n.direction === `backward`) {
				let r = t.out._zod.run(e, n);
				return r instanceof Promise ? r.then((e) => B(e, t.in, n)) : B(r, t.in, n);
			}
			let r = t.in._zod.run(e, n);
			return r instanceof Promise ? r.then((e) => B(e, t.out, n)) : B(r, t.out, n);
		};
	});
	function B(e, t, n) {
		return e.issues.length ? (e.aborted = !0, e) : t._zod.run({
			value: e.value,
			issues: e.issues
		}, n);
	}
	var hr = m(`$ZodReadonly`, (e, t) => {
		L.init(e, t), S(e._zod, `propValues`, () => t.innerType._zod.propValues), S(e._zod, `values`, () => t.innerType._zod.values), S(e._zod, `optin`, () => t.innerType._zod.optin), S(e._zod, `optout`, () => t.innerType._zod.optout), e._zod.parse = (e, n) => {
			if (n.direction === `backward`) return t.innerType._zod.run(e, n);
			let r = t.innerType._zod.run(e, n);
			return r instanceof Promise ? r.then(gr) : gr(r);
		};
	});
	function gr(e) {
		return e.value = Object.freeze(e.value), e;
	}
	var _r = m(`$ZodCustom`, (e, t) => {
		F.init(e, t), L.init(e, t), e._zod.parse = (e, t) => e, e._zod.check = (n) => {
			let r = n.value, i = t.fn(r);
			if (i instanceof Promise) return i.then((t) => vr(t, n, r, e));
			vr(i, n, r, e);
		};
	});
	function vr(e, t, n, r) {
		if (!e) {
			let e = {
				code: `custom`,
				input: n,
				inst: r,
				path: [...r._zod.def.path ?? []],
				continue: !r._zod.def.abort
			};
			r._zod.def.params && (e.params = r._zod.def.params), t.issues.push(P(e));
		}
	}
	var yr = class {
		constructor() {
			this._map = /* @__PURE__ */ new WeakMap(), this._idmap = /* @__PURE__ */ new Map();
		}
		add(e, ...t) {
			let n = t[0];
			if (this._map.set(e, n), n && typeof n == `object` && `id` in n) {
				if (this._idmap.has(n.id)) throw Error(`ID ${n.id} already exists in the registry`);
				this._idmap.set(n.id, e);
			}
			return this;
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
	function br() {
		return new yr();
	}
	var V = br();
	function xr(e, t) {
		return new e({
			type: `string`,
			...k(t)
		});
	}
	function Sr(e, t) {
		return new e({
			type: `string`,
			format: `email`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function Cr(e, t) {
		return new e({
			type: `string`,
			format: `guid`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function wr(e, t) {
		return new e({
			type: `string`,
			format: `uuid`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function Tr(e, t) {
		return new e({
			type: `string`,
			format: `uuid`,
			check: `string_format`,
			abort: !1,
			version: `v4`,
			...k(t)
		});
	}
	function Er(e, t) {
		return new e({
			type: `string`,
			format: `uuid`,
			check: `string_format`,
			abort: !1,
			version: `v6`,
			...k(t)
		});
	}
	function Dr(e, t) {
		return new e({
			type: `string`,
			format: `uuid`,
			check: `string_format`,
			abort: !1,
			version: `v7`,
			...k(t)
		});
	}
	function Or(e, t) {
		return new e({
			type: `string`,
			format: `url`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function kr(e, t) {
		return new e({
			type: `string`,
			format: `emoji`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function Ar(e, t) {
		return new e({
			type: `string`,
			format: `nanoid`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function jr(e, t) {
		return new e({
			type: `string`,
			format: `cuid`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function Mr(e, t) {
		return new e({
			type: `string`,
			format: `cuid2`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function Nr(e, t) {
		return new e({
			type: `string`,
			format: `ulid`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function Pr(e, t) {
		return new e({
			type: `string`,
			format: `xid`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function Fr(e, t) {
		return new e({
			type: `string`,
			format: `ksuid`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function Ir(e, t) {
		return new e({
			type: `string`,
			format: `ipv4`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function Lr(e, t) {
		return new e({
			type: `string`,
			format: `ipv6`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function Rr(e, t) {
		return new e({
			type: `string`,
			format: `cidrv4`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function zr(e, t) {
		return new e({
			type: `string`,
			format: `cidrv6`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function Br(e, t) {
		return new e({
			type: `string`,
			format: `base64`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function Vr(e, t) {
		return new e({
			type: `string`,
			format: `base64url`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function Hr(e, t) {
		return new e({
			type: `string`,
			format: `e164`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function Ur(e, t) {
		return new e({
			type: `string`,
			format: `jwt`,
			check: `string_format`,
			abort: !1,
			...k(t)
		});
	}
	function Wr(e, t) {
		return new e({
			type: `string`,
			format: `datetime`,
			check: `string_format`,
			offset: !1,
			local: !1,
			precision: null,
			...k(t)
		});
	}
	function Gr(e, t) {
		return new e({
			type: `string`,
			format: `date`,
			check: `string_format`,
			...k(t)
		});
	}
	function Kr(e, t) {
		return new e({
			type: `string`,
			format: `time`,
			check: `string_format`,
			precision: null,
			...k(t)
		});
	}
	function qr(e, t) {
		return new e({
			type: `string`,
			format: `duration`,
			check: `string_format`,
			...k(t)
		});
	}
	function Jr(e, t) {
		return new e({
			type: `number`,
			checks: [],
			...k(t)
		});
	}
	function Yr(e, t) {
		return new e({
			type: `number`,
			check: `number_format`,
			abort: !1,
			format: `safeint`,
			...k(t)
		});
	}
	function Xr(e, t) {
		return new e({
			type: `boolean`,
			...k(t)
		});
	}
	function Zr(e) {
		return new e({ type: `unknown` });
	}
	function Qr(e, t) {
		return new e({
			type: `never`,
			...k(t)
		});
	}
	function $r(e, t) {
		return new Xt({
			check: `less_than`,
			...k(t),
			value: e,
			inclusive: !1
		});
	}
	function ei(e, t) {
		return new Xt({
			check: `less_than`,
			...k(t),
			value: e,
			inclusive: !0
		});
	}
	function ti(e, t) {
		return new Zt({
			check: `greater_than`,
			...k(t),
			value: e,
			inclusive: !1
		});
	}
	function ni(e, t) {
		return new Zt({
			check: `greater_than`,
			...k(t),
			value: e,
			inclusive: !0
		});
	}
	function ri(e, t) {
		return new Qt({
			check: `multiple_of`,
			...k(t),
			value: e
		});
	}
	function ii(e, t) {
		return new en({
			check: `max_length`,
			...k(t),
			maximum: e
		});
	}
	function H(e, t) {
		return new tn({
			check: `min_length`,
			...k(t),
			minimum: e
		});
	}
	function ai(e, t) {
		return new nn({
			check: `length_equals`,
			...k(t),
			length: e
		});
	}
	function oi(e, t) {
		return new rn({
			check: `string_format`,
			format: `regex`,
			...k(t),
			pattern: e
		});
	}
	function si(e) {
		return new an({
			check: `string_format`,
			format: `lowercase`,
			...k(e)
		});
	}
	function ci(e) {
		return new on({
			check: `string_format`,
			format: `uppercase`,
			...k(e)
		});
	}
	function li(e, t) {
		return new sn({
			check: `string_format`,
			format: `includes`,
			...k(t),
			includes: e
		});
	}
	function ui(e, t) {
		return new cn({
			check: `string_format`,
			format: `starts_with`,
			...k(t),
			prefix: e
		});
	}
	function di(e, t) {
		return new ln({
			check: `string_format`,
			format: `ends_with`,
			...k(t),
			suffix: e
		});
	}
	function U(e) {
		return new un({
			check: `overwrite`,
			tx: e
		});
	}
	function fi(e) {
		return U((t) => t.normalize(e));
	}
	function pi() {
		return U((e) => e.trim());
	}
	function mi() {
		return U((e) => e.toLowerCase());
	}
	function hi() {
		return U((e) => e.toUpperCase());
	}
	function gi(e, t, n) {
		return new e({
			type: `array`,
			element: t,
			...k(n)
		});
	}
	function _i(e, t, n) {
		return new e({
			type: `custom`,
			check: `custom`,
			fn: t,
			...k(n)
		});
	}
	function vi(e) {
		let t = yi((n) => (n.addIssue = (e) => {
			if (typeof e == `string`) n.issues.push(P(e, n.value, t._zod.def));
			else {
				let r = e;
				r.fatal && (r.continue = !1), r.code ??= `custom`, r.input ??= n.value, r.inst ??= t, r.continue ??= !t._zod.def.abort, n.issues.push(P(r));
			}
		}, e(n.value, n)));
		return t;
	}
	function yi(e, t) {
		let n = new F({
			check: `custom`,
			...k(t)
		});
		return n._zod.check = e, n;
	}
	var bi = m(`ZodISODateTime`, (e, t) => {
		Tn.init(e, t), q.init(e, t);
	});
	function xi(e) {
		return Wr(bi, e);
	}
	var Si = m(`ZodISODate`, (e, t) => {
		En.init(e, t), q.init(e, t);
	});
	function Ci(e) {
		return Gr(Si, e);
	}
	var wi = m(`ZodISOTime`, (e, t) => {
		Dn.init(e, t), q.init(e, t);
	});
	function Ti(e) {
		return Kr(wi, e);
	}
	var Ei = m(`ZodISODuration`, (e, t) => {
		On.init(e, t), q.init(e, t);
	});
	function Di(e) {
		return qr(Ei, e);
	}
	var Oi = (e, t) => {
		et.init(e, t), e.name = `ZodError`, Object.defineProperties(e, {
			format: { value: (t) => rt(e, t) },
			flatten: { value: (t) => nt(e, t) },
			addIssue: { value: (t) => {
				e.issues.push(t), e.message = JSON.stringify(e.issues, v, 2);
			} },
			addIssues: { value: (t) => {
				e.issues.push(...t), e.message = JSON.stringify(e.issues, v, 2);
			} },
			isEmpty: { get() {
				return e.issues.length === 0;
			} }
		});
	}, ki = m(`ZodError`, Oi), W = m(`ZodError`, Oi, { Parent: Error }), Ai = it(W), ji = at(W), Mi = ot(W), Ni = ct(W), Pi = ut(W), Fi = dt(W), Ii = ft(W), Li = pt(W), Ri = mt(W), zi = ht(W), Bi = gt(W), Vi = _t(W), G = m(`ZodType`, (e, t) => (L.init(e, t), e.def = t, e.type = t.type, Object.defineProperty(e, "_def", { value: t }), e.check = (...n) => e.clone(_.mergeDefs(t, { checks: [...t.checks ?? [], ...n.map((e) => typeof e == `function` ? { _zod: {
		check: e,
		def: { check: `custom` },
		onattach: []
	} } : e)] })), e.clone = (t, n) => O(e, t, n), e.brand = () => e, e.register = (t, n) => (t.add(e, n), e), e.parse = (t, n) => Ai(e, t, n, { callee: e.parse }), e.safeParse = (t, n) => Mi(e, t, n), e.parseAsync = async (t, n) => ji(e, t, n, { callee: e.parseAsync }), e.safeParseAsync = async (t, n) => Ni(e, t, n), e.spa = e.safeParseAsync, e.encode = (t, n) => Pi(e, t, n), e.decode = (t, n) => Fi(e, t, n), e.encodeAsync = async (t, n) => Ii(e, t, n), e.decodeAsync = async (t, n) => Li(e, t, n), e.safeEncode = (t, n) => Ri(e, t, n), e.safeDecode = (t, n) => zi(e, t, n), e.safeEncodeAsync = async (t, n) => Bi(e, t, n), e.safeDecodeAsync = async (t, n) => Vi(e, t, n), e.refine = (t, n) => e.check(Ka(t, n)), e.superRefine = (t) => e.check(qa(t)), e.overwrite = (t) => e.check(U(t)), e.optional = () => Aa(e), e.nullable = () => Ma(e), e.nullish = () => Aa(Ma(e)), e.nonoptional = (t) => Ra(e, t), e.array = () => va(e), e.or = (t) => xa([e, t]), e.and = (t) => Ca(e, t), e.transform = (t) => Ha(e, Oa(t)), e.default = (t) => Pa(e, t), e.prefault = (t) => Ia(e, t), e.catch = (t) => Ba(e, t), e.pipe = (t) => Ha(e, t), e.readonly = () => Wa(e), e.describe = (t) => {
		let n = e.clone();
		return V.add(n, { description: t }), n;
	}, Object.defineProperty(e, "description", {
		get() {
			return V.get(e)?.description;
		},
		configurable: !0
	}), e.meta = (...t) => {
		if (t.length === 0) return V.get(e);
		let n = e.clone();
		return V.add(n, t[0]), n;
	}, e.isOptional = () => e.safeParse(void 0).success, e.isNullable = () => e.safeParse(null).success, e)), Hi = m(`_ZodString`, (e, t) => {
		pn.init(e, t), G.init(e, t);
		let n = e._zod.bag;
		e.format = n.format ?? null, e.minLength = n.minimum ?? null, e.maxLength = n.maximum ?? null, e.regex = (...t) => e.check(oi(...t)), e.includes = (...t) => e.check(li(...t)), e.startsWith = (...t) => e.check(ui(...t)), e.endsWith = (...t) => e.check(di(...t)), e.min = (...t) => e.check(H(...t)), e.max = (...t) => e.check(ii(...t)), e.length = (...t) => e.check(ai(...t)), e.nonempty = (...t) => e.check(H(1, ...t)), e.lowercase = (t) => e.check(si(t)), e.uppercase = (t) => e.check(ci(t)), e.trim = () => e.check(pi()), e.normalize = (...t) => e.check(fi(...t)), e.toLowerCase = () => e.check(mi()), e.toUpperCase = () => e.check(hi());
	}), Ui = m(`ZodString`, (e, t) => {
		pn.init(e, t), Hi.init(e, t), e.email = (t) => e.check(Sr(Wi, t)), e.url = (t) => e.check(Or(Ki, t)), e.jwt = (t) => e.check(Ur(sa, t)), e.emoji = (t) => e.check(kr(qi, t)), e.guid = (t) => e.check(Cr(Gi, t)), e.uuid = (t) => e.check(wr(J, t)), e.uuidv4 = (t) => e.check(Tr(J, t)), e.uuidv6 = (t) => e.check(Er(J, t)), e.uuidv7 = (t) => e.check(Dr(J, t)), e.nanoid = (t) => e.check(Ar(Ji, t)), e.guid = (t) => e.check(Cr(Gi, t)), e.cuid = (t) => e.check(jr(Yi, t)), e.cuid2 = (t) => e.check(Mr(Xi, t)), e.ulid = (t) => e.check(Nr(Zi, t)), e.base64 = (t) => e.check(Br(ia, t)), e.base64url = (t) => e.check(Vr(aa, t)), e.xid = (t) => e.check(Pr(Qi, t)), e.ksuid = (t) => e.check(Fr($i, t)), e.ipv4 = (t) => e.check(Ir(ea, t)), e.ipv6 = (t) => e.check(Lr(ta, t)), e.cidrv4 = (t) => e.check(Rr(na, t)), e.cidrv6 = (t) => e.check(zr(ra, t)), e.e164 = (t) => e.check(Hr(oa, t)), e.datetime = (t) => e.check(xi(t)), e.date = (t) => e.check(Ci(t)), e.time = (t) => e.check(Ti(t)), e.duration = (t) => e.check(Di(t));
	});
	function K(e) {
		return xr(Ui, e);
	}
	var q = m(`ZodStringFormat`, (e, t) => {
		R.init(e, t), Hi.init(e, t);
	}), Wi = m(`ZodEmail`, (e, t) => {
		gn.init(e, t), q.init(e, t);
	}), Gi = m(`ZodGUID`, (e, t) => {
		mn.init(e, t), q.init(e, t);
	}), J = m(`ZodUUID`, (e, t) => {
		hn.init(e, t), q.init(e, t);
	}), Ki = m(`ZodURL`, (e, t) => {
		_n.init(e, t), q.init(e, t);
	}), qi = m(`ZodEmoji`, (e, t) => {
		vn.init(e, t), q.init(e, t);
	}), Ji = m(`ZodNanoID`, (e, t) => {
		yn.init(e, t), q.init(e, t);
	}), Yi = m(`ZodCUID`, (e, t) => {
		bn.init(e, t), q.init(e, t);
	}), Xi = m(`ZodCUID2`, (e, t) => {
		xn.init(e, t), q.init(e, t);
	}), Zi = m(`ZodULID`, (e, t) => {
		Sn.init(e, t), q.init(e, t);
	}), Qi = m(`ZodXID`, (e, t) => {
		Cn.init(e, t), q.init(e, t);
	}), $i = m(`ZodKSUID`, (e, t) => {
		wn.init(e, t), q.init(e, t);
	}), ea = m(`ZodIPv4`, (e, t) => {
		kn.init(e, t), q.init(e, t);
	}), ta = m(`ZodIPv6`, (e, t) => {
		An.init(e, t), q.init(e, t);
	}), na = m(`ZodCIDRv4`, (e, t) => {
		jn.init(e, t), q.init(e, t);
	}), ra = m(`ZodCIDRv6`, (e, t) => {
		Mn.init(e, t), q.init(e, t);
	}), ia = m(`ZodBase64`, (e, t) => {
		Pn.init(e, t), q.init(e, t);
	}), aa = m(`ZodBase64URL`, (e, t) => {
		In.init(e, t), q.init(e, t);
	}), oa = m(`ZodE164`, (e, t) => {
		Ln.init(e, t), q.init(e, t);
	}), sa = m(`ZodJWT`, (e, t) => {
		zn.init(e, t), q.init(e, t);
	}), ca = m(`ZodNumber`, (e, t) => {
		Bn.init(e, t), G.init(e, t), e.gt = (t, n) => e.check(ti(t, n)), e.gte = (t, n) => e.check(ni(t, n)), e.min = (t, n) => e.check(ni(t, n)), e.lt = (t, n) => e.check($r(t, n)), e.lte = (t, n) => e.check(ei(t, n)), e.max = (t, n) => e.check(ei(t, n)), e.int = (t) => e.check(da(t)), e.safe = (t) => e.check(da(t)), e.positive = (t) => e.check(ti(0, t)), e.nonnegative = (t) => e.check(ni(0, t)), e.negative = (t) => e.check($r(0, t)), e.nonpositive = (t) => e.check(ei(0, t)), e.multipleOf = (t, n) => e.check(ri(t, n)), e.step = (t, n) => e.check(ri(t, n)), e.finite = () => e;
		let n = e._zod.bag;
		e.minValue = Math.max(n.minimum ?? -1 / 0, n.exclusiveMinimum ?? -1 / 0) ?? null, e.maxValue = Math.min(n.maximum ?? 1 / 0, n.exclusiveMaximum ?? 1 / 0) ?? null, e.isInt = (n.format ?? ``).includes(`int`) || Number.isSafeInteger(n.multipleOf ?? .5), e.isFinite = !0, e.format = n.format ?? null;
	});
	function la(e) {
		return Jr(ca, e);
	}
	var ua = m(`ZodNumberFormat`, (e, t) => {
		Vn.init(e, t), ca.init(e, t);
	});
	function da(e) {
		return Yr(ua, e);
	}
	var fa = m(`ZodBoolean`, (e, t) => {
		Hn.init(e, t), G.init(e, t);
	});
	function Y(e) {
		return Xr(fa, e);
	}
	var pa = m(`ZodUnknown`, (e, t) => {
		Un.init(e, t), G.init(e, t);
	});
	function ma() {
		return Zr(pa);
	}
	var ha = m(`ZodNever`, (e, t) => {
		Wn.init(e, t), G.init(e, t);
	});
	function ga(e) {
		return Qr(ha, e);
	}
	var _a = m(`ZodArray`, (e, t) => {
		Kn.init(e, t), G.init(e, t), e.element = t.element, e.min = (t, n) => e.check(H(t, n)), e.nonempty = (t) => e.check(H(1, t)), e.max = (t, n) => e.check(ii(t, n)), e.length = (t, n) => e.check(ai(t, n)), e.unwrap = () => e.element;
	});
	function va(e, t) {
		return gi(_a, e, t);
	}
	var ya = m(`ZodObject`, (e, t) => {
		Xn.init(e, t), G.init(e, t), _.defineLazy(e, `shape`, () => t.shape), e.keyof = () => Ta(Object.keys(e._zod.def.shape)), e.catchall = (t) => e.clone({
			...e._zod.def,
			catchall: t
		}), e.passthrough = () => e.clone({
			...e._zod.def,
			catchall: ma()
		}), e.loose = () => e.clone({
			...e._zod.def,
			catchall: ma()
		}), e.strict = () => e.clone({
			...e._zod.def,
			catchall: ga()
		}), e.strip = () => e.clone({
			...e._zod.def,
			catchall: void 0
		}), e.extend = (t) => _.extend(e, t), e.safeExtend = (t) => _.safeExtend(e, t), e.merge = (t) => _.merge(e, t), e.pick = (t) => _.pick(e, t), e.omit = (t) => _.omit(e, t), e.partial = (...t) => _.partial(ka, e, t[0]), e.required = (...t) => _.required(La, e, t[0]);
	});
	function X(e, t) {
		return new ya({
			type: `object`,
			shape: e ?? {},
			..._.normalizeParams(t)
		});
	}
	var ba = m(`ZodUnion`, (e, t) => {
		Qn.init(e, t), G.init(e, t), e.options = t.options;
	});
	function xa(e, t) {
		return new ba({
			type: `union`,
			options: e,
			..._.normalizeParams(t)
		});
	}
	var Sa = m(`ZodIntersection`, (e, t) => {
		$n.init(e, t), G.init(e, t);
	});
	function Ca(e, t) {
		return new Sa({
			type: `intersection`,
			left: e,
			right: t
		});
	}
	var wa = m(`ZodEnum`, (e, t) => {
		nr.init(e, t), G.init(e, t), e.enum = t.entries, e.options = Object.values(t.entries);
		let n = new Set(Object.keys(t.entries));
		e.extract = (e, r) => {
			let i = {};
			for (let r of e) if (n.has(r)) i[r] = t.entries[r];
			else throw Error(`Key ${r} not found in enum`);
			return new wa({
				...t,
				checks: [],
				..._.normalizeParams(r),
				entries: i
			});
		}, e.exclude = (e, r) => {
			let i = { ...t.entries };
			for (let t of e) if (n.has(t)) delete i[t];
			else throw Error(`Key ${t} not found in enum`);
			return new wa({
				...t,
				checks: [],
				..._.normalizeParams(r),
				entries: i
			});
		};
	});
	function Ta(e, t) {
		return new wa({
			type: `enum`,
			entries: Array.isArray(e) ? Object.fromEntries(e.map((e) => [e, e])) : e,
			..._.normalizeParams(t)
		});
	}
	var Ea = m(`ZodLiteral`, (e, t) => {
		rr.init(e, t), G.init(e, t), e.values = new Set(t.values), Object.defineProperty(e, "value", { get() {
			if (t.values.length > 1) throw Error("This schema contains multiple valid literal values. Use `.values` instead.");
			return t.values[0];
		} });
	});
	function Z(e, t) {
		return new Ea({
			type: `literal`,
			values: Array.isArray(e) ? e : [e],
			..._.normalizeParams(t)
		});
	}
	var Da = m(`ZodTransform`, (e, t) => {
		ir.init(e, t), G.init(e, t), e._zod.parse = (n, r) => {
			if (r.direction === `backward`) throw new se(e.constructor.name);
			n.addIssue = (r) => {
				if (typeof r == `string`) n.issues.push(_.issue(r, n.value, t));
				else {
					let t = r;
					t.fatal && (t.continue = !1), t.code ??= `custom`, t.input ??= n.value, t.inst ??= e, n.issues.push(_.issue(t));
				}
			};
			let i = t.transform(n.value, n);
			return i instanceof Promise ? i.then((e) => (n.value = e, n)) : (n.value = i, n);
		};
	});
	function Oa(e) {
		return new Da({
			type: `transform`,
			transform: e
		});
	}
	var ka = m(`ZodOptional`, (e, t) => {
		or.init(e, t), G.init(e, t), e.unwrap = () => e._zod.def.innerType;
	});
	function Aa(e) {
		return new ka({
			type: `optional`,
			innerType: e
		});
	}
	var ja = m(`ZodNullable`, (e, t) => {
		sr.init(e, t), G.init(e, t), e.unwrap = () => e._zod.def.innerType;
	});
	function Ma(e) {
		return new ja({
			type: `nullable`,
			innerType: e
		});
	}
	var Na = m(`ZodDefault`, (e, t) => {
		cr.init(e, t), G.init(e, t), e.unwrap = () => e._zod.def.innerType, e.removeDefault = e.unwrap;
	});
	function Pa(e, t) {
		return new Na({
			type: `default`,
			innerType: e,
			get defaultValue() {
				return typeof t == `function` ? t() : _.shallowClone(t);
			}
		});
	}
	var Fa = m(`ZodPrefault`, (e, t) => {
		ur.init(e, t), G.init(e, t), e.unwrap = () => e._zod.def.innerType;
	});
	function Ia(e, t) {
		return new Fa({
			type: `prefault`,
			innerType: e,
			get defaultValue() {
				return typeof t == `function` ? t() : _.shallowClone(t);
			}
		});
	}
	var La = m(`ZodNonOptional`, (e, t) => {
		dr.init(e, t), G.init(e, t), e.unwrap = () => e._zod.def.innerType;
	});
	function Ra(e, t) {
		return new La({
			type: `nonoptional`,
			innerType: e,
			..._.normalizeParams(t)
		});
	}
	var za = m(`ZodCatch`, (e, t) => {
		pr.init(e, t), G.init(e, t), e.unwrap = () => e._zod.def.innerType, e.removeCatch = e.unwrap;
	});
	function Ba(e, t) {
		return new za({
			type: `catch`,
			innerType: e,
			catchValue: typeof t == `function` ? t : () => t
		});
	}
	var Va = m(`ZodPipe`, (e, t) => {
		mr.init(e, t), G.init(e, t), e.in = t.in, e.out = t.out;
	});
	function Ha(e, t) {
		return new Va({
			type: `pipe`,
			in: e,
			out: t
		});
	}
	var Ua = m(`ZodReadonly`, (e, t) => {
		hr.init(e, t), G.init(e, t), e.unwrap = () => e._zod.def.innerType;
	});
	function Wa(e) {
		return new Ua({
			type: `readonly`,
			innerType: e
		});
	}
	var Ga = m(`ZodCustom`, (e, t) => {
		_r.init(e, t), G.init(e, t);
	});
	function Ka(e, t = {}) {
		return _i(Ga, e, t);
	}
	function qa(e) {
		return vi(e);
	}
	var Ja = X({ enabled: Y().optional() }), Ya = X({ enabled: Y().optional() }), Xa = X({
		auto: Y().optional(),
		bypassMinReleaseAge: Y().optional()
	}), Za = xa([
		Z(`auto`),
		Z(`file`),
		Z(`keyring`)
	]), Qa = X({
		"// Note": K().optional(),
		"// Docs": K().optional(),
		skipWrite: Y().optional(),
		token: K().optional(),
		userId: K().optional(),
		refreshToken: K().optional(),
		expiresAt: la().optional(),
		tokenSource: xa([Z(`flag`), Z(`env`)]).optional()
	});
	Qa.omit({ tokenSource: !0 });
	var $a = X({
		"// Note": K().optional(),
		"// Docs": K().optional(),
		credStorage: Za.optional(),
		currentTeam: K().optional(),
		api: K().optional(),
		telemetry: Ja.optional(),
		guidance: Ya.optional(),
		updates: Xa.optional(),
		useNativeBinary: Y().optional(),
		nativeBinaryAutoOptIn: Y().optional()
	});
	function eo(e) {
		return `Invalid value for \`credStorage\`: ${JSON.stringify(e)}. Expected one of: ${p$4.map((e) => JSON.stringify(e)).join(`, `)}.`;
	}
	var to = Ja.passthrough(), no = Ya.passthrough(), ro = Xa.passthrough(), io = Ta(p$4, { error: (e) => eo(e.input) }).optional(), ao = $a.extend({
		credStorage: io,
		telemetry: to.optional(),
		guidance: no.optional(),
		updates: ro.optional()
	}).passthrough(), oo = Qa.passthrough(), Q = f(p(`fs`)), so = f(p(`path`)), co = f(p(`fs`)), lo = f(p(`path`)), uo = p(`os`);
	function fo(e) {
		try {
			return co.default.lstatSync(e).isDirectory();
		} catch {
			return !1;
		}
	}
	function po(e) {
		return re()(e);
	}
	function mo(e) {
		return po(e).dataDirs();
	}
	function ho() {
		return mo(`com.vercel.cli`)[0];
	}
	function go() {
		return po(`com.vercel.cli`).cache();
	}
	function _o() {
		let e = mo(`com.vercel.cli`);
		return [
			...e,
			lo.default.join((0, uo.homedir)(), `.now`),
			...mo(`now`)
		].find((e) => fo(e)) || e[0];
	}
	function vo(e) {
		return lo.default.join(e, `config.json`);
	}
	function $(e) {
		return lo.default.join(e, `auth.json`);
	}
	var yo = `https://vercel.com/docs/projects/project-configuration/global-configuration`, bo = {
		"// Note": `This is your Vercel config file. For more information see the global configuration documentation.`,
		"// Docs": `${yo}#config.json`
	};
	function xo() {
		return {
			"// Note": `This is your Vercel credentials file. DO NOT SHARE!`,
			"// Docs": `${yo}#auth.json`
		};
	}
	var So = xo();
	function Co(e) {
		if (e instanceof ki) {
			let t = e.issues.find((e) => e.path[0] === `credStorage`);
			if (t) throw Error(t.message);
		}
		throw e;
	}
	function wo(e) {
		try {
			return ao.parse(e);
		} catch (e) {
			Co(e);
		}
	}
	function To(e) {
		return oo.parse(e);
	}
	function Eo(e) {
		let { tokenSource: t, ...n } = To(e);
		return n;
	}
	function Do(e) {
		let t = Q.default.readFileSync(e, `utf8`).replace(/^\uFEFF/, ``);
		return JSON.parse(t);
	}
	function Oo(e, t, n = {}) {
		let r = so.default.dirname(e), i = so.default.join(r, `.${so.default.basename(e)}.${process.pid}.${Date.now()}.tmp`), a = `${JSON.stringify(t, null, n.indent ?? 2)}
`;
		Q.default.mkdirSync(r, { recursive: !0 });
		try {
			Q.default.writeFileSync(i, a, {
				encoding: `utf8`,
				mode: n.mode
			}), Q.default.renameSync(i, e);
		} catch (e) {
			try {
				Q.default.rmSync(i, { force: !0 });
			} catch {}
			throw e;
		}
	}
	function ko(e, t) {
		return t.parse(Do(e));
	}
	function Ao(e, t, n, r) {
		Oo(e, Pi(t, n), {
			indent: 2,
			...r
		});
	}
	function jo(e) {
		try {
			return ko(e, ao);
		} catch (e) {
			Co(e);
		}
	}
	function Mo(e, t) {
		Ao(e, ao, t);
	}
	function No(e) {
		return ko(e, oo);
	}
	function Po(e) {
		return Eo(Do(e));
	}
	function Fo(e) {
		return No($(e));
	}
	function Io(e) {
		try {
			return Fo(e);
		} catch {
			return null;
		}
	}
	function Lo(e, t) {
		t.skipWrite || Ao(e, oo, t, { mode: 384 });
	}
	function Ro(e, t) {
		Lo($(e), t);
	}
	function zo(e) {
		Q.default.rmSync(e, { force: !0 });
	}
	function Bo(e) {
		zo($(e));
	}
	var Vo = `VERCEL_TOKEN_STORAGE`;
	function Ho(e) {
		return typeof e == `object` && !!e && `code` in e;
	}
	function Uo(e) {
		return p$4.includes(e);
	}
	function Wo(e, t) {
		return `Invalid value for \`${t}\`: ${JSON.stringify(e)}. Expected one of: ${p$4.map((e) => JSON.stringify(e)).join(`, `)}.`;
	}
	function Go(e, t = `credStorage`) {
		if (typeof e < `u`) {
			if (Uo(e)) return e;
			throw Error(Wo(e, t));
		}
	}
	function Ko(e) {
		if (!e || typeof e != `object`) return !1;
		let t = e;
		return typeof t.token == `string` && t.token.length > 0 || typeof t.refreshToken == `string` && t.refreshToken.length > 0;
	}
	function qo(e) {
		try {
			return Ko(No($(e))) ? `file` : `keyring`;
		} catch {
			return `keyring`;
		}
	}
	function Jo(e, t) {
		return t === `keyring` ? `keyring` : t === `auto` ? qo(e) : oe;
	}
	function Yo(e) {
		let t = {}, n = process.env[Vo];
		if (typeof n < `u`) return Jo(e, Go(n, Vo));
		try {
			let n = jo(vo(e));
			t = {
				...n,
				credStorage: Go(n.credStorage)
			};
		} catch (e) {
			if (!(Ho(e) && e.code === `ENOENT`)) throw e;
		}
		return Jo(e, t.credStorage);
	}
}));
var o = c$1(((t$1, n) => {
	var r = Object.create, a = Object.defineProperty, o = Object.getOwnPropertyDescriptor, s = Object.getOwnPropertyNames, c = Object.getPrototypeOf, l = Object.prototype.hasOwnProperty, u = (e, t) => {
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
	}, f = (e, t, n) => (n = e == null ? {} : r(c(e)), d(t || !e || !e.__esModule ? a(n, `default`, {
		value: e,
		enumerable: !0
	}) : n, e)), p$1 = (e) => d(a({}, `__esModule`, { value: !0 }), e), m = {};
	u(m, {
		findRootDir: () => y,
		getUserDataDir: () => b
	}), n.exports = p$1(m);
	var h = f(p(`path`)), g = f(p(`fs`)), _ = f(p(`os`)), v = t();
	function y() {
		try {
			let e = process.cwd();
			for (; e !== h.default.dirname(e);) {
				let t = h.default.join(e, `.vercel`);
				if (g.default.existsSync(t)) return e;
				e = h.default.dirname(e);
			}
		} catch {
			throw new v.VercelOidcTokenError(`Token refresh only supported in node server environments`);
		}
		return null;
	}
	function b() {
		if (process.env.XDG_DATA_HOME) return process.env.XDG_DATA_HOME;
		switch (_.default.platform()) {
			case `darwin`: return h.default.join(_.default.homedir(), `Library/Application Support`);
			case `linux`: return h.default.join(_.default.homedir(), `.local/share`);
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
		processTokenResponse: () => g,
		refreshTokenRequest: () => h
	}), n.exports = l(u);
	var d = p(`os`);
	let f = `@vercel/oidc node-${process.version} ${(0, d.platform)()} (${(0, d.arch)()}) ${(0, d.hostname)()}`, p$2 = null;
	async function m() {
		if (p$2) return p$2;
		let e = await fetch(`https://vercel.com/.well-known/openid-configuration`, { headers: { "user-agent": f } });
		if (!e.ok) throw Error(`Failed to discover OAuth endpoints`);
		let t = await e.json();
		if (!t || typeof t.token_endpoint != `string`) throw Error(`Invalid OAuth discovery response`);
		let n = t.token_endpoint;
		return p$2 = n, n;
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
	async function g(e) {
		let t = await e.json();
		if (!e.ok) {
			let e = typeof t == `object` && t && `error` in t ? String(t.error) : `Token refresh failed`;
			return [Error(e)];
		}
		return typeof t != `object` || !t ? [Error(`Invalid token response`)] : typeof t.access_token == `string` ? t.token_type === `Bearer` ? typeof t.expires_in == `number` ? [null, t] : [Error(`Missing expires_in in response`)] : [Error(`Invalid token_type in response`)] : [Error(`Missing access_token in response`)];
	}
}));
var c = c$1(((t$2, c) => {
	var l = Object.create, u = Object.defineProperty, d = Object.getOwnPropertyDescriptor, f = Object.getOwnPropertyNames, p$3 = Object.getPrototypeOf, m = Object.prototype.hasOwnProperty, h = (e, t) => {
		for (var n in t) u(e, n, {
			get: t[n],
			enumerable: !0
		});
	}, g = (e, t, n, r) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let i of f(t)) !m.call(e, i) && i !== n && u(e, i, {
			get: () => t[i],
			enumerable: !(r = d(t, i)) || r.enumerable
		});
		return e;
	}, _ = (e, t, n) => (n = e == null ? {} : l(p$3(e)), g(t || !e || !e.__esModule ? u(n, `default`, {
		value: e,
		enumerable: !0
	}) : n, e)), v = (e) => g(u({}, `__esModule`, { value: !0 }), e), y = {};
	h(y, {
		assertVercelOidcTokenResponse: () => M,
		findProjectInfo: () => N,
		getTokenPayload: () => I,
		getVercelOidcToken: () => j,
		getVercelOidcTokenFromCli: () => A,
		getVercelToken: () => O,
		isExpired: () => L,
		loadToken: () => F,
		saveToken: () => P
	}), c.exports = v(y);
	var b = _(p(`path`)), x = _(p(`fs`)), S = U(), C = n(), w = t(), T = o(), E = s(), D = n$1();
	async function O(e) {
		let t = (0, C.getGlobalPathConfig)(), n = (0, C.tryReadAuthConfig)(t);
		if (!n || !n.token && !n.refreshToken) throw new D.AccessTokenMissingError();
		if (k(n, e?.expirationBufferMs)) return n.token;
		if (!n.refreshToken) throw (0, C.writeAuthConfig)(t, {}), new D.RefreshAccessTokenFailedError(`No refresh token available`);
		try {
			let e = await (0, E.refreshTokenRequest)({ refresh_token: n.refreshToken }), [r, i] = await (0, E.processTokenResponse)(e);
			if (r || !i) throw (0, C.writeAuthConfig)(t, {}), new D.RefreshAccessTokenFailedError(r);
			let a = {
				token: i.access_token,
				expiresAt: Math.floor(Date.now() / 1e3) + i.expires_in,
				refreshToken: i.refresh_token
			};
			return (0, C.writeAuthConfig)(t, a), a.token;
		} catch (e) {
			throw (0, C.writeAuthConfig)(t, {}), e instanceof D.AccessTokenMissingError || e instanceof D.RefreshAccessTokenFailedError ? e : new D.RefreshAccessTokenFailedError(e);
		}
	}
	function k(e, t = 0) {
		if (!e.token) return !1;
		if (typeof e.expiresAt != `number`) return !0;
		let n = Math.floor(Date.now() / 1e3), r = t / 1e3;
		return e.expiresAt >= n + r;
	}
	async function A(e, t) {
		let n = [
			`project`,
			`token`,
			e,
			`--format=json`
		];
		t && n.push(`--scope`, t);
		try {
			let { stdout: e } = await (0, S.execVercelCli)(n), t;
			if (typeof e != `string`) throw new w.VercelOidcTokenError("Failed to refresh OIDC token: `vercel project token` did not return stdout");
			try {
				t = JSON.parse(e);
			} catch {
				throw new w.VercelOidcTokenError("Failed to refresh OIDC token: `vercel project token` returned invalid JSON: " + e);
			}
			return M(t), t;
		} catch (e) {
			if (e instanceof w.VercelOidcTokenError) throw e;
			let t = e instanceof Error ? e.message : ``, n = e instanceof S.VercelCliError ? e.stderr?.trim() : void 0;
			throw n && !t.includes(n) && (t = `${t}
${n}`.trim()), new w.VercelOidcTokenError(t ? `Failed to refresh OIDC token with the Vercel CLI: ${t}` : `Failed to refresh OIDC token with the Vercel CLI`);
		}
	}
	async function j(e, t, n) {
		let r = `https://api.vercel.com/v1/projects/${t}/token?source=vercel-oidc-refresh${n ? `&teamId=${n}` : ``}`, i = await fetch(r, {
			method: `POST`,
			headers: { Authorization: `Bearer ${e}` }
		});
		if (!i.ok) throw new w.VercelOidcTokenError(`Failed to refresh OIDC token: ${i.statusText}`);
		let a = await i.json();
		return M(a), a;
	}
	function M(e) {
		if (!e || typeof e != `object`) throw TypeError(`Vercel OIDC token is malformed. Expected an object.`);
		if (!(`token` in e) || typeof e.token != `string`) throw TypeError(`Vercel OIDC token is malformed. Expected a string-valued token property.`);
	}
	function N() {
		let e = (0, T.findRootDir)();
		if (!e) throw new w.VercelOidcTokenError("Unable to find project root directory. Have you linked your project with `vc link?`");
		let t = b.join(e, `.vercel`, `project.json`);
		if (!x.existsSync(t)) throw new w.VercelOidcTokenError("project.json not found, have you linked your project with `vc link?`");
		let n = JSON.parse(x.readFileSync(t, `utf8`));
		if (typeof n.projectId != `string` && typeof n.orgId != `string`) throw TypeError("Expected a string-valued projectId property. Try running `vc link` to re-link your project.");
		return {
			projectId: n.projectId,
			teamId: n.orgId
		};
	}
	function P(e, t) {
		let n = (0, T.getUserDataDir)();
		if (!n) throw new w.VercelOidcTokenError(`Unable to find user data directory. Please reach out to Vercel support.`);
		let r = b.join(n, `com.vercel.token`, `${t}.json`), i = JSON.stringify(e);
		x.mkdirSync(b.dirname(r), {
			mode: 504,
			recursive: !0
		}), x.writeFileSync(r, i), x.chmodSync(r, 432);
	}
	function F(e) {
		let t = (0, T.getUserDataDir)();
		if (!t) throw new w.VercelOidcTokenError(`Unable to find user data directory. Please reach out to Vercel support.`);
		let n = b.join(t, `com.vercel.token`, `${e}.json`);
		if (!x.existsSync(n)) return null;
		let r = JSON.parse(x.readFileSync(n, `utf8`));
		return M(r), r;
	}
	function I(e) {
		let t = e.split(`.`);
		if (t.length !== 3) throw new w.VercelOidcTokenError(`Invalid token.`);
		let n = t[1].replace(/-/g, `+`).replace(/_/g, `/`), r = n.padEnd(n.length + (4 - n.length % 4) % 4, `=`);
		return JSON.parse(Buffer.from(r, `base64`).toString(`utf8`));
	}
	function L(e, t = 0) {
		return e.exp * 1e3 < Date.now() + t;
	}
}));
export { c, n };
