import { contextScopeValue, withContextScopeValue } from "./eve14.mjs";
const DISABLED_PRINCIPAL_TYPES = /* @__PURE__ */ new Set([`anonymous`, `runtime`]);
const PRINCIPAL_SCOPE_TRACKER = Symbol.for(`eve.principalScopeTracker`);
async function trackPrincipalScope(e) {
	let t = { used: !1 };
	return {
		value: await withContextScopeValue(PRINCIPAL_SCOPE_TRACKER, t, e),
		used: t.used
	};
}
function principalScope(e) {
	let t = e.current;
	if (t === null || DISABLED_PRINCIPAL_TYPES.has(t.principalType)) return null;
	let n = contextScopeValue(PRINCIPAL_SCOPE_TRACKER);
	return n !== void 0 && (n.used = !0), t.principalType === `local-dev` ? `local-dev` : JSON.stringify([
		t.principalType,
		t.authenticator,
		t.issuer ?? null,
		t.principalId
	]);
}
export { principalScope, trackPrincipalScope };
