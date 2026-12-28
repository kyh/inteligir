import { __commonJSMin, __require } from "../_runtime.mjs";
import { require_execa } from "./@vercel/blob+[2...].mjs";
var require_errors = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var __defProp = Object.defineProperty;
	var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
	var __getOwnPropNames = Object.getOwnPropertyNames;
	var __hasOwnProp = Object.prototype.hasOwnProperty;
	var __export = (target, all) => {
		for (var name in all) __defProp(target, name, {
			get: all[name],
			enumerable: true
		});
	};
	var __copyProps = (to, from, except, desc) => {
		if (from && typeof from === "object" || typeof from === "function") {
			for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
				get: () => from[key],
				enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
			});
		}
		return to;
	};
	var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
	var errors_exports = {};
	__export(errors_exports, {
		VercelCliError: () => VercelCliError,
		assertValidCwd: () => assertValidCwd,
		getCliNotFoundMessage: () => getCliNotFoundMessage,
		toVercelCliError: () => toVercelCliError
	});
	module.exports = __toCommonJS(errors_exports);
	var import_promises = __require("node:fs/promises");
	var VercelCliError = class extends Error {
		constructor(options) {
			super(options.message);
			this.name = "VercelCliError";
			this.code = options.code;
			this.invocation = options.invocation;
			this.stdout = options.stdout;
			this.stderr = options.stderr;
			this.exitCode = options.exitCode;
			if (options.cause !== void 0) this.cause = options.cause;
		}
	};
	function getCliNotFoundMessage(diagnostics) {
		const details = [];
		const { localBinSearch } = diagnostics;
		if (localBinSearch.stopReason === "project-root-marker") details.push(`Local bin lookup stopped at ${JSON.stringify(localBinSearch.stoppedAt)} (${JSON.stringify(localBinSearch.markerPath)}).`);
		else if (localBinSearch.stopReason === "filesystem-root") details.push(`No project root marker was found from ${JSON.stringify(localBinSearch.searchRoot)}; local bin lookup reached the filesystem root.`);
		for (const skippedNodeModules of localBinSearch.skippedNodeModules) details.push(`Skipped ${JSON.stringify(skippedNodeModules.directory)}: ${skippedNodeModules.reason}.`);
		for (const skippedLocalBin of diagnostics.skippedLocalBins) details.push(`Skipped ${JSON.stringify(skippedLocalBin.candidate)}: ${skippedLocalBin.reason}.`);
		if (details.length === 0) return "Unable to find a usable Vercel CLI installation.";
		return ["Unable to find a usable Vercel CLI installation.", ...details].join("\n");
	}
	async function assertValidCwd(cwd) {
		try {
			if (!(await (0, import_promises.stat)(cwd)).isDirectory()) throw new Error("not a directory");
		} catch {
			throw new VercelCliError({
				code: "VERCEL_CLI_INVALID_CWD",
				message: `Working directory ${JSON.stringify(cwd)} does not exist or is not a directory.`
			});
		}
	}
	function toVercelCliError(invocation, error) {
		if (typeof error === "object" && error !== null) {
			const execaError = error;
			if (execaError.code === "ENOENT") return new VercelCliError({
				code: "VERCEL_CLI_NOT_FOUND",
				message: `Unable to find Vercel CLI command ${JSON.stringify(invocation.command)}.`,
				invocation,
				cause: error
			});
			if (execaError.code === "EACCES" || execaError.code === "EPERM") return new VercelCliError({
				code: "VERCEL_CLI_PERMISSION_DENIED",
				message: `Permission denied while executing Vercel CLI command ${JSON.stringify(invocation.command)}.`,
				invocation,
				cause: error
			});
			if (execaError.timedOut) return new VercelCliError({
				code: "VERCEL_CLI_TIMED_OUT",
				message: `Timed out while executing Vercel CLI command ${JSON.stringify(invocation.command)}.`,
				invocation,
				stdout: execaError.stdout,
				stderr: execaError.stderr,
				cause: error
			});
			if (execaError.isCanceled) return new VercelCliError({
				code: "VERCEL_CLI_CANCELED",
				message: `Canceled while executing Vercel CLI command ${JSON.stringify(invocation.command)}.`,
				invocation,
				stdout: execaError.stdout,
				stderr: execaError.stderr,
				cause: error
			});
			if (execaError.signal) return new VercelCliError({
				code: "VERCEL_CLI_SIGNALED",
				message: `Vercel CLI command ${JSON.stringify(invocation.command)} exited due to signal ${execaError.signal}.`,
				invocation,
				stdout: execaError.stdout,
				stderr: execaError.stderr,
				cause: error
			});
			if (typeof execaError.exitCode === "number") return new VercelCliError({
				code: "VERCEL_CLI_ERRORED",
				message: execaError.shortMessage ?? execaError.message ?? `Vercel CLI command ${JSON.stringify(invocation.command)} exited with code ${execaError.exitCode}.`,
				invocation,
				stdout: execaError.stdout,
				stderr: execaError.stderr,
				exitCode: execaError.exitCode,
				cause: error
			});
		}
		return new VercelCliError({
			code: "VERCEL_CLI_EXEC_FAILED",
			message: `Could not execute Vercel CLI command ${JSON.stringify(invocation.command)}.`,
			invocation,
			cause: error
		});
	}
	0 && (module.exports = {
		VercelCliError,
		assertValidCwd,
		getCliNotFoundMessage,
		toVercelCliError
	});
}));
var require_envpath = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var __create = Object.create;
	var __defProp = Object.defineProperty;
	var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
	var __getOwnPropNames = Object.getOwnPropertyNames;
	var __getProtoOf = Object.getPrototypeOf;
	var __hasOwnProp = Object.prototype.hasOwnProperty;
	var __export = (target, all) => {
		for (var name in all) __defProp(target, name, {
			get: all[name],
			enumerable: true
		});
	};
	var __copyProps = (to, from, except, desc) => {
		if (from && typeof from === "object" || typeof from === "function") {
			for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
				get: () => from[key],
				enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
			});
		}
		return to;
	};
	var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", {
		value: mod,
		enumerable: true
	}) : target, mod));
	var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
	var envpath_exports = {};
	__export(envpath_exports, {
		getEnvPath: () => getEnvPath,
		prependPathEntries: () => prependPathEntries,
		setEnvPath: () => setEnvPath,
		splitPath: () => splitPath
	});
	module.exports = __toCommonJS(envpath_exports);
	var import_node_path = __toESM(__require("node:path"));
	function prependPathEntries(pathValue, directories) {
		const pathParts = pathValue.split(import_node_path.default.delimiter).filter(Boolean);
		const prepended = [];
		for (const directory of directories) if (!pathParts.includes(directory) && !prepended.includes(directory)) prepended.push(directory);
		if (prepended.length === 0) return pathValue;
		return pathValue === "" || pathValue === import_node_path.default.delimiter ? `${prepended.join(import_node_path.default.delimiter)}${pathValue}` : [...prepended, pathValue].join(import_node_path.default.delimiter);
	}
	function splitPath(pathValue) {
		return pathValue.split(import_node_path.default.delimiter).filter(Boolean);
	}
	function getEnvPath(env = process.env) {
		if (process.platform !== "win32") return env.PATH ?? "";
		const pathKeys = Object.keys(env).filter((key) => key.toLowerCase() === "path");
		for (let index = pathKeys.length - 1; index >= 0; index--) {
			const value = env[pathKeys[index]];
			if (value !== void 0) return value;
		}
		return "";
	}
	function setEnvPath(env = process.env, pathValue) {
		if (process.platform !== "win32") return {
			...env,
			PATH: pathValue
		};
		const normalizedEnv = { ...env };
		for (const key of Object.keys(normalizedEnv)) if (key !== "PATH" && key.toLowerCase() === "path") delete normalizedEnv[key];
		normalizedEnv.PATH = pathValue;
		return normalizedEnv;
	}
	0 && (module.exports = {
		getEnvPath,
		prependPathEntries,
		setEnvPath,
		splitPath
	});
}));
var require_errutils = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var __defProp = Object.defineProperty;
	var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
	var __getOwnPropNames = Object.getOwnPropertyNames;
	var __hasOwnProp = Object.prototype.hasOwnProperty;
	var __export = (target, all) => {
		for (var name in all) __defProp(target, name, {
			get: all[name],
			enumerable: true
		});
	};
	var __copyProps = (to, from, except, desc) => {
		if (from && typeof from === "object" || typeof from === "function") {
			for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
				get: () => from[key],
				enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
			});
		}
		return to;
	};
	var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
	var errutils_exports = {};
	__export(errutils_exports, {
		getErrorMessage: () => getErrorMessage,
		isMissingPathError: () => isMissingPathError
	});
	module.exports = __toCommonJS(errutils_exports);
	function getErrorMessage(error) {
		if (error instanceof Error) return error.message;
		return String(error);
	}
	function isMissingPathError(error) {
		return typeof error === "object" && error !== null && "code" in error && (error.code === "ENOENT" || error.code === "ENOTDIR");
	}
	0 && (module.exports = {
		getErrorMessage,
		isMissingPathError
	});
}));
var require_fsutils = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var __create = Object.create;
	var __defProp = Object.defineProperty;
	var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
	var __getOwnPropNames = Object.getOwnPropertyNames;
	var __getProtoOf = Object.getPrototypeOf;
	var __hasOwnProp = Object.prototype.hasOwnProperty;
	var __export = (target, all) => {
		for (var name in all) __defProp(target, name, {
			get: all[name],
			enumerable: true
		});
	};
	var __copyProps = (to, from, except, desc) => {
		if (from && typeof from === "object" || typeof from === "function") {
			for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
				get: () => from[key],
				enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
			});
		}
		return to;
	};
	var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", {
		value: mod,
		enumerable: true
	}) : target, mod));
	var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
	var fsutils_exports = {};
	__export(fsutils_exports, {
		getCanonicalPath: () => getCanonicalPath,
		getCommandBase: () => getCommandBase,
		getDirectoriesBetween: () => getDirectoriesBetween,
		isNodeScript: () => isNodeScript,
		isSubpath: () => isSubpath,
		statIfExists: () => statIfExists
	});
	module.exports = __toCommonJS(fsutils_exports);
	var import_promises = __require("node:fs/promises");
	var import_node_path = __toESM(__require("node:path"));
	var import_errutils = require_errutils();
	async function getCanonicalPath(filePath) {
		try {
			return await (0, import_promises.realpath)(filePath);
		} catch {
			return filePath;
		}
	}
	function getDirectoriesBetween(parent, child) {
		const directories = [];
		let current = import_node_path.default.resolve(child);
		const resolvedParent = import_node_path.default.resolve(parent);
		while (true) {
			directories.push(current);
			if (current === resolvedParent) return directories.reverse();
			const next = import_node_path.default.dirname(current);
			if (next === current) return [];
			current = next;
		}
	}
	async function statIfExists(filePath) {
		try {
			return { stats: await (0, import_promises.stat)(filePath) };
		} catch (error) {
			if ((0, import_errutils.isMissingPathError)(error)) return { missing: true };
			return { reason: `could not inspect: ${(0, import_errutils.getErrorMessage)(error)}` };
		}
	}
	function isNodeScript(filePath) {
		return [
			".js",
			".cjs",
			".mjs"
		].includes(import_node_path.default.extname(filePath));
	}
	function isSubpath(parent, child) {
		const relativePath = import_node_path.default.relative(parent, child);
		return relativePath === "" || relativePath !== "" && !relativePath.startsWith("..") && !import_node_path.default.isAbsolute(relativePath);
	}
	function getCommandBase(command) {
		const extension = import_node_path.default.extname(command).toLowerCase();
		if (process.platform === "win32" && [".cmd", ".exe"].includes(extension)) return import_node_path.default.basename(command, extension);
		return import_node_path.default.basename(command);
	}
	0 && (module.exports = {
		getCanonicalPath,
		getCommandBase,
		getDirectoriesBetween,
		isNodeScript,
		isSubpath,
		statIfExists
	});
}));
var require_safety = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var __create = Object.create;
	var __defProp = Object.defineProperty;
	var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
	var __getOwnPropNames = Object.getOwnPropertyNames;
	var __getProtoOf = Object.getPrototypeOf;
	var __hasOwnProp = Object.prototype.hasOwnProperty;
	var __export = (target, all) => {
		for (var name in all) __defProp(target, name, {
			get: all[name],
			enumerable: true
		});
	};
	var __copyProps = (to, from, except, desc) => {
		if (from && typeof from === "object" || typeof from === "function") {
			for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
				get: () => from[key],
				enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
			});
		}
		return to;
	};
	var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", {
		value: mod,
		enumerable: true
	}) : target, mod));
	var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
	var safety_exports = {};
	__export(safety_exports, {
		getSkippedNodeModulesReason: () => getSkippedNodeModulesReason,
		getUnsafeDirectoryReason: () => getUnsafeDirectoryReason,
		getUnsafePackageBinReason: () => getUnsafePackageBinReason,
		getUnsafePackageDirectoryReason: () => getUnsafePackageDirectoryReason,
		getUnsafePackageFileReason: () => getUnsafePackageFileReason,
		getUnsafeStatsReason: () => getUnsafeStatsReason
	});
	module.exports = __toCommonJS(safety_exports);
	var import_promises = __require("node:fs/promises");
	var import_node_path = __toESM(__require("node:path"));
	var import_errutils = require_errutils();
	var import_fsutils = require_fsutils();
	async function getSkippedNodeModulesReason(nodeModulesDirectory, parentDirectories) {
		const parentDirectory = import_node_path.default.dirname(nodeModulesDirectory);
		parentDirectories ??= [parentDirectory];
		for (const directory of parentDirectories) {
			let unsafeParentReason;
			try {
				unsafeParentReason = await getUnsafeDirectoryReason(directory);
			} catch (error) {
				unsafeParentReason = `could not inspect: ${(0, import_errutils.getErrorMessage)(error)}`;
			}
			if (unsafeParentReason) return `${directory} is ${unsafeParentReason}`;
		}
		const result = await (0, import_fsutils.statIfExists)(nodeModulesDirectory);
		if ("missing" in result) return null;
		if ("reason" in result) return result.reason;
		if (!result.stats.isDirectory()) return "not a directory";
		const unsafeNodeModulesReason = getUnsafeStatsReason(result.stats);
		if (unsafeNodeModulesReason) return unsafeNodeModulesReason;
		return await getSkippedLocalBinDirectoryReason(import_node_path.default.join(nodeModulesDirectory, ".bin"));
	}
	async function getSkippedLocalBinDirectoryReason(localBinDirectory) {
		const result = await (0, import_fsutils.statIfExists)(localBinDirectory);
		if ("missing" in result) return null;
		if ("reason" in result) return `${localBinDirectory} ${result.reason}`;
		if (!result.stats.isDirectory()) return `${localBinDirectory} is not a directory`;
		const unsafeLocalBinReason = getUnsafeStatsReason(result.stats);
		return unsafeLocalBinReason ? `${localBinDirectory} is ${unsafeLocalBinReason}` : null;
	}
	async function getUnsafePackageBinReason(nodeModulesDirectory, packageDirectory, binPath) {
		const unsafePackageDirectoryReason = await getUnsafePackageDirectoryReason(nodeModulesDirectory, packageDirectory);
		if (unsafePackageDirectoryReason) return unsafePackageDirectoryReason;
		return await getUnsafePackageFileReason(packageDirectory, binPath);
	}
	async function getUnsafePackageDirectoryReason(nodeModulesDirectory, packageDirectory) {
		const directoriesToCheck = (0, import_fsutils.getDirectoriesBetween)(nodeModulesDirectory, packageDirectory);
		if (directoriesToCheck.length === 0) return `${packageDirectory} resolves outside local node_modules`;
		for (const directory of directoriesToCheck) {
			const reason = await getUnsafeDirectoryReason(directory);
			if (reason) return `${directory} is ${reason}`;
		}
		return null;
	}
	async function getUnsafePackageFileReason(packageDirectory, filePath) {
		const directoriesToCheck = (0, import_fsutils.getDirectoriesBetween)(packageDirectory, import_node_path.default.dirname(filePath));
		if (directoriesToCheck.length === 0) return `${filePath} resolves outside package`;
		for (const directory of directoriesToCheck) {
			const reason2 = await getUnsafeDirectoryReason(directory);
			if (reason2) return `${directory} is ${reason2}`;
		}
		const reason = await getUnsafeFileReason(filePath);
		return reason ? `${filePath} is ${reason}` : null;
	}
	async function getUnsafeDirectoryReason(directory) {
		const stats = await (0, import_promises.stat)(directory);
		if (!stats.isDirectory()) return "not a directory";
		return getUnsafeStatsReason(stats);
	}
	async function getUnsafeFileReason(filePath) {
		const stats = await (0, import_promises.stat)(filePath);
		if (!stats.isFile()) return "not a file";
		return getUnsafeStatsReason(stats);
	}
	function getUnsafeStatsReason(stats) {
		const getuid = process.geteuid ?? process.getuid;
		if (typeof getuid !== "function") return null;
		const uid = getuid();
		if ((stats.mode & 18) !== 0) {
			if ((stats.mode & 2) !== 0) return "world-writable";
			return "group-writable";
		}
		if (stats.uid !== uid) return `owned by uid ${stats.uid}, current uid is ${uid}`;
		return null;
	}
	0 && (module.exports = {
		getSkippedNodeModulesReason,
		getUnsafeDirectoryReason,
		getUnsafePackageBinReason,
		getUnsafePackageDirectoryReason,
		getUnsafePackageFileReason,
		getUnsafeStatsReason
	});
}));
var require_lookup = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var __create = Object.create;
	var __defProp = Object.defineProperty;
	var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
	var __getOwnPropNames = Object.getOwnPropertyNames;
	var __getProtoOf = Object.getPrototypeOf;
	var __hasOwnProp = Object.prototype.hasOwnProperty;
	var __export = (target, all) => {
		for (var name in all) __defProp(target, name, {
			get: all[name],
			enumerable: true
		});
	};
	var __copyProps = (to, from, except, desc) => {
		if (from && typeof from === "object" || typeof from === "function") {
			for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
				get: () => from[key],
				enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
			});
		}
		return to;
	};
	var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", {
		value: mod,
		enumerable: true
	}) : target, mod));
	var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
	var lookup_exports = {};
	__export(lookup_exports, {
		clearCachedCliInvocation: () => clearCachedCliInvocation,
		clearVercelCliLookupCache: () => clearVercelCliLookupCache,
		findVercelCli: () => findVercelCli,
		getLocalBinSearch: () => getLocalBinSearch,
		resolveCachedCliInvocation: () => resolveCachedCliInvocation,
		stripCheckoutPathEntries: () => stripCheckoutPathEntries,
		toVercelCliInvocation: () => toVercelCliInvocation
	});
	module.exports = __toCommonJS(lookup_exports);
	var import_promises = __require("node:fs/promises");
	var import_node_path = __toESM(__require("node:path"));
	var import_envpath = require_envpath();
	var import_errutils = require_errutils();
	var import_fsutils = require_fsutils();
	var import_safety = require_safety();
	const cliInvocationCache = /* @__PURE__ */ new Map();
	async function findVercelCli(options = {}) {
		const resolution = await resolveCachedCliInvocation(import_node_path.default.resolve(options.cwd ?? process.cwd()), options.path ?? (0, import_envpath.getEnvPath)(process.env), options.localBin !== false);
		return resolution.found ? toVercelCliInvocation(resolution) : null;
	}
	function resolveCachedCliInvocation(cwd, pathValue, localBin = true) {
		const cacheKey = getCliInvocationCacheKey(cwd, pathValue, localBin);
		if (cliInvocationCache.has(cacheKey)) return cliInvocationCache.get(cacheKey);
		const resolution = resolveCliInvocation(cwd, pathValue, localBin).catch((error) => {
			cliInvocationCache.delete(cacheKey);
			throw error;
		});
		cliInvocationCache.set(cacheKey, resolution);
		return resolution;
	}
	function toVercelCliInvocation(resolution) {
		return {
			command: resolution.command,
			commandArgs: resolution.commandArgs,
			source: resolution.source
		};
	}
	function clearVercelCliLookupCache() {
		cliInvocationCache.clear();
	}
	function clearCachedCliInvocation(cwd, pathValue, localBin = true) {
		cliInvocationCache.delete(getCliInvocationCacheKey(cwd, pathValue, localBin));
	}
	async function resolveCliInvocation(cwd, pathValue, localBin) {
		const localBinSearch = await getLocalBinSearch(cwd);
		const trustedLocalBins = localBin ? localBinSearch : {
			directories: [],
			diagnostics: localBinSearch.diagnostics
		};
		const diagnostics = {
			localBinSearch: localBinSearch.diagnostics,
			skippedLocalBins: []
		};
		let resolvedPath = (0, import_envpath.prependPathEntries)(pathValue, trustedLocalBins.directories);
		if (!localBin) {
			const stripped = await stripCheckoutPathEntries(cwd, pathValue, localBinSearch.diagnostics);
			resolvedPath = stripped.pathValue;
			for (const skipped of stripped.skippedEntries) recordSkippedLocalBin(diagnostics, skipped.directory, skipped.reason);
		}
		for (const command of getVercelCommandNames()) {
			const resolvedCommand = await findCommandInPath(command, resolvedPath, cwd, trustedLocalBins, diagnostics);
			if (!resolvedCommand) continue;
			if ((0, import_fsutils.isNodeScript)(resolvedCommand.realPath)) return {
				found: true,
				command: process.execPath,
				commandArgs: [resolvedCommand.realPath],
				source: resolvedCommand.source,
				diagnostics
			};
			return {
				found: true,
				command: resolvedCommand.realPath,
				commandArgs: [],
				source: resolvedCommand.source,
				diagnostics
			};
		}
		return {
			found: false,
			diagnostics
		};
	}
	async function findCommandInPath(command, pathValue, cwd, localBinSearch, diagnostics) {
		for (const directory of (0, import_envpath.splitPath)(pathValue)) {
			const candidate = getPathCommandCandidate(directory, command, cwd);
			try {
				if (await canAccessCommandCandidate(candidate, localBinSearch, diagnostics)) {
					const resolvedCommand = await resolveCommandCandidate(command, candidate, localBinSearch, diagnostics);
					if (resolvedCommand) return resolvedCommand;
				}
			} catch {}
		}
		return null;
	}
	function getPathCommandCandidate(directory, command, cwd) {
		const candidateDirectory = import_node_path.default.isAbsolute(directory) ? directory : import_node_path.default.resolve(cwd, directory);
		return import_node_path.default.join(candidateDirectory, command);
	}
	async function canAccessCommandCandidate(candidate, localBinSearch, diagnostics) {
		try {
			await (0, import_promises.access)(candidate, process.platform === "win32" ? import_promises.constants.F_OK : import_promises.constants.F_OK | import_promises.constants.X_OK);
			return true;
		} catch (error) {
			if (!(0, import_errutils.isMissingPathError)(error)) await recordInaccessibleLocalBinCandidate(candidate, error, localBinSearch, diagnostics);
			return false;
		}
	}
	async function recordInaccessibleLocalBinCandidate(candidate, error, localBinSearch, diagnostics) {
		const localBinCandidate = await classifyPathLocalBinCandidate(candidate, localBinSearch.directories);
		if (!localBinCandidate) return;
		recordSkippedLocalBin(diagnostics, candidate, "reason" in localBinCandidate ? localBinCandidate.reason : `local bin is not accessible: ${(0, import_errutils.getErrorMessage)(error)}`);
	}
	async function resolveCommandCandidate(command, candidate, localBinSearch, diagnostics) {
		if (!(await (0, import_promises.stat)(candidate)).isFile()) return null;
		const realPath = await (0, import_promises.realpath)(candidate);
		const localBinCandidate = await classifyPathLocalBinCandidate(candidate, localBinSearch.directories);
		if (!localBinCandidate) return {
			realPath,
			source: "path"
		};
		if ("reason" in localBinCandidate) {
			recordSkippedLocalBin(diagnostics, candidate, localBinCandidate.reason);
			return null;
		}
		const localPackageBinResult = await getLocalVercelPackageBin(command, localBinCandidate.directory);
		if ("reason" in localPackageBinResult) {
			recordSkippedLocalBin(diagnostics, candidate, localPackageBinResult.reason);
			return null;
		}
		return {
			realPath: localPackageBinResult.binPath,
			source: "local-bin"
		};
	}
	function recordSkippedLocalBin(diagnostics, candidate, reason) {
		diagnostics.skippedLocalBins.push({
			candidate,
			reason
		});
	}
	function getVercelCommandNames() {
		const commandBases = ["vercel"];
		if (process.platform !== "win32") return commandBases;
		const extensions = [
			".cmd",
			".exe",
			""
		];
		return commandBases.flatMap((command) => extensions.map((extension) => `${command}${extension}`));
	}
	async function getLocalBinSearch(cwd) {
		const searchRoot = await (0, import_fsutils.getCanonicalPath)(import_node_path.default.resolve(cwd));
		const ancestorSearch = await getAncestorDirectorySearch(searchRoot);
		const skippedNodeModules = [];
		const directories = [];
		for (const directory of ancestorSearch.directories) {
			const nodeModulesDirectory = import_node_path.default.join(directory, "node_modules");
			const parentDirectories = ancestorSearch.stopReason === "project-root-marker" ? (0, import_fsutils.getDirectoriesBetween)(ancestorSearch.stoppedAt, directory) : (0, import_fsutils.getDirectoriesBetween)(directory, searchRoot);
			const skippedReason = await (0, import_safety.getSkippedNodeModulesReason)(nodeModulesDirectory, parentDirectories);
			if (skippedReason) {
				skippedNodeModules.push({
					directory: nodeModulesDirectory,
					reason: skippedReason
				});
				continue;
			}
			directories.push(import_node_path.default.join(nodeModulesDirectory, ".bin"));
		}
		return {
			directories,
			diagnostics: {
				searchRoot,
				stoppedAt: ancestorSearch.stoppedAt,
				stopReason: ancestorSearch.stopReason,
				markerPath: ancestorSearch.markerPath,
				skippedNodeModules
			}
		};
	}
	async function stripCheckoutPathEntries(cwd, pathValue, diagnostics) {
		const checkoutRoot = diagnostics.stopReason === "project-root-marker" ? diagnostics.stoppedAt : diagnostics.searchRoot;
		const entries = [];
		const skippedEntries = [];
		for (const entry of (0, import_envpath.splitPath)(pathValue)) {
			const directory = import_node_path.default.resolve(cwd, entry);
			const reason = getSkippedPathEntryReason(entry, directory, await (0, import_fsutils.getCanonicalPath)(directory), checkoutRoot);
			if (reason) skippedEntries.push({
				directory,
				reason
			});
			else entries.push(entry);
		}
		return {
			pathValue: entries.join(import_node_path.default.delimiter),
			skippedEntries
		};
	}
	function getSkippedPathEntryReason(entry, directory, canonicalDirectory, checkoutRoot) {
		if ((0, import_fsutils.isSubpath)(checkoutRoot, canonicalDirectory)) return "PATH entry is inside the project";
		if (isNodeModulesBin(directory) || isNodeModulesBin(canonicalDirectory)) return "PATH entry is a node_modules/.bin directory";
		if (!import_node_path.default.isAbsolute(entry)) return "PATH entry is relative";
		return null;
	}
	function isNodeModulesBin(directory) {
		return import_node_path.default.basename(directory) === ".bin" && import_node_path.default.basename(import_node_path.default.dirname(directory)) === "node_modules";
	}
	async function getAncestorDirectorySearch(cwd) {
		const directories = [];
		let current = import_node_path.default.resolve(cwd);
		while (true) {
			directories.push(current);
			const marker = await getProjectRootMarker(current);
			if (marker) return {
				directories,
				stoppedAt: current,
				stopReason: "project-root-marker",
				markerPath: marker.path
			};
			const parent = import_node_path.default.dirname(current);
			if (parent === current) return {
				directories,
				stoppedAt: current,
				stopReason: "filesystem-root"
			};
			current = parent;
		}
	}
	async function getProjectRootMarker(directory) {
		const gitPath = import_node_path.default.join(directory, ".git");
		try {
			await (0, import_promises.stat)(gitPath);
			return { path: gitPath };
		} catch {}
		return null;
	}
	async function getLocalBinDirectory(filePath, localBinDirectories) {
		const resolvedFilePath = import_node_path.default.resolve(filePath);
		let canonicalFilePath = resolvedFilePath;
		try {
			canonicalFilePath = import_node_path.default.join(await (0, import_promises.realpath)(import_node_path.default.dirname(resolvedFilePath)), import_node_path.default.basename(resolvedFilePath));
		} catch {}
		for (let localBinDirectory of localBinDirectories) {
			try {
				localBinDirectory = await (0, import_promises.realpath)(localBinDirectory);
			} catch {}
			if (canonicalFilePath.startsWith(`${localBinDirectory}${import_node_path.default.sep}`)) return localBinDirectory;
		}
		return null;
	}
	async function getNodeModulesBinDirectory(filePath) {
		const candidateDirectory = import_node_path.default.resolve(import_node_path.default.dirname(filePath));
		const directories = [candidateDirectory];
		try {
			const canonicalDirectory = await (0, import_promises.realpath)(candidateDirectory);
			if (!directories.includes(canonicalDirectory)) directories.push(canonicalDirectory);
		} catch {}
		for (const directory of directories) if (import_node_path.default.basename(directory) === ".bin" && import_node_path.default.basename(import_node_path.default.dirname(directory)) === "node_modules") return directory;
		return null;
	}
	async function classifyPathLocalBinCandidate(filePath, localBinDirectories) {
		const localBinDirectory = await getLocalBinDirectory(filePath, localBinDirectories);
		if (localBinDirectory) return { directory: localBinDirectory };
		const nodeModulesBinDirectory = await getNodeModulesBinDirectory(filePath);
		if (!nodeModulesBinDirectory) return null;
		const nodeModulesDirectory = import_node_path.default.dirname(nodeModulesBinDirectory);
		const skippedReason = await (0, import_safety.getSkippedNodeModulesReason)(nodeModulesDirectory);
		if (skippedReason) return { reason: `local node_modules is ${skippedReason}` };
		return { reason: "local bin is outside project lookup boundary" };
	}
	async function getLocalVercelPackageBin(command, localBinDirectory) {
		const commandBase = (0, import_fsutils.getCommandBase)(command);
		const nodeModulesDirectory = import_node_path.default.dirname(localBinDirectory);
		if (commandBase !== "vercel" || import_node_path.default.basename(nodeModulesDirectory) !== "node_modules") return { reason: "not a local vercel bin" };
		try {
			const localPackage = await getLocalVercelPackage(nodeModulesDirectory);
			if ("reason" in localPackage) return localPackage;
			const packageJsonResult = await readLocalVercelPackageJson(localPackage.realPackageDirectory);
			if ("reason" in packageJsonResult) return packageJsonResult;
			localPackage.packageJson = packageJsonResult.packageJson;
			return await getDeclaredLocalVercelPackageBin(localPackage, commandBase);
		} catch (error) {
			return { reason: `could not validate local vercel package: ${(0, import_errutils.getErrorMessage)(error)}` };
		}
	}
	async function getLocalVercelPackage(nodeModulesDirectory) {
		const packageDirectory = import_node_path.default.join(nodeModulesDirectory, "vercel");
		const realNodeModulesDirectory = await (0, import_promises.realpath)(nodeModulesDirectory);
		const realPackageDirectory = await (0, import_promises.realpath)(packageDirectory);
		if (!(0, import_fsutils.isSubpath)(realNodeModulesDirectory, realPackageDirectory)) return { reason: "local vercel package resolves outside local node_modules" };
		const unsafePackageDirectoryReason = await (0, import_safety.getUnsafePackageDirectoryReason)(realNodeModulesDirectory, realPackageDirectory);
		if (unsafePackageDirectoryReason) return { reason: `local vercel package is unsafe: ${unsafePackageDirectoryReason}` };
		return {
			realNodeModulesDirectory,
			realPackageDirectory,
			packageJson: {}
		};
	}
	async function readLocalVercelPackageJson(realPackageDirectory) {
		const packageJsonPath = import_node_path.default.join(realPackageDirectory, "package.json");
		const realPackageJsonPath = await (0, import_promises.realpath)(packageJsonPath);
		if (!(0, import_fsutils.isSubpath)(realPackageDirectory, realPackageJsonPath)) return { reason: "local vercel package.json resolves outside package" };
		const unsafePackageJsonReason = await (0, import_safety.getUnsafePackageFileReason)(realPackageDirectory, realPackageJsonPath);
		if (unsafePackageJsonReason) return { reason: `local vercel package.json is unsafe: ${unsafePackageJsonReason}` };
		const packageJson = JSON.parse(await (0, import_promises.readFile)(realPackageJsonPath, "utf8"));
		if (packageJson.name !== "vercel") return { reason: "local vercel package.json does not have name \"vercel\"" };
		return { packageJson };
	}
	async function getDeclaredLocalVercelPackageBin(localPackage, commandBase) {
		const { packageJson, realNodeModulesDirectory, realPackageDirectory } = localPackage;
		const binTarget = getPackageBinTarget(packageJson, commandBase);
		if (!binTarget) return { reason: "local vercel package does not declare bin.vercel" };
		const declaredBinPath = import_node_path.default.resolve(realPackageDirectory, binTarget);
		const realDeclaredBinPath = await (0, import_promises.realpath)(declaredBinPath);
		if (!(0, import_fsutils.isSubpath)(realPackageDirectory, realDeclaredBinPath)) return { reason: "local vercel package bin resolves outside package" };
		const unsafePackageBinReason = await (0, import_safety.getUnsafePackageBinReason)(realNodeModulesDirectory, realPackageDirectory, realDeclaredBinPath);
		if (unsafePackageBinReason) return { reason: `local vercel package bin is unsafe: ${unsafePackageBinReason}` };
		if (process.platform !== "win32" && !(0, import_fsutils.isNodeScript)(realDeclaredBinPath)) try {
			await (0, import_promises.access)(realDeclaredBinPath, import_promises.constants.F_OK | import_promises.constants.X_OK);
		} catch (error) {
			return { reason: `local vercel package bin is not executable: ${(0, import_errutils.getErrorMessage)(error)}` };
		}
		return { binPath: realDeclaredBinPath };
	}
	function getPackageBinTarget(packageJson, command) {
		const bin = packageJson.bin;
		if (typeof bin === "string") return command === "vercel" ? bin : null;
		if (bin && typeof bin === "object") {
			const target = bin[command];
			if (typeof target === "string") return target;
		}
		return null;
	}
	function getCliInvocationCacheKey(cwd, pathValue, localBin) {
		return `${cwd}\0${pathValue}\0${localBin ? "local-bin" : "path-only"}`;
	}
	0 && (module.exports = {
		clearCachedCliInvocation,
		clearVercelCliLookupCache,
		findVercelCli,
		getLocalBinSearch,
		resolveCachedCliInvocation,
		stripCheckoutPathEntries,
		toVercelCliInvocation
	});
}));
var require_exec = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var __create = Object.create;
	var __defProp = Object.defineProperty;
	var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
	var __getOwnPropNames = Object.getOwnPropertyNames;
	var __getProtoOf = Object.getPrototypeOf;
	var __hasOwnProp = Object.prototype.hasOwnProperty;
	var __export = (target, all) => {
		for (var name in all) __defProp(target, name, {
			get: all[name],
			enumerable: true
		});
	};
	var __copyProps = (to, from, except, desc) => {
		if (from && typeof from === "object" || typeof from === "function") {
			for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
				get: () => from[key],
				enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
			});
		}
		return to;
	};
	var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", {
		value: mod,
		enumerable: true
	}) : target, mod));
	var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
	var exec_exports = {};
	__export(exec_exports, { execVercelCli: () => execVercelCli });
	module.exports = __toCommonJS(exec_exports);
	var import_node_path = __toESM(__require("node:path"));
	var import_execa = __toESM(require_execa());
	var import_envpath = require_envpath();
	var import_errors = require_errors();
	var import_lookup = require_lookup();
	async function execVercelCli(args, options = {}) {
		const cwd = import_node_path.default.resolve(options.cwd ?? process.cwd());
		await (0, import_errors.assertValidCwd)(cwd);
		const env = mergeExecEnv(options.env);
		const pathValue = (0, import_envpath.getEnvPath)(env);
		const localBin = options.localBin !== false;
		try {
			return await execResolvedVercelCli(args, options, cwd, env, pathValue, localBin);
		} catch (error) {
			if (error instanceof import_errors.VercelCliError && error.code === "VERCEL_CLI_NOT_FOUND") {
				(0, import_lookup.clearCachedCliInvocation)(cwd, pathValue, localBin);
				return await execResolvedVercelCli(args, options, cwd, env, pathValue, localBin);
			}
			throw error;
		}
	}
	async function execResolvedVercelCli(args, options, cwd, env, pathValue, localBin) {
		const invocation = await resolveInvocationOrThrow(cwd, pathValue, localBin);
		try {
			const execaOptions = {
				input: options.input,
				stdio: options.stdio,
				stdin: options.stdin,
				stdout: options.stdout,
				stderr: options.stderr,
				timeout: options.timeout,
				cwd,
				env: await buildChildEnvPath(cwd, env, localBin),
				windowsHide: true
			};
			if (options.signal) execaOptions.signal = options.signal;
			const { stdout, stderr } = await (0, import_execa.default)(invocation.command, [...invocation.commandArgs, ...args], execaOptions);
			return {
				stdout,
				stderr,
				invocation
			};
		} catch (error) {
			throw (0, import_errors.toVercelCliError)(invocation, error);
		}
	}
	async function resolveInvocationOrThrow(cwd, pathValue, localBin) {
		const resolution = await (0, import_lookup.resolveCachedCliInvocation)(cwd, pathValue, localBin);
		if (!resolution.found) throw new import_errors.VercelCliError({
			code: "VERCEL_CLI_NOT_FOUND",
			message: (0, import_errors.getCliNotFoundMessage)(resolution.diagnostics)
		});
		return (0, import_lookup.toVercelCliInvocation)(resolution);
	}
	function mergeExecEnv(env) {
		if (!env) return process.env;
		return {
			...process.env,
			...env
		};
	}
	async function buildChildEnvPath(cwd, env = process.env, localBin = true) {
		const localPath = await buildChildPathValue(cwd, (0, import_envpath.getEnvPath)(env), localBin);
		return (0, import_envpath.setEnvPath)(env, (0, import_envpath.prependPathEntries)(localPath, [import_node_path.default.dirname(process.execPath)]));
	}
	async function buildChildPathValue(cwd, pathValue = "", localBin = true) {
		const localBinSearch = await (0, import_lookup.getLocalBinSearch)(cwd);
		if (localBin) return (0, import_envpath.prependPathEntries)(pathValue, localBinSearch.directories);
		return (await (0, import_lookup.stripCheckoutPathEntries)(cwd, pathValue, localBinSearch.diagnostics)).pathValue;
	}
	0 && (module.exports = { execVercelCli });
}));
var require_dist = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var __defProp = Object.defineProperty;
	var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
	var __getOwnPropNames = Object.getOwnPropertyNames;
	var __hasOwnProp = Object.prototype.hasOwnProperty;
	var __export = (target, all) => {
		for (var name in all) __defProp(target, name, {
			get: all[name],
			enumerable: true
		});
	};
	var __copyProps = (to, from, except, desc) => {
		if (from && typeof from === "object" || typeof from === "function") {
			for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
				get: () => from[key],
				enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
			});
		}
		return to;
	};
	var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
	var src_exports = {};
	__export(src_exports, {
		VercelCliError: () => import_errors.VercelCliError,
		clearVercelCliLookupCache: () => import_lookup.clearVercelCliLookupCache,
		execVercelCli: () => import_exec.execVercelCli,
		findVercelCli: () => import_lookup.findVercelCli
	});
	module.exports = __toCommonJS(src_exports);
	var import_errors = require_errors();
	var import_exec = require_exec();
	var import_lookup = require_lookup();
	0 && (module.exports = {
		VercelCliError,
		clearVercelCliLookupCache,
		execVercelCli,
		findVercelCli
	});
}));
export { require_dist };
