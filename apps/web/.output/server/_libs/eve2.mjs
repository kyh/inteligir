import { join, resolve } from "node:path";
function resolveDevelopmentStateDirectory(e) {
	let t = process.env["EVE_DEV_STATE_DIR"];
	return !isEveDevEnvironment() || t === void 0 || t.length === 0 ? join(e, `.eve`) : resolve(e, t);
}
function isEveDevEnvironment() {
	return process.env["EVE_DEV"] === `1`;
}
function isLocalDevelopmentServer() {
	return process.env.VERCEL && process.env.VERCEL_ENV === `development` ? !0 : isEveDevEnvironment();
}
function resolveInstrumentationEnvironment() {
	return isEveDevEnvironment() || process.env.VERCEL_ENV === `development` ? `development` : process.env.VERCEL_ENV === `preview` ? `preview` : `production`;
}
function isEveEvaluationEnvironment() {
	return process.env["EVE_EVALUATION"] === `1`;
}
function resolveEveEvaluationRunId() {
	if (!isEveEvaluationEnvironment()) return;
	let e = process.env["EVE_EVALUATION_RUN_ID"];
	return e === void 0 || e.length === 0 ? void 0 : e;
}
export { isEveDevEnvironment, isLocalDevelopmentServer, resolveDevelopmentStateDirectory, resolveEveEvaluationRunId, resolveInstrumentationEnvironment };
