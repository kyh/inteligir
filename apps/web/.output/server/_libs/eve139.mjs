import { normalizeModelPath, prepareFilePathAlias, resolveAbsoluteFilePath } from "./eve137.mjs";
import { frameworkTool } from "./eve40.mjs";
import { SandboxKey, contextStorage } from "./eve14.mjs";
import { defineJsonSchema, prepareJsonSchema } from "./eve27.mjs";
import { defineTool } from "./eve100.mjs";
import { toolOutput, toolOutputPart } from "./eve113.mjs";
import { toolLabel } from "./eve109.mjs";
import { detectImageMediaType, hasPdfHeader, inlinesSandboxRefAsBytes } from "./eve20.mjs";
import { readMediaMetadata } from "./eve138.mjs";
import { capLineLength } from "./eve133.mjs";
import { basename } from "node:path";
async function executeReadFileOnSandbox(e, t) {
	let { filePath: n, offset: r, limit: i } = t;
	let a = await resolveAbsoluteFilePath(e, n);
	let o = normalizeModelPath(a);
	let s = await e.readBinaryFile({ path: a });
	if (s === null) throw Error(`File not found: ${o}. Verify the path exists and is accessible in the sandbox.`);
	if (hasPdfHeader(s)) return buildFileReadResult(s, o, `application/pdf`);
	let c = decodeUtf8(s);
	if (c === void 0 || c.includes(`\0`)) {
		let e = detectImageMediaType(s);
		if (e !== void 0) return buildFileReadResult(s, o, e);
		throw Error(`File "${o}" appears to be a binary file. read_file only supports text files, PNG, JPEG, GIF, or WebP images, and PDFs.`);
	}
	let l = r ?? 1;
	let u = i ?? 2e3;
	if (l < 1) throw Error(`offset must be >= 1. Received: ${l}.`);
	let d = c.split(`
`);
	let f = d.length > 0 && d[d.length - 1] === `` ? d.length - 1 : d.length;
	if (f === 0) {
		if (l > 1) throw Error(`offset ${l} is past the end of the file (0 lines). Use the default offset to read an empty file.`);
	} else if (l > f) throw Error(`offset ${l} is past the end of the file (${f} lines).`);
	if (f === 0) return {
		content: ``,
		path: o,
		totalLines: 0,
		truncated: !1
	};
	let p = l - 1;
	let m = Math.min(p + u, f);
	let h = d.slice(p, m);
	let g = [];
	let _ = 0;
	let v = !1;
	for (let e = 0; e < h.length; e++) {
		let t = `${l + e}: ${capLineLength(h[e] ?? ``)}`;
		let n = Buffer.byteLength(t, `utf8`) + 1;
		if (_ + n > 51200 && g.length > 0) {
			v = !0;
			break;
		}
		g.push(t), _ += n;
	}
	let y = g.join(`
`);
	let b = l + g.length - 1;
	return b < f || v ? {
		content: y,
		nextOffset: b + 1,
		path: o,
		totalLines: f,
		truncated: !0
	} : {
		content: y,
		path: o,
		totalLines: f,
		truncated: !1
	};
}
function decodeUtf8(e) {
	try {
		return new TextDecoder(`utf-8`, { fatal: !0 }).decode(e);
	} catch {
		return;
	}
}
function buildFileReadResult(e, t, n) {
	let r = readMediaMetadata(e, n);
	let i = n === `application/pdf`;
	if (!inlinesSandboxRefAsBytes({
		...r,
		path: t
	})) throw Error(i ? `PDF "${t}" is ${e.byteLength} bytes; read_file shows PDFs up to 20 MiB. Split it or extract its text in the sandbox first.` : `Image "${t}" is ${describeImage(r)}; read_file shows images up to 3 MiB and 8000 pixels per side. Resize or crop it in the sandbox first.`);
	let a = r.pages === void 0 ? `` : `, ${r.pages} ${r.pages === 1 ? `page` : `pages`}`;
	return {
		content: `${i ? `PDF` : `Image`} ${t} (${n}, ${e.byteLength} bytes${a}).`,
		file: r,
		path: t,
		totalLines: 0,
		truncated: !1
	};
}
function describeImage(e) {
	let t = `${e.size} bytes`;
	return e.width === void 0 ? t : `${e.width}x${e.height} pixels, ${t}`;
}
const READ_FILE_INPUT_SCHEMA = prepareJsonSchema({
	type: `object`,
	properties: {
		filePath: {
			type: `string`,
			description: `The path to the file to read: absolute, relative to the workspace root, or beginning with ~/ or $HOME/.`
		},
		limit: {
			type: `integer`,
			minimum: 1,
			description: `Maximum number of lines to return. Defaults to 2000.`
		},
		offset: {
			type: `integer`,
			minimum: 1,
			description: `1-based line number to start from. Defaults to 1.`
		}
	},
	required: [`filePath`],
	additionalProperties: !1
}, prepareFilePathAlias);
const READ_FILE_OUTPUT_SCHEMA = defineJsonSchema({
	type: `object`,
	properties: {
		content: { type: `string` },
		file: {
			type: `object`,
			properties: {
				height: {
					type: `integer`,
					minimum: 1
				},
				mediaType: { type: `string` },
				pages: {
					type: `integer`,
					minimum: 1
				},
				size: {
					type: `integer`,
					minimum: 0
				},
				width: {
					type: `integer`,
					minimum: 1
				}
			},
			required: [`mediaType`, `size`],
			additionalProperties: !1
		},
		nextOffset: {
			type: `integer`,
			minimum: 1
		},
		path: { type: `string` },
		totalLines: {
			type: `integer`,
			minimum: 0
		},
		truncated: { type: `boolean` }
	},
	required: [
		`content`,
		`path`,
		`totalLines`,
		`truncated`
	],
	additionalProperties: !1
});
const readFile = frameworkTool(defineTool({
	label: { start: (e) => toolLabel(`Read`, e.filePath) },
	description: "Read the contents of a file. Supports text files, images (PNG, JPEG, GIF, WebP), and PDFs, including `Attached file <path>` references. Images and PDFs are sent as attachments.\nText is returned with a `<line>: ` prefix on each line; the prefix is not part of the file. Output stops at `limit` lines or 50 KB, whichever is hit first. Use `offset` and `limit` for large files, in large windows rather than tiny slices. When you need the full file, continue with `offset` until complete.",
	async execute(e, t) {
		return await executeReadFileOnSandbox(await t.getSandbox(), e);
	},
	inputSchema: READ_FILE_INPUT_SCHEMA,
	outputSchema: READ_FILE_OUTPUT_SCHEMA,
	async toModelOutput(e) {
		if (!isReadFileResult(e)) return typeof e == `string` ? toolOutput.text(e) : toolOutput.json(e);
		if (e.file === void 0) return toolOutput.text(formatReadFileModelOutput(e));
		let t = await contextStorage.getStore()?.get(SandboxKey)?.get();
		let n = t == null ? null : await t.readBinaryFile({ path: await resolveAbsoluteFilePath(t, e.path) });
		return n === null ? toolOutput.text(`${e.content} The file could not be loaded.`) : n.byteLength === e.file.size ? toolOutput.content([toolOutputPart.text(e.content), toolOutputPart.file(Buffer.from(n).toString(`base64`), {
			filename: basename(e.path),
			mediaType: e.file.mediaType
		})]) : toolOutput.text(`${e.content} The file changed after it was read; read it again.`);
	}
}));
const READ_FILE_OUTPUT_KEYS = /* @__PURE__ */ new Set([
	`content`,
	`file`,
	`nextOffset`,
	`path`,
	`totalLines`,
	`truncated`
]);
function isReadFileResult(e) {
	if (typeof e != `object` || !e) return !1;
	let t = e;
	return Object.keys(t).every((e) => READ_FILE_OUTPUT_KEYS.has(e)) && typeof t.content == `string` && typeof t.path == `string` && typeof t.totalLines == `number` && typeof t.truncated == `boolean`;
}
function formatReadFileModelOutput(e) {
	if (e.totalLines === 0) return `[${e.path}: empty file]`;
	if (!e.truncated) return e.content;
	let t = e.nextOffset === void 0 ? e.totalLines : e.nextOffset - 1;
	let n = e.nextOffset === void 0 ? `` : ` Use offset=${e.nextOffset} to read more.`;
	return `${e.content}\n[Truncated: showing through line ${t} of ${e.totalLines}.${n}]`;
}
export { READ_FILE_INPUT_SCHEMA, READ_FILE_OUTPUT_SCHEMA, readFile };
