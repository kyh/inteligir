import { __commonJSMin, __require } from "../../_runtime.mjs";
import { require_execa } from "./blob+[2...].mjs";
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
		const resolution = await resolveCachedCliInvocation(import_node_path.default.resolve(options.cwd ?? process.cwd()), options.path ?? (0, import_envpath.getEnvPath)(process.env));
		return resolution.found ? toVercelCliInvocation(resolution) : null;
	}
	function resolveCachedCliInvocation(cwd, pathValue) {
		const cacheKey = getCliInvocationCacheKey(cwd, pathValue);
		if (cliInvocationCache.has(cacheKey)) return cliInvocationCache.get(cacheKey);
		const resolution = resolveCliInvocation(cwd, pathValue).catch((error) => {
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
	function clearCachedCliInvocation(cwd, pathValue) {
		cliInvocationCache.delete(getCliInvocationCacheKey(cwd, pathValue));
	}
	async function resolveCliInvocation(cwd, pathValue) {
		const localBinSearch = await getLocalBinSearch(cwd);
		const diagnostics = {
			localBinSearch: localBinSearch.diagnostics,
			skippedLocalBins: []
		};
		const resolvedPath = (0, import_envpath.prependPathEntries)(pathValue, localBinSearch.directories);
		for (const command of getVercelCommandNames()) {
			const resolvedCommand = await findCommandInPath(command, resolvedPath, cwd, localBinSearch, diagnostics);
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
	function getCliInvocationCacheKey(cwd, pathValue) {
		return `${cwd}\0${pathValue}`;
	}
	0 && (module.exports = {
		clearCachedCliInvocation,
		clearVercelCliLookupCache,
		findVercelCli,
		getLocalBinSearch,
		resolveCachedCliInvocation,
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
		try {
			return await execResolvedVercelCli(args, options, cwd, env, pathValue);
		} catch (error) {
			if (error instanceof import_errors.VercelCliError && error.code === "VERCEL_CLI_NOT_FOUND") {
				(0, import_lookup.clearCachedCliInvocation)(cwd, pathValue);
				return await execResolvedVercelCli(args, options, cwd, env, pathValue);
			}
			throw error;
		}
	}
	async function execResolvedVercelCli(args, options, cwd, env, pathValue) {
		const invocation = await resolveInvocationOrThrow(cwd, pathValue);
		try {
			const execaOptions = {
				input: options.input,
				stdio: options.stdio,
				stdin: options.stdin,
				stdout: options.stdout,
				stderr: options.stderr,
				timeout: options.timeout,
				cwd,
				env: await prependLocalBinsToEnvPath(cwd, env),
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
	async function resolveInvocationOrThrow(cwd, pathValue) {
		const resolution = await (0, import_lookup.resolveCachedCliInvocation)(cwd, pathValue);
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
	async function prependLocalBinsToEnvPath(cwd, env = process.env) {
		const localPath = await prependLocalBinsToPath(cwd, (0, import_envpath.getEnvPath)(env));
		return (0, import_envpath.setEnvPath)(env, (0, import_envpath.prependPathEntries)(localPath, [import_node_path.default.dirname(process.execPath)]));
	}
	async function prependLocalBinsToPath(cwd, pathValue = "") {
		return (0, import_envpath.prependPathEntries)(pathValue, (await (0, import_lookup.getLocalBinSearch)(cwd)).directories);
	}
	0 && (module.exports = { execVercelCli });
}));
var require_dist$1 = /* @__PURE__ */ __commonJSMin(((exports, module) => {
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
var require_dist = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var __create = Object.create;
	var __defProp = Object.defineProperty;
	var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
	var __getOwnPropNames = Object.getOwnPropertyNames;
	var __getProtoOf = Object.getPrototypeOf;
	var __hasOwnProp = Object.prototype.hasOwnProperty;
	var __commonJS = (cb, mod) => function() {
		return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
	};
	var __export = (target, all) => {
		for (var name in all) __defProp(target, name, {
			get: all[name],
			enumerable: !0
		});
	};
	var __copyProps = (to, from, except, desc) => {
		if (from && typeof from == "object" || typeof from == "function") for (let key of __getOwnPropNames(from)) !__hasOwnProp.call(to, key) && key !== except && __defProp(to, key, {
			get: () => from[key],
			enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
		});
		return to;
	};
	var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", {
		value: mod,
		enumerable: !0
	}) : target, mod));
	var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: !0 }), mod);
	var require_lib = __commonJS({ "../../node_modules/.pnpm/os-paths@4.4.0/node_modules/os-paths/src/lib/index.js"(exports, module2) {
		"use strict";
		var os = __require("os"), paths = __require("path"), isWinOS = /^win/i.test(process.platform);
		function normalize_path(path3) {
			return paths.normalize(paths.join(path3, "."));
		}
		var base = () => {
			let { env } = process, object2 = {};
			return object2.home = () => normalize_path(os.homedir ? os.homedir() : env.HOME), object2.temp = () => normalize_path(os.tmpdir ? os.tmpdir() : env.TMPDIR || env.TEMP || env.TMP), object2;
		}, windows = () => {
			let { env } = process, object2 = {};
			return object2.home = () => normalize_path(os.homedir ? os.homedir() : env.USERPROFILE || paths.join(env.HOMEDRIVE, env.HOMEPATH) || env.HOME), object2.temp = () => normalize_path(os.tmpdir ? os.tmpdir() : env.TEMP || env.TMP || paths.join(env.LOCALAPPDATA || env.SystemRoot || env.windir, "Temp")), object2;
		};
		module2.exports = new class __OSPaths {
			constructor() {
				let OSPaths = function() {
					return new __OSPaths();
				};
				this._fn = OSPaths;
				let extension = isWinOS ? windows() : base();
				return Object.keys(extension).forEach((key) => {
					this._fn[key] = extension[key];
				}), this._fn;
			}
		}();
	} });
	var require_lib2 = __commonJS({ "../../node_modules/.pnpm/xdg-portable@7.3.0/node_modules/xdg-portable/src/lib/index.js"(exports, module2) {
		"use strict";
		var path3 = __require("path"), osPaths = require_lib(), linux = () => {
			let object2 = {};
			return object2.cache = () => process.env.XDG_CACHE_HOME || path3.join(osPaths.home() || osPaths.temp(), ".cache"), object2.config = () => process.env.XDG_CONFIG_HOME || path3.join(osPaths.home() || osPaths.temp(), ".config"), object2.data = () => process.env.XDG_DATA_HOME || path3.join(osPaths.home() || osPaths.temp(), ".local", "share"), object2.runtime = () => process.env.XDG_RUNTIME_DIR || void 0, object2.state = () => process.env.XDG_STATE_HOME || path3.join(osPaths.home() || osPaths.temp(), ".local", "state"), object2;
		}, macos = () => {
			let object2 = {};
			return object2.cache = () => process.env.XDG_CACHE_HOME || path3.join(path3.join(osPaths.home() || osPaths.temp(), "Library"), "Caches"), object2.config = () => process.env.XDG_CONFIG_HOME || path3.join(path3.join(osPaths.home() || osPaths.temp(), "Library"), "Preferences"), object2.data = () => process.env.XDG_DATA_HOME || path3.join(path3.join(osPaths.home() || osPaths.temp(), "Library"), "Application Support"), object2.runtime = () => process.env.XDG_RUNTIME_DIR || void 0, object2.state = () => process.env.XDG_STATE_HOME || path3.join(path3.join(osPaths.home() || osPaths.temp(), "Library"), "State"), object2;
		}, windows = () => {
			let object2 = {};
			return object2.cache = () => {
				let localAppData = process.env.LOCALAPPDATA || path3.join(osPaths.home() || osPaths.temp(), "AppData", "Local");
				return process.env.XDG_CACHE_HOME || path3.join(localAppData, "xdg.cache");
			}, object2.config = () => {
				let appData = process.env.APPDATA || path3.join(osPaths.home() || osPaths.temp(), "AppData", "Roaming");
				return process.env.XDG_CONFIG_HOME || path3.join(appData, "xdg.config");
			}, object2.data = () => {
				let appData = process.env.APPDATA || path3.join(osPaths.home() || osPaths.temp(), "AppData", "Roaming");
				return process.env.XDG_DATA_HOME || path3.join(appData, "xdg.data");
			}, object2.runtime = () => process.env.XDG_RUNTIME_DIR || void 0, object2.state = () => {
				let localAppData = process.env.LOCALAPPDATA || path3.join(osPaths.home() || osPaths.temp(), "AppData", "Local");
				return process.env.XDG_STATE_HOME || path3.join(localAppData, "xdg.state");
			}, object2;
		}, _XDGPortable = () => {
			let XDGPortable = function() {
				return _XDGPortable();
			}, extension = {};
			return /^darwin$/i.test(process.platform) ? extension = macos() : /^win/i.test(process.platform) ? extension = windows() : extension = linux(), extension.configDirs = () => {
				let dirs = [];
				return dirs.push(extension.config()), process.env.XDG_CONFIG_DIRS && dirs.push(...process.env.XDG_CONFIG_DIRS.split(path3.delimiter)), dirs;
			}, extension.dataDirs = () => {
				let dirs = [];
				return dirs.push(extension.data()), process.env.XDG_DATA_DIRS && dirs.push(...process.env.XDG_DATA_DIRS.split(path3.delimiter)), dirs;
			}, Object.keys(extension).forEach((key) => {
				XDGPortable[key] = extension[key];
			}), XDGPortable;
		};
		module2.exports = _XDGPortable();
	} });
	var require_xdg_app_paths = __commonJS({ "../../node_modules/.pnpm/xdg-app-paths@5.1.0/node_modules/xdg-app-paths/index.js"(exports, module2) {
		"use strict";
		var path3 = __require("path"), os = __require("os"), xdg = require_lib2(), isWinOS = /^win/i.test(process.platform);
		function _normalizeOptions(options, isolated) {
			if (options = options || {}, typeof options != "object" && (options = { isolated: options }), options.isolated = options.isolated === void 0 || options.isolated === null ? isolated : options.isolated, typeof options.isolated != "boolean") throw new TypeError(`Expected boolean for "isolated" argument, got ${typeof options.isolated}`);
			return options;
		}
		var base = (name, isolated) => {
			let object2 = {};
			return object2.cache = (options = { isolated: null }) => (options = _normalizeOptions(options, isolated), path3.join(xdg.cache(), options.isolated ? name : "")), object2.config = (options = { isolated: null }) => (options = _normalizeOptions(options, isolated), path3.join(xdg.config(), options.isolated ? name : "")), object2.data = (options = { isolated: null }) => (options = _normalizeOptions(options, isolated), path3.join(xdg.data(), options.isolated ? name : "")), object2.runtime = (options = { isolated: null }) => (options = _normalizeOptions(options, isolated), xdg.runtime() ? path3.join(xdg.runtime(), options.isolated ? name : "") : void 0), object2.state = (options = { isolated: null }) => (options = _normalizeOptions(options, isolated), path3.join(xdg.state(), options.isolated ? name : "")), object2.configDirs = (options = { isolated: null }) => (options = _normalizeOptions(options, isolated), xdg.configDirs().map((s) => path3.join(s, options.isolated ? name : ""))), object2.dataDirs = (options = { isolated: null }) => (options = _normalizeOptions(options, isolated), xdg.dataDirs().map((s) => path3.join(s, options.isolated ? name : ""))), object2;
		}, windows = (name, isolated) => {
			let { env } = process, homedir2 = os.homedir(), tmpdir = os.tmpdir(), appData = env.APPDATA || path3.join(homedir2 || tmpdir, "AppData", "Roaming"), localAppData = env.LOCALAPPDATA || path3.join(homedir2 || tmpdir, "AppData", "Local"), object2 = {};
			return object2.cache = (options = { isolated: null }) => (options = _normalizeOptions(options, isolated), !options.isolated || env.XDG_CACHE_HOME ? path3.join(xdg.cache(), options.isolated ? name : "") : path3.join(localAppData, options.isolated ? name : "", "Cache")), object2.config = (options = { isolated: null }) => (options = _normalizeOptions(options, isolated), !options.isolated || env.XDG_CONFIG_HOME ? path3.join(xdg.config(), options.isolated ? name : "") : path3.join(appData, options.isolated ? name : "", "Config")), object2.data = (options = { isolated: null }) => (options = _normalizeOptions(options, isolated), !options.isolated || env.XDG_DATA_HOME ? path3.join(xdg.data(), options.isolated ? name : "") : path3.join(appData, options.isolated ? name : "", "Data")), object2.runtime = (options = { isolated: null }) => (options = _normalizeOptions(options, isolated), xdg.runtime() ? path3.join(xdg.runtime(), options.isolated ? name : "") : void 0), object2.state = (options = { isolated: null }) => (options = _normalizeOptions(options, isolated), !options.isolated || env.XDG_STATE_HOME ? path3.join(xdg.state(), options.isolated ? name : "") : path3.join(localAppData, options.isolated ? name : "", "State")), object2.configDirs = (options = { isolated: null }) => {
				options = _normalizeOptions(options, isolated);
				let dirs = [object2.config(options)];
				return env.XDG_CONFIG_DIRS && dirs.push(...env.XDG_CONFIG_DIRS.split(path3.delimiter).map((s) => path3.join(s, options.isolated ? name : ""))), dirs;
			}, object2.dataDirs = (options = { isolated: null }) => {
				options = _normalizeOptions(options, isolated);
				let dirs = [object2.data(options)];
				return env.XDG_DATA_DIRS && dirs.push(...env.XDG_DATA_DIRS.split(path3.delimiter).map((s) => path3.join(s, options.isolated ? name : ""))), dirs;
			}, object2;
		};
		module2.exports = new class __XDGAppPaths {
			constructor(options = {
				name: null,
				suffix: null,
				isolated: !0
			}) {
				let XDGAppPaths = function(options2 = {
					name: null,
					suffix: null,
					isolated: !0
				}) {
					return new __XDGAppPaths(options2);
				};
				this._fn = XDGAppPaths, options = options || {}, typeof options != "object" && (options = { name: options });
				let name = options.name || "";
				if (typeof name != "string") throw new TypeError(`Expected string for "name" argument, got ${typeof name}`);
				let suffix = options.suffix || "";
				if (typeof suffix != "string") throw new TypeError(`Expected string for "suffix" argument, got ${typeof suffix}`);
				let isolated = options.isolated === void 0 || options.isolated === null ? !0 : options.isolated;
				if (typeof isolated != "boolean") throw new TypeError(`Expected boolean for "isolated" argument, got ${typeof isolated}`);
				name || (name = path3.parse(process.pkg ? process.execPath : __require.main ? __require.main.filename : process.argv[0]).name), suffix && (name += suffix), this._fn.$name = () => name, this._fn.$isolated = () => isolated;
				let extension = isWinOS ? windows(name, isolated) : base(name, isolated);
				return Object.keys(extension).forEach((key) => {
					this._fn[key] = extension[key];
				}), this._fn;
			}
		}();
	} });
	var src_exports = {};
	__export(src_exports, {
		CRED_STORAGE_CONFIG_VALUES: () => CRED_STORAGE_CONFIG_VALUES,
		CRED_STORAGE_VALUES: () => CRED_STORAGE_VALUES,
		DEFAULT_CRED_STORAGE: () => DEFAULT_CRED_STORAGE,
		authConfigHasUsableTokenData: () => authConfigHasUsableTokenData,
		authConfigSchema: () => authConfigSchema2,
		credStorageSchema: () => credStorageSchema2,
		defaultAuthConfig: () => defaultAuthConfig,
		defaultGlobalConfig: () => defaultGlobalConfig,
		deleteAuthConfig: () => deleteAuthConfig,
		deleteAuthConfigFile: () => deleteAuthConfigFile,
		getAuthConfigFilePath: () => getAuthConfigFilePath,
		getCachePath: () => getCachePath,
		getConfigFilePath: () => getConfigFilePath,
		getDataPath: () => getDataPath,
		getDefaultAuthConfig: () => getDefaultAuthConfig,
		getGlobalPathConfig: () => getGlobalPathConfig,
		getLikelyEffectiveCredStorage: () => getLikelyEffectiveCredStorage,
		globalConfigSchema: () => globalConfigSchema2,
		guidanceConfigSchema: () => guidanceConfigSchema2,
		parseAuthConfig: () => parseAuthConfig,
		parseAuthFileConfig: () => parseAuthFileConfig,
		parseGlobalConfig: () => parseGlobalConfig,
		readAuthConfig: () => readAuthConfig,
		readAuthConfigFile: () => readAuthConfigFile,
		readAuthFileConfig: () => readAuthFileConfig,
		readConfigFile: () => readConfigFile,
		readGlobalConfigFile: () => readGlobalConfigFile,
		telemetryConfigSchema: () => telemetryConfigSchema2,
		tryReadAuthConfig: () => tryReadAuthConfig,
		updatesConfigSchema: () => updatesConfigSchema2,
		writeAuthConfig: () => writeAuthConfig,
		writeAuthConfigFile: () => writeAuthConfigFile,
		writeConfigFile: () => writeConfigFile,
		writeGlobalConfigFile: () => writeGlobalConfigFile
	});
	module.exports = __toCommonJS(src_exports);
	var CRED_STORAGE_CONFIG_VALUES = [
		"auto",
		"file",
		"keyring"
	];
	var CRED_STORAGE_VALUES = CRED_STORAGE_CONFIG_VALUES.filter((storage) => storage !== "auto");
	var DEFAULT_CRED_STORAGE = "file";
	Object.freeze({ status: "aborted" });
	function $constructor(name, initializer3, params) {
		function init(inst, def) {
			var _a;
			Object.defineProperty(inst, "_zod", {
				value: inst._zod ?? {},
				enumerable: !1
			}), (_a = inst._zod).traits ?? (_a.traits = /* @__PURE__ */ new Set()), inst._zod.traits.add(name), initializer3(inst, def);
			for (let k in _.prototype) k in inst || Object.defineProperty(inst, k, { value: _.prototype[k].bind(inst) });
			inst._zod.constr = _, inst._zod.def = def;
		}
		let Parent = params?.Parent ?? Object;
		class Definition extends Parent {}
		Object.defineProperty(Definition, "name", { value: name });
		function _(def) {
			var _a;
			let inst = params?.Parent ? new Definition() : this;
			init(inst, def), (_a = inst._zod).deferred ?? (_a.deferred = []);
			for (let fn of inst._zod.deferred) fn();
			return inst;
		}
		return Object.defineProperty(_, "init", { value: init }), Object.defineProperty(_, Symbol.hasInstance, { value: (inst) => params?.Parent && inst instanceof params.Parent ? !0 : inst?._zod?.traits?.has(name) }), Object.defineProperty(_, "name", { value: name }), _;
	}
	var $ZodAsyncError = class extends Error {
		constructor() {
			super("Encountered Promise during synchronous parse. Use .parseAsync() instead.");
		}
	};
	var $ZodEncodeError = class extends Error {
		constructor(name) {
			super(`Encountered unidirectional transform during encode: ${name}`), this.name = "ZodEncodeError";
		}
	};
	var globalConfig = {};
	function config(newConfig) {
		return newConfig && Object.assign(globalConfig, newConfig), globalConfig;
	}
	var util_exports = {};
	__export(util_exports, {
		BIGINT_FORMAT_RANGES: () => BIGINT_FORMAT_RANGES,
		Class: () => Class,
		NUMBER_FORMAT_RANGES: () => NUMBER_FORMAT_RANGES,
		aborted: () => aborted,
		allowsEval: () => allowsEval,
		assert: () => assert,
		assertEqual: () => assertEqual,
		assertIs: () => assertIs,
		assertNever: () => assertNever,
		assertNotEqual: () => assertNotEqual,
		assignProp: () => assignProp,
		base64ToUint8Array: () => base64ToUint8Array,
		base64urlToUint8Array: () => base64urlToUint8Array,
		cached: () => cached,
		captureStackTrace: () => captureStackTrace,
		cleanEnum: () => cleanEnum,
		cleanRegex: () => cleanRegex,
		clone: () => clone,
		cloneDef: () => cloneDef,
		createTransparentProxy: () => createTransparentProxy,
		defineLazy: () => defineLazy,
		esc: () => esc,
		escapeRegex: () => escapeRegex,
		extend: () => extend,
		finalizeIssue: () => finalizeIssue,
		floatSafeRemainder: () => floatSafeRemainder,
		getElementAtPath: () => getElementAtPath,
		getEnumValues: () => getEnumValues,
		getLengthableOrigin: () => getLengthableOrigin,
		getParsedType: () => getParsedType,
		getSizableOrigin: () => getSizableOrigin,
		hexToUint8Array: () => hexToUint8Array,
		isObject: () => isObject,
		isPlainObject: () => isPlainObject,
		issue: () => issue,
		joinValues: () => joinValues,
		jsonStringifyReplacer: () => jsonStringifyReplacer,
		merge: () => merge,
		mergeDefs: () => mergeDefs,
		normalizeParams: () => normalizeParams,
		nullish: () => nullish,
		numKeys: () => numKeys,
		objectClone: () => objectClone,
		omit: () => omit,
		optionalKeys: () => optionalKeys,
		partial: () => partial,
		pick: () => pick,
		prefixIssues: () => prefixIssues,
		primitiveTypes: () => primitiveTypes,
		promiseAllObject: () => promiseAllObject,
		propertyKeyTypes: () => propertyKeyTypes,
		randomString: () => randomString,
		required: () => required,
		safeExtend: () => safeExtend,
		shallowClone: () => shallowClone,
		stringifyPrimitive: () => stringifyPrimitive,
		uint8ArrayToBase64: () => uint8ArrayToBase64,
		uint8ArrayToBase64url: () => uint8ArrayToBase64url,
		uint8ArrayToHex: () => uint8ArrayToHex,
		unwrapMessage: () => unwrapMessage
	});
	function assertEqual(val) {
		return val;
	}
	function assertNotEqual(val) {
		return val;
	}
	function assertIs(_arg) {}
	function assertNever(_x) {
		throw new Error();
	}
	function assert(_) {}
	function getEnumValues(entries) {
		let numericValues = Object.values(entries).filter((v) => typeof v == "number");
		return Object.entries(entries).filter(([k, _]) => numericValues.indexOf(+k) === -1).map(([_, v]) => v);
	}
	function joinValues(array2, separator = "|") {
		return array2.map((val) => stringifyPrimitive(val)).join(separator);
	}
	function jsonStringifyReplacer(_, value) {
		return typeof value == "bigint" ? value.toString() : value;
	}
	function cached(getter) {
		return { get value() {
			{
				let value = getter();
				return Object.defineProperty(this, "value", { value }), value;
			}
		} };
	}
	function nullish(input) {
		return input == null;
	}
	function cleanRegex(source) {
		let start = source.startsWith("^") ? 1 : 0, end = source.endsWith("$") ? source.length - 1 : source.length;
		return source.slice(start, end);
	}
	function floatSafeRemainder(val, step) {
		let valDecCount = (val.toString().split(".")[1] || "").length, stepString = step.toString(), stepDecCount = (stepString.split(".")[1] || "").length;
		if (stepDecCount === 0 && /\d?e-\d?/.test(stepString)) {
			let match = stepString.match(/\d?e-(\d?)/);
			match?.[1] && (stepDecCount = Number.parseInt(match[1]));
		}
		let decCount = valDecCount > stepDecCount ? valDecCount : stepDecCount;
		return Number.parseInt(val.toFixed(decCount).replace(".", "")) % Number.parseInt(step.toFixed(decCount).replace(".", "")) / 10 ** decCount;
	}
	var EVALUATING = Symbol("evaluating");
	function defineLazy(object2, key, getter) {
		let value;
		Object.defineProperty(object2, key, {
			get() {
				if (value !== EVALUATING) return value === void 0 && (value = EVALUATING, value = getter()), value;
			},
			set(v) {
				Object.defineProperty(object2, key, { value: v });
			},
			configurable: !0
		});
	}
	function objectClone(obj) {
		return Object.create(Object.getPrototypeOf(obj), Object.getOwnPropertyDescriptors(obj));
	}
	function assignProp(target, prop, value) {
		Object.defineProperty(target, prop, {
			value,
			writable: !0,
			enumerable: !0,
			configurable: !0
		});
	}
	function mergeDefs(...defs) {
		let mergedDescriptors = {};
		for (let def of defs) {
			let descriptors = Object.getOwnPropertyDescriptors(def);
			Object.assign(mergedDescriptors, descriptors);
		}
		return Object.defineProperties({}, mergedDescriptors);
	}
	function cloneDef(schema) {
		return mergeDefs(schema._zod.def);
	}
	function getElementAtPath(obj, path3) {
		return path3 ? path3.reduce((acc, key) => acc?.[key], obj) : obj;
	}
	function promiseAllObject(promisesObj) {
		let keys = Object.keys(promisesObj), promises = keys.map((key) => promisesObj[key]);
		return Promise.all(promises).then((results) => {
			let resolvedObj = {};
			for (let i = 0; i < keys.length; i++) resolvedObj[keys[i]] = results[i];
			return resolvedObj;
		});
	}
	function randomString(length = 10) {
		let chars = "abcdefghijklmnopqrstuvwxyz", str = "";
		for (let i = 0; i < length; i++) str += chars[Math.floor(Math.random() * 26)];
		return str;
	}
	function esc(str) {
		return JSON.stringify(str);
	}
	var captureStackTrace = "captureStackTrace" in Error ? Error.captureStackTrace : (..._args) => {};
	function isObject(data) {
		return typeof data == "object" && data !== null && !Array.isArray(data);
	}
	var allowsEval = cached(() => {
		if (typeof navigator < "u" && navigator?.userAgent?.includes("Cloudflare")) return !1;
		try {
			return new Function(""), !0;
		} catch {
			return !1;
		}
	});
	function isPlainObject(o) {
		if (isObject(o) === !1) return !1;
		let ctor = o.constructor;
		if (ctor === void 0) return !0;
		let prot = ctor.prototype;
		return !(isObject(prot) === !1 || Object.prototype.hasOwnProperty.call(prot, "isPrototypeOf") === !1);
	}
	function shallowClone(o) {
		return isPlainObject(o) ? { ...o } : Array.isArray(o) ? [...o] : o;
	}
	function numKeys(data) {
		let keyCount = 0;
		for (let key in data) Object.prototype.hasOwnProperty.call(data, key) && keyCount++;
		return keyCount;
	}
	var getParsedType = (data) => {
		let t = typeof data;
		switch (t) {
			case "undefined": return "undefined";
			case "string": return "string";
			case "number": return Number.isNaN(data) ? "nan" : "number";
			case "boolean": return "boolean";
			case "function": return "function";
			case "bigint": return "bigint";
			case "symbol": return "symbol";
			case "object": return Array.isArray(data) ? "array" : data === null ? "null" : data.then && typeof data.then == "function" && data.catch && typeof data.catch == "function" ? "promise" : typeof Map < "u" && data instanceof Map ? "map" : typeof Set < "u" && data instanceof Set ? "set" : typeof Date < "u" && data instanceof Date ? "date" : typeof File < "u" && data instanceof File ? "file" : "object";
			default: throw new Error(`Unknown data type: ${t}`);
		}
	};
	var propertyKeyTypes = /* @__PURE__ */ new Set([
		"string",
		"number",
		"symbol"
	]);
	var primitiveTypes = /* @__PURE__ */ new Set([
		"string",
		"number",
		"bigint",
		"boolean",
		"symbol",
		"undefined"
	]);
	function escapeRegex(str) {
		return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	}
	function clone(inst, def, params) {
		let cl = new inst._zod.constr(def ?? inst._zod.def);
		return (!def || params?.parent) && (cl._zod.parent = inst), cl;
	}
	function normalizeParams(_params) {
		let params = _params;
		if (!params) return {};
		if (typeof params == "string") return { error: () => params };
		if (params?.message !== void 0) {
			if (params?.error !== void 0) throw new Error("Cannot specify both `message` and `error` params");
			params.error = params.message;
		}
		return delete params.message, typeof params.error == "string" ? {
			...params,
			error: () => params.error
		} : params;
	}
	function createTransparentProxy(getter) {
		let target;
		return new Proxy({}, {
			get(_, prop, receiver) {
				return target ?? (target = getter()), Reflect.get(target, prop, receiver);
			},
			set(_, prop, value, receiver) {
				return target ?? (target = getter()), Reflect.set(target, prop, value, receiver);
			},
			has(_, prop) {
				return target ?? (target = getter()), Reflect.has(target, prop);
			},
			deleteProperty(_, prop) {
				return target ?? (target = getter()), Reflect.deleteProperty(target, prop);
			},
			ownKeys(_) {
				return target ?? (target = getter()), Reflect.ownKeys(target);
			},
			getOwnPropertyDescriptor(_, prop) {
				return target ?? (target = getter()), Reflect.getOwnPropertyDescriptor(target, prop);
			},
			defineProperty(_, prop, descriptor) {
				return target ?? (target = getter()), Reflect.defineProperty(target, prop, descriptor);
			}
		});
	}
	function stringifyPrimitive(value) {
		return typeof value == "bigint" ? value.toString() + "n" : typeof value == "string" ? `"${value}"` : `${value}`;
	}
	function optionalKeys(shape) {
		return Object.keys(shape).filter((k) => shape[k]._zod.optin === "optional" && shape[k]._zod.optout === "optional");
	}
	var NUMBER_FORMAT_RANGES = {
		safeint: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
		int32: [-2147483648, 2147483647],
		uint32: [0, 4294967295],
		float32: [-34028234663852886e22, 34028234663852886e22],
		float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
	};
	var BIGINT_FORMAT_RANGES = {
		int64: [BigInt("-9223372036854775808"), BigInt("9223372036854775807")],
		uint64: [BigInt(0), BigInt("18446744073709551615")]
	};
	function pick(schema, mask) {
		let currDef = schema._zod.def;
		return clone(schema, mergeDefs(schema._zod.def, {
			get shape() {
				let newShape = {};
				for (let key in mask) {
					if (!(key in currDef.shape)) throw new Error(`Unrecognized key: "${key}"`);
					mask[key] && (newShape[key] = currDef.shape[key]);
				}
				return assignProp(this, "shape", newShape), newShape;
			},
			checks: []
		}));
	}
	function omit(schema, mask) {
		let currDef = schema._zod.def;
		return clone(schema, mergeDefs(schema._zod.def, {
			get shape() {
				let newShape = { ...schema._zod.def.shape };
				for (let key in mask) {
					if (!(key in currDef.shape)) throw new Error(`Unrecognized key: "${key}"`);
					mask[key] && delete newShape[key];
				}
				return assignProp(this, "shape", newShape), newShape;
			},
			checks: []
		}));
	}
	function extend(schema, shape) {
		if (!isPlainObject(shape)) throw new Error("Invalid input to extend: expected a plain object");
		let checks = schema._zod.def.checks;
		if (checks && checks.length > 0) throw new Error("Object schemas containing refinements cannot be extended. Use `.safeExtend()` instead.");
		return clone(schema, mergeDefs(schema._zod.def, {
			get shape() {
				let _shape = {
					...schema._zod.def.shape,
					...shape
				};
				return assignProp(this, "shape", _shape), _shape;
			},
			checks: []
		}));
	}
	function safeExtend(schema, shape) {
		if (!isPlainObject(shape)) throw new Error("Invalid input to safeExtend: expected a plain object");
		return clone(schema, {
			...schema._zod.def,
			get shape() {
				let _shape = {
					...schema._zod.def.shape,
					...shape
				};
				return assignProp(this, "shape", _shape), _shape;
			},
			checks: schema._zod.def.checks
		});
	}
	function merge(a, b) {
		return clone(a, mergeDefs(a._zod.def, {
			get shape() {
				let _shape = {
					...a._zod.def.shape,
					...b._zod.def.shape
				};
				return assignProp(this, "shape", _shape), _shape;
			},
			get catchall() {
				return b._zod.def.catchall;
			},
			checks: []
		}));
	}
	function partial(Class2, schema, mask) {
		return clone(schema, mergeDefs(schema._zod.def, {
			get shape() {
				let oldShape = schema._zod.def.shape, shape = { ...oldShape };
				if (mask) for (let key in mask) {
					if (!(key in oldShape)) throw new Error(`Unrecognized key: "${key}"`);
					mask[key] && (shape[key] = Class2 ? new Class2({
						type: "optional",
						innerType: oldShape[key]
					}) : oldShape[key]);
				}
				else for (let key in oldShape) shape[key] = Class2 ? new Class2({
					type: "optional",
					innerType: oldShape[key]
				}) : oldShape[key];
				return assignProp(this, "shape", shape), shape;
			},
			checks: []
		}));
	}
	function required(Class2, schema, mask) {
		return clone(schema, mergeDefs(schema._zod.def, {
			get shape() {
				let oldShape = schema._zod.def.shape, shape = { ...oldShape };
				if (mask) for (let key in mask) {
					if (!(key in shape)) throw new Error(`Unrecognized key: "${key}"`);
					mask[key] && (shape[key] = new Class2({
						type: "nonoptional",
						innerType: oldShape[key]
					}));
				}
				else for (let key in oldShape) shape[key] = new Class2({
					type: "nonoptional",
					innerType: oldShape[key]
				});
				return assignProp(this, "shape", shape), shape;
			},
			checks: []
		}));
	}
	function aborted(x, startIndex = 0) {
		if (x.aborted === !0) return !0;
		for (let i = startIndex; i < x.issues.length; i++) if (x.issues[i]?.continue !== !0) return !0;
		return !1;
	}
	function prefixIssues(path3, issues) {
		return issues.map((iss) => {
			var _a;
			return (_a = iss).path ?? (_a.path = []), iss.path.unshift(path3), iss;
		});
	}
	function unwrapMessage(message) {
		return typeof message == "string" ? message : message?.message;
	}
	function finalizeIssue(iss, ctx, config2) {
		let full = {
			...iss,
			path: iss.path ?? []
		};
		if (!iss.message) full.message = unwrapMessage(iss.inst?._zod.def?.error?.(iss)) ?? unwrapMessage(ctx?.error?.(iss)) ?? unwrapMessage(config2.customError?.(iss)) ?? unwrapMessage(config2.localeError?.(iss)) ?? "Invalid input";
		return delete full.inst, delete full.continue, ctx?.reportInput || delete full.input, full;
	}
	function getSizableOrigin(input) {
		return input instanceof Set ? "set" : input instanceof Map ? "map" : input instanceof File ? "file" : "unknown";
	}
	function getLengthableOrigin(input) {
		return Array.isArray(input) ? "array" : typeof input == "string" ? "string" : "unknown";
	}
	function issue(...args) {
		let [iss, input, inst] = args;
		return typeof iss == "string" ? {
			message: iss,
			code: "custom",
			input,
			inst
		} : { ...iss };
	}
	function cleanEnum(obj) {
		return Object.entries(obj).filter(([k, _]) => Number.isNaN(Number.parseInt(k, 10))).map((el) => el[1]);
	}
	function base64ToUint8Array(base642) {
		let binaryString = atob(base642), bytes = new Uint8Array(binaryString.length);
		for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
		return bytes;
	}
	function uint8ArrayToBase64(bytes) {
		let binaryString = "";
		for (let i = 0; i < bytes.length; i++) binaryString += String.fromCharCode(bytes[i]);
		return btoa(binaryString);
	}
	function base64urlToUint8Array(base64url2) {
		let base642 = base64url2.replace(/-/g, "+").replace(/_/g, "/");
		return base64ToUint8Array(base642 + "=".repeat((4 - base642.length % 4) % 4));
	}
	function uint8ArrayToBase64url(bytes) {
		return uint8ArrayToBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
	}
	function hexToUint8Array(hex) {
		let cleanHex = hex.replace(/^0x/, "");
		if (cleanHex.length % 2 !== 0) throw new Error("Invalid hex string length");
		let bytes = new Uint8Array(cleanHex.length / 2);
		for (let i = 0; i < cleanHex.length; i += 2) bytes[i / 2] = Number.parseInt(cleanHex.slice(i, i + 2), 16);
		return bytes;
	}
	function uint8ArrayToHex(bytes) {
		return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
	}
	var Class = class {
		constructor(..._args) {}
	};
	var initializer = (inst, def) => {
		inst.name = "$ZodError", Object.defineProperty(inst, "_zod", {
			value: inst._zod,
			enumerable: !1
		}), Object.defineProperty(inst, "issues", {
			value: def,
			enumerable: !1
		}), inst.message = JSON.stringify(def, jsonStringifyReplacer, 2), Object.defineProperty(inst, "toString", {
			value: () => inst.message,
			enumerable: !1
		});
	};
	var $ZodError = $constructor("$ZodError", initializer);
	var $ZodRealError = $constructor("$ZodError", initializer, { Parent: Error });
	function flattenError(error, mapper = (issue2) => issue2.message) {
		let fieldErrors = {}, formErrors = [];
		for (let sub of error.issues) sub.path.length > 0 ? (fieldErrors[sub.path[0]] = fieldErrors[sub.path[0]] || [], fieldErrors[sub.path[0]].push(mapper(sub))) : formErrors.push(mapper(sub));
		return {
			formErrors,
			fieldErrors
		};
	}
	function formatError(error, _mapper) {
		let mapper = _mapper || function(issue2) {
			return issue2.message;
		}, fieldErrors = { _errors: [] }, processError = (error2) => {
			for (let issue2 of error2.issues) if (issue2.code === "invalid_union" && issue2.errors.length) issue2.errors.map((issues) => processError({ issues }));
			else if (issue2.code === "invalid_key") processError({ issues: issue2.issues });
			else if (issue2.code === "invalid_element") processError({ issues: issue2.issues });
			else if (issue2.path.length === 0) fieldErrors._errors.push(mapper(issue2));
			else {
				let curr = fieldErrors, i = 0;
				for (; i < issue2.path.length;) {
					let el = issue2.path[i];
					i === issue2.path.length - 1 ? (curr[el] = curr[el] || { _errors: [] }, curr[el]._errors.push(mapper(issue2))) : curr[el] = curr[el] || { _errors: [] }, curr = curr[el], i++;
				}
			}
		};
		return processError(error), fieldErrors;
	}
	var _parse = (_Err) => (schema, value, _ctx, _params) => {
		let ctx = _ctx ? Object.assign(_ctx, { async: !1 }) : { async: !1 }, result = schema._zod.run({
			value,
			issues: []
		}, ctx);
		if (result instanceof Promise) throw new $ZodAsyncError();
		if (result.issues.length) {
			let e = new ((_params?.Err) ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
			throw captureStackTrace(e, _params?.callee), e;
		}
		return result.value;
	};
	var _parseAsync = (_Err) => async (schema, value, _ctx, params) => {
		let ctx = _ctx ? Object.assign(_ctx, { async: !0 }) : { async: !0 }, result = schema._zod.run({
			value,
			issues: []
		}, ctx);
		if (result instanceof Promise && (result = await result), result.issues.length) {
			let e = new ((params?.Err) ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
			throw captureStackTrace(e, params?.callee), e;
		}
		return result.value;
	};
	var _safeParse = (_Err) => (schema, value, _ctx) => {
		let ctx = _ctx ? {
			..._ctx,
			async: !1
		} : { async: !1 }, result = schema._zod.run({
			value,
			issues: []
		}, ctx);
		if (result instanceof Promise) throw new $ZodAsyncError();
		return result.issues.length ? {
			success: !1,
			error: new (_Err ?? $ZodError)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
		} : {
			success: !0,
			data: result.value
		};
	};
	var safeParse = _safeParse($ZodRealError);
	var _safeParseAsync = (_Err) => async (schema, value, _ctx) => {
		let ctx = _ctx ? Object.assign(_ctx, { async: !0 }) : { async: !0 }, result = schema._zod.run({
			value,
			issues: []
		}, ctx);
		return result instanceof Promise && (result = await result), result.issues.length ? {
			success: !1,
			error: new _Err(result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
		} : {
			success: !0,
			data: result.value
		};
	};
	var safeParseAsync = _safeParseAsync($ZodRealError);
	var _encode = (_Err) => (schema, value, _ctx) => {
		let ctx = _ctx ? Object.assign(_ctx, { direction: "backward" }) : { direction: "backward" };
		return _parse(_Err)(schema, value, ctx);
	};
	var _decode = (_Err) => (schema, value, _ctx) => _parse(_Err)(schema, value, _ctx);
	var _encodeAsync = (_Err) => async (schema, value, _ctx) => {
		let ctx = _ctx ? Object.assign(_ctx, { direction: "backward" }) : { direction: "backward" };
		return _parseAsync(_Err)(schema, value, ctx);
	};
	var _decodeAsync = (_Err) => async (schema, value, _ctx) => _parseAsync(_Err)(schema, value, _ctx);
	var _safeEncode = (_Err) => (schema, value, _ctx) => {
		let ctx = _ctx ? Object.assign(_ctx, { direction: "backward" }) : { direction: "backward" };
		return _safeParse(_Err)(schema, value, ctx);
	};
	var _safeDecode = (_Err) => (schema, value, _ctx) => _safeParse(_Err)(schema, value, _ctx);
	var _safeEncodeAsync = (_Err) => async (schema, value, _ctx) => {
		let ctx = _ctx ? Object.assign(_ctx, { direction: "backward" }) : { direction: "backward" };
		return _safeParseAsync(_Err)(schema, value, ctx);
	};
	var _safeDecodeAsync = (_Err) => async (schema, value, _ctx) => _safeParseAsync(_Err)(schema, value, _ctx);
	var cuid = /^[cC][^\s-]{8,}$/;
	var cuid2 = /^[0-9a-z]+$/;
	var ulid = /^[0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{26}$/;
	var xid = /^[0-9a-vA-V]{20}$/;
	var ksuid = /^[A-Za-z0-9]{27}$/;
	var nanoid = /^[a-zA-Z0-9_-]{21}$/;
	var duration = /^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/;
	var guid = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/;
	var uuid = (version2) => version2 ? new RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${version2}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`) : /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/;
	var email = /^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-\.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/;
	var _emoji = "^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$";
	function emoji() {
		return new RegExp(_emoji, "u");
	}
	var ipv4 = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
	var ipv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/;
	var cidrv4 = /^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/;
	var cidrv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|::|([0-9a-fA-F]{1,4})?::([0-9a-fA-F]{1,4}:?){0,6})\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
	var base64 = /^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/;
	var base64url = /^[A-Za-z0-9_-]*$/;
	var hostname = /^(?=.{1,253}\.?$)[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[-0-9a-zA-Z]{0,61}[0-9a-zA-Z])?)*\.?$/;
	var e164 = /^\+(?:[0-9]){6,14}[0-9]$/;
	var dateSource = "(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))";
	var date = new RegExp(`^${dateSource}$`);
	function timeSource(args) {
		let hhmm = "(?:[01]\\d|2[0-3]):[0-5]\\d";
		return typeof args.precision == "number" ? args.precision === -1 ? `${hhmm}` : args.precision === 0 ? `${hhmm}:[0-5]\\d` : `${hhmm}:[0-5]\\d\\.\\d{${args.precision}}` : `${hhmm}(?::[0-5]\\d(?:\\.\\d+)?)?`;
	}
	function time(args) {
		return new RegExp(`^${timeSource(args)}$`);
	}
	function datetime(args) {
		let time3 = timeSource({ precision: args.precision }), opts = ["Z"];
		args.local && opts.push(""), args.offset && opts.push("([+-](?:[01]\\d|2[0-3]):[0-5]\\d)");
		let timeRegex = `${time3}(?:${opts.join("|")})`;
		return new RegExp(`^${dateSource}T(?:${timeRegex})$`);
	}
	var string = (params) => {
		let regex = params ? `[\\s\\S]{${params?.minimum ?? 0},${params?.maximum ?? ""}}` : "[\\s\\S]*";
		return new RegExp(`^${regex}$`);
	};
	var integer = /^-?\d+$/;
	var number = /^-?\d+(?:\.\d+)?/;
	var boolean = /^(?:true|false)$/i;
	var lowercase = /^[^A-Z]*$/;
	var uppercase = /^[^a-z]*$/;
	var $ZodCheck = $constructor("$ZodCheck", (inst, def) => {
		var _a;
		inst._zod ?? (inst._zod = {}), inst._zod.def = def, (_a = inst._zod).onattach ?? (_a.onattach = []);
	});
	var numericOriginMap = {
		number: "number",
		bigint: "bigint",
		object: "date"
	};
	var $ZodCheckLessThan = $constructor("$ZodCheckLessThan", (inst, def) => {
		$ZodCheck.init(inst, def);
		let origin = numericOriginMap[typeof def.value];
		inst._zod.onattach.push((inst2) => {
			let bag = inst2._zod.bag, curr = (def.inclusive ? bag.maximum : bag.exclusiveMaximum) ?? Number.POSITIVE_INFINITY;
			def.value < curr && (def.inclusive ? bag.maximum = def.value : bag.exclusiveMaximum = def.value);
		}), inst._zod.check = (payload) => {
			(def.inclusive ? payload.value <= def.value : payload.value < def.value) || payload.issues.push({
				origin,
				code: "too_big",
				maximum: def.value,
				input: payload.value,
				inclusive: def.inclusive,
				inst,
				continue: !def.abort
			});
		};
	});
	var $ZodCheckGreaterThan = $constructor("$ZodCheckGreaterThan", (inst, def) => {
		$ZodCheck.init(inst, def);
		let origin = numericOriginMap[typeof def.value];
		inst._zod.onattach.push((inst2) => {
			let bag = inst2._zod.bag, curr = (def.inclusive ? bag.minimum : bag.exclusiveMinimum) ?? Number.NEGATIVE_INFINITY;
			def.value > curr && (def.inclusive ? bag.minimum = def.value : bag.exclusiveMinimum = def.value);
		}), inst._zod.check = (payload) => {
			(def.inclusive ? payload.value >= def.value : payload.value > def.value) || payload.issues.push({
				origin,
				code: "too_small",
				minimum: def.value,
				input: payload.value,
				inclusive: def.inclusive,
				inst,
				continue: !def.abort
			});
		};
	});
	var $ZodCheckMultipleOf = $constructor("$ZodCheckMultipleOf", (inst, def) => {
		$ZodCheck.init(inst, def), inst._zod.onattach.push((inst2) => {
			var _a;
			(_a = inst2._zod.bag).multipleOf ?? (_a.multipleOf = def.value);
		}), inst._zod.check = (payload) => {
			if (typeof payload.value != typeof def.value) throw new Error("Cannot mix number and bigint in multiple_of check.");
			(typeof payload.value == "bigint" ? payload.value % def.value === BigInt(0) : floatSafeRemainder(payload.value, def.value) === 0) || payload.issues.push({
				origin: typeof payload.value,
				code: "not_multiple_of",
				divisor: def.value,
				input: payload.value,
				inst,
				continue: !def.abort
			});
		};
	});
	var $ZodCheckNumberFormat = $constructor("$ZodCheckNumberFormat", (inst, def) => {
		$ZodCheck.init(inst, def), def.format = def.format || "float64";
		let isInt = def.format?.includes("int"), origin = isInt ? "int" : "number", [minimum, maximum] = NUMBER_FORMAT_RANGES[def.format];
		inst._zod.onattach.push((inst2) => {
			let bag = inst2._zod.bag;
			bag.format = def.format, bag.minimum = minimum, bag.maximum = maximum, isInt && (bag.pattern = integer);
		}), inst._zod.check = (payload) => {
			let input = payload.value;
			if (isInt) {
				if (!Number.isInteger(input)) {
					payload.issues.push({
						expected: origin,
						format: def.format,
						code: "invalid_type",
						continue: !1,
						input,
						inst
					});
					return;
				}
				if (!Number.isSafeInteger(input)) {
					input > 0 ? payload.issues.push({
						input,
						code: "too_big",
						maximum: Number.MAX_SAFE_INTEGER,
						note: "Integers must be within the safe integer range.",
						inst,
						origin,
						continue: !def.abort
					}) : payload.issues.push({
						input,
						code: "too_small",
						minimum: Number.MIN_SAFE_INTEGER,
						note: "Integers must be within the safe integer range.",
						inst,
						origin,
						continue: !def.abort
					});
					return;
				}
			}
			input < minimum && payload.issues.push({
				origin: "number",
				input,
				code: "too_small",
				minimum,
				inclusive: !0,
				inst,
				continue: !def.abort
			}), input > maximum && payload.issues.push({
				origin: "number",
				input,
				code: "too_big",
				maximum,
				inst
			});
		};
	});
	var $ZodCheckMaxLength = $constructor("$ZodCheckMaxLength", (inst, def) => {
		var _a;
		$ZodCheck.init(inst, def), (_a = inst._zod.def).when ?? (_a.when = (payload) => {
			let val = payload.value;
			return !nullish(val) && val.length !== void 0;
		}), inst._zod.onattach.push((inst2) => {
			let curr = inst2._zod.bag.maximum ?? Number.POSITIVE_INFINITY;
			def.maximum < curr && (inst2._zod.bag.maximum = def.maximum);
		}), inst._zod.check = (payload) => {
			let input = payload.value;
			if (input.length <= def.maximum) return;
			let origin = getLengthableOrigin(input);
			payload.issues.push({
				origin,
				code: "too_big",
				maximum: def.maximum,
				inclusive: !0,
				input,
				inst,
				continue: !def.abort
			});
		};
	});
	var $ZodCheckMinLength = $constructor("$ZodCheckMinLength", (inst, def) => {
		var _a;
		$ZodCheck.init(inst, def), (_a = inst._zod.def).when ?? (_a.when = (payload) => {
			let val = payload.value;
			return !nullish(val) && val.length !== void 0;
		}), inst._zod.onattach.push((inst2) => {
			let curr = inst2._zod.bag.minimum ?? Number.NEGATIVE_INFINITY;
			def.minimum > curr && (inst2._zod.bag.minimum = def.minimum);
		}), inst._zod.check = (payload) => {
			let input = payload.value;
			if (input.length >= def.minimum) return;
			let origin = getLengthableOrigin(input);
			payload.issues.push({
				origin,
				code: "too_small",
				minimum: def.minimum,
				inclusive: !0,
				input,
				inst,
				continue: !def.abort
			});
		};
	});
	var $ZodCheckLengthEquals = $constructor("$ZodCheckLengthEquals", (inst, def) => {
		var _a;
		$ZodCheck.init(inst, def), (_a = inst._zod.def).when ?? (_a.when = (payload) => {
			let val = payload.value;
			return !nullish(val) && val.length !== void 0;
		}), inst._zod.onattach.push((inst2) => {
			let bag = inst2._zod.bag;
			bag.minimum = def.length, bag.maximum = def.length, bag.length = def.length;
		}), inst._zod.check = (payload) => {
			let input = payload.value, length = input.length;
			if (length === def.length) return;
			let origin = getLengthableOrigin(input), tooBig = length > def.length;
			payload.issues.push({
				origin,
				...tooBig ? {
					code: "too_big",
					maximum: def.length
				} : {
					code: "too_small",
					minimum: def.length
				},
				inclusive: !0,
				exact: !0,
				input: payload.value,
				inst,
				continue: !def.abort
			});
		};
	});
	var $ZodCheckStringFormat = $constructor("$ZodCheckStringFormat", (inst, def) => {
		var _a, _b;
		$ZodCheck.init(inst, def), inst._zod.onattach.push((inst2) => {
			let bag = inst2._zod.bag;
			bag.format = def.format, def.pattern && (bag.patterns ?? (bag.patterns = /* @__PURE__ */ new Set()), bag.patterns.add(def.pattern));
		}), def.pattern ? (_a = inst._zod).check ?? (_a.check = (payload) => {
			def.pattern.lastIndex = 0, !def.pattern.test(payload.value) && payload.issues.push({
				origin: "string",
				code: "invalid_format",
				format: def.format,
				input: payload.value,
				...def.pattern ? { pattern: def.pattern.toString() } : {},
				inst,
				continue: !def.abort
			});
		}) : (_b = inst._zod).check ?? (_b.check = () => {});
	});
	var $ZodCheckRegex = $constructor("$ZodCheckRegex", (inst, def) => {
		$ZodCheckStringFormat.init(inst, def), inst._zod.check = (payload) => {
			def.pattern.lastIndex = 0, !def.pattern.test(payload.value) && payload.issues.push({
				origin: "string",
				code: "invalid_format",
				format: "regex",
				input: payload.value,
				pattern: def.pattern.toString(),
				inst,
				continue: !def.abort
			});
		};
	});
	var $ZodCheckLowerCase = $constructor("$ZodCheckLowerCase", (inst, def) => {
		def.pattern ?? (def.pattern = lowercase), $ZodCheckStringFormat.init(inst, def);
	});
	var $ZodCheckUpperCase = $constructor("$ZodCheckUpperCase", (inst, def) => {
		def.pattern ?? (def.pattern = uppercase), $ZodCheckStringFormat.init(inst, def);
	});
	var $ZodCheckIncludes = $constructor("$ZodCheckIncludes", (inst, def) => {
		$ZodCheck.init(inst, def);
		let escapedRegex = escapeRegex(def.includes), pattern = new RegExp(typeof def.position == "number" ? `^.{${def.position}}${escapedRegex}` : escapedRegex);
		def.pattern = pattern, inst._zod.onattach.push((inst2) => {
			let bag = inst2._zod.bag;
			bag.patterns ?? (bag.patterns = /* @__PURE__ */ new Set()), bag.patterns.add(pattern);
		}), inst._zod.check = (payload) => {
			payload.value.includes(def.includes, def.position) || payload.issues.push({
				origin: "string",
				code: "invalid_format",
				format: "includes",
				includes: def.includes,
				input: payload.value,
				inst,
				continue: !def.abort
			});
		};
	});
	var $ZodCheckStartsWith = $constructor("$ZodCheckStartsWith", (inst, def) => {
		$ZodCheck.init(inst, def);
		let pattern = new RegExp(`^${escapeRegex(def.prefix)}.*`);
		def.pattern ?? (def.pattern = pattern), inst._zod.onattach.push((inst2) => {
			let bag = inst2._zod.bag;
			bag.patterns ?? (bag.patterns = /* @__PURE__ */ new Set()), bag.patterns.add(pattern);
		}), inst._zod.check = (payload) => {
			payload.value.startsWith(def.prefix) || payload.issues.push({
				origin: "string",
				code: "invalid_format",
				format: "starts_with",
				prefix: def.prefix,
				input: payload.value,
				inst,
				continue: !def.abort
			});
		};
	});
	var $ZodCheckEndsWith = $constructor("$ZodCheckEndsWith", (inst, def) => {
		$ZodCheck.init(inst, def);
		let pattern = new RegExp(`.*${escapeRegex(def.suffix)}$`);
		def.pattern ?? (def.pattern = pattern), inst._zod.onattach.push((inst2) => {
			let bag = inst2._zod.bag;
			bag.patterns ?? (bag.patterns = /* @__PURE__ */ new Set()), bag.patterns.add(pattern);
		}), inst._zod.check = (payload) => {
			payload.value.endsWith(def.suffix) || payload.issues.push({
				origin: "string",
				code: "invalid_format",
				format: "ends_with",
				suffix: def.suffix,
				input: payload.value,
				inst,
				continue: !def.abort
			});
		};
	});
	var $ZodCheckOverwrite = $constructor("$ZodCheckOverwrite", (inst, def) => {
		$ZodCheck.init(inst, def), inst._zod.check = (payload) => {
			payload.value = def.tx(payload.value);
		};
	});
	var Doc = class {
		constructor(args = []) {
			this.content = [], this.indent = 0, this && (this.args = args);
		}
		indented(fn) {
			this.indent += 1, fn(this), this.indent -= 1;
		}
		write(arg) {
			if (typeof arg == "function") {
				arg(this, { execution: "sync" }), arg(this, { execution: "async" });
				return;
			}
			let lines = arg.split(`
`).filter((x) => x), minIndent = Math.min(...lines.map((x) => x.length - x.trimStart().length)), dedented = lines.map((x) => x.slice(minIndent)).map((x) => " ".repeat(this.indent * 2) + x);
			for (let line of dedented) this.content.push(line);
		}
		compile() {
			let F = Function, args = this?.args, lines = [...(this?.content ?? [""]).map((x) => `  ${x}`)];
			return new F(...args, lines.join(`
`));
		}
	};
	var version = {
		major: 4,
		minor: 1,
		patch: 11
	};
	var $ZodType = $constructor("$ZodType", (inst, def) => {
		var _a;
		inst ?? (inst = {}), inst._zod.def = def, inst._zod.bag = inst._zod.bag || {}, inst._zod.version = version;
		let checks = [...inst._zod.def.checks ?? []];
		inst._zod.traits.has("$ZodCheck") && checks.unshift(inst);
		for (let ch of checks) for (let fn of ch._zod.onattach) fn(inst);
		if (checks.length === 0) (_a = inst._zod).deferred ?? (_a.deferred = []), inst._zod.deferred?.push(() => {
			inst._zod.run = inst._zod.parse;
		});
		else {
			let runChecks = (payload, checks2, ctx) => {
				let isAborted = aborted(payload), asyncResult;
				for (let ch of checks2) {
					if (ch._zod.def.when) {
						if (!ch._zod.def.when(payload)) continue;
					} else if (isAborted) continue;
					let currLen = payload.issues.length, _ = ch._zod.check(payload);
					if (_ instanceof Promise && ctx?.async === !1) throw new $ZodAsyncError();
					if (asyncResult || _ instanceof Promise) asyncResult = (asyncResult ?? Promise.resolve()).then(async () => {
						await _, payload.issues.length !== currLen && (isAborted || (isAborted = aborted(payload, currLen)));
					});
					else {
						if (payload.issues.length === currLen) continue;
						isAborted || (isAborted = aborted(payload, currLen));
					}
				}
				return asyncResult ? asyncResult.then(() => payload) : payload;
			}, handleCanaryResult = (canary, payload, ctx) => {
				if (aborted(canary)) return canary.aborted = !0, canary;
				let checkResult = runChecks(payload, checks, ctx);
				if (checkResult instanceof Promise) {
					if (ctx.async === !1) throw new $ZodAsyncError();
					return checkResult.then((checkResult2) => inst._zod.parse(checkResult2, ctx));
				}
				return inst._zod.parse(checkResult, ctx);
			};
			inst._zod.run = (payload, ctx) => {
				if (ctx.skipChecks) return inst._zod.parse(payload, ctx);
				if (ctx.direction === "backward") {
					let canary = inst._zod.parse({
						value: payload.value,
						issues: []
					}, {
						...ctx,
						skipChecks: !0
					});
					return canary instanceof Promise ? canary.then((canary2) => handleCanaryResult(canary2, payload, ctx)) : handleCanaryResult(canary, payload, ctx);
				}
				let result = inst._zod.parse(payload, ctx);
				if (result instanceof Promise) {
					if (ctx.async === !1) throw new $ZodAsyncError();
					return result.then((result2) => runChecks(result2, checks, ctx));
				}
				return runChecks(result, checks, ctx);
			};
		}
		inst["~standard"] = {
			validate: (value) => {
				try {
					let r = safeParse(inst, value);
					return r.success ? { value: r.data } : { issues: r.error?.issues };
				} catch {
					return safeParseAsync(inst, value).then((r) => r.success ? { value: r.data } : { issues: r.error?.issues });
				}
			},
			vendor: "zod",
			version: 1
		};
	});
	var $ZodString = $constructor("$ZodString", (inst, def) => {
		$ZodType.init(inst, def), inst._zod.pattern = [...inst?._zod.bag?.patterns ?? []].pop() ?? string(inst._zod.bag), inst._zod.parse = (payload, _) => {
			if (def.coerce) try {
				payload.value = String(payload.value);
			} catch {}
			return typeof payload.value == "string" || payload.issues.push({
				expected: "string",
				code: "invalid_type",
				input: payload.value,
				inst
			}), payload;
		};
	});
	var $ZodStringFormat = $constructor("$ZodStringFormat", (inst, def) => {
		$ZodCheckStringFormat.init(inst, def), $ZodString.init(inst, def);
	});
	var $ZodGUID = $constructor("$ZodGUID", (inst, def) => {
		def.pattern ?? (def.pattern = guid), $ZodStringFormat.init(inst, def);
	});
	var $ZodUUID = $constructor("$ZodUUID", (inst, def) => {
		if (def.version) {
			let v = {
				v1: 1,
				v2: 2,
				v3: 3,
				v4: 4,
				v5: 5,
				v6: 6,
				v7: 7,
				v8: 8
			}[def.version];
			if (v === void 0) throw new Error(`Invalid UUID version: "${def.version}"`);
			def.pattern ?? (def.pattern = uuid(v));
		} else def.pattern ?? (def.pattern = uuid());
		$ZodStringFormat.init(inst, def);
	});
	var $ZodEmail = $constructor("$ZodEmail", (inst, def) => {
		def.pattern ?? (def.pattern = email), $ZodStringFormat.init(inst, def);
	});
	var $ZodURL = $constructor("$ZodURL", (inst, def) => {
		$ZodStringFormat.init(inst, def), inst._zod.check = (payload) => {
			try {
				let trimmed = payload.value.trim(), url = new URL(trimmed);
				def.hostname && (def.hostname.lastIndex = 0, def.hostname.test(url.hostname) || payload.issues.push({
					code: "invalid_format",
					format: "url",
					note: "Invalid hostname",
					pattern: hostname.source,
					input: payload.value,
					inst,
					continue: !def.abort
				})), def.protocol && (def.protocol.lastIndex = 0, def.protocol.test(url.protocol.endsWith(":") ? url.protocol.slice(0, -1) : url.protocol) || payload.issues.push({
					code: "invalid_format",
					format: "url",
					note: "Invalid protocol",
					pattern: def.protocol.source,
					input: payload.value,
					inst,
					continue: !def.abort
				})), def.normalize ? payload.value = url.href : payload.value = trimmed;
				return;
			} catch {
				payload.issues.push({
					code: "invalid_format",
					format: "url",
					input: payload.value,
					inst,
					continue: !def.abort
				});
			}
		};
	});
	var $ZodEmoji = $constructor("$ZodEmoji", (inst, def) => {
		def.pattern ?? (def.pattern = emoji()), $ZodStringFormat.init(inst, def);
	});
	var $ZodNanoID = $constructor("$ZodNanoID", (inst, def) => {
		def.pattern ?? (def.pattern = nanoid), $ZodStringFormat.init(inst, def);
	});
	var $ZodCUID = $constructor("$ZodCUID", (inst, def) => {
		def.pattern ?? (def.pattern = cuid), $ZodStringFormat.init(inst, def);
	});
	var $ZodCUID2 = $constructor("$ZodCUID2", (inst, def) => {
		def.pattern ?? (def.pattern = cuid2), $ZodStringFormat.init(inst, def);
	});
	var $ZodULID = $constructor("$ZodULID", (inst, def) => {
		def.pattern ?? (def.pattern = ulid), $ZodStringFormat.init(inst, def);
	});
	var $ZodXID = $constructor("$ZodXID", (inst, def) => {
		def.pattern ?? (def.pattern = xid), $ZodStringFormat.init(inst, def);
	});
	var $ZodKSUID = $constructor("$ZodKSUID", (inst, def) => {
		def.pattern ?? (def.pattern = ksuid), $ZodStringFormat.init(inst, def);
	});
	var $ZodISODateTime = $constructor("$ZodISODateTime", (inst, def) => {
		def.pattern ?? (def.pattern = datetime(def)), $ZodStringFormat.init(inst, def);
	});
	var $ZodISODate = $constructor("$ZodISODate", (inst, def) => {
		def.pattern ?? (def.pattern = date), $ZodStringFormat.init(inst, def);
	});
	var $ZodISOTime = $constructor("$ZodISOTime", (inst, def) => {
		def.pattern ?? (def.pattern = time(def)), $ZodStringFormat.init(inst, def);
	});
	var $ZodISODuration = $constructor("$ZodISODuration", (inst, def) => {
		def.pattern ?? (def.pattern = duration), $ZodStringFormat.init(inst, def);
	});
	var $ZodIPv4 = $constructor("$ZodIPv4", (inst, def) => {
		def.pattern ?? (def.pattern = ipv4), $ZodStringFormat.init(inst, def), inst._zod.onattach.push((inst2) => {
			let bag = inst2._zod.bag;
			bag.format = "ipv4";
		});
	});
	var $ZodIPv6 = $constructor("$ZodIPv6", (inst, def) => {
		def.pattern ?? (def.pattern = ipv6), $ZodStringFormat.init(inst, def), inst._zod.onattach.push((inst2) => {
			let bag = inst2._zod.bag;
			bag.format = "ipv6";
		}), inst._zod.check = (payload) => {
			try {
				new URL(`http://[${payload.value}]`);
			} catch {
				payload.issues.push({
					code: "invalid_format",
					format: "ipv6",
					input: payload.value,
					inst,
					continue: !def.abort
				});
			}
		};
	});
	var $ZodCIDRv4 = $constructor("$ZodCIDRv4", (inst, def) => {
		def.pattern ?? (def.pattern = cidrv4), $ZodStringFormat.init(inst, def);
	});
	var $ZodCIDRv6 = $constructor("$ZodCIDRv6", (inst, def) => {
		def.pattern ?? (def.pattern = cidrv6), $ZodStringFormat.init(inst, def), inst._zod.check = (payload) => {
			let parts = payload.value.split("/");
			try {
				if (parts.length !== 2) throw new Error();
				let [address, prefix] = parts;
				if (!prefix) throw new Error();
				let prefixNum = Number(prefix);
				if (`${prefixNum}` !== prefix) throw new Error();
				if (prefixNum < 0 || prefixNum > 128) throw new Error();
				new URL(`http://[${address}]`);
			} catch {
				payload.issues.push({
					code: "invalid_format",
					format: "cidrv6",
					input: payload.value,
					inst,
					continue: !def.abort
				});
			}
		};
	});
	function isValidBase64(data) {
		if (data === "") return !0;
		if (data.length % 4 !== 0) return !1;
		try {
			return atob(data), !0;
		} catch {
			return !1;
		}
	}
	var $ZodBase64 = $constructor("$ZodBase64", (inst, def) => {
		def.pattern ?? (def.pattern = base64), $ZodStringFormat.init(inst, def), inst._zod.onattach.push((inst2) => {
			inst2._zod.bag.contentEncoding = "base64";
		}), inst._zod.check = (payload) => {
			isValidBase64(payload.value) || payload.issues.push({
				code: "invalid_format",
				format: "base64",
				input: payload.value,
				inst,
				continue: !def.abort
			});
		};
	});
	function isValidBase64URL(data) {
		if (!base64url.test(data)) return !1;
		let base642 = data.replace(/[-_]/g, (c) => c === "-" ? "+" : "/");
		return isValidBase64(base642.padEnd(Math.ceil(base642.length / 4) * 4, "="));
	}
	var $ZodBase64URL = $constructor("$ZodBase64URL", (inst, def) => {
		def.pattern ?? (def.pattern = base64url), $ZodStringFormat.init(inst, def), inst._zod.onattach.push((inst2) => {
			inst2._zod.bag.contentEncoding = "base64url";
		}), inst._zod.check = (payload) => {
			isValidBase64URL(payload.value) || payload.issues.push({
				code: "invalid_format",
				format: "base64url",
				input: payload.value,
				inst,
				continue: !def.abort
			});
		};
	});
	var $ZodE164 = $constructor("$ZodE164", (inst, def) => {
		def.pattern ?? (def.pattern = e164), $ZodStringFormat.init(inst, def);
	});
	function isValidJWT(token, algorithm = null) {
		try {
			let tokensParts = token.split(".");
			if (tokensParts.length !== 3) return !1;
			let [header] = tokensParts;
			if (!header) return !1;
			let parsedHeader = JSON.parse(atob(header));
			return !("typ" in parsedHeader && parsedHeader?.typ !== "JWT" || !parsedHeader.alg || algorithm && (!("alg" in parsedHeader) || parsedHeader.alg !== algorithm));
		} catch {
			return !1;
		}
	}
	var $ZodJWT = $constructor("$ZodJWT", (inst, def) => {
		$ZodStringFormat.init(inst, def), inst._zod.check = (payload) => {
			isValidJWT(payload.value, def.alg) || payload.issues.push({
				code: "invalid_format",
				format: "jwt",
				input: payload.value,
				inst,
				continue: !def.abort
			});
		};
	});
	var $ZodNumber = $constructor("$ZodNumber", (inst, def) => {
		$ZodType.init(inst, def), inst._zod.pattern = inst._zod.bag.pattern ?? number, inst._zod.parse = (payload, _ctx) => {
			if (def.coerce) try {
				payload.value = Number(payload.value);
			} catch {}
			let input = payload.value;
			if (typeof input == "number" && !Number.isNaN(input) && Number.isFinite(input)) return payload;
			let received = typeof input == "number" ? Number.isNaN(input) ? "NaN" : Number.isFinite(input) ? void 0 : "Infinity" : void 0;
			return payload.issues.push({
				expected: "number",
				code: "invalid_type",
				input,
				inst,
				...received ? { received } : {}
			}), payload;
		};
	});
	var $ZodNumberFormat = $constructor("$ZodNumber", (inst, def) => {
		$ZodCheckNumberFormat.init(inst, def), $ZodNumber.init(inst, def);
	});
	var $ZodBoolean = $constructor("$ZodBoolean", (inst, def) => {
		$ZodType.init(inst, def), inst._zod.pattern = boolean, inst._zod.parse = (payload, _ctx) => {
			if (def.coerce) try {
				payload.value = !!payload.value;
			} catch {}
			let input = payload.value;
			return typeof input == "boolean" || payload.issues.push({
				expected: "boolean",
				code: "invalid_type",
				input,
				inst
			}), payload;
		};
	});
	var $ZodUnknown = $constructor("$ZodUnknown", (inst, def) => {
		$ZodType.init(inst, def), inst._zod.parse = (payload) => payload;
	});
	var $ZodNever = $constructor("$ZodNever", (inst, def) => {
		$ZodType.init(inst, def), inst._zod.parse = (payload, _ctx) => (payload.issues.push({
			expected: "never",
			code: "invalid_type",
			input: payload.value,
			inst
		}), payload);
	});
	function handleArrayResult(result, final, index) {
		result.issues.length && final.issues.push(...prefixIssues(index, result.issues)), final.value[index] = result.value;
	}
	var $ZodArray = $constructor("$ZodArray", (inst, def) => {
		$ZodType.init(inst, def), inst._zod.parse = (payload, ctx) => {
			let input = payload.value;
			if (!Array.isArray(input)) return payload.issues.push({
				expected: "array",
				code: "invalid_type",
				input,
				inst
			}), payload;
			payload.value = Array(input.length);
			let proms = [];
			for (let i = 0; i < input.length; i++) {
				let item = input[i], result = def.element._zod.run({
					value: item,
					issues: []
				}, ctx);
				result instanceof Promise ? proms.push(result.then((result2) => handleArrayResult(result2, payload, i))) : handleArrayResult(result, payload, i);
			}
			return proms.length ? Promise.all(proms).then(() => payload) : payload;
		};
	});
	function handlePropertyResult(result, final, key, input) {
		result.issues.length && final.issues.push(...prefixIssues(key, result.issues)), result.value === void 0 ? key in input && (final.value[key] = void 0) : final.value[key] = result.value;
	}
	function normalizeDef(def) {
		let keys = Object.keys(def.shape);
		for (let k of keys) if (!def.shape?.[k]?._zod?.traits?.has("$ZodType")) throw new Error(`Invalid element at key "${k}": expected a Zod schema`);
		let okeys = optionalKeys(def.shape);
		return {
			...def,
			keys,
			keySet: new Set(keys),
			numKeys: keys.length,
			optionalKeys: new Set(okeys)
		};
	}
	function handleCatchall(proms, input, payload, ctx, def, inst) {
		let unrecognized = [], keySet = def.keySet, _catchall = def.catchall._zod, t = _catchall.def.type;
		for (let key of Object.keys(input)) {
			if (keySet.has(key)) continue;
			if (t === "never") {
				unrecognized.push(key);
				continue;
			}
			let r = _catchall.run({
				value: input[key],
				issues: []
			}, ctx);
			r instanceof Promise ? proms.push(r.then((r2) => handlePropertyResult(r2, payload, key, input))) : handlePropertyResult(r, payload, key, input);
		}
		return unrecognized.length && payload.issues.push({
			code: "unrecognized_keys",
			keys: unrecognized,
			input,
			inst
		}), proms.length ? Promise.all(proms).then(() => payload) : payload;
	}
	var $ZodObject = $constructor("$ZodObject", (inst, def) => {
		if ($ZodType.init(inst, def), !Object.getOwnPropertyDescriptor(def, "shape")?.get) {
			let sh = def.shape;
			Object.defineProperty(def, "shape", { get: () => {
				let newSh = { ...sh };
				return Object.defineProperty(def, "shape", { value: newSh }), newSh;
			} });
		}
		let _normalized = cached(() => normalizeDef(def));
		defineLazy(inst._zod, "propValues", () => {
			let shape = def.shape, propValues = {};
			for (let key in shape) {
				let field = shape[key]._zod;
				if (field.values) {
					propValues[key] ?? (propValues[key] = /* @__PURE__ */ new Set());
					for (let v of field.values) propValues[key].add(v);
				}
			}
			return propValues;
		});
		let isObject2 = isObject, catchall = def.catchall, value;
		inst._zod.parse = (payload, ctx) => {
			value ?? (value = _normalized.value);
			let input = payload.value;
			if (!isObject2(input)) return payload.issues.push({
				expected: "object",
				code: "invalid_type",
				input,
				inst
			}), payload;
			payload.value = {};
			let proms = [], shape = value.shape;
			for (let key of value.keys) {
				let r = shape[key]._zod.run({
					value: input[key],
					issues: []
				}, ctx);
				r instanceof Promise ? proms.push(r.then((r2) => handlePropertyResult(r2, payload, key, input))) : handlePropertyResult(r, payload, key, input);
			}
			return catchall ? handleCatchall(proms, input, payload, ctx, _normalized.value, inst) : proms.length ? Promise.all(proms).then(() => payload) : payload;
		};
	});
	var $ZodObjectJIT = $constructor("$ZodObjectJIT", (inst, def) => {
		$ZodObject.init(inst, def);
		let superParse = inst._zod.parse, _normalized = cached(() => normalizeDef(def)), generateFastpass = (shape) => {
			let doc = new Doc([
				"shape",
				"payload",
				"ctx"
			]), normalized = _normalized.value, parseStr = (key) => {
				let k = esc(key);
				return `shape[${k}]._zod.run({ value: input[${k}], issues: [] }, ctx)`;
			};
			doc.write("const input = payload.value;");
			let ids = Object.create(null), counter = 0;
			for (let key of normalized.keys) ids[key] = `key_${counter++}`;
			doc.write("const newResult = {};");
			for (let key of normalized.keys) {
				let id = ids[key], k = esc(key);
				doc.write(`const ${id} = ${parseStr(key)};`), doc.write(`
        if (${id}.issues.length) {
          payload.issues = payload.issues.concat(${id}.issues.map(iss => ({
            ...iss,
            path: iss.path ? [${k}, ...iss.path] : [${k}]
          })));
        }
        
        
        if (${id}.value === undefined) {
          if (${k} in input) {
            newResult[${k}] = undefined;
          }
        } else {
          newResult[${k}] = ${id}.value;
        }
        
      `);
			}
			doc.write("payload.value = newResult;"), doc.write("return payload;");
			let fn = doc.compile();
			return (payload, ctx) => fn(shape, payload, ctx);
		}, fastpass, isObject2 = isObject, jit = !globalConfig.jitless, fastEnabled = jit && allowsEval.value, catchall = def.catchall, value;
		inst._zod.parse = (payload, ctx) => {
			value ?? (value = _normalized.value);
			let input = payload.value;
			return isObject2(input) ? jit && fastEnabled && ctx?.async === !1 && ctx.jitless !== !0 ? (fastpass || (fastpass = generateFastpass(def.shape)), payload = fastpass(payload, ctx), catchall ? handleCatchall([], input, payload, ctx, value, inst) : payload) : superParse(payload, ctx) : (payload.issues.push({
				expected: "object",
				code: "invalid_type",
				input,
				inst
			}), payload);
		};
	});
	function handleUnionResults(results, final, inst, ctx) {
		for (let result of results) if (result.issues.length === 0) return final.value = result.value, final;
		let nonaborted = results.filter((r) => !aborted(r));
		return nonaborted.length === 1 ? (final.value = nonaborted[0].value, nonaborted[0]) : (final.issues.push({
			code: "invalid_union",
			input: final.value,
			inst,
			errors: results.map((result) => result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
		}), final);
	}
	var $ZodUnion = $constructor("$ZodUnion", (inst, def) => {
		$ZodType.init(inst, def), defineLazy(inst._zod, "optin", () => def.options.some((o) => o._zod.optin === "optional") ? "optional" : void 0), defineLazy(inst._zod, "optout", () => def.options.some((o) => o._zod.optout === "optional") ? "optional" : void 0), defineLazy(inst._zod, "values", () => {
			if (def.options.every((o) => o._zod.values)) return new Set(def.options.flatMap((option) => Array.from(option._zod.values)));
		}), defineLazy(inst._zod, "pattern", () => {
			if (def.options.every((o) => o._zod.pattern)) {
				let patterns = def.options.map((o) => o._zod.pattern);
				return new RegExp(`^(${patterns.map((p) => cleanRegex(p.source)).join("|")})$`);
			}
		});
		let single = def.options.length === 1, first = def.options[0]._zod.run;
		inst._zod.parse = (payload, ctx) => {
			if (single) return first(payload, ctx);
			let async = !1, results = [];
			for (let option of def.options) {
				let result = option._zod.run({
					value: payload.value,
					issues: []
				}, ctx);
				if (result instanceof Promise) results.push(result), async = !0;
				else {
					if (result.issues.length === 0) return result;
					results.push(result);
				}
			}
			return async ? Promise.all(results).then((results2) => handleUnionResults(results2, payload, inst, ctx)) : handleUnionResults(results, payload, inst, ctx);
		};
	});
	var $ZodIntersection = $constructor("$ZodIntersection", (inst, def) => {
		$ZodType.init(inst, def), inst._zod.parse = (payload, ctx) => {
			let input = payload.value, left = def.left._zod.run({
				value: input,
				issues: []
			}, ctx), right = def.right._zod.run({
				value: input,
				issues: []
			}, ctx);
			return left instanceof Promise || right instanceof Promise ? Promise.all([left, right]).then(([left2, right2]) => handleIntersectionResults(payload, left2, right2)) : handleIntersectionResults(payload, left, right);
		};
	});
	function mergeValues(a, b) {
		if (a === b) return {
			valid: !0,
			data: a
		};
		if (a instanceof Date && b instanceof Date && +a == +b) return {
			valid: !0,
			data: a
		};
		if (isPlainObject(a) && isPlainObject(b)) {
			let bKeys = Object.keys(b), sharedKeys = Object.keys(a).filter((key) => bKeys.indexOf(key) !== -1), newObj = {
				...a,
				...b
			};
			for (let key of sharedKeys) {
				let sharedValue = mergeValues(a[key], b[key]);
				if (!sharedValue.valid) return {
					valid: !1,
					mergeErrorPath: [key, ...sharedValue.mergeErrorPath]
				};
				newObj[key] = sharedValue.data;
			}
			return {
				valid: !0,
				data: newObj
			};
		}
		if (Array.isArray(a) && Array.isArray(b)) {
			if (a.length !== b.length) return {
				valid: !1,
				mergeErrorPath: []
			};
			let newArray = [];
			for (let index = 0; index < a.length; index++) {
				let itemA = a[index], itemB = b[index], sharedValue = mergeValues(itemA, itemB);
				if (!sharedValue.valid) return {
					valid: !1,
					mergeErrorPath: [index, ...sharedValue.mergeErrorPath]
				};
				newArray.push(sharedValue.data);
			}
			return {
				valid: !0,
				data: newArray
			};
		}
		return {
			valid: !1,
			mergeErrorPath: []
		};
	}
	function handleIntersectionResults(result, left, right) {
		if (left.issues.length && result.issues.push(...left.issues), right.issues.length && result.issues.push(...right.issues), aborted(result)) return result;
		let merged = mergeValues(left.value, right.value);
		if (!merged.valid) throw new Error(`Unmergable intersection. Error path: ${JSON.stringify(merged.mergeErrorPath)}`);
		return result.value = merged.data, result;
	}
	var $ZodEnum = $constructor("$ZodEnum", (inst, def) => {
		$ZodType.init(inst, def);
		let values = getEnumValues(def.entries), valuesSet = new Set(values);
		inst._zod.values = valuesSet, inst._zod.pattern = new RegExp(`^(${values.filter((k) => propertyKeyTypes.has(typeof k)).map((o) => typeof o == "string" ? escapeRegex(o) : o.toString()).join("|")})$`), inst._zod.parse = (payload, _ctx) => {
			let input = payload.value;
			return valuesSet.has(input) || payload.issues.push({
				code: "invalid_value",
				values,
				input,
				inst
			}), payload;
		};
	});
	var $ZodLiteral = $constructor("$ZodLiteral", (inst, def) => {
		if ($ZodType.init(inst, def), def.values.length === 0) throw new Error("Cannot create literal schema with no valid values");
		inst._zod.values = new Set(def.values), inst._zod.pattern = new RegExp(`^(${def.values.map((o) => typeof o == "string" ? escapeRegex(o) : o ? escapeRegex(o.toString()) : String(o)).join("|")})$`), inst._zod.parse = (payload, _ctx) => {
			let input = payload.value;
			return inst._zod.values.has(input) || payload.issues.push({
				code: "invalid_value",
				values: def.values,
				input,
				inst
			}), payload;
		};
	});
	var $ZodTransform = $constructor("$ZodTransform", (inst, def) => {
		$ZodType.init(inst, def), inst._zod.parse = (payload, ctx) => {
			if (ctx.direction === "backward") throw new $ZodEncodeError(inst.constructor.name);
			let _out = def.transform(payload.value, payload);
			if (ctx.async) return (_out instanceof Promise ? _out : Promise.resolve(_out)).then((output2) => (payload.value = output2, payload));
			if (_out instanceof Promise) throw new $ZodAsyncError();
			return payload.value = _out, payload;
		};
	});
	function handleOptionalResult(result, input) {
		return result.issues.length && input === void 0 ? {
			issues: [],
			value: void 0
		} : result;
	}
	var $ZodOptional = $constructor("$ZodOptional", (inst, def) => {
		$ZodType.init(inst, def), inst._zod.optin = "optional", inst._zod.optout = "optional", defineLazy(inst._zod, "values", () => def.innerType._zod.values ? /* @__PURE__ */ new Set([...def.innerType._zod.values, void 0]) : void 0), defineLazy(inst._zod, "pattern", () => {
			let pattern = def.innerType._zod.pattern;
			return pattern ? new RegExp(`^(${cleanRegex(pattern.source)})?$`) : void 0;
		}), inst._zod.parse = (payload, ctx) => {
			if (def.innerType._zod.optin === "optional") {
				let result = def.innerType._zod.run(payload, ctx);
				return result instanceof Promise ? result.then((r) => handleOptionalResult(r, payload.value)) : handleOptionalResult(result, payload.value);
			}
			return payload.value === void 0 ? payload : def.innerType._zod.run(payload, ctx);
		};
	});
	var $ZodNullable = $constructor("$ZodNullable", (inst, def) => {
		$ZodType.init(inst, def), defineLazy(inst._zod, "optin", () => def.innerType._zod.optin), defineLazy(inst._zod, "optout", () => def.innerType._zod.optout), defineLazy(inst._zod, "pattern", () => {
			let pattern = def.innerType._zod.pattern;
			return pattern ? new RegExp(`^(${cleanRegex(pattern.source)}|null)$`) : void 0;
		}), defineLazy(inst._zod, "values", () => def.innerType._zod.values ? /* @__PURE__ */ new Set([...def.innerType._zod.values, null]) : void 0), inst._zod.parse = (payload, ctx) => payload.value === null ? payload : def.innerType._zod.run(payload, ctx);
	});
	var $ZodDefault = $constructor("$ZodDefault", (inst, def) => {
		$ZodType.init(inst, def), inst._zod.optin = "optional", defineLazy(inst._zod, "values", () => def.innerType._zod.values), inst._zod.parse = (payload, ctx) => {
			if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
			if (payload.value === void 0) return payload.value = def.defaultValue, payload;
			let result = def.innerType._zod.run(payload, ctx);
			return result instanceof Promise ? result.then((result2) => handleDefaultResult(result2, def)) : handleDefaultResult(result, def);
		};
	});
	function handleDefaultResult(payload, def) {
		return payload.value === void 0 && (payload.value = def.defaultValue), payload;
	}
	var $ZodPrefault = $constructor("$ZodPrefault", (inst, def) => {
		$ZodType.init(inst, def), inst._zod.optin = "optional", defineLazy(inst._zod, "values", () => def.innerType._zod.values), inst._zod.parse = (payload, ctx) => (ctx.direction === "backward" || payload.value === void 0 && (payload.value = def.defaultValue), def.innerType._zod.run(payload, ctx));
	});
	var $ZodNonOptional = $constructor("$ZodNonOptional", (inst, def) => {
		$ZodType.init(inst, def), defineLazy(inst._zod, "values", () => {
			let v = def.innerType._zod.values;
			return v ? new Set([...v].filter((x) => x !== void 0)) : void 0;
		}), inst._zod.parse = (payload, ctx) => {
			let result = def.innerType._zod.run(payload, ctx);
			return result instanceof Promise ? result.then((result2) => handleNonOptionalResult(result2, inst)) : handleNonOptionalResult(result, inst);
		};
	});
	function handleNonOptionalResult(payload, inst) {
		return !payload.issues.length && payload.value === void 0 && payload.issues.push({
			code: "invalid_type",
			expected: "nonoptional",
			input: payload.value,
			inst
		}), payload;
	}
	var $ZodCatch = $constructor("$ZodCatch", (inst, def) => {
		$ZodType.init(inst, def), defineLazy(inst._zod, "optin", () => def.innerType._zod.optin), defineLazy(inst._zod, "optout", () => def.innerType._zod.optout), defineLazy(inst._zod, "values", () => def.innerType._zod.values), inst._zod.parse = (payload, ctx) => {
			if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
			let result = def.innerType._zod.run(payload, ctx);
			return result instanceof Promise ? result.then((result2) => (payload.value = result2.value, result2.issues.length && (payload.value = def.catchValue({
				...payload,
				error: { issues: result2.issues.map((iss) => finalizeIssue(iss, ctx, config())) },
				input: payload.value
			}), payload.issues = []), payload)) : (payload.value = result.value, result.issues.length && (payload.value = def.catchValue({
				...payload,
				error: { issues: result.issues.map((iss) => finalizeIssue(iss, ctx, config())) },
				input: payload.value
			}), payload.issues = []), payload);
		};
	});
	var $ZodPipe = $constructor("$ZodPipe", (inst, def) => {
		$ZodType.init(inst, def), defineLazy(inst._zod, "values", () => def.in._zod.values), defineLazy(inst._zod, "optin", () => def.in._zod.optin), defineLazy(inst._zod, "optout", () => def.out._zod.optout), defineLazy(inst._zod, "propValues", () => def.in._zod.propValues), inst._zod.parse = (payload, ctx) => {
			if (ctx.direction === "backward") {
				let right = def.out._zod.run(payload, ctx);
				return right instanceof Promise ? right.then((right2) => handlePipeResult(right2, def.in, ctx)) : handlePipeResult(right, def.in, ctx);
			}
			let left = def.in._zod.run(payload, ctx);
			return left instanceof Promise ? left.then((left2) => handlePipeResult(left2, def.out, ctx)) : handlePipeResult(left, def.out, ctx);
		};
	});
	function handlePipeResult(left, next, ctx) {
		return left.issues.length ? (left.aborted = !0, left) : next._zod.run({
			value: left.value,
			issues: left.issues
		}, ctx);
	}
	var $ZodReadonly = $constructor("$ZodReadonly", (inst, def) => {
		$ZodType.init(inst, def), defineLazy(inst._zod, "propValues", () => def.innerType._zod.propValues), defineLazy(inst._zod, "values", () => def.innerType._zod.values), defineLazy(inst._zod, "optin", () => def.innerType._zod.optin), defineLazy(inst._zod, "optout", () => def.innerType._zod.optout), inst._zod.parse = (payload, ctx) => {
			if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
			let result = def.innerType._zod.run(payload, ctx);
			return result instanceof Promise ? result.then(handleReadonlyResult) : handleReadonlyResult(result);
		};
	});
	function handleReadonlyResult(payload) {
		return payload.value = Object.freeze(payload.value), payload;
	}
	var $ZodCustom = $constructor("$ZodCustom", (inst, def) => {
		$ZodCheck.init(inst, def), $ZodType.init(inst, def), inst._zod.parse = (payload, _) => payload, inst._zod.check = (payload) => {
			let input = payload.value, r = def.fn(input);
			if (r instanceof Promise) return r.then((r2) => handleRefineResult(r2, payload, input, inst));
			handleRefineResult(r, payload, input, inst);
		};
	});
	function handleRefineResult(result, payload, input, inst) {
		if (!result) {
			let _iss = {
				code: "custom",
				input,
				inst,
				path: [...inst._zod.def.path ?? []],
				continue: !inst._zod.def.abort
			};
			inst._zod.def.params && (_iss.params = inst._zod.def.params), payload.issues.push(issue(_iss));
		}
	}
	var $ZodRegistry = class {
		constructor() {
			this._map = /* @__PURE__ */ new WeakMap(), this._idmap = /* @__PURE__ */ new Map();
		}
		add(schema, ..._meta) {
			let meta = _meta[0];
			if (this._map.set(schema, meta), meta && typeof meta == "object" && "id" in meta) {
				if (this._idmap.has(meta.id)) throw new Error(`ID ${meta.id} already exists in the registry`);
				this._idmap.set(meta.id, schema);
			}
			return this;
		}
		clear() {
			return this._map = /* @__PURE__ */ new WeakMap(), this._idmap = /* @__PURE__ */ new Map(), this;
		}
		remove(schema) {
			let meta = this._map.get(schema);
			return meta && typeof meta == "object" && "id" in meta && this._idmap.delete(meta.id), this._map.delete(schema), this;
		}
		get(schema) {
			let p = schema._zod.parent;
			if (p) {
				let pm = { ...this.get(p) ?? {} };
				delete pm.id;
				let f = {
					...pm,
					...this._map.get(schema)
				};
				return Object.keys(f).length ? f : void 0;
			}
			return this._map.get(schema);
		}
		has(schema) {
			return this._map.has(schema);
		}
	};
	function registry() {
		return new $ZodRegistry();
	}
	var globalRegistry = registry();
	function _string(Class2, params) {
		return new Class2({
			type: "string",
			...normalizeParams(params)
		});
	}
	function _email(Class2, params) {
		return new Class2({
			type: "string",
			format: "email",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _guid(Class2, params) {
		return new Class2({
			type: "string",
			format: "guid",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _uuid(Class2, params) {
		return new Class2({
			type: "string",
			format: "uuid",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _uuidv4(Class2, params) {
		return new Class2({
			type: "string",
			format: "uuid",
			check: "string_format",
			abort: !1,
			version: "v4",
			...normalizeParams(params)
		});
	}
	function _uuidv6(Class2, params) {
		return new Class2({
			type: "string",
			format: "uuid",
			check: "string_format",
			abort: !1,
			version: "v6",
			...normalizeParams(params)
		});
	}
	function _uuidv7(Class2, params) {
		return new Class2({
			type: "string",
			format: "uuid",
			check: "string_format",
			abort: !1,
			version: "v7",
			...normalizeParams(params)
		});
	}
	function _url(Class2, params) {
		return new Class2({
			type: "string",
			format: "url",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _emoji2(Class2, params) {
		return new Class2({
			type: "string",
			format: "emoji",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _nanoid(Class2, params) {
		return new Class2({
			type: "string",
			format: "nanoid",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _cuid(Class2, params) {
		return new Class2({
			type: "string",
			format: "cuid",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _cuid2(Class2, params) {
		return new Class2({
			type: "string",
			format: "cuid2",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _ulid(Class2, params) {
		return new Class2({
			type: "string",
			format: "ulid",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _xid(Class2, params) {
		return new Class2({
			type: "string",
			format: "xid",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _ksuid(Class2, params) {
		return new Class2({
			type: "string",
			format: "ksuid",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _ipv4(Class2, params) {
		return new Class2({
			type: "string",
			format: "ipv4",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _ipv6(Class2, params) {
		return new Class2({
			type: "string",
			format: "ipv6",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _cidrv4(Class2, params) {
		return new Class2({
			type: "string",
			format: "cidrv4",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _cidrv6(Class2, params) {
		return new Class2({
			type: "string",
			format: "cidrv6",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _base64(Class2, params) {
		return new Class2({
			type: "string",
			format: "base64",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _base64url(Class2, params) {
		return new Class2({
			type: "string",
			format: "base64url",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _e164(Class2, params) {
		return new Class2({
			type: "string",
			format: "e164",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _jwt(Class2, params) {
		return new Class2({
			type: "string",
			format: "jwt",
			check: "string_format",
			abort: !1,
			...normalizeParams(params)
		});
	}
	function _isoDateTime(Class2, params) {
		return new Class2({
			type: "string",
			format: "datetime",
			check: "string_format",
			offset: !1,
			local: !1,
			precision: null,
			...normalizeParams(params)
		});
	}
	function _isoDate(Class2, params) {
		return new Class2({
			type: "string",
			format: "date",
			check: "string_format",
			...normalizeParams(params)
		});
	}
	function _isoTime(Class2, params) {
		return new Class2({
			type: "string",
			format: "time",
			check: "string_format",
			precision: null,
			...normalizeParams(params)
		});
	}
	function _isoDuration(Class2, params) {
		return new Class2({
			type: "string",
			format: "duration",
			check: "string_format",
			...normalizeParams(params)
		});
	}
	function _number(Class2, params) {
		return new Class2({
			type: "number",
			checks: [],
			...normalizeParams(params)
		});
	}
	function _int(Class2, params) {
		return new Class2({
			type: "number",
			check: "number_format",
			abort: !1,
			format: "safeint",
			...normalizeParams(params)
		});
	}
	function _boolean(Class2, params) {
		return new Class2({
			type: "boolean",
			...normalizeParams(params)
		});
	}
	function _unknown(Class2) {
		return new Class2({ type: "unknown" });
	}
	function _never(Class2, params) {
		return new Class2({
			type: "never",
			...normalizeParams(params)
		});
	}
	function _lt(value, params) {
		return new $ZodCheckLessThan({
			check: "less_than",
			...normalizeParams(params),
			value,
			inclusive: !1
		});
	}
	function _lte(value, params) {
		return new $ZodCheckLessThan({
			check: "less_than",
			...normalizeParams(params),
			value,
			inclusive: !0
		});
	}
	function _gt(value, params) {
		return new $ZodCheckGreaterThan({
			check: "greater_than",
			...normalizeParams(params),
			value,
			inclusive: !1
		});
	}
	function _gte(value, params) {
		return new $ZodCheckGreaterThan({
			check: "greater_than",
			...normalizeParams(params),
			value,
			inclusive: !0
		});
	}
	function _multipleOf(value, params) {
		return new $ZodCheckMultipleOf({
			check: "multiple_of",
			...normalizeParams(params),
			value
		});
	}
	function _maxLength(maximum, params) {
		return new $ZodCheckMaxLength({
			check: "max_length",
			...normalizeParams(params),
			maximum
		});
	}
	function _minLength(minimum, params) {
		return new $ZodCheckMinLength({
			check: "min_length",
			...normalizeParams(params),
			minimum
		});
	}
	function _length(length, params) {
		return new $ZodCheckLengthEquals({
			check: "length_equals",
			...normalizeParams(params),
			length
		});
	}
	function _regex(pattern, params) {
		return new $ZodCheckRegex({
			check: "string_format",
			format: "regex",
			...normalizeParams(params),
			pattern
		});
	}
	function _lowercase(params) {
		return new $ZodCheckLowerCase({
			check: "string_format",
			format: "lowercase",
			...normalizeParams(params)
		});
	}
	function _uppercase(params) {
		return new $ZodCheckUpperCase({
			check: "string_format",
			format: "uppercase",
			...normalizeParams(params)
		});
	}
	function _includes(includes, params) {
		return new $ZodCheckIncludes({
			check: "string_format",
			format: "includes",
			...normalizeParams(params),
			includes
		});
	}
	function _startsWith(prefix, params) {
		return new $ZodCheckStartsWith({
			check: "string_format",
			format: "starts_with",
			...normalizeParams(params),
			prefix
		});
	}
	function _endsWith(suffix, params) {
		return new $ZodCheckEndsWith({
			check: "string_format",
			format: "ends_with",
			...normalizeParams(params),
			suffix
		});
	}
	function _overwrite(tx) {
		return new $ZodCheckOverwrite({
			check: "overwrite",
			tx
		});
	}
	function _normalize(form) {
		return _overwrite((input) => input.normalize(form));
	}
	function _trim() {
		return _overwrite((input) => input.trim());
	}
	function _toLowerCase() {
		return _overwrite((input) => input.toLowerCase());
	}
	function _toUpperCase() {
		return _overwrite((input) => input.toUpperCase());
	}
	function _array(Class2, element, params) {
		return new Class2({
			type: "array",
			element,
			...normalizeParams(params)
		});
	}
	function _refine(Class2, fn, _params) {
		return new Class2({
			type: "custom",
			check: "custom",
			fn,
			...normalizeParams(_params)
		});
	}
	function _superRefine(fn) {
		let ch = _check((payload) => (payload.addIssue = (issue2) => {
			if (typeof issue2 == "string") payload.issues.push(issue(issue2, payload.value, ch._zod.def));
			else {
				let _issue = issue2;
				_issue.fatal && (_issue.continue = !1), _issue.code ?? (_issue.code = "custom"), _issue.input ?? (_issue.input = payload.value), _issue.inst ?? (_issue.inst = ch), _issue.continue ?? (_issue.continue = !ch._zod.def.abort), payload.issues.push(issue(_issue));
			}
		}, fn(payload.value, payload)));
		return ch;
	}
	function _check(fn, params) {
		let ch = new $ZodCheck({
			check: "custom",
			...normalizeParams(params)
		});
		return ch._zod.check = fn, ch;
	}
	var ZodISODateTime = $constructor("ZodISODateTime", (inst, def) => {
		$ZodISODateTime.init(inst, def), ZodStringFormat.init(inst, def);
	});
	function datetime2(params) {
		return _isoDateTime(ZodISODateTime, params);
	}
	var ZodISODate = $constructor("ZodISODate", (inst, def) => {
		$ZodISODate.init(inst, def), ZodStringFormat.init(inst, def);
	});
	function date2(params) {
		return _isoDate(ZodISODate, params);
	}
	var ZodISOTime = $constructor("ZodISOTime", (inst, def) => {
		$ZodISOTime.init(inst, def), ZodStringFormat.init(inst, def);
	});
	function time2(params) {
		return _isoTime(ZodISOTime, params);
	}
	var ZodISODuration = $constructor("ZodISODuration", (inst, def) => {
		$ZodISODuration.init(inst, def), ZodStringFormat.init(inst, def);
	});
	function duration2(params) {
		return _isoDuration(ZodISODuration, params);
	}
	var initializer2 = (inst, issues) => {
		$ZodError.init(inst, issues), inst.name = "ZodError", Object.defineProperties(inst, {
			format: { value: (mapper) => formatError(inst, mapper) },
			flatten: { value: (mapper) => flattenError(inst, mapper) },
			addIssue: { value: (issue2) => {
				inst.issues.push(issue2), inst.message = JSON.stringify(inst.issues, jsonStringifyReplacer, 2);
			} },
			addIssues: { value: (issues2) => {
				inst.issues.push(...issues2), inst.message = JSON.stringify(inst.issues, jsonStringifyReplacer, 2);
			} },
			isEmpty: { get() {
				return inst.issues.length === 0;
			} }
		});
	};
	var ZodError = $constructor("ZodError", initializer2);
	var ZodRealError = $constructor("ZodError", initializer2, { Parent: Error });
	var parse2 = _parse(ZodRealError);
	var parseAsync2 = _parseAsync(ZodRealError);
	var safeParse2 = _safeParse(ZodRealError);
	var safeParseAsync2 = _safeParseAsync(ZodRealError);
	var encode = _encode(ZodRealError);
	var decode = _decode(ZodRealError);
	var encodeAsync = _encodeAsync(ZodRealError);
	var decodeAsync = _decodeAsync(ZodRealError);
	var safeEncode = _safeEncode(ZodRealError);
	var safeDecode = _safeDecode(ZodRealError);
	var safeEncodeAsync = _safeEncodeAsync(ZodRealError);
	var safeDecodeAsync = _safeDecodeAsync(ZodRealError);
	var ZodType = $constructor("ZodType", (inst, def) => ($ZodType.init(inst, def), inst.def = def, inst.type = def.type, Object.defineProperty(inst, "_def", { value: def }), inst.check = (...checks) => inst.clone(util_exports.mergeDefs(def, { checks: [...def.checks ?? [], ...checks.map((ch) => typeof ch == "function" ? { _zod: {
		check: ch,
		def: { check: "custom" },
		onattach: []
	} } : ch)] })), inst.clone = (def2, params) => clone(inst, def2, params), inst.brand = () => inst, inst.register = (reg, meta) => (reg.add(inst, meta), inst), inst.parse = (data, params) => parse2(inst, data, params, { callee: inst.parse }), inst.safeParse = (data, params) => safeParse2(inst, data, params), inst.parseAsync = async (data, params) => parseAsync2(inst, data, params, { callee: inst.parseAsync }), inst.safeParseAsync = async (data, params) => safeParseAsync2(inst, data, params), inst.spa = inst.safeParseAsync, inst.encode = (data, params) => encode(inst, data, params), inst.decode = (data, params) => decode(inst, data, params), inst.encodeAsync = async (data, params) => encodeAsync(inst, data, params), inst.decodeAsync = async (data, params) => decodeAsync(inst, data, params), inst.safeEncode = (data, params) => safeEncode(inst, data, params), inst.safeDecode = (data, params) => safeDecode(inst, data, params), inst.safeEncodeAsync = async (data, params) => safeEncodeAsync(inst, data, params), inst.safeDecodeAsync = async (data, params) => safeDecodeAsync(inst, data, params), inst.refine = (check, params) => inst.check(refine(check, params)), inst.superRefine = (refinement) => inst.check(superRefine(refinement)), inst.overwrite = (fn) => inst.check(_overwrite(fn)), inst.optional = () => optional(inst), inst.nullable = () => nullable(inst), inst.nullish = () => optional(nullable(inst)), inst.nonoptional = (params) => nonoptional(inst, params), inst.array = () => array(inst), inst.or = (arg) => union([inst, arg]), inst.and = (arg) => intersection(inst, arg), inst.transform = (tx) => pipe(inst, transform(tx)), inst.default = (def2) => _default(inst, def2), inst.prefault = (def2) => prefault(inst, def2), inst.catch = (params) => _catch(inst, params), inst.pipe = (target) => pipe(inst, target), inst.readonly = () => readonly(inst), inst.describe = (description) => {
		let cl = inst.clone();
		return globalRegistry.add(cl, { description }), cl;
	}, Object.defineProperty(inst, "description", {
		get() {
			return globalRegistry.get(inst)?.description;
		},
		configurable: !0
	}), inst.meta = (...args) => {
		if (args.length === 0) return globalRegistry.get(inst);
		let cl = inst.clone();
		return globalRegistry.add(cl, args[0]), cl;
	}, inst.isOptional = () => inst.safeParse(void 0).success, inst.isNullable = () => inst.safeParse(null).success, inst));
	var _ZodString = $constructor("_ZodString", (inst, def) => {
		$ZodString.init(inst, def), ZodType.init(inst, def);
		let bag = inst._zod.bag;
		inst.format = bag.format ?? null, inst.minLength = bag.minimum ?? null, inst.maxLength = bag.maximum ?? null, inst.regex = (...args) => inst.check(_regex(...args)), inst.includes = (...args) => inst.check(_includes(...args)), inst.startsWith = (...args) => inst.check(_startsWith(...args)), inst.endsWith = (...args) => inst.check(_endsWith(...args)), inst.min = (...args) => inst.check(_minLength(...args)), inst.max = (...args) => inst.check(_maxLength(...args)), inst.length = (...args) => inst.check(_length(...args)), inst.nonempty = (...args) => inst.check(_minLength(1, ...args)), inst.lowercase = (params) => inst.check(_lowercase(params)), inst.uppercase = (params) => inst.check(_uppercase(params)), inst.trim = () => inst.check(_trim()), inst.normalize = (...args) => inst.check(_normalize(...args)), inst.toLowerCase = () => inst.check(_toLowerCase()), inst.toUpperCase = () => inst.check(_toUpperCase());
	});
	var ZodString = $constructor("ZodString", (inst, def) => {
		$ZodString.init(inst, def), _ZodString.init(inst, def), inst.email = (params) => inst.check(_email(ZodEmail, params)), inst.url = (params) => inst.check(_url(ZodURL, params)), inst.jwt = (params) => inst.check(_jwt(ZodJWT, params)), inst.emoji = (params) => inst.check(_emoji2(ZodEmoji, params)), inst.guid = (params) => inst.check(_guid(ZodGUID, params)), inst.uuid = (params) => inst.check(_uuid(ZodUUID, params)), inst.uuidv4 = (params) => inst.check(_uuidv4(ZodUUID, params)), inst.uuidv6 = (params) => inst.check(_uuidv6(ZodUUID, params)), inst.uuidv7 = (params) => inst.check(_uuidv7(ZodUUID, params)), inst.nanoid = (params) => inst.check(_nanoid(ZodNanoID, params)), inst.guid = (params) => inst.check(_guid(ZodGUID, params)), inst.cuid = (params) => inst.check(_cuid(ZodCUID, params)), inst.cuid2 = (params) => inst.check(_cuid2(ZodCUID2, params)), inst.ulid = (params) => inst.check(_ulid(ZodULID, params)), inst.base64 = (params) => inst.check(_base64(ZodBase64, params)), inst.base64url = (params) => inst.check(_base64url(ZodBase64URL, params)), inst.xid = (params) => inst.check(_xid(ZodXID, params)), inst.ksuid = (params) => inst.check(_ksuid(ZodKSUID, params)), inst.ipv4 = (params) => inst.check(_ipv4(ZodIPv4, params)), inst.ipv6 = (params) => inst.check(_ipv6(ZodIPv6, params)), inst.cidrv4 = (params) => inst.check(_cidrv4(ZodCIDRv4, params)), inst.cidrv6 = (params) => inst.check(_cidrv6(ZodCIDRv6, params)), inst.e164 = (params) => inst.check(_e164(ZodE164, params)), inst.datetime = (params) => inst.check(datetime2(params)), inst.date = (params) => inst.check(date2(params)), inst.time = (params) => inst.check(time2(params)), inst.duration = (params) => inst.check(duration2(params));
	});
	function string2(params) {
		return _string(ZodString, params);
	}
	var ZodStringFormat = $constructor("ZodStringFormat", (inst, def) => {
		$ZodStringFormat.init(inst, def), _ZodString.init(inst, def);
	});
	var ZodEmail = $constructor("ZodEmail", (inst, def) => {
		$ZodEmail.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodGUID = $constructor("ZodGUID", (inst, def) => {
		$ZodGUID.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodUUID = $constructor("ZodUUID", (inst, def) => {
		$ZodUUID.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodURL = $constructor("ZodURL", (inst, def) => {
		$ZodURL.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodEmoji = $constructor("ZodEmoji", (inst, def) => {
		$ZodEmoji.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodNanoID = $constructor("ZodNanoID", (inst, def) => {
		$ZodNanoID.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodCUID = $constructor("ZodCUID", (inst, def) => {
		$ZodCUID.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodCUID2 = $constructor("ZodCUID2", (inst, def) => {
		$ZodCUID2.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodULID = $constructor("ZodULID", (inst, def) => {
		$ZodULID.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodXID = $constructor("ZodXID", (inst, def) => {
		$ZodXID.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodKSUID = $constructor("ZodKSUID", (inst, def) => {
		$ZodKSUID.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodIPv4 = $constructor("ZodIPv4", (inst, def) => {
		$ZodIPv4.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodIPv6 = $constructor("ZodIPv6", (inst, def) => {
		$ZodIPv6.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodCIDRv4 = $constructor("ZodCIDRv4", (inst, def) => {
		$ZodCIDRv4.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodCIDRv6 = $constructor("ZodCIDRv6", (inst, def) => {
		$ZodCIDRv6.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodBase64 = $constructor("ZodBase64", (inst, def) => {
		$ZodBase64.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodBase64URL = $constructor("ZodBase64URL", (inst, def) => {
		$ZodBase64URL.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodE164 = $constructor("ZodE164", (inst, def) => {
		$ZodE164.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodJWT = $constructor("ZodJWT", (inst, def) => {
		$ZodJWT.init(inst, def), ZodStringFormat.init(inst, def);
	});
	var ZodNumber = $constructor("ZodNumber", (inst, def) => {
		$ZodNumber.init(inst, def), ZodType.init(inst, def), inst.gt = (value, params) => inst.check(_gt(value, params)), inst.gte = (value, params) => inst.check(_gte(value, params)), inst.min = (value, params) => inst.check(_gte(value, params)), inst.lt = (value, params) => inst.check(_lt(value, params)), inst.lte = (value, params) => inst.check(_lte(value, params)), inst.max = (value, params) => inst.check(_lte(value, params)), inst.int = (params) => inst.check(int(params)), inst.safe = (params) => inst.check(int(params)), inst.positive = (params) => inst.check(_gt(0, params)), inst.nonnegative = (params) => inst.check(_gte(0, params)), inst.negative = (params) => inst.check(_lt(0, params)), inst.nonpositive = (params) => inst.check(_lte(0, params)), inst.multipleOf = (value, params) => inst.check(_multipleOf(value, params)), inst.step = (value, params) => inst.check(_multipleOf(value, params)), inst.finite = () => inst;
		let bag = inst._zod.bag;
		inst.minValue = Math.max(bag.minimum ?? Number.NEGATIVE_INFINITY, bag.exclusiveMinimum ?? Number.NEGATIVE_INFINITY) ?? null, inst.maxValue = Math.min(bag.maximum ?? Number.POSITIVE_INFINITY, bag.exclusiveMaximum ?? Number.POSITIVE_INFINITY) ?? null, inst.isInt = (bag.format ?? "").includes("int") || Number.isSafeInteger(bag.multipleOf ?? .5), inst.isFinite = !0, inst.format = bag.format ?? null;
	});
	function number2(params) {
		return _number(ZodNumber, params);
	}
	var ZodNumberFormat = $constructor("ZodNumberFormat", (inst, def) => {
		$ZodNumberFormat.init(inst, def), ZodNumber.init(inst, def);
	});
	function int(params) {
		return _int(ZodNumberFormat, params);
	}
	var ZodBoolean = $constructor("ZodBoolean", (inst, def) => {
		$ZodBoolean.init(inst, def), ZodType.init(inst, def);
	});
	function boolean2(params) {
		return _boolean(ZodBoolean, params);
	}
	var ZodUnknown = $constructor("ZodUnknown", (inst, def) => {
		$ZodUnknown.init(inst, def), ZodType.init(inst, def);
	});
	function unknown() {
		return _unknown(ZodUnknown);
	}
	var ZodNever = $constructor("ZodNever", (inst, def) => {
		$ZodNever.init(inst, def), ZodType.init(inst, def);
	});
	function never(params) {
		return _never(ZodNever, params);
	}
	var ZodArray = $constructor("ZodArray", (inst, def) => {
		$ZodArray.init(inst, def), ZodType.init(inst, def), inst.element = def.element, inst.min = (minLength, params) => inst.check(_minLength(minLength, params)), inst.nonempty = (params) => inst.check(_minLength(1, params)), inst.max = (maxLength, params) => inst.check(_maxLength(maxLength, params)), inst.length = (len, params) => inst.check(_length(len, params)), inst.unwrap = () => inst.element;
	});
	function array(element, params) {
		return _array(ZodArray, element, params);
	}
	var ZodObject = $constructor("ZodObject", (inst, def) => {
		$ZodObjectJIT.init(inst, def), ZodType.init(inst, def), util_exports.defineLazy(inst, "shape", () => def.shape), inst.keyof = () => _enum(Object.keys(inst._zod.def.shape)), inst.catchall = (catchall) => inst.clone({
			...inst._zod.def,
			catchall
		}), inst.passthrough = () => inst.clone({
			...inst._zod.def,
			catchall: unknown()
		}), inst.loose = () => inst.clone({
			...inst._zod.def,
			catchall: unknown()
		}), inst.strict = () => inst.clone({
			...inst._zod.def,
			catchall: never()
		}), inst.strip = () => inst.clone({
			...inst._zod.def,
			catchall: void 0
		}), inst.extend = (incoming) => util_exports.extend(inst, incoming), inst.safeExtend = (incoming) => util_exports.safeExtend(inst, incoming), inst.merge = (other) => util_exports.merge(inst, other), inst.pick = (mask) => util_exports.pick(inst, mask), inst.omit = (mask) => util_exports.omit(inst, mask), inst.partial = (...args) => util_exports.partial(ZodOptional, inst, args[0]), inst.required = (...args) => util_exports.required(ZodNonOptional, inst, args[0]);
	});
	function object(shape, params) {
		return new ZodObject({
			type: "object",
			shape: shape ?? {},
			...util_exports.normalizeParams(params)
		});
	}
	var ZodUnion = $constructor("ZodUnion", (inst, def) => {
		$ZodUnion.init(inst, def), ZodType.init(inst, def), inst.options = def.options;
	});
	function union(options, params) {
		return new ZodUnion({
			type: "union",
			options,
			...util_exports.normalizeParams(params)
		});
	}
	var ZodIntersection = $constructor("ZodIntersection", (inst, def) => {
		$ZodIntersection.init(inst, def), ZodType.init(inst, def);
	});
	function intersection(left, right) {
		return new ZodIntersection({
			type: "intersection",
			left,
			right
		});
	}
	var ZodEnum = $constructor("ZodEnum", (inst, def) => {
		$ZodEnum.init(inst, def), ZodType.init(inst, def), inst.enum = def.entries, inst.options = Object.values(def.entries);
		let keys = new Set(Object.keys(def.entries));
		inst.extract = (values, params) => {
			let newEntries = {};
			for (let value of values) if (keys.has(value)) newEntries[value] = def.entries[value];
			else throw new Error(`Key ${value} not found in enum`);
			return new ZodEnum({
				...def,
				checks: [],
				...util_exports.normalizeParams(params),
				entries: newEntries
			});
		}, inst.exclude = (values, params) => {
			let newEntries = { ...def.entries };
			for (let value of values) if (keys.has(value)) delete newEntries[value];
			else throw new Error(`Key ${value} not found in enum`);
			return new ZodEnum({
				...def,
				checks: [],
				...util_exports.normalizeParams(params),
				entries: newEntries
			});
		};
	});
	function _enum(values, params) {
		return new ZodEnum({
			type: "enum",
			entries: Array.isArray(values) ? Object.fromEntries(values.map((v) => [v, v])) : values,
			...util_exports.normalizeParams(params)
		});
	}
	var ZodLiteral = $constructor("ZodLiteral", (inst, def) => {
		$ZodLiteral.init(inst, def), ZodType.init(inst, def), inst.values = new Set(def.values), Object.defineProperty(inst, "value", { get() {
			if (def.values.length > 1) throw new Error("This schema contains multiple valid literal values. Use `.values` instead.");
			return def.values[0];
		} });
	});
	function literal(value, params) {
		return new ZodLiteral({
			type: "literal",
			values: Array.isArray(value) ? value : [value],
			...util_exports.normalizeParams(params)
		});
	}
	var ZodTransform = $constructor("ZodTransform", (inst, def) => {
		$ZodTransform.init(inst, def), ZodType.init(inst, def), inst._zod.parse = (payload, _ctx) => {
			if (_ctx.direction === "backward") throw new $ZodEncodeError(inst.constructor.name);
			payload.addIssue = (issue2) => {
				if (typeof issue2 == "string") payload.issues.push(util_exports.issue(issue2, payload.value, def));
				else {
					let _issue = issue2;
					_issue.fatal && (_issue.continue = !1), _issue.code ?? (_issue.code = "custom"), _issue.input ?? (_issue.input = payload.value), _issue.inst ?? (_issue.inst = inst), payload.issues.push(util_exports.issue(_issue));
				}
			};
			let output = def.transform(payload.value, payload);
			return output instanceof Promise ? output.then((output2) => (payload.value = output2, payload)) : (payload.value = output, payload);
		};
	});
	function transform(fn) {
		return new ZodTransform({
			type: "transform",
			transform: fn
		});
	}
	var ZodOptional = $constructor("ZodOptional", (inst, def) => {
		$ZodOptional.init(inst, def), ZodType.init(inst, def), inst.unwrap = () => inst._zod.def.innerType;
	});
	function optional(innerType) {
		return new ZodOptional({
			type: "optional",
			innerType
		});
	}
	var ZodNullable = $constructor("ZodNullable", (inst, def) => {
		$ZodNullable.init(inst, def), ZodType.init(inst, def), inst.unwrap = () => inst._zod.def.innerType;
	});
	function nullable(innerType) {
		return new ZodNullable({
			type: "nullable",
			innerType
		});
	}
	var ZodDefault = $constructor("ZodDefault", (inst, def) => {
		$ZodDefault.init(inst, def), ZodType.init(inst, def), inst.unwrap = () => inst._zod.def.innerType, inst.removeDefault = inst.unwrap;
	});
	function _default(innerType, defaultValue) {
		return new ZodDefault({
			type: "default",
			innerType,
			get defaultValue() {
				return typeof defaultValue == "function" ? defaultValue() : util_exports.shallowClone(defaultValue);
			}
		});
	}
	var ZodPrefault = $constructor("ZodPrefault", (inst, def) => {
		$ZodPrefault.init(inst, def), ZodType.init(inst, def), inst.unwrap = () => inst._zod.def.innerType;
	});
	function prefault(innerType, defaultValue) {
		return new ZodPrefault({
			type: "prefault",
			innerType,
			get defaultValue() {
				return typeof defaultValue == "function" ? defaultValue() : util_exports.shallowClone(defaultValue);
			}
		});
	}
	var ZodNonOptional = $constructor("ZodNonOptional", (inst, def) => {
		$ZodNonOptional.init(inst, def), ZodType.init(inst, def), inst.unwrap = () => inst._zod.def.innerType;
	});
	function nonoptional(innerType, params) {
		return new ZodNonOptional({
			type: "nonoptional",
			innerType,
			...util_exports.normalizeParams(params)
		});
	}
	var ZodCatch = $constructor("ZodCatch", (inst, def) => {
		$ZodCatch.init(inst, def), ZodType.init(inst, def), inst.unwrap = () => inst._zod.def.innerType, inst.removeCatch = inst.unwrap;
	});
	function _catch(innerType, catchValue) {
		return new ZodCatch({
			type: "catch",
			innerType,
			catchValue: typeof catchValue == "function" ? catchValue : () => catchValue
		});
	}
	var ZodPipe = $constructor("ZodPipe", (inst, def) => {
		$ZodPipe.init(inst, def), ZodType.init(inst, def), inst.in = def.in, inst.out = def.out;
	});
	function pipe(in_, out) {
		return new ZodPipe({
			type: "pipe",
			in: in_,
			out
		});
	}
	var ZodReadonly = $constructor("ZodReadonly", (inst, def) => {
		$ZodReadonly.init(inst, def), ZodType.init(inst, def), inst.unwrap = () => inst._zod.def.innerType;
	});
	function readonly(innerType) {
		return new ZodReadonly({
			type: "readonly",
			innerType
		});
	}
	var ZodCustom = $constructor("ZodCustom", (inst, def) => {
		$ZodCustom.init(inst, def), ZodType.init(inst, def);
	});
	function refine(fn, _params = {}) {
		return _refine(ZodCustom, fn, _params);
	}
	function superRefine(fn) {
		return _superRefine(fn);
	}
	var telemetryConfigSchema = object({ enabled: boolean2().optional() });
	var guidanceConfigSchema = object({ enabled: boolean2().optional() });
	var updatesConfigSchema = object({
		auto: boolean2().optional(),
		bypassMinReleaseAge: boolean2().optional()
	});
	var credStorageSchema = union([
		literal("auto"),
		literal("file"),
		literal("keyring")
	]);
	var authConfigSchema = object({
		"// Note": string2().optional(),
		"// Docs": string2().optional(),
		skipWrite: boolean2().optional(),
		token: string2().optional(),
		userId: string2().optional(),
		refreshToken: string2().optional(),
		expiresAt: number2().optional(),
		tokenSource: union([literal("flag"), literal("env")]).optional()
	});
	authConfigSchema.omit({ tokenSource: !0 });
	var globalConfigSchema = object({
		"// Note": string2().optional(),
		"// Docs": string2().optional(),
		credStorage: credStorageSchema.optional(),
		currentTeam: string2().optional(),
		api: string2().optional(),
		telemetry: telemetryConfigSchema.optional(),
		guidance: guidanceConfigSchema.optional(),
		updates: updatesConfigSchema.optional(),
		useNativeBinary: boolean2().optional(),
		nativeBinaryAutoOptIn: boolean2().optional()
	});
	function formatCredStorageError(value) {
		return `Invalid value for \`credStorage\`: ${JSON.stringify(value)}. Expected one of: ${CRED_STORAGE_CONFIG_VALUES.map((storage) => JSON.stringify(storage)).join(", ")}.`;
	}
	var telemetryConfigSchema2 = telemetryConfigSchema.passthrough();
	var guidanceConfigSchema2 = guidanceConfigSchema.passthrough();
	var updatesConfigSchema2 = updatesConfigSchema.passthrough();
	var credStorageSchema2 = _enum(CRED_STORAGE_CONFIG_VALUES, { error: (issue2) => formatCredStorageError(issue2.input) }).optional();
	var globalConfigSchema2 = globalConfigSchema.extend({
		credStorage: credStorageSchema2,
		telemetry: telemetryConfigSchema2.optional(),
		guidance: guidanceConfigSchema2.optional(),
		updates: updatesConfigSchema2.optional()
	}).passthrough();
	var authConfigSchema2 = authConfigSchema.passthrough();
	var import_node_fs2 = __toESM(__require("fs"));
	var import_node_path2 = __toESM(__require("path"));
	var import_node_fs = __toESM(__require("fs"));
	var import_node_path = __toESM(__require("path"));
	var import_node_os = __require("os");
	function isReadableDirectory(targetPath) {
		try {
			return import_node_fs.default.lstatSync(targetPath).isDirectory();
		} catch {
			return !1;
		}
	}
	function getAppPaths(appName) {
		return require_xdg_app_paths()(appName);
	}
	function getDataDirectories(appName) {
		return getAppPaths(appName).dataDirs();
	}
	function getDataPath() {
		return getDataDirectories("com.vercel.cli")[0];
	}
	function getCachePath() {
		return getAppPaths("com.vercel.cli").cache();
	}
	function getGlobalPathConfig() {
		let vercelDirectories = getDataDirectories("com.vercel.cli");
		return [
			...vercelDirectories,
			import_node_path.default.join((0, import_node_os.homedir)(), ".now"),
			...getDataDirectories("now")
		].find((configPath) => isReadableDirectory(configPath)) || vercelDirectories[0];
	}
	function getConfigFilePath(configDir) {
		return import_node_path.default.join(configDir, "config.json");
	}
	function getAuthConfigFilePath(configDir) {
		return import_node_path.default.join(configDir, "auth.json");
	}
	var DOCS_URL = "https://vercel.com/docs/projects/project-configuration/global-configuration";
	var defaultGlobalConfig = {
		"// Note": "This is your Vercel config file. For more information see the global configuration documentation.",
		"// Docs": `${DOCS_URL}#config.json`
	};
	function getDefaultAuthConfig() {
		return {
			"// Note": "This is your Vercel credentials file. DO NOT SHARE!",
			"// Docs": `${DOCS_URL}#auth.json`
		};
	}
	var defaultAuthConfig = getDefaultAuthConfig();
	function normalizeConfigError(error) {
		if (error instanceof ZodError) {
			let credStorageIssue = error.issues.find((issue2) => issue2.path[0] === "credStorage");
			if (credStorageIssue) throw new Error(credStorageIssue.message);
		}
		throw error;
	}
	function parseGlobalConfig(value) {
		try {
			return globalConfigSchema2.parse(value);
		} catch (error) {
			normalizeConfigError(error);
		}
	}
	function parseAuthConfig(value) {
		return authConfigSchema2.parse(value);
	}
	function parseAuthFileConfig(value) {
		let { tokenSource, ...authConfig } = parseAuthConfig(value);
		return authConfig;
	}
	function readJsonFileSync(filePath) {
		let content = import_node_fs2.default.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
		return JSON.parse(content);
	}
	function writeJsonFileSync(filePath, value, options = {}) {
		let directory = import_node_path2.default.dirname(filePath), tempFilePath = import_node_path2.default.join(directory, `.${import_node_path2.default.basename(filePath)}.${process.pid}.${Date.now()}.tmp`), content = `${JSON.stringify(value, null, options.indent ?? 2)}
`;
		import_node_fs2.default.mkdirSync(directory, { recursive: !0 });
		try {
			import_node_fs2.default.writeFileSync(tempFilePath, content, {
				encoding: "utf8",
				mode: options.mode
			}), import_node_fs2.default.renameSync(tempFilePath, filePath);
		} catch (error) {
			try {
				import_node_fs2.default.rmSync(tempFilePath, { force: !0 });
			} catch {}
			throw error;
		}
	}
	function readConfigFile(configPath, schema) {
		return schema.parse(readJsonFileSync(configPath));
	}
	function writeConfigFile(configPath, schema, config2, options) {
		writeJsonFileSync(configPath, encode(schema, config2), {
			indent: 2,
			...options
		});
	}
	function readGlobalConfigFile(configPath) {
		try {
			return readConfigFile(configPath, globalConfigSchema2);
		} catch (error) {
			normalizeConfigError(error);
		}
	}
	function writeGlobalConfigFile(configPath, config2) {
		writeConfigFile(configPath, globalConfigSchema2, config2);
	}
	function readAuthConfigFile(configPath) {
		return readConfigFile(configPath, authConfigSchema2);
	}
	function readAuthFileConfig(configPath) {
		return parseAuthFileConfig(readJsonFileSync(configPath));
	}
	function readAuthConfig(configDir) {
		return readAuthConfigFile(getAuthConfigFilePath(configDir));
	}
	function tryReadAuthConfig(configDir) {
		try {
			return readAuthConfig(configDir);
		} catch {
			return null;
		}
	}
	function writeAuthConfigFile(configPath, authConfig) {
		authConfig.skipWrite || writeConfigFile(configPath, authConfigSchema2, authConfig, { mode: 384 });
	}
	function writeAuthConfig(configDir, authConfig) {
		writeAuthConfigFile(getAuthConfigFilePath(configDir), authConfig);
	}
	function deleteAuthConfigFile(configPath) {
		import_node_fs2.default.rmSync(configPath, { force: !0 });
	}
	function deleteAuthConfig(configDir) {
		deleteAuthConfigFile(getAuthConfigFilePath(configDir));
	}
	var TOKEN_STORAGE_ENV = "VERCEL_TOKEN_STORAGE";
	function isErrnoException(error) {
		return typeof error == "object" && error !== null && "code" in error;
	}
	function isCredStorage(value) {
		return CRED_STORAGE_CONFIG_VALUES.includes(value);
	}
	function formatCredStorageError2(value, source) {
		return `Invalid value for \`${source}\`: ${JSON.stringify(value)}. Expected one of: ${CRED_STORAGE_CONFIG_VALUES.map((storage) => JSON.stringify(storage)).join(", ")}.`;
	}
	function parseCredStorage(value, source = "credStorage") {
		if (!(typeof value > "u")) {
			if (isCredStorage(value)) return value;
			throw new Error(formatCredStorageError2(value, source));
		}
	}
	function authConfigHasUsableTokenData(value) {
		if (!value || typeof value != "object") return !1;
		let authConfig = value;
		return typeof authConfig.token == "string" && authConfig.token.length > 0 || typeof authConfig.refreshToken == "string" && authConfig.refreshToken.length > 0;
	}
	function getLikelyAutoCredStorage(configDir) {
		try {
			return authConfigHasUsableTokenData(readAuthConfigFile(getAuthConfigFilePath(configDir))) ? "file" : "keyring";
		} catch {
			return "keyring";
		}
	}
	function getLikelyConfiguredCredStorage(configDir, credStorage) {
		return credStorage === "keyring" ? "keyring" : credStorage !== "auto" ? DEFAULT_CRED_STORAGE : getLikelyAutoCredStorage(configDir);
	}
	function getLikelyEffectiveCredStorage(configDir) {
		let config2 = {}, credStorageOverride = process.env[TOKEN_STORAGE_ENV];
		if (typeof credStorageOverride < "u") return getLikelyConfiguredCredStorage(configDir, parseCredStorage(credStorageOverride, TOKEN_STORAGE_ENV));
		try {
			let parsed = readGlobalConfigFile(getConfigFilePath(configDir));
			config2 = {
				...parsed,
				credStorage: parseCredStorage(parsed.credStorage)
			};
		} catch (error) {
			if (!(isErrnoException(error) && error.code === "ENOENT")) throw error;
		}
		return getLikelyConfiguredCredStorage(configDir, config2.credStorage);
	}
	0 && (module.exports = {
		CRED_STORAGE_CONFIG_VALUES,
		CRED_STORAGE_VALUES,
		DEFAULT_CRED_STORAGE,
		authConfigHasUsableTokenData,
		authConfigSchema,
		credStorageSchema,
		defaultAuthConfig,
		defaultGlobalConfig,
		deleteAuthConfig,
		deleteAuthConfigFile,
		getAuthConfigFilePath,
		getCachePath,
		getConfigFilePath,
		getDataPath,
		getDefaultAuthConfig,
		getGlobalPathConfig,
		getLikelyEffectiveCredStorage,
		globalConfigSchema,
		guidanceConfigSchema,
		parseAuthConfig,
		parseAuthFileConfig,
		parseGlobalConfig,
		readAuthConfig,
		readAuthConfigFile,
		readAuthFileConfig,
		readConfigFile,
		readGlobalConfigFile,
		telemetryConfigSchema,
		tryReadAuthConfig,
		updatesConfigSchema,
		writeAuthConfig,
		writeAuthConfigFile,
		writeConfigFile,
		writeGlobalConfigFile
	});
}));
var require_token_error = /* @__PURE__ */ __commonJSMin(((exports, module) => {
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
	var token_error_exports = {};
	__export(token_error_exports, { VercelOidcTokenError: () => VercelOidcTokenError });
	module.exports = __toCommonJS(token_error_exports);
	var VercelOidcTokenError = class extends Error {
		constructor(message, cause) {
			super(message);
			this.name = "VercelOidcTokenError";
			this.cause = cause;
		}
		toString() {
			if (this.cause) return `${this.name}: ${this.message}: ${this.cause}`;
			return `${this.name}: ${this.message}`;
		}
	};
	0 && (module.exports = { VercelOidcTokenError });
}));
var require_token_io = /* @__PURE__ */ __commonJSMin(((exports, module) => {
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
	var token_io_exports = {};
	__export(token_io_exports, {
		findRootDir: () => findRootDir,
		getUserDataDir: () => getUserDataDir
	});
	module.exports = __toCommonJS(token_io_exports);
	var import_path = __toESM(__require("path"));
	var import_fs = __toESM(__require("fs"));
	var import_os = __toESM(__require("os"));
	var import_token_error = require_token_error();
	function findRootDir() {
		try {
			let dir = process.cwd();
			while (dir !== import_path.default.dirname(dir)) {
				const pkgPath = import_path.default.join(dir, ".vercel");
				if (import_fs.default.existsSync(pkgPath)) return dir;
				dir = import_path.default.dirname(dir);
			}
		} catch (_e) {
			throw new import_token_error.VercelOidcTokenError("Token refresh only supported in node server environments");
		}
		return null;
	}
	function getUserDataDir() {
		if (process.env.XDG_DATA_HOME) return process.env.XDG_DATA_HOME;
		switch (import_os.default.platform()) {
			case "darwin": return import_path.default.join(import_os.default.homedir(), "Library/Application Support");
			case "linux": return import_path.default.join(import_os.default.homedir(), ".local/share");
			case "win32":
				if (process.env.LOCALAPPDATA) return process.env.LOCALAPPDATA;
				return null;
			default: return null;
		}
	}
	0 && (module.exports = {
		findRootDir,
		getUserDataDir
	});
}));
var require_oauth = /* @__PURE__ */ __commonJSMin(((exports, module) => {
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
	var oauth_exports = {};
	__export(oauth_exports, {
		processTokenResponse: () => processTokenResponse,
		refreshTokenRequest: () => refreshTokenRequest
	});
	module.exports = __toCommonJS(oauth_exports);
	var import_os = __require("os");
	const VERCEL_ISSUER = "https://vercel.com";
	const VERCEL_CLI_CLIENT_ID = "cl_HYyOPBNtFMfHhaUn9L4QPfTZz6TP47bp";
	const userAgent = `@vercel/oidc node-${process.version} ${(0, import_os.platform)()} (${(0, import_os.arch)()}) ${(0, import_os.hostname)()}`;
	let _tokenEndpoint = null;
	async function getTokenEndpoint() {
		if (_tokenEndpoint) return _tokenEndpoint;
		const response = await fetch(`${VERCEL_ISSUER}/.well-known/openid-configuration`, { headers: { "user-agent": userAgent } });
		if (!response.ok) throw new Error("Failed to discover OAuth endpoints");
		const metadata = await response.json();
		if (!metadata || typeof metadata.token_endpoint !== "string") throw new Error("Invalid OAuth discovery response");
		const endpoint = metadata.token_endpoint;
		_tokenEndpoint = endpoint;
		return endpoint;
	}
	async function refreshTokenRequest(options) {
		const tokenEndpoint = await getTokenEndpoint();
		return await fetch(tokenEndpoint, {
			method: "POST",
			headers: {
				"Content-Type": "application/x-www-form-urlencoded",
				"user-agent": userAgent
			},
			body: new URLSearchParams({
				client_id: VERCEL_CLI_CLIENT_ID,
				grant_type: "refresh_token",
				...options
			})
		});
	}
	async function processTokenResponse(response) {
		const json = await response.json();
		if (!response.ok) {
			const errorMsg = typeof json === "object" && json && "error" in json ? String(json.error) : "Token refresh failed";
			return [new Error(errorMsg)];
		}
		if (typeof json !== "object" || json === null) return [/* @__PURE__ */ new Error("Invalid token response")];
		if (typeof json.access_token !== "string") return [/* @__PURE__ */ new Error("Missing access_token in response")];
		if (json.token_type !== "Bearer") return [/* @__PURE__ */ new Error("Invalid token_type in response")];
		if (typeof json.expires_in !== "number") return [/* @__PURE__ */ new Error("Missing expires_in in response")];
		return [null, json];
	}
	0 && (module.exports = {
		processTokenResponse,
		refreshTokenRequest
	});
}));
var require_auth_errors = /* @__PURE__ */ __commonJSMin(((exports, module) => {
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
	var auth_errors_exports = {};
	__export(auth_errors_exports, {
		AccessTokenMissingError: () => AccessTokenMissingError,
		RefreshAccessTokenFailedError: () => RefreshAccessTokenFailedError
	});
	module.exports = __toCommonJS(auth_errors_exports);
	var AccessTokenMissingError = class extends Error {
		constructor() {
			super("No authentication found. Please log in with the Vercel CLI (vercel login).");
			this.name = "AccessTokenMissingError";
		}
	};
	var RefreshAccessTokenFailedError = class extends Error {
		constructor(cause) {
			super("Failed to refresh authentication token.");
			this.name = "RefreshAccessTokenFailedError";
			if (cause !== void 0) this.cause = cause;
		}
	};
	0 && (module.exports = {
		AccessTokenMissingError,
		RefreshAccessTokenFailedError
	});
}));
var require_token_util = /* @__PURE__ */ __commonJSMin(((exports, module) => {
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
	var token_util_exports = {};
	__export(token_util_exports, {
		assertVercelOidcTokenResponse: () => assertVercelOidcTokenResponse,
		findProjectInfo: () => findProjectInfo,
		getTokenPayload: () => getTokenPayload,
		getVercelOidcToken: () => getVercelOidcToken,
		getVercelOidcTokenFromCli: () => getVercelOidcTokenFromCli,
		getVercelToken: () => getVercelToken,
		isExpired: () => isExpired,
		loadToken: () => loadToken,
		saveToken: () => saveToken
	});
	module.exports = __toCommonJS(token_util_exports);
	var path = __toESM(__require("path"));
	var fs = __toESM(__require("fs"));
	var import_cli_exec = require_dist$1();
	var import_cli_config = require_dist();
	var import_token_error = require_token_error();
	var import_token_io = require_token_io();
	var import_oauth = require_oauth();
	var import_auth_errors = require_auth_errors();
	async function getVercelToken(options) {
		const configDir = (0, import_cli_config.getGlobalPathConfig)();
		const authConfig = (0, import_cli_config.tryReadAuthConfig)(configDir);
		if (!authConfig || !authConfig.token && !authConfig.refreshToken) throw new import_auth_errors.AccessTokenMissingError();
		if (isValidAccessToken(authConfig, options?.expirationBufferMs)) return authConfig.token;
		if (!authConfig.refreshToken) {
			(0, import_cli_config.writeAuthConfig)(configDir, {});
			throw new import_auth_errors.RefreshAccessTokenFailedError("No refresh token available");
		}
		try {
			const tokenResponse = await (0, import_oauth.refreshTokenRequest)({ refresh_token: authConfig.refreshToken });
			const [tokensError, tokens] = await (0, import_oauth.processTokenResponse)(tokenResponse);
			if (tokensError || !tokens) {
				(0, import_cli_config.writeAuthConfig)(configDir, {});
				throw new import_auth_errors.RefreshAccessTokenFailedError(tokensError);
			}
			const updatedConfig = {
				token: tokens.access_token,
				expiresAt: Math.floor(Date.now() / 1e3) + tokens.expires_in,
				refreshToken: tokens.refresh_token
			};
			(0, import_cli_config.writeAuthConfig)(configDir, updatedConfig);
			return updatedConfig.token;
		} catch (error) {
			(0, import_cli_config.writeAuthConfig)(configDir, {});
			if (error instanceof import_auth_errors.AccessTokenMissingError || error instanceof import_auth_errors.RefreshAccessTokenFailedError) throw error;
			throw new import_auth_errors.RefreshAccessTokenFailedError(error);
		}
	}
	function isValidAccessToken(authConfig, expirationBufferMs = 0) {
		if (!authConfig.token) return false;
		if (typeof authConfig.expiresAt !== "number") return true;
		const nowInSeconds = Math.floor(Date.now() / 1e3);
		const bufferInSeconds = expirationBufferMs / 1e3;
		return authConfig.expiresAt >= nowInSeconds + bufferInSeconds;
	}
	async function getVercelOidcTokenFromCli(projectId, teamId) {
		const args = [
			"project",
			"token",
			projectId,
			"--format=json"
		];
		if (teamId) args.push("--scope", teamId);
		try {
			const { stdout } = await (0, import_cli_exec.execVercelCli)(args);
			let parsedOutput;
			if (typeof stdout !== "string") throw new import_token_error.VercelOidcTokenError("Failed to refresh OIDC token: `vercel project token` did not return stdout");
			try {
				parsedOutput = JSON.parse(stdout);
			} catch {
				throw new import_token_error.VercelOidcTokenError("Failed to refresh OIDC token: `vercel project token` returned invalid JSON: " + stdout);
			}
			assertVercelOidcTokenResponse(parsedOutput);
			return parsedOutput;
		} catch (error) {
			if (error instanceof import_token_error.VercelOidcTokenError) throw error;
			let message = error instanceof Error ? error.message : "";
			const stderr = error instanceof import_cli_exec.VercelCliError ? error.stderr?.trim() : void 0;
			if (stderr && !message.includes(stderr)) message = `${message}
${stderr}`.trim();
			throw new import_token_error.VercelOidcTokenError(message ? `Failed to refresh OIDC token with the Vercel CLI: ${message}` : "Failed to refresh OIDC token with the Vercel CLI");
		}
	}
	async function getVercelOidcToken(authToken, projectId, teamId) {
		const url = `https://api.vercel.com/v1/projects/${projectId}/token?source=vercel-oidc-refresh${teamId ? `&teamId=${teamId}` : ""}`;
		const res = await fetch(url, {
			method: "POST",
			headers: { Authorization: `Bearer ${authToken}` }
		});
		if (!res.ok) throw new import_token_error.VercelOidcTokenError(`Failed to refresh OIDC token: ${res.statusText}`);
		const tokenRes = await res.json();
		assertVercelOidcTokenResponse(tokenRes);
		return tokenRes;
	}
	function assertVercelOidcTokenResponse(res) {
		if (!res || typeof res !== "object") throw new TypeError("Vercel OIDC token is malformed. Expected an object.");
		if (!("token" in res) || typeof res.token !== "string") throw new TypeError("Vercel OIDC token is malformed. Expected a string-valued token property.");
	}
	function findProjectInfo() {
		const dir = (0, import_token_io.findRootDir)();
		if (!dir) throw new import_token_error.VercelOidcTokenError("Unable to find project root directory. Have you linked your project with `vc link?`");
		const prjPath = path.join(dir, ".vercel", "project.json");
		if (!fs.existsSync(prjPath)) throw new import_token_error.VercelOidcTokenError("project.json not found, have you linked your project with `vc link?`");
		const prj = JSON.parse(fs.readFileSync(prjPath, "utf8"));
		if (typeof prj.projectId !== "string" && typeof prj.orgId !== "string") throw new TypeError("Expected a string-valued projectId property. Try running `vc link` to re-link your project.");
		return {
			projectId: prj.projectId,
			teamId: prj.orgId
		};
	}
	function saveToken(token, projectId) {
		const dir = (0, import_token_io.getUserDataDir)();
		if (!dir) throw new import_token_error.VercelOidcTokenError("Unable to find user data directory. Please reach out to Vercel support.");
		const tokenPath = path.join(dir, "com.vercel.token", `${projectId}.json`);
		const tokenJson = JSON.stringify(token);
		fs.mkdirSync(path.dirname(tokenPath), {
			mode: 504,
			recursive: true
		});
		fs.writeFileSync(tokenPath, tokenJson);
		fs.chmodSync(tokenPath, 432);
	}
	function loadToken(projectId) {
		const dir = (0, import_token_io.getUserDataDir)();
		if (!dir) throw new import_token_error.VercelOidcTokenError("Unable to find user data directory. Please reach out to Vercel support.");
		const tokenPath = path.join(dir, "com.vercel.token", `${projectId}.json`);
		if (!fs.existsSync(tokenPath)) return null;
		const token = JSON.parse(fs.readFileSync(tokenPath, "utf8"));
		assertVercelOidcTokenResponse(token);
		return token;
	}
	function getTokenPayload(token) {
		const tokenParts = token.split(".");
		if (tokenParts.length !== 3) throw new import_token_error.VercelOidcTokenError("Invalid token.");
		const base64 = tokenParts[1].replace(/-/g, "+").replace(/_/g, "/");
		const padded = base64.padEnd(base64.length + (4 - base64.length % 4) % 4, "=");
		return JSON.parse(Buffer.from(padded, "base64").toString("utf8"));
	}
	function isExpired(token, bufferMs = 0) {
		return token.exp * 1e3 < Date.now() + bufferMs;
	}
	0 && (module.exports = {
		assertVercelOidcTokenResponse,
		findProjectInfo,
		getTokenPayload,
		getVercelOidcToken,
		getVercelOidcTokenFromCli,
		getVercelToken,
		isExpired,
		loadToken,
		saveToken
	});
}));
export { require_auth_errors, require_dist, require_token_error, require_token_util };
