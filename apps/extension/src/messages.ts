import { WAITS } from "@repo/contract/rpc/call-outcome";
import { browser } from "wxt/browser";
import { z } from "zod";

const SHOT_AREAS = ["visible", "full"] as const;

export type ShotArea = (typeof SHOT_AREAS)[number];

const tabIdSchema = z.number().int();

const subjectSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("page"),
    tabId: tabIdSchema,
    title: z.string(),
    url: z.string(),
  }),
  z.strictObject({
    kind: z.literal("address"),
    tabId: tabIdSchema,
    title: z.string(),
    url: z.string(),
  }),
  z.strictObject({
    dataUrl: z.string().startsWith("data:"),
    kind: z.literal("picture"),
    name: z.string().min(1),
    tabId: tabIdSchema,
    title: z.string(),
  }),
]);

export type Subject = z.infer<typeof subjectSchema>;

export const filingSchema = z.strictObject({
  note: z.string(),
  parentId: z.string().min(1).nullable(),
  tags: z.array(z.string().min(1)).readonly(),
});

export type Filing = z.infer<typeof filingSchema>;

export const UNFILED: Filing = { note: "", parentId: null, tags: [] };

const prefsSchema = z.strictObject({
  askFirst: z.boolean(),
  folderId: z.string().min(1).nullable(),
});

export type Prefs = z.infer<typeof prefsSchema>;

export const extensionRequestSchema = z.discriminatedUnion("type", [
  z.strictObject({ tabId: tabIdSchema, type: z.literal("save") }),
  z.strictObject({ filing: filingSchema, subject: subjectSchema, type: z.literal("file") }),
  z.strictObject({ area: z.enum(SHOT_AREAS), tabId: tabIdSchema, type: z.literal("shoot") }),
  z.strictObject({ tabId: tabIdSchema, type: z.literal("selectArea") }),
  z.strictObject({ type: z.literal("held") }),
  z.strictObject({ type: z.literal("outline") }),
  z.strictObject({ subject: subjectSchema, type: z.literal("suggest") }),
  z.strictObject({ type: z.literal("prefs") }),
  z.strictObject({ prefs: prefsSchema, type: z.literal("setPrefs") }),
  z.strictObject({ type: z.literal("status") }),
  z.strictObject({ type: z.literal("saves") }),
  z.strictObject({ opId: z.string().min(1), type: z.literal("retry") }),
  z.strictObject({ opId: z.string().min(1), type: z.literal("discard") }),
]);

export type ExtensionRequest = z.infer<typeof extensionRequestSchema>;

export const OUTCOME_REASONS = [
  "not-connected",
  "signed-out",
  "unsupported-page",
  "update-extension",
  "too-large",
  "needs-connection",
  "no-capture",
  "failed",
] as const;

export type OutcomeReason = (typeof OUTCOME_REASONS)[number];

const outcomeSchema = z.discriminatedUnion("kind", [
  z.object({ created: z.boolean(), kind: z.literal("saved"), title: z.string() }),
  z.object({ kind: z.literal("queued"), waitsFor: z.enum(WAITS) }),
  z.discriminatedUnion("reason", [
    z.object({ kind: z.literal("refused"), reason: z.enum(OUTCOME_REASONS) }),
    z.object({ kind: z.literal("refused"), message: z.string(), reason: z.literal("library") }),
  ]),
]);

export type Outcome = z.infer<typeof outcomeSchema>;

const statusSchema = z.object({
  account: z.object({ email: z.string(), libraryUrl: z.string() }).nullable(),
  signInUrl: z.string(),
});

export type Status = z.infer<typeof statusSchema>;

const refusedSaveSchema = z.object({ message: z.string(), name: z.string(), opId: z.string() });

export type RefusedSave = z.infer<typeof refusedSaveSchema>;

const heldSavesSchema = z.object({
  refused: z.array(refusedSaveSchema).readonly(),
  waiting: z.number().int().nonnegative(),
});

export type HeldSaves = z.infer<typeof heldSavesSchema>;

const shotSchema = z.union([
  z.object({ kind: z.literal("shot"), subject: subjectSchema }),
  z.object({ kind: z.literal("refused"), reason: z.enum(OUTCOME_REASONS) }),
]);

export type Shot = z.infer<typeof shotSchema>;

const selectingSchema = z.object({ kind: z.literal("selecting") });

const heldSchema = z.object({ held: subjectSchema.nullable() });

type Held = z.infer<typeof heldSchema>;

const outlineSchema = z.object({
  containers: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(["folder", "list"]),
      parentId: z.string().nullable(),
      title: z.string(),
    }),
  ),
  tags: z.array(z.string()),
});

export type Outline = z.infer<typeof outlineSchema>;

const suggestionSchema = z.object({
  parentId: z.string().min(1).nullable(),
  tags: z.array(z.string().min(1)),
});

export type Suggestion = z.infer<typeof suggestionSchema>;

export const NO_SUGGESTION: Suggestion = { parentId: null, tags: [] };

export type WorkerAnswer =
  | Outcome
  | Status
  | HeldSaves
  | Shot
  | z.infer<typeof selectingSchema>
  | Held
  | Outline
  | Suggestion
  | Prefs;

const SAVE_FAILED: Outcome = { kind: "refused", reason: "failed" };

const SHOT_FAILED: Shot = { kind: "refused", reason: "failed" };

export const DEFAULT_PREFS: Prefs = { askFirst: true, folderId: null };

const answerTo = async <T, U>(request: ExtensionRequest, schema: z.ZodType<T>, unread: U) => {
  try {
    const answer: unknown = await browser.runtime.sendMessage(request);
    const parsed = schema.safeParse(answer);

    return parsed.success ? parsed.data : unread;
  } catch {
    return unread;
  }
};

export interface WorkerAsks {
  readonly save: (tabId: number) => Promise<Outcome>;
  readonly file: (subject: Subject, filing: Filing) => Promise<Outcome>;
  readonly shoot: (tabId: number, area: ShotArea) => Promise<Shot>;
  readonly selectArea: (tabId: number) => Promise<boolean>;
  readonly held: () => Promise<Subject | null>;
  readonly outline: () => Promise<Outline | null>;
  readonly suggest: (subject: Subject) => Promise<Suggestion>;
  readonly prefs: () => Promise<Prefs>;
  readonly setPrefs: (prefs: Prefs) => Promise<Prefs>;
  readonly status: () => Promise<Status | null>;
  readonly saves: () => Promise<HeldSaves | null>;
  readonly retry: (opId: string) => Promise<HeldSaves | null>;
  readonly discard: (opId: string) => Promise<HeldSaves | null>;
}

export const askWorker: WorkerAsks = {
  discard: async (opId) => await answerTo({ opId, type: "discard" }, heldSavesSchema, null),
  file: async (subject, filing) =>
    await answerTo({ filing, subject, type: "file" }, outcomeSchema, SAVE_FAILED),
  held: async () => {
    const answer = await answerTo({ type: "held" }, heldSchema, { held: null });

    return answer.held;
  },
  outline: async () => await answerTo({ type: "outline" }, outlineSchema, null),
  prefs: async () => await answerTo({ type: "prefs" }, prefsSchema, DEFAULT_PREFS),
  retry: async (opId) => await answerTo({ opId, type: "retry" }, heldSavesSchema, null),
  save: async (tabId) => await answerTo({ tabId, type: "save" }, outcomeSchema, SAVE_FAILED),
  saves: async () => await answerTo({ type: "saves" }, heldSavesSchema, null),
  selectArea: async (tabId) =>
    (await answerTo({ tabId, type: "selectArea" }, selectingSchema, null)) !== null,
  setPrefs: async (prefs) => await answerTo({ prefs, type: "setPrefs" }, prefsSchema, prefs),
  shoot: async (tabId, area) =>
    await answerTo({ area, tabId, type: "shoot" }, shotSchema, SHOT_FAILED),
  status: async () => await answerTo({ type: "status" }, statusSchema, null),
  suggest: async (subject) =>
    await answerTo({ subject, type: "suggest" }, suggestionSchema, NO_SUGGESTION),
};
