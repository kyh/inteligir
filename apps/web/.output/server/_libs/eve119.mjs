import { l as l$1 } from "./eve7.mjs";
const t = new TextEncoder();
const n = new TextDecoder();
const r = new TextDecoder(`utf-8`, { fatal: !0 });
function a(...e) {
	let t = e.reduce((e, { length: t }) => e + t, 0), n = new Uint8Array(t), r = 0;
	for (let t of e) n.set(t, r), r += t.length;
	return n;
}
const l = /[^\x00-\x7f]/;
function u(e) {
	if (typeof e == `string` && e.length >= 128) {
		if (l.test(e)) throw TypeError(`non-ASCII string encountered in encode()`);
		return t.encode(e);
	}
	let n = new Uint8Array(e.length);
	for (let t = 0; t < e.length; t++) {
		let r = e.charCodeAt(t);
		if (r > 127) throw TypeError(`non-ASCII string encountered in encode()`);
		n[t] = r;
	}
	return n;
}
function d(e, t = !1) {
	if (Uint8Array.prototype.toBase64) return e.toBase64({
		alphabet: t ? `base64url` : `base64`,
		omitPadding: t
	});
	let n = 32768, r = [];
	for (let t = 0; t < e.length; t += n) r.push(String.fromCharCode.apply(null, e.subarray(t, t + n)));
	let i = btoa(r.join(``));
	return t ? i.replace(/=/g, ``).replace(/\+/g, `-`).replace(/\//g, `_`) : i;
}
function f(e, t = !1) {
	if (Uint8Array.fromBase64) return Uint8Array.fromBase64(e, { alphabet: t ? `base64url` : `base64` });
	if (t) {
		if (e.includes(`+`) || e.includes(`/`)) throw TypeError(`Invalid base64url`);
		e = e.replace(/-/g, `+`).replace(/_/g, `/`);
	}
	let n = atob(e), r = new Uint8Array(n.length);
	for (let e = 0; e < n.length; e++) r[e] = n.charCodeAt(e);
	return r;
}
l$1({
	JOSEAlgNotAllowed: () => v,
	JOSEError: () => h,
	JOSENotSupported: () => y,
	JWEDecryptionFailed: () => b,
	JWEInvalid: () => x,
	JWKInvalid: () => w,
	JWKSInvalid: () => T,
	JWKSMultipleMatchingKeys: () => D,
	JWKSNoMatchingKey: () => E,
	JWKSTimeout: () => O,
	JWSInvalid: () => S,
	JWSSignatureVerificationFailed: () => k,
	JWTClaimValidationFailed: () => g,
	JWTExpired: () => _,
	JWTInvalid: () => C
});
var h = class extends Error {
	static code = `ERR_JOSE_GENERIC`;
	code = `ERR_JOSE_GENERIC`;
	constructor(e, t) {
		super(e, t), this.name = this.constructor.name, Error.captureStackTrace?.(this, this.constructor);
	}
};
var g = class extends h {
	static code = `ERR_JWT_CLAIM_VALIDATION_FAILED`;
	code = `ERR_JWT_CLAIM_VALIDATION_FAILED`;
	claim;
	reason;
	payload;
	constructor(e, t, n = `unspecified`, r = `unspecified`) {
		super(e, { cause: {
			claim: n,
			reason: r,
			payload: t
		} }), this.claim = n, this.reason = r, this.payload = t;
	}
};
var _ = class extends h {
	static code = `ERR_JWT_EXPIRED`;
	code = `ERR_JWT_EXPIRED`;
	claim;
	reason;
	payload;
	constructor(e, t, n = `unspecified`, r = `unspecified`) {
		super(e, { cause: {
			claim: n,
			reason: r,
			payload: t
		} }), this.claim = n, this.reason = r, this.payload = t;
	}
};
var v = class extends h {
	static code = `ERR_JOSE_ALG_NOT_ALLOWED`;
	code = `ERR_JOSE_ALG_NOT_ALLOWED`;
};
var y = class extends h {
	static code = `ERR_JOSE_NOT_SUPPORTED`;
	code = `ERR_JOSE_NOT_SUPPORTED`;
};
var b = class extends h {
	static code = `ERR_JWE_DECRYPTION_FAILED`;
	code = `ERR_JWE_DECRYPTION_FAILED`;
	constructor(e = `decryption operation failed`, t) {
		super(e, t);
	}
};
var x = class extends h {
	static code = `ERR_JWE_INVALID`;
	code = `ERR_JWE_INVALID`;
};
var S = class extends h {
	static code = `ERR_JWS_INVALID`;
	code = `ERR_JWS_INVALID`;
};
var C = class extends h {
	static code = `ERR_JWT_INVALID`;
	code = `ERR_JWT_INVALID`;
};
var w = class extends h {
	static code = `ERR_JWK_INVALID`;
	code = `ERR_JWK_INVALID`;
};
var T = class extends h {
	static code = `ERR_JWKS_INVALID`;
	code = `ERR_JWKS_INVALID`;
};
var E = class extends h {
	static code = `ERR_JWKS_NO_MATCHING_KEY`;
	code = `ERR_JWKS_NO_MATCHING_KEY`;
	constructor(e = `no applicable key found in the JSON Web Key Set`, t) {
		super(e, t);
	}
};
var D = class extends h {
	[Symbol.asyncIterator] = async function* () {};
	static code = `ERR_JWKS_MULTIPLE_MATCHING_KEYS`;
	code = `ERR_JWKS_MULTIPLE_MATCHING_KEYS`;
	constructor(e = `multiple matching keys found in the JSON Web Key Set`, t) {
		super(e, t);
	}
};
var O = class extends h {
	static code = `ERR_JWKS_TIMEOUT`;
	code = `ERR_JWKS_TIMEOUT`;
	constructor(e = `request timed out`, t) {
		super(e, t);
	}
};
var k = class extends h {
	static code = `ERR_JWS_SIGNATURE_VERIFICATION_FAILED`;
	code = `ERR_JWS_SIGNATURE_VERIFICATION_FAILED`;
	constructor(e = `signature verification failed`, t) {
		super(e, t);
	}
};
l$1({
	decode: () => j,
	encode: () => M
});
function j(e) {
	try {
		return f(typeof e == `string` ? e : n.decode(e), !0);
	} catch (e) {
		throw TypeError(`The input to be decoded is not correctly encoded.`, { cause: e });
	}
}
function M(e) {
	return d(typeof e == `string` ? t.encode(e) : e, !0);
}
function P(e) {
	if (typeof e != `object` || !e || Object.prototype.toString.call(e) !== `[object Object]`) return !1;
	let t = Object.getPrototypeOf(e);
	return t === null || Object.getPrototypeOf(t) === null;
}
function ee(e) {
	return P(e) && Array.isArray(e.keys) && Array.from(e.keys).every(P);
}
function te(...e) {
	let t = /* @__PURE__ */ new Set();
	for (let n of e) if (n) for (let e of Object.keys(n)) {
		if (t.has(e)) return !1;
		t.add(e);
	}
	return !0;
}
function I(e, t, n) {
	try {
		return j(e);
	} catch (e) {
		throw new n(`Failed to base64url decode the ${t}`, { cause: e });
	}
}
function ne(e, t, n) {
	try {
		return u(e);
	} catch (e) {
		throw new n(`The ${t} is not a valid base64url string`, { cause: e });
	}
}
function re(e, t, n) {
	let i;
	try {
		i = JSON.parse(r.decode(j(e)));
	} catch (e) {
		throw new t(n, { cause: e });
	}
	if (!P(i)) throw new t(n);
	return i;
}
const ie = {
	__proto__: null,
	b64: !0
};
function oe(e, t) {
	if (t !== void 0 && (!Array.isArray(t) || t.some((e) => typeof e != `string`))) throw TypeError(`"${e}" option must be an array of strings`);
	return t === void 0 ? void 0 : new Set(t);
}
function L(e, t, n, r, i) {
	if (i.crit !== void 0 && r?.crit === void 0) throw new e(`"crit" (Critical) Header Parameter MUST be integrity protected`);
	if (!r || r.crit === void 0) return [];
	if (!Array.isArray(r.crit) || r.crit.length === 0 || r.crit.some((e) => typeof e != `string` || e.length === 0)) throw new e(`"crit" (Critical) Header Parameter MUST be an array of non-empty strings when present`);
	let a = n === void 0 ? t : {
		__proto__: null,
		...n,
		...t
	};
	for (let t of r.crit) {
		if (!(t in a)) throw new y(`Extension Header Parameter "${t}" is not recognized`);
		if (!Object.hasOwn(i, t) || i[t] === void 0) throw new e(`Extension Header Parameter "${t}" is missing`);
		if (a[t] && (!Object.hasOwn(r, t) || r[t] === void 0)) throw new e(`Extension Header Parameter "${t}" MUST be integrity protected`);
	}
	return r.crit;
}
function ce(e, t) {
	if (t.includes(`b64`)) {
		let t = e.b64;
		if (typeof t != `boolean`) throw new S(`The "b64" (base64url-encode payload) Header Parameter must be a boolean`);
		return t;
	}
	return !0;
}
const ue = (e) => e[Symbol.toStringTag];
const de = (e, t, n) => {
	let { alg: r } = e;
	if (t.use !== void 0) {
		let e = n === `sign` || n === `verify` ? `sig` : `enc`;
		if (t.use !== e) throw TypeError(`Invalid key for this operation, its "use" must be "${e}" when present`);
	}
	if (t.alg !== void 0 && t.alg !== r) throw TypeError(`Invalid key for this operation, its "alg" must be "${r}" when present`);
	if (Array.isArray(t.key_ops)) {
		let r = n === `encrypt` || n === `decrypt` ? e.ops?.[n === `encrypt` ? 0 : 1] : n;
		if (r && !t.key_ops.includes(r)) throw TypeError(`Invalid key for this operation, its "key_ops" must include "${r}" when present`);
	}
};
async function R(e, t, n) {
	let { alg: r, secret: i } = e, a = n === `decrypt` || n === `sign`;
	if (i && t instanceof Uint8Array) return t;
	let o, s;
	if (P(t)) {
		if (o = we(t), typeof o.kty != `string`) throw ve(r, t, i);
		if (!(i ? o.kty === `oct` && typeof o.k == `string` : o.kty !== `oct` && (a ? o.kty === `AKP` && typeof o.priv == `string` || typeof o.d == `string` : o.d === void 0 && o.priv === void 0))) throw TypeError(i ? `JSON Web Key for symmetric algorithms must have JWK "kty" (Key Type) equal to "oct" and the JWK "k" (Key Value) present` : `JSON Web Key for this operation must be a ${a ? `private` : `public`} JWK`);
		if (de(e, o, n), o.kty === `oct`) return j(o.k);
		if (!Object.isFrozen(t)) {
			let { key_ops: e } = t;
			Array.isArray(e) && Object.freeze(e), Object.freeze(t);
		}
	} else {
		if (!ge(t)) throw ve(r, t, i);
		let e = i ? `secret` : a ? `private` : `public`;
		if (t.type !== e && (i || [
			`secret`,
			`public`,
			`private`
		].includes(t.type))) throw TypeError(`${ue(t)} instances must be of type "${e}" for the ${r} algorithm`);
		if (z(t)) return t;
		if (s = t, s.type === `secret`) return s.export();
	}
	fe ||= /* @__PURE__ */ new WeakMap();
	let c = t, l = fe.get(c);
	if (l?.[r]) return l[r];
	if (l || fe.set(c, l = {}), s && typeof s.toCryptoKey == `function`) {
		let t = s.type === `public`, n = pe[s.asymmetricKeyDetails?.namedCurve], i = e.resolve?.({
			crv: n,
			asymmetricKeyType: s.asymmetricKeyType
		}) ?? e.subtle;
		return l[r] = s.toCryptoKey(i, t, e.usages[+!t]);
	}
	return o ??= s.export({ format: `jwk` }), o.alg = r, l[r] = await V(e, o);
}
let fe;
const pe = {
	__proto__: null,
	prime256v1: `P-256`,
	secp384r1: `P-384`,
	secp521r1: `P-521`
};
const z = (e) => {
	if (e?.[Symbol.toStringTag] === `CryptoKey`) return !0;
	try {
		return e instanceof CryptoKey;
	} catch {
		return !1;
	}
};
const he = (e) => e?.[Symbol.toStringTag] === `KeyObject`;
const ge = (e) => z(e) || he(e);
function _e(e, t, ...n) {
	if (n.length > 2) {
		let t = n.pop();
		e += `one of type ${n.join(`, `)}, or ${t}.`;
	} else n.length === 2 ? e += `one of type ${n[0]} or ${n[1]}.` : e += `of type ${n[0]}.`;
	return t == null ? e += ` Received ${t}` : typeof t == `function` && t.name ? e += ` Received function ${t.name}` : typeof t == `object` && t && t.constructor?.name && (e += ` Received an instance of ${t.constructor.name}`), e;
}
function ve(e, t, n) {
	let r = [
		`CryptoKey`,
		`KeyObject`,
		`JSON Web Key`
	];
	return n && r.push(`Uint8Array`), TypeError(_e(`Key for the ${e} algorithm must be `, t, ...r));
}
const ye = (e, t = `algorithm.name`) => TypeError(`CryptoKey does not support this operation, its ${t} must be ${e}`);
function be(e, t) {
	if (t && !e.usages.includes(t)) throw TypeError(`CryptoKey does not support this operation, its usages must include ${t}.`);
}
function xe(e, t) {
	let { modulusLength: n } = t.algorithm;
	if (typeof n != `number` || n < 2048) throw TypeError(`${e} requires key modulusLength to be 2048 bits or larger`);
}
function Se(e, t, n) {
	let r = e.algorithm;
	if (r.name !== t.name) throw ye(t.name);
	if (t.hash && r.hash?.name !== t.hash) throw ye(t.hash, `algorithm.hash`);
	if (t.namedCurve && r.namedCurve !== t.namedCurve) throw ye(t.namedCurve, `algorithm.namedCurve`);
	if (t.length !== void 0 && r.length !== t.length) throw ye(t.length, `algorithm.length`);
	be(e, n);
}
function Ce(e) {
	return {
		__proto__: null,
		...e
	};
}
function we(e) {
	let t = Ce(e);
	if (t.ext !== void 0 && typeof t.ext != `boolean`) throw TypeError(`"ext" (Extractable) Parameter must be a boolean`);
	if (t.key_ops !== void 0) {
		let e = t.key_ops, n = Array.isArray(e) ? [...e] : void 0;
		if (!n || n.some((e) => typeof e != `string`) || new Set(n).size !== n.length) throw TypeError(`"key_ops" (Key Operations) Parameter must be an array of unique strings`);
		t.key_ops = n;
	}
	return t;
}
async function V(e, t, n) {
	if (!e.kty.includes(t.kty)) throw new y(`Invalid or unsupported JWK "alg" (Algorithm) Parameter value`);
	let r = e.resolve?.({
		kty: t.kty,
		crv: t.crv
	}) ?? e.subtle, i = !!(t.d || t.priv), a = {
		...t,
		ext: n ?? t.ext
	};
	return a.kty !== `AKP` && delete a.alg, delete a.use, crypto.subtle.importKey(`jwk`, a, r, a.ext ?? !i, t.key_ops ?? e.usages[+!!i]);
}
async function H(e, t, n, r = !1) {
	return e instanceof Uint8Array && (e = await crypto.subtle.importKey(`raw`, e, t, r, [n])), Se(e, t, n), e;
}
function Le(e) {
	let t = { __proto__: null };
	for (let n in e) t[n] = {
		...e[n],
		alg: n
	};
	return t;
}
const Re = [[`encrypt`, `wrapKey`], [`decrypt`, `unwrapKey`]];
const ze = [[], [`deriveBits`]];
const Be = [[], []];
function Ve(e) {
	return {
		kty: [`RSA`],
		mode: `key-encryption`,
		subtle: {
			name: `RSA-OAEP`,
			hash: `SHA-${e}`
		},
		usages: Re,
		ops: [`wrapKey`, `unwrapKey`]
	};
}
function He(e) {
	return {
		kty: [`EC`, `OKP`],
		mode: e,
		subtle: { name: `ECDH` },
		resolve: ({ kty: e, crv: t, asymmetricKeyType: n }) => {
			if (t === `X25519` || n === `x25519`) return { name: `X25519` };
			if (e === `OKP`) throw new y(`Invalid or unsupported JWK "alg" (Algorithm) Parameter value`);
			return {
				name: `ECDH`,
				namedCurve: t
			};
		},
		usages: ze,
		ops: [void 0, `deriveBits`]
	};
}
function U(e, t = !1) {
	return {
		kty: [`oct`],
		mode: `key-wrapping`,
		secret: !0,
		subtle: {
			name: t ? `AES-GCM` : `AES-KW`,
			length: e
		},
		usages: Be,
		ops: t ? [`encrypt`, `decrypt`] : [`wrapKey`, `unwrapKey`]
	};
}
function Ue() {
	return {
		kty: [`oct`],
		mode: `key-wrapping`,
		secret: !0,
		subtle: { name: `PBKDF2` },
		usages: Be,
		ops: [`deriveBits`, `deriveBits`]
	};
}
Le({
	dir: {
		kty: [`oct`],
		mode: `direct-encryption`,
		secret: !0,
		subtle: { name: `AES-GCM` },
		usages: Be,
		ops: [`encrypt`, `decrypt`]
	},
	"RSA-OAEP": Ve(1),
	"RSA-OAEP-256": Ve(256),
	"RSA-OAEP-384": Ve(384),
	"RSA-OAEP-512": Ve(512),
	"ECDH-ES": He(`direct-key-agreement`),
	"ECDH-ES+A128KW": He(`key-agreement-with-key-wrapping`),
	"ECDH-ES+A192KW": He(`key-agreement-with-key-wrapping`),
	"ECDH-ES+A256KW": He(`key-agreement-with-key-wrapping`),
	A128KW: U(128),
	A192KW: U(192),
	A256KW: U(256),
	A128GCMKW: U(128, !0),
	A192GCMKW: U(192, !0),
	A256GCMKW: U(256, !0),
	"PBES2-HS256+A128KW": Ue(),
	"PBES2-HS384+A192KW": Ue(),
	"PBES2-HS512+A256KW": Ue()
});
const Ge = [`encrypt`, `decrypt`];
function W(e, t = !1) {
	return {
		kty: [`oct`],
		secret: !0,
		subtle: {
			name: t ? `AES-CBC` : `AES-GCM`,
			length: e
		},
		usages: Be,
		ops: Ge,
		cekBits: e,
		ivBits: t ? 128 : 96,
		cbc: t
	};
}
Le({
	A128GCM: W(128),
	A192GCM: W(192),
	A256GCM: W(256),
	"A128CBC-HS256": W(256, !0),
	"A192CBC-HS384": W(384, !0),
	"A256CBC-HS512": W(512, !0)
});
const Nt = [[`verify`], [`sign`]];
function Pt(e) {
	let t = {
		name: `HMAC`,
		hash: `SHA-${e}`
	};
	return {
		kty: [`oct`],
		secret: !0,
		subtle: t,
		signing: t,
		usages: Nt
	};
}
function q(e, t) {
	let n = {
		name: t ? `RSA-PSS` : `RSASSA-PKCS1-v1_5`,
		hash: `SHA-${e}`
	};
	return {
		kty: [`RSA`],
		subtle: n,
		signing: t ? {
			...n,
			saltLength: t
		} : n,
		usages: Nt,
		minRsaBits: 2048
	};
}
function Ft(e, t) {
	return {
		kty: [`EC`],
		crv: e,
		subtle: {
			name: `ECDSA`,
			namedCurve: e
		},
		signing: {
			name: `ECDSA`,
			hash: `SHA-${t}`
		},
		usages: Nt
	};
}
function It() {
	let e = { name: `Ed25519` };
	return {
		kty: [`OKP`],
		crv: `Ed25519`,
		subtle: e,
		signing: e,
		usages: Nt
	};
}
function Lt(e) {
	let t = { name: `ML-DSA-${e}` };
	return {
		kty: [`AKP`],
		subtle: t,
		signing: t,
		usages: Nt
	};
}
const Rt = Le({
	HS256: Pt(256),
	HS384: Pt(384),
	HS512: Pt(512),
	RS256: q(256),
	RS384: q(384),
	RS512: q(512),
	PS256: q(256, 32),
	PS384: q(384, 48),
	PS512: q(512, 64),
	ES256: Ft(`P-256`, 256),
	ES384: Ft(`P-384`, 384),
	ES512: Ft(`P-521`, 512),
	EdDSA: It(),
	Ed25519: It(),
	"ML-DSA-44": Lt(44),
	"ML-DSA-65": Lt(65),
	"ML-DSA-87": Lt(87)
});
function zt(e) {
	let t = typeof e == `string` ? Rt[e] : void 0;
	if (!t) throw new y(`alg ${e} is not supported either by JOSE or your javascript runtime`);
	return t;
}
function Vt(e) {
	return [e && oe(`algorithms`, e.algorithms), e?.crit];
}
function Ht(e) {
	return e === void 0 ? {} : re(e, S, `JWS Protected Header is invalid`);
}
function Wt(e) {
	try {
		return u(e);
	} catch (e) {
		throw new S(`JWS Compact Serialization payload must use only ASCII characters`, { cause: e });
	}
}
async function Gt(e, t, n, r, i) {
	let { protected: o, header: s, payload: c } = e, l = i ?? Ht(o);
	if (!te(l, s)) throw new S(`JWS Protected and JWS Unprotected Header Parameter names must be disjoint`);
	let d = {
		...l,
		...s
	}, f = ce(l, L(S, ie, t[1], l, d)), { alg: p } = d;
	if (typeof p != `string` || !p) throw new S(`JWS "alg" (Algorithm) Header Parameter missing or invalid`);
	if (t[0] && !t[0].has(p)) throw new v(`"alg" (Algorithm) Header Parameter value not allowed`);
	if (f) {
		if (typeof c != `string`) throw new S(`JWS Payload must be a string`);
	} else if (typeof c != `string` && !(c instanceof Uint8Array)) throw new S(`JWS Payload must be a string or an Uint8Array instance`);
	let m = f || typeof c != `string` ? c : r(c), h = !1;
	typeof n == `function` && (n = await n(l, e), h = !0);
	let g = zt(p), _ = a(o === void 0 ? /* @__PURE__ */ new Uint8Array() : u(o), u(`.`), typeof m == `string` ? t[2] ??= ne(m, `payload`, S) : m), y = I(e.signature, `signature`, S), b = await R(g, n, `verify`), x = await H(b, g.subtle, `verify`);
	g.minRsaBits && xe(g.alg, x);
	let C = !1;
	try {
		C = await crypto.subtle.verify(g.signing, x, y, _);
	} catch (e) {
		throw new k(void 0, { cause: e });
	}
	if (!C) throw new k();
	let w = { payload: typeof m == `string` ? I(m, `payload`, S) : m };
	return o !== void 0 && (w.protectedHeader = l), s !== void 0 && (w.unprotectedHeader = s), h ? [{
		...w,
		key: b
	}, f] : [w, f];
}
async function Kt(e, t, r) {
	if (e instanceof Uint8Array && (e = n.decode(e)), typeof e != `string`) throw new S(`Compact JWS must be a string or Uint8Array`);
	let { 0: i, 1: a, 2: o, length: s } = e.split(`.`);
	if (s !== 3) throw new S(`Invalid Compact JWS`);
	return Gt({
		payload: a,
		protected: i,
		signature: o
	}, t, r, Wt);
}
const Zt = (e) => Math.floor(e.getTime() / 1e3);
const Qt = {
	s: 1,
	m: 60,
	h: 3600,
	d: 86400,
	w: 604800,
	y: 31557600
};
const $t = /^(\+|\-)? ?(\d+|\d+\.\d+) ?(seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)(?: (ago|from now))?$/i;
const J = `check_failed`;
function en() {
	throw TypeError(`Invalid time period format`);
}
function tn(e) {
	typeof e != `string` && en();
	let t = $t.exec(e);
	(!t || t[4] && t[1]) && en();
	let n = parseFloat(t[2]), r = Math.round(n * Qt[t[3][0].toLowerCase()]);
	return Number.isFinite(r) || en(), t[1] === `-` || t[4] === `ago` ? -r : r;
}
function Y(e, t) {
	if (!Number.isFinite(t)) throw TypeError(`Invalid ${e} input`);
	return t;
}
const on = (e) => {
	let t = e.toLowerCase();
	return e.includes(`/`) ? t : `application/${t}`;
};
const sn = (e, t) => typeof e == `string` ? t.includes(e) : Array.isArray(e) ? t.some((t) => e.includes(t)) : !1;
function cn(e, t, n = !1) {
	let r = e[t];
	if (r !== void 0 || n) {
		if (typeof r != `number`) throw new g(`"${t}" claim must be a number`, e, t, `invalid`);
		return r;
	}
}
function ln(e, t) {
	throw new g(`unexpected "${t}" claim value`, e, t, J);
}
function un(e, t, n = {}) {
	let i;
	try {
		i = JSON.parse(r.decode(t));
	} catch (e) {
		throw new C(`JWT Claims Set must be a top-level JSON object`, { cause: e });
	}
	if (!P(i)) throw new C(`JWT Claims Set must be a top-level JSON object`);
	let { typ: a } = n;
	if (a !== void 0 && (typeof e.typ != `string` || on(e.typ) !== on(a))) throw new g(`unexpected "typ" JWT header value`, i, `typ`, J);
	let { requiredClaims: o = [], issuer: s, subject: c, audience: l, maxTokenAge: u } = n, d = [...o];
	u !== void 0 && d.push(`iat`), l !== void 0 && d.push(`aud`), c !== void 0 && d.push(`sub`), s !== void 0 && d.push(`iss`);
	for (let e of new Set(d.reverse())) if (!Object.hasOwn(i, e)) throw new g(`missing required "${e}" claim`, i, e, `missing`);
	s !== void 0 && !(Array.isArray(s) ? s : [s]).includes(i.iss) && ln(i, `iss`), c !== void 0 && i.sub !== c && ln(i, `sub`), l !== void 0 && !sn(i.aud, typeof l == `string` ? [l] : l) && ln(i, `aud`);
	let { clockTolerance: f } = n, p = 0;
	if (typeof f == `string`) p = tn(f);
	else if (f !== void 0) {
		if (typeof f != `number`) throw TypeError(`Invalid clockTolerance option type`);
		p = f;
	}
	if (Y(`clockTolerance option`, p), p < 0) throw TypeError(`Invalid clockTolerance option input`);
	let { currentDate: m } = n, h = Y(`currentDate option`, Zt(m === void 0 ? /* @__PURE__ */ new Date() : m)), v = cn(i, `iat`, u !== void 0), y = cn(i, `nbf`);
	if (y !== void 0 && y > h + p) throw new g(`"nbf" claim timestamp check failed`, i, `nbf`, J);
	let b = cn(i, `exp`);
	if (b !== void 0 && b <= h - p) throw new _(`"exp" claim timestamp check failed`, i, `exp`, J);
	if (u !== void 0) {
		let e = h - v, t = Y(`maxTokenAge option`, typeof u == `number` ? u : tn(u));
		if (t < 0) throw TypeError(`Invalid maxTokenAge option input`);
		if (e - p > t) throw new _(`"iat" claim timestamp check failed (too far in the past)`, i, `iat`, J);
		if (e < -p) throw new g(`"iat" claim timestamp check failed (it should be in the past)`, i, `iat`, J);
	}
	return i;
}
async function hn(e, t, n) {
	let [r, i] = await Kt(e, Vt(n), t);
	if (!i) throw new C(`JWTs MUST NOT use unencoded payload`);
	let a = un(r.protectedHeader, r.payload, n);
	return {
		...r,
		payload: a
	};
}
function nr(e, t, n, r) {
	let { kty: i, key_ops: a, ext: o, kid: s, alg: c, use: l, crv: u } = e;
	return (o === void 0 || typeof o == `boolean`) && (a === void 0 || Array.isArray(a) && a.every((e, t) => typeof e == `string` && a.indexOf(e) === t) && a.includes(`verify`)) && t.kty.includes(i) && (r === void 0 || typeof r == `string` && r === s) && (c === void 0 ? i !== `AKP` : n === c) && (l === void 0 || l === `sig`) && (!t.crv || u === t.crv);
}
async function rr(e, t, n) {
	let r = e.get(t) || e.set(t, {}).get(t), { alg: i } = n;
	if (r[i] === void 0) {
		let e = V(n, t, !0).then((e) => {
			if (e.type !== `public`) throw new T(`JSON Web Key Set members must be public keys`);
			return r[i] = e, e;
		}).catch((t) => {
			throw r[i] === e && delete r[i], t;
		});
		r[i] = e;
	}
	return r[i];
}
function ir(e) {
	let t;
	try {
		t = structuredClone(e);
	} catch (e) {
		throw new T(`JSON Web Key Set malformed`, { cause: e });
	}
	if (!ee(t)) throw new T(`JSON Web Key Set malformed`);
	let n = t.keys.map((e) => {
		let t = Ce(e);
		return Array.isArray(t.key_ops) && (t.key_ops = [...t.key_ops]), t;
	}), r = /* @__PURE__ */ new WeakMap();
	return Object.defineProperty(async (e, i) => {
		let { alg: a, kid: o } = {
			...e,
			...i?.header
		}, s = typeof a == `string` ? Rt[a] : void 0;
		if (!s || s.secret) throw new y(`Unsupported "alg" value for a JSON Web Key Set`);
		let c = t.keys.filter((e, t) => nr(n[t], s, a, o)), { 0: l, length: u } = c;
		if (!u) throw new E();
		if (u !== 1) {
			let e = new D();
			throw e[Symbol.asyncIterator] = async function* () {
				for (let e of c) try {
					yield await rr(r, e, s);
				} catch {}
			}, e;
		}
		return rr(r, l, s);
	}, "jwks", { value: () => structuredClone(t) });
}
function ar() {
	return typeof WebSocketPair < `u` || typeof navigator < `u` && navigator.userAgent === `Cloudflare-Workers` || typeof EdgeRuntime < `u` && EdgeRuntime === `vercel`;
}
let or;
typeof navigator < `u` && navigator.userAgent?.startsWith?.(`Mozilla/5.0 `) || (or = `jose/v6.2.17`);
const sr = Symbol();
async function cr(e, t, n, r = fetch) {
	let i = await r(e, {
		method: `GET`,
		signal: n,
		redirect: `manual`,
		headers: t
	}).catch((e) => {
		throw e.name === `TimeoutError` ? new O(void 0, { cause: e }) : e;
	});
	if (i.status !== 200) throw new h(`Expected 200 OK from the JSON Web Key Set HTTP response`);
	try {
		return await i.json();
	} catch (e) {
		throw new h(`Failed to parse the JSON Web Key Set HTTP response as JSON`, { cause: e });
	}
}
const lr = Symbol();
function ur(e, t) {
	return Number.isFinite(e) && Date.now() < e + t;
}
function dr(e, t, n) {
	if (Number.isNaN(e)) throw TypeError(`"${n}" option must not be NaN`);
	if (typeof e == `number` && e < 0) throw TypeError(`"${n}" option must not be negative`);
	return typeof e == `number` ? e : t;
}
function fr(e, t) {
	if (!(e instanceof URL)) throw TypeError(`url must be an instance of URL`);
	let n = new URL(e.href).href, r = t ?? {}, i = r.timeoutDuration;
	if (typeof i == `number` && (!Number.isInteger(i) || i < 0)) throw TypeError(`"timeoutDuration" option must be a non-negative integer`);
	let a = typeof i == `number` ? i : 5e3, o = dr(r.cooldownDuration, 3e4, `cooldownDuration`), s = dr(r.cacheMaxAge, 6e5, `cacheMaxAge`), c = new Headers(r.headers);
	or && !c.has(`User-Agent`) && c.set(`User-Agent`, or), c.has(`accept`) || c.set(`accept`, `application/json, application/jwk-set+json`);
	let l = r[sr], u = r[lr], d, f, p = 0, m = 0, h;
	if (u && typeof u == `object`) {
		let { uat: e, jwks: t } = u;
		ur(e, s) && ee(t) && (d = e, h = ir(t));
	}
	let g = async () => {
		if (f && ar() && (f = void 0), !f) {
			let e = ++p, t = f = cr(n, c, AbortSignal.timeout(a), l).then((t) => {
				let n = ir(t);
				if (e <= m) return;
				h = n;
				let r = Date.now();
				u && (u.uat = r, u.jwks = t), d = r, m = e;
			}).finally(() => {
				f === t && (f = void 0);
			});
		}
		await f;
	};
	return Object.defineProperties(async (e, t) => {
		h && ur(d, s) || await g();
		try {
			return await h(e, t);
		} catch (n) {
			if (n instanceof E && !ur(d, o)) return await g(), h(e, t);
			throw n;
		}
	}, {
		coolingDown: {
			get: () => ur(d, o),
			enumerable: !0
		},
		fresh: {
			get: () => ur(d, s),
			enumerable: !0
		},
		reload: {
			value: g,
			enumerable: !0
		},
		reloading: {
			get: () => !!f,
			enumerable: !0
		},
		jwks: {
			value: () => h?.jwks(),
			enumerable: !0
		}
	});
}
function br(e) {
	if (typeof e != `string`) throw new C(`JWTs must use Compact JWS serialization, JWT must be a string`);
	let { 1: t, length: n } = e.split(`.`);
	if (n === 5) throw new C(`Only JWTs using Compact JWS serialization can be decoded`);
	if (n !== 3) throw new C(`Invalid JWT`);
	if (!t) throw new C(`JWTs must contain a payload`);
	let i;
	try {
		i = j(t);
	} catch (e) {
		throw new C(`Failed to base64url decode the payload`, { cause: e });
	}
	let a;
	try {
		a = JSON.parse(r.decode(i));
	} catch (e) {
		throw new C(`Failed to parse the decoded payload as JSON`, { cause: e });
	}
	if (!P(a)) throw new C(`Invalid JWT Claims Set`);
	return a;
}
export { br, fr, hn };
