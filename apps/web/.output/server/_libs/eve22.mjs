import { Fc } from "./eve21.mjs";
function conforming() {
	return (e) => e;
}
function known() {
	return Fc.string();
}
const id = Fc.string().min(1);
const jsonValue = Fc.lazy(() => Fc.union([
	Fc.null(),
	Fc.boolean(),
	Fc.number(),
	Fc.string(),
	Fc.array(jsonValue),
	Fc.record(Fc.string(), jsonValue)
]));
const jsonObject = Fc.record(Fc.string(), jsonValue);
const scope = conforming()(Fc.object({
	changeId: id.optional(),
	runId: id.optional(),
	taskId: id.optional(),
	turnId: id.optional()
}));
const cause = conforming()(Fc.union([
	Fc.object({ deliveryId: id }),
	Fc.object({ turnId: id }),
	Fc.object({ taskId: id }),
	Fc.object({ callId: id }),
	Fc.object({ interactionId: id }),
	Fc.object({ responseId: id }),
	Fc.object({ changeId: id }),
	Fc.object({ policy: Fc.string() }),
	Fc.object({ hook: Fc.string() })
]));
const principal = conforming()(Fc.object({
	id,
	issuer: Fc.string().optional(),
	type: Fc.string()
}));
const errorInfo = conforming()(Fc.object({
	code: Fc.string(),
	name: Fc.string().optional(),
	hint: Fc.string().optional(),
	id: Fc.string().optional(),
	message: Fc.string()
}));
const count = Fc.number().int().nonnegative();
const usage = conforming()(Fc.object({
	cacheReadTokens: count,
	cacheWriteTokens: count,
	costUsd: Fc.number().finite().nonnegative().optional(),
	inputTokens: count,
	outputTokens: count
}));
const valueReference = conforming()(Fc.object({
	mediaType: Fc.string().optional(),
	preview: Fc.string().optional(),
	ref: Fc.string().optional(),
	size: count.optional(),
	withheld: Fc.literal(!0).optional()
}));
const userPart = conforming()(Fc.union([Fc.object({
	kind: Fc.literal(`text`),
	text: Fc.string()
}), Fc.object({
	filename: Fc.string().optional(),
	kind: Fc.literal(`file`),
	mediaType: Fc.string(),
	ref: Fc.string().optional(),
	size: count.optional(),
	unavailable: Fc.literal(!0).optional(),
	url: Fc.string().optional()
})]));
function envelopeOf(e, t) {
	return Fc.object({
		data: t,
		scope: scope.optional(),
		type: Fc.literal(e)
	});
}
export { cause, conforming, envelopeOf, errorInfo, id, jsonObject, jsonValue, known, principal, usage, userPart, valueReference };
