import { agentEventSchema } from "@repo/contract/library/agent-events";
import type { AgentEvent, TurnEndReason } from "@repo/contract/library/agent-events";
import {
  isLibraryToolName,
  isWebToolName,
  LIBRARY_TOOLS,
} from "@repo/contract/library/agent-tools";
import type { LibraryToolName, WebToolName } from "@repo/contract/library/agent-tools";
import type { THREAD_STATUSES, threadEventRowSchema } from "@repo/contract/library/library-wire";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import { z } from "zod";
import {
  AGENT_UNAVAILABLE_TEXT,
  AgentBudgetError,
  AgentUnavailableError,
  agentUnavailableSchema,
  isOrpcError,
} from "@repo/contract/rpc/v1-errors";

type ThreadEventRow = z.infer<typeof threadEventRowSchema>;

export type ThreadStatus = (typeof THREAD_STATUSES)[number];

const STATUS_WORDS = {
  idle: "",
  running: "Working…",
} satisfies Record<ThreadStatus, string>;

export const statusWords = (status: ThreadStatus) => STATUS_WORDS[status];

export interface ThreadEntry {
  readonly eventId: string;
  readonly at: number;
  readonly event: AgentEvent;
}

const entriesOf = (rows: readonly ThreadEventRow[]) =>
  rows.flatMap((row) => {
    const parsed = agentEventSchema.safeParse(row.event);

    return parsed.success ? [{ at: row.at, event: parsed.data, eventId: row.eventId }] : [];
  });

const TOOL_WORDS = {
  check_feed: "Checked a feed",
  create_folder: "Made a folder",
  create_note: "Wrote a note",
  delete_items: "Moved items to Deleted",
  delete_routine: "Deleted a routine",
  delete_view: "Deleted a saved view",
  edit_item: "Edited an item",
  find_related: "Looked for related items",
  follow_feed: "Followed a feed",
  list_feeds: "Read the followed feeds",
  list_items: "Looked through the library",
  list_routines: "Read the routines",
  list_tags_and_folders: "Read the folders and tags",
  organize_items: "Filed items",
  pause_routine: "Paused or resumed a routine",
  purge_items: "Deleted items forever",
  refresh_item: "Read an item again",
  restore_items: "Restored items",
  save_view: "Saved a view",
  set_filing_rules: "Changed the filing rules",
  set_list: "Changed a list's properties",
  rename_tag: "Renamed a tag",
  delete_tag: "Deleted a tag",
  read_item: "Read an item",
  save_link: "Saved a link",
  save_links: "Saved links",
  save_routine: "Saved a routine",
  search_library: "Searched the library",
  unfollow_feed: "Unfollowed a feed",
  web_fetch: "Read a page",
  web_search: "Searched the web",
} satisfies Record<LibraryToolName | WebToolName, string>;

const toolWords = (name: string) =>
  isLibraryToolName(name) || isWebToolName(name) ? TOOL_WORDS[name] : "Used the library";

const readsOnly = (name: string) =>
  isWebToolName(name) || (isLibraryToolName(name) && LIBRARY_TOOLS[name] === "read");

const ENDINGS = {
  allowance: "The agent has used today’s allowance.",
  budget: "The agent has used today’s allowance.",
  cancelled: "Stopped.",
  done: "",
  failed: "The agent ran into a problem and stopped.",
  steps: "Stopped: the agent did as much as one turn may. Ask it to go on.",
  unavailable: "The agent couldn't be reached, so nothing was done.",
} satisfies Record<TurnEndReason, string>;

export const endingWords = (reason: TurnEndReason) => ENDINGS[reason];

export const EMPTY_WORDS = "Ask the agent to file, tag, find or summarize what you have saved.";

const workWords = (steps: number) => {
  if (steps === 0) {
    return "Thought it through";
  }

  return steps === 1 ? "Worked through 1 step" : `Worked through ${String(steps)} steps`;
};

export const callRefusalWords = (cause: unknown) =>
  refusalText(cause, "The agent couldn't be reached.");

const TIME = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

const resetsAtSchema = z.object({ resetsAt: z.number().int().nonnegative() });

const backAt = (resetsAt: number | null, nowMs: number) =>
  resetsAt !== null && resetsAt > nowMs ? ` It’s back at ${TIME.format(resetsAt)}.` : "";

export const sendRefusalWords = (cause: unknown, nowMs: number) => {
  if (!isOrpcError(cause) || !cause.defined) {
    return callRefusalWords(cause);
  }

  if (cause.code === AgentBudgetError.code) {
    const named = resetsAtSchema.safeParse(cause.data);

    return `The agent has used today’s allowance.${backAt(named.data?.resetsAt ?? null, nowMs)}`;
  }

  const unavailable =
    cause.code === AgentUnavailableError.code ? agentUnavailableSchema.safeParse(cause.data) : null;

  if (unavailable?.success === true) {
    const said = AGENT_UNAVAILABLE_TEXT[unavailable.data.reason];

    return unavailable.data.reason === "capacity"
      ? `${said}${backAt(unavailable.data.resetsAt, nowMs)}`
      : said;
  }

  return callRefusalWords(cause);
};

type ToolUse = {
  readonly toolUseId: string;
  readonly name: string;
  readonly label: string;
  readonly reads: boolean;
} & (
  | { readonly kind: "running" }
  | { readonly kind: "done" }
  | { readonly kind: "failed"; readonly message: string }
  | { readonly kind: "stopped" }
);

type CallEnd = Extract<AgentEvent, { type: "agent.tool_result" | "turn.ended" }>;

const toolUseNext = (use: ToolUse, event: CallEnd) => {
  if (use.kind !== "running") {
    return null;
  }

  const { label, name, reads, toolUseId } = use;

  if (event.type === "turn.ended") {
    return { kind: "stopped", label, name, reads, toolUseId } satisfies ToolUse;
  }

  return (
    event.isError
      ? { kind: "failed", label, message: event.summary, name, reads, toolUseId }
      : { kind: "done", label, name, reads, toolUseId }
  ) satisfies ToolUse;
};

interface WorkNote {
  readonly eventId: string;
  readonly text: string;
}

interface EntryBlock {
  readonly kind: "entry";
  readonly key: string;
  readonly entry: ThreadEntry;
}

export type ThreadBlock =
  | EntryBlock
  | {
      readonly kind: "work";
      readonly key: string;
      readonly doneWords: string;
      readonly notes: readonly WorkNote[];
      readonly uses: readonly ToolUse[];
    }
  | { readonly kind: "draft"; readonly key: string; readonly text: string };

interface Run {
  readonly kind: "run";
  readonly key: string;
  readonly notes: WorkNote[];
  readonly useIds: string[];
}

interface Conversation {
  readonly blocks: readonly ThreadBlock[];
  readonly status: ThreadStatus;
}

export const conversationOf = (rows: readonly ThreadEventRow[], draft: string) => {
  const uses = new Map<string, ToolUse>();
  const running = new Set<string>();
  const drafts: (Run | EntryBlock)[] = [];
  let run: Run | null = null;
  let status: ThreadStatus = "idle";

  const openRun = (key: string) => {
    const opened: Run = { key, kind: "run", notes: [], useIds: [] };
    drafts.push(opened);

    return opened;
  };

  for (const entry of entriesOf(rows)) {
    const { event, eventId } = entry;

    switch (event.type) {
      case "agent.progress": {
        run ??= openRun(eventId);
        run.notes.push({ eventId, text: event.text });
        break;
      }

      case "agent.tool_use": {
        run ??= openRun(eventId);

        if (!uses.has(event.toolUseId)) {
          const { name, toolUseId } = event;
          uses.set(toolUseId, {
            kind: "running",
            label: toolWords(name),
            name,
            reads: readsOnly(name),
            toolUseId,
          });
          running.add(toolUseId);
          run.useIds.push(toolUseId);
        }

        break;
      }

      case "agent.tool_result": {
        const use = uses.get(event.toolUseId);
        const next = use === undefined ? null : toolUseNext(use, event);

        if (next !== null) {
          uses.set(event.toolUseId, next);
          running.delete(event.toolUseId);
        }

        break;
      }

      case "turn.ended": {
        for (const toolUseId of running) {
          const use = uses.get(toolUseId);
          const next = use === undefined ? null : toolUseNext(use, event);

          if (next !== null) {
            uses.set(toolUseId, next);
          }
        }

        running.clear();

        run = null;
        status = "idle";
        drafts.push({ entry, key: eventId, kind: "entry" });
        break;
      }

      case "user.message": {
        run = null;
        status = "running";
        drafts.push({ entry, key: eventId, kind: "entry" });
        break;
      }

      case "agent.message": {
        run = null;
        drafts.push({ entry, key: eventId, kind: "entry" });
        break;
      }

      default: {
        throw new Error(`unexpected ${String(event satisfies never)}`);
      }
    }
  }

  const blocks: ThreadBlock[] = drafts.map((block) => {
    if (block.kind === "entry") {
      return block;
    }

    const held = block.useIds.flatMap((toolUseId) => {
      const use = uses.get(toolUseId);

      return use === undefined ? [] : [use];
    });

    return {
      doneWords: workWords(held.length),
      key: block.key,
      kind: "work",
      notes: block.notes,
      uses: held,
    };
  });

  return {
    blocks: draft === "" ? blocks : [...blocks, { key: "draft", kind: "draft", text: draft }],
    status,
  } satisfies Conversation;
};
