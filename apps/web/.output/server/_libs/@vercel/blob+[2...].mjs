import { __commonJSMin, __require } from "../../_runtime.mjs";
var require_windows = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = isexe;
	isexe.sync = sync;
	var fs = __require("fs");
	function checkPathExt(path, options) {
		var pathext = options.pathExt !== void 0 ? options.pathExt : process.env.PATHEXT;
		if (!pathext) return true;
		pathext = pathext.split(";");
		if (pathext.indexOf("") !== -1) return true;
		for (var i = 0; i < pathext.length; i++) {
			var p = pathext[i].toLowerCase();
			if (p && path.substr(-p.length).toLowerCase() === p) return true;
		}
		return false;
	}
	function checkStat(stat, path, options) {
		if (!stat.isSymbolicLink() && !stat.isFile()) return false;
		return checkPathExt(path, options);
	}
	function isexe(path, options, cb) {
		fs.stat(path, function(er, stat) {
			cb(er, er ? false : checkStat(stat, path, options));
		});
	}
	function sync(path, options) {
		return checkStat(fs.statSync(path), path, options);
	}
}));
var require_mode = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = isexe;
	isexe.sync = sync;
	var fs = __require("fs");
	function isexe(path, options, cb) {
		fs.stat(path, function(er, stat) {
			cb(er, er ? false : checkStat(stat, options));
		});
	}
	function sync(path, options) {
		return checkStat(fs.statSync(path), options);
	}
	function checkStat(stat, options) {
		return stat.isFile() && checkMode(stat, options);
	}
	function checkMode(stat, options) {
		var mod = stat.mode;
		var uid = stat.uid;
		var gid = stat.gid;
		var myUid = options.uid !== void 0 ? options.uid : process.getuid && process.getuid();
		var myGid = options.gid !== void 0 ? options.gid : process.getgid && process.getgid();
		var u = parseInt("100", 8);
		var g = parseInt("010", 8);
		var o = parseInt("001", 8);
		var ug = u | g;
		return mod & o || mod & g && gid === myGid || mod & u && uid === myUid || mod & ug && myUid === 0;
	}
}));
var require_isexe = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	__require("fs");
	var core;
	if (process.platform === "win32" || global.TESTING_WINDOWS) core = require_windows();
	else core = require_mode();
	module.exports = isexe;
	isexe.sync = sync;
	function isexe(path, options, cb) {
		if (typeof options === "function") {
			cb = options;
			options = {};
		}
		if (!cb) {
			if (typeof Promise !== "function") throw new TypeError("callback not provided");
			return new Promise(function(resolve, reject) {
				isexe(path, options || {}, function(er, is) {
					if (er) reject(er);
					else resolve(is);
				});
			});
		}
		core(path, options || {}, function(er, is) {
			if (er) {
				if (er.code === "EACCES" || options && options.ignoreErrors) {
					er = null;
					is = false;
				}
			}
			cb(er, is);
		});
	}
	function sync(path, options) {
		try {
			return core.sync(path, options || {});
		} catch (er) {
			if (options && options.ignoreErrors || er.code === "EACCES") return false;
			else throw er;
		}
	}
}));
var require_which = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const isWindows = process.platform === "win32" || process.env.OSTYPE === "cygwin" || process.env.OSTYPE === "msys";
	const path = __require("path");
	const COLON = isWindows ? ";" : ":";
	const isexe = require_isexe();
	const getNotFoundError = (cmd) => Object.assign(/* @__PURE__ */ new Error(`not found: ${cmd}`), { code: "ENOENT" });
	const getPathInfo = (cmd, opt) => {
		const colon = opt.colon || COLON;
		const pathEnv = cmd.match(/\//) || isWindows && cmd.match(/\\/) ? [""] : [...isWindows ? [process.cwd()] : [], ...(opt.path || process.env.PATH || 
		/* istanbul ignore next: very unusual */ "").split(colon)];
		const pathExtExe = isWindows ? opt.pathExt || process.env.PATHEXT || ".EXE;.CMD;.BAT;.COM" : "";
		const pathExt = isWindows ? pathExtExe.split(colon) : [""];
		if (isWindows) {
			if (cmd.indexOf(".") !== -1 && pathExt[0] !== "") pathExt.unshift("");
		}
		return {
			pathEnv,
			pathExt,
			pathExtExe
		};
	};
	const which = (cmd, opt, cb) => {
		if (typeof opt === "function") {
			cb = opt;
			opt = {};
		}
		if (!opt) opt = {};
		const { pathEnv, pathExt, pathExtExe } = getPathInfo(cmd, opt);
		const found = [];
		const step = (i) => new Promise((resolve, reject) => {
			if (i === pathEnv.length) return opt.all && found.length ? resolve(found) : reject(getNotFoundError(cmd));
			const ppRaw = pathEnv[i];
			const pathPart = /^".*"$/.test(ppRaw) ? ppRaw.slice(1, -1) : ppRaw;
			const pCmd = path.join(pathPart, cmd);
			const p = !pathPart && /^\.[\\\/]/.test(cmd) ? cmd.slice(0, 2) + pCmd : pCmd;
			resolve(subStep(p, i, 0));
		});
		const subStep = (p, i, ii) => new Promise((resolve, reject) => {
			if (ii === pathExt.length) return resolve(step(i + 1));
			const ext = pathExt[ii];
			isexe(p + ext, { pathExt: pathExtExe }, (er, is) => {
				if (!er && is) {
					if (opt.all) found.push(p + ext);
					else return resolve(p + ext);
				}
				return resolve(subStep(p, i, ii + 1));
			});
		});
		return cb ? step(0).then((res) => cb(null, res), cb) : step(0);
	};
	const whichSync = (cmd, opt) => {
		opt = opt || {};
		const { pathEnv, pathExt, pathExtExe } = getPathInfo(cmd, opt);
		const found = [];
		for (let i = 0; i < pathEnv.length; i++) {
			const ppRaw = pathEnv[i];
			const pathPart = /^".*"$/.test(ppRaw) ? ppRaw.slice(1, -1) : ppRaw;
			const pCmd = path.join(pathPart, cmd);
			const p = !pathPart && /^\.[\\\/]/.test(cmd) ? cmd.slice(0, 2) + pCmd : pCmd;
			for (let j = 0; j < pathExt.length; j++) {
				const cur = p + pathExt[j];
				try {
					if (isexe.sync(cur, { pathExt: pathExtExe })) {
						if (opt.all) found.push(cur);
						else return cur;
					}
				} catch (ex) {}
			}
		}
		if (opt.all && found.length) return found;
		if (opt.nothrow) return null;
		throw getNotFoundError(cmd);
	};
	module.exports = which;
	which.sync = whichSync;
}));
var require_path_key = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const pathKey = (options = {}) => {
		const environment = options.env || process.env;
		if ((options.platform || process.platform) !== "win32") return "PATH";
		return Object.keys(environment).reverse().find((key) => key.toUpperCase() === "PATH") || "Path";
	};
	module.exports = pathKey;
	module.exports.default = pathKey;
}));
var require_resolveCommand = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const path = __require("path");
	const which = require_which();
	const getPathKey = require_path_key();
	function getPathExt(env) {
		const key = Object.keys(env).find((name) => name.toUpperCase() === "PATHEXT");
		return key ? env[key] : void 0;
	}
	function resolveCommandAttempt(parsed, withoutPathExt) {
		const env = parsed.options.env || process.env;
		const cwd = process.cwd();
		const hasCustomCwd = parsed.options.cwd != null;
		const shouldSwitchCwd = hasCustomCwd && process.chdir !== void 0 && !process.chdir.disabled;
		if (shouldSwitchCwd) try {
			process.chdir(parsed.options.cwd);
		} catch (err) {}
		let resolved;
		try {
			resolved = which.sync(parsed.command, {
				path: env[getPathKey({ env })],
				pathExt: withoutPathExt ? path.delimiter : getPathExt(env)
			});
		} catch (e) {} finally {
			if (shouldSwitchCwd) process.chdir(cwd);
		}
		if (resolved) resolved = path.resolve(hasCustomCwd ? parsed.options.cwd : "", resolved);
		return resolved;
	}
	function resolveCommand(parsed) {
		return resolveCommandAttempt(parsed) || resolveCommandAttempt(parsed, true);
	}
	module.exports = resolveCommand;
}));
var require_escape = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const metaCharsRegExp = /([()\][!^"`<>&|;, *?])/g;
	const lineBreakRegExp = /[\r\n]/;
	function assertNoLineBreaks(arg) {
		if (lineBreakRegExp.test(arg)) throw new TypeError("The command and its arguments cannot contain line breaks when executed through cmd.exe");
	}
	function escapePercent(arg) {
		return arg.replace(/%/g, "%%cd:~,%");
	}
	function quoteArgument(arg, escapedQuote) {
		let quoted = "\"";
		let backslashes = 0;
		for (const char of arg) {
			if (char === "\\") {
				backslashes += 1;
				continue;
			}
			if (char === "\"") quoted += "\\".repeat(backslashes * 2) + escapedQuote;
			else quoted += "\\".repeat(backslashes) + char;
			backslashes = 0;
		}
		return `${quoted}${"\\".repeat(backslashes * 2)}"`;
	}
	function escapeCommand(arg) {
		assertNoLineBreaks(arg);
		return `"${escapePercent(arg)}"`;
	}
	function escapeArgument(arg) {
		arg = `${arg}`;
		assertNoLineBreaks(arg);
		arg = quoteArgument(arg, "\\\"");
		arg = escapePercent(arg.replace(metaCharsRegExp, "^$1"));
		return arg;
	}
	function escapeBatchCommand(arg) {
		assertNoLineBreaks(arg);
		return `"${escapePercent(arg)}"`;
	}
	function escapeBatchArgument(arg) {
		arg = `${arg}`;
		assertNoLineBreaks(arg);
		return escapePercent(quoteArgument(arg, "\"\""));
	}
	module.exports.command = escapeCommand;
	module.exports.argument = escapeArgument;
	module.exports.batchCommand = escapeBatchCommand;
	module.exports.batchArgument = escapeBatchArgument;
}));
var require_shebang_regex = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = /^#!(.*)/;
}));
var require_shebang_command = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const shebangRegex = require_shebang_regex();
	module.exports = (string = "") => {
		const match = string.match(shebangRegex);
		if (!match) return null;
		const [path, argument] = match[0].replace(/#! ?/, "").split(" ");
		const binary = path.split("/").pop();
		if (binary === "env") return argument;
		return argument ? `${binary} ${argument}` : binary;
	};
}));
var require_readShebang = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const fs = __require("fs");
	const shebangCommand = require_shebang_command();
	function readShebang(command) {
		const size = 150;
		const buffer = Buffer.alloc(size);
		let fd;
		try {
			fd = fs.openSync(command, "r");
			fs.readSync(fd, buffer, 0, size, 0);
		} catch (e) {} finally {
			if (fd !== void 0) try {
				fs.closeSync(fd);
			} catch (e) {}
		}
		return shebangCommand(buffer.toString());
	}
	module.exports = readShebang;
}));
var require_parse = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const path = __require("path");
	const resolveCommand = require_resolveCommand();
	const escape = require_escape();
	const readShebang = require_readShebang();
	const isWin = process.platform === "win32";
	const isExecutableRegExp = /\.(?:com|exe)$/i;
	const isBatchFileRegExp = /\.(?:bat|cmd)$/i;
	const trailingDotsAndSpacesRegExp = /[.\s]+$/;
	function detectShebang(parsed) {
		parsed.file = resolveCommand(parsed);
		const shebang = parsed.file && readShebang(parsed.file);
		if (shebang) {
			parsed.args.unshift(parsed.file);
			parsed.command = shebang;
			return resolveCommand(parsed);
		}
		return parsed.file;
	}
	function isBatchFile(parsed, commandFile) {
		if (commandFile) return isBatchFileRegExp.test(commandFile.replace(trailingDotsAndSpacesRegExp, ""));
		const command = parsed.command.replace(trailingDotsAndSpacesRegExp, "");
		const file = command !== parsed.command ? resolveCommand(Object.assign({}, parsed, { command })) : null;
		return isBatchFileRegExp.test(file || command);
	}
	function parseNonShell(parsed) {
		if (!isWin) return parsed;
		parsed.command = parsed.command.replace(/"/g, "");
		const commandFile = detectShebang(parsed);
		const needsShell = !isExecutableRegExp.test(commandFile);
		if (parsed.options.forceShell || needsShell) {
			parsed.command = path.normalize(parsed.command);
			if (isBatchFile(parsed, commandFile)) {
				parsed.command = escape.batchCommand(commandFile ? path.normalize(commandFile) : parsed.command);
				parsed.args = parsed.args.map((arg) => escape.batchArgument(arg));
			} else {
				parsed.command = escape.command(parsed.command);
				parsed.args = parsed.args.map((arg) => escape.argument(arg));
			}
			parsed.args = [
				"/d",
				"/e:on",
				"/v:off",
				"/s",
				"/c",
				`"${[parsed.command].concat(parsed.args).join(" ")}"`
			];
			parsed.command = process.env.comspec || "cmd.exe";
			parsed.options.windowsVerbatimArguments = true;
		}
		return parsed;
	}
	function parse(command, args, options) {
		if (args && !Array.isArray(args)) {
			options = args;
			args = null;
		}
		args = args ? args.slice(0) : [];
		options = Object.assign({}, options);
		const parsed = {
			command,
			args,
			options,
			file: void 0,
			original: {
				command,
				args
			}
		};
		return options.shell ? parsed : parseNonShell(parsed);
	}
	module.exports = parse;
}));
var require_enoent = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const isWin = process.platform === "win32";
	function notFoundError(original, syscall) {
		return Object.assign(/* @__PURE__ */ new Error(`${syscall} ${original.command} ENOENT`), {
			code: "ENOENT",
			errno: "ENOENT",
			syscall: `${syscall} ${original.command}`,
			path: original.command,
			spawnargs: original.args
		});
	}
	function hookChildProcess(cp, parsed) {
		if (!isWin) return;
		const originalEmit = cp.emit;
		cp.emit = function(name, arg1) {
			if (name === "exit") {
				const err = verifyENOENT(arg1, parsed);
				if (err) return originalEmit.call(cp, "error", err);
			}
			return originalEmit.apply(cp, arguments);
		};
	}
	function verifyENOENT(status, parsed) {
		if (isWin && status === 1 && !parsed.file) return notFoundError(parsed.original, "spawn");
		return null;
	}
	function verifyENOENTSync(status, parsed) {
		if (isWin && status === 1 && !parsed.file) return notFoundError(parsed.original, "spawnSync");
		return null;
	}
	module.exports = {
		hookChildProcess,
		verifyENOENT,
		verifyENOENTSync,
		notFoundError
	};
}));
var require_cross_spawn = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const cp = __require("child_process");
	const parse = require_parse();
	const enoent = require_enoent();
	function spawn(command, args, options) {
		const parsed = parse(command, args, options);
		const spawned = cp.spawn(parsed.command, parsed.args, parsed.options);
		enoent.hookChildProcess(spawned, parsed);
		return spawned;
	}
	function spawnSync(command, args, options) {
		const parsed = parse(command, args, options);
		const result = cp.spawnSync(parsed.command, parsed.args, parsed.options);
		result.error = result.error || enoent.verifyENOENTSync(result.status, parsed);
		return result;
	}
	module.exports = spawn;
	module.exports.spawn = spawn;
	module.exports.sync = spawnSync;
	module.exports._parse = parse;
	module.exports._enoent = enoent;
}));
var require_strip_final_newline = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = (input) => {
		const LF = typeof input === "string" ? "\n" : "\n".charCodeAt();
		const CR = typeof input === "string" ? "\r" : "\r".charCodeAt();
		if (input[input.length - 1] === LF) input = input.slice(0, input.length - 1);
		if (input[input.length - 1] === CR) input = input.slice(0, input.length - 1);
		return input;
	};
}));
var require_npm_run_path = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const path = __require("path");
	const pathKey = require_path_key();
	const npmRunPath = (options) => {
		options = {
			cwd: process.cwd(),
			path: process.env[pathKey()],
			execPath: process.execPath,
			...options
		};
		let previous;
		let cwdPath = path.resolve(options.cwd);
		const result = [];
		while (previous !== cwdPath) {
			result.push(path.join(cwdPath, "node_modules/.bin"));
			previous = cwdPath;
			cwdPath = path.resolve(cwdPath, "..");
		}
		const execPathDir = path.resolve(options.cwd, options.execPath, "..");
		result.push(execPathDir);
		return result.concat(options.path).join(path.delimiter);
	};
	module.exports = npmRunPath;
	module.exports.default = npmRunPath;
	module.exports.env = (options) => {
		options = {
			env: process.env,
			...options
		};
		const env = { ...options.env };
		const path = pathKey({ env });
		options.path = env[path];
		env[path] = module.exports(options);
		return env;
	};
}));
var require_mimic_fn = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const mimicFn = (to, from) => {
		for (const prop of Reflect.ownKeys(from)) Object.defineProperty(to, prop, Object.getOwnPropertyDescriptor(from, prop));
		return to;
	};
	module.exports = mimicFn;
	module.exports.default = mimicFn;
}));
var require_onetime = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const mimicFn = require_mimic_fn();
	const calledFunctions = /* @__PURE__ */ new WeakMap();
	const onetime = (function_, options = {}) => {
		if (typeof function_ !== "function") throw new TypeError("Expected a function");
		let returnValue;
		let callCount = 0;
		const functionName = function_.displayName || function_.name || "<anonymous>";
		const onetime = function(...arguments_) {
			calledFunctions.set(onetime, ++callCount);
			if (callCount === 1) {
				returnValue = function_.apply(this, arguments_);
				function_ = null;
			} else if (options.throw === true) throw new Error(`Function \`${functionName}\` can only be called once`);
			return returnValue;
		};
		mimicFn(onetime, function_);
		calledFunctions.set(onetime, callCount);
		return onetime;
	};
	module.exports = onetime;
	module.exports.default = onetime;
	module.exports.callCount = (function_) => {
		if (!calledFunctions.has(function_)) throw new Error(`The given function \`${function_.name}\` is not wrapped by the \`onetime\` package`);
		return calledFunctions.get(function_);
	};
}));
var require_core = /* @__PURE__ */ __commonJSMin(((exports) => {
	Object.defineProperty(exports, "__esModule", { value: true });
	exports.SIGNALS = void 0;
	exports.SIGNALS = [
		{
			name: "SIGHUP",
			number: 1,
			action: "terminate",
			description: "Terminal closed",
			standard: "posix"
		},
		{
			name: "SIGINT",
			number: 2,
			action: "terminate",
			description: "User interruption with CTRL-C",
			standard: "ansi"
		},
		{
			name: "SIGQUIT",
			number: 3,
			action: "core",
			description: "User interruption with CTRL-\\",
			standard: "posix"
		},
		{
			name: "SIGILL",
			number: 4,
			action: "core",
			description: "Invalid machine instruction",
			standard: "ansi"
		},
		{
			name: "SIGTRAP",
			number: 5,
			action: "core",
			description: "Debugger breakpoint",
			standard: "posix"
		},
		{
			name: "SIGABRT",
			number: 6,
			action: "core",
			description: "Aborted",
			standard: "ansi"
		},
		{
			name: "SIGIOT",
			number: 6,
			action: "core",
			description: "Aborted",
			standard: "bsd"
		},
		{
			name: "SIGBUS",
			number: 7,
			action: "core",
			description: "Bus error due to misaligned, non-existing address or paging error",
			standard: "bsd"
		},
		{
			name: "SIGEMT",
			number: 7,
			action: "terminate",
			description: "Command should be emulated but is not implemented",
			standard: "other"
		},
		{
			name: "SIGFPE",
			number: 8,
			action: "core",
			description: "Floating point arithmetic error",
			standard: "ansi"
		},
		{
			name: "SIGKILL",
			number: 9,
			action: "terminate",
			description: "Forced termination",
			standard: "posix",
			forced: true
		},
		{
			name: "SIGUSR1",
			number: 10,
			action: "terminate",
			description: "Application-specific signal",
			standard: "posix"
		},
		{
			name: "SIGSEGV",
			number: 11,
			action: "core",
			description: "Segmentation fault",
			standard: "ansi"
		},
		{
			name: "SIGUSR2",
			number: 12,
			action: "terminate",
			description: "Application-specific signal",
			standard: "posix"
		},
		{
			name: "SIGPIPE",
			number: 13,
			action: "terminate",
			description: "Broken pipe or socket",
			standard: "posix"
		},
		{
			name: "SIGALRM",
			number: 14,
			action: "terminate",
			description: "Timeout or timer",
			standard: "posix"
		},
		{
			name: "SIGTERM",
			number: 15,
			action: "terminate",
			description: "Termination",
			standard: "ansi"
		},
		{
			name: "SIGSTKFLT",
			number: 16,
			action: "terminate",
			description: "Stack is empty or overflowed",
			standard: "other"
		},
		{
			name: "SIGCHLD",
			number: 17,
			action: "ignore",
			description: "Child process terminated, paused or unpaused",
			standard: "posix"
		},
		{
			name: "SIGCLD",
			number: 17,
			action: "ignore",
			description: "Child process terminated, paused or unpaused",
			standard: "other"
		},
		{
			name: "SIGCONT",
			number: 18,
			action: "unpause",
			description: "Unpaused",
			standard: "posix",
			forced: true
		},
		{
			name: "SIGSTOP",
			number: 19,
			action: "pause",
			description: "Paused",
			standard: "posix",
			forced: true
		},
		{
			name: "SIGTSTP",
			number: 20,
			action: "pause",
			description: "Paused using CTRL-Z or \"suspend\"",
			standard: "posix"
		},
		{
			name: "SIGTTIN",
			number: 21,
			action: "pause",
			description: "Background process cannot read terminal input",
			standard: "posix"
		},
		{
			name: "SIGBREAK",
			number: 21,
			action: "terminate",
			description: "User interruption with CTRL-BREAK",
			standard: "other"
		},
		{
			name: "SIGTTOU",
			number: 22,
			action: "pause",
			description: "Background process cannot write to terminal output",
			standard: "posix"
		},
		{
			name: "SIGURG",
			number: 23,
			action: "ignore",
			description: "Socket received out-of-band data",
			standard: "bsd"
		},
		{
			name: "SIGXCPU",
			number: 24,
			action: "core",
			description: "Process timed out",
			standard: "bsd"
		},
		{
			name: "SIGXFSZ",
			number: 25,
			action: "core",
			description: "File too big",
			standard: "bsd"
		},
		{
			name: "SIGVTALRM",
			number: 26,
			action: "terminate",
			description: "Timeout or timer",
			standard: "bsd"
		},
		{
			name: "SIGPROF",
			number: 27,
			action: "terminate",
			description: "Timeout or timer",
			standard: "bsd"
		},
		{
			name: "SIGWINCH",
			number: 28,
			action: "ignore",
			description: "Terminal window size changed",
			standard: "bsd"
		},
		{
			name: "SIGIO",
			number: 29,
			action: "terminate",
			description: "I/O is available",
			standard: "other"
		},
		{
			name: "SIGPOLL",
			number: 29,
			action: "terminate",
			description: "Watched event",
			standard: "other"
		},
		{
			name: "SIGINFO",
			number: 29,
			action: "ignore",
			description: "Request for process information",
			standard: "other"
		},
		{
			name: "SIGPWR",
			number: 30,
			action: "terminate",
			description: "Device running out of power",
			standard: "systemv"
		},
		{
			name: "SIGSYS",
			number: 31,
			action: "core",
			description: "Invalid system call",
			standard: "other"
		},
		{
			name: "SIGUNUSED",
			number: 31,
			action: "terminate",
			description: "Invalid system call",
			standard: "other"
		}
	];
}));
var require_realtime = /* @__PURE__ */ __commonJSMin(((exports) => {
	Object.defineProperty(exports, "__esModule", { value: true });
	exports.SIGRTMAX = exports.getRealtimeSignals = void 0;
	const getRealtimeSignals = function() {
		const length = SIGRTMAX - SIGRTMIN + 1;
		return Array.from({ length }, getRealtimeSignal);
	};
	exports.getRealtimeSignals = getRealtimeSignals;
	const getRealtimeSignal = function(value, index) {
		return {
			name: `SIGRT${index + 1}`,
			number: SIGRTMIN + index,
			action: "terminate",
			description: "Application-specific signal (realtime)",
			standard: "posix"
		};
	};
	const SIGRTMIN = 34;
	const SIGRTMAX = 64;
	exports.SIGRTMAX = SIGRTMAX;
}));
var require_signals$1 = /* @__PURE__ */ __commonJSMin(((exports) => {
	Object.defineProperty(exports, "__esModule", { value: true });
	exports.getSignals = void 0;
	var _os = __require("os");
	var _core = require_core();
	var _realtime = require_realtime();
	const getSignals = function() {
		const realtimeSignals = (0, _realtime.getRealtimeSignals)();
		return [..._core.SIGNALS, ...realtimeSignals].map(normalizeSignal);
	};
	exports.getSignals = getSignals;
	const normalizeSignal = function({ name, number: defaultNumber, description, action, forced = false, standard }) {
		const { signals: { [name]: constantSignal } } = _os.constants;
		const supported = constantSignal !== void 0;
		return {
			name,
			number: supported ? constantSignal : defaultNumber,
			description,
			supported,
			action,
			forced,
			standard
		};
	};
}));
var require_main = /* @__PURE__ */ __commonJSMin(((exports) => {
	Object.defineProperty(exports, "__esModule", { value: true });
	exports.signalsByNumber = exports.signalsByName = void 0;
	var _os = __require("os");
	var _signals = require_signals$1();
	var _realtime = require_realtime();
	const getSignalsByName = function() {
		return (0, _signals.getSignals)().reduce(getSignalByName, {});
	};
	const getSignalByName = function(signalByNameMemo, { name, number, description, supported, action, forced, standard }) {
		return {
			...signalByNameMemo,
			[name]: {
				name,
				number,
				description,
				supported,
				action,
				forced,
				standard
			}
		};
	};
	exports.signalsByName = getSignalsByName();
	const getSignalsByNumber = function() {
		const signals = (0, _signals.getSignals)();
		const length = _realtime.SIGRTMAX + 1;
		const signalsA = Array.from({ length }, (value, number) => getSignalByNumber(number, signals));
		return Object.assign({}, ...signalsA);
	};
	const getSignalByNumber = function(number, signals) {
		const signal = findSignalByNumber(number, signals);
		if (signal === void 0) return {};
		const { name, description, supported, action, forced, standard } = signal;
		return { [number]: {
			name,
			number,
			description,
			supported,
			action,
			forced,
			standard
		} };
	};
	const findSignalByNumber = function(number, signals) {
		const signal = signals.find(({ name }) => _os.constants.signals[name] === number);
		if (signal !== void 0) return signal;
		return signals.find((signalA) => signalA.number === number);
	};
	exports.signalsByNumber = getSignalsByNumber();
}));
var require_error = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const { signalsByName } = require_main();
	const getErrorPrefix = ({ timedOut, timeout, errorCode, signal, signalDescription, exitCode, isCanceled }) => {
		if (timedOut) return `timed out after ${timeout} milliseconds`;
		if (isCanceled) return "was canceled";
		if (errorCode !== void 0) return `failed with ${errorCode}`;
		if (signal !== void 0) return `was killed with ${signal} (${signalDescription})`;
		if (exitCode !== void 0) return `failed with exit code ${exitCode}`;
		return "failed";
	};
	const makeError = ({ stdout, stderr, all, error, signal, exitCode, command, escapedCommand, timedOut, isCanceled, killed, parsed: { options: { timeout } } }) => {
		exitCode = exitCode === null ? void 0 : exitCode;
		signal = signal === null ? void 0 : signal;
		const signalDescription = signal === void 0 ? void 0 : signalsByName[signal].description;
		const errorCode = error && error.code;
		const execaMessage = `Command ${getErrorPrefix({
			timedOut,
			timeout,
			errorCode,
			signal,
			signalDescription,
			exitCode,
			isCanceled
		})}: ${command}`;
		const isError = Object.prototype.toString.call(error) === "[object Error]";
		const shortMessage = isError ? `${execaMessage}\n${error.message}` : execaMessage;
		const message = [
			shortMessage,
			stderr,
			stdout
		].filter(Boolean).join("\n");
		if (isError) {
			error.originalMessage = error.message;
			error.message = message;
		} else error = new Error(message);
		error.shortMessage = shortMessage;
		error.command = command;
		error.escapedCommand = escapedCommand;
		error.exitCode = exitCode;
		error.signal = signal;
		error.signalDescription = signalDescription;
		error.stdout = stdout;
		error.stderr = stderr;
		if (all !== void 0) error.all = all;
		if ("bufferedData" in error) delete error.bufferedData;
		error.failed = true;
		error.timedOut = Boolean(timedOut);
		error.isCanceled = isCanceled;
		error.killed = killed && !timedOut;
		return error;
	};
	module.exports = makeError;
}));
var require_stdio = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const aliases = [
		"stdin",
		"stdout",
		"stderr"
	];
	const hasAlias = (options) => aliases.some((alias) => options[alias] !== void 0);
	const normalizeStdio = (options) => {
		if (!options) return;
		const { stdio } = options;
		if (stdio === void 0) return aliases.map((alias) => options[alias]);
		if (hasAlias(options)) throw new Error(`It's not possible to provide \`stdio\` in combination with one of ${aliases.map((alias) => `\`${alias}\``).join(", ")}`);
		if (typeof stdio === "string") return stdio;
		if (!Array.isArray(stdio)) throw new TypeError(`Expected \`stdio\` to be of type \`string\` or \`Array\`, got \`${typeof stdio}\``);
		const length = Math.max(stdio.length, aliases.length);
		return Array.from({ length }, (value, index) => stdio[index]);
	};
	module.exports = normalizeStdio;
	module.exports.node = (options) => {
		const stdio = normalizeStdio(options);
		if (stdio === "ipc") return "ipc";
		if (stdio === void 0 || typeof stdio === "string") return [
			stdio,
			stdio,
			stdio,
			"ipc"
		];
		if (stdio.includes("ipc")) return stdio;
		return [...stdio, "ipc"];
	};
}));
var require_signals = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = [
		"SIGABRT",
		"SIGALRM",
		"SIGHUP",
		"SIGINT",
		"SIGTERM"
	];
	if (process.platform !== "win32") module.exports.push("SIGVTALRM", "SIGXCPU", "SIGXFSZ", "SIGUSR2", "SIGTRAP", "SIGSYS", "SIGQUIT", "SIGIOT");
	if (process.platform === "linux") module.exports.push("SIGIO", "SIGPOLL", "SIGPWR", "SIGSTKFLT", "SIGUNUSED");
}));
var require_signal_exit = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var process = global.process;
	const processOk = function(process) {
		return process && typeof process === "object" && typeof process.removeListener === "function" && typeof process.emit === "function" && typeof process.reallyExit === "function" && typeof process.listeners === "function" && typeof process.kill === "function" && typeof process.pid === "number" && typeof process.on === "function";
	};
	/* istanbul ignore if */
	if (!processOk(process)) module.exports = function() {
		return function() {};
	};
	else {
		var assert = __require("assert");
		var signals = require_signals();
		var isWin = /^win/i.test(process.platform);
		var EE = __require("events");
		/* istanbul ignore if */
		if (typeof EE !== "function") EE = EE.EventEmitter;
		var emitter;
		if (process.__signal_exit_emitter__) emitter = process.__signal_exit_emitter__;
		else {
			emitter = process.__signal_exit_emitter__ = new EE();
			emitter.count = 0;
			emitter.emitted = {};
		}
		if (!emitter.infinite) {
			emitter.setMaxListeners(1e400);
			emitter.infinite = true;
		}
		module.exports = function(cb, opts) {
			/* istanbul ignore if */
			if (!processOk(global.process)) return function() {};
			assert.equal(typeof cb, "function", "a callback must be provided for exit handler");
			if (loaded === false) load();
			var ev = "exit";
			if (opts && opts.alwaysLast) ev = "afterexit";
			var remove = function() {
				emitter.removeListener(ev, cb);
				if (emitter.listeners("exit").length === 0 && emitter.listeners("afterexit").length === 0) unload();
			};
			emitter.on(ev, cb);
			return remove;
		};
		var unload = function unload() {
			if (!loaded || !processOk(global.process)) return;
			loaded = false;
			signals.forEach(function(sig) {
				try {
					process.removeListener(sig, sigListeners[sig]);
				} catch (er) {}
			});
			process.emit = originalProcessEmit;
			process.reallyExit = originalProcessReallyExit;
			emitter.count -= 1;
		};
		module.exports.unload = unload;
		var emit = function emit(event, code, signal) {
			/* istanbul ignore if */
			if (emitter.emitted[event]) return;
			emitter.emitted[event] = true;
			emitter.emit(event, code, signal);
		};
		var sigListeners = {};
		signals.forEach(function(sig) {
			sigListeners[sig] = function listener() {
				/* istanbul ignore if */
				if (!processOk(global.process)) return;
				if (process.listeners(sig).length === emitter.count) {
					unload();
					emit("exit", null, sig);
					/* istanbul ignore next */
					emit("afterexit", null, sig);
					/* istanbul ignore next */
					if (isWin && sig === "SIGHUP") sig = "SIGINT";
					/* istanbul ignore next */
					process.kill(process.pid, sig);
				}
			};
		});
		module.exports.signals = function() {
			return signals;
		};
		var loaded = false;
		var load = function load() {
			if (loaded || !processOk(global.process)) return;
			loaded = true;
			emitter.count += 1;
			signals = signals.filter(function(sig) {
				try {
					process.on(sig, sigListeners[sig]);
					return true;
				} catch (er) {
					return false;
				}
			});
			process.emit = processEmit;
			process.reallyExit = processReallyExit;
		};
		module.exports.load = load;
		var originalProcessReallyExit = process.reallyExit;
		var processReallyExit = function processReallyExit(code) {
			/* istanbul ignore if */
			if (!processOk(global.process)) return;
			process.exitCode = code || /* istanbul ignore next */ 0;
			emit("exit", process.exitCode, null);
			/* istanbul ignore next */
			emit("afterexit", process.exitCode, null);
			/* istanbul ignore next */
			originalProcessReallyExit.call(process, process.exitCode);
		};
		var originalProcessEmit = process.emit;
		var processEmit = function processEmit(ev, arg) {
			if (ev === "exit" && processOk(global.process)) {
				/* istanbul ignore else */
				if (arg !== void 0) process.exitCode = arg;
				var ret = originalProcessEmit.apply(this, arguments);
				/* istanbul ignore next */
				emit("exit", process.exitCode, null);
				/* istanbul ignore next */
				emit("afterexit", process.exitCode, null);
				/* istanbul ignore next */
				return ret;
			} else return originalProcessEmit.apply(this, arguments);
		};
	}
}));
var require_kill = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const os = __require("os");
	const onExit = require_signal_exit();
	const DEFAULT_FORCE_KILL_TIMEOUT = 5e3;
	const spawnedKill = (kill, signal = "SIGTERM", options = {}) => {
		const killResult = kill(signal);
		setKillTimeout(kill, signal, options, killResult);
		return killResult;
	};
	const setKillTimeout = (kill, signal, options, killResult) => {
		if (!shouldForceKill(signal, options, killResult)) return;
		const timeout = getForceKillAfterTimeout(options);
		const t = setTimeout(() => {
			kill("SIGKILL");
		}, timeout);
		// istanbul ignore else
		if (t.unref) t.unref();
	};
	const shouldForceKill = (signal, { forceKillAfterTimeout }, killResult) => {
		return isSigterm(signal) && forceKillAfterTimeout !== false && killResult;
	};
	const isSigterm = (signal) => {
		return signal === os.constants.signals.SIGTERM || typeof signal === "string" && signal.toUpperCase() === "SIGTERM";
	};
	const getForceKillAfterTimeout = ({ forceKillAfterTimeout = true }) => {
		if (forceKillAfterTimeout === true) return DEFAULT_FORCE_KILL_TIMEOUT;
		if (!Number.isFinite(forceKillAfterTimeout) || forceKillAfterTimeout < 0) throw new TypeError(`Expected the \`forceKillAfterTimeout\` option to be a non-negative integer, got \`${forceKillAfterTimeout}\` (${typeof forceKillAfterTimeout})`);
		return forceKillAfterTimeout;
	};
	const spawnedCancel = (spawned, context) => {
		if (spawned.kill()) context.isCanceled = true;
	};
	const timeoutKill = (spawned, signal, reject) => {
		spawned.kill(signal);
		reject(Object.assign(/* @__PURE__ */ new Error("Timed out"), {
			timedOut: true,
			signal
		}));
	};
	const setupTimeout = (spawned, { timeout, killSignal = "SIGTERM" }, spawnedPromise) => {
		if (timeout === 0 || timeout === void 0) return spawnedPromise;
		let timeoutId;
		const timeoutPromise = new Promise((resolve, reject) => {
			timeoutId = setTimeout(() => {
				timeoutKill(spawned, killSignal, reject);
			}, timeout);
		});
		const safeSpawnedPromise = spawnedPromise.finally(() => {
			clearTimeout(timeoutId);
		});
		return Promise.race([timeoutPromise, safeSpawnedPromise]);
	};
	const validateTimeout = ({ timeout }) => {
		if (timeout !== void 0 && (!Number.isFinite(timeout) || timeout < 0)) throw new TypeError(`Expected the \`timeout\` option to be a non-negative integer, got \`${timeout}\` (${typeof timeout})`);
	};
	const setExitHandler = async (spawned, { cleanup, detached }, timedPromise) => {
		if (!cleanup || detached) return timedPromise;
		const removeExitHandler = onExit(() => {
			spawned.kill();
		});
		return timedPromise.finally(() => {
			removeExitHandler();
		});
	};
	module.exports = {
		spawnedKill,
		spawnedCancel,
		setupTimeout,
		validateTimeout,
		setExitHandler
	};
}));
var require_is_stream = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const isStream = (stream) => stream !== null && typeof stream === "object" && typeof stream.pipe === "function";
	isStream.writable = (stream) => isStream(stream) && stream.writable !== false && typeof stream._write === "function" && typeof stream._writableState === "object";
	isStream.readable = (stream) => isStream(stream) && stream.readable !== false && typeof stream._read === "function" && typeof stream._readableState === "object";
	isStream.duplex = (stream) => isStream.writable(stream) && isStream.readable(stream);
	isStream.transform = (stream) => isStream.duplex(stream) && typeof stream._transform === "function";
	module.exports = isStream;
}));
var require_buffer_stream = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const { PassThrough: PassThroughStream } = __require("stream");
	module.exports = (options) => {
		options = { ...options };
		const { array } = options;
		let { encoding } = options;
		const isBuffer = encoding === "buffer";
		let objectMode = false;
		if (array) objectMode = !(encoding || isBuffer);
		else encoding = encoding || "utf8";
		if (isBuffer) encoding = null;
		const stream = new PassThroughStream({ objectMode });
		if (encoding) stream.setEncoding(encoding);
		let length = 0;
		const chunks = [];
		stream.on("data", (chunk) => {
			chunks.push(chunk);
			if (objectMode) length = chunks.length;
			else length += chunk.length;
		});
		stream.getBufferedValue = () => {
			if (array) return chunks;
			return isBuffer ? Buffer.concat(chunks, length) : chunks.join("");
		};
		stream.getBufferedLength = () => length;
		return stream;
	};
}));
var require_get_stream = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const { constants: BufferConstants } = __require("buffer");
	const stream = __require("stream");
	const { promisify } = __require("util");
	const bufferStream = require_buffer_stream();
	const streamPipelinePromisified = promisify(stream.pipeline);
	var MaxBufferError = class extends Error {
		constructor() {
			super("maxBuffer exceeded");
			this.name = "MaxBufferError";
		}
	};
	async function getStream(inputStream, options) {
		if (!inputStream) throw new Error("Expected a stream");
		options = {
			maxBuffer: 1e400,
			...options
		};
		const { maxBuffer } = options;
		const stream = bufferStream(options);
		await new Promise((resolve, reject) => {
			const rejectPromise = (error) => {
				if (error && stream.getBufferedLength() <= BufferConstants.MAX_LENGTH) error.bufferedData = stream.getBufferedValue();
				reject(error);
			};
			(async () => {
				try {
					await streamPipelinePromisified(inputStream, stream);
					resolve();
				} catch (error) {
					rejectPromise(error);
				}
			})();
			stream.on("data", () => {
				if (stream.getBufferedLength() > maxBuffer) rejectPromise(new MaxBufferError());
			});
		});
		return stream.getBufferedValue();
	}
	module.exports = getStream;
	module.exports.buffer = (stream, options) => getStream(stream, {
		...options,
		encoding: "buffer"
	});
	module.exports.array = (stream, options) => getStream(stream, {
		...options,
		array: true
	});
	module.exports.MaxBufferError = MaxBufferError;
}));
var require_merge_stream = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const { PassThrough } = __require("stream");
	module.exports = function() {
		var sources = [];
		var output = new PassThrough({ objectMode: true });
		output.setMaxListeners(0);
		output.add = add;
		output.isEmpty = isEmpty;
		output.on("unpipe", remove);
		Array.prototype.slice.call(arguments).forEach(add);
		return output;
		function add(source) {
			if (Array.isArray(source)) {
				source.forEach(add);
				return this;
			}
			sources.push(source);
			source.once("end", remove.bind(null, source));
			source.once("error", output.emit.bind(output, "error"));
			source.pipe(output, { end: false });
			return this;
		}
		function isEmpty() {
			return sources.length == 0;
		}
		function remove(source) {
			sources = sources.filter(function(it) {
				return it !== source;
			});
			if (!sources.length && output.readable) output.end();
		}
	};
}));
var require_stream = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const isStream = require_is_stream();
	const getStream = require_get_stream();
	const mergeStream = require_merge_stream();
	const handleInput = (spawned, input) => {
		if (input === void 0 || spawned.stdin === void 0) return;
		if (isStream(input)) input.pipe(spawned.stdin);
		else spawned.stdin.end(input);
	};
	const makeAllStream = (spawned, { all }) => {
		if (!all || !spawned.stdout && !spawned.stderr) return;
		const mixed = mergeStream();
		if (spawned.stdout) mixed.add(spawned.stdout);
		if (spawned.stderr) mixed.add(spawned.stderr);
		return mixed;
	};
	const getBufferedData = async (stream, streamPromise) => {
		if (!stream) return;
		stream.destroy();
		try {
			return await streamPromise;
		} catch (error) {
			return error.bufferedData;
		}
	};
	const getStreamPromise = (stream, { encoding, buffer, maxBuffer }) => {
		if (!stream || !buffer) return;
		if (encoding) return getStream(stream, {
			encoding,
			maxBuffer
		});
		return getStream.buffer(stream, { maxBuffer });
	};
	const getSpawnedResult = async ({ stdout, stderr, all }, { encoding, buffer, maxBuffer }, processDone) => {
		const stdoutPromise = getStreamPromise(stdout, {
			encoding,
			buffer,
			maxBuffer
		});
		const stderrPromise = getStreamPromise(stderr, {
			encoding,
			buffer,
			maxBuffer
		});
		const allPromise = getStreamPromise(all, {
			encoding,
			buffer,
			maxBuffer: maxBuffer * 2
		});
		try {
			return await Promise.all([
				processDone,
				stdoutPromise,
				stderrPromise,
				allPromise
			]);
		} catch (error) {
			return Promise.all([
				{
					error,
					signal: error.signal,
					timedOut: error.timedOut
				},
				getBufferedData(stdout, stdoutPromise),
				getBufferedData(stderr, stderrPromise),
				getBufferedData(all, allPromise)
			]);
		}
	};
	const validateInputSync = ({ input }) => {
		if (isStream(input)) throw new TypeError("The `input` option cannot be a stream in sync mode");
	};
	module.exports = {
		handleInput,
		makeAllStream,
		getSpawnedResult,
		validateInputSync
	};
}));
var require_promise = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const nativePromisePrototype = (async () => {})().constructor.prototype;
	const descriptors = [
		"then",
		"catch",
		"finally"
	].map((property) => [property, Reflect.getOwnPropertyDescriptor(nativePromisePrototype, property)]);
	const mergePromise = (spawned, promise) => {
		for (const [property, descriptor] of descriptors) {
			const value = typeof promise === "function" ? (...args) => Reflect.apply(descriptor.value, promise(), args) : descriptor.value.bind(promise);
			Reflect.defineProperty(spawned, property, {
				...descriptor,
				value
			});
		}
		return spawned;
	};
	const getSpawnedPromise = (spawned) => {
		return new Promise((resolve, reject) => {
			spawned.on("exit", (exitCode, signal) => {
				resolve({
					exitCode,
					signal
				});
			});
			spawned.on("error", (error) => {
				reject(error);
			});
			if (spawned.stdin) spawned.stdin.on("error", (error) => {
				reject(error);
			});
		});
	};
	module.exports = {
		mergePromise,
		getSpawnedPromise
	};
}));
var require_command = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const normalizeArgs = (file, args = []) => {
		if (!Array.isArray(args)) return [file];
		return [file, ...args];
	};
	const NO_ESCAPE_REGEXP = /^[\w.-]+$/;
	const DOUBLE_QUOTES_REGEXP = /"/g;
	const escapeArg = (arg) => {
		if (typeof arg !== "string" || NO_ESCAPE_REGEXP.test(arg)) return arg;
		return `"${arg.replace(DOUBLE_QUOTES_REGEXP, "\\\"")}"`;
	};
	const joinCommand = (file, args) => {
		return normalizeArgs(file, args).join(" ");
	};
	const getEscapedCommand = (file, args) => {
		return normalizeArgs(file, args).map((arg) => escapeArg(arg)).join(" ");
	};
	const SPACES_REGEXP = / +/g;
	const parseCommand = (command) => {
		const tokens = [];
		for (const token of command.trim().split(SPACES_REGEXP)) {
			const previousToken = tokens[tokens.length - 1];
			if (previousToken && previousToken.endsWith("\\")) tokens[tokens.length - 1] = `${previousToken.slice(0, -1)} ${token}`;
			else tokens.push(token);
		}
		return tokens;
	};
	module.exports = {
		joinCommand,
		getEscapedCommand,
		parseCommand
	};
}));
var require_execa = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	const path = __require("path");
	const childProcess = __require("child_process");
	const crossSpawn = require_cross_spawn();
	const stripFinalNewline = require_strip_final_newline();
	const npmRunPath = require_npm_run_path();
	const onetime = require_onetime();
	const makeError = require_error();
	const normalizeStdio = require_stdio();
	const { spawnedKill, spawnedCancel, setupTimeout, validateTimeout, setExitHandler } = require_kill();
	const { handleInput, getSpawnedResult, makeAllStream, validateInputSync } = require_stream();
	const { mergePromise, getSpawnedPromise } = require_promise();
	const { joinCommand, parseCommand, getEscapedCommand } = require_command();
	const DEFAULT_MAX_BUFFER = 1e8;
	const getEnv = ({ env: envOption, extendEnv, preferLocal, localDir, execPath }) => {
		const env = extendEnv ? {
			...process.env,
			...envOption
		} : envOption;
		if (preferLocal) return npmRunPath.env({
			env,
			cwd: localDir,
			execPath
		});
		return env;
	};
	const handleArguments = (file, args, options = {}) => {
		const parsed = crossSpawn._parse(file, args, options);
		file = parsed.command;
		args = parsed.args;
		options = parsed.options;
		options = {
			maxBuffer: DEFAULT_MAX_BUFFER,
			buffer: true,
			stripFinalNewline: true,
			extendEnv: true,
			preferLocal: false,
			localDir: options.cwd || process.cwd(),
			execPath: process.execPath,
			encoding: "utf8",
			reject: true,
			cleanup: true,
			all: false,
			windowsHide: true,
			...options
		};
		options.env = getEnv(options);
		options.stdio = normalizeStdio(options);
		if (process.platform === "win32" && path.basename(file, ".exe") === "cmd") args.unshift("/q");
		return {
			file,
			args,
			options,
			parsed
		};
	};
	const handleOutput = (options, value, error) => {
		if (typeof value !== "string" && !Buffer.isBuffer(value)) return error === void 0 ? void 0 : "";
		if (options.stripFinalNewline) return stripFinalNewline(value);
		return value;
	};
	const execa = (file, args, options) => {
		const parsed = handleArguments(file, args, options);
		const command = joinCommand(file, args);
		const escapedCommand = getEscapedCommand(file, args);
		validateTimeout(parsed.options);
		let spawned;
		try {
			spawned = childProcess.spawn(parsed.file, parsed.args, parsed.options);
		} catch (error) {
			const dummySpawned = new childProcess.ChildProcess();
			const errorPromise = Promise.reject(makeError({
				error,
				stdout: "",
				stderr: "",
				all: "",
				command,
				escapedCommand,
				parsed,
				timedOut: false,
				isCanceled: false,
				killed: false
			}));
			return mergePromise(dummySpawned, errorPromise);
		}
		const spawnedPromise = getSpawnedPromise(spawned);
		const timedPromise = setupTimeout(spawned, parsed.options, spawnedPromise);
		const processDone = setExitHandler(spawned, parsed.options, timedPromise);
		const context = { isCanceled: false };
		spawned.kill = spawnedKill.bind(null, spawned.kill.bind(spawned));
		spawned.cancel = spawnedCancel.bind(null, spawned, context);
		const handlePromise = async () => {
			const [{ error, exitCode, signal, timedOut }, stdoutResult, stderrResult, allResult] = await getSpawnedResult(spawned, parsed.options, processDone);
			const stdout = handleOutput(parsed.options, stdoutResult);
			const stderr = handleOutput(parsed.options, stderrResult);
			const all = handleOutput(parsed.options, allResult);
			if (error || exitCode !== 0 || signal !== null) {
				const returnedError = makeError({
					error,
					exitCode,
					signal,
					stdout,
					stderr,
					all,
					command,
					escapedCommand,
					parsed,
					timedOut,
					isCanceled: context.isCanceled,
					killed: spawned.killed
				});
				if (!parsed.options.reject) return returnedError;
				throw returnedError;
			}
			return {
				command,
				escapedCommand,
				exitCode: 0,
				stdout,
				stderr,
				all,
				failed: false,
				timedOut: false,
				isCanceled: false,
				killed: false
			};
		};
		const handlePromiseOnce = onetime(handlePromise);
		handleInput(spawned, parsed.options.input);
		spawned.all = makeAllStream(spawned, parsed.options);
		return mergePromise(spawned, handlePromiseOnce);
	};
	module.exports = execa;
	module.exports.sync = (file, args, options) => {
		const parsed = handleArguments(file, args, options);
		const command = joinCommand(file, args);
		const escapedCommand = getEscapedCommand(file, args);
		validateInputSync(parsed.options);
		let result;
		try {
			result = childProcess.spawnSync(parsed.file, parsed.args, parsed.options);
		} catch (error) {
			throw makeError({
				error,
				stdout: "",
				stderr: "",
				all: "",
				command,
				escapedCommand,
				parsed,
				timedOut: false,
				isCanceled: false,
				killed: false
			});
		}
		const stdout = handleOutput(parsed.options, result.stdout, result.error);
		const stderr = handleOutput(parsed.options, result.stderr, result.error);
		if (result.error || result.status !== 0 || result.signal !== null) {
			const error = makeError({
				stdout,
				stderr,
				error: result.error,
				signal: result.signal,
				exitCode: result.status,
				command,
				escapedCommand,
				parsed,
				timedOut: result.error && result.error.code === "ETIMEDOUT",
				isCanceled: false,
				killed: result.signal !== null
			});
			if (!parsed.options.reject) return error;
			throw error;
		}
		return {
			command,
			escapedCommand,
			exitCode: 0,
			stdout,
			stderr,
			failed: false,
			timedOut: false,
			isCanceled: false,
			killed: false
		};
	};
	module.exports.command = (command, options) => {
		const [file, ...args] = parseCommand(command);
		return execa(file, args, options);
	};
	module.exports.commandSync = (command, options) => {
		const [file, ...args] = parseCommand(command);
		return execa.sync(file, args, options);
	};
	module.exports.node = (scriptPath, args, options = {}) => {
		if (args && !Array.isArray(args) && typeof args === "object") {
			options = args;
			args = [];
		}
		const stdio = normalizeStdio.node(options);
		const defaultExecArgv = process.execArgv.filter((arg) => !arg.startsWith("--inspect"));
		const { nodePath = process.execPath, nodeOptions = defaultExecArgv } = options;
		return execa(nodePath, [
			...nodeOptions,
			scriptPath,
			...Array.isArray(args) ? args : []
		], {
			...options,
			stdin: void 0,
			stdout: void 0,
			stderr: void 0,
			stdio,
			shell: false
		});
	};
}));
export { require_execa };
