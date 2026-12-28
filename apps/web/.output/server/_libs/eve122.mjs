import "./eve3.mjs";
import "./eve4.mjs";
import { getConnectionFastPaths, withSessionFastPaths } from "./eve104.mjs";
import "./eve106.mjs";
import { join, posix } from "node:path";
const STABLE_ID_BASE = "eve";
const workflowEntryReference = { workflowId: `workflow//${STABLE_ID_BASE}//workflowEntry` };
const sessionTimeoutWorkflowReference = { workflowId: `workflow//${STABLE_ID_BASE}//sessionTimeoutWorkflow` };
const workflowToolRunWorkflowReference = { workflowId: `workflow//${STABLE_ID_BASE}//workflowToolRunWorkflow` };
const subscriptionWorkflowReference = { workflowId: `workflow//${STABLE_ID_BASE}//subscriptionWorkflow` };
const subscriptionDeliveryWorkflowReference = { workflowId: `workflow//${STABLE_ID_BASE}//subscriptionDeliveryWorkflow` };
const subscriptionKeyWorkflowReference = { workflowId: `workflow//${STABLE_ID_BASE}//subscriptionKeyWorkflow` };
function resolveSandboxCacheDirectory(e) {
	return join(e, `.eve`, `sandbox-cache`);
}
const disposals = /* @__PURE__ */ new WeakMap();
const poolings = /* @__PURE__ */ new WeakMap();
function withSandboxConnectionDisposal(e, t, n) {
	let r;
	return disposals.set(e, () => r ??= t()), n !== void 0 && poolings.set(e, n), e;
}
function sandboxConnectionDisposal(e) {
	return disposals.get(e);
}
function sandboxConnectionPooling(e) {
	return poolings.get(e);
}
const CACHED_REF_BYTES_LIMIT = 67108864;
const cachedRefBytes = /* @__PURE__ */ new Map();
const activeRefReads = /* @__PURE__ */ new Map();
let cachedRefBytesTotal = 0;
function cacheKey(e, t, n) {
	return JSON.stringify([
		e,
		t ?? null,
		n.path,
		n.size,
		n.mediaType
	]);
}
function deleteEntry(e, t) {
	cachedRefBytes.delete(e), cachedRefBytesTotal -= t.bytes.byteLength;
}
function normalizePath(e) {
	let t = posix.normalize(e);
	return t.length > 1 && t.endsWith(`/`) ? t.slice(0, -1) : t;
}
function matchesPaths(e, t) {
	return t.some((t) => e === t || e.startsWith(t === `/` ? `/` : `${t}/`));
}
function readCachedRefBytes(e, t, n) {
	if (t === null) return;
	let r = cacheKey(e, t, n);
	let i = cachedRefBytes.get(r);
	return i !== void 0 && (cachedRefBytes.delete(r), cachedRefBytes.set(r, i)), i?.bytes;
}
async function readThroughRefCache(e, t, n, r) {
	let i = {
		path: normalizePath(t.path),
		stale: !1
	};
	let a = activeRefReads.get(e);
	a === void 0 && (a = /* @__PURE__ */ new Set(), activeRefReads.set(e, a)), a.add(i);
	try {
		let a = await n();
		return a !== null && !i.stale && cacheRefBytes(e, r(), t, a), a;
	} finally {
		a.delete(i), a.size === 0 && activeRefReads.delete(e);
	}
}
function cacheRefBytes(e, t, n, r) {
	if (t === null || r.byteLength > CACHED_REF_BYTES_LIMIT) return;
	let i = cacheKey(e, t, n);
	if (!cachedRefBytes.has(i)) {
		cachedRefBytes.set(i, {
			bytes: Buffer.from(r),
			path: normalizePath(n.path),
			scope: e
		}), cachedRefBytesTotal += r.byteLength;
		for (let [e, t] of cachedRefBytes) {
			if (cachedRefBytesTotal <= CACHED_REF_BYTES_LIMIT) break;
			deleteEntry(e, t);
		}
	}
}
function evictCachedRefs(e, t) {
	if (t !== void 0 && t.length === 0) return;
	let n = t?.map(normalizePath);
	let r = activeRefReads.get(e);
	if (r !== void 0) for (let e of r) (n === void 0 || matchesPaths(e.path, n)) && (e.stale = !0);
	if (cachedRefBytes.size !== 0) for (let [t, r] of cachedRefBytes) r.scope === e && (n === void 0 || matchesPaths(r.path, n)) && deleteEntry(t, r);
}
function clearSandboxRunning(e) {
	return e?.running === void 0 ? e : { session: e.session };
}
function markSandboxRunning(e, t) {
	return t === void 0 ? e : {
		...e,
		sandboxState: {
			session: e.sandboxState?.session ?? null,
			running: { idleTimeoutMs: t }
		}
	};
}
function isRetiredSandboxSessionState(e) {
	return e.providerName === void 0 || e.providerName === `microsandbox`;
}
const adopters = /* @__PURE__ */ new WeakMap();
function withAdoptedSandboxSessionStates(e, t) {
	return adopters.set(e, t), e;
}
function resolvePersistedSandboxSessionState(e, t) {
	if (e == null || isRetiredSandboxSessionState(e)) return null;
	if (t === void 0 || e.providerName === t.providerName) return e;
	let n = adopters.get(t.implementation)?.(e);
	return n === void 0 ? e : {
		...e,
		providerName: t.providerName,
		state: n,
		stateProtocolVersion: t.stateProtocolVersion
	};
}
const recordedSandboxProviderLookups = /* @__PURE__ */ new WeakMap();
function withRecordedSandboxProvider(e, t) {
	return recordedSandboxProviderLookups.set(e, t), e;
}
async function resolveRecordedSandboxProvider(e, t, n) {
	let r = recordedSandboxProviderLookups.get(e.implementation);
	return r === void 0 ? {
		implementation: e.implementation,
		state: t
	} : r(t, await n());
}
function recordedSandboxStopsIdle(e, t) {
	if (t == null) return !0;
	let n = recordedSandboxProviderLookups.get(e.implementation);
	let r = n === void 0 ? e : n(t.state, void 0);
	return r === void 0 || r.implementation.onSessionIdle !== void 0;
}
var ToolSessionSandboxUnsupportedError = class extends Error {
	constructor(e) {
		super(`Sandbox provider "${e}" cannot keep a sandbox between invokeTool calls, so a call with a key cannot open one. Call without a key for a sandbox that lasts one call, or use Vercel Sandbox, just-bash, or a custom provider that sets \`toolSessions: true\`.`), this.name = `ToolSessionSandboxUnsupportedError`;
	}
};
var SandboxSessionGoneError = class SandboxSessionGoneError extends Error {
	constructor(e) {
		super(e), this.name = `SandboxSessionGoneError`;
	}
	static is(e) {
		return e instanceof SandboxSessionGoneError || e instanceof Error && e.name === `SandboxSessionGoneError`;
	}
};
async function streamToBuffer(e, t) {
	let n = t?.maxBytes;
	let r = [];
	let i = 0;
	let a = e.getReader();
	try {
		for (;;) {
			let { done: e, value: o } = await a.read();
			if (e) break;
			if (n !== void 0 && i + o.byteLength > n) {
				let e = n - i;
				e > 0 && r.push(o.subarray(0, e)), i = n, t?.onOverflow?.(), await a.cancel().catch(() => {});
				break;
			}
			r.push(o), i += o.byteLength;
		}
	} finally {
		a.releaseLock();
	}
	return Buffer.concat(r, i);
}
function bufferToStream(e) {
	return new ReadableStream({ start(t) {
		t.enqueue(e), t.close();
	} });
}
const MAX_INTERNAL_COMMAND_OUTPUT_BYTES = 4194304;
const SANDBOX_AGENT_ENV = { AI_AGENT: `eve` };
function createConnectionSession(e, t) {
	let evict = (e) => {
		t !== void 0 && evictCachedRefs(t, e);
	};
	let n = e.workspaceRoot ?? "/workspace";
	if (!posix.isAbsolute(n)) throw Error(`Sandbox connection workspaceRoot must be an absolute path, but received "${n}".`);
	let resolveSandboxPath = (e) => posix.resolve(n, e);
	async function read(t) {
		return await e.readFile({
			signal: t.signal,
			path: resolveSandboxPath(t.path)
		});
	}
	async function readBytes(e) {
		let t = await read(e);
		return t === null ? null : ArrayBuffer.isView(t) ? Buffer.from(t) : await streamToBuffer(t);
	}
	async function writeFiles(t) {
		let n = t.files.map((e) => ({
			content: e.content,
			path: resolveSandboxPath(e.path)
		}));
		try {
			await e.writeFiles({
				signal: t.signal,
				files: n
			});
		} finally {
			evict(n.map((e) => e.path));
		}
	}
	async function write(e, t) {
		await writeFiles({
			signal: e.signal,
			files: [{
				content: t,
				path: e.path
			}]
		});
	}
	function trackSpawnedProcess(e) {
		return t === void 0 ? e : {
			...e.pid !== void 0 && { pid: e.pid },
			...e.stdin !== void 0 && { stdin: e.stdin },
			async kill() {
				try {
					await e.kill();
				} finally {
					evict();
				}
			},
			stderr: e.stderr,
			stdout: e.stdout,
			async wait() {
				try {
					return await e.wait();
				} finally {
					evict();
				}
			}
		};
	}
	async function rawSpawn(t) {
		let n = await e.spawn({
			signal: t.signal,
			stdin: t.stdin,
			command: t.command,
			env: t.env ?? {},
			workingDirectory: resolveSandboxPath(t.workingDirectory ?? `.`)
		});
		if (t.stdin === !0 && n.stdin === void 0) throw await Promise.resolve(n.kill()).catch(() => void 0), Error("This sandbox provider does not support `stdin` on spawn.");
		return n;
	}
	async function spawnMutating(e) {
		evict();
		try {
			return trackSpawnedProcess(await e());
		} finally {
			evict();
		}
	}
	let r = getConnectionFastPaths(e);
	let i = {
		resolvePath: resolveSandboxPath,
		async run(e) {
			evict();
			try {
				return r?.runLogin === void 0 ? await runSpawnedCommand(rawSpawn, e) : await r.runLogin({
					command: e.command,
					env: e.env ?? {},
					signal: e.signal,
					workingDirectory: resolveSandboxPath(e.workingDirectory ?? `.`)
				});
			} finally {
				evict();
			}
		},
		spawn: (e) => spawnMutating(() => rawSpawn(e)),
		async readFile(e) {
			let t = await read(e);
			return t === null || !ArrayBuffer.isView(t) ? t : bufferToStream(new Uint8Array(t.buffer, t.byteOffset, t.byteLength));
		},
		readBinaryFile: (e) => readBytes(e),
		async readTextFile(e) {
			validateReadTextFileOptions(e);
			let t = await readBytes(e);
			return t === null ? null : applyLineRange(decodeBytes(t, e.encoding ?? `utf-8`), e);
		},
		async writeFile(e) {
			await write(e, await streamToBuffer(e.content));
		},
		async writeBinaryFile(e) {
			await write(e, Buffer.from(e.content));
		},
		async writeTextFile(e) {
			let t = e.encoding ?? `utf-8`;
			await write(e, Buffer.from(e.content, t));
		},
		writeFiles,
		async removePath(t) {
			let n = resolveSandboxPath(t.path);
			try {
				await e.removePath({
					signal: t.signal,
					force: t.force,
					path: n,
					recursive: t.recursive
				});
			} finally {
				evict([n]);
			}
		}
	};
	let a = e.extensions ?? {};
	let o = Object.keys(a).filter((e) => Object.hasOwn(i, e) || e === `delete` || e === `stop`);
	if (o.length > 0) throw Error(`Sandbox connection extensions cannot replace the session members eve provides: ${o.join(`, `)}. Rename them.`);
	let s = {
		...a,
		...i
	};
	let c = r?.jobsRoot;
	let l = r?.runFast;
	let u = r?.skillsRoot;
	let d = r?.spawnBounded;
	if (c !== void 0 && !posix.isAbsolute(c)) throw Error(`Sandbox connection jobsRoot must be an absolute path, but received "${c}".`);
	if (u !== void 0 && !posix.isAbsolute(u)) throw Error(`Sandbox connection skillsRoot must be an absolute path, but received "${u}".`);
	return withSessionFastPaths(s, {
		...c !== void 0 && { jobsRoot: c },
		runFast: async (e) => {
			e.mutates === !0 && evict();
			try {
				if (l !== void 0) {
					let t = await l({
						command: e.command,
						env: e.env ?? {},
						signal: e.signal,
						workingDirectory: resolveSandboxPath(e.workingDirectory ?? `.`)
					});
					if (e.maxOutputBytes !== void 0) {
						let n = resolveInternalMaxOutputBytes(e.maxOutputBytes);
						if (Buffer.byteLength(t.stdout) > n || Buffer.byteLength(t.stderr) > n) throw Error(`Sandbox internal command output exceeded the ${n}-byte limit.`);
					}
					return t;
				}
				return await runSpawnedCommand(rawSpawn, e, resolveInternalMaxOutputBytes(e.maxOutputBytes));
			} finally {
				e.mutates === !0 && evict();
			}
		},
		...u !== void 0 && { skillsRoot: u },
		...d !== void 0 && { spawnBounded: (e) => spawnMutating(() => d({
			command: e.command,
			env: e.env ?? {},
			signal: e.signal,
			workingDirectory: resolveSandboxPath(e.workingDirectory ?? `.`)
		})) }
	}), s;
}
function resolveInternalMaxOutputBytes(e) {
	return e === void 0 ? MAX_INTERNAL_COMMAND_OUTPUT_BYTES : Math.min(Math.max(1, Math.floor(e)), MAX_INTERNAL_COMMAND_OUTPUT_BYTES);
}
async function runSpawnedCommand(e, t, n) {
	let r = await e(t);
	let i = !1;
	let a = n === void 0 ? void 0 : () => {
		i || (i = !0, Promise.resolve(r.kill()).catch(() => void 0));
	};
	let [o, s, { exitCode: c }] = await Promise.all([
		collectStreamToString(r.stdout, n, a),
		collectStreamToString(r.stderr, n, a),
		r.wait()
	]);
	if (i) throw Error(`Sandbox internal command output exceeded the ${n}-byte limit.`);
	return {
		exitCode: c,
		stderr: s,
		stdout: o
	};
}
async function collectStreamToString(e, t, n) {
	let r = await streamToBuffer(e, t === void 0 ? void 0 : {
		maxBytes: t,
		onOverflow: n
	});
	return new TextDecoder().decode(r);
}
function validateReadTextFileOptions(e) {
	let { startLine: t, endLine: n } = e;
	if (t !== void 0 && (!Number.isInteger(t) || t < 1)) throw Error(`startLine must be a positive integer (1-based).`);
	if (n !== void 0 && (!Number.isInteger(n) || n < 1)) throw Error(`endLine must be a positive integer (1-based).`);
	if (t !== void 0 && n !== void 0 && t > n) throw Error(`startLine must not be greater than endLine.`);
}
function splitLinesPreservingEndings(e) {
	let t = [];
	let n = 0;
	for (let r = 0; r < e.length; r++) e[r] === `\r` ? r + 1 < e.length && e[r + 1] === `
` ? (t.push(e.slice(n, r + 2)), n = r + 2, r++) : (t.push(e.slice(n, r + 1)), n = r + 1) : e[r] === `
` && (t.push(e.slice(n, r + 1)), n = r + 1);
	return n < e.length && t.push(e.slice(n)), t;
}
function applyLineRange(e, t) {
	if (t.startLine === void 0 && t.endLine === void 0) return e;
	let n = splitLinesPreservingEndings(e);
	let r = n.length;
	let i = t.startLine ?? 1;
	let a = Math.min(t.endLine ?? r, r);
	return i > r ? `` : n.slice(i - 1, a).join(``);
}
function decodeBytes(e, t) {
	return t === `utf-8` || t === `utf8` ? new TextDecoder(`utf-8`, { fatal: !0 }).decode(e) : Buffer.from(e.buffer, e.byteOffset, e.byteLength).toString(t);
}
var SandboxTemplateNotProvisionedError = class SandboxTemplateNotProvisionedError extends Error {
	providerName;
	templateKey;
	constructor(e) {
		super(`nodeId` in e ? `No prepared "${e.providerName}" sandbox environment is recorded for agent node "${e.nodeId}". eve prepares sandbox environments during \`eve build\` and never prepares them in production. Run \`eve build\` without \`--skip-sandbox-prewarm\` and deploy that output with this runtime.` : `Sandbox template "${e.templateKey}" for provider "${e.providerName}" is not available to this runtime. ` + (e.reason === void 0 ? `` : `${e.reason} `) + "The runtime only uses templates that `eve build` prepared and never recreates them. Run `eve build` again and deploy its output."), this.name = `SandboxTemplateNotProvisionedError`, this.providerName = e.providerName, this.templateKey = `nodeId` in e ? e.nodeId : e.templateKey;
	}
	static is(e) {
		return e instanceof SandboxTemplateNotProvisionedError || typeof e == `object` && !!e && Reflect.get(e, `name`) === `SandboxTemplateNotProvisionedError` && typeof Reflect.get(e, `providerName`) == `string` && typeof Reflect.get(e, `templateKey`) == `string`;
	}
};
export { SANDBOX_AGENT_ENV, SandboxSessionGoneError, SandboxTemplateNotProvisionedError, ToolSessionSandboxUnsupportedError, cacheRefBytes, clearSandboxRunning, createConnectionSession, evictCachedRefs, isRetiredSandboxSessionState, markSandboxRunning, readCachedRefBytes, readThroughRefCache, recordedSandboxStopsIdle, resolvePersistedSandboxSessionState, resolveRecordedSandboxProvider, resolveSandboxCacheDirectory, sandboxConnectionDisposal, sandboxConnectionPooling, sessionTimeoutWorkflowReference, streamToBuffer, subscriptionDeliveryWorkflowReference, subscriptionKeyWorkflowReference, subscriptionWorkflowReference, withAdoptedSandboxSessionStates, withRecordedSandboxProvider, withSandboxConnectionDisposal, workflowEntryReference, workflowToolRunWorkflowReference };
