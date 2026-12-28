import { Ar, Be as Be$1, Hr, J as J$1, L as L$1, N as N$1, Pe as Pe$1, Sr, Ue as Ue$1, Vt as Vt$1, X as X$1, Xt as Xt$1, Y as Y$1, Z as Z$1, Zr, et as et$1, j as j$1, o, qt as qt$1, sn as sn$1 } from "./eve48.mjs";
import { Bo, E as E$1, Fc, R as R$1, Yo, go, z as z$1 } from "./eve21.mjs";
let S;
S = globalThis.crypto?.webcrypto ?? globalThis.crypto ?? import(`node:crypto`).then((e) => e.webcrypto);
async function C(e) {
	return (await S).getRandomValues(new Uint8Array(e));
}
async function w(e) {
	let t = ``;
	for (; t.length < e;) {
		let n = await C(e - t.length);
		for (let e of n) e < 198 && (t += `abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-._~`[e % 66]);
	}
	return t;
}
async function T(e) {
	return await w(e);
}
async function E(e) {
	let t = await (await S).subtle.digest(`SHA-256`, new TextEncoder().encode(e));
	return btoa(String.fromCharCode(...new Uint8Array(t))).replace(/\//g, `_`).replace(/\+/g, `-`).replace(/=/g, ``);
}
async function ee(e) {
	if (e ||= 43, e < 43 || e > 128) throw `Expected a length between 43 and 128. Received ${e}.`;
	let t = await T(e);
	return {
		code_verifier: t,
		code_challenge: await E(t)
	};
}
const D = `2026-07-28`;
const O = `2025-11-25`;
const te = [
	D,
	O,
	`2025-06-18`,
	`2025-03-26`,
	`2024-11-05`
];
const ne = Fc.optional(Fc.record(Fc.string(), Fc.unknown()));
const re = Fc.looseObject({
	name: Fc.string(),
	version: Fc.string(),
	title: Fc.optional(Fc.string())
});
const k = Fc.looseObject({ _meta: Fc.optional(Fc.object({}).loose()) });
const A = k.extend({ resultType: Fc.optional(Fc.string()) });
const j = Fc.object({
	method: Fc.string(),
	params: Fc.optional(k)
});
const ie = Fc.object({ applyDefaults: Fc.optional(Fc.boolean()) }).loose();
const ae = Fc.looseObject({
	events: Fc.looseObject({ listChanged: Fc.boolean().nullish() }).nullish(),
	experimental: Fc.optional(Fc.object({}).loose()),
	logging: Fc.optional(Fc.object({}).loose()),
	completions: Fc.optional(Fc.object({}).loose()),
	prompts: Fc.optional(Fc.looseObject({ listChanged: Fc.optional(Fc.boolean()) })),
	resources: Fc.optional(Fc.looseObject({
		subscribe: Fc.optional(Fc.boolean()),
		listChanged: Fc.optional(Fc.boolean())
	})),
	tools: Fc.optional(Fc.looseObject({ listChanged: Fc.optional(Fc.boolean()) })),
	elicitation: Fc.optional(ie)
});
Fc.object({ elicitation: Fc.optional(ie) }).loose();
const oe = A.extend({
	supportedVersions: Fc.array(Fc.string()),
	capabilities: ae,
	instructions: Fc.optional(Fc.string()),
	ttlMs: Fc.optional(Fc.number()),
	cacheScope: Fc.optional(Fc.union([Fc.literal(`public`), Fc.literal(`private`)]))
});
const se = A.extend({
	protocolVersion: Fc.string(),
	capabilities: ae,
	serverInfo: re,
	instructions: Fc.optional(Fc.string())
});
const ce = A.extend({ nextCursor: Fc.optional(Fc.string()) });
const le = Fc.object({
	name: Fc.string(),
	title: Fc.optional(Fc.string()),
	description: Fc.optional(Fc.string()),
	inputSchema: Fc.looseObject({
		type: Fc.optional(Fc.unknown()),
		properties: Fc.optional(Fc.object({}).loose())
	}),
	outputSchema: Fc.optional(Fc.object({}).loose()),
	annotations: Fc.optional(Fc.object({
		title: Fc.optional(Fc.string()),
		readOnlyHint: Fc.optional(Fc.boolean()),
		destructiveHint: Fc.optional(Fc.boolean()),
		idempotentHint: Fc.optional(Fc.boolean()),
		openWorldHint: Fc.optional(Fc.boolean())
	}).loose()),
	_meta: ne
}).loose();
const ue = ce.extend({ tools: Fc.array(le) });
const de = Fc.object({
	type: Fc.literal(`text`),
	text: Fc.string()
}).loose();
const fe = Fc.object({
	type: Fc.literal(`image`),
	data: Fc.base64(),
	mimeType: Fc.string()
}).loose();
const pe = Fc.object({
	uri: Fc.string(),
	name: Fc.string(),
	title: Fc.optional(Fc.string()),
	description: Fc.optional(Fc.string()),
	mimeType: Fc.optional(Fc.string()),
	size: Fc.optional(Fc.number())
}).loose();
const me = ce.extend({ resources: Fc.array(pe) });
const he = Fc.object({
	uri: Fc.string(),
	name: Fc.optional(Fc.string()),
	title: Fc.optional(Fc.string()),
	mimeType: Fc.optional(Fc.string())
}).loose();
const ge = he.extend({ text: Fc.string() });
const _e = he.extend({ blob: Fc.base64() });
const ve = Fc.object({
	type: Fc.literal(`resource`),
	resource: Fc.union([ge, _e])
}).loose();
const ye = Fc.object({
	type: Fc.literal(`resource_link`),
	uri: Fc.string(),
	name: Fc.string(),
	description: Fc.optional(Fc.string()),
	mimeType: Fc.optional(Fc.string())
}).loose();
const be = Fc.object({ type: Fc.string() }).loose().refine((e) => ![
	`text`,
	`image`,
	`resource`,
	`resource_link`
].includes(e.type), { message: `Known content types must match their schema` });
const xe = A.extend({
	content: Fc.array(Fc.union([
		de,
		fe,
		ve,
		ye,
		be
	])),
	structuredContent: Fc.optional(Fc.unknown()),
	isError: Fc.boolean().default(!1).optional()
});
const Se = A.extend({
	content: Fc.never().optional(),
	structuredContent: Fc.json(),
	isError: Fc.boolean().default(!1).optional()
}).transform((e) => ({
	...e,
	content: [{
		type: `text`,
		text: JSON.stringify(e.structuredContent)
	}]
})).pipe(xe);
const Ce = xe.or(Se).or(A.extend({ toolResult: Fc.unknown().nonoptional() }));
const we = Fc.object({
	uriTemplate: Fc.string(),
	name: Fc.string(),
	title: Fc.optional(Fc.string()),
	description: Fc.optional(Fc.string()),
	mimeType: Fc.optional(Fc.string())
}).loose();
const Te = A.extend({ resourceTemplates: Fc.array(we) });
const Ee = A.extend({ contents: Fc.array(Fc.union([ge, _e])) });
const De = Fc.object({
	type: Fc.literal(`ref/prompt`),
	name: Fc.string()
}).loose();
const Oe = Fc.object({
	type: Fc.literal(`ref/resource`),
	uri: Fc.string()
}).loose();
const ke = Fc.object({
	name: Fc.string(),
	value: Fc.string()
}).loose();
k.extend({
	ref: Fc.union([De, Oe]),
	argument: ke,
	context: Fc.optional(Fc.object({ arguments: Fc.record(Fc.string(), Fc.string()) }).loose())
});
const Ae = A.extend({ completion: Fc.object({
	values: Fc.array(Fc.string()).max(100),
	total: Fc.optional(Fc.number().int()),
	hasMore: Fc.optional(Fc.boolean())
}).loose() });
const je = Fc.object({
	name: Fc.string(),
	description: Fc.optional(Fc.string()),
	required: Fc.optional(Fc.boolean())
}).loose();
const Me = Fc.object({
	name: Fc.string(),
	title: Fc.optional(Fc.string()),
	description: Fc.optional(Fc.string()),
	arguments: Fc.optional(Fc.array(je))
}).loose();
const Ne = ce.extend({ prompts: Fc.array(Me) });
const Pe = Fc.object({
	role: Fc.union([Fc.literal(`user`), Fc.literal(`assistant`)]),
	content: Fc.union([
		de,
		fe,
		ve,
		ye
	])
}).loose();
const Fe = A.extend({
	description: Fc.optional(Fc.string()),
	messages: Fc.array(Pe)
});
const Ie = k.extend({
	message: Fc.string(),
	requestedSchema: Fc.unknown()
});
const M = j.extend({
	method: Fc.literal(`elicitation/create`),
	params: Ie
});
const N = A.extend({
	action: Fc.union([
		Fc.literal(`accept`),
		Fc.literal(`decline`),
		Fc.literal(`cancel`)
	]),
	content: Fc.optional(Fc.record(Fc.string(), Fc.unknown()))
});
const Le = A.extend({
	resultType: Fc.literal(`input_required`),
	inputRequests: Fc.record(Fc.string(), j).optional(),
	requestState: Fc.string().optional()
}).refine((e) => e.inputRequests !== void 0 || e.requestState !== void 0, { message: `input_required must include inputRequests or requestState` });
const Re = M.extend({ params: Ie.extend({
	mode: Fc.literal(`form`).optional(),
	requestedSchema: Fc.looseObject({ type: Fc.literal(`object`) })
}) });
const ze = Fc.object({
	jsonrpc: Fc.literal(`2.0`),
	id: Fc.union([Fc.string(), Fc.number().int()])
}).merge(j).strict();
const Be = Fc.object({
	jsonrpc: Fc.literal(`2.0`),
	id: Fc.union([Fc.string(), Fc.number().int()]),
	result: A
}).strict();
const Ve = Fc.object({
	jsonrpc: Fc.literal(`2.0`),
	id: Fc.optional(Fc.union([Fc.string(), Fc.number().int()])),
	error: Fc.object({
		code: Fc.number().int(),
		message: Fc.string(),
		data: Fc.optional(Fc.unknown())
	})
}).strict();
const He = Fc.object({ jsonrpc: Fc.literal(`2.0`) }).merge(Fc.object({
	method: Fc.string(),
	params: Fc.optional(k)
})).strict();
const Ue = Fc.union([
	ze,
	He,
	Be,
	Ve
]);
function P(e) {
	return Ue.parse(e);
}
async function F(e) {
	return P(await X$1({ text: e }));
}
const We = `vercel.ai.error.AI_MCPClientError`;
const Ge = Symbol.for(We);
var I = class extends o {
	constructor({ name: e = `MCPClientError`, message: t, cause: n, data: r, code: i, statusCode: a, url: o, responseBody: s }) {
		super({
			name: e,
			message: t,
			cause: n
		}), this[Ge] = !0, this.data = r, this.code = i, this.statusCode = a, this.url = o, this.responseBody = s;
	}
	static isInstance(e) {
		return o.hasMarker(e, We);
	}
};
function Ke() {
	return `whsec_${j$1(crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(32)))}`;
}
function qe(e) {
	let t = e.slice(6);
	if (!e.startsWith(`whsec_`) || !/^[A-Za-z0-9+/]+={0,2}$/.test(t)) throw new I({ message: `Invalid MCP event signing secret` });
	let n = et$1(t);
	if (n.length < 24 || n.length > 64) throw new I({ message: `MCP event signing secrets must contain 24–64 random bytes` });
	return n;
}
const Ye = Fc.union([Fc.boolean(), Fc.record(Fc.string(), Fc.unknown())]);
const Xe = Fc.looseObject({
	name: Fc.string().min(1),
	description: Fc.string().nullish(),
	delivery: Fc.array(Fc.enum([
		`webhook`,
		`poll`,
		`push`
	])).min(1),
	inputSchema: Ye,
	payloadSchema: Ye
});
const Ze = A.extend({
	events: Fc.array(Xe),
	nextCursor: Fc.string().nullish()
});
const Qe = A.extend({
	id: Fc.string().min(1),
	refreshBefore: Fc.iso.datetime({ offset: !0 }).nullable(),
	cursor: Fc.string().nullish().transform((e) => e ?? null),
	truncated: Fc.boolean()
});
Fc.looseObject({
	eventId: Fc.string().min(1),
	name: Fc.string().min(1),
	timestamp: Fc.iso.datetime({ offset: !0 }),
	data: Fc.record(Fc.string(), Fc.unknown()),
	cursor: Fc.string().nullish()
});
Fc.discriminatedUnion(`type`, [Fc.looseObject({
	type: Fc.literal(`gap`),
	cursor: Fc.string()
}), Fc.looseObject({
	type: Fc.literal(`terminated`),
	error: Fc.looseObject({
		code: Fc.number().int(),
		message: Fc.string(),
		data: Fc.unknown().nullish()
	})
})]).transform((e) => e.type === `gap` ? {
	...e,
	truncated: !0
} : e);
const tt = `mcp_event_subscription`;
function nt({ request: e, store: t, validateArguments: n }) {
	function r() {
		if (!t) throw new I({ message: `Configure experimental_events.store to manage direct event subscriptions` });
		return t;
	}
	async function i({ id: e, key: t }) {
		let n = r(), i = e === void 0 ? await n.get(t) : await n.getById(e);
		if (!i) throw new I({ message: `Unknown MCP event subscription: ${e ?? t}` });
		return i;
	}
	async function a(t, n) {
		let i = await e({
			request: {
				method: `events/subscribe`,
				params: {
					name: t.name,
					arguments: t.arguments,
					delivery: t.delivery,
					cursor: t.cursor,
					...t.ttlMs === void 0 ? {} : { ttlMs: t.ttlMs },
					...t.maxAgeMs === void 0 ? {} : { maxAgeMs: t.maxAgeMs }
				}
			},
			resultSchema: Qe,
			options: n
		});
		return await r().update(t.key, {
			id: i.id,
			refreshBefore: i.refreshBefore,
			cursor: i.cursor,
			truncated: i.truncated,
			status: `active`
		}), i;
	}
	let o = {
		list({ params: t, options: n } = {}) {
			return e({
				request: {
					method: `events/list`,
					params: t
				},
				resultSchema: Ze,
				options: n
			});
		},
		async subscribe({ name: e, arguments: t = {}, delivery: i, cursor: s = null, ttlMs: c, maxAgeMs: l, options: u }) {
			let d = r(), f = new URL(i.url), p = i.allowInsecureLocalhost === !0 && f.protocol === `http:` && (f.hostname === `127.0.0.1` || f.hostname === `[::1]`);
			if (f.protocol !== `https:` && !p || f.username || f.password || f.hash) throw new I({ message: `MCP event callback URLs must use HTTPS without credentials or fragments` });
			if (i.mode !== `webhook`) throw new I({ message: `Only webhook event delivery is supported` });
			if (c != null && (!Number.isSafeInteger(c) || c <= 0) || l != null && (!Number.isSafeInteger(l) || l < 0)) throw new I({ message: `Invalid MCP event subscription lifetime or replay age` });
			let m, h = /* @__PURE__ */ new Set(), g;
			do {
				let t = await o.list({
					params: { cursor: m },
					options: u
				});
				if (g = t.events.find((t) => t.name === e), g) break;
				if (m = t.nextCursor ?? void 0, m != null) {
					if (h.has(m)) throw new I({ message: `Repeated MCP events pagination cursor` });
					h.add(m);
				}
			} while (m != null);
			if (!g) throw new I({ message: `Unknown MCP event: ${e}` });
			if (!g.delivery.includes(`webhook`)) throw new I({ message: `MCP event ${e} does not support webhook delivery` });
			await n?.({
				definition: g,
				arguments: t
			});
			let _ = i.secret ?? Ke();
			qe(_);
			let v = crypto.randomUUID();
			f.searchParams.set(tt, v);
			let y = {
				key: v,
				name: e,
				arguments: structuredClone(t),
				definition: g,
				delivery: {
					mode: `webhook`,
					url: f.href,
					secret: _
				},
				cursor: s,
				truncated: !1,
				ttlMs: c,
				maxAgeMs: l,
				status: `pending`
			};
			return await d.set(y), a(y, u);
		},
		async refresh(e) {
			let t = await i(e);
			return await r().update(t.key, { status: `pending` }), a(t, e.options);
		},
		async unsubscribe(t) {
			let n = await i(t);
			await e({
				request: {
					method: `events/unsubscribe`,
					params: {
						name: n.name,
						arguments: n.arguments,
						delivery: {
							mode: `webhook`,
							url: n.delivery.url
						}
					}
				},
				resultSchema: A,
				options: t.options
			}), await r().delete(n.key);
		}
	};
	return o;
}
function rt(e) {
	if (e != null && (typeof e == `object` || typeof e == `function`) && `then` in e && typeof e.then == `function`) throw Promise.resolve(e).catch(() => {}), new I({ message: `experimental_events.adapter.createAdapter() must return operations synchronously. Promise and thenable results are not supported.` });
	if (typeof e != `object` || !e || !(`subscribe` in e) || typeof e.subscribe != `function` || !(`getSubscription` in e) || typeof e.getSubscription != `function` || !(`listSubscriptions` in e) || typeof e.listSubscriptions != `function` || !(`unsubscribe` in e) || typeof e.unsubscribe != `function`) throw new I({ message: `experimental_events.adapter.createAdapter() must return an object implementing subscribe, getSubscription, listSubscriptions, and unsubscribe.` });
}
function it(e, t) {
	return {
		list: t,
		subscribe: (t) => e.subscribe(t),
		getSubscription: (t) => e.getSubscription(t),
		listSubscriptions: (t) => e.listSubscriptions(t),
		unsubscribe: (t) => e.unsubscribe(t)
	};
}
const at = `2.0.99`;
const L = Fc.string().url().superRefine((e, t) => {
	if (!URL.canParse(e)) return t.addIssue({
		code: Fc.ZodIssueCode.custom,
		message: `URL must be parseable`,
		fatal: !0
	}), Fc.NEVER;
}).refine((e) => {
	let t = new URL(e);
	return t.protocol !== `javascript:` && t.protocol !== `data:` && t.protocol !== `vbscript:`;
}, { message: `URL cannot use javascript:, data:, or vbscript: scheme` });
const ot = Fc.object({
	access_token: Fc.string(),
	id_token: Fc.string().optional(),
	token_type: Fc.string(),
	expires_in: Fc.number().optional(),
	scope: Fc.string().optional(),
	refresh_token: Fc.string().optional(),
	issuer: L.optional(),
	authorization_server: L.optional(),
	token_endpoint: L.optional()
}).strip();
const st = Fc.looseObject({
	resource: Fc.string().url(),
	authorization_servers: Fc.array(L).optional(),
	jwks_uri: Fc.string().url().optional(),
	scopes_supported: Fc.array(Fc.string()).optional(),
	bearer_methods_supported: Fc.array(Fc.string()).optional(),
	resource_signing_alg_values_supported: Fc.array(Fc.string()).optional(),
	resource_name: Fc.string().optional(),
	resource_documentation: Fc.string().optional(),
	resource_policy_uri: Fc.string().url().optional(),
	resource_tos_uri: Fc.string().url().optional(),
	tls_client_certificate_bound_access_tokens: Fc.boolean().optional(),
	authorization_details_types_supported: Fc.array(Fc.string()).optional(),
	dpop_signing_alg_values_supported: Fc.array(Fc.string()).optional(),
	dpop_bound_access_tokens_required: Fc.boolean().optional()
});
const ct = Fc.looseObject({
	issuer: Fc.string(),
	authorization_endpoint: L,
	token_endpoint: L,
	registration_endpoint: L.optional(),
	authorization_response_iss_parameter_supported: Fc.boolean().optional(),
	client_id_metadata_document_supported: Fc.boolean().optional(),
	scopes_supported: Fc.array(Fc.string()).optional(),
	response_types_supported: Fc.array(Fc.string()),
	grant_types_supported: Fc.array(Fc.string()).optional(),
	code_challenge_methods_supported: Fc.array(Fc.string()).optional(),
	token_endpoint_auth_methods_supported: Fc.array(Fc.string()).optional(),
	token_endpoint_auth_signing_alg_values_supported: Fc.array(Fc.string()).optional()
});
const lt = Fc.looseObject({
	issuer: Fc.string(),
	authorization_endpoint: L,
	token_endpoint: L,
	userinfo_endpoint: L.optional(),
	jwks_uri: L,
	registration_endpoint: L.optional(),
	authorization_response_iss_parameter_supported: Fc.boolean().optional(),
	client_id_metadata_document_supported: Fc.boolean().optional(),
	scopes_supported: Fc.array(Fc.string()).optional(),
	response_types_supported: Fc.array(Fc.string()),
	grant_types_supported: Fc.array(Fc.string()).optional(),
	subject_types_supported: Fc.array(Fc.string()),
	id_token_signing_alg_values_supported: Fc.array(Fc.string()),
	claims_supported: Fc.array(Fc.string()).optional(),
	token_endpoint_auth_methods_supported: Fc.array(Fc.string()).optional()
}).merge(ct.pick({ code_challenge_methods_supported: !0 }));
const ut = Fc.object({
	client_id: Fc.string(),
	client_secret: Fc.string().optional(),
	client_id_issued_at: Fc.number().optional(),
	client_secret_expires_at: Fc.number().optional(),
	issuer: L.optional(),
	authorization_server: L.optional(),
	token_endpoint: L.optional()
}).strip();
const dt = Fc.object({
	redirect_uris: Fc.array(L),
	application_type: Fc.union([Fc.literal(`native`), Fc.literal(`web`)]).optional(),
	token_endpoint_auth_method: Fc.string().optional(),
	grant_types: Fc.array(Fc.string()).optional(),
	response_types: Fc.array(Fc.string()).optional(),
	client_name: Fc.string().optional(),
	client_uri: L.optional(),
	logo_uri: L.optional(),
	scope: Fc.string().optional(),
	contacts: Fc.array(Fc.string()).optional(),
	tos_uri: L.optional(),
	policy_uri: Fc.string().optional(),
	jwks_uri: L.optional(),
	jwks: Fc.any().optional(),
	software_id: Fc.string().optional(),
	software_version: Fc.string().optional(),
	software_statement: Fc.string().optional()
}).strip();
const ft = Fc.object({
	error: Fc.string(),
	error_description: Fc.string().optional(),
	error_uri: Fc.string().optional()
});
const pt = dt.merge(ut);
const mt = `vercel.ai.error.AI_MCPClientOAuthError`;
const ht = Symbol.for(mt);
var R = class extends o {
	constructor({ name: e = `MCPClientOAuthError`, message: t, cause: n }) {
		super({
			name: e,
			message: t,
			cause: n
		}), this[ht] = !0;
	}
	static isInstance(e) {
		return o.hasMarker(e, mt);
	}
};
var z = class extends R {
	static {
		this.errorCode = `server_error`;
	}
};
var gt = class extends R {
	static {
		this.errorCode = `invalid_client`;
	}
};
var _t = class extends R {
	static {
		this.errorCode = `invalid_grant`;
	}
};
var B = class extends R {
	static {
		this.errorCode = `unauthorized_client`;
	}
};
const vt = `vercel.ai.error.AI_AuthorizationServerMismatchError`;
const yt = Symbol.for(vt);
var V = class extends R {
	static {
		this.errorCode = `authorization_server_mismatch`;
	}
	constructor({ message: e, cause: t }) {
		super({
			name: `AuthorizationServerMismatchError`,
			message: e,
			cause: t
		}), this[yt] = !0;
	}
	static isInstance(e) {
		return o.hasMarker(e, vt);
	}
};
const bt = {
	[z.errorCode]: z,
	[gt.errorCode]: gt,
	[_t.errorCode]: _t,
	[B.errorCode]: B
};
function xt(e) {
	let t = typeof e == `string` ? new URL(e) : new URL(e.href);
	return t.hash = ``, t;
}
function St(e) {
	let t = e.href;
	return e.pathname === `/` && t.endsWith(`/`) ? t.slice(0, -1) : t;
}
function Ct({ requestedResource: e, configuredResource: t }) {
	let n = typeof e == `string` ? new URL(e) : new URL(e.href), r = typeof t == `string` ? new URL(t) : new URL(t.href);
	if (n.origin !== r.origin || n.pathname.length < r.pathname.length) return !1;
	let i = n.pathname.endsWith(`/`) ? n.pathname : n.pathname + `/`, a = r.pathname.endsWith(`/`) ? r.pathname : r.pathname + `/`;
	return i.startsWith(a);
}
var H = class extends Error {
	constructor(e = `Unauthorized`) {
		super(e), this.name = `UnauthorizedError`;
	}
};
function U(e) {
	return new URL(e).href;
}
function W(e) {
	let t = e.toLowerCase().replace(/\.+$/, ``);
	return t === `localhost` || t.endsWith(`.localhost`) || t === `127.0.0.1` || t === `[::1]` || t === `::1`;
}
function G(e, { allowLoopback: t = !1 } = {}) {
	if (!t || e.protocol !== `http:` && e.protocol !== `https:` || !W(e.hostname)) try {
		Vt$1(e.href);
	} catch (t) {
		throw new R({
			message: `OAuth endpoint URL is not allowed: ${e.href}`,
			cause: t
		});
	}
}
function wt(e) {
	let t = new URL(e);
	return W(t.hostname) ? t.origin : void 0;
}
function Tt({ callbackIssuer: e, expectedIssuer: t }) {
	if (e != null && e !== t) throw new R({ message: `OAuth authorization response issuer ${e} does not match expected issuer ${t}` });
}
function Et(e, t) {
	return {
		issuer: t?.issuer ?? String(e),
		authorizationServerUrl: U(e),
		tokenEndpoint: U(t?.token_endpoint ? new URL(t.token_endpoint) : new URL(`/token`, e))
	};
}
function Dt(e, t) {
	return {
		...e,
		issuer: t.issuer,
		authorization_server: t.authorizationServerUrl,
		token_endpoint: t.tokenEndpoint
	};
}
function Ot(e, t) {
	return {
		...e,
		issuer: t.issuer,
		authorization_server: t.authorizationServerUrl,
		token_endpoint: t.tokenEndpoint
	};
}
function K(e) {
	if (e?.authorization_server && e.token_endpoint) return {
		issuer: e.issuer,
		authorizationServerUrl: U(e.authorization_server),
		tokenEndpoint: U(e.token_endpoint)
	};
}
async function q({ provider: e, clientInformation: t, tokens: n }) {
	let r = K(n);
	if (r) return r;
	let i = await e.authorizationServerInformation?.();
	return i ? {
		issuer: i.issuer,
		authorizationServerUrl: U(i.authorizationServerUrl),
		tokenEndpoint: U(i.tokenEndpoint)
	} : K(t);
}
async function kt({ provider: e, clientInformation: t, authorizationServerInformation: n }) {
	return e.saveAuthorizationServerInformation ? (await e.saveAuthorizationServerInformation(n), !0) : e.saveClientInformation ? (await e.saveClientInformation(Ot(t, n)), !0) : !1;
}
function At(e, t) {
	if (!t) return;
	let n = new URL(e).origin;
	if (t.origin !== n) throw new R({ message: `OAuth protected resource metadata URL ${t.href} must have the same origin as the MCP server URL ${n}` });
}
function J({ storedAuthorizationServerInformation: e, currentAuthorizationServerInformation: t }) {
	if (e.issuer != null && t.issuer != null && e.issuer !== t.issuer || e.authorizationServerUrl !== t.authorizationServerUrl || e.tokenEndpoint !== t.tokenEndpoint) throw new V({ message: `OAuth authorization server metadata does not match the metadata that issued the stored credentials` });
}
function Y(e) {
	let t = e.headers.get(`www-authenticate`) ?? e.headers.get(`WWW-Authenticate`);
	if (!t) return {};
	let [n, r] = t.split(` `);
	if (n.toLowerCase() !== `bearer` || !r) return {};
	let i = t.match(/(?:^|[,\s])resource_metadata="([^"]*)"/i), a = t.match(/(?:^|[,\s])scope="([^"]*)"/i)?.[1], o;
	try {
		o = i ? new URL(i[1]) : void 0;
	} catch {}
	return {
		resourceMetadataUrl: o,
		scope: a
	};
}
function jt({ scope: e, resourceMetadata: t, clientMetadata: n }) {
	return e || t?.scopes_supported?.join(` `) || n.scope;
}
function Mt(e, t = ``, n = {}) {
	return t.endsWith(`/`) && (t = t.slice(0, -1)), n.prependPathname ? `${t}/.well-known/${e}` : `/.well-known/${e}${t}`;
}
async function Nt(e, t, n = fetch, i) {
	try {
		return await Xt$1({
			url: e.href,
			fetch: async (e, r) => qt$1({
				url: e,
				init: {
					...r,
					headers: new Headers(r?.headers).has(`MCP-Protocol-Version`) ? t : void 0
				},
				fetch: n,
				trustedOrigin: i,
				redirect: `manual`,
				requireDnsValidation: !0
			}),
			headers: t,
			trustedOrigin: i,
			untrustedFirstHopHeaders: [`mcp-protocol-version`]
		});
	} catch (r) {
		if (r instanceof TypeError) return t ? Nt(e, void 0, n, i) : void 0;
		throw r;
	}
}
async function Pt(e, t, n = fetch, r) {
	return await Nt(e, { "MCP-Protocol-Version": t }, n, r);
}
function Ft(e, t) {
	return !e || e.status >= 400 && e.status < 500 && t !== `/`;
}
async function It(e, t, n, r) {
	let i = new URL(e), a = r?.protocolVersion ?? `2026-07-28`, o;
	if (r?.metadataUrl) o = new URL(r.metadataUrl);
	else {
		let e = Mt(t, i.pathname);
		o = new URL(e, r?.metadataServerUrl ?? i), o.search = i.search;
	}
	let s = await Pt(o, a, n, r?.trustedOrigin);
	return !r?.metadataUrl && Ft(s, i.pathname) && (s = await Pt(new URL(`/.well-known/${t}`, i), a, n, r?.trustedOrigin)), s;
}
async function Lt(e, t, n = fetch) {
	let r = await It(e, `oauth-protected-resource`, n, {
		protocolVersion: t?.protocolVersion,
		metadataUrl: t?.resourceMetadataUrl,
		trustedOrigin: new URL(e).origin
	});
	if (!r || r.status === 404) throw Error(`Resource server does not implement OAuth 2.0 Protected Resource Metadata.`);
	if (!r.ok) throw Error(`HTTP ${r.status} trying to load well-known OAuth protected resource metadata.`);
	return st.parse(await r.json());
}
function Rt(e) {
	let t = typeof e == `string` ? new URL(e) : e, n = t.pathname !== `/`, r = t.origin, i = [];
	if (!n) return i.push({
		url: new URL(`/.well-known/oauth-authorization-server`, t.origin),
		type: `oauth`,
		expectedIssuer: r
	}), i.push({
		url: new URL(`/.well-known/openid-configuration`, t.origin),
		type: `oidc`,
		expectedIssuer: r
	}), i;
	let a = t.pathname;
	a.endsWith(`/`) && (a = a.slice(0, -1));
	let o = `${t.origin}${a}`;
	i.push({
		url: new URL(`/.well-known/oauth-authorization-server${a}`, t.origin),
		type: `oauth`,
		expectedIssuer: o
	}), i.push({
		url: new URL(`/.well-known/oauth-authorization-server`, t.origin),
		type: `oauth`,
		expectedIssuer: r
	}), i.push({
		url: new URL(`/.well-known/openid-configuration${a}`, t.origin),
		type: `oidc`,
		expectedIssuer: o
	});
	let s = new URL(t.origin);
	return s.pathname = `${a}/.well-known/openid-configuration`, i.push({
		url: s,
		type: `oidc`,
		expectedIssuer: o
	}), i;
}
function zt(e, t) {
	if (!(e.issuer === t || t === new URL(t).origin && e.issuer === `${t}/`)) throw new R({ message: `OAuth authorization server metadata issuer ${e.issuer} does not match expected issuer ${t}` });
}
async function Bt(e, { fetchFn: t = fetch, protocolVersion: n = D, trustedOrigin: r } = {}) {
	let i = { "MCP-Protocol-Version": n }, a = new URL(e).origin, o = Rt(e);
	if (o.some(({ url: e }) => e.origin !== a)) throw new R({ message: `OAuth discovery URL changed authorization-server origin` });
	for (let { url: e, type: n, expectedIssuer: a } of o) {
		let o = await Nt(e, i, t, r);
		if (o) {
			if (!o.ok) {
				if (o.status >= 400 && o.status < 500) continue;
				throw Error(`HTTP ${o.status} trying to load ${n === `oauth` ? `OAuth` : `OpenID provider`} metadata from ${e}`);
			}
			if (n === `oauth`) {
				let e = ct.parse(await o.json());
				return zt(e, a), e;
			}
			{
				let t = lt.parse(await o.json());
				if (zt(t, a), !t.code_challenge_methods_supported?.includes(`S256`)) throw Error(`Incompatible OIDC provider at ${e}: does not support S256 code challenge method required by MCP specification`);
				return t;
			}
		}
	}
}
async function Vt(e, { metadata: t, clientInformation: n, redirectUrl: r, scope: i, state: a, resource: o }) {
	let s = `code`, c = `S256`, l;
	if (t) {
		if (l = new URL(t.authorization_endpoint), !t.response_types_supported.includes(s)) throw Error(`Incompatible auth server: does not support response type ${s}`);
		if (!t.code_challenge_methods_supported || !t.code_challenge_methods_supported.includes(c)) throw Error(`Incompatible auth server: does not support code challenge method ${c}`);
	} else l = new URL(`/authorize`, e);
	let u = await ee(), d = u.code_verifier, f = u.code_challenge;
	return l.searchParams.set(`response_type`, s), l.searchParams.set(`client_id`, n.client_id), l.searchParams.set(`code_challenge`, f), l.searchParams.set(`code_challenge_method`, c), l.searchParams.set(`redirect_uri`, String(r)), a && l.searchParams.set(`state`, a), i && l.searchParams.set(`scope`, i), i?.includes(`offline_access`) && l.searchParams.append(`prompt`, `consent`), o && l.searchParams.set(`resource`, St(o)), {
		authorizationUrl: l,
		codeVerifier: d
	};
}
function Ht(e, t) {
	let n = e.client_secret !== void 0;
	return t.length === 0 ? n ? `client_secret_post` : `none` : n && t.includes(`client_secret_basic`) ? `client_secret_basic` : n && t.includes(`client_secret_post`) ? `client_secret_post` : t.includes(`none`) ? `none` : n ? `client_secret_post` : `none`;
}
function Ut(e, t, n, r) {
	let { client_id: i, client_secret: a } = t;
	switch (e) {
		case `client_secret_basic`:
			Wt(i, a, n);
			return;
		case `client_secret_post`:
			Gt(i, a, r);
			return;
		case `none`:
			Kt(i, r);
			return;
		default: throw Error(`Unsupported client authentication method: ${e}`);
	}
}
function Wt(e, t, n) {
	if (!t) throw Error(`client_secret_basic authentication requires a client_secret`);
	let r = btoa(`${e}:${t}`);
	n.set(`Authorization`, `Basic ${r}`);
}
function Gt(e, t, n) {
	n.set(`client_id`, e), t && n.set(`client_secret`, t);
}
function Kt(e, t) {
	t.set(`client_id`, e);
}
async function qt(e) {
	let t = e instanceof Response ? e.status : void 0, n = e instanceof Response ? await e.text() : e;
	try {
		let { error: e, error_description: t, error_uri: r } = ft.parse(await X$1({ text: n }));
		return new (bt[e] || z)({
			message: t || ``,
			cause: r
		});
	} catch (e) {
		return new z({ message: `${t ? `HTTP ${t}: ` : ``}Invalid OAuth error response: ${e}. Raw body: ${n}` });
	}
}
async function Jt(e, { metadata: t, clientInformation: n, authorizationCode: r, codeVerifier: i, redirectUri: o, resource: s, addClientAuthentication: c, fetchFn: l, trustedOrigin: u = wt(e) }) {
	let d = `authorization_code`, f = t?.token_endpoint ? new URL(t.token_endpoint) : new URL(`/token`, e);
	if (G(f, { allowLoopback: f.origin === u }), t?.grant_types_supported && !t.grant_types_supported.includes(d)) throw Error(`Incompatible auth server: does not support grant type ${d}`);
	let p = new Headers({
		"Content-Type": `application/x-www-form-urlencoded`,
		Accept: `application/json`
	}), m = new URLSearchParams({
		grant_type: d,
		code: r,
		code_verifier: i,
		redirect_uri: String(o)
	});
	c ? await c(p, m, e, t) : Ut(Ht(n, t?.token_endpoint_auth_methods_supported ?? []), n, p, m), s && m.set(`resource`, St(s));
	let h = await qt$1({
		url: f,
		init: {
			method: `POST`,
			headers: p,
			body: m
		},
		fetch: l,
		trustedOrigin: u,
		requireDnsValidation: !0
	});
	if (!h.ok) throw await qt(h);
	return ot.parse(await h.json());
}
async function Yt(e, { metadata: t, clientInformation: n, refreshToken: r, resource: i, addClientAuthentication: o, fetchFn: s, trustedOrigin: c = wt(e) }) {
	let l = `refresh_token`, u;
	if (t) {
		if (u = new URL(t.token_endpoint), t.grant_types_supported && !t.grant_types_supported.includes(l)) throw Error(`Incompatible auth server: does not support grant type ${l}`);
	} else u = new URL(`/token`, e);
	G(u, { allowLoopback: u.origin === c });
	let d = new Headers({
		"Content-Type": `application/x-www-form-urlencoded`,
		Accept: `application/json`
	}), f = new URLSearchParams({
		grant_type: l,
		refresh_token: r
	});
	o ? await o(d, f, e, t) : Ut(Ht(n, t?.token_endpoint_auth_methods_supported ?? []), n, d, f), i && f.set(`resource`, St(i));
	let p = await qt$1({
		url: u,
		init: {
			method: `POST`,
			headers: d,
			body: f
		},
		fetch: s,
		trustedOrigin: c,
		requireDnsValidation: !0
	});
	if (!p.ok) throw await qt(p);
	return ot.parse({
		refresh_token: r,
		...await p.json()
	});
}
async function Xt(e, { metadata: t, clientMetadata: n, fetchFn: r, trustedOrigin: i = wt(e) }) {
	let o;
	if (t) {
		if (!t.registration_endpoint) throw Error(`Incompatible auth server: does not support dynamic client registration`);
		o = new URL(t.registration_endpoint);
	} else o = new URL(`/register`, e);
	G(o, { allowLoopback: o.origin === i });
	let s = n.application_type ?? Zt(n.redirect_uris), c = await qt$1({
		url: o,
		init: {
			method: `POST`,
			headers: { "Content-Type": `application/json` },
			body: JSON.stringify({
				...n,
				application_type: s
			})
		},
		fetch: r,
		trustedOrigin: i,
		requireDnsValidation: !0
	});
	if (!c.ok) throw await qt(c);
	return pt.parse(await c.json());
}
function Zt(e) {
	return e.every((e) => {
		let t = new URL(e);
		return (t.protocol === `http:` || t.protocol === `https:`) && W(t.hostname) || t.protocol !== `http:` && t.protocol !== `https:`;
	}) ? `native` : `web`;
}
async function Qt(e, t) {
	let n = {};
	try {
		return await en(e, t, n);
	} catch (r) {
		if (r instanceof gt || r instanceof B) {
			if (t.authorizationCode !== void 0 || !await e.isClientInformationDynamicallyRegistered?.()) throw r;
			return await e.invalidateCredentials?.(`all`), await en(e, t);
		}
		if (r instanceof _t && n.tokens) {
			let r = K(n.tokens);
			return await e.invalidateCredentials?.(`tokens`, { tokens: n.tokens }), await en(e, t, void 0, r);
		}
		throw r;
	}
}
async function $t(e, t, n) {
	let r = xt(e);
	if (t.validateResourceURL) return await t.validateResourceURL(r, n?.resource) ?? r;
	if (!n) return r;
	if (!Ct({
		requestedResource: r,
		configuredResource: n.resource
	})) throw Error(`Protected resource ${n.resource} does not match expected ${r} (or origin)`);
	return new URL(n.resource);
}
async function en(e, { serverUrl: t, authorizationCode: n, callbackState: r, callbackIssuer: i, scope: a, resourceMetadataUrl: o, fetchFn: s }, c, l) {
	let u, d, f, p;
	At(t, o);
	try {
		u = await Lt(t, { resourceMetadataUrl: o }, s), u.authorization_servers && u.authorization_servers.length > 0 && (d = u.authorization_servers[0]);
	} catch {}
	n !== void 0 && (f = await Promise.resolve(e.clientInformation()), f && (p = await q({
		provider: e,
		clientInformation: f
	}))), d ||= p?.authorizationServerUrl ?? t;
	let m = new URL(t), h = new URL(d), g = m.origin, _ = h.origin, v = _ === g || W(m.hostname) && W(h.hostname) ? _ : void 0;
	v || G(new URL(d));
	let y = await $t(t, e, u);
	await e.validateAuthorizationServerURL?.(t, d);
	let b = await Bt(d, {
		fetchFn: s,
		trustedOrigin: v
	}), x = Et(d, b);
	l && J({
		storedAuthorizationServerInformation: l,
		currentAuthorizationServerInformation: x
	});
	let S = e.clientMetadata, C = jt({
		scope: a,
		resourceMetadata: u,
		clientMetadata: S
	});
	n === void 0 && (f = await Promise.resolve(e.clientInformation()));
	let w = n === void 0 ? await e.tokens() : void 0;
	if (f) {
		if (f.issuer != null && f.issuer !== x.issuer) throw new V({ message: `OAuth authorization server does not match the issuer of the client credentials` });
		let t = K(f);
		t && J({
			storedAuthorizationServerInformation: t,
			currentAuthorizationServerInformation: x
		});
		let n = p ?? await q({
			provider: e,
			clientInformation: f,
			tokens: w
		}) ?? l;
		if (n && J({
			storedAuthorizationServerInformation: n,
			currentAuthorizationServerInformation: x
		}), (f.client_secret != null || e.addClientAuthentication) && f.issuer == null && !n) throw new V({ message: `OAuth client credentials must be bound to an authorization server: configure their issuer or store authorization server information` });
	}
	let T = w?.refresh_token ? await q({
		provider: e,
		clientInformation: f,
		tokens: w
	}) : void 0;
	if (w?.refresh_token) {
		if (T) J({
			storedAuthorizationServerInformation: T,
			currentAuthorizationServerInformation: x
		});
		else if (await e.invalidateCredentials?.(`tokens`, { tokens: { ...w } }), (await e.tokens())?.refresh_token) throw new R({ message: `Stored OAuth tokens without an authorization server binding must be cleared before starting authorization` });
	}
	if (!f) {
		if (n !== void 0) throw Error(`Existing OAuth client information is required when exchanging an authorization code`);
		if (!e.saveClientInformation) throw Error(`OAuth client information must be saveable for dynamic registration`);
		f = Ot(await Xt(d, {
			metadata: b,
			clientMetadata: {
				...S,
				scope: C
			},
			fetchFn: s,
			trustedOrigin: v
		}), x), await e.saveClientInformation(f);
	}
	if (n !== void 0) {
		if (e.storedState) {
			let t = await e.storedState();
			if (t !== void 0 && t !== r) throw Error(`OAuth state parameter mismatch - possible CSRF attack`);
		}
		let t = p ?? await q({
			provider: e,
			clientInformation: f
		});
		if (!t) throw new R({ message: `Stored OAuth authorization server metadata is required when exchanging an authorization code` });
		Tt({
			callbackIssuer: i,
			expectedIssuer: t.issuer ?? b?.issuer ?? String(d)
		}), J({
			storedAuthorizationServerInformation: t,
			currentAuthorizationServerInformation: x
		});
		let a = await e.codeVerifier(), o = await Jt(d, {
			metadata: b,
			clientInformation: f,
			authorizationCode: n,
			codeVerifier: a,
			redirectUri: e.redirectUrl,
			resource: y,
			addClientAuthentication: e.addClientAuthentication,
			fetchFn: s,
			trustedOrigin: v
		});
		return await e.saveTokens(Dt(o, x)), `AUTHORIZED`;
	}
	if (w?.refresh_token && T) try {
		c && (c.tokens = { ...w });
		let t = await Yt(d, {
			metadata: b,
			clientInformation: f,
			refreshToken: w.refresh_token,
			resource: y,
			addClientAuthentication: e.addClientAuthentication,
			fetchFn: s,
			trustedOrigin: v
		});
		return await e.saveTokens(Dt(t, x)), `AUTHORIZED`;
	} catch (e) {
		if (!(!(e instanceof R) || e instanceof z)) throw e;
	}
	let E = e.state ? await e.state() : void 0;
	E && e.saveState && await e.saveState(E);
	let { authorizationUrl: ee, codeVerifier: D } = await Vt(d, {
		metadata: b,
		clientInformation: f,
		state: E,
		redirectUrl: e.redirectUrl,
		scope: C,
		resource: y
	});
	if (!await kt({
		provider: e,
		clientInformation: f,
		authorizationServerInformation: x
	})) throw new R({ message: `OAuth authorization server metadata must be saveable before starting authorization` });
	return await e.saveCodeVerifier(D), await e.redirectToAuthorization(ee), `REDIRECT`;
}
function tn(e) {
	return e === void 0 || e === `message`;
}
var nn = class {
	constructor({ url: e, headers: t, authProvider: n, redirect: r = `error`, fetch: i }) {
		this.connected = !1, this.url = new URL(e), this.headers = t, this.authProvider = n, this.redirectMode = r, this.fetchFn = i ?? globalThis.fetch.bind(globalThis), this.customFetch = i;
	}
	setProtocolVersion(e) {
		this.protocolVersion = e;
	}
	async commonHeaders(e) {
		let n = {
			...this.headers,
			...e,
			"mcp-protocol-version": this.protocolVersion ?? `2025-11-25`
		};
		if (this.authProvider) {
			let e = await this.authProvider.tokens();
			e?.access_token && (n.Authorization = `Bearer ${e.access_token}`);
		}
		return L$1(n, `ai-sdk/${at}`, N$1());
	}
	authorizeOnce(e, t) {
		return this.authProvider ? (this.authPromise ||= Qt(this.authProvider, {
			serverUrl: this.url,
			resourceMetadataUrl: e,
			scope: t,
			fetchFn: this.customFetch
		}).finally(() => {
			this.authPromise = void 0;
		}), this.authPromise) : Promise.resolve(`REDIRECT`);
	}
	async accessTokenChanged(e) {
		let t = (await this.authProvider?.tokens())?.access_token;
		return t != null && e !== `Bearer ${t}`;
	}
	async start() {
		return new Promise((e, t) => {
			if (this.connected) return e();
			this.abortController = new AbortController();
			let n = async (r = !1) => {
				try {
					let i = await this.commonHeaders({ Accept: `text/event-stream` }), a = await this.fetchFn(this.url.href, {
						headers: i,
						signal: this.abortController?.signal,
						redirect: this.redirectMode
					});
					if (a.status === 401 && this.authProvider && !r) {
						let { resourceMetadataUrl: e, scope: r } = Y(a);
						this.resourceMetadataUrl = e;
						try {
							if (await this.authorizeOnce(this.resourceMetadataUrl, r) !== `AUTHORIZED`) {
								let e = new H();
								return this.onerror?.(e), t(e);
							}
						} catch (e) {
							return this.onerror?.(e), t(e);
						}
						return n(!0);
					}
					if (!a.ok || !a.body) {
						let e = await a.text().catch(() => null), n = `MCP SSE Transport Error: ${a.status} ${a.statusText}${e ? `: ${e}` : ``}`;
						a.status === 405 && (n += ". This server does not support SSE transport. Try using `http` transport instead");
						let r = new I({
							message: n,
							statusCode: a.status,
							url: this.url.href,
							responseBody: e ?? void 0
						});
						return this.onerror?.(r), t(r);
					}
					let o = a.body.pipeThrough(new TextDecoderStream()).pipeThrough(new Be$1()).getReader(), s = async () => {
						try {
							for (;;) {
								let { done: t, value: n } = await o.read();
								if (t) {
									if (this.abortController?.signal.aborted) return;
									throw this.connected ? (this.connected = !1, new I({ message: `MCP SSE Transport Error: Connection closed unexpectedly` })) : new I({ message: `MCP SSE Transport Error: Connection closed before endpoint event was received` });
								}
								let { event: r, data: i } = n;
								if (r === `endpoint`) {
									if (this.endpoint) continue;
									let t = new URL(i, this.url);
									if (t.origin !== this.url.origin) throw this.connected = !1, this.endpoint = void 0, this.sseConnection?.close(), this.abortController?.abort(), new I({ message: `MCP SSE Transport Error: Endpoint origin does not match connection origin: ${t.origin}` });
									this.endpoint = t, this.connected = !0, e();
								} else if (tn(r)) try {
									let e = await F(i);
									this.onmessage?.(e);
								} catch (e) {
									let t = new I({
										message: `MCP SSE Transport Error: Failed to parse message`,
										cause: e
									});
									this.onerror?.(t);
								}
							}
						} catch (e) {
							if (e instanceof Error && e.name === `AbortError`) return;
							this.onerror?.(e), t(e);
						}
					};
					this.sseConnection = { close: () => o.cancel() }, s();
				} catch (e) {
					if (e instanceof Error && e.name === `AbortError`) return;
					this.onerror?.(e), t(e);
				}
			};
			n();
		});
	}
	async close() {
		this.connected = !1, this.endpoint = void 0, this.sseConnection?.close(), this.abortController?.abort(), this.onclose?.();
	}
	async send(e, t) {
		if (t?.signal?.throwIfAborted(), !this.endpoint || !this.connected) throw new I({ message: `MCP SSE Transport Error: Not connected` });
		let n = this.endpoint, r = this.abortController?.signal, i = t?.signal == null ? r : r == null ? t.signal : AbortSignal.any([r, t.signal]), a = async (r = !1) => {
			try {
				let t = await this.commonHeaders({ "Content-Type": `application/json` }), o = {
					method: `POST`,
					headers: t,
					body: JSON.stringify(e),
					signal: i,
					redirect: this.redirectMode
				}, s = await this.fetchFn(n.href, o);
				if (s.status === 401 && this.authProvider && !r) {
					if (await this.accessTokenChanged(new Headers(t).get(`authorization`) ?? void 0)) return a(!0);
					let { resourceMetadataUrl: e, scope: n } = Y(s);
					if (this.resourceMetadataUrl = e, await this.authorizeOnce(this.resourceMetadataUrl, n) !== `AUTHORIZED`) throw new H();
					return a(!0);
				}
				if (!s.ok) {
					let e = await s.text().catch(() => null);
					throw new I({
						message: `MCP SSE Transport Error: POSTing to endpoint (HTTP ${s.status}): ${e}`,
						statusCode: s.status,
						url: n.href,
						responseBody: e ?? void 0
					});
				}
			} catch (e) {
				throw t?.signal?.aborted || this.onerror?.(e), e;
			}
		};
		await a();
	}
};
const rn = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;
const an = /^=\?base64\?.*\?=$/;
function on(e) {
	return [...e].every((e) => {
		let t = e.charCodeAt(0);
		return t === 9 || t >= 32 && t <= 126;
	}) && e.trim() === e && !an.test(e) ? e : `=?base64?${j$1(new TextEncoder().encode(e))}?=`;
}
function sn(e) {
	if (!sn$1(e)) return {
		success: !1,
		error: `inputSchema must be a JSON Schema object`
	};
	let t = [], n = /* @__PURE__ */ new Set(), r, i = (e, a, s) => {
		if (r == null && sn$1(e)) {
			if (`x-mcp-header` in e) {
				if (!s || a.length === 0) {
					r = `x-mcp-header is not on a statically reachable property`;
					return;
				}
				let i = e[`x-mcp-header`];
				if (typeof i != `string` || !rn.test(i)) {
					r = `x-mcp-header must be a non-empty HTTP token`;
					return;
				}
				let o = i.toLowerCase();
				if (n.has(o)) {
					r = `x-mcp-header value "${i}" is not unique`;
					return;
				}
				let c = e.type;
				if (c !== `boolean` && c !== `integer` && c !== `string`) {
					r = `x-mcp-header can only annotate boolean, integer, or string properties`;
					return;
				}
				n.add(o), t.push({
					headerName: i,
					path: a,
					valueType: c
				});
			}
			for (let [t, n] of Object.entries(e)) if (t !== `x-mcp-header`) {
				if (t === `properties` && sn$1(n)) for (let [e, t] of Object.entries(n)) i(t, [...a, e], s);
				else i(n, a, !1);
			}
		}
	};
	return i(e, [], !0), r == null ? {
		success: !0,
		bindings: t
	} : {
		success: !1,
		error: r
	};
}
function cn(e, t) {
	let n = e;
	for (let e of t) {
		if (!sn$1(n)) return;
		n = n[e];
	}
	return n;
}
function ln({ bindings: e, args: t }) {
	let n = {};
	for (let r of e) {
		let e = cn(t, r.path);
		if (e != null) {
			if (r.valueType === `string` && typeof e != `string` || r.valueType === `boolean` && typeof e != `boolean` || r.valueType === `integer` && !Number.isSafeInteger(e)) throw TypeError(`Tool argument "${r.path.join(`.`)}" does not match its x-mcp-header type`);
			n[`Mcp-Param-${r.headerName}`] = on(String(e));
		}
	}
	return n;
}
function un(e) {
	return e === void 0 || e === `message`;
}
var dn = class {
	constructor({ url: e, headers: t, authProvider: n, redirect: r = `error`, initialSessionId: i, initialProtocolVersion: a, onSessionIdChange: o, onSessionExpired: s, terminateSessionOnClose: c = !0, fetch: l }) {
		this.supportsProtocolVersionDiscovery = !0, this.waitsForProtocolVersionDiscovery = !0, this.supportsMcpToolParameterHeaders = !0, this.inboundReconnectAttempts = 0, this.reconnectionOptions = {
			initialReconnectionDelay: 1e3,
			maxReconnectionDelay: 3e4,
			reconnectionDelayGrowFactor: 1.5,
			maxRetries: 2
		}, this.url = new URL(e), this.headers = t, this.authProvider = n, this.redirectMode = r, this.sessionId = i, this.protocolVersion = a ?? `2025-11-25`, this.onSessionIdChange = o, this.onSessionExpired = s, this.terminateSessionOnClose = c, this.fetchFn = l ?? globalThis.fetch.bind(globalThis), this.customFetch = l;
	}
	setProtocolVersion(e) {
		this.protocolVersion = e, this.abortController && (this.isModernProtocol() ? (this.inboundSseConnection?.close(), this.inboundSseConnection = void 0) : this.sessionId && this.startInboundSse());
	}
	isModernProtocol() {
		return (this.protocolVersion ?? `2026-07-28`) === D;
	}
	async commonHeaders({ base: e, includeSessionId: n = !0 }) {
		let r = {
			...this.headers,
			...e,
			"mcp-protocol-version": this.protocolVersion ?? `2025-11-25`
		};
		if (!this.isModernProtocol() && n && this.sessionId && (r[`mcp-session-id`] = this.sessionId), this.authProvider) {
			let e = await this.authProvider.tokens();
			e?.access_token && (r.Authorization = `Bearer ${e.access_token}`);
		}
		return L$1(r, `ai-sdk/${at}`, N$1());
	}
	setSessionId(e) {
		this.sessionId !== e && (this.sessionId = e, this.onSessionIdChange?.(e));
	}
	applySessionIdFromResponse(e) {
		if (this.isModernProtocol()) return;
		let t = e.headers.get(`mcp-session-id`);
		t && this.setSessionId(t);
	}
	expireSessionId(e) {
		this.sessionId === e && this.setSessionId(void 0), this.onSessionExpired?.(e);
	}
	authorizeOnce(e, t) {
		return this.authProvider ? (this.authPromise ||= Qt(this.authProvider, {
			serverUrl: this.url,
			resourceMetadataUrl: e,
			scope: t,
			fetchFn: this.customFetch
		}).finally(() => {
			this.authPromise = void 0;
		}), this.authPromise) : Promise.resolve(`REDIRECT`);
	}
	async start() {
		if (this.abortController) throw new I({ message: `MCP HTTP Transport Error: Transport already started. Note: client.connect() calls start() automatically.` });
		this.abortController = new AbortController(), this.protocolVersion != null && this.protocolVersion !== `2026-07-28` && this.startInboundSse();
	}
	async close(e) {
		this.inboundSseConnection?.close(), this.abortController?.abort();
		try {
			if (!this.isModernProtocol() && this.sessionId && this.terminateSessionOnClose && this.abortController) {
				e?.signal?.throwIfAborted();
				let t = await this.commonHeaders({ base: {} });
				e?.signal?.throwIfAborted();
				let n = new AbortController(), r = setTimeout(() => n.abort(), 5e3);
				await this.fetchFn(this.url.href, {
					method: `DELETE`,
					headers: t,
					signal: e?.signal ?? n.signal,
					redirect: this.redirectMode
				}).catch(() => void 0).finally(() => clearTimeout(r));
			}
		} catch {}
		this.onclose?.();
	}
	async send(e, t) {
		t?.signal?.throwIfAborted();
		let n = this.abortController?.signal, r = t?.signal == null ? n : n == null ? t.signal : AbortSignal.any([n, t.signal]), i = async (n = !1) => {
			try {
				let a = `method` in e && e.method === `initialize`, o = a ? void 0 : this.sessionId, s = {
					method: `POST`,
					headers: await this.commonHeaders({
						base: {
							"Content-Type": `application/json`,
							Accept: `application/json, text/event-stream`,
							...this.isModernProtocol() ? t?.headers : {},
							...this.isModernProtocol() && `method` in e && `id` in e ? this.getStandardRequestHeaders(e) : {}
						},
						includeSessionId: !a
					}),
					body: JSON.stringify(e),
					signal: r,
					redirect: this.redirectMode
				}, c = await this.fetchFn(this.url.href, s);
				if (this.applySessionIdFromResponse(c), c.status === 401 && this.authProvider && !n) {
					let { resourceMetadataUrl: e, scope: t } = Y(c);
					this.resourceMetadataUrl = e;
					try {
						if (await this.authorizeOnce(this.resourceMetadataUrl, t) !== `AUTHORIZED`) throw new H();
					} catch (e) {
						throw this.onerror?.(e), e;
					}
					return i(!0);
				}
				if (c.status === 202) {
					!this.isModernProtocol() && !this.inboundSseConnection && this.startInboundSse();
					return;
				}
				if (!c.ok) {
					let t = await c.text().catch(() => null);
					if (`id` in e && t != null) {
						let n = await F(t).catch(() => void 0);
						if (n != null && `error` in n) {
							this.onmessage?.(n.id == null ? {
								...n,
								id: e.id
							} : n);
							return;
						}
					}
					let n = `MCP HTTP Transport Error: POSTing to endpoint (HTTP ${c.status}): ${t}`;
					c.status === 404 && (!this.isModernProtocol() && o ? (this.expireSessionId(o), n += ". The MCP session expired. Create a new client without `initialSessionId` to start a fresh session") : this.isModernProtocol() || (n += ". This server does not support HTTP transport. Try using `sse` transport instead"));
					let r = new I({
						message: n,
						statusCode: c.status,
						url: this.url.href,
						responseBody: t ?? void 0
					});
					throw this.onerror?.(r), r;
				}
				if (!(`id` in e)) return;
				let l = c.headers.get(`content-type`) || ``;
				if (l.includes(`application/json`)) {
					let e = await c.json(), t = Array.isArray(e) ? e.map((e) => P(e)) : [P(e)];
					for (let e of t) this.onmessage?.(e);
					return;
				}
				if (l.includes(`text/event-stream`)) {
					if (!c.body) {
						let e = new I({
							message: `MCP HTTP Transport Error: text/event-stream response without body`,
							statusCode: c.status,
							url: this.url.href
						});
						throw this.onerror?.(e), e;
					}
					let e = c.body.pipeThrough(new TextDecoderStream()).pipeThrough(new Be$1()).getReader();
					(async () => {
						try {
							for (;;) {
								let { done: t, value: n } = await e.read();
								if (t) return;
								let { event: r, data: i } = n;
								if (un(r)) try {
									let e = await F(i);
									this.onmessage?.(e);
								} catch (e) {
									let t = new I({
										message: `MCP HTTP Transport Error: Failed to parse message`,
										cause: e
									});
									this.onerror?.(t);
								}
							}
						} catch (e) {
							if (t?.signal?.aborted || e instanceof Error && e.name === `AbortError`) return;
							this.onerror?.(e);
						}
					})().catch((e) => {
						t?.signal?.aborted || e instanceof Error && e.name === `AbortError` || this.onerror?.(e);
					});
					return;
				}
				let u = new I({
					message: `MCP HTTP Transport Error: Unexpected content type: ${l}`,
					statusCode: c.status,
					url: this.url.href
				});
				throw this.onerror?.(u), u;
			} catch (e) {
				throw t?.signal?.aborted || this.onerror?.(e), e;
			}
		};
		await i();
	}
	getStandardRequestHeaders(e) {
		let t = { "Mcp-Method": e.method }, n = e.params, r = e.method === `resources/read` ? n?.uri : e.method === `tools/call` || e.method === `prompts/get` ? n?.name : void 0;
		return typeof r == `string` && (t[`Mcp-Name`] = on(r)), t;
	}
	getNextReconnectionDelay(e) {
		let { initialReconnectionDelay: t, reconnectionDelayGrowFactor: n, maxReconnectionDelay: r } = this.reconnectionOptions;
		return Math.min(t * n ** +e, r);
	}
	scheduleInboundSseReconnection() {
		let { maxRetries: e } = this.reconnectionOptions;
		if (e > 0 && this.inboundReconnectAttempts >= e) {
			this.onerror?.(new I({ message: `MCP HTTP Transport Error: Maximum reconnection attempts (${e}) exceeded.` }));
			return;
		}
		let t = this.getNextReconnectionDelay(this.inboundReconnectAttempts);
		this.inboundReconnectAttempts += 1, setTimeout(() => {
			this.abortController?.signal.aborted || this.startInboundSse(!1, this.lastInboundEventId);
		}, t);
	}
	startInboundSse(e = !1, t) {
		if (this.isModernProtocol() || this.inboundSseConnection) return;
		let n = { close() {} };
		this.inboundSseConnection = n, this.openInboundSse(e, t).finally(() => {
			this.inboundSseConnection === n && (this.inboundSseConnection = void 0);
		}).catch((e) => {
			e instanceof Error && e.name === `AbortError` || this.onerror?.(e);
		});
	}
	async openInboundSse(e = !1, t) {
		if (!this.isModernProtocol()) try {
			let n = this.sessionId, r = await this.commonHeaders({ base: { Accept: `text/event-stream` } });
			t && (r[`last-event-id`] = t);
			let i = await this.fetchFn(this.url.href, {
				method: `GET`,
				headers: r,
				signal: this.abortController?.signal,
				redirect: this.redirectMode
			});
			if (this.applySessionIdFromResponse(i), i.status === 401 && this.authProvider && !e) {
				let { resourceMetadataUrl: e, scope: n } = Y(i);
				this.resourceMetadataUrl = e;
				try {
					if (await this.authorizeOnce(this.resourceMetadataUrl, n) !== `AUTHORIZED`) {
						let e = new H();
						this.onerror?.(e);
						return;
					}
				} catch (e) {
					this.onerror?.(e);
					return;
				}
				return this.openInboundSse(!0, t);
			}
			if (i.status === 405) return;
			if (!i.ok || !i.body) {
				i.status === 404 && n && this.expireSessionId(n);
				let e = new I({
					message: `MCP HTTP Transport Error: GET SSE failed: ${i.status} ${i.statusText}`,
					statusCode: i.status,
					url: this.url.href
				});
				this.onerror?.(e);
				return;
			}
			let a = i.body.pipeThrough(new TextDecoderStream()).pipeThrough(new Be$1()).getReader(), o = async () => {
				try {
					for (;;) {
						let { done: e, value: t } = await a.read();
						if (e) return;
						let { event: n, data: r, id: i } = t;
						if (i && (this.lastInboundEventId = i), un(n)) try {
							let e = await F(r);
							this.onmessage?.(e);
						} catch (e) {
							let t = new I({
								message: `MCP HTTP Transport Error: Failed to parse message`,
								cause: e
							});
							this.onerror?.(t);
						}
					}
				} catch (e) {
					if (e instanceof Error && e.name === `AbortError`) return;
					this.onerror?.(e), this.abortController?.signal.aborted || this.scheduleInboundSseReconnection();
				}
			};
			this.inboundSseConnection = { close: () => {
				a.cancel().catch((e) => {
					e instanceof Error && e.name === `AbortError` || this.onerror?.(e);
				});
			} }, this.inboundReconnectAttempts = 0;
			let s = this.inboundSseConnection;
			o().finally(() => {
				this.inboundSseConnection === s && (this.inboundSseConnection = void 0);
			}).catch((e) => {
				e instanceof Error && e.name === `AbortError` || (this.onerror?.(e), this.abortController?.signal.aborted || this.scheduleInboundSseReconnection());
			});
		} catch (e) {
			if (e instanceof Error && e.name === `AbortError`) return;
			this.onerror?.(e), this.abortController?.signal.aborted || this.scheduleInboundSseReconnection();
		}
	}
};
function fn(e) {
	switch (e.type) {
		case `sse`: return new nn(e);
		case `http`: return new dn({
			...e,
			initialProtocolVersion: e.initialProtocolVersion ?? `2026-07-28`
		});
		default: throw new I({ message: `Unsupported or invalid transport configuration. If you are using a custom transport, make sure it implements the MCPTransport interface.` });
	}
}
function pn(e) {
	return `start` in e && typeof e.start == `function` && `send` in e && typeof e.send == `function` && `close` in e && typeof e.close == `function`;
}
function hn(e) {
	let t = e?.ui;
	return Pe$1(t) ? t : void 0;
}
const Z = z$1(R$1()).transform((e) => e.filter((e) => typeof e == `string`)).optional().catch(void 0);
const gn = Bo({
	connectDomains: Z,
	resourceDomains: Z,
	frameDomains: Z,
	baseUriDomains: Z
});
Bo({
	prefersBorder: go().optional().catch(void 0),
	csp: gn.optional().catch(void 0),
	permissions: Yo(E$1(), R$1()).optional().catch(void 0)
});
function yn(e) {
	return Array.isArray(e) ? e.filter((e) => e === `model` || e === `app`) : void 0;
}
function bn(e) {
	let t = hn(e._meta), n = t?.resourceUri ?? e._meta?.[`ui/resourceUri`], r = yn(t?.visibility);
	if (n !== void 0) {
		if (typeof n != `string` || !n.startsWith(`ui://`)) throw Error(`Invalid MCP App resource URI: ${JSON.stringify(n)}`);
	} else if (t == null) return;
	return {
		...t,
		...n == null ? {} : { resourceUri: n },
		...r == null ? {} : { visibility: r }
	};
}
const wn = [
	-32020,
	-32021,
	-32022
];
const Tn = [
	`ConnectionRefused`,
	`ConnectionClosed`,
	`FailedToOpenSocket`,
	`ECONNRESET`,
	`ECONNREFUSED`,
	`ETIMEDOUT`,
	`EPIPE`
];
function En(e) {
	if (typeof e == `object` && e && `statusCode` in e && typeof e.statusCode == `number`) return e.statusCode;
}
function Dn(e) {
	if (typeof e == `object` && e && `code` in e && typeof e.code == `string`) return e.code;
}
function On(e) {
	let t = En(e);
	if (t != null) return t === 408 || t === 409 || t === 429 || t >= 500;
	if (I.isInstance(e) && e.code != null) return !1;
	let n = Dn(e);
	return n != null && Tn.includes(n);
}
function kn(e) {
	if (e == null) return 0;
	if (!Number.isInteger(e)) throw new I({ message: `maxRetries must be an integer` });
	if (e < 0) throw new I({ message: `maxRetries must be >= 0` });
	return e;
}
function An({ timeout: e, maxTotalTimeout: t }) {
	return e == null ? t : t == null ? e : Math.min(e, t);
}
function Q(e, t) {
	return t == null ? e : new Promise((n, r) => {
		let i = () => {
			t.removeEventListener(`abort`, a);
		}, a = () => {
			i(), r(t.reason);
		};
		t.aborted ? a() : (t.addEventListener(`abort`, a, { once: !0 }), e.then((e) => {
			i(), n(e);
		}).catch((e) => {
			i(), r(e);
		}));
	});
}
function jn({ output: e }) {
	return typeof e == `string` ? {
		type: `text`,
		value: e
	} : typeof e != `object` || !e || !(`content` in e) || !Array.isArray(e.content) ? {
		type: `json`,
		value: e ?? null
	} : {
		type: `content`,
		value: e.content.map((e) => e.type === `text` && `text` in e ? {
			type: `text`,
			text: e.text
		} : e.type === `image` && `data` in e && `mimeType` in e ? {
			type: `file`,
			mediaType: e.mimeType,
			data: {
				type: `data`,
				data: e.data
			}
		} : {
			type: `text`,
			text: JSON.stringify(e)
		})
	};
}
async function Mn(e) {
	let t = new Nn(e);
	return await t.init(), t;
}
var Nn = class {
	constructor({ experimental_events: e, transport: t, name: n, clientName: r = n ?? `ai-sdk-mcp-client`, version: i = `1.0.0`, onUncaughtError: a, maxRetries: o, capabilities: s, initialInitializeResult: c, initializationOptions: l, protocolVersionDiscovery: u = !0 }) {
		if (this.requestMessageId = 0, this.responseHandlers = /* @__PURE__ */ new Map(), this.serverCapabilities = {}, this._serverInfo = {
			name: ``,
			version: ``
		}, this._initializeResult = {
			protocolVersion: O,
			capabilities: {},
			serverInfo: this._serverInfo
		}, this.protocolEra = `legacy`, this.protocolVersion = O, this.toolHeaderBindings = /* @__PURE__ */ new Map(), this.isClosed = !0, this.closeController = new AbortController(), e?.adapter !== void 0 && (e.store !== void 0 || e.validateArguments !== void 0)) throw new I({ message: `Configure experimental_events with either an adapter or a store, not both. Managed adapters own argument validation.` });
		if (e?.adapter !== void 0 && typeof e.adapter?.createAdapter != `function`) throw new I({ message: `experimental_events.adapter must implement createAdapter. Wrap bound operations with { createAdapter: () => operations }.` });
		let d = e?.adapter?.createAdapter({ transport: pn(t) ? { type: `custom` } : {
			type: t.type,
			url: t.url
		} });
		e?.adapter !== void 0 && rt(d), this.onUncaughtError = a, this.maxRetries = kn(o), this.clientCapabilities = s ?? {}, this.initialInitializeResult = c, this.initializationOptions = l, this.protocolVersionDiscovery = u, this.transport = pn(t) ? t : fn(t), this.transport.onclose = () => this.onClose(), this.transport.onerror = (e) => this.onError(e), this.transport.onmessage = (e) => {
			`method` in e ? `id` in e ? this.onRequestMessage(e) : this.onError(new I({ message: `Unsupported message type` })) : this.onResponse(e);
		}, this.clientInfo = {
			name: r,
			version: i
		};
		let f = nt({
			request: (e) => this.request(e),
			store: e?.store,
			validateArguments: e?.validateArguments
		});
		this.experimental_events = d ? it(d, f.list) : f;
	}
	get serverInfo() {
		return this._serverInfo;
	}
	get initializeResult() {
		return this._initializeResult;
	}
	get instructions() {
		return this._serverInstructions;
	}
	async init() {
		let e = this.initializationOptions?.signal, t = this.initializationOptions ? An(this.initializationOptions) : void 0, n = t == null ? void 0 : new AbortController(), r = e == null ? n?.signal : n == null ? e : AbortSignal.any([e, n.signal]), i, a;
		t != null && (i = setTimeout(() => {
			a = new I({ message: `MCP client initialization timed out after ${t}ms` }), n?.abort(a);
		}, t));
		try {
			if (this.isClosed = !1, r?.throwIfAborted(), await Q(this.transport.start(), r), this.initialInitializeResult) {
				let e = se.parse(this.initialInitializeResult);
				return this.applyInitializeResult(e), this;
			}
			if (this.protocolVersionDiscovery && this.transport.supportsProtocolVersionDiscovery && await this.tryProtocolDiscovery(r)) return this;
			this.protocolEra = `legacy`, this.protocolVersion === D && (this.protocolVersion = O), this.setTransportProtocolVersion(this.protocolVersion);
			let e = await this.request({
				request: {
					method: `initialize`,
					params: {
						protocolVersion: this.protocolVersion,
						capabilities: this.clientCapabilities,
						clientInfo: this.clientInfo
					}
				},
				resultSchema: se,
				options: { signal: r }
			});
			if (e === void 0) throw new I({ message: `Server sent invalid initialize result` });
			return this.applyInitializeResult(e), await this.notification({ method: `notifications/initialized` }, { signal: r }), this;
		} catch (t) {
			try {
				await Q(this.transport.close({ signal: r }), r);
			} catch {}
			throw this.onClose(), a ?? (e?.aborted ? new I({
				message: `MCP client initialization was aborted`,
				cause: e.reason
			}) : t);
		} finally {
			i != null && clearTimeout(i);
		}
	}
	async tryProtocolDiscovery(e) {
		this.protocolEra = `modern`, this.protocolVersion = D, this.setTransportProtocolVersion(this.protocolVersion);
		try {
			let t = await this.request({
				request: { method: `server/discover` },
				resultSchema: oe,
				options: {
					signal: e,
					timeout: this.transport.waitsForProtocolVersionDiscovery ? void 0 : 1e3
				}
			});
			return this.applyDiscoverResult(t), !0;
		} catch (e) {
			if (I.isInstance(e) && e.code != null && wn.includes(e.code)) {
				if (e.code === -32022 && e.data != null && typeof e.data == `object` && `supported` in e.data && Array.isArray(e.data.supported) && e.data.supported.every((e) => typeof e == `string`)) {
					let t = e.data.supported, n = te.find((e) => e !== D && t.includes(e));
					if (n !== void 0) return this.protocolVersion = n, !1;
				}
				throw e;
			}
			if (this.transport.waitsForProtocolVersionDiscovery && !I.isInstance(e)) throw e;
			return !1;
		}
	}
	applyDiscoverResult(e) {
		if (!e.supportedVersions.includes(this.protocolVersion)) throw new I({ message: `Server does not support the requested protocol version: ${this.protocolVersion}` });
		let t = e._meta?.[`io.modelcontextprotocol/serverInfo`];
		typeof t == `object` && t && `name` in t && typeof t.name == `string` && `version` in t && typeof t.version == `string` && (this._serverInfo = t), this.serverCapabilities = e.capabilities, this._serverInstructions = e.instructions, this._initializeResult = {
			protocolVersion: this.protocolVersion,
			capabilities: e.capabilities,
			serverInfo: this._serverInfo,
			instructions: e.instructions
		};
	}
	setTransportProtocolVersion(e) {
		this.transport.setProtocolVersion ? this.transport.setProtocolVersion(e) : this.transport.protocolVersion = e;
	}
	applyInitializeResult(e) {
		if (!te.includes(e.protocolVersion)) throw new I({ message: `Server's protocol version is not supported: ${e.protocolVersion}` });
		this.serverCapabilities = e.capabilities, this.protocolEra = `legacy`, this.protocolVersion = e.protocolVersion, this._serverInfo = e.serverInfo, this._initializeResult = e, this.setTransportProtocolVersion(e.protocolVersion), this._serverInstructions = e.instructions;
	}
	async close() {
		this.isClosed || (await this.transport?.close(), this.onClose());
	}
	send(e, t) {
		return t == null ? this.transport.send(e) : this.transport.send(e, t);
	}
	assertCapability(e) {
		switch (e) {
			case `initialize`:
			case `server/discover`: break;
			case `completion/complete`:
				if (!this.serverCapabilities.completions) throw new I({ message: `Server does not support completions` });
				break;
			case `events/list`:
			case `events/subscribe`:
			case `events/unsubscribe`:
				if (!this.serverCapabilities.events) throw new I({ message: `Server does not support events` });
				break;
			case `tools/list`:
			case `tools/call`:
				if (!this.serverCapabilities.tools) throw new I({ message: `Server does not support tools` });
				break;
			case `resources/list`:
			case `resources/read`:
			case `resources/templates/list`:
				if (!this.serverCapabilities.resources) throw new I({ message: `Server does not support resources` });
				break;
			case `prompts/list`:
			case `prompts/get`:
				if (!this.serverCapabilities.prompts) throw new I({ message: `Server does not support prompts` });
				break;
			default: throw new I({ message: `Unsupported method: ${e}` });
		}
	}
	async request({ request: t, resultSchema: n, options: r }) {
		if (this.isClosed || this.protocolEra !== `modern` || ![
			`tools/call`,
			`prompts/get`,
			`resources/read`
		].includes(t.method)) return this.requestOnce({
			request: t,
			resultSchema: n,
			options: r
		});
		r?.signal?.throwIfAborted();
		let i = Date.now(), a = t;
		for (let o = 0;; o++) {
			let s = An({
				timeout: r?.timeout,
				maxTotalTimeout: r?.maxTotalTimeout == null ? void 0 : Math.max(0, r.maxTotalTimeout - (Date.now() - i))
			}), c = new AbortController(), l = AbortSignal.any([
				this.closeController.signal,
				c.signal,
				...r?.signal == null ? [] : [r.signal]
			]), u = new I({ message: `Request timed out after ${s}ms` }), d = s == null ? void 0 : setTimeout(() => c.abort(u), s);
			try {
				if (l.throwIfAborted(), s === 0) throw u;
				let r = await this.requestOnce({
					request: a,
					resultSchema: A,
					options: { signal: l },
					allowInputRequired: !0
				});
				if (r.resultType !== `input_required`) return n.parse(r);
				let { inputRequests: i, requestState: c } = Le.parse(r);
				if (o === 10) throw new I({ message: `Request still requires input after 10 rounds` });
				let d = Object.create(null);
				for (let [e, t] of Object.entries(i ?? {})) {
					if (l.throwIfAborted(), t.method !== `elicitation/create` || t.params?.mode != null && t.params.mode !== `form`) throw new I({ message: `Unsupported input request: ${t.method}. Only form elicitation is supported.` });
					if (!this.elicitationRequestHandler) throw new I({ message: `Server requested input, but no handler is registered. Use onElicitationRequest to handle elicitation.` });
					let n = Re.parse(t), r = await Q(Promise.resolve(this.elicitationRequestHandler(n)), l);
					d[e] = N.parse(r);
				}
				let f = Object.keys(d).length > 0;
				f || await Ue$1(250, { abortSignal: l }), l.throwIfAborted(), a = {
					...t,
					params: {
						...t.params,
						...f ? { inputResponses: d } : {},
						...c === void 0 ? {} : { requestState: c }
					}
				};
			} catch (e) {
				throw l.aborted ? r?.signal?.aborted ? new I({
					message: `Request was aborted`,
					cause: r.signal.reason
				}) : l.reason : I.isInstance(e) ? e : new I({
					message: `Failed to process server response`,
					cause: e
				});
			} finally {
				clearTimeout(d);
			}
		}
	}
	async requestOnce({ request: e, resultSchema: t, options: n, allowInputRequired: r = !1 }) {
		return new Promise((i, a) => {
			if (this.isClosed) return a(new I({ message: `Attempted to send a request from a closed client` }));
			this.assertCapability(e.method);
			let o = n?.signal;
			o?.throwIfAborted();
			let s = n == null ? void 0 : An(n), c = s == null ? void 0 : new AbortController(), l = o == null ? c?.signal : c == null ? o : AbortSignal.any([o, c.signal]), u, d = this.requestMessageId++, f = this.protocolEra === `modern` ? {
				...e,
				params: {
					...e.params,
					_meta: {
						...e.params?._meta,
						"io.modelcontextprotocol/protocolVersion": this.protocolVersion,
						"io.modelcontextprotocol/clientCapabilities": this.clientCapabilities,
						"io.modelcontextprotocol/clientInfo": this.clientInfo
					}
				}
			} : e, p = {
				...f,
				jsonrpc: `2.0`,
				id: d
			}, m = this.getToolRequestHeaders(f), h = () => {
				a(new I({
					message: `Request was aborted`,
					cause: o?.reason
				}));
			}, g = () => {
				this.responseHandlers.delete(d), o?.removeEventListener(`abort`, v), u != null && clearTimeout(u);
			}, _ = (e) => {
				g(), a(e);
			}, v = () => {
				g(), h();
			};
			this.responseHandlers.set(d, (n) => {
				if (o?.aborted) return g(), h();
				if (n instanceof Error) return _(n);
				try {
					if (this.protocolEra === `modern` && n.result.resultType == null) throw new I({ message: `Modern MCP result is missing resultType` });
					if (n.result.resultType === `input_required` && !r) throw new I({ message: `Input-required results are not supported for ${e.method} on protocol ${this.protocolVersion}` });
					let a = t.parse(n.result);
					g(), i(a);
				} catch (e) {
					let t = I.isInstance(e) ? e : new I({
						message: `Failed to parse server response`,
						cause: e
					});
					_(t);
				}
			}), o?.addEventListener(`abort`, v, { once: !0 }), s != null && (u = setTimeout(() => {
				let e = new I({ message: `Request timed out after ${s}ms` });
				c?.abort(e), _(e);
			}, s));
			let y = {
				...l == null ? {} : { signal: l },
				...m == null ? {} : { headers: m }
			};
			(Object.keys(y).length === 0 ? this.send(p) : this.send(p, y)).catch((e) => {
				_(e);
			});
		});
	}
	async listTools({ params: e, options: t } = {}) {
		let n = await this.request({
			request: {
				method: `tools/list`,
				params: e
			},
			resultSchema: ue,
			options: t
		});
		return this.prepareToolDefinitions(n, e?.cursor == null);
	}
	prepareToolDefinitions(e, t = !1) {
		if (this.protocolEra !== `modern` || !this.transport.supportsMcpToolParameterHeaders) return e;
		t && this.toolHeaderBindings.clear();
		let n = e.tools.filter((e) => {
			let t = sn(e.inputSchema);
			return t.success ? (this.toolHeaderBindings.set(e.name, t.bindings), !0) : (this.onError(new I({ message: `Ignoring MCP tool "${e.name}": ${t.error}` })), !1);
		});
		return {
			...e,
			tools: n
		};
	}
	getToolRequestHeaders(e) {
		if (this.protocolEra !== `modern` || e.method !== `tools/call` || typeof e.params?.name != `string`) return;
		let t = this.toolHeaderBindings.get(e.params.name);
		if (t == null || t.length === 0) return;
		let n = e.params.arguments;
		if (typeof n == `object` && n && !Array.isArray(n)) try {
			return ln({
				bindings: t,
				args: n
			});
		} catch (t) {
			throw new I({
				message: `Failed to create MCP headers for tool "${e.params.name}"`,
				cause: t
			});
		}
	}
	async callToolWithRetry({ options: e, execute: t }) {
		return this.maxRetries === 0 ? t() : Zr({
			maxRetries: this.maxRetries,
			abortSignal: e?.signal,
			shouldRetry: On,
			createRetryError: ({ message: e, errors: t }) => new I({
				message: e,
				cause: t[t.length - 1]
			})
		})(t);
	}
	async callTool({ name: e, arguments: t = {}, options: n }) {
		return this.callToolWithRetry({
			options: n,
			execute: () => this.request({
				request: {
					method: `tools/call`,
					params: {
						name: e,
						arguments: t
					}
				},
				resultSchema: Ce,
				options: n
			})
		});
	}
	async listResourcesInternal({ params: e, options: t } = {}) {
		return this.request({
			request: {
				method: `resources/list`,
				params: e
			},
			resultSchema: me,
			options: t
		});
	}
	async readResourceInternal({ uri: e, options: t }) {
		return this.request({
			request: {
				method: `resources/read`,
				params: { uri: e }
			},
			resultSchema: Ee,
			options: t
		});
	}
	async listResourceTemplatesInternal({ options: e } = {}) {
		return this.request({
			request: { method: `resources/templates/list` },
			resultSchema: Te,
			options: e
		});
	}
	async listPromptsInternal({ params: e, options: t } = {}) {
		return this.request({
			request: {
				method: `prompts/list`,
				params: e
			},
			resultSchema: Ne,
			options: t
		});
	}
	async getPromptInternal({ name: e, args: t, options: n }) {
		return this.request({
			request: {
				method: `prompts/get`,
				params: {
					name: e,
					arguments: t
				}
			},
			resultSchema: Fe,
			options: n
		});
	}
	async completeInternal({ options: e, ...t }) {
		return this.request({
			request: {
				method: `completion/complete`,
				params: t
			},
			resultSchema: Ae,
			options: e
		});
	}
	async notification(e, t) {
		let n = {
			...e,
			jsonrpc: `2.0`
		};
		await Q(this.send(n, t?.signal == null ? void 0 : { signal: t.signal }), t?.signal);
	}
	async tools({ schemas: e = `automatic` } = {}) {
		let t = await this.listTools(), n = [...t.tools];
		for (; t.nextCursor != null;) t = await this.listTools({ params: { cursor: t.nextCursor } }), n.push(...t.tools);
		return this.toolsFromDefinitions({
			...t,
			tools: n
		}, { schemas: e });
	}
	toolsFromDefinitions(e, { schemas: t = `automatic` } = {}) {
		e = this.prepareToolDefinitions(e);
		let n = Object.create(null);
		for (let { name: r, title: i, description: a, inputSchema: o, annotations: s, _meta: c } of e.tools) {
			let e = i ?? s?.title;
			if (t !== `automatic` && !Object.prototype.hasOwnProperty.call(t, r)) continue;
			let l = this, u = t === `automatic` ? void 0 : t[r]?.outputSchema, d = bn({ _meta: c }), p = {
				clientName: this.clientInfo.name,
				toolName: r,
				...e == null ? {} : { title: e },
				...s == null ? {} : { annotations: {
					...s.title == null ? {} : { title: s.title },
					...s.readOnlyHint == null ? {} : { readOnlyHint: s.readOnlyHint },
					...s.destructiveHint == null ? {} : { destructiveHint: s.destructiveHint },
					...s.idempotentHint == null ? {} : { idempotentHint: s.idempotentHint },
					...s.openWorldHint == null ? {} : { openWorldHint: s.openWorldHint }
				} },
				...d?.resourceUri == null ? {} : { app: {
					...d,
					mimeType: "text/html;profile=mcp-app"
				} }
			}, m = async (e, t) => {
				t?.abortSignal?.throwIfAborted();
				let n = await l.callTool({
					name: r,
					arguments: e,
					options: { signal: t?.abortSignal }
				});
				return n.isError || u == null ? n : l.extractStructuredContent(n, u, r);
			};
			n[r] = {
				...t === `automatic` ? Hr({
					description: a,
					title: e,
					metadata: p,
					inputSchema: J$1({
						...o,
						properties: o.properties ?? {},
						additionalProperties: !1
					}),
					execute: m,
					toModelOutput: jn
				}) : Z$1({
					description: a,
					title: e,
					metadata: p,
					inputSchema: t[r].inputSchema,
					...u == null ? {} : { outputSchema: u },
					execute: m,
					toModelOutput: jn
				}),
				_meta: c
			};
		}
		return n;
	}
	async extractStructuredContent(e, t, n) {
		if (`structuredContent` in e && e.structuredContent != null) {
			let r = await Y$1({
				value: e.structuredContent,
				schema: Sr(t)
			});
			if (!r.success) throw new I({
				message: `Tool "${n}" returned structuredContent that does not match the expected outputSchema`,
				cause: r.error
			});
			return r.value;
		}
		if (`content` in e && Array.isArray(e.content)) {
			let r = e.content.find((e) => e.type === `text`);
			if (r && `text` in r) {
				let e = await Ar({
					text: r.text,
					schema: t
				});
				if (!e.success) throw new I({
					message: `Tool "${n}" returned content that does not match the expected outputSchema`,
					cause: e.error
				});
				return e.value;
			}
		}
		throw new I({ message: `Tool "${n}" did not return structuredContent or parseable text content` });
	}
	listResources({ params: e, options: t } = {}) {
		return this.listResourcesInternal({
			params: e,
			options: t
		});
	}
	readResource({ uri: e, options: t }) {
		return this.readResourceInternal({
			uri: e,
			options: t
		});
	}
	listResourceTemplates({ options: e } = {}) {
		return this.listResourceTemplatesInternal({ options: e });
	}
	listPrompts({ params: e, options: t } = {}) {
		return this.listPromptsInternal({
			params: e,
			options: t
		});
	}
	getPrompt({ name: e, arguments: t, options: n }) {
		return this.getPromptInternal({
			name: e,
			args: t,
			options: n
		});
	}
	experimental_listPrompts(e) {
		return this.listPrompts(e);
	}
	experimental_getPrompt(e) {
		return this.getPrompt(e);
	}
	complete(e) {
		return this.completeInternal(e);
	}
	onElicitationRequest(e, t) {
		if (e !== M) throw new I({ message: `Unsupported request schema. Only ElicitationRequestSchema is supported.` });
		this.elicitationRequestHandler = t;
	}
	async onRequestMessage(e) {
		try {
			if (e.method === `ping`) {
				await this.transport.send({
					jsonrpc: `2.0`,
					id: e.id,
					result: {}
				});
				return;
			}
			if (e.method !== `elicitation/create`) {
				await this.transport.send({
					jsonrpc: `2.0`,
					id: e.id,
					error: {
						code: -32601,
						message: `Unsupported request method: ${e.method}`
					}
				});
				return;
			}
			if (!this.elicitationRequestHandler) {
				await this.transport.send({
					jsonrpc: `2.0`,
					id: e.id,
					error: {
						code: -32601,
						message: `No elicitation handler registered on client`
					}
				});
				return;
			}
			let t = M.safeParse({
				method: e.method,
				params: e.params
			});
			if (!t.success) {
				await this.transport.send({
					jsonrpc: `2.0`,
					id: e.id,
					error: {
						code: -32602,
						message: `Invalid elicitation request: ${t.error.message}`,
						data: t.error.issues
					}
				});
				return;
			}
			try {
				let n = await this.elicitationRequestHandler(t.data), r = N.parse(n);
				await this.transport.send({
					jsonrpc: `2.0`,
					id: e.id,
					result: r
				});
			} catch (t) {
				await this.transport.send({
					jsonrpc: `2.0`,
					id: e.id,
					error: {
						code: -32603,
						message: t instanceof Error ? t.message : `Failed to handle elicitation request`
					}
				}), this.onError(t);
			}
		} catch (e) {
			this.onError(e);
		}
	}
	onClose() {
		if (this.isClosed) return;
		this.isClosed = !0;
		let e = new I({ message: `Connection closed` });
		this.closeController.abort(e);
		for (let t of this.responseHandlers.values()) t(e);
		this.responseHandlers.clear();
	}
	onError(e) {
		this.onUncaughtError && this.onUncaughtError(e);
	}
	onResponse(e) {
		if (e.id == null) {
			this.onError(new I({ message: `Protocol error: Received a response without a message ID: ${JSON.stringify(e)}` }));
			return;
		}
		let t = Number(e.id), n = this.responseHandlers.get(t);
		if (n === void 0) throw new I({ message: `Protocol error: Received a response for an unknown message ID: ${JSON.stringify(e)}` });
		this.responseHandlers.delete(t), n(`result` in e ? e : new I({
			message: e.error.message,
			code: e.error.code,
			data: e.error.data,
			cause: e.error
		}));
	}
};
new TextEncoder();
Fc.object({
	type: Fc.literal(`verification`),
	challenge: Fc.string().min(1)
});
export { H, I, M, Mn, N, P, Qt, R, V };
