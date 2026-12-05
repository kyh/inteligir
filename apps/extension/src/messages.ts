import { WAITS } from "@repo/contract/rpc/call-outcome";
import { browser } from "wxt/browser";
import { z } from "zod";

const SHOT_AREAS = ["visible", "full"] as const;

export type ShotArea = (typeof SHOT_AREAS)[number];

const PICTURE_SOURCES = [...SHOT_AREAS, "area", "image"] as const;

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
    source: z.enum(PICTURE_SOURCES),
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

export interface Handed {
  readonly subject: Subject;
  readonly draft: Filing | null;
}

export const prefsSchema = z.strictObject({
  askFirst: z.boolean(),
  folderId: z.string().min(1).nullable(),
});

export type Prefs = z.infer<typeof prefsSchema>;

export type PrefsPatch = Partial<Prefs>;

export const DEFAULT_PREFS: Prefs = { askFirst: true, folderId: null };

const OUTCOME_REASONS = [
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
  z.discriminatedUnion("created", [
    z.object({ created: z.literal(true), kind: z.literal("saved"), title: z.string() }),
    z.object({
      created: z.literal(false),
      filingMissed: z.boolean(),
      kind: z.literal("saved"),
      title: z.string(),
    }),
  ]),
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

const leadSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("said"),
    outcome: outcomeSchema,
    tabId: tabIdSchema.nullable(),
  }),
  z.strictObject({
    draft: filingSchema.nullable(),
    kind: z.literal("card"),
    outline: outlineSchema,
    page: subjectSchema.nullable(),
    subject: subjectSchema,
  }),
]);

export type Lead = z.infer<typeof leadSchema>;

const openingSchema = z.strictObject({
  held: heldSavesSchema,
  lead: leadSchema,
  prefs: prefsSchema,
  status: statusSchema.nullable(),
});

export type Opening = z.infer<typeof openingSchema>;

const suggestionSchema = z.object({
  parentId: z.string().min(1).nullable(),
  tags: z.array(z.string().min(1)),
});

export type Suggestion = z.infer<typeof suggestionSchema>;

export const NO_SUGGESTION: Suggestion = { parentId: null, tags: [] };

const SAVE_FAILED: Outcome = { kind: "refused", reason: "failed" };

const SHOT_FAILED: Shot = { kind: "refused", reason: "failed" };

const OPENING_FAILED: Opening = {
  held: { refused: [], waiting: 0 },
  lead: { kind: "said", outcome: SAVE_FAILED, tabId: null },
  prefs: DEFAULT_PREFS,
  status: null,
};

const NO_INPUT = z.strictObject({});

const opIdSchema = z.strictObject({ opId: z.string().min(1) });

const askOf = <I extends z.ZodType, O extends z.ZodType, const U extends z.output<O> | null>(
  input: I,
  output: O,
  unread: U,
) => ({ input, output, unread });

const PROTOCOL = {
  discard: askOf(opIdSchema, heldSavesSchema, null),
  file: askOf(
    z.strictObject({ filing: filingSchema, subject: subjectSchema }),
    outcomeSchema,
    SAVE_FAILED,
  ),
  fileShot: askOf(
    z.strictObject({ area: z.enum(SHOT_AREAS), tabId: tabIdSchema }),
    outcomeSchema,
    SAVE_FAILED,
  ),
  open: askOf(z.strictObject({ tabId: tabIdSchema.nullable() }), openingSchema, OPENING_FAILED),
  retry: askOf(opIdSchema, heldSavesSchema, null),
  selectArea: askOf(
    z.strictObject({ draft: filingSchema.nullable(), tabId: tabIdSchema }),
    selectingSchema,
    null,
  ),
  setPrefs: askOf(prefsSchema.partial(), prefsSchema, null),
  shoot: askOf(
    z.strictObject({ area: z.enum(SHOT_AREAS), tabId: tabIdSchema }),
    shotSchema,
    SHOT_FAILED,
  ),
  status: askOf(NO_INPUT, statusSchema, null),
  suggest: askOf(z.strictObject({ subject: subjectSchema }), suggestionSchema, NO_SUGGESTION),
};

type Protocol = typeof PROTOCOL;

type AskType = keyof Protocol;

type InputOf<K extends AskType> = z.output<Protocol[K]["input"]>;

type OutputOf<K extends AskType> = z.output<Protocol[K]["output"]>;

type UnreadOf<K extends AskType> = Protocol[K]["unread"];

type Asks = {
  readonly [K in AskType]: {
    readonly input: z.ZodType<InputOf<K>>;
    readonly output: z.ZodType<OutputOf<K>>;
    readonly unread: UnreadOf<K>;
  };
};

const ASKS: Asks = PROTOCOL;

export type WorkerHandlers = {
  readonly [K in AskType]: (input: InputOf<K>) => Promise<OutputOf<K>>;
};

const isAskType = (type: string): type is AskType => Object.hasOwn(PROTOCOL, type);

export const wireRequestSchema = z.strictObject({ input: z.unknown(), type: z.string() });

export type WireRequest = z.infer<typeof wireRequestSchema>;

const answering = <K extends AskType>(handlers: WorkerHandlers, type: K, request: WireRequest) => {
  const parsed = ASKS[type].input.safeParse(request.input);

  return parsed.success ? async () => await handlers[type](parsed.data) : null;
};

export const answererOf = (handlers: WorkerHandlers, request: WireRequest) =>
  isAskType(request.type) ? answering(handlers, request.type, request) : null;

const replySchema = z.discriminatedUnion("kind", [
  z.strictObject({ answer: z.unknown(), kind: z.literal("answered") }),
  z.strictObject({ kind: z.literal("failed") }),
]);

export type Reply = z.infer<typeof replySchema>;

type InputArgs<K extends AskType> =
  Record<string, never> extends InputOf<K> ? [input?: InputOf<K>] : [input: InputOf<K>];

export const askWorker = async <K extends AskType>(type: K, ...[input]: InputArgs<K>) => {
  const { output, unread } = ASKS[type];

  try {
    const reply = replySchema.safeParse(
      await browser.runtime.sendMessage({ input: input ?? {}, type } satisfies WireRequest),
    );

    if (!reply.success || reply.data.kind === "failed") {
      return unread;
    }

    const answer = output.safeParse(reply.data.answer);

    return answer.success ? answer.data : unread;
  } catch {
    return unread;
  }
};

export type AskWorker = typeof askWorker;
