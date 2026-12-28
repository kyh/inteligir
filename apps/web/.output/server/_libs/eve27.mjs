import { isObject } from "./eve6.mjs";
import { toErrorMessage } from "./eve26.mjs";
import { isJsonObjectValue, parseJsonObject } from "./eve16.mjs";
import { be } from "./eve10.mjs";
function serializeOutputSchema(e) {
	return e == null ? e : emitJsonSchema(e, `output`);
}
function emitJsonSchema(e, t) {
	let n = getStandardSchemaProperties(e);
	if (n === void 0) return withoutSchemaVersion(parseJsonObject(e));
	let r = readJsonSchemaEmitter(n, t);
	if (r === void 0) throw Error(describeMissingEmitter(n));
	return withoutSchemaVersion(parseJsonObject(r({ target: `draft-07` })));
}
function readJsonSchemaEmitter(e, t) {
	let n = e.jsonSchema;
	if (typeof n != `object` || !n) return;
	let r = n[t];
	return typeof r == `function` ? r : void 0;
}
function getStandardSchemaProperties(e) {
	if (typeof e != `function` && (typeof e != `object` || !e) || !(`~standard` in e)) return;
	let t = e[`~standard`];
	return typeof t == `object` && t ? t : void 0;
}
function describeMissingEmitter(e) {
	let t = typeof e.vendor == `string` ? e.vendor : `unknown`;
	return t === `zod` ? `Zod 3 cannot emit an output JSON Schema. Upgrade to Zod 4 or provide a plain JSON Schema object.` : `Standard Schema vendor "${t}" does not support JSON Schema conversion. Provide a Standard Schema implementation with JSON Schema conversion or a plain JSON Schema object.`;
}
function withoutSchemaVersion(e) {
	let { $schema: t, ...n } = e;
	return n;
}
function e(t, n) {
	let r = typeof t;
	if (r !== typeof n) return !1;
	let i = Array.isArray(t);
	if (i !== Array.isArray(n)) return !1;
	if (i) {
		let r = t.length;
		if (r !== n.length) return !1;
		for (let i = 0; i < r; i++) if (!e(t[i], n[i])) return !1;
		return !0;
	}
	if (r === `object`) {
		if (!t || !n) return t === n;
		let r = Object.keys(t), i = Object.keys(n);
		if (r.length !== i.length) return !1;
		for (let i of r) if (!Object.prototype.hasOwnProperty.call(n, i) || !e(t[i], n[i])) return !1;
		return !0;
	}
	return t === n;
}
function t(e) {
	return encodeURI(n(e)).replace(/#/g, `%23`);
}
function n(e) {
	return e.replace(/~/g, `~0`).replace(/\//g, `~1`);
}
const r = /^[A-Za-z0-9._~!$&'()*+,;=:@/?-]$/;
const i = /^%[0-9A-Fa-f]{2}$/;
const a = /^[A-Za-z0-9._~-]$/;
function o(e) {
	let t = ``;
	for (let n = 0; n < e.length;) {
		let o = e[n], s = e.slice(n, n + 3);
		if (o === `%` && i.test(s)) {
			let e = String.fromCharCode(parseInt(s.slice(1), 16));
			t += a.test(e) ? e : s.toUpperCase(), n += 3;
			continue;
		}
		let c = String.fromCodePoint(e.codePointAt(n));
		t += r.test(c) ? c : encodeURIComponent(c), n += c.length;
	}
	return t;
}
function s(e, t) {
	let n = new URL(e, t.href);
	return n.hash = n.hash ? o(n.hash.slice(1)) : ``, n;
}
const l = {
	prefixItems: !0,
	items: !0,
	allOf: !0,
	anyOf: !0,
	oneOf: !0
};
const u = {
	$defs: !0,
	definitions: !0,
	properties: !0,
	patternProperties: !0,
	dependentSchemas: !0
};
const d = {
	id: !0,
	$id: !0,
	$ref: !0,
	$schema: !0,
	$anchor: !0,
	$vocabulary: !0,
	$comment: !0,
	default: !0,
	enum: !0,
	const: !0,
	required: !0,
	dependentRequired: !0,
	type: !0,
	maximum: !0,
	minimum: !0,
	exclusiveMaximum: !0,
	exclusiveMinimum: !0,
	multipleOf: !0,
	maxLength: !0,
	minLength: !0,
	pattern: !0,
	format: !0,
	maxItems: !0,
	minItems: !0,
	uniqueItems: !0,
	maxProperties: !0,
	minProperties: !0
};
let f = typeof self < `u` && self.location && self.location.origin !== `null` ? new URL(self.location.origin + self.location.pathname + location.search) : new URL(`https://github.com/cfworker`);
function p(e, n = Object.create(null), r = f, i = ``) {
	if (e && typeof e == `object` && !Array.isArray(e)) {
		let t = e.$id || e.id;
		if (t) {
			let a = s(t, r);
			a.hash.length > 1 ? n[a.href] = e : (a.hash = ``, i === `` ? r = a : p(e, n, r));
		}
	} else if (e !== !0 && e !== !1) return n;
	let a = r.href + (i ? `#` + i : ``);
	if (n[a] !== void 0 && n[a] !== e) throw Error(`Duplicate schema URI "${a}".`);
	if (n[a] = e, e === !0 || e === !1) return n;
	if (e.__absolute_uri__ === void 0 && Object.defineProperty(e, "__absolute_uri__", {
		enumerable: !1,
		value: a
	}), e.$ref && e.__absolute_ref__ === void 0) {
		let t = s(e.$ref, r);
		Object.defineProperty(e, "__absolute_ref__", {
			enumerable: !1,
			value: t.href
		});
	}
	if (e.$recursiveRef && e.__absolute_recursive_ref__ === void 0) {
		let t = s(e.$recursiveRef, r);
		Object.defineProperty(e, "__absolute_recursive_ref__", {
			enumerable: !1,
			value: t.href
		});
	}
	if (e.$anchor) {
		let t = s(`#` + e.$anchor, r);
		n[t.href] = e;
	}
	for (let a in e) {
		if (d[a]) continue;
		let o = `${i}/${t(a)}`, s = e[a];
		if (Array.isArray(s)) {
			if (l[a]) {
				let e = s.length;
				for (let t = 0; t < e; t++) p(s[t], n, r, `${o}/${t}`);
			}
		} else if (u[a]) for (let e in s) p(s[e], n, r, `${o}/${t(e)}`);
		else p(s, n, r, o);
	}
	return n;
}
const m = /^(\d\d\d\d)-(\d\d)-(\d\d)$/;
const ee = [
	0,
	31,
	28,
	31,
	30,
	31,
	30,
	31,
	31,
	30,
	31,
	30,
	31
];
const h = /^(\d\d):(\d\d):(\d\d)(\.\d+)?(z|([+-])(\d\d):(\d\d))?$/i;
const g = /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[-0-9a-z]{0,61}[0-9a-z])?)*$/i;
const _ = /^(?:[a-z][a-z0-9+\-.]*:)?(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'"()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?(?:\?(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i;
const v = /^(?:(?:[^\x00-\x20\x7f"<>%\\^`{|}]|%[0-9a-f]{2})|\{[+#./;?&=,!@|]?(?:[a-z0-9_]|%[0-9a-f]{2})+(?:\.(?:[a-z0-9_]|%[0-9a-f]{2})+)*(?::[1-9][0-9]{0,3}|\*)?(?:,(?:[a-z0-9_]|%[0-9a-f]{2})+(?:\.(?:[a-z0-9_]|%[0-9a-f]{2})+)*(?::[1-9][0-9]{0,3}|\*)?)*\})*$/i;
const te = /^(?:(?:https?|ftp):\/\/)(?:\S+(?::\S*)?@)?(?:(?!10(?:\.\d{1,3}){3})(?!127(?:\.\d{1,3}){3})(?!169\.254(?:\.\d{1,3}){2})(?!192\.168(?:\.\d{1,3}){2})(?!172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2})(?:[1-9]\d?|1\d\d|2[01]\d|22[0-3])(?:\.(?:1?\d{1,2}|2[0-4]\d|25[0-5])){2}(?:\.(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-4]))|(?:(?:[a-z\u{00a1}-\u{ffff}0-9]+-?)*[a-z\u{00a1}-\u{ffff}0-9]+)(?:\.(?:[a-z\u{00a1}-\u{ffff}0-9]+-?)*[a-z\u{00a1}-\u{ffff}0-9]+)*(?:\.(?:[a-z\u{00a1}-\u{ffff}]{2,})))(?::\d{2,5})?(?:\/[^\s]*)?$/iu;
const y = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const ne = /^(?:\/(?:[^~/]|~0|~1)*)*$/;
const b = /^#(?:\/(?:[a-z0-9_\-.!$&'()*+,;:=@]|%[0-9a-f]{2}|~0|~1)*)*$/i;
const x = /^(?:0|[1-9][0-9]*)(?:#|(?:\/(?:[^~/]|~0|~1)*)*)$/;
const S = /^("(?:[\x20-\x21\x23-\x5b\x5d-\x7e]|\\[\x20-\x7e])*"|[a-z0-9.!#$%&'*+/=?^_`{|}~-]+)@(.+)$/i;
const C = (e) => {
	let t = e.match(S);
	if (!t) return !1;
	let n = t[1], r = t[2];
	if (!n || !r || n.length > 64 || r.length > 253 || n[0] !== `"` && (n[0] === `.` || n.endsWith(`.`) || n.includes(`..`))) return !1;
	if (r.startsWith(`[`) && r.endsWith(`]`)) {
		let e = r.slice(1, -1);
		return /^ipv6:/i.test(e) ? T.test(e.slice(5)) : w.test(e);
	}
	return g.test(r);
};
const w = /^(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)$/;
const T = /^((([0-9a-f]{1,4}:){7}([0-9a-f]{1,4}|:))|(([0-9a-f]{1,4}:){6}(:[0-9a-f]{1,4}|((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){5}(((:[0-9a-f]{1,4}){1,2})|:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){4}(((:[0-9a-f]{1,4}){1,3})|((:[0-9a-f]{1,4})?:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){3}(((:[0-9a-f]{1,4}){1,4})|((:[0-9a-f]{1,4}){0,2}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){2}(((:[0-9a-f]{1,4}){1,5})|((:[0-9a-f]{1,4}){0,3}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){1}(((:[0-9a-f]{1,4}){1,6})|((:[0-9a-f]{1,4}){0,4}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(:(((:[0-9a-f]{1,4}){1,7})|((:[0-9a-f]{1,4}){0,5}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:)))$/i;
const re = (e) => /^P(?:\d+W|(?:(?:\d+Y(?:\d+M(?:\d+D)?)?|\d+M(?:\d+D)?|\d+D)(?:T(?:\d+H(?:\d+M(?:\d+S)?)?|\d+M(?:\d+S)?|\d+S))?|T(?:\d+H(?:\d+M(?:\d+S)?)?|\d+M(?:\d+S)?|\d+S)))$/.test(e);
function E(e) {
	return e.test.bind(e);
}
const ie = {
	date: O,
	time: k.bind(void 0, !0),
	"date-time": j,
	duration: re,
	uri: N,
	"uri-reference": E(_),
	"uri-template": E(v),
	url: E(te),
	email: C,
	hostname: E(g),
	ipv4: E(w),
	ipv6: E(T),
	regex: F,
	uuid: E(y),
	"json-pointer": E(ne),
	"json-pointer-uri-fragment": E(b),
	"relative-json-pointer": E(x)
};
function D(e) {
	return e % 4 == 0 && (e % 100 != 0 || e % 400 == 0);
}
function O(e) {
	let t = e.match(m);
	if (!t) return !1;
	let n = t[1], r = t[2], i = t[3];
	if (!n || !r || !i) return !1;
	let a = +n, o = +r, s = +i, c = o == 2 && D(a) ? 29 : ee[o];
	return o >= 1 && o <= 12 && s >= 1 && c !== void 0 && s <= c;
}
function k(e, t) {
	let n = t.match(h);
	if (!n) return !1;
	let r = n[1], i = n[2], a = n[3];
	if (!r || !i || !a) return !1;
	let o = +r, s = +i, c = +a, l = n[5], u = n[6], d = +(n[7] ?? 0), f = +(n[8] ?? 0);
	if (o > 23 || s > 59 || c > 60 || d > 23 || f > 59 || e && l === void 0) return !1;
	if (c < 60) return !0;
	let p = u === `+` ? 1 : u === `-` ? -1 : 0;
	return (o * 60 + s - p * (d * 60 + f) + 1440) % 1440 == 1439;
}
const A = /t|\s/i;
function j(e) {
	let [t, n, r] = e.split(A);
	return t !== void 0 && n !== void 0 && r === void 0 && O(t) && k(!0, n);
}
const M = /\/|:/;
const ae = /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)(?:\?(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i;
function N(e) {
	return M.test(e) && ae.test(e);
}
const P = /[^\\]\\Z/;
function F(e) {
	if (P.test(e)) return !1;
	try {
		return new RegExp(e, `u`), !0;
	} catch {
		return !1;
	}
}
var I;
(function(e) {
	e[e.Flag = 1] = `Flag`, e[e.Basic = 2] = `Basic`, e[e.Detailed = 4] = `Detailed`;
})(I ||= {});
function oe(e) {
	let t = 0, n = e.length, r = 0, i;
	for (; r < n;) t++, i = e.charCodeAt(r++), i >= 55296 && i <= 56319 && r < n && (i = e.charCodeAt(r), (i & 64512) == 56320 && r++);
	return t;
}
function L(e, t) {
	return Object.prototype.hasOwnProperty.call(e, t);
}
function R(e) {
	let t = Math.abs(e).toString().split(`e`), n = t[0], r = t[1] ?? `0`, i = n.indexOf(`.`), a = i === -1 ? 0 : n.length - i - 1;
	return [BigInt(n.replace(`.`, ``)), Number(r) - a];
}
function se(e, t) {
	if (!Number.isFinite(e) || !Number.isFinite(t) || t <= 0) return !1;
	let [n, r] = R(e), [i, a] = R(t), o = r - a;
	return o >= 0 ? n * 10n ** BigInt(o) % i == 0n : n % (i * 10n ** BigInt(-o)) == 0n;
}
function z(n, r, i = `2019-09`, a = p(r), o = !0, s = null, c = `#`, l = `#`, u = Object.create(null)) {
	if (r === !0) return {
		valid: !0,
		errors: []
	};
	if (r === !1) return {
		valid: !1,
		errors: [{
			instanceLocation: c,
			keyword: `false`,
			keywordLocation: c,
			error: `False boolean schema.`
		}]
	};
	let d = typeof n, f;
	switch (d) {
		case `boolean`:
		case `number`:
		case `string`:
			f = d;
			break;
		case `object`:
			f = n === null ? `null` : Array.isArray(n) ? `array` : `object`;
			break;
		default: throw Error(`Instances of "${d}" type are not supported.`);
	}
	let { $ref: m, $recursiveRef: ee, $recursiveAnchor: h, type: g, const: _, enum: v, required: te, not: y, anyOf: ne, allOf: b, oneOf: x, if: S, then: C, else: w, format: T, properties: re, patternProperties: E, additionalProperties: D, unevaluatedProperties: O, minProperties: k, maxProperties: A, propertyNames: j, dependentRequired: M, dependentSchemas: ae, dependencies: N, prefixItems: P, items: F, additionalItems: I, unevaluatedItems: R, contains: B, minContains: V, maxContains: H, minItems: U, maxItems: W, uniqueItems: ce, minimum: G, maximum: K, exclusiveMinimum: q, exclusiveMaximum: J, multipleOf: le, minLength: Y, maxLength: X, pattern: ue, __absolute_ref__: Z, __absolute_recursive_ref__: de } = r, Q = [];
	if (h === !0 && s === null && (s = r), ee === `#`) {
		let e = s === null ? a[de] : s, t = `${l}/$recursiveRef`, d = z(n, s === null ? r : s, i, a, o, e, c, t, u);
		d.valid || Q.push({
			instanceLocation: c,
			keyword: `$recursiveRef`,
			keywordLocation: t,
			error: `A subschema had errors.`
		}, ...d.errors);
	}
	if (m !== void 0) {
		let e = a[Z || m];
		if (e === void 0) {
			let e = `Unresolved $ref "${m}".`;
			throw Z && Z !== m && (e += `  Absolute URI "${Z}".`), e += `\nKnown schemas:\n- ${Object.keys(a).join(`
- `)}`, Error(e);
		}
		let t = `${l}/$ref`, r = z(n, e, i, a, o, s, c, t, u);
		if (r.valid || Q.push({
			instanceLocation: c,
			keyword: `$ref`,
			keywordLocation: t,
			error: `A subschema had errors.`
		}, ...r.errors), i === `4` || i === `7`) return {
			valid: Q.length === 0,
			errors: Q
		};
	}
	if (Array.isArray(g)) {
		let e = g.length, t = !1;
		for (let r = 0; r < e; r++) if (f === g[r] || g[r] === `integer` && f === `number` && n % 1 == 0 && n === n) {
			t = !0;
			break;
		}
		t || Q.push({
			instanceLocation: c,
			keyword: `type`,
			keywordLocation: `${l}/type`,
			error: `Instance type "${f}" is invalid. Expected "${g.join(`", "`)}".`
		});
	} else g === `integer` ? (f !== `number` || n % 1 || n !== n) && Q.push({
		instanceLocation: c,
		keyword: `type`,
		keywordLocation: `${l}/type`,
		error: `Instance type "${f}" is invalid. Expected "${g}".`
	}) : g !== void 0 && f !== g && Q.push({
		instanceLocation: c,
		keyword: `type`,
		keywordLocation: `${l}/type`,
		error: `Instance type "${f}" is invalid. Expected "${g}".`
	});
	if (_ !== void 0 && (f === `object` || f === `array` ? e(n, _) || Q.push({
		instanceLocation: c,
		keyword: `const`,
		keywordLocation: `${l}/const`,
		error: `Instance does not match ${JSON.stringify(_)}.`
	}) : n !== _ && Q.push({
		instanceLocation: c,
		keyword: `const`,
		keywordLocation: `${l}/const`,
		error: `Instance does not match ${JSON.stringify(_)}.`
	})), v !== void 0 && (f === `object` || f === `array` ? v.some((t) => e(n, t)) || Q.push({
		instanceLocation: c,
		keyword: `enum`,
		keywordLocation: `${l}/enum`,
		error: `Instance does not match any of ${JSON.stringify(v)}.`
	}) : v.some((e) => n === e) || Q.push({
		instanceLocation: c,
		keyword: `enum`,
		keywordLocation: `${l}/enum`,
		error: `Instance does not match any of ${JSON.stringify(v)}.`
	})), y !== void 0) {
		let e = `${l}/not`;
		z(n, y, i, a, o, s, c, e).valid && Q.push({
			instanceLocation: c,
			keyword: `not`,
			keywordLocation: e,
			error: `Instance matched "not" schema.`
		});
	}
	let $ = [];
	if (ne !== void 0) {
		let e = `${l}/anyOf`, t = Q.length, r = !1;
		for (let [t, l] of ne.entries()) {
			let d = Object.create(u), f = z(n, l, i, a, o, h === !0 ? s : null, c, `${e}/${t}`, d);
			Q.push(...f.errors), r ||= f.valid, f.valid && $.push(d);
		}
		r ? Q.length = t : Q.splice(t, 0, {
			instanceLocation: c,
			keyword: `anyOf`,
			keywordLocation: e,
			error: `Instance does not match any subschemas.`
		});
	}
	if (b !== void 0) {
		let e = `${l}/allOf`, t = Q.length, r = !0;
		for (let [t, l] of b.entries()) {
			let d = Object.create(u), f = z(n, l, i, a, o, h === !0 ? s : null, c, `${e}/${t}`, d);
			Q.push(...f.errors), r &&= f.valid, f.valid && $.push(d);
		}
		r ? Q.length = t : Q.splice(t, 0, {
			instanceLocation: c,
			keyword: `allOf`,
			keywordLocation: e,
			error: `Instance does not match every subschema.`
		});
	}
	if (x !== void 0) {
		let e = `${l}/oneOf`, t = Q.length, r = x.filter((t, r) => {
			let l = Object.create(u), d = z(n, t, i, a, o, h === !0 ? s : null, c, `${e}/${r}`, l);
			return Q.push(...d.errors), d.valid && $.push(l), d.valid;
		}).length;
		r === 1 ? Q.length = t : Q.splice(t, 0, {
			instanceLocation: c,
			keyword: `oneOf`,
			keywordLocation: e,
			error: `Instance does not match exactly one subschema (${r} matches).`
		});
	}
	if ((f === `object` || f === `array`) && Object.assign(u, ...$), S !== void 0) {
		let e = `${l}/if`, t = Object.create(null);
		if (z(n, S, i, a, o, s, c, e, t).valid) {
			if (Object.assign(u, t), C !== void 0) {
				let t = z(n, C, i, a, o, s, c, `${l}/then`, u);
				t.valid || Q.push({
					instanceLocation: c,
					keyword: `if`,
					keywordLocation: e,
					error: `Instance does not match "then" schema.`
				}, ...t.errors);
			}
		} else if (w !== void 0) {
			let t = z(n, w, i, a, o, s, c, `${l}/else`, u);
			t.valid || Q.push({
				instanceLocation: c,
				keyword: `if`,
				keywordLocation: e,
				error: `Instance does not match "else" schema.`
			}, ...t.errors);
		}
	}
	if (f === `object`) {
		if (te !== void 0) for (let e of te) L(n, e) || Q.push({
			instanceLocation: c,
			keyword: `required`,
			keywordLocation: `${l}/required`,
			error: `Instance does not have required property "${e}".`
		});
		let e = Object.keys(n);
		if (k !== void 0 && e.length < k && Q.push({
			instanceLocation: c,
			keyword: `minProperties`,
			keywordLocation: `${l}/minProperties`,
			error: `Instance does not have at least ${k} properties.`
		}), A !== void 0 && e.length > A && Q.push({
			instanceLocation: c,
			keyword: `maxProperties`,
			keywordLocation: `${l}/maxProperties`,
			error: `Instance does not have at least ${A} properties.`
		}), j !== void 0) {
			let e = `${l}/propertyNames`;
			for (let r in n) {
				let n = `${c}/${t(r)}`, l = z(r, j, i, a, o, s, n, e);
				l.valid || Q.push({
					instanceLocation: c,
					keyword: `propertyNames`,
					keywordLocation: e,
					error: `Property name "${r}" does not match schema.`
				}, ...l.errors);
			}
		}
		if (M !== void 0) {
			let e = `${l}/dependantRequired`;
			for (let t in M) if (L(n, t)) {
				let r = M[t];
				for (let i of r) L(n, i) || Q.push({
					instanceLocation: c,
					keyword: `dependentRequired`,
					keywordLocation: e,
					error: `Instance has "${t}" but does not have "${i}".`
				});
			}
		}
		if (ae !== void 0) for (let [e, r] of Object.entries(ae)) {
			let d = `${l}/dependentSchemas`;
			if (L(n, e)) {
				let l = z(n, r, i, a, o, s, c, `${d}/${t(e)}`, u);
				l.valid || Q.push({
					instanceLocation: c,
					keyword: `dependentSchemas`,
					keywordLocation: d,
					error: `Instance has "${e}" but does not match dependant schema.`
				}, ...l.errors);
			}
		}
		if (N !== void 0) {
			let e = `${l}/dependencies`;
			for (let r in N) if (L(n, r)) {
				let l = N[r];
				if (Array.isArray(l)) for (let t of l) L(n, t) || Q.push({
					instanceLocation: c,
					keyword: `dependencies`,
					keywordLocation: e,
					error: `Instance has "${r}" but does not have "${t}".`
				});
				else {
					let u = z(n, l, i, a, o, s, c, `${e}/${t(r)}`);
					u.valid || Q.push({
						instanceLocation: c,
						keyword: `dependencies`,
						keywordLocation: e,
						error: `Instance has "${r}" but does not match dependant schema.`
					}, ...u.errors);
				}
			}
		}
		let r = Object.create(null), d = !1;
		if (re !== void 0) {
			let e = `${l}/properties`;
			for (let [l, f] of Object.entries(re)) {
				if (!L(n, l)) continue;
				let p = `${c}/${t(l)}`, m = z(n[l], f, i, a, o, s, p, `${e}/${t(l)}`);
				if (r[l] = !0, m.valid) u[l] = !0;
				else if (d = o, Q.push({
					instanceLocation: c,
					keyword: `properties`,
					keywordLocation: e,
					error: `Property "${l}" does not match schema.`
				}, ...m.errors), d) break;
			}
		}
		if (!d && E !== void 0) {
			let e = `${l}/patternProperties`;
			for (let [l, f] of Object.entries(E)) {
				let p = new RegExp(l, `u`);
				for (let m in n) {
					if (!p.test(m)) continue;
					let ee = `${c}/${t(m)}`, h = z(n[m], f, i, a, o, s, ee, `${e}/${t(l)}`);
					r[m] = !0, h.valid ? u[m] = !0 : (d = o, Q.push({
						instanceLocation: c,
						keyword: `patternProperties`,
						keywordLocation: e,
						error: `Property "${m}" matches pattern "${l}" but does not match associated schema.`
					}, ...h.errors));
				}
			}
		}
		if (!d && D !== void 0) {
			let e = `${l}/additionalProperties`;
			for (let l in n) {
				if (r[l]) continue;
				let f = `${c}/${t(l)}`, p = z(n[l], D, i, a, o, s, f, e);
				p.valid ? u[l] = !0 : (d = o, Q.push({
					instanceLocation: c,
					keyword: `additionalProperties`,
					keywordLocation: e,
					error: `Property "${l}" does not match additional properties schema.`
				}, ...p.errors));
			}
		} else if (!d && O !== void 0) {
			let e = `${l}/unevaluatedProperties`;
			for (let r in n) if (!u[r]) {
				let l = `${c}/${t(r)}`, d = z(n[r], O, i, a, o, s, l, e);
				d.valid ? u[r] = !0 : Q.push({
					instanceLocation: c,
					keyword: `unevaluatedProperties`,
					keywordLocation: e,
					error: `Property "${r}" does not match unevaluated properties schema.`
				}, ...d.errors);
			}
		}
	} else if (f === `array`) {
		W !== void 0 && n.length > W && Q.push({
			instanceLocation: c,
			keyword: `maxItems`,
			keywordLocation: `${l}/maxItems`,
			error: `Array has too many items (${n.length} > ${W}).`
		}), U !== void 0 && n.length < U && Q.push({
			instanceLocation: c,
			keyword: `minItems`,
			keywordLocation: `${l}/minItems`,
			error: `Array has too few items (${n.length} < ${U}).`
		});
		let t = n.length, r = 0, d = !1;
		if (P !== void 0) {
			let e = `${l}/prefixItems`, f = Math.min(P.length, t);
			for (; r < f; r++) {
				let t = z(n[r], P[r], i, a, o, s, `${c}/${r}`, `${e}/${r}`);
				if (u[r] = !0, !t.valid && (d = o, Q.push({
					instanceLocation: c,
					keyword: `prefixItems`,
					keywordLocation: e,
					error: `Items did not match schema.`
				}, ...t.errors), d)) break;
			}
		}
		if (F !== void 0) {
			let e = `${l}/items`;
			if (Array.isArray(F)) {
				let l = Math.min(F.length, t);
				for (; r < l; r++) {
					let t = z(n[r], F[r], i, a, o, s, `${c}/${r}`, `${e}/${r}`);
					if (u[r] = !0, !t.valid && (d = o, Q.push({
						instanceLocation: c,
						keyword: `items`,
						keywordLocation: e,
						error: `Items did not match schema.`
					}, ...t.errors), d)) break;
				}
			} else for (; r < t; r++) {
				let t = z(n[r], F, i, a, o, s, `${c}/${r}`, e);
				if (u[r] = !0, !t.valid && (d = o, Q.push({
					instanceLocation: c,
					keyword: `items`,
					keywordLocation: e,
					error: `Items did not match schema.`
				}, ...t.errors), d)) break;
			}
			if (!d && I !== void 0) {
				let e = `${l}/additionalItems`;
				for (; r < t; r++) {
					let t = z(n[r], I, i, a, o, s, `${c}/${r}`, e);
					u[r] = !0, t.valid || (d = o, Q.push({
						instanceLocation: c,
						keyword: `additionalItems`,
						keywordLocation: e,
						error: `Items did not match additional items schema.`
					}, ...t.errors));
				}
			}
		}
		if (B !== void 0) {
			if (t === 0 && V === void 0) Q.push({
				instanceLocation: c,
				keyword: `contains`,
				keywordLocation: `${l}/contains`,
				error: `Array is empty. It must contain at least one item matching the schema.`
			});
			else if (V !== void 0 && t < V) Q.push({
				instanceLocation: c,
				keyword: `minContains`,
				keywordLocation: `${l}/minContains`,
				error: `Array has less items (${t}) than minContains (${V}).`
			});
			else {
				let e = `${l}/contains`, r = Q.length, d = 0;
				for (let r = 0; r < t; r++) {
					let t = z(n[r], B, i, a, o, s, `${c}/${r}`, e);
					t.valid ? (u[r] = !0, d++) : Q.push(...t.errors);
				}
				d >= (V || 0) && (Q.length = r), V === void 0 && d === 0 ? Q.splice(r, 0, {
					instanceLocation: c,
					keyword: `contains`,
					keywordLocation: e,
					error: `Array does not contain item matching schema.`
				}) : V !== void 0 && d < V ? Q.push({
					instanceLocation: c,
					keyword: `minContains`,
					keywordLocation: `${l}/minContains`,
					error: `Array must contain at least ${V} items matching schema. Only ${d} items were found.`
				}) : H !== void 0 && d > H && Q.push({
					instanceLocation: c,
					keyword: `maxContains`,
					keywordLocation: `${l}/maxContains`,
					error: `Array may contain at most ${H} items matching schema. ${d} items were found.`
				});
			}
		}
		if (!d && R !== void 0) {
			let e = `${l}/unevaluatedItems`;
			for (; r < t; r++) {
				if (u[r]) continue;
				let t = z(n[r], R, i, a, o, s, `${c}/${r}`, e);
				u[r] = !0, t.valid || Q.push({
					instanceLocation: c,
					keyword: `unevaluatedItems`,
					keywordLocation: e,
					error: `Items did not match unevaluated items schema.`
				}, ...t.errors);
			}
		}
		if (ce) for (let r = 0; r < t; r++) {
			let i = n[r], a = typeof i == `object` && !!i;
			for (let o = 0; o < t; o++) {
				if (r === o) continue;
				let t = n[o];
				(i === t || a && typeof t == `object` && t && e(i, t)) && (Q.push({
					instanceLocation: c,
					keyword: `uniqueItems`,
					keywordLocation: `${l}/uniqueItems`,
					error: `Duplicate items at indexes ${r} and ${o}.`
				}), r = 2 ** 53 - 1, o = 2 ** 53 - 1);
			}
		}
	} else if (f === `number`) i === `4` ? (G !== void 0 && (q === !0 && n <= G || n < G) && Q.push({
		instanceLocation: c,
		keyword: `minimum`,
		keywordLocation: `${l}/minimum`,
		error: `${n} is less than ${q ? `or equal to ` : ``} ${G}.`
	}), K !== void 0 && (J === !0 && n >= K || n > K) && Q.push({
		instanceLocation: c,
		keyword: `maximum`,
		keywordLocation: `${l}/maximum`,
		error: `${n} is greater than ${J ? `or equal to ` : ``} ${K}.`
	})) : (G !== void 0 && n < G && Q.push({
		instanceLocation: c,
		keyword: `minimum`,
		keywordLocation: `${l}/minimum`,
		error: `${n} is less than ${G}.`
	}), K !== void 0 && n > K && Q.push({
		instanceLocation: c,
		keyword: `maximum`,
		keywordLocation: `${l}/maximum`,
		error: `${n} is greater than ${K}.`
	}), q !== void 0 && n <= q && Q.push({
		instanceLocation: c,
		keyword: `exclusiveMinimum`,
		keywordLocation: `${l}/exclusiveMinimum`,
		error: `${n} is less than ${q}.`
	}), J !== void 0 && n >= J && Q.push({
		instanceLocation: c,
		keyword: `exclusiveMaximum`,
		keywordLocation: `${l}/exclusiveMaximum`,
		error: `${n} is greater than or equal to ${J}.`
	})), le !== void 0 && (se(n, le) || Q.push({
		instanceLocation: c,
		keyword: `multipleOf`,
		keywordLocation: `${l}/multipleOf`,
		error: `${n} is not a multiple of ${le}.`
	}));
	else if (f === `string`) {
		let e = Y === void 0 && X === void 0 ? 0 : oe(n);
		Y !== void 0 && e < Y && Q.push({
			instanceLocation: c,
			keyword: `minLength`,
			keywordLocation: `${l}/minLength`,
			error: `String is too short (${e} < ${Y}).`
		}), X !== void 0 && e > X && Q.push({
			instanceLocation: c,
			keyword: `maxLength`,
			keywordLocation: `${l}/maxLength`,
			error: `String is too long (${e} > ${X}).`
		}), ue !== void 0 && !new RegExp(ue, `u`).test(n) && Q.push({
			instanceLocation: c,
			keyword: `pattern`,
			keywordLocation: `${l}/pattern`,
			error: `String does not match pattern.`
		}), T !== void 0 && ie[T] && !ie[T](n) && Q.push({
			instanceLocation: c,
			keyword: `format`,
			keywordLocation: `${l}/format`,
			error: `String does not match format "${T}".`
		});
	}
	return {
		valid: Q.length === 0,
		errors: Q
	};
}
var B = class {
	schema;
	draft;
	shortCircuit;
	lookup;
	constructor(e, t = `2019-09`, n = !0) {
		this.schema = e, this.draft = t, this.shortCircuit = n, this.lookup = p(e);
	}
	validate(e) {
		return z(e, this.schema, this.draft, this.lookup, this.shortCircuit);
	}
	addSchema(e, t) {
		t && (e = {
			...e,
			$id: t
		}), p(e, this.lookup);
	}
};
function toInputSchema(e) {
	return toSchema(e, `input`);
}
function toOutputSchema(e) {
	return toSchema(e, `output`);
}
function serializeInputSchema(e) {
	return serializeSchema(e, `input`);
}
function isToolSchema(e) {
	let t = getStandardSchemaProperties(e);
	if (t === void 0) return !1;
	let n = t.jsonSchema;
	return typeof t.validate == `function` && typeof n == `object` && !!n && typeof n.input == `function` && typeof n.output == `function`;
}
function defineJsonSchema(e, t) {
	let emit = () => structuredClone(e);
	let n = { "~standard": {
		version: 1,
		vendor: `eve`,
		validate: createJsonSchemaValidator(e, t),
		jsonSchema: {
			input: emit,
			output: emit
		}
	} };
	return plainJsonSchemas.add(n), n;
}
const plainJsonSchemas = /* @__PURE__ */ new WeakSet();
function refineJsonSchema(e, t) {
	let n = defineJsonSchema(e);
	let r = { "~standard": {
		...n[`~standard`],
		validate: async (e) => {
			let r = await n[`~standard`].validate(e);
			return r.issues === void 0 ? await t(r.value) : r;
		}
	} };
	return plainJsonSchemas.add(r), r;
}
function prepareJsonSchema(e, t) {
	let n = defineJsonSchema(e);
	let r = { "~standard": {
		...n[`~standard`],
		validate: (e) => n[`~standard`].validate(t(e))
	} };
	return plainJsonSchemas.add(r), r;
}
function withOptionalStringProperty(e, t) {
	let emit = () => addOptionalStringProperty(serializeInputSchema(e), t);
	let n = { "~standard": {
		version: 1,
		vendor: `eve`,
		validate: (n) => validateWithProperty(e, t.name, n),
		jsonSchema: {
			input: emit,
			output: emit
		}
	} };
	return plainJsonSchemas.has(e) && plainJsonSchemas.add(n), n;
}
function addOptionalStringProperty(e, t) {
	let n = isObject(e.properties) ? e.properties : {};
	return {
		...e,
		type: e.type ?? `object`,
		properties: {
			...n,
			[t.name]: {
				description: t.description,
				type: `string`
			}
		}
	};
}
async function validateWithProperty(e, t, n) {
	if (!isObject(n) || !(t in n)) return await e[`~standard`].validate(n);
	let { [t]: r, ...i } = n;
	if (typeof r != `string`) return { issues: [{
		message: `Expected "${t}" to be a string.`,
		path: [t]
	}] };
	let a = await e[`~standard`].validate(i);
	return a.issues !== void 0 || !isObject(a.value) ? a : { value: {
		...a.value,
		[t]: r
	} };
}
const UNSPECIFIED_INPUT_SCHEMA = defineJsonSchema({});
const AI_SDK_SCHEMA = Symbol.for(`vercel.ai.schema`);
let cachedAsSchema;
const LEGACY_ZOD_ERROR = "Zod 3 input schemas require a Node.js runtime with the `ai` package available. Upgrade to Zod 4 or provide a plain JSON Schema object.";
function loadLegacyZodAsSchema() {
	if (cachedAsSchema !== void 0) return cachedAsSchema;
	let e = typeof process > `u` ? void 0 : process.getBuiltinModule?.(`node:module`);
	if (e === void 0) throw Error(LEGACY_ZOD_ERROR);
	let t;
	try {
		t = e.createRequire(import.meta.url)(`ai`);
	} catch {
		try {
			t = e.createRequire(`${process.cwd()}/package.json`)(`ai`);
		} catch (e) {
			throw Error(LEGACY_ZOD_ERROR, { cause: e });
		}
	}
	return cachedAsSchema = t.asSchema, cachedAsSchema;
}
function toModelSchema(e, t) {
	if (typeof getStandardSchemaProperties(e)?.validate != `function`) return e;
	let n = e;
	let r;
	return {
		[AI_SDK_SCHEMA]: !0,
		_type: void 0,
		get jsonSchema() {
			return r ??= toModelJsonSchema(n, t), r;
		},
		validate: async (e) => {
			let t = await n[`~standard`].validate(e);
			return t.issues === void 0 ? {
				success: !0,
				value: t.value
			} : {
				success: !1,
				error: new be({
					value: e,
					cause: t.issues
				})
			};
		}
	};
}
function toModelJsonSchema(e, t) {
	let n = serializeSchema(e, t);
	return plainJsonSchemas.has(e) ? n : closeObjectSchemas(n);
}
function closeObjectSchemas(e) {
	if (!isObject(e)) return e;
	let t = { ...e };
	let { type: n } = t;
	(n === `object` || Array.isArray(n) && n.includes(`object`)) && (t.additionalProperties = isObject(t.additionalProperties) ? closeObjectSchemas(t.additionalProperties) : !1, isObject(t.properties) && (t.properties = mapValues(t.properties, closeObjectSchemas))), Array.isArray(t.items) ? t.items = t.items.map(closeObjectSchemas) : isObject(t.items) && (t.items = closeObjectSchemas(t.items));
	for (let e of [
		`allOf`,
		`anyOf`,
		`oneOf`
	]) {
		let n = t[e];
		Array.isArray(n) && (t[e] = n.map(closeObjectSchemas));
	}
	return isObject(t.definitions) && (t.definitions = mapValues(t.definitions, closeObjectSchemas)), t;
}
function mapValues(e, t) {
	return Object.fromEntries(Object.entries(e).map(([e, n]) => [e, t(n)]));
}
function toSchema(e, t) {
	return e == null || isToolSchema(e) ? e : defineJsonSchema(toJsonObject(e, t));
}
function serializeSchema(e, t) {
	return e == null ? e : toJsonObject(e, t);
}
function toJsonObject(e, t) {
	if (t === `input` && isLegacyZodSchema(e)) {
		let t = loadLegacyZodAsSchema()(e);
		let { $schema: n, ...r } = parseJsonObject(t.jsonSchema);
		return r;
	}
	return emitJsonSchema(e, t);
}
function isLegacyZodSchema(e) {
	let t = getStandardSchemaProperties(e);
	return t !== void 0 && t.vendor === `zod` && readJsonSchemaEmitter(t, `input`) === void 0;
}
function createJsonSchemaValidator(e, t) {
	let n;
	let r = !1;
	let passThrough = (e, t) => (r || (r = !0, console.warn(`[eve] Tool schema cannot validate values locally; passing them through unvalidated: ${t}`)), { value: e });
	return (r) => {
		if (n === void 0) {
			let t = buildValidator(e);
			if (typeof t == `string`) return n = null, passThrough(r, t);
			n = t;
		}
		if (n === null) return { value: r };
		let i;
		try {
			i = n.validate(r);
		} catch (e) {
			return r === void 0 ? { issues: [{ message: `Expected a JSON value.` }] } : passThrough(r, toErrorMessage(e));
		}
		if (!i.valid) return { issues: toIssues(i.errors) };
		let a = applyDefaults(e, e, r);
		let o = t?.(a);
		return o === void 0 ? { value: a } : { issues: [{ message: o }] };
	};
}
function applyDefaults(e, t, n) {
	let r = n;
	for (let n of followRefs(e, t)) {
		let { items: t, properties: i } = n;
		if (isObject(r) && isObject(i)) r = fillProperties(e, i, r);
		else if (Array.isArray(r) && isObject(t)) {
			let n = r;
			let i = n.map((n) => applyDefaults(e, t, n));
			i.some((e, t) => e !== n[t]) && (r = i);
		}
	}
	return r;
}
function fillProperties(e, t, n) {
	let r = n;
	for (let [i, a] of Object.entries(t)) {
		let t = Object.hasOwn(n, i) ? n[i] : void 0;
		let o = t === void 0 ? findDefault(e, a) : applyDefaults(e, a, t);
		o !== t && (r === n && (r = { ...n }), r[i] = o);
	}
	return r;
}
function findDefault(e, t) {
	for (let n of followRefs(e, t)) if (`default` in n) return structuredClone(n.default);
}
function* followRefs(e, t) {
	let n = /* @__PURE__ */ new Set();
	let r = t;
	for (; isObject(r) && !n.has(r);) n.add(r), yield r, r = resolveLocalRef(e, r.$ref);
}
function resolveLocalRef(e, t) {
	if (typeof t != `string` || t !== `#` && !t.startsWith(`#/`)) return;
	let n = e;
	for (let e of decodePointer(t)) {
		if (typeof n != `object` || !n || !Object.hasOwn(n, e)) return;
		n = n[e];
	}
	return n;
}
function buildValidator(e) {
	try {
		let t = structuredClone(e);
		return prepareForValidation(t) ?? new B(t, `2020-12`, !1);
	} catch (e) {
		return toErrorMessage(e);
	}
}
const JSON_TYPES = /* @__PURE__ */ new Set([
	`array`,
	`boolean`,
	`integer`,
	`null`,
	`number`,
	`object`,
	`string`
]);
const EXCLUSIVE_BOUNDS = [[`exclusiveMinimum`, `minimum`], [`exclusiveMaximum`, `maximum`]];
const SUBSCHEMA_KEYWORDS = [
	`additionalItems`,
	`additionalProperties`,
	`contains`,
	`else`,
	`if`,
	`not`,
	`propertyNames`,
	`then`,
	`unevaluatedItems`,
	`unevaluatedProperties`
];
const SUBSCHEMA_LIST_KEYWORDS = [
	`allOf`,
	`anyOf`,
	`oneOf`,
	`prefixItems`
];
const SUBSCHEMA_MAP_KEYWORDS = [
	`$defs`,
	`definitions`,
	`dependencies`,
	`dependentSchemas`,
	`patternProperties`,
	`properties`
];
function rebaseLocalJsonSchemaRefs(e, t) {
	if (typeof e.$id == `string` && e.$id !== `` && !e.$id.startsWith(`#`)) return e;
	let n = { ...e };
	let { $ref: r } = n;
	typeof r == `string` && (r === `#` || r.startsWith(`#/`)) && (n.$ref = t + r.slice(1));
	let rebase = (e) => isJsonObjectValue(e) ? rebaseLocalJsonSchemaRefs(e, t) : e;
	for (let e of [
		`items`,
		...SUBSCHEMA_KEYWORDS,
		...SUBSCHEMA_LIST_KEYWORDS
	]) {
		let t = n[e];
		t !== void 0 && (n[e] = Array.isArray(t) ? t.map(rebase) : rebase(t));
	}
	for (let e of SUBSCHEMA_MAP_KEYWORDS) {
		let t = n[e];
		isJsonObjectValue(t) && (n[e] = Object.fromEntries(Object.entries(t).map(([e, t]) => [e, rebase(t)])));
	}
	return n;
}
function prepareForValidation(e) {
	if (typeof e == `boolean`) return;
	if (typeof e != `object` || !e || Array.isArray(e)) return `a subschema is neither an object nor a boolean`;
	let t = e;
	delete t.format;
	for (let [e, n] of EXCLUSIVE_BOUNDS) typeof t[e] == `boolean` && (t[e] && typeof t[n] == `number` ? (t[e] = t[n], delete t[n]) : delete t[e]);
	let { enum: n, pattern: r, required: i, type: a } = t;
	if (a !== void 0 && !(Array.isArray(a) ? a.every(isJsonType) : isJsonType(a))) return `unsupported type ${JSON.stringify(a)}`;
	if (n !== void 0 && !Array.isArray(n)) return "`enum` is not an array";
	if (i !== void 0 && !(Array.isArray(i) && i.every((e) => typeof e == `string`))) return "`required` is not an array of strings";
	if (r !== void 0 && !isRegExpSource(r)) return `invalid pattern ${JSON.stringify(r)}`;
	for (let e of SUBSCHEMA_KEYWORDS) if (e in t) {
		let n = prepareForValidation(t[e]);
		if (n !== void 0) return n;
	}
	let o = t.items;
	for (let e of Array.isArray(o) ? o : o === void 0 ? [] : [o]) {
		let t = prepareForValidation(e);
		if (t !== void 0) return t;
	}
	for (let e of SUBSCHEMA_LIST_KEYWORDS) {
		let n = t[e];
		if (n !== void 0) {
			if (!Array.isArray(n)) return `\`${e}\` is not an array`;
			for (let e of n) {
				let t = prepareForValidation(e);
				if (t !== void 0) return t;
			}
		}
	}
	for (let e of SUBSCHEMA_MAP_KEYWORDS) {
		let n = t[e];
		if (n !== void 0) {
			if (typeof n != `object` || !n || Array.isArray(n)) return `\`${e}\` is not an object`;
			for (let [t, r] of Object.entries(n)) {
				if (e === `patternProperties` && !isRegExpSource(t)) return `invalid pattern ${JSON.stringify(t)}`;
				if (e === `dependencies` && Array.isArray(r)) continue;
				let n = prepareForValidation(r);
				if (n !== void 0) return n;
			}
		}
	}
}
function isJsonType(e) {
	return typeof e == `string` && JSON_TYPES.has(e);
}
function isRegExpSource(e) {
	if (typeof e != `string`) return !1;
	try {
		return new RegExp(e, `u`), !0;
	} catch {
		return !1;
	}
}
const CLOSED_OBJECT_KEYWORD = /\/(?:additional|unevaluated)Properties$/;
function toIssues(e) {
	let t = [];
	for (let n = 0; n < e.length; n++) {
		let r = e[n];
		let i = e[n + 1];
		if (CLOSED_OBJECT_KEYWORD.test(r.keywordLocation) && i?.keyword === `false`) {
			let e = decodePointer(i.instanceLocation).at(-1);
			t.push({
				keyword: `false`,
				location: i.instanceLocation,
				message: `Unrecognized key: ${JSON.stringify(e)}`,
				object: r.instanceLocation
			}), n++;
		} else t.push({
			keyword: r.keyword,
			location: r.instanceLocation,
			message: r.error
		});
	}
	let n = t.filter((e) => e.object === void 0 || !t.some((t) => t.object === void 0 && (t.location === e.location || t.location.startsWith(`${e.location}/`))));
	return n.filter((e, t) => {
		let r = n[t + 1];
		return r === void 0 ? !0 : r.location.startsWith(`${e.location}/`) ? !1 : e.keyword !== `$ref` || r.location !== e.location;
	}).map(({ location: e, message: t, object: n }) => {
		let r = decodePointer(n ?? e);
		return r.length === 0 ? { message: t } : {
			message: t,
			path: r
		};
	});
}
function decodePointer(e) {
	return e.split(`/`).slice(1).map((e) => {
		let t = e;
		try {
			t = decodeURIComponent(e);
		} catch {}
		return t.replaceAll(`~1`, `/`).replaceAll(`~0`, `~`);
	});
}
export { B, UNSPECIFIED_INPUT_SCHEMA, defineJsonSchema, followRefs, getStandardSchemaProperties, isToolSchema, prepareJsonSchema, rebaseLocalJsonSchemaRefs, refineJsonSchema, serializeInputSchema, serializeOutputSchema, toInputSchema, toModelSchema, toOutputSchema, withOptionalStringProperty };
