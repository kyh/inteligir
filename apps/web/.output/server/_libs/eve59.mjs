import { b as b$1, c as c$1, l as l$1, p as p$1, pe, s as s$1, ve } from "./eve58.mjs";
import { W } from "./eve24.mjs";
function a(e, t) {
	let n = Error.captureStackTrace;
	n?.(e, t);
}
const o = Symbol.for(`nodejs.util.inspect.custom`);
function s(e) {
	return `code` in e ? `\`${e.code}\`` : `dim` in e ? e.dim : e.text;
}
function c(e) {
	return `code` in e ? c$1(e.code) : `dim` in e ? l$1(e.dim) : e.text;
}
function l(e) {
	return e.type === `docs` ? `docs: ${e.url}` : e.segments.map(s).join(``);
}
function u(e) {
	return e.type === `docs` ? s$1(e.url) : e.segments.map(c).join(``);
}
function d(e) {
	let t = [e.title.map(s).join(``)];
	return e.details.forEach((n, r) => {
		let i = r === e.details.length - 1, a = i ? `╰▶ ` : `├▶ `, o = i ? `   ` : `│  `;
		l(n).split(`
`).forEach((e, n) => {
			t.push(`${n === 0 ? a : o}${e}`);
		});
	}), t.join(`
`);
}
function f(e) {
	let t = e.title.map(c).join(``);
	return p$1(t, e.details.map(u));
}
var p = class extends Error {
	fatal = !0;
	#e;
	constructor(e) {
		super(d(e)), this.#e = e;
	}
	[o]() {
		let e = f(this.#e), t = this.message.split(`
`).length, n = (this.stack ?? ``).split(`
`).slice(t).join(`
`);
		return n ? `${this.name}: ${e}\n${n}` : `${this.name}: ${e}`;
	}
	toString() {
		return `${this.name}: ${f(this.#e)}`;
	}
};
var m = class extends p {
	name = `NotInWorkflowContextError`;
	constructor(e, t) {
		super({
			title: [{ code: e }, { text: ` can only be called inside a workflow function` }],
			details: [{
				type: `docs`,
				url: t
			}]
		});
	}
};
var h = class extends p {
	name = `NotInStepContextError`;
	constructor(e, t) {
		super({
			title: [{ code: e }, { text: ` can only be called inside a step function` }],
			details: [{
				type: `docs`,
				url: t
			}]
		});
	}
};
var g = class extends p {
	name = `NotInWorkflowOrStepContextError`;
	constructor(e, t) {
		super({
			title: [{ code: e }, { text: ` can only be called inside a workflow or step function` }],
			details: [{
				type: `docs`,
				url: t
			}]
		});
	}
};
const _ = Symbol.for(`WORKFLOW_CONTEXT`);
var y = class extends p {
	name = `UnavailableInWorkflowContextError`;
	constructor(e, t) {
		let n = globalThis[_]?.workflowName, r = (() => {
			if (!n) return null;
			let e = n.match(/^(workflow\/|step\/)(.*)$/);
			return e ? [{ dim: e[1] }, { text: e[2] }] : [{ text: n }];
		})(), i = r ? {
			type: `plain`,
			segments: [
				{ text: `this call was made from the ` },
				...r,
				{ text: ` workflow context.` }
			]
		} : {
			type: `plain`,
			segments: [{ text: `this call was made from a workflow context.` }]
		};
		super({
			title: [{ code: e }, { text: ` cannot be called from a workflow context.` }],
			details: [
				{
					type: `plain`,
					segments: [{ text: `calling this in a workflow context can cause determinism issues.` }]
				},
				i,
				{
					type: `docs`,
					url: t
				}
			]
		});
	}
};
function b(e, t, n) {
	let r = new m(e, t);
	throw a(r, n), r;
}
function x(e, t, n) {
	let r = new h(e, t);
	throw a(r, n), r;
}
function S(e, t, n) {
	let r = new g(e, t);
	throw a(r, n), r;
}
function w(i, a = {}, o) {
	if (typeof i != `object` || !i || Array.isArray(i)) throw new W(`setAttributes requires a plain object, got ${i === null ? `null` : Array.isArray(i) ? `array` : typeof i}`);
	let s = Object.entries(i).map(([e, t]) => ({
		key: e,
		value: t === void 0 ? null : t
	}));
	if (s.length === 0) return s;
	let c = a.allowReservedAttributes === !0;
	try {
		ve(s, { allowReservedAttributes: c }), o && pe({
			changes: s,
			writer: o,
			...c ? { allowReservedAttributes: !0 } : {}
		});
	} catch (e) {
		throw e instanceof b$1 ? new W(e.message) : e;
	}
	return s;
}
export { S, _, b, g, h, m, w, x, y };
