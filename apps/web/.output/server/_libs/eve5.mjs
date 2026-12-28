function eveGlobal(e, t) {
	return globalThis[Symbol.for(e)] ??= t();
}
export { eveGlobal };
