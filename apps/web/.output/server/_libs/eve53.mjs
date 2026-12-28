import { $t as $t$1, A, Ar as Ar$1, Br as Br$1, Ci as Ci$1, Cn as Cn$1, Di as Di$1, E, Ee, Ei as Ei$1, Gr as Gr$1, He as He$1, Jr as Jr$1, Ke as Ke$1, Kr as Kr$1, L, Lr as Lr$1, Mr as Mr$1, Mt as Mt$1, Nr as Nr$1, Nt as Nt$1, Or as Or$1, Pe as Pe$1, Q as Q$1, Qt as Qt$1, T, Ti as Ti$1, Ve as Ve$1, Vr as Vr$1, Wr as Wr$1, X as X$1, Xe as Xe$1, Xr as Xr$1, Y, Ye as Ye$1, Yr as Yr$1, Ze as Ze$1, _n as _n$1, ae, an as an$1, at as at$1, br as br$1, bt as bt$1, ci as ci$1, ct as ct$1, di as di$1, dn as dn$1, dt as dt$1, et as et$1, j, jt as jt$1, kr as kr$1, li as li$1, lt as lt$1, m, mi as mi$1, mn as mn$1, nn as nn$1, on as on$1, ot as ot$1, pi as pi$1, pn as pn$1, pt as pt$1, qr as qr$1, sn as sn$1, tn as tn$1, ui as ui$1, un as un$1, ut as ut$1, vn as vn$1, wi as wi$1, yi as yi$1, zr as zr$1 } from "./eve48.mjs";
import { d, u, ze as ze$1 } from "./eve49.mjs";
import { Fc } from "./eve21.mjs";
function De(e) {
	if (e.provider == null) throw Error(`OpenAI model is missing provider after workflow deserialization.`);
	return {
		...e,
		provider: e.provider,
		url: typeof e.url == `function` ? e.url : ({ path: t }) => {
			if (e.baseURL == null) throw Error(`OpenAI model is missing baseURL after workflow deserialization.`);
			return `${e.baseURL}${t}`;
		},
		headers: typeof e.headers == `function` ? e.headers : e.headers == null ? void 0 : () => e.headers
	};
}
const Oe = () => Fc.object({ error: Fc.object({
	message: Fc.string(),
	type: Fc.string().nullish(),
	param: Fc.any().nullish(),
	code: Fc.union([Fc.string(), Fc.number()]).nullish()
}) });
const ke = br$1(() => Or$1(Oe()));
const X = ci$1({
	errorSchema: ke,
	errorToMessage: (e) => e.error.message
});
const Ae = br$1(() => Or$1(Fc.object({
	safetyIdentifier: Fc.string().max(128).optional(),
	promptCacheKey: Fc.string().optional()
})));
const je = () => Fc.number().min(0).max(1);
const Me = br$1(() => Or$1(Fc.object({
	model: Fc.string().nullish(),
	usage: Fc.object({
		input_tokens: Fc.number().nullish(),
		input_tokens_details: Fc.object({
			cached_tokens: Fc.number().nullish(),
			cache_write_tokens: Fc.number().nullish()
		}).nullish(),
		output_tokens: Fc.number().nullish(),
		output_tokens_details: Fc.object({ reasoning_tokens: Fc.number().nullish() }).nullish(),
		total_tokens: Fc.number().nullish()
	}).nullish(),
	answers: Fc.array(Fc.discriminatedUnion(`type`, [
		Fc.object({
			type: Fc.literal(`refusal`),
			name: Fc.string().nullable()
		}),
		Fc.object({
			type: Fc.literal(`predicate`),
			name: Fc.string(),
			probability: je()
		}),
		Fc.object({
			type: Fc.literal(`choice`),
			name: Fc.string(),
			choice: Fc.string(),
			confidence: je().nullish(),
			probabilities: Fc.array(Fc.object({
				value: Fc.string(),
				probability: je()
			}))
		}),
		Fc.object({
			type: Fc.literal(`score`),
			name: Fc.string(),
			score: Fc.number(),
			confidence: je().nullish(),
			probabilities: Fc.array(Fc.object({
				value: Fc.number().int().nonnegative(),
				probability: je()
			}))
		})
	]))
})));
var Ne = class e {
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
	static [u](e) {
		return yi$1({
			modelId: e.modelId,
			config: e.config
		});
	}
	static [d](t) {
		return new e(t.modelId, De(t.config));
	}
	doEvaluate(e) {
		return this.doDecide(e);
	}
	async doDecide({ state: e, questions: t, maxOutputTokens: n, reasoning: r, headers: i, abortSignal: a, providerOptions: o }) {
		let s = await Mr$1({
			provider: `openai`,
			providerOptions: o,
			schema: Ae
		}), { value: c, rawValue: l, responseHeaders: u } = await zr$1({
			url: this.config.url({
				path: `/decisions`,
				modelId: this.modelId
			}),
			headers: Ve$1(await qr$1(this.config.headers), i),
			body: {
				model: this.modelId,
				safety_identifier: s?.safetyIdentifier,
				prompt_cache_key: s?.promptCacheKey,
				input: [{
					role: `user`,
					content: e.map((e) => {
						if (e.type === `text`) return {
							type: `input_text`,
							text: e.text
						};
						if (e.type === `json`) return Ie(e.value) ? {
							type: `input_json`,
							data: e.value
						} : {
							type: `input_text`,
							text: JSON.stringify(e.value)
						};
						if (e.data.type !== `data`) throw new A({ functionality: `OpenAI decision file input: ${e.mediaType} (${e.data.type})` });
						let t = Nt$1(e.mediaType) ? e.mediaType : jt$1({
							data: e.data.data,
							topLevelType: `image`
						});
						if (![
							`image/png`,
							`image/jpeg`,
							`image/webp`,
							`image/gif`
						].includes(t ?? ``)) throw new A({ functionality: `OpenAI decision image media type: ${e.mediaType}` });
						let n = e.providerOptions?.openai?.imageDetail;
						return {
							type: `input_image`,
							image_url: `data:${t};base64,${typeof e.data.data == `string` ? e.data.data : j(e.data.data)}`,
							...n != null && { detail: n }
						};
					})
				}],
				questions: Object.entries(t).map(([e, t]) => {
					let n = t.instructions == null ? t.instructions : Fe(t.instructions);
					switch (t.type) {
						case `boolean`: return {
							type: `predicate`,
							name: e,
							instructions: [
								n,
								t.criteria?.true == null ? void 0 : `Criteria for true:\n${Fe(t.criteria.true)}`,
								t.criteria?.false == null ? void 0 : `Criteria for false:\n${Fe(t.criteria.false)}`
							].filter((e) => e != null).join(`

`)
						};
						case `choice`: return {
							type: `choice`,
							name: e,
							instructions: n,
							choices: Object.entries(t.criteria).map(([e, t]) => ({
								value: e,
								...t == null ? {} : { description: Fe(t) }
							}))
						};
						case `score`: return {
							type: `score`,
							name: e,
							instructions: n,
							levels: t.criteria.map((e, t) => ({
								label: String(t),
								...e == null ? {} : { description: Fe(e) }
							}))
						};
					}
				})
			},
			abortSignal: a,
			fetch: this.config.fetch,
			failedResponseHandler: X,
			successfulResponseHandler: ui$1(Me)
		}), d = Object.fromEntries(c.answers.map((e) => {
			if (e.type === `refusal`) {
				if (e.name === null) throw new E({
					data: l,
					message: `OpenAI Decisions refused an unnamed question.`
				});
				return [e.name, { type: `refusal` }];
			}
			if (e.type === `predicate`) return [e.name, {
				type: `boolean`,
				probability: e.probability
			}];
			let t = Object.fromEntries(e.probabilities.map(({ value: e, probability: t }) => [e, t]));
			if (Object.keys(t).length !== e.probabilities.length) throw new E({
				data: l,
				message: `Decisions returned duplicate probability values.`
			});
			return [e.name, e.type === `choice` ? {
				type: `choice`,
				choice: e.choice,
				probabilities: t
			} : {
				type: `score`,
				score: e.score,
				probabilities: t
			}];
		})), f = c.answers.map((e) => e.name);
		if (f.length !== Object.keys(t).length || new Set(f).size !== f.length || f.some((e) => typeof e != `string` || !Object.prototype.hasOwnProperty.call(t, e))) throw new E({
			data: l,
			message: `Decisions must return exactly one answer for every question.`
		});
		return {
			answers: d,
			usage: c.usage == null ? void 0 : {
				inputTokens: c.usage.input_tokens ?? void 0,
				outputTokens: c.usage.output_tokens ?? void 0
			},
			rounding: {
				probabilityDecimals: 2,
				scoreDecimals: 2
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
				...Object.keys(o?.openai ?? {}).filter((e) => !Pe.has(e)).map((e) => ({
					type: `unsupported`,
					feature: `providerOptions.openai.${e}`
				}))
			],
			providerMetadata: { openai: {
				...c.usage == null ? {} : { usage: c.usage },
				confidence: Object.fromEntries(c.answers.flatMap((e) => (e.type === `choice` || e.type === `score`) && e.confidence != null ? [[e.name, e.confidence]] : []))
			} },
			response: {
				modelId: c.model ?? this.modelId,
				headers: u,
				body: l
			}
		};
	}
};
const Pe = /* @__PURE__ */ new Set([`safetyIdentifier`, `promptCacheKey`]);
function Fe(e) {
	return typeof e == `string` ? e : JSON.stringify(e);
}
function Ie(e) {
	return (Array.isArray(e) ? e.length > 0 && e.every(Re) : Re(e)) && Le(e);
}
function Le(e) {
	let t = 0, n = (e, r) => (t += 1, t > 1e4 ? !1 : typeof e != `object` || !e ? !0 : r > 32 ? !1 : (Array.isArray(e) ? e : Object.values(e)).every((e) => n(e, r + 1)));
	return n(e, 1) && new TextEncoder().encode(JSON.stringify(e)).length <= 262144;
}
function Re(e) {
	return typeof e == `object` && !!e && !Array.isArray(e);
}
const ze = { language: {
	conversation: { description: `OpenAI Conversation ID to continue.` },
	include: { description: `Extra fields to include in the response.` },
	includeWebSearchSources: { description: `Include web search action sources.` },
	instructions: { description: `Instructions for the model.` },
	logprobs: { description: `Return token log probabilities.` },
	maxToolCalls: { description: `Maximum number of built-in tool calls.` },
	metadata: { description: `Metadata to store with the generation.` },
	parallelToolCalls: { description: `Whether to use parallel tool calls.` },
	previousResponseId: { description: `Previous response ID to continue.` },
	promptCacheKey: { description: `Cache key for prompt caching.` },
	promptCacheOptions: { description: `Prompt cache mode, TTL, prewarm, and diagnostics.` },
	promptCacheRetention: { description: `Prompt cache retention policy.` },
	reasoningEffort: { description: `Reasoning effort.` },
	reasoningEffortUpdate: { description: `Reasoning effort update from this response onward.` },
	reasoningMode: { description: `Standard or pro reasoning mode.` },
	reasoningContext: { description: `Which reasoning items can be used.` },
	reasoningSummary: { description: `Reasoning summary output.` },
	safetyIdentifier: { description: `Identifier for safety monitoring.` },
	serviceTier: { description: `Service tier for the request.` },
	store: { description: `Whether to store the generation.` },
	passThroughUnsupportedFiles: { description: `Send non-image file types as generic input files.` },
	strictJsonSchema: { description: `Use strict JSON schema validation.` },
	textVerbosity: { description: `Verbosity of text responses.` },
	textFormat: { description: `Stable request-level text format.` },
	truncation: { description: `Output truncation behavior.` },
	user: { description: `End-user identifier for abuse monitoring.` },
	systemMessageMode: { description: `System message role override.` },
	forceReasoning: { description: `Treat the model as a reasoning model.` },
	contextManagement: { description: `Server-side context compaction.` },
	compactionTrigger: { description: `Request explicit compaction.` },
	allowedTools: { description: `Restrict callable tools to a subset.` }
} };
const Be = { capabilities: { language: { reasoning: {
	support: !0,
	efforts: [
		`none`,
		`low`,
		`medium`,
		`high`,
		`xhigh`,
		`max`
	],
	sampling: `reasoning-effort-none`
} } } };
const Ve = Object.fromEntries(Object.entries({
	"gpt-6-astra": {},
	"gpt-6.1-sol": {},
	"gpt-6.1-terra": Be,
	"gpt-6-luna": Be,
	"gpt-6-sol": Be,
	"gpt-5.6": {},
	"gpt-5.6-luna": {},
	"gpt-5.6-sol": {},
	"gpt-5.6-terra": {},
	"gpt-5.5": {},
	"gpt-5.4-pro": {},
	"gpt-5.4": {},
	"gpt-5.4-mini": {},
	"gpt-5.4-nano": {},
	"gpt-5.3-chat-latest": {},
	"gpt-5.2-pro": {},
	"gpt-5.2-chat-latest": {},
	"gpt-5.2": {},
	"gpt-5.1-codex-mini": {},
	"gpt-5.1-codex": {},
	"gpt-5.1-chat-latest": {},
	"gpt-5.1": {},
	"gpt-5-pro": {},
	"gpt-5": {},
	"gpt-5-mini": {},
	"gpt-5-nano": {},
	"gpt-5-codex": {},
	"gpt-5-chat-latest": { capabilities: { language: {
		objectGeneration: !1,
		tools: {
			usage: !1,
			streaming: !1,
			async: !1
		}
	} } },
	"gpt-4.1": {},
	"gpt-4.1-mini": {},
	"gpt-4.1-nano": {},
	"gpt-4o": {},
	"gpt-4o-mini": {}
}).map(([e, t]) => [e, He(e, t)]));
function He(e, t) {
	let n = Ge(e), r = Ke(e), i = n != null || r != null || /^gpt-4o(?:-|$)/.test(e), a = r?.minor == null && (r?.variant?.startsWith(`chat`) ?? !1), o = r?.variant?.startsWith(`nano`) ?? !1, s = r != null && r.major >= 6, c = s || r?.major === 5 && (r.minor ?? 0) >= 6, l = r?.major === 5 && (r.variant == null || /^(?:(?:mini|nano|sol|luna|terra)(?:-\d{4}-\d{2}-\d{2})?|\d{4}-\d{2}-\d{2})$/.test(r.variant)), u = n != null && n >= 3 || r != null && r.major >= 5 && !a, d = e.startsWith(`gpt-4`) || r != null && r.major >= 5 && !o && !a || n != null && n >= 3, f = n != null || r != null && r.major >= 5 && !a, p = t?.capabilities?.language?.reasoning?.sampling ?? (!s && r != null && (r.major > 5 || r.major === 5 && (r.minor ?? 0) >= 1) ? `reasoning-effort-none` : `unsupported`), m = i ? !f || p === `reasoning-effort-none` && { condition: `Only when reasoning effort is none.` } : `unknown`, h = !e.startsWith(`gpt-4o-search-preview`) && !e.startsWith(`gpt-4o-mini-search-preview`), g = {
		capabilities: { language: {
			inputs: t?.capabilities?.language?.inputs ?? {
				image: t != null || `unknown`,
				audio: t == null && `unknown`
			},
			objectGeneration: t?.capabilities?.language?.objectGeneration ?? (t != null || `unknown`),
			tools: t?.capabilities?.language?.tools ?? {
				usage: t != null || `unknown`,
				streaming: t != null || `unknown`,
				async: s
			},
			reasoning: {
				support: i ? f : `unknown`,
				efforts: t?.capabilities?.language?.reasoning?.efforts ?? (s ? [
					`low`,
					`medium`,
					`high`,
					`xhigh`,
					`max`
				] : l ? We(r.minor ?? 0) : void 0),
				sampling: p
			},
			sampling: {
				temperature: h ? m : { condition: `Not supported by Chat Completions search preview models.` },
				topP: m,
				logprobs: f && !s ? { condition: p === `reasoning-effort-none` ? `Chat Completions requires reasoning effort none; Responses support is model-dependent.` : `Not supported by Chat Completions while reasoning; Responses support is model-dependent.` } : m
			},
			serviceTiers: {
				flex: u,
				priority: d
			},
			configurationUpdates: s,
			promptCache: {
				retention: !s,
				options: i ? c : `unknown`
			},
			endpoints: {
				chat: {
					temperatureWithoutReasoning: h,
					functionToolsWithReasoning: !(r?.major === 5 && (r.minor ?? 0) >= 6)
				},
				responses: { logprobsRequireNonReasoning: s }
			}
		} },
		requestConfig: { language: { systemMessageMode: t?.requestConfig?.language?.systemMessageMode ?? (f ? `developer` : `system`) } }
	}, { language: _ } = g.capabilities;
	return {
		...g,
		providerOptions: { language: Ue(ze.language, t != null || `unknown`, {
			logprobs: _.sampling.logprobs,
			maxToolCalls: _.tools.usage,
			parallelToolCalls: _.tools.usage,
			allowedTools: _.tools.usage,
			reasoningEffort: _.reasoning.support,
			reasoningSummary: _.reasoning.support,
			reasoningMode: _.reasoning.support,
			reasoningContext: _.reasoning.support,
			reasoningEffortUpdate: _.configurationUpdates,
			promptCacheOptions: _.promptCache.options,
			promptCacheRetention: _.promptCache.retention
		}) }
	};
}
function Ue(e, t, n) {
	return Object.fromEntries(Object.keys(e).map((e) => [e, n[e] ?? t]));
}
function We(e) {
	return e === 0 ? [
		`minimal`,
		`low`,
		`medium`,
		`high`
	] : e === 1 ? [
		`none`,
		`low`,
		`medium`,
		`high`
	] : e < 6 ? [
		`none`,
		`low`,
		`medium`,
		`high`,
		`xhigh`
	] : [
		`none`,
		`low`,
		`medium`,
		`high`,
		`xhigh`,
		`max`
	];
}
function Ge(e) {
	let t = /^o(\d+)(?:-|$)/.exec(e);
	return t == null ? void 0 : Number(t[1]);
}
function Ke(e) {
	let t = /^gpt-(\d+)(?:\.(\d+))?(?:-(.+))?$/.exec(e);
	return t == null ? void 0 : {
		major: Number(t[1]),
		minor: t[2] == null ? void 0 : Number(t[2]),
		variant: t[3]
	};
}
const qe = {
	"text-embedding-3-large": { capabilities: { embedding: {
		defaultDimensions: 3072,
		customDimensions: !0
	} } },
	"text-embedding-3-small": { capabilities: { embedding: {
		defaultDimensions: 1536,
		customDimensions: !0
	} } },
	"text-embedding-ada-002": { capabilities: { embedding: {
		defaultDimensions: 1536,
		customDimensions: !1
	} } }
};
const Je = [
	`1024x1024`,
	`1536x1024`,
	`1024x1536`
];
const Ye = { description: `Standard presets and custom dimensions` };
function Z(e) {
	return {
		capabilities: { image: {
			sizes: e,
			fileInput: !0,
			maskInput: !0,
			maxImagesPerCall: 10
		} },
		requestConfig: { image: { responseFormat: `provider-default` } }
	};
}
const Xe = {
	"gpt-image-2.6-flare": Z(Ye),
	"gpt-image-2.6-sunburst": Z(Ye),
	"gpt-image-2.5-flare": Z(Ye),
	"gpt-image-2.5-sunburst": Z(Ye),
	"gpt-image-2": Z(Je),
	"gpt-image-1.5": Z(Je),
	"gpt-image-1-mini": Z(Je),
	"gpt-image-1": Z(Je),
	"dall-e-3": {
		capabilities: { image: {
			sizes: [
				`1024x1024`,
				`1792x1024`,
				`1024x1792`
			],
			fileInput: !1,
			maskInput: !1,
			maxImagesPerCall: 1
		} },
		requestConfig: { image: { responseFormat: `b64_json` } }
	},
	"dall-e-2": {
		capabilities: { image: {
			sizes: [
				`256x256`,
				`512x512`,
				`1024x1024`
			],
			fileInput: !0,
			maskInput: !0,
			maxImagesPerCall: 10
		} },
		requestConfig: { image: { responseFormat: `b64_json` } }
	}
};
const Ze = {
	"gpt-image-2.5-flare-2026-09-08": Xe[`gpt-image-2.5-flare`],
	"gpt-image-2.5-sunburst-2026-09-08": Xe[`gpt-image-2.5-sunburst`],
	"chatgpt-image-latest": Z({ description: `Unknown` })
};
function Qe(e) {
	return Object.prototype.hasOwnProperty.call(Xe, e) ? Xe[e] : Object.prototype.hasOwnProperty.call(Ze, e) ? Ze[e] : {
		capabilities: { image: {
			sizes: { description: `Unknown` },
			fileInput: `unknown`,
			maskInput: `unknown`,
			maxImagesPerCall: e.startsWith(`gpt-image-`) ? 10 : 1
		} },
		requestConfig: { image: { responseFormat: e.startsWith(`chatgpt-image-`) || e.startsWith(`gpt-image-`) ? `provider-default` : `b64_json` } }
	};
}
Object.fromEntries(Object.entries({
	...Xe,
	...Ze
}).map(([e, t]) => [e, t.capabilities.image.maxImagesPerCall ?? 1]));
const $e = { languageField: `language` };
const et = {
	"whisper-1": {
		capabilities: { transcription: {
			transcription: !0,
			streaming: !1,
			streamingDelay: !1,
			duration: !0,
			segments: !0,
			language: !0
		} },
		requestConfig: { transcription: {
			...$e,
			responseFormat: `verbose_json`
		} }
	},
	"gpt-4o-mini-transcribe": {
		capabilities: { transcription: {
			transcription: !0,
			streaming: !1,
			streamingDelay: !1,
			duration: !1,
			segments: !1,
			language: !1
		} },
		requestConfig: { transcription: $e }
	},
	"gpt-4o-transcribe": {
		capabilities: { transcription: {
			transcription: !0,
			streaming: !1,
			streamingDelay: !1,
			duration: !1,
			segments: !1,
			language: !1
		} },
		requestConfig: { transcription: $e }
	},
	"gpt-4o-transcribe-diarize": {
		capabilities: { transcription: {
			transcription: !0,
			streaming: !1,
			streamingDelay: !1,
			duration: !0,
			segments: !0,
			language: !1
		} },
		requestConfig: { transcription: {
			...$e,
			responseFormat: `diarized_json`,
			chunkingStrategy: `auto`
		} }
	},
	"gpt-transcribe": {
		capabilities: { transcription: {
			transcription: !0,
			streaming: !0,
			streamingDelay: !1,
			duration: !1,
			segments: !1,
			language: !0
		} },
		requestConfig: { transcription: { languageField: `languages` } }
	},
	"gpt-live-transcribe": {
		capabilities: { transcription: {
			transcription: !1,
			streaming: !0,
			streamingDelay: !0,
			duration: !1,
			segments: !1,
			language: !1
		} },
		requestConfig: { transcription: { languageField: `languages` } }
	},
	"gpt-realtime-whisper": {
		capabilities: { transcription: {
			transcription: !1,
			streaming: !0,
			streamingDelay: !0,
			duration: !1,
			segments: !1,
			language: !1
		} },
		requestConfig: { transcription: $e }
	}
};
const tt = [
	`gpt-transcribe`,
	`gpt-live-transcribe`,
	`gpt-realtime-whisper`
];
function nt(e) {
	if (Object.prototype.hasOwnProperty.call(et, e)) return et[e];
	for (let t of tt) if (e.startsWith(`${t}-`)) return et[t];
	return {
		capabilities: { transcription: {
			transcription: `unknown`,
			streaming: `unknown`,
			streamingDelay: `unknown`,
			duration: `unknown`,
			segments: `unknown`,
			language: `unknown`
		} },
		requestConfig: { transcription: $e }
	};
}
const rt = { "gpt-realtime-translate": { capabilities: { speechTranslation: {
	translatedAudio: !0,
	translatedText: !0,
	sourceTranscript: !0
} } } };
const it = {
	"tts-1": { capabilities: { speech: { instructions: !1 } } },
	"tts-1-hd": { capabilities: { speech: { instructions: !1 } } },
	"gpt-4o-mini-tts": { capabilities: { speech: { instructions: !0 } } }
};
const at = {
	capabilities: { realtime: {
		conversation: `continuous`,
		transports: [`websocket`, `webrtc`],
		connections: [`server-websocket`, `webrtc`]
	} },
	requestConfig: { realtime: {
		api: `live`,
		startup: `session-start`,
		finalization: `session-close`
	} }
};
const ot = {
	capabilities: { realtime: {
		conversation: `turn-based`,
		transports: [`websocket`],
		connections: [`client-secret-websocket`, `server-websocket`]
	} },
	requestConfig: { realtime: {
		api: `realtime`,
		startup: `session-update`,
		finalization: `transport-close`
	} }
};
const st = {
	"gpt-live-1": at,
	"gpt-realtime": ot
};
const ct = {
	...at.capabilities.realtime,
	startup: at.requestConfig.realtime.startup,
	finalization: at.requestConfig.realtime.finalization
};
const lt = ut([
	Ve,
	qe,
	Xe,
	et,
	rt,
	it,
	st
]);
function ut(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) for (let [e, r] of Object.entries(n)) {
		let n = t.get(e);
		t.set(e, {
			capabilities: {
				...n?.capabilities,
				...r.capabilities
			},
			...n?.providerOptions != null || r.providerOptions != null ? { providerOptions: {
				...n?.providerOptions,
				...r.providerOptions
			} } : {},
			...n?.requestConfig != null || r.requestConfig != null ? { requestConfig: {
				...n?.requestConfig,
				...r.requestConfig
			} } : {}
		});
	}
	return Object.fromEntries(t);
}
function dt(e) {
	return Object.prototype.hasOwnProperty.call(lt, e) ? lt[e] : void 0;
}
function ft(e) {
	let t = dt(e);
	return t?.capabilities.language != null && t.providerOptions?.language != null && t.requestConfig?.language != null ? {
		capabilities: { language: t.capabilities.language },
		providerOptions: { language: t.providerOptions.language },
		requestConfig: { language: t.requestConfig.language }
	} : He(e);
}
function pt(e) {
	let t = dt(e);
	return t?.capabilities.image != null && t.requestConfig?.image != null ? {
		capabilities: { image: t.capabilities.image },
		requestConfig: { image: t.requestConfig.image }
	} : Qe(e);
}
function mt(e) {
	let t = dt(e);
	return t?.capabilities.transcription != null && t.requestConfig?.transcription != null ? {
		capabilities: { transcription: t.capabilities.transcription },
		requestConfig: { transcription: t.requestConfig.transcription }
	} : nt(e);
}
function ht(e, t) {
	let n = dt(e);
	return n?.capabilities.realtime != null && n.requestConfig?.realtime != null && (t == null || n.requestConfig.realtime.api === t) ? {
		capabilities: { realtime: n.capabilities.realtime },
		requestConfig: { realtime: n.requestConfig.realtime }
	} : t === `live` ? at : ot;
}
function gt(e) {
	let t = xt(e);
	if (t == null) return;
	let n = St(t);
	return pt$1({
		message: t.message,
		type: t.type ?? void 0,
		code: t.code ?? void 0,
		statusCode: n,
		isRetryable: Ot(t, n),
		data: e
	});
}
async function _t({ stream: e, getError: t, isOutputChunk: n, isAcceptedChunk: r, acceptedGraceMs: i = 50, url: a, requestBodyValues: o, responseHeaders: s }) {
	let [c, l] = e.tee(), u = c.getReader(), d = !1;
	try {
		let e = !1;
		for (;;) {
			let c;
			if (e) {
				let e = await yt(u.read(), i);
				if (e.timedOut) return l;
				c = e.value;
			} else c = await u.read();
			if (c.done) return l;
			let f = c.value;
			if (!f.success) return l;
			let p = t(f.value);
			if (p != null) throw d = !0, vt(u).catch(() => {}), vt(l.getReader()).catch(() => {}), bt({
				frame: p,
				url: a,
				requestBodyValues: o,
				responseHeaders: s
			});
			if (n(f.value)) return l;
			!e && r?.(f.value) === !0 && (e = !0);
		}
	} finally {
		d || (u.cancel().catch(() => {}), u.releaseLock());
	}
}
async function vt(e) {
	try {
		for (; !(await e.read()).done;);
	} catch {} finally {
		e.releaseLock();
	}
}
async function yt(e, t) {
	let n, r = e.then((e) => ({
		timedOut: !1,
		value: e
	}));
	try {
		let e = await Promise.race([r, new Promise((e) => {
			n = setTimeout(() => e({ timedOut: !0 }), t);
		})]);
		return e.timedOut && r.catch(() => {}), e;
	} finally {
		clearTimeout(n);
	}
}
function bt({ frame: e, url: t, requestBodyValues: n, responseHeaders: r }) {
	let i = gt(e);
	return new m({
		message: i?.message ?? `OpenAI stream failed before any output was generated`,
		url: t,
		requestBodyValues: n,
		statusCode: i?.statusCode ?? 500,
		responseHeaders: r,
		responseBody: JSON.stringify(e),
		data: e,
		isRetryable: i?.isRetryable
	});
}
function xt(e) {
	let t = Ct(e);
	if (t == null) return;
	if (t.type === `response.failed`) {
		let e = Ct(Ct(t.response)?.error);
		return typeof e?.message == `string` ? {
			message: e.message,
			code: wt(e.code),
			type: `response.failed`
		} : void 0;
	}
	let n = Ct(t.error) ?? t;
	return typeof n.message == `string` && (Ct(t.error) != null || typeof n.type == `string` || `code` in n || `param` in n) ? {
		message: n.message,
		code: wt(n.code),
		type: typeof n.type == `string` ? n.type : void 0
	} : void 0;
}
function St(e) {
	let t = Et(e.code);
	if (t != null) return t;
	let n = [e.code, e.type].filter((e) => typeof e == `string` || typeof e == `number`).join(` `).toLowerCase();
	return [`insufficient_quota`, `rate_limit`].some((e) => n.includes(e)) ? 429 : n.includes(`authentication`) ? 401 : n.includes(`permission`) ? 403 : n.includes(`not_found`) ? 404 : [
		`invalid`,
		`bad_request`,
		`context_length`
	].some((e) => n.includes(e)) ? 400 : n.includes(`overload`) ? 503 : n.includes(`timeout`) ? 504 : 500;
}
function Ct(e) {
	return typeof e == `object` && e ? e : void 0;
}
function wt(e) {
	return typeof e == `string` || typeof e == `number` ? e : void 0;
}
function Tt(e) {
	return Number.isInteger(e) && e >= 400 && e <= 599;
}
function Et(e) {
	let t = typeof e == `string` && /^\d{3}$/.test(e) ? Number(e) : e;
	return typeof t == `number` && Tt(t) ? t : void 0;
}
function Dt(e) {
	return e === 408 || e === 409 || e === 429 || e >= 500;
}
function Ot(e, t) {
	return e.code === `insufficient_quota` || e.type === `insufficient_quota` ? !1 : Dt(t);
}
const kt = [
	`none`,
	`minimal`,
	`low`,
	`medium`,
	`high`,
	`xhigh`,
	`max`
];
function At({ providerReasoningEffort: e, reasoning: t, supportedReasoningEfforts: n, warnings: r }) {
	return mn$1({
		reasoning: t,
		providerOptionsEffort: e,
		effortMap: Object.fromEntries((n ?? kt).map((e) => [e, e])),
		warnings: r
	});
}
function jt(e) {
	if (e == null) return ut$1();
	let t = e.prompt_tokens ?? 0, n = e.completion_tokens ?? 0, r = e.prompt_tokens_details?.cached_tokens ?? 0, i = e.prompt_tokens_details?.cache_write_tokens ?? void 0, a = e.completion_tokens_details?.reasoning_tokens ?? 0;
	return {
		inputTokens: {
			total: t,
			noCache: t - r - (i ?? 0),
			cacheRead: r,
			cacheWrite: i
		},
		outputTokens: {
			total: n,
			text: Math.max(0, n - a),
			reasoning: a
		},
		raw: e
	};
}
const Mt = br$1(() => Or$1(Fc.object({
	logitBias: Fc.record(Fc.coerce.number(), Fc.number()).optional(),
	logprobs: Fc.union([Fc.boolean(), Fc.number()]).optional(),
	parallelToolCalls: Fc.boolean().optional(),
	user: Fc.string().optional(),
	reasoningEffort: Fc.enum([
		`none`,
		`minimal`,
		`low`,
		`medium`,
		`high`,
		`xhigh`,
		`max`
	]).optional(),
	maxCompletionTokens: Fc.number().optional(),
	store: Fc.boolean().optional(),
	metadata: Fc.record(Fc.string().max(64), Fc.string().max(512)).optional(),
	prediction: Fc.record(Fc.string(), Fc.any()).optional(),
	serviceTier: Fc.enum([
		`auto`,
		`flex`,
		`priority`,
		`fast`,
		`ultrafast`,
		`default`
	]).optional(),
	strictJsonSchema: Fc.boolean().optional(),
	textVerbosity: Fc.enum([
		`low`,
		`medium`,
		`high`
	]).optional(),
	promptCacheKey: Fc.string().optional(),
	promptCacheOptions: Fc.object({
		mode: Fc.enum([`implicit`, `explicit`]).optional(),
		ttl: Fc.literal(`30m`).optional()
	}).optional(),
	promptCacheRetention: Fc.enum([`in_memory`, `24h`]).optional(),
	safetyIdentifier: Fc.string().optional(),
	systemMessageMode: Fc.enum([
		`system`,
		`developer`,
		`remove`
	]).optional(),
	forceReasoning: Fc.boolean().optional()
})));
const Nt = br$1(() => Or$1(Fc.object({ name: Fc.string().optional() })));
function Pt(e) {
	if (typeof e == `string`) try {
		let t = Cn$1(e);
		return typeof t != `object` || !t || Array.isArray(t) ? `{}` : e;
	} catch {
		return `{}`;
	}
	return Di$1(typeof e == `object` && e && !Array.isArray(e) ? e : {});
}
function Q(e) {
	return e?.openai?.promptCacheBreakpoint;
}
async function Ft({ prompt: e, systemMessageMode: t = `system` }) {
	let n = [], r = [];
	for (let { role: i, content: a, providerOptions: o } of e) {
		let e = (await Mr$1({
			provider: `openai`,
			providerOptions: o,
			schema: Nt
		}))?.name;
		switch (i) {
			case `system`:
				switch (t) {
					case `system`: {
						let t = Q(o);
						n.push({
							role: `system`,
							...e != null && { name: e },
							content: t == null ? a : [{
								type: `text`,
								text: a,
								prompt_cache_breakpoint: t
							}]
						});
						break;
					}
					case `developer`: {
						let t = Q(o);
						n.push({
							role: `developer`,
							...e != null && { name: e },
							content: t == null ? a : [{
								type: `text`,
								text: a,
								prompt_cache_breakpoint: t
							}]
						});
						break;
					}
					case `remove`:
						r.push({
							type: `other`,
							message: `system messages are removed for this model`
						});
						break;
					default: throw Error(`Unsupported system message mode: ${t}`);
				}
				break;
			case `user`:
				if (a.length === 1 && a[0].type === `text` && Q(a[0].providerOptions) == null) {
					n.push({
						role: `user`,
						content: a[0].text,
						...e != null && { name: e }
					});
					break;
				}
				n.push({
					role: `user`,
					...e != null && { name: e },
					content: a.map((e, t) => {
						switch (e.type) {
							case `text`: {
								let t = Q(e.providerOptions);
								return {
									type: `text`,
									text: e.text,
									...t != null && { prompt_cache_breakpoint: t }
								};
							}
							case `file`: {
								let n = Q(e.providerOptions);
								switch (e.data.type) {
									case `reference`: return {
										type: `file`,
										file: { file_id: Xr$1({
											reference: e.data.reference,
											provider: `openai`
										}) },
										...n != null && { prompt_cache_breakpoint: n }
									};
									case `text`: throw new A({ functionality: `text file parts` });
									case `url`:
									case `data`: {
										let r = Mt$1(e.mediaType);
										if (r === `image`) return {
											type: `image_url`,
											image_url: {
												url: e.data.type === `url` ? e.data.url.toString() : `data:${Yr$1({ part: e })};base64,${at$1(e.data.data)}`,
												detail: e.providerOptions?.openai?.imageDetail
											},
											...n != null && { prompt_cache_breakpoint: n }
										};
										if (r === `audio`) {
											if (e.data.type === `url`) throw new A({ functionality: `audio file parts with URLs` });
											let t = Yr$1({ part: e });
											switch (t) {
												case `audio/wav`: return {
													type: `input_audio`,
													input_audio: {
														data: at$1(e.data.data),
														format: `wav`
													},
													...n != null && { prompt_cache_breakpoint: n }
												};
												case `audio/mp3`:
												case `audio/mpeg`: return {
													type: `input_audio`,
													input_audio: {
														data: at$1(e.data.data),
														format: `mp3`
													},
													...n != null && { prompt_cache_breakpoint: n }
												};
												default: throw new A({ functionality: `audio content parts with media type ${t}` });
											}
										}
										{
											let r = Yr$1({ part: e });
											if (r !== `application/pdf`) throw new A({ functionality: `file part media type ${r}` });
											if (e.data.type === `url`) throw new A({ functionality: `PDF file parts with URLs` });
											return {
												type: `file`,
												file: {
													filename: e.filename ?? `part-${t}.pdf`,
													file_data: `data:application/pdf;base64,${at$1(e.data.data)}`
												},
												...n != null && { prompt_cache_breakpoint: n }
											};
										}
									}
								}
							}
						}
					})
				});
				break;
			case `assistant`: {
				let t = ``, r = [], i = !1, o = [];
				for (let e of a) switch (e.type) {
					case `text`: {
						let n = Q(e.providerOptions);
						t += e.text, r.push({
							type: `text`,
							text: e.text,
							...n != null && { prompt_cache_breakpoint: n }
						}), i ||= n != null;
						break;
					}
					case `tool-call`: o.push({
						id: e.toolCallId,
						type: `function`,
						function: {
							name: e.toolName,
							arguments: Pt(e.input)
						}
					});
				}
				n.push({
					role: `assistant`,
					...e != null && { name: e },
					content: i ? r : o.length > 0 ? t || null : t,
					tool_calls: o.length > 0 ? o : void 0
				});
				break;
			}
			case `tool`:
				e != null && r.push({
					type: `unsupported`,
					feature: `message name on tool messages`
				});
				for (let e of a) {
					if (e.type === `tool-approval-response`) continue;
					let t = e.output, r = (t.type === `content` ? t.value.map((e) => Q(e.providerOptions)).find((e) => e != null) : Q(t.providerOptions)) ?? Q(e.providerOptions), i;
					switch (t.type) {
						case `text`:
							i = t.value;
							break;
						case `error-text`:
						case `error-json`:
							i = Di$1({ error: t.value });
							break;
						case `execution-denied`:
							i = t.reason ?? `Tool call execution denied.`;
							break;
						case `content`:
						case `json`: i = Di$1(t.value);
					}
					n.push({
						role: `tool`,
						tool_call_id: e.toolCallId,
						content: r == null ? i : [{
							type: `text`,
							text: i,
							prompt_cache_breakpoint: r
						}]
					});
				}
				break;
			default: throw Error(`Unsupported role: ${i}`);
		}
	}
	return {
		messages: n,
		warnings: r
	};
}
function It({ id: e, model: t, created: n }) {
	return lt$1({
		id: e,
		model: t,
		created: n || void 0
	});
}
function Lt({ finishReason: e, hasRefusal: t = !1 }) {
	switch (e) {
		case `stop`: return t ? `content-filter` : `stop`;
		case `length`: return `length`;
		case `content_filter`: return `content-filter`;
		case `function_call`:
		case `tool_calls`: return `tool-calls`;
		default: return `other`;
	}
}
const Rt = br$1(() => Or$1(Fc.object({
	id: Fc.string().nullish(),
	created: Fc.number().nullish(),
	model: Fc.string().nullish(),
	choices: Fc.array(Fc.object({
		message: Fc.object({
			role: Fc.literal(`assistant`).nullish(),
			content: Fc.string().nullish(),
			refusal: Fc.string().nullish(),
			audio: Fc.object({ transcript: Fc.string().nullish() }).nullish(),
			tool_calls: Fc.array(Fc.object({
				id: Fc.string().nullish(),
				type: Fc.literal(`function`),
				function: Fc.object({
					name: Fc.string(),
					arguments: Fc.string()
				})
			})).nullish(),
			annotations: Fc.array(Fc.object({
				type: Fc.literal(`url_citation`),
				url_citation: Fc.object({
					start_index: Fc.number(),
					end_index: Fc.number(),
					url: Fc.string(),
					title: Fc.string()
				})
			})).nullish()
		}),
		index: Fc.number(),
		logprobs: Fc.object({
			content: Fc.array(Fc.object({
				token: Fc.string(),
				logprob: Fc.number(),
				top_logprobs: Fc.array(Fc.object({
					token: Fc.string(),
					logprob: Fc.number()
				}))
			})).nullish(),
			refusal: Fc.array(Fc.object({
				token: Fc.string(),
				logprob: Fc.number(),
				top_logprobs: Fc.array(Fc.object({
					token: Fc.string(),
					logprob: Fc.number()
				}))
			})).nullish()
		}).nullish(),
		finish_reason: Fc.string().nullish()
	})),
	usage: Fc.object({
		prompt_tokens: Fc.number().nullish(),
		completion_tokens: Fc.number().nullish(),
		total_tokens: Fc.number().nullish(),
		prompt_tokens_details: Fc.object({
			cached_tokens: Fc.number().nullish(),
			cache_write_tokens: Fc.number().nullish()
		}).nullish(),
		completion_tokens_details: Fc.object({
			reasoning_tokens: Fc.number().nullish(),
			accepted_prediction_tokens: Fc.number().nullish(),
			rejected_prediction_tokens: Fc.number().nullish()
		}).nullish()
	}).nullish()
})));
const zt = br$1(() => Or$1(Fc.union([Fc.object({
	id: Fc.string().nullish(),
	created: Fc.number().nullish(),
	model: Fc.string().nullish(),
	choices: Fc.array(Fc.object({
		delta: Fc.object({
			role: Fc.enum([`assistant`]).nullish(),
			content: Fc.string().nullish(),
			refusal: Fc.string().nullish(),
			tool_calls: Fc.array(Fc.object({
				index: Fc.number(),
				id: Fc.string().nullish(),
				type: Fc.literal(`function`).nullish(),
				function: Fc.object({
					name: Fc.string().nullish(),
					arguments: Fc.string().nullish()
				})
			})).nullish(),
			annotations: Fc.array(Fc.object({
				type: Fc.literal(`url_citation`),
				url_citation: Fc.object({
					start_index: Fc.number(),
					end_index: Fc.number(),
					url: Fc.string(),
					title: Fc.string()
				})
			})).nullish()
		}).nullish(),
		logprobs: Fc.object({
			content: Fc.array(Fc.object({
				token: Fc.string(),
				logprob: Fc.number(),
				top_logprobs: Fc.array(Fc.object({
					token: Fc.string(),
					logprob: Fc.number()
				}))
			})).nullish(),
			refusal: Fc.array(Fc.object({
				token: Fc.string(),
				logprob: Fc.number(),
				top_logprobs: Fc.array(Fc.object({
					token: Fc.string(),
					logprob: Fc.number()
				}))
			})).nullish()
		}).nullish(),
		finish_reason: Fc.string().nullish(),
		index: Fc.number()
	})),
	usage: Fc.object({
		prompt_tokens: Fc.number().nullish(),
		completion_tokens: Fc.number().nullish(),
		total_tokens: Fc.number().nullish(),
		prompt_tokens_details: Fc.object({
			cached_tokens: Fc.number().nullish(),
			cache_write_tokens: Fc.number().nullish()
		}).nullish(),
		completion_tokens_details: Fc.object({
			reasoning_tokens: Fc.number().nullish(),
			accepted_prediction_tokens: Fc.number().nullish(),
			rejected_prediction_tokens: Fc.number().nullish()
		}).nullish()
	}).nullish()
}), Oe()])));
function Bt(e) {
	let t = !1, n = !1, r = a(e, !0), i = [];
	return t && i.push({
		type: `compatibility`,
		feature: `JSON Schema propertyNames`,
		details: `OpenAI does not support JSON Schema propertyNames. It was removed before sending the schema, so OpenAI will not enforce property-name constraints.`
	}), n && i.push({
		type: `compatibility`,
		feature: `JSON Schema pattern with regex lookaround`,
		details: `OpenAI does not support regex lookaround in JSON Schema patterns. The pattern was removed before sending the schema, so OpenAI will not enforce that constraint.`
	}), {
		schema: r,
		warnings: i
	};
	function a(e, r = !1) {
		let i = e.propertyNames;
		if (i != null) {
			if (typeof i == `boolean` || i.type != null && i.type !== `string`) throw new A({ functionality: `JSON Schema propertyNames that does not use a string schema` });
			t = !0;
		}
		let a = { ...e };
		delete a.propertyNames, a.pattern != null && Vt(a.pattern) && (delete a.pattern, n = !0), a.properties != null && (a.properties = c(a.properties)), a.patternProperties != null && (a.patternProperties = c(a.patternProperties)), a.additionalProperties != null && (a.additionalProperties = l(a.additionalProperties)), a.additionalItems != null && (a.additionalItems = l(a.additionalItems)), a.items != null && (a.items = Array.isArray(a.items) ? a.items.map(l) : l(a.items)), a.contains != null && (a.contains = l(a.contains)), a.not != null && (a.not = l(a.not)), a.allOf != null && (a.allOf = a.allOf.map(l)), a.anyOf != null && (a.anyOf = a.anyOf.map(l)), a.oneOf != null && (a.oneOf = a.oneOf.map(l)), a.definitions != null && (a.definitions = c(a.definitions)), a.$defs != null && (a.$defs = c(a.$defs)), a.dependencies != null && (a.dependencies = Object.fromEntries(Object.entries(a.dependencies).map(([e, t]) => [e, Array.isArray(t) ? t : l(t)])));
		for (let e of [
			`if`,
			`then`,
			`else`
		]) {
			let t = a[e];
			t != null && (a[e] = l(t));
		}
		let u = o(a);
		if (u == null) return a;
		let { allOf: d, ...f } = a;
		if (!r) return {
			...f,
			$ref: u
		};
		let p = s(u, a);
		return p == null ? a : {
			...p,
			...f
		};
	}
	function o(e) {
		if (e.allOf?.length !== 1) return;
		let [t] = e.allOf;
		return typeof t == `object` && t && Object.keys(t).length === 1 && typeof t.$ref == `string` ? t.$ref : void 0;
	}
	function s(e, t) {
		let n = /^#\/(definitions|\$defs)\/(.+)$/.exec(e);
		if (n == null) return;
		let [, r, i] = n, a = i.replace(/~1/g, `/`).replace(/~0/g, `~`), o = r === `definitions` ? t.definitions?.[a] : t.$defs?.[a];
		return typeof o == `object` && o ? o : void 0;
	}
	function c(e) {
		return Object.fromEntries(Object.entries(e).map(([e, t]) => [e, l(t)]));
	}
	function l(e) {
		return typeof e == `boolean` ? e : a(e);
	}
}
function Vt(e) {
	let t = !1, n = !1;
	for (let r = 0; r < e.length; r++) {
		let i = e[r];
		if (t) t = !1;
		else if (i === `\\`) t = !0;
		else if (i === `[`) n = !0;
		else if (i === `]`) n = !1;
		else if (!n && i === `(` && e[r + 1] === `?`) {
			let t = e[r + 2];
			if (t === `=` || t === `!` || t === `<` && (e[r + 3] === `=` || e[r + 3] === `!`)) return !0;
		}
	}
	return !1;
}
function Ht({ tools: e, toolChoice: t }) {
	e = e?.length ? e : void 0;
	let n = [];
	if (e == null) return {
		tools: void 0,
		toolChoice: void 0,
		toolWarnings: n
	};
	let r = [];
	for (let t of e) switch (t.type) {
		case `function`: {
			let e = Bt(t.inputSchema);
			n.push(...e.warnings), r.push({
				type: `function`,
				function: {
					name: t.name,
					description: t.description,
					parameters: e.schema,
					...t.strict == null ? {} : { strict: t.strict }
				}
			});
			break;
		}
		default: n.push({
			type: `unsupported`,
			feature: `tool type: ${t.type}`
		});
	}
	if (t == null) return {
		tools: r,
		toolChoice: void 0,
		toolWarnings: n
	};
	let i = t.type;
	switch (i) {
		case `auto`:
		case `none`:
		case `required`: return {
			tools: r,
			toolChoice: i,
			toolWarnings: n
		};
		case `tool`: return {
			tools: r,
			toolChoice: {
				type: `function`,
				function: { name: t.toolName }
			},
			toolWarnings: n
		};
		default: throw new A({ functionality: `tool choice type: ${i}` });
	}
}
var Ut = class e {
	static [u](e) {
		return yi$1({
			modelId: e.modelId,
			config: e.config
		});
	}
	static [d](t) {
		return new e(t.modelId, t.config);
	}
	constructor(e, t) {
		this.specificationVersion = `v4`, this.supportedUrls = { "image/*": [/^https?:\/\/.*$/] }, this.modelId = e, this.config = t;
	}
	get provider() {
		return this.config.provider;
	}
	async getArgs({ prompt: e, maxOutputTokens: t, temperature: n, topP: i, topK: a, frequencyPenalty: o, presencePenalty: s, stopSequences: c, responseFormat: l, seed: u, tools: d, toolChoice: f, reasoning: p, providerOptions: m }) {
		let h = [], g = this.config.provider.includes(`azure`) ? [`openai`, `azure`] : [`openai`], _ = (await Nr$1({
			providerOptions: m,
			namespaces: g,
			resolution: `merge`,
			schema: Mt
		})).options ?? {}, { capabilities: { language: v }, requestConfig: { language: y } } = ft(this.modelId), b = !v.endpoints.chat.functionToolsWithReasoning && _.reasoningEffort == null && (d?.some((e) => e.type === `function`) ?? !1);
		b && pn$1(p) && p !== `none` && h.push({
			type: `compatibility`,
			feature: `reasoning`,
			details: `${this.modelId} does not support function tools with reasoning in the Chat Completions API. reasoning effort set to "none". Use the Responses API to combine reasoning with function tools.`
		});
		let x = b ? `none` : At({
			providerReasoningEffort: _.reasoningEffort,
			reasoning: p,
			supportedReasoningEfforts: v.reasoning.efforts?.filter((e) => e !== `max`),
			warnings: h
		}), S = _.forceReasoning ?? v.reasoning.support === !0;
		a != null && h.push({
			type: `unsupported`,
			feature: `topK`
		}), g.some((e) => m?.[e]?.reasoningSummary != null) && h.push({
			type: `unsupported`,
			feature: `reasoningSummary`,
			details: `reasoningSummary is only supported by the Responses API, not the Chat Completions API`
		});
		let { messages: C, warnings: w } = await Ft({
			prompt: e,
			systemMessageMode: _.systemMessageMode ?? (S ? `developer` : y.systemMessageMode)
		});
		h.push(...w);
		let T = _.strictJsonSchema ?? !0, E = l?.type === `json` && l.schema != null ? Bt(l.schema) : void 0;
		E != null && h.push(...E.warnings);
		let D = {
			model: this.config.requestModelId ?? this.modelId,
			logit_bias: _.logitBias,
			logprobs: _.logprobs === !0 || typeof _.logprobs == `number` || void 0,
			top_logprobs: typeof _.logprobs == `number` ? _.logprobs : typeof _.logprobs == `boolean` && _.logprobs ? 0 : void 0,
			user: _.user,
			parallel_tool_calls: _.parallelToolCalls,
			max_tokens: t,
			temperature: n,
			top_p: i,
			frequency_penalty: o,
			presence_penalty: s,
			response_format: l?.type === `json` ? E == null ? { type: `json_object` } : {
				type: `json_schema`,
				json_schema: {
					schema: E.schema,
					strict: T,
					name: l.name ?? `response`,
					description: l.description
				}
			} : void 0,
			stop: c,
			seed: u,
			verbosity: _.textVerbosity,
			max_completion_tokens: _.maxCompletionTokens,
			store: _.store,
			metadata: _.metadata,
			prediction: _.prediction,
			reasoning_effort: x,
			service_tier: _.serviceTier,
			prompt_cache_key: _.promptCacheKey,
			prompt_cache_options: _.promptCacheOptions,
			prompt_cache_retention: _.promptCacheRetention,
			safety_identifier: _.safetyIdentifier,
			messages: C
		};
		!v.promptCache.retention && D.prompt_cache_retention != null && (D.prompt_cache_retention = void 0, h.push({
			type: `unsupported`,
			feature: `promptCacheRetention`,
			details: `promptCacheRetention is not supported by GPT-6 and later models; use promptCacheOptions instead`
		})), S ? ((x !== `none` || v.reasoning.sampling !== `reasoning-effort-none`) && (D.temperature != null && (D.temperature = void 0, h.push({
			type: `unsupported`,
			feature: `temperature`,
			details: `temperature is not supported for reasoning models`
		})), D.top_p != null && (D.top_p = void 0, h.push({
			type: `unsupported`,
			feature: `topP`,
			details: `topP is not supported for reasoning models`
		})), D.logprobs != null && (D.logprobs = void 0, h.push({
			type: `other`,
			message: `logprobs is not supported for reasoning models`
		}))), D.frequency_penalty != null && (D.frequency_penalty = void 0, h.push({
			type: `unsupported`,
			feature: `frequencyPenalty`,
			details: `frequencyPenalty is not supported for reasoning models`
		})), D.presence_penalty != null && (D.presence_penalty = void 0, h.push({
			type: `unsupported`,
			feature: `presencePenalty`,
			details: `presencePenalty is not supported for reasoning models`
		})), D.logit_bias != null && (D.logit_bias = void 0, h.push({
			type: `other`,
			message: `logitBias is not supported for reasoning models`
		})), D.top_logprobs != null && (D.top_logprobs = void 0, h.push({
			type: `other`,
			message: `topLogprobs is not supported for reasoning models`
		})), D.max_tokens != null && (D.max_completion_tokens ??= D.max_tokens, D.max_tokens = void 0)) : v.endpoints.chat.temperatureWithoutReasoning || D.temperature != null && (D.temperature = void 0, h.push({
			type: `unsupported`,
			feature: `temperature`,
			details: `temperature is not supported for the search preview models and has been removed.`
		})), _.serviceTier === `flex` && !v.serviceTiers.flex && (h.push({
			type: `unsupported`,
			feature: `serviceTier`,
			details: `flex processing is only available for o3, o4-mini, and gpt-5 models`
		}), D.service_tier = void 0), _.serviceTier !== `priority` && _.serviceTier !== `fast` || v.serviceTiers.priority || (h.push({
			type: `unsupported`,
			feature: `serviceTier`,
			details: `priority processing is only available for supported models (gpt-4, gpt-5, gpt-5-mini, o3, o4-mini) and requires Enterprise access. gpt-5-nano is not supported`
		}), D.service_tier = void 0);
		let { tools: O, toolChoice: k, toolWarnings: A } = Ht({
			tools: d,
			toolChoice: f
		});
		return {
			args: {
				...D,
				tools: O,
				tool_choice: k
			},
			warnings: [...h, ...A]
		};
	}
	async doGenerate(e) {
		let { args: t, warnings: n } = await this.getArgs(e), r = this.config.url({
			path: `/chat/completions`,
			modelId: this.config.requestModelId ?? this.modelId
		}), { responseHeaders: i, value: a, rawValue: o } = await zr$1({
			url: r,
			headers: Ve$1(await qr$1(this.config.headers), e.headers),
			body: t,
			failedResponseHandler: X,
			successfulResponseHandler: ui$1(Rt),
			abortSignal: e.abortSignal,
			fetch: this.config.fetch
		}), s = a.choices[0];
		if (s == null) throw new E({
			data: o,
			message: `Response did not contain any choices.`
		});
		let c = [], u = s.message.content != null && s.message.content.length > 0 ? s.message.content : s.message.audio?.transcript;
		u != null && u.length > 0 && c.push({
			type: `text`,
			text: u
		});
		let d = s.message.refusal, f = d != null && d.length > 0;
		f && c.push({
			type: `text`,
			text: d
		});
		for (let e of s.message.tool_calls ?? []) c.push({
			type: `tool-call`,
			toolCallId: e.id || nn$1(),
			toolName: e.function.name,
			input: e.function.arguments
		});
		for (let e of s.message.annotations ?? []) c.push({
			type: `source`,
			sourceType: `url`,
			id: nn$1(),
			url: e.url_citation.url,
			title: e.url_citation.title
		});
		let p = a.usage?.completion_tokens_details, m = { openai: {} };
		p?.accepted_prediction_tokens != null && (m.openai.acceptedPredictionTokens = p?.accepted_prediction_tokens), p?.rejected_prediction_tokens != null && (m.openai.rejectedPredictionTokens = p?.rejected_prediction_tokens);
		let h = s.logprobs?.content, g = s.logprobs?.refusal;
		return (h != null || g != null) && (m.openai.logprobs = [...h ?? [], ...g ?? []]), {
			content: c,
			finishReason: {
				unified: Lt({
					finishReason: s.finish_reason,
					hasRefusal: f
				}),
				raw: s.finish_reason ?? void 0
			},
			usage: jt(a.usage),
			request: {
				body: t,
				url: r
			},
			response: {
				...It(a),
				headers: i,
				body: o
			},
			warnings: n,
			providerMetadata: m
		};
	}
	async doStream(e) {
		let { args: t, warnings: n } = await this.getArgs(e), r = {
			...t,
			stream: !0,
			stream_options: { include_usage: !0 }
		}, i = this.config.url({
			path: `/chat/completions`,
			modelId: this.config.requestModelId ?? this.modelId
		}), { responseHeaders: a, value: o } = await zr$1({
			url: i,
			headers: Ve$1(await qr$1(this.config.headers), e.headers),
			body: r,
			failedResponseHandler: X,
			successfulResponseHandler: li$1(zt),
			abortSignal: e.abortSignal,
			fetch: this.config.fetch
		}), s = await _t({
			stream: o,
			getError: (e) => `error` in e ? e.error : void 0,
			isOutputChunk: Wt,
			url: i,
			requestBodyValues: r,
			responseHeaders: a
		}), c, u = {
			unified: `interrupted`,
			raw: void 0
		}, d, f = !1, p = !1, m = !1, h, g = !1, _ = [], v = { openai: {} };
		return {
			stream: s.pipeThrough(new TransformStream({
				start(e) {
					c = new Ci$1(e, {
						generateId: nn$1,
						typeValidation: `if-present`
					}), e.enqueue({
						type: `stream-start`,
						warnings: n
					});
				},
				transform(t, n) {
					if (e.includeRawChunks && n.enqueue({
						type: `raw`,
						rawValue: t.rawValue
					}), !t.success) {
						u = {
							unified: `error`,
							raw: void 0
						}, h = void 0, n.enqueue({
							type: `error`,
							error: t.error
						});
						return;
					}
					let r = t.value;
					if (`error` in r) {
						u = {
							unified: `error`,
							raw: void 0
						}, h = void 0, n.enqueue({
							type: `error`,
							error: gt(r.error) ?? r.error
						});
						return;
					}
					if (!f) {
						let e = It(r);
						Object.values(e).some(Boolean) && (f = !0, n.enqueue({
							type: `response-metadata`,
							...It(r)
						}));
					}
					r.usage != null && (d = r.usage, r.usage.completion_tokens_details?.accepted_prediction_tokens != null && (v.openai.acceptedPredictionTokens = r.usage.completion_tokens_details?.accepted_prediction_tokens), r.usage.completion_tokens_details?.rejected_prediction_tokens != null && (v.openai.rejectedPredictionTokens = r.usage.completion_tokens_details?.rejected_prediction_tokens));
					let i = r.choices[0];
					if (i?.finish_reason != null && (h = i.finish_reason), i?.logprobs != null) {
						let e = i.logprobs.content, t = i.logprobs.refusal;
						(e != null || t != null) && (g = !0, _.push(...e ?? [], ...t ?? []));
					}
					if (i?.delta == null) return;
					let a = i.delta, o = [];
					a.content != null && a.content.length > 0 && o.push(a.content), a.refusal != null && a.refusal.length > 0 && (m = !0, o.push(a.refusal)), o.length === 0 && a.content === `` && o.push(a.content);
					for (let e of o) p ||= (n.enqueue({
						type: `text-start`,
						id: `0`
					}), !0), n.enqueue({
						type: `text-delta`,
						id: `0`,
						delta: e
					});
					if (a.tool_calls != null) for (let e of a.tool_calls) c.processDelta(e);
					if (a.annotations != null) for (let e of a.annotations) n.enqueue({
						type: `source`,
						sourceType: `url`,
						id: nn$1(),
						url: e.url_citation.url,
						title: e.url_citation.title
					});
				},
				flush(e) {
					p && e.enqueue({
						type: `text-end`,
						id: `0`
					}), c.flush(), h != null && (u = {
						unified: Lt({
							finishReason: h,
							hasRefusal: m
						}),
						raw: h
					}), g && (v.openai.logprobs = _), e.enqueue({
						type: `finish`,
						finishReason: u,
						usage: jt(d),
						...v == null ? {} : { providerMetadata: v }
					});
				}
			})),
			request: {
				body: r,
				url: i
			},
			response: { headers: a }
		};
	}
};
function Wt(e) {
	return `error` in e ? !1 : e.choices.some((e) => {
		let t = e.delta;
		return t?.content != null && t.content.length > 0 || t?.refusal != null && t.refusal.length > 0 || t?.tool_calls != null && t.tool_calls.length > 0 || t?.annotations != null && t.annotations.length > 0;
	});
}
function Gt(e) {
	if (e == null) return ut$1();
	let t = e.prompt_tokens ?? 0, n = e.completion_tokens ?? 0;
	return {
		inputTokens: {
			total: e.prompt_tokens ?? void 0,
			noCache: t,
			cacheRead: void 0,
			cacheWrite: void 0
		},
		outputTokens: {
			total: e.completion_tokens ?? void 0,
			text: n,
			reasoning: void 0
		},
		raw: e
	};
}
function Kt({ prompt: e, user: t = `user`, assistant: n = `assistant` }) {
	let r = ``;
	e[0].role === `system` && (r += `${e[0].content}\n\n`, e = e.slice(1));
	for (let { role: i, content: a } of e) switch (i) {
		case `system`: throw new ae({
			message: `Unexpected system message in prompt: ${a}`,
			prompt: e
		});
		case `user`: {
			let e = a.map((e) => {
				if (e.type === `text`) return e.text;
			}).filter(Boolean).join(``);
			r += `${t}:\n${e}\n\n`;
			break;
		}
		case `assistant`: {
			let e = a.map((e) => {
				switch (e.type) {
					case `text`: return e.text;
					case `tool-call`: throw new A({ functionality: `tool-call messages` });
				}
			}).join(``);
			r += `${n}:\n${e}\n\n`;
			break;
		}
		case `tool`: throw new A({ functionality: `tool messages` });
		default: throw Error(`Unsupported role: ${i}`);
	}
	return r += `${n}:\n`, {
		prompt: r,
		stopSequences: [`\n${t}:`]
	};
}
function qt(e) {
	switch (e) {
		case `stop`: return `stop`;
		case `length`: return `length`;
		case `content_filter`: return `content-filter`;
		case `function_call`:
		case `tool_calls`: return `tool-calls`;
		default: return `other`;
	}
}
const Jt = br$1(() => Or$1(Fc.object({
	id: Fc.string().nullish(),
	created: Fc.number().nullish(),
	model: Fc.string().nullish(),
	choices: Fc.array(Fc.object({
		text: Fc.string(),
		finish_reason: Fc.string(),
		logprobs: Fc.object({
			tokens: Fc.array(Fc.string()),
			token_logprobs: Fc.array(Fc.number()),
			top_logprobs: Fc.array(Fc.record(Fc.string(), Fc.number())).nullish()
		}).nullish()
	})),
	usage: Fc.object({
		prompt_tokens: Fc.number(),
		completion_tokens: Fc.number(),
		total_tokens: Fc.number()
	}).nullish()
})));
const Yt = br$1(() => Or$1(Fc.union([Fc.object({
	id: Fc.string().nullish(),
	created: Fc.number().nullish(),
	model: Fc.string().nullish(),
	choices: Fc.array(Fc.object({
		text: Fc.string(),
		finish_reason: Fc.string().nullish(),
		index: Fc.number(),
		logprobs: Fc.object({
			tokens: Fc.array(Fc.string()),
			token_logprobs: Fc.array(Fc.number()),
			top_logprobs: Fc.array(Fc.record(Fc.string(), Fc.number())).nullish()
		}).nullish()
	})),
	usage: Fc.object({
		prompt_tokens: Fc.number(),
		completion_tokens: Fc.number(),
		total_tokens: Fc.number()
	}).nullish()
}), Oe()])));
const Xt = br$1(() => Or$1(Fc.object({
	echo: Fc.boolean().optional(),
	logitBias: Fc.record(Fc.string(), Fc.number()).optional(),
	suffix: Fc.string().optional(),
	user: Fc.string().optional(),
	logprobs: Fc.union([Fc.boolean(), Fc.number()]).optional()
})));
var Zt = class e {
	get providerOptionsName() {
		return this.config.provider.split(`.`)[0].trim();
	}
	static [u](e) {
		return yi$1({
			modelId: e.modelId,
			config: e.config
		});
	}
	static [d](t) {
		return new e(t.modelId, t.config);
	}
	constructor(e, t) {
		this.specificationVersion = `v4`, this.supportedUrls = {}, this.modelId = e, this.config = t;
	}
	get provider() {
		return this.config.provider;
	}
	async getArgs({ prompt: e, maxOutputTokens: t, temperature: n, topP: r, topK: i, frequencyPenalty: a, presencePenalty: o, stopSequences: s, responseFormat: c, tools: l, toolChoice: u, seed: d, providerOptions: f }) {
		let p = [], m = (await Nr$1({
			providerOptions: f,
			namespaces: [`openai`, this.providerOptionsName],
			resolution: `merge`,
			schema: Xt
		})).options ?? {};
		i != null && p.push({
			type: `unsupported`,
			feature: `topK`
		}), l?.length && p.push({
			type: `unsupported`,
			feature: `tools`
		}), u != null && p.push({
			type: `unsupported`,
			feature: `toolChoice`
		}), c != null && c.type !== `text` && p.push({
			type: `unsupported`,
			feature: `responseFormat`,
			details: `JSON response format is not supported.`
		});
		let { prompt: h, stopSequences: g } = Kt({ prompt: e }), _ = [...g ?? [], ...s ?? []];
		return {
			args: {
				model: this.config.requestModelId ?? this.modelId,
				echo: m.echo,
				logit_bias: m.logitBias,
				logprobs: m?.logprobs === !0 ? 0 : m?.logprobs === !1 ? void 0 : m?.logprobs,
				suffix: m.suffix,
				user: m.user,
				max_tokens: t,
				temperature: n,
				top_p: r,
				frequency_penalty: a,
				presence_penalty: o,
				seed: d,
				prompt: h,
				stop: _.length > 0 ? _ : void 0
			},
			warnings: p
		};
	}
	async doGenerate(e) {
		let { args: t, warnings: n } = await this.getArgs(e), { responseHeaders: r, value: i, rawValue: a } = await zr$1({
			url: this.config.url({
				path: `/completions`,
				modelId: this.config.requestModelId ?? this.modelId
			}),
			headers: Ve$1(await qr$1(this.config.headers), e.headers),
			body: t,
			failedResponseHandler: X,
			successfulResponseHandler: ui$1(Jt),
			abortSignal: e.abortSignal,
			fetch: this.config.fetch
		}), o = i.choices[0], s = { openai: {} };
		return o.logprobs != null && (s.openai.logprobs = o.logprobs), {
			content: [{
				type: `text`,
				text: o.text
			}],
			usage: Gt(i.usage),
			finishReason: {
				unified: qt(o.finish_reason),
				raw: o.finish_reason ?? void 0
			},
			request: { body: t },
			response: {
				...lt$1(i),
				headers: r,
				body: a
			},
			providerMetadata: s,
			warnings: n
		};
	}
	async doStream(e) {
		let { args: t, warnings: n } = await this.getArgs(e), r = {
			...t,
			stream: !0,
			stream_options: { include_usage: !0 }
		}, i = this.config.url({
			path: `/completions`,
			modelId: this.config.requestModelId ?? this.modelId
		}), { responseHeaders: a, value: o } = await zr$1({
			url: i,
			headers: Ve$1(await qr$1(this.config.headers), e.headers),
			body: r,
			failedResponseHandler: X,
			successfulResponseHandler: li$1(Yt),
			abortSignal: e.abortSignal,
			fetch: this.config.fetch
		}), s = await _t({
			stream: o,
			getError: (e) => `error` in e ? e.error : void 0,
			isOutputChunk: Qt,
			url: i,
			requestBodyValues: r,
			responseHeaders: a
		}), c = {
			unified: `interrupted`,
			raw: void 0
		}, l = { openai: {} }, u, d = !0;
		return {
			stream: s.pipeThrough(new TransformStream({
				start(e) {
					e.enqueue({
						type: `stream-start`,
						warnings: n
					});
				},
				transform(t, n) {
					if (e.includeRawChunks && n.enqueue({
						type: `raw`,
						rawValue: t.rawValue
					}), !t.success) {
						c = {
							unified: `error`,
							raw: void 0
						}, n.enqueue({
							type: `error`,
							error: t.error
						});
						return;
					}
					let r = t.value;
					if (`error` in r) {
						c = {
							unified: `error`,
							raw: void 0
						}, n.enqueue({
							type: `error`,
							error: gt(r.error) ?? r.error
						});
						return;
					}
					d && (d = !1, n.enqueue({
						type: `response-metadata`,
						...lt$1(r)
					}), n.enqueue({
						type: `text-start`,
						id: `0`
					})), r.usage != null && (u = r.usage);
					let i = r.choices[0];
					i?.finish_reason != null && (c = {
						unified: qt(i.finish_reason),
						raw: i.finish_reason
					}), i?.logprobs != null && (l.openai.logprobs = i.logprobs), i?.text != null && i.text.length > 0 && n.enqueue({
						type: `text-delta`,
						id: `0`,
						delta: i.text
					});
				},
				flush(e) {
					d || e.enqueue({
						type: `text-end`,
						id: `0`
					}), e.enqueue({
						type: `finish`,
						finishReason: c,
						providerMetadata: l,
						usage: Gt(u)
					});
				}
			})),
			request: { body: r },
			response: { headers: a }
		};
	}
};
function Qt(e) {
	return !(`error` in e) && e.choices.some((e) => e.text.length > 0);
}
const $t = br$1(() => Or$1(Fc.object({
	dimensions: Fc.number().optional(),
	user: Fc.string().optional()
})));
const en = br$1(() => Or$1(Fc.object({
	data: Fc.array(Fc.object({ embedding: Fc.array(Fc.number()) })),
	usage: Fc.object({ prompt_tokens: Fc.number() }).nullish()
})));
var tn = class e {
	static [u](e) {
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
		this.specificationVersion = `v4`, this.maxEmbeddingsPerCall = 2048, this[$t$1] = 3e5, this.supportsParallelCalls = !0, this.modelId = e, this.config = t;
	}
	async doEmbed({ values: e, dimensions: t, headers: n, abortSignal: r, providerOptions: i }) {
		if (e.length > this.maxEmbeddingsPerCall) throw new Ee({
			provider: this.provider,
			modelId: this.modelId,
			maxEmbeddingsPerCall: this.maxEmbeddingsPerCall,
			values: e
		});
		let a = await Mr$1({
			provider: `openai`,
			providerOptions: i,
			schema: $t
		}) ?? {}, { responseHeaders: o, value: s, rawValue: c } = await zr$1({
			url: this.config.url({
				path: `/embeddings`,
				modelId: this.modelId
			}),
			headers: Ve$1(await qr$1(this.config.headers), n),
			body: {
				model: this.modelId,
				input: e,
				encoding_format: `float`,
				dimensions: a.dimensions ?? t,
				user: a.user
			},
			failedResponseHandler: X,
			successfulResponseHandler: ui$1(en),
			abortSignal: r,
			fetch: this.config.fetch
		});
		return {
			warnings: [],
			embeddings: s.data.map((e) => e.embedding),
			usage: s.usage ? { tokens: s.usage.prompt_tokens } : void 0,
			response: {
				headers: o,
				body: c
			}
		};
	}
};
const nn = br$1(() => Or$1(Fc.object({
	id: Fc.string(),
	object: Fc.string().nullish(),
	bytes: Fc.number().nullish(),
	created_at: Fc.number().nullish(),
	filename: Fc.string().nullish(),
	purpose: Fc.string().nullish(),
	status: Fc.string().nullish(),
	expires_at: Fc.number().nullish()
})));
const rn = br$1(() => Or$1(Fc.object({
	id: Fc.string(),
	object: Fc.string().nullish(),
	deleted: Fc.boolean()
})));
const an = br$1(() => Or$1(Fc.object({
	purpose: Fc.string().optional(),
	expiresAfter: Fc.number().optional()
})));
var on = class {
	get provider() {
		return this.config.provider;
	}
	constructor(e) {
		this.config = e, this.specificationVersion = `v4`;
	}
	getFileId(e) {
		let t = e.openai;
		if (t == null || t.trim() === ``) throw new T({
			argument: `file`,
			message: `file reference is missing an 'openai' file id.`
		});
		return t;
	}
	async getHeaders(e) {
		return Ve$1(await qr$1(this.config.headers), e);
	}
	async uploadFile({ data: e, mediaType: t, filename: n, abortSignal: r, headers: i, providerOptions: a }) {
		let o;
		try {
			o = await Mr$1({
				provider: `openai`,
				providerOptions: a,
				schema: an
			});
		} catch (t) {
			throw e.type === `stream` && await e.stream.cancel(t).catch(() => {}), t;
		}
		let s = o?.purpose ?? `assistants`, c = await this.getHeaders(i), l = `${this.config.baseURL}/files`, u;
		if (e.type === `stream`) {
			let i = [{
				type: `field`,
				name: `purpose`,
				value: s
			}];
			o?.expiresAfter != null && i.push({
				type: `field`,
				name: `expires_after[anchor]`,
				value: `created_at`
			}, {
				type: `field`,
				name: `expires_after[seconds]`,
				value: String(o.expiresAfter)
			}), i.push({
				type: `file`,
				name: `file`,
				filename: n,
				mediaType: t,
				content: e.stream
			}), {value: u} = await Lr$1({
				url: l,
				headers: c,
				parts: i,
				failedResponseHandler: X,
				successfulResponseHandler: ui$1(nn),
				abortSignal: r,
				fetch: this.config.fetch
			});
		} else {
			let i = ot$1(e), a = new Blob([i], { type: t }), d = new FormData();
			n == null ? d.append(`file`, a) : d.append(`file`, a, n), d.append(`purpose`, s), o?.expiresAfter != null && (d.append(`expires_after[anchor]`, `created_at`), d.append(`expires_after[seconds]`, String(o.expiresAfter))), {value: u} = await Br$1({
				url: l,
				headers: c,
				formData: d,
				failedResponseHandler: X,
				successfulResponseHandler: ui$1(nn),
				abortSignal: r,
				fetch: this.config.fetch
			});
		}
		return {
			warnings: [],
			providerReference: { openai: u.id },
			...u.filename ?? n ? { filename: u.filename ?? n } : {},
			...t == null ? {} : { mediaType: t },
			...u.bytes == null ? {} : { byteSize: u.bytes },
			...u.created_at == null ? {} : { createdAt: /* @__PURE__ */ new Date(u.created_at * 1e3) },
			...u.expires_at == null ? {} : { expiresAt: /* @__PURE__ */ new Date(u.expires_at * 1e3) },
			providerMetadata: { openai: this.toFileMetadata(u) }
		};
	}
	async getFileMetadata({ file: e, abortSignal: t, headers: n }) {
		let r = this.getFileId(e), { value: i } = await an$1({
			url: `${this.config.baseURL}/files/${tn$1(r)}`,
			headers: await this.getHeaders(n),
			failedResponseHandler: X,
			successfulResponseHandler: ui$1(nn),
			abortSignal: t,
			fetch: this.config.fetch,
			validateUrl: !1
		});
		return {
			warnings: [],
			providerReference: { openai: i.id },
			...i.filename == null ? {} : { filename: i.filename },
			...i.bytes == null ? {} : { byteSize: i.bytes },
			...i.created_at == null ? {} : { createdAt: /* @__PURE__ */ new Date(i.created_at * 1e3) },
			...i.expires_at == null ? {} : { expiresAt: /* @__PURE__ */ new Date(i.expires_at * 1e3) },
			providerMetadata: { openai: this.toFileMetadata(i) }
		};
	}
	async downloadFile({ file: e, abortSignal: t, headers: n }) {
		let r = this.getFileId(e), { value: i, responseHeaders: a } = await an$1({
			url: `${this.config.baseURL}/files/${tn$1(r)}/content`,
			headers: await this.getHeaders(n),
			failedResponseHandler: X,
			successfulResponseHandler: mi$1(),
			abortSignal: t,
			fetch: this.config.fetch,
			validateUrl: !1
		}), o = a?.[`content-type`]?.split(`;`)[0].trim();
		return {
			warnings: [],
			content: i,
			...o ? { mediaType: o } : {}
		};
	}
	async deleteFile({ file: e, abortSignal: t, headers: n }) {
		let r = this.getFileId(e), { value: i } = await bt$1({
			url: `${this.config.baseURL}/files/${tn$1(r)}`,
			headers: await this.getHeaders(n),
			failedResponseHandler: X,
			successfulResponseHandler: ui$1(rn),
			abortSignal: t,
			fetch: this.config.fetch
		});
		return {
			warnings: [],
			providerReference: { openai: i.id },
			deleted: i.deleted
		};
	}
	toFileMetadata(e) {
		return {
			...e.filename == null ? {} : { filename: e.filename },
			...e.purpose == null ? {} : { purpose: e.purpose },
			...e.bytes == null ? {} : { bytes: e.bytes },
			...e.created_at == null ? {} : { createdAt: e.created_at },
			...e.status == null ? {} : { status: e.status },
			...e.expires_at == null ? {} : { expiresAt: e.expires_at }
		};
	}
};
const sn = br$1(() => Or$1(Fc.object({
	created: Fc.number().nullish(),
	data: Fc.array(Fc.object({
		b64_json: Fc.string(),
		revised_prompt: Fc.string().nullish()
	})),
	background: Fc.string().nullish(),
	output_format: Fc.string().nullish(),
	size: Fc.string().nullish(),
	quality: Fc.string().nullish(),
	usage: Fc.object({
		input_tokens: Fc.number().nullish(),
		output_tokens: Fc.number().nullish(),
		total_tokens: Fc.number().nullish(),
		input_tokens_details: Fc.object({
			image_tokens: Fc.number().nullish(),
			text_tokens: Fc.number().nullish()
		}).nullish()
	}).nullish()
})));
function cn(e) {
	return pt(e).requestConfig.image.responseFormat === `provider-default`;
}
function ln(e) {
	return pt(e).capabilities.image.maxImagesPerCall ?? 1;
}
const un = () => Fc.object({
	quality: Fc.enum([
		`standard`,
		`hd`,
		`low`,
		`medium`,
		`high`,
		`xhigh`,
		`max`,
		`auto`
	]).optional(),
	background: Fc.enum([
		`transparent`,
		`opaque`,
		`auto`
	]).optional(),
	outputFormat: Fc.enum([
		`png`,
		`jpeg`,
		`webp`
	]).optional(),
	complexity: Fc.enum([
		`low`,
		`medium`,
		`high`
	]).optional(),
	outputCompression: Fc.number().int().min(0).max(100).optional(),
	user: Fc.string().optional(),
	safetyIdentifier: Fc.string().max(128).optional()
});
br$1(() => Or$1(un()));
const dn = () => un().extend({
	style: Fc.enum([`vivid`, `natural`]).optional(),
	outputFormat: Fc.enum([
		`png`,
		`jpeg`,
		`webp`,
		`gif`
	]).optional(),
	frameCount: Fc.number().int().min(2).max(64).optional(),
	frameDurationMs: Fc.number().int().min(20).max(2e3).optional(),
	moderation: Fc.enum([`auto`, `low`]).optional()
}).shape;
const fn = br$1(() => Or$1(Fc.object(dn())));
const pn = () => un().extend({
	inputFidelity: Fc.enum([`high`, `low`]).optional(),
	markup: Fc.string().optional(),
	moderation: Fc.enum([`auto`, `low`]).optional()
}).shape;
const mn = br$1(() => Or$1(Fc.object(pn())));
var hn = class e {
	static [u](e) {
		return yi$1({
			modelId: e.modelId,
			config: e.config
		});
	}
	static [d](t) {
		return new e(t.modelId, t.config);
	}
	get maxImagesPerCall() {
		return ln(this.modelId);
	}
	get supportsFileInputs() {
		if (this.config.imageInputCapabilities != null) return this.config.imageInputCapabilities.supportsFileInputs;
		let e = pt(this.modelId).capabilities.image.fileInput;
		return typeof e == `boolean` ? e : void 0;
	}
	get supportsMaskInputs() {
		if (this.config.imageInputCapabilities != null) return this.config.imageInputCapabilities.supportsMaskInputs;
		let e = pt(this.modelId).capabilities.image.maskInput;
		return typeof e == `boolean` ? e : void 0;
	}
	get provider() {
		return this.config.provider;
	}
	constructor(e, t) {
		this.modelId = e, this.config = t, this.specificationVersion = `v4`;
	}
	async doGenerate({ prompt: e, files: n, mask: r, n: i, size: a, aspectRatio: o, seed: s, providerOptions: c, headers: l, abortSignal: u }) {
		let d = [];
		o != null && d.push({
			type: `unsupported`,
			feature: `aspectRatio`,
			details: "This model does not support aspect ratio. Use `size` instead."
		}), s != null && d.push({
			type: `unsupported`,
			feature: `seed`
		});
		let p = this.config._internal?.currentDate?.() ?? /* @__PURE__ */ new Date();
		if (n != null) {
			let o = await Mr$1({
				provider: `openai`,
				providerOptions: c,
				schema: mn
			}) ?? {};
			if (r != null && o.markup != null) throw new T({
				argument: `providerOptions.openai.markup`,
				message: "`markup` cannot be combined with `mask`."
			});
			let { value: s, responseHeaders: m } = await Br$1({
				url: this.config.url({
					path: `/images/edits`,
					modelId: this.modelId
				}),
				headers: Ve$1(await qr$1(this.config.headers), l),
				formData: ct$1({
					model: this.modelId,
					prompt: e,
					image: await Promise.all(n.map((e) => e.type === `file` ? new Blob([e.data instanceof Uint8Array ? new Blob([e.data], { type: e.mediaType }) : new Blob([et$1(e.data)], { type: e.mediaType })], { type: e.mediaType }) : Qt$1(e.url, {
						abortSignal: u,
						fetch: this.config.downloadFetch ?? this.config.fetch
					}))),
					mask: r == null ? void 0 : await vn(r, u, this.config.downloadFetch ?? this.config.fetch),
					markup: o.markup == null ? void 0 : await _n(o.markup, u, this.config.downloadFetch ?? this.config.fetch),
					n: i,
					size: a,
					quality: o.quality,
					background: o.background,
					output_format: o.outputFormat,
					output_compression: o.outputCompression,
					complexity: o.complexity,
					input_fidelity: o.inputFidelity,
					moderation: o.moderation,
					user: o.user,
					safety_identifier: o.safetyIdentifier
				}),
				failedResponseHandler: X,
				successfulResponseHandler: ui$1(sn),
				abortSignal: u,
				fetch: this.config.fetch
			});
			return {
				images: s.data.map((e) => e.b64_json),
				warnings: d,
				usage: s.usage == null ? void 0 : {
					inputTokens: s.usage.input_tokens ?? void 0,
					outputTokens: s.usage.output_tokens ?? void 0,
					totalTokens: s.usage.total_tokens ?? void 0
				},
				response: {
					timestamp: p,
					modelId: this.modelId,
					headers: m
				},
				providerMetadata: { openai: { images: s.data.map((e, t) => ({
					...e.revised_prompt ? { revisedPrompt: e.revised_prompt } : {},
					created: s.created ?? void 0,
					size: s.size ?? void 0,
					quality: s.quality ?? void 0,
					background: s.background ?? void 0,
					outputFormat: s.output_format ?? void 0,
					...gn(s.usage?.input_tokens_details, t, s.data.length)
				})) } }
			};
		}
		let m = await Mr$1({
			provider: `openai`,
			providerOptions: c,
			schema: fn
		}) ?? {}, { value: h, responseHeaders: g } = await zr$1({
			url: this.config.url({
				path: `/images/generations`,
				modelId: this.modelId
			}),
			headers: Ve$1(await qr$1(this.config.headers), l),
			body: {
				model: this.modelId,
				prompt: e,
				n: i,
				size: a,
				quality: m.quality,
				style: m.style,
				background: m.background,
				moderation: m.moderation,
				output_format: m.outputFormat,
				output_compression: m.outputCompression,
				complexity: m.complexity,
				frame_count: m.frameCount,
				frame_duration_ms: m.frameDurationMs,
				user: m.user,
				safety_identifier: m.safetyIdentifier,
				...cn(this.modelId) ? {} : { response_format: `b64_json` }
			},
			failedResponseHandler: X,
			successfulResponseHandler: ui$1(sn),
			abortSignal: u,
			fetch: this.config.fetch
		});
		return {
			images: h.data.map((e) => e.b64_json),
			warnings: d,
			usage: h.usage == null ? void 0 : {
				inputTokens: h.usage.input_tokens ?? void 0,
				outputTokens: h.usage.output_tokens ?? void 0,
				totalTokens: h.usage.total_tokens ?? void 0
			},
			response: {
				timestamp: p,
				modelId: this.modelId,
				headers: g
			},
			providerMetadata: { openai: { images: h.data.map((e, t) => ({
				...e.revised_prompt ? { revisedPrompt: e.revised_prompt } : {},
				created: h.created ?? void 0,
				size: h.size ?? void 0,
				quality: h.quality ?? void 0,
				background: h.background ?? void 0,
				outputFormat: h.output_format ?? void 0,
				...gn(h.usage?.input_tokens_details, t, h.data.length)
			})) } }
		};
	}
};
function gn(e, t, n) {
	if (e == null) return {};
	let r = {};
	if (e.image_tokens != null) {
		let i = Math.floor(e.image_tokens / n), a = e.image_tokens - i * (n - 1);
		r.imageTokens = t === n - 1 ? a : i;
	}
	if (e.text_tokens != null) {
		let i = Math.floor(e.text_tokens / n), a = e.text_tokens - i * (n - 1);
		r.textTokens = t === n - 1 ? a : i;
	}
	return r;
}
async function _n(e, n, r) {
	let i = /^data:([^;,]*)(;base64)?,(.*)$/s.exec(e);
	if (i == null) return Qt$1(e, {
		abortSignal: n,
		fetch: r
	});
	if (i[2] == null) throw new T({
		argument: `providerOptions.openai.markup`,
		message: "`markup` data URLs must be base64 encoded."
	});
	return new Blob([et$1(i[3])], { type: i[1] || `image/png` });
}
async function vn(e, n, r) {
	if (!e) return;
	if (e.type === `url`) return Qt$1(e.url, {
		abortSignal: n,
		fetch: r
	});
	let i = e.data instanceof Uint8Array ? e.data : et$1(e.data);
	return new Blob([i], { type: e.mediaType });
}
const yn = br$1(() => Or$1(Fc.object({
	callId: Fc.string(),
	operation: Fc.discriminatedUnion(`type`, [
		Fc.object({
			type: Fc.literal(`create_file`),
			path: Fc.string(),
			diff: Fc.string()
		}),
		Fc.object({
			type: Fc.literal(`delete_file`),
			path: Fc.string()
		}),
		Fc.object({
			type: Fc.literal(`update_file`),
			path: Fc.string(),
			diff: Fc.string()
		})
	])
})));
const bn = br$1(() => Or$1(Fc.object({
	status: Fc.enum([`completed`, `failed`]),
	output: Fc.string().optional()
})));
br$1(() => Or$1(Fc.object({})));
const xn = Gr$1({
	id: `openai.apply_patch`,
	inputSchema: yn,
	outputSchema: bn
});
function Sn(e, t, n = !1) {
	if (e === `mcp`) return {
		...t,
		...t.authorization == null ? {} : { authorization: `[redacted]` },
		...wn(t.headers) ? { headers: Object.fromEntries(Object.keys(t.headers).map((e) => [e, `[redacted]`])) } : {}
	};
	let r = e === `code_interpreter` ? `container` : e === `shell` ? `environment` : void 0;
	if (r == null || !wn(t[r])) return t;
	let i = t[r], a = n ? `network_policy` : `networkPolicy`, o = n ? `domain_secrets` : `domainSecrets`, s = i[a];
	return !wn(s) || !Array.isArray(s[o]) ? t : {
		...t,
		[r]: {
			...i,
			[a]: {
				...s,
				[o]: s[o].map((e) => wn(e) && `value` in e ? {
					...e,
					value: `[redacted]`
				} : e)
			}
		}
	};
}
function Cn(e) {
	return !wn(e) || !Array.isArray(e.tools) ? e : Q$1(e, (e) => ({
		...e,
		tools: e.tools.map((e) => wn(e) ? Sn(e.type, e, !0) : e)
	}));
}
function wn(e) {
	return typeof e == `object` && !!e && !Array.isArray(e);
}
const Tn = br$1(() => Or$1(Fc.object({
	code: Fc.string().nullish(),
	containerId: Fc.string()
})));
const En = br$1(() => Or$1(Fc.object({ outputs: Fc.array(Fc.discriminatedUnion(`type`, [Fc.object({
	type: Fc.literal(`logs`),
	logs: Fc.string()
}), Fc.object({
	type: Fc.literal(`image`),
	url: Fc.string()
})])).nullish() })));
const Dn = br$1(() => Or$1(Fc.object({ container: Fc.union([Fc.string(), Fc.object({
	fileIds: Fc.array(Fc.string()).optional(),
	memoryLimit: Fc.enum([
		`1g`,
		`4g`,
		`16g`,
		`64g`
	]).optional(),
	networkPolicy: Fc.discriminatedUnion(`type`, [Fc.object({ type: Fc.literal(`disabled`) }), Fc.object({
		type: Fc.literal(`allowlist`),
		allowedDomains: Fc.array(Fc.string()),
		domainSecrets: Fc.array(Fc.object({
			domain: Fc.string(),
			name: Fc.string(),
			value: Fc.string()
		})).optional()
	})]).optional()
})]).optional() })));
const On = Kr$1({
	id: `openai.code_interpreter`,
	redactArgs: (e) => Sn(`code_interpreter`, e),
	inputSchema: Tn,
	outputSchema: En
});
const kn = (e = {}) => On(e);
const An = () => Fc.object({
	id: Fc.string(),
	code: Fc.string().optional(),
	message: Fc.string().optional()
});
const jn = () => Fc.discriminatedUnion(`type`, [
	Fc.object({
		type: Fc.literal(`click`),
		button: Fc.enum([
			`left`,
			`right`,
			`wheel`,
			`back`,
			`forward`
		]),
		x: Fc.number(),
		y: Fc.number(),
		keys: Fc.array(Fc.string()).optional()
	}),
	Fc.object({
		type: Fc.literal(`double_click`),
		x: Fc.number(),
		y: Fc.number(),
		keys: Fc.array(Fc.string()).optional()
	}),
	Fc.object({
		type: Fc.literal(`drag`),
		path: Fc.array(Fc.object({
			x: Fc.number(),
			y: Fc.number()
		})),
		keys: Fc.array(Fc.string()).optional()
	}),
	Fc.object({
		type: Fc.literal(`keypress`),
		keys: Fc.array(Fc.string())
	}),
	Fc.object({
		type: Fc.literal(`move`),
		x: Fc.number(),
		y: Fc.number(),
		keys: Fc.array(Fc.string()).optional()
	}),
	Fc.object({ type: Fc.literal(`screenshot`) }),
	Fc.object({
		type: Fc.literal(`scroll`),
		x: Fc.number(),
		y: Fc.number(),
		scrollX: Fc.number(),
		scrollY: Fc.number(),
		keys: Fc.array(Fc.string()).optional()
	}),
	Fc.object({
		type: Fc.literal(`type`),
		text: Fc.string()
	}),
	Fc.object({ type: Fc.literal(`wait`) })
]);
const Mn = br$1(() => Or$1(Fc.object({
	actions: Fc.array(jn()),
	pendingSafetyChecks: Fc.array(An()),
	status: Fc.enum([
		`in_progress`,
		`completed`,
		`incomplete`
	])
})));
const Nn = br$1(() => Or$1(Fc.object({
	output: Fc.union([Fc.object({
		type: Fc.literal(`computer_screenshot`),
		imageUrl: Fc.string(),
		fileId: Fc.string().optional(),
		detail: Fc.enum([
			`auto`,
			`low`,
			`high`,
			`original`
		]).optional()
	}), Fc.object({
		type: Fc.literal(`computer_screenshot`),
		fileId: Fc.string(),
		imageUrl: Fc.string().optional(),
		detail: Fc.enum([
			`auto`,
			`low`,
			`high`,
			`original`
		]).optional()
	})]),
	acknowledgedSafetyChecks: Fc.array(An()).optional()
})));
const Pn = Gr$1({
	id: `openai.computer`,
	inputSchema: Mn,
	outputSchema: Nn
});
const Fn = (e = {}) => Pn(e);
const In = br$1(() => Or$1(Fc.object({
	description: Fc.string().optional(),
	async: Fc.boolean().optional(),
	format: Fc.union([Fc.object({
		type: Fc.literal(`grammar`),
		syntax: Fc.enum([`regex`, `lark`]),
		definition: Fc.string()
	}), Fc.object({ type: Fc.literal(`text`) })]).optional()
})));
const Ln = br$1(() => Or$1(Fc.string()));
const Rn = Wr$1({
	id: `openai.custom`,
	inputSchema: Ln
});
const zn = (e) => Rn(e);
const Bn = () => Fc.object({
	key: Fc.string(),
	type: Fc.enum([
		`eq`,
		`ne`,
		`gt`,
		`gte`,
		`lt`,
		`lte`,
		`in`,
		`nin`
	]),
	value: Fc.union([
		Fc.string(),
		Fc.number(),
		Fc.boolean(),
		Fc.array(Fc.string())
	])
});
let Vn;
const Hn = () => Vn ??= Fc.object({
	type: Fc.enum([`and`, `or`]),
	filters: Fc.array(Fc.union([Bn(), Fc.lazy(() => Hn())]))
});
const Un = br$1(() => Or$1(Fc.object({
	vectorStoreIds: Fc.array(Fc.string()),
	maxNumResults: Fc.number().optional(),
	ranking: Fc.object({
		ranker: Fc.string().optional(),
		scoreThreshold: Fc.number().optional()
	}).optional(),
	filters: Fc.union([Bn(), Hn()]).optional()
})));
const Wn = br$1(() => Or$1(Fc.object({
	queries: Fc.array(Fc.string()),
	results: Fc.array(Fc.object({
		attributes: Fc.record(Fc.string(), Fc.unknown()),
		fileId: Fc.string(),
		filename: Fc.string(),
		score: Fc.number(),
		text: Fc.string()
	})).nullable()
})));
const Gn = Kr$1({
	id: `openai.file_search`,
	inputSchema: Fc.object({}),
	outputSchema: Wn
});
const Kn = br$1(() => Or$1(Fc.object({
	action: Fc.enum([
		`generate`,
		`edit`,
		`auto`
	]).optional(),
	background: Fc.enum([
		`auto`,
		`opaque`,
		`transparent`
	]).optional(),
	inputFidelity: Fc.enum([`low`, `high`]).optional(),
	inputImageMask: Fc.object({
		fileId: Fc.string().optional(),
		imageUrl: Fc.string().optional()
	}).optional(),
	model: Fc.string().optional(),
	moderation: Fc.enum([`auto`, `low`]).optional(),
	outputCompression: Fc.number().int().min(0).max(100).optional(),
	outputFormat: Fc.enum([
		`png`,
		`jpeg`,
		`webp`
	]).optional(),
	partialImages: Fc.number().int().min(0).max(3).optional(),
	quality: Fc.enum([
		`auto`,
		`low`,
		`medium`,
		`high`,
		`xhigh`,
		`max`
	]).optional(),
	size: Fc.union([Fc.enum([
		`1024x1024`,
		`1024x1536`,
		`1536x1024`,
		`auto`
	]), Fc.string().regex(/^\d+x\d+$/)]).optional()
}).strict()));
const qn = br$1(() => Or$1(Fc.object({})));
const Jn = br$1(() => Or$1(Fc.object({ result: Fc.string() })));
const Yn = Kr$1({
	id: `openai.image_generation`,
	inputSchema: qn,
	outputSchema: Jn
});
const Xn = (e = {}) => Yn(e);
const Zn = br$1(() => Or$1(Fc.object({ action: Fc.object({
	type: Fc.literal(`exec`),
	command: Fc.array(Fc.string()),
	timeoutMs: Fc.number().optional(),
	user: Fc.string().optional(),
	workingDirectory: Fc.string().optional(),
	env: Fc.record(Fc.string(), Fc.string()).optional()
}) })));
const Qn = br$1(() => Or$1(Fc.object({ output: Fc.string() })));
const $n = Gr$1({
	id: `openai.local_shell`,
	inputSchema: Zn,
	outputSchema: Qn
});
const er = br$1(() => Or$1(Fc.object({ action: Fc.object({
	commands: Fc.array(Fc.string()),
	timeoutMs: Fc.number().optional(),
	maxOutputLength: Fc.number().optional()
}) })));
const tr = br$1(() => Or$1(Fc.object({
	maxOutputLength: Fc.number().optional(),
	output: Fc.array(Fc.object({
		stdout: Fc.string(),
		stderr: Fc.string(),
		outcome: Fc.discriminatedUnion(`type`, [Fc.object({ type: Fc.literal(`timeout`) }), Fc.object({
			type: Fc.literal(`exit`),
			exitCode: Fc.number()
		})])
	}))
})));
const nr = () => Fc.array(Fc.discriminatedUnion(`type`, [Fc.object({
	type: Fc.literal(`skillReference`),
	providerReference: Fc.record(Fc.string(), Fc.string()),
	version: Fc.string().optional()
}), Fc.object({
	type: Fc.literal(`inline`),
	name: Fc.string(),
	description: Fc.string(),
	source: Fc.object({
		type: Fc.literal(`base64`),
		mediaType: Fc.literal(`application/zip`),
		data: Fc.string()
	})
})])).optional();
const rr = br$1(() => Or$1(Fc.object({ environment: Fc.union([
	Fc.object({
		type: Fc.literal(`containerAuto`),
		fileIds: Fc.array(Fc.string()).optional(),
		memoryLimit: Fc.enum([
			`1g`,
			`4g`,
			`16g`,
			`64g`
		]).optional(),
		networkPolicy: Fc.discriminatedUnion(`type`, [Fc.object({ type: Fc.literal(`disabled`) }), Fc.object({
			type: Fc.literal(`allowlist`),
			allowedDomains: Fc.array(Fc.string()),
			domainSecrets: Fc.array(Fc.object({
				domain: Fc.string(),
				name: Fc.string(),
				value: Fc.string()
			})).optional()
		})]).optional(),
		skills: nr()
	}),
	Fc.object({
		type: Fc.literal(`containerReference`),
		containerId: Fc.string()
	}),
	Fc.object({
		type: Fc.literal(`local`).optional(),
		skills: Fc.array(Fc.object({
			name: Fc.string(),
			description: Fc.string(),
			path: Fc.string()
		})).optional()
	})
]).optional() })));
const ir = Gr$1({
	id: `openai.shell`,
	redactArgs: (e) => Sn(`shell`, e),
	inputSchema: er,
	outputSchema: tr
});
const ar = br$1(() => Or$1(Fc.object({
	execution: Fc.enum([`server`, `client`]).optional(),
	description: Fc.string().optional(),
	parameters: Fc.record(Fc.string(), Fc.unknown()).optional()
})));
const or = br$1(() => Or$1(Fc.object({
	arguments: Fc.unknown().optional(),
	call_id: Fc.string().nullish()
})));
const sr = br$1(() => Or$1(Fc.object({ tools: Fc.array(Fc.record(Fc.string(), Fc.unknown())) })));
const cr = Gr$1({
	id: `openai.tool_search`,
	inputSchema: or,
	outputSchema: sr
});
const lr = (e = {}) => cr(e);
const ur = br$1(() => Or$1(Fc.object({
	externalWebAccess: Fc.boolean().optional(),
	filters: Fc.object({
		allowedDomains: Fc.array(Fc.string()).optional(),
		blockedDomains: Fc.array(Fc.string()).optional()
	}).optional(),
	searchContextSize: Fc.enum([
		`low`,
		`medium`,
		`high`
	]).optional(),
	userLocation: Fc.object({
		type: Fc.literal(`approximate`),
		country: Fc.string().optional(),
		city: Fc.string().optional(),
		region: Fc.string().optional(),
		timezone: Fc.string().optional()
	}).optional()
})));
const dr = br$1(() => Or$1(Fc.object({})));
const fr = br$1(() => Or$1(Fc.object({
	action: Fc.discriminatedUnion(`type`, [
		Fc.object({
			type: Fc.literal(`search`),
			query: Fc.string().optional(),
			queries: Fc.array(Fc.string()).optional()
		}),
		Fc.object({
			type: Fc.literal(`openPage`),
			url: Fc.string().nullish()
		}),
		Fc.object({
			type: Fc.literal(`findInPage`),
			url: Fc.string().nullish(),
			pattern: Fc.string().nullish()
		})
	]).optional(),
	sources: Fc.array(Fc.discriminatedUnion(`type`, [Fc.object({
		type: Fc.literal(`url`),
		url: Fc.string()
	}), Fc.object({
		type: Fc.literal(`api`),
		name: Fc.string()
	})])).optional()
})));
const pr = Kr$1({
	id: `openai.web_search`,
	inputSchema: dr,
	outputSchema: fr
});
const mr = (e = {}) => pr(e);
const hr = br$1(() => Or$1(Fc.object({
	searchContextSize: Fc.enum([
		`low`,
		`medium`,
		`high`
	]).optional(),
	userLocation: Fc.object({
		type: Fc.literal(`approximate`),
		country: Fc.string().optional(),
		city: Fc.string().optional(),
		region: Fc.string().optional(),
		timezone: Fc.string().optional()
	}).optional()
})));
const gr = br$1(() => Or$1(Fc.object({})));
const _r = br$1(() => Or$1(Fc.object({ action: Fc.discriminatedUnion(`type`, [
	Fc.object({
		type: Fc.literal(`search`),
		query: Fc.string().optional()
	}),
	Fc.object({
		type: Fc.literal(`openPage`),
		url: Fc.string().nullish()
	}),
	Fc.object({
		type: Fc.literal(`findInPage`),
		url: Fc.string().nullish(),
		pattern: Fc.string().nullish()
	})
]).optional() })));
const vr = Kr$1({
	id: `openai.web_search_preview`,
	inputSchema: gr,
	outputSchema: _r
});
let yr;
const br = () => yr ??= Fc.lazy(() => Fc.union([
	Fc.string(),
	Fc.number(),
	Fc.boolean(),
	Fc.null(),
	Fc.array(br()),
	Fc.record(Fc.string(), br())
]));
const xr = br$1(() => Or$1(Fc.object({
	serverLabel: Fc.string(),
	allowedTools: Fc.union([Fc.array(Fc.string()), Fc.object({
		readOnly: Fc.boolean().optional(),
		toolNames: Fc.array(Fc.string()).optional()
	})]).optional(),
	authorization: Fc.string().optional(),
	connectorId: Fc.string().optional(),
	headers: Fc.record(Fc.string(), Fc.string()).optional(),
	requireApproval: Fc.union([Fc.enum([`always`, `never`]), Fc.object({ never: Fc.object({ toolNames: Fc.array(Fc.string()).optional() }).optional() })]).optional(),
	serverDescription: Fc.string().optional(),
	serverUrl: Fc.string().optional(),
	tunnelId: Fc.string().optional()
}).refine((e) => e.serverUrl != null || e.connectorId != null || e.tunnelId != null, `One of serverUrl, connectorId, or tunnelId must be provided.`).refine((e) => e.tunnelId == null || e.serverUrl == null && e.connectorId == null, `tunnelId cannot be combined with serverUrl or connectorId.`)));
const Sr = br$1(() => Or$1(Fc.object({})));
const Cr = br$1(() => Or$1(Fc.object({
	type: Fc.literal(`call`),
	serverLabel: Fc.string(),
	name: Fc.string(),
	arguments: Fc.string(),
	output: Fc.string().nullish(),
	error: Fc.union([Fc.string(), br()]).optional()
})));
const wr = Kr$1({
	id: `openai.mcp`,
	redactArgs: (e) => Sn(`mcp`, e),
	inputSchema: Sr,
	outputSchema: Cr
});
const Tr = (e) => wr(e);
const Er = br$1(() => Or$1(Fc.object({
	code: Fc.string(),
	fingerprint: Fc.string()
})));
const Dr = br$1(() => Or$1(Fc.object({
	result: Fc.string(),
	status: Fc.enum([`completed`, `incomplete`])
})));
const Or = Kr$1({
	id: `openai.programmatic_tool_calling`,
	inputSchema: Er,
	outputSchema: Dr,
	supportsDeferredResults: !0
});
const kr = {
	applyPatch: xn,
	customTool: zn,
	codeInterpreter: kn,
	computer: Fn,
	fileSearch: Gn,
	imageGeneration: Xn,
	localShell: $n,
	shell: ir,
	webSearchPreview: vr,
	webSearch: mr,
	mcp: Tr,
	programmaticToolCalling: () => Ei$1(Or({}), {
		type: `provider`,
		prepareProviderOptions: (e) => {
			let t = e?.openai;
			return {
				...e,
				openai: {
					...t,
					allowedCallers: [.../* @__PURE__ */ new Set([...t?.allowedCallers ?? [], `programmatic`])]
				}
			};
		}
	}),
	toolSearch: lr
};
function Ar(e) {
	if (e == null) return ut$1();
	let t = e.input_tokens, n = e.output_tokens, r = e.input_tokens_details?.cached_tokens ?? 0, i = e.input_tokens_details?.cache_write_tokens ?? void 0, a = e.output_tokens_details?.reasoning_tokens ?? 0;
	return {
		inputTokens: {
			total: t,
			noCache: t - r - (i ?? 0),
			cacheRead: r,
			cacheWrite: i
		},
		outputTokens: {
			total: n,
			text: n - a,
			reasoning: a
		},
		raw: e
	};
}
function jr({ finishReason: e, hasFunctionCall: t, hasRefusal: n = !1 }) {
	switch (e) {
		case void 0:
		case null: return t ? `tool-calls` : n ? `content-filter` : `stop`;
		case `max_output_tokens`: return `length`;
		case `content_filter`: return `content-filter`;
		default: return t ? `tool-calls` : `other`;
	}
}
let Mr;
const Nr = () => Mr ??= Fc.lazy(() => Fc.union([
	Fc.string(),
	Fc.number(),
	Fc.boolean(),
	Fc.null(),
	Fc.array(Nr()),
	Fc.record(Fc.string(), Nr().optional())
]));
const Pr = () => Fc.record(Fc.string(), Nr().optional());
const Fr = () => Fc.object({
	type: Fc.string(),
	reason: Fc.string().nullish(),
	cache_missed_tokens: Fc.number().nullish(),
	comparison_reusable_tokens: Fc.number().nullish()
});
const Ir = () => Fc.intersection(Pr(), Fc.object({
	input_tokens: Fc.number(),
	input_tokens_details: Fc.intersection(Pr(), Fc.object({
		cached_tokens: Fc.number().nullish(),
		cache_write_tokens: Fc.number().nullish(),
		cache_write_tokens_details: Fc.intersection(Pr(), Fc.object({
			ttl_30m_tokens: Fc.number().nullish(),
			ttl_12h_tokens: Fc.number().nullish()
		})).nullish(),
		orchestration_input_tokens: Fc.number().nullish(),
		orchestration_input_cached_tokens: Fc.number().nullish()
	})).nullish(),
	output_tokens: Fc.number(),
	output_tokens_details: Fc.intersection(Pr(), Fc.object({
		reasoning_tokens: Fc.number().nullish(),
		orchestration_output_tokens: Fc.number().nullish()
	})).nullish(),
	total_tokens: Fc.number().optional()
}));
const Lr = () => Fc.object({
	id: Fc.string(),
	code: Fc.string().nullish(),
	message: Fc.string().nullish()
});
const Rr = () => Fc.discriminatedUnion(`type`, [
	Fc.object({
		type: Fc.literal(`click`),
		button: Fc.enum([
			`left`,
			`right`,
			`wheel`,
			`back`,
			`forward`
		]),
		x: Fc.number(),
		y: Fc.number(),
		keys: Fc.array(Fc.string()).nullish()
	}),
	Fc.object({
		type: Fc.literal(`double_click`),
		x: Fc.number(),
		y: Fc.number(),
		keys: Fc.array(Fc.string()).nullish()
	}),
	Fc.object({
		type: Fc.literal(`drag`),
		path: Fc.array(Fc.object({
			x: Fc.number(),
			y: Fc.number()
		})),
		keys: Fc.array(Fc.string()).nullish()
	}),
	Fc.object({
		type: Fc.literal(`keypress`),
		keys: Fc.array(Fc.string())
	}),
	Fc.object({
		type: Fc.literal(`move`),
		x: Fc.number(),
		y: Fc.number(),
		keys: Fc.array(Fc.string()).nullish()
	}),
	Fc.object({ type: Fc.literal(`screenshot`) }),
	Fc.object({
		type: Fc.literal(`scroll`),
		x: Fc.number(),
		y: Fc.number(),
		scroll_x: Fc.number(),
		scroll_y: Fc.number(),
		keys: Fc.array(Fc.string()).nullish()
	}),
	Fc.object({
		type: Fc.literal(`type`),
		text: Fc.string()
	}),
	Fc.object({ type: Fc.literal(`wait`) })
]);
const zr = () => Fc.object({
	type: Fc.literal(`computer_call`),
	id: Fc.string(),
	call_id: Fc.string().nullish(),
	status: Fc.enum([
		`in_progress`,
		`completed`,
		`incomplete`
	]),
	action: Rr().nullish(),
	actions: Fc.array(Rr()).nullish(),
	pending_safety_checks: Fc.array(Lr()).nullish()
});
const Br = () => Fc.discriminatedUnion(`type`, [Fc.object({ type: Fc.literal(`direct`) }), Fc.object({
	type: Fc.literal(`program`),
	caller_id: Fc.string()
})]);
const Vr = () => Fc.object({
	type: Fc.literal(`program`),
	id: Fc.string(),
	call_id: Fc.string(),
	code: Fc.string(),
	fingerprint: Fc.string()
});
const Hr = () => Fc.object({
	type: Fc.literal(`program_output`),
	id: Fc.string(),
	call_id: Fc.string(),
	result: Fc.string(),
	status: Fc.enum([`completed`, `incomplete`])
});
const Ur = () => Fc.object({
	type: Fc.literal(`local_shell_call`),
	id: Fc.string(),
	call_id: Fc.string(),
	action: Fc.object({
		type: Fc.literal(`exec`),
		command: Fc.array(Fc.string()),
		timeout_ms: Fc.number().optional(),
		user: Fc.string().optional(),
		working_directory: Fc.string().optional(),
		env: Fc.record(Fc.string(), Fc.string()).optional()
	})
});
const Wr = () => Fc.object({
	type: Fc.literal(`error`),
	sequence_number: Fc.number(),
	error: Fc.object({
		type: Fc.string(),
		code: Fc.string().nullish(),
		message: Fc.string(),
		param: Fc.string().nullish()
	})
});
const Gr = () => Fc.object({
	type: Fc.literal(`error`),
	sequence_number: Fc.number(),
	code: Fc.string().nullish(),
	message: Fc.string(),
	param: Fc.string().nullish()
});
const Kr = /* @__PURE__ */ new Set([
	`error`,
	`response.apply_patch_call_operation_diff.delta`,
	`response.apply_patch_call_operation_diff.done`,
	`response.code_interpreter_call_code.delta`,
	`response.code_interpreter_call_code.done`,
	`response.completed`,
	`response.created`,
	`response.custom_tool_call_input.delta`,
	`response.failed`,
	`response.function_call_arguments.delta`,
	`response.function_call_arguments.done`,
	`response.image_generation_call.partial_image`,
	`response.in_progress`,
	`response.incomplete`,
	`response.output_item.added`,
	`response.output_item.done`,
	`response.output_text.annotation.added`,
	`response.output_text.delta`,
	`response.refusal.delta`,
	`response.refusal.done`,
	`response.reasoning_summary_part.added`,
	`response.reasoning_summary_part.done`,
	`response.reasoning_summary_text.delta`
]);
const qr = /* @__PURE__ */ new Set([
	`apply_patch_call`,
	`code_interpreter_call`,
	`compaction`,
	`computer_call`,
	`custom_tool_call`,
	`file_search_call`,
	`function_call`,
	`image_generation_call`,
	`local_shell_call`,
	`mcp_approval_request`,
	`mcp_call`,
	`mcp_list_tools`,
	`message`,
	`program`,
	`program_output`,
	`reasoning`,
	`shell_call`,
	`shell_call_output`,
	`tool_search_call`,
	`tool_search_output`,
	`web_search_call`
]);
function Jr(e) {
	return typeof e.type != `string` || !Kr.has(e.type) ? !1 : e.type !== `response.output_item.added` && e.type !== `response.output_item.done` || !sn$1(e.item) || typeof e.item.type != `string` || qr.has(e.item.type);
}
const Yr = br$1(() => Or$1(Fc.union([
	Fc.object({
		type: Fc.literal(`response.output_text.delta`),
		item_id: Fc.string(),
		output_index: Fc.number().nullish(),
		delta: Fc.string(),
		logprobs: Fc.array(Fc.object({
			token: Fc.string(),
			logprob: Fc.number(),
			top_logprobs: Fc.array(Fc.object({
				token: Fc.string(),
				logprob: Fc.number()
			}))
		})).nullish()
	}),
	Fc.object({
		type: Fc.literal(`response.refusal.delta`),
		item_id: Fc.string(),
		output_index: Fc.number().nullish(),
		content_index: Fc.number().nullish(),
		delta: Fc.string()
	}),
	Fc.object({
		type: Fc.literal(`response.refusal.done`),
		item_id: Fc.string(),
		output_index: Fc.number().nullish(),
		content_index: Fc.number().nullish(),
		refusal: Fc.string()
	}),
	Fc.object({
		type: Fc.enum([`response.completed`, `response.incomplete`]),
		response: Fc.object({
			prompt_cache_diagnostics: Fr().nullish(),
			incomplete_details: Fc.object({ reason: Fc.string() }).nullish(),
			usage: Ir().nullish(),
			reasoning: Fc.object({ context: Fc.string().nullish() }).nullish(),
			service_tier: Fc.string().nullish()
		})
	}),
	Fc.object({
		type: Fc.literal(`response.failed`),
		sequence_number: Fc.number(),
		response: Fc.object({
			prompt_cache_diagnostics: Fr().nullish(),
			error: Fc.object({
				code: Fc.string().nullish(),
				message: Fc.string()
			}).nullish(),
			incomplete_details: Fc.object({ reason: Fc.string() }).nullish(),
			usage: Ir().nullish(),
			reasoning: Fc.object({ context: Fc.string().nullish() }).nullish(),
			service_tier: Fc.string().nullish()
		})
	}),
	Fc.object({
		type: Fc.literal(`response.created`),
		response: Fc.object({
			id: Fc.string(),
			created_at: Fc.number(),
			model: Fc.string(),
			service_tier: Fc.string().nullish()
		})
	}),
	Fc.object({
		type: Fc.literal(`response.in_progress`),
		response: Fc.object({
			id: Fc.string(),
			created_at: Fc.number(),
			model: Fc.string(),
			service_tier: Fc.string().nullish()
		})
	}),
	Fc.object({
		type: Fc.literal(`response.output_item.added`),
		output_index: Fc.number(),
		item: Fc.discriminatedUnion(`type`, [
			Fc.object({
				type: Fc.literal(`message`),
				id: Fc.string(),
				phase: Fc.enum([`commentary`, `final_answer`]).nullish()
			}),
			Fc.object({
				type: Fc.literal(`reasoning`),
				id: Fc.string(),
				encrypted_content: Fc.string().nullish()
			}),
			Fc.object({
				type: Fc.literal(`function_call`),
				id: Fc.string(),
				call_id: Fc.string(),
				name: Fc.string(),
				arguments: Fc.string(),
				async: Fc.boolean().nullish(),
				namespace: Fc.string().nullish(),
				caller: Br().nullish()
			}),
			Vr(),
			Hr(),
			Fc.object({
				type: Fc.literal(`web_search_call`),
				id: Fc.string(),
				status: Fc.string()
			}),
			zr(),
			Fc.object({
				type: Fc.literal(`file_search_call`),
				id: Fc.string()
			}),
			Ur(),
			Fc.object({
				type: Fc.literal(`image_generation_call`),
				id: Fc.string()
			}),
			Fc.object({
				type: Fc.literal(`code_interpreter_call`),
				id: Fc.string(),
				container_id: Fc.string(),
				code: Fc.string().nullable(),
				outputs: Fc.array(Fc.discriminatedUnion(`type`, [Fc.object({
					type: Fc.literal(`logs`),
					logs: Fc.string()
				}), Fc.object({
					type: Fc.literal(`image`),
					url: Fc.string()
				})])).nullable(),
				status: Fc.string()
			}),
			Fc.object({
				type: Fc.literal(`mcp_call`),
				id: Fc.string(),
				status: Fc.string(),
				approval_request_id: Fc.string().nullish()
			}),
			Fc.object({
				type: Fc.literal(`mcp_list_tools`),
				id: Fc.string()
			}),
			Fc.object({
				type: Fc.literal(`mcp_approval_request`),
				id: Fc.string()
			}),
			Fc.object({
				type: Fc.literal(`apply_patch_call`),
				id: Fc.string(),
				call_id: Fc.string(),
				status: Fc.enum([`in_progress`, `completed`]),
				operation: Fc.discriminatedUnion(`type`, [
					Fc.object({
						type: Fc.literal(`create_file`),
						path: Fc.string(),
						diff: Fc.string()
					}),
					Fc.object({
						type: Fc.literal(`delete_file`),
						path: Fc.string()
					}),
					Fc.object({
						type: Fc.literal(`update_file`),
						path: Fc.string(),
						diff: Fc.string()
					})
				])
			}),
			Fc.object({
				type: Fc.literal(`custom_tool_call`),
				id: Fc.string(),
				call_id: Fc.string(),
				name: Fc.string(),
				input: Fc.string(),
				async: Fc.boolean().nullish()
			}),
			Fc.object({
				type: Fc.literal(`shell_call`),
				id: Fc.string(),
				call_id: Fc.string(),
				status: Fc.enum([
					`in_progress`,
					`completed`,
					`incomplete`
				]),
				action: Fc.object({
					commands: Fc.array(Fc.string()),
					timeout_ms: Fc.number().nullish(),
					max_output_length: Fc.number().nullish()
				})
			}),
			Fc.object({
				type: Fc.literal(`compaction`),
				id: Fc.string(),
				encrypted_content: Fc.string().nullish()
			}),
			Fc.object({
				type: Fc.literal(`shell_call_output`),
				id: Fc.string(),
				call_id: Fc.string(),
				status: Fc.enum([
					`in_progress`,
					`completed`,
					`incomplete`
				]),
				max_output_length: Fc.number().nullish(),
				output: Fc.array(Fc.object({
					stdout: Fc.string(),
					stderr: Fc.string(),
					outcome: Fc.discriminatedUnion(`type`, [Fc.object({ type: Fc.literal(`timeout`) }), Fc.object({
						type: Fc.literal(`exit`),
						exit_code: Fc.number()
					})])
				}))
			}),
			Fc.object({
				type: Fc.literal(`tool_search_call`),
				id: Fc.string(),
				execution: Fc.enum([`server`, `client`]),
				call_id: Fc.string().nullable(),
				status: Fc.enum([
					`in_progress`,
					`completed`,
					`incomplete`
				]),
				arguments: Fc.unknown()
			}),
			Fc.object({
				type: Fc.literal(`tool_search_output`),
				id: Fc.string(),
				execution: Fc.enum([`server`, `client`]),
				call_id: Fc.string().nullable(),
				status: Fc.enum([
					`in_progress`,
					`completed`,
					`incomplete`
				]),
				tools: Fc.array(Fc.record(Fc.string(), Nr().optional()))
			})
		])
	}),
	Fc.object({
		type: Fc.literal(`response.output_item.done`),
		output_index: Fc.number(),
		item: Fc.discriminatedUnion(`type`, [
			Fc.object({
				type: Fc.literal(`message`),
				id: Fc.string(),
				phase: Fc.enum([`commentary`, `final_answer`]).nullish()
			}),
			Fc.object({
				type: Fc.literal(`reasoning`),
				id: Fc.string(),
				encrypted_content: Fc.string().nullish()
			}),
			Fc.object({
				type: Fc.literal(`function_call`),
				id: Fc.string(),
				call_id: Fc.string(),
				name: Fc.string(),
				arguments: Fc.string(),
				async: Fc.boolean().nullish(),
				status: Fc.enum([
					`in_progress`,
					`completed`,
					`incomplete`
				]),
				namespace: Fc.string().nullish(),
				caller: Br().nullish()
			}),
			Vr(),
			Hr(),
			Fc.object({
				type: Fc.literal(`custom_tool_call`),
				id: Fc.string(),
				call_id: Fc.string(),
				name: Fc.string(),
				input: Fc.string(),
				async: Fc.boolean().nullish(),
				status: Fc.literal(`completed`)
			}),
			Fc.object({
				type: Fc.literal(`code_interpreter_call`),
				id: Fc.string(),
				code: Fc.string().nullable(),
				container_id: Fc.string(),
				outputs: Fc.array(Fc.discriminatedUnion(`type`, [Fc.object({
					type: Fc.literal(`logs`),
					logs: Fc.string()
				}), Fc.object({
					type: Fc.literal(`image`),
					url: Fc.string()
				})])).nullable()
			}),
			Fc.object({
				type: Fc.literal(`image_generation_call`),
				id: Fc.string(),
				result: Fc.string()
			}),
			Fc.object({
				type: Fc.literal(`web_search_call`),
				id: Fc.string(),
				status: Fc.string(),
				action: Fc.discriminatedUnion(`type`, [
					Fc.object({
						type: Fc.literal(`search`),
						query: Fc.string().nullish(),
						queries: Fc.array(Fc.string()).nullish(),
						sources: Fc.array(Fc.discriminatedUnion(`type`, [Fc.object({
							type: Fc.literal(`url`),
							url: Fc.string()
						}), Fc.object({
							type: Fc.literal(`api`),
							name: Fc.string()
						})])).nullish()
					}),
					Fc.object({
						type: Fc.literal(`open_page`),
						url: Fc.string().nullish()
					}),
					Fc.object({
						type: Fc.literal(`find_in_page`),
						url: Fc.string().nullish(),
						pattern: Fc.string().nullish()
					})
				]).nullish()
			}),
			Fc.object({
				type: Fc.literal(`file_search_call`),
				id: Fc.string(),
				queries: Fc.array(Fc.string()),
				results: Fc.array(Fc.object({
					attributes: Fc.record(Fc.string(), Fc.union([
						Fc.string(),
						Fc.number(),
						Fc.boolean()
					])),
					file_id: Fc.string(),
					filename: Fc.string(),
					score: Fc.number(),
					text: Fc.string()
				})).nullish()
			}),
			Ur(),
			zr(),
			Fc.object({
				type: Fc.literal(`mcp_call`),
				id: Fc.string(),
				status: Fc.string(),
				arguments: Fc.string(),
				name: Fc.string(),
				server_label: Fc.string(),
				output: Fc.string().nullish(),
				error: Fc.union([Fc.string(), Fc.object({
					type: Fc.string().optional(),
					code: Fc.union([Fc.number(), Fc.string()]).optional(),
					message: Fc.string().optional()
				}).loose()]).nullish(),
				approval_request_id: Fc.string().nullish()
			}),
			Fc.object({
				type: Fc.literal(`mcp_list_tools`),
				id: Fc.string(),
				server_label: Fc.string(),
				tools: Fc.array(Fc.object({
					name: Fc.string(),
					description: Fc.string().optional(),
					input_schema: Fc.any(),
					annotations: Fc.record(Fc.string(), Fc.unknown()).optional()
				})),
				error: Fc.union([Fc.string(), Fc.object({
					type: Fc.string().optional(),
					code: Fc.union([Fc.number(), Fc.string()]).optional(),
					message: Fc.string().optional()
				}).loose()]).optional()
			}),
			Fc.object({
				type: Fc.literal(`mcp_approval_request`),
				id: Fc.string(),
				server_label: Fc.string(),
				name: Fc.string(),
				arguments: Fc.string(),
				approval_request_id: Fc.string().optional()
			}),
			Fc.object({
				type: Fc.literal(`apply_patch_call`),
				id: Fc.string(),
				call_id: Fc.string(),
				status: Fc.enum([`in_progress`, `completed`]),
				operation: Fc.discriminatedUnion(`type`, [
					Fc.object({
						type: Fc.literal(`create_file`),
						path: Fc.string(),
						diff: Fc.string()
					}),
					Fc.object({
						type: Fc.literal(`delete_file`),
						path: Fc.string()
					}),
					Fc.object({
						type: Fc.literal(`update_file`),
						path: Fc.string(),
						diff: Fc.string()
					})
				])
			}),
			Fc.object({
				type: Fc.literal(`shell_call`),
				id: Fc.string(),
				call_id: Fc.string(),
				status: Fc.enum([
					`in_progress`,
					`completed`,
					`incomplete`
				]),
				action: Fc.object({
					commands: Fc.array(Fc.string()),
					timeout_ms: Fc.number().nullish(),
					max_output_length: Fc.number().nullish()
				})
			}),
			Fc.object({
				type: Fc.literal(`compaction`),
				id: Fc.string(),
				encrypted_content: Fc.string()
			}),
			Fc.object({
				type: Fc.literal(`shell_call_output`),
				id: Fc.string(),
				call_id: Fc.string(),
				status: Fc.enum([
					`in_progress`,
					`completed`,
					`incomplete`
				]),
				max_output_length: Fc.number().nullish(),
				output: Fc.array(Fc.object({
					stdout: Fc.string(),
					stderr: Fc.string(),
					outcome: Fc.discriminatedUnion(`type`, [Fc.object({ type: Fc.literal(`timeout`) }), Fc.object({
						type: Fc.literal(`exit`),
						exit_code: Fc.number()
					})])
				}))
			}),
			Fc.object({
				type: Fc.literal(`tool_search_call`),
				id: Fc.string(),
				execution: Fc.enum([`server`, `client`]),
				call_id: Fc.string().nullable(),
				status: Fc.enum([
					`in_progress`,
					`completed`,
					`incomplete`
				]),
				arguments: Fc.unknown()
			}),
			Fc.object({
				type: Fc.literal(`tool_search_output`),
				id: Fc.string(),
				execution: Fc.enum([`server`, `client`]),
				call_id: Fc.string().nullable(),
				status: Fc.enum([
					`in_progress`,
					`completed`,
					`incomplete`
				]),
				tools: Fc.array(Fc.record(Fc.string(), Nr().optional()))
			})
		])
	}),
	Fc.object({
		type: Fc.literal(`response.function_call_arguments.delta`),
		item_id: Fc.string(),
		output_index: Fc.number(),
		delta: Fc.string()
	}),
	Fc.object({
		type: Fc.literal(`response.function_call_arguments.done`),
		item_id: Fc.string(),
		output_index: Fc.number(),
		arguments: Fc.string()
	}),
	Fc.object({
		type: Fc.literal(`response.custom_tool_call_input.delta`),
		item_id: Fc.string(),
		output_index: Fc.number(),
		delta: Fc.string()
	}),
	Fc.object({
		type: Fc.literal(`response.image_generation_call.partial_image`),
		item_id: Fc.string(),
		output_index: Fc.number(),
		partial_image_b64: Fc.string()
	}),
	Fc.object({
		type: Fc.literal(`response.code_interpreter_call_code.delta`),
		item_id: Fc.string(),
		output_index: Fc.number(),
		delta: Fc.string()
	}),
	Fc.object({
		type: Fc.literal(`response.code_interpreter_call_code.done`),
		item_id: Fc.string(),
		output_index: Fc.number(),
		code: Fc.string()
	}),
	Fc.object({
		type: Fc.literal(`response.output_text.annotation.added`),
		annotation: Fc.discriminatedUnion(`type`, [
			Fc.object({
				type: Fc.literal(`url_citation`),
				start_index: Fc.number(),
				end_index: Fc.number(),
				url: Fc.string(),
				title: Fc.string()
			}),
			Fc.object({
				type: Fc.literal(`file_citation`),
				file_id: Fc.string(),
				filename: Fc.string(),
				index: Fc.number()
			}),
			Fc.object({
				type: Fc.literal(`container_file_citation`),
				container_id: Fc.string(),
				file_id: Fc.string(),
				filename: Fc.string(),
				start_index: Fc.number(),
				end_index: Fc.number()
			}),
			Fc.object({
				type: Fc.literal(`file_path`),
				file_id: Fc.string(),
				index: Fc.number()
			})
		])
	}),
	Fc.object({
		type: Fc.literal(`response.reasoning_summary_part.added`),
		item_id: Fc.string(),
		output_index: Fc.number().nullish(),
		summary_index: Fc.number()
	}),
	Fc.object({
		type: Fc.literal(`response.reasoning_summary_text.delta`),
		item_id: Fc.string(),
		output_index: Fc.number().nullish(),
		summary_index: Fc.number(),
		delta: Fc.string()
	}),
	Fc.object({
		type: Fc.literal(`response.reasoning_summary_part.done`),
		item_id: Fc.string(),
		output_index: Fc.number().nullish(),
		summary_index: Fc.number()
	}),
	Fc.object({
		type: Fc.literal(`response.apply_patch_call_operation_diff.delta`),
		item_id: Fc.string(),
		output_index: Fc.number(),
		delta: Fc.string(),
		obfuscation: Fc.string().nullish()
	}),
	Fc.object({
		type: Fc.literal(`response.apply_patch_call_operation_diff.done`),
		item_id: Fc.string(),
		output_index: Fc.number(),
		diff: Fc.string()
	}),
	Wr(),
	Gr(),
	Fc.object({ type: Fc.string() }).loose().refine((e) => !Jr(e), { message: `Known response chunk failed schema validation` }).transform((e) => ({
		type: `unknown_chunk`,
		message: e.type
	}))
])));
const Xr = br$1(() => Or$1(Fc.object({
	id: Fc.string().optional(),
	created_at: Fc.number().optional(),
	error: Fc.object({
		message: Fc.string(),
		type: Fc.string(),
		param: Fc.string().nullish(),
		code: Fc.string()
	}).nullish(),
	model: Fc.string().optional(),
	output: Fc.array(Fc.discriminatedUnion(`type`, [
		Fc.object({
			type: Fc.literal(`message`),
			role: Fc.literal(`assistant`),
			id: Fc.string(),
			phase: Fc.enum([`commentary`, `final_answer`]).nullish(),
			content: Fc.array(Fc.discriminatedUnion(`type`, [Fc.object({
				type: Fc.literal(`output_text`),
				text: Fc.string(),
				logprobs: Fc.array(Fc.object({
					token: Fc.string(),
					logprob: Fc.number(),
					top_logprobs: Fc.array(Fc.object({
						token: Fc.string(),
						logprob: Fc.number()
					}))
				})).nullish(),
				annotations: Fc.array(Fc.discriminatedUnion(`type`, [
					Fc.object({
						type: Fc.literal(`url_citation`),
						start_index: Fc.number(),
						end_index: Fc.number(),
						url: Fc.string(),
						title: Fc.string()
					}),
					Fc.object({
						type: Fc.literal(`file_citation`),
						file_id: Fc.string(),
						filename: Fc.string(),
						index: Fc.number()
					}),
					Fc.object({
						type: Fc.literal(`container_file_citation`),
						container_id: Fc.string(),
						file_id: Fc.string(),
						filename: Fc.string(),
						start_index: Fc.number(),
						end_index: Fc.number()
					}),
					Fc.object({
						type: Fc.literal(`file_path`),
						file_id: Fc.string(),
						index: Fc.number()
					})
				]))
			}), Fc.object({
				type: Fc.literal(`refusal`),
				refusal: Fc.string()
			})]))
		}),
		Fc.object({
			type: Fc.literal(`web_search_call`),
			id: Fc.string(),
			status: Fc.string(),
			action: Fc.discriminatedUnion(`type`, [
				Fc.object({
					type: Fc.literal(`search`),
					query: Fc.string().nullish(),
					queries: Fc.array(Fc.string()).nullish(),
					sources: Fc.array(Fc.discriminatedUnion(`type`, [Fc.object({
						type: Fc.literal(`url`),
						url: Fc.string()
					}), Fc.object({
						type: Fc.literal(`api`),
						name: Fc.string()
					})])).nullish()
				}),
				Fc.object({
					type: Fc.literal(`open_page`),
					url: Fc.string().nullish()
				}),
				Fc.object({
					type: Fc.literal(`find_in_page`),
					url: Fc.string().nullish(),
					pattern: Fc.string().nullish()
				})
			]).nullish()
		}),
		Fc.object({
			type: Fc.literal(`file_search_call`),
			id: Fc.string(),
			queries: Fc.array(Fc.string()),
			results: Fc.array(Fc.object({
				attributes: Fc.record(Fc.string(), Fc.union([
					Fc.string(),
					Fc.number(),
					Fc.boolean()
				])),
				file_id: Fc.string(),
				filename: Fc.string(),
				score: Fc.number(),
				text: Fc.string()
			})).nullish()
		}),
		Fc.object({
			type: Fc.literal(`code_interpreter_call`),
			id: Fc.string(),
			code: Fc.string().nullable(),
			container_id: Fc.string(),
			outputs: Fc.array(Fc.discriminatedUnion(`type`, [Fc.object({
				type: Fc.literal(`logs`),
				logs: Fc.string()
			}), Fc.object({
				type: Fc.literal(`image`),
				url: Fc.string()
			})])).nullable()
		}),
		Fc.object({
			type: Fc.literal(`image_generation_call`),
			id: Fc.string(),
			result: Fc.string()
		}),
		Ur(),
		Fc.object({
			type: Fc.literal(`function_call`),
			call_id: Fc.string(),
			name: Fc.string(),
			arguments: Fc.string(),
			id: Fc.string(),
			async: Fc.boolean().nullish(),
			namespace: Fc.string().nullish(),
			caller: Br().nullish()
		}),
		Vr(),
		Hr(),
		Fc.object({
			type: Fc.literal(`custom_tool_call`),
			call_id: Fc.string(),
			name: Fc.string(),
			input: Fc.string(),
			id: Fc.string(),
			async: Fc.boolean().nullish()
		}),
		zr(),
		Fc.object({
			type: Fc.literal(`reasoning`),
			id: Fc.string(),
			encrypted_content: Fc.string().nullish(),
			summary: Fc.array(Fc.object({
				type: Fc.literal(`summary_text`),
				text: Fc.string()
			}))
		}),
		Fc.object({
			type: Fc.literal(`mcp_call`),
			id: Fc.string(),
			status: Fc.string(),
			arguments: Fc.string(),
			name: Fc.string(),
			server_label: Fc.string(),
			output: Fc.string().nullish(),
			error: Fc.union([Fc.string(), Fc.object({
				type: Fc.string().optional(),
				code: Fc.union([Fc.number(), Fc.string()]).optional(),
				message: Fc.string().optional()
			}).loose()]).nullish(),
			approval_request_id: Fc.string().nullish()
		}),
		Fc.object({
			type: Fc.literal(`mcp_list_tools`),
			id: Fc.string(),
			server_label: Fc.string(),
			tools: Fc.array(Fc.object({
				name: Fc.string(),
				description: Fc.string().optional(),
				input_schema: Fc.any(),
				annotations: Fc.record(Fc.string(), Fc.unknown()).optional()
			})),
			error: Fc.union([Fc.string(), Fc.object({
				type: Fc.string().optional(),
				code: Fc.union([Fc.number(), Fc.string()]).optional(),
				message: Fc.string().optional()
			}).loose()]).optional()
		}),
		Fc.object({
			type: Fc.literal(`mcp_approval_request`),
			id: Fc.string(),
			server_label: Fc.string(),
			name: Fc.string(),
			arguments: Fc.string(),
			approval_request_id: Fc.string().optional()
		}),
		Fc.object({
			type: Fc.literal(`apply_patch_call`),
			id: Fc.string(),
			call_id: Fc.string(),
			status: Fc.enum([`in_progress`, `completed`]),
			operation: Fc.discriminatedUnion(`type`, [
				Fc.object({
					type: Fc.literal(`create_file`),
					path: Fc.string(),
					diff: Fc.string()
				}),
				Fc.object({
					type: Fc.literal(`delete_file`),
					path: Fc.string()
				}),
				Fc.object({
					type: Fc.literal(`update_file`),
					path: Fc.string(),
					diff: Fc.string()
				})
			])
		}),
		Fc.object({
			type: Fc.literal(`shell_call`),
			id: Fc.string(),
			call_id: Fc.string(),
			status: Fc.enum([
				`in_progress`,
				`completed`,
				`incomplete`
			]),
			action: Fc.object({
				commands: Fc.array(Fc.string()),
				timeout_ms: Fc.number().nullish(),
				max_output_length: Fc.number().nullish()
			})
		}),
		Fc.object({
			type: Fc.literal(`compaction`),
			id: Fc.string(),
			encrypted_content: Fc.string()
		}),
		Fc.object({
			type: Fc.literal(`shell_call_output`),
			id: Fc.string(),
			call_id: Fc.string(),
			status: Fc.enum([
				`in_progress`,
				`completed`,
				`incomplete`
			]),
			max_output_length: Fc.number().nullish(),
			output: Fc.array(Fc.object({
				stdout: Fc.string(),
				stderr: Fc.string(),
				outcome: Fc.discriminatedUnion(`type`, [Fc.object({ type: Fc.literal(`timeout`) }), Fc.object({
					type: Fc.literal(`exit`),
					exit_code: Fc.number()
				})])
			}))
		}),
		Fc.object({
			type: Fc.literal(`tool_search_call`),
			id: Fc.string(),
			execution: Fc.enum([`server`, `client`]),
			call_id: Fc.string().nullable(),
			status: Fc.enum([
				`in_progress`,
				`completed`,
				`incomplete`
			]),
			arguments: Fc.unknown()
		}),
		Fc.object({
			type: Fc.literal(`tool_search_output`),
			id: Fc.string(),
			execution: Fc.enum([`server`, `client`]),
			call_id: Fc.string().nullable(),
			status: Fc.enum([
				`in_progress`,
				`completed`,
				`incomplete`
			]),
			tools: Fc.array(Fc.record(Fc.string(), Nr().optional()))
		})
	])).optional(),
	service_tier: Fc.string().nullish(),
	prompt_cache_diagnostics: Fr().nullish(),
	reasoning: Fc.object({ context: Fc.string().nullish() }).nullish(),
	incomplete_details: Fc.object({ reason: Fc.string() }).nullish(),
	usage: Ir().nullish()
})));
const Zr = () => Fc.discriminatedUnion(`type`, [Fc.object({ type: Fc.literal(`text`) }), Fc.object({
	type: Fc.literal(`json_schema`),
	name: Fc.string().min(1).max(64).regex(/^[a-zA-Z0-9_-]+$/),
	schema: Fc.record(Fc.string(), Fc.json()),
	description: Fc.string().optional(),
	strict: Fc.boolean().optional()
})]);
function Qr(e, t) {
	if (e.type === `text`) return e;
	let n = Bt(e.schema);
	return t.push(...n.warnings), {
		...e,
		schema: n.schema
	};
}
const $r = br$1(() => Or$1(Fc.object({
	conversation: Fc.string().nullish(),
	include: Fc.array(Fc.enum([
		`reasoning.encrypted_content`,
		`file_search_call.results`,
		`web_search_call.results`,
		`message.output_text.logprobs`
	])).nullish(),
	includeWebSearchSources: Fc.boolean().optional(),
	instructions: Fc.string().nullish(),
	logprobs: Fc.union([Fc.boolean(), Fc.number().min(1).max(20)]).optional(),
	maxToolCalls: Fc.number().nullish(),
	metadata: Fc.any().nullish(),
	parallelToolCalls: Fc.boolean().nullish(),
	previousResponseId: Fc.string().nullish(),
	promptCacheKey: Fc.string().nullish(),
	promptCacheOptions: Fc.object({
		mode: Fc.enum([`implicit`, `explicit`]).optional(),
		ttl: Fc.enum([`30m`, `12h`]).optional(),
		prewarm: Fc.boolean().optional(),
		comparisonResponseId: Fc.string().optional()
	}).optional(),
	promptCacheRetention: Fc.enum([`in_memory`, `24h`]).nullish(),
	reasoningEffort: Fc.string().nullish(),
	reasoningEffortUpdate: Fc.enum([
		`none`,
		`low`,
		`medium`,
		`high`,
		`xhigh`,
		`max`
	]).optional(),
	reasoningMode: Fc.enum([`standard`, `pro`]).optional(),
	reasoningContext: Fc.enum([
		`auto`,
		`current_turn`,
		`all_turns`
	]).optional(),
	reasoningSummary: Fc.string().nullish(),
	safetyIdentifier: Fc.string().nullish(),
	serviceTier: Fc.enum([
		`auto`,
		`flex`,
		`priority`,
		`fast`,
		`ultrafast`,
		`default`
	]).nullish(),
	store: Fc.boolean().nullish(),
	passThroughUnsupportedFiles: Fc.boolean().optional(),
	strictJsonSchema: Fc.boolean().nullish(),
	textVerbosity: Fc.enum([
		`low`,
		`medium`,
		`high`
	]).nullish(),
	textFormat: Zr().optional(),
	truncation: Fc.enum([`auto`, `disabled`]).nullish(),
	user: Fc.string().nullish(),
	systemMessageMode: Fc.enum([
		`system`,
		`developer`,
		`remove`
	]).optional(),
	forceReasoning: Fc.boolean().optional(),
	contextManagement: Fc.array(Fc.object({
		type: Fc.literal(`compaction`),
		compactThreshold: Fc.number()
	})).nullish(),
	compactionTrigger: Fc.boolean().optional(),
	allowedTools: Fc.object({
		toolNames: Fc.array(Fc.string()).min(1),
		mode: Fc.enum([`auto`, `required`]).optional()
	}).optional()
})));
const ei = br$1(() => Or$1(Fc.object({
	reasoningEffortUpdate: Fc.enum([
		`none`,
		`low`,
		`medium`,
		`high`,
		`xhigh`,
		`max`
	]).optional(),
	textFormatUpdate: Zr().optional(),
	additionalTools: Fc.array(ri()).optional()
})));
const ti = br$1(() => Or$1(Fc.object({ additionalTools: Fc.array(ri()).optional() })));
function ni() {
	return Fc.strictObject({
		type: Fc.literal(`function`),
		name: Fc.string().min(1),
		description: Fc.string().optional(),
		parameters: Fc.record(Fc.string(), Fc.json()),
		strict: Fc.boolean().optional(),
		defer_loading: Fc.boolean().optional()
	});
}
function ri() {
	return Fc.discriminatedUnion(`type`, [
		ni(),
		Fc.strictObject({
			type: Fc.literal(`custom`),
			name: Fc.string().min(1),
			description: Fc.string().optional(),
			format: Fc.discriminatedUnion(`type`, [Fc.strictObject({ type: Fc.literal(`text`) }), Fc.strictObject({
				type: Fc.literal(`grammar`),
				syntax: Fc.enum([`regex`, `lark`]),
				definition: Fc.string()
			})]).optional()
		}),
		Fc.strictObject({
			type: Fc.literal(`namespace`),
			name: Fc.string().min(1),
			description: Fc.string(),
			tools: Fc.array(ni()).min(1)
		})
	]);
}
const ii = `parallel`;
function ai({ providerOptions: e, providerOptionsName: t }) {
	let n = e?.[t]?.parallelToolCall;
	if (!(!Pe$1(n) || typeof n.itemId != `string` || typeof n.toolCallId != `string` || typeof n.toolName != `string` || n.input !== void 0 && typeof n.input != `string` || typeof n.index != `number` || !Number.isInteger(n.index) || typeof n.count != `number` || !Number.isInteger(n.count) || n.index < 0 || n.count <= n.index)) return n;
}
function oi({ toolName: e, tools: t }) {
	return e === ii && !t.some((e) => e.name === ii);
}
async function si({ toolCall: e, tools: t, providerOptionsName: n, itemId: r }) {
	if (!oi({
		toolName: e.toolName,
		tools: t
	})) return;
	let i = await Ar$1({ text: e.input });
	if (!i.success || !Pe$1(i.value)) return;
	let a = i.value.tool_uses;
	if (!Array.isArray(a) || a.length === 0) return;
	let o = new Set(t.map((e) => e.name)), s = [];
	for (let [t, i] of a.entries()) {
		if (!Pe$1(i)) return;
		let c = i.recipient_name, l = i.parameters;
		if (typeof c != `string` || !c.startsWith(`functions.`) || !Pe$1(l)) return;
		let u = c.slice(10);
		if (u.length === 0 || !o.has(u)) return;
		s.push({
			type: `tool-call`,
			toolCallId: `${e.toolCallId}_${t}`,
			toolName: u,
			input: JSON.stringify(l),
			providerMetadata: { [n]: { parallelToolCall: {
				itemId: r,
				toolCallId: e.toolCallId,
				toolName: e.toolName,
				...t === 0 && { input: e.input },
				index: t,
				count: a.length
			} } }
		});
	}
	return s;
}
function ci(e) {
	if (typeof e == `string`) try {
		return Cn$1(e), e;
	} catch {
		return Di$1(e);
	}
	return Di$1(e === void 0 ? {} : e);
}
function li(e) {
	return e == null ? void 0 : e.type === `program` ? {
		type: `program`,
		caller_id: e.callerId
	} : e;
}
async function ui({ output: e, id: t }) {
	if (e.type !== `json`) return;
	let n = await Y({
		value: e.value,
		schema: fr
	});
	if (!n.success || n.value.action == null) return;
	let { action: r, sources: i } = n.value;
	switch (r.type) {
		case `search`: return {
			type: `web_search_call`,
			id: t,
			status: `completed`,
			action: {
				type: `search`,
				...r.query != null && { query: r.query },
				...r.queries != null && { queries: r.queries },
				...i != null && { sources: i }
			}
		};
		case `openPage`: return {
			type: `web_search_call`,
			id: t,
			status: `completed`,
			action: {
				type: `open_page`,
				url: r.url
			}
		};
		case `findInPage`: return {
			type: `web_search_call`,
			id: t,
			status: `completed`,
			action: {
				type: `find_in_page`,
				url: r.url,
				pattern: r.pattern
			}
		};
	}
}
async function di({ output: e, toolName: t, outputSchemaToolNames: n, promptCacheBreakpoint: r, providerOptionsName: i, warnings: a }) {
	let o = n?.has(t), s = (e) => r == null ? e : [{
		type: `input_text`,
		text: e,
		prompt_cache_breakpoint: r
	}];
	switch (e.type) {
		case `text`: return s(o ? Di$1(e.value) : e.value);
		case `error-text`:
		case `error-json`: return s(Di$1({ error: e.value }));
		case `execution-denied`: {
			let t = e.reason ?? `Tool call execution denied.`;
			return s(o ? Di$1(t) : t);
		}
		case `json`: return s(Di$1(e.value));
		case `content`: return e.value.map((e) => {
			let t = $(e.providerOptions, i);
			switch (e.type) {
				case `text`: return {
					type: `input_text`,
					text: e.text,
					...t != null && { prompt_cache_breakpoint: t }
				};
				case `file`: {
					let n = Mt$1(e.mediaType), r = e.providerOptions?.[i]?.imageDetail;
					if (e.data.type === `reference`) {
						let a = Xr$1({
							reference: e.data.reference,
							provider: i
						});
						return n === `image` ? {
							type: `input_image`,
							file_id: a,
							detail: r,
							...t != null && { prompt_cache_breakpoint: t }
						} : {
							type: `input_file`,
							file_id: a,
							...t != null && { prompt_cache_breakpoint: t }
						};
					}
					if (e.data.type === `data`) {
						let i = Yr$1({ part: e });
						return n === `image` ? {
							type: `input_image`,
							image_url: `data:${i};base64,${at$1(e.data.data)}`,
							detail: r,
							...t != null && { prompt_cache_breakpoint: t }
						} : {
							type: `input_file`,
							filename: e.filename ?? `data`,
							file_data: `data:${i};base64,${at$1(e.data.data)}`,
							...t != null && { prompt_cache_breakpoint: t }
						};
					}
					if (e.data.type === `url`) return n === `image` ? {
						type: `input_image`,
						image_url: e.data.url.toString(),
						detail: r,
						...t != null && { prompt_cache_breakpoint: t }
					} : {
						type: `input_file`,
						file_url: e.data.url.toString(),
						...t != null && { prompt_cache_breakpoint: t }
					};
					a.push({
						type: `other`,
						message: `unsupported tool content part type: ${e.type} with data type: ${e.data.type}`
					});
					return;
				}
				default:
					a.push({
						type: `other`,
						message: `unsupported tool content part type: ${e.type}`
					});
					return;
			}
		}).filter(on$1);
	}
}
function fi(e, t) {
	return e.itemId === t.itemId && e.toolCallId === t.toolCallId && e.toolName === t.toolName && (e.input === void 0 || t.input === void 0 || e.input === t.input) && e.count === t.count;
}
function pi({ prompt: e, providerOptionsName: t }) {
	let n = /* @__PURE__ */ new Map();
	for (let r of e) if (r.role === `tool`) for (let e of r.content) {
		if (e.type !== `tool-result`) continue;
		let r = ai({
			providerOptions: e.providerOptions,
			providerOptionsName: t
		});
		if (r == null) continue;
		let i = n.get(r.toolCallId);
		i == null ? n.set(r.toolCallId, {
			metadata: r,
			results: /* @__PURE__ */ new Map([[r.index, e]]),
			invalid: !1
		}) : !fi(i.metadata, r) || i.results.has(r.index) ? i.invalid = !0 : (i.metadata.input === void 0 && r.input !== void 0 && (i.metadata = r), i.results.set(r.index, e));
	}
	let r = /* @__PURE__ */ new Map();
	for (let [e, t] of n) {
		if (t.invalid || t.results.size !== t.metadata.count || t.metadata.input === void 0) continue;
		let n = Array.from({ length: t.metadata.count }, (e, n) => t.results.get(n));
		n.every(on$1) && r.set(e, {
			metadata: {
				...t.metadata,
				input: t.metadata.input
			},
			results: n
		});
	}
	return r;
}
function $(e, t) {
	return e?.[t]?.promptCacheBreakpoint;
}
function mi({ output: e, toolResultProviderOptions: t, providerOptionsName: n }) {
	return e.type === `content` ? void 0 : $(e.providerOptions, n) ?? $(t, n);
}
function hi(e, t) {
	return t ? t.some((t) => e.startsWith(t)) : !1;
}
async function gi({ prompt: e, toolNameMapping: t, systemMessageMode: n, providerOptionsName: r, explicitMessageItemType: i = !1, fileIdPrefixes: a, passThroughUnsupportedFiles: o = !1, store: s, isReasoningModel: c = !1, hasConversation: l = !1, hasPreviousResponseId: d = !1, hasLocalShellTool: f = !1, hasShellTool: p = !1, hasApplyPatchTool: m = !1, hasComputerTool: h = !1, toolSearchToolName: g, customProviderToolNames: _, outputSchemaToolNames: v, configurationUpdateUnsupportedReason: y }) {
	let x = [], S = [], C = /* @__PURE__ */ new Set(), w = /* @__PURE__ */ new Set(), D = l || d ? pi({
		prompt: e,
		providerOptionsName: r
	}) : /* @__PURE__ */ new Map(), O = /* @__PURE__ */ new Set(), k = /* @__PURE__ */ new Set();
	for (let { role: A$1, content: j, providerOptions: M } of e) switch (A$1) {
		case `system`: {
			let e = await Mr$1({
				provider: r,
				providerOptions: M,
				schema: ei
			});
			e == null && r !== `openai` && (e = await Mr$1({
				provider: `openai`,
				providerOptions: M,
				schema: ei
			}));
			let t = e?.reasoningEffortUpdate, a = e?.textFormatUpdate, o = e?.additionalTools;
			if (t != null || a != null || o != null) {
				let e = t != null || a != null, n = t == null ? a == null ? `additionalTools` : `textFormatUpdate` : `reasoningEffortUpdate`, r = j === `` ? e ? y : void 0 : `Message-level ${n} requires empty system message content.`;
				if (r != null) throw new A({
					functionality: `Message-level ${n}`,
					message: r
				});
				e && x.push({
					type: `configuration_update`,
					...t != null && { reasoning: { effort: t } },
					...a != null && { text: { format: Qr(a, S) } }
				}), o != null && o.length > 0 && x.push({
					type: `additional_tools`,
					role: `developer`,
					tools: o
				});
				break;
			}
			switch (n) {
				case `system`: {
					let e = $(M, r);
					x.push({
						...i && { type: `message` },
						role: `system`,
						content: e == null ? j : [{
							type: `input_text`,
							text: j,
							prompt_cache_breakpoint: e
						}]
					});
					break;
				}
				case `developer`: {
					let e = $(M, r);
					x.push({
						...i && { type: `message` },
						role: `developer`,
						content: e == null ? j : [{
							type: `input_text`,
							text: j,
							prompt_cache_breakpoint: e
						}]
					});
					break;
				}
				case `remove`:
					S.push({
						type: `other`,
						message: `system messages are removed for this model`
					});
					break;
				default: throw Error(`Unsupported system message mode: ${n}`);
			}
			break;
		}
		case `user`:
			x.push({
				...i && { type: `message` },
				role: `user`,
				content: j.map((e, t) => {
					switch (e.type) {
						case `text`: {
							let t = $(e.providerOptions, r);
							return {
								type: `input_text`,
								text: e.text,
								...t != null && { prompt_cache_breakpoint: t }
							};
						}
						case `file`: {
							let n = $(e.providerOptions, r);
							switch (e.data.type) {
								case `reference`: {
									let t = Xr$1({
										reference: e.data.reference,
										provider: r
									});
									return Mt$1(e.mediaType) === `image` ? {
										type: `input_image`,
										file_id: t,
										detail: e.providerOptions?.[r]?.imageDetail,
										...n != null && { prompt_cache_breakpoint: n }
									} : {
										type: `input_file`,
										file_id: t,
										...n != null && { prompt_cache_breakpoint: n }
									};
								}
								case `text`: throw new A({ functionality: `text file parts` });
								case `url`:
								case `data`:
									if (Mt$1(e.mediaType) === `image`) return {
										type: `input_image`,
										...e.data.type === `url` ? { image_url: e.data.url.toString() } : typeof e.data.data == `string` && hi(e.data.data, a) ? { file_id: e.data.data } : { image_url: `data:${Yr$1({ part: e })};base64,${at$1(e.data.data)}` },
										detail: e.providerOptions?.[r]?.imageDetail,
										...n != null && { prompt_cache_breakpoint: n }
									};
									{
										if (e.data.type === `url`) return {
											type: `input_file`,
											file_url: e.data.url.toString(),
											...n != null && { prompt_cache_breakpoint: n }
										};
										let r = Yr$1({ part: e });
										if (r !== `application/pdf` && !o) throw new A({ functionality: `file part media type ${r}` });
										return {
											type: `input_file`,
											...typeof e.data.data == `string` && hi(e.data.data, a) ? { file_id: e.data.data } : {
												filename: e.filename ?? (r === `application/pdf` ? `part-${t}.pdf` : `part-${t}`),
												file_data: `data:${r};base64,${at$1(e.data.data)}`
											},
											...n != null && { prompt_cache_breakpoint: n }
										};
									}
							}
						}
					}
				})
			});
			break;
		case `assistant`: {
			let e = {}, n = /* @__PURE__ */ new Set(), a = !1;
			for (let o of j) switch (o.type) {
				case `text`: {
					let e = o.providerOptions?.[r], t = e?.itemId, u = e?.phase;
					if (l && t != null) break;
					if (s && t != null && (!c || a)) {
						n.has(t) || (n.add(t), x.push({
							type: `item_reference`,
							id: t
						}));
						break;
					}
					x.push({
						...i && { type: `message` },
						role: `assistant`,
						content: o.text,
						...u != null && { phase: u }
					});
					break;
				}
				case `tool-call`: {
					let e = ai({
						providerOptions: o.providerOptions,
						providerOptionsName: r
					}), n = e == null ? void 0 : D.get(e.toolCallId);
					if (e != null && n != null && fi(n.metadata, e)) {
						O.has(n.metadata.toolCallId) || (O.add(n.metadata.toolCallId), l || x.push({
							type: `function_call`,
							call_id: n.metadata.toolCallId,
							name: n.metadata.toolName,
							arguments: n.metadata.input
						}));
						break;
					}
					let i = o.providerOptions?.[r]?.itemId ?? o.providerMetadata?.[r]?.itemId, a = o.providerOptions?.[r]?.namespace ?? o.providerMetadata?.[r]?.namespace, c = o.providerOptions?.[r]?.async ?? o.providerMetadata?.[r]?.async, u = o.providerOptions?.[r]?.caller;
					if (u?.type === `program` && w.add(o.toolCallId), l && i != null) break;
					let v = t.toProviderToolName(o.toolName);
					if (o.toolName === g) {
						if (s && i != null) {
							x.push({
								type: `item_reference`,
								id: i
							});
							break;
						}
						let e = typeof o.input == `string` ? await X$1({
							text: o.input,
							schema: or
						}) : await kr$1({
							value: o.input,
							schema: or
						}), t = e.call_id == null ? `server` : `client`;
						x.push({
							type: `tool_search_call`,
							id: i ?? o.toolCallId,
							execution: t,
							call_id: e.call_id ?? null,
							status: `completed`,
							arguments: e.arguments
						});
						break;
					}
					if (v === `programmatic_tool_calling`) {
						if (s && i != null) {
							x.push({
								type: `item_reference`,
								id: i
							});
							break;
						}
						let e = await kr$1({
							value: o.input,
							schema: Er
						});
						x.push({
							type: `program`,
							id: i ?? o.toolCallId,
							call_id: o.toolCallId,
							code: e.code,
							fingerprint: e.fingerprint
						});
						break;
					}
					if (o.providerExecuted && (s && i != null && x.push({
						type: `item_reference`,
						id: i
					}), s || !p || v !== `shell`)) break;
					let y = f && v === `local_shell` || p && v === `shell` || m && v === `apply_patch` || h && v === `computer` || (_?.has(v) ?? !1);
					if (d && s && i != null && y) break;
					if (s && i != null && y) {
						x.push({
							type: `item_reference`,
							id: i
						});
						break;
					}
					if (f && v === `local_shell`) {
						let e = await kr$1({
							value: o.input,
							schema: Zn
						});
						x.push({
							type: `local_shell_call`,
							call_id: o.toolCallId,
							id: i,
							action: {
								type: `exec`,
								command: e.action.command,
								timeout_ms: e.action.timeoutMs,
								user: e.action.user,
								working_directory: e.action.workingDirectory,
								env: e.action.env
							}
						});
						break;
					}
					if (p && v === `shell`) {
						let e = await kr$1({
							value: o.input,
							schema: er
						});
						x.push({
							type: `shell_call`,
							call_id: o.toolCallId,
							id: i,
							status: `completed`,
							action: {
								commands: e.action.commands,
								timeout_ms: e.action.timeoutMs,
								max_output_length: e.action.maxOutputLength
							}
						});
						break;
					}
					if (m && v === `apply_patch`) {
						let e = await kr$1({
							value: o.input,
							schema: yn
						});
						x.push({
							type: `apply_patch_call`,
							call_id: e.callId,
							id: i,
							status: `completed`,
							operation: e.operation
						});
						break;
					}
					if (h && v === `computer`) {
						let e = await kr$1({
							value: o.input,
							schema: Mn
						});
						x.push({
							type: `computer_call`,
							call_id: o.toolCallId,
							id: i,
							status: e.status,
							actions: e.actions.map((e) => {
								switch (e.type) {
									case `click`:
									case `double_click`:
									case `move`: return {
										...e,
										keys: e.keys
									};
									case `drag`: return {
										...e,
										keys: e.keys
									};
									case `scroll`: return {
										type: `scroll`,
										x: e.x,
										y: e.y,
										scroll_x: e.scrollX,
										scroll_y: e.scrollY,
										keys: e.keys
									};
									default: return e;
								}
							}),
							pending_safety_checks: e.pendingSafetyChecks.map((e) => ({
								id: e.id,
								code: e.code,
								message: e.message
							}))
						});
						break;
					}
					if (_?.has(v)) {
						x.push({
							type: `custom_tool_call`,
							call_id: o.toolCallId,
							name: v,
							input: typeof o.input == `string` ? o.input : Di$1(o.input),
							...c != null && { async: c },
							id: i
						});
						break;
					}
					x.push({
						type: `function_call`,
						call_id: o.toolCallId,
						name: v,
						arguments: ci(o.input),
						...c != null && { async: c },
						...a != null && { namespace: a },
						...u != null && { caller: li(u) }
					});
					break;
				}
				case `tool-result`: {
					if (o.output.type === `execution-denied` || o.output.type === `json` && typeof o.output.value == `object` && o.output.value != null && `type` in o.output.value && o.output.value.type === `execution-denied` || l) break;
					let e = t.toProviderToolName(o.toolName);
					if (e === `web_search` || e === `web_search_preview`) {
						let e = o.providerOptions?.[r]?.itemId ?? o.toolCallId;
						if (s) {
							x.push({
								type: `item_reference`,
								id: e
							});
							break;
						}
						let t = await ui({
							output: o.output,
							id: e
						});
						if (t != null) {
							x.push(t);
							break;
						}
					}
					if (o.toolName === g) {
						let e = o.providerOptions?.[r]?.itemId ?? o.providerMetadata?.[r]?.itemId ?? o.toolCallId;
						if (s) x.push({
							type: `item_reference`,
							id: e
						});
						else if (o.output.type === `json`) {
							let t = await kr$1({
								value: o.output.value,
								schema: sr
							});
							x.push({
								type: `tool_search_output`,
								id: e,
								execution: `server`,
								call_id: null,
								status: `completed`,
								tools: t.tools
							});
						}
						break;
					}
					if (e === `programmatic_tool_calling`) {
						let e = o.providerOptions?.[r]?.itemId ?? o.providerMetadata?.[r]?.itemId ?? o.toolCallId;
						if (s) x.push({
							type: `item_reference`,
							id: e
						});
						else if (o.output.type === `json`) {
							let t = await kr$1({
								value: o.output.value,
								schema: Dr
							});
							x.push({
								type: `program_output`,
								id: e,
								call_id: o.toolCallId,
								result: t.result,
								status: t.status
							});
						}
						break;
					}
					if (p && e === `shell`) {
						if (o.output.type === `json`) {
							let e = await kr$1({
								value: o.output.value,
								schema: tr
							});
							x.push({
								type: `shell_call_output`,
								call_id: o.toolCallId,
								...e.maxOutputLength != null && { max_output_length: e.maxOutputLength },
								output: e.output.map((e) => ({
									stdout: e.stdout,
									stderr: e.stderr,
									outcome: e.outcome.type === `timeout` ? { type: `timeout` } : {
										type: `exit`,
										exit_code: e.outcome.exitCode
									}
								}))
							});
						}
						break;
					}
					if (s) {
						let e = o.providerOptions?.[r]?.itemId ?? o.toolCallId;
						x.push({
							type: `item_reference`,
							id: e
						});
					} else S.push({
						type: `other`,
						message: `Results for OpenAI tool ${o.toolName} are not sent to the API when store is false`
					});
					break;
				}
				case `reasoning`: {
					a = !0;
					let t = await Mr$1({
						provider: r,
						providerOptions: o.providerOptions,
						schema: _i
					}), n = t?.itemId;
					if ((l || d) && n != null) break;
					if (n != null) {
						let r = e[n];
						if (s) r === void 0 && (x.push({
							type: `item_reference`,
							id: n
						}), e[n] = {
							type: `reasoning`,
							id: n,
							summary: []
						});
						else {
							let i = [];
							o.text.length > 0 ? i.push({
								type: `summary_text`,
								text: o.text
							}) : r !== void 0 && S.push({
								type: `other`,
								message: `Cannot append empty reasoning part to existing reasoning sequence. Skipping reasoning part: ${Di$1(o)}.`
							}), r === void 0 ? (e[n] = {
								type: `reasoning`,
								id: n,
								encrypted_content: t?.reasoningEncryptedContent,
								summary: i
							}, x.push(e[n])) : (r.summary.push(...i), t?.reasoningEncryptedContent != null && (r.encrypted_content = t.reasoningEncryptedContent));
						}
					} else {
						let e = t?.reasoningEncryptedContent;
						if (e != null) {
							let t = [];
							o.text.length > 0 && t.push({
								type: `summary_text`,
								text: o.text
							}), x.push({
								type: `reasoning`,
								encrypted_content: e,
								summary: t
							});
						} else S.push({
							type: `other`,
							message: `Non-OpenAI reasoning parts are not supported. Skipping reasoning part: ${Di$1(o)}.`
						});
					}
					break;
				}
				case `custom`: if (o.kind === `openai.compaction`) {
					let e = o.providerOptions?.[r], t = e?.itemId;
					if (l && t != null) break;
					if (s && t != null) {
						x.push({
							type: `item_reference`,
							id: t
						});
						break;
					}
					let n = e?.encryptedContent;
					t != null && x.push({
						type: `compaction`,
						id: t,
						encrypted_content: n
					});
				}
			}
			break;
		}
		case `tool`:
			for (let e of j) {
				if (e.type === `tool-approval-response`) {
					let t = e;
					if (C.has(t.approvalId)) continue;
					C.add(t.approvalId), s && !l && !d && x.push({
						type: `item_reference`,
						id: t.approvalId
					}), x.push({
						type: `mcp_approval_response`,
						approval_request_id: t.approvalId,
						approve: t.approved
					});
					continue;
				}
				let n = ai({
					providerOptions: e.providerOptions,
					providerOptionsName: r
				}), i = n == null ? void 0 : D.get(n.toolCallId);
				if (n != null && i != null && fi(i.metadata, n)) {
					if (!k.has(i.metadata.toolCallId)) {
						k.add(i.metadata.toolCallId);
						let e = await Promise.all(i.results.map(async (e) => {
							let t = mi({
								output: e.output,
								toolResultProviderOptions: e.providerOptions,
								providerOptionsName: r
							});
							return {
								output: await di({
									output: e.output,
									toolName: e.toolName,
									outputSchemaToolNames: v,
									providerOptionsName: r,
									warnings: S
								}),
								promptCacheBreakpoint: t
							};
						})), t = e.map(({ output: e }) => typeof e == `string` ? e : Di$1(e)), n = e.some(({ promptCacheBreakpoint: e }) => e != null);
						x.push({
							type: `function_call_output`,
							call_id: i.metadata.toolCallId,
							output: n ? t.map((t, n) => ({
								type: `input_text`,
								text: n === 0 ? t : `\n${t}`,
								...e[n].promptCacheBreakpoint != null && { prompt_cache_breakpoint: e[n].promptCacheBreakpoint }
							})) : t.join(`
`)
						});
						for (let e of i.results) {
							let t = await vi({
								providerOptions: e.providerOptions,
								providerOptionsName: r
							});
							t?.length && x.push({
								type: `additional_tools`,
								role: `developer`,
								tools: t
							});
						}
					}
					continue;
				}
				let a = e.output;
				if (a.type === `execution-denied` && a.providerOptions?.openai?.approvalId) continue;
				let o = t.toProviderToolName(e.toolName);
				if (e.toolName === g && a.type === `json`) {
					let t = await kr$1({
						value: a.value,
						schema: sr
					});
					x.push({
						type: `tool_search_output`,
						execution: `client`,
						call_id: e.toolCallId,
						status: `completed`,
						tools: t.tools
					});
					continue;
				}
				if (f && o === `local_shell` && a.type === `json`) {
					let t = await kr$1({
						value: a.value,
						schema: Qn
					});
					x.push({
						type: `local_shell_call_output`,
						call_id: e.toolCallId,
						output: t.output
					});
					continue;
				}
				if (p && o === `shell` && a.type === `json`) {
					let t = await kr$1({
						value: a.value,
						schema: tr
					});
					x.push({
						type: `shell_call_output`,
						call_id: e.toolCallId,
						...t.maxOutputLength != null && { max_output_length: t.maxOutputLength },
						output: t.output.map((e) => ({
							stdout: e.stdout,
							stderr: e.stderr,
							outcome: e.outcome.type === `timeout` ? { type: `timeout` } : {
								type: `exit`,
								exit_code: e.outcome.exitCode
							}
						}))
					});
					continue;
				}
				if (m && e.toolName === `apply_patch` && a.type === `json`) {
					let t = await kr$1({
						value: a.value,
						schema: bn
					});
					x.push({
						type: `apply_patch_call_output`,
						call_id: e.toolCallId,
						status: t.status,
						output: t.output
					});
					continue;
				}
				if (h && o === `computer` && a.type === `json`) {
					let t = await kr$1({
						value: a.value,
						schema: Nn
					});
					x.push({
						type: `computer_call_output`,
						call_id: e.toolCallId,
						output: {
							type: `computer_screenshot`,
							image_url: t.output.imageUrl,
							file_id: t.output.fileId,
							detail: t.output.detail
						},
						acknowledged_safety_checks: t.acknowledgedSafetyChecks?.map((e) => ({
							id: e.id,
							code: e.code,
							message: e.message
						}))
					});
					continue;
				}
				if (_?.has(o)) {
					let t = mi({
						output: a,
						toolResultProviderOptions: e.providerOptions,
						providerOptionsName: r
					}), n = (e) => t == null ? e : [{
						type: `input_text`,
						text: e,
						prompt_cache_breakpoint: t
					}], i;
					switch (a.type) {
						case `text`:
							i = n(a.value);
							break;
						case `error-text`:
						case `error-json`:
							i = n(Di$1({ error: a.value }));
							break;
						case `execution-denied`:
							i = n(a.reason ?? `Tool call execution denied.`);
							break;
						case `json`:
							i = n(Di$1(a.value));
							break;
						case `content`:
							i = a.value.map((e) => {
								let t = $(e.providerOptions, r);
								switch (e.type) {
									case `text`: return {
										type: `input_text`,
										text: e.text,
										...t != null && { prompt_cache_breakpoint: t }
									};
									case `file`: {
										let n = Mt$1(e.mediaType), i = e.providerOptions?.[r]?.imageDetail;
										if (e.data.type === `data`) {
											let r = Yr$1({ part: e });
											return n === `image` ? {
												type: `input_image`,
												image_url: `data:${r};base64,${at$1(e.data.data)}`,
												detail: i,
												...t != null && { prompt_cache_breakpoint: t }
											} : {
												type: `input_file`,
												filename: e.filename ?? `data`,
												file_data: `data:${r};base64,${at$1(e.data.data)}`,
												...t != null && { prompt_cache_breakpoint: t }
											};
										}
										if (e.data.type === `url`) return n === `image` ? {
											type: `input_image`,
											image_url: e.data.url.toString(),
											detail: i,
											...t != null && { prompt_cache_breakpoint: t }
										} : {
											type: `input_file`,
											file_url: e.data.url.toString(),
											...t != null && { prompt_cache_breakpoint: t }
										};
										S.push({
											type: `other`,
											message: `unsupported custom tool content part type: ${e.type} with data type: ${e.data.type}`
										});
										return;
									}
									default:
										S.push({
											type: `other`,
											message: `unsupported custom tool content part type: ${e.type}`
										});
										return;
								}
							}).filter(on$1);
							break;
						default: i = ``;
					}
					x.push({
						type: `custom_tool_call_output`,
						call_id: e.toolCallId,
						output: i
					});
					continue;
				}
				let c = e.providerOptions?.[r]?.caller;
				if (a.type === `execution-denied` && (c?.type === `program` || w.has(e.toolCallId))) throw new A({ functionality: `execution-denied results for programmatic tool calls` });
				let y = await di({
					output: a,
					toolName: e.toolName,
					outputSchemaToolNames: v,
					promptCacheBreakpoint: mi({
						output: a,
						toolResultProviderOptions: e.providerOptions,
						providerOptionsName: r
					}),
					providerOptionsName: r,
					warnings: S
				}), O = li(c);
				x.push({
					type: `function_call_output`,
					call_id: e.toolCallId,
					output: y,
					...O != null && { caller: O }
				});
				let A$2 = await vi({
					providerOptions: e.providerOptions,
					providerOptionsName: r
				});
				A$2?.length && x.push({
					type: `additional_tools`,
					role: `developer`,
					tools: A$2
				});
			}
			break;
		default: throw Error(`Unsupported role: ${A$1}`);
	}
	return !s && x.some((e) => `type` in e && e.type === `reasoning` && e.encrypted_content == null) && (S.push({
		type: `other`,
		message: `Reasoning parts without encrypted content are not supported when store is false. Skipping reasoning parts.`
	}), x = x.filter((e) => !(`type` in e) || e.type !== `reasoning` || e.encrypted_content != null)), {
		input: x,
		warnings: S
	};
}
const _i = br$1(() => Or$1(Fc.object({
	itemId: Fc.string().nullish(),
	reasoningEncryptedContent: Fc.string().nullish()
})));
async function vi({ providerOptions: e, providerOptionsName: t }) {
	let n = await Mr$1({
		provider: t,
		providerOptions: e,
		schema: ti
	});
	return n?.additionalTools != null || t === `openai` ? n?.additionalTools : (await Mr$1({
		provider: `openai`,
		providerOptions: e,
		schema: ti
	}))?.additionalTools;
}
function yi(e, t, n) {
	if (e.type === `url_citation`) return {
		type: `source`,
		sourceType: `url`,
		id: n,
		url: e.url,
		title: e.title
	};
	let r = e.type === `file_path` ? e.file_id : e.filename;
	return {
		type: `source`,
		sourceType: `document`,
		id: n,
		mediaType: e.type === `file_path` ? `application/octet-stream` : `text/plain`,
		title: r,
		filename: r,
		providerMetadata: { [t]: {
			type: e.type,
			fileId: e.file_id,
			...e.type === `container_file_citation` ? { containerId: e.container_id } : { index: e.index }
		} }
	};
}
function bi(e, t) {
	return e.flatMap((e) => e.type === `file_path` ? [] : [{
		source: yi(e, t, e.type === `url_citation` ? e.url : e.file_id),
		...`start_index` in e ? {
			startIndex: e.start_index,
			endIndex: e.end_index
		} : {}
	}]);
}
async function xi({ tools: e, toolChoice: t, allowedTools: n, toolNameMapping: r, customProviderToolNames: i, outputSchemaToolNames: a, supportsAsyncToolCalling: o = !0, providerOptionsName: s = `openai` }) {
	e = e?.length ? e : void 0;
	let c = [];
	if (e == null) return {
		tools: void 0,
		toolChoice: void 0,
		toolWarnings: c
	};
	let l = [], u = /* @__PURE__ */ new Map(), d = i ?? /* @__PURE__ */ new Set(), f = /* @__PURE__ */ new Map(), p = /* @__PURE__ */ new Map(), m = (e, t, n) => {
		if (f.set(e, t), n == null || n === e) return;
		let r = p.get(n);
		r == null ? p.set(n, t) : r !== `ambiguous` && !Ci(r, t) && p.set(n, `ambiguous`);
	};
	for (let i of e) switch (i.type) {
		case `function`: {
			let e = i.providerOptions?.[s] ?? i.providerOptions?.openai;
			if (e?.outputSchema != null && a?.add(i.name), e?.omitFromRequestTools === !0) {
				if (m(i.name, {
					supported: !1,
					reason: `tools omitted from the request tools array cannot be allow-listed`
				}, void 0), n == null && t?.type === `tool` && t.toolName === i.name) throw new A({ functionality: `forcing tool "${i.name}" omitted from the request tools array; use automatic tool choice for history-loaded tools` });
				break;
			}
			let r = Ti({
				tool: i,
				options: e,
				toolWarnings: c,
				async: Ei({
					value: e?.async,
					supportsAsyncToolCalling: o,
					toolName: i.name,
					toolWarnings: c
				})
			}), d = e?.namespace;
			if (d == null) l.push(r);
			else {
				let e = u.get(d.name);
				if (e == null) e = {
					type: `namespace`,
					name: d.name,
					description: d.description,
					tools: []
				}, u.set(d.name, e), l.push(e);
				else if (e.description !== d.description) throw new A({ functionality: `conflicting descriptions for OpenAI tool namespace "${d.name}"` });
				e.tools.push(r);
			}
			m(i.name, d == null ? e?.deferLoading === !0 ? {
				supported: !1,
				reason: `deferred tools are not visible to tool_choice.allowed_tools`
			} : {
				supported: !0,
				entry: {
					type: `function`,
					name: i.name
				}
			} : {
				supported: !1,
				reason: `tools inside an OpenAI tool namespace are not visible to tool_choice.allowed_tools`
			}, void 0);
			break;
		}
		case `provider`: {
			let e = l.length;
			switch (i.id) {
				case `openai.file_search`: {
					let e = await kr$1({
						value: i.args,
						schema: Un
					});
					l.push({
						type: `file_search`,
						vector_store_ids: e.vectorStoreIds,
						max_num_results: e.maxNumResults,
						ranking_options: e.ranking ? {
							ranker: e.ranking.ranker,
							score_threshold: e.ranking.scoreThreshold
						} : void 0,
						filters: e.filters
					});
					break;
				}
				case `openai.local_shell`:
					l.push({ type: `local_shell` });
					break;
				case `openai.shell`: {
					let e = await kr$1({
						value: i.args,
						schema: rr
					});
					l.push({
						type: `shell`,
						...e.environment && { environment: Di(e.environment) }
					});
					break;
				}
				case `openai.apply_patch`:
					l.push({ type: `apply_patch` });
					break;
				case `openai.computer`:
					l.push({ type: `computer` });
					break;
				case `openai.web_search_preview`: {
					let e = await kr$1({
						value: i.args,
						schema: hr
					});
					l.push({
						type: `web_search_preview`,
						search_context_size: e.searchContextSize,
						user_location: e.userLocation
					});
					break;
				}
				case `openai.web_search`: {
					let e = await kr$1({
						value: i.args,
						schema: ur
					});
					l.push({
						type: `web_search`,
						filters: e.filters == null ? void 0 : {
							allowed_domains: e.filters.allowedDomains,
							blocked_domains: e.filters.blockedDomains
						},
						external_web_access: e.externalWebAccess,
						search_context_size: e.searchContextSize,
						user_location: e.userLocation
					});
					break;
				}
				case `openai.code_interpreter`: {
					let e = await kr$1({
						value: i.args,
						schema: Dn
					});
					l.push({
						type: `code_interpreter`,
						container: e.container == null ? {
							type: `auto`,
							file_ids: void 0
						} : typeof e.container == `string` ? e.container : {
							type: `auto`,
							file_ids: e.container.fileIds,
							memory_limit: e.container.memoryLimit,
							network_policy: e.container.networkPolicy == null ? void 0 : e.container.networkPolicy.type === `disabled` ? { type: `disabled` } : {
								type: `allowlist`,
								allowed_domains: e.container.networkPolicy.allowedDomains,
								domain_secrets: e.container.networkPolicy.domainSecrets
							}
						}
					});
					break;
				}
				case `openai.image_generation`: {
					let e = await kr$1({
						value: i.args,
						schema: Kn
					});
					l.push({
						type: `image_generation`,
						action: e.action,
						background: e.background,
						input_fidelity: e.inputFidelity,
						input_image_mask: e.inputImageMask ? {
							file_id: e.inputImageMask.fileId,
							image_url: e.inputImageMask.imageUrl
						} : void 0,
						model: e.model,
						moderation: e.moderation,
						partial_images: e.partialImages,
						quality: e.quality,
						output_compression: e.outputCompression,
						output_format: e.outputFormat,
						size: e.size
					});
					break;
				}
				case `openai.mcp`: {
					let e = await kr$1({
						value: i.args,
						schema: xr
					}), t = (e) => ({ tool_names: e.toolNames }), n = e.requireApproval, r = n == null ? void 0 : typeof n == `string` ? n : n.never == null ? void 0 : { never: t(n.never) };
					l.push({
						type: `mcp`,
						server_label: e.serverLabel,
						allowed_tools: Array.isArray(e.allowedTools) ? e.allowedTools : e.allowedTools ? {
							read_only: e.allowedTools.readOnly,
							tool_names: e.allowedTools.toolNames
						} : void 0,
						authorization: e.authorization,
						connector_id: e.connectorId,
						headers: e.headers,
						require_approval: r ?? `never`,
						server_description: e.serverDescription,
						server_url: e.serverUrl,
						tunnel_id: e.tunnelId
					});
					break;
				}
				case `openai.custom`: {
					let e = await kr$1({
						value: i.args,
						schema: In
					});
					l.push({
						type: `custom`,
						name: i.name,
						description: e.description,
						...Ei({
							value: e.async,
							supportsAsyncToolCalling: o,
							toolName: i.name,
							toolWarnings: c
						}) == null ? {} : { async: e.async },
						format: e.format
					}), d.add(i.name);
					break;
				}
				case `openai.programmatic_tool_calling`:
					l.push({ type: `programmatic_tool_calling` });
					break;
				case `openai.tool_search`: {
					let e = await kr$1({
						value: i.args,
						schema: ar
					});
					l.push({
						type: `tool_search`,
						...e.execution == null ? {} : { execution: e.execution },
						...e.description == null ? {} : { description: e.description },
						...e.parameters == null ? {} : { parameters: e.parameters }
					});
					break;
				}
			}
			if (l.length > e) {
				let t = l[e];
				m(i.name, wi(t), r?.toProviderToolName(i.name));
			}
			break;
		}
		default: c.push({
			type: `unsupported`,
			feature: `function tool ${i}`
		});
	}
	if (n != null) {
		let e = [], t = [];
		for (let i of n.toolNames) {
			let n = f.get(i), a = n ?? p.get(i);
			n != null && p.has(i) && c.push({
				type: `unsupported`,
				feature: `allowedTools entry "${i}"`,
				details: `this name is both a tool name and the provider tool name of another tool in this request; the tool with this name is allowed`
			}), a === `ambiguous` ? (c.push({
				type: `unsupported`,
				feature: `allowedTools entry "${i}"`,
				details: `several tools in this request share this provider tool name; use the tool name from the tools for this request instead`
			}), t.push(i)) : a == null ? (c.push({
				type: `unsupported`,
				feature: `allowedTools entry "${i}"`,
				details: `the tool is not part of the tools for this request and is sent as a function tool`
			}), e.push({
				type: `function`,
				name: r?.toProviderToolName(i) ?? i
			})) : a.supported ? e.push(a.entry) : (c.push({
				type: `unsupported`,
				feature: `allowedTools entry "${i}"`,
				details: `${a.reason}; the tool is removed from the allowed tools`
			}), t.push(i));
		}
		if (e.length === 0) throw new A({ functionality: `allowedTools with only tools that cannot be allow-listed (${t.join(`, `)})` });
		return {
			tools: l,
			toolChoice: {
				type: `allowed_tools`,
				mode: n.mode ?? `auto`,
				tools: e
			},
			toolWarnings: c
		};
	}
	if (t == null) return {
		tools: l,
		toolChoice: void 0,
		toolWarnings: c
	};
	let h = t.type;
	switch (h) {
		case `auto`:
		case `none`:
		case `required`: return {
			tools: l,
			toolChoice: h,
			toolWarnings: c
		};
		case `tool`: {
			let e = r?.toProviderToolName(t.toolName) ?? t.toolName;
			return {
				tools: l,
				toolChoice: e === `code_interpreter` || e === `file_search` || e === `image_generation` || e === `web_search_preview` || e === `web_search` || e === `mcp` || e === `apply_patch` || e === `computer` || e === `programmatic_tool_calling` ? { type: e } : d.has(e) ? {
					type: `custom`,
					name: e
				} : {
					type: `function`,
					name: e
				},
				toolWarnings: c
			};
		}
		default: throw new A({ functionality: `tool choice type: ${h}` });
	}
}
function Si(e) {
	switch (e.type) {
		case `mcp`: return `mcp:${e.server_label}`;
		case `function`:
		case `custom`: return `${e.type}:${e.name}`;
		default: return e.type;
	}
}
function Ci(e, t) {
	return e.supported && t.supported ? Si(e.entry) === Si(t.entry) : !e.supported && !t.supported && e.reason === t.reason;
}
function wi(e) {
	switch (e.type) {
		case `custom`: return {
			supported: !0,
			entry: {
				type: `custom`,
				name: e.name
			}
		};
		case `mcp`: return {
			supported: !0,
			entry: {
				type: `mcp`,
				server_label: e.server_label
			}
		};
		case `file_search`:
		case `web_search`:
		case `web_search_preview`:
		case `image_generation`:
		case `code_interpreter`:
		case `computer`:
		case `apply_patch`:
		case `shell`:
		case `local_shell`:
		case `programmatic_tool_calling`: return {
			supported: !0,
			entry: { type: e.type }
		};
		default: return {
			supported: !1,
			reason: `OpenAI does not support ${e.type} tools in tool_choice.allowed_tools`
		};
	}
}
function Ti({ tool: e, options: t, toolWarnings: n, async: r }) {
	let i = t?.deferLoading, a = Bt(e.inputSchema), o = t?.outputSchema == null ? void 0 : Bt(t.outputSchema);
	return n.push(...a.warnings, ...o?.warnings ?? []), {
		type: `function`,
		name: e.name,
		description: e.description,
		parameters: a.schema,
		...r == null ? {} : { async: r },
		strict: e.strict ?? !1,
		...i == null ? {} : { defer_loading: i },
		...t?.allowedCallers == null ? {} : { allowed_callers: t.allowedCallers },
		...t?.outputSchema == null ? {} : { output_schema: o?.schema }
	};
}
function Ei({ value: e, supportsAsyncToolCalling: t, toolName: n, toolWarnings: r }) {
	if (e !== !0 || t) return e;
	r.push({
		type: `unsupported`,
		feature: `async tool calling for "${n}"`,
		details: `Async tool calling is only supported by GPT-6 and later models.`
	});
}
function Di(e) {
	if (e.type === `containerReference`) return {
		type: `container_reference`,
		container_id: e.containerId
	};
	if (e.type === `containerAuto`) {
		let t = e;
		return {
			type: `container_auto`,
			file_ids: t.fileIds,
			memory_limit: t.memoryLimit,
			network_policy: t.networkPolicy == null ? void 0 : t.networkPolicy.type === `disabled` ? { type: `disabled` } : {
				type: `allowlist`,
				allowed_domains: t.networkPolicy.allowedDomains,
				domain_secrets: t.networkPolicy.domainSecrets
			},
			skills: Oi(t.skills)
		};
	}
	return {
		type: `local`,
		skills: e.skills
	};
}
function Oi(e) {
	return e?.map((e) => e.type === `skillReference` ? {
		type: `skill_reference`,
		skill_id: Xr$1({
			reference: e.providerReference ?? {},
			provider: `openai`
		}),
		version: e.version ?? `latest`
	} : {
		type: `inline`,
		name: e.name,
		description: e.description,
		source: {
			type: `base64`,
			media_type: e.source.mediaType,
			data: e.source.data
		}
	});
}
function ki(e) {
	let t = {};
	for (let n of e) if (n.role === `assistant`) for (let e of n.content) {
		if (e.type !== `tool-call`) continue;
		let n = e.providerOptions?.openai?.approvalRequestId;
		n != null && (t[n] = e.toolCallId);
	}
	return t;
}
function Ai(e) {
	switch (e.type) {
		case `click`: return {
			type: `click`,
			button: e.button,
			x: e.x,
			y: e.y,
			...e.keys != null && { keys: e.keys }
		};
		case `double_click`: return {
			type: `double_click`,
			x: e.x,
			y: e.y,
			...e.keys != null && { keys: e.keys }
		};
		case `drag`: return {
			type: `drag`,
			path: e.path,
			...e.keys != null && { keys: e.keys }
		};
		case `keypress`: return e;
		case `move`: return {
			type: `move`,
			x: e.x,
			y: e.y,
			...e.keys != null && { keys: e.keys }
		};
		case `screenshot`: return e;
		case `scroll`: return {
			type: `scroll`,
			x: e.x,
			y: e.y,
			scrollX: e.scroll_x,
			scrollY: e.scroll_y,
			...e.keys != null && { keys: e.keys }
		};
		case `type`: return e;
		case `wait`: return e;
	}
}
function ji({ action: e, actions: t, pending_safety_checks: n, status: r }) {
	return {
		actions: (t ?? (e == null ? [] : [e])).map(Ai),
		pendingSafetyChecks: n?.map((e) => ({
			id: e.id,
			...e.code != null && { code: e.code },
			...e.message != null && { message: e.message }
		})) ?? [],
		status: r
	};
}
const Mi = {
	"image/*": [/^https?:\/\/.*$/],
	"application/pdf": [/^https?:\/\/.*$/]
};
function Ni({ modelCapabilities: e, options: t }) {
	if (!e.configurationUpdates) return `Configuration updates are only supported by GPT-6 and later models`;
	if (t?.reasoningMode === `pro` || t?.contextManagement != null || t?.truncation === `auto`) return `Configuration updates require standard reasoning mode without automatic compaction or automatic truncation`;
}
var Pi = class e {
	static [u](e) {
		return yi$1({
			modelId: e.modelId,
			config: e.config
		});
	}
	static [d](t) {
		return new e(t.modelId, De(t.config));
	}
	constructor(e, t) {
		this.specificationVersion = `v4`, this.supportedUrls = Mi, this.modelId = e, this.config = t;
	}
	get provider() {
		return this.config.provider;
	}
	static async prepareRequest({ modelId: e, config: t, options: { maxOutputTokens: n, temperature: r, stopSequences: i, topP: a, topK: o, presencePenalty: c, frequencyPenalty: l, seed: u, prompt: d, reasoning: f, providerOptions: p, tools: m, toolChoice: h, responseFormat: g } }) {
		let _ = [], { capabilities: { language: v }, requestConfig: { language: y } } = ft(e);
		o != null && _.push({
			type: `unsupported`,
			feature: `topK`
		}), u != null && _.push({
			type: `unsupported`,
			feature: `seed`
		}), c != null && _.push({
			type: `unsupported`,
			feature: `presencePenalty`
		}), l != null && _.push({
			type: `unsupported`,
			feature: `frequencyPenalty`
		}), i != null && _.push({
			type: `unsupported`,
			feature: `stopSequences`
		});
		let b = t.provider.includes(`azure`) ? `azure` : `openai`, { options: x } = await Nr$1({
			providerOptions: p,
			namespaces: [b, `openai`],
			resolution: `first`,
			schema: $r
		}), S = At({
			providerReasoningEffort: x?.reasoningEffort,
			reasoning: f,
			supportedReasoningEfforts: v.reasoning.efforts,
			warnings: _
		}), C = x?.reasoningSummary === void 0 ? S != null && S !== `none` ? `detailed` : void 0 : x.reasoningSummary, w = x?.forceReasoning ?? v.reasoning.support === !0;
		x?.conversation && x?.previousResponseId && _.push({
			type: `unsupported`,
			feature: `conversation`,
			details: `conversation and previousResponseId cannot be used together`
		});
		let T = dt$1({
			tools: m,
			providerToolNames: {
				"openai.code_interpreter": `code_interpreter`,
				"openai.computer": `computer`,
				"openai.file_search": `file_search`,
				"openai.image_generation": `image_generation`,
				"openai.local_shell": `local_shell`,
				"openai.shell": `shell`,
				"openai.web_search": `web_search`,
				"openai.web_search_preview": `web_search_preview`,
				"openai.mcp": `mcp`,
				"openai.apply_patch": `apply_patch`,
				"openai.tool_search": `tool_search`,
				"openai.programmatic_tool_calling": `programmatic_tool_calling`
			}
		}), D = /* @__PURE__ */ new Set(), O = /* @__PURE__ */ new Set(), { tools: k, toolChoice: A$3, toolWarnings: j } = await xi({
			tools: m,
			toolChoice: h,
			allowedTools: x?.allowedTools ?? void 0,
			toolNameMapping: T,
			customProviderToolNames: D,
			outputSchemaToolNames: O,
			supportsAsyncToolCalling: v.tools.async,
			providerOptionsName: b
		}), M = Ni({
			modelCapabilities: v,
			options: x
		}), { input: N, warnings: ee } = await gi({
			prompt: d,
			toolNameMapping: T,
			systemMessageMode: x?.systemMessageMode ?? (w ? `developer` : y.systemMessageMode),
			providerOptionsName: b,
			configurationUpdateUnsupportedReason: M,
			explicitMessageItemType: t.explicitMessageItemType,
			fileIdPrefixes: t.fileIdPrefixes,
			passThroughUnsupportedFiles: x?.passThroughUnsupportedFiles ?? !1,
			store: x?.store ?? !0,
			isReasoningModel: w,
			hasConversation: x?.conversation != null,
			hasPreviousResponseId: x?.previousResponseId != null,
			hasLocalShellTool: B(`openai.local_shell`),
			hasShellTool: B(`openai.shell`),
			hasApplyPatchTool: B(`openai.apply_patch`),
			hasComputerTool: B(`openai.computer`),
			toolSearchToolName: ae(`openai.tool_search`),
			customProviderToolNames: D.size > 0 ? D : void 0,
			outputSchemaToolNames: O.size > 0 ? O : void 0
		});
		_.push(...ee);
		let P = v.reasoning.efforts, F = (t) => t != null && P?.includes(t) === !1 ? `${e} only supports the following reasoning efforts: ${P.join(`, `)}` : void 0;
		for (let e of N) if (e.type === `configuration_update`) {
			let t = F(e.reasoning?.effort);
			if (t != null) throw new A({
				functionality: `Message-level reasoningEffortUpdate`,
				message: t
			});
		}
		let I = x?.reasoningEffortUpdate, te = M ?? F(I);
		if (I != null && te != null) _.push({
			type: `unsupported`,
			feature: `reasoningEffortUpdate`,
			details: te
		});
		else if (I != null) {
			let e = N[0];
			(e?.type !== `configuration_update` || e.reasoning?.effort !== I) && N.unshift({
				type: `configuration_update`,
				reasoning: { effort: I }
			});
		}
		for (let e = 1; e < N.length; e++) if (N[e - 1].type === `configuration_update` && N[e].type === `configuration_update`) throw new A({
			functionality: `Adjacent configuration updates`,
			message: `Configuration updates cannot be consecutive. Set reasoningEffortUpdate and textFormatUpdate in the same empty system message, and omit request-level reasoningEffortUpdate when using message-level updates.`
		});
		x?.compactionTrigger && N.push({ type: `compaction_trigger` });
		let L = x?.strictJsonSchema ?? !0, ne = x?.textFormat == null && g?.type === `json` && g.schema != null ? Bt(g.schema) : void 0;
		ne != null && _.push(...ne.warnings);
		let R = x?.textFormat == null ? void 0 : Qr(x.textFormat, _), z = x?.include;
		function ie(e) {
			z == null ? z = [e] : z.includes(e) || (z = [...z, e]);
		}
		function ae(e) {
			return m?.find((t) => t.type === `provider` && t.id === e)?.name;
		}
		function B(e) {
			return ae(e) != null;
		}
		let oe = typeof x?.logprobs == `number` ? x?.logprobs : x?.logprobs === !0 ? 20 : void 0;
		oe && ie(`message.output_text.logprobs`);
		let se = m?.find((e) => e.type === `provider` && (e.id === `openai.web_search` || e.id === `openai.web_search_preview`))?.name;
		se && t.supportsWebSearchSourcesInclude !== !1 && x?.includeWebSearchSources !== !1 && ie(`web_search_call.action.sources`), B(`openai.code_interpreter`) && ie(`code_interpreter_call.outputs`);
		let ce = x?.store;
		ce === !1 && w && ie(`reasoning.encrypted_content`);
		let V = {
			model: t.requestModelId ?? e,
			input: N,
			temperature: r,
			top_p: a,
			max_output_tokens: n,
			...(g?.type === `json` || R != null || x?.textVerbosity) && { text: {
				...R == null ? g?.type === `json` && { format: ne == null ? { type: `json_object` } : {
					type: `json_schema`,
					strict: L,
					name: g.name ?? `response`,
					description: g.description,
					schema: ne.schema
				} } : { format: R },
				...x?.textVerbosity && { verbosity: x.textVerbosity }
			} },
			conversation: x?.conversation,
			max_tool_calls: x?.maxToolCalls,
			metadata: x?.metadata,
			parallel_tool_calls: x?.parallelToolCalls,
			previous_response_id: x?.previousResponseId,
			store: ce,
			user: x?.user,
			instructions: x?.instructions,
			service_tier: x?.serviceTier,
			include: z,
			prompt_cache_key: x?.promptCacheKey,
			prompt_cache_options: x?.promptCacheOptions && {
				mode: x.promptCacheOptions.mode,
				ttl: x.promptCacheOptions.ttl,
				prewarm: x.promptCacheOptions.prewarm,
				comparison_response_id: x.promptCacheOptions.comparisonResponseId
			},
			prompt_cache_retention: x?.promptCacheRetention,
			safety_identifier: x?.safetyIdentifier,
			top_logprobs: oe,
			truncation: x?.truncation,
			...x?.contextManagement && { context_management: x.contextManagement.map((e) => ({
				type: e.type,
				compact_threshold: e.compactThreshold
			})) },
			...w && (S != null || C != null || x?.reasoningMode != null || x?.reasoningContext != null) && { reasoning: {
				...S != null && { effort: S },
				...C != null && { summary: C },
				...x?.reasoningMode != null && { mode: x.reasoningMode },
				...x?.reasoningContext != null && { context: x.reasoningContext }
			} }
		};
		if (!v.promptCache.retention && V.prompt_cache_retention != null && (V.prompt_cache_retention = void 0, _.push({
			type: `unsupported`,
			feature: `promptCacheRetention`,
			details: `promptCacheRetention is not supported by GPT-6 and later models; use promptCacheOptions instead`
		})), w) {
			let e = S;
			for (let t of N) t.type === `configuration_update` && (e = t.reasoning?.effort ?? e);
			if ((e !== `none` || v.reasoning.sampling !== `reasoning-effort-none`) && (V.temperature != null && (V.temperature = void 0, _.push({
				type: `unsupported`,
				feature: `temperature`,
				details: `temperature is not supported for reasoning models`
			})), V.top_p != null && (V.top_p = void 0, _.push({
				type: `unsupported`,
				feature: `topP`,
				details: `topP is not supported for reasoning models`
			})), v.endpoints.responses.logprobsRequireNonReasoning && (V.top_logprobs != null || V.include?.includes(`message.output_text.logprobs`)))) {
				V.top_logprobs = void 0;
				let e = V.include?.filter((e) => e !== `message.output_text.logprobs`);
				V.include = e != null && e.length > 0 ? e : void 0, _.push({
					type: `unsupported`,
					feature: `logprobs`,
					details: `logprobs is not supported for reasoning models`
				});
			}
		} else x?.reasoningEffort != null && _.push({
			type: `unsupported`,
			feature: `reasoningEffort`,
			details: `reasoningEffort is not supported for non-reasoning models`
		}), x?.reasoningSummary != null && _.push({
			type: `unsupported`,
			feature: `reasoningSummary`,
			details: `reasoningSummary is not supported for non-reasoning models`
		}), x?.reasoningMode != null && _.push({
			type: `unsupported`,
			feature: `reasoningMode`,
			details: `reasoningMode is not supported for non-reasoning models`
		}), x?.reasoningContext != null && _.push({
			type: `unsupported`,
			feature: `reasoningContext`,
			details: `reasoningContext is not supported for non-reasoning models`
		});
		x?.serviceTier === `flex` && !v.serviceTiers.flex && (_.push({
			type: `unsupported`,
			feature: `serviceTier`,
			details: `flex processing is only available for o3, o4-mini, and gpt-5 models`
		}), delete V.service_tier), x?.serviceTier !== `priority` && x?.serviceTier !== `fast` || v.serviceTiers.priority || (_.push({
			type: `unsupported`,
			feature: `serviceTier`,
			details: `priority processing is only available for supported models (gpt-4, gpt-5, gpt-5-mini, o3, o4-mini) and requires Enterprise access. gpt-5-nano is not supported`
		}), delete V.service_tier);
		let le = (m?.find((e) => e.type === `provider` && e.id === `openai.shell`))?.args?.environment?.type, ue = le === `containerAuto` || le === `containerReference`;
		return {
			webSearchToolName: se,
			args: Cn({
				...V,
				tools: k,
				tool_choice: A$3
			}),
			warnings: [..._, ...j],
			store: ce,
			toolNameMapping: T,
			providerOptionsName: b,
			isShellProviderExecuted: ue
		};
	}
	getArgs(t) {
		return e.prepareRequest({
			modelId: this.modelId,
			config: this.config,
			options: t
		});
	}
	async doGenerate(e) {
		let { args: t, warnings: n, webSearchToolName: r, toolNameMapping: i, providerOptionsName: a, isShellProviderExecuted: o } = await this.getArgs(e), s = this.config.url({
			path: `/responses`,
			modelId: this.config.requestModelId ?? this.modelId
		}), c = ki(e.prompt), { responseHeaders: u, value: d, rawValue: f } = await zr$1({
			url: s,
			headers: Ve$1(await qr$1(this.config.headers), e.headers),
			body: t,
			failedResponseHandler: X,
			successfulResponseHandler: ui$1(Xr),
			abortSignal: e.abortSignal,
			fetch: this.config.fetch
		});
		if (d.error) throw new m({
			message: d.error.message,
			url: s,
			requestBodyValues: t,
			statusCode: 400,
			responseHeaders: u,
			responseBody: f,
			isRetryable: !1
		});
		if (d.output == null) {
			let e = d.incomplete_details?.reason;
			throw new m({
				message: e ? `Responses API returned no output (${e})` : `Responses API returned no output`,
				url: s,
				requestBodyValues: t,
				statusCode: 500,
				responseHeaders: u,
				responseBody: f,
				isRetryable: !1
			});
		}
		let p = [], m$1 = [], h = e.tools?.filter((e) => e.type === `function`) ?? [], _ = d.output.some((e) => e.type === `web_search_call` && e.action?.type === `search` && e.action.sources?.some((e) => e.type === `url`)), v = d.output.some((e) => e.type === `file_search_call` && (e.results?.length ?? 0) > 0), y = /* @__PURE__ */ new Set(), b = !1, x = [], S = !1, C;
		for (let t of d.output) switch (t.type) {
			case `reasoning`:
				t.summary.length === 0 && t.summary.push({
					type: `summary_text`,
					text: ``
				});
				for (let e of t.summary) p.push({
					type: `reasoning`,
					text: e.text,
					providerMetadata: { [a]: {
						itemId: t.id,
						reasoningEncryptedContent: t.encrypted_content ?? null
					} }
				});
				break;
			case `image_generation_call`:
				p.push({
					type: `tool-call`,
					toolCallId: t.id,
					toolName: i.toCustomToolName(`image_generation`),
					input: `{}`,
					providerExecuted: !0
				}), p.push({
					type: `tool-result`,
					toolCallId: t.id,
					toolName: i.toCustomToolName(`image_generation`),
					result: { result: t.result }
				});
				break;
			case `tool_search_call`: {
				let e = t.call_id ?? t.id, n = t.execution === `server`;
				n && x.push(e), p.push({
					type: `tool-call`,
					toolCallId: e,
					toolName: i.toCustomToolName(`tool_search`),
					input: JSON.stringify({
						arguments: t.arguments,
						call_id: t.call_id
					}),
					...n ? { providerExecuted: !0 } : {},
					providerMetadata: { [a]: { itemId: t.id } }
				});
				break;
			}
			case `tool_search_output`: {
				let e = t.call_id ?? x.shift() ?? t.id;
				p.push({
					type: `tool-result`,
					toolCallId: e,
					toolName: i.toCustomToolName(`tool_search`),
					result: { tools: t.tools },
					providerMetadata: { [a]: { itemId: t.id } }
				});
				break;
			}
			case `local_shell_call`:
				p.push({
					type: `tool-call`,
					toolCallId: t.call_id,
					toolName: i.toCustomToolName(`local_shell`),
					input: JSON.stringify({ action: t.action }),
					providerMetadata: { [a]: { itemId: t.id } }
				});
				break;
			case `shell_call`:
				p.push({
					type: `tool-call`,
					toolCallId: t.call_id,
					toolName: i.toCustomToolName(`shell`),
					input: JSON.stringify({ action: {
						commands: t.action.commands,
						timeoutMs: t.action.timeout_ms ?? void 0,
						maxOutputLength: t.action.max_output_length ?? void 0
					} }),
					...o && { providerExecuted: !0 },
					providerMetadata: { [a]: { itemId: t.id } }
				});
				break;
			case `shell_call_output`:
				p.push({
					type: `tool-result`,
					toolCallId: t.call_id,
					toolName: i.toCustomToolName(`shell`),
					result: {
						...t.max_output_length != null && { maxOutputLength: t.max_output_length },
						output: t.output.map((e) => ({
							stdout: e.stdout,
							stderr: e.stderr,
							outcome: e.outcome.type === `exit` ? {
								type: `exit`,
								exitCode: e.outcome.exit_code
							} : { type: `timeout` }
						}))
					}
				});
				break;
			case `message`:
				e.responseFormat?.type === `json` && t.phase === `final_answer` && (C = t.content.map((e) => e.type === `output_text` ? e.text : e.refusal).join(``));
				for (let n of t.content) {
					if (n.type === `refusal`) {
						S = !0, p.push({
							type: `text`,
							text: n.refusal,
							providerMetadata: { [a]: {
								itemId: t.id,
								...t.phase != null && { phase: t.phase }
							} }
						});
						continue;
					}
					e.providerOptions?.[a]?.logprobs && n.logprobs && m$1.push(n.logprobs);
					let r = {
						itemId: t.id,
						...t.phase != null && { phase: t.phase },
						...n.annotations.length > 0 && { annotations: n.annotations }
					};
					p.push({
						type: `text`,
						text: n.text,
						...n.annotations.some((e) => e.type !== `file_path`) && { citations: bi(n.annotations, a) },
						providerMetadata: { [a]: r }
					});
					for (let e of n.annotations) e.type === `url_citation` && _ || e.type === `file_citation` && v || p.push(yi(e, a, this.config.generateId?.() ?? nn$1()));
				}
				break;
			case `function_call`: {
				b = !0;
				let e = await si({
					toolCall: {
						toolCallId: t.call_id,
						toolName: t.name,
						input: t.arguments
					},
					tools: h,
					providerOptionsName: a,
					itemId: t.id
				});
				if (e != null) {
					p.push(...e);
					break;
				}
				p.push({
					type: `tool-call`,
					toolCallId: t.call_id,
					toolName: t.name,
					input: t.arguments,
					providerMetadata: { [a]: {
						itemId: t.id,
						...t.async != null && { async: t.async },
						...t.namespace != null && { namespace: t.namespace },
						...t.caller != null && { caller: t.caller.type === `program` ? {
							type: `program`,
							callerId: t.caller.caller_id
						} : t.caller }
					} }
				});
				break;
			}
			case `program`:
				p.push({
					type: `tool-call`,
					toolCallId: t.call_id,
					toolName: i.toCustomToolName(`programmatic_tool_calling`),
					input: JSON.stringify({
						code: t.code,
						fingerprint: t.fingerprint
					}),
					providerExecuted: !0,
					providerMetadata: { [a]: { itemId: t.id } }
				});
				break;
			case `program_output`:
				p.push({
					type: `tool-result`,
					toolCallId: t.call_id,
					toolName: i.toCustomToolName(`programmatic_tool_calling`),
					result: {
						result: t.result,
						status: t.status
					},
					providerMetadata: { [a]: { itemId: t.id } }
				});
				break;
			case `custom_tool_call`: {
				b = !0;
				let e = i.toCustomToolName(t.name);
				p.push({
					type: `tool-call`,
					toolCallId: t.call_id,
					toolName: e,
					input: JSON.stringify(t.input),
					providerMetadata: { [a]: {
						itemId: t.id,
						...t.async != null && { async: t.async }
					} }
				});
				break;
			}
			case `web_search_call`:
				if (p.push({
					type: `tool-call`,
					toolCallId: t.id,
					toolName: i.toCustomToolName(r ?? `web_search`),
					input: JSON.stringify({}),
					providerExecuted: !0
				}), p.push({
					type: `tool-result`,
					toolCallId: t.id,
					toolName: i.toCustomToolName(r ?? `web_search`),
					...ra(t)
				}), t.action?.type === `search`) for (let e of t.action.sources ?? []) e.type === `url` && p.push({
					type: `source`,
					sourceType: `url`,
					id: this.config.generateId?.() ?? nn$1(),
					url: e.url
				});
				break;
			case `mcp_call`: {
				let e = t.approval_request_id == null ? t.id : c[t.approval_request_id] ?? t.id, n = `mcp.${t.name}`;
				p.push({
					type: `tool-call`,
					toolCallId: e,
					toolName: n,
					input: t.arguments,
					providerExecuted: !0,
					dynamic: !0
				}), p.push({
					type: `tool-result`,
					toolCallId: e,
					toolName: n,
					result: {
						type: `call`,
						serverLabel: t.server_label,
						name: t.name,
						arguments: t.arguments,
						...t.output == null ? {} : { output: t.output },
						...t.error == null ? {} : { error: t.error }
					},
					providerMetadata: { [a]: { itemId: t.id } }
				});
				break;
			}
			case `mcp_list_tools`: break;
			case `mcp_approval_request`: {
				let e = t.approval_request_id ?? t.id, n = this.config.generateId?.() ?? nn$1(), r = `mcp.${t.name}`;
				p.push({
					type: `tool-call`,
					toolCallId: n,
					toolName: r,
					input: t.arguments,
					providerExecuted: !0,
					dynamic: !0
				}), p.push({
					type: `tool-approval-request`,
					approvalId: e,
					toolCallId: n
				});
				break;
			}
			case `computer_call`: {
				if (t.call_id == null) {
					p.push({
						type: `tool-call`,
						toolCallId: t.id,
						toolName: i.toCustomToolName(`computer_use`),
						input: ``,
						providerExecuted: !0
					}), p.push({
						type: `tool-result`,
						toolCallId: t.id,
						toolName: i.toCustomToolName(`computer_use`),
						result: {
							type: `computer_use_tool_result`,
							status: t.status
						}
					});
					break;
				}
				b = !0;
				let e = i.toCustomToolName(`computer`);
				p.push({
					type: `tool-call`,
					toolCallId: t.call_id,
					toolName: e,
					input: JSON.stringify(ji(t)),
					providerMetadata: { [a]: { itemId: t.id } }
				});
				break;
			}
			case `file_search_call`:
				p.push({
					type: `tool-call`,
					toolCallId: t.id,
					toolName: i.toCustomToolName(`file_search`),
					input: `{}`,
					providerExecuted: !0
				}), p.push({
					type: `tool-result`,
					toolCallId: t.id,
					toolName: i.toCustomToolName(`file_search`),
					result: {
						queries: t.queries,
						results: t.results?.map((e) => ({
							attributes: e.attributes,
							fileId: e.file_id,
							filename: e.filename,
							score: e.score,
							text: e.text
						})) ?? null
					}
				});
				for (let e of t.results ?? []) y.has(e.file_id) || (y.add(e.file_id), p.push({
					type: `source`,
					sourceType: `document`,
					id: this.config.generateId?.() ?? nn$1(),
					mediaType: `text/plain`,
					title: e.filename,
					filename: e.filename,
					providerMetadata: { [a]: {
						type: `file_search`,
						fileId: e.file_id
					} }
				}));
				break;
			case `code_interpreter_call`:
				p.push({
					type: `tool-call`,
					toolCallId: t.id,
					toolName: i.toCustomToolName(`code_interpreter`),
					input: JSON.stringify({
						code: t.code,
						containerId: t.container_id
					}),
					providerExecuted: !0
				}), p.push({
					type: `tool-result`,
					toolCallId: t.id,
					toolName: i.toCustomToolName(`code_interpreter`),
					result: { outputs: t.outputs }
				});
				break;
			case `apply_patch_call`:
				b = !0, p.push({
					type: `tool-call`,
					toolCallId: t.call_id,
					toolName: i.toCustomToolName(`apply_patch`),
					input: JSON.stringify({
						callId: t.call_id,
						operation: t.operation
					}),
					providerMetadata: { [a]: { itemId: t.id } }
				});
				break;
			case `compaction`: p.push({
				type: `custom`,
				kind: `openai.compaction`,
				providerMetadata: { [a]: {
					type: `compaction`,
					itemId: t.id,
					encryptedContent: t.encrypted_content
				} }
			});
		}
		let w = { [a]: {
			responseId: d.id,
			...m$1.length > 0 ? { logprobs: m$1 } : {},
			...typeof d.service_tier == `string` ? { serviceTier: d.service_tier } : {},
			...d.reasoning?.context == null ? {} : { reasoningContext: d.reasoning.context },
			...d.prompt_cache_diagnostics == null ? {} : { promptCacheDiagnostics: d.prompt_cache_diagnostics }
		} }, T = d.usage;
		return {
			content: p,
			...C !== void 0 && { structuredOutputText: C },
			finishReason: {
				unified: jr({
					finishReason: d.incomplete_details?.reason,
					hasFunctionCall: b,
					hasRefusal: S
				}),
				raw: d.incomplete_details?.reason ?? void 0
			},
			usage: Ar(T),
			request: { body: t },
			response: {
				id: d.id,
				timestamp: /* @__PURE__ */ new Date(d.created_at * 1e3),
				modelId: d.model,
				headers: u,
				body: Cn(f)
			},
			providerMetadata: w,
			warnings: n
		};
	}
	async doStream(e) {
		let { args: t, warnings: n, webSearchToolName: r, toolNameMapping: i, store: a, providerOptionsName: o, isShellProviderExecuted: s } = await this.getArgs(e), c = this.config.url({
			path: `/responses`,
			modelId: this.config.requestModelId ?? this.modelId
		}), { responseHeaders: u, value: d } = await zr$1({
			url: c,
			headers: Ve$1(await qr$1(this.config.headers), e.headers),
			body: Cn({
				...t,
				stream: !0
			}),
			failedResponseHandler: X,
			successfulResponseHandler: li$1(Yr),
			abortSignal: e.abortSignal,
			fetch: this.config.fetch
		}), f = await _t({
			stream: d,
			getError: (e) => ea(e) || Ui(e) && e.response.error != null ? e : void 0,
			isOutputChunk: na,
			isAcceptedChunk: ta,
			url: c,
			requestBodyValues: t,
			responseHeaders: u
		}), p = this, m = ki(e.prompt), h = e.tools?.filter((e) => e.type === `function`) ?? [], g = /* @__PURE__ */ new Map(), _ = {
			unified: `interrupted`,
			raw: void 0
		}, v, y = [], b = null, x = {}, S = [], C = !1, w = !1, T = /* @__PURE__ */ new Set(), E = [], D, O = !1, k = !1, A = {}, j = {}, M = ({ itemId: e, outputIndex: t }) => t == null ? e : j[t] ?? e, N, ee, I, te = [], L = !1;
		return {
			stream: f.pipeThrough(new TransformStream({
				start(e) {
					e.enqueue({
						type: `stream-start`,
						warnings: n
					});
				},
				transform(n, d) {
					if (e.includeRawChunks && d.enqueue({
						type: `raw`,
						rawValue: n.rawValue
					}), !n.success) {
						let e = Ri(n.rawValue) ? zi({
							value: n.rawValue,
							cause: n.error,
							url: c,
							requestBodyValues: t,
							responseHeaders: u
						}) : n.error;
						L = !0, _ = {
							unified: `error`,
							raw: void 0
						}, d.enqueue({
							type: `error`,
							error: e
						});
						return;
					}
					let f = n.value;
					if (Qi(f)) {
						if (f.item.type === `function_call`) {
							let e = oi({
								toolName: f.item.name,
								tools: h
							});
							x[f.output_index] = {
								toolName: f.item.name,
								toolCallId: f.item.call_id,
								suppressInputStreaming: e,
								bufferedInputDeltas: e ? [] : void 0,
								async: f.item.async
							}, e || d.enqueue({
								type: `tool-input-start`,
								id: f.item.call_id,
								toolName: f.item.name
							});
						} else if (f.item.type === `custom_tool_call`) {
							let e = i.toCustomToolName(f.item.name);
							x[f.output_index] = {
								toolName: e,
								toolCallId: f.item.call_id,
								async: f.item.async
							}, d.enqueue({
								type: `tool-input-start`,
								id: f.item.call_id,
								toolName: e,
								inputEncoding: `text`
							});
						} else if (f.item.type === `web_search_call`) x[f.output_index] = {
							toolName: i.toCustomToolName(r ?? `web_search`),
							toolCallId: f.item.id
						}, d.enqueue({
							type: `tool-input-start`,
							id: f.item.id,
							toolName: i.toCustomToolName(r ?? `web_search`),
							providerExecuted: !0
						}), d.enqueue({
							type: `tool-input-end`,
							id: f.item.id
						}), d.enqueue({
							type: `tool-call`,
							toolCallId: f.item.id,
							toolName: i.toCustomToolName(r ?? `web_search`),
							input: JSON.stringify({}),
							providerExecuted: !0
						});
						else if (f.item.type === `computer_call`) {
							let e = f.item.call_id ?? f.item.id;
							x[f.output_index] = {
								toolName: i.toCustomToolName(`computer`),
								toolCallId: e
							}, d.enqueue({
								type: `tool-input-start`,
								id: e,
								toolName: i.toCustomToolName(`computer`)
							});
						} else if (f.item.type === `code_interpreter_call`) x[f.output_index] = {
							toolName: i.toCustomToolName(`code_interpreter`),
							toolCallId: f.item.id,
							codeInterpreter: { containerId: f.item.container_id }
						}, d.enqueue({
							type: `tool-input-start`,
							id: f.item.id,
							toolName: i.toCustomToolName(`code_interpreter`),
							providerExecuted: !0
						}), d.enqueue({
							type: `tool-input-delta`,
							id: f.item.id,
							delta: `{"containerId":"${f.item.container_id}","code":"`
						});
						else if (f.item.type === `file_search_call`) d.enqueue({
							type: `tool-call`,
							toolCallId: f.item.id,
							toolName: i.toCustomToolName(`file_search`),
							input: `{}`,
							providerExecuted: !0
						});
						else if (f.item.type === `image_generation_call`) d.enqueue({
							type: `tool-call`,
							toolCallId: f.item.id,
							toolName: i.toCustomToolName(`image_generation`),
							input: `{}`,
							providerExecuted: !0
						});
						else if (f.item.type === `tool_search_call`) {
							let e = f.item.id, t = i.toCustomToolName(`tool_search`), n = f.item.execution === `server`;
							x[f.output_index] = {
								toolName: t,
								toolCallId: e,
								toolSearchExecution: f.item.execution ?? `server`
							}, n && d.enqueue({
								type: `tool-input-start`,
								id: e,
								toolName: t,
								providerExecuted: !0
							});
						} else if (f.item.type !== `tool_search_output` && f.item.type !== `mcp_call` && f.item.type !== `mcp_list_tools` && f.item.type !== `mcp_approval_request`) {
							if (f.item.type === `apply_patch_call`) {
								let { call_id: e, operation: t } = f.item;
								if (x[f.output_index] = {
									toolName: i.toCustomToolName(`apply_patch`),
									toolCallId: e,
									applyPatch: {
										hasDiff: t.type === `delete_file`,
										endEmitted: t.type === `delete_file`
									}
								}, d.enqueue({
									type: `tool-input-start`,
									id: e,
									toolName: i.toCustomToolName(`apply_patch`)
								}), t.type === `delete_file`) {
									let n = JSON.stringify({
										callId: e,
										operation: t
									});
									d.enqueue({
										type: `tool-input-delta`,
										id: e,
										delta: n
									}), d.enqueue({
										type: `tool-input-end`,
										id: e
									});
								} else d.enqueue({
									type: `tool-input-delta`,
									id: e,
									delta: `{"callId":"${aa(e)}","operation":{"type":"${aa(t.type)}","path":"${aa(t.path)}","diff":"`
								});
							} else f.item.type === `shell_call` ? x[f.output_index] = {
								toolName: i.toCustomToolName(`shell`),
								toolCallId: f.item.call_id
							} : f.item.type === `shell_call_output` || (f.item.type === `message` ? (j[f.output_index] = f.item.id, S = [], D = f.item.phase ?? void 0, d.enqueue({
								type: `text-start`,
								id: f.item.id,
								providerMetadata: { [o]: {
									itemId: f.item.id,
									...f.item.phase != null && { phase: f.item.phase }
								} }
							})) : Qi(f) && f.item.type === `reasoning` && (j[f.output_index] = f.item.id, A[f.item.id] = {
								encryptedContent: f.item.encrypted_content,
								summaryParts: { 0: `active` }
							}, d.enqueue({
								type: `reasoning-start`,
								id: `${f.item.id}:0`,
								providerMetadata: { [o]: {
									itemId: f.item.id,
									reasoningEncryptedContent: f.item.encrypted_content ?? null
								} }
							})));
						}
					} else if (Vi(f)) {
						if (f.item.type === `message`) {
							let e = M({
								itemId: f.item.id,
								outputIndex: f.output_index
							}), t = f.item.phase ?? D;
							D = void 0, d.enqueue({
								type: `text-end`,
								id: e,
								...S.some((e) => e.type !== `file_path`) && { citations: bi(S, o) },
								providerMetadata: { [o]: {
									itemId: e,
									...t != null && { phase: t },
									...S.length > 0 && { annotations: S }
								} }
							}), j[f.output_index] = void 0;
						} else if (f.item.type === `function_call`) {
							let e = f.item, t = x[f.output_index];
							x[f.output_index] = void 0, O = !0;
							let n = t?.suppressInputStreaming ?? oi({
								toolName: e.name,
								tools: h
							}), r = () => {
								if (n) {
									d.enqueue({
										type: `tool-input-start`,
										id: e.call_id,
										toolName: e.name
									});
									let n = t?.bufferedInputDeltas ?? [];
									if (n.length > 0) for (let t of n) d.enqueue({
										type: `tool-input-delta`,
										id: e.call_id,
										delta: t
									});
									else e.arguments.length > 0 && d.enqueue({
										type: `tool-input-delta`,
										id: e.call_id,
										delta: e.arguments
									});
								}
								d.enqueue({
									type: `tool-input-end`,
									id: e.call_id,
									...e.namespace != null && { providerMetadata: { [o]: { namespace: e.namespace } } }
								}), d.enqueue({
									type: `tool-call`,
									toolCallId: e.call_id,
									toolName: e.name,
									input: e.arguments,
									providerMetadata: { [o]: {
										itemId: e.id,
										...e.async == null ? t?.async == null ? {} : { async: t.async } : { async: e.async },
										...e.namespace != null && { namespace: e.namespace },
										...e.caller != null && { caller: e.caller.type === `program` ? {
											type: `program`,
											callerId: e.caller.caller_id
										} : e.caller }
									} }
								});
							};
							if (!n) {
								r();
								return;
							}
							return si({
								toolCall: {
									toolCallId: e.call_id,
									toolName: e.name,
									input: e.arguments
								},
								tools: h,
								providerOptionsName: o,
								itemId: e.id
							}).then((e) => {
								if (e == null) r();
								else for (let t of e) d.enqueue({
									type: `tool-input-start`,
									id: t.toolCallId,
									toolName: t.toolName
								}), d.enqueue({
									type: `tool-input-delta`,
									id: t.toolCallId,
									delta: t.input
								}), d.enqueue({
									type: `tool-input-end`,
									id: t.toolCallId
								}), d.enqueue(t);
							});
						} else if (f.item.type === `program`) d.enqueue({
							type: `tool-call`,
							toolCallId: f.item.call_id,
							toolName: i.toCustomToolName(`programmatic_tool_calling`),
							input: JSON.stringify({
								code: f.item.code,
								fingerprint: f.item.fingerprint
							}),
							providerExecuted: !0,
							providerMetadata: { [o]: { itemId: f.item.id } }
						});
						else if (f.item.type === `program_output`) d.enqueue({
							type: `tool-result`,
							toolCallId: f.item.call_id,
							toolName: i.toCustomToolName(`programmatic_tool_calling`),
							result: {
								result: f.item.result,
								status: f.item.status
							},
							providerMetadata: { [o]: { itemId: f.item.id } }
						});
						else if (f.item.type === `custom_tool_call`) {
							let e = x[f.output_index];
							x[f.output_index] = void 0, O = !0;
							let t = i.toCustomToolName(f.item.name);
							d.enqueue({
								type: `tool-input-end`,
								id: f.item.call_id
							}), d.enqueue({
								type: `tool-call`,
								toolCallId: f.item.call_id,
								toolName: t,
								input: JSON.stringify(f.item.input),
								providerMetadata: { [o]: {
									itemId: f.item.id,
									...f.item.async == null ? e?.async == null ? {} : { async: e.async } : { async: f.item.async }
								} }
							});
						} else if (f.item.type === `web_search_call`) {
							if (x[f.output_index] = void 0, d.enqueue({
								type: `tool-result`,
								toolCallId: f.item.id,
								toolName: i.toCustomToolName(r ?? `web_search`),
								...ra(f.item)
							}), f.item.action?.type === `search`) for (let e of f.item.action.sources ?? []) e.type === `url` && (C = !0, d.enqueue({
								type: `source`,
								sourceType: `url`,
								id: p.config.generateId?.() ?? nn$1(),
								url: e.url
							}));
						} else if (f.item.type === `computer_call`) {
							if (x[f.output_index] = void 0, f.item.call_id == null) {
								d.enqueue({
									type: `tool-input-end`,
									id: f.item.id
								}), d.enqueue({
									type: `tool-call`,
									toolCallId: f.item.id,
									toolName: i.toCustomToolName(`computer_use`),
									input: ``,
									providerExecuted: !0
								}), d.enqueue({
									type: `tool-result`,
									toolCallId: f.item.id,
									toolName: i.toCustomToolName(`computer_use`),
									result: {
										type: `computer_use_tool_result`,
										status: f.item.status
									}
								});
								return;
							}
							O = !0;
							let e = i.toCustomToolName(`computer`), t = JSON.stringify(ji(f.item));
							d.enqueue({
								type: `tool-input-delta`,
								id: f.item.call_id,
								delta: t
							}), d.enqueue({
								type: `tool-input-end`,
								id: f.item.call_id
							}), d.enqueue({
								type: `tool-call`,
								toolCallId: f.item.call_id,
								toolName: e,
								input: t,
								providerMetadata: { [o]: { itemId: f.item.id } }
							});
						} else if (f.item.type === `file_search_call`) {
							x[f.output_index] = void 0, d.enqueue({
								type: `tool-result`,
								toolCallId: f.item.id,
								toolName: i.toCustomToolName(`file_search`),
								result: {
									queries: f.item.queries,
									results: f.item.results?.map((e) => ({
										attributes: e.attributes,
										fileId: e.file_id,
										filename: e.filename,
										score: e.score,
										text: e.text
									})) ?? null
								}
							});
							for (let e of f.item.results ?? []) w = !0, T.has(e.file_id) || (T.add(e.file_id), d.enqueue({
								type: `source`,
								sourceType: `document`,
								id: p.config.generateId?.() ?? nn$1(),
								mediaType: `text/plain`,
								title: e.filename,
								filename: e.filename,
								providerMetadata: { [o]: {
									type: `file_search`,
									fileId: e.file_id
								} }
							}));
						} else if (f.item.type === `code_interpreter_call`) x[f.output_index] = void 0, d.enqueue({
							type: `tool-result`,
							toolCallId: f.item.id,
							toolName: i.toCustomToolName(`code_interpreter`),
							result: { outputs: f.item.outputs }
						});
						else if (f.item.type === `image_generation_call`) d.enqueue({
							type: `tool-result`,
							toolCallId: f.item.id,
							toolName: i.toCustomToolName(`image_generation`),
							result: { result: f.item.result }
						});
						else if (f.item.type === `tool_search_call`) {
							let e = x[f.output_index], t = f.item.execution === `server`;
							if (e != null) {
								let n = t ? e.toolCallId : f.item.call_id ?? f.item.id;
								t ? te.push(n) : d.enqueue({
									type: `tool-input-start`,
									id: n,
									toolName: e.toolName
								}), d.enqueue({
									type: `tool-input-end`,
									id: n
								}), d.enqueue({
									type: `tool-call`,
									toolCallId: n,
									toolName: e.toolName,
									input: JSON.stringify({
										arguments: f.item.arguments,
										call_id: t ? null : n
									}),
									...t ? { providerExecuted: !0 } : {},
									providerMetadata: { [o]: { itemId: f.item.id } }
								});
							}
							x[f.output_index] = void 0;
						} else if (f.item.type === `tool_search_output`) {
							let e = f.item.call_id ?? te.shift() ?? f.item.id;
							d.enqueue({
								type: `tool-result`,
								toolCallId: e,
								toolName: i.toCustomToolName(`tool_search`),
								result: { tools: f.item.tools },
								providerMetadata: { [o]: { itemId: f.item.id } }
							});
						} else if (f.item.type === `mcp_call`) {
							x[f.output_index] = void 0;
							let e = f.item.approval_request_id ?? void 0, t = e == null ? f.item.id : g.get(e) ?? m[e] ?? f.item.id, n = `mcp.${f.item.name}`;
							d.enqueue({
								type: `tool-call`,
								toolCallId: t,
								toolName: n,
								input: f.item.arguments,
								providerExecuted: !0,
								dynamic: !0
							}), d.enqueue({
								type: `tool-result`,
								toolCallId: t,
								toolName: n,
								result: {
									type: `call`,
									serverLabel: f.item.server_label,
									name: f.item.name,
									arguments: f.item.arguments,
									...f.item.output == null ? {} : { output: f.item.output },
									...f.item.error == null ? {} : { error: f.item.error }
								},
								providerMetadata: { [o]: { itemId: f.item.id } }
							});
						} else if (f.item.type === `mcp_list_tools`) x[f.output_index] = void 0;
						else if (f.item.type === `apply_patch_call`) {
							let e = x[f.output_index];
							e?.applyPatch && !e.applyPatch.endEmitted && f.item.operation.type !== `delete_file` && (e.applyPatch.hasDiff || d.enqueue({
								type: `tool-input-delta`,
								id: e.toolCallId,
								delta: aa(f.item.operation.diff)
							}), d.enqueue({
								type: `tool-input-delta`,
								id: e.toolCallId,
								delta: `"}}`
							}), d.enqueue({
								type: `tool-input-end`,
								id: e.toolCallId
							}), e.applyPatch.endEmitted = !0), e && f.item.status === `completed` && (O = !0, d.enqueue({
								type: `tool-call`,
								toolCallId: e.toolCallId,
								toolName: i.toCustomToolName(`apply_patch`),
								input: JSON.stringify({
									callId: f.item.call_id,
									operation: f.item.operation
								}),
								providerMetadata: { [o]: { itemId: f.item.id } }
							})), x[f.output_index] = void 0;
						} else if (f.item.type === `mcp_approval_request`) {
							x[f.output_index] = void 0;
							let e = p.config.generateId?.() ?? nn$1(), t = f.item.approval_request_id ?? f.item.id;
							g.set(t, e);
							let n = `mcp.${f.item.name}`;
							d.enqueue({
								type: `tool-call`,
								toolCallId: e,
								toolName: n,
								input: f.item.arguments,
								providerExecuted: !0,
								dynamic: !0
							}), d.enqueue({
								type: `tool-approval-request`,
								approvalId: t,
								toolCallId: e
							});
						} else if (f.item.type === `local_shell_call`) x[f.output_index] = void 0, d.enqueue({
							type: `tool-call`,
							toolCallId: f.item.call_id,
							toolName: i.toCustomToolName(`local_shell`),
							input: JSON.stringify({ action: {
								type: `exec`,
								command: f.item.action.command,
								timeoutMs: f.item.action.timeout_ms,
								user: f.item.action.user,
								workingDirectory: f.item.action.working_directory,
								env: f.item.action.env
							} }),
							providerMetadata: { [o]: { itemId: f.item.id } }
						});
						else if (f.item.type === `shell_call`) x[f.output_index] = void 0, d.enqueue({
							type: `tool-call`,
							toolCallId: f.item.call_id,
							toolName: i.toCustomToolName(`shell`),
							input: JSON.stringify({ action: {
								commands: f.item.action.commands,
								timeoutMs: f.item.action.timeout_ms ?? void 0,
								maxOutputLength: f.item.action.max_output_length ?? void 0
							} }),
							...s && { providerExecuted: !0 },
							providerMetadata: { [o]: { itemId: f.item.id } }
						});
						else if (f.item.type === `shell_call_output`) d.enqueue({
							type: `tool-result`,
							toolCallId: f.item.call_id,
							toolName: i.toCustomToolName(`shell`),
							result: {
								...f.item.max_output_length != null && { maxOutputLength: f.item.max_output_length },
								output: f.item.output.map((e) => ({
									stdout: e.stdout,
									stderr: e.stderr,
									outcome: e.outcome.type === `exit` ? {
										type: `exit`,
										exitCode: e.outcome.exit_code
									} : { type: `timeout` }
								}))
							}
						});
						else if (f.item.type === `reasoning`) {
							let e = M({
								itemId: f.item.id,
								outputIndex: f.output_index
							}), t = A[e];
							if (t != null) {
								let n = Object.entries(t.summaryParts).filter(([e, t]) => t === `active` || t === `can-conclude`).map(([e]) => e);
								for (let t of n) d.enqueue({
									type: `reasoning-end`,
									id: `${e}:${t}`,
									providerMetadata: { [o]: {
										itemId: e,
										reasoningEncryptedContent: f.item.encrypted_content ?? null
									} }
								});
								delete A[e];
							}
							j[f.output_index] = void 0;
						} else f.item.type === `compaction` && d.enqueue({
							type: `custom`,
							kind: `openai.compaction`,
							providerMetadata: { [o]: {
								type: `compaction`,
								itemId: f.item.id,
								encryptedContent: f.item.encrypted_content
							} }
						});
					} else if (Gi(f)) {
						let e = x[f.output_index];
						e != null && (e.suppressInputStreaming ? e.bufferedInputDeltas?.push(f.delta) : d.enqueue({
							type: `tool-input-delta`,
							id: e.toolCallId,
							delta: f.delta
						}));
					} else if (Ki(f)) {
						let e = x[f.output_index];
						e != null && d.enqueue({
							type: `tool-input-delta`,
							id: e.toolCallId,
							delta: f.delta
						});
					} else if (Xi(f)) {
						let e = x[f.output_index];
						e?.applyPatch && (d.enqueue({
							type: `tool-input-delta`,
							id: e.toolCallId,
							delta: aa(f.delta)
						}), e.applyPatch.hasDiff = !0);
					} else if (Zi(f)) {
						let e = x[f.output_index];
						e?.applyPatch && !e.applyPatch.endEmitted && (e.applyPatch.hasDiff || (d.enqueue({
							type: `tool-input-delta`,
							id: e.toolCallId,
							delta: aa(f.diff)
						}), e.applyPatch.hasDiff = !0), d.enqueue({
							type: `tool-input-delta`,
							id: e.toolCallId,
							delta: `"}}`
						}), d.enqueue({
							type: `tool-input-end`,
							id: e.toolCallId
						}), e.applyPatch.endEmitted = !0);
					} else if (qi(f)) d.enqueue({
						type: `tool-result`,
						toolCallId: f.item_id,
						toolName: i.toCustomToolName(`image_generation`),
						result: { result: f.partial_image_b64 },
						preliminary: !0
					});
					else if (Ji(f)) {
						let e = x[f.output_index];
						e != null && d.enqueue({
							type: `tool-input-delta`,
							id: e.toolCallId,
							delta: aa(f.delta)
						});
					} else if (Yi(f)) {
						let e = x[f.output_index];
						e != null && (d.enqueue({
							type: `tool-input-delta`,
							id: e.toolCallId,
							delta: `"}`
						}), d.enqueue({
							type: `tool-input-end`,
							id: e.toolCallId
						}), d.enqueue({
							type: `tool-call`,
							toolCallId: e.toolCallId,
							toolName: i.toCustomToolName(`code_interpreter`),
							input: JSON.stringify({
								code: f.code,
								containerId: e.codeInterpreter.containerId
							}),
							providerExecuted: !0
						}));
					} else if (Wi(f)) b = f.response.id, d.enqueue({
						type: `response-metadata`,
						id: f.response.id,
						timestamp: /* @__PURE__ */ new Date(f.response.created_at * 1e3),
						modelId: f.response.model
					});
					else if (Fi(f)) {
						let t = M({
							itemId: f.item_id,
							outputIndex: f.output_index
						});
						d.enqueue({
							type: `text-delta`,
							id: t,
							delta: f.delta
						}), e.providerOptions?.[o]?.logprobs && f.logprobs && y.push(f.logprobs);
					} else if (Ii(f)) {
						k = !0;
						let e = M({
							itemId: f.item_id,
							outputIndex: f.output_index
						});
						d.enqueue({
							type: `text-delta`,
							id: e,
							delta: f.delta
						});
					} else if (Li(f)) k = !0;
					else if (f.type === `response.reasoning_summary_part.added`) {
						let e = M({
							itemId: f.item_id,
							outputIndex: f.output_index
						});
						if (f.summary_index > 0) {
							let t = A[e];
							if (t != null) {
								t.summaryParts[f.summary_index] = `active`;
								for (let n of Object.keys(t.summaryParts)) t.summaryParts[n] === `can-conclude` && (d.enqueue({
									type: `reasoning-end`,
									id: `${e}:${n}`,
									providerMetadata: { [o]: { itemId: e } }
								}), t.summaryParts[n] = `concluded`);
								d.enqueue({
									type: `reasoning-start`,
									id: `${e}:${f.summary_index}`,
									providerMetadata: { [o]: {
										itemId: e,
										reasoningEncryptedContent: t.encryptedContent ?? null
									} }
								});
							}
						}
					} else if (f.type === `response.reasoning_summary_text.delta`) {
						let e = M({
							itemId: f.item_id,
							outputIndex: f.output_index
						});
						d.enqueue({
							type: `reasoning-delta`,
							id: `${e}:${f.summary_index}`,
							delta: f.delta,
							providerMetadata: { [o]: { itemId: e } }
						});
					} else if (f.type === `response.reasoning_summary_part.done`) {
						let e = M({
							itemId: f.item_id,
							outputIndex: f.output_index
						}), t = A[e];
						t != null && (a ? (d.enqueue({
							type: `reasoning-end`,
							id: `${e}:${f.summary_index}`,
							providerMetadata: { [o]: { itemId: e } }
						}), t.summaryParts[f.summary_index] = `concluded`) : t.summaryParts[f.summary_index] = `can-conclude`);
					} else if (Hi(f)) L || (_ = {
						unified: jr({
							finishReason: f.response.incomplete_details?.reason,
							hasFunctionCall: O,
							hasRefusal: k
						}),
						raw: f.response.incomplete_details?.reason ?? void 0
					}), v = f.response.usage ?? void 0, I = f.response.prompt_cache_diagnostics ?? void 0, typeof f.response.service_tier == `string` && (N = f.response.service_tier), f.response.reasoning?.context != null && (ee = f.response.reasoning.context);
					else if (Ui(f)) {
						I = f.response.prompt_cache_diagnostics ?? void 0;
						let e = f.response.incomplete_details?.reason;
						if (_ = {
							unified: e ? jr({
								finishReason: e,
								hasFunctionCall: O
							}) : `error`,
							raw: e ?? `error`
						}, v = f.response.usage ?? void 0, f.response.reasoning?.context != null && (ee = f.response.reasoning.context), !L && f.response.error != null) {
							L = !0;
							let e = {
								type: `response.failed`,
								sequence_number: f.sequence_number,
								response: {
									error: f.response.error,
									incomplete_details: f.response.incomplete_details,
									service_tier: f.response.service_tier
								}
							};
							d.enqueue({
								type: `error`,
								error: gt(e) ?? e
							});
						}
					} else $i(f) ? (S.push(f.annotation), f.annotation.type === `url_citation` || f.annotation.type === `file_citation` ? E.push(f.annotation) : d.enqueue(yi(f.annotation, o, p.config.generateId?.() ?? nn$1()))) : ea(f) && (L = !0, _ = {
						unified: `error`,
						raw: `error`
					}, d.enqueue({
						type: `error`,
						error: gt(f) ?? f
					}));
				},
				flush(e) {
					for (let t of E) t.type === `url_citation` && C || t.type === `file_citation` && w || e.enqueue(yi(t, o, p.config.generateId?.() ?? nn$1()));
					for (let t of Object.values(x)) if (t?.suppressInputStreaming) {
						e.enqueue({
							type: `tool-input-start`,
							id: t.toolCallId,
							toolName: t.toolName
						});
						for (let n of t.bufferedInputDeltas ?? []) e.enqueue({
							type: `tool-input-delta`,
							id: t.toolCallId,
							delta: n
						});
					}
					let t = { [o]: {
						responseId: b,
						...y.length > 0 ? { logprobs: y } : {},
						...N === void 0 ? {} : { serviceTier: N },
						...ee === void 0 ? {} : { reasoningContext: ee },
						...I === void 0 ? {} : { promptCacheDiagnostics: I }
					} };
					e.enqueue({
						type: `finish`,
						finishReason: _,
						usage: Ar(v),
						providerMetadata: t
					});
				}
			})),
			request: { body: t },
			response: { headers: u }
		};
	}
};
function Fi(e) {
	return e.type === `response.output_text.delta`;
}
function Ii(e) {
	return e.type === `response.refusal.delta`;
}
function Li(e) {
	return e.type === `response.refusal.done`;
}
function Ri(e) {
	let t = Bi(e);
	return t != null && Array.isArray(t.choices) && typeof t.type != `string`;
}
function zi({ value: e, cause: t, url: n, requestBodyValues: r, responseHeaders: i }) {
	return new m({
		message: `Received a Chat Completions stream while using the OpenAI Responses API. The default OpenAI provider model uses the Responses API. If your custom baseURL targets a Chat Completions-compatible endpoint, use openai.chat('model-id') or createOpenAI(...).chat('model-id') instead. You can also use @ai-sdk/openai-compatible for OpenAI-compatible providers.`,
		url: n,
		requestBodyValues: r,
		responseHeaders: i,
		responseBody: JSON.stringify(e),
		cause: t,
		data: e,
		isRetryable: !1
	});
}
function Bi(e) {
	return typeof e == `object` && e ? e : void 0;
}
function Vi(e) {
	return e.type === `response.output_item.done`;
}
function Hi(e) {
	return e.type === `response.completed` || e.type === `response.incomplete`;
}
function Ui(e) {
	return e.type === `response.failed`;
}
function Wi(e) {
	return e.type === `response.created`;
}
function Gi(e) {
	return e.type === `response.function_call_arguments.delta`;
}
function Ki(e) {
	return e.type === `response.custom_tool_call_input.delta`;
}
function qi(e) {
	return e.type === `response.image_generation_call.partial_image`;
}
function Ji(e) {
	return e.type === `response.code_interpreter_call_code.delta`;
}
function Yi(e) {
	return e.type === `response.code_interpreter_call_code.done`;
}
function Xi(e) {
	return e.type === `response.apply_patch_call_operation_diff.delta`;
}
function Zi(e) {
	return e.type === `response.apply_patch_call_operation_diff.done`;
}
function Qi(e) {
	return e.type === `response.output_item.added`;
}
function $i(e) {
	return e.type === `response.output_text.annotation.added`;
}
function ea(e) {
	return e.type === `error`;
}
function ta(e) {
	return e.type === `response.in_progress`;
}
function na(e) {
	return e.type !== `response.created` && e.type !== `response.in_progress` && e.type !== `response.failed` && e.type !== `error` && e.type !== `unknown_chunk`;
}
function ra({ action: e, status: t }) {
	return t === `completed` ? { result: ia(e) } : {
		isError: !0,
		result: { status: t }
	};
}
function ia(e) {
	if (e == null) return {};
	switch (e.type) {
		case `search`: return {
			action: {
				type: `search`,
				query: e.query ?? void 0,
				...e.queries != null && { queries: e.queries }
			},
			...e.sources != null && { sources: e.sources }
		};
		case `open_page`: return { action: {
			type: `openPage`,
			url: e.url
		} };
		case `find_in_page`: return { action: {
			type: `findInPage`,
			url: e.url,
			pattern: e.pattern
		} };
	}
}
function aa(e) {
	return JSON.stringify(e).slice(1, -1);
}
const oa = `/v1/responses`;
const sa = br$1(() => Or$1(Fc.object({ inputFileExpiresAfter: Fc.number().int().min(3600).max(2592e3).optional() })));
function ca(e) {
	for (let t of e) {
		let e = t.type;
		if (e !== `text`) throw new A({
			functionality: `batch request type: ${e}`,
			message: `The OpenAI Batch API does not support batch requests with type "${e}".`
		});
	}
}
const la = () => Fc.object({
	id: Fc.string(),
	status: Fc.string(),
	output_file_id: Fc.string().nullish(),
	error_file_id: Fc.string().nullish(),
	created_at: Fc.number().nullish(),
	expires_at: Fc.number().nullish(),
	request_counts: Fc.object({
		total: Fc.number().nullish(),
		completed: Fc.number().nullish(),
		failed: Fc.number().nullish()
	}).nullish(),
	errors: Fc.object({ data: Fc.array(Fc.object({
		code: Fc.string().nullish(),
		message: Fc.string().nullish()
	})).nullish() }).nullish()
});
const ua = br$1(() => Or$1(la()));
const da = br$1(() => Or$1(Fc.object({
	custom_id: Fc.string(),
	response: Fc.object({
		status_code: Fc.number(),
		request_id: Fc.string().nullish(),
		body: Fc.unknown()
	}).nullish(),
	error: Fc.object({
		code: Fc.string(),
		message: Fc.string()
	}).nullish()
})));
const fa = br$1(() => Or$1(Fc.object({
	data: Fc.array(la()),
	has_more: Fc.boolean(),
	last_id: Fc.string().nullish()
})));
var pa = class {
	constructor(e) {
		this.options = e, this.specificationVersion = `v4`, this.supportedUrls = Mi, this.provider = e.provider;
	}
	async doStartBatch(e) {
		ca(e.requests), ma(e.requests);
		let t = [], n = e.webhookUrl == null ? [] : [{ warning: {
			type: `unsupported`,
			feature: `webhookUrl`,
			details: `The OpenAI Batch API does not support per-batch webhook URLs.`
		} }], r = (await this.parseBatchProviderOptions(e.providerOptions))?.inputFileExpiresAfter ?? 172800;
		for (let r of e.requests) {
			let e = await this.prepareRequest(r);
			t.push(JSON.stringify({
				custom_id: r.id,
				method: `POST`,
				url: oa,
				body: e.body
			}), `
`);
			for (let t of e.warnings) n.push({
				requestId: r.id,
				warning: t
			});
			for (let e of r.options.tools ?? []) e.type === `provider` && !ha.has(e.id) && n.push({
				requestId: r.id,
				warning: {
					type: `unsupported`,
					feature: `batch result conversion for tool "${e.name}"`,
					details: `OpenAI may return output for this tool that AI SDK text batches cannot currently convert.`
				}
			});
		}
		let i = `batch.jsonl`, a = new Blob(t, { type: `application/jsonl` });
		t.length = 0;
		let o = new FormData();
		o.append(`file`, a, i), o.append(`purpose`, `batch`), o.append(`expires_after[anchor]`, `created_at`), o.append(`expires_after[seconds]`, String(r));
		let { value: s } = await Vr$1({
			url: this.getUrl(`/files`),
			headers: Ve$1(await qr$1(this.options.config.headers), e.headers),
			body: {
				content: o,
				values: {
					purpose: `batch`,
					"expires_after[anchor]": `created_at`,
					"expires_after[seconds]": String(r),
					file: {
						name: i,
						type: a.type,
						size: a.size
					}
				}
			},
			failedResponseHandler: X,
			successfulResponseHandler: ui$1(nn),
			abortSignal: e.abortSignal,
			fetch: this.options.config.fetch
		}), { value: c } = await zr$1({
			url: this.getUrl(`/batches`),
			headers: Ve$1(await qr$1(this.options.config.headers), e.headers),
			body: {
				input_file_id: s.id,
				endpoint: oa,
				completion_window: `24h`
			},
			failedResponseHandler: X,
			successfulResponseHandler: ui$1(ua),
			abortSignal: e.abortSignal,
			fetch: this.options.config.fetch
		}), l = ya(s.expires_at);
		return {
			batchId: c.id,
			...ga(c),
			providerMetadata: { openai: {
				inputFileId: s.id,
				...l == null ? {} : { inputFileExpiresAt: l }
			} },
			warnings: n
		};
	}
	async parseBatchProviderOptions(e) {
		let t = this.options.config.provider.includes(`azure`) ? `azure` : `openai`, n = await Mr$1({
			provider: t,
			providerOptions: e,
			schema: sa
		});
		return n == null && t !== `openai` && (n = await Mr$1({
			provider: `openai`,
			providerOptions: e,
			schema: sa
		})), n;
	}
	async doGetBatchStatus(e) {
		return ga(await this.retrieveBatch(e));
	}
	async doCancelBatch(e) {
		return await zr$1({
			url: this.getUrl(`/batches/${encodeURIComponent(e.batchId)}/cancel`),
			headers: Ve$1(await qr$1(this.options.config.headers), e.headers),
			body: {},
			failedResponseHandler: X,
			successfulResponseHandler: ui$1(ua),
			abortSignal: e.abortSignal,
			fetch: this.options.config.fetch
		}), {};
	}
	async doListBatches(e) {
		let t = new URL(this.getUrl(`/batches`));
		e.limit != null && t.searchParams.set(`limit`, String(e.limit)), e.cursor != null && t.searchParams.set(`after`, e.cursor);
		let { value: n } = await an$1({
			url: t.toString(),
			headers: Ve$1(await qr$1(this.options.config.headers), e.headers),
			failedResponseHandler: X,
			successfulResponseHandler: ui$1(fa),
			abortSignal: e.abortSignal,
			fetch: this.options.config.fetch,
			validateUrl: !1
		});
		return {
			batches: n.data.map((e) => ({
				batchId: e.id,
				...ga(e)
			})),
			...n.has_more && n.last_id != null ? { nextCursor: n.last_id } : {}
		};
	}
	async doGetBatchResults(e) {
		let t = await this.retrieveBatch(e), n = ga(t);
		if (n.status === `pending`) throw new T({
			argument: `batchId`,
			message: `OpenAI batch "${e.batchId}" is not complete.`
		});
		let r = [t.output_file_id, t.error_file_id].filter((e) => e != null);
		if (n.status === `completed` && r.length === 0) throw new E({
			data: t,
			message: `OpenAI batch "${e.batchId}" completed without batch output.`
		});
		let i = this.iterateBatchResults({
			fileIds: r,
			options: e
		});
		return Ze$1(i);
	}
	async retrieveBatch(e) {
		let { value: t } = await an$1({
			url: this.getUrl(`/batches/${encodeURIComponent(e.batchId)}`),
			headers: Ve$1(await qr$1(this.options.config.headers), e.headers),
			failedResponseHandler: X,
			successfulResponseHandler: ui$1(ua),
			abortSignal: e.abortSignal,
			fetch: this.options.config.fetch,
			validateUrl: !1
		});
		return t;
	}
	async *iterateBatchResults({ fileIds: e, options: t }) {
		for (let n of e) {
			let { value: e } = await an$1({
				url: this.getUrl(`/files/${encodeURIComponent(n)}/content`),
				headers: Ve$1(await qr$1(this.options.config.headers), t.headers),
				failedResponseHandler: X,
				successfulResponseHandler: di$1(da, { maxLineBytes: this.options.maxLineBytes }),
				abortSignal: t.abortSignal,
				fetch: this.options.config.fetch,
				validateUrl: !1
			});
			for await (let t of e) yield await this.convertResultLine(t);
		}
	}
	async convertResultLine(e) {
		if (e.error != null) {
			let t = {
				message: e.error.message,
				code: e.error.code
			};
			return e.error.code === `batch_cancelled` ? {
				type: `text`,
				id: e.custom_id,
				status: `cancelled`,
				error: t
			} : e.error.code === `batch_expired` ? {
				type: `text`,
				id: e.custom_id,
				status: `expired`,
				error: t
			} : {
				type: `text`,
				id: e.custom_id,
				status: `failed`,
				error: t
			};
		}
		if (e.response == null) return {
			type: `text`,
			id: e.custom_id,
			status: `failed`,
			error: {
				message: `OpenAI returned a batch result without a response or error.`,
				code: `invalid_batch_result`
			}
		};
		if (e.response.status_code < 200 || e.response.status_code >= 300) return {
			type: `text`,
			id: e.custom_id,
			status: `failed`,
			error: await ba({
				body: e.response.body,
				statusCode: e.response.status_code
			})
		};
		let t = await xa(e.response.body);
		return t.success ? {
			type: `text`,
			id: e.custom_id,
			status: `succeeded`,
			result: t.result
		} : {
			type: `text`,
			id: e.custom_id,
			status: `failed`,
			error: t.error
		};
	}
	async prepareRequest(e) {
		let { args: t, warnings: n } = await Pi.prepareRequest({
			modelId: e.modelId,
			config: this.options.config,
			options: e.options
		});
		return {
			body: t,
			warnings: n
		};
	}
	getUrl(e) {
		return this.options.config.url({
			path: e,
			modelId: ``
		});
	}
};
function ma(e) {
	let t = e[0]?.modelId;
	for (let n of e) if (n.modelId !== t) throw new T({
		argument: `requests`,
		message: `The OpenAI Batch API requires all requests in a batch to use the same model. Found "${t}" and "${n.modelId}".`
	});
}
const ha = /* @__PURE__ */ new Set([
	`openai.code_interpreter`,
	`openai.custom`,
	`openai.file_search`,
	`openai.web_search`,
	`openai.web_search_preview`
]);
function ga(e) {
	let t = _a(e.status), n = e.errors?.data?.[0], r = va(e.request_counts), i = ya(e.created_at), a = ya(e.expires_at);
	return {
		status: t,
		rawStatus: e.status,
		...r == null ? {} : { requestCounts: r },
		...n == null ? {} : { error: {
			message: n.message ?? `OpenAI batch failed.`,
			...n.code == null ? {} : { code: n.code }
		} },
		...i == null ? {} : { createdAt: i },
		...a == null ? {} : { expiresAt: a }
	};
}
function _a(e) {
	switch (e) {
		case `completed`: return `completed`;
		case `failed`:
		case `expired`:
		case `cancelled`: return `failed`;
		default: return `pending`;
	}
}
function va(e) {
	let t = e?.total, n = e?.completed, r = e?.failed;
	return vn$1({
		total: t,
		pending: t != null && n != null && r != null ? t - n - r : void 0,
		completed: n,
		failed: r
	});
}
function ya(e) {
	if (e == null || !Number.isFinite(e)) return;
	let t = /* @__PURE__ */ new Date(e * 1e3);
	return Number.isNaN(t.getTime()) ? void 0 : t.toISOString();
}
async function ba({ body: e, statusCode: t }) {
	let n = await Y({
		value: e,
		schema: ke
	});
	return n.success ? {
		message: n.value.error.message,
		type: n.value.error.type ?? void 0,
		code: n.value.error.code == null ? void 0 : String(n.value.error.code),
		statusCode: t
	} : {
		message: `OpenAI batch request failed with status code ${t}.`,
		statusCode: t
	};
}
async function xa(e) {
	let t = await Y({
		value: e,
		schema: Xr
	});
	if (!t.success) return {
		success: !1,
		error: {
			message: `OpenAI returned an invalid Responses batch result.`,
			code: `invalid_response`
		}
	};
	let n = t.value;
	if (n.error != null) return {
		success: !1,
		error: {
			message: n.error.message,
			type: n.error.type,
			code: n.error.code
		}
	};
	if (n.output == null) {
		let e = n.incomplete_details?.reason;
		return {
			success: !1,
			error: {
				message: e == null ? `OpenAI Responses returned no output.` : `OpenAI Responses returned no output (${e}).`,
				code: `invalid_response`
			}
		};
	}
	let r = [], i = [], a = !1, o = !1;
	for (let e of n.output) switch (e.type) {
		case `reasoning`: {
			let t = e.summary.length > 0 ? e.summary : [{
				type: `summary_text`,
				text: ``
			}];
			for (let n of t) r.push({
				type: `reasoning`,
				text: n.text,
				providerMetadata: { openai: {
					itemId: e.id,
					reasoningEncryptedContent: e.encrypted_content ?? null
				} }
			});
			break;
		}
		case `message`:
			for (let t of e.content) t.type === `refusal` ? (o = !0, r.push({
				type: `text`,
				text: t.refusal
			})) : (r.push({
				type: `text`,
				text: t.text
			}), t.logprobs != null && i.push(t.logprobs));
			break;
		case `function_call`:
			a = !0, r.push({
				type: `tool-call`,
				toolCallId: e.call_id,
				toolName: e.name,
				input: e.arguments,
				providerMetadata: { openai: {
					itemId: e.id,
					...e.namespace != null && { namespace: e.namespace },
					...e.caller != null && { caller: e.caller.type === `program` ? {
						type: `program`,
						callerId: e.caller.caller_id
					} : e.caller }
				} }
			});
			break;
		case `custom_tool_call`:
			a = !0, r.push({
				type: `tool-call`,
				toolCallId: e.call_id,
				toolName: e.name,
				input: JSON.stringify(e.input),
				providerMetadata: { openai: { itemId: e.id } }
			});
			break;
		case `web_search_call`:
			r.push({
				type: `tool-call`,
				toolCallId: e.id,
				toolName: `web_search`,
				input: `{}`,
				providerExecuted: !0,
				dynamic: !0
			}), r.push({
				type: `tool-result`,
				toolCallId: e.id,
				toolName: `web_search`,
				...ra(e),
				dynamic: !0
			});
			break;
		case `file_search_call`:
			r.push({
				type: `tool-call`,
				toolCallId: e.id,
				toolName: `file_search`,
				input: `{}`,
				providerExecuted: !0,
				dynamic: !0
			}), r.push({
				type: `tool-result`,
				toolCallId: e.id,
				toolName: `file_search`,
				result: {
					queries: e.queries,
					results: e.results?.map((e) => ({
						attributes: e.attributes,
						fileId: e.file_id,
						filename: e.filename,
						score: e.score,
						text: e.text
					})) ?? null
				},
				dynamic: !0
			});
			break;
		case `code_interpreter_call`:
			r.push({
				type: `tool-call`,
				toolCallId: e.id,
				toolName: `code_interpreter`,
				input: JSON.stringify({
					code: e.code,
					containerId: e.container_id
				}),
				providerExecuted: !0,
				dynamic: !0
			}), r.push({
				type: `tool-result`,
				toolCallId: e.id,
				toolName: `code_interpreter`,
				result: { outputs: e.outputs },
				dynamic: !0
			});
			break;
		default: return {
			success: !1,
			error: {
				message: `OpenAI returned an unsupported "${e.type}" output item in an AI SDK text batch.`,
				code: `unsupported_content`
			}
		};
	}
	let s = { openai: {
		responseId: n.id,
		...i.length > 0 ? { logprobs: i } : {},
		...typeof n.service_tier == `string` ? { serviceTier: n.service_tier } : {},
		...n.reasoning?.context == null ? {} : { reasoningContext: n.reasoning.context },
		...n.prompt_cache_diagnostics == null ? {} : { promptCacheDiagnostics: n.prompt_cache_diagnostics }
	} };
	return {
		success: !0,
		result: {
			content: r,
			finishReason: {
				unified: jr({
					finishReason: n.incomplete_details?.reason,
					hasFunctionCall: a,
					hasRefusal: o
				}),
				raw: n.incomplete_details?.reason ?? void 0
			},
			usage: Ar(n.usage),
			response: {
				id: n.id,
				timestamp: n.created_at == null ? void 0 : /* @__PURE__ */ new Date(n.created_at * 1e3),
				modelId: n.model
			},
			providerMetadata: s,
			warnings: []
		}
	};
}
const Sa = Fc.strictObject({
	type: Fc.string(),
	responseEvent: Fc.string().optional()
}).refine((e) => e.type === `response.event` == (e.responseEvent !== void 0), `responseEvent is required for response.event and forbidden for other event types.`);
const Ca = Fc.strictObject({
	client: Fc.strictObject({ dataChannel: Fc.strictObject({
		allowedClientEvents: Fc.union([Fc.literal(`all`), Fc.array(Fc.string())]).optional(),
		allowedServerEvents: Fc.union([Fc.literal(`all`), Fc.array(Sa)]).optional()
	}) }).optional(),
	delegation: Fc.strictObject({ type: Fc.literal(`client`) }).nullable().optional(),
	input: Fc.array(Fc.discriminatedUnion(`role`, [Fc.strictObject({
		type: Fc.literal(`message`),
		role: Fc.enum([`developer`, `user`]),
		content: Fc.tuple([Fc.strictObject({
			type: Fc.literal(`input_text`),
			text: Fc.string()
		})])
	}), Fc.strictObject({
		type: Fc.literal(`message`),
		role: Fc.literal(`assistant`),
		content: Fc.tuple([Fc.strictObject({
			type: Fc.enum([`text`, `output_text`]),
			text: Fc.string()
		})])
	})])).max(128).optional(),
	store: Fc.boolean().optional(),
	voice: Fc.strictObject({ id: Fc.string().min(1) }).optional()
});
const wa = Fc.union([Fc.strictObject({
	type: Fc.literal(`audio/pcm`),
	rate: Fc.union([Fc.literal(16e3), Fc.literal(24e3)])
}), Fc.strictObject({
	type: Fc.enum([`audio/pcma`, `audio/pcmu`]),
	rate: Fc.literal(8e3)
})]);
function Ta(e, t, n = `websocket`) {
	for (let t of Object.keys(e)) if (![
		`instructions`,
		`voice`,
		`inputAudioFormat`,
		`outputAudioFormat`,
		`providerOptions`
	].includes(t)) throw new A({ functionality: `OpenAI Live session setting: ${t}` });
	if (Fc.object({ delegation: Fc.object({ type: Fc.literal(`responses`) }) }).safeParse(e.providerOptions?.openai).success) throw new A({ functionality: `OpenAI Live Responses delegation; only client delegation is supported` });
	let r = Ca.parse(e.providerOptions?.openai ?? {});
	if (r.client !== void 0 && n !== `webrtc`) throw new A({ functionality: `OpenAI Live client permissions outside WebRTC startup` });
	if (r.voice != null && e.voice != null) throw new T({
		argument: `voice`,
		message: `Choose either voice or providerOptions.openai.voice.`
	});
	if (n === `webrtc` && (e.inputAudioFormat !== void 0 || e.outputAudioFormat !== void 0)) throw new A({ functionality: `Fixed audio formats for OpenAI Live WebRTC; audio is negotiated through SDP` });
	let i = e.inputAudioFormat == null ? void 0 : wa.parse(e.inputAudioFormat), a = e.outputAudioFormat == null ? void 0 : wa.parse(e.outputAudioFormat);
	if (i != null && a != null && (i.type !== a.type || i.rate !== a.rate)) throw new T({
		argument: `outputAudioFormat`,
		message: `OpenAI Live requires the same input and output audio format.`
	});
	return {
		model: t,
		...e.instructions === void 0 ? {} : { instructions: e.instructions },
		audio: {
			...n === `websocket` ? { format: i ?? a ?? {
				type: `audio/pcm`,
				rate: 24e3
			} } : {},
			output: { voice: r.voice ?? e.voice ?? `marin` }
		},
		...r.delegation === void 0 ? {} : { delegation: r.delegation },
		...r.client === void 0 ? {} : { client: { data_channel: {
			...r.client.dataChannel.allowedClientEvents === void 0 ? {} : { allowed_client_events: r.client.dataChannel.allowedClientEvents },
			...r.client.dataChannel.allowedServerEvents === void 0 ? {} : { allowed_server_events: r.client.dataChannel.allowedServerEvents === `all` ? `all` : r.client.dataChannel.allowedServerEvents.map((e) => ({
				type: e.type,
				...e.responseEvent === void 0 ? {} : { response_event: e.responseEvent }
			})) }
		} } },
		...r.input === void 0 ? {} : { input: r.input },
		...r.store === void 0 ? {} : { store: r.store }
	};
}
const Ea = Fc.object({ id: Fc.string().min(1) });
const Da = Ea.extend({ delegation: Fc.object({ type: Fc.enum([`client`, `responses`]) }).nullish() });
const Oa = Fc.object({ seconds: Fc.number().nonnegative() });
const ka = {
	delta: Fc.string(),
	start_ms: Fc.number().nonnegative(),
	end_ms: Fc.number().nonnegative()
};
const Aa = { client_event_id: Fc.string().nullish() };
const ja = {
	...Aa,
	start_ms: Fc.number().nonnegative(),
	end_ms: Fc.number().nonnegative()
};
const Ma = Fc.discriminatedUnion(`type`, [
	Fc.object({
		type: Fc.literal(`session.started`),
		session: Da
	}),
	Fc.object({
		type: Fc.literal(`session.closed`),
		session: Ea.nullish(),
		usage: Oa,
		reason: Fc.string()
	}),
	Fc.object({
		type: Fc.literal(`session.usage.updated`),
		usage: Oa,
		context_window: Fc.object({ usage_ratio: Fc.number().min(0).max(1) }).nullish()
	}),
	Fc.object({
		type: Fc.literal(`session.output_audio.delta`),
		delta: Fc.string()
	}),
	Fc.object({
		type: Fc.literal(`session.input_transcript.delta`),
		...ka
	}),
	Fc.object({
		type: Fc.literal(`session.output_transcript.delta`),
		...ka
	}),
	Fc.object({
		type: Fc.literal(`session.delegation.created`),
		offset_ms: Fc.number().nonnegative().nullish(),
		delegation: Fc.object({
			id: Fc.string().min(1),
			target: Fc.enum([`client`, `responses`]).nullish(),
			response_id: Fc.string().min(1).nullish()
		})
	}),
	Fc.object({
		type: Fc.literal(`session.updated`),
		session: Ea,
		...Aa
	}),
	Fc.object({
		type: Fc.literal(`session.input_audio.muted`),
		...Aa
	}),
	Fc.object({
		type: Fc.literal(`session.input_audio.unmuted`),
		...Aa
	}),
	Fc.object({
		type: Fc.literal(`session.instructions.appended`),
		...ja
	}),
	Fc.object({
		type: Fc.literal(`session.thinking.appended`),
		...ja
	}),
	Fc.object({
		type: Fc.literal(`session.commentary.appended`),
		...ja
	}),
	Fc.object({
		type: Fc.literal(`error`),
		error: Fc.object({
			message: Fc.string(),
			code: Fc.string().nullish(),
			client_event_id: Fc.string().nullish()
		})
	})
]);
const Na = new Set(Ma.options.map((e) => e.shape.type.value));
const Pa = Fc.object({ type: Fc.string() });
function Fa() {
	return (e) => Ia(e);
}
function Ia(e) {
	return [La(e)];
}
function La(e) {
	let t = Pa.safeParse(e);
	if (t.success && !Na.has(t.data.type)) return {
		type: `custom`,
		rawType: t.data.type,
		raw: e
	};
	let n = Ma.safeParse(e);
	if (!n.success) return {
		type: `error`,
		code: `invalid_server_event`,
		message: `Invalid OpenAI Live server event.`,
		raw: e
	};
	let r = n.data;
	if (`start_ms` in r && r.end_ms < r.start_ms) return {
		type: `error`,
		code: `invalid_server_event`,
		message: `Invalid OpenAI Live event time interval.`,
		raw: e
	};
	switch (r.type) {
		case `session.started`: return {
			type: `session-started`,
			sessionId: r.session.id,
			delegationMode: r.session.delegation?.type === `responses` ? `provider` : `client`,
			raw: e
		};
		case `session.closed`: return {
			type: `session-closed`,
			sessionId: r.session?.id,
			usage: r.usage,
			reason: r.reason,
			raw: e
		};
		case `session.usage.updated`: return {
			type: `session-usage`,
			usage: r.usage,
			contextWindowUsageRatio: r.context_window?.usage_ratio,
			raw: e
		};
		case `session.output_audio.delta`: return {
			type: `audio-chunk`,
			delta: r.delta,
			raw: e
		};
		case `session.input_transcript.delta`:
		case `session.output_transcript.delta`: return {
			type: `transcript-fragment`,
			speaker: r.type === `session.input_transcript.delta` ? `user` : `assistant`,
			delta: r.delta,
			startMs: r.start_ms,
			endMs: r.end_ms,
			raw: e
		};
		case `session.delegation.created`: return {
			type: `delegation-created`,
			delegationId: r.delegation.id,
			target: r.delegation.target === `responses` ? `provider` : r.delegation.target ?? void 0,
			offsetMs: r.offset_ms ?? void 0,
			...r.delegation.response_id == null ? {} : { responseId: r.delegation.response_id },
			raw: e
		};
		case `error`: return {
			type: `error`,
			message: r.error.message,
			code: r.error.code ?? void 0,
			clientEventId: r.error.client_event_id ?? void 0,
			raw: e
		};
		case `session.updated`: return {
			type: `command-acknowledged`,
			command: `session.update`,
			clientEventId: r.client_event_id ?? void 0,
			raw: e
		};
		case `session.input_audio.muted`:
		case `session.input_audio.unmuted`: return {
			type: `command-acknowledged`,
			command: r.type.slice(0, -1),
			clientEventId: r.client_event_id ?? void 0,
			raw: e
		};
		case `session.instructions.appended`:
		case `session.thinking.appended`:
		case `session.commentary.appended`: return {
			type: `command-acknowledged`,
			command: r.type.slice(0, -2),
			clientEventId: r.client_event_id ?? void 0,
			raw: e
		};
	}
}
function Ra(e, t) {
	let n = `eventId` in e && e.eventId !== void 0 ? { event_id: e.eventId } : {};
	switch (e.type) {
		case `session-start`: return {
			type: `session.start`,
			session: Ta(e.config, t),
			...n
		};
		case `session-update`: throw new A({ functionality: `OpenAI Live session-update; startup settings are immutable; use context-append or input-audio-mute/input-audio-unmute` });
		case `session-close`: return {
			type: `session.close`,
			...n
		};
		case `input-audio-append`: return {
			type: `session.input_audio.append`,
			audio: e.audio,
			...n
		};
		case `input-audio-mute`: return {
			type: `session.input_audio.mute`,
			...n
		};
		case `input-audio-unmute`: return {
			type: `session.input_audio.unmute`,
			...n
		};
		case `context-append`: {
			let t = Fc.object({
				content: Fc.string(),
				delegationId: Fc.string().min(1).nullable()
			}).parse(e);
			return {
				type: `session.${Fc.strictObject({ channel: Fc.enum([
					`instructions`,
					`thinking`,
					`commentary`
				]).optional() }).parse(e.providerOptions?.openai ?? {}).channel ?? `thinking`}.append`,
				content: t.content,
				delegation_id: t.delegationId,
				...n
			};
		}
		default: throw new A({ functionality: `OpenAI Live command: ${e.type}; use continuous audio and context-append instead of voice-turn commands` });
	}
}
const za = br$1(() => Or$1(Fc.object({
	session: Fc.object({ id: Fc.string().min(1) }),
	transport: Fc.object({
		type: Fc.literal(`webrtc`),
		sdp: Fc.string().min(1)
	})
})));
var Ba = class {
	constructor(e, t) {
		this.modelId = e, this.config = t, this.specificationVersion = `v4`, this.capabilities = ct;
	}
	get provider() {
		return this.config.provider;
	}
	getWebRTCConfig() {
		return { dataChannelLabel: `oai-events` };
	}
	getServerWebSocketConfig(e) {
		return this.assertConversationIntent(e), Jr$1(this.config.headers, (e) => {
			let t = new URL(`${this.config.baseURL}/live/sessions`);
			t.protocol = t.protocol === `http:` ? `ws:` : `wss:`;
			let n = {};
			for (let [t, r] of Object.entries(e)) r !== void 0 && (n[t] = r);
			return {
				url: t.toString(),
				headers: n
			};
		});
	}
	async doCreateWebRTCSession({ sdp: e, sessionConfig: t = {}, abortSignal: n }) {
		let r = Ta(t, this.modelId, `webrtc`), { value: i } = await zr$1({
			url: `${this.config.baseURL}/live/sessions`,
			headers: await qr$1(this.config.headers),
			body: {
				session: r,
				transport: {
					type: `webrtc`,
					sdp: Fc.string().min(1).parse(e)
				}
			},
			failedResponseHandler: X,
			successfulResponseHandler: ui$1(za),
			abortSignal: n,
			fetch: this.config.fetch
		});
		return {
			sessionId: i.session.id,
			sdp: i.transport.sdp
		};
	}
	parseServerEvent(e) {
		return Ia(e);
	}
	createServerEventParser() {
		return Fa();
	}
	assertConversationIntent(e) {
		if (e?.intent != null && e.intent !== `conversation`) throw Error(`OpenAI Live session intent '${e.intent}' is not supported.`);
	}
	serializeClientEvent(e, t) {
		return this.assertConversationIntent(t), Ra(e, this.modelId);
	}
	buildSessionConfig(e, t) {
		return this.assertConversationIntent(t), Ta(e, this.modelId);
	}
};
function Va(e) {
	let t = e, n = t.type;
	switch (n) {
		case `session.created`: return {
			type: `session-created`,
			sessionId: t.session?.id,
			raw: e
		};
		case `session.updated`: return {
			type: `session-updated`,
			raw: e
		};
		case `input_audio_buffer.speech_started`: return {
			type: `speech-started`,
			itemId: t.item_id,
			raw: e
		};
		case `input_audio_buffer.speech_stopped`: return {
			type: `speech-stopped`,
			itemId: t.item_id,
			raw: e
		};
		case `input_audio_buffer.committed`: return {
			type: `audio-committed`,
			itemId: t.item_id,
			previousItemId: t.previous_item_id,
			raw: e
		};
		case `conversation.item.added`: return {
			type: `conversation-item-added`,
			itemId: t.item?.id ?? t.item_id,
			item: t.item,
			raw: e
		};
		case `conversation.item.input_audio_transcription.completed`: {
			let n = Ua(t.usage);
			return {
				type: `input-transcription-completed`,
				itemId: t.item_id,
				transcript: t.transcript ?? ``,
				...n == null ? {} : { usage: n },
				raw: e
			};
		}
		case `response.created`: return {
			type: `response-created`,
			responseId: t.response?.id ?? t.response_id,
			raw: e
		};
		case `response.done`: {
			let n = Ha(t.response?.usage);
			return {
				type: `response-done`,
				responseId: t.response?.id ?? t.response_id,
				status: t.response?.status ?? `completed`,
				...n == null ? {} : { usage: n },
				raw: e
			};
		}
		case `response.output_item.added`: return {
			type: `output-item-added`,
			responseId: t.response_id,
			itemId: t.item?.id ?? t.item_id,
			raw: e
		};
		case `response.output_item.done`: return {
			type: `output-item-done`,
			responseId: t.response_id,
			itemId: t.item?.id ?? t.item_id,
			raw: e
		};
		case `response.content_part.added`: return {
			type: `content-part-added`,
			responseId: t.response_id,
			itemId: t.item_id,
			raw: e
		};
		case `response.content_part.done`: return {
			type: `content-part-done`,
			responseId: t.response_id,
			itemId: t.item_id,
			raw: e
		};
		case `response.output_audio.delta`: return {
			type: `audio-delta`,
			responseId: t.response_id,
			itemId: t.item_id,
			delta: t.delta,
			raw: e
		};
		case `response.output_audio.done`: return {
			type: `audio-done`,
			responseId: t.response_id,
			itemId: t.item_id,
			raw: e
		};
		case `response.output_audio_transcript.delta`: return {
			type: `audio-transcript-delta`,
			responseId: t.response_id,
			itemId: t.item_id,
			delta: t.delta,
			raw: e
		};
		case `response.output_audio_transcript.done`: return {
			type: `audio-transcript-done`,
			responseId: t.response_id,
			itemId: t.item_id,
			transcript: t.transcript,
			raw: e
		};
		case `response.output_text.delta`: return {
			type: `text-delta`,
			responseId: t.response_id,
			itemId: t.item_id,
			delta: t.delta,
			raw: e
		};
		case `response.output_text.done`: return {
			type: `text-done`,
			responseId: t.response_id,
			itemId: t.item_id,
			text: t.text,
			raw: e
		};
		case `response.function_call_arguments.delta`: return {
			type: `function-call-arguments-delta`,
			responseId: t.response_id,
			itemId: t.item_id,
			callId: t.call_id,
			delta: t.delta,
			raw: e
		};
		case `response.function_call_arguments.done`: return {
			type: `function-call-arguments-done`,
			responseId: t.response_id,
			itemId: t.item_id,
			callId: t.call_id,
			name: t.name,
			arguments: t.arguments,
			raw: e
		};
		case `error`: return {
			type: `error`,
			message: t.error?.message ?? t.message ?? `Unknown error`,
			code: t.error?.code ?? t.code,
			clientEventId: t.error?.event_id ?? void 0,
			raw: e
		};
		default: return {
			type: `custom`,
			rawType: n,
			raw: e
		};
	}
}
function Ha(e) {
	if (e == null) return;
	let t = e.input_token_details, n = e.output_token_details, r = t?.cached_tokens_details;
	return Wa({
		inputTokens: e.input_tokens,
		outputTokens: e.output_tokens,
		cachedInputTokens: t?.cached_tokens,
		inputAudioTokens: t?.audio_tokens,
		inputTextTokens: t?.text_tokens,
		outputAudioTokens: n?.audio_tokens,
		outputTextTokens: n?.text_tokens,
		cachedInputAudioTokens: r?.audio_tokens,
		cachedInputTextTokens: r?.text_tokens
	});
}
function Ua(e) {
	if (e == null) return;
	if (e.type === `duration`) return e.seconds == null ? void 0 : { seconds: e.seconds };
	let t = e.input_token_details;
	return Wa({
		inputTokens: e.input_tokens,
		outputTokens: e.output_tokens,
		inputAudioTokens: t?.audio_tokens,
		inputTextTokens: t?.text_tokens,
		outputTextTokens: e.output_tokens
	});
}
function Wa(e) {
	let t = {};
	for (let [n, r] of Object.entries(e)) r != null && (t[n] = r);
	return Object.keys(t).length > 0 ? t : void 0;
}
function Ga(e, t, n) {
	switch (qa(n?.intent), e.type) {
		case `session-update`: return {
			type: `session.update`,
			session: Ka(e.config, t, n),
			...e.eventId == null ? {} : { event_id: e.eventId }
		};
		case `input-audio-append`: return {
			type: `input_audio_buffer.append`,
			audio: e.audio,
			...e.eventId == null ? {} : { event_id: e.eventId }
		};
		case `input-audio-commit`: return { type: `input_audio_buffer.commit` };
		case `input-audio-clear`: return { type: `input_audio_buffer.clear` };
		case `conversation-item-create`: {
			let t = e.item;
			switch (t.type) {
				case `text-message`: return {
					type: `conversation.item.create`,
					item: {
						type: `message`,
						role: t.role,
						content: [{
							type: `input_text`,
							text: t.text
						}]
					}
				};
				case `audio-message`: return {
					type: `conversation.item.create`,
					item: {
						type: `message`,
						role: t.role,
						content: [{
							type: `input_audio`,
							audio: t.audio
						}]
					}
				};
				case `function-call-output`: return {
					type: `conversation.item.create`,
					item: {
						type: `function_call_output`,
						call_id: t.callId,
						output: t.output
					}
				};
			}
			break;
		}
		case `conversation-item-truncate`: return {
			type: `conversation.item.truncate`,
			item_id: e.itemId,
			content_index: e.contentIndex,
			audio_end_ms: e.audioEndMs
		};
		case `response-create`: return {
			type: `response.create`,
			...e.options == null ? {} : { response: {
				...e.options.modalities == null ? {} : { output_modalities: e.options.modalities },
				...e.options.instructions == null ? {} : { instructions: e.options.instructions },
				...e.options.metadata == null ? {} : { metadata: e.options.metadata }
			} }
		};
		case `response-cancel`: return { type: `response.cancel` };
	}
}
function Ka(e, t, n) {
	let r = n?.intent ?? `conversation`;
	if (qa(r), r === `transcription`) {
		for (let t of [
			`instructions`,
			`voice`,
			`outputModalities`,
			`outputAudioFormat`,
			`outputAudioTranscription`,
			`tools`
		]) if (e[t] != null) throw Error(`OpenAI realtime transcription sessions do not support '${t}'.`);
	}
	let i = {
		type: r === `transcription` ? `transcription` : `realtime`,
		...r === `conversation` ? { model: t } : {}
	};
	r === `conversation` && e.instructions != null && (i.instructions = e.instructions), r === `conversation` && e.outputModalities != null && (i.output_modalities = e.outputModalities);
	let a = {};
	if (r === `transcription` || e.inputAudioFormat != null || e.inputAudioTranscription != null || e.turnDetection != null) {
		let n = {};
		if (e.inputAudioFormat != null && (n.format = {
			type: e.inputAudioFormat.type,
			...e.inputAudioFormat.rate == null ? {} : { rate: e.inputAudioFormat.rate }
		}), e.turnDetection != null) {
			if (e.turnDetection.type === `disabled`) n.turn_detection = null;
			else {
				let t = { type: e.turnDetection.type === `server-vad` ? `server_vad` : `semantic_vad` };
				e.turnDetection.threshold != null && (t.threshold = e.turnDetection.threshold), e.turnDetection.silenceDurationMs != null && (t.silence_duration_ms = e.turnDetection.silenceDurationMs), e.turnDetection.prefixPaddingMs != null && (t.prefix_padding_ms = e.turnDetection.prefixPaddingMs), n.turn_detection = t;
			}
		}
		r === `transcription` ? n.transcription = {
			model: e.inputAudioTranscription?.model ?? t,
			...e.inputAudioTranscription?.language == null ? {} : { language: e.inputAudioTranscription.language },
			...e.inputAudioTranscription?.prompt == null ? {} : { prompt: e.inputAudioTranscription.prompt }
		} : e.inputAudioTranscription != null && (n.transcription = {
			model: e.inputAudioTranscription.model ?? `gpt-realtime-whisper`,
			...e.inputAudioTranscription.language == null ? {} : { language: e.inputAudioTranscription.language },
			...e.inputAudioTranscription.prompt == null ? {} : { prompt: e.inputAudioTranscription.prompt }
		}), a.input = n;
	}
	if (r === `conversation` && (e.outputAudioFormat != null || e.voice != null)) {
		let t = {};
		e.outputAudioFormat != null && (t.format = {
			type: e.outputAudioFormat.type,
			...e.outputAudioFormat.rate == null ? {} : { rate: e.outputAudioFormat.rate }
		}), e.voice != null && (t.voice = e.voice), a.output = t;
	}
	return Object.keys(a).length > 0 && (i.audio = a), r === `conversation` && e.tools != null && e.tools.length > 0 && (i.tools = e.tools.map((e) => ({
		type: e.type,
		name: e.name,
		description: e.description,
		parameters: e.parameters
	})), i.tool_choice = `auto`), e.providerOptions != null && Object.assign(i, e.providerOptions), i;
}
function qa(e) {
	if (e != null && e !== `conversation` && e !== `transcription`) throw Error(`OpenAI realtime session intent '${e}' is not supported.`);
}
var Ja = class {
	constructor(e, t) {
		this.specificationVersion = `v4`, this.capabilities = {
			conversation: `turn-based`,
			transports: [`websocket`],
			connections: [`client-secret-websocket`, `server-websocket`]
		}, this.modelId = e, this.provider = t.provider, this.config = t;
	}
	async doCreateClientSecret(e) {
		let t = this.config.fetch ?? fetch, n = `${this.config.baseURL}/realtime/client_secrets`, r = e.sessionConfig == null ? {
			type: `realtime`,
			model: this.modelId
		} : Ka(e.sessionConfig, this.modelId), i = await t(n, {
			method: `POST`,
			headers: {
				...await qr$1(this.config.headers),
				"Content-Type": `application/json`
			},
			body: JSON.stringify({
				session: r,
				...e.expiresAfterSeconds == null ? {} : { expires_after: {
					anchor: `created_at`,
					seconds: e.expiresAfterSeconds
				} }
			})
		});
		if (!i.ok) {
			let e = await i.text();
			throw Error(`OpenAI realtime client secret request failed: ${i.status} ${e}`);
		}
		let a = await i.json();
		return {
			token: a.value,
			url: `wss://${new URL(this.config.baseURL).host}/v1/realtime?model=${encodeURIComponent(this.modelId)}`,
			expiresAt: a.expires_at
		};
	}
	getWebSocketConfig(e) {
		return {
			url: e.url,
			protocols: [`realtime`, `openai-insecure-api-key.${e.token}`]
		};
	}
	getServerWebSocketConfig(e) {
		return Jr$1(this.config.headers, (t) => ({
			url: Ya(this.config.baseURL, this.modelId, e?.intent ?? `conversation`),
			headers: He$1(t)
		}));
	}
	parseServerEvent(e) {
		return Va(e);
	}
	serializeClientEvent(e, t) {
		return Ga(e, this.modelId, t);
	}
	buildSessionConfig(e, t) {
		return Ka(e, this.modelId, t);
	}
};
function Ya(e, t, n) {
	let r = new URL(e), i = `${r.protocol === `http:` ? `ws:` : `wss:`}//${r.host}${r.pathname.replace(/\/$/, ``)}`;
	switch (n) {
		case `transcription`: return `${i}/realtime?intent=transcription`;
		case `conversation`: return `${i}/realtime?model=${encodeURIComponent(t)}`;
		default: throw Error(`OpenAI realtime session intent '${n}' is not supported.`);
	}
}
function Xa(e, { api: t } = {}) {
	if (t !== void 0) {
		if (t !== `live` && t !== `realtime`) throw new T({
			argument: `api`,
			message: `OpenAI realtime api must be "live" or "realtime".`
		});
		return t;
	}
	return ht(e).requestConfig.realtime.api;
}
function Za(e) {
	let t = (t, n) => {
		let r = Xa(t, n), i = {
			...e,
			provider: `${e.provider}.${r}`
		};
		return r === `live` ? new Ba(t, i) : new Ja(t, i);
	};
	return Object.assign(t, { getToken: async (e) => {
		let n = t(e.model, e);
		if (n instanceof Ba) throw new A({ functionality: `Short-lived OpenAI credentials for the Live API. Use server WebSocket setup via getServerWebSocketConfig() with a server-side API key instead.` });
		let r = await n.doCreateClientSecret({
			sessionConfig: e.sessionConfig,
			expiresAfterSeconds: e.expiresAfterSeconds
		});
		return {
			token: r.token,
			url: r.url,
			expiresAt: r.expiresAt
		};
	} });
}
const Qa = () => ({
	instructions: Fc.string().nullish(),
	speed: Fc.number().min(.25).max(4).nullish()
});
const $a = br$1(() => Or$1(Fc.object(Qa())));
var eo = class e {
	static [u](e) {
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
	async getArgs({ text: e, voice: t = `alloy`, outputFormat: n = `mp3`, speed: r, instructions: i, language: a, providerOptions: o }) {
		let s = [], c = await Mr$1({
			provider: `openai`,
			providerOptions: o,
			schema: $a
		}), l = {
			model: this.modelId,
			input: e,
			voice: t,
			response_format: `mp3`,
			speed: r,
			instructions: i
		};
		if (n && ([
			`mp3`,
			`opus`,
			`aac`,
			`flac`,
			`wav`,
			`pcm`
		].includes(n) ? l.response_format = n : s.push({
			type: `unsupported`,
			feature: `outputFormat`,
			details: `Unsupported output format: ${n}. Using mp3 instead.`
		})), c) {
			let e = {
				speed: c.speed ?? void 0,
				instructions: c.instructions ?? void 0
			};
			for (let t in e) {
				let n = e[t];
				n !== void 0 && (l[t] = n);
			}
		}
		return a && s.push({
			type: `unsupported`,
			feature: `language`,
			details: `OpenAI speech models do not support language selection. Language parameter "${a}" was ignored.`
		}), {
			requestBody: l,
			warnings: s
		};
	}
	async doGenerate(e) {
		let t = this.config._internal?.currentDate?.() ?? /* @__PURE__ */ new Date(), { requestBody: n, warnings: r } = await this.getArgs(e), { value: i, responseHeaders: a, rawValue: o } = await zr$1({
			url: this.config.url({
				path: `/audio/speech`,
				modelId: this.modelId
			}),
			headers: Ve$1(await qr$1(this.config.headers), e.headers),
			body: n,
			failedResponseHandler: X,
			successfulResponseHandler: pi$1(),
			abortSignal: e.abortSignal,
			fetch: this.config.fetch
		});
		return {
			audio: i,
			warnings: r,
			request: { body: JSON.stringify(n) },
			response: {
				timestamp: t,
				modelId: this.modelId,
				headers: a,
				body: o
			}
		};
	}
};
const to = br$1(() => Or$1(Fc.object({
	text: Fc.string(),
	language: Fc.string().nullish(),
	languages: Fc.array(Fc.object({ code: Fc.string() })).nullish(),
	duration: Fc.number().nullish(),
	words: Fc.array(Fc.object({
		word: Fc.string(),
		start: Fc.number(),
		end: Fc.number()
	})).nullish(),
	segments: Fc.array(Fc.union([Fc.object({
		id: Fc.number(),
		seek: Fc.number(),
		start: Fc.number(),
		end: Fc.number(),
		text: Fc.string(),
		tokens: Fc.array(Fc.number()),
		temperature: Fc.number(),
		avg_logprob: Fc.number(),
		compression_ratio: Fc.number(),
		no_speech_prob: Fc.number()
	}), Fc.object({
		type: Fc.literal(`transcript.text.segment`),
		id: Fc.string(),
		start: Fc.number(),
		end: Fc.number(),
		text: Fc.string(),
		speaker: Fc.string()
	})])).nullish(),
	usage: Fc.record(Fc.string(), Fc.json()).nullish()
})));
const no = () => ({
	include: Fc.array(Fc.string()).optional(),
	language: Fc.string().optional(),
	languages: Fc.array(Fc.string()).optional(),
	keywords: Fc.array(Fc.string()).optional(),
	prompt: Fc.string().optional(),
	temperature: Fc.number().min(0).max(1).default(0).optional(),
	timestampGranularities: Fc.array(Fc.enum([`word`, `segment`])).optional(),
	responseFormat: Fc.enum([
		`json`,
		`verbose_json`,
		`diarized_json`
	]).optional(),
	chunkingStrategy: Fc.union([Fc.literal(`auto`), Fc.object({
		type: Fc.literal(`server_vad`),
		threshold: Fc.number().min(0).max(1).optional(),
		prefixPaddingMs: Fc.number().int().min(0).optional(),
		silenceDurationMs: Fc.number().int().min(0).optional()
	})]).optional(),
	streaming: Fc.object({
		delay: Fc.enum([
			`minimal`,
			`low`,
			`medium`,
			`high`,
			`xhigh`
		]).optional(),
		include: Fc.array(Fc.string()).optional()
	}).optional()
});
const ro = br$1(() => Or$1(Fc.object(no())));
const io = {
	afrikaans: `af`,
	arabic: `ar`,
	armenian: `hy`,
	azerbaijani: `az`,
	belarusian: `be`,
	bosnian: `bs`,
	bulgarian: `bg`,
	catalan: `ca`,
	chinese: `zh`,
	croatian: `hr`,
	czech: `cs`,
	danish: `da`,
	dutch: `nl`,
	english: `en`,
	estonian: `et`,
	finnish: `fi`,
	french: `fr`,
	galician: `gl`,
	german: `de`,
	greek: `el`,
	hebrew: `he`,
	hindi: `hi`,
	hungarian: `hu`,
	icelandic: `is`,
	indonesian: `id`,
	italian: `it`,
	japanese: `ja`,
	kannada: `kn`,
	kazakh: `kk`,
	korean: `ko`,
	latvian: `lv`,
	lithuanian: `lt`,
	macedonian: `mk`,
	malay: `ms`,
	marathi: `mr`,
	maori: `mi`,
	nepali: `ne`,
	norwegian: `no`,
	persian: `fa`,
	polish: `pl`,
	portuguese: `pt`,
	romanian: `ro`,
	russian: `ru`,
	serbian: `sr`,
	slovak: `sk`,
	slovenian: `sl`,
	spanish: `es`,
	swahili: `sw`,
	swedish: `sv`,
	tagalog: `tl`,
	tamil: `ta`,
	thai: `th`,
	turkish: `tr`,
	ukrainian: `uk`,
	urdu: `ur`,
	vietnamese: `vi`,
	welsh: `cy`
};
function ao(e) {
	return e != null && /^[a-z]{2}$/.test(e);
}
var oo = class t {
	static [u](e) {
		return yi$1({
			modelId: e.modelId,
			config: e.config
		});
	}
	static [d](e) {
		return new t(e.modelId, e.config);
	}
	get provider() {
		return this.config.provider;
	}
	constructor(e, t) {
		this.modelId = e, this.config = t, this.specificationVersion = `v4`;
	}
	async getArgs({ audio: t, mediaType: n, providerOptions: r, timestampGranularities: i }) {
		let a = [], o = await Mr$1({
			provider: `openai`,
			providerOptions: r,
			schema: ro
		}), s = new FormData(), c = t instanceof Uint8Array ? new Blob([t]) : new Blob([et$1(t)]);
		s.append(`model`, this.modelId);
		let l = _n$1(n);
		s.append(`file`, new File([c], `audio`, { type: n }), `audio.${l}`);
		let { transcription: u } = mt(this.modelId).requestConfig, d = o?.responseFormat ?? u.responseFormat, f = o?.timestampGranularities ?? i ?? (d === `verbose_json` ? [`segment`] : void 0);
		for (let e of i ?? []) o?.timestampGranularities != null && !o.timestampGranularities.includes(e) && a.push({
			type: `unsupported`,
			feature: `timestampGranularities`,
			details: `The "${e}" timestamp granularity is excluded by providerOptions.openai.timestampGranularities.`
		});
		for (let e of f ?? []) d !== `verbose_json` && (d !== `diarized_json` || e !== `segment`) && a.push({
			type: `unsupported`,
			feature: o?.timestampGranularities == null ? `timestampGranularities` : `providerOptions.openai.timestampGranularities`,
			details: `OpenAI transcription with the ${d ?? `default JSON`} response format does not support ${e} timestamps.`
		});
		let p = o?.chunkingStrategy ?? u.chunkingStrategy, m = {
			response_format: d,
			include: o?.include,
			language: o?.language,
			languages: o?.languages,
			keywords: o?.keywords,
			prompt: o?.prompt,
			temperature: o?.temperature,
			timestamp_granularities: d === `verbose_json` ? f : void 0
		};
		for (let [e, t] of Object.entries(m)) if (t != null) {
			if (Array.isArray(t)) for (let n of t) s.append(`${e}[]`, String(n));
			else s.append(e, String(t));
		}
		return p != null && s.append(`chunking_strategy`, typeof p == `string` ? p : JSON.stringify({
			type: p.type,
			...p.threshold != null && { threshold: p.threshold },
			...p.prefixPaddingMs != null && { prefix_padding_ms: p.prefixPaddingMs },
			...p.silenceDurationMs != null && { silence_duration_ms: p.silenceDurationMs }
		})), {
			formData: s,
			warnings: a
		};
	}
	async doGenerate(e) {
		if (mt(this.modelId).capabilities.transcription.transcription === !1) throw new A({ functionality: `non-streaming transcription with ${this.modelId}` });
		let t = this.config._internal?.currentDate?.() ?? /* @__PURE__ */ new Date(), { formData: n, warnings: r } = await this.getArgs(e), { value: i, responseHeaders: a, rawValue: o } = await Br$1({
			url: this.config.url({
				path: `/audio/transcriptions`,
				modelId: this.modelId
			}),
			headers: Ve$1(await qr$1(this.config.headers), e.headers),
			formData: n,
			failedResponseHandler: X,
			successfulResponseHandler: ui$1(to),
			abortSignal: e.abortSignal,
			fetch: this.config.fetch
		}), s = (ao(i.language) ? i.language : i.language != null && Object.prototype.hasOwnProperty.call(io, i.language) ? io[i.language] : void 0) ?? (i.languages?.length === 1 && ao(i.languages[0].code) ? i.languages[0].code : void 0), c = i.segments?.flatMap((e) => `speaker` in e ? [{
			text: e.text,
			startSecond: e.start,
			endSecond: e.end,
			speaker: e.speaker
		}] : []), l = i.words?.map((e) => ({
			text: e.word,
			startSecond: e.start,
			endSecond: e.end
		}));
		return {
			text: i.text,
			segments: i.segments?.map((e) => ({
				text: e.text,
				startSecond: e.start,
				endSecond: e.end
			})) ?? l ?? [],
			...l != null && l.length > 0 ? { words: l } : {},
			language: s,
			durationInSeconds: i.duration ?? (i.usage?.type === `duration` && typeof i.usage.seconds == `number` ? i.usage.seconds : void 0),
			warnings: r,
			...i.usage != null && { usage: i.usage },
			response: {
				timestamp: t,
				modelId: this.modelId,
				headers: a,
				body: o
			},
			...(c != null && c.length > 0 || i.languages != null) && { providerMetadata: { openai: {
				...c != null && c.length > 0 && { segments: c },
				...i.languages != null && { languages: i.languages }
			} } }
		};
	}
	async doStream(e) {
		let t = mt(this.modelId);
		if (t.capabilities.transcription.streaming !== !0) throw new A({ functionality: `streaming transcription with ${this.modelId}` });
		let n = this.config._internal?.currentDate?.() ?? /* @__PURE__ */ new Date(), r = await Mr$1({
			provider: `openai`,
			providerOptions: e.providerOptions,
			schema: ro
		}), i = [], a = e.providerOptions?.openai ?? {};
		for (let e of [
			`include`,
			`languages`,
			`keywords`,
			`prompt`,
			`temperature`,
			`timestampGranularities`
		]) a[e] != null && i.push({
			type: `unsupported`,
			feature: `providerOptions.openai.${e}`,
			details: `OpenAI streaming transcription does not support ${e}.`
		});
		let o = t.capabilities.transcription.streamingDelay === !0;
		!o && r?.streaming?.delay != null && i.push({
			type: `unsupported`,
			feature: `providerOptions.openai.streaming.delay`,
			details: `OpenAI streaming transcription with ${this.modelId} does not support delay.`
		});
		let s = Ve$1(await qr$1(this.config.headers), e.headers), c = co({
			modelId: this.modelId,
			inputAudioFormat: e.inputAudioFormat,
			providerOptions: r,
			supportsDelay: o
		});
		return {
			request: { body: c },
			response: {
				timestamp: n,
				modelId: this.modelId
			},
			stream: so({
				webSocket: this.config.webSocket,
				url: Ke$1(this.config.url({
					path: `/realtime?intent=transcription`,
					modelId: this.modelId
				})),
				headers: s,
				sessionUpdate: c,
				language: r?.language,
				warnings: i,
				audio: e.audio,
				abortSignal: e.abortSignal,
				includeRawChunks: e.includeRawChunks
			})
		};
	}
};
function so({ webSocket: e, url: t, headers: n, sessionUpdate: r, language: i, warnings: a, audio: o, abortSignal: s, includeRawChunks: l }) {
	let u = !1, d = () => {};
	return new ReadableStream({
		start: (f) => {
			let p = lo(n), m, h;
			d = (e) => {
				m == null ? o.cancel().catch(() => {}) : m.cancel().catch(() => {}), h?.close(e);
			};
			let g = (e) => {
				u || (u = !0, d(), f.error(e));
			}, _ = (e, t) => {
				u || (u = !0, t != null && f.enqueue({
					type: `transcript-final`,
					id: t,
					text: e
				}), f.enqueue({
					type: `finish`,
					text: e,
					segments: [],
					language: i
				}), f.close(), d(1e3));
			}, v = async (e) => {
				m = o.getReader();
				try {
					for (;;) {
						let { done: t, value: n } = await m.read();
						if (t || u) break;
						e.send(JSON.stringify({
							type: `input_audio_buffer.append`,
							audio: at$1(n)
						})), await Ye$1(e);
					}
				} finally {
					m.releaseLock(), m = void 0;
				}
				u || e.send(JSON.stringify({ type: `input_audio_buffer.commit` }));
			};
			h = Xe$1({
				url: t,
				protocols: p.protocols,
				headers: p.headers,
				webSocket: e,
				abortSignal: s,
				onAbort: g,
				onProcessingError: g,
				onOpen: (e) => {
					f.enqueue({
						type: `stream-start`,
						warnings: a
					}), e.send(JSON.stringify(r)), v(e).catch(g);
				},
				onMessageText: async (e) => {
					let t = await Ar$1({ text: e });
					if (!t.success) return;
					let n = t.value;
					switch (l && f.enqueue({
						type: `raw`,
						rawValue: n
					}), n.type) {
						case `conversation.item.input_audio_transcription.delta`:
							f.enqueue({
								type: `transcript-delta`,
								id: n.item_id,
								delta: n.delta ?? ``
							});
							break;
						case `conversation.item.input_audio_transcription.completed`:
							_(n.transcript ?? ``, n.item_id);
							break;
						case `error`: g(Error(n.error?.message ?? `OpenAI realtime error`));
					}
				},
				onSocketError: () => {
					g(Error(`OpenAI realtime transcription error`));
				},
				onClose: () => {
					u || (u = !0, d(), f.close());
				}
			});
		},
		cancel: () => {
			u || (u = !0, d());
		}
	});
}
function co({ modelId: e, inputAudioFormat: t, providerOptions: n, supportsDelay: r }) {
	return {
		type: `session.update`,
		session: {
			type: `transcription`,
			audio: { input: {
				format: {
					type: t.type,
					...t.rate == null ? {} : { rate: t.rate }
				},
				transcription: {
					model: e,
					...n?.language == null ? {} : mt(e).requestConfig.transcription.languageField === `languages` ? { languages: [n.language] } : { language: n.language },
					...r && n?.streaming?.delay != null ? { delay: n.streaming.delay } : {}
				},
				turn_detection: null
			} },
			...n?.streaming?.include == null ? {} : { include: n.streaming.include }
		}
	};
}
function lo(e) {
	let t;
	for (let [n, r] of Object.entries(e)) n.toLowerCase() === `authorization` && r != null && (t = r);
	let n = t?.match(/^bearer\s+(.+)$/i)?.[1];
	return n == null ? {
		protocols: [`realtime`],
		headers: e
	} : {
		protocols: [`realtime`, `openai-insecure-api-key.${n}`],
		headers: Object.fromEntries(Object.entries(e).filter(([e]) => e.toLowerCase() !== `authorization`))
	};
}
const uo = br$1(() => Or$1(Fc.object({})));
var fo = class e {
	static [u](e) {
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
	async doStream(e) {
		if (e.targetLanguage == null) throw new T({
			argument: `targetLanguage`,
			message: `targetLanguage is required for translation model '${this.modelId}'.`
		});
		let t = this.config._internal?.currentDate?.() ?? /* @__PURE__ */ new Date();
		await Mr$1({
			provider: `openai`,
			providerOptions: e.providerOptions,
			schema: uo
		});
		let n = [];
		ho(e.inputAudioFormat), e.sourceLanguage != null && n.push({
			type: `unsupported`,
			feature: `sourceLanguage`,
			details: `The OpenAI Realtime translation API auto-detects the source language and does not accept a source language.`
		}), e.outputAudioFormat != null && n.push({
			type: `unsupported`,
			feature: `outputAudioFormat`,
			details: `The OpenAI Realtime translation API always outputs 24kHz 16-bit PCM audio and does not accept an output audio format.`
		});
		let r = Ve$1(await qr$1(this.config.headers), e.headers), i = mo({ targetLanguage: e.targetLanguage });
		return {
			request: { body: i },
			response: {
				timestamp: t,
				modelId: this.modelId
			},
			stream: po({
				webSocket: this.config.webSocket,
				url: Ke$1(this.config.url({
					path: `/realtime/translations?model=${encodeURIComponent(this.modelId)}`,
					modelId: this.modelId
				})),
				headers: r,
				sessionUpdate: i,
				warnings: n,
				audio: e.audio,
				abortSignal: e.abortSignal,
				includeRawChunks: e.includeRawChunks
			})
		};
	}
};
function po({ webSocket: e, url: t, headers: n, sessionUpdate: r, warnings: i, audio: a, abortSignal: o, includeRawChunks: s }) {
	let l = !1, u = () => {};
	return new ReadableStream({
		start: (d) => {
			let f = go(n), p, m, h = ``, g = ``;
			u = (e) => {
				p == null ? a.cancel().catch(() => {}) : p.cancel().catch(() => {}), m?.close(e);
			};
			let _ = (e) => {
				l || (l = !0, u(), d.error(e));
			}, v = () => {
				l || (l = !0, h !== `` && d.enqueue({
					type: `source-transcript-final`,
					text: h
				}), g !== `` && d.enqueue({
					type: `output-text-final`,
					text: g
				}), d.enqueue({
					type: `finish`,
					sourceText: h,
					outputText: g,
					usage: void 0
				}), d.close(), u(1e3));
			}, y = async (e) => {
				p = a.getReader();
				try {
					for (;;) {
						let { done: t, value: n } = await p.read();
						if (t || l) break;
						e.send(JSON.stringify({
							type: `session.input_audio_buffer.append`,
							audio: at$1(n)
						})), await Ye$1(e);
					}
				} finally {
					p.releaseLock(), p = void 0;
				}
				l || e.send(JSON.stringify({ type: `session.close` }));
			};
			m = Xe$1({
				url: t,
				protocols: f.protocols,
				headers: f.headers,
				webSocket: e,
				abortSignal: o,
				onAbort: _,
				onProcessingError: _,
				onOpen: (e) => {
					d.enqueue({
						type: `stream-start`,
						warnings: i
					}), e.send(JSON.stringify(r)), y(e).catch(_);
				},
				onMessageText: async (e) => {
					if (l) return;
					let t = await Ar$1({ text: e });
					if (!t.success) return;
					let n = t.value;
					switch (s && d.enqueue({
						type: `raw`,
						rawValue: n
					}), n.type) {
						case `session.output_audio.delta`:
							n.delta && d.enqueue({
								type: `audio`,
								audio: n.delta
							});
							break;
						case `session.output_transcript.delta`:
							g += n.delta ?? ``, d.enqueue({
								type: `output-text-delta`,
								delta: n.delta ?? ``
							});
							break;
						case `session.input_transcript.delta`:
							h += n.delta ?? ``, d.enqueue({
								type: `source-transcript-delta`,
								delta: n.delta ?? ``
							});
							break;
						case `session.closed`:
							v();
							break;
						case `error`: d.enqueue({
							type: `error`,
							error: Error(n.error?.message ?? `OpenAI realtime error`)
						});
					}
				},
				onSocketError: () => {
					_(Error(`OpenAI realtime translation error`));
				},
				onClose: ({ code: e, reason: t }) => {
					l || _(Error(`OpenAI realtime translation WebSocket closed unexpectedly before finishing (code ${e ?? `unknown`}${t ? `, reason: ${t}` : ``}).`));
				}
			});
		},
		cancel: () => {
			l || (l = !0, u());
		}
	});
}
function mo({ targetLanguage: e }) {
	return {
		type: `session.update`,
		session: { audio: {
			input: {
				transcription: { model: `gpt-realtime-whisper` },
				noise_reduction: null
			},
			output: { language: e }
		} }
	};
}
function ho(e) {
	if (e.type !== `audio/pcm` || e.rate != null && e.rate !== 24e3) throw new T({
		argument: `inputAudioFormat`,
		message: `The OpenAI Realtime translation API only supports 24kHz 16-bit PCM input audio.`
	});
}
function go(e) {
	let t;
	for (let [n, r] of Object.entries(e)) n.toLowerCase() === `authorization` && r != null && (t = r);
	let n = t?.match(/^bearer\s+(.+)$/i)?.[1];
	return n == null ? {
		protocols: [`realtime`],
		headers: e
	} : {
		protocols: [`realtime`, `openai-insecure-api-key.${n}`],
		headers: Object.fromEntries(Object.entries(e).filter(([e]) => e.toLowerCase() !== `authorization`))
	};
}
const _o = br$1(() => Or$1(Fc.object({
	id: Fc.string(),
	name: Fc.string().nullish(),
	description: Fc.string().nullish(),
	default_version: Fc.string().nullish(),
	latest_version: Fc.string().nullish(),
	created_at: Fc.number(),
	updated_at: Fc.number().nullish()
})));
br$1(() => Or$1(Fc.object({
	id: Fc.string(),
	version: Fc.string().nullish(),
	name: Fc.string().nullish(),
	description: Fc.string().nullish()
})));
var vo = class {
	get provider() {
		return this.config.provider;
	}
	constructor(e) {
		this.config = e, this.specificationVersion = `v4`;
	}
	async uploadSkill(e) {
		let t = [];
		e.displayTitle != null && t.push({
			type: `unsupported`,
			feature: `displayTitle`
		});
		let n = new FormData();
		for (let t of e.files) {
			let e = ot$1(t.data);
			n.append(`files[]`, new Blob([e]), t.path);
		}
		let { value: r } = await Br$1({
			url: this.config.url({ path: `/skills` }),
			headers: Ve$1(await qr$1(this.config.headers)),
			formData: n,
			failedResponseHandler: X,
			successfulResponseHandler: ui$1(_o),
			fetch: this.config.fetch
		});
		return {
			providerReference: { openai: r.id },
			...r.name == null ? {} : { name: r.name },
			...r.description == null ? {} : { description: r.description },
			...r.latest_version == null ? {} : { latestVersion: r.latest_version },
			providerMetadata: { openai: {
				...r.default_version == null ? {} : { defaultVersion: r.default_version },
				...r.created_at == null ? {} : { createdAt: r.created_at },
				...r.updated_at == null ? {} : { updatedAt: r.updated_at }
			} },
			warnings: t
		};
	}
};
function bo(e = {}) {
	let t = Ti$1(wi$1(dn$1({
		settingValue: e.baseURL,
		environmentVariableName: `OPENAI_BASE_URL`
	}))) ?? `https://api.openai.com/v1`, n = e.name ?? `openai`, r = () => Jr$1(e.apiKey, (t) => L({
		Authorization: `Bearer ${un$1({
			apiKey: t,
			environmentVariableName: `OPENAI_API_KEY`,
			description: `OpenAI`
		})}`,
		"OpenAI-Organization": e.organization,
		"OpenAI-Project": e.project,
		...e.headers
	}, `ai-sdk-openai/4.0.117`)), i = (i) => new Ut(i, {
		provider: `${n}.chat`,
		url: ({ path: e }) => `${t}${e}`,
		headers: r,
		fetch: e.fetch
	}), o = (i) => new Zt(i, {
		provider: `${n}.completion`,
		url: ({ path: e }) => `${t}${e}`,
		headers: r,
		fetch: e.fetch
	}), s = (i) => new tn(i, {
		provider: `${n}.embedding`,
		url: ({ path: e }) => `${t}${e}`,
		headers: r,
		fetch: e.fetch
	}), c = (i) => new hn(i, {
		provider: `${n}.image`,
		url: ({ path: e }) => `${t}${e}`,
		headers: r,
		fetch: e.fetch
	}), l = (i) => new oo(i, {
		provider: `${n}.transcription`,
		url: ({ path: e }) => `${t}${e}`,
		headers: r,
		fetch: e.fetch,
		webSocket: e.webSocket
	}), u = (i) => new fo(i, {
		provider: `${n}.speech-translation`,
		url: ({ path: e }) => `${t}${e}`,
		headers: r,
		fetch: e.fetch,
		webSocket: e.webSocket
	}), d = (i) => new eo(i, {
		provider: `${n}.speech`,
		url: ({ path: e }) => `${t}${e}`,
		headers: r,
		fetch: e.fetch
	}), f = () => new on({
		provider: `${n}.files`,
		baseURL: t,
		headers: r,
		fetch: e.fetch
	}), p = () => new vo({
		provider: `${n}.skills`,
		url: ({ path: e }) => `${t}${e}`,
		headers: r,
		fetch: e.fetch
	}), m = (e) => {
		if (new.target) throw Error(`The OpenAI model function cannot be called with the new keyword.`);
		return h(e);
	}, h = (i) => new Pi(i, {
		provider: `${n}.responses`,
		baseURL: t,
		url: ({ path: e }) => `${t}${e}`,
		headers: r,
		fetch: e.fetch,
		fileIdPrefixes: [`file-`]
	}), g = () => new pa({
		provider: `${n}.batch`,
		maxLineBytes: e.batchResultDownloads?.maxLineBytes,
		config: {
			provider: `${n}.responses`,
			baseURL: t,
			url: ({ path: e }) => `${t}${e}`,
			headers: r,
			fetch: e.fetch,
			fileIdPrefixes: [`file-`]
		}
	}), _ = function(e) {
		return m(e);
	};
	return _.specificationVersion = `v4`, _.languageModel = m, _.chat = i, _.completion = o, _.responses = h, _.decisionModel = (i) => new Ne(i, {
		baseURL: t,
		url: ({ path: e }) => `${t}${e}`,
		headers: r,
		fetch: e.fetch,
		provider: `${n}.decision`
	}), _.evaluationModel = _.decisionModel, _.extractionModel = (e) => new ze$1({
		model: m(e),
		provider: `${n}.extraction`
	}), _.embedding = s, _.embeddingModel = s, _.textEmbedding = s, _.textEmbeddingModel = s, _.image = c, _.imageModel = c, _.transcription = l, _.transcriptionModel = l, _.translation = u, _.speechTranslationModel = u, _.speech = d, _.speechModel = d, _.files = f, _.skills = p, _.experimental_batch = g, _.experimental_realtime = Za({
		provider: n,
		baseURL: t,
		headers: r,
		fetch: e.fetch
	}), _.tools = kr, _;
}
const xo = bo();
export { Ba, Ja, bo, fo, xo };
