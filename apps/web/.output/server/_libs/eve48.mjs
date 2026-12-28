import { $i, Ye as Ye$1, Ze as Ze$1, np } from "./eve21.mjs";
const i = `vercel.ai.error`;
const a = Symbol.for(i);
var o = class e extends Error {
	constructor({ name: e, message: t, cause: n }) {
		super(t), this[a] = !0, this.name = e, this.cause = n;
	}
	static isInstance(t) {
		return e.hasMarker(t, i);
	}
	static hasMarker(e, t) {
		let n = Symbol.for(t);
		return typeof e == `object` && !!e && n in e && typeof e[n] == `boolean` && e[n] === !0;
	}
};
const s = `AI_DecisionUnsupportedQuestionTypeError`;
const c = `vercel.ai.error.${s}`;
const l = Symbol.for(c);
var u = class extends o {
	constructor({ questionId: e, questionType: t, provider: n, modelId: r, message: i = `Question "${e}" has type "${t}", which is not supported by provider "${n}" and model "${r}".` }) {
		super({
			name: s,
			message: i
		}), this[l] = !0, this.questionId = e, this.questionType = t, this.provider = n, this.modelId = r;
	}
	static isInstance(e) {
		return o.hasMarker(e, c);
	}
};
const d = `AI_APICallError`;
const f = `vercel.ai.error.${d}`;
const p = Symbol.for(f);
var m = class extends o {
	constructor({ message: e, url: t, requestBodyValues: n, statusCode: r, responseHeaders: i, responseBody: a, cause: o, isRetryable: s = r != null && (r === 408 || r === 409 || r === 429 || r >= 500), data: c }) {
		super({
			name: d,
			message: e,
			cause: o
		}), this[p] = !0, this.url = t, this.requestBodyValues = n, this.statusCode = r, this.responseHeaders = i, this.responseBody = a, this.isRetryable = s, this.data = c;
	}
	static isInstance(e) {
		return o.hasMarker(e, f);
	}
};
const h = `AI_EmptyResponseBodyError`;
const g = `vercel.ai.error.${h}`;
const _ = Symbol.for(g);
var v = class extends o {
	constructor({ message: e = `Empty response body` } = {}) {
		super({
			name: h,
			message: e
		}), this[_] = !0;
	}
	static isInstance(e) {
		return o.hasMarker(e, g);
	}
};
const y = `AI_ExtractionUnsupportedFieldTypeError`;
const b = `vercel.ai.error.${y}`;
const x = Symbol.for(b);
var S = class extends o {
	constructor({ fieldId: e, fieldType: t, provider: n, modelId: r, message: i = `Field "${e}" has type "${t}", which is not supported by provider "${n}" and model "${r}".` }) {
		super({
			name: y,
			message: i
		}), this[x] = !0, this.fieldId = e, this.fieldType = t, this.provider = n, this.modelId = r;
	}
	static isInstance(e) {
		return o.hasMarker(e, b);
	}
};
function C(e) {
	return e == null ? `unknown error` : typeof e == `string` ? e : e instanceof Error ? e.toString() : JSON.stringify(e);
}
const w = `AI_InvalidArgumentError`;
const ee = `vercel.ai.error.${w}`;
const te = Symbol.for(ee);
var T = class extends o {
	constructor({ message: e, cause: t, argument: n }) {
		super({
			name: w,
			message: e,
			cause: t
		}), this[te] = !0, this.argument = n;
	}
	static isInstance(e) {
		return o.hasMarker(e, ee);
	}
};
const ne = `AI_InvalidPromptError`;
const re = `vercel.ai.error.${ne}`;
const ie = Symbol.for(re);
var ae = class extends o {
	constructor({ prompt: e, message: t, cause: n }) {
		super({
			name: ne,
			message: `Invalid prompt: ${t}`,
			cause: n
		}), this[ie] = !0, this.prompt = e;
	}
	static isInstance(e) {
		return o.hasMarker(e, re);
	}
};
const oe = `AI_InvalidResponseDataError`;
const se = `vercel.ai.error.${oe}`;
const ce = Symbol.for(se);
var E = class extends o {
	constructor({ data: e, message: t = `Invalid response data: ${JSON.stringify(e)}.` }) {
		super({
			name: oe,
			message: t
		}), this[ce] = !0, this.data = e;
	}
	static isInstance(e) {
		return o.hasMarker(e, se);
	}
};
const le = `AI_JSONParseError`;
const ue = `vercel.ai.error.${le}`;
const de = Symbol.for(ue);
var D = class extends o {
	constructor({ text: e, cause: t }) {
		super({
			name: le,
			message: `JSON parsing failed: Text: ${e}.\nError message: ${C(t)}`,
			cause: t
		}), this[de] = !0, this.text = e;
	}
	static isInstance(e) {
		return o.hasMarker(e, ue);
	}
};
const fe = `AI_LoadAPIKeyError`;
const pe = `vercel.ai.error.${fe}`;
const me = Symbol.for(pe);
var O = class extends o {
	constructor({ message: e }) {
		super({
			name: fe,
			message: e
		}), this[me] = !0;
	}
	static isInstance(e) {
		return o.hasMarker(e, pe);
	}
};
const he = `AI_NoSuchModelError`;
const ge = `vercel.ai.error.${he}`;
const _e = Symbol.for(ge);
var ve = class extends o {
	constructor({ errorName: e = he, modelId: t, modelType: n, message: r = `No such ${n}: ${t}` }) {
		super({
			name: e,
			message: r
		}), this[_e] = !0, this.modelId = t, this.modelType = n;
	}
	static isInstance(e) {
		return o.hasMarker(e, ge);
	}
};
const ye = `AI_NoSuchProviderReferenceError`;
const be = `vercel.ai.error.${ye}`;
const xe = Symbol.for(be);
var Se = class extends o {
	constructor({ provider: e, reference: t, message: n = `No provider reference found for provider '${e}'. Available providers: ${Object.keys(t).join(`, `)}` }) {
		super({
			name: ye,
			message: n
		}), this[xe] = !0, this.provider = e, this.reference = t;
	}
	static isInstance(e) {
		return o.hasMarker(e, be);
	}
};
const Ce = `AI_TooManyEmbeddingValuesForCallError`;
const we = `vercel.ai.error.${Ce}`;
const Te = Symbol.for(we);
var Ee = class extends o {
	constructor(e) {
		super({
			name: Ce,
			message: `Too many values for a single embedding call. The ${e.provider} model "${e.modelId}" can only embed up to ${e.maxEmbeddingsPerCall} values per call, but ${e.values.length} values were provided.`
		}), this[Te] = !0, this.provider = e.provider, this.modelId = e.modelId, this.maxEmbeddingsPerCall = e.maxEmbeddingsPerCall, this.values = e.values;
	}
	static isInstance(e) {
		return o.hasMarker(e, we);
	}
};
const De = `AI_TypeValidationError`;
const Oe = `vercel.ai.error.${De}`;
const ke = Symbol.for(Oe);
var k = class e extends o {
	constructor({ value: e, cause: t, context: n }) {
		let r = `Type validation failed`;
		if (n?.field && (r += ` for ${n.field}`), n?.entityName || n?.entityId) {
			r += ` (`;
			let e = [];
			n.entityName && e.push(n.entityName), n.entityId && e.push(`id: "${n.entityId}"`), r += e.join(`, `), r += `)`;
		}
		super({
			name: De,
			message: `${r}: Value: ${JSON.stringify(e)}.\nError message: ${C(t)}`,
			cause: t
		}), this[ke] = !0, this.value = e, this.context = n;
	}
	static isInstance(e) {
		return o.hasMarker(e, Oe);
	}
	static wrap({ value: t, cause: n, context: r }) {
		return e.isInstance(n) && n.value === t && n.context?.field === r?.field && n.context?.entityName === r?.entityName && n.context?.entityId === r?.entityId ? n : new e({
			value: t,
			cause: n,
			context: r
		});
	}
};
const Ae = `AI_UnsupportedFunctionalityError`;
const je = `vercel.ai.error.${Ae}`;
const Me = Symbol.for(je);
var A = class extends o {
	constructor({ functionality: e, message: t = `'${e}' functionality not supported.` }) {
		super({
			name: Ae,
			message: t
		}), this[Me] = !0, this.functionality = e;
	}
	static isInstance(e) {
		return o.hasMarker(e, je);
	}
};
function Ne(e) {
	return e === null || typeof e == `string` || typeof e == `number` || typeof e == `boolean` ? !0 : Array.isArray(e) ? e.every(Ne) : typeof e == `object` && Object.entries(e).every(([e, t]) => typeof e == `string` && (t === void 0 || Ne(t)));
}
function Pe(e) {
	return typeof e == `object` && !!e && Object.entries(e).every(([e, t]) => typeof e == `string` && (t === void 0 || Ne(t)));
}
var Fe = class extends Error {
	constructor(e, t) {
		super(e), this.name = `ParseError`, this.type = t.type, this.field = t.field, this.value = t.value, this.line = t.line;
	}
};
function Ie(e) {}
function Le(e) {
	if (typeof e == `function`) throw TypeError("`config` must be an object, got a function instead. Did you mean `createParser({onEvent: fn})`?");
	let { onEvent: t = Ie, onError: n = Ie, onRetry: r = Ie, onComment: i, maxBufferSize: a } = e, o = [], s = 0, c = !0, l, u = ``, d = 0, f, p = !1;
	function m(e) {
		if (p) throw Error("Cannot feed parser: it was terminated after exceeding the configured max buffer size. Call `reset()` to resume parsing.");
		if (c && (c = !1, e.charCodeAt(0) === 239 && e.charCodeAt(1) === 187 && e.charCodeAt(2) === 191 && (e = e.slice(3))), o.length === 0) {
			let t = g(e);
			t !== `` && (o.push(t), s = t.length), h();
			return;
		}
		if (e.indexOf(`
`) === -1 && e.indexOf(`\r`) === -1) {
			o.push(e), s += e.length, h();
			return;
		}
		o.push(e);
		let t = o.join(``);
		o.length = 0, s = 0;
		let n = g(t);
		n !== `` && (o.push(n), s = n.length), h();
	}
	function h() {
		a !== void 0 && (s + u.length <= a || (p = !0, o.length = 0, s = 0, l = void 0, u = ``, d = 0, f = void 0, n(new Fe(`Buffered data exceeded max buffer size of ${a} characters`, { type: `max-buffer-size-exceeded` }))));
	}
	function g(e) {
		let n = 0;
		if (e.indexOf(`\r`) === -1) {
			let r = e.indexOf(`
`, n);
			for (; r !== -1;) {
				if (n === r) {
					d > 0 && t({
						id: l,
						event: f,
						data: u
					}), l = void 0, u = ``, d = 0, f = void 0, n = r + 1, r = e.indexOf(`
`, n);
					continue;
				}
				let i = e.charCodeAt(n);
				if (Re(e, n, i)) {
					let i = e.charCodeAt(n + 5) === 32 ? n + 6 : n + 5, a = e.slice(i, r);
					if (d === 0 && e.charCodeAt(r + 1) === 10) {
						t({
							id: l,
							event: f,
							data: a
						}), l = void 0, u = ``, f = void 0, n = r + 2, r = e.indexOf(`
`, n);
						continue;
					}
					u = d === 0 ? a : `${u}
${a}`, d++;
				} else ze(e, n, i) ? f = e.slice(e.charCodeAt(n + 6) === 32 ? n + 7 : n + 6, r) || void 0 : _(e, n, r);
				n = r + 1, r = e.indexOf(`
`, n);
			}
			return e.slice(n);
		}
		for (; n < e.length;) {
			let t = e.indexOf(`\r`, n), r = e.indexOf(`
`, n), i = -1;
			if (t !== -1 && r !== -1 ? i = t < r ? t : r : t === -1 ? r !== -1 && (i = r) : i = t === e.length - 1 ? -1 : t, i === -1) break;
			_(e, n, i), n = i + 1, e.charCodeAt(n - 1) === 13 && e.charCodeAt(n) === 10 && n++;
		}
		return e.slice(n);
	}
	function _(e, t, n) {
		if (t === n) {
			y();
			return;
		}
		let r = e.charCodeAt(t);
		if (Re(e, t, r)) {
			let r = e.charCodeAt(t + 5) === 32 ? t + 6 : t + 5, i = e.slice(r, n);
			u = d === 0 ? i : `${u}
${i}`, d++;
			return;
		}
		if (ze(e, t, r)) {
			f = e.slice(e.charCodeAt(t + 6) === 32 ? t + 7 : t + 6, n) || void 0;
			return;
		}
		if (r === 105 && e.charCodeAt(t + 1) === 100 && e.charCodeAt(t + 2) === 58) {
			let r = e.slice(e.charCodeAt(t + 3) === 32 ? t + 4 : t + 3, n);
			l = r.includes(`\0`) ? void 0 : r;
			return;
		}
		if (r === 58) {
			if (i) {
				let r = e.slice(t, n);
				i(r.slice(e.charCodeAt(t + 1) === 32 ? 2 : 1));
			}
			return;
		}
		let a = e.slice(t, n), o = a.indexOf(`:`);
		if (o === -1) {
			v(a, ``, a);
			return;
		}
		let s = a.slice(0, o), c = a.charCodeAt(o + 1) === 32 ? 2 : 1;
		v(s, a.slice(o + c), a);
	}
	function v(e, t, i) {
		switch (e) {
			case `event`:
				f = t || void 0;
				break;
			case `data`:
				u = d === 0 ? t : `${u}
${t}`, d++;
				break;
			case `id`:
				l = t.includes(`\0`) ? void 0 : t;
				break;
			case `retry`:
				/^\d+$/.test(t) ? r(parseInt(t, 10)) : n(new Fe(`Invalid \`retry\` value: "${t}"`, {
					type: `invalid-retry`,
					value: t,
					line: i
				}));
				break;
			default: n(new Fe(`Unknown field "${e.length > 20 ? `${e.slice(0, 20)}\u2026` : e}"`, {
				type: `unknown-field`,
				field: e,
				value: t,
				line: i
			}));
		}
	}
	function y() {
		d > 0 && t({
			id: l,
			event: f,
			data: u
		}), l = void 0, u = ``, d = 0, f = void 0;
	}
	function b(e = {}) {
		if (e.consume && o.length > 0) {
			let e = o.join(``);
			_(e, 0, e.length);
		}
		c = !0, l = void 0, u = ``, d = 0, f = void 0, o.length = 0, s = 0, p = !1;
	}
	return {
		feed: m,
		reset: b
	};
}
function Re(e, t, n) {
	return n === 100 && e.charCodeAt(t + 1) === 97 && e.charCodeAt(t + 2) === 116 && e.charCodeAt(t + 3) === 97 && e.charCodeAt(t + 4) === 58;
}
function ze(e, t, n) {
	return n === 101 && e.charCodeAt(t + 1) === 118 && e.charCodeAt(t + 2) === 101 && e.charCodeAt(t + 3) === 110 && e.charCodeAt(t + 4) === 116 && e.charCodeAt(t + 5) === 58;
}
var Be = class extends TransformStream {
	constructor({ onError: e, onRetry: t, onComment: n, maxBufferSize: r } = {}) {
		let i;
		super({
			start(a) {
				i = Le({
					onEvent: (e) => {
						a.enqueue(e);
					},
					onError(t) {
						typeof e == `function` && e(t), (e === `terminate` || t.type === `max-buffer-size-exceeded`) && a.error(t);
					},
					onRetry: t,
					onComment: n,
					maxBufferSize: r
				});
			},
			transform(e) {
				i.feed(e);
			}
		});
	}
};
function Ve(...e) {
	return e.reduce((e, t) => ({
		...e,
		...t
	}), {});
}
function He(e) {
	return Object.fromEntries(Object.entries(e).filter(([e, t]) => t != null));
}
async function Ue(e, t) {
	if (e == null) return;
	let n = t?.abortSignal;
	return new Promise((t, r) => {
		if (n?.aborted) {
			r(We());
			return;
		}
		let i = setTimeout(() => {
			a(), t();
		}, e), a = () => {
			clearTimeout(i), n?.removeEventListener(`abort`, o);
		}, o = () => {
			a(), r(We());
		};
		n?.addEventListener(`abort`, o);
	});
}
function We() {
	return new DOMException(`Delay was aborted`, `AbortError`);
}
function Ge(e) {
	let t = e ?? globalThis.WebSocket;
	if (t == null) throw Error(`No WebSocket implementation available.`);
	return t;
}
function Ke(e) {
	let t = new URL(e);
	return t.protocol === `http:` ? t.protocol = `ws:` : t.protocol === `https:` && (t.protocol = `wss:`), t;
}
const qe = new TextDecoder();
async function Je(e) {
	return typeof e == `string` ? e : e instanceof ArrayBuffer || ArrayBuffer.isView(e) ? qe.decode(e) : typeof Blob < `u` && e instanceof Blob ? e.text() : String(e);
}
async function Ye(e, { highWaterMark: t = 1048576, pollIntervalMs: n = 20, abortSignal: r } = {}) {
	for (; e.readyState === 1 && (e.bufferedAmount ?? 0) > t;) {
		if (r?.aborted === !0) return;
		await Ue(n);
	}
}
function Xe({ url: e, protocols: t, headers: n, webSocket: r, abortSignal: i, onOpen: a, onMessageText: o, onProcessingError: s, onSocketError: c, onClose: l, onAbort: u }) {
	let d, f, p = (e) => {
		f != null && (i?.removeEventListener(`abort`, f), f = void 0);
		try {
			d?.close(e);
		} catch {}
	};
	if (i?.aborted) return u?.(i.reason ?? Error(`Aborted`)), {
		socket: void 0,
		close: p
	};
	try {
		d = new (Ge(r))(e, t, { headers: He(n ?? {}) });
	} catch (e) {
		return s(e), {
			socket: void 0,
			close: p
		};
	}
	i != null && u != null && (f = () => u(i.reason ?? Error(`Aborted`)), i.addEventListener(`abort`, f, { once: !0 }));
	let m = d;
	d.onopen = () => {
		try {
			a?.(m);
		} catch (e) {
			s(e);
		}
	};
	let h = Promise.resolve();
	return d.onmessage = (e) => {
		h = h.then(() => Je(e.data)).then((e) => o(e)).catch(s);
	}, d.onerror = () => {
		h = h.then(() => c?.()).catch(s);
	}, d.onclose = (e) => {
		let t = e, n = typeof t?.code == `number` ? t.code : void 0, r = typeof t?.reason == `string` ? t.reason : void 0;
		h = h.then(() => l?.({
			code: n,
			reason: r
		})).catch(s);
	}, {
		socket: d,
		close: p
	};
}
function Ze(e) {
	let t = !1;
	return new ReadableStream({
		async pull(n) {
			if (!t) try {
				let { value: t, done: r } = await e.next();
				r ? n.close() : n.enqueue(t);
			} catch (e) {
				n.error(e);
			}
		},
		async cancel(n) {
			if (t = !0, e.return) try {
				await e.return(n);
			} catch {}
		}
	});
}
const { btoa: Qe, atob: $e } = globalThis;
function et(e) {
	let t = e.replace(/-/g, `+`).replace(/_/g, `/`), n = $e(t), r = new Uint8Array(n.length);
	for (let e = 0; e < n.length; e++) r[e] = n.charCodeAt(e);
	return r;
}
function j(e) {
	if (typeof globalThis.Buffer?.from == `function`) return globalThis.Buffer.from(e.buffer, e.byteOffset, e.byteLength).toString(`base64`);
	let t = [], n = 4096;
	for (let r = 0; r < e.length; r += n) t.push(String.fromCodePoint(...e.subarray(r, r + n)));
	return Qe(t.join(``));
}
const tt = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Uint8Array.prototype), Symbol.toStringTag).get;
const nt = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, `byteLength`).get;
function rt(e) {
	return ArrayBuffer.isView(e) && tt.call(e) === `Uint8Array`;
}
function it(e) {
	if (typeof e != `object` || !e || !(`byteLength` in e)) return !1;
	try {
		return nt.call(e), !0;
	} catch {
		return !1;
	}
}
function at(e) {
	return rt(e) ? j(e) : e;
}
function ot(e) {
	if (e.type === `stream`) {
		let t = new A({ functionality: `streaming file upload` });
		throw e.stream.cancel(t).catch(() => {}), t;
	}
	return e.type === `text` ? new TextEncoder().encode(e.text) : e.data instanceof Uint8Array ? e.data : rt(e.data) ? new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength) : it(e.data) ? new Uint8Array(e.data) : et(e.data);
}
function st(e) {
	let t = /* @__PURE__ */ new Set(), n = /* @__PURE__ */ new Set(), r = !1, i = !1;
	return new TransformStream({ transform(a, o) {
		switch (a.type) {
			case `text-start`:
			case `text-delta`:
			case `text-end`: return;
			case `tool-input-start`:
				if (a.toolName === e) {
					t.add(a.id), o.enqueue({
						type: `text-start`,
						id: a.id,
						...a.providerMetadata && { providerMetadata: a.providerMetadata }
					});
					return;
				}
				break;
			case `tool-input-delta`:
				if (t.has(a.id)) {
					a.delta.length > 0 && n.add(a.id), o.enqueue({
						type: `text-delta`,
						id: a.id,
						delta: a.delta,
						...a.providerMetadata && { providerMetadata: a.providerMetadata }
					});
					return;
				}
				break;
			case `tool-input-end`:
				if (t.has(a.id)) return;
				break;
			case `tool-call`:
				if (a.toolName === e) {
					n.has(a.toolCallId) || o.enqueue({
						type: `text-delta`,
						id: a.toolCallId,
						delta: a.input,
						...a.providerMetadata && { providerMetadata: a.providerMetadata }
					}), o.enqueue({
						type: `text-end`,
						id: a.toolCallId,
						...a.providerMetadata && { providerMetadata: a.providerMetadata }
					}), r = !0;
					return;
				}
				a.providerExecuted || (i = !0);
				break;
			case `finish`: if (r && !i && a.finishReason.unified === `tool-calls`) {
				o.enqueue({
					...a,
					finishReason: {
						...a.finishReason,
						unified: `stop`
					}
				});
				return;
			}
		}
		o.enqueue(a);
	} });
}
function ct(e, t = {}) {
	let { useArrayBrackets: n = !0 } = t, r = new FormData();
	for (let [t, i] of Object.entries(e)) if (i != null) {
		if (Array.isArray(i)) {
			if (i.length === 1) {
				r.append(t, i[0]);
				continue;
			}
			let e = n ? `${t}[]` : t;
			for (let t of i) r.append(e, t);
		} else r.append(t, i);
	}
	return r;
}
function lt({ id: e, model: t, created: n }) {
	return {
		id: e ?? void 0,
		modelId: t ?? void 0,
		timestamp: n == null ? void 0 : /* @__PURE__ */ new Date(n * 1e3)
	};
}
function ut() {
	return {
		inputTokens: {
			total: void 0,
			noCache: void 0,
			cacheRead: void 0,
			cacheWrite: void 0
		},
		outputTokens: {
			total: void 0,
			text: void 0,
			reasoning: void 0
		},
		raw: void 0
	};
}
function dt({ tools: e = [], providerToolNames: t }) {
	let n = {}, r = {};
	for (let i of e) if (i.type === `provider` && i.id in t) {
		let e = t[i.id];
		n[i.name] = e, r[e] = i.name;
	}
	return {
		toProviderToolName: (e) => n[e] ?? e,
		toCustomToolName: (e) => r[e] ?? e
	};
}
const ft = Symbol.for(`vercel.ai.providerStreamError`);
function pt({ message: e, type: t, code: n, statusCode: r, isRetryable: i, data: a }) {
	let o = {
		message: e,
		type: t,
		code: n,
		statusCode: r,
		isRetryable: i,
		data: a
	};
	return Object.defineProperty(o, ft, { value: !0 }), o;
}
function mt(e) {
	return typeof e == `object` && !!e && e[ft] === !0;
}
function M(e) {
	return Object.fromEntries([...e.headers]);
}
function N(e = globalThis) {
	return e.navigator?.userAgent ? e.navigator.userAgent.toLowerCase() : e.process?.versions?.node ? `node.js/${e.process.version}` : e.EdgeRuntime ? `vercel-edge` : ``;
}
function P(e) {
	return (e instanceof Error || typeof DOMException == `function` && e instanceof DOMException) && (e.name === `AbortError` || e.name === `ResponseAborted` || e.name === `TimeoutError`);
}
const ht = [`fetch failed`, `failed to fetch`];
const gt = /* @__PURE__ */ new Set([
	`ConnectionRefused`,
	`ConnectionClosed`,
	`FailedToOpenSocket`,
	`ECONNRESET`,
	`ECONNREFUSED`,
	`ETIMEDOUT`,
	`EPIPE`,
	`UND_ERR_SOCKET`,
	`UND_ERR_HEADERS_TIMEOUT`,
	`UND_ERR_BODY_TIMEOUT`,
	`UND_ERR_CONNECT_TIMEOUT`
]);
function _t(e) {
	let t = /* @__PURE__ */ new Set(), n = e;
	for (; n instanceof Error && !t.has(n);) {
		t.add(n);
		let e = n;
		if (typeof e.code == `string` && gt.has(e.code)) return e;
		n = n.cause;
	}
}
function F({ error: e, url: t, requestBodyValues: n }) {
	if (P(e)) return e;
	if (e instanceof TypeError && ht.includes(e.message.toLowerCase())) {
		let r = e.cause;
		if (r != null) return new m({
			message: `Cannot connect to API: ${r.message}`,
			cause: r,
			url: t,
			requestBodyValues: n,
			isRetryable: !0
		});
	}
	let r = _t(e);
	return r == null ? e : m.isInstance(e) ? new m({
		message: e.message,
		cause: e.cause,
		url: e.url,
		requestBodyValues: e.requestBodyValues,
		statusCode: e.statusCode,
		responseHeaders: e.responseHeaders,
		responseBody: e.responseBody,
		data: e.data,
		isRetryable: !0
	}) : new m({
		message: `Cannot connect to API: ${e instanceof Error ? e.message : r.message}`,
		cause: e,
		url: t,
		requestBodyValues: n,
		isRetryable: !0
	});
}
const I = `5.0.81`;
function vt(e) {
	if (e == null) return {};
	let t = {};
	if (e instanceof Headers) e.forEach((e, n) => {
		t[n.toLowerCase()] = e;
	});
	else {
		Array.isArray(e) || (e = Object.entries(e));
		for (let [n, r] of e) r != null && (t[n.toLowerCase()] = r);
	}
	return t;
}
function L(e, ...t) {
	let n = new Headers(vt(e)), r = n.get(`user-agent`) || ``;
	return n.set(`user-agent`, [r, ...t].filter(Boolean).join(` `)), Object.fromEntries(n.entries());
}
const yt = () => globalThis.fetch;
const bt = async ({ url: e, headers: t = {}, failedResponseHandler: n, successfulResponseHandler: r, abortSignal: i, fetch: a = yt() }) => {
	try {
		let o = await a(e, {
			method: `DELETE`,
			headers: L(t, `ai-sdk-provider-utils/${I}`, N()),
			signal: i
		}), s = M(o);
		if (!o.ok) {
			let t;
			try {
				t = await n({
					response: o,
					url: e,
					requestBodyValues: {}
				});
			} catch (t) {
				throw P(t) || m.isInstance(t) ? t : new m({
					message: `Failed to process error response`,
					cause: t,
					statusCode: o.status,
					url: e,
					responseHeaders: s,
					requestBodyValues: {}
				});
			}
			throw t.value;
		}
		try {
			return await r({
				response: o,
				url: e,
				requestBodyValues: {}
			});
		} catch (t) {
			throw t instanceof Error && (P(t) || m.isInstance(t)) ? t : new m({
				message: `Failed to process successful response`,
				cause: t,
				statusCode: o.status,
				url: e,
				responseHeaders: s,
				requestBodyValues: {}
			});
		}
	} catch (t) {
		throw F({
			error: t,
			url: e,
			requestBodyValues: {}
		});
	}
};
const xt = [
	{
		mediaType: `image/gif`,
		bytesPrefix: [
			71,
			73,
			70,
			56,
			55,
			97
		]
	},
	{
		mediaType: `image/gif`,
		bytesPrefix: [
			71,
			73,
			70,
			56,
			57,
			97
		]
	},
	{
		mediaType: `image/png`,
		bytesPrefix: [
			137,
			80,
			78,
			71
		]
	},
	{
		mediaType: `image/jpeg`,
		bytesPrefix: [255, 216]
	},
	{
		mediaType: `image/webp`,
		bytesPrefix: [
			82,
			73,
			70,
			70,
			null,
			null,
			null,
			null,
			87,
			69,
			66,
			80
		]
	},
	{
		mediaType: `image/bmp`,
		bytesPrefix: [
			66,
			77,
			null,
			null,
			null,
			null,
			0,
			0,
			0,
			0
		]
	},
	{
		mediaType: `image/tiff`,
		bytesPrefix: [
			73,
			73,
			42,
			0
		]
	},
	{
		mediaType: `image/tiff`,
		bytesPrefix: [
			77,
			77,
			0,
			42
		]
	},
	{
		mediaType: `image/avif`,
		bytesPrefix: [
			0,
			0,
			0,
			null,
			102,
			116,
			121,
			112,
			97,
			118,
			105,
			102
		]
	},
	{
		mediaType: `image/heic`,
		bytesPrefix: [
			0,
			0,
			0,
			null,
			102,
			116,
			121,
			112,
			104,
			101,
			105,
			99
		]
	}
];
const St = [{
	mediaType: `application/pdf`,
	bytesPrefix: [
		37,
		80,
		68,
		70
	]
}];
const Ct = [
	{
		mediaType: `audio/aac`,
		bytesPrefix: [255, 240]
	},
	{
		mediaType: `audio/aac`,
		bytesPrefix: [255, 241]
	},
	{
		mediaType: `audio/aac`,
		bytesPrefix: [255, 248]
	},
	{
		mediaType: `audio/aac`,
		bytesPrefix: [255, 249]
	},
	{
		mediaType: `audio/mpeg`,
		bytesPrefix: [255, 251]
	},
	{
		mediaType: `audio/mpeg`,
		bytesPrefix: [255, 250]
	},
	{
		mediaType: `audio/mpeg`,
		bytesPrefix: [255, 243]
	},
	{
		mediaType: `audio/mpeg`,
		bytesPrefix: [255, 242]
	},
	{
		mediaType: `audio/mpeg`,
		bytesPrefix: [255, 227]
	},
	{
		mediaType: `audio/mpeg`,
		bytesPrefix: [255, 226]
	},
	{
		mediaType: `audio/wav`,
		bytesPrefix: [
			82,
			73,
			70,
			70,
			null,
			null,
			null,
			null,
			87,
			65,
			86,
			69
		]
	},
	{
		mediaType: `audio/ogg`,
		bytesPrefix: [
			79,
			103,
			103,
			83
		]
	},
	{
		mediaType: `audio/flac`,
		bytesPrefix: [
			102,
			76,
			97,
			67
		]
	},
	{
		mediaType: `audio/aac`,
		bytesPrefix: [
			64,
			21,
			0,
			0
		]
	},
	{
		mediaType: `audio/webm`,
		bytesPrefix: [
			26,
			69,
			223,
			163
		]
	}
];
const wt = [...Ct, {
	mediaType: `audio/mp4`,
	bytesPrefix: [
		0,
		0,
		0,
		null,
		102,
		116,
		121,
		112
	]
}];
const Tt = [
	{
		mediaType: `video/mp4`,
		bytesPrefix: [
			0,
			0,
			0,
			null,
			102,
			116,
			121,
			112
		]
	},
	{
		mediaType: `video/webm`,
		bytesPrefix: [
			26,
			69,
			223,
			163
		]
	},
	{
		mediaType: `video/quicktime`,
		bytesPrefix: [
			0,
			0,
			0,
			20,
			102,
			116,
			121,
			112,
			113,
			116
		]
	},
	{
		mediaType: `video/x-msvideo`,
		bytesPrefix: [
			82,
			73,
			70,
			70
		]
	}
];
function Et(e, t) {
	if (typeof e != `string`) return e.length > t ? e.subarray(0, t) : e;
	let n = Math.ceil(t / 3) * 4, r = et(e.substring(0, Math.min(e.length, n)));
	return r.length > t ? r.subarray(0, t) : r;
}
function Dt(e) {
	return e.length > 10 && e[0] === 73 && e[1] === 68 && e[2] === 51;
}
const Ot = (e) => {
	let t = (e[6] & 127) << 21 | (e[7] & 127) << 14 | (e[8] & 127) << 7 | e[9] & 127;
	return e.subarray(t + 10);
};
function kt({ data: e, signatures: t }) {
	let n = Et(e, 18);
	Dt(n) && (n = Ot(Et(e, 131084)));
	for (let e of t) if (n.length >= e.bytesPrefix.length && e.bytesPrefix.every((e, t) => e === null || n[t] === e)) return e.mediaType;
}
const At = {
	image: xt,
	audio: wt,
	video: Tt,
	application: St
};
function jt({ data: e, topLevelType: t }) {
	if (t === void 0) return kt({
		data: e,
		signatures: [
			...xt,
			...St,
			...Ct,
			...Tt
		]
	});
	if (Object.prototype.hasOwnProperty.call(At, t)) return kt({
		data: e,
		signatures: At[t]
	});
}
function Mt(e) {
	let t = e.indexOf(`/`);
	return t === -1 ? e : e.substring(0, t);
}
function Nt(e) {
	let t = e.indexOf(`/`);
	if (t === -1) return !1;
	let n = e.substring(t + 1);
	return n.length > 0 && n !== `*`;
}
async function Pt(e) {
	try {
		await e.body?.cancel();
	} catch {}
}
const Ft = `AI_DownloadError`;
const It = `vercel.ai.error.${Ft}`;
const Lt = Symbol.for(It);
var R = class extends o {
	constructor({ url: e, statusCode: t, statusText: n, cause: r, message: i = r == null ? `Failed to download ${e}: ${t} ${n}` : `Failed to download ${e}: ${r}` }) {
		super({
			name: Ft,
			message: i,
			cause: r
		}), this[Lt] = !0, this.url = e, this.statusCode = t, this.statusText = n;
	}
	static isInstance(e) {
		return o.hasMarker(e, It);
	}
};
function Rt(e = globalThis) {
	return e.window != null;
}
function z(e, t) {
	try {
		return new URL(e).origin === new URL(t).origin;
	} catch {
		return !1;
	}
}
const zt = [
	`connection`,
	`keep-alive`,
	`te`,
	`trailer`,
	`transfer-encoding`,
	`upgrade`,
	`host`,
	`forwarded`,
	`proxy-authorization`,
	`via`,
	`x-forwarded-for`,
	`x-forwarded-host`,
	`x-forwarded-proto`,
	`x-real-ip`,
	`metadata`,
	`metadata-flavor`,
	`x-aws-ec2-metadata-token`,
	`x-metadata-token`,
	`cookie`,
	`set-cookie`
];
function Bt(e) {
	let t = new Headers(e);
	for (let e of zt) t.delete(e);
	return t;
}
function Vt(e) {
	let t;
	try {
		t = new URL(e);
	} catch {
		throw new R({
			url: e,
			message: `Invalid URL: ${e}`
		});
	}
	if (t.protocol === `data:`) return;
	if (t.protocol !== `http:` && t.protocol !== `https:`) throw new R({
		url: e,
		message: `URL scheme must be http, https, or data, got ${t.protocol}`
	});
	let n = t.hostname.toLowerCase().replace(/\.+$/, ``);
	if (!n) throw new R({
		url: e,
		message: `URL must have a hostname`
	});
	if (n === `localhost` || n.endsWith(`.local`) || n.endsWith(`.localhost`) || n.endsWith(`.internal`)) throw new R({
		url: e,
		message: `URL with hostname ${n} is not allowed`
	});
	if (n.startsWith(`[`) && n.endsWith(`]`)) {
		if (Gt(n.slice(1, -1))) throw new R({
			url: e,
			message: `URL with IPv6 address ${n} is not allowed`
		});
	} else if (Ht(n) && Ut(n)) throw new R({
		url: e,
		message: `URL with IP address ${n} is not allowed`
	});
}
function Ht(e) {
	let t = e.split(`.`);
	return t.length === 4 && t.every((e) => {
		let t = Number(e);
		return Number.isInteger(t) && t >= 0 && t <= 255 && String(t) === e;
	});
}
function Ut(e) {
	let [t, n, r] = e.split(`.`).map(Number);
	return t === 0 || t === 10 || t === 100 && n >= 64 && n <= 127 || t === 127 || t === 169 && n === 254 || t === 172 && n >= 16 && n <= 31 || t === 192 && n === 0 && r === 0 || t === 192 && n === 0 && r === 2 || t === 192 && n === 168 || t === 198 && (n === 18 || n === 19) || t === 198 && n === 51 && r === 100 || t === 203 && n === 0 && r === 113 || t >= 224;
}
function Wt(e) {
	let t = e.toLowerCase(), n = t.indexOf(`%`);
	n !== -1 && (t = t.slice(0, n));
	let r = t.split(`::`);
	if (r.length > 2) return null;
	let i = (e) => {
		if (e === ``) return [];
		let t = [], n = e.split(`:`);
		for (let e = 0; e < n.length; e++) {
			let r = n[e];
			if (r.includes(`.`)) {
				if (e !== n.length - 1 || !Ht(r)) return null;
				let [i, a, o, s] = r.split(`.`).map(Number);
				t.push(i << 8 | a, o << 8 | s);
			} else {
				if (!/^[0-9a-f]{1,4}$/.test(r)) return null;
				t.push(parseInt(r, 16));
			}
		}
		return t;
	}, a = i(r[0]);
	if (a === null) return null;
	if (r.length === 2) {
		let e = i(r[1]);
		if (e === null) return null;
		let t = 8 - a.length - e.length;
		return t < 0 ? null : [
			...a,
			...Array(t).fill(0),
			...e
		];
	}
	return a.length === 8 ? a : null;
}
function Gt(e) {
	let t = Wt(e);
	if (t === null) return !0;
	let n = (e) => t.slice(0, e).every((e) => e === 0);
	return n(7) && (t[7] === 0 || t[7] === 1) || (t[0] & 65024) == 64512 || (t[0] & 65472) == 65152 || (t[0] & 65472) == 65216 || (t[0] & 65280) == 65280 || t[0] === 8193 && t[1] === 3512 || t[0] === 16383 && !(t[1] & 61440) ? !0 : n(6) || n(5) && t[5] === 65535 || n(4) && t[4] === 65535 && t[5] === 0 || t[0] === 100 && t[1] === 65435 && t[2] === 0 && t[3] === 0 && t[4] === 0 && t[5] === 0 || t[0] === 100 && t[1] === 65435 && t[2] === 1 ? Ut(`${t[6] >> 8 & 255}.${t[6] & 255}.${t[7] >> 8 & 255}.${t[7] & 255}`) : !1;
}
const Kt = /* @__PURE__ */ new Set([
	301,
	302,
	303,
	307,
	308
]);
async function qt({ url: e, init: t, fetch: n, trustedOrigin: r, redirect: i = `error`, requireDnsValidation: a = !1 }) {
	let o = e.toString();
	if (!(r !== void 0 && z(o, r)) && (Vt(o), a && (n == null || n === globalThis.fetch) && !(Rt() && typeof document < `u`))) throw new R({
		url: o,
		message: `This server runtime requires a custom fetch with connect-time DNS validation for untrusted URLs`
	});
	return await (n ?? globalThis.fetch)(e, {
		...t,
		redirect: i
	});
}
async function Jt({ url: e, headers: t, abortSignal: n, maxRedirects: r = 10, fetch: i, trustedOrigin: a }) {
	let o = t === void 0 ? void 0 : Bt(t), s = (e) => {
		let t = {
			signal: n,
			redirect: e
		};
		return o !== void 0 && (t.headers = new Headers(o)), t;
	}, c = e;
	for (let t = 0; t <= r; t++) {
		a !== void 0 && z(c, a) || Vt(c);
		let t = i ?? globalThis.fetch, n = await t(c, s(`manual`));
		if (n.type === `opaqueredirect`) {
			if (!Rt()) throw new R({
				url: e,
				message: `Redirect from ${c} could not be validated and was blocked`
			});
			return await t(c, s(`follow`));
		}
		let r = n.headers?.get(`location`);
		if (Kt.has(n.status) && r) {
			Pt(n);
			let t = new URL(r, c).toString();
			if (new URL(c).protocol === `https:` && new URL(t).protocol === `http:`) throw new R({
				url: e,
				message: `Redirect from HTTPS to HTTP was blocked`
			});
			if (o !== void 0 && !z(t, c)) {
				let e = o.get(`user-agent`);
				o = new Headers(e == null ? void 0 : { "user-agent": e });
			}
			c = t;
		} else return n;
	}
	throw new R({
		url: e,
		message: `Too many redirects (max ${r})`
	});
}
const Yt = /* @__PURE__ */ new Set([
	`accept`,
	`accept-language`,
	`baggage`,
	`cache-control`,
	`idempotency-key`,
	`if-match`,
	`if-modified-since`,
	`if-none-match`,
	`if-range`,
	`if-unmodified-since`,
	`pragma`,
	`range`,
	`traceparent`,
	`tracestate`,
	`user-agent`,
	`x-correlation-id`,
	`x-request-id`
]);
async function Xt({ headers: e, credentialedOrigin: t, untrustedFirstHopHeaders: n, ...r }) {
	let i;
	if (e !== void 0) {
		i = Bt(e);
		let a = t ?? r.trustedOrigin;
		if (a === void 0 || !z(r.url, a)) {
			let e = /* @__PURE__ */ new Set([...Yt, ...(n ?? []).map((e) => e.toLowerCase())]);
			i = new Headers([...i].filter(([t]) => e.has(t)));
		}
	}
	return Jt({
		...r,
		headers: i
	});
}
async function Zt({ response: e, url: t, maxBytes: n = 2147483648, onChunk: r }) {
	let i = e.headers.get(`content-length`);
	if (i != null) {
		let r = parseInt(i, 10);
		if (!isNaN(r) && r > n) throw await Pt(e), new R({
			url: t,
			message: `Download of ${t} exceeded maximum size of ${n} bytes (Content-Length: ${r}).`
		});
	}
	let a = e.body;
	if (a == null) return /* @__PURE__ */ new Uint8Array();
	let o = a.getReader(), s = [], c = 0;
	try {
		for (;;) {
			let { done: e, value: i } = await o.read();
			if (e) break;
			if (c += i.length, c > n) throw new R({
				url: t,
				message: `Download of ${t} exceeded maximum size of ${n} bytes.`
			});
			r == null ? s.push(i.byteLength < i.buffer.byteLength ? new Uint8Array(i) : i) : r(i);
		}
	} finally {
		try {
			await o.cancel();
		} catch {} finally {
			o.releaseLock();
		}
	}
	let l = new Uint8Array(r == null ? c : 0), u = 0;
	for (let e of s) l.set(e, u), u += e.length;
	return l;
}
async function Qt(e, t) {
	try {
		let n = await Xt({
			url: e,
			abortSignal: t?.abortSignal,
			fetch: t?.fetch
		});
		if (!n.ok) throw await Pt(n), new R({
			url: e,
			statusCode: n.status,
			statusText: n.statusText
		});
		let r = await Zt({
			response: n,
			url: e,
			maxBytes: t?.maxBytes ?? 2147483648
		}), i = n.headers.get(`content-type`) ?? void 0;
		return new Blob([r], i ? { type: i } : void 0);
	} catch (t) {
		throw R.isInstance(t) ? t : new R({
			url: e,
			cause: t
		});
	}
}
const $t = Symbol.for(`vercel.ai.embeddingModel.maxInputBytesPerCall`);
const en = Symbol.for(`vercel.ai.embeddingModel.providerOptionsTransformer`);
function tn(e) {
	let t = encodeURIComponent(e);
	return t === `.` ? `%252E` : t === `..` ? `%252E%252E` : t;
}
const nn = (({ prefix: e, size: t = 16, alphabet: n = `0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz`, separator: r = `-` } = {}) => {
	let i = () => {
		let e = n.length, r = Array(t);
		for (let i = 0; i < t; i++) r[i] = n[Math.random() * e | 0];
		return r.join(``);
	};
	if (e == null) return i;
	if (n.includes(r)) throw new T({
		argument: `separator`,
		message: `The separator "${r}" must not be part of the alphabet "${n}".`
	});
	return () => `${e}${r}${i()}`;
})();
const rn = () => globalThis.fetch;
const an = async ({ url: e, headers: t = {}, successfulResponseHandler: n, failedResponseHandler: r, abortSignal: i, fetch: a, validateUrl: o, credentialedOrigin: s, trustedOrigin: c }) => {
	try {
		let l = a ?? rn(), u = L(s !== void 0 && !z(e, s) ? {} : t, `ai-sdk-provider-utils/${I}`, N()), d = o ? await Jt({
			url: e,
			headers: u,
			abortSignal: i,
			fetch: a,
			trustedOrigin: c
		}) : await l(e, {
			method: `GET`,
			headers: u,
			signal: i
		}), f = M(d);
		if (!d.ok) {
			let t;
			try {
				t = await r({
					response: d,
					url: e,
					requestBodyValues: {}
				});
			} catch (t) {
				throw P(t) || m.isInstance(t) ? t : new m({
					message: `Failed to process error response`,
					cause: t,
					statusCode: d.status,
					url: e,
					responseHeaders: f,
					requestBodyValues: {}
				});
			}
			throw t.value;
		}
		try {
			return await n({
				response: d,
				url: e,
				requestBodyValues: {}
			});
		} catch (t) {
			throw t instanceof Error && (P(t) || m.isInstance(t)) ? t : new m({
				message: `Failed to process successful response`,
				cause: t,
				statusCode: d.status,
				url: e,
				responseHeaders: f,
				requestBodyValues: {}
			});
		}
	} catch (t) {
		throw F({
			error: t,
			url: e,
			requestBodyValues: {}
		});
	}
};
function on(e) {
	return e != null;
}
function sn(e) {
	return typeof e == `object` && !!e && !Array.isArray(e);
}
function cn({ mediaType: e, url: t, supportedUrls: n }) {
	e = e.toLowerCase();
	let r = !e.includes(`/`);
	return Object.entries(n).map(([e, t]) => {
		let n = e.toLowerCase();
		return n === `*` || n === `*/*` ? {
			mediaTypePrefix: ``,
			regexes: t
		} : {
			mediaTypePrefix: n.replace(/\*/, ``),
			regexes: t
		};
	}).filter(({ mediaTypePrefix: t }) => t === `` ? !0 : r ? `${e}/` === t : t.endsWith(`/`) ? e.startsWith(t) : e === t).flatMap(({ regexes: e }) => e).some((e) => ln(e, t));
}
function ln(e, t) {
	if (!e.global && !e.sticky) return e.test(t);
	let n = e.lastIndex;
	e.lastIndex = 0;
	try {
		return e.test(t);
	} finally {
		e.lastIndex = n;
	}
}
function un({ apiKey: e, environmentVariableName: t, apiKeyParameterName: n = `apiKey`, description: r }) {
	if (typeof e == `string`) return e;
	if (e != null) throw new O({ message: `${r} API key must be a string.` });
	if (typeof process > `u`) throw new O({ message: `${r} API key is missing. Pass it using the '${n}' parameter. Environment variables are not supported in this environment.` });
	if (e = process.env[t], e == null) throw new O({ message: `${r} API key is missing. Pass it using the '${n}' parameter or the ${t} environment variable.` });
	if (typeof e != `string`) throw new O({ message: `${r} API key must be a string. The value of the ${t} environment variable is not a string.` });
	return e;
}
function dn({ settingValue: e, environmentVariableName: t }) {
	if (typeof e == `string` || e == null && typeof process < `u` && (e = process.env[t], e != null && typeof e == `string`)) return e;
}
const fn = [
	`minimal`,
	`low`,
	`medium`,
	`high`,
	`xhigh`,
	`max`
];
function pn(e) {
	return e !== void 0 && e !== `provider-default`;
}
function mn({ reasoning: e, effortMap: t, providerOptionsEffort: n, warnings: r }) {
	if (n != null) return n;
	if (!pn(e)) return;
	let i = fn.indexOf(e), a = [
		e,
		...fn.slice(0, Math.max(i, 0)).reverse(),
		...fn.slice(i + 1)
	].find((e) => t[e] != null);
	if (a == null) {
		r.push({
			type: `unsupported`,
			feature: `reasoning`,
			details: `reasoning "${e}" is not supported by this model.`
		});
		return;
	}
	let o = t[a];
	return o !== e && r.push({
		type: `compatibility`,
		feature: `reasoning`,
		details: `reasoning "${e}" is not directly supported by this model. mapped to effort "${o}".`
	}), o;
}
const hn = {
	minimal: .02,
	low: .1,
	medium: .3,
	high: .6,
	xhigh: .9,
	max: .95
};
function gn({ reasoning: e, maxOutputTokens: t, maxReasoningBudget: n, minReasoningBudget: r = 1024, budgetPercentages: i, warnings: a }) {
	if (e === `none`) return a.push({
		type: `compatibility`,
		feature: `reasoning`,
		details: `reasoning "none" is not supported by this model. mapped to the minimum reasoning budget of ${r} tokens.`
	}), r;
	let o = i?.[e] ?? hn[e];
	return Math.min(n, Math.max(r, Math.round(t * o)));
}
function _n(e) {
	let [t, n = ``] = e.toLowerCase().split(`/`);
	return {
		mpeg: `mp3`,
		"x-wav": `wav`,
		opus: `ogg`,
		mp4: `m4a`,
		"x-m4a": `m4a`
	}[n] ?? n;
}
function vn({ total: e, pending: t, completed: n, failed: r }) {
	if (B(e) && B(t) && B(n) && B(r) && t + n + r === e) return {
		total: e,
		pending: t,
		completed: n,
		failed: r
	};
}
function B(e) {
	return e != null && Number.isSafeInteger(e) && e >= 0;
}
const yn = /"(?:_|\\u005[Ff])(?:_|\\u005[Ff])(?:p|\\u0070)(?:r|\\u0072)(?:o|\\u006[Ff])(?:t|\\u0074)(?:o|\\u006[Ff])(?:_|\\u005[Ff])(?:_|\\u005[Ff])"\s*:/;
const bn = /"(?:c|\\u0063)(?:o|\\u006[Ff])(?:n|\\u006[Ee])(?:s|\\u0073)(?:t|\\u0074)(?:r|\\u0072)(?:u|\\u0075)(?:c|\\u0063)(?:t|\\u0074)(?:o|\\u006[Ff])(?:r|\\u0072)"\s*:/;
function xn(e) {
	let t = JSON.parse(e);
	return typeof t != `object` || !t || yn.test(e) === !1 && bn.test(e) === !1 ? t : Sn(t);
}
function Sn(e) {
	let t = [e];
	for (; t.length;) {
		let e = t;
		t = [];
		for (let n of e) {
			if (Object.prototype.hasOwnProperty.call(n, `__proto__`) || Object.prototype.hasOwnProperty.call(n, `constructor`) && n.constructor !== null && typeof n.constructor == `object` && Object.prototype.hasOwnProperty.call(n.constructor, `prototype`)) throw SyntaxError(`Object contains forbidden prototype property`);
			for (let e in n) {
				let r = n[e];
				r && typeof r == `object` && t.push(r);
			}
		}
	}
	return e;
}
function Cn(e) {
	let { stackTraceLimit: t } = Error;
	try {
		Error.stackTraceLimit = 0;
	} catch {
		return xn(e);
	}
	try {
		return xn(e);
	} finally {
		Error.stackTraceLimit = t;
	}
}
function wn(e) {
	if (e.type === `object` || Array.isArray(e.type) && e.type.includes(`object`)) {
		let { additionalProperties: t } = e;
		e.additionalProperties = t != null && typeof t != `boolean` && V(t);
		let { properties: n } = e;
		if (n != null) for (let e of Object.keys(n)) n[e] = V(n[e]);
	}
	e.items != null && (e.items = Array.isArray(e.items) ? e.items.map(V) : V(e.items)), e.anyOf != null && (e.anyOf = e.anyOf.map(V)), e.allOf != null && (e.allOf = e.allOf.map(V)), e.oneOf != null && (e.oneOf = e.oneOf.map(V));
	let { definitions: t } = e;
	if (t != null) for (let e of Object.keys(t)) t[e] = V(t[e]);
	return e;
}
function V(e) {
	return typeof e == `boolean` ? e : wn(e);
}
const Tn = Symbol(`Let zodToJsonSchema decide on which parser to use`);
const En = {
	name: void 0,
	$refStrategy: `root`,
	basePath: [`#`],
	effectStrategy: `input`,
	pipeStrategy: `all`,
	dateStrategy: `format:date-time`,
	mapStrategy: `entries`,
	removeAdditionalStrategy: `passthrough`,
	allowedAdditionalProperties: !0,
	rejectedAdditionalProperties: !1,
	definitionPath: `definitions`,
	strictUnions: !1,
	definitions: {},
	errorMessages: !1,
	patternStrategy: `escape`,
	applyRegexFlags: !1,
	emailStrategy: `format:email`,
	base64Strategy: `contentEncoding:base64`,
	nameStrategy: `ref`
};
const Dn = (e) => typeof e == `string` ? {
	...En,
	name: e
} : {
	...En,
	...e
};
function H() {
	return {};
}
function On(e, t) {
	let n = { type: `array` };
	return e.type?._def && e.type?._def?.typeName !== `ZodAny` && (n.items = q(e.type._def, {
		...t,
		currentPath: [...t.currentPath, `items`]
	})), e.minLength && (n.minItems = e.minLength.value), e.maxLength && (n.maxItems = e.maxLength.value), e.exactLength && (n.minItems = e.exactLength.value, n.maxItems = e.exactLength.value), n;
}
function kn(e) {
	let t = {
		type: `integer`,
		format: `int64`
	};
	if (!e.checks) return t;
	for (let n of e.checks) switch (n.kind) {
		case `min`:
			n.inclusive ? t.minimum = n.value : t.exclusiveMinimum = n.value;
			break;
		case `max`:
			n.inclusive ? t.maximum = n.value : t.exclusiveMaximum = n.value;
			break;
		case `multipleOf`: t.multipleOf = n.value;
	}
	return t;
}
function An() {
	return { type: `boolean` };
}
function jn(e, t) {
	return q(e.type._def, t);
}
const Mn = (e, t) => q(e.innerType._def, t);
function Nn(e, t, n) {
	let r = n ?? t.dateStrategy;
	if (Array.isArray(r)) return { anyOf: r.map((n) => Nn(e, t, n)) };
	switch (r) {
		case `string`:
		case `format:date-time`: return {
			type: `string`,
			format: `date-time`
		};
		case `format:date`: return {
			type: `string`,
			format: `date`
		};
		case `integer`: return Pn(e);
	}
}
const Pn = (e) => {
	let t = {
		type: `integer`,
		format: `unix-time`
	};
	for (let n of e.checks) switch (n.kind) {
		case `min`:
			t.minimum = n.value;
			break;
		case `max`: t.maximum = n.value;
	}
	return t;
};
function Fn(e, t) {
	return {
		...q(e.innerType._def, t),
		default: e.defaultValue()
	};
}
function In(e, t) {
	return t.effectStrategy === `input` ? q(e.schema._def, t) : H();
}
function Ln(e) {
	return {
		type: `string`,
		enum: Array.from(e.values)
	};
}
const Rn = (e) => `type` in e && e.type === `string` ? !1 : `allOf` in e;
function zn(e, t) {
	let n = [q(e.left._def, {
		...t,
		currentPath: [
			...t.currentPath,
			`allOf`,
			`0`
		]
	}), q(e.right._def, {
		...t,
		currentPath: [
			...t.currentPath,
			`allOf`,
			`1`
		]
	})].filter((e) => !!e), r = [];
	return n.forEach((e) => {
		if (Rn(e)) r.push(...e.allOf);
		else {
			let t = e;
			if (`additionalProperties` in e && e.additionalProperties === !1) {
				let { additionalProperties: n, ...r } = e;
				t = r;
			}
			r.push(t);
		}
	}), r.length ? { allOf: r } : void 0;
}
function Bn(e) {
	let t = typeof e.value;
	return t !== `bigint` && t !== `number` && t !== `boolean` && t !== `string` ? { type: Array.isArray(e.value) ? `array` : `object` } : {
		type: t === `bigint` ? `integer` : t,
		const: e.value
	};
}
let U;
const W = {
	cuid: /^[cC][^\s-]{8,}$/,
	cuid2: /^[0-9a-z]+$/,
	ulid: /^[0-9A-HJKMNP-TV-Z]{26}$/,
	email: /^(?!\.)(?!.*\.\.)([a-zA-Z0-9_'+\-.]*)[a-zA-Z0-9_+-]@([a-zA-Z0-9][a-zA-Z0-9-]*\.)+[a-zA-Z]{2,}$/,
	emoji: () => (U === void 0 && (U = RegExp(`^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`, `u`)), U),
	uuid: /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/,
	ipv4: /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/,
	ipv4Cidr: /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/,
	ipv6: /^(([a-f0-9]{1,4}:){7}|::([a-f0-9]{1,4}:){0,6}|([a-f0-9]{1,4}:){1}:([a-f0-9]{1,4}:){0,5}|([a-f0-9]{1,4}:){2}:([a-f0-9]{1,4}:){0,4}|([a-f0-9]{1,4}:){3}:([a-f0-9]{1,4}:){0,3}|([a-f0-9]{1,4}:){4}:([a-f0-9]{1,4}:){0,2}|([a-f0-9]{1,4}:){5}:([a-f0-9]{1,4}:){0,1})([a-f0-9]{1,4}|(((25[0-5])|(2[0-4][0-9])|(1[0-9]{2})|([0-9]{1,2}))\.){3}((25[0-5])|(2[0-4][0-9])|(1[0-9]{2})|([0-9]{1,2})))$/,
	ipv6Cidr: /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/,
	base64: /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/,
	base64url: /^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/,
	nanoid: /^[a-zA-Z0-9_-]{21}$/,
	jwt: /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/
};
function Vn(e, t) {
	let n = { type: `string` };
	if (e.checks) for (let r of e.checks) switch (r.kind) {
		case `min`:
			n.minLength = typeof n.minLength == `number` ? Math.max(n.minLength, r.value) : r.value;
			break;
		case `max`:
			n.maxLength = typeof n.maxLength == `number` ? Math.min(n.maxLength, r.value) : r.value;
			break;
		case `email`:
			switch (t.emailStrategy) {
				case `format:email`:
					G(n, `email`, r.message, t);
					break;
				case `format:idn-email`:
					G(n, `idn-email`, r.message, t);
					break;
				case `pattern:zod`: K(n, W.email, r.message, t);
			}
			break;
		case `url`:
			G(n, `uri`, r.message, t);
			break;
		case `uuid`:
			G(n, `uuid`, r.message, t);
			break;
		case `regex`:
			K(n, r.regex, r.message, t);
			break;
		case `cuid`:
			K(n, W.cuid, r.message, t);
			break;
		case `cuid2`:
			K(n, W.cuid2, r.message, t);
			break;
		case `startsWith`:
			K(n, RegExp(`^${Hn(r.value, t)}`), r.message, t);
			break;
		case `endsWith`:
			K(n, RegExp(`${Hn(r.value, t)}$`), r.message, t);
			break;
		case `datetime`:
			G(n, `date-time`, r.message, t);
			break;
		case `date`:
			G(n, `date`, r.message, t);
			break;
		case `time`:
			G(n, `time`, r.message, t);
			break;
		case `duration`:
			G(n, `duration`, r.message, t);
			break;
		case `length`:
			n.minLength = typeof n.minLength == `number` ? Math.max(n.minLength, r.value) : r.value, n.maxLength = typeof n.maxLength == `number` ? Math.min(n.maxLength, r.value) : r.value;
			break;
		case `includes`:
			K(n, RegExp(Hn(r.value, t)), r.message, t);
			break;
		case `ip`:
			r.version !== `v6` && G(n, `ipv4`, r.message, t), r.version !== `v4` && G(n, `ipv6`, r.message, t);
			break;
		case `base64url`:
			K(n, W.base64url, r.message, t);
			break;
		case `jwt`:
			K(n, W.jwt, r.message, t);
			break;
		case `cidr`:
			r.version !== `v6` && K(n, W.ipv4Cidr, r.message, t), r.version !== `v4` && K(n, W.ipv6Cidr, r.message, t);
			break;
		case `emoji`:
			K(n, W.emoji(), r.message, t);
			break;
		case `ulid`:
			K(n, W.ulid, r.message, t);
			break;
		case `base64`:
			switch (t.base64Strategy) {
				case `format:binary`:
					G(n, `binary`, r.message, t);
					break;
				case `contentEncoding:base64`:
					n.contentEncoding = `base64`;
					break;
				case `pattern:zod`: K(n, W.base64, r.message, t);
			}
			break;
		case `nanoid`: K(n, W.nanoid, r.message, t);
	}
	return n;
}
function Hn(e, t) {
	return t.patternStrategy === `escape` ? Wn(e) : e;
}
const Un = /* @__PURE__ */ new Set(`ABCDEFGHIJKLMNOPQRSTUVXYZabcdefghijklmnopqrstuvxyz0123456789`);
function Wn(e) {
	let t = ``;
	for (let n = 0; n < e.length; n++) Un.has(e[n]) || (t += `\\`), t += e[n];
	return t;
}
function G(e, t, n, r) {
	e.format || e.anyOf?.some((e) => e.format) ? (e.anyOf ||= [], e.format && (e.anyOf.push({ format: e.format }), delete e.format), e.anyOf.push({
		format: t,
		...n && r.errorMessages && { errorMessage: { format: n } }
	})) : e.format = t;
}
function K(e, t, n, r) {
	e.pattern || e.allOf?.some((e) => e.pattern) ? (e.allOf ||= [], e.pattern && (e.allOf.push({ pattern: e.pattern }), delete e.pattern), e.allOf.push({
		pattern: Gn(t, r),
		...n && r.errorMessages && { errorMessage: { pattern: n } }
	})) : e.pattern = Gn(t, r);
}
function Gn(e, t) {
	if (!t.applyRegexFlags || !e.flags) return e.source;
	let n = {
		i: e.flags.includes(`i`),
		m: e.flags.includes(`m`),
		s: e.flags.includes(`s`)
	}, r = n.i ? e.source.toLowerCase() : e.source, i = ``, a = !1, o = !1, s = !1;
	for (let e = 0; e < r.length; e++) if (a) i += r[e], a = !1;
	else {
		if (n.i) {
			if (o) {
				if (r[e].match(/[a-z]/)) {
					s ? (i += r[e], i += `${r[e - 2]}-${r[e]}`.toUpperCase(), s = !1) : r[e + 1] === `-` && r[e + 2]?.match(/[a-z]/) ? (i += r[e], s = !0) : i += `${r[e]}${r[e].toUpperCase()}`;
					continue;
				}
			} else if (r[e].match(/[a-z]/)) {
				i += `[${r[e]}${r[e].toUpperCase()}]`;
				continue;
			}
		}
		if (n.m) {
			if (r[e] === `^`) {
				i += `(^|(?<=[\r
]))`;
				continue;
			}
			if (r[e] === `$`) {
				i += `($|(?=[\r
]))`;
				continue;
			}
		}
		n.s && r[e] === `.` ? i += o ? `${r[e]}\r\n` : `[${r[e]}\r\n]` : (i += r[e], r[e] === `\\` ? a = !0 : o && r[e] === `]` ? o = !1 : !o && r[e] === `[` && (o = !0));
	}
	try {
		new RegExp(i);
	} catch {
		return console.warn(`Could not convert regex pattern at ${t.currentPath.join(`/`)} to a flag-independent form! Falling back to the flag-ignorant source`), e.source;
	}
	return i;
}
function Kn(e, t) {
	let n = {
		type: `object`,
		additionalProperties: q(e.valueType._def, {
			...t,
			currentPath: [...t.currentPath, `additionalProperties`]
		}) ?? t.allowedAdditionalProperties
	};
	if (e.keyType?._def.typeName === `ZodString` && e.keyType._def.checks?.length) {
		let { type: r, ...i } = Vn(e.keyType._def, t);
		return {
			...n,
			propertyNames: i
		};
	}
	if (e.keyType?._def.typeName === `ZodEnum`) return {
		...n,
		propertyNames: { enum: e.keyType._def.values }
	};
	if (e.keyType?._def.typeName === `ZodBranded` && e.keyType._def.type._def.typeName === `ZodString` && e.keyType._def.type._def.checks?.length) {
		let { type: r, ...i } = jn(e.keyType._def, t);
		return {
			...n,
			propertyNames: i
		};
	}
	return n;
}
function qn(e, t) {
	return t.mapStrategy === `record` ? Kn(e, t) : {
		type: `array`,
		maxItems: 125,
		items: {
			type: `array`,
			items: [q(e.keyType._def, {
				...t,
				currentPath: [
					...t.currentPath,
					`items`,
					`items`,
					`0`
				]
			}) || H(), q(e.valueType._def, {
				...t,
				currentPath: [
					...t.currentPath,
					`items`,
					`items`,
					`1`
				]
			}) || H()],
			minItems: 2,
			maxItems: 2
		}
	};
}
function Jn(e) {
	let t = e.values, n = Object.keys(e.values).filter((e) => typeof t[t[e]] != `number`).map((e) => t[e]), r = Array.from(new Set(n.map((e) => typeof e)));
	return {
		type: r.length === 1 ? r[0] === `string` ? `string` : `number` : [`string`, `number`],
		enum: n
	};
}
function Yn() {
	return { not: H() };
}
function Xn() {
	return { type: `null` };
}
const Zn = {
	ZodString: `string`,
	ZodNumber: `number`,
	ZodBigInt: `integer`,
	ZodBoolean: `boolean`,
	ZodNull: `null`
};
function Qn(e, t) {
	let n = e.options instanceof Map ? Array.from(e.options.values()) : e.options;
	if (n.every((e) => e._def.typeName in Zn && (!e._def.checks || !e._def.checks.length))) {
		let e = n.reduce((e, t) => {
			let n = Zn[t._def.typeName];
			return n && !e.includes(n) ? [...e, n] : e;
		}, []);
		return { type: e.length > 1 ? e : e[0] };
	}
	if (n.every((e) => e._def.typeName === `ZodLiteral` && !e.description)) {
		let e = n.reduce((e, t) => {
			let n = typeof t._def.value;
			switch (n) {
				case `string`:
				case `number`:
				case `boolean`: return [...e, n];
				case `bigint`: return [...e, `integer`];
				case `object`: if (t._def.value === null) return [...e, `null`];
				default: return e;
			}
		}, []);
		if (e.length === n.length) {
			let t = e.filter((e, t, n) => n.indexOf(e) === t);
			return {
				type: t.length > 1 ? t : t[0],
				enum: n.reduce((e, t) => e.includes(t._def.value) ? e : [...e, t._def.value], [])
			};
		}
	} else if (n.every((e) => e._def.typeName === `ZodEnum`)) return {
		type: `string`,
		enum: n.reduce((e, t) => [...e, ...t._def.values.filter((t) => !e.includes(t))], [])
	};
	return $n(e, t);
}
const $n = (e, t) => {
	let n = (e.options instanceof Map ? Array.from(e.options.values()) : e.options).map((e, n) => q(e._def, {
		...t,
		currentPath: [
			...t.currentPath,
			`anyOf`,
			`${n}`
		]
	})).filter((e) => !!e && (!t.strictUnions || typeof e == `object` && Object.keys(e).length > 0));
	return n.length ? { anyOf: n } : void 0;
};
function er(e, t) {
	if ([
		`ZodString`,
		`ZodNumber`,
		`ZodBigInt`,
		`ZodBoolean`,
		`ZodNull`
	].includes(e.innerType._def.typeName) && (!e.innerType._def.checks || !e.innerType._def.checks.length)) return { type: [Zn[e.innerType._def.typeName], `null`] };
	let n = q(e.innerType._def, {
		...t,
		currentPath: [
			...t.currentPath,
			`anyOf`,
			`0`
		]
	});
	return n && { anyOf: [n, { type: `null` }] };
}
function tr(e) {
	let t = { type: `number` };
	if (!e.checks) return t;
	for (let n of e.checks) switch (n.kind) {
		case `int`:
			t.type = `integer`;
			break;
		case `min`:
			n.inclusive ? t.minimum = n.value : t.exclusiveMinimum = n.value;
			break;
		case `max`:
			n.inclusive ? t.maximum = n.value : t.exclusiveMaximum = n.value;
			break;
		case `multipleOf`: t.multipleOf = n.value;
	}
	return t;
}
function nr(e, t) {
	let n = {
		type: `object`,
		properties: {}
	}, r = [], i = e.shape();
	for (let e in i) {
		let a = i[e];
		if (a === void 0 || a._def === void 0) continue;
		let o = ir(a), s = q(a._def, {
			...t,
			currentPath: [
				...t.currentPath,
				`properties`,
				e
			],
			propertyPath: [
				...t.currentPath,
				`properties`,
				e
			]
		});
		s !== void 0 && (n.properties[e] = s, o || r.push(e));
	}
	r.length && (n.required = r);
	let a = rr(e, t);
	return a !== void 0 && (n.additionalProperties = a), n;
}
function rr(e, t) {
	if (e.catchall._def.typeName !== `ZodNever`) return q(e.catchall._def, {
		...t,
		currentPath: [...t.currentPath, `additionalProperties`]
	});
	switch (e.unknownKeys) {
		case `passthrough`: return t.allowedAdditionalProperties;
		case `strict`: return t.rejectedAdditionalProperties;
		case `strip`: return t.removeAdditionalStrategy === `strict` ? t.allowedAdditionalProperties : t.rejectedAdditionalProperties;
	}
}
function ir(e) {
	try {
		return e.isOptional();
	} catch {
		return !0;
	}
}
const ar = (e, t) => {
	if (t.currentPath.toString() === t.propertyPath?.toString()) return q(e.innerType._def, t);
	let n = q(e.innerType._def, {
		...t,
		currentPath: [
			...t.currentPath,
			`anyOf`,
			`1`
		]
	});
	return n ? { anyOf: [{ not: H() }, n] } : H();
};
const or = (e, t) => {
	if (t.pipeStrategy === `input`) return q(e.in._def, t);
	if (t.pipeStrategy === `output`) return q(e.out._def, t);
	let n = q(e.in._def, {
		...t,
		currentPath: [
			...t.currentPath,
			`allOf`,
			`0`
		]
	});
	return { allOf: [n, q(e.out._def, {
		...t,
		currentPath: [
			...t.currentPath,
			`allOf`,
			n ? `1` : `0`
		]
	})].filter((e) => e !== void 0) };
};
function sr(e, t) {
	return q(e.type._def, t);
}
function cr(e, t) {
	let n = {
		type: `array`,
		uniqueItems: !0,
		items: q(e.valueType._def, {
			...t,
			currentPath: [...t.currentPath, `items`]
		})
	};
	return e.minSize && (n.minItems = e.minSize.value), e.maxSize && (n.maxItems = e.maxSize.value), n;
}
function lr(e, t) {
	return e.rest ? {
		type: `array`,
		minItems: e.items.length,
		items: e.items.map((e, n) => q(e._def, {
			...t,
			currentPath: [
				...t.currentPath,
				`items`,
				`${n}`
			]
		})).reduce((e, t) => t === void 0 ? e : [...e, t], []),
		additionalItems: q(e.rest._def, {
			...t,
			currentPath: [...t.currentPath, `additionalItems`]
		})
	} : {
		type: `array`,
		minItems: e.items.length,
		maxItems: e.items.length,
		items: e.items.map((e, n) => q(e._def, {
			...t,
			currentPath: [
				...t.currentPath,
				`items`,
				`${n}`
			]
		})).reduce((e, t) => t === void 0 ? e : [...e, t], [])
	};
}
function ur() {
	return { not: H() };
}
function dr() {
	return H();
}
const fr = (e, t) => q(e.innerType._def, t);
const pr = (e, t, n) => {
	switch (t) {
		case `ZodString`: return Vn(e, n);
		case `ZodNumber`: return tr(e);
		case `ZodObject`: return nr(e, n);
		case `ZodBigInt`: return kn(e);
		case `ZodBoolean`: return An();
		case `ZodDate`: return Nn(e, n);
		case `ZodUndefined`: return ur();
		case `ZodNull`: return Xn();
		case `ZodArray`: return On(e, n);
		case `ZodUnion`:
		case `ZodDiscriminatedUnion`: return Qn(e, n);
		case `ZodIntersection`: return zn(e, n);
		case `ZodTuple`: return lr(e, n);
		case `ZodRecord`: return Kn(e, n);
		case `ZodLiteral`: return Bn(e);
		case `ZodEnum`: return Ln(e);
		case `ZodNativeEnum`: return Jn(e);
		case `ZodNullable`: return er(e, n);
		case `ZodOptional`: return ar(e, n);
		case `ZodMap`: return qn(e, n);
		case `ZodSet`: return cr(e, n);
		case `ZodLazy`: return () => e.getter()._def;
		case `ZodPromise`: return sr(e, n);
		case `ZodNaN`:
		case `ZodNever`: return Yn();
		case `ZodEffects`: return In(e, n);
		case `ZodAny`: return H();
		case `ZodUnknown`: return dr();
		case `ZodDefault`: return Fn(e, n);
		case `ZodBranded`: return jn(e, n);
		case `ZodReadonly`: return fr(e, n);
		case `ZodCatch`: return Mn(e, n);
		case `ZodPipeline`: return or(e, n);
		case `ZodFunction`:
		case `ZodVoid`:
		case `ZodSymbol`: return;
		default: return ((e) => void 0)(t);
	}
};
const mr = (e, t) => {
	let n = 0;
	for (; n < e.length && n < t.length && e[n] === t[n]; n++);
	return [(e.length - n).toString(), ...t.slice(n)].join(`/`);
};
function q(e, t, n = !1) {
	let r = t.seen.get(e);
	if (t.override) {
		let i = t.override?.(e, t, r, n);
		if (i !== Tn) return i;
	}
	if (r && !n) {
		let e = hr(r, t);
		if (e !== void 0) return e;
	}
	let i = {
		def: e,
		path: t.currentPath,
		jsonSchema: void 0
	};
	t.seen.set(e, i);
	let a = pr(e, e.typeName, t), o = typeof a == `function` ? q(a(), t) : a;
	if (o && gr(e, t, o), t.postProcess) {
		let n = t.postProcess(o, e, t);
		return i.jsonSchema = o, n;
	}
	return i.jsonSchema = o, o;
}
const hr = (e, t) => {
	switch (t.$refStrategy) {
		case `root`: return { $ref: e.path.join(`/`) };
		case `relative`: return { $ref: mr(t.currentPath, e.path) };
		case `none`:
		case `seen`: return e.path.length < t.currentPath.length && e.path.every((e, n) => t.currentPath[n] === e) ? (console.warn(`Recursive reference detected at ${t.currentPath.join(`/`)}! Defaulting to any`), H()) : t.$refStrategy === `seen` ? H() : void 0;
	}
};
const gr = (e, t, n) => (e.description && (n.description = e.description), n);
const _r = (e) => {
	let t = Dn(e), n = t.name === void 0 ? t.basePath : [
		...t.basePath,
		t.definitionPath,
		t.name
	];
	return {
		...t,
		currentPath: n,
		propertyPath: void 0,
		seen: new Map(Object.entries(t.definitions).map(([e, n]) => [n._def, {
			def: n._def,
			path: [
				...t.basePath,
				t.definitionPath,
				e
			],
			jsonSchema: void 0
		}]))
	};
};
const vr = (e, t) => {
	let n = _r(t), r = typeof t == `object` && t.definitions ? Object.entries(t.definitions).reduce((e, [t, r]) => ({
		...e,
		[t]: q(r._def, {
			...n,
			currentPath: [
				...n.basePath,
				n.definitionPath,
				t
			]
		}, !0) ?? H()
	}), {}) : void 0, i = typeof t == `string` ? t : t?.nameStrategy === `title` ? void 0 : t?.name, a = q(e._def, i === void 0 ? n : {
		...n,
		currentPath: [
			...n.basePath,
			n.definitionPath,
			i
		]
	}, !1) ?? H(), o = typeof t == `object` && t.name !== void 0 && t.nameStrategy === `title` ? t.name : void 0;
	o !== void 0 && (a.title = o);
	let s = i === void 0 ? r ? {
		...a,
		[n.definitionPath]: r
	} : a : {
		$ref: [
			...n.$refStrategy === `relative` ? [] : n.basePath,
			n.definitionPath,
			i
		].join(`/`),
		[n.definitionPath]: {
			...r,
			[i]: a
		}
	};
	return s.$schema = `http://json-schema.org/draft-07/schema#`, s;
};
const yr = Symbol.for(`vercel.ai.schema`);
function br(e) {
	let t;
	return () => (t ??= e(), t);
}
function J(e, { validate: t } = {}) {
	return {
		[yr]: !0,
		_type: void 0,
		get jsonSchema() {
			return typeof e == `function` && (e = e()), e;
		},
		validate: t
	};
}
function xr(e) {
	return typeof e == `object` && !!e && yr in e && e[yr] === !0 && `jsonSchema` in e && `validate` in e;
}
function Sr(e) {
	return e == null ? J({
		type: `object`,
		properties: {},
		additionalProperties: !1
	}) : xr(e) ? e : `~standard` in e ? e[`~standard`].vendor === `zod` ? Or(e) : Cr(e) : e();
}
function Cr(e) {
	return J(() => {
		if (!wr(e)) throw Error(`Standard schema vendor '${e[`~standard`].vendor}' does not support JSON Schema conversion.`);
		return wn(e[`~standard`].jsonSchema.input({ target: `draft-07` }));
	}, { validate: async (t) => {
		let n = await e[`~standard`].validate(t);
		return `value` in n ? {
			success: !0,
			value: n.value
		} : {
			success: !1,
			error: new k({
				value: t,
				cause: n.issues
			})
		};
	} });
}
function wr(e) {
	return e[`~standard`].jsonSchema != null;
}
function Tr(e, t) {
	let n = t?.useReferences ?? !1;
	return J(() => vr(e, { $refStrategy: n ? `root` : `none` }), { validate: async (t) => {
		let n = await e.safeParseAsync(t);
		return n.success ? {
			success: !0,
			value: n.data
		} : {
			success: !1,
			error: n.error
		};
	} });
}
function Er(i, a) {
	Ye$1().localeError || Ye$1(Ze$1());
	let o = a?.useReferences ?? !1;
	return J(() => wn(np(i, {
		target: `draft-7`,
		io: `input`,
		reused: o ? `ref` : `inline`
	})), { validate: async (t) => {
		let n = await $i(i, t);
		return n.success ? {
			success: !0,
			value: n.data
		} : {
			success: !1,
			error: n.error
		};
	} });
}
function Dr(e) {
	return `_zod` in e;
}
function Or(e, t) {
	return Dr(e) ? Er(e, t) : Tr(e, t);
}
async function kr({ value: e, schema: t, context: n }) {
	let r = await Y({
		value: e,
		schema: t,
		context: n
	});
	if (!r.success) throw k.wrap({
		value: e,
		cause: r.error,
		context: n
	});
	return r.value;
}
async function Y({ value: e, schema: t, context: n }) {
	let r = Sr(t);
	try {
		if (r.validate == null) return {
			success: !0,
			value: e,
			rawValue: e
		};
		let t = await r.validate(e);
		return t.success ? {
			success: !0,
			value: t.value,
			rawValue: e
		} : {
			success: !1,
			error: k.wrap({
				value: e,
				cause: t.error,
				context: n
			}),
			rawValue: e
		};
	} catch (t) {
		return {
			success: !1,
			error: k.wrap({
				value: e,
				cause: t,
				context: n
			}),
			rawValue: e
		};
	}
}
async function X({ text: e, schema: t }) {
	try {
		let n = Cn(e);
		return t == null ? n : await kr({
			value: n,
			schema: t
		});
	} catch (t) {
		throw D.isInstance(t) || k.isInstance(t) ? t : new D({
			text: e,
			cause: t
		});
	}
}
async function Ar({ text: e, schema: t }) {
	try {
		let n = Cn(e);
		return t == null ? {
			success: !0,
			value: n,
			rawValue: n
		} : await Y({
			value: n,
			schema: t
		});
	} catch (t) {
		return {
			success: !1,
			error: D.isInstance(t) ? t : new D({
				text: e,
				cause: t
			}),
			rawValue: void 0
		};
	}
}
function jr({ stream: e, schema: t }) {
	return e.pipeThrough(new TextDecoderStream()).pipeThrough(new Be()).pipeThrough(new TransformStream({ async transform({ data: e }, n) {
		e !== `[DONE]` && n.enqueue(await Ar({
			text: e,
			schema: t
		}));
	} }));
}
async function Mr({ provider: e, providerOptions: t, schema: n }) {
	if (t?.[e] == null) return;
	let r = await Y({
		value: t[e],
		schema: n
	});
	if (!r.success) throw new T({
		argument: `providerOptions`,
		message: `invalid ${e} provider options`,
		cause: r.error
	});
	return r.value;
}
async function Nr({ providerOptions: e, namespaces: t, resolution: n, schema: r }) {
	let i = [], a = [];
	for (let o of new Set(t)) {
		let t = await Mr({
			provider: o,
			providerOptions: e,
			schema: r
		});
		if (t != null) {
			if (n === `first`) return {
				options: t,
				namespaces: [o]
			};
			i.push(t), a.push(o);
		}
	}
	return {
		options: i.length === 0 ? void 0 : Object.assign({}, ...i),
		namespaces: a
	};
}
const Pr = () => globalThis.fetch;
function Fr(e) {
	return e.replace(/[\r\n]/g, ``).replace(/\\/g, `\\\\`).replace(/"/g, `\\"`);
}
function Ir(e, t) {
	let n = new TextEncoder(), r = !1, i, a = /* @__PURE__ */ new Set();
	async function* o() {
		for (let o of e) {
			if (r) return;
			let e = `--${t}\r\nContent-Disposition: form-data; name="${Fr(o.name)}"`;
			if (o.type === `field`) {
				yield n.encode(`${e}\r\n\r\n${o.value}\r\n`);
				continue;
			}
			let s = `; filename="${Fr(o.filename ?? `blob`)}"`, c = (o.mediaType ?? `application/octet-stream`).replace(/[\r\n]/g, ``);
			if (yield n.encode(`${e}${s}\r\nContent-Type: ${c}\r\n\r\n`), o.content instanceof Uint8Array) yield o.content;
			else {
				let e = o.content.getReader();
				i = e, a.add(o.content);
				let t = !1;
				try {
					for (;;) {
						let { done: n, value: i } = await e.read();
						if (n || r) {
							t = n;
							break;
						}
						yield i;
					}
				} finally {
					i = void 0, t || await e.cancel().catch(() => {}), e.releaseLock();
				}
				if (r) return;
			}
			yield n.encode(`\r
`);
		}
		yield n.encode(`--${t}--\r\n`);
	}
	return {
		stream: Ze(o()),
		async dispose(t) {
			if (r) return;
			r = !0;
			let n = i;
			n != null && await n.cancel(t).catch(() => {});
			for (let n of e) n.type === `file` && !(n.content instanceof Uint8Array) && !a.has(n.content) && await n.content.cancel(t).catch(() => {});
		}
	};
}
const Lr = async ({ url: e, headers: t = {}, parts: n, failedResponseHandler: r, successfulResponseHandler: i, abortSignal: a, fetch: o = Pr() }) => {
	let s = `ai-sdk-multipart-${nn()}`, c = Object.fromEntries(n.map((e) => [e.name, e.type === `field` ? e.value : `<file:${e.filename ?? e.name}>`])), l = Ir(n, s);
	try {
		let n = await o(e, {
			method: `POST`,
			headers: L({
				...t,
				"Content-Type": `multipart/form-data; boundary=${s}`
			}, `ai-sdk-provider-utils/${I}`, N()),
			body: l.stream,
			duplex: `half`,
			signal: a
		}), u = M(n);
		if (!n.ok) {
			let t;
			try {
				t = await r({
					response: n,
					url: e,
					requestBodyValues: c
				});
			} catch (t) {
				throw P(t) || m.isInstance(t) ? t : new m({
					message: `Failed to process error response`,
					cause: t,
					statusCode: n.status,
					url: e,
					responseHeaders: u,
					requestBodyValues: c
				});
			}
			throw t.value;
		}
		try {
			return await i({
				response: n,
				url: e,
				requestBodyValues: c
			});
		} catch (t) {
			throw t instanceof Error && (P(t) || m.isInstance(t)) ? t : new m({
				message: `Failed to process successful response`,
				cause: t,
				statusCode: n.status,
				url: e,
				responseHeaders: u,
				requestBodyValues: c
			});
		}
	} catch (t) {
		throw await l.dispose(t), F({
			error: t,
			url: e,
			requestBodyValues: c
		});
	}
};
const Rr = () => globalThis.fetch;
const zr = async ({ url: e, headers: t, body: n, failedResponseHandler: r, successfulResponseHandler: i, abortSignal: a, fetch: o }) => await Vr({
	url: e,
	headers: {
		"Content-Type": `application/json`,
		...t
	},
	body: {
		content: JSON.stringify(n),
		values: n
	},
	failedResponseHandler: r,
	successfulResponseHandler: i,
	abortSignal: a,
	fetch: o
});
const Br = async ({ url: e, headers: t, formData: n, failedResponseHandler: r, successfulResponseHandler: i, abortSignal: a, fetch: o }) => await Vr({
	url: e,
	headers: t,
	body: {
		content: n,
		values: Object.fromEntries(n.entries())
	},
	failedResponseHandler: r,
	successfulResponseHandler: i,
	abortSignal: a,
	fetch: o
});
const Vr = async ({ url: e, headers: t = {}, body: n, successfulResponseHandler: r, failedResponseHandler: i, abortSignal: a, fetch: o = Rr() }) => {
	try {
		let s = await o(e, {
			method: `POST`,
			headers: L(t, `ai-sdk-provider-utils/${I}`, N()),
			body: n.content,
			signal: a
		}), c = M(s);
		if (!s.ok) {
			let t;
			try {
				t = await i({
					response: s,
					url: e,
					requestBodyValues: n.values
				});
			} catch (t) {
				throw P(t) || m.isInstance(t) ? t : new m({
					message: `Failed to process error response`,
					cause: t,
					statusCode: s.status,
					url: e,
					responseHeaders: c,
					requestBodyValues: n.values
				});
			}
			throw t.value;
		}
		try {
			return await r({
				response: s,
				url: e,
				requestBodyValues: n.values
			});
		} catch (t) {
			throw t instanceof Error && (P(t) || m.isInstance(t)) ? t : new m({
				message: `Failed to process successful response`,
				cause: t,
				statusCode: s.status,
				url: e,
				responseHeaders: c,
				requestBodyValues: n.values
			});
		}
	} catch (t) {
		throw F({
			error: t,
			url: e,
			requestBodyValues: n.values
		});
	}
};
function Z(e) {
	return e;
}
function Hr(e) {
	return {
		...e,
		type: `dynamic`
	};
}
const Ur = Symbol.for(`vercel.ai.telemetry.redact`);
function Q(e, t) {
	return Object.create(Object.getPrototypeOf(e), {
		...Object.getOwnPropertyDescriptors(e),
		[Ur]: {
			value: t,
			configurable: !0
		}
	});
}
function Wr({ id: e, inputSchema: t, redactArgs: n }) {
	return ({ execute: r, outputSchema: i, needsApproval: a, toModelOutput: o, onInputStart: s, onInputDelta: c, onInputAvailable: l, ...u }) => Z({
		type: `provider`,
		isProviderExecuted: !1,
		id: e,
		args: n == null ? u : Q(u, n),
		inputSchema: t,
		outputSchema: i,
		execute: r,
		needsApproval: a,
		toModelOutput: o,
		onInputStart: s,
		onInputDelta: c,
		onInputAvailable: l
	});
}
function Gr({ id: e, inputSchema: t, outputSchema: n, redactArgs: r }) {
	return ({ execute: i, needsApproval: a, toModelOutput: o, onInputStart: s, onInputDelta: c, onInputAvailable: l, ...u }) => Z({
		type: `provider`,
		isProviderExecuted: !1,
		id: e,
		args: r == null ? u : Q(u, r),
		inputSchema: t,
		outputSchema: n,
		execute: i,
		needsApproval: a,
		toModelOutput: o,
		onInputStart: s,
		onInputDelta: c,
		onInputAvailable: l
	});
}
function Kr({ id: e, inputSchema: t, outputSchema: n, supportsDeferredResults: r, redactArgs: i }) {
	return ({ onInputStart: a, onInputDelta: o, onInputAvailable: s, ...c }) => Z({
		type: `provider`,
		isProviderExecuted: !0,
		id: e,
		args: i == null ? c : Q(c, i),
		inputSchema: t,
		outputSchema: n,
		onInputStart: a,
		onInputDelta: o,
		onInputAvailable: s,
		supportsDeferredResults: r
	});
}
async function qr(e) {
	return typeof e == `function` && (e = e()), e;
}
function Jr(e, t) {
	let n = typeof e == `function` ? e() : e;
	return n != null && (typeof n == `object` || typeof n == `function`) && typeof n.then == `function` ? Promise.resolve(n).then(t) : t(n);
}
function Yr({ part: e }) {
	if (Nt(e.mediaType)) return e.mediaType;
	if (e.data.type === `data`) {
		let t = jt({
			data: e.data.data,
			topLevelType: Mt(e.mediaType)
		});
		if (t) return t;
		throw new A({ functionality: `file of media type "${e.mediaType}" must specify subtype since it could not be auto-detected` });
	}
	throw new A({ functionality: `file of media type "${e.mediaType}" must specify subtype since it is not passed as inline bytes` });
}
function Xr({ reference: e, provider: t }) {
	let n = e[t];
	if (n != null) return n;
	throw new Se({
		provider: t,
		reference: e
	});
}
const Zr = ({ maxRetries: e = 2, initialDelayInMs: t = 2e3, backoffFactor: n = 2, abortSignal: r, shouldRetry: i, getDelayInMs: a = ({ exponentialBackoffDelay: e }) => e, createRetryError: o = ({ message: e }) => Error(e) }) => async (s) => Qr(s, {
	maxRetries: e,
	delayInMs: t,
	backoffFactor: n,
	abortSignal: r,
	shouldRetry: i,
	getDelayInMs: a,
	createRetryError: o
});
async function Qr(e, { maxRetries: t, delayInMs: n, backoffFactor: r, abortSignal: i, shouldRetry: a, getDelayInMs: o, createRetryError: s }, c = []) {
	try {
		return await e();
	} catch (l) {
		if (P(l) || t === 0) throw l;
		let u = C(l), d = [...c, l], f = d.length;
		if (f > t) throw s({
			message: `Failed after ${f} attempts. Last error: ${u}`,
			reason: `maxRetriesExceeded`,
			errors: d
		});
		if (await a(l) && f <= t) return await Ue(o({
			error: l,
			exponentialBackoffDelay: n
		}), { abortSignal: i }), Qr(e, {
			maxRetries: t,
			delayInMs: r * n,
			backoffFactor: r,
			abortSignal: i,
			shouldRetry: a,
			getDelayInMs: o,
			createRetryError: s
		}, d);
		throw f === 1 ? l : s({
			message: `Failed after ${f} attempts with non-retryable error: '${u}'`,
			reason: `errorNotRetryable`,
			errors: d
		});
	}
}
function $r(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		if (!/^(?:[\w-]+|\[\*])(?:\.[\w-]+|\[\*])*$/.test(n)) throw new T({
			argument: `experimental_binaryFields`,
			message: `Invalid binary field path "${n}"`
		});
		let e = t;
		for (let t of n.match(/\[\*]|[\w-]+/g)) {
			let n = t === `[*]` ? [null] : new TextEncoder().encode(`${t}"`);
			for (let t of n) {
				let n = e.get(t);
				n === void 0 && e.set(t, n = /* @__PURE__ */ new Map()), e = n;
			}
		}
		e.set(!0, e);
	}
	return t;
}
function ei(e, t) {
	let n = new Uint8Array(t), r = 0;
	for (let t of e) n.set(t, r), r += t.length;
	return n;
}
function ti(e, t = 65536) {
	let n = (/* @__PURE__ */ new Uint8Array(256)).fill(64);
	for (let e = 0; e < 64; e++) n[`ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/`.charCodeAt(e)] = e;
	let r = new TextEncoder(), i = [], a = /* @__PURE__ */ new Uint8Array(65536), o = 0, s = 0, c = /* @__PURE__ */ new Map(), l = [], u = 0, d = 0, f = !1, p = 0, m, h = [], g = /* @__PURE__ */ new Uint8Array(), _ = 0, v = 0, y = 0, b = 0, x = 0, S = (e) => {
		for (let t = 0; t < e.length;) {
			let n = Math.min(a.length - o, e.length - t);
			a.set(e.subarray(t, t + n), o), o += n, t += n, s += n, o === a.length && (i.push(a), a = /* @__PURE__ */ new Uint8Array(65536), o = 0);
		}
	}, C = (e, t, n) => S(e.subarray(t, n)), w = () => {
		h = [], g = /* @__PURE__ */ new Uint8Array(), _ = 0, v = 0, y = 0, b = 0, x = 0;
	}, ee = () => {
		_ > 0 && h.push(g.subarray(0, _)), g = new Uint8Array(Math.min(Math.max(v, 4096), 4 << 20)), _ = 0;
	}, te = () => y << (4 - b) * 6, T = () => {
		for (let e of [...h, g.subarray(0, _)]) S(r.encode(j(e)));
		let e = te();
		S(r.encode(j(Uint8Array.of(e >> 16, e >> 8, e)).slice(0, b) + `=`.repeat(x))), w();
	}, ne = () => {
		d = 0;
		let e = b && b - 1;
		if (x === (4 - b) % 4 && !(y & (1 << (4 - b) * 2) - 1) && v + e >= t) {
			let t = te(), n = ei([...h, g.subarray(0, _)], v + e);
			for (let r = 0; r < e; r++) n[v + r] = t >> 16 - 8 * r;
			let i = `[binary data: ${n.length} bytes; ref ${crypto.getRandomValues(/* @__PURE__ */ new Uint32Array(2)).join(`-`)}]`;
			c.set(i, n), S(r.encode(i)), w();
		} else T();
	};
	return {
		push: (t) => {
			let r = 0, { length: i } = t;
			for (let a = 0; a < i; a++) {
				let o = t[a];
				if (d === 3) {
					if (x === 0) {
						let e = y, r = b;
						for (let o; a < i && (o = n[t[a]]) < 64; a++) e = e << 6 | o, ++r === 4 && (_ + 3 > g.length && ee(), g[_++] = e >> 16, g[_++] = e >> 8, g[_++] = e, v += 3, e = 0, r = 0);
						y = e, b = r;
					}
					if (a >= i) break;
					o = t[a], o === 34 ? (ne(), r = a) : o === 61 && b > 1 && x < 4 - b ? x++ : (T(), d = 2, r = a--);
				} else if (d !== 0) d === 1 && (m = m?.get(o)), f ? f = !1 : o === 92 ? f = !0 : o === 34 && (d === 1 && (l.at(-1).next = m), d = 0);
				else if (o === 34) {
					let n = l.at(-1);
					u > 0 ? d = 2 : n?.keys && (p === 123 || p === 44) ? (d = 1, m = n.keys) : (n ? n.next : e)?.get(!0) ? (d = 3, C(t, r, a + 1)) : d = 2;
				} else if (o === 123 || o === 91) {
					p = o;
					let t = l.at(-1), n = u > 0 ? void 0 : t ? t.next : e, r = n?.get(null);
					o === 123 && n ? l.push({ keys: n }) : o === 91 && r ? l.push({
						keys: null,
						next: r
					}) : u++;
				} else o === 125 || o === 93 ? u > 0 ? u-- : l.pop() : (o === 44 || o === 58) && (p = o);
			}
			d !== 3 && C(t, r, i);
		},
		finish: () => (d === 3 && T(), {
			text: new TextDecoder().decode(ei([...i, a.subarray(0, o)], s)),
			binaries: c
		})
	};
}
function ni(e, t) {
	return typeof e == `string` ? t.get(e) ?? e : Array.isArray(e) ? e.map((e) => ni(e, t)) : typeof e == `object` && e ? Object.fromEntries(Object.entries(e).map(([e, n]) => [e, ni(n, t)])) : e;
}
function ri(e) {
	for (let [t, n] of e) Object.defineProperty(n, "toJSON", {
		value: () => t,
		configurable: !0
	});
	return () => {
		for (let t of e.values()) Reflect.deleteProperty(t, `toJSON`);
	};
}
function ii(e, t) {
	if (t.size === 0) return e;
	let n = Sr(e);
	return J({}, { validate: async (e) => {
		let r = ni(e, t), i = ri(t), a = n.validate ? await n.validate(r) : {
			success: !0,
			value: r
		};
		return a.success && i(), a;
	} });
}
const ai = new TextDecoder();
function oi({ stream: e, url: t, requestBodyValues: n, statusCode: r, responseHeaders: i }) {
	let a = e.getReader(), o = !1, s = () => {
		o ||= (a.releaseLock(), !0);
	};
	return new ReadableStream({
		async pull(e) {
			try {
				let { done: t, value: n } = await a.read();
				t ? (s(), e.close()) : e.enqueue(n);
			} catch (a) {
				if (s(), P(a)) {
					e.error(a);
					return;
				}
				e.error(F({
					error: new m({
						message: `Failed to process successful response`,
						cause: a,
						statusCode: r,
						url: t,
						responseHeaders: i,
						requestBodyValues: n
					}),
					url: t,
					requestBodyValues: n
				}));
			}
		},
		async cancel(e) {
			try {
				await a.cancel(e);
			} finally {
				s();
			}
		}
	});
}
async function si({ response: e, url: t }) {
	return ai.decode(await Zt({
		response: e,
		url: t
	}));
}
const ci = ({ errorSchema: e, errorToMessage: t, isRetryable: n }) => async ({ response: r, url: i, requestBodyValues: a }) => {
	let o = await si({
		response: r,
		url: i
	}), s = M(r);
	if (o.trim() === ``) return {
		responseHeaders: s,
		value: new m({
			message: r.statusText,
			url: i,
			requestBodyValues: a,
			statusCode: r.status,
			responseHeaders: s,
			responseBody: o,
			isRetryable: n?.(r)
		})
	};
	try {
		let c = await X({
			text: o,
			schema: e
		});
		return {
			responseHeaders: s,
			value: new m({
				message: t(c),
				url: i,
				requestBodyValues: a,
				statusCode: r.status,
				responseHeaders: s,
				responseBody: o,
				data: c,
				isRetryable: n?.(r, c)
			})
		};
	} catch {
		return {
			responseHeaders: s,
			value: new m({
				message: r.statusText,
				url: i,
				requestBodyValues: a,
				statusCode: r.status,
				responseHeaders: s,
				responseBody: o,
				isRetryable: n?.(r)
			})
		};
	}
};
const li = (e) => async ({ response: t, url: n, requestBodyValues: r }) => {
	let i = M(t);
	if (t.body == null) throw new v({});
	return {
		responseHeaders: i,
		value: jr({
			stream: oi({
				stream: t.body,
				url: n,
				requestBodyValues: r,
				statusCode: t.status,
				responseHeaders: i
			}),
			schema: e
		})
	};
};
const ui = (e, { experimental_binaryFields: t } = {}) => {
	let n = t?.length ? $r(t) : void 0;
	return async ({ response: t, url: r, requestBodyValues: i }) => {
		let a, o = e;
		if (n == null) a = await si({
			response: t,
			url: r
		});
		else {
			let i = ti(n);
			await Zt({
				response: t,
				url: r,
				onChunk: i.push
			});
			let s = i.finish();
			a = s.text, o = ii(e, s.binaries);
		}
		let s = await Ar({
			text: a,
			schema: o
		}), c = M(t);
		if (!s.success) throw new m({
			message: `Invalid JSON response`,
			cause: s.error,
			statusCode: t.status,
			responseHeaders: c,
			responseBody: a,
			url: r,
			requestBodyValues: i
		});
		return {
			responseHeaders: c,
			value: s.value,
			rawValue: s.rawValue
		};
	};
};
const di = (e, { maxLineBytes: t = 67108864 } = {}) => {
	if (!Number.isSafeInteger(t) || t <= 0) throw new T({
		argument: `maxLineBytes`,
		message: `maxLineBytes must be a positive safe integer.`
	});
	return async ({ response: n, url: r }) => {
		let i = M(n);
		if (n.body == null) throw new v({});
		return {
			responseHeaders: i,
			value: fi({
				stream: n.body,
				schema: e,
				url: r,
				maxLineBytes: t
			})
		};
	};
};
async function* fi({ stream: e, schema: t, url: n, maxLineBytes: r }) {
	let i = e.getReader(), a = new TextDecoder(), o = ``, s = 0, c = !1;
	try {
		for (;;) {
			let { done: e, value: l } = await i.read();
			if (e) {
				c = !0, o += a.decode();
				break;
			}
			let u = 0;
			for (; u < l.length;) {
				let e = l.indexOf(10, u), i = e === -1 ? l.length : e;
				if (s += i - u, s > r) throw new R({
					message: `JSON Lines response exceeded maximum line size of ${r} bytes.`,
					url: n
				});
				let c = e === -1 ? i : e + 1;
				if (o += a.decode(l.subarray(u, c), { stream: !0 }), e === -1) break;
				let d = o.slice(0, -1).replace(/\r$/, ``);
				o = ``, s = 0, u = c, d.trim().length > 0 && (yield await X({
					text: d,
					schema: t
				}));
			}
		}
		let e = o.replace(/\r$/, ``);
		e.trim().length > 0 && (yield await X({
			text: e,
			schema: t
		}));
	} finally {
		c || await i.cancel().catch(() => {}), i.releaseLock();
	}
}
const pi = () => async ({ response: e, url: t, requestBodyValues: n }) => {
	let r = M(e);
	if (!e.body) throw new m({
		message: `Response body is empty`,
		url: t,
		requestBodyValues: n,
		statusCode: e.status,
		responseHeaders: r,
		responseBody: void 0
	});
	try {
		let t = await e.arrayBuffer();
		return {
			responseHeaders: r,
			value: new Uint8Array(t)
		};
	} catch (i) {
		throw new m({
			message: `Failed to read response as array buffer`,
			url: t,
			requestBodyValues: n,
			statusCode: e.status,
			responseHeaders: r,
			responseBody: void 0,
			cause: i
		});
	}
};
const mi = () => async ({ response: e, url: t, requestBodyValues: n }) => {
	let r = M(e);
	if (e.body == null) throw new v({});
	return {
		responseHeaders: r,
		value: oi({
			stream: e.body,
			url: t,
			requestBodyValues: n,
			statusCode: e.status,
			responseHeaders: r
		})
	};
};
function $(e) {
	if (e == null) return !0;
	let t = typeof e;
	return t === `string` || t === `number` || t === `boolean` ? !0 : t === `function` || t === `symbol` || t === `bigint` ? !1 : Array.isArray(e) ? e.every($) : Object.getPrototypeOf(e) === Object.prototype && Object.values(e).every($);
}
const hi = `AI_SerializationError`;
const gi = `vercel.ai.error.${hi}`;
const _i = Symbol.for(gi);
var vi = class extends o {
	constructor({ message: e = `Failed to serialize value.`, cause: t } = {}) {
		super({
			name: hi,
			message: e,
			cause: t
		}), this[_i] = !0;
	}
	static isInstance(e) {
		return o.hasMarker(e, gi);
	}
};
function yi(e) {
	let t = {};
	for (let [n, r] of Object.entries(e.config)) if (n === `headers`) {
		let e = bi(r);
		$(e) && (t[n] = e);
	} else $(r) && (t[n] = r);
	return {
		modelId: e.modelId,
		config: t
	};
}
function bi(e) {
	let t = e;
	if (typeof e == `function` && (t = e()), t instanceof Promise) throw new vi({ message: `Cannot serialize asynchronous model options.` });
	return t;
}
function xi(e) {
	if (typeof e != `string`) return !1;
	let t = e.trimStart()[0];
	return t === `{` || t === `[`;
}
var Si = class {
	constructor(e = ``) {
		this.structure = { kind: `undetermined` }, this.append(e);
	}
	get hasCompleteStructuredValue() {
		return this.structure.kind === `structured` && this.structure.complete === !0;
	}
	append(e) {
		let t = this.structure;
		for (let n of e) if (t.kind === `undetermined`) {
			if (/\s/.test(n)) continue;
			if (n !== `{` && n !== `[`) {
				t = { kind: `other` };
				continue;
			}
			t = {
				kind: `structured`,
				stack: [n],
				inString: !1,
				escaped: !1,
				complete: !1
			};
		} else if (!(t.kind !== `structured` || t.complete)) {
			if (t.inString) t.escaped ? t.escaped = !1 : n === `\\` ? t.escaped = !0 : n === `"` && (t.inString = !1);
			else if (n === `"`) t.inString = !0;
			else if (n === `{` || n === `[`) t.stack.push(n);
			else if (n === `}` || n === `]`) {
				let e = n === `}` ? `{` : `[`;
				if (t.stack.at(-1) !== e) {
					t = { kind: `other` };
					continue;
				}
				t.stack.pop(), t.stack.length === 0 && (t.complete = !0);
			}
		}
		this.structure = t;
	}
};
var Ci = class {
	constructor(e, t = {}) {
		this.toolCalls = [], this.toolCallsById = /* @__PURE__ */ new Map(), this.toolCallsByIndex = /* @__PURE__ */ new Map(), this.usedToolCallIds = /* @__PURE__ */ new Set(), this.nextGeneratedIdSuffixes = /* @__PURE__ */ new Map(), this.controller = e, this._generateId = t.generateId ?? nn, this.typeValidation = t.typeValidation ?? `none`, this.extractMetadata = t.extractMetadata, this.buildToolCallProviderMetadata = t.buildToolCallProviderMetadata;
	}
	processDelta(e) {
		let t = e.function?.name, n = typeof t == `string` && t.trim().length === 0, r = this.getNonBlankString(e.id), i = this.getNonBlankString(t), a = e.function?.arguments, { index: o } = e, s = this.resolveToolCall({
			wireId: r,
			index: o,
			name: i,
			hasExplicitCallStart: i != null && xi(a),
			hasEmptyArguments: a == null || a.trim().length === 0
		});
		if (s.kind === `ambiguous`) return;
		let c;
		if (s.kind === `new`) {
			if (n) return;
			c = this.processNewToolCall(e, {
				wireId: r,
				index: o,
				name: i
			});
		} else c = s.toolCall, r != null && this.associateWireId(c, r), this.processExistingToolCall(c, e);
		o != null && this.associateIndex(c, o);
	}
	flush() {
		let e = this.toolCalls.every((e) => e.index != null) ? [...this.toolCalls].sort((e, t) => e.index - t.index || e.sequence - t.sequence) : this.toolCalls;
		for (let t of e) t.hasFinished || this.finishToolCall(t);
	}
	resolveToolCall({ wireId: e, index: t, name: n, hasExplicitCallStart: r, hasEmptyArguments: i }) {
		let a = t == null ? void 0 : this.toolCallsByIndex.get(t), o = this.filterToolCallsByName(a, n);
		if (e != null) {
			let s = this.toolCallsById.get(e);
			if (s != null) {
				if (t != null) {
					let e = o.filter((e) => s.has(e)), t = this.resolveMatchingToolCall(e, r);
					return t.kind === `new` ? n == null ? a == null ? this.resolveMatchingToolCall([...s], !1) : { kind: `ambiguous` } : { kind: `new` } : t;
				}
				if (n != null) {
					let e = [...s].filter((e) => e.function.name === n);
					return this.resolveMatchingToolCall(e, r);
				}
				return this.resolveMatchingToolCall([...s], !1);
			}
			return o.length > 0 ? r ? { kind: `new` } : this.resolveMatchingToolCall(o, n != null && i) : { kind: `new` };
		}
		if (a != null) return this.resolveMatchingToolCall(o, r);
		if (n != null) return { kind: `new` };
		let s = this.toolCalls.filter((e) => !e.hasFinished);
		return this.resolveMatchingToolCall(s, !1);
	}
	filterToolCallsByName(e, t) {
		return e == null ? [] : [...e].filter((e) => t == null || e.function.name === t);
	}
	resolveMatchingToolCall(e, t) {
		if (e.length === 0) return { kind: `new` };
		let n = e.filter((e) => !e.argumentState.hasCompleteStructuredValue);
		return !t && e.length === 1 ? {
			kind: `existing`,
			toolCall: e[0]
		} : n.length === 1 ? {
			kind: `existing`,
			toolCall: n[0]
		} : n.length > 1 || !t ? { kind: `ambiguous` } : { kind: `new` };
	}
	processNewToolCall(e, { wireId: t, index: n, name: r }) {
		if (this.typeValidation === `required`) {
			if (e.type !== `function`) throw new E({
				data: e,
				message: `Expected 'function' type.`
			});
		} else if (this.typeValidation === `if-present` && e.type != null && e.type !== `function`) throw new E({
			data: e,
			message: `Expected 'function' type.`
		});
		if (r == null) throw new E({
			data: e,
			message: `Expected 'function.name' to be a string.`
		});
		let i = this.createToolCallId(t);
		this.controller.enqueue({
			type: `tool-input-start`,
			id: i,
			toolName: r
		});
		let a = this.extractMetadata?.(e), o = e.function?.arguments ?? ``, s = {
			id: i,
			index: n ?? void 0,
			sequence: this.toolCalls.length,
			type: `function`,
			function: {
				name: r,
				arguments: o
			},
			argumentState: new Si(o),
			hasFinished: !1,
			metadata: a
		};
		return this.toolCalls.push(s), t != null && this.associateWireId(s, t), s.function.arguments.length > 0 && this.controller.enqueue({
			type: `tool-input-delta`,
			id: s.id,
			delta: s.function.arguments
		}), s;
	}
	associateWireId(e, t) {
		let n = this.toolCallsById.get(t);
		n ?? (n = /* @__PURE__ */ new Set(), this.toolCallsById.set(t, n)), n.add(e);
	}
	associateIndex(e, t) {
		let n = this.toolCallsByIndex.get(t);
		n ?? (n = /* @__PURE__ */ new Set(), this.toolCallsByIndex.set(t, n)), n.add(e);
	}
	createToolCallId(e) {
		if (e != null && !this.usedToolCallIds.has(e)) return this.usedToolCallIds.add(e), e;
		let t = this.getNonBlankString(this._generateId()) ?? `tool-call`;
		if (!this.usedToolCallIds.has(t)) return this.usedToolCallIds.add(t), t;
		let n = this.nextGeneratedIdSuffixes.get(t) ?? 1, r = n + this.usedToolCallIds.size;
		for (let e = n; e <= r; e++) {
			let n = `${t}-${e}`;
			if (!this.usedToolCallIds.has(n)) return this.usedToolCallIds.add(n), this.nextGeneratedIdSuffixes.set(t, e + 1), n;
		}
		throw Error(`Failed to create a unique tool call ID.`);
	}
	getNonBlankString(e) {
		return e != null && e.trim().length > 0 ? e : void 0;
	}
	processExistingToolCall(e, t) {
		e.hasFinished || t.function?.arguments != null && (e.argumentState.append(t.function.arguments), e.function.arguments += t.function.arguments, this.controller.enqueue({
			type: `tool-input-delta`,
			id: e.id,
			delta: t.function.arguments
		}));
	}
	finishToolCall(e) {
		this.controller.enqueue({
			type: `tool-input-end`,
			id: e.id
		});
		let t = this.buildToolCallProviderMetadata?.(e.metadata);
		this.controller.enqueue({
			type: `tool-call`,
			toolCallId: e.id,
			toolName: e.function.name,
			input: e.function.arguments,
			...t ? { providerMetadata: t } : {}
		}), e.hasFinished = !0;
	}
};
function wi(e) {
	if (e?.trim() === ``) throw new T({
		argument: `baseURL`,
		message: `baseURL must be a non-empty string.`
	});
	return e;
}
function Ti(e) {
	return e?.replace(/\/$/, ``);
}
function Ei(e, t) {
	return Object.defineProperty({ ...e }, "experimental_toolCaller", { value: t });
}
function Di(e) {
	let t = [];
	return JSON.stringify(e, function(e, n) {
		if (typeof n == `bigint`) return n.toString();
		if (typeof n != `object` || !n) return n;
		for (; t.length > 0 && t.at(-1) !== this;) t.pop();
		return t.includes(n) ? `[Circular]` : (t.push(n), n);
	});
}
export { $t, A, Ar, Be, Br, Ci, Cn, D, Di, E, Ee, Ei, Gr, He, Hr, J, Jr, Ke, Kr, L, Lr, Mr, Mt, N, Nr, Nt, Or, P, Pe, Q, Qt, S, Sr, T, Ti, Ue, Ve, Vr, Vt, Wr, X, Xe, Xr, Xt, Y, Ye, Yr, Z, Ze, Zr, _n, ae, an, at, br, bt, ci, cn, ct, di, dn, dt, en, et, gn, j, jt, k, kr, li, lt, m, mi, mn, mt, nn, o, on, ot, pi, pn, pt, qr, qt, sn, st, tn, u, ui, un, ut, ve, vn, vt, wi, yi, z, zr };
