import { c as c$1, d, p } from "./eve7.mjs";
import { n as n$1, t as t$1 } from "./eve34.mjs";
var a$1 = c$1(((e, t) => {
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
	let u = `4.0.9`;
}));
var o$1 = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, o = Object.prototype.hasOwnProperty, s = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, c = (e, t, a, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !o.call(e, c) && c !== a && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, l = (e) => c(n({}, `__esModule`, { value: !0 }), e), u = {};
	s(u, { exchangeVercelOidcToken: () => m }), t.exports = l(u);
	var d = a$1();
	let f = new class {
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
	async function p(e) {
		let t = JSON.stringify([
			e.token,
			e.audience,
			e.jti
		]), n = await crypto.subtle.digest(`SHA-256`, new TextEncoder().encode(t));
		return Array.from(new Uint8Array(n)).map((e) => e.toString(16).padStart(2, `0`)).join(``);
	}
	async function m(e) {
		let t = await p(e);
		if (!e.skipCache) {
			let e = f.get(t);
			if (e !== void 0) return e;
		}
		let n = await fetch(`https://oidc.vercel.com/~token`, {
			method: `POST`,
			headers: {
				"Content-Type": `application/json`,
				Accept: `application/json`,
				"User-Agent": `@vercel/oidc@${d.version}`
			},
			body: JSON.stringify({
				token: e.token,
				aud: e.audience,
				...e.jti ? { jti: e.jti } : void 0
			})
		});
		if (!n.ok) throw Error(`Failed to exchange token: ${await h(n)}`);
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
			e > Date.now() && f.set({
				key: t,
				token: i,
				expiresAt: e
			});
		}
		return i;
	}
	async function h(e) {
		try {
			let t = await e.json();
			if (t && typeof t == `object` && `error` in t && typeof t.error == `string`) return t.error;
		} catch {}
		return e.statusText || `HTTP ${e.status}`;
	}
}));
var s$1 = c$1(((e, t) => {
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
	o(u, { getVercelOidcTokenSync: () => f }), t.exports = l(u);
	var d = s$1();
	function f() {
		let e = (0, d.getContext)().headers?.[`x-vercel-oidc-token`] ?? process.env.VERCEL_OIDC_TOKEN;
		if (!e) throw Error(`The 'x-vercel-oidc-token' header is missing from the request.`);
		return e;
	}
}));
var l = c$1(((n, i) => {
	var a = Object.defineProperty, l = Object.getOwnPropertyDescriptor, u = Object.getOwnPropertyNames, d$1 = Object.prototype.hasOwnProperty, f = (e, t) => {
		for (var n in t) a(e, n, {
			get: t[n],
			enumerable: !0
		});
	}, p$1 = (e, t, n, r) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let i of u(t)) !d$1.call(e, i) && i !== n && a(e, i, {
			get: () => t[i],
			enumerable: !(r = l(t, i)) || r.enumerable
		});
		return e;
	}, m = (e) => p$1(a({}, `__esModule`, { value: !0 }), e), h = {};
	f(h, { getVercelOidcToken: () => x }), i.exports = m(h);
	var g = p(`node:fs/promises`), _ = o$1(), v = s$1(), y = c(), b = t$1();
	async function x(e) {
		let n = ``, r, i = (0, v.getContext)().headers?.[`x-vercel-oidc-token`] ? null : await S();
		try {
			n = i ?? (0, y.getVercelOidcTokenSync)();
		} catch (e) {
			r = e;
		}
		try {
			let [{ getTokenPayload: r, isExpired: i }, { refreshToken: a }] = await Promise.all([await import("./_31.mjs").then((e) => d(e.default)), await import("./_30.mjs").then((e) => d(e.default))]);
			(!n || i(r(n), e?.expirationBufferMs)) && (await a(e), n = (0, y.getVercelOidcTokenSync)());
		} catch (e) {
			let t = r instanceof Error ? r.message : ``;
			throw e instanceof Error && (t = `${t}
${e.message}`), t ? new b.VercelOidcTokenError(t) : e;
		}
		return e?.audience && (n = await (0, _.exchangeVercelOidcToken)({
			token: n,
			audience: e.audience,
			jti: e.jti,
			skipCache: e.skipCache
		})), n;
	}
	async function S() {
		let e = process.env.VERCEL_OIDC_TOKEN_FILE;
		if (!e) return null;
		let t = (await (0, g.readFile)(e, `utf8`)).trim();
		if (!t) throw new b.VercelOidcTokenError(`The Vercel OIDC token file is empty: ${e}`);
		return t;
	}
}));
var t = c$1(((e, n) => {
	var r = Object.defineProperty, a = Object.getOwnPropertyDescriptor, u = Object.getOwnPropertyNames, d$2 = Object.prototype.hasOwnProperty, f = (e, t) => {
		for (var n in t) r(e, n, {
			get: t[n],
			enumerable: !0
		});
	}, p = (e, t, n, i) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let o of u(t)) !d$2.call(e, o) && o !== n && r(e, o, {
			get: () => t[o],
			enumerable: !(i = a(t, o)) || i.enumerable
		});
		return e;
	}, m = (e) => p(r({}, `__esModule`, { value: !0 }), e), h = {};
	f(h, {
		AccessTokenMissingError: () => b.AccessTokenMissingError,
		RefreshAccessTokenFailedError: () => b.RefreshAccessTokenFailedError,
		exchangeVercelOidcToken: () => x.exchangeVercelOidcToken,
		getContext: () => v.getContext,
		getVercelOidcToken: () => g.getVercelOidcToken,
		getVercelOidcTokenSync: () => _.getVercelOidcTokenSync,
		getVercelToken: () => S.getVercelToken,
		verifyVercelOidcToken: () => y.verifyVercelOidcToken
	}), n.exports = m(h);
	var g = l(), _ = c(), v = s$1(), y = { verifyVercelOidcToken: async (...e) => (await import("./_34.mjs").then((e) => d(e.default))).verifyVercelOidcToken(...e) }, b = n$1(), x = o$1(), S = { getVercelToken: async (...e) => (await import("./_31.mjs").then((e) => d(e.default))).getVercelToken(...e) };
}))();
t.AccessTokenMissingError;
t.RefreshAccessTokenFailedError;
t.getContext;
var a = t.getVercelOidcToken;
t.getVercelOidcTokenSync;
t.getVercelToken;
export { a };
