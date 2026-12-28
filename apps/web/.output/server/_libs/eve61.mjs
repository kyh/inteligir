import { S, b, w, x } from "./eve59.mjs";
import { R } from "./eve60.mjs";
import { $l, Fl, Ft, It, Lt, T, Tu, Wu, Xt, Zu, ho, io, nn, on, rn, tu } from "./eve58.mjs";
import { W } from "./eve24.mjs";
function D(e) {
	b(`createHook()`, `https://workflow-sdk.dev/docs/api-reference/workflow/create-hook`, D);
}
async function A(e, t = {}) {
	let n = $l.getStore(), a = n?.workflowMetadata?.workflowRunId;
	if (!a) throw new W(`setAttributes() must be called from a 'use workflow' or 'use step' function. Calling it from plain host code is not supported.`);
	let o = {
		type: `step`,
		stepId: n.stepMetadata.stepId,
		attempt: n.stepMetadata.attempt
	}, s = w(e, t, o);
	s.length !== 0 && (n.runReadyBarrier && await n.runReadyBarrier, await (await io()).events.create(a, {
		eventType: `attr_set`,
		specVersion: R(n.runSpecVersion),
		eventData: {
			changes: s,
			writer: o,
			...t.allowReservedAttributes === !0 ? { allowReservedAttributes: !0 } : {}
		}
	}, { inBand: !1 }));
}
function j() {
	let e = $l.getStore();
	return e || x(`getStepMetadata()`, `https://workflow-sdk.dev/docs/api-reference/workflow/get-step-metadata`, j), e.stepMetadata;
}
function M() {
	let t = $l.getStore();
	return t || S(`getWorkflowMetadata()`, `https://workflow-sdk.dev/docs/api-reference/workflow/get-workflow-metadata`, M), t.workflowMetadata;
}
function N(t = {}) {
	let n = $l.getStore();
	n || S(`getWritable()`, `https://workflow-sdk.dev/docs/api-reference/workflow/get-writable`, N);
	let { namespace: r } = t, i = n.workflowMetadata.workflowRunId, a = tu(i, r);
	n.writables ??= /* @__PURE__ */ new Map();
	let o = n.writables, s = o.get(a);
	if (s) return s.writable;
	let C = Xt();
	C.deferReleaseSettlement = n.streamStates !== void 0;
	let w = Tu(Zu(globalThis, n.ops, i, n.encryptionKey, !0, n.runReadyBarrier), n.encryptionKey), T$1 = new Wu(i, a, n.runReadyBarrier);
	n.streamStates ??= [], n.streamStates.push(C), n.ops.push(C.promise), on(w.readable, T$1, C).catch(() => {});
	let E = nn(w.writable, C);
	return rn(E, C), Object.defineProperty(E, T, {
		value: a,
		writable: !1
	}), Object.defineProperty(E, Ft, {
		value: i,
		writable: !1
	}), n.workflowDeploymentId && Object.defineProperty(E, It, {
		value: n.workflowDeploymentId,
		writable: !1
	}), Fl(n.encryptionKey) && Object.defineProperty(E, Lt, {
		value: ho(n.encryptionKey.keyPair.publicKey),
		writable: !1
	}), o.set(a, {
		writable: E,
		state: C
	}), E;
}
export { A, D, M, N, j };
