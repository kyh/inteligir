import { $t, Zt } from "./eve8.mjs";
import n from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
$t();
const a = createRequire(import.meta.url);
const o = fileURLToPath(import.meta.url);
n.dirname(o);
var s = Object.create;
var c = Object.defineProperty;
var l = Object.getOwnPropertyDescriptor;
var u = Object.getOwnPropertyNames;
var d = Object.getPrototypeOf;
var f = Object.prototype.hasOwnProperty;
var p = ((e) => typeof a < `u` ? a : typeof Proxy < `u` ? new Proxy(e, { get: (e, t) => (typeof a < `u` ? a : e)[t] }) : e)(function(e) {
	if (typeof a < `u`) return a.apply(this, arguments);
	throw Error(`Dynamic require of "` + e + `" is not supported`);
});
var m = (e, t) => () => (e && (t = e(e = 0)), t);
var h = (e, t) => () => (t || e((t = { exports: {} }).exports, t), t.exports);
var g = (e, t) => {
	for (var n in t) c(e, n, {
		get: t[n],
		enumerable: !0
	});
};
var _ = (e, t, n, r) => {
	if (t && typeof t == `object` || typeof t == `function`) for (let i of u(t)) !f.call(e, i) && i !== n && c(e, i, {
		get: () => t[i],
		enumerable: !(r = l(t, i)) || r.enumerable
	});
	return e;
};
var v = (e, t, n) => (_(e, t, `default`), n && _(n, t, `default`));
var y = (e, t, n) => (n = e == null ? {} : s(d(e)), _(t || !e || !e.__esModule ? c(n, `default`, {
	value: e,
	enumerable: !0
}) : n, e));
var b = (e) => _(c({}, `__esModule`, { value: !0 }), e);
var x = {};
var S = m(() => {
	v(x, Zt);
});
export { S, b, g, h, m, p, v, x, y };
