const FRAMEWORK_TOOL = Symbol.for(`eve.framework-tool`);
function frameworkTool(e) {
	return Object.defineProperty(e, FRAMEWORK_TOOL, {
		enumerable: !0,
		value: !0
	}), e;
}
function isFrameworkTool(e) {
	return Reflect.get(e, FRAMEWORK_TOOL) === !0;
}
const INTERACTION_ONLY = Symbol.for(`eve.interaction-only`);
function isInteractionOnly(e) {
	return (typeof e == `function` || typeof e == `object` && !!e) && Reflect.get(e, INTERACTION_ONLY) === !0;
}
function markInteractionOnly(e) {
	return Object.defineProperty(e, INTERACTION_ONLY, {
		enumerable: !0,
		value: !0
	}), e;
}
const PROMOTES_TO_TASK = Symbol.for(`eve.promotes-to-task`);
function promotesToTask(e) {
	return Object.defineProperty(e, PROMOTES_TO_TASK, { value: !0 }), e;
}
function isPromotesToTask(e) {
	return (typeof e == `function` || typeof e == `object` && !!e) && Reflect.get(e, PROMOTES_TO_TASK) === !0;
}
function markPromotesToTask(e) {
	return Object.defineProperty(e, PROMOTES_TO_TASK, {
		enumerable: !0,
		value: !0
	}), e;
}
export { frameworkTool, isFrameworkTool, isInteractionOnly, isPromotesToTask, markInteractionOnly, markPromotesToTask, promotesToTask };
