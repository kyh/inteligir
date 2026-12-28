const e = `vercel.ai.error`;
const t = Symbol.for(e);
var n = class n extends Error {
	constructor({ name: e, message: n, cause: r }) {
		super(n), this[t] = !0, this.name = e, this.cause = r;
	}
	static isInstance(t) {
		return n.hasMarker(t, e);
	}
	static hasMarker(e, t) {
		let n = Symbol.for(t);
		return typeof e == `object` && !!e && n in e && typeof e[n] == `boolean` && e[n] === !0;
	}
};
const s = `AI_APICallError`;
const c = `vercel.ai.error.${s}`;
const ee = Symbol.for(c);
var l = class extends n {
	constructor({ message: e, url: t, requestBodyValues: n, statusCode: r, responseHeaders: i, responseBody: a, cause: o, isRetryable: c = r != null && (r === 408 || r === 409 || r === 429 || r >= 500), data: l }) {
		super({
			name: s,
			message: e,
			cause: o
		}), this[ee] = !0, this.url = t, this.requestBodyValues = n, this.statusCode = r, this.responseHeaders = i, this.responseBody = a, this.isRetryable = c, this.data = l;
	}
	static isInstance(e) {
		return n.hasMarker(e, c);
	}
};
const f = `AI_DecisionRefusalError`;
const p = `vercel.ai.error.${f}`;
const m = Symbol.for(p);
var re = class extends n {
	constructor({ questionIds: e, provider: t, modelId: n, message: r = `Decision model "${n}" from provider "${t}" refused ${e.length === 1 ? `question` : `questions`} ${e.map((e) => JSON.stringify(e)).join(`, `)}.` }) {
		super({
			name: f,
			message: r
		}), this[m] = !0, this.questionIds = e, this.provider = t, this.modelId = n;
	}
	static isInstance(e) {
		return n.hasMarker(e, p);
	}
};
function b(e) {
	return e == null ? `unknown error` : typeof e == `string` ? e : e instanceof Error ? e.toString() : JSON.stringify(e);
}
const Y = `AI_TypeValidationError`;
const X = `vercel.ai.error.${Y}`;
const ye = Symbol.for(X);
var be = class e extends n {
	constructor({ value: e, cause: t, context: n }) {
		let r = `Type validation failed`;
		if (n?.field && (r += ` for ${n.field}`), n?.entityName || n?.entityId) {
			r += ` (`;
			let e = [];
			n.entityName && e.push(n.entityName), n.entityId && e.push(`id: "${n.entityId}"`), r += e.join(`, `), r += `)`;
		}
		super({
			name: Y,
			message: `${r}: Value: ${JSON.stringify(e)}.\nError message: ${b(t)}`,
			cause: t
		}), this[ye] = !0, this.value = e, this.context = n;
	}
	static isInstance(e) {
		return n.hasMarker(e, X);
	}
	static wrap({ value: t, cause: n, context: r }) {
		return e.isInstance(n) && n.value === t && n.context?.field === r?.field && n.context?.entityName === r?.entityName && n.context?.entityId === r?.entityId ? n : new e({
			value: t,
			cause: n,
			context: r
		});
	}
};
export { b, be, l, re };
