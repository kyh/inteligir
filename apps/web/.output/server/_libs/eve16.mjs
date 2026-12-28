const INVALID_JSON_VALUE_CANDIDATE = Symbol(`invalid-json-value-candidate`);
function parseJsonValue(e) {
	let t = normalizeJsonValueCandidate(e);
	if (t === INVALID_JSON_VALUE_CANDIDATE) throw TypeError(`Expected a JSON-serializable value.`);
	return t;
}
function parseJsonObject(e) {
	let t = parseJsonValue(e);
	if (!isJsonObjectValue(t)) throw TypeError(`Expected a JSON-serializable object.`);
	return t;
}
function normalizeJsonValueCandidate(e, t = /* @__PURE__ */ new WeakSet()) {
	if (e === null || typeof e == `boolean` || typeof e == `string`) return e;
	if (typeof e == `number`) return Number.isFinite(e) ? e : INVALID_JSON_VALUE_CANDIDATE;
	if (Array.isArray(e)) {
		let n = [];
		for (let r of e) {
			let e = normalizeJsonValueCandidate(r, t);
			if (e === INVALID_JSON_VALUE_CANDIDATE) return INVALID_JSON_VALUE_CANDIDATE;
			n.push(e);
		}
		return n;
	}
	if (typeof e != `object` || e === void 0 || !isPlainObject(e) || t.has(e)) return INVALID_JSON_VALUE_CANDIDATE;
	t.add(e);
	let n = {};
	for (let [r, i] of Object.entries(e)) {
		if (i === void 0) continue;
		let e = normalizeJsonValueCandidate(i, t);
		if (e === INVALID_JSON_VALUE_CANDIDATE) return INVALID_JSON_VALUE_CANDIDATE;
		r === `__proto__` ? Object.defineProperty(n, r, {
			configurable: !0,
			enumerable: !0,
			value: e,
			writable: !0
		}) : n[r] = e;
	}
	return t.delete(e), n;
}
function isJsonObjectValue(e) {
	return e !== null && !Array.isArray(e) && typeof e == `object`;
}
function checkJsonBounds(e, t = {}) {
	let n = t.maxBytes ?? 1 / 0;
	let r = t.maxDepth ?? 1 / 0;
	let i = t.maxNodes ?? 1 / 0;
	let a = [{
		depth: 0,
		value: e
	}];
	let o = 1;
	let s = 0;
	for (; a.length > 0;) {
		let e = a.pop();
		if (e.depth > r) return `complexity`;
		if (typeof e.value == `string`) {
			if (n < 1 / 0 && (s += Buffer.byteLength(e.value, `utf8`)) > n) return `size`;
		} else if (Array.isArray(e.value)) {
			if (o + e.value.length > i) return `complexity`;
			o += e.value.length;
			for (let t of e.value) a.push({
				depth: e.depth + 1,
				value: t
			});
		} else if (e.value !== null && typeof e.value == `object`) {
			let t = e.value;
			for (let r of Object.keys(t)) {
				if (r === `__proto__`) return `prototype`;
				if (++o > i) return `complexity`;
				if (n < 1 / 0 && (s += Buffer.byteLength(r, `utf8`)) > n) return `size`;
				a.push({
					depth: e.depth + 1,
					value: t[r]
				});
			}
		}
	}
}
function isPlainObject(e) {
	let t = Object.getPrototypeOf(e);
	return t === null || Object.getPrototypeOf(t) === null;
}
export { checkJsonBounds, isJsonObjectValue, parseJsonObject, parseJsonValue };
