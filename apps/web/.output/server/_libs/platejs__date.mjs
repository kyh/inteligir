import { KEYS, bindFirst, createSlatePlugin } from "./@platejs/basic-nodes+[...].mjs";
const CANONICAL_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const LEGACY_DATE_REGEX = /^[A-Z][a-z]{2} [A-Z][a-z]{2} \d{2} \d{4}$/;
const isValidDate = (date) => !Number.isNaN(date.getTime());
const pad = (value) => String(value).padStart(2, "0");
const formatDateValue = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const parseCanonicalDateValue = (value) => {
	if (!CANONICAL_DATE_REGEX.test(value)) return;
	const [yearString, monthString, dayString] = value.split("-");
	const year = Number(yearString);
	const month = Number(monthString);
	const day = Number(dayString);
	const parsed = new Date(year, month - 1, day, 12);
	if (!isValidDate(parsed)) return;
	if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) return;
	return parsed;
};
const normalizeDateValue = (value) => {
	if (value instanceof Date) {
		if (!isValidDate(value)) return {};
		return { date: formatDateValue(value) };
	}
	if (!value) return {};
	const trimmed = value.trim();
	if (!trimmed) return {};
	if (CANONICAL_DATE_REGEX.test(trimmed)) {
		if (parseCanonicalDateValue(trimmed)) return { date: trimmed };
		return { rawDate: trimmed };
	}
	if (LEGACY_DATE_REGEX.test(trimmed)) {
		const parsed = new Date(trimmed);
		if (isValidDate(parsed)) return { date: formatDateValue(parsed) };
	}
	return { rawDate: trimmed };
};
const insertDate = (editor, { date, ...options } = {}) => {
	const normalized = normalizeDateValue(date ?? /* @__PURE__ */ new Date());
	editor.tf.insertNodes([{
		children: [{ text: "" }],
		...normalized,
		type: editor.getType(KEYS.date)
	}, { text: " " }], options);
};
const BaseDatePlugin = createSlatePlugin({
	key: KEYS.date,
	node: {
		isElement: true,
		isInline: true,
		isVoid: true
	}
}).extendEditorTransforms(({ editor }) => ({ insert: { date: bindFirst(insertDate, editor) } }));
export { BaseDatePlugin, normalizeDateValue };
