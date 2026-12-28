const TASK_TOOL_NAMES = ["eve__task_wait", "eve__task_cancel"];
function isTaskControlTool(e) {
	return TASK_TOOL_NAMES.includes(e);
}
export { isTaskControlTool };
