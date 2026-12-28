import { A, Ar as Ar$1, Cn as Cn$1, Di, E, Ee as Ee$1, He as He$1, Jr as Jr$1, Kr as Kr$1, L, Mr as Mr$1, Mt as Mt$1, N, Nr as Nr$1, Nt as Nt$1, Or as Or$1, P, Qt as Qt$1, T, Ti, Ue as Ue$1, Ve as Ve$1, Vr as Vr$1, Xe as Xe$1, Xr as Xr$1, Y as Y$1, Ye as Ye$1, Yr as Yr$1, Ze as Ze$1, an as an$1, at as at$1, br as br$1, ci as ci$1, cn as cn$1, di as di$1, dt as dt$1, en as en$1, et as et$1, gn as gn$1, j, jt as jt$1, li as li$1, mn as mn$1, nn as nn$1, o, ot as ot$1, pn as pn$1, pt as pt$1, qr as qr$1, sn as sn$1, st as st$1, tn as tn$1, u, ui as ui$1, un as un$1, ut as ut$1, vn as vn$1, yi as yi$1, z, zr as zr$1 } from "./eve48.mjs";
import { d, u as u$1, ze as ze$1 } from "./eve49.mjs";
import { Fc } from "./eve21.mjs";
const ge = br$1(() => {
	let e = Fc.number().min(0).max(1);
	return Or$1(Fc.object({
		answers: Fc.record(Fc.string(), Fc.discriminatedUnion(`type`, [
			Fc.object({
				type: Fc.literal(`noul`),
				noul: e,
				confidence: e.nullish()
			}),
			Fc.object({
				type: Fc.literal(`choice`),
				choice: Fc.string(),
				probabilities: Fc.record(Fc.string(), e),
				confidence: e.nullish()
			}),
			Fc.object({
				type: Fc.literal(`score`),
				score: Fc.number(),
				probabilities: Fc.record(Fc.string(), e),
				confidence: e.nullish(),
				legend: Fc.record(Fc.string(), Fc.string()).nullish()
			})
		])).nullish(),
		usage: Fc.object({
			total_input_tokens: Fc.number().nullish(),
			total_output_tokens: Fc.number().nullish(),
			total_tokens: Fc.number().nullish(),
			input_tokens_by_modality: Fc.array(Fc.object({
				modality: Fc.string(),
				tokens: Fc.number()
			})).nullish()
		}).nullish(),
		prompt_feedback: Fc.object({
			block_reason: Fc.string().nullish(),
			block_reason_message: Fc.string().nullish()
		}).nullish()
	}));
});
const _e = () => Fc.object({
	code: Fc.number().nullable(),
	message: Fc.string(),
	status: Fc.string(),
	details: Fc.array(Fc.unknown()).nullish()
});
const ve = br$1(() => Or$1(Fc.object({ error: _e() })));
const J = ci$1({
	errorSchema: ve,
	errorToMessage: (e) => e.error.message
});
function ye(e) {
	switch (e) {
		case `CANCELLED`: return 499;
		case `INVALID_ARGUMENT`:
		case `FAILED_PRECONDITION`:
		case `OUT_OF_RANGE`: return 400;
		case `DEADLINE_EXCEEDED`: return 504;
		case `NOT_FOUND`: return 404;
		case `ALREADY_EXISTS`:
		case `ABORTED`: return 409;
		case `PERMISSION_DENIED`: return 403;
		case `UNAUTHENTICATED`: return 401;
		case `RESOURCE_EXHAUSTED`: return 429;
		case `UNIMPLEMENTED`: return 501;
		case `UNKNOWN`:
		case `INTERNAL`:
		case `DATA_LOSS`: return 500;
		case `UNAVAILABLE`: return 503;
		default: return;
	}
}
var be = class e {
	constructor(e, t) {
		this.modelId = e, this.config = t, this.specificationVersion = `v4`, this.supportedQuestionTypes = [
			`choice`,
			`score`,
			`boolean`
		];
	}
	get provider() {
		return this.config.provider;
	}
	static [u$1](e) {
		return yi$1({
			modelId: e.modelId,
			config: e.config
		});
	}
	static [d](t) {
		return new e(t.modelId, t.config);
	}
	doEvaluate(e) {
		return this.doDecide(e);
	}
	async doDecide({ state: e, questions: t, maxOutputTokens: n, reasoning: r, abortSignal: i, headers: a, providerOptions: o }) {
		i?.throwIfAborted();
		let s = Object.entries(t);
		if (s.length === 0) throw new T({
			argument: `questions`,
			message: `Google Decisions requires at least one question.`
		});
		let c = Object.fromEntries(s.map(([e, t]) => {
			if (t.type === `box`) throw new u({
				questionId: e,
				questionType: t.type,
				provider: this.provider,
				modelId: this.modelId
			});
			if (t.instructions == null) throw new T({
				argument: `questions.${e}.instructions`,
				message: `Google Decisions requires instructions for every question.`
			});
			let n = xe(t.instructions);
			if (t.type === `boolean`) return [e, {
				type: `noul`,
				instructions: n,
				criteria: t.criteria == null ? void 0 : {
					true_description: t.criteria.true == null ? void 0 : xe(t.criteria.true),
					false_description: t.criteria.false == null ? void 0 : xe(t.criteria.false)
				}
			}];
			let r = Object.keys(t.criteria).length;
			if (r < 2 || r > 255) throw new T({
				argument: `questions.${e}.criteria`,
				message: `Google Decisions requires 2 to 255 options or score levels.`
			});
			if (t.type === `score` && t.criteria.some((e) => e == null || e === ``)) throw new T({
				argument: `questions.${e}.criteria`,
				message: `Google Decisions requires non-empty score level descriptions.`
			});
			return [e, {
				type: t.type,
				instructions: n,
				criteria: t.type === `choice` ? Object.fromEntries(Object.entries(t.criteria).map(([e, t]) => [e, t == null ? null : xe(t)])) : t.criteria.map((e) => xe(e))
			}];
		})), u$2 = e.map((e) => {
			if (e.type === `text`) return {
				type: `text`,
				text: e.text
			};
			if (e.type === `json`) return {
				type: `text`,
				text: JSON.stringify(e.value)
			};
			let t = e.mediaType === `application/pdf` ? `document` : e.mediaType.split(`/`)[0];
			if (![
				`image`,
				`audio`,
				`video`,
				`document`
			].includes(t)) throw new A({ functionality: `Google decision file media type: ${e.mediaType}` });
			if (e.data.type !== `data` && e.data.type !== `url`) throw new A({ functionality: `Google decision file input: ${e.data.type}` });
			return {
				type: t,
				mime_type: e.mediaType,
				...e.data.type === `url` ? { uri: e.data.url.toString() } : { data: typeof e.data.data == `string` ? e.data.data : j(e.data.data) }
			};
		}), { value: d, rawValue: f, responseHeaders: p } = await zr$1({
			url: `${this.config.baseURL}/decisions`,
			headers: Ve$1(await qr$1(this.config.headers), a),
			body: {
				model: this.modelId,
				input: u$2,
				questions: c
			},
			failedResponseHandler: J,
			successfulResponseHandler: ui$1(ge),
			abortSignal: i,
			fetch: this.config.fetch
		});
		i?.throwIfAborted();
		let m = d.prompt_feedback?.block_reason != null, h = d.answers;
		if (!m && (h == null || Object.keys(h).length !== s.length || s.some(([e]) => !Object.prototype.hasOwnProperty.call(h, e)))) throw new E({
			data: f,
			message: `Google Decisions must return exactly one answer for every question.`
		});
		return {
			answers: Object.fromEntries(s.map(([e, t]) => {
				if (m) return [e, { type: `refusal` }];
				let n = h[e];
				if (t.type === `boolean` && n.type === `noul`) return [e, {
					type: `boolean`,
					probability: n.noul
				}];
				if (t.type === `choice` && n.type === `choice` && Object.prototype.hasOwnProperty.call(t.criteria, n.choice)) return [e, {
					type: `choice`,
					choice: n.choice,
					probabilities: n.probabilities
				}];
				if (t.type === `score` && n.type === `score` && n.score >= 0 && n.score <= t.criteria.length - 1) return [e, {
					type: `score`,
					score: n.score,
					probabilities: n.probabilities
				}];
				throw new E({
					data: f,
					message: `Google Decisions returned an invalid answer for question "${e}".`
				});
			})),
			usage: d.usage == null ? void 0 : {
				inputTokens: d.usage.total_input_tokens ?? void 0,
				outputTokens: d.usage.total_output_tokens ?? void 0
			},
			warnings: [
				...n == null ? [] : [{
					type: `unsupported`,
					feature: `maxOutputTokens`
				}],
				...r == null ? [] : [{
					type: `unsupported`,
					feature: `reasoning`
				}],
				...Object.keys(o?.google ?? {}).map((e) => ({
					type: `unsupported`,
					feature: `providerOptions.google.${e}`
				}))
			],
			providerMetadata: { google: {
				...d.usage == null ? {} : { usage: d.usage },
				...d.prompt_feedback == null ? {} : { promptFeedback: d.prompt_feedback },
				confidence: Object.fromEntries(Object.entries(h ?? {}).flatMap(([e, t]) => t.confidence == null ? [] : [[e, t.confidence]])),
				legend: Object.fromEntries(Object.entries(h ?? {}).flatMap(([e, t]) => t.type === `score` && t.legend != null ? [[e, t.legend]] : []))
			} },
			response: {
				modelId: this.modelId,
				headers: p,
				body: f
			}
		};
	}
};
function xe(e) {
	return typeof e == `string` ? e : JSON.stringify(e);
}
const Ce = () => Fc.union([
	Fc.object({ text: Fc.string() }),
	Fc.object({ inlineData: Fc.object({
		mimeType: Fc.string(),
		data: Fc.string()
	}) }),
	Fc.object({ fileData: Fc.object({
		fileUri: Fc.string(),
		mimeType: Fc.string()
	}) })
]);
const we = br$1(() => Or$1(Fc.object({
	outputDimensionality: Fc.number().optional(),
	taskType: Fc.enum([
		`SEMANTIC_SIMILARITY`,
		`CLASSIFICATION`,
		`CLUSTERING`,
		`RETRIEVAL_DOCUMENT`,
		`RETRIEVAL_QUERY`,
		`QUESTION_ANSWERING`,
		`FACT_VERIFICATION`,
		`CODE_RETRIEVAL_QUERY`
	]).optional(),
	content: Fc.array(Fc.array(Ce()).min(1).nullable()).optional()
})));
var Te = class e {
	static [u$1](e) {
		return yi$1({
			modelId: e.modelId,
			config: e.config
		});
	}
	static [d](t) {
		return new e(t.modelId, t.config);
	}
	get provider() {
		return this.config.provider;
	}
	constructor(e, t) {
		this.specificationVersion = `v4`, this.maxEmbeddingsPerCall = 100, this.supportsParallelCalls = !0, this[en$1] = ({ providerOptions: e, values: t, startIndex: n, endIndex: r }) => {
			let i = e?.google?.content;
			return Array.isArray(i) ? (Oe({
				multimodalContent: i,
				values: t
			}), {
				...e,
				google: {
					...e?.google,
					content: i.slice(n, r)
				}
			}) : e;
		}, this.modelId = e, this.config = t;
	}
	async doEmbed({ values: e, dimensions: t, headers: n, abortSignal: r, providerOptions: i }) {
		let a = await Mr$1({
			provider: `google`,
			providerOptions: i,
			schema: we
		});
		if (e.length > this.maxEmbeddingsPerCall) throw new Ee$1({
			provider: this.provider,
			modelId: this.modelId,
			maxEmbeddingsPerCall: this.maxEmbeddingsPerCall,
			values: e
		});
		let o = Ve$1(this.config.headers ? await qr$1(this.config.headers) : void 0, n), s = a?.content;
		if (Oe({
			multimodalContent: s,
			values: e
		}), e.length === 1) {
			let n = s?.[0], i = e[0] ? [{ text: e[0] }] : [], c = n == null ? [{ text: e[0] }] : [...i, ...n], { responseHeaders: l, value: u, rawValue: d } = await zr$1({
				url: `${this.config.baseURL}/models/${this.modelId}:embedContent`,
				headers: o,
				body: {
					model: `models/${this.modelId}`,
					content: { parts: c },
					outputDimensionality: a?.outputDimensionality ?? t,
					taskType: a?.taskType
				},
				failedResponseHandler: J,
				successfulResponseHandler: ui$1(De),
				abortSignal: r,
				fetch: this.config.fetch
			});
			return {
				warnings: [],
				embeddings: [u.embedding.values],
				usage: void 0,
				response: {
					headers: l,
					body: d
				}
			};
		}
		let { responseHeaders: c, value: l, rawValue: u } = await zr$1({
			url: `${this.config.baseURL}/models/${this.modelId}:batchEmbedContents`,
			headers: o,
			body: { requests: e.map((e, n) => {
				let r = s?.[n], i = e ? [{ text: e }] : [];
				return {
					model: `models/${this.modelId}`,
					content: {
						role: `user`,
						parts: r == null ? [{ text: e }] : [...i, ...r]
					},
					outputDimensionality: a?.outputDimensionality ?? t,
					taskType: a?.taskType
				};
			}) },
			failedResponseHandler: J,
			successfulResponseHandler: ui$1(Ee),
			abortSignal: r,
			fetch: this.config.fetch
		});
		return {
			warnings: [],
			embeddings: l.embeddings.map((e) => e.values),
			usage: void 0,
			response: {
				headers: c,
				body: u
			}
		};
	}
};
const Ee = br$1(() => Or$1(Fc.object({ embeddings: Fc.array(Fc.object({ values: Fc.array(Fc.number()) })) })));
const De = br$1(() => Or$1(Fc.object({ embedding: Fc.object({ values: Fc.array(Fc.number()) }) })));
function Oe({ multimodalContent: e, values: t }) {
	if (e != null && e.length !== t.length) throw Error(`The number of multimodal content entries (${e.length}) must match the number of values (${t.length}).`);
}
function Y(e) {
	return e.includes(`/`) ? e : `models/${e}`;
}
function ke({ stream: e, getContinuationToken: t, continueStream: n }) {
	let r = e.getReader(), i;
	return new ReadableStream({
		async pull(e) {
			for (;;) {
				let { done: a, value: o } = await r.read();
				if (!a) {
					if (o.success) {
						let e = t(o.value);
						e != null && (i = e);
					}
					e.enqueue(o);
					return;
				}
				if (i == null) {
					e.close();
					return;
				}
				let s = i;
				i = void 0;
				try {
					r = (await n(s)).getReader(), e.enqueue({ type: `continuation-start` });
					return;
				} catch (t) {
					e.enqueue({
						success: !1,
						error: t,
						rawValue: void 0
					}), e.close();
					return;
				}
			}
		},
		async cancel(e) {
			await r.cancel(e);
		}
	});
}
function Ae(e) {
	if (e == null) return ut$1();
	let t = e.promptTokenCount ?? 0, n = e.candidatesTokenCount ?? 0, r = e.toolUsePromptTokenCount ?? 0, i = e.cachedContentTokenCount ?? 0, a = e.thoughtsTokenCount ?? 0, o = t + r;
	return {
		inputTokens: {
			total: o,
			noCache: o - i,
			cacheRead: i,
			cacheWrite: void 0
		},
		outputTokens: {
			total: n + a,
			text: n,
			reasoning: a
		},
		raw: e
	};
}
function je(e, t) {
	return e == null || t == null ? t ?? e : {
		...e,
		...t,
		promptTokenCount: X(e.promptTokenCount, t.promptTokenCount),
		candidatesTokenCount: X(e.candidatesTokenCount, t.candidatesTokenCount),
		toolUsePromptTokenCount: X(e.toolUsePromptTokenCount, t.toolUsePromptTokenCount),
		totalTokenCount: X(e.totalTokenCount, t.totalTokenCount),
		cachedContentTokenCount: X(e.cachedContentTokenCount, t.cachedContentTokenCount),
		thoughtsTokenCount: X(e.thoughtsTokenCount, t.thoughtsTokenCount),
		promptTokensDetails: Me(e.promptTokensDetails, t.promptTokensDetails),
		cacheTokensDetails: Me(e.cacheTokensDetails, t.cacheTokensDetails),
		candidatesTokensDetails: Me(e.candidatesTokensDetails, t.candidatesTokensDetails),
		toolUsePromptTokensDetails: Me(e.toolUsePromptTokensDetails, t.toolUsePromptTokensDetails)
	};
}
function X(e, t) {
	return e == null && t == null ? t ?? e : (e ?? 0) + (t ?? 0);
}
function Me(e, t) {
	if (e == null || t == null) return t ?? e;
	let n = /* @__PURE__ */ new Map();
	for (let { modality: r, tokenCount: i } of [...e, ...t]) n.set(r, (n.get(r) ?? 0) + i);
	return Array.from(n, ([e, t]) => ({
		modality: e,
		tokenCount: t
	}));
}
const Ne = Fc.object({
	startOffset: Fc.string().optional(),
	endOffset: Fc.string().optional(),
	fps: Fc.number().gt(0).max(24).optional()
});
const Pe = Fc.object({
	language: Fc.string().describe(`The programming language of the code.`),
	code: Fc.string().describe(`The code to be executed.`)
});
const Fe = Fc.object({
	outcome: Fc.string().describe(`The outcome of the execution (e.g., "OUTCOME_OK").`),
	output: Fc.string().describe(`The output from the code execution.`)
});
const Ie = Kr$1({
	id: `google.code_execution`,
	inputSchema: Pe,
	outputSchema: Fe
});
const Le = /^data:([^;,]+);base64,(.+)$/s;
function Re(e) {
	let t = Le.exec(e);
	if (t != null) return {
		mediaType: t[1],
		data: t[2]
	};
}
function ze(e) {
	let t = Re(e);
	if (t != null) return { inlineData: {
		mimeType: t.mediaType,
		data: t.data
	} };
}
function Be(e, t = /* @__PURE__ */ new WeakSet()) {
	return typeof e != `object` || !e || t.has(e) ? !1 : (t.add(e), Array.isArray(e) ? e.some((e) => Be(e, t)) : Object.entries(e).some(([e, n]) => e === `$ref` || Be(n, t)));
}
function Ve(e) {
	return Be(e) ? Di(e) : He(e) ? Cn$1(Di(e)) : e;
}
function He(e, t = /* @__PURE__ */ new Set()) {
	if (typeof e == `bigint`) return !0;
	if (typeof e != `object` || !e) return !1;
	if (typeof e.toJSON == `function` || t.has(e)) return !0;
	t.add(e);
	try {
		return Object.values(e).some((e) => He(e, t));
	} finally {
		t.delete(e);
	}
}
function Ue(e, t, n, r, i = !0, a = {}) {
	let o = [], s = [];
	for (let e of n) switch (e.type) {
		case `text`:
			s.push(e.text);
			break;
		case `file`:
			if (e.data.type === `data`) o.push({ inlineData: {
				mimeType: Yr$1({ part: e }),
				data: at$1(e.data.data)
			} });
			else if (e.data.type === `url`) {
				let t = e.data.url.toString(), n = ze(t), r = e.data.url.protocol === `gs:` && e.data.originalUrl != null ? e.data.originalUrl : t;
				n == null ? Nt$1(e.mediaType) && cn$1({
					url: r,
					mediaType: e.mediaType,
					supportedUrls: a
				}) ? o.push({ fileData: {
					mimeType: e.mediaType,
					fileUri: r
				} }) : s.push(JSON.stringify(e)) : o.push(n);
			} else s.push(JSON.stringify(e));
			break;
		default: s.push(JSON.stringify(e));
	}
	e.push({ functionResponse: {
		...i && r != null ? { id: r } : {},
		name: t,
		response: {
			name: t,
			content: s.length > 0 ? s.join(`
`) : `Tool executed successfully.`
		},
		...o.length > 0 ? { parts: o } : {}
	} });
}
function We(e, t, n, r, i = !0) {
	for (let a of n) switch (a.type) {
		case `text`:
			e.push({ functionResponse: {
				...i && r != null ? { id: r } : {},
				name: t,
				response: {
					name: t,
					content: a.text
				}
			} });
			break;
		case `file`:
			if (a.data.type === `data`) {
				let t = Mt$1(a.mediaType);
				e.push({ inlineData: {
					mimeType: Yr$1({ part: a }),
					data: at$1(a.data.data)
				} }, { text: `Tool executed successfully and returned this ${t === `image` ? `image` : `file`} as a response` });
			} else e.push({ text: JSON.stringify(a) });
			break;
		default: e.push({ text: JSON.stringify(a) });
	}
}
function Ge(e, t) {
	let n = [], r = [], i = !0, a = t?.isGemmaModel ?? !1, o = t?.isGemini3Model ?? !1, s = t?.onWarning, c = t?.providerOptionsNames ?? [`google`], l = !c.includes(`google`), u = t?.supportsFunctionResponseParts ?? !0, d = t?.includeFunctionCallIds ?? !0, f = t?.supportedFunctionResponseUrls ?? {}, p = !1, m = [], h = (e) => (m.push(e), p = !0, `skip_thought_signature_validator`), g = (e) => {
		for (let t of c) {
			let n = e.providerOptions?.[t];
			if (n != null) return n;
		}
		return l ? e.providerOptions?.google : e.providerOptions?.googleVertex ?? e.providerOptions?.vertex;
	};
	for (let { role: t, content: a } of e) switch (t) {
		case `system`:
			if (!i) throw new A({ functionality: `system messages are only supported at the beginning of the conversation` });
			n.push({ text: a });
			break;
		case `user`: {
			i = !1;
			let e = [];
			for (let t of a) switch (t.type) {
				case `text`:
					e.push({ text: t.text });
					break;
				case `file`: {
					let n = g(t)?.videoMetadata, r = n == null ? void 0 : Ne.parse(n);
					switch (t.data.type) {
						case `url`:
							e.push({
								fileData: {
									mimeType: Yr$1({ part: t }),
									fileUri: t.data.url.protocol === `gs:` && t.data.originalUrl != null ? t.data.originalUrl : t.data.url.toString()
								},
								...r == null ? {} : { videoMetadata: r }
							});
							break;
						case `reference`:
							if (l) throw new A({ functionality: `file parts with provider references` });
							e.push({
								fileData: {
									mimeType: Yr$1({ part: t }),
									fileUri: Xr$1({
										reference: t.data.reference,
										provider: `google`
									})
								},
								...r == null ? {} : { videoMetadata: r }
							});
							break;
						case `text`:
							e.push({
								inlineData: {
									mimeType: Nt$1(t.mediaType) ? t.mediaType : `text/plain`,
									data: at$1(new TextEncoder().encode(t.data.text))
								},
								...r == null ? {} : { videoMetadata: r }
							});
							break;
						case `data`: e.push({
							inlineData: {
								mimeType: Yr$1({ part: t }),
								data: at$1(t.data.data)
							},
							...r == null ? {} : { videoMetadata: r }
						});
					}
					break;
				}
			}
			r.push({
				role: `user`,
				parts: e
			});
			break;
		}
		case `assistant`: {
			i = !1;
			let e = !1;
			r.push({
				role: `model`,
				parts: a.map((t) => {
					let n = g(t), r = n?.thoughtSignature == null ? void 0 : String(n.thoughtSignature);
					switch (t.type) {
						case `text`: return t.text.length === 0 && r == null ? void 0 : {
							text: t.text,
							thoughtSignature: r
						};
						case `reasoning`: return t.text.length === 0 && r == null ? void 0 : {
							text: t.text,
							thought: !0,
							thoughtSignature: r
						};
						case `reasoning-file`:
							switch (t.data.type) {
								case `url`: throw new A({ functionality: `File data URLs in assistant messages are not supported` });
								case `data`: return {
									inlineData: {
										mimeType: t.mediaType,
										data: at$1(t.data.data)
									},
									thought: !0,
									thoughtSignature: r
								};
							}
							break;
						case `file`:
							switch (t.data.type) {
								case `url`: throw new A({ functionality: `File data URLs in assistant messages are not supported` });
								case `reference`:
									if (l) throw new A({ functionality: `file parts with provider references` });
									return {
										fileData: {
											mimeType: t.mediaType,
											fileUri: Xr$1({
												reference: t.data.reference,
												provider: `google`
											})
										},
										...n?.thought === !0 ? { thought: !0 } : {},
										thoughtSignature: r
									};
								case `text`: return {
									inlineData: {
										mimeType: Nt$1(t.mediaType) ? t.mediaType : `text/plain`,
										data: at$1(new TextEncoder().encode(t.data.text))
									},
									...n?.thought === !0 ? { thought: !0 } : {},
									thoughtSignature: r
								};
								case `data`: return {
									inlineData: {
										mimeType: t.mediaType,
										data: at$1(t.data.data)
									},
									...n?.thought === !0 ? { thought: !0 } : {},
									thoughtSignature: r
								};
							}
							break;
						case `tool-call`: {
							if (t.providerExecuted === !0 && t.toolName === `code_execution`) return { executableCode: Pe.parse(typeof t.input == `string` ? Cn$1(t.input) : t.input) };
							let i = n?.serverToolCallId == null ? void 0 : String(n.serverToolCallId), a = n?.serverToolType == null ? void 0 : String(n.serverToolType), s = i != null && a != null, c = r ?? (o && (s || r != null || !e) ? h(t.toolName) : void 0);
							return !s && r != null && (e = !0), s ? {
								toolCall: {
									toolType: a,
									args: typeof t.input == `string` ? Cn$1(t.input) : t.input,
									id: i
								},
								thoughtSignature: c
							} : {
								functionCall: {
									...d && t.toolCallId != null ? { id: t.toolCallId } : {},
									name: t.toolName,
									args: Ke(t.input)
								},
								thoughtSignature: c
							};
						}
						case `tool-result`: {
							if (t.toolName === `code_execution` && t.output.type === `json`) return { codeExecutionResult: Fe.parse(t.output.value) };
							let e = n?.serverToolCallId == null ? void 0 : String(n.serverToolCallId), i = n?.serverToolType == null ? void 0 : String(n.serverToolType);
							return e && i ? {
								toolResponse: {
									toolType: i,
									response: t.output.type === `json` ? t.output.value : {},
									id: e
								},
								thoughtSignature: r
							} : void 0;
						}
					}
				}).filter((e) => e !== void 0)
			});
			break;
		}
		case `tool`: {
			i = !1;
			let e = [];
			for (let t of a) {
				if (t.type === `tool-approval-response`) continue;
				let n = g(t), i = n?.serverToolCallId == null ? void 0 : String(n.serverToolCallId), a = n?.serverToolType == null ? void 0 : String(n.serverToolType);
				if (i && a) {
					let e = n?.thoughtSignature == null ? void 0 : String(n.thoughtSignature);
					if (r.length > 0) {
						let n = r[r.length - 1];
						if (n.role === `model`) {
							n.parts.push({
								toolResponse: {
									toolType: a,
									response: t.output.type === `json` ? t.output.value : {},
									id: i
								},
								thoughtSignature: e
							});
							continue;
						}
					}
				}
				let o = t.output;
				if (o.type === `content`) u ? Ue(e, t.toolName, o.value, t.toolCallId, d, f) : We(e, t.toolName, o.value, t.toolCallId, d);
				else {
					let n = o.type === `error-text` || o.type === `error-json` || o.type === `execution-denied`;
					e.push({ functionResponse: {
						...d && t.toolCallId != null ? { id: t.toolCallId } : {},
						name: t.toolName,
						response: {
							name: t.toolName,
							...n ? { error: o.type === `execution-denied` ? o.reason ?? `Tool call execution denied.` : Ve(o.value) } : { content: Ve(o.value) }
						}
					} });
				}
			}
			r.push({
				role: `user`,
				parts: e
			});
			break;
		}
	}
	if (a && n.length > 0 && r.length > 0 && r[0].role === `user`) {
		let e = n.map((e) => e.text).join(`

`);
		r[0].parts.unshift({ text: e + `

` });
	}
	if (p && s != null) {
		let e = Array.from(new Set(m));
		s({
			type: `other`,
			message: `Replayed ${m.length} \`functionCall\` part(s) for a Gemini 3 model without a \`thoughtSignature\` (tools: ${e.map((e) => `\`${e}\``).join(`, `)}). Injected the documented \`skip_thought_signature_validator\` sentinel to keep the request from failing with HTTP 400. The likely cause is application code that drops \`providerOptions.google.thoughtSignature\` when persisting or serializing assistant tool-call messages. See https://ai.google.dev/gemini-api/docs/thought-signatures.`
		});
	}
	return {
		systemInstruction: n.length > 0 && !a ? { parts: n } : void 0,
		contents: r
	};
}
function Ke(e) {
	if (typeof e != `string`) return e;
	try {
		return Cn$1(e);
	} catch {
		return e;
	}
}
async function qe(e, { abortSignal: t, fetch: n, maxBytes: r, supportedUrls: i = {} }) {
	let a = [];
	for (let o of e) if (o.role === `assistant`) {
		let e = [];
		for (let a of o.content) e.push(a.type === `tool-result` ? {
			...a,
			output: await Je(a.output, {
				abortSignal: t,
				fetch: n,
				maxBytes: r,
				supportedUrls: i
			})
		} : a);
		a.push({
			...o,
			content: e
		});
	} else if (o.role === `tool`) {
		let e = [];
		for (let a of o.content) a.type === `tool-result` ? e.push({
			...a,
			output: await Je(a.output, {
				abortSignal: t,
				fetch: n,
				maxBytes: r,
				supportedUrls: i
			})
		}) : e.push(a);
		a.push({
			...o,
			content: e
		});
	} else a.push(o);
	return a;
}
async function Je(t, { abortSignal: n, fetch: r, maxBytes: i, supportedUrls: a }) {
	if (t.type !== `content`) return t;
	let o = [];
	for (let s of t.value) {
		if (s.type !== `file` || s.data.type !== `url` || cn$1({
			url: s.data.url.toString(),
			mediaType: s.mediaType,
			supportedUrls: a
		})) {
			o.push(s);
			continue;
		}
		let t = await Qt$1(s.data.url.toString(), {
			abortSignal: n,
			fetch: r,
			maxBytes: i
		}), c = new Uint8Array(await t.arrayBuffer()), l = jt$1({
			data: c,
			topLevelType: `image`
		});
		o.push({
			...s,
			data: {
				type: `data`,
				data: c
			},
			mediaType: l ?? (t.type && !Nt$1(s.mediaType) ? t.type : s.mediaType)
		});
	}
	return {
		...t,
		value: o
	};
}
function Ye(e) {
	let { const: t, properties: n, items: r, additionalProperties: i, anyOf: a, oneOf: o, ...s } = e;
	return {
		...s,
		...t === void 0 ? {} : { enum: [t] },
		...n == null ? {} : { properties: Xe(n) },
		...r == null ? {} : { items: Array.isArray(r) ? r.map(Ze) : Ze(r) },
		...i == null ? {} : { additionalProperties: typeof i == `boolean` ? i : Ze(i) },
		...a == null ? {} : { anyOf: a.map(Ze) },
		...o == null ? {} : { oneOf: o.map(Ze) },
		...s.$defs == null ? {} : { $defs: Xe(s.$defs) }
	};
}
function Xe(e) {
	return Object.fromEntries(Object.entries(e).map(([e, t]) => [e, Ze(t)]));
}
function Ze(e) {
	return typeof e == `boolean` ? e : Ye(e);
}
const Qe = br$1(() => Or$1(Fc.object({
	responseModalities: Fc.array(Fc.enum([
		`TEXT`,
		`IMAGE`,
		`AUDIO`
	])).optional(),
	thinkingConfig: Fc.object({
		thinkingBudget: Fc.number().optional(),
		includeThoughts: Fc.boolean().optional(),
		thinkingLevel: Fc.enum([
			`minimal`,
			`low`,
			`medium`,
			`high`,
			`xhigh`
		]).optional()
	}).optional(),
	cachedContent: Fc.string().optional(),
	structuredOutputs: Fc.boolean().optional(),
	safetySettings: Fc.array(Fc.object({
		category: Fc.enum([
			`HARM_CATEGORY_UNSPECIFIED`,
			`HARM_CATEGORY_HATE_SPEECH`,
			`HARM_CATEGORY_DANGEROUS_CONTENT`,
			`HARM_CATEGORY_HARASSMENT`,
			`HARM_CATEGORY_SEXUALLY_EXPLICIT`,
			`HARM_CATEGORY_CIVIC_INTEGRITY`
		]),
		threshold: Fc.enum([
			`HARM_BLOCK_THRESHOLD_UNSPECIFIED`,
			`BLOCK_LOW_AND_ABOVE`,
			`BLOCK_MEDIUM_AND_ABOVE`,
			`BLOCK_ONLY_HIGH`,
			`BLOCK_NONE`,
			`OFF`
		])
	})).optional(),
	threshold: Fc.enum([
		`HARM_BLOCK_THRESHOLD_UNSPECIFIED`,
		`BLOCK_LOW_AND_ABOVE`,
		`BLOCK_MEDIUM_AND_ABOVE`,
		`BLOCK_ONLY_HIGH`,
		`BLOCK_NONE`,
		`OFF`
	]).optional(),
	audioTimestamp: Fc.boolean().optional(),
	labels: Fc.record(Fc.string(), Fc.string()).optional(),
	mediaResolution: Fc.enum([
		`MEDIA_RESOLUTION_UNSPECIFIED`,
		`MEDIA_RESOLUTION_LOW`,
		`MEDIA_RESOLUTION_MEDIUM`,
		`MEDIA_RESOLUTION_HIGH`
	]).optional(),
	imageConfig: Fc.object({
		aspectRatio: Fc.enum([
			`1:1`,
			`2:3`,
			`3:2`,
			`3:4`,
			`4:3`,
			`4:5`,
			`5:4`,
			`9:16`,
			`16:9`,
			`21:9`,
			`1:8`,
			`8:1`,
			`1:4`,
			`4:1`
		]).optional(),
		imageSize: Fc.enum([
			`1K`,
			`2K`,
			`4K`,
			`512`
		]).optional(),
		personGeneration: Fc.enum([
			`PERSON_GENERATION_UNSPECIFIED`,
			`ALLOW_ALL`,
			`ALLOW_ADULT`,
			`ALLOW_NONE`
		]).optional(),
		prominentPeople: Fc.enum([
			`PROMINENT_PEOPLE_UNSPECIFIED`,
			`ALLOW_PROMINENT_PEOPLE`,
			`BLOCK_PROMINENT_PEOPLE`
		]).optional(),
		imageOutputOptions: Fc.object({
			mimeType: Fc.enum([`image/jpeg`, `image/png`]).optional(),
			compressionQuality: Fc.number().optional()
		}).optional()
	}).optional(),
	retrievalConfig: Fc.object({ latLng: Fc.object({
		latitude: Fc.number(),
		longitude: Fc.number()
	}).optional() }).optional(),
	streamFunctionCallArguments: Fc.boolean().optional(),
	serviceTier: Fc.enum([
		`standard`,
		`flex`,
		`priority`
	]).optional(),
	continuationToken: Fc.string().optional(),
	sharedRequestType: Fc.enum([
		`priority`,
		`flex`,
		`standard`
	]).optional(),
	requestType: Fc.enum([`shared`]).optional()
})));
const $e = /(^|[/.])gemini-1(?:[.-]|$)/i;
const et = /(^|[/.])gemini-2(?:[.-]|$)/i;
const tt = /(^|[/.])gemini-2\.5(?:[.-]|$)/i;
const nt = /(^|[/.])gemini-/i;
const rt = { language: {
	responseModalities: { description: `Response modalities to generate.` },
	thinkingConfig: { description: `Thinking budget, level, and thought output.` },
	cachedContent: { description: `Cached content to use as request context.` },
	structuredOutputs: { description: `Whether to send the JSON response schema.` },
	safetySettings: { description: `Safety settings for the request.` },
	threshold: { description: `Default threshold for configurable safety categories.` },
	audioTimestamp: { description: `Enable timestamp understanding for audio.` },
	labels: { description: `Billing labels. Vertex AI only.` },
	mediaResolution: { description: `Resolution used to process media inputs.` },
	imageConfig: { description: `Image generation configuration.` },
	retrievalConfig: { description: `Retrieval configuration for tools.` },
	streamFunctionCallArguments: { description: `Stream function arguments. Vertex AI only.` },
	serviceTier: { description: `Service tier. Gemini API only.` },
	continuationToken: { description: `Resume a response using its continuation token.` },
	sharedRequestType: { description: `Shared PayGo tier. Vertex AI only.` },
	requestType: { description: `Request routing type. Vertex AI only.` }
} };
const Z = {
	image: !0,
	objectGeneration: !0,
	tools: !0,
	streaming: !0,
	googleSearch: !0,
	urlContext: !0
};
const it = Object.fromEntries(Object.entries({
	"gemini-nano-banana-2.1": {
		image: !0,
		objectGeneration: !1,
		tools: !1,
		streaming: !1,
		googleSearch: !0,
		urlContext: !1
	},
	"gemini-4-argon": Z,
	"gemini-4-carbon": Z,
	"gemini-4-hydrogen": Z,
	"gemini-3.8-flash": Z,
	"gemini-3.7-flash": Z,
	"gemini-3.6-flash": Z,
	"gemini-3.5-flash": Z,
	"gemini-3.5-flash-lite": Z,
	"gemini-3.1-pro-preview": Z,
	"gemini-3.1-flash-image-preview": Z,
	"gemini-3.1-flash-lite-preview": Z,
	"gemini-3-pro-preview": Z,
	"gemini-3-pro-image-preview": Z,
	"gemini-3-flash-preview": Z,
	"gemini-2.5-pro": Z,
	"gemini-2.5-flash": Z,
	"gemini-2.5-flash-lite": Z,
	"gemini-2.5-flash-lite-preview-06-17": Z,
	"gemini-2.0-flash": Z
}).map(([e, t]) => [e, ot(e, t)]));
function at(e) {
	return Object.prototype.hasOwnProperty.call(it, e) ? it[e] : ot(e);
}
function ot(e, t) {
	let n = lt(e), r = t != null, i = e.toLowerCase(), a = n.usesGemini3Features && !e.includes(`gemini-3-pro-image`) ? `level` : `budget`, o = /(^|[/.])gemini-4-hydrogen(?:-|$)/i.test(e), s = o ? `low` : ut(e);
	return {
		capabilities: { language: {
			inputs: {
				image: t?.image ?? `unknown`,
				audio: `unknown`
			},
			objectGeneration: t?.objectGeneration ?? `unknown`,
			tools: {
				usage: t?.tools ?? `unknown`,
				streaming: t?.streaming ?? `unknown`,
				gemini2: n.supportsGemini2Tools,
				googleSearch: t?.googleSearch ?? `unknown`,
				urlContext: t?.urlContext ?? `unknown`,
				fileSearch: n.supportsFileSearch,
				mixed: n.usesGemini3Features,
				functionResponseParts: n.usesGemini3Features
			},
			reasoning: {
				support: `unknown`,
				efforts: a === `level` ? [
					...s === `minimal` ? [`minimal`] : [],
					`low`,
					`medium`,
					`high`,
					...o ? [`xhigh`] : []
				] : void 0,
				minBudget: i.includes(`2.5-pro`) ? 128 : 0,
				maxBudget: i.includes(`2.5-pro`) || i.includes(`gemini-3-pro-image`) ? 32768 : 24576
			},
			sampling: {
				temperature: `unknown`,
				topP: `unknown`,
				topK: `unknown`,
				logprobs: !1,
				penalties: !tt.test(e) || { condition: `Only supported on the Vertex AI API.` }
			},
			structuredOutput: { withFunctionTools: n.usesGemini3Features }
		} },
		providerOptions: { language: st(r ? !0 : `unknown`, {
			labels: { condition: `Only supported on the Vertex AI API.` },
			sharedRequestType: { condition: `Only supported on the Vertex AI API.` },
			requestType: { condition: `Only supported on the Vertex AI API.` },
			serviceTier: { condition: `Only supported on the Gemini API.` },
			streamFunctionCallArguments: { condition: `Only supported for streaming requests on the Vertex AI API with Gemini 3 or newer.` }
		}) },
		requestConfig: { language: {
			systemInstruction: i.startsWith(`gemma-`) ? `user` : `system`,
			thinkingFormat: a,
			reasoningMaxOutputTokens: 65536,
			jsonResponseTool: /(^|\/)gemini-/i.test(e)
		} }
	};
}
function st(e, t) {
	return Object.fromEntries(Object.keys(rt.language).map((n) => [n, t[n] ?? e]));
}
function ct(e) {
	return $e.test(e) || /(^|[/.])gemini-pro(?:-vision)?$/i.test(e) || /(^|[/.])gemini-robotics-er-1\.5(?:[.-]|$)/i.test(e);
}
function lt(e) {
	let t = nt.test(e), n = et.test(e), r = ct(e), i = t && !(r || n);
	return {
		supportsGemini2Tools: t && !r || e.toLowerCase().includes(`nano-banana`),
		supportsFileSearch: tt.test(e) || i,
		usesGemini3Features: i
	};
}
function ut(e) {
	let t = /(?:^|[/.])(gemini-[^/]*)$/i.exec(e)?.[1].toLowerCase();
	if (t === `gemini-flash-latest`) return `low`;
	let n = /^gemini-(\d+)(?:\.\d+)?-pro(?:$|-)/.exec(t ?? ``);
	if (Number(n?.[1]) >= 3) return `low`;
	let r = /^gemini-(\d+)\.(\d+)-flash(?:$|-(?!lite(?:-|$)))/.exec(t ?? ``);
	if (r == null) return `minimal`;
	let i = Number(r[1]), a = Number(r[2]);
	return i > 3 || i === 3 && a >= 7 ? `low` : `minimal`;
}
function dt(e) {
	let { tools: t } = at(e).capabilities.language;
	return {
		supportsGemini2Tools: t.gemini2,
		supportsFileSearch: t.fileSearch,
		usesGemini3Features: t.mixed
	};
}
function ft({ tools: e, toolChoice: t, modelId: n, isVertexProvider: r = !1 }) {
	t?.type === `none` && (e = e?.filter((e) => e.type === `function`)), e = e?.length ? e : void 0;
	let i = [], { supportsGemini2Tools: a, supportsFileSearch: o, usesGemini3Features: s } = dt(n);
	if (e == null) return {
		tools: void 0,
		toolConfig: void 0,
		toolWarnings: i
	};
	let c = e.some((e) => e.type === `function`), l = e.some((e) => e.type === `provider`);
	if (c && l && !s && i.push({
		type: `unsupported`,
		feature: `combination of function and provider-defined tools`
	}), l) {
		let n = [];
		if (e.filter((e) => e.type === `provider`).forEach((e) => {
			switch (e.id) {
				case `google.google_search`:
					a ? n.push({ googleSearch: { ...e.args } }) : i.push({
						type: `unsupported`,
						feature: `provider-defined tool ${e.id}`,
						details: `Google Search requires Gemini 2.0 or newer.`
					});
					break;
				case `google.enterprise_web_search`:
					a ? n.push({ enterpriseWebSearch: {} }) : i.push({
						type: `unsupported`,
						feature: `provider-defined tool ${e.id}`,
						details: `Enterprise Web Search requires Gemini 2.0 or newer.`
					});
					break;
				case `google.url_context`:
					a ? n.push({ urlContext: {} }) : i.push({
						type: `unsupported`,
						feature: `provider-defined tool ${e.id}`,
						details: `The URL context tool is not supported with other Gemini models than Gemini 2.`
					});
					break;
				case `google.code_execution`:
					a ? n.push({ codeExecution: {} }) : i.push({
						type: `unsupported`,
						feature: `provider-defined tool ${e.id}`,
						details: `The code execution tool is not supported with other Gemini models than Gemini 2.`
					});
					break;
				case `google.file_search`:
					o ? n.push({ fileSearch: { ...e.args } }) : i.push({
						type: `unsupported`,
						feature: `provider-defined tool ${e.id}`,
						details: `The file search tool is only supported with Gemini 2.5 models and Gemini 3 models.`
					});
					break;
				case `google.vertex_rag_store`:
					a ? n.push({ retrieval: { vertex_rag_store: {
						rag_resources: { rag_corpus: e.args.ragCorpus },
						similarity_top_k: e.args.topK
					} } }) : i.push({
						type: `unsupported`,
						feature: `provider-defined tool ${e.id}`,
						details: `The RAG store tool is not supported with other Gemini models than Gemini 2.`
					});
					break;
				case `google.google_maps`:
					a ? n.push({ googleMaps: {} }) : i.push({
						type: `unsupported`,
						feature: `provider-defined tool ${e.id}`,
						details: `The Google Maps grounding tool is not supported with Gemini models other than Gemini 2 or newer.`
					});
					break;
				default: i.push({
					type: `unsupported`,
					feature: `provider-defined tool ${e.id}`
				});
			}
		}), c && s && n.length > 0) {
			let a = [];
			for (let t of e) t.type === `function` && a.push(pt(t));
			let o = {
				functionCallingConfig: { mode: `VALIDATED` },
				...!r && { includeServerSideToolInvocations: !0 }
			};
			if (t != null) switch (t.type) {
				case `auto`: break;
				case `none`:
					o.functionCallingConfig = { mode: `NONE` };
					break;
				case `required`:
					o.functionCallingConfig = { mode: `ANY` };
					break;
				case `tool`: o.functionCallingConfig = {
					mode: `ANY`,
					allowedFunctionNames: [t.toolName]
				};
			}
			return {
				tools: [...n, { functionDeclarations: a }],
				toolConfig: o,
				toolWarnings: i
			};
		}
		return {
			tools: n.length > 0 ? n : void 0,
			toolConfig: void 0,
			toolWarnings: i
		};
	}
	let u = [], d = !1;
	for (let t of e) switch (t.type) {
		case `function`:
			u.push(pt(t)), t.strict === !0 && (d = !0);
			break;
		default: i.push({
			type: `unsupported`,
			feature: `function tool ${t.name}`
		});
	}
	if (t == null) return {
		tools: [{ functionDeclarations: u }],
		toolConfig: d ? { functionCallingConfig: { mode: `VALIDATED` } } : void 0,
		toolWarnings: i
	};
	let f = t.type;
	switch (f) {
		case `auto`: return {
			tools: [{ functionDeclarations: u }],
			toolConfig: { functionCallingConfig: { mode: d ? `VALIDATED` : `AUTO` } },
			toolWarnings: i
		};
		case `none`: return {
			tools: [{ functionDeclarations: u }],
			toolConfig: { functionCallingConfig: { mode: `NONE` } },
			toolWarnings: i
		};
		case `required`: return {
			tools: [{ functionDeclarations: u }],
			toolConfig: { functionCallingConfig: { mode: `ANY` } },
			toolWarnings: i
		};
		case `tool`: return {
			tools: [{ functionDeclarations: u }],
			toolConfig: { functionCallingConfig: {
				mode: `ANY`,
				allowedFunctionNames: [t.toolName]
			} },
			toolWarnings: i
		};
		default: throw new A({ functionality: `tool choice type: ${f}` });
	}
}
function pt(e) {
	return {
		name: e.name,
		description: e.description ?? ``,
		parametersJsonSchema: e.inputSchema
	};
}
var mt = class {
	constructor() {
		this.accumulatedArgs = {}, this.jsonText = ``, this.pathStack = [], this.stringOpen = !1;
	}
	processPartialArgs(e) {
		let t = ``;
		for (let n of e) {
			let e = n.jsonPath.endsWith(`[]`), r = (e ? n.jsonPath.slice(0, -2) : n.jsonPath).replace(/^\$\./, ``);
			if (!r || r === `$`) continue;
			let i = ht(r);
			if (!bt(this.accumulatedArgs, i)) continue;
			let a = yt(this.accumulatedArgs, i);
			if (n.stringValue != null && a !== void 0) {
				let e = JSON.stringify(n.stringValue).slice(1, -1);
				xt(this.accumulatedArgs, i, a + n.stringValue), t += e, n.willContinue !== !0 && (t += this.closeOpenString());
				continue;
			}
			let o = St(n);
			if (o == null) {
				if (a !== void 0) {
					typeof a == `string` && n.willContinue !== !0 && (t += this.closeOpenString());
					continue;
				}
				if (n.willContinue === !0) continue;
				xt(this.accumulatedArgs, i, e ? [] : {}), t += this.emitContainer(i, e);
			} else xt(this.accumulatedArgs, i, o.value), t += this.emitNavigationTo(i, n, o.json);
		}
		return this.jsonText += t, {
			currentJSON: this.accumulatedArgs,
			textDelta: t
		};
	}
	finalize() {
		let e = JSON.stringify(this.accumulatedArgs);
		return {
			finalJSON: e,
			closingDelta: e.slice(this.jsonText.length)
		};
	}
	closeOpenString() {
		return this.stringOpen ? (this.stringOpen = !1, `"`) : ``;
	}
	ensureRoot() {
		return this.pathStack.length === 0 ? (this.pathStack.push({
			segment: ``,
			isArray: !1,
			childCount: 0
		}), `{`) : ``;
	}
	emitNavigationTo(e, t, n) {
		let r = this.closeOpenString();
		r += this.ensureRoot();
		let i = e.slice(0, -1), a = e[e.length - 1], o = this.findCommonStackDepth(i);
		return r += this.closeDownTo(o), r += this.openDownTo(i, a), r += this.emitLeaf(a, t, n), r;
	}
	emitContainer(e, t) {
		let n = this.closeOpenString();
		n += this.ensureRoot();
		let r = this.findCommonStackDepth(e);
		return n += this.closeDownTo(r), n += this.openDownTo(e, t ? 0 : ``), n;
	}
	findCommonStackDepth(e) {
		let t = Math.min(this.pathStack.length - 1, e.length), n = 0;
		for (let r = 0; r < t && this.pathStack[r + 1].segment === e[r]; r++) n++;
		return n + 1;
	}
	closeDownTo(e) {
		let t = ``;
		for (; this.pathStack.length > e;) {
			let e = this.pathStack.pop();
			t += e.isArray ? `]` : `}`;
		}
		return t;
	}
	openDownTo(e, t) {
		let n = ``, r = this.pathStack.length - 1;
		for (let i = r; i < e.length; i++) {
			let r = e[i], a = this.pathStack[this.pathStack.length - 1];
			a.childCount > 0 && (n += `,`), a.childCount++, typeof r == `string` && (n += `${JSON.stringify(r)}:`);
			let o = typeof (i + 1 < e.length ? e[i + 1] : t) == `number`;
			n += o ? `[` : `{`, this.pathStack.push({
				segment: r,
				isArray: o,
				childCount: 0
			});
		}
		return n;
	}
	emitLeaf(e, t, n) {
		let r = ``, i = this.pathStack[this.pathStack.length - 1];
		return i.childCount > 0 && (r += `,`), i.childCount++, typeof e == `string` && (r += `${JSON.stringify(e)}:`), t.stringValue != null && t.willContinue ? (r += n.slice(0, -1), this.stringOpen = !0) : r += n, r;
	}
};
function ht(e) {
	let t = [];
	for (let n of e.split(`.`)) {
		let e = n.indexOf(`[`);
		if (e === -1) t.push(n);
		else {
			e > 0 && t.push(n.slice(0, e));
			for (let e of n.matchAll(/\[(\d+)\]/g)) t.push(parseInt(e[1], 10));
		}
	}
	return t;
}
const gt = Object.prototype.hasOwnProperty;
function _t(e, t) {
	return gt.call(e, t);
}
function vt(e, t, n) {
	Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		configurable: !0,
		writable: !0
	});
}
function yt(e, t) {
	let n = e;
	for (let e of t) {
		if (typeof n != `object` || !n) return;
		let t = n;
		if (!_t(t, e)) return;
		n = t[e];
	}
	return n;
}
function bt(e, t) {
	let n = e;
	for (let e = 0; e < t.length; e++) {
		let r = t[e];
		if (Array.isArray(n) && typeof r == `string`) {
			let n = Number(r);
			Number.isInteger(n) && n >= 0 && n < 2 ** 32 - 1 && String(n) === r && (r = n, t[e] = n);
		}
		if (typeof r == `number`) {
			let e = Array.isArray(n) ? n.length : n == null ? 0 : void 0;
			if (e !== void 0 && r > e) return !1;
		}
		n = typeof n == `object` && n && _t(n, r) ? n[r] : void 0;
	}
	return !0;
}
function xt(e, t, n) {
	let r = e;
	for (let e = 0; e < t.length - 1; e++) {
		let n = t[e], i = t[e + 1];
		_t(r, n) && r[n] != null || vt(r, n, typeof i == `number` ? [] : {}), r = r[n];
	}
	vt(r, t[t.length - 1], n);
}
function St(e) {
	let t = e.stringValue ?? e.numberValue ?? e.boolValue;
	if (t != null) return {
		value: t,
		json: JSON.stringify(t)
	};
	if (`nullValue` in e) return {
		value: null,
		json: `null`
	};
}
function Ct({ finishReason: e, hasToolCalls: t }) {
	switch (e) {
		case `STOP`: return t ? `tool-calls` : `stop`;
		case `MAX_TOKENS`:
		case `CONTINUATION`: return `length`;
		case `IMAGE_SAFETY`:
		case `RECITATION`:
		case `SAFETY`:
		case `BLOCKLIST`:
		case `PROHIBITED_CONTENT`:
		case `SPII`: return `content-filter`;
		case `MALFORMED_FUNCTION_CALL`: return `error`;
		default: return `other`;
	}
}
const wt = [
	`HARM_CATEGORY_HATE_SPEECH`,
	`HARM_CATEGORY_DANGEROUS_CONTENT`,
	`HARM_CATEGORY_HARASSMENT`,
	`HARM_CATEGORY_SEXUALLY_EXPLICIT`
];
const Tt = {
	"image/png": [/^gs:\/\/.*$/],
	"image/jpeg": [/^gs:\/\/.*$/],
	"image/webp": [/^gs:\/\/.*$/],
	"application/pdf": [/^gs:\/\/.*$/],
	"text/plain": [/^gs:\/\/.*$/]
};
var Et = class e {
	static [u$1](e) {
		return yi$1({
			modelId: e.modelId,
			config: e.config
		});
	}
	static [d](t) {
		return new e(t.modelId, t.config);
	}
	constructor(e, t) {
		this.specificationVersion = `v4`, this.modelId = e, this.config = t, this.generateId = t.generateId ?? nn$1;
	}
	get provider() {
		return this.config.provider;
	}
	get supportedUrls() {
		return this.config.supportedUrls?.() ?? {};
	}
	static async prepareRequest({ modelId: e, config: t, options: { prompt: n, maxOutputTokens: r, temperature: a, topP: o, topK: s, frequencyPenalty: c, presencePenalty: l, stopSequences: u, responseFormat: d, seed: f, tools: p, toolChoice: m, reasoning: h, providerOptions: g, abortSignal: _ }, isStreaming: v = !1 }) {
		let y = [], b = t.provider.includes(`vertex`) ? [`googleVertex`, `vertex`] : [`google`], { options: x } = await Nr$1({
			providerOptions: g,
			namespaces: [...b, `google`],
			resolution: `first`,
			schema: Qe
		}), S = t.provider.startsWith(`google.vertex.`);
		p?.some((e) => e.type === `provider` && e.id === `google.vertex_rag_store`) && !S && y.push({
			type: `other`,
			message: `The 'vertex_rag_store' tool is only supported with the Google Vertex provider and might not be supported or could behave unexpectedly with the current Google provider (${t.provider}).`
		}), x?.streamFunctionCallArguments && !S && y.push({
			type: `other`,
			message: `'streamFunctionCallArguments' is only supported on the Vertex AI API and will be ignored with the current Google provider (${t.provider}). See https://docs.cloud.google.com/vertex-ai/generative-ai/docs/multimodal/function-calling#streaming-fc`
		}), x?.serviceTier && S && y.push({
			type: `other`,
			message: `'serviceTier' is a Gemini API option and is not supported on Vertex AI. Use 'sharedRequestType' (and optionally 'requestType') instead. See https://docs.cloud.google.com/vertex-ai/generative-ai/docs/priority-paygo`
		}), (x?.sharedRequestType || x?.requestType) && !S && y.push({
			type: `other`,
			message: `'sharedRequestType' and 'requestType' are Vertex AI options and are ignored with the current Google provider (${t.provider}).`
		});
		let C = S && (x?.sharedRequestType || x?.requestType) ? {
			...x.sharedRequestType && { "X-Vertex-AI-LLM-Shared-Request-Type": x.sharedRequestType },
			...x.requestType && { "X-Vertex-AI-LLM-Request-Type": x.requestType }
		} : void 0, w = S ? void 0 : x?.serviceTier, T = x?.imageConfig;
		if (T != null && !S) {
			let { personGeneration: e, prominentPeople: n, imageOutputOptions: r, ...i } = T, a = Object.entries({
				personGeneration: e,
				prominentPeople: n,
				imageOutputOptions: r
			}).filter(([, e]) => e != null).map(([e]) => `'imageConfig.${e}'`);
			a.length > 0 && (y.push({
				type: `other`,
				message: `${a.join(`, `)} ${a.length === 1 ? `is a Vertex AI option and is` : `are Vertex AI options and are`} ignored with the current Google provider (${t.provider}).`
			}), T = i);
		}
		let E = at(e), D = E.requestConfig.language.systemInstruction === `user`, O = !S && E.capabilities.language.sampling.penalties !== !0;
		O && c != null && y.push({
			type: `unsupported`,
			feature: `frequencyPenalty`
		}), O && l != null && y.push({
			type: `unsupported`,
			feature: `presencePenalty`
		});
		let k = E.capabilities.language.tools.functionResponseParts, A = k && t.downloadToolResultFiles?.supportsGoogleCloudStorageUrls ? Tt : void 0, { contents: j, systemInstruction: M } = Ge(t.downloadToolResultFiles ? await qe(n, {
			abortSignal: _,
			maxBytes: t.downloadToolResultFiles.maxBytes,
			fetch: t.downloadToolResultFiles.fetch,
			supportedUrls: A
		}) : n, {
			isGemmaModel: D,
			isGemini3Model: k,
			onWarning: (e) => y.push(e),
			providerOptionsNames: b,
			supportsFunctionResponseParts: k,
			includeFunctionCallIds: !S,
			supportedFunctionResponseUrls: A
		}), { tools: N, toolConfig: F, toolWarnings: I } = ft({
			tools: p,
			toolChoice: m,
			modelId: e,
			isVertexProvider: S
		}), ee = dt$1({
			tools: p,
			providerToolNames: { "google.code_execution": `code_execution` }
		}), L = x?.thinkingConfig?.thinkingBudget != null || x?.thinkingConfig?.thinkingLevel != null ? void 0 : Dt({
			reasoning: h,
			modelId: e,
			warnings: y
		}), R = x?.thinkingConfig || L ? {
			...L,
			...x?.thinkingConfig
		} : void 0, te = v && S ? x?.streamFunctionCallArguments ?? !1 : void 0, ne = x?.threshold, re = x?.safetySettings ?? (ne == null ? void 0 : wt.map((e) => ({
			category: e,
			threshold: ne
		}))), z = F || te || x?.retrievalConfig ? {
			...F,
			...te && { functionCallingConfig: {
				...F?.functionCallingConfig,
				streamFunctionCallArguments: !0
			} },
			...x?.retrievalConfig && { retrievalConfig: x.retrievalConfig }
		} : void 0;
		return {
			args: {
				generationConfig: {
					maxOutputTokens: r,
					temperature: a,
					topK: s,
					topP: o,
					frequencyPenalty: O ? void 0 : c,
					presencePenalty: O ? void 0 : l,
					stopSequences: u,
					seed: f,
					responseMimeType: d?.type === `json` ? `application/json` : void 0,
					responseJsonSchema: d?.type === `json` && d.schema != null && (x?.structuredOutputs ?? !0) ? Ye(d.schema) : void 0,
					...x?.audioTimestamp && { audioTimestamp: x.audioTimestamp },
					responseModalities: x?.responseModalities,
					thinkingConfig: R,
					...x?.mediaResolution && { mediaResolution: x.mediaResolution },
					...T && { imageConfig: T }
				},
				contents: j,
				systemInstruction: D ? void 0 : M,
				safetySettings: re,
				tools: N,
				toolConfig: z,
				cachedContent: x?.cachedContent,
				labels: x?.labels,
				serviceTier: w,
				...x?.continuationToken != null && { continuationToken: x.continuationToken }
			},
			warnings: [...y, ...I],
			providerOptionsNames: b,
			extraHeaders: C,
			toolNameMapping: ee
		};
	}
	async getArgs(t, { isStreaming: n = !1 } = {}) {
		let { responseFormat: r, toolChoice: i } = t, a = i?.type === `none` ? t.tools?.filter((e) => e.type === `function`) : t.tools, o = at(this.modelId), { structuredOutput: s } = o.capabilities.language, c;
		if (r?.type === `json` && r.schema != null && a?.some((e) => e.type === `function`) && o.requestConfig.language.jsonResponseTool && (!s.withFunctionTools || i?.type === `required` || i?.type === `tool`)) {
			let e = `json`;
			for (let t = 1; a.some((t) => t.name === e); t++) e = `json_${t}`;
			c = {
				type: `function`,
				name: e,
				description: r.description ?? `Respond with a JSON object.`,
				inputSchema: r.schema
			};
		}
		return {
			...await e.prepareRequest({
				modelId: this.modelId,
				config: this.config,
				options: c == null ? t : {
					...t,
					responseFormat: void 0,
					tools: [...a ?? [], c],
					toolChoice: i?.type === `tool` ? i : i?.type === `none` ? {
						type: `tool`,
						toolName: c.name
					} : { type: `required` }
				},
				isStreaming: n
			}),
			jsonResponseToolName: c?.name
		};
	}
	static convertGenerateContentResponse({ config: e, response: t, responseHeaders: n, warnings: r, providerOptionsNames: i, toolNameMapping: a, jsonResponseToolName: o, initialPromptTokenCount: s, groundingMetadataPerRequest: c }) {
		let l = (e) => Object.fromEntries(i.map((t) => [t, e])), u = t.candidates?.[0], d = t.promptFeedback?.blockReason, f = Bt(d) ? d : void 0, p = u?.finishReason == null && f != null, m = u?.finishReason ?? f, h = [], g = u?.content?.parts ?? [], _ = t.usageMetadata, v, y;
		for (let t of g) if (`executableCode` in t && t.executableCode?.code) {
			let n = e.generateId();
			v = n, h.push({
				type: `tool-call`,
				toolCallId: n,
				toolName: a?.toCustomToolName(`code_execution`) ?? `code_execution`,
				input: JSON.stringify(t.executableCode),
				providerExecuted: !0
			});
		} else if (`codeExecutionResult` in t && t.codeExecutionResult) h.push({
			type: `tool-result`,
			toolCallId: v,
			toolName: a?.toCustomToolName(`code_execution`) ?? `code_execution`,
			result: {
				outcome: t.codeExecutionResult.outcome,
				output: t.codeExecutionResult.output ?? ``
			}
		});
		else if (`text` in t && t.text != null) {
			if (o != null && t.thought !== !0) continue;
			let e = t.thoughtSignature ? l({ thoughtSignature: t.thoughtSignature }) : void 0;
			if (t.text.length === 0) {
				if (e != null && h.length > 0) {
					let t = h[h.length - 1];
					t.providerMetadata = e;
				}
			} else h.push({
				type: t.thought === !0 ? `reasoning` : `text`,
				text: t.text,
				providerMetadata: e
			});
		} else if (`functionCall` in t && t.functionCall.name != null) {
			if (t.functionCall.name === o) {
				h.push({
					type: `text`,
					text: typeof t.functionCall.args == `string` ? t.functionCall.args : JSON.stringify(t.functionCall.args ?? {}),
					...t.thoughtSignature ? { providerMetadata: l({ thoughtSignature: t.thoughtSignature }) } : {}
				});
				continue;
			}
			h.push({
				type: `tool-call`,
				toolCallId: t.functionCall.id || e.generateId(),
				toolName: t.functionCall.name,
				input: JSON.stringify(t.functionCall.args ?? {}),
				providerMetadata: t.thoughtSignature ? l({ thoughtSignature: t.thoughtSignature }) : void 0
			});
		} else if (`inlineData` in t) {
			let e = t.thought === !0, n = !!t.thoughtSignature;
			h.push({
				type: e ? `reasoning-file` : `file`,
				data: {
					type: `data`,
					data: t.inlineData.data
				},
				mediaType: t.inlineData.mimeType,
				providerMetadata: n ? l({ thoughtSignature: t.thoughtSignature }) : void 0
			});
		} else if (`toolCall` in t && t.toolCall) {
			let n = t.toolCall.id || e.generateId();
			y = n, h.push({
				type: `tool-call`,
				toolCallId: n,
				toolName: `server:${t.toolCall.toolType}`,
				input: JSON.stringify(t.toolCall.args ?? {}),
				providerExecuted: !0,
				dynamic: !0,
				providerMetadata: t.thoughtSignature ? l({
					thoughtSignature: t.thoughtSignature,
					serverToolCallId: n,
					serverToolType: t.toolCall.toolType
				}) : l({
					serverToolCallId: n,
					serverToolType: t.toolCall.toolType
				})
			});
		} else if (`toolResponse` in t && t.toolResponse) {
			let n = y || t.toolResponse.id || e.generateId();
			h.push({
				type: `tool-result`,
				toolCallId: n,
				toolName: `server:${t.toolResponse.toolType}`,
				result: t.toolResponse.response ?? {},
				providerMetadata: t.thoughtSignature ? l({
					thoughtSignature: t.thoughtSignature,
					serverToolCallId: n,
					serverToolType: t.toolResponse.toolType
				}) : l({
					serverToolCallId: n,
					serverToolType: t.toolResponse.toolType
				})
			}), y = void 0;
		}
		let b = At({
			groundingMetadata: u?.groundingMetadata,
			generateId: e.generateId
		}) ?? [];
		for (let e of b) h.push(e);
		return {
			content: h,
			finishReason: {
				unified: p ? `content-filter` : Ct({
					finishReason: m,
					hasToolCalls: h.some((e) => e.type === `tool-call` && !e.providerExecuted)
				}),
				raw: m
			},
			usage: Ae(_),
			warnings: r,
			providerMetadata: l({
				promptFeedback: t.promptFeedback ?? null,
				groundingMetadata: u?.groundingMetadata ?? null,
				...c == null ? {} : { groundingMetadataPerRequest: c },
				urlContextMetadata: u?.urlContextMetadata ?? null,
				safetyRatings: u?.safetyRatings ?? null,
				usageMetadata: _ ?? null,
				finishMessage: u?.finishMessage ?? null,
				serviceTier: _?.serviceTier ?? n?.[`x-gemini-service-tier`] ?? null,
				...u?.continuationToken == null ? {} : { continuationToken: u.continuationToken },
				...s == null ? {} : { initialPromptTokenCount: s }
			}),
			response: { id: t.responseId ?? void 0 }
		};
	}
	async doGenerate(t) {
		let { args: n, warnings: r, providerOptionsNames: i, extraHeaders: a, toolNameMapping: o, jsonResponseToolName: s } = await this.getArgs(t), c = async (e) => zr$1({
			url: `${this.config.baseURL}/${Y(this.modelId)}:generateContent`,
			headers: Ve$1(await qr$1(this.config.headers), t.headers, a),
			body: e,
			failedResponseHandler: J,
			successfulResponseHandler: ui$1(Rt),
			abortSignal: t.abortSignal,
			fetch: this.config.fetch
		}), { responseHeaders: l, value: u, rawValue: d } = await c(n), f = [], p = [], m, h = u.usageMetadata?.promptTokenCount, g = !1;
		for (;;) {
			let t = u.candidates?.[0];
			p.push(t?.groundingMetadata ?? null);
			let a = t?.finishReason === `CONTINUATION` ? t.continuationToken : void 0;
			if (m = je(m, u.usageMetadata ?? void 0), a == null) break;
			f.push(...e.convertGenerateContentResponse({
				config: this.config,
				response: u,
				warnings: r,
				providerOptionsNames: i,
				toolNameMapping: o,
				jsonResponseToolName: s
			}).content), g = !0, {responseHeaders: l, value: u, rawValue: d} = await c({
				...n,
				continuationToken: a
			});
		}
		let _ = e.convertGenerateContentResponse({
			config: this.config,
			response: {
				...u,
				usageMetadata: m
			},
			responseHeaders: l,
			warnings: r,
			providerOptionsNames: i,
			toolNameMapping: o,
			jsonResponseToolName: s,
			initialPromptTokenCount: g ? h : void 0,
			groundingMetadataPerRequest: g ? p : void 0
		}), v = {
			..._,
			content: [...f, ..._.content]
		};
		return {
			...v,
			request: { body: n },
			response: {
				...v.response,
				headers: l,
				body: d
			}
		};
	}
	async doStream(e) {
		let { args: t, warnings: n, providerOptionsNames: r, extraHeaders: i, toolNameMapping: a, jsonResponseToolName: o } = await this.getArgs(e, { isStreaming: !0 }), s = (e) => Object.fromEntries(r.map((t) => [t, e])), c = async (t) => zr$1({
			url: `${this.config.baseURL}/${Y(this.modelId)}:streamGenerateContent?alt=sse`,
			headers: Ve$1(await qr$1(this.config.headers), e.headers, i),
			body: t,
			failedResponseHandler: J,
			successfulResponseHandler: li$1(zt),
			abortSignal: e.abortSignal,
			fetch: this.config.fetch
		}), { responseHeaders: l, value: u } = await c(t), d = [], f = null, p = ke({
			stream: u,
			getContinuationToken: (e) => {
				let t = e.candidates?.[0];
				return t?.groundingMetadata != null && (f = t.groundingMetadata), t?.finishReason === `CONTINUATION` ? t.continuationToken ?? void 0 : void 0;
			},
			continueStream: async (e) => {
				let { value: n } = await c({
					...t,
					continuationToken: e
				});
				return d.push(f), f = null, n;
			}
		}), m = {
			unified: `interrupted`,
			raw: void 0
		}, h, g, _, v = null, y = null, x = null, S = null, C = null, w = null, T, E = this.config.generateId, D = !1, O = !1, j = null, M = null, N = 0, P = /* @__PURE__ */ new Set(), F, I, L = [], R = (e) => {
			let t = L.pop();
			if (t == null) return;
			j !== null && (e.enqueue({
				type: `text-end`,
				id: j
			}), j = null), M !== null && (e.enqueue({
				type: `reasoning-end`,
				id: M
			}), M = null);
			let { finalJSON: n, closingDelta: r } = t.accumulator.finalize();
			r.length > 0 && e.enqueue({
				type: `tool-input-delta`,
				id: t.toolCallId,
				delta: r,
				providerMetadata: t.providerMetadata
			}), e.enqueue({
				type: `tool-input-end`,
				id: t.toolCallId,
				providerMetadata: t.providerMetadata
			}), e.enqueue({
				type: `tool-call`,
				toolCallId: t.toolCallId,
				toolName: t.toolName,
				input: n,
				providerMetadata: t.providerMetadata
			}), D = !0;
		}, te = {
			stream: p.pipeThrough(new TransformStream({
				start(e) {
					e.enqueue({
						type: `stream-start`,
						warnings: n
					});
				},
				transform(t, n) {
					if (`type` in t) {
						m = {
							unified: `interrupted`,
							raw: void 0
						};
						return;
					}
					if (e.includeRawChunks && n.enqueue({
						type: `raw`,
						rawValue: t.rawValue
					}), !t.success) {
						m.unified === `interrupted` && (m = {
							unified: `error`,
							raw: void 0
						}), n.enqueue({
							type: `error`,
							error: t.error
						});
						return;
					}
					let r = t.value;
					if (r.error != null) {
						m = {
							unified: `error`,
							raw: void 0
						};
						let e = r.error, t = e.code ?? ye(e.status);
						n.enqueue({
							type: `error`,
							error: pt$1({
								message: e.message,
								type: e.status,
								code: e.code ?? void 0,
								statusCode: t,
								isRetryable: t != null && (t === 408 || t === 409 || t === 429 || t >= 500),
								data: e
							})
						});
						return;
					}
					!O && r.responseId != null && (O = !0, n.enqueue({
						type: `response-metadata`,
						id: r.responseId
					}));
					let i = r.usageMetadata;
					i != null && (h = i), r.promptFeedback != null && T == null && (v = r.promptFeedback, Bt(r.promptFeedback.blockReason) && (T = r.promptFeedback.blockReason, m = {
						unified: `content-filter`,
						raw: T
					}));
					let o = r.candidates?.[0];
					if (o != null && (o.groundingMetadata != null && (y = o.groundingMetadata), o.urlContextMetadata != null && (x = o.urlContextMetadata), o.safetyRatings != null && (S = o.safetyRatings), o.finishMessage != null && (C = o.finishMessage), o.continuationToken != null && (w = o.continuationToken)), T != null || o == null) return;
					let c = o.content, l = At({
						groundingMetadata: o.groundingMetadata,
						generateId: E,
						emittedSourceKeys: P
					});
					if (l != null) for (let e of l) n.enqueue(e);
					if (c != null) {
						let e = c.parts ?? [];
						for (let t of e) if (`executableCode` in t && t.executableCode?.code) {
							let e = E();
							F = e, n.enqueue({
								type: `tool-call`,
								toolCallId: e,
								toolName: a.toCustomToolName(`code_execution`),
								input: JSON.stringify(t.executableCode),
								providerExecuted: !0
							});
						} else if (`codeExecutionResult` in t && t.codeExecutionResult) {
							let e = F;
							e && n.enqueue({
								type: `tool-result`,
								toolCallId: e,
								toolName: a.toCustomToolName(`code_execution`),
								result: {
									outcome: t.codeExecutionResult.outcome,
									output: t.codeExecutionResult.output ?? ``
								}
							});
						} else if (`text` in t && t.text != null) {
							let e = t.thoughtSignature ? s({ thoughtSignature: t.thoughtSignature }) : void 0;
							if (t.text.length === 0) {
								if (e != null) {
									if (j !== null) n.enqueue({
										type: `text-delta`,
										id: j,
										delta: ``,
										providerMetadata: e
									});
									else {
										M !== null && (n.enqueue({
											type: `reasoning-end`,
											id: M
										}), M = null);
										let r = String(N++), i = t.thought === !0 ? `reasoning` : `text`;
										n.enqueue({
											type: `${i}-start`,
											id: r,
											providerMetadata: e
										}), n.enqueue({
											type: `${i}-delta`,
											id: r,
											delta: ``,
											providerMetadata: e
										}), n.enqueue({
											type: `${i}-end`,
											id: r
										});
									}
								}
							} else t.thought === !0 ? (j !== null && (n.enqueue({
								type: `text-end`,
								id: j
							}), j = null), M === null && (M = String(N++), n.enqueue({
								type: `reasoning-start`,
								id: M,
								providerMetadata: e
							})), n.enqueue({
								type: `reasoning-delta`,
								id: M,
								delta: t.text,
								providerMetadata: e
							})) : (M !== null && (n.enqueue({
								type: `reasoning-end`,
								id: M
							}), M = null), j === null && (j = String(N++), n.enqueue({
								type: `text-start`,
								id: j,
								providerMetadata: e
							})), n.enqueue({
								type: `text-delta`,
								id: j,
								delta: t.text,
								providerMetadata: e
							}));
						} else if (`inlineData` in t) {
							j !== null && (n.enqueue({
								type: `text-end`,
								id: j
							}), j = null), M !== null && (n.enqueue({
								type: `reasoning-end`,
								id: M
							}), M = null);
							let e = t.thought === !0, r = t.thoughtSignature ? s({ thoughtSignature: t.thoughtSignature }) : void 0;
							n.enqueue({
								type: e ? `reasoning-file` : `file`,
								mediaType: t.inlineData.mimeType,
								data: {
									type: `data`,
									data: t.inlineData.data
								},
								providerMetadata: r
							});
						} else if (`toolCall` in t && t.toolCall) {
							let e = t.toolCall.id || E();
							I = e;
							let r = s({
								...t.thoughtSignature ? { thoughtSignature: t.thoughtSignature } : {},
								serverToolCallId: e,
								serverToolType: t.toolCall.toolType
							});
							n.enqueue({
								type: `tool-call`,
								toolCallId: e,
								toolName: `server:${t.toolCall.toolType}`,
								input: JSON.stringify(t.toolCall.args ?? {}),
								providerExecuted: !0,
								dynamic: !0,
								providerMetadata: r
							});
						} else if (`toolResponse` in t && t.toolResponse) {
							let e = I || t.toolResponse.id || E(), r = s({
								...t.thoughtSignature ? { thoughtSignature: t.thoughtSignature } : {},
								serverToolCallId: e,
								serverToolType: t.toolResponse.toolType
							});
							n.enqueue({
								type: `tool-result`,
								toolCallId: e,
								toolName: `server:${t.toolResponse.toolType}`,
								result: t.toolResponse.response ?? {},
								providerMetadata: r
							}), I = void 0;
						} else if (`functionCall` in t) {
							let e = t.thoughtSignature ? s({ thoughtSignature: t.thoughtSignature }) : void 0, r = t.functionCall.partialArgs != null || t.functionCall.name != null && t.functionCall.willContinue === !0, i = t.functionCall.name == null && t.functionCall.args == null && t.functionCall.partialArgs == null && t.functionCall.willContinue == null, a = t.functionCall.name != null && t.functionCall.args != null && t.functionCall.partialArgs == null, o = t.functionCall.name != null && t.functionCall.args == null && t.functionCall.partialArgs == null && t.functionCall.willContinue !== !0;
							if (!r && (a || o) && (j !== null && (n.enqueue({
								type: `text-end`,
								id: j
							}), j = null), M !== null && (n.enqueue({
								type: `reasoning-end`,
								id: M
							}), M = null)), r) {
								if (t.functionCall.name != null) {
									let r = t.functionCall.id || E(), i = new mt();
									if (L.push({
										toolCallId: r,
										toolName: t.functionCall.name,
										accumulator: i,
										providerMetadata: e
									}), n.enqueue({
										type: `tool-input-start`,
										id: r,
										toolName: t.functionCall.name,
										providerMetadata: e
									}), t.functionCall.partialArgs != null) {
										let a = t.functionCall.partialArgs, { textDelta: o } = i.processPartialArgs(a);
										o.length > 0 && n.enqueue({
											type: `tool-input-delta`,
											id: r,
											delta: o,
											providerMetadata: e
										}), t.functionCall.willContinue !== !0 && a.every((e) => e.willContinue !== !0) && R(n);
									}
								} else if (t.functionCall.partialArgs != null && L.length > 0) {
									let r = L[L.length - 1], i = t.functionCall.partialArgs, { textDelta: a } = r.accumulator.processPartialArgs(i);
									a.length > 0 && n.enqueue({
										type: `tool-input-delta`,
										id: r.toolCallId,
										delta: a,
										providerMetadata: e
									}), t.functionCall.willContinue !== !0 && i.every((e) => e.willContinue !== !0) && R(n);
								}
							} else if (i && L.length > 0) R(n);
							else if (a) {
								let r = t.functionCall.id || E(), i = t.functionCall.name, a = typeof t.functionCall.args == `string` ? t.functionCall.args : JSON.stringify(t.functionCall.args ?? {});
								n.enqueue({
									type: `tool-input-start`,
									id: r,
									toolName: i,
									providerMetadata: e
								}), n.enqueue({
									type: `tool-input-delta`,
									id: r,
									delta: a,
									providerMetadata: e
								}), n.enqueue({
									type: `tool-input-end`,
									id: r,
									providerMetadata: e
								}), n.enqueue({
									type: `tool-call`,
									toolCallId: r,
									toolName: i,
									input: a,
									providerMetadata: e
								}), D = !0;
							} else if (o) {
								let r = t.functionCall.id || E(), i = t.functionCall.name;
								n.enqueue({
									type: `tool-input-start`,
									id: r,
									toolName: i,
									providerMetadata: e
								}), n.enqueue({
									type: `tool-input-end`,
									id: r,
									providerMetadata: e
								}), n.enqueue({
									type: `tool-call`,
									toolCallId: r,
									toolName: i,
									input: `{}`,
									providerMetadata: e
								}), D = !0;
							}
						}
					}
					o.finishReason === `CONTINUATION` && (g ?? (_ = h?.promptTokenCount), g = je(g, h), h = void 0), o.finishReason != null && (m = {
						unified: Ct({
							finishReason: o.finishReason,
							hasToolCalls: D
						}),
						raw: o.finishReason
					});
				},
				flush(e) {
					h = je(g, h), j !== null && e.enqueue({
						type: `text-end`,
						id: j
					}), M !== null && e.enqueue({
						type: `reasoning-end`,
						id: M
					}), e.enqueue({
						type: `finish`,
						finishReason: m,
						usage: Ae(h),
						providerMetadata: s({
							promptFeedback: v,
							groundingMetadata: y,
							...d.length > 0 ? { groundingMetadataPerRequest: [...d, f] } : {},
							urlContextMetadata: x,
							safetyRatings: S,
							usageMetadata: h ?? null,
							finishMessage: C,
							serviceTier: h?.serviceTier ?? l?.[`x-gemini-service-tier`] ?? null,
							...w != null && (m.raw === `MAX_TOKENS` || m.raw === `CONTINUATION`) ? { continuationToken: w } : {},
							..._ == null ? {} : { initialPromptTokenCount: _ }
						})
					});
				}
			})),
			response: { headers: l },
			request: { body: t }
		};
		return {
			...te,
			stream: o == null ? te.stream : te.stream.pipeThrough(st$1(o))
		};
	}
};
function Dt({ reasoning: e, modelId: t, warnings: r }) {
	if (pn$1(e)) return at(t).requestConfig.language.thinkingFormat === `level` ? Ot({
		reasoning: e,
		modelId: t,
		warnings: r
	}) : kt({
		reasoning: e,
		modelId: t,
		warnings: r
	});
}
function Ot({ reasoning: e, modelId: t, warnings: n }) {
	let r = at(t).capabilities.language.reasoning.efforts, i = mn$1({
		reasoning: e,
		effortMap: Object.fromEntries((r ?? []).map((e) => [e, e])),
		warnings: n
	});
	if (i != null) return { thinkingLevel: i };
}
function kt({ reasoning: e, modelId: t, warnings: n }) {
	let r = at(t), i = r.capabilities.language.reasoning.minBudget;
	return e === `none` && i === 0 ? { thinkingBudget: 0 } : { thinkingBudget: gn$1({
		reasoning: e,
		maxOutputTokens: r.requestConfig.language.reasoningMaxOutputTokens,
		maxReasoningBudget: r.capabilities.language.reasoning.maxBudget,
		minReasoningBudget: i,
		warnings: n
	}) };
}
function At({ groundingMetadata: e, generateId: t, emittedSourceKeys: n }) {
	if (!e?.groundingChunks) return;
	let r = [], i = (e, t) => {
		n?.has(t) || (n?.add(t), r.push(e));
	};
	for (let n of e.groundingChunks) if (n.web != null) i({
		type: `source`,
		sourceType: `url`,
		id: t(),
		url: n.web.uri,
		title: n.web.title ?? void 0
	}, JSON.stringify([`url`, n.web.uri]));
	else if (n.image != null) i({
		type: `source`,
		sourceType: `url`,
		id: t(),
		url: n.image.sourceUri,
		title: n.image.title ?? void 0
	}, JSON.stringify([`url`, n.image.sourceUri]));
	else if (n.retrievedContext != null) {
		let e = n.retrievedContext.uri, r = n.retrievedContext.fileSearchStore;
		if (e && (e.startsWith(`http://`) || e.startsWith(`https://`))) i({
			type: `source`,
			sourceType: `url`,
			id: t(),
			url: e,
			title: n.retrievedContext.title ?? void 0
		}, JSON.stringify([`url`, e]));
		else if (e) {
			let r = n.retrievedContext.title ?? `Unknown Document`, a = `application/octet-stream`, o;
			e.endsWith(`.pdf`) ? (a = `application/pdf`, o = e.split(`/`).pop()) : e.endsWith(`.txt`) ? (a = `text/plain`, o = e.split(`/`).pop()) : e.endsWith(`.docx`) ? (a = `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, o = e.split(`/`).pop()) : e.endsWith(`.doc`) ? (a = `application/msword`, o = e.split(`/`).pop()) : (e.match(/\.(md|markdown)$/) && (a = `text/markdown`), o = e.split(`/`).pop()), i({
				type: `source`,
				sourceType: `document`,
				id: t(),
				mediaType: a,
				title: r,
				filename: o
			}, JSON.stringify([`document`, e]));
		} else if (r) {
			let e = n.retrievedContext.title ?? `Unknown Document`;
			i({
				type: `source`,
				sourceType: `document`,
				id: t(),
				mediaType: `application/octet-stream`,
				title: e,
				filename: r.split(`/`).pop()
			}, JSON.stringify([
				`file-search`,
				r,
				e
			]));
		}
	} else n.maps != null && n.maps.uri && i({
		type: `source`,
		sourceType: `url`,
		id: t(),
		url: n.maps.uri,
		title: n.maps.title ?? void 0
	}, JSON.stringify([`url`, n.maps.uri]));
	return r.length > 0 ? r : void 0;
}
const jt = () => Fc.object({
	webSearchQueries: Fc.array(Fc.string()).nullish(),
	imageSearchQueries: Fc.array(Fc.string()).nullish(),
	retrievalQueries: Fc.array(Fc.string()).nullish(),
	searchEntryPoint: Fc.object({ renderedContent: Fc.string() }).nullish(),
	groundingChunks: Fc.array(Fc.object({
		web: Fc.object({
			uri: Fc.string(),
			title: Fc.string().nullish()
		}).nullish(),
		image: Fc.object({
			sourceUri: Fc.string(),
			imageUri: Fc.string(),
			title: Fc.string().nullish(),
			domain: Fc.string().nullish()
		}).nullish(),
		retrievedContext: Fc.object({
			uri: Fc.string().nullish(),
			title: Fc.string().nullish(),
			text: Fc.string().nullish(),
			fileSearchStore: Fc.string().nullish(),
			customMetadata: Fc.array(Fc.object({
				key: Fc.string(),
				stringValue: Fc.string().nullish(),
				numericValue: Fc.number().nullish(),
				stringListValue: Fc.object({ values: Fc.array(Fc.string()).nullish() }).nullish()
			})).nullish()
		}).nullish(),
		maps: Fc.object({
			uri: Fc.string().nullish(),
			title: Fc.string().nullish(),
			text: Fc.string().nullish(),
			placeId: Fc.string().nullish()
		}).nullish()
	})).nullish(),
	groundingSupports: Fc.array(Fc.object({
		segment: Fc.object({
			startIndex: Fc.number().nullish(),
			endIndex: Fc.number().nullish(),
			text: Fc.string().nullish()
		}).nullish(),
		segment_text: Fc.string().nullish(),
		groundingChunkIndices: Fc.array(Fc.number()).nullish(),
		supportChunkIndices: Fc.array(Fc.number()).nullish(),
		confidenceScores: Fc.array(Fc.number()).nullish(),
		confidenceScore: Fc.array(Fc.number()).nullish()
	})).nullish(),
	retrievalMetadata: Fc.union([Fc.object({ webDynamicRetrievalScore: Fc.number() }), Fc.object({})]).nullish()
});
const Mt = () => Fc.object({
	jsonPath: Fc.string(),
	stringValue: Fc.string().nullish(),
	numberValue: Fc.number().nullish(),
	boolValue: Fc.boolean().nullish(),
	nullValue: Fc.unknown().nullish(),
	willContinue: Fc.boolean().nullish()
});
const Nt = () => Fc.object({ parts: Fc.array(Fc.union([
	Fc.object({
		functionCall: Fc.object({
			id: Fc.string().nullish(),
			name: Fc.string().nullish(),
			args: Fc.unknown().nullish(),
			partialArgs: Fc.array(Mt()).nullish(),
			willContinue: Fc.boolean().nullish()
		}),
		thoughtSignature: Fc.string().nullish()
	}),
	Fc.object({
		inlineData: Fc.object({
			mimeType: Fc.string(),
			data: Fc.string()
		}),
		thought: Fc.boolean().nullish(),
		thoughtSignature: Fc.string().nullish()
	}),
	Fc.object({
		toolCall: Fc.object({
			toolType: Fc.string(),
			args: Fc.unknown().nullish(),
			id: Fc.string()
		}),
		thoughtSignature: Fc.string().nullish()
	}),
	Fc.object({
		toolResponse: Fc.object({
			toolType: Fc.string(),
			response: Fc.unknown().nullish(),
			id: Fc.string()
		}),
		thoughtSignature: Fc.string().nullish()
	}),
	Fc.object({
		executableCode: Fc.object({
			language: Fc.string(),
			code: Fc.string()
		}).nullish(),
		codeExecutionResult: Fc.object({
			outcome: Fc.string(),
			output: Fc.string().nullish()
		}).nullish(),
		text: Fc.string().nullish(),
		thought: Fc.boolean().nullish(),
		thoughtSignature: Fc.string().nullish()
	})
])).nullish() });
const Pt = () => Fc.object({
	category: Fc.string().nullish(),
	probability: Fc.string().nullish(),
	probabilityScore: Fc.number().nullish(),
	severity: Fc.string().nullish(),
	severityScore: Fc.number().nullish(),
	blocked: Fc.boolean().nullish()
});
const Ft = () => Fc.array(Fc.object({
	modality: Fc.string(),
	tokenCount: Fc.number()
}).loose()).nullish();
const It = () => Fc.object({
	cachedContentTokenCount: Fc.number().nullish(),
	thoughtsTokenCount: Fc.number().nullish(),
	promptTokenCount: Fc.number().nullish(),
	candidatesTokenCount: Fc.number().nullish(),
	toolUsePromptTokenCount: Fc.number().nullish(),
	totalTokenCount: Fc.number().nullish(),
	trafficType: Fc.string().nullish(),
	serviceTier: Fc.string().nullish(),
	promptTokensDetails: Ft(),
	cacheTokensDetails: Ft(),
	candidatesTokensDetails: Ft(),
	toolUsePromptTokensDetails: Ft()
}).loose();
const Lt = () => Fc.object({ urlMetadata: Fc.array(Fc.object({
	retrievedUrl: Fc.string(),
	urlRetrievalStatus: Fc.string()
})).nullish() });
const Rt = br$1(() => Or$1(Fc.object({
	responseId: Fc.string().nullish(),
	candidates: Fc.array(Fc.object({
		content: Nt().nullish().or(Fc.object({}).strict()),
		finishReason: Fc.string().nullish(),
		finishMessage: Fc.string().nullish(),
		continuationToken: Fc.string().nullish(),
		safetyRatings: Fc.array(Pt()).nullish(),
		groundingMetadata: jt().nullish(),
		urlContextMetadata: Lt().nullish()
	})).nullish(),
	usageMetadata: It().nullish(),
	promptFeedback: Fc.object({
		blockReason: Fc.string().nullish(),
		safetyRatings: Fc.array(Pt()).nullish()
	}).nullish()
})));
const zt = br$1(() => Or$1(Fc.object({
	error: _e().nullish(),
	responseId: Fc.string().nullish(),
	candidates: Fc.array(Fc.object({
		content: Nt().nullish(),
		finishReason: Fc.string().nullish(),
		finishMessage: Fc.string().nullish(),
		continuationToken: Fc.string().nullish(),
		safetyRatings: Fc.array(Pt()).nullish(),
		groundingMetadata: jt().nullish(),
		urlContextMetadata: Lt().nullish()
	})).nullish(),
	usageMetadata: It().nullish(),
	promptFeedback: Fc.object({
		blockReason: Fc.string().nullish(),
		safetyRatings: Fc.array(Pt()).nullish()
	}).nullish()
})));
function Bt(e) {
	return e != null && e !== `` && e !== `BLOCK_REASON_UNSPECIFIED` && e !== `BLOCKED_REASON_UNSPECIFIED`;
}
const Vt = () => Fc.looseObject({
	searchTypes: Fc.object({
		webSearch: Fc.object({}).optional(),
		imageSearch: Fc.object({}).optional()
	}).optional(),
	timeRangeFilter: Fc.object({
		startTime: Fc.string(),
		endTime: Fc.string()
	}).optional()
});
const Ht = Kr$1({
	id: `google.google_search`,
	inputSchema: br$1(() => Or$1(Fc.object({}))),
	outputSchema: br$1(() => Or$1(Fc.object({})))
});
const Ut = br$1(() => Or$1(Fc.object({ googleSearch: Vt().optional() })));
const Wt = /* @__PURE__ */ new Set([
	`text`,
	`reasoning`,
	`source`,
	`tool-call`,
	`tool-result`
]);
function Gt(e) {
	for (let t of e) {
		let e = t.type;
		if (e !== `text` && e !== `image`) throw new A({
			functionality: `batch request type: ${e}`,
			message: `The Google Batch API does not support batch requests with type "${e}".`
		});
	}
}
const Kt = () => Fc.object({
	code: Fc.union([Fc.number(), Fc.string()]).nullish(),
	message: Fc.string().nullish(),
	status: Fc.string().nullish()
});
const qt = () => Fc.object({
	requestCount: Fc.union([Fc.string(), Fc.number()]).nullish(),
	successfulRequestCount: Fc.union([Fc.string(), Fc.number()]).nullish(),
	failedRequestCount: Fc.union([Fc.string(), Fc.number()]).nullish(),
	pendingRequestCount: Fc.union([Fc.string(), Fc.number()]).nullish()
});
const Jt = () => Fc.object({
	responsesFile: Fc.string().nullish(),
	inlinedResponses: Fc.object({ inlinedResponses: Fc.array(Fc.object({
		metadata: Fc.object({ key: Fc.string() }),
		response: Fc.unknown().nullish(),
		error: Kt().nullish()
	})) }).nullish()
});
const Yt = () => Fc.object({
	name: Fc.string(),
	metadata: Fc.object({
		state: Fc.string().nullish(),
		createTime: Fc.string().nullish(),
		batchStats: qt().nullish(),
		output: Jt().nullish()
	}).nullish(),
	done: Fc.boolean().nullish(),
	error: Kt().nullish(),
	response: Jt().nullish()
});
const Xt = br$1(() => Or$1(Yt()));
const Zt = br$1(() => Or$1(Fc.object({
	operations: Fc.array(Yt()).nullish(),
	nextPageToken: Fc.string().nullish()
})));
const Qt = br$1(() => Or$1(Fc.object({})));
const $t = br$1(() => Or$1(Fc.object({ file: Fc.object({
	name: Fc.string(),
	expirationTime: Fc.string().nullish()
}) })));
const en = br$1(() => Or$1(Fc.object({
	key: Fc.string(),
	response: Fc.unknown().nullish(),
	error: Kt().nullish()
})));
const tn = br$1(() => Or$1(Fc.object({
	candidates: Fc.array(Fc.unknown()).nullish(),
	promptFeedback: Fc.object({ blockReason: Fc.string().nullish() }).nullish()
})));
var nn = class {
	constructor(e) {
		this.specificationVersion = `v4`, this.provider = e.provider, this.batchConfig = e.config, this.supportedUrls = e.supportedUrls, this.batchGenerateId = e.config.generateId ?? nn$1, this.maxLineBytes = e.maxLineBytes;
	}
	async doStartBatch(e) {
		Gt(e.requests);
		let t = un(e.requests), n = [], r = `ai-sdk-batch-${this.batchGenerateId()}`, i = [], a = { batch: {
			displayName: r,
			...e.webhookUrl != null && { webhookConfig: { uris: [e.webhookUrl] } },
			inputConfig: { requests: { requests: i } }
		} }, o = new TextEncoder(), s = o.encode(JSON.stringify(a)).byteLength, c;
		for (let t of e.requests) {
			let e = t.type === `text` ? await Et.prepareRequest({
				modelId: t.modelId,
				config: this.batchConfig,
				options: t.options
			}) : await this.prepareImageRequest(t), r = {
				request: e.args,
				metadata: { key: t.id }
			};
			if (c == null) {
				let n = o.encode(JSON.stringify(r)).byteLength, a = s + n + +(i.length > 0);
				if (a < 2e7) i.push(r), s = a;
				else {
					c = [];
					for (let e of i) c.push(JSON.stringify({
						key: e.metadata.key,
						request: e.request
					}), `
`);
					i.length = 0, c.push(JSON.stringify({
						key: t.id,
						request: e.args
					}), `
`);
				}
			} else c.push(JSON.stringify({
				key: t.id,
				request: e.args
			}), `
`);
			for (let r of e.warnings) n.push({
				requestId: t.id,
				warning: r
			});
		}
		let u = `${this.batchConfig.baseURL}/${Y(t)}:batchGenerateContent`;
		if (c == null) {
			let { value: t } = await zr$1({
				url: u,
				headers: await this.getHeaders(e.headers),
				body: a,
				failedResponseHandler: J,
				successfulResponseHandler: ui$1(Xt),
				abortSignal: e.abortSignal,
				fetch: this.batchConfig.fetch
			});
			return {
				batchId: t.name,
				...rn(t),
				warnings: n
			};
		}
		let d = new Blob(c, { type: `application/jsonl` });
		if (c.length = 0, d.size > 2147483648) throw new T({
			argument: `requests`,
			message: `Google batch input files must not exceed 2 GB.`
		});
		let { value: f } = await zr$1({
			url: `${this.getBaseOrigin()}/upload/v1beta/files`,
			headers: Ve$1(await this.getHeaders(e.headers), {
				"X-Goog-Upload-Protocol": `resumable`,
				"X-Goog-Upload-Command": `start`,
				"X-Goog-Upload-Header-Content-Length": String(d.size),
				"X-Goog-Upload-Header-Content-Type": `application/jsonl`
			}),
			body: { file: { display_name: `${r}-input` } },
			failedResponseHandler: J,
			successfulResponseHandler: ln,
			abortSignal: e.abortSignal,
			fetch: this.batchConfig.fetch
		}), { value: p } = await Vr$1({
			url: f,
			headers: {
				"X-Goog-Upload-Offset": `0`,
				"X-Goog-Upload-Command": `upload, finalize`,
				"Content-Type": `application/jsonl`
			},
			body: {
				content: d,
				values: {
					byteLength: d.size,
					mediaType: `application/jsonl`
				}
			},
			failedResponseHandler: J,
			successfulResponseHandler: ui$1($t),
			abortSignal: e.abortSignal,
			fetch: this.batchConfig.fetch
		}), { value: m } = await zr$1({
			url: u,
			headers: await this.getHeaders(e.headers),
			body: { batch: {
				displayName: r,
				...e.webhookUrl != null && { webhookConfig: { uris: [e.webhookUrl] } },
				inputConfig: { fileName: p.file.name }
			} },
			failedResponseHandler: J,
			successfulResponseHandler: ui$1(Xt),
			abortSignal: e.abortSignal,
			fetch: this.batchConfig.fetch
		});
		return {
			batchId: m.name,
			...rn(m),
			providerMetadata: { google: {
				inputFileId: p.file.name,
				...p.file.expirationTime == null ? {} : { inputFileExpiresAt: p.file.expirationTime }
			} },
			warnings: n
		};
	}
	async doGetBatchStatus(e) {
		return rn(await this.retrieveBatch(e));
	}
	async doCancelBatch(e) {
		return await zr$1({
			url: `${this.batchConfig.baseURL}/${e.batchId}:cancel`,
			headers: await this.getHeaders(e.headers),
			body: {},
			failedResponseHandler: J,
			successfulResponseHandler: ui$1(Qt),
			abortSignal: e.abortSignal,
			fetch: this.batchConfig.fetch
		}), {};
	}
	async doListBatches(e) {
		let t = new URL(`${this.batchConfig.baseURL}/batches`);
		e.limit != null && t.searchParams.set(`pageSize`, String(e.limit)), e.cursor != null && t.searchParams.set(`pageToken`, e.cursor);
		let { value: n } = await an$1({
			url: t.toString(),
			headers: await this.getHeaders(e.headers),
			failedResponseHandler: J,
			successfulResponseHandler: ui$1(Zt),
			abortSignal: e.abortSignal,
			fetch: this.batchConfig.fetch,
			validateUrl: !1
		});
		return {
			batches: (n.operations ?? []).map((e) => ({
				batchId: e.name,
				...rn(e)
			})),
			...n.nextPageToken == null ? {} : { nextCursor: n.nextPageToken }
		};
	}
	async doGetBatchResults(e) {
		let t = await this.retrieveBatch(e), n = rn(t);
		if (n.status === `pending`) throw new T({
			argument: `batchId`,
			message: `Google batch "${e.batchId}" is not complete.`
		});
		let r = t.metadata?.output?.inlinedResponses?.inlinedResponses ?? t.response?.inlinedResponses?.inlinedResponses;
		if (r != null) return Ze$1(this.iterateBatchResults(r.map((e) => ({
			key: e.metadata.key,
			response: e.response,
			error: e.error
		}))));
		let i = t.metadata?.output?.responsesFile ?? t.response?.responsesFile;
		if (i == null) {
			if (n.status === `completed`) throw new E({
				data: t,
				message: `Google batch "${e.batchId}" completed without batch output.`
			});
			return new ReadableStream({ start(e) {
				e.close();
			} });
		}
		let a = i.split(`/`).map((e) => encodeURIComponent(e)).join(`/`), { value: o } = await an$1({
			url: `${this.getBaseOrigin()}/download/v1beta/${a}:download?alt=media`,
			headers: await this.getHeaders(e.headers),
			failedResponseHandler: J,
			successfulResponseHandler: di$1(en, { maxLineBytes: this.maxLineBytes }),
			abortSignal: e.abortSignal,
			fetch: this.batchConfig.fetch,
			validateUrl: !1
		});
		return Ze$1(this.iterateBatchResults(o));
	}
	async retrieveBatch(e) {
		let { value: t } = await an$1({
			url: `${this.batchConfig.baseURL}/${e.batchId}`,
			headers: await this.getHeaders(e.headers),
			failedResponseHandler: J,
			successfulResponseHandler: ui$1(Xt),
			abortSignal: e.abortSignal,
			fetch: this.batchConfig.fetch,
			validateUrl: !1
		});
		return t;
	}
	async *iterateBatchResults(e) {
		for await (let t of e) {
			if (t.error != null) {
				let e = cn(t.error, `Google batch request failed.`), n = t.error.status === `CANCELLED` || String(t.error.code) === `1` ? `cancelled` : `failed`;
				yield {
					type: `text`,
					id: t.key,
					status: n,
					error: e
				};
				continue;
			}
			if (t.response == null) {
				yield {
					type: `text`,
					id: t.key,
					status: `failed`,
					error: {
						message: `Google returned a batch result without a response or error.`,
						code: `invalid_batch_result`
					}
				};
				continue;
			}
			let e = await Y$1({
				value: t.response,
				schema: tn
			});
			if (e.success && (e.value.candidates == null || e.value.candidates.length === 0)) {
				let n = e.value.promptFeedback ?? void 0, r = n?.blockReason ?? void 0;
				yield {
					type: `text`,
					id: t.key,
					status: `failed`,
					error: {
						message: r == null ? `Google returned a batch response without any candidates.` : `Google blocked the batch request (${r}).`,
						code: r == null ? `invalid_response` : `prompt_blocked`,
						...r == null ? {} : { type: r }
					},
					...n == null ? {} : { providerMetadata: { google: { promptFeedback: { blockReason: n.blockReason ?? null } } } }
				};
				continue;
			}
			let n = await Y$1({
				value: t.response,
				schema: Rt
			});
			if (!n.success) {
				yield {
					type: `text`,
					id: t.key,
					status: `failed`,
					error: {
						message: `Google returned an invalid GenerateContent batch result.`,
						code: `invalid_response`
					}
				};
				continue;
			}
			let r = Et.convertGenerateContentResponse({
				config: this.batchConfig,
				response: n.value,
				warnings: [],
				providerOptionsNames: [`google`]
			}), i = dn(r);
			if (i != null) {
				yield {
					type: `image`,
					id: t.key,
					status: `succeeded`,
					result: i
				};
				continue;
			}
			let a = r.content.find((e) => !Wt.has(e.type));
			a == null ? yield {
				type: `text`,
				id: t.key,
				status: `succeeded`,
				result: r
			} : yield {
				type: `text`,
				id: t.key,
				status: `failed`,
				error: {
					message: `Google returned a "${a.type}" content block, but that content is not supported in AI SDK text batches.`,
					code: `unsupported_content`
				}
			};
		}
	}
	async prepareImageRequest(e) {
		let { prompt: t, n, size: r, aspectRatio: i, seed: a, files: o, mask: s, providerOptions: c } = e.options, l = [];
		if (s != null) throw new A({ functionality: `mask-based image editing in Google batches` });
		if (n > 1) throw new A({ functionality: `multiple images per Google batch request` });
		r != null && l.push({
			type: `unsupported`,
			feature: `size`,
			details: "This model does not support the `size` option. Use `aspectRatio` instead."
		});
		let u = [];
		t != null && u.push({
			type: `text`,
			text: t
		});
		for (let e of o ?? []) u.push(e.type === `url` ? {
			type: `file`,
			data: {
				type: `url`,
				url: new URL(e.url)
			},
			mediaType: `image/*`
		} : {
			type: `file`,
			data: {
				type: `data`,
				data: e.data
			},
			mediaType: e.mediaType
		});
		let d = await Mr$1({
			provider: `google`,
			providerOptions: c,
			schema: Ut
		}), { responseModalities: f, imageConfig: p, ...m } = await Mr$1({
			provider: `google`,
			providerOptions: c,
			schema: Qe
		}) ?? {}, h = await Mr$1({
			provider: `google`,
			providerOptions: { google: {
				...m,
				responseModalities: [`IMAGE`],
				imageConfig: i != null || p != null ? {
					...p,
					...i == null ? {} : { aspectRatio: i }
				} : void 0
			} },
			schema: Qe
		}), g = await Et.prepareRequest({
			modelId: e.modelId,
			config: this.batchConfig,
			options: {
				prompt: [{
					role: `user`,
					content: u
				}],
				seed: a,
				providerOptions: { google: h ?? { responseModalities: [`IMAGE`] } },
				tools: d?.googleSearch == null ? void 0 : [{
					type: `provider`,
					id: `google.google_search`,
					name: `google_search`,
					args: d.googleSearch
				}]
			}
		});
		return {
			...g,
			warnings: [...l, ...g.warnings]
		};
	}
	async getHeaders(e) {
		return Ve$1(this.batchConfig.headers ? await qr$1(this.batchConfig.headers) : void 0, e);
	}
	getBaseOrigin() {
		return this.batchConfig.baseURL.replace(/\/v1beta$/, ``);
	}
};
function rn(e) {
	let t = e.metadata?.state ?? void 0, n = on(e.metadata?.batchStats), r = e.metadata?.createTime ?? void 0, i = e.error == null ? void 0 : cn(e.error, `Google batch failed.`);
	return {
		status: an({
			rawStatus: t,
			done: e.done ?? void 0,
			hasError: i != null
		}),
		...t == null ? {} : { rawStatus: t },
		...n == null ? {} : { requestCounts: n },
		...i == null ? {} : { error: i },
		...r == null ? {} : { createdAt: r }
	};
}
function an({ rawStatus: e, done: t, hasError: n }) {
	if (n) return `failed`;
	if (e == null) return t ? `completed` : `pending`;
	switch (e.replace(/^(?:BATCH|JOB)_STATE_/, ``)) {
		case `SUCCEEDED`: return `completed`;
		case `FAILED`:
		case `CANCELLED`:
		case `EXPIRED`: return `failed`;
		default: return `pending`;
	}
}
function on(e) {
	let t = sn(e?.requestCount), n = sn(e?.successfulRequestCount ?? 0), r = sn(e?.failedRequestCount ?? 0), i = sn(e?.pendingRequestCount ?? 0);
	return vn$1({
		total: t,
		pending: i,
		completed: n,
		failed: r
	});
}
function sn(e) {
	let t = typeof e == `string` && /^\d+$/.test(e) ? Number(e) : e;
	return typeof t == `number` && Number.isSafeInteger(t) && t >= 0 ? t : void 0;
}
function cn(e, t) {
	return {
		message: e.message ?? t,
		...e.status == null ? {} : { type: e.status },
		...e.code == null ? {} : { code: String(e.code) }
	};
}
const ln = async ({ response: e }) => {
	let t = e.headers.get(`x-goog-upload-url`);
	if (t == null) throw new E({
		data: e.headers,
		message: `Google did not return a resumable upload URL.`
	});
	return { value: t };
};
function un(e) {
	let t = e[0]?.modelId;
	if (t == null) throw new T({
		argument: `requests`,
		message: `Google batches require at least one request.`
	});
	for (let n of e) if (n.modelId !== t) throw new T({
		argument: `requests`,
		message: `Google batches require every request to use the same model because the model is part of the batch endpoint.`
	});
	return t;
}
function dn(e) {
	let t = e.content.flatMap((e) => e.type === `file` && e.mediaType.startsWith(`image/`) && e.data.type === `data` ? [at$1(e.data.data)] : []);
	if (t.length === 0) return;
	let n = e.providerMetadata?.google ?? {};
	return {
		images: t,
		warnings: e.warnings,
		providerMetadata: { google: {
			...n,
			images: t.map(() => ({}))
		} },
		response: {
			timestamp: /* @__PURE__ */ new Date(),
			modelId: e.response?.modelId ?? ``,
			headers: e.response?.headers
		},
		usage: {
			inputTokens: e.usage.inputTokens.total,
			outputTokens: e.usage.outputTokens.total,
			totalTokens: (e.usage.inputTokens.total ?? 0) + (e.usage.outputTokens.total ?? 0)
		}
	};
}
const fn = Kr$1({
	id: `google.enterprise_web_search`,
	inputSchema: br$1(() => Or$1(Fc.object({}))),
	outputSchema: br$1(() => Or$1(Fc.object({})))
});
br$1(() => Or$1(Fc.looseObject({
	fileSearchStoreNames: Fc.array(Fc.string()).describe("The names of the file_search_stores to retrieve from. Example: `fileSearchStores/my-file-search-store-123`"),
	topK: Fc.number().int().positive().describe(`The number of file search retrieval chunks to retrieve.`).optional(),
	metadataFilter: Fc.string().describe(`Metadata filter to apply to the file search retrieval documents. See https://google.aip.dev/160 for the syntax of the filter expression.`).optional()
})));
const pn = Kr$1({
	id: `google.file_search`,
	inputSchema: br$1(() => Or$1(Fc.object({}))),
	outputSchema: br$1(() => Or$1(Fc.object({})))
});
const mn = {
	googleSearch: Ht,
	enterpriseWebSearch: fn,
	googleMaps: Kr$1({
		id: `google.google_maps`,
		inputSchema: br$1(() => Or$1(Fc.object({}))),
		outputSchema: br$1(() => Or$1(Fc.object({})))
	}),
	urlContext: Kr$1({
		id: `google.url_context`,
		inputSchema: br$1(() => Or$1(Fc.object({}))),
		outputSchema: br$1(() => Or$1(Fc.object({})))
	}),
	fileSearch: pn,
	codeExecution: Ie,
	vertexRagStore: Kr$1({
		id: `google.vertex_rag_store`,
		inputSchema: br$1(() => Or$1(Fc.object({}))),
		outputSchema: br$1(() => Or$1(Fc.object({})))
	})
};
const hn = /* @__PURE__ */ new Set([
	`gemini-2.5-flash-image`,
	`gemini-3-pro-image-preview`,
	`gemini-3.1-flash-image-preview`,
	`gemini-nano-banana-2.1`
]);
var gn = class e {
	static [u$1](e) {
		return yi$1({
			modelId: e.modelId,
			config: e.config
		});
	}
	static [d](t) {
		return new e(t.modelId, {}, t.config);
	}
	get maxImagesPerCall() {
		return this.settings.maxImagesPerCall == null ? 1 : this.settings.maxImagesPerCall;
	}
	get supportsFileInputs() {
		return hn.has(this.modelId) ? !0 : void 0;
	}
	get supportsMaskInputs() {
		return this.supportsFileInputs !== !0 && void 0;
	}
	get provider() {
		return this.config.provider;
	}
	constructor(e, t, n) {
		this.modelId = e, this.settings = t, this.config = n, this.specificationVersion = `v4`;
	}
	async doGenerate(e) {
		if (!this.modelId.startsWith(`gemini-`)) throw Error("Google image models other than Gemini are no longer supported. Use a model ID that starts with `gemini-`.");
		let { prompt: t, size: n, aspectRatio: r, seed: i, providerOptions: a, headers: s, abortSignal: c, files: l, mask: u } = e, d = [];
		if (u != null) throw Error(`Gemini image models do not support mask-based image editing.`);
		n != null && d.push({
			type: `unsupported`,
			feature: `size`,
			details: "This model does not support the `size` option. Use `aspectRatio` instead."
		});
		let f = [];
		if (t != null && f.push({
			type: `text`,
			text: t
		}), l != null && l.length > 0) for (let e of l) e.type === `url` ? f.push({
			type: `file`,
			data: {
				type: `url`,
				url: new URL(e.url)
			},
			mediaType: `image/*`
		}) : f.push({
			type: `file`,
			data: {
				type: `data`,
				data: typeof e.data == `string` ? e.data : new Uint8Array(e.data)
			},
			mediaType: e.mediaType
		});
		let p = [{
			role: `user`,
			content: f
		}], m = await Mr$1({
			provider: `google`,
			providerOptions: a,
			schema: Ut
		}), { googleSearch: h, responseModalities: g, imageConfig: _, ...v } = a?.google ?? {}, y = await new Et(this.modelId, {
			provider: this.config.provider,
			baseURL: this.config.baseURL,
			headers: this.config.headers ?? {},
			fetch: this.config.fetch,
			generateId: this.config.generateId ?? nn$1
		}).doGenerate({
			prompt: p,
			seed: i,
			providerOptions: { google: {
				...v,
				responseModalities: [`IMAGE`],
				imageConfig: r != null || _ != null ? {
					..._,
					...r == null ? {} : { aspectRatio: r }
				} : void 0
			} },
			tools: m?.googleSearch == null ? void 0 : [{
				type: `provider`,
				id: `google.google_search`,
				name: `google_search`,
				args: m.googleSearch
			}],
			headers: s,
			abortSignal: c
		}), b = this.config._internal?.currentDate?.() ?? /* @__PURE__ */ new Date(), x = [];
		for (let e of y.content) e.type === `file` && e.mediaType.startsWith(`image/`) && e.data.type === `data` && x.push(at$1(e.data.data));
		let S = y.providerMetadata?.google ?? {};
		return {
			images: x,
			...y.finishReason.unified === `content-filter` ? { isRetryable: !1 } : {},
			warnings: d,
			providerMetadata: { google: {
				...S,
				finishReason: y.finishReason.raw ?? null,
				images: x.map(() => ({}))
			} },
			response: {
				timestamp: b,
				modelId: this.modelId,
				headers: y.response?.headers
			},
			usage: y.usage ? {
				inputTokens: y.usage.inputTokens.total,
				outputTokens: y.usage.outputTokens.total,
				totalTokens: (y.usage.inputTokens.total ?? 0) + (y.usage.outputTokens.total ?? 0)
			} : void 0
		};
	}
};
var _n = class {
	get provider() {
		return this.config.provider;
	}
	constructor(e) {
		this.config = e, this.specificationVersion = `v4`;
	}
	async uploadFile(e) {
		let t = await Mr$1({
			provider: `google`,
			providerOptions: e.providerOptions,
			schema: bn
		}), n = async () => Ve$1(await qr$1(this.config.headers), e.headers), i = this.config.fetch ?? globalThis.fetch, a = [];
		e.filename != null && a.push({
			type: `unsupported`,
			feature: `filename`
		});
		let o$1 = ot$1(e.data), s = e.mediaType, l = t?.displayName, u = await i(`${this.config.baseURL.replace(/\/v1beta$/, ``)}/upload/v1beta/files`, {
			method: `POST`,
			headers: {
				...await n(),
				"X-Goog-Upload-Protocol": `resumable`,
				"X-Goog-Upload-Command": `start`,
				"X-Goog-Upload-Header-Content-Length": String(o$1.length),
				"X-Goog-Upload-Header-Content-Type": s,
				"Content-Type": `application/json`
			},
			body: JSON.stringify({ file: { ...l == null ? {} : { display_name: l } } }),
			signal: e.abortSignal
		});
		if (!u.ok) {
			let e = await u.text();
			throw new o({
				name: `GOOGLE_FILES_UPLOAD_ERROR`,
				message: `Failed to initiate resumable upload: ${u.status} ${e}`
			});
		}
		let d = u.headers.get(`x-goog-upload-url`);
		if (!d) throw new o({
			name: `GOOGLE_FILES_UPLOAD_ERROR`,
			message: `No upload URL returned from initiation request`
		});
		let f = await i(d, {
			method: `POST`,
			headers: {
				"X-Goog-Upload-Offset": `0`,
				"X-Goog-Upload-Command": `upload, finalize`
			},
			body: vn(o$1),
			signal: e.abortSignal
		});
		if (!f.ok) {
			let e = await f.text();
			throw new o({
				name: `GOOGLE_FILES_UPLOAD_ERROR`,
				message: `Failed to upload file data: ${f.status} ${e}`
			});
		}
		let h = (await f.json()).file, g = t?.pollIntervalMs ?? 2e3, _ = t?.pollTimeoutMs ?? 3e5, v = Date.now();
		for (; h.state === `PROCESSING`;) {
			if (Date.now() - v > _) throw new o({
				name: `GOOGLE_FILES_UPLOAD_TIMEOUT`,
				message: `File processing timed out after ${_}ms`
			});
			await Ue$1(g, { abortSignal: e.abortSignal });
			let t = /^files\/([^/]+)$/.exec(h.name), i = t == null ? tn$1(h.name) : `files/${tn$1(t[1])}`, { value: a } = await an$1({
				url: `${this.config.baseURL}/${i}`,
				validateUrl: !1,
				headers: await n(),
				successfulResponseHandler: ui$1(yn),
				failedResponseHandler: J,
				abortSignal: e.abortSignal,
				fetch: this.config.fetch
			});
			h = a;
		}
		if (h.state === `FAILED`) throw new o({
			name: `GOOGLE_FILES_UPLOAD_FAILED`,
			message: `File processing failed for ${h.name}`
		});
		return {
			warnings: a,
			providerReference: { google: h.uri },
			mediaType: h.mimeType ?? e.mediaType,
			providerMetadata: { google: {
				name: h.name,
				displayName: h.displayName,
				mimeType: h.mimeType,
				sizeBytes: h.sizeBytes,
				state: h.state,
				uri: h.uri,
				...h.createTime == null ? {} : { createTime: h.createTime },
				...h.updateTime == null ? {} : { updateTime: h.updateTime },
				...h.expirationTime == null ? {} : { expirationTime: h.expirationTime },
				...h.sha256Hash == null ? {} : { sha256Hash: h.sha256Hash }
			} }
		};
	}
};
function vn(e) {
	return e.buffer instanceof ArrayBuffer ? e : new Uint8Array(e);
}
const yn = br$1(() => Or$1(Fc.object({
	name: Fc.string(),
	displayName: Fc.string().nullish(),
	mimeType: Fc.string(),
	sizeBytes: Fc.string().nullish(),
	createTime: Fc.string().nullish(),
	updateTime: Fc.string().nullish(),
	expirationTime: Fc.string().nullish(),
	sha256Hash: Fc.string().nullish(),
	uri: Fc.string(),
	state: Fc.string()
})));
const bn = br$1(() => Or$1(Fc.looseObject({
	displayName: Fc.string().nullish(),
	pollIntervalMs: Fc.number().positive().nullish(),
	pollTimeoutMs: Fc.number().positive().nullish()
})));
const xn = br$1(() => Or$1(Fc.looseObject({
	pollIntervalMs: Fc.number().positive().nullish(),
	pollTimeoutMs: Fc.number().positive().nullish(),
	personGeneration: Fc.enum([
		`dont_allow`,
		`allow_adult`,
		`allow_all`
	]).nullish(),
	negativePrompt: Fc.string().nullish(),
	referenceImages: Fc.array(Fc.object({
		bytesBase64Encoded: Fc.string().nullish(),
		gcsUri: Fc.string().nullish()
	})).nullish()
})));
function Sn(e) {
	return e.frameImages?.find((e) => e.frameType === `first_frame`)?.image;
}
function Cn(e) {
	return Sn(e) ?? e.image;
}
function wn(e) {
	return e.frameImages?.find((e) => e.frameType === `last_frame`)?.image;
}
function Tn(e) {
	if (!(e.frameImages != null && e.frameImages.length > 0)) return e.inputReferences != null && e.inputReferences.length > 0 ? e.inputReferences : void 0;
}
function En(e, t) {
	if (e.type === `url`) {
		if (e.url.startsWith(`gs://`)) return {
			gcsUri: e.url,
			mimeType: `image/png`
		};
		t.push({
			type: `unsupported`,
			feature: `URL-based image input`,
			details: `Google Generative AI video models require base64-encoded images or GCS URIs. URL will be ignored.`
		});
	} else return {
		bytesBase64Encoded: typeof e.data == `string` ? e.data : j(e.data),
		mimeType: e.mediaType || `image/png`
	};
}
function Dn(e) {
	return e.bytesBase64Encoded ? {
		image: {
			bytesBase64Encoded: e.bytesBase64Encoded,
			mimeType: `image/png`
		},
		referenceType: `asset`
	} : e.gcsUri ? {
		image: {
			gcsUri: e.gcsUri,
			mimeType: `image/png`
		},
		referenceType: `asset`
	} : e;
}
function On(e, t) {
	let n = En(e, t);
	return n == null ? void 0 : {
		image: n,
		referenceType: `asset`
	};
}
var kn = class {
	get provider() {
		return this.config.provider;
	}
	get maxVideosPerCall() {
		return 4;
	}
	constructor(e, t) {
		this.modelId = e, this.config = t, this.specificationVersion = `v4`;
	}
	async buildRequest(e) {
		let t = [], n = await Mr$1({
			provider: `google`,
			providerOptions: e.providerOptions,
			schema: xn
		}), r = [{}], i = r[0];
		e.prompt != null && (i.prompt = e.prompt);
		let a = Cn(e);
		if (a != null) {
			let e = En(a, t);
			e != null && (i.image = e);
		}
		let o = wn(e);
		if (o != null) {
			let e = En(o, t);
			e != null && (i.lastFrame = e);
		}
		let s = Tn(e);
		s == null ? n?.referenceImages != null && (i.referenceImages = n.referenceImages.map((e) => Dn(e))) : i.referenceImages = s.flatMap((e) => {
			let n = On(e, t);
			return n == null ? [] : [n];
		});
		let c = { sampleCount: e.n };
		if (e.aspectRatio && (c.aspectRatio = e.aspectRatio), e.resolution && (c.resolution = {
			"1280x720": `720p`,
			"1920x1080": `1080p`,
			"3840x2160": `4k`
		}[e.resolution] || e.resolution), e.duration && (c.durationSeconds = e.duration), e.seed != null && (c.seed = e.seed), n != null) {
			let e = n;
			e.personGeneration !== void 0 && e.personGeneration !== null && (c.personGeneration = e.personGeneration), e.negativePrompt !== void 0 && e.negativePrompt !== null && (c.negativePrompt = e.negativePrompt);
			for (let [t, n] of Object.entries(e)) [
				`pollIntervalMs`,
				`pollTimeoutMs`,
				`personGeneration`,
				`negativePrompt`,
				`referenceImages`
			].includes(t) || (c[t] = n);
		}
		return {
			instances: r,
			parameters: c,
			warnings: t,
			googleOptions: n
		};
	}
	async buildCompletedResult(e, t, n, r) {
		let i = e.response;
		if (!i?.generateVideoResponse?.generatedSamples || i.generateVideoResponse.generatedSamples.length === 0) throw new o({
			name: `GOOGLE_VIDEO_GENERATION_ERROR`,
			message: `No videos in response. Response: ${JSON.stringify(e)}`
		});
		let a = [], o$2 = [], c = (await qr$1(this.config.headers))?.[`x-goog-api-key`];
		for (let e of i.generateVideoResponse.generatedSamples) if (e.video?.uri) {
			let t = c && z(e.video.uri, this.config.baseURL) ? `${e.video.uri}${e.video.uri.includes(`?`) ? `&` : `?`}key=${c}` : e.video.uri;
			a.push({
				type: `url`,
				url: t,
				mediaType: `video/mp4`
			}), o$2.push({ uri: e.video.uri });
		}
		if (a.length === 0) throw new o({
			name: `GOOGLE_VIDEO_GENERATION_ERROR`,
			message: `No valid videos in response`
		});
		return {
			status: `completed`,
			videos: a,
			warnings: n,
			response: {
				timestamp: r,
				modelId: this.modelId,
				headers: t
			},
			providerMetadata: { google: { videos: o$2 } }
		};
	}
	async doStart(e) {
		let t = this.config._internal?.currentDate?.() ?? /* @__PURE__ */ new Date(), { instances: n, parameters: r, warnings: i } = await this.buildRequest(e), { value: a, responseHeaders: o$3 } = await zr$1({
			url: `${this.config.baseURL}/models/${this.modelId}:predictLongRunning`,
			headers: Ve$1(await qr$1(this.config.headers), e.headers),
			body: {
				instances: n,
				parameters: r
			},
			successfulResponseHandler: ui$1(An),
			failedResponseHandler: J,
			abortSignal: e.abortSignal,
			fetch: this.config.fetch
		}), s = a.name;
		if (!s) throw new o({
			name: `GOOGLE_VIDEO_GENERATION_ERROR`,
			message: `No operation name returned from API`
		});
		return {
			operation: { operationName: s },
			warnings: i,
			response: {
				timestamp: t,
				modelId: this.modelId,
				headers: o$3
			}
		};
	}
	async doStatus(e) {
		let t = this.config._internal?.currentDate?.() ?? /* @__PURE__ */ new Date(), { operationName: n } = e.operation, { value: r, responseHeaders: i } = await an$1({
			url: `${this.config.baseURL}/${n}`,
			validateUrl: !1,
			headers: Ve$1(await qr$1(this.config.headers), e.headers),
			successfulResponseHandler: ui$1(An),
			failedResponseHandler: J,
			abortSignal: e.abortSignal,
			fetch: this.config.fetch
		});
		return r.done ? r.error ? {
			status: `error`,
			error: `Video generation failed: ${r.error.message}`,
			response: {
				timestamp: t,
				modelId: this.modelId,
				headers: i
			}
		} : this.buildCompletedResult(r, i, [], t) : {
			status: `pending`,
			response: {
				timestamp: t,
				modelId: this.modelId,
				headers: i
			}
		};
	}
};
const An = br$1(() => Or$1(Fc.object({
	name: Fc.string().nullish(),
	done: Fc.boolean().nullish(),
	error: Fc.object({
		code: Fc.number().nullish(),
		message: Fc.string(),
		status: Fc.string().nullish()
	}).nullish(),
	response: Fc.object({ generateVideoResponse: Fc.object({ generatedSamples: Fc.array(Fc.object({ video: Fc.object({ uri: Fc.string().nullish() }).nullish() })).nullish() }).nullish() }).nullish()
})));
const jn = br$1(() => Or$1(Fc.object({
	candidates: Fc.array(Fc.object({ content: Fc.object({ parts: Fc.array(Fc.object({ inlineData: Fc.object({
		mimeType: Fc.string().nullish(),
		data: Fc.string().nullish()
	}).nullish() })).nullish() }).nullish() })).nullish(),
	usageMetadata: Fc.record(Fc.string(), Fc.json()).nullish()
})));
function Mn({ text: e, voice: t, providerOptions: n }) {
	let r = n?.google, i = typeof r == `object` && r ? r : void 0, a = i && `turns` in i ? i.turns : void 0, o = [];
	if (Array.isArray(a) && a.length > 0) {
		for (let e of a) {
			if (typeof e != `object` || !e || !(`text` in e) || typeof e.text != `string`) break;
			o.push(e.text);
		}
		o.length === a.length && (e = o.join(``));
	}
	let s = i && `multiSpeakerVoiceConfig` in i ? i.multiSpeakerVoiceConfig : void 0, c = typeof s == `object` && s && `speakerVoiceConfigs` in s && Array.isArray(s.speakerVoiceConfigs) ? s.speakerVoiceConfigs : [];
	return {
		text: e,
		usesCustomVoice: t?.startsWith(`voice_`) === !0 || t?.startsWith(`voicekey_`) === !0 || c.some((e) => typeof e == `object` && !!e && `voiceConfig` in e && e.voiceConfig != null && typeof e.voiceConfig == `object` && `voice` in e.voiceConfig)
	};
}
const Nn = () => Fc.object({ voiceName: Fc.string() });
const Pn = () => Fc.object({
	prebuiltVoiceConfig: Nn(),
	voice: Fc.never().optional()
});
const Fn = () => Fc.object({
	speaker: Fc.string().min(1).optional(),
	style: Fc.string().optional()
});
const In = br$1(() => Or$1(Fc.object({
	speechMetadata: Fn().optional(),
	turns: Fc.array(Fc.object({
		text: Fc.string(),
		speechMetadata: Fn().optional()
	})).min(1).optional(),
	multiSpeakerVoiceConfig: Fc.object({ speakerVoiceConfigs: Fc.array(Fc.object({
		speaker: Fc.string(),
		voiceConfig: Pn()
	})) }).optional()
})));
var Ln = class e {
	static [u$1](e) {
		return yi$1({
			modelId: e.modelId,
			config: e.config
		});
	}
	static [d](t) {
		return new e(t.modelId, t.config);
	}
	get provider() {
		return this.config.provider;
	}
	constructor(e, t) {
		this.modelId = e, this.config = t, this.specificationVersion = `v4`;
	}
	async getArgs({ text: e, voice: t = `Kore`, outputFormat: n, instructions: r, speed: i, language: a, providerOptions: o }) {
		let s = [], c = this.config.provider.includes(`vertex`) ? [`googleVertex`, `vertex`] : [`google`], u;
		for (let e of c) if (u = await Mr$1({
			provider: e,
			providerOptions: o,
			schema: In
		}), u != null) break;
		u == null && !c.includes(`google`) && (u = await Mr$1({
			provider: `google`,
			providerOptions: o,
			schema: In
		}));
		let d = !this.modelId.startsWith(`gemini-2.5-`) && !this.modelId.startsWith(`gemini-3.1-`), f = Mn({
			text: e,
			voice: t,
			providerOptions: { google: u }
		});
		if (f.usesCustomVoice) throw new T({
			argument: `voice`,
			message: `Custom voices are not supported. Use a prebuilt voice instead.`
		});
		let p = u?.multiSpeakerVoiceConfig, m = a === `auto` ? void 0 : a, h = p ? {
			multiSpeakerVoiceConfig: p,
			...m != null && { languageCode: m }
		} : {
			voiceConfig: { prebuiltVoiceConfig: { voiceName: t } },
			...m != null && { languageCode: m }
		}, g = e;
		r != null && !d && (p ? s.push({
			type: `unsupported`,
			feature: `instructions`,
			details: "Google Gemini TTS ignores `instructions` when `multiSpeakerVoiceConfig` is set, because prepending them would break multi-speaker transcript parsing."
		}) : g = `${r}: ${e}`);
		let _ = [{ text: g }];
		if (d) {
			if (u?.turns && u.speechMetadata) throw new T({
				argument: `providerOptions`,
				message: `Set speechMetadata on each turn when using turns.`
			});
			u?.turns && e !== `` && s.push({
				type: `unsupported`,
				feature: `text`,
				details: `Google TTS turns replace the top-level text.`
			}), _ = (u?.turns ?? [{
				text: e,
				speechMetadata: u?.speechMetadata
			}]).map((e) => {
				let t = e.speechMetadata?.style ?? r, n = e.speechMetadata?.speaker;
				if (p && !p.speakerVoiceConfigs.some((e) => e.speaker === n)) throw new T({
					argument: `speechMetadata.speaker`,
					message: `Every multi-speaker turn must specify a speechMetadata.speaker matching a configured speaker.`
				});
				return {
					text: e.text,
					...t != null || n != null ? { speechMetadata: {
						style: t,
						speaker: n
					} } : {}
				};
			});
		} else if (u?.turns || u?.speechMetadata) throw new T({
			argument: `providerOptions`,
			message: `Structured speech metadata and turns require Gemini 3.8 TTS.`
		});
		if (f.text.length === 0) throw new T({
			argument: `text`,
			message: `Speech input must contain a non-empty transcript.`
		});
		i != null && s.push({
			type: `unsupported`,
			feature: `speed`,
			details: "Google Gemini TTS models do not support the `speed` option. It was ignored."
		});
		let v = d ? {
			wav: `AUDIO_WAV`,
			"audio/wav": `AUDIO_WAV`,
			pcm: `AUDIO_L16`,
			"audio/l16": `AUDIO_L16`,
			mulaw: `AUDIO_MULAW`,
			"audio/mulaw": `AUDIO_MULAW`,
			alaw: `AUDIO_ALAW`,
			"audio/alaw": `AUDIO_ALAW`
		} : {
			wav: `AUDIO_WAV`,
			pcm: `AUDIO_L16`
		}, y = `wav`;
		return n != null && Object.prototype.hasOwnProperty.call(v, n) ? y = n : n != null && s.push({
			type: `unsupported`,
			feature: `outputFormat`,
			details: `Unsupported output format: ${n}. Using wav instead.`
		}), {
			requestBody: {
				contents: [{
					role: `user`,
					parts: _
				}],
				generationConfig: {
					responseModalities: [`AUDIO`],
					speechConfig: h,
					...d && n != null ? { responseFormat: { audio: { mimeType: v[y] } } } : {}
				}
			},
			warnings: s,
			outputFormat: v[y],
			usesStructuredSpeech: d
		};
	}
	async doGenerate(e) {
		let t = this.config._internal?.currentDate?.() ?? /* @__PURE__ */ new Date(), { requestBody: n, warnings: r, outputFormat: i, usesStructuredSpeech: a } = await this.getArgs(e), { value: o, responseHeaders: s, rawValue: c } = await zr$1({
			url: `${this.config.baseURL}/models/${this.modelId}:generateContent`,
			headers: Ve$1(this.config.headers ? await qr$1(this.config.headers) : void 0, e.headers),
			body: n,
			failedResponseHandler: J,
			successfulResponseHandler: ui$1(jn),
			abortSignal: e.abortSignal,
			fetch: this.config.fetch
		}), l, u;
		for (let e of o.candidates ?? []) {
			for (let t of e.content?.parts ?? []) if (t.inlineData?.data) {
				l = t.inlineData.data, u = t.inlineData.mimeType ?? void 0;
				break;
			}
			if (l != null) break;
		}
		let d = Rn(u) ?? 24e3, f = l == null ? /* @__PURE__ */ new Uint8Array() : et$1(l), p = /^audio\/(?:l16|pcm)(?:;|$)/i.test(u ?? ``) || u == null && !a, m = i === `AUDIO_WAV` && p && f.length > 0 ? zn(f, d) : f;
		return i === `AUDIO_L16` && f.length > 0 && !a && r.push({
			type: `unsupported`,
			feature: `outputFormat`,
			details: `Returning raw PCM audio (signed 16-bit little-endian, mono, ${d} Hz). These bytes have no container header and are not directly playable; see providerMetadata.google for the sample rate and mime type.`
		}), {
			audio: m,
			warnings: r,
			...o.usageMetadata != null && { usage: o.usageMetadata },
			request: { body: JSON.stringify(n) },
			response: {
				timestamp: t,
				modelId: this.modelId,
				headers: s,
				body: c
			},
			providerMetadata: { google: {
				sampleRate: d,
				mimeType: u ?? null
			} }
		};
	}
};
function Rn(e) {
	if (e == null) return;
	let t = /rate=(\d+)/.exec(e);
	return t ? Number.parseInt(t[1], 10) : void 0;
}
function zn(e, t) {
	let n = t * 2, r = e.length, i = new ArrayBuffer(44 + r), a = new DataView(i);
	Bn(a, 0, `RIFF`), a.setUint32(4, 36 + r, !0), Bn(a, 8, `WAVE`), Bn(a, 12, `fmt `), a.setUint32(16, 16, !0), a.setUint16(20, 1, !0), a.setUint16(22, 1, !0), a.setUint32(24, t, !0), a.setUint32(28, n, !0), a.setUint16(32, 2, !0), a.setUint16(34, 16, !0), Bn(a, 36, `data`), a.setUint32(40, r, !0);
	let o = new Uint8Array(i);
	return o.set(e, 44), o;
}
function Bn(e, t, n) {
	for (let r = 0; r < n.length; r++) e.setUint8(t + r, n.charCodeAt(r));
}
function Vn(e) {
	if (e == null) return ut$1();
	let t = e.total_input_tokens ?? 0, n = e.total_output_tokens ?? 0, r = e.total_thought_tokens ?? 0, i = e.total_cached_tokens ?? 0;
	return {
		inputTokens: {
			total: e.total_input_tokens ?? void 0,
			noCache: e.total_input_tokens == null ? void 0 : t - i,
			cacheRead: e.total_cached_tokens ?? void 0,
			cacheWrite: void 0
		},
		outputTokens: {
			total: e.total_output_tokens == null && e.total_thought_tokens == null ? void 0 : n + r,
			text: e.total_output_tokens ?? void 0,
			reasoning: e.total_thought_tokens ?? void 0
		},
		raw: e
	};
}
function Hn(e) {
	let t = e?.output_tokens_by_modality;
	if (t == null) return;
	let n = {};
	for (let e of t) e?.modality != null && e.tokens != null && (n[e.modality] = e.tokens);
	return Object.keys(n).length > 0 ? n : void 0;
}
const Un = {
	pdf: `application/pdf`,
	txt: `text/plain`,
	md: `text/markdown`,
	markdown: `text/markdown`,
	doc: `application/msword`,
	docx: `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
};
function Wn(e) {
	let t = e.toLowerCase();
	for (let [e, n] of Object.entries(Un)) if (t.endsWith(`.${e}`)) return n;
	return `application/octet-stream`;
}
function Gn(e) {
	let t = e.split(`/`), n = t[t.length - 1];
	return n && n.length > 0 ? n : void 0;
}
function Kn({ annotation: e, generateId: t }) {
	switch (e.type) {
		case `url_citation`: {
			let n = e;
			return n.url == null || n.url.length === 0 ? void 0 : {
				type: `source`,
				sourceType: `url`,
				id: t(),
				url: n.url,
				...n.title == null ? {} : { title: n.title }
			};
		}
		case `file_citation`: {
			let n = e, r = n.url ?? n.document_uri ?? n.file_name;
			if (r == null || r.length === 0) return;
			if (r.startsWith(`http://`) || r.startsWith(`https://`)) return {
				type: `source`,
				sourceType: `url`,
				id: t(),
				url: r,
				...n.file_name == null ? {} : { title: n.file_name }
			};
			let i = n.file_name ?? Gn(r), a = Wn(r);
			return {
				type: `source`,
				sourceType: `document`,
				id: t(),
				mediaType: a,
				title: n.file_name ?? i ?? r,
				...i == null ? {} : { filename: i }
			};
		}
		case `place_citation`: {
			let n = e;
			return n.url == null || n.url.length === 0 ? void 0 : {
				type: `source`,
				sourceType: `url`,
				id: t(),
				url: n.url,
				...n.name == null ? {} : { title: n.name }
			};
		}
		default: return;
	}
}
function qn({ block: e, generateId: t }) {
	let n = [];
	switch (e.type) {
		case `url_context_result`: {
			let r = e.result ?? [];
			for (let e of r) e?.url != null && e.url.length !== 0 && (e.status == null || e.status === `success`) && n.push({
				type: `source`,
				sourceType: `url`,
				id: t(),
				url: e.url
			});
			break;
		}
		case `google_search_result`: {
			let r = e.result ?? [];
			for (let e of r) {
				let r = e?.url;
				r != null && r.length !== 0 && n.push({
					type: `source`,
					sourceType: `url`,
					id: t(),
					url: r,
					...e.title == null ? {} : { title: e.title }
				});
			}
			break;
		}
		case `google_maps_result`: {
			let r = e.result ?? [];
			for (let e of r) for (let r of e.places ?? []) r.url != null && r.url.length !== 0 && n.push({
				type: `source`,
				sourceType: `url`,
				id: t(),
				url: r.url,
				...r.name == null ? {} : { title: r.name }
			});
			break;
		}
		case `file_search_result`: {
			let r = e.result ?? [];
			for (let e of r) {
				if (typeof e != `object` || !e) continue;
				let r = e, i = r.url ?? r.document_uri ?? r.file_name;
				if (i == null || i.length === 0) continue;
				if (i.startsWith(`http://`) || i.startsWith(`https://`)) {
					n.push({
						type: `source`,
						sourceType: `url`,
						id: t(),
						url: i,
						...r.title == null ? {} : { title: r.title }
					});
					continue;
				}
				let a = r.file_name ?? Gn(i), o = Wn(i);
				n.push({
					type: `source`,
					sourceType: `document`,
					id: t(),
					mediaType: o,
					title: r.title ?? r.file_name ?? a ?? i,
					...a == null ? {} : { filename: a }
				});
			}
			break;
		}
	}
	return n;
}
function Jn({ annotations: e, generateId: t }) {
	if (e == null) return [];
	let n = /* @__PURE__ */ new Set(), r = [];
	for (let i of e) {
		let e = Kn({
			annotation: i,
			generateId: t
		});
		if (e == null) continue;
		let a = e.sourceType === `url` ? `url:${e.url}` : `doc:${e.filename ?? e.title}`;
		n.has(a) || (n.add(a), r.push(e));
	}
	return r;
}
function Yn({ status: e, hasFunctionCall: t }) {
	switch (e) {
		case `completed`: return t ? `tool-calls` : `stop`;
		case `requires_action`: return `tool-calls`;
		case `failed`: return `error`;
		case `incomplete`: return `length`;
		case `cancelled`: return `other`;
		default: return `other`;
	}
}
const Xn = /* @__PURE__ */ new Set([
	`google_search_call`,
	`code_execution_call`,
	`url_context_call`,
	`file_search_call`,
	`google_maps_call`,
	`mcp_server_tool_call`
]);
const Zn = /* @__PURE__ */ new Set([
	`google_search_result`,
	`code_execution_result`,
	`url_context_result`,
	`file_search_result`,
	`google_maps_result`,
	`mcp_server_tool_result`
]);
function Qn(e) {
	return e.replace(/_call$/, ``);
}
function $n(e) {
	return e.replace(/_result$/, ``);
}
function er({ warnings: e, generateId: t, includeRawChunks: n, serviceTier: r }) {
	let i, a, o = r, s, c = !1, l = !1, u = /* @__PURE__ */ new Map(), d = /* @__PURE__ */ new Set();
	function f(e) {
		return e.sourceType === `url` ? `url:${e.url}` : `doc:${e.filename ?? e.title}`;
	}
	return new TransformStream({
		start(t) {
			t.enqueue({
				type: `stream-start`,
				warnings: e
			});
		},
		transform(e, r) {
			if (n && r.enqueue({
				type: `raw`,
				rawValue: e.rawValue
			}), !e.success) {
				s = `failed`, r.enqueue({
					type: `error`,
					error: e.error
				});
				return;
			}
			let p = e.value, m = p.event_type;
			switch (m) {
				case `interaction.created`: {
					let e = p.interaction;
					i = e?.id != null && e.id.length > 0 ? e.id : void 0;
					let t = e?.created, n;
					if (typeof t == `string`) {
						let e = new Date(t);
						Number.isNaN(e.getTime()) || (n = e);
					}
					r.enqueue({
						type: `response-metadata`,
						...i == null ? {} : { id: i },
						modelId: e?.model,
						...n ? { timestamp: n } : {}
					});
					break;
				}
				case `step.start`: {
					let e = p, n = e.step, a = e.index, o = `${i ?? `interaction`}:${a}`, s = n?.type;
					if (s === `model_output`) {
						let e = n?.content?.[0];
						if (e?.type === `text`) {
							u.set(a, {
								kind: `text`,
								id: o,
								emittedSourceKeys: /* @__PURE__ */ new Set()
							}), r.enqueue({
								type: `text-start`,
								id: o
							});
							let n = Jn({
								annotations: e.annotations,
								generateId: t
							});
							for (let e of n) {
								let t = f(e);
								d.has(t) || (d.add(t), r.enqueue(e));
							}
						} else e?.type === `image` ? u.set(a, {
							kind: `image`,
							id: o,
							...e.data == null ? {} : { data: e.data },
							...e.mime_type == null ? {} : { mimeType: e.mime_type },
							...e.uri == null ? {} : { uri: e.uri }
						}) : u.set(a, {
							kind: `pending_model_output`,
							id: o
						});
					} else if (s === `thought`) {
						let e = n?.signature;
						if (u.set(a, {
							kind: `reasoning`,
							id: o,
							...e == null ? {} : { signature: e }
						}), r.enqueue({
							type: `reasoning-start`,
							id: o
						}), Array.isArray(n?.summary)) for (let e of n.summary) e?.type === `text` && typeof e.text == `string` && r.enqueue({
							type: `reasoning-delta`,
							id: o,
							delta: e.text
						});
					} else if (s === `processing_call` || s === `processing_result`) {
						let e = {};
						n?.signature != null && (e.signature = n.signature), i != null && (e.interactionId = i), s === `processing_call` ? e.processingId = n?.id || o : e.processingCallId = n?.call_id || o, u.set(a, {
							kind: `custom`,
							id: o,
							customKind: `google.${s}`,
							google: e
						});
					} else if (s === `function_call`) {
						let e = n?.id || o, t = n?.name ?? `unknown`;
						c = !0;
						let i = {
							kind: `function_call`,
							id: o,
							toolCallId: e,
							toolName: t,
							argumentsAccum: ``,
							...n?.signature == null ? {} : { signature: n.signature }
						};
						u.set(a, i), r.enqueue({
							type: `tool-input-start`,
							id: e,
							toolName: t
						});
					} else if (s != null && Xn.has(s)) {
						let e = s === `mcp_server_tool_call` ? n?.name ?? `mcp_server_tool` : Qn(s), t = {
							kind: `builtin_tool_call`,
							id: o,
							blockType: s,
							toolCallId: n?.id || o,
							toolName: e,
							arguments: n?.arguments ?? {},
							callEmitted: !1
						};
						u.set(a, t);
					} else if (s != null && Zn.has(s)) {
						let e = s === `mcp_server_tool_result` ? n?.name ?? `mcp_server_tool` : $n(s), t = {
							kind: `builtin_tool_result`,
							id: o,
							blockType: s,
							callId: n?.call_id || o,
							toolName: e,
							result: n?.result ?? null,
							...n?.is_error == null ? {} : { isError: n.is_error },
							resultEmitted: !1
						};
						u.set(a, t);
					} else u.set(a, {
						kind: `unknown`,
						id: o
					});
					break;
				}
				case `step.delta`: {
					let e = p, n = u.get(e.index);
					if (n == null) break;
					let a = e.delta?.type;
					if (n.kind === `pending_model_output` && (a === `text` || a === `text_annotation` || a === `text_annotation_delta`)) {
						let t = {
							kind: `text`,
							id: n.id,
							emittedSourceKeys: /* @__PURE__ */ new Set()
						};
						u.set(e.index, t), n = t, r.enqueue({
							type: `text-start`,
							id: t.id
						});
					}
					if (a === `image` && (n.kind === `pending_model_output` || n.kind === `text` || n.kind === `image`)) {
						let t = e.delta, a = {};
						i != null && (a.interactionId = i);
						let o = Object.keys(a).length > 0 ? { google: a } : void 0;
						t?.data != null && t.data.length > 0 ? r.enqueue({
							type: `file`,
							mediaType: t.mime_type ?? `image/png`,
							data: {
								type: `data`,
								data: t.data
							},
							...o ? { providerMetadata: o } : {}
						}) : t?.uri != null && t.uri.length > 0 && r.enqueue({
							type: `file`,
							mediaType: t.mime_type ?? `image/png`,
							data: {
								type: `url`,
								url: new URL(t.uri)
							},
							...o ? { providerMetadata: o } : {}
						}), n.kind === `image` && (n.data = void 0, n.uri = void 0);
						break;
					}
					if (a === `video` && (n.kind === `pending_model_output` || n.kind === `text`)) {
						let t = e.delta, n = {};
						i != null && (n.interactionId = i);
						let a = Object.keys(n).length > 0 ? { google: n } : void 0;
						t?.data != null && t.data.length > 0 ? r.enqueue({
							type: `file`,
							mediaType: t.mime_type ?? `video/mp4`,
							data: {
								type: `data`,
								data: t.data
							},
							...a ? { providerMetadata: a } : {}
						}) : t?.uri != null && t.uri.length > 0 && r.enqueue({
							type: `file`,
							mediaType: t.mime_type ?? `video/mp4`,
							data: {
								type: `url`,
								url: new URL(t.uri)
							},
							...a ? { providerMetadata: a } : {}
						});
						break;
					}
					let o = e.delta;
					if (n.kind === `custom` && (o?.type === `processing_call` || o?.type === `processing_result`)) o.signature != null && (n.google.signature = o.signature), o.type === `processing_call` && o.id != null && o.id.length > 0 && (n.google.processingId = o.id), o.type === `processing_result` && o.call_id != null && o.call_id.length > 0 && (n.google.processingCallId = o.call_id);
					else if (n.kind === `text` && o?.type === `text`) {
						let e = o.text ?? ``;
						e.length > 0 && r.enqueue({
							type: `text-delta`,
							id: n.id,
							delta: e
						});
					} else if (n.kind === `text` && (o?.type === `text_annotation` || o?.type === `text_annotation_delta`)) {
						let e = Jn({
							annotations: o.annotations,
							generateId: t
						});
						for (let t of e) {
							let e = f(t);
							d.has(e) || (d.add(e), n.emittedSourceKeys.add(e), r.enqueue(t));
						}
					} else if (n.kind === `image` && o?.type === `image`) o.data != null && (n.data = o.data), o.mime_type != null && (n.mimeType = o.mime_type), o.uri != null && (n.uri = o.uri);
					else if (n.kind === `reasoning`) {
						if (o?.type === `thought_summary`) {
							let e = o.content;
							e?.type === `text` && typeof e.text == `string` && r.enqueue({
								type: `reasoning-delta`,
								id: n.id,
								delta: e.text
							});
						} else if (o?.type === `thought_signature`) {
							let e = o.signature;
							e != null && (n.signature = e);
						}
					} else if (n.kind === `function_call` && o?.type === `arguments_delta`) {
						let e = typeof o.arguments == `string` ? o.arguments : ``;
						e.length > 0 && (n.argumentsAccum += e, r.enqueue({
							type: `tool-input-delta`,
							id: n.toolCallId,
							delta: e
						})), o.id != null && o.id.length > 0 && (n.toolCallId = o.id), o.signature != null && (n.signature = o.signature), c = !0;
					} else n.kind === `builtin_tool_call` && o?.type === n.blockType ? (o.id != null && o.id.length > 0 && (n.toolCallId = o.id), o.arguments != null && typeof o.arguments == `object` && (n.arguments = o.arguments), o.name != null && n.blockType === `mcp_server_tool_call` && (n.toolName = o.name)) : n.kind === `builtin_tool_result` && o?.type === n.blockType && (o.call_id != null && o.call_id.length > 0 && (n.callId = o.call_id), o.result !== void 0 && (n.result = o.result), o.is_error != null && (n.isError = o.is_error), o.name != null && n.blockType === `mcp_server_tool_result` && (n.toolName = o.name));
					break;
				}
				case `step.stop`: {
					let e = p, n = u.get(e.index);
					if (n == null) break;
					if (n.kind === `text`) {
						let e = i == null ? void 0 : { google: { interactionId: i } };
						r.enqueue({
							type: `text-end`,
							id: n.id,
							...e ? { providerMetadata: e } : {}
						});
					} else if (n.kind === `reasoning`) {
						let e = {};
						n.signature != null && (e.signature = n.signature), i != null && (e.interactionId = i);
						let t = Object.keys(e).length > 0 ? { google: e } : void 0;
						r.enqueue({
							type: `reasoning-end`,
							id: n.id,
							...t ? { providerMetadata: t } : {}
						});
					} else if (n.kind === `image`) {
						let e = {};
						i != null && (e.interactionId = i);
						let t = Object.keys(e).length > 0 ? { google: e } : void 0;
						n.data != null && n.data.length > 0 ? r.enqueue({
							type: `file`,
							mediaType: n.mimeType ?? `image/png`,
							data: {
								type: `data`,
								data: n.data
							},
							...t ? { providerMetadata: t } : {}
						}) : n.uri != null && n.uri.length > 0 && r.enqueue({
							type: `file`,
							mediaType: n.mimeType ?? `image/png`,
							data: {
								type: `url`,
								url: new URL(n.uri)
							},
							...t ? { providerMetadata: t } : {}
						});
					} else if (n.kind === `function_call`) {
						let e = n.argumentsAccum.length > 0 ? n.argumentsAccum : `{}`;
						r.enqueue({
							type: `tool-input-end`,
							id: n.toolCallId
						});
						let t = {};
						n.signature != null && (t.signature = n.signature), i != null && (t.interactionId = i);
						let a = Object.keys(t).length > 0 ? { google: t } : void 0;
						r.enqueue({
							type: `tool-call`,
							toolCallId: n.toolCallId,
							toolName: n.toolName,
							input: e,
							...a ? { providerMetadata: a } : {}
						});
					} else if (n.kind === `custom`) r.enqueue({
						type: `custom`,
						kind: n.customKind,
						providerMetadata: { google: n.google }
					});
					else if (n.kind === `builtin_tool_call` && !n.callEmitted) r.enqueue({
						type: `tool-call`,
						toolCallId: n.toolCallId,
						toolName: n.toolName,
						input: JSON.stringify(n.arguments ?? {}),
						providerExecuted: !0
					}), n.callEmitted = !0;
					else if (n.kind === `builtin_tool_result` && !n.resultEmitted) {
						r.enqueue({
							type: `tool-result`,
							toolCallId: n.callId,
							toolName: n.toolName,
							result: n.result ?? null
						}), n.resultEmitted = !0;
						let e = qn({
							block: {
								type: n.blockType,
								call_id: n.callId,
								result: n.result
							},
							generateId: t
						});
						for (let t of e) {
							let e = f(t);
							d.has(e) || (d.add(e), r.enqueue(t));
						}
					}
					u.delete(e.index);
					break;
				}
				case `interaction.status_update`:
				case `interaction.in_progress`:
				case `interaction.requires_action`: {
					let e = p;
					s = e.status == null ? m === `interaction.requires_action` ? `requires_action` : `in_progress` : e.status;
					break;
				}
				case `interaction.completed`: {
					l = !0;
					let e = p.interaction;
					e?.id != null && e.id.length > 0 && (i = e.id), e?.status != null && (s = e.status), e?.usage != null && (a = e.usage), e?.service_tier != null && (o = e.service_tier);
					break;
				}
				case `error`: {
					let e = p;
					s = `failed`, r.enqueue({
						type: `error`,
						error: pt$1({
							message: e.error?.message ?? `Unknown interaction error`,
							type: e.event_type,
							code: e.error?.code ?? void 0,
							data: e
						})
					});
					break;
				}
			}
		},
		flush(e) {
			let t = !l && (s == null || s === `in_progress`), n = {
				unified: t ? `interrupted` : Yn({
					status: s,
					hasFunctionCall: c
				}),
				raw: t ? void 0 : s
			}, r = Hn(a), u = { google: {
				...i == null ? {} : { interactionId: i },
				...o == null ? {} : { serviceTier: o },
				...r == null ? {} : { outputTokensByModality: r }
			} };
			e.enqueue({
				type: `finish`,
				finishReason: n,
				usage: Vn(a),
				providerMetadata: u
			});
		}
	});
}
function tr({ prompt: e, previousInteractionId: t, store: n, mediaResolution: r }) {
	let i = [], a = t != null && n === !1, o = t != null && n !== !1;
	a && i.push({
		type: `other`,
		message: `google.interactions: providerOptions.google.previousInteractionId was set together with store: false. These are incoherent (the prior interaction cannot be referenced when nothing was stored on the server); the full history will be sent and previous_interaction_id will still be emitted.`
	});
	let s = o ? ir({
		prompt: e,
		previousInteractionId: t
	}) : e, c = [], l = [];
	for (let e of s) switch (e.role) {
		case `system`:
			c.push(e.content);
			break;
		case `user`: {
			let t = [];
			for (let n of e.content) if (n.type === `text`) t.push({
				type: `text`,
				text: n.text
			});
			else if (n.type === `file`) {
				let e = nr({
					part: n,
					warnings: i,
					mediaResolution: r
				});
				e != null && t.push(e);
			}
			let n = cr(t);
			n.length > 0 && l.push({
				type: `user_input`,
				content: n
			});
			break;
		}
		case `assistant`: {
			let t = [], n = () => {
				t.length > 0 && (l.push({
					type: `model_output`,
					content: t
				}), t = []);
			};
			for (let a of e.content) if (a.type === `text`) t.push({
				type: `text`,
				text: a.text
			});
			else if (a.type === `reasoning`) {
				n();
				let e = a.providerOptions?.google?.signature;
				l.push({
					type: `thought`,
					...e == null ? {} : { signature: e },
					summary: a.text.length > 0 ? [{
						type: `text`,
						text: a.text
					}] : void 0
				});
			} else if (a.type === `file`) {
				let e = nr({
					part: a,
					warnings: i,
					mediaResolution: r
				});
				e != null && t.push(e);
			} else if (a.type === `custom`) {
				n();
				let e = a.providerOptions?.google, t = typeof e?.signature == `string` ? e.signature : void 0;
				a.kind === `google.processing_call` && typeof e?.processingId == `string` ? l.push({
					type: `processing_call`,
					id: e.processingId,
					...t == null ? {} : { signature: t }
				}) : a.kind === `google.processing_result` && typeof e?.processingCallId == `string` ? l.push({
					type: `processing_result`,
					call_id: e.processingCallId,
					...t == null ? {} : { signature: t }
				}) : i.push({
					type: `other`,
					message: `google.interactions: unsupported or invalid custom assistant content part "${a.kind}"; part dropped.`
				});
			} else if (a.type === `tool-call`) {
				n();
				let e = a.providerOptions?.google?.signature, t = typeof a.input == `string` ? ar(a.input) : a.input ?? {};
				l.push({
					type: `function_call`,
					id: a.toolCallId,
					name: a.toolName,
					arguments: t,
					...e == null ? {} : { signature: e }
				});
			} else i.push({
				type: `other`,
				message: `google.interactions: unsupported assistant content part type "${a.type}"; part dropped.`
			});
			n();
			break;
		}
		case `tool`: {
			let t = [];
			for (let n of e.content) {
				if (n.type !== `tool-result`) {
					i.push({
						type: `other`,
						message: `google.interactions: unsupported tool message part type "${n.type}"; part dropped.`
					});
					continue;
				}
				let e = or({
					toolCallId: n.toolCallId,
					toolName: n.toolName,
					output: n.output,
					signature: n.providerOptions?.google?.signature,
					warnings: i
				});
				t.push(e);
			}
			t.length > 0 && l.push({
				type: `user_input`,
				content: t
			});
			break;
		}
	}
	return {
		input: l,
		systemInstruction: c.length > 0 ? c.join(`

`) : void 0,
		warnings: i
	};
}
function nr({ part: e, warnings: t, mediaResolution: n }) {
	if (e.data.type === `text`) return {
		type: `text`,
		text: e.data.text
	};
	let r = Mt$1(e.mediaType), i;
	switch (r) {
		case `image`:
			i = `image`;
			break;
		case `audio`:
			i = `audio`;
			break;
		case `video`:
			i = `video`;
			break;
		case `application`:
		case `text`:
			i = `document`;
			break;
		default: i = void 0;
	}
	if (i == null) {
		t.push({
			type: `other`,
			message: `google.interactions: unsupported file media type "${e.mediaType}"; part dropped.`
		});
		return;
	}
	let a = n != null && (i === `image` || i === `video`) ? { resolution: n } : {}, o = i === `video` ? rr({
		part: e,
		warnings: t
	}) : {};
	switch (e.data.type) {
		case `data`: {
			let t = Yr$1({ part: e });
			return {
				type: i,
				data: at$1(e.data.data),
				mime_type: t,
				...a,
				...o
			};
		}
		case `url`: return {
			type: i,
			uri: e.data.url.toString(),
			...Nt$1(e.mediaType) ? { mime_type: e.mediaType } : {},
			...a,
			...o
		};
		case `reference`: {
			let t = Xr$1({
				reference: e.data.reference,
				provider: `google`
			});
			return {
				type: i,
				uri: t,
				...Nt$1(e.mediaType) ? { mime_type: e.mediaType } : {},
				...a,
				...o
			};
		}
	}
}
function rr({ part: e, warnings: t }) {
	let n = e.providerOptions?.google?.processing;
	if (n == null) return {};
	if (n === `agentic` || n === `static`) return { processing: n };
	if (typeof n == `object` && !Array.isArray(n) && n.type === `static`) {
		let e = n;
		return { processing: {
			type: `static`,
			...typeof e.startOffset == `number` ? { start_offset: `${e.startOffset}s` } : {},
			...typeof e.endOffset == `number` ? { end_offset: `${e.endOffset}s` } : {},
			...typeof e.fps == `number` ? { fps: e.fps } : {}
		} };
	}
	return t.push({
		type: `other`,
		message: `google.interactions: invalid providerOptions.google.processing on video file part; expected "agentic", "static", or a static processing configuration. Option dropped.`
	}), {};
}
function ir({ prompt: e, previousInteractionId: t }) {
	let n = [], r = /* @__PURE__ */ new Set();
	for (let i of e) if (i.role === `assistant`) {
		if (i.content.some((e) => e.providerOptions?.google?.interactionId === t)) {
			for (let e of i.content) e.type === `tool-call` && r.add(e.toolCallId);
			continue;
		}
		n.push(i);
	} else if (i.role === `tool`) {
		let e = i.content.filter((e) => e.type !== `tool-result` || !r.has(e.toolCallId));
		if (e.length === 0) continue;
		n.push({
			...i,
			content: e
		});
	} else n.push(i);
	return n;
}
function ar(e) {
	try {
		let t = Cn$1(e);
		return typeof t == `object` && t && !Array.isArray(t) ? t : { value: t };
	} catch {
		return { value: e };
	}
}
function or({ toolCallId: e, toolName: t, output: n, signature: r, warnings: i }) {
	let a = {
		type: `function_result`,
		call_id: e,
		name: t,
		...r == null ? {} : { signature: r }
	};
	switch (n.type) {
		case `text`: return {
			...a,
			result: n.value
		};
		case `json`: return {
			...a,
			result: JSON.stringify(n.value)
		};
		case `error-text`: return {
			...a,
			is_error: !0,
			result: n.value
		};
		case `error-json`: return {
			...a,
			is_error: !0,
			result: JSON.stringify(n.value)
		};
		case `execution-denied`: return {
			...a,
			is_error: !0,
			result: n.reason ?? `Tool execution denied by user.`
		};
		case `content`: {
			let e = [];
			for (let t of n.value) if (t.type === `text`) e.push({
				type: `text`,
				text: t.text
			});
			else if (t.type === `file`) {
				if (Mt$1(t.mediaType) !== `image`) {
					i.push({
						type: `other`,
						message: `google.interactions: tool-result file with mediaType "${t.mediaType}" is not supported (Interactions \`function_result.result\` accepts only text and image content); part dropped.`
					});
					continue;
				}
				let n = sr({
					part: t,
					warnings: i
				});
				n != null && e.push(n);
			} else i.push({
				type: `other`,
				message: `google.interactions: tool-result content part type "${t.type}" is not supported; part dropped.`
			});
			return {
				...a,
				result: e
			};
		}
	}
}
function sr({ part: e, warnings: t }) {
	switch (e.data.type) {
		case `data`: {
			let t = Nt$1(e.mediaType) ? e.mediaType : Yr$1({ part: {
				type: `file`,
				mediaType: e.mediaType,
				data: e.data
			} });
			return {
				type: `image`,
				data: at$1(e.data.data),
				mime_type: t
			};
		}
		case `url`: return {
			type: `image`,
			uri: e.data.url.toString(),
			...Nt$1(e.mediaType) ? { mime_type: e.mediaType } : {}
		};
		case `reference`: return {
			type: `image`,
			uri: Xr$1({
				reference: e.data.reference,
				provider: `google`
			}),
			...Nt$1(e.mediaType) ? { mime_type: e.mediaType } : {}
		};
		case `text`:
			t.push({
				type: `other`,
				message: "google.interactions: tool-result image part with `data.type === \"text\"` is not representable as an image; part dropped."
			});
			return;
	}
}
function cr(e) {
	if (e.length < 2) return e;
	let t = [];
	for (let n of e) {
		let e = t[t.length - 1];
		if (n.type === `text` && e != null && e.type === `text` && e.annotations == null && n.annotations == null) {
			let r = {
				type: `text`,
				text: `${e.text}\n\n${n.text}`
			};
			t[t.length - 1] = r;
		} else t.push(n);
	}
	return t;
}
const lr = () => Fc.object({
	modality: Fc.string().nullish(),
	tokens: Fc.number().nullish()
}).loose();
const ur = () => Fc.object({
	total_input_tokens: Fc.number().nullish(),
	total_output_tokens: Fc.number().nullish(),
	total_thought_tokens: Fc.number().nullish(),
	total_cached_tokens: Fc.number().nullish(),
	total_tool_use_tokens: Fc.number().nullish(),
	total_tokens: Fc.number().nullish(),
	input_tokens_by_modality: Fc.array(lr()).nullish(),
	output_tokens_by_modality: Fc.array(lr()).nullish(),
	cached_tokens_by_modality: Fc.array(lr()).nullish(),
	tool_use_tokens_by_modality: Fc.array(lr()).nullish(),
	grounding_tool_count: Fc.array(Fc.object({
		type: Fc.string().nullish(),
		count: Fc.number().nullish()
	}).loose()).nullish()
}).loose();
const dr = () => Fc.enum([
	`in_progress`,
	`requires_action`,
	`completed`,
	`failed`,
	`cancelled`,
	`incomplete`
]);
const fr = () => {
	let e = Fc.object({
		type: Fc.literal(`url_citation`),
		url: Fc.string().nullish(),
		title: Fc.string().nullish(),
		start_index: Fc.number().nullish(),
		end_index: Fc.number().nullish()
	}).loose(), t = Fc.object({
		type: Fc.literal(`file_citation`),
		file_name: Fc.string().nullish(),
		document_uri: Fc.string().nullish(),
		url: Fc.string().nullish(),
		page_number: Fc.number().nullish(),
		media_id: Fc.string().nullish(),
		start_index: Fc.number().nullish(),
		end_index: Fc.number().nullish(),
		custom_metadata: Fc.record(Fc.string(), Fc.unknown()).nullish()
	}).loose(), n = Fc.object({
		type: Fc.literal(`place_citation`),
		name: Fc.string().nullish(),
		url: Fc.string().nullish(),
		place_id: Fc.string().nullish(),
		start_index: Fc.number().nullish(),
		end_index: Fc.number().nullish()
	}).loose();
	return Fc.union([
		e,
		t,
		n,
		Fc.object({ type: Fc.string() }).loose()
	]);
};
const pr = () => Fc.object({
	type: Fc.string(),
	text: Fc.string().nullish(),
	data: Fc.string().nullish(),
	mime_type: Fc.string().nullish()
}).loose();
const mr = () => {
	let e = Fc.object({
		type: Fc.literal(`text`),
		text: Fc.string(),
		annotations: Fc.array(fr()).nullish()
	}).loose(), t = Fc.object({
		type: Fc.literal(`image`),
		data: Fc.string().nullish(),
		mime_type: Fc.string().nullish(),
		resolution: Fc.enum([
			`low`,
			`medium`,
			`high`,
			`ultra_high`
		]).nullish(),
		uri: Fc.string().nullish()
	}).loose(), n = Fc.object({
		type: Fc.literal(`video`),
		data: Fc.string().nullish(),
		mime_type: Fc.string().nullish(),
		uri: Fc.string().nullish()
	}).loose();
	return Fc.union([
		e,
		t,
		n,
		Fc.object({ type: Fc.string() }).loose()
	]);
};
const hr = [
	`google_search_call`,
	`code_execution_call`,
	`url_context_call`,
	`file_search_call`,
	`google_maps_call`,
	`mcp_server_tool_call`
];
const gr = [
	`google_search_result`,
	`code_execution_result`,
	`url_context_result`,
	`file_search_result`,
	`google_maps_result`,
	`mcp_server_tool_result`
];
const _r = () => {
	let e = Fc.object({
		type: Fc.literal(`user_input`),
		content: Fc.array(mr()).nullish()
	}).loose(), t = Fc.object({
		type: Fc.literal(`model_output`),
		content: Fc.array(mr()).nullish()
	}).loose(), n = Fc.object({
		type: Fc.literal(`function_call`),
		id: Fc.string(),
		name: Fc.string(),
		arguments: Fc.record(Fc.string(), Fc.unknown()).nullish(),
		signature: Fc.string().nullish()
	}).loose(), r = Fc.object({
		type: Fc.literal(`thought`),
		signature: Fc.string().nullish(),
		summary: Fc.array(pr()).nullish()
	}).loose(), i = Fc.object({
		type: Fc.literal(`processing_call`),
		id: Fc.string(),
		signature: Fc.string().nullish()
	}).loose(), a = Fc.object({
		type: Fc.literal(`processing_result`),
		call_id: Fc.string(),
		signature: Fc.string().nullish()
	}).loose(), o = Fc.object({
		type: Fc.enum(hr),
		id: Fc.string(),
		arguments: Fc.record(Fc.string(), Fc.unknown()).nullish(),
		name: Fc.string().nullish(),
		server_name: Fc.string().nullish(),
		search_type: Fc.string().nullish(),
		signature: Fc.string().nullish()
	}).loose(), s = Fc.object({
		type: Fc.enum(gr),
		call_id: Fc.string(),
		result: Fc.unknown().nullish(),
		is_error: Fc.boolean().nullish(),
		name: Fc.string().nullish(),
		server_name: Fc.string().nullish(),
		signature: Fc.string().nullish()
	}).loose();
	return Fc.union([
		e,
		t,
		n,
		r,
		i,
		a,
		o,
		s,
		Fc.object({ type: Fc.string() }).loose()
	]);
};
const vr = br$1(() => Or$1(Fc.object({
	id: Fc.string().nullish(),
	created: Fc.string().nullish(),
	updated: Fc.string().nullish(),
	status: dr(),
	model: Fc.string().nullish(),
	agent: Fc.string().nullish(),
	steps: Fc.array(_r()).nullish(),
	usage: ur().nullish(),
	service_tier: Fc.string().nullish(),
	previous_interaction_id: Fc.string().nullish(),
	response_modalities: Fc.array(Fc.string()).nullish()
}).loose()));
const yr = br$1(() => Or$1((() => {
	let e = dr(), t = fr(), n = pr(), r = Fc.object({
		event_type: Fc.literal(`interaction.created`),
		event_id: Fc.string().nullish(),
		interaction: Fc.object({
			id: Fc.string().nullish(),
			created: Fc.string().nullish(),
			model: Fc.string().nullish(),
			agent: Fc.string().nullish(),
			status: e.nullish()
		}).loose()
	}).loose(), i = Fc.object({
		event_type: Fc.literal(`step.start`),
		event_id: Fc.string().nullish(),
		index: Fc.number(),
		step: _r()
	}).loose(), a = Fc.object({
		type: Fc.literal(`text`),
		text: Fc.string()
	}).loose(), o = Fc.object({
		type: Fc.literal(`thought_summary`),
		content: n.nullish()
	}).loose(), s = Fc.object({
		type: Fc.literal(`thought_signature`),
		signature: Fc.string().nullish()
	}).loose(), c = Fc.object({
		type: Fc.literal(`arguments_delta`),
		arguments: Fc.string().nullish(),
		id: Fc.string().nullish(),
		signature: Fc.string().nullish()
	}).loose(), l = Fc.object({
		type: Fc.enum([`text_annotation_delta`, `text_annotation`]),
		annotations: Fc.array(t).nullish()
	}).loose(), u = Fc.object({
		type: Fc.literal(`image`),
		data: Fc.string().nullish(),
		mime_type: Fc.string().nullish(),
		resolution: Fc.enum([
			`low`,
			`medium`,
			`high`,
			`ultra_high`
		]).nullish(),
		uri: Fc.string().nullish()
	}).loose(), d = Fc.object({
		type: Fc.literal(`video`),
		data: Fc.string().nullish(),
		mime_type: Fc.string().nullish(),
		uri: Fc.string().nullish()
	}).loose(), f = Fc.object({
		type: Fc.enum(hr),
		id: Fc.string().nullish(),
		arguments: Fc.record(Fc.string(), Fc.unknown()).nullish(),
		name: Fc.string().nullish(),
		server_name: Fc.string().nullish(),
		search_type: Fc.string().nullish(),
		signature: Fc.string().nullish()
	}).loose(), p = Fc.object({
		type: Fc.enum(gr),
		call_id: Fc.string().nullish(),
		result: Fc.unknown().nullish(),
		is_error: Fc.boolean().nullish(),
		name: Fc.string().nullish(),
		server_name: Fc.string().nullish(),
		signature: Fc.string().nullish()
	}).loose(), m = Fc.object({ type: Fc.string() }).loose(), h = Fc.union([
		a,
		u,
		d,
		o,
		s,
		c,
		l,
		f,
		p,
		m
	]), g = Fc.object({
		event_type: Fc.literal(`step.delta`),
		event_id: Fc.string().nullish(),
		index: Fc.number(),
		delta: h
	}).loose(), _ = Fc.object({
		event_type: Fc.literal(`step.stop`),
		event_id: Fc.string().nullish(),
		index: Fc.number()
	}).loose(), v = Fc.object({
		event_type: Fc.literal(`interaction.status_update`),
		event_id: Fc.string().nullish(),
		interaction_id: Fc.string().nullish(),
		status: e.nullish()
	}).loose(), y = Fc.object({
		event_type: Fc.literal(`interaction.in_progress`),
		event_id: Fc.string().nullish(),
		interaction_id: Fc.string().nullish(),
		status: e.nullish()
	}).loose(), b = Fc.object({
		event_type: Fc.literal(`interaction.requires_action`),
		event_id: Fc.string().nullish(),
		interaction_id: Fc.string().nullish(),
		status: e.nullish()
	}).loose(), x = Fc.object({
		event_type: Fc.literal(`interaction.completed`),
		event_id: Fc.string().nullish(),
		interaction: Fc.object({
			id: Fc.string().nullish(),
			status: e.nullish(),
			usage: ur().nullish(),
			service_tier: Fc.string().nullish()
		}).loose()
	}).loose(), S = Fc.object({
		event_type: Fc.literal(`error`),
		event_id: Fc.string().nullish(),
		error: Fc.object({
			code: Fc.string().nullish(),
			message: Fc.string().nullish()
		}).loose().nullish()
	}).loose(), C = Fc.object({ event_type: Fc.string() }).loose();
	return Fc.union([
		r,
		i,
		g,
		_,
		v,
		y,
		b,
		x,
		S,
		C
	]);
})()));
const br = br$1(() => Or$1(Fc.object({
	labels: Fc.record(Fc.string(), Fc.string()).nullish(),
	previousInteractionId: Fc.string().nullish(),
	store: Fc.boolean().nullish(),
	agent: Fc.string().nullish(),
	agentConfig: Fc.union([Fc.object({ type: Fc.literal(`dynamic`) }).loose(), Fc.object({
		type: Fc.literal(`deep-research`),
		thinkingSummaries: Fc.enum([`auto`, `none`]).nullish(),
		visualization: Fc.enum([`off`, `auto`]).nullish(),
		collaborativePlanning: Fc.boolean().nullish()
	})]).nullish(),
	thinkingLevel: Fc.enum([
		`minimal`,
		`low`,
		`medium`,
		`high`,
		`xhigh`
	]).nullish(),
	thinkingSummaries: Fc.enum([`auto`, `none`]).nullish(),
	responseFormat: Fc.array(Fc.union([
		Fc.object({
			type: Fc.literal(`text`),
			mimeType: Fc.string().nullish(),
			schema: Fc.unknown().nullish()
		}).loose(),
		Fc.object({
			type: Fc.literal(`image`),
			mimeType: Fc.string().nullish(),
			aspectRatio: Fc.enum([
				`1:1`,
				`2:3`,
				`3:2`,
				`3:4`,
				`4:3`,
				`4:5`,
				`5:4`,
				`9:16`,
				`16:9`,
				`21:9`,
				`1:8`,
				`8:1`,
				`1:4`,
				`4:1`
			]).nullish(),
			imageSize: Fc.enum([
				`1K`,
				`2K`,
				`4K`,
				`512`
			]).nullish()
		}).loose(),
		Fc.object({
			type: Fc.literal(`audio`),
			mimeType: Fc.string().nullish()
		}).loose(),
		Fc.object({
			type: Fc.literal(`video`),
			aspectRatio: Fc.enum([`16:9`, `9:16`]).nullish(),
			resolution: Fc.enum([
				`360p`,
				`720p`,
				`1080p`,
				`4k`
			]).nullish(),
			duration: Fc.string().nullish(),
			delivery: Fc.enum([`inline`, `uri`]).nullish(),
			gcsUri: Fc.string().nullish()
		}).loose()
	])).nullish(),
	imageConfig: Fc.object({
		aspectRatio: Fc.enum([
			`1:1`,
			`2:3`,
			`3:2`,
			`3:4`,
			`4:3`,
			`4:5`,
			`5:4`,
			`9:16`,
			`16:9`,
			`21:9`,
			`1:8`,
			`8:1`,
			`1:4`,
			`4:1`
		]).nullish(),
		imageSize: Fc.enum([
			`1K`,
			`2K`,
			`4K`,
			`512`
		]).nullish()
	}).nullish(),
	mediaResolution: Fc.enum([
		`low`,
		`medium`,
		`high`,
		`ultra_high`
	]).nullish(),
	responseModalities: Fc.array(Fc.enum([
		`text`,
		`image`,
		`audio`,
		`video`,
		`document`
	])).nullish(),
	serviceTier: Fc.enum([
		`flex`,
		`standard`,
		`priority`
	]).nullish(),
	systemInstruction: Fc.string().nullish(),
	signature: Fc.string().nullish(),
	interactionId: Fc.string().nullish(),
	pollingTimeoutMs: Fc.number().int().positive().nullish(),
	background: Fc.boolean().nullish(),
	environment: Fc.union([Fc.string(), Fc.object({
		type: Fc.literal(`remote`),
		sources: Fc.array(Fc.union([
			Fc.object({
				type: Fc.literal(`gcs`),
				source: Fc.string(),
				target: Fc.string().nullish()
			}),
			Fc.object({
				type: Fc.literal(`repository`),
				source: Fc.string(),
				target: Fc.string().nullish()
			}),
			Fc.object({
				type: Fc.literal(`inline`),
				content: Fc.string(),
				target: Fc.string()
			})
		])).nullish(),
		network: Fc.union([Fc.literal(`disabled`), Fc.object({ allowlist: Fc.array(Fc.object({
			domain: Fc.string(),
			transform: Fc.array(Fc.record(Fc.string(), Fc.string())).nullish()
		})) })]).nullish()
	})]).nullish()
})));
function Q({ signature: e, interactionId: t, processingId: n, processingCallId: r }) {
	let i = {};
	return e != null && (i.signature = e), t != null && (i.interactionId = t), n != null && (i.processingId = n), r != null && (i.processingCallId = r), Object.keys(i).length > 0 ? { providerMetadata: { google: i } } : {};
}
const xr = /* @__PURE__ */ new Set([
	`google_search_call`,
	`code_execution_call`,
	`url_context_call`,
	`file_search_call`,
	`google_maps_call`,
	`mcp_server_tool_call`
]);
const Sr = /* @__PURE__ */ new Set([
	`google_search_result`,
	`code_execution_result`,
	`url_context_result`,
	`file_search_result`,
	`google_maps_result`,
	`mcp_server_tool_result`
]);
function Cr(e) {
	return e.replace(/_call$/, ``);
}
function wr(e) {
	return e.replace(/_result$/, ``);
}
function Tr({ steps: e, generateId: t, interactionId: n }) {
	let r = [], i = !1;
	if (e == null) return {
		content: r,
		hasFunctionCall: i
	};
	for (let a of e) {
		if (typeof a != `object` || !a) continue;
		let e = a.type;
		if (typeof e == `string`) switch (e) {
			case `user_input`: break;
			case `model_output`: {
				let e = a.content ?? [];
				for (let i of e) {
					if (typeof i != `object` || !i) continue;
					let e = i.type;
					if (e === `text`) {
						let e = i.text ?? ``, a = i.annotations;
						r.push({
							type: `text`,
							text: e,
							...Q({ interactionId: n })
						});
						let o = Jn({
							annotations: a,
							generateId: t
						});
						for (let e of o) r.push(e);
					} else if (e === `image`) {
						let e = i;
						e.data != null && e.data.length > 0 ? r.push({
							type: `file`,
							mediaType: e.mime_type ?? `image/png`,
							data: {
								type: `data`,
								data: e.data
							},
							...Q({ interactionId: n })
						}) : e.uri != null && e.uri.length > 0 && r.push({
							type: `file`,
							mediaType: e.mime_type ?? `image/png`,
							data: {
								type: `url`,
								url: new URL(e.uri)
							},
							...Q({ interactionId: n })
						});
					} else if (e === `video`) {
						let e = i;
						e.data != null && e.data.length > 0 ? r.push({
							type: `file`,
							mediaType: e.mime_type ?? `video/mp4`,
							data: {
								type: `data`,
								data: e.data
							},
							...Q({ interactionId: n })
						}) : e.uri != null && e.uri.length > 0 && r.push({
							type: `file`,
							mediaType: e.mime_type ?? `video/mp4`,
							data: {
								type: `url`,
								url: new URL(e.uri)
							},
							...Q({ interactionId: n })
						});
					}
				}
				break;
			}
			case `thought`: {
				let e = a, t = (Array.isArray(e.summary) ? e.summary : []).filter((e) => e?.type === `text` && typeof e.text == `string`).map((e) => e.text).join(`
`);
				r.push({
					type: `reasoning`,
					text: t,
					...Q({
						signature: e.signature,
						interactionId: n
					})
				});
				break;
			}
			case `processing_call`: {
				let e = a, i = e.id || t();
				r.push({
					type: `custom`,
					kind: `google.processing_call`,
					...Q({
						signature: e.signature,
						interactionId: n,
						processingId: i
					})
				});
				break;
			}
			case `processing_result`: {
				let e = a, i = e.call_id || t();
				r.push({
					type: `custom`,
					kind: `google.processing_result`,
					...Q({
						signature: e.signature,
						interactionId: n,
						processingCallId: i
					})
				});
				break;
			}
			case `function_call`: {
				i = !0;
				let e = a;
				r.push({
					type: `tool-call`,
					toolCallId: e.id,
					toolName: e.name,
					input: JSON.stringify(e.arguments ?? {}),
					...Q({
						signature: e.signature,
						interactionId: n
					})
				});
				break;
			}
			default: if (xr.has(e)) {
				let n = a, i = e === `mcp_server_tool_call` ? n.name ?? `mcp_server_tool` : Cr(e), o = JSON.stringify(n.arguments ?? {});
				r.push({
					type: `tool-call`,
					toolCallId: n.id || t(),
					toolName: i,
					input: o,
					providerExecuted: !0
				});
			} else if (Sr.has(e)) {
				let n = a, i = e === `mcp_server_tool_result` ? n.name ?? `mcp_server_tool` : wr(e);
				r.push({
					type: `tool-result`,
					toolCallId: n.call_id || t(),
					toolName: i,
					result: n.result ?? null
				});
				let o = qn({
					block: a,
					generateId: t
				});
				for (let e of o) r.push(e);
			}
		}
	}
	return {
		content: r,
		hasFunctionCall: i
	};
}
const Er = () => globalThis.fetch;
async function Dr({ baseURL: e, interactionId: t, headers: n, fetch: r = Er() }) {
	if (t == null || t.length === 0) return;
	let i = `${e}/interactions/${encodeURIComponent(t)}/cancel`;
	try {
		let e = await r(i, {
			method: `POST`,
			headers: L(Ve$1({ "Content-Type": `application/json` }, await qr$1(n)), N()),
			body: `{}`
		});
		try {
			await e.text();
		} catch {}
	} catch {}
}
const Or = /* @__PURE__ */ new Set([
	`completed`,
	`failed`,
	`cancelled`,
	`incomplete`
]);
function kr(e) {
	return e != null && Or.has(e);
}
async function Ar({ baseURL: e, interactionId: t, headers: n, fetch: i, abortSignal: a, initialDelayMs: o = 1e3, maxDelayMs: s = 1e4, timeoutMs: l = 18e5 }) {
	if (t == null || t.length === 0) throw Error(`google.interactions: cannot poll a background interaction without an id. The POST response did not include an interaction id.`);
	let u = Date.now(), d = o, f = `${e}/interactions/${encodeURIComponent(t)}`, p = () => Dr({
		baseURL: e,
		interactionId: t,
		headers: n,
		fetch: i
	});
	try {
		for (;;) {
			if (a?.aborted) throw await p(), new DOMException(`Polling was aborted`, `AbortError`);
			if (Date.now() - u > l) throw Error(`google.interactions: timed out polling interaction ${t} after ${l}ms.`);
			await Ue$1(d, { abortSignal: a });
			let { value: e, rawValue: o, responseHeaders: m } = await an$1({
				url: f,
				validateUrl: !1,
				headers: await qr$1(n),
				failedResponseHandler: J,
				successfulResponseHandler: ui$1(vr),
				abortSignal: a,
				fetch: i
			});
			if (kr(e.status)) return {
				response: e,
				rawResponse: o,
				responseHeaders: m
			};
			d = Math.min(d * 2, s);
		}
	} catch (e) {
		throw P(e) && await p(), e;
	}
}
function jr({ tools: e, toolChoice: t }) {
	let n = [];
	if (t?.type === `none`) return {
		tools: void 0,
		toolChoice: void 0,
		toolWarnings: n
	};
	let r = e?.length ? e : void 0;
	if (r == null) return {
		tools: void 0,
		toolChoice: void 0,
		toolWarnings: n
	};
	let i = [];
	for (let e of r) if (e.type === `function`) i.push({
		type: `function`,
		name: e.name,
		description: e.description ?? ``,
		parameters: e.inputSchema
	});
	else if (e.type === `provider`) {
		let t = e.args ?? {};
		switch (e.id) {
			case `google.google_search`: {
				let e = t.searchTypes, n;
				if (typeof e == `object` && e) {
					let t = [];
					e.webSearch != null && t.push(`web_search`), e.imageSearch != null && t.push(`image_search`), t.length > 0 && (n = t);
				}
				i.push({
					type: `google_search`,
					...n == null ? {} : { search_types: n }
				});
				break;
			}
			case `google.code_execution`:
				i.push({ type: `code_execution` });
				break;
			case `google.url_context`:
				i.push({ type: `url_context` });
				break;
			case `google.file_search`:
				i.push({
					type: `file_search`,
					...t.fileSearchStoreNames == null ? {} : { file_search_store_names: t.fileSearchStoreNames },
					...t.topK == null ? {} : { top_k: t.topK },
					...t.metadataFilter == null ? {} : { metadata_filter: t.metadataFilter }
				});
				break;
			case `google.google_maps`:
				i.push({
					type: `google_maps`,
					...t.latitude == null ? {} : { latitude: t.latitude },
					...t.longitude == null ? {} : { longitude: t.longitude },
					...t.enableWidget == null ? {} : { enable_widget: t.enableWidget }
				});
				break;
			case `google.computer_use`:
				i.push({
					type: `computer_use`,
					environment: t.environment ?? `browser`,
					...t.excludedPredefinedFunctions == null ? {} : { excludedPredefinedFunctions: t.excludedPredefinedFunctions }
				});
				break;
			case `google.mcp_server`:
				i.push({
					type: `mcp_server`,
					...t.name == null ? {} : { name: t.name },
					...t.url == null ? {} : { url: t.url },
					...t.headers == null ? {} : { headers: t.headers },
					...t.allowedTools == null ? {} : { allowed_tools: t.allowedTools }
				});
				break;
			case `google.retrieval`: {
				let e = t.vertexAiSearchConfig ?? void 0;
				i.push({
					type: `retrieval`,
					...t.retrievalTypes == null ? { retrieval_types: [`vertex_ai_search`] } : { retrieval_types: t.retrievalTypes },
					...e == null ? {} : { vertex_ai_search_config: e }
				});
				break;
			}
			default: n.push({
				type: `unsupported`,
				feature: `provider-defined tool ${e.id}`,
				details: `provider-defined tool ${e.id} is not supported by google.interactions; tool dropped.`
			});
		}
	} else n.push({
		type: `unsupported`,
		feature: `tool of type ${e.type}`,
		details: `Only function tools and google.* provider-defined tools are supported by google.interactions; tool dropped.`
	});
	let a = i.some((e) => e.type === `function`), o;
	if (t != null && a) switch (t.type) {
		case `auto`:
			o = `auto`;
			break;
		case `required`:
			o = `any`;
			break;
		case `tool`: o = { allowed_tools: {
			mode: `validated`,
			tools: [t.toolName]
		} };
	}
	return {
		tools: i.length > 0 ? i : void 0,
		toolChoice: o,
		toolWarnings: n
	};
}
function Mr({ baseURL: e, interactionId: t, headers: n, fetch: i, abortSignal: a, maxRetries: o = 3, retryDelayMs: s = 500 }) {
	if (t.length === 0) throw Error(`google.interactions: cannot stream a background interaction without an id.`);
	let l, u = !1, d = 0, f = !1, p, m = new AbortController(), h = () => m.abort();
	a != null && (a.aborted ? m.abort() : a.addEventListener(`abort`, h, { once: !0 }));
	let g = m.signal;
	function _() {
		let n = `${e}/interactions/${encodeURIComponent(t)}`, r = new URLSearchParams({ stream: `true` });
		return l != null && r.set(`last_event_id`, l), `${n}?${r.toString()}`;
	}
	async function v() {
		let { value: e } = await an$1({
			url: _(),
			validateUrl: !1,
			headers: {
				...await qr$1(n),
				accept: `text/event-stream`
			},
			failedResponseHandler: J,
			successfulResponseHandler: li$1(yr),
			abortSignal: g,
			fetch: i
		});
		return e.getReader();
	}
	return new ReadableStream({
		async start(c) {
			try {
				for (; !u && !g.aborted;) {
					if (p == null) try {
						p = await v(), f = !1;
					} catch (e) {
						if (P(e) || g.aborted || (d++, d >= o)) {
							c.error(e);
							return;
						}
						await Ue$1(s * d, { abortSignal: g });
						continue;
					}
					try {
						let { done: e, value: t } = await p.read();
						if (e) {
							if (p = void 0, u) break;
							if (f) d = 0;
							else {
								if (d++, d >= o) {
									c.error(Error(`google.interactions: SSE stream closed without producing any events.`));
									return;
								}
								await Ue$1(s * d, { abortSignal: g });
							}
							continue;
						}
						if (f = !0, t.success) {
							let e = t.value;
							typeof e.event_id == `string` && e.event_id.length > 0 && (l = e.event_id), (e.event_type === `interaction.completed` || e.event_type === `error`) && (u = !0);
						}
						c.enqueue(t);
					} catch (e) {
						if (P(e) || g.aborted || (p = void 0, d++, d >= o)) {
							c.error(e);
							return;
						}
						await Ue$1(s * d, { abortSignal: g });
					}
				}
				c.close();
			} catch (e) {
				c.error(e);
			} finally {
				a?.removeEventListener(`abort`, h), p?.cancel().catch(() => {}), p = void 0, g.aborted && !u && await Dr({
					baseURL: e,
					interactionId: t,
					headers: n,
					fetch: i
				});
			}
		},
		cancel() {
			m.abort(), p?.cancel().catch(() => {}), p = void 0;
		}
	});
}
function Nr({ response: e, warnings: t, generateId: n, includeRawChunks: r, headerServiceTier: i }) {
	return new ReadableStream({ start(a) {
		a.enqueue({
			type: `stream-start`,
			warnings: t
		});
		let o = typeof e.id == `string` && e.id.length > 0 ? e.id : void 0, s, c = e.created;
		if (typeof c == `string`) {
			let e = new Date(c);
			Number.isNaN(e.getTime()) || (s = e);
		}
		a.enqueue({
			type: `response-metadata`,
			...o == null ? {} : { id: o },
			modelId: e.model ?? void 0,
			...s ? { timestamp: s } : {}
		}), r && a.enqueue({
			type: `raw`,
			rawValue: e
		});
		let { content: l, hasFunctionCall: u } = Tr({
			steps: e.steps ?? null,
			generateId: n,
			interactionId: o
		}), d = 0, f = () => `${o ?? `agent`}:${d++}`;
		for (let e of l) switch (e.type) {
			case `text`: {
				let t = f(), n = e.providerMetadata;
				a.enqueue({
					type: `text-start`,
					id: t
				}), e.text.length > 0 && a.enqueue({
					type: `text-delta`,
					id: t,
					delta: e.text
				}), a.enqueue({
					type: `text-end`,
					id: t,
					...n ? { providerMetadata: n } : {}
				});
				break;
			}
			case `reasoning`: {
				let t = f(), n = e.providerMetadata;
				a.enqueue({
					type: `reasoning-start`,
					id: t
				}), e.text.length > 0 && a.enqueue({
					type: `reasoning-delta`,
					id: t,
					delta: e.text
				}), a.enqueue({
					type: `reasoning-end`,
					id: t,
					...n ? { providerMetadata: n } : {}
				});
				break;
			}
			case `tool-call`: {
				let t = e.providerMetadata;
				a.enqueue({
					type: `tool-input-start`,
					id: e.toolCallId,
					toolName: e.toolName,
					...e.providerExecuted ? { providerExecuted: e.providerExecuted } : {}
				}), a.enqueue({
					type: `tool-input-delta`,
					id: e.toolCallId,
					delta: e.input
				}), a.enqueue({
					type: `tool-input-end`,
					id: e.toolCallId
				}), a.enqueue({
					type: `tool-call`,
					toolCallId: e.toolCallId,
					toolName: e.toolName,
					input: e.input,
					...e.providerExecuted ? { providerExecuted: e.providerExecuted } : {},
					...t ? { providerMetadata: t } : {}
				});
				break;
			}
			case `tool-result`:
				a.enqueue({
					type: `tool-result`,
					toolCallId: e.toolCallId,
					toolName: e.toolName,
					result: e.result
				});
				break;
			case `source`:
			case `file`: a.enqueue(e);
		}
		let p = e.service_tier ?? i, m = {
			unified: Yn({
				status: e.status,
				hasFunctionCall: u
			}),
			raw: e.status
		}, h = { google: {
			...o == null ? {} : { interactionId: o },
			...p == null ? {} : { serviceTier: p }
		} };
		a.enqueue({
			type: `finish`,
			finishReason: m,
			usage: Vn(e.usage),
			providerMetadata: h
		}), a.close();
	} });
}
var Pr = class e {
	static [u$1](e) {
		return {
			...yi$1({
				modelId: e.modelId,
				config: e.config
			}),
			agent: e.agent
		};
	}
	static [d](t) {
		return new e(t.agent == null ? t.modelId : { agent: t.agent }, t.config);
	}
	constructor(e, t) {
		this.specificationVersion = `v4`, typeof e == `string` ? (this.modelId = e, this.agent = void 0) : `managedAgent` in e ? (this.modelId = e.managedAgent, this.agent = e.managedAgent) : (this.modelId = e.agent, this.agent = e.agent), this.config = t;
	}
	get provider() {
		return this.config.provider;
	}
	get supportedUrls() {
		return this.config.supportedUrls ? this.config.supportedUrls() : {
			"image/*": [/^https?:\/\/.+/],
			"application/pdf": [/^https?:\/\/.+/],
			"audio/*": [/^https?:\/\/.+/],
			"video/*": [
				/^https?:\/\/(www\.)?youtube\.com\/watch\?v=.+/,
				/^https?:\/\/youtu\.be\/.+/,
				/^gs:\/\/.+/
			]
		};
	}
	async getArgs(e) {
		let t = [], n = await Mr$1({
			provider: `google`,
			providerOptions: e.providerOptions,
			schema: br
		}), r = this.agent != null;
		r || (e.frequencyPenalty != null && t.push({
			type: `unsupported`,
			feature: `frequencyPenalty`
		}), e.presencePenalty != null && t.push({
			type: `unsupported`,
			feature: `presencePenalty`
		}));
		let i = e.tools != null && e.tools.length > 0, a, o;
		if (i) {
			let n = jr({
				tools: e.tools,
				toolChoice: e.toolChoice
			});
			a = n.tools, o = n.toolChoice, t.push(...n.toolWarnings);
		}
		let s = [];
		if (e.responseFormat?.type === `json`) {
			if (r) t.push({
				type: `other`,
				message: `google.interactions: structured output (responseFormat) is not supported when an agent is set; responseFormat will be ignored.`
			});
			else {
				let t = {
					type: `text`,
					mime_type: `application/json`,
					...e.responseFormat.schema == null ? {} : { schema: e.responseFormat.schema }
				};
				s.push(t);
			}
		}
		if (n?.responseFormat != null) for (let e of n.responseFormat) e.type === `text` ? s.push($({
			type: `text`,
			mime_type: e.mimeType ?? void 0,
			schema: e.schema ?? void 0
		})) : e.type === `image` ? s.push($({
			type: `image`,
			mime_type: e.mimeType ?? void 0,
			aspect_ratio: e.aspectRatio ?? void 0,
			image_size: e.imageSize ?? void 0
		})) : e.type === `audio` ? s.push($({
			type: `audio`,
			mime_type: e.mimeType ?? void 0
		})) : e.type === `video` && s.push($({
			type: `video`,
			aspect_ratio: e.aspectRatio ?? void 0,
			resolution: e.resolution ?? void 0,
			duration: e.duration ?? void 0,
			delivery: e.delivery ?? void 0,
			gcs_uri: e.gcsUri ?? void 0
		}));
		let { input: c, systemInstruction: l, warnings: u } = tr({
			prompt: e.prompt,
			previousInteractionId: n?.previousInteractionId ?? void 0,
			store: n?.store ?? void 0,
			mediaResolution: n?.mediaResolution ?? void 0
		});
		t.push(...u);
		let d = l, f = n?.systemInstruction ?? void 0;
		d != null && f != null ? t.push({
			type: `other`,
			message: `google.interactions: both AI SDK system message and providerOptions.google.systemInstruction were set; using the AI SDK system message.`
		}) : d == null && f != null && (d = f);
		let p;
		if (r) {
			let r = [];
			e.temperature != null && r.push(`temperature`), e.topP != null && r.push(`topP`), e.topK != null && r.push(`topK`), e.frequencyPenalty != null && r.push(`frequencyPenalty`), e.presencePenalty != null && r.push(`presencePenalty`), e.seed != null && r.push(`seed`), e.stopSequences != null && e.stopSequences.length > 0 && r.push(`stopSequences`), e.maxOutputTokens != null && r.push(`maxOutputTokens`), n?.thinkingLevel != null && r.push(`thinkingLevel`), n?.thinkingSummaries != null && r.push(`thinkingSummaries`), n?.imageConfig != null && r.push(`imageConfig`), r.length > 0 && t.push({
				type: `other`,
				message: `google.interactions: ${r.join(`, `)} ${r.length === 1 ? `is` : `are`} not supported when an agent is set; use providerOptions.google.agentConfig instead. Dropped from the request body.`
			}), p = void 0;
		} else if (p = $({
			temperature: e.temperature ?? void 0,
			top_p: e.topP ?? void 0,
			top_k: e.topK ?? void 0,
			seed: e.seed ?? void 0,
			stop_sequences: e.stopSequences != null && e.stopSequences.length > 0 ? e.stopSequences : void 0,
			max_output_tokens: e.maxOutputTokens ?? void 0,
			thinking_level: n?.thinkingLevel ?? void 0,
			thinking_summaries: n?.thinkingSummaries ?? void 0,
			tool_choice: o
		}), n?.imageConfig != null) {
			let e = s.some((e) => e.type === `image`);
			t.push({
				type: `other`,
				message: e ? `google.interactions: providerOptions.google.imageConfig is deprecated and was ignored because providerOptions.google.responseFormat already supplies an image entry. Use responseFormat exclusively.` : `google.interactions: providerOptions.google.imageConfig is deprecated. Use providerOptions.google.responseFormat with a { type: "image", ... } entry instead.`
			}), e || s.push({
				type: `image`,
				mime_type: `image/png`,
				...n.imageConfig.aspectRatio == null ? {} : { aspect_ratio: n.imageConfig.aspectRatio },
				...n.imageConfig.imageSize == null ? {} : { image_size: n.imageConfig.imageSize }
			});
		}
		let m;
		if (r && n?.agentConfig != null) {
			let e = n.agentConfig;
			e.type === `deep-research` ? m = $({
				type: `deep-research`,
				thinking_summaries: e.thinkingSummaries ?? void 0,
				visualization: e.visualization ?? void 0,
				collaborative_planning: e.collaborativePlanning ?? void 0
			}) : e.type === `dynamic` && (m = { type: `dynamic` });
		}
		let h;
		if (n?.environment != null) {
			if (!r) t.push({
				type: `other`,
				message: `google.interactions: environment is only supported when an agent is set; environment will be omitted from the request body.`
			});
			else if (typeof n.environment == `string`) h = n.environment;
			else {
				let e = n.environment, t = e.sources?.map((e) => e.type === `inline` ? {
					type: `inline`,
					content: e.content,
					target: e.target
				} : $({
					type: e.type,
					source: e.source,
					target: e.target ?? void 0
				})), r;
				e.network === `disabled` ? r = `disabled` : e.network != null && (r = { allowlist: e.network.allowlist.map((e) => $({
					domain: e.domain,
					transform: e.transform ?? void 0
				})) }), h = $({
					type: `remote`,
					sources: t != null && t.length > 0 ? t : void 0,
					network: r
				});
			}
		}
		return {
			args: $({
				...r ? { agent: this.agent } : { model: this.modelId },
				input: c,
				labels: n?.labels ?? void 0,
				system_instruction: d,
				tools: a,
				response_format: s.length > 0 ? s : void 0,
				response_modalities: n?.responseModalities == null ? void 0 : n.responseModalities,
				previous_interaction_id: n?.previousInteractionId ?? void 0,
				service_tier: n?.serviceTier ?? void 0,
				store: n?.store ?? void 0,
				generation_config: p != null && Object.keys(p).length > 0 ? p : void 0,
				agent_config: m,
				environment: h,
				background: n?.background ?? void 0
			}),
			warnings: t,
			isAgent: r,
			isBackground: n?.background === !0,
			pollingTimeoutMs: n?.pollingTimeoutMs ?? void 0
		};
	}
	async doGenerate(e) {
		let { args: t, warnings: n, isAgent: r, isBackground: i, pollingTimeoutMs: a } = await this.getArgs(e), s = `${this.config.baseURL}/interactions`, c = async () => Ve$1(await qr$1(this.config.headers), e.headers), { responseHeaders: l, value: u, rawValue: d } = await zr$1({
			url: s,
			headers: await qr$1(c),
			body: t,
			failedResponseHandler: J,
			successfulResponseHandler: ui$1(vr),
			abortSignal: e.abortSignal,
			fetch: this.config.fetch
		});
		if ((r || i) && !kr(u.status)) {
			let t = await Ar({
				baseURL: this.config.baseURL,
				interactionId: u.id,
				headers: c,
				fetch: this.config.fetch,
				abortSignal: e.abortSignal,
				timeoutMs: a
			});
			u = t.response, d = t.rawResponse, l = t.responseHeaders ?? l;
		}
		let f = typeof u.id == `string` && u.id.length > 0 ? u.id : void 0, { content: p, hasFunctionCall: m } = Tr({
			steps: u.steps ?? null,
			generateId: this.config.generateId ?? nn$1,
			interactionId: f
		}), h = {
			unified: Yn({
				status: u.status,
				hasFunctionCall: m
			}),
			raw: u.status
		}, g = u.service_tier ?? l?.[`x-gemini-service-tier`] ?? void 0, _ = Hn(u.usage), v = { google: {
			...f == null ? {} : { interactionId: f },
			...g == null ? {} : { serviceTier: g },
			..._ == null ? {} : { outputTokensByModality: _ }
		} }, y;
		if (typeof u.created == `string`) {
			let e = new Date(u.created);
			Number.isNaN(e.getTime()) || (y = e);
		}
		return {
			content: p,
			finishReason: h,
			usage: Vn(u.usage),
			warnings: n,
			providerMetadata: v,
			request: { body: t },
			response: {
				headers: l,
				body: d,
				...f == null ? {} : { id: f },
				...y ? { timestamp: y } : {},
				modelId: u.model ?? void 0
			}
		};
	}
	async doStream(e) {
		let { args: t, warnings: n, isBackground: r, pollingTimeoutMs: i } = await this.getArgs(e), a = `${this.config.baseURL}/interactions`, s = async () => Ve$1(await qr$1(this.config.headers), e.headers);
		if (r) return this.doStreamBackground({
			args: t,
			warnings: n,
			url: a,
			mergedHeaders: s,
			options: e,
			pollingTimeoutMs: i
		});
		let c = {
			...t,
			stream: !0
		}, { responseHeaders: l, value: u } = await zr$1({
			url: a,
			headers: await qr$1(s),
			body: c,
			failedResponseHandler: J,
			successfulResponseHandler: li$1(yr),
			abortSignal: e.abortSignal,
			fetch: this.config.fetch
		}), d = l?.[`x-gemini-service-tier`], f = er({
			warnings: n,
			generateId: this.config.generateId ?? nn$1,
			includeRawChunks: e.includeRawChunks,
			serviceTier: d
		});
		return {
			stream: u.pipeThrough(f),
			request: { body: c },
			response: { headers: l }
		};
	}
	async doStreamBackground({ args: e, warnings: t, url: n, mergedHeaders: r, options: i, pollingTimeoutMs: a }) {
		let { responseHeaders: s, value: c } = await zr$1({
			url: n,
			headers: await qr$1(r),
			body: e,
			failedResponseHandler: J,
			successfulResponseHandler: ui$1(vr),
			abortSignal: i.abortSignal,
			fetch: this.config.fetch
		}), l = c.id;
		if (l == null || l.length === 0) throw Error(`google.interactions: background POST response did not include an interaction id; cannot stream the result.`);
		let u = s?.[`x-gemini-service-tier`];
		if (kr(c.status)) return {
			stream: Nr({
				response: c,
				warnings: t,
				generateId: this.config.generateId ?? nn$1,
				includeRawChunks: i.includeRawChunks,
				headerServiceTier: u
			}),
			request: { body: e },
			response: { headers: s }
		};
		let d = Mr({
			baseURL: this.config.baseURL,
			interactionId: l,
			headers: r,
			fetch: this.config.fetch,
			abortSignal: i.abortSignal
		}), f = er({
			warnings: t,
			generateId: this.config.generateId ?? nn$1,
			includeRawChunks: i.includeRawChunks,
			serviceTier: u
		});
		return {
			stream: d.pipeThrough(f),
			request: { body: e },
			response: { headers: s }
		};
	}
};
function $(e) {
	let t = {};
	for (let [n, r] of Object.entries(e)) r !== void 0 && (t[n] = r);
	return t;
}
function Fr(e) {
	let t = new URL(e), n = t.pathname.split(`/`), r = n.at(-1);
	return (r === `v1beta` || r === `v1alpha`) && (n.pop(), t.pathname = n.join(`/`) || `/`), t;
}
function Ir(e, t) {
	let n = Fr(e);
	return n.protocol = n.protocol === `https:` ? `wss:` : `ws:`, n.pathname = `${n.pathname.replace(/\/$/, ``)}/ws/${t}`, n;
}
var Lr = class {
	constructor() {
		this.turnCounter = 0, this.inputTranscriptionCounter = 0, this.inputTranscriptionBuffer = ``, this.inputTranscriptionBoundary = `none`, this.preserveInputTranscriptionAcrossTurnComplete = !1, this.hasAudio = !1, this.hasText = !1, this.hasTranscript = !1, this.turnClosed = !1, this.inputAudioRate = 16e3;
	}
	get responseId() {
		return `google-resp-${this.turnCounter}`;
	}
	get itemId() {
		return `google-item-${this.turnCounter}`;
	}
	beginTurnIfClosed() {
		this.turnClosed && (this.turnCounter++, this.hasAudio = !1, this.hasText = !1, this.hasTranscript = !1, this.turnClosed = !1, this.preserveInputTranscriptionAcrossTurnComplete = !1);
	}
	accumulateInputTranscription({ text: e, finished: t }) {
		if (!e) {
			t === !0 && this.finishInputTranscription();
			return;
		}
		let n = t != null;
		this.inputTranscriptionBuffer !== `` && (this.inputTranscriptionBoundary === `interrupted` || this.inputTranscriptionBoundary === `turn-complete` && !n) && this.finishInputTranscription(), this.inputTranscriptionBoundary = `none`, this.inputTranscriptionBuffer += e;
		let r = {
			itemId: `google-input-${this.inputTranscriptionCounter}`,
			transcript: this.inputTranscriptionBuffer
		};
		return t === !0 && this.finishInputTranscription(), r;
	}
	finishInputTranscription() {
		this.inputTranscriptionBuffer !== `` && (this.inputTranscriptionCounter++, this.inputTranscriptionBuffer = ``);
	}
	parseServerEvent(e) {
		let t = this.parseEvent(e), n = Rr(e.usageMetadata);
		if (n == null) return t;
		let r = Array.isArray(t) ? t : [t];
		if (r.some((e) => e.type === `response-done`)) {
			let e = r.map((e) => e.type === `response-done` ? {
				...e,
				usage: n
			} : e);
			return Array.isArray(t) ? e : e[0];
		}
		let i = {
			type: `custom`,
			rawType: `usageMetadata`,
			usage: n,
			raw: e
		};
		return r.length === 1 && r[0].type === `custom` && r[0].rawType === `usageMetadata` ? i : [...r, i];
	}
	parseEvent(e) {
		let t = e;
		if (t.setupComplete != null) return {
			type: `session-created`,
			raw: e
		};
		if (t.toolCall != null) return this.beginTurnIfClosed(), (t.toolCall.functionCalls ?? []).flatMap((t) => {
			let n = JSON.stringify(t.args ?? {});
			return [{
				type: `function-call-arguments-delta`,
				responseId: this.responseId,
				itemId: this.itemId,
				callId: t.id,
				delta: n,
				raw: e
			}, {
				type: `function-call-arguments-done`,
				responseId: this.responseId,
				itemId: this.itemId,
				callId: t.id,
				name: t.name,
				arguments: n,
				raw: e
			}];
		});
		if (t.toolCallCancellation != null) return {
			type: `custom`,
			rawType: `toolCallCancellation`,
			raw: e
		};
		if (t.goAway != null) return {
			type: `custom`,
			rawType: `goAway`,
			raw: e
		};
		if (t.sessionResumptionUpdate != null) return {
			type: `custom`,
			rawType: `sessionResumptionUpdate`,
			raw: e
		};
		if (t.serverContent != null) return this.parseServerContent(t.serverContent, e);
		if (t.inputTranscription != null) {
			let n = this.accumulateInputTranscription(t.inputTranscription);
			if (n != null) return {
				type: `input-transcription-completed`,
				...n,
				raw: e
			};
		}
		return {
			type: `custom`,
			rawType: String(Object.keys(t)[0]),
			raw: e
		};
	}
	parseServerContent(e, t) {
		let n = [];
		if (e.interrupted && (this.inputTranscriptionBoundary = `interrupted`, this.preserveInputTranscriptionAcrossTurnComplete = !0, this.turnClosed = !0, n.push({
			type: `speech-started`,
			raw: t
		})), e.modelTurn?.parts) {
			this.beginTurnIfClosed();
			for (let r of e.modelTurn.parts) r.inlineData?.data && (this.hasAudio = !0, n.push({
				type: `audio-delta`,
				responseId: this.responseId,
				itemId: this.itemId,
				delta: r.inlineData.data,
				raw: t
			})), r.text && (this.hasText = !0, n.push({
				type: `text-delta`,
				responseId: this.responseId,
				itemId: this.itemId,
				delta: r.text,
				raw: t
			}));
		}
		if (e.outputTranscription?.text && (this.hasTranscript = !0, n.push({
			type: `audio-transcript-delta`,
			responseId: this.responseId,
			itemId: this.itemId,
			delta: e.outputTranscription.text,
			raw: t
		})), e.inputTranscription != null) {
			let r = this.accumulateInputTranscription(e.inputTranscription);
			r != null && n.push({
				type: `input-transcription-completed`,
				...r,
				raw: t
			});
		}
		return e.generationComplete && n.push({
			type: `custom`,
			rawType: `generationComplete`,
			raw: t
		}), e.interactionStatus != null && n.push({
			type: `custom`,
			rawType: `interactionStatus`,
			raw: t
		}), e.waitingForInput && n.push({
			type: `custom`,
			rawType: `waitingForInput`,
			raw: t
		}), e.turnComplete && (this.hasAudio && n.push({
			type: `audio-done`,
			responseId: this.responseId,
			itemId: this.itemId,
			raw: t
		}), this.hasText && n.push({
			type: `text-done`,
			responseId: this.responseId,
			itemId: this.itemId,
			raw: t
		}), this.hasTranscript && n.push({
			type: `audio-transcript-done`,
			responseId: this.responseId,
			itemId: this.itemId,
			raw: t
		}), n.push({
			type: `response-done`,
			responseId: this.responseId,
			status: `completed`,
			raw: t
		}), this.turnClosed = !0, this.preserveInputTranscriptionAcrossTurnComplete ? this.preserveInputTranscriptionAcrossTurnComplete = !1 : this.inputTranscriptionBoundary !== `interrupted` && (this.inputTranscriptionBoundary = `turn-complete`)), n.length === 0 ? {
			type: `custom`,
			rawType: `serverContent`,
			raw: t
		} : n.length === 1 ? n[0] : n;
	}
	serializeClientEvent(e, t) {
		switch (e.type) {
			case `session-update`: return e.config.inputAudioFormat?.rate != null && (this.inputAudioRate = e.config.inputAudioFormat.rate), { setup: Wr(e.config, t) };
			case `input-audio-append`: return { realtimeInput: { audio: {
				data: e.audio,
				mimeType: `audio/pcm;rate=${this.inputAudioRate}`
			} } };
			case `input-audio-commit`: return { realtimeInput: { audioStreamEnd: !0 } };
			case `input-audio-clear`:
			case `response-create`:
			case `response-cancel`:
			case `conversation-item-truncate`: return null;
			case `conversation-item-create`: {
				let t = e.item;
				switch (t.type) {
					case `text-message`: return { realtimeInput: { text: t.text } };
					case `function-call-output`: return Hr(t);
					case `audio-message`: return null;
				}
				break;
			}
		}
		return null;
	}
};
function Rr(e) {
	if (e == null) return;
	let t = zr(e.promptTokensDetails), n = zr(e.responseTokensDetails);
	return Br({
		inputTokens: e.promptTokenCount == null ? void 0 : e.promptTokenCount + (e.toolUsePromptTokenCount ?? 0),
		outputTokens: e.responseTokenCount == null ? void 0 : e.responseTokenCount + (e.thoughtsTokenCount ?? 0),
		cachedInputTokens: e.cachedContentTokenCount,
		inputTextTokens: t.text,
		inputAudioTokens: t.audio,
		outputTextTokens: n.text,
		outputAudioTokens: n.audio
	});
}
function zr(e) {
	if (e == null) return {};
	let t = {};
	for (let n of e) {
		let e = n.tokenCount;
		if (e == null) continue;
		let r = n.modality?.toUpperCase();
		r === `AUDIO` ? t.audio = (t.audio ?? 0) + e : r === `TEXT` && (t.text = (t.text ?? 0) + e);
	}
	return t;
}
function Br(e) {
	let t = {};
	for (let [n, r] of Object.entries(e)) r != null && (t[n] = r);
	return Object.keys(t).length > 0 ? t : void 0;
}
function Vr(e) {
	return typeof e == `object` && e && !Array.isArray(e) ? e : { output: e };
}
async function Hr(e) {
	let t = await Ar$1({ text: e.output }), n = t.success ? Vr(t.value) : { output: e.output };
	return { toolResponse: { functionResponses: [{
		id: e.callId,
		name: e.name,
		response: n
	}] } };
}
function Ur(e) {
	let t = e.split(`/`).at(-1)?.toLowerCase() ?? ``;
	return /^gemini-\d+\.\d+-live\b.*thinking/.test(t);
}
function Wr(e, t) {
	let n = { model: Y(t) }, { google: r, ...i } = e?.providerOptions ?? {}, a = sn$1(r) ? r : void 0, o = {};
	o.responseModalities = e?.outputModalities == null ? [`AUDIO`] : e.outputModalities.map((e) => e.toUpperCase()), e?.voice != null && (o.speechConfig = { voiceConfig: { prebuiltVoiceConfig: { voiceName: e.voice } } }), n.generationConfig = o, e?.instructions != null && (n.systemInstruction = { parts: [{ text: e.instructions }] }), e?.tools != null && e.tools.length > 0 && (n.tools = [{ functionDeclarations: e.tools.map((e) => ({
		name: e.name,
		description: e.description,
		parametersJsonSchema: e.parameters,
		...a?.defaultToolBehavior == null ? {} : { behavior: a.defaultToolBehavior }
	})) }]), e?.inputAudioTranscription != null && (n.inputAudioTranscription = {}), e?.outputAudioTranscription != null && (n.outputAudioTranscription = {});
	let s = i.generationConfig, c = a?.thinkingConfig ?? (sn$1(s) && sn$1(s.thinkingConfig) ? s.thinkingConfig : void 0), l = Ur(t) && c?.thinkingLevel == null && c?.thinkingBudget == null ? {
		...c,
		thinkingLevel: `low`
	} : a?.thinkingConfig, u = () => {
		if (l == null) return;
		let e = sn$1(n.generationConfig) ? n.generationConfig : o;
		n.generationConfig = {
			...e,
			thinkingConfig: l
		};
	};
	return e?.providerOptions == null ? (u(), n) : (Object.assign(n, i), a?.translationConfig != null && (n.generationConfig = {
		...sn$1(n.generationConfig) ? n.generationConfig : o,
		translationConfig: a.translationConfig
	}), u(), n);
}
function Gr(e) {
	let t = Fr(e);
	return t.pathname = `${t.pathname.replace(/\/$/, ``)}/v1alpha/auth_tokens`, t.toString();
}
function Kr(e) {
	return Ir(e, `google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained`).toString();
}
function qr(e) {
	let t = Fr(e);
	return t.protocol = t.protocol === `https:` ? `wss:` : `ws:`, t.pathname = `${t.pathname.replace(/\/$/, ``)}/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent`, t.toString();
}
var Jr = class {
	constructor(e, t) {
		this.specificationVersion = `v4`, this.capabilities = {
			conversation: `turn-based`,
			transports: [`websocket`],
			connections: [`client-secret-websocket`, `server-websocket`]
		}, this.mapper = new Lr(), this.modelId = e, this.provider = t.provider, this.config = t;
	}
	async doCreateClientSecret(e) {
		let t = this.config.fetch ?? fetch, n = (await qr$1(this.config.headers))[`x-goog-api-key`];
		if (!n) throw Error(`Google Generative AI API key is required for realtime token creation.`);
		let r = Date.now(), i = (e.expiresAfterSeconds ?? 60) * 1e3, a = new Date(r + i).toISOString(), o = new Date(r + i + 18e5).toISOString(), s = Wr(e.sessionConfig, this.modelId), c = await t(`${Gr(this.config.baseURL)}?key=${encodeURIComponent(n)}`, {
			method: `POST`,
			headers: { "Content-Type": `application/json` },
			body: JSON.stringify({
				uses: 0,
				expireTime: o,
				newSessionExpireTime: a,
				bidiGenerateContentSetup: s
			})
		});
		if (!c.ok) {
			let e = await c.text();
			throw Error(`Google realtime auth token request failed: ${c.status} ${e}`);
		}
		let l = await c.json();
		return {
			token: l.name,
			url: Kr(this.config.baseURL),
			expiresAt: l.expireTime ? Math.floor(new Date(l.expireTime).getTime() / 1e3) : void 0
		};
	}
	getWebSocketConfig(e) {
		return { url: `${e.url}?access_token=${encodeURIComponent(e.token)}` };
	}
	getServerWebSocketConfig(e) {
		return this.assertConversationIntent(e), Jr$1(this.config.headers, (e) => ({
			url: qr(this.config.baseURL),
			headers: He$1(e)
		}));
	}
	assertConversationIntent(e) {
		if (e?.intent != null && e.intent !== `conversation`) throw Error(`Google realtime does not support the '${e.intent}' session intent.`);
	}
	parseServerEvent(e) {
		return this.mapper.parseServerEvent(e);
	}
	createServerEventParser() {
		let e = new Lr();
		return (t) => e.parseServerEvent(t);
	}
	serializeClientEvent(e, t) {
		return this.assertConversationIntent(t), this.mapper.serializeClientEvent(e, this.modelId);
	}
	buildSessionConfig(e, t) {
		return this.assertConversationIntent(t), Wr(e, this.modelId);
	}
};
const Yr = br$1(() => Or$1(Fc.object({
	languageCodes: Fc.array(Fc.string()).optional(),
	customVocabulary: Fc.array(Fc.string()).optional(),
	wordTimestamp: Fc.boolean().optional(),
	diarization: Fc.boolean().optional(),
	mode: Fc.enum([`SMART`, `VERBATIM`]).optional()
})));
function Xr(e, t) {
	let n = Ir(e, `google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent`);
	return n.searchParams.set(`key`, t), n;
}
function Zr(e) {
	return e.includes(`-live`);
}
var Qr = class e {
	static [u$1](e) {
		return yi$1({
			modelId: e.modelId,
			config: e.config
		});
	}
	static [d](t) {
		return new e(t.modelId, t.config);
	}
	get provider() {
		return this.config.provider;
	}
	constructor(e, t) {
		this.modelId = e, this.config = t, this.specificationVersion = `v4`;
	}
	async parseOptions(e) {
		return Mr$1({
			provider: `google`,
			providerOptions: e,
			schema: Yr
		});
	}
	async doGenerate(e) {
		if (Zr(this.modelId)) throw new T({
			argument: `modelId`,
			message: `Model '${this.modelId}' only supports streaming transcription. Use experimental_streamTranscribe, or a unary model such as 'gemini-3.5-transcribe'.`
		});
		let t = this.config._internal?.currentDate?.() ?? /* @__PURE__ */ new Date(), n = [], r = ti(await this.parseOptions(e.providerOptions)), i = {
			model: this.modelId,
			input: [{
				type: `audio`,
				data: at$1(e.audio),
				mime_type: e.mediaType
			}],
			...r == null ? {} : { generation_config: { transcription_config: r } }
		}, { value: a, responseHeaders: o, rawValue: s } = await zr$1({
			url: `${this.config.baseURL}/interactions`,
			headers: Ve$1(this.config.headers ? await qr$1(this.config.headers) : void 0, e.headers),
			body: i,
			failedResponseHandler: J,
			successfulResponseHandler: ui$1(ai),
			abortSignal: e.abortSignal,
			fetch: this.config.fetch
		}), c = ``, u = [];
		for (let e of a.steps ?? []) for (let t of e.content ?? []) if (t.type === `text` && t.text != null) {
			c += t.text;
			for (let e of t.annotations ?? []) {
				if (e.type !== `word_info`) continue;
				let t = ni(e.start_offset), n = ni(e.end_offset);
				e.text != null && t != null && n != null && u.push({
					text: e.text,
					startSecond: t,
					endSecond: n
				});
			}
		}
		return {
			text: c,
			segments: u,
			language: void 0,
			durationInSeconds: void 0,
			warnings: n,
			...a.usage != null && { usage: a.usage },
			response: {
				timestamp: t,
				modelId: this.modelId,
				headers: o,
				body: s
			},
			...a.usage == null ? {} : { providerMetadata: { google: { usage: a.usage } } }
		};
	}
	async doStream(e) {
		if (!Zr(this.modelId)) throw new T({
			argument: `modelId`,
			message: `Model '${this.modelId}' does not support streaming transcription. Use a live model such as 'gemini-3.5-transcribe-live'.`
		});
		let t = this.config._internal?.currentDate?.() ?? /* @__PURE__ */ new Date(), n = [], r = await this.parseOptions(e.providerOptions);
		ri(e.inputAudioFormat);
		let i = Ve$1(this.config.headers ? await qr$1(this.config.headers) : void 0, e.headers), a;
		for (let [e, t] of Object.entries(i)) e.toLowerCase() === `x-goog-api-key` && t != null && (a = t);
		if (a == null) throw Error(`Google Generative AI API key is required for streaming transcription.`);
		let o = Object.fromEntries(Object.entries(i).filter(([e]) => e.toLowerCase() !== `x-goog-api-key`)), s = {
			model: Y(this.modelId),
			inputAudioTranscription: ei(r) ?? {}
		};
		return {
			request: { body: s },
			response: {
				timestamp: t,
				modelId: this.modelId
			},
			stream: $r({
				webSocket: this.config.webSocket,
				url: Xr(this.config.baseURL, a),
				headers: o,
				setup: s,
				inputAudioRate: e.inputAudioFormat.rate ?? 16e3,
				finishGraceMs: this.config._internal?.finishGraceMs ?? 3e3,
				warnings: n,
				audio: e.audio,
				abortSignal: e.abortSignal,
				includeRawChunks: e.includeRawChunks
			})
		};
	}
};
function $r({ webSocket: e, url: t, headers: n, setup: r, inputAudioRate: i, finishGraceMs: o, warnings: s, audio: c, abortSignal: l, includeRawChunks: u }) {
	let d = !1, f = () => {};
	return new ReadableStream({
		start: (p) => {
			let m, h, g, _ = new Promise((e) => {
				g = e;
			}), v = 0, y = ``, b = ``, x = ``, S, C = !1, w, T, E = () => `google-segment-${v}`, D = () => {
				T != null && (clearTimeout(T), T = void 0);
			}, O = () => {
				!d && C && (D(), T = setTimeout(() => {
					T = void 0, j();
				}, o));
			};
			f = (e) => {
				D(), m == null ? c.cancel().catch(() => {}) : m.cancel().catch(() => {}), h?.close(e);
			};
			let k = (e) => {
				d || (d = !0, f(), p.error(e));
			}, A = () => {
				if (y === ``) {
					if (x === ``) return;
					y = x;
				}
				x = ``, p.enqueue({
					type: `transcript-final`,
					id: E(),
					text: y
				}), b += b === `` ? y : ` ${y}`, y = ``, v++;
			}, j = () => {
				d || (A(), d = !0, p.enqueue({
					type: `finish`,
					text: b,
					segments: [],
					language: S,
					durationInSeconds: void 0,
					usage: w,
					...w == null ? {} : { providerMetadata: { google: { usageMetadata: w } } }
				}), p.close(), f(1e3));
			}, M = async (e) => {
				m = c.getReader();
				try {
					for (;;) {
						let { done: t, value: n } = await m.read();
						if (t || d) break;
						e.send(JSON.stringify({ realtimeInput: { audio: {
							data: at$1(n),
							mimeType: `audio/pcm;rate=${i}`
						} } })), await Ye$1(e);
					}
				} finally {
					m.releaseLock(), m = void 0;
				}
				d || (e.send(JSON.stringify({ realtimeInput: { audioStreamEnd: !0 } })), C = !0, O());
			};
			h = Xe$1({
				url: t,
				headers: n,
				webSocket: e,
				abortSignal: l,
				onAbort: k,
				onProcessingError: k,
				onOpen: (e) => {
					p.enqueue({
						type: `stream-start`,
						warnings: s
					}), e.send(JSON.stringify({ setup: r })), _.then(() => d ? void 0 : M(e)).catch(k);
				},
				onMessageText: async (e) => {
					if (d) return;
					let t = await Ar$1({ text: e });
					if (!t.success) return;
					let n = t.value;
					if (u && p.enqueue({
						type: `raw`,
						rawValue: n
					}), n.setupComplete != null && g(), n.usageMetadata != null && (w = n.usageMetadata), n.error != null) {
						k(Error(n.error.message ?? `Google Live API error`));
						return;
					}
					let r = n.serverContent, i = r?.interimInputTranscription;
					i?.text && (O(), x = i.text, p.enqueue({
						type: `transcript-partial`,
						id: E(),
						text: i.text
					}));
					let a = r?.inputTranscription ?? n.inputTranscription;
					a != null && (a.languageCode != null && (S = a.languageCode), a.text && (O(), x = ``, y += a.text, p.enqueue({
						type: `transcript-delta`,
						id: E(),
						delta: a.text
					})), a.finished === !0 && A()), r?.turnComplete && A();
					let o = r?.interactionStatus;
					C && (o === `IDLE` || o === `REQUIRES_ACTION` || r?.turnComplete === !0 && o == null) && j();
				},
				onSocketError: () => {
					k(Error(`Google Live transcription error`));
				},
				onClose: ({ code: e, reason: t }) => {
					d || (C ? j() : k(Error(`Google Live transcription WebSocket closed unexpectedly before finishing (code ${e ?? `unknown`}${t ? `, reason: ${t}` : ``}).`)));
				}
			});
		},
		cancel: () => {
			d || (d = !0, f());
		}
	});
}
function ei(e) {
	if (e == null) return;
	let t = {};
	return e.languageCodes != null && (t.languageCodes = e.languageCodes), e.customVocabulary != null && (t.customVocabulary = e.customVocabulary), e.wordTimestamp != null && (t.wordTimestamp = e.wordTimestamp), e.diarization != null && (t.diarization = e.diarization), e.mode != null && (t.mode = e.mode), Object.keys(t).length > 0 ? t : void 0;
}
function ti(e) {
	if (e == null) return;
	let t = {};
	return e.languageCodes != null && (t.language_codes = e.languageCodes), e.customVocabulary != null && (t.custom_vocabulary = e.customVocabulary), (e.mode != null || e.diarization === !0 || e.wordTimestamp === !0) && (t.mode = {
		type: (e.mode ?? `VERBATIM`).toLowerCase(),
		...e.diarization === !0 ? { diarization_mode: `speaker` } : {},
		...e.wordTimestamp === !0 ? { timestamp_granularities: [`word`] } : {}
	}), Object.keys(t).length > 0 ? t : void 0;
}
function ni(e) {
	if (e == null) return;
	let t = Number.parseFloat(e);
	return Number.isFinite(t) ? t : void 0;
}
function ri(e) {
	if (e.type !== `audio/pcm` || e.rate != null && e.rate !== 16e3) throw new T({
		argument: `inputAudioFormat`,
		message: `The Gemini Live transcription API only supports 16kHz 16-bit PCM input audio.`
	});
}
const ii = () => Fc.object({
	type: Fc.string().nullish(),
	text: Fc.string().nullish(),
	speaker: Fc.string().nullish(),
	start_offset: Fc.string().nullish(),
	end_offset: Fc.string().nullish()
});
const ai = br$1(() => Or$1(Fc.object({
	status: Fc.string().nullish(),
	steps: Fc.array(Fc.object({
		type: Fc.string().nullish(),
		content: Fc.array(Fc.object({
			type: Fc.string().nullish(),
			text: Fc.string().nullish(),
			annotations: Fc.array(ii()).nullish()
		})).nullish()
	})).nullish(),
	usage: Fc.record(Fc.string(), Fc.json()).nullish()
})));
const oi = br$1(() => Or$1(Fc.object({ echoTargetLanguage: Fc.boolean().optional() })));
function si(e, t) {
	let n = Ir(e, `google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent`);
	return n.searchParams.set(`key`, t), n;
}
var ci = class e {
	static [u$1](e) {
		return yi$1({
			modelId: e.modelId,
			config: e.config
		});
	}
	static [d](t) {
		return new e(t.modelId, t.config);
	}
	get provider() {
		return this.config.provider;
	}
	constructor(e, t) {
		this.specificationVersion = `v4`, this.modelId = e, this.config = t;
	}
	async doStream(e) {
		if (e.targetLanguage == null) throw new T({
			argument: `targetLanguage`,
			message: `targetLanguage is required for translation model '${this.modelId}'.`
		});
		let t = this.config._internal?.currentDate?.() ?? /* @__PURE__ */ new Date(), n = await Mr$1({
			provider: `google`,
			providerOptions: e.providerOptions,
			schema: oi
		}), r = [];
		pi(e.inputAudioFormat), e.sourceLanguage != null && r.push({
			type: `unsupported`,
			feature: `sourceLanguage`,
			details: `The Gemini Live translation API auto-detects the source language and does not accept a source language.`
		}), e.outputAudioFormat != null && r.push({
			type: `unsupported`,
			feature: `outputAudioFormat`,
			details: `The Gemini Live API always outputs 24kHz 16-bit PCM audio and does not accept an output audio format.`
		});
		let i = Ve$1(await qr$1(this.config.headers), e.headers), a;
		for (let [e, t] of Object.entries(i)) e.toLowerCase() === `x-goog-api-key` && t != null && (a = t);
		if (a == null) throw Error(`Google Generative AI API key is required for streaming translation.`);
		let o = Object.fromEntries(Object.entries(i).filter(([e]) => e.toLowerCase() !== `x-goog-api-key`)), s = fi({
			modelId: this.modelId,
			targetLanguage: e.targetLanguage,
			providerOptions: n
		});
		return {
			request: { body: s },
			response: {
				timestamp: t,
				modelId: this.modelId
			},
			stream: li({
				webSocket: this.config.webSocket,
				url: si(this.config.baseURL, a),
				headers: o,
				setup: s,
				inputAudioRate: e.inputAudioFormat.rate ?? 16e3,
				finishGraceMs: this.config._internal?.finishGraceMs ?? 1e3,
				warnings: r,
				audio: e.audio,
				abortSignal: e.abortSignal,
				includeRawChunks: e.includeRawChunks
			})
		};
	}
};
function li({ webSocket: e, url: t, headers: n, setup: r, inputAudioRate: i, finishGraceMs: o, warnings: s, audio: c, abortSignal: l, includeRawChunks: u }) {
	let d = !1, f = () => {};
	return new ReadableStream({
		start: (p) => {
			let m, h, g, _ = new Promise((e) => {
				g = e;
			}), v = 0, y = ``, b = ``, x = ``, S = ``, C = !1, w, T = !1, E = !1, D = 0, O, k = () => `google-item-${v}`, A = () => {
				O != null && (clearTimeout(O), O = void 0);
			}, j = () => {
				d || O != null || (O = setTimeout(() => {
					O = void 0, F();
				}, o));
			}, M = () => {
				T = !0, D = 0, A();
			};
			f = (e) => {
				A(), m == null ? c.cancel().catch(() => {}) : m.cancel().catch(() => {}), h?.close(e);
			};
			let P = (e) => {
				d || (d = !0, f(), p.error(e));
			}, F = () => {
				d || ((b !== `` || S !== ``) && I(), d = !0, p.enqueue({
					type: `finish`,
					sourceText: y,
					outputText: x,
					usage: w
				}), p.close(), f(1e3));
			}, I = () => {
				b !== `` && (p.enqueue({
					type: `source-transcript-final`,
					id: k(),
					text: b
				}), y += b, b = ``), S !== `` && (p.enqueue({
					type: `output-text-final`,
					id: k(),
					text: S
				}), x += S, S = ``), v++;
			}, ee = async (e) => {
				m = c.getReader();
				try {
					for (;;) {
						let { done: t, value: n } = await m.read();
						if (t || d) break;
						e.send(JSON.stringify({ realtimeInput: { audio: {
							data: at$1(n),
							mimeType: `audio/pcm;rate=${i}`
						} } })), await Ye$1(e);
					}
				} finally {
					m.releaseLock(), m = void 0;
				}
				d || (e.send(JSON.stringify({ realtimeInput: { audioStreamEnd: !0 } })), C = !0, E && !T && j());
			};
			h = Xe$1({
				url: t,
				headers: n,
				webSocket: e,
				abortSignal: l,
				onAbort: P,
				onProcessingError: P,
				onOpen: (e) => {
					p.enqueue({
						type: `stream-start`,
						warnings: s
					}), e.send(JSON.stringify({ setup: r })), _.then(() => d ? void 0 : ee(e)).catch(P);
				},
				onMessageText: async (e) => {
					if (d) return;
					let t = await Ar$1({ text: e });
					if (!t.success) return;
					let n = t.value;
					if (u && p.enqueue({
						type: `raw`,
						rawValue: n
					}), n.setupComplete != null && g(), n.usageMetadata != null && (w = ui(w, n.usageMetadata)), n.error != null) {
						P(Error(n.error.message ?? `Google Live API error`));
						return;
					}
					let r = n.serverContent?.inputTranscription?.text ?? n.inputTranscription?.text;
					r && (M(), b += r, p.enqueue({
						type: `source-transcript-delta`,
						id: k(),
						delta: r
					}));
					let i = n.serverContent;
					if (i != null) {
						for (let e of i.modelTurn?.parts ?? []) if (e.inlineData?.data) {
							p.enqueue({
								type: `audio`,
								id: k(),
								audio: e.inlineData.data
							});
							let t = di(e.inlineData.data);
							if (C && t != null) {
								if (D += t, D >= o) {
									F();
									return;
								}
							} else M();
						}
						i.outputTranscription?.text && (M(), S += i.outputTranscription.text, p.enqueue({
							type: `output-text-delta`,
							id: k(),
							delta: i.outputTranscription.text
						})), i.turnComplete && (I(), T = !1, E = !0, C && j());
					}
				},
				onSocketError: () => {
					P(Error(`Google Live translation error`));
				},
				onClose: ({ code: e, reason: t }) => {
					d || (O == null ? P(Error(`Google Live translation WebSocket closed unexpectedly before finishing (code ${e ?? `unknown`}${t ? `, reason: ${t}` : ``}).`)) : F());
				}
			});
		},
		cancel: () => {
			d || (d = !0, f());
		}
	});
}
function ui(e, t) {
	let n = e?.inputAudioTokens, r = e?.outputAudioTokens;
	for (let e of t.promptTokensDetails ?? []) e.modality === `AUDIO` && e.tokenCount != null && (n = (n ?? 0) + e.tokenCount);
	for (let e of t.responseTokensDetails ?? []) e.modality === `AUDIO` && e.tokenCount != null && (r = (r ?? 0) + e.tokenCount);
	return n == null && r == null ? e : {
		...e,
		...n == null ? {} : { inputAudioTokens: n },
		...r == null ? {} : { outputAudioTokens: r }
	};
}
function di(e) {
	let t;
	try {
		t = et$1(e);
	} catch {
		return;
	}
	if (t.byteLength < 2) return;
	let n = new DataView(t.buffer, t.byteOffset, t.byteLength), r = Math.floor(t.byteLength / 2);
	for (let e = 0; e < r; e++) if (Math.abs(n.getInt16(e * 2, !0)) > 128) return;
	return r / 24e3 * 1e3;
}
function fi({ modelId: e, targetLanguage: t, providerOptions: n }) {
	return {
		model: Y(e),
		generationConfig: {
			responseModalities: [`AUDIO`],
			translationConfig: {
				targetLanguageCode: t,
				...n?.echoTargetLanguage == null ? {} : { echoTargetLanguage: n.echoTargetLanguage }
			}
		},
		inputAudioTranscription: {},
		outputAudioTranscription: {}
	};
}
function pi(e) {
	if (e.type !== `audio/pcm` || e.rate != null && e.rate !== 16e3) throw new T({
		argument: `inputAudioFormat`,
		message: `The Gemini Live translation API only supports 16kHz 16-bit PCM input audio.`
	});
}
const mi = /^https:\/\/generativelanguage\.googleapis\.com\/v1beta\/files\/.*$/;
const hi = [
	`text/html`,
	`text/css`,
	`text/plain`,
	`text/xml`,
	`text/csv`,
	`text/rtf`,
	`text/javascript`,
	`application/json`,
	`application/pdf`,
	`image/bmp`,
	`image/jpeg`,
	`image/png`,
	`image/webp`,
	`video/mp4`,
	`video/mpeg`,
	`video/quicktime`,
	`video/avi`,
	`video/x-flv`,
	`video/mpg`,
	`video/webm`,
	`video/wmv`,
	`video/3gpp`
];
const gi = /^https:\/\/.*$/;
function _i(e) {
	return /(^|\/)gemini-/.test(e) && !/(^|\/)gemini-2\.0/.test(e);
}
function vi(e = {}) {
	let t = Ti(e.baseURL) ?? `https://generativelanguage.googleapis.com/v1beta`, n = e.name ?? `google.generative-ai`, r = () => Jr$1(e.apiKey, (t) => L({
		"x-goog-api-key": un$1({
			apiKey: t,
			environmentVariableName: `GOOGLE_GENERATIVE_AI_API_KEY`,
			description: `Google Generative AI`
		}),
		...e.headers
	}, `ai-sdk-google/4.0.120`)), i = (e, n = e == null || _i(e)) => ({
		"*": [
			mi,
			RegExp(`^${t}/files/.*$`),
			RegExp(`^https://(?:www\\.)?youtube\\.com/watch\\?v=[\\w-]+(?:&[\\w=&.-]*)?$`),
			RegExp(`^https://youtu\\.be/[\\w-]+(?:\\?[\\w=&.-]*)?$`)
		],
		...n ? Object.fromEntries(hi.map((e) => [e, [gi]])) : {}
	}), a = {
		provider: n,
		baseURL: t,
		headers: r,
		generateId: e.generateId ?? nn$1,
		fetch: e.fetch
	}, s = (e) => new Et(e, {
		...a,
		supportedUrls: () => i(e)
	}), c = () => new nn({
		provider: `${n.replace(/\.generative-ai$/, ``)}.batch`,
		maxLineBytes: e.batchResultDownloads?.maxLineBytes,
		config: a,
		supportedUrls: i(void 0, !1)
	}), l = (i) => new Te(i, {
		provider: n,
		baseURL: t,
		headers: r,
		fetch: e.fetch
	}), u = (i, a = {}) => new gn(i, a, {
		provider: n,
		baseURL: t,
		headers: r,
		fetch: e.fetch
	}), d = () => new _n({
		provider: n,
		baseURL: t,
		headers: r,
		fetch: e.fetch
	}), f = (i) => new kn(i, {
		provider: n,
		baseURL: t,
		headers: r,
		fetch: e.fetch,
		generateId: e.generateId ?? nn$1
	}), p = (i) => new Jr(i, {
		provider: `${n}.realtime`,
		baseURL: t,
		headers: r,
		fetch: e.fetch
	}), m = (i) => new ci(i, {
		provider: `${n}.speech-translation`,
		baseURL: t,
		headers: r,
		webSocket: e.webSocket
	}), g = (i) => new Ln(i, {
		provider: `${n}.speech`,
		baseURL: t,
		headers: r,
		fetch: e.fetch
	}), _ = (i) => new Qr(i, {
		provider: `${n}.transcription`,
		baseURL: t,
		headers: r,
		fetch: e.fetch,
		webSocket: e.webSocket
	}), v = Object.assign((e) => p(e), { getToken: async (e) => {
		let t = await p(e.model).doCreateClientSecret({
			sessionConfig: e.sessionConfig,
			expiresAfterSeconds: e.expiresAfterSeconds
		});
		return {
			token: t.token,
			url: t.url,
			expiresAt: t.expiresAt
		};
	} }), y = (i) => new Pr(i, {
		provider: `${n}.interactions`,
		baseURL: t,
		headers: r,
		generateId: e.generateId ?? nn$1,
		fetch: e.fetch
	}), b = function(e) {
		if (new.target) throw Error(`The Google Generative AI model function cannot be called with the new keyword.`);
		return s(e);
	};
	return b.specificationVersion = `v4`, b.languageModel = s, b.chat = s, b.generativeAI = s, b.decisionModel = (i) => new be(i, {
		provider: `${n.replace(/\.generative-ai$/, ``)}.decision`,
		baseURL: t,
		headers: r,
		fetch: e.fetch
	}), b.evaluationModel = b.decisionModel, b.extractionModel = (e) => new ze$1({
		model: s(e),
		provider: `${n.replace(/\.generative-ai$/, ``)}.extraction`
	}), b.experimental_batch = c, b.embedding = l, b.embeddingModel = l, b.textEmbedding = l, b.textEmbeddingModel = l, b.image = u, b.imageModel = u, b.video = f, b.videoModel = f, b.experimental_realtime = v, b.files = d, b.speech = g, b.speechModel = g, b.transcription = _, b.transcriptionModel = _, b.translation = m, b.speechTranslationModel = m, b.interactions = y, b.tools = mn, b;
}
const yi = vi();
export { Jr, Qr, ci, vi, yi };
