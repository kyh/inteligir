import "./eve3.mjs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { existsSync, readFileSync, realpathSync } from "node:fs";
const STAMPED_PACKAGE_VERSION = `1.10.0`;
function readStampedPackageVersion() {
	return STAMPED_PACKAGE_VERSION.startsWith(`__`) ? void 0 : STAMPED_PACKAGE_VERSION;
}
let cachedPackageInfo;
let cachedPackageLocation;
const WORKFLOW_SOURCE_MODULE_ALIASES = {
	"eve/workflow": `src/internal/workflow/index.ts`,
	"eve/experimental/workflow": `src/public/experimental/workflow/index.ts`,
	workflow: `src/internal/workflow/index.ts`,
	"eve/workflow/api": `src/public/workflow/api.ts`,
	"workflow/api": `src/internal/workflow/runtime.ts`,
	"workflow/runtime": `src/internal/workflow/runtime.ts`,
	"workflow/internal/builtins": `src/internal/workflow/builtins.ts`
};
const WORKFLOW_MODULE_ALIASES = {
	"workflow/errors": `src/compiled/@workflow/errors/index.js`,
	"workflow/internal/private": `src/compiled/@workflow/core/private.js`
};
[...Object.keys(WORKFLOW_SOURCE_MODULE_ALIASES), ...Object.keys(WORKFLOW_MODULE_ALIASES)];
function resolveCurrentModulePath() {
	return typeof import.meta.filename == `string` && isAbsolute(import.meta.filename) ? import.meta.filename : resolveCurrentModulePathFromStack();
}
function resolveCurrentModulePathFromStack() {
	let e = Error.prepareStackTrace;
	try {
		Error.prepareStackTrace = (e, t) => t;
		let e = Error().stack?.[0]?.getFileName();
		if (typeof e != `string` || e.length === 0) throw Error(`Failed to resolve the current module path from the stack trace.`);
		return e.startsWith(`file:`) ? fileURLToPath(e) : e;
	} finally {
		Error.prepareStackTrace = e;
	}
}
const packageRequire = createRequire(resolveCurrentModulePath());
function tryResolveVerifiedPackageRoot(e) {
	try {
		let t = realpathSync.native(e);
		return tryReadInstalledPackageInfo(t, "eve") === void 0 ? void 0 : dirname(t);
	} catch {
		return;
	}
}
function findNearestVerifiedPackageRoot(e) {
	let t = e;
	for (;;) {
		let e = tryResolveVerifiedPackageRoot(join(t, `package.json`));
		if (e !== void 0) return e;
		let n = dirname(t);
		if (n === t) return;
		t = n;
	}
}
function tryResolveDirectBuildLocation(e) {
	let t = dirname(e);
	for (;;) {
		if (basename(t) === `dist`) {
			let e = tryResolveVerifiedPackageRoot(join(dirname(t), `package.json`));
			if (e !== void 0) return {
				packageBuildRoot: t,
				packageRoot: e
			};
		}
		let e = dirname(t);
		if (e === t) return;
		t = e;
	}
}
function isSourceCheckout(e) {
	return existsSync(join(e, `src`, `internal`, `application`, `package.ts`));
}
function findNearestSourceCheckoutRoot(e) {
	let t = e;
	for (;;) {
		if (isSourceCheckout(t)) return t;
		let e = dirname(t);
		if (e === t) return;
		t = e;
	}
}
function tryCreatePackageLocation(e) {
	if (isSourceCheckout(e)) return {
		packageBuildRoot: null,
		packageRoot: e
	};
	let t = join(e, `dist`);
	if (existsSync(t)) return {
		packageBuildRoot: t,
		packageRoot: e
	};
}
function resolveSelfPackageJsonPath(e) {
	return createRequire(e).resolve(`eve/package.json`);
}
function resolvePackageLocationFromModulePath(e, t = resolveSelfPackageJsonPath) {
	let n = realpathSync.native(e);
	let r = tryResolveDirectBuildLocation(n);
	if (r !== void 0) return r;
	let i = findNearestVerifiedPackageRoot(dirname(n));
	if (i !== void 0 && isSourceCheckout(i)) return {
		packageBuildRoot: null,
		packageRoot: i
	};
	try {
		let e = tryResolveVerifiedPackageRoot(t(n));
		let r = e === void 0 ? void 0 : tryCreatePackageLocation(e);
		if (r !== void 0) return r;
	} catch {}
	let a = i === void 0 ? void 0 : tryCreatePackageLocation(i);
	if (a !== void 0) return a;
	throw Error(`Failed to resolve the eve package root from "${e}".`);
}
function resolvePackageLocation() {
	return cachedPackageLocation ??= resolvePackageLocationFromModulePath(resolveCurrentModulePath()), cachedPackageLocation;
}
function resolvePackageRoot() {
	return resolvePackageLocation().packageRoot;
}
function tryResolvePackageRoot() {
	try {
		return resolvePackageRoot();
	} catch {
		return;
	}
}
function tryResolveLocalPackageRoot(e) {
	try {
		let t = realpathSync.native(e);
		let n = tryResolveDirectBuildLocation(t);
		if (n !== void 0) return n.packageRoot;
		let r = findNearestSourceCheckoutRoot(dirname(t));
		return r === void 0 ? void 0 : tryResolveVerifiedPackageRoot(join(r, `package.json`));
	} catch {
		return;
	}
}
function normalizeInstalledPackageInfo(e) {
	let t = e;
	if (typeof t.name == `string` && typeof t.version == `string`) return {
		name: t.name,
		version: t.version
	};
}
function tryReadInstalledPackageInfo(e, t) {
	let n = normalizeInstalledPackageInfo(JSON.parse(readFileSync(e, `utf8`)));
	if (n?.name === t) return n;
}
function tryResolveSelfPackageInfo() {
	try {
		return tryReadInstalledPackageInfo(packageRequire.resolve(`eve/package.json`), "eve");
	} catch {
		return;
	}
}
function resolveInstalledPackageInfo() {
	if (cachedPackageInfo) return cachedPackageInfo;
	let e = tryResolveLocalPackageRoot(resolveCurrentModulePath());
	let t = e === void 0 ? void 0 : tryReadInstalledPackageInfo(join(e, `package.json`), "eve");
	if (t) return cachedPackageInfo = t, cachedPackageInfo;
	let n = readStampedPackageVersion();
	return n === void 0 ? (cachedPackageInfo = tryResolveSelfPackageInfo() ?? {
		name: "eve",
		version: `0.0.0`
	}, cachedPackageInfo) : (cachedPackageInfo = {
		name: "eve",
		version: n
	}, cachedPackageInfo);
}
function readWorkflowVersionFromManifest(e) {
	let t = e;
	for (let e of [
		t.devDependencies,
		t.dependencies,
		t.peerDependencies
	]) {
		let t = e?.[`@workflow/core`];
		if (typeof t == `string` && t.trim().length > 0) return t;
	}
}
function resolveExpectedWorkflowVersion() {
	let e = tryResolvePackageRoot();
	if (e !== void 0) try {
		return readWorkflowVersionFromManifest(JSON.parse(readFileSync(join(e, `package.json`), `utf8`)));
	} catch {}
	try {
		return readWorkflowVersionFromManifest(JSON.parse(readFileSync(packageRequire.resolve(`eve/package.json`), `utf8`)));
	} catch {
		return;
	}
}
function isPathInsideOrEqual(e, t) {
	let n = relative(resolve(t), resolve(e));
	return n === `` || n !== `..` && !n.startsWith(`..${sep}`) && !isAbsolute(n);
}
export { isPathInsideOrEqual, resolveExpectedWorkflowVersion, resolveInstalledPackageInfo };
