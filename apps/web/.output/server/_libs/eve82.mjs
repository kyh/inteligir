import { c } from "./eve7.mjs";
import { a, c as c$1 } from "./eve81.mjs";
import { t } from "./eve34.mjs";
var token_DU1TXKyh_default = c(((e, i) => {
	var a$1 = Object.defineProperty, o = Object.getOwnPropertyDescriptor, s = Object.getOwnPropertyNames, c = Object.prototype.hasOwnProperty, l = (e, t) => {
		for (var n in t) a$1(e, n, {
			get: t[n],
			enumerable: !0
		});
	}, u = (e, t, n, r) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let i of s(t)) !c.call(e, i) && i !== n && a$1(e, i, {
			get: () => t[i],
			enumerable: !(r = o(t, i)) || r.enumerable
		});
		return e;
	}, d = (e) => u(a$1({}, `__esModule`, { value: !0 }), e), f = {};
	l(f, { refreshToken: () => g }), i.exports = d(f);
	var p = a(), m = t(), h = c$1();
	async function g(e) {
		let t = e?.project, n = e?.team;
		if (!t && !n) {
			let e = (0, h.findProjectInfo)();
			t = e.projectId, n = e.teamId;
		} else if (!t || !n) {
			let e = (0, h.findProjectInfo)();
			t ??= e.projectId, n ??= e.teamId;
		}
		if (!t) throw new m.VercelOidcTokenError("Failed to refresh OIDC token: No project specified. Try re-linking your project with `vc link`");
		let r = (0, h.loadToken)(t);
		if (!r || (0, h.isExpired)((0, h.getTokenPayload)(r.token), e?.expirationBufferMs)) {
			let i = (0, p.getGlobalPathConfig)();
			if ((0, p.getLikelyEffectiveCredStorage)(i) === `keyring` || _()) r = await (0, h.getVercelOidcTokenFromCli)(t, n);
			else {
				let i = await (0, h.getVercelToken)({ expirationBufferMs: e?.expirationBufferMs });
				r = await (0, h.getVercelOidcToken)(i, t, n);
			}
			if (!r) throw new m.VercelOidcTokenError(`Failed to refresh OIDC token`);
			(0, h.saveToken)(r, t);
		}
		process.env.VERCEL_OIDC_TOKEN = r.token;
	}
	function _() {
		return process.env.__VERCEL_FF_DPOP === `1`;
	}
}))();
export { token_DU1TXKyh_default };
