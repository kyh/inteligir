import { normalizeModelPath, prepareFilePathAlias, resolveAbsoluteFilePath } from "./eve137.mjs";
import { frameworkTool } from "./eve40.mjs";
import { defineJsonSchema, prepareJsonSchema } from "./eve27.mjs";
import { defineTool } from "./eve100.mjs";
import { toolOutput } from "./eve113.mjs";
import { toolLabel } from "./eve109.mjs";
import { runInternalCommand } from "./eve104.mjs";
import { shellQuote } from "./eve126.mjs";
async function executeWriteFileOnSandbox(e, t) {
	let { filePath: n, content: r } = t;
	let i = await resolveAbsoluteFilePath(e, n);
	let a = normalizeModelPath(i);
	let o = (await runInternalCommand(e, { command: `test -e ${shellQuote(i)}` })).exitCode === 0;
	return await e.writeTextFile({
		content: r,
		path: i
	}), {
		existed: o,
		path: a
	};
}
const WRITE_FILE_INPUT_SCHEMA = prepareJsonSchema({
	type: `object`,
	properties: {
		content: {
			type: `string`,
			description: `Complete replacement file contents.`
		},
		filePath: {
			type: `string`,
			description: `The path to the file to write: absolute, relative to the workspace root, or beginning with ~/ or $HOME/.`
		}
	},
	required: [`content`, `filePath`],
	additionalProperties: !1
}, prepareFilePathAlias);
const WRITE_FILE_OUTPUT_SCHEMA = defineJsonSchema({
	type: `object`,
	properties: {
		existed: { type: `boolean` },
		path: { type: `string` }
	},
	required: [`existed`, `path`],
	additionalProperties: !1
});
const writeFile = frameworkTool(defineTool({
	label: { start: (e) => toolLabel(`Write`, e.filePath) },
	description: "Write a file to the local filesystem, creating missing parent directories and overwriting any existing file at the path.\nPrefer `edit_file` for targeted changes to existing files.",
	async execute(e, t) {
		return await executeWriteFileOnSandbox(await t.getSandbox(), e);
	},
	inputSchema: WRITE_FILE_INPUT_SCHEMA,
	outputSchema: WRITE_FILE_OUTPUT_SCHEMA,
	toModelOutput: writeFileModelOutput
}));
const WRITE_FILE_OUTPUT_KEYS = /* @__PURE__ */ new Set([`existed`, `path`]);
function writeFileModelOutput(e) {
	return typeof e == `string` ? toolOutput.text(e) : isWriteFileResult(e) ? toolOutput.text(e.existed ? `Overwrote ${e.path}.` : `Wrote ${e.path}.`) : toolOutput.json(e);
}
function isWriteFileResult(e) {
	if (typeof e != `object` || !e) return !1;
	let t = e;
	return Object.keys(t).every((e) => WRITE_FILE_OUTPUT_KEYS.has(e)) && typeof t.path == `string` && typeof t.existed == `boolean`;
}
export { WRITE_FILE_INPUT_SCHEMA, WRITE_FILE_OUTPUT_SCHEMA, writeFile };
