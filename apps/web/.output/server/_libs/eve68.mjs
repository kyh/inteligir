import { c as c$1, d as d$1, p as p$1 } from "./eve7.mjs";
import { n, t } from "./eve67.mjs";
var a = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, s = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, c = (e) => s(n({}, `__esModule`, { value: !0 }), e), l = {};
	o(l, {
		CITY_HEADER_NAME: () => u,
		COUNTRY_HEADER_NAME: () => d,
		EMOJI_FLAG_UNICODE_STARTING_POSITION: () => v,
		IP_HEADER_NAME: () => f,
		LATITUDE_HEADER_NAME: () => p,
		LONGITUDE_HEADER_NAME: () => m,
		POSTAL_CODE_HEADER_NAME: () => g,
		REGION_HEADER_NAME: () => h,
		REQUEST_ID_HEADER_NAME: () => _,
		geolocation: () => T,
		ipAddress: () => C
	}), t.exports = c(l);
	let u = `x-vercel-ip-city`, d = `x-vercel-ip-country`, f = `x-real-ip`, p = `x-vercel-ip-latitude`, m = `x-vercel-ip-longitude`, h = `x-vercel-ip-country-region`, g = `x-vercel-ip-postal-code`, _ = `x-vercel-id`, v = 127397;
	function y(e, t) {
		return e.get(t) ?? void 0;
	}
	function b(e) {
		return `headers` in e && typeof e.headers?.get == `function`;
	}
	function x(e, t) {
		let n = y(e.headers, t);
		return n ? decodeURIComponent(n) : void 0;
	}
	function S(e) {
		let t = RegExp(`^[A-Z]{2}$`).test(e);
		if (e && t) return String.fromCodePoint(...e.split(``).map((e) => v + e.charCodeAt(0)));
	}
	function C(e) {
		return y(b(e) ? e.headers : e, f);
	}
	function w(e) {
		return e ? e.split(`:`)[0] : `dev1`;
	}
	function T(e) {
		return {
			city: x(e, u),
			country: y(e.headers, d),
			flag: S(y(e.headers, d)),
			countryRegion: y(e.headers, h),
			region: w(y(e.headers, _)),
			latitude: y(e.headers, p),
			longitude: y(e.headers, m),
			postalCode: y(e.headers, g)
		};
	}
}));
var o = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, s = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, c = (e) => s(n({}, `__esModule`, { value: !0 }), e), l = {};
	o(l, { getEnv: () => u }), t.exports = c(l);
	let u = (e = process.env) => ({
		VERCEL: d(e, `VERCEL`),
		CI: d(e, `CI`),
		VERCEL_ENV: d(e, `VERCEL_ENV`),
		VERCEL_URL: d(e, `VERCEL_URL`),
		VERCEL_BRANCH_URL: d(e, `VERCEL_BRANCH_URL`),
		VERCEL_PROJECT_PRODUCTION_URL: d(e, `VERCEL_PROJECT_PRODUCTION_URL`),
		VERCEL_REGION: d(e, `VERCEL_REGION`),
		VERCEL_DEPLOYMENT_ID: d(e, `VERCEL_DEPLOYMENT_ID`),
		VERCEL_SKEW_PROTECTION_ENABLED: d(e, `VERCEL_SKEW_PROTECTION_ENABLED`),
		VERCEL_AUTOMATION_BYPASS_SECRET: d(e, `VERCEL_AUTOMATION_BYPASS_SECRET`),
		VERCEL_GIT_PROVIDER: d(e, `VERCEL_GIT_PROVIDER`),
		VERCEL_GIT_REPO_SLUG: d(e, `VERCEL_GIT_REPO_SLUG`),
		VERCEL_GIT_REPO_OWNER: d(e, `VERCEL_GIT_REPO_OWNER`),
		VERCEL_GIT_REPO_ID: d(e, `VERCEL_GIT_REPO_ID`),
		VERCEL_GIT_COMMIT_REF: d(e, `VERCEL_GIT_COMMIT_REF`),
		VERCEL_GIT_COMMIT_SHA: d(e, `VERCEL_GIT_COMMIT_SHA`),
		VERCEL_GIT_COMMIT_MESSAGE: d(e, `VERCEL_GIT_COMMIT_MESSAGE`),
		VERCEL_GIT_COMMIT_AUTHOR_LOGIN: d(e, `VERCEL_GIT_COMMIT_AUTHOR_LOGIN`),
		VERCEL_GIT_COMMIT_AUTHOR_NAME: d(e, `VERCEL_GIT_COMMIT_AUTHOR_NAME`),
		VERCEL_GIT_PREVIOUS_SHA: d(e, `VERCEL_GIT_PREVIOUS_SHA`),
		VERCEL_GIT_PULL_REQUEST_ID: d(e, `VERCEL_GIT_PULL_REQUEST_ID`)
	}), d = (e, t) => {
		let n = e[t];
		return n === `` ? void 0 : n;
	};
}));
var s = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, s = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, c = (e) => s(n({}, `__esModule`, { value: !0 }), e), l = {};
	o(l, {
		SYMBOL_FOR_REQ_CONTEXT: () => u,
		getContext: () => d
	}), t.exports = c(l);
	let u = Symbol.for(`@vercel/request-context`);
	function d() {
		return globalThis[u]?.get?.() ?? {};
	}
}));
var c = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, c = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, l = (e) => c(n({}, `__esModule`, { value: !0 }), e), u = {};
	o(u, { getDeadline: () => f }), t.exports = l(u);
	var d = s();
	function f() {
		let e = (0, d.getContext)().deadline;
		if (e === void 0) return;
		let t = new Date(e);
		if (!isNaN(t.getTime())) return t;
	}
}));
var l = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, c = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, l = (e) => c(n({}, `__esModule`, { value: !0 }), e), u = {};
	o(u, { waitUntil: () => f }), t.exports = l(u);
	var d = s();
	let f = (e) => {
		if (typeof e != `object` || !e || typeof e.then != `function`) throw TypeError(`waitUntil can only be called with a Promise, got ${typeof e}`);
		return (0, d.getContext)().waitUntil?.(e);
	};
}));
var u = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, s = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, c = (e) => s(n({}, `__esModule`, { value: !0 }), e), l = {};
	o(l, { metric: () => d }), t.exports = c(l);
	let u = Symbol.for(`@vercel/rusty-runtime-ipc`);
	function d(e, t, n) {
		globalThis[u]?.sendMetric?.(e, t, n);
	}
}));
var d = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, s = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, c = (e) => s(n({}, `__esModule`, { value: !0 }), e), l = {};
	o(l, {
		next: () => f,
		rewrite: () => d
	}), t.exports = c(l);
	function u(e, t) {
		if (e?.request?.headers) {
			if (!(e.request.headers instanceof Headers)) throw Error(`request.headers must be an instance of Headers`);
			let n = [];
			for (let [r, i] of e.request.headers) t.set(`x-middleware-request-` + r, i), n.push(r);
			t.set(`x-middleware-override-headers`, n.join(`,`));
		}
	}
	function d(e, t) {
		let n = new Headers(t?.headers ?? {});
		return n.set(`x-middleware-rewrite`, String(e)), u(t, n), new Response(null, {
			...t,
			headers: n
		});
	}
	function f(e) {
		let t = new Headers(e?.headers ?? {});
		return t.set(`x-middleware-next`, `1`), u(e, t), new Response(null, {
			...e,
			headers: t
		});
	}
}));
var f = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, s = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, c = (e) => s(n({}, `__esModule`, { value: !0 }), e), l = {};
	o(l, { InMemoryCache: () => u }), t.exports = c(l);
	var u = class {
		constructor() {
			this.cache = {};
		}
		async get(e) {
			let t = this.cache[e];
			return t ? t.ttl && t.lastModified + t.ttl * 1e3 < Date.now() ? (await this.delete(e), null) : JSON.parse(t.value) : null;
		}
		async set(e, t, n) {
			let r = JSON.stringify(t ?? null);
			this.cache[e] = {
				value: r,
				lastModified: Date.now(),
				ttl: n?.ttl,
				tags: new Set(n?.tags || [])
			};
		}
		async delete(e) {
			delete this.cache[e];
		}
		async expireTag(e) {
			let t = Array.isArray(e) ? e : [e];
			for (let e in this.cache) if (Object.prototype.hasOwnProperty.call(this.cache, e)) {
				let n = this.cache[e];
				t.some((e) => n.tags.has(e)) && delete this.cache[e];
			}
		}
	};
}));
var p = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, s = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, c = (e) => s(n({}, `__esModule`, { value: !0 }), e), l = {};
	o(l, { BuildCache: () => d }), t.exports = c(l);
	var u = m(), d = class {
		constructor({ endpoint: e, headers: t, onError: n, timeout: r = 500 }) {
			this.get = async (e) => {
				let t = new AbortController(), n = setTimeout(() => t.abort(), this.timeout);
				try {
					let r = await fetch(`${this.endpoint}${e}`, {
						headers: this.headers,
						method: `GET`,
						signal: t.signal
					});
					if (r.status === 404) return clearTimeout(n), null;
					if (r.status === 200) {
						if (r.headers.get(u.HEADERS_VERCEL_CACHE_STATE) !== u.PkgCacheState.Fresh) return r.body?.cancel?.(), clearTimeout(n), null;
						let e = await r.json();
						return clearTimeout(n), e;
					}
					throw clearTimeout(n), Error(`Failed to get cache: ${r.statusText}`);
				} catch (e) {
					if (clearTimeout(n), e.name === `AbortError`) {
						let t = Error(`Cache request timed out after ${this.timeout}ms`);
						t.stack = e.stack, this.onError?.(t);
					} else this.onError?.(e);
					return null;
				}
			}, this.set = async (e, t, n) => {
				let r = new AbortController(), i = setTimeout(() => r.abort(), this.timeout);
				try {
					let a = {};
					n?.ttl && (a[u.HEADERS_VERCEL_REVALIDATE] = n.ttl.toString()), n?.tags && n.tags.length > 0 && (a[u.HEADERS_VERCEL_CACHE_TAGS] = n.tags.join(`,`)), n?.name && (a[u.HEADERS_VERCEL_CACHE_ITEM_NAME] = n.name);
					let o = await fetch(`${this.endpoint}${e}`, {
						method: `POST`,
						headers: {
							...this.headers,
							...a
						},
						body: JSON.stringify(t),
						signal: r.signal
					});
					if (clearTimeout(i), o.status !== 200) throw Error(`Failed to set cache: ${o.status} ${o.statusText}`);
				} catch (e) {
					if (clearTimeout(i), e.name === `AbortError`) {
						let t = Error(`Cache request timed out after ${this.timeout}ms`);
						t.stack = e.stack, this.onError?.(t);
					} else this.onError?.(e);
				}
			}, this.delete = async (e) => {
				let t = new AbortController(), n = setTimeout(() => t.abort(), this.timeout);
				try {
					let r = await fetch(`${this.endpoint}${e}`, {
						method: `DELETE`,
						headers: this.headers,
						signal: t.signal
					});
					if (clearTimeout(n), r.status !== 200) throw Error(`Failed to delete cache: ${r.statusText}`);
				} catch (e) {
					if (clearTimeout(n), e.name === `AbortError`) {
						let t = Error(`Cache request timed out after ${this.timeout}ms`);
						t.stack = e.stack, this.onError?.(t);
					} else this.onError?.(e);
				}
			}, this.expireTag = async (e) => {
				let t = new AbortController(), n = setTimeout(() => t.abort(), this.timeout);
				try {
					Array.isArray(e) && (e = e.join(`,`));
					let r = await fetch(`${this.endpoint}revalidate?tags=${e}`, {
						method: `POST`,
						headers: this.headers,
						signal: t.signal
					});
					if (clearTimeout(n), r.status !== 200) throw Error(`Failed to revalidate tag: ${r.statusText}`);
				} catch (e) {
					if (clearTimeout(n), e.name === `AbortError`) {
						let t = Error(`Cache request timed out after ${this.timeout}ms`);
						t.stack = e.stack, this.onError?.(t);
					} else this.onError?.(e);
				}
			}, this.endpoint = e, this.headers = t, this.onError = n, this.timeout = r;
		}
	};
}));
var m = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, c = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, l = (e) => c(n({}, `__esModule`, { value: !0 }), e), u = {};
	o(u, {
		HEADERS_VERCEL_CACHE_ITEM_NAME: () => O,
		HEADERS_VERCEL_CACHE_STATE: () => T,
		HEADERS_VERCEL_CACHE_TAGS: () => D,
		HEADERS_VERCEL_REVALIDATE: () => E,
		PkgCacheState: () => w,
		getCache: () => y
	}), t.exports = l(u);
	var d = s(), m = f(), h = p();
	let g = (e) => {
		let t = 5381;
		for (let n = 0; n < e.length; n++) t = t * 33 ^ e.charCodeAt(n);
		return (t >>> 0).toString(16);
	}, _ = null, v = null, y = (e) => x(() => {
		let e;
		return e = (0, d.getContext)().cache ? (0, d.getContext)().cache : C(process.env.SUSPENSE_CACHE_DEBUG === `true`), e;
	}, b(e));
	function b(e) {
		let t = e?.keyHashFunction || g;
		return (n) => {
			if (!e?.namespace) return t(n);
			let r = e.namespaceSeparator || `$`;
			return `${e.namespace}${r}${t(n)}`;
		};
	}
	function x(e, t) {
		return {
			get: (n) => e().get(t(n)),
			set: (n, r, i) => e().set(t(n), r, {
				...i,
				name: i?.name ?? n
			}),
			delete: (n) => e().delete(t(n)),
			expireTag: (t) => e().expireTag(t)
		};
	}
	let S = !1;
	function C(e) {
		if (_ ||= new m.InMemoryCache(), process.env.RUNTIME_CACHE_DISABLE_BUILD_CACHE === `true`) return e && console.log(`Using InMemoryCache as build cache is disabled`), _;
		let { RUNTIME_CACHE_ENDPOINT: t, RUNTIME_CACHE_HEADERS: n } = process.env;
		if (e && console.log(`Runtime cache environment variables:`, {
			RUNTIME_CACHE_ENDPOINT: t,
			RUNTIME_CACHE_HEADERS: n
		}), !t || !n) return S ||= (console.warn(`Runtime Cache unavailable in this environment. Falling back to in-memory cache.`), !0), _;
		if (!v) {
			let e = {};
			try {
				e = JSON.parse(n);
			} catch (e) {
				return console.error(`Failed to parse RUNTIME_CACHE_HEADERS:`, e), _;
			}
			let r = 500;
			if (process.env.RUNTIME_CACHE_TIMEOUT) {
				let e = parseInt(process.env.RUNTIME_CACHE_TIMEOUT, 10);
				!isNaN(e) && e > 0 ? r = e : console.warn(`Invalid RUNTIME_CACHE_TIMEOUT value: "${process.env.RUNTIME_CACHE_TIMEOUT}". Using default: ${r}ms`);
			}
			v = new h.BuildCache({
				endpoint: t,
				headers: e,
				onError: (e) => console.error(e),
				timeout: r
			});
		}
		return v;
	}
	var w = ((e) => (e.Fresh = `fresh`, e.Stale = `stale`, e.Expired = `expired`, e.NotFound = `notFound`, e.Error = `error`, e))(w || {});
	let T = `x-vercel-cache-state`, E = `x-vercel-revalidate`, D = `x-vercel-cache-tags`, O = `x-vercel-cache-item-name`;
}));
var h = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, l = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, u = (e) => l(n({}, `__esModule`, { value: !0 }), e), d = {};
	o(d, {
		attachDatabasePool: () => y,
		experimental_attachDatabasePool: () => b
	}), t.exports = u(d);
	var f = s(), p = c();
	let m = !!process.env.DEBUG;
	function h(e) {
		if (`options` in e && e.options) {
			if (`idleTimeoutMillis` in e.options) return typeof e.options.idleTimeoutMillis == `number` ? e.options.idleTimeoutMillis : 1e4;
			if (`maxIdleTimeMS` in e.options) return typeof e.options.maxIdleTimeMS == `number` ? e.options.maxIdleTimeMS : 0;
			if (`status` in e) return 5e3;
			if (`connect` in e && `execute` in e) return 3e4;
		}
		if (`config` in e && e.config) {
			if (`connectionConfig` in e.config && e.config.connectionConfig) return e.config.connectionConfig.idleTimeout || 6e4;
			if (`idleTimeout` in e.config) return typeof e.config.idleTimeout == `number` ? e.config.idleTimeout : 6e4;
		}
		return `poolTimeout` in e ? typeof e.poolTimeout == `number` ? e.poolTimeout : 6e4 : `idleTimeout` in e ? typeof e.idleTimeout == `number` ? e.idleTimeout : 0 : 1e4;
	}
	let g = null, _ = () => {};
	function v(e) {
		if (!process.env.VERCEL_URL || !process.env.VERCEL_REGION) return;
		g && (clearTimeout(g), _());
		let t = new Promise((e) => {
			_ = e;
		}), n = (0, p.getDeadline)(), r = n ? n.getTime() - Date.now() - 1e3 : 899e3, i = Math.min(h(e) + 100, Math.max(100, r));
		g = setTimeout(() => {
			_?.(), m && console.log(`Database pool idle timeout reached. Releasing connections.`);
		}, i);
		let a = (0, f.getContext)();
		a?.waitUntil ? a.waitUntil(t) : console.warn(`Pool release event triggered outside of request scope.`);
	}
	function y(e) {
		if (g && (_?.(), clearTimeout(g)), `on` in e && e.on && `options` in e && `idleTimeoutMillis` in e.options) e.on(`release`, () => {
			m && console.log(`Client released from pool`), v(e);
		});
		else if (`on` in e && e.on && `config` in e && e.config && `connectionConfig` in e.config) e.on(`release`, () => {
			m && console.log(`MySQL client released from pool`), v(e);
		});
		else if (`on` in e && e.on && `config` in e && e.config && `idleTimeout` in e.config) e.on(`release`, () => {
			m && console.log(`MySQL2/MariaDB client released from pool`), v(e);
		});
		else if (`on` in e && e.on && `options` in e && e.options && `maxIdleTimeMS` in e.options) e.on(`connectionCheckedOut`, () => {
			m && console.log(`MongoDB connection checked out`), v(e);
		});
		else if (`on` in e && e.on && `options` in e && e.options && `socket` in e.options) e.on(`end`, () => {
			m && console.log(`Redis connection ended`), v(e);
		});
		else throw Error(`Unsupported database pool type`);
	}
	let b = y;
}));
var g = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, c = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, l = (e) => c(n({}, `__esModule`, { value: !0 }), e), u = {};
	o(u, {
		dangerouslyDeleteBySrcImage: () => h,
		dangerouslyDeleteByTag: () => p,
		invalidateBySrcImage: () => m,
		invalidateByTag: () => f
	}), t.exports = l(u);
	var d = s();
	let f = (e) => {
		let t = (0, d.getContext)().purge;
		return t ? t.invalidateByTag(e) : Promise.resolve();
	}, p = (e, t) => {
		let n = (0, d.getContext)().purge;
		return n ? n.dangerouslyDeleteByTag(e, t) : Promise.resolve();
	}, m = (e) => {
		let t = (0, d.getContext)().purge;
		return t ? t.invalidateBySrcImage(e) : Promise.resolve();
	}, h = (e, t) => {
		let n = (0, d.getContext)().purge;
		return n ? n.dangerouslyDeleteBySrcImage(e, t) : Promise.resolve();
	};
}));
var _ = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, c = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, l = (e) => c(n({}, `__esModule`, { value: !0 }), e), u = {};
	o(u, { addCacheTag: () => f }), t.exports = l(u);
	var d = s();
	let f = (e) => {
		let t = (0, d.getContext)().addCacheTag;
		return t ? t(e) : Promise.resolve();
	};
}));
var v = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, c = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, l = (e) => c(n({}, `__esModule`, { value: !0 }), e), u = {};
	o(u, {
		experimental_upgradeWebSocket: () => m,
		upgradeWebSocket: () => p
	}), t.exports = l(u);
	var d = s();
	async function f() {
		try {
			return (await import("./_37.mjs")).WebSocketServer;
		} catch {
			throw Error(`The "ws" package is required for upgradeWebSocket(). Install it with: npm install ws`);
		}
	}
	async function p(e, t = {}) {
		let n = (0, d.getContext)();
		if (typeof n.upgradeWebSocket != `function`) throw Error(`upgradeWebSocket is not available in the current runtime environment. This feature requires a Vercel runtime that supports WebSocket upgrades.`);
		let r = await f(), { req: i, socket: a, head: o } = n.upgradeWebSocket(), s = new r({
			noServer: !0,
			maxPayload: t.maxPayload ?? 262144
		}), c = await new Promise((e, t) => {
			let n = () => {
				a.removeListener(`error`, l), a.removeListener(`close`, u);
			}, r = (e) => {
				if (n(), e instanceof Error) {
					t(e);
					return;
				}
				let r = Error(`WebSocket upgrade failed`);
				r.cause = e, t(r);
			}, c = (t) => {
				n(), e(t);
			}, l = (e) => r(e), u = () => r(Error(`socket closed before the WebSocket upgrade completed`));
			a.once(`error`, l), a.once(`close`, u);
			try {
				s.handleUpgrade(i, a, o, c);
			} catch (e) {
				r(e);
			}
		});
		try {
			await e(c);
		} catch (e) {
			throw c.close(1011, `WebSocket handler failed`), e;
		}
		return new Response(null, { status: 204 });
	}
	let m = p;
}));
var y = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, s = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, c = (e) => s(n({}, `__esModule`, { value: !0 }), e), l = {};
	o(l, { version: () => u }), t.exports = c(l);
	let u = `4.0.8`;
}));
var b = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, s = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, c = (e) => s(n({}, `__esModule`, { value: !0 }), e), l = {};
	o(l, { exchangeVercelOidcToken: () => p }), t.exports = c(l);
	var u = y();
	let d = new class {
		constructor(e) {
			this.maxEntries = e, this.entries = /* @__PURE__ */ new Map();
		}
		get(e) {
			let t = this.entries.get(e);
			if (t !== void 0) {
				if (t.expiresAt <= Date.now()) this.entries.delete(e);
				else return this.entries.delete(e), this.entries.set(e, t), t.token;
			}
		}
		set({ key: e, token: t, expiresAt: n }) {
			for (this.entries.delete(e), this.entries.set(e, {
				token: t,
				expiresAt: n
			}); this.entries.size > this.maxEntries;) {
				let e = this.entries.keys().next().value;
				if (e === void 0) break;
				this.entries.delete(e);
			}
		}
	}(1e3);
	async function f(e) {
		let t = JSON.stringify([
			e.token,
			e.audience,
			e.jti
		]), n = await crypto.subtle.digest(`SHA-256`, new TextEncoder().encode(t));
		return Array.from(new Uint8Array(n)).map((e) => e.toString(16).padStart(2, `0`)).join(``);
	}
	async function p(e) {
		let t = await f(e);
		if (!e.skipCache) {
			let e = d.get(t);
			if (e !== void 0) return e;
		}
		let n = await fetch(`https://oidc.vercel.com/~token`, {
			method: `POST`,
			headers: {
				"Content-Type": `application/json`,
				Accept: `application/json`,
				"User-Agent": `@vercel/oidc@${u.version}`
			},
			body: JSON.stringify({
				token: e.token,
				aud: e.audience,
				...e.jti ? { jti: e.jti } : void 0
			})
		});
		if (!n.ok) throw Error(`Failed to exchange token: ${await m(n)}`);
		let r;
		try {
			r = await n.json();
		} catch {
			throw Error(`Failed to exchange token: response was not valid JSON`);
		}
		if (!r || typeof r != `object` || !(`token` in r) || typeof r.token != `string`) throw Error(`Failed to exchange token: response did not contain a token`);
		let { token: i } = r, a = `expiry` in r && typeof r.expiry == `number` ? r.expiry : void 0;
		if (a !== void 0) {
			let e = a * 1e3;
			e > Date.now() && d.set({
				key: t,
				token: i,
				expiresAt: e
			});
		}
		return i;
	}
	async function m(e) {
		try {
			let t = await e.json();
			if (t && typeof t == `object` && `error` in t && typeof t.error == `string`) return t.error;
		} catch {}
		return e.statusText || `HTTP ${e.status}`;
	}
}));
var x = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, s = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, c = (e) => s(n({}, `__esModule`, { value: !0 }), e), l = {};
	o(l, {
		SYMBOL_FOR_REQ_CONTEXT: () => u,
		getContext: () => d
	}), t.exports = c(l);
	let u = Symbol.for(`@vercel/request-context`);
	function d() {
		return globalThis[u]?.get?.() ?? {};
	}
}));
var S = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, s = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, c = (e) => s(n({}, `__esModule`, { value: !0 }), e), l = {};
	o(l, { getVercelOidcTokenSync: () => d }), t.exports = c(l);
	var u = x();
	function d() {
		let e = (0, u.getContext)().headers?.[`x-vercel-oidc-token`] ?? process.env.VERCEL_OIDC_TOKEN;
		if (!e) throw Error(`The 'x-vercel-oidc-token' header is missing from the request.`);
		return e;
	}
}));
var C = c$1(((n, i) => {
	var a = Object.defineProperty, o = Object.getOwnPropertyDescriptor, s = Object.getOwnPropertyNames, c = Object.prototype.hasOwnProperty, l = (e, t) => {
		for (var n in t) a(e, n, {
			get: t[n],
			enumerable: !0
		});
	}, u = (e, t, n, r) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let i of s(t)) !c.call(e, i) && i !== n && a(e, i, {
			get: () => t[i],
			enumerable: !(r = o(t, i)) || r.enumerable
		});
		return e;
	}, d = (e) => u(a({}, `__esModule`, { value: !0 }), e), f = {};
	l(f, { getVercelOidcToken: () => v }), i.exports = d(f);
	var p = p$1(`node:fs/promises`), m = b(), h = x(), g = S(), _ = t();
	async function v(e) {
		let n = ``, r, i = (0, h.getContext)().headers?.[`x-vercel-oidc-token`] ? null : await y();
		try {
			n = i ?? (0, g.getVercelOidcTokenSync)();
		} catch (e) {
			r = e;
		}
		try {
			let [{ getTokenPayload: r, isExpired: i }, { refreshToken: a }] = await Promise.all([await import("./_33.mjs").then((e) => d$1(e.default)), await import("./_28.mjs").then((e) => d$1(e.default))]);
			(!n || i(r(n), e?.expirationBufferMs)) && (await a(e), n = (0, g.getVercelOidcTokenSync)());
		} catch (e) {
			let t = r instanceof Error ? r.message : ``;
			throw e instanceof Error && (t = `${t}
${e.message}`), t ? new _.VercelOidcTokenError(t) : e;
		}
		return e?.audience && (n = await (0, m.exchangeVercelOidcToken)({
			token: n,
			audience: e.audience,
			jti: e.jti,
			skipCache: e.skipCache
		})), n;
	}
	async function y() {
		let e = process.env.VERCEL_OIDC_TOKEN_FILE;
		if (!e) return null;
		let t = (await (0, p.readFile)(e, `utf8`)).trim();
		if (!t) throw new _.VercelOidcTokenError(`The Vercel OIDC token file is empty: ${e}`);
		return t;
	}
}));
var w = c$1(((e, n$1) => {
	var r = Object.defineProperty, a = Object.getOwnPropertyDescriptor, o = Object.getOwnPropertyNames, s = Object.prototype.hasOwnProperty, c = (e, t) => {
		for (var n in t) r(e, n, {
			get: t[n],
			enumerable: !0
		});
	}, l = (e, t, n, i) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of o(t)) !s.call(e, c) && c !== n && r(e, c, {
			get: () => t[c],
			enumerable: !(i = a(t, c)) || i.enumerable
		});
		return e;
	}, u = (e) => l(r({}, `__esModule`, { value: !0 }), e), d = {};
	c(d, {
		AccessTokenMissingError: () => g.AccessTokenMissingError,
		RefreshAccessTokenFailedError: () => g.RefreshAccessTokenFailedError,
		exchangeVercelOidcToken: () => _.exchangeVercelOidcToken,
		getContext: () => m.getContext,
		getVercelOidcToken: () => f.getVercelOidcToken,
		getVercelOidcTokenSync: () => p.getVercelOidcTokenSync,
		getVercelToken: () => v.getVercelToken,
		verifyVercelOidcToken: () => h.verifyVercelOidcToken
	}), n$1.exports = u(d);
	var f = C(), p = S(), m = x(), h = { verifyVercelOidcToken: async (...e) => (await import("./_36.mjs").then((e) => d$1(e.default))).verifyVercelOidcToken(...e) }, g = n(), _ = b(), v = { getVercelToken: async (...e) => (await import("./_33.mjs").then((e) => d$1(e.default))).getVercelToken(...e) };
}));
var T = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, c = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, l = (e) => c(n({}, `__esModule`, { value: !0 }), e), u = {};
	o(u, {
		unstable_getAffinityHeaders: () => h,
		unstable_getAffinityId: () => m
	}), t.exports = l(u);
	var d = w(), f = s();
	let p = `x-vercel-affinity-id`;
	function m() {
		return (0, f.getContext)().headers?.[p];
	}
	async function h(e) {
		let { affinityId: t, oidc: n } = e;
		if (typeof t != `string` || t.length === 0 || t.length > 256 || /[^\x21-\x7e]/.test(t)) throw TypeError(`affinityId must contain 1 to 256 visible ASCII characters, without spaces`);
		let r = { [p]: t };
		return n === !0 && (r[`x-vercel-trusted-oidc-idp-token`] = await (0, d.getVercelOidcToken)()), r;
	}
}));
var functions_CONQeVM9_default = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, s = Object.prototype.hasOwnProperty, f = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, p = (e, t, a, o) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !s.call(e, c) && c !== a && n(e, c, {
			get: () => t[c],
			enumerable: !(o = r(t, c)) || o.enumerable
		});
		return e;
	}, y = (e) => p(n({}, `__esModule`, { value: !0 }), e), b = {};
	f(b, {
		addCacheTag: () => j.addCacheTag,
		attachDatabasePool: () => k.attachDatabasePool,
		dangerouslyDeleteBySrcImage: () => A.dangerouslyDeleteBySrcImage,
		dangerouslyDeleteByTag: () => A.dangerouslyDeleteByTag,
		experimental_attachDatabasePool: () => k.experimental_attachDatabasePool,
		experimental_upgradeWebSocket: () => M.experimental_upgradeWebSocket,
		geolocation: () => x.geolocation,
		getCache: () => O.getCache,
		getDeadline: () => C.getDeadline,
		getEnv: () => S.getEnv,
		invalidateBySrcImage: () => A.invalidateBySrcImage,
		invalidateByTag: () => A.invalidateByTag,
		ipAddress: () => x.ipAddress,
		metric: () => E.metric,
		next: () => D.next,
		rewrite: () => D.rewrite,
		unstable_getAffinityHeaders: () => N.unstable_getAffinityHeaders,
		unstable_getAffinityId: () => N.unstable_getAffinityId,
		upgradeWebSocket: () => M.upgradeWebSocket,
		waitUntil: () => w.waitUntil
	}), t.exports = y(b);
	var x = a(), S = o(), C = c(), w = l(), E = u(), D = d(), O = m(), k = h(), A = g(), j = _(), M = v(), N = T();
}))();
export { functions_CONQeVM9_default };
