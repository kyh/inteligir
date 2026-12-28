function shellQuote(e) {
	return `'${e.replaceAll(`'`, `'\\''`)}'`;
}
export { shellQuote };
