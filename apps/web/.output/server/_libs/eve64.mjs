import { c as c$1, d, p as p$1 } from "./eve7.mjs";
import "./eve55.mjs";
import { Fc } from "./eve21.mjs";
import n, * as o from "node:path";
import c from "node:fs";
import * as l from "node:fs/promises";
import { homedir } from "node:os";
import { setTimeout } from "node:timers/promises";
import y$1 from "os";
const f = Fc.string().transform((e, t) => {
	try {
		return JSON.parse(e);
	} catch (e) {
		return t.addIssue({
			code: Fc.ZodIssueCode.custom,
			message: `Invalid JSON: ${e.message}`
		}), Fc.NEVER;
	}
});
var p = c$1(((t, n) => {
	let r = p$1(`os`), i = p$1(`path`), a = /^win/i.test(process.platform);
	function o(e) {
		return i.normalize(i.join(e, `.`));
	}
	let s = () => {
		let { env: e } = process, t = {};
		return t.home = () => o(r.homedir ? r.homedir() : e.HOME), t.temp = () => o(r.tmpdir ? r.tmpdir() : e.TMPDIR || e.TEMP || e.TMP), t;
	}, c = () => {
		let { env: e } = process, t = {};
		return t.home = () => o(r.homedir ? r.homedir() : e.USERPROFILE || i.join(e.HOMEDRIVE, e.HOMEPATH) || e.HOME), t.temp = () => o(r.tmpdir ? r.tmpdir() : e.TEMP || e.TMP || i.join(e.LOCALAPPDATA || e.SystemRoot || e.windir, `Temp`)), t;
	};
	n.exports = new class e {
		constructor() {
			let t = function() {
				return new e();
			};
			this._fn = t;
			let n = a ? c() : s();
			return Object.keys(n).forEach((e) => {
				this._fn[e] = n[e];
			}), this._fn;
		}
	}();
}));
var m = c$1(((t, n) => {
	let r = p$1(`path`), i = p(), a = () => {
		let e = {};
		return e.cache = () => process.env.XDG_CACHE_HOME || r.join(i.home() || i.temp(), `.cache`), e.config = () => process.env.XDG_CONFIG_HOME || r.join(i.home() || i.temp(), `.config`), e.data = () => process.env.XDG_DATA_HOME || r.join(i.home() || i.temp(), `.local`, `share`), e.runtime = () => process.env.XDG_RUNTIME_DIR || void 0, e.state = () => process.env.XDG_STATE_HOME || r.join(i.home() || i.temp(), `.local`, `state`), e;
	}, o = () => {
		let e = {};
		return e.cache = () => process.env.XDG_CACHE_HOME || r.join(r.join(i.home() || i.temp(), `Library`), `Caches`), e.config = () => process.env.XDG_CONFIG_HOME || r.join(r.join(i.home() || i.temp(), `Library`), `Preferences`), e.data = () => process.env.XDG_DATA_HOME || r.join(r.join(i.home() || i.temp(), `Library`), `Application Support`), e.runtime = () => process.env.XDG_RUNTIME_DIR || void 0, e.state = () => process.env.XDG_STATE_HOME || r.join(r.join(i.home() || i.temp(), `Library`), `State`), e;
	}, s = () => {
		let e = {};
		return e.cache = () => {
			let e = process.env.LOCALAPPDATA || r.join(i.home() || i.temp(), `AppData`, `Local`);
			return process.env.XDG_CACHE_HOME || r.join(e, `xdg.cache`);
		}, e.config = () => {
			let e = process.env.APPDATA || r.join(i.home() || i.temp(), `AppData`, `Roaming`);
			return process.env.XDG_CONFIG_HOME || r.join(e, `xdg.config`);
		}, e.data = () => {
			let e = process.env.APPDATA || r.join(i.home() || i.temp(), `AppData`, `Roaming`);
			return process.env.XDG_DATA_HOME || r.join(e, `xdg.data`);
		}, e.runtime = () => process.env.XDG_RUNTIME_DIR || void 0, e.state = () => {
			let e = process.env.LOCALAPPDATA || r.join(i.home() || i.temp(), `AppData`, `Local`);
			return process.env.XDG_STATE_HOME || r.join(e, `xdg.state`);
		}, e;
	}, c = () => {
		let e = function() {
			return c();
		}, t = {};
		return t = /^darwin$/i.test(process.platform) ? o() : /^win/i.test(process.platform) ? s() : a(), t.configDirs = () => {
			let e = [];
			return e.push(t.config()), process.env.XDG_CONFIG_DIRS && e.push(...process.env.XDG_CONFIG_DIRS.split(r.delimiter)), e;
		}, t.dataDirs = () => {
			let e = [];
			return e.push(t.data()), process.env.XDG_DATA_DIRS && e.push(...process.env.XDG_DATA_DIRS.split(r.delimiter)), e;
		}, Object.keys(t).forEach((n) => {
			e[n] = t[n];
		}), e;
	};
	n.exports = c();
}));
var h = d(c$1(((t, n) => {
	let r = p$1(`path`), i = p$1(`os`), a = m(), o = /^win/i.test(process.platform);
	function s(e, t) {
		if (e ||= {}, typeof e != `object` && (e = { isolated: e }), e.isolated = e.isolated === void 0 || e.isolated === null ? t : e.isolated, typeof e.isolated != `boolean`) throw TypeError(`Expected boolean for "isolated" argument, got ${typeof e.isolated}`);
		return e;
	}
	let c = (e, t) => {
		let n = {};
		return n.cache = (n = { isolated: null }) => (n = s(n, t), r.join(a.cache(), n.isolated ? e : ``)), n.config = (n = { isolated: null }) => (n = s(n, t), r.join(a.config(), n.isolated ? e : ``)), n.data = (n = { isolated: null }) => (n = s(n, t), r.join(a.data(), n.isolated ? e : ``)), n.runtime = (n = { isolated: null }) => (n = s(n, t), a.runtime() ? r.join(a.runtime(), n.isolated ? e : ``) : void 0), n.state = (n = { isolated: null }) => (n = s(n, t), r.join(a.state(), n.isolated ? e : ``)), n.configDirs = (n = { isolated: null }) => (n = s(n, t), a.configDirs().map((t) => r.join(t, n.isolated ? e : ``))), n.dataDirs = (n = { isolated: null }) => (n = s(n, t), a.dataDirs().map((t) => r.join(t, n.isolated ? e : ``))), n;
	}, l = (e, t) => {
		let { env: n } = process, o = i.homedir(), c = i.tmpdir(), l = n.APPDATA || r.join(o || c, `AppData`, `Roaming`), u = n.LOCALAPPDATA || r.join(o || c, `AppData`, `Local`), d = {};
		return d.cache = (i = { isolated: null }) => (i = s(i, t), !i.isolated || n.XDG_CACHE_HOME ? r.join(a.cache(), i.isolated ? e : ``) : r.join(u, i.isolated ? e : ``, `Cache`)), d.config = (i = { isolated: null }) => (i = s(i, t), !i.isolated || n.XDG_CONFIG_HOME ? r.join(a.config(), i.isolated ? e : ``) : r.join(l, i.isolated ? e : ``, `Config`)), d.data = (i = { isolated: null }) => (i = s(i, t), !i.isolated || n.XDG_DATA_HOME ? r.join(a.data(), i.isolated ? e : ``) : r.join(l, i.isolated ? e : ``, `Data`)), d.runtime = (n = { isolated: null }) => (n = s(n, t), a.runtime() ? r.join(a.runtime(), n.isolated ? e : ``) : void 0), d.state = (i = { isolated: null }) => (i = s(i, t), !i.isolated || n.XDG_STATE_HOME ? r.join(a.state(), i.isolated ? e : ``) : r.join(u, i.isolated ? e : ``, `State`)), d.configDirs = (i = { isolated: null }) => {
			i = s(i, t);
			let a = [d.config(i)];
			return n.XDG_CONFIG_DIRS && a.push(...n.XDG_CONFIG_DIRS.split(r.delimiter).map((t) => r.join(t, i.isolated ? e : ``))), a;
		}, d.dataDirs = (i = { isolated: null }) => {
			i = s(i, t);
			let a = [d.data(i)];
			return n.XDG_DATA_DIRS && a.push(...n.XDG_DATA_DIRS.split(r.delimiter).map((t) => r.join(t, i.isolated ? e : ``))), a;
		}, d;
	};
	n.exports = new class t {
		constructor(n = {
			name: null,
			suffix: null,
			isolated: !0
		}) {
			let i = function(e = {
				name: null,
				suffix: null,
				isolated: !0
			}) {
				return new t(e);
			};
			this._fn = i, n ||= {}, typeof n != `object` && (n = { name: n });
			let a = n.name || ``;
			if (typeof a != `string`) throw TypeError(`Expected string for "name" argument, got ${typeof a}`);
			let s = n.suffix || ``;
			if (typeof s != `string`) throw TypeError(`Expected string for "suffix" argument, got ${typeof s}`);
			let u = n.isolated === void 0 || n.isolated === null || n.isolated;
			if (typeof u != `boolean`) throw TypeError(`Expected boolean for "isolated" argument, got ${typeof u}`);
			a ||= r.parse(process.pkg ? process.execPath : p$1.main ? p$1.main.filename : process.argv[0]).name, s && (a += s), this._fn.$name = () => a, this._fn.$isolated = () => u;
			let d = o ? l(a, u) : c(a, u);
			return Object.keys(d).forEach((e) => {
				this._fn[e] = d[e];
			}), this._fn;
		}
	}();
}))(), 1);
const g = Fc.number().transform((e) => /* @__PURE__ */ new Date(e * 1e3));
const _ = Fc.object({
	token: Fc.string().min(1).optional(),
	refreshToken: Fc.string().min(1).optional(),
	expiresAt: g.optional()
});
const v = f.pipe(_);
const y = (e) => {
	try {
		return c.lstatSync(e).isDirectory();
	} catch {
		return !1;
	}
};
const b = () => {
	if (process.env.VERCEL_AUTH_CONFIG_DIR) return process.env.VERCEL_AUTH_CONFIG_DIR;
	let e = (0, h.default)(`com.vercel.cli`).dataDirs();
	return [
		...e,
		n.join(homedir(), `.now`),
		...(0, h.default)(`now`).dataDirs()
	].find((e) => y(e)) || e[0];
};
const x = () => {
	try {
		let e = n.join(b(), `auth.json`);
		return v.parse(c.readFileSync(e, `utf8`));
	} catch {
		return null;
	}
};
function S(e) {
	let t = n.join(b(), `auth.json`);
	c.mkdirSync(n.dirname(t), { recursive: !0 });
	let n$1 = {
		token: e.token,
		expiresAt: e.expiresAt && Math.round(e.expiresAt.getTime() / 1e3),
		refreshToken: e.refreshToken
	};
	c.writeFileSync(t, JSON.stringify(n$1) + `
`);
}
const C = `${y$1.hostname()} @ vercel/sandbox/4.0.0 node-${process.version} ${y$1.platform()} (${y$1.arch()})`;
const w = new URL(`https://vercel.com`);
const T = `cl_HYyOPBNtFMfHhaUn9L4QPfTZz6TP47bp`;
const E = Fc.object({
	issuer: Fc.string().url(),
	device_authorization_endpoint: Fc.string().url(),
	token_endpoint: Fc.string().url(),
	revocation_endpoint: Fc.string().url(),
	jwks_uri: Fc.string().url(),
	introspection_endpoint: Fc.string().url()
});
let D;
const O = Fc.object({
	device_code: Fc.string(),
	user_code: Fc.string(),
	verification_uri: Fc.string().url(),
	verification_uri_complete: Fc.string().url(),
	expires_in: Fc.number(),
	interval: Fc.number()
});
const k = Fc.object({
	active: Fc.literal(!0),
	client_id: Fc.string(),
	session_id: Fc.string()
}).or(Fc.object({ active: Fc.literal(!1) }));
async function A() {
	if (D) return D;
	let e = await fetch(new URL(`.well-known/openid-configuration`, w), { headers: {
		"Content-Type": `application/json`,
		"user-agent": C
	} });
	return D = E.parse(await e.json()), D;
}
async function j() {
	let e = await A();
	return {
		async deviceAuthorizationRequest() {
			let t = await (await fetch(e.device_authorization_endpoint, {
				method: `POST`,
				headers: {
					"Content-Type": `application/x-www-form-urlencoded`,
					"user-agent": C
				},
				body: new URLSearchParams({
					client_id: T,
					scope: `openid offline_access`
				})
			})).json(), n = O.safeParse(t);
			if (!n.success) throw new F(`Failed to parse device authorization response from the Vercel authorization server.`, t);
			return {
				device_code: n.data.device_code,
				user_code: n.data.user_code,
				verification_uri: n.data.verification_uri,
				verification_uri_complete: n.data.verification_uri_complete,
				expiresAt: Date.now() + n.data.expires_in * 1e3,
				interval: n.data.interval
			};
		},
		async deviceAccessTokenRequest(t) {
			try {
				return [null, await fetch(e.token_endpoint, {
					method: `POST`,
					headers: {
						"Content-Type": `application/x-www-form-urlencoded`,
						"user-agent": C
					},
					body: new URLSearchParams({
						client_id: T,
						grant_type: `urn:ietf:params:oauth:grant-type:device_code`,
						device_code: t
					}),
					signal: AbortSignal.timeout(1e4)
				})];
			} catch (e) {
				return e instanceof Error ? [e] : [Error(`An unknown error occurred. See the logs for details.`, { cause: e })];
			}
		},
		async processTokenResponse(e) {
			let t = await e.json(), n = M.safeParse(t);
			return n.success ? [null, n.data] : [new F(`Failed to parse token response from the Vercel authorization server.`, t)];
		},
		async revokeToken(t) {
			let n = await fetch(e.revocation_endpoint, {
				method: `POST`,
				headers: {
					"Content-Type": `application/x-www-form-urlencoded`,
					"user-agent": C
				},
				body: new URLSearchParams({
					token: t,
					client_id: T
				})
			});
			if (!n.ok) return new F(`Revocation request failed`, await n.json());
		},
		async refreshToken(t) {
			let n = await fetch(e.token_endpoint, {
				method: `POST`,
				headers: {
					"Content-Type": `application/x-www-form-urlencoded`,
					"user-agent": C
				},
				body: new URLSearchParams({
					client_id: T,
					grant_type: `refresh_token`,
					refresh_token: t
				})
			}), [r, i] = await this.processTokenResponse(n);
			if (r) throw r;
			return i;
		},
		async introspectToken(t) {
			let n = await (await fetch(e.introspection_endpoint, {
				method: `POST`,
				headers: {
					"Content-Type": `application/x-www-form-urlencoded`,
					"user-agent": C
				},
				body: new URLSearchParams({ token: t })
			})).json(), r = k.safeParse(n);
			if (!r.success) throw new F(`Failed to parse introspection response from the Vercel authorization server.`, n);
			return r.data;
		}
	};
}
const M = Fc.object({
	access_token: Fc.string(),
	token_type: Fc.literal(`Bearer`),
	expires_in: Fc.number(),
	refresh_token: Fc.string().optional(),
	scope: Fc.string().optional()
});
const N = Fc.object({
	error: Fc.enum([
		`invalid_request`,
		`invalid_client`,
		`invalid_grant`,
		`unauthorized_client`,
		`unsupported_grant_type`,
		`invalid_scope`,
		`server_error`,
		`authorization_pending`,
		`slow_down`,
		`access_denied`,
		`expired_token`,
		`unsupported_token_type`
	]),
	error_description: Fc.string().optional(),
	error_uri: Fc.string().optional()
});
function P(e) {
	try {
		return N.parse(e);
	} catch (e) {
		return e instanceof Fc.ZodError ? TypeError(`Invalid OAuth error response: ${e.message}`) : TypeError(`Failed to parse OAuth error response`);
	}
}
var F = class extends Error {
	constructor(e, t) {
		super(e), this.name = `OAuthError`;
		let n = P(t);
		if (n instanceof TypeError) {
			this.cause = Error(`Unexpected response from the Vercel authorization server.`), this.code = `server_error`;
			return;
		}
		let r = n.error;
		n.error_description && (r += `: ${n.error_description}`), n.error_uri && (r += ` (${n.error_uri})`), this.cause = Error(r), this.code = n.error;
	}
};
function I(e) {
	return e instanceof F;
}
async function* L({ request: e, oauth: t }) {
	let n = new AbortController();
	try {
		let r = e.interval * 1e3;
		for (; Date.now() < e.expiresAt;) {
			let [i, a] = await t.deviceAccessTokenRequest(e.device_code);
			if (i) {
				if (i.message.includes(`timeout`)) {
					r *= 2, yield {
						_tag: `Timeout`,
						newInterval: r
					}, await setTimeout(r, { signal: n.signal });
					continue;
				}
				yield {
					_tag: `Error`,
					error: i
				};
				return;
			}
			yield {
				_tag: `Response`,
				response: a.clone()
			};
			let [o, s] = await t.processTokenResponse(a);
			if (I(o)) {
				let { code: e } = o;
				switch (e) {
					case `authorization_pending`:
						await setTimeout(r, { signal: n.signal });
						continue;
					case `slow_down`:
						r += 5e3, yield {
							_tag: `SlowDown`,
							newInterval: r
						}, await setTimeout(r, { signal: n.signal });
						continue;
					default:
						yield {
							_tag: `Error`,
							error: o.cause
						};
						return;
				}
			}
			if (o) {
				yield {
					_tag: `Error`,
					error: o
				};
				return;
			}
			S({
				token: s.access_token,
				expiresAt: new Date(Date.now() + s.expires_in * 1e3),
				refreshToken: s.refresh_token
			});
			return;
		}
		yield {
			_tag: `Error`,
			error: Error(`Timed out waiting for authentication. Please try again.`)
		};
		return;
	} finally {
		n.abort();
	}
}
var R = class extends Error {
	constructor(e) {
		super(`HTTP ${e.statusCode}: ${e.responseText}`), this.name = `NotOk`, this.response = e;
	}
};
async function z(e) {
	let t = await fetch(`https://vercel.com/api${e.endpoint}`, {
		method: e.method,
		body: e.body,
		headers: {
			Authorization: `Bearer ${e.token}`,
			"Content-Type": `application/json`
		}
	});
	if (!t.ok) {
		let e = await t.text();
		try {
			let { error: t } = JSON.parse(e);
			e = `${t.code.toUpperCase()}: ${t.message}`;
		} catch {}
		throw new R({
			responseText: e,
			statusCode: t.status
		});
	}
	return await t.json();
}
const B = f.pipe(Fc.object({
	projectId: Fc.string(),
	orgId: Fc.string()
}));
async function V(e) {
	let t = o.join(e, `.vercel`, `project.json`), n;
	try {
		n = await l.readFile(t, `utf-8`);
	} catch {
		return null;
	}
	let r = B.safeParse(n);
	return r.success ? {
		projectId: r.data.projectId,
		teamId: r.data.orgId
	} : null;
}
const H = Fc.object({ user: Fc.object({
	defaultTeamId: Fc.string().nullable(),
	username: Fc.string()
}) });
const U = Fc.object({
	id: Fc.string(),
	slug: Fc.string(),
	updatedAt: Fc.number().optional(),
	membership: Fc.object({ role: Fc.string() }),
	billing: Fc.object({ plan: Fc.string() })
});
const W = Fc.object({
	teams: Fc.array(Fc.unknown()).transform((e) => e.flatMap((e) => {
		let t = U.safeParse(e);
		return t.success ? [t.data] : [];
	})),
	pagination: Fc.object({
		count: Fc.number(),
		next: Fc.number().nullable()
	})
});
const G = `vercel-sandbox-default-project`;
function K(e) {
	return e instanceof R && (e.response.statusCode === 402 || e.response.statusCode === 403);
}
async function q(e) {
	let t = await V(e.cwd ?? process.cwd());
	if (t) {
		let n = await Y(e.token, t.teamId, t.projectId);
		return {
			...t,
			created: !1,
			...n
		};
	}
	if (e.teamId) return J(e.token, e.teamId);
	let { defaultTeamId: n, username: r } = (await z({
		token: e.token,
		endpoint: `/v2/user`
	}).then(H.parse)).user;
	if (n) try {
		let t = await J(e.token, n);
		try {
			let r = await z({
				token: e.token,
				endpoint: `/v2/teams/${encodeURIComponent(n)}`
			}).then(Fc.object({ slug: Fc.string() }).parse);
			return {
				...t,
				teamSlug: r.slug
			};
		} catch {
			return t;
		}
	} catch (e) {
		if (!K(e)) throw e;
	}
	let a = null;
	do {
		let t = a === null ? `/v2/teams?limit=20` : `/v2/teams?limit=20&until=${a}`, i = await z({
			token: e.token,
			endpoint: t
		}).then(W.parse);
		a = i.pagination.next;
		let o = i.teams.filter((e) => e.membership.role === `OWNER` && e.billing.plan === `hobby`);
		if (o.length === 0) continue;
		let s = o.find((e) => e.slug === r) ?? o.sort((e, t) => (t.updatedAt ?? 0) - (e.updatedAt ?? 0))[0];
		if (s && s.id !== n) try {
			return {
				...await J(e.token, s.id),
				teamSlug: s.slug
			};
		} catch (e) {
			if (!K(e)) throw e;
		}
	} while (a !== null);
	try {
		return {
			...await J(e.token, r),
			teamSlug: r
		};
	} catch (e) {
		if (!K(e)) throw e;
	}
	throw new R({
		statusCode: 403,
		responseText: `Authenticated as "${r}" but none of the available teams allow sandbox creation.`
	});
}
async function J(e, t) {
	let n = t.startsWith(`team_`) ? `teamId=${encodeURIComponent(t)}` : `slug=${encodeURIComponent(t)}`, r = !1;
	try {
		await z({
			token: e,
			endpoint: `/v2/projects/vercel-sandbox-default-project?${n}`
		});
	} catch (t) {
		if (!(t instanceof R) || t.response.statusCode !== 404) throw t;
		await z({
			token: e,
			endpoint: `/v11/projects?${n}`,
			method: `POST`,
			body: JSON.stringify({ name: G })
		}), r = !0;
	}
	return {
		projectId: G,
		teamId: t,
		created: r
	};
}
async function Y(e, t, n) {
	try {
		let r = t.startsWith(`team_`) ? `teamId=${encodeURIComponent(t)}` : `slug=${encodeURIComponent(t)}`, [a, o] = await Promise.all([z({
			token: e,
			endpoint: `/v2/teams/${encodeURIComponent(t)}`
		}).then(Fc.object({ slug: Fc.string() }).parse), z({
			token: e,
			endpoint: `/v2/projects/${encodeURIComponent(n)}?${r}`
		}).then(Fc.object({ name: Fc.string() }).parse)]);
		return {
			teamSlug: a.slug,
			projectSlug: o.name
		};
	} catch {
		return {};
	}
}
export { I, L, R, S, j, q, x };
