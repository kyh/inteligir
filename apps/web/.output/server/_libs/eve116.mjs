import { defineDynamic as defineDynamic$1 } from "./eve36.mjs";
const DEFINED_AGENT = Symbol.for(`eve.defined-agent`);
const defineDynamic = defineDynamic$1;
function defineAgent(e) {
	return Object.defineProperty(e, DEFINED_AGENT, {
		configurable: !0,
		value: !0
	}), e;
}
function isDefinedAgent(e) {
	return typeof e == `object` && !!e && Reflect.get(e, DEFINED_AGENT) === !0;
}
export { defineAgent, defineDynamic, isDefinedAgent };
