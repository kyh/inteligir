import { c as c$1, p as p$1 } from "./eve7.mjs";
var t = c$1(((e, t) => {
	let n = (e) => typeof e == `object` && !!e && typeof e.pipe == `function`;
	n.writable = (e) => n(e) && e.writable !== !1 && typeof e._write == `function` && typeof e._writableState == `object`, n.readable = (e) => n(e) && e.readable !== !1 && typeof e._read == `function` && typeof e._readableState == `object`, n.duplex = (e) => n.writable(e) && n.readable(e), n.transform = (e) => n.duplex(e) && typeof e._transform == `function`, t.exports = n;
}));
var r = c$1(((t, n) => {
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
	s(u, {
		VercelCliError: () => f,
		assertValidCwd: () => m,
		getCliNotFoundMessage: () => p,
		toVercelCliError: () => h
	}), n.exports = l(u);
	var d = p$1(`node:fs/promises`), f = class extends Error {
		constructor(e) {
			super(e.message), this.name = `VercelCliError`, this.code = e.code, this.invocation = e.invocation, this.stdout = e.stdout, this.stderr = e.stderr, this.exitCode = e.exitCode, e.cause !== void 0 && (this.cause = e.cause);
		}
	};
	function p(e) {
		let t = [], { localBinSearch: n } = e;
		n.stopReason === `project-root-marker` ? t.push(`Local bin lookup stopped at ${JSON.stringify(n.stoppedAt)} (${JSON.stringify(n.markerPath)}).`) : n.stopReason === `filesystem-root` && t.push(`No project root marker was found from ${JSON.stringify(n.searchRoot)}; local bin lookup reached the filesystem root.`);
		for (let e of n.skippedNodeModules) t.push(`Skipped ${JSON.stringify(e.directory)}: ${e.reason}.`);
		for (let n of e.skippedLocalBins) t.push(`Skipped ${JSON.stringify(n.candidate)}: ${n.reason}.`);
		return t.length === 0 ? `Unable to find a usable Vercel CLI installation.` : [`Unable to find a usable Vercel CLI installation.`, ...t].join(`
`);
	}
	async function m(e) {
		try {
			if (!(await (0, d.stat)(e)).isDirectory()) throw Error(`not a directory`);
		} catch {
			throw new f({
				code: `VERCEL_CLI_INVALID_CWD`,
				message: `Working directory ${JSON.stringify(e)} does not exist or is not a directory.`
			});
		}
	}
	function h(e, t) {
		if (typeof t == `object` && t) {
			let n = t;
			if (n.code === `ENOENT`) return new f({
				code: `VERCEL_CLI_NOT_FOUND`,
				message: `Unable to find Vercel CLI command ${JSON.stringify(e.command)}.`,
				invocation: e,
				cause: t
			});
			if (n.code === `EACCES` || n.code === `EPERM`) return new f({
				code: `VERCEL_CLI_PERMISSION_DENIED`,
				message: `Permission denied while executing Vercel CLI command ${JSON.stringify(e.command)}.`,
				invocation: e,
				cause: t
			});
			if (n.timedOut) return new f({
				code: `VERCEL_CLI_TIMED_OUT`,
				message: `Timed out while executing Vercel CLI command ${JSON.stringify(e.command)}.`,
				invocation: e,
				stdout: n.stdout,
				stderr: n.stderr,
				cause: t
			});
			if (n.isCanceled) return new f({
				code: `VERCEL_CLI_CANCELED`,
				message: `Canceled while executing Vercel CLI command ${JSON.stringify(e.command)}.`,
				invocation: e,
				stdout: n.stdout,
				stderr: n.stderr,
				cause: t
			});
			if (n.signal) return new f({
				code: `VERCEL_CLI_SIGNALED`,
				message: `Vercel CLI command ${JSON.stringify(e.command)} exited due to signal ${n.signal}.`,
				invocation: e,
				stdout: n.stdout,
				stderr: n.stderr,
				cause: t
			});
			if (typeof n.exitCode == `number`) return new f({
				code: `VERCEL_CLI_ERRORED`,
				message: n.shortMessage ?? n.message ?? `Vercel CLI command ${JSON.stringify(e.command)} exited with code ${n.exitCode}.`,
				invocation: e,
				stdout: n.stdout,
				stderr: n.stderr,
				exitCode: n.exitCode,
				cause: t
			});
		}
		return new f({
			code: `VERCEL_CLI_EXEC_FAILED`,
			message: `Could not execute Vercel CLI command ${JSON.stringify(e.command)}.`,
			invocation: e,
			cause: t
		});
	}
}));
var i = c$1(((t, n) => {
	n.exports = o, o.sync = s;
	var r = p$1(`fs`);
	function i(e, t) {
		var n = t.pathExt === void 0 ? process.env.PATHEXT : t.pathExt;
		if (!n || (n = n.split(`;`), n.indexOf(``) !== -1)) return !0;
		for (var r = 0; r < n.length; r++) {
			var i = n[r].toLowerCase();
			if (i && e.substr(-i.length).toLowerCase() === i) return !0;
		}
		return !1;
	}
	function a(e, t, n) {
		return !e.isSymbolicLink() && !e.isFile() ? !1 : i(t, n);
	}
	function o(e, t, n) {
		r.stat(e, function(r, i) {
			n(r, !r && a(i, e, t));
		});
	}
	function s(e, t) {
		return a(r.statSync(e), e, t);
	}
}));
var a = c$1(((t, n) => {
	n.exports = i, i.sync = a;
	var r = p$1(`fs`);
	function i(e, t, n) {
		r.stat(e, function(e, r) {
			n(e, !e && o(r, t));
		});
	}
	function a(e, t) {
		return o(r.statSync(e), t);
	}
	function o(e, t) {
		return e.isFile() && s(e, t);
	}
	function s(e, t) {
		var n = e.mode, r = e.uid, i = e.gid, a = t.uid === void 0 ? process.getuid && process.getuid() : t.uid, o = t.gid === void 0 ? process.getgid && process.getgid() : t.gid, s = 64, c = 8, l = 1, u = s | c;
		return n & l || n & c && i === o || n & s && r === a || n & u && a === 0;
	}
}));
var o = c$1(((t, n) => {
	p$1(`fs`);
	var r = process.platform === `win32` || global.TESTING_WINDOWS ? i() : a();
	n.exports = o, o.sync = s;
	function o(e, t, n) {
		if (typeof t == `function` && (n = t, t = {}), !n) {
			if (typeof Promise != `function`) throw TypeError(`callback not provided`);
			return new Promise(function(n, r) {
				o(e, t || {}, function(e, t) {
					e ? r(e) : n(t);
				});
			});
		}
		r(e, t || {}, function(e, r) {
			e && (e.code === `EACCES` || t && t.ignoreErrors) && (e = null, r = !1), n(e, r);
		});
	}
	function s(e, t) {
		try {
			return r.sync(e, t || {});
		} catch (e) {
			if (t && t.ignoreErrors || e.code === `EACCES`) return !1;
			throw e;
		}
	}
}));
var s = c$1(((t, n) => {
	let r = process.platform === `win32` || process.env.OSTYPE === `cygwin` || process.env.OSTYPE === `msys`, i = p$1(`path`), a = r ? `;` : `:`, s = o(), c = (e) => Object.assign(Error(`not found: ${e}`), { code: `ENOENT` }), l = (e, t) => {
		let n = t.colon || a, i = e.match(/\//) || r && e.match(/\\/) ? [``] : [...r ? [process.cwd()] : [], ...(t.path || process.env.PATH || ``).split(n)], o = r ? t.pathExt || process.env.PATHEXT || `.EXE;.CMD;.BAT;.COM` : ``, s = r ? o.split(n) : [``];
		return r && e.indexOf(`.`) !== -1 && s[0] !== `` && s.unshift(``), {
			pathEnv: i,
			pathExt: s,
			pathExtExe: o
		};
	}, u = (e, t, n) => {
		typeof t == `function` && (n = t, t = {}), t ||= {};
		let { pathEnv: r, pathExt: a, pathExtExe: o } = l(e, t), u = [], d = (n) => new Promise((a, o) => {
			if (n === r.length) return t.all && u.length ? a(u) : o(c(e));
			let s = r[n], l = /^".*"$/.test(s) ? s.slice(1, -1) : s, d = i.join(l, e), p = !l && /^\.[\\\/]/.test(e) ? e.slice(0, 2) + d : d;
			a(f(p, n, 0));
		}), f = (e, n, r) => new Promise((i, c) => {
			if (r === a.length) return i(d(n + 1));
			let l = a[r];
			s(e + l, { pathExt: o }, (a, o) => {
				if (!a && o) {
					if (t.all) u.push(e + l);
					else return i(e + l);
				}
				return i(f(e, n, r + 1));
			});
		});
		return n ? d(0).then((e) => n(null, e), n) : d(0);
	};
	n.exports = u, u.sync = (e, t) => {
		t ||= {};
		let { pathEnv: n, pathExt: r, pathExtExe: a } = l(e, t), o = [];
		for (let c = 0; c < n.length; c++) {
			let l = n[c], u = /^".*"$/.test(l) ? l.slice(1, -1) : l, d = i.join(u, e), f = !u && /^\.[\\\/]/.test(e) ? e.slice(0, 2) + d : d;
			for (let e = 0; e < r.length; e++) {
				let n = f + r[e];
				try {
					if (s.sync(n, { pathExt: a })) {
						if (t.all) o.push(n);
						else return n;
					}
				} catch {}
			}
		}
		if (t.all && o.length) return o;
		if (t.nothrow) return null;
		throw c(e);
	};
}));
var c = c$1(((e, t) => {
	let n = (e = {}) => {
		let t = e.env || process.env;
		return (e.platform || process.platform) === `win32` ? Object.keys(t).reverse().find((e) => e.toUpperCase() === `PATH`) || `Path` : `PATH`;
	};
	t.exports = n, t.exports.default = n;
}));
var l = c$1(((t, n) => {
	let r = p$1(`path`), i = s(), a = c();
	function o(e, t) {
		let n = e.options.env || process.env, o = process.cwd(), s = e.options.cwd != null, c = s && process.chdir !== void 0 && !process.chdir.disabled;
		if (c) try {
			process.chdir(e.options.cwd);
		} catch {}
		let l;
		try {
			l = i.sync(e.command, {
				path: n[a({ env: n })],
				pathExt: t ? r.delimiter : void 0
			});
		} catch {} finally {
			c && process.chdir(o);
		}
		return l &&= r.resolve(s ? e.options.cwd : ``, l), l;
	}
	function l(e) {
		return o(e) || o(e, !0);
	}
	n.exports = l;
}));
var u = c$1(((e, t) => {
	let n = /([()\][%!^"`<>&|;, *?])/g;
	function r(e) {
		return e = e.replace(n, `^$1`), e;
	}
	function i(e, t) {
		return e = `${e}`, e = e.replace(/(?=(\\+?)?)\1"/g, `$1$1\\"`), e = e.replace(/(?=(\\+?)?)\1$/, `$1$1`), e = `"${e}"`, e = e.replace(n, `^$1`), t && (e = e.replace(n, `^$1`)), e;
	}
	t.exports.command = r, t.exports.argument = i;
}));
var d = c$1(((e, t) => {
	t.exports = /^#!(.*)/;
}));
var f = c$1(((e, t) => {
	let n = d();
	t.exports = (e = ``) => {
		let t = e.match(n);
		if (!t) return null;
		let [r, i] = t[0].replace(/#! ?/, ``).split(` `), a = r.split(`/`).pop();
		return a === `env` ? i : i ? `${a} ${i}` : a;
	};
}));
var p = c$1(((t, n) => {
	let r = p$1(`fs`), i = f();
	function a(e) {
		let t = Buffer.alloc(150), n;
		try {
			n = r.openSync(e, `r`), r.readSync(n, t, 0, 150, 0), r.closeSync(n);
		} catch {}
		return i(t.toString());
	}
	n.exports = a;
}));
var m = c$1(((t, n) => {
	let r = p$1(`path`), i = l(), a = u(), o = p(), s = process.platform === `win32`, c = /\.(?:com|exe)$/i, d = /node_modules[\\/].bin[\\/][^\\/]+\.cmd$/i;
	function f(e) {
		e.file = i(e);
		let t = e.file && o(e.file);
		return t ? (e.args.unshift(e.file), e.command = t, i(e)) : e.file;
	}
	function m(e) {
		if (!s) return e;
		let t = f(e), n = !c.test(t);
		if (e.options.forceShell || n) {
			let n = d.test(t);
			e.command = r.normalize(e.command), e.command = a.command(e.command), e.args = e.args.map((e) => a.argument(e, n)), e.args = [
				`/d`,
				`/s`,
				`/c`,
				`"${[e.command].concat(e.args).join(` `)}"`
			], e.command = process.env.comspec || `cmd.exe`, e.options.windowsVerbatimArguments = !0;
		}
		return e;
	}
	function h(e, t, n) {
		t && !Array.isArray(t) && (n = t, t = null), t = t ? t.slice(0) : [], n = Object.assign({}, n);
		let r = {
			command: e,
			args: t,
			options: n,
			file: void 0,
			original: {
				command: e,
				args: t
			}
		};
		return n.shell ? r : m(r);
	}
	n.exports = h;
}));
var h = c$1(((e, t) => {
	let n = process.platform === `win32`;
	function r(e, t) {
		return Object.assign(Error(`${t} ${e.command} ENOENT`), {
			code: `ENOENT`,
			errno: `ENOENT`,
			syscall: `${t} ${e.command}`,
			path: e.command,
			spawnargs: e.args
		});
	}
	function i(e, t) {
		if (!n) return;
		let r = e.emit;
		e.emit = function(n, i) {
			if (n === `exit`) {
				let n = a(i, t);
				if (n) return r.call(e, `error`, n);
			}
			return r.apply(e, arguments);
		};
	}
	function a(e, t) {
		return n && e === 1 && !t.file ? r(t.original, `spawn`) : null;
	}
	function o(e, t) {
		return n && e === 1 && !t.file ? r(t.original, `spawnSync`) : null;
	}
	t.exports = {
		hookChildProcess: i,
		verifyENOENT: a,
		verifyENOENTSync: o,
		notFoundError: r
	};
}));
var g = c$1(((t, n) => {
	let r = p$1(`child_process`), i = m(), a = h();
	function o(e, t, n) {
		let o = i(e, t, n), s = r.spawn(o.command, o.args, o.options);
		return a.hookChildProcess(s, o), s;
	}
	function s(e, t, n) {
		let o = i(e, t, n), s = r.spawnSync(o.command, o.args, o.options);
		return s.error = s.error || a.verifyENOENTSync(s.status, o), s;
	}
	n.exports = o, n.exports.spawn = o, n.exports.sync = s, n.exports._parse = i, n.exports._enoent = a;
}));
var _ = c$1(((e, t) => {
	t.exports = (e) => {
		let t = typeof e == `string` ? `
` : 10, n = typeof e == `string` ? `\r` : 13;
		return e[e.length - 1] === t && (e = e.slice(0, e.length - 1)), e[e.length - 1] === n && (e = e.slice(0, e.length - 1)), e;
	};
}));
var v = c$1(((t, n) => {
	let r = p$1(`path`), i = c(), a = (e) => {
		e = {
			cwd: process.cwd(),
			path: process.env[i()],
			execPath: process.execPath,
			...e
		};
		let t, n = r.resolve(e.cwd), a = [];
		for (; t !== n;) a.push(r.join(n, `node_modules/.bin`)), t = n, n = r.resolve(n, `..`);
		let o = r.resolve(e.cwd, e.execPath, `..`);
		return a.push(o), a.concat(e.path).join(r.delimiter);
	};
	n.exports = a, n.exports.default = a, n.exports.env = (e) => {
		e = {
			env: process.env,
			...e
		};
		let t = { ...e.env }, r = i({ env: t });
		return e.path = t[r], t[r] = n.exports(e), t;
	};
}));
var y = c$1(((e, t) => {
	let n = (e, t) => {
		for (let n of Reflect.ownKeys(t)) Object.defineProperty(e, n, Object.getOwnPropertyDescriptor(t, n));
		return e;
	};
	t.exports = n, t.exports.default = n;
}));
var b = c$1(((e, t) => {
	let n = y(), r = /* @__PURE__ */ new WeakMap(), i = (e, t = {}) => {
		if (typeof e != `function`) throw TypeError(`Expected a function`);
		let i, a = 0, o = e.displayName || e.name || `<anonymous>`, s = function(...n) {
			if (r.set(s, ++a), a === 1) i = e.apply(this, n), e = null;
			else if (t.throw === !0) throw Error(`Function \`${o}\` can only be called once`);
			return i;
		};
		return n(s, e), r.set(s, a), s;
	};
	t.exports = i, t.exports.default = i, t.exports.callCount = (e) => {
		if (!r.has(e)) throw Error(`The given function \`${e.name}\` is not wrapped by the \`onetime\` package`);
		return r.get(e);
	};
}));
var x = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.SIGNALS = void 0, e.SIGNALS = [
		{
			name: `SIGHUP`,
			number: 1,
			action: `terminate`,
			description: `Terminal closed`,
			standard: `posix`
		},
		{
			name: `SIGINT`,
			number: 2,
			action: `terminate`,
			description: `User interruption with CTRL-C`,
			standard: `ansi`
		},
		{
			name: `SIGQUIT`,
			number: 3,
			action: `core`,
			description: `User interruption with CTRL-\\`,
			standard: `posix`
		},
		{
			name: `SIGILL`,
			number: 4,
			action: `core`,
			description: `Invalid machine instruction`,
			standard: `ansi`
		},
		{
			name: `SIGTRAP`,
			number: 5,
			action: `core`,
			description: `Debugger breakpoint`,
			standard: `posix`
		},
		{
			name: `SIGABRT`,
			number: 6,
			action: `core`,
			description: `Aborted`,
			standard: `ansi`
		},
		{
			name: `SIGIOT`,
			number: 6,
			action: `core`,
			description: `Aborted`,
			standard: `bsd`
		},
		{
			name: `SIGBUS`,
			number: 7,
			action: `core`,
			description: `Bus error due to misaligned, non-existing address or paging error`,
			standard: `bsd`
		},
		{
			name: `SIGEMT`,
			number: 7,
			action: `terminate`,
			description: `Command should be emulated but is not implemented`,
			standard: `other`
		},
		{
			name: `SIGFPE`,
			number: 8,
			action: `core`,
			description: `Floating point arithmetic error`,
			standard: `ansi`
		},
		{
			name: `SIGKILL`,
			number: 9,
			action: `terminate`,
			description: `Forced termination`,
			standard: `posix`,
			forced: !0
		},
		{
			name: `SIGUSR1`,
			number: 10,
			action: `terminate`,
			description: `Application-specific signal`,
			standard: `posix`
		},
		{
			name: `SIGSEGV`,
			number: 11,
			action: `core`,
			description: `Segmentation fault`,
			standard: `ansi`
		},
		{
			name: `SIGUSR2`,
			number: 12,
			action: `terminate`,
			description: `Application-specific signal`,
			standard: `posix`
		},
		{
			name: `SIGPIPE`,
			number: 13,
			action: `terminate`,
			description: `Broken pipe or socket`,
			standard: `posix`
		},
		{
			name: `SIGALRM`,
			number: 14,
			action: `terminate`,
			description: `Timeout or timer`,
			standard: `posix`
		},
		{
			name: `SIGTERM`,
			number: 15,
			action: `terminate`,
			description: `Termination`,
			standard: `ansi`
		},
		{
			name: `SIGSTKFLT`,
			number: 16,
			action: `terminate`,
			description: `Stack is empty or overflowed`,
			standard: `other`
		},
		{
			name: `SIGCHLD`,
			number: 17,
			action: `ignore`,
			description: `Child process terminated, paused or unpaused`,
			standard: `posix`
		},
		{
			name: `SIGCLD`,
			number: 17,
			action: `ignore`,
			description: `Child process terminated, paused or unpaused`,
			standard: `other`
		},
		{
			name: `SIGCONT`,
			number: 18,
			action: `unpause`,
			description: `Unpaused`,
			standard: `posix`,
			forced: !0
		},
		{
			name: `SIGSTOP`,
			number: 19,
			action: `pause`,
			description: `Paused`,
			standard: `posix`,
			forced: !0
		},
		{
			name: `SIGTSTP`,
			number: 20,
			action: `pause`,
			description: `Paused using CTRL-Z or "suspend"`,
			standard: `posix`
		},
		{
			name: `SIGTTIN`,
			number: 21,
			action: `pause`,
			description: `Background process cannot read terminal input`,
			standard: `posix`
		},
		{
			name: `SIGBREAK`,
			number: 21,
			action: `terminate`,
			description: `User interruption with CTRL-BREAK`,
			standard: `other`
		},
		{
			name: `SIGTTOU`,
			number: 22,
			action: `pause`,
			description: `Background process cannot write to terminal output`,
			standard: `posix`
		},
		{
			name: `SIGURG`,
			number: 23,
			action: `ignore`,
			description: `Socket received out-of-band data`,
			standard: `bsd`
		},
		{
			name: `SIGXCPU`,
			number: 24,
			action: `core`,
			description: `Process timed out`,
			standard: `bsd`
		},
		{
			name: `SIGXFSZ`,
			number: 25,
			action: `core`,
			description: `File too big`,
			standard: `bsd`
		},
		{
			name: `SIGVTALRM`,
			number: 26,
			action: `terminate`,
			description: `Timeout or timer`,
			standard: `bsd`
		},
		{
			name: `SIGPROF`,
			number: 27,
			action: `terminate`,
			description: `Timeout or timer`,
			standard: `bsd`
		},
		{
			name: `SIGWINCH`,
			number: 28,
			action: `ignore`,
			description: `Terminal window size changed`,
			standard: `bsd`
		},
		{
			name: `SIGIO`,
			number: 29,
			action: `terminate`,
			description: `I/O is available`,
			standard: `other`
		},
		{
			name: `SIGPOLL`,
			number: 29,
			action: `terminate`,
			description: `Watched event`,
			standard: `other`
		},
		{
			name: `SIGINFO`,
			number: 29,
			action: `ignore`,
			description: `Request for process information`,
			standard: `other`
		},
		{
			name: `SIGPWR`,
			number: 30,
			action: `terminate`,
			description: `Device running out of power`,
			standard: `systemv`
		},
		{
			name: `SIGSYS`,
			number: 31,
			action: `core`,
			description: `Invalid system call`,
			standard: `other`
		},
		{
			name: `SIGUNUSED`,
			number: 31,
			action: `terminate`,
			description: `Invalid system call`,
			standard: `other`
		}
	];
}));
var S = c$1(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.SIGRTMAX = e.getRealtimeSignals = void 0, e.getRealtimeSignals = function() {
		let e = r - n + 1;
		return Array.from({ length: e }, t);
	};
	let t = function(e, t) {
		return {
			name: `SIGRT${t + 1}`,
			number: n + t,
			action: `terminate`,
			description: `Application-specific signal (realtime)`,
			standard: `posix`
		};
	}, n = 34, r = 64;
	e.SIGRTMAX = 64;
}));
var C = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), t.getSignals = void 0;
	var n = p$1(`os`), r = x(), i = S();
	t.getSignals = function() {
		let e = (0, i.getRealtimeSignals)();
		return [...r.SIGNALS, ...e].map(a);
	};
	let a = function({ name: e, number: t, description: r, action: i, forced: a = !1, standard: o }) {
		let { signals: { [e]: s } } = n.constants, c = s !== void 0;
		return {
			name: e,
			number: c ? s : t,
			description: r,
			supported: c,
			action: i,
			forced: a,
			standard: o
		};
	};
}));
var w = c$1(((t) => {
	Object.defineProperty(t, "__esModule", { value: !0 }), t.signalsByNumber = t.signalsByName = void 0;
	var n = p$1(`os`), r = C(), i = S();
	let a = function() {
		return (0, r.getSignals)().reduce(o, {});
	}, o = function(e, { name: t, number: n, description: r, supported: i, action: a, forced: o, standard: s }) {
		return {
			...e,
			[t]: {
				name: t,
				number: n,
				description: r,
				supported: i,
				action: a,
				forced: o,
				standard: s
			}
		};
	};
	t.signalsByName = a();
	let s = function() {
		let e = (0, r.getSignals)(), t = i.SIGRTMAX + 1, n = Array.from({ length: t }, (t, n) => c(n, e));
		return Object.assign({}, ...n);
	}, c = function(e, t) {
		let n = l(e, t);
		if (n === void 0) return {};
		let { name: r, description: i, supported: a, action: o, forced: s, standard: c } = n;
		return { [e]: {
			name: r,
			number: e,
			description: i,
			supported: a,
			action: o,
			forced: s,
			standard: c
		} };
	}, l = function(e, t) {
		let r = t.find(({ name: t }) => n.constants.signals[t] === e);
		return r === void 0 ? t.find((t) => t.number === e) : r;
	};
	t.signalsByNumber = s();
}));
var T = c$1(((e, t) => {
	let { signalsByName: n } = w(), r = ({ timedOut: e, timeout: t, errorCode: n, signal: r, signalDescription: i, exitCode: a, isCanceled: o }) => e ? `timed out after ${t} milliseconds` : o ? `was canceled` : n === void 0 ? r === void 0 ? a === void 0 ? `failed` : `failed with exit code ${a}` : `was killed with ${r} (${i})` : `failed with ${n}`;
	t.exports = ({ stdout: e, stderr: t, all: i, error: a, signal: o, exitCode: s, command: c, escapedCommand: l, timedOut: u, isCanceled: d, killed: f, parsed: { options: { timeout: p } } }) => {
		s = s === null ? void 0 : s, o = o === null ? void 0 : o;
		let m = o === void 0 ? void 0 : n[o].description, h = a && a.code, g = `Command ${r({
			timedOut: u,
			timeout: p,
			errorCode: h,
			signal: o,
			signalDescription: m,
			exitCode: s,
			isCanceled: d
		})}: ${c}`, _ = Object.prototype.toString.call(a) === `[object Error]`, v = _ ? `${g}\n${a.message}` : g, y = [
			v,
			t,
			e
		].filter(Boolean).join(`
`);
		return _ ? (a.originalMessage = a.message, a.message = y) : a = Error(y), a.shortMessage = v, a.command = c, a.escapedCommand = l, a.exitCode = s, a.signal = o, a.signalDescription = m, a.stdout = e, a.stderr = t, i !== void 0 && (a.all = i), `bufferedData` in a && delete a.bufferedData, a.failed = !0, a.timedOut = !!u, a.isCanceled = d, a.killed = f && !u, a;
	};
}));
var E = c$1(((e, t) => {
	let n = [
		`stdin`,
		`stdout`,
		`stderr`
	], r = (e) => n.some((t) => e[t] !== void 0), i = (e) => {
		if (!e) return;
		let { stdio: t } = e;
		if (t === void 0) return n.map((t) => e[t]);
		if (r(e)) throw Error(`It's not possible to provide \`stdio\` in combination with one of ${n.map((e) => `\`${e}\``).join(`, `)}`);
		if (typeof t == `string`) return t;
		if (!Array.isArray(t)) throw TypeError(`Expected \`stdio\` to be of type \`string\` or \`Array\`, got \`${typeof t}\``);
		let i = Math.max(t.length, n.length);
		return Array.from({ length: i }, (e, n) => t[n]);
	};
	t.exports = i, t.exports.node = (e) => {
		let t = i(e);
		return t === `ipc` ? `ipc` : t === void 0 || typeof t == `string` ? [
			t,
			t,
			t,
			`ipc`
		] : t.includes(`ipc`) ? t : [...t, `ipc`];
	};
}));
var D = c$1(((e, t) => {
	t.exports = [
		`SIGABRT`,
		`SIGALRM`,
		`SIGHUP`,
		`SIGINT`,
		`SIGTERM`
	], process.platform !== `win32` && t.exports.push(`SIGVTALRM`, `SIGXCPU`, `SIGXFSZ`, `SIGUSR2`, `SIGTRAP`, `SIGSYS`, `SIGQUIT`, `SIGIOT`), process.platform === `linux` && t.exports.push(`SIGIO`, `SIGPOLL`, `SIGPWR`, `SIGSTKFLT`, `SIGUNUSED`);
}));
var O = c$1(((t, n) => {
	var r = global.process;
	let i = function(e) {
		return e && typeof e == `object` && typeof e.removeListener == `function` && typeof e.emit == `function` && typeof e.reallyExit == `function` && typeof e.listeners == `function` && typeof e.kill == `function` && typeof e.pid == `number` && typeof e.on == `function`;
	};
	if (!i(r)) n.exports = function() {
		return function() {};
	};
	else {
		var a = p$1(`assert`), o = D(), s = /^win/i.test(r.platform), c = p$1(`events`);
		typeof c != `function` && (c = c.EventEmitter);
		var l;
		r.__signal_exit_emitter__ ? l = r.__signal_exit_emitter__ : (l = r.__signal_exit_emitter__ = new c(), l.count = 0, l.emitted = {}), l.infinite || (l.setMaxListeners(1 / 0), l.infinite = !0), n.exports = function(e, t) {
			if (!i(global.process)) return function() {};
			a.equal(typeof e, `function`, `a callback must be provided for exit handler`), p === !1 && m();
			var n = `exit`;
			return t && t.alwaysLast && (n = `afterexit`), l.on(n, e), function() {
				l.removeListener(n, e), l.listeners(`exit`).length === 0 && l.listeners(`afterexit`).length === 0 && u();
			};
		};
		var u = function() {
			p && i(global.process) && (p = !1, o.forEach(function(e) {
				try {
					r.removeListener(e, f[e]);
				} catch {}
			}), r.emit = _, r.reallyExit = h, --l.count);
		};
		n.exports.unload = u;
		var d = function(e, t, n) {
			l.emitted[e] || (l.emitted[e] = !0, l.emit(e, t, n));
		}, f = {};
		o.forEach(function(e) {
			f[e] = function() {
				i(global.process) && r.listeners(e).length === l.count && (u(), d(`exit`, null, e), d(`afterexit`, null, e), s && e === `SIGHUP` && (e = `SIGINT`), r.kill(r.pid, e));
			};
		}), n.exports.signals = function() {
			return o;
		};
		var p = !1, m = function() {
			!p && i(global.process) && (p = !0, l.count += 1, o = o.filter(function(e) {
				try {
					return r.on(e, f[e]), !0;
				} catch {
					return !1;
				}
			}), r.emit = v, r.reallyExit = g);
		};
		n.exports.load = m;
		var h = r.reallyExit, g = function(e) {
			i(global.process) && (r.exitCode = e || 0, d(`exit`, r.exitCode, null), d(`afterexit`, r.exitCode, null), h.call(r, r.exitCode));
		}, _ = r.emit, v = function(e, t) {
			if (e === `exit` && i(global.process)) {
				t !== void 0 && (r.exitCode = t);
				var n = _.apply(this, arguments);
				return d(`exit`, r.exitCode, null), d(`afterexit`, r.exitCode, null), n;
			}
			return _.apply(this, arguments);
		};
	}
}));
var k = c$1(((t, n) => {
	let r = p$1(`os`), i = O(), a = (e, t = `SIGTERM`, n = {}) => {
		let r = e(t);
		return o(e, t, n, r), r;
	}, o = (e, t, n, r) => {
		if (!s(t, n, r)) return;
		let i = l(n), a = setTimeout(() => {
			e(`SIGKILL`);
		}, i);
		a.unref && a.unref();
	}, s = (e, { forceKillAfterTimeout: t }, n) => c(e) && t !== !1 && n, c = (e) => e === r.constants.signals.SIGTERM || typeof e == `string` && e.toUpperCase() === `SIGTERM`, l = ({ forceKillAfterTimeout: e = !0 }) => {
		if (e === !0) return 5e3;
		if (!Number.isFinite(e) || e < 0) throw TypeError(`Expected the \`forceKillAfterTimeout\` option to be a non-negative integer, got \`${e}\` (${typeof e})`);
		return e;
	}, u = (e, t) => {
		e.kill() && (t.isCanceled = !0);
	}, d = (e, t, n) => {
		e.kill(t), n(Object.assign(Error(`Timed out`), {
			timedOut: !0,
			signal: t
		}));
	};
	n.exports = {
		spawnedKill: a,
		spawnedCancel: u,
		setupTimeout: (e, { timeout: t, killSignal: n = `SIGTERM` }, r) => {
			if (t === 0 || t === void 0) return r;
			let i, a = new Promise((r, a) => {
				i = setTimeout(() => {
					d(e, n, a);
				}, t);
			}), o = r.finally(() => {
				clearTimeout(i);
			});
			return Promise.race([a, o]);
		},
		validateTimeout: ({ timeout: e }) => {
			if (e !== void 0 && (!Number.isFinite(e) || e < 0)) throw TypeError(`Expected the \`timeout\` option to be a non-negative integer, got \`${e}\` (${typeof e})`);
		},
		setExitHandler: async (e, { cleanup: t, detached: n }, r) => {
			if (!t || n) return r;
			let a = i(() => {
				e.kill();
			});
			return r.finally(() => {
				a();
			});
		}
	};
}));
var A = c$1(((t, n) => {
	let { PassThrough: r } = p$1(`stream`);
	n.exports = (e) => {
		e = { ...e };
		let { array: t } = e, { encoding: n } = e, i = n === `buffer`, a = !1;
		t ? a = !(n || i) : n ||= `utf8`, i && (n = null);
		let o = new r({ objectMode: a });
		n && o.setEncoding(n);
		let s = 0, c = [];
		return o.on(`data`, (e) => {
			c.push(e), a ? s = c.length : s += e.length;
		}), o.getBufferedValue = () => t ? c : i ? Buffer.concat(c, s) : c.join(``), o.getBufferedLength = () => s, o;
	};
}));
var j = c$1(((t, n) => {
	let { constants: r } = p$1(`buffer`), i = p$1(`stream`), { promisify: a } = p$1(`util`), o = A(), s = a(i.pipeline);
	var c = class extends Error {
		constructor() {
			super(`maxBuffer exceeded`), this.name = `MaxBufferError`;
		}
	};
	async function l(e, t) {
		if (!e) throw Error(`Expected a stream`);
		t = {
			maxBuffer: 1 / 0,
			...t
		};
		let { maxBuffer: n } = t, i = o(t);
		return await new Promise((t, a) => {
			let o = (e) => {
				e && i.getBufferedLength() <= r.MAX_LENGTH && (e.bufferedData = i.getBufferedValue()), a(e);
			};
			(async () => {
				try {
					await s(e, i), t();
				} catch (e) {
					o(e);
				}
			})(), i.on(`data`, () => {
				i.getBufferedLength() > n && o(new c());
			});
		}), i.getBufferedValue();
	}
	n.exports = l, n.exports.buffer = (e, t) => l(e, {
		...t,
		encoding: `buffer`
	}), n.exports.array = (e, t) => l(e, {
		...t,
		array: !0
	}), n.exports.MaxBufferError = c;
}));
var M = c$1(((t, n) => {
	let { PassThrough: r } = p$1(`stream`);
	n.exports = function() {
		var e = [], t = new r({ objectMode: !0 });
		return t.setMaxListeners(0), t.add = n, t.isEmpty = i, t.on(`unpipe`, a), Array.prototype.slice.call(arguments).forEach(n), t;
		function n(r) {
			return Array.isArray(r) ? (r.forEach(n), this) : (e.push(r), r.once(`end`, a.bind(null, r)), r.once(`error`, t.emit.bind(t, `error`)), r.pipe(t, { end: !1 }), this);
		}
		function i() {
			return e.length == 0;
		}
		function a(n) {
			e = e.filter(function(e) {
				return e !== n;
			}), !e.length && t.readable && t.end();
		}
	};
}));
var N = c$1(((e, t$1) => {
	let r = t(), i = j(), a = M(), o = (e, t) => {
		t !== void 0 && e.stdin !== void 0 && (r(t) ? t.pipe(e.stdin) : e.stdin.end(t));
	}, s = (e, { all: t }) => {
		if (!t || !e.stdout && !e.stderr) return;
		let n = a();
		return e.stdout && n.add(e.stdout), e.stderr && n.add(e.stderr), n;
	}, c = async (e, t) => {
		if (e) {
			e.destroy();
			try {
				return await t;
			} catch (e) {
				return e.bufferedData;
			}
		}
	}, l = (e, { encoding: t, buffer: n, maxBuffer: r }) => {
		if (e && n) return t ? i(e, {
			encoding: t,
			maxBuffer: r
		}) : i.buffer(e, { maxBuffer: r });
	};
	t$1.exports = {
		handleInput: o,
		makeAllStream: s,
		getSpawnedResult: async ({ stdout: e, stderr: t, all: n }, { encoding: r, buffer: i, maxBuffer: a }, o) => {
			let s = l(e, {
				encoding: r,
				buffer: i,
				maxBuffer: a
			}), u = l(t, {
				encoding: r,
				buffer: i,
				maxBuffer: a
			}), d = l(n, {
				encoding: r,
				buffer: i,
				maxBuffer: a * 2
			});
			try {
				return await Promise.all([
					o,
					s,
					u,
					d
				]);
			} catch (r) {
				return Promise.all([
					{
						error: r,
						signal: r.signal,
						timedOut: r.timedOut
					},
					c(e, s),
					c(t, u),
					c(n, d)
				]);
			}
		},
		validateInputSync: ({ input: e }) => {
			if (r(e)) throw TypeError("The `input` option cannot be a stream in sync mode");
		}
	};
}));
var P = c$1(((e, t) => {
	let n = (async () => {})().constructor.prototype, r = [
		`then`,
		`catch`,
		`finally`
	].map((e) => [e, Reflect.getOwnPropertyDescriptor(n, e)]);
	t.exports = {
		mergePromise: (e, t) => {
			for (let [n, i] of r) {
				let r = typeof t == `function` ? (...e) => Reflect.apply(i.value, t(), e) : i.value.bind(t);
				Reflect.defineProperty(e, n, {
					...i,
					value: r
				});
			}
			return e;
		},
		getSpawnedPromise: (e) => new Promise((t, n) => {
			e.on(`exit`, (e, n) => {
				t({
					exitCode: e,
					signal: n
				});
			}), e.on(`error`, (e) => {
				n(e);
			}), e.stdin && e.stdin.on(`error`, (e) => {
				n(e);
			});
		})
	};
}));
var F = c$1(((e, t) => {
	let n = (e, t = []) => Array.isArray(t) ? [e, ...t] : [e], r = /^[\w.-]+$/, i = /"/g, a = (e) => typeof e != `string` || r.test(e) ? e : `"${e.replace(i, `\\"`)}"`, o = (e, t) => n(e, t).join(` `), s = (e, t) => n(e, t).map((e) => a(e)).join(` `), c = / +/g;
	t.exports = {
		joinCommand: o,
		getEscapedCommand: s,
		parseCommand: (e) => {
			let t = [];
			for (let n of e.trim().split(c)) {
				let e = t[t.length - 1];
				e && e.endsWith(`\\`) ? t[t.length - 1] = `${e.slice(0, -1)} ${n}` : t.push(n);
			}
			return t;
		}
	};
}));
var I = c$1(((t, n) => {
	let r = p$1(`path`), i = p$1(`child_process`), a = g(), o = _(), s = v(), c = b(), l = T(), u = E(), { spawnedKill: d, spawnedCancel: f, setupTimeout: p, validateTimeout: m, setExitHandler: h } = k(), { handleInput: y, getSpawnedResult: x, makeAllStream: S, validateInputSync: C } = N(), { mergePromise: w, getSpawnedPromise: D } = P(), { joinCommand: O, parseCommand: A, getEscapedCommand: j } = F(), M = ({ env: e, extendEnv: t, preferLocal: n, localDir: r, execPath: i }) => {
		let a = t ? {
			...process.env,
			...e
		} : e;
		return n ? s.env({
			env: a,
			cwd: r,
			execPath: i
		}) : a;
	}, I = (e, t, n = {}) => {
		let i = a._parse(e, t, n);
		return e = i.command, t = i.args, n = i.options, n = {
			maxBuffer: 1e8,
			buffer: !0,
			stripFinalNewline: !0,
			extendEnv: !0,
			preferLocal: !1,
			localDir: n.cwd || process.cwd(),
			execPath: process.execPath,
			encoding: `utf8`,
			reject: !0,
			cleanup: !0,
			all: !1,
			windowsHide: !0,
			...n
		}, n.env = M(n), n.stdio = u(n), process.platform === `win32` && r.basename(e, `.exe`) === `cmd` && t.unshift(`/q`), {
			file: e,
			args: t,
			options: n,
			parsed: i
		};
	}, L = (e, t, n) => typeof t != `string` && !Buffer.isBuffer(t) ? n === void 0 ? void 0 : `` : e.stripFinalNewline ? o(t) : t, R = (e, t, n) => {
		let r = I(e, t, n), a = O(e, t), o = j(e, t);
		m(r.options);
		let s;
		try {
			s = i.spawn(r.file, r.args, r.options);
		} catch (e) {
			let t = new i.ChildProcess(), n = Promise.reject(l({
				error: e,
				stdout: ``,
				stderr: ``,
				all: ``,
				command: a,
				escapedCommand: o,
				parsed: r,
				timedOut: !1,
				isCanceled: !1,
				killed: !1
			}));
			return w(t, n);
		}
		let u = D(s), g = p(s, r.options, u), _ = h(s, r.options, g), v = { isCanceled: !1 };
		s.kill = d.bind(null, s.kill.bind(s)), s.cancel = f.bind(null, s, v);
		let b = c(async () => {
			let [{ error: e, exitCode: t, signal: n, timedOut: i }, c, u, d] = await x(s, r.options, _), f = L(r.options, c), p = L(r.options, u), m = L(r.options, d);
			if (e || t !== 0 || n !== null) {
				let c = l({
					error: e,
					exitCode: t,
					signal: n,
					stdout: f,
					stderr: p,
					all: m,
					command: a,
					escapedCommand: o,
					parsed: r,
					timedOut: i,
					isCanceled: v.isCanceled,
					killed: s.killed
				});
				if (!r.options.reject) return c;
				throw c;
			}
			return {
				command: a,
				escapedCommand: o,
				exitCode: 0,
				stdout: f,
				stderr: p,
				all: m,
				failed: !1,
				timedOut: !1,
				isCanceled: !1,
				killed: !1
			};
		});
		return y(s, r.options.input), s.all = S(s, r.options), w(s, b);
	};
	n.exports = R, n.exports.sync = (e, t, n) => {
		let r = I(e, t, n), a = O(e, t), o = j(e, t);
		C(r.options);
		let s;
		try {
			s = i.spawnSync(r.file, r.args, r.options);
		} catch (e) {
			throw l({
				error: e,
				stdout: ``,
				stderr: ``,
				all: ``,
				command: a,
				escapedCommand: o,
				parsed: r,
				timedOut: !1,
				isCanceled: !1,
				killed: !1
			});
		}
		let c = L(r.options, s.stdout, s.error), u = L(r.options, s.stderr, s.error);
		if (s.error || s.status !== 0 || s.signal !== null) {
			let e = l({
				stdout: c,
				stderr: u,
				error: s.error,
				signal: s.signal,
				exitCode: s.status,
				command: a,
				escapedCommand: o,
				parsed: r,
				timedOut: s.error && s.error.code === `ETIMEDOUT`,
				isCanceled: !1,
				killed: s.signal !== null
			});
			if (!r.options.reject) return e;
			throw e;
		}
		return {
			command: a,
			escapedCommand: o,
			exitCode: 0,
			stdout: c,
			stderr: u,
			failed: !1,
			timedOut: !1,
			isCanceled: !1,
			killed: !1
		};
	}, n.exports.command = (e, t) => {
		let [n, ...r] = A(e);
		return R(n, r, t);
	}, n.exports.commandSync = (e, t) => {
		let [n, ...r] = A(e);
		return R.sync(n, r, t);
	}, n.exports.node = (e, t, n = {}) => {
		t && !Array.isArray(t) && typeof t == `object` && (n = t, t = []);
		let r = u.node(n), i = process.execArgv.filter((e) => !e.startsWith(`--inspect`)), { nodePath: a = process.execPath, nodeOptions: o = i } = n;
		return R(a, [
			...o,
			e,
			...Array.isArray(t) ? t : []
		], {
			...n,
			stdin: void 0,
			stdout: void 0,
			stderr: void 0,
			stdio: r,
			shell: !1
		});
	};
}));
var L = c$1(((t, n) => {
	var r = Object.create, i = Object.defineProperty, a = Object.getOwnPropertyDescriptor, o = Object.getOwnPropertyNames, s = Object.getPrototypeOf, c = Object.prototype.hasOwnProperty, l = (e, t) => {
		for (var n in t) i(e, n, {
			get: t[n],
			enumerable: !0
		});
	}, u = (e, t, n, r) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let s of o(t)) !c.call(e, s) && s !== n && i(e, s, {
			get: () => t[s],
			enumerable: !(r = a(t, s)) || r.enumerable
		});
		return e;
	}, d = (e, t, n) => (n = e == null ? {} : r(s(e)), u(t || !e || !e.__esModule ? i(n, `default`, {
		value: e,
		enumerable: !0
	}) : n, e)), f = (e) => u(i({}, `__esModule`, { value: !0 }), e), p = {};
	l(p, {
		getEnvPath: () => _,
		prependPathEntries: () => h,
		setEnvPath: () => v,
		splitPath: () => g
	}), n.exports = f(p);
	var m = d(p$1(`node:path`));
	function h(e, t) {
		let n = e.split(m.default.delimiter).filter(Boolean), r = [];
		for (let e of t) !n.includes(e) && !r.includes(e) && r.push(e);
		return r.length === 0 ? e : e === `` || e === m.default.delimiter ? `${r.join(m.default.delimiter)}${e}` : [...r, e].join(m.default.delimiter);
	}
	function g(e) {
		return e.split(m.default.delimiter).filter(Boolean);
	}
	function _(e = process.env) {
		if (process.platform !== `win32`) return e.PATH ?? ``;
		let t = Object.keys(e).filter((e) => e.toLowerCase() === `path`);
		for (let n = t.length - 1; n >= 0; n--) {
			let r = e[t[n]];
			if (r !== void 0) return r;
		}
		return ``;
	}
	function v(e = process.env, t) {
		if (process.platform !== `win32`) return {
			...e,
			PATH: t
		};
		let n = { ...e };
		for (let e of Object.keys(n)) e !== `PATH` && e.toLowerCase() === `path` && delete n[e];
		return n.PATH = t, n;
	}
}));
var R = c$1(((e, t) => {
	var n = Object.defineProperty, r = Object.getOwnPropertyDescriptor, i = Object.getOwnPropertyNames, a = Object.prototype.hasOwnProperty, o = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, s = (e, t, o, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of i(t)) !a.call(e, c) && c !== o && n(e, c, {
			get: () => t[c],
			enumerable: !(s = r(t, c)) || s.enumerable
		});
		return e;
	}, c = (e) => s(n({}, `__esModule`, { value: !0 }), e), l = {};
	o(l, {
		getErrorMessage: () => u,
		isMissingPathError: () => d
	}), t.exports = c(l);
	function u(e) {
		return e instanceof Error ? e.message : String(e);
	}
	function d(e) {
		return typeof e == `object` && !!e && `code` in e && (e.code === `ENOENT` || e.code === `ENOTDIR`);
	}
}));
var z = c$1(((t, n) => {
	var r = Object.create, i = Object.defineProperty, a = Object.getOwnPropertyDescriptor, o = Object.getOwnPropertyNames, s = Object.getPrototypeOf, c = Object.prototype.hasOwnProperty, l = (e, t) => {
		for (var n in t) i(e, n, {
			get: t[n],
			enumerable: !0
		});
	}, u = (e, t, n, r) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let s of o(t)) !c.call(e, s) && s !== n && i(e, s, {
			get: () => t[s],
			enumerable: !(r = a(t, s)) || r.enumerable
		});
		return e;
	}, d = (e, t, n) => (n = e == null ? {} : r(s(e)), u(t || !e || !e.__esModule ? i(n, `default`, {
		value: e,
		enumerable: !0
	}) : n, e)), f = (e) => u(i({}, `__esModule`, { value: !0 }), e), p = {};
	l(p, {
		getCanonicalPath: () => _,
		getCommandBase: () => S,
		getDirectoriesBetween: () => v,
		isNodeScript: () => b,
		isSubpath: () => x,
		statIfExists: () => y
	}), n.exports = f(p);
	var m = p$1(`node:fs/promises`), h = d(p$1(`node:path`)), g = R();
	async function _(e) {
		try {
			return await (0, m.realpath)(e);
		} catch {
			return e;
		}
	}
	function v(e, t) {
		let n = [], r = h.default.resolve(t), i = h.default.resolve(e);
		for (;;) {
			if (n.push(r), r === i) return n.reverse();
			let e = h.default.dirname(r);
			if (e === r) return [];
			r = e;
		}
	}
	async function y(e) {
		try {
			return { stats: await (0, m.stat)(e) };
		} catch (e) {
			return (0, g.isMissingPathError)(e) ? { missing: !0 } : { reason: `could not inspect: ${(0, g.getErrorMessage)(e)}` };
		}
	}
	function b(e) {
		return [
			`.js`,
			`.cjs`,
			`.mjs`
		].includes(h.default.extname(e));
	}
	function x(e, t) {
		let n = h.default.relative(e, t);
		return n === `` || n !== `` && !n.startsWith(`..`) && !h.default.isAbsolute(n);
	}
	function S(e) {
		let t = h.default.extname(e).toLowerCase();
		return process.platform === `win32` && [`.cmd`, `.exe`].includes(t) ? h.default.basename(e, t) : h.default.basename(e);
	}
}));
var B = c$1(((t, n) => {
	var r = Object.create, i = Object.defineProperty, a = Object.getOwnPropertyDescriptor, o = Object.getOwnPropertyNames, s = Object.getPrototypeOf, c = Object.prototype.hasOwnProperty, l = (e, t) => {
		for (var n in t) i(e, n, {
			get: t[n],
			enumerable: !0
		});
	}, u = (e, t, n, r) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let s of o(t)) !c.call(e, s) && s !== n && i(e, s, {
			get: () => t[s],
			enumerable: !(r = a(t, s)) || r.enumerable
		});
		return e;
	}, d = (e, t, n) => (n = e == null ? {} : r(s(e)), u(t || !e || !e.__esModule ? i(n, `default`, {
		value: e,
		enumerable: !0
	}) : n, e)), f = (e) => u(i({}, `__esModule`, { value: !0 }), e), p = {};
	l(p, {
		getSkippedNodeModulesReason: () => v,
		getUnsafeDirectoryReason: () => C,
		getUnsafePackageBinReason: () => b,
		getUnsafePackageDirectoryReason: () => x,
		getUnsafePackageFileReason: () => S,
		getUnsafeStatsReason: () => T
	}), n.exports = f(p);
	var m = p$1(`node:fs/promises`), h = d(p$1(`node:path`)), g = R(), _ = z();
	async function v(e, t) {
		let n = h.default.dirname(e);
		t ??= [n];
		for (let e of t) {
			let t;
			try {
				t = await C(e);
			} catch (e) {
				t = `could not inspect: ${(0, g.getErrorMessage)(e)}`;
			}
			if (t) return `${e} is ${t}`;
		}
		let r = await (0, _.statIfExists)(e);
		return `missing` in r ? null : `reason` in r ? r.reason : r.stats.isDirectory() ? T(r.stats) || await y(h.default.join(e, `.bin`)) : `not a directory`;
	}
	async function y(e) {
		let t = await (0, _.statIfExists)(e);
		if (`missing` in t) return null;
		if (`reason` in t) return `${e} ${t.reason}`;
		if (!t.stats.isDirectory()) return `${e} is not a directory`;
		let n = T(t.stats);
		return n ? `${e} is ${n}` : null;
	}
	async function b(e, t, n) {
		return await x(e, t) || await S(t, n);
	}
	async function x(e, t) {
		let n = (0, _.getDirectoriesBetween)(e, t);
		if (n.length === 0) return `${t} resolves outside local node_modules`;
		for (let e of n) {
			let t = await C(e);
			if (t) return `${e} is ${t}`;
		}
		return null;
	}
	async function S(e, t) {
		let n = (0, _.getDirectoriesBetween)(e, h.default.dirname(t));
		if (n.length === 0) return `${t} resolves outside package`;
		for (let e of n) {
			let t = await C(e);
			if (t) return `${e} is ${t}`;
		}
		let r = await w(t);
		return r ? `${t} is ${r}` : null;
	}
	async function C(e) {
		let t = await (0, m.stat)(e);
		return t.isDirectory() ? T(t) : `not a directory`;
	}
	async function w(e) {
		let t = await (0, m.stat)(e);
		return t.isFile() ? T(t) : `not a file`;
	}
	function T(e) {
		let t = process.geteuid ?? process.getuid;
		if (typeof t != `function`) return null;
		let n = t();
		return e.mode & 18 ? e.mode & 2 ? `world-writable` : `group-writable` : e.uid === n ? null : `owned by uid ${e.uid}, current uid is ${n}`;
	}
}));
var V = c$1(((t, n) => {
	var r = Object.create, i = Object.defineProperty, a = Object.getOwnPropertyDescriptor, o = Object.getOwnPropertyNames, s = Object.getPrototypeOf, c = Object.prototype.hasOwnProperty, l = (e, t) => {
		for (var n in t) i(e, n, {
			get: t[n],
			enumerable: !0
		});
	}, u = (e, t, n, r) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let s of o(t)) !c.call(e, s) && s !== n && i(e, s, {
			get: () => t[s],
			enumerable: !(r = a(t, s)) || r.enumerable
		});
		return e;
	}, d = (e, t, n) => (n = e == null ? {} : r(s(e)), u(t || !e || !e.__esModule ? i(n, `default`, {
		value: e,
		enumerable: !0
	}) : n, e)), f = (e) => u(i({}, `__esModule`, { value: !0 }), e), p = {};
	l(p, {
		clearCachedCliInvocation: () => T,
		clearVercelCliLookupCache: () => w,
		findVercelCli: () => x,
		getLocalBinSearch: () => P,
		resolveCachedCliInvocation: () => S,
		toVercelCliInvocation: () => C
	}), n.exports = f(p);
	var m = p$1(`node:fs/promises`), h = d(p$1(`node:path`)), g = L(), _ = R(), v = z(), y = B();
	let b = /* @__PURE__ */ new Map();
	async function x(e = {}) {
		let t = await S(h.default.resolve(e.cwd ?? process.cwd()), e.path ?? (0, g.getEnvPath)(process.env));
		return t.found ? C(t) : null;
	}
	function S(e, t) {
		let n = Y(e, t);
		if (b.has(n)) return b.get(n);
		let r = E(e, t).catch((e) => {
			throw b.delete(n), e;
		});
		return b.set(n, r), r;
	}
	function C(e) {
		return {
			command: e.command,
			commandArgs: e.commandArgs,
			source: e.source
		};
	}
	function w() {
		b.clear();
	}
	function T(e, t) {
		b.delete(Y(e, t));
	}
	async function E(e, t) {
		let n = await P(e), r = {
			localBinSearch: n.diagnostics,
			skippedLocalBins: []
		}, i = (0, g.prependPathEntries)(t, n.directories);
		for (let t of N()) {
			let a = await D(t, i, e, n, r);
			if (a) return (0, v.isNodeScript)(a.realPath) ? {
				found: !0,
				command: process.execPath,
				commandArgs: [a.realPath],
				source: a.source,
				diagnostics: r
			} : {
				found: !0,
				command: a.realPath,
				commandArgs: [],
				source: a.source,
				diagnostics: r
			};
		}
		return {
			found: !1,
			diagnostics: r
		};
	}
	async function D(e, t, n, r, i) {
		for (let a of (0, g.splitPath)(t)) {
			let t = O(a, e, n);
			try {
				if (await k(t, r, i)) {
					let n = await j(e, t, r, i);
					if (n) return n;
				}
			} catch {}
		}
		return null;
	}
	function O(e, t, n) {
		let r = h.default.isAbsolute(e) ? e : h.default.resolve(n, e);
		return h.default.join(r, t);
	}
	async function k(e, t, n) {
		try {
			return await (0, m.access)(e, process.platform === `win32` ? m.constants.F_OK : m.constants.F_OK | m.constants.X_OK), !0;
		} catch (r) {
			return (0, _.isMissingPathError)(r) || await A(e, r, t, n), !1;
		}
	}
	async function A(e, t, n, r) {
		let i = await U(e, n.directories);
		i && M(r, e, `reason` in i ? i.reason : `local bin is not accessible: ${(0, _.getErrorMessage)(t)}`);
	}
	async function j(e, t, n, r) {
		if (!(await (0, m.stat)(t)).isFile()) return null;
		let i = await (0, m.realpath)(t), a = await U(t, n.directories);
		if (!a) return {
			realPath: i,
			source: `path`
		};
		if (`reason` in a) return M(r, t, a.reason), null;
		let o = await W(e, a.directory);
		return `reason` in o ? (M(r, t, o.reason), null) : {
			realPath: o.binPath,
			source: `local-bin`
		};
	}
	function M(e, t, n) {
		e.skippedLocalBins.push({
			candidate: t,
			reason: n
		});
	}
	function N() {
		let e = [`vercel`];
		if (process.platform !== `win32`) return e;
		let t = [
			`.cmd`,
			`.exe`,
			``
		];
		return e.flatMap((e) => t.map((t) => `${e}${t}`));
	}
	async function P(e) {
		let t = await (0, v.getCanonicalPath)(h.default.resolve(e)), n = await F(t), r = [], i = [];
		for (let e of n.directories) {
			let a = h.default.join(e, `node_modules`), o = n.stopReason === `project-root-marker` ? (0, v.getDirectoriesBetween)(n.stoppedAt, e) : (0, v.getDirectoriesBetween)(e, t), s = await (0, y.getSkippedNodeModulesReason)(a, o);
			s ? r.push({
				directory: a,
				reason: s
			}) : i.push(h.default.join(a, `.bin`));
		}
		return {
			directories: i,
			diagnostics: {
				searchRoot: t,
				stoppedAt: n.stoppedAt,
				stopReason: n.stopReason,
				markerPath: n.markerPath,
				skippedNodeModules: r
			}
		};
	}
	async function F(e) {
		let t = [], n = h.default.resolve(e);
		for (;;) {
			t.push(n);
			let e = await I(n);
			if (e) return {
				directories: t,
				stoppedAt: n,
				stopReason: `project-root-marker`,
				markerPath: e.path
			};
			let r = h.default.dirname(n);
			if (r === n) return {
				directories: t,
				stoppedAt: n,
				stopReason: `filesystem-root`
			};
			n = r;
		}
	}
	async function I(e) {
		let t = h.default.join(e, `.git`);
		try {
			return await (0, m.stat)(t), { path: t };
		} catch {}
		return null;
	}
	async function V(e, t) {
		let n = h.default.resolve(e), r = n;
		try {
			r = h.default.join(await (0, m.realpath)(h.default.dirname(n)), h.default.basename(n));
		} catch {}
		for (let e of t) {
			try {
				e = await (0, m.realpath)(e);
			} catch {}
			if (r.startsWith(`${e}${h.default.sep}`)) return e;
		}
		return null;
	}
	async function H(e) {
		let t = h.default.resolve(h.default.dirname(e)), n = [t];
		try {
			let e = await (0, m.realpath)(t);
			n.includes(e) || n.push(e);
		} catch {}
		for (let e of n) if (h.default.basename(e) === `.bin` && h.default.basename(h.default.dirname(e)) === `node_modules`) return e;
		return null;
	}
	async function U(e, t) {
		let n = await V(e, t);
		if (n) return { directory: n };
		let r = await H(e);
		if (!r) return null;
		let i = h.default.dirname(r), a = await (0, y.getSkippedNodeModulesReason)(i);
		return a ? { reason: `local node_modules is ${a}` } : { reason: `local bin is outside project lookup boundary` };
	}
	async function W(e, t) {
		let n = (0, v.getCommandBase)(e), r = h.default.dirname(t);
		if (n !== `vercel` || h.default.basename(r) !== `node_modules`) return { reason: `not a local vercel bin` };
		try {
			let e = await G(r);
			if (`reason` in e) return e;
			let t = await K(e.realPackageDirectory);
			return `reason` in t ? t : (e.packageJson = t.packageJson, await q(e, n));
		} catch (e) {
			return { reason: `could not validate local vercel package: ${(0, _.getErrorMessage)(e)}` };
		}
	}
	async function G(e) {
		let t = h.default.join(e, `vercel`), n = await (0, m.realpath)(e), r = await (0, m.realpath)(t);
		if (!(0, v.isSubpath)(n, r)) return { reason: `local vercel package resolves outside local node_modules` };
		let i = await (0, y.getUnsafePackageDirectoryReason)(n, r);
		return i ? { reason: `local vercel package is unsafe: ${i}` } : {
			realNodeModulesDirectory: n,
			realPackageDirectory: r,
			packageJson: {}
		};
	}
	async function K(e) {
		let t = h.default.join(e, `package.json`), n = await (0, m.realpath)(t);
		if (!(0, v.isSubpath)(e, n)) return { reason: `local vercel package.json resolves outside package` };
		let r = await (0, y.getUnsafePackageFileReason)(e, n);
		if (r) return { reason: `local vercel package.json is unsafe: ${r}` };
		let i = JSON.parse(await (0, m.readFile)(n, `utf8`));
		return i.name === `vercel` ? { packageJson: i } : { reason: `local vercel package.json does not have name "vercel"` };
	}
	async function q(e, t) {
		let { packageJson: n, realNodeModulesDirectory: r, realPackageDirectory: i } = e, a = J(n, t);
		if (!a) return { reason: `local vercel package does not declare bin.vercel` };
		let o = h.default.resolve(i, a), s = await (0, m.realpath)(o);
		if (!(0, v.isSubpath)(i, s)) return { reason: `local vercel package bin resolves outside package` };
		let c = await (0, y.getUnsafePackageBinReason)(r, i, s);
		if (c) return { reason: `local vercel package bin is unsafe: ${c}` };
		if (process.platform !== `win32` && !(0, v.isNodeScript)(s)) try {
			await (0, m.access)(s, m.constants.F_OK | m.constants.X_OK);
		} catch (e) {
			return { reason: `local vercel package bin is not executable: ${(0, _.getErrorMessage)(e)}` };
		}
		return { binPath: s };
	}
	function J(e, t) {
		let n = e.bin;
		if (typeof n == `string`) return t === `vercel` ? n : null;
		if (n && typeof n == `object`) {
			let e = n[t];
			if (typeof e == `string`) return e;
		}
		return null;
	}
	function Y(e, t) {
		return `${e}\0${t}`;
	}
}));
var H = c$1(((t, n) => {
	var i = Object.create, a = Object.defineProperty, o = Object.getOwnPropertyDescriptor, s = Object.getOwnPropertyNames, c = Object.getPrototypeOf, l = Object.prototype.hasOwnProperty, u = (e, t) => {
		for (var n in t) a(e, n, {
			get: t[n],
			enumerable: !0
		});
	}, d = (e, t, n, r) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let i of s(t)) !l.call(e, i) && i !== n && a(e, i, {
			get: () => t[i],
			enumerable: !(r = o(t, i)) || r.enumerable
		});
		return e;
	}, f = (e, t, n) => (n = e == null ? {} : i(c(e)), d(t || !e || !e.__esModule ? a(n, `default`, {
		value: e,
		enumerable: !0
	}) : n, e)), p = (e) => d(a({}, `__esModule`, { value: !0 }), e), m = {};
	u(m, { execVercelCli: () => b }), n.exports = p(m);
	var h = f(p$1(`node:path`)), g = f(I()), _ = L(), v = r(), y = V();
	async function b(e, t = {}) {
		let n = h.default.resolve(t.cwd ?? process.cwd());
		await (0, v.assertValidCwd)(n);
		let r = C(t.env), i = (0, _.getEnvPath)(r);
		try {
			return await x(e, t, n, r, i);
		} catch (a) {
			if (a instanceof v.VercelCliError && a.code === `VERCEL_CLI_NOT_FOUND`) return (0, y.clearCachedCliInvocation)(n, i), await x(e, t, n, r, i);
			throw a;
		}
	}
	async function x(e, t, n, r, i) {
		let a = await S(n, i);
		try {
			let i = {
				input: t.input,
				stdio: t.stdio,
				stdin: t.stdin,
				stdout: t.stdout,
				stderr: t.stderr,
				timeout: t.timeout,
				cwd: n,
				env: await w(n, r),
				windowsHide: !0
			};
			t.signal && (i.signal = t.signal);
			let { stdout: o, stderr: s } = await (0, g.default)(a.command, [...a.commandArgs, ...e], i);
			return {
				stdout: o,
				stderr: s,
				invocation: a
			};
		} catch (e) {
			throw (0, v.toVercelCliError)(a, e);
		}
	}
	async function S(e, t) {
		let n = await (0, y.resolveCachedCliInvocation)(e, t);
		if (!n.found) throw new v.VercelCliError({
			code: `VERCEL_CLI_NOT_FOUND`,
			message: (0, v.getCliNotFoundMessage)(n.diagnostics)
		});
		return (0, y.toVercelCliInvocation)(n);
	}
	function C(e) {
		return e ? {
			...process.env,
			...e
		} : process.env;
	}
	async function w(e, t = process.env) {
		let n = await T(e, (0, _.getEnvPath)(t));
		return (0, _.setEnvPath)(t, (0, _.prependPathEntries)(n, [h.default.dirname(process.execPath)]));
	}
	async function T(e, t = ``) {
		return (0, _.prependPathEntries)(t, (await (0, y.getLocalBinSearch)(e)).directories);
	}
}));
var U = c$1(((e, t) => {
	var n = Object.defineProperty, i = Object.getOwnPropertyDescriptor, a = Object.getOwnPropertyNames, o = Object.prototype.hasOwnProperty, s = (e, t) => {
		for (var r in t) n(e, r, {
			get: t[r],
			enumerable: !0
		});
	}, c = (e, t, r, s) => {
		if (t && typeof t == `object` || typeof t == `function`) for (let c of a(t)) !o.call(e, c) && c !== r && n(e, c, {
			get: () => t[c],
			enumerable: !(s = i(t, c)) || s.enumerable
		});
		return e;
	}, l = (e) => c(n({}, `__esModule`, { value: !0 }), e), u = {};
	s(u, {
		VercelCliError: () => d.VercelCliError,
		clearVercelCliLookupCache: () => p.clearVercelCliLookupCache,
		execVercelCli: () => f.execVercelCli,
		findVercelCli: () => p.findVercelCli
	}), t.exports = l(u);
	var d = r(), f = H(), p = V();
}));
export { U };
