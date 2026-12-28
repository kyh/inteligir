import { ORPCError, RECURSIVE_CLIENT_UNWRAP_KEYS, cloneORPCError, getOwn, isAsyncIteratorObject, isNonPrimitive, isPropertyKey, resolveMaybeOptionalOptions, setOwn, wrapAsyncIteratorPreservingEventMeta } from "./client+[...].mjs";
function toArray(value) {
	return Array.isArray(value) ? value : value === void 0 || value === null ? [] : [value];
}
function mergeErrorMap(errorMap1, errorMap2) {
	return {
		...errorMap1,
		...errorMap2
	};
}
async function reconcileORPCError(map, error) {
	const config = getOwn(map, error.code);
	if (!config) {
		if (!error.defined) return error;
		const cloned = cloneORPCError(error);
		cloned.defined = false;
		return cloned;
	}
	if (!config.data) {
		if (error.defined) return error;
		const cloned = cloneORPCError(error);
		cloned.defined = true;
		return cloned;
	}
	const validated = await config.data["~standard"].validate(error.data);
	if (validated.issues) {
		if (!error.defined) return error;
		const cloned = cloneORPCError(error);
		cloned.defined = false;
		return cloned;
	}
	if (error.data === validated.value && error.defined) return error;
	const cloned = cloneORPCError(error);
	cloned.data = validated.value;
	cloned.defined = true;
	return cloned;
}
const HIDDEN_META_PLUGINS_SYMBOL = /* @__PURE__ */ Symbol.for("ORPC_HIDDEN_META_PLUGINS");
function getHiddenMetaPlugins(container) {
	if (!isNonPrimitive(container)) return;
	return container[HIDDEN_META_PLUGINS_SYMBOL];
}
function resolveMetaPlugins(baseMeta, existingPlugins, incomingPlugins) {
	existingPlugins = toArray(existingPlugins);
	incomingPlugins = toArray(incomingPlugins);
	let meta = baseMeta;
	for (const plugin of incomingPlugins) if (plugin.init) meta = plugin.init(meta);
	const plugins = [...existingPlugins, ...incomingPlugins];
	for (const plugin of plugins) if (plugin.apply) meta = plugin.apply(meta);
	return [meta, plugins];
}
var ProcedureContract = class ProcedureContract {
	"~orpc";
	"constructor"(def) {
		this["~orpc"] = def;
	}
	/**
	* Checks if the given instance satisfies the {@link ProcedureContract} class/interface.
	*/
	static [Symbol.hasInstance](instance) {
		if (Function.prototype[Symbol.hasInstance].call(this, instance)) return true;
		if (this !== ProcedureContract) return false;
		return isNonPrimitive(instance) && isNonPrimitive(instance["~orpc"]) && isNonPrimitive(instance["~orpc"].errorMap) && isNonPrimitive(instance["~orpc"].meta) && (instance["~orpc"].inputSchemas === void 0 || Array.isArray(instance["~orpc"].inputSchemas)) && (instance["~orpc"].outputSchemas === void 0 || Array.isArray(instance["~orpc"].outputSchemas));
	}
};
/**
* Add capabilities without changing identity of the router contract
*/
function augmentRouterContract(router, options) {
	if (router instanceof ProcedureContract) {
		const [meta, metaPlugins] = resolveMetaPlugins(options.meta, options.metaPlugins, router["~orpc"].metaPlugins);
		return new ProcedureContract({
			...router["~orpc"],
			errorMap: mergeErrorMap(options.errorMap, router["~orpc"].errorMap),
			meta,
			metaPlugins
		});
	}
	if (!isNonPrimitive(router)) return router;
	const enhanced = {};
	for (const key of Object.keys(router)) setOwn(enhanced, key, augmentRouterContract(router[key], options));
	return enhanced;
}
/**
* The oRPC contract builder. Chain methods like `.input`, `.errors`, and
* `.output` to define procedure contracts, then compose them into router
* contracts.
*
* @see {@link https://orpc.dev/docs/contract/procedure | Procedure Contract}
*/
const oc = /* @__PURE__ */ class ContractBuilder extends ProcedureContract {
	/**
	* Private constructor to prevent direct instantiation.
	* Use the static `create` method to initialize a new instance with a safe initial definition.
	*/
	constructor(definition) {
		super(definition);
	}
	/**
	* Creates a fresh contract builder with an empty definition.
	* Prefer the exported `oc` instance over calling this directly.
	*
	* @see {@link https://orpc.dev/docs/contract/procedure | Procedure Contract}
	*/
	static create() {
		return new ContractBuilder({
			errorMap: {},
			meta: {}
		});
	}
	/**
	* Applies metadata plugins to contracts built from this builder.
	*
	* @see {@link https://orpc.dev/docs/contract/procedure#metadata | Procedure Contract - Metadata}
	*/
	meta(...plugins) {
		const [meta, metaPlugins] = resolveMetaPlugins(this["~orpc"].meta, this["~orpc"].metaPlugins, plugins);
		return new ContractBuilder({
			...this["~orpc"],
			meta,
			metaPlugins
		});
	}
	/**
	* Defines typesafe errors that implementations of this contract can throw.
	*
	* @see {@link https://orpc.dev/docs/contract/procedure#typesafe-errors | Procedure Contract - Typesafe Errors}
	*/
	errors(errors) {
		let result = new ContractBuilder({
			...this["~orpc"],
			errorMap: mergeErrorMap(this["~orpc"].errorMap, errors)
		});
		const plugins = getHiddenMetaPlugins(errors);
		if (plugins) result = result.meta(...plugins);
		return result;
	}
	/**
	* Defines the input schema used to validate and type the procedure input.
	*
	* @see {@link https://orpc.dev/docs/contract/procedure#inputoutput-validation | Procedure Contract - Input/Output Validation}
	*/
	input(schema) {
		let result = new ContractBuilder({
			...this["~orpc"],
			inputSchemas: [...toArray(this["~orpc"].inputSchemas), schema]
		});
		const plugins = getHiddenMetaPlugins(schema);
		if (plugins) result = result.meta(...plugins);
		return result;
	}
	/**
	* Defines the output schema used to validate and type the procedure output.
	*
	* @see {@link https://orpc.dev/docs/contract/procedure#inputoutput-validation | Procedure Contract - Input/Output Validation}
	*/
	output(schema) {
		let result = new ContractBuilder({
			...this["~orpc"],
			outputSchemas: [...toArray(this["~orpc"].outputSchemas), schema]
		});
		const plugins = getHiddenMetaPlugins(schema);
		if (plugins) result = result.meta(...plugins);
		return result;
	}
	/**
	* Applies the builder's errors and metadata to every procedure contract in
	* the given router contract.
	*
	* @see {@link https://orpc.dev/docs/contract/router#extending-router | Router Contract - Extending Router}
	*/
	router(router) {
		return augmentRouterContract(router, this["~orpc"]);
	}
}.create();
/**
* Error thrown when input, output, or error data fails schema validation,
* carrying the standard-schema `issues` and the invalid data.
* Usually found as the `cause` of an `ORPCError`.
*
* @see {@link https://orpc.dev/docs/recipes/validation-customization | Validation Customization}
*/
var ValidationError = class extends Error {
	name = "ValidationError";
	/**
	* This array is readonly because the upstream Standard Schema returns readonly issues.
	*/
	issues;
	invalidData;
	constructor(options) {
		super(options.message, options);
		this.issues = options.issues;
		this.invalidData = options.invalidData;
	}
};
/**
* Create a schema for things can be trust without validation.
* You can optionally pass a map function for mapping
*
* @example
* ```ts
* const normal = type<number>()
* const withMap = type<number, string>(input => input.toString())
*```
*
* @see {@link https://orpc.dev/docs/procedure#type-utility | Procedure - type Utility}
*/
function type(...[map]) {
	return { "~standard": {
		vendor: "orpc",
		version: 1,
		async validate(value) {
			if (map) return { value: await map(value) };
			return { value };
		}
	} };
}
/**
* Keep only `message` and `path` of an issue (object path segments become `{ key }`),
* so it never echoes the input back to the client.
*/
function toPublicSchemaIssue(issue) {
	if (issue.path === void 0) return { message: issue.message };
	const path = [];
	for (const segment of issue.path) if (isPropertyKey(segment)) path.push(segment);
	else if (isNonPrimitive(segment) && isPropertyKey(segment.key)) path.push({ key: segment.key });
	else break;
	return {
		message: issue.message,
		path
	};
}
/**
* Creates a reusable error class ({@link ORPCErrorFactory}) for the given code,
* default message, and data schema.
*
* @example
* ```ts
* const RateLimitedError = error('RATE_LIMITED', {
*   message: 'You are being rate limited',
*   data: z.object({ retryAfter: z.number() }),
* })
*
* const procedure = os
*   .errors({ [RateLimitedError.code]: RateLimitedError })
*   .handler(() => {
*     throw new RateLimitedError({ data: { retryAfter: 60 } })
*   })
*
* try {
*   const output = call(procedure)
* } catch (error) {
*   if (error instanceof RateLimitedError) {
*     console.log(error.data.retryAfter)
*   }
* }
* ```
*
* @see {@link https://orpc.dev/docs/error-handling#error-factory | Error Handling - Error Factory}
*/
function error(code, { data: dataSchema, message } = {}) {
	const validateData = (schema, value) => {
		const result = schema["~standard"].validate(value);
		if (result instanceof Promise) throw new TypeError(`Error factory "${code}" does not support async data schemas.`);
		return result;
	};
	return class extends ORPCError {
		static code = code;
		static data = dataSchema ?? type();
		static message = message;
		constructor(...rest) {
			const options = resolveMaybeOptionalOptions(rest);
			let data = options.data;
			if (dataSchema) {
				const result = validateData(dataSchema, options.data);
				if (result.issues) throw new ValidationError({
					message: `Error factory "${code}" data validation failed`,
					issues: result.issues,
					invalidData: options.data
				});
				data = result.value;
			}
			super(code, {
				...options,
				message: options.message ?? message,
				data
			});
		}
		static [Symbol.hasInstance](instance) {
			if (Function.prototype[Symbol.hasInstance].call(this, instance)) return true;
			if (!(instance instanceof ORPCError)) return false;
			if (instance.code !== code) return false;
			if (dataSchema && validateData(dataSchema, instance.data).issues) return false;
			return true;
		}
	};
}
/**
* Creates a map of ORPC error constructors.
*
* The returned object is a `Proxy` that allows access to arbitrary error codes:
* - If the code exists in the provided `errorMap`, the corresponding constructor
*   will create a **defined** `ORPCError`.
* - If the code does not exist, a fallback `ORPCError` constructor is returned.
*
* The `in` operator can be used to check whether an error code is explicitly
* defined in the map.
*
* @example
* ```ts
* const errorMap = createORPCErrorConstructorMap({
*   NOT_FOUND: {
*     message: 'Not Found',
*   },
* })
*
* throw errorMap.NOT_FOUND()
* ```
*
* @see {@link https://orpc.dev/docs/error-handling#creating-defined-errors | Error Handling - Creating Defined Errors}
*/
function createORPCErrorConstructorMap(errorMap) {
	return new Proxy(errorMap, { get(target, code) {
		if (typeof code !== "string" || RECURSIVE_CLIENT_UNWRAP_KEYS.has(code)) return Reflect.get(target, code);
		const item = (...rest) => {
			const options = resolveMaybeOptionalOptions(rest);
			const config = getOwn(errorMap, code);
			const error = new ORPCError(code, {
				message: options.message ?? config?.message,
				data: options.data,
				cause: options.cause
			});
			if (config) error.defined = true;
			return error;
		};
		return item;
	} });
}
const ASYNC_ITERATOR_OBJECT_SCHEMA_DETAILS_SYMBOL = /* @__PURE__ */ Symbol.for("ORPC_ASYNC_ITERATOR_OBJECT_SCHEMA_DETAILS");
/**
* Defines a schema for an AsyncIteratorObject, validating each yielded value
* (and optionally the return value) with the given schemas.
*
* @see {@link https://orpc.dev/docs/async-iterator-object | AsyncIteratorObject (SSE)}
*/
function asyncIteratorObject(yieldSchema, returnSchema) {
	return { "~standard": {
		[ASYNC_ITERATOR_OBJECT_SCHEMA_DETAILS_SYMBOL]: {
			yieldSchema,
			returnSchema
		},
		vendor: "orpc",
		version: 1,
		validate(iterator) {
			if (!isAsyncIteratorObject(iterator)) return { issues: [{
				message: "Expect AsyncIteratorObject",
				path: []
			}] };
			return { value: wrapAsyncIteratorPreservingEventMeta(iterator, { async mapResult(result) {
				const schema = result.done ? returnSchema : yieldSchema;
				if (!schema) return result;
				const validated = await schema["~standard"].validate(result.value);
				if (validated.issues) throw new ORPCError("ASYNC_ITERATOR_OBJECT_VALIDATION_FAILED", {
					message: "AsyncIteratorObject validation failed",
					cause: new ValidationError({
						issues: validated.issues,
						message: "AsyncIteratorObject validation failed",
						invalidData: result.value
					})
				});
				return {
					done: result.done,
					value: validated.value
				};
			} }) };
		}
	} };
}
export { ProcedureContract, ValidationError, asyncIteratorObject, createORPCErrorConstructorMap, error, getHiddenMetaPlugins, mergeErrorMap, oc, reconcileORPCError, resolveMetaPlugins, toArray, toPublicSchemaIssue };
