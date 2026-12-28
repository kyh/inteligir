import { frameworkTool, promotesToTask } from "./eve40.mjs";
import { defineJsonSchema } from "./eve27.mjs";
import { defineTool } from "./eve100.mjs";
import { toolOutput } from "./eve113.mjs";
import { executeBashOnSandbox, resolveBashYieldSeconds } from "./eve132.mjs";
import { toolLabel } from "./eve109.mjs";
function createBashInputSchema(e) {
	return defineJsonSchema({
		type: `object`,
		properties: {
			command: {
				type: `string`,
				description: `The shell command to execute.`
			},
			timeout: {
				type: `number`,
				description: `Seconds to wait. Explicit values up to 120 kill on expiry; omit or pass >120 to wait up to ${e}s then continue as a background task.`
			}
		},
		required: [`command`],
		additionalProperties: !1
	});
}
const BASH_INPUT_SCHEMA = createBashInputSchema(120);
const BASH_OUTPUT_SCHEMA = defineJsonSchema({ oneOf: [{
	type: `object`,
	properties: {
		status: { const: `completed` },
		exitCode: { type: `number` },
		stderr: { type: `string` },
		stdout: { type: `string` },
		truncated: { type: `boolean` }
	},
	required: [
		`status`,
		`exitCode`,
		`stderr`,
		`stdout`,
		`truncated`
	],
	additionalProperties: !1
}, {
	type: `object`,
	properties: {
		status: { const: `running` },
		pid: { type: `number` },
		outputDirectory: { type: `string` },
		message: { type: `string` },
		stderr: { type: `string` },
		stdout: { type: `string` },
		truncated: { type: `boolean` }
	},
	required: [
		`status`,
		`pid`,
		`outputDirectory`,
		`message`,
		`stderr`,
		`stdout`,
		`truncated`
	],
	additionalProperties: !1
}] });
function createBashTool(e = {}) {
	let t = resolveBashYieldSeconds(e.yieldSeconds);
	return frameworkTool(defineTool({
		label: { start: (e) => toolLabel(`Run`, e.command) },
		description: `Execute a shell command in the workspace. Pass an explicit \`timeout\` (up to 120s) to kill on expiry, or omit / pass >120s to wait up to ${t}s then continue as a background task whose result arrives on completion. Returns stdout, then any stderr under \`[stderr]\` (or \`(no output)\`); non-zero exits end with \`[exit code: N]\`.`,
		execute: promotesToTask(async (e, n) => {
			let r = e;
			let i = r.timeout !== void 0 && Number.isFinite(r.timeout) && r.timeout <= 120 ? `kill` : `background`;
			return await executeBashOnSandbox(await n.getSandbox(), r, {
				abortSignal: n.abortSignal,
				onTimeout: i,
				yieldSeconds: t
			});
		}),
		inputSchema: t === 120 ? BASH_INPUT_SCHEMA : createBashInputSchema(t),
		outputSchema: BASH_OUTPUT_SCHEMA,
		toModelOutput: bashModelOutput
	}));
}
const bash = createBashTool();
const BASH_OUTPUT_KEYS = /* @__PURE__ */ new Set([
	`exitCode`,
	`message`,
	`outputDirectory`,
	`pid`,
	`status`,
	`stderr`,
	`stdout`,
	`truncated`
]);
function bashModelOutput(e) {
	if (typeof e == `string`) return toolOutput.text(e);
	if (!isBashResult(e)) return toolOutput.json(e);
	let t = [e.stdout, e.stderr && `[stderr]\n${e.stderr}`].filter((e) => e.length > 0).map((e) => e.endsWith(`
`) ? e : `${e}\n`).join(`
`);
	return e.status === `running` ? toolOutput.text(`${t}${e.message}`) : e.exitCode === 0 ? toolOutput.text(t === `` ? `(no output)` : t) : toolOutput.errorText(`${t}[exit code: ${e.exitCode}]`);
}
function isBashResult(e) {
	if (typeof e != `object` || !e) return !1;
	let t = e;
	return Object.keys(t).every((e) => BASH_OUTPUT_KEYS.has(e)) && typeof t.stdout == `string` && typeof t.stderr == `string` && (t.status === `completed` && typeof t.exitCode == `number` || t.status === `running` && typeof t.message == `string`);
}
export { BASH_INPUT_SCHEMA, BASH_OUTPUT_SCHEMA, bash, createBashTool };
