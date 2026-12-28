import { resolveSandboxModelPath } from "./eve115.mjs";
import { posix } from "node:path";
function prepareFilePathAlias(e) {
	if (typeof e != `object` || !e || Array.isArray(e)) return e;
	let t = e;
	if (Object.hasOwn(t, `filePath`) && t.filePath !== void 0 || typeof t.path != `string`) return e;
	let { path: n, ...r } = t;
	return {
		...r,
		filePath: n
	};
}
async function resolveAbsoluteFilePath(e, t) {
	let n = await resolveSandboxModelPath({
		path: t,
		sandbox: e
	});
	let r = unexpandedRootOf(n);
	if (r !== void 0) throw Error(`Cannot resolve "${t}": the sandbox has no usable ${r}. Use an absolute path or a path relative to the workspace root.`);
	return e.resolvePath(n);
}
function unexpandedRootOf(e) {
	if (e === "$EVE_SKILLS_DIR" || e.startsWith(`\$EVE_SKILLS_DIR/`)) return "$EVE_SKILLS_DIR";
	if (e === `$HOME` || e.startsWith(`$HOME/`) || e === `~` || e.startsWith(`~/`)) return `$HOME`;
}
function normalizeModelPath(e) {
	return posix.normalize(e);
}
export { normalizeModelPath, prepareFilePathAlias, resolveAbsoluteFilePath };
