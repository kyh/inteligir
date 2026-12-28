import { getSessionSkillsRoot, runInternalCommand } from "./eve104.mjs";
const MODEL_HOME_ROOT = `$HOME`;
`${MODEL_HOME_ROOT}`;
const sandboxHomeCache = /* @__PURE__ */ new WeakMap();
async function resolveSandboxSkillRoot(e) {
	let t = sessionSkillsRoot(e.sandbox);
	return t === void 0 ? await resolveSandboxModelPath({
		path: "$HOME/.agents/skills",
		sandbox: e.sandbox
	}) : t;
}
async function resolveSandboxModelPath(e) {
	if (e.path === `$EVE_SKILLS_DIR` || e.path.startsWith(`$EVE_SKILLS_DIR/`)) {
		let t = sessionSkillsRoot(e.sandbox);
		return t === void 0 ? e.path : replacePrefix(e.path, "$EVE_SKILLS_DIR", t);
	}
	let t = homePrefixOf(e.path);
	if (t === void 0) return e.path;
	let n = await resolveSandboxHome(e.sandbox);
	return (n === null || n === `/`) && (e.path === `$HOME/.agents/skills` || e.path.startsWith(`$HOME/.agents/skills/`)) ? e.sandbox.resolvePath(`skills${e.path.slice(20)}`) : n === null ? e.path : replacePrefix(e.path, t, n);
}
async function resolveSandboxSkillWritePath(e) {
	let t = await resolveSandboxSkillRoot({ sandbox: e.sandbox });
	return `${t === `/` ? `` : t}/${e.name}/${e.relativePath}`;
}
function sessionSkillsRoot(e) {
	let t = getSessionSkillsRoot(e);
	return t !== void 0 && isUsableSandboxDirectory(t) ? normalizeSandboxDirectory(t) : void 0;
}
function replacePrefix(e, t, n) {
	let r = e.slice(t.length);
	return r.length === 0 ? n : `${n === `/` ? `` : n}${r}`;
}
async function resolveSandboxHome(e) {
	let t = sandboxHomeCache.get(e);
	if (t !== void 0) return await t;
	let n = probeSandboxHome(e).then((t) => (t === null && sandboxHomeCache.delete(e), t));
	return sandboxHomeCache.set(e, n), await n;
}
async function probeSandboxHome(e) {
	try {
		let t = await runInternalCommand(e, { command: `printf '%s\\n' "$HOME"` });
		if (t.exitCode !== 0) return null;
		let n = t.stdout.trim();
		return isUsableSandboxDirectory(n) ? normalizeSandboxDirectory(n) : null;
	} catch {
		return null;
	}
}
function homePrefixOf(e) {
	if (e === MODEL_HOME_ROOT || e.startsWith(`${MODEL_HOME_ROOT}/`)) return MODEL_HOME_ROOT;
	if (e === `~` || e.startsWith(`~/`)) return `~`;
}
function isUsableSandboxDirectory(e) {
	return e.length > 0 && e.startsWith(`/`) && !e.includes(`\0`) && !e.includes(`
`) && !e.includes(`\r`);
}
function normalizeSandboxDirectory(e) {
	return e === `/` ? e : e.replace(/\/+$/, ``);
}
export { resolveSandboxModelPath, resolveSandboxSkillRoot, resolveSandboxSkillWritePath };
