import { c } from "./eve7.mjs";
var t = c(((e, t) => {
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
	o(l, { VercelOidcTokenError: () => u }), t.exports = c(l);
	var u = class extends Error {
		constructor(e, t) {
			super(e), this.name = `VercelOidcTokenError`, this.cause = t;
		}
		toString() {
			return this.cause ? `${this.name}: ${this.message}: ${this.cause}` : `${this.name}: ${this.message}`;
		}
	};
}));
var n = c(((e, t) => {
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
		AccessTokenMissingError: () => u,
		RefreshAccessTokenFailedError: () => d
	}), t.exports = c(l);
	var u = class extends Error {
		constructor() {
			super(`No authentication found. Please log in with the Vercel CLI (vercel login).`), this.name = `AccessTokenMissingError`;
		}
	}, d = class extends Error {
		constructor(e) {
			super(`Failed to refresh authentication token.`), this.name = `RefreshAccessTokenFailedError`, e !== void 0 && (this.cause = e);
		}
	};
}));
export { n, t };
