import { frameworkTool } from "./eve40.mjs";
import { defineJsonSchema, prepareJsonSchema } from "./eve27.mjs";
import { defineTool } from "./eve100.mjs";
import { toolOutput } from "./eve113.mjs";
import "./eve135.mjs";
const EDIT_FILE_INPUT_SCHEMA = prepareJsonSchema({
	type: `object`,
	properties: {
		path: {
			type: `string`,
			description: `Path to the file to edit (relative or absolute).`
		},
		edits: {
			type: `array`,
			items: {
				type: `object`,
				properties: {
					oldText: {
						type: `string`,
						description: `Exact text to replace. It must be unique in the original file and must not overlap any other edits[].oldText.`
					},
					newText: {
						type: `string`,
						description: `Replacement text.`
					}
				},
				required: [`oldText`, `newText`]
			},
			description: `One or more targeted replacements, each matched against the original file, not incrementally.`
		}
	},
	required: [`path`, `edits`]
}, prepareEditArguments);
const EDIT_FILE_OUTPUT_SCHEMA = defineJsonSchema({
	type: `object`,
	properties: {
		path: { type: `string` },
		replacements: { type: `integer` }
	},
	required: [`path`, `replacements`],
	additionalProperties: !1
});
const editFile = frameworkTool(defineTool({
	label: { start: (e) => typeof e.path == `string` ? `Edit ${e.path}` : `Edit` },
	description: `Edit a single file using exact text replacement. Every edits[].oldText must match a unique, non-overlapping region of the original file. Make all changes to one file in a single call, and merge changes to the same block or nearby lines into one edit. Do not include large unchanged regions just to connect distant changes.`,
	inputSchema: EDIT_FILE_INPUT_SCHEMA,
	outputSchema: EDIT_FILE_OUTPUT_SCHEMA,
	async execute(e, t) {
		let { path: n, edits: r } = e;
		if (!Array.isArray(r) || r.length === 0) throw Error(`Edit tool input is invalid. edits must contain at least one replacement.`);
		let i = await t.getSandbox();
		let a = await resolveEditPath(i, n);
		let throwIfAborted = () => {
			if (t.abortSignal.aborted) throw Error(`Operation aborted`);
		};
		return await withFileMutationQueue(`${t.session.id}\0${a}`, async () => {
			throwIfAborted();
			let [e, t] = await Promise.all([i.readBinaryFile({ path: a }), readFileMode(i, a)]);
			if (throwIfAborted(), e === null) throw Error(`Could not edit file: ${n}. Error code: ENOENT.`);
			let { bom: o, text: s } = splitBom(decodeUtf8(e, n));
			let c = detectLineEnding(s);
			let l = applyEditsToNormalizedContent(normalizeToLF(s), r, n);
			throwIfAborted();
			let u = restoreLineEndings(l, c);
			return await i.writeTextFile({
				path: a,
				content: o + u
			}), t !== void 0 && t !== DEFAULT_FILE_MODE && await restoreFileMode(i, a, t), {
				path: n,
				replacements: r.length
			};
		});
	},
	toModelOutput: (e) => toolOutput.text(`Successfully replaced ${e.replacements} block(s) in ${e.path}.`)
}));
const DEFAULT_FILE_MODE = `644`;
async function readFileMode(e, t) {
	try {
		let n = quoteShell(t);
		let r = await e.run({ command: `stat -L -c %a -- ${n} 2>/dev/null || stat -L -f %Lp -- ${n} 2>/dev/null` });
		let i = r.stdout.trim();
		return r.exitCode === 0 && /^[0-7]{3,4}$/u.test(i) ? i : void 0;
	} catch {
		return;
	}
}
async function restoreFileMode(e, t, n) {
	try {
		await e.run({ command: `chmod ${n} -- ${quoteShell(t)}` });
	} catch {}
}
function quoteShell(e) {
	return `'${e.replaceAll(`'`, `'\\''`)}'`;
}
const UTF8 = new TextDecoder(`utf-8`, {
	fatal: !0,
	ignoreBOM: !0
});
function decodeUtf8(e, t) {
	try {
		return UTF8.decode(e);
	} catch {
		throw Error(`Could not edit file: ${t}. It is not valid UTF-8 text.`);
	}
}
function prepareEditArguments(e) {
	if (!isRecord(e)) return e;
	let t = { ...e };
	if (typeof t.path != `string` && typeof t.filePath == `string` && (t.path = t.filePath, delete t.filePath), typeof t.edits == `string`) try {
		let e = JSON.parse(t.edits);
		Array.isArray(e) ? t.edits = e : isSingleEdit(e) && (t.edits = [e]);
	} catch {}
	else isSingleEdit(t.edits) && (t.edits = [t.edits]);
	if (typeof t.oldText != `string` || typeof t.newText != `string`) return t;
	let { oldText: n, newText: r, ...i } = t;
	let a = Array.isArray(i.edits) ? [...i.edits] : [];
	return a.push({
		oldText: n,
		newText: r
	}), {
		...i,
		edits: a
	};
}
function isRecord(e) {
	return typeof e == `object` && !!e && !Array.isArray(e);
}
function isSingleEdit(e) {
	return isRecord(e) && typeof e.oldText == `string` && typeof e.newText == `string`;
}
const UNICODE_SPACES = /[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g;
const HOME_PREFIX = /^(?:~|\$HOME)(?=\/|$)/u;
const editSandboxHomeCache = /* @__PURE__ */ new WeakMap();
async function resolveEditHome(e) {
	let t = editSandboxHomeCache.get(e);
	if (t !== void 0) return await t;
	let n = probeEditHome(e).then((t) => (t === `` && editSandboxHomeCache.delete(e), t));
	return editSandboxHomeCache.set(e, n), await n;
}
async function probeEditHome(e) {
	try {
		let t = await e.run({ command: `printf '%s' "$HOME"` });
		if (t.exitCode !== 0) return ``;
		let n = t.stdout.trim();
		return n.length === 0 || !n.startsWith(`/`) || n.includes(`\0`) || n.includes(`
`) || n.includes(`\r`) ? `` : n === `/` ? n : n.replace(/\/+$/, ``);
	} catch {
		return ``;
	}
}
async function resolveEditPath(e, t) {
	let n = t.replace(UNICODE_SPACES, ` `);
	n.startsWith(`@`) && (n = n.slice(1));
	let r = HOME_PREFIX.exec(n)?.[0];
	if (r !== void 0) {
		let i = await resolveEditHome(e);
		if (i === ``) throw Error(`Could not edit file: ${t}. The sandbox has no $HOME.`);
		n = `${i === `/` ? `` : i}${n.slice(r.length)}` || `/`;
	} else n.startsWith(`file://`) && (n = decodeURIComponent(new URL(n).pathname));
	return e.resolvePath(n);
}
const fileMutationQueues = /* @__PURE__ */ new Map();
async function withFileMutationQueue(e, t) {
	let n = fileMutationQueues.get(e) ?? Promise.resolve();
	let r;
	let i = new Promise((e) => {
		r = e;
	});
	let a = n.then(() => i);
	fileMutationQueues.set(e, a), await n;
	try {
		return await t();
	} finally {
		r(), fileMutationQueues.get(e) === a && fileMutationQueues.delete(e);
	}
}
function splitBom(e) {
	return e.startsWith(`﻿`) ? {
		bom: `﻿`,
		text: e.slice(1)
	} : {
		bom: ``,
		text: e
	};
}
function detectLineEnding(e) {
	let t = e.indexOf(`\r
`);
	let n = e.indexOf(`
`);
	return n === -1 || t === -1 ? `
` : t < n ? `\r
` : `
`;
}
function normalizeToLF(e) {
	return e.replace(/\r\n/g, `
`).replace(/\r/g, `
`);
}
function restoreLineEndings(e, t) {
	return t === `\r
` ? e.replace(/\n/g, `\r
`) : e;
}
function normalizeForFuzzyMatch(e) {
	return e.normalize(`NFKC`).split(`
`).map((e) => e.trimEnd()).join(`
`).replace(/[\u2018\u2019\u201A\u201B]/g, `'`).replace(/[\u201C\u201D\u201E\u201F]/g, `"`).replace(/[\u2010\u2011\u2012\u2013\u2014\u2015\u2212]/g, `-`).replace(/[\u00A0\u2002-\u200A\u202F\u205F\u3000]/g, ` `);
}
function splitLinesWithEndings(e) {
	return e.match(/[^\n]*\n|[^\n]+/g) ?? [];
}
function getLineSpans(e) {
	let t = 0;
	return splitLinesWithEndings(e).map((e) => {
		let n = {
			start: t,
			end: t + e.length
		};
		return t = n.end, n;
	});
}
function getReplacementLineRange(e, t) {
	let n = t.matchIndex;
	let r = t.matchIndex + t.matchLength;
	let i = e.findIndex((e) => n >= e.start && n < e.end);
	if (i === -1) throw Error(`Replacement range is outside the base content.`);
	let a = i;
	for (; a < e.length && e[a].end < r;) a++;
	if (a >= e.length) throw Error(`Replacement range is outside the base content.`);
	return {
		startLine: i,
		endLine: a + 1
	};
}
function applyReplacements(e, t, n = 0) {
	let r = e;
	for (let e = t.length - 1; e >= 0; e--) {
		let i = t[e];
		let a = i.matchIndex - n;
		r = r.substring(0, a) + i.newText + r.substring(a + i.matchLength);
	}
	return r;
}
function applyReplacementsPreservingUnchangedLines(e, t, n) {
	let r = splitLinesWithEndings(e);
	let i = getLineSpans(t);
	if (r.length !== i.length) throw Error(`Cannot preserve unchanged lines because the base content has a different line count.`);
	let a = [];
	let o = [...n].sort((e, t) => e.matchIndex - t.matchIndex);
	for (let e of o) {
		let t = getReplacementLineRange(i, e);
		let n = a.at(-1);
		n && t.startLine < n.endLine ? (n.endLine = Math.max(n.endLine, t.endLine), n.replacements.push(e)) : a.push({
			...t,
			replacements: [e]
		});
	}
	let s = 0;
	let c = ``;
	for (let e of a) {
		c += r.slice(s, e.startLine).join(``);
		let n = i[e.startLine].start;
		let a = i[e.endLine - 1].end;
		c += applyReplacements(t.slice(n, a), e.replacements, n), s = e.endLine;
	}
	return c += r.slice(s).join(``), c;
}
function fuzzyFindText(e, t) {
	let n = e.indexOf(t);
	if (n !== -1) return {
		found: !0,
		index: n,
		matchLength: t.length,
		usedFuzzyMatch: !1
	};
	let r = normalizeForFuzzyMatch(t);
	let i = normalizeForFuzzyMatch(e).indexOf(r);
	return i === -1 ? {
		found: !1,
		index: -1,
		matchLength: 0,
		usedFuzzyMatch: !1
	} : {
		found: !0,
		index: i,
		matchLength: r.length,
		usedFuzzyMatch: !0
	};
}
function countOccurrences(e, t, n) {
	if (!n) return e.split(t).length - 1;
	let r = normalizeForFuzzyMatch(e);
	let i = normalizeForFuzzyMatch(t);
	return r.split(i).length - 1;
}
function getNotFoundError(e, t, n) {
	return Error(n === 1 ? `Could not find the exact text in ${e}. The old text must match exactly including all whitespace and newlines.` : `Could not find edits[${t}] in ${e}. The oldText must match exactly including all whitespace and newlines.`);
}
function getDuplicateError(e, t, n, r) {
	return Error(n === 1 ? `Found ${r} occurrences of the text in ${e}. The text must be unique. Please provide more context to make it unique.` : `Found ${r} occurrences of edits[${t}] in ${e}. Each oldText must be unique. Please provide more context to make it unique.`);
}
function getEmptyOldTextError(e, t, n) {
	return Error(n === 1 ? `oldText must not be empty in ${e}.` : `edits[${t}].oldText must not be empty in ${e}.`);
}
function getNoChangeError(e, t) {
	return Error(t === 1 ? `No changes made to ${e}. The replacement produced identical content. This might indicate an issue with special characters or the text not existing as expected.` : `No changes made to ${e}. The replacements produced identical content.`);
}
function applyEditsToNormalizedContent(e, t, n) {
	let r = t.map((e) => ({
		oldText: normalizeToLF(e.oldText),
		newText: normalizeToLF(e.newText)
	}));
	for (let e = 0; e < r.length; e++) if (r[e].oldText.length === 0) throw getEmptyOldTextError(n, e, r.length);
	let i = r.some((t) => fuzzyFindText(e, t.oldText).usedFuzzyMatch);
	let a = i ? normalizeForFuzzyMatch(e) : e;
	let o = [];
	for (let e = 0; e < r.length; e++) {
		let t = r[e];
		let i = fuzzyFindText(a, t.oldText);
		if (!i.found) throw getNotFoundError(n, e, r.length);
		let s = countOccurrences(a, t.oldText, i.usedFuzzyMatch);
		if (s > 1) throw getDuplicateError(n, e, r.length, s);
		o.push({
			editIndex: e,
			matchIndex: i.index,
			matchLength: i.matchLength,
			newText: t.newText
		});
	}
	o.sort((e, t) => e.matchIndex - t.matchIndex);
	for (let e = 1; e < o.length; e++) {
		let t = o[e - 1];
		let r = o[e];
		if (t.matchIndex + t.matchLength > r.matchIndex) throw Error(`edits[${t.editIndex}] and edits[${r.editIndex}] overlap in ${n}. Merge them into one edit or target disjoint regions.`);
	}
	let s = i ? applyReplacementsPreservingUnchangedLines(e, a, o) : applyReplacements(a, o);
	if (e === s) throw getNoChangeError(n, r.length);
	return s;
}
export { editFile };
