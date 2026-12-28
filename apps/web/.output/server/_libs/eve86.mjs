import { c as c$1, p as p$1 } from "./eve7.mjs";
var n = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 });
	let n = p$1(`node:crypto`);
	t.default = (e, t) => (0, n.createHash)(e).update(t).digest();
}));
var r = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.decoder = e.encoder = void 0, e.concat = i, e.p2s = a, e.uint64be = s, e.uint32be = c, e.lengthAndInput = l, e.concatKdf = u;
	let t = n();
	e.encoder = new TextEncoder(), e.decoder = new TextDecoder();
	let r = 2 ** 32;
	function i(...e) {
		let t = e.reduce((e, { length: t }) => e + t, 0), n = new Uint8Array(t), r = 0;
		for (let t of e) n.set(t, r), r += t.length;
		return n;
	}
	function a(t, n) {
		return i(e.encoder.encode(t), new Uint8Array([0]), n);
	}
	function o(e, t, n) {
		if (t < 0 || t >= r) throw RangeError(`value must be >= 0 and <= ${r - 1}. Received ${t}`);
		e.set([
			t >>> 24,
			t >>> 16,
			t >>> 8,
			t & 255
		], n);
	}
	function s(e) {
		let t = Math.floor(e / r), n = e % r, i = /* @__PURE__ */ new Uint8Array(8);
		return o(i, t, 0), o(i, n, 4), i;
	}
	function c(e) {
		let t = /* @__PURE__ */ new Uint8Array(4);
		return o(t, e), t;
	}
	function l(e) {
		return i(c(e.length), e);
	}
	async function u(e, n, r) {
		let i = Math.ceil((n >> 3) / 32), a = new Uint8Array(i * 32);
		for (let n = 0; n < i; n++) {
			let i = new Uint8Array(4 + e.length + r.length);
			i.set(c(n + 1)), i.set(e, 4), i.set(r, 4 + e.length), a.set(await (0, t.default)(`sha256`, i), n * 32);
		}
		return a.slice(0, n >> 3);
	}
}));
var i = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), t.decode = t.encode = t.encodeBase64 = t.decodeBase64 = void 0;
	let n = p$1(`node:buffer`), i = r();
	function a(e) {
		let t = e;
		return t instanceof Uint8Array && (t = i.decoder.decode(t)), t;
	}
	t.encode = (e) => n.Buffer.from(e).toString(`base64url`), t.decodeBase64 = (e) => new Uint8Array(n.Buffer.from(e, `base64`)), t.encodeBase64 = (e) => n.Buffer.from(e).toString(`base64`), t.decode = (e) => new Uint8Array(n.Buffer.from(a(e), `base64url`));
}));
var a = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.JWSSignatureVerificationFailed = e.JWKSTimeout = e.JWKSMultipleMatchingKeys = e.JWKSNoMatchingKey = e.JWKSInvalid = e.JWKInvalid = e.JWTInvalid = e.JWSInvalid = e.JWEInvalid = e.JWEDecryptionFailed = e.JOSENotSupported = e.JOSEAlgNotAllowed = e.JWTExpired = e.JWTClaimValidationFailed = e.JOSEError = void 0;
	var t = class extends Error {
		static code = `ERR_JOSE_GENERIC`;
		code = `ERR_JOSE_GENERIC`;
		constructor(e, t) {
			super(e, t), this.name = this.constructor.name, Error.captureStackTrace?.(this, this.constructor);
		}
	};
	e.JOSEError = t, e.JWTClaimValidationFailed = class extends t {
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
	}, e.JWTExpired = class extends t {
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
	}, e.JOSEAlgNotAllowed = class extends t {
		static code = `ERR_JOSE_ALG_NOT_ALLOWED`;
		code = `ERR_JOSE_ALG_NOT_ALLOWED`;
	}, e.JOSENotSupported = class extends t {
		static code = `ERR_JOSE_NOT_SUPPORTED`;
		code = `ERR_JOSE_NOT_SUPPORTED`;
	}, e.JWEDecryptionFailed = class extends t {
		static code = `ERR_JWE_DECRYPTION_FAILED`;
		code = `ERR_JWE_DECRYPTION_FAILED`;
		constructor(e = `decryption operation failed`, t) {
			super(e, t);
		}
	}, e.JWEInvalid = class extends t {
		static code = `ERR_JWE_INVALID`;
		code = `ERR_JWE_INVALID`;
	}, e.JWSInvalid = class extends t {
		static code = `ERR_JWS_INVALID`;
		code = `ERR_JWS_INVALID`;
	}, e.JWTInvalid = class extends t {
		static code = `ERR_JWT_INVALID`;
		code = `ERR_JWT_INVALID`;
	}, e.JWKInvalid = class extends t {
		static code = `ERR_JWK_INVALID`;
		code = `ERR_JWK_INVALID`;
	}, e.JWKSInvalid = class extends t {
		static code = `ERR_JWKS_INVALID`;
		code = `ERR_JWKS_INVALID`;
	}, e.JWKSNoMatchingKey = class extends t {
		static code = `ERR_JWKS_NO_MATCHING_KEY`;
		code = `ERR_JWKS_NO_MATCHING_KEY`;
		constructor(e = `no applicable key found in the JSON Web Key Set`, t) {
			super(e, t);
		}
	}, e.JWKSMultipleMatchingKeys = class extends t {
		[Symbol.asyncIterator];
		static code = `ERR_JWKS_MULTIPLE_MATCHING_KEYS`;
		code = `ERR_JWKS_MULTIPLE_MATCHING_KEYS`;
		constructor(e = `multiple matching keys found in the JSON Web Key Set`, t) {
			super(e, t);
		}
	}, e.JWKSTimeout = class extends t {
		static code = `ERR_JWKS_TIMEOUT`;
		code = `ERR_JWKS_TIMEOUT`;
		constructor(e = `request timed out`, t) {
			super(e, t);
		}
	}, e.JWSSignatureVerificationFailed = class extends t {
		static code = `ERR_JWS_SIGNATURE_VERIFICATION_FAILED`;
		code = `ERR_JWS_SIGNATURE_VERIFICATION_FAILED`;
		constructor(e = `signature verification failed`, t) {
			super(e, t);
		}
	};
}));
var o = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), t.default = void 0;
	var n = p$1(`node:crypto`);
	Object.defineProperty(t, "default", {
		enumerable: !0,
		get: function() {
			return n.randomFillSync;
		}
	});
}));
var s = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.bitLength = r;
	let t = a(), n = o();
	function r(e) {
		switch (e) {
			case `A128GCM`:
			case `A128GCMKW`:
			case `A192GCM`:
			case `A192GCMKW`:
			case `A256GCM`:
			case `A256GCMKW`: return 96;
			case `A128CBC-HS256`:
			case `A192CBC-HS384`:
			case `A256CBC-HS512`: return 128;
			default: throw new t.JOSENotSupported(`Unsupported JWE Algorithm: ${e}`);
		}
	}
	e.default = (e) => (0, n.default)(new Uint8Array(r(e) >> 3));
}));
var c = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 });
	let t = a(), n = s();
	e.default = (e, r) => {
		if (r.length << 3 !== (0, n.bitLength)(e)) throw new t.JWEInvalid(`Invalid Initialization Vector length`);
	};
}));
var l = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 });
	let n = p$1(`node:util`);
	t.default = (e) => n.types.isKeyObject(e);
}));
var u = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 });
	let t = a(), n = l();
	e.default = (e, r) => {
		let i;
		switch (e) {
			case `A128CBC-HS256`:
			case `A192CBC-HS384`:
			case `A256CBC-HS512`:
				i = parseInt(e.slice(-3), 10);
				break;
			case `A128GCM`:
			case `A192GCM`:
			case `A256GCM`:
				i = parseInt(e.slice(1, 4), 10);
				break;
			default: throw new t.JOSENotSupported(`Content Encryption Algorithm ${e} is not supported either by JOSE or your javascript runtime`);
		}
		if (r instanceof Uint8Array) {
			let e = r.byteLength << 3;
			if (e !== i) throw new t.JWEInvalid(`Invalid Content Encryption Key length. Expected ${i} bits, got ${e} bits`);
		} else if ((0, n.default)(r) && r.type === `secret`) {
			let e = r.symmetricKeySize << 3;
			if (e !== i) throw new t.JWEInvalid(`Invalid Content Encryption Key length. Expected ${i} bits, got ${e} bits`);
		} else throw TypeError(`Invalid Content Encryption Key type`);
	};
}));
var d = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), t.default = p$1(`node:crypto`).timingSafeEqual;
}));
var f = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), t.default = a;
	let n = p$1(`node:crypto`), i = r();
	function a(e, t, r, a, o, s) {
		let c = (0, i.concat)(e, t, r, (0, i.uint64be)(e.length << 3)), l = (0, n.createHmac)(`sha${a}`, o);
		return l.update(c), l.digest().slice(0, s >> 3);
	}
}));
var p = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), t.isCryptoKey = void 0;
	let n = p$1(`node:crypto`), r = p$1(`node:util`);
	t.default = n.webcrypto, t.isCryptoKey = (e) => r.types.isCryptoKey(e);
}));
var m = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.checkSigCryptoKey = o, e.checkEncCryptoKey = s;
	function t(e, t = `algorithm.name`) {
		return TypeError(`CryptoKey does not support this operation, its ${t} must be ${e}`);
	}
	function n(e, t) {
		return e.name === t;
	}
	function r(e) {
		return parseInt(e.name.slice(4), 10);
	}
	function i(e) {
		switch (e) {
			case `ES256`: return `P-256`;
			case `ES384`: return `P-384`;
			case `ES512`: return `P-521`;
			default: throw Error(`unreachable`);
		}
	}
	function a(e, t) {
		if (t.length && !t.some((t) => e.usages.includes(t))) {
			let e = `CryptoKey does not support this operation, its usages must include `;
			if (t.length > 2) {
				let n = t.pop();
				e += `one of ${t.join(`, `)}, or ${n}.`;
			} else t.length === 2 ? e += `one of ${t[0]} or ${t[1]}.` : e += `${t[0]}.`;
			throw TypeError(e);
		}
	}
	function o(e, o, ...s) {
		switch (o) {
			case `HS256`:
			case `HS384`:
			case `HS512`: {
				if (!n(e.algorithm, `HMAC`)) throw t(`HMAC`);
				let i = parseInt(o.slice(2), 10);
				if (r(e.algorithm.hash) !== i) throw t(`SHA-${i}`, `algorithm.hash`);
				break;
			}
			case `RS256`:
			case `RS384`:
			case `RS512`: {
				if (!n(e.algorithm, `RSASSA-PKCS1-v1_5`)) throw t(`RSASSA-PKCS1-v1_5`);
				let i = parseInt(o.slice(2), 10);
				if (r(e.algorithm.hash) !== i) throw t(`SHA-${i}`, `algorithm.hash`);
				break;
			}
			case `PS256`:
			case `PS384`:
			case `PS512`: {
				if (!n(e.algorithm, `RSA-PSS`)) throw t(`RSA-PSS`);
				let i = parseInt(o.slice(2), 10);
				if (r(e.algorithm.hash) !== i) throw t(`SHA-${i}`, `algorithm.hash`);
				break;
			}
			case `EdDSA`:
				if (e.algorithm.name !== `Ed25519` && e.algorithm.name !== `Ed448`) throw t(`Ed25519 or Ed448`);
				break;
			case `Ed25519`:
				if (!n(e.algorithm, `Ed25519`)) throw t(`Ed25519`);
				break;
			case `ES256`:
			case `ES384`:
			case `ES512`: {
				if (!n(e.algorithm, `ECDSA`)) throw t(`ECDSA`);
				let r = i(o);
				if (e.algorithm.namedCurve !== r) throw t(r, `algorithm.namedCurve`);
				break;
			}
			default: throw TypeError(`CryptoKey does not support this operation`);
		}
		a(e, s);
	}
	function s(e, i, ...o) {
		switch (i) {
			case `A128GCM`:
			case `A192GCM`:
			case `A256GCM`: {
				if (!n(e.algorithm, `AES-GCM`)) throw t(`AES-GCM`);
				let r = parseInt(i.slice(1, 4), 10);
				if (e.algorithm.length !== r) throw t(r, `algorithm.length`);
				break;
			}
			case `A128KW`:
			case `A192KW`:
			case `A256KW`: {
				if (!n(e.algorithm, `AES-KW`)) throw t(`AES-KW`);
				let r = parseInt(i.slice(1, 4), 10);
				if (e.algorithm.length !== r) throw t(r, `algorithm.length`);
				break;
			}
			case `ECDH`:
				switch (e.algorithm.name) {
					case `ECDH`:
					case `X25519`:
					case `X448`: break;
					default: throw t(`ECDH, X25519, or X448`);
				}
				break;
			case `PBES2-HS256+A128KW`:
			case `PBES2-HS384+A192KW`:
			case `PBES2-HS512+A256KW`:
				if (!n(e.algorithm, `PBKDF2`)) throw t(`PBKDF2`);
				break;
			case `RSA-OAEP`:
			case `RSA-OAEP-256`:
			case `RSA-OAEP-384`:
			case `RSA-OAEP-512`: {
				if (!n(e.algorithm, `RSA-OAEP`)) throw t(`RSA-OAEP`);
				let a = parseInt(i.slice(9), 10) || 1;
				if (r(e.algorithm.hash) !== a) throw t(`SHA-${a}`, `algorithm.hash`);
				break;
			}
			default: throw TypeError(`CryptoKey does not support this operation`);
		}
		a(e, o);
	}
}));
var h = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.withAlg = n;
	function t(e, t, ...n) {
		if (n = n.filter(Boolean), n.length > 2) {
			let t = n.pop();
			e += `one of type ${n.join(`, `)}, or ${t}.`;
		} else n.length === 2 ? e += `one of type ${n[0]} or ${n[1]}.` : e += `of type ${n[0]}.`;
		return t == null ? e += ` Received ${t}` : typeof t == `function` && t.name ? e += ` Received function ${t.name}` : typeof t == `object` && t && t.constructor?.name && (e += ` Received an instance of ${t.constructor.name}`), e;
	}
	e.default = (e, ...n) => t(`Key must be `, e, ...n);
	function n(e, n, ...r) {
		return t(`Key for the ${e} algorithm must be `, n, ...r);
	}
}));
var g = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 });
	let n = p$1(`node:crypto`), r;
	t.default = (e) => (r ||= new Set((0, n.getCiphers)()), r.has(e));
}));
var _ = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.types = void 0;
	let t = p(), n = l();
	e.default = (e) => (0, n.default)(e) || (0, t.isCryptoKey)(e);
	let r = [`KeyObject`];
	e.types = r, (globalThis.CryptoKey || t.default?.CryptoKey) && r.push(`CryptoKey`);
}));
var v = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 });
	let n = p$1(`node:crypto`), i = c(), o = u(), s = r(), v = a(), y = d(), b = f(), x = p(), S = m(), C = l(), w = h(), T = g(), E = _();
	function D(e, t, r, i, a, o) {
		let c = parseInt(e.slice(1, 4), 10);
		(0, C.default)(t) && (t = t.export());
		let l = t.subarray(c >> 3), u = t.subarray(0, c >> 3), d = parseInt(e.slice(-3), 10), f = `aes-${c}-cbc`;
		if (!(0, T.default)(f)) throw new v.JOSENotSupported(`alg ${e} is not supported by your javascript runtime`);
		let p = (0, b.default)(o, i, r, d, u, c), m;
		try {
			m = (0, y.default)(a, p);
		} catch {}
		if (!m) throw new v.JWEDecryptionFailed();
		let h;
		try {
			let e = (0, n.createDecipheriv)(f, l, i);
			h = (0, s.concat)(e.update(r), e.final());
		} catch {}
		if (!h) throw new v.JWEDecryptionFailed();
		return h;
	}
	function O(e, t, r, i, a, o) {
		let s = `aes-${parseInt(e.slice(1, 4), 10)}-gcm`;
		if (!(0, T.default)(s)) throw new v.JOSENotSupported(`alg ${e} is not supported by your javascript runtime`);
		try {
			let e = (0, n.createDecipheriv)(s, t, i, { authTagLength: 16 });
			e.setAuthTag(a), o.byteLength && e.setAAD(o, { plaintextLength: r.length });
			let c = e.update(r);
			return e.final(), c;
		} catch {
			throw new v.JWEDecryptionFailed();
		}
	}
	t.default = (e, t, r, a, s, c) => {
		let l;
		if ((0, x.isCryptoKey)(t)) (0, S.checkEncCryptoKey)(t, e, `decrypt`), l = n.KeyObject.from(t);
		else if (t instanceof Uint8Array || (0, C.default)(t)) l = t;
		else throw TypeError((0, w.default)(t, ...E.types, `Uint8Array`));
		if (!a) throw new v.JWEInvalid(`JWE Initialization Vector missing`);
		if (!s) throw new v.JWEInvalid(`JWE Authentication Tag missing`);
		switch ((0, o.default)(e, l), (0, i.default)(e, a), e) {
			case `A128CBC-HS256`:
			case `A192CBC-HS384`:
			case `A256CBC-HS512`: return D(e, l, r, a, s, c);
			case `A128GCM`:
			case `A192GCM`:
			case `A256GCM`: return O(e, l, r, a, s, c);
			default: throw new v.JOSENotSupported(`Unsupported JWE Content Encryption Algorithm`);
		}
	};
}));
var y = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.default = (...e) => {
		let t = e.filter(Boolean);
		if (t.length === 0 || t.length === 1) return !0;
		let n;
		for (let e of t) {
			let t = Object.keys(e);
			if (!n || n.size === 0) n = new Set(t);
			else for (let e of t) {
				if (n.has(e)) return !1;
				n.add(e);
			}
		}
		return !0;
	};
}));
var b = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.default = n;
	function t(e) {
		return typeof e == `object` && !!e;
	}
	function n(e) {
		if (!t(e) || Object.prototype.toString.call(e) !== `[object Object]`) return !1;
		if (Object.getPrototypeOf(e) === null) return !0;
		let n = e;
		for (; Object.getPrototypeOf(n) !== null;) n = Object.getPrototypeOf(n);
		return Object.getPrototypeOf(e) === n;
	}
}));
var x = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), t.unwrap = t.wrap = void 0;
	let n = p$1(`node:buffer`), i = p$1(`node:crypto`), o = a(), s = r(), c = p(), u = m(), d = l(), f = h(), v = g(), y = _();
	function b(e, t) {
		if (e.symmetricKeySize << 3 !== parseInt(t.slice(1, 4), 10)) throw TypeError(`Invalid key size for alg: ${t}`);
	}
	function x(e, t, n) {
		if ((0, d.default)(e)) return e;
		if (e instanceof Uint8Array) return (0, i.createSecretKey)(e);
		if ((0, c.isCryptoKey)(e)) return (0, u.checkEncCryptoKey)(e, t, n), i.KeyObject.from(e);
		throw TypeError((0, f.default)(e, ...y.types, `Uint8Array`));
	}
	t.wrap = (e, t, r) => {
		let a = `aes${parseInt(e.slice(1, 4), 10)}-wrap`;
		if (!(0, v.default)(a)) throw new o.JOSENotSupported(`alg ${e} is not supported either by JOSE or your javascript runtime`);
		let c = x(t, e, `wrapKey`);
		b(c, e);
		let l = (0, i.createCipheriv)(a, c, n.Buffer.alloc(8, 166));
		return (0, s.concat)(l.update(r), l.final());
	}, t.unwrap = (e, t, r) => {
		let a = `aes${parseInt(e.slice(1, 4), 10)}-wrap`;
		if (!(0, v.default)(a)) throw new o.JOSENotSupported(`alg ${e} is not supported either by JOSE or your javascript runtime`);
		let c = x(t, e, `unwrapKey`);
		b(c, e);
		let l = (0, i.createDecipheriv)(a, c, n.Buffer.alloc(8, 166));
		return (0, s.concat)(l.update(r), l.final());
	};
}));
var S = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.isJWK = n, e.isPrivateJWK = r, e.isPublicJWK = i, e.isSecretJWK = a;
	let t = b();
	function n(e) {
		return (0, t.default)(e) && typeof e.kty == `string`;
	}
	function r(e) {
		return e.kty !== `oct` && typeof e.d == `string`;
	}
	function i(e) {
		return e.kty !== `oct` && e.d === void 0;
	}
	function a(e) {
		return n(e) && e.kty === `oct` && typeof e.k == `string`;
	}
}));
var C = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), t.weakMap = void 0;
	let n = p$1(`node:crypto`), r = a(), i = p(), o = l(), s = h(), c = _(), u = S();
	t.weakMap = /* @__PURE__ */ new WeakMap();
	let d = (e) => {
		switch (e) {
			case `prime256v1`: return `P-256`;
			case `secp384r1`: return `P-384`;
			case `secp521r1`: return `P-521`;
			case `secp256k1`: return `secp256k1`;
			default: throw new r.JOSENotSupported(`Unsupported key curve for this operation`);
		}
	};
	t.default = (e, t) => {
		let r;
		if ((0, i.isCryptoKey)(e)) r = n.KeyObject.from(e);
		else if ((0, o.default)(e)) r = e;
		else if ((0, u.isJWK)(e)) return e.crv;
		else throw TypeError((0, s.default)(e, ...c.types));
		if (r.type === `secret`) throw TypeError(`only "private" or "public" type keys can be used for this operation`);
		switch (r.asymmetricKeyType) {
			case `ed25519`:
			case `ed448`: return `Ed${r.asymmetricKeyType.slice(2)}`;
			case `x25519`:
			case `x448`: return `X${r.asymmetricKeyType.slice(1)}`;
			case `ec`: {
				let e = r.asymmetricKeyDetails.namedCurve;
				return t ? e : d(e);
			}
			default: throw TypeError(`Invalid asymmetric key type for this operation`);
		}
	};
}));
var w = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), t.ecdhAllowed = void 0, t.deriveKey = b, t.generateEpk = x;
	let n = p$1(`node:crypto`), i = p$1(`node:util`), o = C(), s = r(), c = a(), u = p(), d = m(), f = l(), g = h(), v = _(), y = (0, i.promisify)(n.generateKeyPair);
	async function b(e, t, r, i, a = /* @__PURE__ */ new Uint8Array(), o = /* @__PURE__ */ new Uint8Array()) {
		let c;
		if ((0, u.isCryptoKey)(e)) (0, d.checkEncCryptoKey)(e, `ECDH`), c = n.KeyObject.from(e);
		else if ((0, f.default)(e)) c = e;
		else throw TypeError((0, g.default)(e, ...v.types));
		let l;
		if ((0, u.isCryptoKey)(t)) (0, d.checkEncCryptoKey)(t, `ECDH`, `deriveBits`), l = n.KeyObject.from(t);
		else if ((0, f.default)(t)) l = t;
		else throw TypeError((0, g.default)(t, ...v.types));
		let p = (0, s.concat)((0, s.lengthAndInput)(s.encoder.encode(r)), (0, s.lengthAndInput)(a), (0, s.lengthAndInput)(o), (0, s.uint32be)(i)), m = (0, n.diffieHellman)({
			privateKey: l,
			publicKey: c
		});
		return (0, s.concatKdf)(m, i, p);
	}
	async function x(e) {
		let t;
		if ((0, u.isCryptoKey)(e)) t = n.KeyObject.from(e);
		else if ((0, f.default)(e)) t = e;
		else throw TypeError((0, g.default)(e, ...v.types));
		switch (t.asymmetricKeyType) {
			case `x25519`: return y(`x25519`);
			case `x448`: return y(`x448`);
			case `ec`: {
				let e = (0, o.default)(t);
				return y(`ec`, { namedCurve: e });
			}
			default: throw new c.JOSENotSupported(`Invalid or unsupported EPK`);
		}
	}
	t.ecdhAllowed = (e) => [
		`P-256`,
		`P-384`,
		`P-521`,
		`X25519`,
		`X448`
	].includes((0, o.default)(e));
}));
var T = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.default = n;
	let t = a();
	function n(e) {
		if (!(e instanceof Uint8Array) || e.length < 8) throw new t.JWEInvalid(`PBES2 Salt Input must be 8 or more octets`);
	}
}));
var E = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), t.decrypt = t.encrypt = void 0;
	let n = p$1(`node:util`), a = p$1(`node:crypto`), s = o(), c = r(), u = i(), d = x(), f = T(), g = p(), v = m(), y = l(), b = h(), S = _(), C = (0, n.promisify)(a.pbkdf2);
	function w(e, t) {
		if ((0, y.default)(e)) return e.export();
		if (e instanceof Uint8Array) return e;
		if ((0, g.isCryptoKey)(e)) return (0, v.checkEncCryptoKey)(e, t, `deriveBits`, `deriveKey`), a.KeyObject.from(e).export();
		throw TypeError((0, b.default)(e, ...S.types, `Uint8Array`));
	}
	t.encrypt = async (e, t, n, r = 2048, i = (0, s.default)(/* @__PURE__ */ new Uint8Array(16))) => {
		(0, f.default)(i);
		let a = (0, c.p2s)(e, i), o = parseInt(e.slice(13, 16), 10) >> 3, l = w(t, e), p = await C(l, a, r, o, `sha${e.slice(8, 11)}`);
		return {
			encryptedKey: await (0, d.wrap)(e.slice(-6), p, n),
			p2c: r,
			p2s: (0, u.encode)(i)
		};
	}, t.decrypt = async (e, t, n, r, i) => {
		(0, f.default)(i);
		let a = (0, c.p2s)(e, i), o = parseInt(e.slice(13, 16), 10) >> 3, s = w(t, e), l = await C(s, a, r, o, `sha${e.slice(8, 11)}`);
		return (0, d.unwrap)(e.slice(-6), l, n);
	};
}));
var D = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 });
	let n = p$1(`node:crypto`);
	t.default = (e, t) => {
		let r;
		try {
			r = e instanceof n.KeyObject ? e.asymmetricKeyDetails?.modulusLength : Buffer.from(e.n, `base64url`).byteLength << 3;
		} catch {}
		if (typeof r != `number` || r < 2048) throw TypeError(`${t} requires key modulusLength to be 2048 bits or larger`);
	};
}));
var O = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), t.decrypt = t.encrypt = void 0;
	let n = p$1(`node:crypto`), r = p$1(`node:util`), i = D(), a = p(), o = m(), s = l(), c = h(), u = _(), d = (e, t) => {
		if (e.asymmetricKeyType !== `rsa`) throw TypeError(`Invalid key for this operation, its asymmetricKeyType must be rsa`);
		(0, i.default)(e, t);
	}, f = (0, r.deprecate)(() => n.constants.RSA_PKCS1_PADDING, `The RSA1_5 "alg" (JWE Algorithm) is deprecated and will be removed in the next major revision.`), g = (e) => {
		switch (e) {
			case `RSA-OAEP`:
			case `RSA-OAEP-256`:
			case `RSA-OAEP-384`:
			case `RSA-OAEP-512`: return n.constants.RSA_PKCS1_OAEP_PADDING;
			case `RSA1_5`: return f();
			default: return;
		}
	}, v = (e) => {
		switch (e) {
			case `RSA-OAEP`: return `sha1`;
			case `RSA-OAEP-256`: return `sha256`;
			case `RSA-OAEP-384`: return `sha384`;
			case `RSA-OAEP-512`: return `sha512`;
			default: return;
		}
	};
	function y(e, t, ...r) {
		if ((0, s.default)(e)) return e;
		if ((0, a.isCryptoKey)(e)) return (0, o.checkEncCryptoKey)(e, t, ...r), n.KeyObject.from(e);
		throw TypeError((0, c.default)(e, ...u.types));
	}
	t.encrypt = (e, t, r) => {
		let i = g(e), a = v(e), o = y(t, e, `wrapKey`, `encrypt`);
		return d(o, e), (0, n.publicEncrypt)({
			key: o,
			oaepHash: a,
			padding: i
		}, r);
	}, t.decrypt = (e, t, r) => {
		let i = g(e), a = v(e), o = y(t, e, `unwrapKey`, `decrypt`);
		return d(o, e), (0, n.privateDecrypt)({
			key: o,
			oaepHash: a,
			padding: i
		}, r);
	};
}));
var k = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.default = {};
}));
var A = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.bitLength = r;
	let t = a(), n = o();
	function r(e) {
		switch (e) {
			case `A128GCM`: return 128;
			case `A192GCM`: return 192;
			case `A256GCM`:
			case `A128CBC-HS256`: return 256;
			case `A192CBC-HS384`: return 384;
			case `A256CBC-HS512`: return 512;
			default: throw new t.JOSENotSupported(`Unsupported JWE Algorithm: ${e}`);
		}
	}
	e.default = (e) => (0, n.default)(new Uint8Array(r(e) >> 3));
}));
var j = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), t.fromX509 = t.fromSPKI = t.fromPKCS8 = t.toPKCS8 = t.toSPKI = void 0;
	let n = p$1(`node:crypto`), r = p$1(`node:buffer`), i = p(), a = l(), o = h(), s = _(), c = (e, t, r) => {
		let c;
		if ((0, i.isCryptoKey)(r)) {
			if (!r.extractable) throw TypeError(`CryptoKey is not extractable`);
			c = n.KeyObject.from(r);
		} else if ((0, a.default)(r)) c = r;
		else throw TypeError((0, o.default)(r, ...s.types));
		if (c.type !== e) throw TypeError(`key is not a ${e} key`);
		return c.export({
			format: `pem`,
			type: t
		});
	};
	t.toSPKI = (e) => c(`public`, `spki`, e), t.toPKCS8 = (e) => c(`private`, `pkcs8`, e), t.fromPKCS8 = (e) => (0, n.createPrivateKey)({
		key: r.Buffer.from(e.replace(/(?:-----(?:BEGIN|END) PRIVATE KEY-----|\s)/g, ``), `base64`),
		type: `pkcs8`,
		format: `der`
	}), t.fromSPKI = (e) => (0, n.createPublicKey)({
		key: r.Buffer.from(e.replace(/(?:-----(?:BEGIN|END) PUBLIC KEY-----|\s)/g, ``), `base64`),
		type: `spki`,
		format: `der`
	}), t.fromX509 = (e) => (0, n.createPublicKey)({
		key: e,
		type: `spki`,
		format: `pem`
	});
}));
var ee = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 });
	let n = p$1(`node:crypto`);
	t.default = (e) => e.d ? (0, n.createPrivateKey)({
		format: `jwk`,
		key: e
	}) : (0, n.createPublicKey)({
		format: `jwk`,
		key: e
	});
}));
var M = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.importSPKI = c, e.importX509 = l, e.importPKCS8 = u, e.importJWK = d;
	let t = i(), n = j(), r = ee(), o = a(), s = b();
	async function c(e, t, r) {
		if (typeof e != `string` || e.indexOf(`-----BEGIN PUBLIC KEY-----`) !== 0) throw TypeError(`"spki" must be SPKI formatted string`);
		return (0, n.fromSPKI)(e, t, r);
	}
	async function l(e, t, r) {
		if (typeof e != `string` || e.indexOf(`-----BEGIN CERTIFICATE-----`) !== 0) throw TypeError(`"x509" must be X.509 formatted string`);
		return (0, n.fromX509)(e, t, r);
	}
	async function u(e, t, r) {
		if (typeof e != `string` || e.indexOf(`-----BEGIN PRIVATE KEY-----`) !== 0) throw TypeError(`"pkcs8" must be PKCS#8 formatted string`);
		return (0, n.fromPKCS8)(e, t, r);
	}
	async function d(e, n) {
		if (!(0, s.default)(e)) throw TypeError(`JWK must be an object`);
		switch (n ||= e.alg, e.kty) {
			case `oct`:
				if (typeof e.k != `string` || !e.k) throw TypeError(`missing "k" (Key Value) Parameter value`);
				return (0, t.decode)(e.k);
			case `RSA`: if (`oth` in e && e.oth !== void 0) throw new o.JOSENotSupported(`RSA JWK "oth" (Other Primes Info) Parameter value is not supported`);
			case `EC`:
			case `OKP`: return (0, r.default)({
				...e,
				alg: n
			});
			default: throw new o.JOSENotSupported(`Unsupported "kty" (Key Type) Parameter value`);
		}
	}
}));
var N = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.checkKeyTypeWithJwk = void 0;
	let t = h(), n = _(), r = S(), i = (e) => e?.[Symbol.toStringTag], a = (e, t, n) => {
		if (t.use !== void 0 && t.use !== `sig`) throw TypeError(`Invalid key for this operation, when present its use must be sig`);
		if (t.key_ops !== void 0 && t.key_ops.includes?.(n) !== !0) throw TypeError(`Invalid key for this operation, when present its key_ops must include ${n}`);
		if (t.alg !== void 0 && t.alg !== e) throw TypeError(`Invalid key for this operation, when present its alg must be ${e}`);
		return !0;
	}, o = (e, o, s, c) => {
		if (!(o instanceof Uint8Array)) {
			if (c && r.isJWK(o)) {
				if (r.isSecretJWK(o) && a(e, o, s)) return;
				throw TypeError(`JSON Web Key for symmetric algorithms must have JWK "kty" (Key Type) equal to "oct" and the JWK "k" (Key Value) present`);
			}
			if (!(0, n.default)(o)) throw TypeError((0, t.withAlg)(e, o, ...n.types, `Uint8Array`, c ? `JSON Web Key` : null));
			if (o.type !== `secret`) throw TypeError(`${i(o)} instances for symmetric algorithms must be of type "secret"`);
		}
	}, s = (e, o, s, c) => {
		if (c && r.isJWK(o)) switch (s) {
			case `sign`:
				if (r.isPrivateJWK(o) && a(e, o, s)) return;
				throw TypeError(`JSON Web Key for this operation be a private JWK`);
			case `verify`:
				if (r.isPublicJWK(o) && a(e, o, s)) return;
				throw TypeError(`JSON Web Key for this operation be a public JWK`);
		}
		if (!(0, n.default)(o)) throw TypeError((0, t.withAlg)(e, o, ...n.types, c ? `JSON Web Key` : null));
		if (o.type === `secret`) throw TypeError(`${i(o)} instances for asymmetric algorithms must not be of type "secret"`);
		if (s === `sign` && o.type === `public`) throw TypeError(`${i(o)} instances for asymmetric algorithm signing must be of type "private"`);
		if (s === `decrypt` && o.type === `public`) throw TypeError(`${i(o)} instances for asymmetric algorithm decryption must be of type "private"`);
		if (o.algorithm && s === `verify` && o.type === `private`) throw TypeError(`${i(o)} instances for asymmetric algorithm verifying must be of type "public"`);
		if (o.algorithm && s === `encrypt` && o.type === `private`) throw TypeError(`${i(o)} instances for asymmetric algorithm encryption must be of type "public"`);
	};
	function c(e, t, n, r) {
		t.startsWith(`HS`) || t === `dir` || t.startsWith(`PBES2`) || /^A\d{3}(?:GCM)?KW$/.test(t) ? o(t, n, r, e) : s(t, n, r, e);
	}
	e.default = c.bind(void 0, !1), e.checkKeyTypeWithJwk = c.bind(void 0, !0);
}));
var te = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 });
	let n = p$1(`node:crypto`), i = c(), o = u(), d = r(), v = f(), y = p(), b = m(), x = l(), S = h(), C = s(), w = a(), T = g(), E = _();
	function D(e, t, r, i, a) {
		let o = parseInt(e.slice(1, 4), 10);
		(0, x.default)(r) && (r = r.export());
		let s = r.subarray(o >> 3), c = r.subarray(0, o >> 3), l = `aes-${o}-cbc`;
		if (!(0, T.default)(l)) throw new w.JOSENotSupported(`alg ${e} is not supported by your javascript runtime`);
		let u = (0, n.createCipheriv)(l, s, i), f = (0, d.concat)(u.update(t), u.final()), p = parseInt(e.slice(-3), 10);
		return {
			ciphertext: f,
			tag: (0, v.default)(a, i, f, p, c, o),
			iv: i
		};
	}
	function O(e, t, r, i, a) {
		let o = `aes-${parseInt(e.slice(1, 4), 10)}-gcm`;
		if (!(0, T.default)(o)) throw new w.JOSENotSupported(`alg ${e} is not supported by your javascript runtime`);
		let s = (0, n.createCipheriv)(o, r, i, { authTagLength: 16 });
		a.byteLength && s.setAAD(a, { plaintextLength: t.length });
		let c = s.update(t);
		return s.final(), {
			ciphertext: c,
			tag: s.getAuthTag(),
			iv: i
		};
	}
	t.default = (e, t, r, a, s) => {
		let c;
		if ((0, y.isCryptoKey)(r)) (0, b.checkEncCryptoKey)(r, e, `encrypt`), c = n.KeyObject.from(r);
		else if (r instanceof Uint8Array || (0, x.default)(r)) c = r;
		else throw TypeError((0, S.default)(r, ...E.types, `Uint8Array`));
		switch ((0, o.default)(e, c), a ? (0, i.default)(e, a) : a = (0, C.default)(e), e) {
			case `A128CBC-HS256`:
			case `A192CBC-HS384`:
			case `A256CBC-HS512`: return D(e, t, c, a, s);
			case `A128GCM`:
			case `A192GCM`:
			case `A256GCM`: return O(e, t, c, a, s);
			default: throw new w.JOSENotSupported(`Unsupported JWE Content Encryption Algorithm`);
		}
	};
}));
var ne = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.wrap = a, e.unwrap = o;
	let t = te(), n = v(), r = i();
	async function a(e, n, i, a) {
		let o = e.slice(0, 7), s = await (0, t.default)(o, i, n, a, /* @__PURE__ */ new Uint8Array());
		return {
			encryptedKey: s.ciphertext,
			iv: (0, r.encode)(s.iv),
			tag: (0, r.encode)(s.tag)
		};
	}
	async function o(e, t, r, i, a) {
		let o = e.slice(0, 7);
		return (0, n.default)(o, t, r, i, a, /* @__PURE__ */ new Uint8Array());
	}
}));
var re = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 });
	let t = x(), n = w(), r = E(), o = O(), s = i(), c = k(), l = a(), u = A(), d = M(), f = N(), p = b(), m = ne();
	async function h(e, i, a, h, g) {
		switch ((0, f.default)(e, i, `decrypt`), i = await c.default.normalizePrivateKey?.(i, e) || i, e) {
			case `dir`:
				if (a !== void 0) throw new l.JWEInvalid(`Encountered unexpected JWE Encrypted Key`);
				return i;
			case `ECDH-ES`: if (a !== void 0) throw new l.JWEInvalid(`Encountered unexpected JWE Encrypted Key`);
			case `ECDH-ES+A128KW`:
			case `ECDH-ES+A192KW`:
			case `ECDH-ES+A256KW`: {
				if (!(0, p.default)(h.epk)) throw new l.JWEInvalid(`JOSE Header "epk" (Ephemeral Public Key) missing or invalid`);
				if (!n.ecdhAllowed(i)) throw new l.JOSENotSupported(`ECDH with the provided key is not allowed or not supported by your javascript runtime`);
				let r = await (0, d.importJWK)(h.epk, e), o, c;
				if (h.apu !== void 0) {
					if (typeof h.apu != `string`) throw new l.JWEInvalid(`JOSE Header "apu" (Agreement PartyUInfo) invalid`);
					try {
						o = (0, s.decode)(h.apu);
					} catch {
						throw new l.JWEInvalid(`Failed to base64url decode the apu`);
					}
				}
				if (h.apv !== void 0) {
					if (typeof h.apv != `string`) throw new l.JWEInvalid(`JOSE Header "apv" (Agreement PartyVInfo) invalid`);
					try {
						c = (0, s.decode)(h.apv);
					} catch {
						throw new l.JWEInvalid(`Failed to base64url decode the apv`);
					}
				}
				let f = await n.deriveKey(r, i, e === `ECDH-ES` ? h.enc : e, e === `ECDH-ES` ? (0, u.bitLength)(h.enc) : parseInt(e.slice(-5, -2), 10), o, c);
				if (e === `ECDH-ES`) return f;
				if (a === void 0) throw new l.JWEInvalid(`JWE Encrypted Key missing`);
				return (0, t.unwrap)(e.slice(-6), f, a);
			}
			case `RSA1_5`:
			case `RSA-OAEP`:
			case `RSA-OAEP-256`:
			case `RSA-OAEP-384`:
			case `RSA-OAEP-512`:
				if (a === void 0) throw new l.JWEInvalid(`JWE Encrypted Key missing`);
				return (0, o.decrypt)(e, i, a);
			case `PBES2-HS256+A128KW`:
			case `PBES2-HS384+A192KW`:
			case `PBES2-HS512+A256KW`: {
				if (a === void 0) throw new l.JWEInvalid(`JWE Encrypted Key missing`);
				if (typeof h.p2c != `number`) throw new l.JWEInvalid(`JOSE Header "p2c" (PBES2 Count) missing or invalid`);
				let t = g?.maxPBES2Count || 1e4;
				if (h.p2c > t) throw new l.JWEInvalid(`JOSE Header "p2c" (PBES2 Count) out is of acceptable bounds`);
				if (typeof h.p2s != `string`) throw new l.JWEInvalid(`JOSE Header "p2s" (PBES2 Salt) missing or invalid`);
				let n;
				try {
					n = (0, s.decode)(h.p2s);
				} catch {
					throw new l.JWEInvalid(`Failed to base64url decode the p2s`);
				}
				return (0, r.decrypt)(e, i, a, h.p2c, n);
			}
			case `A128KW`:
			case `A192KW`:
			case `A256KW`:
				if (a === void 0) throw new l.JWEInvalid(`JWE Encrypted Key missing`);
				return (0, t.unwrap)(e, i, a);
			case `A128GCMKW`:
			case `A192GCMKW`:
			case `A256GCMKW`: {
				if (a === void 0) throw new l.JWEInvalid(`JWE Encrypted Key missing`);
				if (typeof h.iv != `string`) throw new l.JWEInvalid(`JOSE Header "iv" (Initialization Vector) missing or invalid`);
				if (typeof h.tag != `string`) throw new l.JWEInvalid(`JOSE Header "tag" (Authentication Tag) missing or invalid`);
				let t;
				try {
					t = (0, s.decode)(h.iv);
				} catch {
					throw new l.JWEInvalid(`Failed to base64url decode the iv`);
				}
				let n;
				try {
					n = (0, s.decode)(h.tag);
				} catch {
					throw new l.JWEInvalid(`Failed to base64url decode the tag`);
				}
				return (0, m.unwrap)(e, i, a, t, n);
			}
			default: throw new l.JOSENotSupported(`Invalid or unsupported "alg" (JWE Algorithm) header value`);
		}
	}
	e.default = h;
}));
var P = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 });
	let t = a();
	function n(e, n, r, i, a) {
		if (a.crit !== void 0 && i?.crit === void 0) throw new e(`"crit" (Critical) Header Parameter MUST be integrity protected`);
		if (!i || i.crit === void 0) return /* @__PURE__ */ new Set();
		if (!Array.isArray(i.crit) || i.crit.length === 0 || i.crit.some((e) => typeof e != `string` || e.length === 0)) throw new e(`"crit" (Critical) Header Parameter MUST be an array of non-empty strings when present`);
		let o;
		o = r === void 0 ? n : new Map([...Object.entries(r), ...n.entries()]);
		for (let n of i.crit) {
			if (!o.has(n)) throw new t.JOSENotSupported(`Extension Header Parameter "${n}" is not recognized`);
			if (a[n] === void 0) throw new e(`Extension Header Parameter "${n}" is missing`);
			if (o.get(n) && i[n] === void 0) throw new e(`Extension Header Parameter "${n}" MUST be integrity protected`);
		}
		return new Set(i.crit);
	}
	e.default = n;
}));
var F = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.default = (e, t) => {
		if (t !== void 0 && (!Array.isArray(t) || t.some((e) => typeof e != `string`))) throw TypeError(`"${e}" option must be an array of strings`);
		if (t) return new Set(t);
	};
}));
var I = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.flattenedDecrypt = m;
	let t = i(), n = v(), o = a(), s = y(), c = b(), l = re(), u = r(), d = A(), f = P(), p = F();
	async function m(e, r, i) {
		if (!(0, c.default)(e)) throw new o.JWEInvalid(`Flattened JWE must be an object`);
		if (e.protected === void 0 && e.header === void 0 && e.unprotected === void 0) throw new o.JWEInvalid(`JOSE Header missing`);
		if (e.iv !== void 0 && typeof e.iv != `string`) throw new o.JWEInvalid(`JWE Initialization Vector incorrect type`);
		if (typeof e.ciphertext != `string`) throw new o.JWEInvalid(`JWE Ciphertext missing or incorrect type`);
		if (e.tag !== void 0 && typeof e.tag != `string`) throw new o.JWEInvalid(`JWE Authentication Tag incorrect type`);
		if (e.protected !== void 0 && typeof e.protected != `string`) throw new o.JWEInvalid(`JWE Protected Header incorrect type`);
		if (e.encrypted_key !== void 0 && typeof e.encrypted_key != `string`) throw new o.JWEInvalid(`JWE Encrypted Key incorrect type`);
		if (e.aad !== void 0 && typeof e.aad != `string`) throw new o.JWEInvalid(`JWE AAD incorrect type`);
		if (e.header !== void 0 && !(0, c.default)(e.header)) throw new o.JWEInvalid(`JWE Shared Unprotected Header incorrect type`);
		if (e.unprotected !== void 0 && !(0, c.default)(e.unprotected)) throw new o.JWEInvalid(`JWE Per-Recipient Unprotected Header incorrect type`);
		let a;
		if (e.protected) try {
			let n = (0, t.decode)(e.protected);
			a = JSON.parse(u.decoder.decode(n));
		} catch {
			throw new o.JWEInvalid(`JWE Protected Header is invalid`);
		}
		if (!(0, s.default)(a, e.header, e.unprotected)) throw new o.JWEInvalid(`JWE Protected, JWE Unprotected Header, and JWE Per-Recipient Unprotected Header Parameter names must be disjoint`);
		let m = {
			...a,
			...e.header,
			...e.unprotected
		};
		if ((0, f.default)(o.JWEInvalid, /* @__PURE__ */ new Map(), i?.crit, a, m), m.zip !== void 0) throw new o.JOSENotSupported(`JWE "zip" (Compression Algorithm) Header Parameter is not supported.`);
		let { alg: h, enc: g } = m;
		if (typeof h != `string` || !h) throw new o.JWEInvalid(`missing JWE Algorithm (alg) in JWE Header`);
		if (typeof g != `string` || !g) throw new o.JWEInvalid(`missing JWE Encryption Algorithm (enc) in JWE Header`);
		let _ = i && (0, p.default)(`keyManagementAlgorithms`, i.keyManagementAlgorithms), v = i && (0, p.default)(`contentEncryptionAlgorithms`, i.contentEncryptionAlgorithms);
		if (_ && !_.has(h) || !_ && h.startsWith(`PBES2`)) throw new o.JOSEAlgNotAllowed(`"alg" (Algorithm) Header Parameter value not allowed`);
		if (v && !v.has(g)) throw new o.JOSEAlgNotAllowed(`"enc" (Encryption Algorithm) Header Parameter value not allowed`);
		let y;
		if (e.encrypted_key !== void 0) try {
			y = (0, t.decode)(e.encrypted_key);
		} catch {
			throw new o.JWEInvalid(`Failed to base64url decode the encrypted_key`);
		}
		let b = !1;
		typeof r == `function` && (r = await r(a, e), b = !0);
		let x;
		try {
			x = await (0, l.default)(h, r, y, m, i);
		} catch (e) {
			if (e instanceof TypeError || e instanceof o.JWEInvalid || e instanceof o.JOSENotSupported) throw e;
			x = (0, d.default)(g);
		}
		let S, C;
		if (e.iv !== void 0) try {
			S = (0, t.decode)(e.iv);
		} catch {
			throw new o.JWEInvalid(`Failed to base64url decode the iv`);
		}
		if (e.tag !== void 0) try {
			C = (0, t.decode)(e.tag);
		} catch {
			throw new o.JWEInvalid(`Failed to base64url decode the tag`);
		}
		let w = u.encoder.encode(e.protected ?? ``), T;
		T = e.aad === void 0 ? w : (0, u.concat)(w, u.encoder.encode(`.`), u.encoder.encode(e.aad));
		let E;
		try {
			E = (0, t.decode)(e.ciphertext);
		} catch {
			throw new o.JWEInvalid(`Failed to base64url decode the ciphertext`);
		}
		let D = { plaintext: await (0, n.default)(g, x, E, S, C, T) };
		if (e.protected !== void 0 && (D.protectedHeader = a), e.aad !== void 0) try {
			D.additionalAuthenticatedData = (0, t.decode)(e.aad);
		} catch {
			throw new o.JWEInvalid(`Failed to base64url decode the aad`);
		}
		return e.unprotected !== void 0 && (D.sharedUnprotectedHeader = e.unprotected), e.header !== void 0 && (D.unprotectedHeader = e.header), b ? {
			...D,
			key: r
		} : D;
	}
}));
var ie = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.compactDecrypt = o;
	let t = I(), n = a(), i = r();
	async function o(e, r, a) {
		if (e instanceof Uint8Array && (e = i.decoder.decode(e)), typeof e != `string`) throw new n.JWEInvalid(`Compact JWE must be a string or Uint8Array`);
		let { 0: o, 1: s, 2: c, 3: l, 4: u, length: d } = e.split(`.`);
		if (d !== 5) throw new n.JWEInvalid(`Invalid Compact JWE`);
		let f = await (0, t.flattenedDecrypt)({
			ciphertext: l,
			iv: c || void 0,
			protected: o,
			tag: u || void 0,
			encrypted_key: s || void 0
		}, r, a), p = {
			plaintext: f.plaintext,
			protectedHeader: f.protectedHeader
		};
		return typeof r == `function` ? {
			...p,
			key: f.key
		} : p;
	}
}));
var ae = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.generalDecrypt = i;
	let t = I(), n = a(), r = b();
	async function i(e, i, a) {
		if (!(0, r.default)(e)) throw new n.JWEInvalid(`General JWE must be an object`);
		if (!Array.isArray(e.recipients) || !e.recipients.every(r.default)) throw new n.JWEInvalid(`JWE Recipients missing or incorrect type`);
		if (!e.recipients.length) throw new n.JWEInvalid(`JWE Recipients has no members`);
		for (let n of e.recipients) try {
			return await (0, t.flattenedDecrypt)({
				aad: e.aad,
				ciphertext: e.ciphertext,
				encrypted_key: n.encrypted_key,
				header: n.header,
				iv: e.iv,
				protected: e.protected,
				tag: e.tag,
				unprotected: e.unprotected
			}, i, a);
		} catch {}
		throw new n.JWEDecryptionFailed();
	}
}));
var L = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.unprotected = void 0, e.unprotected = Symbol();
}));
var oe = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 });
	let n = p$1(`node:crypto`), r = i(), o = a(), s = p(), c = l(), u = h(), d = _();
	t.default = (e) => {
		let t;
		if ((0, s.isCryptoKey)(e)) {
			if (!e.extractable) throw TypeError(`CryptoKey is not extractable`);
			t = n.KeyObject.from(e);
		} else if ((0, c.default)(e)) t = e;
		else if (e instanceof Uint8Array) return {
			kty: `oct`,
			k: (0, r.encode)(e)
		};
		else throw TypeError((0, u.default)(e, ...d.types, `Uint8Array`));
		if (t.type !== `secret` && ![
			`rsa`,
			`ec`,
			`ed25519`,
			`x25519`,
			`ed448`,
			`x448`
		].includes(t.asymmetricKeyType)) throw new o.JOSENotSupported(`Unsupported key asymmetricKeyType`);
		return t.export({ format: `jwk` });
	};
}));
var R = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.exportSPKI = i, e.exportPKCS8 = a, e.exportJWK = o;
	let t = j(), n = j(), r = oe();
	async function i(e) {
		return (0, t.toSPKI)(e);
	}
	async function a(e) {
		return (0, n.toPKCS8)(e);
	}
	async function o(e) {
		return (0, r.default)(e);
	}
}));
var z = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 });
	let t = x(), n = w(), r = E(), o = O(), s = i(), c = k(), l = A(), u = a(), d = R(), f = N(), p = ne();
	async function m(e, i, a, m, h = {}) {
		let g, _, v;
		switch ((0, f.default)(e, a, `encrypt`), a = await c.default.normalizePublicKey?.(a, e) || a, e) {
			case `dir`:
				v = a;
				break;
			case `ECDH-ES`:
			case `ECDH-ES+A128KW`:
			case `ECDH-ES+A192KW`:
			case `ECDH-ES+A256KW`: {
				if (!n.ecdhAllowed(a)) throw new u.JOSENotSupported(`ECDH with the provided key is not allowed or not supported by your javascript runtime`);
				let { apu: r, apv: o } = h, { epk: c } = h;
				c ||= (await n.generateEpk(a)).privateKey;
				let { x: f, y: p, crv: y, kty: b } = await (0, d.exportJWK)(c), x = await n.deriveKey(a, c, e === `ECDH-ES` ? i : e, e === `ECDH-ES` ? (0, l.bitLength)(i) : parseInt(e.slice(-5, -2), 10), r, o);
				if (_ = { epk: {
					x: f,
					crv: y,
					kty: b
				} }, b === `EC` && (_.epk.y = p), r && (_.apu = (0, s.encode)(r)), o && (_.apv = (0, s.encode)(o)), e === `ECDH-ES`) {
					v = x;
					break;
				}
				v = m || (0, l.default)(i);
				let S = e.slice(-6);
				g = await (0, t.wrap)(S, x, v);
				break;
			}
			case `RSA1_5`:
			case `RSA-OAEP`:
			case `RSA-OAEP-256`:
			case `RSA-OAEP-384`:
			case `RSA-OAEP-512`:
				v = m || (0, l.default)(i), g = await (0, o.encrypt)(e, a, v);
				break;
			case `PBES2-HS256+A128KW`:
			case `PBES2-HS384+A192KW`:
			case `PBES2-HS512+A256KW`: {
				v = m || (0, l.default)(i);
				let { p2c: t, p2s: n } = h;
				({encryptedKey: g, ..._} = await (0, r.encrypt)(e, a, v, t, n));
				break;
			}
			case `A128KW`:
			case `A192KW`:
			case `A256KW`:
				v = m || (0, l.default)(i), g = await (0, t.wrap)(e, a, v);
				break;
			case `A128GCMKW`:
			case `A192GCMKW`:
			case `A256GCMKW`: {
				v = m || (0, l.default)(i);
				let { iv: t } = h;
				({encryptedKey: g, ..._} = await (0, p.wrap)(e, a, v, t));
				break;
			}
			default: throw new u.JOSENotSupported(`Invalid or unsupported "alg" (JWE Algorithm) header value`);
		}
		return {
			cek: v,
			encryptedKey: g,
			parameters: _
		};
	}
	e.default = m;
}));
var B = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.FlattenedEncrypt = void 0;
	let t = i(), n = L(), o = te(), s = z(), c = a(), l = y(), u = r(), d = P();
	e.FlattenedEncrypt = class {
		_plaintext;
		_protectedHeader;
		_sharedUnprotectedHeader;
		_unprotectedHeader;
		_aad;
		_cek;
		_iv;
		_keyManagementParameters;
		constructor(e) {
			if (!(e instanceof Uint8Array)) throw TypeError(`plaintext must be an instance of Uint8Array`);
			this._plaintext = e;
		}
		setKeyManagementParameters(e) {
			if (this._keyManagementParameters) throw TypeError(`setKeyManagementParameters can only be called once`);
			return this._keyManagementParameters = e, this;
		}
		setProtectedHeader(e) {
			if (this._protectedHeader) throw TypeError(`setProtectedHeader can only be called once`);
			return this._protectedHeader = e, this;
		}
		setSharedUnprotectedHeader(e) {
			if (this._sharedUnprotectedHeader) throw TypeError(`setSharedUnprotectedHeader can only be called once`);
			return this._sharedUnprotectedHeader = e, this;
		}
		setUnprotectedHeader(e) {
			if (this._unprotectedHeader) throw TypeError(`setUnprotectedHeader can only be called once`);
			return this._unprotectedHeader = e, this;
		}
		setAdditionalAuthenticatedData(e) {
			return this._aad = e, this;
		}
		setContentEncryptionKey(e) {
			if (this._cek) throw TypeError(`setContentEncryptionKey can only be called once`);
			return this._cek = e, this;
		}
		setInitializationVector(e) {
			if (this._iv) throw TypeError(`setInitializationVector can only be called once`);
			return this._iv = e, this;
		}
		async encrypt(e, r) {
			if (!this._protectedHeader && !this._unprotectedHeader && !this._sharedUnprotectedHeader) throw new c.JWEInvalid(`either setProtectedHeader, setUnprotectedHeader, or sharedUnprotectedHeader must be called before #encrypt()`);
			if (!(0, l.default)(this._protectedHeader, this._unprotectedHeader, this._sharedUnprotectedHeader)) throw new c.JWEInvalid(`JWE Protected, JWE Shared Unprotected and JWE Per-Recipient Header Parameter names must be disjoint`);
			let i = {
				...this._protectedHeader,
				...this._unprotectedHeader,
				...this._sharedUnprotectedHeader
			};
			if ((0, d.default)(c.JWEInvalid, /* @__PURE__ */ new Map(), r?.crit, this._protectedHeader, i), i.zip !== void 0) throw new c.JOSENotSupported(`JWE "zip" (Compression Algorithm) Header Parameter is not supported.`);
			let { alg: a, enc: f } = i;
			if (typeof a != `string` || !a) throw new c.JWEInvalid(`JWE "alg" (Algorithm) Header Parameter missing or invalid`);
			if (typeof f != `string` || !f) throw new c.JWEInvalid(`JWE "enc" (Encryption Algorithm) Header Parameter missing or invalid`);
			let p;
			if (this._cek && (a === `dir` || a === `ECDH-ES`)) throw TypeError(`setContentEncryptionKey cannot be called with JWE "alg" (Algorithm) Header ${a}`);
			let m;
			{
				let t;
				({cek: m, encryptedKey: p, parameters: t} = await (0, s.default)(a, f, e, this._cek, this._keyManagementParameters)), t && (r && n.unprotected in r ? this._unprotectedHeader ? this._unprotectedHeader = {
					...this._unprotectedHeader,
					...t
				} : this.setUnprotectedHeader(t) : this._protectedHeader ? this._protectedHeader = {
					...this._protectedHeader,
					...t
				} : this.setProtectedHeader(t));
			}
			let h, g, _;
			g = this._protectedHeader ? u.encoder.encode((0, t.encode)(JSON.stringify(this._protectedHeader))) : u.encoder.encode(``), this._aad ? (_ = (0, t.encode)(this._aad), h = (0, u.concat)(g, u.encoder.encode(`.`), u.encoder.encode(_))) : h = g;
			let { ciphertext: v, tag: y, iv: b } = await (0, o.default)(f, this._plaintext, m, this._iv, h), x = { ciphertext: (0, t.encode)(v) };
			return b && (x.iv = (0, t.encode)(b)), y && (x.tag = (0, t.encode)(y)), p && (x.encrypted_key = (0, t.encode)(p)), _ && (x.aad = _), this._protectedHeader && (x.protected = u.decoder.decode(g)), this._sharedUnprotectedHeader && (x.unprotected = this._sharedUnprotectedHeader), this._unprotectedHeader && (x.header = this._unprotectedHeader), x;
		}
	};
}));
var se = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.GeneralEncrypt = void 0;
	let t = B(), n = L(), r = a(), o = A(), s = y(), c = z(), l = i(), u = P();
	var d = class {
		parent;
		unprotectedHeader;
		key;
		options;
		constructor(e, t, n) {
			this.parent = e, this.key = t, this.options = n;
		}
		setUnprotectedHeader(e) {
			if (this.unprotectedHeader) throw TypeError(`setUnprotectedHeader can only be called once`);
			return this.unprotectedHeader = e, this;
		}
		addRecipient(...e) {
			return this.parent.addRecipient(...e);
		}
		encrypt(...e) {
			return this.parent.encrypt(...e);
		}
		done() {
			return this.parent;
		}
	};
	e.GeneralEncrypt = class {
		_plaintext;
		_recipients = [];
		_protectedHeader;
		_unprotectedHeader;
		_aad;
		constructor(e) {
			this._plaintext = e;
		}
		addRecipient(e, t) {
			let n = new d(this, e, { crit: t?.crit });
			return this._recipients.push(n), n;
		}
		setProtectedHeader(e) {
			if (this._protectedHeader) throw TypeError(`setProtectedHeader can only be called once`);
			return this._protectedHeader = e, this;
		}
		setSharedUnprotectedHeader(e) {
			if (this._unprotectedHeader) throw TypeError(`setSharedUnprotectedHeader can only be called once`);
			return this._unprotectedHeader = e, this;
		}
		setAdditionalAuthenticatedData(e) {
			return this._aad = e, this;
		}
		async encrypt() {
			if (!this._recipients.length) throw new r.JWEInvalid(`at least one recipient must be added`);
			if (this._recipients.length === 1) {
				let [e] = this._recipients, n = await new t.FlattenedEncrypt(this._plaintext).setAdditionalAuthenticatedData(this._aad).setProtectedHeader(this._protectedHeader).setSharedUnprotectedHeader(this._unprotectedHeader).setUnprotectedHeader(e.unprotectedHeader).encrypt(e.key, { ...e.options }), r = {
					ciphertext: n.ciphertext,
					iv: n.iv,
					recipients: [{}],
					tag: n.tag
				};
				return n.aad && (r.aad = n.aad), n.protected && (r.protected = n.protected), n.unprotected && (r.unprotected = n.unprotected), n.encrypted_key && (r.recipients[0].encrypted_key = n.encrypted_key), n.header && (r.recipients[0].header = n.header), r;
			}
			let e;
			for (let t = 0; t < this._recipients.length; t++) {
				let n = this._recipients[t];
				if (!(0, s.default)(this._protectedHeader, this._unprotectedHeader, n.unprotectedHeader)) throw new r.JWEInvalid(`JWE Protected, JWE Shared Unprotected and JWE Per-Recipient Header Parameter names must be disjoint`);
				let i = {
					...this._protectedHeader,
					...this._unprotectedHeader,
					...n.unprotectedHeader
				}, { alg: a } = i;
				if (typeof a != `string` || !a) throw new r.JWEInvalid(`JWE "alg" (Algorithm) Header Parameter missing or invalid`);
				if (a === `dir` || a === `ECDH-ES`) throw new r.JWEInvalid(`"dir" and "ECDH-ES" alg may only be used with a single recipient`);
				if (typeof i.enc != `string` || !i.enc) throw new r.JWEInvalid(`JWE "enc" (Encryption Algorithm) Header Parameter missing or invalid`);
				if (!e) e = i.enc;
				else if (e !== i.enc) throw new r.JWEInvalid(`JWE "enc" (Encryption Algorithm) Header Parameter must be the same for all recipients`);
				if ((0, u.default)(r.JWEInvalid, /* @__PURE__ */ new Map(), n.options.crit, this._protectedHeader, i), i.zip !== void 0) throw new r.JOSENotSupported(`JWE "zip" (Compression Algorithm) Header Parameter is not supported.`);
			}
			let i = (0, o.default)(e), a = {
				ciphertext: ``,
				iv: ``,
				recipients: [],
				tag: ``
			};
			for (let r = 0; r < this._recipients.length; r++) {
				let o = this._recipients[r], s = {};
				a.recipients.push(s);
				let u = {
					...this._protectedHeader,
					...this._unprotectedHeader,
					...o.unprotectedHeader
				}.alg.startsWith(`PBES2`) ? 2048 + r : void 0;
				if (r === 0) {
					let e = await new t.FlattenedEncrypt(this._plaintext).setAdditionalAuthenticatedData(this._aad).setContentEncryptionKey(i).setProtectedHeader(this._protectedHeader).setSharedUnprotectedHeader(this._unprotectedHeader).setUnprotectedHeader(o.unprotectedHeader).setKeyManagementParameters({ p2c: u }).encrypt(o.key, {
						...o.options,
						[n.unprotected]: !0
					});
					a.ciphertext = e.ciphertext, a.iv = e.iv, a.tag = e.tag, e.aad && (a.aad = e.aad), e.protected && (a.protected = e.protected), e.unprotected && (a.unprotected = e.unprotected), s.encrypted_key = e.encrypted_key, e.header && (s.header = e.header);
					continue;
				}
				let { encryptedKey: d, parameters: f } = await (0, c.default)(o.unprotectedHeader?.alg || this._protectedHeader?.alg || this._unprotectedHeader?.alg, e, o.key, i, { p2c: u });
				s.encrypted_key = (0, l.encode)(d), (o.unprotectedHeader || f) && (s.header = {
					...o.unprotectedHeader,
					...f
				});
			}
			return a;
		}
	};
}));
var V = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.default = n;
	let t = a();
	function n(e) {
		switch (e) {
			case `PS256`:
			case `RS256`:
			case `ES256`:
			case `ES256K`: return `sha256`;
			case `PS384`:
			case `RS384`:
			case `ES384`: return `sha384`;
			case `PS512`:
			case `RS512`:
			case `ES512`: return `sha512`;
			case `Ed25519`:
			case `EdDSA`: return;
			default: throw new t.JOSENotSupported(`alg ${e} is not supported either by JOSE or your javascript runtime`);
		}
	}
}));
var H = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), t.default = c;
	let n = p$1(`node:crypto`), r = C(), i = a(), o = D(), s = /* @__PURE__ */ new Map([
		[`ES256`, `P-256`],
		[`ES256K`, `secp256k1`],
		[`ES384`, `P-384`],
		[`ES512`, `P-521`]
	]);
	function c(e, t) {
		let a, c, l;
		if (t instanceof n.KeyObject) a = t.asymmetricKeyType, c = t.asymmetricKeyDetails;
		else switch (l = !0, t.kty) {
			case `RSA`:
				a = `rsa`;
				break;
			case `EC`:
				a = `ec`;
				break;
			case `OKP`:
				if (t.crv === `Ed25519`) {
					a = `ed25519`;
					break;
				}
				if (t.crv === `Ed448`) {
					a = `ed448`;
					break;
				}
				throw TypeError(`Invalid key for this operation, its crv must be Ed25519 or Ed448`);
			default: throw TypeError(`Invalid key for this operation, its kty must be RSA, OKP, or EC`);
		}
		let u;
		switch (e) {
			case `Ed25519`:
				if (a !== `ed25519`) throw TypeError(`Invalid key for this operation, its asymmetricKeyType must be ed25519`);
				break;
			case `EdDSA`:
				if (![`ed25519`, `ed448`].includes(a)) throw TypeError(`Invalid key for this operation, its asymmetricKeyType must be ed25519 or ed448`);
				break;
			case `RS256`:
			case `RS384`:
			case `RS512`:
				if (a !== `rsa`) throw TypeError(`Invalid key for this operation, its asymmetricKeyType must be rsa`);
				(0, o.default)(t, e);
				break;
			case `PS256`:
			case `PS384`:
			case `PS512`:
				if (a === `rsa-pss`) {
					let { hashAlgorithm: t, mgf1HashAlgorithm: n, saltLength: r } = c, i = parseInt(e.slice(-3), 10);
					if (t !== void 0 && (t !== `sha${i}` || n !== t)) throw TypeError(`Invalid key for this operation, its RSA-PSS parameters do not meet the requirements of "alg" ${e}`);
					if (r !== void 0 && r > i >> 3) throw TypeError(`Invalid key for this operation, its RSA-PSS parameter saltLength does not meet the requirements of "alg" ${e}`);
				} else if (a !== `rsa`) throw TypeError(`Invalid key for this operation, its asymmetricKeyType must be rsa or rsa-pss`);
				(0, o.default)(t, e), u = {
					padding: n.constants.RSA_PKCS1_PSS_PADDING,
					saltLength: n.constants.RSA_PSS_SALTLEN_DIGEST
				};
				break;
			case `ES256`:
			case `ES256K`:
			case `ES384`:
			case `ES512`: {
				if (a !== `ec`) throw TypeError(`Invalid key for this operation, its asymmetricKeyType must be ec`);
				let n = (0, r.default)(t), i = s.get(e);
				if (n !== i) throw TypeError(`Invalid key curve for the algorithm, its curve must be ${i}, got ${n}`);
				u = { dsaEncoding: `ieee-p1363` };
				break;
			}
			default: throw new i.JOSENotSupported(`alg ${e} is not supported either by JOSE or your javascript runtime`);
		}
		return l ? {
			format: `jwk`,
			key: t,
			...u
		} : u ? {
			...u,
			key: t
		} : t;
	}
}));
var ce = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.default = n;
	let t = a();
	function n(e) {
		switch (e) {
			case `HS256`: return `sha256`;
			case `HS384`: return `sha384`;
			case `HS512`: return `sha512`;
			default: throw new t.JOSENotSupported(`alg ${e} is not supported either by JOSE or your javascript runtime`);
		}
	}
}));
var U = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), t.default = c;
	let n = p$1(`node:crypto`), r = p(), i = m(), a = h(), o = _(), s = S();
	function c(e, t, c) {
		if (t instanceof Uint8Array) {
			if (!e.startsWith(`HS`)) throw TypeError((0, a.default)(t, ...o.types));
			return (0, n.createSecretKey)(t);
		}
		if (t instanceof n.KeyObject) return t;
		if ((0, r.isCryptoKey)(t)) return (0, i.checkSigCryptoKey)(t, e, c), n.KeyObject.from(t);
		if (s.isJWK(t)) return e.startsWith(`HS`) ? (0, n.createSecretKey)(Buffer.from(t.k, `base64url`)) : t;
		throw TypeError((0, a.default)(t, ...o.types, `Uint8Array`, `JSON Web Key`));
	}
}));
var W = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 });
	let n = p$1(`node:crypto`), r = p$1(`node:util`), i = V(), a = ce(), o = H(), s = U(), c = (0, r.promisify)(n.sign);
	t.default = async (e, t, r) => {
		let l = (0, s.default)(e, t, `sign`);
		if (e.startsWith(`HS`)) {
			let t = n.createHmac((0, a.default)(e), l);
			return t.update(r), t.digest();
		}
		return c((0, i.default)(e), r, (0, o.default)(e, l));
	};
}));
var le = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 });
	let n = p$1(`node:crypto`), r = p$1(`node:util`), i = V(), a = H(), o = W(), s = U(), c = (0, r.promisify)(n.verify);
	t.default = async (e, t, r, l) => {
		let u = (0, s.default)(e, t, `verify`);
		if (e.startsWith(`HS`)) {
			let t = await (0, o.default)(e, u, l), i = r;
			try {
				return n.timingSafeEqual(i, t);
			} catch {
				return !1;
			}
		}
		let d = (0, i.default)(e), f = (0, a.default)(e, u);
		try {
			return await c(d, l, f, r);
		} catch {
			return !1;
		}
	};
}));
var G = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.flattenedVerify = h;
	let t = i(), n = le(), o = a(), s = r(), c = y(), l = b(), u = N(), d = P(), f = F(), p = S(), m = M();
	async function h(e, r, i) {
		if (!(0, l.default)(e)) throw new o.JWSInvalid(`Flattened JWS must be an object`);
		if (e.protected === void 0 && e.header === void 0) throw new o.JWSInvalid(`Flattened JWS must have either of the "protected" or "header" members`);
		if (e.protected !== void 0 && typeof e.protected != `string`) throw new o.JWSInvalid(`JWS Protected Header incorrect type`);
		if (e.payload === void 0) throw new o.JWSInvalid(`JWS Payload missing`);
		if (typeof e.signature != `string`) throw new o.JWSInvalid(`JWS Signature missing or incorrect type`);
		if (e.header !== void 0 && !(0, l.default)(e.header)) throw new o.JWSInvalid(`JWS Unprotected Header incorrect type`);
		let a = {};
		if (e.protected) try {
			let n = (0, t.decode)(e.protected);
			a = JSON.parse(s.decoder.decode(n));
		} catch {
			throw new o.JWSInvalid(`JWS Protected Header is invalid`);
		}
		if (!(0, c.default)(a, e.header)) throw new o.JWSInvalid(`JWS Protected and JWS Unprotected Header Parameter names must be disjoint`);
		let h = {
			...a,
			...e.header
		}, g = (0, d.default)(o.JWSInvalid, /* @__PURE__ */ new Map([[`b64`, !0]]), i?.crit, a, h), _ = !0;
		if (g.has(`b64`) && (_ = a.b64, typeof _ != `boolean`)) throw new o.JWSInvalid(`The "b64" (base64url-encode payload) Header Parameter must be a boolean`);
		let { alg: v } = h;
		if (typeof v != `string` || !v) throw new o.JWSInvalid(`JWS "alg" (Algorithm) Header Parameter missing or invalid`);
		let y = i && (0, f.default)(`algorithms`, i.algorithms);
		if (y && !y.has(v)) throw new o.JOSEAlgNotAllowed(`"alg" (Algorithm) Header Parameter value not allowed`);
		if (_) {
			if (typeof e.payload != `string`) throw new o.JWSInvalid(`JWS Payload must be a string`);
		} else if (typeof e.payload != `string` && !(e.payload instanceof Uint8Array)) throw new o.JWSInvalid(`JWS Payload must be a string or an Uint8Array instance`);
		let b = !1;
		typeof r == `function` ? (r = await r(a, e), b = !0, (0, u.checkKeyTypeWithJwk)(v, r, `verify`), (0, p.isJWK)(r) && (r = await (0, m.importJWK)(r, v))) : (0, u.checkKeyTypeWithJwk)(v, r, `verify`);
		let x = (0, s.concat)(s.encoder.encode(e.protected ?? ``), s.encoder.encode(`.`), typeof e.payload == `string` ? s.encoder.encode(e.payload) : e.payload), S;
		try {
			S = (0, t.decode)(e.signature);
		} catch {
			throw new o.JWSInvalid(`Failed to base64url decode the signature`);
		}
		if (!await (0, n.default)(v, r, S, x)) throw new o.JWSSignatureVerificationFailed();
		let C;
		if (_) try {
			C = (0, t.decode)(e.payload);
		} catch {
			throw new o.JWSInvalid(`Failed to base64url decode the payload`);
		}
		else C = typeof e.payload == `string` ? s.encoder.encode(e.payload) : e.payload;
		let w = { payload: C };
		return e.protected !== void 0 && (w.protectedHeader = a), e.header !== void 0 && (w.unprotectedHeader = e.header), b ? {
			...w,
			key: r
		} : w;
	}
}));
var K = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.compactVerify = o;
	let t = G(), n = a(), i = r();
	async function o(e, r, a) {
		if (e instanceof Uint8Array && (e = i.decoder.decode(e)), typeof e != `string`) throw new n.JWSInvalid(`Compact JWS must be a string or Uint8Array`);
		let { 0: o, 1: s, 2: c, length: l } = e.split(`.`);
		if (l !== 3) throw new n.JWSInvalid(`Invalid Compact JWS`);
		let u = await (0, t.flattenedVerify)({
			payload: s,
			protected: o,
			signature: c
		}, r, a), d = {
			payload: u.payload,
			protectedHeader: u.protectedHeader
		};
		return typeof r == `function` ? {
			...d,
			key: u.key
		} : d;
	}
}));
var ue = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.generalVerify = i;
	let t = G(), n = a(), r = b();
	async function i(e, i, a) {
		if (!(0, r.default)(e)) throw new n.JWSInvalid(`General JWS must be an object`);
		if (!Array.isArray(e.signatures) || !e.signatures.every(r.default)) throw new n.JWSInvalid(`JWS Signatures missing or incorrect type`);
		for (let n of e.signatures) try {
			return await (0, t.flattenedVerify)({
				header: n.header,
				payload: e.payload,
				protected: n.protected,
				signature: n.signature
			}, i, a);
		} catch {}
		throw new n.JWSSignatureVerificationFailed();
	}
}));
var q = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.default = (e) => Math.floor(e.getTime() / 1e3);
}));
var J = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 });
	let t = /^(\+|\-)? ?(\d+|\d+\.\d+) ?(seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)(?: (ago|from now))?$/i;
	e.default = (e) => {
		let n = t.exec(e);
		if (!n || n[4] && n[1]) throw TypeError(`Invalid time period format`);
		let r = parseFloat(n[2]), i = n[3].toLowerCase(), a;
		switch (i) {
			case `sec`:
			case `secs`:
			case `second`:
			case `seconds`:
			case `s`:
				a = Math.round(r);
				break;
			case `minute`:
			case `minutes`:
			case `min`:
			case `mins`:
			case `m`:
				a = Math.round(r * 60);
				break;
			case `hour`:
			case `hours`:
			case `hr`:
			case `hrs`:
			case `h`:
				a = Math.round(r * 3600);
				break;
			case `day`:
			case `days`:
			case `d`:
				a = Math.round(r * 86400);
				break;
			case `week`:
			case `weeks`:
			case `w`:
				a = Math.round(r * 604800);
				break;
			default: a = Math.round(r * 31557600);
		}
		return n[1] === `-` || n[4] === `ago` ? -a : a;
	};
}));
var Y = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 });
	let t = a(), n = r(), i = q(), o = J(), s = b(), c = (e) => e.toLowerCase().replace(/^application\//, ``), l = (e, t) => typeof e == `string` ? t.includes(e) : Array.isArray(e) ? t.some(Set.prototype.has.bind(new Set(e))) : !1;
	e.default = (e, r, a = {}) => {
		let u;
		try {
			u = JSON.parse(n.decoder.decode(r));
		} catch {}
		if (!(0, s.default)(u)) throw new t.JWTInvalid(`JWT Claims Set must be a top-level JSON object`);
		let { typ: d } = a;
		if (d && (typeof e.typ != `string` || c(e.typ) !== c(d))) throw new t.JWTClaimValidationFailed(`unexpected "typ" JWT header value`, u, `typ`, `check_failed`);
		let { requiredClaims: f = [], issuer: p, subject: m, audience: h, maxTokenAge: g } = a, _ = [...f];
		g !== void 0 && _.push(`iat`), h !== void 0 && _.push(`aud`), m !== void 0 && _.push(`sub`), p !== void 0 && _.push(`iss`);
		for (let e of new Set(_.reverse())) if (!(e in u)) throw new t.JWTClaimValidationFailed(`missing required "${e}" claim`, u, e, `missing`);
		if (p && !(Array.isArray(p) ? p : [p]).includes(u.iss)) throw new t.JWTClaimValidationFailed(`unexpected "iss" claim value`, u, `iss`, `check_failed`);
		if (m && u.sub !== m) throw new t.JWTClaimValidationFailed(`unexpected "sub" claim value`, u, `sub`, `check_failed`);
		if (h && !l(u.aud, typeof h == `string` ? [h] : h)) throw new t.JWTClaimValidationFailed(`unexpected "aud" claim value`, u, `aud`, `check_failed`);
		let v;
		switch (typeof a.clockTolerance) {
			case `string`:
				v = (0, o.default)(a.clockTolerance);
				break;
			case `number`:
				v = a.clockTolerance;
				break;
			case `undefined`:
				v = 0;
				break;
			default: throw TypeError(`Invalid clockTolerance option type`);
		}
		let { currentDate: y } = a, b = (0, i.default)(y || /* @__PURE__ */ new Date());
		if ((u.iat !== void 0 || g) && typeof u.iat != `number`) throw new t.JWTClaimValidationFailed(`"iat" claim must be a number`, u, `iat`, `invalid`);
		if (u.nbf !== void 0) {
			if (typeof u.nbf != `number`) throw new t.JWTClaimValidationFailed(`"nbf" claim must be a number`, u, `nbf`, `invalid`);
			if (u.nbf > b + v) throw new t.JWTClaimValidationFailed(`"nbf" claim timestamp check failed`, u, `nbf`, `check_failed`);
		}
		if (u.exp !== void 0) {
			if (typeof u.exp != `number`) throw new t.JWTClaimValidationFailed(`"exp" claim must be a number`, u, `exp`, `invalid`);
			if (u.exp <= b - v) throw new t.JWTExpired(`"exp" claim timestamp check failed`, u, `exp`, `check_failed`);
		}
		if (g) {
			let e = b - u.iat, n = typeof g == `number` ? g : (0, o.default)(g);
			if (e - v > n) throw new t.JWTExpired(`"iat" claim timestamp check failed (too far in the past)`, u, `iat`, `check_failed`);
			if (e < 0 - v) throw new t.JWTClaimValidationFailed(`"iat" claim timestamp check failed (it should be in the past)`, u, `iat`, `check_failed`);
		}
		return u;
	};
}));
var de = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.jwtVerify = i;
	let t = K(), n = Y(), r = a();
	async function i(e, i, a) {
		let o = await (0, t.compactVerify)(e, i, a);
		if (o.protectedHeader.crit?.includes(`b64`) && o.protectedHeader.b64 === !1) throw new r.JWTInvalid(`JWTs MUST NOT use unencoded payload`);
		let s = {
			payload: (0, n.default)(o.protectedHeader, o.payload, a),
			protectedHeader: o.protectedHeader
		};
		return typeof i == `function` ? {
			...s,
			key: o.key
		} : s;
	}
}));
var fe = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.jwtDecrypt = i;
	let t = ie(), n = Y(), r = a();
	async function i(e, i, a) {
		let o = await (0, t.compactDecrypt)(e, i, a), s = (0, n.default)(o.protectedHeader, o.plaintext, a), { protectedHeader: c } = o;
		if (c.iss !== void 0 && c.iss !== s.iss) throw new r.JWTClaimValidationFailed(`replicated "iss" claim header parameter mismatch`, s, `iss`, `mismatch`);
		if (c.sub !== void 0 && c.sub !== s.sub) throw new r.JWTClaimValidationFailed(`replicated "sub" claim header parameter mismatch`, s, `sub`, `mismatch`);
		if (c.aud !== void 0 && JSON.stringify(c.aud) !== JSON.stringify(s.aud)) throw new r.JWTClaimValidationFailed(`replicated "aud" claim header parameter mismatch`, s, `aud`, `mismatch`);
		let l = {
			payload: s,
			protectedHeader: c
		};
		return typeof i == `function` ? {
			...l,
			key: o.key
		} : l;
	}
}));
var X = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.CompactEncrypt = void 0;
	let t = B();
	e.CompactEncrypt = class {
		_flattened;
		constructor(e) {
			this._flattened = new t.FlattenedEncrypt(e);
		}
		setContentEncryptionKey(e) {
			return this._flattened.setContentEncryptionKey(e), this;
		}
		setInitializationVector(e) {
			return this._flattened.setInitializationVector(e), this;
		}
		setProtectedHeader(e) {
			return this._flattened.setProtectedHeader(e), this;
		}
		setKeyManagementParameters(e) {
			return this._flattened.setKeyManagementParameters(e), this;
		}
		async encrypt(e, t) {
			let n = await this._flattened.encrypt(e, t);
			return [
				n.protected,
				n.encrypted_key,
				n.iv,
				n.ciphertext,
				n.tag
			].join(`.`);
		}
	};
}));
var Z = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.FlattenedSign = void 0;
	let t = i(), n = W(), o = y(), s = a(), c = r(), l = N(), u = P();
	e.FlattenedSign = class {
		_payload;
		_protectedHeader;
		_unprotectedHeader;
		constructor(e) {
			if (!(e instanceof Uint8Array)) throw TypeError(`payload must be an instance of Uint8Array`);
			this._payload = e;
		}
		setProtectedHeader(e) {
			if (this._protectedHeader) throw TypeError(`setProtectedHeader can only be called once`);
			return this._protectedHeader = e, this;
		}
		setUnprotectedHeader(e) {
			if (this._unprotectedHeader) throw TypeError(`setUnprotectedHeader can only be called once`);
			return this._unprotectedHeader = e, this;
		}
		async sign(e, r) {
			if (!this._protectedHeader && !this._unprotectedHeader) throw new s.JWSInvalid(`either setProtectedHeader or setUnprotectedHeader must be called before #sign()`);
			if (!(0, o.default)(this._protectedHeader, this._unprotectedHeader)) throw new s.JWSInvalid(`JWS Protected and JWS Unprotected Header Parameter names must be disjoint`);
			let i = {
				...this._protectedHeader,
				...this._unprotectedHeader
			}, a = (0, u.default)(s.JWSInvalid, /* @__PURE__ */ new Map([[`b64`, !0]]), r?.crit, this._protectedHeader, i), d = !0;
			if (a.has(`b64`) && (d = this._protectedHeader.b64, typeof d != `boolean`)) throw new s.JWSInvalid(`The "b64" (base64url-encode payload) Header Parameter must be a boolean`);
			let { alg: f } = i;
			if (typeof f != `string` || !f) throw new s.JWSInvalid(`JWS "alg" (Algorithm) Header Parameter missing or invalid`);
			(0, l.checkKeyTypeWithJwk)(f, e, `sign`);
			let p = this._payload;
			d && (p = c.encoder.encode((0, t.encode)(p)));
			let m;
			m = this._protectedHeader ? c.encoder.encode((0, t.encode)(JSON.stringify(this._protectedHeader))) : c.encoder.encode(``);
			let h = (0, c.concat)(m, c.encoder.encode(`.`), p), g = await (0, n.default)(f, e, h), _ = {
				signature: (0, t.encode)(g),
				payload: ``
			};
			return d && (_.payload = c.decoder.decode(p)), this._unprotectedHeader && (_.header = this._unprotectedHeader), this._protectedHeader && (_.protected = c.decoder.decode(m)), _;
		}
	};
}));
var pe = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.CompactSign = void 0;
	let t = Z();
	e.CompactSign = class {
		_flattened;
		constructor(e) {
			this._flattened = new t.FlattenedSign(e);
		}
		setProtectedHeader(e) {
			return this._flattened.setProtectedHeader(e), this;
		}
		async sign(e, t) {
			let n = await this._flattened.sign(e, t);
			if (n.payload === void 0) throw TypeError(`use the flattened module for creating JWS with b64: false`);
			return `${n.protected}.${n.payload}.${n.signature}`;
		}
	};
}));
var me = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.GeneralSign = void 0;
	let t = Z(), n = a();
	var r = class {
		parent;
		protectedHeader;
		unprotectedHeader;
		options;
		key;
		constructor(e, t, n) {
			this.parent = e, this.key = t, this.options = n;
		}
		setProtectedHeader(e) {
			if (this.protectedHeader) throw TypeError(`setProtectedHeader can only be called once`);
			return this.protectedHeader = e, this;
		}
		setUnprotectedHeader(e) {
			if (this.unprotectedHeader) throw TypeError(`setUnprotectedHeader can only be called once`);
			return this.unprotectedHeader = e, this;
		}
		addSignature(...e) {
			return this.parent.addSignature(...e);
		}
		sign(...e) {
			return this.parent.sign(...e);
		}
		done() {
			return this.parent;
		}
	};
	e.GeneralSign = class {
		_payload;
		_signatures = [];
		constructor(e) {
			this._payload = e;
		}
		addSignature(e, t) {
			let n = new r(this, e, t);
			return this._signatures.push(n), n;
		}
		async sign() {
			if (!this._signatures.length) throw new n.JWSInvalid(`at least one signature must be added`);
			let e = {
				signatures: [],
				payload: ``
			};
			for (let r = 0; r < this._signatures.length; r++) {
				let i = this._signatures[r], a = new t.FlattenedSign(this._payload);
				a.setProtectedHeader(i.protectedHeader), a.setUnprotectedHeader(i.unprotectedHeader);
				let { payload: o, ...s } = await a.sign(i.key, i.options);
				if (r === 0) e.payload = o;
				else if (e.payload !== o) throw new n.JWSInvalid(`inconsistent use of JWS Unencoded Payload (RFC7797)`);
				e.signatures.push(s);
			}
			return e;
		}
	};
}));
var Q = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ProduceJWT = void 0;
	let t = q(), n = b(), r = J();
	function i(e, t) {
		if (!Number.isFinite(t)) throw TypeError(`Invalid ${e} input`);
		return t;
	}
	e.ProduceJWT = class {
		_payload;
		constructor(e = {}) {
			if (!(0, n.default)(e)) throw TypeError(`JWT Claims Set MUST be an object`);
			this._payload = e;
		}
		setIssuer(e) {
			return this._payload = {
				...this._payload,
				iss: e
			}, this;
		}
		setSubject(e) {
			return this._payload = {
				...this._payload,
				sub: e
			}, this;
		}
		setAudience(e) {
			return this._payload = {
				...this._payload,
				aud: e
			}, this;
		}
		setJti(e) {
			return this._payload = {
				...this._payload,
				jti: e
			}, this;
		}
		setNotBefore(e) {
			return this._payload = typeof e == `number` ? {
				...this._payload,
				nbf: i(`setNotBefore`, e)
			} : e instanceof Date ? {
				...this._payload,
				nbf: i(`setNotBefore`, (0, t.default)(e))
			} : {
				...this._payload,
				nbf: (0, t.default)(/* @__PURE__ */ new Date()) + (0, r.default)(e)
			}, this;
		}
		setExpirationTime(e) {
			return this._payload = typeof e == `number` ? {
				...this._payload,
				exp: i(`setExpirationTime`, e)
			} : e instanceof Date ? {
				...this._payload,
				exp: i(`setExpirationTime`, (0, t.default)(e))
			} : {
				...this._payload,
				exp: (0, t.default)(/* @__PURE__ */ new Date()) + (0, r.default)(e)
			}, this;
		}
		setIssuedAt(e) {
			return this._payload = e === void 0 ? {
				...this._payload,
				iat: (0, t.default)(/* @__PURE__ */ new Date())
			} : e instanceof Date ? {
				...this._payload,
				iat: i(`setIssuedAt`, (0, t.default)(e))
			} : typeof e == `string` ? {
				...this._payload,
				iat: i(`setIssuedAt`, (0, t.default)(/* @__PURE__ */ new Date()) + (0, r.default)(e))
			} : {
				...this._payload,
				iat: i(`setIssuedAt`, e)
			}, this;
		}
	};
}));
var he = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.SignJWT = void 0;
	let t = pe(), n = a(), i = r(), o = Q();
	e.SignJWT = class extends o.ProduceJWT {
		_protectedHeader;
		setProtectedHeader(e) {
			return this._protectedHeader = e, this;
		}
		async sign(e, r) {
			let a = new t.CompactSign(i.encoder.encode(JSON.stringify(this._payload)));
			if (a.setProtectedHeader(this._protectedHeader), Array.isArray(this._protectedHeader?.crit) && this._protectedHeader.crit.includes(`b64`) && this._protectedHeader.b64 === !1) throw new n.JWTInvalid(`JWTs MUST NOT use unencoded payload`);
			return a.sign(e, r);
		}
	};
}));
var ge = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.EncryptJWT = void 0;
	let t = X(), n = r(), i = Q();
	e.EncryptJWT = class extends i.ProduceJWT {
		_cek;
		_iv;
		_keyManagementParameters;
		_protectedHeader;
		_replicateIssuerAsHeader;
		_replicateSubjectAsHeader;
		_replicateAudienceAsHeader;
		setProtectedHeader(e) {
			if (this._protectedHeader) throw TypeError(`setProtectedHeader can only be called once`);
			return this._protectedHeader = e, this;
		}
		setKeyManagementParameters(e) {
			if (this._keyManagementParameters) throw TypeError(`setKeyManagementParameters can only be called once`);
			return this._keyManagementParameters = e, this;
		}
		setContentEncryptionKey(e) {
			if (this._cek) throw TypeError(`setContentEncryptionKey can only be called once`);
			return this._cek = e, this;
		}
		setInitializationVector(e) {
			if (this._iv) throw TypeError(`setInitializationVector can only be called once`);
			return this._iv = e, this;
		}
		replicateIssuerAsHeader() {
			return this._replicateIssuerAsHeader = !0, this;
		}
		replicateSubjectAsHeader() {
			return this._replicateSubjectAsHeader = !0, this;
		}
		replicateAudienceAsHeader() {
			return this._replicateAudienceAsHeader = !0, this;
		}
		async encrypt(e, r) {
			let i = new t.CompactEncrypt(n.encoder.encode(JSON.stringify(this._payload)));
			return this._replicateIssuerAsHeader && (this._protectedHeader = {
				...this._protectedHeader,
				iss: this._payload.iss
			}), this._replicateSubjectAsHeader && (this._protectedHeader = {
				...this._protectedHeader,
				sub: this._payload.sub
			}), this._replicateAudienceAsHeader && (this._protectedHeader = {
				...this._protectedHeader,
				aud: this._payload.aud
			}), i.setProtectedHeader(this._protectedHeader), this._iv && i.setInitializationVector(this._iv), this._cek && i.setContentEncryptionKey(this._cek), this._keyManagementParameters && i.setKeyManagementParameters(this._keyManagementParameters), i.encrypt(e, r);
		}
	};
}));
var _e = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.calculateJwkThumbprint = d, e.calculateJwkThumbprintUri = f;
	let t = n(), o = i(), s = a(), c = r(), l = b(), u = (e, t) => {
		if (typeof e != `string` || !e) throw new s.JWKInvalid(`${t} missing or invalid`);
	};
	async function d(e, n) {
		if (!(0, l.default)(e)) throw TypeError(`JWK must be an object`);
		if (n ??= `sha256`, n !== `sha256` && n !== `sha384` && n !== `sha512`) throw TypeError(`digestAlgorithm must one of "sha256", "sha384", or "sha512"`);
		let r;
		switch (e.kty) {
			case `EC`:
				u(e.crv, `"crv" (Curve) Parameter`), u(e.x, `"x" (X Coordinate) Parameter`), u(e.y, `"y" (Y Coordinate) Parameter`), r = {
					crv: e.crv,
					kty: e.kty,
					x: e.x,
					y: e.y
				};
				break;
			case `OKP`:
				u(e.crv, `"crv" (Subtype of Key Pair) Parameter`), u(e.x, `"x" (Public Key) Parameter`), r = {
					crv: e.crv,
					kty: e.kty,
					x: e.x
				};
				break;
			case `RSA`:
				u(e.e, `"e" (Exponent) Parameter`), u(e.n, `"n" (Modulus) Parameter`), r = {
					e: e.e,
					kty: e.kty,
					n: e.n
				};
				break;
			case `oct`:
				u(e.k, `"k" (Key Value) Parameter`), r = {
					k: e.k,
					kty: e.kty
				};
				break;
			default: throw new s.JOSENotSupported(`"kty" (Key Type) Parameter missing or unsupported`);
		}
		let i = c.encoder.encode(JSON.stringify(r));
		return (0, o.encode)(await (0, t.default)(n, i));
	}
	async function f(e, t) {
		t ??= `sha256`;
		let n = await d(e, t);
		return `urn:ietf:params:oauth:jwk-thumbprint:sha-${t.slice(-3)}:${n}`;
	}
}));
var ve = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.EmbeddedJWK = i;
	let t = M(), n = b(), r = a();
	async function i(e, i) {
		let a = {
			...e,
			...i?.header
		};
		if (!(0, n.default)(a.jwk)) throw new r.JWSInvalid(`"jwk" (JSON Web Key) Header Parameter must be a JSON object`);
		let o = await (0, t.importJWK)({
			...a.jwk,
			ext: !0
		}, a.alg);
		if (o instanceof Uint8Array || o.type !== `public`) throw new r.JWSInvalid(`"jwk" (JSON Web Key) Header Parameter must be a public key`);
		return o;
	}
}));
var ye = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.createLocalJWKSet = d;
	let t = M(), n = a(), r = b();
	function i(e) {
		switch (typeof e == `string` && e.slice(0, 2)) {
			case `RS`:
			case `PS`: return `RSA`;
			case `ES`: return `EC`;
			case `Ed`: return `OKP`;
			default: throw new n.JOSENotSupported(`Unsupported "alg" value for a JSON Web Key Set`);
		}
	}
	function o(e) {
		return e && typeof e == `object` && Array.isArray(e.keys) && e.keys.every(s);
	}
	function s(e) {
		return (0, r.default)(e);
	}
	function c(e) {
		return typeof structuredClone == `function` ? structuredClone(e) : JSON.parse(JSON.stringify(e));
	}
	var l = class {
		_jwks;
		_cached = /* @__PURE__ */ new WeakMap();
		constructor(e) {
			if (!o(e)) throw new n.JWKSInvalid(`JSON Web Key Set malformed`);
			this._jwks = c(e);
		}
		async getKey(e, t) {
			let { alg: r, kid: a } = {
				...e,
				...t?.header
			}, o = i(r), s = this._jwks.keys.filter((e) => {
				let t = o === e.kty;
				if (t && typeof a == `string` && (t = a === e.kid), t && typeof e.alg == `string` && (t = r === e.alg), t && typeof e.use == `string` && (t = e.use === `sig`), t && Array.isArray(e.key_ops) && (t = e.key_ops.includes(`verify`)), t) switch (r) {
					case `ES256`:
						t = e.crv === `P-256`;
						break;
					case `ES256K`:
						t = e.crv === `secp256k1`;
						break;
					case `ES384`:
						t = e.crv === `P-384`;
						break;
					case `ES512`:
						t = e.crv === `P-521`;
						break;
					case `Ed25519`:
						t = e.crv === `Ed25519`;
						break;
					case `EdDSA`: t = e.crv === `Ed25519` || e.crv === `Ed448`;
				}
				return t;
			}), { 0: c, length: l } = s;
			if (l === 0) throw new n.JWKSNoMatchingKey();
			if (l !== 1) {
				let e = new n.JWKSMultipleMatchingKeys(), { _cached: t } = this;
				throw e[Symbol.asyncIterator] = async function* () {
					for (let e of s) try {
						yield await u(t, e, r);
					} catch {}
				}, e;
			}
			return u(this._cached, c, r);
		}
	};
	async function u(e, r, i) {
		let a = e.get(r) || e.set(r, {}).get(r);
		if (a[i] === void 0) {
			let e = await (0, t.importJWK)({
				...r,
				ext: !0
			}, i);
			if (e instanceof Uint8Array || e.type !== `public`) throw new n.JWKSInvalid(`JSON Web Key Set members must be public keys`);
			a[i] = e;
		}
		return a[i];
	}
	function d(e) {
		let t = new l(e), n = async (e, n) => t.getKey(e, n);
		return Object.defineProperties(n, { jwks: {
			value: () => c(t._jwks),
			enumerable: !0,
			configurable: !1,
			writable: !1
		} }), n;
	}
}));
var be = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 });
	let n = p$1(`node:http`), i = p$1(`node:https`), o = p$1(`node:events`), s = a(), c = r();
	t.default = async (e, t, r) => {
		let a;
		switch (e.protocol) {
			case `https:`:
				a = i.get;
				break;
			case `http:`:
				a = n.get;
				break;
			default: throw TypeError(`Unsupported URL protocol.`);
		}
		let { agent: l, headers: u } = r, d = a(e.href, {
			agent: l,
			timeout: t,
			headers: u
		}), [f] = await Promise.race([(0, o.once)(d, `response`), (0, o.once)(d, `timeout`)]);
		if (!f) throw d.destroy(), new s.JWKSTimeout();
		if (f.statusCode !== 200) throw new s.JOSEError(`Expected 200 OK from the JSON Web Key Set HTTP response`);
		let p = [];
		for await (let e of f) p.push(e);
		try {
			return JSON.parse(c.decoder.decode((0, c.concat)(...p)));
		} catch {
			throw new s.JOSEError(`Failed to parse the JSON Web Key Set HTTP response as JSON`);
		}
	};
}));
var xe = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.experimental_jwksCache = e.jwksCache = void 0, e.createRemoteJWKSet = u;
	let t = be(), n = a(), r = ye(), i = b();
	function o() {
		return typeof WebSocketPair < `u` || typeof navigator < `u` && navigator.userAgent === `Cloudflare-Workers` || typeof EdgeRuntime < `u` && EdgeRuntime === `vercel`;
	}
	let s;
	typeof navigator < `u` && navigator.userAgent?.startsWith?.(`Mozilla/5.0 `) || (s = `jose/v5.10.0`), e.jwksCache = Symbol();
	function c(e, t) {
		return !(typeof e != `object` || !e || !(`uat` in e) || typeof e.uat != `number` || Date.now() - e.uat >= t || !(`jwks` in e) || !(0, i.default)(e.jwks) || !Array.isArray(e.jwks.keys) || !Array.prototype.every.call(e.jwks.keys, i.default));
	}
	var l = class {
		_url;
		_timeoutDuration;
		_cooldownDuration;
		_cacheMaxAge;
		_jwksTimestamp;
		_pendingFetch;
		_options;
		_local;
		_cache;
		constructor(t, n) {
			if (!(t instanceof URL)) throw TypeError(`url must be an instance of URL`);
			this._url = new URL(t.href), this._options = {
				agent: n?.agent,
				headers: n?.headers
			}, this._timeoutDuration = typeof n?.timeoutDuration == `number` ? n?.timeoutDuration : 5e3, this._cooldownDuration = typeof n?.cooldownDuration == `number` ? n?.cooldownDuration : 3e4, this._cacheMaxAge = typeof n?.cacheMaxAge == `number` ? n?.cacheMaxAge : 6e5, n?.[e.jwksCache] !== void 0 && (this._cache = n?.[e.jwksCache], c(n?.[e.jwksCache], this._cacheMaxAge) && (this._jwksTimestamp = this._cache.uat, this._local = (0, r.createLocalJWKSet)(this._cache.jwks)));
		}
		coolingDown() {
			return typeof this._jwksTimestamp == `number` && Date.now() < this._jwksTimestamp + this._cooldownDuration;
		}
		fresh() {
			return typeof this._jwksTimestamp == `number` && Date.now() < this._jwksTimestamp + this._cacheMaxAge;
		}
		async getKey(e, t) {
			this._local && this.fresh() || await this.reload();
			try {
				return await this._local(e, t);
			} catch (r) {
				if (r instanceof n.JWKSNoMatchingKey && this.coolingDown() === !1) return await this.reload(), this._local(e, t);
				throw r;
			}
		}
		async reload() {
			this._pendingFetch && o() && (this._pendingFetch = void 0);
			let e = new Headers(this._options.headers);
			s && !e.has(`User-Agent`) && (e.set(`User-Agent`, s), this._options.headers = Object.fromEntries(e.entries())), this._pendingFetch ||= (0, t.default)(this._url, this._timeoutDuration, this._options).then((e) => {
				this._local = (0, r.createLocalJWKSet)(e), this._cache && (this._cache.uat = Date.now(), this._cache.jwks = e), this._jwksTimestamp = Date.now(), this._pendingFetch = void 0;
			}).catch((e) => {
				throw this._pendingFetch = void 0, e;
			}), await this._pendingFetch;
		}
	};
	function u(e, t) {
		let n = new l(e, t), r = async (e, t) => n.getKey(e, t);
		return Object.defineProperties(r, {
			coolingDown: {
				get: () => n.coolingDown(),
				enumerable: !0,
				configurable: !1
			},
			fresh: {
				get: () => n.fresh(),
				enumerable: !0,
				configurable: !1
			},
			reload: {
				value: () => n.reload(),
				enumerable: !0,
				configurable: !1,
				writable: !1
			},
			reloading: {
				get: () => !!n._pendingFetch,
				enumerable: !0,
				configurable: !1
			},
			jwks: {
				value: () => n._local?.jwks(),
				enumerable: !0,
				configurable: !1,
				writable: !1
			}
		}), r;
	}
	e.experimental_jwksCache = e.jwksCache;
}));
var Se = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.UnsecuredJWT = void 0;
	let t = i(), n = r(), o = a(), s = Y(), c = Q();
	e.UnsecuredJWT = class extends c.ProduceJWT {
		encode() {
			return `${t.encode(JSON.stringify({ alg: `none` }))}.${t.encode(JSON.stringify(this._payload))}.`;
		}
		static decode(e, r) {
			if (typeof e != `string`) throw new o.JWTInvalid(`Unsecured JWT must be a string`);
			let { 0: i, 1: a, 2: c, length: l } = e.split(`.`);
			if (l !== 3 || c !== ``) throw new o.JWTInvalid(`Invalid Unsecured JWT`);
			let u;
			try {
				if (u = JSON.parse(n.decoder.decode(t.decode(i))), u.alg !== `none`) throw Error();
			} catch {
				throw new o.JWTInvalid(`Invalid Unsecured JWT`);
			}
			return {
				payload: (0, s.default)(u, t.decode(a), r),
				header: u
			};
		}
	};
}));
var $ = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.decode = e.encode = void 0;
	let t = i();
	e.encode = t.encode, e.decode = t.decode;
}));
var Ce = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.decodeProtectedHeader = a;
	let t = $(), n = r(), i = b();
	function a(e) {
		let r;
		if (typeof e == `string`) {
			let t = e.split(`.`);
			(t.length === 3 || t.length === 5) && ([r] = t);
		} else if (typeof e == `object` && e) {
			if (`protected` in e) r = e.protected;
			else throw TypeError(`Token does not contain a Protected Header`);
		}
		try {
			if (typeof r != `string` || !r) throw Error();
			let e = JSON.parse(n.decoder.decode((0, t.decode)(r)));
			if (!(0, i.default)(e)) throw Error();
			return e;
		} catch {
			throw TypeError(`Invalid Token or Protected Header formatting`);
		}
	}
}));
var we = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.decodeJwt = s;
	let t = $(), n = r(), i = b(), o = a();
	function s(e) {
		if (typeof e != `string`) throw new o.JWTInvalid(`JWTs must use Compact JWS serialization, JWT must be a string`);
		let { 1: r, length: a } = e.split(`.`);
		if (a === 5) throw new o.JWTInvalid(`Only JWTs using Compact JWS serialization can be decoded`);
		if (a !== 3) throw new o.JWTInvalid(`Invalid JWT`);
		if (!r) throw new o.JWTInvalid(`JWTs must contain a payload`);
		let s;
		try {
			s = (0, t.decode)(r);
		} catch {
			throw new o.JWTInvalid(`Failed to base64url decode the payload`);
		}
		let c;
		try {
			c = JSON.parse(n.decoder.decode(s));
		} catch {
			throw new o.JWTInvalid(`Failed to parse the decoded payload as JSON`);
		}
		if (!(0, i.default)(c)) throw new o.JWTInvalid(`Invalid JWT Claims Set`);
		return c;
	}
}));
var Te = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), t.generateSecret = l, t.generateKeyPair = u;
	let n = p$1(`node:crypto`), r = p$1(`node:util`), i = o(), s = a(), c = (0, r.promisify)(n.generateKeyPair);
	async function l(e, t) {
		let r;
		switch (e) {
			case `HS256`:
			case `HS384`:
			case `HS512`:
			case `A128CBC-HS256`:
			case `A192CBC-HS384`:
			case `A256CBC-HS512`:
				r = parseInt(e.slice(-3), 10);
				break;
			case `A128KW`:
			case `A192KW`:
			case `A256KW`:
			case `A128GCMKW`:
			case `A192GCMKW`:
			case `A256GCMKW`:
			case `A128GCM`:
			case `A192GCM`:
			case `A256GCM`:
				r = parseInt(e.slice(1, 4), 10);
				break;
			default: throw new s.JOSENotSupported(`Invalid or unsupported JWK "alg" (Algorithm) Parameter value`);
		}
		return (0, n.createSecretKey)((0, i.default)(new Uint8Array(r >> 3)));
	}
	async function u(e, t) {
		switch (e) {
			case `RS256`:
			case `RS384`:
			case `RS512`:
			case `PS256`:
			case `PS384`:
			case `PS512`:
			case `RSA-OAEP`:
			case `RSA-OAEP-256`:
			case `RSA-OAEP-384`:
			case `RSA-OAEP-512`:
			case `RSA1_5`: {
				let e = t?.modulusLength ?? 2048;
				if (typeof e != `number` || e < 2048) throw new s.JOSENotSupported(`Invalid or unsupported modulusLength option provided, 2048 bits or larger keys must be used`);
				return await c(`rsa`, {
					modulusLength: e,
					publicExponent: 65537
				});
			}
			case `ES256`: return c(`ec`, { namedCurve: `P-256` });
			case `ES256K`: return c(`ec`, { namedCurve: `secp256k1` });
			case `ES384`: return c(`ec`, { namedCurve: `P-384` });
			case `ES512`: return c(`ec`, { namedCurve: `P-521` });
			case `Ed25519`: return c(`ed25519`);
			case `EdDSA`: switch (t?.crv) {
				case void 0:
				case `Ed25519`: return c(`ed25519`);
				case `Ed448`: return c(`ed448`);
				default: throw new s.JOSENotSupported(`Invalid or unsupported crv option provided, supported values are Ed25519 and Ed448`);
			}
			case `ECDH-ES`:
			case `ECDH-ES+A128KW`:
			case `ECDH-ES+A192KW`:
			case `ECDH-ES+A256KW`: {
				let e = t?.crv ?? `P-256`;
				switch (e) {
					case void 0:
					case `P-256`:
					case `P-384`:
					case `P-521`: return c(`ec`, { namedCurve: e });
					case `X25519`: return c(`x25519`);
					case `X448`: return c(`x448`);
					default: throw new s.JOSENotSupported(`Invalid or unsupported crv option provided, supported values are P-256, P-384, P-521, X25519, and X448`);
				}
			}
			default: throw new s.JOSENotSupported(`Invalid or unsupported JWK "alg" (Algorithm) Parameter value`);
		}
	}
}));
var Ee = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.generateKeyPair = n;
	let t = Te();
	async function n(e, n) {
		return (0, t.generateKeyPair)(e, n);
	}
}));
var De = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.generateSecret = n;
	let t = Te();
	async function n(e, n) {
		return (0, t.generateSecret)(e, n);
	}
}));
var Oe = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.default = `node:crypto`;
}));
var ke = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.default = Oe().default;
}));
var Ae = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.cryptoRuntime = e.base64url = e.generateSecret = e.generateKeyPair = e.errors = e.decodeJwt = e.decodeProtectedHeader = e.importJWK = e.importX509 = e.importPKCS8 = e.importSPKI = e.exportJWK = e.exportSPKI = e.exportPKCS8 = e.UnsecuredJWT = e.experimental_jwksCache = e.jwksCache = e.createRemoteJWKSet = e.createLocalJWKSet = e.EmbeddedJWK = e.calculateJwkThumbprintUri = e.calculateJwkThumbprint = e.EncryptJWT = e.SignJWT = e.GeneralSign = e.FlattenedSign = e.CompactSign = e.FlattenedEncrypt = e.CompactEncrypt = e.jwtDecrypt = e.jwtVerify = e.generalVerify = e.flattenedVerify = e.compactVerify = e.GeneralEncrypt = e.generalDecrypt = e.flattenedDecrypt = e.compactDecrypt = void 0;
	var t = ie();
	Object.defineProperty(e, "compactDecrypt", {
		enumerable: !0,
		get: function() {
			return t.compactDecrypt;
		}
	});
	var n = I();
	Object.defineProperty(e, "flattenedDecrypt", {
		enumerable: !0,
		get: function() {
			return n.flattenedDecrypt;
		}
	});
	var r = ae();
	Object.defineProperty(e, "generalDecrypt", {
		enumerable: !0,
		get: function() {
			return r.generalDecrypt;
		}
	});
	var i = se();
	Object.defineProperty(e, "GeneralEncrypt", {
		enumerable: !0,
		get: function() {
			return i.GeneralEncrypt;
		}
	});
	var o = K();
	Object.defineProperty(e, "compactVerify", {
		enumerable: !0,
		get: function() {
			return o.compactVerify;
		}
	});
	var s = G();
	Object.defineProperty(e, "flattenedVerify", {
		enumerable: !0,
		get: function() {
			return s.flattenedVerify;
		}
	});
	var c = ue();
	Object.defineProperty(e, "generalVerify", {
		enumerable: !0,
		get: function() {
			return c.generalVerify;
		}
	});
	var l = de();
	Object.defineProperty(e, "jwtVerify", {
		enumerable: !0,
		get: function() {
			return l.jwtVerify;
		}
	});
	var u = fe();
	Object.defineProperty(e, "jwtDecrypt", {
		enumerable: !0,
		get: function() {
			return u.jwtDecrypt;
		}
	});
	var d = X();
	Object.defineProperty(e, "CompactEncrypt", {
		enumerable: !0,
		get: function() {
			return d.CompactEncrypt;
		}
	});
	var f = B();
	Object.defineProperty(e, "FlattenedEncrypt", {
		enumerable: !0,
		get: function() {
			return f.FlattenedEncrypt;
		}
	});
	var p = pe();
	Object.defineProperty(e, "CompactSign", {
		enumerable: !0,
		get: function() {
			return p.CompactSign;
		}
	});
	var m = Z();
	Object.defineProperty(e, "FlattenedSign", {
		enumerable: !0,
		get: function() {
			return m.FlattenedSign;
		}
	});
	var h = me();
	Object.defineProperty(e, "GeneralSign", {
		enumerable: !0,
		get: function() {
			return h.GeneralSign;
		}
	});
	var g = he();
	Object.defineProperty(e, "SignJWT", {
		enumerable: !0,
		get: function() {
			return g.SignJWT;
		}
	});
	var _ = ge();
	Object.defineProperty(e, "EncryptJWT", {
		enumerable: !0,
		get: function() {
			return _.EncryptJWT;
		}
	});
	var v = _e();
	Object.defineProperty(e, "calculateJwkThumbprint", {
		enumerable: !0,
		get: function() {
			return v.calculateJwkThumbprint;
		}
	}), Object.defineProperty(e, "calculateJwkThumbprintUri", {
		enumerable: !0,
		get: function() {
			return v.calculateJwkThumbprintUri;
		}
	});
	var y = ve();
	Object.defineProperty(e, "EmbeddedJWK", {
		enumerable: !0,
		get: function() {
			return y.EmbeddedJWK;
		}
	});
	var b = ye();
	Object.defineProperty(e, "createLocalJWKSet", {
		enumerable: !0,
		get: function() {
			return b.createLocalJWKSet;
		}
	});
	var x = xe();
	Object.defineProperty(e, "createRemoteJWKSet", {
		enumerable: !0,
		get: function() {
			return x.createRemoteJWKSet;
		}
	}), Object.defineProperty(e, "jwksCache", {
		enumerable: !0,
		get: function() {
			return x.jwksCache;
		}
	}), Object.defineProperty(e, "experimental_jwksCache", {
		enumerable: !0,
		get: function() {
			return x.experimental_jwksCache;
		}
	});
	var S = Se();
	Object.defineProperty(e, "UnsecuredJWT", {
		enumerable: !0,
		get: function() {
			return S.UnsecuredJWT;
		}
	});
	var C = R();
	Object.defineProperty(e, "exportPKCS8", {
		enumerable: !0,
		get: function() {
			return C.exportPKCS8;
		}
	}), Object.defineProperty(e, "exportSPKI", {
		enumerable: !0,
		get: function() {
			return C.exportSPKI;
		}
	}), Object.defineProperty(e, "exportJWK", {
		enumerable: !0,
		get: function() {
			return C.exportJWK;
		}
	});
	var w = M();
	Object.defineProperty(e, "importSPKI", {
		enumerable: !0,
		get: function() {
			return w.importSPKI;
		}
	}), Object.defineProperty(e, "importPKCS8", {
		enumerable: !0,
		get: function() {
			return w.importPKCS8;
		}
	}), Object.defineProperty(e, "importX509", {
		enumerable: !0,
		get: function() {
			return w.importX509;
		}
	}), Object.defineProperty(e, "importJWK", {
		enumerable: !0,
		get: function() {
			return w.importJWK;
		}
	});
	var T = Ce();
	Object.defineProperty(e, "decodeProtectedHeader", {
		enumerable: !0,
		get: function() {
			return T.decodeProtectedHeader;
		}
	});
	var E = we();
	Object.defineProperty(e, "decodeJwt", {
		enumerable: !0,
		get: function() {
			return E.decodeJwt;
		}
	}), e.errors = a();
	var D = Ee();
	Object.defineProperty(e, "generateKeyPair", {
		enumerable: !0,
		get: function() {
			return D.generateKeyPair;
		}
	});
	var O = De();
	Object.defineProperty(e, "generateSecret", {
		enumerable: !0,
		get: function() {
			return O.generateSecret;
		}
	}), e.base64url = $();
	var k = ke();
	Object.defineProperty(e, "cryptoRuntime", {
		enumerable: !0,
		get: function() {
			return k.default;
		}
	});
}));
export { Ae };
