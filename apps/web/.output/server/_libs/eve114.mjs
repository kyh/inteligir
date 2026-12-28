import { cause, conforming, envelopeOf, errorInfo, id, jsonValue, known, valueReference } from "./eve22.mjs";
import { Fc } from "./eve21.mjs";
const owner = conforming()(Fc.union([
	Fc.object({ runId: id }),
	Fc.object({ callId: id }),
	Fc.object({ turnId: id })
]));
const clearedBySchema = conforming()(Fc.union([Fc.object({ policy: Fc.string() }), Fc.object({ interactionId: id })]));
const callSchemas = {
	"call.requested": envelopeOf(`call.requested`, conforming()(Fc.object({
		callId: id,
		capability: Fc.object({
			kind: known(),
			name: Fc.string(),
			remote: Fc.literal(!0).optional(),
			label: Fc.string().optional(),
			hidden: Fc.literal(!0).optional()
		}),
		input: jsonValue.optional(),
		inputError: errorInfo.optional(),
		inputRef: valueReference.optional(),
		owner
	}))),
	"call.settled": envelopeOf(`call.settled`, conforming()(Fc.object({
		callId: id,
		cause: cause.optional(),
		error: errorInfo.optional(),
		outcome: known(),
		output: jsonValue.optional(),
		outputOf: Fc.object({ callId: id }).optional(),
		outputRef: valueReference.optional(),
		reason: Fc.string().optional(),
		label: Fc.string().optional()
	}))),
	"call.started": envelopeOf(`call.started`, conforming()(Fc.object({
		callId: id,
		clearedBy: clearedBySchema.optional(),
		taskId: id.optional()
	})))
};
const callProgressSchemas = {
	"call.input": envelopeOf(`call.input`, conforming()(Fc.object({
		callId: id,
		delta: Fc.string(),
		kind: known().optional(),
		name: Fc.string().optional()
	}))),
	"call.progress": envelopeOf(`call.progress`, conforming()(Fc.object({
		callId: id,
		output: jsonValue,
		label: Fc.string().optional()
	})))
};
export { callProgressSchemas, callSchemas, clearedBySchema };
