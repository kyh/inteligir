function createMemoryInstrumentation(e) {
	return { async execute(t, n) {
		let { hooks: r, rootSessionId: i, traceSessionId: a } = e.resolveContext();
		let o = {
			...t,
			rootSessionId: i,
			traceSessionId: a,
			sessionId: e.sessionId
		};
		await r.publish({
			...o,
			type: `memory.operation.started`
		});
		try {
			let t = await e.runInContext({
				...o,
				type: `memory.operation`
			}, n);
			return await r.publish({
				outcome: `completed`,
				...o,
				outputRecords: t.outputRecords,
				recordCount: t.recordCount,
				type: `memory.operation.settled`
			}), t.value;
		} catch (e) {
			throw await r.publish({
				outcome: `failed`,
				...o,
				error: e,
				type: `memory.operation.settled`
			}), e;
		}
	} };
}
async function instrumentMemoryOperation(e, t, n) {
	return e === void 0 ? (await n()).value : await e.execute(typeof t == `function` ? t() : t, n);
}
export { createMemoryInstrumentation, instrumentMemoryOperation };
