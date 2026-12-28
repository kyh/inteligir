import { c, d } from "./eve7.mjs";
import { $t, Bt$1, Ct as Ct$1, Dn$1, Eo, Ft$1, Ha, J$1 as J$2, Ln as Ln$1, M as M$2, Nl, Nt as Nt$1, Od, Qa, Qt as Qt$1, Vt as Vt$1, Xa, Xi, Yi, Zi, _i, ae, ai, bi, da, de as de$1, dt as dt$1, e, fa, gi, gn, ho, ii, io, jl, ka, kd, la, lo, ni, oi, pn as pn$1, ri, s$1 as s, ti, ua, vi, vn as vn$1, w, xi, xn, yi, za } from "./eve58.mjs";
import { A as A$1, M as M$3, O as O$1, P as P$2, R as R$2, de as de$2, p, x, y } from "./eve24.mjs";
import { Fc } from "./eve21.mjs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
function me$1(e = process.env) {
	return e.WORKFLOW_TARGET_WORLD || (e.VERCEL_DEPLOYMENT_ID ? `vercel` : `local`);
}
function he$1(e) {
	return e === `vercel` || e === `@workflow/world-vercel`;
}
var O = c(((e, t) => {
	t.exports = {
		MAX_LENGTH: 256,
		MAX_SAFE_COMPONENT_LENGTH: 16,
		MAX_SAFE_BUILD_LENGTH: 250,
		MAX_SAFE_INTEGER: 2 ** 53 - 1 || 9007199254740991,
		WHITESPACE_CHARACTERS: [
			`	`,
			`
`,
			`\v`,
			`\f`,
			`\r`,
			` `,
			`\xA0`,
			` `,
			` `,
			` `,
			` `,
			` `,
			` `,
			` `,
			` `,
			` `,
			` `,
			` `,
			` `,
			`\u2028`,
			`\u2029`,
			` `,
			` `,
			`　`,
			`﻿`
		],
		RELEASE_TYPES: [
			`major`,
			`premajor`,
			`minor`,
			`preminor`,
			`patch`,
			`prepatch`,
			`prerelease`
		],
		SEMVER_SPEC_VERSION: `2.0.0`,
		FLAG_INCLUDE_PRERELEASE: 1,
		FLAG_LOOSE: 2
	};
}));
var k = c(((e, t) => {
	t.exports = typeof process == `object` && process.env && process.env.NODE_DEBUG && /\bsemver\b/i.test(process.env.NODE_DEBUG) ? (...e) => console.error(`SEMVER`, ...e) : () => {};
}));
var A = c(((e, t) => {
	let { MAX_SAFE_COMPONENT_LENGTH: n, MAX_SAFE_BUILD_LENGTH: r, MAX_LENGTH: i } = O(), a = k();
	e = t.exports = {};
	let o = e.re = [], s = e.safeRe = [], c = e.src = [], l = e.safeSrc = [], u = e.t = {}, d = 0, f = `[a-zA-Z0-9-]`, p = [
		[`\\s`, 1],
		[`\\d`, i],
		[f, r]
	], m = (e) => {
		for (let [t, n] of p) e = e.split(`${t}*`).join(`${t}{0,${n}}`).split(`${t}+`).join(`${t}{1,${n}}`);
		return e;
	}, h = (e, t, n) => {
		let r = m(t), i = d++;
		a(e, i, t), u[e] = i, c[i] = t, l[i] = r, o[i] = new RegExp(t, n ? `g` : void 0), s[i] = new RegExp(r, n ? `g` : void 0);
	};
	h(`NUMERICIDENTIFIER`, `0|[1-9]\\d*`), h(`NUMERICIDENTIFIERLOOSE`, `\\d+`), h(`NONNUMERICIDENTIFIER`, `\\d*[a-zA-Z-]${f}*`), h(`MAINVERSION`, `(${c[u.NUMERICIDENTIFIER]})\\.(${c[u.NUMERICIDENTIFIER]})\\.(${c[u.NUMERICIDENTIFIER]})`), h(`MAINVERSIONLOOSE`, `(${c[u.NUMERICIDENTIFIERLOOSE]})\\.(${c[u.NUMERICIDENTIFIERLOOSE]})\\.(${c[u.NUMERICIDENTIFIERLOOSE]})`), h(`PRERELEASEIDENTIFIER`, `(?:${c[u.NONNUMERICIDENTIFIER]}|${c[u.NUMERICIDENTIFIER]})`), h(`PRERELEASEIDENTIFIERLOOSE`, `(?:${c[u.NONNUMERICIDENTIFIER]}|${c[u.NUMERICIDENTIFIERLOOSE]})`), h(`PRERELEASE`, `(?:-(${c[u.PRERELEASEIDENTIFIER]}(?:\\.${c[u.PRERELEASEIDENTIFIER]})*))`), h(`PRERELEASELOOSE`, `(?:-?(${c[u.PRERELEASEIDENTIFIERLOOSE]}(?:\\.${c[u.PRERELEASEIDENTIFIERLOOSE]})*))`), h(`BUILDIDENTIFIER`, `${f}+`), h(`BUILD`, `(?:\\+(${c[u.BUILDIDENTIFIER]}(?:\\.${c[u.BUILDIDENTIFIER]})*))`), h(`FULLPLAIN`, `v?${c[u.MAINVERSION]}${c[u.PRERELEASE]}?${c[u.BUILD]}?`), h(`FULL`, `^${c[u.FULLPLAIN]}$`), h(`LOOSEPLAIN`, `[v=\\s]*${c[u.MAINVERSIONLOOSE]}${c[u.PRERELEASELOOSE]}?${c[u.BUILD]}?`), h(`LOOSE`, `^${c[u.LOOSEPLAIN]}$`), h(`GTLT`, `((?:<|>)?=?)`), h(`XRANGEIDENTIFIERLOOSE`, `${c[u.NUMERICIDENTIFIERLOOSE]}|x|X|\\*`), h(`XRANGEIDENTIFIER`, `${c[u.NUMERICIDENTIFIER]}|x|X|\\*`), h(`XRANGEPLAIN`, `[v=\\s]*(${c[u.XRANGEIDENTIFIER]})(?:\\.(${c[u.XRANGEIDENTIFIER]})(?:\\.(${c[u.XRANGEIDENTIFIER]})(?:${c[u.PRERELEASE]})?${c[u.BUILD]}?)?)?`), h(`XRANGEPLAINLOOSE`, `[v=\\s]*(${c[u.XRANGEIDENTIFIERLOOSE]})(?:\\.(${c[u.XRANGEIDENTIFIERLOOSE]})(?:\\.(${c[u.XRANGEIDENTIFIERLOOSE]})(?:${c[u.PRERELEASELOOSE]})?${c[u.BUILD]}?)?)?`), h(`XRANGE`, `^${c[u.GTLT]}\\s*${c[u.XRANGEPLAIN]}$`), h(`XRANGELOOSE`, `^${c[u.GTLT]}\\s*${c[u.XRANGEPLAINLOOSE]}$`), h(`COERCEPLAIN`, `(^|[^\\d])(\\d{1,${n}})(?:\\.(\\d{1,${n}}))?(?:\\.(\\d{1,${n}}))?`), h(`COERCE`, `${c[u.COERCEPLAIN]}(?:$|[^\\d])`), h(`COERCEFULL`, c[u.COERCEPLAIN] + `(?:${c[u.PRERELEASE]})?(?:${c[u.BUILD]})?(?:$|[^\\d])`), h(`COERCERTL`, c[u.COERCE], !0), h(`COERCERTLFULL`, c[u.COERCEFULL], !0), h(`LONETILDE`, `(?:~>?)`), h(`TILDETRIM`, `(\\s*)${c[u.LONETILDE]}\\s+`, !0), e.tildeTrimReplace = `$1~`, h(`TILDE`, `^${c[u.LONETILDE]}${c[u.XRANGEPLAIN]}$`), h(`TILDELOOSE`, `^${c[u.LONETILDE]}${c[u.XRANGEPLAINLOOSE]}$`), h(`LONECARET`, `(?:\\^)`), h(`CARETTRIM`, `(\\s*)${c[u.LONECARET]}\\s+`, !0), e.caretTrimReplace = `$1^`, h(`CARET`, `^${c[u.LONECARET]}${c[u.XRANGEPLAIN]}$`), h(`CARETLOOSE`, `^${c[u.LONECARET]}${c[u.XRANGEPLAINLOOSE]}$`), h(`COMPARATORLOOSE`, `^${c[u.GTLT]}\\s*(${c[u.LOOSEPLAIN]})$|^$`), h(`COMPARATOR`, `^${c[u.GTLT]}\\s*(${c[u.FULLPLAIN]})$|^$`), h(`COMPARATORTRIM`, `(\\s*)${c[u.GTLT]}\\s*(${c[u.LOOSEPLAIN]}|${c[u.XRANGEPLAIN]})`, !0), e.comparatorTrimReplace = `$1$2$3`, h(`HYPHENRANGE`, `^\\s*(${c[u.XRANGEPLAIN]})\\s+-\\s+(${c[u.XRANGEPLAIN]})\\s*$`), h(`HYPHENRANGELOOSE`, `^\\s*(${c[u.XRANGEPLAINLOOSE]})\\s+-\\s+(${c[u.XRANGEPLAINLOOSE]})\\s*$`), h(`STAR`, `(<|>)?=?\\s*\\*`), h(`GTE0`, `^\\s*>=\\s*0\\.0\\.0\\s*$`), h(`GTE0PRE`, `^\\s*>=\\s*0\\.0\\.0-0\\s*$`);
}));
var ge$1 = c(((e, t) => {
	let n = Object.freeze({ loose: !0 }), r = Object.freeze({});
	t.exports = (e) => e ? typeof e == `object` ? e : n : r;
}));
var _e$1 = c(((e, t) => {
	let n = /^[0-9]+$/, r = (e, t) => {
		if (typeof e == `number` && typeof t == `number`) return e === t ? 0 : e < t ? -1 : 1;
		let r = n.test(e), i = n.test(t);
		return r && i && (e = +e, t = +t), e === t ? 0 : r && !i ? -1 : i && !r ? 1 : e < t ? -1 : 1;
	};
	t.exports = {
		compareIdentifiers: r,
		rcompareIdentifiers: (e, t) => r(t, e)
	};
}));
var j = c(((e, t) => {
	let n = k(), { MAX_LENGTH: r, MAX_SAFE_INTEGER: i } = O(), { safeRe: a, t: o } = A(), s = ge$1(), { compareIdentifiers: c } = _e$1(), l = (e, t) => {
		let n = t.split(`.`);
		if (n.length > e.length) return !1;
		for (let t = 0; t < n.length; t++) if (c(e[t], n[t]) !== 0) return !1;
		return !0;
	};
	t.exports = class e {
		constructor(t, c) {
			if (c = s(c), t instanceof e) {
				if (t.loose === !!c.loose && t.includePrerelease === !!c.includePrerelease) return t;
				t = t.version;
			} else if (typeof t != `string`) throw TypeError(`Invalid version. Must be a string. Got type "${typeof t}".`);
			if (t.length > r) throw TypeError(`version is longer than ${r} characters`);
			n(`SemVer`, t, c), this.options = c, this.loose = !!c.loose, this.includePrerelease = !!c.includePrerelease;
			let l = t.trim().match(c.loose ? a[o.LOOSE] : a[o.FULL]);
			if (!l) throw TypeError(`Invalid Version: ${t}`);
			if (this.raw = t, this.major = +l[1], this.minor = +l[2], this.patch = +l[3], this.major > i || this.major < 0) throw TypeError(`Invalid major version`);
			if (this.minor > i || this.minor < 0) throw TypeError(`Invalid minor version`);
			if (this.patch > i || this.patch < 0) throw TypeError(`Invalid patch version`);
			this.prerelease = l[4] ? l[4].split(`.`).map((e) => {
				if (/^[0-9]+$/.test(e)) {
					let t = +e;
					if (t >= 0 && t < i) return t;
				}
				return e;
			}) : [], this.build = l[5] ? l[5].split(`.`) : [], this.format();
		}
		format() {
			return this.version = `${this.major}.${this.minor}.${this.patch}`, this.prerelease.length && (this.version += `-${this.prerelease.join(`.`)}`), this.version;
		}
		toString() {
			return this.version;
		}
		compare(t) {
			if (n(`SemVer.compare`, this.version, this.options, t), !(t instanceof e)) {
				if (typeof t == `string` && t === this.version) return 0;
				t = new e(t, this.options);
			}
			return t.version === this.version ? 0 : this.compareMain(t) || this.comparePre(t);
		}
		compareMain(t) {
			return t instanceof e || (t = new e(t, this.options)), this.major < t.major ? -1 : this.major > t.major ? 1 : this.minor < t.minor ? -1 : this.minor > t.minor ? 1 : this.patch < t.patch ? -1 : +(this.patch > t.patch);
		}
		comparePre(t) {
			if (t instanceof e || (t = new e(t, this.options)), this.prerelease.length && !t.prerelease.length) return -1;
			if (!this.prerelease.length && t.prerelease.length) return 1;
			if (!this.prerelease.length && !t.prerelease.length) return 0;
			let r = 0;
			do {
				let e = this.prerelease[r], i = t.prerelease[r];
				if (n(`prerelease compare`, r, e, i), e === void 0 && i === void 0) return 0;
				if (i === void 0) return 1;
				if (e === void 0) return -1;
				if (e !== i) return c(e, i);
			} while (++r);
		}
		compareBuild(t) {
			t instanceof e || (t = new e(t, this.options));
			let r = 0;
			do {
				let e = this.build[r], i = t.build[r];
				if (n(`build compare`, r, e, i), e === void 0 && i === void 0) return 0;
				if (i === void 0) return 1;
				if (e === void 0) return -1;
				if (e !== i) return c(e, i);
			} while (++r);
		}
		inc(e, t, n) {
			if (e.startsWith(`pre`)) {
				if (!t && n === !1) throw Error(`invalid increment argument: identifier is empty`);
				if (t) {
					let e = `-${t}`.match(this.options.loose ? a[o.PRERELEASELOOSE] : a[o.PRERELEASE]);
					if (!e || e[1] !== t) throw Error(`invalid identifier: ${t}`);
				}
			}
			switch (e) {
				case `premajor`:
					this.prerelease.length = 0, this.patch = 0, this.minor = 0, this.major++, this.inc(`pre`, t, n);
					break;
				case `preminor`:
					this.prerelease.length = 0, this.patch = 0, this.minor++, this.inc(`pre`, t, n);
					break;
				case `prepatch`:
					this.prerelease.length = 0, this.inc(`patch`, t, n), this.inc(`pre`, t, n);
					break;
				case `prerelease`:
					this.prerelease.length === 0 && this.inc(`patch`, t, n), this.inc(`pre`, t, n);
					break;
				case `release`:
					if (this.prerelease.length === 0) throw Error(`version ${this.raw} is not a prerelease`);
					this.prerelease.length = 0;
					break;
				case `major`:
					(this.minor !== 0 || this.patch !== 0 || this.prerelease.length === 0) && this.major++, this.minor = 0, this.patch = 0, this.prerelease = [];
					break;
				case `minor`:
					(this.patch !== 0 || this.prerelease.length === 0) && this.minor++, this.patch = 0, this.prerelease = [];
					break;
				case `patch`:
					this.prerelease.length === 0 && this.patch++, this.prerelease = [];
					break;
				case `pre`: {
					let e = +!!Number(n);
					if (this.prerelease.length === 0) this.prerelease = [e];
					else {
						let r = this.prerelease.length;
						for (; --r >= 0;) typeof this.prerelease[r] == `number` && (this.prerelease[r]++, r = -2);
						if (r === -1) {
							if (t === this.prerelease.join(`.`) && n === !1) throw Error(`invalid increment argument: identifier already exists`);
							this.prerelease.push(e);
						}
					}
					if (t) {
						let r = [t, e];
						if (n === !1 && (r = [t]), l(this.prerelease, t)) {
							let e = this.prerelease[t.split(`.`).length];
							isNaN(e) && (this.prerelease = r);
						} else this.prerelease = r;
					}
					break;
				}
				default: throw Error(`invalid increment argument: ${e}`);
			}
			return this.raw = this.format(), this.build.length && (this.raw += `+${this.build.join(`.`)}`), this;
		}
	};
}));
var M$1 = c(((e, t) => {
	let n = j();
	t.exports = (e, t, r = !1) => {
		if (e instanceof n) return e;
		try {
			return new n(e, t);
		} catch (e) {
			if (!r) return null;
			throw e;
		}
	};
}));
var ve$1 = c(((e, t) => {
	let n = M$1();
	t.exports = (e, t) => {
		let r = n(e, t);
		return r ? r.version : null;
	};
}));
var ye$1 = c(((e, t) => {
	let n = M$1();
	t.exports = (e, t) => {
		let r = n(e.trim().replace(/^[=v]+/, ``), t);
		return r ? r.version : null;
	};
}));
var be$1 = c(((e, t) => {
	let n = j();
	t.exports = (e, t, r, i, a) => {
		typeof r == `string` && (a = i, i = r, r = void 0);
		try {
			return new n(e instanceof n ? e.version : e, r).inc(t, i, a).version;
		} catch {
			return null;
		}
	};
}));
var xe = c(((e, t) => {
	let n = M$1();
	t.exports = (e, t) => {
		let r = n(e, null, !0), i = n(t, null, !0), a = r.compare(i);
		if (a === 0) return null;
		let o = a > 0, s = o ? r : i, c = o ? i : r, l = !!s.prerelease.length;
		if (c.prerelease.length && !l) {
			if (!c.patch && !c.minor) return `major`;
			if (c.compareMain(s) === 0) return c.minor && !c.patch ? `minor` : `patch`;
		}
		let u = l ? `pre` : ``;
		return r.major === i.major ? r.minor === i.minor ? r.patch === i.patch ? `prerelease` : u + `patch` : u + `minor` : u + `major`;
	};
}));
var Se = c(((e, t) => {
	let n = j();
	t.exports = (e, t) => new n(e, t).major;
}));
var Ce = c(((e, t) => {
	let n = j();
	t.exports = (e, t) => new n(e, t).minor;
}));
var we = c(((e, t) => {
	let n = j();
	t.exports = (e, t) => new n(e, t).patch;
}));
var Te = c(((e, t) => {
	let n = M$1();
	t.exports = (e, t) => {
		let r = n(e, t);
		return r && r.prerelease.length ? r.prerelease : null;
	};
}));
var N$1 = c(((e, t) => {
	let n = j();
	t.exports = (e, t, r) => new n(e, r).compare(new n(t, r));
}));
var Ee = c(((e, t) => {
	let n = N$1();
	t.exports = (e, t, r) => n(t, e, r);
}));
var De = c(((e, t) => {
	let n = N$1();
	t.exports = (e, t) => n(e, t, !0);
}));
var Oe = c(((e, t) => {
	let n = j();
	t.exports = (e, t, r) => {
		let i = new n(e, r), a = new n(t, r);
		return i.compare(a) || i.compareBuild(a);
	};
}));
var ke = c(((e, t) => {
	let n = Oe();
	t.exports = (e, t) => e.sort((e, r) => n(e, r, t));
}));
var Ae = c(((e, t) => {
	let n = Oe();
	t.exports = (e, t) => e.sort((e, r) => n(r, e, t));
}));
var P$1 = c(((e, t) => {
	let n = N$1();
	t.exports = (e, t, r) => n(e, t, r) > 0;
}));
var F$1 = c(((e, t) => {
	let n = N$1();
	t.exports = (e, t, r) => n(e, t, r) < 0;
}));
var je = c(((e, t) => {
	let n = N$1();
	t.exports = (e, t, r) => n(e, t, r) === 0;
}));
var Me = c(((e, t) => {
	let n = N$1();
	t.exports = (e, t, r) => n(e, t, r) !== 0;
}));
var I$1 = c(((e, t) => {
	let n = N$1();
	t.exports = (e, t, r) => n(e, t, r) >= 0;
}));
var Ne = c(((e, t) => {
	let n = N$1();
	t.exports = (e, t, r) => n(e, t, r) <= 0;
}));
var Pe = c(((e, t) => {
	let n = je(), r = Me(), i = P$1(), a = I$1(), o = F$1(), s = Ne();
	t.exports = (e, t, c, l) => {
		switch (t) {
			case `===`: return typeof e == `object` && (e = e.version), typeof c == `object` && (c = c.version), e === c;
			case `!==`: return typeof e == `object` && (e = e.version), typeof c == `object` && (c = c.version), e !== c;
			case ``:
			case `=`:
			case `==`: return n(e, c, l);
			case `!=`: return r(e, c, l);
			case `>`: return i(e, c, l);
			case `>=`: return a(e, c, l);
			case `<`: return o(e, c, l);
			case `<=`: return s(e, c, l);
			default: throw TypeError(`Invalid operator: ${t}`);
		}
	};
}));
var Fe = c(((e, t) => {
	let n = j(), r = M$1(), { safeRe: i, t: a } = A();
	t.exports = (e, t) => {
		if (e instanceof n) return e;
		if (typeof e == `number` && (e = String(e)), typeof e != `string`) return null;
		t ||= {};
		let o = null;
		if (!t.rtl) o = e.match(t.includePrerelease ? i[a.COERCEFULL] : i[a.COERCE]);
		else {
			let n = t.includePrerelease ? i[a.COERCERTLFULL] : i[a.COERCERTL], r;
			for (; (r = n.exec(e)) && (!o || o.index + o[0].length !== e.length);) o && r.index + r[0].length === o.index + o[0].length || (o = r), n.lastIndex = r.index + r[1].length + r[2].length;
			n.lastIndex = -1;
		}
		if (o === null) return null;
		let s = o[2], c = o[3] || `0`, l = o[4] || `0`, u = t.includePrerelease && o[5] ? `-${o[5]}` : ``, d = t.includePrerelease && o[6] ? `+${o[6]}` : ``;
		return r(`${s}.${c}.${l}${u}${d}`, t);
	};
}));
var Ie = c(((e, t) => {
	let n = M$1(), r = O(), i = j(), a = (e, t, n) => {
		if (!r.RELEASE_TYPES.includes(t)) return null;
		let i = o(e, n);
		return i && s(i, t);
	}, o = (e, t) => {
		let r = e instanceof i ? e.version : e;
		return n(r, t);
	}, s = (e, t) => {
		if (c(t)) return e.version;
		switch (e.prerelease = [], t) {
			case `major`:
				e.minor = 0, e.patch = 0;
				break;
			case `minor`: e.patch = 0;
		}
		return e.format();
	}, c = (e) => e.startsWith(`pre`);
	t.exports = a;
}));
var Le = c(((e, t) => {
	t.exports = class {
		constructor() {
			this.max = 1e3, this.map = /* @__PURE__ */ new Map();
		}
		get(e) {
			let t = this.map.get(e);
			if (t !== void 0) return this.map.delete(e), this.map.set(e, t), t;
		}
		delete(e) {
			return this.map.delete(e);
		}
		set(e, t) {
			if (!this.delete(e) && t !== void 0) {
				if (this.map.size >= this.max) {
					let e = this.map.keys().next().value;
					this.delete(e);
				}
				this.map.set(e, t);
			}
			return this;
		}
	};
}));
var Re = c(((e, t) => {
	let { MAX_LENGTH: n, MAX_SAFE_BUILD_LENGTH: r, WHITESPACE_CHARACTERS: i } = O(), a = /* @__PURE__ */ new Uint8Array(65536);
	for (let e of i) a[e.charCodeAt(0)] = 1;
	let o = (e) => e !== void 0 && a[e.charCodeAt(0)] === 1, s = (e) => e === `v` || e === `=` || o(e), c = (e) => e !== void 0 && e >= `0` && e <= `9`, l = (e) => e !== void 0 && (e >= `a` && e <= `z` || e >= `A` && e <= `Z`), u = (e) => c(e) || l(e) || e === `-`, d = (e) => c(e) || e === `x` || e === `X` || e === `*`, f = (e, t, n, r) => {
		if (!c(e[t])) return t;
		if (t >= r.start && t < r.end) return Math.min(t + n, r.end);
		if (t >= r.previousStart && t < r.previousEnd) return Math.min(t + n, r.previousEnd);
		let i = t + 1;
		for (; c(e[i]);) i++;
		return r.previousStart = r.start, r.previousEnd = r.end, r.start = t, r.end = i, Math.min(t + n, i);
	}, p = (e, t, r, i) => !r && e[t] === `0` ? t + 1 : f(e, t, r ? n : n + 1, i), m = (e, t, i, a) => {
		let o = f(e, t, n, a);
		if (l(e[o]) || e[o] === `-`) {
			let t = o + 1, n = t + r;
			for (; t < n && u(e[t]);) t++;
			return t;
		}
		return p(e, t, i, a);
	}, h = (e, t, n, r) => {
		let i = e[t] === `-`;
		if (!n && !i) return t;
		let a = t + +!!i, o = m(e, a, n, r);
		if (o === a) {
			if (!n || !i) return t;
			o = m(e, t, n, r);
		}
		for (; e[o] === `.`;) {
			let t = m(e, o + 1, n, r);
			if (t === o + 1) break;
			o = t;
		}
		return o;
	}, g = (e, t) => {
		let n = t;
		for (; n - t < r && u(e[n]);) n++;
		return n;
	}, _ = (e, t) => {
		if (e[t] !== `+`) return t;
		let n = g(e, t + 1);
		if (n === t + 1) return t;
		for (; e[n] === `.`;) {
			let t = g(e, n + 1);
			if (t === n + 1) break;
			n = t;
		}
		return n;
	}, v = (e, t, n) => {
		let r = t;
		for (let i = 0; i < 3; i++) {
			let a = p(e, r, !0, n);
			if (a === r) return t;
			if (r = a, i < 2) {
				if (e[r] !== `.`) return t;
				r++;
			}
		}
		let i = h(e, r, !0, n);
		return _(e, i);
	}, y = (e, t, n) => c(e[t]) ? p(e, t, !1, n) : d(e[t]) ? t + 1 : t, b = (e, t, n) => {
		let r = y(e, t, n);
		for (let t = 0; t < 2; t++) {
			if (e[r] !== `.`) return r;
			let t = y(e, r + 1, n);
			if (t === r + 1) return r;
			r = t;
		}
		let i = h(e, r, !1, n);
		return _(e, i);
	}, x = (e, t, n) => {
		let r = v(e, t, n);
		return r === t ? b(e, t, n) : r;
	}, S = (e, t) => {
		let n = t;
		return o(e[n]) && n++, (e[n] === `<` || e[n] === `>`) && n++, e[n] === `=` && n++, o(e[n]) ? n : -1;
	};
	t.exports = (e) => {
		let t = ``, n = 0, r = 0, i = {
			start: -1,
			end: -1,
			previousStart: -1,
			previousEnd: -1
		};
		for (; r < e.length;) {
			let a = r;
			if (e[r] === `<` || e[r] === `>`) r++;
			else if (!s(e[r]) && !d(e[r])) {
				r++;
				continue;
			}
			for (; r < e.length && s(e[r]);) r++;
			if (!d(e[r])) continue;
			let o = S(e, a);
			o !== -1 && (t += e.slice(n, o), n = o + 1), r = x(e, r, i);
		}
		return t + e.slice(n);
	};
}));
var L$1 = c(((e, t) => {
	let n = /\s+/g;
	t.exports = class e {
		constructor(t, r) {
			if (r = i(r), t instanceof e) return t.loose === !!r.loose && t.includePrerelease === !!r.includePrerelease ? t : new e(t.raw, r);
			if (t instanceof a) return this.raw = t.value, this.set = [[t]], this.formatted = void 0, this;
			if (this.options = r, this.loose = !!r.loose, this.includePrerelease = !!r.includePrerelease, this.raw = t.trim().replace(n, ` `), this.set = this.raw.split(`||`).map((e) => this.parseRange(e.trim())).filter((e) => e.length), !this.set.length) throw TypeError(`Invalid SemVer Range: ${this.raw}`);
			if (this.set.length > 1) {
				let e = this.set[0];
				if (this.set = this.set.filter((e) => !_(e[0])), this.set.length === 0) this.set = [e];
				else if (this.set.length > 1) {
					for (let e of this.set) if (e.length === 1 && v(e[0])) {
						this.set = [e];
						break;
					}
				}
			}
			this.formatted = void 0;
		}
		get range() {
			if (this.formatted === void 0) {
				this.formatted = ``;
				for (let e = 0; e < this.set.length; e++) {
					e > 0 && (this.formatted += `||`);
					let t = this.set[e];
					for (let e = 0; e < t.length; e++) e > 0 && (this.formatted += ` `), this.formatted += t[e].toString().trim();
				}
			}
			return this.formatted;
		}
		format() {
			return this.range;
		}
		toString() {
			return this.range;
		}
		parseRange(e) {
			e = e.replace(g, ``);
			let t = ((this.options.includePrerelease && m) | (this.options.loose && h)) + `:` + e, n = r.get(t);
			if (n) return n;
			let i = this.options.loose, s = i ? l[d.HYPHENRANGELOOSE] : l[d.HYPHENRANGE];
			e = e.replace(s, ie(this.options.includePrerelease)), o(`hyphen replace`, e), e = c(e), o(`comparator trim`, e), e = e.replace(l[d.TILDETRIM], f), o(`tilde trim`, e), e = e.replace(l[d.CARETTRIM], p), o(`caret trim`, e);
			let u = e.split(` `).map((e) => b(e, this.options)).join(` `).split(/\s+/).map((e) => re(e, this.options));
			i && (u = u.filter((e) => (o(`loose invalid filter`, e, this.options), !!e.match(l[d.COMPARATORLOOSE])))), o(`range list`, u);
			let v = /* @__PURE__ */ new Map(), y = u.map((e) => new a(e, this.options));
			for (let e of y) {
				if (_(e)) return [e];
				v.set(e.value, e);
			}
			v.size > 1 && v.has(``) && v.delete(``);
			let x = [...v.values()];
			return r.set(t, x), x;
		}
		intersects(t, n) {
			if (!(t instanceof e)) throw TypeError(`a Range is required`);
			return this.set.some((e) => y(e, n) && t.set.some((t) => y(t, n) && e.every((e) => t.every((t) => e.intersects(t, n)))));
		}
		test(e) {
			if (!e) return !1;
			if (typeof e == `string`) try {
				e = new s(e, this.options);
			} catch {
				return !1;
			}
			for (let t = 0; t < this.set.length; t++) if (ae(this.set[t], e, this.options)) return !0;
			return !1;
		}
	};
	let r = new (Le())(), i = ge$1(), a = R$1(), o = k(), s = j(), c = Re(), { safeRe: l, src: u, t: d, tildeTrimReplace: f, caretTrimReplace: p } = A(), { FLAG_INCLUDE_PRERELEASE: m, FLAG_LOOSE: h } = O(), g = new RegExp(u[d.BUILD], `g`), _ = (e) => e.value === `<0.0.0-0`, v = (e) => e.value === ``, y = (e, t) => {
		let n = !0, r = e.slice(), i = r.pop();
		for (; n && r.length;) n = r.every((e) => i.intersects(e, t)), i = r.pop();
		return n;
	}, b = (e, t) => (e = e.replace(l[d.BUILD], ``), o(`comp`, e, t), e = w(e, t), o(`caret`, e), e = C(e, t), o(`tildes`, e), e = T(e, t), o(`xrange`, e), e = ne(e, t), o(`stars`, e), e), x = (e) => !e || e.toLowerCase() === `x` || e === `*`, S = (e, t, n) => x(e) && !x(t) || x(t) && n && !x(n), C = (e, t) => e.trim().split(/\s+/).map((e) => ee(e, t)).join(` `), ee = (e, t) => {
		let n = t.loose ? l[d.TILDELOOSE] : l[d.TILDE], r = t.includePrerelease ? `-0` : ``;
		return e.replace(n, (t, n, i, a, s) => {
			o(`tilde`, e, t, n, i, a, s);
			let c;
			return x(n) ? c = `` : x(i) ? c = `>=${n}.0.0${r} <${+n + 1}.0.0-0` : x(a) ? c = `>=${n}.${i}.0${r} <${n}.${+i + 1}.0-0` : s ? (o(`replaceTilde pr`, s), c = `>=${n}.${i}.${a}-${s} <${n}.${+i + 1}.0-0`) : c = `>=${n}.${i}.${a} <${n}.${+i + 1}.0-0`, o(`tilde return`, c), c;
		});
	}, w = (e, t) => e.trim().split(/\s+/).map((e) => te(e, t)).join(` `), te = (e, t) => {
		o(`caret`, e, t);
		let n = t.loose ? l[d.CARETLOOSE] : l[d.CARET], r = t.includePrerelease ? `-0` : ``;
		return e.replace(n, (t, n, i, a, s) => {
			o(`caret`, e, t, n, i, a, s);
			let c;
			return x(n) ? c = `` : x(i) ? c = `>=${n}.0.0${r} <${+n + 1}.0.0-0` : x(a) ? c = n === `0` ? `>=${n}.${i}.0${r} <${n}.${+i + 1}.0-0` : `>=${n}.${i}.0${r} <${+n + 1}.0.0-0` : s ? (o(`replaceCaret pr`, s), c = n === `0` ? i === `0` ? `>=${n}.${i}.${a}-${s} <${n}.${i}.${+a + 1}-0` : `>=${n}.${i}.${a}-${s} <${n}.${+i + 1}.0-0` : `>=${n}.${i}.${a}-${s} <${+n + 1}.0.0-0`) : (o(`no pr`), c = n === `0` ? i === `0` ? `>=${n}.${i}.${a} <${n}.${i}.${+a + 1}-0` : `>=${n}.${i}.${a} <${n}.${+i + 1}.0-0` : `>=${n}.${i}.${a} <${+n + 1}.0.0-0`), o(`caret return`, c), c;
		});
	}, T = (e, t) => (o(`replaceXRanges`, e, t), e.split(/\s+/).map((e) => E(e, t)).join(` `)), E = (e, t) => {
		e = e.trim();
		let n = t.loose ? l[d.XRANGELOOSE] : l[d.XRANGE];
		return e.replace(n, (n, r, i, a, s, c) => {
			if (o(`xRange`, e, n, r, i, a, s, c), S(i, a, s)) return e;
			let l = x(i), u = l || x(a), d = u || x(s), f = d;
			return r === `=` && f && (r = ``), c = t.includePrerelease ? `-0` : ``, l ? n = r === `>` || r === `<` ? `<0.0.0-0` : `*` : r && f ? (u && (a = 0), s = 0, r === `>` ? (r = `>=`, u ? (i = +i + 1, a = 0, s = 0) : (a = +a + 1, s = 0)) : r === `<=` && (r = `<`, u ? i = +i + 1 : a = +a + 1), r === `<` && (c = `-0`), n = `${r + i}.${a}.${s}${c}`) : u ? n = `>=${i}.0.0${c} <${+i + 1}.0.0-0` : d && (n = `>=${i}.${a}.0${c} <${i}.${+a + 1}.0-0`), o(`xRange return`, n), n;
		});
	}, ne = (e, t) => (o(`replaceStars`, e, t), e.trim().replace(l[d.STAR], ``)), re = (e, t) => (o(`replaceGTE0`, e, t), e.trim().replace(l[t.includePrerelease ? d.GTE0PRE : d.GTE0], ``)), ie = (e) => (t, n, r, i, a, o, s, c, l, u, d, f) => (n = x(r) ? `` : x(i) ? `>=${r}.0.0${e ? `-0` : ``}` : x(a) ? `>=${r}.${i}.0${e ? `-0` : ``}` : o ? `>=${n}` : `>=${n}${e ? `-0` : ``}`, c = x(l) ? `` : x(u) ? `<${+l + 1}.0.0-0` : x(d) ? `<${l}.${+u + 1}.0-0` : f ? `<=${l}.${u}.${d}-${f}` : e ? `<${l}.${u}.${+d + 1}-0` : `<=${c}`, `${n} ${c}`.trim()), ae = (e, t, n) => {
		for (let n = 0; n < e.length; n++) if (!e[n].test(t)) return !1;
		if (t.prerelease.length && !n.includePrerelease) {
			for (let n = 0; n < e.length; n++) if (o(e[n].semver), e[n].semver !== a.ANY && e[n].semver.prerelease.length > 0) {
				let r = e[n].semver;
				if (r.major === t.major && r.minor === t.minor && r.patch === t.patch) return !0;
			}
			return !1;
		}
		return !0;
	};
}));
var R$1 = c(((e, t) => {
	let n = Symbol(`SemVer ANY`);
	t.exports = class e {
		static get ANY() {
			return n;
		}
		constructor(t, i) {
			if (i = r(i), t instanceof e) {
				if (t.loose === !!i.loose) return t;
				t = t.value;
			}
			t = t.trim().split(/\s+/).join(` `), s(`comparator`, t, i), this.options = i, this.loose = !!i.loose, this.parse(t), this.value = this.semver === n ? `` : this.operator + this.semver.version, s(`comp`, this);
		}
		parse(e) {
			let t = this.options.loose ? i[a.COMPARATORLOOSE] : i[a.COMPARATOR], r = e.match(t);
			if (!r) throw TypeError(`Invalid comparator: ${e}`);
			this.operator = r[1] === void 0 ? `` : r[1], this.operator === `=` && (this.operator = ``), this.semver = r[2] ? new c(r[2], this.options.loose) : n;
		}
		toString() {
			return this.value;
		}
		test(e) {
			if (s(`Comparator.test`, e, this.options.loose), this.semver === n || e === n) return !0;
			if (typeof e == `string`) try {
				e = new c(e, this.options);
			} catch {
				return !1;
			}
			return o(e, this.operator, this.semver, this.options);
		}
		intersects(t, n) {
			if (!(t instanceof e)) throw TypeError(`a Comparator is required`);
			return this.operator === `` ? this.value === `` || new l(t.value, n).test(this.value) : t.operator === `` ? t.value === `` || new l(this.value, n).test(t.semver) : (n = r(n), n.includePrerelease && (this.value === `<0.0.0-0` || t.value === `<0.0.0-0`) || !n.includePrerelease && (this.value.startsWith(`<0.0.0`) || t.value.startsWith(`<0.0.0`)) ? !1 : !!(this.operator.startsWith(`>`) && t.operator.startsWith(`>`) || this.operator.startsWith(`<`) && t.operator.startsWith(`<`) || this.semver.version === t.semver.version && this.operator.includes(`=`) && t.operator.includes(`=`) || o(this.semver, `<`, t.semver, n) && this.operator.startsWith(`>`) && t.operator.startsWith(`<`) || o(this.semver, `>`, t.semver, n) && this.operator.startsWith(`<`) && t.operator.startsWith(`>`)));
		}
	};
	let r = ge$1(), { safeRe: i, t: a } = A(), o = Pe(), s = k(), c = j(), l = L$1();
}));
var z$1 = c(((e, t) => {
	let n = L$1();
	t.exports = (e, t, r) => {
		try {
			t = new n(t, r);
		} catch {
			return !1;
		}
		return t.test(e);
	};
}));
var ze = c(((e, t) => {
	let n = L$1();
	t.exports = (e, t) => new n(e, t).set.map((e) => e.map((e) => e.value).join(` `).trim().split(` `));
}));
var Be = c(((e, t) => {
	let n = j(), r = L$1();
	t.exports = (e, t, i) => {
		let a = null, o = null, s = null;
		try {
			s = new r(t, i);
		} catch {
			return null;
		}
		return e.forEach((e) => {
			s.test(e) && (a && o.compare(e) !== -1 || (a = e, o = new n(a, i)));
		}), a;
	};
}));
var Ve = c(((e, t) => {
	let n = j(), r = L$1();
	t.exports = (e, t, i) => {
		let a = null, o = null, s = null;
		try {
			s = new r(t, i);
		} catch {
			return null;
		}
		return e.forEach((e) => {
			s.test(e) && (a && o.compare(e) !== 1 || (a = e, o = new n(a, i)));
		}), a;
	};
}));
var He = c(((e, t) => {
	let n = j(), r = L$1(), i = P$1();
	t.exports = (e, t) => {
		e = new r(e, t);
		let a = new n(`0.0.0`);
		if (e.test(a) || (a = new n(`0.0.0-0`), e.test(a))) return a;
		a = null;
		for (let t = 0; t < e.set.length; ++t) {
			let r = e.set[t], o = null;
			r.forEach((e) => {
				let t = new n(e.semver.version);
				switch (e.operator) {
					case `>`: t.prerelease.length === 0 ? t.patch++ : t.prerelease.push(0), t.raw = t.format();
					case ``:
					case `>=`:
						(!o || i(t, o)) && (o = t);
						break;
					case `<`:
					case `<=`: break;
					default: throw Error(`Unexpected operation: ${e.operator}`);
				}
			}), o && (!a || i(a, o)) && (a = o);
		}
		return a && e.test(a) ? a : null;
	};
}));
var Ue = c(((e, t) => {
	let n = L$1();
	t.exports = (e, t) => {
		try {
			return new n(e, t).range || `*`;
		} catch {
			return null;
		}
	};
}));
var We = c(((e, t) => {
	let n = j(), r = R$1(), { ANY: i } = r, a = L$1(), o = z$1(), s = P$1(), c = F$1(), l = Ne(), u = I$1();
	t.exports = (e, t, d, f) => {
		e = new n(e, f), t = new a(t, f);
		let p, m, h, g, _;
		switch (d) {
			case `>`:
				p = s, m = l, h = c, g = `>`, _ = `>=`;
				break;
			case `<`:
				p = c, m = u, h = s, g = `<`, _ = `<=`;
				break;
			default: throw TypeError(`Must provide a hilo val of "<" or ">"`);
		}
		if (o(e, t, f)) return !1;
		for (let n = 0; n < t.set.length; ++n) {
			let a = t.set[n], o = null, s = null;
			if (a.forEach((e) => {
				e.semver === i && (e = new r(`>=0.0.0`)), o ||= e, s ||= e, p(e.semver, o.semver, f) ? o = e : h(e.semver, s.semver, f) && (s = e);
			}), o.operator === g || o.operator === _ || (!s.operator || s.operator === g) && m(e, s.semver) || s.operator === _ && h(e, s.semver)) return !1;
		}
		return !0;
	};
}));
var Ge = c(((e, t) => {
	let n = We();
	t.exports = (e, t, r) => n(e, t, `>`, r);
}));
var Ke = c(((e, t) => {
	let n = We();
	t.exports = (e, t, r) => n(e, t, `<`, r);
}));
var qe = c(((e, t) => {
	let n = L$1();
	t.exports = (e, t, r) => (e = new n(e, r), t = new n(t, r), e.intersects(t, r));
}));
var Je = c(((e, t) => {
	let n = z$1(), r = N$1();
	t.exports = (e, t, i) => {
		let a = [], o = null, s = null, c = e.sort((e, t) => r(e, t, i));
		for (let e of c) n(e, t, i) ? (s = e, o ||= e) : (s && a.push([o, s]), s = null, o = null);
		o && a.push([o, null]);
		let l = [];
		for (let [e, t] of a) e === t ? l.push(e) : !t && e === c[0] ? l.push(`*`) : t ? e === c[0] ? l.push(`<=${t}`) : l.push(`${e} - ${t}`) : l.push(`>=${e}`);
		let u = l.join(` || `), d = typeof t.raw == `string` ? t.raw : String(t);
		return u.length < d.length ? u : t;
	};
}));
var Ye = c(((e, t) => {
	let n = L$1(), r = R$1(), { ANY: i } = r, a = z$1(), o = N$1(), s = (e, t, r = {}) => {
		if (e === t) return !0;
		e = new n(e, r), t = new n(t, r);
		let i = !1;
		OUTER: for (let n of e.set) {
			for (let e of t.set) {
				let t = u(n, e, r);
				if (i ||= t !== null, t) continue OUTER;
			}
			if (i) return !1;
		}
		return !0;
	}, c = [new r(`>=0.0.0-0`)], l = [new r(`>=0.0.0`)], u = (e, t, n) => {
		if (e === t) return !0;
		if (e.length === 1 && e[0].semver === i) {
			if (t.length === 1 && t[0].semver === i) return !0;
			e = n.includePrerelease ? c : l;
		}
		if (t.length === 1 && t[0].semver === i) {
			if (n.includePrerelease) return !0;
			t = l;
		}
		let r = /* @__PURE__ */ new Set(), s, u;
		for (let t of e) t.operator === `>` || t.operator === `>=` ? s = d(s, t, n) : t.operator === `<` || t.operator === `<=` ? u = f(u, t, n) : r.add(t.semver);
		if (r.size > 1) return null;
		let p;
		if (s && u && (p = o(s.semver, u.semver, n), p > 0 || p === 0 && (s.operator !== `>=` || u.operator !== `<=`))) return null;
		for (let e of r) {
			if (s && !a(e, String(s), n) || u && !a(e, String(u), n)) return null;
			for (let r of t) if (!a(e, String(r), n)) return !1;
			return !0;
		}
		let m, h, g, _, v = u && !n.includePrerelease && u.semver.prerelease.length ? u.semver : !1, y = s && !n.includePrerelease && s.semver.prerelease.length ? s.semver : !1;
		v && v.prerelease.length === 1 && u.operator === `<` && v.prerelease[0] === 0 && (v = !1);
		for (let e of t) {
			if (_ = _ || e.operator === `>` || e.operator === `>=`, g = g || e.operator === `<` || e.operator === `<=`, s) {
				if (y && e.semver.prerelease && e.semver.prerelease.length && e.semver.major === y.major && e.semver.minor === y.minor && e.semver.patch === y.patch && (y = !1), e.operator === `>` || e.operator === `>=`) {
					if (m = d(s, e, n), m === e && m !== s) return !1;
				} else if (s.operator === `>=` && !e.test(s.semver)) return !1;
			}
			if (u) {
				if (v && e.semver.prerelease && e.semver.prerelease.length && e.semver.major === v.major && e.semver.minor === v.minor && e.semver.patch === v.patch && (v = !1), e.operator === `<` || e.operator === `<=`) {
					if (h = f(u, e, n), h === e && h !== u) return !1;
				} else if (u.operator === `<=` && !e.test(u.semver)) return !1;
			}
			if (!e.operator && (u || s) && p !== 0) return !1;
		}
		return !(s && g && !u && p !== 0 || u && _ && !s && p !== 0 || y || v);
	}, d = (e, t, n) => {
		if (!e) return t;
		let r = o(e.semver, t.semver, n);
		return r > 0 ? e : r < 0 || t.operator === `>` && e.operator === `>=` ? t : e;
	}, f = (e, t, n) => {
		if (!e) return t;
		let r = o(e.semver, t.semver, n);
		return r < 0 ? e : r > 0 || t.operator === `<` && e.operator === `<=` ? t : e;
	};
	t.exports = s;
}));
var B$1 = d(c(((e, t) => {
	let n = A(), r = O(), i = j(), a = _e$1();
	t.exports = {
		parse: M$1(),
		valid: ve$1(),
		clean: ye$1(),
		inc: be$1(),
		diff: xe(),
		major: Se(),
		minor: Ce(),
		patch: we(),
		prerelease: Te(),
		compare: N$1(),
		rcompare: Ee(),
		compareLoose: De(),
		compareBuild: Oe(),
		sort: ke(),
		rsort: Ae(),
		gt: P$1(),
		lt: F$1(),
		eq: je(),
		neq: Me(),
		gte: I$1(),
		lte: Ne(),
		cmp: Pe(),
		coerce: Fe(),
		truncate: Ie(),
		Comparator: R$1(),
		Range: L$1(),
		satisfies: z$1(),
		toComparators: ze(),
		maxSatisfying: Be(),
		minSatisfying: Ve(),
		minVersion: He(),
		validRange: Ue(),
		outside: We(),
		gtr: Ge(),
		ltr: Ke(),
		intersects: qe(),
		simplifyRange: Je(),
		subset: Ye(),
		SemVer: i,
		re: n.re,
		src: n.src,
		tokens: n.t,
		SEMVER_SPEC_VERSION: r.SEMVER_SPEC_VERSION,
		RELEASE_TYPES: r.RELEASE_TYPES,
		compareIdentifiers: a.compareIdentifiers,
		rcompareIdentifiers: a.rcompareIdentifiers
	};
}))(), 1);
const Xe = [
	{
		format: M$2.ENCRYPTED,
		minVersion: `4.2.0-beta.64`
	},
	{
		format: M$2.GZIP,
		minVersion: `5.0.0-beta.18`
	},
	{
		format: M$2.ZSTD,
		minVersion: `5.0.0-beta.18`
	},
	{
		format: M$2.SEALED,
		minVersion: `5.0.0-beta.37`
	}
];
const Ze = [{
	capability: `framedByteStreams`,
	minVersion: `5.0.0-beta.15`
}, {
	capability: `framedAbortStreams`,
	minVersion: `5.3.0`
}];
const Qe = /* @__PURE__ */ new Set([M$2.DEVALUE_V1]);
function $e(e) {
	return typeof e != `string` || !B$1.default.valid(e) ? !1 : B$1.default.satisfies(e, `^22.15.0 || >=23.8.0`);
}
function et() {
	try {
		let e = globalThis.process?.versions;
		return !e || e.bun || e.deno ? void 0 : typeof e.node == `string` ? e.node : void 0;
	} catch {
		return;
	}
}
function tt(e, t) {
	if (!e || !B$1.default.valid(e)) return {
		supportedFormats: Qe,
		framedByteStreams: !1,
		framedAbortStreams: !1
	};
	let n = new Set(Qe);
	for (let { format: t, minVersion: r } of Xe) B$1.default.gte(e, r) && n.add(t);
	$e(t) || n.delete(M$2.ZSTD);
	let r = {
		supportedFormats: n,
		framedByteStreams: !1,
		framedAbortStreams: !1
	};
	for (let { capability: t, minVersion: n } of Ze) B$1.default.gte(e, n) && (r[t] = !0);
	return r;
}
function nt(e) {
	return e.supportedFormats.has(M$2.GZIP) ? e.supportedFormats.has(M$2.ZSTD) ? !0 : `gzip` : !1;
}
function ot(e) {
	return Math.min(3e5 * 2 ** e, 216e5);
}
function st(e) {
	return `wkf_child_run_completion:${e}`;
}
const ct = Symbol.for(`WORKFLOW_CREATE_HOOK`);
const lt = Symbol.for(`WORKFLOW_SLEEP`);
const ut = Symbol.for(`WORKFLOW_CONTEXT`);
const dt = Symbol.for(`@workflow/core//childRunCompletionDispatcher`);
function ft(e, t, n, r) {
	if (!t) return;
	let i = globalThis, a = i[ct], o = i[lt], s = i[ut];
	if (typeof a != `function` || typeof o != `function` || s?.workflowRunId !== t) return;
	let c = i[dt];
	c || (c = {
		waits: /* @__PURE__ */ new Map(),
		waiting: /* @__PURE__ */ new Map(),
		toCheck: [],
		wake: void 0,
		running: !1,
		hook: void 0,
		registered: !1,
		armed: !1,
		armGeneration: 0,
		conflicted: !1,
		safety: void 0,
		safetyIndex: 0
	}, i[dt] = c);
	let l = c.waits.get(e);
	if (l) return l;
	let u = c, d = t, f = pt(async () => {
		if (!u.conflicted) {
			let t = new Promise((t) => {
				u.waiting.set(e, t);
			});
			u.toCheck.push(e), u.wake?.(), u.running || (u.running = !0, _t(u, d, a, o, r)), await t;
		}
		return await n();
	});
	return u.waits.set(e, f), f;
}
function pt(e) {
	let t, n = () => t ??= e(), r = Object.create(Promise.prototype);
	return Object.defineProperties(r, {
		then: { value: (e, t) => n().then(e, t) },
		catch: { value: (e) => n().catch(e) },
		finally: { value: (e) => n().finally(e) }
	}), r;
}
function V$1(e, t) {
	let n = e.waiting.get(t);
	n && (e.waiting.delete(t), n());
}
const mt = Symbol.for(`WORKFLOW_HOOK_RELEASE_AWAITER`);
function ht(e, t) {
	if (e.armed) return;
	e.armed = !0;
	let n = ++e.armGeneration;
	t.then((t) => {
		e.armGeneration === n && (e.armed = !1), V$1(e, t.runId), e.wake?.();
	}, () => {
		e.armGeneration === n && (e.armed = !1), e.conflicted = !0;
		for (let t of [...e.waiting.keys()]) V$1(e, t);
		e.wake?.();
	});
}
function gt(e, t) {
	e.armed && (e.armed = !1, e.armGeneration++, t[mt]?.());
}
async function _t(e, t, n, r, i) {
	e.hook ??= n({
		token: st(t),
		isSystem: !0
	});
	let a = e.hook;
	try {
		if (!e.registered) {
			if (await a.getConflict().catch(() => !0) !== null) {
				e.conflicted = !0;
				for (let t of [...e.waiting.keys()]) V$1(e, t);
				e.toCheck.length = 0;
				return;
			}
			e.registered = !0;
		}
		for (e.safety === void 0 && (e.safetyIndex = 0); e.waiting.size > 0 && !e.conflicted;) {
			if (e.toCheck.length > 0) {
				let t = e.toCheck.splice(0);
				for (let n of await i(t)) V$1(e, n);
				continue;
			}
			if (ht(e, a), e.safety === void 0) {
				let t = r(ot(e.safetyIndex));
				e.safety = t, t.then(() => {
					e.safety === t && (e.safety = void 0);
				});
			}
			let t = e.safety, n = new Promise((t) => {
				e.wake = () => t(`nudge`);
			}), o = await Promise.race([t.then(() => `safety`), n]);
			e.wake = void 0, o === `safety` && (e.safety === t && (e.safety = void 0), e.safetyIndex++, e.toCheck.push(...e.waiting.keys()));
		}
	} catch {
		e.toCheck.length = 0;
		for (let t of [...e.waiting.keys()]) V$1(e, t);
	} finally {
		gt(e, a), e.running = !1;
	}
}
function vt() {
	return s(`WORKFLOW_MAX_QUEUE_DELIVERIES`, 48, {
		integer: !0,
		min: 1,
		max: 48
	});
}
const H$1 = 24e4;
const U$1 = 3e4;
const W$1 = 78e4;
const G$1 = e(`@workflow/core//envWarnings`, 1, () => ({
	replayTimeoutValues: /* @__PURE__ */ new Set(),
	maxInlineStepsValues: /* @__PURE__ */ new Set(),
	maxEventsValues: /* @__PURE__ */ new Set()
}));
function K$1(e, t, n) {
	G$1.replayTimeoutValues.has(e) || (G$1.replayTimeoutValues.add(e), Xa.warn(t, n));
}
function yt() {
	let e = process.env.WORKFLOW_REPLAY_TIMEOUT_MS;
	if (!e) return H$1;
	let t = Number(e);
	return !Number.isFinite(t) || t <= 0 ? (K$1(e, `Ignoring WORKFLOW_REPLAY_TIMEOUT_MS: not a positive finite number; using default`, {
		raw: e,
		defaultMs: H$1
	}), H$1) : t < 3e4 ? (K$1(e, `WORKFLOW_REPLAY_TIMEOUT_MS below minimum; clamped`, {
		raw: e,
		clampedMs: U$1,
		minMs: U$1
	}), U$1) : t > 78e4 ? (K$1(e, `WORKFLOW_REPLAY_TIMEOUT_MS above maximum; clamped`, {
		raw: e,
		clampedMs: W$1,
		maxMs: W$1
	}), W$1) : t;
}
function bt() {
	return s(`WORKFLOW_REPLAY_TIMEOUT_MAX_RETRIES`, 3, { integer: !0 });
}
function Ct() {
	let e = process.env.WORKFLOW_MAX_INLINE_STEPS;
	if (!e) return 3;
	let t = Number(e);
	return !Number.isInteger(t) || t < 0 ? (G$1.maxInlineStepsValues.has(e) || (G$1.maxInlineStepsValues.add(e), Xa.warn(`Ignoring WORKFLOW_MAX_INLINE_STEPS: not a nonnegative integer; using default`, {
		raw: e,
		defaultValue: 3
	})), 3) : t < 0 ? 0 : t > 16 ? (G$1.maxInlineStepsValues.has(e) || (G$1.maxInlineStepsValues.add(e), Xa.warn(`WORKFLOW_MAX_INLINE_STEPS above maximum; clamped`, {
		raw: e,
		clampedValue: 16,
		maxValue: 16
	})), 16) : t;
}
function wt() {
	let e = process.env.WORKFLOW_MAX_EVENTS_OVERRIDE;
	if (!e) return;
	let t = Number(e);
	if (!Number.isInteger(t) || t <= 0) G$1.maxEventsValues.has(e) || (G$1.maxEventsValues.add(e), Xa.warn(`Ignoring WORKFLOW_MAX_EVENTS_OVERRIDE: not a positive integer; using server limit`, { raw: e }));
	else return t;
}
function Tt() {
	let e = process.env.WORKFLOW_RETAINED_VM;
	return e === void 0 || e === `` || e !== `0` && e.toLowerCase() !== `false`;
}
function Et() {
	let e = process.env.WORKFLOW_OPTIMISTIC_INLINE_START;
	return e === void 0 || e === `` ? !1 : e === `0` || e.toLowerCase() === `false`;
}
function Dt() {
	let e = process.env.WORKFLOW_OPTIMISTIC_BACKGROUND_START;
	return e === void 0 || e === `` ? !1 : e === `1` || e.toLowerCase() === `true`;
}
function Ot() {
	let e = process.env.WORKFLOW_TURBO;
	return e === void 0 || e === `` || e !== `0` && e.toLowerCase() !== `false`;
}
function kt(e, t = Date.now()) {
	if (e === void 0) return !0;
	let n = e.getTime();
	return Number.isNaN(n) ? !0 : t - n <= 15e3;
}
function At() {
	let e = process.env.WORKFLOW_EXPERIMENTAL_DYNAMIC_WORKFLOWS;
	return e === void 0 ? !1 : e === `1` || e.toLowerCase() === `true`;
}
function jt() {
	return s(`WORKFLOW_REPLAY_DIVERGENCE_MAX_RETRIES`, 3, { integer: !0 });
}
function Mt() {
	return s(`WORKFLOW_DEPLOYMENT_MISMATCH_MAX_RETRIES`, 3, {
		integer: !0,
		min: 0
	});
}
function Nt() {
	return Math.min(16, s(`WORKFLOW_RUN_AHEAD_DEPTH`, 10, {
		integer: !0,
		min: 0
	}));
}
function Pt() {
	return s(`WORKFLOW_OPEN_WAIT_CLOCK_SKEW_MS`, 3e4, { integer: !0 });
}
function Ft(e, t) {
	return Math.min(e, t) + Math.max(Pt(), 1e3);
}
function Rt() {
	throw Error(`Unsupported in eve: @workflow/core createWorld(). eve selects and wires the workflow world explicitly at build time.`);
}
function zt() {
	try {
		return createRequire(pathToFileURL(process.cwd() + `/package.json`).href);
	} catch {
		return createRequire(import.meta.url);
	}
}
const q$1 = Symbol.for(`@workflow/world//cache`);
const J$1 = Symbol.for(`@workflow/world//stubbedCache`);
const Y$1 = Symbol.for(`@workflow/world//cachePromise`);
const X$1 = Symbol.for(`@workflow/world//stubbedCachePromise`);
const Z$1 = globalThis;
function Bt(e) {
	if (typeof e.createWorld == `function`) return e.createWorld();
	if (typeof e.default == `function`) return e.default();
	if (e.default && typeof e.default == `object`) return e.default;
	throw Error(`Invalid target world module: must export createWorld(), a default factory, or a default World instance.`);
}
function Vt(e) {
	if (e.startsWith(`file://`)) return e;
	if (e.startsWith(`/`)) return pathToFileURL(e).href;
	if (e.startsWith(`./`) || e.startsWith(`../`)) return pathToFileURL(process.cwd() + `/` + e).href;
	try {
		return pathToFileURL(zt().resolve(e)).href;
	} catch {
		return e;
	}
}
const Ht = async () => {
	let e = me$1();
	if (he$1(e)) {
		let e = [
			`WORKFLOW_VERCEL_PROJECT`,
			`WORKFLOW_VERCEL_TEAM`,
			`WORKFLOW_VERCEL_AUTH_TOKEN`,
			`WORKFLOW_VERCEL_ENV`
		].filter((e) => process.env[e]);
		return e.length > 0 && process.env.VERCEL === `1` && console.warn(`[workflow] Warning: ${e.join(`, `)} env var(s) are set but have no effect at runtime. These are only used by the Workflow CLI. Remove them from your Vercel project environment variables.`), Rt();
	}
	if (e === `local`) return Rt({ dataDir: process.env.WORKFLOW_LOCAL_DATA_DIR });
	let t;
	try {
		t = zt()(e);
	} catch {
		t = await import(Vt(e));
	}
	if (typeof t == `function`) return t();
	try {
		return await Bt(t);
	} catch {
		throw Error(`Invalid target world module: ${e}, must export a createWorld function or a default function that returns a World instance.`);
	}
};
const Wt = async () => Z$1[q$1] ? (Qa(Z$1[q$1]), Z$1[q$1]) : (Z$1[Y$1] || (Z$1[Y$1] = Ht().catch((e) => {
	throw Z$1[Y$1] = void 0, e;
})), Z$1[q$1] = await Z$1[Y$1], Qa(Z$1[q$1]), Z$1[q$1]);
const Gt = (e) => {
	Z$1[q$1] = e, Z$1[J$1] = e, Z$1[Y$1] = void 0, Z$1[X$1] = void 0;
};
const Kt = Symbol.for(`@workflow/world//getWorldFn`);
globalThis[Kt] ??= Wt;
async function qt(e) {
	let t = e.runInput?.specVersion ?? e.runContext?.specVersion ?? e.runSpecVersion;
	if (t !== void 0) return { specVersion: t };
	let n = await Wt();
	try {
		let t = await ka(`workflow.route.resolve_spec`, () => n.runs.get(e.runId, { resolveData: `none` }));
		return t ? {
			specVersion: t.specVersion ?? 1,
			run: t
		} : { specVersion: n.specVersion };
	} catch (e) {
		if (A$1.is(e)) return { specVersion: n.specVersion };
		throw e;
	}
}
function Jt(e, t) {
	if (t === void 0 || typeof e != `object` || !e) return e;
	let n = e;
	return typeof n.runId != `string` || `runSpecVersion` in n ? e : {
		...n,
		runSpecVersion: t
	};
}
const Yt = /^[a-zA-Z0-9_\-./@()[\]]+$/;
function Xt(e, t) {
	if (!Yt.test(e)) throw Error(`Invalid workflow name "${e}": must only contain alphanumeric characters, underscores, hyphens, dots, forward slashes, at signs, parentheses, or square brackets`);
	return `${J$2(`workflow`, Bt$1(t))}${e}`;
}
const Zt = ae();
function Qt(e) {
	return `__health_check__${e}`;
}
function en(e) {
	let t = $t.safeParse(e);
	if (t.success) return t.data;
}
function tn(e) {
	return `wrun_hc_${e}`;
}
async function nn(e, t) {
	let n = await io(), r = Qt(e.correlationId), i, a = e.probeRunId ?? e.runId;
	if (a) try {
		let e = await n.getEncryptionKeyForRun?.(a);
		e && (i = ho((await lo(e)).publicKey));
	} catch (t) {
		Xa.warn(`Health check could not derive a run public key; the caller will fall back to a key lookup`, {
			correlationId: e.correlationId,
			error: t instanceof Error ? t.message : String(t)
		});
	}
	let o = JSON.stringify({
		healthy: !0,
		correlationId: e.correlationId,
		specVersion: t ?? 8,
		workflowCoreVersion: "5.9.0",
		nodeVersion: et(),
		hookResumeInputVersion: 1,
		childRunCompletionVersion: 1,
		...At() ? { dynamicWorkflowVersion: 1 } : {},
		...i ? { encryptionPublicKey: i } : {},
		...n.capabilities ? { capabilities: n.capabilities } : {},
		timestamp: Date.now()
	}), s = tn(e.correlationId);
	await n.streams.write(s, r, o), await n.streams.close(s, r);
}
function rn(e, t) {
	let n;
	return Promise.race([e, new Promise((e, r) => {
		n = setTimeout(() => r(Error(`Operation timed out after ${t}ms`)), t);
	})]).finally(() => clearTimeout(n));
}
async function an(e, t) {
	let n = [], r = !1, i = !1;
	for (; !r && !i;) {
		let a = e.read(), o = new Promise((e) => setTimeout(() => {
			i = !0, e({
				done: !0,
				value: void 0
			});
		}, t)), s = await Promise.race([a, o]);
		r = s.done, s.value && n.push(s.value);
	}
	return {
		chunks: n,
		timedOut: i
	};
}
function on(e) {
	if (e.length === 0) return null;
	let t = e.reduce((e, t) => e + t.length, 0), r = new Uint8Array(t), i = 0;
	for (let t of e) r.set(t, i), i += t.length;
	let a = new TextDecoder().decode(r), o;
	try {
		o = JSON.parse(a);
	} catch {
		return a.length > 0 ? {
			healthy: !0,
			format: `text`
		} : null;
	}
	if (typeof o != `object` || !o || !(`healthy` in o) || typeof o.healthy != `boolean`) return null;
	let s = o, c = {
		healthy: s.healthy,
		format: `json`
	};
	typeof s.specVersion == `number` && (c.specVersion = s.specVersion), typeof s.workflowCoreVersion == `string` && (c.workflowCoreVersion = s.workflowCoreVersion), typeof s.nodeVersion == `string` && (c.nodeVersion = s.nodeVersion), typeof s.encryptionPublicKey == `string` && (c.encryptionPublicKey = s.encryptionPublicKey), typeof s.hookResumeInputVersion == `number` && (c.hookResumeInputVersion = s.hookResumeInputVersion), typeof s.childRunCompletionVersion == `number` && (c.childRunCompletionVersion = s.childRunCompletionVersion), typeof s.dynamicWorkflowVersion == `number` && (c.dynamicWorkflowVersion = s.dynamicWorkflowVersion);
	let l = Nt$1(s.capabilities);
	return l && (c.capabilities = l), c;
}
async function sn(e, t) {
	let n = t?.timeout ?? 3e4, i = e.createRunId?.() ?? Zt(), a = Qt(i), s = `${J$2(`workflow`, Bt$1(t?.namespace))}health_check`, c = Date.now();
	try {
		for (await e.queue(s, {
			__healthCheck: !0,
			correlationId: i,
			...t?.runId ? { probeRunId: t.runId } : {}
		}, {
			specVersion: 1,
			deploymentId: t?.deploymentId
		}); Date.now() - c < n;) try {
			let t = n - (Date.now() - c), r = (await rn(e.streams.get(tn(i), a), t)).getReader(), { chunks: o, timedOut: s } = await an(r, 500);
			if (s) {
				try {
					r.cancel();
				} catch {}
				await new Promise((e) => setTimeout(e, 100));
				continue;
			}
			let l = on(o);
			if (l) return {
				...l,
				latencyMs: Date.now() - c
			};
			await new Promise((e) => setTimeout(e, 100));
		} catch {
			await new Promise((e) => setTimeout(e, 100));
		}
		return {
			healthy: !1,
			error: `Health check timed out after ${n}ms`
		};
	} catch (e) {
		return {
			healthy: !1,
			error: e instanceof Error ? e.message : String(e)
		};
	}
}
function cn(e, t) {
	return new x(`Event pagination ${t} for workflow run "${e}".`, { code: p.WORLD_CONTRACT_ERROR });
}
function ln(e, t, n) {
	if (t) {
		if (n.has(t)) throw cn(e, `did not advance`);
		n.add(t);
	}
}
function Q$1(e, t, n) {
	if (t.length === 0) return;
	let r = n ?? new Set(e.map((e) => e.eventId));
	for (let n of t) r.has(n.eventId) || (r.add(n.eventId), e.push(n));
}
function un(e, t) {
	let n = e.length;
	for (; n > 0;) {
		let r = e[n - 1];
		if (r.eventId === t.eventId) return;
		if (r.eventId < t.eventId) break;
		n--;
	}
	e.splice(n, 0, t);
}
function dn(e, t, n, r) {
	if (t) {
		if (n === null) throw cn(e, `returned more pages without a cursor`);
		if (r.has(n)) throw cn(e, `repeated a cursor`);
	}
}
function fn(e, t, n) {
	return t !== null && !n && x.is(e) && e.status === 400;
}
function pn(e) {
	return e?.sinceCursor === void 0 ? e : {
		resolveData: "skip-step-inputs",
		...e
	};
}
async function mn(e, t, n) {
	let r = n?.signal, i = n?.specVersion, a = n?.eventLimit, o = t !== void 0;
	return ka(`workflow.replay.load`, async (n) => {
		n?.setAttributes({
			...vn$1(e),
			...Ln$1(o ? `events_list_incremental` : `events_list`)
		});
		let s = [], c, u = !1, d, m = 0, h, g = /* @__PURE__ */ new Set(), _ = /* @__PURE__ */ new Set(), v = t ?? null, y = !0, b = 0, x = !1, C = await io(), T = Date.now();
		for (; y;) {
			r?.throwIfAborted();
			let t = Date.now(), n = v;
			ln(e, n, _);
			let f;
			try {
				f = await C.events.list({
					runId: e,
					pagination: {
						sortOrder: `asc`,
						cursor: n ?? void 0
					},
					resolveData: "skip-step-inputs",
					...r ? { signal: r } : {},
					...i === void 0 ? {} : { specVersion: i }
				});
			} catch (t) {
				if (r?.throwIfAborted(), fn(t, n, x)) {
					Xa.warn(`Event cursor was rejected; retrying with a full event reload.`, { workflowRunId: e }), s.length = 0, g.clear(), u = !1, c = void 0, m = 0, _.clear(), v = null, x = !0;
					continue;
				}
				throw t;
			}
			!u && !o && (u = !0, c = f.snapshot), d = f.maxEvents ?? d;
			let p = s.length;
			if (Q$1(s, f.data, g), a) for (let e = p; e < s.length; e++) w(s[e]) || m++;
			y = f.hasMore, dn(e, y, f.cursor, _), v = f.cursor ?? v, b++, Xa.debug(`Loaded event page`, {
				workflowRunId: e,
				incremental: o,
				page: b,
				pageEvents: f.data.length,
				totalEvents: s.length,
				hasMore: y,
				pageMs: Date.now() - t
			});
			let S = a?.(d);
			if (y && S !== void 0 && m >= S) {
				h = S, Xa.info(`Event load stopped at the run event ceiling`, {
					workflowRunId: e,
					totalEvents: s.length,
					workflowEvents: m,
					limit: S
				});
				break;
			}
		}
		return Xa.debug(`Event load complete`, {
			workflowRunId: e,
			incremental: o,
			totalEvents: s.length,
			pagesLoaded: b,
			totalMs: Date.now() - T
		}), n?.setAttributes({
			...xn(s.length),
			...Yi(b),
			...a ? Xi(h !== void 0) : {},
			...h === void 0 ? {} : Zi(h)
		}), {
			events: s,
			cursor: v,
			...c === void 0 ? {} : { snapshot: c },
			...d === void 0 ? {} : { maxEvents: d },
			...h === void 0 ? {} : { stoppedAtEventLimit: h }
		};
	});
}
function hn(e, t) {
	Q$1(e.events, t.events), e.cursor = t.cursor ?? e.cursor;
}
function _n(e, t) {
	let n = e.length;
	Q$1(e, t);
	let r = e.length - n;
	return r > 0 && e.sort((e, t) => e.eventId < t.eventId ? -1 : +(e.eventId > t.eventId)), r;
}
function vn(e, t) {
	let n = t.events?.length ?? 0;
	return n === 0 ? {
		added: 0,
		offered: 0,
		truncated: !1
	} : t.hasMore === !0 ? {
		added: 0,
		offered: n,
		truncated: !0
	} : {
		added: _n(e, t.events ?? []),
		offered: n,
		truncated: !1
	};
}
function yn(e) {
	let t;
	for (let n of e) {
		let e = Dn$1(n.eventId);
		(t === void 0 || e > t) && (t = e);
	}
	return t;
}
function bn(e) {
	let t = /* @__PURE__ */ new Set(), n = 0;
	for (let r of e) {
		let e = Dn$1(r.eventId);
		t.add(e), e > n && (n = e);
	}
	if (n === 0) return;
	let r = t.has(1) ? 1 : 2;
	if (t.size === n - r + 1) return;
	let i, a = 0;
	for (let e = r; e <= n; e++) t.has(e) || (i ??= e, a++);
	if (i !== void 0) return {
		firstMissingSlot: i,
		missingCount: a,
		maxSlot: n
	};
}
async function Cn(e, t, n) {
	let r = t, i = bn(r.events);
	for (let a = 0; i !== void 0 && a < 3; a++) await new Promise((e) => setTimeout(e, 25 * 2 ** a)), r = await mn(e, void 0, n), _n(r.events, t.events), i = bn(r.events);
	return {
		log: r,
		gap: i
	};
}
function wn(e) {
	let t = yn(e);
	return t === void 0 ? {} : { eventCount: t };
}
function Tn(e, t) {
	if (!de$2.is(e)) return null;
	let n = e.details;
	if (typeof n != `object` || !n) return null;
	let { events: r, cursor: i } = n;
	if (!Array.isArray(r) || r.length === 0) return null;
	for (let e of r) if (typeof e != `object` || !e || typeof e.eventId != `string` || e.runId !== t) return null;
	return {
		events: r,
		cursor: typeof i == `string` ? i : null
	};
}
const En = {
	"Access-Control-Allow-Origin": `*`,
	"Access-Control-Allow-Methods": `POST, OPTIONS, GET, HEAD`,
	"Access-Control-Allow-Headers": `Content-Type`
};
function Dn(e, t) {
	return async (n) => {
		let r = new URL(n.url);
		return r.searchParams.has(`__health`) ? n.method === `OPTIONS` ? new Response(null, {
			status: 204,
			headers: En
		}) : new Response(JSON.stringify({
			healthy: !0,
			endpoint: r.pathname,
			specVersion: t ?? 8,
			workflowCoreVersion: "5.9.0",
			nodeVersion: et()
		}), {
			status: 200,
			headers: {
				"Content-Type": `application/json`,
				...En
			}
		}) : await e(n);
	};
}
function On(e, t) {
	return e?.$rootRunId ?? t;
}
function kn(e) {
	return {
		deploymentId: e.deploymentId,
		specVersion: e.specVersion ?? 1,
		...e.startedAt ? { startedAt: +e.startedAt } : {},
		rootRunId: On(e.attributes, e.runId)
	};
}
function An(e) {
	let t = 2166136261;
	for (let n = 0; n < e.length; n++) t ^= e.charCodeAt(n), t = Math.imul(t, 16777619);
	return (t >>> 0).toString(16).padStart(8, `0`);
}
function jn(e, t) {
	return `${e}:${An(t)}`;
}
const Mn = Symbol.for(`workflow.core.queueSendFailure`);
function Nn(e) {
	return typeof e == `object` && !!e && e[Mn] === !0;
}
function Pn(e) {
	if (typeof e == `object` && e) try {
		Object.defineProperty(e, Mn, { value: !0 });
	} catch {}
	throw e;
}
async function Fn(e, ...t) {
	let [n, r, i] = t;
	await In(e, n, [
		n,
		Jt(r, i?.specVersion),
		i
	]).catch(Pn);
}
async function In(e, t, n) {
	await ka(`queue.publish`, {
		attributes: {
			...ti(`vercel-queue`),
			...ni(t),
			...ii(`publish`),
			...la(`vercel-queue`),
			...ua(`vercel-queue`),
			...da(`vqs`),
			...fa(`publish`)
		},
		kind: await za(`PRODUCER`)
	}, async (t) => {
		let { messageId: r } = await e.queue(...n);
		r && t?.setAttributes(ri(r));
	});
}
async function Ln(e, t, n) {
	n.length !== 0 && await Rn(e, t, n.map((e) => ({
		...e,
		message: Jt(e.message, e.opts?.specVersion)
	}))).catch(Pn);
}
async function Rn(e, t, n) {
	let r = e.queueBatch?.bind(e);
	r ? await ka(`queue.publish`, {
		attributes: {
			...ti(`vercel-queue`),
			...ni(t),
			...ii(`publish`),
			...ai(n.length),
			...la(`vercel-queue`),
			...ua(`vercel-queue`),
			...da(`vqs`),
			...fa(`publishBatch`)
		},
		kind: await za(`PRODUCER`)
	}, async () => {
		let e = await r(t, n);
		if (e.length !== n.length) throw Object.assign(Error(`Queue batch for ${t} returned ${e.length} result(s) for ${n.length} message(s)`), { retryable: !0 });
		let i = e.filter((e) => e.error !== void 0);
		if (i.length === 0) return;
		let a = i.some((e) => e.error !== void 0 && e.retryable), o = Error(`Failed to publish ${i.length} of ${n.length} queue message(s) to ${t}: ${i[0]?.error}`);
		throw Object.assign(o, { retryable: a }), o;
	}) : await Promise.all(n.map((n) => Fn(e, t, n.message, n.opts)));
}
function zn(e) {
	if (e.requestedAt) try {
		return oi(Date.now() - e.requestedAt.getTime());
	} catch {
		return;
	}
}
async function Bn(e, t, n) {
	let r = typeof t == `string` ? await e.getEncryptionKeyForRun?.(t, n) : await e.getEncryptionKeyForRun?.(t);
	return r ? await Nl(r) : void 0;
}
function Vn(e, t) {
	let n;
	return () => (n ||= Bn(e, t), n);
}
const M = [25, 100];
function N(e, t) {
	if (t?.(e)) return !1;
	let n = e ?? {}, r = n.status ?? n.statusCode;
	if (typeof r == `number`) return r >= 500 || r === 408 || r === 429;
	let i = e?.name;
	return i !== `BadRequestError` && i !== `UnauthorizedError` && i !== `ForbiddenError`;
}
async function P(e, t) {
	let n;
	for (let r = 0; r <= M.length; r++) try {
		await e();
		return;
	} catch (e) {
		if (n = e, !N(e, t)) break;
		let i = M[r];
		i !== void 0 && await new Promise((e) => setTimeout(e, i));
	}
	throw P$2.is(n) ? new O$1(`The hook resume was committed, but its workflow wake could not be published`, { cause: n }) : n;
}
async function F(e, t, n) {
	let r = n.claimedFrom;
	if (!r || r.runId === t) return `skipped`;
	if (r.workflowName === void 0) return Xa.warn(`Force-claimed a hook from a run whose workflow name is unknown; not waking it`, {
		workflowRunId: t,
		victimRunId: r.runId
	}), `skipped`;
	try {
		return await P(() => e.queue(Xt(r.workflowName), {
			runId: r.runId,
			...r.runSpecVersion !== void 0 && { runSpecVersion: r.runSpecVersion }
		}, {
			...r.deploymentId !== void 0 && { deploymentId: r.deploymentId },
			specVersion: r.runSpecVersion ?? 1,
			...(r.runSpecVersion ?? 1) < 9 && { idempotencyKey: `hook-force-claim-${n.hookId}` }
		}), e.isDeploymentUnavailableError?.bind(e)), `published`;
	} catch (e) {
		return Xa.error(`Force-claimed a hook token but could not wake the run it was taken from; it will read the disposal on its next invocation`, {
			workflowRunId: t,
			victimRunId: r.runId,
			error: e instanceof Error ? e.message : String(e)
		}), `failed`;
	}
}
function I(e, t = Date.now()) {
	let n = [];
	if (!e) return n;
	for (let r of e) {
		if (r.eventType !== `hook_created` || r.eventData?.forceClaimedFrom === void 0) continue;
		let e = new Date(r.createdAt).getTime();
		(Number.isNaN(e) || t - e < 864e5) && n.push(r);
	}
	return n;
}
async function L(e, t, n, r = {}) {
	let { alreadyWoken: i } = r, a = I(n, r.nowMs).filter((e) => {
		let n = e.eventData.forceClaimedFrom;
		return n.runId !== t && n.workflowName !== void 0 && !i?.has(e.correlationId);
	});
	a.length !== 0 && await Promise.all(a.map(async (n) => {
		i?.add(n.correlationId);
		let r = n.eventData.forceClaimedFrom, a = await F(e, t, {
			hookId: n.correlationId,
			claimedFrom: r
		});
		Xa.debug(`Republished the wake of a force-claimed hook victim`, {
			workflowRunId: t,
			hookId: n.correlationId,
			victimRunId: r.runId,
			victimWake: a
		});
	}));
}
function R(e, t = 8) {
	return Math.min(10, e ?? t);
}
const z = Fc.object({
	type: Fc.literal(`hook_resume`),
	version: Fc.literal(1),
	hookId: Fc.string(),
	token: Fc.string(),
	payload: Fc.instanceof(Uint8Array)
});
const se = Fc.discriminatedUnion(`status`, [Fc.object({ status: Fc.literal(`accepted`) }), Fc.object({
	status: Fc.literal(`rejected`),
	code: Fc.enum([`HOOK_NOT_FOUND`, `INVALID_INPUT`])
})]);
async function B(e, t, n, r) {
	let i = z.safeParse(r);
	if (!i.success || !n) throw new x(`Invalid invocation input`, {
		status: 400,
		code: `INVALID_INPUT`
	});
	let s = i.data, c = Buffer.from(await crypto.subtle.digest(`SHA-256`, s.payload)).toString(`hex`), l;
	try {
		let n = await e.hooks.get(s.hookId);
		if (n.runId !== t || n.token !== s.token) throw new P$2(s.token);
		let r = await e.runs.get(t, { resolveData: `none` });
		if (l = r.specVersion, dt$1(r.status)) throw new P$2(s.token);
	} catch (r) {
		if (!V(r)) throw r;
		let i = await e.runs.get(t, { resolveData: `none` });
		if (l = i.specVersion, i.expiredAt || dt$1(i.status) && de$1(i.attributes).mode === `none`) throw new x(`Invocation data has expired under the run retention policy`, {
			status: 410,
			code: `INVOCATION_DATA_EXPIRED`
		});
		if (!e.capabilities?.hookResumeDedup || !await ce(e, t, s.hookId, n)) throw r;
	}
	return await e.events.create(t, {
		eventType: `hook_received`,
		correlationId: s.hookId,
		specVersion: R(l),
		eventData: {
			token: s.token,
			payload: s.payload
		}
	}, {
		inBand: !1,
		...e.capabilities?.hookResumeDedup ? {
			resumeId: n,
			resumePayloadDigest: c
		} : {}
	}), { status: `accepted` };
}
function V(e) {
	return P$2.is(e) || R$2.is(e) || A$1.is(e);
}
async function ce(e, t, n, r) {
	let i = null;
	do {
		let a = await e.events.listByCorrelationId({
			runId: t,
			correlationId: n,
			resolveData: `none`,
			pagination: {
				limit: 100,
				...i ? { cursor: i } : {}
			}
		});
		if (a.data.some((e) => e.eventType === `hook_received` && e.resumeId === r)) return !0;
		i = a.hasMore ? a.cursor : null;
	} while (i);
	return !1;
}
var H = class {
	revision = 0;
	listeners = /* @__PURE__ */ new Set();
	notify() {
		this.revision++;
		for (let e of this.listeners) e();
	}
	async waitForActivity(e, t = 100) {
		return this.revision !== e || (await new Promise((e) => {
			let n = () => {
				clearTimeout(r), this.listeners.delete(n), e();
			}, r = setTimeout(n, t);
			this.listeners.add(n);
		}), this.revision !== e);
	}
};
function U(e) {
	return (n) => {
		let r = /* @__PURE__ */ new Map();
		return async (i, a) => {
			if ($t.safeParse(i).success) return n(i, a);
			let o = Qt$1.safeParse(i);
			if (!e.capabilities?.invoke || !o.success || o.data.stepId) return n(i, a);
			let c = o.data, l = r.get(c.runId);
			l || (l = {
				activity: new H(),
				admission: Promise.resolve(),
				references: 0
			}, r.set(c.runId, l));
			let u = l;
			u.references++;
			try {
				if (c.invoke) {
					if (!c.requestId) throw new O$1(`Invocation requestId is required`);
					let t = c.requestId, n = u.admission.then(() => ka(`workflow.invoke.receive`, async (n) => {
						n?.setAttributes({
							...vn$1(c.runId),
							"workflow.invocation.id": t
						});
						let r = await B(e, c.runId, t, c.input);
						return r.status === `accepted` && u.activity.notify(), r;
					}));
					return u.admission = n.catch(() => {}), await n;
				}
				if (u.execution) return await u.execution;
				let t = n(i, a, u.activity);
				u.execution = t;
				try {
					return await t;
				} finally {
					u.execution === t && (u.execution = void 0);
				}
			} finally {
				u.references--, u.references === 0 && r.get(c.runId) === u && r.delete(c.runId);
			}
		};
	};
}
const W = Symbol.for(`@vercel/request-context`);
function G(t) {
	W in globalThis && import("./_21.mjs").then((t) => d(t.default, 1)).then(({ waitUntil: e }) => {
		e(t);
	});
}
function K(e, t) {
	G(e.catch((e) => {
		if (e?.name !== `AbortError` && e?.name !== `ResponseAborted`) try {
			t(e);
		} catch {}
	}));
}
async function q(e) {
	let t = e();
	return G(t.catch(() => {})), t;
}
const J = ae();
async function le(e) {
	let t = await crypto.subtle.digest(`SHA-256`, e), n = new Uint8Array(t), r = ``;
	for (let e of n) r += e.toString(16).padStart(2, `0`);
	return r;
}
const ue = pn$1.omit({
	metadata: !0,
	resumeCapabilities: !0
});
function de(e) {
	let t = e.executionContext?.workflowCoreVersion, n = e.executionContext?.traceCarrier, r = e.executionContext?.hookResumeInputVersion, i = e.executionContext?.nodeVersion;
	return {
		deploymentId: e.deploymentId,
		workflowName: e.workflowName,
		runSpecVersion: e.specVersion,
		workflowCoreVersion: typeof t == `string` ? t : void 0,
		nodeVersion: typeof i == `string` ? i : void 0,
		traceCarrier: n && typeof n == `object` ? n : void 0,
		encryptionPublicKey: e.encryptionPublicKey,
		hookResumeInputVersion: typeof r == `number` ? r : void 0
	};
}
async function fe(e, t) {
	if (e.resumeContext) return {
		resumeContext: e.resumeContext,
		source: `hook`
	};
	let n = await (t ?? await io()).runs.get(e.runId, { resolveData: `none` });
	return {
		resumeContext: de(n),
		source: `run_fallback`,
		run: n
	};
}
async function pe(e, t, n) {
	let r = await n.getEncryptionKeyForRun?.(e.runId, { deploymentId: t.resumeContext.deploymentId });
	return r ? await Ct$1(r) : void 0;
}
function Y(e) {
	let t = Object.getOwnPropertyDescriptor(e, `metadata`);
	return t !== void 0 && typeof t.get == `function`;
}
function X(e) {
	let t = e.metadata, n, r, i = async () => {
		let n = await io(), i = await fe(e), a = await n.getEncryptionKeyForRun?.(e.runId, { deploymentId: i.resumeContext.deploymentId });
		return r = a ? await Nl(a) : void 0, await Od(t, e.runId, r);
	}, a = e;
	return Object.defineProperty(a, "metadata", {
		get: () => n ??= t === void 0 ? Promise.resolve(void 0) : i(),
		enumerable: !1,
		configurable: !0
	}), {
		hook: a,
		metadataEncryptionKey: () => r
	};
}
function me(e) {
	return Y(e) ? e : X(e).hook;
}
async function he(e) {
	return X(await (await io()).hooks.getByToken(e)).hook;
}
async function ge(e, t, n, r = !1) {
	try {
		let i = await e.hooks.getByToken(t);
		return n?.setAttributes(yi(r ? `redirected` : `found`)), i;
	} catch (e) {
		throw Z(n, e), e;
	}
}
function Z(e, t) {
	P$2.is(t) && e?.setAttributes(yi(`not_found`));
}
async function _e(e, t, n) {
	return $(e, t, n, !1, Date.now());
}
const Q = /* @__PURE__ */ new WeakMap();
async function ve(e, t, n) {
	return $(t, n, void 0, !1, Date.now(), !1, e);
}
async function $(e, t, n, r, i, a = !1, o) {
	return await q(() => ka(`hook.resume`, async (s) => {
		let c = o ?? await io(), l = typeof e == `string` ? e : e.token, u = e, d = r, f = n, p = 0, m = 0, g = J(), _ = { resolvedFallback: !1 }, v = (e) => {
			if (t instanceof Request && t.body !== null && t.bodyUsed) throw s?.setAttributes({ "workflow.hook.resume_redirect_unresendable": !0 }), new O$1(`Hook token "${l}" changed owner while this webhook request was being delivered; a request body can be sent only once and it was not delivered anywhere — retry the request, which will reach the token's new owner`, { cause: e });
		};
		for (;;) try {
			return await ye(c, s, u, t, f, d, i, g, a, p > 0, _);
		} catch (e) {
			if (typeof e == `object` && e && Q.get(e) === `not-webhook`) throw e;
			if (p >= 3) throw M$3.is(e) ? (s?.setAttributes({ "workflow.hook.resume_redirects_exhausted": !0 }), new O$1(`Hook token "${l}" changed owner ${p} times while this resume was in flight; nothing was delivered — retry the resume`, { cause: e })) : e;
			if (M$3.is(e)) {
				v(e), p++, s?.setAttributes({
					"workflow.hook.resume_redirects": p,
					"workflow.hook.resume_redirect_to_run": e.claimedByRunId
				}), u = l, d = !0, f = void 0, m = 0;
				continue;
			}
			if (P$2.is(e) && p > 0 && typeof u == `string` && m < 5) {
				v(e), m++, await new Promise((e) => setTimeout(e, 50));
				continue;
			}
			if (P$2.is(e) && Q.get(e) !== `lookup`) {
				let t = typeof u == `string` ? void 0 : u.hookId, n;
				try {
					n = await c.hooks.getByToken(l);
				} catch (e) {
					Z(s, e), P$2.is(e) || Xa.warn(`Hook resume: re-resolving the token after a not-found failed; surfacing the original error`, {
						token: l,
						error: e instanceof Error ? e.message : String(e)
					});
				}
				if (n?.claimedFrom !== void 0 && n.hookId !== t && (t === void 0 || n.claimedFrom.hookId === t) && !(a && n.isWebhook === !1)) {
					v(e), p++, s?.setAttributes({
						...yi(`redirected`),
						"workflow.hook.resume_redirects": p,
						"workflow.hook.resume_redirect_to_run": n.runId
					}), u = n, d = !0, f = void 0;
					continue;
				}
			}
			throw e;
		}
	}));
}
async function ye(e, t, r, i, a, s, f, _, v, y = !1, b = { resolvedFallback: !1 }) {
	try {
		let x$1 = typeof r == `string`, S;
		if (x$1) try {
			S = await ge(e, r, t, y);
		} catch (e) {
			throw P$2.is(e) && Q.set(e, `lookup`), e;
		}
		else if (S = s ? r : ue.parse(r), !s) {
			let e = Object.getOwnPropertyDescriptor(r, `metadata`);
			e && Object.defineProperty(S, "metadata", {
				...e,
				configurable: !0
			});
		}
		if (v && S.isWebhook === !1) {
			let e = new P$2(S.token);
			throw Q.set(e, `not-webhook`), e;
		}
		let C = x$1 || s, w = await fe(S, e), { resumeContext: T } = w;
		if (t?.setAttributes({
			...gi(S.token),
			..._i(S.hookId),
			...vn$1(S.runId),
			"workflow.hook.resume_context_source": w.source
		}), w.run && dt$1(w.run.status)) throw new P$2(S.token);
		let k = tt(T.workflowCoreVersion, T.nodeVersion), M, N = a ? void 0 : Eo(T.encryptionPublicKey);
		if (N) M = jl(N);
		else {
			let t = a ?? await pe(S, w, e);
			k.supportedFormats.has(M$2.ENCRYPTED) || (t = void 0), M = t;
		}
		let F = (T.runSpecVersion ?? 0) >= 5 && nt(k), I = [], L = [], z = Ft$1(S.specVersion), B = await kd(i, S.runId, M, I, globalThis, z, k.framedByteStreams, F, void 0, L, !1);
		if (await Promise.all(I.map((e) => e.catch((e) => {
			if (e !== void 0) throw e;
		}))), K(Promise.all(L), (e) => {
			e !== void 0 && Xa.warn(`Background readback of hook payload failed`, {
				workflowRunId: S.runId,
				hookId: S.hookId,
				error: e instanceof Error ? e.message : String(e)
			});
		}), e.capabilities?.invoke === !0 && !z && B instanceof Uint8Array) {
			if (!e.invoke) throw new O$1(`World advertises invoke without implementing it`);
			t?.setAttributes({ "workflow.hook.resume_strategy": `invoke` });
			let n = se.parse(await e.invoke(S.runId, {
				type: `hook_resume`,
				version: 1,
				hookId: S.hookId,
				token: S.token,
				payload: B
			}, { idempotencyKey: _ }));
			if (n.status === `rejected`) throw n.code === `HOOK_NOT_FOUND` ? new P$2(S.token) : new O$1(`Executor rejected the hook invocation input`);
			return t?.setAttributes(bi(!0)), me(S);
		}
		t?.setAttributes({ ...gn(T.workflowName) });
		let V = await Ha(T.traceCarrier);
		V && t?.addLink?.(V);
		let ce = Xt(T.workflowName), H = {
			deploymentId: T.deploymentId,
			specVersion: T.runSpecVersion ?? 1
		}, U = !C && S.resumeContext !== void 0 && e.capabilities?.resolvedHookResume === !0, W = (U || (C ? S.resumeCapabilities?.hookResumeDedupVersion ?? 0 : 0) >= 1 || e.capabilities?.hookResumeDedup === !0) && !z && B instanceof Uint8Array;
		t?.setAttributes({
			"workflow.hook.resume_strategy": `sequential`,
			"workflow.hook.resume_route": b.resolvedFallback ? `resolved_fallback` : U && W ? `resolved` : `lookup`
		});
		let G = W ? _ : void 0, q = W ? await le(B) : void 0;
		G && t?.setAttributes({ "workflow.hook.resume_id": G });
		let J = (e) => P$2.is(e) || R$2.is(e), de = !z && (T.runSpecVersion ?? 0) >= 9 ? { workflowName: T.workflowName } : {}, Y = (t, n) => e.events.create(S.runId, {
			eventType: `hook_received`,
			specVersion: R(T.runSpecVersion),
			correlationId: S.hookId,
			eventData: {
				...z ? {} : { token: S.token },
				...de,
				payload: B
			}
		}, {
			v1Compat: z,
			inBand: !1,
			...t && G && q ? {
				resumeId: G,
				resumePayloadDigest: q
			} : {},
			...n ? { requireHookResumeDedup: !0 } : {}
		}), X;
		try {
			X = (await Y(W, U && W))?.event?.eventId;
		} catch (n) {
			if (x.is(n) && n.code === `HOOK_RESUME_RETRY_REFUSED`) throw n;
			let r = P$2.is(n) ? 404 : x.is(n) && (n.status === 400 || n.status === 404) ? n.status : void 0;
			if (U && W && r !== void 0) {
				b.resolvedFallback = !0, t?.setAttributes({
					"workflow.hook.resume_route": `resolved_fallback`,
					"workflow.hook.resolved_refusal_status": r
				});
				let a;
				try {
					a = await ge(e, S.token, t, y);
				} catch (e) {
					throw P$2.is(e) && Q.set(e, `lookup`), e;
				}
				if (a.hookId !== S.hookId || a.runId !== S.runId) {
					if (a.claimedFrom?.hookId === S.hookId) throw new M$3(S.token, a.runId, a.hookId);
					let e = new P$2(S.token);
					throw Q.set(e, `lookup`), e;
				}
				if (!a.resumeContext || [
					`deploymentId`,
					`workflowName`,
					`runSpecVersion`,
					`workflowCoreVersion`,
					`nodeVersion`,
					`encryptionPublicKey`
				].some((e) => a.resumeContext?.[e] !== T[e])) {
					if (i instanceof Request && i.bodyUsed) throw new O$1(`Hook delivery was refused before writing, but its encoding context changed after the request body was consumed; retry the request`, { cause: n });
					return ye(e, t, a, i, void 0, !0, f, _, v, y, b);
				}
				S = a;
				let o = (a.resumeCapabilities?.hookResumeDedupVersion ?? 0) >= 1 || e.capabilities?.hookResumeDedup === !0;
				try {
					X = (await Y(o, !1))?.event?.eventId;
				} catch (e) {
					throw J(e) ? new P$2(S.token) : e;
				}
			} else throw M$3.is(n) ? n : J(n) ? new P$2(S.token) : n;
		}
		t?.setAttributes(bi(!0));
		let he = Date.now();
		return await P(() => e.queue(ce, {
			runId: S.runId,
			...T.runSpecVersion !== void 0 && { runSpecVersion: T.runSpecVersion },
			traceCarrier: T.traceCarrier ?? void 0,
			...X !== void 0 && { wakeEventId: X },
			hookResumeTiming: {
				resumeRequestedAtMs: f,
				queuePublishRequestedAtMs: he,
				strategy: `sequential`
			}
		}, {
			...H,
			...G && H.specVersion < 9 && { idempotencyKey: `hook-${G}` }
		}), e.isDeploymentUnavailableError?.bind(e)), t?.setAttributes(xi(!0)), me(S);
	} catch (e) {
		throw t?.setAttributes({
			...gi(typeof r == `string` ? r : r.token),
			...vi(!1)
		}), e;
	}
}
async function be(e, t) {
	let n = Date.now(), { hook: r, metadataEncryptionKey: i } = X(await (await io()).hooks.getByToken(e));
	if (r.isWebhook === !1) throw new P$2(e);
	let a = await r.metadata, o, s;
	if (a && typeof a == `object` && `respondWith` in a) {
		if (a.respondWith === `manual`) {
			let { readable: e, writable: n } = new TransformStream();
			s = e, t[Vt$1] = n;
		} else if (a.respondWith instanceof Response) o = a.respondWith;
		else throw new O$1(`Invalid \`respondWith\` value: ${a.respondWith}`, { slug: y.WEBHOOK_INVALID_RESPOND_WITH_VALUE });
	} else o = new Response(null, { status: 202 });
	if (await $(r, t, i(), !0, n, !0), s) {
		let e = s.getReader(), t = await e.read();
		t.value && (o = t.value), e.cancel();
	}
	if (!o) throw new O$1(`Workflow run did not send a response`, { slug: y.WEBHOOK_RESPONSE_NOT_SENT });
	return o;
}
export { At, Bn, Cn, Ct, Dn, Dt, Et, F, Fn, Ft, Gt, K, L, Ln, Mt, Nn, Nt, On, Ot, Pt, R, Tn, Tt, U, Vn, Wt, Xt, _e, _n, be, bn, bt, en, et, ft, he, hn, jn, jt, kn, kt, me$1 as me, mn, nn, nt, pn, q, qt, sn, st, tt, un, ve, vn, vt, wn, wt, yn, yt, zn };
