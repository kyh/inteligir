import { c } from "./eve7.mjs";
import { Ae } from "./eve86.mjs";
var verify_vercel_oidc_token_CtIvuWrV_default = c(((e, n) => {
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
	s(u, { verifyVercelOidcToken: () => g }), n.exports = l(u);
	var d = Ae();
	let f = `https://oidc.vercel.com`, p = new URL(`https://oidc.vercel.com/.well-known/jwks`), m = [`RS256`], h = (0, d.createRemoteJWKSet)(p);
	async function g(e, t) {
		let { algorithms: n, projectId: r = process.env.VERCEL_PROJECT_ID, environment: i = process.env.VERCEL_TARGET_ENV || process.env.VERCEL_ENV, ownerId: a, ...o } = t ?? {};
		if (r === `*` && a === void 0 && !_(o.audience)) throw TypeError(`Expected ownerId or audience to be provided when projectId is '*'.`);
		let s = await (0, d.jwtVerify)(e, h, {
			...o,
			algorithms: n ?? m
		});
		return v(s.payload.iss), y({
			actual: s.payload.project_id,
			claim: `project_id`,
			env: `VERCEL_PROJECT_ID`,
			expected: r,
			option: `projectId`
		}), y({
			actual: s.payload.environment,
			claim: `environment`,
			env: `VERCEL_TARGET_ENV or VERCEL_ENV`,
			expected: i,
			option: `environment`
		}), b({
			actual: s.payload.owner_id,
			claim: `owner_id`,
			expected: a
		}), s;
	}
	function _(e) {
		return Array.isArray(e) ? e.length > 0 : e !== void 0;
	}
	function v(e) {
		if (e !== f && (typeof e != `string` || !e.startsWith(`${f}/`))) throw TypeError(`Expected Vercel OIDC token iss claim to be "${f}" or to start with "${f}/".`);
	}
	function y({ actual: e, claim: t, env: n, expected: r, option: i }) {
		if (r !== `*`) {
			if (r === void 0 || r.length === 0) throw TypeError(`Expected ${n} to be set or ${i} to be provided. Pass ${i}: '*' to allow any ${t} claim.`);
			if (!(Array.isArray(r) && typeof e == `string` && r.includes(e)) && e !== r) throw TypeError(Array.isArray(r) ? `Expected Vercel OIDC token ${t} claim to be one of: ${r.map((e) => `"${e}"`).join(`, `)}.` : `Expected Vercel OIDC token ${t} claim to be "${r}".`);
		}
	}
	function b({ actual: e, claim: t, expected: n }) {
		if (n !== void 0 && e !== n) throw TypeError(`Expected Vercel OIDC token ${t} claim to be "${n}".`);
	}
}))();
export { verify_vercel_oidc_token_CtIvuWrV_default };
