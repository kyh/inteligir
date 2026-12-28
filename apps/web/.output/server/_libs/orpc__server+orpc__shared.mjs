import { ORPCError, bindMethods, getOwn, getTracer, isAsyncIteratorObject, isNonPrimitive, mergeTwoLevels, omit, once, recordSpanError, resolveMaybeOptionalOptions, runInSpanContext, runWithSpan, setOwn, startSpan, traceAsyncIterator, wrapAsyncIteratorPreservingEventMeta } from "./@orpc/client+[...].mjs";
import { ProcedureContract, ValidationError, createORPCErrorConstructorMap, getHiddenMetaPlugins, mergeErrorMap, reconcileORPCError, resolveMetaPlugins, toArray, toPublicSchemaIssue } from "./@orpc/contract+[...].mjs";
function wrapReadableStream(stream, { runWith, mapResult, mapError, onError, onFinish }) {
	runWith ??= (run) => run();
	const reader = once(() => stream.getReader());
	const finish = once(async () => onFinish?.());
	return new ReadableStream({
		async pull(controller) {
			let result;
			try {
				const readResult = await runWith(() => reader().read());
				result = mapResult ? await mapResult(readResult) : readResult;
			} catch (error) {
				try {
					await onError?.(error);
					controller.error(mapError ? await mapError(error) : error);
				} finally {
					await finish();
				}
				return;
			}
			if (result.done) {
				controller.close();
				await finish();
			} else controller.enqueue(result.value);
		},
		async cancel(reason) {
			try {
				try {
					await runWith(() => reader().cancel(reason));
				} catch (error) {
					await onError?.(error);
					throw error;
				}
			} finally {
				await finish();
			}
		}
	}, { highWaterMark: 0 });
}
function traceReadableStream(options, stream) {
	const getSpan = once(() => startSpan(options));
	return wrapReadableStream(stream, {
		runWith: (run) => runInSpanContext(getSpan(), run),
		mapResult(result) {
			getSpan()?.addEvent(result.done ? "closed" : "enqueued");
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
function intercept(interceptors, options, main) {
	if (!interceptors?.length) return main(options);
	const next = (options, index) => {
		const interceptor = interceptors[index];
		if (!interceptor) return main(options);
		return interceptor({
			...options,
			next: (newOptions = options) => next(newOptions, index + 1)
		});
	};
	return next(options, 0);
}
function value(value, ...args) {
	if (typeof value === "function") return value(...args);
	return value;
}
var Lazy = class Lazy {
	"~orpc";
	"constructor"(def) {
		this["~orpc"] = def;
	}
	/**
	* Checks if the given instance satisfies the {@link Lazy} class/interface.
	*/
	static [Symbol.hasInstance](instance) {
		if (Function.prototype[Symbol.hasInstance].call(this, instance)) return true;
		if (this !== Lazy) return false;
		return isNonPrimitive(instance) && isNonPrimitive(instance["~orpc"]) && isNonPrimitive(instance["~orpc"].meta) && (instance["~orpc"].metaPlugins === void 0 || Array.isArray(instance["~orpc"].metaPlugins)) && typeof instance["~orpc"].loader === "function";
	}
};
function unlazy(maybeLazy) {
	return maybeLazy instanceof Lazy ? maybeLazy["~orpc"].loader() : Promise.resolve({ default: maybeLazy });
}
function decorateMiddleware(middleware) {
	const decorated = ((...args) => middleware(...args));
	decorated["~orpc"] = middleware["~orpc"];
	Object.defineProperty(decorated, "name", { value: middleware.name });
	decorated.adaptInput = (adapt) => {
		const mapped = decorateMiddleware((opts, input, ...args) => {
			return middleware(opts, adapt(input), ...args);
		});
		mapped["~orpc"] = decorated["~orpc"];
		Object.defineProperty(mapped, "name", { value: decorated.name });
		return mapped;
	};
	decorated.errors = (errors) => {
		const newMiddleware = decorateMiddleware(decorated);
		newMiddleware["~orpc"] = {
			...decorated["~orpc"],
			errorMap: mergeErrorMap(decorated["~orpc"]?.errorMap, errors)
		};
		return newMiddleware;
	};
	decorated.use = (usedMiddleware) => {
		const merged = decorateMiddleware((opts, ...args) => {
			return middleware({
				...opts,
				async next(nextOpts1) {
					const signal = nextOpts1?.signal ?? opts.signal;
					const result = await usedMiddleware({
						...opts,
						context: {
							...opts.context,
							...nextOpts1?.context
						},
						signal,
						next(nextOpts2, ...args) {
							return opts.next({
								context: {
									...nextOpts1?.context,
									...nextOpts2?.context
								},
								signal: nextOpts2?.signal ?? signal
							}, ...args);
						}
					}, ...args);
					return {
						...result,
						context: {
							...nextOpts1?.context,
							...result.context
						}
					};
				}
			}, ...args);
		});
		merged["~orpc"] = {
			...decorated["~orpc"],
			errorMap: mergeErrorMap(usedMiddleware["~orpc"]?.errorMap, decorated["~orpc"]?.errorMap),
			metaPlugins: [...toArray(decorated["~orpc"]?.metaPlugins), ...toArray(usedMiddleware["~orpc"]?.metaPlugins)]
		};
		Object.defineProperty(merged, "name", { value: `${decorated.name} + ${usedMiddleware.name}` });
		return merged;
	};
	return decorated;
}
var Procedure = class Procedure {
	"~orpc";
	"constructor"(def) {
		this["~orpc"] = def;
	}
	/**
	* Checks if the given instance satisfies the {@link Procedure} class/interface.
	*/
	static [Symbol.hasInstance](instance) {
		if (Function.prototype[Symbol.hasInstance].call(this, instance)) return true;
		if (this !== Procedure) return false;
		return instance instanceof ProcedureContract && Array.isArray(instance["~orpc"]?.orderedMiddlewares) && typeof instance["~orpc"]?.handler === "function";
	}
};
var DecoratedProcedure = class DecoratedProcedure extends Procedure {
	meta(...plugins) {
		const [meta, metaPlugins] = resolveMetaPlugins(this["~orpc"].meta, this["~orpc"].metaPlugins, plugins);
		return new DecoratedProcedure({
			...this["~orpc"],
			meta,
			metaPlugins
		});
	}
	errors(errors) {
		let procedure = new DecoratedProcedure({
			...this["~orpc"],
			errorMap: mergeErrorMap(this["~orpc"].errorMap, errors)
		});
		const plugins = getHiddenMetaPlugins(errors);
		if (plugins) procedure = procedure.meta(...plugins);
		return procedure;
	}
	use(middleware) {
		let procedure = new DecoratedProcedure({
			...this["~orpc"],
			errorMap: mergeErrorMap(middleware["~orpc"]?.errorMap, this["~orpc"].errorMap),
			orderedMiddlewares: [...this["~orpc"].orderedMiddlewares, {
				middleware,
				inputSchemasLengthAtUse: this["~orpc"].inputSchemas?.length,
				outputSchemasLengthAtUse: this["~orpc"].outputSchemas?.length
			}]
		});
		if (middleware["~orpc"]?.metaPlugins) procedure = procedure.meta(...middleware["~orpc"]?.metaPlugins);
		return procedure;
	}
};
function createProcedureClient(lazyableProcedure, ...rest) {
	const options = resolveMaybeOptionalOptions(rest);
	return async (...[input, callerOptions]) => {
		const path = toArray(options.path);
		const { default: procedure } = await unlazy(lazyableProcedure);
		const clientContext = callerOptions?.context ?? {};
		const context = await value(options.context, clientContext) ?? {};
		const errors = createORPCErrorConstructorMap(procedure["~orpc"].errorMap);
		const reconcileError = async (e) => {
			if (e instanceof ORPCError && !procedure["~orpc"].disableErrorValidation) return await reconcileORPCError(procedure["~orpc"].errorMap, e);
			return e;
		};
		try {
			const output = await runWithSpan("call_procedure", (span) => {
				span?.setAttribute("procedure.path", [...path]);
				return intercept(options.interceptors, {
					context,
					input,
					errors,
					path,
					procedure,
					signal: callerOptions?.signal,
					lastEventId: callerOptions?.lastEventId
				}, (interceptorOptions) => executeProcedureInternal(interceptorOptions.procedure, interceptorOptions));
			});
			if (isAsyncIteratorObject(output))
 /**
			* traceAsyncIterator/wrapAsyncIteratorPreservingEventMeta return AsyncIteratorClass
			* which is backwards compatible with AsyncIteratorObject.
			*
			* @warning
			* If remove this return, can be breaking change
			* because AsyncIteratorClass convert `.throw` to `.return` (rarely used)
			*/
			return wrapAsyncIteratorPreservingEventMeta(getTracer() ? traceAsyncIterator("consume_async_iterator_object_output", output) : output, { mapError: reconcileError });
			else if (getTracer() && output instanceof ReadableStream) return traceReadableStream("consume_octet_stream_output", output);
			return output;
		} catch (e) {
			throw await reconcileError(e);
		}
	};
}
async function validateInput(i, schema, input) {
	return runWithSpan(`validate_input.${i}`, async (span) => {
		span?.setAttribute("input_schema.index", i);
		const result = await schema["~standard"].validate(input);
		if (result.issues) throw new ORPCError("BAD_REQUEST", {
			message: "Input validation failed",
			data: { issues: result.issues.map(toPublicSchemaIssue) },
			cause: new ValidationError({
				message: "Input validation failed",
				issues: result.issues,
				invalidData: input
			})
		});
		return result.value;
	});
}
async function validateOutput(i, schema, output) {
	return runWithSpan(`validate_output.${i}`, async (span) => {
		span?.setAttribute("output_schema.index", i);
		const result = await schema["~standard"].validate(output);
		if (result.issues) throw new ORPCError("INTERNAL_SERVER_ERROR", {
			message: "Output validation failed",
			cause: new ValidationError({
				message: "Output validation failed",
				issues: result.issues,
				invalidData: output
			})
		});
		return result.value;
	});
}
const middlewareDone = (...rest) => {
	const options = resolveMaybeOptionalOptions(rest);
	return {
		output: options.output,
		context: options.context ?? {}
	};
};
async function executeProcedureInternal(procedure, options) {
	const inputSchemas = toArray(procedure["~orpc"].inputSchemas);
	const outputSchemas = toArray(procedure["~orpc"].outputSchemas);
	const orderedMiddlewares = procedure["~orpc"].orderedMiddlewares;
	const next = async (midIndex, context, input, signal) => {
		let currentInput = input;
		let middlewareInput = input;
		const startInputIndex = midIndex === 0 ? 0 : orderedMiddlewares[midIndex - 1].inputSchemasLengthAtUse ?? 0;
		const endInputIndex = midIndex === orderedMiddlewares.length ? inputSchemas.length : orderedMiddlewares[midIndex].inputSchemasLengthAtUse ?? 0;
		/**
		* Each schema after the first validates the original input with the results so far applied, then
		* its result is merged in, so no schema loses a field an earlier one stripped. Values that are not
		* plain objects stay piped, which keeps schemas like `asyncIteratorObject` wrapping each other.
		*/
		if (!procedure["~orpc"].disableInputValidation) {
			for (let i = startInputIndex; i < endInputIndex; i++) {
				const validated = await validateInput(i, inputSchemas[i], i !== 0 ? mergeTwoLevels(options.input, currentInput) : currentInput);
				currentInput = i !== 0 ? mergeTwoLevels(currentInput, validated) : validated;
			}
			middlewareInput = endInputIndex > 0 && endInputIndex < inputSchemas.length ? mergeTwoLevels(options.input, currentInput) : currentInput;
		}
		let currentOutput;
		let currentContext = context;
		if (midIndex < orderedMiddlewares.length) {
			const { middleware } = orderedMiddlewares[midIndex];
			const result = await runWithSpan(`middleware.${middleware.name}`, async (span) => {
				span?.setAttribute("middleware.index", midIndex);
				return await middleware({
					...options,
					context,
					signal,
					next: (...rest) => {
						const nextOptions = resolveMaybeOptionalOptions(rest);
						const nextContext = nextOptions.context ?? {};
						return next(midIndex + 1, {
							...context,
							...nextContext
						}, currentInput, nextOptions.signal ?? signal);
					},
					lastEventId: options.lastEventId
				}, middlewareInput, middlewareDone);
			});
			currentOutput = result.output;
			currentContext = {
				...context,
				...result.context
			};
		} else currentOutput = await runWithSpan("handler", () => procedure["~orpc"].handler({
			...options,
			context,
			input: currentInput,
			signal
		}, currentInput));
		const startOutputIndex = midIndex === 0 ? 0 : orderedMiddlewares[midIndex - 1].outputSchemasLengthAtUse ?? 0;
		const endOutputIndex = midIndex === orderedMiddlewares.length ? outputSchemas.length : orderedMiddlewares[midIndex].outputSchemasLengthAtUse ?? 0;
		if (!procedure["~orpc"].disableOutputValidation) for (let i = endOutputIndex - 1; i >= startOutputIndex; i--) currentOutput = await validateOutput(i, outputSchemas[i], currentOutput);
		return {
			output: currentOutput,
			context: currentContext
		};
	};
	const { output } = await next(0, options.context, options.input, options.signal);
	return output;
}
/**
* Quickly call a procedure without creating a client.
*
* @example
* ```ts
* const output = await call(getting, 'input')
* const output = await call(getting, 'input', { context: { db: 'postgres' } })
* ```
*
* @see {@link https://orpc.dev/docs/client/server-side#one-off-calls | Server-Side Clients - One-Off Calls}
*/
function call(lazyableProcedure, ...[input = void 0, options = {}]) {
	return createProcedureClient(lazyableProcedure, options)(input, options);
}
const HIDDEN_ROUTER_CONTRACT_SYMBOL = /* @__PURE__ */ Symbol.for("ORPC_HIDDEN_ROUTER_CONTRACT");
function withHiddenRouterContract(router, contract) {
	return new Proxy(router, { get(target, key) {
		if (key === HIDDEN_ROUTER_CONTRACT_SYMBOL) return contract;
		return Reflect.get(target, key);
	} });
}
function getHiddenRouterContract(router) {
	if (!isNonPrimitive(router)) return;
	return router[HIDDEN_ROUTER_CONTRACT_SYMBOL];
}
function augmentRouter(router, options) {
	if (router instanceof Lazy) {
		const [meta, metaPlugins] = resolveMetaPlugins(options.meta, options.metaPlugins, router["~orpc"].metaPlugins);
		return new Lazy({
			meta,
			metaPlugins,
			async loader() {
				const { default: unlaziedRouter } = await unlazy(router);
				return unlazy(augmentRouter(unlaziedRouter, options));
			}
		});
	}
	if (router instanceof Procedure) {
		const [meta, metaPlugins] = resolveMetaPlugins(options.meta, options.metaPlugins, router["~orpc"].metaPlugins);
		return new Procedure({
			...omit(options, [
				"middlewares",
				"errorMap",
				"meta",
				"metaPlugins"
			]),
			...router["~orpc"],
			meta,
			metaPlugins,
			errorMap: mergeErrorMap(options.errorMap, router["~orpc"].errorMap),
			orderedMiddlewares: [...options.middlewares.map((middleware) => ({
				middleware,
				inputSchemasLengthAtUse: 0,
				outputSchemasLengthAtUse: 0
			})), ...router["~orpc"].orderedMiddlewares]
		});
	}
	if (!isNonPrimitive(router)) return router;
	const enhanced = {};
	for (const [key, child] of Object.entries(router)) setOwn(enhanced, key, augmentRouter(child, options));
	return enhanced;
}
function augmentImplementedRouter(router, options) {
	if (router instanceof Lazy) return new Lazy({
		...router["~orpc"],
		async loader() {
			const { default: unlaziedRouter } = await unlazy(router);
			return unlazy(augmentImplementedRouter(unlaziedRouter, options));
		}
	});
	if (router instanceof Procedure) return new Procedure({
		...omit(options, ["middlewares"]),
		...router["~orpc"],
		orderedMiddlewares: [...options.middlewares.map((middleware) => ({
			middleware,
			inputSchemasLengthAtUse: 0,
			outputSchemasLengthAtUse: 0
		})), ...router["~orpc"].orderedMiddlewares]
	});
	if (!isNonPrimitive(router)) return router;
	const enhanced = {};
	for (const [key, child] of Object.entries(router)) setOwn(enhanced, key, augmentImplementedRouter(child, options));
	return enhanced;
}
function getRouter(router, path) {
	let current = router;
	for (let i = 0; i < path.length; i++) {
		const segment = path[i];
		if (!isNonPrimitive(current)) return;
		if (current instanceof Procedure) return;
		if (!(current instanceof Lazy)) {
			current = getOwn(current, segment);
			continue;
		}
		const lazied = current;
		const rest = path.slice(i);
		return new Lazy({
			...lazied["~orpc"],
			async loader() {
				return await unlazy(getRouter((await unlazy(lazied)).default, rest));
			}
		});
	}
	if (!isNonPrimitive(current)) return;
	return current;
}
function walkProcedureContractsSync(router, callback, path = []) {
	const lazyResults = [];
	walkProcedureContractsSyncInternal(router, callback, path.slice(), lazyResults);
	return lazyResults;
}
function walkProcedureContractsSyncInternal(router, callback, path, lazyResults) {
	const hiddenContract = getHiddenRouterContract(router);
	if (hiddenContract !== void 0) router = hiddenContract;
	if (router instanceof ProcedureContract) {
		callback(router, path.slice());
		return;
	}
	if (!isNonPrimitive(router)) return;
	for (const [key, value] of Object.entries(router)) {
		path.push(key);
		if (value instanceof Lazy) lazyResults.push({
			router: value,
			path: path.slice()
		});
		else walkProcedureContractsSyncInternal(value, callback, path, lazyResults);
		path.pop();
	}
}
/**
* The oRPC procedure builder. Chain methods like `.input`, `.use`, and `.handler`
* to define procedures, then compose them into routers.
*
* @see {@link https://orpc.dev/docs/procedure | Procedure}
*/
const os = /* @__PURE__ */ class Builder {
	"~orpc";
	/**
	* Private constructor to prevent direct instantiation.
	* Use the static `create` method to initialize a new instance with a safe initial definition.
	*/
	"constructor"(definition) {
		this["~orpc"] = definition;
	}
	/**
	* Creates a fresh builder with an empty definition.
	* Prefer the exported `os` instance over calling this directly.
	*
	* @see {@link https://orpc.dev/docs/procedure | Procedure}
	*/
	static "create"() {
		return new Builder({
			errorMap: {},
			meta: {},
			orderedMiddlewares: []
		});
	}
	/**
	* Declares the initial context type that must be provided when executing
	* procedures built from this builder.
	*
	* @see {@link https://orpc.dev/docs/context#initial-context | Context - Initial Context}
	*/
	"$context"() {
		return this;
	}
	/**
	* Overrides the procedure configuration, such as disabling runtime
	* input/output validation.
	*
	* @see {@link https://orpc.dev/docs/recipes/validation-customization | Validation Customization}
	*/
	"$config"(config) {
		return new Builder({
			...this["~orpc"],
			...config
		});
	}
	/**
	* Applies metadata plugins to procedures built from this builder.
	*
	* @see {@link https://orpc.dev/docs/metadata | Metadata}
	*/
	"meta"(...plugins) {
		const [meta, metaPlugins] = resolveMetaPlugins(this["~orpc"].meta, this["~orpc"].metaPlugins, plugins);
		return new Builder({
			...this["~orpc"],
			meta,
			metaPlugins
		});
	}
	/**
	* Defines typesafe errors that procedures built from this builder can throw
	* via the `errors` utility in handlers and middleware.
	*
	* @see {@link https://orpc.dev/docs/error-handling#typesafe-errors | Error Handling - Typesafe Errors}
	*/
	"errors"(errors) {
		let builder = new Builder({
			...this["~orpc"],
			errorMap: mergeErrorMap(this["~orpc"].errorMap, errors)
		});
		const plugins = getHiddenMetaPlugins(errors);
		if (plugins) builder = builder.meta(...plugins);
		return builder;
	}
	/**
	* Applies a middleware that runs before the handler of every procedure
	* built from this builder.
	*
	* @see {@link https://orpc.dev/docs/middleware | Middleware}
	*/
	"use"(middleware) {
		let builder = new Builder({
			...this["~orpc"],
			errorMap: mergeErrorMap(middleware["~orpc"]?.errorMap ?? {}, this["~orpc"].errorMap),
			orderedMiddlewares: [...this["~orpc"].orderedMiddlewares, {
				middleware,
				inputSchemasLengthAtUse: this["~orpc"].inputSchemas?.length,
				outputSchemasLengthAtUse: this["~orpc"].outputSchemas?.length
			}]
		});
		if (middleware["~orpc"]?.metaPlugins) builder = builder.meta(...middleware["~orpc"]?.metaPlugins);
		return builder;
	}
	/**
	* Creates a standalone middleware that can be composed and applied to any
	* compatible builder or procedure with `.use`.
	*
	* @see {@link https://orpc.dev/docs/middleware | Middleware}
	*/
	"middleware"(middleware) {
		const allMiddlewares = [...this["~orpc"].orderedMiddlewares.map(({ middleware }) => middleware), middleware];
		let current = decorateMiddleware(allMiddlewares.shift());
		for (const mid of allMiddlewares) current = current.use(mid);
		current["~orpc"] = {
			...current["~orpc"],
			errorMap: this["~orpc"].errorMap,
			metaPlugins: [...toArray(this["~orpc"].metaPlugins), ...toArray(middleware["~orpc"]?.metaPlugins)]
		};
		return current;
	}
	/**
	* Defines the input schema used to validate and type the procedure input.
	*
	* @see {@link https://orpc.dev/docs/procedure#inputoutput-validation | Procedure - Input/Output Validation}
	*/
	"input"(schema) {
		let builder = new Builder({
			...this["~orpc"],
			inputSchemas: [...toArray(this["~orpc"].inputSchemas), schema]
		});
		const plugins = getHiddenMetaPlugins(schema);
		if (plugins) builder = builder.meta(...plugins);
		return builder;
	}
	/**
	* Defines the output schema used to validate and type the procedure output.
	*
	* @see {@link https://orpc.dev/docs/procedure#inputoutput-validation | Procedure - Input/Output Validation}
	*/
	"output"(schema) {
		let builder = new Builder({
			...this["~orpc"],
			outputSchemas: [...toArray(this["~orpc"].outputSchemas), schema]
		});
		const plugins = getHiddenMetaPlugins(schema);
		if (plugins) builder = builder.meta(...plugins);
		return builder;
	}
	/**
	* Defines the function that implements the procedure and completes the
	* chain, returning a callable procedure.
	*
	* @see {@link https://orpc.dev/docs/procedure | Procedure}
	*/
	"handler"(handler) {
		let procedure = new DecoratedProcedure({
			...this["~orpc"],
			handler
		});
		const plugins = getHiddenMetaPlugins(handler);
		if (plugins) procedure = procedure.meta(...plugins);
		return procedure;
	}
	/**
	* Applies the builder's middleware, errors, and metadata to every procedure
	* in the given router.
	*
	* @see {@link https://orpc.dev/docs/router#extending-router | Router - Extending Router}
	*/
	"router"(router) {
		return augmentRouter(router, {
			...this["~orpc"],
			middlewares: this["~orpc"].orderedMiddlewares.map(({ middleware }) => middleware)
		});
	}
	/**
	* Like `.router`, but loads the router lazily on first access, which helps
	* reduce startup time for large applications.
	*
	* @see {@link https://orpc.dev/docs/router#lazy-router | Router - Lazy Router}
	*/
	"lazy"(loader) {
		return new Lazy({
			loader: async () => {
				const { default: router } = await loader();
				return { default: this.router(router) };
			},
			meta: this["~orpc"].meta,
			metaPlugins: this["~orpc"].metaPlugins
		});
	}
}.create();
var ProcedureImplementer = class ProcedureImplementer {
	"~orpc";
	"constructor"(definition) {
		this["~orpc"] = definition;
	}
	"use"(middleware) {
		return new ProcedureImplementer({
			...this["~orpc"],
			orderedMiddlewares: [...this["~orpc"].orderedMiddlewares, {
				middleware,
				inputSchemasLengthAtUse: this["~orpc"].inputSchemas?.length,
				outputSchemasLengthAtUse: this["~orpc"].outputSchemas?.length
			}]
		});
	}
	"handler"(handler) {
		return new ImplementedProcedure({
			...this["~orpc"],
			handler
		});
	}
};
var ImplementedProcedure = class ImplementedProcedure extends Procedure {
	use(middleware) {
		return new ImplementedProcedure({
			...this["~orpc"],
			orderedMiddlewares: [...this["~orpc"].orderedMiddlewares, {
				middleware,
				inputSchemasLengthAtUse: this["~orpc"].inputSchemas?.length,
				outputSchemasLengthAtUse: this["~orpc"].outputSchemas?.length
			}]
		});
	}
};
var SharedRouterImplementer = class SharedRouterImplementer {
	contract;
	config;
	middlewares;
	constructor(contract, config, middlewares) {
		this.contract = contract;
		this.config = config;
		this.middlewares = middlewares;
	}
	static create(contract, config, middlewares = []) {
		return new SharedRouterImplementer(contract, config, middlewares);
	}
	use(middleware) {
		return createRouterImplementerInternal(this.contract, this.config, [...this.middlewares, middleware]);
	}
	middleware(middleware) {
		const allMiddlewares = [...this.middlewares, middleware];
		let current = decorateMiddleware(allMiddlewares.shift());
		for (const mid of allMiddlewares) current = current.use(mid);
		return current;
	}
	router(router) {
		if (this.middlewares.length) router = augmentImplementedRouter(router, {
			...this.config,
			middlewares: this.middlewares
		});
		return withHiddenRouterContract(router, this.contract);
	}
	lazy(loader) {
		return new Lazy({
			loader: async () => {
				const { default: router } = await loader();
				return { default: this.router(router) };
			},
			meta: {}
		});
	}
};
function createRouterImplementer(contract, config) {
	return createRouterImplementerInternal(toPlainRouterContract(contract), config, []);
}
/**
* A normal router can be used as a contract (e.g. for mocking), but its procedures carry a handler,
* middlewares and config. Kept as is, unimplemented procedures would pass as procedures, their config
* would override the config passed to `implement`, and handlers serving the hidden contract would run
* the contract's procedures instead of the actual implementation.
*
* Rebuilds the contract with every procedure turned into a plain {@link ProcedureContract}
* (without `handler`, `orderedMiddlewares` and procedure config), copying only the routers that contain one,
* so contract-first contracts are returned as is.
*/
function toPlainRouterContract(contract) {
	if (contract instanceof ProcedureContract) {
		if (!(contract instanceof Procedure)) return contract;
		return new ProcedureContract(omit(contract["~orpc"], [
			"handler",
			"orderedMiddlewares",
			"disableInputValidation",
			"disableOutputValidation",
			"disableErrorValidation"
		]));
	}
	if (!isNonPrimitive(contract)) return contract;
	let copied;
	for (const [key, child] of Object.entries(contract)) {
		const plainChild = toPlainRouterContract(child);
		if (plainChild !== child) {
			copied ??= { ...contract };
			copied[key] = plainChild;
		}
	}
	return copied ?? contract;
}
function createRouterImplementerInternal(contract, config, middlewares) {
	if (contract instanceof ProcedureContract) return new ProcedureImplementer({
		...config,
		...contract["~orpc"],
		orderedMiddlewares: middlewares.map((middleware) => ({ middleware }))
	});
	const implementer = {};
	for (const [key, child] of Object.entries(contract)) {
		if (!isNonPrimitive(child)) continue;
		setOwn(implementer, key, createRouterImplementerInternal(child, config, middlewares));
	}
	const shared = bindMethods(SharedRouterImplementer.create(contract, config, middlewares));
	for (const [key, method] of Object.entries(shared)) if (Object.hasOwn(implementer, key)) {
		const child = implementer[key];
		implementer[key] = new Proxy(method, { get(_, p) {
			return Reflect.get(child, p);
		} });
	} else implementer[key] = method;
	return implementer;
}
/**
* Turns a contract into an implementer, used to implement the contract's
* procedures, routers, and middleware with full type safety.
*
* @see {@link https://orpc.dev/docs/contract/implementation#implementer | Contract Implementation - Implementer}
*/
function implement(contract, config = {}) {
	const routerImplementer = createRouterImplementer(contract, config);
	const implementer = new Proxy(routerImplementer, { get(_, p) {
		let method;
		if (p === "$context") method = () => implementer;
		else if (p === "$config") method = (incoming) => implement(contract, {
			...config,
			...incoming
		});
		const value = Reflect.get(routerImplementer, p);
		if (method) {
			if (!isNonPrimitive(value)) return method;
			return new Proxy(method, { get(_, p) {
				return Reflect.get(value, p);
			} });
		}
		return value;
	} });
	return implementer;
}
export { Procedure, call, getRouter, implement, os, walkProcedureContractsSync };
