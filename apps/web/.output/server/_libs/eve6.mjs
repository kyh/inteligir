function isObject(e) {
	return typeof e == `object` && !!e && !Array.isArray(e);
}
function isNonEmptyString(e) {
	return typeof e == `string` && e.length > 0;
}
function readNonEmptyString(e) {
	return isNonEmptyString(e) ? e : void 0;
}
function isThenable(e) {
	return isObject(e) && typeof e.then == `function`;
}
function isErrnoCode(e, t) {
	return e instanceof Error && `code` in e && e.code === t;
}
function isPlainRecord(e) {
	if (!isObject(e)) return !1;
	let t = Object.getPrototypeOf(e);
	return t === Object.prototype || t === null;
}
export { isErrnoCode, isNonEmptyString, isObject, isPlainRecord, isThenable, readNonEmptyString };
