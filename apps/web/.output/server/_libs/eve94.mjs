import { Fc } from "./eve21.mjs";
import { mountIdSchema } from "./eve91.mjs";
import "./eve23.mjs";
import { WEB_SEARCH_FALLBACK_PROVIDERS, WEB_SEARCH_PROVIDERS, discoverDiagnosticsSummarySchema } from "./eve92.mjs";
import { AGENT_WORKFLOW_RETENTION_VALUES, ANTHROPIC_PROMPT_CACHE_TTLS } from "./eve37.mjs";
import { jsonObjectSchema } from "./eve93.mjs";
const moduleSourceRefFields = {
	exportName: Fc.string().optional(),
	logicalPath: Fc.string(),
	sourceId: Fc.string(),
	sourceKind: Fc.literal(`module`)
};
const agentSourceOwnerSchema = Fc.discriminatedUnion(`kind`, [
	Fc.object({ kind: Fc.literal(`application`) }).strict(),
	Fc.object({
		feature: Fc.string().min(1),
		kind: Fc.literal(`framework`)
	}).strict(),
	Fc.object({
		kind: Fc.literal(`extension`),
		mountId: mountIdSchema,
		namespace: Fc.string().min(1),
		packageName: Fc.string().min(1)
	}).strict()
]);
const moduleSourceRefSchema = Fc.object(moduleSourceRefFields).strict();
const filesystemModuleBackingSchema = Fc.object({
	extensionScope: Fc.object({
		namespace: Fc.string(),
		sourceRoot: Fc.string()
	}).strict().optional(),
	externalDependencies: Fc.array(Fc.string()).readonly(),
	kind: Fc.literal(`filesystem`),
	mountId: Fc.string().optional(),
	sourcePath: Fc.string()
}).strict();
const programmaticModuleBackingSchema = Fc.object({
	kind: Fc.literal(`programmatic`),
	moduleId: Fc.string(),
	mountId: Fc.string().optional(),
	registryId: Fc.string(),
	revision: Fc.string(),
	semanticRevision: Fc.string().optional()
}).strict();
const resourceSourceBackingSchema = Fc.object({
	kind: Fc.literal(`resource`),
	sourcePath: Fc.string()
}).strict();
const agentModuleBackingSchema = Fc.discriminatedUnion(`kind`, [filesystemModuleBackingSchema, programmaticModuleBackingSchema]);
const compiledModuleBindingSchema = Fc.object({
	backing: agentModuleBackingSchema,
	logicalPath: Fc.string(),
	owner: agentSourceOwnerSchema,
	usage: Fc.object({
		compile: Fc.boolean(),
		runtimeEntry: Fc.boolean()
	}).strict()
}).strict();
const agentSourceDescriptorSchema = Fc.object({
	backing: Fc.discriminatedUnion(`kind`, [
		filesystemModuleBackingSchema,
		programmaticModuleBackingSchema,
		resourceSourceBackingSchema
	]),
	form: Fc.enum([`derived`, `direct`]),
	layer: Fc.enum([
		`framework-default`,
		`extension-package`,
		`extension-override`,
		`application`
	]),
	logicalPath: Fc.string(),
	owner: agentSourceOwnerSchema,
	sourceId: Fc.string()
}).strict();
const agentSourceCompositionSchema = Fc.object({ entries: Fc.array(Fc.discriminatedUnion(`kind`, [Fc.object({
	kind: Fc.literal(`shadowed`),
	source: agentSourceDescriptorSchema,
	winnerSourceId: Fc.string()
}).strict(), Fc.object({
	kind: Fc.literal(`disabled`),
	source: agentSourceDescriptorSchema
}).strict()])).readonly() }).strict();
const compiledDynamicModelDefinitionSchema = moduleSourceRefSchema;
const channelMethodSchema = Fc.enum([
	`GET`,
	`HEAD`,
	`POST`,
	`PUT`,
	`PATCH`,
	`DELETE`,
	`OPTIONS`,
	`WEBSOCKET`
]);
const compiledChannelCorsSchema = Fc.object({
	allowHeaders: Fc.union([Fc.literal(`*`), Fc.array(Fc.string())]).optional(),
	credentials: Fc.boolean().optional(),
	exposeHeaders: Fc.union([Fc.literal(`*`), Fc.array(Fc.string())]).optional(),
	maxAge: Fc.union([Fc.string(), Fc.literal(!1)]).optional(),
	methods: Fc.union([Fc.literal(`*`), Fc.array(Fc.string())]).optional(),
	origin: Fc.union([
		Fc.literal(`*`),
		Fc.literal(`null`),
		Fc.array(Fc.string())
	]).optional(),
	preflight: Fc.object({ statusCode: Fc.number().int().min(100).max(599).optional() }).strict().optional()
}).strict();
const compiledVercelConnectMetadataSchema = Fc.object({
	connector: Fc.string(),
	requirement: Fc.object({
		method: Fc.string().optional(),
		reference: Fc.string(),
		service: Fc.string(),
		subjectTypes: Fc.array(Fc.enum([`app`, `user`])).readonly()
	}).strict().optional()
}).strict();
const compiledChannelDefinitionSchema = Fc.object({
	...moduleSourceRefFields,
	adapterKind: Fc.string().optional(),
	cors: compiledChannelCorsSchema.optional(),
	kind: Fc.literal(`channel`),
	manifest: jsonObjectSchema.optional(),
	method: channelMethodSchema,
	name: Fc.string(),
	urlPath: Fc.string(),
	vercelConnect: compiledVercelConnectMetadataSchema.optional()
}).strict();
const compiledChannelPreflightDefinitionSchema = Fc.object({
	cors: compiledChannelCorsSchema,
	method: Fc.literal(`OPTIONS`),
	sourceIds: Fc.array(Fc.string()).readonly(),
	urlPath: Fc.string()
}).strict();
const compiledShadowedChannelRouteSchema = Fc.object({
	method: channelMethodSchema,
	source: agentSourceDescriptorSchema,
	urlPath: Fc.string(),
	winnerSourceId: Fc.string()
}).strict();
const compiledChannelRoutePlanSchema = Fc.object({
	effective: Fc.array(compiledChannelDefinitionSchema).readonly(),
	preflight: Fc.array(compiledChannelPreflightDefinitionSchema).readonly(),
	shadowed: Fc.array(compiledShadowedChannelRouteSchema).readonly()
}).strict();
const modelRoutingSchema = Fc.union([Fc.object({
	byok: Fc.string().optional(),
	kind: Fc.literal(`gateway`),
	target: Fc.string()
}).strict(), Fc.object({
	kind: Fc.literal(`external`),
	provider: Fc.string()
}).strict()]);
const compiledRuntimeModelReferenceSchema = Fc.object({
	contextWindowTokens: Fc.number().int().positive().optional(),
	id: Fc.string(),
	maxOutputTokens: Fc.number().int().positive().optional(),
	promptCache: Fc.object({ anthropic: Fc.object({ ttl: Fc.literal(ANTHROPIC_PROMPT_CACHE_TTLS).optional() }).strict().optional() }).strict().optional(),
	providerOptions: Fc.record(Fc.string(), jsonObjectSchema).optional(),
	routing: modelRoutingSchema,
	source: moduleSourceRefSchema.optional(),
	sourceField: Fc.literal(`compaction.model`).optional()
}).strict();
const compiledAgentBuildDefinitionSchema = Fc.object({ externalDependencies: Fc.array(Fc.string()).optional() }).strict();
const compiledAgentWorkflowWorldDefinitionSchema = Fc.string();
const compiledAgentWorkflowDefinitionSchema = Fc.object({
	modelCallsPerStep: Fc.number().int().positive().optional(),
	retention: Fc.literal(AGENT_WORKFLOW_RETENTION_VALUES).optional(),
	world: compiledAgentWorkflowWorldDefinitionSchema.optional()
}).strict();
const compiledAgentCompactionDefinitionSchema = Fc.object({
	model: compiledRuntimeModelReferenceSchema.optional(),
	thresholdPercent: Fc.number().finite().min(0).max(1).optional()
}).strict();
const sessionTimeoutSchema = Fc.union([Fc.number().int().positive(), Fc.literal(!1)]);
const compiledAgentLimitsDefinitionSchema = Fc.object({
	sessionTimeoutMs: sessionTimeoutSchema.optional(),
	sessionUsage: Fc.boolean().optional()
}).strict();
const compiledAgentConfigBaseFields = {
	approval: Fc.boolean().optional(),
	build: compiledAgentBuildDefinitionSchema.optional(),
	compaction: compiledAgentCompactionDefinitionSchema.optional(),
	defaultTools: Fc.boolean().optional(),
	description: Fc.string().optional(),
	experimental: Fc.object({
		compaction: Fc.literal(!0).optional(),
		workflow: compiledAgentWorkflowDefinitionSchema.optional()
	}).strict().optional(),
	limits: compiledAgentLimitsDefinitionSchema.optional(),
	name: Fc.string(),
	reasoning: Fc.enum([
		`provider-default`,
		`none`,
		`minimal`,
		`low`,
		`medium`,
		`high`,
		`xhigh`
	]).optional(),
	source: moduleSourceRefSchema,
	tool: Fc.union([Fc.boolean(), Fc.literal(`deferred`)]).optional()
};
const compiledAgentConfigSchema = Fc.union([Fc.object({
	...compiledAgentConfigBaseFields,
	model: compiledRuntimeModelReferenceSchema
}).strict(), Fc.object({
	...compiledAgentConfigBaseFields,
	dynamicModel: compiledDynamicModelDefinitionSchema
}).strict()]);
const compiledInstructionsBaseFields = {
	content: Fc.string(),
	logicalPath: Fc.string(),
	name: Fc.string(),
	role: Fc.enum([`system`, `user`]),
	sourceId: Fc.string()
};
const compiledInstructionsSchema = Fc.discriminatedUnion(`sourceKind`, [Fc.object({
	...compiledInstructionsBaseFields,
	owner: agentSourceOwnerSchema,
	sourceKind: Fc.literal(`markdown`)
}).strict(), Fc.object({
	...compiledInstructionsBaseFields,
	sourceKind: Fc.literal(`module`)
}).strict()]);
const compiledSkillBaseFields = {
	content: Fc.string(),
	deferred: Fc.boolean().optional(),
	description: Fc.string(),
	license: Fc.string().optional(),
	logicalPath: Fc.string(),
	metadata: Fc.record(Fc.string(), Fc.string()).optional(),
	name: Fc.string(),
	sourceId: Fc.string()
};
const compiledSkillSourceSchema = Fc.discriminatedUnion(`sourceKind`, [
	Fc.object({
		...compiledSkillBaseFields,
		owner: agentSourceOwnerSchema,
		sourceKind: Fc.literal(`markdown`)
	}).strict(),
	Fc.object({
		...compiledSkillBaseFields,
		exportName: Fc.string().optional(),
		sourceKind: Fc.literal(`module`)
	}).strict(),
	Fc.object({
		...compiledSkillBaseFields,
		assetsPath: Fc.string().optional(),
		owner: agentSourceOwnerSchema,
		referencesPath: Fc.string().optional(),
		rootPath: Fc.string(),
		scriptsPath: Fc.string().optional(),
		skillFilePath: Fc.string(),
		skillId: Fc.string(),
		sourceKind: Fc.literal(`skill-package`)
	}).strict()
]);
const compiledScheduleBaseFields = {
	cron: Fc.string(),
	hasRun: Fc.boolean(),
	logicalPath: Fc.string(),
	markdown: Fc.string().optional(),
	name: Fc.string(),
	sourceId: Fc.string(),
	timezone: Fc.string().optional()
};
const compiledScheduleDefinitionSchema = Fc.discriminatedUnion(`sourceKind`, [Fc.object({
	...compiledScheduleBaseFields,
	owner: agentSourceOwnerSchema,
	sourceKind: Fc.literal(`markdown`)
}).strict(), Fc.object({
	...compiledScheduleBaseFields,
	sourceKind: Fc.literal(`module`)
}).strict()]);
const compiledScheduleCollectionDefinitionSchema = Fc.object({
	application: Fc.string(),
	description: Fc.string().optional(),
	logicalPath: Fc.string(),
	name: Fc.string(),
	namedScope: Fc.object({
		definition: Fc.string(),
		name: Fc.string()
	}).strict().optional(),
	providerKind: Fc.string(),
	sourceId: Fc.string(),
	sourceKind: Fc.literal(`module`),
	tools: Fc.union([Fc.boolean(), Fc.literal(`deferred`)]).optional()
}).strict();
const compiledSandboxDefinitionSchema = Fc.object({
	...moduleSourceRefFields,
	environmentExportName: Fc.string().optional(),
	inheritsParent: Fc.boolean().optional(),
	providerName: Fc.string().optional(),
	revisionHash: Fc.string()
}).strict();
const compiledSandboxWorkspaceSchema = Fc.object({
	logicalPath: Fc.string(),
	rootEntries: Fc.array(Fc.string()).readonly(),
	sourceId: Fc.string(),
	sourcePath: Fc.string()
}).strict();
const compiledWorkspaceResourceRootSchema = Fc.object({
	contentHash: Fc.string().optional(),
	logicalPath: Fc.string(),
	rootEntries: Fc.array(Fc.string()).readonly()
}).strict();
const compiledConnectionDefinitionSchema = Fc.object({
	...moduleSourceRefFields,
	connectionName: Fc.string(),
	description: Fc.string(),
	experimental_events: Fc.literal(!0).optional(),
	protocol: Fc.enum([`mcp`, `openapi`]).default(`mcp`),
	url: Fc.string(),
	vercelConnect: compiledVercelConnectMetadataSchema.optional()
}).strict();
const compiledToolBehaviorSchema = Fc.object({
	availability: Fc.array(Fc.literal(`root-session`)).readonly(),
	handling: Fc.discriminatedUnion(`kind`, [
		Fc.object({
			action: Fc.literal(`self-agent`),
			kind: Fc.literal(`dispatch`)
		}).strict(),
		Fc.object({
			fallback: Fc.enum(WEB_SEARCH_FALLBACK_PROVIDERS).optional(),
			kind: Fc.literal(`provider-tool`),
			provider: Fc.enum(WEB_SEARCH_PROVIDERS)
		}).strict(),
		Fc.object({
			entryPoint: Fc.enum([
				`execute`,
				`task`,
				`serve`
			]),
			kind: Fc.literal(`workflow-tool`),
			workflowId: Fc.string()
		}).strict()
	]).optional(),
	shape: Fc.object({ suspend: Fc.enum([`none`, `workflow`]) }).strict().optional()
}).strict();
const compiledToolDefinitionSchema = Fc.object({
	...moduleSourceRefFields,
	availableInSubagents: Fc.boolean().optional(),
	behavior: compiledToolBehaviorSchema.optional(),
	deferred: Fc.boolean().optional(),
	description: Fc.string(),
	hasExecute: Fc.boolean(),
	hasModelOutputProjection: Fc.boolean(),
	inputSchema: jsonObjectSchema.nullable(),
	modelInputSchema: jsonObjectSchema.optional(),
	name: Fc.string(),
	outputSchema: jsonObjectSchema.optional(),
	requiresApproval: Fc.boolean(),
	workflowProgram: Fc.object({
		maxSubagents: Fc.number().int().positive(),
		tools: Fc.literal(!0).optional()
	}).strict().optional()
}).strict();
const compiledDefinitionSchema = Fc.object({
	...moduleSourceRefFields,
	description: Fc.string().optional(),
	eventNames: Fc.array(Fc.string()).readonly().optional(),
	extensionNamespace: Fc.string().optional(),
	kind: Fc.enum([
		`connection`,
		`hook`,
		`instructions`,
		`memory`,
		`skill`,
		`tool`
	]),
	slug: Fc.string()
}).strict();
const compiledExtensionMountSchema = Fc.object({
	externalDependencies: Fc.array(Fc.string()).readonly(),
	mountId: mountIdSchema,
	mountLogicalPath: Fc.string(),
	mountSourceId: Fc.string(),
	mountSourcePath: Fc.string(),
	namespace: Fc.string(),
	packageName: Fc.string(),
	programmaticImport: Fc.object({
		config: jsonObjectSchema,
		entryPath: Fc.string(),
		specifier: Fc.string()
	}).strict().optional(),
	sourceRoot: Fc.string(),
	specifier: Fc.string()
}).strict();
const compiledSubagentNodeBaseFields = {
	...moduleSourceRefFields,
	backing: resourceSourceBackingSchema,
	entryPath: Fc.string(),
	name: Fc.string(),
	nodeId: Fc.string(),
	owner: agentSourceOwnerSchema,
	parentNodeId: Fc.string(),
	rootPath: Fc.string()
};
const compiledRemoteAgentNodeSchema = Fc.object({
	...compiledSubagentNodeBaseFields,
	binding: compiledModuleBindingSchema,
	description: Fc.string(),
	path: Fc.string(),
	tool: Fc.union([Fc.boolean(), Fc.literal(`deferred`)]).optional(),
	url: Fc.string().optional()
}).strict();
const compiledAgentResourceFields = {
	agentRoot: Fc.string(),
	appRoot: Fc.string(),
	bindings: Fc.record(Fc.string(), compiledModuleBindingSchema),
	channelRoutes: compiledChannelRoutePlanSchema,
	connections: Fc.array(compiledConnectionDefinitionSchema),
	definitions: Fc.array(compiledDefinitionSchema),
	diagnosticsSummary: discoverDiagnosticsSummarySchema,
	extensionMounts: Fc.array(compiledExtensionMountSchema).default([]),
	instructions: Fc.array(compiledInstructionsSchema).readonly().default([]),
	remoteAgents: Fc.array(compiledRemoteAgentNodeSchema),
	sandbox: compiledSandboxDefinitionSchema,
	sandboxWorkspaces: Fc.array(compiledSandboxWorkspaceSchema),
	scheduleCollections: Fc.array(compiledScheduleCollectionDefinitionSchema).default([]),
	schedules: Fc.array(compiledScheduleDefinitionSchema),
	skills: Fc.array(compiledSkillSourceSchema).readonly(),
	sourceComposition: agentSourceCompositionSchema,
	tools: Fc.array(compiledToolDefinitionSchema),
	workspaceResourceRoot: compiledWorkspaceResourceRootSchema
};
const compiledAgentResourcesSchema = Fc.object(compiledAgentResourceFields).strict();
const compiledAgentNodeManifestSchema = Fc.object({
	...compiledAgentResourceFields,
	config: compiledAgentConfigSchema
}).strict();
const compiledDynamicSubagentDefinitionSchema = moduleSourceRefSchema;
const compiledSubagentNodeSchema = Fc.union([Fc.object({
	...compiledSubagentNodeBaseFields,
	agent: compiledAgentNodeManifestSchema,
	description: Fc.string()
}).strict(), Fc.object({
	...compiledSubagentNodeBaseFields,
	agent: compiledAgentResourcesSchema,
	configResolver: compiledDynamicSubagentDefinitionSchema
}).strict()]);
const compiledAgentManifestSchema = Fc.object({
	...compiledAgentResourceFields,
	config: compiledAgentConfigSchema,
	kind: Fc.literal("eve-agent-compiled-manifest"),
	subagents: Fc.array(compiledSubagentNodeSchema),
	version: Fc.literal(57)
}).strict();
export { agentModuleBackingSchema, agentSourceCompositionSchema, agentSourceDescriptorSchema, agentSourceOwnerSchema, channelMethodSchema, compiledAgentBuildDefinitionSchema, compiledAgentCompactionDefinitionSchema, compiledAgentConfigBaseFields, compiledAgentConfigSchema, compiledAgentLimitsDefinitionSchema, compiledAgentManifestSchema, compiledAgentNodeManifestSchema, compiledAgentResourceFields, compiledAgentResourcesSchema, compiledAgentWorkflowDefinitionSchema, compiledAgentWorkflowWorldDefinitionSchema, compiledChannelCorsSchema, compiledChannelDefinitionSchema, compiledChannelPreflightDefinitionSchema, compiledChannelRoutePlanSchema, compiledConnectionDefinitionSchema, compiledDefinitionSchema, compiledDynamicModelDefinitionSchema, compiledDynamicSubagentDefinitionSchema, compiledExtensionMountSchema, compiledInstructionsBaseFields, compiledInstructionsSchema, compiledModuleBindingSchema, compiledRemoteAgentNodeSchema, compiledRuntimeModelReferenceSchema, compiledSandboxDefinitionSchema, compiledSandboxWorkspaceSchema, compiledScheduleBaseFields, compiledScheduleCollectionDefinitionSchema, compiledScheduleDefinitionSchema, compiledShadowedChannelRouteSchema, compiledSkillBaseFields, compiledSkillSourceSchema, compiledSubagentNodeBaseFields, compiledSubagentNodeSchema, compiledToolBehaviorSchema, compiledToolDefinitionSchema, compiledVercelConnectMetadataSchema, compiledWorkspaceResourceRootSchema, filesystemModuleBackingSchema, modelRoutingSchema, moduleSourceRefSchema, programmaticModuleBackingSchema, resourceSourceBackingSchema, sessionTimeoutSchema };
