import { isEveDevEnvironment } from "./eve2.mjs";
import { isErrnoCode, isObject } from "./eve6.mjs";
import "./eve21.mjs";
import { validateCompiledAgentManifest } from "./eve23.mjs";
import { isLoopbackHostname } from "./eve33.mjs";
import { a as a$1 } from "./eve35.mjs";
import { createRequire } from "node:module";
import n$1, { delimiter, join } from "node:path";
import { promisify } from "node:util";
import { createHash } from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";
import { mkdir, readFile, realpath, rm, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { setTimeout as setTimeout$1 } from "node:timers/promises";
import { execFile, spawn } from "node:child_process";
function createBundledRuntimeCompiledArtifactsSource(e) {
	return e === void 0 ? { kind: `bundled` } : {
		kind: `bundled`,
		sandboxScope: e
	};
}
function createDiskRuntimeCompiledArtifactsSource(e, t = {}) {
	return t.moduleMapLoaderPath !== void 0 || t.sandboxAppRoot !== void 0 || t.sandboxScope !== void 0 ? {
		appRoot: e,
		kind: `disk`,
		moduleMapLoaderPath: t.moduleMapLoaderPath,
		sandboxAppRoot: t.sandboxAppRoot,
		sandboxScope: t.sandboxScope
	} : {
		appRoot: e,
		kind: `disk`
	};
}
function getRuntimeCompiledArtifactsSandboxAppRoot(e) {
	return e.kind === `disk` || e.kind === `memory` ? e.sandboxAppRoot ?? e.appRoot : void 0;
}
function getRuntimeCompiledArtifactsCacheKey(e) {
	return e.kind === `memory` ? `memory:${e.id}` : e.kind === `disk` ? e.moduleMapLoaderPath === void 0 ? `disk:${e.appRoot}` : `disk:${e.appRoot}:authored-source:${e.moduleMapLoaderPath}` : `bundled`;
}
const GATEWAY_ERROR_MARKER = Symbol.for(`vercel.ai.gateway.error`);
const MISSING_MODEL_CREDENTIAL_MARKER = Symbol.for(`eve.modelAuth.missingCredential`);
function markMissingModelCredential(e) {
	return Object.assign(e, { [MISSING_MODEL_CREDENTIAL_MARKER]: !0 });
}
function isMissingModelCredentialError(e) {
	return typeof e == `object` && !!e && Reflect.get(e, MISSING_MODEL_CREDENTIAL_MARKER) === !0;
}
function createGatewayMissingCredentialsError() {
	let e = Error(`AI Gateway authentication failed: no credentials are available. Run /login to connect AI Gateway.`);
	return e.name = `GatewayAuthenticationError`, Object.assign(e, {
		type: `authentication_error`,
		statusCode: 401,
		isRetryable: !1,
		[GATEWAY_ERROR_MARKER]: !0,
		[MISSING_MODEL_CREDENTIAL_MARKER]: !0
	});
}
function r$1(e, t = `ERR_SECRETS_STORE`) {
	return Object.assign(Error(e), { code: t });
}
function i$1(t, n, { input: i = ``, timeout: a = 6e4, maxOutput: o = 1048576 } = {}) {
	return new Promise((s, c) => {
		let l;
		try {
			l = spawn(t, n, {
				shell: !1,
				windowsHide: !0,
				stdio: [
					`pipe`,
					`pipe`,
					`pipe`
				],
				cwd: void 0
			});
		} catch {
			c(r$1(`Could not start the OS credential tool.`, `ERR_SECRETS_UNAVAILABLE`));
			return;
		}
		let u = [], d = [], f = 0, p, m, h = !1, g = (e, t) => {
			if (!h) {
				h = !0, clearTimeout(v);
				for (let e of [...u, ...d]) e.fill(0);
				u.length = d.length = 0, e ? c(e) : s(t);
			}
		}, _ = (e) => {
			p ??= e, l.kill(`SIGKILL`), l.stdin.destroy(), l.stdout.destroy(), l.stderr.destroy(), g(p);
		}, v = setTimeout(() => _(r$1(`The OS credential tool timed out. Unlock your credential store and retry.`, `ERR_SECRETS_TIMEOUT`)), a);
		for (let [e, t] of [[l.stdout, u], [l.stderr, d]]) e.on(`data`, (e) => {
			h ? e.fill(0) : (f += e.length, f > o ? (e.fill(0), _(r$1(`The OS credential tool exceeded its output limit.`, `ERR_SECRETS_OUTPUT_LIMIT`))) : t.push(e));
		}), e.on(`error`, () => _(r$1(`Could not read the OS credential tool response.`)));
		l.on(`error`, (e) => {
			let t = e.code === `EACCES` || e.code === `EPERM` ? `ERR_SECRETS_ACCESS_DENIED` : `ERR_SECRETS_UNAVAILABLE`;
			g(r$1(`Could not start the OS credential tool. Check its installation and permissions.`, t));
		}), l.stdin.on(`error`, () => {
			m = r$1(`Could not send input to the OS credential tool.`);
		}), l.on(`close`, (e, t) => {
			if (h) return;
			if (t !== null || !Number.isInteger(e)) {
				g(r$1(`The OS credential tool terminated unexpectedly.`));
				return;
			}
			if (e === 0 && m) {
				g(m);
				return;
			}
			let n = Buffer.concat(u), i = Buffer.concat(d), a = {
				code: e,
				stdout: n.toString(`utf8`),
				stderr: i.toString(`utf8`)
			};
			n.fill(0), i.fill(0), g(void 0, a);
		}), l.stdin.end(i);
	});
}
const a = `/usr/bin/security`;
const o = `secrets:v1:`;
const s = (e) => o + Buffer.from(e, `utf8`).toString(`base64`);
const c = (e) => `"` + e.replaceAll(`\\`, `\\\\`).replaceAll(`"`, `\\"`) + `"`;
const l = `macOS Keychain operation failed. Check Keychain access and unlock your login keychain.`;
function u({ run: e = i$1, keychain: t = `login.keychain-db` } = {}) {
	if (/[\r\n\0]/u.test(t)) throw TypeError(`Invalid keychain path.`);
	let n = (e, t) => [
		`-s`,
		s(e),
		`-a`,
		s(t)
	];
	function u(e, t = !1) {
		if (t && e.code === 44) return !1;
		if (e.code !== 0) {
			let t = e.code === 36 || e.code === 128 ? `ERR_SECRETS_ACCESS_DENIED` : `ERR_SECRETS_STORE`;
			throw r$1(l, t);
		}
		return !0;
	}
	let d = async () => u(await e(a, [
		`-q`,
		`show-keychain-info`,
		t
	]));
	return {
		async get(i, s) {
			await d();
			let c = await e(a, [
				`-q`,
				`find-generic-password`,
				...n(i, s),
				`-w`,
				t
			]);
			if (!u(c, !0)) return null;
			let f = c.stdout.replace(/\n$/u, ``);
			if (!f.startsWith(o)) throw r$1(l);
			let p = f.slice(11), m = Buffer.from(p, `base64`), h = m.toString(`utf8`);
			if (m.length > 2560 || m.toString(`base64`) !== p || !Buffer.from(h, `utf8`).equals(m)) throw r$1(l);
			return h;
		},
		async set(i, o, f) {
			let p = [
				`add-generic-password`,
				`-U`,
				...n(i, o),
				`-w`,
				s(f),
				t
			].map(c).join(` `) + `
`;
			if (Buffer.byteLength(p) >= 4096) throw RangeError(`The combined service, name, and value exceed the macOS command limit.`);
			await d();
			let m = await e(a, [`-q`, `-i`], { input: p });
			if (u(m), m.stderr !== `` || m.stdout !== ``) throw r$1(l);
		},
		async delete(r, i) {
			return await d(), u(await e(a, [
				`-q`,
				`delete-generic-password`,
				...n(r, i),
				t
			]), !0);
		}
	};
}
const d = `Linux credential operation failed; ensure /usr/bin/secret-tool and an unlocked Secret Service session are available`;
const f$1 = `secrets:v1:`;
const p = /* @__PURE__ */ new Set([
	`ERR_SECRETS_UNAVAILABLE`,
	`ERR_SECRETS_TIMEOUT`,
	`ERR_SECRETS_OUTPUT_LIMIT`,
	`ERR_SECRETS_STORE`,
	`ERR_SECRETS_ACCESS_DENIED`
]);
function m(e) {
	return f$1 + Buffer.from(e, `utf8`).toString(`base64`);
}
function h(e) {
	if (!e.startsWith(f$1) || e.length > 3427) throw r$1(d);
	let t = e.slice(11), n = Buffer.from(t, `base64`), i = n.toString(`utf8`);
	if (n.length > 2560 || n.toString(`base64`) !== t || !Buffer.from(i, `utf8`).equals(n)) throw r$1(d);
	return i;
}
function g({ run: e = i$1 } = {}) {
	async function t(t, n, i, a) {
		let o = [
			`application`,
			`secrets`,
			`service`,
			m(n),
			`name`,
			m(i)
		], s;
		try {
			s = await e(`/usr/bin/secret-tool`, [
				t,
				...t === `store` ? [`--label=secrets`] : t === `search` ? [`--all`, `--unlock`] : [],
				`--`,
				...o
			], { input: t === `store` ? m(a) : `` });
		} catch (e) {
			let t = p.has(e?.code) ? e.code : e?.code === `ENOENT` ? `ERR_SECRETS_UNAVAILABLE` : e?.code === `EACCES` || e?.code === `EPERM` ? `ERR_SECRETS_ACCESS_DENIED` : `ERR_SECRETS_STORE`;
			throw r$1(d, t);
		}
		if (!s || !Number.isInteger(s.code) || typeof s.stdout != `string` || typeof s.stderr != `string` || s.code !== 0) throw r$1(d);
		if (t === `search`) {
			let e = new Set([
				0,
				2,
				4
			].map((e) => `attribute.${o[e]} = ${o[e + 1]}\n`));
			if ((s.stderr.match(/[^\n]*\n|[^\n]+$/g) ?? []).some((t) => !e.has(t))) throw r$1(d);
			if (s.stdout === `` && s.stderr === ``) return !1;
			let t = /\[[^\r\n\]]+\]\nlabel = [^\r\n]*\nsecret = (secrets:v1:[A-Za-z0-9+/=]*)\ncreated = [^\r\n]*\nmodified = [^\r\n]*\n(?:schema = [^\r\n]*\n)?/gy, n = 0, i;
			for (; (i = t.exec(s.stdout)) !== null;) h(i[1]), n = t.lastIndex;
			if (n === 0 || n !== s.stdout.length) throw r$1(d);
			return !0;
		}
		if (s.stderr !== `` || t !== `lookup` && s.stdout !== ``) throw r$1(d);
		return t !== `lookup` || h(s.stdout);
	}
	return {
		async get(e, n) {
			return await t(`search`, e, n) ? t(`lookup`, e, n) : null;
		},
		async set(e, n, r) {
			await t(`store`, e, n, r);
		},
		async delete(e, n) {
			if (!await t(`search`, e, n)) return !1;
			if (await t(`clear`, e, n), await t(`search`, e, n)) throw r$1(d);
			return !0;
		}
	};
}
const _ = new URL("../assets/windows-DpVyGf8j.ps1", import.meta.url);
const v = `Windows credential operation failed`;
const y = /* @__PURE__ */ new Set([
	`ERR_SECRETS_UNAVAILABLE`,
	`ERR_SECRETS_TIMEOUT`,
	`ERR_SECRETS_OUTPUT_LIMIT`,
	`ERR_SECRETS_STORE`,
	`ERR_SECRETS_ACCESS_DENIED`
]);
function b({ run: e = i$1 } = {}) {
	let a;
	async function o(i, o, s, c) {
		let l = process.env.SystemRoot ?? process.env.SYSTEMROOT;
		if (typeof l != `string` || !/^[a-z]:\\/i.test(l) || l.includes(`\0`)) throw r$1(`Windows PowerShell is unavailable`, `ERR_SECRETS_UNAVAILABLE`);
		let u = n$1.win32.join(l, `System32`, `WindowsPowerShell`, `v1.0`, `powershell.exe`), d;
		try {
			a ??= readFile(_, `utf8`).then((e) => Buffer.from(e, `utf16le`).toString(`base64`)), d = await e(u, [
				`-NoLogo`,
				`-NoProfile`,
				`-NonInteractive`,
				`-InputFormat`,
				`Text`,
				`-OutputFormat`,
				`Text`,
				`-EncodedCommand`,
				await a
			], { input: JSON.stringify({
				operation: i,
				service: o,
				name: s,
				...i === `set` ? { value: c } : {}
			}) });
		} catch (e) {
			throw r$1(v, y.has(e?.code) ? e.code : `ERR_SECRETS_STORE`);
		}
		let f;
		try {
			if (!d || !Number.isInteger(d.code) || typeof d.stdout != `string` || (f = JSON.parse(d.stdout), !f || typeof f != `object` || Array.isArray(f) || Object.keys(f).length !== 1)) throw null;
		} catch {
			throw r$1(v);
		}
		if (d.code !== 0) {
			if (f.error === 1168 && i !== `set`) return i === `get` && null;
			let e = f.error === 5 ? `ERR_SECRETS_ACCESS_DENIED` : f.error === 1312 || f.error === 50 || f.error === `ERR_SECRETS_UNAVAILABLE` ? `ERR_SECRETS_UNAVAILABLE` : `ERR_SECRETS_STORE`;
			throw r$1(v, e);
		}
		if (d.stderr !== `` || !Object.hasOwn(f, `value`)) throw r$1(v);
		if (i === `get`) {
			if (f.value !== null && (typeof f.value != `string` || !f.value.isWellFormed() || Buffer.byteLength(f.value, `utf8`) > 2560)) throw r$1(v);
			return f.value;
		}
		if (i === `delete` && typeof f.value == `boolean`) return f.value;
		if (i !== `set` || f.value !== !0) throw r$1(v);
	}
	return {
		get: (e, t) => o(`get`, e, t),
		set: (e, t, n) => o(`set`, e, t, n),
		delete: (e, t) => o(`delete`, e, t)
	};
}
function x(e, t, n) {
	if (typeof e != `string`) throw TypeError(`${t} must be a string.`);
	if (!e.isWellFormed()) throw TypeError(`${t} must contain valid Unicode.`);
	if (t !== `value` && e.length === 0) throw TypeError(`${t} must not be empty.`);
	if (Buffer.byteLength(e, `utf8`) > n) throw RangeError(`${t} must not exceed ${n} UTF-8 bytes.`);
	return e;
}
function S(e, t) {
	let n = e[0] !== null && typeof e[0] == `object` && !Array.isArray(e[0]);
	if (e.length !== (n ? 1 : t ? 3 : 2)) throw TypeError(`Expected an options object or service, name` + (t ? `, value.` : `.`));
	let r = n ? e[0] : {
		service: e[0],
		name: e[1],
		value: e[2]
	};
	return [
		x(r.service, `service`, 256),
		x(r.name, `name`, 256),
		...t ? [x(r.value, `value`, 2560)] : []
	];
}
function C() {
	switch (process.platform) {
		case `darwin`: return u();
		case `linux`: return g();
		case `win32`: return b();
		default: throw r$1(`Native secret storage is supported on macOS, Linux, and Windows.`, `ERR_SECRETS_UNSUPPORTED`);
	}
}
function w(e = C) {
	let t, n = () => t ??= e();
	return Object.freeze({
		async get(...e) {
			let t = S(e, !1);
			return n().get(...t);
		},
		async set(...e) {
			let t = S(e, !0);
			await n().set(...t);
		},
		async delete(...e) {
			let t = S(e, !1);
			return n().delete(...t);
		}
	});
}
const T = w();
async function readModelSecret(e) {
	try {
		let t = await T.get({
			service: `eve`,
			name: e
		});
		if (t !== null && Buffer.byteLength(t) > 2560) throw Error();
		return t ?? void 0;
	} catch {
		throw Error(`Cannot read the OS secret store. Unlock it and retry /login.`);
	}
}
async function writeModelSecret(e, t) {
	try {
		if (Buffer.byteLength(t) > 2560) throw Error();
		await T.set({
			service: `eve`,
			name: e,
			value: t
		});
	} catch {
		throw Error(`Cannot save to the OS secret store. Unlock it and retry /login.`);
	}
}
let cachedVercelSession;
let cachedVercelSessionClientId;
async function writeVercelSession(e, t) {
	let { accessToken: n, expiresAt: r, ...i } = e;
	await writeModelSecret(`vercel`, JSON.stringify({
		clientId: t,
		...i
	})), cachedVercelSession = e, cachedVercelSessionClientId = t;
}
async function readVercelSession(e) {
	let t = await readModelSecret(`vercel`);
	if (t === void 0) return;
	let n;
	try {
		n = JSON.parse(t);
	} catch {
		throw Error(`Saved Vercel login is invalid. Run /login to sign in again.`);
	}
	if (isObject(n) && n.clientId === e) {
		if (typeof n.refreshToken != `string` || typeof n.teamId != `string` || typeof n.teamName != `string`) throw Error(`Saved Vercel login is invalid. Run /login to sign in again.`);
		return {
			accessToken: cachedVercelSessionClientId === e && cachedVercelSession?.refreshToken === n.refreshToken ? cachedVercelSession.accessToken : ``,
			refreshToken: n.refreshToken,
			expiresAt: cachedVercelSessionClientId === e && cachedVercelSession?.refreshToken === n.refreshToken ? cachedVercelSession.expiresAt : 0,
			teamId: n.teamId,
			teamName: n.teamName
		};
	}
}
function modelKeySecretName(e) {
	return e === `ai-gateway-key` ? e : `${e}-key`;
}
const MODEL_HELPERS = {
	chatgpt: {
		module: `eve/models/openai`,
		prefix: `chatgpt/`,
		defaultModel: `gpt-6-luna-fast`,
		provider: `codex`
	},
	openai: {
		module: `eve/models/openai`,
		prefix: `openai-api/`,
		defaultModel: `gpt-6-luna-fast`,
		provider: `openai`
	},
	anthropic: {
		module: `eve/models/anthropic`,
		prefix: `anthropic-api/`,
		defaultModel: `claude-sonnet-5`,
		provider: `anthropic`
	}
};
const KEY_ENV = {
	openai: `OPENAI_API_KEY`,
	anthropic: `ANTHROPIC_API_KEY`,
	"ai-gateway-key": `AI_GATEWAY_API_KEY`
};
async function resolveModelApiKey(e) {
	let t = process.env[KEY_ENV[e]];
	let n = isEveDevEnvironment() && process.env["EVE_MODEL_CONNECTION"] === e ? process.env.EVE_MODEL_KEY_SOURCE : void 0;
	if (t?.trim() && n !== `secret`) return t;
	if (isEveDevEnvironment() && n !== `environment`) {
		let t = await readModelSecret(modelKeySecretName(e));
		if (t) return t;
	}
	throw markMissingModelCredential(Error(n === `secret` ? `The selected saved API key is unavailable. Run /login to reconnect.` : `Set ${KEY_ENV[e]}${isEveDevEnvironment() ? ` or connect with /login` : ` in the server environment`}.`));
}
async function authJson(e, t = {}, n = 256e3, r = 15e3) {
	let i = AbortSignal.timeout(r);
	let a = await fetch(e, {
		...t,
		redirect: `error`,
		signal: t.signal ? AbortSignal.any([t.signal, i]) : i
	});
	let o = a.body?.getReader();
	let s = ``;
	let c = new TextDecoder();
	if (o) try {
		let e = 0;
		for (;;) {
			let t = await o.read();
			if (t.done) break;
			if (e += t.value.byteLength, e > n) throw Error(`Authentication response was too large. Retry /login.`);
			s += c.decode(t.value, { stream: !0 });
		}
		s += c.decode();
	} finally {
		await o.cancel();
	}
	let l;
	try {
		l = JSON.parse(s);
	} catch {
		throw Error(`The provider returned an invalid authentication response. Retry /login.`);
	}
	if (!isObject(l)) throw Error(`The provider returned an invalid authentication response. Retry /login.`);
	if (!a.ok && typeof l.error != `string`) throw Error(`Authentication failed (${a.status}). Retry /login.`);
	return l;
}
async function vercelOAuthEndpoints(e) {
	let t = await authJson(`https://vercel.com/.well-known/openid-configuration`, { signal: e });
	let endpoint = (e) => {
		let t = typeof e == `string` ? URL.parse(e) : null;
		if (!t || ![`https://vercel.com`, `https://api.vercel.com`].includes(t.origin) || t.username || t.password) throw Error(`Vercel returned an unexpected OAuth endpoint. Retry /login.`);
		return t.href;
	};
	return {
		device: endpoint(t.device_authorization_endpoint),
		token: endpoint(t.token_endpoint)
	};
}
function sessionFromToken(e, t) {
	if (typeof e.error == `string`) throw Error(`Vercel login expired. Retry /login.`);
	if (typeof e.access_token != `string` || typeof e.expires_in != `number` || !Number.isFinite(e.expires_in) || e.expires_in <= 0) throw Error(`Vercel did not return a usable token. Retry /login.`);
	let n = typeof e.refresh_token == `string` ? e.refresh_token : t?.refreshToken;
	if (!n) throw Error(`Vercel did not return a refresh token. Retry /login.`);
	return {
		accessToken: e.access_token,
		refreshToken: n,
		expiresAt: Date.now() + e.expires_in * 1e3,
		teamId: t?.teamId ?? ``,
		teamName: t?.teamName ?? ``
	};
}
async function resolveVercelSession(e) {
	let t = await readVercelSession("cl_HYyOPBNtFMfHhaUn9L4QPfTZz6TP47bp");
	if (!t) throw markMissingModelCredential(Error(`Sign in to Vercel with /login.`));
	if (t.expiresAt > Date.now() + 6e4 && t.accessToken !== e) return t;
	let n = join(homedir(), `.eve`, `auth`);
	await mkdir(n, {
		recursive: !0,
		mode: 448
	});
	let r = join(n, `vercel-refresh.lock`);
	let i = Date.now() + 35e3;
	for (;;) try {
		await mkdir(r);
		break;
	} catch (e) {
		if (!isErrnoCode(e, `EEXIST`)) throw e;
		let t = await stat(r).catch(() => void 0);
		if (t && Date.now() - t.mtimeMs > 3e5) {
			await rm(r, {
				recursive: !0,
				force: !0
			});
			continue;
		}
		if (Date.now() > i) throw Error(`Vercel credentials are busy. Close other eve sessions and retry /login.`);
		await setTimeout$1(100);
	}
	try {
		if (t = await readVercelSession("cl_HYyOPBNtFMfHhaUn9L4QPfTZz6TP47bp"), !t) throw markMissingModelCredential(Error(`Sign in to Vercel with /login.`));
		return t.expiresAt > Date.now() + 6e4 && t.accessToken !== e || (t = sessionFromToken(await authJson((await vercelOAuthEndpoints()).token, {
			method: `POST`,
			body: new URLSearchParams({
				client_id: "cl_HYyOPBNtFMfHhaUn9L4QPfTZz6TP47bp",
				grant_type: `refresh_token`,
				refresh_token: t.refreshToken
			})
		}), t), await writeVercelSession(t, "cl_HYyOPBNtFMfHhaUn9L4QPfTZz6TP47bp")), t;
	} finally {
		await rm(r, {
			recursive: !0,
			force: !0
		});
	}
}
function developmentModelBrokerAvailable() {
	return isEveDevEnvironment() && !!(process.env.EVE_DEV_CONTROL_URL && process.env["EVE_DEV_WORKFLOW_TRANSPORT_SECRET"]);
}
async function readDevelopmentModelCredential(e, t, n) {
	if (!developmentModelBrokerAvailable()) return;
	let r = new URL("/eve/v1/dev/internal/model-credential", process.env.EVE_DEV_CONTROL_URL);
	if (!isLoopbackHostname(r.hostname) || r.protocol !== `http:` || r.username || r.password) throw Error(`The local model connection is unavailable. Restart eve dev.`);
	r.searchParams.set(`provider`, e);
	let i = { ["x-eve-dev-workflow-transport"]: process.env["EVE_DEV_WORKFLOW_TRANSPORT_SECRET"] };
	t && (i["x-eve-model-rejected-token-sha256"] = createHash(`sha256`).update(t).digest(`hex`));
	let a = await authJson(r.href, {
		headers: i,
		signal: n
	}, 256e3, 75e3);
	if (typeof a.token != `string` || !a.token || ![
		`api-key`,
		`oauth`,
		`oidc`
	].includes(String(a.kind))) throw e === `gateway` && a.reason === `missing-credentials` ? createGatewayMissingCredentialsError() : Error(`The model connection is unavailable. Run /login to reconnect.`);
	return {
		kind: a.kind,
		token: a.token,
		...typeof a.teamId == `string` && { teamId: a.teamId },
		...typeof a.teamName == `string` && { teamName: a.teamName },
		...typeof a.accountId == `string` && { accountId: a.accountId },
		...typeof a.accountLabel == `string` && { accountLabel: a.accountLabel }
	};
}
async function readObject(e) {
	try {
		let t = await readFile(e, `utf8`);
		if (Buffer.byteLength(t) > 65536) return;
		let n = JSON.parse(t);
		return isObject(n) ? n : void 0;
	} catch {
		return;
	}
}
async function readCliConfiguration() {
	let e = homedir();
	let t = process.platform === `darwin` ? join(e, `Library`, `Application Support`) : process.platform === `win32` ? process.env.APPDATA ?? join(e, `AppData`, `Roaming`) : process.env.XDG_DATA_HOME ?? join(e, `.local`, `share`);
	for (let n of [
		join(t, `com.vercel.cli`),
		join(e, `.now`),
		join(t, `now`)
	]) {
		let e = await readObject(join(n, `config.json`));
		if (e !== void 0) return {
			directory: n,
			config: e,
			teamId: typeof e.currentTeam == `string` ? e.currentTeam : void 0
		};
	}
}
async function readVercelCliConnection() {
	let e = await readCliConfiguration();
	if (!e?.teamId) return;
	let t = await readCliToken(e);
	return t === void 0 ? void 0 : {
		token: t,
		teamId: e.teamId
	};
}
async function readCliToken(e) {
	if (process.env.VERCEL_TOKEN) return process.env.VERCEL_TOKEN;
	if (!e) return;
	let { directory: t, config: n } = e;
	let r = process.env.VERCEL_TOKEN_STORAGE ?? n.credStorage ?? `file`;
	let i = join(t, `auth.json`);
	let a;
	if (r === `file` && (a = await readObject(i)), !a && (r === `keyring` || r === `auto`)) {
		let e = `cli:${createHash(`sha256`).update(i).digest(`hex`).slice(0, 16)}`;
		try {
			let t = await readCliKeyring(e);
			let n = t && t.length <= 65536 ? JSON.parse(t) : void 0;
			isObject(n) && (a = n);
		} catch {
			if (r === `keyring`) return;
		}
		!a && r === `auto` && (a = await readObject(i));
	}
	if (typeof a?.token == `string` && a.token) return a.token;
}
async function refreshVercelCliConnection() {
	try {
		await promisify(execFile)(`vercel`, [`whoami`], {
			timeout: 15e3,
			maxBuffer: 65536,
			windowsHide: !0
		});
	} catch {
		throw Error(`Vercel CLI access expired. Run /login to reconnect.`);
	}
}
async function readCliKeyring(e) {
	for (let t of (process.env.PATH ?? ``).split(delimiter)) try {
		let n = await realpath(join(t, process.platform === `win32` ? `vercel.cmd` : `vercel`));
		let r = createRequire(n);
		process.platform === `win32` && (r = createRequire(r.resolve(`vercel/package.json`)));
		try {
			r = createRequire(r.resolve(`@vercel/cli-auth/package.json`));
		} catch {}
		return new (r("@napi-rs/keyring")).Entry(`com.vercel.vercel-cli`, e).getPassword() ?? void 0;
	} catch {}
}
const MISSING_VERCEL_OIDC_ERROR = /Unable to find project root directory|project\.json not found|No project specified|Expected a string-valued projectId property|No authentication found|No existing credentials found|Unable to find (?:a usable )?Vercel CLI|The Vercel OIDC token file is empty|Token refresh only supported in node server environments/i;
function isMissingVercelOidcError(e) {
	return isErrnoCode(e, `ENOENT`) ? !0 : e instanceof Error && MISSING_VERCEL_OIDC_ERROR.test(e.message);
}
function rethrowMissingGatewayCredentials(e) {
	throw isMissingModelCredentialError(e) ? createGatewayMissingCredentialsError() : e;
}
async function resolveGatewayModelCredential(e) {
	let t = process.env["EVE_MODEL_CONNECTION"];
	if (t === `vercel` || t === `vercel-cli`) {
		t === `vercel-cli` && e && await refreshVercelCliConnection();
		let n = t === `vercel` ? await resolveVercelSession(e).catch(rethrowMissingGatewayCredentials) : await readVercelCliConnection();
		if (!n) throw createGatewayMissingCredentialsError();
		return {
			kind: `oauth`,
			token: `accessToken` in n ? n.accessToken : n.token,
			teamId: process.env.EVE_MODEL_TEAM ?? n.teamId,
			teamName: process.env.EVE_MODEL_TEAM_NAME ?? (`teamName` in n ? n.teamName : n.teamId)
		};
	}
	return t === `ai-gateway-key` ? {
		kind: `api-key`,
		token: await resolveModelApiKey(`ai-gateway-key`).catch(rethrowMissingGatewayCredentials)
	} : t !== `ai-gateway-project` && process.env.AI_GATEWAY_API_KEY?.trim() ? {
		kind: `api-key`,
		token: process.env.AI_GATEWAY_API_KEY
	} : {
		kind: `oidc`,
		token: await a$1().catch((e) => {
			throw isMissingVercelOidcError(e) ? createGatewayMissingCredentialsError() : e;
		})
	};
}
function resolveRuntimeCompilerArtifactPaths(e) {
	let t = normalizeFilesystemPath(e);
	let n = `${t}/.eve/discovery`;
	let r = `${t}/.eve/compile`;
	return {
		appRoot: t,
		compiledManifestPath: `${r}/compiled-agent-manifest.json`,
		compileDirectoryPath: r,
		compileMetadataPath: `${r}/compile-metadata.json`,
		diagnosticsPath: `${n}/diagnostics.json`,
		discoveryDirectoryPath: n,
		discoveryManifestPath: `${n}/agent-discovery-manifest.json`,
		modelMetadataPath: `${r}/model-metadata.json`,
		moduleMapPath: `${r}/module-map.mjs`,
		sandboxPreparedArtifactsPath: `${r}/sandbox-prepared-artifacts.json`
	};
}
function normalizeFilesystemPath(e) {
	let t = e.replaceAll(`\\`, `/`);
	return t === `/` ? t : t.replace(/\/+$/, ``);
}
function createRuntimeSession(e = `test-session`) {
	return {
		bundleCache: /* @__PURE__ */ new Map(),
		bundleCacheKeyBySourceKey: /* @__PURE__ */ new Map(),
		compiledArtifacts: null,
		describedAgents: /* @__PURE__ */ new Map(),
		id: e,
		skillFiles: null
	};
}
function setRuntimeSessionCompiledArtifacts(e, t) {
	let n = e.compiledArtifacts;
	n !== null && isSameCompiledArtifactSnapshot(n, t) || (e.bundleCache.clear(), e.bundleCacheKeyBySourceKey.clear(), e.describedAgents.clear()), e.compiledArtifacts = t;
}
function isSameCompiledArtifactSnapshot(e, t) {
	let n = e.metadata?.discovery.sourceGraphHash;
	let r = t.metadata?.discovery.sourceGraphHash;
	return n && r ? n === r && JSON.stringify(e.sandboxPreparedArtifacts) === JSON.stringify(t.sandboxPreparedArtifacts) : e.manifest === t.manifest && e.moduleMap === t.moduleMap && e.metadata === t.metadata;
}
const runtimeSessionStorage = new AsyncLocalStorage();
let processDefaultSession;
function resolveProcessDefaultSession() {
	return processDefaultSession ??= createRuntimeSession(`process-default`), processDefaultSession;
}
function getActiveRuntimeSession() {
	return runtimeSessionStorage.getStore() ?? resolveProcessDefaultSession();
}
function installBundledCompiledArtifacts(e) {
	setRuntimeSessionCompiledArtifacts(getActiveRuntimeSession(), {
		manifest: e.manifest,
		metadata: e.metadata,
		modelMetadata: e.modelMetadata,
		moduleMap: e.moduleMap,
		sandboxPreparedArtifacts: e.sandboxPreparedArtifacts
	});
}
function readBundledCompiledArtifacts() {
	return getActiveRuntimeSession().compiledArtifacts;
}
function t(e) {
	return e instanceof Object && `name` in e && (e.name === `ZodError` || e.name === `$ZodError`) && `issues` in e && Array.isArray(e.issues);
}
var n = `ZodValidationError`;
var r = class extends Error {
	name;
	details;
	constructor(e, t) {
		super(e, t), this.name = n, this.details = i(t);
	}
	toString() {
		return this.message;
	}
};
function i(e) {
	if (e) {
		let n = e.cause;
		if (t(n)) return n.issues;
	}
	return [];
}
function f(e) {
	return e.description ?? ``;
}
function O(e) {
	return e.length !== 0;
}
var k = /[$_\p{ID_Start}][$\u200c\u200d\p{ID_Continue}]*/u;
function A(e) {
	if (e.length === 1) {
		let t = e[0];
		return typeof t == `symbol` && (t = f(t)), t.toString() || `""`;
	}
	return e.reduce((e, t) => typeof t == `number` ? e + `[` + t.toString() + `]` : (typeof t == `symbol` && (t = f(t)), t.includes(`"`) ? e + `["` + j(t) + `"]` : k.test(t) ? e + (e.length === 0 ? `` : `.`) + t : e + `["` + t + `"]`), ``);
}
function j(e) {
	return e.replace(/"/g, `\\"`);
}
function M(e) {
	return e.length === 0 ? e : e.charAt(0).toUpperCase() + e.slice(1);
}
var N = {
	prefix: `Validation error`,
	prefixSeparator: `: `,
	maxIssuesInMessage: 99,
	unionSeparator: ` or `,
	issueSeparator: `; `,
	includePath: !0,
	forceTitleCase: !0
};
function P(e = {}) {
	let t = {
		...N,
		...e
	};
	return function(e) {
		return I(e.slice(0, t.maxIssuesInMessage).map((e) => F(e, t)).join(t.issueSeparator), t);
	};
}
function F(e, t) {
	if (e.code === `invalid_union` && O(e.errors)) {
		let n = e.errors.map((n) => n.map((n) => F({
			...n,
			path: e.path.concat(n.path)
		}, t)).join(t.issueSeparator));
		return Array.from(new Set(n)).join(t.unionSeparator);
	}
	let n = [];
	t.forceTitleCase ? n.push(M(e.message)) : n.push(e.message);
	pathCondition: if (t.includePath && e.path !== void 0 && O(e.path)) {
		if (e.path.length === 1) {
			let t = e.path[0];
			if (typeof t == `number`) {
				n.push(` at index ${t}`);
				break pathCondition;
			}
		}
		n.push(` at "${A(e.path)}"`);
	}
	return n.join(``);
}
function I(e, t) {
	return t.prefix == null ? e.length > 0 ? e : N.prefix : e.length > 0 ? [t.prefix, e].join(t.prefixSeparator) : t.prefix;
}
function R(e, t = {}) {
	let n = e.issues;
	let i;
	return i = O(n) ? z(t)(n) : e.message, new r(i, { cause: e });
}
function z(e) {
	return `messageBuilder` in e ? e.messageBuilder : P(e);
}
var B = (e = {}) => (n) => t(n) ? R(n, e) : n instanceof Error ? new r(n.message, { cause: n }) : new r(`Unknown error`);
function V(e, t = {}) {
	return B(t)(e);
}
function formatValidationError(e) {
	return V(e, { prefix: void 0 }).message;
}
const BUNDLED_MANIFEST_SOURCE = `bundled compiled manifest`;
var LoadCompiledManifestError = class extends Error {
	manifestPath;
	constructor(e, t) {
		super(e), this.name = `LoadCompiledManifestError`, t !== void 0 && (this.manifestPath = t);
	}
};
async function loadCompiledManifest(e) {
	if (e.compiledArtifactsSource.kind === `memory`) return e.compiledArtifactsSource.manifest;
	let t = e.compiledArtifactsSource.kind === `disk` ? resolveRuntimeCompilerArtifactPaths(e.compiledArtifactsSource.appRoot).compiledManifestPath : void 0;
	if (t !== void 0) {
		let { readFile: e } = await import(`node:fs/promises`);
		let n;
		try {
			n = JSON.parse(await e(t, `utf8`));
		} catch (e) {
			throw new LoadCompiledManifestError(formatLoadErrorMessage(e), t);
		}
		return checkCompiledManifest(await parseCompiledManifest(n, t), t);
	}
	let n = readBundledCompiledArtifacts();
	if (n !== null) return checkCompiledManifest(n.manifest, BUNDLED_MANIFEST_SOURCE);
	throw new LoadCompiledManifestError(`Compiled manifest is unavailable without an app root or bundled compiled artifacts.`, BUNDLED_MANIFEST_SOURCE);
}
async function parseCompiledManifest(e, t) {
	let { compiledAgentManifestSchema: n } = await import("./_38.mjs");
	let r = n.safeParse(e);
	if (!r.success) throw new LoadCompiledManifestError(`Expected "${t}" to contain a valid compiled eve agent manifest. ${formatValidationError(r.error)}`, t);
	return r.data;
}
function checkCompiledManifest(e, t) {
	try {
		validateCompiledAgentManifest(e);
	} catch (e) {
		throw new LoadCompiledManifestError(`Expected "${t}" to contain a semantically valid compiled eve agent manifest. ${formatLoadErrorMessage(e)}`, t);
	}
	return e;
}
function formatLoadErrorMessage(e) {
	return e instanceof Error ? e.message : `Unknown manifest load failure.`;
}
export { MODEL_HELPERS, T, createBundledRuntimeCompiledArtifactsSource, createDiskRuntimeCompiledArtifactsSource, developmentModelBrokerAvailable, formatValidationError, getActiveRuntimeSession, getRuntimeCompiledArtifactsCacheKey, getRuntimeCompiledArtifactsSandboxAppRoot, installBundledCompiledArtifacts, loadCompiledManifest, readBundledCompiledArtifacts, readDevelopmentModelCredential, resolveGatewayModelCredential, resolveRuntimeCompilerArtifactPaths };
