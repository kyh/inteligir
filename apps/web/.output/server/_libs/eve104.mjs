const connectionFastPaths = /* @__PURE__ */ new WeakMap();
const sessionFastPaths = /* @__PURE__ */ new WeakMap();
function withConnectionFastPaths(e, t) {
	return connectionFastPaths.set(e, t), e;
}
function getConnectionFastPaths(e) {
	return connectionFastPaths.get(e);
}
function withSessionFastPaths(e, t) {
	return sessionFastPaths.set(e, t), e;
}
function getSessionJobsRoot(e) {
	return sessionFastPaths.get(e)?.jobsRoot;
}
function getSessionSkillsRoot(e) {
	return sessionFastPaths.get(e)?.skillsRoot;
}
function forwardSessionFastPaths(e, t, n) {
	let r = sessionFastPaths.get(e);
	if (r === void 0) return t;
	if (n === void 0) return sessionFastPaths.set(t, r), t;
	let { jobsRoot: i, runFast: a, skillsRoot: o, spawnBounded: s } = r;
	return sessionFastPaths.set(t, {
		...i !== void 0 && { jobsRoot: i },
		...a !== void 0 && { runFast: (e) => a({
			...e,
			signal: n(e.signal)
		}) },
		...o !== void 0 && { skillsRoot: o },
		...s !== void 0 && { spawnBounded: (e) => s({
			...e,
			signal: n(e.signal)
		}) }
	}), t;
}
async function runInternalCommand(e, t) {
	let n = sessionFastPaths.get(e)?.runFast;
	if (n !== void 0) return await n(t);
	let { maxOutputBytes: r, mutates: i, ...a } = t;
	return await e.run(a);
}
async function spawnBoundedCommand(e, t) {
	let n = sessionFastPaths.get(e)?.spawnBounded;
	return n !== void 0 && t.stdin !== !0 ? await n(t) : await e.spawn(t);
}
export { forwardSessionFastPaths, getConnectionFastPaths, getSessionJobsRoot, getSessionSkillsRoot, runInternalCommand, spawnBoundedCommand, withConnectionFastPaths, withSessionFastPaths };
