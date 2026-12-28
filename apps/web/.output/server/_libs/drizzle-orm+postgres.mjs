import fs from "fs";
import y from "os";
import Stream from "stream";
import net from "net";
import tls from "tls";
import crypto from "crypto";
import { performance } from "perf_hooks";
const entityKind = Symbol.for("drizzle:entityKind");
const kindsByConstructor = /* @__PURE__ */ new WeakMap();
function collectKinds(ctor) {
	const kinds = /* @__PURE__ */ new Set();
	for (let cls = ctor; cls; cls = Object.getPrototypeOf(cls)) if (entityKind in cls) kinds.add(cls[entityKind]);
	kindsByConstructor.set(ctor, kinds);
	return kinds;
}
const nativeHasInstance = Function.prototype[Symbol.hasInstance];
function is(value, type) {
	if (nativeHasInstance.call(type, value)) return true;
	if (value === null || typeof value !== "object") return false;
	const ctor = Object.getPrototypeOf(value)?.constructor;
	if (typeof ctor !== "function") return false;
	return (kindsByConstructor.get(ctor) ?? collectKinds(ctor)).has(type[entityKind]);
}
function entityKindsOf(value) {
	if (value === null || typeof value !== "object") return void 0;
	const ctor = Object.getPrototypeOf(value)?.constructor;
	if (typeof ctor !== "function") return void 0;
	return kindsByConstructor.get(ctor) ?? collectKinds(ctor);
}
const OriginalColumn = Symbol.for("drizzle:OriginalColumn");
const noop$2 = (v) => v;
noop$2.isNoop = true;
var Column = class {
	static [entityKind] = "Column";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	/** @internal */
	codec;
	name;
	keyAsName;
	primary;
	notNull;
	default;
	defaultFn;
	onUpdateFn;
	hasDefault;
	isUnique;
	uniqueName;
	uniqueType;
	dataType;
	columnType;
	enumValues = void 0;
	generated = void 0;
	generatedIdentity = void 0;
	length;
	isLengthExact;
	isAlias;
	/** @internal */
	config;
	/** @internal */
	table;
	/** @internal */
	onInit() {}
	constructor(table, config) {
		this.config = config;
		this.onInit();
		this.table = table;
		this.name = config.name;
		this.isAlias = false;
		this.keyAsName = config.keyAsName;
		this.notNull = config.notNull;
		this.default = config.default;
		this.defaultFn = config.defaultFn;
		this.onUpdateFn = config.onUpdateFn;
		this.hasDefault = config.hasDefault;
		this.primary = config.primaryKey;
		this.isUnique = config.isUnique;
		this.uniqueName = config.uniqueName;
		this.uniqueType = config.uniqueType;
		this.dataType = config.dataType;
		this.columnType = config.columnType;
		this.generated = config.generated;
		this.generatedIdentity = config.generatedIdentity;
		this.length = config["length"];
		this.isLengthExact = config["isLengthExact"];
	}
	mapFromDriverValue = noop$2;
	mapToDriverValue = noop$2;
	/** @internal */
	postBuild() {
		return this;
	}
	/** @internal */
	shouldDisableInsert() {
		return this.config.generated !== void 0 && this.config.generated.type !== "byDefault";
	}
	/** @internal */
	[OriginalColumn]() {
		return this;
	}
};
var StringChunk = class {
	value;
	static [entityKind] = "StringChunk";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(value) {
		this.value = value;
	}
};
/** Shared string chunks, keyed by their values */
const commonStringChunks = {
	", ": new StringChunk(", "),
	" ": new StringChunk(" "),
	"(": new StringChunk("("),
	")": new StringChunk(")"),
	"((": new StringChunk("(("),
	"))": new StringChunk("))"),
	"), (": new StringChunk("), ("),
	".": new StringChunk("."),
	default: new StringChunk("default"),
	null: new StringChunk("null"),
	"1 = 0": new StringChunk("1 = 0"),
	"1 = 1": new StringChunk("1 = 1"),
	" = ": new StringChunk(" = "),
	" <> ": new StringChunk(" <> "),
	" > ": new StringChunk(" > "),
	" >= ": new StringChunk(" >= "),
	" < ": new StringChunk(" < "),
	" <= ": new StringChunk(" <= "),
	" in ": new StringChunk(" in "),
	" not in ": new StringChunk(" not in "),
	") and (": new StringChunk(") and ("),
	") or (": new StringChunk(") or ("),
	"not (": new StringChunk("not ("),
	"with ": new StringChunk("with "),
	"select ": new StringChunk("select "),
	"(select ": new StringChunk("(select "),
	"values ": new StringChunk("values "),
	" from ": new StringChunk(" from "),
	".* from ": new StringChunk(".* from "),
	" as ": new StringChunk(" as "),
	") as ": new StringChunk(") as "),
	" inner join ": new StringChunk(" inner join "),
	" cross join ": new StringChunk(" cross join "),
	" on ": new StringChunk(" on "),
	" where ": new StringChunk(" where "),
	" order by ": new StringChunk(" order by "),
	" asc": new StringChunk(" asc"),
	" desc": new StringChunk(" desc"),
	" limit ": new StringChunk(" limit "),
	" limit 1": new StringChunk(" limit 1"),
	" offset ": new StringChunk(" offset "),
	"top(1) ": new StringChunk("top(1) "),
	"exists (select * from ": new StringChunk("exists (select * from "),
	"not exists (select * from ": new StringChunk("not exists (select * from "),
	"select count(*) as ": new StringChunk("select count(*) as "),
	"(select count(*) from ": new StringChunk("(select count(*) from "),
	"min(": new StringChunk("min("),
	"max(": new StringChunk("max("),
	"count(": new StringChunk("count("),
	"avg(": new StringChunk("avg("),
	"first(": new StringChunk("first(")
};
var DrizzleError = class extends Error {
	static [entityKind] = "DrizzleError";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor({ message, cause }) {
		super(message);
		this.name = "DrizzleError";
		this.cause = cause;
	}
};
var DrizzleQueryError = class DrizzleQueryError extends Error {
	query;
	params;
	cause;
	static [entityKind] = "DrizzleQueryError";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(query, params, cause) {
		super(params ? `Failed query: ${query}\nparams: ${params}` : `Failed query: ${query}`);
		this.query = query;
		this.params = params;
		this.cause = cause;
		this.name = "DrizzleQueryError";
		Error.captureStackTrace(this, DrizzleQueryError);
		if (cause) this.cause = cause;
	}
};
var TransactionRollbackError = class extends DrizzleError {
	static [entityKind] = "TransactionRollbackError";
	constructor() {
		super({ message: "Rollback" });
		this.name = "TransactionRollbackError";
	}
};
/** @internal */
const TableName = Symbol.for("drizzle:Name");
/** @internal */
const TableSchema = Symbol.for("drizzle:Schema");
/** @internal */
const TableColumns = Symbol.for("drizzle:Columns");
/** @internal */
const ExtraConfigColumns = Symbol.for("drizzle:ExtraConfigColumns");
/** @internal */
const OriginalName = Symbol.for("drizzle:OriginalName");
/** @internal */
const BaseName = Symbol.for("drizzle:BaseName");
/** @internal */
const IsAlias = Symbol.for("drizzle:IsAlias");
/** @internal */
const Qualifier = Symbol.for("drizzle:Qualifier");
/** @internal */
const ExtraConfigBuilder = Symbol.for("drizzle:ExtraConfigBuilder");
const IsDrizzleTable = Symbol.for("drizzle:IsDrizzleTable");
var Table = class {
	static [entityKind] = "Table";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	/** @internal */
	static Symbol = {
		Name: TableName,
		Schema: TableSchema,
		OriginalName,
		Columns: TableColumns,
		ExtraConfigColumns,
		BaseName,
		IsAlias,
		ExtraConfigBuilder
	};
	/**
	* @internal
	* Can be changed if the table is aliased.
	*/
	[TableName];
	/**
	* @internal
	* Used to store the original name of the table, before any aliasing.
	*/
	[OriginalName];
	/** @internal */
	[TableSchema];
	/** @internal */
	[TableColumns];
	/** @internal */
	[ExtraConfigColumns];
	/**
	*  @internal
	* Used to store the table name before the transformation via the `tableCreator` functions.
	*/
	[BaseName];
	/** @internal */
	[IsAlias] = false;
	/** @internal */
	[IsDrizzleTable] = true;
	/** @internal */
	[ExtraConfigBuilder] = void 0;
	constructor(name, schema, baseName) {
		this[TableName] = this[OriginalName] = name;
		this[TableSchema] = schema;
		this[BaseName] = baseName;
	}
};
function getTableName(table) {
	return table[TableName];
}
var Subquery = class {
	static [entityKind] = "Subquery";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	/** @internal */
	get [TableName]() {
		return this._.alias;
	}
	/** @internal */
	get [TableSchema]() {}
	/** @internal */
	get [OriginalName]() {
		return this._.alias;
	}
	/** @internal */
	get [IsAlias]() {
		return false;
	}
	/** @internal */
	get [TableColumns]() {
		return this._.selectedFields;
	}
	constructor(sql, fields, alias, isWith = false) {
		this._ = {
			brand: "Subquery",
			sql,
			selectedFields: fields,
			alias,
			isWith
		};
	}
};
var WithSubquery = class extends Subquery {
	static [entityKind] = "WithSubquery";
};
function iife(fn, ...args) {
	return fn(...args);
}
/** @internal */
const tracer = { startActiveSpan(name, fn) {
	return fn();
} };
const ViewBaseConfig = Symbol.for("drizzle:ViewBaseConfig");
const IsDrizzleView = Symbol.for("drizzle:IsDrizzleView");
var View = class {
	static [entityKind] = "View";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	/** @internal */
	[ViewBaseConfig];
	/** @internal */
	[IsDrizzleView] = true;
	/** @internal */
	get [TableName]() {
		return this[ViewBaseConfig].name;
	}
	/** @internal */
	get [TableSchema]() {
		return this[ViewBaseConfig].schema;
	}
	/** @internal */
	get [IsAlias]() {
		return this[ViewBaseConfig].isAlias;
	}
	/** @internal */
	get [OriginalName]() {
		return this[ViewBaseConfig].originalName;
	}
	/** @internal */
	get [TableColumns]() {
		return this[ViewBaseConfig].selectedFields;
	}
	constructor({ name, schema, selectedFields, query }) {
		this[ViewBaseConfig] = {
			name,
			originalName: name,
			schema,
			selectedFields,
			query,
			isExisting: !query,
			isAlias: false
		};
	}
};
function isSQLWrapper(value) {
	return value !== null && value !== void 0 && typeof value.getSQL === "function";
}
var SQL = class SQL {
	queryChunks;
	static [entityKind] = "SQL";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	/** @internal */
	decoder = noopDecoder;
	/** @internal */
	shouldInlineParams = false;
	constructor(queryChunks) {
		this.queryChunks = queryChunks;
	}
	append(query) {
		this.queryChunks.push(...query.queryChunks);
		return this;
	}
	toQuery(config) {
		return this.buildQueryFromSourceParams(this.queryChunks, config);
	}
	buildQueryFromSourceParams(chunks, _config) {
		const out = { sql: "" };
		const params = [];
		const bounds = _config.tagged ? [] : void 0;
		this.collectSQL(chunks, _config, _config.paramStartIndex || { value: 0 }, _config.inlineParams || this.shouldInlineParams, out, params, bounds);
		const query = out.sql;
		if (bounds === void 0) return {
			sql: query,
			params
		};
		const segments = new Array(bounds.length);
		for (let i = 0; i < bounds.length; ++i) segments[i] = query.slice(bounds[i], i + 1 < bounds.length ? bounds[i + 1] : query.length);
		return {
			sql: query,
			params,
			_sql: Object.assign(segments, { raw: segments })
		};
	}
	collectSQL(chunks, config, paramStartIndex, inlineParams, out, params, bounds) {
		const { escapeName, escapeParam, codecs, invokeSource } = config;
		for (let i = 0; i < chunks.length; ++i) {
			if (bounds !== void 0) bounds.push(out.sql.length);
			const chunk = chunks[i];
			const kind = chunkKindOf(chunk);
			if (isChunk(chunk, kind, chunkKinds.string)) {
				out.sql += chunk.value ?? "";
				continue;
			}
			if (isChunk(chunk, kind, chunkKinds.sql)) {
				this.collectSQL(chunk.queryChunks, config, paramStartIndex, inlineParams || chunk.shouldInlineParams, out, params, void 0);
				continue;
			}
			if (isChunk(chunk, kind, chunkKinds.name)) {
				out.sql += escapeName(chunk.value);
				continue;
			}
			if (chunk === void 0) continue;
			if (isChunk(chunk, kind, chunkKinds.column)) {
				const columnName = chunk.name;
				if (invokeSource === "indexes") {
					out.sql += escapeName(columnName);
					continue;
				}
				const schemaName = invokeSource === "mssql-check" ? void 0 : chunk.table[Table.Symbol.Schema];
				out.sql += chunk.isAlias ? escapeName(chunk.name) : chunk.table[IsAlias] || schemaName === void 0 ? escapeName(chunk.table[Table.Symbol.Name]) + "." + escapeName(columnName) : escapeName(schemaName) + "." + escapeName(chunk.table[Table.Symbol.Name]) + "." + escapeName(columnName);
				continue;
			}
			if (isChunk(chunk, kind, chunkKinds.param)) {
				const paramValue = chunk.value;
				const valueKind = chunkKindOf(paramValue);
				if (isChunk(paramValue, valueKind, chunkKinds.sql)) {
					const nested = paramValue;
					this.collectSQL(nested.queryChunks, config, paramStartIndex, inlineParams || nested.shouldInlineParams, out, params, void 0);
					continue;
				}
				const encoder = chunk.encoder;
				const paramCodecs = codecs && chunkKindOf(encoder) === chunkKinds.column ? codecs.codecsOf(encoder) : void 0;
				if (valueKind === chunkKinds.placeholder) {
					const escaped = escapeParam(paramStartIndex.value++, chunk);
					const normalize = paramCodecs?.normalizeParam;
					const cast = paramCodecs?.castParam;
					chunk.codec = normalize ? (value) => normalize(value, encoder.dimensions) : void 0;
					out.sql += cast ? cast(escaped, encoder, encoder.dimensions) : escaped;
					params.push(chunk);
					continue;
				}
				this.collectBoundValue(paramValue, encoder, paramCodecs, config, paramStartIndex, inlineParams, out, params);
				continue;
			}
			if (isChunk(chunk, kind, chunkKinds.placeholder)) {
				out.sql += escapeParam(paramStartIndex.value++, chunk);
				params.push(chunk);
				continue;
			}
			if (isChunk(chunk, kind, chunkKinds.table)) {
				const schemaName = chunk[Table.Symbol.Schema];
				const tableName = chunk[Table.Symbol.Name];
				if (invokeSource === "mssql-view-with-schemabinding") {
					out.sql += (schemaName === void 0 ? escapeName("dbo") : escapeName(schemaName)) + "." + escapeName(tableName);
					continue;
				}
				out.sql += schemaName === void 0 || chunk[IsAlias] ? escapeName(tableName) : escapeName(schemaName) + "." + escapeName(tableName);
				continue;
			}
			if (isChunk(chunk, kind, chunkKinds.view)) {
				const schemaName = chunk[ViewBaseConfig].schema;
				const viewName = chunk[ViewBaseConfig].name;
				out.sql += schemaName === void 0 || chunk[ViewBaseConfig].isAlias ? escapeName(viewName) : escapeName(schemaName) + "." + escapeName(viewName);
				continue;
			}
			if (isChunk(chunk, kind, chunkKinds.aliased) && chunk.fieldAlias !== void 0) {
				out.sql += (chunk.origin !== void 0 ? escapeName(chunk.origin) + "." : "") + escapeName(chunk.fieldAlias);
				continue;
			}
			if (isChunk(chunk, kind, chunkKinds.valueRows)) {
				const { cells, encoders } = chunk;
				const width = encoders.length;
				const paramCodecs = new Array(width);
				for (let j = 0; j < width; ++j) {
					const encoder = encoders[j];
					paramCodecs[j] = codecs && chunkKindOf(encoder) === chunkKinds.column ? codecs.codecsOf(encoder) : void 0;
				}
				out.sql += "(";
				for (let j = 0, column = 0; j < cells.length; ++j, ++column) {
					if (column === width) {
						column = 0;
						out.sql += "), (";
					} else if (column > 0) out.sql += ", ";
					const cell = cells[j];
					const cellKind = chunkKindOf(cell);
					if (cellKind === chunkKinds.other) {
						this.collectBoundValue(cell, encoders[column], paramCodecs[column], config, paramStartIndex, inlineParams, out, params);
						continue;
					}
					if (isChunk(cell, cellKind, chunkKinds.string)) {
						out.sql += cell.value ?? "";
						continue;
					}
					this.collectSQL([cellKind === chunkKinds.sql ? cell : new Param(cell, encoders[column])], config, paramStartIndex, inlineParams, out, params, void 0);
				}
				out.sql += ")";
				continue;
			}
			if (isChunk(chunk, kind, chunkKinds.subquery)) {
				if (chunk._.isWith) {
					out.sql += escapeName(chunk._.alias);
					continue;
				}
				const nested = chunk._.sql;
				out.sql += "(";
				this.collectSQL(nested.queryChunks, config, paramStartIndex, inlineParams || nested.shouldInlineParams, out, params, void 0);
				out.sql += ") " + escapeName(chunk._.alias);
				continue;
			}
			if (typeof chunk === "function" && "enumName" in chunk) {
				if ("schema" in chunk && chunk.schema) {
					out.sql += escapeName(chunk.schema) + "." + escapeName(chunk.enumName);
					continue;
				}
				out.sql += escapeName(chunk.enumName);
				continue;
			}
			if (isSQLWrapper(chunk)) {
				const nested = chunk.getSQL();
				const nestedInlineParams = inlineParams || nested.shouldInlineParams;
				if (chunk.shouldOmitSQLParens?.()) {
					this.collectSQL(nested.queryChunks, config, paramStartIndex, nestedInlineParams, out, params, void 0);
					continue;
				}
				out.sql += "(";
				this.collectSQL(nested.queryChunks, config, paramStartIndex, nestedInlineParams, out, params, void 0);
				out.sql += ")";
				continue;
			}
			if (Array.isArray(chunk)) {
				out.sql += "(";
				const element = [void 0];
				for (let j = 0; j < chunk.length; ++j) {
					if (j > 0) out.sql += ", ";
					element[0] = chunk[j];
					this.collectSQL(element, config, paramStartIndex, inlineParams, out, params, void 0);
				}
				out.sql += ")";
				continue;
			}
			if (inlineParams) {
				out.sql += this.mapInlineParam(chunk, config);
				continue;
			}
			out.sql += escapeParam(paramStartIndex.value++, chunk);
			params.push(chunk);
		}
	}
	collectBoundValue(value, encoder, paramCodecs, config, paramStartIndex, inlineParams, out, params) {
		let mappedValue = value;
		if (value !== null) {
			if (!encoder.mapToDriverValue.isNoop) mappedValue = encoder.mapToDriverValue(value);
			if (chunkKindOf(mappedValue) === chunkKinds.sql) {
				const nested = mappedValue;
				this.collectSQL(nested.queryChunks, config, paramStartIndex, inlineParams || nested.shouldInlineParams, out, params, void 0);
				return;
			}
			const normalize = paramCodecs?.normalizeParam;
			if (!inlineParams && normalize) mappedValue = normalize(mappedValue, encoder.dimensions);
		}
		if (inlineParams) {
			out.sql += this.mapInlineParam(mappedValue, config);
			return;
		}
		const { escapeParam } = config;
		const escaped = escapeParam(paramStartIndex.value++, mappedValue);
		const cast = paramCodecs?.castParam;
		out.sql += cast ? cast(escaped, encoder, encoder.dimensions) : escaped;
		params.push(mappedValue);
	}
	mapInlineParam(chunk, { escapeString }) {
		if (chunk === null) return "null";
		if (typeof chunk === "number" || typeof chunk === "boolean" || typeof chunk === "bigint") return chunk.toString();
		if (typeof chunk === "string") return escapeString(chunk);
		if (typeof chunk === "object") {
			const mappedValueAsString = chunk.toString();
			if (mappedValueAsString === "[object Object]") return escapeString(JSON.stringify(chunk));
			return escapeString(mappedValueAsString);
		}
		throw new Error("Unexpected param value: " + chunk);
	}
	getSQL() {
		return this;
	}
	as(alias) {
		if (alias === void 0) return this;
		return new SQL.Aliased(this, alias);
	}
	mapWith(decoder) {
		this.decoder = typeof decoder === "function" ? { mapFromDriverValue: decoder } : decoder;
		return this;
	}
	nullable() {
		return this;
	}
	inlineParams() {
		this.shouldInlineParams = true;
		return this;
	}
	/**
	* This method is used to conditionally include a part of the query.
	*
	* @param condition - Condition to check
	* @returns itself if the condition is `true`, otherwise `undefined`
	*/
	if(condition) {
		return condition ? this : void 0;
	}
};
/**
* Ids of the chunk classes `chunkKindOf` tells apart
*/
const chunkKinds = {
	other: 0,
	string: 1,
	sql: 2,
	name: 3,
	column: 4,
	param: 5,
	placeholder: 6,
	table: 7,
	view: 8,
	aliased: 9,
	subquery: 10,
	valueRows: 11
};
const chunkKindByConstructor = /* @__PURE__ */ new WeakMap();
const chunkKindKey = Symbol("drizzle:chunkKind");
function resolveChunkKind(ctor, kinds) {
	const kind = kinds.has(StringChunk[entityKind]) ? chunkKinds.string : kinds.has(SQL[entityKind]) ? chunkKinds.sql : kinds.has(Name[entityKind]) ? chunkKinds.name : kinds.has(Column[entityKind]) ? chunkKinds.column : kinds.has(Param[entityKind]) ? chunkKinds.param : kinds.has(Placeholder[entityKind]) ? chunkKinds.placeholder : kinds.has(Table[entityKind]) ? chunkKinds.table : kinds.has(View[entityKind]) ? chunkKinds.view : kinds.has(SQL.Aliased[entityKind]) ? chunkKinds.aliased : kinds.has(Subquery[entityKind]) ? chunkKinds.subquery : kinds.has(ValueRows[entityKind]) ? chunkKinds.valueRows : chunkKinds.other;
	chunkKindByConstructor.set(ctor, kind);
	if (kind !== chunkKinds.other) Object.defineProperty(ctor.prototype, chunkKindKey, { value: kind });
	return kind;
}
function chunkKindOf(chunk) {
	if (chunk === null || typeof chunk !== "object") return chunkKinds.other;
	const cached = chunk[chunkKindKey];
	if (cached !== void 0) return cached;
	const ctor = Object.getPrototypeOf(chunk)?.constructor;
	if (typeof ctor !== "function") return chunkKinds.other;
	return chunkKindByConstructor.get(ctor) ?? resolveChunkKind(ctor, entityKindsOf(chunk));
}
function isChunk(_chunk, kind, expected) {
	return kind === expected;
}
/**
* Any DB name (table, column, index etc.)
*/
var Name = class {
	value;
	static [entityKind] = "Name";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	brand;
	constructor(value) {
		this.value = value;
	}
	getSQL() {
		return new SQL([this]);
	}
};
function isDriverValueEncoder(value) {
	return typeof value === "object" && value !== null && "mapToDriverValue" in value && typeof value.mapToDriverValue === "function";
}
const noopDecoder = { mapFromDriverValue: (value) => value };
noopDecoder.mapFromDriverValue.isNoop = true;
const noopEncoder = { mapToDriverValue: (value) => value };
noopEncoder.mapToDriverValue.isNoop = true;
({
	...noopDecoder,
	...noopEncoder
});
/** Parameter value that is optionally bound to an encoder (for example, a column). */
var Param = class {
	value;
	encoder;
	codec;
	static [entityKind] = "Param";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	brand;
	/**
	* @param value - Parameter value
	* @param encoder - Encoder to convert the value to a driver parameter
	*/
	constructor(value, encoder = noopEncoder, codec) {
		this.value = value;
		this.encoder = encoder;
		this.codec = codec;
	}
	getSQL() {
		return new SQL([this]);
	}
};
var ValueRows = class {
	cells;
	encoders;
	static [entityKind] = "ValueRows";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(cells, encoders) {
		this.cells = cells;
		this.encoders = encoders;
	}
	getSQL() {
		const { cells, encoders } = this;
		const width = encoders.length;
		const chunks = [];
		for (let i = 0; i < cells.length; ++i) {
			const column = i % width;
			chunks.push(column === 0 ? i === 0 ? commonStringChunks["("] : commonStringChunks["), ("] : commonStringChunks[", "]);
			const cell = cells[i];
			const kind = chunkKindOf(cell);
			chunks.push(kind === chunkKinds.sql || kind === chunkKinds.string ? cell : new Param(cell, encoders[column]));
		}
		chunks.push(commonStringChunks[")"]);
		return new SQL(chunks);
	}
	shouldOmitSQLParens() {
		return true;
	}
};
function sql(strings, ...params) {
	const queryChunks = [];
	if (strings[0]) queryChunks.push(new StringChunk(strings[0]));
	for (let paramIdx = 0; paramIdx < params.length; ++paramIdx) {
		const param = params[paramIdx];
		if (param !== void 0) queryChunks.push(param);
		const string = strings[paramIdx + 1];
		if (string) queryChunks.push(new StringChunk(string));
	}
	return new SQL(queryChunks);
}
(function(_sql) {
	function empty() {
		return new SQL([]);
	}
	_sql.empty = empty;
	function fromList(list) {
		return new SQL(list);
	}
	_sql.fromList = fromList;
	function raw(str) {
		return new SQL([new StringChunk(str)]);
	}
	_sql.raw = raw;
	function join(chunks, separator) {
		const { length } = chunks;
		if (separator === void 0 || length === 0) return new SQL(chunks.slice());
		const result = new Array(length * 2 - 1);
		for (let i = 0, writeIdx = 0; i < length; ++i) {
			result[writeIdx++] = chunks[i];
			if (i < length - 1) result[writeIdx++] = separator;
		}
		return new SQL(result);
	}
	_sql.join = join;
	function identifier(value) {
		return new Name(value);
	}
	_sql.identifier = identifier;
	function placeholder(name) {
		return new Placeholder(name);
	}
	_sql.placeholder = placeholder;
	function param(value, encoder) {
		return new Param(value, encoder);
	}
	_sql.param = param;
	function comment(input) {
		const encoded = sqlCommenter(input);
		if (!encoded.length) return void 0;
		return sql.raw(encoded);
	}
	_sql.comment = comment;
})(sql || (sql = {}));
function sqlCommenter(input) {
	const encoded = sqlCommenter.encodeInput(input);
	if (!encoded.length) return "";
	return `/*${encoded}*/`;
}
(function(_sqlCommenter) {
	function merge(input1, input2) {
		let encoded;
		if (typeof input1 === "object" && typeof input2 === "object") encoded = encodeInput({
			...input1,
			...input2
		});
		else if (input1 && input2) encoded = [encodeInput(input1), encodeInput(input2)].filter((i) => i.length).join(",");
		else if (input2) encoded = encodeInput(input2);
		else if (input1) encoded = encodeInput(input1);
		else return "";
		if (!encoded.length) return "";
		return `/*${encoded}*/`;
	}
	_sqlCommenter.merge = merge;
	function encodeInput(input) {
		if (typeof input === "string") {
			if (!input.length) return input;
			return sanitizeStringInput(input);
		}
		const parts = [];
		for (const [key, value] of Object.entries(input)) {
			if (value === null || value === void 0 || value === "") continue;
			const encodedKey = sanitizeObjectElement(key);
			const encodedValue = sanitizeObjectElement(String(value));
			parts.push(`${encodedKey}='${encodedValue}'`);
		}
		if (!parts.length) return "";
		return parts.sort().join(",");
	}
	_sqlCommenter.encodeInput = encodeInput;
	function sanitizeObjectElement(key) {
		return encodeURIComponent(key).replace(/'/g, `\\'`);
	}
	_sqlCommenter.sanitizeObjectElement = sanitizeObjectElement;
	function sanitizeStringInput(input) {
		return input.replace(/\/\*/g, "/ *").replace(/\*\//g, "* /");
	}
	_sqlCommenter.sanitizeStringInput = sanitizeStringInput;
})(sqlCommenter || (sqlCommenter = {}));
(function(_SQL) {
	class Aliased {
		sql;
		fieldAlias;
		static [entityKind] = "SQL.Aliased";
		static [Symbol.hasInstance](value) {
			return is(value, this);
		}
		/** @internal */
		isSelectionField = false;
		/** @internal */
		origin;
		constructor(sql, fieldAlias) {
			this.sql = sql;
			this.fieldAlias = fieldAlias;
		}
		getSQL() {
			return this.sql;
		}
		/** @internal */
		clone() {
			return new Aliased(this.sql, this.fieldAlias);
		}
	}
	_SQL.Aliased = Aliased;
})(SQL || (SQL = {}));
var Placeholder = class {
	name;
	static [entityKind] = "Placeholder";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(name) {
		this.name = name;
	}
	/**
	* @deprecated Field hidden to prevent bleeding into autocomplete
	*/
	getSQL() {
		return new SQL([this]);
	}
};
/**
* @internal
* Replaces top-level columns of `query` with their unqualified names (e.g. for `order by` of set operations) -
* returns a copy if any are present, never modifying `query` itself
*/
function unqualifyColumns(query) {
	const source = query.queryChunks;
	let chunks;
	for (let i = 0; i < source.length; ++i) {
		const chunk = source[i];
		if (is(chunk, Column)) (chunks ??= [...source])[i] = sql.identifier(chunk.name);
	}
	if (!chunks) return query;
	const copy = new SQL(chunks);
	copy.decoder = query.decoder;
	copy.shouldInlineParams = query.shouldInlineParams;
	return copy;
}
function fillPlaceholders(params, values) {
	const filled = new Array(params.length);
	for (let i = 0; i < params.length; ++i) {
		const p = params[i];
		if (is(p, Placeholder)) {
			const { name } = p;
			if (!(name in values)) throw new Error(`No value for placeholder "${name}" was provided`);
			filled[i] = values[name];
			continue;
		}
		if (is(p, Param) && is(p.value, Placeholder)) {
			const { name } = p.value;
			if (!(name in values)) throw new Error(`No value for placeholder "${name}" was provided`);
			const value = values[name];
			if (value === null) {
				filled[i] = value;
				continue;
			}
			const mapped = p.encoder.mapToDriverValue.isNoop ? value : p.encoder.mapToDriverValue(value);
			filled[i] = p.codec ? p.codec(mapped) : mapped;
			continue;
		}
		filled[i] = p;
	}
	return filled;
}
Column.prototype.getSQL = function() {
	return new SQL([this]);
};
StringChunk.prototype.getSQL = function() {
	return new SQL([this]);
};
Subquery.prototype.getSQL = function() {
	return new SQL([this]);
};
function defineQualifier(prototype, build) {
	Object.defineProperty(prototype, Qualifier, {
		get() {
			const value = build(this);
			Object.defineProperty(this, Qualifier, {
				value,
				enumerable: false,
				configurable: true,
				writable: true
			});
			return value;
		},
		configurable: true
	});
}
function qualifiedName(schema, name) {
	return new SQL(schema === void 0 ? [new Name(name)] : [
		new Name(schema),
		commonStringChunks["."],
		new Name(name)
	]);
}
defineQualifier(Table.prototype, (table) => qualifiedName(table[TableSchema], table[TableName]));
defineQualifier(View.prototype, (view) => qualifiedName(view[ViewBaseConfig].schema, view[ViewBaseConfig].name));
defineQualifier(Subquery.prototype, (subquery) => new Name(subquery._.alias));
function bindIfParam(value, column) {
	if (isDriverValueEncoder(column) && !isSQLWrapper(value)) {
		const kind = chunkKindOf(value);
		if (kind !== chunkKinds.param && kind !== chunkKinds.placeholder && kind !== chunkKinds.column && kind !== chunkKinds.table && kind !== chunkKinds.view) return new Param(value, column);
	}
	return value;
}
const checkColumnWithValue = (column, op, value) => new SQL([
	column,
	op,
	bindIfParam(value, column)
]);
/**
* Test that two values are equal.
*
* Remember that the SQL standard dictates that
* two NULL values are not equal, so if you want to test
* whether a value is null, you may want to use
* `isNull` instead.
*
* ## Examples
*
* ```ts
* // Select cars made by Ford
* db.select().from(cars)
*   .where(eq(cars.make, 'Ford'))
* ```
*
* @see isNull for a way to test equality to NULL.
*/
const eq = (left, right) => checkColumnWithValue(left, commonStringChunks[" = "], right);
/**
* Test that two values are not equal.
*
* Remember that the SQL standard dictates that
* two NULL values are not equal, so if you want to test
* whether a value is not null, you may want to use
* `isNotNull` instead.
*
* ## Examples
*
* ```ts
* // Select cars not made by Ford
* db.select().from(cars)
*   .where(ne(cars.make, 'Ford'))
* ```
*
* @see isNotNull for a way to test whether a value is not null.
*/
const ne = (left, right) => checkColumnWithValue(left, commonStringChunks[" <> "], right);
const joinConditions = (conditions, separatorWithParenChunk) => {
	const chunks = new Array(conditions.length * 2 + 1), lastIdx = conditions.length - 1;
	chunks[0] = commonStringChunks["(("];
	for (let i = 0; i < lastIdx; i++) {
		chunks[i * 2 + 1] = conditions[i];
		chunks[i * 2 + 2] = separatorWithParenChunk;
	}
	chunks[lastIdx * 2 + 1] = conditions[lastIdx];
	chunks[lastIdx * 2 + 2] = commonStringChunks["))"];
	return new SQL(chunks);
};
function and(...unfilteredConditions) {
	const conditions = unfilteredConditions.filter((c) => c !== void 0);
	if (conditions.length === 0) return;
	if (conditions.length === 1) return new SQL(conditions);
	return joinConditions(conditions, commonStringChunks[") and ("]);
}
function or(...unfilteredConditions) {
	const conditions = unfilteredConditions.filter((c) => c !== void 0);
	if (conditions.length === 0) return;
	if (conditions.length === 1) return new SQL(conditions);
	return joinConditions(conditions, commonStringChunks[") or ("]);
}
function not(condition) {
	if (!condition) return void 0;
	return is(condition, SQL) ? sql`not (${condition})` : sql`not ${condition}`;
}
/**
* Test that the first expression passed is greater than
* the second expression.
*
* ## Examples
*
* ```ts
* // Select cars made after 2000.
* db.select().from(cars)
*   .where(gt(cars.year, 2000))
* ```
*
* @see gte for greater-than-or-equal
*/
const gt = (left, right) => checkColumnWithValue(left, commonStringChunks[" > "], right);
/**
* Test that the first expression passed is greater than
* or equal to the second expression. Use `gt` to
* test whether an expression is strictly greater
* than another.
*
* ## Examples
*
* ```ts
* // Select cars made on or after 2000.
* db.select().from(cars)
*   .where(gte(cars.year, 2000))
* ```
*
* @see gt for a strictly greater-than condition
*/
const gte = (left, right) => checkColumnWithValue(left, commonStringChunks[" >= "], right);
/**
* Test that the first expression passed is less than
* the second expression.
*
* ## Examples
*
* ```ts
* // Select cars made before 2000.
* db.select().from(cars)
*   .where(lt(cars.year, 2000))
* ```
*
* @see lte for less-than-or-equal
*/
const lt = (left, right) => checkColumnWithValue(left, commonStringChunks[" < "], right);
/**
* Test that the first expression passed is less than
* or equal to the second expression.
*
* ## Examples
*
* ```ts
* // Select cars made before 2000.
* db.select().from(cars)
*   .where(lte(cars.year, 2000))
* ```
*
* @see lt for a strictly less-than condition
*/
const lte = (left, right) => checkColumnWithValue(left, commonStringChunks[" <= "], right);
function inArray(column, values) {
	if (Array.isArray(values)) {
		if (values.length === 0) return new SQL([commonStringChunks["1 = 0"]]);
		return new SQL([
			column,
			commonStringChunks[" in "],
			values.map((v) => bindIfParam(v, column))
		]);
	}
	return checkColumnWithValue(column, commonStringChunks[" in "], values);
}
function notInArray(column, values) {
	if (Array.isArray(values)) {
		if (values.length === 0) return new SQL([commonStringChunks["1 = 1"]]);
		return new SQL([
			column,
			commonStringChunks[" not in "],
			values.map((v) => bindIfParam(v, column))
		]);
	}
	return checkColumnWithValue(column, commonStringChunks[" not in "], values);
}
/**
* Test whether an expression is NULL. By the SQL standard,
* NULL is neither equal nor not equal to itself, so
* it's recommended to use `isNull` and `notIsNull` for
* comparisons to NULL.
*
* ## Examples
*
* ```ts
* // Select cars that have no discontinuedAt date.
* db.select().from(cars)
*   .where(isNull(cars.discontinuedAt))
* ```
*
* @see isNotNull for the inverse of this test
*/
function isNull(value) {
	return sql`(${value} is null)`;
}
/**
* Test whether an expression is not NULL. By the SQL standard,
* NULL is neither equal nor not equal to itself, so
* it's recommended to use `isNull` and `notIsNull` for
* comparisons to NULL.
*
* ## Examples
*
* ```ts
* // Select cars that have been discontinued.
* db.select().from(cars)
*   .where(isNotNull(cars.discontinuedAt))
* ```
*
* @see isNull for the inverse of this test
*/
function isNotNull(value) {
	return sql`(${value} is not null)`;
}
/**
* Test whether a subquery evaluates to have any rows.
*
* ## Examples
*
* ```ts
* // Users whose `homeCity` column has a match in a cities
* // table.
* db
*   .select()
*   .from(users)
*   .where(
*     exists(db.select()
*       .from(cities)
*       .where(eq(users.homeCity, cities.id))),
*   );
* ```
*
* @see notExists for the inverse of this test
*/
function exists(subquery) {
	return sql`exists ${subquery}`;
}
/**
* Test whether a subquery doesn't include any result
* rows.
*
* ## Examples
*
* ```ts
* // Users whose `homeCity` column doesn't match
* // a row in the cities table.
* db
*   .select()
*   .from(users)
*   .where(
*     notExists(db.select()
*       .from(cities)
*       .where(eq(users.homeCity, cities.id))),
*   );
* ```
*
* @see exists for the inverse of this test
*/
function notExists(subquery) {
	return sql`not exists ${subquery}`;
}
function between(column, min, max) {
	return sql`${column} between ${bindIfParam(min, column)} and ${bindIfParam(max, column)}`;
}
function notBetween(column, min, max) {
	return sql`${column} not between ${bindIfParam(min, column)} and ${bindIfParam(max, column)}`;
}
/**
* Compare a column to a pattern, which can include `%` and `_`
* characters to match multiple variations. Including `%`
* in the pattern matches zero or more characters, and including
* `_` will match a single character.
*
* ## Examples
*
* ```ts
* // Select all cars with 'Turbo' in their names.
* db.select().from(cars)
*   .where(like(cars.name, '%Turbo%'))
* ```
*
* @see ilike for a case-insensitive version of this condition
*/
function like(column, value) {
	return sql`${column} like ${value}`;
}
/**
* The inverse of like - this tests that a given column
* does not match a pattern, which can include `%` and `_`
* characters to match multiple variations. Including `%`
* in the pattern matches zero or more characters, and including
* `_` will match a single character.
*
* ## Examples
*
* ```ts
* // Select all cars that don't have "ROver" in their name.
* db.select().from(cars)
*   .where(notLike(cars.name, '%Rover%'))
* ```
*
* @see like for the inverse condition
* @see notIlike for a case-insensitive version of this condition
*/
function notLike(column, value) {
	return sql`${column} not like ${value}`;
}
/**
* Case-insensitively compare a column to a pattern,
* which can include `%` and `_`
* characters to match multiple variations. Including `%`
* in the pattern matches zero or more characters, and including
* `_` will match a single character.
*
* Unlike like, this performs a case-insensitive comparison.
*
* ## Examples
*
* ```ts
* // Select all cars with 'Turbo' in their names.
* db.select().from(cars)
*   .where(ilike(cars.name, '%Turbo%'))
* ```
*
* @see like for a case-sensitive version of this condition
*/
function ilike(column, value) {
	return sql`${column} ilike ${value}`;
}
/**
* The inverse of ilike - this case-insensitively tests that a given column
* does not match a pattern, which can include `%` and `_`
* characters to match multiple variations. Including `%`
* in the pattern matches zero or more characters, and including
* `_` will match a single character.
*
* ## Examples
*
* ```ts
* // Select all cars that don't have "Rover" in their name.
* db.select().from(cars)
*   .where(notLike(cars.name, '%Rover%'))
* ```
*
* @see ilike for the inverse condition
* @see notLike for a case-sensitive version of this condition
*/
function notIlike(column, value) {
	return sql`${column} not ilike ${value}`;
}
function arrayContains(column, values) {
	if (Array.isArray(values)) {
		if (values.length === 0) throw new Error("arrayContains requires at least one value");
		const par = bindIfParam(values, column);
		const array = sql`${Array.isArray(par) ? new Param(par) : par}`;
		return sql`${column} @> ${array}`;
	}
	return sql`${column} @> ${bindIfParam(values, column)}`;
}
function arrayContained(column, values) {
	if (Array.isArray(values)) {
		if (values.length === 0) throw new Error("arrayContained requires at least one value");
		const par = bindIfParam(values, column);
		const array = sql`${Array.isArray(par) ? new Param(par) : par}`;
		return sql`${column} <@ ${array}`;
	}
	return sql`${column} <@ ${bindIfParam(values, column)}`;
}
function arrayOverlaps(column, values) {
	if (Array.isArray(values)) {
		if (values.length === 0) throw new Error("arrayOverlaps requires at least one value");
		const par = bindIfParam(values, column);
		const array = sql`${Array.isArray(par) ? new Param(par) : par}`;
		return sql`${column} && ${array}`;
	}
	return sql`${column} && ${bindIfParam(values, column)}`;
}
/**
* Used in sorting, this specifies that the given
* column or expression should be sorted in ascending
* order. By the SQL standard, ascending order is the
* default, so it is not usually necessary to specify
* ascending sort order.
*
* ## Examples
*
* ```ts
* // Return cars, starting with the oldest models
* // and going in ascending order to the newest.
* db.select().from(cars)
*   .orderBy(asc(cars.year));
* ```
*
* @see desc to sort in descending order
*/
function asc(column) {
	return sql`${column} asc`;
}
/**
* Used in sorting, this specifies that the given
* column or expression should be sorted in descending
* order.
*
* ## Examples
*
* ```ts
* // Select users, with the most recently created
* // records coming first.
* db.select().from(users)
*   .orderBy(desc(users.createdAt));
* ```
*
* @see asc to sort in ascending order
*/
function desc(column) {
	return sql`${column} desc`;
}
var ConsoleLogWriter = class {
	static [entityKind] = "ConsoleLogWriter";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	write(message) {
		console.log(message);
	}
};
var DefaultLogger = class {
	static [entityKind] = "DefaultLogger";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	writer;
	constructor(config) {
		this.writer = config?.writer ?? new ConsoleLogWriter();
	}
	logQuery(query, params) {
		const stringifiedParams = params.map((p) => {
			try {
				return JSON.stringify(p);
			} catch {
				return String(p);
			}
		});
		const paramsStr = stringifiedParams.length ? ` -- params: [${stringifiedParams.join(", ")}]` : "";
		this.writer.write(`Query: ${query}${paramsStr}`);
	}
};
var NoopLogger = class {
	static [entityKind] = "NoopLogger";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	logQuery() {}
};
var ColumnTableAliasProxyHandler = class {
	table;
	ignoreColumnAlias;
	static [entityKind] = "ColumnTableAliasProxyHandler";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(table, ignoreColumnAlias) {
		this.table = table;
		this.ignoreColumnAlias = ignoreColumnAlias;
	}
	get(columnObj, prop) {
		if (prop === "table") return this.table;
		if (prop === "isAlias" && this.ignoreColumnAlias) return false;
		if (prop === OriginalColumn && !this.ignoreColumnAlias) return () => columnObj;
		return columnObj[prop];
	}
};
var ViewSelectionAliasProxyHandler = class {
	view;
	selection;
	ignoreColumnAlias;
	static [entityKind] = "ViewSelectionAliasProxyHandler";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(view, selection, ignoreColumnAlias) {
		this.view = view;
		this.selection = selection;
		this.ignoreColumnAlias = ignoreColumnAlias;
	}
	memo;
	columnHandler;
	get(selection, prop) {
		const value = selection[prop];
		if (typeof value !== "object" || value === null) return value;
		const memo = this.memo ??= /* @__PURE__ */ new WeakMap();
		let result = memo.get(value);
		if (result !== void 0) return result;
		if (isChunk(value, chunkKindOf(value), chunkKinds.column)) result = new Proxy(value, this.columnHandler ??= new ColumnTableAliasProxyHandler(this.view, this.ignoreColumnAlias));
		else if (isSQLWrapper(value)) result = value;
		else result = new Proxy(value, this);
		memo.set(value, result);
		return result;
	}
};
var TableAliasProxyHandler = class {
	alias;
	replaceOriginalName;
	ignoreColumnAlias;
	static [entityKind] = "TableAliasProxyHandler";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(alias, replaceOriginalName, ignoreColumnAlias) {
		this.alias = alias;
		this.replaceOriginalName = replaceOriginalName;
		this.ignoreColumnAlias = ignoreColumnAlias;
	}
	/** Alias as identifier, replaces `[Qualifier]` of tables */
	qualifier;
	/** Aliased columns by name, fast path for table columns */
	proxiedColumns;
	/** For other props, columns & qualifier are hot paths and defined in their own variables due to performance benefits */
	memo;
	columnHandler;
	get(target, prop, receiver) {
		if (prop === Qualifier) return this.qualifier ??= sql.identifier(this.alias);
		if (prop === Table.Symbol.IsAlias) return true;
		if (prop === Table.Symbol.Name) return this.alias;
		if (this.replaceOriginalName && prop === Table.Symbol.OriginalName) return this.alias;
		if (prop === Table.Symbol.Columns) {
			const columns = target[Table.Symbol.Columns];
			if (!columns) return columns;
			return isChunk(target, chunkKindOf(target), chunkKinds.view) ? this.aliasSelection(columns, receiver) : this.getProxiedColumns(columns, receiver);
		}
		if (prop === ViewBaseConfig) {
			const config = target[ViewBaseConfig];
			const memo = this.memo ??= /* @__PURE__ */ new WeakMap();
			let result = memo.get(config);
			if (result === void 0) memo.set(config, result = {
				...config,
				name: this.alias,
				isAlias: true,
				selectedFields: this.aliasSelection(config.selectedFields, receiver)
			});
			return result;
		}
		const value = target[prop];
		if (isChunk(value, chunkKindOf(value), chunkKinds.column)) {
			const columns = target[Table.Symbol.Columns];
			if (typeof prop === "string" && columns?.[prop] === value) return this.getProxiedColumns(columns, receiver)[prop];
			const memo = this.memo ??= /* @__PURE__ */ new WeakMap();
			let result = memo.get(value);
			if (result === void 0) memo.set(value, result = this.aliasColumn(value, receiver));
			return result;
		}
		return value;
	}
	aliasColumn(column, receiver) {
		return new Proxy(column, this.columnHandler ??= new ColumnTableAliasProxyHandler(receiver, this.ignoreColumnAlias));
	}
	aliasSelection(selection, receiver) {
		const memo = this.memo ??= /* @__PURE__ */ new WeakMap();
		let result = memo.get(selection);
		if (result === void 0) memo.set(selection, result = new Proxy(selection, new ViewSelectionAliasProxyHandler(receiver, selection, this.ignoreColumnAlias)));
		return result;
	}
	getProxiedColumns(columns, receiver) {
		if (this.proxiedColumns) return this.proxiedColumns;
		const proxiedColumns = {};
		for (const key of Object.keys(columns)) proxiedColumns[key] = this.aliasColumn(columns[key], receiver);
		return this.proxiedColumns = proxiedColumns;
	}
};
var SubquerySelectionAliasProxyHandler = class {
	subquery;
	alias;
	static [entityKind] = "SubquerySelectionAliasProxyHandler";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(subquery, alias) {
		this.subquery = subquery;
		this.alias = alias;
	}
	memo;
	columnHandler;
	get(selection, prop) {
		const value = selection[prop];
		if (typeof value !== "object" || value === null) return value;
		const memo = this.memo ??= /* @__PURE__ */ new WeakMap();
		let result = memo.get(value);
		if (result !== void 0) return result;
		const kind = chunkKindOf(value);
		if (isChunk(value, kind, chunkKinds.column)) result = new Proxy(value, this.columnHandler ??= new ColumnTableAliasProxyHandler(this.subquery, true));
		else if (isChunk(value, kind, chunkKinds.aliased)) {
			result = value.clone();
			result.isSelectionField = true;
			result.origin = this.alias;
		} else result = value;
		memo.set(value, result);
		return result;
	}
};
var SubqueryAliasProxyHandler = class {
	alias;
	static [entityKind] = "SubqueryAliasProxyHandler";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(alias) {
		this.alias = alias;
	}
	/** Alias as identifier, replaces `[Qualifier]` of subqueries */
	qualifier;
	config;
	selection;
	get(target, prop, receiver) {
		if (prop === Qualifier) return this.qualifier ??= sql.identifier(this.alias);
		if (prop === Table.Symbol.IsAlias) return true;
		if (prop === Table.Symbol.Name) return this.alias;
		if (prop === Table.Symbol.OriginalName) return target._.alias;
		if (prop === Table.Symbol.Schema) return;
		if (prop === "_") return this.config ??= {
			...target._,
			alias: this.alias,
			isWith: true,
			selectedFields: this.aliasSelection(target, receiver)
		};
		if (prop === Table.Symbol.Columns) return this.aliasSelection(target, receiver);
		return target[prop];
	}
	aliasSelection(target, receiver) {
		return this.selection ??= new Proxy(target._.selectedFields, new SubquerySelectionAliasProxyHandler(receiver, this.alias));
	}
};
var ColumnAliasProxyHandler = class {
	alias;
	static [entityKind] = "ColumnAliasProxyHandler";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(alias) {
		this.alias = alias;
	}
	get(target, prop) {
		if (prop === "isAlias") return true;
		if (prop === "name") return this.alias;
		if (prop === "keyAsName") return false;
		if (prop === OriginalColumn) return () => target;
		return target[prop];
	}
};
/**
* Does not apply type-level transformation
*
* For typed alias, use `import { alias } from 'drizzle-orm/dialect-core/alias'`
*/
function aliasedTable(table, tableAlias) {
	return isChunk(table, chunkKindOf(table), chunkKinds.subquery) ? new Proxy(table, new SubqueryAliasProxyHandler(tableAlias)) : new Proxy(table, new TableAliasProxyHandler(tableAlias, false, false));
}
function aliasedTableSQL(table) {
	const schema = table[Table.Symbol.Schema];
	const name = sql.identifier(table[Table.Symbol.OriginalName]);
	return schema ? sql`${sql.identifier(schema)}.${name} ${table}` : sql`${name} ${table}`;
}
function aliasedColumn(column, alias) {
	return new Proxy(column, new ColumnAliasProxyHandler(alias));
}
Column.prototype.as = function(alias) {
	return aliasedColumn(this, alias);
};
function getOriginalColumnFromAlias(column) {
	return column[OriginalColumn]();
}
/** @internal */
function resolveNullableObjectPaths(columns, joinsNotNullableMap) {
	if (!joinsNotNullableMap) return void 0;
	const tableOf = /* @__PURE__ */ new Map();
	const order = [];
	const seen = /* @__PURE__ */ new Set();
	for (const { path, field, fieldType } of columns) {
		if (path.length < 2) continue;
		const key = path[0];
		if (!seen.has(key)) {
			seen.add(key);
			order.push(key);
		}
		if (fieldType !== "Column") continue;
		const tableName = getTableName(field.table);
		const current = tableOf.get(key);
		if (current === void 0) tableOf.set(key, tableName);
		else if (current !== false && current !== tableName) tableOf.set(key, false);
	}
	const result = [];
	for (const key of order) {
		const table = tableOf.get(key);
		if (typeof table === "string" && !joinsNotNullableMap[table]) result.push(key);
	}
	return result;
}
function nullablePathTargets(columns, nullableObjectPaths) {
	const targets = new Array(nullableObjectPaths.length);
	for (let i = 0; i < nullableObjectPaths.length; ++i) {
		const key = nullableObjectPaths[i];
		const leaves = [];
		for (let j = 0; j < columns.length; ++j) {
			const cp = columns[j].path;
			if (cp.length > 1 && cp[0] === key) leaves.push(j);
		}
		targets[i] = {
			key,
			leaves
		};
	}
	return targets;
}
/** @internal bypass bundle-time filtering */
const FnConstructor = Object.getPrototypeOf(() => null).constructor;
/** @internal */
function makeJitQueryMapperInner(columns, nullableObjectPaths) {
	const preFn = [];
	const fn = [];
	fn.push(`const [ ${columns.map((_, i) => `c${i}`).join(", ")} ] = rows[i];`);
	const descendantIds = {};
	const nullableKeys = new Set(nullableObjectPaths ?? []);
	const decodes = new Array(columns.length);
	for (let idx = 0; idx < columns.length; ++idx) {
		const { field, fieldType, path, codec, arrayDimensions } = columns[idx];
		let decoder;
		let decoderStr;
		let decoderFieldDestructure;
		switch (fieldType) {
			case "Column":
				decoder = field;
				decoderFieldDestructure = `field: decoder${idx}`;
				break;
			case "SQL":
				decoder = field.decoder;
				decoderFieldDestructure = `field: { decoder: decoder${idx} }`;
				break;
			case "Subquery":
				decoder = field._.sql.decoder;
				decoderFieldDestructure = `field: { _: { sql: { decoder: decoder${idx} } } }`;
				break;
			default:
				decoder = field.sql.decoder;
				decoderFieldDestructure = `field: { sql: { decoder: decoder${idx} } }`;
		}
		decoderStr = `decoder${idx}.mapFromDriverValue`;
		if (decoder.mapFromDriverValue.isNoop) decoderStr = "";
		if (decoderStr) preFn.push(`const { ${decoderFieldDestructure}${codec ? `, codec: codec${idx}` : ""} } = columns[${idx}];`);
		else if (codec) preFn.push(`const { codec: codec${idx} } = columns[${idx}];`);
		const colStr = `c${idx}`;
		let decodedValue = colStr;
		if (codec) decodedValue = `codec${idx}(${decodedValue}, ${arrayDimensions})`;
		if (decoderStr) decodedValue = `${decoderStr}(${decodedValue})`;
		decodes[idx] = colStr === decodedValue ? `${colStr}` : `${colStr} === null ? ${colStr} : ${decodedValue}`;
		if (path.length > 1) (descendantIds[path[0]] ??= []).push(colStr);
	}
	fn.push(`mapped[i] = {`);
	let currentObjectPath = [];
	for (let idx = 0; idx < columns.length; ++idx) {
		const { path } = columns[idx];
		const jsonPath = path.map((e) => JSON.stringify(e));
		const decodedValue = decodes[idx];
		const objectPath = path.slice(0, -1);
		let commonLen = 0;
		while (commonLen < currentObjectPath.length && commonLen < objectPath.length && currentObjectPath[commonLen] === objectPath[commonLen]) commonLen++;
		for (let d = currentObjectPath.length - 1; d >= commonLen; --d) fn.push(`${"	".repeat(d + 1)}},`);
		for (let d = commonLen; d < objectPath.length; ++d) {
			const nullable = d === 0 && nullableKeys.has(path[0]);
			fn.push(`${"	".repeat(d + 1)}${jsonPath[d]}: ${nullable ? `${descendantIds[path[0]].map((c) => `${c} === null`).join(" && ")} ? null : {` : "{"}`);
		}
		currentObjectPath = objectPath;
		fn.push(`${"	".repeat(path.length)}${jsonPath[path.length - 1]}: ${decodedValue},`);
	}
	for (let d = currentObjectPath.length - 1; d >= 0; --d) fn.push(`${"	".repeat(d + 1)}},`);
	fn.push(`};`);
	return `${preFn.length ? `${preFn.join("\n	")}\n\t` : ""}for (let i = 0; i < length; ++i) {
		${fn.join("\n		")}
	}`;
}
function makeJitQueryMapper(columns, nullableObjectPaths) {
	const internals = `\t"use strict";
	const { columns } = this;
	const { length } = rows;
	const mapped = new Array(length);
	${makeJitQueryMapperInner(columns, nullableObjectPaths)}
	return mapped;
	//# sourceURL=drizzle:jit-query-mapper`;
	return Object.assign(new FnConstructor("rows", internals).bind({ columns }), { body: `function jitQueryMapper (rows) {\n${internals}\n}` });
}
/** @internal */
function jitCompatCheck(isEnabled) {
	if (!isEnabled) return false;
	try {
		const res = new FnConstructor("input", "\"use strict\"; return input;")(true);
		if (res !== true) {
			console.warn("Unable to use jit mappers due to incompatibility: corrupted jit function output.\nFalling back to premade mappers.\nError details:");
			console.error(`Expected to receive \`true\`, got: ${res}`);
		}
		return true;
	} catch (e) {
		console.warn("Unable to use jit mappers due to incompatibility.\nFalling back to premade mappers.\nError details:");
		console.error(e);
		return false;
	}
}
function makeDefaultQueryMapper(columns, nullableObjectPaths) {
	const interpretedData = new Array(columns.length);
	for (let i = 0; i < columns.length; ++i) {
		const { field, fieldType, codec, arrayDimensions } = columns[i];
		let decoderSrc;
		switch (fieldType) {
			case "Column":
				decoderSrc = field;
				break;
			case "SQL":
				decoderSrc = field.decoder;
				break;
			case "Subquery":
				decoderSrc = field._.sql.decoder;
				break;
			default: decoderSrc = field.sql.decoder;
		}
		let decoder;
		if (decoderSrc.mapFromDriverValue.isNoop) decoder = codec ? (v) => codec(v, arrayDimensions) : void 0;
		else decoder = codec ? (v) => decoderSrc.mapFromDriverValue(codec(v, arrayDimensions)) : (v) => decoderSrc.mapFromDriverValue(v);
		interpretedData[i] = decoder;
	}
	const targets = nullableObjectPaths?.length ? nullablePathTargets(columns, nullableObjectPaths) : void 0;
	return ((rows) => {
		const { length: rowLength } = rows;
		const output = new Array(rowLength);
		for (let j = 0; j < rowLength; ++j) {
			const row = rows[j];
			const result = {};
			for (let i = 0; i < columns.length; ++i) {
				const { path } = columns[i];
				let node = result;
				for (let p = 0; p < path.length; ++p) {
					const pathChunk = path[p];
					if (p < path.length - 1) {
						if (!(pathChunk in node)) node[pathChunk] = {};
						node = node[pathChunk];
					} else {
						const decoder = interpretedData[i];
						const rawValue = row[i];
						node[pathChunk] = rawValue === null ? null : decoder ? decoder(rawValue) : rawValue;
					}
				}
			}
			if (targets) for (let i = 0; i < targets.length; ++i) {
				const { key, leaves } = targets[i];
				let allNull = true;
				for (let j = 0; j < leaves.length; ++j) if (row[leaves[j]] !== null) {
					allNull = false;
					break;
				}
				if (allNull) result[key] = null;
			}
			output[j] = result;
		}
		return output;
	});
}
/** @internal */
function orderSelectedFields(fields, pathPrefix, codecs, result = []) {
	const entries = Object.entries(fields);
	for (let i = 0; i < entries.length; ++i) {
		const [name, field] = entries[i];
		if (typeof name !== "string") return result;
		const newPath = pathPrefix ? [...pathPrefix, name] : [name];
		if (is(field, Column)) result.push({
			path: newPath,
			field,
			fieldType: "Column",
			codec: codecs?.get(field, "normalize"),
			arrayDimensions: field.dimensions,
			column: field
		});
		else if (is(field, SQL)) {
			const col = getColumnFromDecoder(field);
			result.push(col ? {
				path: newPath,
				field,
				fieldType: "SQL",
				codec: codecs?.get(col, "normalize"),
				arrayDimensions: col.dimensions,
				column: col
			} : {
				path: newPath,
				field,
				fieldType: "SQL"
			});
		} else if (is(field, SQL.Aliased)) {
			const col = getColumnFromDecoder(field);
			result.push(col ? {
				path: newPath,
				field,
				fieldType: "SQL.Aliased",
				codec: codecs?.get(col, "normalize"),
				arrayDimensions: col.dimensions,
				column: col
			} : {
				path: newPath,
				field,
				fieldType: "SQL.Aliased"
			});
		} else if (is(field, Subquery)) {
			let column;
			const entry = Object.values(field._.selectedFields)[0];
			let fieldDecoder;
			if (is(entry, Column)) {
				column = entry;
				fieldDecoder = entry;
			} else if (is(entry, SQL)) {
				column = getColumnFromDecoder(entry);
				fieldDecoder = entry.decoder;
			} else {
				column = getColumnFromDecoder(entry);
				fieldDecoder = entry.sql.decoder;
			}
			if (fieldDecoder) field._.sql.decoder = fieldDecoder;
			result.push(column ? {
				path: newPath,
				field,
				fieldType: "Subquery",
				codec: codecs?.get(column, "normalize"),
				arrayDimensions: column.dimensions,
				column
			} : {
				path: newPath,
				field,
				fieldType: "Subquery"
			});
		} else if (is(field, Table)) orderSelectedFields(field[Table.Symbol.Columns], newPath, codecs, result);
		else orderSelectedFields(field, newPath, codecs, result);
	}
	return result;
}
function getColumnFromDecoder(source) {
	const { decoder } = source.getSQL();
	return isChunk(decoder, chunkKindOf(decoder), chunkKinds.column) ? decoder : void 0;
}
function haveSameKeys(left, right) {
	const leftKeys = Object.keys(left);
	const rightKeys = Object.keys(right);
	if (leftKeys.length !== rightKeys.length) return false;
	for (const [index, key] of leftKeys.entries()) if (key !== rightKeys[index]) return false;
	return true;
}
/** @internal */
function mapUpdateSet(table, values) {
	const entries = Object.entries(values).filter(([, value]) => value !== void 0);
	if (entries.length === 0) throw new Error("No values to set");
	const mapped = new Array(entries.length);
	for (let i = 0; i < entries.length; ++i) {
		const [key, value] = entries[i];
		const kind = chunkKindOf(value);
		if (isChunk(value, kind, chunkKinds.sql) || isChunk(value, kind, chunkKinds.column)) mapped[i] = [key, value];
		else mapped[i] = [key, new Param(value, table[Table.Symbol.Columns][key])];
	}
	return Object.fromEntries(mapped);
}
/** @internal */
function applyMixins(baseClass, extendedClasses) {
	for (const extendedClass of extendedClasses) for (const name of Object.getOwnPropertyNames(extendedClass.prototype)) {
		if (name === "constructor") continue;
		Object.defineProperty(baseClass.prototype, name, Object.getOwnPropertyDescriptor(extendedClass.prototype, name) || Object.create(null));
	}
}
function getTableColumns(table) {
	return table[Table.Symbol.Columns];
}
function getColumns(table) {
	return is(table, Table) ? table[Table.Symbol.Columns] : is(table, View) ? table[ViewBaseConfig].selectedFields : table._.selectedFields;
}
/** @internal */
function getTableLikeName(table) {
	const kind = chunkKindOf(table);
	return isChunk(table, kind, chunkKinds.subquery) ? table._.alias : isChunk(table, kind, chunkKinds.view) ? table[ViewBaseConfig].name : isChunk(table, kind, chunkKinds.sql) ? void 0 : table[Table.Symbol.IsAlias] ? table[Table.Symbol.Name] : table[Table.Symbol.BaseName];
}
/** @internal */
function getColumnNameAndConfig(a, b) {
	return {
		name: typeof a === "string" && a.length > 0 ? a : "",
		config: typeof a === "object" ? a : b
	};
}
const textDecoder = typeof TextDecoder === "function" ? new TextDecoder() : null;
/**
* Decodes UTF-8, replacing malformed sequences with U+FFFD.
*
* Fallback follows the WHATWG UTF-8 decoder algorithm, so output is identical to `TextDecoder`'s
*/
function decodeUtf8(bytes) {
	if (textDecoder) return textDecoder.decode(bytes);
	let out = "";
	let units = [];
	const emit = (code) => {
		if (code > 65535) {
			code -= 65536;
			units.push(55296 + (code >> 10), 56320 + (code & 1023));
		} else units.push(code);
		if (units.length >= 8192) {
			out += String.fromCharCode.apply(null, units);
			units = [];
		}
	};
	let codePoint = 0;
	let needed = 0;
	let seen = 0;
	let lower = 128;
	let upper = 191;
	for (let i = 0; i < bytes.length; ++i) {
		const byte = bytes[i];
		if (needed === 0) {
			if (byte <= 127) emit(byte);
			else if (byte >= 194 && byte <= 223) {
				needed = 1;
				codePoint = byte & 31;
			} else if (byte >= 224 && byte <= 239) {
				if (byte === 224) lower = 160;
				if (byte === 237) upper = 159;
				needed = 2;
				codePoint = byte & 15;
			} else if (byte >= 240 && byte <= 244) {
				if (byte === 240) lower = 144;
				if (byte === 244) upper = 143;
				needed = 3;
				codePoint = byte & 7;
			} else emit(65533);
			continue;
		}
		if (byte < lower || byte > upper) {
			codePoint = needed = seen = 0;
			lower = 128;
			upper = 191;
			emit(65533);
			--i;
			continue;
		}
		lower = 128;
		upper = 191;
		codePoint = codePoint << 6 | byte & 63;
		if (++seen === needed) {
			emit(codePoint);
			codePoint = needed = seen = 0;
		}
	}
	if (needed !== 0) emit(65533);
	return out + String.fromCharCode.apply(null, units);
}
function memoizeEscape(escape, limit = 4096) {
	const cache = /* @__PURE__ */ new Map();
	return (name) => {
		let escaped = cache.get(name);
		if (escaped === void 0) {
			if (cache.size >= limit) cache.clear();
			escaped = escape(name);
			cache.set(name, escaped);
		}
		return escaped;
	};
}
function processRelations(tablesConfig, tables) {
	for (const tableConfig of Object.values(tablesConfig)) for (const [relationFieldName, relation] of Object.entries(tableConfig.relations)) {
		if (!is(relation, Relation)) continue;
		relation.sourceTable = tableConfig.table;
		relation.fieldName = relationFieldName;
	}
	for (const [sourceTableName, tableConfig] of Object.entries(tablesConfig)) for (const [relationFieldName, relation] of Object.entries(tableConfig.relations)) {
		if (!is(relation, Relation)) continue;
		let reverseRelation;
		const { targetTableName, alias, sourceColumns, targetColumns, throughTable, sourceTable, through, where } = relation;
		const relationPrintName = `relations -> ${tableConfig.name}: { ${relationFieldName}: r.${is(relation, One) ? "one" : "many"}.${targetTableName}(...) }`;
		if (Object.prototype.hasOwnProperty.call(tableConfig.table[TableColumns], relationFieldName)) throw new Error(`${relationPrintName}: relation name collides with column "${relationFieldName}" of table "${tableConfig.name}"`);
		if (typeof alias === "string" && !alias) throw new Error(`${relationPrintName}: "alias" cannot be an empty string - omit it if you don't need it`);
		if (sourceColumns?.length === 0) throw new Error(`${relationPrintName}: "from" cannot be empty`);
		if (targetColumns?.length === 0) throw new Error(`${relationPrintName}: "to" cannot be empty`);
		if (sourceColumns && targetColumns) {
			if (sourceColumns.length !== targetColumns.length && !throughTable) throw new Error(`${relationPrintName}: "from" and "to" fields without "through" must have the same length`);
			for (const { _: { tableName } } of sourceColumns) if (tableName !== sourceTableName) throw new Error(`${relationPrintName}: all "from" columns must belong to table "${sourceTableName}", found column of table "${tableName}"`);
			for (const { _: { tableName } } of targetColumns) if (tableName !== targetTableName) throw new Error(`${relationPrintName}: all "to" columns must belong to table "${targetTableName}", found column of table "${tableName}"`);
			if (through) {
				if (through.source.length !== sourceColumns.length || through.target.length !== targetColumns.length) throw new Error(`${relationPrintName}: ".through(column)" must be used either on all columns in "from" and "to" or not defined on any of them`);
				for (const column of through.source) if (tables[column._.tableName] !== throughTable) throw new Error(`${relationPrintName}: ".through(column)" must be used on the same table by all columns of the relation`);
				for (const column of through.target) if (tables[column._.tableName] !== throughTable) throw new Error(`${relationPrintName}: ".through(column)" must be used on the same table by all columns of the relation`);
			}
			continue;
		}
		if (sourceColumns || targetColumns) throw new Error(`${relationPrintName}: relation must have either both "from" and "to" defined, or none of them`);
		const reverseTableConfig = tablesConfig[targetTableName];
		if (!reverseTableConfig) throw new Error(`${relationPrintName}: not enough data provided to build the relation - "from"/"to" are not defined, and no reverse relations of table "${targetTableName}" were found"`);
		if (alias) {
			const reverseRelations = Object.values(reverseTableConfig.relations).filter((it) => is(it, Relation) && it.alias === alias && it !== relation);
			if (reverseRelations.length > 1) throw new Error(`${relationPrintName}: not enough data provided to build the relation - "from"/"to" are not defined, and multiple relations with alias "${alias}" found in table "${targetTableName}": ${reverseRelations.map((it) => `"${it.fieldName}"`).join(", ")}`);
			reverseRelation = reverseRelations[0];
			if (!reverseRelation) throw new Error(`${relationPrintName}: not enough data provided to build the relation - "from"/"to" are not defined, and there is no reverse relation of table "${targetTableName}" with alias "${alias}"`);
		} else {
			const reverseRelations = Object.values(reverseTableConfig.relations).filter((it) => is(it, Relation) && it.targetTable === sourceTable && !it.alias && it !== relation);
			if (reverseRelations.length > 1) throw new Error(`${relationPrintName}: not enough data provided to build the relation - "from"/"to" are not defined, and multiple relations between "${targetTableName}" and "${sourceTableName}" were found.\nHint: you can specify "alias" on both sides of the relation with the same value`);
			reverseRelation = reverseRelations[0];
			if (!reverseRelation) throw new Error(`${relationPrintName}: not enough data provided to build the relation - "from"/"to" are not defined, and no reverse relation of table "${targetTableName}" with target table "${sourceTableName}" was found`);
		}
		if (!reverseRelation.sourceColumns || !reverseRelation.targetColumns) throw new Error(`${relationPrintName}: not enough data provided to build the relation - "from"/"to" are not defined, and reverse relation "${targetTableName}.${reverseRelation.fieldName}" does not have "from"/"to" defined`);
		relation.sourceColumns = reverseRelation.targetColumns;
		relation.targetColumns = reverseRelation.sourceColumns;
		relation.through = reverseRelation.through ? {
			source: reverseRelation.through.target,
			target: reverseRelation.through.source
		} : void 0;
		relation.throughTable = reverseRelation.throughTable;
		relation.isFilterReversed = where === EmptyFilter;
		relation.where = where === EmptyFilter ? reverseRelation.where : where;
	}
	return tablesConfig;
}
/** Builds relational config for every table in schema */
function buildRelations(tables, config) {
	const tablesConfig = {};
	for (const [tsName, table] of Object.entries(tables)) tablesConfig[tsName] = {
		table,
		name: tsName,
		relations: config[tsName] ?? {}
	};
	return processRelations(tablesConfig, tables);
}
var Relation = class {
	targetTableName;
	static [entityKind] = "RelationV2";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	fieldName;
	sourceColumns;
	targetColumns;
	alias;
	where;
	sourceTable;
	targetTable;
	through;
	throughTable;
	isFilterReversed;
	constructor(targetTable, targetTableName) {
		this.targetTableName = targetTableName;
		this.targetTable = targetTable;
	}
};
var One = class extends Relation {
	static [entityKind] = "OneV2";
	relationType = "one";
	optional;
	constructor(tables, targetTable, targetTableName, config) {
		super(targetTable, targetTableName);
		this.alias = config?.alias;
		if (config && "where" in config) {
			if (config.where === void 0) throw new Error(`Unexpected 'undefined' in filter value. Use 'EmptyFilter' if you want the filter field to be skipped.`);
			this.where = config.where;
		} else this.where = EmptyFilter;
		const from = config?.from ? Array.isArray(config.from) ? config.from : [config.from] : void 0;
		const to = config?.to ? Array.isArray(config.to) ? config.to : [config.to] : void 0;
		if (from) {
			for (const { _: { through } } of from) if (through) this.throughTable ??= tables[through._.tableName];
			this.sourceColumns = from;
		}
		if (to) {
			for (const { _: { through } } of to) if (through) this.throughTable ??= tables[through._.tableName];
			this.targetColumns = to;
		}
		if (this.throughTable) this.through = {
			source: from?.flatMap((c) => c._.through ?? []) ?? [],
			target: to?.flatMap((c) => c._.through ?? []) ?? []
		};
		this.optional = config?.optional ?? true;
	}
};
var Many = class extends Relation {
	config;
	static [entityKind] = "ManyV2";
	relationType = "many";
	constructor(tables, targetTable, targetTableName, config) {
		super(targetTable, targetTableName);
		this.config = config;
		this.alias = config?.alias;
		if (config && "where" in config) {
			if (config.where === void 0) throw new Error(`Unexpected 'undefined' in filter value. Use 'EmptyFilter' if you want the filter field to be skipped.`);
			this.where = config.where;
		} else this.where = EmptyFilter;
		const from = config?.from ? Array.isArray(config.from) ? config.from : [config.from] : void 0;
		const to = config?.to ? Array.isArray(config.to) ? config.to : [config.to] : void 0;
		if (from) {
			for (const { _: { through } } of from) if (through) this.throughTable ??= tables[through._.tableName];
			this.sourceColumns = from;
		}
		if (to) {
			for (const { _: { through } } of to) if (through) this.throughTable ??= tables[through._.tableName];
			this.targetColumns = to;
		}
		if (this.throughTable) this.through = {
			source: from?.flatMap((c) => c._.through ?? []) ?? [],
			target: to?.flatMap((c) => c._.through ?? []) ?? []
		};
	}
};
var AggregatedField = class {
	static [entityKind] = "AggregatedField";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	table;
	onTable(table) {
		this.table = table;
		return this;
	}
};
var Count = class extends AggregatedField {
	static [entityKind] = "AggregatedFieldCount";
	query;
	getSQL() {
		if (!this.query) {
			if (!this.table) throw new Error("Table must be set before building aggregate field");
			this.query = new SQL(getTableAsAliasSQL(this.table, [
				commonStringChunks["select count(*) as "],
				sql.identifier("r"),
				commonStringChunks[" from "]
			])).mapWith(Number);
		}
		return this.query;
	}
};
const operators = {
	and,
	between,
	eq,
	exists,
	gt,
	gte,
	ilike,
	inArray,
	arrayContains,
	arrayContained,
	arrayOverlaps,
	isNull,
	isNotNull,
	like,
	lt,
	lte,
	ne,
	not,
	notBetween,
	notExists,
	notLike,
	notIlike,
	notInArray,
	or,
	sql
};
const orderByOperators = {
	sql,
	asc,
	desc
};
function mapRelationalRow(rows, isOne, buildQueryResultSelection, parseJson = false, parseJsonIfString = false, useJsonMappers = true) {
	const maxIdx = isOne ? 1 : rows.length;
	const decoders = buildQueryResultSelection.map(({ field, fieldType, codec, arrayDimensions, subqueryDecoder }) => {
		let decoder;
		switch (fieldType) {
			case "Column":
				decoder = field;
				break;
			case "SQL":
				decoder = field.decoder;
				break;
			case "SQL.Aliased":
				decoder = field.sql.decoder;
				break;
			case "Subquery":
				decoder = subqueryDecoder ?? noopDecoder;
				break;
			case "Nested":
				decoder = noopDecoder;
				break;
			default: decoder = field.getSQL().decoder;
		}
		if (useJsonMappers && field.mapFromJsonValue) return (v) => field.mapFromJsonValue(v);
		return decoder.mapFromDriverValue.isNoop ? codec ? (value) => codec(value, arrayDimensions) : void 0 : codec ? (value) => decoder.mapFromDriverValue(codec(value, arrayDimensions)) : (value) => decoder.mapFromDriverValue(value);
	});
	for (let i = 0; i < maxIdx; ++i) {
		const row = isOne ? rows : rows[i];
		for (let selectionItemIdx = 0; selectionItemIdx < buildQueryResultSelection.length; ++selectionItemIdx) {
			const selectionItem = buildQueryResultSelection[selectionItemIdx];
			if (selectionItem.selection) {
				if (row[selectionItem.key] === null) continue;
				if (parseJson) {
					row[selectionItem.key] = JSON.parse(row[selectionItem.key]);
					if (row[selectionItem.key] === null) continue;
				} else if (parseJsonIfString && typeof row[selectionItem.key] === "string") row[selectionItem.key] = JSON.parse(row[selectionItem.key]);
				if (selectionItem.isArray) {
					mapRelationalRow(row[selectionItem.key], false, selectionItem.selection, false, parseJsonIfString);
					continue;
				}
				mapRelationalRow(row[selectionItem.key], true, selectionItem.selection, false, parseJsonIfString);
				continue;
			}
			if (row[selectionItem.key] === null) continue;
			const decoder = decoders[selectionItemIdx];
			if (!decoder) continue;
			row[selectionItem.key] = decoder(row[selectionItem.key]);
		}
	}
	return rows;
}
function mapRelationalRowFromArrays(rows, isOne, buildQueryResultSelection, parseJson = false, parseJsonIfString = false) {
	const maxIdx = isOne ? 1 : rows.length;
	const decoders = buildQueryResultSelection.map(({ field, fieldType, codec, arrayDimensions, subqueryDecoder }) => {
		let decoder;
		switch (fieldType) {
			case "Column":
				decoder = field;
				break;
			case "SQL":
				decoder = field.decoder;
				break;
			case "SQL.Aliased":
				decoder = field.sql.decoder;
				break;
			case "Subquery":
				decoder = subqueryDecoder ?? noopDecoder;
				break;
			case "Nested":
				decoder = noopDecoder;
				break;
			default: decoder = field.getSQL().decoder;
		}
		return decoder.mapFromDriverValue.isNoop ? codec ? (value) => codec(value, arrayDimensions) : void 0 : codec ? (value) => decoder.mapFromDriverValue(codec(value, arrayDimensions)) : (value) => decoder.mapFromDriverValue(value);
	});
	const results = new Array(maxIdx);
	for (let i = 0; i < maxIdx; ++i) {
		const row = isOne ? rows : rows[i];
		const result = {};
		for (let selectionItemIdx = 0; selectionItemIdx < buildQueryResultSelection.length; ++selectionItemIdx) {
			const selectionItem = buildQueryResultSelection[selectionItemIdx];
			let value = row[selectionItemIdx];
			if (selectionItem.selection) {
				if (value === null) {
					result[selectionItem.key] = null;
					continue;
				}
				if (parseJson) {
					value = JSON.parse(value);
					if (value === null) {
						result[selectionItem.key] = null;
						continue;
					}
				} else if (parseJsonIfString && typeof value === "string") value = JSON.parse(value);
				if (selectionItem.isArray) mapRelationalRow(value, false, selectionItem.selection, false, parseJsonIfString);
				else mapRelationalRow(value, true, selectionItem.selection, false, parseJsonIfString);
				result[selectionItem.key] = value;
				continue;
			}
			if (value === null) {
				result[selectionItem.key] = null;
				continue;
			}
			const decoder = decoders[selectionItemIdx];
			result[selectionItem.key] = decoder ? decoder(value) : value;
		}
		results[i] = result;
	}
	return isOne ? results[0] : results;
}
function makeDefaultRqbMapper({ selection, isFirst, parseJson, parseJsonIfString, rootJsonMappers, arrayModeRoot }) {
	return ((rows) => {
		if (isFirst && !rows[0]) return rows[0];
		return arrayModeRoot ? mapRelationalRowFromArrays(isFirst ? rows[0] : rows, isFirst, selection, parseJson, parseJsonIfString) : mapRelationalRow(isFirst ? rows[0] : rows, isFirst, selection, parseJson, parseJsonIfString, rootJsonMappers);
	});
}
function makeJitRqbMapperInner(selection, rowExpr, selectionVar, parseJson, parseJsonIfString, useJsonMappers, preFn, counter, accessByIdx) {
	const bodyStmts = [];
	const literalEntries = [];
	let hasWork = false;
	const fieldVars = selection.map(() => `c${counter.n++}`);
	const destructurePieces = selection.map((item, idx) => accessByIdx ? fieldVars[idx] : `${JSON.stringify(item.key)}: ${fieldVars[idx]}`);
	bodyStmts.push(accessByIdx ? `let [ ${destructurePieces.join(", ")} ] = ${rowExpr};` : `let { ${destructurePieces.join(", ")} } = ${rowExpr};`);
	for (const [idx, { field, fieldType, key, codec, isArray, selection: innerSelection, arrayDimensions, subqueryDecoder }] of selection.entries()) {
		const sel = `${selectionVar}[${idx}]`;
		const keyStr = JSON.stringify(key);
		const slot = fieldVars[idx];
		if (innerSelection) {
			if (parseJson) {
				bodyStmts.push(`if (${slot} !== null) ${slot} = JSON.parse(${slot});`);
				hasWork = true;
			} else if (parseJsonIfString) {
				bodyStmts.push(`if (typeof ${slot} === 'string') ${slot} = JSON.parse(${slot});`);
				hasWork = true;
			}
			const nestedSelVar = `s${counter.n++}`;
			const savedPreFnLen = preFn.length;
			preFn.push(`const { selection: ${nestedSelVar} } = ${sel};`);
			if (isArray) {
				const j = `j${counter.n++}`;
				const inner = makeJitRqbMapperInner(innerSelection, `${slot}[${j}]`, nestedSelVar, false, parseJsonIfString, true, preFn, counter, false);
				if (inner.hasWork) {
					hasWork = true;
					bodyStmts.push(`if (${slot} !== null) {`);
					bodyStmts.push(`\tfor (let ${j} = 0; ${j} < ${slot}.length; ++${j}) {`);
					for (const s of inner.bodyStmts) bodyStmts.push(`\t\t${s}`);
					bodyStmts.push(`\t\t${slot}[${j}] = ${inner.literal};`);
					bodyStmts.push(`\t}`);
					bodyStmts.push(`}`);
				} else preFn.splice(savedPreFnLen, 1);
			} else {
				const inner = makeJitRqbMapperInner(innerSelection, slot, nestedSelVar, false, parseJsonIfString, true, preFn, counter, false);
				if (inner.hasWork) {
					hasWork = true;
					bodyStmts.push(`if (${slot} !== null) {`);
					for (const s of inner.bodyStmts) bodyStmts.push(`\t${s}`);
					bodyStmts.push(`\t${slot} = ${inner.literal};`);
					bodyStmts.push(`}`);
				} else preFn.splice(savedPreFnLen, 1);
			}
			literalEntries.push(`${keyStr}: ${slot}`);
			continue;
		}
		let decoderExpr = "";
		let destructure = "";
		let bypassCodecs = false;
		switch (fieldType) {
			case "Column":
				if (useJsonMappers && field.mapFromJsonValue) {
					bypassCodecs = true;
					const id = counter.n++;
					destructure = `field: dec${id}`;
					decoderExpr = `dec${id}.mapFromJsonValue`;
				} else if (!field.mapFromDriverValue.isNoop) {
					const id = counter.n++;
					destructure = `field: dec${id}`;
					decoderExpr = `dec${id}.mapFromDriverValue`;
				}
				break;
			case "SQL":
				if (useJsonMappers && field.decoder.mapFromJsonValue) {
					bypassCodecs = true;
					const id = counter.n++;
					destructure = `field: { decoder: dec${id} }`;
					decoderExpr = `dec${id}.mapFromJsonValue`;
				} else if (!field.decoder.mapFromDriverValue.isNoop) {
					const id = counter.n++;
					destructure = `field: { decoder: dec${id} }`;
					decoderExpr = `dec${id}.mapFromDriverValue`;
				}
				break;
			case "SQL.Aliased":
				if (useJsonMappers && field.sql.decoder.mapFromJsonValue) {
					bypassCodecs = true;
					const id = counter.n++;
					destructure = `field: { sql: { decoder: dec${id} } }`;
					decoderExpr = `dec${id}.mapFromJsonValue`;
				} else if (!field.sql.decoder.mapFromDriverValue.isNoop) {
					const id = counter.n++;
					destructure = `field: { sql: { decoder: dec${id} } }`;
					decoderExpr = `dec${id}.mapFromDriverValue`;
				}
				break;
			case "Subquery":
				if (useJsonMappers && subqueryDecoder?.mapFromJsonValue) {
					bypassCodecs = true;
					const id = counter.n++;
					destructure = `subqueryDecoder: dec${id}`;
					decoderExpr = `dec${id}.mapFromJsonValue`;
				} else if (subqueryDecoder && !subqueryDecoder.mapFromDriverValue.isNoop) {
					const id = counter.n++;
					destructure = `subqueryDecoder: dec${id}`;
					decoderExpr = `dec${id}.mapFromDriverValue`;
				}
				break;
			case "Nested": break;
			default: {
				const sqlExpr = field.getSQL();
				if (useJsonMappers && sqlExpr.decoder.mapFromJsonValue) {
					bypassCodecs = true;
					const id = counter.n++;
					preFn.push(`const dec${id} = ${sel}.field.getSQL().decoder;`);
					decoderExpr = `dec${id}.mapFromJsonValue`;
				} else if (!sqlExpr.decoder.mapFromDriverValue.isNoop) {
					const id = counter.n++;
					preFn.push(`const dec${id} = ${sel}.field.getSQL().decoder;`);
					decoderExpr = `dec${id}.mapFromDriverValue`;
				}
			}
		}
		let codecVar = "";
		if (!bypassCodecs && codec) codecVar = `codec${counter.n++}`;
		if (destructure || codecVar) {
			const parts = [];
			if (destructure) parts.push(destructure);
			if (codecVar) parts.push(`codec: ${codecVar}`);
			preFn.push(`const { ${parts.join(", ")} } = ${sel};`);
		}
		if (decoderExpr || codecVar) {
			hasWork = true;
			let decoded = slot;
			if (codecVar) decoded = `${codecVar}(${decoded}, ${arrayDimensions})`;
			if (decoderExpr) decoded = `${decoderExpr}(${decoded})`;
			literalEntries.push(`${keyStr}: ${slot} === null ? null : ${decoded}`);
		} else literalEntries.push(`${keyStr}: ${slot}`);
	}
	return {
		bodyStmts,
		literal: `{ ${literalEntries.join(", ")} }`,
		hasWork
	};
}
function makeJitRqbMapper({ selection, isFirst, parseJson, parseJsonIfString, rootJsonMappers, arrayModeRoot }) {
	const preFn = [];
	const inner = makeJitRqbMapperInner(selection, "row", "selection", parseJson, parseJsonIfString, arrayModeRoot ? false : rootJsonMappers, preFn, { n: 0 }, !!arrayModeRoot);
	const lines = [];
	lines.push(`\t"use strict";
	const { selection } = this;`);
	for (const p of preFn) lines.push(`\t${p}`);
	if (arrayModeRoot) {
		if (isFirst) {
			lines.push(`\tconst row = rows[0];`);
			lines.push(`\tif (!row) return undefined;`);
			for (const s of inner.bodyStmts) lines.push(`\t${s}`);
			lines.push(`\treturn ${inner.literal};`);
		} else {
			lines.push(`\tconst { length } = rows;`);
			lines.push(`\tconst mapped = new Array(length);`);
			lines.push(`\tfor (let i = 0; i < length; ++i) {`);
			lines.push(`\t\tconst row = rows[i];`);
			for (const s of inner.bodyStmts) lines.push(`\t\t${s}`);
			lines.push(`\t\tmapped[i] = ${inner.literal};`);
			lines.push(`\t}`);
			lines.push(`\treturn mapped;`);
		}
	} else if (!inner.hasWork) lines.push(isFirst ? `\treturn rows[0];` : `\treturn rows;`);
	else if (isFirst) {
		lines.push(`\tconst row = rows[0];`);
		lines.push(`\tif (!row) return undefined;`);
		for (const s of inner.bodyStmts) lines.push(`\t${s}`);
		lines.push(`\trows[0] = ${inner.literal};`);
		lines.push(`\treturn rows[0];`);
	} else {
		lines.push(`\tfor (let i = 0; i < rows.length; ++i) {`);
		lines.push(`\t\tconst row = rows[i];`);
		for (const s of inner.bodyStmts) lines.push(`\t\t${s}`);
		lines.push(`\t\trows[i] = ${inner.literal};`);
		lines.push(`\t}`);
		lines.push(`\treturn rows;`);
	}
	lines.push("	//# sourceURL=drizzle:jit-relational-query-mapper");
	const compiled = lines.join("\n");
	return Object.assign(new FnConstructor("rows", compiled).bind({ selection }), { body: `function jitRqbMapper (rows) {\n${compiled}\n}` });
}
var RelationsBuilderTable = class {
	static [entityKind] = "RelationsBuilderTable";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	_;
	constructor(table, name) {
		this._ = {
			name,
			table
		};
	}
};
var RelationsBuilderColumn = class {
	static [entityKind] = "RelationsBuilderColumn";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	_;
	constructor(column, tableName, key) {
		this._ = {
			tableName,
			column,
			key
		};
	}
	through(column) {
		return new RelationsBuilderJunctionColumn(this._.column, this._.tableName, this._.key, column);
	}
};
var RelationsBuilderJunctionColumn = class {
	static [entityKind] = "RelationsBuilderColumn";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	_;
	constructor(column, tableName, key, through) {
		this._ = {
			tableName,
			column,
			through,
			key
		};
	}
};
var RelationsHelperStatic = class {
	static [entityKind] = "RelationsHelperStatic";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(tables) {
		const one = {};
		const many = {};
		for (const [tableName, table] of Object.entries(tables)) {
			one[tableName] = (config) => {
				return new One(tables, table, tableName, config);
			};
			many[tableName] = (config) => {
				return new Many(tables, table, tableName, config);
			};
		}
		this.one = one;
		this.many = many;
	}
	one;
	many;
	/** @internal - to be reworked */
	aggs = { count() {
		return new Count();
	} };
};
function createRelationsHelper(tables) {
	const helperStatic = new RelationsHelperStatic(tables);
	const relationsTables = Object.entries(tables).reduce((acc, [tKey, value]) => {
		const rTable = new RelationsBuilderTable(value, tKey);
		const columns = Object.entries(value[TableColumns]).reduce((acc, [cKey, column]) => {
			acc[cKey] = new RelationsBuilderColumn(column, tKey, cKey);
			return acc;
		}, {});
		acc[tKey] = Object.assign(rTable, columns);
		return acc;
	}, {});
	return Object.assign(helperStatic, relationsTables);
}
function extractTablesFromSchema(schema) {
	return Object.fromEntries(Object.entries(schema).filter(([_, e]) => is(e, Table) || is(e, View) || is(e, Subquery)));
}
function defineRelations(schema, relations) {
	const tables = extractTablesFromSchema(schema);
	return buildRelations(tables, relations ? relations(createRelationsHelper(tables)) : {});
}
/** @internal */
function fieldSelectionToSQL(table, target) {
	const field = table[TableColumns][target];
	const kind = chunkKindOf(field);
	if (isChunk(field, kind, chunkKinds.column)) return field;
	return new SQL([
		table,
		commonStringChunks["."],
		sql.identifier(isChunk(field, kind, chunkKinds.aliased) ? field.fieldAlias : target)
	]);
}
var ConditionsCollector = class {
	chunks;
	separator;
	static [entityKind] = "ConditionsCollector";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	start;
	count = 0;
	mark = 0;
	conditionStart = 0;
	constructor(chunks, separator) {
		this.chunks = chunks;
		this.separator = separator;
		this.start = chunks.length;
		chunks.push(void 0);
	}
	/** Must be called before pushing a condition's chunks */
	open() {
		this.mark = this.chunks.length;
		if (this.count) this.chunks.push(this.separator);
		this.conditionStart = this.chunks.length;
	}
	/** Must be called after pushing a condition's chunks, drops the condition if nothing was pushed */
	close() {
		if (this.chunks.length === this.conditionStart) {
			this.chunks.length = this.mark;
			return;
		}
		++this.count;
	}
	push(condition) {
		if (condition === void 0) return;
		if (this.count) this.chunks.push(this.separator);
		this.chunks.push(condition);
		++this.count;
	}
	pushChunks(condition) {
		if (!condition?.length) return;
		if (this.count) this.chunks.push(this.separator);
		for (let i = 0; i < condition.length; ++i) this.chunks.push(condition[i]);
		++this.count;
	}
	/** Returns whether any condition was collected, removes reserved chunk otherwise */
	finish() {
		if (!this.count) {
			this.chunks.length = this.start;
			return false;
		}
		if (this.count > 1) {
			this.chunks[this.start] = commonStringChunks["(("];
			this.chunks.push(commonStringChunks["))"]);
		}
		return true;
	}
};
function relationsFieldFilterToSQL(column, filter, collectTo = []) {
	if (filter === EmptyFilter) return void 0;
	if (filter === void 0) throw new Error(`Unexpected 'undefined' in filter value. Use 'EmptyFilter' if you want the filter field to be skipped.`);
	if (typeof filter !== "object" || is(filter, Placeholder)) {
		collectTo.push(eq(column, filter));
		return collectTo;
	}
	const entries = Object.entries(filter);
	if (!entries.length) return void 0;
	const conditions = new ConditionsCollector(collectTo, commonStringChunks[") and ("]);
	for (const [target, value] of entries) {
		if (value === EmptyFilter) continue;
		if (value === void 0) throw new Error(`Unexpected 'undefined' in filter value. Use 'EmptyFilter' if you want the filter field to be skipped.`);
		switch (target) {
			case "NOT": {
				conditions.open();
				const notStart = collectTo.length;
				collectTo.push(commonStringChunks["not ("]);
				relationsFieldFilterToSQL(column, value, collectTo);
				if (collectTo.length === notStart + 1) collectTo.length = notStart;
				else collectTo.push(commonStringChunks[")"]);
				conditions.close();
				continue;
			}
			case "OR":
			case "AND": {
				const subFilters = value;
				if (!subFilters.length) throw new Error(`Unexpected empty array in filters' '${target}' section. Omit field or use 'EmptyFilter' if you want filter to be skipped.`);
				conditions.open();
				const subConditions = new ConditionsCollector(collectTo, target === "OR" ? commonStringChunks[") or ("] : commonStringChunks[") and ("]);
				for (const subFilter of subFilters) {
					subConditions.open();
					relationsFieldFilterToSQL(column, subFilter, collectTo);
					subConditions.close();
				}
				subConditions.finish();
				conditions.close();
				continue;
			}
			case "isNotNull":
			case "isNull":
				if (!value) continue;
				conditions.push(operators[target](column));
				continue;
			case "in":
				conditions.push(operators.inArray(column, value));
				continue;
			case "notIn":
				conditions.push(operators.notInArray(column, value));
				continue;
			default:
				conditions.push(operators[target](column, value));
				continue;
		}
	}
	return conditions.finish() ? collectTo : void 0;
}
function relationsFilterToSQL(table, filter, tableRelations = {}, tablesRelations = {}, withSubqueries, depth = 0, collectTo = []) {
	if (filter === EmptyFilter) return {
		sql: void 0,
		hasRelationFilters: false
	};
	if (filter === void 0) throw new Error(`Unexpected 'undefined' in filter value. Use 'EmptyFilter' if you want the filter field to be skipped.`);
	const entries = Object.entries(filter);
	if (!entries.length) return {
		sql: void 0,
		hasRelationFilters: false
	};
	const conditions = new ConditionsCollector(collectTo, commonStringChunks[") and ("]);
	let hasRelationFilters = false;
	const buildNested = (subFilter) => {
		if (relationsFilterToSQL(table, subFilter, tableRelations, tablesRelations, withSubqueries, depth, collectTo).hasRelationFilters) hasRelationFilters = true;
	};
	for (const [target, value] of entries) {
		if (value === EmptyFilter) continue;
		if (value === void 0) throw new Error(`Unexpected 'undefined' in filter value. Use 'EmptyFilter' if you want the filter field to be skipped.`);
		switch (target) {
			case "RAW": {
				const processed = typeof value === "function" ? value(table, operators) : value.getSQL();
				if (processed === EmptyFilter) continue;
				conditions.push(processed);
				hasRelationFilters = true;
				continue;
			}
			case "OR":
			case "AND": {
				const subFilters = value;
				if (!subFilters.length) throw new Error(`Unexpected empty array in filters' '${target}' section. Omit field or use 'EmptyFilter' if you want filter to be skipped.`);
				conditions.open();
				const subConditions = new ConditionsCollector(collectTo, target === "OR" ? commonStringChunks[") or ("] : commonStringChunks[") and ("]);
				for (const subFilter of subFilters) {
					subConditions.open();
					buildNested(subFilter);
					subConditions.close();
				}
				subConditions.finish();
				conditions.close();
				continue;
			}
			case "NOT": {
				conditions.open();
				const notStart = collectTo.length;
				collectTo.push(commonStringChunks["not ("]);
				buildNested(value);
				if (collectTo.length === notStart + 1) collectTo.length = notStart;
				else collectTo.push(commonStringChunks[")"]);
				conditions.close();
				continue;
			}
			default: {
				if (Object.prototype.hasOwnProperty.call(table[TableColumns], target) && table[TableColumns][target]) {
					conditions.open();
					relationsFieldFilterToSQL(fieldSelectionToSQL(table, target), value, collectTo);
					conditions.close();
					continue;
				}
				const relation = Object.prototype.hasOwnProperty.call(tableRelations, target) ? tableRelations[target] : void 0;
				if (!relation) throw new DrizzleError({ message: `Unknown relational filter field: "${target}"` });
				if (withSubqueries) {
					collectSubquery(withSubqueries, relation.targetTable);
					collectSubquery(withSubqueries, relation.throughTable);
				}
				const targetTable = aliasedTable(relation.targetTable, `f${depth}`);
				const throughTable = relation.throughTable ? aliasedTable(relation.throughTable, `ft${depth}`) : void 0;
				const targetConfig = tablesRelations[relation.targetTableName];
				const isExistsOnly = typeof value === "boolean";
				conditions.open();
				const conditionStart = collectTo.length;
				collectTo.push(value ? commonStringChunks["exists (select * from "] : commonStringChunks["not exists (select * from "]);
				getTableAsAliasSQL(targetTable, collectTo);
				if (throughTable) {
					collectTo.push(commonStringChunks[" inner join "]);
					getTableAsAliasSQL(throughTable, collectTo);
					collectTo.push(commonStringChunks[" on "]);
				}
				const { filter: relationFilter } = relationToSQL(relation, table, targetTable, throughTable, [], collectTo);
				collectTo.push(commonStringChunks[" where "]);
				const where = new ConditionsCollector(collectTo, commonStringChunks[") and ("]);
				where.pushChunks(relationFilter);
				if (!isExistsOnly) {
					where.open();
					const subfilter = relationsFilterToSQL(targetTable, value, targetConfig.relations, tablesRelations, withSubqueries, depth + 1, collectTo);
					where.close();
					if (!subfilter.sql) {
						collectTo.length = conditionStart;
						conditions.close();
						continue;
					}
				}
				where.finish();
				collectTo.push(commonStringChunks[")"]);
				conditions.close();
				hasRelationFilters = true;
			}
		}
	}
	return {
		sql: conditions.finish() ? collectTo : void 0,
		hasRelationFilters
	};
}
const relationsOrderAggregates = /* @__PURE__ */ new Set([
	"min",
	"max",
	"count",
	"avg",
	"first"
]);
function parseRelationsOrderValue(value, path) {
	if (typeof value !== "string") throw new DrizzleError({ message: `Invalid order "${path}": expected a string, got ${value === null ? "null" : typeof value}` });
	const parts = value.split("(");
	const direction = parts[0];
	if (direction !== "asc" && direction !== "desc") throw new DrizzleError({ message: `Invalid order "${path}": unknown direction "${direction}" in "${value}", expected "asc" or "desc"` });
	if (parts.length === 1) return { direction };
	if (parts.length > 2 || !parts[1].endsWith(")")) throw new DrizzleError({ message: `Invalid order "${path}": malformed value "${value}", expected "${direction}" or "${direction}(<aggregate>)"` });
	const aggregate = parts[1].slice(0, -1);
	if (!relationsOrderAggregates.has(aggregate)) throw new DrizzleError({ message: `Invalid order "${path}": unknown aggregate "${aggregate}" in "${value}", expected one of: ${[...relationsOrderAggregates].join(", ")}` });
	return {
		direction,
		aggregate
	};
}
function relationsOrderEntriesToSQL(table, orders, tableRelations, tablesRelations, withSubqueries, singleRowLimit, source, collectTo, start = collectTo.length) {
	for (const [target, value] of Object.entries(orders)) {
		if (!value) continue;
		const path = source ? `${source.path}.${target}` : target;
		if (Object.prototype.hasOwnProperty.call(table[TableColumns], target) && table[TableColumns][target]) {
			const { direction, aggregate } = parseRelationsOrderValue(value, path);
			if (!!aggregate !== !!source?.isAggregated) throw new DrizzleError({ message: `Invalid order "${path}": expected ${source?.isAggregated ? "\"asc(<aggregate>)\" or \"desc(<aggregate>)\", with aggregate being one of: min, max, count, avg, first" : "\"asc\" or \"desc\""}, got "${value}"` });
			const column = fieldSelectionToSQL(table, target);
			if (collectTo.length > start) collectTo.push(commonStringChunks[", "]);
			if (!source) {
				collectTo.push(column, direction === "asc" ? commonStringChunks[" asc"] : commonStringChunks[" desc"]);
				continue;
			}
			const isSingleRowLimited = !aggregate || aggregate === "first";
			collectTo.push(commonStringChunks["(select "]);
			if (isSingleRowLimited) {
				if (singleRowLimit === "top") collectTo.push(commonStringChunks["top(1) "]);
				collectTo.push(column);
			} else collectTo.push(commonStringChunks[`${aggregate}(`], column, commonStringChunks[")"]);
			collectTo.push(commonStringChunks[" from "]);
			for (let i = 0; i < source.from.length; ++i) collectTo.push(source.from[i]);
			const whereStart = collectTo.length;
			collectTo.push(commonStringChunks[" where "]);
			const where = new ConditionsCollector(collectTo, commonStringChunks[") and ("]);
			for (let i = 0; i < source.filters.length; ++i) where.pushChunks(source.filters[i]);
			if (!where.finish()) collectTo.length = whereStart;
			if (isSingleRowLimited && singleRowLimit === "limit") collectTo.push(commonStringChunks[" limit 1"]);
			collectTo.push(commonStringChunks[")"], direction === "asc" ? commonStringChunks[" asc"] : commonStringChunks[" desc"]);
			continue;
		}
		const relation = Object.prototype.hasOwnProperty.call(tableRelations, target) ? tableRelations[target] : void 0;
		if (!relation) throw new DrizzleError({ message: `Unknown relational order field: "${path}"` });
		const count = relation.relationType === "many" && typeof value === "string" ? parseRelationsOrderValue(value, path) : void 0;
		const countDirection = count?.aggregate === "count" ? count.direction : void 0;
		if (typeof value !== "object" && !countDirection) throw new DrizzleError({ message: `Invalid order "${path}": expected an object with fields of relation to order by${relation.relationType === "many" ? ", \"asc(count)\" or \"desc(count)\"" : ""}, got "${value}"` });
		if (withSubqueries) {
			collectSubquery(withSubqueries, relation.targetTable);
			collectSubquery(withSubqueries, relation.throughTable);
		}
		const depth = source?.depth ?? 0;
		const targetTable = aliasedTable(relation.targetTable, `o${depth}`);
		const throughTable = relation.throughTable ? aliasedTable(relation.throughTable, `ot${depth}`) : void 0;
		const from = source ? [...source.from, commonStringChunks[" cross join "]] : [];
		getTableAsAliasSQL(targetTable, from);
		if (throughTable) {
			from.push(commonStringChunks[" inner join "]);
			getTableAsAliasSQL(throughTable, from);
			from.push(commonStringChunks[" on "]);
		}
		const { filter } = relationToSQL(relation, table, targetTable, throughTable, [], from);
		const filters = source ? [...source.filters, filter] : [filter];
		if (typeof value !== "object") {
			if (collectTo.length > start) collectTo.push(commonStringChunks[", "]);
			collectTo.push(commonStringChunks["(select count(*) from "]);
			for (let i = 0; i < from.length; ++i) collectTo.push(from[i]);
			const whereStart = collectTo.length;
			collectTo.push(commonStringChunks[" where "]);
			const where = new ConditionsCollector(collectTo, commonStringChunks[") and ("]);
			for (let i = 0; i < filters.length; ++i) where.pushChunks(filters[i]);
			if (!where.finish()) collectTo.length = whereStart;
			collectTo.push(commonStringChunks[")"], countDirection === "asc" ? commonStringChunks[" asc"] : commonStringChunks[" desc"]);
			continue;
		}
		relationsOrderEntriesToSQL(targetTable, value, tablesRelations[relation.targetTableName]?.relations ?? {}, tablesRelations, withSubqueries, singleRowLimit, {
			from,
			filters,
			isAggregated: !!source?.isAggregated || relation.relationType === "many",
			depth: depth + 1,
			path
		}, collectTo, start);
	}
	return collectTo;
}
function relationsOrderToSQL(table, orders, tableRelations = {}, tablesRelations = {}, withSubqueries, singleRowLimit = "limit", collectTo = []) {
	const start = collectTo.length;
	if (typeof orders === "function") {
		const data = orders(table, orderByOperators);
		if (!data) return void 0;
		const kind = chunkKindOf(data);
		if (isChunk(data, kind, chunkKinds.sql)) collectTo.push(data);
		else if (Array.isArray(data)) for (let i = 0; i < data.length; ++i) {
			if (i) collectTo.push(commonStringChunks[", "]);
			const item = data[i];
			collectTo.push(item);
			if (chunkKindOf(item) !== chunkKinds.sql) collectTo.push(commonStringChunks[" asc"]);
		}
		else if (isChunk(data, kind, chunkKinds.column)) collectTo.push(data, commonStringChunks[" asc"]);
		return collectTo.length > start ? collectTo : void 0;
	}
	relationsOrderEntriesToSQL(table, orders, tableRelations, tablesRelations, withSubqueries, singleRowLimit, void 0, collectTo, start);
	return collectTo.length > start ? collectTo : void 0;
}
function relationExtrasToSQL(table, extras, codecs, inJson, collectTo = []) {
	const start = collectTo.length;
	const selection = [];
	for (const [key, field] of Object.entries(extras)) {
		const extra = typeof field === "function" ? field(table, { sql: operators.sql }) : field;
		if (!extra) continue;
		const subq = extra.getSQL();
		const column = codecs ? getColumnFromDecoder(subq) : void 0;
		const query = column && inJson && !column.jsonSelectIdentifier ? new SQL([
			codecs.apply(column, "castInJson", new SQL([
				commonStringChunks["("],
				subq,
				commonStringChunks[")"]
			])),
			commonStringChunks[" as "],
			sql.identifier(key)
		]) : new SQL([
			commonStringChunks["("],
			subq,
			commonStringChunks[") as "],
			sql.identifier(key)
		]);
		query.decoder = subq.decoder;
		if (collectTo.length > start) collectTo.push(commonStringChunks[", "]);
		collectTo.push(query);
		selection.push(column && (!inJson || !column.mapFromJsonValue) ? {
			key,
			field: query,
			fieldType: "SQL",
			codec: codecs.get(column, inJson ? "normalizeInJson" : "normalize"),
			arrayDimensions: column.dimensions
		} : {
			key,
			field: query,
			fieldType: "SQL"
		});
	}
	return {
		sql: collectTo.length > start ? collectTo : void 0,
		selection
	};
}
function relationFieldIdentifier({ _: { column, key } }) {
	const kind = chunkKindOf(column);
	return sql.identifier(isChunk(column, kind, chunkKinds.column) ? column.name : isChunk(column, kind, chunkKinds.aliased) ? column.fieldAlias : key);
}
/** Pushes `"left"."field" = "right"."field"` as a condition */
function collectRelationFieldsEquality(conditions, collectTo, leftTable, leftField, rightTable, rightField) {
	conditions.open();
	collectTo.push(leftTable, commonStringChunks["."], relationFieldIdentifier(leftField), commonStringChunks[" = "], rightTable, commonStringChunks["."], relationFieldIdentifier(rightField));
	conditions.close();
}
function relationToSQL(relation, sourceTable, targetTable, throughTable, filterTo = [], joinConditionTo = []) {
	const whereTable = relation.isFilterReversed ? sourceTable : targetTable;
	const sourceRef = sourceTable[Qualifier];
	const targetRef = targetTable[Qualifier];
	const throughRef = throughTable?.[Qualifier];
	const filter = new ConditionsCollector(filterTo, commonStringChunks[") and ("]);
	if (relation.through) {
		const { sourceColumns, targetColumns, through: { source, target } } = relation;
		filter.open();
		relationsFilterToSQL(whereTable, relation.where, {}, {}, void 0, 0, filterTo);
		filter.close();
		for (let i = 0; i < sourceColumns.length; ++i) collectRelationFieldsEquality(filter, filterTo, sourceRef, sourceColumns[i], throughRef, source[i]);
		filter.finish();
		const joinCondition = new ConditionsCollector(joinConditionTo, commonStringChunks[") and ("]);
		for (let i = 0; i < targetColumns.length; ++i) collectRelationFieldsEquality(joinCondition, joinConditionTo, throughRef, target[i], targetRef, targetColumns[i]);
		joinCondition.finish();
		return {
			filter: filterTo,
			joinCondition: joinConditionTo
		};
	}
	const { sourceColumns, targetColumns } = relation;
	for (let i = 0; i < sourceColumns.length; ++i) collectRelationFieldsEquality(filter, filterTo, sourceRef, sourceColumns[i], targetRef, targetColumns[i]);
	filter.open();
	relationsFilterToSQL(whereTable, relation.where, {}, {}, void 0, 0, filterTo);
	filter.close();
	filter.finish();
	return { filter: filterTo };
}
/**
* @internal
* Pushes `where` of relational query: its own filter and filter of relation it's queried through
*/
function relationalQueryWhereToSQL(table, params, tableRelations, tablesRelations, withSubqueries, relationWhere, collectTo = []) {
	const conditions = new ConditionsCollector(collectTo, commonStringChunks[") and ("]);
	let hasRelationFilters = false;
	if (params && "where" in params) {
		conditions.open();
		hasRelationFilters = relationsFilterToSQL(table, params.where, tableRelations, tablesRelations, withSubqueries, 0, collectTo).hasRelationFilters;
		conditions.close();
	}
	conditions.pushChunks(relationWhere);
	return {
		sql: conditions.finish() ? collectTo : void 0,
		hasRelationFilters
	};
}
function collectRqbFieldSelection(collectTo, tableRef, name, key, codecs, decoderColumn, inJson) {
	if (decoderColumn && inJson) collectTo.push(codecs.apply(decoderColumn, "castInJson", new SQL([
		tableRef,
		commonStringChunks["."],
		sql.identifier(name)
	])));
	else collectTo.push(tableRef, commonStringChunks["."], sql.identifier(name));
	collectTo.push(commonStringChunks[" as "], sql.identifier(key));
}
/** Pushes field of table selected by relational query, adds it to `selection` */
function buildRqbColumn(tableRef, field, key, inJson, selection, tableTsName, codecs, collectTo) {
	let decoderColumn;
	let subqueryDecoder;
	let fieldType;
	const kind = chunkKindOf(field);
	if (isChunk(field, kind, chunkKinds.column)) {
		decoderColumn = field;
		fieldType = "Column";
		const { jsonSelectIdentifier, dimensions } = field;
		const cast = inJson && jsonSelectIdentifier ? void 0 : inJson ? codecs.codecsOf(field).castInJson : void 0;
		if (cast || inJson && jsonSelectIdentifier) {
			const name = new SQL([
				tableRef,
				commonStringChunks["."],
				sql.identifier(field.name)
			]);
			const casted = cast ? cast(name, dimensions) : jsonSelectIdentifier.call(field, name, sql, dimensions);
			collectTo.push(casted, commonStringChunks[" as "], sql.identifier(key));
		} else collectTo.push(tableRef, commonStringChunks["."], sql.identifier(field.name), commonStringChunks[" as "], sql.identifier(key));
	} else if (isChunk(field, kind, chunkKinds.sql)) {
		decoderColumn = getColumnFromDecoder(field);
		fieldType = "SQL";
		collectRqbFieldSelection(collectTo, tableRef, key, key, codecs, decoderColumn, inJson);
	} else if (isChunk(field, kind, chunkKinds.aliased)) {
		decoderColumn = getColumnFromDecoder(field);
		fieldType = "SQL.Aliased";
		collectRqbFieldSelection(collectTo, tableRef, field.fieldAlias, key, codecs, decoderColumn, inJson);
	} else if (isChunk(field, kind, chunkKinds.subquery)) {
		const innerField = Object.values(field._.selectedFields)[0];
		const innerKind = chunkKindOf(innerField);
		if (isChunk(innerField, innerKind, chunkKinds.column)) {
			decoderColumn = innerField;
			subqueryDecoder = innerField;
		} else if (isChunk(innerField, innerKind, chunkKinds.aliased)) {
			decoderColumn = getColumnFromDecoder(innerField);
			subqueryDecoder = innerField.sql.decoder;
		} else if (isChunk(innerField, innerKind, chunkKinds.sql)) {
			decoderColumn = getColumnFromDecoder(innerField);
			subqueryDecoder = innerField.decoder;
		}
		fieldType = "Subquery";
		collectRqbFieldSelection(collectTo, tableRef, field._.alias, key, codecs, decoderColumn, inJson);
	} else if (isSQLWrapper(field)) {
		decoderColumn = getColumnFromDecoder(field);
		fieldType = "SQLWrapper";
		collectRqbFieldSelection(collectTo, tableRef, key, key, codecs, decoderColumn, inJson);
	} else throw new DrizzleError({ message: field === void 0 ? `Unknown column: "${tableTsName}"."${key}"` : `Views and subqueries with nested selections are not supported by the relational query builder` });
	selection.push(decoderColumn ? {
		key,
		field,
		fieldType,
		subqueryDecoder,
		codec: !inJson || !decoderColumn.mapFromJsonValue ? codecs.get(decoderColumn, inJson ? "normalizeInJson" : "normalize") : void 0,
		arrayDimensions: decoderColumn.dimensions
	} : {
		key,
		field,
		fieldType,
		subqueryDecoder
	});
}
/** Pushes table's columns selected by relational query separated by commas, returns whether any were selected */
function buildRqbColumns(tableRef, columns, selection, inJson, tableTsName, codecs, collectTo, columnsConfig) {
	const start = collectTo.length;
	if (!columnsConfig) {
		for (const k of Object.keys(columns)) {
			if (collectTo.length > start) collectTo.push(commonStringChunks[", "]);
			buildRqbColumn(tableRef, columns[k], k, inJson, selection, tableTsName, codecs, collectTo);
		}
		return true;
	}
	let colSelectionMode;
	for (const k of Object.keys(columnsConfig)) {
		const v = columnsConfig[k];
		if (v === void 0) continue;
		colSelectionMode = colSelectionMode || v;
		if (v) {
			if (collectTo.length > start) collectTo.push(commonStringChunks[", "]);
			buildRqbColumn(tableRef, columns[k], k, inJson, selection, tableTsName, codecs, collectTo);
		}
	}
	if (colSelectionMode === false) for (const k of Object.keys(columns)) {
		if (columnsConfig[k] === false) continue;
		if (collectTo.length > start) collectTo.push(commonStringChunks[", "]);
		buildRqbColumn(tableRef, columns[k], k, inJson, selection, tableTsName, codecs, collectTo);
	}
	return collectTo.length > start;
}
function collectSubquery(collector, entity) {
	if (!isChunk(entity, chunkKindOf(entity), chunkKinds.subquery)) return;
	const name = entity._.alias;
	const existing = collector.subqueries.get(name);
	if (existing && existing._.sql !== entity._.sql) throw new DrizzleError({ message: `Different subqueries with the same alias "${name}" are used in a single relational query - make sure every subquery in schema has a unique alias` });
	collector.subqueries.set(name, entity);
}
function getTableAsAliasSQL(table, collectTo = []) {
	if (!table[IsAlias]) {
		collectTo.push(table);
		return collectTo;
	}
	const schema = table[TableSchema];
	if (schema) collectTo.push(sql.identifier(schema), commonStringChunks["."]);
	collectTo.push(sql.identifier(table[OriginalName]), commonStringChunks[" as "], table[Qualifier]);
	return collectTo;
}
const EmptyFilter = Symbol.for("drizzle:EmptyFilter");
var QueryPromise = class {
	static [entityKind] = "QueryPromise";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	[Symbol.toStringTag] = "QueryPromise";
	catch(onRejected) {
		return this.then(void 0, onRejected);
	}
	finally(onFinally) {
		return this.then((value) => {
			onFinally?.();
			return value;
		}, (reason) => {
			onFinally?.();
			throw reason;
		});
	}
	then(onFulfilled, onRejected) {
		return this.execute().then(onFulfilled, onRejected);
	}
};
/**
* Returns the number of values in `expression`.
*
* ## Examples
*
* ```ts
* // Number employees with null values
* db.select({ value: count() }).from(employees)
* // Number of employees where `name` is not null
* db.select({ value: count(employees.name) }).from(employees)
* ```
*
* @see countDistinct to get the number of non-duplicate values in `expression`
*/
function count(expression) {
	return sql`count(${expression || sql.raw("*")})`.mapWith(Number);
}
function toSql(value) {
	return JSON.stringify(value);
}
/**
* Used in sorting and in querying, if used in sorting,
* this specifies that the given column or expression should be sorted in an order
* that minimizes the cosine distance to the given value.
* If used in querying, this specifies that it should return the cosine distance
* between the given column or expression and the given value.
*
* ## Examples
*
* ```ts
* // Sort cars by embedding similarity
* // to the given embedding
* db.select().from(cars)
*   .orderBy(cosineDistance(cars.embedding, embedding));
* ```
*
* ```ts
* // Select distance of cars and embedding
* // to the given embedding
* db.select({distance: cosineDistance(cars.embedding, embedding)}).from(cars)
* ```
*/
function cosineDistance(column, value) {
	if (Array.isArray(value)) return sql`${column} <=> ${toSql(value)}`;
	return sql`${column} <=> ${value}`;
}
var ForeignKeyBuilder = class {
	static [entityKind] = "PgForeignKeyBuilder";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	/** @internal */
	reference;
	/** @internal */
	_onUpdate = "no action";
	/** @internal */
	_onDelete = "no action";
	constructor(config, actions) {
		this.reference = () => {
			const { name, columns, foreignColumns } = config();
			return {
				name,
				columns,
				foreignTable: foreignColumns[0].table,
				foreignColumns
			};
		};
		if (actions) {
			this._onUpdate = actions.onUpdate;
			this._onDelete = actions.onDelete;
		}
	}
	onUpdate(action) {
		this._onUpdate = action === void 0 ? "no action" : action;
		return this;
	}
	onDelete(action) {
		this._onDelete = action === void 0 ? "no action" : action;
		return this;
	}
	/** @internal */
	build(table) {
		return new ForeignKey(table, this);
	}
};
var ForeignKey = class {
	table;
	static [entityKind] = "PgForeignKey";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	reference;
	onUpdate;
	onDelete;
	name;
	constructor(table, builder) {
		this.table = table;
		this.reference = builder.reference;
		this.onUpdate = builder._onUpdate;
		this.onDelete = builder._onDelete;
	}
	getName() {
		const { name, columns, foreignColumns } = this.reference();
		const columnNames = columns.map((column) => column.name);
		const foreignColumnNames = foreignColumns.map((column) => column.name);
		const chunks = [
			this.table[TableName],
			...columnNames,
			foreignColumns[0].table[TableName],
			...foreignColumnNames
		];
		return name ?? `${chunks.join("_")}_fk`;
	}
	isNameExplicit() {
		return !!this.reference().name;
	}
};
function foreignKey(config) {
	function mappedConfig() {
		const { name, columns, foreignColumns } = config;
		return {
			name,
			columns,
			foreignColumns
		};
	}
	return new ForeignKeyBuilder(mappedConfig);
}
var PgColumnBuilder = class {
	static [entityKind] = "PgColumnBuilder";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	foreignKeyConfigs = [];
	config;
	constructor(name, dataType, columnType) {
		this.config = {
			name,
			keyAsName: name === "",
			notNull: false,
			default: void 0,
			hasDefault: false,
			primaryKey: false,
			isUnique: false,
			uniqueName: void 0,
			uniqueType: void 0,
			dataType,
			columnType,
			generated: void 0,
			defaultFn: void 0,
			onUpdateFn: void 0,
			generatedIdentity: void 0
		};
	}
	/**
	* Changes the data type of the column. Commonly used with `json` columns. Also, useful for branded types.
	*
	* @example
	* ```ts
	* const users = pgTable('users', {
	* 	id: integer('id').$type<UserId>().primaryKey(),
	* 	details: json('details').$type<UserDetails>().notNull(),
	* });
	* ```
	*/
	$type() {
		return this;
	}
	/**
	* Adds a `not null` clause to the column definition.
	*
	* Affects the `select` model of the table - columns *without* `not null` will be nullable on select.
	*/
	notNull() {
		this.config.notNull = true;
		return this;
	}
	/**
	* Adds a `default <value>` clause to the column definition.
	*
	* Affects the `insert` model of the table - columns *with* `default` are optional on insert.
	*
	* If you need to set a dynamic default value, use {@link $defaultFn} instead.
	*/
	default(value) {
		this.config.default = value;
		this.config.hasDefault = true;
		return this;
	}
	/**
	* Adds a dynamic default value to the column.
	* The function will be called when the row is inserted, and the returned value will be used as the column value.
	*
	* **Note:** This value does not affect the `drizzle-kit` behavior, it is only used at runtime in `drizzle-orm`.
	*/
	$defaultFn(fn) {
		this.config.defaultFn = fn;
		this.config.hasDefault = true;
		return this;
	}
	/**
	* Alias for {@link $defaultFn}.
	*/
	$default(fn) {
		return this.$defaultFn(fn);
	}
	/**
	* Adds a dynamic update value to the column.
	* The function will be called when the row is updated, and the returned value will be used as the column value if none is provided.
	* If no `default` (or `$defaultFn`) value is provided, the function will be called when the row is inserted as well, and the returned value will be used as the column value.
	*
	* **Note:** This value does not affect the `drizzle-kit` behavior, it is only used at runtime in `drizzle-orm`.
	*/
	$onUpdateFn(fn) {
		this.config.onUpdateFn = fn;
		this.config.hasDefault = true;
		return this;
	}
	/**
	* Alias for {@link $onUpdateFn}.
	*/
	$onUpdate(fn) {
		return this.$onUpdateFn(fn);
	}
	/**
	* Adds a `primary key` clause to the column definition. This implicitly makes the column `not null`.
	*/
	primaryKey() {
		this.config.primaryKey = true;
		this.config.notNull = true;
		return this;
	}
	/** @internal Sets the name of the column to the key within the table definition if a name was not given. */
	setName(name, casingFn) {
		if (this.config.name !== "") return;
		this.config.name = casingFn(name);
	}
	array(dimensions) {
		const dim = dimensions ?? "[]";
		this.config.dimensions = dim.length / 2;
		return this;
	}
	references(ref, config = {}) {
		this.foreignKeyConfigs.push({
			ref,
			config
		});
		return this;
	}
	unique(name, config) {
		this.config.isUnique = true;
		this.config.uniqueName = name;
		this.config.uniqueType = config?.nulls;
		return this;
	}
	generatedAlwaysAs(as) {
		this.config.generated = {
			as,
			type: "always",
			mode: "stored"
		};
		return this;
	}
	/** @internal */
	buildForeignKeys(column, table) {
		return this.foreignKeyConfigs.map(({ ref, config }) => {
			return iife((ref, config) => {
				const builder = new ForeignKeyBuilder(() => {
					const foreignColumn = ref();
					return {
						name: config.name,
						columns: [column],
						foreignColumns: [foreignColumn]
					};
				});
				if (config.onUpdate) builder.onUpdate(config.onUpdate);
				if (config.onDelete) builder.onDelete(config.onDelete);
				return builder.build(table);
			}, ref, config);
		});
	}
	/** @internal */
	buildExtraConfigColumn(table) {
		const column = new ExtraConfigColumn(table, {
			...this.config,
			dimensions: this.config.dimensions ?? 0
		});
		column.sqlTypeResolver = () => this.build(table).getSQLType();
		return column;
	}
};
var PgColumn = class extends Column {
	static [entityKind] = "PgColumn";
	/** @internal */
	table;
	dimensions;
	constructor(table, config) {
		super(table, config);
		this.table = table;
		this.dimensions = config.dimensions ?? 0;
	}
	/** @internal */
	postBuild() {
		if (this.dimensions) {
			const originalFromDriver = this.mapFromDriverValue.bind(this);
			const originalToDriver = this.mapToDriverValue.bind(this);
			this.mapFromDriverValue = this.mapFromDriverValue.isNoop ? this.mapFromDriverValue : (value) => {
				return this.mapArrayElements(value, originalFromDriver, this.dimensions);
			};
			this.mapToDriverValue = this.mapToDriverValue.isNoop ? this.mapToDriverValue : (value) => {
				return this.mapArrayElements(value, originalToDriver, this.dimensions);
			};
		}
		return this;
	}
	/**
	* Transforms this built column back into a fresh {@link PgColumnBuilder} in the exact same state:
	* a bare `toBuilder()` yields a builder whose built column is config-identical to this one.
	*
	* Useful for deriving a table from an existing one — pass the returned builder to `pgTable()` or
	* `pgSchema().table()` — while adjusting individual clauses through {@link overrides}.
	*/
	toBuilder(overrides) {
		const config = { ...this.config };
		if (overrides) {
			const { name, unique, ...rest } = overrides;
			Object.assign(config, rest);
			if (name !== void 0) {
				config.name = name;
				config.keyAsName = false;
			}
			if (unique !== void 0) {
				config.isUnique = unique !== false;
				const uniqueConfig = typeof unique === "object" ? unique : void 0;
				config.uniqueName = uniqueConfig?.name;
				config.uniqueType = uniqueConfig?.nulls;
			}
			config.hasDefault = config.default !== void 0 || config.defaultFn !== void 0 || config.onUpdateFn !== void 0 || config.generatedIdentity !== void 0;
		}
		return new PgClonedColumnBuilder(config, Object.getPrototypeOf(this).constructor);
	}
	/** @internal */
	shouldDisableInsert() {
		return this.config.generatedIdentity !== void 0 && this.config.generatedIdentity.type !== "byDefault" || this.config.generated !== void 0 && this.config.generated.type !== "byDefault";
	}
	/** @internal */
	mapArrayElements(value, mapper, depth) {
		if (depth > 0 && Array.isArray(value)) return value.map((v) => v === null ? null : this.mapArrayElements(v, mapper, depth - 1));
		return mapper(value);
	}
};
var PgClonedColumnBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgClonedColumnBuilder";
	ColumnClass;
	constructor(config, ColumnClass) {
		super(config.name, config.dataType, config.columnType);
		this.config = config;
		this.ColumnClass = ColumnClass;
	}
	/** @internal */
	build(table) {
		return new this.ColumnClass(table, this.config);
	}
};
var ExtraConfigColumn = class extends PgColumn {
	static [entityKind] = "ExtraConfigColumn";
	/** @internal */
	codec = void 0;
	/** @internal */
	sqlTypeResolver;
	cachedSQLType;
	getSQLType() {
		if (this.cachedSQLType === void 0) {
			if (!this.sqlTypeResolver) throw new Error(`Column "${this.name}" was built without SQL type resolver`);
			this.cachedSQLType = this.sqlTypeResolver();
		}
		return this.cachedSQLType;
	}
	indexConfig = {
		order: this.config.order ?? "asc",
		nulls: this.config.nulls ?? "last",
		opClass: this.config.opClass
	};
	defaultConfig = {
		order: "asc",
		nulls: "last",
		opClass: void 0
	};
	asc() {
		this.indexConfig.order = "asc";
		return this;
	}
	desc() {
		this.indexConfig.order = "desc";
		return this;
	}
	nullsFirst() {
		this.indexConfig.nulls = "first";
		return this;
	}
	nullsLast() {
		this.indexConfig.nulls = "last";
		return this;
	}
	/**
	* ### PostgreSQL documentation quote
	*
	* > An operator class with optional parameters can be specified for each column of an index.
	* The operator class identifies the operators to be used by the index for that column.
	* For example, a B-tree index on four-byte integers would use the int4_ops class;
	* this operator class includes comparison functions for four-byte integers.
	* In practice the default operator class for the column's data type is usually sufficient.
	* The main point of having operator classes is that for some data types, there could be more than one meaningful ordering.
	* For example, we might want to sort a complex-number data type either by absolute value or by real part.
	* We could do this by defining two operator classes for the data type and then selecting the proper class when creating an index.
	* More information about operator classes check:
	*
	* ### Useful links
	* https://www.postgresql.org/docs/current/sql-createindex.html
	*
	* https://www.postgresql.org/docs/current/indexes-opclass.html
	*
	* https://www.postgresql.org/docs/current/xindex.html
	*
	* ### Additional types
	* If you have the `pg_vector` extension installed in your database, you can use the
	* `vector_l2_ops`, `vector_ip_ops`, `vector_cosine_ops`, `vector_l1_ops`, `bit_hamming_ops`, `bit_jaccard_ops`, `halfvec_l2_ops`, `sparsevec_l2_ops` options, which are predefined types.
	*
	* **You can always specify any string you want in the operator class, in case Drizzle doesn't have it natively in its types**
	*
	* @param opClass
	* @returns
	*/
	op(opClass) {
		this.indexConfig.opClass = opClass;
		return this;
	}
};
var IndexedColumn = class {
	static [entityKind] = "IndexedColumn";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(name, keyAsName, type, indexConfig) {
		this.name = name;
		this.keyAsName = keyAsName;
		this.type = type;
		this.indexConfig = indexConfig;
	}
	name;
	keyAsName;
	type;
	indexConfig;
};
var PgIntColumnBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgIntColumnBaseBuilder";
	/**
	* Adds an `ALWAYS AS IDENTITY` clause to the column definition.
	* Available for integer column types.
	*/
	generatedAlwaysAsIdentity(sequence) {
		if (sequence) {
			const { name, ...options } = sequence;
			this.config.generatedIdentity = {
				type: "always",
				sequenceName: name,
				sequenceOptions: options
			};
		} else this.config.generatedIdentity = { type: "always" };
		this.config.hasDefault = true;
		this.config.notNull = true;
		return this;
	}
	/**
	* Adds a `BY DEFAULT AS IDENTITY` clause to the column definition.
	* Available for integer column types.
	*/
	generatedByDefaultAsIdentity(sequence) {
		if (sequence) {
			const { name, ...options } = sequence;
			this.config.generatedIdentity = {
				type: "byDefault",
				sequenceName: name,
				sequenceOptions: options
			};
		} else this.config.generatedIdentity = { type: "byDefault" };
		this.config.hasDefault = true;
		this.config.notNull = true;
		return this;
	}
};
var PgBigInt53Builder = class extends PgIntColumnBuilder {
	static [entityKind] = "PgBigInt53Builder";
	constructor(name) {
		super(name, "number int53", "PgBigInt53");
	}
	/** @internal */
	build(table) {
		return new PgBigInt53(table, this.config);
	}
};
var PgBigInt53 = class extends PgColumn {
	static [entityKind] = "PgBigInt53";
	/** @internal */
	codec = "bigint:number";
	getSQLType() {
		return "bigint";
	}
};
var PgBigInt64Builder = class extends PgIntColumnBuilder {
	static [entityKind] = "PgBigInt64Builder";
	constructor(name) {
		super(name, "bigint int64", "PgBigInt64");
	}
	/** @internal */
	build(table) {
		return new PgBigInt64(table, this.config);
	}
};
var PgBigInt64 = class extends PgColumn {
	static [entityKind] = "PgBigInt64";
	/** @internal */
	codec = "bigint";
	getSQLType() {
		return "bigint";
	}
};
var PgBigIntStringBuilder = class extends PgIntColumnBuilder {
	static [entityKind] = "PgBigIntStringBuilder";
	constructor(name) {
		super(name, "string int64", "PgBigIntString");
	}
	/** @internal */
	build(table) {
		return new PgBigIntString(table, this.config);
	}
};
var PgBigIntString = class extends PgColumn {
	static [entityKind] = "PgBigIntString";
	/** @internal */
	codec = "bigint:string";
	getSQLType() {
		return "bigint";
	}
};
function bigint(a, b) {
	const { name, config } = getColumnNameAndConfig(a, b);
	if (config.mode === "number") return new PgBigInt53Builder(name);
	if (config.mode === "string") return new PgBigIntStringBuilder(name);
	return new PgBigInt64Builder(name);
}
var PgBigSerial53Builder = class extends PgColumnBuilder {
	static [entityKind] = "PgBigSerial53Builder";
	constructor(name) {
		super(name, "number int53", "PgBigSerial53");
		this.config.hasDefault = true;
		this.config.notNull = true;
	}
	/** @internal */
	build(table) {
		return new PgBigSerial53(table, this.config);
	}
};
var PgBigSerial53 = class extends PgColumn {
	static [entityKind] = "PgBigSerial53";
	/** @internal */
	codec = "bigserial:number";
	getSQLType() {
		return "bigserial";
	}
};
var PgBigSerial64Builder = class extends PgColumnBuilder {
	static [entityKind] = "PgBigSerial64Builder";
	constructor(name) {
		super(name, "bigint int64", "PgBigSerial64");
		this.config.hasDefault = true;
		this.config.notNull = true;
	}
	/** @internal */
	build(table) {
		return new PgBigSerial64(table, this.config);
	}
};
var PgBigSerial64 = class extends PgColumn {
	static [entityKind] = "PgBigSerial64";
	/** @internal */
	codec = "bigserial";
	getSQLType() {
		return "bigserial";
	}
};
function bigserial(a, b) {
	const { name, config } = getColumnNameAndConfig(a, b);
	if (config.mode === "number") return new PgBigSerial53Builder(name);
	return new PgBigSerial64Builder(name);
}
var PgBooleanBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgBooleanBuilder";
	constructor(name) {
		super(name, "boolean", "PgBoolean");
	}
	/** @internal */
	build(table) {
		return new PgBoolean(table, this.config);
	}
};
var PgBoolean = class extends PgColumn {
	static [entityKind] = "PgBoolean";
	/** @internal */
	codec = "bool";
	getSQLType() {
		return "boolean";
	}
};
function boolean(name) {
	return new PgBooleanBuilder(name ?? "");
}
var PgByteaBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgByteaBuilder";
	constructor(name) {
		super(name, "object buffer", "PgBytea");
	}
	/** @internal */
	build(table) {
		return new PgBytea(table, this.config);
	}
};
var PgBytea = class extends PgColumn {
	static [entityKind] = "PgBytea";
	/** @internal */
	codec = "bytea";
	getSQLType() {
		return "bytea";
	}
};
function bytea(name) {
	return new PgByteaBuilder(name ?? "");
}
var PgCharBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgCharBuilder";
	constructor(name, config) {
		super(name, config.enum?.length ? "string enum" : "string", "PgChar");
		this.config.length = config.length ?? 1;
		this.config.setLength = config.length !== void 0;
		this.config.enumValues = config.enum;
	}
	/** @internal */
	build(table) {
		return new PgChar(table, this.config);
	}
};
var PgChar = class extends PgColumn {
	static [entityKind] = "PgChar";
	/** @internal */
	codec = "char";
	enumValues;
	setLength;
	constructor(table, config) {
		super(table, config);
		this.enumValues = config.enumValues;
		this.setLength = config.setLength;
	}
	getSQLType() {
		return this.setLength ? `char(${this.length})` : `char`;
	}
};
function char(a, b = {}) {
	const { name, config } = getColumnNameAndConfig(a, b);
	return new PgCharBuilder(name, config);
}
var PgCidrBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgCidrBuilder";
	constructor(name) {
		super(name, "string cidr", "PgCidr");
	}
	/** @internal */
	build(table) {
		return new PgCidr(table, this.config);
	}
};
var PgCidr = class extends PgColumn {
	static [entityKind] = "PgCidr";
	/** @internal */
	codec = "cidr";
	getSQLType() {
		return "cidr";
	}
};
function cidr(name) {
	return new PgCidrBuilder(name ?? "");
}
const DEFAULT_DELIM = ",";
function parsePgArrayValue(arrayString, startFrom, inQuotes, delim) {
	for (let i = startFrom; i < arrayString.length; i++) {
		const char = arrayString[i];
		if (char === "\\") {
			i++;
			continue;
		}
		if (char === "\"") return [arrayString.slice(startFrom, i).replace(/\\(.)/g, "$1"), i + 1];
		if (inQuotes) continue;
		if (char === delim || char === "}") return [arrayString.slice(startFrom, i).replace(/\\(.)/g, "$1"), i];
	}
	return [arrayString.slice(startFrom).replace(/\\(.)/g, "$1"), arrayString.length];
}
function parsePgNestedArray(arrayString, startFrom = 0, delim = DEFAULT_DELIM) {
	const result = [];
	let i = startFrom;
	let lastCharIsDelim = false;
	while (i < arrayString.length) {
		const char = arrayString[i];
		if (char === delim) {
			if (lastCharIsDelim || i === startFrom) result.push("");
			lastCharIsDelim = true;
			i++;
			continue;
		}
		lastCharIsDelim = false;
		if (char === "\\") {
			i += 2;
			continue;
		}
		if (char === "\"") {
			const [value, startFrom] = parsePgArrayValue(arrayString, i + 1, true, delim);
			result.push(value);
			i = startFrom;
			continue;
		}
		if (char === "}") return [result, i + 1];
		if (char === "{") {
			const [value, startFrom] = parsePgNestedArray(arrayString, i + 1, delim);
			result.push(value);
			i = startFrom;
			continue;
		}
		const [value, newStartFrom] = parsePgArrayValue(arrayString, i, false, delim);
		result.push(value === "NULL" ? null : value);
		i = newStartFrom;
	}
	return [result, i];
}
function parsePgArray(arrayString, delim = DEFAULT_DELIM) {
	const [result] = parsePgNestedArray(arrayString, 1, delim);
	return result;
}
function buildPgArray(array, delim) {
	return `{${array.map((item) => {
		if (Array.isArray(item)) return buildPgArray(item, delim);
		if (typeof item === "string") return `"${item.replace(/\\/g, "\\\\").replace(/"/g, "\\\"")}"`;
		return `${item}`;
	}).join(delim)}}`;
}
function makePgArray(array, delim = DEFAULT_DELIM) {
	return buildPgArray(array, delim);
}
function hexToBytes(hex) {
	const bytes = [];
	for (let c = 0; c < hex.length; c += 2) bytes.push(Number.parseInt(hex.slice(c, c + 2), 16));
	return new Uint8Array(bytes);
}
function bytesToFloat64(bytes, offset) {
	const view = /* @__PURE__ */ new DataView(/* @__PURE__ */ new ArrayBuffer(8));
	for (let i = 0; i < 8; i++) view.setUint8(i, bytes[offset + i]);
	return view.getFloat64(0, true);
}
function parseEWKB(hex) {
	const bytes = hexToBytes(hex);
	let offset = 0;
	const byteOrder = bytes[offset];
	offset += 1;
	const view = new DataView(bytes.buffer);
	const geomType = view.getUint32(offset, byteOrder === 1);
	offset += 4;
	let srid;
	if (geomType & 536870912) {
		srid = view.getUint32(offset, byteOrder === 1);
		offset += 4;
	}
	if ((geomType & 65535) === 1) {
		const x = bytesToFloat64(bytes, offset);
		offset += 8;
		const y = bytesToFloat64(bytes, offset);
		offset += 8;
		return {
			srid,
			point: [x, y]
		};
	}
	throw new Error("Unsupported geometry type");
}
const noopCodecs = {};
const noCodecs = {
	castInJson: void 0,
	castParam: void 0,
	normalize: void 0,
	normalizeInJson: void 0,
	normalizeParam: void 0
};
const arrayToItemTypeCodecNameMap = {
	castInJson: "castInJson",
	castArrayInJson: "castInJson",
	castParam: "castParam",
	castArrayParam: "castParam",
	normalize: "normalize",
	normalizeArray: "normalize",
	normalizeInJson: "normalizeInJson",
	normalizeArrayInJson: "normalizeInJson",
	normalizeParam: "normalizeParam",
	normalizeParamArray: "normalizeParam"
};
var CodecsCollection = class {
	resolveTypes;
	codecs;
	static [entityKind] = "CodecsCollection";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(resolveTypes, codecs = noopCodecs) {
		this.resolveTypes = resolveTypes;
		this.codecs = codecs;
	}
	itemCodecsCache = /* @__PURE__ */ new Map();
	arrayCodecsCache = /* @__PURE__ */ new Map();
	/** @internal */
	codecsOf(column, override) {
		const sqlType = override ?? column.codec;
		if (!sqlType) return noCodecs;
		const isArray = !!column.dimensions;
		const cache = isArray ? this.arrayCodecsCache : this.itemCodecsCache;
		let resolved = cache.get(sqlType);
		if (resolved === void 0) {
			const codec = this.codecs[sqlType];
			resolved = codec ? isArray ? {
				castInJson: codec.castArrayInJson,
				castParam: codec.castArrayParam,
				normalize: codec.normalizeArray,
				normalizeInJson: codec.normalizeArrayInJson,
				normalizeParam: codec.normalizeParamArray
			} : {
				castInJson: codec.castInJson,
				castParam: codec.castParam,
				normalize: codec.normalize,
				normalizeInJson: codec.normalizeInJson,
				normalizeParam: codec.normalizeParam
			} : noCodecs;
			cache.set(sqlType, resolved);
		}
		return resolved;
	}
	get(column, type, override) {
		return this.codecsOf(column, override)[arrayToItemTypeCodecNameMap[type]];
	}
	apply(column, type, value, override) {
		const codecType = arrayToItemTypeCodecNameMap[type];
		const codec = this.codecsOf(column, override)[codecType];
		if (!codec) return value;
		if (codecType === "castParam") return codec(value, column, column.dimensions);
		return codec(value, column.dimensions);
	}
};
function refineCodecs(source, extension = {}) {
	const keys = (/* @__PURE__ */ new Set([...Object.keys(source), ...Object.keys(extension)])).values();
	const result = {};
	for (const k of keys) {
		if (!(k in extension)) {
			result[k] = source[k] ? { ...source[k] } : void 0;
			continue;
		}
		if (!(k in source) || extension[k] === void 0) {
			result[k] = extension[k] ? { ...extension[k] } : void 0;
			continue;
		}
		const innerKeys = (/* @__PURE__ */ new Set([...Object.keys(extension[k]), ...Object.keys(source[k] ?? {})])).values();
		result[k] = {};
		for (const ik of innerKeys) result[k][ik] = ik in extension[k] ? extension[k][ik] : source[k]?.[ik];
	}
	return result;
}
const temporalTextRe = /^(\d{4,})-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d):(\d\d)(?:\.(\d+))?)?(?:([+-])(\d\d)(?::(\d\d))?(?::(\d\d))?)?( BC)?$/;
const parseTemporalText = (v) => {
	const m = temporalTextRe.exec(v);
	if (m === null) {
		if (v === "infinity" || v === "-infinity") return /* @__PURE__ */ new Date(NaN);
		throw new DrizzleError({ message: `Unable to decode date/time value "${v}": only ISO output is supported, set the session's \`DateStyle\` to \`ISO\`` });
	}
	const year = m[12] === void 0 ? +m[1] : 1 - +m[1];
	const fraction = m[7];
	const ms = fraction === void 0 ? 0 : +(fraction.length >= 3 ? fraction.slice(0, 3) : fraction.padEnd(3, "0"));
	const timeless = m[4] === void 0;
	const sign = m[8] === "-" ? -1 : 1;
	const offsetH = m[8] === void 0 ? 0 : sign * +m[9];
	const offsetM = m[10] === void 0 ? 0 : sign * +m[10];
	const offsetS = m[11] === void 0 ? 0 : sign * +m[11];
	const shift = year >= 0 && year <= 99 ? 400 : 0;
	const time = Date.UTC(year + shift, +m[2] - 1, +m[3], (timeless ? 0 : +m[4]) - offsetH, (timeless ? 0 : +m[5]) - offsetM, (timeless ? 0 : +m[6]) - offsetS, ms);
	return new Date(shift === 0 ? time : time - 146097 * 864e5);
};
const isEngineParsable = (v) => {
	const first = v.charCodeAt(0);
	if (first < 49 || first > 57 || v.charCodeAt(4) !== 45) return false;
	if (v.charCodeAt(v.length - 1) === 67) return false;
	const offsetSign = v.charCodeAt(v.length - 9);
	return offsetSign !== 43 && offsetSign !== 45;
};
const textToDate = (v) => isEngineParsable(v) ? new Date(v) : parseTemporalText(v);
const textToDateWithTz = (v) => isEngineParsable(v) ? /* @__PURE__ */ new Date(v + "+0000") : parseTemporalText(v);
const PG_ALIAS_TO_TYPE_MAP = {
	int2: "smallint",
	integer: "int",
	int4: "int",
	int8: "bigint",
	decimal: "numeric",
	real: "float4",
	double: "float8",
	"double precision": "float8",
	serial2: "smallserial",
	serial4: "serial",
	serial8: "bigserial",
	character: "char",
	"character varying": "varchar",
	"time with time zone": "timetz",
	"time without time zone": "time",
	"timestamp with time zone": "timestamptz",
	"timestamp without time zone": "timestamp",
	boolean: "bool",
	"bit varying": "varbit"
};
function resolvePgTypeAlias(type) {
	return PG_ALIAS_TO_TYPE_MAP[type] ?? type;
}
const unionsTypeTable = {
	smallint: {
		smallint: "smallint",
		int: "int",
		bigint: "bigint:number",
		"bigint:number": "bigint:number",
		"bigint:string": "bigint:number",
		numeric: "numeric:number",
		"numeric:number": "numeric:number",
		"numeric:bigint": "numeric:number",
		float4: "float4",
		float8: "float8",
		smallserial: "smallint",
		serial: "int",
		bigserial: "bigint:number",
		"bigserial:number": "bigint:number",
		oid: "oid",
		regproc: "regproc",
		regprocedure: "regprocedure",
		regoper: "regoper",
		regoperator: "regoperator",
		regclass: "regclass",
		regtype: "regtype",
		regrole: "regrole",
		regnamespace: "regnamespace",
		regconfig: "regconfig",
		regdictionary: "regdictionary"
	},
	int: {
		smallint: "int",
		int: "int",
		bigint: "bigint:number",
		"bigint:number": "bigint:number",
		"bigint:string": "bigint:number",
		numeric: "numeric:number",
		"numeric:number": "numeric:number",
		"numeric:bigint": "numeric:number",
		float4: "float4",
		float8: "float8",
		smallserial: "int",
		serial: "int",
		bigserial: "bigint:number",
		"bigserial:number": "bigint:number",
		oid: "oid",
		regproc: "regproc",
		regprocedure: "regprocedure",
		regoper: "regoper",
		regoperator: "regoperator",
		regclass: "regclass",
		regtype: "regtype",
		regrole: "regrole",
		regnamespace: "regnamespace",
		regconfig: "regconfig",
		regdictionary: "regdictionary"
	},
	bigint: {
		smallint: "bigint",
		int: "bigint",
		bigint: "bigint",
		"bigint:number": "bigint",
		"bigint:string": "bigint",
		numeric: "numeric:bigint",
		"numeric:number": "numeric:bigint",
		"numeric:bigint": "numeric:bigint",
		float4: "float4",
		float8: "float8",
		smallserial: "bigint",
		serial: "bigint",
		bigserial: "bigint",
		"bigserial:number": "bigint",
		oid: "oid",
		regproc: "regproc",
		regprocedure: "regprocedure",
		regoper: "regoper",
		regoperator: "regoperator",
		regclass: "regclass",
		regtype: "regtype",
		regrole: "regrole",
		regnamespace: "regnamespace",
		regconfig: "regconfig",
		regdictionary: "regdictionary"
	},
	"bigint:number": {
		smallint: "bigint:number",
		int: "bigint:number",
		bigint: "bigint:number",
		"bigint:number": "bigint:number",
		"bigint:string": "bigint:number",
		numeric: "numeric:number",
		"numeric:number": "numeric:number",
		"numeric:bigint": "numeric:number",
		float4: "float4",
		float8: "float8",
		smallserial: "bigint:number",
		serial: "bigint:number",
		bigserial: "bigint:number",
		"bigserial:number": "bigint:number",
		oid: "oid",
		regproc: "regproc",
		regprocedure: "regprocedure",
		regoper: "regoper",
		regoperator: "regoperator",
		regclass: "regclass",
		regtype: "regtype",
		regrole: "regrole",
		regnamespace: "regnamespace",
		regconfig: "regconfig",
		regdictionary: "regdictionary"
	},
	"bigint:string": {
		smallint: "bigint:string",
		int: "bigint:string",
		bigint: "bigint:string",
		"bigint:number": "bigint:string",
		"bigint:string": "bigint:string",
		numeric: "numeric",
		"numeric:number": "numeric",
		"numeric:bigint": "numeric",
		float4: "float4",
		float8: "float8",
		smallserial: "bigint:string",
		serial: "bigint:string",
		bigserial: "bigint:string",
		"bigserial:number": "bigint:string",
		oid: "oid",
		regproc: "regproc",
		regprocedure: "regprocedure",
		regoper: "regoper",
		regoperator: "regoperator",
		regclass: "regclass",
		regtype: "regtype",
		regrole: "regrole",
		regnamespace: "regnamespace",
		regconfig: "regconfig",
		regdictionary: "regdictionary"
	},
	numeric: {
		smallint: "numeric",
		int: "numeric",
		bigint: "numeric",
		"bigint:number": "numeric",
		"bigint:string": "numeric",
		numeric: "numeric",
		"numeric:number": "numeric",
		"numeric:bigint": "numeric",
		float4: "float4",
		float8: "float8",
		smallserial: "numeric",
		serial: "numeric",
		bigserial: "numeric",
		"bigserial:number": "numeric"
	},
	"numeric:number": {
		smallint: "numeric:number",
		int: "numeric:number",
		bigint: "numeric:number",
		"bigint:number": "numeric:number",
		"bigint:string": "numeric:number",
		numeric: "numeric:number",
		"numeric:number": "numeric:number",
		"numeric:bigint": "numeric:number",
		float4: "float4",
		float8: "float8",
		smallserial: "numeric:number",
		serial: "numeric:number",
		bigserial: "numeric:number",
		"bigserial:number": "numeric:number"
	},
	"numeric:bigint": {
		smallint: "numeric:bigint",
		int: "numeric:bigint",
		bigint: "numeric:bigint",
		"bigint:number": "numeric:bigint",
		"bigint:string": "numeric:bigint",
		numeric: "numeric:bigint",
		"numeric:number": "numeric:bigint",
		"numeric:bigint": "numeric:bigint",
		float4: "float4",
		float8: "float8",
		smallserial: "numeric:bigint",
		serial: "numeric:bigint",
		bigserial: "numeric:bigint",
		"bigserial:number": "numeric:bigint"
	},
	float4: {
		smallint: "float4",
		int: "float4",
		bigint: "float4",
		"bigint:number": "float4",
		"bigint:string": "float4",
		numeric: "float4",
		"numeric:number": "float4",
		"numeric:bigint": "float4",
		float4: "float4",
		float8: "float8",
		smallserial: "float4",
		serial: "float4",
		bigserial: "float4",
		"bigserial:number": "float4"
	},
	float8: {
		smallint: "float8",
		int: "float8",
		bigint: "float8",
		"bigint:number": "float8",
		"bigint:string": "float8",
		numeric: "float8",
		"numeric:number": "float8",
		"numeric:bigint": "float8",
		float4: "float8",
		float8: "float8",
		smallserial: "float8",
		serial: "float8",
		bigserial: "float8",
		"bigserial:number": "float8"
	},
	money: { money: "money" },
	smallserial: {
		smallint: "smallint",
		int: "int",
		bigint: "bigint:number",
		"bigint:number": "bigint:number",
		"bigint:string": "bigint:number",
		numeric: "numeric:number",
		"numeric:number": "numeric:number",
		"numeric:bigint": "numeric:number",
		float4: "float4",
		float8: "float8",
		smallserial: "smallint",
		serial: "int",
		bigserial: "bigint:number",
		"bigserial:number": "bigint:number",
		oid: "oid",
		regproc: "regproc",
		regprocedure: "regprocedure",
		regoper: "regoper",
		regoperator: "regoperator",
		regclass: "regclass",
		regtype: "regtype",
		regrole: "regrole",
		regnamespace: "regnamespace",
		regconfig: "regconfig",
		regdictionary: "regdictionary"
	},
	serial: {
		smallint: "int",
		int: "int",
		bigint: "bigint:number",
		"bigint:number": "bigint:number",
		"bigint:string": "bigint:number",
		numeric: "numeric:number",
		"numeric:number": "numeric:number",
		"numeric:bigint": "numeric:number",
		float4: "float4",
		float8: "float8",
		smallserial: "int",
		serial: "int",
		bigserial: "bigint:number",
		"bigserial:number": "bigint:number",
		oid: "oid",
		regproc: "regproc",
		regprocedure: "regprocedure",
		regoper: "regoper",
		regoperator: "regoperator",
		regclass: "regclass",
		regtype: "regtype",
		regrole: "regrole",
		regnamespace: "regnamespace",
		regconfig: "regconfig",
		regdictionary: "regdictionary"
	},
	bigserial: {
		smallint: "bigint",
		int: "bigint",
		bigint: "bigint",
		"bigint:number": "bigint",
		"bigint:string": "bigint",
		numeric: "numeric:bigint",
		"numeric:number": "numeric:bigint",
		"numeric:bigint": "numeric:bigint",
		float4: "float4",
		float8: "float8",
		smallserial: "bigint",
		serial: "bigint",
		bigserial: "bigint",
		"bigserial:number": "bigint",
		oid: "oid",
		regproc: "regproc",
		regprocedure: "regprocedure",
		regoper: "regoper",
		regoperator: "regoperator",
		regclass: "regclass",
		regtype: "regtype",
		regrole: "regrole",
		regnamespace: "regnamespace",
		regconfig: "regconfig",
		regdictionary: "regdictionary"
	},
	"bigserial:number": {
		smallint: "bigint:number",
		int: "bigint:number",
		bigint: "bigint:number",
		"bigint:number": "bigint:number",
		"bigint:string": "bigint:number",
		numeric: "numeric:number",
		"numeric:number": "numeric:number",
		"numeric:bigint": "numeric:number",
		float4: "float4",
		float8: "float8",
		smallserial: "bigint:number",
		serial: "bigint:number",
		bigserial: "bigint:number",
		"bigserial:number": "bigint:number",
		oid: "oid",
		regproc: "regproc",
		regprocedure: "regprocedure",
		regoper: "regoper",
		regoperator: "regoperator",
		regclass: "regclass",
		regtype: "regtype",
		regrole: "regrole",
		regnamespace: "regnamespace",
		regconfig: "regconfig",
		regdictionary: "regdictionary"
	},
	char: {
		char: "char",
		varchar: "char",
		text: "char"
	},
	varchar: {
		char: "varchar",
		varchar: "varchar",
		text: "varchar"
	},
	text: {
		char: "text",
		varchar: "text",
		text: "text"
	},
	bytea: { bytea: "bytea" },
	date: {
		date: "date",
		"date:string": "date",
		timestamp: "timestamp",
		"timestamp:string": "timestamp",
		timestamptz: "timestamptz",
		"timestamptz:string": "timestamptz"
	},
	"date:string": {
		date: "date:string",
		"date:string": "date:string",
		timestamp: "timestamp:string",
		"timestamp:string": "timestamp:string",
		timestamptz: "timestamptz:string",
		"timestamptz:string": "timestamptz:string"
	},
	time: {
		time: "time",
		timetz: "timetz"
	},
	timetz: {
		time: "timetz",
		timetz: "timetz"
	},
	timestamp: {
		date: "timestamp",
		"date:string": "timestamp",
		timestamp: "timestamp",
		"timestamp:string": "timestamp",
		timestamptz: "timestamptz",
		"timestamptz:string": "timestamptz"
	},
	"timestamp:string": {
		date: "timestamp:string",
		"date:string": "timestamp:string",
		timestamp: "timestamp:string",
		"timestamp:string": "timestamp:string",
		timestamptz: "timestamptz:string",
		"timestamptz:string": "timestamptz:string"
	},
	timestamptz: {
		date: "timestamptz",
		"date:string": "timestamptz",
		timestamp: "timestamptz",
		"timestamp:string": "timestamptz",
		timestamptz: "timestamptz",
		"timestamptz:string": "timestamptz"
	},
	"timestamptz:string": {
		date: "timestamptz:string",
		"date:string": "timestamptz:string",
		timestamp: "timestamptz:string",
		"timestamp:string": "timestamptz:string",
		timestamptz: "timestamptz:string",
		"timestamptz:string": "timestamptz:string"
	},
	interval: {
		interval: "interval",
		"interval:tuple": "interval"
	},
	"interval:tuple": {
		interval: "interval:tuple",
		"interval:tuple": "interval:tuple"
	},
	bool: { bool: "bool" },
	enum: { enum: "enum" },
	point: {
		point: "point",
		"point:tuple": "point"
	},
	"point:tuple": {
		point: "point:tuple",
		"point:tuple": "point:tuple"
	},
	line: {
		line: "line",
		"line:tuple": "line"
	},
	"line:tuple": {
		line: "line:tuple",
		"line:tuple": "line:tuple"
	},
	lseg: { lseg: "lseg" },
	box: { box: "box" },
	path: { path: "path" },
	polygon: { polygon: "polygon" },
	circle: { circle: "circle" },
	cidr: {
		cidr: "cidr",
		inet: "inet"
	},
	inet: {
		cidr: "inet",
		inet: "inet"
	},
	macaddr: {
		macaddr: "macaddr",
		macaddr8: "macaddr"
	},
	macaddr8: {
		macaddr: "macaddr8",
		macaddr8: "macaddr8"
	},
	bit: {
		bit: "bit",
		varbit: "bit"
	},
	varbit: {
		bit: "varbit",
		varbit: "varbit"
	},
	tsvector: { tsvector: "tsvector" },
	tsquery: { tsquery: "tsquery" },
	uuid: { uuid: "uuid" },
	xml: { xml: "xml" },
	json: { json: "json" },
	jsonb: { jsonb: "jsonb" },
	int4range: { int4range: "int4range" },
	int8range: { int8range: "int8range" },
	numrange: { numrange: "numrange" },
	tsrange: { tsrange: "tsrange" },
	tstzrange: { tstzrange: "tstzrange" },
	daterange: { daterange: "daterange" },
	int4multirange: { int4multirange: "int4multirange" },
	int8multirange: { int8multirange: "int8multirange" },
	nummultirange: { nummultirange: "nummultirange" },
	tsmultirange: { tsmultirange: "tsmultirange" },
	tstzmultirange: { tstzmultirange: "tstzmultirange" },
	datemultirange: { datemultirange: "datemultirange" },
	oid: {
		smallint: "oid",
		int: "oid",
		bigint: "oid",
		"bigint:number": "oid",
		"bigint:string": "oid",
		smallserial: "oid",
		serial: "oid",
		bigserial: "oid",
		"bigserial:number": "oid",
		oid: "oid",
		regproc: "oid",
		regprocedure: "oid",
		regoper: "oid",
		regoperator: "oid",
		regclass: "oid",
		regtype: "oid",
		regrole: "oid",
		regnamespace: "oid",
		regconfig: "oid",
		regdictionary: "oid"
	},
	regproc: {
		smallint: "regproc",
		int: "regproc",
		bigint: "regproc",
		"bigint:number": "regproc",
		"bigint:string": "regproc",
		smallserial: "regproc",
		serial: "regproc",
		bigserial: "regproc",
		"bigserial:number": "regproc",
		oid: "regproc",
		regproc: "regproc",
		regprocedure: "regproc"
	},
	regprocedure: {
		smallint: "regprocedure",
		int: "regprocedure",
		bigint: "regprocedure",
		"bigint:number": "regprocedure",
		"bigint:string": "regprocedure",
		smallserial: "regprocedure",
		serial: "regprocedure",
		bigserial: "regprocedure",
		"bigserial:number": "regprocedure",
		oid: "regprocedure",
		regproc: "regprocedure",
		regprocedure: "regprocedure"
	},
	regoper: {
		smallint: "regoper",
		int: "regoper",
		bigint: "regoper",
		"bigint:number": "regoper",
		"bigint:string": "regoper",
		smallserial: "regoper",
		serial: "regoper",
		bigserial: "regoper",
		"bigserial:number": "regoper",
		oid: "regoper",
		regoper: "regoper",
		regoperator: "regoper"
	},
	regoperator: {
		smallint: "regoperator",
		int: "regoperator",
		bigint: "regoperator",
		"bigint:number": "regoperator",
		"bigint:string": "regoperator",
		smallserial: "regoperator",
		serial: "regoperator",
		bigserial: "regoperator",
		"bigserial:number": "regoperator",
		oid: "regoperator",
		regoper: "regoperator",
		regoperator: "regoperator"
	},
	regclass: {
		smallint: "regclass",
		int: "regclass",
		bigint: "regclass",
		"bigint:number": "regclass",
		"bigint:string": "regclass",
		smallserial: "regclass",
		serial: "regclass",
		bigserial: "regclass",
		"bigserial:number": "regclass",
		oid: "regclass",
		regclass: "regclass"
	},
	regtype: {
		smallint: "regtype",
		int: "regtype",
		bigint: "regtype",
		"bigint:number": "regtype",
		"bigint:string": "regtype",
		smallserial: "regtype",
		serial: "regtype",
		bigserial: "regtype",
		"bigserial:number": "regtype",
		oid: "regtype",
		regtype: "regtype"
	},
	regrole: {
		smallint: "regrole",
		int: "regrole",
		bigint: "regrole",
		"bigint:number": "regrole",
		"bigint:string": "regrole",
		smallserial: "regrole",
		serial: "regrole",
		bigserial: "regrole",
		"bigserial:number": "regrole",
		oid: "regrole",
		regrole: "regrole"
	},
	regnamespace: {
		smallint: "regnamespace",
		int: "regnamespace",
		bigint: "regnamespace",
		"bigint:number": "regnamespace",
		"bigint:string": "regnamespace",
		smallserial: "regnamespace",
		serial: "regnamespace",
		bigserial: "regnamespace",
		"bigserial:number": "regnamespace",
		oid: "regnamespace",
		regnamespace: "regnamespace"
	},
	regconfig: {
		smallint: "regconfig",
		int: "regconfig",
		bigint: "regconfig",
		"bigint:number": "regconfig",
		"bigint:string": "regconfig",
		smallserial: "regconfig",
		serial: "regconfig",
		bigserial: "regconfig",
		"bigserial:number": "regconfig",
		oid: "regconfig",
		regconfig: "regconfig"
	},
	regdictionary: {
		smallint: "regdictionary",
		int: "regdictionary",
		bigint: "regdictionary",
		"bigint:number": "regdictionary",
		"bigint:string": "regdictionary",
		smallserial: "regdictionary",
		serial: "regdictionary",
		bigserial: "regdictionary",
		"bigserial:number": "regdictionary",
		oid: "regdictionary",
		regdictionary: "regdictionary"
	}
};
const castToText = (name) => sql`${name}::text`;
const castToTextArr = (name, arrayDimensions) => sql`${name}::text${sql.raw("[]".repeat(arrayDimensions))}`;
const arrayCompatNormalize = (normalize) => {
	const loop = (value, arrayDimensions) => {
		if (value === null) return value;
		const innerDimensions = arrayDimensions - 1;
		if (arrayDimensions > 1) for (let i = 0; i < value.length; ++i) loop(value[i], innerDimensions);
		else for (let i = 0; i < value.length; ++i) value[i] = value[i] === null ? null : normalize(value[i]);
		return value;
	};
	return loop;
};
/** Doesn't mutate original data - used for insertions */
const arrayCompatNormalizeInput = (normalize, transformToPgArray = false) => {
	const loop = (value, arrayDimensions) => {
		const innerDimensions = arrayDimensions - 1;
		const out = new Array(value.length);
		if (arrayDimensions > 1) for (let i = 0; i < value.length; ++i) out[i] = loop(value[i], innerDimensions);
		else for (let i = 0; i < value.length; ++i) {
			const element = value[i];
			out[i] = element === null ? null : normalize(element);
		}
		return out;
	};
	return transformToPgArray ? (v, d) => makePgArray(loop(v, d)) : loop;
};
const parsePgArrayAndNormalize = (normalize, delim) => {
	const codec = arrayCompatNormalize(normalize);
	return (value, arrayDimensions) => codec(parsePgArray(value, delim), arrayDimensions);
};
const makeGeometryArray = (value) => makePgArray(value, ":");
const makeBoxArray = (value) => makePgArray(value, ";");
const parseLineTuple = (v) => {
	const [a, b, c] = v.slice(1, -1).split(",");
	return [
		Number.parseFloat(a),
		Number.parseFloat(b),
		Number.parseFloat(c)
	];
};
const parseLineABC = (v) => {
	const [a, b, c] = v.slice(1, -1).split(",");
	return {
		a: Number.parseFloat(a),
		b: Number.parseFloat(b),
		c: Number.parseFloat(c)
	};
};
const parsePointTuple = (v) => {
	const [x, y] = v.slice(1, -1).split(",");
	return [Number.parseFloat(x), Number.parseFloat(y)];
};
const parsePointXY = (v) => {
	const [x, y] = v.slice(1, -1).split(",");
	return {
		x: Number.parseFloat(x),
		y: Number.parseFloat(y)
	};
};
const parseGeometryTuple = (v) => parseEWKB(v).point;
const parseGeometryXY = (v) => {
	const parsed = parseEWKB(v);
	return {
		x: parsed.point[0],
		y: parsed.point[1]
	};
};
/** `date`, `timestamptz` array literal (`{2026-10-03,...}`) to `Date[]` */
const textToDatePgArray = parsePgArrayAndNormalize(textToDate);
/** `timestamp` array literal to `Date[]`, values read as UTC */
const textToDateWithTzPgArray = parsePgArrayAndNormalize(textToDateWithTz);
/** Array literal to `string[]` */
const parsePgArrayOfStrings = (v) => parsePgArray(v);
const pgRawTextOids = /* @__PURE__ */ new Set([
	1231,
	1082,
	1182,
	1114,
	1115,
	1184,
	1185,
	1186,
	1187
]);
const parseJsonArrayAndNormalize = (normalize) => {
	const codec = arrayCompatNormalize(normalize);
	return (v, arrayDimensions) => codec(JSON.parse(v), arrayDimensions);
};
parseJsonArrayAndNormalize(textToDate);
parseJsonArrayAndNormalize(textToDateWithTz);
const parsePgVector = (v) => {
	const body = v.slice(1, -1);
	if (body.length === 0) return [];
	return body.split(",").map(Number.parseFloat);
};
const byteaFromPgHex = (v) => Buffer.from(v.slice(2), "hex");
const genericPgCodecs = {
	bytea: {
		normalizeInJson: byteaFromPgHex,
		normalizeArrayInJson: arrayCompatNormalize(byteaFromPgHex)
	},
	bigint: {
		castInJson: castToText,
		castArrayInJson: castToTextArr,
		normalizeInJson: BigInt,
		normalizeArrayInJson: arrayCompatNormalize(BigInt)
	},
	"bigint:number": {
		castInJson: castToText,
		castArrayInJson: castToTextArr,
		normalizeInJson: Number,
		normalizeArrayInJson: arrayCompatNormalize(Number)
	},
	"bigint:string": {
		castInJson: castToText,
		castArrayInJson: castToTextArr
	},
	bigserial: {
		castInJson: castToText,
		castArrayInJson: castToTextArr,
		normalizeInJson: BigInt,
		normalizeArrayInJson: arrayCompatNormalize(BigInt)
	},
	"bigserial:number": {
		castInJson: castToText,
		castArrayInJson: castToTextArr,
		normalizeInJson: Number,
		normalizeArrayInJson: arrayCompatNormalize(Number)
	},
	date: {
		normalizeInJson: textToDate,
		normalizeArrayInJson: arrayCompatNormalize(textToDate)
	},
	"date:string": {},
	"geometry(point)": {
		castInJson: castToText,
		castArrayInJson: castToTextArr,
		normalizeInJson: parseGeometryXY,
		normalizeArrayInJson: arrayCompatNormalize(parseGeometryXY)
	},
	"geometry(point):tuple": {
		castInJson: castToText,
		castArrayInJson: castToTextArr,
		normalizeInJson: parseGeometryTuple,
		normalizeArrayInJson: arrayCompatNormalize(parseGeometryTuple)
	},
	interval: { castArrayInJson: castToTextArr },
	line: {
		castInJson: castToText,
		castArrayInJson: castToTextArr,
		normalizeInJson: parseLineABC,
		normalizeArrayInJson: arrayCompatNormalize(parseLineABC)
	},
	"line:tuple": {
		castInJson: castToText,
		castArrayInJson: castToTextArr,
		normalizeInJson: parseLineTuple,
		normalizeArrayInJson: arrayCompatNormalize(parseLineTuple)
	},
	numeric: {
		castInJson: castToText,
		castArrayInJson: castToTextArr
	},
	"numeric:number": {
		castInJson: castToText,
		castArrayInJson: castToTextArr,
		normalizeInJson: Number,
		normalizeArrayInJson: arrayCompatNormalize(Number)
	},
	"numeric:bigint": {
		castInJson: castToText,
		castArrayInJson: castToTextArr,
		normalizeInJson: BigInt,
		normalizeArrayInJson: arrayCompatNormalize(BigInt)
	},
	point: {
		castInJson: castToText,
		castArrayInJson: castToTextArr,
		normalizeInJson: parsePointXY,
		normalizeArrayInJson: arrayCompatNormalize(parsePointXY)
	},
	"point:tuple": {
		castInJson: castToText,
		castArrayInJson: castToTextArr,
		normalizeInJson: parsePointTuple,
		normalizeArrayInJson: arrayCompatNormalize(parsePointTuple)
	},
	timestamp: {
		normalizeInJson: textToDateWithTz,
		normalizeArrayInJson: arrayCompatNormalize(textToDateWithTz)
	},
	timestamptz: {
		normalizeInJson: textToDate,
		normalizeArrayInJson: arrayCompatNormalize(textToDate)
	},
	"timestamp:string": {
		castInJson: castToText,
		castArrayInJson: castToTextArr
	},
	"timestamptz:string": {
		castInJson: castToText,
		castArrayInJson: castToTextArr
	},
	halfvec: {
		normalizeInJson: parsePgVector,
		normalizeArrayInJson: arrayCompatNormalize(parsePgVector)
	},
	vector: {
		normalizeInJson: parsePgVector,
		normalizeArrayInJson: arrayCompatNormalize(parsePgVector)
	}
};
const refineGenericPgCodecs = (extension) => refineCodecs(genericPgCodecs, extension);
var PgCustomColumnBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgCustomColumnBuilder";
	constructor(name, fieldConfig, customTypeParams) {
		super(name, "custom", "PgCustomColumn");
		this.config.fieldConfig = fieldConfig;
		this.config.customTypeParams = customTypeParams;
	}
	/** @internal */
	build(table) {
		return new PgCustomColumn(table, this.config);
	}
};
var PgCustomColumn = class extends PgColumn {
	static [entityKind] = "PgCustomColumn";
	/** @internal */
	codec;
	sqlName;
	mapFromJsonValue;
	jsonSelectIdentifier;
	constructor(table, config) {
		super(table, config);
		this.sqlName = config.customTypeParams.dataType(config.fieldConfig);
		this.mapToDriverValue = config.customTypeParams.toDriver ?? this.mapToDriverValue;
		this.mapFromDriverValue = config.customTypeParams.fromDriver ?? this.mapFromDriverValue;
		this.mapFromJsonValue = config.customTypeParams.fromJson;
		this.jsonSelectIdentifier = config.customTypeParams.forJsonSelect;
		const cfgCodec = typeof config.customTypeParams.codec === "string" || typeof config.customTypeParams.codec === "undefined" ? config.customTypeParams.codec : config.customTypeParams.codec(config.fieldConfig);
		this.codec = typeof cfgCodec === "string" ? resolvePgTypeAlias(cfgCodec) : void 0;
		if (this.dimensions && config.customTypeParams.fromJson) this.mapFromJsonValue = (value) => {
			if (value === null) return value;
			const arr = typeof value === "string" ? parsePgArray(value) : value;
			return this.mapJsonArrayElements(arr, config.customTypeParams.fromJson, this.dimensions);
		};
	}
	/** @internal */
	mapJsonArrayElements(value, mapper, depth) {
		if (depth > 0 && Array.isArray(value)) return value.map((v) => v === null ? null : this.mapJsonArrayElements(v, mapper, depth - 1));
		return mapper(value);
	}
	getSQLType() {
		return this.sqlName;
	}
};
/**
* Custom pg database data type generator
*/
function customType(customTypeParams) {
	return (a, b) => {
		const { name, config } = getColumnNameAndConfig(a, b);
		return new PgCustomColumnBuilder(name, config, customTypeParams);
	};
}
var PgDateColumnBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgDateColumnBaseBuilder";
	/**
	* Adds a `default now()` clause to the column definition.
	* Available for date/time column types.
	*/
	defaultNow() {
		return this.default(sql`now()`);
	}
};
const dateToTimestampText = (value) => {
	const iso = value.toISOString();
	const first = iso.charCodeAt(0);
	if (first === 43) return iso.replace(/^\+0*/, "");
	if (first === 45 || iso.startsWith("0000")) return `${String(1 - value.getUTCFullYear()).padStart(4, "0")}${iso.slice(iso.indexOf("-", 1))} BC`;
	return iso;
};
var PgDateBuilder = class extends PgDateColumnBuilder {
	static [entityKind] = "PgDateBuilder";
	constructor(name) {
		super(name, "object date", "PgDate");
	}
	/** @internal */
	build(table) {
		return new PgDate(table, this.config);
	}
};
var PgDate = class extends PgColumn {
	static [entityKind] = "PgDate";
	/** @internal */
	codec = "date";
	getSQLType() {
		return "date";
	}
	mapToDriverValue = function(value) {
		if (typeof value === "string") return value;
		return dateToTimestampText(value);
	};
};
var PgDateStringBuilder = class extends PgDateColumnBuilder {
	static [entityKind] = "PgDateStringBuilder";
	constructor(name) {
		super(name, "string date", "PgDateString");
	}
	/** @internal */
	build(table) {
		return new PgDateString(table, this.config);
	}
};
var PgDateString = class extends PgColumn {
	static [entityKind] = "PgDateString";
	/** @internal */
	codec = "date:string";
	getSQLType() {
		return "date";
	}
	mapToDriverValue = (value) => {
		if (typeof value === "string") return value;
		return dateToTimestampText(value);
	};
};
function date(a, b) {
	const { name, config } = getColumnNameAndConfig(a, b);
	if (config?.mode === "date") return new PgDateBuilder(name);
	return new PgDateStringBuilder(name);
}
var PgDoublePrecisionBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgDoublePrecisionBuilder";
	constructor(name) {
		super(name, "number double", "PgDoublePrecision");
	}
	/** @internal */
	build(table) {
		return new PgDoublePrecision(table, this.config);
	}
};
var PgDoublePrecision = class extends PgColumn {
	static [entityKind] = "PgDoublePrecision";
	/** @internal */
	codec = "float8";
	getSQLType() {
		return "double precision";
	}
};
function doublePrecision(name) {
	return new PgDoublePrecisionBuilder(name ?? "");
}
var PgInetBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgInetBuilder";
	constructor(name) {
		super(name, "string inet", "PgInet");
	}
	/** @internal */
	build(table) {
		return new PgInet(table, this.config);
	}
};
var PgInet = class extends PgColumn {
	static [entityKind] = "PgInet";
	/** @internal */
	codec = "inet";
	getSQLType() {
		return "inet";
	}
};
function inet(name) {
	return new PgInetBuilder(name ?? "");
}
var PgIntegerBuilder = class extends PgIntColumnBuilder {
	static [entityKind] = "PgIntegerBuilder";
	constructor(name) {
		super(name, "number int32", "PgInteger");
	}
	/** @internal */
	build(table) {
		return new PgInteger(table, this.config);
	}
};
var PgInteger = class extends PgColumn {
	static [entityKind] = "PgInteger";
	/** @internal */
	codec = "int";
	getSQLType() {
		return "integer";
	}
};
function integer(name) {
	return new PgIntegerBuilder(name ?? "");
}
var PgIntervalBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgIntervalBuilder";
	constructor(name, intervalConfig) {
		super(name, "string interval", "PgInterval");
		this.config.intervalConfig = intervalConfig;
	}
	/** @internal */
	build(table) {
		return new PgInterval(table, this.config);
	}
};
var PgInterval = class extends PgColumn {
	static [entityKind] = "PgInterval";
	/** @internal */
	codec = "interval";
	fields;
	precision;
	constructor(table, config) {
		super(table, config);
		this.fields = config.intervalConfig.fields;
		this.precision = config.intervalConfig.precision;
	}
	getSQLType() {
		return `interval${this.fields ? ` ${this.fields}` : ""}${this.precision ? `(${this.precision})` : ""}`;
	}
};
function interval(a, b = {}) {
	const { name, config } = getColumnNameAndConfig(a, b);
	return new PgIntervalBuilder(name, config);
}
var PgJsonBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgJsonBuilder";
	constructor(name) {
		super(name, "object json", "PgJson");
	}
	/** @internal */
	build(table) {
		return new PgJson(table, this.config);
	}
};
var PgJson = class extends PgColumn {
	static [entityKind] = "PgJson";
	/** @internal */
	codec = "json";
	constructor(table, config) {
		super(table, config);
	}
	getSQLType() {
		return "json";
	}
};
function json(name) {
	return new PgJsonBuilder(name ?? "");
}
var PgJsonbBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgJsonbBuilder";
	constructor(name) {
		super(name, "object json", "PgJsonb");
	}
	/** @internal */
	build(table) {
		return new PgJsonb(table, this.config);
	}
};
var PgJsonb = class extends PgColumn {
	static [entityKind] = "PgJsonb";
	/** @internal */
	codec = "jsonb";
	constructor(table, config) {
		super(table, config);
	}
	getSQLType() {
		return "jsonb";
	}
};
function jsonb(name) {
	return new PgJsonbBuilder(name ?? "");
}
var PgLineBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgLineBuilder";
	constructor(name) {
		super(name, "array line", "PgLine");
	}
	/** @internal */
	build(table) {
		return new PgLineTuple(table, this.config);
	}
};
var PgLineTuple = class extends PgColumn {
	static [entityKind] = "PgLine";
	/** @internal */
	codec = "line:tuple";
	mode = "tuple";
	getSQLType() {
		return "line";
	}
	mapToDriverValue = (value) => {
		return `{${value[0]},${value[1]},${value[2]}}`;
	};
};
var PgLineABCBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgLineABCBuilder";
	constructor(name) {
		super(name, "object line", "PgLineABC");
	}
	/** @internal */
	build(table) {
		return new PgLineABC(table, this.config);
	}
};
var PgLineABC = class extends PgColumn {
	static [entityKind] = "PgLineABC";
	/** @internal */
	codec = "line";
	mode = "abc";
	getSQLType() {
		return "line";
	}
	mapToDriverValue = (value) => {
		return `{${value.a},${value.b},${value.c}}`;
	};
};
function line(a, b) {
	const { name, config } = getColumnNameAndConfig(a, b);
	if (!config?.mode || config.mode === "tuple") return new PgLineBuilder(name);
	return new PgLineABCBuilder(name);
}
var PgMacaddrBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgMacaddrBuilder";
	constructor(name) {
		super(name, "string macaddr", "PgMacaddr");
	}
	/** @internal */
	build(table) {
		return new PgMacaddr(table, this.config);
	}
};
var PgMacaddr = class extends PgColumn {
	static [entityKind] = "PgMacaddr";
	/** @internal */
	codec = "macaddr";
	getSQLType() {
		return "macaddr";
	}
};
function macaddr(name) {
	return new PgMacaddrBuilder(name ?? "");
}
var PgMacaddr8Builder = class extends PgColumnBuilder {
	static [entityKind] = "PgMacaddr8Builder";
	constructor(name) {
		super(name, "string macaddr8", "PgMacaddr8");
	}
	/** @internal */
	build(table) {
		return new PgMacaddr8(table, this.config);
	}
};
var PgMacaddr8 = class extends PgColumn {
	static [entityKind] = "PgMacaddr8";
	/** @internal */
	codec = "macaddr8";
	getSQLType() {
		return "macaddr8";
	}
};
function macaddr8(name) {
	return new PgMacaddr8Builder(name ?? "");
}
var PgNumericBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgNumericBuilder";
	constructor(name, precision, scale) {
		super(name, "string numeric", "PgNumeric");
		this.config.precision = precision;
		this.config.scale = scale;
	}
	/** @internal */
	build(table) {
		return new PgNumeric(table, this.config);
	}
};
var PgNumeric = class extends PgColumn {
	static [entityKind] = "PgNumeric";
	/** @internal */
	codec = "numeric";
	precision;
	scale;
	constructor(table, config) {
		super(table, config);
		this.precision = config.precision;
		this.scale = config.scale;
	}
	getSQLType() {
		if (this.precision !== void 0 && this.scale !== void 0) return `numeric(${this.precision}, ${this.scale})`;
		else if (this.precision === void 0) return "numeric";
		else return `numeric(${this.precision})`;
	}
};
var PgNumericNumberBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgNumericNumberBuilder";
	constructor(name, precision, scale) {
		super(name, "number", "PgNumericNumber");
		this.config.precision = precision;
		this.config.scale = scale;
	}
	/** @internal */
	build(table) {
		return new PgNumericNumber(table, this.config);
	}
};
var PgNumericNumber = class extends PgColumn {
	static [entityKind] = "PgNumericNumber";
	/** @internal */
	codec = "numeric:number";
	precision;
	scale;
	constructor(table, config) {
		super(table, config);
		this.precision = config.precision;
		this.scale = config.scale;
	}
	mapToDriverValue = String;
	getSQLType() {
		if (this.precision !== void 0 && this.scale !== void 0) return `numeric(${this.precision}, ${this.scale})`;
		else if (this.precision === void 0) return "numeric";
		else return `numeric(${this.precision})`;
	}
};
var PgNumericBigIntBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgNumericBigIntBuilder";
	constructor(name, precision, scale) {
		super(name, "bigint int64", "PgNumericBigInt");
		this.config.precision = precision;
		this.config.scale = scale;
	}
	/** @internal */
	build(table) {
		return new PgNumericBigInt(table, this.config);
	}
};
var PgNumericBigInt = class extends PgColumn {
	static [entityKind] = "PgNumericBigInt";
	/** @internal */
	codec = "numeric:bigint";
	precision;
	scale;
	constructor(table, config) {
		super(table, config);
		this.precision = config.precision;
		this.scale = config.scale;
	}
	mapToDriverValue = String;
	getSQLType() {
		if (this.precision !== void 0 && this.scale !== void 0) return `numeric(${this.precision}, ${this.scale})`;
		else if (this.precision === void 0) return "numeric";
		else return `numeric(${this.precision})`;
	}
};
function numeric(a, b) {
	const { name, config } = getColumnNameAndConfig(a, b);
	const mode = config?.mode;
	return mode === "number" ? new PgNumericNumberBuilder(name, config?.precision, config?.scale) : mode === "bigint" ? new PgNumericBigIntBuilder(name, config?.precision, config?.scale) : new PgNumericBuilder(name, config?.precision, config?.scale);
}
const decimal = numeric;
var PgPointTupleBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgPointTupleBuilder";
	constructor(name) {
		super(name, "array point", "PgPointTuple");
	}
	/** @internal */
	build(table) {
		return new PgPointTuple(table, this.config);
	}
};
var PgPointTuple = class extends PgColumn {
	static [entityKind] = "PgPointTuple";
	/** @internal */
	codec = "point:tuple";
	mode = "tuple";
	getSQLType() {
		return "point";
	}
	mapToDriverValue = (value) => {
		return `(${value[0]},${value[1]})`;
	};
};
var PgPointObjectBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgPointObjectBuilder";
	constructor(name) {
		super(name, "object point", "PgPointObject");
	}
	/** @internal */
	build(table) {
		return new PgPointObject(table, this.config);
	}
};
var PgPointObject = class extends PgColumn {
	static [entityKind] = "PgPointObject";
	/** @internal */
	codec = "point";
	mode = "xy";
	getSQLType() {
		return "point";
	}
	mapToDriverValue = (value) => {
		return `(${value.x},${value.y})`;
	};
};
function point(a, b) {
	const { name, config } = getColumnNameAndConfig(a, b);
	if (!config?.mode || config.mode === "tuple") return new PgPointTupleBuilder(name);
	return new PgPointObjectBuilder(name);
}
var PgGeometryBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgGeometryBuilder";
	constructor(name, srid) {
		super(name, "array geometry", "PgGeometry");
		this.config.srid = srid;
	}
	/** @internal */
	build(table) {
		return new PgGeometry(table, this.config);
	}
};
var PgGeometry = class extends PgColumn {
	static [entityKind] = "PgGeometry";
	/** @internal */
	codec = "geometry(point):tuple";
	srid = this.config.srid;
	mode = "tuple";
	getSQLType() {
		return `geometry(point${this.srid === void 0 ? "" : `,${this.srid}`})`;
	}
	mapToDriverValue = (value) => {
		return `point(${value[0]} ${value[1]})`;
	};
};
var PgGeometryObjectBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgGeometryObjectBuilder";
	constructor(name, srid) {
		super(name, "object geometry", "PgGeometryObject");
		this.config.srid = srid;
	}
	/** @internal */
	build(table) {
		return new PgGeometryObject(table, this.config);
	}
};
var PgGeometryObject = class extends PgColumn {
	static [entityKind] = "PgGeometryObject";
	/** @internal */
	codec = "geometry(point)";
	srid = this.config.srid;
	mode = "object";
	getSQLType() {
		return `geometry(point${this.srid === void 0 ? "" : `,${this.srid}`})`;
	}
	mapToDriverValue = (value) => {
		return `point(${value.x} ${value.y})`;
	};
};
function geometry(a, b) {
	const { name, config } = getColumnNameAndConfig(a, b);
	if (!config?.mode || config.mode === "tuple") return new PgGeometryBuilder(name, config?.srid);
	return new PgGeometryObjectBuilder(name, config?.srid);
}
var PgRealBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgRealBuilder";
	constructor(name, length) {
		super(name, "number float", "PgReal");
		this.config.length = length;
	}
	/** @internal */
	build(table) {
		return new PgReal(table, this.config);
	}
};
var PgReal = class extends PgColumn {
	static [entityKind] = "PgReal";
	/** @internal */
	codec = "float4";
	constructor(table, config) {
		super(table, config);
	}
	getSQLType() {
		return "real";
	}
};
function real(name) {
	return new PgRealBuilder(name ?? "");
}
var PgSerialBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgSerialBuilder";
	constructor(name) {
		super(name, "number int32", "PgSerial");
		this.config.hasDefault = true;
		this.config.notNull = true;
	}
	/** @internal */
	build(table) {
		return new PgSerial(table, this.config);
	}
};
var PgSerial = class extends PgColumn {
	static [entityKind] = "PgSerial";
	/** @internal */
	codec = "serial";
	getSQLType() {
		return "serial";
	}
};
function serial(name) {
	return new PgSerialBuilder(name ?? "");
}
var PgSmallIntBuilder = class extends PgIntColumnBuilder {
	static [entityKind] = "PgSmallIntBuilder";
	constructor(name) {
		super(name, "number int16", "PgSmallInt");
	}
	/** @internal */
	build(table) {
		return new PgSmallInt(table, this.config);
	}
};
var PgSmallInt = class extends PgColumn {
	static [entityKind] = "PgSmallInt";
	/** @internal */
	codec = "smallint";
	getSQLType() {
		return "smallint";
	}
};
function smallint(name) {
	return new PgSmallIntBuilder(name ?? "");
}
var PgSmallSerialBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgSmallSerialBuilder";
	constructor(name) {
		super(name, "number int16", "PgSmallSerial");
		this.config.hasDefault = true;
		this.config.notNull = true;
	}
	/** @internal */
	build(table) {
		return new PgSmallSerial(table, this.config);
	}
};
var PgSmallSerial = class extends PgColumn {
	static [entityKind] = "PgSmallSerial";
	/** @internal */
	codec = "smallserial";
	getSQLType() {
		return "smallserial";
	}
};
function smallserial(name) {
	return new PgSmallSerialBuilder(name ?? "");
}
var PgTextBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgTextBuilder";
	constructor(name, config) {
		super(name, config.enum?.length ? "string enum" : "string", "PgText");
		this.config.enumValues = config.enum;
	}
	/** @internal */
	build(table) {
		return new PgText(table, this.config);
	}
};
var PgText = class extends PgColumn {
	static [entityKind] = "PgText";
	enumValues;
	/** @internal */
	codec = "text";
	constructor(table, config) {
		super(table, config);
		this.enumValues = config.enumValues;
	}
	getSQLType() {
		return "text";
	}
};
function text(a, b = {}) {
	const { name, config } = getColumnNameAndConfig(a, b);
	return new PgTextBuilder(name, config);
}
var PgTimeBuilder = class extends PgDateColumnBuilder {
	withTimezone;
	precision;
	static [entityKind] = "PgTimeBuilder";
	constructor(name, withTimezone, precision) {
		super(name, "string time", "PgTime");
		this.withTimezone = withTimezone;
		this.precision = precision;
		this.config.withTimezone = withTimezone;
		this.config.precision = precision;
	}
	/** @internal */
	build(table) {
		return new PgTime(table, this.config);
	}
};
var PgTime = class extends PgColumn {
	static [entityKind] = "PgTime";
	/** @internal */
	codec;
	withTimezone;
	precision;
	constructor(table, config) {
		super(table, config);
		this.withTimezone = config.withTimezone;
		this.precision = config.precision;
		this.codec = this.withTimezone ? "timetz" : "time";
	}
	getSQLType() {
		return `time${this.precision === void 0 ? "" : `(${this.precision})`}${this.withTimezone ? " with time zone" : ""}`;
	}
};
function time(a, b = {}) {
	const { name, config } = getColumnNameAndConfig(a, b);
	return new PgTimeBuilder(name, config.withTimezone ?? false, config.precision);
}
var PgTimestampBuilder = class extends PgDateColumnBuilder {
	static [entityKind] = "PgTimestampBuilder";
	constructor(name, withTimezone, precision) {
		super(name, "object date", "PgTimestamp");
		this.config.withTimezone = withTimezone;
		this.config.precision = precision;
	}
	/** @internal */
	build(table) {
		return new PgTimestamp(table, this.config);
	}
};
var PgTimestamp = class extends PgColumn {
	static [entityKind] = "PgTimestamp";
	/** @internal */
	codec;
	withTimezone;
	precision;
	constructor(table, config) {
		super(table, config);
		this.withTimezone = config.withTimezone;
		this.precision = config.precision;
		this.codec = this.withTimezone ? "timestamptz" : "timestamp";
	}
	getSQLType() {
		return `timestamp${this.precision === void 0 ? "" : ` (${this.precision})`}${this.withTimezone ? " with time zone" : ""}`;
	}
	mapToDriverValue = (value) => {
		if (typeof value === "string") return value;
		return dateToTimestampText(value);
	};
};
var PgTimestampStringBuilder = class extends PgDateColumnBuilder {
	static [entityKind] = "PgTimestampStringBuilder";
	constructor(name, withTimezone, precision) {
		super(name, "string timestamp", "PgTimestampString");
		this.config.withTimezone = withTimezone;
		this.config.precision = precision;
	}
	/** @internal */
	build(table) {
		return new PgTimestampString(table, this.config);
	}
};
var PgTimestampString = class extends PgColumn {
	static [entityKind] = "PgTimestampString";
	/** @internal */
	codec;
	withTimezone;
	precision;
	constructor(table, config) {
		super(table, config);
		this.withTimezone = config.withTimezone;
		this.precision = config.precision;
		this.codec = this.withTimezone ? "timestamptz:string" : "timestamp:string";
	}
	getSQLType() {
		return `timestamp${this.precision === void 0 ? "" : `(${this.precision})`}${this.withTimezone ? " with time zone" : ""}`;
	}
	mapToDriverValue = (value) => {
		if (typeof value === "string") return value;
		return dateToTimestampText(value);
	};
};
function timestamp(a, b = {}) {
	const { name, config } = getColumnNameAndConfig(a, b);
	if (config?.mode === "string") return new PgTimestampStringBuilder(name, config.withTimezone ?? false, config.precision);
	return new PgTimestampBuilder(name, config?.withTimezone ?? false, config?.precision);
}
var PgUUIDBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgUUIDBuilder";
	constructor(name) {
		super(name, "string uuid", "PgUUID");
	}
	/**
	* Adds `default gen_random_uuid()` to the column definition.
	*/
	defaultRandom() {
		return this.default(sql`gen_random_uuid()`);
	}
	/** @internal */
	build(table) {
		return new PgUUID(table, this.config);
	}
};
var PgUUID = class extends PgColumn {
	static [entityKind] = "PgUUID";
	/** @internal */
	codec = "uuid";
	getSQLType() {
		return "uuid";
	}
};
function uuid(name) {
	return new PgUUIDBuilder(name ?? "");
}
var PgVarcharBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgVarcharBuilder";
	constructor(name, config) {
		super(name, config.enum?.length ? "string enum" : "string", "PgVarchar");
		this.config.length = config.length;
		this.config.enumValues = config.enum;
	}
	/** @internal */
	build(table) {
		return new PgVarchar(table, this.config);
	}
};
var PgVarchar = class extends PgColumn {
	static [entityKind] = "PgVarchar";
	/** @internal */
	codec = "varchar";
	enumValues;
	constructor(table, config) {
		super(table, config);
		this.enumValues = config.enumValues;
	}
	getSQLType() {
		return this.length === void 0 ? `varchar` : `varchar(${this.length})`;
	}
};
function varchar(a, b = {}) {
	const { name, config } = getColumnNameAndConfig(a, b);
	return new PgVarcharBuilder(name, config);
}
var PgBinaryVectorBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgBinaryVectorBuilder";
	constructor(name, config) {
		super(name, "string binary", "PgBinaryVector");
		this.config.length = config.dimensions;
		this.config.isLengthExact = true;
	}
	/** @internal */
	build(table) {
		return new PgBinaryVector(table, this.config);
	}
};
var PgBinaryVector = class extends PgColumn {
	static [entityKind] = "PgBinaryVector";
	/** @internal */
	codec = "bit";
	getSQLType() {
		return `bit(${this.length})`;
	}
};
function bit(a, b) {
	const { name, config } = getColumnNameAndConfig(a, b);
	return new PgBinaryVectorBuilder(name, config);
}
var PgHalfVectorBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgHalfVectorBuilder";
	constructor(name, config) {
		super(name, "array halfvector", "PgHalfVector");
		this.config.length = config.dimensions;
		this.config.isLengthExact = true;
	}
	/** @internal */
	build(table) {
		return new PgHalfVector(table, this.config);
	}
};
var PgHalfVector = class extends PgColumn {
	static [entityKind] = "PgHalfVector";
	/** @internal */
	codec = "halfvec";
	getSQLType() {
		return `halfvec(${this.length})`;
	}
	mapToDriverValue = (value) => {
		return JSON.stringify(value);
	};
};
function halfvec(a, b) {
	const { name, config } = getColumnNameAndConfig(a, b);
	return new PgHalfVectorBuilder(name, config);
}
var PgSparseVectorBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgSparseVectorBuilder";
	constructor(name, config) {
		super(name, "string sparsevec", "PgSparseVector");
		this.config.vectorDimensions = config.dimensions;
	}
	/** @internal */
	build(table) {
		return new PgSparseVector(table, this.config);
	}
};
var PgSparseVector = class extends PgColumn {
	static [entityKind] = "PgSparseVector";
	/** @internal */
	codec = "sparsevec";
	vectorDimensions = this.config.vectorDimensions;
	getSQLType() {
		return `sparsevec(${this.vectorDimensions})`;
	}
};
function sparsevec(a, b) {
	const { name, config } = getColumnNameAndConfig(a, b);
	return new PgSparseVectorBuilder(name, config);
}
var PgVectorBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgVectorBuilder";
	constructor(name, config) {
		super(name, "array vector", "PgVector");
		this.config.length = config.dimensions;
		this.config.isLengthExact = true;
	}
	/** @internal */
	build(table) {
		return new PgVector(table, this.config);
	}
};
var PgVector = class extends PgColumn {
	static [entityKind] = "PgVector";
	/** @internal */
	codec = "vector";
	getSQLType() {
		return `vector(${this.length})`;
	}
	mapToDriverValue = (value) => {
		return JSON.stringify(value);
	};
};
function vector(a, b) {
	const { name, config } = getColumnNameAndConfig(a, b);
	return new PgVectorBuilder(name, config);
}
function getPgColumnBuilders() {
	return {
		bigint,
		bigserial,
		bytea,
		boolean,
		char,
		cidr,
		customType,
		date,
		doublePrecision,
		inet,
		integer,
		interval,
		json,
		jsonb,
		line,
		macaddr,
		macaddr8,
		numeric,
		decimal,
		point,
		geometry,
		real,
		serial,
		smallint,
		smallserial,
		text,
		time,
		timestamp,
		uuid,
		varchar,
		bit,
		halfvec,
		sparsevec,
		vector
	};
}
function toSnakeCase(input) {
	return (input.replace(/['\u2019]/g, "").match(/[\d\p{Ll}\p{Lo}]+|[\p{Lu}]+(?![\p{Ll}\p{Lo}])|[\p{Lu}][\d\p{Ll}\p{Lo}]+/gu) ?? []).map((word) => word.toLowerCase()).join("_");
}
function toCamelCase(input) {
	return (input.replace(/['\u2019]/g, "").match(/[\d\p{Ll}\p{Lo}]+|[\p{Lu}]+(?![\p{Ll}\p{Lo}])|[\p{Lu}][\d\p{Ll}\p{Lo}]+/gu) ?? []).reduce((acc, word, i) => {
		return acc + (i === 0 ? word.toLowerCase() : `${word[0].toUpperCase()}${word.slice(1)}`);
	}, "");
}
function getCasingFn(casing) {
	if (casing === "snake_case") return toSnakeCase;
	if (casing === "camelCase") return toCamelCase;
	return (name) => name;
}
/** @internal */
const InlineForeignKeys = Symbol.for("drizzle:PgInlineForeignKeys");
/** @internal */
const EnableRLS = Symbol.for("drizzle:EnableRLS");
var PgTable = class extends Table {
	static [entityKind] = "PgTable";
	/** @internal */
	static Symbol = Object.assign({}, Table.Symbol, {
		InlineForeignKeys,
		EnableRLS
	});
	/**@internal */
	[InlineForeignKeys] = [];
	/** @internal */
	[EnableRLS] = false;
	/** @internal */
	[Table.Symbol.ExtraConfigBuilder] = void 0;
	/** @internal */
	[Table.Symbol.ExtraConfigColumns] = {};
};
/** @internal */
function pgTableWithSchema(name, columns, extraConfig, schema, casing, baseName = name) {
	const casingFn = getCasingFn(casing);
	const rawTable = new PgTable(name, schema, baseName);
	const parsedColumns = typeof columns === "function" ? columns(getPgColumnBuilders()) : columns;
	const builtColumns = Object.fromEntries(Object.entries(parsedColumns).map(([name, colBuilderBase]) => {
		const colBuilder = colBuilderBase;
		colBuilder.setName(name, casingFn);
		const column = colBuilder.build(rawTable).postBuild();
		rawTable[InlineForeignKeys].push(...colBuilder.buildForeignKeys(column, rawTable));
		return [name, column];
	}));
	const builtColumnsForExtraConfig = Object.fromEntries(Object.entries(parsedColumns).map(([name, colBuilderBase]) => {
		const colBuilder = colBuilderBase;
		colBuilder.setName(name, casingFn);
		return [name, colBuilder.buildExtraConfigColumn(rawTable)];
	}));
	const table = Object.assign(rawTable, builtColumns);
	table[Table.Symbol.Columns] = builtColumns;
	table[Table.Symbol.ExtraConfigColumns] = builtColumnsForExtraConfig;
	if (extraConfig) table[PgTable.Symbol.ExtraConfigBuilder] = extraConfig;
	return Object.assign(table, { enableRLS: () => {
		table[PgTable.Symbol.EnableRLS] = true;
		return table;
	} });
}
/** @internal */
function pgTableWithCasing(casing) {
	const pgTableInternal = (name, columns, extraConfig) => {
		return pgTableWithSchema(name, columns, extraConfig, void 0, casing);
	};
	const pgTableWithRLS = (name, columns, extraConfig) => {
		const table = pgTableWithSchema(name, columns, extraConfig, void 0, casing);
		table[EnableRLS] = true;
		return table;
	};
	return Object.assign(pgTableInternal, { withRLS: pgTableWithRLS });
}
const pgTable = pgTableWithCasing(void 0);
function primaryKey(...config) {
	if (config[0].columns) return new PrimaryKeyBuilder(config[0].columns, config[0].name);
	return new PrimaryKeyBuilder(config);
}
var PrimaryKeyBuilder = class {
	static [entityKind] = "PgPrimaryKeyBuilder";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	/** @internal */
	columns;
	/** @internal */
	name;
	constructor(columns, name) {
		this.columns = columns;
		this.name = name;
	}
	/** @internal */
	build(table) {
		return new PrimaryKey(table, this.columns, this.name);
	}
};
var PrimaryKey = class {
	table;
	static [entityKind] = "PgPrimaryKey";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	columns;
	name;
	isNameExplicit;
	constructor(table, columns, name) {
		this.table = table;
		this.columns = columns;
		this.name = name;
		this.isNameExplicit = !!name;
	}
	getName() {
		return this.name ?? `${this.table[PgTable.Symbol.Name]}_${this.columns.map((column) => column.name).join("_")}_pk`;
	}
};
var PgEnumObjectColumnBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgEnumObjectColumnBuilder";
	constructor(name, enumInstance) {
		super(name, "string enum", "PgEnumObjectColumn");
		this.config.enum = enumInstance;
	}
	/** @internal */
	build(table) {
		return new PgEnumObjectColumn(table, this.config);
	}
};
var PgEnumObjectColumn = class extends PgColumn {
	static [entityKind] = "PgEnumObjectColumn";
	/** @internal */
	codec = "enum";
	enum;
	enumValues;
	constructor(table, config) {
		super(table, config);
		this.enum = config.enum;
		this.enumValues = config.enum.enumValues;
	}
	getSQLType() {
		return this.enum.enumName;
	}
};
const isPgEnumSym = Symbol.for("drizzle:isPgEnum");
var PgEnumColumnBuilder = class extends PgColumnBuilder {
	static [entityKind] = "PgEnumColumnBuilder";
	constructor(name, enumInstance) {
		super(name, "string enum", "PgEnumColumn");
		this.config.enum = enumInstance;
	}
	/** @internal */
	build(table) {
		return new PgEnumColumn(table, this.config);
	}
};
var PgEnumColumn = class extends PgColumn {
	static [entityKind] = "PgEnumColumn";
	/** @internal */
	codec = "enum";
	enum;
	enumValues;
	constructor(table, config) {
		super(table, config);
		this.enum = config.enum;
		this.enumValues = config.enum.enumValues;
	}
	getSQLType() {
		return this.enum.enumName;
	}
};
function pgEnum(enumName, input) {
	return Array.isArray(input) ? pgEnumWithSchema(enumName, [...input], void 0) : pgEnumObjectWithSchema(enumName, input, void 0);
}
/** @internal */
function pgEnumWithSchema(enumName, values, schema) {
	const enumInstance = Object.assign((name) => new PgEnumColumnBuilder(name ?? "", enumInstance), {
		enumName,
		enumValues: values,
		schema,
		[isPgEnumSym]: true
	});
	return enumInstance;
}
/** @internal */
function pgEnumObjectWithSchema(enumName, values, schema) {
	const enumInstance = Object.assign((name) => new PgEnumObjectColumnBuilder(name ?? "", enumInstance), {
		enumName,
		enumValues: Object.values(values),
		schema,
		[isPgEnumSym]: true
	});
	return enumInstance;
}
var IndexBuilderOn = class {
	unique;
	name;
	static [entityKind] = "PgIndexBuilderOn";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(unique, name) {
		this.unique = unique;
		this.name = name;
	}
	on(...columns) {
		return new IndexBuilder(columns.map((it) => {
			if (is(it, SQL)) return it;
			if (is(it, ExtraConfigColumn)) {
				const clonedIndexedColumn = new IndexedColumn(it.name, !!it.keyAsName, it.columnType, it.indexConfig);
				it.indexConfig = JSON.parse(JSON.stringify(it.defaultConfig));
				return clonedIndexedColumn;
			}
			it = it;
			return new IndexedColumn(it.name, !!it.keyAsName, it.columnType, {});
		}), this.unique, false, this.name);
	}
	onOnly(...columns) {
		return new IndexBuilder(columns.map((it) => {
			if (is(it, SQL)) return it;
			if (is(it, ExtraConfigColumn)) {
				const clonedIndexedColumn = new IndexedColumn(it.name, !!it.keyAsName, it.columnType, it.indexConfig);
				it.indexConfig = JSON.parse(JSON.stringify(it.defaultConfig));
				return clonedIndexedColumn;
			}
			it = it;
			return new IndexedColumn(it.name, !!it.keyAsName, it.columnType, {});
		}), this.unique, true, this.name);
	}
	/**
	* Specify what index method to use. Choices are `btree`, `hash`, `gist`, `spgist`, `gin`, `brin`, or user-installed access methods like `bloom`. The default method is `btree.
	*
	* If you have the `pg_vector` extension installed in your database, you can use the `hnsw` and `ivfflat` options, which are predefined types.
	*
	* **You can always specify any string you want in the method, in case Drizzle doesn't have it natively in its types**
	*
	* @param method The name of the index method to be used
	* @param columns
	* @returns
	*/
	using(method, ...columns) {
		return new IndexBuilder(columns.map((it) => {
			if (is(it, SQL)) return it;
			if (is(it, ExtraConfigColumn)) {
				const clonedIndexedColumn = new IndexedColumn(it.name, !!it.keyAsName, it.columnType, it.indexConfig);
				it.indexConfig = JSON.parse(JSON.stringify(it.defaultConfig));
				return clonedIndexedColumn;
			}
			it = it;
			return new IndexedColumn(it.name, !!it.keyAsName, it.columnType, {});
		}), this.unique, true, this.name, method);
	}
};
var IndexBuilder = class {
	static [entityKind] = "PgIndexBuilder";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	/** @internal */
	config;
	constructor(columns, unique, only, name, method = "btree") {
		this.config = {
			name,
			columns,
			unique,
			only,
			method
		};
	}
	with(obj) {
		this.config.with = obj;
		return this;
	}
	where(condition) {
		this.config.where = condition;
		return this;
	}
	/** @internal */
	build(table) {
		return new Index(this.config, table);
	}
};
var Index = class {
	static [entityKind] = "PgIndex";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	config;
	isNameExplicit;
	constructor(config, table) {
		this.config = {
			...config,
			table
		};
		this.isNameExplicit = !!config.name;
	}
};
function index(name) {
	return new IndexBuilderOn(false, name);
}
function uniqueIndex(name) {
	return new IndexBuilderOn(true, name);
}
var SelectionProxyHandler = class SelectionProxyHandler {
	static [entityKind] = "SelectionProxyHandler";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	config;
	constructor(config) {
		this.config = { ...config };
	}
	get(subquery, prop, receiver) {
		if (prop === "_") return {
			...subquery["_"],
			selectedFields: new Proxy(subquery._.selectedFields, this)
		};
		if (prop === ViewBaseConfig) return {
			...subquery[ViewBaseConfig],
			selectedFields: new Proxy(subquery[ViewBaseConfig].selectedFields, this)
		};
		if (typeof prop === "symbol") return subquery[prop];
		const sourceKind = chunkKindOf(subquery);
		const value = (isChunk(subquery, sourceKind, chunkKinds.subquery) ? subquery._.selectedFields : isChunk(subquery, sourceKind, chunkKinds.view) ? subquery[ViewBaseConfig].selectedFields : subquery)[prop];
		if (value === void 0 && prop === "getSQL") {
			const target = subquery[prop];
			if (typeof target !== "function") return target;
			return target.bind(receiver ?? subquery);
		}
		const valueKind = chunkKindOf(value);
		if (isChunk(value, valueKind, chunkKinds.aliased)) {
			if (this.config.sqlAliasedBehavior === "sql" && !value.isSelectionField) return value.sql;
			const newValue = value.clone();
			newValue.isSelectionField = true;
			newValue.origin = this.config.alias;
			return newValue;
		}
		if (isChunk(value, valueKind, chunkKinds.sql)) {
			if (this.config.sqlBehavior === "sql") return value;
			throw new Error(`You tried to reference "${prop}" field from a subquery, which is a raw SQL field, but it doesn't have an alias declared. Please add an alias to the field using ".as('alias')" method.`);
		}
		if (isChunk(value, valueKind, chunkKinds.column)) {
			if (this.config.alias) return new Proxy(value, new ColumnTableAliasProxyHandler(new Proxy(value.table, new TableAliasProxyHandler(this.config.alias, this.config.replaceOriginalName ?? false, true)), true));
			return value;
		}
		if (typeof value !== "object" || value === null) return value;
		return new Proxy(value, new SelectionProxyHandler(this.config));
	}
};
var TypedQueryBuilder = class {
	static [entityKind] = "TypedQueryBuilder";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	/** @internal */
	getSelectedFields() {
		return this._.selectedFields;
	}
};
var PgViewBase = class extends View {
	static [entityKind] = "PgViewBase";
};
var PgSelectBuilder = class {
	builder;
	static [entityKind] = "PgSelectBuilder";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	fields;
	session;
	dialect;
	withList = [];
	distinct;
	tagged;
	constructor(config, builder = PgSelectBase) {
		this.builder = builder;
		this.fields = config.fields;
		this.session = config.session;
		this.dialect = config.dialect;
		if (config.withList) this.withList = config.withList;
		this.distinct = config.distinct;
	}
	/**
	* Specify the table, subquery, or other target that you're
	* building a select query against.
	*
	* {@link https://www.postgresql.org/docs/current/sql-select.html#SQL-FROM | Postgres from documentation}
	*/
	from(source) {
		const isPartialSelect = !!this.fields;
		const src = source;
		let fields;
		if (this.fields) fields = this.fields;
		else if (is(src, Subquery)) fields = Object.fromEntries(Object.keys(src._.selectedFields).map((key) => [key, src[key]]));
		else if (is(src, PgViewBase)) fields = src[ViewBaseConfig].selectedFields;
		else if (is(src, SQL)) fields = {};
		else fields = getTableColumns(src);
		return new this.builder({
			table: src,
			fields,
			isPartialSelect,
			session: this.session,
			dialect: this.dialect,
			withList: this.withList,
			distinct: this.distinct
		});
	}
};
var PgSelectBase = class extends TypedQueryBuilder {
	static [entityKind] = "PgSelectQueryBuilder";
	_;
	config;
	joinsNotNullableMap;
	tableName;
	isPartialSelect;
	session;
	dialect;
	constructor(config) {
		super();
		this.session = config.session;
		this.dialect = config.dialect;
		this.config = {
			withList: config.withList,
			table: config.table,
			fields: { ...config.fields },
			distinct: config.distinct,
			setOperators: []
		};
		this.isPartialSelect = config.isPartialSelect;
		this._ = {
			selectedFields: this.config.fields,
			config: this.config
		};
		this.tableName = getTableLikeName(config.table);
		this.joinsNotNullableMap = typeof this.tableName === "string" ? { [this.tableName]: true } : {};
	}
	createJoin(joinType, lateral) {
		return ((table, on) => {
			const baseTableName = this.tableName;
			const tableName = getTableLikeName(table);
			if (typeof tableName === "string" && this.config.joins?.some((join) => join.alias === tableName)) throw new Error(`Alias "${tableName}" is already used in this query`);
			this.config.fieldsFlat = void 0;
			this.config.setFieldsFlat = void 0;
			this.config.shape = void 0;
			this.config.mapper = void 0;
			if (!this.isPartialSelect) {
				if (Object.keys(this.joinsNotNullableMap).length === 1 && typeof baseTableName === "string") this.config.fields = { [baseTableName]: this.config.fields };
				if (typeof tableName === "string" && !is(table, SQL)) {
					const selection = is(table, Subquery) ? table._.selectedFields : is(table, View) ? table[ViewBaseConfig].selectedFields : table[Table.Symbol.Columns];
					this.config.fields[tableName] = selection;
				}
			}
			if (typeof on === "function") on = on(new Proxy(this.config.fields, new SelectionProxyHandler({
				sqlAliasedBehavior: "sql",
				sqlBehavior: "sql"
			})));
			if (!this.config.joins) this.config.joins = [];
			this.config.joins.push({
				on,
				table,
				joinType,
				alias: tableName,
				lateral
			});
			if (typeof tableName === "string") switch (joinType) {
				case "left":
					this.joinsNotNullableMap[tableName] = false;
					break;
				case "right":
					this.joinsNotNullableMap = Object.fromEntries(Object.entries(this.joinsNotNullableMap).map(([key]) => [key, false]));
					this.joinsNotNullableMap[tableName] = true;
					break;
				case "cross":
				case "inner":
					this.joinsNotNullableMap[tableName] = true;
					break;
				case "full":
					this.joinsNotNullableMap = Object.fromEntries(Object.entries(this.joinsNotNullableMap).map(([key]) => [key, false]));
					this.joinsNotNullableMap[tableName] = false;
			}
			return this;
		});
	}
	/**
	* Executes a `left join` operation by adding another table to the current query.
	*
	* Calling this method associates each row of the table with the corresponding row from the joined table, if a match is found. If no matching row exists, it sets all columns of the joined table to null.
	*
	* See docs: {@link https://orm.drizzle.team/docs/joins#left-join}
	*
	* @param table the table to join.
	* @param on the `on` clause.
	*
	* @example
	*
	* ```ts
	* // Select all users and their pets
	* const usersWithPets: { user: User; pets: Pet | null; }[] = await db.select()
	*   .from(users)
	*   .leftJoin(pets, eq(users.id, pets.ownerId))
	*
	* // Select userId and petId
	* const usersIdsAndPetIds: { userId: number; petId: number | null; }[] = await db.select({
	*   userId: users.id,
	*   petId: pets.id,
	* })
	*   .from(users)
	*   .leftJoin(pets, eq(users.id, pets.ownerId))
	* ```
	*/
	leftJoin = this.createJoin("left", false);
	/**
	* Executes a `left join lateral` operation by adding subquery to the current query.
	*
	* A `lateral` join allows the right-hand expression to refer to columns from the left-hand side.
	*
	* Calling this method associates each row of the table with the corresponding row from the joined table, if a match is found. If no matching row exists, it sets all columns of the joined table to null.
	*
	* See docs: {@link https://orm.drizzle.team/docs/joins#left-join-lateral}
	*
	* @param table the subquery to join.
	* @param on the `on` clause.
	*
	* @example
	*
	* ```ts
	* // Select every city and, for each, the users that live in it
	* const sq = db.select({ userId: users.id }).from(users).where(eq(users.cityId, cities.id)).as('sq');
	*
	* const rows: { cities: City; sq: { userId: number } | null }[] = await db.select()
	*   .from(cities)
	*   .leftJoinLateral(sq, sql`true`)
	* ```
	*/
	leftJoinLateral = this.createJoin("left", true);
	/**
	* Executes a `right join` operation by adding another table to the current query.
	*
	* Calling this method associates each row of the joined table with the corresponding row from the main table, if a match is found. If no matching row exists, it sets all columns of the main table to null.
	*
	* See docs: {@link https://orm.drizzle.team/docs/joins#right-join}
	*
	* @param table the table to join.
	* @param on the `on` clause.
	*
	* @example
	*
	* ```ts
	* // Select all users and their pets
	* const usersWithPets: { user: User | null; pets: Pet; }[] = await db.select()
	*   .from(users)
	*   .rightJoin(pets, eq(users.id, pets.ownerId))
	*
	* // Select userId and petId
	* const usersIdsAndPetIds: { userId: number | null; petId: number; }[] = await db.select({
	*   userId: users.id,
	*   petId: pets.id,
	* })
	*   .from(users)
	*   .rightJoin(pets, eq(users.id, pets.ownerId))
	* ```
	*/
	rightJoin = this.createJoin("right", false);
	/**
	* Executes an `inner join` operation, creating a new table by combining rows from two tables that have matching values.
	*
	* Calling this method retrieves rows that have corresponding entries in both joined tables. Rows without matching entries in either table are excluded, resulting in a table that includes only matching pairs.
	*
	* See docs: {@link https://orm.drizzle.team/docs/joins#inner-join}
	*
	* @param table the table to join.
	* @param on the `on` clause.
	*
	* @example
	*
	* ```ts
	* // Select all users and their pets
	* const usersWithPets: { user: User; pets: Pet; }[] = await db.select()
	*   .from(users)
	*   .innerJoin(pets, eq(users.id, pets.ownerId))
	*
	* // Select userId and petId
	* const usersIdsAndPetIds: { userId: number; petId: number; }[] = await db.select({
	*   userId: users.id,
	*   petId: pets.id,
	* })
	*   .from(users)
	*   .innerJoin(pets, eq(users.id, pets.ownerId))
	* ```
	*/
	innerJoin = this.createJoin("inner", false);
	/**
	* Executes an `inner join lateral` operation, creating a new table by combining rows from two queries that have matching values.
	*
	* A `lateral` join allows the right-hand expression to refer to columns from the left-hand side.
	*
	* Calling this method retrieves rows that have corresponding entries in both joined tables. Rows without matching entries in either table are excluded, resulting in a table that includes only matching pairs.
	*
	* See docs: {@link https://orm.drizzle.team/docs/joins#inner-join-lateral}
	*
	* @param table the subquery to join.
	* @param on the `on` clause.
	*
	* @example
	*
	* ```ts
	* // Select only the cities that have users, along with those users
	* const sq = db.select({ userId: users.id }).from(users).where(eq(users.cityId, cities.id)).as('sq');
	*
	* const rows: { cities: City; sq: { userId: number } }[] = await db.select()
	*   .from(cities)
	*   .innerJoinLateral(sq, sql`true`)
	* ```
	*/
	innerJoinLateral = this.createJoin("inner", true);
	/**
	* Executes a `full join` operation by combining rows from two tables into a new table.
	*
	* Calling this method retrieves all rows from both main and joined tables, merging rows with matching values and filling in `null` for non-matching columns.
	*
	* See docs: {@link https://orm.drizzle.team/docs/joins#full-join}
	*
	* @param table the table to join.
	* @param on the `on` clause.
	*
	* @example
	*
	* ```ts
	* // Select all users and their pets
	* const usersWithPets: { user: User | null; pets: Pet | null; }[] = await db.select()
	*   .from(users)
	*   .fullJoin(pets, eq(users.id, pets.ownerId))
	*
	* // Select userId and petId
	* const usersIdsAndPetIds: { userId: number | null; petId: number | null; }[] = await db.select({
	*   userId: users.id,
	*   petId: pets.id,
	* })
	*   .from(users)
	*   .fullJoin(pets, eq(users.id, pets.ownerId))
	* ```
	*/
	fullJoin = this.createJoin("full", false);
	/**
	* Executes a `cross join` operation by combining rows from two tables into a new table.
	*
	* Calling this method retrieves all rows from both main and joined tables, merging all rows from each table.
	*
	* See docs: {@link https://orm.drizzle.team/docs/joins#cross-join}
	*
	* @param table the table to join.
	*
	* @example
	*
	* ```ts
	* // Select all users, each user with every pet
	* const usersWithPets: { user: User; pets: Pet; }[] = await db.select()
	*   .from(users)
	*   .crossJoin(pets)
	*
	* // Select userId and petId
	* const usersIdsAndPetIds: { userId: number; petId: number; }[] = await db.select({
	*   userId: users.id,
	*   petId: pets.id,
	* })
	*   .from(users)
	*   .crossJoin(pets)
	* ```
	*/
	crossJoin = this.createJoin("cross", false);
	/**
	* Executes a `cross join lateral` operation by combining rows from two queries into a new table.
	*
	* A `lateral` join allows the right-hand expression to refer to columns from the left-hand side.
	*
	* Calling this method retrieves all rows from both main and joined queries, merging all rows from each query.
	*
	* See docs: {@link https://orm.drizzle.team/docs/joins#cross-join-lateral}
	*
	* @param table the query to join.
	*
	* @example
	*
	* ```ts
	* // Pair each city with every row it's correlated subquery produces; cities with none are dropped
	* const sq = db.select({ userId: users.id }).from(users).where(eq(users.cityId, cities.id)).as('sq');
	*
	* const rows: { cities: City; sq: { userId: number } }[] = await db.select()
	*   .from(cities)
	*   .crossJoinLateral(sq)
	* ```
	*/
	crossJoinLateral = this.createJoin("cross", true);
	createSetOperator(type, isAll) {
		return (rightSelection) => {
			const rightSelect = typeof rightSelection === "function" ? rightSelection(getPgSetOperators()) : rightSelection;
			if (!haveSameKeys(this.getSelectedFields(), rightSelect.getSelectedFields())) throw new Error("Set operator error (union / intersect / except): selected fields are not the same or are in a different order");
			this.config.setOperators.push({
				type,
				isAll,
				rightSelect
			});
			return this;
		};
	}
	/**
	* Adds `union` set operator to the query.
	*
	* Calling this method will combine the result sets of the `select` statements and remove any duplicate rows that appear across them.
	*
	* See docs: {@link https://orm.drizzle.team/docs/set-operations#union}
	*
	* @example
	*
	* ```ts
	* // Select all unique names from customers and users tables
	* await db.select({ name: users.name })
	*   .from(users)
	*   .union(
	*     db.select({ name: customers.name }).from(customers)
	*   );
	* // or
	* import { union } from 'drizzle-orm/pg-core'
	*
	* await union(
	*   db.select({ name: users.name }).from(users),
	*   db.select({ name: customers.name }).from(customers)
	* );
	* ```
	*/
	union = this.createSetOperator("union", false);
	/**
	* Adds `union all` set operator to the query.
	*
	* Calling this method will combine the result-set of the `select` statements and keep all duplicate rows that appear across them.
	*
	* See docs: {@link https://orm.drizzle.team/docs/set-operations#union-all}
	*
	* @example
	*
	* ```ts
	* // Select all transaction ids from both online and in-store sales
	* await db.select({ transaction: onlineSales.transactionId })
	*   .from(onlineSales)
	*   .unionAll(
	*     db.select({ transaction: inStoreSales.transactionId }).from(inStoreSales)
	*   );
	* // or
	* import { unionAll } from 'drizzle-orm/pg-core'
	*
	* await unionAll(
	*   db.select({ transaction: onlineSales.transactionId }).from(onlineSales),
	*   db.select({ transaction: inStoreSales.transactionId }).from(inStoreSales)
	* );
	* ```
	*/
	unionAll = this.createSetOperator("union", true);
	/**
	* Adds `intersect` set operator to the query.
	*
	* Calling this method will retain only the rows that are present in both result sets and eliminate duplicates.
	*
	* See docs: {@link https://orm.drizzle.team/docs/set-operations#intersect}
	*
	* @example
	*
	* ```ts
	* // Select course names that are offered in both departments A and B
	* await db.select({ courseName: depA.courseName })
	*   .from(depA)
	*   .intersect(
	*     db.select({ courseName: depB.courseName }).from(depB)
	*   );
	* // or
	* import { intersect } from 'drizzle-orm/pg-core'
	*
	* await intersect(
	*   db.select({ courseName: depA.courseName }).from(depA),
	*   db.select({ courseName: depB.courseName }).from(depB)
	* );
	* ```
	*/
	intersect = this.createSetOperator("intersect", false);
	/**
	* Adds `intersect all` set operator to the query.
	*
	* Calling this method will retain only the rows that are present in both result sets including all duplicates.
	*
	* See docs: {@link https://orm.drizzle.team/docs/set-operations#intersect-all}
	*
	* @example
	*
	* ```ts
	* // Select all products and quantities that are ordered by both regular and VIP customers
	* await db.select({
	*   productId: regularCustomerOrders.productId,
	*   quantityOrdered: regularCustomerOrders.quantityOrdered
	* })
	* .from(regularCustomerOrders)
	* .intersectAll(
	*   db.select({
	*     productId: vipCustomerOrders.productId,
	*     quantityOrdered: vipCustomerOrders.quantityOrdered
	*   })
	*   .from(vipCustomerOrders)
	* );
	* // or
	* import { intersectAll } from 'drizzle-orm/pg-core'
	*
	* await intersectAll(
	*   db.select({
	*     productId: regularCustomerOrders.productId,
	*     quantityOrdered: regularCustomerOrders.quantityOrdered
	*   })
	*   .from(regularCustomerOrders),
	*   db.select({
	*     productId: vipCustomerOrders.productId,
	*     quantityOrdered: vipCustomerOrders.quantityOrdered
	*   })
	*   .from(vipCustomerOrders)
	* );
	* ```
	*/
	intersectAll = this.createSetOperator("intersect", true);
	/**
	* Adds `except` set operator to the query.
	*
	* Calling this method will retrieve all unique rows from the left query, except for the rows that are present in the result set of the right query.
	*
	* See docs: {@link https://orm.drizzle.team/docs/set-operations#except}
	*
	* @example
	*
	* ```ts
	* // Select all courses offered in department A but not in department B
	* await db.select({ courseName: depA.courseName })
	*   .from(depA)
	*   .except(
	*     db.select({ courseName: depB.courseName }).from(depB)
	*   );
	* // or
	* import { except } from 'drizzle-orm/pg-core'
	*
	* await except(
	*   db.select({ courseName: depA.courseName }).from(depA),
	*   db.select({ courseName: depB.courseName }).from(depB)
	* );
	* ```
	*/
	except = this.createSetOperator("except", false);
	/**
	* Adds `except all` set operator to the query.
	*
	* Calling this method will retrieve all rows from the left query, except for the rows that are present in the result set of the right query.
	*
	* See docs: {@link https://orm.drizzle.team/docs/set-operations#except-all}
	*
	* @example
	*
	* ```ts
	* // Select all products that are ordered by regular customers but not by VIP customers
	* await db.select({
	*   productId: regularCustomerOrders.productId,
	*   quantityOrdered: regularCustomerOrders.quantityOrdered,
	* })
	* .from(regularCustomerOrders)
	* .exceptAll(
	*   db.select({
	*     productId: vipCustomerOrders.productId,
	*     quantityOrdered: vipCustomerOrders.quantityOrdered,
	*   })
	*   .from(vipCustomerOrders)
	* );
	* // or
	* import { exceptAll } from 'drizzle-orm/pg-core'
	*
	* await exceptAll(
	*   db.select({
	*     productId: regularCustomerOrders.productId,
	*     quantityOrdered: regularCustomerOrders.quantityOrdered
	*   })
	*   .from(regularCustomerOrders),
	*   db.select({
	*     productId: vipCustomerOrders.productId,
	*     quantityOrdered: vipCustomerOrders.quantityOrdered
	*   })
	*   .from(vipCustomerOrders)
	* );
	* ```
	*/
	exceptAll = this.createSetOperator("except", true);
	/** @internal */
	addSetOperators(setOperators) {
		this.config.setOperators.push(...setOperators);
		return this;
	}
	/**
	* Adds a `where` clause to the query.
	*
	* Calling this method will select only those rows that fulfill a specified condition.
	*
	* See docs: {@link https://orm.drizzle.team/docs/select#filtering}
	*
	* @param where the `where` clause.
	*
	* @example
	* You can use conditional operators and `sql function` to filter the rows to be selected.
	*
	* ```ts
	* // Select all cars with green color
	* await db.select().from(cars).where(eq(cars.color, 'green'));
	* // or
	* await db.select().from(cars).where(sql`${cars.color} = 'green'`)
	* ```
	*
	* You can logically combine conditional operators with `and()` and `or()` operators:
	*
	* ```ts
	* // Select all BMW cars with a green color
	* await db.select().from(cars).where(and(eq(cars.color, 'green'), eq(cars.brand, 'BMW')));
	*
	* // Select all cars with the green or blue color
	* await db.select().from(cars).where(or(eq(cars.color, 'green'), eq(cars.color, 'blue')));
	* ```
	*/
	where(where) {
		if (typeof where === "function") where = where(new Proxy(this.config.fields, new SelectionProxyHandler({
			sqlAliasedBehavior: "sql",
			sqlBehavior: "sql"
		})));
		this.config.where = where;
		return this;
	}
	/**
	* Adds a `having` clause to the query.
	*
	* Calling this method will select only those rows that fulfill a specified condition. It is typically used with aggregate functions to filter the aggregated data based on a specified condition.
	*
	* See docs: {@link https://orm.drizzle.team/docs/select#aggregations}
	*
	* @param having the `having` clause.
	*
	* @example
	*
	* ```ts
	* // Select all brands with more than one car
	* await db.select({
	* 	brand: cars.brand,
	* 	count: sql<number>`cast(count(${cars.id}) as int)`,
	* })
	*   .from(cars)
	*   .groupBy(cars.brand)
	*   .having(({ count }) => gt(count, 1));
	* ```
	*/
	having(having) {
		if (typeof having === "function") having = having(new Proxy(this.config.fields, new SelectionProxyHandler({
			sqlAliasedBehavior: "sql",
			sqlBehavior: "sql"
		})));
		this.config.having = having;
		return this;
	}
	groupBy(...columns) {
		if (typeof columns[0] === "function") {
			const groupBy = columns[0](new Proxy(this.config.fields, new SelectionProxyHandler({
				sqlAliasedBehavior: "alias",
				sqlBehavior: "sql"
			})));
			this.config.groupBy = Array.isArray(groupBy) ? groupBy : [groupBy];
		} else this.config.groupBy = columns;
		return this;
	}
	orderBy(...columns) {
		if (typeof columns[0] === "function") {
			const orderBy = columns[0](new Proxy(this.config.fields, new SelectionProxyHandler({
				sqlAliasedBehavior: "alias",
				sqlBehavior: "sql"
			})));
			const orderByArray = Array.isArray(orderBy) ? orderBy : [orderBy];
			if (this.config.setOperators.length > 0) this.config.setOperators.at(-1).orderBy = orderByArray;
			else this.config.orderBy = orderByArray;
		} else {
			const orderByArray = columns;
			if (this.config.setOperators.length > 0) this.config.setOperators.at(-1).orderBy = orderByArray;
			else this.config.orderBy = orderByArray;
		}
		return this;
	}
	/**
	* Adds a `limit` clause to the query.
	*
	* Calling this method will set the maximum number of rows that will be returned by this query.
	*
	* See docs: {@link https://orm.drizzle.team/docs/select#limit--offset}
	*
	* @param limit the `limit` clause.
	*
	* @example
	*
	* ```ts
	* // Get the first 10 people from this query.
	* await db.select().from(people).limit(10);
	* ```
	*/
	limit(limit) {
		if (this.config.setOperators.length > 0) this.config.setOperators.at(-1).limit = limit;
		else this.config.limit = limit;
		return this;
	}
	/**
	* Adds an `offset` clause to the query.
	*
	* Calling this method will skip a number of rows when returning results from this query.
	*
	* See docs: {@link https://orm.drizzle.team/docs/select#limit--offset}
	*
	* @param offset the `offset` clause.
	*
	* @example
	*
	* ```ts
	* // Get the 10th-20th people from this query.
	* await db.select().from(people).offset(10).limit(10);
	* ```
	*/
	offset(offset) {
		if (this.config.setOperators.length > 0) this.config.setOperators.at(-1).offset = offset;
		else this.config.offset = offset;
		return this;
	}
	/**
	* Adds a `for` clause to the query.
	*
	* Calling this method will specify a lock strength for this query that controls how strictly it acquires exclusive access to the rows being queried.
	*
	* See docs: {@link https://www.postgresql.org/docs/current/sql-select.html#SQL-FOR-UPDATE-SHARE}
	*
	* @param strength the lock strength.
	* @param config the lock configuration.
	*/
	for(strength, config = {}) {
		this.config.lockingClause = {
			strength,
			config
		};
		return this;
	}
	/**
	* Attach [sqlcommenter](https://google.github.io/sqlcommenter) comment to a query
	*/
	comment(comment) {
		this.config.comment = sql.comment(comment);
		return this;
	}
	/**
	* Resolve the ordered selection into `config`, and return the list the row mapper reads.
	*
	* Split out of `getSQL` because the driver's shape generator has to see the selection *before* the query is
	* built: whether a shape exists decides whether `buildSelection` emits the `cast` codecs.
	*
	* @internal
	*/
	_resolveSelection() {
		const { config, dialect } = this;
		config.fieldsFlat ??= orderSelectedFields(config.fields, void 0, dialect.codecs);
		const { fieldsFlat, setOperators } = config;
		if (setOperators.length && !config.setFieldsFlat) {
			const setSelection = new Array(fieldsFlat.length);
			for (let i = 0; i < setOperators.length; ++i) {
				const setOperator = setOperators[i];
				if (!setOperator) throw new Error("Cannot pass undefined values to any set operator");
				const rightSelection = orderSelectedFields(setOperator.rightSelect.getSelectedFields());
				for (let j = 0; j < fieldsFlat.length; ++j) {
					setSelection[j] = { ...fieldsFlat[j] };
					const l = setSelection[j];
					const lPath = l.path.join(".");
					const r = rightSelection.find((e) => e.path.join(".") === lPath);
					const lc = l.codecOverride ?? l.column?.codec;
					const rc = r.codecOverride ?? r.column?.codec;
					setSelection[j].codecOverride = lc && rc ? unionsTypeTable[lc]?.[rc] : lc;
				}
			}
			for (let i = 0; i < setSelection.length; ++i) {
				const out = setSelection[i];
				out.codec = out.codecOverride ? dialect.codecs.get(out.column, "normalize", out.codecOverride) : out.codec;
			}
			config.setFieldsFlat = setSelection;
		}
		return config.setFieldsFlat ?? fieldsFlat;
	}
	getSQL() {
		this._resolveSelection();
		return this.dialect.buildSelectQuery(this.config);
	}
	toSQL() {
		return this.dialect.sqlToQuery(this.getSQL());
	}
	as(alias) {
		return new Proxy(new Subquery(this.getSQL(), this.config.fields, alias), new SelectionProxyHandler({
			alias,
			sqlAliasedBehavior: "alias",
			sqlBehavior: "error"
		}));
	}
	/** @internal */
	getSelectedFields() {
		return new Proxy(this.config.fields, new SelectionProxyHandler({
			alias: this.tableName,
			sqlAliasedBehavior: "alias",
			sqlBehavior: "error"
		}));
	}
	$dynamic() {
		return this;
	}
	/**
	* Prepares the query on the session, for both runtimes: the session decides what the prepared query's `execute`
	* returns. The runtime's builder narrows the return type.
	*
	* @internal
	*/
	_prepare(name, generateName = false) {
		const { session, dialect, config, joinsNotNullableMap } = this;
		return tracer.startActiveSpan("drizzle.prepareQuery", () => {
			const fieldsList = this._resolveSelection();
			const nullableObjectPaths = resolveNullableObjectPaths(fieldsList, joinsNotNullableMap);
			const shape = config.shape ??= dialect.shapeGenerator?.({
				type: "plain",
				fields: fieldsList
			}, nullableObjectPaths);
			const sequel = this.getSQL();
			const query = config.tagged ? dialect._sqlToQuery(sequel) : dialect.sqlToQuery(sequel);
			const mapper = shape ? void 0 : config.mapper ??= dialect.mapperGenerators.rows(fieldsList, nullableObjectPaths);
			return session.prepareQuery(query, shape ? "objects" : "arrays", name ?? generateName, mapper, shape);
		});
	}
};
function createSetOperator(type, isAll) {
	return (leftSelect, rightSelect, ...restSelects) => {
		const setOperators = [rightSelect, ...restSelects].map((select) => ({
			type,
			isAll,
			rightSelect: select
		}));
		for (const setOperator of setOperators) if (!haveSameKeys(leftSelect.getSelectedFields(), setOperator.rightSelect.getSelectedFields())) throw new Error("Set operator error (union / intersect / except): selected fields are not the same or are in a different order");
		return leftSelect.addSetOperators(setOperators);
	};
}
const getPgSetOperators = () => ({
	union,
	unionAll,
	intersect,
	intersectAll,
	except,
	exceptAll
});
/**
* Adds `union` set operator to the query.
*
* Calling this method will combine the result sets of the `select` statements and remove any duplicate rows that appear across them.
*
* See docs: {@link https://orm.drizzle.team/docs/set-operations#union}
*
* @example
*
* ```ts
* // Select all unique names from customers and users tables
* import { union } from 'drizzle-orm/pg-core'
*
* await union(
*   db.select({ name: users.name }).from(users),
*   db.select({ name: customers.name }).from(customers)
* );
* // or
* await db.select({ name: users.name })
*   .from(users)
*   .union(
*     db.select({ name: customers.name }).from(customers)
*   );
* ```
*/
const union = createSetOperator("union", false);
/**
* Adds `union all` set operator to the query.
*
* Calling this method will combine the result-set of the `select` statements and keep all duplicate rows that appear across them.
*
* See docs: {@link https://orm.drizzle.team/docs/set-operations#union-all}
*
* @example
*
* ```ts
* // Select all transaction ids from both online and in-store sales
* import { unionAll } from 'drizzle-orm/pg-core'
*
* await unionAll(
*   db.select({ transaction: onlineSales.transactionId }).from(onlineSales),
*   db.select({ transaction: inStoreSales.transactionId }).from(inStoreSales)
* );
* // or
* await db.select({ transaction: onlineSales.transactionId })
*   .from(onlineSales)
*   .unionAll(
*     db.select({ transaction: inStoreSales.transactionId }).from(inStoreSales)
*   );
* ```
*/
const unionAll = createSetOperator("union", true);
/**
* Adds `intersect` set operator to the query.
*
* Calling this method will retain only the rows that are present in both result sets and eliminate duplicates.
*
* See docs: {@link https://orm.drizzle.team/docs/set-operations#intersect}
*
* @example
*
* ```ts
* // Select course names that are offered in both departments A and B
* import { intersect } from 'drizzle-orm/pg-core'
*
* await intersect(
*   db.select({ courseName: depA.courseName }).from(depA),
*   db.select({ courseName: depB.courseName }).from(depB)
* );
* // or
* await db.select({ courseName: depA.courseName })
*   .from(depA)
*   .intersect(
*     db.select({ courseName: depB.courseName }).from(depB)
*   );
* ```
*/
const intersect = createSetOperator("intersect", false);
/**
* Adds `intersect all` set operator to the query.
*
* Calling this method will retain only the rows that are present in both result sets including all duplicates.
*
* See docs: {@link https://orm.drizzle.team/docs/set-operations#intersect-all}
*
* @example
*
* ```ts
* // Select all products and quantities that are ordered by both regular and VIP customers
* import { intersectAll } from 'drizzle-orm/pg-core'
*
* await intersectAll(
*   db.select({
*     productId: regularCustomerOrders.productId,
*     quantityOrdered: regularCustomerOrders.quantityOrdered
*   })
*   .from(regularCustomerOrders),
*   db.select({
*     productId: vipCustomerOrders.productId,
*     quantityOrdered: vipCustomerOrders.quantityOrdered
*   })
*   .from(vipCustomerOrders)
* );
* // or
* await db.select({
*   productId: regularCustomerOrders.productId,
*   quantityOrdered: regularCustomerOrders.quantityOrdered
* })
* .from(regularCustomerOrders)
* .intersectAll(
*   db.select({
*     productId: vipCustomerOrders.productId,
*     quantityOrdered: vipCustomerOrders.quantityOrdered
*   })
*   .from(vipCustomerOrders)
* );
* ```
*/
const intersectAll = createSetOperator("intersect", true);
/**
* Adds `except` set operator to the query.
*
* Calling this method will retrieve all unique rows from the left query, except for the rows that are present in the result set of the right query.
*
* See docs: {@link https://orm.drizzle.team/docs/set-operations#except}
*
* @example
*
* ```ts
* // Select all courses offered in department A but not in department B
* import { except } from 'drizzle-orm/pg-core'
*
* await except(
*   db.select({ courseName: depA.courseName }).from(depA),
*   db.select({ courseName: depB.courseName }).from(depB)
* );
* // or
* await db.select({ courseName: depA.courseName })
*   .from(depA)
*   .except(
*     db.select({ courseName: depB.courseName }).from(depB)
*   );
* ```
*/
const except = createSetOperator("except", false);
/**
* Adds `except all` set operator to the query.
*
* Calling this method will retrieve all rows from the left query, except for the rows that are present in the result set of the right query.
*
* See docs: {@link https://orm.drizzle.team/docs/set-operations#except-all}
*
* @example
*
* ```ts
* // Select all products that are ordered by regular customers but not by VIP customers
* import { exceptAll } from 'drizzle-orm/pg-core'
*
* await exceptAll(
*   db.select({
*     productId: regularCustomerOrders.productId,
*     quantityOrdered: regularCustomerOrders.quantityOrdered
*   })
*   .from(regularCustomerOrders),
*   db.select({
*     productId: vipCustomerOrders.productId,
*     quantityOrdered: vipCustomerOrders.quantityOrdered
*   })
*   .from(vipCustomerOrders)
* );
* // or
* await db.select({
*   productId: regularCustomerOrders.productId,
*   quantityOrdered: regularCustomerOrders.quantityOrdered,
* })
* .from(regularCustomerOrders)
* .exceptAll(
*   db.select({
*     productId: vipCustomerOrders.productId,
*     quantityOrdered: vipCustomerOrders.quantityOrdered,
*   })
*   .from(vipCustomerOrders)
* );
* ```
*/
const exceptAll = createSetOperator("except", true);
const escapePgName = memoizeEscape((name) => `"${name.replace(/"/g, "\"\"")}"`);
const rqbChunks = {
	relationField: new StringChunk(".\"r\" as "),
	joinOne: new StringChunk(" left join lateral(select row_to_json(\"t\".*) \"r\" from ("),
	joinMany: new StringChunk(` left join lateral(select coalesce(json_agg(row_to_json("t".*)), '[]') as "r" from (`),
	joinClose: new StringChunk(") as \"t\") as "),
	onTrue: new StringChunk(" on true")
};
var PgDialect = class {
	static [entityKind] = "PgDialect";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	codecs;
	mapperGenerators;
	shapeGenerator;
	constructor(config) {
		this.codecs = new CodecsCollection(resolvePgTypeAlias, config?.codecs);
		this.shapeGenerator = config?.shapeGenerator;
		this.mapperGenerators = config?.useJitMappers ? {
			rows: makeJitQueryMapper,
			relationalRows: makeJitRqbMapper
		} : {
			rows: makeDefaultQueryMapper,
			relationalRows: makeDefaultRqbMapper
		};
	}
	escapeName(name) {
		return escapePgName(name);
	}
	escapeParam(num) {
		return `$${num + 1}`;
	}
	escapeString(str) {
		return `'${str.replace(/'/g, "''")}'`;
	}
	buildWithCTE(queries) {
		if (!queries?.length) return void 0;
		const queriesLen = queries.length;
		const withSqlChunks = new Array(queriesLen + 1);
		let writeIdx = 0;
		withSqlChunks[writeIdx++] = commonStringChunks["with "];
		for (let i = 0; i < queriesLen; ++i) {
			const w = queries[i];
			withSqlChunks[writeIdx++] = i < queriesLen - 1 ? sql`${sql.identifier(w._.alias)} as (${w._.sql}), ` : sql`${sql.identifier(w._.alias)} as (${w._.sql}) `;
		}
		return new SQL(withSqlChunks);
	}
	buildDeleteQuery({ table, where, returning, withList, comment }) {
		const withSql = this.buildWithCTE(withList);
		const returningSql = returning ? sql` returning ${this.buildSelection(returning, {
			isSingleTable: true,
			table
		})}` : void 0;
		const whereSql = where ? sql` where ${where}` : void 0;
		return sql`${withSql}delete from ${table}${whereSql}${returningSql}${comment !== void 0 ? sql` ${comment}` : void 0}`;
	}
	buildUpdateSet(table, set) {
		const tableColumns = table[Table.Symbol.Columns];
		const columnNames = Object.keys(tableColumns).filter((colName) => set[colName] !== void 0 || tableColumns[colName]?.onUpdateFn !== void 0);
		const setLength = columnNames.length;
		const setArr = new Array(setLength);
		for (let i = 0; i < columnNames.length; ++i) {
			const colName = columnNames[i];
			const col = tableColumns[colName];
			let value;
			if (set[colName] !== void 0) value = set[colName];
			else {
				const updateRes = col.onUpdateFn?.();
				value = is(updateRes, SQL) ? updateRes : sql.param(updateRes, col);
			}
			setArr[i] = i < setLength - 1 ? sql`${sql.identifier(col.name)} = ${value}, ` : sql`${sql.identifier(col.name)} = ${value}`;
		}
		return new SQL(setArr);
	}
	buildUpdateQuery({ table, set, where, returning, withList, from, joins, comment }) {
		const withSql = this.buildWithCTE(withList);
		const tableName = table[PgTable.Symbol.Name];
		const tableSchema = table[PgTable.Symbol.Schema];
		const origTableName = table[PgTable.Symbol.OriginalName];
		const alias = tableName === origTableName ? void 0 : tableName;
		const tableSql = sql`${tableSchema ? sql`${sql.identifier(tableSchema)}.` : void 0}${sql.identifier(origTableName)}${alias && sql` ${sql.identifier(alias)}`}`;
		const setSql = this.buildUpdateSet(table, set);
		const fromSql = from && new SQL([commonStringChunks[" from "], this.buildFromTable(from)]);
		const joinsSql = this.buildJoins(joins);
		const returningSql = returning ? sql` returning ${this.buildSelection(returning, {
			isSingleTable: !from,
			table
		})}` : void 0;
		const whereSql = where ? sql` where ${where}` : void 0;
		return sql`${withSql}update ${tableSql} set ${setSql}${fromSql}${joinsSql}${whereSql}${returningSql}${comment !== void 0 ? sql` ${comment}` : void 0}`;
	}
	/**
	* Builds selection SQL with provided fields/expressions
	*
	* Examples:
	*
	* `select <selection> from`
	*
	* `insert ... returning <selection>`
	*
	* If `isSingleTable` is true, then columns won't be prefixed with table name
	*/
	buildSelection(fields, { isSingleTable = false, table } = {}) {
		const { length: columnsLen } = fields;
		const chunks = [];
		const tableKind = chunkKindOf(table);
		const tableName = table ? isChunk(table, tableKind, chunkKinds.sql) || isChunk(table, tableKind, chunkKinds.subquery) ? void 0 : table[Table.Symbol.IsAlias] || table[Table.Symbol.Schema] === void 0 ? table[Table.Symbol.Name] : `${table[Table.Symbol.Schema]}.${table[Table.Symbol.Name]}` : void 0;
		for (let i = 0; i < columnsLen; ++i) {
			const { field, fieldType } = fields[i];
			switch (fieldType) {
				case "Column": {
					let name;
					if (isSingleTable) name = field.isAlias ? sql.identifier(getOriginalColumnFromAlias(field).name) : sql.identifier(field.name);
					else name = field.isAlias ? getOriginalColumnFromAlias(field) : field;
					chunks.push(field.isAlias ? sql`${name} as ${field}` : name);
					break;
				}
				case "SQL.Aliased":
					if (field.isSelectionField) {
						const query = !isSingleTable && field.origin !== void 0 ? sql`${sql.identifier(field.origin)}.${sql.identifier(field.fieldAlias)}` : sql.identifier(field.fieldAlias);
						chunks.push(query);
					} else {
						if (isSingleTable && tableName !== void 0) {
							const { queryChunks } = field.sql;
							const newChunks = new Array(queryChunks.length);
							let abort = false;
							for (let i = 0; i < queryChunks.length; ++i) {
								const c = queryChunks[i];
								if (is(c, Column)) {
									const { table } = c;
									if ((table[Table.Symbol.IsAlias] || table[Table.Symbol.Schema] === void 0 ? table[Table.Symbol.Name] : `${table[Table.Symbol.Schema]}.${table[Table.Symbol.Name]}`) !== tableName) {
										abort = true;
										break;
									}
									newChunks[i] = sql.identifier(c.name);
								} else newChunks[i] = c;
							}
							if (abort) chunks.push(field.sql);
							else {
								const newSql = new SQL(newChunks);
								if (field.sql.shouldInlineParams) newSql.inlineParams();
								chunks.push(newSql);
							}
						} else chunks.push(field.sql);
						chunks.push(sql` as ${sql.identifier(field.fieldAlias)}`);
					}
					break;
				case "SQL":
					if (isSingleTable && tableName !== void 0) {
						const { queryChunks } = field;
						const newChunks = new Array(queryChunks.length);
						let abort = false;
						for (let i = 0; i < queryChunks.length; ++i) {
							const c = queryChunks[i];
							if (is(c, Column)) {
								const { table } = c;
								if ((table[Table.Symbol.IsAlias] || table[Table.Symbol.Schema] === void 0 ? table[Table.Symbol.Name] : `${table[Table.Symbol.Schema]}.${table[Table.Symbol.Name]}`) !== tableName) {
									abort = true;
									break;
								}
								newChunks[i] = sql.identifier(c.name);
							} else newChunks[i] = c;
						}
						if (abort) chunks.push(field);
						else {
							const newSql = new SQL(newChunks);
							if (field.shouldInlineParams) newSql.inlineParams();
							chunks.push(newSql);
						}
					} else chunks.push(field);
					break;
				case "Subquery": if (!field._.isWith) {
					const inner = sql`(${field._.sql})`;
					chunks.push(sql`${inner} ${sql.identifier(field._.alias)}`);
				} else chunks.push(field);
			}
			if (i < columnsLen - 1) chunks.push(commonStringChunks[", "]);
		}
		return new SQL(chunks);
	}
	buildJoins(joins) {
		if (!joins || joins.length === 0) return;
		const joinsArray = [];
		for (const [index, joinMeta] of joins.entries()) {
			if (index === 0) joinsArray.push(commonStringChunks[" "]);
			const table = joinMeta.table;
			const lateralSql = joinMeta.lateral ? sql` lateral` : void 0;
			const onSql = joinMeta.on ? sql` on ${joinMeta.on}` : void 0;
			if (is(table, PgTable)) joinsArray.push(sql`${new StringChunk(joinMeta.joinType)} join${lateralSql} ${table[Table.Symbol.IsAlias] ? aliasedTableSQL(table) : table}${onSql}`);
			else if (is(table, View)) {
				const viewName = table[ViewBaseConfig].name;
				const viewSchema = table[ViewBaseConfig].schema;
				const origViewName = table[ViewBaseConfig].originalName;
				const alias = viewName === origViewName ? void 0 : joinMeta.alias;
				joinsArray.push(sql`${new StringChunk(joinMeta.joinType)} join${lateralSql} ${viewSchema ? sql`${sql.identifier(viewSchema)}.` : void 0}${sql.identifier(origViewName)}${alias && sql` ${sql.identifier(alias)}`}${onSql}`);
			} else joinsArray.push(sql`${new StringChunk(joinMeta.joinType)} join${lateralSql} ${table}${onSql}`);
			if (index < joins.length - 1) joinsArray.push(commonStringChunks[" "]);
		}
		return new SQL(joinsArray);
	}
	buildFromTable(table) {
		if (is(table, Table) && table[Table.Symbol.IsAlias]) return aliasedTableSQL(table);
		if (is(table, View) && table[ViewBaseConfig].isAlias) {
			let fullName = sql`${sql.identifier(table[ViewBaseConfig].originalName)}`;
			if (table[ViewBaseConfig].schema) fullName = sql`${sql.identifier(table[ViewBaseConfig].schema)}.${fullName}`;
			return sql`${fullName} ${sql.identifier(table[ViewBaseConfig].name)}`;
		}
		return table;
	}
	buildSelectQuery({ withList, fieldsFlat, where, having, table, joins, orderBy, groupBy, limit, offset, lockingClause, distinct, setOperators, comment }) {
		if (!fieldsFlat) throw new Error("Select query builder must be provided with `fieldsFlat` on `buildSelectQuery` invocation");
		const fieldsList = fieldsFlat;
		const tableKind = chunkKindOf(table);
		const ownTableName = isChunk(table, tableKind, chunkKinds.subquery) ? table._.alias : isChunk(table, tableKind, chunkKinds.view) ? table[ViewBaseConfig].name : isChunk(table, tableKind, chunkKinds.sql) ? void 0 : getTableName(table);
		for (const f of fieldsList) if (is(f.field, Column) && getTableName(f.field.table) !== ownTableName && !((table) => joins?.some(({ alias }) => alias === (table[Table.Symbol.IsAlias] ? getTableName(table) : table[Table.Symbol.BaseName])))(f.field.table)) {
			const tableName = getTableName(f.field.table);
			throw new Error(`Your "${f.path.join("->")}" field references a column "${tableName}"."${f.field.name}", but the table "${tableName}" is not part of the query! Did you forget to join it?`);
		}
		const isSingleTable = !joins || joins.length === 0;
		const withSql = this.buildWithCTE(withList);
		let distinctSql;
		if (distinct) distinctSql = distinct === true ? sql` distinct` : sql` distinct on (${sql.join(distinct.on, commonStringChunks[", "])})`;
		const selection = this.buildSelection(fieldsList, {
			isSingleTable,
			table
		});
		const tableSql = this.buildFromTable(table);
		const joinsSql = this.buildJoins(joins);
		const whereSql = where ? sql` where ${where}` : void 0;
		const havingSql = having ? sql` having ${having}` : void 0;
		let orderBySql;
		if (orderBy && orderBy.length > 0) orderBySql = sql` order by ${sql.join(orderBy, commonStringChunks[", "])}`;
		let groupBySql;
		if (groupBy && groupBy.length > 0) groupBySql = sql` group by ${sql.join(groupBy, commonStringChunks[", "])}`;
		const limitSql = limit === void 0 ? void 0 : sql` limit ${limit}`;
		const offsetSql = offset === void 0 ? void 0 : sql` offset ${offset}`;
		const lockingClauseSql = sql.empty();
		if (lockingClause) {
			const clauseSql = sql` for ${new StringChunk(lockingClause.strength)}`;
			if (lockingClause.config.of) clauseSql.append(sql` of ${sql.join(Array.isArray(lockingClause.config.of) ? lockingClause.config.of.map((it) => sql.identifier(it[PgTable.Symbol.Name])) : [sql.identifier(lockingClause.config.of[PgTable.Symbol.Name])], commonStringChunks[", "])}`);
			if (lockingClause.config.noWait) clauseSql.append(sql` nowait`);
			else if (lockingClause.config.skipLocked) clauseSql.append(sql` skip locked`);
			lockingClauseSql.append(clauseSql);
		}
		const finalQuery = sql`${withSql}select${distinctSql} ${selection} from ${tableSql}${joinsSql}${whereSql}${groupBySql}${havingSql}${orderBySql}${limitSql}${offsetSql}${lockingClauseSql}${comment !== void 0 ? sql` ${comment}` : void 0}`;
		if (setOperators.length > 0) return this.buildSetOperations(finalQuery, setOperators);
		return finalQuery;
	}
	buildSetOperations(leftSelect, setOperators) {
		for (let i = 0; i < setOperators.length; ++i) leftSelect = this.buildSetOperationQuery({
			leftSelect,
			setOperator: setOperators[i]
		});
		return leftSelect;
	}
	buildSetOperationQuery({ leftSelect, setOperator: { type, isAll, rightSelect, limit, orderBy, offset } }) {
		const leftChunk = sql`(${leftSelect.getSQL()}) `;
		const rightChunk = sql`(${rightSelect.getSQL()})`;
		let orderBySql;
		if (orderBy && orderBy.length > 0) {
			const orderByValues = [];
			for (const singleOrderBy of orderBy) if (is(singleOrderBy, PgColumn)) orderByValues.push(sql.identifier(singleOrderBy.name));
			else if (is(singleOrderBy, SQL)) orderByValues.push(sql`${unqualifyColumns(singleOrderBy)}`);
			else orderByValues.push(sql`${singleOrderBy}`);
			orderBySql = sql` order by ${sql.join(orderByValues, commonStringChunks[", "])}`;
		}
		const limitSql = limit === void 0 ? void 0 : sql` limit ${limit}`;
		const operatorChunk = new StringChunk(`${type} ${isAll ? "all " : ""}`);
		const offsetSql = offset === void 0 ? void 0 : sql` offset ${offset}`;
		return sql`${leftChunk}${operatorChunk}${rightChunk}${orderBySql}${limitSql}${offsetSql}`;
	}
	buildInsertQuery({ table, values: valuesOrSelect, onConflict, returning, withList, select, overridingSystemValue_, comment, columnList }) {
		const columns = table[Table.Symbol.Columns];
		const colEntries = columnList ? columnList.map((name) => [name, columns[name]]) : Object.entries(columns);
		const colFilteredEntries = select && !is(valuesOrSelect, SQL) ? Object.keys(valuesOrSelect.getSelectedFields()).map((key) => [key, columns[key]]) : overridingSystemValue_ ? colEntries : colEntries.filter(([_, col]) => !col.shouldDisableInsert());
		const width = colFilteredEntries.length;
		const insertColumns = new Array(width);
		const insertKeys = new Array(width);
		const insertOrderArr = new Array(width * 2 + 1);
		let writeIdx = 0;
		insertOrderArr[writeIdx++] = commonStringChunks["("];
		for (let i = 0; i < width; ++i) {
			const [key, column] = colFilteredEntries[i];
			insertKeys[i] = key;
			insertColumns[i] = column;
			insertOrderArr[writeIdx++] = sql.identifier(column.name);
			if (i < width - 1) insertOrderArr[writeIdx++] = commonStringChunks[", "];
		}
		insertOrderArr[writeIdx++] = commonStringChunks[")"];
		const insertOrder = new SQL(insertOrderArr);
		let valuesSqlList;
		if (select) valuesSqlList = [valuesOrSelect.getSQL()];
		else {
			const values = valuesOrSelect;
			const cells = new Array(values.length * width);
			let writeIdx = 0;
			for (let valueIndex = 0; valueIndex < values.length; ++valueIndex) {
				const value = values[valueIndex];
				for (let i = 0; i < width; ++i) {
					const colValue = value[insertKeys[i]];
					if (colValue !== void 0) {
						cells[writeIdx++] = colValue;
						continue;
					}
					const col = insertColumns[i];
					if (col.defaultFn !== void 0) cells[writeIdx++] = col.defaultFn();
					else if (!col.default && col.onUpdateFn !== void 0) cells[writeIdx++] = col.onUpdateFn();
					else cells[writeIdx++] = commonStringChunks["default"];
				}
			}
			valuesSqlList = [commonStringChunks["values "], new ValueRows(cells, insertColumns)];
		}
		const withSql = this.buildWithCTE(withList);
		const valuesSql = new SQL(valuesSqlList);
		const returningSql = returning ? sql` returning ${this.buildSelection(returning, {
			isSingleTable: true,
			table
		})}` : void 0;
		const onConflictSql = onConflict ? sql` on conflict ${onConflict}` : void 0;
		const overridingSql = overridingSystemValue_ === true ? sql`overriding system value ` : void 0;
		return sql`${withSql}insert into ${table} ${insertOrder} ${overridingSql}${valuesSql}${onConflictSql}${returningSql}${comment !== void 0 ? sql` ${comment}` : void 0}`;
	}
	buildRefreshMaterializedViewQuery({ view, concurrently, withNoData }) {
		const concurrentlySql = concurrently ? sql` concurrently` : void 0;
		const withNoDataSql = withNoData ? sql` with no data` : void 0;
		return sql`refresh materialized view${concurrentlySql} ${view}${withNoDataSql}`;
	}
	sqlToQuery(sql, invokeSource) {
		return sql.toQuery({
			escapeName: this.escapeName,
			escapeParam: this.escapeParam,
			escapeString: this.escapeString,
			codecs: this.codecs,
			invokeSource
		});
	}
	_sqlToQuery(sql) {
		return sql.toQuery({
			escapeName: this.escapeName,
			escapeParam: this.escapeParam,
			escapeString: this.escapeString,
			codecs: this.codecs,
			tagged: true
		});
	}
	buildRelationalQuery(config) {
		const chunks = [];
		const selection = this.collectRelationalQuery(config, chunks);
		return {
			sql: new SQL(chunks),
			selection
		};
	}
	collectRelationalQuery({ schema, table, tableConfig, queryConfig: config, relationWhere, mode, errorPath, depth, through, nested, withSubqueries, strategy }, collectTo) {
		const selection = [];
		const isSingle = mode === "first";
		const params = config === true ? void 0 : config;
		const currentPath = errorPath ?? "";
		const currentDepth = depth ?? 0;
		const isOptimized = (currentDepth ? strategy : params?.strategy) !== "basic";
		const collector = withSubqueries ?? { subqueries: /* @__PURE__ */ new Map() };
		if (!currentDepth) {
			collectSubquery(collector, table);
			table = aliasedTable(table, `d${currentDepth}`);
		}
		const tableRef = table[Qualifier];
		const limit = isSingle ? 1 : params?.limit;
		const offset = params?.offset;
		const { sql: where, hasRelationFilters } = relationalQueryWhereToSQL(table, params, tableConfig.relations, schema, collector, relationWhere);
		const order = params?.orderBy ? relationsOrderToSQL(table, params.orderBy, tableConfig.relations, schema, collector) : void 0;
		const withParam = params ? params.with : void 0;
		const withKeys = [];
		if (withParam) {
			for (const key of Object.keys(withParam)) if (withParam[key]) withKeys.push(key);
		}
		const withIdx = currentDepth ? -1 : collectTo.length;
		if (!currentDepth) collectTo.push(void 0);
		collectTo.push(commonStringChunks["select "]);
		let selected = buildRqbColumns(tableRef, tableConfig.table[TableColumns], selection, !!nested, tableConfig.name, this.codecs, collectTo, params?.columns) ? 1 : 0;
		if (params?.extras) {
			const mark = collectTo.length;
			if (selected) collectTo.push(commonStringChunks[", "]);
			const extras = relationExtrasToSQL(table, params.extras, this.codecs, nested, collectTo);
			selection.push(...extras.selection);
			if (extras.sql) ++selected;
			else collectTo.length = mark;
		}
		for (const k of withKeys) {
			if (!tableConfig.relations[k]) throw new DrizzleError({ message: `Unknown relation "${tableConfig.name}" -> "${k}"` });
			const key = sql.identifier(k);
			if (selected++) collectTo.push(commonStringChunks[", "]);
			collectTo.push(key, rqbChunks.relationField, key);
		}
		if (!selected) throw new DrizzleError({ message: `No fields selected for table "${tableConfig.name}"${currentPath ? ` ("${currentPath}")` : ""}` });
		const isPaginatedFirst = offset !== void 0 || limit !== void 0 && !!order;
		const isWrapped = withKeys.length > 0 && isOptimized && (isPaginatedFirst || hasRelationFilters);
		collectTo.push(commonStringChunks[" from "]);
		if (isWrapped) collectTo.push(commonStringChunks["(select "], tableRef, commonStringChunks[".* from "]);
		getTableAsAliasSQL(table, collectTo);
		if (through) {
			collectTo.push(commonStringChunks[" inner join "]);
			getTableAsAliasSQL(through.table, collectTo);
			collectTo.push(commonStringChunks[" on "], ...through.condition);
		}
		if (isWrapped) {
			if (where) collectTo.push(commonStringChunks[" where "], ...where);
			if (isPaginatedFirst) {
				if (order) collectTo.push(commonStringChunks[" order by "], ...order);
				if (limit !== void 0) collectTo.push(commonStringChunks[" limit "], limit);
				if (offset !== void 0) collectTo.push(commonStringChunks[" offset "], offset);
			}
			collectTo.push(commonStringChunks[") as "], tableRef);
		}
		for (const k of withKeys) {
			const join = withParam[k];
			const relation = tableConfig.relations[k];
			const isSingle = relation.relationType === "one";
			collectSubquery(collector, relation.targetTable);
			collectSubquery(collector, relation.throughTable);
			const targetTable = aliasedTable(relation.targetTable, `d${currentDepth + 1}`);
			const throughTable = relation.throughTable ? aliasedTable(relation.throughTable, `tr${currentDepth}`) : void 0;
			const { filter, joinCondition } = relationToSQL(relation, table, targetTable, throughTable);
			collectTo.push(isSingle ? rqbChunks.joinOne : rqbChunks.joinMany);
			const innerSelection = this.collectRelationalQuery({
				table: targetTable,
				mode: isSingle ? "first" : "many",
				schema,
				queryConfig: join,
				tableConfig: schema[relation.targetTableName],
				relationWhere: filter,
				errorPath: `${currentPath.length ? `${currentPath}.` : ""}${k}`,
				depth: currentDepth + 1,
				withSubqueries: collector,
				strategy: currentDepth ? strategy : params?.strategy,
				through: throughTable ? {
					table: throughTable,
					condition: joinCondition
				} : void 0,
				nested: true
			}, collectTo);
			collectTo.push(rqbChunks.joinClose, sql.identifier(k), rqbChunks.onTrue);
			selection.push({
				field: targetTable,
				fieldType: "Nested",
				key: k,
				selection: innerSelection,
				isArray: !isSingle,
				isOptional: (relation.optional ?? false) || join !== true && !!join.where
			});
		}
		if (where && !isWrapped) collectTo.push(commonStringChunks[" where "], ...where);
		if (order) collectTo.push(commonStringChunks[" order by "], ...order);
		if (!isWrapped || !isPaginatedFirst) {
			if (limit !== void 0) collectTo.push(commonStringChunks[" limit "], limit);
			if (offset !== void 0) collectTo.push(commonStringChunks[" offset "], offset);
		}
		if (config !== true && config?.comment) collectTo.push(commonStringChunks[" "], sql.comment(config.comment));
		if (withIdx !== -1) collectTo[withIdx] = this.buildWithCTE([...collector.subqueries.values()]);
		return selection;
	}
};
var QueryBuilder = class {
	static [entityKind] = "PgQueryBuilder";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	dialect;
	dialectConfig;
	constructor(dialect) {
		this.dialect = is(dialect, PgDialect) ? dialect : void 0;
		this.dialectConfig = is(dialect, PgDialect) ? void 0 : dialect;
	}
	$with = (alias, selection) => {
		const queryBuilder = this;
		const as = (qb) => {
			if (typeof qb === "function") qb = qb(queryBuilder);
			const sql = qb.getSQL();
			return new Proxy(new WithSubquery(sql, selection ?? ("getSelectedFields" in qb ? qb.getSelectedFields() ?? {} : {}), alias, true), new SelectionProxyHandler({
				alias,
				sqlAliasedBehavior: "alias",
				sqlBehavior: "error"
			}));
		};
		return { as };
	};
	with(...queries) {
		const self = this;
		function select(fields) {
			return new PgSelectBuilder({
				fields: fields ?? void 0,
				session: void 0,
				dialect: self.getDialect(),
				withList: queries
			});
		}
		function selectDistinct(fields) {
			return new PgSelectBuilder({
				fields: fields ?? void 0,
				session: void 0,
				dialect: self.getDialect(),
				distinct: true
			});
		}
		function selectDistinctOn(on, fields) {
			return new PgSelectBuilder({
				fields: fields ?? void 0,
				session: void 0,
				dialect: self.getDialect(),
				distinct: { on }
			});
		}
		return {
			select,
			selectDistinct,
			selectDistinctOn
		};
	}
	select(fields) {
		return new PgSelectBuilder({
			fields: fields ?? void 0,
			session: void 0,
			dialect: this.getDialect()
		});
	}
	selectDistinct(fields) {
		return new PgSelectBuilder({
			fields: fields ?? void 0,
			session: void 0,
			dialect: this.getDialect(),
			distinct: true
		});
	}
	selectDistinctOn(on, fields) {
		return new PgSelectBuilder({
			fields: fields ?? void 0,
			session: void 0,
			dialect: this.getDialect(),
			distinct: { on }
		});
	}
	getDialect() {
		if (!this.dialect) this.dialect = new PgDialect(this.dialectConfig);
		return this.dialect;
	}
};
var CheckBuilder = class {
	name;
	value;
	static [entityKind] = "PgCheckBuilder";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	brand;
	constructor(name, value) {
		this.name = name;
		this.value = value;
	}
	/** @internal */
	build(table) {
		return new Check(table, this);
	}
};
var Check = class {
	table;
	static [entityKind] = "PgCheck";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	name;
	value;
	constructor(table, builder) {
		this.table = table;
		this.name = builder.name;
		this.value = builder.value;
	}
};
function check(name, value) {
	return new CheckBuilder(name, value);
}
function alias(table, alias) {
	return new Proxy(table, new TableAliasProxyHandler(alias, false));
}
/**
* Prepares an insert, update or delete on the session, for both runtimes: the session decides what the prepared
* query's `execute` returns. Rows of `returning` are mapped by the driver's shape when it has one, by a row mapper
* otherwise; without `returning` the driver's raw result comes back
*/
function prepareMutation(session, dialect, config, getSQL, nullableObjectPaths, name) {
	const { returning: fields } = config;
	return tracer.startActiveSpan("drizzle.prepareQuery", () => {
		const shape = fields ? config.shape ??= dialect.shapeGenerator?.({
			type: "plain",
			fields
		}, nullableObjectPaths) : void 0;
		const query = dialect.sqlToQuery(getSQL());
		const mapper = shape || !fields ? void 0 : dialect.mapperGenerators.rows(fields, nullableObjectPaths);
		return session.prepareQuery(query, shape ? "objects" : fields ? "arrays" : "raw", name, mapper, shape);
	});
}
var PgInsertBuilder = class {
	table;
	session;
	dialect;
	withList;
	overridingSystemValue_;
	columnList;
	builder;
	static [entityKind] = "PgInsertBuilder";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(table, session, dialect, withList, overridingSystemValue_, columnList, builder = PgInsertBase) {
		this.table = table;
		this.session = session;
		this.dialect = dialect;
		this.withList = withList;
		this.overridingSystemValue_ = overridingSystemValue_;
		this.columnList = columnList;
		this.builder = builder;
	}
	overridingSystemValue() {
		this.overridingSystemValue_ = true;
		return this;
	}
	values(values) {
		values = Array.isArray(values) ? values : [values];
		if (values.length === 0) throw new Error("values() must be called with at least one value");
		return new this.builder(this.table, values, this.session, this.dialect, this.withList, false, this.columnList, this.overridingSystemValue_);
	}
	select(selectQuery) {
		const select = typeof selectQuery === "function" ? selectQuery(new QueryBuilder()) : selectQuery;
		if (!is(select, SQL)) {
			const insertCols = Object.keys(this.table[Table.Symbol.Columns]);
			const selected = Object.keys(select._.selectedFields);
			for (const col of selected) if (!insertCols.includes(col)) throw new Error(`Insert select error: column "${col}" does not exist in table "${this.table[Table.Symbol.Name]}"`);
		}
		return new this.builder(this.table, select, this.session, this.dialect, this.withList, true, this.columnList, this.overridingSystemValue_);
	}
};
var PgInsertBase = class {
	session;
	dialect;
	static [entityKind] = "PgInsert";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	config;
	constructor(table, values, session, dialect, withList, select, columnList, overridingSystemValue_) {
		this.session = session;
		this.dialect = dialect;
		this.config = {
			table,
			values,
			withList,
			select,
			columnList,
			overridingSystemValue_
		};
	}
	returning(fields = this.config.table[Table.Symbol.Columns]) {
		this.config.returningFields = fields;
		this.config.returning = orderSelectedFields(this.config.returningFields, void 0, this.dialect.codecs);
		this.config.shape = void 0;
		return this;
	}
	/**
	* Adds an `on conflict do nothing` clause to the query.
	*
	* Calling this method simply avoids inserting a row as it's alternative action.
	*
	* See docs: {@link https://orm.drizzle.team/docs/insert#on-conflict-do-nothing}
	*
	* @param config The `target` and `where` clauses.
	*
	* @example
	* ```ts
	* // Insert one row and cancel the insert if there's a conflict
	* await db.insert(cars)
	*   .values({ id: 1, brand: 'BMW' })
	*   .onConflictDoNothing();
	*
	* // Explicitly specify conflict target
	* await db.insert(cars)
	*   .values({ id: 1, brand: 'BMW' })
	*   .onConflictDoNothing({ target: cars.id });
	* ```
	*/
	onConflictDoNothing(config = {}) {
		if (config.target === void 0) this.config.onConflict = sql`do nothing`;
		else {
			let targetColumn = "";
			targetColumn = Array.isArray(config.target) ? config.target.map((it) => this.dialect.escapeName(it.name)).join(",") : this.dialect.escapeName(config.target.name);
			const whereSql = config.where ? sql` where ${config.where}` : void 0;
			this.config.onConflict = sql`(${sql.raw(targetColumn)})${whereSql} do nothing`;
		}
		return this;
	}
	/**
	* Adds an `on conflict do update` clause to the query.
	*
	* Calling this method will update the existing row that conflicts with the row proposed for insertion as it's alternative action.
	*
	* See docs: {@link https://orm.drizzle.team/docs/insert#upserts-and-conflicts}
	*
	* @param config The `target`, `set` and `where` clauses.
	*
	* @example
	* ```ts
	* // Update the row if there's a conflict
	* await db.insert(cars)
	*   .values({ id: 1, brand: 'BMW' })
	*   .onConflictDoUpdate({
	*     target: cars.id,
	*     set: { brand: 'Porsche' }
	*   });
	*
	* // Upsert with 'where' clause
	* await db.insert(cars)
	*   .values({ id: 1, brand: 'BMW' })
	*   .onConflictDoUpdate({
	*     target: cars.id,
	*     set: { brand: 'newBMW' },
	*     targetWhere: sql`${cars.createdAt} > '2023-01-01'::date`,
	*   });
	* ```
	*/
	onConflictDoUpdate(config) {
		if (config.where && (config.targetWhere || config.setWhere)) throw new Error("You cannot use both \"where\" and \"targetWhere\"/\"setWhere\" at the same time - \"where\" is deprecated, use \"targetWhere\" or \"setWhere\" instead.");
		const whereSql = config.where ? sql` where ${config.where}` : void 0;
		const targetWhereSql = config.targetWhere ? sql` where ${config.targetWhere}` : void 0;
		const setWhereSql = config.setWhere ? sql` where ${config.setWhere}` : void 0;
		const setSql = this.dialect.buildUpdateSet(this.config.table, mapUpdateSet(this.config.table, config.set));
		let targetColumn = "";
		targetColumn = Array.isArray(config.target) ? config.target.map((it) => this.dialect.escapeName(it.name)).join(",") : this.dialect.escapeName(config.target.name);
		this.config.onConflict = sql`(${sql.raw(targetColumn)})${targetWhereSql} do update set ${setSql}${whereSql}${setWhereSql}`;
		return this;
	}
	/**
	* Attach [sqlcommenter](https://google.github.io/sqlcommenter) comment to a query
	*/
	comment(comment) {
		this.config.comment = sql.comment(comment);
		return this;
	}
	getSQL() {
		return this.dialect.buildInsertQuery(this.config);
	}
	toSQL() {
		return this.dialect.sqlToQuery(this.getSQL());
	}
	/** @internal */
	getSelectedFields() {
		return this.config.returningFields ? new Proxy(this.config.returningFields, new SelectionProxyHandler({
			alias: getTableName(this.config.table),
			sqlAliasedBehavior: "alias",
			sqlBehavior: "error"
		})) : void 0;
	}
	$dynamic() {
		return this;
	}
	/**
	* Prepares the query on the session, for both runtimes. The runtime's builder narrows the return type.
	*
	* @internal
	*/
	_prepare(name, generateName = false) {
		const { session, dialect, config } = this;
		return prepareMutation(session, dialect, config, () => this.getSQL(), void 0, name ?? generateName);
	}
};
var PgUpdateBuilder = class {
	table;
	session;
	dialect;
	withList;
	builder;
	static [entityKind] = "PgUpdateBuilder";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(table, session, dialect, withList, builder = PgUpdateBase) {
		this.table = table;
		this.session = session;
		this.dialect = dialect;
		this.withList = withList;
		this.builder = builder;
	}
	set(values) {
		return new this.builder(this.table, mapUpdateSet(this.table, values), this.session, this.dialect, this.withList);
	}
};
var PgUpdateBase = class {
	session;
	dialect;
	static [entityKind] = "PgUpdate";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	config;
	tableName;
	joinsNotNullableMap;
	constructor(table, set, session, dialect, withList) {
		this.session = session;
		this.dialect = dialect;
		this.config = {
			set,
			table,
			withList,
			joins: []
		};
		this.tableName = getTableLikeName(table);
		this.joinsNotNullableMap = typeof this.tableName === "string" ? { [this.tableName]: true } : {};
	}
	from(source) {
		const src = source;
		const tableName = getTableLikeName(src);
		if (typeof tableName === "string") this.joinsNotNullableMap[tableName] = true;
		this.config.from = src;
		return this;
	}
	getTableLikeFields(table) {
		if (is(table, PgTable)) return table[Table.Symbol.Columns];
		else if (is(table, Subquery)) return table._.selectedFields;
		return table[ViewBaseConfig].selectedFields;
	}
	createJoin(joinType) {
		return ((table, on) => {
			const tableName = getTableLikeName(table);
			if (typeof tableName === "string" && this.config.joins.some((join) => join.alias === tableName)) throw new Error(`Alias "${tableName}" is already used in this query`);
			this.config.shape = void 0;
			if (typeof on === "function") {
				const from = this.config.from && !is(this.config.from, SQL) ? this.getTableLikeFields(this.config.from) : void 0;
				on = on(new Proxy(this.config.table[Table.Symbol.Columns], new SelectionProxyHandler({
					sqlAliasedBehavior: "sql",
					sqlBehavior: "sql"
				})), from && new Proxy(from, new SelectionProxyHandler({
					sqlAliasedBehavior: "sql",
					sqlBehavior: "sql"
				})));
			}
			this.config.joins.push({
				on,
				table,
				joinType,
				alias: tableName
			});
			if (typeof tableName === "string") switch (joinType) {
				case "left":
					this.joinsNotNullableMap[tableName] = false;
					break;
				case "right":
					this.joinsNotNullableMap = Object.fromEntries(Object.entries(this.joinsNotNullableMap).map(([key]) => [key, false]));
					this.joinsNotNullableMap[tableName] = true;
					break;
				case "inner":
					this.joinsNotNullableMap[tableName] = true;
					break;
				case "full":
					this.joinsNotNullableMap = Object.fromEntries(Object.entries(this.joinsNotNullableMap).map(([key]) => [key, false]));
					this.joinsNotNullableMap[tableName] = false;
			}
			return this;
		});
	}
	leftJoin = this.createJoin("left");
	rightJoin = this.createJoin("right");
	innerJoin = this.createJoin("inner");
	fullJoin = this.createJoin("full");
	/**
	* Adds a 'where' clause to the query.
	*
	* Calling this method will update only those rows that fulfill a specified condition.
	*
	* See docs: {@link https://orm.drizzle.team/docs/update}
	*
	* @param where the 'where' clause.
	*
	* @example
	* You can use conditional operators and `sql function` to filter the rows to be updated.
	*
	* ```ts
	* // Update all cars with green color
	* await db.update(cars).set({ color: 'red' })
	*   .where(eq(cars.color, 'green'));
	* // or
	* await db.update(cars).set({ color: 'red' })
	*   .where(sql`${cars.color} = 'green'`)
	* ```
	*
	* You can logically combine conditional operators with `and()` and `or()` operators:
	*
	* ```ts
	* // Update all BMW cars with a green color
	* await db.update(cars).set({ color: 'red' })
	*   .where(and(eq(cars.color, 'green'), eq(cars.brand, 'BMW')));
	*
	* // Update all cars with the green or blue color
	* await db.update(cars).set({ color: 'red' })
	*   .where(or(eq(cars.color, 'green'), eq(cars.color, 'blue')));
	* ```
	*/
	where(where) {
		this.config.where = where;
		return this;
	}
	returning(fields) {
		if (!fields) {
			fields = Object.assign({}, this.config.table[Table.Symbol.Columns]);
			if (this.config.from) {
				const tableName = getTableLikeName(this.config.from);
				if (typeof tableName === "string" && this.config.from && !is(this.config.from, SQL)) {
					const fromFields = this.getTableLikeFields(this.config.from);
					fields[tableName] = fromFields;
				}
				for (const join of this.config.joins) {
					const tableName = getTableLikeName(join.table);
					if (typeof tableName === "string" && !is(join.table, SQL)) {
						const fromFields = this.getTableLikeFields(join.table);
						fields[tableName] = fromFields;
					}
				}
			}
		}
		this.config.returningFields = fields;
		this.config.returning = orderSelectedFields(fields, void 0, this.dialect.codecs);
		this.config.shape = void 0;
		return this;
	}
	/**
	* Attach [sqlcommenter](https://google.github.io/sqlcommenter) comment to a query
	*/
	comment(comment) {
		this.config.comment = sql.comment(comment);
		return this;
	}
	getSQL() {
		return this.dialect.buildUpdateQuery(this.config);
	}
	toSQL() {
		return this.dialect.sqlToQuery(this.getSQL());
	}
	/** @internal */
	getSelectedFields() {
		return this.config.returningFields ? new Proxy(this.config.returningFields, new SelectionProxyHandler({
			alias: getTableName(this.config.table),
			sqlAliasedBehavior: "alias",
			sqlBehavior: "error"
		})) : void 0;
	}
	$dynamic() {
		return this;
	}
	/**
	* Prepares the query on the session, for both runtimes. The runtime's builder narrows the return type.
	*
	* @internal
	*/
	_prepare(name, generateName = false) {
		const { session, dialect, config, joinsNotNullableMap } = this;
		return prepareMutation(session, dialect, config, () => this.getSQL(), config.returning ? resolveNullableObjectPaths(config.returning, joinsNotNullableMap) : void 0, name ?? generateName);
	}
};
var RelationalQueryBuilder = class {
	schema;
	table;
	tableConfig;
	dialect;
	session;
	parseJson;
	builder;
	static [entityKind] = "PgRelationalQueryBuilderV2";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(schema, table, tableConfig, dialect, session, parseJson, builder = PgRelationalQuery) {
		this.schema = schema;
		this.table = table;
		this.tableConfig = tableConfig;
		this.dialect = dialect;
		this.session = session;
		this.parseJson = parseJson;
		this.builder = builder;
	}
	findMany(config) {
		return new this.builder(this.schema, this.table, this.tableConfig, this.dialect, this.session, config ?? true, "many", this.parseJson);
	}
	findFirst(config) {
		return new this.builder(this.schema, this.table, this.tableConfig, this.dialect, this.session, config ?? true, "first", this.parseJson);
	}
};
var PgRelationalQuery = class {
	schema;
	table;
	tableConfig;
	dialect;
	session;
	config;
	mode;
	parseJson;
	static [entityKind] = "PgRelationalQueryV2";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	/** @internal */
	mapper;
	/** @internal */
	shape;
	constructor(schema, table, tableConfig, dialect, session, config, mode, parseJson) {
		this.schema = schema;
		this.table = table;
		this.tableConfig = tableConfig;
		this.dialect = dialect;
		this.session = session;
		this.config = config;
		this.mode = mode;
		this.parseJson = parseJson;
	}
	/** @internal */
	_getQuery() {
		return this.dialect.buildRelationalQuery({
			schema: this.schema,
			table: this.table,
			tableConfig: this.tableConfig,
			queryConfig: this.config,
			mode: this.mode
		});
	}
	getSQL() {
		return this._getQuery().sql;
	}
	_toSQL() {
		const query = this._getQuery();
		return {
			query,
			builtQuery: this.dialect.sqlToQuery(query.sql)
		};
	}
	toSQL() {
		return this._toSQL().builtQuery;
	}
	/**
	* Prepares the query on the session, for both runtimes: the session decides what the prepared query's `execute`
	* returns. Rows are mapped by the driver's shape when it has one, by a row mapper otherwise. The runtime's
	* builder narrows the return type.
	*
	* @internal
	*/
	_prepare(name, generateName = false) {
		return tracer.startActiveSpan("drizzle.prepareQuery", () => {
			const { dialect } = this;
			const isFirst = this.mode === "first";
			const { query, builtQuery } = this._toSQL();
			const shape = this.shape ??= dialect.shapeGenerator?.({
				type: "relational",
				fields: query.selection
			}, void 0);
			const mapper = this.mapper ??= shape ? isFirst ? (rows) => rows[0] : void 0 : dialect.mapperGenerators.relationalRows({
				isFirst,
				parseJson: this.parseJson,
				parseJsonIfString: false,
				rootJsonMappers: false,
				selection: query.selection,
				arrayModeRoot: true
			});
			return this.session.prepareQuery(builtQuery, shape ? "objects" : "arrays", name ?? generateName, mapper, shape);
		});
	}
};
/**
* A database of either runtime. it's methods are written once, over the runtime's {@link PgDatabaseBuilders}: each
* runtime's database narrows their types to it's own builders (`PgAsyncDatabase`, `PgEffectDatabase`)
*/
var PgDatabase = class {
	builders;
	dialect;
	session;
	tagged;
	static [entityKind] = "PgDatabase";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	query;
	constructor(builders, dialect, session, relations, parseRqbJson = false, tagged = false) {
		this.builders = builders;
		this.dialect = dialect;
		this.session = session;
		this.tagged = tagged;
		this._ = {
			relations,
			session
		};
		const query = {};
		const relationalQuery = builders.relationalQuery;
		for (const [tableName, relation] of Object.entries(relations)) query[tableName] = new RelationalQueryBuilder(relations, relations[relation.name].table, relation, dialect, session, parseRqbJson, relationalQuery);
		this.query = query;
	}
	/**
	* Creates a subquery that defines a temporary named result set as a CTE.
	*
	* It is useful for breaking down complex queries into simpler parts and for reusing the result set in subsequent parts of the query.
	*
	* See docs: {@link https://orm.drizzle.team/docs/select#with-clause}
	*
	* @param alias The alias for the subquery.
	*
	* Failure to provide an alias will result in a DrizzleTypeError, preventing the subquery from being referenced in other queries.
	*
	* @example
	*
	* ```ts
	* // Create a subquery with alias 'sq' and use it in the select query
	* const sq = db.$with('sq').as(db.select().from(users).where(eq(users.id, 42)));
	*
	* const result = await db.with(sq).select().from(sq);
	* ```
	*
	* To select arbitrary SQL values as fields in a CTE and reference them in other CTEs or in the main query, you need to add aliases to them:
	*
	* ```ts
	* // Select an arbitrary SQL value as a field in a CTE and reference it in the main query
	* const sq = db.$with('sq').as(db.select({
	*   name: sql<string>`upper(${users.name})`.as('name'),
	* })
	* .from(users));
	*
	* const result = await db.with(sq).select({ name: sq.name }).from(sq);
	* ```
	*/
	$with = (alias, selection) => {
		const as = (qb) => {
			if (typeof qb === "function") qb = qb(new QueryBuilder(this.dialect));
			const sql = qb.getSQL();
			return new Proxy(new WithSubquery(sql, selection ?? ("getSelectedFields" in qb ? qb.getSelectedFields() ?? {} : {}), alias, true), new SelectionProxyHandler({
				alias,
				sqlAliasedBehavior: "alias",
				sqlBehavior: "error"
			}));
		};
		return { as };
	};
	$count(source, filters) {
		return new this.builders.count({
			source,
			filters,
			session: this.session,
			dialect: this.dialect
		});
	}
	with(...queries) {
		return {
			select: (fields) => this.buildSelect(fields, void 0, queries),
			selectDistinct: (fields) => this.buildSelect(fields, true, queries),
			selectDistinctOn: (on, fields) => this.buildSelect(fields, { on }, queries),
			update: (table) => this.buildUpdate(table, queries),
			insert: (table, ...columns) => this.buildInsert(table, columns, queries),
			delete: (table) => this.buildDelete(table, queries)
		};
	}
	select(fields) {
		return this.buildSelect(fields, void 0, void 0);
	}
	selectDistinct(fields) {
		return this.buildSelect(fields, true, void 0);
	}
	selectDistinctOn(on, fields) {
		return this.buildSelect(fields, { on }, void 0);
	}
	update(table) {
		return this.buildUpdate(table, void 0);
	}
	insert(table, ...columns) {
		return this.buildInsert(table, columns, void 0);
	}
	delete(table) {
		return this.buildDelete(table, void 0);
	}
	refreshMaterializedView(view) {
		return new this.builders.refreshMaterializedView(view, this.session, this.dialect);
	}
	execute(query, mode) {
		const sequel = typeof query === "string" ? sql.raw(query) : query.getSQL();
		const builtQuery = this.dialect.sqlToQuery(sequel);
		const prepared = this.session.prepareQuery(builtQuery, mode ?? "raw", false, void 0);
		return new this.builders.raw(prepared, sequel, builtQuery);
	}
	call(procedure, ...args) {
		const sequel = procedure.getCallSQL(args[0] ?? {});
		const builtQuery = this.dialect.sqlToQuery(sequel);
		const prepared = this.session.prepareQuery(builtQuery, "call", false, (rows) => rows[0]);
		return new this.builders.raw(prepared, sequel, builtQuery);
	}
	buildSelect(fields, distinct, withList) {
		return new PgSelectBuilder({
			fields: fields ?? void 0,
			session: this.session,
			dialect: this.dialect,
			withList,
			distinct,
			tagged: this.tagged
		}, this.builders.select);
	}
	buildUpdate(table, withList) {
		return new PgUpdateBuilder(table, this.session, this.dialect, withList, this.builders.update);
	}
	buildInsert(table, columns, withList) {
		return new PgInsertBuilder(table, this.session, this.dialect, withList, void 0, columns.length ? columns : void 0, this.builders.insert);
	}
	buildDelete(table, withList) {
		return new this.builders.delete(table, this.session, this.dialect, withList);
	}
};
/** Runs `body` in `runtime`'s tracing span, or just runs it on an untraced runtime */
function withSpan(runtime, name, attributes, body) {
	return runtime.span ? runtime.span(name, attributes, body) : body();
}
/** Runtime-agnostic query execution flow */
function executePreparedQuery(runtime, query, logger, paramsInErrors, placeholderValues, run, mapRows) {
	return runtime.suspend(() => {
		const sql = query._sql ? query._sql.join(" ") : query.sql;
		const params = query.params.length === 0 ? query.params : fillPlaceholders(query.params, placeholderValues ?? {});
		const onError = (e) => runtime.queryError(sql, paramsInErrors ? params : void 0, e);
		const span = runtime.span;
		if (!span) return runtime.chain(runtime.detach(() => logger.logQuery(sql, params)), () => {
			const rows = runtime.attempt(() => run(params), onError);
			return mapRows ? runtime.chain(rows, mapRows) : rows;
		});
		const attributes = {
			"drizzle.query.text": sql,
			"drizzle.query.params": JSON.stringify(params)
		};
		return span("drizzle.execute", attributes, () => runtime.chain(runtime.detach(() => logger.logQuery(sql, params)), () => {
			const rows = span("drizzle.driver.execute", attributes, () => runtime.attempt(() => run(params), onError));
			if (!mapRows) return rows;
			return runtime.chain(rows, (rows) => span("drizzle.mapResponse", void 0, () => runtime.suspend(() => mapRows(rows))));
		}));
	});
}
/**
* A prepared query of either runtime. `execute` is written once, over the runtime's {@link QueryRuntime}: the async
* prepared query returns a Promise, the Effect one an Effect
*/
var PgBasePreparedQuery = class {
	executor;
	query;
	mode;
	logger;
	paramsInErrors;
	static [entityKind] = "PgBasePreparedQuery";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	/** @internal */
	mapper;
	constructor(executor, query, mapper, mode, logger, paramsInErrors) {
		this.executor = executor;
		this.query = query;
		this.mode = mode;
		this.logger = logger;
		this.paramsInErrors = paramsInErrors;
		this.mapper = mapper;
	}
	getQuery() {
		return this.query;
	}
	/**
	* Runs the query with values for it's placeholders. A failure of the query fails with the runtime's query error
	* (`DrizzleQueryError` / `EffectDrizzleQueryError`)
	*/
	execute(placeholderValues) {
		return executePreparedQuery(this.runtime, this.query, this.logger, this.paramsInErrors, placeholderValues, this.executor, this.mapper);
	}
};
/**
* A prepared query of either runtime with values for it's placeholders, not run yet: an item of `batch`, `pipeline`
* and `parallel` of the `drizzle-orm/postgres` drivers. Created by the runtime's `bind`.
*/
var PgBoundQuery = class {
	prepared;
	placeholderValues;
	static [entityKind] = "PgBoundQuery";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(prepared, placeholderValues) {
		this.prepared = prepared;
		this.placeholderValues = placeholderValues;
	}
};
var PgSession = class {
	dialect;
	static [entityKind] = "PgSession";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(dialect) {
		this.dialect = dialect;
	}
	execute(query) {
		return this.runSQL(query, "raw");
	}
	arrays(query) {
		return this.runSQL(query, "arrays");
	}
	objects(query) {
		return this.runSQL(query, "objects");
	}
	runSQL(query, mode) {
		return withSpan(this.runtime, "drizzle.operation", void 0, () => {
			return tracer.startActiveSpan("drizzle.prepareQuery", () => this.prepareQuery(this.dialect.sqlToQuery(query), mode, false, void 0)).execute();
		});
	}
};
/** @internal The `begin`/`set transaction` modes of `config`: isolation level, access mode, deferrable */
function getTransactionConfigChunks(config) {
	const chunks = [];
	if (config.isolationLevel) chunks.push(`isolation level ${config.isolationLevel}`);
	if (config.accessMode) chunks.push(config.accessMode);
	if (typeof config.deferrable === "boolean") chunks.push(config.deferrable ? "deferrable" : "not deferrable");
	return chunks;
}
/** @internal */
function setTransactionSnapshotSQL(snapshot) {
	return sql`set transaction snapshot ${snapshot}`.inlineParams();
}
/** @internal The statements that apply `config` to a transaction that has already begun */
function getTransactionConfigStatements(dialect, config) {
	const statements = [];
	const chunks = getTransactionConfigChunks(config);
	if (chunks.length) statements.push(`set transaction ${chunks.join(" ")}`);
	if (typeof config.snapshot === "string") statements.push(dialect.sqlToQuery(setTransactionSnapshotSQL(config.snapshot)).sql);
	return statements;
}
var PgCountBuilder = class PgCountBuilder extends SQL {
	countConfig;
	static [entityKind] = "PgCountBuilder";
	dialect;
	session;
	static buildCount(source, filters, parens) {
		const where = sql` where ${filters}`.if(filters);
		const query = sql`select count(*) from ${source}${where}`;
		return parens ? sql`(${query})` : query;
	}
	constructor(countConfig) {
		super(PgCountBuilder.buildCount(countConfig.source, countConfig.filters, true).queryChunks);
		this.countConfig = countConfig;
		this.dialect = countConfig.dialect;
		this.session = countConfig.session;
		this.mapWith((e) => {
			if (typeof e === "number") return e;
			return Number(e ?? 0);
		});
	}
	executableSql;
	build() {
		if (!this.executableSql) {
			const { source, filters } = this.countConfig;
			this.executableSql = PgCountBuilder.buildCount(source, filters);
		}
		return this.dialect.sqlToQuery(this.executableSql);
	}
	/**
	* Runs the query and returns a Promise of the result, with values for any `sql.placeholder()` it contains.
	*
	* Eager: the query is sent as soon as `execute` is called, whether or not the Promise is awaited. The builder
	* itself is lazy: awaiting it runs it the same way, and passing it to a batch runs it there instead.
	*/
	execute(placeholderValues) {
		return this._prepare().execute(placeholderValues);
	}
	/**
	* Prepares the count on the session, for both runtimes: run on it's own, or as an item of a driver's `batch`
	*
	* @internal
	*/
	_prepare() {
		return this.session.prepareQuery(this.build(), "arrays", false, (rows) => {
			const v = rows[0]?.[0];
			if (typeof v === "number") return v;
			return v ? Number(v) : 0;
		});
	}
};
var PgAsyncCountBuilder = class extends PgCountBuilder {
	static [entityKind] = "PgAsyncCountBuilder";
};
applyMixins(PgAsyncCountBuilder, [QueryPromise]);
var PgDeleteBase = class {
	session;
	dialect;
	static [entityKind] = "PgDelete";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	config;
	constructor(table, session, dialect, withList) {
		this.session = session;
		this.dialect = dialect;
		this.config = {
			table,
			withList
		};
	}
	/**
	* Adds a `where` clause to the query.
	*
	* Calling this method will delete only those rows that fulfill a specified condition.
	*
	* See docs: {@link https://orm.drizzle.team/docs/delete}
	*
	* @param where the `where` clause.
	*
	* @example
	* You can use conditional operators and `sql function` to filter the rows to be deleted.
	*
	* ```ts
	* // Delete all cars with green color
	* await db.delete(cars).where(eq(cars.color, 'green'));
	* // or
	* await db.delete(cars).where(sql`${cars.color} = 'green'`)
	* ```
	*
	* You can logically combine conditional operators with `and()` and `or()` operators:
	*
	* ```ts
	* // Delete all BMW cars with a green color
	* await db.delete(cars).where(and(eq(cars.color, 'green'), eq(cars.brand, 'BMW')));
	*
	* // Delete all cars with the green or blue color
	* await db.delete(cars).where(or(eq(cars.color, 'green'), eq(cars.color, 'blue')));
	* ```
	*/
	where(where) {
		this.config.where = where;
		return this;
	}
	returning(fields = this.config.table[Table.Symbol.Columns]) {
		this.config.returningFields = fields;
		this.config.returning = orderSelectedFields(fields, void 0, this.dialect.codecs);
		this.config.shape = void 0;
		return this;
	}
	/**
	* Attach [sqlcommenter](https://google.github.io/sqlcommenter) comment to a query
	*/
	comment(comment) {
		this.config.comment = sql.comment(comment);
		return this;
	}
	getSQL() {
		return this.dialect.buildDeleteQuery(this.config);
	}
	toSQL() {
		return this.dialect.sqlToQuery(this.getSQL());
	}
	/** @internal */
	getSelectedFields() {
		return this.config.returningFields ? new Proxy(this.config.returningFields, new SelectionProxyHandler({
			alias: getTableName(this.config.table),
			sqlAliasedBehavior: "alias",
			sqlBehavior: "error"
		})) : void 0;
	}
	$dynamic() {
		return this;
	}
	/**
	* Prepares the query on the session, for both runtimes. The runtime's builder narrows the return type.
	*
	* @internal
	*/
	_prepare(name, generateName = false) {
		const { session, dialect, config } = this;
		return prepareMutation(session, dialect, config, () => this.getSQL(), void 0, name ?? generateName);
	}
};
var PgRunnableQuery = class {
	static [entityKind] = "PgRunnableQuery";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	prepare(name) {
		return this._prepare(name, true);
	}
	execute(placeholderValues) {
		return withSpan(this.session.runtime, "drizzle.operation", void 0, () => this._prepare().execute(placeholderValues));
	}
};
var PgAsyncDeleteBase = class extends PgDeleteBase {
	static [entityKind] = "PgAsyncDelete";
};
applyMixins(PgAsyncDeleteBase, [QueryPromise, PgRunnableQuery]);
var PgAsyncInsertBase = class extends PgInsertBase {
	static [entityKind] = "PgAsyncInsert";
};
applyMixins(PgAsyncInsertBase, [QueryPromise, PgRunnableQuery]);
var PgAsyncRelationalQuery = class extends PgRelationalQuery {
	static [entityKind] = "PgAsyncRelationalQueryV2";
};
applyMixins(PgAsyncRelationalQuery, [QueryPromise, PgRunnableQuery]);
var PgRaw = class {
	prepared;
	sql;
	query;
	static [entityKind] = "PgRaw";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	constructor(prepared, sql, query) {
		this.prepared = prepared;
		this.sql = sql;
		this.query = query;
	}
	getSQL() {
		return this.sql;
	}
	getQuery() {
		return this.query;
	}
	/** @internal */
	_prepare() {
		return this.prepared;
	}
	/**
	* Runs the query and returns a Promise of the result, with values for any `sql.placeholder()` it contains.
	*
	* Eager: the query is sent as soon as `execute` is called, whether or not the Promise is awaited. The builder
	* itself is lazy: awaiting it runs it the same way, and passing it to a batch runs it there instead.
	*/
	execute(placeholderValues) {
		return this.prepared.execute(placeholderValues);
	}
};
var PgAsyncRaw = class extends PgRaw {
	static [entityKind] = "PgAsyncRaw";
};
applyMixins(PgAsyncRaw, [QueryPromise]);
var PgRefreshMaterializedView = class {
	session;
	dialect;
	static [entityKind] = "PgRefreshMaterializedView";
	static [Symbol.hasInstance](value) {
		return is(value, this);
	}
	config;
	constructor(view, session, dialect) {
		this.session = session;
		this.dialect = dialect;
		this.config = { view };
	}
	concurrently() {
		if (this.config.withNoData !== void 0) throw new Error("Cannot use concurrently and withNoData together");
		this.config.concurrently = true;
		return this;
	}
	withNoData() {
		if (this.config.concurrently !== void 0) throw new Error("Cannot use concurrently and withNoData together");
		this.config.withNoData = true;
		return this;
	}
	getSQL() {
		return this.dialect.buildRefreshMaterializedViewQuery(this.config);
	}
	toSQL() {
		return this.dialect.sqlToQuery(this.getSQL());
	}
	/**
	* Prepares the query on the session, for both runtimes. The runtime's builder narrows the return type.
	*
	* @internal
	*/
	_prepare(name, generateName = false) {
		return tracer.startActiveSpan("drizzle.prepareQuery", () => {
			return this.session.prepareQuery(this.toSQL(), "raw", name ?? generateName, void 0);
		});
	}
};
var PgAsyncRefreshMaterializedView = class extends PgRefreshMaterializedView {
	static [entityKind] = "PgAsyncRefreshMaterializedView";
};
applyMixins(PgAsyncRefreshMaterializedView, [QueryPromise, PgRunnableQuery]);
var PgAsyncSelectBase = class extends PgSelectBase {
	static [entityKind] = "PgAsyncSelectQueryBuilder";
};
applyMixins(PgAsyncSelectBase, [QueryPromise, PgRunnableQuery]);
var PgAsyncUpdateBase = class extends PgUpdateBase {
	static [entityKind] = "PgAsyncUpdate";
};
applyMixins(PgAsyncUpdateBase, [QueryPromise, PgRunnableQuery]);
const pgAsyncBuilders = {
	select: PgAsyncSelectBase,
	insert: PgAsyncInsertBase,
	update: PgAsyncUpdateBase,
	delete: PgAsyncDeleteBase,
	count: PgAsyncCountBuilder,
	raw: PgAsyncRaw,
	refreshMaterializedView: PgAsyncRefreshMaterializedView,
	relationalQuery: PgAsyncRelationalQuery
};
/** Transactionless definition -  branches out into `PostgreSQL` & `DSQL` variants */
var BasePgAsyncDatabase = class extends PgDatabase {
	static [entityKind] = "BasePgAsyncDatabase";
	constructor(dialect, session, relations, parseRqbJson = false, tagged = false) {
		super(pgAsyncBuilders, dialect, session, relations, parseRqbJson, tagged);
	}
};
var PgAsyncDatabase = class extends BasePgAsyncDatabase {
	static [entityKind] = "PgAsyncDatabase";
	constructor(dialect, session, relations, parseRqbJson = false, tagged = false) {
		super(dialect, session, relations, parseRqbJson, tagged);
	}
	transaction(transaction, config) {
		return this.session.transaction(transaction, config);
	}
};
const isThenable = (value) => value !== null && typeof value === "object" && typeof value.then === "function";
const tracedAsyncQueryRuntime = {
	suspend(body) {
		try {
			return body();
		} catch (e) {
			return Promise.reject(e);
		}
	},
	chain: (first, next) => isThenable(first) ? first.then(next) : next(first),
	detach: (work) => {
		work();
	},
	attempt(run, onError) {
		let query;
		try {
			query = run();
		} catch (e) {
			return Promise.reject(onError(e));
		}
		return query.then(void 0, (e) => {
			throw onError(e);
		});
	},
	queryError: (query, params, cause) => new DrizzleQueryError(query, params, cause),
	span: void 0
};
/**
* A prepared query with it's placeholder values bound, so it can run as one item of a batch:
*
* ```ts
* const getUser = db.select().from(users).where(eq(users.id, sql.placeholder('id'))).prepare('get_user');
* const [alice, bob] = await db.batch([getUser.bind({ id: 1 }), getUser.bind({ id: 2 })]);
* ```
*
* Accepted by `batch`, `pipeline` and `parallel` of the `drizzle-orm/postgres` driver, which run it under the
* prepared statement's name. Created by {@link PgAsyncPreparedQuery.bind}.
*/
var PgAsyncBoundQuery = class extends PgBoundQuery {
	static [entityKind] = "PgAsyncBoundQuery";
	constructor(prepared, placeholderValues) {
		super(prepared, placeholderValues);
	}
};
var PgAsyncPreparedQuery = class extends PgBasePreparedQuery {
	static [entityKind] = "PgAsyncPreparedQuery";
	/** @internal */
	get runtime() {
		return tracedAsyncQueryRuntime;
	}
	constructor(executor, query, mapper, mode, logger, paramsInErrors) {
		super(executor, query, mapper, mode, logger, paramsInErrors);
	}
	/**
	* Pairs this query with values for it's placeholders without running it: the lazy counterpart of
	* {@link execute}. Nothing is sent until the result is run as an item of `batch`, `pipeline` or `parallel`
	* of the `drizzle-orm/postgres` driver, which runs it under this query's statement name:
	*
	* ```ts
	* const [alice, bob] = await db.batch([getUser.bind({ id: 1 }), getUser.bind({ id: 2 })]);
	* ```
	*
	* Other drivers' batches don't accept it.
	*/
	bind(placeholderValues = {}) {
		return new PgAsyncBoundQuery(this, placeholderValues);
	}
};
var BasePgAsyncSession = class extends PgSession {
	static [entityKind] = "BasePgAsyncSession";
	/** @internal */
	get runtime() {
		return tracedAsyncQueryRuntime;
	}
};
var PgAsyncSession = class extends BasePgAsyncSession {
	static [entityKind] = "PgAsyncSession";
};
var PgAsyncTransaction = class extends PgAsyncDatabase {
	nestedIndex;
	static [entityKind] = "PgAsyncTransaction";
	constructor(dialect, session, relations, nestedIndex = 0, parseRqbJson) {
		super(dialect, session, relations, parseRqbJson);
		this.nestedIndex = nestedIndex;
	}
	rollback() {
		throw new TransactionRollbackError();
	}
	async setTransaction(config) {
		let result;
		for (const statement of getTransactionConfigStatements(this.dialect, config)) result = await this.session.execute(sql.raw(statement));
		return result;
	}
};
/**
* Arrays of extension types (and enums) come back parsed only if `postgres.js` fetched their types on connection - the
* type existed by then - others come back as array literals
*/
const fetchedTypeArray = (normalize, delim) => {
	const fromLiteral = parsePgArrayAndNormalize(normalize, delim);
	const fromParsed = arrayCompatNormalize(normalize);
	return (value, arrayDimensions) => typeof value === "string" ? fromLiteral(value, arrayDimensions) : fromParsed(value, arrayDimensions);
};
const fetchedTypeArrayOfStrings = (value) => typeof value === "string" ? parsePgArray(value) : value;
/** JSON param marker exists only on client and isn't importable outside of it */
const postgresJsCodecs = (client) => {
	const isV4 = typeof client.batch === "function";
	const jsonParamArray = (param) => isV4 ? arrayCompatNormalizeInput(param) : arrayCompatNormalizeInput((v) => JSON.stringify(v), true);
	const jsonParam = (value) => client.typed(value, 114);
	const jsonbParam = (value) => client.json(value);
	return refineGenericPgCodecs({
		interval: {
			normalizeParamArray: (v) => makePgArray(v),
			normalizeArray: parsePgArrayOfStrings
		},
		point: {
			normalize: parsePointXY,
			normalizeArray: arrayCompatNormalize(parsePointXY),
			normalizeParamArray: (v) => makePgArray(v)
		},
		"point:tuple": {
			normalize: parsePointTuple,
			normalizeArray: arrayCompatNormalize(parsePointTuple),
			normalizeParamArray: (v) => makePgArray(v)
		},
		line: {
			normalize: parseLineABC,
			normalizeArray: arrayCompatNormalize(parseLineABC),
			normalizeParamArray: (v) => makePgArray(v)
		},
		"line:tuple": {
			normalize: parseLineTuple,
			normalizeArray: arrayCompatNormalize(parseLineTuple),
			normalizeParamArray: (v) => makePgArray(v)
		},
		macaddr8: { normalizeParamArray: (v) => makePgArray(v) },
		json: {
			normalizeParam: jsonParam,
			normalizeParamArray: jsonParamArray(jsonParam)
		},
		jsonb: {
			normalizeParam: jsonbParam,
			normalizeParamArray: jsonParamArray(jsonbParam)
		},
		bit: { normalizeParamArray: (v) => makePgArray(v) },
		bool: { normalizeParamArray: (v) => makePgArray(v) },
		box: { normalizeParamArray: makeBoxArray },
		box2d: { normalizeParamArray: (v) => makePgArray(v) },
		box3d: { normalizeParamArray: (v) => makePgArray(v) },
		char: { normalizeParamArray: (v) => makePgArray(v) },
		cidr: { normalizeParamArray: (v) => makePgArray(v) },
		circle: { normalizeParamArray: (v) => makePgArray(v) },
		datemultirange: { normalizeParamArray: (v) => makePgArray(v) },
		daterange: { normalizeParamArray: (v) => makePgArray(v) },
		float8: { normalizeParamArray: (v) => makePgArray(v) },
		"geography(point)": { normalizeParamArray: makeGeometryArray },
		"geography(point):tuple": { normalizeParamArray: makeGeometryArray },
		halfvec: {
			normalize: parsePgVector,
			normalizeArray: fetchedTypeArray(parsePgVector),
			normalizeParamArray: (v) => makePgArray(v)
		},
		inet: { normalizeParamArray: (v) => makePgArray(v) },
		int4multirange: { normalizeParamArray: (v) => makePgArray(v) },
		int4range: { normalizeParamArray: (v) => makePgArray(v) },
		int8multirange: { normalizeParamArray: (v) => makePgArray(v) },
		int8range: { normalizeParamArray: (v) => makePgArray(v) },
		lseg: { normalizeParamArray: (v) => makePgArray(v) },
		macaddr: { normalizeParamArray: (v) => makePgArray(v) },
		money: { normalizeParamArray: (v) => makePgArray(v) },
		nummultirange: { normalizeParamArray: (v) => makePgArray(v) },
		numrange: { normalizeParamArray: (v) => makePgArray(v) },
		oid: { normalizeParamArray: (v) => makePgArray(v) },
		path: { normalizeParamArray: (v) => makePgArray(v) },
		polygon: { normalizeParamArray: (v) => makePgArray(v) },
		raster: { normalizeParamArray: (v) => makePgArray(v) },
		regclass: { normalizeParamArray: (v) => makePgArray(v) },
		regconfig: { normalizeParamArray: (v) => makePgArray(v) },
		regdictionary: { normalizeParamArray: (v) => makePgArray(v) },
		regnamespace: { normalizeParamArray: (v) => makePgArray(v) },
		regoper: { normalizeParamArray: (v) => makePgArray(v) },
		regoperator: { normalizeParamArray: (v) => makePgArray(v) },
		regproc: { normalizeParamArray: (v) => makePgArray(v) },
		regprocedure: { normalizeParamArray: (v) => makePgArray(v) },
		regrole: { normalizeParamArray: (v) => makePgArray(v) },
		regtype: { normalizeParamArray: (v) => makePgArray(v) },
		serial: { normalizeParamArray: (v) => makePgArray(v) },
		smallint: { normalizeParamArray: (v) => makePgArray(v) },
		smallserial: { normalizeParamArray: (v) => makePgArray(v) },
		sparsevec: {
			normalizeParamArray: (v) => makePgArray(v),
			normalizeArray: fetchedTypeArrayOfStrings
		},
		text: { normalizeParamArray: (v) => makePgArray(v) },
		time: { normalizeParamArray: (v) => makePgArray(v) },
		timetz: { normalizeParamArray: (v) => makePgArray(v) },
		tsmultirange: { normalizeParamArray: (v) => makePgArray(v) },
		tsquery: { normalizeParamArray: (v) => makePgArray(v) },
		tsrange: { normalizeParamArray: (v) => makePgArray(v) },
		tstzmultirange: { normalizeParamArray: (v) => makePgArray(v) },
		tstzrange: { normalizeParamArray: (v) => makePgArray(v) },
		tsvector: { normalizeParamArray: (v) => makePgArray(v) },
		varbit: { normalizeParamArray: (v) => makePgArray(v) },
		varchar: { normalizeParamArray: (v) => makePgArray(v) },
		vector: {
			normalize: parsePgVector,
			normalizeArray: fetchedTypeArray(parsePgVector),
			normalizeParamArray: (v) => makePgArray(v)
		},
		xml: { normalizeParamArray: (v) => makePgArray(v) },
		bytea: { normalizeParamArray: (v) => makePgArray(v) },
		enum: {
			normalizeArray: fetchedTypeArrayOfStrings,
			normalizeParamArray: (v) => makePgArray(v)
		},
		"geometry(point)": {
			normalize: parseGeometryXY,
			normalizeParamArray: makeGeometryArray,
			normalizeArray: fetchedTypeArray(parseGeometryXY, ":")
		},
		"geometry(point):tuple": {
			normalize: parseGeometryTuple,
			normalizeParamArray: makeGeometryArray,
			normalizeArray: fetchedTypeArray(parseGeometryTuple, ":")
		},
		numeric: {
			normalizeParamArray: (v) => makePgArray(v),
			normalizeArray: parsePgArrayOfStrings
		},
		"numeric:number": {
			normalize: Number,
			normalizeParamArray: (v) => makePgArray(v),
			normalizeArray: parsePgArrayAndNormalize(Number)
		},
		"numeric:bigint": {
			normalize: BigInt,
			normalizeParamArray: (v) => makePgArray(v),
			normalizeArray: parsePgArrayAndNormalize(BigInt)
		},
		bigint: {
			normalizeParamArray: (v) => makePgArray(v),
			normalize: BigInt,
			normalizeArray: arrayCompatNormalize(BigInt)
		},
		"bigint:number": {
			normalizeParamArray: (v) => makePgArray(v),
			normalize: Number,
			normalizeArray: arrayCompatNormalize(Number)
		},
		"bigint:string": {
			normalizeParamArray: (v) => makePgArray(v),
			normalize: String,
			normalizeArray: arrayCompatNormalize(String)
		},
		bigserial: {
			normalizeParamArray: (v) => makePgArray(v),
			normalize: BigInt,
			normalizeArray: arrayCompatNormalize(BigInt)
		},
		"bigserial:number": {
			normalizeParamArray: (v) => makePgArray(v),
			normalize: Number,
			normalizeArray: arrayCompatNormalize(Number)
		},
		float4: { normalizeParamArray: (v) => makePgArray(v) },
		int: { normalizeParamArray: (v) => makePgArray(v) },
		uuid: { normalizeParamArray: (v) => makePgArray(v) },
		date: {
			normalizeParamArray: (v) => makePgArray(v),
			normalize: textToDate,
			normalizeArray: textToDatePgArray
		},
		"date:string": {
			normalizeParamArray: (v) => makePgArray(v),
			normalizeArray: parsePgArrayOfStrings
		},
		timestamp: {
			normalizeParamArray: (v) => makePgArray(v),
			normalize: textToDateWithTz,
			normalizeArray: textToDateWithTzPgArray
		},
		timestamptz: {
			normalizeParamArray: (v) => makePgArray(v),
			normalize: textToDate,
			normalizeArray: textToDatePgArray
		},
		"timestamp:string": {
			normalizeParamArray: (v) => makePgArray(v),
			normalizeArray: parsePgArrayOfStrings
		},
		"timestamptz:string": {
			normalizeParamArray: (v) => makePgArray(v),
			normalizeArray: parsePgArrayOfStrings
		}
	});
};
/**
* `postgres.js` has no per-query parser options, so queries decoded by codecs (queries with a mapper, but not `call`
* ones) are executed in `raw` mode and decoded here: `pgRawTextOids` stay text for codecs to decode, other columns go
* through the client's own parsers and value transform exactly as `postgres.js` applies them in non-raw modes. Proxy
* servers apply it to such queries as well
* @param mode - `objects` keys rows by column names
*/
function decodePostgresJsRawRows(client, rows, mode = "arrays") {
	const columns = rows.columns;
	const valueFrom = client.options?.transform?.value?.from;
	const decoders = columns.map((column) => {
		if (pgRawTextOids.has(column.type)) return (value) => value === null ? null : decodeUtf8(value);
		const { parser } = column;
		const parse = !parser ? (value) => decodeUtf8(value) : parser.array === true ? (value) => parser(decodeUtf8(value.subarray(1))) : (value) => parser(decodeUtf8(value));
		return valueFrom ? (value) => valueFrom(value === null ? null : parse(value), column) : (value) => value === null ? null : parse(value);
	});
	const { length } = rows;
	if (mode === "objects") {
		const out = new Array(length);
		for (let i = 0; i < length; ++i) {
			const row = rows[i];
			const decoded = {};
			for (let j = 0; j < row.length; ++j) decoded[columns[j].name] = decoders[j](row[j]);
			out[i] = decoded;
		}
		return out;
	}
	const out = new Array(length);
	for (let i = 0; i < length; ++i) {
		const row = rows[i];
		const decoded = new Array(row.length);
		for (let j = 0; j < row.length; ++j) decoded[j] = decoders[j](row[j]);
		out[i] = decoded;
	}
	return out;
}
var PostgresJsSession = class PostgresJsSession extends PgAsyncSession {
	client;
	relations;
	options;
	static [entityKind] = "PostgresJsSession";
	logger;
	constructor(client, dialect, relations, options = {}) {
		super(dialect);
		this.client = client;
		this.relations = relations;
		this.options = options;
		this.logger = options.logger ?? new NoopLogger();
	}
	prepareQuery(query, mode, name, mapper) {
		const executor = async (params) => {
			if (mapper && mode !== "call") return this.client.unsafe(query.sql, params ?? [], { prepare: name !== false }).raw().then((rows) => decodePostgresJsRawRows(this.client, rows, mode === "objects" ? "objects" : "arrays"));
			if (mode === "objects" || mode === "call") return this.client.unsafe(query.sql, params ?? [], { prepare: name !== false }).then((rows) => Object.values(rows));
			if (mode === "raw") return this.client.unsafe(query.sql, params ?? [], { prepare: name !== false });
			return this.client.unsafe(query.sql, params ?? [], { prepare: name !== false }).values().then((rows) => Object.values(rows));
		};
		return new PgAsyncPreparedQuery(executor, query, mapper, mode, this.logger, this.options.paramsInErrors);
	}
	transaction(transaction, config) {
		return this.client.begin(async (client) => {
			const session = new PostgresJsSession(client, this.dialect, this.relations, this.options);
			const tx = new PostgresJsTransaction(this.dialect, session, this.relations);
			if (config) await tx.setTransaction(config);
			return transaction(tx);
		});
	}
};
var PostgresJsTransaction = class PostgresJsTransaction extends PgAsyncTransaction {
	session;
	static [entityKind] = "PostgresJsTransaction";
	constructor(dialect, session, relations, nestedIndex = 0) {
		super(dialect, session, relations, nestedIndex, false);
		this.session = session;
	}
	transaction(transaction) {
		return this.session.client.savepoint((client) => {
			const session = new PostgresJsSession(client, this.dialect, this._.relations, this.session.options);
			return transaction(new PostgresJsTransaction(this.dialect, session, this._.relations));
		});
	}
};
const originCache = /* @__PURE__ */ new Map();
const originStackCache = /* @__PURE__ */ new Map();
const originError = Symbol("OriginError");
const CLOSE = {};
var Query = class extends Promise {
	constructor(strings, args, handler, canceller, options = {}) {
		let resolve, reject;
		super((a, b) => {
			resolve = a;
			reject = b;
		});
		this.tagged = Array.isArray(strings.raw);
		this.strings = strings;
		this.args = args;
		this.handler = handler;
		this.canceller = canceller;
		this.options = options;
		this.state = null;
		this.statement = null;
		this.resolve = (x) => (this.active = false, resolve(x));
		this.reject = (x) => (this.active = false, reject(x));
		this.active = false;
		this.cancelled = null;
		this.executed = false;
		this.signature = "";
		this[originError] = this.handler.debug ? /* @__PURE__ */ new Error() : this.tagged && cachedError(this.strings);
	}
	get origin() {
		return (this.handler.debug ? this[originError].stack : this.tagged && originStackCache.has(this.strings) ? originStackCache.get(this.strings) : originStackCache.set(this.strings, this[originError].stack).get(this.strings)) || "";
	}
	static get [Symbol.species]() {
		return Promise;
	}
	cancel() {
		return this.canceller && (this.canceller(this), this.canceller = null);
	}
	simple() {
		this.options.simple = true;
		this.options.prepare = false;
		return this;
	}
	async readable() {
		this.simple();
		this.streaming = true;
		return this;
	}
	async writable() {
		this.simple();
		this.streaming = true;
		return this;
	}
	cursor(rows = 1, fn) {
		this.options.simple = false;
		if (typeof rows === "function") {
			fn = rows;
			rows = 1;
		}
		this.cursorRows = rows;
		if (typeof fn === "function") return this.cursorFn = fn, this;
		let prev;
		return { [Symbol.asyncIterator]: () => ({
			next: () => {
				if (this.executed && !this.active) return { done: true };
				prev && prev();
				const promise = new Promise((resolve, reject) => {
					this.cursorFn = (value) => {
						resolve({
							value,
							done: false
						});
						return new Promise((r) => prev = r);
					};
					this.resolve = () => (this.active = false, resolve({ done: true }));
					this.reject = (x) => (this.active = false, reject(x));
				});
				this.execute();
				return promise;
			},
			return() {
				prev && prev(CLOSE);
				return { done: true };
			}
		}) };
	}
	describe() {
		this.options.simple = false;
		this.onlyDescribe = this.options.prepare = true;
		return this;
	}
	stream() {
		throw new Error(".stream has been renamed to .forEach");
	}
	forEach(fn) {
		this.forEachFn = fn;
		this.handle();
		return this;
	}
	raw() {
		this.isRaw = true;
		return this;
	}
	values() {
		this.isRaw = "values";
		return this;
	}
	async handle() {
		!this.executed && (this.executed = true) && await 1 && this.handler(this);
	}
	execute() {
		this.handle();
		return this;
	}
	then() {
		this.handle();
		return super.then.apply(this, arguments);
	}
	catch() {
		this.handle();
		return super.catch.apply(this, arguments);
	}
	finally() {
		this.handle();
		return super.finally.apply(this, arguments);
	}
};
function cachedError(xs) {
	if (originCache.has(xs)) return originCache.get(xs);
	const x = Error.stackTraceLimit;
	Error.stackTraceLimit = 4;
	originCache.set(xs, /* @__PURE__ */ new Error());
	Error.stackTraceLimit = x;
	return originCache.get(xs);
}
var PostgresError = class extends Error {
	constructor(x) {
		super(x.message);
		this.name = this.constructor.name;
		Object.assign(this, x);
	}
};
const Errors = {
	connection,
	postgres,
	generic,
	notSupported
};
function connection(x, options, socket) {
	const { host, port } = socket || options;
	const error = Object.assign(/* @__PURE__ */ new Error("write " + x + " " + (options.path || host + ":" + port)), {
		code: x,
		errno: x,
		address: options.path || host
	}, options.path ? {} : { port });
	Error.captureStackTrace(error, connection);
	return error;
}
function postgres(x) {
	const error = new PostgresError(x);
	Error.captureStackTrace(error, postgres);
	return error;
}
function generic(code, message) {
	const error = Object.assign(/* @__PURE__ */ new Error(code + ": " + message), { code });
	Error.captureStackTrace(error, generic);
	return error;
}
/* c8 ignore next 10 */
function notSupported(x) {
	const error = Object.assign(/* @__PURE__ */ new Error(x + " (B) is not supported"), {
		code: "MESSAGE_NOT_SUPPORTED",
		name: x
	});
	Error.captureStackTrace(error, notSupported);
	return error;
}
const types = {
	string: {
		to: 25,
		from: null,
		serialize: (x) => "" + x
	},
	number: {
		to: 0,
		from: [
			21,
			23,
			26,
			700,
			701
		],
		serialize: (x) => "" + x,
		parse: (x) => +x
	},
	json: {
		to: 114,
		from: [114, 3802],
		serialize: (x) => JSON.stringify(x),
		parse: (x) => JSON.parse(x)
	},
	boolean: {
		to: 16,
		from: 16,
		serialize: (x) => x === true ? "t" : "f",
		parse: (x) => x === "t"
	},
	date: {
		to: 1184,
		from: [
			1082,
			1114,
			1184
		],
		serialize: (x) => (x instanceof Date ? x : new Date(x)).toISOString(),
		parse: (x) => new Date(x)
	},
	bytea: {
		to: 17,
		from: 17,
		serialize: (x) => "\\x" + Buffer.from(x).toString("hex"),
		parse: (x) => Buffer.from(x.slice(2), "hex")
	}
};
var NotTagged = class {
	then() {
		notTagged();
	}
	catch() {
		notTagged();
	}
	finally() {
		notTagged();
	}
};
var Identifier = class extends NotTagged {
	constructor(value) {
		super();
		this.value = escapeIdentifier(value);
	}
};
var Parameter = class extends NotTagged {
	constructor(value, type, array) {
		super();
		this.value = value;
		this.type = type;
		this.array = array;
	}
};
var Builder = class extends NotTagged {
	constructor(first, rest) {
		super();
		this.first = first;
		this.rest = rest;
	}
	build(before, parameters, types, options) {
		const keyword = builders.map(([x, fn]) => ({
			fn,
			i: before.search(x)
		})).sort((a, b) => a.i - b.i).pop();
		return keyword.i === -1 ? escapeIdentifiers(this.first, options) : keyword.fn(this.first, this.rest, parameters, types, options);
	}
};
function handleValue(x, parameters, types, options) {
	let value = x instanceof Parameter ? x.value : x;
	if (value === void 0) {
		x instanceof Parameter ? x.value = options.transform.undefined : value = x = options.transform.undefined;
		if (value === void 0) throw Errors.generic("UNDEFINED_VALUE", "Undefined values are not allowed");
	}
	return "$" + types.push(x instanceof Parameter ? (parameters.push(x.value), x.array ? x.array[x.type || inferType(x.value)] || x.type || firstIsString(x.value) : x.type) : (parameters.push(x), inferType(x)));
}
const defaultHandlers = typeHandlers(types);
function stringify(q, string, value, parameters, types, options) {
	for (let i = 1; i < q.strings.length; i++) {
		string += stringifyValue(string, value, parameters, types, options) + q.strings[i];
		value = q.args[i];
	}
	return string;
}
function stringifyValue(string, value, parameters, types, o) {
	return value instanceof Builder ? value.build(string, parameters, types, o) : value instanceof Query ? fragment(value, parameters, types, o) : value instanceof Identifier ? value.value : value && value[0] instanceof Query ? value.reduce((acc, x) => acc + " " + fragment(x, parameters, types, o), "") : handleValue(value, parameters, types, o);
}
function fragment(q, parameters, types, options) {
	q.fragment = true;
	return stringify(q, q.strings[0], q.args[0], parameters, types, options);
}
function valuesBuilder(first, parameters, types, columns, options) {
	return first.map((row) => "(" + columns.map((column) => stringifyValue("values", row[column], parameters, types, options)).join(",") + ")").join(",");
}
function values(first, rest, parameters, types, options) {
	const multi = Array.isArray(first[0]);
	const columns = rest.length ? rest.flat() : Object.keys(multi ? first[0] : first);
	return valuesBuilder(multi ? first : [first], parameters, types, columns, options);
}
function select(first, rest, parameters, types, options) {
	typeof first === "string" && (first = [first].concat(rest));
	if (Array.isArray(first)) return escapeIdentifiers(first, options);
	let value;
	return (rest.length ? rest.flat() : Object.keys(first)).map((x) => {
		value = first[x];
		return (value instanceof Query ? fragment(value, parameters, types, options) : value instanceof Identifier ? value.value : handleValue(value, parameters, types, options)) + " as " + escapeIdentifier(options.transform.column.to ? options.transform.column.to(x) : x);
	}).join(",");
}
const builders = Object.entries({
	values,
	in: (...xs) => {
		const x = values(...xs);
		return x === "()" ? "(null)" : x;
	},
	select,
	as: select,
	returning: select,
	"\\(": select,
	update(first, rest, parameters, types, options) {
		return (rest.length ? rest.flat() : Object.keys(first)).map((x) => escapeIdentifier(options.transform.column.to ? options.transform.column.to(x) : x) + "=" + stringifyValue("values", first[x], parameters, types, options));
	},
	insert(first, rest, parameters, types, options) {
		const columns = rest.length ? rest.flat() : Object.keys(Array.isArray(first) ? first[0] : first);
		return "(" + escapeIdentifiers(columns, options) + ")values" + valuesBuilder(Array.isArray(first) ? first : [first], parameters, types, columns, options);
	}
}).map(([x, fn]) => [new RegExp("((?:^|[\\s(])" + x + "(?:$|[\\s(]))(?![\\s\\S]*\\1)", "i"), fn]);
function notTagged() {
	throw Errors.generic("NOT_TAGGED_CALL", "Query not called as a tagged template literal");
}
const serializers = defaultHandlers.serializers;
const parsers = defaultHandlers.parsers;
function firstIsString(x) {
	if (Array.isArray(x)) return firstIsString(x[0]);
	return typeof x === "string" ? 1009 : 0;
}
const mergeUserTypes = function(types) {
	const user = typeHandlers(types || {});
	return {
		serializers: Object.assign({}, serializers, user.serializers),
		parsers: Object.assign({}, parsers, user.parsers)
	};
};
function typeHandlers(types) {
	return Object.keys(types).reduce((acc, k) => {
		types[k].from && [].concat(types[k].from).forEach((x) => acc.parsers[x] = types[k].parse);
		if (types[k].serialize) {
			acc.serializers[types[k].to] = types[k].serialize;
			types[k].from && [].concat(types[k].from).forEach((x) => acc.serializers[x] = types[k].serialize);
		}
		return acc;
	}, {
		parsers: {},
		serializers: {}
	});
}
function escapeIdentifiers(xs, { transform: { column } }) {
	return xs.map((x) => escapeIdentifier(column.to ? column.to(x) : x)).join(",");
}
const escapeIdentifier = function escape(str) {
	return "\"" + str.replace(/"/g, "\"\"").replace(/\./g, "\".\"") + "\"";
};
const inferType = function inferType(x) {
	return x instanceof Parameter ? x.type : x instanceof Date ? 1184 : x instanceof Uint8Array ? 17 : x === true || x === false ? 16 : typeof x === "bigint" ? 20 : Array.isArray(x) ? inferType(x[0]) : 0;
};
const escapeBackslash = /\\/g;
const escapeQuote = /"/g;
function arrayEscape(x) {
	return x.replace(escapeBackslash, "\\\\").replace(escapeQuote, "\\\"");
}
const arraySerializer = function arraySerializer(xs, serializer, options, typarray) {
	if (Array.isArray(xs) === false) return xs;
	if (!xs.length) return "{}";
	const first = xs[0];
	const delimiter = typarray === 1020 ? ";" : ",";
	if (Array.isArray(first) && !first.type) return "{" + xs.map((x) => arraySerializer(x, serializer, options, typarray)).join(delimiter) + "}";
	return "{" + xs.map((x) => {
		if (x === void 0) {
			x = options.transform.undefined;
			if (x === void 0) throw Errors.generic("UNDEFINED_VALUE", "Undefined values are not allowed");
		}
		return x === null ? "null" : "\"" + arrayEscape(serializer ? serializer(x.type ? x.value : x) : "" + x) + "\"";
	}).join(delimiter) + "}";
};
const arrayParserState = {
	i: 0,
	char: null,
	str: "",
	quoted: false,
	last: 0
};
const arrayParser = function arrayParser(x, parser, typarray) {
	arrayParserState.i = arrayParserState.last = 0;
	return arrayParserLoop(arrayParserState, x, parser, typarray);
};
function arrayParserLoop(s, x, parser, typarray) {
	const xs = [];
	const delimiter = typarray === 1020 ? ";" : ",";
	for (; s.i < x.length; s.i++) {
		s.char = x[s.i];
		if (s.quoted) {
			if (s.char === "\\") s.str += x[++s.i];
			else if (s.char === "\"") {
				xs.push(parser ? parser(s.str) : s.str);
				s.str = "";
				s.quoted = x[s.i + 1] === "\"";
				s.last = s.i + 2;
			} else s.str += s.char;
		} else if (s.char === "\"") s.quoted = true;
		else if (s.char === "{") {
			s.last = ++s.i;
			xs.push(arrayParserLoop(s, x, parser, typarray));
		} else if (s.char === "}") {
			s.quoted = false;
			s.last < s.i && xs.push(parser ? parser(x.slice(s.last, s.i)) : x.slice(s.last, s.i));
			s.last = s.i + 1;
			break;
		} else if (s.char === delimiter && s.p !== "}" && s.p !== "\"") {
			xs.push(parser ? parser(x.slice(s.last, s.i)) : x.slice(s.last, s.i));
			s.last = s.i + 1;
		}
		s.p = s.char;
	}
	s.last < s.i && xs.push(parser ? parser(x.slice(s.last, s.i + 1)) : x.slice(s.last, s.i + 1));
	return xs;
}
const toCamel = (x) => {
	let str = x[0];
	for (let i = 1; i < x.length; i++) str += x[i] === "_" ? x[++i].toUpperCase() : x[i];
	return str;
};
const toPascal = (x) => {
	let str = x[0].toUpperCase();
	for (let i = 1; i < x.length; i++) str += x[i] === "_" ? x[++i].toUpperCase() : x[i];
	return str;
};
const toKebab = (x) => x.replace(/_/g, "-");
const fromCamel = (x) => x.replace(/([A-Z])/g, "_$1").toLowerCase();
const fromPascal = (x) => (x.slice(0, 1) + x.slice(1).replace(/([A-Z])/g, "_$1")).toLowerCase();
const fromKebab = (x) => x.replace(/-/g, "_");
function createJsonTransform(fn) {
	return function jsonTransform(x, column) {
		return typeof x === "object" && x !== null && (column.type === 114 || column.type === 3802) ? Array.isArray(x) ? x.map((x) => jsonTransform(x, column)) : Object.entries(x).reduce((acc, [k, v]) => Object.assign(acc, { [fn(k)]: jsonTransform(v, column) }), {}) : x;
	};
}
toCamel.column = { from: toCamel };
toCamel.value = { from: createJsonTransform(toCamel) };
fromCamel.column = { to: fromCamel };
const camel = { ...toCamel };
camel.column.to = fromCamel;
toPascal.column = { from: toPascal };
toPascal.value = { from: createJsonTransform(toPascal) };
fromPascal.column = { to: fromPascal };
const pascal = { ...toPascal };
pascal.column.to = fromPascal;
toKebab.column = { from: toKebab };
toKebab.value = { from: createJsonTransform(toKebab) };
fromKebab.column = { to: fromKebab };
const kebab = { ...toKebab };
kebab.column.to = fromKebab;
var Result = class extends Array {
	constructor() {
		super();
		Object.defineProperties(this, {
			count: {
				value: null,
				writable: true
			},
			state: {
				value: null,
				writable: true
			},
			command: {
				value: null,
				writable: true
			},
			columns: {
				value: null,
				writable: true
			},
			statement: {
				value: null,
				writable: true
			}
		});
	}
	static get [Symbol.species]() {
		return Array;
	}
};
var queue_default = Queue;
function Queue(initial = []) {
	let xs = initial.slice();
	let index = 0;
	return {
		get length() {
			return xs.length - index;
		},
		remove: (x) => {
			const index = xs.indexOf(x);
			return index === -1 ? null : (xs.splice(index, 1), x);
		},
		push: (x) => (xs.push(x), x),
		shift: () => {
			const out = xs[index++];
			if (index === xs.length) {
				index = 0;
				xs = [];
			} else xs[index - 1] = void 0;
			return out;
		}
	};
}
const size = 256;
let buffer = Buffer.allocUnsafe(size);
const messages = "BCcDdEFfHPpQSX".split("").reduce((acc, x) => {
	const v = x.charCodeAt(0);
	acc[x] = () => {
		buffer[0] = v;
		b.i = 5;
		return b;
	};
	return acc;
}, {});
const b = Object.assign(reset, messages, {
	N: String.fromCharCode(0),
	i: 0,
	inc(x) {
		b.i += x;
		return b;
	},
	str(x) {
		const length = Buffer.byteLength(x);
		fit(length);
		b.i += buffer.write(x, b.i, length, "utf8");
		return b;
	},
	i16(x) {
		fit(2);
		buffer.writeUInt16BE(x, b.i);
		b.i += 2;
		return b;
	},
	i32(x, i) {
		if (i || i === 0) {
			buffer.writeUInt32BE(x, i);
			return b;
		}
		fit(4);
		buffer.writeUInt32BE(x, b.i);
		b.i += 4;
		return b;
	},
	z(x) {
		fit(x);
		buffer.fill(0, b.i, b.i + x);
		b.i += x;
		return b;
	},
	raw(x) {
		buffer = Buffer.concat([buffer.subarray(0, b.i), x]);
		b.i = buffer.length;
		return b;
	},
	end(at = 1) {
		buffer.writeUInt32BE(b.i - at, at);
		const out = buffer.subarray(0, b.i);
		b.i = 0;
		buffer = Buffer.allocUnsafe(size);
		return out;
	}
});
function fit(x) {
	if (buffer.length - b.i < x) {
		const prev = buffer, length = prev.length;
		buffer = Buffer.allocUnsafe(length + (length >> 1) + x);
		prev.copy(buffer);
	}
}
function reset() {
	b.i = 0;
	return b;
}
var connection_default = Connection;
let uid = 1;
const Sync = b().S().end();
const Flush = b().H().end();
const SSLRequest = b().i32(8).i32(80877103).end(8);
const ExecuteUnnamed = Buffer.concat([b().E().str(b.N).i32(0).end(), Sync]);
const DescribeUnnamed = b().D().str("S").str(b.N).end();
const noop$1 = () => {};
const retryRoutines = /* @__PURE__ */ new Set([
	"FetchPreparedStatement",
	"RevalidateCachedQuery",
	"transformAssignedExpr"
]);
const errorFields = {
	83: "severity_local",
	86: "severity",
	67: "code",
	77: "message",
	68: "detail",
	72: "hint",
	80: "position",
	112: "internal_position",
	113: "internal_query",
	87: "where",
	115: "schema_name",
	116: "table_name",
	99: "column_name",
	100: "data type_name",
	110: "constraint_name",
	70: "file",
	76: "line",
	82: "routine"
};
function Connection(options, queues = {}, { onopen = noop$1, onend = noop$1, onclose = noop$1 } = {}) {
	const { sslnegotiation, ssl, max, user, host, port, database, parsers, transform, onnotice, onnotify, onparameter, max_pipeline, keep_alive, backoff, target_session_attrs } = options;
	const sent = queue_default(), id = uid++, backend = {
		pid: null,
		secret: null
	}, idleTimer = timer(end, options.idle_timeout), lifeTimer = timer(end, options.max_lifetime), connectTimer = timer(connectTimedOut, options.connect_timeout);
	let socket = null, cancelMessage, errorResponse = null, result = new Result(), incoming = Buffer.alloc(0), needsTypes = options.fetch_types, backendParameters = {}, statements = {}, statementId = Math.random().toString(36).slice(2), statementCount = 1, closedTime = 0, remaining = 0, hostIndex = 0, retries = 0, length = 0, delay = 0, rows = 0, serverSignature = null, nextWriteTimer = null, terminated = false, incomings = null, results = null, initial = null, ending = null, stream = null, chunk = null, ended = null, nonce = null, query = null, final = null, reconnectTimer = null;
	const connection = {
		queue: queues.closed,
		idleTimer,
		connect(query) {
			initial = query;
			reconnect();
		},
		terminate,
		execute,
		cancel,
		end,
		count: 0,
		id
	};
	queues.closed && queues.closed.push(connection);
	return connection;
	async function createSocket() {
		let x;
		try {
			x = options.socket ? await Promise.resolve(options.socket(options)) : new net.Socket();
		} catch (e) {
			error(e);
			return;
		}
		x.on("error", error);
		x.on("close", closed);
		x.on("drain", drain);
		return x;
	}
	async function cancel({ pid, secret }, resolve, reject) {
		try {
			cancelMessage = b().i32(16).i32(80877102).i32(pid).i32(secret).end(16);
			await connect();
			socket.once("error", reject);
			socket.once("close", resolve);
		} catch (error) {
			reject(error);
		}
	}
	function execute(q) {
		if (terminated) return queryError(q, Errors.connection("CONNECTION_DESTROYED", options));
		if (!socket) return queryError(q, Errors.connection("CONNECTION_CLOSED", options)), true;
		if (stream) return queryError(q, Errors.generic("COPY_IN_PROGRESS", "You cannot execute queries during copy"));
		if (q.cancelled) return;
		try {
			q.state = backend;
			query ? sent.push(q) : (query = q, query.active = true);
			build(q);
			return write(toBuffer(q)) && !q.describeFirst && !q.cursorFn && sent.length < max_pipeline && (!q.options.onexecute || q.options.onexecute(connection));
		} catch (error) {
			sent.length === 0 && write(Sync);
			errored(error);
			return true;
		}
	}
	function toBuffer(q) {
		if (q.parameters.length >= 65534) throw Errors.generic("MAX_PARAMETERS_EXCEEDED", "Max number of parameters (65534) exceeded");
		return q.options.simple ? b().Q().str(q.statement.string + b.N).end() : q.describeFirst ? Buffer.concat([describe(q), Flush]) : q.prepare ? q.prepared ? prepared(q) : Buffer.concat([describe(q), prepared(q)]) : unnamed(q);
	}
	function describe(q) {
		return Buffer.concat([Parse(q.statement.string, q.parameters, q.statement.types, q.statement.name), Describe("S", q.statement.name)]);
	}
	function prepared(q) {
		return Buffer.concat([Bind(q.parameters, q.statement.types, q.statement.name, q.cursorName), q.cursorFn ? Execute("", q.cursorRows) : ExecuteUnnamed]);
	}
	function unnamed(q) {
		return Buffer.concat([
			Parse(q.statement.string, q.parameters, q.statement.types),
			DescribeUnnamed,
			prepared(q)
		]);
	}
	function build(q) {
		const parameters = [], types = [];
		const string = stringify(q, q.strings[0], q.args[0], parameters, types, options);
		!q.tagged && q.args.forEach((x) => handleValue(x, parameters, types, options));
		q.prepare = options.prepare && ("prepare" in q.options ? q.options.prepare : true);
		q.string = string;
		q.signature = q.prepare && types + string;
		q.onlyDescribe && delete statements[q.signature];
		q.parameters = q.parameters || parameters;
		q.prepared = q.prepare && q.signature in statements;
		q.describeFirst = q.onlyDescribe || parameters.length && !q.prepared;
		q.statement = q.prepared ? statements[q.signature] : {
			string,
			types,
			name: q.prepare ? statementId + statementCount++ : ""
		};
		typeof options.debug === "function" && options.debug(id, string, parameters, types);
	}
	function write(x, fn) {
		chunk = chunk ? Buffer.concat([chunk, x]) : Buffer.from(x);
		if (fn || chunk.length >= 1024) return nextWrite(fn);
		nextWriteTimer === null && (nextWriteTimer = setImmediate(nextWrite));
		return true;
	}
	function nextWrite(fn) {
		if (!socket) {
			clearImmediate(nextWriteTimer);
			chunk = nextWriteTimer = null;
			return false;
		}
		const x = socket.write(chunk, fn);
		nextWriteTimer !== null && clearImmediate(nextWriteTimer);
		chunk = nextWriteTimer = null;
		return x;
	}
	function connectTimedOut() {
		errored(Errors.connection("CONNECT_TIMEOUT", options, socket));
		socket.destroy();
	}
	async function secure() {
		if (sslnegotiation !== "direct") {
			write(SSLRequest);
			if (!await new Promise((r) => socket.once("data", (x) => r(x[0] === 83))) && ssl === "prefer") return connected();
		}
		const options = {
			socket,
			servername: net.isIP(socket.host) ? void 0 : socket.host
		};
		if (sslnegotiation === "direct") options.ALPNProtocols = ["postgresql"];
		if (ssl === "require" || ssl === "allow" || ssl === "prefer") options.rejectUnauthorized = false;
		else if (typeof ssl === "object") Object.assign(options, ssl);
		socket.removeAllListeners();
		socket = tls.connect(options);
		socket.on("secureConnect", connected);
		socket.on("error", error);
		socket.on("close", closed);
		socket.on("drain", drain);
	}
	/* c8 ignore next 3 */
	function drain() {
		!query && onopen(connection);
	}
	function data(x) {
		if (incomings) {
			incomings.push(x);
			remaining -= x.length;
			if (remaining > 0) return;
		}
		incoming = incomings ? Buffer.concat(incomings, length - remaining) : incoming.length === 0 ? x : Buffer.concat([incoming, x], incoming.length + x.length);
		while (incoming.length > 4) {
			length = incoming.readUInt32BE(1);
			if (length >= incoming.length) {
				remaining = length - incoming.length;
				incomings = [incoming];
				break;
			}
			try {
				handle(incoming.subarray(0, length + 1));
			} catch (e) {
				query && (query.cursorFn || query.describeFirst) && write(Sync);
				errored(e);
			}
			incoming = incoming.subarray(length + 1);
			remaining = 0;
			incomings = null;
		}
	}
	async function connect() {
		terminated = false;
		backendParameters = {};
		socket || (socket = await createSocket());
		if (!socket) return;
		connectTimer.start();
		if (options.socket) return ssl ? secure() : connected();
		socket.on("connect", ssl ? secure : connected);
		if (options.path) return socket.connect(options.path);
		socket.ssl = ssl;
		socket.connect(port[hostIndex], host[hostIndex]);
		socket.host = host[hostIndex];
		socket.port = port[hostIndex];
		hostIndex = (hostIndex + 1) % port.length;
	}
	function reconnect() {
		reconnectTimer = setTimeout(connect, closedTime ? Math.max(0, closedTime + delay - performance.now()) : 0);
	}
	function connected() {
		try {
			statements = {};
			needsTypes = options.fetch_types;
			statementId = Math.random().toString(36).slice(2);
			statementCount = 1;
			lifeTimer.start();
			socket.on("data", data);
			keep_alive && socket.setKeepAlive && socket.setKeepAlive(true, 1e3 * keep_alive);
			write(StartupMessage());
		} catch (err) {
			error(err);
		}
	}
	function error(err) {
		if (connection.queue === queues.connecting && options.host[retries + 1]) return;
		errored(err);
		while (sent.length) queryError(sent.shift(), err);
	}
	function errored(err) {
		stream && (stream.destroy(err), stream = null);
		query && queryError(query, err);
		initial && (queryError(initial, err), initial = null);
	}
	function queryError(query, err) {
		if (query.reserve) return query.reject(err);
		if (!err || typeof err !== "object") err = new Error(err);
		"query" in err || "parameters" in err || Object.defineProperties(err, {
			stack: {
				value: err.stack + query.origin.replace(/.*\n/, "\n"),
				enumerable: options.debug
			},
			query: {
				value: query.string,
				enumerable: options.debug
			},
			parameters: {
				value: query.parameters,
				enumerable: options.debug
			},
			args: {
				value: query.args,
				enumerable: options.debug
			},
			types: {
				value: query.statement && query.statement.types,
				enumerable: options.debug
			}
		});
		query.reject(err);
	}
	function end() {
		return ending || (!connection.reserved && onend(connection), !connection.reserved && !initial && !query && sent.length === 0 ? (terminate(), new Promise((r) => socket && socket.readyState !== "closed" ? socket.once("close", r) : r())) : ending = new Promise((r) => ended = r));
	}
	function terminate() {
		terminated = true;
		clearTimeout(reconnectTimer);
		reconnectTimer = null;
		if (stream || query || initial || sent.length) error(Errors.connection("CONNECTION_DESTROYED", options));
		clearImmediate(nextWriteTimer);
		nextWriteTimer = null;
		chunk = null;
		if (socket) {
			socket.removeListener("data", data);
			socket.removeListener("connect", connected);
			socket.readyState === "open" && socket.end(b().X().end());
		}
		ended && (ended(), ending = ended = null);
	}
	async function closed(hadError) {
		incoming = Buffer.alloc(0);
		remaining = 0;
		incomings = null;
		clearImmediate(nextWriteTimer);
		nextWriteTimer = null;
		chunk = null;
		socket.removeListener("data", data);
		socket.removeListener("connect", connected);
		idleTimer.cancel();
		lifeTimer.cancel();
		connectTimer.cancel();
		socket.removeAllListeners();
		socket = null;
		if (initial) {
			query = null;
			if (!errorResponse) return reconnect();
			errored(errorResponse);
		}
		if (query || sent.length) error(Errors.connection("CONNECTION_CLOSED", options, socket));
		errorResponse = null;
		closedTime = performance.now();
		hadError && options.shared.retries++;
		delay = (typeof backoff === "function" ? backoff(options.shared.retries) : backoff) * 1e3;
		onclose(connection, Errors.connection("CONNECTION_CLOSED", options, socket));
	}
	function handle(xs, x = xs[0]) {
		(x === 68 ? DataRow : x === 100 ? CopyData : x === 65 ? NotificationResponse : x === 83 ? ParameterStatus : x === 90 ? ReadyForQuery : x === 67 ? CommandComplete : x === 50 ? BindComplete : x === 49 ? ParseComplete : x === 116 ? ParameterDescription : x === 84 ? RowDescription : x === 82 ? Authentication : x === 110 ? NoData : x === 75 ? BackendKeyData : x === 69 ? ErrorResponse : x === 115 ? PortalSuspended : x === 51 ? CloseComplete : x === 71 ? CopyInResponse : x === 78 ? NoticeResponse : x === 72 ? CopyOutResponse : x === 99 ? CopyDone : x === 73 ? EmptyQueryResponse : x === 86 ? FunctionCallResponse : x === 118 ? NegotiateProtocolVersion : x === 87 ? CopyBothResponse : 
		/* c8 ignore next */
		UnknownMessage)(xs);
	}
	function DataRow(x) {
		let index = 7;
		let length;
		let column;
		let value;
		const row = query.isRaw ? new Array(query.statement.columns.length) : {};
		for (let i = 0; i < query.statement.columns.length; i++) {
			column = query.statement.columns[i];
			length = x.readInt32BE(index);
			index += 4;
			value = length === -1 ? null : query.isRaw === true ? x.subarray(index, index += length) : column.parser === void 0 ? x.toString("utf8", index, index += length) : column.parser.array === true ? column.parser(x.toString("utf8", index + 1, index += length)) : column.parser(x.toString("utf8", index, index += length));
			query.isRaw ? row[i] = query.isRaw === true ? value : transform.value.from ? transform.value.from(value, column) : value : row[column.name] = transform.value.from ? transform.value.from(value, column) : value;
		}
		query.forEachFn ? query.forEachFn(transform.row.from ? transform.row.from(row) : row, result) : result[rows++] = transform.row.from ? transform.row.from(row) : row;
	}
	function ParameterStatus(x) {
		const [k, v] = x.toString("utf8", 5, x.length - 1).split(b.N);
		backendParameters[k] = v;
		if (options.parameters[k] !== v) {
			options.parameters[k] = v;
			onparameter && onparameter(k, v);
		}
	}
	function ReadyForQuery(x) {
		if (query) {
			if (errorResponse) query.retried ? errored(query.retried) : query.prepared && retryRoutines.has(errorResponse.routine) ? retry(query, errorResponse) : errored(errorResponse);
			else query.resolve(results || result);
		} else if (errorResponse) errored(errorResponse);
		query = results = errorResponse = null;
		result = new Result();
		rows = 0;
		connectTimer.cancel();
		if (initial) {
			if (target_session_attrs) {
				if (!backendParameters.in_hot_standby || !backendParameters.default_transaction_read_only) return fetchState();
				else if (tryNext(target_session_attrs, backendParameters)) return terminate();
			}
			if (needsTypes) {
				initial.reserve && (initial = null);
				return fetchArrayTypes();
			}
			initial && !initial.reserve && execute(initial);
			options.shared.retries = retries = 0;
			initial = null;
			return;
		}
		while (sent.length && (query = sent.shift()) && (query.active = true, query.cancelled)) Connection(options).cancel(query.state, query.cancelled.resolve, query.cancelled.reject);
		if (query) return;
		connection.reserved ? !connection.reserved.release && x[5] === 73 ? ending ? terminate() : (connection.reserved = null, onopen(connection)) : connection.reserved() : ending ? terminate() : onopen(connection);
	}
	function CommandComplete(x) {
		rows = 0;
		for (let i = x.length - 1; i > 0; i--) {
			if (x[i] === 32 && x[i + 1] < 58 && result.count === null) result.count = +x.toString("utf8", i + 1, x.length - 1);
			if (x[i - 1] >= 65) {
				result.command = x.toString("utf8", 5, i);
				result.state = backend;
				break;
			}
		}
		final && (final(), final = null);
		if (result.command === "BEGIN" && max !== 1 && !connection.reserved) return errored(Errors.generic("UNSAFE_TRANSACTION", "Only use sql.begin, sql.reserved or max: 1"));
		if (query.options.simple) return BindComplete();
		if (query.cursorFn) {
			result.count && query.cursorFn(result);
			write(Sync);
		}
	}
	function ParseComplete() {
		query.parsing = false;
	}
	function BindComplete() {
		!result.statement && (result.statement = query.statement);
		result.columns = query.statement.columns;
	}
	function ParameterDescription(x) {
		const length = x.readUInt16BE(5);
		for (let i = 0; i < length; ++i) !query.statement.types[i] && (query.statement.types[i] = x.readUInt32BE(7 + i * 4));
		query.prepare && (statements[query.signature] = query.statement);
		query.describeFirst && !query.onlyDescribe && (write(prepared(query)), query.describeFirst = false);
	}
	function RowDescription(x) {
		if (result.command) {
			results = results || [result];
			results.push(result = new Result());
			result.count = null;
			query.statement.columns = null;
		}
		const length = x.readUInt16BE(5);
		let index = 7;
		let start;
		query.statement.columns = Array(length);
		for (let i = 0; i < length; ++i) {
			start = index;
			while (x[index++] !== 0);
			const table = x.readUInt32BE(index);
			const number = x.readUInt16BE(index + 4);
			const type = x.readUInt32BE(index + 6);
			query.statement.columns[i] = {
				name: transform.column.from ? transform.column.from(x.toString("utf8", start, index - 1)) : x.toString("utf8", start, index - 1),
				parser: parsers[type],
				table,
				number,
				type
			};
			index += 18;
		}
		result.statement = query.statement;
		if (query.onlyDescribe) return query.resolve(query.statement), write(Sync);
	}
	async function Authentication(x, type = x.readUInt32BE(5)) {
		(type === 3 ? AuthenticationCleartextPassword : type === 5 ? AuthenticationMD5Password : type === 10 ? SASL : type === 11 ? SASLContinue : type === 12 ? SASLFinal : type !== 0 ? UnknownAuth : noop$1)(x, type);
	}
	/* c8 ignore next 5 */
	async function AuthenticationCleartextPassword() {
		const payload = await Pass();
		write(b().p().str(payload).z(1).end());
	}
	async function AuthenticationMD5Password(x) {
		const payload = "md5" + await md5(Buffer.concat([Buffer.from(await md5(await Pass() + user)), x.subarray(9)]));
		write(b().p().str(payload).z(1).end());
	}
	async function SASL() {
		nonce = (await crypto.randomBytes(18)).toString("base64");
		b().p().str("SCRAM-SHA-256" + b.N);
		const i = b.i;
		write(b.inc(4).str("n,,n=*,r=" + nonce).i32(b.i - i - 4, i).end());
	}
	async function SASLContinue(x) {
		const res = x.toString("utf8", 9).split(",").reduce((acc, x) => (acc[x[0]] = x.slice(2), acc), {});
		const saltedPassword = await crypto.pbkdf2Sync(await Pass(), Buffer.from(res.s, "base64"), parseInt(res.i), 32, "sha256");
		const clientKey = await hmac(saltedPassword, "Client Key");
		const auth = "n=*,r=" + nonce + ",r=" + res.r + ",s=" + res.s + ",i=" + res.i + ",c=biws,r=" + res.r;
		serverSignature = (await hmac(await hmac(saltedPassword, "Server Key"), auth)).toString("base64");
		const payload = "c=biws,r=" + res.r + ",p=" + xor(clientKey, Buffer.from(await hmac(await sha256(clientKey), auth))).toString("base64");
		write(b().p().str(payload).end());
	}
	function SASLFinal(x) {
		if (x.toString("utf8", 9).split(b.N, 1)[0].slice(2) === serverSignature) return;
		/* c8 ignore next 5 */
		errored(Errors.generic("SASL_SIGNATURE_MISMATCH", "The server did not return the correct signature"));
		socket.destroy();
	}
	function Pass() {
		return Promise.resolve(typeof options.pass === "function" ? options.pass() : options.pass);
	}
	function NoData() {
		result.statement = query.statement;
		result.statement.columns = [];
		if (query.onlyDescribe) return query.resolve(query.statement), write(Sync);
	}
	function BackendKeyData(x) {
		backend.pid = x.readUInt32BE(5);
		backend.secret = x.readUInt32BE(9);
	}
	async function fetchArrayTypes() {
		needsTypes = false;
		const types = await new Query([`
      select b.oid, b.typarray
      from pg_catalog.pg_type a
      left join pg_catalog.pg_type b on b.oid = a.typelem
      where a.typcategory = 'A'
      group by b.oid, b.typarray
      order by b.oid
    `], [], execute).catch(() => null);
		types && types.forEach(({ oid, typarray }) => addArrayType(oid, typarray));
	}
	function addArrayType(oid, typarray) {
		if (!!options.parsers[typarray] && !!options.serializers[typarray]) return;
		const parser = options.parsers[oid];
		options.shared.typeArrayMap[oid] = typarray;
		options.parsers[typarray] = (xs) => arrayParser(xs, parser, typarray);
		options.parsers[typarray].array = true;
		options.serializers[typarray] = (xs) => arraySerializer(xs, options.serializers[oid], options, typarray);
	}
	function tryNext(x, xs) {
		return x === "read-write" && xs.default_transaction_read_only === "on" || x === "read-only" && xs.default_transaction_read_only === "off" || x === "primary" && xs.in_hot_standby === "on" || x === "standby" && xs.in_hot_standby === "off" || x === "prefer-standby" && xs.in_hot_standby === "off" && options.host[retries];
	}
	function fetchState() {
		const query = new Query([`
      show transaction_read_only;
      select pg_catalog.pg_is_in_recovery()
    `], [], execute, null, { simple: true });
		query.resolve = ([[a], [b]]) => {
			backendParameters.default_transaction_read_only = a.transaction_read_only;
			backendParameters.in_hot_standby = b.pg_is_in_recovery ? "on" : "off";
		};
		query.execute();
	}
	function ErrorResponse(x) {
		if (query) {
			(query.cursorFn || query.describeFirst) && write(Sync);
			errorResponse = Errors.postgres(parseError(x));
		} else errored(Errors.postgres(parseError(x)));
	}
	function retry(q, error) {
		delete statements[q.signature];
		q.retried = error;
		execute(q);
	}
	function NotificationResponse(x) {
		if (!onnotify) return;
		let index = 9;
		while (x[index++] !== 0);
		onnotify(x.toString("utf8", 9, index - 1), x.toString("utf8", index, x.length - 1));
	}
	async function PortalSuspended() {
		try {
			const x = await Promise.resolve(query.cursorFn(result));
			rows = 0;
			x === CLOSE ? write(Close(query.portal)) : (result = new Result(), write(Execute("", query.cursorRows)));
		} catch (err) {
			write(Sync);
			query.reject(err);
		}
	}
	function CloseComplete() {
		result.count && query.cursorFn(result);
		query.resolve(result);
	}
	function CopyInResponse() {
		stream = new Stream.Writable({
			autoDestroy: true,
			write(chunk, encoding, callback) {
				socket.write(b().d().raw(chunk).end(), callback);
			},
			destroy(error, callback) {
				callback(error);
				socket.write(b().f().str(error + b.N).end());
				stream = null;
			},
			final(callback) {
				socket.write(b().c().end());
				final = callback;
				stream = null;
			}
		});
		query.resolve(stream);
	}
	function CopyOutResponse() {
		stream = new Stream.Readable({ read() {
			socket.resume();
		} });
		query.resolve(stream);
	}
	/* c8 ignore next 3 */
	function CopyBothResponse() {
		stream = new Stream.Duplex({
			autoDestroy: true,
			read() {
				socket.resume();
			},
			/* c8 ignore next 11 */
			write(chunk, encoding, callback) {
				socket.write(b().d().raw(chunk).end(), callback);
			},
			destroy(error, callback) {
				callback(error);
				socket.write(b().f().str(error + b.N).end());
				stream = null;
			},
			final(callback) {
				socket.write(b().c().end());
				final = callback;
			}
		});
		query.resolve(stream);
	}
	function CopyData(x) {
		stream && (stream.push(x.subarray(5)) || socket.pause());
	}
	function CopyDone() {
		stream && stream.push(null);
		stream = null;
	}
	function NoticeResponse(x) {
		onnotice ? onnotice(parseError(x)) : console.log(parseError(x));
	}
	function EmptyQueryResponse() {
		query && query.cursorFn && write(Sync);
	}
	/* c8 ignore next 3 */
	function FunctionCallResponse() {
		errored(Errors.notSupported("FunctionCallResponse"));
	}
	/* c8 ignore next 3 */
	function NegotiateProtocolVersion() {
		errored(Errors.notSupported("NegotiateProtocolVersion"));
	}
	/* c8 ignore next 3 */
	function UnknownMessage(x) {
		console.error("Postgres.js : Unknown Message:", x[0]);
	}
	/* c8 ignore next 3 */
	function UnknownAuth(x, type) {
		console.error("Postgres.js : Unknown Auth:", type);
	}
	function Bind(parameters, types, statement = "", portal = "") {
		let prev, type;
		b().B().str(portal + b.N).str(statement + b.N).i16(0).i16(parameters.length);
		parameters.forEach((x, i) => {
			if (x === null) return b.i32(4294967295);
			type = types[i];
			parameters[i] = x = type in options.serializers ? options.serializers[type](x) : "" + x;
			prev = b.i;
			b.inc(4).str(x).i32(b.i - prev - 4, prev);
		});
		b.i16(0);
		return b.end();
	}
	function Parse(str, parameters, types, name = "") {
		b().P().str(name + b.N).str(str + b.N).i16(parameters.length);
		parameters.forEach((x, i) => b.i32(types[i] || 0));
		return b.end();
	}
	function Describe(x, name = "") {
		return b().D().str(x).str(name + b.N).end();
	}
	function Execute(portal = "", rows = 0) {
		return Buffer.concat([b().E().str(portal + b.N).i32(rows).end(), Flush]);
	}
	function Close(portal = "") {
		return Buffer.concat([b().C().str("P").str(portal + b.N).end(), b().S().end()]);
	}
	function StartupMessage() {
		return cancelMessage || b().inc(4).i16(3).z(2).str(Object.entries(Object.assign({
			user,
			database,
			client_encoding: "UTF8"
		}, options.connection)).filter(([, v]) => v).map(([k, v]) => k + b.N + v).join(b.N)).z(2).end(0);
	}
}
function parseError(x) {
	const error = {};
	let start = 5;
	for (let i = 5; i < x.length - 1; i++) if (x[i] === 0) {
		error[errorFields[x[start]]] = x.toString("utf8", start + 1, i);
		start = i + 1;
	}
	return error;
}
function md5(x) {
	return crypto.createHash("md5").update(x).digest("hex");
}
function hmac(key, x) {
	return crypto.createHmac("sha256", key).update(x).digest();
}
function sha256(x) {
	return crypto.createHash("sha256").update(x).digest();
}
function xor(a, b) {
	const length = Math.max(a.length, b.length);
	const buffer = Buffer.allocUnsafe(length);
	for (let i = 0; i < length; i++) buffer[i] = a[i] ^ b[i];
	return buffer;
}
function timer(fn, seconds) {
	seconds = typeof seconds === "function" ? seconds() : seconds;
	if (!seconds) return {
		cancel: noop$1,
		start: noop$1
	};
	let timer;
	return {
		cancel() {
			timer && (clearTimeout(timer), timer = null);
		},
		start() {
			timer && clearTimeout(timer);
			timer = setTimeout(done, seconds * 1e3, arguments);
		}
	};
	function done(args) {
		fn.apply(null, args);
		timer = null;
	}
}
const noop = () => {};
function Subscribe(postgres, options) {
	const subscribers = /* @__PURE__ */ new Map(), slot = "postgresjs_" + Math.random().toString(36).slice(2), state = {};
	let connection, stream, ended = false;
	const sql = subscribe.sql = postgres({
		...options,
		transform: {
			column: {},
			value: {},
			row: {}
		},
		max: 1,
		fetch_types: false,
		idle_timeout: null,
		max_lifetime: null,
		connection: {
			...options.connection,
			replication: "database"
		},
		onclose: async function() {
			if (ended) return;
			stream = null;
			state.pid = state.secret = void 0;
			connected(await init(sql, slot, options.publications));
			subscribers.forEach((event) => event.forEach(({ onsubscribe }) => onsubscribe()));
		},
		no_subscribe: true
	});
	const end = sql.end, close = sql.close;
	sql.end = async () => {
		ended = true;
		stream && await new Promise((r) => (stream.once("close", r), stream.end()));
		return end();
	};
	sql.close = async () => {
		stream && await new Promise((r) => (stream.once("close", r), stream.end()));
		return close();
	};
	return subscribe;
	async function subscribe(event, fn, onsubscribe = noop, onerror = noop) {
		event = parseEvent(event);
		if (!connection) connection = init(sql, slot, options.publications);
		const subscriber = {
			fn,
			onsubscribe
		};
		const fns = subscribers.has(event) ? subscribers.get(event).add(subscriber) : subscribers.set(event, /* @__PURE__ */ new Set([subscriber])).get(event);
		const unsubscribe = () => {
			fns.delete(subscriber);
			fns.size === 0 && subscribers.delete(event);
		};
		return connection.then((x) => {
			connected(x);
			onsubscribe();
			stream && stream.on("error", onerror);
			return {
				unsubscribe,
				state,
				sql
			};
		});
	}
	function connected(x) {
		stream = x.stream;
		state.pid = x.state.pid;
		state.secret = x.state.secret;
	}
	async function init(sql, slot, publications) {
		if (!publications) throw new Error("Missing publication names");
		const xs = await sql.unsafe(`CREATE_REPLICATION_SLOT ${slot} TEMPORARY LOGICAL pgoutput NOEXPORT_SNAPSHOT`);
		const [x] = xs;
		const stream = await sql.unsafe(`START_REPLICATION SLOT ${slot} LOGICAL ${x.consistent_point} (proto_version '1', publication_names '${publications}')`).writable();
		const state = { lsn: Buffer.concat(x.consistent_point.split("/").map((x) => Buffer.from(("00000000" + x).slice(-8), "hex"))) };
		stream.on("data", data);
		stream.on("error", error);
		stream.on("close", sql.close);
		return {
			stream,
			state: xs.state
		};
		function error(e) {
			console.error("Unexpected error during logical streaming - reconnecting", e);
		}
		function data(x) {
			if (x[0] === 119) parse(x.subarray(25), state, sql.options.parsers, handle, options.transform);
			else if (x[0] === 107 && x[17]) {
				state.lsn = x.subarray(1, 9);
				pong();
			}
		}
		function handle(a, b) {
			const path = b.relation.schema + "." + b.relation.table;
			call("*", a, b);
			call("*:" + path, a, b);
			b.relation.keys.length && call("*:" + path + "=" + b.relation.keys.map((x) => a[x.name]), a, b);
			call(b.command, a, b);
			call(b.command + ":" + path, a, b);
			b.relation.keys.length && call(b.command + ":" + path + "=" + b.relation.keys.map((x) => a[x.name]), a, b);
		}
		function pong() {
			const x = Buffer.alloc(34);
			x[0] = "r".charCodeAt(0);
			x.fill(state.lsn, 1);
			x.writeBigInt64BE(BigInt(Date.now() - Date.UTC(2e3, 0, 1)) * BigInt(1e3), 25);
			stream.write(x);
		}
	}
	function call(x, a, b) {
		subscribers.has(x) && subscribers.get(x).forEach(({ fn }) => fn(a, b, x));
	}
}
function Time(x) {
	return new Date(Date.UTC(2e3, 0, 1) + Number(x / BigInt(1e3)));
}
function parse(x, state, parsers, handle, transform) {
	const char = (acc, [k, v]) => (acc[k.charCodeAt(0)] = v, acc);
	Object.entries({
		R: (x) => {
			let i = 1;
			const r = state[x.readUInt32BE(i)] = {
				schema: x.toString("utf8", i += 4, i = x.indexOf(0, i)) || "pg_catalog",
				table: x.toString("utf8", i + 1, i = x.indexOf(0, i + 1)),
				columns: Array(x.readUInt16BE(i += 2)),
				keys: []
			};
			i += 2;
			let columnIndex = 0, column;
			while (i < x.length) {
				column = r.columns[columnIndex++] = {
					key: x[i++],
					name: transform.column.from ? transform.column.from(x.toString("utf8", i, i = x.indexOf(0, i))) : x.toString("utf8", i, i = x.indexOf(0, i)),
					type: x.readUInt32BE(i += 1),
					parser: parsers[x.readUInt32BE(i)],
					atttypmod: x.readUInt32BE(i += 4)
				};
				column.key && r.keys.push(column);
				i += 4;
			}
		},
		Y: () => {},
		O: () => {},
		B: (x) => {
			state.date = Time(x.readBigInt64BE(9));
			state.lsn = x.subarray(1, 9);
		},
		I: (x) => {
			let i = 1;
			const relation = state[x.readUInt32BE(i)];
			const { row } = tuples(x, relation.columns, i += 7, transform);
			handle(row, {
				command: "insert",
				relation
			});
		},
		D: (x) => {
			let i = 1;
			const relation = state[x.readUInt32BE(i)];
			i += 4;
			const key = x[i] === 75;
			handle(key || x[i] === 79 ? tuples(x, relation.columns, i += 3, transform).row : null, {
				command: "delete",
				relation,
				key
			});
		},
		U: (x) => {
			let i = 1;
			const relation = state[x.readUInt32BE(i)];
			i += 4;
			const key = x[i] === 75;
			const xs = key || x[i] === 79 ? tuples(x, relation.columns, i += 3, transform) : null;
			xs && (i = xs.i);
			const { row } = tuples(x, relation.columns, i + 3, transform);
			handle(row, {
				command: "update",
				relation,
				key,
				old: xs && xs.row
			});
		},
		T: () => {},
		C: () => {}
	}).reduce(char, {})[x[0]](x);
}
function tuples(x, columns, xi, transform) {
	let type, column, value;
	const row = transform.raw ? new Array(columns.length) : {};
	for (let i = 0; i < columns.length; i++) {
		type = x[xi++];
		column = columns[i];
		value = type === 110 ? null : type === 117 ? void 0 : column.parser === void 0 ? x.toString("utf8", xi + 4, xi += 4 + x.readUInt32BE(xi)) : column.parser.array === true ? column.parser(x.toString("utf8", xi + 5, xi += 4 + x.readUInt32BE(xi))) : column.parser(x.toString("utf8", xi + 4, xi += 4 + x.readUInt32BE(xi)));
		transform.raw ? row[i] = transform.raw === true ? value : transform.value.from ? transform.value.from(value, column) : value : row[column.name] = transform.value.from ? transform.value.from(value, column) : value;
	}
	return {
		i: xi,
		row: transform.row.from ? transform.row.from(row) : row
	};
}
function parseEvent(x) {
	const xs = x.match(/^(\*|insert|update|delete)?:?([^.]+?\.?[^=]+)?=?(.+)?/i) || [];
	if (!xs) throw new Error("Malformed subscribe pattern: " + x);
	const [, command, path, key] = xs;
	return (command || "*") + (path ? ":" + (path.indexOf(".") === -1 ? "public." + path : path) : "") + (key ? "=" + key : "");
}
function largeObject(sql, oid, mode = 393216) {
	return new Promise(async (resolve, reject) => {
		await sql.begin(async (sql) => {
			let finish;
			!oid && ([{oid}] = await sql`select lo_creat(-1) as oid`);
			const [{ fd }] = await sql`select lo_open(${oid}, ${mode}) as fd`;
			const lo = {
				writable,
				readable,
				close: () => sql`select lo_close(${fd})`.then(finish),
				tell: () => sql`select lo_tell64(${fd})`,
				read: (x) => sql`select loread(${fd}, ${x}) as data`,
				write: (x) => sql`select lowrite(${fd}, ${x})`,
				truncate: (x) => sql`select lo_truncate64(${fd}, ${x})`,
				seek: (x, whence = 0) => sql`select lo_lseek64(${fd}, ${x}, ${whence})`,
				size: () => sql`
          select
            lo_lseek64(${fd}, location, 0) as position,
            seek.size
          from (
            select
              lo_lseek64($1, 0, 2) as size,
              tell.location
            from (select lo_tell64($1) as location) tell
          ) seek
        `
			};
			resolve(lo);
			return new Promise(async (r) => finish = r);
			async function readable({ highWaterMark = 16384, start = 0, end = 1e400 } = {}) {
				let max = end - start;
				start && await lo.seek(start);
				return new Stream.Readable({
					highWaterMark,
					async read(size) {
						const l = size > max ? size - max : size;
						max -= size;
						const [{ data }] = await lo.read(l);
						this.push(data);
						if (data.length < size) this.push(null);
					}
				});
			}
			async function writable({ highWaterMark = 16384, start = 0 } = {}) {
				start && await lo.seek(start);
				return new Stream.Writable({
					highWaterMark,
					write(chunk, encoding, callback) {
						lo.write(chunk).then(() => callback(), callback);
					}
				});
			}
		}).catch(reject);
	});
}
Object.assign(Postgres, {
	PostgresError,
	toPascal,
	pascal,
	toCamel,
	camel,
	toKebab,
	kebab,
	fromPascal,
	fromCamel,
	fromKebab,
	BigInt: {
		to: 20,
		from: [20],
		parse: (x) => BigInt(x),
		serialize: (x) => x.toString()
	}
});
var src_default = Postgres;
function Postgres(a, b) {
	const options = parseOptions(a, b), subscribe = options.no_subscribe || Subscribe(Postgres, { ...options });
	let ending = false;
	const queries = queue_default(), connecting = queue_default(), reserved = queue_default(), closed = queue_default(), ended = queue_default(), open = queue_default(), busy = queue_default(), full = queue_default(), queues = {
		connecting,
		reserved,
		closed,
		ended,
		open,
		busy,
		full
	};
	const connections = [...Array(options.max)].map(() => connection_default(options, queues, {
		onopen,
		onend,
		onclose
	}));
	const sql = Sql(handler);
	Object.assign(sql, {
		get parameters() {
			return options.parameters;
		},
		largeObject: largeObject.bind(null, sql),
		subscribe,
		CLOSE,
		END: CLOSE,
		PostgresError,
		options,
		reserve,
		listen,
		begin,
		close,
		end
	});
	return sql;
	function Sql(handler) {
		handler.debug = options.debug;
		Object.entries(options.types).reduce((acc, [name, type]) => {
			acc[name] = (x) => new Parameter(x, type.to);
			return acc;
		}, typed);
		Object.assign(sql, {
			types: typed,
			typed,
			unsafe,
			notify,
			array,
			json,
			file
		});
		return sql;
		function typed(value, type) {
			return new Parameter(value, type);
		}
		function sql(strings, ...args) {
			return strings && Array.isArray(strings.raw) ? new Query(strings, args, handler, cancel) : typeof strings === "string" && !args.length ? new Identifier(options.transform.column.to ? options.transform.column.to(strings) : strings) : new Builder(strings, args);
		}
		function unsafe(string, args = [], options = {}) {
			arguments.length === 2 && !Array.isArray(args) && (options = args, args = []);
			return new Query([string], args, handler, cancel, {
				prepare: false,
				...options,
				simple: "simple" in options ? options.simple : args.length === 0
			});
		}
		function file(path, args = [], options = {}) {
			arguments.length === 2 && !Array.isArray(args) && (options = args, args = []);
			return new Query([], args, (query) => {
				fs.readFile(path, "utf8", (err, string) => {
					if (err) return query.reject(err);
					query.strings = [string];
					handler(query);
				});
			}, cancel, {
				...options,
				simple: "simple" in options ? options.simple : args.length === 0
			});
		}
	}
	async function listen(name, fn, onlisten) {
		const listener = {
			fn,
			onlisten
		};
		const sql = listen.sql || (listen.sql = Postgres({
			...options,
			max: 1,
			idle_timeout: null,
			max_lifetime: null,
			fetch_types: false,
			onclose() {
				Object.entries(listen.channels).forEach(([name, { listeners }]) => {
					delete listen.channels[name];
					Promise.all(listeners.map((l) => listen(name, l.fn, l.onlisten).catch(() => {})));
				});
			},
			onnotify(c, x) {
				c in listen.channels && listen.channels[c].listeners.forEach((l) => l.fn(x));
			}
		}));
		const channels = listen.channels || (listen.channels = {});
		if (name in channels) {
			channels[name].listeners.push(listener);
			const result = await channels[name].result;
			listener.onlisten && listener.onlisten();
			return {
				state: result.state,
				unlisten
			};
		}
		channels[name] = {
			result: sql`listen ${sql.unsafe("\"" + name.replace(/"/g, "\"\"") + "\"")}`,
			listeners: [listener]
		};
		const result = await channels[name].result;
		listener.onlisten && listener.onlisten();
		return {
			state: result.state,
			unlisten
		};
		async function unlisten() {
			if (name in channels === false) return;
			channels[name].listeners = channels[name].listeners.filter((x) => x !== listener);
			if (channels[name].listeners.length) return;
			delete channels[name];
			return sql`unlisten ${sql.unsafe("\"" + name.replace(/"/g, "\"\"") + "\"")}`;
		}
	}
	async function notify(channel, payload) {
		return await sql`select pg_notify(${channel}, ${"" + payload})`;
	}
	async function reserve() {
		const queue = queue_default();
		const c = open.length ? open.shift() : await new Promise((resolve, reject) => {
			const query = {
				reserve: resolve,
				reject
			};
			queries.push(query);
			closed.length && connect(closed.shift(), query);
		});
		move(c, reserved);
		c.reserved = () => queue.length ? c.execute(queue.shift()) : move(c, reserved);
		c.reserved.release = true;
		const sql = Sql(handler);
		sql.release = () => {
			c.reserved = null;
			onopen(c);
		};
		return sql;
		function handler(q) {
			c.queue === full ? queue.push(q) : c.execute(q) || move(c, full);
		}
	}
	async function begin(options, fn) {
		!fn && (fn = options, options = "");
		const queries = queue_default();
		let savepoints = 0, connection, prepare = null, lost = null;
		try {
			await sql.unsafe("begin " + options.replace(/[^a-z ]/gi, ""), [], { onexecute }).execute();
			return await Promise.race([scope(connection, fn), new Promise((_, reject) => connection.onclose = (e) => {
				lost = e || Errors.connection("CONNECTION_CLOSED", options);
				while (queries.length) queries.shift().reject(lost);
				reject(e);
			})]);
		} catch (error) {
			throw error;
		}
		async function scope(c, fn, name) {
			const sql = Sql(handler);
			sql.savepoint = savepoint;
			sql.prepare = (x) => prepare = x.replace(/[^a-z0-9$-_. ]/gi);
			let uncaughtError, result;
			name && await sql`savepoint ${sql(name)}`;
			try {
				result = await new Promise((resolve, reject) => {
					const x = fn(sql);
					Promise.resolve(Array.isArray(x) ? Promise.all(x) : x).then(resolve, reject);
				});
				if (uncaughtError) throw uncaughtError;
			} catch (e) {
				await (name ? sql`rollback to ${sql(name)}` : sql`rollback`);
				throw e instanceof PostgresError && e.code === "25P02" && uncaughtError || e;
			}
			if (!name) prepare ? await sql`prepare transaction '${sql.unsafe(prepare)}'` : await sql`commit`;
			return result;
			function savepoint(name, fn) {
				if (name && Array.isArray(name.raw)) return savepoint((sql) => sql.apply(sql, arguments));
				arguments.length === 1 && (fn = name, name = null);
				return scope(c, fn, "s" + savepoints++ + (name ? "_" + name : ""));
			}
			function handler(q) {
				if (lost) return q.reject(lost);
				q.catch((e) => uncaughtError || (uncaughtError = e));
				c.queue === full ? queries.push(q) : c.execute(q) || move(c, full);
			}
		}
		function onexecute(c) {
			connection = c;
			move(c, reserved);
			c.reserved = () => queries.length ? c.execute(queries.shift()) : move(c, reserved);
		}
	}
	function move(c, queue) {
		c.queue.remove(c);
		queue.push(c);
		c.queue = queue;
		queue === open ? c.idleTimer.start() : c.idleTimer.cancel();
		return c;
	}
	function json(x) {
		return new Parameter(x, 3802);
	}
	function array(x, type) {
		if (!Array.isArray(x)) return array(Array.from(arguments));
		return new Parameter(x, type || (x.length ? inferType(x) || 25 : 0), options.shared.typeArrayMap);
	}
	function handler(query) {
		if (ending) return query.reject(Errors.connection("CONNECTION_ENDED", options, options));
		if (open.length) return go(open.shift(), query);
		if (closed.length) return connect(closed.shift(), query);
		busy.length ? go(busy.shift(), query) : queries.push(query);
	}
	function go(c, query) {
		return c.execute(query) ? move(c, busy) : move(c, full);
	}
	function cancel(query) {
		return new Promise((resolve, reject) => {
			query.state ? query.active ? connection_default(options).cancel(query.state, resolve, reject) : query.cancelled = {
				resolve,
				reject
			} : (queries.remove(query), query.cancelled = true, query.reject(Errors.generic("57014", "canceling statement due to user request")), resolve());
		});
	}
	async function end({ timeout = null } = {}) {
		if (ending) return ending;
		await 1;
		let timer;
		return ending = Promise.race([new Promise((r) => timeout !== null && (timer = setTimeout(destroy, timeout * 1e3, r))), Promise.all(connections.map((c) => c.end()).concat(listen.sql ? listen.sql.end({ timeout: 0 }) : [], subscribe.sql ? subscribe.sql.end({ timeout: 0 }) : []))]).then(() => clearTimeout(timer));
	}
	async function close() {
		await Promise.all(connections.map((c) => c.end()));
	}
	async function destroy(resolve) {
		await Promise.all(connections.map((c) => c.terminate()));
		while (queries.length) queries.shift().reject(Errors.connection("CONNECTION_DESTROYED", options));
		resolve();
	}
	function connect(c, query) {
		move(c, connecting);
		c.connect(query);
		return c;
	}
	function onend(c) {
		move(c, ended);
	}
	function onopen(c) {
		if (queries.length === 0) return move(c, open);
		let max = Math.ceil(queries.length / (connecting.length + 1)), ready = true;
		while (ready && queries.length && max-- > 0) {
			const query = queries.shift();
			if (query.reserve) return query.reserve(c);
			ready = c.execute(query);
		}
		ready ? move(c, busy) : move(c, full);
	}
	function onclose(c, e) {
		move(c, closed);
		c.reserved = null;
		c.onclose && (c.onclose(e), c.onclose = null);
		options.onclose && options.onclose(c.id);
		queries.length && connect(c, queries.shift());
	}
}
function parseOptions(a, b) {
	if (a && a.shared) return a;
	const env = process.env, o = (!a || typeof a === "string" ? b : a) || {}, { url, multihost } = parseUrl(a), query = [...url.searchParams].reduce((a, [b, c]) => (a[b] = c, a), {}), host = o.hostname || o.host || multihost || url.hostname || env.PGHOST || "localhost", port = o.port || url.port || env.PGPORT || 5432, user = o.user || o.username || url.username || env.PGUSERNAME || env.PGUSER || osUsername();
	o.no_prepare && (o.prepare = false);
	query.sslmode && (query.ssl = query.sslmode, delete query.sslmode);
	"timeout" in o && (console.log("The timeout option is deprecated, use idle_timeout instead"), o.idle_timeout = o.timeout);
	query.sslrootcert === "system" && (query.ssl = "verify-full");
	const ints = [
		"idle_timeout",
		"connect_timeout",
		"max_lifetime",
		"max_pipeline",
		"backoff",
		"keep_alive"
	];
	const defaults = {
		max: globalThis.Cloudflare ? 3 : 10,
		ssl: false,
		sslnegotiation: null,
		idle_timeout: null,
		connect_timeout: 30,
		max_lifetime,
		max_pipeline: 100,
		backoff,
		keep_alive: 60,
		prepare: true,
		debug: false,
		fetch_types: true,
		publications: "alltables",
		target_session_attrs: null
	};
	return {
		host: Array.isArray(host) ? host : host.split(",").map((x) => x.split(":")[0]),
		port: Array.isArray(port) ? port : host.split(",").map((x) => parseInt(x.split(":")[1] || port)),
		path: o.path || host.indexOf("/") > -1 && host + "/.s.PGSQL." + port,
		database: o.database || o.db || (url.pathname || "").slice(1) || env.PGDATABASE || user,
		user,
		pass: o.pass || o.password || url.password || env.PGPASSWORD || "",
		...Object.entries(defaults).reduce((acc, [k, d]) => {
			const value = k in o ? o[k] : k in query ? query[k] === "disable" || query[k] === "false" ? false : query[k] : env["PG" + k.toUpperCase()] || d;
			acc[k] = typeof value === "string" && ints.includes(k) ? +value : value;
			return acc;
		}, {}),
		connection: {
			application_name: env.PGAPPNAME || "postgres.js",
			...o.connection,
			...Object.entries(query).reduce((acc, [k, v]) => (k in defaults || (acc[k] = v), acc), {})
		},
		types: o.types || {},
		target_session_attrs: tsa(o, url, env),
		onnotice: o.onnotice,
		onnotify: o.onnotify,
		onclose: o.onclose,
		onparameter: o.onparameter,
		socket: o.socket,
		transform: parseTransform(o.transform || { undefined: void 0 }),
		parameters: {},
		shared: {
			retries: 0,
			typeArrayMap: {}
		},
		...mergeUserTypes(o.types)
	};
}
function tsa(o, url, env) {
	const x = o.target_session_attrs || url.searchParams.get("target_session_attrs") || env.PGTARGETSESSIONATTRS;
	if (!x || [
		"read-write",
		"read-only",
		"primary",
		"standby",
		"prefer-standby"
	].includes(x)) return x;
	throw new Error("target_session_attrs " + x + " is not supported");
}
function backoff(retries) {
	return (.5 + Math.random() / 2) * Math.min(3 ** retries / 100, 20);
}
function max_lifetime() {
	return 60 * (30 + Math.random() * 30);
}
function parseTransform(x) {
	return {
		undefined: x.undefined,
		column: {
			from: typeof x.column === "function" ? x.column : x.column && x.column.from,
			to: x.column && x.column.to
		},
		value: {
			from: typeof x.value === "function" ? x.value : x.value && x.value.from,
			to: x.value && x.value.to
		},
		row: {
			from: typeof x.row === "function" ? x.row : x.row && x.row.from,
			to: x.row && x.row.to
		}
	};
}
function parseUrl(url) {
	if (!url || typeof url !== "string") return { url: { searchParams: /* @__PURE__ */ new Map() } };
	let host = url;
	host = host.slice(host.indexOf("://") + 3).split(/[?/]/)[0];
	host = decodeURIComponent(host.slice(host.indexOf("@") + 1));
	const urlObj = new URL(url.replace(host, host.split(",")[0]));
	return {
		url: {
			username: decodeURIComponent(urlObj.username),
			password: decodeURIComponent(urlObj.password),
			host: urlObj.host,
			hostname: urlObj.hostname,
			port: urlObj.port,
			pathname: urlObj.pathname,
			searchParams: urlObj.searchParams
		},
		multihost: host.indexOf(",") > -1 && host
	};
}
function osUsername() {
	try {
		return y.userInfo().username;
	} catch (_) {
		return process.env.USERNAME || process.env.USER || process.env.LOGNAME;
	}
}
var PostgresJsDatabase = class extends PgAsyncDatabase {
	static [entityKind] = "PostgresJsDatabase";
};
function construct(client, config = {}) {
	const dateSerializer = (val) => val instanceof Date ? val.toISOString() : val;
	for (const type of [
		"1184",
		"1114",
		"1082",
		"1083"
	]) client.options.serializers[type] = dateSerializer;
	const dialect = new PgDialect({
		useJitMappers: jitCompatCheck(config.jit),
		codecs: config.codecs ?? postgresJsCodecs(client)
	});
	let logger;
	if (config.logger === true) logger = new DefaultLogger();
	else if (config.logger !== false) logger = config.logger;
	const relations = config.relations ?? {};
	const db = new PostgresJsDatabase(dialect, new PostgresJsSession(client, dialect, relations, {
		logger,
		paramsInErrors: config.paramsInErrors
	}), relations);
	db.$client = client;
	return db;
}
/**
* Requirements:
* - Sessions must use the ISO `DateStyle` (the default): temporal values of other `DateStyle`s throw
*
* Driver quirks:
* - Before `postgres` 4.0.0, `null` elements of arrays are decoded as `NaN` (numbers), `'NULL'` (text), `false`
*   (`boolean`) or throw (`json`, `jsonb`)
*/
function drizzle(...params) {
	if (typeof params[0] === "string") return construct(src_default(params[0]), params[1]);
	const { connection, client, ...DrizzlePgConfig } = params[0];
	if (client) return construct(client, DrizzlePgConfig);
	if (typeof connection === "object" && connection.url !== void 0) {
		const { url, ...config } = connection;
		return construct(src_default(url, config), DrizzlePgConfig);
	}
	return construct(src_default(connection), DrizzlePgConfig);
}
(function(_drizzle) {
	function mock(config) {
		return construct({
			options: { serializers: {} },
			json: (value) => value
		}, config);
	}
	_drizzle.mock = mock;
})(drizzle || (drizzle = {}));
export { DrizzleQueryError, alias, and, arrayOverlaps, asc, bigint, boolean, check, cosineDistance, count, customType, defineRelations, desc, drizzle, eq, exists, foreignKey, getColumns, gt, gte, inArray, index, integer, isNotNull, isNull, jsonb, lt, ne, not, notExists, notInArray, or, pgEnum, pgTable, primaryKey, sql, src_default, text, timestamp, union, uniqueIndex, vector };
