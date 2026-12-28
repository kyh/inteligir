import { c } from "./eve7.mjs";
import { c as c$1, n } from "./eve79.mjs";
import { t } from "./eve56.mjs";
var token_BgfFntiP_default = c(((e, i) => {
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
	l(f, { refreshToken: () => g }), i.exports = d(f);
	var p = n(), m = t(), h = c$1();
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
			if ((0, p.getLikelyEffectiveCredStorage)(i) === `keyring`) r = await (0, h.getVercelOidcTokenFromCli)(t, n);
			else {
				let i = await (0, h.getVercelToken)({ expirationBufferMs: e?.expirationBufferMs });
				r = await (0, h.getVercelOidcToken)(i, t, n);
			}
			if (!r) throw new m.VercelOidcTokenError(`Failed to refresh OIDC token`);
			(0, h.saveToken)(r, t);
		}
		process.env.VERCEL_OIDC_TOKEN = r.token;
	}
}))();
export { token_BgfFntiP_default };
