import { ZodISODate, ZodISODateTime, ZodNumber } from "./ai+zod.mjs";
import { _coercedNumber, _isoDate, _isoDateTime } from "./@ai-sdk/gateway+[...].mjs";
function datetime(params) {
	return _isoDateTime(ZodISODateTime, params);
}
function date(params) {
	return _isoDate(ZodISODate, params);
}
function number(params) {
	return _coercedNumber(ZodNumber, params);
}
export { date, datetime, number };
