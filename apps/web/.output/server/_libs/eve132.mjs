import { isEveDevEnvironment } from "./eve2.mjs";
import "./eve38.mjs";
import { getSessionJobsRoot, runInternalCommand, spawnBoundedCommand } from "./eve104.mjs";
import { bashJobTaskWorkflowReference } from "./eve31.mjs";
import { contextScopeValue, withContextScopeValue } from "./eve14.mjs";
import { shellQuote } from "./eve126.mjs";
import { capLineLength, truncateTail } from "./eve133.mjs";
import { randomUUID } from "node:crypto";
const TASK_PROMOTION = Symbol.for(`eve.tools.taskPromotion`);
const TASK_PROMOTION_CANCEL = Symbol.for(`eve.tools.taskPromotionCancel`);
const TASK_PROMOTION_ALLOWED = Symbol.for(`eve.tools.taskPromotionAllowed`);
function promoteToTask(e) {
	return {
		[TASK_PROMOTION]: !0,
		...e.onCancel !== void 0 && { [TASK_PROMOTION_CANCEL]: e.onCancel },
		handoff: e.handoff,
		...e.preview !== void 0 && { preview: e.preview },
		workflowId: e.workflowId
	};
}
function isTaskPromotion(e) {
	return typeof e == `object` && !!e && Reflect.get(e, TASK_PROMOTION) === !0 && typeof Reflect.get(e, `workflowId`) == `string`;
}
function readTaskPromotionCancel(e) {
	let t = Reflect.get(e, TASK_PROMOTION_CANCEL);
	return typeof t == `function` ? t : void 0;
}
function canPromoteToTask() {
	return contextScopeValue(TASK_PROMOTION_ALLOWED) === !0;
}
function withTaskPromotionAllowed(e, t) {
	return withContextScopeValue(TASK_PROMOTION_ALLOWED, e, t);
}
async function cancelPromotedTasks(e) {
	await Promise.allSettled(e.map((e) => e.onCancel?.()));
}
const KEEP_OUTPUT_BYTES = 51199;
const KEEP_OUTPUT_LINES = 1999;
const MAX_BASH_INTERNAL_OUTPUT_BYTES = 59392;
const MAX_BASH_CONTROL_OUTPUT_BYTES = 4096;
const STREAM_TAIL_THRESHOLD_BYTES = 524288;
const STREAM_TAIL_BYTES = 102400;
const FALLBACK_FINISH_GRACE_MS = 2e3;
const LAUNCHER = `_eve_d=$1 _eve_cmd=$2 _eve_id=$3
shift 3
mkdir -p "$_eve_d" 2>/dev/null || { eval "$_eve_cmd"; exit; }
trap 'exit 0' USR1
echo "\${BASHPID:-$$}" > "$_eve_d/launcher"
set -m
(
  trap : TERM INT
  (unset _eve_d _eve_id; eval "$_eve_cmd") > "$_eve_d/stdout" 2> "$_eve_d/stderr"
  code=$?
  echo "$code" > "$_eve_d/exit.tmp" && mv -f "$_eve_d/exit.tmp" "$_eve_d/exit"
  exit "$code"
) < /dev/null > /dev/null 2>&1 &
pid=$!
set +m
trap 'kill -TERM -- -"$pid" 2>/dev/null; sleep 0.1; kill -KILL -- -"$pid" 2>/dev/null; exit 143' TERM HUP
echo "$pid" > "$_eve_d/pid"
wait "$pid" 2> /dev/null
code=$?
trap - TERM HUP
mkdir "$_eve_d/claimed" 2> /dev/null || exit 0
_eve_keep=0 _eve_out_lines=0 _eve_err_lines=0
if [ -s "$_eve_d/stdout" ]; then
  set -- $(wc -cl < "$_eve_d/stdout")
  _eve_out_lines=$1 _eve_out_bytes=$2
  if [ "$_eve_out_bytes" -gt ${STREAM_TAIL_THRESHOLD_BYTES} ]; then
    _eve_keep=1
    tail -c ${STREAM_TAIL_BYTES} "$_eve_d/stdout"
  else
    [ "$_eve_out_bytes" -gt ${KEEP_OUTPUT_BYTES} ] || [ "$_eve_out_lines" -gt ${KEEP_OUTPUT_LINES} ] && _eve_keep=1
    cat "$_eve_d/stdout"
  fi
fi
if [ -s "$_eve_d/stderr" ]; then
  set -- $(wc -cl < "$_eve_d/stderr")
  _eve_err_lines=$1 _eve_err_bytes=$2
  if [ "$_eve_err_bytes" -gt ${STREAM_TAIL_THRESHOLD_BYTES} ]; then
    _eve_keep=1
    tail -c ${STREAM_TAIL_BYTES} "$_eve_d/stderr" >&2
  else
    [ "$_eve_err_bytes" -gt ${KEEP_OUTPUT_BYTES} ] || [ "$_eve_err_lines" -gt ${KEEP_OUTPUT_LINES} ] && _eve_keep=1
    cat "$_eve_d/stderr" >&2
  fi
fi
if [ "$_eve_keep" -eq 0 ]; then
  rm -rf "$_eve_d"
else
  printf '\\0__eve_job__:%s:%s:%s\\0' "$_eve_id" "$_eve_out_lines" "$_eve_err_lines" >&2
fi
exit "$code"`;
function isBashJobHandoff(e) {
	if (typeof e != `object` || !e) return !1;
	let t = Reflect.get(e, `directory`);
	let n = Reflect.get(e, `pid`);
	return typeof t == `string` && t.length > 0 && Number.isInteger(n) && n > 0;
}
async function executeBashOnSandbox(e, t, n = {}) {
	let r = formatCommand(t.command);
	logDevelopmentSandboxCommand(`eve: starting sandbox command: ${r}`);
	let i = resolveBashWaitSeconds(t.timeout, n.yieldSeconds);
	let a = await withDevelopmentSandboxProgress(r, () => runCommand(e, t.command, i, n.abortSignal, n.onTimeout));
	if (logDevelopmentSandboxCommand(a.status === `running` ? `eve: sandbox command still running as pid ${a.pid}: ${r}` : `eve: sandbox command finished (exit ${a.exitCode}): ${r}`), a.status === `running` && canPromoteToTask()) {
		let t = {
			directory: a.outputDirectory,
			pid: a.pid
		};
		return promoteToTask({
			handoff: { ...t },
			onCancel: () => cancelBashJobOnSandbox(e, t),
			preview: formatBashPromotionPreview(a, i),
			workflowId: bashJobTaskWorkflowReference.workflowId
		});
	}
	return a;
}
function resolveBashYieldSeconds(e) {
	return e === void 0 || !Number.isFinite(e) ? 120 : Math.min(Math.max(e, 1), 120);
}
function resolveBashWaitSeconds(e, t) {
	let n = resolveBashYieldSeconds(t);
	return e === void 0 || !Number.isFinite(e) || e > 120 ? n : Math.max(e, 1);
}
function formatBashPromotionPreview(e, t) {
	return `${[e.stdout, e.stderr && `[stderr]\n${e.stderr}`].filter((e) => e.length > 0).map((e) => e.endsWith(`
`) ? e : `${e}\n`).join(`
`)}Still running after ${t}s (pid ${e.pid}, output in ${e.outputDirectory}). Stop it with eve__task_cancel if it appears hung.`;
}
function assertValidPid(e) {
	if (!Number.isInteger(e) || e <= 0) throw RangeError(`Expected a positive integer process group id, received ${String(e)}.`);
	return String(e);
}
function buildStreamReadCommands(e, t, n) {
	return [
		`out_bytes=0; out_lines=0`,
		`if [ -f stdout ] && [ ! -L stdout ]; then out_bytes="$(($(wc -c < stdout 2>/dev/null || echo 0)))"; out_lines="$(($(wc -l < stdout 2>/dev/null || echo 0)))"; fi`,
		`err_bytes=0; err_lines=0`,
		`if [ -f stderr ] && [ ! -L stderr ]; then err_bytes="$(($(wc -c < stderr 2>/dev/null || echo 0)))"; err_lines="$(($(wc -l < stderr 2>/dev/null || echo 0)))"; fi`,
		`keep=0`,
		`[ "$out_bytes" -gt ${KEEP_OUTPUT_BYTES} ] || [ "$out_lines" -gt ${KEEP_OUTPUT_LINES} ] || [ "$err_bytes" -gt ${KEEP_OUTPUT_BYTES} ] || [ "$err_lines" -gt ${KEEP_OUTPUT_LINES} ] && keep=1`,
		`printf '%s done %s %s %s %s %s %s\\n' ${e} ${n} "$out_bytes" "$out_lines" "$err_bytes" "$err_lines" "$keep"`,
		`[ -f stdout ] && [ ! -L stdout ] && tail -c 51200 stdout 2>/dev/null`,
		`[ -f stderr ] && [ ! -L stderr ] && tail -c 51200 stderr >&2 2>/dev/null`,
		`[ "$keep" -eq 0 ] && rm -rf ${t}`
	];
}
function killProcessGroupShell(e) {
	return `kill -TERM -- -${e} 2>/dev/null; sleep 0.2; kill -KILL -- -${e} 2>/dev/null`;
}
function streamTail(e, t, n) {
	let r = Math.max(0, t - Buffer.byteLength(e));
	return r > 0 ? {
		omittedBytes: r,
		text: e
	} : {
		text: e,
		totalLines: n + +(e.length > 0 && !e.endsWith(`
`))
	};
}
function parseReadStreamsOutput(e, t, n) {
	let r = RegExp(`(?:^|\\n)${t} done (\\d+) (\\d+) (\\d+) (\\d+) (\\d+) (\\d+)\\n`).exec(e.stdout);
	if (r === null) return;
	let i = Number(r[1]);
	return {
		exitCode: Number.isInteger(i) && i >= 0 && i <= 255 ? i : 1,
		streams: formatStreams({
			stdout: streamTail(e.stdout.slice(r.index + r[0].length), Number(r[2]), Number(r[3])),
			stderr: streamTail(e.stderr, Number(r[4]), Number(r[5]))
		}, r[6] === `1` ? n : void 0)
	};
}
async function pollBashJobOnSandbox(e, t) {
	let n = assertValidPid(t.pid);
	let r = `eve-bash-poll:${randomUUID().slice(0, 8)}`;
	let i = shellQuote(t.directory);
	let a = await runInternalCommand(e, {
		command: [
			`cd ${i} 2>/dev/null || exit 0`,
			`if { [ ! -f exit ] || [ -L exit ] || [ ! -s exit ]; } && kill -0 -- -${n} 2>/dev/null; then printf '%s running\\n' ${r}; exit 0; fi`,
			`_nl='
'`,
			`code=1`,
			`if [ -f exit ] && [ ! -L exit ]; then`,
			`  raw_len="$(($(head -c 8 exit 2>/dev/null | wc -c)))"`,
			`  if [ "$raw_len" -ge 1 ] && [ "$raw_len" -le 4 ]; then`,
			`    raw_exit="$(head -c 4 exit 2>/dev/null | tr '\\0' '?'; printf .)"`,
			"    raw_exit=\"${raw_exit%.}\"",
			"    case \"$raw_exit\" in *\"$_nl\") raw_exit=\"${raw_exit%?}\" ;; esac",
			`    case "$raw_exit" in 0|[1-9]|[1-9][0-9]|1[0-9][0-9]|2[0-4][0-9]|25[0-5]) code="$raw_exit" ;; esac`,
			`  fi`,
			`fi`,
			...buildStreamReadCommands(r, i, `"$code"`)
		].join(`
`),
		maxOutputBytes: MAX_BASH_INTERNAL_OUTPUT_BYTES,
		mutates: !0
	});
	if (RegExp(`(?:^|\\n)${r} running(?:\\n|$)`).test(a.stdout)) return { status: `running` };
	let o = parseReadStreamsOutput(a, r, t.directory);
	return o === void 0 ? {
		result: {
			exitCode: 1,
			status: `completed`,
			stderr: `Process group ${t.pid} exited without an exit code.\n`,
			stdout: ``,
			truncated: !1
		},
		status: `completed`
	} : {
		result: {
			...o.streams,
			exitCode: o.exitCode,
			status: `completed`
		},
		status: `completed`
	};
}
async function cancelBashJobOnSandbox(e, t, n = {}) {
	let r = assertValidPid(t.pid);
	let i = n.keepOutputDirectory === !0 ? `` : `; rm -rf ${shellQuote(t.directory)}`;
	try {
		await runInternalCommand(e, {
			command: `${killProcessGroupShell(r)}${i}`,
			maxOutputBytes: MAX_BASH_CONTROL_OUTPUT_BYTES,
			mutates: !0
		});
	} catch {}
}
async function timeoutBashJobOnSandbox(e, t, n) {
	let r = assertValidPid(t.pid);
	let i = `eve-bash-timeout:${randomUUID().slice(0, 8)}`;
	let a = shellQuote(t.directory);
	try {
		let o = parseReadStreamsOutput(await runInternalCommand(e, {
			command: [
				killProcessGroupShell(r),
				`cd ${a} 2>/dev/null || exit 0`,
				...buildStreamReadCommands(i, a, `124`)
			].join(`
`),
			maxOutputBytes: MAX_BASH_INTERNAL_OUTPUT_BYTES,
			mutates: !0
		}), i, t.directory);
		if (o !== void 0) return {
			exitCode: 124,
			status: `completed`,
			stderr: `${o.streams.stderr}${o.streams.stderr && !o.streams.stderr.endsWith(`
`) ? `
` : ``}${n}\n`,
			stdout: o.streams.stdout,
			truncated: o.streams.truncated
		};
	} catch {}
	return {
		exitCode: 124,
		status: `completed`,
		stderr: `${n}\n`,
		stdout: ``,
		truncated: !1
	};
}
async function runCommand(e, t, n, r, i = `background`) {
	r?.throwIfAborted();
	let a = randomUUID().slice(0, 8);
	let o = `${getSessionJobsRoot(e) ?? `/tmp/.eve/jobs`}/${a}`;
	let s = new AbortController();
	let cancel = () => {
		s.abort(r?.reason);
		let t = shellQuote(o);
		Promise.resolve(runInternalCommand(e, {
			command: `p="$(head -c 16 ${t}/pid 2>/dev/null)"; case "$p" in ''|*[!0-9]*) ;; *) kill -TERM -- -"$p" 2>/dev/null; sleep 0.2; kill -KILL -- -"$p" 2>/dev/null ;; esac; rm -rf ${t}`,
			maxOutputBytes: MAX_BASH_CONTROL_OUTPUT_BYTES,
			mutates: !0
		})).catch(() => {});
	};
	r?.addEventListener(`abort`, cancel, { once: !0 });
	try {
		let c = await spawnBoundedCommand(e, {
			signal: s.signal,
			command: launchCommand(t, o, a)
		});
		let l = Promise.all([
			readTail(c.stdout),
			readTail(c.stderr, a),
			c.wait()
		]).then(([e, t, { exitCode: n }]) => ({
			exitCode: n,
			jobTrailer: t.jobTrailer,
			stderr: t,
			stdout: e
		}));
		let u = await waitUpTo(l, n * 1e3);
		if (u !== void 0) return completed(o, u);
		let d = await claimRunningJob(e, o, a, n);
		if (d === void 0) {
			let e = await waitUpTo(l, FALLBACK_FINISH_GRACE_MS);
			if (e !== void 0) return completed(o, e);
			let t = l.catch(() => void 0);
			await Promise.resolve(c.kill()).catch(() => {});
			let i = await waitUpTo(t, 500);
			if (i === void 0 && (s.abort(), i = await waitUpTo(t, FALLBACK_FINISH_GRACE_MS)), r?.aborted) throw r.reason;
			return i === void 0 ? {
				exitCode: 124,
				status: `completed`,
				stderr: `Command timed out after ${n} seconds.\n`,
				stdout: ``,
				truncated: !1
			} : {
				...formatStreams({
					stdout: i.stdout,
					stderr: {
						text: `${i.stderr.text}${i.stderr.text && !i.stderr.text.endsWith(`
`) ? `
` : ``}Command timed out after ${n} seconds.\n`,
						totalLines: (`totalLines` in i.stderr ? i.stderr.totalLines : 0) + 1
					}
				}),
				exitCode: i.exitCode === 0 ? 124 : i.exitCode,
				status: `completed`
			};
		}
		return l.catch(() => {}), i === `kill` ? (await cancelBashJobOnSandbox(e, {
			directory: d.outputDirectory,
			pid: d.pid
		}, { keepOutputDirectory: d.truncated }), {
			exitCode: 124,
			status: `completed`,
			stderr: `${d.stderr}${d.stderr && !d.stderr.endsWith(`
`) ? `
` : ``}Command timed out after ${n} seconds and was killed.\n`,
			stdout: d.stdout,
			truncated: d.truncated
		}) : d;
	} finally {
		r?.removeEventListener(`abort`, cancel);
	}
}
function launchCommand(e, t, n) {
	return [
		`if command -v bash >/dev/null 2>&1 && kill -0 "$$" 2>/dev/null; then`,
		`  set -- ${shellQuote(t)} ${shellQuote(e)} ${shellQuote(n)}`,
		`  eval ${shellQuote(LAUNCHER)}`,
		`fi`,
		`eval ${shellQuote(e)}`
	].join(`
`);
}
async function claimRunningJob(e, t, n, r) {
	let i = `eve-bash:${n}`;
	let a = await runInternalCommand(e, {
		command: [
			`cd ${shellQuote(t)} 2>/dev/null || exit 0`,
			`i=0; while [ "$i" -lt 20 ] && { [ ! -s pid ] || [ ! -f stdout ] || [ ! -f stderr ]; }; do sleep 0.025; i=$((i+1)); done`,
			`[ -f pid ] && [ ! -L pid ] && [ -s pid ] && [ -f stdout ] && [ ! -L stdout ] && [ -f stderr ] && [ ! -L stderr ] && mkdir claimed 2>/dev/null || exit 0`,
			`launcher_pid="$(head -c 16 launcher 2>/dev/null)"`,
			`case "$launcher_pid" in ''|*[!0-9]*) ;; *) kill -USR1 "$launcher_pid" 2>/dev/null ;; esac`,
			`job_pid="$(head -c 16 pid 2>/dev/null)"`,
			`case "$job_pid" in ''|*[!0-9]*) exit 0 ;; esac`,
			`printf '%s %s %s %s\\n' ${i} "$job_pid" "$(($(wc -c < stdout)))" "$(($(wc -c < stderr)))"`,
			`tail -c 51200 stdout`,
			`tail -c 51200 stderr >&2`
		].join(`
`),
		maxOutputBytes: MAX_BASH_INTERNAL_OUTPUT_BYTES,
		mutates: !0
	});
	let o = RegExp(`(?:^|\\n)${i} (\\d+) (\\d+) (\\d+)\\n`).exec(a.stdout);
	if (o === null) return;
	let s = Number(o[1]);
	let c = a.stdout.slice(o.index + o[0].length);
	return {
		...formatStreams({
			stderr: {
				omittedBytes: Math.max(0, Number(o[3]) - Buffer.byteLength(a.stderr)),
				text: a.stderr
			},
			stdout: {
				omittedBytes: Math.max(0, Number(o[2]) - Buffer.byteLength(c)),
				text: c
			}
		}, t),
		message: `The command is still running after ${r} seconds as process group ${s}; this result includes its output so far. It keeps writing to ${t}/stdout and ${t}/stderr, and writes its exit code to ${t}/exit when it finishes. Check on it with later commands such as \`tail ${t}/stdout\` or \`cat ${t}/exit\`, and stop it with \`kill -- -${s}\`. If the command appears hung or unintended, stop it right away with \`kill -- -${s}\` so it does not consume resources or hold locks. To wait for it in one call instead of polling, run \`while [ ! -e ${t}/exit ] && kill -0 -- -${s} 2>/dev/null; do sleep 1; done; cat ${t}/exit 2>/dev/null || echo "process group ${s} exited without an exit code"\` with a \`timeout\` of up to 120 seconds.`,
		outputDirectory: t,
		pid: s,
		status: `running`
	};
}
async function readTail(e, t) {
	let n = new TextDecoder();
	let r = [];
	let i = 0;
	let a = 0;
	let o = ``;
	let s = 0;
	let append = (e) => {
		o.length <= 2e3 && (o += e.slice(0, 2001 - o.length));
	};
	let finishLine = () => {
		let e = Buffer.byteLength(capLineLength(o)) + 1;
		for (r.push({
			bytes: e,
			text: o
		}), a += e, o = ``, s++; a - r[i].bytes > 51200 || r.length - i > 2e3;) a -= r[i].bytes, i++;
		i > r.length - i && (r.splice(0, i), i = 0);
	};
	let decode = (e) => {
		let t = 0;
		for (let n = e.indexOf(`
`); n !== -1; n = e.indexOf(`
`, t)) append(e.slice(t, n)), finishLine(), t = n + 1;
		append(e.slice(t));
	};
	let c;
	if (t === void 0) {
		for await (let t of e) decode(n.decode(t, { stream: !0 }));
		decode(n.decode());
	} else {
		let r = ``;
		let push = (e) => {
			if (r += e, r.length > 96) {
				let e = r.length - 96;
				decode(r.slice(0, e)), r = r.slice(e);
			}
		};
		for await (let t of e) push(n.decode(t, { stream: !0 }));
		r += n.decode();
		let i = ` __eve_job__:${t}:`;
		let a = r.lastIndexOf(i);
		if (a !== -1 && r.endsWith(`\0`)) {
			let e = /^(\d+):(\d+)\0$/u.exec(r.slice(a + i.length));
			e !== null && (c = {
				stderrLines: Number(e[2]),
				stdoutLines: Number(e[1])
			}, r = r.slice(0, a));
		}
		r.length > 0 && decode(r);
	}
	let l = [...r.slice(i).map((e) => e.text), o].join(`
`);
	return {
		jobTrailer: c,
		text: l,
		totalLines: s + (o === `` ? 0 : 1)
	};
}
async function waitUpTo(e, t) {
	let n;
	try {
		return await Promise.race([e, new Promise((e) => {
			n = setTimeout(() => e(void 0), t);
		})]);
	} finally {
		clearTimeout(n);
	}
}
function completed(e, { exitCode: t, jobTrailer: n, stderr: r, stdout: i }) {
	let a = formatStreamsWithFlags({
		stderr: r,
		stdout: i
	});
	return (a.truncated || a.lineTruncated) && n !== void 0 ? {
		...formatStreams({
			stdout: `totalLines` in i ? {
				text: i.text,
				totalLines: Math.max(i.totalLines, n.stdoutLines)
			} : i,
			stderr: `totalLines` in r ? {
				text: r.text,
				totalLines: Math.max(r.totalLines, n.stderrLines)
			} : r
		}, e),
		exitCode: t,
		status: `completed`
	} : {
		exitCode: t,
		status: `completed`,
		stderr: a.stderr,
		stdout: a.stdout,
		truncated: a.truncated
	};
}
function formatStreams(e, t) {
	let n = formatStreamsWithFlags(e, t);
	return {
		stderr: n.stderr,
		stdout: n.stdout,
		truncated: n.truncated
	};
}
function formatStreamsWithFlags(e, t) {
	let n = formatStream(`stdout`, e.stdout, t);
	let r = formatStream(`stderr`, e.stderr, t);
	return {
		stderr: r.output,
		stdout: n.output,
		truncated: n.truncated || r.truncated,
		lineTruncated: n.lineTruncated || r.lineTruncated
	};
}
function formatStream(e, t, n) {
	let r = truncateTail(t.text);
	let i = `totalLines` in t ? t.totalLines : t.omittedBytes === 0 ? r.totalLines : void 0;
	return i !== void 0 && r.outputLines >= i ? r.lineTruncated && n !== void 0 ? {
		output: `[${e} truncated: line exceeded 2000 chars; full output: ${n}/${e}]\n${r.output}`,
		truncated: !0,
		lineTruncated: !0
	} : {
		output: r.output,
		truncated: !1,
		lineTruncated: r.lineTruncated
	} : {
		output: `[${e} truncated: ${i === void 0 ? `showing last ${r.outputLines} lines` : `showing last ${r.outputLines} of ${i} lines`}${n === void 0 ? `` : `; full output: ${n}/${e}`}]\n${r.output}`,
		truncated: !0,
		lineTruncated: r.lineTruncated
	};
}
async function withDevelopmentSandboxProgress(e, t) {
	if (!isEveDevEnvironment()) return await t();
	let n = Date.now();
	let r = setInterval(() => {
		logDevelopmentSandboxCommand(`eve: waiting for sandbox command (${Math.round((Date.now() - n) / 1e3)}s elapsed): ${e}`);
	}, 5e3);
	r.unref?.();
	try {
		return await t();
	} catch (t) {
		throw logDevelopmentSandboxCommand(`eve: sandbox command failed: ${e}`), t;
	} finally {
		clearInterval(r);
	}
}
function logDevelopmentSandboxCommand(e) {
	isEveDevEnvironment() && console.log(e);
}
function formatCommand(e) {
	let t = e.replaceAll(/\s+/g, ` `).trim();
	return t.length <= 240 ? t : `${t.slice(0, 239)}…`;
}
export { canPromoteToTask, cancelBashJobOnSandbox, cancelPromotedTasks, executeBashOnSandbox, isBashJobHandoff, isTaskPromotion, pollBashJobOnSandbox, readTaskPromotionCancel, resolveBashYieldSeconds, timeoutBashJobOnSandbox, withTaskPromotionAllowed };
