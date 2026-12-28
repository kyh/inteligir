import { defineJsonSchema } from "./eve27.mjs";
const SUBAGENT_TOOL_INPUT_SCHEMA = defineJsonSchema({
	type: `object`,
	properties: { message: {
		type: `string`,
		description: `Self-contained instructions for the agent.`
	} },
	required: [`message`],
	additionalProperties: !1
});
export { SUBAGENT_TOOL_INPUT_SCHEMA };
