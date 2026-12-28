import { Fc } from "./eve21.mjs";
import { parseJsonObject, parseJsonValue } from "./eve16.mjs";
const jsonValueSchema = Fc.unknown().transform((e, t) => {
	try {
		return parseJsonValue(e);
	} catch (e) {
		return t.addIssue({
			code: `custom`,
			message: formatJsonParseError(e, `Expected a JSON-serializable value.`)
		}), Fc.NEVER;
	}
});
const jsonObjectSchema = Fc.unknown().transform((e, t) => {
	try {
		return parseJsonObject(e);
	} catch (e) {
		return t.addIssue({
			code: `custom`,
			message: formatJsonParseError(e, `Expected a JSON-serializable object.`)
		}), Fc.NEVER;
	}
});
function formatJsonParseError(e, t) {
	return e instanceof Error ? e.message : t;
}
export { jsonObjectSchema, jsonValueSchema };
