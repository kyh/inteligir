import { Fc } from "./eve21.mjs";
const discoverDiagnosticSeveritySchema = Fc.union([Fc.literal(`error`), Fc.literal(`warning`)]);
Fc.object({
	code: Fc.string(),
	message: Fc.string(),
	severity: discoverDiagnosticSeveritySchema,
	sourcePath: Fc.string()
}).strict();
const discoverDiagnosticsSummarySchema = Fc.object({
	errors: Fc.number().finite(),
	warnings: Fc.number().finite()
}).strict();
const WEB_SEARCH_FALLBACK_PROVIDERS = [
	`exa`,
	`parallel`,
	`browserbase`,
	`tako`
];
const WEB_SEARCH_PROVIDERS = [...WEB_SEARCH_FALLBACK_PROVIDERS, `native`];
export { WEB_SEARCH_FALLBACK_PROVIDERS, WEB_SEARCH_PROVIDERS, discoverDiagnosticsSummarySchema };
