import { defineSandbox } from "./eve39.mjs";
import { DefaultSandbox, createSandboxProviderIdentity, defineSandboxProvider, invalidPreparedSandboxArtifactError, invalidSandboxSessionStateError, resolveLocalProviderSessionRootPath } from "./eve125.mjs";
import { isErrnoCode, isObject } from "./eve6.mjs";
import { isPathInsideOrEqual } from "./eve4.mjs";
import { withConnectionFastPaths } from "./eve104.mjs";
import "./eve115.mjs";
import { SANDBOX_AGENT_ENV, SandboxSessionGoneError, streamToBuffer } from "./eve122.mjs";
import { basename, dirname, isAbsolute, join, posix, resolve } from "node:path";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { constants as constants$2 } from "node:os";
import { spawn } from "node:child_process";
import { Readable, Writable } from "node:stream";
const CAPTURE_WORKSPACE_ROOT = `/__eve_host_prepare_workspace__`;
const CAPTURE_SKILLS_ROOT = `/__eve_host_prepare_skills__`;
const MAX_FAST_OUTPUT_BYTES = 4194304;
const DEFAULT_STRIPPED_ENV_KEYS = /* @__PURE__ */ new Set([
	`AI_GATEWAY_API_KEY`,
	`ANTHROPIC_API_KEY`,
	`EVE_DEV`,
	`EVE_EVAL_AUTH_TOKEN`,
	`EVE_EVAL_OIDC_TOKEN`,
	`EVE_INBOX_HANDLE_SECRET`,
	`EVE_SELF_MODIFICATION_GITHUB_TOKEN`,
	`GOOGLE_GENERATIVE_AI_API_KEY`,
	`HOST`,
	`NITRO_HOST`,
	`NITRO_PORT`,
	`NODE_ENV`,
	`OPENAI_API_KEY`,
	`PORT`,
	`VERCEL_AUTOMATION_BYPASS_SECRET`,
	`VERCEL_OIDC_TOKEN`,
	`VERCEL_TOKEN`,
	`WORKFLOW_LOCAL_BASE_URL`
]);
const activeProcessesBySession = /* @__PURE__ */ new Map();
const activeJobsDirs = /* @__PURE__ */ new Set();
const lingeringProcessGroups = /* @__PURE__ */ new Set();
let lingeringReaperTimer;
let exitHookInstalled = !1;
function scheduleLingeringReaper(e) {
	lingeringProcessGroups.add(e), lingeringReaperTimer === void 0 && (lingeringReaperTimer = setInterval(() => {
		for (let e of lingeringProcessGroups) e.pgid !== void 0 && isProcessGroupAlive(e.pgid) || e.untrack();
		lingeringProcessGroups.size === 0 && lingeringReaperTimer !== void 0 && (clearInterval(lingeringReaperTimer), lingeringReaperTimer = void 0);
	}, 1e3), lingeringReaperTimer.unref?.());
}
function installExitHook() {
	exitHookInstalled || (exitHookInstalled = !0, process.once(`exit`, () => {
		for (let e of activeProcessesBySession.values()) for (let t of e) if (t.pgid !== void 0) try {
			process.kill(-t.pgid, `SIGKILL`);
		} catch {}
		for (let e of activeJobsDirs) for (let t of readActiveJobPgidsSync(e)) try {
			process.kill(-t, `SIGKILL`);
		} catch {}
		activeProcessesBySession.clear(), activeJobsDirs.clear(), lingeringProcessGroups.clear();
	}));
}
function assertPosixHost() {
	if (process.platform === `win32`) throw Error(`HostSandbox requires a POSIX host (Linux or macOS). On Windows, run inside WSL2 or use DockerSandbox or JustBashSandbox.`);
}
function resolveHostEnvironment(e) {
	let t = {};
	if (e.inheritEnv) for (let [n, r] of Object.entries(e.baseEnv)) r === void 0 || DEFAULT_STRIPPED_ENV_KEYS.has(n) || n.startsWith(`EVE_DEV_`) || n.startsWith(`EVE_DEVELOPMENT_`) || (t[n] = r);
	return Object.assign(t, SANDBOX_AGENT_ENV), t["EVE_SKILLS_DIR"] = e.skillsDir, applyEnvOverrides(t, e.environmentEnv), applyEnvOverrides(t, e.runtimeEnv), e.callEnv !== void 0 && Object.assign(t, e.callEnv), t;
}
function createHostSandboxProvider(e = {}) {
	let t = e.inheritEnv ?? !0;
	let n = e.loginShell ?? !1;
	let r = e.shell;
	if (r !== void 0 && r.trim().length === 0) throw Error("HostSandbox `shell` must be a non-empty executable path or command name.");
	if (e.cwd !== void 0 && e.cwd.trim().length === 0) throw Error("HostSandbox `cwd` must be a non-empty directory path.");
	function resolveShell() {
		return r === void 0 ? existsSync(`/bin/bash`) ? `/bin/bash` : existsSync(`/usr/bin/bash`) ? `/usr/bin/bash` : `/bin/sh` : r;
	}
	async function connect(r, i, a, o, s) {
		assertPosixHost();
		let c = requirePreparedHostArtifact(i);
		await assertHostDirectoryExists(a, { goneOnMissing: s });
		let l = resolveHostSessionDir(r);
		let u = join(l, `jobs`);
		let d = join(l, `skills`);
		return await materializeHostSkills(d, c.skills), installExitHook(), activeJobsDirs.add(u), createHostConnection({
			cwd: a,
			environmentEnv: e.env,
			inheritEnv: t,
			jobsDir: u,
			loginShell: n,
			runtimeEnv: o,
			sessionKey: sessionRegistryKey(r),
			shell: resolveShell(),
			skillsDir: d
		});
	}
	return {
		async onSessionEnd(e, t, { signal: n }) {
			n?.throwIfAborted();
			let r = resolveHostSessionDir(e);
			let i = join(r, `jobs`);
			await stopSessionProcesses(sessionRegistryKey(e), i), activeJobsDirs.delete(i), await rm(r, {
				force: !0,
				recursive: !0
			});
		},
		async prepare(e) {
			if (assertPosixHost(), e.isEmpty) return { version: 1 };
			let t = [];
			let unsupportedBuildMutation = () => {
				throw Error("HostSandbox does not run build-time `prepare` scripts because it connects directly to the runtime host rather than building a template image. Install tools on the host or run per-session setup after `environment.open()` in `defineSandbox()`.");
			};
			let n = withConnectionFastPaths({
				workspaceRoot: CAPTURE_WORKSPACE_ROOT,
				readFile: async () => unsupportedBuildMutation(),
				removePath: async () => unsupportedBuildMutation(),
				spawn: async () => unsupportedBuildMutation(),
				stop: async () => {},
				async writeFiles({ files: e }) {
					for (let n of e) {
						let e = posix.normalize(n.path);
						if (e === CAPTURE_SKILLS_ROOT || e.startsWith(`${CAPTURE_SKILLS_ROOT}/`)) {
							let r = e.slice(29);
							assertSafeRelativeSkillPath(r), t.push({
								contentBase64: Buffer.from(n.content).toString(`base64`),
								path: r
							});
						} else throw e === CAPTURE_WORKSPACE_ROOT || e.startsWith(`${CAPTURE_WORKSPACE_ROOT}/`) ? Error("HostSandbox connects directly to an existing host directory and does not seed `agent/sandbox/workspace/` files into it. Remove `agent/sandbox/workspace/` or use DockerSandbox, VercelSandbox, or JustBashSandbox.") : Error(`HostSandbox preparation cannot write to "${n.path}".`);
					}
				}
			}, { skillsRoot: CAPTURE_SKILLS_ROOT });
			return await e.populate(n), t.length > 0 ? {
				skills: t,
				version: 1
			} : { version: 1 };
		},
		async resume(e, t, n) {
			let r = requireHostSessionState(n);
			return await connect(e, t, r.cwd, r.env, !0);
		},
		async start(t, n, r) {
			let i = resolveStartWorkingDirectory(t, e.cwd, n?.cwd);
			let a = await connect(t, r, i, n?.env, !1);
			let o = serializeEnvOverrides(n?.env);
			return {
				connection: a,
				state: {
					cwd: i,
					...o !== void 0 && { env: o },
					version: 1
				}
			};
		},
		toolSessions: !0
	};
}
function createHostConnection(e) {
	let { cwd: t, environmentEnv: n, inheritEnv: r, jobsDir: i, loginShell: a, runtimeEnv: o, sessionKey: s, shell: c, skillsDir: l } = e;
	let u = a ? [`-lc`, `--`] : [`-c`, `--`];
	let d = basename(c) === `bash`;
	let f = d ? [
		`--noprofile`,
		`--norc`,
		`-c`,
		`--`
	] : [`-c`, `--`];
	let commandEnv = (e) => resolveHostEnvironment({
		baseEnv: process.env,
		callEnv: e,
		environmentEnv: n,
		inheritEnv: r,
		runtimeEnv: o,
		skillsDir: l
	});
	let spawnWithArgs = async (e, t) => {
		t.signal?.throwIfAborted();
		let n = spawn(c, [...e, t.command], {
			cwd: t.workingDirectory,
			detached: !0,
			env: commandEnv(t.env),
			stdio: [
				t.stdin === !0 ? `pipe` : `ignore`,
				`pipe`,
				`pipe`
			]
		});
		t.stdin === !0 && n.stdin !== null && n.stdin.on(`error`, () => {});
		let r = Readable.toWeb(n.stdout);
		let i = Readable.toWeb(n.stderr);
		let a = trackHostChildProcess(s, n, r, i, t.signal);
		let o = {
			pid: n.pid,
			stderr: i,
			stdout: r,
			kill: a.kill,
			wait: () => a.completed
		};
		return t.stdin === !0 && n.stdin !== null ? {
			...o,
			stdin: Writable.toWeb(n.stdin)
		} : o;
	};
	let p = {
		workspaceRoot: t,
		async readFile({ path: e, signal: t }) {
			t?.throwIfAborted();
			try {
				return await readFile(e, { signal: t });
			} catch (e) {
				if (isErrnoCode(e, `ENOENT`)) return null;
				throw e;
			}
		},
		async removePath(e) {
			e.signal?.throwIfAborted(), await rm(e.path, {
				force: e.force === !0,
				recursive: e.recursive === !0
			});
		},
		spawn: (e) => spawnWithArgs(u, e),
		stop: () => stopSessionProcesses(s, i),
		async writeFiles(e) {
			for (let t of e.files) e.signal?.throwIfAborted(), await mkdir(dirname(t.path), { recursive: !0 }), await writeFile(t.path, t.content, { signal: e.signal });
		}
	};
	return d || a ? withConnectionFastPaths(p, {
		jobsRoot: i,
		skillsRoot: l,
		async runFast(e) {
			let t = await spawnWithArgs(f, e);
			let n = !1;
			let onOverflow = () => {
				n || (n = !0, Promise.resolve(t.kill()).catch(() => {}));
			};
			let [r, i, { exitCode: a }] = await Promise.all([
				streamToBuffer(t.stdout, {
					maxBytes: MAX_FAST_OUTPUT_BYTES,
					onOverflow
				}),
				streamToBuffer(t.stderr, {
					maxBytes: MAX_FAST_OUTPUT_BYTES,
					onOverflow
				}),
				t.wait()
			]);
			if (n) throw Error(`Sandbox internal command output exceeded the ${MAX_FAST_OUTPUT_BYTES}-byte limit.`);
			return {
				exitCode: a,
				stderr: i.toString(`utf8`),
				stdout: r.toString(`utf8`)
			};
		}
	}) : withConnectionFastPaths(p, {
		jobsRoot: i,
		skillsRoot: l
	});
}
function trackHostChildProcess(e, t, n, r, i) {
	let a = t.pid;
	let o = !1;
	let s;
	let c;
	let l = new Promise((e) => {
		c = e;
	});
	let untrack = () => {
		i?.removeEventListener(`abort`, onAbort), lingeringProcessGroups.delete(u), lingeringProcessGroups.size === 0 && lingeringReaperTimer !== void 0 && (clearInterval(lingeringReaperTimer), lingeringReaperTimer = void 0);
		let t = activeProcessesBySession.get(e);
		t !== void 0 && (t.delete(u), t.size === 0 && activeProcessesBySession.delete(e));
	};
	let destroyUnreadStdio = () => {
		n.locked || t.stdout?.destroy(), r.locked || t.stderr?.destroy();
	};
	let kill = () => a === void 0 ? (untrack(), Promise.resolve()) : o && !isProcessGroupAlive(a) ? (destroyUnreadStdio(), untrack(), Promise.resolve()) : (s ??= (async () => {
		try {
			t.stdin?.destroy(), sendGroupSignal(a, `SIGTERM`), await waitForProcessGroupDeath(a, l, 500), (!o || isProcessGroupAlive(a)) && (sendGroupSignal(a, `SIGKILL`), await waitForProcessGroupDeath(a, l, 500)), destroyUnreadStdio();
		} finally {
			untrack();
		}
	})(), s);
	let u = {
		kill,
		pgid: a,
		untrack
	};
	installExitHook();
	let d = activeProcessesBySession.get(e);
	d === void 0 && (d = /* @__PURE__ */ new Set(), activeProcessesBySession.set(e, d)), d.add(u);
	let onAbort = () => {
		kill().catch(() => {});
	};
	i?.addEventListener(`abort`, onAbort, { once: !0 });
	let f = new Promise((e, n) => {
		t.once(`error`, (e) => {
			n(e);
		}), t.once(`exit`, (t, r) => {
			i?.aborted ? n(i.reason) : e({ exitCode: t ?? signalExitCode(r) });
		});
	}).finally(() => {
		o = !0, c(), a === void 0 || !isProcessGroupAlive(a) ? untrack() : scheduleLingeringReaper(u);
	});
	return f.catch(() => {}), {
		completed: f,
		kill
	};
}
async function waitForProcessGroupDeath(e, t, n) {
	let r = Date.now() + n;
	for (await Promise.race([t, delayUnref(n)]); isProcessGroupAlive(e) && Date.now() < r;) await delayUnref(Math.min(20, Math.max(1, r - Date.now())));
}
function delayUnref(e) {
	return new Promise((t) => {
		setTimeout(t, e).unref?.();
	});
}
function isProcessGroupAlive(e) {
	try {
		return process.kill(-e, 0), !0;
	} catch (e) {
		return !isErrnoCode(e, `ESRCH`);
	}
}
async function stopSessionProcesses(e, t) {
	let n = activeProcessesBySession.get(e);
	let r = n === void 0 ? [] : [...n];
	await Promise.allSettled([...r.map((e) => e.kill()), stopActiveJobProcessGroups(t)]);
}
async function stopActiveJobProcessGroups(e) {
	let t;
	try {
		t = await readdir(e, { withFileTypes: !0 });
	} catch (e) {
		if (isErrnoCode(e, `ENOENT`)) return;
		throw e;
	}
	await Promise.allSettled(t.filter((e) => e.isDirectory()).map(async (t) => {
		let n = join(e, t.name);
		if (existsSync(join(n, `exit`))) return;
		let r = join(n, `pid`);
		let i;
		try {
			i = (await readFile(r, `utf8`)).trim();
		} catch {
			return;
		}
		if (!/^[1-9]\d*$/u.test(i)) return;
		let a = Number(i);
		await rm(r, { force: !0 }).catch(() => {}), isProcessGroupAlive(a) && (sendGroupSignal(a, `SIGTERM`), await waitForProcessGroupDeath(a, Promise.resolve(), 500), isProcessGroupAlive(a) && (sendGroupSignal(a, `SIGKILL`), await waitForProcessGroupDeath(a, Promise.resolve(), 500)));
	}));
}
function readActiveJobPgidsSync(e) {
	let t;
	try {
		t = readdirSync(e, { withFileTypes: !0 });
	} catch {
		return [];
	}
	let n = [];
	for (let r of t) {
		if (!r.isDirectory()) continue;
		let t = join(e, r.name);
		if (!existsSync(join(t, `exit`))) try {
			let e = readFileSync(join(t, `pid`), `utf8`).trim();
			/^[1-9]\d*$/u.test(e) && n.push(Number(e));
		} catch {}
	}
	return n;
}
function sendGroupSignal(e, t) {
	try {
		process.kill(-e, t);
	} catch (n) {
		if (!isErrnoCode(n, `ESRCH`)) try {
			process.kill(e, t);
		} catch (e) {
			if (!isErrnoCode(e, `ESRCH`)) throw e;
		}
	}
}
function signalExitCode(e) {
	if (e === null) return 137;
	let t = constants$2.signals[e];
	return typeof t == `number` ? 128 + t : 137;
}
function resolveStartWorkingDirectory(e, t, n) {
	let r = n ?? t;
	if (r !== void 0) {
		if (r.trim().length === 0) throw Error("HostSandbox `cwd` must be a non-empty directory path.");
		return isAbsolute(r) ? resolve(r) : e.resolveProjectPath(r);
	}
	return resolve(process.cwd());
}
async function assertHostDirectoryExists(e, t) {
	let n;
	try {
		n = await stat(e);
	} catch (n) {
		throw isErrnoCode(n, `ENOENT`) ? t.goneOnMissing ? new SandboxSessionGoneError(`HostSandbox directory "${e}" no longer exists.`) : Error(`HostSandbox working directory "${e}" does not exist. Create it before opening the sandbox or pass an existing directory.`) : n;
	}
	if (!n.isDirectory()) throw t.goneOnMissing ? new SandboxSessionGoneError(`HostSandbox path "${e}" is no longer a directory.`) : Error(`HostSandbox working directory "${e}" is not a directory.`);
}
function sessionRegistryKey(e) {
	return `${e.storagePath}\0${e.session.id}`;
}
function resolveHostSessionDir(e) {
	let t = createSandboxProviderIdentity({
		sessionId: e.session.id,
		version: 1
	}).slice(0, 24);
	return resolve(resolveLocalProviderSessionRootPath(e.storagePath, "host", t));
}
async function materializeHostSkills(e, t) {
	if (t === void 0 || t.length === 0 || existsSync(e)) return;
	let n = `${e}.${randomUUID()}.tmp`;
	let r = !1;
	try {
		await mkdir(n, { recursive: !0 });
		for (let e of t) {
			assertSafeRelativeSkillPath(e.path);
			let t = resolve(n, e.path);
			if (!isPathInsideOrEqual(t, n)) throw Error(`HostSandbox prepared skill path escapes skills directory: "${e.path}".`);
			await mkdir(dirname(t), { recursive: !0 }), await writeFile(t, Buffer.from(e.contentBase64, `base64`));
		}
		await mkdir(dirname(e), { recursive: !0 });
		try {
			await rename(n, e), r = !0;
		} catch (t) {
			if (!existsSync(e)) throw t;
		}
	} finally {
		r || await rm(n, {
			force: !0,
			recursive: !0
		}).catch(() => {});
	}
}
function assertSafeRelativeSkillPath(e) {
	if (e.length === 0 || e.startsWith(`/`) || e.includes(`\\`) || e.includes(`\0`) || e.split(`/`).some((e) => e === `` || e === `.` || e === `..`)) throw Error(`Invalid HostSandbox skill file path: "${e}".`);
}
function applyEnvOverrides(e, t) {
	if (t !== void 0) for (let [n, r] of Object.entries(t)) r == null ? delete e[n] : e[n] = r;
}
function serializeEnvOverrides(e) {
	if (e === void 0) return;
	let t = Object.entries(e);
	if (t.length !== 0) return Object.fromEntries(t.map(([e, t]) => [e, t ?? null]));
}
function requirePreparedHostArtifact(e) {
	if (!isObject(e) || e.version !== 1) throw invalidPreparedSandboxArtifactError(`host sandbox`);
	if (e.skills === void 0) return { version: 1 };
	if (!Array.isArray(e.skills) || !e.skills.every((e) => isObject(e) && typeof e.path == `string` && typeof e.contentBase64 == `string`)) throw invalidPreparedSandboxArtifactError(`host sandbox`);
	return {
		skills: e.skills,
		version: 1
	};
}
function requireHostSessionState(e) {
	if (!isObject(e) || e.version !== 1 || typeof e.cwd != `string` || e.cwd.length === 0 || e.env !== void 0 && (!isObject(e.env) || !Object.values(e.env).every((e) => typeof e == `string` || e === null))) throw invalidSandboxSessionStateError(`host sandbox`);
	return {
		cwd: e.cwd,
		...e.env !== void 0 && { env: e.env },
		version: 1
	};
}
defineSandboxProvider({
	name: "host",
	environment: (e) => createHostSandboxProvider(e)
});
const environment = DefaultSandbox.environment();
var sandbox_default = defineSandbox(() => environment.open());
export { environment, sandbox_default };
