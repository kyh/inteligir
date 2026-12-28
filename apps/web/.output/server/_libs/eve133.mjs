function truncateHead(e) {
	return truncateByDirection(e, `head`);
}
function truncateTail(e) {
	return truncateByDirection(e, `tail`);
}
function truncateByDirection(e, t) {
	if (e.length === 0) return {
		output: ``,
		outputLines: 0,
		totalLines: 0,
		truncated: !1,
		lineTruncated: !1
	};
	let n = e.split(`
`);
	let r = n[n.length - 1] === ``;
	let i = r ? n.slice(0, -1) : n;
	let a = i.length;
	let o = t === `head`;
	let s = [];
	let c = 0;
	let l = !1;
	let u = o ? 0 : i.length - 1;
	let d = o ? 1 : -1;
	for (let e = u; e >= 0 && e < i.length && s.length < 2e3; e += d) {
		let t = i[e] ?? ``;
		t.length > 2e3 && (l = !0);
		let n = capLineLength(t);
		let r = Buffer.byteLength(n, `utf8`) + 1;
		if (c + r > 51200 && s.length > 0) break;
		s.push(n), c += r;
	}
	o || s.reverse();
	let f = s.length < a;
	let p = r && (!o || !f);
	return {
		output: s.join(`
`) + (p ? `
` : ``),
		outputLines: s.length,
		totalLines: a,
		truncated: f,
		lineTruncated: l
	};
}
function capLineLength(e) {
	return e.length <= 2e3 ? e : e.slice(0, 2e3) + ` [truncated]`;
}
export { capLineLength, truncateHead, truncateTail };
