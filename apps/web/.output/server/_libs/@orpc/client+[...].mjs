function resolveMaybeOptionalOptions(rest) {
	return rest[0] ?? {};
}
/**
* Sequentially execute the function, if the previous execution is not completed, the next execution will be blocked
*/
function sequential(fn) {
	let lastOperationPromise = Promise.resolve();
	return (...args) => {
		return lastOperationPromise = lastOperationPromise.catch(() => {}).then(() => {
			return fn(...args);
		});
	};
}
function isAsyncIteratorObject(maybe) {
	if (!maybe || typeof maybe !== "object") return false;
	return "next" in maybe && typeof maybe.next === "function" && Symbol.asyncIterator in maybe && typeof maybe[Symbol.asyncIterator] === "function";
}
const asyncDisposeSymbol = Symbol.asyncDispose ?? Symbol.for("Symbol.asyncDispose");
var AsyncIteratorClass = class {
	isDone = false;
	isExecuteComplete = false;
	cleanup;
	next;
	constructor(next, cleanup) {
		this.cleanup = cleanup;
		this.next = sequential(async () => {
			if (this.isDone) return {
				done: true,
				value: void 0
			};
			let errorRef;
			try {
				const result = await next();
				if (this.isDone) return {
					done: true,
					value: void 0
				};
				if (result.done) this.isDone = true;
				return result;
			} catch (error) {
				if (this.isDone) return {
					done: true,
					value: void 0
				};
				errorRef = { value: error };
				this.isDone = true;
				throw error;
			} finally {
				if (this.isDone && !this.isExecuteComplete) {
					this.isExecuteComplete = true;
					await this.cleanup(errorRef ? {
						kind: "error",
						error: errorRef.value
					} : { kind: "success" });
				}
			}
		});
	}
	async return(value) {
		this.isDone = true;
		if (!this.isExecuteComplete) {
			this.isExecuteComplete = true;
			await this.cleanup({ kind: "cancelled" });
		}
		return {
			done: true,
			value
		};
	}
	async throw(error) {
		this.isDone = true;
		if (!this.isExecuteComplete) {
			this.isExecuteComplete = true;
			await this.cleanup({
				kind: "cancelled",
				error
			});
		}
		throw error;
	}
	[Symbol.asyncIterator]() {
		return this;
	}
};
Object.defineProperty(AsyncIteratorClass.prototype, asyncDisposeSymbol, {
	async value() {
		await this.return();
	},
	writable: true,
	configurable: true
});
/**
* Checks whether the value is non-primitive: a non-null object or a function.
*/
function isNonPrimitive(maybeObject) {
	if (!maybeObject) return false;
	const type = typeof maybeObject;
	return type === "object" || type === "function";
}
const GET_OR_BIND_CACHE = /* @__PURE__ */ new WeakMap();
function getOrBind(target, property, { bind = true } = {}) {
	const value = Reflect.get(target, property);
	if (!bind || typeof value !== "function") return value;
	let targetCache = GET_OR_BIND_CACHE.get(value);
	if (!targetCache) GET_OR_BIND_CACHE.set(value, targetCache = /* @__PURE__ */ new WeakMap());
	let bound = targetCache.get(target);
	if (!bound) targetCache.set(target, bound = value.bind(target));
	return bound;
}
function* getConstructors(value) {
	if (!isNonPrimitive(value)) return;
	let proto = Object.getPrototypeOf(value);
	while (proto !== null) {
		if (proto.constructor) yield proto.constructor;
		proto = Object.getPrototypeOf(proto);
	}
}
/**
* Checks whether a value is a plain object, including objects created with
* `Object.create(null)`.
*/
function isPlainObject(value) {
	if (!value || typeof value !== "object") return false;
	const proto = Object.getPrototypeOf(value);
	return proto === Object.prototype || !proto || !proto.constructor;
}
/**
* Returns `object[key]` only when it is an own property, so keys like
* `toString` do not resolve through the prototype chain.
*/
function getOwn(object, key) {
	return Object.hasOwn(object, key) ? object[key] : void 0;
}
/**
* Sets `object[key]`, defining `__proto__` as an own property instead of re-parenting the object.
*/
function setOwn(object, key, value) {
	if (key === "__proto__") Object.defineProperty(object, key, {
		value,
		writable: true,
		enumerable: true,
		configurable: true
	});
	else object[key] = value;
}
/**
* Merges two values by copying the second over the first, repeating the merge one level deeper for
* nested plain objects. Anything that is not a pair of plain objects is replaced by the second one.
*/
function mergeTwoLevels(first, second) {
	if (!isPlainObject(first) || !isPlainObject(second)) return second;
	const result = {
		...first,
		...second
	};
	for (const key of Object.keys(second)) {
		if (!Object.hasOwn(first, key)) continue;
		const firstValue = first[key];
		const secondValue = second[key];
		if (isPlainObject(firstValue) && isPlainObject(secondValue)) result[key] = {
			...firstValue,
			...secondValue
		};
	}
	return result;
}
function omit(obj, keys) {
	const result = { ...obj };
	for (const key of keys) delete result[key];
	return result;
}
function isPropertyKey(value) {
	const type = typeof value;
	return type === "string" || type === "number" || type === "symbol";
}
const NullProtoObj = /* @__PURE__ */ (() => {
	const e = function() {};
	e.prototype = Object.create(null);
	Object.freeze(e.prototype);
	return e;
})();
/**
* Returns an object containing all methods of the given object, with each
* method bound to the original object instance.
*
* Methods are collected from both the object itself and its prototype chain
* (excluding `Object.prototype` and the `constructor` property).
*/
function bindMethods(obj, options = {}) {
	const unbound = new Set(options.unbound);
	const methods = new NullProtoObj();
	let current = obj;
	while (current && current !== Object.prototype) {
		for (const key of Object.getOwnPropertyNames(current)) {
			if (key === "constructor" || key in methods) continue;
			const val = getOrBind(obj, key, { bind: !unbound.has(key) });
			if (typeof val === "function") methods[key] = val;
		}
		for (const sym of Object.getOwnPropertySymbols(current)) {
			if (sym in methods) continue;
			const val = getOrBind(obj, sym, { bind: !unbound.has(sym) });
			if (typeof val === "function") methods[sym] = val;
		}
		current = Object.getPrototypeOf(current);
	}
	return methods;
}
function isAbortError(error) {
	return error instanceof Error && error.name.includes("Abort");
}
function once(fn) {
	let cached;
	return () => {
		if (cached) return cached.result;
		const result = fn();
		cached = { result };
		return result;
	};
}
const TRACER_SYMBOL = /* @__PURE__ */ Symbol.for("ORPC_TRACER");
function getTracer() {
	return globalThis[TRACER_SYMBOL];
}
function startSpan(options) {
	const tracer = getTracer();
	if (!tracer) return;
	if (typeof options === "string") return tracer.startSpan(options);
	return tracer.startSpan(options.name, options.parent);
}
function recordSpanError(span, error) {
	if (!span) return;
	span.recordException(isAbortError(error) ? "info" : "error", error);
}
function runWithSpan(options, fn) {
	const tracer = getTracer();
	if (!tracer) try {
		return Promise.resolve(fn());
	} catch (e) {
		return Promise.reject(e);
	}
	return runWithTracerSpan(tracer, options, fn);
}
async function runWithTracerSpan(tracer, options, fn) {
	const name = typeof options === "string" ? options : options.name;
	const parent = typeof options === "string" ? void 0 : options.parent;
	return tracer.startActiveSpan(name, parent, async (span) => {
		try {
			return await fn(span);
		} catch (e) {
			recordSpanError(span, e);
			throw e;
		} finally {
			span.end();
		}
	});
}
function runInSpanContext(span, fn) {
	const tracer = getTracer();
	if (!span || !tracer) return fn();
	return tracer.withActiveSpan(span, fn);
}
function wrapAsyncIterator(iterator, { runWith, mapResult, mapError, onError, onFinish }) {
	runWith ??= (run) => run();
	let isDone;
	return new AsyncIteratorClass(async () => {
		try {
			let result;
			try {
				result = await runWith(() => iterator.next());
				isDone = result.done;
			} catch (error) {
				isDone = true;
				throw error;
			}
			return mapResult ? await mapResult(result) : result;
		} catch (error) {
			await onError?.(error);
			throw mapError ? await mapError(error) : error;
		}
	}, async (_state) => {
		try {
			if (!isDone) try {
				await runWith(async () => iterator.return?.());
			} catch (error) {
				await onError?.(error);
				throw error;
			}
		} finally {
			await onFinish?.();
		}
	});
}
function traceAsyncIterator(options, iterator) {
	const getSpan = once(() => startSpan(options));
	return wrapAsyncIterator(iterator, {
		runWith: (run) => runInSpanContext(getSpan(), run),
		mapResult(result) {
			getSpan()?.addEvent(result.done ? "completed" : "yielded");
			return result;
		},
		onError(error) {
			recordSpanError(getSpan(), error);
		},
		onFinish() {
			getSpan()?.end();
		}
	});
}
var EventStreamEncoderError = class extends TypeError {};
const EVENT_STREAM_LINE_ENDING_REGEX = /\r\n|[\n\r]/;
const EVENT_STREAM_INVALID_ID_CHAR_REGEX = /[\r\n\0]/;
function containsEventStreamLineBreak(value) {
	return EVENT_STREAM_LINE_ENDING_REGEX.test(value);
}
function isEventStreamMessageId(maybe) {
	return typeof maybe === "string" && !EVENT_STREAM_INVALID_ID_CHAR_REGEX.test(maybe);
}
function isEventStreamMessageRetry(maybe) {
	return Number.isInteger(maybe) && maybe >= 0;
}
function isEventStreamMessageComment(maybe) {
	return typeof maybe === "string" && !containsEventStreamLineBreak(maybe);
}
function assertEventStreamMessageId(id) {
	if (!isEventStreamMessageId(id)) throw new EventStreamEncoderError("Event's id must not contain a carriage return, newline or NULL character");
}
function assertEventStreamMessageRetry(retry) {
	if (!isEventStreamMessageRetry(retry)) throw new EventStreamEncoderError("Event's retry must be a integer and >= 0");
}
function assertEventStreamMessageComment(comment) {
	if (!isEventStreamMessageComment(comment)) throw new EventStreamEncoderError("Event's comment must not contain a carriage return or newline character");
}
const EVENT_META_SYMBOL = Symbol.for("STANDARD_SERVER_EVENT_META");
const EVENT_SOURCE_SYMBOL = Symbol.for("STANDARD_SERVER_EVENT_SOURCE");
/**
* Returns a new iterator *event value* with attached, validated metadata.
*/
function withEventMeta(container, meta) {
	let assertedMeta;
	if (meta.id !== void 0) {
		assertEventStreamMessageId(meta.id);
		assertedMeta ??= {};
		assertedMeta.id = meta.id;
	}
	if (meta.retry !== void 0) {
		assertEventStreamMessageRetry(meta.retry);
		assertedMeta ??= {};
		assertedMeta.retry = meta.retry;
	}
	if (meta.comments !== void 0) {
		for (const comment of meta.comments) assertEventStreamMessageComment(comment);
		assertedMeta ??= {};
		assertedMeta.comments = meta.comments;
	}
	if (!assertedMeta) return container;
	return new Proxy(container, { get(target, prop, _receiver) {
		if (prop === EVENT_SOURCE_SYMBOL) return target;
		if (prop === EVENT_META_SYMBOL) return assertedMeta;
		return getOrBind(target, prop, { bind: prop !== "constructor" });
	} });
}
/**
* Retrieves metadata attached to a single iterator event value.
*/
function getEventMeta(container) {
	if (!isNonPrimitive(container)) return;
	return container[EVENT_META_SYMBOL];
}
function wrapAsyncIteratorPreservingEventMeta(iterator, { mapResult, mapError, ...rest }) {
	return wrapAsyncIterator(iterator, {
		...rest,
		mapResult: mapResult && (async (result) => {
			const mapped = await mapResult(result);
			if (mapped.value !== result.value) {
				const meta = getEventMeta(result.value);
				if (meta && isNonPrimitive(mapped.value)) return {
					done: mapped.done,
					value: withEventMeta(mapped.value, meta)
				};
			}
			return mapped;
		}),
		mapError: mapError && (async (error) => {
			const mapped = await mapError(error);
			if (mapped !== error) {
				const meta = getEventMeta(error);
				if (meta && isNonPrimitive(mapped)) return withEventMeta(mapped, meta);
			}
			return mapped;
		})
	});
}
/**
* Property names that should resolve to the underlying value instead of
* continuing recursive proxy traversal.
*
* These properties are commonly accessed automatically by JavaScript runtimes,
* language features, or third-party libraries. Returning another recursive
* proxy for them can cause unexpected behavior, compatibility issues, or
* infinite proxy chains.
*/
const RECURSIVE_CLIENT_UNWRAP_KEYS = /* @__PURE__ */ new Set([
	"then",
	"bind",
	"call",
	"apply",
	"valueOf",
	"toString",
	"toJSON"
]);
/**
* Default mapping between common oRPC error codes and HTTP status codes.
* Handlers use it to determine response status codes; spread it to build custom `errorStatuses`.
*
* @see {@link https://orpc.dev/docs/rpc/handler#custom-error-response | RPC Handler - Custom Error Response}
* @see {@link https://orpc.dev/docs/openapi/handler#custom-error-response | OpenAPI Handler - Custom Error Response}
*/
const COMMON_ERROR_STATUSES = {
	BAD_REQUEST: 400,
	UNAUTHORIZED: 401,
	PAYMENT_REQUIRED: 402,
	FORBIDDEN: 403,
	NOT_FOUND: 404,
	METHOD_NOT_SUPPORTED: 405,
	NOT_ACCEPTABLE: 406,
	TIMEOUT: 408,
	CONFLICT: 409,
	GONE: 410,
	LENGTH_REQUIRED: 411,
	PRECONDITION_FAILED: 412,
	PAYLOAD_TOO_LARGE: 413,
	UNSUPPORTED_MEDIA_TYPE: 415,
	UNPROCESSABLE_CONTENT: 422,
	PRECONDITION_REQUIRED: 428,
	TOO_MANY_REQUESTS: 429,
	CLIENT_CLOSED_REQUEST: 499,
	INTERNAL_SERVER_ERROR: 500,
	NOT_IMPLEMENTED: 501,
	BAD_GATEWAY: 502,
	SERVICE_UNAVAILABLE: 503,
	GATEWAY_TIMEOUT: 504
};
let ORPCErrorConstructors;
/**
* Typed error carrying a `code`, a `message`, and optional `data`.
* Throw it from handlers or middleware to produce typed error responses on the client.
*
* @see {@link https://orpc.dev/docs/error-handling#orpcerror-class | Error Handling - ORPCError Class}
*/
var ORPCError = class ORPCError extends Error {
	/**
	* Placed inside a static block (rather than at module level) to ensure this
	* registration is treated as part of the class definition by bundlers.
	*
	* With `"sideEffects": false` in package.json, bundlers like webpack/Rollup
	* are allowed to tree-shake any module-level statements that appear to have
	* no consumers. A free-floating `globalORPCErrorConstructors.add(ORPCError)`
	* at module level could be dropped entirely if the bundler decides the module
	* is only partially used.
	*
	* By placing this inside `static {}`, the registration becomes inseparable
	* from the class body itself — a bundler cannot include `ORPCError` without
	* executing this block.
	*
	* @see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/Static_initialization_blocks
	*/
	static {
		/**
		* Store all ORPCError constructors
		* for workaround of instanceof check in case multiple dependency graphs exist
		*/
		const ORPC_ERROR_CONSTRUCTORS_SYMBOL = Symbol.for("ORPC_ERROR_CONSTRUCTORS");
		globalThis[ORPC_ERROR_CONSTRUCTORS_SYMBOL] ??= /* @__PURE__ */ new WeakSet();
		ORPCErrorConstructors = globalThis[ORPC_ERROR_CONSTRUCTORS_SYMBOL];
		ORPCErrorConstructors.add(ORPCError);
	}
	/**
	* @remarks
	* **Note**: The `__brand` property is used for type branding, helping TypeScript distinguish
	* an `ORPCError` instance from plain objects with a similar structure.
	*/
	name = "ORPCError";
	/**
	* Indicates whether the error matches a definition in the procedure's `.errors` map,
	* which makes its type inferable on the client.
	*/
	defined = false;
	code;
	data;
	constructor(code, ...rest) {
		const options = resolveMaybeOptionalOptions(rest);
		const message = options.message ?? codeToMessage(code);
		super(message, options);
		this.code = code;
		this.data = options.data;
	}
	toJSON() {
		return {
			defined: this.defined,
			code: this.code,
			message: this.message,
			data: this.data
		};
	}
	/**
	* Workaround for Next.js where different contexts use separate
	* dependency graphs, causing multiple ORPCError constructors existing and breaking
	* `instanceof` checks across contexts.
	*
	* This is particularly problematic with "Optimized SSR", where orpc-client
	* executes in one context but is invoked from another. When an error is thrown
	* in the execution context, `instanceof ORPCError` checks fail in the
	* invocation context due to separate class constructors.
	*
	* @todo Remove this and related code if Next.js resolves the multiple dependency graph issue.
	*/
	static [Symbol.hasInstance](instance) {
		if (!ORPCErrorConstructors.has(this)) return super[Symbol.hasInstance](instance);
		for (const constructor of getConstructors(instance)) if (ORPCErrorConstructors.has(constructor)) return true;
		return false;
	}
};
function codeToMessage(code) {
	return code.split("_").map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(" ");
}
/**
* Clones an `ORPCError` while preserving its prototype chain, so instances of
* `ORPCError` subclasses remain `instanceof` their class.
*
* Limitation: subclass constructors are not re-run, so private fields
* (`#field`) are not carried over and subclass members that read them
* will throw on the clone.
*/
function cloneORPCError(error) {
	const cloned = new ORPCError(error.code, {
		message: error.message,
		data: error.data,
		cause: error.cause
	});
	Object.setPrototypeOf(cloned, Object.getPrototypeOf(error));
	Object.defineProperties(cloned, Object.getOwnPropertyDescriptors(error));
	cloned.stack = error.stack;
	return cloned;
}
export { COMMON_ERROR_STATUSES, ORPCError, RECURSIVE_CLIENT_UNWRAP_KEYS, bindMethods, cloneORPCError, getOwn, getTracer, isAsyncIteratorObject, isNonPrimitive, isPropertyKey, mergeTwoLevels, omit, once, recordSpanError, resolveMaybeOptionalOptions, runInSpanContext, runWithSpan, setOwn, startSpan, traceAsyncIterator, withEventMeta, wrapAsyncIteratorPreservingEventMeta };
