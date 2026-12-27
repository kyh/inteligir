import { showRefusal } from "../cloud/show-refusal.ts";
import { composerPlaceholder, deviceTimeZone, sendInput } from "@repo/client/agent-send";
import type { AgentViewContext } from "@repo/client/agent-send";
import { undoToEnd } from "@repo/client/agent-undo";
import { relativeTimeLabel } from "@repo/client/relative-time";
import {
  callRefusalWords,
  conversationOf,
  DELETE_CONVERSATION_ASKS,
  DELETE_CONVERSATION_BODY,
  EMPTY_WORDS,
  endingWords,
  sendRefusalWords,
  statusWords,
} from "@repo/client/thread-entries";
import type { ThreadBlock, ThreadEntry } from "@repo/client/thread-entries";
import { StreamingText } from "@repo/ui/ai/streaming-text";
import { Thinking, ThinkingReasoning } from "@repo/ui/ai/thinking";
import { ToolChip, ToolChipList } from "@repo/ui/ai/tool-chips";
import { Button } from "@repo/ui/components/button";
import { InputMessage } from "@repo/ui/components/input-message";
import { confirm } from "@repo/ui/lib/confirm";
import { toast } from "@repo/ui/lib/toast";
import { plural } from "@repo/ui/lib/plural";
import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus as PlusIcon, Trash01 as DeleteIcon } from "@untitledui/icons";
import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { useStore } from "zustand";

import { useWorkspaceQueries, usePageWorkspace } from "../cloud/workspace-context.tsx";
import { WorkspaceAnswer } from "../cloud/needs-connection.tsx";
import { useNow } from "../use-now.ts";
import { announceUndo } from "./undo-answer.ts";
import { UNDO_SCOPE, useUndoWaits } from "./undo-queue.ts";

export interface AgentPanelProps {
  readonly viewContext: () => AgentViewContext | undefined;
}

const EntryRow = ({
  entry,
  undo,
  undoWaits,
}: {
  entry: ThreadEntry;
  undo: (turn: number) => (() => void) | null;
  undoWaits: boolean;
}) => {
  const { event } = entry;

  switch (event.type) {
    case "user.message": {
      return (
        <p className="m-0 self-end rounded-lg bg-muted px-3 py-2 text-body whitespace-pre-wrap select-text">
          {event.text}
        </p>
      );
    }

    case "agent.message": {
      return <StreamingText className="select-text" text={event.text} />;
    }

    case "agent.progress":
    case "agent.tool_use":
    case "agent.tool_result": {
      return null;
    }

    case "turn.ended": {
      const words = endingWords(event.reason);
      const run = undo(event.turn);

      return (
        <div className="flex items-center gap-2" data-turn-ended={event.turn}>
          {words === "" ? null : <p className="m-0 text-caption text-muted-foreground">{words}</p>}
          {run === null ? null : (
            <Button variant="ghost" disabled={undoWaits} onClick={run}>
              Undo this turn
            </Button>
          )}
        </div>
      );
    }

    default: {
      throw new Error(`unexpected ${String(event satisfies never)}`);
    }
  }
};

const WorkBlock = ({
  block,
  live,
}: {
  block: Extract<ThreadBlock, { kind: "work" }>;
  live: boolean;
}) => (
  <Thinking
    label={block.notes.at(-1)?.text ?? "Working"}
    doneLabel={block.doneWords}
    working={live}
    data-agent-work
  >
    {block.notes.map((note) => (
      <ThinkingReasoning key={note.eventId}>{note.text}</ThinkingReasoning>
    ))}
    {block.uses.length === 0 ? null : (
      <ToolChipList summary={plural(block.uses.length, "workspace call")}>
        {block.uses.map((use) => (
          <ToolChip
            key={use.toolUseId}
            icon={use.reads ? "read" : "write"}
            label={use.label}
            use={use}
          />
        ))}
      </ToolChipList>
    )}
  </Thinking>
);

const Block = ({
  block,
  live,
  undo,
  undoWaits,
}: {
  block: ThreadBlock;
  live: boolean;
  undo: (turn: number) => (() => void) | null;
  undoWaits: boolean;
}) => {
  switch (block.kind) {
    case "work": {
      return <WorkBlock block={block} live={live} />;
    }

    case "draft": {
      return <StreamingText className="select-text" text={block.text} streaming data-agent-draft />;
    }

    case "entry": {
      return <EntryRow entry={block.entry} undo={undo} undoWaits={undoWaits} />;
    }

    default: {
      throw new Error(`unexpected ${String(block satisfies never)}`);
    }
  }
};

const ThreadList = ({ onThread }: { onThread: (threadId: string | null) => void }) => {
  const listed = useQuery(useWorkspaceQueries().threads());
  const nowMs = useNow();

  return (
    <WorkspaceAnswer query={listed} failed="Your conversations couldn't be read.">
      {({ threads }) =>
        threads.length === 0 ? (
          <p className="m-0 px-3 py-2 text-body text-muted-foreground">{EMPTY_WORDS}</p>
        ) : (
          <ul className="m-0 flex list-none flex-col p-1" aria-label="Conversations">
            {threads
              .toSorted((a, b) => b.updatedAt - a.updatedAt)
              .map((thread) => (
                <li key={thread.id}>
                  <Button
                    variant="ghost"
                    className="w-full justify-start"
                    data-thread-id={thread.id}
                    onClick={() => {
                      onThread(thread.id);
                    }}
                  >
                    <span className="truncate">{thread.title}</span>
                    <span className="ml-auto shrink-0 text-caption text-muted-foreground">
                      {statusWords(thread.status) || relativeTimeLabel(thread.updatedAt, nowMs)}
                    </span>
                  </Button>
                </li>
              ))}
          </ul>
        )
      }
    </WorkspaceAnswer>
  );
};

const onRefused = (cause: unknown) => {
  toast.error(callRefusalWords(cause));
};

const onSendRefused = (cause: unknown) => {
  toast.error(sendRefusalWords(cause, Date.now()));
};

const ConversationRows = ({
  conversation: { blocks, status },
  threadId,
}: {
  conversation: ReturnType<typeof conversationOf>;
  threadId: string;
}) => {
  const { wire, frame } = usePageWorkspace();
  const { client, orpc } = wire;
  const queryClient = useQueryClient();
  const undoable = useQuery(useWorkspaceQueries().undoable(threadId)).data?.turns ?? [];
  const cancel = useMutation(orpc.workspace.agent.cancel.mutationOptions({ onError: onRefused }));

  const undo = useMutation(
    orpc.workspace.agent.undo.mutationOptions({
      mutationFn: async (press) => await undoToEnd(client, press),
      onError: showRefusal("That couldn't be undone."),
      onMutate: async () => {
        await frame.store.getState().openNote?.holds();
      },
      onSettled: async () => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: orpc.workspace.agent.undoable.key() }),
          // shows what came back now, not at the next live notice
          queryClient.refetchQueries({ queryKey: orpc.workspace.changes.key(), type: "active" }),
        ]);
      },
      onSuccess: announceUndo,
      scope: UNDO_SCOPE,
    }),
  );

  const undoWaits = useUndoWaits();

  const undoTurn = (turn: number) =>
    (undoable.includes(turn)
      ? () => {
          undo.mutate({ threadId, turn });
        }
      : null) satisfies (() => void) | null;

  const underWay = status === "running";

  return (
    <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto" data-thread={threadId}>
      <div className="mb-auto flex flex-col gap-2 p-3">
        {blocks.map((block, index) => (
          <Block
            key={block.key}
            block={block}
            live={underWay && index === blocks.length - 1}
            undo={undoTurn}
            undoWaits={undoWaits}
          />
        ))}
        <div className="flex flex-wrap items-center gap-1.5">
          {statusWords(status) === "" ? null : (
            <span className="text-caption text-muted-foreground">{statusWords(status)}</span>
          )}
          {underWay ? (
            <Button
              variant="ghost"
              disabled={cancel.isPending && cancel.variables.threadId === threadId}
              onClick={() => {
                cancel.mutate({ threadId });
              }}
            >
              Stop
            </Button>
          ) : null}
          {undoable.length === 0 || underWay ? null : (
            <Button
              variant="ghost"
              disabled={undoWaits}
              onClick={() => {
                undo.mutate({ threadId });
              }}
            >
              Undo this conversation
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

const Conversation = ({ threadId }: { threadId: string }) => {
  const followed = useQuery(useWorkspaceQueries().threadEvents(threadId));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <WorkspaceAnswer
        query={followed}
        failed="This conversation couldn't be read."
        missing="This conversation isn’t here."
      >
        {({ draft, rows }) => (
          <ConversationRows conversation={conversationOf(rows, draft)} threadId={threadId} />
        )}
      </WorkspaceAnswer>
    </div>
  );
};

const Composer = ({
  field,
  viewContext,
}: {
  field: RefObject<HTMLTextAreaElement | null>;
  viewContext: () => AgentViewContext | undefined;
}) => {
  const {
    wire: { orpc },
    frame,
  } = usePageWorkspace();

  const { quoted, text, threadId } = useStore(frame.store, (state) => state.composer);
  useEffect(() => {
    if (quoted > 0) {
      field.current?.focus();
    }
  }, [field, quoted]);

  const send = useMutation(
    orpc.workspace.agent.send.mutationOptions({
      onError: onSendRefused,
      onSuccess: (answer) => {
        frame.compose({ kind: "sent", threadId: answer.threadId });
      },
    }),
  );

  const sending = useIsMutating({ mutationKey: orpc.workspace.agent.send.mutationKey() }) > 0;

  const submit = () => {
    if (sending) {
      return;
    }

    const input = sendInput({
      text,
      threadId,
      timeZone: deviceTimeZone(),
      viewContext: viewContext(),
    });

    if (input !== null) {
      send.mutate(input);
    }
  };

  return (
    <div className="flex shrink-0 flex-col gap-1.5 border-t border-border p-3">
      <InputMessage
        value={text}
        onValueChange={(typed) => {
          frame.compose({ kind: "typed", text: typed });
        }}
        onSend={submit}
        placeholder={composerPlaceholder(threadId)}
        sendLabel="Send"
        minRows={2}
        maxRows={8}
        disabled={sending}
        textareaRef={field}
        textareaProps={{ "aria-label": "Message the agent" }}
      />
    </div>
  );
};

const DeleteConversation = ({
  threadId,
  onDeleted,
}: {
  threadId: string;
  onDeleted: () => void;
}) => {
  const { orpc } = usePageWorkspace().wire;
  const queryClient = useQueryClient();

  const remove = useMutation(
    orpc.workspace.agent.delete.mutationOptions({
      onError: showRefusal("The conversation couldn't be deleted."),
      onSuccess: async () => {
        onDeleted();
        await queryClient.invalidateQueries({ queryKey: orpc.workspace.agent.list.key() });
      },
    }),
  );

  const askRemove = async () => {
    const sure = await confirm({
      body: DELETE_CONVERSATION_BODY,
      confirmLabel: "Delete",
      destructive: true,
      title: DELETE_CONVERSATION_ASKS,
    });

    if (sure) {
      remove.mutate({ threadId });
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Delete conversation"
      disabled={remove.isPending}
      onClick={() => {
        void askRemove();
      }}
    >
      <DeleteIcon />
    </Button>
  );
};

export const AgentPanel = ({ viewContext }: AgentPanelProps) => {
  const { frame } = usePageWorkspace();
  const field = useRef<HTMLTextAreaElement>(null);

  const threadId = useStore(frame.store, ({ composer }) => composer.threadId);

  const onThread = (next: string | null) => {
    frame.compose({ kind: "chose", threadId: next });
  };

  return (
    <div className="flex h-full min-h-0 flex-col" data-agent-panel>
      <div className="flex h-10 shrink-0 items-center gap-2 px-2">
        {threadId === null && <span className="px-1 text-body font-semibold">Conversations</span>}
        <span className="ml-auto" />
        {threadId === null ? null : (
          <DeleteConversation
            key={threadId}
            threadId={threadId}
            onDeleted={() => {
              onThread(null);
              // the button that had the focus goes with the conversation
              field.current?.focus();
            }}
          />
        )}
        <Button
          variant="ghost"
          size="icon"
          aria-label="New conversation"
          onClick={() => {
            onThread(null);
          }}
        >
          <PlusIcon />
        </Button>
      </div>
      {threadId === null ? (
        <ThreadList onThread={onThread} />
      ) : (
        <Conversation threadId={threadId} />
      )}
      <Composer field={field} viewContext={viewContext} />
    </div>
  );
};
